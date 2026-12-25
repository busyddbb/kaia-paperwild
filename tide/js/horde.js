/* 界潮 — 六个世界的怪物
   每个世界两种怪，长相、打法、进场的地方都不一样：
   古代 从石门里排队走出来   仙侠 从天上飞来      魔法 从蘑菇圈里冒出来
   外星 飞碟空投             科技 传送门里滚出来  现代 从井盖下面蹦出来 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, H = (Z.H = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin, PI = Math.PI;
  const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', bad = (H.bad = (f) => live(f) && !f.still);
  /* hp 血  w 水里  l 岸上走多快  core 打月亮多疼  r 个头  mat 什么做的（声音和碎片）  hv 多难打飞  fly 会飞 */
  const K = {
    terra: { n: ['陶俑兵', 'Clay guard'], hp: 26, w: 1.1, l: 1.3, core: 3, r: 0.42, mat: 'stone', bit: 'clay', hv: 0.9 }, horse: { n: ['陶马', 'Clay horse'], hp: 58, w: 1.2, l: 1.45, core: 6, r: 0.55, mat: 'stone', bit: 'clay', hv: 0.6 },
    crane: { n: ['纸鹤', 'Paper crane'], hp: 15, w: 1.9, l: 1.9, core: 2, r: 0.42, fly: 1.15, mat: 'shell', bit: 'petal', hv: 1.2 }, lamp: { n: ['灯笼怪', 'Lantern'], hp: 38, w: 1.05, l: 1.05, core: 4, r: 0.5, fly: 1.0, mat: 'shell', bit: 'petal', hv: 0.9 },
    shroom: { n: ['蘑菇怪', 'Mushling'], hp: 28, w: 1.0, l: 1.2, core: 3, r: 0.45, mat: 'goo', bit: 'petal', hv: 1 }, tome: { n: ['咬人书', 'Snapbook'], hp: 24, w: 1.2, l: 1.7, core: 3, r: 0.42, mat: 'shell', bit: 'wood', hv: 1 },
    slime: { n: ['黏液球', 'Slimeball'], hp: 34, w: 1.4, l: 1.2, core: 3, r: 0.46, mat: 'goo', bit: 'goo', hv: 1 }, tripod: { n: ['三脚机', 'Tripod'], hp: 52, w: 1.0, l: 1.0, core: 4, r: 0.5, mat: 'stone', bit: 'glass', hv: 0.7 },
    wheel: { n: ['滚轮机器人', 'Rollerbot'], hp: 24, w: 2.2, l: 3.2, core: 3, r: 0.42, mat: 'stone', bit: 'chip', hv: 0.9 }, drone: { n: ['无人机', 'Drone'], hp: 18, w: 2.2, l: 2.2, core: 2, r: 0.42, fly: 1.35, mat: 'stone', bit: 'glass', hv: 1.1 }, gate: { n: ['传送门', 'Portal'], hp: 150, w: 0, l: 0, core: 0, r: 0.85, mat: 'stone', bit: 'glass', hv: 0 },
    cone: { n: ['路锥怪', 'Conehead'], hp: 24, w: 1.2, l: 1.45, core: 3, r: 0.42, mat: 'shell', bit: 'shell', hv: 1 }, vend: { n: ['贩卖机怪', 'Vendor'], hp: 76, w: 0.8, l: 0.85, core: 6, r: 0.56, mat: 'stone', bit: 'chip', hv: 0.55 },
  }; Object.assign(Z.KIN, K);
  // 每个世界：小怪、特别的那种、特别的占几成、数量打几折、头目是谁
  const W = (H.W = { old: ['terra', 'horse', 0.2, 1, 'horse'], xian: ['crane', 'lamp', 0.26, 0.9, 'lamp'], magic: ['shroom', 'tome', 0.4, 1, 'shroom'], alien: ['slime', 'tripod', 0.28, 0.66, 'tripod'], tech: ['wheel', 'drone', 0.36, 0.9, 'wheel'], city: ['cone', 'vend', 0.18, 1, 'vend'] });
  const SEA = { jelly: 0, crab: 0, turt: 1 }; H.alias = (k) => (k in SEA ? W[S().world][SEA[k]] : k);
  H.ban = { old: ['石门开了', 'The stone gates open', '陶俑兵排着队来了，重击能打碎盾牌', 'Clay guards march in. Heavy hits break shields'], xian: ['天上有东西飞来', 'Something is flying in', '它们俯冲完会落地，趁那时候打', 'They land after diving. Strike then'], magic: ['蘑菇圈亮了', 'The rings are glowing', '刚冒头的时候打，三倍伤害', 'Hit them as they sprout for triple damage'], alien: ['飞碟来了', 'Saucers incoming', '黏液球会一分为二，躲开三脚机的光线', 'Slimes split in two. Dodge the tripod rays'], tech: ['传送门打开了', 'Portals are open', '把门打坏，那一路就停了', 'Break a portal to stop its flow'], city: ['井盖在响', 'The manholes rattle', '站到井盖上，能把它们堵回去', 'Stand on a manhole to block it'] };
  H.goal = { old: ['石门会开，陶俑兵排队走过来', 'Clay guards will march from the stone gates'], xian: ['怪物会顺着箭头从天上飞来', 'Foes will fly in along the arrows'], magic: ['怪物会从蘑菇圈里冒出来', 'Foes will sprout from the mushroom rings'], alien: ['飞碟会把怪物丢在光圈里', 'Saucers will drop foes on the marks'], tech: ['怪物会从传送门里出来，先去门口等着', 'Foes come through the portals. Wait there'], city: ['怪物会从井盖下面蹦出来', 'Foes will pop out of the manholes'] };

  /* —— 排兵：退潮一开始就定好入口，玩家看得见，来得及准备 —— */
  const okAt = (x, y) => { const X0 = Math.floor(x), Y0 = Math.floor(y); if (!M.inb(X0 - 1, Y0 - 1) || !M.inb(X0 + 1, Y0 + 1)) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = M.idx(X0 + i, Y0 + j); if (Z.props[q] || M.B[q] || M.k[q] === 4) return false; } return M.dist[M.idx(X0, Y0)] < 900 && !Object.values(M.PLACE).some((p) => Math.hypot(p.bell[0] - x, p.bell[1] - y) < 2); };
  const spot = (a, r0, r1, l, gap) => { for (let g = 0; g < 60; g++) { const b = a + rnd(-1, 1) * (0.12 + g * 0.03), r = rnd(r0, r1), x = Math.floor(M.CX + C(b) * r) + 0.5, y = Math.floor(M.CY + 1 + N(b) * r * 0.9) + 0.5; if (okAt(x, y) && l.every((e) => Math.hypot(e.x - x, e.y - y) > gap)) return { x, y }; } return null; };
  const ENTER = {
    old: (n) => { const l = [{ x: 24.5, y: 16.1 }, { x: 43.5, y: 16.1 }]; return (n === 1 ? [l[(Math.random() * 2) | 0]] : l).map((e) => Object.assign(e, { k: 'gate' })); },
    xian: (n) => { const a0 = rnd(0, 6.283), m = n === 1 ? 1 : n === 2 ? 2 : 3; return Array.from({ length: m }, (_, i) => { const a = a0 + i * 6.283 / m; return { k: 'cloud', fly: 1, x: Math.max(4, Math.min(M.MW - 4, M.CX + C(a) * 21)), y: Math.max(4, Math.min(M.MH - 4, M.CY + N(a) * 18)) }; }); },
    magic: (n) => { const l = [], m = n === 1 ? 3 : n === 2 ? 5 : 6, a0 = rnd(0, 6.283); for (let i = 0; i < m; i++) { const p = spot(a0 + i * 6.283 / m, 8, 12.5, l, 4); if (p) l.push(Object.assign(p, { k: 'ring' })); } return l; },
    alien: (n) => { const l = [], m = n === 1 ? 2 : n === 2 ? 3 : 4, a0 = rnd(0, 6.283); for (let i = 0; i < m; i++) { const p = spot(a0 + i * 6.283 / m, 9, 13, l, 5); if (p) l.push(Object.assign(p, { k: 'mark' })); } return l; },
    tech: (n) => { const l = [], A = [[0.1, 3.05], [0.1, 3.05, 1.57], [0.1, 3.05, 1.57]][Math.min(2, n - 1)], q = n === 1 ? [A[(Math.random() * 2) | 0]] : n === 2 ? A.slice(0, 2) : A; for (const a of q) { const p = spot(a, 12.5, 15.5, l, 8); if (p) l.push(Object.assign(p, { k: 'pad' })); } return l; },
    city: (n) => { const l = [], P = [[36.5, 35.5], [45.2, 27.6], [26.9, 27.6], [42.5, 32.5], [29.5, 32.5]], m = n === 1 ? 2 : n === 2 ? 4 : 5, o = (Math.random() * 3) | 0; for (let i = 0; i < m; i++) { const p = P[(i + o) % 5], q = okAt(...p) ? { x: p[0], y: p[1] } : spot(Math.atan2(p[1] - M.CY, p[0] - M.CX), 9, 13, l, 4); if (q) l.push(Object.assign(q, { k: 'hole' })); } return l; },
  };
  H.plan = function (n, cnt, T) {
    const s = S(), w = s.world, [a, b, pb, mul] = W[w], len = n === 1 ? 26 : 34; s.ships = []; s.lobs = []; s.ent = ENTER[w](n); if (!s.ent.length) s.ent = [{ k: 'cloud', fly: 1, x: 36, y: 48 }]; s.ent.forEach((e, i) => { e.i = i; e.op = 0; e.a = Math.atan2(M.CY - e.y, M.CX - e.x); }); const E = s.ent.length, Q = [], m = Math.max(8, Math.round(cnt * mul)), kind = (i) => (n === 1 ? i % 6 === 4 : Math.random() < pb) ? b : a;
    for (let i = 0; i < m; i++) {
      let t = 1 + (i / m) * len + (i % 3) * 0.4, e = i % E, o = {};
      if (w === 'old') { const g = (i / 6) | 0; t = 1 + g * 6 * len / m; e = g % E; o = { col: (i % 3) - 1, row: ((i % 6) / 3) | 0 }; if (i % 6 === 5 && (n > 1 || g % 2)) o.k = b; else o.k = a; } // 六个一队，走成方阵；队尾跟一匹马
      if (w === 'xian') { const g = (i / 5) | 0; t = 1 + g * 5 * len / m + (i % 5) * 0.18; e = g % E; o = { col: (i % 5) - 2, row: Math.abs((i % 5) - 2) }; } // 五只一群，排成人字
      if (w === 'alien') { const g = (i / 4) | 0; t = 1 + g * 4 * len / m + (i % 4) * 0.22; e = g % E; }
      if (w === 'city') { const g = (i / 3) | 0; t = 1 + g * 3 * len / m + (i % 3) * Z.W.BEAT; e = g % E; }
      Q.push(Object.assign({ k: kind(i), e, t }, o));
    }
    Q.push({ k: W[w][4], e: 0, t: n === 1 ? 16 : 19, elite: 1 }); return Q;
  };
  // 每个入口画一条线给玩家看：会飞的走直线
  H.line = (e) => { const d = Math.hypot(M.CX - e.x, M.CY - e.y), n = Math.floor(d), o = []; for (let i = 0; i < n - 2; i++) o.push([e.x + (M.CX - e.x) * i / d, e.y + (M.CY - e.y) * i / d]); return o; };

  /* —— 进场 —— */
  const portal = (e) => { const f = X().mkFoe('gate', e.x, e.y); f.still = 1; f.e = e; f.pop = 0; e.f = f; S().foes.push(f); X().ring(e.x, e.y, 2, '#8ff6ff', 0.6); snd('warp', { em: 'subtle' }); return f; };
  H.open = () => { const s = S(); s.ent.forEach((e) => { if (e.k === 'pad' && !e.f) portal(e); }); }; // 第一只出来之前，门先亮起来
  H.enter = function (q) {
    const s = S(), h = s.hero; let e = s.ent[(q.e || 0) % s.ent.length], x = e.x, y = e.y; e.op = 1.4;
    if (e.k === 'pad') { const on = s.ent.filter((o) => o.k === 'pad' && o.f && live(o.f)); if (!on.length) { if (!q.re) { q.re = 1; q.t = s.waveT + 5; s.queue.push(q); s.queue.sort((a, b) => a.t - b.t); return; } e.f = null; portal(e); } else if (!on.includes(e)) { e = on[(Math.random() * on.length) | 0]; x = e.x; y = e.y; e.op = 1.4; } }
    if (e.k === 'hole' && h.down <= 0 && Math.hypot(h.x - x, h.y - y) < 0.95) { const o = s.ent.filter((c) => c !== e); if (o.length) { X().ring(x, y, 1.2, '#ffe27a', 0.35); if (!(e.bk > s.t)) { e.bk = s.t + 1.5; Z.say(h.x, h.y - 1.8, L('堵住了！', 'Blocked!'), '#ffe27a', 1); snd('clang'); snd('thump'); s.shake = Math.max(s.shake, 4); } e = o[(Math.random() * o.length) | 0]; x = e.x; y = e.y; e.op = 1.4; } }
    const f = X().mkFoe(q.k, x, y, q.elite), kn = Z.KIN[f.k]; const j = () => { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 1.1; f.x = x + C(a) * r; f.y = y + N(a) * r * 0.8; };
    if (q.k === 'terra') f.shd = 3; if (s.world === 'tech' && !q.thief) f.sh = q.elite ? 4 : 2; if (kn.fly) { f.fly = 1; f.alt = 3.6; } f.cd = rnd(0.8, 2);
    if (e.k === 'gate') { f.x = x + (q.col || 0) * 0.95; f.y = y + (q.row ? -0.35 : 0.45); f.off = (q.col || 0) * 0.95; Z.puff(f.x, f.y, '#e8d8c0', 2); if (!q.row && !q.col) snd('stomp', { em: 'subtle' }); }
    if (e.k === 'cloud') { const c = C(e.a), n = N(e.a); f.x = x - c * (q.row || 0) * 0.9 - n * (q.col || 0) * 1.1; f.y = y - n * (q.row || 0) * 0.9 + c * (q.col || 0) * 1.1; f.off = (q.col || 0) * 1.1; }
    if (e.k === 'ring') { j(); f.em = f.emT = q.elite ? 1.4 : 0.95; Z.puff(f.x, f.y, '#e0b8ff', 5); snd('pop', { em: 'subtle' }); }
    if (e.k === 'mark') { j(); f.up = 0.9; f.upD = 1; f.stun = 0.9; s.fx.push({ k: 'ab', x: f.x, y: f.y, r: 1, small: 1, t: 0, d: 0.95 }); if (!s.ships.some((p) => p.e === e && p.t < 1.8)) { s.ships.push({ e, x, y, t: 0, d: 2.8 }); snd('warp', { em: 'subtle' }); } }
    if (e.k === 'pad') { const a = e.a + rnd(-0.3, 0.3); f.x += C(a) * 0.7; f.y += N(a) * 0.7; f.vx = C(a) * 4; f.vy = N(a) * 4; f.pop = 0.35; }
    if (e.k === 'hole') { const a = e.a + rnd(-1, 1); f.z = 0.05; f.vz = q.elite ? 6 : 8.5; f.kx = C(a) * (q.elite ? 1.5 : 3.6); f.ky = N(a) * (q.elite ? 1.5 : 3.6); f.pop = 0.3; Z.puff(x, y, '#c8d0e0', 5); snd('pop', { em: 'subtle' }); }
    if (e.k === 'cloud' && !kn.fly) { const g = Z.postAt(f.x, f.y); if (g.ok === 1) { f.x = g.x + 0.5; f.y = g.y + 0.5; } f.z = 4; f.vz = -1; f.stun = 0.4; }
    if (q.elite) { f.off = 0; BI.TU.toast(Z.PT.elite(f) ? L('头目抱着一颗蛋来了！打赢它，把蛋救下来', 'A leader has stolen an egg! Beat it and save the egg') : L('头目来了，打赢它有好东西', 'A leader is here. Beat it for loot'), 5); snd('howl'); }
    Z.SG.foe(f, q); s.foes.push(f);
  };
  H.left = () => S().queue.length || S().foes.some(bad);

  /* —— 挨打：盾、冒头、落地 —— */
  H.hurt = function (f, d, o) {
    if (f.em > 0) { if (!o.soft) Z.say(f.x, f.y - 1.4, L('冒头打！', 'Bonk!'), '#ffb0ff'); return d * 3; }
    if (f.rest > 0) d *= 1.4;
    if (f.shd > 0 && !o.volt && !o.soft) { const h = S().hero, da = Math.atan2(h.y - f.y, h.x - f.x) - (f.fa == null ? PI / 2 : f.fa), fr = Math.abs(Math.atan2(N(da), C(da))) < 1.25; if (o.crit || (fr && --f.shd <= 0)) { f.shd = 0; Z.wild.chips('wood', f.x, f.y, Math.atan2(f.y - h.y, f.x - h.x), 6, 1); X().ring(f.x, f.y - 0.3, 1.1, '#8af0c0', 0.3); snd('crunch'); f.stun = Math.max(f.stun, 0.4); } else if (fr) { f.sq = 0.16; snd('clang', { em: 'subtle' }); return d * 0.4; } }
    return d;
  };
  H.ko = function (f, quiet) {
    const s = S(); s.tele = s.tele.filter((t) => t.f !== f); if (quiet) return; if (f.still) { const e = f.e; Z.drop('crystal', f.x, f.y, 2); Z.drop('stone', f.x, f.y, 2); s.shake = 8; s.stop = 0.1; snd('boom'); X().ring(f.x, f.y, 3, '#8ff6ff', 0.5); Z.puff(f.x, f.y, '#8ff6ff', 20, 2); Z.wild.chips('glass', f.x, f.y, null, 10, 1.4); f.st = 'gone'; if (s.phase !== 'fall') BI.TU.toast(L('传送门打坏了！这一路停了', 'Portal broken! Its flow has stopped'), 4); return e; }
    if (s.phase === 'fall') return;
    const bd = s.boss && s.boss.hp <= 0; if (f.k === 'slime' && !f.mini && !bd) for (const q of [-1, 1]) { const m = X().mkFoe('slime', f.x, f.y), a = Math.atan2(f.ky, f.kx) + q * 1.3; m.mini = 1; m.hp = m.max = m.max * (f.elite ? 0.9 : 0.35); m.r *= 0.66; m.kx = C(a) * 5; m.ky = N(a) * 5; m.z = 0.1; m.vz = 5; m.stun = 0.35; m.cd = 1; s.late.push({ t: 0.05, fn: () => s.foes.push(m) }); }
    if (f.k === 'lamp') { const q = { x: f.x, y: f.y }; s.tele.push({ k: 'c', x: q.x, y: q.y, r: 2.2, t: 0, d: 0.5, c: '#ffb04a' }); s.late.push({ t: 0.5, fn: () => { X().ring(q.x, q.y, 2.6, '#ffc46a', 0.4); Z.puff(q.x, q.y, '#ffb04a', 22, 2.2); snd('boom', { em: 'subtle' }); s.shake = Math.max(s.shake, 5); let n = 0; for (const e of s.foes) if (bad(e) && dist(e, q) < 2.3 + e.r * 0.5) { const a = Math.atan2(e.y - q.y, e.x - q.x); Z.hurt(e, 26, { kx: C(a) * 7, ky: N(a) * 7, crit: 1, stun: 0.5, c: '#ffc46a' }); n++; } if (n > 1) Z.say(q.x, q.y - 1.6, L('炸到 ' + n + ' 只！', 'Blast! ×' + n), '#ffc46a', 1); Z.wild.hit(q.x, q.y, 2.2, 1, null); } }); }
    if (f.k === 'shroom') { s.fx.push({ k: 'bw', x: f.x, y: f.y, r: 1.9, t: 0, d: 0.35 }); Z.puff(f.x, f.y, '#f0a0e0', 10, 1.6); for (const e of s.foes) if (e !== f && bad(e) && !e.boss && dist(e, f) < 1.8) { const a = Math.atan2(e.y - f.y, e.x - f.x); Z.hurt(e, 5, { kx: C(a) * 6, ky: N(a) * 6, up: 5.5, stun: 0.5, c: '#ffb0ff' }); } }
  };

  /* —— 打法 —— 返回 true 就是这一帧自己管自己，不走普通的「朝月亮走」 */
  const cut = (f) => { if (f.act) { f.act = null; S().tele = S().tele.filter((t) => t.f !== f); } f.wind = 0; };
  const aim = (f, tx, ty, w, len, wd, next) => { const a = Math.atan2(ty - f.y, tx - f.x); f.act = { k: 'aim', t: 0, w, a, len, next }; f.fa = a; f.vx = f.vy = 0; S().tele.push({ k: 'b', x: f.x, y: f.y, a, len, w: wd, t: 0, d: w, f }); };
  const lob = (H.lob = (k, f, x, y, T, r, o) => { const s = S(); s.lobs.push(Object.assign({ k, x0: f.x, y0: f.y, x1: x, y1: y, t: 0, T, r, sp: rnd(6, 11) }, o)); s.tele.push({ k: 'c', x, y, r, t: 0, d: T }); });
  const prey = (f, R) => { const h = S().hero; return h.down <= 0 && dist(h, f) < R ? h : null; }, CORE = () => (M.Q ? S().hero : { x: M.CX, y: M.CY }), fk = (f) => (S().n === 1 ? 0.5 : S().n === 2 ? 0.8 : 1) * (f.elite ? 1.6 : 1) * Z.dfCore(), core = (f, k) => X().coreHit(Z.KIN[f.k].core * (k || 1) * fk(f), f);
  const inLine = (o, f, a, len, w) => { const dx = o.x - f.x, dy = o.y - f.y, u = dx * C(a) + dy * N(a); return u > -0.3 && u < len && Math.abs(-dx * N(a) + dy * C(a)) < w; };
  // 冲过去这一段：撞到人、撞到楼、撞到月亮
  const rush = (f, a, v, dt, o) => {
    const x0 = f.x, y0 = f.y, A = f.act; if (o.fly) { f.x += C(a) * v * dt; f.y += N(a) * v * dt; } else X().move(f, C(a) * v, N(a) * v, dt); f.vx = C(a) * v; f.vy = N(a) * v; const h = S().hero; if (!A.h && h.down <= 0 && dist(h, f) < f.r + 0.42) { A.h = 1; X().hurtHero(1, f); }
    if (Math.hypot(f.x - M.CX, f.y - M.CY) < 2.1) { core(f, o.ck || 1); return 'core'; } if (o.fly) return ''; if (Math.hypot(f.x - x0, f.y - y0) < v * dt * 0.35) { const X1 = Math.floor(f.x + C(a) * 0.7), Y1 = Math.floor(f.y + N(a) * 0.7), i = M.inb(X1, Y1) ? M.idx(X1, Y1) : -1; if (i >= 0 && M.B[i] && M.solid(i)) X().hitB(i, o.b || 26); const w = Z.wild.near(f.x + C(a) * 0.4, f.y + N(a) * 0.4, f.r); if (w) Z.wild.dmg(w, 3, a); return 'wall'; } return '';
  };
  const AI = {
    // 陶马：远远低头刨地，画出一条线再冲过来；撞上硬东西会晕
    horse(f, dt) {
      const A = f.act; if (!A) { const p = prey(f, 7.5), dc = Math.hypot(f.x - M.CX, f.y - M.CY), t = p && X().see(f, p) ? p : dc < 7 && X().see(f, CORE()) ? CORE() : null; if (!t || f.cd > 0 || dc < 2.4) return false; aim(f, t.x, t.y, 0.7, 7.5, 0.5); snd('horse', { em: 'subtle' }); snd('attn', { em: 'subtle' }); return true; }
      A.t += dt; if (A.k === 'aim') { if (A.t >= A.w) { A.k = 'run'; A.t = 0; snd('whoosh'); } return true; } if (Math.random() < dt * 30) Z.puff(f.x, f.y, '#e8d8c0', 1, 0.8); const r = rush(f, A.a, 10.5, dt, { b: 34 }); if (r === 'wall') { f.act = null; f.cd = 2.5; f.stun = f.elite ? 0.9 : 1.7; f.sq = 0.2; S().shake = Math.max(S().shake, 5); snd('crunch'); snd('thump'); S().fx.push({ k: 'sl', x: f.x + C(A.a) * f.r, y: f.y + N(A.a) * f.r, a: A.a, t: 0, d: 0.3 }); Z.say(f.x, f.y - 1.6, L('撞晕了', 'Dazed'), '#ffe27a'); } else if (r === 'core' || A.t > 7.5 / 10.5) { f.act = null; f.cd = 2.6; if (r) f.stun = 0.8; } return true;
    },
    // 纸鹤：绕着飞，瞄准以后俯冲，冲完落在地上歇一会儿
    crane(f, dt) {
      const A = f.act, h = S().hero; if (f.rest > 0) { f.rest -= dt; f.vx = f.vy = 0; return true; } if (A) { A.t += dt; if (A.k === 'aim') { if (A.t >= A.w) { A.k = 'run'; A.t = 0; snd('whoosh', { em: 'subtle' }); } return true; } const r = rush(f, A.a, 11.5, dt, { fly: 1 }); if (r || A.t > 0.52) { f.act = null; f.rest = f.elite ? 0.9 : 1.5; f.cd = rnd(1.4, 2.4); f.vx = f.vy = 0; if (r) { f.kx = -C(A.a) * 5; f.ky = -N(A.a) * 5; } } return true; }
      const t = prey(f, 6) || CORE(), d = dist(f, t), a = Math.atan2(t.y - f.y, t.x - f.x); if (d < 5.4 && f.cd <= 0) { aim(f, t.x, t.y, 0.55, 6, 0.42); return true; } return fly(f, t, dt, d > 5 ? 0 : 4.2, a);
    },
    // 灯笼怪：慢慢飘，隔一会儿丢一团火
    lamp(f, dt) { const p = prey(f, 6), t = p || CORE(), d = dist(f, t); if (f.cd <= 0 && d < 5.8) { f.cd = 3; f.sq = 0.2; f.pop = 0.25; lob('ember', f, t.x, t.y, 0.85, 1.25, { b: 14, c: core2(f) }); snd('blow', { em: 'subtle' }); } return fly(f, t, dt, 3, Math.atan2(t.y - f.y, t.x - f.x)); },
    // 咬人书：跳着走，靠近了张嘴扑
    tome(f, dt) { const A = f.act; if (A) { A.t += dt; if (A.k === 'aim') { if (A.t >= A.w) { A.k = 'run'; A.t = 0; snd('swing', { em: 'subtle' }); } return true; } const r = rush(f, A.a, 9, dt, { b: 14 }); if (r || A.t > 0.36) { f.act = null; f.cd = rnd(1.6, 2.4); f.stun = Math.max(f.stun, 0.25); snd('thud', { em: 'subtle' }); } return true; } const p = prey(f, 3.6); if (p && f.cd <= 0 && X().see(f, p)) { aim(f, p.x, p.y, 0.4, 3.4, 0.42); return true; } return false; },
    // 三脚机：不靠近，站远了照光线；你贴上去它就往后退
    tripod(f, dt) {
      const A = f.act; if (A) { A.t += dt; f.vx = f.vy = 0; if (A.t >= A.w) { f.act = null; f.cd = 2.6; f.pop = 0.25; const s = S(), h = s.hero, a = A.a; s.fx.push({ k: 'ray', x: f.x, y: f.y, a, len: A.len, t: 0, d: 0.28 }); snd('laser', { em: 'subtle' }); if (h.down <= 0 && inLine(h, f, a, A.len, 0.62)) X().hurtHero(1, f); if (inLine(CORE(), f, a, A.len, 1.4)) core(f); for (let u = 0.6, seen = new Set(); u < A.len; u += 0.5) { const X1 = Math.floor(f.x + C(a) * u), Y1 = Math.floor(f.y + N(a) * u), i = M.inb(X1, Y1) ? M.idx(X1, Y1) : -1; if (i >= 0 && !seen.has(i) && M.B[i] && M.solid(i)) { seen.add(i); X().hitB(i, 16); } } Z.wild.hit(f.x + C(a) * A.len * 0.5, f.y + N(a) * A.len * 0.5, 1, 1, null); } return true; }
      const p = prey(f, 7.5), t = p || CORE(), d = dist(f, t); if (d < 6.6 && f.cd <= 0) { aim(f, t.x, t.y, 0.8, 7.5, 0.32); snd('charge', { em: 'subtle' }); return true; } if (p && d < 3.4) { const a = Math.atan2(f.y - p.y, f.x - p.x); f.vx = C(a) * 1.5; f.vy = N(a) * 1.5; X().move(f, f.vx, f.vy, dt); return true; } if (d < 5.2) { f.vx *= 0.8; f.vy *= 0.8; return true; } return false;
    },
    // 滚轮机器人：停不下来，拐弯慢；撞到什么都会弹开
    wheel(f, dt, i) {
      // 闯世界时：先停下打转、地上亮出一条线，再直直冲过来，冲完晕一会儿。只有冲的时候撞人才疼
      if (M.Q) {
        const h = S().hero, d = dist(f, h); f.rcd = (f.rcd == null ? rnd(0.3, 1.4) : f.rcd) - dt;
        if (f.wd2 > 0) { f.wd2 -= dt; f.vx *= 0.8; f.vy *= 0.8; f.sq = 0.1 + 0.06 * N(S().t * 40); if (f.wd2 <= 0) { f.rush = 0.62; f.sq = -0.2; snd('dash', { em: 'subtle' }); } return true; }
        if (f.rush > 0) { f.rush -= dt; const v = f.elite ? 8.2 : 7.4, x0 = f.x, y0 = f.y; f.vx = C(f.ra) * v; f.vy = N(f.ra) * v; X().move(f, f.vx, f.vy, dt); if (h.down <= 0 && dist(f, h) < f.r + 0.34 && !(f.bT > S().t)) { f.bT = S().t + 1; X().hurtHero(1, f); f.rush = 0; } else if (Math.hypot(f.x - x0, f.y - y0) < v * dt * 0.3) f.rush = 0; if (f.rush <= 0) { f.rush = 0; f.sq = 0.2; f.stun = Math.max(f.stun || 0, 1); f.rcd = rnd(2.2, 3.4); f.vx = f.vy = 0; } return true; }
        if (f.rcd <= 0 && h.down <= 0 && d < 4.4 && d > 0.8 && X().see(f, h)) { f.ra = Math.atan2(h.y - f.y, h.x - f.x); f.wd2 = 0.6; S().tele.push({ k: 'l', x: f.x, y: f.y, a: f.ra, len: 4.6, w: 0.34, t: 0, d: 0.6 }); snd('charge', { em: 'subtle' }); return true; }
        if (d < 1.7 && f.rcd > 0) { const a = Math.atan2(f.y - h.y, f.x - h.x) + 0.9; f.vx += (C(a) * 1.8 - f.vx) * Math.min(1, dt * 5); f.vy += (N(a) * 1.8 - f.vy) * Math.min(1, dt * 5); X().move(f, f.vx, f.vy, dt); return true; }
      }
      const h = S().hero, v0 = Math.hypot(f.vx, f.vy), dc = Math.hypot(f.x - M.CX, f.y - M.CY); f.roll = (f.roll || 0) - dt; let sp = (f.spd || 1) * Z.KIN.wheel.l * (f.elite ? 0.8 : 1) * (f.slow > 0 ? 0.6 : 1) * (f.lit ? 0.6 : 1); const back = (a, v) => { f.vx = C(a) * v; f.vy = N(a) * v; f.roll = 0.75; f.sq = 0.16; };
      if (dc < 2.25) { if (f.cd <= 0) { f.cd = 0.9; core(f); } back(Math.atan2(f.y - M.CY, f.x - M.CX) + rnd(-0.6, 0.6), 5.2); } else if (h.down <= 0 && dist(h, f) < f.r + 0.36 && v0 > 1.6 && !M.Q && !(f.bT > S().t)) { f.bT = S().t + 0.8; X().hurtHero(1, f); back(Math.atan2(f.y - h.y, f.x - h.x), 4); }
      if (f.roll <= 0) { const p = prey(f, 4.5), nv = p && X().see(f, p) ? { tx: p.x, ty: p.y } : X().nav(f, i, dt); let tx = M.Q ? h.x : M.CX, ty = M.Q ? h.y : M.CY; if (nv) { tx = nv.tx; ty = nv.ty; if (nv.j != null && M.solid(nv.j) && M.B[nv.j] && Math.hypot(tx - f.x, ty - f.y) < 1.15) { X().hitB(nv.j, 13); back(Math.atan2(f.y - ty, f.x - tx) + rnd(-0.4, 0.4), 4); tx = null; } } if (tx != null) { const d = Math.hypot(tx - f.x, ty - f.y) || 1, k = 1 - Math.pow(0.16, dt); f.vx += ((tx - f.x) / d * sp - f.vx) * k; f.vy += ((ty - f.y) / d * sp - f.vy) * k; } }
      const x0 = f.x, y0 = f.y; for (const e of S().foes) if (e !== f && live(e)) { const d = dist(e, f), m = (e.r + f.r) * 0.85; if (d < m && d > 0.01) { f.vx += ((f.x - e.x) / d) * 8 * dt; f.vy += ((f.y - e.y) / d) * 8 * dt; } } X().move(f, f.vx, f.vy, dt); const v = Math.hypot(f.vx, f.vy), g = Math.hypot(f.x - x0, f.y - y0); if (v > 1 && g < v * dt * 0.3) { f.jam = (f.jam || 0) + dt; if (f.jam > 0.15) { f.jam = 0; back(Math.atan2(-f.vy, -f.vx) + rnd(-0.9, 0.9), 2.4); f.roll = 0.35; f.jm = (f.jm || 0) + 1; } } else f.jam = 0; if (dc < f.best - 0.8 || f.best == null) { f.best = dc; f.jm = 0; } if (f.jm > 4) { f.jm = 0; return false; } return true;
    },
    // 无人机：保持距离绕圈，隔一会儿射一发慢慢的弹
    drone(f, dt) { const s = S(), p = prey(f, 7), t = p || CORE(), d = dist(f, t), a = Math.atan2(t.y - f.y, t.x - f.x); if (f.wind > 0) { f.wind -= dt; f.vx = f.vy = 0; if (f.wind <= 0) { f.pop = 0.2; if (p) { s.shots.push({ x: f.x, y: f.y, vx: C(a) * 4.6, vy: N(a) * 4.6, foe: 1, t: 0 }); snd('pew', { em: 'subtle' }); } else { X().bolt({ x: f.x, y: f.y - 1.4 }, { x: M.CX, y: M.CY }); core(f); } } return true; } if (f.cd <= 0 && d < 5.4) { f.cd = rnd(2.2, 2.9); f.wind = 0.4; return true; } return fly(f, t, dt, 4, a); },
    // 贩卖机怪：走得慢，隔一会儿扔一罐
    vend(f, dt) { if (f.toss > 0) { f.toss -= dt; f.vx = f.vy = 0; if (f.toss <= 0) { const h = S().hero, t = h.down <= 0 && dist(h, f) < 8 ? { x: h.x + h.vx * 0.25, y: h.y + h.vy * 0.25 } : CORE(); lob('can', f, t.x, t.y, 0.85, 1.1, { b: 18, c: core2(f) }); f.pop = 0.25; snd('toss'); } return true; } const p = prey(f, 7), dc = Math.hypot(f.x - M.CX, f.y - M.CY); if (f.cd <= 0 && (p || dc < 6)) { f.cd = 3.2; f.toss = 0.45; return true; } return false; },
  };
  const core2 = (f) => Z.KIN[f.k].core * fk(f);
  // 会飞的：直线过去，到了就绕圈；高一点的地方和墙都拦不住
  const fly = (f, t, dt, keep, a) => { const sp = (f.spd || 1) * Z.KIN[f.k].l * (f.elite ? 0.85 : 1) * (f.slow > 0 ? 0.6 : 1) * (f.lit ? 0.55 : 1) * (dist(f, t) > 11 ? 1.9 : 1), d = dist(f, t), sg = f.ph0 == null ? (f.ph0 = Math.random() < 0.5 ? -1 : 1) : f.ph0; let vx, vy; if (keep && d < keep + 0.6) { const u = (d - keep) * 0.9; vx = C(a) * u - N(a) * sg * sp * 0.8; vy = N(a) * u + C(a) * sg * sp * 0.8; } else { vx = C(a) * sp; vy = N(a) * sp; } const k = 1 - Math.pow(0.02, dt); f.vx += (vx - f.vx) * k; f.vy += (vy - f.vy) * k; for (const e of S().foes) if (e !== f && e.fly && live(e)) { const q = dist(e, f), m = (e.r + f.r) * 1.05; if (q < m && q > 0.01) { f.vx += (f.x - e.x) / q * 14 * dt; f.vy += (f.y - e.y) / q * 14 * dt; } } f.x = Math.max(1.5, Math.min(M.MW - 1.5, f.x + f.vx * dt)); f.y = Math.max(1.5, Math.min(M.MH - 1.5, f.y + f.vy * dt)); return true; };

  // 每一帧最先跑：站着不动的门、还在冒头的、被打晕的
  H.pre = function (f, dt) {
    f.pop = (f.pop || 0) - dt; if (f.fly) { const lo = !live(f) || f.rest > 0 || f.stun > 0.05 || (f.act && f.act.k === 'run'), want = lo ? 0.05 : Z.KIN[f.k].fly + (f.act ? 0.25 : 0); f.alt += (want - f.alt) * (1 - Math.pow(lo ? 0.0005 : 0.06, dt)); f.low = f.alt < 0.5 ? 1 : 0; }
    if (f.still) { f.kx = f.ky = f.vx = f.vy = 0; f.z = f.vz = 0; f.up = f.hov = f.stun = f.ice = f.rock = f.bub = 0; f.hit -= dt; f.sq = (f.sq || 0) - dt; f.ph += dt; f.t += dt; if (f.frz > 0) f.frz -= dt; if (live(f) && S().phase === 'high' && !S().queue.length && !S().foes.some(bad)) { f.st = 'gone'; Z.puff(f.x, f.y, '#8ff6ff', 14, 1.4); } return true; }
    if (f.em > 0) { f.em -= dt; f.hit -= dt; f.sq = (f.sq || 0) - dt; f.vx = f.vy = f.kx = f.ky = 0; f.stun = 0; if (f.em <= 0 && live(f)) { f.sq = 0.2; f.z = 0.05; f.vz = 3.4; Z.puff(f.x, f.y, '#e0b8ff', 5); } if (live(f)) return true; }
    if (f.act && !f.boss && (f.stun > 0 || !live(f))) cut(f); if (f.stun > 0) f.toss = 0;
    if (!f.act && Math.hypot(f.vx, f.vy) > 0.25) f.fa = Math.atan2(f.vy, f.vx); return false;
  };
  H.ai = (f, dt, i) => (AI[f.k] && !(f.wind > 0 && !f.act && !Z.KIN[f.k].fly) ? AI[f.k](f, dt, i) : false);
  // 蹦着走的：在空中才往前；路锥跟着节拍蹦
  H.gait = function (f) { const s = S(); if (f.k === 'cone') { const u = ((s.wt || 0) % Z.W.BEAT) / Z.W.BEAT; f.hop = u < 0.6 ? N(u / 0.6 * PI) : 0; return u < 0.6 ? 1.75 : 0.05; } if (f.k === 'shroom' || f.k === 'tome') { const u = (f.ph * 0.16) % 1; f.hop = u < 0.62 ? N(u / 0.62 * PI) : 0; return u < 0.62 ? 1.55 : 0.12; } return 1; };
  H.dry = (f) => (f.fly && !f.low) || (f.boss && f.alt > 0.5);

  /* —— 扔出来的东西、飞碟、入口的动静 —— */
  H.step = function (dt) {
    const s = S(), h = s.hero; if (!s.ent) return; for (const e of s.ent) e.op = Math.max(0, e.op - dt); s.ships = s.ships.filter((p) => (p.t += dt) < p.d);
    s.lobs = s.lobs.filter((b) => { b.t += dt; const k = Math.min(1, b.t / b.T); b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k; if (k < 1) return true; const em = b.k === 'ember'; X().ring(b.x, b.y, b.r, em ? '#ffb04a' : '#ff8ac0', 0.3); Z.puff(b.x, b.y, em ? '#ffb04a' : '#ffd0e8', 9, 1.4); snd(em ? 'sizzle' : 'clang', { em: 'subtle' }); snd('thud', { em: 'subtle' }); if (h.down <= 0 && dist(h, b) < b.r + 0.15) X().hurtHero(1, b); if (Math.hypot(b.x - M.CX, b.y - M.CY) < b.r + 0.7) X().coreHit(b.c, b); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X1 = Math.floor(b.x) + i, Y1 = Math.floor(b.y) + j; if (!M.inb(X1, Y1)) continue; const q = M.idx(X1, Y1); if (M.B[q] && M.solid(q) && Math.hypot(X1 + 0.5 - b.x, Y1 + 0.5 - b.y) < b.r) X().hitB(q, b.b); } Z.wild.hit(b.x, b.y, b.r, 1, null); return false; });
  };
})();
