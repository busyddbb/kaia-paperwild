/* 界潮 — 退潮小挑战
   从第二潮开始，海滩上常常亮起一盏星灯；走过去就开玩，玩的时候倒计时停着，不耽误守月亮。
   追光、打气球、敲沙团、接流星，四种轮着来，赢了给星砂和材料，运气好还有蛋。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, Q = (Z.Q = {}), S = () => Z.S, X = () => Z._, snd = (n, o) => BI.A && BI.A.play(n, o), C = Math.cos, N = Math.sin, rnd = (a, b) => a + Math.random() * (b - a), any = (l) => l[(Math.random() * l.length) | 0];
  const D = (Q.D = {
    run: { n: ['追光', 'Follow the lights'], c: '#8ff0ff', t: 12, N: 9, ok: 9, d: ['跟着亮的那颗跑，全部踩到', 'Run to each light as it glows'] },
    pop: { n: ['打气球', 'Balloon pop'], c: '#ff9ac8', t: 18, N: 12, ok: 9, d: ['把飘着的气球都打破', 'Pop the floating balloons'] },
    whack: { n: ['敲沙团', 'Sand bop'], c: '#ffc46a', t: 20, N: 16, ok: 10, d: ['沙团子冒头就敲它', 'Bop the sand buns when they peek out'] },
    fall: { n: ['接流星', 'Catch the stars'], c: '#c9a8ff', t: 20, N: 12, ok: 8, d: ['站到光圈里，接住掉下来的星星', 'Stand in the circles to catch falling stars'] },
  });
  const free = (x, y) => { const i = M.inb(Math.floor(x), Math.floor(y)) ? M.idx(Math.floor(x), Math.floor(y)) : -1; return i >= 0 && !Z.props[i] && !M.B[i] && M.dist[i] < 900 && !(Z.F.at(i) && Z.F.at(i).k !== 'weed') && !M.wetTile(i) && Math.hypot(x - M.CX, y - M.CY) > 4.5; };
  const spot = (cx, cy, r0, r1, l, gap) => { for (let g = 0; g < 80; g++) { const a = rnd(0, 6.283), r = rnd(r0, r1), x = cx + C(a) * r, y = cy + N(a) * r * 0.85; if (free(x, y) && !(l || []).some((q) => Math.hypot(q.x - x, q.y - y) < (gap || 1.6))) return { x, y }; } return null; };
  const flat = (x, y) => { let n = 0; for (let a = 0; a < 12; a++) if (free(x + C(a * 0.524) * 3, y + N(a * 0.524) * 2.6)) n++; return n; };
  // 退潮时决定这一潮有没有
  Q.low = function () { const s = S(); s.qz = null; s.nodes = s.nodes.filter((n) => !n.qz); if (s.n < 2 || (s.n > 2 && Math.random() < 0.2)) return; let b = null, bs = -1; for (let i = 0; i < 40; i++) { const q = spot(M.CX, M.CY + 3, 8, 14); if (!q) continue; const f = flat(q.x, q.y); if (f > bs) { bs = f; b = q; } } if (!b || bs < 6) return; const l = Object.keys(D).filter((k) => k !== s.qzL); s.qzL = any(l); s.qz = { k: s.qzL, x: b.x, y: b.y, st: 'wait', t: 0, n: 0, sd: rnd(0, 6) }; s.late.push({ t: 10, fn: () => { if (S().qz && S().qz.st === 'wait' && S().phase === 'low') BI.TU.toast(L('海滩上亮起一盏星灯：', 'A star lamp is glowing: ') + L(...D[S().qz.k].n) + L('。走过去就开始，赢了有星砂', '. Walk up to play for star sand'), 6); } }); };
  const begin = (q) => { const s = S(), d = D[q.k]; q.st = 'on'; q.t = 0; q.n = 0; q.l = []; q.tot = 0; q.cd = 0.3; s.tool = null; BI.TU.banner(L(...d.n), L(...d.d)); snd('fanfare'); X().ring(q.x, q.y, 3, d.c, 0.6);
    if (q.k === 'run') { let c = { x: q.x, y: q.y }; for (let i = 0; i < d.N; i++) { const p = spot(c.x, c.y, 2.6, 4.4, q.l.slice(-3), 2.2) || spot(q.x, q.y, 1.5, 6, q.l.slice(-2), 1.5); if (!p) break; q.l.push({ x: p.x, y: p.y, on: 1 }); c = p; } q.N = q.l.length; }
    if (q.k === 'pop') { for (let i = 0; i < d.N; i++) { const p = spot(q.x, q.y, 1.6, 6, q.l, 1.3); if (p) q.l.push(node(q, 'bal', p, i)); } q.N = q.l.length; }
    if (q.k === 'whack') { for (let i = 0; i < 7; i++) { const p = spot(q.x, q.y, 1.4, 4.2, q.l, 1.7); if (p) q.l.push({ x: p.x, y: p.y, up: null }); } q.N = d.N; }
    if (q.k === 'fall') q.N = d.N; q.ok = Math.min(q.N, Math.ceil(q.N * d.ok / d.N)); if (q.N < 5) { q.st = 'gone'; } };
  const node = (q, k, p, v) => { const n = { k, qz: q, x: p.x, y: p.y, hp: 1, v, hit: 0, r: 0.45, t: 0, sd: rnd(0, 6) }; S().nodes.push(n); return n; };
  const COL = ['#ff7a9a', '#5ac8ff', '#ffd23c', '#8ae06a'];
  Q.hit = function (n) { if (n.gone) return; const q = n.qz; n.gone = 1; n.open = 1; if (q.st !== 'on') return; q.n++; snd('pop'); snd('star', { em: 'subtle' }); Z.puff(n.x, n.y - 0.8, n.k === 'bal' ? COL[n.v % 4] : '#ffe0a0', 12, 1.7); X().ring(n.x, n.y, 1, D[q.k].c, 0.3); Z.say(n.x, n.y - 1.4, '' + q.n, '#ffe27a', 1); if (n.h) n.h.up = null; };
  const done = (q) => { const s = S(), h = s.hero, win = q.n >= q.ok, all = q.n >= q.N; q.st = 'gone'; s.nodes = s.nodes.filter((n) => !n.qz); if (win) { s.stat.qz = (s.stat.qz || 0) + 1; const g = all ? 14 : 8; Z.G.gain(g); Z.drop('crystal', h.x, h.y, all ? 6 : 4); Z.drop('stone', h.x, h.y, all ? 6 : 4); Z.drop('fruit', h.x, h.y, 2); snd('fanfare'); snd('lvup'); h.cheer = 1; X().ring(h.x, h.y, 3, '#ffe27a', 0.6); Z.puff(h.x, h.y - 0.6, '#ffe27a', 24, 2); if (Math.random() < (all ? 0.3 : 0.12)) Z.PT.egg(Z.PT.roll(), h.x + 1, h.y + 0.6, null, L('还多送了一颗蛋！', 'And an egg as a bonus!')); BI.TU.banner(all ? L('一个不落！', 'Perfect!') : L('过关！', 'Well done!'), L('星砂 +', 'Star sand +') + g); } else { Z.drop('crystal', h.x, h.y, 2); snd('close'); BI.TU.toast(L('差一点！' + q.n + '/' + q.ok + '。下次退潮再来', 'So close! ' + q.n + '/' + q.ok + '. Try again next low tide'), 4); } BI.TU.sync(); };
  Q.on = () => { const q = S().qz; return !!q && q.st === 'on'; };
  Q.goal = () => { const q = S().qz; return !q || q.st !== 'on' ? '' : L(...D[q.k].n) + '　' + q.n + '/' + q.N + '　' + Math.max(0, Math.ceil(D[q.k].t - q.t)) + L(' 秒', 's'); };
  Q.step = function (dt) {
    const s = S(), h = s.hero, q = s.qz; if (!q || q.st === 'gone') return; q.t += dt; if (s.phase !== 'low') { if (q.st === 'on') done(q); else q.st = 'gone'; return; } const d = D[q.k];
    if (q.st === 'wait') { if (Math.hypot(h.x - q.x, h.y - q.y) < 1.3 && h.down <= 0 && Z.eta() > 16) begin(q); return; }
    q.cd -= dt;
    if (q.k === 'run') { const p = q.l[q.n]; if (p && Math.hypot(p.x - h.x, p.y - h.y) < 0.95) { q.n++; snd('tick'); snd('star', { em: 'subtle' }); X().ring(p.x, p.y, 1.3, d.c, 0.35); Z.puff(p.x, p.y - 0.4, '#d8f8ff', 10, 1.5); } }
    if (q.k === 'whack') { for (const o of q.l) if (o.up) { o.up.t += dt; if (o.up.t > o.up.T) { o.up.gone = o.up.open = 1; o.up = null; } } if (q.cd <= 0 && q.tot < q.N) { const f = q.l.filter((o) => !o.up); if (f.length) { const o = any(f); q.tot++; q.cd = 0.98 - 0.02 * q.tot; o.up = node(q, 'mole', o, q.tot); o.up.h = o; o.up.T = 2.1 - 0.05 * q.tot; Z.puff(o.x, o.y, '#e8cfa0', 6, 1); snd('dig', { em: 'subtle' }); } } if (q.tot >= q.N && !q.l.some((o) => o.up)) return done(q); }
    if (q.k === 'fall') { if (q.cd <= 0 && q.tot < q.N) { const p = spot(h.x, h.y, 1.6, 3.6, null) || spot(q.x, q.y, 1, 4.5, null); q.tot++; q.cd = 1.3 - 0.03 * q.tot; if (p) q.l.push({ x: p.x, y: p.y, t: 0, T: 1.55 }); } for (const o of q.l) { o.t += dt; if (o.t >= o.T && !o.end) { o.end = 1; if (Math.hypot(o.x - h.x, o.y - h.y) < 1.15) { o.got = 1; q.n++; snd('star'); X().ring(o.x, o.y, 1.4, '#ffe27a', 0.4); Z.puff(o.x, o.y - 0.5, '#ffe27a', 12, 1.6); Z.say(h.x, h.y - 1.6, '' + q.n, '#ffe27a', 1); } else { Z.puff(o.x, o.y, '#c9a8ff', 6, 1); snd('thud', { em: 'subtle' }); } } } q.l = q.l.filter((o) => o.t < o.T + 0.1); if (q.tot >= q.N && !q.l.length) return done(q); }
    if (q.n >= q.N || q.t > d.t) done(q);
  };
})();
