/* 潮汐灯塔 — 角色、武器、养成
   六个时代六个角色。角色决定招牌武器、特长和大招的「形」；世界决定大招的「意」。
   身上带两把武器，点一下就换，换完第一下特别重。
   打完一潮就拿到星砂：升级角色、请新角色上岛。存在浏览器里，存不了也照样能玩。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, G = (Z.G = {}), rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = () => Z._, S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', angD = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const ARM = (Z.ARM = {
    blade: { n: ['光刃', 'Light blade'], d: ['三连砍，第三刀最重', 'Three fast cuts, the third hits hardest'], c: '#6ff0ff' },
    cannon: { n: ['大炮', 'Cannon'], d: ['落地炸开一片，后座力会把你往后推', 'Shells burst on landing. The recoil shoves you back'], c: '#ffb04a' },
    hammer: { n: ['重锤', 'War hammer'], d: ['慢一点，一锤震开一圈，能打断起手', 'Slow, but each slam blasts a ring and breaks attacks'], c: '#ffd25a' },
    swords: { n: ['飞剑', 'Flying swords'], d: ['三把剑飞出去再飞回来，一路穿过敌人，顺手带回材料', 'Three swords fly out and back, piercing foes and fetching loot'], c: '#7af0d8' },
    staff: { n: ['法杖', 'Spell staff'], d: ['法球自己追敌人，打中四下就冻住', 'Bolts home in on foes. Four hits freeze them'], c: '#c99aff' },
    ray: { n: ['光束枪', 'Ray gun'], d: ['按住一直射，一条线全穿透；太热了要歇一下', 'Hold to fire a piercing beam. It needs a rest when hot'], c: '#a8ff6a' },
  }); const ARMS = (Z.ARMS = Object.keys(ARM));
  // hp 心数，sp 走路快慢，w 时代，t 特长
  const CAST = (Z.CAST = [
    { id: 'wick', w: 'tech', arm: 'blade', hp: 5, sp: 1, cost: 0, n: ['阿灯', 'Wick'], s: ['灯塔里醒来的机器人，什么都会一点', 'The robot who woke up inside the lighthouse'], t: ['机关师：石像和电桩更能打', 'Tinkerer: your Sentinels and Zap posts hit harder'] },
    { id: 'tonk', w: 'old', arm: 'hammer', hp: 6, sp: 0.95, cost: 0, n: ['铜铜', 'Tonk'], s: ['从古鼎里爬出来的小将，走路咚咚响', 'A little bronze guard who climbed out of an old cauldron'], t: ['铜皮：每一潮先挨的一下不掉心', 'Bronze hide: the first hit each tide costs no heart'] },
    { id: 'plume', w: 'xian', arm: 'swords', hp: 4, sp: 1.08, cost: 50, n: ['云翎', 'Plume'], s: ['会御剑的小鹤，嘴上说随缘，出剑从不随缘', 'A young crane immortal whose swords never miss an argument'], t: ['踏风：冲刺快一倍就能再用', 'Windstep: dash recharges twice as fast'] },
    { id: 'morel', w: 'magic', arm: 'staff', hp: 4, sp: 1, cost: 80, n: ['菇咪', 'Morel'], s: ['帽子就是脑袋的蘑菇法师，手机里全是咒语', 'A mushroom mage. The hat is the head, the phone is the spellbook'], t: ['孢子：大招攒得更快', 'Spores: your power charges faster'] },
    { id: 'blup', w: 'alien', arm: 'ray', hp: 5, sp: 1, cost: 120, n: ['噗噜', 'Blup'], s: ['迷路的外星邮差，见到发光的东西就想带走', 'A lost alien courier who collects anything that glows'], t: ['磁力：材料隔着老远自己飞过来', 'Magnet: loot flies to you from far away'] },
    { id: 'skitter', w: 'city', arm: 'cannon', hp: 5, sp: 1.06, cost: 160, n: ['蜥蜥', 'Skitter'], s: ['扛着礼炮的滑板壁虎，声音比人先到', 'A skater gecko with a party cannon, heard before seen'], t: ['上头：连击越高，打得越疼', 'Hype: the longer your streak, the harder you hit'] },
  ]); const by = {}; CAST.forEach((c) => (by[c.id] = c)); G.by = by;
  G.MAX = 10; G.cost = (lv) => 15 + 10 * lv; // 升到下一级要多少星砂

  /* —— 存档 —— */
  const KEY = 'tide.save', fresh = () => ({ v: 1, star: 0, who: 'wick', own: { wick: 1, tonk: 1 }, sub: {}, tried: {}, runs: 0, best: 0 });
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, put = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  G.load = () => { const d = fresh(); try { const q = JSON.parse(get() || 'null'); if (q && q.v === 1) { d.star = cl(Math.floor(+q.star || 0), 0, 1e6); for (const c of CAST) { const lv = Math.floor(+(q.own || {})[c.id] || 0); if (lv > 0) d.own[c.id] = cl(lv, 1, G.MAX); if (q.tried && q.tried[c.id]) d.tried[c.id] = 1; if (q.sub && ARM[q.sub[c.id]]) d.sub[c.id] = q.sub[c.id]; } if (by[q.who] && d.own[q.who]) d.who = q.who; d.runs = Math.max(0, Math.floor(+q.runs || 0)); d.best = Math.max(0, Math.floor(+q.best || 0)); } } catch (e) {} return (G.sv = d); };
  G.save = () => put(JSON.stringify(G.sv)); G.load();
  G.lv = (id) => G.sv.own[id] || 0; G.hearts = (id) => { const lv = Math.max(1, G.lv(id)); return by[id].hp + (lv >= 3 ? 1 : 0) + (lv >= 7 ? 1 : 0); };
  // 每一级给什么
  G.perk = (lv) => (lv === 3 || lv === 7 ? L('多一颗心', '+1 heart') : lv === 5 ? L('特长加强', 'Trait gets stronger') : lv === 10 ? L('大招觉醒，伤害 +40%', 'Power awakens: +40% damage') : L('伤害 +6%', '+6% damage'));
  // 手上有哪些武器：有了角色就有它的武器；大炮一开始就送
  G.arms = () => ARMS.filter((a) => a === 'cannon' || CAST.some((c) => c.arm === a && G.lv(c.id)));
  G.sub = (id) => { const c = by[id], own = G.arms().filter((a) => a !== c.arm), s = G.sv.sub[id]; return own.includes(s) ? s : own.includes('cannon') ? 'cannon' : own[0]; };
  G.setSub = (id, a) => { G.sv.sub[id] = a; G.save(); if (S() && S().hero.who === id) G.dress(id); };
  G.gain = (n) => { G.sv.star += n; const s = S(); if (s) s.star = (s.star || 0) + n; G.save(); };
  G.up = (id) => { const lv = G.lv(id), c = lv ? G.cost(lv) : by[id].cost; if (lv >= G.MAX || G.sv.star < c) return false; G.sv.star -= c; G.sv.own[id] = lv + 1; G.save(); if (S() && S().hero.who === id) G.dress(id, 1); return true; };
  // 没有的角色能先试玩一局
  G.choose = (id) => { if (!G.lv(id)) { if (G.sv.tried[id]) return false; G.trial = id; } else { G.trial = null; G.sv.who = id; G.save(); } G.dress(id, 1); return true; };
  G.who = () => G.trial || G.sv.who;
  // 换上角色的装备；full：顺便把心补满（开局、选人时）
  G.dress = (id, full) => { const s = S(), h = s.hero, c = by[id], b = G.hearts(id), old = h.base || h.max; h.who = id; h.arms = [c.arm, G.sub(id)]; h.ai = Math.min(h.ai || 0, 1); h.max = b + Math.max(0, h.max - old); h.base = b; if (full) h.hp = h.max; h.hp = Math.min(h.hp, h.max); h.trait = G.lv(id) >= 5 ? 2 : 1; h.pwr = 1 + 0.06 * (Math.max(1, G.lv(id)) - 1); h.guard = id === 'tonk' ? h.trait : 0; h.act = null; h.wd = null; };
  G.is = (id) => S().hero.who === id; G.trait = () => S().hero.trait || 1; G.arm = () => { const h = S().hero; return h.arms[h.ai]; };
  G.newTide = () => { const h = S().hero; if (h.who === 'tonk') h.guard = h.trait; };
  G.towerK = () => (G.is('wick') ? 1 + 0.25 * G.trait() : 1); G.chargeK = () => (G.is('morel') ? 1 + 0.3 * G.trait() : 1); G.dashCd = () => (G.is('plume') ? (G.trait() > 1 ? 0.16 : 0.25) : 0.5); G.reach = () => (G.is('blup') ? (G.trait() > 1 ? 9 : 6) : 2.4);
  G.mul = () => { const s = S(), h = s.hero; let k = h.pwr || 1; if (h.who === 'skitter') k *= 1 + Math.min(0.3, 0.1 * Math.floor((s.str || 0) / 5)) * G.trait(); if (h.sw > 0) { h.sw = 0; k *= 1.7; h.swHit = 0.3; s.stop = Math.max(s.stop, 0.05); Z.say(h.x, h.y - 1.8, L('换手！', 'Swap!'), ARM[G.arm()].c, 1); s.stat.swap = (s.stat.swap || 0) + 1; } return k; };

  /* —— 换武器 —— 换完 1.1 秒内的第一下重七成；这个加成两秒半一次 */
  Z.swap = function () { const s = S(), h = s.hero; if (s.title || s.over || s.paused || s.pick || h.down > 0 || h.arms.length < 2) return false; h.ai ^= 1; h.wd = null; h.act = null; h.atk = 0; h.combo = 0; h.comboT = 0; h.cd = Math.min(h.cd, 0.05); h.swT = 0.28; if (!(h.swc > 0)) { h.sw = 1.1; h.swc = 2.5; X().ring(h.x, h.y, 1.4, ARM[G.arm()].c, 0.35); snd('ready', { em: 'subtle' }); } snd('toggle', { dir: h.ai ? 1 : -1 }); BI.TU.sync(); return true; };

  /* —— 瞄准 —— 走着打就优先打前面的；鼠标点哪打哪附近的 */
  function aim(R, nodeR) {
    const s = S(), h = s.hero, I = Z.inp, mv = Math.hypot(I.x, I.y) > 0.3, ma = Math.atan2(I.y, I.x); let b = null, bs = 1e9;
    for (const f of s.foes) if (live(f)) { const d = dist(f, h) - f.r * 0.5; if (d > R) continue; let q = d; if (h.ax != null) q = Math.min(q, 40) * 0.3 + Math.hypot(f.x - h.ax, f.y - h.ay); else if (mv) q += Math.abs(angD(Math.atan2(f.y - h.y, f.x - h.x) - ma)) * 2.2; if (q < bs) { bs = q; b = f; } }
    if (b && h.ax != null && Math.hypot(b.x - h.ax, b.y - h.ay) > 4) b = null; // 鼠标明显指着别处，听鼠标的
    if (!b && h.ax == null) { let bd = nodeR; for (const n of s.nodes) if (!n.open) { const d = dist(n, h); if (d < bd) { bd = d; b = n; } } const q = Z.R.bellNear(h, Math.min(bd, 2.4)); if (q) b = q; }
    if (b) h.ang = Math.atan2(b.y - h.y, b.x - h.x); else if (h.ax != null) h.ang = Math.atan2(h.ay - h.y, h.ax - h.x); X().face(h); return b;
  }
  // 圆形范围打一圈：敌人、石头、钟都算
  function blast(x, y, r, d, o = {}) {
    const s = S(); let n = 0; for (const f of s.foes) if (live(f)) { const q = dist(f, { x, y }) - f.r * 0.6; if (q > r) continue; const a = Math.atan2(f.y - y, f.x - x), k = (o.k || 4) * (1 - cl(q / r, 0, 1) * 0.4), c = o.crit || (o.core && q < o.core); f.sq = 0.16; Z.hurt(f, d * (c && o.core ? 1.35 : 1), { kx: Math.cos(a) * k, ky: Math.sin(a) * k, crit: c, stun: o.stun || 0, c: c ? 0 : o.c }); if (o.brk && !f.boss && !f.elite) f.wind = 0; n++; }
    for (const q of s.nodes) if (!q.open && dist(q, { x, y }) < r + 0.3) { if (o.smash) q.hp = 1; X().hitNode(q); n++; } const b = Z.R.bellNear({ x, y }, r + 0.4); if (b) { Z.R.ringBell(b.id); n++; } return n;
  }
  const fxp = (o) => S().fx.push(o), kick = (c, q) => { const s = S(); s.kx = Math.cos(c) * q; s.ky = Math.sin(c) * q; }, act = (k, d, v) => { S().hero.act = { k, t: 0, d, v: v || 0 }; };
  const FIRE = {
    blade: () => X().slash(G.mul()),
    cannon(s, h) {
      const tg = aim(9.5, 4.5), c = Math.cos(h.ang), q = Math.sin(h.ang), m = G.mul(); let x, y; if (tg) { const T = 0.2 + dist(tg, h) * 0.045; x = tg.x + (tg.vx || 0) * T; y = tg.y + (tg.vy || 0) * T; } else if (h.ax != null) { const D = Math.min(9.5, Math.max(1.5, Math.hypot(h.ax - h.x, h.ay - h.y))); x = h.x + c * D; y = h.y + q * D; } else { x = h.x + c * 5.5; y = h.y + q * 5.5; }
      h.cd = 0.68; h.atk = 0.2; act('fire', 0.34); const D = Math.hypot(x - h.x, y - h.y); s.shots.push({ shell: 1, x: h.x + c * 0.8, y: h.y + q * 0.8, x0: h.x + c * 0.8, y0: h.y + q * 0.8, x1: x, y1: y, vx: 0, vy: 0, t: 0, T: 0.2 + D * 0.045, m, a: h.ang, v: (h.shn = (h.shn || 0) + 1) }); h.vx -= c * 5.5; h.vy -= q * 5.5; fxp({ k: 'mz', x: h.x + c * 0.9, y: h.y + q * 0.9, a: h.ang, c: '#ffd27a', t: 0, d: 0.16 }); kick(h.ang + Math.PI, 3); snd('thump'); snd('boom', { em: 'subtle' }); X().buzz(8);
    },
    hammer(s, h) {
      h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; const v = h.combo, w = v === 2 ? 0.3 : 0.2, tg = aim(4, 2), d = tg ? dist(tg, h) - (tg.r || 0.4) : 0; h.comboT = 1.1; h.atk = w + 0.14; h.cd = w + (v === 2 ? 0.42 : 0.28); act('smash', w + 0.26, v); act.w = w; h.act.w = w; h.wd = { t: w, v, m: G.mul() }; if (tg && d > 0.9) { const k = Math.min(9, d * 4); h.vx += Math.cos(h.ang) * k; h.vy += Math.sin(h.ang) * k; } snd('swing', { em: 'subtle' });
    },
    swords(s, h) {
      const used = new Set(); for (const b of s.shots) if (b.fs) used.add(b.i); let i = 0; while (used.has(i)) i++; if (i > 2) { h.cd = 0.05; return; }
      aim(8.5, 4.5); h.cd = 0.24; h.atk = 0.12; act('point', 0.24, i); const a = h.ang + [0, 0.16, -0.16][i]; s.shots.push({ fs: 1, i, x: h.x + Math.cos(a) * 0.5, y: h.y + Math.sin(a) * 0.5, a, t: 0, st: 0, go: 0, hit: new Set(), vx: 0, vy: 0, m: G.mul(), tr: [] }); snd('slash', { em: 'subtle' });
    },
    staff(s, h) {
      h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 0.8; const v = h.combo, tg = aim(8.5, 4.5), n = v === 2 ? 3 : 1, m = G.mul(); h.cd = v === 2 ? 0.44 : 0.31; h.atk = 0.14; act('cast', 0.3, v); for (let i = 0; i < n; i++) { const a = h.ang + (i - (n - 1) / 2) * 0.75 + (n === 1 ? (v ? 0.3 : -0.3) : 0); s.shots.push({ mb: 1, x: h.x + Math.cos(h.ang) * 0.8, y: h.y + Math.sin(h.ang) * 0.8, a, tg, t: 0, vx: 0, vy: 0, m, tr: [], big: v === 2 }); } snd('cast', { em: v === 2 ? 'strong' : 'subtle' }); if (v === 2) snd('beam', { em: 'subtle' });
    },
    ray(s, h) {
      if (h.hot > 0) { h.cd = 0.08; if (!(h.hotS > 0)) { snd('tick'); h.hotS = 0.3; } return; } const tg = aim(8, 5), c = Math.cos(h.ang), q = Math.sin(h.ang), len = 7.6, m = s.ray && s.ray.m > 1.4 && s.ray.t > 0 && s.ray.n < 4 ? s.ray.m : G.mul(), n = s.ray && s.ray.t > 0 ? s.ray.n + 1 : 0; h.cd = 0.1; h.atk = 0.13; if (!h.act || h.act.k !== 'aim') act('aim', 0.2); h.act.t = 0; s.ray = { t: 0.15, a: h.ang, len, n, m };
      h.heat = (h.heat || 0) + 0.1; if (h.heat >= 2.6) { h.hot = 0.9; h.heat = 0; Z.puff(h.x, h.y - 0.8, '#ffffff', 14, 1.2); snd('freeze', { em: 'subtle' }); Z.say(h.x, h.y - 1.7, L('过热', 'Too hot'), '#ffb08a', 1); }
      if (n % 2 === 0) snd('laser', { em: 'subtle' }); let hit = 0; for (const f of s.foes) if (live(f)) { const dx = f.x - h.x, dy = f.y - h.y, al = dx * c + dy * q, ac = Math.abs(-dx * q + dy * c); if (al < -0.2 || al > len || ac > 0.4 + f.r) continue; Z.hurt(f, 4.4 * m, { kx: c * 0.7, ky: q * 0.7, stun: f.k === 'jelly' ? 0.1 : 0, c: '#c8ff9a', soft: 1 }); hit++; if (n % 6 === 5 && M.wetTile(X().tileOf(f)) && hit === 1) Z.shock(Z.water([X().tileOf(f)], 2, f.x, f.y), 6, 0.2); }
      if (n % 3 === 0) { for (const o of s.nodes) if (!o.open) { const dx = o.x - h.x, dy = o.y - h.y, al = dx * c + dy * q; if (al > 0 && al < 5 && Math.abs(-dx * q + dy * c) < 0.6) { X().hitNode(o); break; } } if (n === 0) { const b = Z.R.bellNear({ x: h.x + c * 1.4, y: h.y + q * 1.4 }, 1.6); if (b) Z.R.ringBell(b.id); } } if (hit && n % 2 === 0) s.stop = Math.max(s.stop, 0.012);
    },
  };
  G.fire = function () { const s = S(), h = s.hero; h.buf = 0; FIRE[G.arm()](s, h); };

  /* —— 每一步 —— */
  G.step = function (dt) {
    const s = S(), h = s.hero; h.sw = (h.sw || 0) - dt; h.swc = (h.swc || 0) - dt; h.swT = (h.swT || 0) - dt; h.swHit = (h.swHit || 0) - dt; h.hotS = (h.hotS || 0) - dt; if (h.hot > 0) h.hot -= dt; if (s.ray && (s.ray.t -= dt) <= 0) s.ray = null; if (!s.ray && h.heat > 0) h.heat = Math.max(0, h.heat - dt * 1.3); if (h.act && (h.act.t += dt) > h.act.d) h.act = null;
    if (h.wd && (h.dash > 0 || h.down > 0)) h.wd = null; // 冲刺能取消抬锤
    if (h.wd && (h.wd.t -= dt) <= 0) { const w = h.wd, big = w.v === 2, c = Math.cos(h.ang), q = Math.sin(h.ang), x = h.x + c * (big ? 1.2 : 1.35), y = h.y + q * (big ? 1.2 : 1.35), r = big ? 3.1 : 2.1; h.wd = null; const n = blast(x, y, r, (big ? 42 : 25) * w.m, { k: big ? 10 : 6.5, stun: big ? 0.8 : 0.45, crit: big, brk: 1, smash: 1 }); fxp({ k: 'gs', x, y, r: r + 0.3, big, a: h.ang, t: 0, d: big ? 0.6 : 0.42 }); Z.puff(x, y, M.depthAt(x, y) > 0.1 ? '#d8f6ff' : '#e8d8b8', big ? 20 : 11, big ? 1.7 : 1.2); if (h.swHit > 0) X().ring(x, y, r + 1, '#fff2b0', 0.4); s.shake = Math.max(s.shake, big ? 8 : 4.5); if (n) { s.stop = Math.max(s.stop, big ? 0.13 : 0.08); kick(h.ang, big ? 6 : 3.5); X().buzz(big ? 24 : 12); } snd('stomp'); snd('thump'); if (big) snd('boom'); if (big && s.relics.wave) { s.shots.push({ x: h.x, y: h.y, vx: c * 7, vy: q * 7, wave: 1, t: 0, a: h.ang, hit: new Set() }); snd('splash'); } if (big && Z.W.has('magic')) Z.W.slash(true, false); }
  };
  // 弹道：返回 true 表示还在飞
  G.shot = function (b, dt) {
    const s = S(), h = s.hero; if (b.shell) { const k = b.t / b.T; b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k; if (k < 1) return true; const wet = M.depthAt(b.x1, b.y1) > 0.12, n = blast(b.x1, b.y1, 1.85, 15 * b.m, { k: wet ? 7 : 5, stun: 0.2, core: 0.75, brk: 0 }); fxp({ k: 'bm', x: b.x1, y: b.y1, r: 2, wet, v: b.v, t: 0, d: 0.55 }); s.shake = Math.max(s.shake, 3.6); if (n) s.stop = Math.max(s.stop, 0.045); snd('boom'); if (wet) snd('splash'); return false; }
    if (b.fs) { const sp = b.st ? 20 : 17; if (b.st) b.a += angD(Math.atan2(h.y - b.y, h.x - b.x) - b.a) * Math.min(1, dt * 14); const mx = Math.cos(b.a) * sp * dt, my = Math.sin(b.a) * sp * dt; b.x += mx; b.y += my; b.go += sp * dt; if ((b.tt = (b.tt || 0) - dt) <= 0) { b.tt = 0.016; b.tr.push([b.x, b.y]); if (b.tr.length > 9) b.tr.shift(); }
      for (const f of s.foes) if (live(f) && !b.hit.has(f) && Math.hypot(f.x - b.x, f.y - (f.boss ? 0.6 : 0) - b.y) < f.r + 0.5) { b.hit.add(f); f.sq = 0.16; fxp({ k: 'i', x: f.x, y: f.y - 0.35, a: b.a, big: b.st, t: 0, d: 0.14 }); Z.hurt(f, (b.st ? 8 : 6.5) * b.m, { kx: Math.cos(b.a) * 1.6, ky: Math.sin(b.a) * 1.6, crit: b.m > 1.6, stun: f.k === 'jelly' ? 0.12 : 0 }); s.stop = Math.max(s.stop, 0.018); snd('ahit', { em: 'subtle' }); }
      if (!b.nh) for (const o of s.nodes) if (!o.open && dist(o, b) < 0.75) { X().hitNode(o); b.nh = 1; b.go = 99; break; } if (!b.nh) { const q = Z.R.bellNear(b, 0.9); if (q) { Z.R.ringBell(q.id); b.nh = 1; b.go = 99; } } for (const d of s.drops) if (d.t > 0.3 && dist(d, b) < 1.3) d.mag = 1;
      if (!b.st && b.go > 7) { b.st = 1; b.hit.clear(); } if (b.st && dist(b, h) < 0.75) { snd('tick', { em: 'subtle' }); return false; } return b.t < 3.2 && h.down <= 0; }
    if (b.mb) { if (!b.tg || !live2(b.tg)) { let bd = 6; b.tg = null; for (const f of s.foes) if (live(f)) { const d = dist(f, b); if (d < bd) { bd = d; b.tg = f; } } } if (b.tg) b.a += cl(angD(Math.atan2(b.tg.y - b.y, b.tg.x - b.x) - b.a), -11 * dt * (1 + b.t * 1.6), 11 * dt * (1 + b.t * 1.6)); const sp = 8 + b.t * 7; b.x += Math.cos(b.a) * sp * dt; b.y += Math.sin(b.a) * sp * dt; if ((b.tt = (b.tt || 0) - dt) <= 0) { b.tt = 0.02; b.tr.push([b.x, b.y]); if (b.tr.length > 10) b.tr.shift(); }
      const pop = (f) => { fxp({ k: 'mp', x: b.x, y: b.y, r: b.big ? 1.2 : 0.8, t: 0, d: 0.32 }); snd('ahit', { em: 'subtle' }); if (f) { if (b.big) for (const e of s.foes) if (e !== f && live(e) && dist(e, b) < 1.4) Z.hurt(e, 5 * b.m, { c: '#e0c0ff' }); Z.hurt(f, 10 * b.m, { kx: Math.cos(b.a) * 2, ky: Math.sin(b.a) * 2, crit: b.m > 1.6, c: '#e0c0ff', stun: f.k === 'jelly' ? 0.12 : 0 }); if (live(f)) { f.slow = Math.max(f.slow || 0, 0.9); f.fro = (f.fro || 0) + 1; if (f.fro >= 4) { f.fro = 0; Z.W.freeze(f, 1.1); snd('freeze', { em: 'subtle' }); } } } return false; };
      for (const f of s.foes) if (live(f) && Math.hypot(f.x - b.x, f.y - (f.boss ? 0.6 : 0) - b.y) < f.r + 0.25) return pop(f); for (const o of s.nodes) if (!o.open && b.tg === o && dist(o, b) < 0.6) { X().hitNode(o); return pop(); } if (b.tg && b.tg.id && dist(b.tg, b) < 1) { Z.R.ringBell(b.tg.id); return pop(); } return b.t < 1.5; }
    return null;
  };
  const live2 = (o) => (o.st ? live(o) : o.id ? true : !o.open);
})();
