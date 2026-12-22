/* 潮汐灯塔 — 地形、水位、水往哪流
   整张地图是一张「高度图」，海平面 S.L 升降时海岸线自己跟着走。
   地图是手工布局的：灯塔在中间的高岗上，三条水道从海里通进来，每条都有一个窄口、一处制高点、两处遗迹。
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
  // 三条水道：从海里到灯塔脚下。第三个数是半宽，中间最窄的地方就是窄口
  M.LANES = [
    { id: 'S', a: 96, n: ['南水道', 'South channel'], p: [[33, 60, 3.4], [31, 54, 3], [34, 48.5, 2.5], [35.4, 42, 1.35], [38.4, 37.6, 1.7], [36.4, 34, 1.9]], neck: [35.4, 42], sea: [33, 57.5] },
    { id: 'E', a: -8, n: ['东水道', 'East channel'], p: [[72, 34, 3.4], [64, 33.4, 3], [57.5, 29.6, 2.5], [51, 29.2, 1.35], [46.6, 27.2, 1.7], [43.8, 26, 1.9]], neck: [51, 29.2], sea: [69.5, 34] },
    { id: 'W', a: 196, n: ['西水道', 'West channel'], p: [[0, 30, 3.4], [8, 32, 3], [14.6, 28.4, 2.5], [21, 29.8, 1.35], [25.4, 27.6, 1.7], [28.2, 26, 1.9]], neck: [21, 29.8], sea: [2.5, 30.4] },
  ];
  M.lane = (a) => M.LANES.find((l) => l.a === a) || M.LANES[0];
  // 六处遗迹：岛心、机关的位置、管哪条水道、通回主岛的石堤
  M.PLACE = {
    old: { c: [25.6, 47.4], r: 4.7, bell: [29.6, 45], lane: 96, way: [[29.5, 44], [30.2, 41], [31, 38]] },
    city: { c: [45, 47.6], r: 4.9, bell: [40.6, 45.4], lane: 96, way: [[42, 44], [42, 41], [41.6, 38]] },
    xian: { c: [58.6, 39], r: 4.6, bell: [55.8, 35.8], lane: -8, way: [[55, 36], [51.6, 34.6], [47.6, 32.6]] },
    tech: { c: [56, 18.4], r: 5, bell: [53.6, 22.6], lane: -8, way: [[52, 20.4], [48.6, 21.4], [45.6, 22]] },
    alien: { c: [15, 17.4], r: 5, bell: [17.8, 21.6], lane: 196, way: [[19.6, 20], [23, 21], [26.4, 22]] },
    magic: { c: [12.6, 40.4], r: 4.7, bell: [14.8, 36.8], lane: 196, way: [[16.6, 37.6], [20.4, 35.8], [24.6, 33.2]] },
  };
  // 高台：灯塔岗 + 窄口旁边的瞭望台。石像放在高台上射得更远
  M.HILL = [{ c: [36, 26], r: 5.7, h: 4.5 }, { c: [31.2, 39.6], r: 1.75, h: 3.9 }, { c: [51.6, 24.9], r: 1.75, h: 3.9 }, { c: [20.4, 34], r: 1.75, h: 3.9 }];
  // 台阶：起点（高处）→ 终点（低处）、半宽
  M.RAMP = [{ a: [36, 30.2], b: [36, 33.4], w: 1.45, s: 1 }, { a: [40.4, 26], b: [43.4, 26], w: 1.4, s: 1 }, { a: [31.6, 26], b: [28.6, 26], w: 1.4, s: 1 }, { a: [31.6, 38.6], b: [32.4, 36.2], w: 0.95 }, { a: [50.6, 24.6], b: [48.2, 24], w: 0.95 }, { a: [21.4, 33.4], b: [23.6, 32.2], w: 0.95 }];
  // 窄口两边的礁石，走不过去
  M.CRAG = [[32.3, 42.6, 1.25, 5.2], [38.5, 42.2, 1.35, 6], [51.4, 32.4, 1.35, 5.6], [49.4, 26.2, 0.8, 4.4], [20.8, 26.6, 1.3, 5.8], [22.6, 32.4, 0.7, 4], [64, 25, 2, 6.4], [66.5, 47, 1.7, 5], [5.5, 47.5, 1.9, 5.8], [6, 23.6, 1.4, 4.6], [52, 54.5, 1.6, 4.6], [18.4, 55.4, 1.7, 5]];
  M.SPOT = { wreck: [40.6, 54.4], bones: [6.6, 36.2], garden: [30.4, 18.6], fall: [41.6, 17.4], pier: [27.4, 36.2] };
  // 走不过去的主景（相对遗迹中心的格子：x, y, 宽, 高）
  const BLK = { old: [[-1, -4, 4, 3], [-4, -3, 1, 1], [-2, -3, 1, 1], [-4, 0, 1, 1], [2, 1, 1, 1]], city: [[-3, -2, 7, 2], [-4, -4, 3, 2]], xian: [[-1, -1, 3, 2], [-4, -3, 1, 1], [-2, -4, 1, 1]], tech: [[-1, -3, 4, 4], [-4, 1, 3, 1], [1, 1, 2, 1]], alien: [[-2, -2, 4, 3], [-4, -3, 1, 2]], magic: [] };
  M.BLOCKS = [[35, 25, 3, 2], [32, 22, 3, 2], [29, 18, 4, 3], [41, 18, 2, 1], [39, 52, 3, 5]]; for (const id in BLK) for (const [x, y, w, h] of BLK[id]) M.BLOCKS.push([Math.floor(M.PLACE[id].c[0]) + x, Math.floor(M.PLACE[id].c[1]) + y, w, h]);
  // 铺了地板、不长草的地方：x, y, 半径
  M.FLOOR = [[25.6, 47.8, 2.3], [45.2, 47, 2.7], [42.8, 47, 1.7], [47.6, 47, 1.6], [58.8, 39.2, 1.3], [56, 18.6, 2.7], [53.6, 18.6, 1.9], [58.6, 18.6, 1.9], [15, 17.4, 3.1], [12.6, 40.4, 2.8], [33.2, 23, 1.7], [36, 26, 2], [30.4, 19.6, 2.3], [41.6, 18.7, 1.7]];
  // 电车轨道：从车站出发，扎进南水道
  M.TRACK = curve([[50.6, 49.4], [47, 50], [42.6, 50.2], [38, 50.4], [33, 50.6], [28.4, 51.6], [24.6, 52.6]], 6);
  M.idx = (x, y) => y * MW + x; M.inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

  // K：0 海床 1 沙滩 2 低地 3 高台 4 走不过去 5 台阶
  const H = (M.H = new Int16Array(PW * PH)), K = (M.K = new Uint8Array(PW * PH));
  // 画面用的混合图：R 草 / 沙的分界  G 石板路  B 阴影  A 肥沃程度
  M.SP = new Uint8Array(PW * PH * 4); M.ver = 0; M.dirtyTiles = [];
  M.h = new Float32Array(n); M.k = new Uint8Array(n); M.conn = new Uint8Array(n); M.tl = new Float32Array(n).fill(-3); M.dist = new Float32Array(n); M.B = new Array(n).fill(null);

  const seg = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = cl(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); return [Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t), t]; };
  M.curve = curve; M.LANES.forEach((l) => (l.c = curve(l.p, 6)));
  const WAYS = Object.values(M.PLACE).map((q) => curve([q.c, ...q.way], 4));
  M.onRamp = (x, y, pad) => M.RAMP.some((r) => { const [d, t] = seg(x, y, r.a, r.b); return d < r.w + (pad || 0); });

  let base = null; M.gen = function () {
    if (base) { H.set(base.h); K.set(base.k); M.ver++; M.dirtyTiles = ['all']; tiles(); return; }
    // 到水道和石堤的距离先按半格算好，再插值，手机上也能一下算完
    const GW = MW * 2 + 2, GH = MH * 2 + 2, FL = new Float32Array(GW * GH), FW = new Float32Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i / 2, y = j / 2; let e = 9; for (const l of M.LANES) for (let u = 0; u < l.c.length - 1; u++) { const [d, t] = seg(x, y, l.c[u], l.c[u + 1]), v = d - l.c[u][2] - (l.c[u + 1][2] - l.c[u][2]) * t; if (v < e) e = v; } FL[j * GW + i] = e; let w = 9; for (const q of WAYS) for (let u = 0; u < q.length - 1; u++) { const d = seg(x, y, q[u], q[u + 1])[0]; if (d < w) w = d; } FW[j * GW + i] = w; }
    const bl = (F, x, y) => { const X = x * 2, Y = y * 2, i = X | 0, j = Y | 0, u = X - i, v = Y - j, q = j * GW + i; return (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + GW] * (1 - u) + F[q + GW + 1] * u) * v; };
    for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
      const x = (i + 0.5) / T, y = (j + 0.5) / T, q = j * PW + i, n1 = vn(x, y, 6, 1) - 0.5, n2 = vn(x, y, 2.3, 2) - 0.5, n3 = vn(x, y, 0.7, 3) - 0.5;
      let r = Math.hypot((x - 36) * 0.86, (y - 26.6) * 1.05) + n1 * 3.6 + n2 * 1.1 + n3 * 0.25, h, k;
      // 遗迹小岛和石堤：并进主岛的轮廓
      let isl = 9; for (const id in M.PLACE) { const p = M.PLACE[id], d = Math.hypot(x - p.c[0], (y - p.c[1]) * 1.12) - p.r; if (d < isl) isl = d; } isl += n1 * 1.6 + n2 * 0.9;
      const wd = bl(FW, x, y);
      if (r < 13.6) { h = lerp(2.78, 2.42, (r - 6) / 7.6); k = 2; } else if (r < 16) { h = lerp(2.4, 1.62, (r - 13.6) / 2.4); k = 1; } else if (r < 24.5) { h = lerp(1.58, 0.98, (r - 16) / 8.5) + n1 * 0.16; k = 0; } else { h = lerp(1, -1.6, (r - 24.5) / 6) + n1 * 0.2; k = 0; }
      if (isl < 3.4) { const hi = isl < 0 ? 2.98 : isl < 1.5 ? lerp(2.96, 1.7, isl / 1.5) : lerp(1.7, 1, (isl - 1.5) / 1.9); if (hi > h) { h = hi; k = isl < 0 ? 2 : isl < 1.3 ? 1 : 0; } }
      if (wd < 1.9) { const hw = lerp(2.86, 1.5, (wd - 0.75) / 1.1); if (hw > h) { h = hw; k = wd < 1.05 ? (k === 0 ? 1 : k) : k; } }
      // 水道
      const e = bl(FL, x, y) + n2 * 0.5, grassCut = e; if (e < 1.05) { const bed = 1.14 + n2 * 0.1, hh = lerp(bed, Math.max(h, bed), ss(-0.15, 1.05, e)); if (hh < h) { h = hh; if (e < 0.55) k = 0; else if (e < 0.95 && k === 2) k = 1; } }
      // 高台：边缘是陡崖
      let edge = 0; for (const o of M.HILL) { const d = Math.hypot(x - o.c[0], (y - o.c[1]) * 1.06) + (o.r > 3 ? n1 * 1.1 + n2 * 0.7 : n2 * 0.35) - o.r; if (d < 0.55) { const t = ss(0.5, 0, d); if (o.h > h) { h = lerp(h, o.h + n1 * 0.12, t); if (d < 0.25) k = 3; else if (k !== 3) k = 4; } if (d < 0) edge = Math.max(edge, 1 - Math.min(1, -d / 0.6)); } }
      // 北边的大山
      { const w1 = vn(x, y, 9, 11) - 0.5, w2 = vn(x, y, 3.4, 12) - 0.5, m = Math.hypot((x - 36) / 17.5, (y - 6.4) / 10.4) + n1 * 0.2 + n2 * 0.09 + Math.max(0, 0.8 - Math.abs(y - 6) * 0.1) * w1 * 0.55, gx = Math.abs(x - 41.6); if (m < 1) { const st = Math.max(0, (1 - m) * 14.5 + w2 * 2.2 * ss(0, 0.15, 1 - m)), sz = 2.3, lay = Math.floor(st / sz) * sz + ss(0.05, 0.42, (st / sz) % 1) * sz, top = 3.2 + lerp(lay, st, 0.22) + n2 * 0.5 - (gx < 1.5 ? (1 - gx / 1.5) * 0.9 : 0); if (top > h) { h = Math.min(15, top); k = 4; } } }
      for (const c of M.CRAG) { const d = Math.hypot(x - c[0], y - c[1]) + n2 * 0.9 + n3 * 0.3; if (d < c[2] + 0.5) { const t = ss(c[2] + 0.4, c[2] * 0.35, d), top = lerp(h, c[3] - vn(x, y, 0.9, 7) * 1.1, t); if (top > h + 0.25) { h = top; k = 4; } } }
      // 台阶最后算，压在所有东西上面
      for (const o of M.RAMP) { const [d, t] = seg(x, y, o.a, o.b); if (d < o.w) { const lo = o.h1 || 2.66, hi = o.s ? 4.5 : 3.9; h = lerp(hi, lo, smo(t) * 0.35 + t * 0.65); k = 5; } else if (d < o.w + 0.3 && k === 4) k = 4; }
      if (i < 3 || j < 3 || i >= PW - 3 || j >= PH - 3) k = 4;
      H[q] = Math.round(h * 1000); K[q] = k;
      const g = cl(0.5 + (13.2 - r) * 0.16, 0, 1), gi = cl(0.5 - (isl + 0.35) * 0.28, 0, 1), gr = Math.min(Math.max(g, gi), cl(0.5 + (grassCut - 1.0) * 0.3, 0, 1));
      let pv = Math.max(0, 1 - wd / 1.5); for (const o of M.RAMP) { const [d, t] = seg(x, y, o.a, o.b); if (o.s) pv = Math.max(pv, 1 - d / 2.1); }
      { const d = Math.abs(Math.hypot(x - 36, (y - 26) * 1.0) - 2.7); pv = Math.max(pv, 1 - d / 1.1); }
      M.SP[q * 4] = (k === 3 || h > 3.2 ? 1 : gr) * 255; M.SP[q * 4 + 1] = cl(pv, 0, 1) * 255; M.SP[q * 4 + 3] = vn(x, y, 5, 9) * 255;
    }
    // 环境遮蔽：比周围低的地方暗一点，崖脚和水渠边最明显
    const B1 = new Float32Array(PW * PH), B2 = new Float32Array(PW * PH), blur = (rad) => { for (let j = 0; j < PH; j++) { let s = 0, c = 0; for (let i = -rad; i < PW; i++) { if (i + rad < PW) { s += H[j * PW + i + rad]; c++; } if (i - rad - 1 >= 0) { s -= H[j * PW + i - rad - 1]; c--; } if (i >= 0) B1[j * PW + i] = s / c; } } for (let i = 0; i < PW; i++) { let s = 0, c = 0; for (let j = -rad; j < PH; j++) { if (j + rad < PH) { s += B1[(j + rad) * PW + i]; c++; } if (j - rad - 1 >= 0) { s -= B1[(j - rad - 1) * PW + i]; c--; } if (j >= 0) B2[j * PW + i] = s / c; } } };
    const ao = new Float32Array(PW * PH); for (const [rad, w] of [[4, 0.5], [12, 0.34]]) { blur(rad); for (let i = 0; i < ao.length; i++) ao[i] += Math.max(-0.4, (B2[i] - H[i]) / 1000) * w; }
    for (let i = 0; i < ao.length; i++) M.SP[i * 4 + 2] = cl(1 - ao[i], 0.25, 1) * 255;
    base = { h: H.slice(), k: K.slice() }; M.ver++; M.dirtyTiles = ['all']; tiles();
  };
  // 树：山上是松林，岛上按疏密成片，沙滩上几棵椰子；不挡台阶、石板路和水道
  M.trees = function (blocked) {
    const o = [], near = (x, y, d) => o.some((t) => Math.hypot(t.x - x, t.z - y) < d); for (let y = 2; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) { const i = M.idx(x, y), k = M.k[i], q = ih(x, y, 81), v = vn(x, y, 4.5, 82), X = x + 0.5 + (ih(x, y, 83) - 0.5) * 0.5, Y = y + 0.5 + (ih(x, y, 84) - 0.5) * 0.5, sp = ((((Y * T) | 0) * PW + ((X * T) | 0)) * 4), pv = M.SP[sp + 1] / 255, s = 0.85 + ih(x, y, 85) * 0.4, r = q * 60; if (blocked(x, y)) continue;
      if (k === 4 && y < 17 && Math.abs(M.hy(X + 0.5, Y) - M.hy(X - 0.5, Y)) + Math.abs(M.hy(X, Y + 0.5) - M.hy(X, Y - 0.5)) < 0.75 && M.hy(X, Y) > 3.4 && M.hy(X, Y) < 12 && Math.abs(X - 41.6) > 1.6) { if (q < 0.5 && !near(X, Y, 1.1)) o.push({ k: q < 0.38 ? 'pine' : 'oak', x: X, z: Y, s, r }); continue; }
      if (pv > 0.3 || M.onRamp(X, Y, 1.1) || M.HILL.slice(1).some((h) => Math.hypot(h.c[0] - X, h.c[1] - Y) < 2.4) || Object.values(M.PLACE).some((p) => Math.hypot(p.bell[0] - X, p.bell[1] - Y) < 1.8)) continue; const isl = Object.keys(M.PLACE).find((p) => Math.hypot(M.PLACE[p].c[0] - X, M.PLACE[p].c[1] - Y) < M.PLACE[p].r + 0.6);
      if (k === 2 && isl) { const c = M.PLACE[isl].c; if (Math.hypot(c[0] - X, c[1] - Y) > 3.5 && q < 0.3 && isl !== 'tech' && isl !== 'alien' && !near(X, Y, 1.5)) o.push({ k: { old: 'oak', city: 'pink', xian: 'pine', magic: 'pink' }[isl], x: X, z: Y, s, r, b: 1 }); continue; }
      if (k === 2 && M.SP[sp] > 140 && q < (v > 0.58 ? 0.26 : 0.025) && !near(X, Y, 1.7)) o.push({ k: v > 0.72 ? 'pine' : ih(x, y, 86) < 0.16 ? 'pink' : 'oak', x: X, z: Y, s, r, b: 1 }); else if (k === 1 && M.h[i] > 1.9 && q < 0.06 && !near(X, Y, 3)) o.push({ k: 'palm', x: X, z: Y, s: s * 1.05, r, b: 1 }); else if ((k === 2 || k === 3) && q > 0.955 && !near(X, Y, 1) && Math.hypot(X - 36, Y - 26) > 3.4) o.push({ k: 'bush', x: X, z: Y, s, r }); }
    return (M.TREES = o);
  };
  const tiles = () => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const c = (y * T + T / 2) * PW + x * T + T / 2; M.h[M.idx(x, y)] = H[c] / 1000; M.k[M.idx(x, y)] = K[c]; } };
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
    const c = out || M.conn; c.fill(0); let a = 0, b = 0; const seed = (i) => { if (!c[i] && M.hAt(i) < L) { c[i] = 1; Q[b++] = i; } };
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
  M.edge = (i, j) => { const a = M.k[i], b = M.k[j]; if (a === 4 || b === 4) return false; return !((a === 3 && b < 3) || (b === 3 && a < 3)); };
  M.route = function (props, wet, out) { // wet：预告用，按「涨潮以后」哪里有水来算
    const D = out || M.dist; D.fill(1e9); heap.length = 0; const s = M.idx(Math.floor(M.CX), Math.floor(M.CY)); D[s] = 0; push(0, s);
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
