/* 莓果岛 · 基地建造（游戏主线）
 * 一句话：和外星伙伴一起，在荒岛上自由建造你的基地。
 *  - 「建造」按钮（电脑按 T）：选一样东西，点地面就放下；按住拖动能一口气铺一排路、开一片田、围一圈栅栏
 *  - 缺的东西用材料当场做（和工作台一样的配方），背包里有现成的就先用现成的
 *  - 大件（伙伴窝、炮塔、水井……）放下后是工地：跟着你、在附近干活的伙伴会跑来帮忙盖，你也可以对着它按行动键敲
 *  - 伙伴窝：每个窝多住一只伙伴；伙伴休息时回窝里睡觉
 *  - 基地等级：铺路、开田、摆东西、盖房子、收编伙伴都加分；升级解锁新的东西
 *  - 目标卡上的主线：落地 → 遇见奥比、得到第一只伙伴 → 铺路 → 搭帐篷 → 开田种菜 → 派伙伴干活 → 盖伙伴窝 → ……
 */
(function () {
  const BI = window.BI, S = BI.S, D = BI.D, W = BI.W, G = BI.G, A = BI.A, game = BI.game, Gd = W.G;
  const U = () => BI.U, T = 16, item = (id) => D.ITEMS[id];
  const BD = (BI.BD = {});

  /* ================= 新东西：伙伴窝 ================= */
  D.ITEMS.f_hut = { id: 'f_hut', n: '伙伴窝', t: 'furn', p: 400, solid: 1, d: '圆滚滚的小窝。每个窝能多住一只伙伴，伙伴休息时会钻进去睡觉。' };
  D.RECIPES.push({ out: 'f_hut', need: { wood: 6, stone: 3 } });
  {
    const p = new G.P(16, 24);
    p.r(2, 21, 12, 3, '#6a4a3a').r(2, 21, 12, 1, '#8a6a4a'); // 木头底座
    p.el(8, 15, 7, 7.5, '#78b858').el(8, 14, 6, 6, '#98d070').el(6, 11, 2.5, 2, '#c8ec98'); // 叶子编的圆顶
    for (const [x, y] of [[4, 15], [11, 13], [8, 9], [12, 18], [3, 19]]) p.p(x, y, '#5a9a48');
    p.el(8, 19, 3.2, 3.6, '#3a2a30').el(8, 19.6, 2.2, 2.6, '#22161c'); // 圆门洞
    p.r(7, 3, 2, 5, '#8a94a4').el(8, 3, 1.8, 1.8, '#6af8e0').p(7, 2, '#ffffff'); // 外星小天线
    G.furn.f_hut = p.outline().c;
  }
  // 建造面板里用到的小图标（16×16）
  const IC = G.IC;
  IC.b_path = (p) => { p.r(1, 3, 14, 10, '#c8a070').r(1, 3, 14, 1, '#dcbc8c').p(4, 6, '#a88050').p(10, 9, '#a88050').p(7, 11, '#b08a58').p(12, 5, '#b08a58'); };
  IC.b_plaza = (p) => { p.r(1, 2, 14, 12, '#d8cfc0'); for (let y = 2; y < 14; y += 4) p.r(1, y, 14, 1, '#b0a694'); for (let x = 4; x < 15; x += 5) p.r(x, 3, 1, 3, '#b0a694').r(x - 2, 7, 1, 3, '#b0a694').r(x, 11, 1, 3, '#b0a694'); p.r(6, 7, 3, 3, '#e8a0a0'); };
  IC.b_soil = (p) => { p.r(1, 3, 14, 10, '#8a5a38'); for (let y = 4; y < 13; y += 3) p.r(1, y, 14, 1, '#6a4028'); p.p(4, 5, '#a8744a').p(11, 8, '#a8744a').r(6, 1, 1, 3, '#6ab848').r(7, 1, 2, 1, '#8ad860'); };
  IC.b_del = (p) => { p.r(3, 5, 10, 9, '#d8d0c8').r(3, 5, 10, 1, '#f0e8e0').r(2, 3, 12, 2, '#a89c90').r(6, 1, 4, 2, '#a89c90'); for (const x of [5, 8, 11]) p.r(x, 7, 1, 6, '#8a7e72'); };
  IC.b_base = (p) => { p.el(8, 11, 7, 4.5, '#e8d090').el(8, 10, 6, 3.5, '#78c058'); p.r(5, 4, 5, 5, '#d87a5a').r(4, 4, 7, 1, '#a84a3a').r(6, 6, 2, 3, '#5a3a2a').r(10, 2, 1, 4, '#8a6a4a').r(11, 2, 3, 2, '#f06a86'); };

  /* ================= 能建的东西 ================= */
  // cat：road 路 / farm 农田 / fence 围栏 / pet 伙伴 / def 防御 / deco 装饰 / camp 营地
  // 地面类（g）直接改地面；物品类（id）背包里有就用背包的，没有就按配方当场做
  const CATS = [['road', '路', 'b_path'], ['farm', '农田', 'b_soil'], ['fence', '围栏', 'f_fence'], ['pet', '伙伴', 'f_hut'], ['def', '防御', 'f_sling'], ['deco', '装饰', 'f_lantern'], ['camp', '营地', 'k_tent']];
  const GROUND = [
    { id: 'g_path', cat: 'road', n: '土路', ic: 'b_path', g: Gd.PATH, cost: {}, lv: 1, drag: 1, d: '免费。踩出来的土路，最适合先把要去的地方连起来。' },
    { id: 'g_pave', cat: 'road', n: '石板路', ic: 'pave', g: Gd.PAVE, use: 'pave', lv: 2, drag: 1, d: '每格 1 块石头（背包里有铺路砖就先用砖）。' },
    { id: 'g_plaza', cat: 'road', n: '花砖路', ic: 'b_plaza', g: Gd.PLAZA, cost: { stone: 2 }, lv: 3, drag: 1, d: '每格 2 块石头。铺在门口、广场，一下子就像个小镇了。' },
    { id: 'g_soil', cat: 'farm', n: '农田', ic: 'b_soil', g: Gd.SOIL, cost: {}, lv: 1, drag: 1, d: '免费。拖一下就开出一片田，再选种子种下去。' },
  ];
  // 物品类：固定显示的（没有也显示，能当场做）
  const FIXED = [
    ['f_fence', 'fence', 1, 1], ['f_rootwall', 'fence', 2, 1], ['f_hut', 'pet', 1, 0],
    ['f_torch', 'def', 1, 0], ['f_spike', 'def', 2, 0], ['f_scarecrow', 'farm', 1, 0], ['f_sling', 'def', 3, 0], ['f_zap', 'def', 3, 0], ['f_laser', 'def', 4, 0], ['f_frost', 'def', 4, 0], ['f_well', 'def', 5, 0],
    ['f_lantern', 'deco', 2, 0], ['f_rootlamp', 'deco', 2, 0], ['f_bench', 'deco', 2, 0], ['f_sign', 'deco', 1, 0], ['f_rootstool', 'deco', 2, 0], ['f_roottable', 'deco', 2, 0], ['f_plant', 'deco', 3, 0], ['f_fire', 'deco', 2, 0], ['f_fountain', 'deco', 5, 0], ['f_goldstatue', 'deco', 6, 0],
  ];
  // 放下后要「盖」的大件：工作量（秒，一只伙伴的速度）
  const SITE = { f_hut: 5, f_sling: 6, f_zap: 5, f_laser: 7, f_frost: 7, f_well: 8, f_fountain: 8, f_goldstatue: 8 };
  const recipeOf = (id) => D.RECIPES.find((r) => r.out === id);
  function catOf(id) {
    const f = FIXED.find((x) => x[0] === id); if (f) return f[1];
    const d = item(id); if (!d) return null;
    if (d.t === 'seed' || d.t === 'flower' || d.t === 'sapling') return 'farm';
    if (d.t === 'build') return 'road';
    if (d.t === 'kit') return 'camp';
    if (d.t === 'furn') return d.tw || d.def ? 'def' : 'deco';
    return null;
  }
  // 当前能看到的全部建造项
  function pieces() {
    const inv = S.save.inv, out = GROUND.slice(), seen = new Set(['pave']);
    for (const [id, cat, lv, drag] of FIXED) { if (!item(id)) continue; seen.add(id); out.push({ id: 'i_' + id, item: id, cat, n: item(id).n, ic: id, lv, drag, d: item(id).d }); }
    for (const it of inv) { // 背包里别的能摆的东西
      if (!it || seen.has(it.id)) continue; const c = catOf(it.id); if (!c) continue; seen.add(it.id);
      const d = item(it.id); if (d.t === 'furn' && !(d.solid != null || d.flat) && !c) continue;
      if (d.t === 'wall' || d.t === 'floor') continue;
      out.push({ id: 'i_' + it.id, item: it.id, cat: c, n: d.n, ic: it.id, lv: 1, drag: d.t === 'seed' || d.t === 'flower' ? 1 : 0, d: d.d });
    }
    return out;
  }
  // 这一件要花什么：{ bag: 背包里的现成数量, cost: 每放一个要扣的材料（没有现成的时候）, ok: 现在放得起吗 }
  function price(pc) {
    if (pc.g != null) {
      if (pc.use) { const bag = game.count(pc.use); return { bag, cost: bag ? {} : { stone: 1 }, ok: bag > 0 || game.haveMat('stone') >= 1 }; }
      return { bag: 0, cost: pc.cost, ok: game.canPay(pc.cost) || !Object.keys(pc.cost).length };
    }
    const bag = game.count(pc.item), r = recipeOf(pc.item);
    if (bag) return { bag, cost: {}, ok: true };
    if (!r) return { bag: 0, cost: null, ok: false };
    return { bag: 0, cost: r.need, per: r.n || 1, ok: game.canPay(r.need) };
  }

  /* ================= 基地等级 ================= */
  const LV = [0, 12, 40, 90, 160, 260, 400, 580, 820, 1120, 1500, 2000, 2600, 3300, 4200];
  let score = 0, parts = {}, scoreT = 0, huts = [];
  function calc() {
    const room = S.island; if (!room) return;
    let road = 0, soil = 0, crop = 0, furn = 0, def = 0, hut = 0; huts = [];
    for (const [i, g] of room.gov) { if (g === room.ground[i]) continue; if (g === Gd.PATH || g === Gd.PAVE || g === Gd.PLAZA) road += g === Gd.PATH ? 1 : 2; else if (g === Gd.SOIL) soil++; }
    for (const [i, o] of room.ovr) {
      if (!o) continue;
      if (o.k === 'crop') crop++;
      else if (o.k === 'f' && o.bp == null) { if (o.v === 'f_hut') { hut++; huts.push({ x: i % room.S, y: (i / room.S) | 0 }); } else if (item(o.v) && (item(o.v).tw || item(o.v).def)) def++; else furn++; }
    }
    const pets = BI.PT ? BI.PT.data().list.length : 0, proj = D.PROJECTS.filter((p) => W.has(p.id)).length, camp = ['tent', 'fire', 'wbench', 'board'].filter((k) => W.has(k)).length;
    parts = { road, soil, crop, furn, def, hut, pets, proj, camp };
    score = Math.min(road, 300) + Math.min(soil, 120) + Math.min(crop, 120) + furn * 3 + def * 5 + hut * 12 + pets * 15 + proj * 25 + camp * 6;
  }
  const lvOf = (s) => { let l = 1; while (l < LV.length && s >= LV[l]) l++; return l; };
  BD.score = () => score; BD.level = () => lvOf(score); BD.parts = () => parts;
  BD.next = () => { const l = lvOf(score); return l < LV.length ? LV[l] : null; };
  BD.huts = () => huts.length; BD.hutList = () => huts;
  BD.calc = calc;
  const bs = () => { const s = S.save; if (!s.base) s.base = { lv: 0, road: 0, soil: 0, put: 0 }; return s.base; };
  BD.data = bs;
  const banner = (a, b, c) => { if (BI.X && BI.X.banner) BI.X.banner(a, b, c); else U().toast(a); };
  let lastBan = -1e9; // 最近一次有别的横幅的时间
  if (BI.X && BI.X.banner) { const bn0 = BI.X.banner; BI.X.banner = function () { lastBan = performance.now(); return bn0.apply(this, arguments); }; }
  const UNLOCK = (l) => [...GROUND, ...FIXED.map(([id, , lv]) => ({ n: item(id) ? item(id).n : id, lv }))].filter((p) => p.lv === l).map((p) => p.n);
  const REWARD = [null, null, { coins: 200, stone: 6 }, { coins: 400, wood: 10 }, { coins: 600, iron: 2 }, { coins: 900, xcrys: 3 }, { coins: 1200, iron: 3 }, { coins: 1600, gold: 1 }];
  function checkLevel(quiet) {
    const b = bs(), l = lvOf(score);
    if (!b.lv) { b.lv = l; return; } // 老存档第一次算分：不放礼花
    if (l <= b.lv) return;
    if (!quiet && (performance.now() - lastBan < 3500 || U().blocking() || (BI.Z && BI.Z.busy && BI.Z.busy()))) return; // 别的横幅、对话、打仗时先不放，等一会儿再说
    while (b.lv < l) {
      b.lv++; if (quiet) continue;
      const un = UNLOCK(b.lv), rw = REWARD[Math.min(b.lv, REWARD.length - 1)] || { coins: 2000 };
      for (const k in rw) { if (k === 'coins') game.coins(rw[k]); else game.give(k === 'xcrys' && !item('xcrys') ? 'iron' : k, rw[k], true); }
      A.play('fanfare'); banner('基地升到 Lv' + b.lv + '！', un.length ? '解锁：' + un.slice(0, 3).join('、') + (un.length > 3 ? ' 等 ' + un.length + ' 样' : '') : '奖励已经放进背包', 'won'); lastBan = performance.now();
      game.fx('spark', S.me.x, S.me.y - 1.2, 18, '#ffe070');
    }
    game.touch(); hud();
  }

  /* ================= 工地 ================= */
  const siteAt = (x, y) => { const o = W.objAt(S.island, x, y, S.t); return o && o.k === 'f' && o.bp != null ? o : null; };
  BD.siteAt = siteAt;
  // 离 (x,y) 最近、r 格以内的工地
  BD.siteNear = function (x, y, r) {
    const room = S.island; if (!room || S.room !== room) return null; let best = null, bd = r;
    for (const [i, o] of room.ovr) { if (!o || o.k !== 'f' || o.bp == null) continue; const sx = i % room.S, sy = (i / room.S) | 0, d = Math.hypot(sx + 0.5 - x, sy + 0.5 - y); if (d < bd) { bd = d; best = { x: sx, y: sy, o }; } }
    return best;
  };
  // 往工地上加工作量（秒）。盖好了返回 true
  BD.work = function (x, y, sec, who) {
    const room = S.island, o = siteAt(x, y); if (!o) return false;
    const need = SITE[o.v] || 5, bp = Math.min(1, o.bp + sec / need);
    if (bp >= 1) {
      game.setObj(room, x, y, { k: 'f', v: o.v });
      A.play('bash'); setTimeout(() => A.play('ok'), 140); BI.R.shake(1.2); game.fx('spark', x + 0.5, y - 0.2, 14, '#ffe070'); game.fx('dust', x + 0.5, y + 0.6, 10, '#c8b090');
      U().toast(item(o.v).n + ' 盖好了！' + (o.v === 'f_hut' ? '能多住一只伙伴了' : ''));
      game.stat('built'); calc(); checkLevel(); return true;
    }
    game.setObj(room, x, y, Object.assign({}, o, { bp }));
    if (who !== 'pet' || Math.random() < 0.4) game.fx('dust', x + 0.5, y + 0.7, 3, '#c8b090');
    return false;
  };
  // 你对着工地按行动键
  const xa0 = BI.X && BI.X.actInfo;
  if (BI.X) BI.X.actInfo = function () {
    const md = game.mode && game.mode();
    if (S.room === S.island && md !== 'atk' && md !== 'tame' && !S.carry) {
      const f = game.front(), o = siteAt(f.x, f.y);
      if (o) return { k: 'build', label: '盖' + item(o.v).n + ' ' + Math.floor(o.bp * 100) + '%', icon: 'ui_hammer', repeat: 1, run: () => { BI.R.kick((f.x + 0.5 - S.me.x) * 2, 0); A.play('bash', { em: 'subtle' }); game.fx('chip', f.x + 0.5, f.y + 0.3, 4, '#c89860'); BD.work(f.x, f.y, 0.9, 'me'); } };
    }
    return xa0 ? xa0.apply(this, arguments) : null;
  };
  // 工地的样子：从下往上一点点长出来，外面围着脚手架，头上一根进度条
  const siteCache = new Map();
  function siteSpr(v, k) {
    const st = Math.max(1, Math.min(8, Math.ceil(k * 8))), key = v + st; let c = siteCache.get(key); if (c) return c;
    const s = G.furn[v]; c = G.mk(16, 24); const g = c.getContext('2d'), h = Math.round(24 * st / 8);
    if (s) { g.globalAlpha = 0.95; g.drawImage(s, 0, 24 - h, 16, h, 0, 24 - h, 16, h); g.globalAlpha = 1; }
    g.fillStyle = '#9a6a3a'; g.fillRect(1, 6, 1, 18); g.fillRect(14, 6, 1, 18); g.fillStyle = '#c8945a'; g.fillRect(1, 11, 14, 1); g.fillRect(1, 18, 14, 1);
    g.fillStyle = '#7a4a2a'; for (let i = 0; i < 6; i++) { g.fillRect(2 + i * 2, 11 + i, 1, 1); }
    siteCache.set(key, c); return c;
  }
  BD.drawSite = function (o, x, y, list, push) {
    const X = x * T + 8, Y = y * T + 16, s = siteSpr(o.v, o.bp);
    push(s, X - 8, Y - 24, Y - 0.5);
    list.push({ z: Y + 0.4, fn: (g, cx, cy) => { const bx = Math.round(X - cx - 7), by = Math.round(Y - cy - 29); g.fillStyle = 'rgba(40,24,16,0.85)'; g.fillRect(bx, by, 14, 3); g.fillStyle = '#ffd860'; g.fillRect(bx + 1, by + 1, Math.max(1, Math.round(12 * o.bp)), 1); } });
  };

  /* ================= 放 / 拆 ================= */
  const okGround = (pc, g) => pc.g === Gd.SOIL ? g === Gd.GRASS : g === Gd.GRASS || g === Gd.SAND || g === Gd.SOIL || g === Gd.PATH || g === Gd.PAVE || g === Gd.PLAZA;
  const SMALL = { weed: 'weed', twig: 'branch', pebble: 'stone', shell: null, mush: 'mush' };
  function groundWhy(pc, x, y) {
    const room = S.island, i = y * room.S + x;
    if (x < 2 || y < 2 || x >= W.MW - 2 || y >= W.MH - 2) return '这里放不下';
    const g = W.gAt(room, x, y); if (g === pc.g) return 'same';
    if (!okGround(pc, g)) return pc.g === Gd.SOIL ? '农田要开在草地上' : '路要铺在草地或沙地上';
    const o = W.objAt(room, x, y, S.t); if (o && !(o.k in SMALL)) return '上面有东西';
    if (room.block[i]) return '这里放不下';
    if (room.plan && room.plan[i]) return '这块地留给以后的建设项目';
    if (g === Gd.SOIL && o) return '上面有东西';
    return '';
  }
  // 返回 '' = 放好了；否则是原因
  function placeOne(pc, x, y) {
    const room = S.island;
    if (pc.g != null) {
      const why = groundWhy(pc, x, y); if (why) return why;
      const pr = price(pc); if (!pr.ok) return '材料不够';
      const o = W.objAt(room, x, y, S.t); if (o && o.k in SMALL) { const id = o.k === 'shell' ? o.v : SMALL[o.k]; game.removeObj(room, x, y); if (id) game.give(id, 1, true); }
      if (pc.use && pr.bag) game.take(pc.use, 1); else if (Object.keys(pr.cost).length) game.payMats ? game.payMats(pr.cost) : null;
      game.setGround(x, y, pc.g);
      const b = bs(); if (pc.g === Gd.SOIL) { b.soil++; A.play('dig', { em: 'subtle' }); game.fx('dust', x + 0.5, y + 0.6, 4, '#8a5a38'); } else { b.road++; A.play('step', pc.g === Gd.PATH ? 'grass' : 'stone'); game.fx('dust', x + 0.5, y + 0.6, 3, '#c8c0b0'); }
      return '';
    }
    let pr = price(pc);
    if (!pr.ok) return pr.cost ? '材料不够' : '背包里没有';
    const d0 = item(pc.item);
    if (d0.t === 'furn') { const w0 = game.placeWhy(x, y, !!d0.solid, true); if (w0) return w0; }
    if (!pr.bag) { // 当场做一个
      const r = recipeOf(pc.item); if (!r) return '背包里没有';
      if (game.add(pc.item, r.n || 1)) { game.take(pc.item, 99); return '背包满了'; }
      game.payMats(r.need);
    }
    const why = game.placeAt(pc.item, x, y); if (why) return why;
    bs().put++;
    if (SITE[pc.item]) { const o = W.objAt(room, x, y, S.t); if (o && o.k === 'f') { game.setObj(room, x, y, { k: 'f', v: o.v, bp: 0 }); game.fx('dust', x + 0.5, y + 0.6, 8, '#c8b090'); const b = bs(); if ((b.tipSite = (b.tipSite || 0) + 1) <= 2) U().toast('工地开工了！伙伴会来帮忙，你也可以对着它按行动键敲'); } }
    return '';
  }
  function removeOne(x, y) {
    const room = S.island, i = y * room.S + x, o = W.objAt(room, x, y, S.t);
    if (o && (o.k === 'f' || o.k === 'pub' || o.k === 'fl')) return game.pickAt(x, y) ? '' : '拆不了';
    if (o) return '拆不了';
    const g = W.gAt(room, x, y), g0 = room.ground[i];
    if (g !== g0 && (g === Gd.PATH || g === Gd.PLAZA || g === Gd.PAVE || g === Gd.SOIL)) {
      game.setGround(x, y, g0 === g ? Gd.GRASS : g0);
      if (g === Gd.PLAZA) game.give('stone', 2, true); else if (g === Gd.PAVE) game.give('pave', 1, true);
      A.play('dig', { em: 'subtle' }); game.fx('dust', x + 0.5, y + 0.6, 4, '#b8a890'); return '';
    }
    return '拆不了';
  }

  /* ================= 建造模式 ================= */
  let on = false, cat = 'road', sel = 'g_path', del = false, cur = null, drag = null, lastWhy = '', whyT = 0, mouseAt = null;
  BD.on = () => on;
  const piece = () => pieces().find((p) => p.id === sel) || GROUND[0];
  const locked = (pc) => (pc.lv || 1) > BD.level();
  BD.open = function (c, id) {
    if (!S.started || !S.save || on) return;
    if (S.room !== S.island || S.inHouse) { A.play('err'); U().toast('在岛上才能建造'); return; }
    if (U().blocking()) return;
    on = true; del = false; if (c) cat = c; if (id) sel = id;
    if (!pieces().some((p) => p.id === sel && p.cat === cat)) { const f = pieces().find((p) => p.cat === cat && !locked(p)); if (f) sel = f.id; }
    document.body.classList.add('building'); A.play('open'); S.auto = null; game.release && game.release();
    calc(); bar(); hud();
  };
  BD.close = function () { if (!on) return; on = false; drag = null; cur = null; document.body.classList.remove('building'); A.play('close'); const el = document.getElementById('buildbar'); if (el) el.style.display = 'none'; hud(); };
  BD.toggle = () => (on ? BD.close() : BD.open());
  BD.pick = function (id) { const p = pieces().find((q) => q.id === id); if (!p) return; sel = id; cat = p.cat; del = false; bar(); };
  BD.setCat = function (c) { cat = c; const cur0 = pieces().find((p) => p.id === sel); if (!cur0 || cur0.cat !== c) { const f = pieces().find((p) => p.cat === c && !locked(p)) || pieces().find((p) => p.cat === c); if (f) sel = f.id; } del = false; bar(); };
  // 在 (x,y) 放 / 拆；返回 '' 表示成功
  BD.at = function (x, y, quiet) {
    if (!on) return 'off';
    let why;
    if (del) why = removeOne(x, y);
    else { const pc = piece(); why = locked(pc) ? '基地 Lv' + pc.lv + ' 解锁' : placeOne(pc, x, y); }
    if (why === 'same') return why;
    if (why) { if (!quiet && (why !== lastWhy || whyT <= 0)) { A.play('err'); U().toast(why); lastWhy = why; whyT = 1.2; } return why; }
    calc(); checkLevel(); game.touch(); bar(true); hud();
    return '';
  };
  const tileAt = (cx, cy) => { const R = BI.R; return { x: Math.floor((cx / R.zoom + R.cx) / T), y: Math.floor((cy / R.zoom + R.cy) / T) }; };
  // 光标：鼠标 / 手指所在的格子；没用过鼠标就是面前那一格
  const cursor = () => cur || (mouseAt && performance.now() - mouseAt.t < 4000 ? mouseAt : null) || game.front();
  BD.cursor = cursor;

  function hookInput() {
    const app = document.getElementById('app');
    app.addEventListener('pointerdown', (e) => {
      if (!on || e.target !== app) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (e.button === 2) { del = true; bar(); }
      const t = tileAt(e.clientX, e.clientY); cur = t; drag = { id: e.pointerId, x: t.x, y: t.y, n: 0, del: e.button === 2 };
      try { app.setPointerCapture(e.pointerId); } catch (_) {}
      const r = BD.at(t.x, t.y); if (!r || r === 'same') drag.n++;
    }, true);
    app.addEventListener('pointermove', (e) => {
      if (!on) return;
      const t = tileAt(e.clientX, e.clientY);
      if (e.pointerType === 'mouse') mouseAt = { x: t.x, y: t.y, t: performance.now() };
      if (!drag || e.pointerId !== drag.id) return;
      e.stopImmediatePropagation(); cur = t;
      const pc = piece(); if (!del && !pc.drag) return;
      // 拖得快时中间的格子也补上
      let { x, y } = drag; const n = Math.max(Math.abs(t.x - x), Math.abs(t.y - y));
      for (let k = 1; k <= n; k++) { const xx = Math.round(x + ((t.x - x) * k) / n), yy = Math.round(y + ((t.y - y) * k) / n); BD.at(xx, yy, true); }
      drag.x = t.x; drag.y = t.y;
    }, true);
    const up = (e) => { if (!drag || e.pointerId !== drag.id) return; e.stopImmediatePropagation(); if (drag.del) { del = false; bar(); } drag = null; if (e.pointerType !== 'mouse') setTimeout(() => { if (!drag) cur = null; }, 900); };
    app.addEventListener('pointerup', up, true); app.addEventListener('pointercancel', up, true);
    // 键盘
    const k0 = U().key;
    U().key = function (k) {
      if (on) {
        if (k === 'Escape' || k === 't' || k === 'T') { BD.close(); return true; }
        if (k === ' ' || k === 'e' || k === 'E' || k === 'Enter') { const c = cursor(); BD.at(c.x, c.y); return true; }
        if (k === 'x' || k === 'X' || k === 'Delete' || k === 'Backspace') { const was = del; del = true; const c = cursor(); BD.at(c.x, c.y); del = was; bar(); return true; }
        if (k === 'q' || k === 'Q' || k === 'r' || k === 'R') { const list = pieces().filter((p) => p.cat === cat), i = list.findIndex((p) => p.id === sel); const nx = list[(i + (k === 'q' || k === 'Q' ? list.length - 1 : 1)) % list.length]; if (nx) { sel = nx.id; del = false; A.play('sel'); bar(); } return true; }
        if (k === 'Tab') { const i = CATS.findIndex((c) => c[0] === cat); BD.setCat(CATS[(i + 1) % CATS.length][0]); A.play('sel'); return true; }
        if (k >= '1' && k <= '9') { const list = pieces().filter((p) => p.cat === cat), p = list[+k - 1]; if (p) { sel = p.id; del = false; A.play('sel'); bar(); } return true; }
        if (k === 'i' || k === 'I' || k === 'b' || k === 'B' || k === 'm' || k === 'M') BD.close();
      }
      const r = k0.apply(this, arguments); if (r) return r;
      if ((k === 't' || k === 'T') && S.started && !U().blocking()) { BD.open(); return true; }
      return false;
    };
  }

  /* ================= 界面 ================= */
  let barEl = null, btnEl = null, chipEl = null, barKey = '';
  const kit = () => U().kit();
  function costChips(c, per) {
    const { h, ic } = kit(); if (!c) return [];
    return Object.keys(c).map((k) => { const n = Math.ceil(c[k] / (per || 1)), have = game.haveMat(k); return h('span', { class: 'bkx' + (have >= n ? '' : ' no') }, ic(k === 'xcrys' && !item('xcrys') ? 'iron' : k, 'sm'), String(n)); });
  }
  function bar(soft) {
    const { h, ic } = kit();
    if (!barEl) { barEl = h('div', { id: 'buildbar' }); document.getElementById('hud').append(barEl); }
    barEl.style.display = on ? '' : 'none'; if (!on) return;
    const all = pieces(), list = all.filter((p) => p.cat === cat), pc = piece(), pr = price(pc), lvl = BD.level();
    const key = [cat, sel, del, lvl, BI.lang, list.map((p) => { const q = price(p); return p.id + q.bag + q.ok; }).join()].join('|');
    if (soft && key === barKey) return; barKey = key;
    const tip = del ? '点一下拆掉：路、田、自己摆的东西都能收回来' : locked(pc) ? '基地 Lv' + pc.lv + ' 解锁' : pc.d || '';
    const how = document.body.classList.contains('touch') ? (pc.drag || del ? '点地面放下 · 按住拖动连着铺' : '点地面放下') : (pc.drag || del ? '点击放下 · 按住拖动连着铺 · 右键拆 · T 关闭' : '点击或按空格放下 · 右键拆 · T 关闭');
    barEl.replaceChildren(
      h('div', { class: 'bktip' }, h('b', null, del ? '拆除' : pc.n), h('span', null, tip), h('i', null, how)),
      h('div', { class: 'bktabs' }, CATS.filter((c) => all.some((p) => p.cat === c[0])).map(([id, n, icn]) => h('button', { class: 'bktab' + (id === cat && !del ? ' on' : ''), on: { click: () => { A.play('sel'); BD.setCat(id); } } }, ic(icn, 'sm'), h('span', null, n)))),
      h('div', { class: 'bkrow' },
        h('button', { class: 'bkdel' + (del ? ' on' : ''), on: { click: () => { A.play('toggle'); del = !del; bar(); } } }, ic('b_del'), h('small', null, '拆除')),
        h('div', { class: 'bkcards' }, list.map((p) => {
          const q = price(p), lk = locked(p);
          return h('button', { class: 'bkc' + (p.id === sel && !del ? ' on' : '') + (lk ? ' lock' : !q.ok ? ' poor' : ''), on: { click: () => { A.play('sel'); sel = p.id; del = false; bar(); } } },
            ic(p.ic), h('small', null, p.n),
            lk ? h('i', { class: 'bklv' }, 'Lv' + p.lv) : q.bag ? h('i', { class: 'bkown' }, '×' + q.bag) : h('i', { class: 'bkcost' }, ...(q.cost && Object.keys(q.cost).length ? costChips(q.cost, q.per) : [h('span', { class: 'bkx free' }, '免费')])));
        })),
        h('button', { class: 'bkok', on: { click: () => BD.close() } }, h('b', null, '✓'), h('small', null, '完成'))));
    void pr;
  }
  function hud() {
    const { h, ic } = kit();
    if (!btnEl) {
      btnEl = h('button', { id: 'bbtn', 'aria-label': 'build', on: { click: (e) => { e.stopPropagation(); A.play('ui'); BD.toggle(); } } });
      document.getElementById('hud').append(btnEl);
    }
    if (!chipEl) { chipEl = h('div', { id: 'bklv', class: 'pill', on: { click: () => { A.play('ui'); BD.open(); } } }); const hb = document.getElementById('hudbar'); if (hb) hb.after(chipEl); }
    const show = !!(S.started && S.save && S.save.ufo && S.save.ufo.met) || W.has('fire');
    btnEl.style.display = show ? '' : 'none'; chipEl.style.display = show ? '' : 'none';
    const want = questWants();
    btnEl.replaceChildren(ic(on ? 'ui_hammer' : 'ui_hammer'), h('small', null, on ? '完成' : '建造'));
    btnEl.classList.toggle('on', on); btnEl.classList.toggle('hint', !on && want);
    const l = BD.level(), nx = BD.next(), base = LV[l - 1] || 0, k = nx ? (score - base) / (nx - base) : 1;
    const ck = l + '|' + Math.round(k * 20) + '|' + BI.lang;
    if (chipEl.dataset.k !== ck) { chipEl.dataset.k = ck; chipEl.replaceChildren(ic('b_base', 'sm'), h('b', null, '基地 Lv' + l), h('i', { class: 'bkbar' }, h('b', { style: 'width:' + Math.round(Math.max(0.04, k) * 100) + '%' }))); chipEl.title = BI.plain('基地 Lv' + l + (nx ? ' · 下一级还差 ' + (nx - score) + ' 分' : '')); }
  }
  BD.hud = hud;

  /* ================= 主线目标 ================= */
  const met = () => !!(S.save && S.save.ufo && S.save.ufo.met);
  const crops = () => { let n = 0; for (const [, o] of S.island.ovr) if (o && o.k === 'crop') n++; return n; };
  // 当前主线步骤（没有就交给原来的剧情）
  function quest() {
    if (!S.save || !S.island || !met()) return null;
    const b = bs(), H = W.has;
    if (!b.q1 && b.road < 6) return { id: 'road', t: '点「建造」，铺一条小路 ' + Math.min(b.road, 6) + '/6', more: '选「土路」，在地上点一下就铺一格；按住拖动能一口气铺一排。路、田、栅栏、伙伴窝……都在「建造」里。', btn: 1 };
    if (!b.q1) { b.q1 = 1; game.touch(); }
    if (!H('tent') || !H('fire')) return null; // 交给原来的剧情：搭帐篷、生营火（也在「建造」的营地页里）
    if (!b.q2) {
      const n = crops();
      if (n < 4) { if (!b.seeds) { b.seeds = 1; if (!game.count('sd_turnip')) game.give('sd_turnip', 6, true); U().toast('奥比塞给你 6 包芜菁种子'); } return { id: 'farm', t: '开一块田，种下 4 棵菜 ' + n + '/4', more: '「建造」→「农田」：拖一下开出一片田；再选芜菁种子，在田里点一点就种下了。', btn: 1 }; }
      b.q2 = 1; game.touch();
    }
    if (!b.q3) {
      if (!game.statVal('petwork')) return { id: 'pet', t: '派伙伴去田里干活', more: '走到田边，对着伙伴按行动键，选「就在这里干活」。绿豆仔会自己给庄稼浇水。' };
      b.q3 = 1; game.touch();
    }
    if (!H('tz')) return null; // 睡一觉，团子会来
    if (!b.q4) {
      if (!huts.length) {
        const s = BD.siteNear(S.me.x, S.me.y, 999);
        return { id: 'hut', t: s ? '把伙伴窝盖完 ' + Math.floor(s.o.bp * 100) + '%' : '盖一个伙伴窝（木头 6、石头 3）', more: s ? '伙伴会跑去帮忙；你也可以对着工地按住行动键一起敲。' : '砍树得木头，敲石头得石头。「建造」→「伙伴」→ 伙伴窝，放下以后大家一起盖。每个窝能多住一只伙伴。', btn: !s };
      }
      b.q4 = 1; game.touch();
    }
    return null;
  }
  function questWants() { const q = game.storyGoal(); return !!(q && q.btn); }
  BD.quest = quest;
  // 剧情和零件都走完以后：目标卡说基地等级
  function levelGoal() {
    if (!met()) return null;
    const l = BD.level(), nx = BD.next(); if (!nx) return null;
    return { t: '基地 Lv' + l + ' → Lv' + (l + 1) + '：还差 ' + (nx - score) + ' 分', more: '铺路、开田、种菜、摆东西、盖伙伴窝、收编伙伴、完成建设项目都加分。升级会解锁新的建造。' };
  }
  // 手套「举起来扔」的小教程放到主线（盖好第一个伙伴窝）之后，开头只教一件事
  if (BI.X) { const g2 = BI.X.goal2; BI.X.goal2 = function () { if (met() && !bs().q4) return null; return g2 ? g2.apply(this, arguments) : null; }; }
  const sg0 = game.storyGoal;
  game.storyGoal = function () {
    if (!met()) return sg0.apply(this, arguments); // 还没见到奥比：先走开场（陨石、打虫、飞船舱）
    const q = quest(); if (q) return q;
    return sg0.apply(this, arguments) || levelGoal();
  };

  /* ================= 每帧 ================= */
  const fr0 = BI.P.frame;
  BI.P.frame = function (dt) {
    fr0.apply(this, arguments);
    if (!S.save || !S.started) return;
    if (whyT > 0) whyT -= dt;
    if ((scoreT -= dt) <= 0) { scoreT = 1.5; calc(); checkLevel(); hud(); if (on) bar(true); }
    if (on && (S.room !== S.island || U().blocking())) BD.close();
  };
  // 光标处的预览：绿色 = 能放，红色 = 放不了
  const dr0 = BI.P.draw;
  BI.P.draw = function (push, list, halos, lights, clock) {
    dr0.apply(this, arguments);
    if (!on || !S.save || S.room !== S.island) return;
    const c = cursor(), pc = piece(), X = c.x * T, Y = c.y * T;
    let ok;
    if (del) { const o = W.objAt(S.island, c.x, c.y, S.t), g = W.gAt(S.island, c.x, c.y); ok = (o && (o.k === 'f' || o.k === 'pub' || o.k === 'fl')) || (!o && g !== S.island.ground[c.y * S.island.S + c.x]); }
    else if (locked(pc)) ok = false;
    else if (pc.g != null) { const w = groundWhy(pc, c.x, c.y); ok = !w || w === 'same'; ok = ok && price(pc).ok; }
    else ok = price(pc).ok && !game.placeWhy(c.x, c.y, !!(item(pc.item) && item(pc.item).solid), true);
    const icon = !del && G.furn[pc.item] ? G.furn[pc.item] : null;
    list.push({ z: -1e6, fn: (g, cx, cy) => {
      const x = Math.round(X - cx), y = Math.round(Y - cy), a = 0.55 + 0.25 * Math.sin(clock * 6);
      g.fillStyle = del ? 'rgba(255,120,90,' + a * 0.55 + ')' : ok ? 'rgba(120,255,150,' + a * 0.5 + ')' : 'rgba(255,80,80,' + a * 0.5 + ')';
      g.fillRect(x, y, T, T);
      g.fillStyle = del ? '#ff8a6a' : ok ? '#c8ffd0' : '#ff8080';
      g.fillRect(x, y, T, 1); g.fillRect(x, y + T - 1, T, 1); g.fillRect(x, y, 1, T); g.fillRect(x + T - 1, y, 1, T);
    } });
    if (icon) list.push({ z: Y + T, fn: (g, cx, cy) => { g.globalAlpha = 0.6; g.drawImage(icon, Math.round(X - cx), Math.round(Y + T - 24 - cy)); g.globalAlpha = 1; } });
  };

  /* ================= 开局 / 读档 ================= */
  const st0 = game.start;
  game.start = function () { const r = st0.apply(this, arguments); setTimeout(() => { calc(); checkLevel(true); hud(); }, 0); return r; };
  hookInput();

  /* ================= 英文 ================= */
  if (BI.I18N && BI.I18N.en) {
    Object.assign(BI.I18N.en.exact, {
      '伙伴窝': 'Buddy hut', '圆滚滚的小窝。每个窝能多住一只伙伴，伙伴休息时会钻进去睡觉。': 'A round little hut. Each one houses one more buddy, and resting buddies sleep inside.',
      '路': 'Paths', '农田': 'Fields', '围栏': 'Fences', '伙伴': 'Buddies', '防御': 'Defense', '装饰': 'Decor', '营地': 'Camp',
      '土路': 'Dirt path', '石板路': 'Stone path', '花砖路': 'Tile path',
      '免费。踩出来的土路，最适合先把要去的地方连起来。': 'Free. A trodden dirt path, great for linking places up first.',
      '每格 1 块石头（背包里有铺路砖就先用砖）。': '1 stone per tile (uses paving bricks from your bag first).',
      '每格 2 块石头。铺在门口、广场，一下子就像个小镇了。': '2 stones per tile. Lay it by doors and squares and it starts to feel like a town.',
      '免费。拖一下就开出一片田，再选种子种下去。': 'Free. Drag to till a whole field, then pick seeds to plant.',
      '建造': 'Build', '完成': 'Done', '拆除': 'Remove', '免费': 'Free',
      '点一下拆掉：路、田、自己摆的东西都能收回来': 'Tap to remove: paths, fields and things you placed all come back',
      '点地面放下 · 按住拖动连着铺': 'Tap the ground to place · Hold and drag to paint', '点地面放下': 'Tap the ground to place',
      '点击放下 · 按住拖动连着铺 · 右键拆 · T 关闭': 'Click to place · Drag to paint · Right-click removes · T to close',
      '点击或按空格放下 · 右键拆 · T 关闭': 'Click or press Space to place · Right-click removes · T to close',
      '在岛上才能建造': 'You can only build on the island', '这里放不下': "Can't place here", '上面有东西': 'Something is in the way',
      '农田要开在草地上': 'Fields go on grass', '路要铺在草地或沙地上': 'Paths go on grass or sand', '这块地留给以后的建设项目': 'This land is saved for a future project',
      '材料不够': 'Not enough materials', '背包里没有': 'None in your bag', '背包满了': 'Bag is full', '拆不了': "Can't remove that",
      '工地开工了！伙伴会来帮忙，你也可以对着它按行动键敲': 'Construction started! Buddies will help, and you can hammer it with Action too',
      '能多住一只伙伴了': 'One more buddy can live here now',
      '奖励已经放进背包': 'Rewards are in your bag',
      '奥比塞给你 6 包芜菁种子': 'Obi slips you 6 packs of turnip seeds',
      '派伙伴去田里干活': 'Send a buddy to work the field',
      '走到田边，对着伙伴按行动键，选「就在这里干活」。绿豆仔会自己给庄稼浇水。': 'Walk to your field, face a buddy, press Action and pick "Work here". The grub will water crops on its own.',
      '盖一个伙伴窝（木头 6、石头 3）': 'Build a buddy hut (6 wood, 3 stone)',
      '伙伴会跑去帮忙；你也可以对着工地按住行动键一起敲。': 'Buddies run over to help. You can also hold Action at the site to hammer along.',
      '砍树得木头，敲石头得石头。「建造」→「伙伴」→ 伙伴窝，放下以后大家一起盖。每个窝能多住一只伙伴。': 'Chop trees for wood, hit rocks for stone. Build → Buddies → Buddy hut, then everyone builds it together. Each hut houses one more buddy.',
      '选「土路」，在地上点一下就铺一格；按住拖动能一口气铺一排。路、田、栅栏、伙伴窝……都在「建造」里。': 'Pick "Dirt path" and tap the ground to lay a tile; hold and drag to lay a whole row. Paths, fields, fences, buddy huts... it\'s all in Build.',
      '「建造」→「农田」：拖一下开出一片田；再选芜菁种子，在田里点一点就种下了。': 'Build → Fields: drag to till a field, then pick turnip seeds and tap the soil to plant.',
      '铺路、开田、种菜、摆东西、盖伙伴窝、收编伙伴、完成建设项目都加分。升级会解锁新的建造。': 'Paths, fields, crops, placed items, buddy huts, tamed buddies and finished projects all add points. Leveling up unlocks new builds.',
      '收编外星小怪，一起建造你的荒岛基地': 'Tame little aliens and build your island base together',
      '点「建造」随便铺路、开田、盖房子，伙伴们会跑来帮你一起盖。': 'Tap Build to lay paths, till fields and put up huts anywhere. Your buddies run over to help.',
      '点「建造」（电脑按 T）：铺路、开田、围栏杆、伙伴窝、炮塔，想放哪就放哪': 'Tap Build (T on PC): paths, fields, fences, buddy huts, towers, wherever you like',
      '打残的外星虫、喂果子的小毛球都能变成伙伴：帮你盖房、种地、开荒、守岛': 'Beaten-up aliens and fruit-fed fluffballs become buddies: they build, farm, clear land and guard',
      '基地升级': 'Grow your base', '盖得越多基地等级越高，解锁新的路、炮塔和装饰；新邻居也会搬来': 'The more you build, the higher your base level: new paths, towers and decor unlock, and new neighbors move in',
      '：建造模式（铺路、开田、盖伙伴窝）': ': Build mode (paths, fields, buddy huts)',
      '点「建造」，把帐篷搭起来': 'Tap Build and pitch your tent', '「建造」→「营地」→ 帐篷包，在一块 3×2 格的空地上点一下。搭在哪儿都行。': 'Build → Camp → Tent kit, then tap a clear 3×2 spot. Anywhere is fine.',
      '「建造」→「营地」→ 营火，点一下空地。以后用「拆除」就能收回来换地方。': 'Build → Camp → Campfire, then tap an empty spot. Use Remove later to move it.',
    });
    BI.I18N.en.pat.unshift(
      ['点「建造」，铺一条小路 (\\d+)/6', 'Tap Build and lay a short path $1/6'],
      ['开一块田，种下 4 棵菜 (\\d+)/4', 'Till a field and plant 4 crops $1/4'],
      ['把伙伴窝盖完 (\\d+)%', 'Finish building the buddy hut $1%'],
      ['基地 Lv(\\d+) → Lv(\\d+)：还差 (\\d+) 分', 'Base Lv$1 → Lv$2: $3 points to go'],
      ['基地 Lv(\\d+) · 下一级还差 (\\d+) 分', 'Base Lv$1 · $2 points to the next level'],
      ['基地升到 Lv(\\d+)！', 'Base reached Lv$1!'], ['基地 Lv(\\d+) 解锁', 'Unlocks at base Lv$1'], ['基地 Lv(\\d+)', 'Base Lv$1'],
      ['解锁：(.+) 等 (\\d+) 样', 'Unlocked: $1 and more ($2)'], ['解锁：(.+)', 'Unlocked: $1'], ['盖(.+) (\\d+)%', 'Build $1 $2%'], ['(.+) 盖好了！(.*)', '$1 is built! $2'],
    );
  }
})();
