/* 潮汐灯塔 — 六个世界
   每一次涨潮，海都会接到另一个世界。每个世界给三样东西：
   一条当潮规则（玩法变了）、一件随身法宝（以后一直带着）、一个大招的「形」和「意」。
   大招 = 最新世界的形 × 手上两个世界的意，六六三十六种，都由同一套规则拼出来。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const W = (Z.W = {}), snd = (n, o) => BI.A && BI.A.play(n, o);
  const LIST = (Z.WORLDS = [
    { id: 'old', n: ['古代', 'Ancient'], c: '#e0a050', rule: ['鼓声里石像射得快一倍，敌人排成队来', 'War drums: Sentinels fire twice as fast, foes march in ranks'], orb: ['连珠弩', 'Repeater', '自动射出三支箭', 'Fires three arrows on its own'], yi: ['镇魂', 'Stone'], xing: ['兵马阵', 'Legion'], xd: ['一队兵俑踩过去', 'A row of clay soldiers charges ahead'], yd: ['打中的变成石头', 'turning foes to stone'] },
    { id: 'xian', n: ['仙侠', 'Immortals'], c: '#7ad8c8', rule: ['灵气充盈：冲刺不用等，踏水如平地，大招攒得快一倍', 'Spirit wind: no dash cooldown, walk on water, power charges twice as fast'], orb: ['护身飞剑', 'Flying sword', '绕着你转，自己去刺', 'Circles you and strikes on its own'], yi: ['御剑', 'Blade'], xing: ['万剑', 'Sword rain'], xd: ['十六把剑从天上落下', 'Sixteen swords fall from the sky'], yd: ['打中的再挨一剑', 'striking each foe twice'] },
    { id: 'magic', n: ['现代魔法', 'Modern magic'], c: '#c88aff', rule: ['寒潮：每过一会儿，水里的敌人全部冻住', 'Cold snap: every so often, all foes in water freeze'], orb: ['手机符文', 'Rune phone', '第三刀留下会爆的法阵', 'Third slash leaves an exploding rune'], yi: ['霜语', 'Frost'], xing: ['大法阵', 'Grand circle'], xd: ['脚下大阵连炸三次', 'A circle bursts three times'], yd: ['打中的冻住', 'freezing foes'] },
    { id: 'alien', n: ['外星人', 'Aliens'], c: '#9af07a', rule: ['低重力：一刀打飞老远；飞碟会把敌人空投到岸上', 'Low gravity: slashes send foes flying, but saucers drop some ashore'], orb: ['小飞碟', 'Mini saucer', '时不时抓起一只摔下去', 'Lifts a foe and drops it'], yi: ['失重', 'Zero-G'], xing: ['牵引光束', 'Tractor beam'], xd: ['飞碟把一群敌人吸成一团再摔下', 'A saucer gathers foes and drops them'], yd: ['打中的飘上天再摔', 'floating foes, then dropping them'] },
    { id: 'tech', n: ['科技', 'High tech'], c: '#5ad0ff', rule: ['超频：电桩快一倍；敌人带一层护盾，电一下就破', 'Overclock: Zap posts twice as fast. Foes carry a shield that shock breaks'], orb: ['巡逻无人机', 'Patrol drone', '自动放激光，水里会导电', 'Fires lasers that spread through water'], yi: ['雷光', 'Volt'], xing: ['轨道激光', 'Orbital laser'], xd: ['一道激光从左扫到右', 'A laser sweeps across'], yd: ['打中的带电，水里会传开', 'with a charge that spreads in water'] },
    { id: 'city', n: ['现代', 'Modern city'], c: '#ff7ab8', rule: ['跟着脚下的节拍砍，伤害翻倍', 'Slash on the beat at your feet for double damage'], orb: ['随身音箱', 'Boombox', '冲刺会炸开一圈音浪', 'Dashing bursts into a ring of sound'], yi: ['重低音', 'Bass'], xing: ['音浪', 'Shockwave'], xd: ['四圈音浪往外推', 'Four rings of sound push outward'], yd: ['打中的弹飞', 'flinging foes away'] },
  ]);
  const by = (Z.WB = {}); LIST.forEach((w) => (by[w.id] = w)); W.BEAT = 0.6;
  const S = () => Z.S, X = () => Z._, has = (id) => S().pow[id] || 0, is = (id) => S().world === id;
  W.has = has; W.is = is;
  // 意：最新两个世界；形：最新世界
  W.fuse = () => { const o = S().order, a = o[o.length - 1], b = o.length > 1 ? o[o.length - 2] : a; return { xing: a, yi: a === b ? [a] : [b, a] }; };
  W.name = (o) => { const f = o || W.fuse(); return L(by[f.yi[0]].yi[0] + '·' + by[f.xing].xing[0], by[f.yi[0]].yi[1] + ' ' + by[f.xing].xing[1].toLowerCase()); };
  W.desc = (f) => L(by[f.xing].xd[0] + '，' + by[f.yi[0]].yd[0], by[f.xing].xd[1] + ', ' + by[f.yi[0]].yd[1]);
  W.after = (id) => { const o = S().order; return { xing: id, yi: [o[o.length - 1] === id && o.length > 1 ? o[o.length - 2] : o[o.length - 1], id] }; };
  W.enter = function (id) { const s = S(); s.world = id; s.pow[id] = (s.pow[id] || 0) + 1; s.order = s.order.filter((q) => q !== id); s.order.push(id); s.cold = 9; };
  W.offer = () => { const s = S(), fresh = LIST.filter((w) => !s.pow[w.id]), pool = fresh.length >= 3 ? fresh : [...fresh, ...LIST.filter((w) => s.pow[w.id] && w.id !== s.world)], out = []; const p = pool.slice(0, fresh.length >= 3 ? pool.length : undefined); while (out.length < 3 && p.length) out.push(p.splice(fresh.length >= 3 ? (Math.random() * p.length) | 0 : out.length < fresh.length ? 0 : (Math.random() * p.length) | 0, 1)[0]); return out; };

  /* —— 状态：冻住、石化、浮空 —— */
  W.freeze = (f, t) => { if (f.boss || !X().live(f)) return; f.ice = Math.max(f.ice || 0, t); f.stun = Math.max(f.stun, t); f.wind = 0; };
  W.stone = (f, t) => { if (f.boss || !X().live(f)) return; f.rock = Math.max(f.rock || 0, t); f.stun = Math.max(f.stun, t); f.wind = 0; };
  W.lift = (f, d) => { if (f.boss || f.up > 0 || !X().live(f)) return; f.up = 0.9; f.upD = d; f.stun = Math.max(f.stun, 1.1); f.wind = 0; };
  W.tickFoe = (f, dt) => { if (f.ice > 0) { f.ice -= dt; if (f.ice <= 0) Z.puff(f.x, f.y, '#d8f6ff', 7); } if (f.rock > 0) f.rock -= dt; if (f.up > 0) { f.up -= dt; if (f.up <= 0) { X().ring(f.x, f.y, 1, '#d8ffc0', 0.3); snd('thud'); Z.puff(f.x, f.y, '#e8f0d0', 6); Z.hurt(f, f.upD || 14, { stun: 0.3, c: '#c8ff9a' }); } } };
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
      Z.hurt(f, s.d, { crit: s.d > 20, stun: 0.25 }); if (!u.seen.has(f)) { u.seen.add(f); for (const y of u.yi) YI[y](f, u, s); } }
  };
  // 形：伤害落在哪里、什么时候落
  const XING = {
    old: (u, h) => { const c = Math.cos(h.ang), s = Math.sin(h.ang); S().fx.push({ k: 'so', x: h.x, y: h.y, a: h.ang, t: 0, d: 1.15 }); for (let k = 0; k < 9; k++) for (const j of [-1.25, 0, 1.25]) u.ev.push({ t: 0.1 + k * 0.1, x: h.x + c * (k * 1.1 + 0.6) - s * j, y: h.y + s * (k * 1.1 + 0.6) + c * j, r: 0.8, d: 17, fx: j === 0 ? 'step' : 0 }); },
    xian: (u, h) => { const t = S().foes.filter((f) => X().live(f) && dist(f, h) < 13).sort((a, b) => dist(a, h) - dist(b, h)); for (let i = 0; i < 16; i++) { const f = t.length ? t[i % t.length] : null; u.ev.push({ t: 0.18 + i * 0.07, f, x: f ? 0 : h.x + rnd(-4, 4), y: f ? 0 : h.y + rnd(-3, 3), r: 0.95, d: 23, fx: 'sword' }); } },
    magic: (u, h) => { S().fx.push({ k: 'mc', x: h.x, y: h.y, r: 4.4, t: 0, d: 1.35 }); for (const t of [0.45, 0.75, 1.05]) u.ev.push({ t, x: h.x, y: h.y, r: 4.4, d: 19, fx: 'boom' }); },
    alien: (u, h) => { let b = null, bn = -1; for (const f of S().foes) if (X().live(f) && dist(f, h) < 10) { const n = S().foes.filter((e) => X().live(e) && dist(e, f) < 3).length; if (n > bn) { bn = n; b = f; } } const x = b ? b.x : h.x + Math.cos(h.ang) * 3, y = b ? b.y : h.y + Math.sin(h.ang) * 3; S().fx.push({ k: 'ab', x, y, r: 4.6, t: 0, d: 1.6 }); u.pull = { x, y, t: 1.2, r: 5.2 }; u.ev.push({ t: 1.28, x, y, r: 3.2, d: 44, fx: 'drop' }); },
    tech: (u, h) => { const a0 = h.ang - 1.05; S().fx.push({ k: 'lz', h, a: a0, len: 12, t: 0, d: 1 }); for (let i = 0; i < 12; i++) u.ev.push({ t: 0.12 + i * 0.07, x: h.x, y: h.y, a: a0 + (i / 11) * 2.1, len: 12, w: 0.7, d: 16 }); },
    city: (u, h) => { for (let i = 0; i < 4; i++) u.ev.push({ t: 0.05 + i * 0.3, h, r: 2.4 + i * 1.25, d: 13 + i * 3, fx: 'bass' }); },
  };
  W.charge = (n) => { const s = S(); if (s.ult) return; const o = s.en; s.en = Math.min(100, s.en + n * (is('xian') ? 2 : 1)); if (o < 100 && s.en >= 100) { snd('ready'); X().ring(s.hero.x, s.hero.y, 1.6, by[W.fuse().xing].c, 0.5); if (!s.told) { s.told = 1; BI.TU.toast(BI.TU.touch ? L('大招好了：点发光的圆按钮', 'Power ready: tap the glowing button') : L('大招好了：按 Q', 'Power ready: press Q'), 5); } } };
  W.cast = function () { const s = S(), h = s.hero; if (s.en < 100 || s.over || h.down > 0 || s.ult || s.title || s.pick || s.paused) return false; const f = W.fuse(), u = { t: 0, ev: [], seen: new Set(), yi: f.yi, xing: f.xing }; s.en = 0; s.ult = u; s.stat.ult = (s.stat.ult || 0) + 1; h.inv = Math.max(h.inv, 1.2); h.cheer = 0.5; s.stop = 0.1; s.shake = 7; s.cut = { t: 0, n: W.name(), c: by[f.xing].c }; XING[f.xing](u, h); u.ev.sort((a, b) => a.t - b.t); snd('charge'); snd({ old: 'gong', xian: 'slash', magic: 'cast', alien: 'warp', tech: 'laser', city: 'boom' }[f.xing]); X().buzz(30); return true; };

  W.step = function (dt) {
    const s = S(), h = s.hero, { live, ring, bolt } = X(); s.wt = (s.wt || 0) + dt; if (s.cut && (s.cut.t += dt) > 1.1) s.cut = null;
    s.late = s.late.filter((q) => { q.t -= dt; if (q.t <= 0) { q.fn(); return false; } return true; });
    const u = s.ult; if (u) { u.t += dt; if (u.pull && u.t < u.pull.t) for (const f of s.foes) if (live(f) && !f.boss && dist(f, u.pull) < u.pull.r) { const k = 1 - Math.pow(0.05, dt); f.x += (u.pull.x - f.x) * k * 0.8; f.y += (u.pull.y - f.y) * k * 0.8; f.stun = Math.max(f.stun, 0.3); f.hov = 0.2; }
      while (u.ev.length && u.ev[0].t <= u.t) { const e = u.ev.shift(); if (e.f) { if (!live(e.f)) { const n = s.foes.filter((q) => live(q) && dist(q, h) < 13); if (n.length) e.f = n[(Math.random() * n.length) | 0]; } e.x = e.f.x; e.y = e.f.y; } if (e.h) { e.x = e.h.x; e.y = e.h.y; } if (e.fx === 'sword') { s.fx.push({ k: 'sw', x: e.x, y: e.y, a: rnd(-0.25, 0.25), big: 1, t: 0, d: 0.34 }); snd('swing', { em: 'subtle' }); } if (e.fx === 'boom') { ring(e.x, e.y, e.r, '#e8c8ff', 0.4); s.shake = Math.max(s.shake, 5); snd('freeze'); } if (e.fx === 'bass') { s.fx.push({ k: 'bw', x: e.x, y: e.y, r: e.r + 0.6, t: 0, d: 0.42 }); s.shake = Math.max(s.shake, 5); snd('thump'); snd('boom', { em: 'subtle' }); } if (e.fx === 'drop') { ring(e.x, e.y, 3.4, '#d8ffc0', 0.5); Z.puff(e.x, e.y, '#d8ffc0', 24, 2); s.shake = 10; snd('stomp'); } if (e.fx === 'step') { snd('stomp', { em: 'subtle' }); s.shake = Math.max(s.shake, 2.5); } strike(u, e); }
      if (!u.ev.length && (!u.pull || u.t > u.pull.t)) s.ult = null; }
    const fight = s.foes.some((f) => live(f)); const near = (o, R) => { let b = null, bd = R; for (const f of s.foes) if (live(f)) { const d = dist(f, o); if (d < bd) { bd = d; b = f; } } return b; };
    const cd = (k, t) => { s.pcd[k] = (s.pcd[k] == null ? 1 : s.pcd[k]) - dt; if (s.pcd[k] > 0) return false; s.pcd[k] = t; return true; }, lv = (k) => 1 + (has(k) - 1) * 0.5;
    if (fight && h.down <= 0) {
      if (has('old') && near(h, 7) && cd('old', 2.8)) { const f = near(h, 7), a = Math.atan2(f.y - h.y, f.x - h.x); for (const j of [-0.2, 0, 0.2]) s.shots.push({ x: h.x, y: h.y - 0.7, vx: Math.cos(a + j) * 11, vy: Math.sin(a + j) * 11, arrow: 1, t: 0, a: a + j, d: 9 * lv('old') }); snd('twang'); }
      if (has('xian') && near(h, 4.5) && cd('xian', 1.5)) { const f = near(h, 4.5); s.fx.push({ k: 'fs', x: h.x, y: h.y - 0.8, x2: f.x, y2: f.y - 0.3, t: 0, d: 0.24 }); s.late.push({ t: 0.09, fn: () => { Z.hurt(f, 11 * lv('xian'), { c: '#a8fff0' }); snd('slash', { em: 'subtle' }); } }); }
      if (has('alien') && near(h, 6) && cd('alien', 4.2)) { const f = near(h, 6); if (!f.boss) { s.fx.push({ k: 'ab', x: f.x, y: f.y, r: 1, small: 1, t: 0, d: 0.95 }); W.lift(f, 20 * lv('alien')); snd('warp', { em: 'subtle' }); } }
      if (has('tech') && near(h, 6.5) && cd('tech', 2.1)) { const f = near(h, 6.5), i = X().tileOf(f); bolt({ x: h.x + 0.7, y: h.y - 0.9 }, f); snd('pew', { em: 'subtle' }); if (M.wetTile(i)) Z.shock(Z.water([i], 2.2, f.x, f.y), 8 * lv('tech'), 0.3); else Z.hurt(f, 9 * lv('tech'), { c: '#8ff6ff' }); }
    }
    // 当潮规则里需要自己跳的
    if (is('magic') && s.phase === 'high') { s.cold -= dt; if (s.cold < 0) { s.cold = 10; s.coldFx = 1; snd('freeze'); let n = 0; for (const f of s.foes) if (live(f) && M.wetTile(X().tileOf(f))) { W.freeze(f, 2.2); n++; } if (n) Z.say(h.x, h.y - 2, L('寒潮！', 'Cold snap!'), '#d8f0ff', 1); } }
    s.coldFx = Math.max(0, (s.coldFx || 0) - dt * 0.8);
    if (is('city')) { const b = Math.floor(s.wt / W.BEAT); if (b !== s.bt) { s.bt = b; if (s.phase !== 'low') snd('tick', { em: 'subtle' }); } }
  };
  W.onBeat = () => { const p = (S().wt || 0) % W.BEAT; return p < 0.13 || p > W.BEAT - 0.15; };
  W.slash = function (big, n) { // 每一刀的加成倍数；第三刀留法阵
    const s = S(), h = s.hero; let k = 1; if (is('city') && n && W.onBeat()) { k = 2; s.beatN = (s.beatN || 0) + 1; ringBeat(h); }
    if (big && has('magic')) { const x = h.x + Math.cos(h.ang) * 1.3, y = h.y + Math.sin(h.ang) * 1.1, d = 13 * (1 + (has('magic') - 1) * 0.5); s.fx.push({ k: 'mc', x, y, r: 1.5, t: 0, d: 0.7 }); s.late.push({ t: 0.5, fn: () => { X().ring(x, y, 1.7, '#e8c8ff', 0.3); snd('cast', { em: 'subtle' }); for (const f of s.foes) if (X().live(f) && dist(f, { x, y }) < 1.6 + f.r * 0.5) { Z.hurt(f, d, { c: '#e0b8ff' }); W.freeze(f, 0.9); } } }); }
    return k; };
  const ringBeat = (h) => { X().ring(h.x, h.y, 1.8, '#ff9ad0', 0.3); Z.say(h.x, h.y - 1.8, L('合拍！', 'On beat!'), '#ff9ad0', 1); snd('thump'); };
  W.dash = function () { const s = S(), h = s.hero; if (!has('city')) return; const d = 10 * (1 + (has('city') - 1) * 0.5); s.late.push({ t: 0.16, fn: () => { let n = 0; for (const f of s.foes) if (X().live(f) && dist(f, h) < 2) { const a = Math.atan2(f.y - h.y, f.x - h.x); Z.hurt(f, d, { kx: Math.cos(a) * 6, ky: Math.sin(a) * 6, stun: 0.3 }); n++; } if (n || s.phase !== 'low') { s.fx.push({ k: 'bw', x: h.x, y: h.y, r: 2.1, t: 0, d: 0.32 }); if (n) snd('thump'); } } }); };
})();
