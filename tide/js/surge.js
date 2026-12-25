/* 界潮 — 潮汛
   每一潮随机来一种，没见过的先来；选世界的卡片上就写着。越往后怪物还会变异。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, G = (Z.SG = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin;
  const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', any = (l) => l[(Math.random() * l.length) | 0], cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  /* n 名字  d 一句话  c 颜色  k 数量打几折  boss 首领夜也能来 */
  const E = (G.E = {
    meteor: { n: ['流星雨', 'Meteor shower'], d: ['天上砸石头，怪也会挨砸，还会砸出晶石', 'Rocks fall on everyone, foes too, and leave crystals'], c: '#ffb04a', k: 1, boss: 1 },
    thief: { n: ['小贼来了', 'Thieves'], d: ['几个小贼偷了石头就跑，追上去，加倍抢回来', 'Thieves grab your stones and run. Catch them to win back double'], c: '#ffd24a', k: 0.9, boss: 0 },
    split: { n: ['分身潮', 'Splitting tide'], d: ['每只怪打倒都会分成两只小的', 'Every foe splits into two small ones'], c: '#9af07a', k: 0.62, boss: 0 },
    clash: { n: ['两界相撞', 'Worlds collide'], d: ['另一个世界的怪也挤过来了', 'Foes from a second world squeeze through too'], c: '#ff8ac8', k: 1, boss: 1 },
    giant: { n: ['大块头', 'Big ones'], d: ['来得少，个个又大又硬', 'Fewer foes, but each one is huge and tough'], c: '#ff8a5a', k: 0.34, boss: 0 },
    tiny: { n: ['小不点', 'Little ones'], d: ['个头小、一碰就倒，但是来一大群', 'Tiny and fragile, but there are a lot of them'], c: '#8ff0ff', k: 1.75, boss: 1 },
    fog: { n: ['大雾', 'Thick fog'], d: ['看不远，听着点；雾里多藏了一个宝箱', 'You cannot see far. An extra chest is hidden in the fog'], c: '#c8d4e8', k: 0.85, boss: 0 },
    gold: { n: ['金光闪闪', 'Golden foes'], d: ['有些怪是金的，打倒掉星砂', 'Some foes are golden and drop star sand'], c: '#ffd76a', k: 1, boss: 1 },
    flood: { n: ['大水', 'High water'], d: ['潮水比平时高，水边的塔能打得更远，矮处会被淹', 'The tide runs higher. Low ground floods and shocks reach further'], c: '#5ab8ff', k: 1, boss: 0 },
    twister: { n: ['龙卷风', 'Twisters'], d: ['两股龙卷风到处跑，会把怪卷上天，别靠太近', 'Two twisters roam about and fling foes. Keep your distance'], c: '#b8e8e0', k: 1.1, boss: 1 },
    relay: { n: ['头目接力', 'Leader relay'], d: ['小怪少，头目一个接一个来三只', 'Fewer small foes, but three leaders come one after another'], c: '#ffb020', k: 0.5, boss: 0 },
    stars: { n: ['迷路的星星', 'Lost stars'], d: ['三颗小星星掉在远处，碰一下就跟你走，送回月亮身边', 'Three little stars fell far away. Touch one and lead it back to the moon'], c: '#ffe27a', k: 0.95, boss: 0 },
    bomb: { n: ['噼里啪啦', 'Bang bang'], d: ['每只怪打倒都会炸，炸到旁边的同伴，你也躲着点', 'Every foe bursts when beaten and hurts its friends. Mind the blast yourself'], c: '#ff7a5a', k: 1.0, boss: 1 },
    rush: { n: ['急急潮', 'Rush tide'], d: ['跑得飞快，但是都没吃饱，一打就倒', 'They run very fast, but one good hit drops them'], c: '#ff6a8a', k: 1.1, boss: 0 },
    gifts: { n: ['天降补给', 'Supply drop'], d: ['隔一会儿从天上掉一箱东西，抢在怪前面去捡', 'Crates fall from the sky now and then. Grab them'], c: '#7ae8b0', k: 1.15, boss: 1 },
    full: { n: ['满月', 'Full moon'], d: ['月光特别亮，照到的怪烧得很疼；来的也多一些', 'The moonbeam is wide and burns hard. More foes come as well'], c: '#fff0b0', k: 1.3, boss: 1 },
  }); const ids = Object.keys(E);
  const MU = (G.M = {
    fast: { n: ['跑得快', 'fast'], c: '#5ad8ff', from: 4 }, shell: { n: ['带护罩', 'shielded'], c: '#c8a8ff', from: 4 }, bomb: { n: ['会爆炸', 'explosive'], c: '#ff7a4a', from: 5 }, mend: { n: ['会给同伴回血', 'healing its friends'], c: '#7af09a', from: 6 },
  });
  const is = (k) => S().ev === k; G.is = is; G.name = (k) => (E[k] ? L(...E[k].n) : ''); G.desc = (k) => (E[k] ? L(...E[k].d) : '');
  // 每张世界卡片配一种：见得少的先来，三张不重样
  G.offer = function (list) { const s = S(), n = s.n + 1, bs = n % 3 === 0, sv = Z.G.sv, seen = sv.seen || {}; s.evs = {}; if (bs && n < 6) return s.evs; const l = ids.filter((k) => (!bs || E[k].boss) && k !== s.ev).map((k) => [k, (seen[k] || 0) + Math.random() * 0.9]).sort((a, b) => a[1] - b[1]); list.forEach((w, i) => (s.evs[w] = l[i % l.length][0])); return s.evs; };
  G.take = function (w) { const s = S(), sv = Z.G.sv; s.ev = (s.evs && s.evs[w]) || null; s.evs = null; if (s.ev) { sv.seen = sv.seen || {}; sv.seen[s.ev] = (sv.seen[s.ev] || 0) + 1; Z.G.save(); } };
  G.high = () => (Z.S && S().ev === 'flood' ? 0.3 : 0);

  // 站在树后面就看不见了：这种地方不放东西
  const hid = (x, y) => (M.TREES || []).some((t) => Math.abs(t.x - x) < 1.9 && t.z > y - 0.6 && t.z < y + 3.6);

  /* —— 排兵 —— */
  G.cnt = () => (E[S().ev] ? E[S().ev].k : 1);
  G.plan = function (Q) {
    const s = S(), n = s.n, len = 34; s.mix = null; s.mut = []; s.twist = []; s.kids = []; s.evt = 1.5; s.evn = 0;
    if (n >= 4) { const l = Object.keys(MU).filter((k) => MU[k].from <= n && !(k === 'bomb' && is('bomb'))); s.mut = [any(l)]; if (n >= 7) { const b = any(l); if (!s.mut.includes(b)) s.mut.push(b); } }
    if (is('clash')) { const o = Z.WORLDS.map((w) => w.id).filter((w) => w !== s.world); s.mix = any(o); const W = Z.H.W[s.mix]; for (const q of Q) if (!q.elite && Math.random() < 0.46) q.k = Math.random() < W[2] ? W[1] : W[0]; if (BI.TV.mix) BI.TV.mix(s.mix); }
    if (is('relay')) { const W = Z.H.W, a = Z.WORLDS.map((w) => w.id).filter((w) => w !== s.world); s.mix = any(a); Q.push({ k: W[s.mix][4], e: 1, t: 9, elite: 1 }, { k: W[s.world][0], e: 2, t: 29, elite: 1 }); if (BI.TV.mix) BI.TV.mix(s.mix); }
    if (is('thief')) for (let i = 0; i < 3 + (n > 4 ? 1 : 0); i++) Q.push({ k: Z.H.W[s.world][0], e: i, t: 5 + i * 7, thief: 1 });
    if (is('stars')) { const a0 = rnd(0, 6.283); for (let i = 0; i < 3; i++) for (let g = 0; g < 40; g++) { const a = a0 + i * 2.094 + rnd(-0.5, 0.5), r = rnd(12, 17), q = Z.postAt(M.CX + C(a) * r, M.CY + 2 + N(a) * r * 0.8); if (q.ok !== 1 || (g < 34 && hid(q.x + 0.5, q.y + 0.5))) continue; s.kids.push({ x: q.x + 0.5, y: q.y + 0.5, st: 'wait', t: rnd(0, 3), i }); break; } }
    if (is('fog')) { for (let g = 0; g < 200; g++) { const a = rnd(0, 6.283), r = rnd(11, 17), x = Math.floor(M.CX + C(a) * r), y = Math.floor(M.CY + 3 + N(a) * r * 0.8), i = M.inb(x, y) ? M.idx(x, y) : -1; if (i < 0 || Z.props[i] || M.B[i] || M.k[i] !== 0 || M.dist[i] > 900 || (g < 150 && hid(x + 0.5, y + 0.5))) continue; s.nodes.push({ k: 'chest', x: x + 0.5, y: y + 0.5, hp: 2, v: 0, hit: 0, r: 0.45 }); break; } }
    if (is('meteor')) s.egt = Math.random() < 0.4 ? rnd(10, 24) : 0; return Q;
  };
  // 退潮开始时说清楚这一潮有什么
  G.tell = function () { const s = S(); if (E[s.ev]) s.late.push({ t: 3.2, fn: () => { if (s.phase === 'low') BI.TU.banner(L('这一潮：', 'This tide: ') + G.name(s.ev), G.desc(s.ev)); } }); if (s.mut.length && s.n >= 4) s.late.push({ t: 7.5, fn: () => { if (s.phase === 'low') BI.TU.toast(L('有些怪变异了：', 'Some foes have changed: ') + s.mut.map((k) => `<b style="color:${MU[k].c}">${L(...MU[k].n)}</b>`).join(L('、', ', ')), 6, 1); } }); };

  /* —— 每只怪进场时 —— */
  G.foe = function (f, q) {
    const s = S(); if (f.still || f.boss) return; const big = (k, r, hp) => { f.big = k; f.r *= r; f.hp *= hp; f.max = f.hp; };
    if (q && q.thief) { f.thief = 1; f.mini = 1; f.gold = 1; f.life = 26; f.hp = f.max = f.max * 1.3; f.shd = 0; f.sh = 0; f.a0 = rnd(0, 6.283); const k = Math.min(3, s.res.stone); s.res.stone -= k; f.sack = k; Z.say(f.x, f.y - 1.6, k ? L('偷到了！', 'Got it!') : L('嘿嘿', 'Hehe'), '#ffd24a', 1); snd('oink', { em: 'subtle' }); BI.TU.sync(); if (!s.toldTh) { s.toldTh = 1; BI.TU.toast(L('小贼偷了你的石料！追上它', 'A thief took your stones! Chase it'), 4); } return; }
    if (f.elite) { if (is('rush')) f.spd = 1.3; return; }
    if (is('giant')) big(1.42, 1.35, 2.35); if (is('tiny')) { big(0.7, 0.8, 0.42); f.mini = 1; } if (is('rush')) { f.spd = 1.7; f.hp = f.max = f.max * 0.55; } if (is('gold') && Math.random() < 0.16) f.gold = 1;
    if (s.mut && s.mut.length && s.n >= 4 && Math.random() < Math.min(0.42, 0.14 + 0.035 * (s.n - 4))) { const m = any(s.mut); f.mut = m; if (m === 'fast') f.spd = (f.spd || 1) * 1.5; if (m === 'shell') f.sh = Math.max(f.sh || 0, 2) + 1; if (m === 'mend') f.hp = f.max = f.max * 1.3; }
  };
  const mini = (f, n, hp) => { const s = S(); for (let i = 0; i < n; i++) { const m = X().mkFoe(f.k, f.x, f.y), a = Math.atan2(f.ky, f.kx) + (i % 2 ? 1 : -1) * 1.2; m.mini = 1; m.hp = m.max = m.max * hp; m.r *= 0.7; m.kx = C(a) * 5; m.ky = N(a) * 5; m.z = 0.1; m.vz = 5; m.stun = 0.35; m.cd = 1; if (Z.KIN[m.k].fly) { m.fly = 1; m.alt = 0.4; } s.late.push({ t: 0.05, fn: () => { if (!s.over) s.foes.push(m); } }); } };
  G.blast = function (x, y) { const s = S(), h = s.hero; s.tele.push({ k: 'c', x, y, r: 1.55, t: 0, d: 0.45, c: '#ff9a4a' }); s.late.push({ t: 0.45, fn: () => { X().ring(x, y, 1.8, '#ffb04a', 0.35); Z.puff(x, y, '#ffb04a', 12, 1.9); snd('boom', { em: 'subtle' }); s.shake = Math.max(s.shake, 4); if (h.down <= 0 && dist(h, { x, y }) < 1.4) X().hurtHero(1, { x, y }); let n = 0; for (const e of s.foes) if (live(e) && !e.still && dist(e, { x, y }) < 1.7 + e.r * 0.4) { const a = Math.atan2(e.y - y, e.x - x); Z.hurt(e, 22, { kx: C(a) * 6, ky: N(a) * 6, up: 4, stun: 0.4, tw: 1, c: '#ffc46a' }); n++; } if (n > 2) Z.say(x, y - 1.4, L('连环爆 ×', 'Chain ×') + n, '#ffc46a', 1); Z.wild.hit(x, y, 1.4, 1, null); } }); };
  G.ko = function (f) {
    const s = S(); if (f.still || f.boss) return;
    if (f.gold) { const n = f.thief ? 3 : 1; Z.G.gain(n); Z.say(f.x, f.y - 1.4, L('星砂 +', 'Star sand +') + n, '#ffe27a', 1); snd('coin'); Z.puff(f.x, f.y, '#ffd76a', 10, 1.5); }
    if (f.thief) { Z.drop('stone', f.x, f.y, 2 + (f.sack || 0) * 2); Z.drop('crystal', f.x, f.y, 1); if (Math.random() < 0.16) Z.PT.egg(Z.PT.roll(), f.x, f.y, null, L('小贼的口袋里有一颗蛋！', 'There was an egg in the thief\'s sack!')); }
    if (s.phase === 'fall' || (s.boss && s.boss.hp <= 0)) return; if (is('split') && !f.mini && !f.elite && f.k !== 'slime') mini(f, 2, 0.4); if ((is('bomb') && !f.elite) || f.mut === 'bomb') G.blast(f.x, f.y);
  };
  // 小贼：绕着跑，躲着你，过一会儿就溜了
  G.thief = function (f, dt) { const s = S(), h = s.hero; f.life -= dt; if (f.life <= 0) { f.st = 'gone'; Z.puff(f.x, f.y, '#ffe9a8', 12, 1.4); Z.say(f.x, f.y - 1.2, L('溜了', 'Gone'), '#ffd24a'); return; } const d = dist(h, f), away = d < 5.5 && h.down <= 0; f.a0 += dt * 0.35; let tx = M.CX + C(f.a0) * 10.5, ty = M.CY + 2 + N(f.a0) * 8.5; if (away) { const a = Math.atan2(f.y - h.y, f.x - h.x) + N(s.t * 3 + f.a0) * 0.6; tx = cl(f.x + C(a) * 4, 4, M.MW - 4); ty = cl(f.y + N(a) * 4, 4, M.MH - 4); } X().walk(f, tx, ty, away ? 4.3 : 3, dt); const x0 = f.x, y0 = f.y; X().move(f, f.vx, f.vy, dt); if (Math.hypot(f.x - x0, f.y - y0) < 0.4 * dt) { f.a0 += dt * 4; } if (Math.random() < dt * 5) Z.puff(f.x, f.y, '#ffe27a', 1, 0.5); };

  /* —— 每一帧 —— */
  G.step = function (dt) {
    const s = S(), h = s.hero, war = s.phase === 'high' && !s.over; if (s.mut && s.mut.includes('mend')) { s.mdT = (s.mdT || 0) - dt; if (s.mdT <= 0) { s.mdT = 1.4; for (const f of s.foes) if (f.mut === 'mend' && live(f) && !(f.stun > 0)) { let n = 0; for (const e of s.foes) if (e !== f && live(e) && !e.still && !e.boss && e.hp < e.max && dist(e, f) < 2.6) { e.hp = Math.min(e.max, e.hp + e.max * 0.14); Z.puff(e.x, e.y - 0.3, '#7af09a', 2, 0.7); n++; } if (n) X().ring(f.x, f.y, 2.6, '#7af09a', 0.5); } } }
    // 迷路的星星
    for (const q of s.kids || []) { q.t += dt; if (q.st === 'wait') { if (dist(q, h) < 1.3 && h.down <= 0) { q.st = 'go'; q.n = s.kids.filter((o) => o.st === 'go').length; snd('star'); X().ring(q.x, q.y, 1.4, '#ffe27a', 0.5); Z.say(q.x, q.y - 1.2, L('跟你走！', 'Coming!'), '#ffe27a', 1); } } else if (q.st === 'go') { const T = s.trail || [], p = T[Math.min(T.length - 1, Math.round((1 + q.n * 0.7) / 0.35))] || [h.x, h.y], k = 1 - Math.pow(0.002, dt); q.x += (p[0] - q.x) * k; q.y += (p[1] - q.y) * k; if (Math.hypot(q.x - M.CX, q.y - M.CY) < 3.4) { q.st = 'home'; q.t = 0; q.x0 = q.x; q.y0 = q.y; s.core = Math.min(s.coreMax, s.core + 8); Z.G.gain(3); Z.say(q.x, q.y - 1.6, L('回家了！月亮 +8', 'Home! Moon +8'), '#ffe27a', 1); snd('lvup'); s.mend = 1; BI.TU.sync(); if (s.kids.every((o) => o.st === 'home')) { if (Math.random() < 0.5) Z.PT.egg(Z.PT.roll(), h.x + 1, h.y + 0.6, null, L('星星们送了你一颗蛋！', 'The stars gave you an egg!')); else { Z.drop('crystal', h.x, h.y, 5); Z.drop('fruit', h.x, h.y, 3); BI.TU.toast(L('三颗都到家了！它们送了你一堆东西', 'All three are home! They left you some gifts'), 5); } } } } }
    for (const w of s.twist || []) { w.t += dt; w.a += (N(w.t * 0.7 + w.p) * 1.2 + (Math.hypot(w.x - M.CX, w.y - M.CY) > 15 ? 2 * Math.sign(N(Math.atan2(M.CY - w.y, M.CX - w.x) - w.a)) : Math.hypot(w.x - M.CX, w.y - M.CY) < 5 ? -3 * Math.sign(N(Math.atan2(M.CY - w.y, M.CX - w.x) - w.a)) : 0)) * dt; w.x = cl(w.x + C(w.a) * 2.7 * dt, 5, M.MW - 5); w.y = cl(w.y + N(w.a) * 2.7 * dt, 5, M.MH - 5); if ((w.h -= dt) <= 0) { w.h = 0.35; for (const f of s.foes) if (live(f) && !f.still && !f.boss && dist(f, w) < 1.9) { const a = Math.atan2(f.y - w.y, f.x - w.x) + 1.2; Z.hurt(f, 8, { kx: C(a) * 7, ky: N(a) * 7, up: 6, stun: 0.5, tw: 1, c: '#d8fff4' }); } Z.wild.hit(w.x, w.y, 1.1, 1, null); } const d = dist(h, w); if (d < 1.8 && h.down <= 0 && h.dash <= 0) { const a = Math.atan2(h.y - w.y, h.x - w.x) + 0.9; h.vx += C(a) * 60 * dt; h.vy += N(a) * 60 * dt; } }
    if (!war) { if (s.phase !== 'high' && s.twist && s.twist.length) s.twist = []; return; }
    s.evt -= dt; if (is('twister') && !s.twist.length) { const a = rnd(0, 6.283); for (let i = 0; i < 2; i++) { const b = a + i * 3.14; s.twist.push({ x: M.CX + C(b) * 11, y: M.CY + 1 + N(b) * 9, a: rnd(0, 6.283), p: rnd(0, 6), t: 0, h: 0 }); } snd('whoosh', { em: 'strong' }); }
    if (is('meteor') && s.evt <= 0) { s.evt = rnd(1.5, 2.5); const l = s.foes.filter((f) => Z.H.bad(f)), f = l.length && Math.random() < 0.7 ? any(l) : h, x = f.x + (f.vx || 0) * 0.9 + rnd(-1, 1), y = f.y + (f.vy || 0) * 0.9 + rnd(-0.8, 0.8); rock(x, y, 1.6, 0); }
    if (is('meteor') && s.egt > 0 && (s.egt -= dt) <= 0) { const q = Z.postAt(h.x + rnd(-4, 4), h.y + rnd(-3, 3)); rock(q.x + 0.5, q.y + 0.5, 2.4, 1); }
    if (is('gifts') && s.evt <= 0) { s.evt = rnd(6, 8); const a = rnd(0, 6.283), q = Z.postAt(h.x + C(a) * rnd(3, 6), h.y + N(a) * rnd(2, 5)); if (q.ok === 1) { Z.BO.fall('crate', q.x + 0.5, q.y + 0.5, 1.5, 0.9, { own: 1, fn: crate }); snd('attn', { em: 'subtle' }); } }
  };
  const rock = (x, y, r, egg) => { const s = S(); Z.BO.fall('rock', x, y, 1.1, r, { fn: (q) => { const h = s.hero; X().ring(x, y, r + 0.4, '#ffb04a', 0.45); Z.puff(x, y, M.depthAt(x, y) > 0.1 ? '#bff4ff' : '#ffb87a', 16, 2); snd('meteor', { em: 'subtle' }); snd('boom', { em: 'subtle' }); s.shake = Math.max(s.shake, 6); if (h.down <= 0 && dist(h, q) < r) X().hurtHero(1, q); for (const e of s.foes) if (live(e) && !e.still && dist(e, q) < r + e.r * 0.5) { const a = Math.atan2(e.y - y, e.x - x); Z.hurt(e, 36, { kx: C(a) * 8, ky: N(a) * 8, up: 6, stun: 0.7, crit: 1, tw: 1 }); } Z.wild.hit(x, y, r, 2, null); if (egg) Z.PT.egg(Z.PT.roll(), x, y, null, L('流星里裹着一颗蛋！', 'There was an egg inside that meteor!')); else if (Math.random() < 0.45) Z.drop('crystal', x, y, 1); } }); snd('whoosh', { em: 'subtle' }); };
  const crate = (q) => { Z.puff(q.x, q.y, '#e8c89a', 14, 1.6); Z.wild.chips('wood', q.x, q.y, null, 8, 1.2); snd('crunch'); snd('pick'); const r = Math.random(); Z.drop('stone', q.x, q.y, 3); Z.drop('crystal', q.x, q.y, 2); if (r < 0.5) Z.drop('fruit', q.x, q.y, 2); else if (r < 0.62) Z.PT.egg(Z.PT.roll(), q.x, q.y, null, L('箱子里有一颗蛋！', 'There was an egg in the crate!')); else Z.BO.CAST.city(q.x, q.y, 1); };
})();
