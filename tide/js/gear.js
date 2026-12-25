/* 界潮 — 角色、武器、养成
   四个角色随便选。角色决定两把武器、特长和大招的「形」；世界决定大招的「意」。
   身上带两把武器，点一下就换，换完第一下特别重。
   打完一潮就拿到星砂：升级角色、请新角色上岛。存在浏览器里，存不了也照样能玩。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, G = (Z.G = {}), rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const X = () => Z._, S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', angD = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const ARM = (Z.ARM = {
    // 每人两把，谁也不共用
    blade: { n: ['光刃', 'Light blade'], d: ['三连砍，第三刀最重', 'Three fast cuts, the third hits hardest'], c: '#6ff0ff' },
    fist: { n: ['火箭飞拳', 'Rocket fist'], d: ['拳头自己飞出去，推着一路的敌人走，到头炸一下再飞回来', 'Your fist flies off, shoves everything in its way, bursts, and comes home'], c: '#ff8a5a' },
    claw: { n: ['虎爪', 'Tiger claws'], d: ['扑上去连抓，第三下跳起来拍一记大虎掌', 'Pounce and scratch. The third hit leaps in with one giant paw'], c: '#ffa03a' },
    sonic: { n: ['耳机音波', 'Headphone waves'], d: ['按住放音波；踩着脚下的圈点，又大又疼。第四下是重低音', 'Hold to send out waves. Tap with the ring at your feet for bigger, harder ones. The fourth drops the bass'], c: '#5ad8ff' },
    ball: { n: ['弹弹球', 'Bouncy ball'], d: ['踢出去在敌人之间弹来弹去；飞回来时再点一下，凌空抽射，越踢越重', 'Kick it and it bounces from foe to foe. Hit it again on its way back for a volley. Each one lands harder'], c: '#b47aff' },
    gum: { n: ['泡泡糖', 'Bubble gum'], d: ['吹出泡泡把敌人包住飘起来，再打一下就炸，旁边的泡泡会跟着炸', 'Blow bubbles that trap foes in mid-air. Hit one and it bursts, setting off its neighbours'], c: '#ff8ac8' },
    pom: { n: ['毛球流星锤', 'Pom-pom flail'], d: ['抡两圈，身边一圈全扫飞；第三下举高砸地', 'Two full spins sweep everything around you, then an overhead slam'], c: '#ff8fb0' },
    rocket: { n: ['书包火箭', 'Backpack rockets'], d: ['书包一开，铅笔火箭自己找目标；第三次把整盒都打出去', 'Your backpack pops open and pencil rockets find their own targets. The third volley empties the box'], c: '#ffd04a' },
    pin: { n: ['擀面杖', 'Rolling pin'], d: ['左右横扫；第三下砸地，面杖自己往前滚，把一排敌人压成面皮', 'Sweep left and right. The third slam sends the pin rolling and flattens a whole row like dough'], c: '#ffb36a' },
    lid: { n: ['蒸笼飞盘', 'Steamer discs'], d: ['蒸笼盖在敌人之间跳四下再飞回来，顺手带回材料；同时能扔两个', 'Lids hop between four foes and come home with loot. Throw two at once'], c: '#ffd08a' },
    brella: { n: ['小雨伞', 'Little umbrella'], d: ['戳一下，转一圈把子弹弹回去，再撑着伞跳下来劈一道雷', 'Poke, then twirl to bounce shots back, then float down with a bolt of lightning'], c: '#ffd84a' },
    cloud: { n: ['小雷云', 'Thunder puffs'], d: ['派出去盯着敌人放电下雨，最多三朵；敌人站在水洼里更疼', 'Send up to three puffs to chase, rain on and zap foes. It hurts more in a puddle'], c: '#9ab8ff' },
    nut: { n: ['核桃锤', 'Walnut hammer'], d: ['慢，但每一下都带飞一片；第三下砸开，核桃壳满地飞', 'Slow, but every swing clears a space. The third cracks open and shells fly everywhere'], c: '#e8b070' },
    seed: { n: ['瓜子机枪', 'Seed gatling'], d: ['按住不放，越打越快；第十八发吐出一整朵向日葵，落地就炸', 'Hold it down and it spins faster and faster. Every eighteenth shot is a whole exploding sunflower'], c: '#ffd23c' },
  }); const ARMS = (Z.ARMS = Object.keys(ARM));
  // hp 心数，sp 走路快慢，c 颜色，k 一句话身份，t 特长，cost 请上岛要多少星砂
  const CAST = (Z.CAST = [
    { id: 'wick', c: '#5ad0ff', k: ['守月机器人', 'Moon-watch robot'], arm: 'blade', arm2: 'fist', hp: 5, sp: 1, cost: 0, n: ['阿灯', 'Wick'], s: ['被月亮砸醒的机器人，什么都会一点', 'The robot who woke up when the moon landed'], t: ['机关师：你的塔更能打', 'Tinkerer: your towers hit harder'] },
    { id: 'cat', c: '#ff9a34', k: ['虎帽小猫', 'Tiger-hood cat'], arm: 'claw', arm2: 'sonic', hp: 4, sp: 1.1, cost: 0, n: ['粉长猫', 'Pink Cat'], s: ['戴上虎头帽就觉得自己是老虎，耳机里永远在放歌', 'Put on the tiger hood and became a tiger. There is always music playing'], t: ['九命：每一潮倒下一次，能原地爬起来', 'Nine lives: once each tide, get straight back up'] },
    { id: 'bob', c: '#b47aff', k: ['球场女孩', 'Court kid'], arm: 'ball', arm2: 'gum', hp: 5, sp: 1.05, cost: 0, n: ['Niko', 'Niko'], s: ['脚下有球，嘴里有泡泡糖，没有接不住的东西', 'A ball at her feet, gum in her cheek, and she never drops a catch'], t: ['接球王：接到球、戳破泡泡就跑得飞快，连击不断', 'Safe hands: every catch or popped bubble makes you fast and keeps your streak'] },
    { id: 'kaia', c: '#ff7a72', k: ['毛球女孩', 'Pom-pom kid'], arm: 'pom', arm2: 'rocket', hp: 6, sp: 0.98, cost: 0, n: ['Kaia', 'Kaia'], s: ['话不多，书包里什么都有，毛球比人还大', 'Says little. Her backpack holds everything, and the pom-pom is bigger than she is'], t: ['毛靴：冲刺落地震开一圈', 'Fluffy boots: every dash lands with a shockwave'] },
    // 下面三位要达到条件才来（条件在 heroes.js）
    { id: 'bao', c: '#ff9a5a', k: ['功夫汤包', 'Kung fu dumpling'], arm: 'pin', arm2: 'lid', hp: 6, sp: 1.02, cost: 0, n: ['汤包师傅', 'Master Bao'], s: ['头顶蒸笼，肚子里全是汤，谁也别想戳破', 'Steamer on his head, soup in his belly. Do not poke'], t: ['越打越烫：热气满了又快又烫，冲刺会弹起来炸一圈', 'Heating up: a full gauge makes you fast and scalding, and every dash bounces'] },
    { id: 'nimbo', c: '#6aa8ff', k: ['雷雨云宝宝', 'Baby storm cloud'], arm: 'brella', arm2: 'cloud', hp: 5, sp: 1.06, cost: 0, n: ['云嘟嘟', 'Nimbo'], s: ['开心的时候是白的，生气了就变黑，然后打雷', 'White when happy. Dark when cross. Then comes the thunder'], t: ['憋着雷：走到哪湿到哪，攒满了所有水洼一起过电', 'Building charge: leave puddles as you go, then electrify them all at once'] },
    { id: 'ham', c: '#e8a92c', k: ['大铠甲小仓鼠', 'Hamster in armour'], arm: 'nut', arm2: 'seed', hp: 7, sp: 0.95, cost: 0, n: ['栗子爵士', 'Sir Chestnut'], s: ['威风凛凛的大骑士，掀开头盔里面是只仓鼠', 'A towering knight. Lift the visor and there is a hamster inside'], t: ['两条命：铠甲碎了仓鼠跳出来接着打，撑一会儿铠甲就修好', 'Bail out: when the armour breaks the hamster fights on until it is rebuilt'] },
  ]); const by = {}; CAST.forEach((c) => (by[c.id] = c)); G.by = by;
  G.MAX = 10; G.cost = (lv) => 15 + 10 * lv; // 升到下一级要多少星砂

  /* —— 存档 —— */
  const KEY = 'tide.save', fresh = () => ({ v: 1, free: 1, star: 0, who: 'wick', own: { wick: 1, cat: 1, bob: 1, kaia: 1 }, sub: {}, tried: {}, runs: 0, best: 0, prog: {}, seen: {}, dex: {}, boss: {}, ach: {}, yard: null, daily: null, ch: {}, tr: {}, trOn: [], chrun: null });
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, put = (v) => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const PAID = { cat: 30, bob: 80, kaia: 140 }; /* 以前要花星砂请的三位，现在一开始就在，花掉的退回去 */ const OLD = { tonk: 0, plume: 50, morel: 80, blup: 120, skitter: 160, qing: 0, rin: 0, yue: 0 }; // 退场的角色：请上岛和升级花掉的星砂全退
  G.load = () => { const d = fresh(); G.back = 0; try { const q = JSON.parse(get() || 'null'); if (q && q.v === 1) { for (const o in OLD) { const lv = cl(Math.floor(+(q.own || {})[o] || 0), 0, G.MAX); if (lv) { G.back += OLD[o]; for (let i = 1; i < lv; i++) G.back += G.cost(i); } } if (!q.free) for (const o in PAID) if ((q.own || {})[o]) G.back += PAID[o]; d.star = cl(Math.floor(+q.star || 0) + G.back, 0, 1e6); for (const c of CAST) { const lv = Math.floor(+(q.own || {})[c.id] || 0); if (lv > 0) d.own[c.id] = cl(lv, 1, G.MAX); if (q.tried && q.tried[c.id]) d.tried[c.id] = 1; } if (by[q.who] && d.own[q.who]) d.who = q.who; d.runs = Math.max(0, Math.floor(+q.runs || 0)); d.best = Math.max(0, Math.floor(+q.best || 0)); const pg = q.prog || { tides: Math.max(0, d.best - 1) }; for (const k in pg) if (/^[a-z]{1,8}$/.test(k)) d.prog[k] = Math.max(0, Math.floor(+pg[k] || 0)); if (q.yard && Array.isArray(q.yard.pets)) { const y = q.yard, n = (v, a, b) => cl(Math.floor(+v || 0), a, b); d.yard = { pets: y.pets.filter((p) => p && /^[a-z_]{3,8}$/.test(p.k)).slice(0, 12).map((p) => ({ i: n(p.i, 1, 1e6), k: p.k, v: n(p.v, 0, 5), q: '' + p.q, s: n(p.s, 1, 5) })), at: Math.min(Date.now(), +y.at || Date.now()), pair: y.pair && y.pair.a ? { a: n(y.pair.a, 1, 1e6), b: n(y.pair.b, 1, 1e6), t: n(y.pair.t, 0, 1e6) } : null, id: n(y.id, 1, 1e6), help: n(y.help, 0, 1e6) }; } if (q.daily) d.daily = { d: Math.floor(+q.daily.d || 0), best: Math.max(0, Math.floor(+q.daily.best || 0)), done: q.daily.done ? 1 : 0 }; { const n = (v, a, b) => cl(Math.floor(+v || 0), a, b); if (q.ch) for (const k in q.ch) if (/^[a-z]{3,6}$/.test(k) && q.ch[k]) { const c = q.ch[k]; d.ch[k] = { d: n(c.d, 0, 999), l: n(c.l, 0, 9999), t: n(c.t, 0, 1e6), n: n(c.n, 0, 1e6), f: n(c.f, 0, 3) }; } if (q.tr) for (const k in q.tr) if (/^[a-z]{3,8}$/.test(k)) d.tr[k] = n(q.tr[k], 0, 3); if (Array.isArray(q.trOn)) d.trOn = q.trOn.filter((k) => d.tr[k] > 0).slice(0, 3); if (q.chrun && q.chrun.w && q.chrun.sp && q.chrun.l > 0) d.chrun = q.chrun; } for (const o of ['seen', 'dex', 'boss', 'ach']) if (q[o] && typeof q[o] === 'object') for (const k in q[o]) if (/^[a-z_0-9]{1,12}$/.test(k)) d[o][k] = cl(Math.floor(+q[o][k] || 0), 0, 1e6); } } catch (e) {} G.sv = d; if (G.back) put(JSON.stringify(d)); return d; };
  // 打到一半的这一局：每次退潮存一次，页面断了也能接着玩
  G.run = { get() { try { const q = JSON.parse(localStorage.getItem('tide.run') || 'null'), s = q && q.v === 1 && Date.now() - q.at < 6048e5 && JSON.parse(q.s); return s && (s.n >= 2 || s.trips) && by[q.who] ? { who: q.who, n: s.n, s: q.s, wd: s.wd && BI.Z.CH.D[s.wd.w] ? s.wd : null } : null; } catch (e) { return null; } }, put(n, who, s, go) { try { if (n >= 2 || go) localStorage.setItem('tide.run', JSON.stringify({ v: 1, who, at: Date.now(), s })); } catch (e) {} }, del() { try { localStorage.removeItem('tide.run'); } catch (e) {} } };
  G.save = () => put(JSON.stringify(G.sv)); G.load();
  G.lv = (id) => G.sv.own[id] || 0; G.hearts = (id) => { const lv = Math.max(1, G.lv(id)); return by[id].hp + (lv >= 3 ? 1 : 0) + (lv >= 7 ? 1 : 0); };
  // 每一级给什么
  G.perk = (lv) => (lv === 3 || lv === 7 ? L('多一颗心', '+1 heart') : lv === 5 ? L('特长加强', 'Trait gets stronger') : lv === 10 ? L('大招觉醒，伤害 +40%', 'Power awakens: +40% damage') : L('伤害 +6%', '+6% damage'));
  // 武器跟着人走：两把都是这个人自己的
  G.arms = () => ARMS.filter((a) => CAST.some((c) => (c.arm === a || c.arm2 === a) && G.lv(c.id)));
  G.sub = (id) => by[id].arm2;
  G.gain = (n) => { n = Math.round(n * (1 + (Z.TR ? Z.TR.v('magnet') : 0))); G.sv.star += n; const s = S(); if (s) s.star = (s.star || 0) + n; G.save(); };
  G.bossDown = (w) => { G.sv.boss[w] = (G.sv.boss[w] || 0) + 1; G.save(); };
  G.up = (id) => { const lv = G.lv(id), c = G.cost(lv); if (!lv || lv >= G.MAX || G.sv.star < c) return false; G.sv.star -= c; G.sv.own[id] = lv + 1; G.save(); if (S() && S().hero.who === id) G.dress(id, 1); return true; };
  // 没有的角色能先试玩一局
  G.choose = (id) => { if (!G.lv(id)) { if (G.sv.tried[id]) return false; G.trial = id; } else { G.trial = null; G.sv.who = id; G.save(); } G.dress(id, 1); return true; };
  G.who = () => G.trial || G.sv.who;
  // 换上角色的装备；full：顺便把心补满（开局、选人时）
  G.dress = (id, full) => { const s = S(), h = s.hero, c = by[id], b = G.hearts(id), old = h.base || h.max; h.who = id; h.arms = [c.arm, G.sub(id)]; h.ai = Math.min(h.ai || 0, 1); h.max = b + Math.max(0, h.max - old); h.base = b; if (full) h.hp = h.max; h.hp = Math.min(h.hp, h.max); h.trait = G.lv(id) >= 5 ? 2 : 1; h.pwr = 1 + 0.06 * (Math.max(1, G.lv(id)) - 1); if (Z.K) Z.K.apply(); h.nine = id === 'cat' ? h.trait : 0; h.fast = 0; h.bp = 0; h.act = null; h.wd = null; h.mag = 0; if (G.fit) G.fit(h); };
  G.is = (id) => S().hero.who === id; G.trait = () => S().hero.trait || 1; G.arm = () => { const h = S().hero; return h.arms[h.ai]; };
  G.newTide = () => { const h = S().hero; if (h.who === 'cat') h.nine = h.trait; };
  G.towerK = () => (G.is('wick') ? 1 + 0.25 * G.trait() : 1) * (1 + 0.25 * Z.K.p('tower')) * (Z.A.is('tower') ? 2 : 1); G.speed = () => (S().hero.fast > 0 ? (G.trait() > 1 ? 1.5 : 1.35) : 1);
  // 粉长猫：九命。倒下的那一刻原地弹起来，把旁边的都吓开
  G.nine = () => { const s = S(), h = s.hero; if (!(h.nine > 0)) return false; h.nine--; h.hp = Math.max(1, Math.ceil(h.max * (h.trait > 1 ? 0.75 : 0.5))); h.inv = 2.4; s.slow = 0.5; s.flash = 0.2; h.cheer = 0.7; s.late.push({ t: 0, fn: () => blast(h.x, h.y, 3.2, 18, { k: 13, up: 6, stun: 0.6, wd: 0, brk: 1 }) }); X().ring(h.x, h.y, 3.4, '#ffd08a', 0.5); X().ring(h.x, h.y, 2, '#ffffff', 0.35); fxp({ k: 'nl', x: h.x, y: h.y, t: 0, d: 1.3 }); Z.say(h.x, h.y - 1.8, L('九命！', 'Nine lives!'), '#ffd08a', 1); snd('meow'); snd('lvup'); return true; };
  // Niko：接到球 / 戳破泡泡，跑得飞快，连击也续上
  G.caught = (n) => { const s = S(), h = s.hero; if (h.who !== 'bob') return; h.fast = Math.max(h.fast || 0, n); if (s.str > 0) s.strT = Math.max(s.strT || 0, 3); };
  // Kaia：冲刺落地
  G.land = () => { const s = S(), h = s.hero; if (h.who !== 'kaia') return; const k = h.trait > 1 ? 1.5 : 1, r = 1.9 + 0.4 * k, n = blast(h.x, h.y, r, 10 * k * (h.pwr || 1), { k: 8, up: 3.6, stun: 0.3, wd: 1, c: '#ffc2d4' }); fxp({ k: 'fl', x: h.x, y: h.y, r: r + 0.3, t: 0, d: 0.42 }); snd('fluff', { em: 'strong' }); if (n) { snd('stomp', { em: 'subtle' }); s.shake = Math.max(s.shake, 3); s.stop = Math.max(s.stop, 0.04); } };
  // 第三下、重低音、满力抽射这类重招：潮刃的水浪、魔法手机的法阵都从这里来
  G.heavy = (c, q) => { const s = S(), h = s.hero; if (c == null) { c = Math.cos(h.ang); q = Math.sin(h.ang); } if (s.relics.wave) { s.shots.push({ x: h.x, y: h.y, vx: c * 7, vy: q * 7, wave: 1, t: 0, a: Math.atan2(q, c), hit: new Set() }); snd('splash'); } Z.W.rune(); };
  G.mul = () => { const s = S(), h = s.hero; let k = (h.pwr || 1) * Z.K.crit() * G.moonK(); if (h.pow > 0) { h.pow = 0; h.powT = s.t; k *= 2; X().ring(h.x, h.y, 1.5, '#8ff6ff', 0.3); } if (G.arm() !== 'sonic') k *= Z.W.beatK(); if (h.sw > 0) { h.sw = 0; k *= 1.7; h.swHit = 0.3; s.stop = Math.max(s.stop, 0.05); Z.say(h.x, h.y - 1.8, L('换手！', 'Swap!'), ARM[G.arm()].c, 1); s.stat.swap = (s.stat.swap || 0) + 1; } return k; };

  /* —— 换武器 —— 换完 1.1 秒内的第一下重七成；这个加成两秒半一次 */
  Z.swap = function () { const s = S(), h = s.hero; if (s.title || s.over || s.paused || s.pick || h.down > 0 || h.arms.length < 2) return false; h.ai ^= 1; h.wd = null; h.rush = null; h.act = null; h.atk = 0; h.combo = 0; h.comboT = 0; h.cd = Math.min(h.cd, 0.05); h.swT = 0.28; if (!(h.swc > 0)) { h.sw = 1.1; h.swc = 2.5; X().ring(h.x, h.y, 1.4, ARM[G.arm()].c, 0.35); snd('ready', { em: 'subtle' }); } snd('toggle', { dir: h.ai ? 1 : -1 }); BI.TU.sync(); return true; };

  /* —— 瞄准 —— 走着打就优先打前面的；鼠标点哪打哪附近的 */
  function aim(R, nodeR) {
    const s = S(), h = s.hero, I = Z.inp, mv = Math.hypot(I.x, I.y) > 0.3, ma = Math.atan2(I.y, I.x); let b = null, bs = 1e9;
    for (const f of s.foes) if (live(f)) { const d = dist(f, h) - f.r * 0.5; if (d > R) continue; let q = d; if (h.ax != null) q = Math.min(q, 40) * 0.3 + Math.hypot(f.x - h.ax, f.y - h.ay); else if (mv) q += Math.abs(angD(Math.atan2(f.y - h.y, f.x - h.x) - ma)) * 2.2; if (q < bs) { bs = q; b = f; } }
    if (b && h.ax != null && Math.hypot(b.x - h.ax, b.y - h.ay) > 4) b = null; // 鼠标明显指着别处，听鼠标的
    if (!b && h.ax == null) { let bd = nodeR; if (!mv) { const w = Z.wild.near(h.x + Math.cos(h.ang) * 0.7, h.y + Math.sin(h.ang) * 0.7, 0.8); if (w) { b = { x: w.x, y: w.y, r: 0.4, w: 1, hp: 0 }; bd = Math.min(bd, dist(w, h) * 0.9); } } for (const n of s.nodes) if (!n.open) { const d = dist(n, h); if (d < bd) { bd = d; b = n; } } const q = Z.R.bellNear(h, Math.min(bd, 2.4)); if (q) b = q; }
    if (b) h.ang = Math.atan2(b.y - h.y, b.x - h.x); else if (h.ax != null) h.ang = Math.atan2(h.ay - h.y, h.ax - h.x); X().face(h); return b;
  }
  // 圆形范围打一圈：敌人、石头、钟都算
  function blast(x, y, r, d, o = {}) {
    const s = S(); let n = 0; for (const f of s.foes) if (live(f)) { const q = dist(f, { x, y }) - f.r * 0.6; if (q > r) continue; const a = Math.atan2(f.y - y, f.x - x), k = (o.k || 4) * (1 - cl(q / r, 0, 1) * 0.4), c = o.crit || (o.core && q < o.core); f.sq = 0.16; Z.hurt(f, d * (c && o.core ? 1.35 : 1), { kx: Math.cos(a) * k, ky: Math.sin(a) * k, crit: c, up: o.up, w: o.w, stun: o.stun || 0, c: c ? 0 : o.c }); if (o.brk && !f.boss && !f.elite) f.wind = 0; n++; }
    for (const q of s.nodes) if (!q.open && dist(q, { x, y }) < r + 0.3) { if (o.smash) q.hp = 1; X().hitNode(q); n++; } const b = Z.R.bellNear({ x, y }, r + 0.4); if (b) { Z.R.ringBell(b.id); n++; } if (o.wd !== 0) n += Z.wild.hit(x, y, r, o.wd || 2, null); return n;
  }
  const fxp = (o) => S().fx.push(o), kick = (c, q) => { const s = S(); s.kx = Math.cos(c) * q; s.ky = Math.sin(c) * q; }, act = (k, d, v) => { S().hero.act = { k, t: 0, d, v: v || 0 }; };
  const FIRE = {
    blade: () => X().slash(G.mul()),
    fist(s, h) { if (s.shots.some((b) => b.nk === 'fist')) { h.cd = 0.05; return; } aim(8.5, 4.5); h.cd = 0.4; h.atk = 0.16; act('punch', 0.34); h.fc3 = ((h.fc3 || 0) + 1) % 3; if (!h.fc3) G.heavy(); s.shots.push({ nk: 'fist', x: h.x + Math.cos(h.ang) * 0.6, y: h.y + Math.sin(h.ang) * 0.6, a: h.ang, t: 0, st: 0, go: 0, hit: new Set(), vx: 0, vy: 0, m: G.mul(), tr: [] }); h.vx -= Math.cos(h.ang) * 3; h.vy -= Math.sin(h.ang) * 3; fxp({ k: 'mz', x: h.x + Math.cos(h.ang) * 0.7, y: h.y + Math.sin(h.ang) * 0.7, a: h.ang + Math.PI, c: '#ffd27a', t: 0, d: 0.16 }); kick(h.ang + Math.PI, 4); snd('whoosh', { em: 'strong' }); snd('thump'); },
    // 虎爪：扑上去抓三道，第三下跳起来拍
    claw(s, h) {
      h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 0.75; const v = h.combo, tg = aim(6, 2), d = tg ? dist(tg, h) - (tg.r || 0.4) : 0; if (tg && d > 0.7) { const k = Math.min(v === 2 ? 11 : 15, d * 5.2); h.vx += Math.cos(h.ang) * k; h.vy += Math.sin(h.ang) * k; h.inv = Math.max(h.inv, 0.12); }
      if (v === 2) { h.atk = 0.36; h.cd = 0.5; act('pounce', 0.5, 2); h.act.w = 0.22; h.wd = { k: 'claw', t: 0.22, v, m: G.mul() }; fxp({ k: 'gp', h, hit: 0.22, t: 0, d: 0.5 }); snd('swing', { em: 'strong' }); snd('meow', { em: 'subtle' }); return; }
      h.cd = 0.2; h.atk = 0.18; act('claw', 0.24, v); h.wd = { k: 'scr', t: 0.045, n: 2, v, m: G.mul() }; snd('swing', { em: 'subtle' });
    },
    // 耳机音波：一圈圈推出去，全穿透；踩准拍子点一下更大更疼，第四下是重低音
    sonic(s, h) {
      const tap = h.tapT != null && s.t - h.tapT < 0.2 && h.tapU !== h.tapT, on = tap && Z.W.onBeat(); h.tapU = h.tapT; h.combo = h.comboT > 0 ? (h.combo + 1) % 4 : 0; h.comboT = 0.95; const drop = h.combo === 3; aim(7, 4); const m = G.mul() * (on ? 1.6 : 1), c = Math.cos(h.ang), q = Math.sin(h.ang), B = Z.W.BEAT / 2, ph = (s.wt || 0) % B; h.cd = tap ? 0.2 : B - ph < 0.12 ? B - ph + B : B - ph; h.atk = 0.14; act('sing', 0.3, drop ? 2 : h.combo % 2);
      s.shots.push({ nk: 'sonic', x: h.x + c * 0.6, y: h.y + q * 0.6, x0: h.x, y0: h.y, a: h.ang, vx: 0, vy: 0, t: 0, R: 0.7, on, w: on || drop ? 0.85 : 0.55, m, hit: new Set() }); h.vx -= c * (on ? 2 : 0.8); h.vy -= q * (on ? 2 : 0.8); kick(h.ang + Math.PI, on ? 5 : 1.6); snd('sonic', { raw: h.combo, em: on ? 'strong' : 'normal' });
      if (on) { s.beatN = (s.beatN || 0) + 1; Z.say(h.x, h.y - 1.8, L('合拍！', 'On beat!'), '#8ff0ff', 1); X().ring(h.x, h.y, 1.6, '#8ff0ff', 0.3); X().buzz(10); }
      if (drop) { G.heavy(c, q); const n = blast(h.x, h.y, 3.3, 14 * m, { k: 10, up: 5, stun: 0.45, crit: on, brk: 1, wd: 2, c: '#b8f0ff' }); fxp({ k: 'bw', x: h.x, y: h.y, r: 3.6, t: 0, d: 0.42 }); s.shake = Math.max(s.shake, 5); s.zp = 0.035; if (n) s.stop = Math.max(s.stop, 0.06); snd('thump'); snd('boom', { em: 'subtle' }); }
    },
    // 弹弹球：踢出去，在敌人之间弹；飞回来时接住或者直接抽射，越来越重
    ball(s, h) {
      const b = s.shots.find((q) => q.nk === 'ball'); if (b) { if (b.st && dist(b, h) < 3) return kickBall(s, h, b); if (h.kk > 0) { h.cd = 0.05; return; } aim(3, 2); h.kk = 0.3; h.cd = 0.28; h.atk = 0.14; act('kick', 0.26, 1); const c = Math.cos(h.ang), q = Math.sin(h.ang), n = arc(1.9, 1.2, 8 * G.mul(), { k: 6, up: 2, stun: 0.2 }); fxp({ k: 's', c: '#c89aff', x: h.x, y: h.y, a: h.ang, R: 1.7, v: 0, t: 0, d: 0.16 }); if (n) { s.stop = Math.max(s.stop, 0.03); kick(h.ang, 4); } h.vx += c * 2; h.vy += q * 2; snd('swing'); return; }
      kickBall(s, h, null);
    },
    // 泡泡糖：吹泡泡。每第三个是大泡泡，能包住一小群
    gum(s, h) {
      h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 1.2; const big = h.combo === 2, tg = aim(8, 4.5), c = Math.cos(h.ang), q = Math.sin(h.ang), D = tg ? dist(tg, h) : h.ax != null ? cl(Math.hypot(h.ax - h.x, h.ay - h.y), 1.5, 8) : 5, v0 = cl(D * 2.3, 7, 16); h.cd = big ? 0.56 : 0.36; h.atk = 0.16; if (big) G.heavy(c, q); act('blow', big ? 0.5 : 0.34, big ? 1 : 0); s.shots.push({ nk: 'gum', big, x: h.x + c * 0.8, y: h.y + q * 0.8, a: h.ang, vx: c * v0, vy: q * v0, t: 0, m: G.mul(), sd: Math.random() * 9 }); snd('blow', { em: big ? 'strong' : 'normal' });
    },
    // 毛球流星锤：抡一圈，再反着抡一大圈，第三下砸地
    pom(s, h) {
      h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 1.05; const v = h.combo, tg = aim(5, 2), d = tg ? dist(tg, h) - (tg.r || 0.4) : 0; if (tg && d > 1.4) { const k = Math.min(9, (d - 0.8) * 4.5); h.vx += Math.cos(h.ang) * k; h.vy += Math.sin(h.ang) * k; }
      if (v === 2) { h.atk = 0.44; h.cd = 0.62; act('smash', 0.56, 2); h.act.w = 0.28; h.wd = { k: 'pom', t: 0.28, v, m: G.mul() }; snd('swing', { em: 'strong' }); return; }
      h.cd = v ? 0.4 : 0.36; h.atk = 0.2; act('spin', v ? 0.42 : 0.38, v); h.wd = { k: 'spin', t: 0.06, n: 2, v, m: G.mul(), hit: new Set() }; fxp({ k: 'pw', h, v, R: v ? 3.1 : 2.6, a: h.ang, D: v ? 0.42 : 0.38, t: 0, d: v ? 0.44 : 0.4 }); snd('whoosh', { em: 'subtle' }); snd('swing', { em: 'strong' });
    },
    // 书包火箭：一排铅笔蹿上天，自己找目标扎下来
    rocket(s, h) {
      if (h.rel > 0) { h.cd = 0.05; return; } h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 2; const v = h.combo, n = v === 2 ? 9 : 4, tg = aim(10, 4.5), c = Math.cos(h.ang), q = Math.sin(h.ang), m = G.mul(), P = tg ? { x: tg.x, y: tg.y } : h.ax != null ? { x: h.ax, y: h.ay } : { x: h.x + c * 5.5, y: h.y + q * 5.5 }, D = Math.hypot(P.x - h.x, P.y - h.y); if (D > 10) { P.x = h.x + (P.x - h.x) / D * 10; P.y = h.y + (P.y - h.y) / D * 10; }
      const L0 = s.foes.filter((f) => live(f) && dist(f, h) < 10.5).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y)).slice(0, n); h.cd = v === 2 ? 0.9 : 0.62; h.atk = 0.22; act('launch', v === 2 ? 0.6 : 0.42, v);
      for (let i = 0; i < n; i++) { const f = L0.length && (tg && tg.hp > 0 || !tg) ? L0[i % L0.length] : null, o = i ? 0.9 : 0, x = f ? f.x : P.x + rnd(-o, o), y = f ? f.y : P.y + rnd(-o, o), e = Math.hypot(x - h.x, y - h.y); s.shots.push({ nk: 'pen', x: h.x, y: h.y, x0: h.x - c * 0.35, y0: h.y - q * 0.35, x1: x, y1: y, f, ox: rnd(-0.35, 0.35), oy: rnd(-0.35, 0.35), side: (i - (n - 1) / 2) * 0.55, a: h.ang, vx: 0, vy: 0, t: -i * 0.055, T: 0.46 + e * 0.028, m, i }); }
      if (v === 2) { h.rel = 0.5; s.zp = 0.03; G.heavy(c, q); } h.vx -= c * 2; h.vy -= q * 2; snd('door', { em: 'subtle' }); s.shake = Math.max(s.shake, 2);
    },
  };
  // 面前一片扇形打一圈，敌人、石头、钟、草都算
  function arc(R, w, d, o) {
    const s = S(), h = s.hero, c = Math.cos(h.ang), q = Math.sin(h.ang), off = (p) => Math.abs(angD(Math.atan2(p.y - h.y, p.x - h.x) - h.ang)); let n = 0;
    for (const f of s.foes) if (live(f)) { const D = dist(f, h) - f.r; if (D > R || (off(f) > w && D > 0.45)) continue; f.sq = 0.16; fxp({ k: 'i', x: f.x - c * f.r * 0.5, y: f.y - q * f.r * 0.5 - 0.35, a: h.ang, big: o.big, t: 0, d: 0.15 }); Z.hurt(f, d, { kx: c * o.k, ky: q * o.k, up: o.up || 0, crit: o.crit, c: o.c, stun: o.stun || (f.k === 'jelly' ? 0.14 : 0) }); n++; }
    if (o.wd !== 0) { for (const p of s.nodes) if (!p.open && dist(p, h) < R + 0.35 && off(p) < w) { X().hitNode(p); n++; } const b = Z.R.bellNear(h, R + 0.5); if (b && off(b) < w) { Z.R.ringBell(b.id); n++; } n += Z.wild.hit(h.x, h.y, R - 0.1, o.wd || 1, h.ang, w); } return n;
  }
  function kickBall(s, h, b) {
    const vol = !!b, pw = vol ? Math.min(4, (b.pw || 0) + 1) : h.bpT > 0 ? Math.min(4, h.bp || 0) : 0; aim(9.5, 4.5); const m = G.mul(); if (b) b.t = 99; h.cd = 0.24; h.atk = 0.16; act('kick', 0.3, vol ? 2 : 0); h.kk = 0.3; const c = Math.cos(h.ang), q = Math.sin(h.ang);
    s.late.push({ t: 0, fn: () => s.shots.push({ nk: 'ball', x: h.x + c * 0.6, y: h.y + q * 0.6, a: h.ang, vx: 0, vy: 0, t: 0, st: 0, go: 0, n: 0, pw, m, last: null, tr: [] }) }); h.bp = 0; h.bpT = 0; if (vol) { G.heavy(c, q); G.caught(1.6); X().ring(h.x, h.y, 1.5, '#d8b0ff', 0.3); Z.say(h.x, h.y - 1.8, pw >= 4 ? L('满力抽射！', 'Full power!') : L('抽射 ×', 'Volley ×') + pw, '#d8b0ff', 1); snd('star', { em: 'subtle' }); }
    fxp({ k: 'mz', x: h.x + c * 0.7, y: h.y + q * 0.7, a: h.ang, c: '#d8a8ff', t: 0, d: 0.14 }); kick(h.ang, 3 + pw * 1.5); snd('bop', { raw: pw, em: 'strong' }); snd('thump', { em: pw > 1 ? 'normal' : 'subtle' }); X().buzz(6 + pw * 3);
  }
  // 泡泡：把敌人包起来；戳破就炸，旁边的泡泡一个接一个跟着炸
  G.bub = (f, d, big) => { if (f.boss || !live(f)) return; f.bub = f.elite ? 1.1 : 2.6; f.bubD = d; f.bubB = big; f.stun = Math.max(f.stun, 0.3); f.wind = 0; snd('bubble'); };
  G.pop = (f, k) => { if (!(f.bub > 0)) return; f.bub = 0; const d = (f.bubD || 20) * (k || 1), big = f.bubB; S().late.push({ t: 0.05, fn: () => { const s = S(), x = f.x, y = f.y, r = big ? 2.5 : 2; f.hov = 0; fxp({ k: 'pp', x, y, r, t: 0, d: 0.42 }); snd('pop', { em: big ? 'strong' : 'normal' }); s.shake = Math.max(s.shake, 3); s.stop = Math.max(s.stop, 0.035); G.caught(1.2); for (const e of s.foes) if (live(e) && dist(e, { x, y }) < r + e.r * 0.5) { const a = e === f ? Math.random() * 6.28 : Math.atan2(e.y - y, e.x - x); Z.hurt(e, d * (e === f ? 1 : 0.6), { kx: Math.cos(a) * 6, ky: Math.sin(a) * 6, up: 5, stun: 0.35, crit: e === f, c: '#ffb0e0' }); } Z.wild.hit(x, y, r * 0.8, 2, null); } }); };
  G.fire = function () { const s = S(), h = s.hero; h.buf = 0; FIRE[G.arm()](s, h); h.cd *= G.haste(); };

  /* —— 每一步 —— */
  G.step = function (dt) {
    const s = S(), h = s.hero; h.sw = (h.sw || 0) - dt; h.swc = (h.swc || 0) - dt; h.swT = (h.swT || 0) - dt; h.swHit = (h.swHit || 0) - dt; h.rel = (h.rel || 0) - dt; h.kk = (h.kk || 0) - dt; h.fast = (h.fast || 0) - dt; h.bpT = (h.bpT || 0) - dt; if (h.act && (h.act.t += dt) > h.act.d) h.act = null;
    if (h.fast > 0 && Math.random() < dt * 22 && h.moving) fxp({ k: 'g', x: h.x, y: h.y, dir: h.dir, ang: h.ang, t: 0, d: 0.2 });
    if (h.wd && (h.dash > 0 || h.down > 0)) h.wd = null; // 冲刺能取消起手
    if (h.wd && (h.wd.t -= dt) <= 0) { const w = h.wd; WD[w.k](s, h, w, Math.cos(h.ang), Math.sin(h.ang)); if (h.wd === w && !(w.n > 0 && w.t > 0)) h.wd = null; }
  };
  // 出手有前摇的几招：到点了才算伤害
  const WD = {
    scr(s, h, w, c, q) { const f0 = w.n === 2, n = arc(2.05, 1.35, (f0 ? 8 : 4) * w.m, { k: f0 ? 3 : 4, big: 0, stun: 0.12, wd: f0 ? 1 : 0, c: f0 ? 0 : '#ffd08a' }); fxp({ k: 'cw', x: h.x + c * 1.15, y: h.y + q * 1.15, a: h.ang, v: w.v ^ (f0 ? 0 : 1), r: 1.25, t: 0, d: 0.24 }); if (n) { s.stop = Math.max(s.stop, 0.03); kick(h.ang, 4); if (f0 && h.swHit > 0) X().ring(h.x + c, h.y + q, 2, '#fff2b0', 0.35); } snd('scratch', { dir: w.v ? 1 : -1, em: f0 ? 'normal' : 'subtle' }); if (--w.n) w.t = 0.08; },
    claw(s, h, w, c, q) { const x = h.x + c * 1.35, y = h.y + q * 1.35, r = 2.6, n = blast(x, y, r, 30 * w.m, { k: 10, up: 7.5, stun: 0.6, crit: 1, brk: 1, smash: 1, wd: 3, w: 'heavy' }); fxp({ k: 'tp', x, y, r: 2.1, a: h.ang, t: 0, d: 0.62 }); fxp({ k: 'dc', x, y, r: 1.4, c: 0, t: 0, d: 5 }); Z.puff(x, y, M.depthAt(x, y) > 0.1 ? '#d8f6ff' : '#e8d8b8', 16, 1.5); slam(s, h, n, 7, x, y, r, c, q); snd('roar', { em: 'subtle' }); },
    spin(s, h, w, c, q) { const R = w.v ? 3.05 : 2.55; let n = 0; for (const f of s.foes) if (live(f) && !w.hit.has(f)) { const D = dist(f, h) - f.r; if (D > R) continue; w.hit.add(f); const a = Math.atan2(f.y - h.y, f.x - h.x), k = w.v ? 9 : 5.5; f.sq = 0.16; fxp({ k: 'i', x: f.x, y: f.y - 0.35, a: a + 1.2, big: w.v, t: 0, d: 0.16 }); Z.hurt(f, (w.v ? 16 : 13) * w.m, { kx: Math.cos(a) * k, ky: Math.sin(a) * k, up: w.v ? 4 : 1.6, stun: w.v ? 0.3 : 0.2, crit: w.m > 1.6 }); n++; }
      if (w.n === 2) { for (const p of s.nodes) if (!p.open && dist(p, h) < R + 0.2) { X().hitNode(p); n++; } const b = Z.R.bellNear(h, R); if (b) { Z.R.ringBell(b.id); n++; } n += Z.wild.hit(h.x, h.y, R - 0.2, 2, null); } if (n) { s.stop = Math.max(s.stop, 0.05); s.shake = Math.max(s.shake, 2.5); kick(h.ang, 5); snd('fluff', { em: 'strong' }); X().buzz(8); } if (--w.n) w.t = 0.13; },
    pom(s, h, w, c, q) { const x = h.x + c * 1.7, y = h.y + q * 1.7, r = 3, n = blast(x, y, r, 38 * w.m, { k: 10, up: 8, stun: 0.75, crit: 1, brk: 1, smash: 1, wd: 3, w: 'heavy' }); fxp({ k: 'gs', x, y, r: r + 0.3, big: 1, a: h.ang, t: 0, d: 0.6 }); fxp({ k: 'fl', x, y, r: 2.6, t: 0, d: 0.6 }); fxp({ k: 'dc', x, y, r: 1.7, c: 0, t: 0, d: 5 }); Z.puff(x, y, '#ffd0de', 18, 1.7); slam(s, h, n, 9, x, y, r, c, q); snd('fluff', { em: 'strong' }); },
  };
  const slam = (s, h, n, sh, x, y, r, c, q) => { s.zp = Math.max(s.zp || 0, 0.055); if (h.swHit > 0) X().ring(x, y, r + 1, '#fff2b0', 0.4); s.shake = Math.max(s.shake, sh); if (n) { s.stop = Math.max(s.stop, 0.11); kick(h.ang, 11); X().buzz(22); } snd('stomp'); snd('thump'); snd('boom', { em: 'subtle' }); G.heavy(c, q); };
  // 弹道：返回 true 表示还在飞
  G.shot = function (b, dt) {
    const s = S(), h = s.hero;
    if (b.nk) return NK[b.nk](b, dt, s, h);
    return null;
  };
  // 碰到了谁：敌人、材料、钟、树
  const touch = (b, r) => { for (const f of S().foes) if (live(f) && !(b.hit && b.hit.has(f)) && Math.hypot(f.x - b.x, f.y - (f.boss ? 0.6 : 0) - b.y) < f.r + r) return f; return null; }, trail = (b, dt, n) => { if ((b.tt = (b.tt || 0) - dt) <= 0) { b.tt = 0.018; b.tr.push([b.x, b.y]); if (b.tr.length > n) b.tr.shift(); } };
  const solid = (b) => { const s = S(); for (const o of s.nodes) if (!o.open && dist(o, b) < 0.65) { X().hitNode(o); return true; } const q = Z.R.bellNear(b, 0.9); if (q) { Z.R.ringBell(q.id); return true; } return false; };
  const NK = {
    // 飞拳：推着一串敌人往前冲，到头炸一下，再飞回手上
    fist(b, dt, s, h) {
      const sp = b.st ? 25 : 21; if (b.st) b.a += angD(Math.atan2(h.y - b.y, h.x - b.x) - b.a) * Math.min(1, dt * 16); const c = Math.cos(b.a), q = Math.sin(b.a), wall = !M.inb(Math.floor(b.x + c * 0.5), Math.floor(b.y + q * 0.5)) || M.k[M.idx(Math.floor(b.x + c * 0.5), Math.floor(b.y + q * 0.5))] === 4; b.x += c * sp * dt; b.y += q * sp * dt; b.go += sp * dt; trail(b, dt, 8);
      for (const f of s.foes) if (live(f) && !b.hit.has(f) && Math.hypot(f.x - b.x, f.y - (f.boss ? 0.6 : 0) - b.y) < f.r + 0.62) { b.hit.add(f); f.sq = 0.2; fxp({ k: 'i', x: f.x, y: f.y - 0.35, a: b.a, big: !b.st, t: 0, d: 0.2 }); Z.hurt(f, (b.st ? 6 : 13) * b.m, { kx: c * (b.st ? 3 : 13), ky: q * (b.st ? 3 : 13), up: b.st ? 2 : 2.6, crit: b.m > 1.6, stun: b.st ? 0.1 : 0.4 }); s.stop = Math.max(s.stop, b.st ? 0.02 : 0.05); if (!b.st) { kick(b.a, 6); b.go += 0.7; } }
      const w = Z.wild.near(b.x, b.y, 0.35); if (w && b.wh !== w) { b.wh = w; Z.wild.dmg(w, 3, b.a); if (Z.wild.TREE[w.k]) b.go += 3; }
      if (!b.st && (b.go > 7.2 || wall || solid(b))) { b.st = 1; b.hit.clear(); blast(b.x, b.y, 1.7, 12 * b.m, { k: 7, up: 5, stun: 0.3, brk: 1 }); fxp({ k: 'gs', x: b.x, y: b.y, r: 1.9, a: b.a, t: 0, d: 0.36 }); s.shake = Math.max(s.shake, 4); snd('boom', { em: 'subtle' }); snd('thump'); }
      if (b.st && (dist(b, h) < 0.7 || b.t > 2.6)) { h.vx += c * 2.4; h.vy += q * 2.4; h.act = null; snd('place'); h.cd = Math.min(h.cd, 0.06); return false; } return h.down <= 0;
    },
    // 音波：一道弧推出去，扫到谁打谁，全穿透
    sonic(b, dt, s) {
      const R0 = b.R; b.R += (b.on ? 15 : 13) * dt; const Rm = b.on ? 7.6 : 6.4; b.x = b.x0 + Math.cos(b.a) * b.R; b.y = b.y0 + Math.sin(b.a) * b.R; const inA = (p) => Math.abs(angD(Math.atan2(p.y - b.y0, p.x - b.x0) - b.a)) < b.w;
      for (const f of s.foes) if (live(f) && !b.hit.has(f)) { const D = Math.hypot(f.x - b.x0, f.y - (f.boss ? 0.6 : 0) - b.y0); if (D - f.r > b.R || D + f.r < R0 - 0.4 || (!inA(f) && D > 1.2)) continue; b.hit.add(f); const a = Math.atan2(f.y - b.y0, f.x - b.x0), k = b.on ? 6 : 2.4; f.sq = 0.12; Z.hurt(f, 7.5 * b.m, { kx: Math.cos(a) * k, ky: Math.sin(a) * k, up: b.on ? 2.6 : 0, crit: b.on, stun: b.on ? 0.25 : (Z.KIN[f.k] || 0).hv >= 1 ? 0.1 : 0.04, c: '#a8ecff' }); fxp({ k: 'i', x: f.x, y: f.y - 0.35, a, big: b.on, t: 0, d: 0.13 }); s.stop = Math.max(s.stop, b.on ? 0.03 : 0.012); }
      if (!b.nh) { for (const o of s.nodes) if (!o.open && !b.hit.has(o) && Math.abs(Math.hypot(o.x - b.x0, o.y - b.y0) - b.R) < 0.5 && inA(o)) { b.hit.add(o); X().hitNode(o); } const q = Z.R.bellNear(b, 1.2); if (q) { Z.R.ringBell(q.id); b.nh = 1; } } if ((b.ct = (b.ct || 0) - dt) <= 0) { b.ct = 0.09; for (const j of [-0.5, 0, 0.5]) { const a = b.a + j * b.w * 1.3, x = b.x0 + Math.cos(a) * b.R, y = b.y0 + Math.sin(a) * b.R; Z.wild.cut(x, y, 0.7); if (!b.wh || b.on) { const w = Z.wild.near(x, y, 0.3); if (w && b.wl !== w) { b.wl = w; b.wh = 1; Z.wild.dmg(w, b.on ? 2 : 1, a); } } } } return b.R < Rm;
    },
    // 弹弹球：打到谁就弹向下一个，弹完飞回脚下
    ball(b, dt, s, h) {
      const heavy = b.pw || 0, sp = (b.st ? 17 : 19) + heavy * 1.5, max = 4 + heavy; if (b.st) b.a += angD(Math.atan2(h.y - b.y, h.x - b.x) - b.a) * Math.min(1, dt * 12); else if (b.tg) { if (!live(b.tg)) b.tg = null; else b.a += angD(Math.atan2(b.tg.y - b.y, b.tg.x - b.x) - b.a) * Math.min(1, dt * 18); }
      const c = Math.cos(b.a), q = Math.sin(b.a), nx = b.x + c * 0.4, ny = b.y + q * 0.4, wall = !M.inb(Math.floor(nx), Math.floor(ny)) || M.k[M.idx(Math.floor(nx), Math.floor(ny))] === 4; b.x += c * sp * dt; b.y += q * sp * dt; b.go += sp * dt; trail(b, dt, 9);
      const back = () => { b.st = 1; b.tg = null; b.last = null; b.go = 0; }, next = (from) => { let g = null, bd = 6.5; for (const e of s.foes) if (live(e) && e !== from) { const D = dist(e, b) + (b.seen && b.seen.has(e) ? 3 : 0); if (D < bd) { bd = D; g = e; } } return g; };
      for (const f of s.foes) if (live(f) && f !== b.last && Math.hypot(f.x - b.x, f.y - (f.boss ? 0.6 : 0) - b.y) < f.r + 0.38) { b.last = f; (b.seen = b.seen || new Set()).add(f); f.sq = 0.2; fxp({ k: 'i', x: f.x, y: f.y - 0.35, a: b.a, big: heavy > 1, t: 0, d: 0.18 }); X().ring(b.x, b.y, 0.9 + heavy * 0.15, '#e0c0ff', 0.2); const D = (b.st ? 5 : 10) * (1 + heavy * 0.2) * b.m, k = b.st ? 3 : 5.5 + heavy; Z.hurt(f, D, { kx: c * k, ky: q * k, up: 1.5 + heavy * 0.7, stun: 0.2, crit: heavy > 1 }); s.stop = Math.max(s.stop, 0.022 + heavy * 0.006); snd('bop', { raw: Math.min(8, b.n), em: 'normal' }); if (heavy > 1) { s.shake = Math.max(s.shake, heavy); if (heavy > 3) blast(b.x, b.y, 1.5, 6 * b.m, { k: 5, up: 3, wd: 0 }); } if (!b.st) { b.n++; b.go = 0; if (b.n >= max) back(); else { b.tg = next(f); if (b.tg) b.a = Math.atan2(b.tg.y - b.y, b.tg.x - b.x); else back(); } } break; }
      if (!b.st) { const w = Z.wild.near(b.x, b.y, 0.2); if (w && b.wh !== w) { b.wh = w; Z.wild.dmg(w, heavy > 1 ? 3 : 2, b.a); snd('bop', { raw: 1, em: 'subtle' }); back(); } else if (b.go > 8 || wall || solid(b)) back(); } if ((b.ct = (b.ct || 0) - dt) <= 0) { b.ct = 0.05; Z.wild.cut(b.x, b.y, 0.5); } if (h.down > 0) return false;
      if (b.st && (dist(b, h) < 0.8 || b.t > 6)) { h.bp = Math.min(4, heavy + (b.n ? 1 : 0)); h.bpT = 2.6; G.caught(1.6); snd('place'); snd('bop', { raw: 0, em: 'subtle' }); h.cd = Math.min(h.cd, 0.04); return false; } return true;
    },
    // 泡泡：慢慢飘，碰到谁包住谁
    gum(b, dt, s) {
      const e = Math.pow(0.16, dt), r = b.big ? 0.85 : 0.45; b.vx *= e; b.vy *= e; b.x += b.vx * dt; b.y += b.vy * dt; const f = touch(b, r * 0.8), life = b.big ? 1.9 : 1.5, d = (b.big ? 25 : 21) * b.m, burst = (k) => { fxp({ k: 'pp', x: b.x, y: b.y, r: b.big ? 2.2 : 1.6, t: 0, d: 0.36 }); snd('pop', { em: 'subtle' }); blast(b.x, b.y, b.big ? 2.1 : 1.5, d * k, { k: 5, up: 4, stun: 0.25, c: '#ffb0e0' }); return false; };
      if (f) { if (f.bub > 0) { G.pop(f); return burst(0.6); } if (f.boss) return burst(1); G.bub(f, d, b.big); if (b.big) for (const q of s.foes) if (q !== f && live(q) && !(q.bub > 0) && dist(q, b) < 1.9) G.bub(q, d * 0.8); Z.hurt(f, 5 * b.m, { soft: 1, c: '#ffc0e8' }); return false; }
      if (b.t > 0.1) { if (solid(b)) return burst(0.6); const w = Z.wild.near(b.x, b.y, 0.05); if (w) { Z.wild.dmg(w, 2, b.a); return burst(0.6); } } return b.t < life ? true : burst(0.8);
    },
    // 铅笔火箭：先蹿起来，再一头扎下去
    pen(b, dt, s) {
      if (b.t < 0) return true; if (!b.go) { b.go = 1; snd('pencil', { em: b.i ? 'subtle' : 'normal' }); if (!(b.i % 4)) fxp({ k: 'mz', x: b.x0, y: b.y0, a: b.a + Math.PI, c: '#ffd27a', t: 0, d: 0.14 }); } if (b.f && live(b.f)) { b.x1 = b.f.x + b.ox; b.y1 = b.f.y + b.oy; } const k = Math.min(1, b.t / b.T), z = Math.sin(k * Math.PI) * b.side; b.x = b.x0 + (b.x1 - b.x0) * k - Math.sin(b.a) * z; b.y = b.y0 + (b.y1 - b.y0) * k + Math.cos(b.a) * z; if (k < 1) return true;
      const n = blast(b.x1, b.y1, 1.15, 8.5 * b.m, { k: 4.5, up: 3.4, stun: 0.18, wd: 1 }); fxp({ k: 'pb', x: b.x1, y: b.y1, r: 1.25, v: b.i, wet: M.depthAt(b.x1, b.y1) > 0.12, t: 0, d: 0.36 }); s.shake = Math.max(s.shake, 2); if (n) s.stop = Math.max(s.stop, 0.014); snd('boom', { em: 'subtle' }); return false;
    },
  };
  G._ = { FIRE, WD, NK, aim, blast, arc, act, fxp, kick, slam, touch, trail, solid }; // 给 heroes.js 接着加
})();
