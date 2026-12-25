/* 界潮 — 首领
   六个世界六位首领，每位的招式、破绽都不一样；越往后来的，换一副样子、多一招。
   打赢它，它的本事就归主角（换一种形态）。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, O = (Z.BO = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin, PI = Math.PI;
  const rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cl = (v, a, b) => (v < a ? a : v > b ? b : v), snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone';
  /* n 三种形态的名字  hp 血打几折  need 破绽要敲几下  open 晕多久  tip 一句话怎么打  hit 血条下面的提示
     atk: [招式, 从第几形态开始会, 最近, 最远, 多常用]
     gift 打赢以后主角得到什么 */
  const B = (O.B = {
    old: { n: [['铜钟象', 'Bell elephant'], ['鎏金钟象', 'Gilded elephant'], ['玄铁钟象', 'Iron elephant']], c: '#ffc23c', hp: 2.2, need: 7, open: 4.2, sp: 1, tip: ['重击敲响它背上的钟；引它冲锋撞上东西，一下顶两下', 'Ring its bell with heavy hits. Make it charge into something for double'], hit: ['重击敲它的钟', 'Ring its bell with heavy hits'], on: ['钟响了，它晕了！', 'The bell rang. It is dazed!'],
      atk: [['charge', 1, 0, 8.5, 5], ['slam', 1, 0, 3.6, 4], ['gong', 2, 0, 8, 3], ['bells', 3, 0, 9, 3]],
      gift: { n: ['铜钟', 'Bell'], d: ['重击会震出一圈钟波', 'Heavy hits send out a ringing wave'] }, baby: ['小铜钟象', 'Baby bell elephant'] },
    xian: { n: [['云锦鲤', 'Cloud koi'], ['霞光锦鲤', 'Sunset koi'], ['夜云锦鲤', 'Midnight koi']], c: '#5ad8e8', hp: 1.9, need: 1, open: 3.2, sp: 1.1, tip: ['它在天上很难打；躲开它的俯冲，它会摔在地上', 'Hard to hurt in the air. Dodge its dive and it flops on the ground'], hit: ['躲开俯冲，它会摔晕', 'Dodge the dive, then strike'], on: ['扑空了！快打！', 'It missed! Strike now!'],
      atk: [['dive', 1, 0, 11, 6], ['rain', 1, 0, 10, 3], ['spiral', 2, 0, 9, 3], ['gong3', 3, 0, 9, 3]],
      gift: { n: ['云游', 'Cloud'], d: ['冲刺会带下几颗水弹，砸向旁边的敌人', 'Dashing calls down water drops on nearby foes'] }, baby: ['小云锦鲤', 'Baby cloud koi'] },
    magic: { n: [['药锅蛙', 'Cauldron frog'], ['蜜糖药锅蛙', 'Honeypot frog'], ['星夜药锅蛙', 'Starbrew frog']], c: '#c88aff', hp: 2.2, need: 3, open: 4.4, sp: 1, tip: ['它会丢药瓶：趁没炸，把瓶子打回去，三个就晕', 'It throws potions. Knock three back before they burst'], hit: ['把药瓶打回去', 'Knock its potions back'], on: ['被自己的药熏晕了！', 'Dizzy from its own brew!'],
      atk: [['flasks', 1, 0, 11, 6], ['hop', 1, 0, 8, 4], ['tongue', 2, 1, 7, 4], ['bells', 3, 0, 9, 2]],
      gift: { n: ['药锅', 'Cauldron'], d: ['每打 8 下，丢出一瓶冰药，冻住一片', 'Every eighth hit throws a freezing potion'] }, baby: ['小药锅蛙', 'Baby cauldron frog'] },
    alien: { n: [['飞碟寄居蟹', 'Saucer hermit'], ['冰晶寄居蟹', 'Frost hermit'], ['陨石寄居蟹', 'Meteor hermit']], c: '#9af07a', hp: 1.35, need: 5, open: 4, sp: 1, tip: ['引到水里，用水边的塔电它 5 下，壳会掀开', 'Lure it into water. Five shocks from waterside towers open its shell'], hit: ['在水里电它', 'Shock it in the water'], on: ['壳掀开了！', 'Its shell is open!'],
      atk: [['slam', 1, 0, 3.6, 4], ['charge', 1, 0, 7, 4], ['spray', 1, 0, 8, 3], ['gong', 2, 0, 8, 3], ['bells', 3, 0, 9, 3]],
      gift: { n: ['飞碟', 'Saucer'], d: ['有个护罩，每 12 秒替你挡一下，还会放电', 'A shield blocks one hit every 12 seconds and shocks around you'] }, baby: ['小飞碟蟹', 'Baby saucer hermit'] },
    tech: { n: [['齿轮暴龙', 'Cog rex'], ['赤甲暴龙', 'Crimson rex'], ['暗核暴龙', 'Darkcore rex']], c: '#5ad0ff', hp: 1.9, need: 2, open: 5, sp: 1.05, tip: ['它插下两根电池就打不动；先把电池都打坏', 'Two batteries keep it shielded. Break both first'], hit: ['先打坏两根电池', 'Break both batteries'], on: ['没电了！', 'Out of power!'],
      atk: [['cells', 1, 0, 99, 0], ['laser', 1, 0, 9, 4], ['bite', 1, 0, 5.5, 4], ['bells', 2, 0, 10, 3], ['spiral', 3, 0, 9, 2]],
      gift: { n: ['齿轮', 'Cog'], d: ['重击会射出一道激光', 'Heavy hits fire a laser beam'] }, baby: ['小齿轮龙', 'Baby cog rex'] },
    city: { n: [['扭蛋大王', 'Capsule king'], ['金币扭蛋王', 'Golden capsule king'], ['午夜扭蛋王', 'Midnight capsule king']], c: '#ff7ab8', hp: 1.58, need: 4, open: 4.6, sp: 0.95, tip: ['它转旋钮的时候使劲打，能把它打卡住；不然会蹦出一堆小怪', 'Hit it hard while the knob turns to jam it, or it spits out more foes'], hit: ['转旋钮时使劲打', 'Hit hard while the knob turns'], on: ['卡住了！东西全掉出来了', 'Jammed! Loot everywhere'],
      atk: [['wind', 1, 0, 11, 5], ['spin', 1, 0, 6, 3], ['beat', 1, 0, 8, 4], ['coins', 2, 0, 9, 4], ['gong3', 3, 0, 9, 2]],
      gift: { n: ['扭蛋', 'Capsule'], d: ['打倒怪物有时会掉一颗扭蛋，里面什么都可能有', 'Beaten foes sometimes drop a capsule with a random prize'] }, baby: ['小扭蛋王', 'Baby capsule king'] },
  });
  /* 篇章里没有塔也没有水，寄居蟹换一种打法 */ const LT = { tip: ['重击敲它的壳，或者引它站到星洞上，壳会掀开', 'Crack its shell with heavy hits, or lure it onto a star well'], hit: ['重击连着敲它的壳，敲满就掀开', 'Keep landing heavy hits until the shell pops'] }; O.tipOf = (f) => (M.Q && f.b === 'alien' ? LT : B[f.b]);
  O.name = (f) => L(...B[f.b].n[f.form - 1]); O.formOf = (n) => cl((n / 3) | 0, 1, 3);
  // 首领自己丢出来的东西：药瓶、电池、扭蛋。也当成站着不动的怪来算，所有武器都瞄得到
  const PROP = { flask: { n: ['药瓶', 'Potion'], hp: 6, r: 0.45, mat: 'shell', bit: 'glass' }, cell: { n: ['电池', 'Battery'], hp: 78, r: 0.55, mat: 'stone', bit: 'glass' }, cap: { n: ['扭蛋', 'Capsule'], hp: 24, r: 0.45, mat: 'shell', bit: 'shell' } };
  for (const k in PROP) Z.KIN[k] = Object.assign({ w: 0, l: 0, core: 0, hv: 0 }, PROP[k]);
  O.init = () => ({ hoops: [], falls: [], forms: {}, form: null, fcd: {} });

  /* —— 登场 —— */
  O.spawn = function (x, y) {
    const s = S(), w = s.world, D = B[w], form = O.formOf(s.n), m = (1 + (s.n / 3 - 1) * 0.5) * X().hpK() * D.hp * (form > 1 ? 1.08 : 1);
    const f = { k: 'boss', boss: 1, b: w, form, x, y, hp: 1200 * m, max: 1200 * m, r: 1.4, vx: 0, vy: 0, kx: 0, ky: 0, st: 'go', t: 0, stun: 0, hit: 0, ph: 0, cd: 2.4, pip: 0, need: D.need, wind: 0, off: 0, slow: 0, act: null, alt: 0, fa: PI / 2 };
    s.boss = f; s.foes.push(f); snd('rage'); s.shake = 10; X().ring(x, y, 4, D.c, 0.7); BI.TU.banner(O.name(f) + (form > 1 ? L(' · 第' + '一二三'[form - 1] + '形态', ' · form ' + form) : ''), L(...O.tipOf(f).tip)); BI.TU.sync(); return f;
  };

  /* —— 破绽 —— */
  O.pip = function (f, n) {
    const s = S(); if (!live(f) || f.st === 'open' || f.calm > s.t) return; f.pip = Math.min(f.need, f.pip + n); f.pipT = s.t; X().ring(f.x, f.y, 2, B[f.b].c, 0.35); snd(f.b === 'old' ? 'gong' : 'beam', { em: 'subtle' }); s.shake = Math.max(s.shake, 4); if (f.pip >= f.need - 0.01) O.open(f);
  };
  O.open = function (f, dur) {
    const s = S(), D = B[f.b]; O.drop(f); f.pip = 0; f.st = 'open'; f.t = 0; f.od = dur || D.open; f.rage = 0; f.alt = 0; Z.say(f.x, f.y - 2.8, L(...D.on) + L(' 伤害 ×2', ' Damage ×2'), '#ffe27a', 1); snd('gong'); s.shake = 8; s.stop = Math.max(s.stop, 0.08); X().ring(f.x, f.y, 3, '#ffe27a', 0.5);
    if (f.b === 'city') { Z.drop('stone', f.x, f.y, 2); Z.drop('crystal', f.x, f.y, 2); Z.drop('fruit', f.x, f.y, 1); }
  };
  O.drop = (f) => { f.act = null; const s = S(); s.tele = s.tele.filter((t) => t.f !== f); }; // 手上的招作废
  const cellsOf = (f) => S().foes.filter((e) => e.k === 'cell' && e.bo === f && live(e));
  // 挨打：晕着的时候双倍；平时很硬；还在这里认破绽
  // 一个大招最多打掉它一成三的血：大招厉害，但不能一招带走
  O.hurt = function (f, d, o) { const s = S(); d = raw(f, d, o); if (s.ult) { if (f.uo !== s.ult) { f.uo = s.ult; f.ud = 0; } f.ut = s.t + 1.2; } if (f.ut > s.t) { d = Math.min(d, Math.max(d * 0.1, f.max * 0.13 - f.ud)); f.ud += d; } const k = f.mtT == null ? 0 : s.t - f.mtT; f.mtT = s.t; f.mt = Math.max(0, (f.mt || 0) - k * f.max * 0.045); if (f.mt > f.max * 0.09) d *= 0.22; f.mt += d; return d; }; // 短时间里打得太密，后面的就轻一些
  const raw = function (f, d, o) {
    const s = S(), own = !o.tw && !o.pet && !o.soft; if (f.st === 'open') return d * 2;
    if (f.b === 'old' && o.crit && own && !(f.pcT > s.t)) { f.pcT = s.t + 0.34; O.pip(f, 1); }
    if (f.b === 'alien' && o.crit && own && !(f.pcT > s.t)) { f.pcT = s.t + (M.Q ? 0.5 : 0.9); if (M.Q) O.pip(f, 0.6); else if (M.depthAt(f.x, f.y) > 0.08) O.pip(f, 0.5); }
    if (f.b === 'city' && f.act && f.act.k === 'wind' && !o.tw) { const a = f.act; a.g += d; f.pip = Math.min(f.need, a.g / a.need * f.need); if (a.g >= a.need) { f.calm = 0; O.open(f); return d * 2; } }
    if (f.b === 'tech' && f.shield) { if (!(f.shT > s.t)) { f.shT = s.t + 0.25; X().ring(f.x, f.y - 0.5, 2, '#7ae0ff', 0.25); snd('thud', { em: 'subtle' }); } return d * 0.08; }
    return d * (f.b === 'xian' ? 0.45 : 0.4);
  };
  O.volt = (f) => { const s = S(); if (f.b === 'alien' && !(f.vT > s.t)) { f.vT = s.t + 0.45; O.pip(f, 1); } };
  O.chill = () => { const f = S().boss; if (f && live(f) && f.b === 'magic') O.pip(f, 1); };

  /* —— 招式用的零件 —— */
  const tc = (f, x, y, r, d, c) => { const q = { k: 'c', x, y, r, t: 0, d, f, c }; S().tele.push(q); return q; }, tl = (f, a, len, w, d) => S().tele.push({ k: 'l', x: f.x, y: f.y, a, len, w, t: 0, d, f });
  const hitB = (x, y, r, d) => Z.eachB((i, a, b) => { if (M.solid(i) && Math.hypot(a + 0.5 - x, b + 0.5 - y) < r) X().hitB(i, d); });
  const thump = (f, x, y, r, d, b, c) => { const s = S(), h = s.hero; X().ring(x, y, r + 0.1, c || '#fff', 0.45); Z.puff(x, y, M.depthAt(x, y) > 0.1 ? '#bff4ff' : '#e8d8c0', r > 1.6 ? 24 : 9, 1.8); s.shake = Math.max(s.shake, r > 1.6 ? 10 : 4); snd('stomp', { em: r > 1.6 ? 'normal' : 'subtle' }); if (r > 1.6) snd('boom', { em: 'subtle' }); let n = 0; if (d && h.down <= 0 && dist(h, { x, y }) < r) { const q = h.hp; X().hurtHero(d, f || { x, y }); n = h.hp < q; } if (b) hitB(x, y, r, b); return n; };
  // 往外扩的一圈声波：冲刺能穿过去
  O.hoop = (x, y, o) => S().hoops.push(Object.assign({ x, y, r: 0.6, v: 6, max: 9, d: 1, c: '#ffd76a' }, o));
  // 从天上掉下来的东西。own：是我们这边丢的，砸敌人
  O.fall = (k, x, y, d, r, o) => { const s = S(), q = Object.assign({ k, x, y, t: 0, d, r, v: Math.random() * 9 }, o); s.falls.push(q); if (!q.own) s.tele.push({ k: 'c', x, y, r, t: 0, d, f: q.f }); return q; };
  const area = (O.area = (x, y, r, d, o) => { let n = 0; for (const e of S().foes) if (live(e) && !(e.still && e.k !== 'cell') && Math.hypot(e.x - x, e.y - y) < r + e.r * 0.6) { const a = Math.atan2(e.y - y, e.x - x), k = (o && o.k) || 4; Z.hurt(e, d, Object.assign({ kx: C(a) * k, ky: N(a) * k, form: 1 }, o)); if (o && o.ice) Z.W.freeze(e, o.ice); n++; } return n; });
  const prop = (O.prop1 = (f, k, x, y, o) => { const p = { k, bo: f, still: 1, x: f.x, y: f.y, x0: f.x, y0: f.y, x1: x, y1: y, fly: 0, T: 0.6, in: 0, hp: PROP[k].hp, max: PROP[k].hp, r: PROP[k].r, st: 'go', t: 0, ph: rnd(0, 6), hit: 0, stun: 0, vx: 0, vy: 0, kx: 0, ky: 0, cd: 0, wind: 0, z: 0, v: (Math.random() * 4) | 0 }; Object.assign(p, o); S().foes.push(p); return p; });
  const ground = (x, y) => { const q = Z.postAt(cl(x, 3, M.MW - 3), cl(y, 3, M.MH - 3)); return q.ok === 1 ? { x: q.x + 0.5, y: q.y + 0.5 } : null; };
  const inLine = (o, x, y, a, len, w) => { const dx = o.x - x, dy = o.y - y, u = dx * C(a) + dy * N(a); return u > -0.3 && u < len && Math.abs(-dx * N(a) + dy * C(a)) < w; };
  const aimA = (f) => { const h = S().hero; return Math.atan2(h.y - f.y, h.x - f.x); }, mad = (f) => f.hp < f.max * 0.5;

  /* —— 招式 —— in：起手；up：每一帧，返回 true 就是打完了 */
  const A = {
    slam: { in(f, a) { const h = S().hero; a.w = 0.85; a.x = h.x; a.y = h.y; tc(f, h.x, h.y, 2.2, a.w); snd('charge'); }, up(f, a) { if (a.t >= a.w && !a.done) { a.done = 1; thump(f, a.x, a.y, 2.2, 2, 45); if (f.form > 2) O.hoop(a.x, a.y, { max: 6 }); } return a.t > a.w + 0.6; } },
    charge: { in(f, a) { a.w = f.form > 1 ? 0.7 : 0.8; a.a = aimA(f); a.len = f.b === 'old' ? 9 : 7.5; a.v = f.b === 'old' ? 11 : 10; f.fa = a.a; tl(f, a.a, a.len, 1.4, a.w); snd('aim'); }, up(f, a, dt) {
      if (a.t < a.w) return false; const T = a.len / a.v; if (a.t < a.w + T && !a.hitW) { if (!a.s) { a.s = 1; snd('whoosh', { em: 'strong' }); if (f.b === 'old') snd('horn', { em: 'subtle' }); } const x0 = f.x, y0 = f.y; X().move(f, C(a.a) * a.v, N(a.a) * a.v, dt); const h = S().hero; if (dist(h, f) < 1.75) X().hurtHero(2, f); let bang = Math.hypot(f.x - x0, f.y - y0) < a.v * dt * 0.35; Z.eachB((i, x, y) => { if (M.solid(i) && Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) < 1.6) { X().hitB(i, 99); bang = 1; } }); const w = Z.wild.near(f.x + C(a.a) * 0.6, f.y + N(a.a) * 0.6, 0.9); if (w && Z.wild.TREE[w.k]) { Z.wild.dmg(w, 9, a.a, f); bang = 1; } if (Math.random() < 0.5) Z.puff(f.x, f.y + 0.6, '#e8e0d0', 2);
        if (bang && f.b === 'old' && a.t > a.w + 0.08) { a.hitW = 1; a.end = a.t + 1.2; snd('crunch'); snd('gong'); S().shake = 12; Z.say(f.x, f.y - 2.6, L('撞上了！', 'Crash!'), '#ffe27a', 1); O.pip(f, 2); return f.st === 'open'; } } return a.t > (a.end || a.w + T + 0.4); } },
    bite: { in(f, a) { a.w = 0.55; a.a = aimA(f); f.fa = a.a; tl(f, a.a, 5, 1.1, a.w); snd('charge', { em: 'subtle' }); }, up(f, a, dt) { if (a.t < a.w) return false; if (a.t < a.w + 0.38) { if (!a.s) { a.s = 1; snd('roar', { em: 'subtle' }); } X().move(f, C(a.a) * 13, N(a.a) * 13, dt); if (dist(S().hero, f) < 1.6) X().hurtHero(1, f); hitB(f.x, f.y, 1.4, 6); } if (a.t > a.w + 0.38 && !a.done) { a.done = 1; const x = f.x + C(a.a) * 1.2, y = f.y + N(a.a) * 1.2; thump(f, x, y, 1.7, 1, 40); snd('crunch'); } return a.t > a.w + 0.9; } },
    spray: { in(f, a) { a.w = 0.5; a.n = 0; a.a0 = aimA(f); snd('charge'); }, up(f, a) { while (a.t > a.w + a.n * 0.12 && a.n < 14) { shot(f, a.a0 + a.n * 0.45, 4.2); a.n++; snd('bubble'); } return a.n >= 14; } },
    spiral: { in(f, a) { a.w = 0.6; a.n = 0; a.a0 = rnd(0, 6.283); a.m = mad(f) ? 34 : 26; a.dir = Math.random() < 0.5 ? 1 : -1; snd('charge'); }, up(f, a) { while (a.t > a.w + a.n * 0.07 && a.n < a.m) { shot(f, a.a0 + a.n * 0.62 * a.dir, 3.8); if (a.n % 3 === 0) snd(f.b === 'tech' ? 'pew' : 'bubble', { em: 'subtle' }); a.n++; } return a.n >= a.m; } },
    coins: { in(f, a) { a.w = 0.6; a.n = 0; snd('coin'); }, up(f, a) { const m = mad(f) ? 4 : 3; while (a.t > a.w + a.n * 0.42 && a.n < m) { const b = aimA(f); for (let i = -2; i <= 2; i++) shot(f, b + i * 0.26 + (a.n % 2 ? 0.13 : 0), 5.4, 'coin'); a.n++; snd('coin'); snd('pew', { em: 'subtle' }); f.sq = 0.16; } return a.n >= m; } },
    gong: { in(f, a) { a.w = 0.75; a.n = 0; snd('charge'); tc(f, f.x, f.y, 1.6, a.w, '#ffd76a'); }, up(f, a) { const m = mad(f) ? 2 : 1; while (a.t > a.w + a.n * 0.7 && a.n < m) { O.hoop(f.x, f.y, { c: B[f.b].c }); snd('gong'); S().shake = Math.max(S().shake, 5); f.sq = 0.16; a.n++; } return a.t > a.w + m * 0.7; } },
    gong3: { in(f, a) { a.w = 0.7; a.n = 0; snd('charge'); }, up(f, a) { while (a.t > a.w + a.n * 0.55 && a.n < 3) { O.hoop(f.x, f.y, { c: B[f.b].c, v: 7 }); snd(f.b === 'city' ? 'sonic' : 'gong', { em: 'subtle' }); f.sq = 0.16; a.n++; } return a.t > a.w + 1.8; } },
    // 从天上往下砸：每位首领掉的东西不一样
    bells: { in(f, a) { a.n = 0; a.m = mad(f) ? 9 : 6; snd('attn'); }, up(f, a) { const h = S().hero; while (a.t > 0.3 + a.n * 0.24 && a.n < a.m) { const k = a.n % 3 === 0 ? 0 : 3.4, b = rnd(0, 6.283), x = h.x + h.vx * 0.2 + C(b) * k, y = h.y + h.vy * 0.2 + N(b) * k; O.fall({ old: 'bell', magic: 'flask', alien: 'rock', tech: 'missile' }[f.b] || 'drop', x, y, 0.95, 1.25, { f, dm: 1, b: 16 }); a.n++; } return a.t > 0.6 + a.m * 0.24; } },
    rain: { in(f, a) { a.n = 0; a.m = mad(f) ? 7 : 5; snd('bubble'); }, up(f, a) { const h = S().hero; while (a.t > 0.25 + a.n * 0.26 && a.n < a.m) { const k = a.n % 2 ? 2.6 : 0, b = rnd(0, 6.283); O.fall('drop', h.x + h.vx * 0.25 + C(b) * k, h.y + h.vy * 0.25 + N(b) * k, 0.85, 1.15, { f, dm: 1, b: 14 }); a.n++; } return a.t > 0.5 + a.m * 0.26; } },
    // 锦鲤：升高、盯住你、扎下来。扑空就摔在地上
    dive: { in(f, a) { const h = S().hero; a.w = 1.2; a.x = h.x; a.y = h.y; a.q = tc(f, h.x, h.y, 1.8, a.w); a.x0 = f.x; a.y0 = f.y; snd('charge'); }, up(f, a, dt) {
      const h = S().hero, lock = a.w - 0.38; if (a.t < lock) { const k = 1 - Math.pow(0.0008, dt); a.x += (h.x + h.vx * 0.16 - a.x) * k; a.y += (h.y + h.vy * 0.16 - a.y) * k; a.q.x = a.x; a.q.y = a.y; f.alt += (3 - f.alt) * (1 - Math.pow(0.01, dt)); f.fa = Math.atan2(a.y - f.y, a.x - f.x); return false; }
      if (!a.s) { a.s = 1; a.x0 = f.x; a.y0 = f.y; a.z0 = f.alt; const g = ground(a.x, a.y); a.X = g ? g.x : a.x; a.Y = g ? g.y : a.y; snd('whoosh', { em: 'strong' }); }
      const k = Math.min(1, (a.t - lock) / 0.38), e = k * k; f.x = a.x0 + (a.X - a.x0) * e; f.y = a.y0 + (a.Y - a.y0) * e; f.alt = a.z0 * (1 - e); if (k < 1) return false; const hit = thump(f, a.x, a.y, 1.8, 2, 45, '#bff4ff'); if (f.form > 2) O.hoop(a.x, a.y, { max: 6, c: '#8ff0ff' }); if (hit) { f.rest = 1.1; return true; } f.calm = 0; O.pip(f, 1); return true; } },
    // 蹦起来砸：蛙一两下，扭蛋王踩着拍子三下
    hop: { in(f, a) { a.m = f.form > 1 || mad(f) ? 2 : 1; a.T = 0.95; a.r = 2.1; jump(f, a); }, up: hopUp }, beat: { in(f, a) { a.m = f.form > 2 ? 5 : mad(f) ? 4 : 3; a.T = 0.6; a.r = 1.7; a.beat = 1; jump(f, a); }, up: hopUp },
    flasks: { in(f, a) { a.n = 0; a.m = f.form > 2 ? 5 : mad(f) ? 4 : 3; snd('toss'); }, up(f, a) { const h = S().hero; while (a.t > 0.35 + a.n * 0.28 && a.n < a.m) { const b = a.n * 6.283 / a.m + rnd(-0.4, 0.4), g = ground(h.x + C(b) * rnd(1.2, 2.4), h.y + N(b) * rnd(1.2, 2.4)); if (g) prop(f, 'flask', g.x, g.y, { T: 0.7, fuse: 3.4 + a.n * 0.2 }); snd('toss'); f.sq = 0.16; a.n++; } return a.t > 0.8 + a.m * 0.28; } },
    tongue: { in(f, a) { a.w = 0.7; a.a = aimA(f); f.fa = a.a; a.len = 7; tl(f, a.a, a.len, 0.6, a.w); snd('squeak', { em: 'subtle' }); }, up(f, a) { if (a.t >= a.w && !a.done) { a.done = 1; snd('whoosh'); const h = S().hero; if (h.down <= 0 && inLine(h, f.x, f.y, a.a, a.len, 0.65)) { X().hurtHero(1, f); h.vx = -C(a.a) * 17; h.vy = -N(a.a) * 17; } for (let u = 1; u < a.len; u++) hitB(f.x + C(a.a) * u, f.y + N(a.a) * u, 0.8, 14); } return a.t > a.w + 0.55; } },
    // 暴龙：插电池、扫激光
    cells: { in(f, a) { a.n = 0; snd('charge'); }, up(f, a) { while (a.t > 0.3 + a.n * 0.25 && a.n < 2) { const b = aimA(f) + PI * a.n + rnd(0.7, 1.3); for (let i = 0; i < 8; i++) { const g = ground(f.x + C(b + i * 0.5) * 4, f.y + N(b + i * 0.5) * 4); if (g && !cellsOf(f).some((c) => Math.hypot(c.x1 - g.x, c.y1 - g.y) < 2.5)) { const m = X().hpK() * (1 + (S().n / 3 - 1) * 0.4), p = prop(f, 'cell', g.x, g.y, { T: 0.5 }); p.hp = p.max = (M.Q ? 44 : 78) * m; break; } } snd('place'); a.n++; } if (a.n >= 2) { f.shield = 1; f.need = Math.max(1, cellsOf(f).length); f.pip = 0; f.tell = cellsOf(f).length ? 1 : 0; } return a.t > 1.1; } },
    laser: { in(f, a) { a.w = 0.95; a.dir = Math.random() < 0.5 ? 1 : -1; a.sw = f.form > 1 ? 2.2 : 1.8; a.a0 = aimA(f) - a.dir * a.sw * 0.5; a.len = 9; a.T = 1.45; a.L = f.form > 2 ? [0, PI] : [0]; a.a = a.a0; f.fa = a.a0; for (const q of a.L) tl(f, a.a0 + q, a.len, 0.45, a.w); a.seen = new Set(); snd('charge'); }, up(f, a) {
      if (a.t < a.w) return false; if (!a.s) { a.s = 1; snd('laser'); } const u = Math.min(1, (a.t - a.w) / a.T), h = S().hero; a.a = a.a0 + a.dir * a.sw * u; f.fa = a.a; a.on = 1; for (const q of a.L) { const b = a.a + q; if (h.down <= 0 && inLine(h, f.x, f.y, b, a.len, 0.5)) X().hurtHero(1, f); for (let d = 1.2; d < a.len; d += 0.6) { const x = Math.floor(f.x + C(b) * d), y = Math.floor(f.y + N(b) * d), i = M.inb(x, y) ? M.idx(x, y) : -1; if (i >= 0 && !a.seen.has(i)) { a.seen.add(i); if (M.B[i] && M.solid(i)) X().hitB(i, 26); } } if (Math.random() < 0.6) { const d = rnd(1.5, a.len); Z.puff(f.x + C(b) * d, f.y + N(b) * d, '#ff9a6a', 1, 0.8); } } if (u >= 1) a.on = 0; return a.t > a.w + a.T + 0.3; } },
    // 扭蛋王：转圈撞人；转旋钮
    spin: { in(f, a) { a.w = 0.7; a.T = 2.1; tc(f, f.x, f.y, 1.9, a.w); snd('charge', { em: 'subtle' }); }, up(f, a, dt) { if (a.t < a.w) return false; const h = S().hero; if (a.t < a.w + a.T) { const b = aimA(f), v = 4.4; X().walk(f, h.x, h.y, v, dt); X().move(f, f.vx, f.vy, dt); a.r = (a.r || 0) + dt * 14; if (dist(h, f) < 1.75) X().hurtHero(1, f); if ((a.b = (a.b || 0) - dt) <= 0) { a.b = 0.3; hitB(f.x, f.y, 1.8, 24); snd('swing', { em: 'subtle' }); } return false; } f.rest = 0.9; return true; } },
    wind: { in(f, a) { const s = S(); a.T = 2.3; a.g = 0; a.need = (90 + 14 * (f.form - 1)) * (1 + (s.n / 3 - 1) * 0.18); f.pip = 0; f.calm = 0; snd('attn'); snd('charge'); Z.say(f.x, f.y - 2.8, L('趁现在使劲打！', 'Hit it now!'), '#ffe27a', 1); }, up(f, a) { if ((a.k2 = (a.k2 || 0) + 1) % 14 === 0) snd('tick', { em: 'subtle' }); if (a.t < a.T) return false; f.pip = 0; const m = 2 + Math.min(2, f.form) + (mad(f) ? 1 : 0); for (let i = 0; i < m; i++) { const b = i * 6.283 / m + rnd(-0.3, 0.3), g = ground(f.x + C(b) * rnd(2.2, 3.4), f.y + N(b) * rnd(2.2, 3.4)); if (g) prop(f, 'cap', g.x, g.y, { T: 0.6, fuse: 1.4 + i * 0.12 }); } snd('pop'); snd('coin'); f.sq = 0.2; return true; } },
  };
  function shot(f, a, v, k) { S().shots.push({ x: f.x, y: f.y - 0.4, vx: C(a) * v, vy: N(a) * v, foe: 1, t: 0, coin: k === 'coin' ? 1 : 0 }); }
  function jump(f, a) { const h = S().hero, g = ground(h.x + h.vx * 0.2, h.y + h.vy * 0.2) || { x: f.x, y: f.y }, d = Math.min(1, 6.5 / (dist(f, g) || 1)); a.t = 0; a.x0 = f.x; a.y0 = f.y; const q = ground(f.x + (g.x - f.x) * d, f.y + (g.y - f.y) * d) || { x: f.x, y: f.y }; a.x = q.x; a.y = q.y; f.fa = Math.atan2(a.y - f.y, a.x - f.x); tc(f, a.x, a.y, a.r, a.T); snd('charge', { em: 'subtle' }); }
  function hopUp(f, a) { const w = a.T * 0.36, k = cl((a.t - w) / (a.T - w), 0, 1); if (k > 0 && !a.s) { a.s = 1; snd('boing'); f.sq = 0.16; } f.x = a.x0 + (a.x - a.x0) * k; f.y = a.y0 + (a.y - a.y0) * k; f.alt = N(k * PI) * 2.4; if (k < 1) return false; f.alt = 0; f.sq = 0.2; thump(f, a.x, a.y, a.r, a.beat ? 1 : 2, 40); if (f.form > 2) O.hoop(a.x, a.y, { max: 5 }); a.s = 0; if (--a.m > 0) { jump(f, a); return false; } f.rest = 0.55; return true; }

  /* —— 每一帧 —— */
  O.run = function (f, dt, wet) {
    const s = S(), h = s.hero, D = B[f.b]; f.shield = f.b === 'tech' ? (cellsOf(f).length ? 1 : 0) : 0;
    if (f.st === 'open') { f.vx = f.vy = 0; f.alt = 0; if (f.t > f.od) { f.st = 'go'; f.cd = 0.8; f.t = 0; f.pip = 0; f.calm = s.t + 3; f.rage = 3; f.hunt = 0; f.mT = 4; f.stk = 0; f.cellT = 3; X().crush(f, 2.6, 60); X().ring(f.x, f.y, 3, '#ffb27a', 0.5); snd('rage'); s.shake = Math.max(s.shake, 7); Z.say(f.x, f.y - 2.8, L('它缓过来了！', 'It is back up!'), '#ffb27a', 1); } return; }
    f.rage = (f.rage || 0) - dt; f.mT = (f.mT || 0) - dt; f.cellT = (f.cellT == null ? 0.6 : f.cellT) - dt;
    if (!f.mad && mad(f)) { f.mad = 1; O.drop(f); f.rest = 0.9; f.roar = 0.9; f.cd = 0.3; snd('rage'); snd('roar', { em: 'subtle' }); s.shake = 12; O.hoop(f.x, f.y, { c: '#ff7a5a', max: 8 }); Z.say(f.x, f.y - 2.8, L('它发威了！', 'It is furious!'), '#ff8a6a', 1); }
    if (f.roar > 0) f.roar -= dt; if (f.rest > 0) { f.rest -= dt; f.vx = f.vy = 0; f.alt = Math.max(0, f.alt - dt * 8); return; }
    if (f.b === 'tech' && f.tell && !f.shield) { f.tell = 0; f.pip = f.need; f.calm = 0; O.open(f); return; }
    if (f.act) { const a = f.act; a.t += dt; if (A[a.k].up(f, a, dt)) { if (f.act === a) f.act = null; if (a.k === 'cells') f.tell = cellsOf(f).length ? 1 : 0; f.cd = Math.max(f.cd, (mad(f) ? 0.8 : 1.35) * (f.form > 1 ? 0.85 : 1)); } return; }
    const d = dist(h, f), dc = Math.hypot(f.x - M.CX, f.y - M.CY), fly = f.b === 'xian';
    // 往月亮走的时候，只打挡在前面的人
    const ah = () => { const Nv = f.nav; if (fly || f.hunt || !Nv) return true; return C(Math.atan2(Nv.ty - f.y, Nv.tx - f.x) - Math.atan2(h.y - f.y, h.x - f.x)) > 0.2; };
    if (f.b === 'tech' && f.cellT <= 0 && !f.shield && (M.Q || dc < 17)) { f.cellT = 9; begin(f, 'cells'); return; }
    if (f.cd <= 0 && h.down <= 0 && (d < 3.4 || (d < 8.5 && ah()))) { const l = D.atk.filter((q) => q[4] && f.form >= q[1] && d >= q[2] && d <= q[3] && !(q[0] === f.last && Math.random() < 0.8) && !(q[0] === 'flasks' && s.foes.some((e) => e.k === 'flask' && live(e)))); let w = 0; for (const q of l) w += q[4]; w *= Math.random(); const q = l.find((e) => (w -= e[4]) <= 0) || l[0]; if (q) { begin(f, q[0]); return; } f.cd = 0.5; }
    if (dc < 3.6) { f.vx *= 0.8; f.vy *= 0.8; if ((f.hitC = (f.hitC || 0) - dt) <= 0) { f.hitC = 1.8; X().coreHit(4 * Z.dfCore(), f); f.sq = 0.16; X().ring(M.CX, M.CY + 0.6, 1.6, '#ffb0c0'); } if (!fly) return; }
    f.fa = Math.abs(f.vx) + Math.abs(f.vy) > 0.3 ? Math.atan2(f.vy, f.vx) : aimA(f);
    if (fly) { f.alt += (1.15 - f.alt) * (1 - Math.pow(0.05, dt)); const near = M.Q || (h.down <= 0 && d < 9), t = near ? h : { x: M.CX, y: M.CY }, D2 = dist(t, f) || 1, a = Math.atan2(t.y - f.y, t.x - f.x), keep = near ? 4.4 : 3.2, sp = 3 * D.sp * (f.rage > 0 ? 1.4 : 1); let vx = C(a) * sp, vy = N(a) * sp; if (D2 < keep + 0.8) { const u = (D2 - keep) * 0.9; vx = C(a) * u - N(a) * sp * 0.85; vy = N(a) * u + C(a) * sp * 0.85; } const k = 1 - Math.pow(0.05, dt); f.vx += (vx - f.vx) * k; f.vy += (vy - f.vy) * k; f.x = cl(f.x + f.vx * dt, 2, M.MW - 2); f.y = cl(f.y + f.vy * dt, 2, M.MH - 2); return; }
    // 追一阵、走一阵：追着你最多 4 秒，追不上就掉头去月亮，6 秒后才会再追。两件事不会抢着来，也就不会原地发抖
    const sp = (wet ? 1.75 : 1.15) * D.sp * (f.lit ? 0.6 : 1) * (f.rage > 0 ? 1.6 : 1), Hn = f.hunt; if (Hn ? f.mT <= 0 || d > 7 || h.down > 0 : f.mT <= 0 && d < 5 && h.down <= 0 && X().open(f, h)) { f.hunt = Hn ? 0 : 1; f.mT = Hn ? 6 : 4; f.stk = 0; }
    let go = 1, V = null; if (f.hunt) { if (d > 2.2) X().walk(f, h.x, h.y, sp, dt); else { go = 0; f.vx *= 0.8; f.vy *= 0.8; } } else { V = X().nav(f, X().tileOf(f), dt); if (V) X().walk(f, V.tx, V.ty, sp, dt); else if (M.Q) X().walk(f, h.x, h.y, sp, dt); else X().walk(f, M.CX, M.CY, sp, dt); }
    // 想走却没走动：先跺一脚把周围全砸开，还不行就直接挪到下一格
    f.pgT = (f.pgT || 0) + dt; if (f.pgT > 0.4) { const mv = Math.hypot(f.x - (f.px == null ? -9 : f.px), f.y - (f.py || 0)); f.stk = go && mv < sp * 0.12 ? (f.stk || 0) + f.pgT : 0; f.pgT = 0; f.px = f.x; f.py = f.y; if (f.stk > 0.7) { X().crush(f, 2.4, 60); f.hunt = 0; f.mT = 4; X().ring(f.x, f.y, 2.2, '#fff', 0.35); Z.puff(f.x, f.y, '#e8d8c0', 12, 1.6); snd('stomp'); s.shake = Math.max(s.shake, 6); } }
    if (go) X().idleT(f, dt); if ((f.stk > 1.5 || f.fs > 0) && V) { f.fs = (f.fs || 0) - dt; X().hopTo(f, V.j, sp, dt); return; }
    if ((f.stomp = (f.stomp || 0) - dt) <= 0) { f.stomp = 0.5; if (X().crush(f, 1.4, 34)) s.shake = Math.max(s.shake, 4); } X().move(f, f.vx, f.vy, dt);
  };
  const begin = (O.begin = (f, k) => { f.act = { k, t: 0 }; f.last = k; f.vx = f.vy = 0; A[k].in(f, f.act); }); O.ATK = A;

  // 药瓶、电池、扭蛋
  O.prop = function (p, dt) {
    const s = S(), h = s.hero; p.t += dt; p.ph += dt; p.hit -= dt; p.sq = (p.sq || 0) - dt; p.vx = p.vy = p.kx = p.ky = 0; if (!live(p)) return; if (!p.bo || p.bo.st === 'ko' || p.bo.st === 'gone') { p.st = 'gone'; Z.puff(p.x, p.y, '#fff2d8', 6); return; }
    if (p.in < 1) { p.in = Math.min(1, p.in + dt / p.T); p.x = p.x0 + (p.x1 - p.x0) * p.in; p.y = p.y0 + (p.y1 - p.y0) * p.in; p.z = N(p.in * PI) * 2.2; if (p.in >= 1) { p.z = 0; p.sq = 0.2; Z.puff(p.x, p.y, '#e8e0d0', 4); snd('thud', { em: 'subtle' }); p.t = 0; if (p.k === 'flask') s.tele.push({ k: 'c', x: p.x, y: p.y, r: 1.6, t: 0, d: p.fuse, f: p, c: '#ff7ae0' }); } return; }
    if (p.fuse && p.t > p.fuse) { p.st = 'gone'; if (p.k === 'flask') { X().ring(p.x, p.y, 1.7, '#ff7ae0', 0.4); Z.puff(p.x, p.y, '#ff9ae8', 16, 1.8); snd('pop'); snd('boom', { em: 'subtle' }); if (h.down <= 0 && dist(h, p) < 1.6) X().hurtHero(1, p); hitB(p.x, p.y, 1.6, 20); } else { Z.puff(p.x, p.y, '#ffd0e8', 8); snd('pop'); const e = X().mkFoe(Math.random() < 0.72 ? 'jelly' : 'turt', p.x, p.y); e.mini = 1; e.hp = e.max = e.max * 0.5; e.r *= 0.7; e.z = 0.05; e.vz = 5; e.cd = 1; if (Z.KIN[e.k].fly) { e.fly = 1; e.alt = 0.4; } s.foes.push(e); } }
  };
  // 打坏了：药瓶飞回去，电池炸掉，扭蛋没来得及开
  O.koProp = function (p) {
    const s = S(), f = p.bo; p.st = 'gone'; s.tele = s.tele.filter((t) => t.f !== p); s.stop = Math.max(s.stop, 0.06);
    if (p.k === 'flask') { snd('whack', { em: 'strong' }); s.falls.push({ k: 'back', x: p.x, y: p.y, x0: p.x, y0: p.y, to: f, t: 0, d: 0.42, own: 1, v: 0 }); Z.say(p.x, p.y - 1.2, L('打回去！', 'Return!'), '#ffb0f0', 1); }
    if (p.k === 'cell') { X().ring(p.x, p.y, 2.2, '#8ff6ff', 0.45); Z.puff(p.x, p.y, '#8ff6ff', 16, 1.9); Z.wild.chips('glass', p.x, p.y, null, 8, 1.3); snd('boom', { em: 'subtle' }); snd('zap'); s.shake = Math.max(s.shake, 7); f.pip = Math.min(f.need, f.pip + 1); if (Math.random() < 0.6) Z.drop('crystal', p.x, p.y, 1); }
    if (p.k === 'cap') { Z.puff(p.x, p.y, '#ffd0e8', 8, 1.3); snd('crack'); if (Math.random() < 0.35) Z.drop(Math.random() < 0.3 ? 'fruit' : 'stone', p.x, p.y, 1); }
  };
  O.step = function (dt) {
    const s = S(), h = s.hero; if (s.trans && (s.trans.t += dt) > s.trans.d) s.trans = null;
    s.hoops = s.hoops.filter((q) => { const r0 = q.r; q.r += q.v * dt; if (!q.hit && h.down <= 0) { const d = Math.hypot(h.x - q.x, h.y - q.y); if (d >= r0 - 0.25 && d <= q.r + 0.25) { q.hit = 1; X().hurtHero(q.d, q); } } return q.r < q.max; });
    const l = s.falls; s.falls = []; for (const q of l) { q.t += dt; if (q.to) { const k = Math.min(1, q.t / q.d); q.x = q.x0 + (q.to.x - q.x0) * k; q.y = q.y0 + (q.to.y - q.y0) * k; } if (q.t < q.d) { s.falls.push(q); continue; } land(q); }
    O.formStep(dt);
  };
  const land = (q) => {
    const s = S(), h = s.hero; if (q.k === 'back') { const f = q.to; if (!live(f)) return; X().ring(f.x, f.y, 2, '#ff9ae8', 0.4); Z.puff(f.x, f.y, '#ff9ae8', 18, 2); snd('pop'); snd('thump'); Z.hurt(f, 60, { crit: 1, form: 1, c: '#ffb0f0' }); O.pip(f, 1); return; }
    if (q.fn) { q.fn(q); return; }
    if (q.own) { X().ring(q.x, q.y, q.r, q.c || '#8ff0ff', 0.35); Z.puff(q.x, q.y, q.c || '#bff4ff', 8, 1.5); snd('splash', { em: 'subtle' }); area(q.x, q.y, q.r, q.dmg || 10, { up: 3, stun: 0.25, c: q.c || '#8ff0ff', ice: q.ice, pet: q.pet }); if (q.ice) snd('freeze', { em: 'subtle' }); Z.wild.hit(q.x, q.y, q.r * 0.8, 1, null); return; }
    thump(q.f, q.x, q.y, q.r, q.dm, q.b, { bell: '#ffd76a', missile: '#ff9a4a', rock: '#ff9a4a' }[q.k]); if (q.k === 'bell') snd('bell', { em: 'subtle' });
  };

  /* —— 打赢了：它醒过来，把本事教给你，然后回自己的世界 —— */
  O.win = function (f) {
    if (S().ch) return Z.CH.won(f);
    const s = S(), h = s.hero, w = f.b, D = B[w], G = D.gift; f.st = 'gone'; snd('capture'); snd('lvup'); X().ring(f.x, f.y, 3, '#fff2b0', 0.6); Z.puff(f.x, f.y, D.c, 30, 1.8); s.fx.push({ k: 'fm', x: f.x, y: f.y, to: h, c: D.c, t: 0, d: 0.9 });
    s.forms[w] = (s.forms[w] || 0) + 1; s.form = w; s.trans = { w, t: -0.8, d: 1.7 }; h.inv = Math.max(h.inv, 3); h.max += 1; h.hp = h.max; h.cheer = 0.7; Z.G.bossDown(w); Z.G.gain(60); s.endT = -2.6; s.stop = 0; Z.PT.fromBoss(f);
    s.late.push({ t: 0.85, fn: () => { snd('fanfare'); snd('beam'); s.flash = 0.3; s.shake = 8; X().ring(h.x, h.y, 5, D.c, 0.7); X().ring(h.x, h.y, 3, '#ffffff', 0.5); area(h.x, h.y, 5, 30, { k: 12, up: 6, stun: 1 }); BI.TU.banner(L(G.n[0] + '形态', G.n[1] + ' form') + (s.forms[w] > 1 ? ' ' + s.forms[w] : ''), L(...G.d)); BI.TU.sync(); } });
    if (s.n === 3) { s.endT = -99; s.late.push({ t: 3.4, fn: () => { s.over = 'win'; Z.G.bump('win'); Z.snapNext(); s.fly = { x: M.CX, y: M.CY, t: 0, d: 4.4 }; Z.K.talk('我要回家啦！', 'I am going home!', '#8a5a10', 1.4); snd('fanfare'); setTimeout(() => BI.TU.end(true), 4300); } }); } else BI.TU.toast(L(O.name(f) + '醒过来了，教了你一招，回家去了', O.name(f) + ' woke up, taught you its trick and went home'), 5);
  };

  /* —— 形态：打赢谁，就会谁的本事。每种都留着，再赢一次更强 —— */
  const pw = (w) => (1 + 0.5 * ((S().forms[w] || 1) - 1)) * (1 + 0.16 * Math.max(0, S().n - 4)), has = (w) => S().forms[w] || 0, cd = (k, t) => { const c = S().fcd; if (c[k] > S().t) return false; c[k] = S().t + t; return true; };
  const near = (x, y, R, n) => S().foes.filter((e) => Z.H.bad(e) && Math.hypot(e.x - x, e.y - y) < R).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n);
  const CAST = (O.CAST = { // 主角和首领宝宝用的是同一套
    old(x, y, p, o) { S().fx.push({ k: 'bw', x, y, r: 2.9, c: '#ffc23c', t: 0, d: 0.45 }); X().ring(x, y, 3, '#ffe27a', 0.4); snd('gong', { em: 'subtle' }); area(x, y, 2.8, 12 * p, Object.assign({ k: 9, up: 4, stun: 0.4, c: '#ffd76a' }, o)); },
    xian(x, y, p, o) { near(x, y, 7, 3).forEach((e, i) => O.fall('drop', e.x, e.y, 0.35 + i * 0.1, 1.2, Object.assign({ own: 1, dmg: 13 * p }, o))); snd('bubble', { em: 'subtle' }); },
    magic(x, y, p, o) { const e = near(x, y, 7.5, 1)[0]; if (!e) return; O.fall('flask', e.x, e.y, 0.45, 1.9, Object.assign({ own: 1, dmg: 11 * p, ice: 1.5, c: '#bfe8ff' }, o)); snd('toss', { em: 'subtle' }); },
    alien(x, y, p, o) { X().ring(x, y, 3.2, '#a8ff8a', 0.4); snd('zap'); for (const e of near(x, y, 4, 5)) { X().bolt({ x, y }, e); Z.hurt(e, 13 * p, Object.assign({ stun: 0.6, form: 1, volt: 1, c: '#b8ff9a' }, o)); } },
    tech(x, y, p, o, a) { const e = near(x, y, 8, 1)[0]; if (a == null) { if (!e) return; a = Math.atan2(e.y - y, e.x - x); } S().fx.push({ k: 'ray', x, y, a, len: 8, t: 0, d: 0.28, c: '#5ad0ff', own: 1 }); snd('laser', { em: 'subtle' }); for (const q of S().foes) if (live(q) && inLine(q, x, y, a, 8, 0.55 + q.r)) Z.hurt(q, 15 * p, Object.assign({ kx: C(a) * 3, ky: N(a) * 3, form: 1, c: '#a8e8ff' }, o)); Z.wild.hit(x + C(a) * 4, y + N(a) * 4, 0.8, 1, null); },
    city(x, y, p) { const s = S(), h = s.hero, r = Math.random(); Z.puff(x, y, '#ff9ad0', 12, 1.6); snd('pop'); snd('coin'); if (r < 0.3) Z.drop('fruit', x, y, 1); else if (r < 0.5) Z.drop('stone', x, y, 3); else if (r < 0.68) Z.drop('crystal', x, y, 2); else if (r < 0.82) { Z.G.gain(2); Z.say(x, y - 1, L('星砂 +2', 'Star sand +2'), '#ffe27a', 1); } else if (r < 0.92) { s.en = Math.min(100, s.en + 25); Z.say(x, y - 1, L('大招 +25%', 'Power +25%'), '#ffb0f0', 1); } else { h.fast = Math.max(h.fast || 0, 4); Z.say(x, y - 1, L('跑得飞快！', 'Speed up!'), '#8ff6ff', 1); } area(x, y, 1.8, 9 * p, { up: 4, c: '#ffb0d8' }); },
  });
  O.onHit = function (f, o) { // 主角自己打中的才算
    const s = S(), h = s.hero; if (o.form || o.tw || o.pet || o.soft || o.arrow || f.k === 'flask') return; if (has('magic') && (h.f8 = (h.f8 || 0) + 1) >= 8) { h.f8 = 0; if (cd('magic', 1.2)) CAST.magic(f.x, f.y, pw('magic')); }
    if (!o.crit) return; if (has('old') && cd('old', 1.1)) { const x = f.x, y = f.y; s.late.push({ t: 0.05, fn: () => CAST.old(x, y, pw('old')) }); } if (has('tech') && cd('tech', 1.5)) { const a = Math.atan2(f.y - h.y, f.x - h.x); s.late.push({ t: 0.08, fn: () => CAST.tech(h.x, h.y, pw('tech'), null, a) }); }
  };
  O.dash = () => { const h = S().hero; if (has('xian') && cd('xian', 0.9)) CAST.xian(h.x, h.y, pw('xian')); };
  O.guard = (q) => { const s = S(), h = s.hero; if (!has('alien') || (s.fcd.alien || 0) > s.t || h.inv > 0 || h.down > 0 || h.dash > 0) return false; s.fcd.alien = s.t + 12 - Math.min(5, 2 * (has('alien') - 1)); h.inv = 0.8; s.stop = 0.05; Z.say(h.x, h.y - 1.8, L('护罩挡住了！', 'Shield blocked it!'), '#b8ff9a', 1); CAST.alien(h.x, h.y, pw('alien')); return true; };
  O.onKo = (f) => { if (has('city') && !f.still && Math.random() < 0.1 + 0.03 * (has('city') - 1)) { const { x, y } = f; S().late.push({ t: 0.35, fn: () => CAST.city(x, y, pw('city')) }); } };
  O.formStep = () => {};
})();
