/* 界潮 — 会打架的庄稼
   种下去慢慢长，熟了在土里探头探脑；怪一来就自己跳出来帮忙，打完回地里，留下果子。
   萝卜往前冲，南瓜滚过去炸开，蘑菇替你和月亮疗伤。四格一样的拼成一块，熟了合成一只巨型的。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, Q = (Z.C = {}), S = () => Z.S, X = () => Z._, snd = (n, o) => BI.A && BI.A.play(n, o), C = Math.cos, N = Math.sin, rnd = (a, b) => a + Math.random() * (b - a);
  const live = (f) => X().live(f), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  Q.K = {
    carrot: { n: ['萝卜', 'Carrot'], c: '#ff9a4a', e: 8, sp: 5.6, d: ['熟了会冲锋撞怪', 'Charges into foes when ripe'], big: ['巨型萝卜', 'Giant carrot'] },
    pump: { n: ['南瓜', 'Pumpkin'], c: '#ffb03c', e: 1, sp: 5.2, d: ['熟了滚进怪堆里炸开', 'Rolls into a crowd and bursts when ripe'], big: ['巨型南瓜', 'Giant pumpkin'] },
    shroom: { n: ['蘑菇', 'Mushroom'], c: '#ff8ab0', e: 6, sp: 5, d: ['熟了给你和月亮疗伤', 'Mends you and the moon when ripe'], big: ['巨型蘑菇', 'Giant mushroom'] },
  }; Q.IDS = Object.keys(Q.K); Q.seed = () => S().seed || 'carrot'; Q.kind = (b) => (Q.K[b.c] ? b.c : 'carrot');
  const ripe = (b, i) => b && b.v === 'plot' && b.s && b.g >= 1 && !b.out && !M.wetTile(i), CAP = 14;
  // 四格熟了的同一种拼成一块：从左上角那格看过去
  Q.quad = function (i) { const b = M.B[i]; if (!ripe(b, i)) return null; const q = [i, i + 1, i + M.MW, i + M.MW + 1]; for (const j of q) if (!ripe(M.B[j], j) || Q.kind(M.B[j]) !== Q.kind(b)) return null; return q; };
  // 哪些要合在一起（一格只算一次）；半秒算一回，画面和跳出来都用它
  Q.scan = function () { const s = S(), own = new Map(), l = []; Z.eachB((i, x, y, b) => { if (b.v !== 'plot' || own.has(i)) return; const q = Q.quad(i); if (!q || q.some((j) => own.has(j))) return; for (const j of q) own.set(j, i); l.push({ i, x: x + 1, y: y + 1, k: Q.kind(b), q, gold: q.some((j) => M.B[j].au) }); }); s.quad = l; s.qown = own; };
  const pow = () => (1 + 0.1 * Math.max(0, S().n - 3)) * (1 + 0.15 * Z.K.p('farm'));
  const spawn = (k, x, y, q, big, gold) => { const s = S(), D = Q.K[k]; s.crew.push({ k, x, y, x0: x, y0: y, q, big: big ? 1 : 0, gold: gold ? 1 : 0, st: 'pop', t: 0, e: D.e * (big ? 2 : 1) * (gold ? 1.5 : 1), cd: rnd(0.3, 1), fa: Math.PI / 2, ph: rnd(0, 6), vx: 0, vy: 0, z: 0, sd: rnd(0, 6.283) }); s.stat.crew = (s.stat.crew || 0) + 1; for (const i of q) { M.B[i].out = 1; } Z.puff(x, y, '#a8764a', big ? 16 : 7, big ? 1.8 : 1.2); Z.puff(x, y - 0.3, D.c, big ? 14 : 5, 1.4); if (big) { snd('lvup'); X().ring(x, y, 2.6, '#ffe27a', 0.6); Z.say(x, y - 2, L(...D.big) + L('！', '!'), '#ffe27a', 1); s.shake = Math.max(s.shake, 5); if (!s.stat.big) { s.stat.big = 0; } s.stat.big++; } else snd('pop'); };
  // 熟了的都跳出来：先合体，再一格一只
  Q.out = function () { const s = S(); Q.scan(); let n = 0; for (const g of s.quad) if (s.crew.length < CAP) { spawn(g.k, g.x, g.y, g.q, 1, g.gold); n++; } Z.eachB((i, x, y, b) => { if (ripe(b, i) && !s.qown.has(i) && s.crew.length < CAP) { spawn(Q.kind(b), x + 0.5, y + 0.5, [i], 0, b.au); n++; } }); s.quad = []; s.qown = new Map(); if (n && !s.toldC) { s.toldC = 1; BI.TU.toast(L('庄稼跳出来帮你打了！打完会自己回地里，留下果子', 'Your crops jumped out to help! They head home after the fight and leave fruit'), 6); } return n; };
  const plots = (u, g, f) => { for (const i of u.q) { const b = M.B[i]; if (b && b.v === 'plot') { b.out = 0; b.g = g; b.au = 0; if (f) f(b, i); } } };
  const gone = (u) => { u.st = 'gone'; };
  // 累了：钻回土里睡一会儿，下次从一半长起
  const tired = (u) => { u.st = 'home'; u.tired = 1; u.t = 0; Z.say(u.x, u.y - (u.big ? 2 : 1), L('歇会儿', 'Need a nap'), '#fff2d8'); };
  const boom = (u) => { const s = S(), R = u.big ? 4.3 : 2.1, D = (u.big ? 62 : 24) * pow() * (u.gold ? 1.6 : 1); s.fx.push({ k: 'cbm', x: u.x, y: u.y, r: R, big: u.big, t: 0, d: u.big ? 0.8 : 0.55 }); snd('boom', { em: u.big ? 'strong' : 'subtle' }); s.shake = Math.max(s.shake, u.big ? 10 : 4); for (const f of s.foes.slice()) if (live(f) && dist(f, u) < R + f.r * 0.5) { const a = Math.atan2(f.y - u.y, f.x - u.x), k = u.big ? 13 : 8; Z.hurt(f, D, { pet: 1, kx: C(a) * k, ky: N(a) * k, up: u.big ? 7 : 4.5, stun: 0.4, crit: 1, c: '#ffc46a' }); } Z.wild.hit(u.x, u.y, R * 0.8, 2, null); plots(u, 0.3); if (u.gold) Z.G.gain(3); gone(u); };
  const target = (u, R) => { let b = null, bd = R; for (const f of S().foes) if (live(f) && (!f.still || f.k === 'cell') && f.k !== 'flask') { const d = dist(f, u) + Math.hypot(f.x - M.CX, f.y - M.CY) * 0.35; if (d < bd) { bd = d; b = f; } } return b; };
  const DO = {
    carrot(u, dt, c) { const f = target(u, 13); if (!f) return; c.x = f.x; c.y = f.y; const d = dist(f, u), R = u.big ? 4.2 : 3; if (d < R && u.cd <= 0) { u.st = 'run'; u.t = 0; u.fa = Math.atan2(f.y - u.y, f.x - u.x); u.hit = new Set(); u.cd = u.big ? 2.2 : 1.9; snd('whoosh', { em: 'subtle' }); } else if (d < R * 0.75) c.sp = 0; if (d < R) u.fa = Math.atan2(f.y - u.y, f.x - u.x); },
    pump(u, dt, c) { const f = target(u, 14); if (!f) return; c.x = f.x; c.y = f.y; c.roll = 1; if (dist(f, u) < f.r + (u.big ? 1.6 : 0.8)) { u.st = 'fuse'; u.t = 0; snd('attn', { em: 'subtle' }); } },
    shroom(u, dt, c) { const s = S(), h = s.hero, near = s.foes.some((f) => live(f) && dist(f, h) < 7), t = h.hp < h.max && h.down <= 0 ? h : null; if (t || near) { const a = u.sd; c.x = h.x + C(a) * 1.7; c.y = h.y + N(a) * 1.7; } else { c.x = M.CX + C(u.sd) * 3.3; c.y = M.CY + 0.6 + N(u.sd) * 2.8; } if (dist(c, u) < 1.2) c.sp = 2; if (u.cd > 0) return; const m = s.core < s.coreMax - 0.5; if (!(t && dist(h, u) < 5) && !m && !near) return; u.cd = u.big ? 5 : 7.5; u.pf = 0.5; u.e--; const R = u.big ? 3.6 : 2.2; s.fx.push({ k: 'csp', x: u.x, y: u.y, r: R, t: 0, d: 1 }); snd('pop'); for (const f of s.foes) if (live(f) && dist(f, u) < R + f.r) { f.slow = Math.max(f.slow || 0, 2.4); Z.hurt(f, (u.big ? 14 : 5) * pow(), { pet: 1, soft: 1, stun: u.big ? 0.8 : 0.25, c: '#ffb0d0' }); } if (t && dist(h, u) < 5) { h.hp = Math.min(h.max, h.hp + (u.big ? 2 : 1)); Z.say(h.x, h.y - 1.5, u.big ? '♥♥' : '♥', '#ff7a90', 1); } else if (m) { const n = (u.big ? 8 : 3) * (u.gold ? 2 : 1); s.core = Math.min(s.coreMax, s.core + n); s.mend = 0.8; Z.say(M.CX, M.CY - 1.6, '+' + n, '#ffe27a', 1); } BI.TU.sync(); },
  };
  Q.step = function (dt) {
    const s = S(), h = s.hero; if (!s.crew) s.crew = []; s.qT = (s.qT || 0) - dt; const war = (s.phase === 'rise' && s.pt > 1.5) || s.phase === 'high';
    if (s.qT <= 0) { s.qT = 0.5; if (war && s.pt > 0 && !s.over) Q.out(); else Q.scan(); if (!s.toldR && !war && M.B.some((b, i) => ripe(b, i))) { s.toldR = 1; BI.TU.toast(L('庄稼熟了！怪一来它就跳出来帮你打。四格一样的拼在一起会变巨型', 'A crop is ripe! It will jump out and fight when foes come. Four alike in a square become a giant'), 7); } }
    for (const u of s.crew) {
      u.t += dt; u.ph += dt * 7; u.cd -= dt; u.pf = (u.pf || 0) - dt; const D = Q.K[u.k], c = { x: M.CX + C(u.sd) * 5, y: M.CY + 1 + N(u.sd) * 4, sp: D.sp * (u.big ? 0.85 : 1) };
      if (u.st === 'pop') { const k = Math.min(1, u.t / (u.big ? 0.8 : 0.5)); u.z = N(k * Math.PI) * (u.big ? 2 : 1.3); if (k >= 1) { u.st = 'go'; u.z = 0; X().ring(u.x, u.y, u.big ? 2 : 0.8, '#fff2d8', 0.3); if (u.big) { snd('thump'); s.shake = Math.max(s.shake, 6); for (const f of s.foes) if (live(f) && dist(f, u) < 3) Z.hurt(f, 12 * pow(), { pet: 1, up: 4, stun: 0.5 }); } } continue; }
      if (u.st === 'run') { X().move(u, C(u.fa) * (u.big ? 13 : 12), N(u.fa) * (u.big ? 13 : 12), dt); u.mv = 1; for (const f of s.foes) if (live(f) && !u.hit.has(f) && dist(f, u) < f.r + (u.big ? 1.15 : 0.6)) { u.hit.add(f); Z.hurt(f, (u.big ? 26 : 8) * pow() * (u.gold ? 1.6 : 1), { pet: 1, kx: C(u.fa) * (u.big ? 12 : 7), ky: N(u.fa) * (u.big ? 12 : 7), up: u.big ? 5 : 2.6, stun: 0.25, crit: u.big, c: '#ffc08a' }); snd('thump', { em: 'subtle' }); } if (u.big && Math.random() < dt * 30) Z.puff(u.x, u.y, '#e8dcc0', 2, 1); if (u.t > 0.38) { u.st = 'go'; if (u.hit.size) u.e--; if (u.e <= 0) tired(u); } continue; }
      if (u.st === 'fuse') { if (u.t > (u.big ? 0.75 : 0.45)) boom(u); continue; }
      if (u.st === 'home') { c.x = u.x0; c.y = u.y0; c.sp = 7; if (dist(c, u) < 0.5 || u.t > 9) { u.x = u.x0; u.y = u.y0; u.st = 'dig'; u.t = 0; snd('dig', { em: 'subtle' }); } }
      else if (u.st === 'dig') { u.z = N(Math.min(1, u.t / 0.4) * Math.PI) * 0.6; if (u.t > 0.42) { Z.puff(u.x, u.y, '#a8764a', 6, 1.1); const ex = (s.relics.farm ? 2 : 0) + Z.K.p('farm'); plots(u, u.tired ? 0.35 : 0, (b, i) => X().drop('fruit', i % M.MW + 0.5, ((i / M.MW) | 0) + 0.5, u.tired ? 1 : 2 + ex)); if (u.gold) { Z.G.gain(4); Z.say(u.x, u.y - 1.4, L('星砂 +4', 'Star sand +4'), '#ffe27a', 1); } gone(u); } continue; }
      else if (!war || s.over) { u.st = 'home'; u.t = 0; }
      else DO[u.k](u, dt, c); if (u.st !== 'go' && u.st !== 'home') continue;
      if (u.k === 'shroom' && u.e <= 0) { tired(u); continue; }
      const d = Math.hypot(c.x - u.x, c.y - u.y); u.lost = d > 1.2 && c.sp && Math.hypot(u.x - (u.lx || 0), u.y - (u.ly || 0)) < 0.5 * dt ? (u.lost || 0) + dt : 0; u.lx = u.x; u.ly = u.y; if (u.lost > 1.2) { u.lost = 0; Z.puff(u.x, u.y, D.c, 6); if (u.st === 'home') { u.x = u.x0; u.y = u.y0; } else { const a = rnd(0, 6.283); u.x = h.x + C(a); u.y = h.y + N(a); } Z.puff(u.x, u.y, D.c, 6); continue; }
      if (d > 0.35 && c.sp) { X().walk(u, c.x, c.y, Math.min(c.sp, d * 3.4), dt); u.mv = 1; } else { u.vx *= Math.pow(0.0001, dt); u.vy *= Math.pow(0.0001, dt); u.mv = 0; }
      for (const o of s.crew) if (o !== u) { const q = dist(u, o), R = 0.8 + (u.big + o.big) * 0.6; if (q < R && q > 0.01) { u.vx += (u.x - o.x) / q * 12 * dt; u.vy += (u.y - o.y) / q * 12 * dt; } }
      const v = Math.hypot(u.vx, u.vy); if (v > 0.6) { const a = Math.atan2(u.vy, u.vx); u.fa += Math.atan2(N(a - u.fa), C(a - u.fa)) * Math.min(1, dt * 10); } u.roll = c.roll ? (u.roll || 0) + v * dt / (u.big ? 1.1 : 0.42) : 0; X().move(u, u.vx, u.vy, dt);
    }
    s.crew = s.crew.filter((u) => u.st !== 'gone');
  };
})();
