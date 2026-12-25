/* 界潮 — 六个世界
   每一次涨潮，海都会接到另一个世界。每个世界给三样东西：
   一条当潮规则（玩法变了）、一件随身法宝（以后一直带着）、一个大招的「意」。
   大招 = 角色自己的招式 + 最近两个世界附带的效果，都由同一套规则拼出来。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const W = (Z.W = {}), snd = (n, o) => BI.A && BI.A.play(n, o);
  const LIST = (Z.WORLDS = [
    { id: 'old', n: ['古代', 'Ancient'], c: '#e0a050', rule: ['陶俑兵举着盾从石门里排队走来，重击能打碎盾，石狮一吼盾就飞', 'Clay guards march from stone gates. Heavy hits and lion roars break their shields'], orb: ['连珠弩', 'Repeater', '自动射出三支箭', 'Fires three arrows on its own'], yd: ['打中的变成石头', 'turning foes to stone'] },
    { id: 'xian', n: ['仙侠', 'Immortals'], c: '#7ad8c8', rule: ['纸鹤和灯笼怪从天上飞来；冲刺不用等，踏水如平地，大招攒得快一倍', 'Paper cranes and lanterns fly in. No dash cooldown, walk on water, power charges twice as fast'], orb: ['护身飞剑', 'Flying sword', '绕着你转，自己去刺', 'Circles you and strikes on its own'], yd: ['打中的再挨一剑', 'striking each foe twice'] },
    { id: 'magic', n: ['现代魔法', 'Modern magic'], c: '#c88aff', rule: ['蘑菇圈里冒出怪物，冒头时打三倍伤害；每过一会儿，寒潮把它们全部冻住', 'Foes sprout from mushroom rings. Hit them early for triple damage. Cold snaps freeze them all'], orb: ['魔法手机', 'Magic phone', '第三刀留下会爆的法阵', 'Third slash leaves an exploding rune'], yd: ['打中的冻住', 'freezing foes'] },
    { id: 'alien', n: ['外星人', 'Aliens'], c: '#9af07a', rule: ['飞碟空投黏液球和三脚机，黏液球会一分为二；低重力，一刀打飞老远', 'Saucers drop slimes that split and tripods that shoot. Low gravity sends foes flying'], orb: ['小飞碟', 'Mini saucer', '时不时抓起一只摔下去', 'Lifts a foe and drops it'], yd: ['打中的飘上天再摔', 'floating foes, then dropping them'] },
    { id: 'tech', n: ['科技', 'High tech'], c: '#5ad0ff', rule: ['传送门送来机器人，打坏门就停；它们的护盾一电就破', 'Portals pour out robots until you break them. Any shock pops their shields'], orb: ['巡逻无人机', 'Patrol drone', '自动放激光，水里会导电', 'Fires lasers that spread through water'], xing: ['轨道激光', 'Orbital laser'], xd: ['激光来回扫两遍，再从天上劈下一道', 'A laser sweeps twice, then strikes from orbit'], yd: ['打中的带电，水里会传开', 'with a charge that spreads in water'] },
    { id: 'city', n: ['现代', 'Modern city'], c: '#ff7ab8', rule: ['路锥怪从井盖下面蹦出来，站上去能堵住；跟着脚下的节拍砍，伤害翻倍', 'Coneheads pop out of manholes. Stand on one to block it. Slash on the beat for double damage'], orb: ['随身音箱', 'Boombox', '冲刺会炸开一圈音浪', 'Dashing bursts into a ring of sound'], yd: ['打中的弹飞', 'flinging foes away'] },
  ]);
  const by = (Z.WB = {}); LIST.forEach((w) => (by[w.id] = w)); W.BEAT = 0.6;
  const S = () => Z.S, X = () => Z._, has = (id) => S().pow[id] || 0, is = (id) => S().world === id;
  W.has = has; W.is = is;
  // 意：最新两个世界；形：每个角色一招
  const SHAPE = { wick: { c: by.tech.c, n: by.tech.xing, d: by.tech.xd },
    cat: { c: '#a9b4cc', n: ['灰猫飞扑', 'Big grey pounce'], d: ['一只巨大的灰猫从身后扑出来，一路撞开，落地一声大喵', 'A giant grey cat leaps out from behind you, ploughs through, and lands with a mighty meow'] },
    bob: { c: '#ff8ac8', n: ['超级大泡泡', 'Mega bubble'], d: ['吹一个大得离谱的泡泡，把一群全吸进去，一起炸', 'Blow a ridiculous bubble that swallows the crowd, then bursts'] },
    kaia: { c: '#ff8fb0', n: ['毛球滚滚', 'Rolling pom-pom'], d: ['比房子还大的毛球碾过去，最后炸成一地小毛球', 'A pom-pom the size of a house rolls through, then bursts into little ones'] } };
  W.SND = { wick: 'laser', cat: 'roar', bob: 'blow', kaia: 'whoosh' }; W.shape = (id) => SHAPE[id] || SHAPE.wick;
  W.fuse = () => { const o = S().order, a = o[o.length - 1], b = o.length > 1 ? o[o.length - 2] : a; return { xing: S().hero.who, yi: a === b ? [a] : [b, a] }; };
  W.name = () => L(...W.shape(S().hero.who).n);
  W.desc = (f) => L(W.shape(f.xing).d[0] + '，' + by[f.yi[0]].yd[0], W.shape(f.xing).d[1] + ', ' + by[f.yi[0]].yd[1]);
  W.after = (id) => { const o = S().order; return { xing: S().hero.who, yi: [o[o.length - 1] === id && o.length > 1 ? o[o.length - 2] : o[o.length - 1], id] }; };
  W.RIFT = { d: 3.4, w: 0.9, R: 62 }; // 光圈扫完全岛要多久、先裂多久、扫多远
  W.enter = function (id) { const s = S(); Z.eachB((i, x, y, b) => { if (!b.wd) b.wd = s.world; }); s.rift = { a: s.world, b: id, t: 0, r: 0 }; s.world = id; s.pow[id] = (s.pow[id] || 0) + 1; s.order = s.order.filter((q) => q !== id); s.order.push(id); s.cold = 9; Z.T.skin(id); if (BI.TU.bar) BI.TU.bar(); };
  W.offer = () => { const s = S(), fresh = LIST.filter((w) => !s.pow[w.id]), pool = fresh.length >= 3 ? fresh : [...fresh, ...LIST.filter((w) => s.pow[w.id] && w.id !== s.world)], out = []; const p = pool.slice(0, fresh.length >= 3 ? pool.length : undefined); while (out.length < 3 && p.length) out.push(p.splice(fresh.length >= 3 ? (Math.random() * p.length) | 0 : out.length < fresh.length ? 0 : (Math.random() * p.length) | 0, 1)[0]); Z.SG.offer(out.map((w) => w.id)); return out; };

  /* —— 状态：冻住、石化、浮空 —— */
  W.freeze = (f, t) => { if (f.boss || !X().live(f)) return; f.ice = Math.max(f.ice || 0, t); f.stun = Math.max(f.stun, t); f.wind = 0; };
  W.stone = (f, t) => { if (f.boss || !X().live(f)) return; f.rock = Math.max(f.rock || 0, t); f.stun = Math.max(f.stun, t); f.wind = 0; };
  W.lift = (f, d) => { if (f.boss || f.up > 0 || !X().live(f)) return; f.up = 0.9; f.upD = d; f.stun = Math.max(f.stun, 1.1); f.wind = 0; };
  W.tickFoe = (f, dt) => { if (f.ice > 0) { f.ice -= dt; if (f.ice <= 0) Z.puff(f.x, f.y, '#d8f6ff', 7); } if (f.rock > 0) f.rock -= dt; if (f.bub > 0) { if (!X().live(f)) f.bub = 0; else if (f.bub - dt <= 0) Z.G.pop(f, 0.7); else { f.bub -= dt; f.hov = 0.2; f.stun = Math.max(f.stun, 0.12); } } if (f.up > 0) { f.up -= dt; if (f.up <= 0) { X().ring(f.x, f.y, 1, '#d8ffc0', 0.3); snd('thud'); Z.puff(f.x, f.y, '#e8f0d0', 6); Z.hurt(f, f.upD || 14, { stun: 0.3, c: '#c8ff9a' }); } } };
  // 意：打中一只之后还会发生什么
  const YI = {
    old: (f) => W.stone(f, 2),
    xian: (f) => S().late.push({ t: 0.32, fn: () => { if (X().live(f)) { S().fx.push({ k: 'sw', x: f.x, y: f.y, a: rnd(-0.5, 0.5), t: 0, d: 0.3 }); Z.hurt(f, 13, { crit: 1, c: '#a8fff0' }); } } }),
    magic: (f) => { W.freeze(f, 1.8); for (const e of S().foes) if (e !== f && dist(e, f) < 1.7 && M.wetTile(X().tileOf(e))) W.freeze(e, 1.4); },
    alien: (f) => W.lift(f, 15),
    tech: (f, u) => { const i = X().tileOf(f); if (M.wetTile(i)) { if ((u.zap = (u.zap || 0) + 1) <= 4) Z.shock(Z.water([i], 3, f.x, f.y), 9, 0.5); } else { const e = S().foes.find((q) => q !== f && X().live(q) && dist(q, f) < 3.5); if (e) { X().bolt(f, e); Z.hurt(e, 9, { c: '#8ff6ff', stun: 0.3 }); } } },
    city: (f, u, s) => { const a = Math.atan2(f.y - s.y, f.x - s.x), k = f.boss ? 0 : 9; f.kx += Math.cos(a) * k; f.ky += Math.sin(a) * k; },
  };
  const strike = (u, s) => { // s: 圆 {x,y,r} 或 线 {x,y,a,len,w}
    for (const f of S().foes) { if (!X().live(f)) continue; let hit; if (s.len) { const dx = f.x - s.x, dy = f.y - s.y, c = Math.cos(s.a), q = Math.sin(s.a), al = dx * c + dy * q, ac = Math.abs(-dx * q + dy * c); hit = al > -0.3 && al < s.len && ac < s.w + f.r; } else hit = dist(f, s) < s.r + f.r * 0.6; if (!hit) continue;
      Z.hurt(f, s.d * u.k * (S().hero.pwr || 1), { crit: s.d > 32, soft: s.d < 32, stun: 0.25 }); if (!u.seen.has(f)) { u.seen.add(f); for (const y of u.yi) YI[y](f, u, s); } }
    const p = s.d > 32 ? 4 : s.d > 13 ? 2 : 1; if (s.len) for (let q = 1; q < s.len; q += 1.6) Z.wild.hit(s.x + Math.cos(s.a) * q, s.y + Math.sin(s.a) * q, 0.8, p, s.a); else Z.wild.hit(s.x, s.y, s.r, p, null); // 大招把周围的东西一起掀翻
  };
  // 形：伤害落在哪里、什么时候落
  const crowd = (h, R) => { let b = null, bn = 0; for (const f of S().foes) if (X().live(f) && dist(f, h) < R) { const n = S().foes.filter((e) => X().live(e) && dist(e, f) < 3).length + (f.boss ? 6 : f.elite ? 2 : 0); if (n > bn) { bn = n; b = f; } } return b; };
  const XING = {
    // 粉长猫：猛虎下山。大老虎从身后扑出来，一路撞过去，落在最挤的地方吼一声
    cat: (u, h) => { const b = crowd(h, 13); if (b) { h.ang = Math.atan2(b.y - h.y, b.x - h.x); X().face(h); } const c = Math.cos(h.ang), s = Math.sin(h.ang), D = b ? Math.max(4.5, dist(b, h) + 0.6) : 8.5, x0 = h.x - c * 4, y0 = h.y - s * 4, x1 = h.x + c * D, y1 = h.y + s * D; S().fx.push({ k: 'tg', x: x1, y: y1, x0, y0, a: h.ang, t: 0, d: 2.1 }); for (let i = 0; i < 9; i++) { const k = 0.28 + i * 0.075; u.ev.push({ t: 0.3 + i * 0.075, x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, r: 2.2, d: 12, fx: i % 3 === 1 ? 'paw' : 0 }); } u.ev.push({ t: 1.08, x: x1, y: y1, r: 4.4, d: 48, fx: 'roar' }); u.ev.push({ t: 1.42, x: x1, y: y1, r: 5.2, d: 16, fx: 'roar2' }); },
    // Niko：超级大泡泡。越吹越大，把一群都吸进去，一起炸
    bob: (u, h) => { const b = crowd(h, 11), x = b ? b.x : h.x + Math.cos(h.ang) * 3.5, y = b ? b.y : h.y + Math.sin(h.ang) * 3.5; S().fx.push({ k: 'bb', x, y, x0: h.x, y0: h.y, r: 3.6, t: 0, d: 1.95 }); u.pull = { x, y, t: 1.5, r: 7.4 }; for (let i = 0; i < 5; i++) u.ev.push({ t: 0.35 + i * 0.22, x, y, r: 3, d: 8, fx: 'blub' }); u.ev.push({ t: 1.58, x, y, r: 5, d: 60, fx: 'pop' }); },
    // Kaia：毛球滚滚。大毛球碾过去，最后炸成一圈小毛球
    kaia: (u, h) => { const b = crowd(h, 13); if (b) { h.ang = Math.atan2(b.y - h.y, b.x - h.x); X().face(h); } const c = Math.cos(h.ang), s = Math.sin(h.ang), D = b ? Math.max(8.5, dist(b, h) + 3) : 11, x0 = h.x + c * 2.3, y0 = h.y + s * 2.3, x1 = h.x + c * D, y1 = h.y + s * D; S().fx.push({ k: 'fb', x: x1, y: y1, x0, y0, a: h.ang, t: 0, d: 2.1 }); for (let i = 0; i < 13; i++) { const k = i / 12; u.ev.push({ t: 0.34 + i * 0.085, x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, r: 2.4, d: 11, fx: i % 4 === 0 ? 'step' : 0 }); } u.ev.push({ t: 1.5, x: x1, y: y1, r: 3.8, d: 38, fx: 'puff' }); for (let i = 0; i < 7; i++) { const a = i * 0.898, r = 3.6; u.ev.push({ t: 1.76 + i * 0.03, x: x1 + Math.cos(a) * r, y: y1 + Math.sin(a) * r, r: 1.5, d: 14, fx: 'mini' }); } },
    // 科技：轨道激光。来回扫两遍，最后一道从天上直接打下来
    wick: (u, h) => { const a0 = h.ang - 1.05; S().fx.push({ k: 'lz', h, a: a0, len: 13, t: 0, d: 1.35 }); for (let i = 0; i < 18; i++) { const q = i < 9 ? i / 8 : (17 - i) / 8; u.ev.push({ t: 0.12 + i * 0.065, x: h.x, y: h.y, a: a0 + q * 2.1, len: 13, w: 0.75, d: 11 }); } const b = crowd(h, 13); u.ev.push({ t: 1.5, f: b, x: b ? 0 : h.x + Math.cos(h.ang) * 4, y: b ? 0 : h.y + Math.sin(h.ang) * 4, r: 2.6, d: 36, fx: 'orb' }); },
  };
  Object.assign(W, { XING, SHAPE, crowd });
  W.charge = (n) => { const s = S(); if (s.ult) return; const o = s.en; s.en = Math.min(100, s.en + n * (1 + 0.3 * Z.K.p('ult') + Z.TR.v('cellb')) * (is('xian') ? 2 : 1)); if (o < 100 && s.en >= 100) { snd('ready'); X().ring(s.hero.x, s.hero.y, 2.2, '#ffd04a', 0.55); X().ring(s.hero.x, s.hero.y, 1.3, '#ffffff', 0.4); Z.puff(s.hero.x, s.hero.y - 0.3, '#ffe27a', 16, 1.8); X().buzz(25); s.rdT = 0; Z.say(s.hero.x, s.hero.y - 1.5, L('大招好了！', 'Power ready!'), '#ffd84a', 1); if (!s.told) { s.told = 1; BI.TU.toast(BI.TU.touch ? L('大招好了：点右边变金色的圆按钮', 'Power ready: tap the button that turned gold') : L('大招好了：按 Q', 'Power ready: press Q'), 5); } } };
  W.cast = function () { const s = S(), h = s.hero; if (s.en < 100 || s.over || h.down > 0 || s.ult || s.title || s.pick || s.paused) return false; const f = W.fuse(), u = { t: 0, ev: [], seen: new Set(), yi: f.yi, xing: f.xing }; s.en = 0; s.ult = u; u.k = Z.G.lv(h.who) >= 10 ? 1.4 : 1; s.stat.ult = (s.stat.ult || 0) + 1; h.inv = Math.max(h.inv, 1.2); h.cheer = 0; h.wd = null; h.act = { k: 'ult', t: 0, d: 0.9, v: 0 }; s.stop = 0.12; s.slow = 0.35; s.shake = 7; s.flash = 0.16; s.cut = { t: 0, n: W.name(), who: h.who, c: W.shape(f.xing).c }; XING[f.xing](u, h); u.ev.sort((a, b) => a.t - b.t); snd('charge'); snd(W.SND[f.xing], { em: 'strong' }); X().buzz(30); return true; };

  // 裂变：先裂开（月亮抖一下），再一圈光扫出去。扫到谁谁变身
  W.sweep = function (q, dt) {
    const s = S(), R = W.RIFT, t0 = q.t; q.t += dt; if (t0 === 0) { snd('charge', { em: 'strong' }); X().buzz(30); } if (q.t < R.w) { s.shake = Math.max(s.shake, 2 + q.t * 4); return; }
    if (t0 < R.w) { snd('gong'); snd('boom'); snd('beam'); s.shake = 10; s.flash = 0.22; X().ring(M.CX, M.CY, 5, by[q.b].c, 0.6); X().ring(M.CX, M.CY, 3, '#ffffff', 0.4); X().buzz(60); }
    const u = Math.min(1, (q.t - R.w) / R.d); q.r = R.R * Math.pow(u, 1.45); Z.eachB((i, x, y, b) => { if ((b.wd || q.a) !== q.b && Math.hypot(x + 0.5 - M.CX, y + 0.5 - M.CY) < q.r - 0.5) W.turn(b, x, y, q.b); });
    if (u >= 1) s.rift = null;
  };
  W.turn = (b, x, y, w) => { const s = S(); b.wd = w; if (b.v !== 'pylon' && b.v !== 'statue') { if (b.v === 'dyke') b.born = s.t; return; } b.born = s.t; b.t = rnd(0.2, 0.8); X().ring(x + 0.5, y + 0.5, 1.5, by[w].c, 0.45); Z.puff(x + 0.5, y - 0.2, by[w].c, 14, 1.6); snd('star', { em: 'subtle' }); };

  W.step = function (dt) {
    { const s = S(); if (s.en >= 100 && s.phase === 'high' && !s.ult && s.hero.down <= 0) { s.rdT = (s.rdT || 0) + dt; if (s.rdT > 9 && s.foes.filter((f) => f.st !== 'ko' && f.st !== 'gone' && Math.hypot(f.x - s.hero.x, f.y - s.hero.y) < 9).length > 3) { s.rdT = -15; Z.say(s.hero.x, s.hero.y - 1.5, BI.TU.touch ? L('放大招！', 'Use your power!') : L('按 Q 放大招！', 'Press Q for your power!'), '#ffd84a', 1); } } }
    const s = S(), h = s.hero, { live, ring, bolt } = X(); s.wt = (s.wt || 0) + dt; if (s.rift) W.sweep(s.rift, dt); if (s.cut && (s.cut.t += dt) > 1.1) s.cut = null;
    { const l = s.late; s.late = []; for (const q of l) { q.t -= dt; if (q.t <= 0) q.fn(); else s.late.push(q); } } // 里面的事又约了新的事，也不会丢
    const u = s.ult; if (u) { u.t += dt; if (u.pull && u.t < u.pull.t) for (const f of s.foes) if (live(f) && !f.boss && !f.still && dist(f, u.pull) < u.pull.r) { const k = 1 - Math.pow(0.05, dt); f.x += (u.pull.x - f.x) * k * 0.8; f.y += (u.pull.y - f.y) * k * 0.8; f.stun = Math.max(f.stun, 0.3); f.hov = 0.2; }
      while (u.ev.length && u.ev[0].t <= u.t) { const e = u.ev.shift(); if (e.f) { if (!live(e.f)) { const n = s.foes.filter((q) => live(q) && dist(q, h) < 13); if (n.length) e.f = n[(Math.random() * n.length) | 0]; } e.x = e.f.x; e.y = e.f.y; } if (e.h) { e.x = e.h.x; e.y = e.h.y; } if (e.fx === 'paw') { s.fx.push({ k: 'tp', x: e.x, y: e.y, r: 1.5, a: h.ang, t: 0, d: 0.5 }); snd('stomp', { em: 'subtle' }); s.shake = Math.max(s.shake, 4); } if (e.fx === 'roar') { s.fx.push({ k: 'tp', x: e.x, y: e.y, r: 3.2, a: h.ang, t: 0, d: 0.9 }); ring(e.x, e.y, 5, '#dfe6f4', 0.55); snd('meow', { em: 'strong', pitch: 0.42 }); ring(e.x, e.y, 3, '#ffffff', 0.35); Z.puff(e.x, e.y, '#ffd8a8', 28, 2.2); s.shake = 12; s.stop = 0.11; s.flash = 0.18; snd('stomp'); snd('boom'); } if (e.fx === 'roar2') { s.fx.push({ k: 'bw', x: e.x, y: e.y, r: 5.6, t: 0, d: 0.5 }); s.shake = Math.max(s.shake, 9); snd('roar', { em: 'strong' }); } if (e.fx === 'blub') { ring(e.x, e.y, 3.4, '#ffb0e0', 0.3); snd('bubble'); } if (e.fx === 'pop') { s.fx.push({ k: 'pp', x: e.x, y: e.y, r: 5.4, big: 1, t: 0, d: 0.7 }); ring(e.x, e.y, 5, '#ffd0ee', 0.5); ring(e.x, e.y, 3, '#ffffff', 0.35); Z.puff(e.x, e.y, '#ffc0e4', 34, 2.4); s.shake = 12; s.stop = 0.12; s.flash = 0.2; snd('pop', { em: 'strong' }); snd('boom'); } if (e.fx === 'puff') { s.fx.push({ k: 'fl', x: e.x, y: e.y, r: 4.6, big: 1, t: 0, d: 0.7 }); ring(e.x, e.y, 4.2, '#ffd0de', 0.5); Z.puff(e.x, e.y, '#ffc8d8', 34, 2.4); s.shake = 11; s.stop = 0.1; s.flash = 0.16; snd('boom'); snd('fluff', { em: 'strong' }); } if (e.fx === 'mini') { s.fx.push({ k: 'fl', x: e.x, y: e.y, r: 1.7, t: 0, d: 0.42 }); snd('fluff'); s.shake = Math.max(s.shake, 3); } if (e.fx === 'orb') { s.fx.push({ k: 'ol', x: e.x, y: e.y, t: 0, d: 0.7 }); ring(e.x, e.y, 3.2, '#a8ecff', 0.5); Z.puff(e.x, e.y, '#bff4ff', 24, 2); s.shake = 11; s.stop = 0.1; s.flash = 0.2; snd('boom'); snd('beam'); }
        if (e.fx === 'step') { snd('stomp', { em: 'subtle' }); s.shake = Math.max(s.shake, 2.5); } if (e.run) e.run(u, e, s, h); if (e.r || e.len) strike(u, e); }
      if (!u.ev.length && (!u.pull || u.t > u.pull.t)) s.ult = null; }
    const fight = s.foes.some((f) => live(f)); const near = (o, R) => { let b = null, bd = R; for (const f of s.foes) if (live(f)) { const d = dist(f, o); if (d < bd) { bd = d; b = f; } } return b; };
    const cd = (k, t) => { s.pcd[k] = (s.pcd[k] == null ? 1 : s.pcd[k]) - dt; if (s.pcd[k] > 0) return false; s.pcd[k] = t; return true; }, lv = (k) => 1 + (has(k) - 1) * 0.5;
    if (fight && h.down <= 0) {
      if (has('old') && near(h, 7) && cd('old', 2.8)) { const f = near(h, 7), a = Math.atan2(f.y - h.y, f.x - h.x); for (const j of [-0.2, 0, 0.2]) s.shots.push({ x: h.x, y: h.y - 0.7, vx: Math.cos(a + j) * 11, vy: Math.sin(a + j) * 11, arrow: 1, t: 0, a: a + j, d: 9 * lv('old') }); snd('twang'); }
      if (has('xian') && near(h, 4.5) && cd('xian', 1.5)) { const f = near(h, 4.5); s.fx.push({ k: 'fs', x: h.x, y: h.y - 0.8, x2: f.x, y2: f.y - 0.3, t: 0, d: 0.24 }); s.late.push({ t: 0.09, fn: () => { Z.hurt(f, 11 * lv('xian'), { c: '#a8fff0' }); snd('slash', { em: 'subtle' }); } }); }
      if (has('alien') && near(h, 6) && cd('alien', 4.2)) { const f = near(h, 6); if (!f.boss) { s.fx.push({ k: 'ab', x: f.x, y: f.y, r: 1, small: 1, t: 0, d: 0.95 }); W.lift(f, 20 * lv('alien')); snd('warp', { em: 'subtle' }); } }
      if (has('tech') && near(h, 6.5) && cd('tech', 2.1)) { const f = near(h, 6.5), i = X().tileOf(f); bolt({ x: h.x + 0.7, y: h.y - 0.9 }, f); snd('pew', { em: 'subtle' }); if (M.wetTile(i)) Z.shock(Z.water([i], 2.2, f.x, f.y), 8 * lv('tech'), 0.3); else Z.hurt(f, 9 * lv('tech'), { c: '#8ff6ff', volt: 1 }); }
    }
    // 当潮规则里需要自己跳的
    if (is('magic') && s.phase === 'high') { s.cold -= dt; if (s.cold < 0) { s.cold = 10; s.coldFx = 1; snd('freeze'); let n = 0; for (const f of s.foes) if (Z.H.bad(f)) { W.freeze(f, 1.6); n++; } Z.BO.chill(); if (n) Z.say(h.x, h.y - 2, L('寒潮！', 'Cold snap!'), '#d8f0ff', 1); } }
    s.coldFx = Math.max(0, (s.coldFx || 0) - dt * 0.8);
    if (is('city')) { const b = Math.floor(s.wt / W.BEAT); if (b !== s.bt) { s.bt = b; if (s.phase !== 'low') snd('tick', { em: 'subtle' }); } }
  };
  W.onBeat = () => { const p = (S().wt || 0) % W.BEAT; return p < 0.13 || p > W.BEAT - 0.15; };
  // 现代都市：踩着拍子出手，伤害翻倍（身边得有怪）
  W.beatK = () => { const s = S(), h = s.hero; if (!is('city') || !W.onBeat() || !s.foes.some((f) => X().live(f) && dist(f, h) < 9)) return 1; s.beatN = (s.beatN || 0) + 1; ringBeat(h); return 2; };
  W.rune = function () { // 重招落地：脚前留一个法阵，半秒后炸
    const s = S(), h = s.hero; if (has('magic')) { const x = h.x + Math.cos(h.ang) * 1.3, y = h.y + Math.sin(h.ang) * 1.1, d = 13 * (1 + (has('magic') - 1) * 0.5); s.fx.push({ k: 'mc', x, y, r: 1.5, t: 0, d: 0.7 }); s.late.push({ t: 0.5, fn: () => { X().ring(x, y, 1.7, '#e8c8ff', 0.3); snd('cast', { em: 'subtle' }); for (const f of s.foes) if (X().live(f) && dist(f, { x, y }) < 1.6 + f.r * 0.5) { Z.hurt(f, d, { c: '#e0b8ff' }); W.freeze(f, 0.9); } } }); } };
  const ringBeat = (h) => { X().ring(h.x, h.y, 1.8, '#ff9ad0', 0.3); Z.say(h.x, h.y - 1.8, L('合拍！', 'On beat!'), '#ff9ad0', 1); snd('thump'); };
  W.dash = function () { const s = S(), h = s.hero; if (!has('city')) return; const d = 10 * (1 + (has('city') - 1) * 0.5); s.late.push({ t: 0.16, fn: () => { let n = 0; for (const f of s.foes) if (X().live(f) && dist(f, h) < 2) { const a = Math.atan2(f.y - h.y, f.x - h.x); Z.hurt(f, d, { kx: Math.cos(a) * 6, ky: Math.sin(a) * 6, stun: 0.3 }); n++; } if (n || s.phase !== 'low') { s.fx.push({ k: 'bw', x: h.x, y: h.y, r: 2.1, t: 0, d: 0.32 }); if (n) snd('thump'); } } }); };
})();
