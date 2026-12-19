/* 莓果岛 — 像素美术：全部由代码生成，没有任何图片文件 */
(function () {
  const BI = window.BI, D = BI.D;
  const G = (BI.G = {});
  const OUT = '#3b2a26';
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  G.mk = mk;
  // 同一张图的纯白剪影（被砍中、被敲中时闪一下）
  const whites = new WeakMap();
  G.white = (s) => { let w = whites.get(s); if (!w) { w = mk(s.width, s.height); const g = w.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fffdf4'; g.fillRect(0, 0, s.width, s.height); w.hd = s.hd; whites.set(s, w); } return w; };

  /* 小画板 */
  class P {
    constructor(w, h) { this.w = w; this.h = h; this.c = mk(w, h); this.g = this.c.getContext('2d'); }
    r(x, y, w, h, col) { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); return this; }
    p(x, y, col) { return this.r(x, y, 1, 1, col); }
    el(cx, cy, rx, ry, col) {
      this.g.fillStyle = col;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.g.fillRect(x, y, 1, 1);
      }
      return this;
    }
    ln(x0, y0, x1, y1, col) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= n; i++) this.p(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col);
      return this;
    }
    clr(x, y, w, h) { this.g.clearRect(x, y, w, h); return this; }
    outline(col) {
      const { w, h, g } = this, im = g.getImageData(0, 0, w, h), d = im.data, src = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) src[i] = d[i * 4 + 3] > 40 ? 1 : 0;
      g.fillStyle = col || OUT;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        if ((x > 0 && src[y * w + x - 1]) || (x < w - 1 && src[y * w + x + 1]) || (y > 0 && src[(y - 1) * w + x]) || (y < h - 1 && src[(y + 1) * w + x])) g.fillRect(x, y, 1, 1);
      }
      return this;
    }
  }
  G.P = P;
  const shade = (hex, f) => {
    const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return '#' + ((1 << 24) | (c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).slice(1);
  };
  G.shade = shade;
  const flip = (c) => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; };

  /* ================= 地形 ================= */
  const PAL = [
    { g: ['#9bd884', '#84c672', '#b6e89c'], leaf: ['#3f8e5a', '#54ae66', '#8cd884'] }, // 春（柔光晨岛）
    { g: ['#86cc74', '#70b862', '#a2dc8a'], leaf: ['#347e50', '#46a05c', '#78c474'] }, // 夏
    { g: ['#dcc474', '#c8ac5c', '#ecd890'], leaf: ['#b8502a', '#e07a30', '#f0a848'] }, // 秋
    { g: ['#eef3f8', '#d8e2ec', '#ffffff'], leaf: ['#5a7a6a', '#7a9a8a', '#f4f8fc'] }, // 冬
  ];
  G.PAL = PAL;
  function speck(p, rnd, cols, n1, n2, ox, oy) {
    for (let i = 0; i < n1; i++) p.p(ox + Math.floor(rnd() * 16), oy + Math.floor(rnd() * 16), cols[1]);
    for (let i = 0; i < n2; i++) p.p(ox + Math.floor(rnd() * 16), oy + Math.floor(rnd() * 16), cols[2]);
  }
  G.tiles = {};
  G.buildTiles = function (season) {
    const T = {}, rnd = BI.W.rng(7 + season), pal = PAL[season];
    const tile = (name, cols, n1, n2, extra) => {
      T[name] = [];
      for (let v = 0; v < 4; v++) { const p = new P(16, 16).r(0, 0, 16, 16, cols[0]); speck(p, rnd, cols, n1, n2, 0, 0); extra && extra(p, v); T[name].push(p.c); }
    };
    tile('grass', pal.g, 0, 0);
    tile('sand', season === 3 ? ['#f0e6c4', '#dfd3ac', '#fffbe8'] : ['#f4e2ac', '#e6d092', '#fff2cc'], 1, 2);
    tile('path', ['#dfc088', '#cba86e', '#eed6a2'], 2, 2);
    tile('plaza', ['#dcd4c8', '#c8c0b2', '#e8e2d8'], 3, 3, (p) => { p.r(0, 0, 16, 1, '#bcb4a6').r(0, 8, 16, 1, '#bcb4a6').r(0, 0, 1, 8, '#bcb4a6').r(8, 8, 1, 8, '#bcb4a6'); });
    tile('soil', ['#8a5a38', '#7a4c2e', '#9c6a44'], 5, 4, (p) => { for (let y = 2; y < 16; y += 4) p.r(1, y, 14, 1, '#6e4428'); });
    tile('pave', ['#b8b0a4', '#a49c90', '#ccc6ba'], 2, 2, (p, v) => { // 玩家铺的石砖：错缝的小方石
      p.r(0, 0, 16, 16, '#9a9286');
      for (const [x, y, w, h] of [[1, 1, 6, 6], [8, 1, 7, 6], [1, 8, 4, 7], [6, 8, 6, 7], [13, 8, 2, 7]]) { const c = ['#c4bcb0', '#b8b0a4', '#ccc6ba'][(x + y + v) % 3]; p.r(x, y, w, h, c).r(x, y, w, 1, '#d8d2c6').r(x, y + h - 1, w, 1, '#a49c90'); }
    });
    tile('bridge', ['#c8914a', '#b07a38', '#dca860'], 0, 0, (p) => { for (let y = 3; y < 16; y += 4) p.r(0, y, 16, 1, '#8a5a28'); p.r(0, 0, 16, 1, '#7a4a20'); });
    G.tiles = T;
  };
  // 水面动画帧
  G.water = { sea: [], river: [], pond: [] };
  (function () {
    // 每种水 4 帧，每帧一张 64×64（4×4 格）的大图：几道弯弯的浪纹慢慢往右漂，格子之间是连着的
    const cols = { sea: ['#4a9cdc', '#a6dcf8', '#3c88cc', '#62aee6'], river: ['#58b2e6', '#b4e4fa', '#469ed6', '#70c0ec'], pond: ['#54b6cc', '#b0e8ee', '#44a2ba', '#6cc4d6'] };
    for (const k in cols) {
      const rnd = BI.W.rng(k.length * 31 + 7), waves = [];
      // 平涂的水面上只留几道长短不一的弧形浪纹：亮的在上，底下垫一小段暗的
      for (let i = 0; i < 13; i++) waves.push({ x: rnd() * 64, y: rnd() * 64, len: 4 + Math.floor(rnd() * 7), dk: rnd() < 0.55, ph: rnd() * 6.28 });
      for (let f = 0; f < 4; f++) {
        const c = mk(64, 64), g = c.getContext('2d');
        g.fillStyle = cols[k][0]; g.fillRect(0, 0, 64, 64);
        const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(((x % 64) + 64) % 64, ((y % 64) + 64) % 64, 1, 1); };
        for (const w of waves) {
          const x0 = Math.round(w.x + f * 1.5), y0 = Math.round(w.y + Math.sin(w.ph + f * 1.57) * 0.8), n = w.len - (f === 3 ? 1 : 0);
          for (let i = 0; i < n; i++) { const e = i === 0 || i === n - 1 ? 1 : 0; dot(x0 + i, y0 + e, cols[k][1]); if (w.dk && !e && i > 1 && i < n - 2) dot(x0 + i, y0 + 1, cols[k][2]); }
          if (w.len > 7) for (let i = 0; i < 3; i++) dot(x0 + n + 2 + i, y0 + 2, cols[k][3]);
        }
        G.water[k].push(c);
      }
    }
  })();
  // 室内地板 / 墙
  G.floorTile = {}; G.wallTile = {};
  (function () {
    const fl = {
      l0: (p) => { p.r(0, 0, 16, 16, '#d8a868'); for (let y = 0; y < 16; y += 4) p.r(0, y + 3, 16, 1, '#b88848'); p.r(5, 0, 1, 3, '#b88848').r(11, 4, 1, 3, '#b88848').r(3, 8, 1, 3, '#b88848').r(9, 12, 1, 3, '#b88848'); },
      l1: (p) => { p.r(0, 0, 16, 16, '#c8cc88'); for (let x = 0; x < 16; x += 2) p.r(x, 0, 1, 16, '#b4b872'); p.r(0, 0, 16, 1, '#6a7a48').r(0, 0, 1, 16, '#6a7a48'); },
      l2: (p) => { p.r(0, 0, 16, 16, '#f0f0f0').r(0, 0, 8, 8, '#a8c8e0').r(8, 8, 8, 8, '#a8c8e0'); },
      l3: (p) => { p.r(0, 0, 16, 16, '#a8a8b0').r(0, 7, 16, 1, '#888890').r(0, 15, 16, 1, '#888890').r(7, 0, 1, 7, '#888890').r(12, 8, 1, 7, '#888890').r(3, 8, 1, 7, '#888890'); },
      l4: (p) => { p.r(0, 0, 16, 16, '#f4b8c8'); for (let i = 0; i < 16; i += 4) p.p(i + 1, i + 1, '#e898b0').p((i + 9) % 16, i + 3, '#fcd8e0'); },
      l5: (p) => { p.r(0, 0, 16, 16, '#7ec850'); const r = BI.W.rng(5); speck(p, r, PAL[0].g, 9, 6, 0, 0); },
    };
    for (const k in fl) { const p = new P(16, 16); fl[k](p); G.floorTile[k] = p.c; }
    const wl = {
      w0: (p) => p.r(0, 0, 16, 32, '#f4ead4'),
      w1: (p) => { p.r(0, 0, 16, 32, '#e8f0f8'); for (let x = 1; x < 16; x += 4) p.r(x, 0, 2, 32, '#8ab4e0'); },
      w2: (p) => { p.r(0, 0, 16, 32, '#fce0e8'); for (let y = 2; y < 30; y += 6) p.r(3 + ((y / 6) % 2) * 6, y, 2, 2, '#f090b0').r((11 + ((y / 6) % 2) * 6) % 16, y + 3, 2, 2, '#f090b0'); },
      w3: (p) => { p.r(0, 0, 16, 32, '#c89858'); for (let x = 0; x < 16; x += 4) p.r(x, 0, 1, 32, '#a87838'); },
      w4: (p) => { p.r(0, 0, 16, 32, '#5a9a68'); for (let y = 3; y < 30; y += 8) p.r(4, y, 1, 3, '#88c090').r(3, y + 1, 3, 1, '#88c090').r(12, y + 4, 1, 3, '#88c090').r(11, y + 5, 3, 1, '#88c090'); },
      w5: (p) => { p.r(0, 0, 16, 32, '#28285a'); [[3, 4], [11, 9], [6, 16], [13, 22], [2, 25]].forEach(([x, y]) => p.p(x, y, '#fff8b0')); p.p(8, 6, '#8888c8').p(14, 15, '#8888c8'); },
    };
    for (const k in wl) { const p = new P(16, 32); wl[k](p); p.r(0, 28, 16, 4, '#8a6238').r(0, 28, 16, 1, '#a87c4c').r(0, 0, 16, 2, '#6a4a2a'); G.wallTile[k] = p.c; }
  })();

  /* ================= 树 ================= */
  const FRUITCOL = { apple: '#e83838', orange: '#f89828', peach: '#f8a0b0', pear: '#c8d848', cherry: '#d02050', coconut: '#7a5030' };
  G.FRUITCOL = FRUITCOL;
  G.trees = {};
  /* —— v3 画面重做：树 ——
     树冠是一团团叶球：每个像素找到盖住它的那颗球，按「左上打光」算明暗，再压成 5 级色阶
     （暗部往蓝紫偏、亮部往暖黄偏），所以轮廓是一朵一朵的，里面一簇一簇分得开。
     树干和树冠分开描边：树干用深棕，树冠用自己最深那一级再压暗，不再是一圈死黑。 */
  const hex2 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mixH = (a, b, k) => { const A = hex2(a), B = hex2(b); return rgb2hex(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k); };
  const ramp5 = (base) => [mixH(shade(base, 0.5), '#2a2e6a', 0.3), mixH(shade(base, 0.74), '#2a4a70', 0.16), base, mixH(shade(base, 1.14), '#fff4a8', 0.2), mixH(shade(base, 1.26), '#fffbd0', 0.45)];
  G.mixH = mixH; G.ramp5 = ramp5;
  const LOBES = {
    round: [[0, -8, 7], [-6, -5, 6.5], [6, -5, 6.5], [-9, 1, 5.5], [9, 1, 5.5], [0, -1, 9], [-5, 4, 6], [5, 4, 6], [0, 6, 6]],
    wide: [[-3, -7, 6], [4, -7, 6], [-9, -2, 6], [9, -2, 6], [0, -2, 8.5], [-10, 3, 4.5], [10, 3, 4.5], [-4, 4, 6], [4, 4, 6], [0, 6, 5.5]],
    tall: [[0, -11, 5.5], [-4, -7, 6], [4, -7, 6], [-7, -1, 6], [7, -1, 6], [0, -3, 8], [-5, 4, 6], [5, 4, 6], [0, 6, 6]],
    fluffy: [[0, -9, 6], [-6, -7, 5.5], [6, -7, 5.5], [-10, -1, 5], [10, -1, 5], [-3, -2, 7], [4, -2, 7], [-7, 4, 5.5], [7, 4, 5.5], [0, 5, 6.5], [-11, 4, 3.5], [11, 4, 3.5]],
  };
  const SHAPE = { apple: 'round', orange: 'wide', pear: 'tall', peach: 'fluffy', cherry: 'fluffy' };
  function leafball(p, lobes, R5, seed) {
    const L0 = -0.5, L1 = -0.72, L2 = 0.48;
    let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
    for (const [cx, cy, r] of lobes) { x0 = Math.min(x0, Math.floor(cx - r)); x1 = Math.max(x1, Math.ceil(cx + r)); y0 = Math.min(y0, Math.floor(cy - r)); y1 = Math.max(y1, Math.ceil(cy + r)); }
    const hgt = Math.max(1, y1 - y0), tone = new Map();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let bz = -1, lam = 0;
      for (let i = 0; i < lobes.length; i++) {
        const [cx, cy, r] = lobes[i], dx = x + 0.5 - cx, dy = y + 0.5 - cy, d2 = dx * dx + dy * dy; if (d2 > r * r) continue;
        const z0 = Math.sqrt(r * r - d2), z = z0 + i * 0.5;
        if (z > bz) { bz = z; lam = (dx * L0 + dy * L1 + z0 * L2) / r; }
      }
      if (bz < 0) continue;
      const v = lam * 0.8 + (0.5 - (y - y0) / hgt) * 0.62;
      const t = v > 0.72 ? 4 : v > 0.34 ? 3 : v > -0.06 ? 2 : v > -0.4 ? 1 : 0;
      tone.set(x + ',' + y, t); p.p(x, y, R5[t]);
    }
    // 叶子的小笔触：亮处点几片更亮的叶尖，暗处点几片更暗的叶缝
    const rnd = BI.W.rng(seed);
    for (let i = 0; i < Math.round(hgt * 1.6); i++) {
      const x = x0 + Math.floor(rnd() * (x1 - x0)), y = y0 + Math.floor(rnd() * hgt), t = tone.get(x + ',' + y), t2 = tone.get((x + 1) + ',' + y);
      if (t == null || t2 !== t) continue;
      if (t >= 2 && t < 4 && rnd() < 0.6) { p.p(x, y, R5[t + 1]); p.p(x + 1, y, R5[t + 1]); }
      else if (t >= 1 && t <= 2) { p.p(x, y, R5[t - 1]); if (tone.get(x + ',' + (y + 1)) === t) p.p(x + 1, y + 1, R5[t - 1]); }
    }
  }
  const TRK = ['#5e3830', '#8a5638', '#a8704a', '#c48e62'], TRKO = '#3d2530';
  function trunk(p, cx, top, base, w, roots) {
    for (let y = top; y <= base; y++) {
      const fl = roots ? (y >= base ? 2 : y >= base - 1 ? 1 : y >= base - 3 ? 0.5 : 0) : 0, hw = w / 2 + fl, xl = Math.round(cx - hw), xr = Math.round(cx + hw) - 1;
      for (let x = xl; x <= xr; x++) p.p(x, y, x === xl ? TRK[3] : x >= xr - (w > 3 ? 1 : 0) ? TRK[0] : x === xl + 1 && w > 4 ? TRK[2] : TRK[1]);
      if (y < top + 3) for (let x = xl; x <= xr; x++) p.p(x, y, x === xl ? TRK[1] : TRK[0]); // 树冠压下来的影子
    }
    if (w > 4) { p.p(Math.round(cx), top + 6, TRK[0]); p.p(Math.round(cx) - 1, top + 7, TRK[0]); p.p(Math.round(cx) + 1, base - 4, TRK[2]); }
  }
  const pile = (...ps) => { const o = new P(ps[0].w, ps[0].h); for (const q of ps) o.g.drawImage(q.c, 0, 0); return o.c; };
  function fruitDot(p, x, y, fc) { const fd = mixH(shade(fc, 0.5), '#3a1a3a', 0.3); p.el(x + 0.5, y + 0.5, 2.6, 2.6, fd).el(x + 0.5, y + 0.5, 1.7, 1.7, fc).p(x - 1, y - 1, mixH(fc, '#ffffff', 0.6)).p(x + 1, y + 1, shade(fc, 0.78)); }
  function drawTree(kind, season, stage, fruit, vr) {
    const p = new P(32, 48);
    let leaf = PAL[season].leaf[1];
    if (kind === 'cherry' && season === 0) leaf = '#f49ab4';
    if (kind === 'peach' && season === 0) leaf = '#f8b4c4';
    if (season === 2 && (kind === 'pear' || kind === 'orange')) leaf = '#e8b030';
    if (season === 2 && kind === 'apple') leaf = '#d8603a';
    if (season === 3 && kind !== 'pine' && kind !== 'coconut') leaf = '#c4d2e0';
    const tr = ['#7a4e2a', '#96663a', '#5e3a1e'];
    if (stage === -2) { // 长满青苔的老树桩：根须扎在地里，得挖出来
      p.ln(9, 46, 12, 43, TRK[0]).ln(23, 46, 20, 43, TRK[0]).ln(16, 46, 16, 44, TRK[1]).r(11, 39, 10, 7, TRK[1]).r(11, 39, 2, 7, TRK[3]).r(19, 40, 2, 6, TRK[0]).r(11, 38, 10, 2, '#e0bc8a').r(13, 38, 6, 1, '#f2d8a8').r(15, 39, 2, 1, '#b88e5e')
        .r(11, 38, 3, 2, '#7cc47a').r(18, 41, 3, 2, '#5ea65e').p(12, 37, '#a8e3a0').p(20, 40, '#a8e3a0').p(8, 46, TRK[0]).p(24, 46, TRK[0]);
      return p.outline(TRKO).c;
    }
    if (stage === -1) { // 树桩：能看见年轮
      p.r(12, 41, 8, 5, TRK[1]).r(12, 41, 1, 5, TRK[3]).r(18, 41, 2, 5, TRK[0]).r(12, 40, 8, 2, '#e0bc8a').r(14, 40, 4, 1, '#f2d8a8').p(15, 41, '#b88e5e').p(16, 41, '#b88e5e').r(10, 45, 2, 1, TRK[1]).r(20, 45, 2, 1, TRK[0]);
      return p.outline(TRKO).c;
    }
    if (stage === 0) { // 幼芽
      p.r(15, 42, 2, 4, '#5ea65e').el(13, 41, 2.5, 1.8, '#7cc47a').el(19, 40, 2.5, 1.8, '#a8e3a0').p(12, 40, '#d0f4c0');
      return p.outline('#2e4a3e').c;
    }
    if (kind === 'coconut') {
      const R5 = ramp5(season === 3 ? '#5a9a78' : '#58b060'), TK = ['#7a5434', '#a87e4c', '#c8a068', '#e0c088'];
      const sc = stage === 1 ? 0.45 : stage === 2 ? 0.72 : 1, H = Math.round(27 * sc), t = new P(32, 48), c = new P(32, 48);
      for (let y = 0; y < H; y++) { const x = 15 + Math.round(Math.sin(y / 9) * 2.4 * sc), w = sc < 0.6 ? 2 : y < 3 ? 4 : 3; t.r(x, 45 - y, w, 1, y % 4 === 0 ? TK[0] : TK[1]).p(x, 45 - y, y % 4 === 0 ? TK[1] : TK[3]).p(x + w - 1, 45 - y, TK[0]); }
      const tx = 16.5 + Math.sin(H / 9) * 2.4 * sc, ty = 46 - H;
      // 羽状的大叶子：一根弯下去的叶脉，下面挂一排长短不一的小叶；先画后面暗的，再画前面亮的
      const frond = (ang, len, droop, hi, mid, lo) => {
        len = Math.max(3, Math.round(len * sc));
        for (let i = 1; i <= len; i++) {
          const k = i / len, x = Math.round(tx + Math.cos(ang) * i), y = Math.round(ty + Math.sin(ang) * i * 0.6 + droop * k * k * len * 0.5);
          const h = Math.max(1, Math.round((3.4 * Math.sin(Math.PI * Math.min(1, k * 1.12)) + 0.7) * (sc < 0.6 ? 0.6 : 1)) - (i % 2));
          c.p(x, y - 1, hi); for (let j = 0; j < h; j++) c.p(x, y + j, j === h - 1 && h > 1 ? lo : mid);
        }
      };
      frond(Math.PI * 0.94, 12, 1.0, R5[2], R5[1], R5[0]); frond(0.19, 12, 1.0, R5[2], R5[1], R5[0]);
      frond(Math.PI * 1.2, 12, 0.75, R5[3], R5[2], R5[1]); frond(-0.63, 12, 0.75, R5[3], R5[2], R5[1]);
      frond(Math.PI * 1.42, 8, 0.5, R5[4], R5[3], R5[2]); frond(-1.32, 8, 0.5, R5[4], R5[3], R5[2]);
      c.el(tx, ty - 0.5, 2.6 * Math.max(0.6, sc), 2 * Math.max(0.6, sc), R5[3]);
      if (fruit && stage === 3) { fruitDot(c, Math.round(tx) - 2, Math.round(ty) + 3, '#8a5a34'); fruitDot(c, Math.round(tx) + 2, Math.round(ty) + 4, '#7a4c2c'); }
      return pile(t.outline(TRKO), c.outline(mixH(R5[0], '#141430', 0.4)));
    }
    if (kind === 'pine') {
      const R5 = ramp5(season === 3 ? '#4a8a70' : '#3f9264');
      const s = stage === 1 ? 0.45 : stage === 2 ? 0.72 : 1, base = 46, th = Math.round(7 * s);
      const t = new P(32, 48), c = new P(32, 48);
      trunk(t, 16, base - th, base, stage === 3 ? 4 : 2, stage === 3);
      const tiers = stage === 1 ? 2 : stage === 2 ? 3 : 4;
      for (let i = 0; i < tiers; i++) {
        const w = (14 - i * 2.9) * s, yb = base - th + 1 - Math.round(i * 8.2 * s), hh = Math.round(12 * s);
        for (let y = 0; y < hh; y++) {
          const ww = Math.max(1, Math.round(w * Math.pow((hh - y) / hh, 0.82)));
          for (let x = -ww; x < ww; x++) {
            if (y === 0 && ((x + ww) % 3 === 1) && Math.abs(x) < ww - 1) { c.p(16 + x, yb + 1, R5[0]); } // 下沿参差的针叶
            const k = x / ww, tone = y < 2 ? (k < -0.2 ? 1 : 0) : k < -0.45 ? 3 : k < 0.2 ? 2 : k < 0.62 ? 1 : 0;
            c.p(16 + x, yb - y, R5[tone]);
          }
          if (y > 2 && y % 3 === 0) { c.p(16 - Math.round(ww * 0.55), yb - y, R5[4]); c.p(16 - Math.round(ww * 0.2), yb - y + 1, R5[3]); c.p(16 + Math.round(ww * 0.4), yb - y, R5[0]); }
        }
        if (season === 3) for (let x = -Math.round(w * 0.55); x < Math.round(w * 0.3); x++) c.p(16 + x, yb - Math.round(hh * 0.55) - (x % 2 ? 0 : 1), '#ffffff');
      }
      return pile(t.outline(TRKO), c.outline(mixH(R5[0], '#141430', 0.4)));
    }
    const s = (stage === 1 ? 0.42 : stage === 2 ? 0.7 : 1) * (vr === 1 ? 0.92 : 1), R5 = ramp5(leaf), jr = BI.W.rng(vr * 97 + kind.length * 7 + 3), jit = (a) => (vr ? (jr() - 0.5) * a : 0);
    const t = new P(32, 48), c = new P(32, 48), cy = 46 - Math.round(25 * s);
    trunk(t, 16, cy + Math.round(2 * s), 46, stage === 3 ? 5 : stage === 2 ? 3 : 2, stage === 3);
    const lobes = LOBES[SHAPE[kind] || 'round'].map(([x, y, r]) => [16 + (x + jit(2.6)) * s, cy + (y + jit(2.6)) * s, Math.max(1.6, (r + jit(1.2)) * s)]);
    leafball(c, lobes, R5, kind.length * 13 + stage * 5 + season + vr * 31);
    if (fruit && stage === 3) { const fc = FRUITCOL[kind]; for (const [x, y] of [[-7, 1], [1, 5], [7, -5], [-1, -9]].slice(0, kind === 'cherry' ? 4 : 3)) fruitDot(c, 16 + x, cy + y, fc); }
    return pile(t.outline(TRKO), c.outline(mixH(R5[0], '#141430', 0.4)));
  }
  G.tree = function (kind, season, stage, fruit, vr) {
    vr = stage >= 2 && kind !== 'pine' && kind !== 'coconut' ? vr | 0 : 0;
    const key = kind + season + stage + (fruit ? 1 : 0) + '.' + vr;
    return G.trees[key] || (G.trees[key] = drawTree(kind, season, stage, fruit, vr));
  };

  /* ================= 角色 ================= */
  G.SKINS = ['#ffe0c4', '#f8cfa4', '#e8b088', '#c88858', '#8a5a3a'];
  G.HAIRS = ['#3a2a26', '#6a4428', '#c8803a', '#f0c850', '#e86848', '#f090b0', '#6888d8', '#58b888', '#d8d8e0', '#8858b8'];
  G.CLOTHES = ['#e85a5a', '#f09038', '#f0c840', '#68b858', '#48a8a0', '#4a8fd8', '#7868c8', '#d868b0', '#f4f0e8', '#4a4a58'];
  G.PANTS = ['#4a5a8a', '#6a4a38', '#3a3a44', '#588858', '#b8a888', '#a84a58'];
  const OY = 6; // 头顶留白给耳朵/发型
  // dir: 0下 1左 2右 3上; frame: 0站 1走A 2走B
  function drawChar(o, dir, fr) {
    const p = new P(16, 28), an = o.sp;
    const S = o.skin, T = o.shirt, Td = shade(T, 0.82), Pn = o.pants, Sh = an ? shade(o.skin, 0.7) : '#5a3a28', H = o.hair, Hd = shade(H || '#000', 0.8);
    const y0 = OY;
    if (dir === 0 || dir === 3) {
      const l = fr === 1 ? 1 : 0, r = fr === 2 ? 1 : 0;
      p.r(5, y0 + 16, 3, 3 - l, Pn).r(5, y0 + 19 - l, 3, 1, Sh).r(8, y0 + 16, 3, 3 - r, Pn).r(8, y0 + 19 - r, 3, 1, Sh);
      p.r(4, y0 + 10, 8, 6, T).r(4, y0 + 15, 8, 1, Td);
      if (an === 'penguin' && dir === 0) p.r(6, y0 + 10, 4, 6, '#ffffff');
      p.r(3, y0 + 10 + r, 1, 4, T).p(3, y0 + 14 + r, S).r(12, y0 + 10 + l, 1, 4, T).p(12, y0 + 14 + l, S);
      if (!an) outfit(p, o, dir, y0, Td);
      // 头
      p.r(3, y0, 10, 10, S).r(2, y0 + 2, 12, 6, S);
      if (!an) {
        if (dir === 0) {
          p.r(3, y0 - 1, 10, 4, H).r(2, y0 + 1, 12, 3, H).p(2, y0 + 4, H).p(13, y0 + 4, H).r(5, y0 + 3, 2, 1, H).r(10, y0 + 3, 1, 1, H);
          if (o.style === 1) p.r(2, y0 + 4, 1, 8, H).r(13, y0 + 4, 1, 8, H).p(3, y0 + 10, H).p(12, y0 + 10, H);
          if (o.style === 2) p.p(4, y0 - 2, H).p(7, y0 - 2, H).p(8, y0 - 3, H).p(11, y0 - 2, H).r(6, y0 - 2, 4, 1, H);
          if (o.style === 3) p.r(6, y0 - 4, 4, 3, H).r(7, y0 - 5, 2, 1, H).r(7, y0 - 1, 2, 1, Hd);
          if (o.style === 4) p.r(1, y0 + 2, 2, 5, H).r(13, y0 + 2, 2, 5, H).p(1, y0 + 7, Hd).p(14, y0 + 7, Hd);
          p.r(5, y0 + 5, 1, 2, OUT).r(10, y0 + 5, 1, 2, OUT).p(4, y0 + 7, '#f8a8a0').p(11, y0 + 7, '#f8a8a0').r(7, y0 + 8, 2, 1, '#c06858');
        } else {
          p.r(3, y0 - 1, 10, 10, H).r(2, y0 + 1, 12, 7, H).r(4, y0 + 8, 8, 1, Hd);
          if (o.style === 1) p.r(2, y0 + 4, 12, 8, H).r(3, y0 + 12, 10, 1, Hd);
          if (o.style === 2) p.p(4, y0 - 2, H).p(7, y0 - 2, H).p(8, y0 - 3, H).p(11, y0 - 2, H).r(6, y0 - 2, 4, 1, H);
          if (o.style === 3) p.r(6, y0 - 4, 4, 3, H).r(7, y0 - 5, 2, 1, H);
          if (o.style === 4) p.r(1, y0 + 2, 2, 5, H).r(13, y0 + 2, 2, 5, H);
        }
      } else animalHead(p, o, dir, y0);
    } else {
      // 侧面（朝左），右侧用翻转
      const a = fr === 1 ? 1 : fr === 2 ? -1 : 0;
      if (fr === 0) p.r(6, y0 + 16, 4, 3, Pn).r(5, y0 + 19, 5, 1, Sh);
      else { p.r(5 - a, y0 + 16, 3, 3, Pn).r(4 - a, y0 + 19, 4, 1, Sh).r(8 + a, y0 + 16, 3, 3, shade(Pn, 0.85)).r(7 + a, y0 + 19, 4, 1, Sh); }
      p.r(5, y0 + 10, 6, 6, T).r(5, y0 + 15, 6, 1, Td);
      if (!an) outfit(p, o, 1, y0, Td);
      if (an === 'penguin') p.r(5, y0 + 10, 2, 6, '#ffffff');
      p.r(7 - a, y0 + 11, 2, 4, Td).r(7 - a, y0 + 15, 2, 1, S);
      p.r(3, y0, 10, 10, S).r(2, y0 + 2, 12, 6, S);
      if (!an) {
        p.r(3, y0 - 1, 10, 4, H).r(7, y0 + 1, 7, 8, H).r(2, y0 + 1, 3, 2, H).p(6, y0 + 3, H);
        if (o.style === 1) p.r(9, y0 + 8, 5, 5, H);
        if (o.style === 2) p.p(4, y0 - 2, H).p(7, y0 - 2, H).p(9, y0 - 3, H).p(11, y0 - 2, H).r(6, y0 - 2, 5, 1, H);
        if (o.style === 3) p.r(8, y0 - 4, 4, 3, H).r(9, y0 - 5, 2, 1, H);
        if (o.style === 4) p.r(12, y0 + 3, 3, 5, H).p(13, y0 + 8, Hd);
        p.r(4, y0 + 5, 1, 2, OUT).p(5, y0 + 7, '#f8a8a0').p(3, y0 + 8, '#c06858');
      } else animalHead(p, o, 1, y0);
    }
    const d1 = dir === 2 ? 1 : dir;
    if (!an) extras(p, o, d1, y0, H, Hd);
    if (fr === 3) blink(p, o, d1, y0);
    p.outline();
    return dir === 2 ? flip(p.c) : p.c;
  }
  // —— 造型扩展：服装款式（o.outfit）、更多发型（o.style 5–7）、帽子和饰品（o.hat）——
  G.STYLES = ['短发', '长发', '刺猬头', '丸子头', '双马尾', '波波头', '马尾', '卷卷头'];
  G.HATS = ['不戴', '草帽', '鸭舌帽', '蝴蝶结', '花环', '眼镜', '头巾'];
  G.OUTFITS = ['T 恤', '背带裤', '条纹衫', '连衣裙', '围巾'];
  function outfit(p, o, dir, y0, Td) {
    const T = o.shirt, Pn = o.pants, CR = '#fff8ea', k = o.outfit || 0;
    const SC = /^#e8|^#f09|^#d86/.test(T) ? '#f0c840' : '#e85a5a';
    if (dir === 1) {
      if (k === 1) p.r(5, y0 + 12, 6, 4, Pn).r(6, y0 + 10, 1, 2, Pn).p(6, y0 + 12, '#f8d040');
      else if (k === 2) p.r(5, y0 + 11, 6, 1, CR).r(5, y0 + 13, 6, 1, CR);
      else if (k === 3) p.r(4, y0 + 15, 8, 3, T).r(4, y0 + 17, 8, 1, Td).p(5, y0 + 10, CR);
      else if (k === 4) p.r(5, y0 + 10, 6, 2, SC).r(10, y0 + 12, 2, 3, SC).p(10, y0 + 15, shade(SC, 0.8));
      return;
    }
    if (k === 1) { p.r(5, y0 + 12, 6, 4, Pn).r(5, y0 + 10, 1, 2, Pn).r(10, y0 + 10, 1, 2, Pn); if (dir === 0) p.p(5, y0 + 12, '#f8d040').p(10, y0 + 12, '#f8d040'); else p.r(6, y0 + 11, 4, 1, Pn); }
    else if (k === 2) p.r(4, y0 + 11, 8, 1, CR).r(4, y0 + 13, 8, 1, CR);
    else if (k === 3) { p.r(3, y0 + 15, 10, 3, T).r(3, y0 + 17, 10, 1, Td); if (dir === 0) p.r(7, y0 + 10, 2, 1, CR); }
    else if (k === 4) { p.r(4, y0 + 10, 8, 2, SC); if (dir === 0) p.r(9, y0 + 12, 2, 3, SC).p(9, y0 + 15, shade(SC, 0.8)); else p.r(6, y0 + 12, 2, 3, SC); }
  }
  function extras(p, o, dir, y0, H, Hd) {
    const st = o.style, hat = o.hat || 0;
    if (st === 5) { if (dir === 0) p.r(2, y0 + 4, 2, 5, H).r(12, y0 + 4, 2, 5, H); else if (dir === 3) p.r(2, y0 + 4, 12, 6, H).r(3, y0 + 10, 10, 1, Hd); else p.r(8, y0 + 8, 6, 3, H).r(9, y0 + 11, 4, 1, Hd); }
    else if (st === 6) { if (dir === 0) p.r(13, y0 + 1, 2, 4, H).p(14, y0 + 5, Hd); else if (dir === 3) p.r(7, y0 + 2, 2, 1, '#e85a8a').r(6, y0 + 3, 4, 8, Hd).r(7, y0 + 11, 2, 2, Hd); else p.r(13, y0 + 2, 2, 2, H).p(13, y0 + 2, '#e85a8a').r(14, y0 + 4, 2, 6, H).p(14, y0 + 10, Hd); }
    else if (st === 7) { if (dir === 1) p.r(3, y0 - 2, 11, 2, H).p(5, y0 - 3, H).p(8, y0 - 3, H).p(11, y0 - 3, H).r(13, y0 + 1, 2, 7, H).p(13, y0 + 8, Hd); else { p.r(2, y0 - 2, 12, 2, H).p(4, y0 - 3, H).p(7, y0 - 3, H).p(10, y0 - 3, H).r(1, y0, 2, 6, H).r(13, y0, 2, 6, H); if (dir === 3) p.r(2, y0 + 6, 12, 4, H); } }
    if (!hat) return;
    if (hat === 1) { const A = '#f0d880', B = '#d8b858'; p.r(3, y0 - 3, 10, 4, A).r(4, y0 - 4, 8, 1, A).r(3, y0, 10, 1, '#c84a40').r(0, y0 + 1, 16, 2, B).r(1, y0 + 1, 14, 1, A); }
    else if (hat === 2) { const C = /^#4a8|^#786|^#48a/.test(o.shirt) ? '#e85a5a' : '#4a8fd8', Cd = shade(C, 0.78); p.r(3, y0 - 2, 10, 4, C).r(4, y0 - 3, 8, 1, C).p(8, y0 - 4, Cd); if (dir === 0) p.r(3, y0 + 2, 10, 1, Cd).r(4, y0 + 3, 8, 1, Cd); else if (dir === 1) p.r(0, y0 + 1, 4, 2, Cd); else p.r(6, y0 + 1, 4, 1, Cd); }
    else if (hat === 3) { const C = '#e85a8a', Cd = '#c03a68'; if (dir === 1) p.r(9, y0 - 3, 2, 3, C).r(12, y0 - 3, 2, 3, C).p(11, y0 - 2, Cd); else p.r(8, y0 - 3, 2, 3, C).r(11, y0 - 3, 2, 3, C).p(10, y0 - 2, Cd); }
    else if (hat === 4) { const xs = dir === 1 ? [3, 5, 7, 9, 11, 13] : [3, 5, 7, 9, 11, 12], cs = ['#f090b0', '#fff8ea', '#f8d040', '#f090b0', '#fff8ea', '#78c858']; p.r(3, y0, 10, 1, '#58a848'); xs.forEach((x, i) => p.p(x, y0 - (i % 2), cs[i]).p(x, y0, cs[i])); }
    else if (hat === 5) { const G1 = '#bfe6ff', F = '#3a2a26'; if (dir === 0) p.r(4, y0 + 4, 3, 1, F).r(9, y0 + 4, 3, 1, F).p(4, y0 + 5, G1).p(6, y0 + 5, G1).p(9, y0 + 5, G1).p(11, y0 + 5, G1).p(4, y0 + 6, G1).p(6, y0 + 6, G1).p(9, y0 + 6, G1).p(11, y0 + 6, G1).r(7, y0 + 5, 2, 1, F); else if (dir === 1) p.r(3, y0 + 4, 3, 1, F).p(3, y0 + 5, G1).p(5, y0 + 5, G1).p(3, y0 + 6, G1).p(5, y0 + 6, G1).r(6, y0 + 5, 3, 1, F); }
    else if (hat === 6) { const C = '#e85a5a', Cd = '#b83c3c'; p.r(3, y0, 10, 2, C).p(5, y0, '#fff8ea').p(9, y0 + 1, '#fff8ea'); if (dir === 1) p.r(13, y0 + 1, 2, 2, C).p(14, y0 + 3, Cd); else if (dir === 3) p.r(7, y0 + 2, 2, 3, C).p(7, y0 + 5, Cd); }
  }
  // 眨眼帧：把眼睛的上半截盖掉
  function blink(p, o, dir, y0) {
    const sp = o.sp, F = o.skin, L = o.light;
    if (dir === 3) return;
    if (!sp) { if (dir === 0) p.p(5, y0 + 5, F).p(10, y0 + 5, F); else p.p(4, y0 + 5, F); return; }
    if (sp === 'frog') { if (dir === 0) p.r(3, y0 - 1, 2, 2, F).r(11, y0 - 1, 2, 2, F).r(3, y0, 2, 1, OUT).r(11, y0, 2, 1, OUT); else p.r(4, y0 - 1, 2, 2, F).r(4, y0, 2, 1, OUT); return; }
    if (sp === 'penguin') { if (dir === 0) p.p(5, y0 + 4, L).p(10, y0 + 4, L); else p.p(4, y0 + 4, L); return; }
    if (dir === 0) p.p(5, y0 + 3, F).p(10, y0 + 3, F); else p.p(4, y0 + 3, F);
  }
  function animalHead(p, o, dir, y0) {
    const F = o.skin, L = o.light, sp = o.sp, pink = '#f8a8b8';
    // 耳朵 / 头部特征
    if (sp === 'rabbit') {
      if (dir === 1) p.r(8, y0 - 6, 2, 7, F).p(8, y0 - 3, pink).p(8, y0 - 4, pink);
      else { p.r(4, y0 - 6, 2, 7, F).r(10, y0 - 6, 2, 7, F); if (dir === 0) p.r(4, y0 - 4, 1, 3, pink).r(11, y0 - 4, 1, 3, pink); }
    } else if (sp === 'cat') {
      if (dir === 1) p.r(8, y0 - 2, 3, 2, F).p(9, y0 - 3, F);
      else { p.r(3, y0 - 2, 3, 2, F).p(3, y0 - 3, F).r(10, y0 - 2, 3, 2, F).p(12, y0 - 3, F); if (dir === 0) p.p(4, y0 - 1, pink).p(11, y0 - 1, pink); }
    } else if (sp === 'bear' || sp === 'capy') {
      if (dir === 1) p.r(8, y0 - 1, 3, 2, F);
      else { p.r(2, y0 - 1, 3, 3, F).r(11, y0 - 1, 3, 3, F); if (dir === 0) p.p(3, y0, L).p(12, y0, L); }
    } else if (sp === 'squirrel') {
      if (dir === 1) { p.r(8, y0 - 2, 2, 2, F); p.el(13, y0 + 13, 3, 5, F).el(14, y0 + 10, 2, 3, L); }
      else { p.r(3, y0 - 2, 2, 2, F).r(11, y0 - 2, 2, 2, F); if (dir === 3) p.el(8, y0 + 12, 4, 6, F).el(8, y0 + 10, 2.5, 3.5, L); }
    } else if (sp === 'frog') {
      if (dir === 1) p.r(3, y0 - 2, 4, 3, F).r(4, y0 - 1, 2, 2, '#ffffff').p(4, y0, OUT);
      else { p.r(2, y0 - 2, 4, 3, F).r(10, y0 - 2, 4, 3, F); if (dir === 0) p.r(3, y0 - 1, 2, 2, '#ffffff').p(4, y0, OUT).r(11, y0 - 1, 2, 2, '#ffffff').p(11, y0, OUT); }
    } else if (sp === 'deer') {
      const A = '#e8d8b0';
      if (dir === 1) p.r(8, y0 - 4, 1, 4, A).p(7, y0 - 3, A).p(9, y0 - 5, A).r(10, y0, 3, 1, F);
      else p.r(4, y0 - 4, 1, 4, A).p(3, y0 - 3, A).p(5, y0 - 5, A).r(11, y0 - 4, 1, 4, A).p(12, y0 - 3, A).p(10, y0 - 5, A).r(0, y0 + 2, 2, 2, F).r(14, y0 + 2, 2, 2, F);
    }
    // 脸
    if (dir === 0) {
      if (sp === 'penguin') { p.r(4, y0 + 3, 8, 6, L).r(3, y0 + 5, 10, 3, L).r(5, y0 + 4, 1, 2, OUT).r(10, y0 + 4, 1, 2, OUT).r(7, y0 + 6, 2, 2, '#f0a030').p(4, y0 + 7, pink).p(11, y0 + 7, pink); return; }
      if (sp === 'frog') { p.r(4, y0 + 6, 8, 3, L).r(5, y0 + 7, 6, 1, '#3a6a30').p(3, y0 + 6, pink).p(12, y0 + 6, pink); return; }
      p.r(5, y0 + 5, 6, 4, L);
      if (sp === 'capy') p.r(4, y0 + 4, 8, 5, L);
      p.r(5, y0 + 3, 1, 2, OUT).r(10, y0 + 3, 1, 2, OUT).r(7, y0 + 5, 2, 1, sp === 'rabbit' ? pink : OUT).p(7, y0 + 7, OUT).p(8, y0 + 7, OUT).p(3, y0 + 6, pink).p(12, y0 + 6, pink);
      if (sp === 'cat') p.p(2, y0 + 5, L).p(13, y0 + 5, L);
    } else if (dir === 1) {
      if (sp === 'penguin') { p.r(2, y0 + 3, 5, 6, L).r(4, y0 + 4, 1, 2, OUT).r(0, y0 + 6, 3, 2, '#f0a030'); return; }
      if (sp === 'frog') { p.r(2, y0 + 6, 6, 3, L).r(2, y0 + 7, 4, 1, '#3a6a30'); return; }
      p.r(1, y0 + 5, 5, 4, L).r(4, y0 + 3, 1, 2, OUT).p(1, y0 + 5, sp === 'rabbit' ? pink : OUT).p(5, y0 + 7, pink);
      if (sp === 'capy') p.r(0, y0 + 4, 3, 5, L).p(0, y0 + 5, OUT);
    } else if (sp === 'rabbit') p.el(8, y0 + 17, 2, 2, '#ffffff');
    else if (sp === 'cat') p.r(11, y0 + 13, 1, 4, o.skin).r(12, y0 + 11, 1, 3, o.skin);
  }
  G.charFrames = function (o) {
    const f = [];
    for (let d = 0; d < 4; d++) { f[d] = []; for (let k = 0; k < 4; k++) f[d][k] = drawChar(o, d, k); } // 第 4 帧是眨眼
    return f;
  };
  // 主角不是人类：三选一（芽芽 / 铁蛋 / 狐灵），look[7] 是哪一只，look[0] 是毛色
  G.HEROES = [
    { sp: 'sprout', n: '芽芽', d: '种田快 · 藤鞭', furs: ['#fff3e0', '#e6f6d6', '#ffe2ea', '#e2eeff', '#fff0b4'], light: '#ffffff' },
    { sp: 'bot', n: '嘀嘀', d: '建造快 · 远攻', furs: ['#c8cede', '#ecdcbc', '#b6dcec', '#f2c8cc', '#cfe8c0'], light: '#f4f6fa' },
    { sp: 'fox', n: '狐灵', d: '单挑强 · 闪避', furs: ['#f39a4e', '#f2dcb4', '#dc6c4c', '#cac2dc', '#faf2ea'], light: '#fff6ea' },
  ];
  G.lookToOpts = (l) => { const hh = G.HEROES[l[7] || 0] || G.HEROES[0]; return { sp: hh.sp, skin: hh.furs[(l[0] || 0) % hh.furs.length], light: hh.light, shirt: G.CLOTHES[l[3]] || G.CLOTHES[0], pants: G.PANTS[l[4]] || G.PANTS[0], hat: 0, outfit: 0 }; };
  G.npcOpts = (n) => ({ sp: n.sp, skin: n.fur, light: n.light, shirt: n.shirt, pants: n.sp === 'penguin' ? n.fur : shade(n.fur, 0.9) });

  /* ================= 物品图标 ================= */
  const W1 = '#c8914a', W2 = '#a06a30', W3 = '#e0b070', MT = '#b8c0c8', MT2 = '#889098';
  const IC = {};
  G.IC = IC; // 别的模块（天外来客）也能往里加图标
  // 工具
  IC.axe = (p) => { p.ln(4, 13, 11, 4, W2).ln(5, 13, 12, 4, W1); p.r(9, 2, 4, 3, MT).r(8, 3, 2, 4, MT).r(12, 3, 1, 3, '#e8eef2').p(8, 7, MT2); };
  IC.shovel = (p) => { p.ln(11, 3, 6, 9, W1).ln(12, 3, 7, 9, W2).r(11, 1, 3, 2, W2); p.r(3, 9, 4, 4, MT).r(2, 11, 4, 3, MT).p(3, 13, MT2).r(4, 10, 1, 3, '#e8eef2'); };
  IC.rod = (p) => { p.ln(2, 13, 13, 2, W1).ln(2, 14, 6, 10, W2); p.ln(13, 2, 13, 9, '#d8e0e8').r(12, 10, 3, 2, '#e83838').r(12, 9, 3, 1, '#ffffff'); p.r(5, 9, 2, 2, MT2); };
  IC.net = (p) => { p.ln(3, 13, 9, 7, W1).ln(4, 13, 10, 7, W2); p.el(10.5, 5, 4, 4, '#f4f4f4').el(10.5, 5, 2.6, 2.6, '#c8dce8'); p.p(9, 4, '#f4f4f4').p(11, 6, '#f4f4f4').p(11, 4, '#f4f4f4').p(9, 6, '#f4f4f4'); };
  IC.can = (p) => { p.r(4, 7, 7, 6, '#58a8d8').r(4, 7, 7, 1, '#88c8e8').r(4, 12, 7, 1, '#3888b8'); p.ln(11, 9, 14, 6, '#58a8d8').r(13, 5, 2, 2, '#3888b8'); p.r(2, 8, 2, 1, '#3888b8').r(2, 8, 1, 4, '#3888b8').r(2, 11, 2, 1, '#3888b8').r(6, 5, 3, 2, '#3888b8'); };
  // 材料
  /* 开荒：树枝、石斧、各种「包」 */
  IC.branch = (p) => { p.ln(2, 13, 13, 3, W2).ln(3, 13, 14, 3, W1).ln(7, 9, 4, 4, W2).ln(10, 6, 13, 8, W2).p(3, 4, '#68b058').p(4, 3, '#58a848').p(14, 8, '#68b058'); };
  // 开荒：树根、碎石
  IC.root = (p) => { const R0 = '#8a5a32', R1 = '#b07a44', R2 = '#d8a868'; p.el(8, 6, 4.5, 3.2, R1).el(8, 5.2, 3.2, 1.8, R2).r(6, 5, 4, 1, '#a06a38').ln(5, 8, 2, 13, R0).ln(6, 8, 4, 14, R1).ln(8, 9, 8, 14, R0).ln(10, 8, 12, 13, R1).ln(11, 8, 14, 11, R0).p(1, 13, R0).p(14, 12, R1).p(7, 4, '#f0c890'); };
  IC.rubble = (p) => { p.el(5, 11, 3.2, 2.6, '#8a9098').el(11, 11.5, 3.4, 2.4, '#9aa0a8').el(8, 7.5, 3, 2.4, '#b0b6be').p(4, 10, '#d0d4da').p(7, 6, '#e0e4e8').p(10, 10, '#c8ccd2').r(3, 13, 11, 1, '#6a7078'); };
  IC.axe0 = (p) => { p.ln(4, 14, 10, 4, W2).ln(5, 14, 11, 4, W1); p.el(10.5, 4.5, 3.2, 2.6, '#9aa0a8').el(10, 4, 2, 1.4, '#c0c4cc').r(8, 6, 4, 1, '#d8c890').r(8, 7, 3, 1, '#b8a870').p(13, 3, '#80848c'); };
  IC.k_tent = (p) => { p.el(8, 10, 6, 3.6, '#e0584a').el(8, 9, 5, 2.4, '#f08070').r(3, 9, 10, 1, '#f4ead0').r(2, 12, 2, 3, W2).r(12, 12, 2, 3, W2).r(6, 3, 1, 6, W2).r(9, 3, 1, 6, W2).r(5, 2, 6, 1, W1); };
  IC.k_fire = (p) => { p.el(8, 12, 6.5, 2.5, '#9aa0a8').el(8, 11.5, 5, 1.6, '#5a4a40').ln(3, 12, 12, 6, W2).ln(12, 12, 4, 5, W1).ln(8, 13, 8, 4, W2).r(6, 4, 2, 2, '#f8b838').p(10, 3, '#f07828'); };
  IC.k_wbench = (p) => { p.r(1, 7, 14, 3, W1).r(1, 7, 14, 1, W3).r(2, 10, 2, 5, W2).r(12, 10, 2, 5, W2).r(3, 3, 5, 3, '#9aa0a8').r(4, 2, 3, 1, '#c0c4cc').ln(9, 6, 13, 2, W2); };
  IC.k_board = (p) => { p.r(3, 8, 2, 7, W2).r(11, 8, 2, 7, W2).r(1, 2, 14, 8, W1).r(2, 3, 12, 6, '#e8dcc0').r(1, 1, 14, 2, '#c85a4a').r(4, 4, 4, 3, '#ffffff').r(9, 5, 3, 2, '#fff0a0'); };
  IC.ui_boat = (p) => { p.r(2, 9, 12, 3, W1).r(3, 12, 10, 2, W2).r(1, 8, 14, 1, W3).r(7, 2, 1, 7, W2).r(8, 3, 5, 5, '#fdf6e6').r(8, 3, 5, 1, '#e85a4a').r(0, 14, 16, 2, '#58a8e0'); };
  IC.wood = (p) => { p.r(2, 6, 11, 6, W1).r(2, 6, 11, 1, W3).r(2, 11, 11, 1, W2).el(13, 9, 2, 3, '#f0d098').p(13, 9, W2).r(5, 8, 3, 1, W2).r(8, 10, 2, 1, W2); };
  IC.stone = (p) => { p.el(8, 9, 6, 4.5, '#a0a4ac').el(7, 8, 4, 2.5, '#c0c4cc').r(9, 11, 3, 1, '#80848c'); };
  IC.pave = (p) => { p.r(1, 4, 14, 10, '#8a8478').r(2, 5, 6, 4, '#ccc6ba').r(9, 5, 5, 4, '#b8b0a4').r(2, 10, 4, 3, '#b8b0a4').r(7, 10, 7, 3, '#ccc6ba').r(2, 5, 6, 1, '#e0dace').r(7, 10, 7, 1, '#e0dace'); }; // 铺路砖：两层错缝的方石
  IC.iron = (p) => { IC.stone(p); p.r(5, 8, 2, 2, '#d88848').r(9, 6, 2, 2, '#e8a060').r(10, 10, 2, 1, '#d88848'); };
  IC.gold = (p) => { p.el(8, 9, 6, 4.5, '#f0c030').el(7, 8, 4, 2.5, '#fce878').r(9, 11, 3, 1, '#c89818').p(5, 6, '#ffffff').p(11, 5, '#ffffff'); };
  IC.clay = (p) => { p.el(8, 10, 6, 4, '#c87848').el(7, 9, 4, 2, '#e09868').r(9, 12, 3, 1, '#a85c30'); };
  IC.weed = (p) => { // 一丛宽叶野草：五片弯弯的叶子，左亮右暗
    const D = '#2f7a52', M = '#4aa860', L = '#7ccc74', H = '#b4e89a';
    p.ln(8, 14, 12, 9, D).ln(12, 9, 13, 6, D).ln(9, 14, 13, 10, D).ln(13, 10, 14, 8, D)
      .ln(7, 14, 3, 9, M).ln(3, 9, 2, 6, M).ln(6, 14, 2, 10, L).p(2, 9, L).p(1, 7, M)
      .ln(8, 14, 8, 4, M).ln(7, 13, 7, 5, L).ln(9, 13, 9, 6, D).p(7, 6, H).p(7, 7, H).p(8, 3, L)
      .ln(7, 14, 5, 11, L).p(4, 10, H).ln(9, 14, 11, 11, M).p(11, 10, L).p(3, 8, H).p(12, 8, M)
      .r(6, 14, 5, 1, D);
  };
  IC.mush = (p) => { p.r(7, 9, 3, 5, '#f4ead4').el(8.5, 7, 5, 3.5, '#d84838').p(6, 6, '#ffffff').p(10, 5, '#ffffff').p(11, 8, '#ffffff').r(7, 13, 3, 1, '#d8c8a8'); };
  IC.coinbag = (p) => { p.el(8, 10, 5, 4.5, '#c8a060').r(6, 4, 4, 2, '#c8a060').r(6, 6, 4, 1, '#8a5a28').r(7, 9, 2, 3, '#f0c030').p(6, 10, '#f0c030').p(9, 10, '#f0c030'); };
  // 水果
  const fruit = (c, o) => (p) => { p.el(8, 9, 4.5, 4.5, c).el(6.5, 7.5, 1.5, 1.5, shade(c, 1.25)).r(8, 3, 1, 2, '#6a4428').el(10.5, 4, 1.5, 1, '#58a848'); o && o(p); };
  IC.apple = fruit('#e83838'); IC.orange = fruit('#f89828'); IC.peach = fruit('#f8a0b0', (p) => p.ln(8, 6, 8, 12, '#e87890'));
  IC.pear = (p) => { p.el(8, 10, 4.5, 4, '#c8d848').el(8, 6, 2.8, 3, '#c8d848').el(6.5, 9, 1.5, 1.5, '#e0ec78').r(8, 2, 1, 2, '#6a4428'); };
  IC.cherry = (p) => { p.ln(8, 2, 5, 9, '#58883a').ln(8, 2, 11, 8, '#58883a').el(5, 11, 2.6, 2.6, '#d02050').el(11, 10, 2.6, 2.6, '#d02050').p(4, 10, '#ff90a8').p(10, 9, '#ff90a8'); };
  IC.coconut = (p) => { p.el(8, 9, 5, 4.8, '#7a5030').el(6.5, 7.5, 2, 1.5, '#9a7048').p(7, 10, '#3a2418').p(9, 10, '#3a2418').p(8, 12, '#3a2418'); };
  const sap = (c) => (p) => { p.r(5, 11, 6, 3, '#b87848').r(4, 10, 8, 1, '#d09060').r(8, 5, 1, 5, '#6a4428').el(6, 6, 2.5, 2, c).el(10.5, 4.5, 2.5, 2, shade(c, 1.2)); };
  IC.s_oak = sap('#58b04a'); IC.s_pine = sap('#2a7a50');
  // 贝壳 / 化石
  IC.sh_conch = (p) => { p.el(8, 9, 4, 4.5, '#f8d8c0').el(10, 5, 2, 2.5, '#f0b898').ln(5, 8, 10, 8, '#e09878').ln(5, 11, 10, 11, '#e09878').p(8, 13, '#e09878'); };
  IC.sh_scallop = (p) => { p.el(8, 8, 5.5, 4.5, '#f8e8e0').r(6, 12, 4, 2, '#f0d0c0'); for (let x = 4; x <= 12; x += 2) p.ln(8, 12, x, 5, '#e8a8a0'); };
  IC.sh_star = (p) => { const c = '#f08848'; p.r(7, 2, 2, 11, c).r(3, 6, 10, 2, c).ln(4, 13, 7, 8, c).ln(12, 13, 9, 8, c).r(6, 5, 4, 5, c).p(8, 7, '#f8c898').p(6, 8, '#f8c898').p(10, 8, '#f8c898'); };
  IC.sh_coral = (p) => { const c = '#f06888'; p.r(7, 7, 2, 7, c).ln(7, 9, 4, 5, c).ln(8, 8, 12, 4, c).ln(4, 5, 3, 3, c).ln(11, 5, 10, 2, c).ln(8, 7, 8, 3, c).p(8, 3, '#f8a0b8'); };
  IC.sh_pearl = (p) => { p.el(8, 11, 5.5, 3, '#c8b8e8').el(8, 6, 5.5, 3.5, '#d8c8f8').el(8, 9, 2, 2, '#ffffff').p(7, 8, '#e0e8ff'); for (let x = 4; x <= 12; x += 2) p.p(x, 4, '#a898d0'); };
  const fossil = (f) => (p) => { p.el(8, 9, 6, 5, '#a8987c').el(7, 8, 4.5, 3, '#c0b094'); f(p); };
  IC.fo_trilo = fossil((p) => { p.el(8, 9, 2.5, 3.5, '#6a5a44'); p.r(6, 8, 5, 1, '#c0b094').r(6, 10, 5, 1, '#c0b094'); });
  IC.fo_ammo = fossil((p) => { p.el(8, 9, 3.2, 3.2, '#6a5a44').el(8, 9, 2, 2, '#c0b094').p(8, 9, '#6a5a44').p(9, 9, '#6a5a44'); });
  IC.fo_amber = (p) => { p.el(8, 9, 5, 4.5, '#f0a020').el(6.5, 7.5, 2, 1.5, '#f8d060').p(9, 10, '#5a3a10').p(10, 9, '#5a3a10').p(8, 10, '#5a3a10'); };
  IC.fo_tooth = fossil((p) => { p.r(6, 6, 4, 3, '#f0ead8').r(7, 9, 2, 3, '#f0ead8').p(7, 12, '#f0ead8'); });
  IC.fo_egg = (p) => { p.el(8, 9, 4.5, 5.5, '#e8dcc0').el(6.5, 7, 1.8, 2.2, '#f8f0dc').p(9, 6, '#a89878').p(10, 10, '#a89878').p(7, 12, '#a89878').ln(8, 4, 9, 7, '#8a7a5c'); };
  IC.fo_skull = (p) => { p.r(3, 5, 9, 5, '#f0ead8').r(10, 7, 4, 4, '#f0ead8').r(4, 10, 8, 2, '#d8d0b8').r(5, 6, 2, 2, OUT); for (let x = 5; x < 13; x += 2) p.p(x, 11, OUT); };
  // 作物
  IC.turnip = (p) => { p.el(8, 10, 4.5, 3.8, '#f4f0ff').el(8, 8, 4, 1.5, '#d8a8e0').r(8, 13, 1, 2, '#e8e0f0').ln(8, 6, 5, 2, '#58a848').ln(8, 6, 8, 1, '#68c058').ln(8, 6, 11, 2, '#58a848'); };
  IC.carrot = (p) => { for (let y = 0; y < 9; y++) { const w = Math.max(1, 5 - Math.floor(y / 2)); p.r(8 - Math.floor(w / 2), 6 + y, w, 1, '#f08a30'); } p.r(7, 8, 2, 1, '#d06a18').r(8, 11, 2, 1, '#d06a18').ln(8, 5, 5, 2, '#58a848').ln(8, 5, 8, 1, '#68c058').ln(8, 5, 11, 2, '#58a848'); };
  IC.tomato = (p) => { p.el(8, 9, 5, 4.5, '#e8402a').el(6.5, 7.5, 1.5, 1.2, '#f88868').r(6, 4, 5, 1, '#48983c').r(8, 3, 1, 2, '#48983c').p(5, 5, '#48983c').p(11, 5, '#48983c'); };
  IC.corn = (p) => { p.el(8, 8, 3, 5.5, '#f8d848'); for (let y = 4; y < 13; y += 2) p.r(6, y, 5, 1, '#e0b828'); p.el(5.5, 11, 2, 3.5, '#68b848').el(10.5, 11, 2, 3.5, '#58a038'); };
  IC.berry = (p) => { for (let y = 0; y < 8; y++) { const w = Math.max(1, 9 - y - (y < 2 ? 2 - y : 0)); p.r(8 - Math.floor(w / 2), 5 + y, w, 1, '#f04860'); } p.p(6, 7, '#fff0a0').p(9, 8, '#fff0a0').p(7, 10, '#fff0a0').p(10, 6, '#fff0a0').r(5, 4, 6, 1, '#48983c').r(7, 3, 2, 1, '#48983c'); };
  IC.pumpkin = (p) => { p.el(8, 10, 6, 4.5, '#f09028').el(8, 10, 2.5, 4.5, '#f8a840').ln(4, 8, 4, 12, '#d07018').ln(12, 8, 12, 12, '#d07018').r(7, 3, 2, 3, '#58883a'); };
  const seedbag = (c) => (p) => { p.r(4, 4, 8, 10, '#f0e4c8').r(4, 4, 8, 2, '#d8c8a0').r(4, 13, 8, 1, '#c8b890').el(8, 9.5, 2.2, 2.2, c).p(7, 3, '#d8c8a0').p(8, 3, '#d8c8a0'); };
  for (const k in D.CROPS) IC['sd_' + k] = seedbag(D.CROPS[k].col === '#f4f0ff' ? '#c8a0e0' : D.CROPS[k].col);
  // 花
  const flower = (c) => (p) => { p.r(8, 8, 1, 6, '#48983c').el(6, 11, 1.8, 1, '#58a848').el(11, 10, 1.8, 1, '#58a848'); [[8.5, 3.5], [5.5, 5.5], [11.5, 5.5], [6.5, 8], [10.5, 8]].forEach(([x, y]) => p.el(x, y, 2, 2, c)); p.el(8.5, 6, 1.6, 1.6, '#f8d040'); };
  for (const id of D.FLOWERS) IC[id] = flower(D.ITEMS[id].col);
  IC.fl_sun = (p) => { p.r(8, 8, 1, 6, '#48983c').el(5.5, 11, 2, 1, '#58a848').el(11.5, 12, 2, 1, '#58a848').el(8.5, 5.5, 5, 5, '#f8c820').el(8.5, 5.5, 2.6, 2.6, '#7a4a20').p(8, 5, '#9a6a38'); };
  // 墙纸 / 地板卷
  const roll = (c, c2) => (p) => { p.r(3, 5, 10, 7, c).r(3, 5, 10, 1, shade(c, 1.15)).r(3, 11, 10, 1, shade(c, 0.8)).el(13, 8.5, 1.5, 3.5, '#f4ead4').r(6, 7, 2, 2, c2).r(10, 9, 1, 1, c2); };
  const WC = { w1: ['#8ab4e0', '#e8f0f8'], w2: ['#fce0e8', '#f090b0'], w3: ['#c89858', '#a87838'], w4: ['#5a9a68', '#88c090'], w5: ['#28285a', '#fff8b0'] };
  const LC = { l1: ['#c8cc88', '#6a7a48'], l2: ['#a8c8e0', '#f0f0f0'], l3: ['#a8a8b0', '#888890'], l4: ['#f4b8c8', '#fcd8e0'], l5: ['#7ec850', '#98dc6a'] };
  for (const k in WC) IC['wp_' + k] = roll(WC[k][0], WC[k][1]);
  for (const k in LC) IC['fp_' + k] = roll(LC[k][0], LC[k][1]);

  // 鱼
  function drawFish(p, f) {
    const c = f.c1, c2 = f.c2, d = shade(c, 0.75), o = f.o;
    switch (f.shape) {
      case 'long': p.el(8, 9, 6.5, 1.8, c).r(3, 9, 9, 1, c2).r(13, 7, 2, 4, d).p(3, 8, OUT).r(5, 7, 4, 1, d); break;
      case 'flat': p.el(7.5, 9, 5.5, 3.5, c).el(7.5, 9, 3.5, 1.8, c2).r(12, 7, 2, 4, d).p(4, 8, OUT).p(5, 7, OUT).p(8, 8, d).p(9, 10, d); break;
      case 'round': {
        const ry = o.tall ? 5.5 : 4;
        p.el(7.5, 8.5, 4.5, ry, c).el(7, 10, 3, 1.8, c2).r(12, 6, 2, 5, d).p(11, 8, d).p(5, 7, OUT);
        if (o.tall) p.r(6, 1, 3, 2, d).r(6, 14, 3, 2, d);
        if (o.pat === 'stripe') p.r(6, 5, 1, 7, c2).r(9, 5, 1, 7, c2);
        if (o.pat === 'spot') p.p(7, 6, d).p(9, 8, d).p(8, 10, d).p(10, 6, d);
        if (o.lure) p.ln(5, 5, 3, 2, d).p(2, 2, c2).p(2, 1, c2).p(3, 2, c2);
        if (f.id === 'fi_goldfish') p.r(12, 5, 3, 7, c2).p(13, 8, c);
        break;
      }
      case 'squid': p.el(7, 7, 3, 4.5, c).r(5, 2, 4, 2, c2).r(4, 11, 1, 4, c2).r(6, 11, 1, 4, c).r(8, 11, 1, 4, c2).r(10, 10, 1, 4, c).p(6, 8, OUT).p(8, 8, OUT); break;
      case 'jelly': p.el(8, 6.5, 5, 4, c).el(7, 5.5, 3, 2, c2).r(5, 10, 1, 4, c).r(7, 10, 1, 5, c2).r(9, 10, 1, 4, c).r(11, 10, 1, 3, c2); break;
      case 'horse': p.el(8, 4.5, 2.5, 2.5, c).r(4, 4, 3, 2, c).el(8.5, 9, 2.5, 3.5, c).el(8, 9, 1.2, 2.5, c2).r(8, 12, 2, 2, c).r(6, 13, 2, 2, c).p(6, 12, c).p(8, 4, OUT).r(10, 6, 2, 3, d); break;
      case 'frog': p.el(8, 10, 5, 3.5, c).el(8, 11, 3, 2, c2).r(4, 5, 3, 3, c).r(9, 5, 3, 3, c).p(5, 6, OUT).p(10, 6, OUT).r(2, 12, 3, 2, d).r(11, 12, 3, 2, d); break;
      case 'cray': p.el(8.5, 9, 4.5, 2.5, c).r(12, 8, 3, 3, c2).r(2, 5, 3, 3, c).r(2, 11, 3, 3, c).p(5, 7, c).p(5, 11, c).p(6, 8, OUT).r(8, 8, 1, 3, d).r(10, 8, 1, 3, d); break;
      case 'shark': p.el(8, 9, 7, 3, c).r(2, 10, 10, 2, c2).r(7, 3, 2, 4, c).p(8, 2, c).r(14, 5, 2, 8, d).clr(15, 8, 1, 2).p(3, 8, OUT).r(2, 11, 3, 1, '#ffffff'); break;
      default: {
        const big = f.size >= 2;
        p.el(7.5, 8.5, big ? 5.5 : 4.5, big ? 3.2 : 2.5, c).el(7, 9.8, big ? 4 : 3, 1.4, c2);
        p.r(12, 6, 1, 5, d).r(13, 5, 2, 7, d).clr(14, 8, 1, 1).r(6, big ? 4 : 5, 3, 1, d).p(4, 8, OUT);
        if (o.pat === 'stripe') p.r(4, 9, 8, 1, c2);
        if (o.pat === 'spot') p.r(6, 7, 2, 2, c2).r(9, 8, 2, 2, c2).p(8, 10, c2);
      }
    }
  }
  for (const f of D.FISH) IC[f.id] = (p) => drawFish(p, f);
  // 虫
  function drawBug(p, b) {
    const c = b.c1, c2 = b.c2, o = b.o;
    switch (b.shape) {
      case 'bfly': p.el(4.5, 6, 3.5, 3.5, c).el(11.5, 6, 3.5, 3.5, c).el(5, 11, 2.5, 2.5, c).el(11, 11, 2.5, 2.5, c).p(4, 6, c2).p(11, 6, c2).p(5, 11, c2).p(11, 11, c2).r(2, 3, 2, 1, c2).r(12, 3, 2, 1, c2).r(8, 4, 1, 9, OUT).p(7, 3, OUT).p(9, 3, OUT); break;
      case 'firefly': p.el(8, 7, 2.5, 3, c).el(8, 11.5, 2.5, 2, c2).p(7, 5, '#e04830').p(9, 5, '#e04830').p(8, 13, '#ffffff'); break;
      case 'dragon': p.r(7, 3, 2, 11, c).el(8, 3.5, 2, 1.5, shade(c, 0.8)).el(4, 6, 3.5, 1.5, c2).el(12, 6, 3.5, 1.5, c2).el(4.5, 9, 3, 1.2, c2).el(11.5, 9, 3, 1.2, c2); break;
      case 'bee': p.el(8, 9, 3.5, 4, c).r(5, 8, 7, 1, c2).r(5, 10, 7, 1, c2).el(4.5, 5.5, 2.5, 2, '#e8f4fc').el(11.5, 5.5, 2.5, 2, '#e8f4fc').p(7, 6, OUT).p(9, 6, OUT).p(8, 13, c2); break;
      case 'lady': p.el(8, 9, 4.5, 4, c).r(8, 5, 1, 8, c2).el(8, 5, 2.5, 1.5, c2).p(6, 8, c2).p(10, 8, c2).p(6, 11, c2).p(10, 11, c2).p(7, 4, '#ffffff').p(9, 4, '#ffffff'); break;
      case 'mantis': p.r(7, 6, 2, 8, c).el(8, 4, 2, 1.8, c2).ln(6, 7, 3, 4, c).ln(3, 4, 4, 7, c).ln(10, 7, 13, 4, c).ln(13, 4, 12, 7, c).ln(6, 11, 4, 14, c).ln(10, 11, 12, 14, c).p(7, 4, OUT).p(9, 4, OUT); break;
      case 'hopper': p.el(8, 9, 5, 2.2, c).el(4, 8, 2, 2, c2).ln(10, 9, 13, 5, c).ln(13, 5, 14, 11, c).ln(6, 11, 5, 13, c).p(3, 8, OUT).ln(4, 6, 2, 4, c); break;
      case 'ant': p.el(4.5, 9, 2, 2, c).el(8, 9, 1.5, 1.5, c2).el(11.5, 9, 2.5, 2.2, c).ln(7, 11, 6, 13, c).ln(9, 11, 10, 13, c).ln(8, 7, 8, 5, c).ln(4, 7, 3, 5, c); break;
      case 'snail': p.el(9, 8, 4, 4, c).el(9, 8, 2.2, 2.2, c2).p(9, 8, c).r(3, 11, 10, 2, '#e8dcc0').r(2, 8, 2, 4, '#e8dcc0').p(2, 6, '#e8dcc0').p(4, 6, '#e8dcc0'); break;
      case 'pill': p.el(8, 9, 5, 3.5, c); for (let x = 5; x <= 11; x += 2) p.r(x, 6, 1, 6, c2); p.p(4, 9, OUT); break;
      case 'crab': p.el(9, 7, 4, 4, c2).el(9, 7, 2, 2, shade(c2, 0.85)).r(4, 10, 8, 2, c).r(2, 8, 2, 3, c).r(3, 12, 1, 2, c).r(6, 12, 1, 2, c).r(9, 12, 1, 2, c).p(5, 9, OUT).p(4, 8, c); break;
      case 'cicada': p.el(8, 8, 3, 5, c).el(5, 9, 2, 4.5, c2).el(11, 9, 2, 4.5, c2).r(6, 3, 5, 2, shade(c, 0.8)).p(6, 3, '#e04830').p(10, 3, '#e04830'); break;
      case 'beetle':
        p.el(8, 9.5, 4, 4.5, c).r(8, 6, 1, 8, c2).el(8, 5, 2.5, 1.8, shade(c, 0.8));
        if (o.horn) p.r(8, 1, 1, 4, c).r(7, 1, 3, 1, c).p(6, 0, c).p(10, 0, c);
        if (o.jaws) p.ln(6, 4, 5, 1, c).ln(10, 4, 11, 1, c).p(6, 1, c).p(10, 1, c);
        if (o.spots) p.p(6, 8, c2).p(10, 8, c2).p(7, 11, c2).p(10, 11, c2).ln(6, 4, 3, 1, c).ln(10, 4, 13, 1, c);
        if (o.shine) p.p(6, 8, '#ffffff').p(10, 10, '#fff8a0').p(7, 12, c2).p(10, 7, c2);
        p.ln(4, 8, 2, 7, OUT).ln(12, 8, 14, 7, OUT).ln(4, 11, 2, 13, OUT).ln(12, 11, 14, 13, OUT);
        break;
      case 'bag': p.r(8, 1, 1, 4, '#d8d8d8').el(8, 9, 3, 5, c); for (let y = 5; y < 14; y += 2) p.r(5 + (y % 4 === 1 ? 0 : 1), y, 5, 1, c2); break;
    }
  }
  for (const b of D.BUGS) IC[b.id] = (p) => drawBug(p, b);

  /* ================= 家具（16x24，底部对齐） ================= */
  const FU = {};
  const leg = (p, x, y, h) => p.r(x, y, 2, h, W2);
  FU.chair = (p) => { p.r(4, 6, 2, 12, W2).r(4, 6, 8, 2, W1).r(4, 9, 8, 1, W1).r(4, 13, 9, 3, W1).r(4, 13, 9, 1, W3); leg(p, 4, 16, 6); leg(p, 11, 16, 6); };
  FU.stool = (p) => { p.el(8, 15, 5, 2.5, W1).el(8, 14.5, 4, 1.5, W3); leg(p, 4, 17, 5); leg(p, 10, 17, 5); };
  FU.table = (p) => { p.r(1, 11, 14, 4, W1).r(1, 11, 14, 1, W3).r(1, 14, 14, 1, W2); leg(p, 2, 15, 7); leg(p, 12, 15, 7); };
  FU.bed = (p) => { p.r(2, 8, 12, 14, W1).r(2, 6, 12, 3, W2).r(3, 9, 10, 4, '#ffffff').r(3, 13, 10, 8, '#78a8e8').r(3, 13, 10, 2, '#a8c8f4').r(3, 20, 10, 1, '#5888c8').r(5, 10, 6, 2, '#f0f0f8'); };
  FU.shelf = (p) => { p.r(2, 2, 12, 20, W2).r(3, 3, 10, 5, '#5a3a1e').r(3, 9, 10, 5, '#5a3a1e').r(3, 15, 10, 6, '#5a3a1e'); [['#e85a5a', 3], ['#4a8fd8', 5], ['#f0c840', 7], ['#68b858', 9], ['#d868b0', 11]].forEach(([c, x], i) => { p.r(x, 4, 2, 4, c).r(x, 10 + (i % 2), 2, 4 - (i % 2), i % 2 ? '#f09038' : '#7868c8'); }); p.r(4, 17, 4, 4, '#f4f0e8').r(9, 18, 3, 3, '#48a8a0'); };
  FU.bench = (p) => { p.r(0, 9, 16, 2, W1).r(0, 12, 16, 1, W1).r(0, 15, 16, 3, W1).r(0, 15, 16, 1, W3).r(1, 9, 2, 9, W2).r(13, 9, 2, 9, W2); leg(p, 1, 18, 4); leg(p, 13, 18, 4); };
  FU.fence = (p) => { p.r(0, 12, 16, 2, W1).r(0, 17, 16, 2, W1); for (const x of [1, 7, 13]) p.r(x, 9, 2, 13, W3).r(x, 8, 2, 1, W1).r(x + 1, 10, 1, 12, W1); };
  FU.sign = (p) => { p.r(7, 10, 2, 12, W2).r(2, 5, 12, 7, W1).r(2, 5, 12, 1, W3).r(4, 7, 8, 1, '#6a4428').r(4, 9, 5, 1, '#6a4428'); };
  FU.dresser = (p) => { p.r(2, 4, 12, 18, W1).r(2, 4, 12, 1, W3).r(3, 6, 5, 15, W2).r(9, 6, 4, 15, W2).r(7, 12, 1, 2, '#f0c840').r(9, 12, 1, 2, '#f0c840'); };
  FU.workbench = (p) => { p.r(0, 11, 16, 3, W1).r(0, 11, 16, 1, W3); leg(p, 1, 14, 8); leg(p, 13, 14, 8); p.r(3, 18, 10, 1, W2).r(2, 8, 5, 3, MT2).r(3, 6, 2, 2, MT).ln(9, 10, 13, 6, W2).r(12, 5, 3, 2, MT); };
  FU.fire = (p) => { p.ln(2, 20, 13, 16, W2).ln(13, 20, 2, 16, W1).r(1, 20, 14, 2, '#888890'); p.el(8, 13, 3.5, 5, '#f07020').el(8, 14, 2.3, 3.5, '#f8c030').el(8, 15.5, 1.2, 2, '#fff8c0').p(6, 7, '#f07020').p(10, 9, '#f8c030'); };
  FU.lantern = (p) => { p.r(6, 17, 4, 5, '#a0a4ac').r(4, 21, 8, 1, '#80848c').r(4, 10, 8, 7, '#b8bcc4').r(6, 12, 4, 4, '#fff0a0').r(3, 8, 10, 2, '#80848c').r(5, 6, 6, 2, '#a0a4ac').r(7, 4, 2, 2, '#80848c'); };
  FU.well = (p) => { p.r(2, 14, 12, 8, '#a0a4ac').r(2, 14, 12, 2, '#c0c4cc').r(4, 16, 8, 3, '#3888b8'); for (let x = 3; x < 14; x += 4) p.r(x, 19, 1, 3, '#80848c'); p.r(2, 4, 1, 10, W2).r(13, 4, 1, 10, W2).r(1, 2, 14, 3, '#c85a4a').r(1, 4, 14, 1, '#a84238').r(7, 5, 1, 6, '#d8d8d8').r(6, 10, 3, 3, W1); };
  // 防御设施
  FU.torch = (p) => { p.r(7, 11, 2, 11, W2).r(7, 11, 1, 11, W1).r(6, 10, 4, 2, '#5a5a64').el(8, 6.5, 2.6, 3.6, '#f07020').el(8, 7.5, 1.6, 2.4, '#f8c030').el(8, 8.5, 0.8, 1.2, '#fff8c0').p(7, 2, '#f07020').p(9, 3, '#f8c030'); };
  FU.sling = (p) => { p.r(3, 12, 2, 10, W2).r(11, 12, 2, 10, W2).ln(4, 14, 12, 21, W1).ln(12, 14, 4, 21, W1).r(2, 10, 12, 3, W1).r(2, 10, 12, 1, '#e0b070').r(2, 12, 12, 1, W2).r(7, 4, 2, 6, W2).ln(7, 5, 4, 1, W2).ln(8, 5, 11, 1, W2).r(3, 0, 2, 2, W2).r(11, 0, 2, 2, W2).ln(4, 2, 8, 5, '#c84a40').ln(11, 2, 8, 5, '#c84a40').r(7, 5, 2, 2, '#8a8a92'); };
  FU.spike = (p) => { p.r(1, 20, 14, 2, '#6a4a2c').ln(2, 20, 4, 14, '#4a7a34').ln(5, 20, 5, 13, '#5a8a3a').ln(8, 20, 9, 12, '#4a7a34').ln(11, 20, 10, 14, '#5a8a3a').ln(13, 20, 14, 15, '#4a7a34').p(4, 14, '#e8e0c8').p(5, 12, '#e8e0c8').p(9, 11, '#e8e0c8').p(10, 13, '#e8e0c8').p(14, 14, '#e8e0c8').p(3, 17, '#c84a60').p(7, 16, '#c84a60').p(12, 17, '#c84a60'); };
  FU.scarecrow = (p) => { p.r(7, 8, 2, 14, W2).r(2, 10, 12, 2, W2).el(8, 6, 3, 3, '#f0d8a0').p(7, 5, OUT).p(9, 5, OUT).r(7, 7, 2, 1, '#c06858').r(4, 1, 8, 2, '#c89838').r(6, 0, 4, 2, '#c89838').r(5, 10, 6, 6, '#4a8fd8').r(1, 12, 2, 2, '#f0d870').r(13, 12, 2, 2, '#f0d870'); };
  FU.stove = (p) => { p.r(2, 8, 12, 14, '#d8dce0').r(2, 8, 12, 2, '#3a3a44').r(4, 8, 3, 1, '#e84030').r(9, 8, 3, 1, '#e84030').r(4, 13, 8, 6, '#3a3a44').r(5, 14, 6, 4, '#f09038').r(4, 11, 8, 1, MT2).r(9, 3, 5, 5, '#a0a4ac').r(8, 5, 1, 1, '#3a3a44'); };
  FU.fountain = (p) => { p.el(8, 18, 7.5, 4, '#a0a4ac').el(8, 17, 6, 2.5, '#58b0e8').r(7, 8, 2, 9, '#c0c4cc').el(8, 8, 3.5, 1.5, '#c0c4cc').r(8, 3, 1, 5, '#a8dcf8').p(6, 5, '#a8dcf8').p(10, 5, '#a8dcf8').p(5, 8, '#a8dcf8').p(11, 8, '#a8dcf8').p(4, 12, '#e8f8ff').p(12, 12, '#e8f8ff'); };
  FU.vase = (p) => { p.el(8, 17, 4, 4.5, '#c87848').r(6, 10, 4, 3, '#c87848').r(5, 9, 6, 1, '#e09868').r(5, 16, 6, 1, '#f4e0c0').el(6, 5, 2, 2, '#f070b0').el(10, 4, 2, 2, '#f8c820').r(8, 5, 1, 4, '#48983c'); };
  FU.plant = (p) => { p.r(5, 16, 6, 6, '#c87848').r(4, 15, 8, 2, '#e09868').el(8, 9, 5, 5, '#3f8f3a').el(6, 8, 3, 3, '#58b04a').el(10, 11, 2.5, 2.5, '#58b04a').el(7, 6, 1.5, 1.5, '#84d066'); };
  // 树根做的家具 / 防御
  const RT0 = '#7a4a26', RT1 = '#a06a38', RT2 = '#c8925a', RT3 = '#e8c088';
  FU.rootstool = (p) => { p.ln(4, 21, 6, 16, RT0).ln(12, 21, 10, 16, RT0).ln(8, 21, 8, 16, RT1).p(3, 21, RT0).p(13, 21, RT0).el(8, 15, 5.5, 3, RT1).el(8, 14.2, 4.6, 2, RT2).el(8, 14.2, 2.4, 1, RT3).p(6, 14, RT1).p(10, 15, RT1); };
  FU.roottable = (p) => { p.ln(2, 21, 4, 15, RT0).ln(14, 21, 12, 15, RT0).ln(6, 21, 7, 15, RT1).ln(10, 21, 9, 15, RT1).p(1, 21, RT0).p(15, 21, RT0).el(8, 13, 7.5, 3.2, RT1).el(8, 12.3, 6.6, 2.3, RT2).el(8, 12.3, 4, 1.3, RT3).el(8, 12.3, 1.6, 0.6, RT2).p(4, 13, RT1).p(12, 12, RT1); };
  FU.rootlamp = (p) => { p.ln(5, 21, 7, 13, RT0).ln(11, 21, 9, 13, RT0).ln(8, 21, 8, 12, RT1).p(4, 21, RT0).p(12, 21, RT0).ln(8, 12, 8, 8, RT1).el(8, 6, 3.6, 3.4, '#ffe9a0').el(8, 5.4, 2.2, 1.8, '#fff8d8').r(5, 9, 7, 1, RT0).r(6, 2, 5, 1, RT0).p(6, 4, '#f8d060').p(10, 7, '#f8d060'); };
  FU.rootwall = (p) => { p.r(1, 18, 14, 3, RT1).r(1, 18, 14, 1, RT2).r(1, 20, 14, 1, RT0); for (const [x, h] of [[2, 9], [6, 11], [10, 9], [13, 7]]) p.ln(x, 19, x + 1, 19 - h, RT1).ln(x + 1, 19, x + 2, 19 - h + 1, RT0).p(x + 1, 19 - h, RT3); p.p(4, 16, '#5a8a3a').p(9, 17, '#5a8a3a').p(12, 15, '#6a9a44'); };
  FU.goldstatue = (p) => { p.r(3, 18, 10, 4, '#a0a4ac').r(3, 18, 10, 1, '#c0c4cc').el(8, 13, 4, 5, '#f0c030').el(8, 6, 3.5, 3.5, '#f0c030').r(5, 2, 2, 3, '#f0c030').r(9, 2, 2, 3, '#f0c030').el(7, 12, 1.5, 3, '#fce878').p(7, 5, '#fce878').p(6, 6, '#a87810').p(9, 6, '#a87810'); };
  FU.lamp = (p) => { p.r(7, 9, 2, 12, '#6a6a74').r(4, 21, 8, 1, '#4a4a54').r(3, 3, 10, 6, '#fff0a0').r(4, 2, 8, 1, '#f8d870').r(3, 8, 10, 1, '#e8c050').r(5, 4, 2, 3, '#ffffff'); };
  FU.tv = (p) => { p.r(1, 6, 14, 11, '#3a3a44').r(2, 7, 12, 8, '#68b8e8').r(2, 7, 12, 3, '#a8dcf8').el(6, 12, 2, 2, '#68b858').r(9, 11, 4, 4, '#58a848').r(13, 15, 1, 1, '#e84030').r(3, 17, 10, 5, W1).r(3, 17, 10, 1, W3).r(4, 19, 3, 2, W2).r(9, 19, 3, 2, W2); };
  FU.fridge = (p) => { p.r(3, 1, 10, 21, '#e8f0f4').r(3, 1, 10, 1, '#ffffff').r(3, 8, 10, 1, '#a8b8c4').r(11, 3, 1, 4, '#8898a4').r(11, 10, 1, 6, '#8898a4').r(12, 1, 1, 21, '#c8d4dc'); };
  FU.sofa = (p) => { p.r(1, 9, 14, 9, '#e87878').r(1, 9, 14, 2, '#f8a0a0').r(0, 12, 3, 9, '#d05a5a').r(13, 12, 3, 9, '#d05a5a').r(3, 15, 10, 4, '#f8a0a0').r(3, 19, 10, 2, '#c84848').r(7, 15, 1, 4, '#e87878'); };
  FU.clock = (p) => { p.r(4, 2, 8, 20, W2).r(5, 3, 6, 6, '#f4ead4').r(8, 4, 1, 3, OUT).r(8, 6, 2, 1, OUT).r(5, 11, 6, 9, '#5a3a1e').r(8, 11, 1, 6, '#f0c030').el(8.5, 17.5, 1.5, 1.5, '#f0c030').r(3, 1, 10, 2, W1); };
  FU.piano = (p) => { p.r(1, 6, 14, 12, '#2a2a34').r(1, 6, 14, 1, '#4a4a58').r(1, 13, 14, 3, '#f8f8f8'); for (let x = 2; x < 15; x += 2) p.r(x, 13, 1, 2, '#2a2a34'); p.r(2, 18, 2, 4, '#2a2a34').r(12, 18, 2, 4, '#2a2a34').r(5, 8, 6, 3, '#f4ead4').r(6, 9, 4, 1, '#888'); };
  FU.tank = (p) => { p.r(2, 17, 12, 5, W2).r(2, 17, 12, 1, W1).r(2, 6, 12, 11, '#88c8f0').r(2, 6, 12, 2, '#c8e8fc').r(2, 15, 12, 2, '#e8d8a0').el(6, 11, 2, 1.3, '#f07828').p(8, 11, '#f07828').el(11, 9, 1.5, 1, '#f8e050').r(11, 12, 1, 3, '#58a848').r(4, 13, 1, 2, '#58a848').r(1, 5, 14, 1, '#4a4a58'); };
  FU.radio = (p) => { p.r(2, 13, 12, 9, '#c85a4a').r(2, 13, 12, 1, '#e87868').el(6, 18, 2.5, 2.5, '#3a3a44').el(6, 18, 1, 1, '#888890').r(10, 15, 3, 2, '#f4ead4').r(10, 19, 1, 1, '#f0c030').r(12, 19, 1, 1, '#f0c030').ln(12, 13, 14, 6, MT2); };
  FU.guitar = (p) => { p.el(8, 17, 4, 4, '#d8903a').el(8, 12.5, 3, 2.5, '#d8903a').el(8, 16, 1.5, 1.5, '#5a3a1e').r(7, 2, 2, 10, W2).r(6, 1, 4, 2, '#5a3a1e').r(8, 3, 1, 15, '#e8e8e8').r(6, 19, 4, 1, '#5a3a1e'); };
  FU.bear = (p) => { p.el(8, 17, 4, 4.5, '#c8904a').el(8, 9, 4, 3.8, '#c8904a').r(3, 4, 3, 3, '#c8904a').r(10, 4, 3, 3, '#c8904a').el(8, 10.5, 2, 1.5, '#f0d8a8').p(6, 8, OUT).p(10, 8, OUT).p(8, 10, OUT).el(8, 18, 2, 2.5, '#f0d8a8').r(3, 14, 2, 4, '#c8904a').r(11, 14, 2, 4, '#c8904a').r(6, 13, 5, 1, '#e84858'); };
  FU.rug = (p) => { p.el(8, 17, 8, 5, '#e87878').el(8, 17, 6, 3.5, '#f8d8a0').el(8, 17, 3.5, 2, '#68b8d8'); };
  FU.cushion = (p) => { p.el(8, 18, 5.5, 3.5, '#b888e0').el(8, 17.5, 4, 2.2, '#d0a8f0').p(8, 18, '#8858b8'); };
  FU.cactus = (p) => { p.r(5, 17, 6, 5, '#c87848').r(4, 16, 8, 2, '#e09868').r(6, 4, 4, 13, '#58a848').r(7, 4, 1, 13, '#78c868').r(2, 8, 2, 5, '#58a848').r(2, 12, 4, 2, '#58a848').r(12, 6, 2, 5, '#58a848').r(10, 10, 4, 2, '#58a848').p(7, 2, '#f070b0').p(8, 3, '#f070b0').p(8, 2, '#f8a0c8'); };
  FU.globe = (p) => { p.r(5, 20, 6, 2, W2).r(7, 17, 2, 3, W2).el(8, 10, 5.5, 5.5, '#58a8e8').el(6, 8, 2.5, 2, '#68b858').el(10, 12, 2.5, 2, '#68b858').p(9, 7, '#68b858').el(6, 7, 1, 1, '#a8dcf8'); p.ln(3, 4, 13, 15, '#c8a030'); };
  FU.desk = (p) => { p.r(1, 10, 14, 3, W1).r(1, 10, 14, 1, W3).r(1, 13, 5, 9, W2).r(2, 15, 3, 2, W1).r(2, 18, 3, 2, W1).r(13, 13, 2, 9, W2).r(8, 6, 5, 4, '#f4f0e8').r(9, 7, 3, 1, '#888').r(3, 7, 2, 3, '#e85a5a').r(4, 5, 1, 2, '#48983c'); };
  FU.bathtub = (p) => { p.r(1, 12, 14, 8, '#f4f8fc').r(1, 12, 14, 2, '#ffffff').r(2, 13, 12, 2, '#a8dcf8').r(1, 19, 14, 1, '#c8d4dc').r(2, 20, 2, 2, '#c8a030').r(12, 20, 2, 2, '#c8a030').r(12, 7, 1, 5, '#c8a030').r(10, 7, 3, 1, '#c8a030').el(5, 11, 2, 2, '#ffffff').el(8, 12, 1.5, 1.5, '#ffffff'); };
  FU.mushlamp = (p) => { p.r(6, 13, 4, 9, '#f4ead4').r(7, 13, 1, 9, '#ffffff').el(8, 9, 7, 5, '#e85a78').r(1, 11, 14, 2, '#e85a78').el(5, 7, 1.5, 1.5, '#fff0a0').el(10, 6, 2, 1.5, '#fff0a0').el(12, 10, 1, 1, '#fff0a0').r(5, 13, 6, 1, '#fff0a0'); };
  FU.tent = (p) => { for (let y = 0; y < 16; y++) { const w = Math.round(y / 2); p.r(8 - w, 6 + y, w * 2, 1, y % 5 === 4 ? '#e8a030' : '#f0c040'); } p.r(7, 13, 2, 9, '#5a3a1e').r(6, 16, 4, 6, '#5a3a1e').r(8, 3, 1, 3, W2).r(9, 3, 2, 2, '#e85a5a'); };
  FU.pumpkinlamp = (p) => { p.el(8, 16, 7, 5.5, '#f09028').el(8, 16, 3, 5.5, '#f8a840').r(7, 9, 2, 3, '#58883a').r(4, 14, 2, 2, '#fff0a0').r(10, 14, 2, 2, '#fff0a0').r(5, 18, 6, 1, '#fff0a0').p(6, 19, '#fff0a0').p(9, 19, '#fff0a0'); };
  FU.snowman = (p) => { p.el(8, 17, 5, 4.5, '#ffffff').el(8, 9.5, 3.8, 3.5, '#ffffff').el(9, 19, 3, 2, '#e0ecf4').p(7, 9, OUT).p(10, 9, OUT).r(8, 10, 3, 1, '#f08030').r(5, 12, 7, 1, '#e85a5a').r(10, 13, 1, 3, '#e85a5a').p(8, 15, OUT).p(8, 18, OUT).r(5, 4, 7, 2, '#3a3a44').r(6, 1, 5, 3, '#3a3a44'); };
  FU.trophy = (p) => { p.r(4, 19, 8, 3, W2).r(7, 14, 2, 5, '#f0c030').r(4, 4, 8, 8, '#f0c030').el(8, 12, 4, 2, '#f0c030').r(2, 5, 2, 4, '#c89818').r(12, 5, 2, 4, '#c89818').r(5, 5, 2, 5, '#fce878').r(7, 7, 2, 2, '#e85a78').p(6, 6, '#e85a78').p(9, 6, '#e85a78').p(8, 9, '#e85a78'); };
  FU.bedroll = (p) => { p.r(2, 10, 12, 12, '#4a8a6a').r(2, 10, 12, 1, '#6aaa8a').r(3, 11, 10, 4, '#f4ead0').r(3, 15, 10, 6, '#e8a050').r(3, 15, 10, 1, '#f8c070').r(3, 20, 10, 1, '#c07830').r(5, 12, 6, 2, '#ffffff'); };
  // 栅栏：按上下左右有没有相邻的栅栏，画成连在一起的样子（m: 1 左 2 右 4 上 8 下）
  const fenceJ = {};
  G.fenceJ = function (m) {
    if (fenceJ[m]) return fenceJ[m];
    const p = new P(16, 24), L = m & 1, R = m & 2, U = m & 4, Dn = m & 8, hz = L || R || !(U || Dn);
    if (U) p.r(7, 0, 2, 11, W1).r(7, 0, 1, 11, W2);
    if (Dn) p.r(7, 14, 2, 10, W1).r(7, 14, 1, 10, W2);
    if (hz) { const x0 = L ? 0 : 2, x1 = R ? 16 : 14; p.r(x0, 12, x1 - x0, 2, W1).r(x0, 12, x1 - x0, 1, W3).r(x0, 17, x1 - x0, 2, W1).r(x0, 17, x1 - x0, 1, W3); }
    const post = (x) => p.r(x, 9, 2, 13, W3).r(x, 8, 2, 1, W1).r(x + 1, 10, 1, 12, W1);
    post(7); if (hz && !L) post(1); if (hz && !R) post(13);
    return (fenceJ[m] = p.outline().c);
  };
  G.furn = {};
  for (const k in FU) { const p = new P(16, 24); FU[k](p); G.furn['f_' + k] = k === 'rug' || k === 'cushion' || k === 'bedroll' ? p.c : p.outline().c; }

  /* 图标缓存 */
  const icons = {}, urls = {};
  /* ---------- 界面图标（代替系统表情，和像素画面是一套） ---------- */
  IC.ui_bag = (p) => { p.r(6, 1, 4, 1, W2).r(5, 2, 1, 2, W2).r(10, 2, 1, 2, W2).r(3, 4, 10, 10, '#e0584a').r(3, 4, 10, 1, '#f08070').r(3, 13, 10, 1, '#b03c34').r(4, 3, 8, 1, '#e0584a').r(5, 8, 6, 4, '#f4c860').r(5, 8, 6, 1, '#fbe090').r(7, 9, 2, 2, '#b03c34').r(2, 6, 1, 6, '#b03c34').r(13, 6, 1, 6, '#b03c34'); };
  IC.ui_book = (p) => { p.r(1, 4, 14, 9, '#4a86c8').r(2, 3, 6, 9, '#fdf6e6').r(8, 3, 6, 9, '#fdf6e6').r(7, 3, 2, 10, '#3a6aa8').r(3, 5, 3, 1, '#b8a888').r(3, 7, 4, 1, '#b8a888').r(3, 9, 3, 1, '#b8a888').r(10, 5, 3, 1, '#b8a888').r(10, 7, 3, 1, '#b8a888').r(11, 9, 2, 3, '#e0584a'); };
  IC.ui_home = (p) => { for (let i = 0; i < 6; i++) p.r(7 - i, 2 + i, 2 + i * 2, 1, i ? '#e0584a' : '#b03c34'); p.r(1, 7, 14, 1, '#b03c34').r(3, 8, 10, 6, '#fdf0d0').r(3, 13, 10, 1, '#d8c098').r(7, 10, 3, 4, '#a8683a').r(4, 9, 2, 2, '#88c8e8').r(11, 9, 1, 2, '#88c8e8').r(11, 2, 2, 3, '#a8683a'); };
  IC.ui_map = (p) => { p.r(1, 3, 14, 10, '#f4e4b8').r(5, 3, 1, 10, '#d8c090').r(10, 3, 1, 10, '#d8c090').el(4, 7, 2, 2, '#68b858').el(12, 9, 2.2, 2.4, '#68b858').r(7, 9, 2, 3, '#58a8e0').ln(6, 5, 9, 7, '#e0584a').p(9, 5, '#e0584a').p(6, 7, '#e0584a').r(12, 4, 2, 2, '#e0584a'); };
  IC.ui_menu = (p) => { p.r(2, 3, 12, 2, '#7a5236').r(2, 7, 12, 2, '#7a5236').r(2, 11, 12, 2, '#7a5236').r(2, 3, 12, 1, '#a87650').r(2, 7, 12, 1, '#a87650').r(2, 11, 12, 1, '#a87650'); };
  IC.ui_gear = (p) => { p.el(8, 8, 5, 5, '#9aa4b0').r(7, 1, 2, 14, '#9aa4b0').r(1, 7, 14, 2, '#9aa4b0').r(3, 3, 2, 2, '#9aa4b0').r(11, 3, 2, 2, '#9aa4b0').r(3, 11, 2, 2, '#9aa4b0').r(11, 11, 2, 2, '#9aa4b0').el(8, 8, 3.4, 3.4, '#c4ccd6').el(8, 8, 1.6, 1.6, '#5a6470'); };
  IC.ui_list = (p) => { p.r(3, 2, 10, 12, W2).r(4, 3, 8, 10, '#fdf6e6').r(6, 1, 4, 3, MT).r(5, 6, 1, 1, '#58a848').r(7, 6, 4, 1, '#8a7a5c').r(5, 8, 1, 1, '#58a848').r(7, 8, 4, 1, '#8a7a5c').r(5, 10, 1, 1, '#c8b890').r(7, 10, 3, 1, '#8a7a5c'); };
  IC.ui_bulb = (p) => { p.el(8, 6, 4.5, 4.5, '#f8d040').el(7, 5, 2, 2, '#fff4b0').r(6, 10, 4, 2, '#f8d040').r(6, 12, 4, 1, MT2).r(7, 13, 2, 1, MT2); };
  IC.ui_hammer = (p) => { p.ln(4, 13, 10, 7, W1).ln(5, 13, 11, 7, W2).r(7, 2, 7, 4, MT).r(7, 2, 7, 1, '#e8eef2').r(6, 3, 1, 2, MT2).r(13, 5, 1, 2, MT2); };
  IC.ui_coin = (p) => { p.el(8, 8, 6, 6, '#e8486a').el(8, 8, 4.4, 4.4, '#f4728e').el(6.5, 6.5, 1.6, 1.6, '#ffc0cc').r(7, 6, 2, 5, '#b82c4c').r(6, 7, 4, 1, '#b82c4c').r(6, 9, 4, 1, '#b82c4c'); };
  IC.ui_sun = (p) => { p.el(8, 8, 3.6, 3.6, '#f8c830').el(7, 7, 1.6, 1.6, '#fff0a0'); for (const [x, y] of [[8, 1], [8, 14], [1, 8], [14, 8], [3, 3], [12, 3], [3, 12], [12, 12]]) p.r(x - (x > 8 ? 1 : 0), y - (y > 8 ? 1 : 0), x === 8 ? 1 : 2, y === 8 ? 1 : 2, '#f8a020'); };
  IC.ui_moon = (p) => { for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const a = Math.hypot(x + 0.5 - 8, y + 0.5 - 8) <= 5.6, b = Math.hypot(x + 0.5 - 11, y + 0.5 - 6) <= 4.6; if (a && !b) p.p(x, y, '#f8e8a0'); } p.el(6, 10, 1, 1, '#e0c870').p(2, 3, '#fff8d0').p(13, 12, '#fff8d0').p(13, 3, '#fff8d0'); };
  IC.ui_cloud = (p) => { p.el(6, 9, 4, 3.2, '#f4f8fc').el(10, 8, 4, 4, '#f4f8fc').el(8, 6, 3, 3, '#ffffff').r(3, 10, 11, 2, '#f4f8fc').r(3, 12, 11, 1, '#c8d4e0'); };
  IC.ui_rain = (p) => { p.el(6, 6, 4, 3, '#b8c4d4').el(10, 5.5, 4, 3.6, '#b8c4d4').r(3, 7, 11, 2, '#b8c4d4').r(3, 9, 11, 1, '#8a98ac'); for (const x of [4, 8, 12]) p.ln(x, 11, x - 1, 14, '#58a8e8'); };
  IC.ui_snow = (p) => { p.el(6, 6, 4, 3, '#dce6f0').el(10, 5.5, 4, 3.6, '#dce6f0').r(3, 7, 11, 2, '#dce6f0').r(3, 9, 11, 1, '#a8b8cc'); for (const [x, y] of [[4, 12], [8, 13], [12, 12], [6, 14], [10, 11]]) p.p(x, y, '#ffffff'); };
  IC.ui_wolf = (p) => { p.r(3, 2, 2, 3, '#7a8090').r(11, 2, 2, 3, '#7a8090').r(3, 4, 10, 6, '#8a90a0').r(5, 10, 6, 3, '#a8aebc').r(6, 12, 4, 2, '#d8dce4').r(7, 12, 2, 1, '#2a2830').r(4, 7, 2, 1, '#f8e060').r(10, 7, 2, 1, '#f8e060').p(6, 14, '#ffffff').p(9, 14, '#ffffff'); };
  IC.ui_shop = (p) => { for (let x = 1; x < 15; x += 4) p.r(x, 2, 2, 4, '#e85a4a').r(x + 2, 2, 2, 4, '#fdf6e6'); p.r(1, 2, 14, 1, '#c8483a').r(2, 6, 12, 8, '#fdf0d0').r(2, 13, 12, 1, '#d8c098').r(4, 8, 4, 6, '#a8683a').r(10, 8, 3, 3, '#88c8e8'); };
  IC.ui_museum = (p) => { for (let i = 0; i < 4; i++) p.r(7 - i * 2, 2 + i, 2 + i * 4, 1, '#e4e0d6'); p.r(1, 6, 14, 1, '#b8b2a4').r(2, 13, 12, 1, '#b8b2a4').r(1, 14, 14, 1, '#e4e0d6'); for (const x of [3, 7, 11]) p.r(x, 7, 2, 6, '#f4f0e6').r(x + 1, 7, 1, 6, '#d0cabc'); };
  IC.ui_ranch = (p) => { p.r(1, 6, 14, 2, W1).r(1, 10, 14, 2, W1).r(1, 6, 14, 1, W3); for (const x of [2, 7, 12]) p.r(x, 3, 2, 11, W2).r(x, 3, 2, 1, W3); p.el(8, 14, 6, 1, '#68b858'); };
  IC.ui_bridge = (p) => { p.r(0, 11, 16, 4, '#58a8e0').r(0, 12, 16, 1, '#88c8f0').r(1, 7, 14, 3, W1).r(1, 7, 14, 1, W3); for (let x = 2; x < 15; x += 3) p.r(x, 7, 1, 3, W2); p.r(1, 4, 1, 4, W2).r(14, 4, 1, 4, W2).r(1, 4, 14, 1, W2); };
  IC.ui_hand = (p) => { p.r(6, 3, 2, 7, '#ffd9bc').r(8, 5, 2, 5, '#ffd9bc').r(10, 6, 2, 4, '#ffd9bc').r(4, 7, 2, 4, '#ffd9bc').r(4, 9, 8, 4, '#ffd9bc').r(5, 13, 6, 1, '#e8b898').r(6, 3, 1, 1, '#fff0e0'); };
  // —— 第二批界面小图标：替换掉文字里所有的 emoji ——
  IC.ui_fox = (p) => { p.r(2, 2, 3, 4, '#e8742c').r(11, 2, 3, 4, '#e8742c').r(3, 3, 1, 2, '#3a2a26').r(12, 3, 1, 2, '#3a2a26').r(3, 5, 10, 5, '#f08838').r(4, 10, 8, 2, '#f08838').r(5, 9, 6, 4, '#fff4e4').r(6, 13, 4, 1, '#fff4e4').r(7, 12, 2, 1, '#2a2226').r(4, 7, 2, 1, '#2a2226').r(10, 7, 2, 1, '#2a2226'); };
  IC.ui_dog = (p) => { p.r(2, 3, 3, 6, '#7a4a2c').r(11, 3, 3, 6, '#7a4a2c').r(4, 3, 8, 8, '#c8854a').r(5, 9, 6, 4, '#f4e0c4').r(7, 9, 2, 2, '#2a2226').r(5, 6, 2, 2, '#2a2226').r(9, 6, 2, 2, '#2a2226').p(5, 6, '#ffffff').p(9, 6, '#ffffff').r(7, 12, 2, 2, '#e8607a'); };
  IC.ui_boar = (p) => { p.r(2, 4, 3, 3, '#5a4034').r(11, 4, 3, 3, '#5a4034').r(3, 5, 10, 7, '#7a5a48').r(5, 9, 6, 4, '#a08070').r(6, 10, 1, 2, '#3a2a26').r(9, 10, 1, 2, '#3a2a26').r(4, 7, 2, 1, '#2a2226').r(10, 7, 2, 1, '#2a2226').r(3, 11, 1, 3, '#fff4e4').r(12, 11, 1, 3, '#fff4e4'); };
  IC.ui_crow = (p) => { p.el(8, 8, 5, 4.5, '#34343e').r(4, 4, 5, 4, '#34343e').r(1, 6, 3, 2, '#f0b030').p(6, 5, '#ffffff').r(10, 6, 4, 3, '#4a4a58').r(12, 9, 3, 2, '#24242c').r(7, 12, 1, 2, '#f0b030').r(9, 12, 1, 2, '#f0b030'); };
  IC.ui_heart = (p) => { p.r(3, 4, 4, 2, '#f0506a').r(9, 4, 4, 2, '#f0506a').r(2, 5, 12, 4, '#f0506a').r(3, 9, 10, 2, '#f0506a').r(5, 11, 6, 2, '#f0506a').r(7, 13, 2, 1, '#f0506a').r(4, 5, 2, 2, '#ffb0c0'); };
  IC.ui_star = (p) => { p.r(7, 2, 2, 12, '#f8c830').r(2, 6, 12, 3, '#f8c830').r(5, 4, 6, 7, '#f8c830').r(4, 10, 3, 3, '#f8c830').r(9, 10, 3, 3, '#f8c830').r(3, 12, 2, 2, '#f8c830').r(11, 12, 2, 2, '#f8c830').r(7, 5, 2, 3, '#fff0a0'); };
  IC.ui_alert = (p) => { p.r(7, 1, 2, 2, '#f0b030').r(6, 3, 4, 3, '#f0b030').r(5, 6, 6, 3, '#f0b030').r(4, 9, 8, 3, '#f0b030').r(2, 12, 12, 2, '#f0b030').r(7, 5, 2, 4, '#3a2a26').r(7, 10, 2, 2, '#3a2a26'); };
  IC.ui_gift = (p) => { p.r(2, 6, 12, 3, '#f0607a').r(3, 9, 10, 5, '#e84a68').r(7, 6, 2, 8, '#f8d040').r(5, 3, 2, 3, '#f8d040').r(9, 3, 2, 3, '#f8d040').r(6, 4, 4, 2, '#f8d040').r(3, 6, 2, 1, '#ffa0b4'); };
  IC.ui_chest = (p) => { p.r(2, 4, 12, 4, '#b07840').r(2, 8, 12, 6, '#8b5a2b').r(2, 7, 12, 1, '#5a3d2b').r(3, 5, 10, 1, '#d0a060').r(7, 7, 2, 3, '#f8d040').r(2, 4, 1, 10, '#5a3d2b').r(13, 4, 1, 10, '#5a3d2b'); };
  IC.ui_medal = (p) => { p.r(4, 1, 3, 6, '#4a86d8').r(9, 1, 3, 6, '#e0584a').el(8, 10, 4.5, 4.5, '#f8c830').el(8, 10, 2.8, 2.8, '#fff0a0').r(7, 9, 2, 3, '#d89a20'); };
  IC.ui_hit = (p) => { p.r(7, 1, 2, 4, '#f8c830').r(7, 11, 2, 4, '#f8c830').r(1, 7, 4, 2, '#f8c830').r(11, 7, 4, 2, '#f8c830').r(3, 3, 2, 2, '#f08838').r(11, 3, 2, 2, '#f08838').r(3, 11, 2, 2, '#f08838').r(11, 11, 2, 2, '#f08838').r(6, 6, 4, 4, '#fff4c0'); };
  IC.ui_tent = (p) => { p.r(7, 2, 2, 2, '#e0584a').r(6, 4, 4, 2, '#e0584a').r(5, 6, 6, 2, '#e0584a').r(4, 8, 8, 2, '#e0584a').r(3, 10, 10, 2, '#e0584a').r(2, 12, 12, 2, '#c8443c').r(7, 8, 2, 6, '#3a2a26').r(6, 11, 4, 3, '#3a2a26').r(7, 4, 1, 4, '#f8a090'); };
  IC.ui_talk = (p) => { p.r(3, 3, 10, 7, '#fffaf0').r(2, 4, 12, 5, '#fffaf0').r(4, 10, 3, 2, '#fffaf0').r(4, 12, 1, 1, '#fffaf0').r(5, 6, 1, 1, '#5a3d2b').r(8, 6, 1, 1, '#5a3d2b').r(11, 6, 1, 1, '#5a3d2b').r(3, 2, 10, 1, '#8b5a2b').r(3, 10, 1, 1, '#8b5a2b').r(7, 10, 6, 1, '#8b5a2b'); };
  IC.ui_lock = (p) => { p.r(5, 2, 6, 1, '#9aa0ac').r(4, 3, 2, 5, '#9aa0ac').r(10, 3, 2, 5, '#9aa0ac').r(3, 7, 10, 7, '#f0b030').r(3, 13, 10, 1, '#c88a20').r(7, 9, 2, 3, '#5a3d2b').r(4, 8, 8, 1, '#ffd870'); };
  IC.ui_check = (p) => { p.el(8, 8, 6.5, 6.5, '#58b858').r(4, 8, 2, 2, '#ffffff').r(5, 9, 2, 2, '#ffffff').r(6, 10, 2, 2, '#ffffff').r(8, 8, 2, 2, '#ffffff').r(9, 6, 2, 3, '#ffffff').r(10, 5, 2, 2, '#ffffff'); };
  IC.ui_door = (p) => { p.r(4, 2, 8, 12, '#8b5a2b').r(5, 3, 6, 11, '#b07840').r(5, 3, 6, 1, '#d0a060').r(6, 5, 4, 3, '#8b5a2b').r(6, 10, 4, 3, '#8b5a2b').r(9, 8, 1, 2, '#f8d040'); };
  IC.ui_shield = (p) => { p.r(3, 2, 10, 7, '#4a86d8').r(4, 9, 8, 2, '#4a86d8').r(5, 11, 6, 2, '#4a86d8').r(7, 13, 2, 1, '#4a86d8').r(3, 2, 5, 7, '#6aa0e8').r(4, 9, 4, 2, '#6aa0e8').r(5, 11, 3, 2, '#6aa0e8').r(7, 4, 2, 7, '#fffaf0').r(5, 6, 6, 2, '#fffaf0'); };
  IC.ui_clock = (p) => { p.el(8, 9, 5.5, 5.5, '#e0584a').el(8, 9, 4, 4, '#fffaf0').r(3, 2, 3, 2, '#f0b030').r(10, 2, 3, 2, '#f0b030').r(7, 6, 1, 4, '#3a2a26').r(8, 9, 3, 1, '#3a2a26').r(4, 14, 2, 1, '#8b5a2b').r(10, 14, 2, 1, '#8b5a2b'); };
  IC.ui_paw = (p) => { p.r(3, 4, 2, 3, '#8b5a2b').r(6, 2, 2, 3, '#8b5a2b').r(9, 2, 2, 3, '#8b5a2b').r(12, 4, 2, 3, '#8b5a2b').r(5, 8, 7, 5, '#8b5a2b').r(4, 9, 9, 3, '#8b5a2b').r(6, 9, 2, 1, '#b07840'); };
  IC.ui_sprout = (p) => { p.r(7, 7, 2, 6, '#58a848').r(3, 4, 4, 3, '#78c858').r(4, 3, 2, 1, '#78c858').r(9, 5, 4, 3, '#58b858').r(10, 4, 2, 1, '#58b858').r(4, 13, 8, 2, '#8b5a2b').r(4, 4, 2, 1, '#b0e890'); };
  IC.ui_party = (p) => { p.r(2, 12, 3, 2, '#f0b030').r(3, 9, 3, 3, '#f0b030').r(5, 7, 3, 3, '#f8d040').r(7, 5, 2, 3, '#f8d040').p(10, 3, '#e0584a').p(12, 6, '#4a86d8').p(13, 2, '#58b858').p(11, 9, '#f0607a').p(8, 2, '#4a86d8').p(14, 10, '#f8d040').r(4, 10, 1, 2, '#e0584a').r(6, 8, 1, 2, '#e0584a'); };
  IC.ui_feed = (p) => { p.r(7, 6, 2, 9, '#c8a040').r(5, 2, 2, 3, '#f0c850').r(9, 2, 2, 3, '#f0c850').r(4, 5, 2, 3, '#f0c850').r(10, 5, 2, 3, '#f0c850').r(7, 1, 2, 3, '#f8d870').r(5, 8, 2, 3, '#e0b040').r(9, 8, 2, 3, '#e0b040'); };
  IC.ui_lang = (p) => { p.el(8, 8, 6.5, 6.5, '#4a86d8').el(8, 8, 5, 5, '#8ac0f0').r(7, 2, 2, 12, '#4a86d8').r(2, 7, 12, 2, '#4a86d8').r(4, 4, 8, 1, '#4a86d8').r(4, 11, 8, 1, '#4a86d8').r(3, 4, 3, 3, '#78c858').r(9, 9, 3, 3, '#78c858'); };
  IC.ui_swap = (p) => { p.r(3, 4, 8, 2, '#5a3d2b').r(10, 2, 2, 6, '#5a3d2b').r(12, 4, 1, 2, '#5a3d2b').r(5, 10, 8, 2, '#5a3d2b').r(4, 8, 2, 6, '#5a3d2b').r(3, 10, 1, 2, '#5a3d2b'); };
  IC.ui_pin = (p) => { p.el(8, 6, 4, 4, '#e0584a').el(7, 5, 1.5, 1.5, '#f8a090').r(7, 9, 2, 2, '#b03c34').ln(8, 11, 8, 14, MT2); };

  /* ---------- 界面边框：九宫格像素框，放大 3 倍后交给 CSS 的 border-image ---------- */
  // v3 皮肤「柔光晨岛」：奶油底 + 1 像素梅紫描边 + 大圆角 + 底下一条浅阴影，不再用木纹斜面
  const INK = '#4a3448';
  const FRAMES = {
    paper: [INK, '#fff8ec', '#f0e2d2', 1], wood: [INK, '#f6e6d0', '#e6cfb2', 1],
    slot: ['#dccab8', '#f6ecdf', '#ebdccb', 0], slotsel: ['#e0607e', '#ffe6ec', '#f8c4d0', 0],
    btn: [INK, '#fff8ec', '#ead8c4', 2], btng: [INK, '#7cc47a', '#5ea65e', 2], btnp: [INK, '#e0607e', '#c04866', 2], btnr: [INK, '#ffe4de', '#f0c0b6', 2],
    dark: ['#2e2033', '#4a3448', '#3a2838', 1], green: [INK, '#f4fbea', '#dcefc8', 1], night: ['#1a1024', '#3c2a4e', '#2a1c38', 1], red: [INK, '#e0607e', '#c04866', 1],
    tab: ['#cdb8a6', '#f6ecdf', '#e6d6c4', 1], gold: [INK, '#ffe9a0', '#f0c850', 2],
    berry: [INK, '#e0607e', '#c04866', 2], plank: ['#2e2033', '#4a3448', '#3a2838', 1], sock: ['#dccab8', '#efe2d2', '#e4d4c0', 0],
  };
  const frameURL = {};
  G.frame = function (k) {
    if (frameURL[k]) return frameURL[k];
    const [out, fill, lo, lip] = FRAMES[k], p = new P(12, 12);
    p.r(0, 0, 12, 12, out).r(1, 1, 10, 10, fill);
    if (lip) p.r(1, 11 - lip, 10, lip, lo); else p.r(1, 10, 10, 1, lo);
    // 圆角：每个角挖掉 3 个像素，再补一个描边像素
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [11, 0], [10, 0], [11, 1], [0, 11], [1, 11], [0, 10], [11, 11], [10, 11], [11, 10]]) p.clr(x, y, 1, 1);
    for (const [x, y] of [[1, 1], [10, 1], [1, 10], [10, 10]]) p.r(x, y, 1, 1, out);
    const c = mk(36, 36), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(p.c, 0, 0, 36, 36);
    return (frameURL[k] = c.toDataURL());
  };
  G.FRAMES = Object.keys(FRAMES);
  // 圆形像素按钮（行动键、手套、关闭）：24×24 的像素圆，放大 4 倍
  const DISCS = { berry: ['#4a3448', '#e0607e', '#ff9ab2', '#c04866'], teal: ['#4a3448', '#5cc8c0', '#a8f0e8', '#3aa8a0'], cream: ['#4a3448', '#fff8ec', '#ffffff', '#ead8c4'], red: ['#4a3448', '#ec6a5a', '#ffa89a', '#c84a3c'], green: ['#4a3448', '#7cc47a', '#b4e8a8', '#5ea65e'] };
  const discURL = {};
  G.disc = function (k) {
    if (discURL[k]) return discURL[k];
    const [out, fill, hi, lo] = DISCS[k], N = 24, c = mk(N, N + 3), g = c.getContext('2d');
    const dot = (cx, cy, r, col) => { g.fillStyle = col; for (let y = 0; y < N + 3; y++) for (let x = 0; x < N; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) g.fillRect(x, y, 1, 1); };
    dot(12, 14.5, 12, 'rgba(74,52,72,0.3)'); // 底下的影子
    dot(12, 12, 12, out); dot(12, 12.6, 10.6, lo); dot(12, 11.4, 10.4, fill);
    g.fillStyle = hi; g.fillRect(6, 4, 5, 2); g.fillRect(4, 6, 2, 4); g.fillRect(5, 5, 2, 2);
    const big = mk(N * 4, (N + 3) * 4), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, N * 4, (N + 3) * 4);
    return (discURL[k] = big.toDataURL());
  };
  G.DISCS = Object.keys(DISCS);
  const sprURL = new WeakMap();
  G.url = (c) => { let u = sprURL.get(c); if (!u) sprURL.set(c, (u = c.toDataURL())); return u; };

  G.icon = function (id) {
    if (icons[id]) return icons[id];
    let c;
    if (G.furn[id]) {
      c = mk(16, 16); const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.drawImage(G.furn[id], 0, 0, 16, 24, 2.5, 0, 11, 16);
    } else {
      const p = new P(16, 16);
      (IC[id] || ((p) => p.r(4, 4, 8, 8, '#f0f')))(p);
      c = p.outline().c;
    }
    return (icons[id] = c);
  };
  G.iconURL = (id) => urls[id] || (urls[id] = (G.furn[id] ? bigFurn(id) : G.icon(id)).toDataURL());
  function bigFurn(id) { return G.furn[id]; }

  /* ================= 地面小物件 ================= */
  G.misc = {};
  { const p = new P(5, 5); p.r(1, 0, 3, 5, '#8a8a92').r(0, 1, 5, 3, '#8a8a92').r(1, 1, 2, 2, '#c8c8d0'); G.misc.pebble = p.outline().c; }
  (function () {
    const M = G.misc;
    let p = new P(16, 16); p.el(8, 11, 6.5, 4.5, '#a9a6b8').el(9, 7.5, 3.4, 2.6, '#a9a6b8').el(6.5, 9.6, 4.2, 2.6, '#c9c6d6').el(8.6, 6.8, 2.2, 1.4, '#c9c6d6').el(11, 12.6, 3, 1.6, '#7c7892').r(4, 13, 8, 2, '#7c7892').p(5, 9, '#eceaf4').p(6, 8, '#eceaf4').p(8, 6, '#eceaf4').ln(9, 10, 10, 12, '#7c7892').r(3, 11, 3, 2, '#6cb868').p(4, 10, '#9be08a').p(5, 12, '#4f9e5a'); M.rock = p.outline('#3d3350').c;
    p = new P(16, 16); p.ln(8, 8, 3, 3, '#5a4a30').ln(8, 8, 13, 3, '#5a4a30').ln(8, 8, 3, 13, '#5a4a30').ln(8, 8, 13, 13, '#5a4a30').el(8, 8, 2, 2, '#3a2a1a').p(8, 7, '#fff8b0'); M.dig = p.c;
    p = new P(16, 16); IC.weed(p); M.weed = p.outline('#1f4a40').c;
    p = new P(16, 16); p.el(8, 12, 6.5, 3, '#7a8088').el(5, 10.5, 3, 2.4, '#9aa0a8').el(11, 10, 3.2, 2.6, '#a8aeb6').el(8, 7.6, 2.8, 2.2, '#b8bec6').p(4, 9, '#d8dce0').p(10, 8, '#e0e4e8').p(7, 6, '#e8ecf0').r(2, 13, 3, 1, '#5a6068').r(12, 13, 2, 1, '#5a6068').p(3, 12, '#6a9a44').p(13, 11, '#6a9a44'); M.rub = p.outline().c;
    p = new P(16, 16); IC.mush(p); M.mush = p.outline().c;
    // 公告板
    p = new P(24, 28); p.r(3, 14, 2, 13, W2).r(19, 14, 2, 13, W2).r(1, 4, 22, 14, W1).r(2, 5, 20, 12, '#e8dcc0').r(0, 2, 24, 3, '#c85a4a').r(4, 7, 6, 5, '#ffffff').r(12, 7, 7, 4, '#fff0a0').r(6, 13, 8, 3, '#c8e8f8').p(7, 7, '#e84030').p(15, 7, '#e84030'); M.board = p.outline().c;
    // 公共工作台
    p = new P(24, 24); p.r(1, 11, 22, 4, W1).r(1, 11, 22, 1, W3).r(2, 15, 3, 8, W2).r(19, 15, 3, 8, W2).r(5, 19, 14, 1, W2).r(4, 7, 6, 4, MT2).r(5, 5, 3, 2, MT).ln(13, 10, 18, 5, W2).r(17, 3, 4, 3, MT).r(11, 9, 2, 2, '#e85a5a'); M.wbench = p.outline().c;
    // 喷泉（广场）
    p = new P(32, 32); p.el(16, 24, 14, 6.5, '#a0a4ac').el(16, 23, 12, 4.5, '#58b0e8').el(16, 22.5, 9, 3, '#88ccf4').r(14, 10, 4, 13, '#c0c4cc').el(16, 11, 6, 2.5, '#c0c4cc').el(16, 10.5, 4.5, 1.5, '#58b0e8').r(15, 4, 2, 6, '#c8ecff'); M.fount = p.outline().c;
    p = new P(16, 24); FU.bench(p); M.bench = p.outline().c;
    // 路灯
    p = new P(16, 40); p.r(7, 12, 2, 26, '#4a4a58').r(5, 37, 6, 2, '#3a3a44').r(4, 4, 8, 8, '#fff0a0').r(3, 3, 10, 2, '#4a4a58').r(4, 11, 8, 1, '#4a4a58').r(6, 1, 4, 2, '#4a4a58').r(6, 6, 2, 3, '#ffffff'); M.lamp = p.outline().c;
    // 浮标 / 感叹号 / 影子
    p = new P(8, 8); p.r(2, 1, 4, 3, '#e83838').r(2, 4, 4, 2, '#ffffff').p(3, 2, '#ff8888'); M.bobber = p.outline().c;
    p = new P(16, 8); p.g.fillStyle = 'rgba(0,0,0,0.22)'; p.g.beginPath(); p.g.ellipse(8, 4, 6, 2.5, 0, 0, 7); p.g.fill(); M.shadow = p.c;
    // 鱼影
    M.fish = [];
    for (let s = 1; s <= 3; s++) {
      const w = 8 + s * 6, pp = new P(w + 6, 12);
      pp.el((w + 6) / 2 - 2, 6, w / 2 - 1, 1.5 + s * 0.9, '#14304e');
      pp.r(w - 1, 6 - s - 1, 2, s * 2 + 2, '#14304e').r(w + 1, 6 - s - 2, 2, s * 2 + 4, '#14304e');
      M.fish.push(pp.c);
    }
    p = new P(8, 8); p.r(3, 1, 1, 6, '#3a4a5a').r(4, 2, 1, 5, '#3a4a5a').r(5, 4, 1, 3, '#3a4a5a').r(2, 4, 1, 3, '#3a4a5a'); M.fin = p.c;
    // 作物生长阶段
    M.crop = {};
    for (const k in D.CROPS) {
      const col = D.CROPS[k].col, arr = [];
      let q = new P(16, 16); q.p(7, 12, '#d8c8a0').p(9, 13, '#d8c8a0').p(6, 14, '#d8c8a0'); arr.push(q.c);
      q = new P(16, 16); q.r(8, 10, 1, 4, '#58a848').el(6.5, 9.5, 1.8, 1.2, '#68c058').el(10.5, 9, 1.8, 1.2, '#68c058'); arr.push(q.outline().c);
      q = new P(16, 16); q.r(8, 7, 1, 7, '#48983c').el(5.5, 9, 2.5, 1.6, '#58a848').el(11, 8, 2.5, 1.6, '#68c058').el(8.5, 5.5, 2.5, 2, '#68c058'); arr.push(q.outline().c);
      q = new P(16, 16); q.r(8, 6, 1, 8, '#48983c').el(5, 8, 3, 1.8, '#58a848').el(11.5, 7, 3, 1.8, '#68c058').el(8.5, 4, 2.5, 2, '#68c058');
      if (k === 'corn') q.el(8.5, 8, 2, 4, col); else if (k === 'turnip' || k === 'carrot') q.el(8.5, 12.5, 3.5, 2.2, col); else q.el(5.5, 11.5, 2.5, 2.5, col).el(11, 11, 2.5, 2.5, col).el(8.5, 13, 2, 2, col);
      arr.push(q.outline().c);
      M.crop[k] = arr;
    }
    // 花（种在地上的样子）
    M.flower = {};
    for (const id of D.FLOWERS) { const q = new P(16, 16); IC[id](q); M.flower[id] = q.outline().c; }
    // 贝壳
    M.shell = {};
    for (const id of D.SHELLS) M.shell[id] = G.icon(id);
  })();

  /* ================= 建筑 ================= */
  G.house = function (roof, lit) {
    const key = 'h' + roof + (lit ? 1 : 0);
    if (G.misc[key]) return G.misc[key];
    const p = new P(56, 64), rd = shade(roof, 0.78), rl = shade(roof, 1.18);
    // 墙 (48x32, 底对齐)
    p.r(4, 30, 48, 32, '#f6ead0').r(4, 58, 48, 4, '#c8b090').r(4, 30, 2, 32, '#b08858').r(50, 30, 2, 32, '#b08858').r(4, 44, 48, 2, '#b08858');
    // 门
    p.r(22, 44, 12, 18, '#9a5a30').r(23, 45, 10, 17, '#b8733c').r(27, 45, 1, 17, '#9a5a30').p(31, 54, '#f0c030').r(21, 43, 14, 2, '#7a4a20');
    // 窗
    for (const x of [8, 38]) p.r(x, 47, 10, 9, '#7a4a20').r(x + 1, 48, 8, 7, lit ? '#ffe888' : '#a8d8f0').r(x + 4, 48, 1, 7, '#7a4a20').r(x + 1, 51, 8, 1, '#7a4a20').r(x - 1, 56, 12, 2, '#d8c0a0');
    // 屋顶
    for (let y = 0; y < 26; y++) { const w = 12 + y * 0.7; p.r(Math.round(28 - w - 1), 6 + y, Math.round(w * 2 + 2), 1, y % 6 === 5 ? rd : roof); }
    p.r(0, 30, 56, 3, rd).r(15, 6, 26, 2, rl);
    p.r(38, 2, 6, 10, '#b86a50').r(37, 1, 8, 2, '#8a4a38');
    return (G.misc[key] = p.outline().c);
  };
  G.lot = (function () { const p = new P(48, 40); p.r(2, 12, 44, 26, '#b89868').r(4, 14, 40, 22, '#c8a878'); for (let i = 0; i < 14; i++) p.p(6 + ((i * 37) % 36), 16 + ((i * 23) % 18), '#a88858'); p.r(22, 12, 2, 14, W2).r(14, 4, 18, 10, '#f4ead4').r(14, 4, 18, 1, W2).r(14, 13, 18, 1, W2).r(17, 7, 12, 1, '#c85a4a').r(17, 10, 8, 1, '#8a7a5c'); return p.outline().c; })();
  // 帐篷：开荒时住的地方（和小屋占同一块地）
  G.tent = function (col, lit) {
    const key = 't' + col + (lit ? 1 : 0);
    if (G.misc[key]) return G.misc[key];
    const p = new P(56, 46), d = shade(col, 0.74), l = shade(col, 1.18), cv = '#f4ead0';
    p.ln(9, 30, 1, 42, '#c8b890').ln(46, 30, 54, 42, '#c8b890').r(0, 41, 2, 4, W2).r(54, 41, 2, 4, W2);
    for (let y = 0; y < 34; y++) {
      const w = 2 + y * 0.7, x0 = Math.round(28 - w), ww = Math.round(w * 2);
      p.r(x0, 10 + y, ww, 1, y % 9 === 8 ? d : col).r(x0, 10 + y, Math.max(1, Math.round(w * 0.3)), 1, d).r(Math.round(28 + w * 0.62), 10 + y, Math.max(1, Math.round(w * 0.38)), 1, l);
    }
    for (let y = 0; y < 22; y++) { const w = 1 + y * 0.34; p.r(Math.round(28 - w), 22 + y, Math.round(w * 2), 1, lit ? '#ffd870' : '#4a3428'); }
    if (lit) for (let y = 6; y < 22; y++) { const w = y * 0.2; p.r(Math.round(28 - w), 22 + y, Math.max(1, Math.round(w * 2)), 1, '#fff0b0'); }
    p.ln(28, 22, 20, 43, cv).ln(27, 22, 19, 43, cv).ln(28, 22, 36, 43, cv).ln(29, 22, 37, 43, cv);
    p.r(4, 44, 48, 2, d).r(27, 3, 2, 8, W2).r(29, 3, 6, 4, '#fdf6e6').r(29, 4, 6, 1, '#e85a4a');
    return (G.misc[key] = p.outline().c);
  };
  G.shop = function (lit) {
    const key = 'shop' + (lit ? 1 : 0); if (G.misc[key]) return G.misc[key];
    const p = new P(88, 76);
    p.r(4, 26, 80, 48, '#f8e8c8').r(4, 70, 80, 4, '#c8a878').r(4, 26, 3, 48, '#a87848').r(81, 26, 3, 48, '#a87848');
    p.r(36, 50, 16, 24, '#7a4a20').r(37, 51, 14, 23, '#c88848').r(38, 52, 12, 10, lit ? '#ffe888' : '#a8d8f0').p(48, 66, '#f0c030');
    for (const x of [9, 57]) p.r(x, 48, 22, 16, '#7a4a20').r(x + 1, 49, 20, 14, lit ? '#ffe888' : '#a8d8f0').r(x + 10, 49, 1, 14, '#7a4a20').r(x - 1, 64, 24, 2, '#d8c0a0');
    p.el(15, 58, 3, 3, '#e83838').el(23, 58, 3, 3, '#f89828').r(61, 54, 6, 8, '#c8914a').r(70, 52, 5, 10, '#58a8d8');
    for (let x = 0; x < 88; x += 8) p.r(x, 34, 8, 10, (x / 8) % 2 ? '#ffffff' : '#e85a5a').r(x, 44, 8, 2, (x / 8) % 2 ? '#e0e0e0' : '#c84848');
    for (let y = 0; y < 22; y++) { const w = 30 + y * 0.65; p.r(Math.round(44 - w), 12 + y, Math.round(w * 2), 1, y % 5 === 4 ? '#3a8a5a' : '#4aa870'); }
    p.r(30, 2, 28, 16, '#fff8e0').r(30, 2, 28, 1, '#a87848').r(30, 17, 28, 1, '#a87848').r(30, 2, 1, 16, '#a87848').r(57, 2, 1, 16, '#a87848');
    p.el(40, 10, 3.5, 3.5, '#e84868').el(46, 11, 3, 3, '#d03858').r(41, 4, 4, 2, '#58a848').p(39, 9, '#ff98a8');
    return (G.misc[key] = p.outline().c);
  };
  G.museum = function (lit) {
    const key = 'mus' + (lit ? 1 : 0); if (G.misc[key]) return G.misc[key];
    const p = new P(120, 84);
    p.r(6, 34, 108, 48, '#e8e4dc').r(6, 78, 108, 4, '#b8b4a8').r(2, 30, 116, 5, '#c8c4b8');
    for (let y = 0; y < 22; y++) { const w = 58 - y * 2.5; if (w > 0) p.r(Math.round(60 - w), 29 - y, Math.round(w * 2), 1, y === 0 ? '#a8a498' : '#d8d4c8'); }
    p.el(60, 20, 6, 6, '#b8b4a8').el(60, 20, 4, 4, '#8ab4e0');
    for (const x of [10, 26, 86, 102]) p.r(x, 36, 8, 42, '#f8f4ec').r(x, 36, 2, 42, '#ffffff').r(x + 6, 36, 2, 42, '#c8c4b8').r(x - 1, 35, 10, 2, '#b8b4a8').r(x - 1, 76, 10, 2, '#b8b4a8');
    p.r(50, 52, 20, 30, '#5a3a28').r(51, 53, 18, 29, '#7a5238').r(60, 53, 1, 29, '#5a3a28').p(58, 68, '#f0c030').p(62, 68, '#f0c030').el(60, 51, 10, 5, '#5a3a28').el(60, 52, 8, 3, lit ? '#ffe888' : '#a8d8f0');
    for (const x of [38, 74]) p.r(x, 44, 8, 22, '#6a5aa8').r(x, 44, 8, 2, '#8878c8').p(x + 3, 54, '#f0c030').p(x + 4, 54, '#f0c030').r(x + 3, 52, 2, 1, '#f0c030').r(x + 3, 56, 2, 1, '#f0c030');
    return (G.misc[key] = p.outline().c);
  };

  /* 立绘（对话头像） */
  G.portrait = function (opts) {
    const f = drawChar(opts, 0, 0), c = mk(16, 18), g = c.getContext('2d');
    g.drawImage(f, 0, 0, 16, 18, 0, 0, 16, 18);
    return c.toDataURL();
  };

  /* ================= 牧场与野外：动物 / 狐狸 / 狼 / 设施 ================= */
  IC.egg = (p) => { p.el(8, 9, 4, 5, '#fbf3e0').el(6.5, 7, 1.5, 2, '#ffffff').el(9.5, 11.5, 2, 1.5, '#ecdcbc'); };
  IC.wool = (p) => { p.el(8, 9.5, 6, 4.5, '#f4f0e8').el(5, 7, 2.5, 2.5, '#ffffff').el(10, 7, 3, 2.5, '#ffffff').el(8, 12, 3, 1.5, '#dcd4c4'); };
  IC.milk = (p) => { p.r(5, 5, 6, 9, '#f8f8fc').r(6, 2, 4, 3, '#f8f8fc').r(6, 1, 4, 1, '#4a8fd8').r(5, 8, 6, 3, '#4a8fd8').r(5, 13, 6, 1, '#d0d4e0').p(6, 6, '#ffffff'); };
  IC.feed = (p) => { p.r(3, 5, 10, 9, '#d8b070').r(3, 5, 10, 2, '#b88848').r(4, 13, 8, 1, '#b88848').ln(5, 4, 4, 1, '#e8d068').ln(8, 4, 8, 1, '#f0d878').ln(11, 4, 12, 1, '#e8d068').el(8, 9.5, 2, 2, '#f0d878'); };
  IC.gong = (p) => { p.r(2, 2, 12, 1, W2).r(2, 2, 1, 12, W2).r(13, 2, 1, 12, W2).ln(5, 3, 5, 5, '#888').ln(10, 3, 10, 5, '#888').el(7.5, 9, 4.5, 4.5, '#e8b030').el(7.5, 9, 2.5, 2.5, '#f8d860').el(7.5, 9, 1, 1, '#c88818'); };
  IC.tuft = (p) => { p.el(8, 9, 5, 4, '#7a8090').el(6, 7, 2.5, 2, '#9aa0b0').el(10.5, 10.5, 2.5, 2, '#5a6070').p(4, 11, '#9aa0b0').p(12, 6, '#9aa0b0'); };

  G.mob = {};
  (function () {
    const set = (k, w, h, anims) => {
      const o = { w, h, r: {}, l: {}, fr: {}, fl: {} };
      for (const a in anims) {
        o.r[a] = anims[a].map((fn) => { const p = new P(w, h); fn(p); return p.outline().c; });
        o.l[a] = o.r[a].map(flip);
        // 被打中时的闪白帧
        o.fr[a] = o.r[a].map((c) => { const q = mk(w, h), g = q.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); return q; });
        o.fl[a] = o.fr[a].map(flip);
      }
      G.mob[k] = o;
    };
    // 四条腿：ph 0..3 一个步态循环
    const legs = (p, xs, y, h, col, ph, run) => {
      const A = run ? [[2, -2], [0, 0], [-2, 2], [0, 0]] : [[1, -1], [0, 0], [-1, 1], [0, 0]], lift = [0, 1, 0, 1];
      xs.forEach((x, i) => { const o = A[ph][i % 2], hh = h - (run && i % 2 === (ph >> 1) ? lift[ph] : 0); p.r(x + o, y, 2, hh, col); });
    };
    /* 小鸡 */
    const chick = (ph, peck, flap) => (p) => {
      const W0 = '#fdfaf2', SH = '#e4dccc', hy = peck ? 3 : 0, hx = peck ? 1 : 0;
      p.r(1, 4 - (flap ? 1 : 0), 2, 4, W0).p(0, 3 - (flap ? 1 : 0), W0);
      p.el(5.5, 7.5, 3.6, 3, W0).el(5, 8.5, 2.2, 1.4, SH);
      if (flap) p.el(5, 5, 2.5, 1.6, SH);
      p.el(9 + hx, 4.5 + hy, 2, 2.1, W0).r(8 + hx, 1 + hy, 2, 1, '#e83838').p(9 + hx, 2 + hy, '#e83838').p(11 + hx, 5 + hy, '#f0a020').p(9 + hx, 4 + hy, OUT).p(10 + hx, 6 + hy, '#e83838');
      p.r(4 + (ph === 1 ? 1 : 0), 10, 1, 2, '#f0a020').r(7 - (ph === 1 ? 1 : 0), 10, 1, ph === 2 ? 1 : 2, '#f0a020');
    };
    set('chicken', 13, 13, { idle: [chick(0), chick(0, 1)], walk: [chick(0), chick(1), chick(0), chick(2)], run: [chick(1, 0, 1), chick(2, 0, 0)], sleep: [(p) => { p.el(6, 9.5, 4, 2.6, '#fdfaf2').el(5.5, 10.5, 2.5, 1.2, '#e4dccc').el(9, 8, 1.8, 1.6, '#fdfaf2').r(8, 6, 2, 1, '#e83838').p(11, 9, '#f0a020').r(9, 8, 1, 1, '#b8a898'); }] });
    /* 绵羊（shorn = 刚剪过毛） */
    const sheep = (ph, shorn, graze) => (p) => {
      const WO = '#f8f4ec', W2c = '#e0d8cc', FA = '#5a4a44', hy = graze ? 4 : 0, hx = graze ? 1 : 0;
      legs(p, [4, 6, 11, 13], 10, 4, FA, ph);
      if (shorn) p.el(8.5, 8, 5.5, 3, '#f0dcd0').el(8, 9, 3.5, 1.5, '#e0c8bc');
      else { p.el(8.5, 7, 6.5, 4.2, WO); for (const [x, y] of [[4, 4], [7, 3], [10, 3], [13, 5], [3, 8], [5, 10], [9, 10.5], [12, 10]]) p.el(x, y, 1.8, 1.6, WO); p.el(7, 9, 3.5, 1.5, W2c).p(5, 5, '#ffffff').p(9, 4, '#ffffff'); }
      p.el(15.5 + hx, 5.5 + hy, 2.2, 2.6, FA).p(13 + hx, 4 + hy, FA).p(16 + hx, 5 + hy, '#ffffff').p(17 + hx, 7 + hy, '#e8a8a0');
      if (!shorn) p.el(14.5 + hx, 3.5 + hy, 1.6, 1.2, WO);
    };
    set('sheep', 19, 15, { idle: [sheep(1), sheep(1, 0, 1)], walk: [0, 1, 2, 3].map((k) => sheep(k)), run: [0, 2].map((k) => sheep(k)), sleep: [(p) => { p.el(8.5, 9, 6.5, 3.6, '#f8f4ec'); for (const [x, y] of [[4, 6.5], [7, 5.5], [10, 5.5], [13, 7]]) p.el(x, y, 1.8, 1.5, '#f8f4ec'); p.el(15, 10, 2.2, 2, '#5a4a44').r(15, 10, 2, 1, '#3a2a24'); }] });
    set('sheep2', 19, 15, { idle: [sheep(1, 1), sheep(1, 1, 1)], walk: [0, 1, 2, 3].map((k) => sheep(k, 1)), run: [0, 2].map((k) => sheep(k, 1)), sleep: [(p) => { p.el(8.5, 10, 5.5, 2.8, '#f0dcd0').el(15, 10, 2.2, 2, '#5a4a44').r(15, 10, 2, 1, '#3a2a24'); }] });
    /* 奶牛 */
    const cow = (ph, graze) => (p) => {
      const WH = '#fbf8f2', BK = '#3a3238', hy = graze ? 4 : 0, hx = graze ? 1 : 0;
      p.ln(2, 6, 1, 11, WH).p(1, 12, BK);
      legs(p, [5, 7, 14, 16], 11, 5, WH, ph); p.r(5, 15, 2, 1, BK).r(14, 15, 2, 1, BK);
      p.el(10.5, 8, 8, 4.6, WH).el(7, 6.5, 2.8, 2.2, BK).el(13, 9.5, 2.4, 1.8, BK).el(11, 5, 1.5, 1, BK).el(10, 12, 2, 1, '#f4b8c0');
      p.el(19.5 + hx, 6 + hy, 2.6, 3, WH).r(19 + hx, 7 + hy, 3, 2, '#f4b8c0').p(19 + hx, 5 + hy, OUT).p(18 + hx, 3 + hy, '#e8d8b0').p(21 + hx, 3 + hy, '#e8d8b0').p(17 + hx, 4 + hy, BK).p(20 + hx, 8 + hy, '#c88890');
    };
    set('cow', 23, 17, { idle: [cow(1), cow(1, 1)], walk: [0, 1, 2, 3].map((k) => cow(k)), run: [0, 2].map((k) => cow(k)), sleep: [(p) => { p.el(10.5, 11, 8, 4, '#fbf8f2').el(7, 9.5, 2.8, 2, '#3a3238').el(13, 12, 2.4, 1.6, '#3a3238').el(19, 12, 2.6, 2.4, '#fbf8f2').r(19, 13, 3, 2, '#f4b8c0').r(18, 11, 2, 1, '#b8a898'); }] });
    /* 牧羊犬 */
    const dog = (ph, run, bark, sit) => (p) => {
      const BR = '#8a5a34', WH = '#f8f0e0', DK = '#5a3820', by = sit ? 1 : 0;
      p.ln(2, 6 + by, sit ? 2 : 0, sit ? 8 : 3 - (ph & 1), BR).p(sit ? 2 : 0, sit ? 9 : 2 - (ph & 1), WH);
      if (sit) p.r(4, 10, 2, 2, WH).r(9, 9, 2, 3, WH); else legs(p, [3, 5, 9, 11], 9, 3, WH, ph, run);
      p.el(7, 7 + by, 4.6, 2.6, BR).el(9.5, 8 + by, 2, 1.6, WH);
      const hy = bark ? -1 : 0;
      p.el(12.5, 4.5 + hy, 2.6, 2.5, BR).r(14, 5 + hy, 2, 2, WH).p(15, 5 + hy, OUT).p(13, 4 + hy, OUT).r(11, 1 + hy, 2, 2, DK).p(12, 6 + hy, WH);
      if (bark) p.p(15, 7 + hy, '#e85a6a');
    };
    set('dog', 17, 13, { idle: [dog(1, 0, 0, 1), dog(1, 0, 0, 1)], walk: [0, 1, 2, 3].map((k) => dog(k)), run: [0, 1, 2, 3].map((k) => dog(k, 1)), bark: [dog(1, 0, 1), dog(1)], sleep: [(p) => { p.el(7, 9.5, 5, 2.4, '#8a5a34').el(12, 9.5, 2.4, 2, '#8a5a34').r(13, 10, 3, 1, '#f8f0e0').r(11, 8, 2, 1, '#5a3820').p(2, 8, '#f8f0e0'); }] });
    /* 野猪：eat = 低头拱地 */
    const boar = (ph, mode) => (p) => {
      const BR = '#6e5244', B2 = '#4e3a30', LT = '#a08672', run = mode === 'run', eat = mode === 'eat', hy = eat ? 2 : 0;
      p.p(1, 6, B2).p(0, 5, B2);
      legs(p, [5, 7, 14, 16], 10, 4, B2, ph, run);
      p.el(11, 7, 7.5, 4, BR).el(10, 4.5, 5, 1.4, B2).el(12, 9.5, 4, 1.2, LT);
      p.el(19, 7 + hy, 3.4, 3, BR).r(20, 7 + hy, 4, 3, LT).p(23, 8 + hy, OUT).p(19, 6 + hy, OUT).r(21, 10 + hy, 1, 2, '#fff4e4').p(17, 3 + hy, B2).p(18, 4 + hy, B2);
      if (ph % 2 && !eat) p.p(9, 3, B2).p(12, 3, B2);
    };
    set('boar', 25, 15, { idle: [boar(1), boar(1, 'eat')], walk: [0, 1, 2, 3].map((k) => boar(k)), run: [0, 1, 2, 3].map((k) => boar(k, 'run')), eat: [boar(1, 'eat'), boar(3, 'eat')] });
    /* 乌鸦：fly = 扑翅，peck = 低头啄 */
    const crow = (wing, peck) => (p) => {
      const BK = '#2e2e38', B2 = '#444452';
      p.el(7, 7, 4.2, 2.8, BK).r(1, 6, 3, 2, BK).p(0, 5, BK);
      if (wing === 1) p.r(4, 1, 5, 5, B2).r(5, 0, 3, 2, B2); else if (wing === 2) p.r(4, 8, 6, 3, B2).r(5, 10, 4, 2, B2); else p.el(7, 7, 3, 1.6, B2);
      const hy = peck ? 3 : 0;
      p.el(11, 4.5 + hy, 2.2, 2.2, BK).r(13, 4 + hy, 2, 2, '#f0b030').p(11, 4 + hy, '#ffffff');
      if (!wing) p.r(6, 10, 1, 2, '#f0b030').r(8, 10, 1, 2, '#f0b030');
    };
    set('crow', 16, 13, { idle: [crow(0), crow(0, 1)], fly: [crow(1), crow(0), crow(2), crow(0)], peck: [crow(0, 1), crow(0)] });
    /* 狐狸：sneak = 压低身子蹑手蹑脚 */
    const fox = (ph, mode) => (p) => {
      const OR = '#e8782a', O2 = '#c85a18', WH = '#fbf4e8', DK = '#4a2a1c';
      const low = mode === 'sneak' ? 2 : 0, run = mode === 'run', ty = mode === 'sit' ? -2 : run ? -1 : low ? 1 : 0;
      p.el(3.5, 7 + ty + low, 3.6, 2.1, OR).el(1.5, 7 + ty + low, 1.6, 1.6, WH).el(4.5, 6.5 + ty + low, 1.5, 1, O2);
      if (mode === 'sit') p.r(7, 11, 2, 2, DK).r(12, 10, 2, 3, DK); else legs(p, [6, 8, 13, 15], 9 + low, 4 - low, DK, ph, run);
      p.el(10.5, 7.5 + low, 5.2, 2.5, OR).el(10, 6.5 + low, 3, 1, O2).el(12.5, 9 + low, 2.5, 1, WH);
      const hy = low + (mode === 'sit' ? -1 : 0);
      p.el(16.5, 5.5 + hy, 2.8, 2.4, OR).r(18, 6 + hy, 3, 2, WH).p(20, 6 + hy, OUT).p(17, 5 + hy, OUT).el(16, 7 + hy, 1.4, 1, WH);
      p.p(14, 2 + hy, OR).p(15, 3 + hy, OR).p(14, 3 + hy, DK).p(17, 2 + hy, OR).p(18, 3 + hy, OR).p(17, 3 + hy, DK);
    };
    set('fox', 22, 14, { idle: [fox(1, 'sit'), fox(1, 'sit')], walk: [0, 1, 2, 3].map((k) => fox(k)), sneak: [0, 1, 2, 3].map((k) => fox(k, 'sneak')), run: [0, 1, 2, 3].map((k) => fox(k, 'run')) });
    /* 狼：howl = 仰头嚎叫 */
    const wolf = (ph, mode) => (p) => {
      const GY = '#6e7484', G2 = '#4c5262', LT = '#b4bac8', run = mode === 'run', howl = mode === 'howl';
      p.el(3.5, 8 + (run ? -1 : 1), 3.6, 1.6, G2).p(0, 9 + (run ? -2 : 1), GY);
      legs(p, [6, 8, 17, 19], 10, 5, G2, ph, run);
      p.el(13, 8, 8, 3.6, GY).el(12, 6.5, 6, 1.6, G2).el(14, 10, 4, 1.3, LT).el(19, 7, 2.4, 2.6, GY);
      if (howl) { p.el(20.5, 4, 2.4, 3, GY).r(20, 0, 2, 3, GY).p(20, 0, OUT).p(21, 1, LT).p(19, 5, '#ffe060').p(18, 2, G2).p(22, 4, G2); }
      else { p.el(22, 5.5, 3, 2.6, GY).r(23, 6, 4, 2, LT).p(26, 6, OUT).p(22, 5, '#ffe060').p(23, 8, mode === 'snarl' ? '#ffffff' : LT).p(25, 8, mode === 'snarl' ? '#ffffff' : LT); p.p(20, 2, G2).p(21, 3, G2).p(23, 2, G2).p(24, 3, G2).p(20, 3, GY).p(23, 3, GY); }
    };
    set('wolf', 28, 16, { idle: [wolf(1, 'snarl'), wolf(1)], walk: [0, 1, 2, 3].map((k) => wolf(k)), run: [0, 1, 2, 3].map((k) => wolf(k, 'run')), howl: [wolf(1, 'howl'), wolf(1)] });
    /* 头顶的小表情气泡 */
    const em = (fn) => { const p = new P(11, 11); p.el(5.5, 5, 5, 4.6, '#fffdf4').p(4, 9, '#fffdf4').p(5, 10, '#fffdf4'); fn(p); return p.outline().c; };
    G.emote = {
      '!': em((p) => p.r(5, 2, 2, 4, '#e83838').r(5, 7, 2, 1, '#e83838')),
      '?': em((p) => p.r(4, 2, 3, 1, '#4a8fd8').r(7, 3, 1, 2, '#4a8fd8').r(5, 5, 2, 1, '#4a8fd8').r(5, 7, 2, 1, '#4a8fd8')),
      h: em((p) => p.r(3, 3, 2, 2, '#f0486a').r(6, 3, 2, 2, '#f0486a').r(3, 4, 5, 2, '#f0486a').r(4, 6, 3, 1, '#f0486a').p(5, 7, '#f0486a')),
      z: em((p) => p.r(3, 2, 4, 1, '#7888c8').p(6, 3, '#7888c8').p(5, 4, '#7888c8').p(4, 5, '#7888c8').r(3, 6, 4, 1, '#7888c8')),
      x: em((p) => p.ln(3, 2, 7, 6, '#e85a30').ln(7, 2, 3, 6, '#e85a30').p(5, 7, '#e85a30')),
      n: em((p) => p.r(5, 2, 1, 5, '#58a858').r(6, 2, 2, 1, '#58a858').r(3, 6, 3, 2, '#58a858')),
    };
    /* 设施 */
    const M = G.misc; let p;
    p = new P(16, 20); p.r(0, 9, 16, 2, W1).r(0, 14, 16, 2, W1).r(0, 9, 16, 1, W3); for (const x of [0, 8]) p.r(x, 6, 3, 14, W2).r(x, 5, 3, 1, W1).r(x + 1, 7, 1, 13, W1); M.fenceh = p.outline().c;
    p = new P(16, 30); p.r(7, 0, 2, 30, W2).r(6, 10, 4, 20, W2).r(6, 9, 4, 1, W1).r(7, 11, 2, 19, W1); M.fencev = p.outline().c;
    p = new P(16, 20); p.r(0, 6, 2, 14, W2).r(14, 6, 2, 14, W2).r(2, 8, 12, 2, W3).r(2, 14, 12, 2, W3).ln(2, 9, 13, 15, W1).ln(13, 9, 2, 15, W1).r(11, 11, 2, 2, MT); M.gate = p.outline().c;
    p = new P(16, 20); p.r(0, 6, 2, 14, W2).r(14, 6, 2, 14, W2).r(0, 5, 2, 1, W1).r(14, 5, 2, 1, W1).r(2, 8, 1, 8, W3).r(13, 8, 1, 8, W3); M.gateo = p.outline().c;
    const trough = (full) => { const q = new P(26, 14); q.r(1, 5, 24, 6, W1).r(1, 5, 24, 1, W3).r(1, 10, 24, 1, W2).r(3, 11, 2, 3, W2).r(21, 11, 2, 3, W2).r(3, 6, 20, 2, '#6a4428'); if (full) { q.r(3, 4, 20, 3, '#e8c860'); for (let x = 4; x < 23; x += 3) q.ln(x, 4, x + 1, 2, '#f4dc80').p(x + 1, 5, '#c8a040'); } return q.outline().c; };
    M.trough = trough(0); M.troughf = trough(1);
    p = new P(52, 50);
    p.r(4, 22, 44, 27, '#c8483a').r(4, 22, 44, 2, '#a83a30'); for (let x = 8; x < 48; x += 6) p.r(x, 24, 1, 25, '#b04034');
    for (let i = 0; i < 12; i++) p.r(26 - 2 - i * 2, 9 + i, 4 + i * 4, 1, i < 2 ? '#7a2c26' : '#8e342c');
    p.r(2, 20, 48, 3, '#7a2c26').r(1, 21, 50, 1, '#f4ece0');
    p.r(22, 12, 8, 6, '#f4ece0').r(23, 13, 6, 4, '#4a2a20').r(25, 13, 2, 4, '#f4ece0');
    p.r(17, 28, 18, 21, '#f4ece0').r(19, 30, 14, 19, '#3a2420').ln(19, 30, 32, 48, '#5a3a30').ln(32, 30, 19, 48, '#5a3a30');
    p.r(38, 32, 7, 7, '#f4ece0').r(39, 33, 5, 5, '#f8e8a0').r(41, 33, 1, 5, '#f4ece0'); p.r(6, 40, 8, 9, '#e8c860').r(6, 40, 8, 1, '#f4dc80').r(7, 43, 6, 1, '#c8a040');
    M.barn = p.outline().c;
    p = new P(18, 20); p.r(2, 9, 14, 11, W1).r(2, 9, 14, 1, W3); for (let i = 0; i < 7; i++) p.r(8 - i - 1, 2 + i, 4 + i * 2, 1, '#c85a4a'); p.r(1, 8, 16, 1, '#a84a3c').el(9, 15.5, 3.4, 4, '#3a2420').r(6, 16, 7, 4, '#3a2420').r(7, 11, 4, 1, '#f4ece0'); M.kennel = p.outline().c;
    p = new P(16, 24); FU.sign(p); p.r(4, 7, 8, 3, W1).el(6, 8.5, 1.6, 1.4, '#fdfaf2').p(8, 8, '#e83838').el(10.5, 8.5, 1.8, 1.4, '#f8f4ec'); M.rsign = p.outline().c;
    p = new P(28, 22); p.el(14, 15, 13, 7, '#7a5a38').el(14, 13, 10, 5, '#8e6c44').el(14, 16.5, 6, 4.5, '#2a1a14').r(8, 17, 12, 5, '#2a1a14').el(5, 9, 3, 2, '#58a848').el(22, 8, 3.5, 2.5, '#48983c').el(12, 7, 3, 2, '#68b858').ln(3, 20, 8, 15, '#5a3d24').ln(25, 20, 20, 15, '#5a3d24').p(17, 4, '#f070b0').p(9, 5, '#fff0a0'); M.den = p.outline().c;
    p = new P(48, 38); p.el(24, 24, 23, 14, '#868c98').el(18, 16, 13, 9, '#9aa0ac').el(32, 14, 11, 8, '#8e94a0').el(24, 9, 8, 5, '#a8aeba').el(24, 28, 10, 10, '#1c1a22').r(14, 28, 20, 10, '#1c1a22').el(9, 30, 5, 4, '#767c88').el(40, 31, 5, 4, '#767c88').p(12, 13, '#c0c6d0').p(30, 9, '#c0c6d0').el(6, 34, 3, 2, '#48983c').el(43, 35, 3, 2, '#58a848').r(17, 35, 3, 1, '#e8e4d8').r(29, 36, 2, 1, '#e8e4d8'); M.cave = p.outline().c;
    // 开荒营地：卡皮的地摊、预定地告示牌、篝火、木桩
    p = new P(46, 38); p.r(3, 9, 2, 29, W2).r(41, 9, 2, 29, W2);
    for (let x = 0; x < 46; x += 8) p.r(x, 2, 4, 8, '#e85a4a').r(x + 4, 2, 4, 8, '#fdf6e6'); p.r(0, 2, 46, 1, '#c8483a').r(0, 9, 46, 1, '#b84438');
    for (let x = 1; x < 46; x += 4) p.r(x, 10, 2, 2, (x >> 2) % 2 ? '#fdf6e6' : '#e85a4a');
    p.r(1, 23, 44, 3, W1).r(1, 23, 44, 1, W3).r(1, 26, 44, 9, '#4a9a6a').r(1, 26, 44, 1, '#3a7a54'); for (let x = 5; x < 44; x += 8) p.r(x, 28, 1, 7, '#5aae7c');
    p.r(5, 18, 6, 5, '#f0c040').r(5, 18, 6, 1, '#f8dc80').r(13, 16, 4, 7, '#e85a4a').r(14, 14, 2, 2, '#58a848').el(23, 20, 2.6, 2.6, '#f08aa8').el(28, 20.5, 2.2, 2.2, '#f8a040').r(32, 17, 7, 6, '#88c8e8').r(32, 17, 7, 1, '#b8e0f4').r(34, 13, 1, 4, W2).r(33, 12, 3, 2, '#9aa0ac');
    p.r(4, 35, 3, 3, W2).r(39, 35, 3, 3, W2); M.stall = p.outline().c;
    p = new P(16, 24); FU.sign(p); p.r(3, 6, 10, 5, '#dff0fa').r(4, 7, 5, 1, '#5a8ab8').r(4, 9, 3, 1, '#5a8ab8').r(10, 7, 2, 3, '#e8a030'); M.site = p.outline().c;
    const fire = (k) => { const q = new P(16, 20); q.el(8, 16.5, 6.5, 2.6, '#8f949c').el(8, 16, 5, 1.8, '#5a4a40').ln(3, 16, 12, 13, W2).ln(12, 16, 3, 13, W2).ln(4, 16, 12, 14, W1);
      q.el(8 + (k ? 0.6 : -0.4), 9.5, 3.2, 5, '#f07828').el(8 + (k ? -0.3 : 0.4), 10.5, 2.2, 3.8, '#f8b838').el(8, 12, 1.2, 2.2, '#fff4b0').p(k ? 10 : 5, k ? 3 : 4, '#f8b838').p(k ? 6 : 11, k ? 6 : 5, '#f07828'); return q.outline().c; };
    M.campfire = fire(0); M.campfire2 = fire(1);
    p = new P(16, 14); p.el(8, 9, 6, 4, W2).r(2, 6, 12, 4, W2).el(8, 6, 6, 3, '#e8c890').el(8, 6, 4, 1.8, W1).el(8, 6, 1.6, 0.8, '#e8c890'); M.log = p.outline().c;
    // 地上的树枝、小石子（徒手就能捡）
    p = new P(16, 16); p.ln(3, 12, 12, 9, W2).ln(3, 13, 12, 10, W1).ln(7, 11, 5, 8, W2).ln(10, 10, 12, 7, W1).p(5, 7, '#68b058'); M.twig = p.outline().c;
    p = new P(16, 16); p.el(6, 11, 2.6, 1.9, '#a0a4ac').el(5.6, 10.5, 1.4, 0.9, '#c8ccd4').el(11, 12, 2, 1.5, '#8f949c').el(10.6, 11.6, 1, 0.7, '#b8bcc4').el(9, 9, 1.3, 1, '#a8acb4'); M.stones = p.outline().c;
    // 上岛时划来的小船（搁在沙滩上）
    p = new P(48, 22);
    p.el(26, 14, 15, 5, W2).r(12, 9, 28, 5, W1).r(12, 9, 28, 1, W3).r(14, 10, 24, 4, '#7a4a20').r(16, 11, 20, 2, '#8e5a2a').r(23, 9, 2, 6, W1).el(26, 17, 13, 2, '#6a3c18');
    p.ln(17, 11, 9, 4, '#e0c890').ln(35, 11, 43, 5, '#e0c890').r(8, 3, 3, 2, '#d0b070').r(42, 4, 3, 2, '#d0b070').r(10, 15, 4, 1, '#f4f0e0');
    M.rowboat = p.outline().c;
    // 小码头的桩子、卡皮的货船、团子的粉色小船、旅人的小帐篷
    const boat = (hull, sail, cargo) => {
      const q = new P(44, 44);
      q.el(22, 36, 20, 6, shade(hull, 0.7)).r(3, 28, 38, 7, hull).r(3, 28, 38, 1, shade(hull, 1.25)).r(5, 30, 34, 3, shade(hull, 0.82)).el(22, 38, 17, 3, shade(hull, 0.6));
      q.r(21, 4, 2, 25, W2).r(21, 4, 1, 25, W1);
      for (let y = 0; y < 18; y++) { const w = Math.round(2 + y * 0.8); q.r(23, 6 + y, w, 1, y % 6 === 5 ? shade(sail, 0.88) : sail); }
      q.r(23, 6, 3, 1, '#e85a4a').r(20, 3, 4, 2, '#e85a4a');
      if (cargo) q.r(7, 22, 8, 7, W1).r(7, 22, 8, 1, W3).r(10, 22, 1, 7, W2).r(29, 24, 6, 5, '#e8c860').r(29, 24, 6, 1, '#f4dc80').el(16, 25, 2.5, 2.5, '#e83838').el(19, 26, 2, 2, '#f89828');
      return q.outline().c;
    };
    M.tradeboat = boat('#4a9a6a', '#fdf6e6', true); M.pinkboat = boat('#f08aa8', '#fff4f8', false);
    p = new P(32, 28); for (let y = 0; y < 20; y++) { const w = 1 + y * 0.72; p.r(Math.round(16 - w), 6 + y, Math.round(w * 2), 1, y % 7 === 6 ? '#c8a038' : '#e8c050'); }
    for (let y = 0; y < 12; y++) { const w = 0.5 + y * 0.3; p.r(Math.round(16 - w), 14 + y, Math.max(1, Math.round(w * 2)), 1, '#4a3428'); }
    p.r(15, 2, 2, 5, W2).r(17, 2, 5, 3, '#fdf6e6').r(1, 25, 2, 3, W2).r(29, 25, 2, 3, W2); M.smalltent = p.outline().c;

  })();
})();
