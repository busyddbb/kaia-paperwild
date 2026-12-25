/* 界潮 — 篇章的地图
   一层一张，现场生成：几座小岛用石堤连成网，有主路也有岔路，最远的那座岛上是往下一层的门。
   种子定了地图就定了，所以打到一半存档，回来还是同一层。地形、画面、小地图、玩法都用这一份。 */
(function () {
  const BI = window.BI, M = BI.TM, { T, MW, MH, PW, PH, H, K, SP } = M, vn = M.vn, ss = M.ss, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * cl(t, 0, 1);
  /* q 岛有多方（2 圆，越大越方）  tree 长什么树  crag 海里的石头多高 */
  const STY = (M.LANDS = { old: { q: 3, tree: 'oak', crag: [4, 6.5] }, xian: { q: 2, tree: 'pine', crag: [5, 8] }, magic: { q: 2, tree: 'pink', crag: [3.6, 5.5] }, alien: { q: 2, tree: 0, crag: [3.6, 6] }, tech: { q: 5, tree: 0, crag: [3.4, 5] }, city: { q: 4, tree: 'pink', crag: [3.4, 4.6] } });
  const TOP = 2.9; M.LAND_TOP = TOP; M.SEA = 2.52; const BR = 2.84; M.Q = null; M.QL = new Uint8Array(PW * PH); // 每个像素属于哪条石堤
  const near = (x, y, a, q) => { const dx = Math.abs(x - a[0]), dy = Math.abs(y - a[1]) * 1.06; return (q > 2 ? Math.pow(Math.pow(dx, q) + Math.pow(dy, q), 1 / q) : Math.hypot(dx, dy)) - a[2]; };
  const toSeg = (px, py, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], t = cl(((px - a[0]) * vx + (py - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(px - a[0] - vx * t, py - a[1] - vy * t); };
  const rng = (M.rng = (s) => { s = (s | 0) || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });

  /* —— 岛怎么摆 —— 12 个格子里挑几个长成一棵树，再偶尔接一条近路 */
  function graph(R, n) {
    const C = 4, W = 3; let best = null;
    for (let g = 0; g < 40; g++) {
      const at = [(R() * C * W) | 0], E = []; while (at.length < n) { const i = R() < 0.6 ? at.length - 1 : (R() * at.length) | 0, c = at[i] % C, r = (at[i] / C) | 0, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [c + x, r + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < C && y < W && !at.includes(y * C + x)); if (!nb.length) { if (at.every((q) => { const a = q % C, b = (q / C) | 0; return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([x, y]) => a + x < 0 || b + y < 0 || a + x >= C || b + y >= W || at.includes((b + y) * C + a + x)); })) break; continue; } const [x, y] = nb[(R() * nb.length) | 0]; E.push([i, at.length]); at.push(y * C + x); }
      const far = (s) => { const d = Array(n).fill(-1); d[s] = 0; const q = [s]; for (const i of q) for (const [a, b] of E) { const o = a === i ? b : b === i ? a : -1; if (o >= 0 && d[o] < 0) { d[o] = d[i] + 1; q.push(o); } } return d; }, top = (d) => d.indexOf(Math.max(...d)), a = top(far(0)), da = far(a), b = top(da), len = da[b], leaf = (i) => E.filter((e) => e.includes(i)).length === 1, side = at.filter((_, i) => i !== a && i !== b && leaf(i)).length, v = Math.min(len, 4) * 2 + side * 1.5 + R(); if (!best || v > best.v) best = { v, at, E, a, b };
    }
    const { at, E } = best; let add = 0; for (let i = 0; i < n && !add; i++) for (let j = i + 1; j < n && !add; j++) { const dx = Math.abs(at[i] % C - at[j] % C), dy = Math.abs(((at[i] / C) | 0) - ((at[j] / C) | 0)); if (dx + dy === 1 && !E.some((e) => e.includes(i) && e.includes(j)) && ![i, j].includes(best.b) && ![i, j].includes(best.a) && R() < 0.5) { E.push([i, j]); add = 1; } }
    return best;
  }
  function layout(w, o) {
    const D = STY[w], R = rng(o.seed), isl = [], E = [], L = []; let exit = 1;
    if (o.boss) { const fx = R() < 0.5, fy = R() < 0.5, P = [[11, 49, 3.6], [25, 41, 4.4], [46, 25, 8.8]]; for (const [x, y, r] of P) isl.push([fx ? 72 - x : x, fy ? 60 - y : y, r]); E.push([0, 1], [1, 2]); exit = 2; for (const [x, y] of [[60, 50], [24, 13], [44, 47]]) L.push([fx ? 72 - x : x, fy ? 60 - y : y]); }
    else {
      const n = o.n, G = graph(R, n), ord = [G.a, ...G.at.map((_, i) => i).filter((i) => i !== G.a && i !== G.b), G.b], pos = (c) => [10.5 + (c % 4) * 17, 11 + ((c / 4) | 0) * 19]; exit = n - 1;
      for (const i of ord) { const [x, y] = pos(G.at[i]), r = i === G.a ? 3.7 : i === G.b ? 6 : 4.5 + R() * 1.5; isl.push([cl(x + (R() - 0.5) * 4, r + 2.6, MW - r - 2.6), cl(y + (R() - 0.5) * 5, r + 2.6, MH - r - 2.6), r]); } for (const [a, b] of G.E) E.push([ord.indexOf(a), ord.indexOf(b)]);
      for (let c = 0; c < 12; c++) if (!G.at.includes(c)) L.push(pos(c)); for (let i = L.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [L[i], L[j]] = [L[j], L[i]]; }
    }
    const links = E.map(([a, b], i) => { const A = isl[a], B = isl[b], an = Math.atan2(B[1] - A[1], B[0] - A[0]), d = Math.hypot(B[0] - A[0], B[1] - A[1]), k = (R() - 0.5) * Math.min(3.4, d * 0.22); return { i, ia: a, ib: b, a: A, b: B, on: 1, p: M.curve([[A[0], A[1]], [(A[0] + B[0]) / 2 - Math.sin(an) * k, (A[1] + B[1]) / 2 + Math.cos(an) * k], [B[0], B[1]]], 5) }; });
    // 石堤两头的口子：g 在 a 那边，e 在 b 那边
    for (const l of links) { const f = (q, rev) => { const p = rev ? l.p.slice().reverse() : l.p; for (let i = 1; i < p.length; i++) for (let u = 0.1; u <= 1; u += 0.1) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u; if (near(x, y, q, D.q) > 0.1) return [x, y, Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])]; } return [q[0], q[1], 0]; }; l.g = f(l.a, 0); l.e = f(l.b, 1); }
    const seg = (x, y) => Math.min(...links.map((l) => { let m = 99; for (let q = 0; q < l.p.length - 1; q++) m = Math.min(m, toSeg(x, y, l.p[q], l.p[q + 1])); return m; }));
    const Q = { w, q: D.q, D, o, isl, links, exit, S: isl[0], L: L.filter(([x, y]) => x > 6 && x < 66 && y > 6 && y < 54 && isl.every((a) => Math.hypot(a[0] - x, a[1] - y) > a[2] + 6.4) && seg(x, y) > 6.6).slice(0, 3) };
    // 房间之间怎么走：下一步该去哪座岛
    Q.path = (a, b) => { const pr = Array(isl.length).fill(-1), q = [b]; pr[b] = b; for (const i of q) for (const l of links) { const n = l.ia === i ? l.ib : l.ib === i ? l.ia : -1; if (n >= 0 && pr[n] < 0) { pr[n] = i; q.push(n); } } return pr[a]; }; Q.deg = (i) => links.filter((l) => l.ia === i || l.ib === i).length;
    dress(Q, R, seg); return Q;
  }
  // 岛上的石柱、树、杂物：避开正中间和石堤口
  const KIT = { old: ['jar', 'crate', 'lantern', 'barrel', 'jar', 'tnt'], xian: ['lantern', 'jar', 'rock', 'lantern', 'pot', 'tnt'], magic: ['shroom', 'lantern', 'shroom', 'pot', 'barrel', 'shroom'], alien: ['pod', 'rock', 'pod', 'pod', 'tank', 'pod'], tech: ['tank', 'crate', 'cone', 'tank', 'crate', 'tnt'], city: ['cone', 'crate', 'post', 'cone', 'barrel', 'tnt'] };
  function dress(Q, R, seg) {
    const { w, D } = Q, ports = Q.links.flatMap((l) => [l.g, l.e]), far = (x, y, l, d) => l.every((q) => Math.hypot(q[0] - x, q[1] - y) > d); Q.rocks = []; Q.trees = []; Q.stuff = []; Q.crags = [];
    Q.isl.forEach((a, i) => { const boss = a[2] > 8, small = a[2] < 4, put = (l, n, r0, r1, gap, f) => { for (let g = 0, c = 0; g < 160 && c < n; g++) { const b = R() * 6.283, r = a[2] * (r0 + (r1 - r0) * R()), x = a[0] + Math.cos(b) * r, y = a[1] + Math.sin(b) * r / 1.06; if (near(x, y, a, D.q) > -0.85 || !far(x, y, ports, 2.5) || !far(x, y, Q.rocks, gap + 0.5) || !far(x, y, Q.trees.map((t) => [t.x, t.z]), gap) || !far(x, y, Q.stuff.map((t) => [t.x, t.y]), gap)) continue; l.push(f(x, y, c)); c++; } };
      put(Q.rocks, boss || small || i === Q.exit ? 0 : (R() * 2.4) | 0, 0.52, 0.78, 3, (x, y) => [x, y, 0.55 + R() * 0.3, 3.7 + R() * 0.9]); if (D.tree) put(Q.trees, boss ? 5 : small ? 2 : 3, 0.76, 0.92, 1.7, (x, y) => { const k = R() < 0.8 ? D.tree : 'bush'; return { k, x, z: y, s: 0.8 + R() * 0.3, r: R() * 6.28, b: k === 'bush' ? 0 : 1 }; });
      put(Q.stuff, boss ? 6 : small ? 2 : 4 + ((R() * 3) | 0), 0.5, 0.9, 1.5, (x, y, c) => ({ k: KIT[w][(R() * 6) | 0], x, y, r: R() * 6.28, s: 0.94 + R() * 0.18 })); });
    for (let g = 0; g < 500 && Q.crags.length < 13; g++) { const x = 2 + R() * 68, y = 2 + R() * 56, r = 0.9 + R() * 1.1; if (Q.isl.some((a) => Math.hypot(a[0] - x, a[1] - y) < a[2] + r + 2.2) || Q.L.some((a) => Math.hypot(a[0] - x, a[1] - y) < 5.4 + r) || !far(x, y, Q.crags, 4.6) || seg(x, y) < 3 + r) continue; Q.crags.push([x, y, r, lerp(D.crag[0], D.crag[1], R())]); }
  }
  /* —— 雕出来 —— 起伏的底子只算一次；离岛远的格子直接就是海底，所以换一层很快 */
  let NZ = null; const noise = () => { if (NZ) return NZ; const mk = (s, k) => { const a = new Float32Array(PW * PH); for (let j = 0, p = 0; j < PH; j++) for (let i = 0; i < PW; i++, p++) a[p] = vn((i + 0.5) / T, (j + 0.5) / T, s, k); return a; }; return (NZ = [mk(5, 21), mk(2.1, 22), mk(0.7, 23), mk(5, 9), mk(0.9, 7)]); }; M.warmLand = noise;
  function build(w, o) {
    const Q = layout(w, o), [N1, N2, N3, N4, N5] = noise(), q0 = Q.q, h = H, k = K, sp = SP, ql = M.QL, RC = [...Q.rocks, ...Q.crags], SG = Q.links.flatMap((l) => l.p.slice(1).map((b, i) => [l.p[i], b, l.i])); ql.fill(0);
    for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
      const cx = tx + 0.5, cy = ty + 0.5, rim = tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1, is = []; Q.isl.forEach((a, i) => { if (Math.abs(cx - a[0]) < a[2] + 4.4 && Math.abs(cy - a[1]) < a[2] + 4.4) is.push(i); }); const ls = Q.L.filter((a) => Math.hypot(a[0] - cx, a[1] - cy) < 9.4), sg = SG.filter((s) => toSeg(cx, cy, s[0], s[1]) < 3.8), rc = RC.filter((c) => Math.hypot(c[0] - cx, c[1] - cy) < c[2] + 1.8), none = !is.length && !ls.length && !sg.length && !rc.length;
      for (let j = ty * T; j < ty * T + T; j++) for (let i = tx * T; i < tx * T + T; i++) {
        const p = j * PW + i, n1 = N1[p] - 0.5, n2 = N2[p] - 0.5, bed = lerp(-1.6, -0.9 + n1 * 0.9 + n2 * 0.35, Math.min(i, j, PW - 1 - i, PH - 1 - j) / (T * 6)); let y0 = bed, kk = 4, gr = 0, pv = 0;
        if (!none) {
          const x = (i + 0.5) / T, y = (j + 0.5) / T, n3 = N3[p] - 0.5, wob = n1 * (q0 > 2 ? 0.7 : 1.5) + n2 * 0.5; let e = 99, ei = -1; for (const q of is) { const d = near(x, y, Q.isl[q], q0); if (d < e) { e = d; ei = q; } } e += wob;
          let sc = 99; for (const q of ls) sc = Math.min(sc, Math.hypot(x - q[0], (y - q[1]) * 1.06) - 5 + wob); const land = Math.min(e, sc);
          if (land < 2.2) { const top = TOP + n1 * 0.1 + n2 * 0.05; y0 = land < 0.2 ? top - ss(-0.9, 0.2, land) * 0.16 : lerp(top - 0.16, bed, ss(0.2, 1.7, land + n3 * 0.5)); if (e < 0.45) kk = 2; gr = cl(0.5 - (land + 1.15) * 0.8, 0, 1); }
          if (e > -2.4 && sg.length) { let bd = 9, bi = 0; for (const s of sg) { const d = toSeg(x, y, s[0], s[1]); if (d < bd) { bd = d; bi = s[2]; } } bd += n2 * 0.35;
            if (bd < 2.6 && e > 0.1) { const up = lerp(TOP - 0.16, BR, ss(0.1, 1.9, e)), v = bd < 1.35 ? up + n2 * 0.05 : lerp(up, bed, ss(1.35, 2.5, bd + n3 * 0.4)); if (v > y0 || bd < 1.35) y0 = Math.max(v, y0 > v && bd < 1.35 && kk === 2 ? y0 : v); if (bd < 1.3 && e >= 0.45) { kk = 0; ql[p] = bi + 1; } if (bd < 1.35) gr = Math.min(gr, 0.1); pv = Math.max(pv, cl(1.35 - bd, 0, 1)); }
            else if (bd < 1.5) pv = Math.max(pv, cl((1.3 - bd) * 1.2, 0, 1) * ss(-3.2, -0.6, e)); }
          if (ei >= 0 && e < 0) { const a = Q.isl[ei], d = Math.hypot(x - a[0], (y - a[1]) * 1.06), rr = a[2] > 8 ? 4.6 : a[2] < 4 ? 1.3 : 2.2; pv = Math.max(pv, cl((rr - d) * 1.6 + n2 * 0.8, 0, 1), cl(1 - Math.abs(d - rr - 1.15) / 0.32, 0, 1) * 0.9); }
          for (const c of rc) { const d = Math.hypot(x - c[0], y - c[1]) + n2 * 0.5 + n3 * 0.24; if (d < c[2] + 0.5) { const v = lerp(y0, c[3] - N5[p] * 0.9, ss(c[2] + 0.35, c[2] * 0.4, d)); if (v > y0 + 0.22) { y0 = v; kk = 4; gr = Math.max(gr, v > TOP + 0.8 ? 0.9 : 0.2); } } }
        }
        if (rim) kk = 4; h[p] = Math.round(y0 * 1000); k[p] = kk; sp[p * 4] = gr * 255; sp[p * 4 + 1] = cl(pv, 0, 1) * 255; sp[p * 4 + 3] = N4[p] * 255;
      }
    }
    M.shade(h, sp); return Q;
  }
  // 换上某一层的地图：o = { seed, n 几座岛, boss }
  M.quest = function (w, o) { const Q = build(w, o); M.Q = Q; M.key = w + ':' + o.seed; M.CX = M.CY = -99; M.GX = Math.floor(Q.S[0]); M.GY = Math.floor(Q.S[1]); M.useBase({ h: H.slice(), k: K.slice(), sp: SP.slice() }); M.ver++; M.dirtyTiles = ['all']; M.tiles(); return Q; };
  // 开、关一条石堤（首领战的时候关上）
  M.link = function (i, on) { const l = M.Q.links[i]; if (l.on === on) return false; l.on = on; const v = on ? 0 : 4; for (let p = 0; p < K.length; p++) if (M.QL[p] === i + 1) K[p] = v; M.tiles(); return true; };
  M.island = (x, y) => { const Q = M.Q; let b = -1, bd = 1.2; Q.isl.forEach((a, i) => { const d = near(x, y, a, Q.q); if (d < bd) { bd = d; b = i; } }); return b; };
  M.inIsl = (x, y, i) => near(x, y, M.Q.isl[i], M.Q.q); // 负数就是在岛里面多深
})();
