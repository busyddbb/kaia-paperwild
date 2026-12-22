/* 潮汐灯塔 — 遗迹机关
   选过哪个世界，那个世界的遗迹就醒过来。跑过去砍一下它旁边的钟，整座遗迹就替你打一轮。
   每处遗迹管一面海滩，敲早敲晚、先救哪一边，全看你跑到哪儿。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, X = () => Z._, S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), R = (Z.R = {}), CD = (R.CD = 26);
  R.DEF = {
    old: { n: ['巨像之拳', 'Colossus fist'], d: ['石巨人一拳砸在南滩最挤的地方', 'The giant slams the thickest crowd on the south shore'], a: 96, s: 'gong' },
    city: { n: ['末班电车', 'Last tram'], d: ['电车横穿南滩，一去一回，撞飞路上所有敌人', 'A tram charges across the south shore and back'], a: 96, s: 'bell' },
    xian: { n: ['剑阵', 'Sword array'], d: ['飞剑追着东滩的敌人一把把扎出来', 'Swords hunt foes down along the east shore'], a: -8, s: 'slash' },
    tech: { n: ['开闸放水', 'Open the sluice'], d: ['大水把东滩的敌人全部冲回海里', 'A flood sweeps everything on the east shore back out to sea'], a: -8, s: 'splash' },
    alien: { n: ['飞碟牵引', 'Saucer pull'], d: ['飞碟把西滩的敌人吸成一团，再摔下来', 'A saucer gathers the west shore crowd and drops it'], a: 196, s: 'warp' },
    magic: { n: ['月光寒潮', 'Moon frost'], d: ['整片西滩结冰，上面的敌人全部冻住', 'The whole west shore freezes, foes and all'], a: 196, s: 'freeze' },
  };
  // 每面海滩的中线，按长度走：0 是海口，len 是灯塔脚下
  const path = (c) => { const o = [0]; for (let i = 1; i < c.length; i++) o.push(o[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const len = o[o.length - 1]; return { c, len, at: (s) => { s = Math.max(0, Math.min(len - 0.001, s)); let i = 0; while (o[i + 1] < s) i++; const k = (s - o[i]) / (o[i + 1] - o[i]), a = c[i], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, w: (a[2] || 1) + ((b[2] || 1) - (a[2] || 1)) * k, dx: (b[0] - a[0]) / d, dy: (b[1] - a[1]) / d }; }, near: (x, y) => { let bd = 1e9, bs = 0, bw = 1; for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy))), d = Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); if (d < bd) { bd = d; bs = o[i] + (o[i + 1] - o[i]) * t; bw = a[2] || 1; } } return { d: bd, s: bs, w: bw }; } }; };
  const LP = {}; M.LANES.forEach((l) => (LP[l.a] = path(l.c))); const TR = (R.track = path(M.TRACK)); R.lane = (a) => LP[a];
  const inLane = (a, pad) => S().foes.filter((f) => { if (!X().live(f)) return false; const q = LP[a].near(f.x, f.y); return q.d < q.w + pad; }), pw = () => 1 + (S().n - 1) * 0.22;
  // 这面海滩上敌人最挤的地方
  const crowd = (a, r) => { const l = inLane(a, 2.2); let b = null, bn = 0; for (const f of l) { const n = l.filter((e) => Math.hypot(e.x - f.x, e.y - f.y) < r).length + (f.boss ? 4 : 0); if (n > bn) { bn = n; b = f; } } const k = M.lane(a).neck; return b ? { x: b.x, y: b.y } : { x: k[0], y: k[1] }; };
  const area = (x, y, r, d, fn) => { let n = 0; for (const f of S().foes) if (X().live(f) && Math.hypot(f.x - x, f.y - y) < r + f.r * 0.6) { Z.hurt(f, d * pw(), { crit: 1, stun: 0.4 }); if (fn) fn(f); n++; } Z.wild.hit(x, y, r, 4, null); return n; };
  const fx = (o) => S().fx.push(Object.assign({ t: 0 }, o));
  R.reset = () => { const t = (S().toys = {}); for (const id in R.DEF) t[id] = { cd: 0, run: null, ring: 0 }; };
  R.awake = (id) => !!S().pow[id]; R.ready = (id) => R.awake(id) && S().toys[id].cd <= 0 && !S().toys[id].run;
  R.fill = () => { for (const id in S().toys) S().toys[id].cd = 0; };
  const START = {
    old: (r) => { const p = crowd(96, 3); fx({ k: 'fist', x: p.x, y: p.y, r: 4.2, d: 1.7 }); r.ev = [[0.8, () => { const n = area(p.x, p.y, 4.2, 62, (f) => Z.W.stone(f, 2)); X().ring(p.x, p.y, 5, '#ffe0a0', 0.5); X().ring(p.x, p.y, 2.6, '#fff', 0.35); Z.puff(p.x, p.y, '#e8d8c0', 34, 2.4); S().shake = 12; S().stop = n ? 0.1 : 0; snd('stomp'); snd('boom'); X().buzz(40); }]]; },
    city: (r) => { r.hit = new Set(); r.d = 3.5; fx({ k: 'tram', x: 0, y: 0, d: 3.5 }); snd('horn'); },
    xian: (r) => { const P = LP[-8]; r.ev = []; fx({ k: 'fly', x: M.PLACE.xian.c[0], y: M.PLACE.xian.c[1], d: 0.6 }); for (let i = 0; i < 24; i++) { const q = P.at(P.len - 3 - i * (P.len - 7) / 24), s = (i % 2 ? 1 : -1) * q.w * 0.42; r.ev.push([0.45 + i * 0.07, () => { const l = inLane(-8, 3), f = l.length && i % 3 ? l[(i * 7) % l.length] : null, x = f ? f.x : q.x - q.dy * s, y = f ? f.y : q.y + q.dx * s; fx({ k: 'up', x, y, a: i * 1.3, d: 1.1 }); area(x, y, 1.5, 25); Z.puff(x, y, '#c8fff0', 5, 1.4); snd('swing', { em: 'subtle' }); S().shake = Math.max(S().shake, 2.5); }]); } },
    tech: (r) => { r.d = 2.9; r.hit = new Set(); fx({ k: 'wave', a: -8, x: 0, y: 0, d: 2.9 }); S().shake = 6; },
    alien: (r) => { const p = crowd(196, 4); r.d = 2.9; r.p = p; fx({ k: 'ufo', x: p.x, y: p.y, r: 5.6, d: 2.9 }); r.ev = [[2.1, () => { area(p.x, p.y, 3.8, 50); X().ring(p.x, p.y, 4, '#d8ffc0', 0.5); Z.puff(p.x, p.y, '#d8ffc0', 30, 2.2); S().shake = 11; snd('stomp'); X().buzz(40); }]]; },
    magic: (r) => { r.d = 5.4; fx({ k: 'moon', x: M.PLACE.magic.c[0], y: M.PLACE.magic.c[1], d: 1.6 }); r.ev = [[0.55, () => { S().ice = { a: 196, t: 4.8 }; S().coldFx = 0.8; snd('freeze'); for (const f of inLane(196, 2.4)) { Z.hurt(f, 12 * pw(), { c: '#d8f0ff' }); Z.W.freeze(f, 4.6); } S().shake = 5; }]]; },
  };
  R.ringBell = function (id) {
    const s = S(), t = s.toys[id], D = R.DEF[id], b = M.PLACE[id].bell; t.ring = 0.6; snd('bell'); if (!R.awake(id)) { BI.TU.toast(L('这座遗迹还在睡。选了「' + Z.WB[id].n[0] + '」，它就会醒', 'This ruin still sleeps. Choose ' + Z.WB[id].n[1] + ' to wake it')); return; }
    if (t.run) return; if (t.cd > 0) { Z.say(b[0], b[1] - 1.6, L('还要 ', '') + Math.ceil(t.cd) + L(' 秒', 's'), '#d8d0f0'); return; }
    t.cd = s.phase === 'low' ? 4 : CD; t.run = { t: 0, d: 2, ev: [] }; s.stat.toy = (s.stat.toy || 0) + 1; START[id](t.run); snd(D.s); X().ring(b[0], b[1], 2.4, Z.WB[id].c, 0.5); s.cut = { t: 0, n: L(...D.n), c: Z.WB[id].c }; X().buzz(20);
  };
  // 砍到钟了没有；返回最近的钟给自动瞄准用
  R.bellNear = (h, r) => { let b = null, bd = r; for (const id in M.PLACE) { const q = M.PLACE[id].bell, d = Math.hypot(q[0] - h.x, q[1] - h.y); if (d < bd && !(S().toys[id].ring > 0)) { bd = d; b = { id, x: q[0], y: q[1] }; } } return b; };
  R.step = function (dt) {
    const s = S(); if (s.ice && (s.ice.t -= dt) <= 0) s.ice = null;
    for (const id in s.toys) { const t = s.toys[id]; t.ring -= dt; const o = t.cd; t.cd -= dt; if (o > 0 && t.cd <= 0 && s.phase !== 'low' && R.awake(id)) { const b = M.PLACE[id].bell; X().ring(b[0], b[1], 1.8, Z.WB[id].c, 0.6); snd('ready', { em: 'subtle' }); } const r = t.run; if (!r) continue; r.t += dt;
      while (r.ev && r.ev.length && r.ev[0][0] <= r.t) r.ev.shift()[1]();
      if (id === 'city') { const p = R.tram(r.t); if (p) for (const f of s.foes) if (X().live(f)) { const q = TR.near(f.x, f.y); if (q.d < 2.3 + f.r * 0.5 && Math.abs(q.s - p.s) < 2.4) { const back = p.dir < 0 ? 1 : 0, key = f; if (r.hit.has(key) && r.hit.get === undefined && (f.tram || 0) > r.t - 1) continue; f.tram = r.t; r.hit.add(key); const c = TR.at(q.s), sd = (f.x - c.x) * -c.dy + (f.y - c.y) * c.dx < 0 ? -1 : 1; Z.hurt(f, 40 * pw(), { crit: 1, stun: 0.6, kx: (c.dx * p.dir * 0.7 - c.dy * sd) * 13, ky: (c.dy * p.dir * 0.7 + c.dx * sd) * 13 }); Z.puff(f.x, f.y, '#ffd8ec', 9, 1.8); snd('thump'); s.shake = Math.max(s.shake, 6); } } }
      if (id === 'tech') { const P = LP[-8], front = P.len - (r.t - 0.35) * 14; if (r.t > 0.35) for (const f of s.foes) if (X().live(f)) { const q = P.near(f.x, f.y); if (q.d < q.w + 2 && q.s > front - 1.5 && q.s < front + 3.5 && q.s > 3) { const c = P.at(q.s), v = f.boss ? 2.5 : 12.5; X().move(f, -c.dx * v, -c.dy * v, dt); f.stun = Math.max(f.stun, 0.5); f.wind = 0; if (!r.hit.has(f)) { r.hit.add(f); Z.hurt(f, 18 * pw(), { c: '#bff4ff', stun: 1 }); } } } }
      if (id === 'alien' && r.t > 0.5 && r.t < 2.05) for (const f of s.foes) if (X().live(f) && !f.boss && Math.hypot(f.x - r.p.x, f.y - r.p.y) < 7) { const k = 1 - Math.pow(0.03, dt); f.x += (r.p.x - f.x) * k * 0.8; f.y += (r.p.y - f.y) * k * 0.8; f.stun = Math.max(f.stun, 0.35); f.hov = 0.25; }
      if (r.t > r.d) t.run = null; }
  };
  // 电车现在开到哪：先响铃，然后冲出去，再冲回来
  R.tram = (t) => { const u = (t - 0.55) / 1.25, v = (t - 2.05) / 1.25, e = (k) => k * k * (3 - 2 * k), A = TR.len; if (u < 0) return { s: 0, dir: 1, v: 0 }; if (u < 1) return { s: e(u) * A, dir: 1, v: 1 }; if (v < 0) return { s: A, dir: 1, v: 0 }; if (v < 1) return { s: (1 - e(v)) * A, dir: -1, v: 1 }; return null; };
})();
