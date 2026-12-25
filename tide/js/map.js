/* 界潮 — 地形、水位、水往哪流
   整张地图是一张「高度图」，海平面 S.L 升降时海岸线自己跟着走。
   地图是手工布局的：月亮坐在中间的缓坡草丘上，四周是一整片开阔的海滩，没有墙也没有沟；六座遗迹退到外圈。
   敌人从南、东、西三面铺开过来，路口要靠自己用堤坝围出来。
   水要从海里连过来才会淹：堤坝围住的地方是干的，挖出来的水渠会把水引进来。 */
(function () {
  const BI = window.BI || (window.BI = {}), T = 8, MW = 72, MH = 60, PW = MW * T, PH = MH * T, n = MW * MH;
  const M = (BI.TM = { T, MW, MH, PW, PH, CX: 36, CY: 26 });
  const ih = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smo = (f) => f * f * (3 - 2 * f), cl = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => smo(cl((v - a) / (b - a), 0, 1)), lerp = (a, b, t) => a + (b - a) * cl(t, 0, 1);
  const vn = (x, y, sc, s) => { const gx = x / sc, gy = y / sc, i = Math.floor(gx), j = Math.floor(gy), fx = smo(gx - i), fy = smo(gy - j), a = ih(i, j, s), b = ih(i + 1, j, s), c = ih(i, j + 1, s), d = ih(i + 1, j + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  M.ih = ih; M.vn = vn; M.ss = ss;

  const curve = (p, k) => { const o = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } } o.push(p[p.length - 1].slice()); return o; };
  /* —— 布局：全部坐标都写在这里，玩法和画面共用 —— */
  // 三面海滩：从海里到月亮脚下。第三个数是半宽，只给遗迹机关和路线用，地上没有任何边界
  M.LANES = [
    { id: 'S', a: 96, n: ['南滩', 'South shore'], p: [[36, 60, 9], [36, 53, 8.5], [36, 46, 7.5], [36, 40, 6], [36, 35.5, 5], [36, 32, 4]], neck: [36, 43], sea: [36, 57.5] },
    { id: 'E', a: -8, n: ['东滩', 'East shore'], p: [[72, 31.5, 9], [64, 31, 8.5], [56, 30, 7.5], [49.5, 28.5, 6], [45, 27.4, 5], [41, 26.6, 4]], neck: [51, 29], sea: [69.5, 31.5] },
    { id: 'W', a: 196, n: ['西滩', 'West shore'], p: [[0, 31.5, 9], [8, 31, 8.5], [16, 30, 7.5], [22.5, 28.5, 6], [27, 27.4, 5], [31, 26.6, 4]], neck: [21, 29], sea: [2.5, 31.5] },
  ];
  M.lane = (a) => M.LANES.find((l) => l.a === a) || M.LANES[0];
  // 六处遗迹：岛心、机关的位置、管哪条水道、通回主岛的石堤
  M.PLACE = {
    old: { c: [20.5, 46.4], r: 4.7, bell: [24.5, 44], door: [20.4, 46.6], lane: 96, way: [[24.5, 43.4], [28, 39.6], [31.4, 35.6]] },
    city: { c: [51, 46.4], r: 4.9, bell: [46.6, 44.2], door: [51, 47.4], lane: 96, way: [[46.8, 43.4], [43.8, 39.6], [40.4, 35.6]] },
    xian: { c: [62, 42], r: 4.6, bell: [59.2, 38.8], door: [62, 44.4], lane: -8, way: [[59, 38], [53, 33.6], [46.6, 29.8]] },
    tech: { c: [57.6, 16.4], r: 5, bell: [55.2, 20.6], door: [52.8, 23.8], lane: -8, way: [[54.8, 21.2], [50.4, 23], [46, 24.6]] },
    alien: { c: [14, 16.2], r: 5, bell: [16.8, 20.4], door: [14.4, 18.7], lane: 196, way: [[17.4, 21], [21.6, 23], [26, 24.6]] },
    magic: { c: [10.2, 41.6], r: 4.7, bell: [12.4, 38], door: [11, 41.2], lane: 196, way: [[13, 37.4], [19, 33.6], [25.4, 29.8]] },
  };
  // 世界门立在每座遗迹里；离门 r 以内要空着
  M.door = (x, y, r) => { for (const id in M.PLACE) { const d = M.PLACE[id].door; if (Math.hypot(x - d[0], (y - d[1] - 0.3) * 0.9) < r) return id; } return null; };
  // 草丘：月亮坐在第一座上，另外四座散在海滩上。都是缓坡，随便走上去；石像放在草丘上射得更远
  M.HILL = [{ c: [36, 26], r: 5.4 }, { c: [25, 36.4], r: 1.9, h: 3.15 }, { c: [47, 36.4], r: 1.9, h: 3.15 }, { c: [52.6, 24.4], r: 1.8, h: 3.1 }, { c: [19.4, 24.4], r: 1.8, h: 3.1 }];
  // 从月亮门口铺出去的三条石板路：起点、终点
  M.PATHS = [[[36, 29], [36, 36.6]], [[39.4, 26.6], [46.4, 28]], [[32.6, 26.6], [25.6, 28]]]; M.RAMP = [];
  // 海里的礁石柱，全在地图最外圈，只当远景
  M.CRAG = [[67.6, 21, 1.7, 6.2], [68, 49.6, 1.7, 5], [4.4, 50.4, 1.8, 5.6], [4.2, 22, 1.4, 4.8], [60.4, 55.4, 1.5, 4.6], [11.6, 55.6, 1.6, 5]];
  M.SPOT = { wreck: [46.6, 55], bones: [17.6, 36.6], garden: [30.4, 18.6], fall: [41.6, 17.4], pier: [27.4, 36.2] };
  // 走不过去的主景（相对遗迹中心的格子：x, y, 宽, 高）
  const BLK = { old: [[-1, -4, 4, 3], [-4, -3, 1, 1], [-2, -3, 1, 1], [-4, 0, 1, 1], [2, 1, 1, 1]], city: [[-3, -2, 7, 2], [-4, -4, 3, 2]], xian: [[-1, -1, 3, 2], [-4, -3, 1, 1], [-2, -4, 1, 1]], tech: [[-1, -3, 4, 4], [-4, 1, 3, 1], [1, 1, 2, 1]], alien: [[-2, -2, 4, 3], [-4, -3, 1, 2]], magic: [] };
  M.BLOCKS = [[35, 25, 3, 2], [32, 22, 3, 2], [41, 18, 2, 1], [45, 53, 3, 5]]; for (const id in BLK) for (const [x, y, w, h] of BLK[id]) M.BLOCKS.push([Math.floor(M.PLACE[id].c[0]) + x, Math.floor(M.PLACE[id].c[1]) + y, w, h]);
  // 铺了地板、不长草的地方：x, y, 半径
  M.FLOOR = [[36, 26, 2], [33.2, 23, 1.7], [41.6, 18.7, 1.7]]; for (const [id, x, y, q] of [['old', 0, 0.4, 2.3], ['city', 0.2, -0.6, 2.7], ['city', -2.2, -0.6, 1.7], ['city', 2.6, -0.6, 1.6], ['xian', 0.2, 0.2, 1.3], ['tech', 0, 0.2, 2.7], ['tech', -2.4, 0.2, 1.9], ['tech', 2.6, 0.2, 1.9], ['alien', 0, 0, 3.1], ['magic', 0, 0, 2.8]]) M.FLOOR.push([M.PLACE[id].c[0] + x, M.PLACE[id].c[1] + y, q]);
  // 电车轨道：从车站出发，横穿整片南滩
  M.TRACK = curve([[56.6, 48.2], [53, 48.8], [48.6, 48.8], [43.4, 47], [38, 45.4], [32.6, 45.6], [28.4, 48.4], [26.6, 53.6]], 6);
  M.idx = (x, y) => y * MW + x; M.inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

  // K：0 海滩（涨潮淹没） 1 坡脚的沙 2 草地 3 草丘顶 4 走不过去
  const H = (M.H = new Int16Array(PW * PH)), K = (M.K = new Uint8Array(PW * PH));
  // 画面用的混合图：R 草 / 沙的分界  G 石板路  B 阴影  A 肥沃程度
  M.SP = new Uint8Array(PW * PH * 4); M.ver = 0; M.dirtyTiles = [];
  M.h = new Float32Array(n); M.k = new Uint8Array(n); M.conn = new Uint8Array(n); M.tl = new Float32Array(n).fill(-3); M.dist = new Float32Array(n); M.B = new Array(n).fill(null);

  const seg = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = cl(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); return [Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t), t]; };
  M.curve = curve; M.LANES.forEach((l) => (l.c = curve(l.p, 6)));
  const WAYS = Object.values(M.PLACE).map((q) => curve([q.c, ...q.way], 4));
  M.onRamp = (x, y, pad) => M.RAMP.some((r) => { const [d, t] = seg(x, y, r.a, r.b); return d < r.w + (pad || 0); });

  let base = null, home = null; M.useBase = (b) => (base = b); M.key = ''; M.gen = function () {
    M.Q = null; M.key = ''; M.CX = 36; M.CY = 26; M.GX = null; if (home) { base = home; H.set(base.h); K.set(base.k); M.SP.set(base.sp); M.ver++; M.dirtyTiles = ['all']; tiles(); return; }
    // 到石板路的距离先按半格算好，再插值，手机上也能一下算完
    const GW = MW * 2 + 2, GH = MH * 2 + 2, FW = new Float32Array(GW * GH), PA = [...WAYS, ...M.PATHS];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i / 2, y = j / 2; let w = 9; for (const q of PA) for (let u = 0; u < q.length - 1; u++) { const d = seg(x, y, q[u], q[u + 1])[0]; if (d < w) w = d; } FW[j * GW + i] = w; }
    const bl = (F, x, y) => { const X = x * 2, Y = y * 2, i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = j * GW + i; return (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + GW] * (1 - u) + F[q + GW + 1] * u) * v; };
    // 从月亮往外的剖面：草丘 → 草坡 → 金色沙滩 → 湿沙 → 海
    const PR = [[0, 3.5], [2.8, 3.46], [5.4, 3.1], [9, 2.46], [11.4, 1.98], [18, 1.56], [27, 1.02], [33, -1.6]], prof = (r) => { for (let i = 0; i < PR.length - 1; i++) if (r < PR[i + 1][0]) return lerp(PR[i][1], PR[i + 1][1], (r - PR[i][0]) / (PR[i + 1][0] - PR[i][0])); return -1.6; };
    for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
      const x = (i + 0.5) / T, y = (j + 0.5) / T, q = j * PW + i, n1 = vn(x, y, 6, 1) - 0.5, n2 = vn(x, y, 2.3, 2) - 0.5, n3 = vn(x, y, 0.7, 3) - 0.5;
      // 北边是牧场，草地一直连到山脚；东、南、西三面是敞开的海滩
      const r = Math.hypot((x - 36) * 0.86, (y - 26.2) * (y < 26.2 ? 0.6 : 1)) + (n1 * 2.6 + n2 * 0.8) * ss(4, 9, Math.hypot(x - 36, y - 26)), wd = bl(FW, x, y); let h = prof(r) + (n1 * 0.16 + n2 * 0.07) * ss(11, 15, r), k = r < 5.4 ? 3 : r < 9.4 ? 2 : r < 11.6 ? 1 : 0, gk = 0;
      // 遗迹小岛：坡很缓，从沙滩上直接走上去
      let isl = 9; for (const id in M.PLACE) { const p = M.PLACE[id], d = Math.hypot(x - p.c[0], (y - p.c[1]) * 1.12) - p.r; if (d < isl) isl = d; } isl += n1 * 1.6 + n2 * 0.9;
      if (isl < 3.6) { const hi = isl < 0 ? 2.86 : lerp(2.86, 1.2, ss(-0.4, 3.6, isl)); if (hi > h) { h = hi; k = isl < 0 ? 2 : isl < 1.2 ? 1 : 0; } }
      // 散在海滩上的草丘
      for (const o of M.HILL) if (o.h) { const d = Math.hypot(x - o.c[0], (y - o.c[1]) * 1.06) + n1 * 0.9 + n2 * 0.5; if (d < o.r + 2.4) { const t = ss(o.r + 2.3, o.r * 0.35, d), top = lerp(h, o.h, t); if (top > h) h = top; if (d < o.r) k = 3; else if (d < o.r + 0.9 && k < 2) k = 2; gk = Math.max(gk, cl(0.5 + (o.r + 0.7 - d) * 0.6, 0, 1)); } }
      // 北边的大山
      { const w1 = vn(x, y, 9, 11) - 0.5, w2 = vn(x, y, 3.4, 12) - 0.5, m = Math.hypot((x - 36) / 17.5, (y - 6.4) / 10.4) + n1 * 0.2 + n2 * 0.09 + Math.max(0, 0.8 - Math.abs(y - 6) * 0.1) * w1 * 0.55, gx = Math.abs(x - 41.6); if (m < 1) { const st = Math.max(0, (1 - m) * 14.5 + w2 * 2.2 * ss(0, 0.15, 1 - m)), sz = 2.3, lay = Math.floor(st / sz) * sz + ss(0.05, 0.42, (st / sz) % 1) * sz, top = 3.2 + lerp(lay, st, 0.22) + n2 * 0.5 - (gx < 1.5 ? (1 - gx / 1.5) * 0.9 : 0); if (top > h) { h = Math.min(15, top); k = 4; } } }
      for (const c of M.CRAG) { const d = Math.hypot(x - c[0], y - c[1]) + n2 * 0.9 + n3 * 0.3; if (d < c[2] + 0.5) { const t = ss(c[2] + 0.4, c[2] * 0.35, d), top = lerp(h, c[3] - vn(x, y, 0.9, 7) * 1.1, t); if (top > h + 0.25) { h = top; k = 4; } } }
      if (i < 3 || j < 3 || i >= PW - 3 || j >= PH - 3) k = 4;
      H[q] = Math.round(h * 1000); K[q] = k;
      const gr = Math.max(cl(0.5 + (9.5 - r) * 0.22, 0, 1), cl(0.5 - (isl + 0.1) * 0.3, 0, 1), gk);
      let pv = Math.max(0, 1 - wd / 1.45);
      { const d = Math.abs(Math.hypot(x - 36, (y - 26) * 1.0) - 2.7); pv = Math.max(pv, 1 - d / 1.1); }
      M.SP[q * 4] = (k === 3 || (k === 4 && h > 3.2) ? 1 : gr) * 255; M.SP[q * 4 + 1] = cl(pv, 0, 1) * 255; M.SP[q * 4 + 3] = vn(x, y, 5, 9) * 255;
    }
    M.shade(H, M.SP); base = home = { h: H.slice(), k: K.slice(), sp: M.SP.slice() }; M.ver++; M.dirtyTiles = ['all']; tiles();
  };
  // 环境遮蔽：比周围低的地方暗一点，崖脚和水渠边最明显
  M.shade = function (H, SP) {
    const B1 = new Float32Array(PW * PH), B2 = new Float32Array(PW * PH), blur = (rad) => { for (let j = 0; j < PH; j++) { let s = 0, c = 0; for (let i = -rad; i < PW; i++) { if (i + rad < PW) { s += H[j * PW + i + rad]; c++; } if (i - rad - 1 >= 0) { s -= H[j * PW + i - rad - 1]; c--; } if (i >= 0) B1[j * PW + i] = s / c; } } for (let i = 0; i < PW; i++) { let s = 0, c = 0; for (let j = -rad; j < PH; j++) { if (j + rad < PH) { s += B1[(j + rad) * PW + i]; c++; } if (j - rad - 1 >= 0) { s -= B1[(j - rad - 1) * PW + i]; c--; } if (j >= 0) B2[j * PW + i] = s / c; } } };
    const ao = new Float32Array(PW * PH); for (const [rad, w] of [[4, 0.5], [12, 0.34]]) { blur(rad); for (let i = 0; i < ao.length; i++) ao[i] += Math.max(-0.4, (B2[i] - H[i]) / 1000) * w; }
    for (let i = 0; i < ao.length; i++) SP[i * 4 + 2] = cl(1 - ao[i], 0.25, 1) * 255;
  };
  // 树：山上是松林，岛上按疏密成片，沙滩上几棵椰子；不挡台阶、石板路和水道
  M.trees = function (blocked) {
    const o = [], near = (x, y, d) => o.some((t) => Math.hypot(t.x - x, t.z - y) < d); for (let y = 2; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) { const i = M.idx(x, y), k = M.k[i], q = ih(x, y, 81), v = vn(x, y, 4.5, 82), X = x + 0.5 + (ih(x, y, 83) - 0.5) * 0.5, Y = y + 0.5 + (ih(x, y, 84) - 0.5) * 0.5, sp = ((((Y * T) | 0) * PW + ((X * T) | 0)) * 4), pv = M.SP[sp + 1] / 255, s = 0.85 + ih(x, y, 85) * 0.4, r = q * 60; if (blocked(x, y)) continue; if (k < 4 && Math.hypot(X - 36, Y - 26.5) < 9.4) continue; /* 月亮脚下留空 */
      if (k === 4 && y < 17 && Math.abs(M.hy(X + 0.5, Y) - M.hy(X - 0.5, Y)) + Math.abs(M.hy(X, Y + 0.5) - M.hy(X, Y - 0.5)) < 0.75 && M.hy(X, Y) > 3.4 && M.hy(X, Y) < 12 && Math.abs(X - 41.6) > 1.6) { if (q < 0.5 && !near(X, Y, 1.1)) o.push({ k: q < 0.38 ? 'pine' : 'oak', x: X, z: Y, s, r }); continue; }
      if (pv > 0.3 || M.onRamp(X, Y, 1.1) || M.HILL.slice(1).some((h) => Math.hypot(h.c[0] - X, h.c[1] - Y) < 2.4) || Object.values(M.PLACE).some((p) => Math.hypot(p.bell[0] - X, p.bell[1] - Y) < 1.8)) continue; const isl = Object.keys(M.PLACE).find((p) => Math.hypot(M.PLACE[p].c[0] - X, M.PLACE[p].c[1] - Y) < M.PLACE[p].r + 0.6);
      if (k === 2 && isl) { const c = M.PLACE[isl].c; if (Math.hypot(c[0] - X, c[1] - Y) > 3.5 && q < 0.3 && isl !== 'tech' && isl !== 'alien' && !near(X, Y, 1.5)) o.push({ k: { old: 'oak', city: 'pink', xian: 'pine', magic: 'pink' }[isl], x: X, z: Y, s, r, b: 1 }); continue; }
      if (k === 2 && M.SP[sp] > 140 && q < (v > 0.58 ? 0.2 : 0.02) && !near(X, Y, 2.7)) o.push({ k: v > 0.72 ? 'pine' : ih(x, y, 86) < 0.16 ? 'pink' : 'oak', x: X, z: Y, s, r, b: 1 }); else if (k === 1 && M.h[i] > 1.9 && q < 0.035 && !near(X, Y, 4)) o.push({ k: 'palm', x: X, z: Y, s: s * 1.05, r, b: 1 }); else if ((k === 2 || k === 3) && q > 0.955 && !near(X, Y, 1) && Math.hypot(X - 36, Y - 26) > 3.4) o.push({ k: 'bush', x: X, z: Y, s, r }); }
    return (M.TREES = o);
  };
  const tiles = () => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const c = (y * T + T / 2) * PW + x * T + T / 2; M.h[M.idx(x, y)] = H[c] / 1000; M.k[M.idx(x, y)] = K[c]; } }; M.tiles = tiles;
  // 某一点的地面高度（双线性），画面和镜头用
  M.hy = (x, y) => { const fx = cl(x * T - 0.5, 0, PW - 1.001), fy = cl(y * T - 0.5, 0, PH - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, q = j * PW + i; return ((H[q] * (1 - u) + H[q + 1] * u) * (1 - v) + (H[q + PW] * (1 - u) + H[q + PW + 1] * u) * v) / 1000; };

  /* —— 水渠：把一格挖低，四角磨圆 —— */
  const DW = 1.02; M.paintTile = function (tx, ty) {
    for (const [ax, ay] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = tx + ax, y = ty + ay; if (!M.inb(x, y)) continue; const b = M.B[M.idx(x, y)], di = b && b.v === 'ditch';
      const op = (dx, dy) => { const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) return false; const o = M.B[M.idx(X, Y)]; return (o && o.v === 'ditch') || M.h[M.idx(X, Y)] < 1.35; }, L = di && op(-1, 0), R = di && op(1, 0), U = di && op(0, -1), D = di && op(0, 1);
      for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const q = (y * T + j) * PW + x * T + i, h0 = base.h[q]; if (!di) { H[q] = h0; continue; } const u = (i + 0.5) / T, v = (j + 0.5) / T, dx = Math.min(L ? 1 : u, R ? 1 : 1 - u), dy = Math.min(U ? 1 : v, D ? 1 : 1 - v), e = Math.min(dx, dy); H[q] = Math.min(h0, h0 + (DW * 1000 - h0) * ss(0.1, 0.3, e)); } M.dirtyTiles.push([x, y]); }
    M.ver++;
  };

  /* —— 水从哪来：从海里一格一格连过来 —— */
  const Q = new Int32Array(n);
  M.flood = function (L, out) {
    const c = out || M.conn; if (M.Q) { for (let i = 0; i < n; i++) c[i] = M.h[i] < L ? 1 : 0; return; } /* 门里没有堤坝挡水，几座岛围起来的中间也是海 */ c.fill(0); let a = 0, b = 0; const seed = (i) => { if (!c[i] && M.hAt(i) < L) { c[i] = 1; Q[b++] = i; } };
    for (let x = 0; x < MW; x++) for (const y of [0, MH - 1]) seed(M.idx(x, y)); for (let y = 0; y < MH; y++) for (const x of [0, MW - 1]) seed(M.idx(x, y));
    while (a < b) { const i = Q[a++], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (c[j] || M.hAt(j) >= L) continue; c[j] = 1; Q[b++] = j; } }
  };
  M.hAt = (i) => { const b = M.B[i]; return b && b.v === 'dyke' ? 9 : b && b.v === 'ditch' ? Math.min(M.h[i], DW) : M.h[i]; };
  // 每格的水面高度慢慢跟上：新挖的渠看得见水灌进来，围起来的水慢慢渗掉
  M.level = function (L, dt) {
    const { conn, tl } = M;
    for (let i = 0; i < n; i++) {
      let ok = conn[i]; const h = M.hAt(i);
      if (!ok && h >= L && h < 9) { const x = i % MW, y = (i / MW) | 0; for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1 && !ok; dx++) if (M.inb(x + dx, y + dy) && conn[M.idx(x + dx, y + dy)]) ok = 1; }
      if (ok) { if (tl[i] < L) tl[i] = Math.min(L, (tl[i] < L - 0.7 ? Math.max(tl[i], h < 9 ? Math.min(h - 0.05, L) : L) : tl[i]) + 0.9 * dt); else tl[i] = Math.max(L, tl[i] - 0.5 * dt); }
      else if (tl[i] > -2) tl[i] -= (tl[i] < M.h[i] - 0.1 ? 3 : 0.16) * dt;
    }
  };
  M.snap = (L) => { M.flood(L); for (let i = 0; i < n; i++) M.tl[i] = M.conn[i] ? L : -2; M.level(L, 9); };
  M.depthAt = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); if (!M.inb(tx, ty)) return 1; const px = cl((x * T) | 0, 0, PW - 1), py = cl((y * T) | 0, 0, PH - 1); return Math.max(0, M.tl[M.idx(tx, ty)] - H[py * PW + px] / 1000); };
  M.wetTile = (i) => { const b = M.B[i]; return !(b && b.v === 'dyke') && M.tl[i] > M.hAt(i) + 0.03; };

  /* —— 敌人怎么走：水里快、岸上慢，所以它们顺着水道来 —— */
  const heap = []; const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[k][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return r; };
  M.edge = (i, j) => M.k[i] !== 4 && M.k[j] !== 4;
  M.route = function (props, wet, out) { // wet：预告用，按「涨潮以后」哪里有水来算
    const D = out || M.dist; D.fill(1e9); heap.length = 0; const s = M.GX == null ? M.idx(Math.floor(M.CX), Math.floor(M.CY)) : M.idx(cl(Math.floor(M.GX), 0, MW - 1), cl(Math.floor(M.GY), 0, MH - 1)); D[s] = 0; push(0, s);
    while (heap.length) { const [d, i] = pop(); if (d > D[i] + 1e-3) continue; const x = i % MW, y = (i / MW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (!M.edge(i, j) || props[j]) continue; if (dx && dy) { const a = M.idx(X, y), b = M.idx(x, Y); if (!M.edge(i, a) || !M.edge(i, b) || !M.edge(j, a) || !M.edge(j, b) || props[a] || props[b] || solid(a) || solid(b)) continue; }
        const b = M.B[j], w = (wet ? wet[j] && M.hAt(j) < 9 : M.wetTile(j)) ? 1 : 2.4, e = d + (w + (b ? (b.v === 'dyke' ? 12 : b.v === 'ditch' || b.v === 'plot' ? 0 : 9) : 0)) * (dx && dy ? 1.41 : 1); if (e < D[j] - 1e-3) { D[j] = e; push(e, j); } } }
  };
  // 从某格沿着最省力的方向走一步
  M.next = function (i, props, D) {
    D = D || M.dist; const x = i % MW, y = (i / MW) | 0; let b = -1, bd = D[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (D[j] >= bd || (M.k[i] === 4 ? M.k[j] === 4 : !M.edge(i, j)) || props[j]) continue; if (dx && dy && M.k[i] !== 4) { const p = M.idx(X, y), q = M.idx(x, Y); if (!M.edge(i, p) || !M.edge(i, q) || !M.edge(j, p) || !M.edge(j, q) || props[p] || props[q] || solid(p) || solid(q)) continue; } bd = D[j]; b = j; }
    return b;
  };
  const solid = (i) => M.B[i] && M.B[i].v !== 'ditch' && M.B[i].v !== 'plot'; M.solid = solid;
})();
