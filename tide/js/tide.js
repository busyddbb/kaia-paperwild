/* 界潮 — 玩法
   退潮：海滩露出来，去捡材料、布置防线。
   涨潮：暗潮从三面铺开过来扑灯。每一潮有一只头目，打赢它会掉一颗蛋，退潮时在月亮旁边孵出伙伴。 */
(function () {
  const BI = window.BI, M = BI.TM, MW = M.MW, T = M.T;
  const Z = (BI.Z = {}), V = () => BI.TV, U = () => BI.TU;
  const snd = (n, o) => BI.A && BI.A.play(n, o), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  Z.lang = 'zh'; const L = (Z.L = (z, e) => (Z.lang === 'en' ? e : z));

  const LOW = 0.9; Z.HIGH = (n) => (n === 1 ? 1.98 : n === 2 ? 2.44 : n % 3 === 0 ? 2.62 : n % 3 === 1 ? 2.2 : 2.46);
  const DUR = { low: 68, rise: 13, high: 75, fall: 6 };
  Z.TOOLS = [
    { id: 'dyke', n: ['堤坝', 'Dyke'], c: { stone: 1 }, hp: 60, d: ['挡住水和敌人，围起来的地方涨潮也是干的', 'Holds back water and foes. What it encloses stays dry'] },
    { id: 'ditch', n: ['水渠', 'Canal'], c: { stone: 1 }, hp: 1, d: ['涨潮时把水引进来，敌人会顺着水走', 'Leads the tide inland. Foes follow the water'] },
    { id: 'pylon', n: ['电桩', 'Zap post'], s: ['电桩', 'Zapper'], c: { stone: 2, crystal: 3 }, hp: 45, d: ['电到旁边相连的整片水面', 'Shocks all the water connected to it'] },
    { id: 'statue', n: ['守望石像', 'Sentinel'], s: ['石像', 'Sentry'], c: { stone: 5, crystal: 1 }, hp: 70, d: ['会射箭；放在草丘上射得更远', 'Shoots arrows. Reaches further from a grassy knoll'] },
    { id: 'plot', n: ['锄头', 'Hoe'], c: { fruit: 1 }, hp: 1, d: ['荒地清干净以后，划一遍翻土，再划一遍播种；潮水淹过的泥长得快一倍', 'Clear wild ground, drag once to till, again to sow. Soil the tide has covered grows twice as fast'] },
  ];
  Z.RANGE = { statue: 7, hill: 10.5, pylon: 6, reach: 16 }; // 石像、草丘上的石像、电桩、手能伸多远
  Z.TOOL = {}; Z.TOOLS.forEach((t) => (Z.TOOL[t.id] = t));
  Z.KIN = {
    jelly: { n: ['灯灯水母', 'Lampjelly'], hp: 18, w: 2.5, l: 1.15, core: 3, r: 0.4, job: ['跟着你放电，水里的敌人一起电', 'Follows you and shocks foes in water'] },
    crab: { n: ['钳钳蟹', 'Snipcrab'], hp: 30, w: 3, l: 1.75, core: 4, r: 0.45, job: ['退潮帮你捡材料，涨潮帮你打', 'Gathers at low tide, fights at high tide'] },
    turt: { n: ['石碑龟', 'Runeback'], hp: 75, w: 1.8, l: 0.95, core: 8, r: 0.6, job: ['涨潮守在路口，把敌人引过去', 'Guards the path and draws foes at high tide'] },
  };
  Z.RELICS = [
    { id: 'statue', g: 0, n: ['双眼石像', 'Twin gaze'], d: ['守望石像一次射两箭', 'Sentinels fire two arrows'] },
    { id: 'wave', g: 0, n: ['潮汐刀', 'Tide blade'], d: ['第三刀推出一道水浪，击退一片', 'Your third slash sends out a wave'] },
    { id: 'lamp', g: 0, n: ['月光石', 'Moonstone'], d: ['月光更宽，照到的敌人烧得更疼', 'Wider moonbeams that burn far hotter'] },
    { id: 'arc', g: 1, n: ['超导线圈', 'Superconductor'], d: ['电桩传得更远，伤害 +50%', 'Zap posts reach further, +50% damage'] },
    { id: 'dash', g: 1, n: ['电鳗靴', 'Eel boots'], d: ['在水里冲刺会放电', 'Dashing through water discharges it'] },
    { id: 'magnet', g: 1, n: ['磁力手套', 'Magnet glove'], d: ['东西自己飞过来，每样多捡 1 个', 'Loot flies to you, +1 of each'] },
    { id: 'farm', g: 2, n: ['肥沃淤泥', 'Rich silt'], d: ['菜地每次多收 2 颗果子', 'Plots give 2 more fruit'] },
    { id: 'kin', g: 2, n: ['海的朋友', 'Sea friend'], d: ['伙伴更能打，孵出来直接多 1 级', 'Friends hit harder and hatch one level higher'] },
    { id: 'shell', g: 2, n: ['珍珠护壳', 'Pearl shell'], d: ['多 2 颗心，月亮补 40', '+2 hearts, mends the moon by 40'] },
  ];

  // 没有难度选项：游戏自己看你打得怎么样，悄悄加一点或者减一点
  const DF = () => { const f = S && S.flow || 1; return { c: f, hp: 0.55 + 0.45 * f, core: 0.5 + 0.5 * f, hearts: 5 }; }, ease = () => 1 - 0.15 * Math.min(2, S.ease || 0); // 输过的这一潮，敌人会少一点
  let S = null; const props = (Z.props = new Uint8Array(MW * M.MH));
  const block = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (M.inb(x + i, y + j)) props[M.idx(x + i, y + j)] = 1; };
  const tileOf = (e) => M.idx(clamp(Math.floor(e.x), 0, MW - 1), clamp(Math.floor(e.y), 0, M.MH - 1));

  const CORNER = [[0, 0], [0.99, 0], [0, 0.99], [0.99, 0.99]];
  function scenery() { // 主景占的格子、树、钟
    props.fill(0); const bk = (x, y) => M.BLOCKS.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h); if (!M.TREES) M.trees((x, y) => bk(x, y) || CORNER.some(([i, j]) => bk(x + i * 2 - 1 | 0, y + j * 2 - 1 | 0)));
    M.BLOCKS.forEach(([x, y, w, h]) => block(x, y, w, h)); for (const t of M.TREES) if (t.b) block(Math.floor(t.x), Math.floor(t.z), 1, 1); for (const id in M.PLACE) { const q = M.PLACE[id].bell; block(Math.floor(q[0]), Math.floor(q[1]), 1, 1); }
  }

  Z.new = function () {
    M.B.fill(null); M.gen(); scenery();
    const w0 = Z.first || 'old', me = Z.G.who(); S = Z.S = { world: w0, pow: { [w0]: 1 }, order: [w0], en: 30, ult: null, late: [], pcd: {}, flow: 1, t: 0, n: 1, phase: 'low', pt: -20, L: LOW, core: 100, coreMax: 100, lv: 1, xp: 0, lvq: 0, perk: {}, res: { stone: 8, crystal: 4, fruit: 2 }, relics: {}, egg: null, foes: [], pets: [], nodes: [], drops: [], shots: [], fx: [], tele: [], queue: [], beam: 0, tool: null, tut: 0, clockOn: true, over: null, stat: { ko: 0, kin: 0, combo: 0, shock: 0 }, shake: 0, stop: 0, flash: 0 }; Z.R.reset();
    S.hero = { x: M.CX, y: M.CY + 3.6, vx: 0, vy: 0, dir: 0, ang: Math.PI / 2, hp: DF().hearts, max: DF().hearts, inv: 0, atk: 0, combo: 0, comboT: 0, cd: 0, dash: 0, dashCd: 0, down: 0, wt: 0, buf: 0 }; Z.G.dress(me, 1);
    Z.wild.reset(); M.snap(S.L); lowTide(); plan(); strew(); Z.S.title = true; refresh();
    snapS();
  };
  const refresh = () => { predict(); M.route(props); if (V()) V().dirty = true; };
  // 预告：涨潮以后水到哪里、敌人走哪条路
  const pc = new Uint8Array(MW * M.MH), pd = new Float32Array(MW * M.MH);
  function predict() { M.flood(Z.HIGH(S.n), pc); M.route(props, pc, pd); Z.pc = pc; S.paths = (S.ent || []).map((e) => { if (e.fly) return Z.H.line(e); let { x, y } = e; const out = []; let i = M.idx(Math.floor(x), Math.floor(y)); for (let k = 0; k < 160 && i >= 0; k++) { out.push([(i % MW) + 0.5, ((i / MW) | 0) + 0.5]); if (pd[i] < 3) break; i = M.next(i, props, pd); } return out; }); }
  // 敌人从水道的海口进来；j（−13…13）是左右错开多少
  const edge = (a, j) => { const l = M.lane(a), [x, y] = l.sea, c = l.c, dx = c[4][0] - c[0][0], dy = c[4][1] - c[0][1], d = Math.hypot(dx, dy), o = j / 13 * 8.5; return [clamp(x - dy / d * o, 1.2, MW - 1.2), clamp(y + dx / d * o, 1.2, M.MH - 1.2)]; };
  Z.edge = edge;

  function plan() { // 退潮一开始就决定好：下一次涨潮从哪边来、来多少
    const n = S.n, a0 = M.PLACE[S.world].lane, N = Math.round((n === 1 ? 14 : n === 2 ? 40 : n === 3 ? 56 : 36 + n * 8) * DF().c * ease()); S.sides = [a0]; S.boss = null; S.bossDue = n % 3 === 0;
    // 每一潮一只头目，抱着一颗偷来的蛋：先给还没有的那种，都有了就给等级最低的那只
    { const no = ['jelly', 'crab', 'turt'].filter((k) => !S.pets.some((p) => p.k === k) && !(S.egg && S.egg.k === k)); S.eggK = no.length ? no[(Math.random() * no.length) | 0] : S.pets.slice().sort((a, b) => a.lv - b.lv)[0].k; } M.route(props); S.queue = Z.H.plan(n, N); if (S.bossDue) S.queue.push({ k: 'boss', a: a0, t: 7 }); S.queue.sort((a, b) => a.t - b.t); S.count = S.queue.length;
  }

  function lowTide() {
    Z.wild.regrow(); S.wd = []; S.nodes = S.nodes.filter((n) => n.k === 'chest' && !n.open); const free = (x, y) => { const i = M.idx(Math.floor(x), Math.floor(y)); return M.inb(Math.floor(x), Math.floor(y)) && !props[i] && !M.B[i] && M.k[i] === 0 && M.h[i] > LOW + 0.03 && !S.nodes.some((o) => Math.hypot(o.x - x, o.y - y) < 1.1); };
    const put = (k, n, cx, cy, r, hp) => { for (let i = 0, g = 0; i < n && g < 500; g++) { const a = rnd(0, 6.283), d = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8; if (!free(x, y)) continue; S.nodes.push({ k, x, y, hp, v: i % (k === 'crystal' ? 3 : 2), hit: 0, r: 0.45 }); i++; } };
    const P = M.PLACE, C = (id, dx, dy) => [P[id].c[0] + dx, P[id].c[1] + dy]; // 材料散在整片海滩上：晶石在坠星坑和水闸外面多一些，宝箱在沉船、鲸骨和遗迹脚下
    put('crystal', 4, ...C('alien', 2, 6), 4.5, 2); put('crystal', 4, ...C('tech', -2, 7), 4.5, 2); put('crystal', 4, 36, 41, 7, 2); const box = [[43, 53, 3.6], [17.6, 35, 3.6], [...C('xian', 0, 6), 3], [...C('magic', 1, 6), 3], [...C('old', -4, 5), 3], [...C('city', 4, 5), 3], [...C('alien', -1, 6), 3], [...C('tech', 3, 6), 3]]; const cs = S.n === 1 ? [[38.5, 45, 3]] : [box[S.n % 2], box[2 + (S.n * 3) % 6]]; cs.forEach((q) => put('chest', 1, ...q, 2));
    put('stone', 5, 36, 39, 5, 2); put('stone', 6, 36, 44, 10, 2); put('stone', 6, 51, 31, 8, 2); put('stone', 6, 21, 31, 8, 2); put('stone', 4, M.CX, 34, 22, 2);
    for (let g = 0, i = 0; i < 5 && g < 400; g++) { const x = M.CX + rnd(-12, 12), y = M.CY + rnd(-6, 11), t = M.idx(Math.floor(x), Math.floor(y)); if ((M.k[t] !== 2 && M.k[t] !== 3) || Math.hypot(x - M.CX, y - M.CY) < 7.5 || Z.F.at(t) || props[t] || props[t + MW] || props[t - MW] || M.B[t] || M.onRamp(x, y, 1) || S.nodes.some((o) => Math.hypot(o.x - x, o.y - y) < 1.5)) continue; S.nodes.push({ k: 'bush', x, y, hp: 1, v: 0, hit: 0, r: 0.45 }); i++; }
  }
  // 这个世界冲上来的摆设：只是好看，不挡路
  const strew = () => { S.wd = []; for (let g = 0; g < 600 && S.wd.length < 8; g++) { const n = S.wd.length, a = rnd(0, 6.283), r = rnd(13.5, 21), x = M.CX + Math.cos(a) * r, y = M.CY + 4 + Math.sin(a) * r * 0.9, X = Math.floor(x), Y = Math.floor(y), i = M.inb(X, Y) ? M.idx(X, Y) : -1; if (i < 0 || props[i] || M.B[i] || M.k[i] > 2 || M.onRamp(x, y, 1) || Object.values(M.PLACE).some((q) => Math.hypot(q.bell[0] - x, q.bell[1] - y) < 2) || S.nodes.some((o) => Math.hypot(o.x - x, o.y - y) < 1.4) || S.wd.some((o) => Math.hypot(o.x - x, o.y - y) < 4.2) || Math.hypot(x - 37, y - 38) < 3.4) continue; S.wd.push({ x, y, v: n % 2, b: S.t + n * 0.07 }); } };
  const snapS = () => { S.snap = JSON.stringify({ n: S.n, res: S.res, relics: S.relics, up: S.hero.max - S.hero.base, core: S.core, cm: S.coreMax, lv: S.lv, xp: S.xp, lvq: S.lvq, perk: S.perk, mendN: S.mendN, sown: S.sown, till: S.till, toldM: S.toldM, B: M.B.map((b, i) => (b ? [i, b] : 0)).filter(Boolean), pets: S.pets.map((p) => [p.k, p.lv, p.post]), egg: S.egg && S.egg.k, tut: S.tut, clr: S.clr, world: S.world, pow: S.pow, order: S.order, en: S.en, flow: S.flow }); if (!S.title && Z.G) Z.G.run.put(S.n, S.hero.who, S.snap); };
  Z.retry = function (same) { const q = JSON.parse(S.snap), es = same ? 0 : (S.ease || 0) + 1; Z.new(); Object.assign(S, { ease: es, world: q.world, pow: q.pow, order: q.order, en: same ? q.en : Math.max(50, q.en), flow: same ? q.flow : Math.max(0.7, q.flow - 0.12), n: q.n, res: q.res, relics: q.relics, core: same ? q.core : Math.max((q.cm || 100) * 0.6, q.core), coreMax: q.cm || 100, lv: q.lv || 1, xp: q.xp || 0, lvq: q.lvq || 0, perk: q.perk || {}, mendN: q.mendN || 0, sown: q.sown, till: q.till, toldM: q.toldM, tut: Math.max(q.tut, 0), title: false }); S.hero.max = S.hero.hp = S.hero.base + (q.up || 0); Z.K.apply(); Z.F.load(q.clr); q.B.forEach(([i, b]) => { if (b.v === 'plot' && b.s == null) b.s = 1; M.B[i] = b; const w = Z.F.at(i); if (w) { w.st = 'gone'; w.t = 9; Z.F.map.delete(i); } }); q.B.forEach(([i]) => M.paintTile(i % MW, (i / MW) | 0)); S.pets = q.pets.map(([k, lv, post]) => mkPet(k, S.hero.x + rnd(-1, 1), S.hero.y + rnd(0.6, 1.4), lv, post)); S.foes = []; S.clockOn = true; if (q.egg) S.egg = { k: q.egg, x: NEST[0], y: NEST[1], st: 'nest', t: 0 }; lowTide(); plan(); strew(); refresh(); S.snap = JSON.stringify(q); };

  /* —— 建造 —— */
  // 材料够不够；够了返回空
  Z.lack = (id) => { const c = (Z.TOOL[id] || {}).c || {}; for (const r in c) if (S.res[r] < c[r]) return { stone: L('石料不够', 'Not enough stone'), crystal: L('晶石不够', 'Not enough crystal'), fruit: L('果子不够', 'Not enough fruit') }[r]; return ''; };
  // 能不能放在这一格：1 = 能；字 = 为什么不能。from：正在挪的那座原来在哪格
  Z.can = function (id, x, y, from) {
    if (!M.inb(x, y)) return ''; const i = M.idx(x, y), b = i === from ? null : M.B[i], k = M.k[i];
    if (Math.hypot(x + 0.5 - S.hero.x, y + 0.5 - S.hero.y) > Z.RANGE.reach) return L('太远了，走近一点', 'Too far, walk closer');
    if (id === 'dig') return b ? 1 : '';
    if (id === 'plot' && from == null) { const w = Z.F.can(i); if (w !== 0) return w; } else { const w = Z.F.at(i); if (w && w.k !== 'weed' && w.k !== 'thorn') return Z.F.why(w); }
    if (b) return L('这一格已经有建筑了', 'Something is built here'); if (props[i]) return L('这里被挡住了', 'Blocked here'); if (k === 4) return L('崖壁上不能盖', 'Not on cliffs');
    if (Math.hypot(x + 0.5 - M.CX, y + 0.5 - M.CY) < 2.4) return L('离月亮太近了', 'Too close to the moon'); if (id === 'ditch' && k === 3) return L('草丘太高，引不来水', 'The knoll is too high for water'); if (id === 'ditch' && M.h[i] < 1.7) return L('这里涨潮本来就有水', 'The tide covers this already'); if ((S.ent || []).some((e) => !e.fly && Math.hypot(x + 0.5 - e.x, y + 0.5 - e.y) < 1.6)) return L('这里会冒出怪物，不能盖', 'Foes come out here. Build beside it'); if (S.egg && Math.hypot(x + 0.5 - NEST[0], y + 0.5 - NEST[1]) < 1.2) return L('这里是伙伴的窝', 'The nest is here');
    if (S.nodes.some((n) => n.k === 'chest' && !n.open && Math.floor(n.x) === x && Math.floor(n.y) === y)) return L('先把宝箱敲开', 'Open the chest first'); if (id === 'plot' && k === 0) return L('沙子里种不了，种在草地上', 'Nothing grows in sand. Use the grass');
    return (from == null && id !== 'plot' && Z.lack(id)) || 1;
  };
  // 手指点的地方不一定刚好能放：两格半以内找最近的一格吸过去
  Z.near = function (id, wx, wy, from) {
    const x = Math.floor(wx), y = Math.floor(wy), ok = Z.can(id, x, y, from); if (ok === 1) return { x, y, ok }; if (id !== 'dig' && id !== 'plot' && from == null && Z.lack(id)) return { x, y, ok: Z.lack(id) };
    let b = null, bd = id === 'dig' ? 1.5 : 2.6; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(x + i + 0.5 - wx, y + j + 0.5 - wy); if (d < bd && Z.can(id, x + i, y + j, from) === 1) { bd = d; b = { x: x + i, y: y + j, ok: 1, snap: 1 }; } } return b || { x, y, ok };
  };
  // 石头、晶石、果丛挡在格子上：直接敲掉，材料照给
  const sweep = (x, y) => { for (const n of S.nodes) if (!n.open && n.k !== 'chest' && Math.floor(n.x) === x && Math.floor(n.y) === y) { n.hp = 0; hitNode(n); } const w = Z.F.at(M.idx(x, y)); if (w) { w.gr = 1; w.hit = 0; Z.wild.dmg(w, 9, 0); } };
  // 撤销：一划算一步，材料原样退回来
  const note = (i, b, dig) => { const a = S.und && S.und[S.und.length - 1]; if (a) a.push([i, b, dig]); };
  Z.mark = () => { S.und = (S.und || []).filter((a) => a.length).slice(-20); S.und.push([]); };
  Z.undo = () => { let a; while ((a = (S.und || []).pop()) && !a.length); if (!a) return false; for (const [i, b, dig] of a.reverse()) { const c = Z.K.inv(b); if (dig === 2) { if (M.B[i] === b && b.s) { b.s = 0; b.g = 0; S.res.fruit++; } continue; } if (!dig) { if (M.B[i] !== b) continue; for (const r in c) S.res[r] += c[r]; M.B[i] = null; } else { if (M.B[i] || Z.K.lack(c)) continue; for (const r in c) S.res[r] -= c[r]; M.B[i] = b; } M.paintTile(i % MW, (i / MW) | 0); puff(i % MW + 0.5, ((i / MW) | 0) + 0.5, '#d8c8b0', 3); } snd('dig'); M.flood(S.L); S.rf = 0.16; U().sync(); return true; };
  Z.build = function (x, y, quiet, tool) {
    const id = tool || S.tool; if (!id) return false; const ok = Z.can(id, x, y); if (ok !== 1) { if (ok && !quiet) { U().toast(ok); snd('err'); } return false; }
    const i = M.idx(x, y), px = x + 0.5, py = y + 0.5;
    if (id === 'plot' && Z.F.hoe(x, y)) { note(i, M.B[i], 2); U().sync(); return true; }
    if (id === 'dig') { const b = M.B[i], c = Z.K.inv(b); for (const r in c) S.res[r] += c[r]; M.B[i] = null; note(i, b, 1); M.paintTile(x, y); puff(px, py, '#d8c8b0', 6); snd('dig'); }
    else { sweep(x, y); const c = id === 'plot' ? {} : Z.TOOL[id].c; for (const r in c) S.res[r] -= c[r]; M.B[i] = { v: id, hp: Z.TOOL[id].hp, max: Z.TOOL[id].hp, t: rnd(0, 1), g: 0, born: S.t, mk: (S.und || []).length, mt: S.t }; note(i, M.B[i]); M.paintTile(x, y); if (id !== 'plot') snd(id === 'ditch' ? 'dig' : 'place'); puff(px, py + 0.3, id === 'pylon' ? '#8ff0e4' : '#e8d8c0', 7); if (S.tut === 2 && (id === 'pylon' || id === 'statue')) S.tut = 3; S.built = (S.built || 0) + 1; }
    M.flood(S.L); S.rf = 0.16; U().sync(); return true;
  };
  // 盖好的也能整座搬走：血量、长到一半的菜都带着
  Z.moveB = function (from, x, y) {
    const b = M.B[from]; if (!b || b.v === 'ditch') return false; const i = M.idx(x, y); if (i === from) return false; const ok = Z.can(b.v, x, y, from); if (ok !== 1) { if (ok) { U().toast(ok); snd('err'); } return false; }
    sweep(x, y); M.B[from] = null; M.B[i] = b; b.born = S.t; b.t = Math.max(b.t, 0.6); M.paintTile(from % MW, (from / MW) | 0); M.paintTile(x, y); puff(from % MW + 0.5, ((from / MW) | 0) + 0.6, '#e8d8c0', 5); puff(x + 0.5, y + 0.8, '#e8d8c0', 7); snd('place'); M.flood(S.L); S.rf = 0.16; U().sync(); return true;
  };
  const breakB = (i) => { const b = M.B[i], x = i % MW, y = (i / MW) | 0; M.B[i] = null; M.paintTile(x, y); puff(x + 0.5, y + 0.5, '#b7a5a6', 12); snd('crunch'); S.shake = Math.max(S.shake, 3); M.flood(S.L); refresh(); if (b.v === 'dyke') U().toast(L('堤坝破了，水要进来了！', 'A dyke broke. Water is coming in!')); };

  /* —— 粒子、字 —— */
  const puff = (Z.puff = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(0.6, 2.4) * (sp || 1); S.fx.push({ k: 'p', x, y, z: rnd(0, 0.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(1, 3.4), c, t: 0, d: rnd(0.35, 0.7), s: Math.random() < 0.4 ? 2 : 1 }); } });
  const say = (Z.say = (x, y, s, c, big) => S.fx.push({ k: 't', x, y, s: String(s), c: c || '#fff', t: 0, d: big ? 1.2 : 0.8, big }));
  const ring = (x, y, r, c, d) => S.fx.push({ k: 'r', x, y, r, c, t: 0, d: d || 0.35 });
  const drop = (Z.drop = (k, x, y, n) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(1, 2.6); S.drops.push({ k, x, y, z: 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rnd(3, 4.6), t: 0 }); } });

  /* —— 敌人 —— */
  function mkFoe(k, x, y, el) { k = Z.H.alias(k); const K = Z.KIN[k], m = (1 + (S.n - 1) * 0.36) * DF().hp * (el ? 150 / K.hp + 1.5 : 1); return { elite: el ? 1 : 0, k, x, y, hp: K.hp * m, max: K.hp * m, r: K.r * (el ? 1.5 : 1), vx: 0, vy: 0, kx: 0, ky: 0, st: 'go', t: 0, stun: 0, hit: 0, ph: rnd(0, 6), wind: 0, cd: rnd(0, 0.6), off: rnd(-2.6, 2.6), slow: 0 }; }
  function mkBoss(x, y) { const m = (1 + (S.n / 3 - 1) * 0.5) * DF().hp * ease(); return { k: 'boss', boss: 1, x, y, hp: 1200 * m, max: 1200 * m, r: 1.9, vx: 0, vy: 0, kx: 0, ky: 0, st: 'go', t: 0, stun: 0, hit: 0, ph: 0, cd: 3, volt: 0, wind: 0, off: 0, slow: 0, act: null }; }
  function mkPet(k, x, y, lv, post) { const p = { k, x, y, vx: 0, vy: 0, ph: rnd(0, 6), t: 0, cd: 1, lv: lv || 1, nap: 0, hit: 0, tg: null, post: post || null }; p.hp = petHp(p); return p; }
  const petHp = (Z.petHp = (p) => 90 + 45 * ((p.lv || 1) - 1)); Z.PETMAX = 5;
  function ko(f, quiet) { f.st = 'ko'; f.t = 0; f.hp = 0; f.stun = 0; f.act = null; f.wind = 0; if (!quiet) { S.stat.ko++; Z.K.xp(f.boss ? 20 : f.elite ? 8 : f.mini ? 0.5 : 1); puff(f.x, f.y, '#fff0dc', f.elite ? 24 : 5, f.elite ? 2 : 1.2); ring(f.x, f.y, f.elite ? 2.6 : 1.1, '#e8d8ff'); snd('apop'); Z.H.ko(f); if (f.elite) { Z.G.gain(6); S.stop = 0.22; S.shake = 10; S.slow = 0.6; snd('fanfare'); drop('stone', f.x, f.y, 3); drop('crystal', f.x, f.y, 3); S.egg = { k: f.egg || S.eggK || 'jelly', x: f.x, y: f.y, st: 'drop', t: 0 }; U().toast(L('蛋救下来了！快去捡', 'You saved the egg! Go and get it'), 5); } } }
  const KB = { hv: 0.5, mat: 'shell', bit: 'shell' }; Z.dfCore = () => DF().core;
  const hurtFoe = (Z.hurt = function (f, d, o) {
    if (f.st === 'ko' || f.st === 'gone') return; o = o || {}; if (f.sh > 0) { if (o.volt) f.sh = 0; else f.sh--; f.hit = 0.1; ring(f.x, f.y - 0.3, 0.9, '#7ae0ff', 0.25); snd(f.sh ? 'thud' : 'freeze', { em: 'subtle' }); if (!o.volt) return; } const kn = Z.KIN[f.k] || KB; d = Z.H.hurt(f, d, o); Z.W.charge(f.boss ? 1.5 : 2.6); if (f.bub > 0 && !o.soft) Z.G.pop(f); if (f.boss) d *= f.st === 'open' ? 2 : 0.4; /* 壳没掀开时很硬 */ f.hp -= d; f.hit = o.soft ? 0.07 : 0.13; f.soft = o.soft; if (!o.soft) { f.ow = o.crit ? 0.5 : 0.28; f.frz = Math.max(f.frz || 0, f.boss ? 0.03 : o.crit ? 0.1 : 0.05); } if (!f.boss && !f.elite && (o.crit || (o.stun || 0) >= 0.3 || kn.hv >= 1)) f.wind = 0; // 小刀打不断厚实的怪的起手
    if (o.kx != null && !f.still) { const w = (f.boss ? 0.08 : f.elite ? 0.3 : kn.hv) * (Z.W.is('alien') && !f.boss ? 2.3 : 1); f.kx += o.kx * w; f.ky += o.ky * w; const K0 = Math.hypot(o.kx, o.ky), up = (o.up == null ? (o.crit ? 4.2 : K0 > 4 ? 1.6 : 0) : o.up) * (f.boss ? 0 : f.elite ? 0.35 : kn.hv < 0.7 ? 0.75 : 1); if (up > 1) { f.vz = Math.max(f.vz || 0, up); f.z = Math.max(f.z || 0, 0.02); } if (K0 * w > 4) f.bw = 3; if (!o.soft) { snd('whack', { raw: kn.mat, em: o.crit || o.w ? 'strong' : 'normal' }); Z.wild.chips(kn.bit, f.x, f.y, Math.atan2(o.ky, o.kx), o.crit ? 6 : 2, o.crit ? 1.1 : 0.7); } } if (o.stun && !f.boss) f.stun = Math.max(f.stun, o.stun * (f.elite ? 0.4 : 1));
    // 同一只身上连着挨打：数字合成一个往上涨，不叠成一堆
    { const q = f.num, c = o.c || (o.crit ? '#ffe27a' : '#fff'); if (q && q.t < q.d * 0.8 && S.t - q.t0 < 0.8 && S.fx.includes(q)) { q.v += d; q.s = Math.round(q.v); q.t = Math.min(q.t, 0.05); q.x = f.x; if (o.crit) { q.big = o.crit; q.c = c; } } else { say(f.x + rnd(-0.2, 0.2), f.y - (f.boss ? 2.4 : 0.9), Math.round(d), c, o.crit); const n = S.fx[S.fx.length - 1]; if (n && n.k === 't') { n.v = d; n.t0 = S.t; f.num = n; } } }
    if (f.hp <= 0) { if (f.boss) { ko(f); S.stop = 0.5; S.shake = 14; S.flash = 0.5; snd('boom'); snd('fanfare'); S.foes.forEach((e) => e !== f && e.st !== 'ko' && ko(e)); S.queue = []; } else { ko(f); { const K1 = Math.hypot(f.kx, f.ky), a = K1 > 0.5 ? Math.atan2(f.ky, f.kx) : Math.atan2(f.y - S.hero.y, f.x - S.hero.x), v = Math.max(K1 * 1.35, f.elite ? 6 : 12.5); f.kx = Math.cos(a) * v; f.ky = Math.sin(a) * v; f.vz = Math.max(f.vz || 0, f.elite ? 4.5 : 7.2); f.z = Math.max(f.z || 0, 0.05); f.bw = 3; f.frz = 0.07; } streak(f); Z.W.charge(6); drop(Math.random() < 0.5 ? 'stone' : 'crystal', f.x, f.y, Math.random() < 0.55 + 0.2 * Z.K.p('pull') ? 1 : 0); if (S.foes.filter((e) => e.st === 'ko').length > 6) { const o2 = S.foes.find((e) => e.st === 'ko' && !e.gift && e !== f); if (o2) o2.st = 'gone'; } } }
  });
  // 水会导电：从起点把相连的水面找出来，水里的敌人全部触电
  Z.water = function (seeds, R, cx, cy) { const seen = new Set(), q = []; for (const i of seeds) if (i >= 0 && M.wetTile(i) && !seen.has(i)) { seen.add(i); q.push(i); } for (let a = 0; a < q.length; a++) { const i = q[a], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!M.inb(X, Y)) continue; const j = M.idx(X, Y); if (seen.has(j) || !M.wetTile(j) || Math.hypot(X + 0.5 - cx, Y + 0.5 - cy) > R) continue; seen.add(j); q.push(j); } } return seen; };
  let lastCh = -9; Z.shock = function (set, d, stun, need) { const hit = S.foes.filter((f) => f.st !== 'ko' && f.st !== 'gone' && !Z.H.dry(f) && (set.has(tileOf(f)) || (f.boss && [-1, 0, 1].some((q) => set.has(tileOf({ x: f.x + q, y: f.y })))))); if (need && !hit.length) return 0; const q = [...set]; S.fx.push({ k: 'z', x: 0, y: 0, q, t: 0, d: 0.42, sd: Math.random() * 99 }); snd('zap'); hit.forEach((f) => { hurtFoe(f, d, { c: '#8ff6ff', stun, volt: 1 }); f.soft = 1; if (f.boss && f.st === 'go' && !(f.calm > S.t) && !(f.vT > S.t)) { f.volt++; f.vT = S.t + 0.45; if (f.volt >= 5) { f.volt = 0; f.st = 'open'; f.t = 0; f.act = null; S.tele = S.tele.filter((t) => t.f !== f); say(f.x, f.y - 3.4, L('壳掀开了！伤害 ×2', 'Shell open! Damage ×2'), '#ffe27a', 1); snd('gong'); S.shake = 8; } } }); if (hit.length > 1) { if (S.t - lastCh > 1.4 || S.t < lastCh) { lastCh = S.t; say(hit[0].x, hit[0].y - 2.4, L('导电 ×', 'Chain ×') + hit.length, '#8ff6ff', 1); } S.stat.shock = Math.max(S.stat.shock, hit.length); } return hit.length; };

  const buzz = (n) => { try { if (navigator.vibrate) navigator.vibrate(n); } catch (e) {} };
  // 连着打晕：3 秒内接上就累计，每 5 只掉一颗果子；最后一只放慢一下
  const streak = (f) => { S.str = S.strT > 0 ? (S.str || 0) + 1 : 1; S.strT = 3; S.stat.combo = Math.max(S.stat.combo, S.str); if (S.str > 1) snd('combo', S.str); if (S.str % 5 === 0) { drop('fruit', f.x, f.y, 1); say(f.x, f.y - 1.6, L('连击 ×', 'Streak ×') + S.str, '#ffe27a', 1); } if (!S.queue.length && !S.foes.some((e) => e !== f && live(e)) && S.phase === 'high') { S.slow = 0.7; S.shake = 6; } };
  const live = (f) => f.st !== 'ko' && f.st !== 'gone';
  function walk(e, tx, ty, sp, dt) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, a = 1 - Math.pow(0.001, dt); e.vx += ((dx / d) * sp - e.vx) * a; e.vy += ((dy / d) * sp - e.vy) * a; }
  const passK = (a, b) => b !== 4, kAt = (x, y) => { const X = (x * T) | 0, Y = (y * T) | 0; return X < 2 || Y < 2 || X >= M.PW - 2 || Y >= M.PH - 2 ? 4 : M.K[Y * M.PW + X]; };
  function move(e, vx, vy, dt, isHero) { // 分轴走，撞到就停，贴着墙能滑
    if (kAt(e.x, e.y) === 4) { // 万一被挤进石头里：滑到最近的空地上
      let b = null, bd = 9; for (let oy = -8; oy <= 8; oy++) for (let ox = -8; ox <= 8; ox++) { const d = Math.hypot(ox, oy) / T; if (d < bd && kAt(e.x + ox / T, e.y + oy / T) !== 4) { bd = d; b = [ox / T, oy / T]; } }
      if (b) { const q = Math.min(1, 5 * dt / bd); e.x += b[0] * q; e.y += b[1] * q; return; } }
    const go = (nx, ny) => { const kc = kAt(e.x, e.y), kn = kAt(nx, ny); if (kc !== 4 && !passK(kc, kn)) return false; if (!(e.stk > 0.5)) for (const [ox, oy] of [[-0.24, 0], [0.24, 0], [0, -0.16], [0, 0.1]]) if (kAt(nx + ox, ny + oy) === 4 && kAt(e.x + ox, e.y + oy) !== 4) return false; /* 高低差只看脚底中心；身体两侧只躲崖壁，走台阶边上不会被绊住 */ const i = M.idx(Math.floor(nx), Math.floor(ny)), c = tileOf(e); if (i !== c && props[i] && !props[c]) return false; const b = M.B[i]; if (i !== c && b && M.solid(i) && !(isHero && b.v === 'dyke') && !e.pet) return false; return true; };
    // 顶到拐角：旁边一点点就能过去的话，顺着滑过去（主角和敌人都一样）
    const n = Math.ceil(Math.max(Math.abs(vx), Math.abs(vy)) * dt / 0.2) || 1, slip = (j, v) => Math.sign(j) * Math.min(0.1, Math.abs(v) * dt / n); for (let s = 0; s < n; s++) { const nx = e.x + vx * dt / n; if (go(nx, e.y)) e.x = nx; else if (Math.abs(vy) < (isHero ? 0.4 : 1) * Math.abs(vx)) { for (const j of [-0.48, 0.48, -0.8, 0.8]) if (go(nx, e.y + j) && go(e.x, e.y + slip(j, vx))) { e.y += slip(j, vx); break; } } const ny = e.y + vy * dt / n; if (go(e.x, ny)) e.y = ny; else if (Math.abs(vx) < (isHero ? 0.4 : 1) * Math.abs(vy)) { for (const j of [-0.48, 0.48, -0.8, 0.8]) if (go(e.x + j, ny) && go(e.x + slip(j, vy), e.y)) { e.x += slip(j, vy); break; } } }
  }

  // 开阔的海滩上，看得见就直接走过去：沿着最省力的路往前看，能直着走多远就走多远，不会贴着格子拐来拐去。
  // 每只再偏开一点，走成一大片，不排队
  const clear = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.4); for (let q = 1; q <= n; q++) { const x = x0 + (x1 - x0) * q / n, y = y0 + (y1 - y0) * q / n, i = M.idx(clamp(Math.floor(x), 0, MW - 1), clamp(Math.floor(y), 0, M.MH - 1)); if (props[i] || M.solid(i) || kAt(x, y) === 4) return false; } return true; };
  // see：中间没有东西挡着（贴身了就算看得见）；open：中间没有推不倒的东西，堤坝不算
  const see = (f, t) => { const d = dist(f, t); if (d < 1.25) return true; const k = 1 - 0.7 / d; return clear(f.x, f.y, f.x + (t.x - f.x) * k, f.y + (t.y - f.y) * k); };
  const open = (f, t) => { const n = Math.ceil(dist(f, t) / 0.4); for (let q = 1; q < n; q++) { const x = f.x + (t.x - f.x) * q / n, y = f.y + (t.y - f.y) * q / n; if (props[M.idx(clamp(Math.floor(x), 0, MW - 1), clamp(Math.floor(y), 0, M.MH - 1))] || kAt(x, y) === 4) return false; } return true; };
  function nav(f, i, dt) {
    let N = f.nav; f.navT = (f.navT || 0) - dt; if (N && f.navT > 0) return N; f.navT = rnd(0.16, 0.26); const j = M.next(i, props); if (j < 0) return (f.nav = null); N = f.nav = { j, tx: (j % MW) + 0.5, ty: ((j / MW) | 0) + 0.5 }; if (M.solid(j)) return N;
    let q = j; for (let n = 0; n < 9; n++) { q = M.next(q, props); if (q < 0 || M.solid(q)) break; const x = (q % MW) + 0.5, y = ((q / MW) | 0) + 0.5; if (!clear(f.x, f.y, x, y)) break; N.tx = x; N.ty = y; }
    const D = Math.hypot(f.x - M.CX, f.y - M.CY); if (D > 5 && !(f.stk > 0)) { const dx = N.tx - f.x, dy = N.ty - f.y, l = Math.hypot(dx, dy) || 1, o = f.off * Math.min(1, D / 14) * Math.min(1, l / 4), X = N.tx - dy / l * o, Y = N.ty + dx / l * o; if (clear(f.x, f.y, X, Y)) { N.tx = X; N.ty = Y; } } return N;
  }

  // 被打飞的时候：撞墙、撞树再疼一下；撞到同伴，同伴也跟着飞
  function slam(f, v, stuck) {
    const a = Math.atan2(f.ky, f.kx), w = Z.wild.near(f.x + Math.cos(a) * 0.25, f.y + Math.sin(a) * 0.25, f.r * 0.7); if (w && f.sw !== w) { f.sw = w; Z.wild.dmg(w, v > 9 ? 2 : 1, a); if (Z.wild.TREE[w.k] || w.k === 'rock') stuck = true; }
    if (stuck && !(f.wl > S.t)) { f.wl = S.t + 0.4; f.kx *= -0.32; f.ky *= -0.32; f.sq = 0.2; S.fx.push({ k: 'sl', x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r, a, t: 0, d: 0.3 }); snd('crunch', { em: 'subtle' }); snd('thump'); S.shake = Math.max(S.shake, 3.5); if (live(f)) { hurtFoe(f, 8 + v, { stun: 0.55, crit: 1, c: '#ffd27a' }); S.stat.slam = (S.stat.slam || 0) + 1; } }
    if (f.bw > 0) for (const e of S.foes) if (e !== f && live(e) && !e.boss && dist(e, f) < e.r + f.r * 0.9 && !(e.bwT > S.t)) { e.bwT = S.t + 0.35; f.bw--; const b = Math.atan2(e.y - f.y, e.x - f.x); hurtFoe(e, 7, { kx: Math.cos(b) * v * 0.55 + f.kx * 0.2, ky: Math.sin(b) * v * 0.55 + f.ky * 0.2, up: 2.6, stun: 0.25 }); f.kx *= 0.75; f.ky *= 0.75; if (f.bw <= 0) break; }
  }
  // 兜底：想走却 2.5 秒没挪窝（在两格之间来回抖），就直接迈到下一格，那一格本来就走得通
  const idleT = (f, dt) => { f.wT = (f.wT || 0) + dt; if (f.wx == null || Math.hypot(f.x - f.wx, f.y - f.wy) > 0.45) { f.wx = f.x; f.wy = f.y; f.wT = 0; } else if (f.wT > 2.5) { f.wT = 0; f.fs = 1.2; } };
  const step = (f, j, sp, dt) => { const X = (j % MW) + 0.5, Y = ((j / MW) | 0) + 0.5, d = Math.hypot(X - f.x, Y - f.y) || 1, q = Math.min(d, sp * dt); f.x += (X - f.x) / d * q; f.y += (Y - f.y) / d * q; f.vx = f.vy = 0; };
  function updFoe(f, dt) {
    if (Z.H.pre(f, dt)) return; Z.W.tickFoe(f, dt); if (f.st === 'ko') f.ice = f.rock = f.up = 0; f.hov = (f.hov || 0) - dt;
    f.ow = (f.ow || 0) - dt; if (f.frz > 0) { f.frz -= dt; f.hit -= dt * 0.4; return; } f.t += dt; f.ph += dt * (f.stun > 0 ? 1 : 7); f.hit -= dt; f.sq = (f.sq || 0) - dt; f.cd -= dt; const air = f.z > 0 || f.vz > 0, kd = Math.pow(air ? 0.16 : 0.004, dt); f.kx *= kd; f.ky *= kd;
    if (air) { f.z = (f.z || 0) + f.vz * dt; f.vz -= 25 * dt; f.tb = (f.tb || 0) + dt * (4 + Math.hypot(f.kx, f.ky) * 1.3); if (f.z <= 0) { const v = -f.vz; f.z = 0; f.vz = 0; if (v > 4.5) { f.vz = v * 0.34; f.z = 0.01; f.sq = 0.16; puff(f.x, f.y, M.depthAt(f.x, f.y) > 0.1 ? '#d8f6ff' : '#e8dcc0', 5, 1); snd('thud', { em: 'subtle' }); } } } else f.tb = 0;
    if (Math.abs(f.kx) + Math.abs(f.ky) > 0.05) { const x0 = f.x, y0 = f.y, v = Math.hypot(f.kx, f.ky); move(f, f.kx, f.ky, dt); if (v > 5.5 && !f.boss) slam(f, v, Math.hypot(f.x - x0, f.y - y0) < v * dt * 0.4); if (v > 4 && !air && Math.random() < dt * 40) puff(f.x, f.y, M.depthAt(f.x, f.y) > 0.1 ? '#d8f6ff' : '#e8dcc0', 1, 0.5); }
    if (f.st === 'ko') { if (f.boss) { if (f.t > 1.5 && !S.over) bossDown(f); } else if (f.t > 0.42 && !(f.z > 0.05) || f.t > 0.95) { f.st = 'gone'; puff(f.x, f.y, '#fff2d8', 9, 1.4); S.fx.push({ k: 'pf', x: f.x, y: f.y, z: f.z || 0, e: f.elite, t: 0, d: 0.42 }); } /* 打倒就化成泡沫，地上不留东西 */ return; }
    const h = S.hero, i = tileOf(f), wet = M.wetTile(i) && M.depthAt(f.x, f.y) > 0.08, K = Z.KIN[f.k] || { w: 1.5, l: 1.0, core: 10 };
    // 灯光：照到就慢下来、慢慢被烧
    const a = Math.atan2(f.y - M.CY, f.x - M.CX), dc = Math.hypot(f.x - M.CX, f.y - M.CY); let da = Math.abs(((a - S.beam) % Math.PI + Math.PI) % Math.PI); da = Math.min(da, Math.PI - da); const wide = (S.relics.lamp ? 0.3 : 0.17) + 0.04 * Z.K.p('beam'); f.lit = S.phase !== 'low' && da < wide && dc < 15;
    if (f.lit) { f.burn = (f.burn || 0) + dt; if (f.burn > 0.45) { f.burn = 0; hurtFoe(f, (S.relics.lamp ? 9 : 3) * (1 + 0.8 * Z.K.p('beam')), { c: '#ffe9b0' }); if (!live(f)) return; } }
    if (f.boss) return updBoss(f, dt, wet);
    if (f.stun > 0) { f.stun -= dt; f.vx = f.vy = 0; return; }
    if (f.slow > 0) f.slow -= dt; let sp = (wet ? K.w : K.l) * (f.elite ? 0.85 : 1) * (f.slow > 0 ? 0.6 : 1) * (f.lit ? 0.5 : 1) * (dc > 17 && dist(f, h) > 5 ? 1.75 : 1) * Z.H.gait(f); // 离得远走得快，靠近才慢下来：少等，多打
    if (Z.H.ai(f, dt, i)) return;
    if (f.wind > 0) { f.wind -= dt; f.vx *= 0.8; f.vy *= 0.8; if (f.wind <= 0) strike(f); return; }
    if (dc < 2.2) { f.vx = f.vy = 0; if (f.cd <= 0) { f.cd = 1.2; f.wind = 0.35; f.aim = 'core'; } return; }
    // 附近有你或者石碑龟，最多三只会转过来打
    const guard = S.pets.find((p) => p.k === 'turt' && !p.nap && dist(p, f) < 2.6 && see(f, p)), tg = guard || (h.down <= 0 && dist(h, f) < 2.6 && see(f, h) ? h : null);
    if (tg && S.foes.filter((e) => e.aimT === tg && e !== f && live(e)).length < 3) { f.aimT = tg; const d = dist(tg, f); if (d < 0.95 + (f.elite ? 0.3 : 0)) { f.vx *= 0.7; f.vy *= 0.7; if (f.cd <= 0) { f.wind = 0.42; f.aim = 'body'; f.cd = 1.5; } } else walk(f, tg.x, tg.y, sp, dt); }
    else { f.aimT = null; const N = nav(f, i, dt); if (N) { const j = N.j, tx = N.tx, ty = N.ty, b = M.solid(j) ? M.B[j] : null; if (b) { f.vx *= 0.7; f.vy *= 0.7; if (f.cd <= 0) { f.cd = 1.2; f.wind = 0.35; f.aim = j; } } else { // 卡在石角上：先收窄身子走正中间，再不行就直接挪到下一格（这一格本来就走得通）
        f.pgT = (f.pgT || 0) + dt; if (f.pgT > 0.4) { const mv = Math.hypot(f.x - (f.px || 0), f.y - (f.py || 0)); f.stk = mv < sp * 0.08 ? (f.stk || 0) + f.pgT : 0; f.pgT = 0; f.px = f.x; f.py = f.y; }
        const k = f.stk > 0.5, X = k ? (j % MW) + 0.5 : tx, Y = k ? ((j / MW) | 0) + 0.5 : ty; idleT(f, dt); if (f.fs > 0) { f.fs -= dt; step(f, j, sp, dt); return; } if (f.stk > 1.4) { const d = Math.hypot(X - f.x, Y - f.y) || 1, q = Math.min(d, sp * dt); f.x += (X - f.x) / d * q; f.y += (Y - f.y) / d * q; f.vx = f.vy = 0; if (d < 0.1) f.stk = 0; return; } walk(f, X, Y, sp, dt); } } else walk(f, M.CX, M.CY, sp, dt); }
    for (const e of S.foes) if (e !== f && live(e)) { const d = dist(e, f), m = (e.r + f.r) * 0.85; if (d < m && d > 0.01) { f.vx += ((f.x - e.x) / d) * 6 * dt * 3; f.vy += ((f.y - e.y) / d) * 6 * dt * 3; } }
    move(f, f.vx, f.vy, dt);
  }
  function strike(f) {
    const K = Z.KIN[f.k]; if (f.aim === 'core') { coreHit(K.core * (f.elite ? 1.6 : 1) * (S.n === 1 ? 0.5 : S.n === 2 ? 0.8 : 1) * DF().core, f); return; } if (typeof f.aim === 'number') { hitB(f.aim, K.core > 4 ? 22 : 13); return; }
    const tg = f.aimT; if (tg && dist(tg, f) < 1.35 + (f.elite ? 0.35 : 0)) { if (tg === S.hero) hurtHero(1, f); else { tg.hp -= 14; tg.hit = 0.12; snd('thud'); if (tg.hp <= 0) { tg.nap = 16; say(tg.x, tg.y - 1, L('我先歇会儿…', 'Need a nap…'), '#cfe8ff'); } } }
  }
  const hitB = (i, d) => { const b = M.B[i]; if (!b) return; b.hp -= d; b.hit = 0.12; puff((i % MW) + 0.5, ((i / MW) | 0) + 0.4, '#dccdbf', 3); snd('thud'); if (b.hp <= 0) breakB(i); };
  // 月亮快灭的时候会爆闪一次（每潮一次）：把身边的敌人震开，给你翻盘的机会
  const lastLight = () => { S.last = S.n; S.shake = 9; S.flash = 0.25; ring(M.CX, M.CY, 8, '#ffe9a8', 0.8); ring(M.CX, M.CY, 5, '#ffffff', 0.55); snd('gong'); snd('beam'); for (const f of S.foes) { if (!live(f)) continue; const d = Math.hypot(f.x - M.CX, f.y - M.CY); if (d > 8) continue; const a = Math.atan2(f.y - M.CY, f.x - M.CX); if (!f.boss) { f.kx += Math.cos(a) * 13; f.ky += Math.sin(a) * 13; f.wind = 0; f.stun = Math.max(f.stun, 2.6); } hurtFoe(f, f.boss ? 60 : 14, { c: '#ffe9a8' }); } U().toast(L('月亮急得大亮！敌人被震开了，趁现在反击', 'The moon flares! Foes are stunned, strike back'), 4); };
  const coreHit = (d, f) => { d *= S.n === 1 ? 0.6 : 1; S.core -= d; if (S.core < S.coreMax * 0.35 && S.core > 0 && S.last !== S.n) lastLight(); S.coreHit = 0.3; Z.K.hit(d, f); S.shake = Math.max(S.shake, 4); puff(M.CX + rnd(-0.8, 0.8), M.CY + 0.4, '#ffd88a', 6); snd('bash'); U().sync(); if (S.core <= 0 && !S.over) { S.core = 0; S.over = 'lose'; snd('rage'); setTimeout(() => U().end(false), 900); } };
  function hurtHero(d, f) { const h = S.hero; if (h.dodge > 0 && h.down <= 0 && !S.over) { h.dodge = 0; h.pow = 2.2; h.cd = 0; h.inv = Math.max(h.inv, 0.45); S.slow = 0.42; S.stat.dodge = (S.stat.dodge || 0) + 1; say(h.x, h.y - 1.7, L('完美闪避！', 'Perfect dodge!'), '#8ff6ff', 1); ring(h.x, h.y, 1.7, '#bff8ff', 0.45); snd('star'); snd('beam'); return; } if (h.inv > 0 || h.down > 0 || h.dash > 0 || S.over) return; h.hp -= d; h.inv = 0.9; S.shake = Math.max(S.shake, 6); S.stop = 0.07; S.hurtFx = 0.4; buzz(40); S.str = 0; snd('hurt'); puff(h.x, h.y, '#ff8a9a', 8); if (f) { const a = Math.atan2(h.y - f.y, h.x - f.x); h.vx += Math.cos(a) * 9; h.vy += Math.sin(a) * 9; } if (h.hp <= 0) { if (Z.G.nine()) { U().sync(); return; } h.hp = 0; h.down = 3.2; U().toast(L('你晕倒了，月亮分了一点光把你叫醒（月亮 -10）', 'You fainted. The moon spends some light to wake you (-10)')); S.core = Math.max(1, S.core - 10); } U().sync(); }

  /* —— 首领：背着坠毁飞碟的寄居蟹 —— 壳很硬，电它 5 下壳会掀开 */
  // 踩碎身边的建筑、撞倒身边的树
  const crush = (f, r, d) => { let n = 0; eachB((i, x, y) => { if (M.solid(i) && Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) < r) { hitB(i, d); n++; } }); for (let k = 0; k < 4; k++) { const w = Z.wild.near(f.x, f.y, r * 0.8); if (!w) break; const a = Math.atan2(w.y - f.y, w.x - f.x); Z.wild.dmg(w, 9, a, f); n++; if (w.st === 'up') break; } return n; };
  function updBoss(f, dt, wet) {
    const h = S.hero; if (f.st === 'open') { f.vx = f.vy = 0; if (f.t > 4) { // 壳合上：发怒冲一阵，这几秒电不动它，不会被一片电桩一直定在原地
      f.st = 'go'; f.cd = 0.8; f.t = 0; f.volt = 0; f.calm = S.t + 4; f.rage = 3; f.hunt = 0; f.mT = 4; f.stk = 0; crush(f, 2.8, 60); ring(f.x, f.y, 3, '#ffb27a', 0.5); snd('rage'); S.shake = Math.max(S.shake, 7); say(f.x, f.y - 3.4, L('壳合上了！', 'Shell shut!'), '#ffb27a', 1); } return; }
    f.rage = (f.rage || 0) - dt; f.mT = (f.mT || 0) - dt;
    if (f.act) { const a = f.act; a.t += dt; if (a.k === 'slam') { if (a.t >= a.w && !a.done) { a.done = 1; ring(a.x, a.y, 2.3, '#fff', 0.45); puff(a.x, a.y, M.depthAt(a.x, a.y) > 0.1 ? '#bff4ff' : '#e8d8c0', 26, 2); S.shake = 11; snd('stomp'); snd('boom'); if (dist(h, a) < 2.2) hurtHero(2, f); eachB((i, x, y) => { if (Math.hypot(x + 0.5 - a.x, y + 0.5 - a.y) < 2.2) hitB(i, 45); }); } if (a.t > a.w + 0.7) f.act = null; }
      else if (a.k === 'charge') { if (a.t > a.w && a.t < a.w + 0.75) { if (!a.s) { a.s = 1; snd('whoosh', { em: 'strong' }); } move(f, Math.cos(a.a) * 10, Math.sin(a.a) * 10, dt); if (dist(h, f) < 2) hurtHero(2, f); eachB((i, x, y) => { if (M.solid(i) && Math.hypot(x + 0.5 - f.x, y + 0.5 - f.y) < 1.7) hitB(i, 99); }); if (Math.random() < 0.5) puff(f.x, f.y + 0.6, '#d8f4ff', 3); } if (a.t > a.w + 1.2) f.act = null; }
      else if (a.k === 'spray') { a.n = a.n || 0; if (a.t > a.w + a.n * 0.12 && a.n < 14) { const q = a.a0 + a.n * 0.45; S.shots.push({ x: f.x, y: f.y - 0.4, vx: Math.cos(q) * 4.2, vy: Math.sin(q) * 4.2, foe: 1, t: 0 }); a.n++; snd('bubble'); } if (a.n >= 14) f.act = null; } if (!f.act) f.cd = Math.max(f.cd, f.hp < f.max * 0.55 ? 1.1 : 1.6); return; }
    const d = dist(h, f), dc = Math.hypot(f.x - M.CX, f.y - M.CY);
    const ah = () => { const N = f.nav; if (f.hunt || !N) return true; const a = Math.atan2(N.ty - f.y, N.tx - f.x) - Math.atan2(h.y - f.y, h.x - f.x); return Math.cos(a) > 0.2; }; // 往月亮走的时候，只冲挡在前面的人
    if (f.cd <= 0 && h.down <= 0 && (d < 3.4 || (d < 7 && ah()))) { const low = f.hp < f.max * 0.55, r = Math.random(); f.cd = low ? 2.4 : 3.2; if (d < 3.4 && r < 0.6) { f.act = { k: 'slam', t: 0, w: 0.85, x: h.x, y: h.y }; S.tele.push({ k: 'c', x: h.x, y: h.y, r: 2.2, t: 0, d: 0.85, f }); snd('charge'); } else if (low && r > 0.62) { f.act = { k: 'spray', t: 0, w: 0.5, a0: Math.atan2(h.y - f.y, h.x - f.x) }; snd('charge'); } else if (!ah()) f.cd = 0.8; else { const a = Math.atan2(h.y - f.y, h.x - f.x); f.act = { k: 'charge', t: 0, w: 0.8, a }; S.tele.push({ k: 'l', x: f.x, y: f.y, a, len: 7.5, w: 1.6, t: 0, d: 0.8, f }); snd('aim'); } return; }
    if (dc < 3.6) { if (f.cd <= 0 || (f.hitC = (f.hitC || 0) - dt) <= 0) { f.hitC = 1.8; coreHit(4 * DF().core, f); ring(M.CX, M.CY + 0.6, 1.6, '#ffb0c0'); } return; }
    // 追一阵、走一阵：追着你最多 4 秒，追不上就掉头去月亮，6 秒后才会再追。两件事不会抢着来，也就不会原地发抖
    const sp = (wet ? 1.75 : 1.05) * (f.lit ? 0.6 : 1) * (f.rage > 0 ? 1.6 : 1), H = f.hunt; if (H ? f.mT <= 0 || d > 7 || h.down > 0 : f.mT <= 0 && d < 5 && h.down <= 0 && open(f, h)) { f.hunt = H ? 0 : 1; f.mT = H ? 6 : 4; f.stk = 0; }
    let go = 1, N = null; if (f.hunt) { if (d > 2.5) walk(f, h.x, h.y, sp, dt); else { go = 0; f.vx *= 0.8; f.vy *= 0.8; } } else { N = nav(f, tileOf(f), dt); if (N) walk(f, N.tx, N.ty, sp, dt); else walk(f, M.CX, M.CY, sp, dt); }
    // 想走却没走动：先跺一脚把周围全砸开，还不行就直接挪到下一格
    f.pgT = (f.pgT || 0) + dt; if (f.pgT > 0.4) { const mv = Math.hypot(f.x - (f.px == null ? -9 : f.px), f.y - (f.py || 0)); f.stk = go && mv < sp * 0.12 ? (f.stk || 0) + f.pgT : 0; f.pgT = 0; f.px = f.x; f.py = f.y; if (f.stk > 0.7) { crush(f, 2.4, 60); f.hunt = 0; f.mT = 4; ring(f.x, f.y, 2.2, '#fff', 0.35); puff(f.x, f.y, '#e8d8c0', 12, 1.6); snd('stomp'); S.shake = Math.max(S.shake, 6); } }
    if (go) idleT(f, dt); if ((f.stk > 1.5 || f.fs > 0) && N) { f.fs = (f.fs || 0) - dt; step(f, N.j, sp, dt); return; }
    if ((f.stomp = (f.stomp || 0) - dt) <= 0) { f.stomp = 0.5; if (crush(f, 1.6, 34)) S.shake = Math.max(S.shake, 4); } move(f, f.vx, f.vy, dt);
  }
  const eachB = (fn) => { for (let i = 0; i < M.B.length; i++) if (M.B[i]) fn(i, i % MW, (i / MW) | 0, M.B[i]); }; Z.eachB = eachB;

  /* —— 主角 —— */
  // 首领倒下：它的灯亮了，这一局就赢了
  const bossDown = (f) => { f.st = 'gone'; snd('capture'); snd('lvup'); ring(f.x, f.y, 3, '#fff2b0', 0.6); puff(f.x, f.y, '#ff9fb4', 30, 1.6); S.guard = { x: f.x, y: f.y, ph: 0 }; S.over = 'win'; Z.G.run.del(); Z.G.gain(60); S.stop = 0; S.fly = { x: M.CX, y: M.CY, t: 0, d: 4.4 }; Z.K.talk('我要回家啦！', 'I am going home!', '#8a5a10', 1.4); snd('fanfare'); setTimeout(() => U().end(true), 4300); };

  /* —— 蛋和窝：伙伴是打赢头目挣来的 —— */
  // 掉在地上 → 碰一下就飞回月亮旁边的窝 → 退潮时孵出来
  const NEST = (Z.NEST = [39.4, 29.4]);
  function updEgg(dt) {
    const g = S.egg, h = S.hero; if (!g) return; g.t += dt;
    if (g.st === 'drop') { const q = dist(g, h); if (g.t > 0.5 && q < 1.3 && h.down <= 0) { Object.assign(g, { st: 'fly', t: 0, x0: g.x, y0: g.y }); snd('pick'); snd('beam'); ring(g.x, g.y, 1.6, '#fff2b0', 0.5); U().toast(L('蛋送进月亮旁边的窝里了，退潮的时候会孵出来', 'The egg is safe in the nest beside the moon. It hatches at low tide'), 5); } else if (g.t > 7 && q > 1) { g.x += (h.x - g.x) / q * 2.4 * dt; g.y += (h.y - g.y) / q * 2.4 * dt; } /* 忘了捡：浪会把它推到你身边 */ }
    else if (g.st === 'fly') { const k = Math.min(1, g.t / 1.1), e = k * k * (3 - 2 * k); g.x = g.x0 + (NEST[0] - g.x0) * e; g.y = g.y0 + (NEST[1] - g.y0) * e; if (k >= 1) { g.st = 'nest'; g.t = 0; ring(g.x, g.y, 1.2, '#fff2b0', 0.4); snd('place'); } }
    else if (g.st === 'nest') { if (S.phase === 'low' && S.pt > 3.2 && g.t > 0.8) { g.st = 'hatch'; g.t = 0; g.n = 0; S.fly = { x: NEST[0], y: NEST[1], t: 0, d: 3.4 }; } }
    else { const n = (g.t / 0.45) | 0; if (n > g.n && n < 5) { g.n = n; g.jolt = 0.25; snd('tick'); snd('shake', { em: 'subtle' }); puff(g.x, g.y - 0.2, '#fff4dc', 3); } g.jolt = (g.jolt || 0) - dt; if (g.t > 2.2) hatch(g); }
  }
  function hatch(g) {
    const N = Z.KIN[g.k], o = S.pets.find((p) => p.k === g.k), x = NEST[0], y = NEST[1]; S.egg = null; S.stat.kin++; snd('fanfare'); snd('lvup'); ring(x, y, 2.4, '#fff2b0', 0.7); ring(x, y, 1.4, '#ffb0c8', 0.5); puff(x, y - 0.3, '#fff4dc', 22, 1.5); puff(x, y - 0.3, '#ffd76a', 12, 1.8);
    if (!o) { const p = mkPet(g.k, x, y, 1 + (S.relics.kin ? 1 : 0)); p.hop = 1; S.pets.push(p); say(x, y - 1.6, L(...N.n), '#ffe27a', 1); U().toast(L(N.n[0] + '孵出来了：' + N.job[0] + '。拖它的头像，能让它守在一个地方', N.n[1] + ' hatched: ' + N.job[1] + '. Drag its portrait to station it'), 7); }
    else if (o.lv < Z.PETMAX) { o.lv = Math.min(Z.PETMAX, o.lv + 1 + (S.relics.kin ? 1 : 0)); o.nap = 0; o.hp = petHp(o); o.lvT = 0.8; say(o.x, o.y - 1.2, L('升到 ' + o.lv + ' 级！', 'Level ' + o.lv + '!'), '#ffe27a', 1); ring(o.x, o.y, 1.5, '#ffe27a', 0.6); U().toast(L('蛋里的光飞进了' + N.n[0] + '：升到 ' + o.lv + ' 级，更能打了', 'The light in the egg flies into ' + N.n[1] + ': level ' + o.lv)); }
    else { S.core = Math.min(S.coreMax, S.core + 10); say(M.CX, M.CY - 2.4, L('月亮 +10', 'Moon +10'), '#ffe27a', 1); }
    U().sync();
  }
  // 派去守一个地方；不给地方就是叫回来跟着
  Z.postAt = (wx, wy) => { let b = null, bd = 2.8; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = Math.floor(wx) + i, y = Math.floor(wy) + j; if (!M.inb(x, y)) continue; const q = M.idx(x, y), d = Math.hypot(x + 0.5 - wx, y + 0.5 - wy); if (d < bd && !props[q] && !M.solid(q) && M.k[q] !== 4 && M.dist[q] < 900) { bd = d; b = { x, y, ok: 1 }; } } return b || { x: Math.floor(wx), y: Math.floor(wy), ok: L('它站不到那里', 'It cannot stand there') }; };
  Z.post = (k, x, y) => { const p = S.pets.find((q) => q.k === k); if (!p) return false; p.post = x == null ? null : { x: x + 0.5, y: y + 0.5 }; p.tg = null; snd(p.post ? 'place' : 'pick'); if (p.post) ring(x + 0.5, y + 0.5, 1.2, '#ffb0c8', 0.5); U().sync(); return true; };
  Z.attack = function (ax, ay, held) { const h = S.hero; if (S.over || h.down > 0) return; if (!held) h.tapT = S.t; h.buf = 0.18; h.ax = ax; h.ay = ay; };
  function slash(mul) {
    const h = S.hero; h.combo = h.comboT > 0 ? (h.combo + 1) % 3 : 0; h.comboT = 0.62; h.atk = 0.24; h.cd = h.combo === 2 ? 0.36 : 0.23; h.buf = 0; let tg = null, bd = 3.3; for (const f of S.foes) if (live(f)) { const d = dist(f, h) - f.r * 0.6; if (d < bd) { bd = d; tg = f; } } if (!tg) { bd = 1.6; for (const n of S.nodes) if (!n.open) { const d = dist(n, h); if (d < bd) { bd = d; tg = n; } } const q = Z.R.bellNear(h, Math.min(bd, 1.9)); if (q) tg = q; if (!tg && h.ax == null) { const w = Z.wild.near(h.x + Math.cos(h.ang) * 0.7, h.y + Math.sin(h.ang) * 0.7, 0.8); if (w) { tg = w; bd = 0.9; } } }
    if (tg) h.ang = Math.atan2(tg.y - h.y, tg.x - h.x); else if (h.ax != null) h.ang = Math.atan2(h.ay - h.y, h.ax - h.x); face(h); let pw = h.pow > 0 ? 2 : 1; const big = h.combo === 2 || pw > 1; h.pow = 0; pw *= mul || 1; pw *= Z.W.slash(h.combo === 2, bd < 2.3); const R = (big ? 2.35 : 1.95), c = Math.cos(h.ang), s = Math.sin(h.ang); if (bd > 0.8) { h.vx += c * 3.4; h.vy += s * 3.4; } S.fx.push({ k: 's', c: Z.WB[S.order[S.order.length - 1]].c, x: h.x, y: h.y, a: h.ang, R, v: h.combo, t: 0, d: 0.2 }); snd(big ? 'slash' : 'swing', { em: big ? 'strong' : 'normal' }); let n = 0;
    for (const f of S.foes) if (live(f)) { const d = dist(f, h) - f.r; if (d > R) continue; let da = Math.atan2(f.y - h.y, f.x - h.x) - h.ang; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (da > 1.5 && d > 0.45) continue; const k = big ? 11 : 4.4; S.fx.push({ k: 'i', x: f.x - c * f.r * 0.6, y: f.y - s * f.r * 0.6 - 0.35, a: h.ang, big, t: 0, d: big ? 0.2 : 0.13 }); f.sq = 0.16; hurtFoe(f, (big ? 17 : 9) * pw, { kx: c * k, ky: s * k, crit: big, up: big ? 5.4 : 0, stun: big ? 0.35 : (Z.KIN[f.k] || 0).hv >= 1 ? 0.16 : 0 }); puff(f.x - c * 0.3, f.y - s * 0.3 - 0.3, '#fff6d0', big ? 7 : 3, 1.5); n++; } n += Z.wild.hit(h.x, h.y, R - 0.1, big ? 2 : 1, h.ang, 1.25);
    for (const q of S.nodes) if (!q.open && dist(q, h) < R + 0.35) { let da = Math.atan2(q.y - h.y, q.x - h.x) - h.ang; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) < 1.3) { hitNode(q); n++; } }
    const bl = Z.R.bellNear(h, R + 0.5); if (bl) { let da = Math.atan2(bl.y - h.y, bl.x - h.x) - h.ang; if (Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) < 1.3) { S.fx.push({ k: 'i', x: bl.x, y: bl.y, a: h.ang, big: 1, t: 0, d: 0.2 }); Z.R.ringBell(bl.id); n++; } }
    if (n) { S.stop = big ? 0.095 : 0.035; const q = big ? 11 : 5; S.kx = c * q; S.ky = s * q; if (big) { S.shake = Math.max(S.shake, 3); S.zp = 0.035; } snd('ahit'); if (big) { snd('thump'); buzz(12); } } if (big && S.relics.wave) { S.shots.push({ x: h.x, y: h.y, vx: c * 7, vy: s * 7, wave: 1, t: 0, a: h.ang, hit: new Set() }); snd('splash'); }
  }
  const hitNode = (q) => { q.hit = 0.14; q.hp--; const ex = S.relics.magnet ? 1 : 0; if (q.k === 'bush') { snd('shake'); puff(q.x, q.y - 0.4, '#8fcc74', 8); } else { snd('rock'); puff(q.x, q.y - 0.2, q.k === 'crystal' ? '#8ff0ff' : q.k === 'chest' ? '#ffd76a' : '#d8ccd4', 6); } if (q.hp > 0) return; if (q.k === 'chest') { q.open = 1; drop('stone', q.x, q.y, 3 + ex); drop('crystal', q.x, q.y, 3 + ex); drop('fruit', q.x, q.y, 2); snd('fanfare'); const pool = Z.RELICS.filter((r) => !S.relics[r.id]); if (pool.length) gain(pool[(Math.random() * pool.length) | 0], q); } else { q.open = 1; q.gone = 1; if (q.k === 'stone') { drop('stone', q.x, q.y, 3 + ex); snd('crunch'); } if (q.k === 'crystal') { drop('crystal', q.x, q.y, 2 + ex); snd('freeze'); } if (q.k === 'bush') drop('fruit', q.x, q.y, 2); } if (S.tut === 0 && q.k === 'stone') S.tut = 2; };
  const face = (h) => { const c = Math.cos(h.ang), s = Math.sin(h.ang); h.dir = Math.abs(c) > Math.abs(s) * 1.05 ? (c < 0 ? 1 : 2) : s < 0 ? 3 : 0; };
  Z.dash = function () { const h = S.hero; if (h.down > 0 || S.over) return; if (h.dashCd > 0) { h.db = 0.2; return; } h.db = 0; h.atk = 0; h.cd = Math.min(h.cd, 0.1); h.dodge = 0.26; const i = Z.inp, m = Math.hypot(i.x, i.y); const a = m > 0.2 ? Math.atan2(i.y, i.x) : h.ang; h.dash = 0.17; h.dashCd = (Z.W.is('xian') ? 0.2 : 0.5) * (1 - 0.15 * Z.K.p('spd')); Z.W.dash(); h.da = a; h.ang = a; face(h); h.inv = Math.max(h.inv, 0.24); snd('whoosh'); puff(h.x, h.y, M.depthAt(h.x, h.y) > 0.1 ? '#d8f6ff' : '#f0e4cc', 7); if (S.relics.dash && M.wetTile(tileOf(h))) Z.shock(Z.water([tileOf(h)], 3.6, h.x, h.y), 13, 0.7); };
  Z.inp = { x: 0, y: 0 };
  function updHero(dt) {
    const h = S.hero, I = Z.inp; h.inv -= dt; h.cd -= dt; h.comboT -= dt; h.dashCd -= dt; h.atk -= dt; h.buf -= dt; h.dodge = (h.dodge || 0) - dt; h.pow = (h.pow || 0) - dt; h.db = (h.db || 0) - dt; if (h.db > 0 && h.dashCd <= 0) Z.dash(); S.hurtFx = (S.hurtFx || 0) - dt;
    if (h.down > 0) { h.down -= dt; if (h.down <= 0) { h.x = M.CX; h.y = M.CY + 3; h.hp = Math.ceil(h.max * 0.6); h.inv = 2; snd('lvup'); ring(h.x, h.y, 2, '#fff2b0', 0.6); U().sync(); } return; }
    const wade = clamp(M.depthAt(h.x, h.y) - 0.06, 0, 1), b = M.B[tileOf(h)], m = Math.min(1, Math.hypot(I.x, I.y)), sp = 6.1 * Z.G.by[h.who].sp * Z.G.speed() * (1 + 0.08 * Z.K.p('spd')) * (Z.W.is('xian') ? 1.1 : 1 - Math.min(0.34, wade * 0.5)) * (h.atk > 0.1 ? 0.5 : 1); h.wade = Z.W.is('xian') ? 0 : wade; h.cheer = (h.cheer || 0) - dt; h.up = b && b.v === 'dyke' ? 1 : 0;
    if (h.dash > 0) { h.dash -= dt; h.vx = Math.cos(h.da) * 14; h.vy = Math.sin(h.da) * 14; if (Math.random() < 0.7) S.fx.push({ k: 'g', x: h.x, y: h.y, dir: h.dir, ang: h.ang, t: 0, d: 0.22 }); if (h.dash <= 0) { h.vx *= 0.4; h.vy *= 0.4; Z.G.land(); } }
    else { const l = Math.hypot(I.x, I.y) || 1, rev = I.x * h.vx + I.y * h.vy < -0.2, a = 1 - Math.pow(m < 0.1 ? 1e-13 : rev ? 1e-14 : 1e-10, dt); h.vx += ((I.x / l) * m * sp - h.vx) * a; h.vy += ((I.y / l) * m * sp - h.vy) * a; if (m > 0.15 && h.atk <= 0) { h.ang = Math.atan2(I.y, I.x); face(h); } }
    move(h, h.vx, h.vy, dt, true); { const mx = h.x - M.CX, my = h.y - M.CY, d = Math.hypot(mx, my) || 1; if (d < 1.95) { h.x = M.CX + mx / d * 1.95; h.y = M.CY + my / d * 1.95; } } const v = Math.hypot(h.vx, h.vy); h.moving = v > 0.5 && m > 0.1; if (h.moving) { h.wt += dt * v / 5.1; h.stepT = (h.stepT || 0) - dt * v; if (h.stepT < 0) { h.stepT = 1.5; if (wade > 0.05) { snd('splash', { em: 'subtle' }); ring(h.x, h.y, 0.5, '#e8fbff', 0.4); } else snd('step'); } }
    if (h.buf > 0 && h.cd <= 0 && !h.wd) Z.G.fire(); Z.G.step(dt);
    // 踩过熟了的菜地就自动收
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = Math.floor(h.x) + dx, y = Math.floor(h.y) + dy; if (!M.inb(x, y)) continue; const q = M.B[M.idx(x, y)]; if (q && q.v === 'plot' && q.g >= 1 && Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y) < 1) { q.g = 0; drop('fruit', x + 0.5, y + 0.5, 2 + (S.relics.farm ? 2 : 0) + Z.K.p('farm')); snd('pick'); puff(x + 0.5, y + 0.3, '#8fcc74', 6); } }
  }

  /* —— 伙伴 —— */
  // 跟着走的踩着你走过的脚印，一只一只排在后面：不挡你，也不会穿墙
  const TR = 0.35; const trail = () => { const h = S.hero, T = S.trail || (S.trail = []); const a = T[0]; if (!a) { T.push([h.x, h.y]); return; } const d = Math.hypot(a[0] - h.x, a[1] - h.y); if (d > 6) T.length = 0; if (d > TR) { T.unshift([h.x, h.y]); if (T.length > 40) T.pop(); } };
  const slot = (n) => { const h = S.hero, T = S.trail || [], q = T[Math.round((1.5 + n * 1.05) / TR)]; if (q) return q; const a = h.ang + Math.PI, d = 1.4 + n * 1.0; return [h.x + Math.cos(a) * d, h.y + Math.sin(a) * d]; };
  function updPet(p, dt, k) {
    p.t += dt; p.ph += dt * 6; p.cd -= dt; p.hit -= dt; p.lvT = (p.lvT || 0) - dt; p.pet = 1; p.act = ''; const h = S.hero;
    if (p.nap > 0) { p.nap -= dt; p.vx = p.vy = 0; p.mv = 0; if (p.nap <= 0 || S.phase === 'low') { p.nap = 0; p.hp = petHp(p); puff(p.x, p.y, '#ffe27a', 6); } return; }
    const pw = (S.relics.kin ? 1.6 : 1) * (1 + 0.75 * (p.lv - 1)), war = S.phase === 'rise' || S.phase === 'high', home = p.post || h; let sp = 6.4, near = null, nd = 99;
    // 只管自己那一片：跟着的看你身边，守着的看它脚下
    const zone = p.post ? 5 : 6; for (const f of S.foes) if (live(f) && Math.hypot(f.x - home.x, f.y - home.y) < zone) { const d = dist(f, p); if (d < nd) { nd = d; near = f; } }
    let [tx, ty] = p.post ? [p.post.x, p.post.y] : slot(S.pets.filter((q, i) => i < k && !q.post && !q.nap && q.act !== 'work').length);
    if (p.k === 'jelly' && near && nd < 5 && p.cd <= 0) { p.cd = 2.3; p.act = 'fight'; const i = tileOf(near); if (M.wetTile(i)) Z.shock(Z.water([i], 2.8, near.x, near.y), 9 * pw, 0.5); else { bolt(p, near); hurtFoe(near, 8 * pw, { c: '#8ff6ff', stun: 0.3 }); snd('zap', { em: 'subtle' }); } p.zap = 0.3; }
    if (p.k === 'crab') { if (near) { p.act = 'fight'; p.tg = null; tx = near.x; ty = near.y; if (nd < near.r + 0.6) { sp = 0; if (p.cd <= 0) { p.cd = 0.8; hurtFoe(near, 9 * pw, { kx: 0, ky: 0 }); snd('thud'); } } }
      else if (S.phase === 'low' && !S.title && !p.post) { if (!p.tg || p.tg.open || !S.nodes.includes(p.tg)) { let bd = 15; p.tg = null; for (const n of S.nodes) if (!n.open && n.k !== 'bush' && !M.conn[tileOf(n)]) { const d = Math.hypot(n.x - h.x, n.y - h.y); if (d < bd) { bd = d; p.tg = n; } } } if (p.tg) { p.act = 'work'; tx = p.tg.x; ty = p.tg.y + 0.3; sp = 4.4; if (dist(p, p.tg) < 0.9) { sp = 0; if (p.cd <= 0) { p.cd = 1 / (0.8 + 0.2 * p.lv); const n = S.tut, m = S.drops.length; hitNode(p.tg); S.tut = n; for (const d of S.drops.slice(m)) d.mag = 1; /* 它敲出来的直接飞到你手上 */ } } } } else p.tg = null; }
    if (p.k === 'turt') { if (war && !p.post) { const q = (S.paths || [])[0], s = q && q[Math.max(0, q.length - 9)]; if (s) { tx = s[0]; ty = s[1]; p.act = 'guard'; } } if (near && nd < near.r + 1.1 && p.cd <= 0) { p.cd = 1.2; hurtFoe(near, 12 * pw, { stun: 0.35 }); snd('thud'); } }
    const d = Math.hypot(tx - p.x, ty - p.y), far = dist(p, h);
    // 走丢了（被挡住，或者你跑太远）：在目的地重新冒出来
    p.lost = d > 1.4 && sp && Math.hypot(p.x - (p.lx || 0), p.y - (p.ly || 0)) < 0.6 * dt ? (p.lost || 0) + dt : 0; p.lx = p.x; p.ly = p.y;
    if (p.lost > 0.9 || (!p.post && !p.act && far > 11)) { puff(p.x, p.y, '#ffd0e0', 5); p.x = tx; p.y = ty; p.vx = p.vy = 0; p.lost = 0; puff(tx, ty, '#ffd0e0', 6); return; }
    if (d > 0.35 && sp) { walk(p, tx, ty, Math.min(sp, d * 3.2), dt); p.mv = 1; } else { p.vx *= Math.pow(0.0001, dt); p.vy *= Math.pow(0.0001, dt); p.mv = 0; }
    // 彼此让开，也给你让开
    for (const o of S.pets) if (o !== p) { const q = dist(p, o); if (q < 1.15 && q > 0.01) { p.vx += (p.x - o.x) / q * 14 * dt; p.vy += (p.y - o.y) / q * 14 * dt; } } if (far < 1.45 && far > 0.01) { p.vx += (p.x - h.x) / far * 26 * dt; p.vy += (p.y - h.y) / far * 26 * dt; }
    move(p, p.vx, p.vy, dt);
  }
  const bolt = (a, b) => S.fx.push({ k: 'b', x: a.x, y: a.y - 0.8, x2: b.x, y2: b.y - 0.4, t: 0, d: 0.2, sd: Math.random() * 99 });

  /* —— 建筑干活 —— */
  function updB(dt) { eachB((i, x, y, b) => { b.hit = (b.hit || 0) - dt; const px = x + 0.5, py = y + 0.5;
    if (b.v === 'plot') { if (!b.s) { if (M.wetTile(i)) b.silt = 1; return; } if (M.wetTile(i)) { if (b.g > 0.05) puff(px, py, '#6fae72', 3); b.g = 0; b.silt = 1; } else if (S.clockOn || S.n > 1) b.g = Math.min(1, b.g + dt * (1 + 0.5 * Z.K.p('farm')) / (b.silt ? 15 : 30)); return; }
    if (S.phase === 'low') return; b.t -= dt; if (b.t > 0) return;
    if (b.v === 'pylon') { const seeds = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.inb(x + dx, y + dy)) seeds.push(M.idx(x + dx, y + dy)); const lv = b.lv || 1, R = Z.K.range('pylon', i, lv), d = 12 * (S.relics.arc ? 1.5 : 1) * [1, 1.5, 2.1][lv - 1] * Z.G.towerK(), set = Z.water(seeds, R, px, py); if (set.size && Z.shock(set, d, 0.7, true)) { b.t = (Z.W.is('tech') ? 1.15 : 2.3) * (lv > 2 ? 0.8 : 1); b.on = 0.3; return; } const f = S.foes.filter((e) => live(e) && Math.hypot(e.x - px, e.y - py) < 3.6 + (lv - 1) * 0.5).sort((p, q) => dist(p, { x: px, y: py }) - dist(q, { x: px, y: py })).slice(0, lv); if (f.length) { for (const e of f) { bolt({ x: px, y: py - 0.8 }, e); hurtFoe(e, d * 0.6, { c: '#8ff6ff', stun: 0.3 }); } snd('zap', { em: 'subtle' }); b.t = 2; b.on = 0.3; } else b.t = 0.25; }
    if (b.v === 'statue') { const lv = b.lv || 1, rg = Z.K.range('statue', i, lv), c = S.foes.filter((e) => live(e) && Math.hypot(e.x - px, e.y - py) < rg).sort((p, q) => Math.hypot(p.x - M.CX, p.y - M.CY) - Math.hypot(q.x - M.CX, q.y - M.CY)); if (!c.length) { b.t = 0.2; return; } b.t = Z.W.is('old') ? 0.52 : 1.05; b.on = 0.15; for (let k = 0; k < (S.relics.statue ? 2 : 1) + (lv > 2 ? 1 : 0); k++) { const f = c[k % c.length], a = Math.atan2(f.y - 0.3 - (py - 1.2), f.x - px) + (k ? (k % 2 ? 0.12 : -0.12) : 0); S.shots.push({ x: px, y: py - 1.2, vx: Math.cos(a) * 11, vy: Math.sin(a) * 11, arrow: 1, t: 0, a, d: 9 * [1, 1.45, 1.9][lv - 1] * Z.G.towerK(), lv, tw: 1 }); } snd('twang', { em: 'subtle' }); }
  }); eachB((i, x, y, b) => { if (b.on > 0) b.on -= dt; }); }

  /* —— 潮汐 —— */
  const ORDER = ['low', 'rise', 'high', 'fall'];
  Z.phaseDur = () => DUR[S.phase];
  // 离第一只敌人下水还有几秒（退潮和涨潮连着一起倒数）
  Z.eta = () => (S.phase === 'low' ? DUR.low - S.pt + DUR.rise - 5 : S.phase === 'rise' ? Math.max(0, DUR.rise - 5 - S.pt) : 0);
  function setPhase(p) { S.phase = p; S.pt = 0; if (p === 'rise') { S.waveT = 0; S.core0 = S.core; snd('gong'); U().banner(L('潮水来了', 'The tide is coming in'), L('回到高处，守住月亮', 'Get to high ground and guard the moon')); } if (p === 'high') { Z.R.fill(); snd('howl'); BI.A.night = true; U().banner(S.bossDue ? L('大潮之夜', 'Spring tide') : L(Z.H.ban[S.world][0], Z.H.ban[S.world][1]), S.bossDue ? L('有个大家伙在水里醒了', 'Something huge has woken in the water') : L(Z.H.ban[S.world][2], Z.H.ban[S.world][3])); } if (p === 'fall') { BI.A.night = false; U().banner(L('退潮了', 'The tide is going out'), L('去海滩上捡材料，准备下一潮', 'Gather on the shore and get ready')); snd('fanfare'); S.foes.forEach((f) => { if (!live(f) || f.boss) return; if (f.elite) { f.st = 'gone'; puff(f.x, f.y, '#e8dcff', 14); U().toast(L('头目抱着蛋跑掉了，下一潮它还会来', 'The leader ran off with the egg. It will be back next tide'), 5); } else ko(f); }); }
    if (p === 'low') { const lost = (S.core0 || 100) - S.core; S.flow = clamp(S.flow + (S.ease ? -0.05 : lost < 8 ? (S.n > 1 ? 0.4 : 0.12) : lost < 25 ? 0.04 : lost > 50 ? -0.14 : -0.04), 0.75, 2); S.n++; S.ease = 0; lowTide(); plan(); strew(); S.hero.hp = S.hero.max; Z.G.newTide(); { const g = 6 + 4 * (S.n - 1); Z.G.gain(g); say(S.hero.x, S.hero.y - 1.6, L('星砂 +', 'Star sand +') + g, '#ffe27a', 1); } eachB((i, x, y, b) => (b.hp = b.max)); S.foes = []; refresh(); snapS(); BI.A.night = false; if (S.n === 2) U().toast(L('这次潮水更高，会淹到草坡下面；菜地种高一点，或者用堤坝围起来', 'Higher tide this time: it reaches the foot of the grass. Plant higher, or fence your plots'), 6); if (S.n === 3) U().toast(L('大潮之夜：把首领引到水里，电 5 下，它的壳会掀开', 'Spring tide: lure the boss into water, shock it 5 times and its shell opens'), 7); } U().sync(); }
  Z.skip = () => { if (S.phase === 'low' && S.tut >= 3) S.pt = DUR.low; };
  function updTide(dt) {
    if (S.tut === 2 && M.B.some((b) => b && (b.v === 'pylon' || b.v === 'statue'))) S.tut = 3; if (S.tut < 3 && S.n > 2) S.tut = 3;
    if (S.clockOn && !S.title) S.pt += dt; /* 自动倒数，不用等玩家按 */ { const e = Math.ceil(Z.eta()); if (e !== S.etaN) { S.etaN = e; if (e === 10) snd('attn'); else if (e > 0 && e <= 5) snd('tick'); } } const H = Z.HIGH(S.n), k = clamp(S.pt / DUR[S.phase], 0, 1), e = k * k * (3 - 2 * k); S.L = S.phase === 'low' ? LOW : S.phase === 'rise' ? LOW + (H - LOW) * e : S.phase === 'high' ? H + Math.sin(S.t * 0.7) * 0.015 : LOW + (H - LOW) * (1 - e); S.night = S.phase === 'low' ? clamp(1 - S.pt / 5, 0, 1) * (S.n > 1 ? 0.35 : 0) : S.phase === 'rise' ? e : S.phase === 'high' ? 1 : 1 - e * 0.65;
    if ((S.fl = (S.fl || 0) - dt) <= 0) { S.fl = 0.25; M.flood(S.L); } if (S.rf > 0 && (S.rf -= dt) <= 0) { S.rf = 0; S.rt = 0.7; refresh(); } /* 连着铺的时候等手停下再算一次路线，不顿 */ if ((S.rt = (S.rt || 0) - dt) <= 0) { S.rt = 0.7; if (S.phase !== 'low') M.route(props); } M.level(S.L, dt);
    if (S.phase === 'rise' && S.pt > DUR.rise - 6 || S.phase === 'high') { S.waveT = (S.waveT || 0) + dt; Z.H.open(); while (S.queue.length && S.queue[0].t < S.waveT) { const q = S.queue.shift(); if (q.k === 'boss') { const [bx, by] = edge(q.a, 0); S.boss = mkBoss(bx, by - 1); S.foes.push(S.boss); snd('rage'); S.shake = 10; U().banner(L('飞碟寄居蟹', 'Saucer hermit'), L('电它 5 下，壳会掀开', 'Shock it 5 times to open its shell')); U().sync(); } else { Z.H.enter(q); } } if (S.phase === 'high') { const left = Z.H.left(); if (!left && (!S.bossDue || (S.boss && S.boss.st === 'gone'))) { if ((S.endT = (S.endT || 0) + dt) > 1.6) { S.endT = 0; setPhase('fall'); } } else if (S.pt > DUR.high && !S.bossDue) setPhase('fall'); return; } }
    if (k >= 1 && S.clockOn) { if (S.phase === 'fall') { if (!S.pick) { S.pick = 1; U().worlds(); } } else setPhase(ORDER[ORDER.indexOf(S.phase) + 1]); }
  }
  const gain = (Z.gain = (q, at) => { S.relics[q.id] = 1; if (q.id === 'shell') { S.hero.max += 2; S.hero.hp = S.hero.max; S.core = Math.min(S.coreMax, S.core + 40); } if (at) say(at.x, at.y - 1.2, L(...q.n), '#ffe27a', 1); U().toast(L('海底遗物「' + q.n[0] + '」：' + q.d[0], q.n[1] + ': ' + q.d[1]), 5); U().sync(); });
  Z.take = (id) => { Z.W.enter(id); S.core = Math.min(S.coreMax, S.core + 10); S.pick = 0; const nw = S.pow[id] === 1; setPhase('low'); const w = Z.WB[id], t = Z.R.DEF[id], q = M.PLACE[id]; U().banner(L(...w.n), L(...w.rule)); if (nw) { S.fly = { x: q.c[0], y: q.c[1], t: 0, d: 2.6 }; S.wakeId = id; snd('gong'); U().toast(L('遗迹醒了「' + t.n[0] + '」：涨潮时去砍它的钟，' + t.d[0], t.n[1] + ' awakens. At high tide, strike its bell: ' + t.d[1]), 7); } };
  Z._ = { tileOf, live, ring, bolt, buzz, drop, move, hitNode, face, slash, walk, nav, see, mkFoe, hurtHero, hitB, coreHit };
  Z.replan = () => { plan(); refresh(); };
  Z.endless = () => { S.over = null; Z.K.fall(); U().toast(L('月亮舍不得走，又掉下来了', 'The moon did not want to leave. It fell right back down'), 4); S.endT = 0; setPhase('fall'); };

  const updMisc = (dt) => {
    const h = S.hero;
    // 存着的果子：受伤后四秒没再挨打，就自己吃一颗，回一颗心
    if (h.hp < h.max && h.down <= 0 && S.res.fruit > 0 && !(h.hp < h.hp0)) { h.eat = (h.eat || 0) + dt; if (h.eat > 4) { h.eat = 0; S.res.fruit--; h.hp++; say(h.x, h.y - 1.5, '♥', '#ff7a90', 1); snd('pick'); U().sync(); } } else h.eat = 0; h.hp0 = h.hp;
    S.drops = S.drops.filter((d) => { d.t += dt; if (d.t > 6) d.mag = 1; /* 忘了捡的，过一会儿自己飞过来 */ d.vz -= 14 * dt; d.z += d.vz * dt; if (d.z < 0) { d.z = 0; d.vz *= -0.35; d.vx *= 0.5; d.vy *= 0.5; } const q = dist(d, h), R = (S.relics.magnet ? 7 : 2.4) + 2 * Z.K.p('pull'); if (d.t > 0.45 && (q < R || d.mag) && h.down <= 0) { const s = Math.min(30, 9 + d.t * 4); d.vx = ((h.x - d.x) / q) * s; d.vy = ((h.y - 0.3 - d.y) / q) * s; } d.x += d.vx * dt; d.y += d.vy * dt; if (d.t > 0.45 && q < 0.45) { if (d.k === 'fruit' && h.hp < h.max) { h.hp++; say(h.x, h.y - 1.5, '♥', '#ff7a90', 1); snd('pick'); U().sync(); return false; } /* 受伤时捡到果子：当场吃掉，回一颗心 */ S.res[d.k]++; snd(d.k === 'fruit' ? 'pick' : 'coin'); U().bump(d.k); return false; } return true; });
    for (const p of S.pets) if (p.k === 'crab') for (const d of S.drops) if (d.t > 0.6 && dist(d, p) < 1.6) d.mag = 1;
    S.shots = S.shots.filter((b) => { b.t += dt; const own = Z.G.shot(b, dt); if (own != null) return own; b.x += b.vx * dt; b.y += b.vy * dt; if (b.foe) { if (dist(b, h) < 0.5) { hurtHero(1, b); return false; } return b.t < 2.4; } if (b.wave) { for (const f of S.foes) if (live(f) && !b.hit.has(f) && dist(f, b) < 1.4) { b.hit.add(f); hurtFoe(f, 10, { kx: b.vx, ky: b.vy, stun: 0.5 }); } return b.t < 0.55; } for (const f of S.foes) if (live(f) && Math.hypot(f.x - b.x, f.y - (f.boss ? 1.2 : 0.4) - b.y) < f.r + 0.2) { hurtFoe(f, b.d || 9, { arrow: 1, kx: b.vx * 0.12, ky: b.vy * 0.12 }); snd('ahit'); return false; } return b.t < 0.75; });
    S.fx = S.fx.filter((f) => { f.t += dt; if (f.k === 'd') { f.x += f.vx * dt; f.y += f.vy * dt; f.vz -= 17 * dt; f.z += f.vz * dt; f.r += f.w * dt; if (f.z < 0.04) { f.z = 0.04; f.vz *= -0.38; f.vx *= 0.5; f.vy *= 0.5; f.w *= 0.4; } } if (f.k === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vz -= 9 * dt; f.z = Math.max(0, f.z + f.vz * dt); } return f.t < f.d; }); S.tele = S.tele.filter((t) => (t.t += dt) < t.d); S.nodes = S.nodes.filter((n) => { n.hit -= dt; if (n.k === 'chest' && n.open) { n.ot = (n.ot || 0) + dt; if (n.ot > 1.5) { puff(n.x, n.y, '#ffe9b0', 8); return false; } } /* 宝箱打开以后沉进沙里，不留在原地 */ return !n.gone; }); S.foes = S.foes.filter((f) => f.st !== 'gone');
  };
  Z.step = function (dt) {
    S.t += dt; S.shake = Math.max(0, S.shake - dt * 26); const kd = Math.pow(1e-6, dt); S.kx = (S.kx || 0) * kd; S.ky = (S.ky || 0) * kd; S.zp = (S.zp || 0) * Math.pow(1e-4, dt); S.strT = (S.strT || 0) - dt; if (S.strT <= 0) S.str = 0; S.flash = Math.max(0, S.flash - dt); S.coreHit = (S.coreHit || 0) - dt; if (S.stop > 0) { S.stop -= dt; return; } if (S.slow > 0) { S.slow -= dt; dt *= 0.32; }
    if (S.title) { M.level(S.L, dt); S.beam += dt * 0.5; S.pets.forEach((p, k) => updPet(p, dt, k)); return; } if (S.pick || S.paused) return;
    S.beam += dt * 0.55; if (!S.over) updTide(dt); updHero(dt); if (S.over !== 'lose') { S.foes.forEach((f) => f.st !== 'gone' && updFoe(f, dt)); updB(dt); } S.pets.forEach((p, k) => updPet(p, dt, k)); updEgg(dt); updMisc(dt); Z.K.step(dt); if (S.over !== 'lose') { Z.W.step(dt); Z.R.step(dt); Z.H.step(dt); Z.wild.step(dt); }
  };
  Z.goal = function () { // 永远只说一件事：现在该干什么
    if (S.phase === 'low') { if (Z.eta() <= 14) return L('怪物马上就来，准备好', 'Foes are close. Get ready'); if (S.tut === 0) return L('去海滩上，敲碎一块石头', 'Head to the beach and smash a rock'); if (S.tut === 2) return L('把下面的电桩拖到紫色箭头旁边', 'Drag the zap post next to the purple arrows'); if (S.egg) return S.egg.st === 'drop' ? L('去捡那颗蛋', 'Go and pick up the egg') : L('窝里的蛋要孵出来了', 'The egg in the nest is about to hatch'); return S.nodes.some((n) => n.k === 'chest' && !n.open) ? L('海滩上有宝箱，敲开能拿到遗物', 'Break the chest on the beach for a relic') : Z.F.next() && (S.clr.length < 12 || S.pt % 24 < 12) ? L('割草、砍树桩，开出来的地能种果子 ', 'Clear the wild ground to make farmland ') + S.clr.length + '/' + Z.F.next()[0] : L('捡材料，布置好敌人的必经之路', 'Gather, then prepare the path they will take'); }
    if (S.phase === 'rise') return L(...Z.H.goal[S.world]); if (S.phase === 'high') { let b = null, bd = 1e9; if (S.foes.filter(Z.H.bad).length > 5) for (const id in S.toys) if (Z.R.ready(id)) { const q = M.PLACE[id].bell, d = Math.hypot(q[0] - S.hero.x, q[1] - S.hero.y); if (d < bd) { bd = d; b = id; } } if (b) return L('去砍响', 'Strike the ') + L(Z.WB[b].n[0], Z.WB[b].n[1]) + L('遗迹的钟：', ' ruin bell: ') + L(...Z.R.DEF[b].n); } if (S.phase === 'high') return S.egg && S.egg.st === 'drop' ? L('蛋救下来了，去捡', 'The egg is safe. Go and get it') : S.foes.some((f) => f.elite && live(f)) ? L('打赢戴皇冠的头目，把蛋救下来', 'Beat the crowned leader and save the egg') : !(S.stat.tim > 0) && S.pt % 16 < 8 ? L('树能砍倒砸怪，红色火药桶会炸', 'Fell trees onto foes. Red barrels blow up') : L(Z.H.ban[S.world][2], Z.H.ban[S.world][3]); return L('潮水退了', 'The tide is out');
  };
})();
