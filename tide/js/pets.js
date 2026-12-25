/* 界潮 — 蛋和伙伴
   蛋从哪来不一定：头目怀里、宝箱里、被潮水冲上岸、流星砸出来……
   孵出谁也不一定：海里的三种、六个世界的十二种小家伙；首领的蛋极少见，要多等一潮，孵出来是它的宝宝。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, P = (Z.PT = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin;
  const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', any = (l) => l[(Math.random() * l.length) | 0];
  /* 种类：稀有度 0 普通 1 少见 2 首领宝宝；fly 会飞多高；job 一句话会干什么 */
  const K = (P.K = {
    jelly: [0, 0, ['放电，水里的一起电', 'Shocks foes, more in water']], crab: [0, 0, ['退潮捡材料，涨潮夹怪', 'Gathers at low tide, pinches foes at high tide']], turt: [0, 0, ['守在路口，把怪引过去', 'Guards the path and draws foes']],
    terra: [0, 0, ['举盾替你挡子弹', 'Blocks shots with its shield']], horse: [1, 0, ['低头猛冲，撞飞一串', 'Charges and scatters foes']], crane: [0, 0.9, ['满地的东西都替你叼来', 'Fetches loot from far away']], lamp: [1, 0.8, ['丢火球，炸一小片', 'Throws little fireballs']],
    shroom: [0, 0, ['你受伤了，它给你回心', 'Heals a heart when you are hurt']], tome: [1, 0, ['翻开书，把怪冻住', 'Freezes foes with a page']], slime: [0, 0, ['蹦到怪头上，弹飞它', 'Bounces foes away']], tripod: [1, 0, ['站远了照光线', 'Fires rays from a distance']],
    wheel: [0, 0, ['满场乱滚，撞到谁算谁', 'Rolls around and bumps foes']], drone: [1, 1.0, ['跟着你连续射击', 'Follows you and keeps shooting']], cone: [0, 0, ['踩着拍子蹦，震晕旁边的怪', 'Hops on the beat and stuns foes']], vend: [1, 0, ['隔一会儿掉一样东西给你', 'Drops you a treat now and then']],
    b_old: [2, 0, ['敲钟，震开一圈怪', 'Rings its bell to push foes back']], b_xian: [2, 1.0, ['招来水弹，砸三只', 'Calls down three water drops']], b_magic: [2, 0, ['丢冰药，冻住一片', 'Throws freezing potions']], b_alien: [2, 0, ['放电，一次电五只', 'Shocks five foes at once']], b_tech: [2, 0, ['射激光，打穿一排', 'Fires a beam through a line']], b_city: [2, 0, ['吐扭蛋，里面什么都有', 'Pops out random capsules']],
  });
  for (const w in Z.BO.B) Z.KIN['b_' + w] = { n: Z.BO.B[w].baby, hp: 60, w: 1, l: 1, core: 0, r: 0.45 };
  const SEAK = ['jelly', 'crab', 'turt'], GUARD = { turt: 1, cone: 1, terra: 1 }; P.guard = (p) => GUARD[p.k]; P.MAX = 4; P.LV = Z.PETMAX = 5; P.RN = [['普通', 'Common'], ['少见', 'Rare'], ['首领宝宝', 'Boss baby']]; P.RC = ['#ffffff', '#7ad8ff', '#ffc23c'];
  // 脾气：同一种伙伴，每只也不太一样
  P.Q = { quick: ['急性子', 'Eager'], strong: ['力气大', 'Strong'], brave: ['胆子大', 'Brave'], lucky: ['运气好', 'Lucky'] }; const QK = Object.keys(P.Q);
  P.name = (p) => L(...Z.KIN[p.k].n); P.tag = (p) => (p.q ? L(...P.Q[p.q]) : ''); P.job = (p) => L(...K[p.k][2]);
  const hpOf = (Z.petHp = (p) => (90 + 45 * ((p.lv || 1) - 1)) * [1, 1.2, 1.6][K[p.k][0]]);
  P.make = (k, x, y, lv, post, q) => { const p = { k, x, y, vx: 0, vy: 0, ph: rnd(0, 6), t: 0, cd: 1, lv: lv || 1, nap: 0, hit: 0, tg: null, post: post || null, q: q || any(QK), alt: 0, fa: Math.PI / 2 }; p.hp = hpOf(p); return p; };
  P.save = () => ({ pets: S().pets.map((p) => [p.k, p.lv, p.post, p.q, p.v || 0]), eggs: S().eggs.map((g) => [g.r, g.b || 0, g.w, g.st === 'nest' || g.st === 'hatch' ? 1 : 0]), miss: S().miss || 0, bmiss: S().bmiss || 0, shore: S().shore || 0 });
  P.load = (q) => { const s = S(), h = s.hero; s.pets = (q.pets || []).filter((p) => K[p[0]]).map(([k, lv, post, t, v]) => Object.assign(P.make(k, h.x + rnd(-1, 1), h.y + rnd(0.6, 1.4), lv, post, t), { v: v || 0 })); s.eggs = []; if (q.egg) q.eggs = [[0, 0, 1, 1]]; (q.eggs || []).forEach(([r, b, w]) => { const g = P.egg(r, 0, 0, b); if (g) { g.st = 'nest'; g.w = w; place(g); } }); s.miss = q.miss || 0; s.bmiss = q.bmiss || 0; };

  /* —— 蛋 —— */
  const NEST = (Z.NEST = [39.4, 29.4]), SLOT = [[0, 0], [0.72, 0.34], [-0.62, 0.42]];
  // r 稀有度（孵出什么要到那天才知道）；b 是哪位首领的
  P.egg = function (r, x, y, b, how) { const s = S(), g = { r, b: b || null, x, y, st: 'drop', t: 0, w: b ? 2 : 1, how, jolt: 0, id: (s.eid = (s.eid || 0) + 1) }; s.eggs.push(g); if (how) { snd('star'); snd('beam', { em: 'subtle' }); BI.TU.toast(how, 5); } return g; };
  P.roll = () => (Math.random() < 0.3 ? 1 : 0);
  const taken = () => S().eggs.filter((g) => g.st !== 'drop'), place = (g) => { const u = taken().filter((q) => q !== g).map((q) => q.n); g.n = [0, 1, 2].find((i) => !u.includes(i)); if (g.n == null) g.n = -1; const o = SLOT[Math.max(0, g.n)]; g.nx = NEST[0] + o[0]; g.ny = NEST[1] + o[1]; if (g.st === 'nest') { g.x = g.nx; g.y = g.ny; } return g.n >= 0; };
  P.isEgg = () => S().eggs.some((g) => g.st === 'drop'); P.nextEgg = () => { const h = S().hero; let b = null, bd = 1e9; for (const g of S().eggs) if (g.st === 'drop') { const d = dist(g, h); if (d < bd) { bd = d; b = g; } } return b; };
  // 头目怀里有没有蛋：出场时才定；连着没有，下次机会更大
  P.elite = (f) => { const s = S(), k = 0.34 + 0.2 * (s.miss || 0); f.egg = Math.random() < k ? 1 : 0; s.miss = f.egg ? 0 : (s.miss || 0) + 1; return f.egg; };
  P.fromElite = (f) => { if (f.egg) P.egg(P.roll(), f.x, f.y, null, L('蛋救下来了！快去捡', 'You saved an egg! Go and get it')); else { Z.G.gain(4); Z.drop('fruit', f.x, f.y, 2); Z.say(f.x, f.y - 2, L('星砂 +4', 'Star sand +4'), '#ffe27a', 1); } };
  P.fromChest = (q) => { if (Math.random() < 0.13) P.egg(P.roll(), q.x, q.y + 0.8, null, L('宝箱里还藏着一颗蛋！', 'There was an egg in the chest too!')); };
  P.fromBush = (q) => { if (S().n > 1 && Math.random() < 0.025) P.egg(P.roll(), q.x, q.y + 0.4, null, L('草丛里有一颗蛋！', 'An egg was hidden in the bush!')); };
  P.fromFoe = (f) => { if (S().n > 1 && !f.mini && Math.random() < 0.0014) P.egg(P.roll(), f.x, f.y, null, L('它掉下一颗蛋！', 'It dropped an egg!')); };
  // 首领的蛋：3%，没掉就慢慢涨一点
  P.fromBoss = (f) => { const s = S(), k = 0.03 + 0.01 * (s.bmiss || 0); if (Math.random() < k) { s.bmiss = 0; P.egg(2, f.x, f.y, f.b, L('太难得了！首领留下了一颗蛋', 'So rare! The boss left an egg behind')); snd('fanfare'); } else s.bmiss = (s.bmiss || 0) + 1; };
  // 退潮：窝里的蛋近了一潮；有时候潮水会冲一颗上岸
  P.low = () => { const s = S(); for (const g of s.eggs) if (g.st === 'nest' || g.st === 'fly') g.w--; const none = !s.pets.length && !s.eggs.length; if (s.n > 1 && (Math.random() < 0.22 || (none && s.n >= 3))) for (let i = 0; i < 40; i++) { const a = rnd(0, 6.283), r = rnd(10, 16), x = Math.floor(M.CX + C(a) * r), y = Math.floor(M.CY + 3 + N(a) * r * 0.8); if (!M.inb(x, y)) continue; const q = M.idx(x, y); if (Z.props[q] || M.B[q] || M.k[q] !== 0 || M.dist[q] > 900) continue; P.egg(P.roll(), x + 0.5, y + 0.5, null, L('潮水冲上来一颗蛋，跟着箭头去找', 'The tide washed up an egg. Follow the arrow')); break; } };
  P.eggs = function (dt) {
    const s = S(), h = s.hero; let busy = s.eggs.some((g) => g.st === 'hatch') || s.swap;
    for (const g of s.eggs.slice()) {
      g.t += dt; g.jolt = (g.jolt || 0) - dt;
      if (g.st === 'drop') { const q = dist(g, h); if (g.t > 0.5 && q < 1.3 && h.down <= 0) { if (!place(g) && g.b) { const o = s.eggs.filter((e) => e.st === 'nest' && !e.b).sort((a, b) => a.r - b.r)[0]; if (o) { s.eggs.splice(s.eggs.indexOf(o), 1); Z.G.gain(6); place(g); BI.TU.toast(L('窝满了，先让出一个位置给首领的蛋（星砂 +6）', 'The nest was full, so one egg made room for the boss egg (star sand +6)'), 5); } } if (g.n < 0) { s.eggs.splice(s.eggs.indexOf(g), 1); Z.G.gain(6); Z.say(g.x, g.y - 1, L('窝满了，星砂 +6', 'Nest full: star sand +6'), '#ffe27a', 1); snd('coin'); continue; } Object.assign(g, { st: 'fly', t: 0, x0: g.x, y0: g.y }); snd('pick'); snd('beam'); X().ring(g.x, g.y, 1.6, P.RC[g.r], 0.5); BI.TU.toast(g.b ? L('首领的蛋送进窝里了，要等两潮才孵出来', 'The boss egg is in the nest. It needs two tides to hatch') : L('蛋送进月亮旁边的窝里了，下次退潮孵出来。会是谁呢？', 'The egg is in the nest beside the moon. It hatches next low tide. Who will it be?'), 5); BI.TU.sync(); } else if (g.t > 9 && q > 1 && q < 30) { g.x += (h.x - g.x) / q * 2.4 * dt; g.y += (h.y - g.y) / q * 2.4 * dt; } /* 忘了捡：浪会把它推到你身边 */ }
      else if (g.st === 'fly') { const k = Math.min(1, g.t / 1.1), e = k * k * (3 - 2 * k); g.x = g.x0 + (g.nx - g.x0) * e; g.y = g.y0 + (g.ny - g.y0) * e; if (k >= 1) { g.st = 'nest'; g.t = 0; X().ring(g.x, g.y, 1.2, '#fff2b0', 0.4); snd('place'); } }
      else if (g.st === 'nest') { if (g.w <= 0 && !busy && s.phase === 'low' && s.pt > 3.2 && g.t > 0.8 && !s.title) { busy = 1; g.st = 'hatch'; g.t = 0; g.c = 0; if (Math.hypot(h.x - NEST[0], h.y - NEST[1]) > 4) s.fly = { x: NEST[0], y: NEST[1], t: 0, d: 3.2 }; } else if (Math.random() < dt * 0.25) g.jolt = 0.25; }
      else { const n = (g.t / 0.42) | 0; if (n > g.c && n < 5) { g.c = n; g.jolt = 0.25; snd('tick'); snd('shake', { em: 'subtle' }); Z.puff(g.x, g.y - 0.2, '#fff4dc', 3); } if (g.t > 2.1) hatch(g); }
    }
  };
  // 孵出谁：现在这个世界的小家伙机会大一些；少见的蛋更可能是少见的
  P.pick = function (g) { if (g.b) return 'b_' + g.b; const s = S(), W = Z.H.W, l = []; for (const k in K) { if (K[k][0] !== g.r) continue; const here = W[s.world][0] === k || W[s.world][1] === k; l.push([k, (here ? 3 : 1) * (s.pets.some((p) => p.k === k) ? 0.6 : 1)]); } let w = 0; for (const q of l) w += q[1]; w *= Math.random(); return (l.find((q) => (w -= q[1]) <= 0) || l[0])[0]; };
  function hatch(g) {
    const s = S(), k = P.pick(g), o = s.pets.find((p) => p.k === k), x = g.x, y = g.y, c = P.RC[g.r]; s.eggs.splice(s.eggs.indexOf(g), 1); s.stat.kin++; snd('fanfare'); snd('lvup'); X().ring(x, y, 2.4, '#fff2b0', 0.7); X().ring(x, y, 1.4, '#ffb0c8', 0.5); Z.puff(x, y - 0.3, '#fff4dc', 22, 1.5); Z.puff(x, y - 0.3, c === '#ffffff' ? '#ffd76a' : c, 14, 1.8); if (BI.TV.pet) BI.TV.pet(k);
    { const sv = Z.G.sv; sv.dex = sv.dex || {}; if (!sv.dex[k]) { sv.dex[k] = 1; Z.G.gain(5); } }
    if (o) { if (o.lv < P.LV) { o.lv = Math.min(P.LV, o.lv + 1 + (s.relics.kin ? 1 : 0)); o.nap = 0; o.hp = hpOf(o); o.lvT = 0.8; Z.say(o.x, o.y - 1.2, L('升到 ' + o.lv + ' 级！', 'Level ' + o.lv + '!'), '#ffe27a', 1); X().ring(o.x, o.y, 1.5, '#ffe27a', 0.6); BI.TU.toast(L('又是' + Z.KIN[k].n[0] + '：它升到 ' + o.lv + ' 级了', 'Another ' + Z.KIN[k].n[1] + ': yours reaches level ' + o.lv), 5); } else { s.core = Math.min(s.coreMax, s.core + 10); Z.say(M.CX, M.CY - 2.4, L('月亮 +10', 'Moon +10'), '#ffe27a', 1); } BI.TU.sync(); return; }
    const p = P.make(k, x, y, 1 + (s.relics.kin ? 1 : 0)); p.hop = 1; Z.say(x, y - 1.6, L(...Z.KIN[k].n), '#ffe27a', 1);
    if (s.pets.length < P.MAX) { s.pets.push(p); BI.TU.toast(L((g.r ? P.RN[g.r][0] + '！' : '') + Z.KIN[k].n[0] + '孵出来了（' + P.Q[p.q][0] + '）：' + K[k][2][0], (g.r ? P.RN[g.r][1] + '! ' : '') + Z.KIN[k].n[1] + ' hatched (' + P.Q[p.q][1].toLowerCase() + '): ' + K[k][2][1]), 7); }
    else if (BI.TU.swap) { s.swap = p; s.paused = 1; BI.TU.swap(p); } else { const l = s.pets.slice().sort((a, b) => val(a) - val(b)); if (val(p) >= val(l[0])) P.swap(p, s.pets.indexOf(l[0])); else P.swap(p, -1); } BI.TU.sync();
  }
  const val = (p) => p.lv + K[p.k][0] * 1.4;
  // 队伍满了：新来的换掉谁；−1 是让新来的回海里
  P.swap = function (p, i) { const s = S(), out = i < 0 ? p : s.pets[i]; if (i >= 0) { s.pets[i] = p; Z.puff(out.x, out.y, '#ffd0e0', 10); } const n = 4 + 3 * out.lv + 6 * K[out.k][0]; Z.G.gain(n); Z.say(s.hero.x, s.hero.y - 1.7, L(Z.KIN[out.k].n[0] + '回家了，星砂 +' + n, Z.KIN[out.k].n[1] + ' went home: star sand +' + n), '#ffe27a', 1); s.swap = null; s.paused = 0; snd('capture'); BI.TU.sync(); };

  /* —— 派去守一个地方；不给地方就是叫回来跟着 —— */
  Z.post = (k, x, y) => { const p = S().pets.find((q) => q.k === k); if (!p) return false; p.post = x == null ? null : { x: x + 0.5, y: y + 0.5 }; p.tg = null; snd(p.post ? 'place' : 'pick'); if (p.post) X().ring(x + 0.5, y + 0.5, 1.2, '#ffb0c8', 0.5); BI.TU.sync(); return true; };

  /* —— 伙伴 —— */
  // 跟着走的踩着你走过的脚印，一只一只排在后面：不挡你，也不会穿墙
  const TR = 0.35; P.trail = () => { const s = S(), h = s.hero, T = s.trail || (s.trail = []); const a = T[0]; if (!a) { T.push([h.x, h.y]); return; } const d = Math.hypot(a[0] - h.x, a[1] - h.y); if (d > 6) T.length = 0; if (d > TR) { T.unshift([h.x, h.y]); if (T.length > 40) T.pop(); } };
  const slot = (n) => { const h = S().hero, T = S().trail || [], q = T[Math.round((1.4 + n * 0.9) / TR)]; if (q) return q; const a = h.ang + Math.PI, d = 1.3 + n * 0.85; return [h.x + C(a) * d, h.y + N(a) * d]; };
  const hurt = (f, d, o) => Z.hurt(f, d, Object.assign({ pet: 1 }, o));
  const bite = (p, c, cd, d, o) => { if (!c.f) return; p.act = 'fight'; c.x = c.f.x; c.y = c.f.y; if (c.d < c.f.r + 0.6) { c.sp = 0; if (p.cd <= 0) { p.cd = cd * c.q; p.pop = 0.25; const a = Math.atan2(c.f.y - p.y, c.f.x - p.x), k = (o && o.k) || 0; hurt(c.f, d * c.pw, Object.assign({ kx: C(a) * k, ky: N(a) * k }, o)); snd('thud', { em: 'subtle' }); } } };
  const ram = (p, c, dt, cd, d, v) => { if (p.run) { p.run.t += dt; p.act = 'fight'; c.sp = 0; X().move(p, C(p.run.a) * v, N(p.run.a) * v, dt); p.fa = p.run.a; if (Math.random() < 0.4) Z.puff(p.x, p.y, '#e8e0d0', 1, 0.6); for (const f of S().foes) if (Z.H.bad(f) && !p.run.h.has(f) && dist(f, p) < f.r + 0.6) { p.run.h.add(f); hurt(f, d * c.pw, { kx: C(p.run.a) * 8, ky: N(p.run.a) * 8, up: 3, stun: 0.4 }); snd('thump', { em: 'subtle' }); } if (p.run.t > 0.42) p.run = null; return; } if (c.f && c.d < 5 && p.cd <= 0) { p.cd = cd * c.q; p.pop = 0.25; p.run = { a: Math.atan2(c.f.y - p.y, c.f.x - p.x), t: 0, h: new Set() }; snd('whoosh', { em: 'subtle' }); } };
  const work = (p, c) => { const s = S(), h = s.hero; if (s.phase !== 'low' || s.title || p.post) { p.tg = null; return; } if (!p.tg || p.tg.open || !s.nodes.includes(p.tg)) { let bd = 15; p.tg = null; for (const n of s.nodes) if (!n.open && !n.qz && n.k !== 'bush' && n.k !== 'chest' && !M.conn[X().tileOf(n)]) { const d = Math.hypot(n.x - h.x, n.y - h.y); if (d < bd) { bd = d; p.tg = n; } } } if (p.tg) { p.act = 'work'; c.x = p.tg.x; c.y = p.tg.y + 0.3; c.sp = 4.4; if (dist(p, p.tg) < 0.9) { c.sp = 0; if (p.cd <= 0) { p.cd = 1 / (0.8 + 0.2 * p.lv); p.pop = 0.25; const n = s.tut, m = s.drops.length; X().hitNode(p.tg); s.tut = n; for (const d of s.drops.slice(m)) d.mag = 1; /* 它敲出来的直接飞到你手上 */ } } } };
  const hold = (p, c) => { if (c.war && !p.post) { const q = (S().paths || [])[0], s = q && q[Math.max(0, q.length - 9)]; if (s) { c.x = s[0]; c.y = s[1]; p.act = 'guard'; } } };
  const at = (p, c, R, cd, fn) => { if (c.f && c.d < R && p.cd <= 0) { p.cd = cd * c.q; p.pop = 0.25; p.fa = Math.atan2(c.f.y - p.y, c.f.x - p.x); fn(c.f); } };
  const baby = (w) => (p, c) => at(p, c, 6, w === 'city' ? 7 : 4, (f) => Z.BO.CAST[w](w === 'magic' || w === 'xian' || w === 'tech' ? p.x : f.x, w === 'magic' || w === 'xian' || w === 'tech' ? p.y : f.y, 0.8 * c.pw, { pet: 1 }));
  const DO = {
    jelly(p, c) { at(p, c, 5, 2.3, (f) => { const i = X().tileOf(f); if (M.wetTile(i)) Z.shock(Z.water([i], 2.8, f.x, f.y), 9 * c.pw, 0.5); else { X().bolt(p, f); hurt(f, 8 * c.pw, { c: '#8ff6ff', stun: 0.3 }); snd('zap', { em: 'subtle' }); } p.zap = 0.3; }); },
    crab(p, c) { if (c.f) { p.tg = null; bite(p, c, 0.8, 9); } else work(p, c); for (const d of S().drops) if (d.t > 0.6 && dist(d, p) < 1.6) d.mag = 1; },
    turt(p, c) { hold(p, c); if (c.f && c.d < c.f.r + 1.1 && p.cd <= 0) { p.cd = 1.2 * c.q; p.pop = 0.25; hurt(c.f, 12 * c.pw, { stun: 0.35 }); snd('thud'); } },
    terra(p, c) { bite(p, c, 0.9, 10, { k: 3, stun: 0.15 }); for (const b of S().shots) if (b.foe && dist(b, p) < 1.3) { b.t = 9; p.pop = 0.25; X().ring(b.x, b.y, 0.6, '#8af0c0', 0.25); snd('clang', { em: 'subtle' }); } },
    horse(p, c, dt) { ram(p, c, dt, 3, 15, 10.5); }, wheel(p, c, dt) { ram(p, c, dt, 1.9, 9, 9.5); },
    crane(p, c) { for (const d of S().drops) if (d.t > 0.5 && dist(d, p) < 6.5) d.mag = 1; if (c.f) bite(p, c, 0.8, 7, { k: 2 }); else work(p, c); },
    lamp(p, c) { at(p, c, 5.5, 2.8, (f) => { Z.BO.fall('ember', f.x, f.y, 0.5, 1.4, { own: 1, dmg: 14 * c.pw, c: '#ffb04a', pet: 1 }); snd('blow', { em: 'subtle' }); }); },
    shroom(p, c, dt) { const h = c.h; p.hl = (p.hl == null ? 6 : p.hl) - dt * (0.8 + 0.2 * p.lv) / c.q; if (p.hl <= 0 && h.hp < h.max && h.down <= 0 && dist(p, h) < 7) { p.hl = 13; h.hp++; p.pop = 0.25; Z.say(h.x, h.y - 1.5, '♥', '#ff7a90', 1); Z.puff(p.x, p.y, '#ffb0e0', 8); snd('pick'); BI.TU.sync(); } at(p, c, 2, 2.6, () => { S().fx.push({ k: 'bw', x: p.x, y: p.y, r: 1.8, t: 0, d: 0.35 }); for (const f of S().foes) if (Z.H.bad(f) && dist(f, p) < 1.9 + f.r) { hurt(f, 6 * c.pw, { up: 3, stun: 0.3 }); f.slow = 2; } }); },
    tome(p, c) { at(p, c, 5, 4, (f) => { X().ring(f.x, f.y, 1.3, '#d8f0ff', 0.4); hurt(f, 9 * c.pw, { c: '#d8f0ff' }); for (const e of S().foes) if (Z.H.bad(e) && dist(e, f) < 1.3) Z.W.freeze(e, 1.3); snd('freeze', { em: 'subtle' }); }); },
    slime(p, c) { bite(p, c, 1, 9, { k: 6, up: 5.5, stun: 0.3 }); },
    tripod(p, c) { at(p, c, 7, 2, (f) => { const a = p.fa; S().fx.push({ k: 'ray', x: p.x, y: p.y, a, len: 7, t: 0, d: 0.28, own: 1 }); snd('laser', { em: 'subtle' }); for (const e of S().foes) if (Z.H.bad(e)) { const u = (e.x - p.x) * C(a) + (e.y - p.y) * N(a), v = Math.abs(-(e.x - p.x) * N(a) + (e.y - p.y) * C(a)); if (u > 0 && u < 7 && v < 0.4 + e.r) hurt(e, 13 * c.pw, { c: '#ff9ad8' }); } }); },
    drone(p, c) { at(p, c, 6, 0.75, (f) => { X().bolt(p, f); hurt(f, 5 * c.pw, { c: '#8ff6ff' }); snd('pew', { em: 'subtle' }); }); },
    cone(p, c) { hold(p, c); const b = ((S().wt || 0) % Z.W.BEAT) / Z.W.BEAT; p.hopY = c.f || c.mv ? N(Math.min(1, b / 0.6) * Math.PI) * 0.4 : 0; at(p, c, 2.2, 2.2, () => { X().ring(p.x, p.y, 1.8, '#ffb070', 0.3); snd('bop', { em: 'subtle' }); for (const f of S().foes) if (Z.H.bad(f) && dist(f, p) < 1.8 + f.r) hurt(f, 8 * c.pw, { stun: 0.7, up: 3 }); }); },
    vend(p, c, dt) { p.gv = (p.gv == null ? 8 : p.gv) - dt * (0.8 + 0.2 * p.lv) / c.q; if (p.gv <= 0 && !S().title && dist(p, c.h) < 8) { p.gv = 15; p.pop = 0.3; const s = S(), r = Math.random(), h = c.h; Z.drop(h.hp < h.max && r < 0.6 ? 'fruit' : r < 0.45 ? 'stone' : r < 0.8 ? 'crystal' : 'fruit', p.x, p.y, 1 + (p.q === 'lucky' ? 1 : 0)); snd('coin'); snd('pop', { em: 'subtle' }); } bite(p, c, 1.3, 13, { k: 4, stun: 0.3 }); },
    b_old: baby('old'), b_xian: baby('xian'), b_magic: baby('magic'), b_alien: baby('alien'), b_tech: baby('tech'), b_city: baby('city'),
  };
  P.step = function (p, dt, i) {
    const s = S(), h = s.hero; p.t += dt; p.ph += dt * 6; p.cd -= dt; p.hit -= dt; p.lvT = (p.lvT || 0) - dt; p.pop = (p.pop || 0) - dt; p.pet = 1; p.act = ''; const fl = K[p.k][1]; p.alt += ((p.nap > 0 ? 0 : fl) - p.alt) * (1 - Math.pow(0.05, dt));
    if (p.nap > 0) { p.nap -= dt; p.vx = p.vy = 0; p.mv = 0; p.run = null; if (p.nap <= 0 || s.phase === 'low') { p.nap = 0; p.hp = hpOf(p); Z.puff(p.x, p.y, '#ffe27a', 6); } return; }
    const home = p.post || h, c = { h, f: null, d: 99, sp: 6.4, war: s.phase === 'rise' || s.phase === 'high', q: p.q === 'quick' ? 0.75 : 1, pw: (s.relics.kin ? 1.6 : 1) * (1 + 0.6 * (p.lv - 1)) * [1, 1.3, 1.8][K[p.k][0]] * (p.q === 'strong' ? 1.25 : 1) * (1 + 0.1 * Math.max(0, s.n - 3)) };
    // 只管自己那一片：跟着的看你身边，守着的看它脚下
    const zone = (p.post ? 5 : 6) + (p.q === 'brave' ? 1.5 : 0); for (const f of s.foes) if (live(f) && (!f.still || f.k === 'cell') && f.k !== 'flask' && Math.hypot(f.x - home.x, f.y - home.y) < zone) { const d = dist(f, p); if (d < c.d) { c.d = d; c.f = f; } }
    [c.x, c.y] = p.post ? [p.post.x, p.post.y] : slot(s.pets.filter((q, j) => j < i && !q.post && !q.nap && q.act !== 'work').length); if (p.q === 'lucky' && c.war && Math.random() < dt * 0.02) Z.drop('fruit', p.x, p.y, 1); if (!s.title) DO[p.k](p, c, dt);
    const d = Math.hypot(c.x - p.x, c.y - p.y), far = dist(p, h);
    // 走丢了（被挡住，或者你跑太远）：在目的地重新冒出来
    p.lost = d > 1.4 && c.sp && Math.hypot(p.x - (p.lx || 0), p.y - (p.ly || 0)) < 0.6 * dt ? (p.lost || 0) + dt : 0; p.lx = p.x; p.ly = p.y;
    if (p.lost > 0.9 || (!p.post && !p.act && far > 11)) { Z.puff(p.x, p.y, '#ffd0e0', 5); p.x = c.x; p.y = c.y; p.vx = p.vy = 0; p.lost = 0; Z.puff(c.x, c.y, '#ffd0e0', 6); return; }
    if (d > 0.35 && c.sp) { X().walk(p, c.x, c.y, Math.min(c.sp, d * 3.2), dt); p.mv = 1; } else { p.vx *= Math.pow(0.0001, dt); p.vy *= Math.pow(0.0001, dt); p.mv = 0; }
    // 彼此让开，也给你让开
    for (const o of s.pets) if (o !== p) { const q = dist(p, o); if (q < 0.95 && q > 0.01) { p.vx += (p.x - o.x) / q * 14 * dt; p.vy += (p.y - o.y) / q * 14 * dt; } } if (far < 1.25 && far > 0.01) { p.vx += (p.x - h.x) / far * 26 * dt; p.vy += (p.y - h.y) / far * 26 * dt; }
    if (Math.hypot(p.vx, p.vy) > 0.4) p.fa = Math.atan2(p.vy, p.vx); if (fl) { p.x += p.vx * dt; p.y += p.vy * dt; } else X().move(p, p.vx, p.vy, dt);
  };
})();
