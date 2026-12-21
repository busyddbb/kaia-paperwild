/* 莓果岛 — 角色骨架：Q 版大头角色（32×44 画框，约 25 像素高，和场景同一种像素大小）
   每个角色由几十个部件（头、发、耳、躯干、手、腿、鞋、尾巴、饰品）拼成，
   每个部件自带三色光影（光从左上来），部件之间自动画一道柔和的分界线，最外圈是带颜色的描边。
   姿势是一组参数（身体起伏、前倾、两只脚、两条手臂的角度、表情……），
   要哪一帧才画哪一帧，画好就缓存。 */
(function () {
  const BI = window.BI, G = BI.G;
  const W = 32, H = 44, RAD = Math.PI / 180;
  G.RIG = { w: W, h: H, foot: 41 }; // 脚底在第 41 行，水平中心 x=16

  /* —— 颜色 —— */
  const hx = (s) => parseInt(s.slice(1, 7), 16);
  const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;
  const mix = (a, b, t) => {
    const r = ((a >> 16) & 255) + ((((b >> 16) & 255) - ((a >> 16) & 255)) * t), g = ((a >> 8) & 255) + ((((b >> 8) & 255) - ((a >> 8) & 255)) * t), bl = (a & 255) + (((b & 255) - (a & 255)) * t);
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
  };
  const LIT = 0xfff4dc, SHD = 0x5a2f5e, INK = 0x22141e;
  const toneC = new Map();
  const tones = (c) => { let t = toneC.get(c); if (!t) { t = [mix(c, LIT, 0.3), c, mix(c, SHD, 0.26), mix(c, SHD, 0.46)]; toneC.set(c, t); } return t; };
  const tone6C = new Map();
  const tones6 = (c) => { let t = tone6C.get(c); if (!t) { const q = tones(c); t = [q[0], mix(q[0], q[1], 0.5), q[1], mix(q[1], q[2], 0.5), q[2], q[3]]; tone6C.set(c, t); } return t; };
  const col = (c) => (typeof c === 'number' ? c : hx(c));

  /* —— 缓冲画板：颜色 + 部件编号 ——
     坐标都按「逻辑像素」给（角色 32×44），s 倍精度时每个逻辑像素里有 s×s 个细像素：
     形状按细像素逐点判断，边缘更圆、光影过渡更细；描边只有一个细像素宽，画面更精致。 */
  const HD = 2;
  class Buf {
    constructor(w, h, s) {
      this.lw = w || W; this.lh = h || H; this.s = s || HD;
      this.w = this.lw * this.s; this.h = this.lh * this.s;
      this.c = new Int32Array(this.w * this.h).fill(-1); this.id = new Uint8Array(this.w * this.h); this.lf = [0]; this.gp = [0]; this.k = 0; this.ox = 0; this.dim = 0;
    }
    part(o) { this.k++; this.lf[this.k] = o && o.line === 0 ? 0 : 1; this.gp[this.k] = o && o.grp != null ? o.grp : this.k; return this.k; }
    // 细像素
    put(X, Y, c) { X += Math.round(this.ox * this.s); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return; const i = Y * this.w + X; this.c[i] = c; this.id[i] = this.k; }
    // 一整个逻辑像素
    blk(x, y, c) { const s = this.s, X = Math.round(x * s), Y = Math.round(y * s); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.put(X + i, Y + j, c); }
    // 着色：s 是朝向光的程度（<0 亮面，>0 暗面），r2 是离中心多远（只有边缘才明显受光/背光）
    // 六级：亮、半亮、本色、半暗、暗、最暗——细像素下过渡更柔
    tone(c, s, r2, o) {
      const t = tones6(c), d = this.dim || (o && o.dim), soft = o && o.soft, nohi = o && o.nohi;
      if (o && o.flat) return d ? t[4] : t[2];
      let k = 2;
      if (s < -0.42 && r2 > 0.28 && !nohi) k = 0;
      else if (s < -0.22 && r2 > 0.16 && !nohi) k = 1;
      else if (s > 0.3 && r2 > (soft ? 0.8 : 0.5)) k = s > 0.78 && r2 > 0.72 && !soft ? 5 : 4;
      else if (s > 0.12 && r2 > (soft ? 0.62 : 0.34)) k = 3;
      if (d) k = Math.min(5, k + 2);
      if (this.q3) k = k === 0 ? 1 : k <= 3 ? 2 : 4; // 小角色少几级颜色，更干净
      return t[k];
    }
    // 遍历一块逻辑区域里的细像素，回调拿到细像素中心的逻辑坐标
    scan(x0, y0, x1, y1, fn) {
      const s = this.s, X0 = Math.floor(x0 * s), X1 = Math.ceil(x1 * s), Y0 = Math.floor(y0 * s), Y1 = Math.ceil(y1 * s);
      for (let Y = Y0; Y < Y1; Y++) for (let X = X0; X < X1; X++) fn(X, Y, (X + 0.5) / s, (Y + 0.5) / s);
    }
    ell(cx, cy, rx, ry, c0, o) {
      const c = col(c0); this.part(o); const clip = o && o.clip;
      this.scan(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (X, Y, px, py) => {
        const dx = (px - cx) / rx, dy = (py - cy) / ry, r2 = dx * dx + dy * dy;
        if (r2 > 1 || (clip && !clip(px - 0.5, py - 0.5))) return;
        this.put(X, Y, this.tone(c, dx * 0.6 + dy * 0.8, r2, o));
      });
      return this.k;
    }
    cap(x0, y0, x1, y1, r, c0, o) {
      const c = col(c0); this.part(o); const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1e-6, clip = o && o.clip;
      this.scan(Math.min(x0, x1) - r - 1, Math.min(y0, y1) - r - 1, Math.max(x0, x1) + r + 1, Math.max(y0, y1) + r + 1, (X, Y, px, py) => {
        const t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2)), nx = (px - x0 - vx * t) / r, ny = (py - y0 - vy * t) / r, r2 = nx * nx + ny * ny;
        if (r2 > 1 || (clip && !clip(px - 0.5, py - 0.5))) return;
        this.put(X, Y, this.tone(c, nx * 0.6 + ny * 0.8, r2, o));
      });
      return this.k;
    }
    // 圆角方块：顶上一行亮，底下和右边暗
    box(x, y, w, h, c0, o) {
      const c = col(c0), t = tones(c), d = this.dim || (o && o.dim), rr = o && o.rr != null ? o.rr : 1, flat = o && o.flat, clip = o && o.clip, s = this.s; this.part(o);
      const W2 = w * s, H2 = h * s, R = s * 1.1;
      for (let J = 0; J < H2; J++) for (let I = 0; I < W2; I++) {
        if (rr) { // 圆角：角上按细像素削圆
          const top = J < s, bot = o && o.rb && J >= H2 - s, lft = I < s, rgt = I >= W2 - s;
          if ((top || bot) && (lft || rgt)) { const ddx = (lft ? s - I - 0.5 : I + 0.5 - (W2 - s)), ddy = top ? s - J - 0.5 : J + 0.5 - (H2 - s); if (ddx * ddx + ddy * ddy > R * R) continue; }
        }
        const lx = x + (I + 0.5) / s - 0.5, ly = y + (J + 0.5) / s - 0.5;
        if (clip && !clip(lx, ly)) continue;
        let k = 1;
        if (!flat) { if (J < s && I < W2 - 2 * s && !(o && o.nohi)) k = 0; else if (J >= H2 - s || I >= W2 - s) k = 2; }
        if (d) k = Math.min(3, k + 1);
        this.put(Math.round(x * s) + I, Math.round(y * s) + J, t[k]);
      }
      return this.k;
    }
    tri(ax, ay, bx, by, cx, cy, c0, o) {
      const c = col(c0); this.part(o); const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, rr = Math.max(Math.abs(ax - mx), Math.abs(bx - mx), Math.abs(cx - mx), Math.abs(ay - my), Math.abs(by - my), Math.abs(cy - my)) || 1;
      const sg = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
      this.scan(Math.min(ax, bx, cx) - 1, Math.min(ay, by, cy) - 1, Math.max(ax, bx, cx) + 1, Math.max(ay, by, cy) + 1, (X, Y, px, py) => {
        const d1 = sg(px, py, ax, ay, bx, by), d2 = sg(px, py, bx, by, cx, cy), d3 = sg(px, py, cx, cy, ax, ay);
        if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) return;
        const nx = (px - mx) / rr, ny = (py - my) / rr;
        this.put(X, Y, this.tone(c, nx * 0.6 + ny * 0.8, Math.min(1, nx * nx + ny * ny + 0.3), o));
      });
      return this.k;
    }
    // 细节点：只改颜色，不新开部件（落在空白处则归到当前部件）。px 是一个逻辑像素，hp 是一个细像素（坐标可以带小数）
    hp(x, y, c0) { const X = Math.floor((x + this.ox) * this.s + 1e-6), Y = Math.floor(y * this.s + 1e-6); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return; const i = Y * this.w + X; this.c[i] = col(c0); if (!this.id[i]) this.id[i] = this.k; }
    px(x, y, c0) { const s = this.s, c = col(c0); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.hp(x + i / s, y + j / s, c); }
    // 只画在某个部件上
    on(x, y, c0, pid) { const s = this.s, c = col(c0); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.onh(x + i / s, y + j / s, c, pid); }
    onh(x, y, c0, pid) { const X = Math.floor((x + this.ox) * this.s + 1e-6), Y = Math.floor(y * this.s + 1e-6); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return; const i = Y * this.w + X; if (this.id[i] === pid) this.c[i] = col(c0); }
    has(x, y, pid) { const X = Math.floor((x + this.ox + 0.5) * this.s), Y = Math.floor((y + 0.5) * this.s); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return false; return this.id[Y * this.w + X] === pid; }
    // 线：默认一个逻辑像素粗；thin 时只有一个细像素粗（胡须、发丝）
    ln(x0, y0, x1, y1, c0, o) {
      const c = col(c0); this.part(o || { line: 0 }); const s = this.s, thin = o && o.thin, n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * s || 1;
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (thin) this.put(Math.floor((x + 0.5) * s), Math.floor((y + 0.5) * s), c); else for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) this.put(Math.round(x * s) + k, Math.round(y * s) + j, c); }
      return this.k;
    }
    // 收尾：部件分界线 + 外描边，然后写进画布（画布带 .hd = 倍数，画的时候按逻辑尺寸缩回去）
    done() {
      const { c, id, lf, gp } = this, o = new Int32Array(c), w = this.w, h = this.h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (c[i] < 0) continue;
        const a = id[i];
        const fr = (j) => { const b = id[j]; return c[j] >= 0 && b > a && lf[b] && gp[b] !== gp[a]; };
        if ((x > 0 && fr(i - 1)) || (x < w - 1 && fr(i + 1)) || (y > 0 && fr(i - w)) || (y < h - 1 && fr(i + w))) o[i] = mix(c[i], INK, this.seam || 0.42);
      }
      const out = new Int32Array(o);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (o[i] >= 0) continue;
        let n = -1, k = 0.74;
        if (y < h - 1 && o[i + w] >= 0) { n = o[i + w]; k = 0.6; } else if (x < w - 1 && o[i + 1] >= 0) { n = o[i + 1]; k = 0.62; } else if (x > 0 && o[i - 1] >= 0) { n = o[i - 1]; k = 0.8; } else if (y > 0 && o[i - w] >= 0) { n = o[i - w]; k = 0.84; }
        if (!this.sel) k = 0.74; // Q 版：受光的上、左两边描边淡一点（本色最深一级），背光的下、右两边深
        if (n >= 0) out[i] = mix(n, INK, k);
      }
      const cv = G.mk(w, h), g = cv.getContext('2d'), im = g.createImageData(w, h), d = new Uint32Array(im.data.buffer);
      for (let i = 0; i < w * h; i++) { const v = out[i]; if (v >= 0) d[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255); }
      g.putImageData(im, 0, 0);
      cv.hd = this.s;
      return cv;
    }
  }

  G.Buf = Buf; G.tones = tones; G.mixc = mix;
  /* —— 姿势 —— 角度单位是度。手臂：o 向外张开（0 垂下，90 平举，180 举过头顶），f 向前（侧面看向前伸） */
  const AR = (o1, f1, o2, f2) => ({ o1, f1, o2: o2 == null ? o1 : o2, f2: f2 == null ? f1 : f2 });
  const N = { idle: 4, walk: 12, run: 12, swing: 3, cast: 3, shoot: 2, hurt: 2, down: 1, hop: 2, scared: 2, angry: 2, cheer: 2, sit: 1, sleep: 2, carry: 12, hold: 2, fish: 1, shout: 2, sad: 2 };
  G.RIG.n = N;
  function poseOf(name, i, view) {
    const P = { by: 0, hy: 0, hx: 0, lean: 0, sx: 0, lf: { x: 0, y: 0 }, rf: { x: 0, y: 0 }, A: [AR(8, 0, 6, 8), AR(8, 0, 6, 8)], face: 'n', ear: 0, tail: 0, sit: 0, hair: 0 };
    const side = view === 1, t = (i / (N[name] || 8)) * Math.PI * 2, sn = Math.sin(t), cs = Math.cos(t);
    const legs = (amp, lift, bob) => {
      if (side) { P.lf = { x: -sn * amp, y: -Math.max(0, cs) * lift }; P.rf = { x: sn * amp, y: -Math.max(0, -cs) * lift }; P.by = Math.abs(sn) * bob * 0.9; }
      else { P.lf = { x: 0, y: -Math.max(0, sn) * lift }; P.rf = { x: 0, y: -Math.max(0, -sn) * lift }; P.by = (1 - Math.abs(sn)) * bob * 0.9; } // 细像素：抬脚、起伏都是连续的，不再一格一格跳
    };
    switch (name) {
      case 'idle': P.by = [0, 0, 1, 1][i]; P.ear = [0, 0, 1, 1][i]; P.tail = [0, 1, 1, 0][i]; P.hair = [0, 0, 1, 1][i]; break;
      case 'walk': case 'carry':
        legs(3.2, 2, 1); P.ear = Math.round(-sn); P.tail = sn; P.hair = 0.3 + 0.7 * Math.abs(Math.sin(t - 0.8)); // 头发、围巾比身体慢半拍
        if (name === 'carry') P.A = side ? [AR(0, 168, 0, 175), AR(0, 160, 0, 170)] : [AR(135, 0, 165, 0), AR(135, 0, 165, 0)];
        else P.A = side ? [AR(0, -sn * 32, 0, -sn * 32 + 18), AR(0, sn * 32, 0, sn * 32 + 18)] : [AR(9, -sn * 34, 6, -sn * 34 + 10), AR(9, sn * 34, 6, sn * 34 + 10)];
        break;
      case 'run':
        legs(4.6, 3, 1); if (side ? Math.abs(sn) < 0.3 : Math.abs(sn) > 0.8) P.by = -1;
        P.lean = side ? -1 : 0; P.hx = side ? -1 : 0; P.ear = Math.round(-sn * 1.5) + 1; P.tail = sn * 1.5; P.hair = 1 + 0.8 * Math.abs(Math.sin(t - 0.8));
        P.A = side ? [AR(0, -sn * 58, 0, -sn * 58 + 85), AR(0, sn * 58, 0, sn * 58 + 85)] : [AR(16, -sn * 55, 2, -sn * 55 + 85), AR(16, sn * 55, 2, sn * 55 + 85)];
        break;
      case 'swing': case 'cast':
        if (side) { P.A = [[AR(0, 205, 0, 215), AR(0, 80, 0, 95), AR(0, 28, 0, 42)][i], [AR(0, 195, 0, 205), AR(0, 70, 0, 88), AR(0, 22, 0, 35)][i]]; P.lean = [1, -2, -1][i]; }
        else P.A = [[AR(155, 0, 175, 0), AR(15, 75, 8, 85), AR(12, 30, 8, 40)][i], [AR(140, 0, 165, 0), AR(15, 70, 8, 80), AR(10, 25, 8, 35)][i]];
        P.by = [0, 1, 1][i]; P.hy = [-1, 0, 0][i]; P.face = ['n', 'a', 'n'][i]; P.lf = side ? { x: [1, -2, -2][i], y: 0 } : P.lf; P.rf = side ? { x: [2, 2, 2][i], y: 0 } : P.rf;
        break;
      case 'shoot':
        P.A = side ? [AR(0, 90 + i * 14, 0, 90 + i * 8), AR(0, 78 + i * 12, 0, 96)] : [AR(12, 88 + i * 12, 10, 90), AR(14, 80, 6, 90)];
        P.lean = i; P.face = 'a'; P.by = i ? 0 : 1; break;
      case 'hurt': P.lean = side ? 2 : 0; P.hy = -1; P.sx = [1, -1][i]; P.face = 'x'; P.A = [AR(70 - i * 20, -25), AR(60 + i * 20, -25)]; P.ear = 2; P.by = [-1, 0][i]; break;
      case 'down': P.sit = 1; P.by = 6; P.face = 'd'; P.A = [AR(55, 0, 70, 0), AR(55, 0, 70, 0)]; P.ear = 3; break;
      case 'hop': if (i) { P.by = -1; P.lf = { x: 0, y: -2 }; P.rf = { x: 0, y: -2 }; P.A = side ? [AR(0, 160), AR(0, 150)] : [AR(122, 0, 145, 0), AR(122, 0, 145, 0)]; P.face = 'o'; P.ear = -1; } else { P.by = 2; P.A = [AR(30, 0), AR(30, 0)]; P.face = 'h'; P.ear = 2; } break;
      case 'scared': P.by = 2; P.hy = 1; P.face = 's'; P.sx = [0, 1][i]; P.ear = 3; P.A = side ? [AR(0, 45, 0, 125), AR(0, 40, 0, 120)] : [AR(28, 35, -40, 70), AR(28, 35, -40, 70)]; break;
      case 'angry': P.face = 'a'; P.A = [AR(28, 0, 18, 10), AR(28, 0, 18, 10)]; if (i) { P.by = 1; P.sx = 1; } else { P.lf = { x: 0, y: -2 }; } break;
      case 'cheer': P.face = i ? 'o' : 'h'; P.by = i ? -1 : 0; P.A = side ? [AR(0, 168 + i * 6, 0, 176 + i * 4), AR(0, 160 + i * 8, 0, 170 + i * 6)] : [AR(118 + i * 10, 0, 138 + i * 10, 0), AR(128 - i * 10, 0, 148 - i * 10, 0)]; P.ear = -1; break;
      case 'sit': P.sit = 1; P.by = 6; P.A = [AR(22, 30, 8, 60), AR(22, 30, 8, 60)]; break;
      case 'sleep': P.sit = 1; P.by = 6 + i; P.hy = 1; P.face = 'z'; P.A = [AR(18, 20, 6, 50), AR(18, 20, 6, 50)]; P.ear = 3; break;
      case 'hold': P.by = i; P.A = side ? [AR(0, 168, 0, 175), AR(0, 160, 0, 170)] : [AR(135, 0, 165, 0), AR(135, 0, 165, 0)]; P.face = 'h'; break;
      case 'fish': P.A = side ? [AR(0, 62, 0, 80), AR(0, 55, 0, 75)] : [AR(10, 62, 6, 80), AR(10, 55, 6, 75)]; break;
      case 'shout': P.lean = side ? -1 : 0; P.hx = side ? -1 : 0; P.face = 'sh'; P.by = i; P.A = side ? [AR(0, -30, 0, -10), AR(0, -25, 0, -5)] : [AR(32, -20), AR(32, -20)]; break;
      case 'sad': P.hy = 1; P.by = i; P.face = 'sad'; P.A = [AR(4, 0), AR(4, 0)]; P.ear = 3; break;
    }
    return P;
  }

  /* —— 角色用到的颜色和画笔 —— view: 0 正面 1 侧面（朝左）3 背面 */
  const PINK = 0xf6a6b8, BLUSH = 0xf28a98, EYE = 0x2a1622, WHITE = 0xffffff, GOLD = 0xf0c040;
  const c01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  // 锥形管子：沿折线走，半径逐点变化（发缕、尾巴、围巾、披风下摆），整根是一个部件
  Buf.prototype.path = function (pts, rs, c0, o) {
    const c = col(c0); this.part(o); const clip = o && o.clip;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach((p, i) => { const r = rs[i]; x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); });
    this.scan(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (X, Y, px, py) => {
      let best = 2, bx = 0, byy = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], q = pts[i + 1], vx = q[0] - a[0], vy = q[1] - a[1], L2 = vx * vx + vy * vy || 1e-6, t = c01(((px - a[0]) * vx + (py - a[1]) * vy) / L2), r = rs[i] + (rs[i + 1] - rs[i]) * t;
        if (r < 0.05) continue;
        const nx = (px - a[0] - vx * t) / r, ny = (py - a[1] - vy * t) / r, d = nx * nx + ny * ny;
        if (d < best) { best = d; bx = nx; byy = ny; }
      }
      if (best > 1 || (clip && !clip(px - 0.5, py - 0.5))) return;
      this.put(X, Y, this.tone(c, bx * 0.6 + byy * 0.8, best, o));
    });
    return this.k;
  };
  // 多边形：离边越近越受光/背光，看起来像有厚度的布
  Buf.prototype.poly = function (pts, c0, o) {
    const c = col(c0); this.part(o); const clip = o && o.clip, n = pts.length;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, mx = 0, my = 0;
    for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); mx += p[0] / n; my += p[1] / n; }
    const rx = (x1 - x0) / 2 || 1, ry = (y1 - y0) / 2 || 1, th = (o && o.th) || 2.2;
    this.scan(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (X, Y, px, py) => {
      let ins = false, ed = 1e9;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const a = pts[i], q = pts[j];
        if ((a[1] > py) !== (q[1] > py) && px < ((q[0] - a[0]) * (py - a[1])) / (q[1] - a[1]) + a[0]) ins = !ins;
        const vx = q[0] - a[0], vy = q[1] - a[1], L2 = vx * vx + vy * vy || 1e-6, t = c01(((px - a[0]) * vx + (py - a[1]) * vy) / L2);
        ed = Math.min(ed, Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t));
      }
      if (!ins || (clip && !clip(px - 0.5, py - 0.5))) return;
      const s = ((px - mx) / rx) * 0.6 + ((py - my) / ry) * 0.8;
      if (this.q3) { const t6 = tones6(c), sx = (px - mx) / rx, sy = (py - my) / ry; let k = sx > 0.5 || sy > 0.82 ? 4 : sx < -0.62 && sy < 0.5 ? 1 : 2; if (this.dim || (o && o.dim)) k = Math.min(5, k + 2); this.put(X, Y, t6[k]); return; } // 干净的块面：左边一条亮、右边和底下一条暗
      this.put(X, Y, this.tone(c, s, 1 - Math.min(1, ed / th), o));
    });
    return this.k;
  };
  const bez = (a, m, z, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * m[0] + t * t * z[0], u * u * a[1] + 2 * u * t * m[1] + t * t * z[1]]); } return out; };
  const lin = (n, r0, r1) => Array.from({ length: n + 1 }, (_, i) => r0 + ((r1 - r0) * i) / n);
  const lock = (b, a, m, z, r0, r1, c, o) => b.path(bez(a, m, z, 7), lin(7, r0, r1), c, o);

  /* 体型：熊又宽又壮，企鹅矮墩墩，青蛙脑袋大 */
  const BODY = { bear: { legK: 0.92, wK: 1.25, headK: 1.05 }, penguin: { legK: 0.55, wK: 1.12, headK: 1.02 }, frog: { legK: 0.85, wK: 1.08, headK: 1.08 }, capy: { legK: 0.82, wK: 1.2, headK: 1.06 }, squirrel: { legK: 0.88, wK: 0.94 }, rabbit: { legK: 0.95, wK: 0.94 }, cat: { legK: 1, wK: 0.96 }, deer: { legK: 1.05, wK: 0.98 } };
  /* 每位居民的招牌打扮 */
  const DESIGN = {
    tuanzi: { fit: 'dress', in: 0xffffff, bt: 0xd85a7a, bow: 0xe84a6a, legs: 'fur' },
    amo: { fit: 'haori', in: 0x2a2a3a, pn: 0x34343e, bt: 0x22222c, sash: 0xd8b060 },
    lizi: { fit: 'apron', in: 0xfff0d8, pn: 0x8a5a34, bt: 0x6a3e22 },
    bobo: { fit: 'rain', in: 0xffe890, pn: 0x4a8a3a, bt: 0x3a7ad8 },
    laoxiong: { fit: 'vest', in: 0xe8c8a0, pn: 0x4a3a30, bt: 0x3a2a22, bare: 1 },
    xiaoxue: { fit: 'cape', in: 0xffffff, bt: 0xf0a030, legs: 'fur' },
    kapi: { fit: 'vest', in: 0xf4ead0, pn: 0x6a5038, bt: 0x4a3424 },
    doc: { fit: 'robe', in: 0xf8f0e0, pn: 0x4a3a6a, bt: 0x3a2a3a },
  };
  const FITS = ['jacket', 'overalls', 'sweater', 'dress', 'coat'];
  function pal(o) {
    const an = o.sp, Sk = col(o.skin), T = col(o.shirt), Hr = col(o.hair || '#3a2a26');
    return { an, S: Sk, L: col(o.light || '#ffffff'), T, Pn: col(o.pants), Hr, In: mix(T, 0xfff6ea, 0.8), Bt: an ? mix(Sk, INK, 0.42) : 0x6a4030, Bl: 0x5a3a26,
      iris: an ? 0x3a2438 : mix(Hr, 0x4a7ae0, 0.55), mouth: 0x9a3a46 };
  }
  /* ================= Q 版大头角色 =================
     回到最开头那版的比例：大圆头（占全身一半以上）、短短的身子、小短腿，和场景用同一种像素大小（不再是细像素）。
     细节靠这些来补：每种材质 5 级色阶（暗部偏冷、亮部偏暖），描边分亮暗两边（亮的一侧用本色最深一级，不是一圈死黑），
     亮晶晶的大眼睛 + 腮红，每位居民的招牌打扮缩成 Q 版小配件，头发、耳朵、尾巴、围巾跟着身体慢半拍地晃。 */
  // Q 版画风开关（v：0 原样 1 干净软萌 2 大眼萌 3 圆团子），给对比图用
  const QS = G.QS = { v: 3 };
  const QB = { bear: { bw: 1.12, hk: 1.03 }, penguin: { bw: 1.08 }, frog: { hk: 1.06, rk: 0.9 }, capy: { bw: 1.1, hk: 1.04, rk: 0.92 }, squirrel: {}, rabbit: {}, cat: {}, deer: {}, sprout: { hk: 1.05 }, bot: { bw: 1.04, hk: 1.02 }, fox: {} };
  const pp = (b, x, y, rows, map) => { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch !== '.' && map[ch] != null) b.hp(x + i, y + j, map[ch]); } };
  const ppOn = (b, x, y, rows, map, pid) => { for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const ch = rows[j][i]; if (ch !== '.' && map[ch] != null) b.onh(x + i, y + j, map[ch], pid); } };
  const mir = (rows) => rows.map((r) => r.split('').reverse().join(''));
  function skQ(C, view, P) {
    const B = QB[C.an] || {}, side = view === 1, hk = B.hk || 1;
    const by = P.sit ? 3 + Math.max(0, P.by - 6) * 0.6 : P.by * 0.75;
    const V = QS.v, ank = 40.6, hipY = 36.2 + by, shY = hipY - (V === 3 ? 6.4 : 7.2), rx = (V === 3 ? 8.4 : V === 2 ? 8 : 7.8) * hk, ry = (V === 3 ? 7.3 : V === 2 ? 7 : 6.7) * hk * (B.rk || 1);
    const lean = side ? P.lean * 0.6 : 0, tx = 16 + lean * 0.35;
    const cy = shY - ry + 1.3 + P.hy * 0.6, cx = 16 + (side ? lean + P.hx * 0.6 - 0.6 : 0);
    return { ank, hipY, shY, cy, cx, tx, rx, ry, bw: 4.4 * (B.bw || 1) * (QS.v ? 0.86 : 1), side, back: view === 3, hk };
  }
  function drawQ(o, view, P) {
    const b = new Buf(W, H, 1); if (QS.v) { b.q3 = 1; b.seam = 0.28; } const C = pal(o), an = C.an, side = view === 1, back = view === 3, id = o.id || (an === 'capy' ? 'kapi' : an === 'deer' ? 'doc' : '');
    const Dz = DESIGN[id] || { fit: an ? 'shirt' : FITS[o.outfit || 0] };
    if (Dz.in != null) C.In = Dz.in; if (Dz.pn != null) C.Pn = Dz.pn; if (Dz.bt != null) C.Bt = Dz.bt;
    if (an === 'penguin') C.Pn = C.S;
    b.ox = P.sx * 0.6; b.sel = 1;
    const K = skQ(C, view, P), fit = Dz.fit;
    if (!back) qBehind(b, o, C, view, P, K, id, fit);
    if (!an && !back) qHairBack(b, o, C, view, P, K);
    const arms = qArmGeo(view, P, K);
    if (side) { b.dim = 1; qLeg(b, C, view, P, K, 1, Dz); qArm(b, C, arms[1], Dz, K); b.dim = 0; qLeg(b, C, view, P, K, 0, Dz); }
    else { qLeg(b, C, view, P, K, 0, Dz); qLeg(b, C, view, P, K, 1, Dz); }
    qBody(b, o, C, view, P, K, fit, Dz, id);
    const up = (k) => arms[k].hy < K.shY - 1; // 举起来的手画在头上面
    if (side) { if (!up(0)) qArm(b, C, arms[0], Dz, K); }
    else for (const k of [0, 1]) if (!up(k)) qArm(b, C, arms[k], Dz, K);
    if (fit === 'coat' || id === 'xiaoxue') qScarf(b, C, view, P, K, id === 'xiaoxue');
    if (an && (an === 'rabbit' || back)) qEars(b, o, C, view, P, K, 'pre');
    qHead(b, o, C, view, P, K);
    if (!back) qFace(b, o, C, view, P, K);
    if (!an) qHairFront(b, o, C, view, P, K);
    if (an && an !== 'rabbit' && !back) qEars(b, o, C, view, P, K, 'post');
    if (!an) qHat(b, o, C, view, P, K);
    qAcc(b, o, C, view, P, K, id);
    if (back) qBehind(b, o, C, view, P, K, id, fit);
    if (side) { if (up(0)) qArm(b, C, arms[0], Dz, K); }
    else for (const k of [0, 1]) if (up(k)) qArm(b, C, arms[k], Dz, K);
    return b.done();
  }
  /* —— 手：短短两截 —— */
  function qArmGeo(view, P, K) {
    const side = view === 1, out = [];
    for (let k = 0; k < 2; k++) {
      const a = P.A[k], s = k === 0 ? -1 : 1;
      const vec = (o, f, L) => { const so = Math.sin(o * RAD), co = Math.cos(o * RAD), sf = Math.sin(f * RAD), cf = Math.cos(f * RAD); const vx = s * so, vy = co * cf, vz = co * sf; return side ? [-vz * L, vy * L] : [vx * L, vy * L]; };
      const sx = side ? K.tx + 0.4 + (k ? 1.2 : 0) : K.tx + s * (K.bw - 0.9), sy = K.shY + 1.6;
      const u = vec(a.o1, a.f1, QS.v ? 2.3 : 2.6), l = vec(a.o2, a.f2, QS.v ? 2 : 2.3);
      out.push({ sx, sy, ex: sx + u[0], ey: sy + u[1], hx: sx + u[0] + l[0], hy: sy + u[1] + l[1] });
    }
    return out;
  }
  function qArm(b, C, g, Dz, K) {
    const an = C.an, fit = Dz.fit;
    if (an === 'penguin') { b.path([[g.sx, g.sy], [g.ex, g.ey], [g.hx, g.hy]], [1.5, 1.3, 0.7], C.S); return; }
    const bare = Dz.bare, sl = fit === 'apron' || fit === 'vest' ? (bare ? C.S : C.In) : C.T, grp = b.k + 1;
    const wide = fit === 'haori' || fit === 'robe';
    b.cap(g.sx, g.sy, g.ex, g.ey, (wide ? 1.6 : 1.35) * (QS.v ? 0.85 : 1), bare ? C.S : sl, { grp });
    b.cap(g.ex, g.ey, g.hx, g.hy, (wide ? 1.5 : 1.25) * (QS.v ? 0.82 : 1), bare || fit === 'dress' ? C.S : sl, { grp: bare || fit === 'dress' ? undefined : grp });
    if (bare && an === 'bear') b.cap(g.ex + (g.hx - g.ex) * 0.3, g.ey + (g.hy - g.ey) * 0.3, g.ex + (g.hx - g.ex) * 0.7, g.ey + (g.hy - g.ey) * 0.7, 1.4, 0x6a4028, { grp: b.k });
    b.ell(g.hx, g.hy + 0.2, QS.v ? 1.1 : 1.45, QS.v ? 1.05 : 1.4, an ? mix(C.S, C.L, 0.4) : C.S, { soft: 1 });
  }
  /* —— 小短腿 + 鞋 —— */
  function qLeg(b, C, view, P, K, k, Dz) {
    const side = view === 1, f = k === 0 ? P.lf : P.rf, s = k === 0 ? -1 : 1, fur = Dz.legs === 'fur' || C.an === 'penguin';
    let hx, ax, ay;
    if (P.sit) { hx = side ? K.tx - 0.5 : K.tx + s * 2; ax = side ? K.tx - 3.6 - k * 0.6 : K.tx + s * 2.6; ay = K.ank; }
    else { hx = side ? K.tx + 0.2 : K.tx + s * 2.0; ax = side ? 16 + f.x * 0.55 : hx + f.x * 0.5; ay = K.ank + f.y * 0.65; }
    const pn = fur ? C.S : C.Pn;
    if (C.an !== 'penguin') b.cap(hx, K.hipY - 0.6, ax, ay - 1.2, 1.55, pn, {});
    const bt = C.Bt, fx = side ? ax - 0.6 : ax, fy = ay - 0.3;
    const sh = b.ell(fx, fy, side ? 2.3 : 1.9, 1.25, bt, {});
    if (!fur) b.on(Math.floor(fx - (side ? 1.6 : 1)), Math.floor(fy - 0.9), mix(bt, LIT, 0.35), sh);
  }
  /* —— 身体和衣服 —— */
  function qTorso(K, view, top, bot, flare) {
    const x = K.tx, s = (top != null ? top : K.shY), h = bot != null ? bot : K.hipY + 0.4, w = K.bw, fl = flare || 0;
    if (view === 1) return [[x - 2.6, s], [x + 2.8, s], [x + 3.4 + fl * 0.6, h], [x - 3.4 - fl, h]];
    return [[x - w + 0.7, s], [x + w - 0.7, s], [x + w + 0.3 + fl, h], [x - w - 0.3 - fl, h]];
  }
  function qBody(b, o, C, view, P, K, fit, Dz, id) {
    const side = view === 1, back = view === 3, x = K.tx, s = K.shY, h = K.hipY, an = C.an, CR = 0xfff8ea;
    if (an === 'penguin') {
      const bd = b.ell(x, (s + h) / 2 + 0.6, K.bw - 0.2, (h - s) / 2 + 1.4, C.S, { soft: 1 });
      if (!back) b.ell(side ? x - 1.2 : x, (s + h) / 2 + 1.2, side ? 2 : 3, (h - s) / 2, C.L, { soft: 1, grp: bd, line: 0 });
      return;
    }
    const long = fit === 'robe' ? K.ank - 1.6 : fit === 'rain' || fit === 'coat' || fit === 'haori' ? h + 1.8 : fit === 'dress' ? h + 2.2 : h + 0.4;
    const flare = fit === 'dress' ? 1.6 : fit === 'rain' || fit === 'robe' ? 1 : fit === 'haori' || fit === 'coat' ? 0.6 : 0;
    const top = fit === 'vest' && Dz.bare ? C.L : fit === 'vest' || fit === 'apron' ? C.In : C.T;
    const t = b.poly(qTorso(K, view, s, long, flare), fit === 'vest' && !Dz.bare ? C.In : top === C.L ? C.S : C.T, { th: 2 });
    const W_ = K.bw, mid = (s + h) / 2;
    const vline = (xx, y0, y1, c, keep) => { if (QS.v && !keep) return; for (let y = Math.floor(y0); y < y1; y++) b.onh(xx, y, c, t); };
    const hline = (x0, x1, y, c, keep) => { if (QS.v && !keep) return; for (let xx = Math.floor(x0); xx < x1; xx++) b.onh(xx, Math.floor(y), c, t); };
    if (fit === 'vest') { // 背心：前面敞开，里面是衬衫（老熊直接露出浅色胸毛）
      if (!back) { const ic = Dz.bare ? C.L : C.In; const fr = side ? [x - 2.6, x - 0.8] : [x - 1.6, x + 1.6]; for (let y = Math.floor(s); y < long; y++) for (let xx = Math.floor(fr[0]); xx < fr[1]; xx++) b.onh(xx, y, y < s + 1 ? mix(ic, SHD, 0.15) : ic, t); }
      const vc = C.T; if (!back) { const e = side ? [[x + 0.2, x + 2.8]] : [[x - W_ - 1, x - 1.6], [x + 1.6, x + W_ + 1]]; for (const [a, z] of e) for (let y = Math.floor(s); y < long; y++) for (let xx = Math.floor(a); xx < z; xx++) b.onh(xx, y, b.tone(vc, (xx - x) * 0.1, 0.2, {}), t); }
      else for (let y = Math.floor(s); y < long; y++) for (let xx = Math.floor(x - W_ - 1); xx < x + W_ + 1; xx++) b.onh(xx, y, vc, t);
      if (id === 'kapi' && !back && !QS.v) { b.onh(Math.floor(x - (side ? 2 : 2.6)), Math.floor(s + 3), GOLD, t); b.onh(Math.floor(x + (side ? -2 : 1.6)), Math.floor(s + 3), GOLD, t); }
    } else if (fit === 'apron') { // 围裙
      if (!back) { const a = side ? x - 3.4 : x - 2.6, z = side ? x - 0.6 : x + 2.6; for (let y = Math.floor(s + 1.6); y < h + 1; y++) for (let xx = Math.floor(a); xx < z; xx++) b.onh(xx, y, y === Math.floor(s + 1.6) ? mix(C.In, LIT, 0.3) : C.In, t); if (!side) { hline(x - 1, x + 1, h - 1.6, mix(C.In, SHD, 0.3)); } }
      hline(x - W_ - 1, x + W_ + 1, mid + 0.2, mix(C.In, SHD, 0.2));
    } else if (fit === 'overalls') { // 背带裤
      if (!back) { const a = side ? x - 2.6 : x - 2.3, z = side ? x + 1 : x + 2.3; for (let y = Math.floor(mid - 0.6); y < h + 1; y++) for (let xx = Math.floor(a); xx < z; xx++) b.onh(xx, y, C.Pn, t); for (let y = Math.floor(s); y < h + 1; y++) for (let xx = Math.floor(x - W_ - 1); xx < x + W_ + 1; xx++) if (y >= mid + 1.4) b.onh(xx, y, mix(C.Pn, SHD, 0.12), t); if (!side) { vline(Math.floor(x - 2.6), s, mid, C.Pn, 1); vline(Math.floor(x + 1.6), s, mid, C.Pn, 1); if (!QS.v) { b.onh(Math.floor(x - 2), Math.floor(mid - 0.4), 0xf8d040, t); b.onh(Math.floor(x + 1), Math.floor(mid - 0.4), 0xf8d040, t); } } }
      else { for (let y = Math.floor(mid); y < h + 1; y++) for (let xx = Math.floor(x - W_ - 1); xx < x + W_ + 1; xx++) b.onh(xx, y, C.Pn, t); }
    } else if (fit === 'sweater') { hline(x - W_ - 1, x + W_ + 1, s + 2, CR); hline(x - W_ - 1, x + W_ + 1, s + 4, CR); hline(x - W_ - 1, x + W_ + 1, h - 0.4, mix(C.T, SHD, 0.3)); }
    else if (fit === 'jacket') { if (!back && !side) { for (let y = Math.floor(s); y < h + 0.4; y++) for (let xx = Math.floor(x - 1); xx < x + 1; xx++) b.onh(xx, y, C.In, t); vline(Math.floor(x - 1.4), s + 0.6, h + 0.4, mix(C.T, SHD, 0.35)); } hline(x - W_ - 1, x + W_ + 1, h - 0.2, mix(C.T, SHD, 0.3)); }
    else if (fit === 'dress') { if (!back) { hline(x - 1.6, x + 1.6, s, CR, 1); if (!side) { hline(x - 2, x - 1, s + 1, CR, 1); hline(x + 1, x + 2, s + 1, CR, 1); } } hline(x - W_ - 3, x + W_ + 3, long - 1, mix(C.T, LIT, 0.35)); hline(x - W_ - 3, x + W_ + 3, mid + 0.6, mix(C.T, SHD, 0.25)); }
    else if (fit === 'coat' || fit === 'haori') { // 外套 / 羽织：前襟敞开，腰带
      if (!back) { const a = side ? x - 3 : x - 1.2, z = side ? x - 1.4 : x + 1.2; for (let y = Math.floor(s); y < long; y++) for (let xx = Math.floor(a); xx < z; xx++) b.onh(xx, y, C.In, t); }
      if (fit === 'haori') { const sc = Dz.sash || GOLD; hline(x - W_ - 1, x + W_ + 1, mid + 1, sc, 1); hline(x - W_ - 1, x + W_ + 1, mid + 2, mix(sc, SHD, 0.3), 1); if (!back && !side && !QS.v) { b.onh(Math.floor(x - W_ + 0.6), Math.floor(s + 1.4), mix(C.T, LIT, 0.4), t); b.onh(Math.floor(x + W_ - 1.6), Math.floor(s + 1.4), mix(C.T, LIT, 0.4), t); } }
      else hline(x - W_ - 2, x + W_ + 2, long - 1, mix(C.T, SHD, 0.3));
    } else if (fit === 'rain') { // 雨衣：大翻领、白扣子
      if (!back && !QS.v) { if (!side) { hline(x - 2.4, x + 2.4, s, mix(C.T, LIT, 0.45)); for (let y = s + 2; y < long - 1; y += 2.2) b.onh(Math.floor(x), Math.floor(y), 0xffffff, t); } else for (let y = s + 2; y < long - 1; y += 2.2) b.onh(Math.floor(x - 2.4), Math.floor(y), 0xffffff, t); }
      hline(x - W_ - 2, x + W_ + 2, long - 1, mix(C.T, SHD, 0.3));
    } else if (fit === 'robe') { hline(x - W_ - 2, x + W_ + 2, mid + 1, C.In, 1); hline(x - W_ - 2, x + W_ + 2, mid + 2, mix(C.In, SHD, 0.3)); if (!back && !side) vline(Math.floor(x - 0.5), s, long, mix(C.T, SHD, 0.3)); }
    else { hline(x - W_ - 1, x + W_ + 1, h - 0.2, mix(C.T, SHD, 0.3)); if (!back && an) { const bl = b.ell(side ? x - 1.4 : x, mid + 0.8, side ? 1.6 : 2.4, 2, C.L, { soft: 1, grp: t, line: 0 }); void bl; } }
  }
  /* —— 身后：尾巴、长发、披风、背包、鱼竿 —— */
  function qBehind(b, o, C, view, P, K, id, fit) {
    const side = view === 1, back = view === 3, an = C.an, t = P.tail || 0, x = K.tx, hy = K.hipY, F = C.S;
    if (id === 'xiaoxue') { const c = 0x9ad8f0, s = K.shY; if (side) b.poly([[x + 0.6, s], [x + 2.6, s], [x + 4.6 + P.hair * 0.6, hy + 1.6], [x + 1.2, hy + 2]], c, { th: 2 }); else b.poly([[x - K.bw + 0.4, s], [x + K.bw - 0.4, s], [x + K.bw + 1.6 + P.hair * 0.3, hy + 2], [x - K.bw - 1.6, hy + 2]], c, { th: 2.4 }); }
    if (id === 'amo') { const rx = side ? x + 2 : x + 3; b.ln(rx - 6, K.shY - 4, rx + 3, hy + 1, 0x8a5a2a, {}); b.hp(Math.floor(rx - 6), Math.floor(K.shY - 5), 0xd0a060); }
    if (id === 'kapi') { const bx = side ? x + 3.2 : x, p = b.box(Math.round(bx - (side ? 1 : 3.4)), Math.round(K.shY + 0.4), side ? 3 : 7, 6, 0x8a6a3a, { rr: 1 }); if (back) { b.on(Math.round(bx - 2.4), Math.round(K.shY + 2), 0xb08a50, p); b.on(Math.round(bx + 1.4), Math.round(K.shY + 2), 0xb08a50, p); } }
    if (an === 'squirrel') { // 大蓬松尾巴：比头还高，卷起来
      const sx = side ? x + 3 : x + 3.4, sw = t * 0.8;
      const tl = b.path([[sx - 1, hy], [sx + 3 + sw * 0.4, hy - 4], [sx + 4.2 + sw, K.shY - 6], [sx + 2.6 + sw, K.cy - 6], [sx + 0.4 + sw * 0.6, K.cy - 6.2]], [2.2, 3.4, 3.8, 3.2, 1.8], F, { soft: 1 });
      for (let i = 0; i < 4; i++) b.onh(Math.floor(sx + 2.6 + sw * 0.8 - i * 0.3), Math.floor(K.shY - 3 - i * 2), mix(F, LIT, 0.45), tl);
      b.path([[sx + 3.4 + sw, K.shY - 5], [sx + 2 + sw, K.cy - 4.4]], [1, 0.7], C.L, { grp: tl, line: 0 });
    }
    if (an === 'fox') { // 蓬蓬的大尾巴，白尾尖
      const sx = side ? x + 3 : x + 3.4, sw = t * 0.8;
      const tl = b.path([[sx - 1, hy], [sx + 3 + sw * 0.4, hy - 2.4], [sx + 4.6 + sw, hy - 5.6], [sx + 3.8 + sw, hy - 8.6]], [1.8, 2.9, 2.7, 1.6], F, { soft: 1 });
      b.path([[sx + 4.4 + sw, hy - 6.6], [sx + 3.8 + sw, hy - 8.6]], [1.6, 1.2], C.L, { grp: tl, line: 0 });
    }
    if (an === 'cat') { const sx = side ? x + 3 : x + 3.2; b.path([[sx - 1, hy - 0.6], [sx + 2.4, hy - 1.6 + t * 0.6], [sx + 3.6, hy - 5 + t], [sx + 2.8 + t * 0.6, hy - 7.6]], [1, 1, 0.9, 0.8], F, {}); }
    if (an === 'rabbit' || an === 'deer') { if (side || back) b.ell(side ? x + 3.4 : x, hy - 0.6, 1.8, 1.7, an === 'rabbit' ? 0xffffff : C.L, { soft: 1 }); }
    if (an === 'bear' || an === 'capy') { if (side || back) b.ell(side ? x + 3.4 : x, hy - 0.8, 1.3, 1.2, F, {}); }
    if (an === 'penguin' && (side || back)) b.tri(side ? x + 2.6 : x - 1.2, hy - 0.6, side ? x + 5 : x + 1.2, hy + 0.8, side ? x + 2.6 : x, hy + 1.6, F, {});
  }
  /* —— 头 —— */
  function qHead(b, o, C, view, P, K) {
    const an = C.an, side = view === 1, back = view === 3, { cx, cy, rx, ry } = K, F = an === 'penguin' ? C.S : C.S;
    if (an === 'capy') { // 方方的大脑袋
      const h = b.ell(cx + (side ? 0.4 : 0), cy, rx, ry, F, { soft: 1 });
      if (!back) { const mx = side ? cx - rx + 2.8 : cx, mz = b.ell(mx, cy + 2.4, side ? 3.4 : 4.6, 2.6, mix(F, C.L, 0.35), { soft: 1, grp: h }); if (side) { b.hp(Math.floor(mx - 2.6), Math.floor(cy + 1.6), mix(F, INK, 0.6)); } else { b.hp(Math.floor(cx - 2), Math.floor(cy + 1.6), mix(F, INK, 0.6)); b.hp(Math.floor(cx + 1), Math.floor(cy + 1.6), mix(F, INK, 0.6)); } void mz; }
      return h;
    }
    const h = b.ell(cx + (side ? 0.4 : 0), cy, rx, ry, F, { soft: 1 });
    // 头顶一道暖色的受光面（两格宽，不是一圈亮边）
    if (!back) for (let i = -3; i <= 1; i++) b.onh(Math.floor(cx + i - (side ? 0.6 : 1.4)), Math.floor(cy - ry + 1.2 + Math.abs(i + 1) * 0.35), mix(F, LIT, 0.3), h);
    if (an === 'penguin' && !back) { // 白脸
      if (side) b.ell(cx - 2.2, cy + 1, 4.2, 4.4, C.L, { soft: 1, grp: h, line: 0 });
      else { b.ell(cx - 2.6, cy + 1, 3.6, 4.4, C.L, { soft: 1, grp: h, line: 0 }); b.ell(cx + 2.6, cy + 1, 3.6, 4.4, C.L, { soft: 1, grp: h, line: 0 }); }
    }
    if (QS.v && an === 'bear' && !back) { const mx = side ? cx - rx + 2.2 : cx, my = cy + 3.2; b.ell(mx, my, side ? 2 : 2.4, 1.6, mix(F, C.L, 0.55), { soft: 1, grp: h, line: 0 }); b.hp(Math.floor(side ? mx - 1.8 : mx - 1), Math.floor(my - 0.8), 0x3a2228); b.hp(Math.floor(side ? mx - 0.8 : mx), Math.floor(my - 0.8), 0x3a2228); }
    else if ((an === 'bear' || an === 'squirrel' || an === 'deer') && !back && !QS.v) { const mx = side ? cx - rx + 2.2 : cx; b.ell(mx, cy + 2.6, side ? 2.4 : 2.8, 2, mix(F, C.L, 0.55), { soft: 1, grp: h, line: 0 }); const n = an === 'deer' ? mix(F, INK, 0.55) : 0x3a2228; if (side) { b.hp(Math.floor(mx - 2.2), Math.floor(cy + 1.6), n); b.hp(Math.floor(mx - 1.2), Math.floor(cy + 1.6), n); } else { b.hp(Math.floor(cx - 1), Math.floor(cy + 1.6), n); b.hp(Math.floor(cx), Math.floor(cy + 1.6), n); } }
    if (an === 'cat' && !back && !QS.v) { const mx = side ? cx - rx + 2 : cx; b.ell(mx, cy + 2.8, side ? 2 : 2.6, 1.6, mix(F, C.L, 0.5), { soft: 1, grp: h, line: 0 }); b.hp(Math.floor(side ? mx - 1.8 : cx - 0.5), Math.floor(cy + 1.8), 0xf0889a); if (!side) b.hp(Math.floor(cx - 0.5) + 0, Math.floor(cy + 1.8), 0xf0889a); }
    if (an === 'fox' && !back) { const mx = side ? cx - rx + 2.6 : cx; b.ell(mx, cy + 3.4, side ? 2.6 : 3.4, 1.9, C.L, { soft: 1, grp: h, line: 0 }); b.hp(Math.floor(side ? mx - 2.2 : mx - 0.5), Math.floor(cy + 2.4), 0x3a2228); }
    if (an === 'bot' && !back) { b.onh(Math.floor(cx - (side ? 0 : 3)), Math.floor(cy - ry + 2.6), 0x5ff0e8, h); b.onh(Math.floor(cx - (side ? -1 : 2)), Math.floor(cy - ry + 2.6), 0x5ff0e8, h); }
    if (an === 'frog') { const E = side ? [cx - 2.6] : [cx - 4.4, cx + 4.4]; for (const ex of E) b.ell(ex, cy - ry + 0.6, 3, 2.8, F, { soft: 1 }); } // 青蛙：头顶两个鼓鼓的眼包
    if (an === 'rabbit' && !back && !QS.v) b.ell(side ? cx - rx + 2.2 : cx, cy + 2.6, side ? 1.8 : 2.2, 1.4, mix(F, 0xffffff, 0.5), { soft: 1, grp: h, line: 0 });
    return h;
  }
  /* —— 耳朵 / 角 —— */
  function qEars(b, o, C, view, P, K, when) {
    const an = C.an, side = view === 1, back = view === 3, e = P.ear || 0, { cx, cy, rx, ry } = K, F = C.S, IN = 0xf6a6b8;
    if (an === 'sprout') { // 芽芽：头顶一根小芽，两片叶子跟着身体慢半拍地晃
      const sx = cx + (side ? 0.8 : 0) + e * 0.4, top = cy - ry;
      b.path([[cx + (side ? 0.6 : 0), top + 1.4], [sx + 0.2, top - 1.8], [sx + 0.4, top - 3.2]], [0.75, 0.7, 0.6], 0x4f9e5a, {});
      const L1 = b.ell(sx - 2.6, top - 3.2 + e * 0.3, 2.7, 1.45, 0x6cbf6a, { soft: 1 }); b.onh(Math.floor(sx - 3.6), Math.floor(top - 3.9 + e * 0.3), 0x9be08a, L1);
      const L2 = b.ell(sx + 3, top - 4 - e * 0.3, 2.9, 1.55, 0x7ccf74, { soft: 1 }); b.onh(Math.floor(sx + 2), Math.floor(top - 4.8 - e * 0.3), 0xb4ec9e, L2);
      return;
    }
    if (an === 'bot') { // 铁蛋：头顶天线 + 发光小球，两边螺丝耳
      const ax = cx + (side ? 1.2 : 1.6) + e * 0.4, top = cy - ry;
      b.path([[cx + (side ? 1 : 1.4), top + 1.2], [ax, top - 2.8]], [0.6, 0.55], 0x6a7088, {});
      const ball = b.ell(ax, top - 3.8, 1.6, 1.6, 0xff7a9a, { soft: 1 }); b.onh(Math.floor(ax - 0.6), Math.floor(top - 4.6), 0xffe0ea, ball);
      const es = side ? [cx + 3.8] : [cx - rx - 0.2, cx + rx + 0.2]; es.forEach((ex) => { const bo = b.ell(ex, cy + 0.8, 1.3, 2.1, mix(F, SHD, 0.28), {}); b.onh(Math.floor(ex), Math.floor(cy + 0.4), 0x5ff0e8, bo); });
      return;
    }
    if (an === 'fox') { // 狐灵：大尖耳朵，耳尖带一点灵光
      const xs = side ? [cx + 1.4] : [cx - 4.4, cx + 4.4];
      xs.forEach((ex, i) => { const d = side ? 1 : i ? 1 : -1, ty = cy - ry - 4.4 - (e < 0 ? 0.6 : 0) + Math.max(0, e) * 0.6;
        b.tri(ex - 2.8, cy - ry + 3, ex + 2.8, cy - ry + 3, ex + d * 1.4, ty, F, {});
        if (!back) b.tri(ex - 1.2, cy - ry + 2.4, ex + 1.2, cy - ry + 2.4, ex + d * 1.1, ty + 2, 0xfff0e4, {});
        b.hp(Math.floor(ex + d * 1.4), Math.floor(ty + 0.4), 0xb8f4ff); });
      return;
    }
    if (an === 'rabbit') {
      const xs = side ? [cx + 1.6] : [cx - 2.6, cx + 2.6];
      xs.forEach((ex, i) => { const tilt = (i ? 1 : -1) * (0.6 + e * 0.35) + (side ? 1.2 + e * 0.5 : 0); const top = [ex + tilt * 1.6, cy - ry - 6 + Math.max(0, e) * 0.8]; const ear = b.path([[ex, cy - ry + 2], [ex + tilt * 0.8, cy - ry - 2.4], top], [1.8, 1.9, 1.2], F, { soft: 1 }); if (!back) b.path([[ex + 0.2, cy - ry + 1], [ex + tilt * 0.8 + 0.2, cy - ry - 2.4], [top[0] + 0.2, top[1] + 1.4]], [0.6, 0.8, 0.4], IN, { grp: ear, line: 0 }); });
      return;
    }
    if (an === 'cat') { const xs = side ? [cx + 1.6] : [cx - 4.6, cx + 4.6]; xs.forEach((ex, i) => { const d = side ? 1 : i ? 1 : -1, ear = b.tri(ex - 2.4, cy - ry + 2.6, ex + 2.4, cy - ry + 2.6, ex + d * 1 + (side ? 0.6 : 0), cy - ry - 2.6 - (e < 0 ? 0.6 : 0) + Math.max(0, e) * 0.6, F, {}); if (!back) b.tri(ex - 1, cy - ry + 2, ex + 1, cy - ry + 2, ex + d * 0.6 + (side ? 0.4 : 0), cy - ry - 0.6, IN, { grp: ear, line: 0, flat: 1 }); }); if (!back && !side) for (const s of [-1, 1]) { b.ln(cx + s * 5, cy + 2.4, cx + s * 8.4, cy + 1.6, mix(F, INK, 0.45), { thin: 1 }); b.ln(cx + s * 5, cy + 3.4, cx + s * 8.4, cy + 3.8, mix(F, INK, 0.45), { thin: 1 }); } return; }
    if (an === 'bear' || an === 'squirrel') { const xs = side ? [cx + 2] : [cx - 5.4, cx + 5.4]; xs.forEach((ex) => { const r = an === 'bear' ? 2.3 : 1.9, ear = b.ell(ex, cy - ry + 1.6 - (an === 'squirrel' ? 0.8 : 0), r, r * (an === 'squirrel' ? 1.25 : 1), F, { soft: 1 }); if (!back) b.ell(ex, cy - ry + 1.9 - (an === 'squirrel' ? 0.8 : 0), r * 0.5, r * 0.55, an === 'bear' ? mix(F, C.L, 0.4) : IN, { grp: ear, line: 0 }); if (an === 'squirrel') b.path([[ex, cy - ry], [ex + 0.4, cy - ry - 2.4 + e * 0.4]], [0.8, 0.3], mix(F, SHD, 0.2), {}); }); return; }
    if (an === 'capy') { const xs = side ? [cx + 2.6] : [cx - 5.6, cx + 5.6]; xs.forEach((ex) => b.ell(ex, cy - ry + 1.4, 1.3, 1.1, mix(F, SHD, 0.15), {})); return; }
    if (an === 'deer') { // 鹿角 + 横着的耳朵
      const xs = side ? [[cx + 1, 1]] : [[cx - 3.2, -1], [cx + 3.2, 1]], AC = 0xd8b07a;
      xs.forEach(([ex, d]) => { b.path([[ex, cy - ry + 1.4], [ex + d * 0.6, cy - ry - 2.4], [ex + d * 2.4, cy - ry - 4.6]], [0.75, 0.7, 0.5], AC, {}); b.path([[ex + d * 0.5, cy - ry - 1.6], [ex - d * 1.4, cy - ry - 3.6]], [0.6, 0.45], AC, {}); });
      const es = side ? [[cx + 4.4, 1]] : [[cx - rx - 0.4, -1], [cx + rx + 0.4, 1]]; es.forEach(([ex, d]) => { const er = b.ell(ex, cy - 2.2 + e * 0.3, 2.2, 1.1, F, {}); b.on(Math.floor(ex - d * 0.4), Math.floor(cy - 2.2), mix(F, 0xf6a6b8, 0.5), er); });
    }
  }
  /* —— 脸：亮晶晶的大眼睛 —— */
  const QEYE = {
    n: ['DD', 'WD', 'DD', 'II'], side: ['D', 'W', 'D', 'I'], b: ['..', '..', 'DD'], h: ['.D.', 'D.D'], z: ['...', 'DDD'], x: ['D.D', '.D.', 'D.D'], d: ['DDD', 'D.D', 'DDD'],
    s: ['DDD', 'DWD', 'DDD'], half: ['..', 'DD', 'WD', 'DI'], an: ['DD', 'WD', 'DD', 'II'],
  };
  G.QEYE = QEYE;
  function qFace(b, o, C, view, P, K) {
    if (QS.v) return qFace2(b, o, C, view, P, K);
    const an = C.an, side = view === 1, fk = P.face, { cx, cy, rx } = K;
    let ek = { n: 'n', b: 'b', h: 'h', o: 'h', x: 'x', z: 'z', d: 'd', s: 'n', a: 'n', sh: 'x', sad: 'n' }[fk] || 'n';
    if ((o.id === 'amo' || an === 'capy') && ek === 'n' && fk !== 'a') ek = 'half';
    const E = 0x2a1622, cm = { D: E, W: 0xffffff, I: an ? 0x6a5a8a : mix(C.iris, 0xffffff, 0.25) };
    const ey = Math.round(cy - (an === 'frog' ? 0 : 0.4));
    const pr = (x, y, k, m) => { let rows = QEYE[k] || QEYE.n; if (side && k === 'n') rows = QEYE.side; pp(b, x, y + (rows.length === 2 ? 1 : 0) + (k === 'b' || k === 'z' ? -1 : 0), m ? mir(rows) : rows, cm); };
    if (an === 'frog') { const xs = side ? [cx - 2.6] : [cx - 4.4, cx + 4.4], fy = cy - K.ry + 0.6; xs.forEach((bx, i) => { if (ek === 'n' || ek === 's') { b.ell(bx, fy, 2, 1.9, 0xffffff, { flat: 1, line: 0 }); pp(b, Math.round(bx - (side ? 1.6 : 1)), Math.round(fy - 1), ['WD', 'DD'], cm); } else pr(Math.round(bx - 1), Math.round(fy - 1), ek, i === 1 && (ek === 'x' || ek === 'h')); }); }
    else if (side) pr(Math.round(cx - rx + 3), ey, ek);
    else { pr(Math.round(cx - 4.4), ey, ek); pr(Math.round(cx + 2.4) - ((QEYE[ek] || QEYE.n)[0].length - 2), ey, ek, ek === 'x' || ek === 'd'); }
    // 眉毛：生气、难过；老熊天生浓眉
    if ((fk === 'a' || fk === 'sad' || o.id === 'laoxiong') && !side && an !== 'frog') {
      const bc = o.id === 'laoxiong' ? mix(C.S, INK, 0.6) : E, rows = fk === 'a' ? ['D..', '.DD'] : fk === 'sad' ? ['.DD', 'D..'] : ['DDD'];
      pp(b, Math.round(cx - 5), ey - 2, rows, { D: bc }); pp(b, Math.round(cx + 2), ey - 2, mir(rows), { D: bc });
    }
    // 腮红（两格）
    if (!(an === 'penguin' && false)) { const by = ey + 3, bc = 0xf28a98; if (side) { b.hp(Math.round(cx - rx + 3.4), by, bc); b.hp(Math.round(cx - rx + 4.4), by, mix(bc, C.S, 0.4)); } else { b.hp(Math.round(cx - 6), by, bc); b.hp(Math.round(cx - 5), by, bc); b.hp(Math.round(cx + 4), by, bc); b.hp(Math.round(cx + 5), by, bc); } }
    // 嘴
    if (an === 'penguin') { const bk = 0xf0a030; if (side) b.tri(cx - rx - 1.6, cy + 2.4, cx - rx + 2, cy + 1.2, cx - rx + 2, cy + 3.4, bk, {}); else b.tri(cx - 1.6, cy + 1.8, cx + 1.6, cy + 1.8, cx, cy + 3.8, bk, {}); return; }
    if (an === 'capy' || an === 'bear' || an === 'squirrel' || an === 'deer') { // 嘴长在口鼻上
      const my = Math.round(cy + 3), mc = mix(C.S, INK, 0.55);
      if (side) { b.hp(Math.round(cx - rx + (an === 'capy' ? 1.4 : 1.2)), my, mc); return; }
      if (fk === 'h' || fk === 'o' || fk === 'sh') pp(b, Math.round(cx - 1), my, ['DD', 'PP'], { D: mc, P: 0xf07a8a }); else pp(b, Math.round(cx - 1.5), my, ['.D.', 'D.D'], { D: mc }); return;
    }
    const my = Math.round(cy + (an === 'frog' ? 2.6 : an === 'cat' ? 3 : 3.2)), mc = an ? mix(C.S, INK, 0.6) : 0x9a3a46;
    if (side) { const mx = Math.round(cx - rx + (an === 'frog' ? 1 : 1.8)); if (fk === 'o' || fk === 'sh' || fk === 's') { b.hp(mx, my, mc); b.hp(mx, my + 1, 0xf07a8a); } else b.hp(mx, my, mc); return; }
    if (an === 'frog') { pp(b, Math.round(cx - 3), my, fk === 'h' || fk === 'o' ? ['D....D', '.DDDD.'] : ['DDDDDD'], { D: mc }); return; }
    if (an === 'cat') { pp(b, Math.round(cx - 1), my, ['D.D', '.D.'].map((r) => r), { D: mc }); return; }
    const M = { n: ['D.D', '.D.'], h: ['DDD', 'PPP', '.P.'], o: ['.D.', 'DPD', '.D.'], sh: ['DDD', 'DPD', 'DDD'], s: ['DDD'], x: ['.D.', 'D.D'], a: ['DDD'], sad: ['.D.', 'D.D'], d: ['DDD'] }[fk] || ['D.D', '.D.'];
    pp(b, Math.round(cx - 1.5), my, M, { D: mc, P: 0xf07a8a });
  }

  /* —— 新脸：眼睛低一点、分开一点（娃娃脸），小嘴，腮红贴在眼角下面 —— */
  const QE2 = {
    1: { n: ['DD', 'WD', 'DD'], half: ['DD', 'WD'], dy: 0.8, ex: 4.6 },
    2: { n: ['DDD', 'WDD', 'DDD', '.D.'], half: ['DDD', 'WDD', '.D.'], dy: 0.3, ex: 4.8 },
    3: { n: ['WD', 'DD'], half: ['DD'], dy: 1.2, ex: 5.2 },
  };
  // 圆框眼镜：对准小豆豆眼画一圈圆角框（v>0），返回 false 表示走老画法
  function qGlass(b, K, side, g) {
    if (!QS.v) return false;
    const St = QE2[QS.v] || QE2[1], { cx, cy, rx } = K, w = St.n[0].length, H_ = St.n.length, ey = Math.round(cy + St.dy);
    const rim = (x) => { const x0 = x - 1, y0 = ey - 1, W2 = w + 2, H2 = H_ + 2; for (let i = 1; i < W2 - 1; i++) { b.hp(x0 + i, y0, g); b.hp(x0 + i, y0 + H2 - 1, g); } for (let j = 1; j < H2 - 1; j++) { b.hp(x0, y0 + j, g); b.hp(x0 + W2 - 1, y0 + j, g); } b.hp(x0 + 1, y0 + 1, 0xdff4ff); };
    if (side) { rim(Math.round(cx - rx + 3.6 - w / 2)); return true; }
    const xL = Math.round(cx - St.ex + 1 - w / 2), xR = Math.round(cx + St.ex - 1 - w / 2);
    rim(xL); rim(xR); for (let x = xL + w + 1; x < xR - 1; x++) b.hp(x, ey, g);
    return true;
  }
  function qFace2(b, o, C, view, P, K) {
    const an = C.an, side = view === 1, fk = P.face, { cx, cy, rx } = K, St = QE2[QS.v] || QE2[1];
    let ek = { n: 'n', b: 'b', h: 'h', o: 'h', x: 'x', z: 'z', d: 'd', s: 'n', a: 'n', sh: 'x', sad: 'n' }[fk] || 'n';
    // 深色毛（阿墨）：金色猫眼，不然黑眼睛埋在黑毛里看不见
    const dkFur = an === 'cat' && lum(C.S) < 0.42;
    const E = 0x2a1622, cm = dkFur ? { D: 0xf6c844, W: 0xffffff, I: 0xf6c844 } : { D: E, W: 0xffffff, I: an ? 0x6a5a8a : mix(C.iris, 0xffffff, 0.3) };
    const H_ = St.n.length, w = St.n[0].length, ey = Math.round(cy + St.dy);
    const rowsOf = (k) => k === 'n' ? St.n : k === 'half' ? St.half : k === 'b' ? [Array(w + 1).join('D')] : k === 'z' ? [Array(w + 1).join('D')] : k === 'h' ? ['.D.', 'D.D'] : k === 'x' ? ['D.D', '.D.', 'D.D'] : k === 'd' ? ['DDD', 'D.D', 'DD.'] : St.n;
    const put = (c, k) => { const r = rowsOf(k), ww = r[0].length; const dy = k === 'half' ? H_ - r.length : k === 'b' || k === 'z' ? H_ - 1 : k === 'h' ? Math.max(0, H_ - 3) : Math.max(0, Math.floor((H_ - r.length) / 2)); pp(b, Math.round(c - ww / 2), ey + dy, r, cm); };
    const lc = cx - St.ex + 1, rc = cx + St.ex - 1, sc = cx - rx + 3.6;
    if (an === 'frog') { const xs = side ? [cx - 2.6] : [cx - 4.4, cx + 4.4], fy = cy - K.ry + 0.6; xs.forEach((bx) => { b.ell(bx, fy, 2, 1.9, 0xffffff, { flat: 1, line: 0 }); if (ek === 'n' || ek === 'half') pp(b, Math.round(bx - (side ? 1.6 : 1)), Math.round(fy - 1), ['WD', 'DD'], cm); else pp(b, Math.round(bx - 1.5), Math.round(fy - 1), ek === 'h' ? ['.D.', 'D.D'] : ek === 'x' ? ['D.D', '.D.', 'D.D'] : ['DDD'], cm); }); }
    else if (side) put(sc, ek); else { put(lc, ek); put(rc, ek); }
    const eb = ey + H_; // 眼睛下面那一行
    // 眉毛
    if ((fk === 'a' || fk === 'sad' || o.id === 'laoxiong') && !side && an !== 'frog') { const bc = o.id === 'laoxiong' ? mix(C.S, INK, 0.6) : E, rows = fk === 'a' ? ['DD.', '..D'] : fk === 'sad' ? ['..D', 'DD.'] : ['DDD']; pp(b, Math.round(lc - 1.5), ey - 2, rows, { D: bc }); pp(b, Math.round(rc - 1.5), ey - 2, mir(rows), { D: bc }); }
    // 腮红：贴在眼角外下方，两格
    const bc = mix(0xf28a98, C.S, an === 'penguin' ? 0 : 0.2);
    if (an !== 'frog') { if (side) { b.hp(Math.round(sc + 1), eb, bc); b.hp(Math.round(sc + 2), eb, mix(bc, C.S, 0.4)); } else { const L0 = Math.round(lc - w / 2) - 1, R0 = Math.round(rc - w / 2) + w - 1; b.hp(L0, eb, bc); b.hp(L0 + 1, eb, bc); b.hp(R0, eb, bc); b.hp(R0 + 1, eb, bc); } }
    else if (!side) { b.hp(Math.round(cx - 6), Math.round(cy + 1.4), bc); b.hp(Math.round(cx - 5), Math.round(cy + 1.4), bc); b.hp(Math.round(cx + 4), Math.round(cy + 1.4), bc); b.hp(Math.round(cx + 5), Math.round(cy + 1.4), bc); }
    // 鼻子、嘴
    const open = fk === 'h' || fk === 'o' || fk === 'sh' || fk === 's';
    if (an === 'penguin') { const bk = 0xf0a030, by = eb - 0.4; if (side) b.tri(cx - rx - 1.2, by + 0.6, cx - rx + 2, by - 0.4, cx - rx + 2, by + 1.6, bk, {}); else b.tri(cx - 1.4, by, cx + 1.4, by, cx, by + 1.8, bk, {}); return; }
    if (an === 'bear' || an === 'capy') { if (open && !side) pp(b, Math.round(cx - 1), Math.round(cy + (an === 'capy' ? 3.6 : 4)), ['PP'], { P: 0xf07a8a }); return; }
    if (an === 'frog') { const my = Math.round(cy + 2.4), mc = mix(C.S, INK, 0.55); if (side) b.hp(Math.round(cx - rx + 1.4), my, mc); else pp(b, Math.round(cx - 2), my, open ? ['D..D', '.PP.'] : ['.DD.'], { D: mc, P: 0xf07a8a }); return; }
    if (an) { // 猫、兔、松鼠、鹿：一颗小鼻子（猫兔粉色），开心时下面张个小嘴
      const nc = an === 'cat' || an === 'rabbit' ? 0xf0889a : mix(C.S, INK, 0.6), ny = eb;
      if (side) { b.hp(Math.round(cx - rx + 1.2), ny, nc); return; }
      b.hp(Math.round(cx - 1), ny, nc); b.hp(Math.round(cx), ny, nc);
      if (open) pp(b, Math.round(cx - 1), ny + 1, ['PP'], { P: 0xf07a8a }); return;
    }
    const mc = mix(C.S, 0x9a3a46, 0.6), my = eb + (QS.v === 2 ? 0 : 1);
    if (side) { b.hp(Math.round(cx - rx + 2), my, open ? 0xf07a8a : mc); return; }
    const M = open ? ['DD', 'PP'] : fk === 'sad' || fk === 'a' ? ['DD'] : fk === 'x' || fk === 'd' ? ['DD'] : ['DD'];
    pp(b, Math.round(cx - 1), my, M, { D: open ? mix(C.S, 0x9a3a46, 0.8) : mc, P: 0xf07a8a });
  }
  /* —— 人类头发：一缕缕的刘海 + 发型 —— */
  function qHairBack(b, o, C, view, P, K) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, { cx, cy, rx, ry } = K, sw = P.hair || 0;
    if (st === 1) { if (side) b.path([[cx + 2, cy - 2], [cx + 4 + sw * 0.6, cy + 4], [cx + 3.4 + sw, cy + 9]], [5, 4.4, 2.6], Hr, { soft: 1 }); else b.ell(cx, cy + 2.6, rx + 0.6, ry + 3.6, Hr, { soft: 1, clip: (x, y) => y > cy - 2 }); }
    if (st === 4) for (const s of side ? [1] : [-1, 1]) { const ax = side ? cx + 3 : cx + s * (rx - 0.6); b.path([[ax, cy - 3], [ax + s * 2.6 + (side ? 1.4 : 0) + sw * 0.4, cy + 2], [ax + s * 1.6 + (side ? 2 : 0) + sw, cy + 7]], [1.8, 2.4, 1.2], Hr, { soft: 1 }); }
    if (st === 6) { const ax = side ? cx + rx - 1 : cx; if (side) b.path([[ax, cy - 3], [ax + 3 + sw * 0.6, cy], [ax + 2.4 + sw, cy + 5]], [2, 2.2, 1], Hr, { soft: 1 }); }
  }
  function qHairFront(b, o, C, view, P, K) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, back = view === 3, { cx, cy, rx, ry } = K, sw = P.hair || 0, hi = mix(Hr, LIT, 0.4), dk = mix(Hr, SHD, 0.35);
    if (back) { // 后脑勺：整片头发 + 几道发缝
      const c = b.ell(cx, cy - 0.4, rx + 0.6, ry + 0.4, Hr, { soft: 1, clip: (x, y) => y < cy + (st === 1 || st === 5 ? ry + 3 : 3.6) });
      for (let i = -1; i <= 1; i++) for (let y = Math.floor(cy - 2); y < cy + 3; y++) b.onh(Math.floor(cx + i * 3), y, dk, c);
      if (st === 1) b.ell(cx, cy + 4, rx + 0.4, 5, Hr, { soft: 1, grp: c });
      if (st === 3) b.ell(cx, cy - ry - 1.2, 2.8, 2.6, Hr, { soft: 1 });
      if (st === 6) b.path([[cx, cy - 1], [cx + sw * 0.6, cy + 4], [cx + sw, cy + 8]], [2, 2.2, 1], Hr, { soft: 1 });
      if (st === 4) for (const s of [-1, 1]) b.path([[cx + s * (rx - 0.6), cy - 3], [cx + s * (rx + 2.2) + sw * 0.4, cy + 2], [cx + s * (rx + 1.4) + sw, cy + 7]], [1.8, 2.4, 1.2], Hr, { soft: 1 });
      if (st === 2) for (let i = -2; i <= 2; i++) b.tri(cx + i * 2.8 - 1.6, cy - ry + 2, cx + i * 2.8 + 1.6, cy - ry + 2, cx + i * 3.2, cy - ry - 2 - (i % 2 ? 0 : 1), Hr, { grp: c });
      return;
    }
    // 头顶的发帽
    const cap = side
      ? b.ell(cx + 1, cy - 1.4, rx + 0.4, ry - 0.2, Hr, { soft: 1, clip: (x, y) => y < cy - 1.6 || x > cx - 0.4 })
      : b.ell(cx, cy - 1.6, rx + 0.6, ry - 0.4, Hr, { soft: 1, clip: (x, y) => y < cy - 2.2 || Math.abs(x + 0.5 - cx) > rx - 1.6 });
    // 刘海：几缕尖尖往下垂（参差不齐）
    const bangs = side ? [[-5.4, 2.6], [-3.4, 1.6], [-1.2, 2.2]] : [[-5.6, 2.2], [-3.2, 3], [-0.6, 1.8], [2, 3], [4.6, 2.2]];
    if (QS.v) { const cl = side ? [[-4.6, 0], [-1.8, 0.6]] : [[-4.8, 0.2], [-1.6, 0.8], [1.6, 0.4], [4.8, 0.2]]; cl.forEach(([dx, d]) => b.ell(cx + dx + (side ? 1 : 0) + sw * 0.15, cy - 2.6 + d, 2.4, 2 + d * 0.5, Hr, { soft: 1, grp: cap })); } // 刘海：几团圆圆的
    else bangs.forEach(([dx, len]) => { const x0 = cx + dx + (side ? 1 : 0); b.tri(x0 - 1.4, cy - 3, x0 + 1.6, cy - 3, x0 + 0.2 + sw * 0.2, cy - 2.8 + len, Hr, { grp: cap }); });
    if (!side) for (const s of [-1, 1]) b.path([[cx + s * (rx - 0.4), cy - 2], [cx + s * (rx + 0.2), cy + 2.4]], [1.4, 0.8], Hr, { grp: cap }); // 鬓角
    // 天使光环：头顶一道亮的弧（两格粗）
    for (let i = -4; i <= 2; i++) { const xx = Math.floor(cx + i + (side ? 1 : -0.6)), yy = Math.floor(cy - ry + 2 + Math.pow((i + 1) / 3.2, 2) * 1.2); b.onh(xx, yy, hi, cap); if (Math.abs(i + 1) < 3) b.onh(xx, yy + 1, mix(Hr, LIT, 0.18), cap); }
    if (st === 1 && !side) for (const s of [-1, 1]) b.path([[cx + s * (rx - 0.6), cy - 2], [cx + s * (rx + 0.6) + sw * 0.3, cy + 4], [cx + s * (rx + 0.2) + sw * 0.5, cy + 8]], [1.6, 1.8, 1.2], Hr, { soft: 1 });
    if (st === 5) for (const s of side ? [1] : [-1, 1]) b.ell(side ? cx + 3 : cx + s * (rx - 0.6), cy + 1.4, 2.4, 3.6, Hr, { soft: 1, grp: cap });
    if (st === 2) for (let i = -2; i <= 2; i++) b.tri(cx + i * 2.8 - 1.8 + (side ? 1.4 : 0), cy - ry + 2.4, cx + i * 2.8 + 1.8 + (side ? 1.4 : 0), cy - ry + 2.4, cx + i * 3.4 + (side ? 2.6 : 0) + (i > 0 ? 0.6 : i < 0 ? -0.6 : 0), cy - ry - 1.8 - (i % 2 ? 0 : 1.2), Hr, { grp: cap });
    if (st === 3) { b.ell(cx + (side ? 2.4 : 0), cy - ry - 1.2, 2.8, 2.6, Hr, { soft: 1 }); }
    if (st === 4 && !side) for (const s of [-1, 1]) b.ell(cx + s * (rx - 0.4), cy - 3, 1.4, 1.4, 0xf06a8a, {}); // 双马尾的小发圈
    if (st === 6 && !side) b.ell(cx + rx - 0.6, cy - 1, 1.8, 2.6, Hr, { soft: 1, grp: cap });
    if (st === 7) for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; b.ell(cx + Math.cos(a) * (rx + 0.2) + (side ? 1 : 0), cy - 1.6 + Math.sin(a) * (ry - 0.6), 1.8, 1.8, Hr, { soft: 1, grp: cap }); }
  }
  function qHat(b, o, C, view, P, K) {
    const h = o.hat || 0, side = view === 1, back = view === 3, { cx, cy, rx, ry } = K;
    if (h === 1) { const c = 0xf0d070, t = cy - ry + 1.4; b.ell(cx + (side ? 0.6 : 0), t + 0.6, rx + 3.2, 1.6, c, {}); b.ell(cx + (side ? 0.8 : 0), t - 1, rx - 2.2, 2.6, c, { clip: (x, y) => y < t + 0.4 }); if (!back) for (let x = -rx + 2.6; x < rx - 2.2; x++) b.hp(Math.floor(cx + x + (side ? 0.8 : 0)), Math.floor(t), 0xd84a4a); }
    else if (h === 2) { const c = 0x4a8fd8; b.ell(cx + (side ? 0.6 : 0), cy - ry + 1.6, rx + 0.4, 3.6, c, { clip: (x, y) => y < cy - ry + 2.4 }); if (side) b.ell(cx - rx + 0.4, cy - ry + 2.4, 3.2, 1, mix(c, SHD, 0.2), {}); else if (!back) b.ell(cx, cy - ry + 2.6, 5.4, 1.2, mix(c, SHD, 0.15), {}); }
    else if (h === 3) { const c = 0xe84a6a, x0 = cx + (side ? 1.6 : 3.6), y0 = cy - ry + 0.6; b.tri(x0, y0, x0 - 3, y0 - 2, x0 - 3, y0 + 2, c, {}); b.tri(x0, y0, x0 + 3, y0 - 2, x0 + 3, y0 + 2, c, {}); b.ell(x0, y0, 1.1, 1.1, mix(c, LIT, 0.2), {}); }
    else if (h === 4) { for (let i = -2; i <= 2; i++) { const x0 = cx + i * 2.8 + (side ? 1.2 : 0), y0 = cy - ry + 1.2 + Math.abs(i) * 0.6; b.ell(x0, y0, 1.3, 1.3, [0xf8a0c0, 0xfff0a0, 0xa0d8f8][(i + 3) % 3], {}); } }
    else if (h === 5 && !back) { const g = 0x4a3a40; if (qGlass(b, K, side, g)) {} else if (side) { b.box(Math.round(cx - rx + 1.4), Math.round(cy - 1.4), 4, 3, g, { flat: 1, line: 0, clip: (x, y) => !(x > cx - rx + 2.4 && x < cx - rx + 4.4 && y > cy - 1.4 && y < cy + 0.6) }); } else for (const s of [-1, 1]) { const x0 = Math.round(cx + (s < 0 ? -5.4 : 1.4)); b.box(x0, Math.round(cy - 1.4), 4, 4, g, { flat: 1, line: 0, clip: (x, y) => !(x > x0 && x < x0 + 2.6 && y > cy - 1.4 && y < cy + 1.6) }); } }
    else if (h === 6) { const c = 0xd84a4a; b.ell(cx + (side ? 0.6 : 0), cy - ry + 1.6, rx + 0.6, 3, c, { clip: (x, y) => y < cy - ry + 3 }); if (side || back) b.path([[cx + (side ? rx - 0.4 : 1), cy - ry + 2.6], [cx + (side ? rx + 2 : 2.6) + (P.hair || 0) * 0.5, cy - ry + 4.6]], [1, 0.6], c, {}); }
  }
  function qScarf(b, C, view, P, K, stripe) {
    const side = view === 1, back = view === 3, c = stripe ? 0xf07898 : 0xd84a4a, x = K.tx, s = K.shY;
    const sc = b.ell(x + (side ? -0.4 : 0), s + 0.8, side ? 3.6 : K.bw + 0.4, 1.8, c, { soft: 1 });
    if (stripe) for (let xx = Math.floor(x - K.bw - 1); xx < x + K.bw + 1; xx += 2) b.onh(xx, Math.floor(s + 0.8), 0xffffff, sc);
    const tail = side ? [[x + 2, s + 1], [x + 4.4 + (P.hair || 0) * 0.8, s + 3.4]] : back ? [[x + 1.4, s + 1], [x + 2 + (P.hair || 0) * 0.4, s + 5]] : [[x + 2, s + 1.4], [x + 2.6, s + 4.6]];
    const tl = b.path(tail, [1.2, 1], c, {});
    if (stripe) b.onh(Math.floor(tail[1][0]), Math.floor(tail[1][1] - 1), 0xffffff, tl);
  }
  /* —— 招牌小配件 —— */
  function qAcc(b, o, C, view, P, K, id) {
    const side = view === 1, back = view === 3, { cx, cy, rx, ry } = K, x = K.tx, s = K.shY;
    if (id === 'tuanzi') { const c = DESIGN.tuanzi.bow; if (!back) { const by = s + 0.6, bx = side ? x - 1.4 : x; b.tri(bx, by, bx - 2.4, by - 1.2, bx - 2.4, by + 1.4, c, {}); b.tri(bx, by, bx + 2.4, by - 1.2, bx + 2.4, by + 1.4, c, {}); b.ell(bx, by, 0.9, 0.9, mix(c, LIT, 0.25), {}); } const fx = side ? cx + 2.6 : cx + 4.4, fy = cy - ry + 0.6; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.ell(fx + Math.cos(a) * 1.1, fy + Math.sin(a) * 1.1, 0.9, 0.9, 0xfff4f8, { line: i === 0 ? 1 : 0 }); } b.hp(Math.floor(fx), Math.floor(fy), 0xf0c040); }
    if (id === 'amo' && !back) { const bx = side ? x - 1.6 : x, c0 = b.ell(bx, s + 0.4, side ? 2.4 : 3.4, 0.9, 0xd84a4a, {}); b.ell(bx, s + 1.6, 1.1, 1.1, GOLD, { grp: c0 }); b.hp(Math.floor(bx - 0.4), Math.floor(s + 1.4), 0xfff4c0); }
    if (id === 'lizi') { if (!side) { const a = back ? [x + 3, x - 2.6] : [x - 3, x + 2.6]; b.ln(a[0], s, a[1], K.hipY - 1.6, 0x7a4a24, { thin: 1 }); const p = b.box(Math.round(back ? x - 4.6 : x + 1.4), Math.round(K.hipY - 2.6), 4, 3, 0xb07a3a, { rr: 1 }); b.on(Math.round(back ? x - 3.6 : x + 2.4), Math.round(K.hipY - 2.6), 0x8a5428, p); } else { b.box(Math.round(x - 0.6), Math.round(K.hipY - 2.6), 3, 3, 0xb07a3a, { rr: 1 }); } }
    if (id === 'bobo') { const lx = cx + (side ? 1.4 : 0), ly = cy - ry - 0.6; const lf = b.ell(lx, ly, 2.8, 1.1, 0x7ad06a, {}); b.ln(lx - 2, ly, lx + 2, ly - 0.4, 0x4a9a3a, { thin: 1 }); b.path([[lx + 0.4, ly - 1], [lx + 1, ly - 2.6], [lx + 2.2, ly - 3]], [0.5, 0.4, 0.3], 0x4a9a3a, { grp: lf }); }
    if (id === 'laoxiong') { const c = 0x3a6ab0, by = Math.floor(cy - ry + 2.6), band = b.box(Math.round(cx - rx - 0.4 + (side ? 0.6 : 0)), by, Math.round(rx * 2 + 0.8), 2, c, { rr: 0, clip: (xx, y) => { const dx = (xx + 0.5 - cx - (side ? 0.4 : 0)) / (rx + 0.6), dy = (y + 0.5 - cy) / (ry + 0.6); return dx * dx + dy * dy <= 1; } }); b.on(Math.round(cx - 3), by, mix(c, LIT, 0.4), band); if (side || back) b.path([[cx + (side ? rx - 0.4 : 1), by + 1], [cx + (side ? rx + 2.6 : 2.4) + (P.hair || 0) * 0.6, by + 3.6]], [0.9, 0.6], c, {}); }
    if (id === 'doc' && !back) { const g = 0x5a4a3a; if (qGlass(b, K, side, 0x4a3226)) {} else if (side) b.box(Math.round(cx - rx + 1.4), Math.round(cy - 1.4), 3, 3, g, { flat: 1, line: 0, clip: (xx, y) => !(xx > cx - rx + 1.4 && xx < cx - rx + 3.4 && y > cy - 1.4 && y < cy + 0.6) }); else { for (const sx of [-1, 1]) { const x0 = Math.round(cx + (sx < 0 ? -5.4 : 1.4)); b.box(x0, Math.round(cy - 1.4), 4, 4, g, { flat: 1, line: 0, clip: (xx, y) => !(xx > x0 && xx < x0 + 2.6 && y > cy - 1.4 && y < cy + 1.6) }); } b.hp(Math.round(cx - 1), Math.round(cy - 1), g); b.hp(Math.round(cx), Math.round(cy - 1), g); } }
  }

  /* —— 帧缓存 —— */
  const flip = (c) => { const f = G.mk(c.width, c.height), g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); f.hd = c.hd; return f; };
  function makeRig(o) {
    const cache = new Map();
    const rig = {
      o,
      n: (pose) => N[pose] || 1,
      // dir: 0 下 1 左 2 右 3 上
      fr(dir, pose, i, face) {
        pose = N[pose] ? pose : 'idle'; i = ((i | 0) % N[pose] + N[pose]) % N[pose];
        const key = dir + pose + i + (face || '');
        let c = cache.get(key); if (c) return c;
        if (dir === 2) c = flip(rig.fr(1, pose, i, face));
        else { const P = poseOf(pose, i, dir); if (face) P.face = face; c = drawQ(o, dir, P); }
        cache.set(key, c); return c;
      },
    };
    return rig;
  }
  // 兼容旧接口：f[dir][k]，k = 0 站 / 1、2 走 / 3 眨眼；另外挂一个 .rig 用于全套动作
  G.charFrames = function (o) {
    const rig = makeRig(o), f = [];
    for (let d = 0; d < 4; d++) f[d] = [rig.fr(d, 'idle', 0), rig.fr(d, 'walk', 1), rig.fr(d, 'walk', 5), rig.fr(d, 'idle', 0, d === 3 ? null : 'b')];
    f.rig = rig;
    return f;
  };
  G.makeRig = makeRig;
  G.npcOpts = (n) => ({ id: n.id, sp: n.sp, skin: n.fur, light: n.light, shirt: n.shirt, pants: n.sp === 'penguin' ? n.fur : '#' + mix(hx(n.fur), INK, 0.18).toString(16).padStart(6, '0') });
  G.portrait = function (opts) {
    const f = makeRig(opts).fr(0, 'idle', 0, 'h'), s = f.hd || 1, c = G.mk(88, 100), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; // 整数倍放大，像素不糊
    g.drawImage(f, 5 * s, 7 * s, 22 * s, 25 * s, 0, 0, 88, 100); // 圆团子：头连耳朵在第 7–32 行
    return c.toDataURL();
  };
  G.rigPose = poseOf;
})();
