/* 莓果岛 — 角色骨架：24×36 精细角色
   每个角色由几十个部件（头、发、耳、躯干、上臂、前臂、手、腿、鞋、尾巴、饰品）拼成，
   每个部件自带三色光影（光从左上来），部件之间自动画一道柔和的分界线，最外圈是带颜色的描边。
   姿势是一组参数（身体起伏、前倾、两只脚、两条手臂的角度、表情……），
   要哪一帧才画哪一帧，画好就缓存。 */
(function () {
  const BI = window.BI, G = BI.G;
  const W = 32, H = 44, RAD = Math.PI / 180;
  G.RIG = { w: W, h: H, foot: 41 }; // 脚底在第 41 行，水平中心 x=16

  /* —— 颜色 —— */
  const hx = (s) => parseInt(s.slice(1, 7), 16);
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
        if ((x > 0 && fr(i - 1)) || (x < w - 1 && fr(i + 1)) || (y > 0 && fr(i - w)) || (y < h - 1 && fr(i + w))) o[i] = mix(c[i], INK, 0.42);
      }
      const out = new Int32Array(o);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (o[i] >= 0) continue;
        let n = -1;
        if (y < h - 1 && o[i + w] >= 0) n = o[i + w]; else if (x > 0 && o[i - 1] >= 0) n = o[i - 1]; else if (x < w - 1 && o[i + 1] >= 0) n = o[i + 1]; else if (y > 0 && o[i - w] >= 0) n = o[i - w];
        if (n >= 0) out[i] = mix(n, INK, 0.74);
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

  /* —— 画一个角色：日式动作 RPG 比例（约 2.8 头身：有脖子、肩、腰、胯、膝盖） ——
     view: 0 正面 1 侧面（朝左）3 背面。每个居民都有自己的招牌打扮，玩家的衣服按款式各有层次。 */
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
  function skel(C, view, P) {
    const B = Object.assign({ legK: 1, wK: 1, headK: 1 }, BODY[C.an] || {}), side = view === 1, lean = side ? P.lean : 0;
    const ank = 39.2, LEG = 11.4 * B.legK, hipY = ank - LEG + P.by, shY = hipY - 8.8, hr = 6.3 * B.headK;
    return { B, ank, LEG, hipY, waist: hipY - 2.9, shY, cy: shY - 1.2 - hr * 0.98 + P.hy, cx: 16 + (side ? lean + P.hx - 0.3 : 0), hr, w: B.wK, lean, tx: 16 + lean * 0.6 };
  }
  function torsoPts(K, view, top, bot) {
    const W_ = K.w, x = K.tx, s = K.shY, h = bot != null ? bot : K.hipY + 0.6, wa = K.waist;
    if (view === 1) return [[x - 1.9, s - 0.4], [x + 2.3, s - 0.4], [x + 2.9, s + 2.4], [x + 2.1, wa], [x + 2.8, h], [x - 2.6, h], [x - 2.0, wa], [x - 3.0, s + 3]];
    return [[x - 4.3 * W_, s + 0.6], [x - 3.2 * W_, s - 0.5], [x + 3.2 * W_, s - 0.5], [x + 4.3 * W_, s + 0.6], [x + 4.0 * W_, s + 3.4], [x + 3.1 * W_, wa], [x + 3.9 * W_, h], [x - 3.9 * W_, h], [x - 3.1 * W_, wa], [x - 4.0 * W_, s + 3.4]];
  }

  function draw(o, view, P) {
    const b = new Buf(), C = pal(o), an = C.an, side = view === 1, back = view === 3, id = o.id || (an === 'capy' ? 'kapi' : an === 'deer' ? 'doc' : '');
    const Dz = DESIGN[id] || { fit: an ? 'vest' : FITS[o.outfit || 0] }, R = {};
    if (Dz.in != null) C.In = Dz.in; if (Dz.pn != null) C.Pn = Dz.pn; if (Dz.bt != null) C.Bt = Dz.bt;
    if (an === 'penguin') { C.Pn = C.S; }
    b.ox = P.sx;
    const K = skel(C, view, P), fit = Dz.fit;
    // —— 身后：长发、尾巴、披风、背着的东西 ——
    if (!back) behind(b, o, C, view, P, K, id, fit);
    if (!an) hairBack(b, o, C, view, P, K);
    if (an && !back) ears(b, o, C, view, P, K, 'pre');
    const arms = armGeo(view, P, K);
    if (side) { b.dim = 1; leg(b, C, view, P, K, 1, Dz); arm(b, C, arms[1], Dz, K); b.dim = 0; }
    if (back) for (const k of [0, 1]) if (arms[k].depth < -0.3) arm(b, C, arms[k], Dz, K);
    if (side) leg(b, C, view, P, K, 0, Dz); else { leg(b, C, view, P, K, 0, Dz); leg(b, C, view, P, K, 1, Dz); }
    body(b, o, C, view, P, K, R, fit, Dz, id);
    if (back) { behind(b, o, C, view, P, K, id, fit); }
    const late = (k) => (side ? k === 0 && arms[0].hy < K.shY : arms[k].hy < K.cy + 4 && !(back && arms[k].depth < -0.3));
    if (side) { if (!late(0)) arm(b, C, arms[0], Dz, K); }
    else for (const k of [0, 1]) if (!(back && arms[k].depth < -0.3) && !late(k)) arm(b, C, arms[k], Dz, K);
    // —— 脖子、头 ——
    b.cap(K.cx + (side ? 0.4 : 0), K.cy + 4.6, K.tx + (side ? 0.2 : 0), K.shY + 0.4, 1.25 * (an === 'bear' || an === 'capy' ? 1.4 : 1), an === 'penguin' ? C.S : C.S, { soft: 1 });
    if (fit === 'coat' || id === 'xiaoxue') scarf(b, C, view, P, K, id === 'xiaoxue' ? 0xf07898 : 0xd84a4a, id === 'xiaoxue');
    head(b, o, C, view, P, K, R);
    if (!back) face(b, o, C, view, P, K, R);
    if (!an) hairFront(b, o, C, view, P, K, R);
    if (an) ears(b, o, C, view, P, K, 'post');
    if (!an) hat(b, o, C, view, P, K);
    acc(b, o, C, view, P, K, R, id);
    for (const k of side ? [0] : [0, 1]) if (late(k)) arm(b, C, arms[k], Dz, K);
    return b.done();
  }

  /* —— 手臂：上臂 + 前臂 + 手 —— */
  function armGeo(view, P, K) {
    const side = view === 1, out = [];
    for (let k = 0; k < 2; k++) {
      const a = P.A[k], s = k === 0 ? -1 : 1;
      const vec = (o, f, L) => {
        const so = Math.sin(o * RAD), co = Math.cos(o * RAD), sf = Math.sin(f * RAD), cf = Math.cos(f * RAD);
        const vx = s * so, vy = co * cf, vz = co * sf;
        if (side) return [-vz * L, vy * L, k === 0 ? 1 : -1];
        return [vx * L, vy * L, view === 3 ? -vz : vz];
      };
      const sx = side ? K.tx + 0.3 + (k ? 1.1 : 0) : K.tx + s * 4.0 * K.w, sy = K.shY + 1.1;
      const u = vec(a.o1, a.f1, 4.7), l = vec(a.o2, a.f2, 4.1);
      out.push({ sx, sy, ex: sx + u[0], ey: sy + u[1], hx: sx + u[0] + l[0], hy: sy + u[1] + l[1], depth: side ? u[2] : (u[2] + l[2]) / 2 });
    }
    return out;
  }
  function arm(b, C, g, Dz, K) {
    const an = C.an, fit = Dz.fit, w = K.w;
    if (an === 'penguin') { b.path([[g.sx, g.sy], [g.ex, g.ey], [g.hx, g.hy]], [1.6, 1.3, 0.6], C.S); return; }
    const bare = Dz.bare, short = fit === 'overalls' || fit === 'dress', skin = C.S, sl = fit === 'apron' || fit === 'vest' ? C.In : C.T;
    const grp = b.k + 1;
    b.cap(g.sx, g.sy, g.ex, g.ey, 1.4 * w, bare ? skin : sl, { grp });
    if (short && !bare) { b.ell(g.sx + (g.ex - g.sx) * 0.15, g.sy + (g.ey - g.sy) * 0.15, 1.85 * w, 1.7, sl, { grp }); } // 泡泡袖 / 短袖口
    const fore = bare || short ? skin : sl;
    b.cap(g.ex, g.ey, g.hx, g.hy, 1.2 * w, fore, {});
    if (!bare && !short) { const cx = g.ex + (g.hx - g.ex) * 0.78, cy = g.ey + (g.hy - g.ey) * 0.78; b.cap(cx, cy, g.ex + (g.hx - g.ex) * 0.92, g.ey + (g.hy - g.ey) * 0.92, 1.32 * w, fit === 'sweater' || fit === 'jacket' || fit === 'coat' ? C.In : mix(sl, LIT, 0.25), { grp: b.k }); }
    if (Dz.bare && an === 'bear') b.cap(g.ex + (g.hx - g.ex) * 0.45, g.ey + (g.hy - g.ey) * 0.45, g.ex + (g.hx - g.ex) * 0.8, g.ey + (g.hy - g.ey) * 0.8, 1.35 * w, 0x6a4028, { grp: b.k }); // 护腕
    b.ell(g.hx, g.hy, 1.4 * w, 1.4 * w, an ? mix(skin, C.L, 0.35) : skin, { grp: b.k, soft: 1 });
  }
  /* —— 腿：大腿 + 小腿（两段，膝盖会弯）+ 靴子 —— */
  function leg(b, C, view, P, K, k, Dz) {
    const side = view === 1, f = k === 0 ? P.lf : P.rf, s = k === 0 ? -1 : 1, w = K.w, fur = Dz.legs === 'fur' || C.an === 'penguin';
    let H, Kn, A;
    if (P.sit) {
      if (side) { H = [K.tx + 0.5, K.hipY]; Kn = [K.tx - 4.6 - k * 0.6, K.hipY + 0.4]; A = [K.tx - 5.0 - k * 0.6, K.ank + 0.2]; }
      else { H = [K.tx + s * 2.0 * w, K.hipY]; Kn = [K.tx + s * 2.7 * w, K.hipY + 2.4]; A = [K.tx + s * 2.9 * w, K.ank + 0.3]; }
    } else {
      H = side ? [K.tx + 0.3, K.hipY] : [K.tx + s * 2.0 * w, K.hipY];
      A = side ? [16 + f.x * 1.3, K.ank + f.y * 1.3] : [H[0] + f.x * 1.2, K.ank + f.y * 1.3];
      const L1 = K.LEG * 0.53, L2 = K.LEG * 0.5, dx = A[0] - H[0], dy = A[1] - H[1], d = Math.max(0.5, Math.hypot(dx, dy)), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const bx = H[0] + (dx * a) / d, by_ = H[1] + (dy * a) / d;
      Kn = side ? [bx + (-dy / d) * h, by_ + (dx / d) * h] : [bx, by_];
    }
    const pn = fur ? C.S : C.Pn, thighR = 1.9 * w, shinR = 1.5 * w;
    if (C.an === 'penguin') { b.cap(H[0], H[1], A[0], A[1] - 0.6, 1.5 * w, C.S); }
    else { const g0 = b.k + 1; b.cap(H[0], H[1], Kn[0], Kn[1], thighR, pn, { grp: g0 }); b.cap(Kn[0], Kn[1], A[0], A[1], shinR, pn, { grp: g0 }); }
    // 靴子：小腿下半截 + 脚
    const bs = [Kn[0] + (A[0] - Kn[0]) * 0.5, Kn[1] + (A[1] - Kn[1]) * 0.5], bt = C.Bt;
    if (C.an !== 'penguin' && !fur) { const g1 = b.k + 1; b.cap(bs[0], bs[1], A[0], A[1], shinR + 0.25, bt, { grp: g1 }); b.on(Math.round(bs[0] - 0.5), Math.round(bs[1]), mix(bt, LIT, 0.35), g1); }
    if (side) b.ell(A[0] - 1.2, A[1] + 1.1, 2.4 * w, 1.2, bt); else b.ell(A[0] + s * 0.3, A[1] + 1.1, 1.85 * w, 1.2, bt);
  }

  /* —— 身体和衣服 —— */
  function body(b, o, C, view, P, K, R, fit, Dz, id) {
    const side = view === 1, back = view === 3, front = view === 0, x = K.tx, s = K.shY, wa = K.waist, h = K.hipY, w = K.w, T = C.T, In = C.In;
    const pts = torsoPts(K, view);
    // 裤腰（腰到胯）
    R.pants = b.poly(pts, C.an === 'penguin' ? C.S : C.Pn, { clip: (px, py) => py >= wa - 0.4 });
    const shirtC = fit === 'jacket' || fit === 'coat' || fit === 'haori' ? In : fit === 'apron' || fit === 'vest' ? In : T;
    R.body = b.poly(pts, C.an === 'penguin' ? C.S : shirtC, { clip: (px, py) => py < wa + 0.6 });
    if (C.an === 'penguin' && !back) { if (side) b.ell(x - 1.2, s + 5, 2.2, 4.4, 0xffffff, { grp: R.body }); else b.ell(x, s + 5.2, 3.2 * w, 4.6, 0xffffff, { grp: R.body }); }
    if (Dz.bare && !back) { b.ell(x + (side ? -1 : 0), s + 4, side ? 1.8 : 2.6 * w, 3.2, C.L, { grp: R.body, line: 0 }); }
    const hemY = (k) => h + k, flare = (y0, y1, x0a, x1a, x0b, x1b) => [[x0a, y0], [x1a, y0], [x1b, y1], [x0b, y1]];
    const fold = (pid, c) => { for (let j = 0; j < 5; j++) { b.onh(x - 2.4 * w + j * 0.4, s + 2.2 + j * 0.5, c, pid); b.onh(x + 2.4 * w - j * 0.4, s + 2.2 + j * 0.5, c, pid); } };
    switch (fit) {
      case 'jacket': { // 冒险夹克：敞开的前襟、翻领、腰带、短下摆
        if (side) { const j = b.poly([[x - 0.6, s - 0.4], [x + 2.4, s - 0.4], [x + 3.0, s + 2.4], [x + 2.2, wa], [x + 3.1, h + 1.8], [x - 0.4, h + 1.6], [x - 1.3, wa], [x - 1.6, s + 3]], T); b.tri(x - 0.6, s - 0.6, x + 1.4, s - 0.6, x - 1.4, s + 2.2, mix(T, LIT, 0.18), { grp: j }); }
        else if (back) { b.poly([...torsoPts(K, view, 0, h + 2).slice(0, 6), [x + 4.3 * w, h + 2.2], [x - 4.3 * w, h + 2.2], [x - 3.1 * w, wa], [x - 4.0 * w, s + 3.4]], T); }
        else for (const sd of [-1, 1]) { const j = b.poly([[x + sd * 0.7, s - 0.5], [x + sd * 3.3 * w, s - 0.5], [x + sd * 4.3 * w, s + 0.6], [x + sd * 4.0 * w, s + 3.4], [x + sd * 3.1 * w, wa], [x + sd * 4.4 * w, h + 2.2], [x + sd * 1.0, h + 1.6], [x + sd * 0.8, wa]], T); b.tri(x + sd * 0.6, s - 0.7, x + sd * 3.0, s - 0.6, x + sd * 1.0, s + 2.6, mix(T, LIT, 0.2), { grp: j }); }
        belt(b, C, view, K, 0x6a4428);
        break;
      }
      case 'overalls': {
        if (!back) { const bib = side ? b.poly([[x - 2.6, s + 2.4], [x + 0.4, s + 2.4], [x + 1.2, wa], [x - 2.0, wa]], C.Pn) : b.poly([[x - 2.6 * w, s + 2.3], [x + 2.6 * w, s + 2.3], [x + 2.9 * w, wa + 0.6], [x - 2.9 * w, wa + 0.6]], C.Pn); for (const sd of side ? [0] : [-1, 1]) { b.hp(x + sd * 2.1 * w - (side ? 1.6 : 0), s + 2.9, GOLD); b.hp(x + sd * 2.1 * w - (side ? 1.6 : 0) + 0.5, s + 2.9, GOLD); } b.on(Math.round(x - 0.5), Math.round(s + 4), mix(C.Pn, INK, 0.3), bib); }
        for (const sd of side ? [0] : [-1, 1]) b.ln(x + sd * 2.3 * w - (side ? 0.4 : 0), s - 0.3, x + sd * 2.2 * w - (side ? 1 : 0), s + 2.4, C.Pn, { thin: 0 });
        break;
      }
      case 'sweater': {
        for (let y = s + 1; y < wa; y += 2) for (let xx = x - 5; xx <= x + 5; xx += 0.5) { b.onh(xx, y, In, R.body); b.onh(xx, y + 0.5, In, R.body); }
        b.ell(x + (side ? -0.4 : 0), s - 0.2, side ? 2 : 2.4, 1.2, T, { grp: R.body }); // 高领
        belt(b, C, view, K, mix(C.Pn, INK, 0.2));
        break;
      }
      case 'dress': {
        const top = wa - 0.4, bot = h + 5.2, sp = side ? 4.2 : 6.6 * w, sk = b.poly(side ? [[x - 2.2, top], [x + 2.4, top], [x + 4.4, bot], [x - 4.2, bot]] : [[x - 3.2 * w, top], [x + 3.2 * w, top], [x + sp, bot], [x - sp, bot]], T, { th: 2.6 });
        for (let xx = x - sp; xx <= x + sp; xx += 0.5) { b.onh(xx, bot - 0.5, Dz.in != null ? Dz.in : In, sk); if ((xx * 2) % 2 === 0) b.onh(xx, bot - 1, Dz.in != null ? Dz.in : In, sk); }
        for (let j = 0; j < 4; j++) { b.onh(x - 2 + j * 0.2, top + 1.5 + j * 0.8, mix(T, SHD, 0.3), sk); b.onh(x + 2.2 - j * 0.1, top + 1.5 + j * 0.8, mix(T, SHD, 0.3), sk); }
        if (!back) { const bw = Dz.bow || 0xe85a8a, bx = side ? x - 1.8 : x; b.tri(bx, s + 1.2, bx - 1.8, s + 0.2, bx - 1.8, s + 2.4, bw); b.tri(bx, s + 1.2, bx + 1.8, s + 0.2, bx + 1.8, s + 2.4, bw, { grp: b.k }); b.ell(bx, s + 1.2, 0.7, 0.7, mix(bw, INK, 0.1), {}); }
        if (back) { const bw = Dz.bow || 0xe85a8a; b.tri(x, wa, x - 2.4, wa - 1.2, x - 2.4, wa + 1.2, bw); b.tri(x, wa, x + 2.4, wa - 1.2, x + 2.4, wa + 1.2, bw, { grp: b.k }); b.path([[x - 0.3, wa], [x - 1.2, wa + 4]], [0.6, 0.5], bw); b.path([[x + 0.3, wa], [x + 1.2, wa + 4]], [0.6, 0.5], bw); }
        break;
      }
      case 'coat': case 'haori': case 'robe': case 'rain': { // 长外套：到膝盖（袍子到脚踝），前襟敞开或扣上
        const L = fit === 'robe' ? K.ank - 1.2 : fit === 'rain' ? h + 4.8 : h + 5.6, sw = P.hair * 0.4, open = fit === 'coat' || fit === 'haori';
        if (side) { b.poly([[x - 1.2, s - 0.5], [x + 2.4, s - 0.5], [x + 3.0, s + 2.4], [x + 2.3, wa], [x + 4.4 + sw, L], [x - 2.6, L - 0.4], [x - 1.8, wa], [x - 2.2, s + 3]], T, { th: 2.6 }); }
        else if (back) b.poly([[x - 3.2 * w, s - 0.5], [x + 3.2 * w, s - 0.5], [x + 4.3 * w, s + 0.6], [x + 4.0 * w, s + 3.4], [x + 3.3 * w, wa], [x + 5.2 * w, L], [x - 5.2 * w, L], [x - 3.3 * w, wa], [x - 4.0 * w, s + 3.4], [x - 4.3 * w, s + 0.6]], T, { th: 2.6 });
        else for (const sd of [-1, 1]) { const g = b.poly([[x + sd * (open ? 0.9 : -0.2), s - 0.5], [x + sd * 3.3 * w, s - 0.5], [x + sd * 4.3 * w, s + 0.6], [x + sd * 4.0 * w, s + 3.4], [x + sd * 3.3 * w, wa], [x + sd * (5.2 * w + (sd > 0 ? sw : 0)), L], [x + sd * (open ? 1.6 : -0.2), L], [x + sd * (open ? 1.1 : -0.2), wa]], T, { th: 2.4 }); if (open) b.tri(x + sd * 0.8, s - 0.7, x + sd * 3.0, s - 0.6, x + sd * 1.2, s + 3, mix(T, LIT, 0.22), { grp: g }); }
        if (!open && !back) for (let y = s + 2; y < L - 1; y += 2.2) { b.hp(x - (side ? 2 : 0), y, mix(T, LIT, 0.5)); b.hp(x - (side ? 2 : 0) + 0.5, y + 0.5, mix(T, INK, 0.4)); }
        if (fit === 'haori' || fit === 'robe') belt(b, C, view, K, Dz.sash || mix(T, LIT, 0.4), 1);
        if (fit === 'coat') belt(b, C, view, K, 0x5a3a26);
        break;
      }
      case 'apron': { // 栗子：围裙从胸口垂到膝盖
        if (!back) { const L = h + 4.8, ap = side ? b.poly([[x - 3.1, s + 2.2], [x - 0.4, s + 2.2], [x - 0.2, wa], [x + 0.6, L], [x - 3.4, L]], T) : b.poly([[x - 2.6 * w, s + 1.8], [x + 2.6 * w, s + 1.8], [x + 2.8 * w, wa], [x + 4.2 * w, L], [x - 4.2 * w, L], [x - 2.8 * w, wa]], T, { th: 1.8 }); b.on(Math.round(x - 1.5), Math.round(wa + 1.5), mix(T, INK, 0.25), ap); b.on(Math.round(x), Math.round(wa + 1.5), mix(T, INK, 0.25), ap); for (let xx = x - 4; xx <= x + 4; xx += 1) b.onh(xx, L - 0.5, mix(T, LIT, 0.4), ap); }
        belt(b, C, view, K, mix(T, INK, 0.2), back ? 0 : 2);
        break;
      }
      case 'vest': { // 背心：敞着，露出里面的衣服（老熊是毛茸茸的胸口）
        if (side) b.poly([[x + 0.2, s - 0.4], [x + 2.4, s - 0.4], [x + 3.0, s + 2.4], [x + 2.2, wa], [x + 2.8, h + 0.8], [x - 0.6, h + 0.6], [x - 1.2, wa], [x - 0.6, s + 2]], T);
        else if (back) b.poly(torsoPts(K, view, 0, h + 0.8), T);
        else for (const sd of [-1, 1]) b.poly([[x + sd * 1.2, s - 0.5], [x + sd * 3.3 * w, s - 0.5], [x + sd * 4.3 * w, s + 0.6], [x + sd * 4.0 * w, s + 3.4], [x + sd * 3.1 * w, wa], [x + sd * 3.9 * w, h + 0.8], [x + sd * 1.8, h + 0.8], [x + sd * 1.4, wa]], T);
        belt(b, C, view, K, id === 'laoxiong' ? 0x3a2a22 : 0x6a4428);
        break;
      }
      case 'cape': break;
    }
    if (fit !== 'dress' && fit !== 'robe' && fit !== 'cape') fold(R.body, mix(shirtC, SHD, 0.28));
  }
  function belt(b, C, view, K, c, kind) {
    const side = view === 1, x = K.tx, y = K.waist - 0.2, w = K.w;
    const bl = side ? b.box(Math.round(x - 2.2), Math.round(y), 5, 1, c, { rr: 0 }) : b.box(Math.round(x - 3.4 * w), Math.round(y), Math.round(6.8 * w) + 1, 1, c, { rr: 0 });
    if (view === 0 && kind !== 1 && kind !== 2) { b.on(Math.round(x - 0.5), Math.round(y), GOLD, bl); b.hp(x - 0.5, y, mix(GOLD, LIT, 0.5)); }
    if (view === 0 && kind === 1) { b.path([[x + 1.5, y + 0.6], [x + 2.6, y + 3.6]], [0.6, 0.45], c); } // 腰带打结垂下来
    void C;
  }
  function scarf(b, C, view, P, K, c, stripe) {
    const side = view === 1, back = view === 3, x = K.tx, y = K.shY - 0.2, fl = P.hair;
    const sc = b.ell(x + (side ? -0.2 : 0), y + 0.3, side ? 2.8 : 3.8 * K.w, 1.5, c, {});
    if (side) lock(b, [x + 1.6, y + 0.4], [x + 5, y - 0.6 + fl], [x + 8.5, y + 1.4 + fl * 1.2], 1.1, 0.6, c, { grp: sc });
    else if (back) { lock(b, [x - 0.5, y + 0.6], [x - 1.5, y + 4], [x - 2.5 + fl * 0.5, y + 7], 1.1, 0.7, c, { grp: sc }); lock(b, [x + 0.5, y + 0.6], [x + 1.8, y + 3.6], [x + 3 + fl * 0.5, y + 6], 1.0, 0.6, c, { grp: sc }); }
    else lock(b, [x + 1.6, y + 0.8], [x + 2.2, y + 3.5], [x + 2.6 + fl * 0.4, y + 6.4], 1.0, 0.7, c, { grp: sc });
    if (stripe) for (let xx = x - 5; xx <= x + 9; xx += 1) for (let yy = y - 2; yy <= y + 8; yy += 1.5) b.onh(xx, yy, 0xffffff, sc);
  }

  /* —— 身后的东西：尾巴、披风、长发、背着的东西 —— */
  function behind(b, o, C, view, P, K, id, fit) {
    const side = view === 1, back = view === 3, an = C.an, F = C.S, Lt = C.L, t = P.tail, x = K.tx, hy = K.hipY;
    if (id === 'xiaoxue') { // 小雪的冰蓝小披风
      const c = 0x9ad8f0, s = K.shY;
      if (side) b.poly([[x + 0.5, s], [x + 2.6, s], [x + 5 + P.hair, hy + 2.5], [x + 1.4, hy + 3]], c, { th: 2 });
      else b.poly([[x - 3.6 * K.w, s], [x + 3.6 * K.w, s], [x + 5.4 * K.w + P.hair * 0.4, hy + 3], [x - 5.4 * K.w, hy + 3]], c, { th: 2.4 });
    }
    if (id === 'amo' && !back) b.ln(side ? x + 4 : x + 5.2, side ? K.shY - 4 : K.shY - 5, side ? x - 1 : x - 2.5, hy + 4, 0x8a6a4a, { thin: 0, line: 1 }); // 背上的鱼竿
    if (id === 'kapi') { const s = K.shY; if (side) b.box(Math.round(x + 2), Math.round(s), 4, 8, 0xa87a48, { rr: 1, rb: 1 }); else if (back) { } else b.box(Math.round(x - 5.5), Math.round(s - 1.5), 11, 3, 0xa87a48, { rr: 1 }); }
    if (an === 'cat') { const s = side ? 1 : back ? 0 : 1; if (side) lock(b, [x + 2.4, hy], [x + 7.5, hy + 1], [x + 7 + t, hy - 7], 1.05, 0.9, F); else if (!back) lock(b, [x + 2.2 * s, hy], [x + 7, hy - 1], [x + 7 + t, hy - 8], 1.05, 0.9, F); else lock(b, [x, hy], [x + 3, hy + 2], [x + 4 + t, hy - 6], 1.05, 0.9, F); }
    if (an === 'squirrel') { // 一条比身体还大的蓬松尾巴
      const pts = side ? [[x + 2.4, hy], [x + 6, hy - 1], [x + 7.4, hy - 6], [x + 6.2, K.cy - 4], [x + 3.6 + t * 0.4, K.cy - 6.4]] : [[x + 2, hy], [x + 6.4, hy - 1.5], [x + 8, hy - 7], [x + 7, K.cy - 2], [x + 4.4 + t * 0.4, K.cy - 5]];
      const tl = b.path(pts, [1.6, 3.2, 3.8, 3.4, 2.4], F, { th: 2 });
      b.path(pts.slice(1, 4).map((p) => [p[0] + 0.6, p[1]]), [1, 1.4, 1], Lt, { line: 0, grp: tl, flat: 1 });
      if (back) { } // 背面：尾巴在身前画
    }
    if (an === 'rabbit' || an === 'bear' || an === 'deer' || an === 'capy') { if (side) b.ell(x + 2.8, hy - 0.5, an === 'rabbit' ? 1.8 : 1.2, an === 'rabbit' ? 1.7 : 1.1, an === 'rabbit' ? 0xffffff : an === 'deer' ? Lt : F); else if (back) b.ell(x, hy - 0.4, an === 'rabbit' ? 2 : 1.3, an === 'rabbit' ? 1.8 : 1.2, an === 'rabbit' ? 0xffffff : an === 'deer' ? Lt : F); }
    if (an === 'penguin' && back) b.tri(x - 1.6, hy, x + 1.6, hy, x, hy + 2.6, F);
    if (an === 'squirrel' && back) { const tl = b.path([[x, hy], [x + 1.5, hy - 4], [x + 0.5, K.cy - 1]], [2.4, 3.6, 2.8], F); void tl; }
  }

  /* —— 头 —— */
  function head(b, o, C, view, P, K, R) {
    const { cx, cy, hr } = K, side = view === 1, an = C.an, F = C.S;
    if (!an) {
      R.head = b.ell(cx + (side ? 0.5 : 0), cy, hr, hr * 0.94, F, { soft: 1 });
      b.ell(cx - (side ? 1.4 : 0), cy + 2.4, hr * (side ? 0.72 : 0.74), hr * 0.66, F, { soft: 1, grp: R.head });
      if (side) b.ell(cx + 1.4, cy + 1.2, 1.0, 1.4, F, { soft: 1 }); // 耳朵
      return;
    }
    const sh = { frog: [1.2, 0.82], capy: [1.1, 0.84], bear: [1.05, 0.96], cat: [1.04, 0.92], penguin: [1, 0.98], deer: [0.94, 0.98] }[an] || [1, 0.96];
    R.head = b.ell(cx + (side ? 0.4 : 0), cy, hr * sh[0], hr * sh[1], F, { soft: 1 });
    if (an === 'cat' || an === 'bear') b.ell(cx - (side ? 1.2 : 0), cy + 2.2, hr * (side ? 0.8 : 0.92), hr * 0.62, F, { soft: 1, grp: R.head }); // 腮帮子
    if (an === 'penguin' && view !== 3) { if (side) b.ell(cx - 2.4, cy + 0.8, 3.6, 4.2, C.L, { line: 0, grp: R.head }); else { b.ell(cx - 2.4, cy + 0.6, 3.2, 4, C.L, { line: 0, grp: R.head }); b.ell(cx + 2.4, cy + 0.6, 3.2, 4, C.L, { line: 0, grp: R.head }); b.ell(cx, cy + 3, 4.4, 2.6, C.L, { line: 0, grp: R.head }); } }
    if (an === 'frog') for (const s of side ? [1] : [-1, 1]) b.ell(side ? cx - 1.6 : cx + s * 3.4, cy - hr * 0.62, 2.6, 2.4, F, { soft: 1 }); // 青蛙头顶两个眼包
    if (view !== 3) muzzle(b, o, C, view, P, K, R);
  }
  function muzzle(b, o, C, view, P, K, R) {
    const { cx, cy } = K, an = C.an, side = view === 1, Lt = C.L, F = C.S, NOSE = 0x3a2228, g = { grp: R.head };
    if (an === 'penguin') { if (side) b.tri(cx - 5.4, cy + 1.6, cx - 5.4, cy + 3.4, cx - 8.4, cy + 2.6, 0xf0a030); else b.tri(cx - 1.3, cy + 1.6, cx + 1.3, cy + 1.6, cx, cy + 3.8, 0xf0a030); return; }
    if (an === 'frog') { if (side) b.ell(cx - 4, cy + 3, 3.6, 1.8, Lt, { line: 0, grp: R.head }); else b.ell(cx, cy + 3.2, 5.6, 2, Lt, { line: 0, grp: R.head }); return; }
    if (an === 'capy') { // 卡皮巴拉：方方的长鼻子、两个大鼻孔、半睁的眼
      const NC = mix(F, INK, 0.55);
      if (side) { b.ell(cx - 4.6, cy + 1.8, 3.6, 2.8, mix(F, INK, 0.08), { grp: R.head }); b.hp(cx - 7.6, cy + 1, NC); b.hp(cx - 7.6, cy + 1.5, NC); b.hp(cx - 7, cy + 3.4, mix(F, INK, 0.4)); b.hp(cx - 6.5, cy + 3.4, mix(F, INK, 0.4)); return; }
      b.ell(cx, cy + 2.4, 4.2, 2.9, mix(F, INK, 0.08), g);
      for (const sd of [-1, 1]) { b.hp(cx + sd * 1.2 - 0.25, cy + 1.6, NC); b.hp(cx + sd * 1.2 - 0.25, cy + 2.1, NC); }
      return;
    }
    const big = an === 'deer' ? 1.15 : an === 'bear' ? 1.2 : 1;
    if (side) { b.ell(cx - 4.4 - (big - 1) * 2, cy + 2.4, 2.4 * big, 1.8 * big, an === 'capy' ? mix(F, LIT, 0.12) : Lt, { line: 1 }); b.px(Math.round(cx - 6.6 - (big - 1) * 3.4), Math.round(cy + 1.4), an === 'rabbit' || an === 'cat' ? PINK : NOSE); return; }
    b.ell(cx, cy + 2.8, 2.5 * big, 1.75 * big, an === 'capy' ? mix(F, LIT, 0.14) : Lt, g);
    const ny = cy + 1.6;
    if (an === 'rabbit' || an === 'cat') { b.hp(cx - 0.5, ny, PINK); b.hp(cx, ny, PINK); b.hp(cx - 0.5, ny + 0.5, mix(PINK, INK, 0.2)); b.hp(cx, ny + 0.5, mix(PINK, INK, 0.2)); }
    else { for (let i = -1; i <= 1; i++) { b.hp(cx - 0.5 + i * 0.5, ny, NOSE); b.hp(cx - 0.5 + i * 0.5, ny + 0.5, NOSE); } b.hp(cx - 0.5, ny, mix(NOSE, LIT, 0.4)); }
    if (an === 'cat') { const wc = mix(Lt, INK, 0.45); b.ln(cx - 3.4, cy + 2, cx - 6.6, cy + 1.4, wc, { thin: 1 }); b.ln(cx - 3.4, cy + 3, cx - 6.6, cy + 3.2, wc, { thin: 1 }); b.ln(cx + 3, cy + 2, cx + 6.2, cy + 1.4, wc, { thin: 1 }); b.ln(cx + 3, cy + 3, cx + 6.2, cy + 3.2, wc, { thin: 1 }); }
  }
  function ears(b, o, C, view, P, K, when) {
    const an = C.an, F = C.S, Lt = C.L, side = view === 1, back = view === 3, e = P.ear, { cx, cy, hr } = K;
    const pre = when === 'pre';
    if (an === 'rabbit' && (pre || back)) {
      for (const s of side ? [1] : [-1, 1]) {
        const droop = e >= 3 ? 3 : e === 2 ? 1.5 : 0, bx = side ? cx + 1.6 : cx + s * 2.2, tx = side ? cx + 3.6 + droop * 1.6 + e * 0.3 : cx + s * (3.2 + Math.max(0, e) * 0.4 + droop), ty = cy - hr - 5.6 + droop * 1.6 + (e < 0 ? -1 : 0);
        if (side) lock(b, [cx + 0.2, cy - hr + 1.2], [cx + 1.6, cy - hr - 3], [tx - 1.6, ty + 1], 1.5, 1.1, F, { dim: 1 });
        const ear = lock(b, [bx, cy - hr + 1.4], [bx + (side ? 0.4 : s * 0.4), cy - hr - 3.6], [tx, ty], 1.75, 1.25, F);
        if (!back) lock(b, [bx, cy - hr], [bx + (side ? 0.4 : s * 0.4), cy - hr - 3.6], [tx, ty + 1.6], 0.6, 0.55, PINK, { line: 0, flat: 1, grp: ear });
      }
      return;
    }
    if (pre && !back) return;
    if (!pre && back && an === 'rabbit') return;
    for (const s of side ? [1] : [-1, 1]) {
      if (an === 'cat') { const x0 = side ? cx - 1 : cx + s * 1.8, x1 = side ? cx + 4.4 : cx + s * 6.2, tx = side ? cx + 2.2 + e * 0.3 : cx + s * (5.4 + e * 0.3), ty = cy - hr - 3.6 + (e >= 2 ? 1.6 : 0); b.tri(x0, cy - hr + 1.6, x1, cy - hr + 3.4, tx, ty, F); if (!back) b.tri(x0 + (side ? 1.2 : s * 1.2), cy - hr + 1.8, x1 - (side ? 1.4 : s * 1.4), cy - hr + 2.8, tx, ty + 2, PINK, { line: 0, flat: 1, grp: b.k }); }
      else if (an === 'bear' || an === 'capy') { const r = an === 'capy' ? 1.5 : 2.2, ex = side ? cx + 2.4 : cx + s * (an === 'capy' ? 4.6 : 4.9), ey = cy - hr + (an === 'capy' ? 1.2 : 0.9); b.ell(ex, ey, r, r, F); if (!back) b.ell(ex, ey + 0.2, r * 0.5, r * 0.5, an === 'capy' ? mix(F, INK, 0.35) : Lt, { line: 0, flat: 1, grp: b.k }); }
      else if (an === 'squirrel') { const ex = side ? cx + 1.8 : cx + s * 4.2; b.tri(ex - 1.6, cy - hr + 2, ex + 1.6, cy - hr + 2, ex + (side ? 0.8 : s * 0.8), cy - hr - 3.2 + (e >= 2 ? 1 : 0), F); b.hp(ex + (side ? 0.8 : s * 0.8), cy - hr - 3.6, mix(F, INK, 0.25)); if (!back) b.tri(ex - 0.6, cy - hr + 1.6, ex + 0.6, cy - hr + 1.6, ex + (side ? 0.6 : s * 0.6), cy - hr - 1.4, PINK, { line: 0, flat: 1, grp: b.k }); }
      else if (an === 'deer') {
        const A = 0xeadcb4, ax = side ? cx + 0.6 : cx + s * 2.6;
        const an1 = lock(b, [ax, cy - hr + 1], [ax + (side ? 0.4 : s * 0.5), cy - hr - 3], [ax + (side ? 1.4 : s * 1.6), cy - hr - 6], 0.75, 0.45, A);
        lock(b, [ax + (side ? 0.4 : s * 0.4), cy - hr - 2.4], [ax + (side ? 2 : s * 2.2), cy - hr - 3], [ax + (side ? 3.2 : s * 3.4), cy - hr - 4.6], 0.6, 0.4, A, { grp: an1 });
        const ex = side ? cx + 3 : cx + s * 6.6; b.ell(ex, cy - 2 + (e >= 2 ? 1 : 0), 2.4, 1.2, F); if (!back) b.ell(ex - (side ? 0 : s * 0.4), cy - 2 + (e >= 2 ? 1 : 0), 1.3, 0.5, PINK, { line: 0, flat: 1, grp: b.k });
      }
    }
  }

  /* —— 脸 —— 细像素画的大眼睛 */
  function pat(b, x, y, c0, r0, rows, cm, mirror, span) {
    const s = b.s;
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch === '.' || ch === ' ') continue; const col_ = c0 + i, cc = mirror ? span - 1 - col_ : col_; b.hp(x + cc / s, y + (r0 + j) / s, cm[ch]); } });
  }
  // 眼睛 6×8 细像素（逻辑 3×4），第 0 列是外眼角；c0=-1 多出来一列给睫毛尾巴
  const EYES_H = {
    n: [-1, 0, ['..DDDD.', 'DDDDDDD', '.DWWipD', '..WWppi', '..iIppI', '..IIIwI', '..lIIl.', '...ee..']],
    an: [0, 1, ['.DDDD.', 'DWWDDD', 'DWWDDD', 'DDDDDD', 'DDDDwD', '.DDDD.']],
    side: [0, 0, ['.DDDD', 'DDDDD', 'WWipD', 'WWppi', 'IIppI', 'IIIwI', '.lIl.', '..ee.']],
    b: [-1, 4, ['D......', '.DDDDDD', '...ee..']],
    h: [-1, 2, ['...DD...', '.DD..DD.', 'D......D']],
    z: [-1, 4, ['D.....D', '.DD.DD.', '...D...']],
    x: [-1, 1, ['DD.....', '..DDD..', '....DDD', '..DDD..', 'DD.....']],
    d: [-1, 1, ['.DDDD.', 'D....D', 'D.DD.D', 'D.D..D', '.DD.D.']],
    s: [-1, 0, ['..DDDD.', '.DDDDDD', '.DWWWWD', '.DWWDWD', '.DWWDWD', '.DWWWWD', '..DDDD.']],
    half: [-1, 3, ['DDDDDDD', '.DiippD', '..IIIwI', '..lIIl.', '...ee..']],
  };
  function eye(b, x, y, k, C, mirror) {
    const D = EYE, I = C.iris, Sk = C.an === 'penguin' ? C.L : C.S;
    if (C.an && k === 'n') k = 'an';
    if (k === 'n' && mirror === 'side') k = 'side';
    const P = EYES_H[k] || EYES_H.n, cm = { D, W: WHITE, w: mix(WHITE, I, 0.2), I, i: mix(I, D, 0.5), p: mix(I, D, 0.78), l: mix(I, LIT, 0.5), e: mix(Sk, D, 0.32) };
    pat(b, x, y, P[0], P[1], P[2], cm, mirror === true, C.an && k === 'an' ? 6 : 6);
  }
  const MOUTH_H = {
    n: ['M...M', '.MMM.'], na: ['.M.', 'M.M'],
    h: ['DDDDDD', '.DPPD.', '..PP..'], o: ['.DD.', 'DPPD', '.DD.'], sh: ['.DDDD.', 'DDPPDD', 'DPPPPD', '.DDDD.'],
    a: ['DDDDDD', 'DTTTTD', '.DDDD.'], x: ['.DDDD.', 'DDDDDD'], sad: ['.MMM.', 'M...M'], s: ['.M..M.', 'M.MM.M'], z: ['MM'], d: ['D.D.D.', '.D.D.D'],
  };
  function face(b, o, C, view, P, K, R) {
    const an = C.an, side = view === 1, fk = P.face, { cx, cy, hr } = K;
    let ek = { n: 'n', b: 'b', h: 'h', o: 'h', x: 'x', z: 'z', d: 'd', s: 's', a: 'n', sh: 'x', sad: 'n' }[fk] || 'n';
    if ((o.id === 'amo' || an === 'capy') && ek === 'n' && fk !== 'a') ek = 'half';
    const ey = cy - 0.6 - (an ? 0.6 : 0);
    if (an === 'frog') { // 青蛙：眼睛长在头顶的两个鼓包里
      const E = side ? [[cx - 2.6, cy - hr * 0.62 - 1.6]] : [[cx - 4.9, cy - hr * 0.62 - 1.6], [cx + 1.9, cy - hr * 0.62 - 1.6]];
      E.forEach(([ex, eyy], i) => { b.ell(ex + 1.5, eyy + 1.7, 1.9, 1.8, WHITE, { line: 0, flat: 1 }); eye(b, ex, eyy, ek, C, !side && i === 1); });
    } else if (side) eye(b, cx - hr + 1.4, ey, ek, C, ek === 'n' ? 'side' : false);
    else { const dx = an ? 4.6 : 4.4; eye(b, cx - dx, ey, ek, C, false); eye(b, cx + dx - 3, ey, ek, C, true); }
    // 眉毛：生气、难过、老熊天生浓眉
    if ((fk === 'a' || fk === 'sad' || o.id === 'laoxiong') && an !== 'frog' && !side) {
      const D = o.id === 'laoxiong' ? mix(C.S, INK, 0.6) : EYE, rows = fk === 'a' ? ['DD....', '.DDD..', '...DDD'] : fk === 'sad' ? ['...DDD', '.DDD..', 'DD....'] : ['.DDDD.', 'DDDDDD'];
      pat(b, cx - 4.4, ey - 1.8, 0, 0, rows, { D }, false, 6); pat(b, cx + 1.4, ey - 1.8, 0, 0, rows, { D }, true, 6);
    }
    // 腮红
    const bl = (x, y) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { if ((j === 1 && (i === 0 || i === 4))) continue; b.hp(x + i / 2, y + j / 2, j ? mix(BLUSH, C.S, 0.4) : BLUSH); } b.hp(x + 0.5, y, mix(BLUSH, WHITE, 0.5)); b.hp(x + 1.5, y, mix(BLUSH, WHITE, 0.5)); };
    if (an !== 'frog' || true) { if (side) bl(cx - hr + 2.2, cy + 2.6); else { bl(cx - 5, cy + 2.6); bl(cx + 2.6, cy + 2.6); } }
    if (!an && !side) { b.hp(cx - 0.5, cy + 2.4, mix(C.S, SHD, 0.3)); } // 鼻尖
    // 嘴
    if (an === 'penguin') return;
    const my = an ? cy + 3.9 : cy + 4.2;
    if (side) { const mx = cx - hr + (an ? 1.4 : 2.0); if ('o sh x s'.includes(fk) && fk !== 'n') { b.hp(mx, my, EYE); b.hp(mx, my + 0.5, 0xf07a8a); b.hp(mx + 0.5, my, EYE); } else if (fk === 'h') { b.hp(mx, my - 0.5, EYE); b.hp(mx + 0.5, my, EYE); b.hp(mx + 1, my - 0.5, EYE); } else { b.hp(mx, my, C.mouth); b.hp(mx + 0.5, my, C.mouth); } return; }
    const k = fk === 'n' || fk === 'b' ? (an ? 'na' : 'n') : MOUTH_H[fk] ? fk : 'n', rows = MOUTH_H[k], w = rows[0].length;
    pat(b, cx, my, -Math.floor(w / 2), 0, rows, { M: an ? mix(C.L, INK, 0.6) : C.mouth, D: EYE, P: 0xf07a8a, T: 0xfff4f0 }, false, 0);
  }

  /* —— 人类：头发（一缕一缕画） —— */
  function hairBack(b, o, C, view, P, K) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, back = view === 3, sw = P.hair, { cx, cy, hr } = K;
    const L = (a, m, z, r0, r1) => lock(b, a, m, z, r0, r1, Hr, {});
    if (st === 1) { // 长发：垂到腰
      if (side) { L([cx + 3, cy - 3], [cx + 6, cy + 4], [cx + 5.6 + sw, cy + 15], 3.6, 1.2); L([cx + 1, cy], [cx + 3, cy + 6], [cx + 2.6 + sw, cy + 13], 2.4, 0.8); }
      else for (const s of [-1, 0, 1]) L([cx + s * 3.6, cy - 2], [cx + s * 6.4, cy + 6], [cx + s * 5.4 + sw * 0.3, cy + 15 - Math.abs(s)], s ? 3 : 4, 1);
    } else if (st === 4) { // 双马尾
      for (const s of side ? [1] : [-1, 1]) { const bx = side ? cx + 3.2 : cx + s * 5.2; L([bx, cy - 3.6], [bx + (side ? 4.6 : s * 4.6), cy + 1], [bx + (side ? 3 : s * 3.6) + sw * 0.4, cy + 13], 2.6, 0.8); }
    } else if (st === 6) { // 高马尾
      if (side) L([cx + 4, cy - 5], [cx + 10, cy - 3], [cx + 8.4 + sw, cy + 9], 2.6, 0.8);
      else if (!back) L([cx + 4.6, cy - 5], [cx + 9, cy - 1], [cx + 7.4 + sw * 0.4, cy + 8], 2.2, 0.7);
    } else if (st === 5 && !side) { b.ell(cx, cy + 1.2, hr + 1.1, hr * 0.95, Hr, { clip: (x, y) => y >= cy - 2 && y <= cy + 5.2 }); }
    else if (st === 5 && side) b.ell(cx + 1.6, cy + 1, hr, hr * 0.95, Hr, { clip: (x, y) => y <= cy + 5.2 });
    else if (st === 3) b.ell(cx + (side ? 2.4 : 0), cy - hr - 1, 2.8, 2.6, Hr); // 丸子
    else if (st === 7) { const pts = side ? [[2, -6], [5, -4], [6.4, 0], [5.6, 4]] : [[-6, -3], [-6.6, 1.4], [-5.6, 5], [6, -3], [6.6, 1.4], [5.6, 5]]; for (const [dx, dy] of pts) b.ell(cx + dx, cy + dy, 2.3, 2.3, Hr, { grp: b.k + 1 }); }
    else if ((st === 0 || st === 2) && back) { }
  }
  const BANGS = { // [起点dx,dy, 控制点dx,dy, 发梢dx,dy, 粗]（单位：逻辑像素，相对头中心）
    0: [[-4.6, -5.4, -5.6, -2.4, -5.8, 0.6, 1.7], [-2, -6.2, -2.8, -2.6, -3.0, 0.4, 1.8], [0.6, -6.4, 0.4, -2.8, -0.4, 0.9, 1.8], [3, -6, 3.2, -2.6, 2.6, 0.2, 1.7], [5, -5, 6, -2, 5.8, 1.2, 1.5]],
    1: [[-4.4, -5.6, -4.8, -2, -4.8, 0.8, 1.7], [-1.6, -6.2, -1.8, -2.6, -1.8, 0.6, 1.8], [1.2, -6.2, 1.2, -2.6, 1.2, 0.6, 1.8], [4, -5.6, 4.4, -2, 4.4, 0.8, 1.7]],
    2: [[-4.6, -5, -6, -2, -6.4, 0.2, 1.8], [-1.8, -6, -3, -2.6, -3.6, 1.2, 1.9], [1, -6.2, 0.8, -2.4, 0.2, 1.6, 1.9], [3.6, -5.6, 4.4, -2, 4.2, 0.6, 1.8], [5.4, -4, 6.8, -1, 6.6, 1.6, 1.5]],
    4: [[-4, -5.6, -4.6, -2.4, -5, 0.4, 1.7], [-1, -6.2, -1.4, -2.6, -1.8, 0.2, 1.8], [2, -6, 2.4, -2.6, 2.2, 0.4, 1.7], [4.8, -5, 5.6, -2, 5.6, 0.6, 1.5]],
    5: [[-4, -5.6, -4.4, -2.4, -4.4, 0.2, 1.8], [-1.4, -6.2, -1.4, -2.6, -1.4, 0.2, 1.9], [1.4, -6.2, 1.4, -2.6, 1.4, 0.2, 1.9], [4, -5.6, 4.4, -2.4, 4.4, 0.2, 1.8]],
    6: [[-4.4, -5.4, -5.4, -2.4, -5.6, 0.6, 1.7], [-1.6, -6.2, -2.4, -2.6, -2.8, 0.6, 1.8], [1.2, -6.2, 1, -2.4, 0.4, 0.6, 1.8], [4, -5.6, 4.6, -2.4, 4.8, -0.4, 1.6]],
  };
  BANGS[3] = BANGS[0]; BANGS[7] = BANGS[5];
  function hairFront(b, o, C, view, P, K, R) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, back = view === 3, { cx, cy, hr } = K, dk = mix(Hr, INK, 0.3), hi = mix(Hr, LIT, 0.5);
    let cap;
    if (back) {
      cap = b.ell(cx, cy - 0.6, hr + 0.7, hr + 0.4, Hr, { clip: (x, y) => y <= cy + (st === 1 || st === 5 ? 5.4 : 3.6) });
      for (let i = -3; i <= 3; i++) lock(b, [cx + i * 1.7, cy + 1], [cx + i * 1.9, cy + 3], [cx + i * 2 + (i % 2) * 0.4, cy + (st === 1 ? 8 : st === 5 ? 6 : 4.6)], 1.2, 0.3, Hr, { grp: cap });
      if (st === 1) for (const s of [-1, 0, 1]) lock(b, [cx + s * 3.4, cy + 2], [cx + s * 5, cy + 8], [cx + s * 4.4 + P.hair * 0.3, cy + 15], 3, 0.9, Hr, { grp: cap });
      if (st === 6) lock(b, [cx, cy - 4], [cx + 1.6, cy + 2], [cx + 1 + P.hair * 0.4, cy + 9], 2.4, 0.7, Hr, { grp: cap });
      if (st === 4) for (const s of [-1, 1]) lock(b, [cx + s * 5, cy - 3.6], [cx + s * 8.8, cy + 1], [cx + s * 7.6, cy + 13], 2.6, 0.8, Hr, { grp: cap });
      if (st === 3) b.ell(cx, cy - hr - 1, 2.8, 2.6, Hr);
      if (st === 2) spikes(b, K, Hr, 0, cap);
      if (st === 0 || st === 3 || st === 6) for (const s_ of [-1, 1]) { lock(b, [cx + s_ * 4.6, cy - 4.6], [cx + s_ * 7.2, cy - 5.6], [cx + s_ * 8, cy - 3.6], 1.4, 0.2, Hr, { grp: cap }); lock(b, [cx + s_ * 4.6, cy + 0.6], [cx + s_ * 6.6, cy + 2.6], [cx + s_ * 6.8, cy + 4.6], 1.5, 0.2, Hr, { grp: cap }); }
      if (st === 7) for (const [dx, dy] of [[-5.6, -3], [-5.6, 2], [5.6, -3], [5.6, 2], [-3, 4], [3, 4], [0, 4.4]]) b.ell(cx + dx, cy + dy, 2.3, 2.3, Hr, { grp: cap });
    } else if (side) {
      cap = b.ell(cx + 1.2, cy - 1.4, hr + 0.4, hr + 0.2, Hr, { clip: (x, y) => y <= cy - 2.6 || (x >= cx + 0.4 && y <= cy + (st === 1 || st === 5 ? 5.4 : 3.4)) });
      const tips = st === 2 ? [[-1, -5.4, -4.8, -3.2, -7, -0.6, 1.9], [1.4, -6, -1.6, -3.8, -4.2, -1.4, 1.8]] : [[-0.4, -5.6, -3.6, -3.6, -5.4, 0.2, 1.7], [1.6, -6.2, -1.4, -4, -3, 0.6, 1.7], [3.4, -5.6, 2.2, -2.4, 1.2, 1.4, 1.5]];
      for (const t of tips) lock(b, [cx + t[0], cy + t[1]], [cx + t[2], cy + t[3]], [cx + t[4], cy + t[5]], t[6], 0.25, Hr, { grp: cap });
      lock(b, [cx + 0.2, cy - 2], [cx - 0.6, cy + 1], [cx - 0.2, cy + 3.6], 1.3, 0.3, Hr, { grp: cap }); // 鬓角
      if (st === 0 || st === 3 || st === 6 || st === 2) for (const t of [[3, -5.4, 6.4, -6.4, 8.4, -5.4], [4.6, -2.6, 7.4, -1.6, 8.6, 0.6], [4.4, 0.6, 6.2, 2.6, 6.6, 4.6], [1, -6.6, 3, -8.6, 5.6, -8.4]]) lock(b, [cx + t[0], cy + t[1]], [cx + t[2], cy + t[3]], [cx + t[4], cy + t[5]], 1.8, 0.2, Hr, { grp: cap }); // 往后翘的发梢
      if (st === 5) lock(b, [cx + 2, cy - 1], [cx + 1, cy + 3], [cx - 0.2, cy + 5.4], 2.2, 0.8, Hr, { grp: cap });
    } else {
      cap = b.ell(cx, cy - 1.6, hr + 0.7, hr * 0.92, Hr, { clip: (x, y) => y <= cy - 2.2 });
      const sideTo = st === 1 ? 8.4 : st === 5 ? 5.2 : st === 4 || st === 6 ? 4.6 : 3.6;
      for (const s of [-1, 1]) lock(b, [cx + s * (hr - 0.4), cy - 3.4], [cx + s * (hr + 0.9), cy + 1], [cx + s * (hr - 0.2), cy + sideTo], 1.7, 0.45, Hr, { grp: cap });
      for (const t of BANGS[st] || BANGS[0]) lock(b, [cx + t[0], cy + t[1]], [cx + t[2], cy + t[3]], [cx + t[4], cy + t[5]], t[6], 0.2, Hr, { grp: cap });
      if (st === 0 || st === 3 || st === 6) for (const s_ of [-1, 1]) lock(b, [cx + s_ * 4.6, cy - 4.6], [cx + s_ * 7.2, cy - 5.6], [cx + s_ * 8, cy - 3.6], 1.4, 0.2, Hr, { grp: cap }); // 两边翘起来的发梢
      if (st === 0 || st === 6) lock(b, [cx + 0.6, cy - hr + 0.4], [cx + 1.4, cy - hr - 2.4], [cx + 3.4, cy - hr - 2.2], 0.7, 0.2, Hr, { grp: cap }); // 呆毛
      if (st === 7) for (const [dx, dy] of [[-4.4, -4.6], [-1.6, -6], [1.6, -6], [4.4, -4.6]]) b.ell(cx + dx, cy + dy, 2.2, 2, Hr, { grp: cap });
    }
    if (st === 2 && !back) spikes(b, K, Hr, side, cap);
    // 发丝暗线 + 天使光环
    if (!back) for (let x = -3.6; x <= 1.6; x += 0.5) { const y = cy - hr * 0.62 + Math.pow((x + 1) / 3.4, 2) * 1.1; b.onh(cx + x + (side ? 1.4 : 0), y, hi, cap); b.onh(cx + x + (side ? 1.4 : 0), y + 0.5, mix(Hr, LIT, 0.25), cap); }
    if (!back) for (const dx of [-2.2, 1.2]) for (let j = 0; j < 4; j++) b.onh(cx + dx + (side ? 1.4 : 0) + j * 0.15, cy - hr + 1.4 + j * 0.5, mix(Hr, dk, 0.5), cap);
    R.hair = cap;
  }
  function spikes(b, K, Hr, side, cap) {
    const { cx, cy, hr } = K, S_ = side ? [[0, -5, 4, -8, 7.4, -9.6], [2.4, -4, 6, -5, 9, -4.4], [-1.4, -5.6, -0.4, -8.4, 1.6, -11]] : [[-4, -5, -6.4, -8, -8, -9], [-1.4, -6, -2.4, -9.4, -2.8, -11.6], [1.6, -6, 2.4, -9.4, 3.6, -11.4], [4.2, -5, 6.4, -7.6, 8.4, -8.4]];
    for (const t of S_) lock(b, [cx + t[0], cy + t[1]], [cx + t[2], cy + t[3]], [cx + t[4], cy + t[5]], 2.2, 0.2, Hr, { grp: cap });
    void hr;
  }

  /* —— 帽子（玩家） —— */
  function hat(b, o, C, view, P, K) {
    const h = o.hat || 0, side = view === 1, back = view === 3, { cx, cy, hr } = K;
    if (!h) return;
    if (h === 1) { const A = 0xf0d880, Bd = 0xc84a40; const cr = b.ell(cx + (side ? 1 : 0), cy - hr + 0.4, 4.6, 2.8, A); b.ell(cx + (side ? 0.6 : 0), cy - hr + 2.4, side ? 8.6 : 9.4, 1.8, A); for (let x = -4.4; x <= 4.4; x += 0.5) b.onh(cx + x + (side ? 1 : 0), cy - hr + 1.6, Bd, cr); }
    else if (h === 2) { const Cc = 0x4a8fd8, d = b.ell(cx + (side ? 0.6 : 0), cy - 3, hr + 0.7, hr * 0.85, Cc, { clip: (x, y) => y <= cy - 3 }); b.px(Math.round(cx - 0.5), Math.round(cy - hr - 0.6), mix(Cc, LIT, 0.4)); if (side) b.ell(cx - 6.4, cy - 3, 3.6, 1.1, mix(Cc, INK, 0.2), { clip: (x) => x <= cx - 4 }); else if (!back) b.ell(cx, cy - 2.6, 5.6, 1.4, mix(Cc, INK, 0.15), { clip: (x, y) => y >= cy - 3 }); void d; }
    else if (h === 3) { const Cc = 0xe85a8a, x0 = cx + (side ? 2 : 4), y0 = cy - hr + 0.6; b.tri(x0, y0, x0 - 2.8, y0 - 2.2, x0 - 2.8, y0 + 2, Cc); b.tri(x0, y0, x0 + 2.8, y0 - 2.2, x0 + 2.8, y0 + 2, Cc, { grp: b.k }); b.ell(x0, y0, 1, 1, mix(Cc, INK, 0.15), {}); }
    else if (h === 4) { const g = b.cap(cx - (side ? 4.6 : 6), cy - hr + 2, cx + (side ? 5 : 6), cy - hr + 2, 0.8, 0x58a848); const cs = [0xf090b0, 0xfff8ea, 0xf8d040, 0xf090b0, 0xfff8ea], xs = side ? [-4, -1, 2, 4.6] : [-5.4, -2.7, 0, 2.7, 5.4]; xs.forEach((x, i) => { b.ell(cx + x, cy - hr + 1.6 - (i % 2) * 0.4, 1.3, 1.2, cs[i], { grp: g }); b.hp(cx + x, cy - hr + 1.4 - (i % 2) * 0.4, 0xf8c030); }); }
    else if (h === 5) glasses(b, C, view, K);
    else if (h === 6) { const Cc = 0xd84a4a, bd = b.box(Math.round(cx - hr - 0.5), Math.round(cy - 4.4), Math.round(hr * 2 + 1), 2, Cc, { rr: 0, clip: (x, y) => { const dx = (x + 0.5 - cx) / (hr + 0.8), dy = (y + 0.5 - cy + 1) / (hr + 0.4); return dx * dx + dy * dy <= 1; } }); b.on(Math.round(cx - 2), Math.round(cy - 4.4), 0xfff8ea, bd); if (side) { lock(b, [cx + 5.6, cy - 3.4], [cx + 8, cy - 3 + P.hair], [cx + 10, cy - 1 + P.hair], 0.9, 0.5, Cc); lock(b, [cx + 5.6, cy - 3], [cx + 7.4, cy - 1], [cx + 8.4, cy + 1.4], 0.8, 0.4, Cc); } else if (back) { lock(b, [cx - 0.4, cy - 3.4], [cx - 1.6, cy], [cx - 2 + P.hair * 0.4, cy + 3], 0.9, 0.5, Cc); lock(b, [cx + 0.4, cy - 3.4], [cx + 1.6, cy], [cx + 2.4, cy + 2.6], 0.9, 0.5, Cc); } }
  }
  function glasses(b, C, view, K) {
    const F = 0x3a2a36, G1 = 0xcfeeff, side = view === 1, back = view === 3, { cx, cy, hr } = K;
    if (back) return;
    const ey = cy - 0.6;
    const ring = (x) => { for (let i = 0; i < 8; i++) { b.hp(x + i / 2 - 0.5, ey - 0.5, F); b.hp(x + i / 2 - 0.5, ey + 3.5, F); } for (let j = 0; j < 8; j++) { b.hp(x - 0.5, ey - 0.5 + j / 2, F); b.hp(x + 3, ey - 0.5 + j / 2, F); } b.hp(x + 0.5, ey, G1); b.hp(x + 1, ey, G1); };
    if (side) { ring(cx - hr + 1.2); for (let x = cx - hr + 4.4; x < cx + 1; x += 0.5) b.hp(x, ey + 0.5, F); }
    else { ring(cx - 4.4); ring(cx + 1.4); for (let x = cx - 1.4; x < cx + 1.4; x += 0.5) b.hp(x, ey + 0.5, F); }
  }
  /* —— 居民的招牌小物 —— */
  function acc(b, o, C, view, P, K, R, id) {
    const side = view === 1, back = view === 3, { cx, cy, hr } = K, x = K.tx, s = K.shY;
    if (id === 'doc') glasses(b, C, view, K);
    if (id === 'tuanzi') { const fx = side ? cx + 2.4 : cx + 3.4, fy = cy - hr - 0.6; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; b.ell(fx + Math.cos(a) * 1.1, fy + Math.sin(a) * 1.1, 0.9, 0.9, 0xff9ec4, { grp: b.k + 1 - i }); } b.ell(fx, fy, 0.7, 0.7, 0xffe066, {}); }
    if (id === 'amo' && !back) { const bx = side ? x - 1.6 : x; const c0 = b.ell(bx, s + 0.2, side ? 2.4 : 3.2, 0.9, 0xd84a4a, {}); b.ell(bx, s + 1.4, 1, 1, GOLD, { grp: c0 }); b.hp(bx - 0.5, s + 1.8, 0x8a6a20); b.hp(bx - 0.5, s + 1, mix(GOLD, LIT, 0.6)); }
    if (id === 'lizi') { // 斜挎小包
      if (!side) { const a = back ? [x + 3.4, x - 3] : [x - 3.4, x + 3]; b.ln(a[0], s, a[1], K.waist + 0.6, 0x7a4a24); b.box(Math.round(back ? x - 5.4 : x + 2), Math.round(K.waist), 4, 3, 0xb07a3a, { rr: 1 }); b.px(Math.round(back ? x - 4 : x + 3), Math.round(K.waist + 1), GOLD); }
      else { b.ln(x - 1, s, x + 1.4, K.waist, 0x7a4a24); b.box(Math.round(x - 0.4), Math.round(K.waist), 4, 3, 0xb07a3a, { rr: 1 }); }
    }
    if (id === 'bobo') { const lx = cx + (side ? 1 : 0.6); const lf = b.ell(lx, cy - hr * 0.82 - 1.6, 4.8, 1.5, 0x7ad06a); b.ln(lx - 4, cy - hr * 0.82 - 1.4, lx + 3.6, cy - hr * 0.82 - 1.8, 0x4a9a3a, { thin: 1 }); lock(b, [lx, cy - hr * 0.82 - 2.6], [lx + 0.4, cy - hr - 2.4], [lx + 1.8, cy - hr - 3], 0.5, 0.3, 0x4a9a3a, { grp: lf }); }
    if (id === 'laoxiong') {
      const Cc = 0x3a5a9a, bd = b.box(Math.round(cx - hr - 1), Math.round(cy - 4), Math.round(hr * 2 + 2), 2, Cc, { rr: 0, clip: (xx, y) => { const dx = (xx + 0.5 - cx) / (hr * 1.05 + 0.3), dy = (y + 0.5 - cy) / (hr * 0.96 + 0.3); return dx * dx + dy * dy <= 1; } });
      b.on(Math.round(cx - 3), Math.round(cy - 4), mix(Cc, LIT, 0.4), bd);
      if (side) { lock(b, [cx + 6, cy - 3], [cx + 8.4, cy - 2.4 + P.hair], [cx + 10.4, cy - 0.6 + P.hair], 0.8, 0.5, Cc); } else if (!back) lock(b, [cx + 6.2, cy - 3], [cx + 8, cy - 1.6], [cx + 8.6, cy + 1.2], 0.8, 0.5, Cc); else { lock(b, [cx - 0.4, cy - 3], [cx - 1.6, cy], [cx - 2, cy + 3], 0.8, 0.5, Cc); lock(b, [cx + 0.4, cy - 3], [cx + 1.6, cy], [cx + 2.2, cy + 2.6], 0.8, 0.5, Cc); }
    }
    if (id === 'bobo' && !back) { for (let y = s + 2; y < K.hipY + 3; y += 2.4) b.hp(x - (side ? 2 : 0), y, 0xfff8e0); }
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
        else { const P = poseOf(pose, i, dir); if (face) P.face = face; c = draw(o, dir, P); }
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
    const f = makeRig(opts).fr(0, 'idle', 0, 'h'), s = f.hd || 1, c = G.mk(20 * s, 22.5 * s), g = c.getContext('2d');
    g.drawImage(f, 6 * s, 0, 20 * s, 22.5 * s, 0, 0, 20 * s, 22.5 * s);
    return c.toDataURL();
  };
  G.rigPose = poseOf;
})();
