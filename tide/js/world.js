/* 莓果岛 — 世界：地图生成 / 时间天气 / 地块与物件规则
   设计说明（为以后联机预留）：
   - 基础地图由固定种子确定性生成，不存档；玩家造成的改动只存“覆盖层”(ovr/gov)。
   - 时间 = 真实时钟 + 世界偏移量；天气、每日刷新、居民行走路线全部是“时间的确定性函数”，
     所以以后多人联机时，每个客户端不需要服务器模拟也能看到一致的世界。 */
(function () {
  const BI = window.BI, D = BI.D;
  const W = (BI.W = {});
  const OW = 88, OH = 68; // 最初的小镇范围（生成结果保持不变，老存档坐标不动）
  const MW = (W.MW = 140), MH = (W.MH = 104);
  const G = (W.G = { SEA: 0, RIVER: 1, POND: 2, SAND: 3, GRASS: 4, PATH: 5, BRIDGE: 6, PLAZA: 7, SOIL: 8, FLOOR: 9, VOID: 10, PAVE: 11 }); // PAVE：玩家铺的路砖
  W.isWater = (g) => g <= 2;
  W.WATERKIND = ['sea', 'river', 'pond'];
  W.DAY = 1440;
  W.EPOCH = Date.UTC(2026, 0, 1);
  W.offset = 0; // 游戏分钟偏移（存于世界 meta）

  W.hash = function (a, b, c) {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e3779b9, 668265263) ^ Math.imul((c | 0) + 77, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13;
    return (h >>> 0) / 4294967296;
  };
  W.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- 时间 ---------- */
  // 1 真实秒 = 1 游戏分钟；一天 = 24 真实分钟；一季 7 天；一年 28 天
  W.nowF = () => (Date.now() - W.EPOCH) / 1000 + W.offset;
  W.now = () => Math.floor(W.nowF());
  W.time = function () {
    const gm = W.now(), day = Math.floor(gm / 1440), min = gm - day * 1440;
    return { gm, day, min, hour: min / 60, season: Math.floor(day / 7) % 4, dos: (day % 7) + 1, year: Math.floor((day - (W.firstDay || 0)) / 28) + 1 };
  };
  W.inHours = (h, h0, h1) => (h0 < h1 ? h >= h0 && h < h1 : h >= h0 || h < h1);
  W.weather = function (t) {
    if (t.day === W.firstDay) return 'clear';
    const r = W.hash(t.day * 4 + Math.floor(t.hour / 6), 77, 3);
    if (r < 0.58) return 'clear';
    if (r < 0.78) return 'cloud';
    return t.season === 3 ? 'snow' : 'rain';
  };
  W.dark = function (h) {
    if (h >= 6.5 && h < 17.5) return 0;
    if (h >= 17.5 && h < 20) return (h - 17.5) / 2.5;
    if (h >= 20 || h < 4.5) return 1;
    return 1 - (h - 4.5) / 2;
  };

  /* ---------- 固定布局 ---------- */
  W.SPAWN = { x: 47, y: 35.5 };
  W.LAND = { x: 48.5, y: 8.7 }; // 新存档上岸的地方：北边沙滩，小船旁边
  W.BOAT = [49, 7]; // 搁在沙滩上的小划艇（以后码头就修在它旁边）
  W.PIER = { x0: 46, x1: 47, y0: 2, y1: 6, keeper: [46.5, 2.75] }; // 小码头（伸进海里，卡皮站在最前头）
  W.BUILD = [
    { type: 'shop', x: 40, y: 25, w: 5, h: 3, door: [42, 27], name: '卡皮杂货铺' },
    { type: 'museum', x: 47, y: 25, w: 7, h: 3, door: [50, 27], name: '莓果岛博物馆' },
  ];
  W.PLOTS = [];
  [[18, [33, 38, 50, 55]], [41, [33, 38, 50, 55]], [50, [33, 38, 50, 55]]].forEach((r) => r[1].forEach((x) => W.PLOTS.push({ x, y: r[0] })));
  W.PLAYER_PLOT = 5;
  W.NPC_PLOT = { tuanzi: 4, amo: 6, lizi: 1, bobo: 7, laoxiong: 8, xiaoxue: 10 };
  W.PLOTS.forEach((p, i) => {
    const b = { type: 'house', plot: i, x: p.x, y: p.y, w: 3, h: 2, door: [p.x + 1, p.y + 1] };
    if (i === W.PLAYER_PLOT) b.owner = 'me';
    for (const k in W.NPC_PLOT) if (W.NPC_PLOT[k] === i) b.npc = k;
    W.BUILD.push(b);
  });

  /* ---------- 开荒进度：哪些建设项目已经完成（存在世界文档 town 里） ---------- */
  W.town = {};
  // 「X 存在了吗」只问这一个函数。town 文档里既有建设项目（plaza、pier…），也有开荒的剧情进度：
  //   tent 帐篷搭好 / fire 营火生起 / tz 团子上岛 / wbench 工作台 / board 公告板 / kapi 卡皮的货船来过 / stall 卡皮留下来摆摊
  W.has = (id) => !!W.town[id];
  W.STORY = ['tent', 'fire', 'tz', 'wbench', 'board', 'kapi', 'stall'];
  // 卡皮的货船：码头建好的第二天起，隔一天来一次，白天停在码头；他决定留下来以后就不再跑船
  W.museumOpen = () => W.has('antler'); // 鹿博士来过岛上以后，博物馆才能建
  W.kapiDock = (t) => W.has('pier') && !W.has('stall') && t.day > W.town.pier && (t.day - W.town.pier) % 2 === 1 && t.hour >= 7 && t.hour < 19;
  // 一栋建筑现在是什么样子：shop / museum / house / tent（帐篷）/ lot（立着牌子的空地）/ null（还是荒地）
  W.bState = function (b) {
    if (b.type === 'shop') return W.has('shop') ? 'shop' : null;
    if (b.type === 'museum') return W.has('museum') ? 'museum' : null;
    if (b.owner) return W.has('home') ? 'house' : W.tentPos() ? 'tent' : null;
    if (b.npc) return W.has('h_' + b.npc) ? 'house' : b.npc === 'tuanzi' ? (W.has('tz') ? 'tent' : null) : W.has('plaza') ? 'lot' : null;
    return W.has('plaza') ? 'lot' : null;
  };
  // 自己的帐篷可以搭在任何空地上（town.tp = 左上角 [x, y]，收起来时是 0）；盖了木屋以后固定在宅地上
  W.tentPos = () => (!W.has('home') && W.has('tent') && Array.isArray(W.town.tp) ? W.town.tp : null);
  W.placeHome = function () {
    const b = W.BUILD.find((q) => q.owner), p = W.PLOTS[W.PLAYER_PLOT], tp = W.tentPos(), [x, y] = tp || [p.x, p.y];
    b.x = x; b.y = y; b.door = [x + 1, y + 1];
  };
  // 居民在不在岛上：团子是看见炊烟来的；其他人是访客，小屋盖好的第二天早上搬进来（老存档里记的是 1）
  W.npcHere = (id) => (id === 'tuanzi' ? W.has('tz') : W.has('h_' + id) && (W.town['h_' + id] === 1 || !W.town['w_' + id] || W.town['w_' + id] === 1 || W.town['h_' + id] < W.time().day));
  const FEAT = [null, 'roads', 'bridge', 'plaza', 'ranch', 'trail', 'pier'];

  /* ---------- 小岛生成 ---------- */
  function genTown() {
    const MW = OW, MH = OH;
    { const b = W.BUILD.find((q) => q.owner), p = W.PLOTS[W.PLAYER_PLOT]; b.x = p.x; b.y = p.y; b.door = [p.x + 1, p.y + 1]; } // 底图永远按宅地算（帐篷挪到哪儿都不影响树的位置）
    const cx = 44, cy = 34, rx = 38, ry = 28;
    const rnd = W.rng(20261214);
    const g = new Uint8Array(MW * MH), base = new Array(MW * MH).fill(null);
    const block = new Uint8Array(MW * MH), resv = new Uint8Array(MW * MH);
    const feat = new Uint8Array(MW * MH), was = new Uint8Array(MW * MH), fp = []; // 每格属于哪个建设项目、建之前是什么地面
    const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
    const riverX = (y) => 25 + 2.5 * Math.sin(y * 0.2) + 1.5 * Math.sin(y * 0.07 + 1);
    const idx = (x, y) => y * MW + x;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, a = Math.atan2(ny, nx);
      const d = Math.hypot(nx, ny) + 0.03 * Math.sin(a * 3 + ph[0]) + 0.025 * Math.sin(a * 5 + ph[1]) + 0.015 * Math.sin(a * 9 + ph[2]);
      let t = d < 0.8 ? G.GRASS : d < 0.93 ? G.SAND : G.SEA;
      if (t !== G.SEA && Math.abs(x + 0.5 - riverX(y)) < 1.6) t = G.RIVER;
      if (t === G.GRASS) {
        if (((x + 0.5 - 64) / 4.6) ** 2 + ((y + 0.5 - 27) / 3.2) ** 2 < 1) t = G.POND;
        if (((x + 0.5 - 18) / 2.6) ** 2 + ((y + 0.5 - 38) / 2.2) ** 2 < 1) t = G.POND;
      }
      g[idx(x, y)] = t;
    }
    const path = (x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = idx(x, y);
        if (g[i] === G.GRASS) { was[i] = g[i]; g[i] = G.PATH; feat[i] = 1; } else if (g[i] === G.RIVER) { was[i] = g[i]; g[i] = G.BRIDGE; feat[i] = 2; }
        resv[i] = 1;
      }
    };
    path(46, 20, 47, 52); path(17, 33, 66, 34); path(19, 46, 47, 47);
    path(33, 20, 58, 20); path(33, 43, 58, 43); path(33, 52, 58, 52);
    path(42, 28, 42, 29); path(50, 28, 50, 29);
    for (let y = 29; y <= 38; y++) for (let x = 40; x <= 53; x++) resv[idx(x, y)] = 1;
    for (let y = 30; y <= 37; y++) for (let x = 41; x <= 52; x++) { const i = idx(x, y); if (!feat[i]) was[i] = g[i]; feat[i] = 3; g[i] = G.PLAZA; }
    for (const b of W.BUILD) {
      for (let y = b.y - 1; y <= b.y + b.h + 1; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) {
        const i = idx(x, y); resv[i] = 1;
        if (W.isWater(g[i]) || g[i] === G.SAND) g[i] = G.GRASS;
      }
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) block[idx(x, y)] = 1;
    }
    // 广场设施
    const pub = (x, y, v, f) => { base[idx(x, y)] = { k: 'pub', v }; if (f) fp.push([x, y, f]); };
    pub(44, 30, 'board'); pub(49, 30, 'wbench'); pub(43, 36, 'fount', 3); pub(51, 36, 'bench', 3);
    pub(41, 30, 'lamp', 3); pub(52, 30, 'lamp', 3); pub(41, 37, 'lamp', 3); pub(52, 37, 'lamp', 3);
    pub(45, 21, 'lamp', 1); pub(45, 44, 'lamp', 1); pub(48, 53, 'lamp', 1); pub(28, 32, 'lamp', 1); pub(60, 32, 'lamp', 1);
    const near = (x, y) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (base[idx(x + dx, y + dy)]) return true;
      return false;
    };
    const pick = (arr) => { let r = rnd(), s = 0; for (const [v, w] of arr) { s += w; if (r < s) return v; } return arr[0][0]; };
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y);
      if (resv[i] || base[i]) continue;
      if (g[i] === G.GRASS) {
        const west = x < riverX(y) - 2;
        if (rnd() < (west ? 0.17 : 0.085) && !near(x, y)) {
          let v;
          if (west) v = pick([['oak', 0.6], ['pine', 0.4]]);
          else if (y < 26) v = pick([['pine', 0.35], ['oak', 0.3], ['apple', 0.2], ['cherry', 0.15]]);
          else if (x > 58) v = pick([['orange', 0.35], ['pear', 0.2], ['oak', 0.45]]);
          else if (y > 44) v = pick([['peach', 0.3], ['apple', 0.15], ['oak', 0.55]]);
          else v = pick([['oak', 0.45], ['apple', 0.2], ['pear', 0.15], ['cherry', 0.2]]);
          base[i] = { k: 'tree', v };
        }
      } else if (g[i] === G.SAND) {
        if (rnd() < 0.035 && !near(x, y)) base[i] = { k: 'tree', v: 'coconut' };
      }
    }
    const randTile = (want) => {
      for (let n = 0; n < 400; n++) {
        const x = 3 + Math.floor(rnd() * (MW - 6)), y = 3 + Math.floor(rnd() * (MH - 6)), i = idx(x, y);
        if (g[i] === want && !resv[i] && !base[i]) return [x, y];
      }
      return null;
    };
    for (let n = 0; n < 9; n++) { const p = randTile(G.GRASS); if (p && !near(p[0], p[1])) base[idx(p[0], p[1])] = { k: 'rock' }; else n -= p ? 1 : 0; }
    for (let n = 0; n < 18; n++) {
      const p = randTile(G.GRASS); if (!p) continue;
      const v = D.FLOWERS[Math.floor(rnd() * D.FLOWERS.length)], cnt = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < cnt; k++) {
        const x = p[0] + Math.floor(rnd() * 3) - 1, y = p[1] + Math.floor(rnd() * 3) - 1, i = idx(x, y);
        if (g[i] === G.GRASS && !resv[i] && !base[i]) base[i] = { k: 'fl', v };
      }
    }
    for (let n = 0; n < 34; n++) { const p = randTile(G.GRASS); if (p) base[idx(p[0], p[1])] = { k: 'weed' }; }

    return { g, base, block, resv, rnd, feat, was, fp };
  }

  /* ---------- 牧场 / 野外的固定布局 ---------- */
  W.RANCH = { x0: 95, y0: 22, x1: 108, y1: 29, gate: [102, 30], out: [102, 31], trough: [96, 22], barn: [106, 22], kennel: [107, 28], sign: [103, 31] };
  W.DEN = [58, 84]; W.CAVE = [100, 84];
  W.gateOpen = true;
  W.region = (x, y) => (y >= 61 ? 'forest' : x >= 80 ? 'meadow' : 'town');
  W.REGION_NAME = { town: '莓果镇', meadow: '东边牧场草原', forest: '南边野森林' };
  W.TOWN_LV = ['开荒营地', '莓果小村', '莓果镇'];
  W.townLv = () => { let n = 0; for (const p of D.PROJECTS) if (W.has(p.id)) n++; return !W.has('plaza') ? 0 : n < 9 ? 1 : 2; };
  W.regionName = (r) => (r === 'town' ? W.TOWN_LV[W.townLv()] : r === 'meadow' && !W.has('ranch') ? '东边草原' : W.REGION_NAME[r]);
  W.inPen = (x, y) => x >= W.RANCH.x0 && x <= W.RANCH.x1 + 1 && y >= W.RANCH.y0 && y <= W.RANCH.y1 + 1;

  W.genIsland = function () {
    const T0 = genTown(), rnd = T0.rnd, r2 = W.rng(77120514);
    const idx = (x, y) => y * MW + x;
    const g = new Uint8Array(MW * MH), base = new Array(MW * MH).fill(null);
    const block = new Uint8Array(MW * MH), resv = new Uint8Array(MW * MH), oldLand = new Uint8Array(MW * MH);
    const feat = new Uint8Array(MW * MH), was = new Uint8Array(MW * MH), fp = T0.fp.slice();
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
      const i = idx(x, y), j = y * OW + x;
      g[i] = T0.g[j]; base[i] = T0.base[j]; block[i] = T0.block[j]; resv[i] = T0.resv[j]; oldLand[i] = T0.g[j] !== G.SEA ? 1 : 0;
      feat[i] = T0.feat[j]; was[i] = T0.was[j];
    }
    // 新陆地：东边草原、南边森林，再加两块把它们和小镇连起来
    const BL = [[104, 36, 30, 23], [72, 80, 50, 19], [46, 60, 14, 10], [98, 60, 16, 12]];
    const ph = BL.map(() => [r2() * 6.28, r2() * 6.28]);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      let d = 9;
      BL.forEach((b, k) => { const nx = (x + 0.5 - b[0]) / b[2], ny = (y + 0.5 - b[1]) / b[3], a = Math.atan2(ny, nx); d = Math.min(d, Math.hypot(nx, ny) + 0.03 * Math.sin(a * 3 + ph[k][0]) + 0.02 * Math.sin(a * 7 + ph[k][1])); });
      const i = idx(x, y);
      if (d < 0.8) { if (g[i] === G.SEA || g[i] === G.SAND) { g[i] = G.GRASS; if (base[i] && base[i].v === 'coconut') base[i] = null; } }
      else if (d < 0.93 && g[i] === G.SEA) g[i] = G.SAND;
      if (g[i] === G.GRASS && !oldLand[i]) {
        if (((x + 0.5 - 121) / 5.2) ** 2 + ((y + 0.5 - 42) / 3.4) ** 2 < 1) g[i] = G.POND;
        if (((x + 0.5 - 80) / 7.5) ** 2 + ((y + 0.5 - 90) / 3.6) ** 2 < 1) g[i] = G.POND;
      }
    }
    const path = (x0, y0, x1, y1, f) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = idx(x, y);
        if (g[i] === G.GRASS || g[i] === G.SAND) { was[i] = g[i]; g[i] = G.PATH; feat[i] = f; } else if (g[i] === G.RIVER) { was[i] = g[i]; g[i] = G.BRIDGE; feat[i] = 2; }
        resv[i] = 1; if (base[i] && base[i].k !== 'pub') base[i] = null;
      }
    };
    const clear = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); resv[i] = 1; base[i] = null; if (g[i] !== G.PATH) g[i] = G.GRASS; } };
    { const P = W.PIER; for (let y = P.y0; y <= P.y1; y++) for (let x = P.x0; x <= P.x1; x++) { const i = idx(x, y); if (g[i] === G.SEA) { was[i] = g[i]; g[i] = G.BRIDGE; feat[i] = 6; } } } // 小码头
    path(67, 33, 112, 34, 4); path(96, 35, 97, 71, 5); path(46, 53, 47, 71, 5); path(42, 70, 100, 71, 5); path(100, 72, 100, 82, 5); path(58, 72, 58, 82, 5);
    const pub = (x, y, v, f) => { base[idx(x, y)] = { k: 'pub', v }; if (f) fp.push([x, y, f]); };
    // 牧场：一圈栅栏、门、食槽、畜棚、狗屋、告示牌
    const R = W.RANCH;
    clear(R.x0 - 2, R.y0 - 2, R.x1 + 2, R.y1 + 2); path(R.out[0], R.out[1], R.out[0], R.out[1] + 1, 4);
    for (let x = R.x0 - 1; x <= R.x1 + 1; x++) { pub(x, R.y0 - 1, 'fenceh', 4); pub(x, R.y1 + 1, 'fenceh', 4); }
    for (let y = R.y0; y <= R.y1; y++) { pub(R.x0 - 1, y, 'fencev', 4); pub(R.x1 + 1, y, 'fencev', 4); }
    pub(R.gate[0], R.gate[1], 'gate', 4); pub(R.trough[0], R.trough[1], 'trough', 4); pub(R.barn[0], R.barn[1], 'barn', 4); pub(R.kennel[0], R.kennel[1], 'kennel', 4); pub(R.sign[0], R.sign[1], 'rsign', 4);
    pub(R.barn[0] - 1, R.barn[1], 'barn_', 4); pub(R.barn[0] + 1, R.barn[1], 'barn_', 4); // 宽建筑两侧的占位（不画，只挡路、可互动）
    pub(99, 32, 'lamp', 4); pub(105, 32, 'lamp', 4); pub(80, 32, 'lamp', 4); pub(95, 50, 'lamp', 5); pub(45, 62, 'lamp', 5);
    // 森林深处：狐狸洞和狼穴
    clear(W.DEN[0] - 1, W.DEN[1] - 1, W.DEN[0] + 1, W.DEN[1] + 1); pub(W.DEN[0], W.DEN[1], 'den');
    clear(W.CAVE[0] - 2, W.CAVE[1] - 1, W.CAVE[0] + 2, W.CAVE[1] + 1); pub(W.CAVE[0], W.CAVE[1], 'cave');
    pub(W.CAVE[0] - 1, W.CAVE[1], 'cave_'); pub(W.CAVE[0] + 1, W.CAVE[1], 'cave_');
    // 新陆地上的树、石头、花草
    const near = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (base[idx(x + dx, y + dy)]) return true; return false; };
    const pick = (arr) => { let r = r2(), s = 0; for (const [v, w] of arr) { s += w; if (r < s) return v; } return arr[0][0]; };
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); if (oldLand[i] || resv[i] || base[i]) continue;
      const reg = W.region(x, y);
      if (g[i] === G.GRASS) {
        if (r2() < (reg === 'forest' ? 0.3 : 0.035) && !near(x, y)) base[i] = { k: 'tree', v: reg === 'forest' ? pick([['pine', 0.5], ['oak', 0.36], ['peach', 0.07], ['apple', 0.07]]) : pick([['oak', 0.5], ['pear', 0.2], ['orange', 0.2], ['cherry', 0.1]]) };
      } else if (g[i] === G.SAND && r2() < 0.035 && !near(x, y)) base[i] = { k: 'tree', v: 'coconut' };
    }
    const randTile = (reg) => {
      for (let n = 0; n < 300; n++) {
        const x = 3 + Math.floor(r2() * (MW - 6)), y = 3 + Math.floor(r2() * (MH - 6)), i = idx(x, y);
        if (g[i] === G.GRASS && !oldLand[i] && !resv[i] && !base[i] && W.region(x, y) === reg) return [x, y];
      }
      return null;
    };
    for (const [reg, rocks, flowers, weeds] of [['forest', 16, 7, 14], ['meadow', 5, 30, 40]]) {
      for (let n = 0; n < rocks; n++) { const p = randTile(reg); if (p && !near(p[0], p[1])) base[idx(p[0], p[1])] = { k: 'rock' }; }
      for (let n = 0; n < flowers; n++) {
        const p = randTile(reg); if (!p) continue;
        const v = D.FLOWERS[Math.floor(r2() * D.FLOWERS.length)], cnt = 2 + Math.floor(r2() * 4);
        for (let k = 0; k < cnt; k++) { const x = p[0] + Math.floor(r2() * 3) - 1, y = p[1] + Math.floor(r2() * 3) - 1, i = idx(x, y); if (g[i] === G.GRASS && !resv[i] && !base[i]) base[i] = { k: 'fl', v }; }
      }
      for (let n = 0; n < weeds; n++) { const p = randTile(reg); if (p) base[idx(p[0], p[1])] = { k: 'weed' }; }
    }

    // —— 到这里为止是“全部建好”的样子（树和石头的位置因此永远不变）。下面把还没建的项目退回荒地。——
    const plan = new Uint8Array(MW * MH); // 以后要盖东西的格子：现在不能翻土、种树、摆家具
    for (let i = 0; i < MW * MH; i++) if (feat[i] && !W.has(FEAT[feat[i]])) {
      g[i] = was[i]; plan[i] = 1;
      if ((feat[i] === 1 || feat[i] === 3) && !base[i] && g[i] === G.GRASS && W.hash(i, 7, 77) < 0.07) base[i] = { k: 'weed' }; // 没人走的地方长了草
    }
    for (const [x, y, f] of fp) if (!W.has(FEAT[f])) { base[idx(x, y)] = null; plan[idx(x, y)] = 1; }
    // 自己的宅地：没盖木屋之前一直留着（帐篷可以搭在别处）；帐篷在哪儿，哪儿就挡路
    W.placeHome();
    if (!W.has('home')) { const P = W.PLOTS[W.PLAYER_PLOT]; for (let y = P.y; y <= P.y + 2; y++) for (let x = P.x; x < P.x + 3; x++) { if (y < P.y + 2) block[idx(x, y)] = 0; plan[idx(x, y)] = 1; } }
    { const tp = W.tentPos(); if (tp) for (let y = tp[1]; y < tp[1] + 2; y++) for (let x = tp[0]; x < tp[0] + 3; x++) { const i = idx(x, y); block[i] = 1; plan[i] = 0; base[i] = null; } }
    for (const b of W.BUILD) {
      if (W.bState(b) || b.owner) continue;
      for (let y = b.y; y <= b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { if (y < b.y + b.h) block[idx(x, y)] = 0; plan[idx(x, y)] = 1; }
    }
    // 营地设施（营火、工作台、公告板）都是玩家自己摆的，存在覆盖层里，不在底图上
    base[idx(44, 30)] = null; base[idx(49, 30)] = null;
    if (W.has('stall') && !W.has('shop')) { pub(42, 27, 'stall'); pub(41, 27, 'stall_'); pub(43, 27, 'stall_'); }
    // 工地告示牌：故事走到那一步才立起来
    if (!W.has('museum') && W.museumOpen()) base[idx(50, 27)] = { k: 'pub', v: 'site', p: 'museum' };
    if (!W.has('ranch') && W.has('roads')) base[idx(R.sign[0], R.sign[1])] = { k: 'pub', v: 'site', p: 'ranch' };
    if (!W.has('bridge') && W.has('board')) base[idx(29, 32)] = { k: 'pub', v: 'site', p: 'bridge' };
    pub(W.BOAT[0], W.BOAT[1], 'rowboat'); pub(W.BOAT[0] + 1, W.BOAT[1], 'rowboat_'); // 上岛时划来的小船，一直搁在沙滩上

    const room = { id: 'i', W: MW, H: MH, S: MW, ground: g, base, block, resv, plan, ovr: new Map(), gov: new Map(), interior: false };
    // 可达区域（用于居民行走点与每日刷新）
    const reach = new Uint8Array(MW * MH), q = [idx(47, 35)];
    reach[q[0]] = 1;
    const walk0 = (i) => !W.isWater(g[i]) && !block[i] && !(base[i] && base[i].k !== 'fl' && base[i].k !== 'weed');
    while (q.length) {
      const i = q.pop(), x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue;
        const j = idx(X, Y); if (!reach[j] && walk0(j)) { reach[j] = 1; q.push(j); }
      }
    }
    room.reach = reach; room.walk0 = walk0;
    room.sandT = []; room.grassT = []; room.treeSide = [];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
      const i = idx(x, y); if (!reach[i] || base[i] || resv[i]) continue;
      if (g[i] === G.SAND) room.sandT.push(i);
      else if (g[i] === G.GRASS) {
        room.grassT.push(i);
        for (const d of [1, -1, MW, -MW]) if (base[i + d] && base[i + d].k === 'tree') { room.treeSide.push(i); break; }
      }
    }
    // 刚上岸那天：沙滩到营地一路上散落着树枝和小石子（营火生起来以后，剩下的就交给每天的刷新）
    if (!W.has('fire')) {
      const fr = W.rng(4242);
      let tw = 0, pb = 0;
      for (let n = 0; n < 900 && (tw < 12 || pb < 9); n++) {
        const x = 34 + Math.floor(fr() * 26), y = 8 + Math.floor(fr() * 27), i = idx(x, y);
        if (base[i] || resv[i] || plan[i] || block[i] || !reach[i] || (g[i] !== G.GRASS && g[i] !== G.SAND)) continue;
        if (Math.abs(x - W.LAND.x) < 1.5 && Math.abs(y - W.LAND.y) < 1.5) continue;
        const byTree = [1, -1, MW, -MW].some((d) => base[i + d] && base[i + d].k === 'tree');
        if (tw < 12 && (byTree || tw < 4)) { base[i] = { k: 'twig' }; tw++; } else if (pb < 9) { base[i] = { k: 'pebble' }; pb++; }
      }
    }
    // 居民行走点
    W.NPC_SPOTS = {};
    D.NPCS.forEach((n) => {
      const b = W.BUILD.find((b) => b.npc === n.id), ex = b.door[0], ey = b.door[1] + 1, spots = [[ex, ey]];
      const cand = [];
      for (let y = ey - 8; y <= ey + 8; y++) for (let x = ex - 9; x <= ex + 9; x++) {
        if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) continue;
        const i = idx(x, y);
        if (reach[i] && !base[i] && (g[i] === G.GRASS || g[i] === G.PATH || g[i] === G.PLAZA) && !(resv[i] && g[i] === G.GRASS)) cand.push([x, y]);
      }
      for (let k = 0; k < 5 && cand.length; k++) spots.push(cand.splice(Math.floor(rnd() * cand.length), 1)[0]);
      spots.push([43 + Math.floor(rnd() * 8), 32 + Math.floor(rnd() * 4)]);
      W.NPC_SPOTS[n.id] = spots;
    });
    return room;
  };

  /* ---------- 每日刷新层（贝壳 / 发光地面 / 杂草 / 蘑菇） ---------- */
  let dailyDay = -1, dailyMap = null;
  W.daily = function (room, day) {
    const dk = day * 2 + (W.has('fire') ? 1 : 0); // 营火生起来的那一刻，当天就开始冒老树桩
    if (dk === dailyDay) return dailyMap;
    const rnd = W.rng(day * 9973 + 17), m = new Map();
    const put = (list, n, mk) => { for (let k = 0; k < n && list.length; k++) { const i = list[Math.floor(rnd() * list.length)]; if (!m.has(i)) m.set(i, mk()); } };
    put(room.sandT, 16, () => { const r = rnd(); return { k: 'shell', v: r < 0.4 ? 'sh_scallop' : r < 0.7 ? 'sh_conch' : r < 0.87 ? 'sh_star' : r < 0.97 ? 'sh_coral' : 'sh_pearl' }; });
    put(room.grassT, 7, () => ({ k: 'dig' }));
    put(room.grassT, 8, () => ({ k: 'weed' }));
    if (Math.floor(day / 7) % 4 === 2) put(room.treeSide, 12, () => ({ k: 'mush' }));
    put(room.treeSide, 26, () => ({ k: 'twig' })); // 树下的枯枝、地上的小石子：每天都会有新的
    put(room.grassT, 12, () => ({ k: 'pebble' })); put(room.sandT, 6, () => ({ k: 'pebble' }));
    // 开荒：营火生起来以后，每天岛上会冒出几个长满青苔的老树桩和碎石堆，清掉它们出树根和碎石（离营地、广场远一点，不挡路）
    if (W.has('fire')) {
      const S_ = room.S, far = (i) => { const x = i % S_, y = (i / S_) | 0; return Math.hypot(x - W.LAND.x, y - W.LAND.y) > 7 && Math.hypot(x - 47, y - 33) > 9; };
      put(room.treeSide.filter(far), 6, () => ({ k: 'cut', v: rnd() < 0.5 ? 'oak' : 'pine', old: 1 }));
      put(room.grassT.filter(far), 5, () => ({ k: 'rub' }));
    }
    dailyDay = dk; dailyMap = m;
    return m;
  };

  /* ---------- 地块查询 ---------- */
  W.gAt = function (room, x, y) {
    if (x < 0 || y < 0 || x >= room.W || y >= room.H) return room.interior ? G.VOID : G.SEA;
    const i = y * room.S + x, o = room.gov.get(i);
    return o != null ? o : room.ground[i];
  };
  W.REGROW = 3 * 1440;
  W.objAt = function (room, x, y, t) {
    if (x < 0 || y < 0 || x >= room.W || y >= room.H) return null;
    const i = y * room.S + x, o = room.ovr.get(i);
    if (o) {
      if (o.k === 'gone') { if (o.d === t.day) return null; }
      else if (o.k === 'cut') { if (t.gm - o.t < W.REGROW) return o; }
      else if (o.k === 'e') return null;
      else return o;
    }
    if (room.interior) return null;
    return room.base[i] || W.daily(room, t.day).get(i) || null;
  };
  W.treeStage = function (o, gm) {
    if (o.k === 'cut') { if (o.old) return -2; const a = (gm - o.t) / 1440; return a < 1 ? -1 : a < 2 ? 1 : 2; }
    if (o.p == null) return 3;
    const a = (gm - o.p) / 1440;
    return a < 1 ? 0 : a < 2 ? 1 : a < 3 ? 2 : 3;
  };
  W.hasFruit = function (o, gm) {
    if (o.k !== 'tree' || !D.TREES[o.v].fruit || W.treeStage(o, gm) < 3) return false;
    if (o.s != null) return gm - o.s >= 2 * 1440;
    return o.p == null || gm >= o.p + 4 * 1440;
  };
  W.cropStage = function (o, gm) {
    const need = D.CROPS[o.v].days * 1440 * (1 - 0.2 * Math.min(o.b || 0, 3));
    return Math.max(0, Math.min(3, Math.floor(((gm - o.p) / need) * 3)));
  };
  W.objSolid = function (o, gm) {
    switch (o.k) {
      case 'tree': return W.treeStage(o, gm) > 0;
      case 'cut': case 'rock': return true;
      case 'pub': return !(o.v === 'gate' && W.gateOpen);
      case 'f': return !!(D.ITEMS[o.v] && D.ITEMS[o.v].solid);
      default: return false;
    }
  };
  W.solidAt = function (room, x, y, t) {
    const g = W.gAt(room, x, y);
    if (W.isWater(g) || g === G.VOID) return true;
    if (room.block && room.block[y * room.S + x]) return true;
    const o = W.objAt(room, x, y, t);
    return !!(o && W.objSolid(o, t.gm));
  };
  W.doorAt = (x, y) => W.BUILD.find((b) => b.door[0] === x && b.door[1] === y && W.bState(b) && W.bState(b) !== 'lot') || null;

  /* ---------- 室内 ---------- */
  W.makeHouse = function (doc) {
    const lv = W.has('home') ? doc.lv || 1 : 0, d = D.HOUSE[lv], S = 16;
    const room = { id: 'h', W: d.w, H: d.h, S, tent: lv === 0, ground: new Uint8Array(S * 16).fill(G.FLOOR), base: null, ovr: new Map(), gov: new Map(), interior: true, wl: doc.wl || 'w0', fl: doc.fl || 'l0' };
    room.mat = { x: Math.floor(d.w / 2), y: d.h - 1 };
    for (const k in doc) if (k[0] === 'o' && doc[k]) room.ovr.set(+k.slice(1), doc[k]);
    return room;
  };

  /* ---------- 寻路（居民用，基于静态地形） ---------- */
  const pathCache = new Map();
  W.clearPaths = () => pathCache.clear();
  W.findPath = function (room, ax, ay, bx, by) {
    const key = ax + ',' + ay + ',' + bx + ',' + by;
    if (pathCache.has(key)) return pathCache.get(key);
    const S = room.S, start = ay * S + ax, goal = by * S + bx, prev = new Map([[start, -1]]);
    let q = [start], found = false;
    while (q.length && !found) {
      const nq = [];
      for (const i of q) {
        if (i === goal) { found = true; break; }
        const x = i % S, y = (i / S) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = (y + dy) * S + x + dx;
          if (!prev.has(j) && room.reach[j] && !room.base[j]) { prev.set(j, i); nq.push(j); }
        }
      }
      q = nq;
    }
    let res = null;
    if (found) { res = []; for (let i = goal; i !== -1; i = prev.get(i)) res.push([i % S, (i / S) | 0]); res.reverse(); }
    pathCache.set(key, res);
    return res;
  };
  // 动物 / 狐狸 / 狼用的寻路：按当前地形实时算（狐狸能钻栅栏，狼只能走门；门关着时也把门当作能到达的终点）
  W.pathMob = function (room, ax, ay, bx, by, t, squeeze) {
    const S = room.S, start = ay * S + ax, goal = by * S + bx, prev = new Map([[start, -1]]);
    const ok = (x, y) => {
      if (x < 1 || y < 1 || x >= room.W - 1 || y >= room.H - 1) return false;
      if (y * S + x === goal) return true;
      if (!W.solidAt(room, x, y, t)) return true;
      const o = room.base[y * S + x];
      return !!(o && o.k === 'pub' && (o.v === 'gate' || (squeeze && (o.v === 'fenceh' || o.v === 'fencev'))));
    };
    let q = [start], found = false;
    while (q.length && !found) {
      const nq = [];
      for (const i of q) {
        if (i === goal) { found = true; break; }
        const x = i % S, y = (i / S) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * S + x + dx; if (!prev.has(j) && ok(x + dx, y + dy)) { prev.set(j, i); nq.push(j); } }
      }
      q = nq;
    }
    if (!found) return null;
    const res = []; for (let i = goal; i !== -1; i = prev.get(i)) res.push([(i % S) + 0.5, ((i / S) | 0) + 0.6]);
    return res.reverse();
  };
  // 居民在任意时刻的位置：时间的确定性函数
  W.npcState = function (room, npc, ni, tf) {
    const hour = ((tf % 1440) + 1440) % 1440 / 60, aw = npc.awake;
    const awake = aw[1] > 24 ? hour >= aw[0] || hour < aw[1] - 24 : hour >= aw[0] && hour < aw[1];
    if (!awake) return null;
    const spots = W.NPC_SPOTS[npc.id], SL = 45, s = Math.floor(tf / SL);
    const si = (k) => Math.floor(W.hash(ni + 1, k, 9) * spots.length);
    const A = spots[si(s - 1)], B = spots[si(s)];
    const p = A === B ? null : W.findPath(room, A[0], A[1], B[0], B[1]);
    if (!p) return { x: B[0] + 0.5, y: B[1] + 0.6, dir: 0, moving: false };
    const dist = (tf - s * SL) * 2.4;
    if (dist >= p.length - 1) return { x: B[0] + 0.5, y: B[1] + 0.6, dir: 0, moving: false };
    const k = Math.floor(dist), f = dist - k, a = p[k], b = p[k + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return { x: a[0] + dx * f + 0.5, y: a[1] + dy * f + 0.6, dir: dx < 0 ? 1 : dx > 0 ? 2 : dy < 0 ? 3 : 0, moving: true };
  };
})();
