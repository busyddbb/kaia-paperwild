/* 潮汐灯塔 — 小怪、灯塔、遗迹、建筑。全部用代码画，没有图片文件 */
(function () {
  const BI = window.BI, G = BI.G, P = G.P, A = (BI.TA = {}), R5 = G.ramp5, LN = Math.hypot(0.5, 0.75, 0.6);
  // 一颗有光影的球：左上来光，压成 5 级色阶
  const ball = (p, cx, cy, rx, ry, ramp, o) => {
    o = o || {}; const g = p.g;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, d = nx * nx + ny * ny; if (d > 1 || (o.clip && !o.clip(x, y))) continue;
      const nz = Math.sqrt(1 - d), l = (-nx * 0.5 - ny * 0.75 + nz * 0.6) / LN + (o.b || 0);
      g.fillStyle = ramp[l > 0.86 ? 4 : l > 0.56 ? 3 : l > 0.12 ? 2 : l > -0.3 ? 1 : 0]; g.fillRect(x, y, 1, 1);
    }
  };
  A.ball = ball;
  const eye = (p, x, y, w, h, shut) => { if (shut) { p.r(x, y + h - 2, w, 1, '#2a1a3a'); p.p(x - 1, y + h - 3, '#2a1a3a'); p.p(x + w, y + h - 3, '#2a1a3a'); return; } p.r(x, y + 1, w, h - 2, '#2a1a3a').r(x + 1, y, w - 2, h, '#2a1a3a'); p.r(x + 1, y + 1, Math.max(1, w >> 1), 2, '#fff').p(x + w - 2, y + h - 2, '#8a78c8'); };
  const dizzy = (p, x, y, w) => { for (let i = 0; i < w; i++) { p.p(x + i, y + i, '#2a1a3a'); p.p(x + w - 1 - i, y + i, '#2a1a3a'); } };
  const DARK = { b: '#6a5aa8', c: '#8e4f9e', s: '#54508a', l: '#c9a8ff' };
  const fin = (p, o) => { p.outline(o); p.c.hd = 2; return p.c; };
  const face = (p, x1, x2, y, w, h, st) => { if (st === 'ko') { dizzy(p, x1, y, w); dizzy(p, x2, y, w); } else { eye(p, x1, y, w, h, st === 'shut'); eye(p, x2, y, w, h, st === 'shut'); } };

  /* —— 小怪：每种 4 帧走路，三种状态（暗潮 dark / 本色 good / 晕倒 ko）—— 细像素 60×56，画出来是一半大 */
  const DRAW = {
    jelly(p, f, st, dk) { // 灯灯水母：半透明的伞，伞里有一盏小灯
      const c = R5(dk ? '#7a68c0' : '#7fd6ee'), t = f / 4 * 6.283, sq = Math.sin(t) * 1.6, cy = 20 - sq * 0.6;
      for (let i = 0; i < 5; i++) { const bx = 19 + i * 5.5; for (let k = 0; k < 15 - Math.abs(i - 2) * 2; k++) { const x = Math.round(bx + Math.sin(t + k * 0.5 + i) * (0.6 + k * 0.14)), y = Math.round(cy + 8 + k); p.r(x, y, k < 9 ? 3 : 2, 1, k % 5 < 2 ? c[4] : c[2]); } }
      ball(p, 30, cy, 16 + sq, 14 - sq, c, { clip: (x, y) => y < cy + 7 }); for (let i = 0; i < 6; i++) ball(p, 17 + sq * -0.6 + i * 5.2, cy + 7, 3.4, 3, c, { b: -0.15 });
      ball(p, 30, cy - 5, 6, 5, dk ? ['#8a4ac0', '#b070e0', '#d8a0ff', '#ecc8ff', '#fff'] : ['#f0a040', '#ffc850', '#ffe27a', '#fff2b0', '#fff']); p.r(19, cy - 8, 4, 2, '#fff').r(18, cy - 6, 2, 3, '#fff');
      face(p, 21, 34, cy + 1, 5, 6, st); if (!dk) p.r(18, cy + 7, 4, 2, '#ff9fb4').r(38, cy + 7, 4, 2, '#ff9fb4');
    },
    crab(p, f, st, dk) { // 钳钳蟹：一只钳子特别大
      const c = R5(dk ? '#9a5aa8' : '#ff8a5c'), t = f / 4 * 6.283, s = Math.sin(t), L = c[1];
      for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const u = Math.sin(t + i * 2.1 + (sd > 0 ? 1.5 : 0)) * 2.2, x0 = 30 + sd * 11, x1 = 30 + sd * (18 + i * 2), y0 = 32 + i * 2, y1 = 38 + i * 2 - Math.max(0, u); for (let w = 0; w < 3; w++) { p.ln(x0, y0 + w, x1, 33 + i * 2 + w - 2, c[2]); p.ln(x1, 33 + i * 2 + w - 2, x1 + sd * 2, y1 + w, L); } }
      ball(p, 30, 29 + s * 0.8, 16, 11, c); p.r(20, 23 + s, 3, 2, c[4]).r(24, 21 + s, 2, 1, c[4]); for (const q of [[24, 35], [30, 36], [36, 35]]) p.r(q[0], q[1] + s, 2, 1, c[1]);
      const claw = (x, y, r, sd) => { ball(p, x, y, r, r * 0.92, c); for (let k = 0; k < r; k++) p.clr(Math.round(x - k * 0.25), Math.round(y - r + k * 0.8 - 1), Math.max(1, Math.round((r - k) * 0.55)), 1); p.r(x - 1, y + 1, 2, 2, c[1]); };
      p.ln(16, 27, 11, 22, L).ln(16, 28, 11, 23, L).ln(16, 29, 11, 24, L); claw(10, 17 - s * 1.4, 8.5, -1); p.ln(44, 27, 48, 24, L).ln(44, 28, 48, 25, L); claw(49, 21 + s * 1.4, 5.6, 1);
      p.r(24, 13 + s, 2, 7, c[2]).r(34, 13 + s, 2, 7, c[2]); ball(p, 25, 13 + s, 4.4, 4.6, ['#c8c0e0', '#e8e4f4', '#fff', '#fff', '#fff']); ball(p, 35, 13 + s, 4.4, 4.6, ['#c8c0e0', '#e8e4f4', '#fff', '#fff', '#fff']);
      if (st === 'ko') { dizzy(p, 23, 11 + s, 4); dizzy(p, 33, 11 + s, 4); } else { p.r(24, 12 + s, 3, 4, '#2a1a3a').r(34, 12 + s, 3, 4, '#2a1a3a').p(24, 12 + s, '#fff').p(34, 12 + s, '#fff'); } p.r(27, 30 + s, 6, 1, '#5a2a4a').r(28, 31 + s, 4, 1, '#5a2a4a'); if (!dk) p.r(20, 28 + s, 4, 2, '#ffc0b0').r(37, 28 + s, 4, 2, '#ffc0b0');
    },
    turt(p, f, st, dk) { // 石碑龟：背着一块长满青苔的古石碑
      const c = R5(dk ? '#6a6aa0' : '#8ed08a'), k = R5(dk ? '#6e648c' : '#b6aab4'), t = f / 4 * 6.283, s = Math.sin(t);
      for (const [x, ph] of [[17, 0], [41, 3.1], [24, 3.1], [35, 0]]) ball(p, x, 45 - Math.max(0, Math.sin(t + ph)) * 2.4, 5, 4.4, c, { b: -0.2 });
      ball(p, 30, 30 + s * 0.6, 20, 17, k, { clip: (x, y) => y < 41 }); for (let i = 0; i < 3; i++) { p.ln(17 + i * 9, 18 + s, 14 + i * 11, 40, k[1]); } p.ln(11, 30 + s, 49, 30 + s, k[1]);
      for (const [x, y, w] of [[18, 16, 9], [29, 13, 11], [14, 21, 5], [40, 18, 6]]) { p.r(x, y + s, w, 3, dk ? '#5a4a8a' : '#6fb86a').r(x + 1, y + 3 + s, w - 3, 2, dk ? '#4a3c78' : '#4f9a5c'); }
      const gl = dk ? '#d89aff' : '#7ff0e0'; p.r(27, 23 + s, 7, 2, gl).r(27, 23 + s, 2, 7, gl).r(32, 23 + s, 2, 5, gl).r(29, 28 + s, 5, 2, gl);
      ball(p, 30, 41 + s, 11, 8.5, c); face(p, 22, 33, 38 + s, 5, 6, st); p.r(28, 45 + s, 4, 1, '#3a4a4a'); if (!dk) p.r(19, 44 + s, 4, 2, '#ffb0a8').r(37, 44 + s, 4, 2, '#ffb0a8');
    },
  };
  const cache = new Map();
  A.mob = (k, f, st, good) => { const key = k + f + (st || '') + (good ? 1 : 0); let c = cache.get(key); if (!c) { const p = new P(60, 56); DRAW[k](p, f, st, !good); c = fin(p, good ? '#3a2a4a' : '#241a40'); cache.set(key, c); } return c; };

  /* —— 大家伙：背着坠毁飞碟的寄居蟹 —— 细像素 176×140 */
  A.boss = (f, st, good) => {
    const key = 'B' + f + (st || '') + (good ? 1 : 0); let q = cache.get(key); if (q) return q;
    const p = new P(176, 144), c = R5(good ? '#ff9a6a' : '#a85a9c'), m = R5(good ? '#c4d2e4' : '#8a92b8'), t = f / 4 * 6.283, s = Math.round(Math.sin(t) * 2), up = st === 'slam', open = st === 'ko' || st === 'open';
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { const u = Math.max(0, Math.sin(t + i * 2.1 + (sd > 0 ? 2 : 0))) * 5, x0 = 88 + sd * 24, x1 = 88 + sd * (52 + i * 6), y1 = 116 + i * 8 - u; for (let w = 0; w < 7; w++) { p.ln(x0, 98 + i * 4 + w, x1, 92 + i * 7 + w - u, c[w < 2 ? 3 : 2]); p.ln(x1 + (w - 3) * sd * 0.6, 92 + i * 7 - u, x1 + sd * 6, y1 + 8, c[1]); } }
    // 飞碟壳：圆盘 + 舷窗灯 + 裂开的玻璃罩
    const ty = open ? -10 : 0; ball(p, 88, 62 + s + ty, 70, 27, m); ball(p, 88, 55 + s + ty, 58, 19, m, { b: 0.12 });
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i * 0.1), x = 88 + Math.cos(a) * 60, y = 62 + Math.sin(a) * 18 + s + ty; ball(p, x, y, 4.5, 4, (i + f) % 3 ? (good ? ['#3aa8a0', '#59d6cc', '#8ff0e4', '#c8fff4', '#fff'] : ['#a03a78', '#e05a98', '#ff8ab8', '#ffc0dc', '#fff']) : R5('#5a6288')); }
    ball(p, 88, 42 + s + ty, 32, 27, good ? ['#4aa0b8', '#6cc6d8', '#94e2ea', '#c4f6f4', '#fff'] : ['#5a4aa0', '#7a68c8', '#a08ae4', '#c8b4f8', '#fff'], { clip: (x, y) => y < 50 + s + ty }); p.r(66, 26 + s + ty, 6, 10, '#fff').r(74, 21 + s + ty, 8, 5, '#fff'); p.ln(102, 18 + s + ty, 96, 30 + s + ty, '#3a3468').ln(96, 30 + s + ty, 106, 38 + s + ty, '#3a3468').ln(97, 30 + s + ty, 107, 38 + s + ty, '#3a3468');
    for (const [x, y, w] of [[34, 50, 22], [120, 46, 18], [60, 72, 16], [106, 76, 22]]) p.r(x, y + s + ty, w, 5, '#5fae72').r(x + 3, y + 5 + s + ty, w - 8, 5, '#3f8a62').r(x + 5, y + 10 + s + ty, 3, 5, '#3f8a62');
    // 身子和脸
    ball(p, 88, 100 + s, 34, 24, c); const claw = (x, y, r) => { ball(p, x, y, r, r * 0.95, c); for (let k = 0; k < r * 1.1; k++) p.clr(Math.round(x - k * 0.2), Math.round(y - r + k * 0.85 - 1), Math.max(1, Math.round((r - k * 0.85) * 0.5)), 1); p.r(x - 6, y + 4, 4, 4, c[1]).r(x + 3, y + 7, 3, 3, c[1]); };
    for (let w = 0; w < 12; w++) { p.ln(62, 98 + w + s, 40, (up ? 66 : 92) + w, c[w < 3 ? 3 : 1]); p.ln(114, 98 + w + s, 136, (up ? 74 : 98) + w, c[w < 3 ? 3 : 1]); }
    claw(34, up ? 46 : 92 - s, 24); claw(141, up ? 60 : 100 + s, 17);
    for (const x of [74, 102]) { p.r(x - 3, 70 + s, 6, 18, c[2]); ball(p, x, 74 + s, 11, 12, ['#b8b0d8', '#dcd8f0', '#fff', '#fff', '#fff']); if (st === 'ko') { dizzy(p, x - 5, 69 + s, 10); dizzy(p, x - 4, 69 + s, 10); } else { p.r(x - 4, 70 + s, 8, 11, '#2a1a3a').r(x - 3, 69 + s, 6, 13, '#2a1a3a').r(x - 3, 71 + s, 3, 4, '#fff'); if (!good) for (let w = 0; w < 4; w++) p.ln(x + (x < 88 ? -10 : 10), 62 + w + s, x + (x < 88 ? 9 : -9), 69 + w + s, c[1]); } }
    p.r(78, 104 + s, 20, 3, '#5a2a4a').r(82, 107 + s, 12, 3, '#5a2a4a').r(84, 107 + s, 3, 3, '#fff'); if (good) p.r(58, 98 + s, 9, 4, '#ffc4b4').r(109, 98 + s, 9, 4, '#ffc4b4');
    q = fin(p, good ? '#3a2a4a' : '#241a40'); cache.set(key, q); return q;
  };

  /* —— 灯塔：古代石座 + 外星晶石灯芯 —— */
  A.house = (() => {
    const p = new P(64, 118), st = ['#5a4c70', '#83758f', '#b5a8b4', '#dcd2d4', '#f7f0e8'], rd = ['#7a2f56', '#b0465e', '#e2685f', '#f68f70', '#ffc09a'], cx = 32;
    const cyl = (y0, y1, r0, r1, ramp) => { for (let y = y0; y < y1; y++) { const r = r0 + (r1 - r0) * (y - y0) / Math.max(1, y1 - y0 - 1); for (let x = Math.ceil(cx - r); x < cx + r; x++) { const n = (x + 0.5 - cx) / r, yy = y + Math.round(Math.sqrt(1 - Math.min(1, n * n)) * r * 0.2), l = -n * 0.9 + 0.12; p.r(x, yy, 1, 2, ramp[l > 0.72 ? 4 : l > 0.36 ? 3 : l > -0.18 ? 2 : l > -0.62 ? 1 : 0]); } } };
    cyl(96, 110, 25, 27, st); cyl(90, 97, 21, 22, st); cyl(34, 91, 11, 17, st); cyl(44, 56, 12, 13.2, rd); cyl(68, 81, 14.4, 15.8, rd);
    for (let y = 40; y < 108; y += 6) for (let x = 6; x < 58; x++) { const g = p.g.getImageData(x, y, 1, 1).data; if (g[3] && (x + (y % 12 ? 4 : 0)) % 9 < 5 && !(y > 45 && y < 59) && !(y > 70 && y < 84)) p.g.fillStyle = 'rgba(70,55,95,.28)', p.g.fillRect(x, y, 1, 1); }
    p.r(26, 92, 12, 17, '#3a2c4c').r(27, 90, 10, 3, '#3a2c4c').r(28, 93, 8, 15, '#8a5a48').r(28, 93, 2, 15, '#b07a58').r(34, 101, 1, 2, '#ffe08a'); p.r(29, 62, 6, 8, '#3a2c4c').r(30, 63, 4, 6, '#ffe9a0').r(30, 63, 2, 2, '#fff');
    for (const [x, y] of [[12, 101], [48, 101]]) p.r(x, y, 5, 1, '#59e6d8').r(x, y, 1, 5, '#59e6d8').r(x + 2, y + 3, 3, 1, '#59e6d8').r(x + 4, y, 1, 4, '#59e6d8');
    cyl(29, 36, 16, 16, ['#3c3560', '#554c80', '#7a72a4', '#a49cc8', '#d0caec']); for (let x = 17; x < 48; x += 5) p.r(x, 24, 1, 7, '#554c80'); p.r(16, 24, 32, 1, '#a49cc8');
    for (let y = 12; y < 30; y++) for (let x = 22; x < 42; x++) p.p(x, y, (x - 22) % 6 === 0 || x === 41 ? '#554c80' : x < 26 ? '#fff6c8' : x > 37 ? '#ffc870' : '#ffe690');
    const cr = ['#36b8b8', '#6ff0e0', '#d8fff6']; for (let y = 0; y < 14; y++) { const w = y < 5 ? y + 1 : y > 10 ? 14 - y + 1 : 5; p.r(32 - (w >> 1) - 1, 14 + y, 1 + (w >> 1), 1, cr[2]).r(32, 14 + y, 1 + (w >> 1), 1, y > 8 ? cr[0] : cr[1]); }
    for (let y = 0; y < 11; y++) { const w = Math.round(1 + y * 1.35); for (let x = -w; x < w; x++) p.p(32 + x, 2 + y, rd[x < -w * 0.45 ? 4 : x < 0 ? 3 : x < w * 0.5 ? 2 : 1]); } p.r(31, 0, 2, 3, '#ffe08a'); p.outline('#2c2144'); return p.c;
  })();

  /* —— 遗迹和飞碟 —— */
  A.column = [0, 1, 2].map((v) => { const h = [34, 20, 27][v], p = new P(20, 42), st = ['#5a5078', '#82789a', '#aaa2b8', '#cfc8d4', '#f0eaec'], y0 = 38 - h; for (let y = y0; y < 38; y++) for (let x = 4; x < 16; x++) { const n = (x - 9.5) / 6, l = -n; if (v && y < y0 + 4 && (x * 7 + v * 5) % 9 > (y - y0) * 2 + 1) continue; p.p(x, y, (x % 3 === 0 ? st[1] : st[l > 0.5 ? 4 : l > 0 ? 3 : l > -0.6 ? 2 : 1])); } p.r(2, 34, 16, 5, st[2]).r(2, 34, 16, 1, st[4]).r(2, 38, 16, 1, st[0]); if (!v) p.r(2, y0 - 2, 16, 5, st[3]).r(2, y0 - 2, 16, 1, st[4]).r(2, y0 + 2, 16, 1, st[1]); p.r(5, 28, 4, 3, '#5fae72').r(6, 31, 2, 3, '#3f8a62').r(12, y0 + 6, 3, 4, '#5fae72'); p.r(9, 22, 1, 5, '#59e6d8').r(9, 22, 3, 1, '#59e6d8').r(11, 22, 1, 3, '#59e6d8'); p.outline('#352a50'); return p.c; });
  A.altar = (() => { const p = new P(52, 40), st = ['#5a5078', '#82789a', '#aaa2b8', '#cfc8d4', '#f0eaec']; p.r(4, 24, 44, 12, st[1]).r(4, 24, 44, 2, st[4]).r(4, 30, 44, 1, st[0]).r(10, 14, 32, 11, st[2]).r(10, 14, 32, 2, st[4]).r(10, 22, 32, 2, st[1]); ball(p, 26, 11, 10, 9, st, { clip: (x, y) => y < 15 }); p.r(21, 7, 3, 3, '#2a1a3a').r(28, 7, 3, 3, '#2a1a3a').p(21, 7, '#6ff0e0').p(28, 7, '#6ff0e0').r(23, 12, 6, 1, '#5a5078'); for (let i = 0; i < 5; i++) p.r(8 + i * 8, 27, 4, 1, '#59e6d8').r(8 + i * 8, 27, 1, 3, '#59e6d8'); p.r(5, 22, 8, 3, '#5fae72').r(36, 13, 7, 4, '#5fae72').r(38, 17, 2, 5, '#3f8a62'); p.outline('#352a50'); return p.c; })();
  A.saucer = (() => { const p = new P(76, 50), m = R5('#aebdd6'); ball(p, 40, 28, 34, 15, m); ball(p, 41, 24, 28, 10, m, { b: 0.15 }); for (let i = 0; i < 7; i++) { const a = Math.PI * (0.14 + i * 0.12); ball(p, 40 + Math.cos(a) * 29, 28 + Math.sin(a) * 10, 2.4, 2.2, i % 3 ? ['#2a8a94', '#48c0c0', '#8ff0e4', '#c8fff4', '#fff'] : R5('#5a6288')); } ball(p, 42, 17, 16, 14, ['#4a78b8', '#6ca4d8', '#94cdee', '#c4ecfa', '#fff'], { clip: (x, y) => y < 22 }); p.r(32, 8, 3, 5, '#fff').r(36, 6, 4, 2, '#fff').ln(48, 5, 45, 12, '#3a4878').ln(45, 12, 51, 17, '#3a4878'); for (const [x, y, w] of [[10, 25, 12], [54, 21, 11], [28, 35, 10]]) p.r(x, y, w, 3, '#5fae72').r(x + 2, y + 3, w - 5, 3, '#3f8a62'); p.outline('#2c2a50'); ball(p, 12, 44, 12, 6, R5('#c8b494')); ball(p, 34, 46, 20, 6, R5('#c8b494')); ball(p, 58, 45, 14, 6, R5('#c8b494')); p.clr(0, 49, 76, 1); return p.c; })();
  A.crystal = [0, 1, 2].map((v) => { const p = new P(22, 24), sh = (x, y, w, h) => { for (let j = 0; j < h; j++) { const u = j < w ? j / w : 1, q = Math.max(1, Math.round(w * u)); p.r(x - (q >> 1), y + j, Math.ceil(q / 2), 1, '#c8fff6').r(x - (q >> 1) + Math.ceil(q / 2), y + j, q >> 1, 1, j > h * 0.6 ? '#2f9fb8' : '#58dce0'); } }; sh(11, 3, 7, 18); if (v) sh(5, 10, 5, 11); if (v > 1) sh(17, 8, 5, 13); p.r(3, 20, 16, 3, '#6d6f98').r(5, 19, 10, 1, '#9a94b4'); p.outline('#23406a'); return p.c; });
  A.stone = [0, 1].map((v) => { const p = new P(22, 18), c = R5(v ? '#b09c98' : '#a49cb0'); ball(p, 8, 10, 6.5, 5.5, c); ball(p, 14, 11, 6, 4.5, c); if (v) ball(p, 11, 6, 5, 4, c); p.r(5, 8, 3, 1, c[4]).r(13, 14, 4, 1, c[0]); p.outline('#3f3454'); return p.c; });
  A.chest = [0, 1].map((o) => { const p = new P(22, 20); p.r(3, 9, 16, 8, '#9a5f4a').r(3, 9, 16, 1, '#c98a60').r(3, 16, 16, 1, '#6a3c40'); if (o) p.r(3, 3, 16, 5, '#6a3c40').r(4, 4, 14, 3, '#3a2438').r(5, 8, 12, 2, '#ffe08a'); else p.r(3, 5, 16, 5, '#b87450').r(4, 4, 14, 1, '#dc9c68').r(9, 8, 4, 4, '#ffd76a').r(10, 9, 2, 2, '#8a5a30'); p.r(5, o ? 9 : 5, 1, 8, '#e0b060').r(16, o ? 9 : 5, 1, 8, '#e0b060'); p.outline('#382238'); return p.c; });

  /* —— 建筑 —— */
  const WL = ['#5c4a66', '#8b7788', '#b7a5a6', '#dccdbf', '#f5ead6'];
  A.dyke = (n, e, s, w) => { const key = 'D' + [n, e, s, w].map((v) => (v ? 1 : 0)).join(''); let c = cache.get(key); if (c) return c; const p = new P(18, 28), x0 = w ? 0 : 1, x1 = e ? 18 : 17; p.r(x0, 2 + (n ? -2 : 0), x1 - x0, 17 + (n ? 2 : 0), WL[3]); if (!n) p.r(x0, 2, x1 - x0, 1, WL[4]); if (!w) p.r(1, 2, 1, 17, WL[4]); if (!e) p.r(16, 2, 1, 17, WL[2]); for (const [a, b] of [[2, 5], [10, 5], [6, 11], [13, 11], [2, 16]]) p.r(a, b, 4, 1, WL[2]).p(a + 3, b + 1, WL[2]); if (!s) { p.r(x0, 18, x1 - x0, 1, WL[4]).r(x0, 19, x1 - x0, 7, WL[1]).r(x0, 22, x1 - x0, 1, WL[0]); for (const q of [4, 11]) p.r(q, 19, 1, 3, WL[0]).r(q + 3, 23, 1, 3, WL[0]); p.r(x0, 26, x1 - x0, 1, WL[0]); } const O = '#3c2f4c'; if (!w) p.r(0, n ? 0 : 2, 1, s ? 26 : 25, O); if (!e) p.r(17, n ? 0 : 2, 1, s ? 26 : 25, O); if (!n) p.r(1, 1, 16, 1, O); if (!s) p.r(1, 27, 16, 1, O); cache.set(key, p.c); return p.c; };
  A.pylon = [0, 1].map((on) => { const p = new P(20, 38), m = R5('#8e98c4'); ball(p, 10, 32, 8, 4.5, m); p.r(7, 14, 6, 18, m[2]).r(7, 14, 2, 18, m[4]).r(12, 14, 1, 18, m[1]); for (const y of [17, 22, 27]) p.r(4, y, 12, 3, '#e8a04a').r(4, y, 5, 1, '#ffd88a').r(4, y + 2, 12, 1, '#a05a48'); ball(p, 10, 8, 6, 6, on ? ['#fff', '#fff', '#fff', '#fff', '#fff'] : ['#2f8fb0', '#48c0d0', '#7feee8', '#c8fff8', '#fff']); p.r(5, 13, 10, 2, m[1]); p.outline('#2a2450'); return p.c; });
  A.statue = [0, 1].map((on) => { const p = new P(24, 40), st = R5('#b4aab8'); p.r(3, 32, 18, 6, st[1]).r(3, 32, 18, 1, st[4]).r(3, 37, 18, 1, st[0]).r(5, 22, 14, 10, st[2]).r(5, 22, 3, 10, st[3]).r(17, 22, 2, 10, st[1]).r(2, 21, 4, 9, st[2]).r(18, 21, 4, 9, st[1]); ball(p, 12, 13, 9, 9, st); p.r(4, 4, 3, 6, st[3]).r(17, 4, 3, 6, st[2]); const g = on ? '#fff' : '#6ff0e0'; p.r(7, 12, 4, 3, '#33284a').r(14, 12, 4, 3, '#33284a').r(8, 12, 2, 2, g).r(15, 12, 2, 2, g).r(10, 17, 5, 2, '#33284a').r(10, 26, 5, 1, g).r(10, 26, 1, 4, g).r(12, 28, 3, 1, g); p.r(4, 6, 5, 2, '#5fae72').r(16, 30, 5, 3, '#5fae72').r(17, 33, 2, 3, '#3f8a62'); p.outline('#33284a'); return p.c; });
  A.plot = [0, 1].map((w) => { const p = new P(16, 16), c = w ? ['#4a3650', '#5e4658', '#735868'] : ['#7a5248', '#93674f', '#b0825e']; p.r(0, 1, 16, 14, c[0]).r(1, 0, 14, 16, c[0]); for (const y of [2, 6, 10]) p.r(1, y, 14, 3, c[1]).r(1, y, 14, 1, c[2]); return p.c; });
  A.crop = [0, 1, 2, 3].map((s) => { const p = new P(20, 22), lf = R5('#5cb867'); if (s === 0) p.r(6, 16, 2, 3, lf[3]).r(12, 14, 2, 3, lf[3]).r(8, 11, 2, 2, lf[4]); else { ball(p, 10, 16 - s * 1.5, 3 + s * 1.6, 2.5 + s * 1.5, lf); p.r(9, 16, 2, 4, lf[1]); if (s === 3) for (const [x, y] of [[6, 11], [12, 9], [10, 14], [14, 14]]) { ball(p, x + 0.5, y + 0.5, 2.5, 2.5, ['#a02850', '#d83c60', '#f86878', '#ff9a94', '#fff']); } } if (s) p.outline('#234a48'); return p.c; });
  // 掉落物 / 图标
  A.item = { stone: (() => { const p = new P(12, 12); ball(p, 6, 6.5, 4.6, 4, R5('#b8aeb8')); p.outline('#3f3454'); return p.c; })(), crystal: (() => { const p = new P(12, 12); for (let y = 0; y < 10; y++) { const w = y < 4 ? y + 1 : y > 7 ? 10 - y + 1 : 4; p.r(6 - w, 1 + y, w, 1, '#c8fff6').r(6, 1 + y, w, 1, '#48c8dc'); } p.outline('#23406a'); return p.c; })(), fruit: (() => { const p = new P(12, 12); ball(p, 6, 7, 4.2, 4, ['#a02850', '#d83c60', '#f86878', '#ff9a94', '#fff']); p.r(5, 1, 2, 2, '#4f9a5c').r(7, 1, 3, 1, '#8ed08a'); p.outline('#5a1f40'); return p.c; })(), heart: (() => { const p = new P(12, 12); p.r(2, 3, 3, 4, '#ff6a7e').r(7, 3, 3, 4, '#ff6a7e').r(3, 2, 2, 8 - 3, '#ff6a7e').r(8, 2, 1, 5, '#ff6a7e').r(3, 6, 6, 2, '#ff6a7e').r(4, 8, 4, 1, '#ff6a7e').r(5, 9, 2, 1, '#ff6a7e').r(5, 4, 2, 3, '#ff6a7e').r(3, 3, 2, 2, '#fff'); p.outline('#6a1f48'); return p.c; })() };
  A.icon = (() => { const o = {}, wrap = (c, sx, sy, w, h) => { const q = G.mk(w, h); q.getContext('2d').drawImage(c, -sx, -sy); return q; }; o.dyke = A.dyke(0, 0, 0, 0); { const p = new P(18, 20); p.r(1, 3, 16, 15, '#93796f').r(1, 3, 16, 2, '#b89c86').r(3, 6, 12, 10, '#4a5fb0').r(3, 6, 12, 2, '#2f3f86').r(5, 10, 5, 1, '#9fe4f0').r(8, 13, 5, 1, '#9fe4f0'); p.outline('#3a2c44'); o.ditch = p.c; } o.pylon = wrap(A.pylon[0], 1, 0, 18, 37); o.statue = wrap(A.statue[0], 0, 0, 24, 40); { const p = new P(18, 20); p.g.drawImage(A.plot[0], 1, 4); p.g.drawImage(A.crop[3], -1, -2); p.outline('#3a2c44'); o.plot = p.c; } { const p = new P(18, 18); for (let i = 0; i < 9; i++) p.r(4 + i, 13 - i, 3, 3, '#b07a58'); p.r(9, 1, 7, 4, '#cfd6ea').r(13, 4, 4, 5, '#a4aed0').r(9, 1, 7, 1, '#fff'); p.outline('#3a2c44'); o.dig = p.c; } o.lamp = wrap(A.house, 18, 0, 28, 38); return o; })();
  A.url = (c) => c.toDataURL();
})();
