/* 潮汐灯塔 — 地形、水位、水往哪流
   整张地图是一张「高度图」：每个像素都有高度，海平面 S.L 升降时，海岸线自己就跟着走。
   水要从海里连过来才会淹：堤坝围住的地方是干的，挖出来的水渠会把水引进来。 */
(function () {
  const BI = window.BI, T = 16, MW = 54, MH = 42, PW = MW * T, PH = MH * T;
  const M = (BI.TM = { T, MW, MH, PW, PH, CX: 27, CY: 20.5 });
  const ih = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smo = (f) => f * f * (3 - 2 * f);
  const vn = (x, y, sc, s) => { const gx = x / sc, gy = y / sc, i = Math.floor(gx), j = Math.floor(gy), fx = smo(gx - i), fy = smo(gy - j), a = ih(i, j, s), b = ih(i + 1, j, s), c = ih(i, j + 1, s), d = ih(i + 1, j + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  M.ih = ih; M.vn = vn;
  const hx = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgb = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
  const C = (h) => { const q = hx(h); return rgb(q[0], q[1], q[2]); };
  const mixc = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return rgb(f(0), f(8), f(16)); };
  M.C = C; M.mixc = mixc;

  // K：0 海床 1 沙滩 2 低地 3 高台 4 崖壁 5 台阶
  const H = (M.H = new Int16Array(PW * PH)), K = (M.K = new Uint8Array(PW * PH)), G32 = (M.G32 = new Int32Array(PW * PH)), W32 = (M.W32 = new Int32Array(PW * PH));
  const n = MW * MH;
  M.h = new Float32Array(n); M.k = new Uint8Array(n); M.conn = new Uint8Array(n); M.tl = new Float32Array(n).fill(-9); M.dist = new Float32Array(n); M.B = new Array(n).fill(null);
  M.RAMPS = [[96, '南'], [-8, '东'], [196, '西']].map(([a, d]) => { const r = a * Math.PI / 180; return { c: Math.cos(r), s: Math.sin(r), d }; });
  M.TEMPLE = [38, 32]; M.SAUCER = [12.5, 11]; M.idx = (x, y) => y * MW + x;
  M.inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

  M.gen = function () {
    const CX = M.CX * T, CY = M.CY * T;
    const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
    // —— 高度和分类 ——
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, dx = (x - CX) / T, dy = (y - CY) / T, r0 = Math.hypot(dx * 0.93, dy * 1.18);
      const r = r0 + (vn(x, y, 96, 1) - 0.5) * 5.4 + (vn(x, y, 36, 2) - 0.5) * 2.2 + (vn(x, y, 9, 3) - 0.5) * 0.35;
      const rp = Math.hypot(dx, dy * 1.25) + (vn(x, y, 40, 4) - 0.5) * 1.8 + (vn(x, y, 11, 5) - 0.5) * 0.4;
      let h, k;
      if (rp < 5.2) { h = 3.5; k = 3; }
      else if (r < 11) { h = lerp(2.74, 2.36, (r - 5.5) / 5.5); k = 2; }
      else if (r < 13.4) { h = lerp(2.3, 1.62, (r - 11) / 2.4); k = 1; }
      else if (r < 20) { h = lerp(1.56, 0.86, (r - 13.4) / 6.6) + (vn(x, y, 26, 6) - 0.5) * 0.24; k = 0; }
      else { h = lerp(0.86, 0.05, (r - 20) / 3) + (vn(x, y, 26, 6) - 0.5) * 0.2; k = 0; }
      for (const q of M.RAMPS) { const al = dx * q.c + dy * q.s, pe = Math.abs(-dx * q.s + dy * q.c); if (al > 0 && rp > 4.35 && rp < 7.1 && pe < 1.3 && k >= 2) { k = 5; h = lerp(3.5, 2.62, (rp - 4.4) / 2.6); } }
      H[i] = h * 1000; K[i] = k;
    }
    // 崖壁：高台边缘朝南的一侧露出 13 像素高的岩面
    const FACE = 13, K0 = K.slice();
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (K0[i] !== 2) continue; for (let d = 1; d <= FACE; d++) if (y - d >= 0 && K0[i - d * PW] === 3) { K[i] = 4; H[i] = 3000; break; } }
    paint();
    for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) { const c = (ty * T + 8) * PW + tx * T + 8; M.h[M.idx(tx, ty)] = H[c] / 1000; M.k[M.idx(tx, ty)] = K[c]; }
  };

  const GR = ['#79bd5e', '#8ccc69', '#a2da78', '#bfe88f'].map(C), GL = ['#69ad60', '#7bbd68', '#8fcc74', '#a9da86'].map(C);
  const SA = ['#e3c98e', '#eed9a2', '#f7e7b9'].map(C), SI = ['#8f8088', '#a39089', '#b7a28f', '#c8b397'].map(C), DP = ['#5f6684', '#6d6f88'].map(C);
  const ROCK = ['#4d3f5c', '#6d5a72', '#8d7785', '#ab959a'].map(C), STEP = ['#7d7288', '#a79cab', '#c9bfc8', '#e0d8da'].map(C);
  const WETC = C('#33407a');
  M.wet = (c) => mixc(c, WETC, 0.3);
  function paint() {
    const FACE = 13;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, k = K[i], h = H[i] / 1000; let c;
      if (k === 3 || k === 2) {
        const v = vn(x, y, 44, 21) * 0.62 + vn(x, y, 14, 22) * 0.38 + (ih(x, y, 23) - 0.5) * 0.02, A = k === 3 ? GR : GL;
        c = v > 0.66 ? A[3] : v > 0.52 ? A[2] : v > 0.36 ? A[1] : A[0];
        if (k === 3) { const e = y > 0 && K[i - PW] !== 3 && K[i - PW] !== 5, w = K[i - 1] !== 3 && K[i - 1] !== 5, z = K[i + 1] !== 3 && K[i + 1] !== 5, s = K[i + PW] === 4; if (e || w || z) c = C('#4f8f57'); else if (s) c = C('#d8f4a4'); }
        if (k === 2) { let near = 0; for (let d = 1; d < 6; d++) if (K[i - d * PW] === 4) near = 1; if (near) c = mixc(c, C('#2b3f6a'), 0.3); const e = [i - 1, i + 1, i - PW, i + PW].some((j) => K[j] === 1 || K[j] === 0); if (e) c = C('#4c8a58'); }
      } else if (k === 4) {
        let d = 1; while (d < FACE && K[i - d * PW] !== 3) d++;
        const cr = vn(x, y * 0.6, 7, 31), col = Math.floor(vn(x, 0, 6, 33) * 3);
        c = d <= 2 ? C('#4f8f57') : d === 3 ? ROCK[3] : cr > 0.64 ? ROCK[3] : cr > 0.42 ? ROCK[2] : cr > 0.24 ? ROCK[1] : ROCK[0];
        if (d <= 2 + col && d > 2) c = C('#69ad60'); if (d > FACE - 4) c = mixc(c, ROCK[0], 0.55); if (K[i + PW] === 2) c = C('#3c3450');
      } else if (k === 5) {
        let q = null, al = 0, pe = 0; const dx = x / T - M.CX, dy = y / T - M.CY; for (const p of M.RAMPS) { const a = dx * p.c + dy * p.s, e = -dx * p.s + dy * p.c; if (a > 2 && Math.abs(e) < 1.5) { q = p; al = a; pe = e; } }
        const f = (al * 2.1) % 1, br = Math.floor(al * 2.1); const cell = (pe + 2) * 1.5 + (br & 1) * 0.5, cf = cell % 1, sh = ih(br, Math.floor(cell), 41); c = f > 0.8 ? STEP[0] : f < 0.16 ? STEP[3] : sh < 0.3 ? STEP[1] : STEP[2]; if (cf < 0.09 && f < 0.8) c = STEP[1];
        if (Math.abs(q.c) > 0.7) { const ro = Math.floor(y / 6), xx = x + (ro & 1) * 5 + Math.floor(ih(ro, 3, 45) * 3), u = xx % 10, v = y % 6, st = ih(Math.floor(xx / 10), ro, 46); c = u === 0 || v === 0 ? STEP[0] : v === 1 && u > 1 ? STEP[3] : st < 0.3 ? STEP[1] : STEP[2]; if (st > 0.9) c = GR[1]; } /* 东西两侧是缓坡，铺石板路 */
        const er = 1.02 + (ih(br, pe > 0 ? 1 : 2, 44) - 0.5) * 0.34; if (Math.abs(pe) > er) c = Math.abs(pe) > er + 0.09 ? (vn(x, y, 14, 22) > 0.5 ? GR[2] : GR[1]) : STEP[0]; if (ih(x >> 1, y >> 1, 43) < 0.04) c = C('#7bbd68');
      } else if (k === 1) {
        const v = (h - 1.62) / 0.68 + (vn(x, y, 20, 24) - 0.5) * 0.5; c = v > 0.62 ? SA[2] : v > 0.24 ? SA[1] : SA[0];
        const g = [1, 2, 3].some((d) => K[i - d * PW] === 2); if (g) c = mixc(c, C('#8a6a5a'), 0.32); if (ih(x, y, 25) < 0.012) c = SA[0];
      } else {
        const v = (h - 0.8) / 0.76 + (vn(x, y, 24, 26) - 0.5) * 0.42; c = h < 0.62 ? (vn(x, y, 18, 27) > 0.5 ? DP[1] : DP[0]) : v > 0.72 ? SI[3] : v > 0.44 ? SI[2] : v > 0.16 ? SI[1] : SI[0];
        const rp = (h * 9 + vn(x, y, 30, 28) * 5 + x * 0.012) % 1; if (h > 0.7 && rp < 0.13) c = mixc(c, C('#5b5270'), 0.28); else if (h > 0.7 && rp < 0.24) c = mixc(c, C('#fff0d0'), 0.2);
      }
      G32[i] = c;
    }
    const put = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < PW && y < PH) G32[y * PW + x] = c; };
    const stamp = (x, y, art, pal, only) => { for (let j = 0; j < art.length; j++) for (let i = 0; i < art[j].length; i++) { const ch = art[j][i]; if (ch === '.' || !pal[ch]) continue; const X = (x + i) | 0, Y = (y + j) | 0; if (X < 0 || Y < 0 || X >= PW || Y >= PH || (only && !only(K[Y * PW + X]))) continue; put(X, Y, C(pal[ch])); } };
    // —— 古道：从南边的台阶一路通到沉没的神庙，退潮才看得见 ——
    const R0 = M.RAMPS[0], a = [M.CX + R0.c * 7.6, M.CY + R0.s * 7.6], b = M.TEMPLE, N = 26;
    for (let q = 0; q < N; q++) { const t = q / (N - 1), bx = a[0] + (b[0] - a[0]) * t + Math.sin(t * 5) * 1.2, by = a[1] + (b[1] - a[1]) * Math.pow(t, 0.8); for (const sd of [-0.42, 0.42]) { if (ih(q, sd * 100 | 0, 51) < 0.2) continue; const px = (bx + sd) * T + (ih(q, 1, 52) - 0.5) * 4, py = (by + (ih(q, sd * 10 | 0, 53) - 0.5) * 0.3) * T; stamp(px - 5, py - 4, ['.oooooooo.', 'oLLLLLLLMo', 'oLMMMMMMMo', 'oMMMrMMMDo', 'oMMrMrMMDo', 'oMMMMMMDDo', 'oDDDDDDDDo', '.oooooooo.'], ih(q, sd * 7 | 0, 54) < 0.3 ? { o: '#5a4d6a', L: '#dcd2d8', M: '#b8acba', D: '#90849a', r: '#59d6cc' } : { o: '#5a4d6a', L: '#dcd2d8', M: '#b8acba', D: '#90849a', r: '#a094a8' }, (z) => z !== 5 && z !== 3 && z !== 4); } }
    // —— 细节：海床上的珊瑚、海星、海草、贝壳；陆地上的草丛和花 ——
    const CORAL = ['.p..p..', 'pPp.pp.', '.pPpPp.', '..PPP..', '..PDP..', '...D...'], CORAL2 = ['..m.m..', 'm.mMm.m', '.mMMMm.', '..MMM..', '...d...'], STAR = ['..o..', 'ooOoo', '.oOo.', '.o.o.'], KELP = ['g..g.', 'g.gg.', '.gg.g', '.g.gg', '.gGg.', '..G..'], SHELL = ['.ww.', 'wWwW', '.ww.'], TUFT = ['..l..', 'l.d.l', 'd.d.d', 'ddddd'], FLO = ['.f.', 'fyf', '.f.', '.d.'];
    for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
      const x = tx * T + ih(tx, ty, 61) * 9, y = ty * T + ih(tx, ty, 62) * 9, k = K[((y + 3) | 0) * PW + ((x + 3) | 0)], q = ih(tx, ty, 63), cl = vn(tx, ty, 4, 64), hh = H[((y | 0) * PW + (x | 0))] / 1000;
      if (k === 0) {
        if (q < (cl > 0.62 ? 0.4 : 0.05)) stamp(x, y, CORAL, { p: '#f58aa0', P: '#e0607e', D: '#a8456a' });
        else if (q < (cl > 0.62 ? 0.62 : 0.09)) stamp(x, y, CORAL2, { m: '#ffb56b', M: '#ee8a4a', d: '#b05a48' });
        else if (q < 0.13) stamp(x, y, STAR, { o: '#ffb08a', O: '#ff8a72' });
        else if (q < (cl < 0.4 ? 0.55 : 0.2) && hh < 1.4) stamp(x, y, KELP, { g: '#4f9a78', G: '#3a7468' });
        else if (q > 0.95) stamp(x, y, SHELL, { w: '#fff4e4', W: '#e0b8b0' });
      } else if (k === 1) { if (q < 0.08) stamp(x, y, SHELL, { w: '#fffaf0', W: '#e8b0a8' }); else if (q < 0.12) stamp(x, y, STAR, { o: '#ffb08a', O: '#ff8a72' }); }
      else if (k === 2 || k === 3) {
        const only = (z) => z === k; if (q < (cl > 0.5 ? 0.42 : 0.12)) stamp(x, y, TUFT, { l: '#c8f09a', d: '#5a9e58' }, only);
        if (ih(tx, ty, 66) < (vn(tx, ty, 5, 67) > 0.66 ? 0.55 : 0.03)) stamp(x + 5, y + 2, FLO, { f: ['#fff6e8', '#ffd2dc', '#ffe37a', '#cfd4ff'][Math.floor(vn(tx, ty, 9, 68) * 4)], y: '#f7b93e', d: '#5a9e58' }, only);
      }
    }
    for (let i = 0; i < G32.length; i++) W32[i] = K[i] === 3 || K[i] === 4 || K[i] === 5 ? G32[i] : M.wet(G32[i]);
  }

  /* —— 水渠：把一格挖低 —— */
  const TR = ['#6a5a6e', '#7e6a70', '#93796f'].map(C), bak = new Map();
  M.paintTile = function (tx, ty) { // 这一格和四邻重画：挖过的格子画沟，边上留圆角
    for (const [ax, ay] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = tx + ax, y = ty + ay; if (!M.inb(x, y)) continue; const i = M.idx(x, y), b = M.B[i], ch = b && b.v === 'ditch';
      if (!ch) { if (bak.has(i)) { const q = bak.get(i); for (let k = 0; k < 256; k++) { const p = (y * T + (k >> 4)) * PW + x * T + (k & 15); G32[p] = q.g[k]; H[p] = q.h[k]; W32[p] = M.wet(q.g[k]); } bak.delete(i); } continue; }
      if (!bak.has(i)) { const g = new Int32Array(256), h = new Int16Array(256); for (let k = 0; k < 256; k++) { const p = (y * T + (k >> 4)) * PW + x * T + (k & 15); g[k] = G32[p]; h[k] = H[p]; } bak.set(i, { g, h }); }
      const q = bak.get(i), op = (dx, dy) => { const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) return false; const o = M.B[M.idx(X, Y)]; return (o && o.v === 'ditch') || M.h[M.idx(X, Y)] < 1.3; }, L = op(-1, 0), R = op(1, 0), U = op(0, -1), D = op(0, 1);
      for (let k = 0; k < 256; k++) {
        const px = k & 15, py = k >> 4, p = (y * T + py) * PW + x * T + px, e = Math.min(L ? 9 : px, R ? 9 : 15 - px, U ? 9 : py, D ? 9 : 15 - py, !L && !U ? px + py - 2 : 9, !R && !U ? 15 - px + py - 2 : 9, !L && !D ? px + 15 - py - 2 : 9, !R && !D ? 30 - px - py - 2 : 9);
        if (e < 2) { G32[p] = q.g[k]; H[p] = q.h[k]; } else { H[p] = Math.min(q.h[k], 1050); G32[p] = e === 2 ? C('#4a3c56') : !U && py < 6 ? TR[0] : ih(x * 16 + px, y * 16 + py, 71) < 0.12 ? TR[2] : TR[1]; }
        W32[p] = M.wet(G32[p]);
      }
    }
  };

  /* —— 水从哪来：从海里一格一格连过来 —— */
  const Q = new Int32Array(n);
  M.flood = function (L, out) {
    const c = out || M.conn; c.fill(0); let a = 0, b = 0;
    for (let x = 0; x < MW; x++) for (const y of [0, MH - 1]) { const i = M.idx(x, y); if (!c[i]) { c[i] = 1; Q[b++] = i; } }
    for (let y = 0; y < MH; y++) for (const x of [0, MW - 1]) { const i = M.idx(x, y); if (!c[i]) { c[i] = 1; Q[b++] = i; } }
    while (a < b) { const i = Q[a++], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (c[j] || M.hAt(j) >= L) continue; c[j] = 1; Q[b++] = j; } }
  };
  M.hAt = (i) => { const b = M.B[i]; return b && b.v === 'dyke' ? 9 : b && b.v === 'ditch' ? Math.min(M.h[i], 1.05) : M.h[i]; };
  // 每格的水面高度慢慢跟上：新挖的渠看得见水灌进来，围起来的水慢慢渗掉
  M.level = function (L, dt) {
    const { conn, tl } = M;
    for (let i = 0; i < n; i++) {
      let ok = conn[i]; const h = M.hAt(i);
      if (!ok && h >= L && h < 9) { const x = i % MW, y = (i / MW) | 0; for (let dy = -1; dy <= 1 && !ok; dy++) for (let dx = -1; dx <= 1 && !ok; dx++) if (M.inb(x + dx, y + dy) && conn[M.idx(x + dx, y + dy)]) ok = 1; }
      if (ok) { if (tl[i] < L) tl[i] = Math.min(L, (tl[i] < L - 0.7 ? Math.max(tl[i], h < 9 ? h - 0.05 : L) : tl[i]) + 0.9 * dt); else tl[i] = Math.max(L, tl[i] - 0.5 * dt); if (tl[i] > L) tl[i] = Math.max(L, tl[i]); }
      else if (tl[i] > -1) tl[i] -= 0.16 * dt;
    }
  };
  M.snap = (L) => { M.flood(L); for (let i = 0; i < n; i++) M.tl[i] = M.conn[i] ? L : -1; M.level(L, 9); };
  M.depthAt = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); if (!M.inb(tx, ty)) return 1; const px = Math.max(0, Math.min(PW - 1, (x * T) | 0)), py = Math.max(0, Math.min(PH - 1, (y * T) | 0)); return Math.max(0, M.tl[M.idx(tx, ty)] - H[py * PW + px] / 1000); };
  M.wetTile = (i) => { const b = M.B[i]; return !(b && b.v === 'dyke') && M.tl[i] > M.hAt(i) + 0.03; };

  /* —— 敌人怎么走：水里快、岸上慢，所以它们顺着水路来 —— */
  const heap = []; const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[k][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return r; };
  M.edge = (i, j) => { const a = M.k[i], b = M.k[j]; if (a === 4 || b === 4) return false; return !((a === 3 && b < 3) || (b === 3 && a < 3)); };
  M.route = function (props, wet, out) { // wet：预告用，按「涨潮以后」哪里有水来算
    const D = out || M.dist; D.fill(1e9); heap.length = 0; const s = M.idx(Math.floor(M.CX), Math.floor(M.CY)); D[s] = 0; push(0, s);
    while (heap.length) { const [d, i] = pop(); if (d > D[i] + 1e-3) continue; const x = i % MW, y = (i / MW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (!M.edge(i, j) || props[j]) continue; if (dx && dy) { const a = M.idx(X, y), b = M.idx(x, Y); if (!M.edge(i, a) || !M.edge(i, b) || props[a] || props[b] || (M.B[a] && M.B[a].v !== 'ditch' && M.B[a].v !== 'plot') || (M.B[b] && M.B[b].v !== 'ditch' && M.B[b].v !== 'plot')) continue; }
        const b = M.B[j], w = (wet ? wet[j] && M.hAt(j) < 9 : M.wetTile(j)) ? 1 : 2.4, e = d + (w + (b ? (b.v === 'dyke' ? 12 : b.v === 'ditch' || b.v === 'plot' ? 0 : 9) : 0)) * (dx && dy ? 1.41 : 1); if (e < D[j] - 1e-3) { D[j] = e; push(e, j); } } }
  };
  // 从某格沿着最省力的方向走一步
  M.next = function (i, props, D) {
    D = D || M.dist; const x = i % MW, y = (i / MW) | 0; let b = -1, bd = D[i];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (D[j] >= bd || !M.edge(i, j) || props[j]) continue; if (dx && dy) { const p = M.idx(X, y), q = M.idx(x, Y); if (!M.edge(i, p) || !M.edge(i, q) || props[p] || props[q] || solid(p) || solid(q)) continue; } bd = D[j]; b = j; }
    return b;
  };
  const solid = (i) => M.B[i] && M.B[i].v !== 'ditch' && M.B[i].v !== 'plot'; M.solid = solid;
})();
