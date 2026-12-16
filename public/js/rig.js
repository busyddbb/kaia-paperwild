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
  const col = (c) => (typeof c === 'number' ? c : hx(c));

  /* —— 缓冲画板：颜色 + 部件编号 —— */
  class Buf {
    constructor(w, h) { this.w = w || W; this.h = h || H; this.c = new Int32Array(this.w * this.h).fill(-1); this.id = new Uint8Array(this.w * this.h); this.lf = [0]; this.gp = [0]; this.k = 0; this.ox = 0; this.dim = 0; }
    part(o) { this.k++; this.lf[this.k] = o && o.line === 0 ? 0 : 1; this.gp[this.k] = o && o.grp != null ? o.grp : this.k; return this.k; }
    put(x, y, c) { x += this.ox; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; this.c[i] = c; this.id[i] = this.k; }
    // 着色：s 是朝向光的程度（<0 亮面，>0 暗面），r2 是离中心多远（只有边缘才明显受光/背光）
    tone(c, s, r2, o) {
      const t = tones(c), d = this.dim || (o && o.dim);
      if (o && o.flat) return d ? t[2] : t[1];
      let k = 1;
      if (s < -0.42 && r2 > 0.28 && !(o && o.nohi)) k = 0;
      else if (s > 0.3 && r2 > (o && o.soft ? 0.8 : 0.5)) k = s > 0.78 && r2 > 0.72 && !(o && o.soft) ? 3 : 2;
      if (d) k = Math.min(3, k + 1);
      return t[k];
    }
    ell(cx, cy, rx, ry, c0, o) {
      const c = col(c0); this.part(o); const clip = o && o.clip;
      for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, r2 = dx * dx + dy * dy;
        if (r2 > 1 || (clip && !clip(x, y))) continue;
        this.put(x, y, this.tone(c, dx * 0.6 + dy * 0.8, r2, o));
      }
      return this.k;
    }
    cap(x0, y0, x1, y1, r, c0, o) {
      const c = col(c0); this.part(o); const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1e-6, clip = o && o.clip;
      for (let y = Math.floor(Math.min(y0, y1) - r - 1); y <= Math.ceil(Math.max(y0, y1) + r); y++) for (let x = Math.floor(Math.min(x0, x1) - r - 1); x <= Math.ceil(Math.max(x0, x1) + r); x++) {
        const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2)), nx = (px - x0 - vx * t) / r, ny = (py - y0 - vy * t) / r, r2 = nx * nx + ny * ny;
        if (r2 > 1 || (clip && !clip(x, y))) continue;
        this.put(x, y, this.tone(c, nx * 0.6 + ny * 0.8, r2, o));
      }
      return this.k;
    }
    // 圆角方块：顶上一行亮，底下和右边暗
    box(x, y, w, h, c0, o) {
      const c = col(c0), t = tones(c), d = this.dim || (o && o.dim), rr = o && o.rr != null ? o.rr : 1, flat = o && o.flat, clip = o && o.clip; this.part(o);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        if (rr && (j === 0 || (o && o.rb && j === h - 1)) && (i === 0 || i === w - 1)) continue;
        if (clip && !clip(x + i, y + j)) continue;
        let k = 1;
        if (!flat) { if (j === 0 && i < w - 2 && !(o && o.nohi)) k = 0; else if (j >= h - 1 || i === w - 1) k = 2; }
        if (d) k = Math.min(3, k + 1);
        this.put(x + i, y + j, t[k]);
      }
      return this.k;
    }
    tri(ax, ay, bx, by, cx, cy, c0, o) {
      const c = col(c0); this.part(o); const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3, rr = Math.max(Math.abs(ax - mx), Math.abs(bx - mx), Math.abs(cx - mx), Math.abs(ay - my), Math.abs(by - my), Math.abs(cy - my)) || 1;
      const s = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
      for (let y = Math.floor(Math.min(ay, by, cy)) - 1; y <= Math.ceil(Math.max(ay, by, cy)); y++) for (let x = Math.floor(Math.min(ax, bx, cx)) - 1; x <= Math.ceil(Math.max(ax, bx, cx)); x++) {
        const px = x + 0.5, py = y + 0.5, d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx, cy), d3 = s(px, py, cx, cy, ax, ay);
        if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) continue;
        const nx = (px - mx) / rr, ny = (py - my) / rr;
        this.put(x, y, this.tone(c, nx * 0.6 + ny * 0.8, Math.min(1, nx * nx + ny * ny + 0.3), o));
      }
      return this.k;
    }
    // 细节点：只改颜色，不新开部件（落在空白处则归到当前部件）
    px(x, y, c0) { x += this.ox; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; this.c[i] = col(c0); if (!this.id[i]) this.id[i] = this.k; }
    // 只画在某个部件上
    on(x, y, c0, pid) { x += this.ox; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (this.id[i] === pid) this.c[i] = col(c0); }
    has(x, y, pid) { x += this.ox; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false; return this.id[y * this.w + x] === pid; }
    ln(x0, y0, x1, y1, c0, o) { const c = col(c0); this.part(o || { line: 0 }); const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.put(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c); return this.k; }
    // 收尾：部件分界线 + 外描边，然后写进画布
    done() {
      const { c, id, lf, gp } = this, o = new Int32Array(c);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x; if (c[i] < 0) continue;
        const a = id[i];
        const fr = (j) => { const b = id[j]; return c[j] >= 0 && b > a && lf[b] && gp[b] !== gp[a]; };
        if ((x > 0 && fr(i - 1)) || (x < this.w - 1 && fr(i + 1)) || (y > 0 && fr(i - this.w)) || (y < this.h - 1 && fr(i + this.w))) o[i] = mix(c[i], INK, 0.5);
      }
      const out = new Int32Array(o);
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x; if (o[i] >= 0) continue;
        let n = -1;
        if (y < this.h - 1 && o[i + this.w] >= 0) n = o[i + this.w]; else if (x > 0 && o[i - 1] >= 0) n = o[i - 1]; else if (x < this.w - 1 && o[i + 1] >= 0) n = o[i + 1]; else if (y > 0 && o[i - this.w] >= 0) n = o[i - this.w];
        if (n >= 0) out[i] = mix(n, INK, 0.74);
      }
      const cv = G.mk(this.w, this.h), g = cv.getContext('2d'), im = g.createImageData(this.w, this.h), d = new Uint32Array(im.data.buffer);
      for (let i = 0; i < this.w * this.h; i++) { const v = out[i]; if (v >= 0) d[i] = 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255); }
      g.putImageData(im, 0, 0);
      return cv;
    }
  }

  G.Buf = Buf; G.tones = tones; G.mixc = mix;
  /* —— 姿势 —— 角度单位是度。手臂：o 向外张开（0 垂下，90 平举，180 举过头顶），f 向前（侧面看向前伸） */
  const AR = (o1, f1, o2, f2) => ({ o1, f1, o2: o2 == null ? o1 : o2, f2: f2 == null ? f1 : f2 });
  const N = { idle: 4, walk: 8, run: 8, swing: 3, cast: 3, shoot: 2, hurt: 2, down: 1, hop: 2, scared: 2, angry: 2, cheer: 2, sit: 1, sleep: 2, carry: 8, hold: 2, fish: 1, shout: 2, sad: 2 };
  G.RIG.n = N;
  function poseOf(name, i, view) {
    const P = { by: 0, hy: 0, hx: 0, lean: 0, sx: 0, lf: { x: 0, y: 0 }, rf: { x: 0, y: 0 }, A: [AR(8, 0, 6, 8), AR(8, 0, 6, 8)], face: 'n', ear: 0, tail: 0, sit: 0, hair: 0 };
    const side = view === 1, t = (i / 8) * Math.PI * 2, sn = Math.sin(t), cs = Math.cos(t);
    const legs = (amp, lift, bob) => {
      if (side) { P.lf = { x: -sn * amp, y: -Math.round(Math.max(0, cs) * lift) }; P.rf = { x: sn * amp, y: -Math.round(Math.max(0, -cs) * lift) }; P.by = Math.abs(sn) > 0.7 ? bob : 0; }
      else { P.lf = { x: 0, y: -Math.round(Math.max(0, sn) * lift) }; P.rf = { x: 0, y: -Math.round(Math.max(0, -sn) * lift) }; P.by = Math.abs(sn) < 0.5 ? bob : 0; }
    };
    switch (name) {
      case 'idle': P.by = [0, 0, 1, 1][i]; P.ear = [0, 0, 1, 1][i]; P.tail = [0, 1, 1, 0][i]; P.hair = [0, 0, 1, 1][i]; break;
      case 'walk': case 'carry':
        legs(3.2, 2, 1); P.ear = Math.round(-sn); P.tail = Math.round(sn); P.hair = Math.abs(sn) > 0.7 ? 1 : 0;
        if (name === 'carry') P.A = side ? [AR(0, 168, 0, 175), AR(0, 160, 0, 170)] : [AR(135, 0, 165, 0), AR(135, 0, 165, 0)];
        else P.A = side ? [AR(0, -sn * 32, 0, -sn * 32 + 18), AR(0, sn * 32, 0, sn * 32 + 18)] : [AR(9, -sn * 34, 6, -sn * 34 + 10), AR(9, sn * 34, 6, sn * 34 + 10)];
        break;
      case 'run':
        legs(4.6, 3, 1); if (side ? Math.abs(sn) < 0.3 : Math.abs(sn) > 0.8) P.by = -1;
        P.lean = side ? -1 : 0; P.hx = side ? -1 : 0; P.ear = Math.round(-sn * 1.5) + 1; P.tail = Math.round(sn * 1.5); P.hair = 1;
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
      case 'cheer': P.face = i ? 'o' : 'h'; P.by = i ? -1 : 0; P.A = side ? [AR(0, 135 + i * 15, 0, 150 + i * 15), AR(0, 150 + i * 10)] : [AR(118 + i * 10, 0, 138 + i * 10, 0), AR(128 - i * 10, 0, 148 - i * 10, 0)]; P.ear = -1; break;
      case 'sit': P.sit = 1; P.by = 6; P.A = [AR(22, 30, 8, 60), AR(22, 30, 8, 60)]; break;
      case 'sleep': P.sit = 1; P.by = 6 + i; P.hy = 1; P.face = 'z'; P.A = [AR(18, 20, 6, 50), AR(18, 20, 6, 50)]; P.ear = 3; break;
      case 'hold': P.by = i; P.A = side ? [AR(0, 168, 0, 175), AR(0, 160, 0, 170)] : [AR(135, 0, 165, 0), AR(135, 0, 165, 0)]; P.face = 'h'; break;
      case 'fish': P.A = side ? [AR(0, 62, 0, 80), AR(0, 55, 0, 75)] : [AR(10, 62, 6, 80), AR(10, 55, 6, 75)]; break;
      case 'shout': P.lean = side ? -1 : 0; P.hx = side ? -1 : 0; P.face = 'sh'; P.by = i; P.A = side ? [AR(0, -30, 0, -10), AR(0, -25, 0, -5)] : [AR(32, -20), AR(32, -20)]; break;
      case 'sad': P.hy = 1; P.by = i; P.face = 'sad'; P.A = [AR(4, 0), AR(4, 0)]; P.ear = 3; break;
    }
    return P;
  }

  /* —— 画一个角色 —— view: 0 正面 1 侧面（朝左）3 背面 */
  const PINK = 0xf6a6b8, BLUSH = 0xf4949c, EYE = 0x2a1826, WHITE = 0xffffff;
  function pal(o) {
    const an = o.sp;
    return {
      an, S: col(o.skin), L: col(o.light || '#ffffff'), T: col(o.shirt), Pn: col(o.pants), Hr: col(o.hair || '#3a2a26'),
      Sh: an === 'penguin' ? 0xf0a030 : an ? mix(col(o.skin), INK, 0.3) : 0x5a3a28,
      iris: an ? 0x4a3040 : 0x5a3a8a, mouth: 0x9a3a46,
    };
  }
  function draw(o, view, P) {
    const b = new Buf(), C = pal(o), an = C.an, side = view === 1, back = view === 3, front = view === 0, id = o.id || '';
    b.ox = P.sx;
    const by = P.by, lean = side ? P.lean : 0;
    const cx = 16 + (side ? lean + P.hx : 0), cy = 17 + by + P.hy;   // 头中心
    const ty = 25 + by;                                                // 躯干顶
    const hcx = Math.round(cx - 0.5), hcy = Math.round(cy);
    const fur = an ? C.S : 0;
    const R = {};                                                      // 记录部件编号
    // —— 身后的东西 ——
    if (!back) tailFn(b, o, C, view, P, cx, ty, 'behind');
    if (!an) hairBack(b, o, C, view, P, cx, cy);
    // 耳朵（动物）画在头之前，头盖住耳根
    if (an) ears(b, o, C, view, P, cx, cy);
    // 侧面：远侧的手和脚先画
    const arms = armGeo(view, P, cx, ty);
    if (side) { b.dim = 1; leg(b, C, view, P, 1); arm(b, C, arms[1], an); b.dim = 0; }
    if (back) for (const k of [0, 1]) if (arms[k].depth < -0.3) arm(b, C, arms[k], an);
    // —— 腿 ——
    if (side) leg(b, C, view, P, 0); else { leg(b, C, view, P, 0); leg(b, C, view, P, 1); }
    // —— 躯干 ——
    const tw = side ? 9 : 12, tx = side ? 12 + lean : 10;
    R.pants = b.box(tx, ty + 6, tw, 3, C.Pn, { rr: 0 });
    R.body = b.box(tx, ty, tw, 7, C.T, { rr: 1 });
    if (an === 'penguin' && !back) { if (front) b.ell(16, ty + 4.5, 3.6, 4.2, 0xffffff, { grp: R.body }); else b.ell(tx + 2.5, ty + 4.5, 2.4, 3.8, 0xffffff, { grp: R.body }); }
    outfit(b, o, C, view, P, tx, ty, tw, R);
    if (back) tailFn(b, o, C, view, P, cx, ty, 'front');
    if (side) tailFn(b, o, C, view, P, cx, ty, 'side');
    acc(b, o, C, view, P, cx, ty, R, 'body');
    // —— 手臂 ——
    const late = (k) => (side ? k === 0 && arms[0].hy < ty - 1 : arms[k].hy < cy + 3 && !(back && arms[k].depth < -0.3));
    if (side) { if (!late(0)) arm(b, C, arms[0], an); }
    else for (const k of [0, 1]) if (!(back && arms[k].depth < -0.3) && !late(k)) arm(b, C, arms[k], an);
    // —— 头 ——
    const frog = an === 'frog', hrx = frog ? 10 : an === 'bear' || an === 'capy' ? 9.4 : 9, hry = frog ? 7.2 : 8;
    R.head = b.ell(cx, cy + (frog ? 0.8 : 0), hrx, hry, C.S, { soft: 1 });
    if (an) muzzle(b, o, C, view, P, cx, cy, hcx, hcy, R);
    if (!back) face(b, o, C, view, P, cx, cy, hcx, hcy, R);
    if (!an) hairFront(b, o, C, view, P, cx, cy, R);
    if (an === 'frog' || (an && back)) ears(b, o, C, view, P, cx, cy, 'after');
    if (!an) hat(b, o, C, view, P, cx, cy, hcx, hcy, R);
    acc(b, o, C, view, P, cx, ty, R, 'head', cy, hcx, hcy);
    for (const k of side ? [0] : [0, 1]) if (late(k)) arm(b, C, arms[k], an);
    return b.done();
  }

  /* 手臂几何：两段（上臂、前臂）+ 手 */
  function armGeo(view, P, cx, ty) {
    const side = view === 1, out = [];
    for (let k = 0; k < 2; k++) {
      const a = P.A[k], s = k === 0 ? -1 : 1;
      const vec = (o, f, L) => {
        const so = Math.sin(o * RAD), co = Math.cos(o * RAD), sf = Math.sin(f * RAD), cf = Math.cos(f * RAD);
        const vx = s * so, vy = co * cf, vz = co * sf;
        if (side) return [-vz * L, vy * L, k === 0 ? 1 : -1];
        return [vx * L, vy * L, view === 3 ? -vz : vz];
      };
      const sx = side ? 16.5 + P.lean + (k ? 1.5 : 0) : 16 + s * 5.4, sy = ty + 1.6;
      const u = vec(a.o1, a.f1, 3.9), l = vec(a.o2, a.f2, 3.4);
      out.push({ sx, sy, ex: sx + u[0], ey: sy + u[1], hx: sx + u[0] + l[0], hy: sy + u[1] + l[1], depth: side ? u[2] : (u[2] + l[2]) / 2 });
    }
    return out;
  }
  function arm(b, C, g, an) {
    const sleeve = an === 'penguin' ? C.S : C.T, skin = C.S;
    const grp = b.k + 1;
    b.cap(g.sx, g.sy, g.ex, g.ey, 1.75, sleeve, { grp });
    b.cap(g.ex, g.ey, g.hx, g.hy, 1.4, an === 'penguin' ? C.S : skin, {});
    b.ell(g.hx, g.hy, 1.75, 1.75, skin, { grp: b.k });
  }
  function leg(b, C, view, P, k) {
    const side = view === 1, f = k === 0 ? P.lf : P.rf, hipY = 34 + P.by;
    if (P.sit) {
      if (side) { const hx = 17 + P.lean, kx = 11.5 - k * 1.5; b.cap(hx, hipY - 1, kx, 38.2 - k * 0.4, 1.9, C.Pn); b.ell(kx - 1.2, 38.6 - k * 0.6, 1.8, 2.4, C.Sh); }
      else { const s = k === 0 ? -1 : 1; b.cap(16 + s * 2.6, hipY - 1, 16 + s * 4.1, 38.6, 1.9, C.Pn); b.ell(16 + s * 4.4, 39.6, 2.3, 2, C.Sh); }
      return;
    }
    if (side) {
      const hx = 16 + P.lean * 0.5, ax = 16 + f.x, ay = 38 + f.y;
      b.cap(hx, hipY, ax, ay, 1.8, C.Pn);
      b.ell(ax - 0.9, ay + 2, C.an === 'penguin' ? 2.6 : 2.7, 1.55, C.Sh);
    } else {
      const s = k === 0 ? -1 : 1, hx = 16 + s * 2.5, ax = hx + f.x, ay = 38 + f.y;
      b.cap(hx, hipY, ax, ay, 1.8, C.Pn);
      b.ell(ax + s * 0.3, ay + 2, 2.35, 1.55, C.Sh);
    }
  }

  /* —— 脸 —— 每只眼睛 2×3，(ex,ey) 是左上角 */
  function eyePos(o, C, view, hcx, hcy) {
    const an = C.an;
    if (view === 1) { if (an === 'frog') return [[hcx - 5, hcy - 8]]; return [[hcx - 7, hcy - (an ? 1 : 0)]]; }
    if (an === 'frog') return [[hcx - 6, hcy - 8], [hcx + 5, hcy - 8]];
    const up = an && an !== 'penguin' ? 1 : 0;
    return [[hcx - 5, hcy - up], [hcx + 4, hcy - up]];
  }
  function eye(b, x, y, k, C, mirror, o) {
    const D = EYE, I = C.iris, Sk = C.an === 'penguin' ? C.L : C.an === 'frog' ? 0xffffff : C.S, d = mirror ? -1 : 1, X = (i) => (d > 0 ? x + i : x + 1 - i);
    switch (k) {
      case 'b': b.px(x, y + 2, D); b.px(x + 1, y + 2, D); break;
      case 'h': b.px(X(-1), y + 2, D); b.px(X(0), y + 1, D); b.px(X(1), y + 1, D); b.px(X(2), y + 2, D); break;
      case 'x': if (d > 0) { b.px(x, y, D); b.px(x + 1, y + 1, D); b.px(x, y + 2, D); } else { b.px(x + 1, y, D); b.px(x, y + 1, D); b.px(x + 1, y + 2, D); } break;
      case 'z': b.px(X(-1), y + 1, D); b.px(X(0), y + 2, D); b.px(X(1), y + 2, D); b.px(X(2), y + 1, D); break;
      case 'd': b.px(x, y, D); b.px(x + 1, y, D); b.px(x + 1, y + 1, D); b.px(x, y + 2, D); b.px(x + 1, y + 2, D); b.px(x - 1, y + 1, D); break;
      case 's': b.px(x, y, WHITE); b.px(x + 1, y, WHITE); b.px(x, y + 1, WHITE); b.px(x + 1, y + 1, D); b.px(x, y + 2, WHITE); b.px(x + 1, y + 2, WHITE); break;
      case 'half': b.px(x, y + 1, D); b.px(x + 1, y + 1, D); b.px(x, y + 2, I); b.px(x + 1, y + 2, I); b.px(X(-1), y + 1, D); break;
      default:
        b.px(x, y, D); b.px(x + 1, y, D); b.px(X(0), y + 1, WHITE); b.px(X(1), y + 1, D); b.px(x, y + 2, I); b.px(x + 1, y + 2, I);
        if (C.an !== 'frog') { b.px(X(-1), y, D); }
    }
    void Sk;
  }
  function face(b, o, C, view, P, cx, cy, hcx, hcy, R) {
    const an = C.an, side = view === 1, fk = P.face;
    let ek = { n: 'n', b: 'b', h: 'h', o: 'h', x: 'x', z: 'z', d: 'd', s: 's', a: 'n', sh: 'x', sad: 'n' }[fk] || 'n';
    if (o.id === 'amo' && ek === 'n' && fk !== 'a') ek = 'half';
    if (an === 'penguin' && !side) { b.ell(cx - 3, cy + 0.6, 4, 4.8, C.L, { line: 0, grp: R.head }); b.ell(cx + 3, cy + 0.6, 4, 4.8, C.L, { line: 0, grp: R.head }); b.ell(cx, cy + 3.4, 5.2, 3, C.L, { line: 0, grp: R.head }); }
    if (an === 'penguin' && side) b.ell(cx - 4.5, cy + 1, 4, 4.6, C.L, { line: 0, grp: R.head });
    const E = eyePos(o, C, view, hcx, hcy);
    if (an === 'frog') for (const [ex, ey] of E) { b.ell(ex + 1, ey + 1.5, 3.4, 3.1, C.S, {}); b.ell(ex + 1, ey + 1.6, 2.2, 2.1, WHITE, { line: 0, flat: 1 }); }
    E.forEach(([ex, ey], i) => eye(b, ex, ey, ek, C, !side && i === 1, o));
    // 眉毛
    const brow = fk === 'a' || fk === 'sad' || o.id === 'laoxiong';
    if (brow && an !== 'frog') E.forEach(([ex, ey], i) => {
      const inner = side ? 0 : i === 0 ? 1 : 0, mir = !side && i === 1, X = (k) => (mir ? ex + 1 - k : ex + k), D = o.id === 'laoxiong' ? mix(C.S, INK, 0.65) : EYE;
      if (fk === 'a') { b.px(X(-1), ey - 2, D); b.px(X(0), ey - 2, D); b.px(X(1), ey - 1, D); }
      else if (fk === 'sad') { b.px(X(-1), ey - 1, D); b.px(X(0), ey - 2, D); b.px(X(1), ey - 2, D); }
      else { b.px(X(-1), ey - 2, D); b.px(X(0), ey - 2, D); b.px(X(1), ey - 2, D); b.px(X(0), ey - 3, D); }
      void inner;
    });
    // 腮红
    if (an !== 'frog' || true) {
      const bl = an === 'penguin' ? 0xf6a0b0 : BLUSH;
      if (side) { b.px(hcx - 4, hcy + 3, bl); b.px(hcx - 3, hcy + 3, mix(bl, C.S, 0.5)); }
      else { b.px(hcx - 7, hcy + 3, bl); b.px(hcx - 6, hcy + 3, mix(bl, C.S, 0.4)); b.px(hcx + 6, hcy + 3, bl); b.px(hcx + 5, hcy + 3, mix(bl, C.S, 0.4)); }
    }
    // 嘴
    mouth(b, C, view, fk, hcx, hcy);
    if (fk === 's') { const x = side ? hcx + 2 : hcx + 7; b.px(x, hcy - 4, 0xa8e0ff); b.px(x, hcy - 3, 0x88c8f8); b.px(x - 1, hcy - 3, 0xd8f4ff); b.px(x, hcy - 2, 0x68a8e8); }
  }
  function mouth(b, C, view, fk, hcx, hcy) {
    const an = C.an, side = view === 1, M = C.mouth, D = EYE, PK = 0xf07a8a;
    if (an === 'penguin') {
      const bk = 0xf0a030;
      if (side) { b.tri(hcx - 7, hcy + 2, hcx - 7, hcy + 4.6, hcx - 11, hcy + 3.4, bk); if ('ohshsx'.includes(fk) && fk !== 'n') b.px(hcx - 9, hcy + 4, D); }
      else { b.tri(hcx - 1.5, hcy + 2, hcx + 2.5, hcy + 2, hcx + 0.5, hcy + 5, bk); if (fk === 'o' || fk === 'sh' || fk === 'x') { b.px(hcx, hcy + 5, D); b.px(hcx + 1, hcy + 5, D); } }
      return;
    }
    if (an === 'frog') {
      const y = hcy + 3;
      if (side) { for (let x = hcx - 9; x <= hcx - 4; x++) b.px(x, y + (x > hcx - 6 ? -1 : 0), mix(C.S, INK, 0.6)); if (fk === 'o' || fk === 'sh') { b.px(hcx - 8, y + 1, D); b.px(hcx - 7, y + 1, PK); } return; }
      if (fk === 'o' || fk === 'sh' || fk === 'x') { for (let x = hcx - 3; x <= hcx + 4; x++) { b.px(x, y, D); b.px(x, y + 1, x > hcx - 2 && x < hcx + 3 ? PK : D); } return; }
      for (let x = hcx - 5; x <= hcx + 6; x++) b.px(x, y + (x === hcx - 5 || x === hcx + 6 ? -1 : 0), mix(C.S, INK, 0.6));
      return;
    }
    const mx = side ? hcx - 8 : hcx, my = hcy + 4 + (an ? 1 : 0);
    const Ms = an ? mix(C.L, INK, 0.62) : M;
    if (side) {
      if (fk === 'o' || fk === 'sh' || fk === 'x' || fk === 's') { b.px(mx + 1, my, D); b.px(mx + 1, my + 1, PK); }
      else if (fk === 'h') { b.px(mx + 1, my, Ms); b.px(mx + 2, my - 1, Ms); }
      else if (fk === 'sad' || fk === 'a') b.px(mx + 1, my, Ms);
      else b.px(mx + 1, my, Ms);
      return;
    }
    switch (fk) {
      case 'h': b.px(mx - 2, my - 1, Ms); b.px(mx - 1, my, D); b.px(mx, my, D); b.px(mx + 1, my - 1, Ms); b.px(mx - 1, my + 1, PK); b.px(mx, my + 1, PK); break;
      case 'o': case 'sh': b.px(mx - 1, my, D); b.px(mx, my, D); b.px(mx - 1, my + 1, D); b.px(mx, my + 1, PK); if (fk === 'sh') { b.px(mx - 2, my, D); b.px(mx + 1, my, D); b.px(mx - 2, my + 1, PK); b.px(mx + 1, my + 1, D); b.px(mx - 1, my + 2, D); b.px(mx, my + 2, D); } break;
      case 's': b.px(mx - 2, my + 1, Ms); b.px(mx - 1, my, Ms); b.px(mx, my + 1, Ms); b.px(mx + 1, my, Ms); break;
      case 'a': b.px(mx - 2, my, D); b.px(mx - 1, my, D); b.px(mx, my, D); b.px(mx + 1, my, D); b.px(mx - 1, my + 1, 0xfff4f0); b.px(mx, my + 1, 0xfff4f0); break;
      case 'x': b.px(mx - 1, my, D); b.px(mx, my, D); b.px(mx - 1, my + 1, D); b.px(mx, my + 1, D); break;
      case 'sad': b.px(mx - 2, my + 1, Ms); b.px(mx - 1, my, Ms); b.px(mx, my, Ms); b.px(mx + 1, my + 1, Ms); break;
      case 'z': b.px(mx, my, Ms); break;
      case 'd': b.px(mx - 1, my, D); b.px(mx, my + 1, D); b.px(mx + 1, my, D); break;
      default: if (an) { b.px(mx - 1, my, Ms); b.px(mx, my, Ms); } else { b.px(mx - 1, my, Ms); b.px(mx, my, Ms); b.px(mx - 2, my - 1, mix(Ms, C.S, 0.5)); b.px(mx + 1, my - 1, mix(Ms, C.S, 0.5)); }
    }
  }

  /* —— 动物：耳朵、口鼻、尾巴 —— */
  function ears(b, o, C, view, P, cx, cy, when) {
    const an = C.an, F = C.S, Lt = C.L, side = view === 1, back = view === 3, e = P.ear;
    if (when === 'after') { if (an === 'frog' && back) for (const s of [-1, 1]) b.ell(cx + s * 5, cy - 6.5, 3.4, 3.1, F); return; }
    const SS = side ? [1] : [-1, 1];
    for (const s of SS) {
      const bx = side ? cx + 2 : cx + s * 4, dim = side ? 0 : 0;
      if (an === 'rabbit') {
        const droop = e >= 3 ? 2.6 : e === 2 ? 1.3 : 0, tipx = side ? cx + 4 + e * 0.5 + droop * 1.4 : cx + s * (4.6 + Math.max(0, e) * 0.4 + droop), tipy = cy - 15 + droop * 1.5 + (e < 0 ? -1 : 0);
        if (side) b.cap(cx + 3.6, cy - 6, tipx + 2, tipy + 0.8, 2, F, { dim: 1 });
        b.cap(bx, cy - 6, tipx, tipy, 2.2, F, { dim });
        if (!back) b.cap(bx + (side ? -0.3 : 0), cy - 7, tipx + (side ? -0.3 : 0), tipy + 2, 0.75, PINK, { line: 0, flat: 1 });
      } else if (an === 'cat') {
        const x0 = side ? cx - 1 : cx + s * 2.6, x1 = side ? cx + 6 : cx + s * 8.8, tx = side ? cx + 3 + e * 0.3 : cx + s * (7.4 + e * 0.3), ty2 = cy - 12.5 + (e >= 2 ? 2 : 0);
        b.tri(x0, cy - 5, x1, cy - 3, tx, ty2, F);
        if (!back) b.tri(x0 + (side ? 1.6 : s * 1.6), cy - 5, x1 - (side ? 1.8 : s * 1.8), cy - 4, tx, ty2 + 2.6, PINK, { line: 0, flat: 1 });
      } else if (an === 'bear' || an === 'capy') {
        const r = an === 'capy' ? 2.1 : 3, ex = side ? cx + 3 : cx + s * (an === 'capy' ? 6 : 6.6), ey = cy - (an === 'capy' ? 6.6 : 6.4);
        b.ell(ex, ey, r, r, F);
        if (!back) b.ell(ex, ey + 0.3, r * 0.5, r * 0.5, an === 'capy' ? mix(F, INK, 0.35) : Lt, { line: 0, flat: 1 });
      } else if (an === 'squirrel') {
        const ex = side ? cx + 2 : cx + s * 5.6;
        b.cap(ex, cy - 6, ex + (side ? 1 : s * 1.2), cy - 10.6 + (e >= 2 ? 1 : 0), 1.8, F);
        b.px(Math.round(ex + (side ? 1 : s * 1.2) - 0.5), Math.round(cy - 13 + (e >= 2 ? 1 : 0)), mix(F, INK, 0.2));
        if (!back) b.px(Math.round(ex - 0.5), Math.round(cy - 8), PINK);
      } else if (an === 'deer') {
        const A = 0xeadcb4, ax = side ? cx + 1 : cx + s * 4;
        b.cap(ax, cy - 6, ax + (side ? 0.6 : s * 1.2), cy - 13, 0.9, A);
        b.cap(ax + (side ? 0.4 : s * 0.8), cy - 10, ax + (side ? 3.4 : s * 3.8), cy - 12.4, 0.8, A, { grp: b.k });
        const ex = side ? cx + 4 : cx + s * 9.4;
        b.ell(ex, cy - 3 + (e >= 2 ? 1.5 : 0), 3, 1.5, F);
        if (!back) b.ell(ex - (side ? 0 : s * 0.5), cy - 3 + (e >= 2 ? 1.5 : 0), 1.6, 0.6, PINK, { line: 0, flat: 1 });
      }
    }
  }
  function muzzle(b, o, C, view, P, cx, cy, hcx, hcy, R) {
    const an = C.an, side = view === 1, back = view === 3, Lt = C.L, F = C.S, NOSE = 0x3a2228;
    if (back || an === 'penguin') return;
    const g = { grp: R.head };
    if (an === 'frog') { if (!side) b.ell(cx, cy + 4.6, 6.4, 2.6, Lt, { line: 0, grp: R.head }); else b.ell(cx - 5, cy + 4.5, 4.4, 2.4, Lt, { line: 0, grp: R.head }); return; }
    if (side) {
      const big = an === 'capy' ? 1.4 : 1;
      b.ell(cx - 6.4 - (big - 1) * 2, cy + 3.2, 3.2 * big, 2.3 * big, an === 'capy' ? mix(F, LIT, 0.12) : Lt, { line: 1 });
      b.px(hcx - 9 - (an === 'capy' ? 2 : 0), hcy + 2, an === 'rabbit' ? PINK : NOSE);
      if (an === 'cat') { b.ln(hcx - 9, hcy + 4, hcx - 12, hcy + 4, mix(Lt, INK, 0.4)); }
      return;
    }
    if (an === 'capy') { b.ell(cx, cy + 3.6, 5.4, 3.4, mix(F, LIT, 0.14), g); b.px(hcx - 2, hcy + 2, NOSE); b.px(hcx + 1, hcy + 2, NOSE); return; }
    const rx = an === 'bear' ? 4.2 : 3.5, ry = an === 'bear' ? 2.7 : 2.3;
    b.ell(cx, cy + 3.7, rx, ry, Lt, g);
    if (an === 'rabbit' || an === 'cat') { b.px(hcx - 1, hcy + 2, PINK); b.px(hcx, hcy + 2, PINK); }
    else { b.px(hcx - 1, hcy + 2, NOSE); b.px(hcx, hcy + 2, NOSE); b.px(hcx - 1, hcy + 1, mix(NOSE, LIT, 0.2)); b.px(hcx, hcy + 1, mix(NOSE, LIT, 0.2)); }
    if (an === 'cat') { const wc = mix(Lt, INK, 0.45); b.ln(hcx - 9, hcy + 2, hcx - 12, hcy + 1, wc); b.ln(hcx - 9, hcy + 4, hcx - 12, hcy + 4, wc); b.ln(hcx + 8, hcy + 2, hcx + 11, hcy + 1, wc); b.ln(hcx + 8, hcy + 4, hcx + 11, hcy + 4, wc); }
  }
  function tailFn(b, o, C, view, P, cx, ty, when) {
    const an = C.an, F = C.S, Lt = C.L, t = P.tail;
    if (an === 'cat') {
      if (when === 'behind' && view === 0) { b.cap(20, ty + 8, 24, ty + 5, 1.15, F); b.cap(24, ty + 5, 25 + t, ty - 1, 1.15, F, { grp: b.k }); }
      if (when === 'side') { b.cap(20 + P.lean, ty + 7, 24, ty + 5, 1.15, F); b.cap(24, ty + 5, 25 + t, ty - 1, 1.15, F, { grp: b.k }); b.px(25 + t, ty - 2, mix(F, INK, 0.25)); }
      if (when === 'front') { b.cap(16, ty + 8, 20, ty + 6, 1.15, F); b.cap(20, ty + 6, 21 + t, ty, 1.15, F, { grp: b.k }); }
    } else if (an === 'squirrel') {
      if (when === 'behind' && view === 0) { b.ell(23 + t * 0.5, ty + 3, 4.6, 7.2, F); b.ell(24 + t * 0.5, ty - 4, 3.8, 3.6, F, { grp: b.k }); b.cap(23, ty + 6, 24, ty - 3, 1.2, Lt, { line: 0, flat: 1 }); }
      if (when === 'side') { b.dim = 0; b.ell(23 + t * 0.5, ty + 3, 4.6, 7.4, F); b.ell(25 + t * 0.5, ty - 4, 3.8, 3.6, F, { grp: b.k }); b.cap(24, ty + 6, 25, ty - 3, 1.2, Lt, { line: 0, flat: 1 }); }
      if (when === 'front') { b.ell(16 + t * 0.4, ty + 2, 6, 7.5, F); b.ell(17 + t * 0.5, ty - 5.5, 4.6, 3.8, F, { grp: b.k }); b.cap(16, ty + 6, 16.5, ty - 3, 1.4, Lt, { line: 0, flat: 1 }); }
    } else if (an === 'rabbit' || an === 'bear' || an === 'deer' || an === 'capy') {
      const r = an === 'rabbit' ? 2.3 : 1.5, c = an === 'rabbit' ? 0xffffff : an === 'deer' ? Lt : F;
      if (when === 'front') b.ell(16, ty + 8, r, r * 0.9, c);
      if (when === 'side') b.ell(21 + P.lean, ty + 7.5, r * 0.85, r * 0.85, c);
    } else if (an === 'penguin' && when === 'front') b.tri(14, ty + 8, 18, ty + 8, 16, ty + 11, F);
  }

  /* —— 人类：头发 —— */
  function hairBack(b, o, C, view, P, cx, cy) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, back = view === 3, sw = P.hair;
    if (st === 1) { // 长发
      if (side) b.cap(cx + 4, cy - 1, cx + 4.6 + sw * 0.5, cy + 12, 4, Hr);
      else b.ell(cx, cy + 4, 9.6, 12.4, Hr, { clip: (x, y) => y >= cy - 2 });
    } else if (st === 3) b.ell(cx + (side ? 2 : 0), cy - 9, 3.6, 3.2, Hr); // 丸子
    else if (st === 4) { // 双马尾
      if (side) b.cap(cx + 4, cy - 3, cx + 6 + sw * 0.5, cy + 9, 2.3, Hr);
      else for (const s of [-1, 1]) b.cap(cx + s * 8.6, cy - 4, cx + s * (10.6 + sw * 0.4), cy + 8, 2.4, Hr);
    } else if (st === 5) { if (!side) b.ell(cx, cy + 0.5, 10.2, 8.6, Hr, { clip: (x, y) => y >= cy - 2 && y <= cy + 6 }); else b.ell(cx + 2, cy + 0.5, 8, 8.4, Hr, { clip: (x, y) => y <= cy + 6 }); }
    else if (st === 6) { // 马尾
      if (side) b.cap(cx + 8, cy - 4, cx + 11 + sw * 0.6, cy + 6, 2.3, Hr);
      else if (!back) b.cap(cx + 7.5, cy - 4, cx + 10 + sw * 0.4, cy + 5, 2, Hr);
    } else if (st === 7) { // 卷卷头：一圈小卷
      const pts = side ? [[1, -9], [6, -7], [9, -3], [9, 2], [7, 6]] : [[-8, -6], [-9, 0], [-8, 5], [8, -6], [9, 0], [8, 5], [-4, -9], [4, -9], [0, -10]];
      for (const [dx, dy] of pts) b.ell(cx + dx, cy + dy, 3, 3, Hr, { grp: b.k + 1 });
    }
  }
  function hairFront(b, o, C, view, P, cx, cy, R) {
    const Hr = C.Hr, st = o.style || 0, side = view === 1, back = view === 3, hi = mix(Hr, LIT, 0.45);
    const g0 = b.k + 1;
    if (back) {
      b.ell(cx, cy - 0.6, 9.5, 8.6, Hr, { clip: (x, y) => y <= cy + (st === 0 || st === 2 || st === 7 ? 4 : 6) });
      if (st === 1) b.box(Math.round(cx - 9), Math.round(cy + 3), 18, 9, Hr, { rr: 1, rb: 1, grp: g0 });
      if (st === 5) b.box(Math.round(cx - 9), Math.round(cy + 2), 18, 5, Hr, { rr: 0, grp: g0 });
      if (st === 6) { b.cap(cx, cy - 3, cx + 1 + P.hair * 0.5, cy + 10, 2.3, Hr); b.px(Math.round(cx - 1), Math.round(cy - 2), 0xe85a8a); b.px(Math.round(cx), Math.round(cy - 2), 0xe85a8a); }
      if (st === 4) for (const s of [-1, 1]) { b.cap(cx + s * 8.6, cy - 4, cx + s * 10.6, cy + 8, 2.4, Hr); b.px(Math.round(cx + s * 8.6 - 0.5), Math.round(cy - 4), 0xe85a8a); }
      if (st === 3) b.ell(cx, cy - 9, 3.6, 3.2, Hr);
      if (st === 2) spikes(b, cx, cy, Hr, 0);
      if (st === 7) for (const [dx, dy] of [[-8, -4], [-8, 2], [8, -4], [8, 2], [-4, 5], [4, 5], [0, 5]]) b.ell(cx + dx, cy + dy, 3, 3, Hr, { grp: g0 });
      for (let x = -3; x <= 2; x++) b.on(Math.round(cx + x), Math.round(cy - 6 + Math.abs(x) * 0.3), hi, g0);
      return;
    }
    let cap;
    if (side) {
      cap = b.ell(cx + 0.8, cy - 1.6, 9.2, 7.8, Hr, { clip: (x, y) => y <= cy - 3 || (x >= cx - 0.5 && y <= cy + (st === 0 || st === 2 ? 3 : 5)) });
      b.cap(cx - 6, cy - 5, cx - 7.8, cy - 1.5, 1.4, Hr, { grp: cap });
      b.cap(cx - 3, cy - 5, cx - 3.4, cy - 1.8, 1.3, Hr, { grp: cap });
      // 耳朵
      b.ell(cx + 1, cy + 1, 1.5, 2, C.S); b.px(Math.round(cx + 0.5), Math.round(cy + 1), mix(C.S, INK, 0.3));
      if (st === 5) b.box(Math.round(cx + 1), Math.round(cy - 1), 8, 7, Hr, { rr: 1, rb: 1, grp: cap });
      if (st === 6) { b.px(Math.round(cx + 7), Math.round(cy - 4), 0xe85a8a); b.px(Math.round(cx + 7), Math.round(cy - 3), 0xe85a8a); }
      if (st === 4) b.px(Math.round(cx + 4), Math.round(cy - 3), 0xe85a8a);
    } else {
      cap = b.ell(cx, cy - 2.4, 9.7, 7.2, Hr, { clip: (x, y) => y <= cy - 3 });
      const sideTo = st === 1 ? 8 : st === 5 ? 5 : st === 0 || st === 2 ? 1 : 3;
      for (const s of [-1, 1]) b.cap(cx + s * 8.2, cy - 5, cx + s * 8.4, cy + sideTo, 1.5, Hr, { grp: cap });
      // 刘海：几簇往下垂
      const bangs = st === 4 ? [[-5, -1], [-2, -0.5], [2.5, -0.5], [5.5, -1]] : st === 2 ? [[-5, -2], [-1, -1], [3, -1.5], [6, -2]] : [[-6, -1.5], [-3, -0.4], [0.5, -0.8], [4, -0.2], [6.5, -1.5]];
      for (const [dx, dy] of bangs) b.cap(cx + dx, cy - 5, cx + dx - 0.6, cy + dy, 1.35, Hr, { grp: cap });
      if (st === 4) for (const s of [-1, 1]) { b.px(Math.round(cx + s * 8.6 - 0.5), Math.round(cy - 4), 0xe85a8a); b.px(Math.round(cx + s * 8.6 - 0.5), Math.round(cy - 3), 0xe85a8a); }
      if (st === 6) { b.px(Math.round(cx + 8), Math.round(cy - 4), 0xe85a8a); }
    }
    if (st === 2) spikes(b, cx + (side ? 1 : 0), cy, Hr, side);
    if (st === 7) { const pts = side ? [[-6, -6], [-2, -8], [3, -8]] : [[-6, -6], [-2, -8], [2, -8], [6, -6]]; for (const [dx, dy] of pts) b.ell(cx + dx, cy + dy, 2.6, 2.4, Hr, { grp: cap }); }
    // 头发高光（一道弧）
    for (let x = -4; x <= 1; x++) b.on(Math.round(cx + x + (side ? 1 : 0)), Math.round(cy - 7 + Math.abs(x + 1.5) * 0.35), hi, cap);
    for (let x = -3; x <= 0; x++) b.on(Math.round(cx + x + (side ? 1 : 0)), Math.round(cy - 6 + Math.abs(x + 1.5) * 0.35), mix(Hr, LIT, 0.22), cap);
    R.hair = cap;
  }
  function spikes(b, cx, cy, Hr, side) {
    const xs = side ? [-5, -1, 3, 7] : [-7, -3, 1, 5, 8];
    for (const x of xs) b.tri(cx + x - 2.4, cy - 6, cx + x + 2.4, cy - 6, cx + x + (side ? 1.5 : x * 0.15), cy - 12 + Math.abs(x) * 0.25, Hr, { grp: b.k });
  }

  /* —— 衣服款式 —— */
  function outfit(b, o, C, view, P, tx, ty, tw, R) {
    const k = o.outfit || 0, side = view === 1, back = view === 3, CR = 0xfff8ea, T = C.T;
    const SC = (T >> 16) > 0xc8 && ((T >> 8) & 255) < 0xa0 ? 0xf0c840 : 0xe85a5a;
    if (!C.an && !back && k !== 4) { // 领口
      if (side) { b.on(tx + 1, ty, C.S, R.body); }
      else { b.on(15, ty, C.S, R.body); b.on(16, ty, C.S, R.body); b.on(15, ty + 1, mix(C.S, T, 0.4), R.body); b.on(16, ty + 1, mix(C.S, T, 0.4), R.body); b.on(14, ty, mix(T, LIT, 0.4), R.body); b.on(17, ty, mix(T, LIT, 0.4), R.body); }
    }
    if (k === 1) { // 背带裤
      const bib = side ? b.box(tx + 1, ty + 3, tw - 3, 4, C.Pn, { rr: 0 }) : b.box(tx + 2, ty + 3, tw - 4, 4, C.Pn, { rr: 0 });
      if (side) b.ln(tx + 2, ty, tx + 2, ty + 3, C.Pn);
      else { b.ln(tx + 2, ty, tx + 2, ty + 3, C.Pn); b.ln(tx + tw - 3, ty, tx + tw - 3, ty + 3, C.Pn); if (!back) { b.px(tx + 2, ty + 3, 0xf8d040); b.px(tx + tw - 3, ty + 3, 0xf8d040); b.on(15, ty + 5, mix(C.Pn, INK, 0.3), bib); b.on(16, ty + 5, mix(C.Pn, INK, 0.3), bib); } }
    } else if (k === 2) { // 条纹衫
      for (const y of [ty + 2, ty + 4]) for (let x = tx; x < tx + tw; x++) b.on(x, y, mix(CR, T, 0.15), R.body);
    } else if (k === 3) { // 连衣裙：裙摆盖住裤子，往下张开
      const top = ty + 5, bot = ty + 11;
      b.part({});
      for (let y = top; y <= bot; y++) { const sp = (y - top) * 0.5, x0 = Math.round(tx - sp), x1 = Math.round(tx + tw - 1 + sp); for (let x = x0; x <= x1; x++) b.put(x, y, tones(T)[y === bot ? 2 : x >= x1 - 1 ? 2 : x <= x0 + 1 && y < bot - 1 ? 0 : 1]); }
      for (let x = Math.round(tx - 3); x <= tx + tw + 2; x += 2) b.on(x, bot, CR, b.k);
      if (!side && !back) b.on(16, ty, CR, R.body);
    } else if (k === 4) { // 围巾
      const sc = b.box(side ? tx : tx + 1, ty - 1, side ? tw : tw - 2, 3, SC, { rr: 1 });
      if (!back) b.cap(side ? tx + tw - 2 : 18.5, ty + 2, side ? tx + tw - 1 : 19, ty + 6, 1.3, SC, { grp: sc });
      for (let x = tx; x < tx + tw; x += 3) b.on(x, ty, mix(SC, LIT, 0.4), sc);
    }
  }
  /* —— 帽子与饰品（玩家） —— */
  function hat(b, o, C, view, P, cx, cy, hcx, hcy, R) {
    const h = o.hat || 0, side = view === 1, back = view === 3;
    if (!h) return;
    if (h === 1) { // 草帽
      const A = 0xf0d880, Bd = 0xc84a40;
      const cr = b.ell(cx + (side ? 1 : 0), cy - 8, 6.6, 3.8, A);
      b.ell(cx + (side ? 0.5 : 0), cy - 5.2, side ? 11.5 : 12.6, 2.3, A);
      for (let x = -6; x <= 6; x++) b.on(Math.round(cx + x + (side ? 1 : 0)), Math.round(cy - 6), Bd, cr);
      for (let x = -11; x <= 11; x += 3) b.px(Math.round(cx + x), Math.round(cy - 5), mix(A, INK, 0.2));
    } else if (h === 2) { // 鸭舌帽
      const Cc = (C.T & 0xff) > 0x90 && (C.T >> 16) < 0x90 ? 0xe85a5a : 0x4a8fd8;
      const d = b.ell(cx + (side ? 0.6 : 0), cy - 4.2, 9.9, 6.6, Cc, { clip: (x, y) => y <= cy - 4 });
      b.on(hcx, Math.round(cy - 10), mix(Cc, INK, 0.3), d); b.px(hcx, Math.round(cy - 11), mix(Cc, LIT, 0.4));
      if (side) b.ell(cx - 9, cy - 4.2, 5, 1.5, mix(Cc, INK, 0.2), { clip: (x) => x <= cx - 6 });
      else if (!back) b.ell(cx, cy - 3.6, 7.4, 1.9, mix(Cc, INK, 0.18), { clip: (x, y) => y >= cy - 4 });
      else { b.px(hcx - 1, Math.round(cy - 4), 0xfff8ea); b.px(hcx, Math.round(cy - 4), 0xfff8ea); }
    } else if (h === 3) { // 蝴蝶结
      const Cc = 0xe85a8a, x0 = cx + (side ? 2 : 5), y0 = cy - 8.5;
      b.tri(x0, y0, x0 - 3.6, y0 - 3, x0 - 3.6, y0 + 2.6, Cc); b.tri(x0, y0, x0 + 3.6, y0 - 3, x0 + 3.6, y0 + 2.6, Cc, { grp: b.k }); b.ell(x0, y0, 1.3, 1.3, mix(Cc, INK, 0.15), {});
    } else if (h === 4) { // 花环
      const g = b.cap(cx - (side ? 7 : 8.5), cy - 5.6, cx + (side ? 6 : 8.5), cy - 5.6, 0.95, 0x58a848);
      const cs = [0xf090b0, 0xfff8ea, 0xf8d040, 0xf090b0, 0xfff8ea], xs = side ? [-6, -2, 2, 5.5] : [-7.5, -3.8, 0, 3.8, 7.5];
      xs.forEach((x, i) => { b.ell(cx + x, cy - 6.2 - (i % 2) * 0.6, 1.6, 1.5, cs[i], { grp: g }); b.px(Math.round(cx + x - 0.5), Math.round(cy - 6.6 - (i % 2) * 0.6), 0xf8c030); });
    } else if (h === 5) glasses(b, o, C, view, hcx, hcy);
    else if (h === 6) { // 头巾
      const Cc = 0xe85a5a;
      const bd = b.box(Math.round(cx - 9.5), Math.round(cy - 6), 20, 3, Cc, { rr: 0, clip: (x, y) => { const dx = (x + 0.5 - cx) / 10, dy = (y + 0.5 - cy + 1) / 9.2; return dx * dx + dy * dy <= 1; } });
      b.on(hcx - 4, Math.round(cy - 5), 0xfff8ea, bd); b.on(hcx + 2, Math.round(cy - 6), 0xfff8ea, bd); b.on(hcx + 6, Math.round(cy - 5), 0xfff8ea, bd);
      if (side) { b.cap(cx + 8, cy - 4, cx + 11, cy - 1, 1.1, Cc); }
      else if (back) { b.cap(hcx, cy - 3, hcx - 2, cy + 2, 1.1, Cc); b.cap(hcx + 1, cy - 3, hcx + 3, cy + 2, 1.1, Cc, { grp: b.k }); }
    }
  }
  function glasses(b, o, C, view, hcx, hcy) {
    const F = 0x3a2a36, G1 = 0xcfeeff, side = view === 1, back = view === 3;
    if (back) return;
    const E = side ? [[hcx - 7, hcy]] : [[hcx - 5, hcy], [hcx + 4, hcy]];
    for (const [ex, ey] of E) { for (let x = ex - 1; x <= ex + 2; x++) { b.px(x, ey - 1, F); b.px(x, ey + 3, F); } for (let y = ey; y <= ey + 2; y++) { b.px(ex - 1, y, F); b.px(ex + 2, y, F); } b.px(ex + 1, ey, G1); }
    if (!side) for (let x = hcx - 2; x <= hcx + 2; x++) b.px(x, hcy, F); else for (let x = hcx - 4; x <= hcx; x++) b.px(x, hcy, F);
  }
  /* —— 每位居民的招牌小物 —— */
  function acc(b, o, C, view, P, cx, ty, R, when, cy, hcx, hcy) {
    const id = o.id, side = view === 1, back = view === 3;
    if (!id && C.an === 'deer' && when === 'head') return glasses(b, o, C, view, hcx, hcy);
    if (!id) return;
    if (when === 'body') {
      if (id === 'amo') { const c0 = b.box(side ? 12 + P.lean : 11, ty, side ? 9 : 10, 1, 0xd84a4a, { rr: 0 }); if (!back) { b.ell(side ? 13 + P.lean : 16, ty + 1.8, 1.4, 1.4, 0xf8d040, { grp: c0 }); b.px(side ? 13 + P.lean : 16, ty + 2, 0x8a6a20); } }
      if (id === 'lizi') {
        if (!side) { const a = back ? [21, 10] : [11, 21]; b.ln(a[0], ty, a[1], ty + 6, 0x7a4a24); b.box(back ? 8 : 19, ty + 5, 5, 4, 0xb07a3a, { rr: 1 }); b.px(back ? 10 : 21, ty + 6, 0xf0c840); }
        else { b.ln(14 + P.lean, ty, 18 + P.lean, ty + 6, 0x7a4a24); b.box(15 + P.lean, ty + 5, 5, 4, 0xb07a3a, { rr: 1 }); b.px(16 + P.lean, ty + 6, 0xf0c840); }
      }
      if (id === 'xiaoxue') {
        const sc = b.box(side ? 12 + P.lean : 11, ty - 1, side ? 9 : 10, 3, 0xf07898, { rr: 1 });
        for (let x = 10; x < 23; x += 2) { b.on(x, ty - 1, 0xffffff, sc); b.on(x, ty, 0xffffff, sc); b.on(x, ty + 1, 0xffffff, sc); }
        const tl = side ? [19 + P.lean, ty + 1, 21 + P.lean, ty + 5] : back ? [13, ty + 1, 12.5, ty + 6] : [18.5, ty + 1, 19, ty + 6];
        b.cap(tl[0], tl[1], tl[2], tl[3], 1.25, 0xf07898, { grp: sc }); b.px(Math.round(tl[2] - 0.5), Math.round(tl[3] - 1), 0xffffff);
      }
      return;
    }
    if (id === 'tuanzi') { const x = side ? cx + 1.5 : cx + 4.5, y = cy - 6.5; b.ell(x, y, 1.9, 1.9, 0xff9ec4); b.px(Math.round(x - 0.5), Math.round(y - 0.5), 0xffe066); b.px(Math.round(x - 1.5), Math.round(y - 1.5), 0xffd0e4); }
    if (id === 'bobo') { const x = cx + (side ? 1 : 1.5); b.ell(x, cy - 8.4, 3.2, 1.5, 0x7ad06a); b.ln(Math.round(x - 3), Math.round(cy - 8), Math.round(x + 2), Math.round(cy - 9), 0x4a9a3a); }
    if (id === 'laoxiong') {
      const Cc = 0x3a5a9a, bd = b.box(Math.round(cx - 9.5), Math.round(cy - 5), 20, 2, Cc, { rr: 0, clip: (x, y) => { const dx = (x + 0.5 - cx) / 9.5, dy = (y + 0.5 - cy) / 8; return dx * dx + dy * dy <= 1; } });
      b.on(Math.round(cx - 3), Math.round(cy - 5), mix(Cc, LIT, 0.4), bd);
      if (side) b.cap(cx + 8.5, cy - 4, cx + 11.5, cy - 1, 1, Cc); else if (!back) b.cap(cx + 8.8, cy - 4, cx + 11, cy - 1.5, 1, Cc); else { b.cap(cx, cy - 4, cx - 2, cy + 1, 1, Cc); b.cap(cx + 1, cy - 4, cx + 3, cy + 1, 1, Cc, { grp: b.k }); }
    }
  }

  /* —— 帧缓存 —— */
  const flip = (c) => { const f = G.mk(c.width, c.height), g = f.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return f; };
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
    const f = makeRig(opts).fr(0, 'idle', 0, 'h'), c = G.mk(24, 27), g = c.getContext('2d');
    g.drawImage(f, 4, 1, 24, 27, 0, 0, 24, 27);
    return c.toDataURL();
  };
  G.rigPose = poseOf;
})();
