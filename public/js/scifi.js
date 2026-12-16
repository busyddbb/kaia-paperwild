/* 莓果岛：天外来客 —— 科幻与日常撞在一起
   开局不久，一颗火球砸进岛上：坑里是外星小家伙「奥比」的飞船舱。
   它送你一只「万能手套」：
     引力：把树、石头、家具举起来扔出去（砸到哪儿算哪儿，落地还能重新扎根）
     放大：树、石头、庄稼变成两倍大，收获也翻倍
     地形：把地挖成水塘，或者把水填成陆地
   零件散落在岛上，每找回一个，手套就多一种用法。
   存档：save.ufo = { x, y, met, got, have, parts:[[x,y],…] }，save.gmode = 当前手套模式。 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, S = BI.S, game = BI.game, Gd = W.G;
  const X = (BI.X = {});
  const U = () => BI.U, T = 16, PI = Math.PI;
  const rnd = Math.random;
  const PARTS = 5;
  const MODES = [
    { id: 'hand', n: '空手', icon: 'ui_hand' },
    { id: 'grav', n: '引力', icon: 'g_grav' },
    { id: 'big', n: '放大', icon: 'g_big' },
    { id: 'terra', n: '地形', icon: 'g_terra' },
  ];
  X.MODES = MODES;
  const ALIEN = '奥比';

  /* ================= 像素图 ================= */
  const P = G.P, IC = G.IC;
  // 图标
  IC.ui_glove = (p) => { p.r(4, 6, 8, 8, '#8a6ad8').r(4, 3, 2, 4, '#8a6ad8').r(7, 2, 2, 5, '#8a6ad8').r(10, 3, 2, 4, '#8a6ad8').r(12, 7, 2, 4, '#8a6ad8').r(4, 12, 8, 2, '#5a3ea8').r(5, 7, 6, 1, '#b09af0').el(8, 10, 1.8, 1.8, '#6af8e0').p(7, 9, '#e8fffa'); };
  IC.g_grav = (p) => { IC.ui_glove(p); p.r(1, 1, 3, 1, '#6af8e0').r(2, 0, 1, 3, '#6af8e0').r(12, 0, 3, 1, '#6af8e0').r(13, 0, 1, 2, '#6af8e0'); };
  IC.g_big = (p) => { p.el(7, 7, 5, 5, '#6af8e0').el(7, 7, 3.4, 3.4, '#d8fff8').ln(10, 10, 14, 14, '#5a3ea8').ln(11, 10, 14, 13, '#8a6ad8'); p.r(6, 5, 3, 1, '#5a3ea8').r(5, 6, 1, 3, '#5a3ea8').r(6, 9, 3, 1, '#5a3ea8').r(9, 6, 1, 3, '#5a3ea8'); };
  IC.g_terra = (p) => { p.r(1, 9, 14, 6, '#8a5a38').r(1, 9, 14, 2, '#6aa848').r(5, 10, 6, 4, '#4aa8e8').r(5, 10, 6, 1, '#a8e8ff'); p.ln(8, 1, 8, 7, '#6af8e0').r(6, 5, 1, 1, '#6af8e0').r(10, 5, 1, 1, '#6af8e0').r(7, 6, 3, 1, '#6af8e0'); };
  IC.ufo_part = (p) => { p.el(8, 8, 6, 6, '#a8b0c0').el(8, 8, 4.2, 4.2, '#d8e0ea').el(8, 8, 2.4, 2.4, '#6af8e0').p(7, 7, '#ffffff'); for (const [x, y] of [[8, 1], [8, 14], [1, 8], [14, 8], [3, 3], [13, 3], [3, 13], [13, 13]]) p.r(x - 1, y - 1, 2, 2, '#889098'); };
  IC.ui_alien = (p) => { p.el(8, 9, 6, 6, '#7ae0a0').el(8, 7, 5.5, 5, '#8af0b0').el(5.8, 8, 1.6, 2.2, '#1a2a2a').el(10.2, 8, 1.6, 2.2, '#1a2a2a').p(5, 7, '#ffffff').p(9, 7, '#ffffff').ln(8, 2, 8, 0, '#5ab080').r(7, 0, 2, 1, '#ffe070'); };

  const M = G.misc;
  // 外星小家伙奥比：22×28，逐部件光影（和岛民同一套画法）。站着 / 走路 / 修东西 / 欢呼
  function obiSpr(st, f) {
    const b = new G.Buf(22, 28), MINT = 0x8af0b0, DK = 0x3a8a68, SUIT = 0xc8d0dc, TEAL = 0x6af8e0;
    const walk = st === 'walk', ph = (f / 4) * Math.PI * 2, by = st === 'idle' ? f : walk ? (f % 2 ? 0 : 1) : st === 'cheer' ? -f : 0;
    const lf = walk ? -Math.round(Math.max(0, Math.sin(ph)) * 2) : 0, rf = walk ? -Math.round(Math.max(0, -Math.sin(ph)) * 2) : st === 'cheer' && f ? -1 : 0;
    const sw = st === 'cheer' ? (f ? 3 : 2) : walk ? Math.round(Math.sin(ph)) : f ? 1 : 0;
    // 触角（先画，头盖住根部）
    for (const s2 of [-1, 1]) { const tx = 11 + s2 * (6 + (s2 < 0 ? sw : sw * 0.5)), ty = 2 + by + (st === 'fix' ? 1 : 0); b.cap(11 + s2 * 2.5, 7 + by, tx, ty, 0.7, DK); b.ell(tx, ty, 1.7, 1.7, 0xffe070); }
    // 腿和靴子
    for (const [x, fy] of [[8.6, lf], [13.4, rf]]) { b.cap(x, 22 + by, x, 24.5 + fy, 1.3, MINT); b.ell(x, 25.6 + fy, 2, 1.3, SUIT); }
    // 身体：银色小太空服 + 胸口的灯
    const bd = b.ell(11, 20 + by, 4.8, 4.3, SUIT);
    for (let x = 6; x <= 16; x++) b.on(x, 22 + by, 0x6a7080, bd);
    b.px(11, 19 + by, TEAL); b.px(10, 19 + by, 0xc8fff4); b.px(11, 18 + by, 0xc8fff4);
    // 手臂
    const arm = (s2, ex, ey) => { b.cap(11 + s2 * 3.6, 18.5 + by, ex, ey, 1.2, SUIT); b.ell(ex, ey, 1.4, 1.4, MINT, { grp: b.k }); };
    if (st === 'cheer') { arm(-1, 4, 13 + by - f); arm(1, 18, 13 + by - f); }
    else if (st === 'fix') { arm(-1, 6, 22 + by); const hy = f ? 15 : 19; arm(1, 18, hy + by); b.cap(18, hy - 1 + by, 20, hy - 6 + by, 0.8, 0x9aa4b4); b.ell(20.2, hy - 6.4 + by, 1.4, 1.2, 0x9aa4b4, { grp: b.k }); b.px(20, hy - 7 + by, 0xe0e8f0); }
    else arm(-1, 6 - (walk ? sw * 0.6 : 0), 22.5 + by + (walk ? sw * 0.5 : 0)), arm(1, 16 - (walk ? sw * 0.6 : 0), 22.5 + by - (walk ? sw * 0.5 : 0));
    // 头：大圆脑袋、黑亮的大眼睛
    const hd = b.ell(11, 11 + by, 8.2, 6.9, MINT, { soft: 1 });
    const blink = st === 'idle' && f === 1 && false;
    for (const s2 of [-1, 1]) {
      const ex = 11 + s2 * 3.4, ey = 12 + by;
      if (st === 'cheer') { for (let k = -2; k <= 1; k++) b.px(Math.round(ex + k), ey + (k === -2 || k === 1 ? 1 : 0), 0x1a2a2a); continue; }
      if (st === 'fix') { b.ell(ex, ey + 0.8, 2.3, 1.6, 0x1a2a2a, { flat: 1, line: 0, grp: hd }); b.px(Math.round(ex - 1.5), ey, 0xffffff); continue; }
      b.ell(ex, ey, 2.4, 3, 0x1a2a2a, { flat: 1, line: 0, grp: hd });
      b.px(Math.round(ex - 1.6), ey - 2, 0xffffff); b.px(Math.round(ex - 0.6), ey - 2, 0xffffff); b.px(Math.round(ex - 1.6), ey - 1, 0xffffff); b.px(Math.round(ex + 0.4), ey + 1, 0x4a8a9a);
      void blink;
    }
    b.px(3, 14 + by, 0xff9ab0); b.px(4, 14 + by, 0xffb8c8); b.px(18, 14 + by, 0xff9ab0); b.px(17, 14 + by, 0xffb8c8);
    if (st === 'cheer') { b.px(10, 15 + by, 0x2a3a3a); b.px(11, 15 + by, 0x2a3a3a); b.px(10, 16 + by, 0xff7a9a); b.px(11, 16 + by, 0x2a3a3a); }
    else { b.px(10, 15 + by, 0x3a7a58); b.px(11, 15 + by, 0x3a7a58); }
    for (let x = 7; x <= 10; x++) b.on(x, 6 + by + (x === 7 ? 1 : 0), 0xc8ffe0, hd);
    return b.done();
  }
  M.obi = { idle: [obiSpr('idle', 0), obiSpr('idle', 1)], walk: [0, 1, 2, 3].map((f) => obiSpr('walk', f)), fix: [obiSpr('fix', 0), obiSpr('fix', 1)], cheer: [obiSpr('cheer', 0), obiSpr('cheer', 1)] };
  M.alien = M.obi.idle;
  // 飞船舱：关着（刚掉下来）/ 打开 / 修好（亮灯）
  function pod(kind) {
    const p = new P(34, 30);
    p.r(5, 24, 3, 5, '#6a7080').r(26, 24, 3, 5, '#6a7080').r(15, 25, 4, 4, '#6a7080');
    p.el(17, 17, 15, 9, '#9aa4b4').el(17, 15, 14, 7.5, '#c8d0dc').el(13, 12, 6, 3, '#e8eef4');
    p.r(3, 18, 28, 2, '#6a7080').r(3, 18, 28, 1, '#8a94a4');
    for (let i = 0; i < 6; i++) p.r(5 + i * 5, 21, 2, 1, kind === 2 ? ['#ff6a8a', '#ffe070', '#6af8e0'][i % 3] : '#4a5060');
    if (kind === 1) { p.el(17, 9, 9, 4, '#1a2a3a').el(23, 3, 8, 3.2, '#a8f0ff').el(23, 3, 6, 2, '#d8fbff'); }
    else { p.el(17, 9, 8, 5.5, '#2a7a8a').el(17, 9, 6.4, 4.4, '#6af8e0').el(15, 7, 2.6, 1.8, '#d8fffa'); if (kind === 0) p.el(19, 10, 2.4, 2.4, '#3a8a60').p(18, 10, '#0a1a1a').p(20, 10, '#0a1a1a'); }
    if (kind !== 2) { p.r(7, 14, 1, 4, '#4a5060').r(8, 13, 2, 1, '#4a5060').r(26, 15, 3, 1, '#4a5060').r(28, 16, 1, 2, '#4a5060'); } // 裂痕
    return p.outline().c;
  }
  M.pod = pod(0); M.podo = pod(1); M.pod2 = pod(2);
  // 弹坑（贴在地上，不描边）
  {
    const p = new P(56, 26);
    p.el(28, 13, 27, 12, 'rgba(70,52,40,0.55)').el(28, 13, 22, 9, '#5a4636').el(28, 13.5, 17, 6.6, '#3a2e28').el(28, 14, 11, 4, '#2a201c');
    for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2, r = 22 + (i % 3); p.r(Math.round(28 + Math.cos(a) * r), Math.round(13 + Math.sin(a) * r * 0.45), 2, 1, i % 2 ? '#7a6450' : '#4a3a2e'); }
    M.crater = p.c;
    const e = new P(56, 26); for (let i = 0; i < 9; i++) e.r(14 + ((i * 13) % 28), 10 + ((i * 7) % 7), 1, 1, i % 3 ? '#ff8a3a' : '#ffd060');
    M.embers = e.c;
  }
  // 火球
  { const p = new P(20, 20); p.el(10, 10, 9, 9, '#ff6a2a').el(10, 10, 6.5, 6.5, '#ffb040').el(10, 10, 4, 4, '#fff0a0').el(9, 9, 2, 2, '#ffffff'); M.meteor = p.c; }
  // 零件
  M.part = (() => { const p = new P(16, 16); IC.ufo_part(p); return p.outline().c; })();
  // 光柱
  { const c = G.mk(12, 120), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, 'rgba(110,248,224,0)'); gr.addColorStop(0.7, 'rgba(110,248,224,0.35)'); gr.addColorStop(1, 'rgba(160,255,240,0.75)'); g.fillStyle = gr; g.fillRect(2, 0, 8, 120); g.fillStyle = 'rgba(230,255,250,0.5)'; g.fillRect(5, 0, 2, 120); M.beam = c; }
  // 对话头像
  const portrait = () => { const c = G.mk(48, 48), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#20304a'; g.fillRect(0, 0, 48, 48); g.drawImage(M.alien[0], 0, 0, 44, 48, 2, 2, 44, 48); return c.toDataURL(); };

  /* ================= 小工具 ================= */
  const ufo = () => S.save && S.save.ufo;
  const isOut = () => S.room && !S.room.interior;
  const unlocked = () => { const u = ufo(); if (!u || !u.met) return 1; const lv = Math.max(u.got, u.cores || 0); return lv >= 2 ? 4 : lv >= 1 ? 3 : 2; };
  const mode = () => { const n = unlocked(); const m = (S.save && S.save.gmode) || 0; return m < n ? m : 0; };
  X.mode = mode;
  X.hasGlove = () => !!(ufo() && ufo().met);
  const A_ = (k, label, icon, run, x) => Object.assign({ k, label, icon, run }, x || {});
  const item = (id) => D.ITEMS[id] || { n: id };
  const objName = (o) => (o.k === 'tree' ? D.TREES[o.v].n : o.k === 'rock' ? '石头' : o.k === 'f' ? item(o.v).n : o.k === 'pub' ? item(game.MOVABLE[o.v]).n : '');
  const ground = (x, y) => W.gAt(S.room, x, y);
  // 落地 / 掉东西时的叫声
  const SHOUT = {
    tree: ['刚才那棵树是飞过去的吗？！', '树……会飞了？', '我得坐下来缓缓。'],
    rock: ['石头从天上掉下来了！', '谁在扔石头啊！', '地面在发抖……'],
    big: ['这东西怎么突然这么大？', '我是不是变小了？'],
    terra: ['水……是从地里冒出来的？', '这里刚才还是一片地！'],
    crash: ['什么东西掉下来了？！', '天上着火了！', '快看那边！'],
    misc: ['……我什么都没看见。', '这岛上的物理规则去哪儿了？', '再来一次！'],
  };
  function shout(kind, x, y, r) {
    let n = 0;
    for (const p of S.npcs.concat(S.guests)) {
      if (!p.st || Math.hypot(p.st.x - x, p.st.y - y) > (r || 9) || n >= 2) continue;
      const pool = rnd() < 0.3 ? SHOUT.misc : SHOUT[kind] || SHOUT.misc, line = pool[Math.floor(rnd() * pool.length)];
      S.floats.push({ text: line, col: '#bff8ff', x: p.st.x, y: p.st.y - 2.1, t: -n * 0.35 });
      p.hopT = 0.34; n++;
    }
  }
  function boom(x, y, big) {
    const k = big || 1;
    A.play('boom'); BI.R.shake(5 + 4 * k); S.freeze = 0.06;
    game.fx('dust', x, y, 10 + 6 * k, '#c8b89a'); game.fx('chip', x, y - 0.2, 6 + 3 * k, '#a08060'); game.fx('spark', x, y - 0.4, 5, '#fff2c0');
    if (BI.M.blast) BI.M.blast(x, y, 1.4 + 0.4 * k);
  }

  /* ================= 坠落开场 ================= */
  let crashT = 0, crash = null, smokeT = 0;
  function findCrashSpot() {
    const room = S.room, m = S.me, mx = Math.floor(m.x), my = Math.floor(m.y);
    const ok = (x, y) => {
      if (x < 4 || y < 4 || x >= W.MW - 4 || y >= W.MH - 4) return false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const g = W.gAt(room, x + dx, y + dy);
        if (W.isWater(g) || g === Gd.VOID || g === Gd.BRIDGE || (room.block && room.block[(y + dy) * room.S + x + dx]) || (room.plan && room.plan[(y + dy) * room.S + x + dx])) return false;
        const o = W.objAt(room, x + dx, y + dy, S.t); if (o && (o.k === 'pub' || o.k === 'f' || o.k === 'crop' || o.k === 'tree' || o.k === 'cut')) return false;
      }
      if (W.doorAt(x, y) || W.doorAt(x, y + 1) || (game.reservedTile && game.reservedTile(x, y))) return false;
      return true;
    };
    // 先在近处找一个周围树多的地方（冲击波推倒一圈树才好看），看得见的位置优先
    { let best = null, bs = -1e9;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -7; dx <= 7; dx++) {
        const r = Math.max(Math.abs(dx), Math.abs(dy)); if (r < 4) continue;
        const x = mx + dx, y = my + dy; if (!ok(x, y)) continue;
        let n = 0; for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { const o = W.objAt(room, x + xx, y + yy, S.t), d = Math.hypot(xx, yy); if (o && o.k === 'tree' && d >= 1.5 && d <= 3.6) n++; }
        const s = n - Math.abs(dy + 2) * 0.35 - Math.abs(dx) * 0.15 + rnd() * 0.5;
        if (s > bs) { bs = s; best = [x, y]; }
      }
      if (best) return best; }
    for (let r = 4; r < 16; r++) {
      const c = [];
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && ok(mx + dx, my + dy)) c.push([mx + dx, my + dy]);
      // 优先选在主角上方 / 左右（屏幕里看得见）
      c.sort((a, b) => Math.abs(a[1] - my + 2) - Math.abs(b[1] - my + 2));
      if (c.length) return c[Math.floor(rnd() * Math.min(4, c.length))];
    }
    return null;
  }
  function startCrash() {
    const p = findCrashSpot(); if (!p) { crashT = 10; return; }
    crash = { x: p[0], y: p[1], t: 0 };
    A.play('meteor'); U().toast('天上……那是什么？');
  }
  function landCrash() {
    const { x, y } = crash, room = S.island;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const o = W.objAt(room, x + dx, y + dy, S.t); if (o && (o.k === 'weed' || o.k === 'twig' || o.k === 'pebble' || o.k === 'shell' || o.k === 'mush' || o.k === 'fl' || o.k === 'rock' || o.k === 'dig')) game.removeObj(room, x + dx, y + dy); }
    game.setObj(room, x, y, { k: 'pub', v: 'pod' });
    S.save.ufo = { x, y, d: S.t.day, met: 0, got: 0, have: 0, parts: [], cores: 0 };
    // 冲击波：一圈树朝外倒下，几块陨石碎块散在地上（正好拿来扔）
    if (X.shock) X.shock(x + 0.5, y + 0.5, 3.6);
    let rocks = 0;
    for (const [dx, dy] of [[-2, 1], [2, 1], [-1, 2], [1, -2], [3, 0], [-3, -1], [0, 3], [2, 2]]) {
      if (rocks >= 4) break;
      if (game.placeWhy(x + dx, y + dy, true, true) === '' && Math.hypot(x + dx + 0.5 - S.me.x, y + dy + 0.5 - S.me.y) > 1.2) { game.setObj(room, x + dx, y + dy, { k: 'rock', mt: 1 }); game.fx('spark', x + dx + 0.5, y + dy + 0.3, 5, '#ffb040'); rocks++; }
    }
    BI.R.bolt(); A.play('boom'); A.play('thunder'); BI.R.shake(22); S.freeze = 0.14; if (X.slow) X.slow(0.6);
    game.fx('dust', x + 0.5, y + 0.6, 26, '#b8a890'); game.fx('chip', x + 0.5, y + 0.4, 16, '#7a6450'); game.fx('spark', x + 0.5, y, 18, '#ffb040'); game.fx('spark', x + 0.5, y, 10, '#6af8e0');
    shout('crash', x, y, 30);
    crash = null;
    if (BI.Z && BI.Z.introFight) BI.Z.introFight(x, y); // 坑里马上爬出外星虫：先打一架
    else U().toast('有东西砸进了岛上！过去看看');
    game.touch(); U().hud();
  }

  /* ================= 零件 ================= */
  function scatterParts() {
    const u = ufo(), room = S.island, t = S.t, S0 = room.S;
    // 从飞船舱旁边出发，能走到的地方都算
    const seen = new Uint8Array(S0 * room.H), q = [], out = [];
    const sx = u.x, sy = u.y + 1;
    seen[sy * S0 + sx] = 1; q.push([sx, sy]);
    while (q.length) {
      const [x, y] = q.shift();
      out.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X_ = x + dx, Y_ = y + dy; if (X_ < 3 || Y_ < 3 || X_ >= W.MW - 3 || Y_ >= W.MH - 3 || seen[Y_ * S0 + X_]) continue;
        seen[Y_ * S0 + X_] = 1; if (!W.solidAt(room, X_, Y_, t)) q.push([X_, Y_]);
      }
    }
    const good = out.filter(([x, y]) => { const g = W.gAt(room, x, y); return (g === Gd.GRASS || g === Gd.SAND) && !W.objAt(room, x, y, t) && !(room.plan && room.plan[y * S0 + x]); });
    const parts = [], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const pick = (lo, hi) => { const c = good.filter((p) => { const r = d(p, [u.x, u.y]); return r >= lo && r <= hi && parts.every((q) => d(p, q) >= 9); }); return c.length ? c[Math.floor(rnd() * c.length)] : null; };
    const plan = [[6, 10], [10, 18], [16, 30], [22, 45], [28, 70]];
    for (const [lo, hi] of plan) { const p = pick(lo, hi) || pick(5, 90); if (p) parts.push(p); }
    u.parts = parts;
  }
  function nearestPart() { const u = ufo(), m = S.me; let best = null, bd = 1e9; for (const p of u.parts) { const r = Math.hypot(p[0] + 0.5 - m.x, p[1] + 0.5 - m.y); if (r < bd) { bd = r; best = p; } } return best; }

  /* ================= 见面 / 交零件 ================= */
  // 开场那一架打完：舱门自己弹开，奥比滚出来
  X.obiPop = function () { setTimeout(() => { const u = ufo(); if (u && !u.met && !U().blocking()) meet(true); else if (u && !u.met) X.obiPop(); }, 700); };
  function meet(won) {
    const u = ufo(); const por = portrait();
    game.setObj(S.island, u.x, u.y, { k: 'pub', v: 'pod' });
    A.play('door'); game.fx('spark', u.x + 0.5, u.y - 0.5, 12, '#6af8e0');
    U().story([
      won ? '（舱门“嗤”地一声弹开，一团绿色的小东西滚了出来，盯着满地虫壳看了半天。）' : '（舱门“嗤”地一声弹开，一团绿色的小东西滚了出来。）',
      won ? '咕噜！你空手就把它们打趴下了？！我叫奥比。飞船撞坏了……这个给你：万能手套！' : '咕噜！我叫奥比。飞船撞坏了……没时间解释了，这个给你：万能手套！',
      '举起东西，扔出去！东西撞东西，连得越多越好。小心——追我的飞碟可能马上就到。',
      BI.PT ? '还有……最后那只绿豆仔说它不想打了，想跟着你！外星小怪，只要你对它好，就会变成伙伴。' : null,
      BI.PT ? '打残的外星虫按行动键就能收编；岛上还有不用打的小家伙，喂果子就跟你走。它们会帮你种地、开荒、守岛！' : null,
    ].filter(Boolean), { name: ALIEN, por }, () => {
      u.met = 1; S.save.gmode = 1; scatterParts(); game.touch();
      if (BI.PT && !BI.PT.data().list.length) BI.PT.tame('grub', u.x + 1.5, u.y + 1.6); // 第一只伙伴：开场那只不想打了的绿豆仔
      A.play('fanfare'); game.float('得到了 万能手套', '#bff8ff');
      U().toast('对着石头或树按行动键举起来，再按一下扔出去！');
      ui(); U().hud();
    });
  }
  function handIn() {
    const u = ufo(), por = portrait(), n = u.have; u.have = 0; u.got += n;
    const lines = [];
    const before = u.got - n, lv0 = Math.max(before, u.cores || 0), lv1 = Math.max(u.got, u.cores || 0);
    if (lv0 < 1 && lv1 >= 1) lines.push('零件！太好了！作为回报，手套解锁「放大」：对着树、石头或者庄稼用一下试试？');
    if (lv0 < 2 && lv1 >= 2) lines.push('又一个！手套解锁「地形」：能把地挖成水塘，也能把水填成陆地。小心别把自己围起来哦。');
    if (!lines.length) lines.push('零件！谢谢你！飞船上的灯又亮了一格。');
    if (u.got >= PARTS) lines.push('全部找齐了！飞船……修好了！', '……不过，我好像有点喜欢这座岛了。能让我再待一阵子吗？下次带你上天兜一圈！');
    else if (u.got >= 3 && lines.length < 2) lines.push('还差 ' + (PARTS - u.got) + ' 个！');
    const coins = n * 300 + (u.got >= PARTS && before < PARTS ? 2000 : 0);
    U().story(lines, { name: ALIEN, por }, () => {
      game.coins(coins); game.float('+' + coins + ' ' + D.COIN, '#ffe070'); A.play(u.got >= PARTS ? 'fanfare' : 'ok');
      if (u.got >= PARTS) { game.setObj(S.island, u.x, u.y, { k: 'pub', v: 'pod2' }); game.fx('spark', u.x + 0.5, u.y - 0.5, 24, '#ffe070'); BI.R.shake(6); }
      if (lv0 < 1 && lv1 >= 1) S.save.gmode = 2; else if (lv0 < 2 && lv1 >= 2) S.save.gmode = 3;
      game.touch(); ui(); U().hud();
    });
  }
  function talkAlien() {
    const u = ufo(), por = portrait();
    if (u.have > 0) return handIn();
    const left = u.parts.length;
    const line = u.got >= PARTS ? ['飞船修好啦。我在研究你们的“晚饭”，香得我天线都在抖。', '你们的月亮好近啊。我老家有三个，都很吵。', '手套用得顺手吗？试试把整片海填成沙滩！……开玩笑的，别真那么干。'][Math.floor(rnd() * 3)]
      : left ? '还差 ' + (PARTS - u.got) + ' 个零件。找那几道发光的柱子！' : '零件……都去哪儿了呢？';
    U().story([line], { name: ALIEN, por });
  }
  X.goal = function () {
    const u = ufo(); if (!u || crash) return null;
    const g2 = X.goal2 && X.goal2(); if (g2) return g2;
    if (u.fight === 1) return { t: '打倒从坑里爬出来的外星虫！', more: '靠近按行动键出拳，连按三下是旋风收尾；冲刺键能闪开它们的扑咬。', tgt: [u.x + 0.5, u.y + 1.4] };
    if (!u.met) return { t: '有东西从天上掉下来了！过去看看', more: '走到坠落的飞船舱前，按行动键。', tgt: [u.x + 0.5, u.y + 1.4] };
    if (u.have > 0) return { t: '把飞船零件交给' + ALIEN + '（' + u.have + ' 个）', more: '走到飞船舱旁边按行动键。', tgt: [u.x + 0.5, u.y + 1.4] };
    return null;
  };
  X.partGoal = function () {
    const u = ufo(); if (!u || !u.met || u.got + u.have >= PARTS || !u.parts.length) return null;
    const p = nearestPart();
    return { t: '找飞船零件 ' + (u.got + u.have) + '/' + PARTS, more: '发光的柱子底下就是零件。手套的新用法要靠零件解锁。', tgt: p ? [p[0] + 0.5, p[1] + 0.5] : null };
  };

  /* ================= 举起 / 扔出去 ================= */
  // S.carry = { o, sp, t }；扔出去以后进 flying
  const flying = [];
  X.flying = () => flying;
  X.crashing = () => !!crash;
  function spriteOf(o) {
    if (o.k === 'tree') return G.tree(o.v, BI.R.season, W.treeStage(o, S.t.gm), W.hasFruit(o, S.t.gm));
    if (o.k === 'rock') return M.rock;
    if (o.k === 'f') return G.furn[o.v];
    if (o.k === 'pub') return M[W.pubVar(o.v)];
    return G.icon(o.v || o.k);
  }
  function liftable(o) {
    if (!o) return false;
    if (o.k === 'tree') return W.treeStage(o, S.t.gm) >= 1;
    if (o.k === 'rock') return true;
    if (o.k === 'f') return !!G.furn[o.v];
    if (o.k === 'pub') return !!game.MOVABLE[o.v];
    return false;
  }
  function lift(o, f) {
    const room = S.room, keep = Object.assign({}, o);
    if (o.k === 'tree') delete S.hits[f.y * room.S + f.x];
    game.removeObj(room, f.x, f.y);
    S.carry = { o: keep, sp: spriteOf(keep), t: 0, x0: f.x + 0.5, y0: f.y + 0.9 };
    A.play('beam'); BI.R.shake(2);
    for (let i = 0; i < 6; i++) { const k = i / 6; game.fx('spark', S.me.x + (f.x + 0.5 - S.me.x) * k, S.me.y - 1 + (f.y + 0.3 - S.me.y + 1) * k, 1, '#6af8e0'); }
    game.fx('dust', f.x + 0.5, f.y + 0.7, 8, '#b8a890');
    if (o.k === 'tree') game.fx('leaf', f.x + 0.5, f.y - 0.6, 8);
    game.touch(); U().hud();
  }
  function throwIt() {
    const c = S.carry; if (!c) return;
    const m = S.me, f = game.front(), dx = f.x - f.px, dy = f.y - f.py;
    const big = c.o.g ? 1.5 : 1, dist = c.o.k === 'tree' ? 5 : 6;
    let tx = f.px, ty = f.py;
    for (let i = 1; i <= dist; i++) { const nx = f.px + dx * i, ny = f.py + dy * i; if (nx < 3 || ny < 3 || nx >= W.MW - 3 || ny >= W.MH - 3) break; tx = nx; ty = ny; }
    // 自动瞄准：先瞄飞碟，再瞄能撞出连锁的地方
    const aim = X.aim ? X.aim(f.px, f.py, dx, dy) : null;
    if (aim && aim.drone) { const d = aim.drone; tx = Math.floor(d.x); ty = Math.floor(d.y); const ax = d.x - m.x, ay = d.y - m.y; m.dir = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 2 : 1) : (ay > 0 ? 0 : 3); }
    else if (aim) { tx = aim.tx; ty = aim.ty; }
    const len = Math.hypot(tx - f.px, ty - f.py);
    flying.push({ o: c.o, sp: c.sp, x0: m.x, y0: m.y - 0.1, x1: tx + 0.5, y1: ty + 0.6, tx, ty, t: 0, dur: 0.42 + 0.05 * len, h: aim && aim.drone ? 0.6 : dy < 0 ? 1.1 : 1.8, rot: 0, vr: (dx || dy) * (dx ? 1 : 0.7) * 11, big, last: [f.px, f.py], chain: X.newChain ? X.newChain() : null, power: (c.o.k === 'tree' ? 1.25 : 1) * big, drone: aim && aim.drone });
    S.carry = null; game.swing('ui_glove', 0.3); A.play('whoosh'); BI.R.shake(2);
  }
  function freeNear(x, y, solid) {
    for (let r = 0; r <= 2; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (game.placeWhy(x + dx, y + dy, solid, true) === '') return [x + dx, y + dy];
    }
    return null;
  }
  function land(fl) {
    const o = fl.o, room = S.island, x = fl.tx, y = fl.ty, g = W.gAt(room, x, y), wet = W.isWater(g);
    const cx = x + 0.5, cy = y + 0.6;
    if (wet) { // 扑通
      A.play('splash'); A.play('boom'); BI.R.shake(6 * fl.big); game.fx('spark', cx, cy, 22, '#c8f0ff'); game.fx('puff', cx, cy, 10, '#e8fbff');
      const [lx, ly] = fl.last;
      if (o.k === 'tree' && o.th !== S.t.day) { game.spill('wood', 3, lx + 0.5, ly + 0.5, 0.8); }
      else if (o.k === 'f') game.give(o.v, 1, true);
      else if (o.k === 'pub') game.give(game.MOVABLE[o.v], 1, true);
      shout(o.k === 'tree' ? 'tree' : 'rock', cx, cy);
      return;
    }
    boom(cx, cy, Math.min(fl.big, fl.power || 1));
    if (o.k === 'tree') game.fx('leaf', cx, cy - 1, 14);
    shout(o.k === 'tree' ? 'tree' : o.k === 'rock' ? 'rock' : 'misc', cx, cy);
    // 砸到什么东西上：震一震它
    const hit = W.objAt(room, x, y, S.t); if (hit && (hit.k === 'tree' || hit.k === 'rock')) S.shakes.set(y * room.S + x, 0.5);
    // 同一棵树 / 同一块石头一天只掉一次材料（免得来回扔着刷）
    const day = S.t.day, fresh = o.k === 'rock' ? !(o.d === day && o.n >= 3) : o.th !== day; if (o.k === 'tree') o.th = day;
    const solid = o.k === 'tree' || o.k === 'rock' || (o.k === 'f' && !!item(o.v).solid) || o.k === 'pub';
    const spot = freeNear(x, y, solid);
    if (o.k === 'tree') {
      // 摔下来的树：果子和几根木头先掉出来，然后在落点重新扎根
      if (W.hasFruit(o, S.t.gm)) { game.spill(D.TREES[o.v].fruit, o.g ? 6 : 3, cx, cy - 0.3, 1.5); o.s = S.t.gm; }
      if (fresh) { game.spill('wood', o.g ? 4 : 2, cx, cy - 0.2, 0.9); if (rnd() < 0.5) game.spill('branch', 1, cx, cy, 1.2); }
      if (spot && !(D.TREES[o.v].sand ? false : W.gAt(room, spot[0], spot[1]) !== Gd.GRASS && W.gAt(room, spot[0], spot[1]) !== Gd.SAND)) game.setObj(room, spot[0], spot[1], o);
      else if (fresh) game.spill('wood', 3, cx, cy, 0.9);
    } else if (o.k === 'rock') {
      if (fresh) { game.spill('stone', o.g ? 4 : 2, cx, cy - 0.2, 0.9); if (rnd() < (o.g ? 0.6 : 0.25)) game.spill('iron', 1, cx, cy, 1); }
      if (spot) game.setObj(room, spot[0], spot[1], { k: 'rock', d: S.t.day, n: 99, g: o.g ? 1 : undefined });
      else if (fresh) game.spill('stone', 2, cx, cy, 0.9);
    } else if (o.k === 'f') { if (spot) game.setObj(room, spot[0], spot[1], { k: 'f', v: o.v }); else game.give(o.v, 1, true); }
    else if (o.k === 'pub') { if (spot) game.setObj(room, spot[0], spot[1], { k: 'pub', v: o.v }); else game.give(game.MOVABLE[o.v], 1, true); }
    if (X.impact && (fl.power || 1) >= 0.6) X.impact(cx, cy, fl.chain, fl.power || 1, spot);
    game.touch();
  }
  function updFlying(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const fl = flying[i]; fl.t += dt;
      if (fl.drone && fl.drone.alive) { fl.x1 = fl.drone.x; fl.y1 = fl.drone.y; fl.tx = Math.floor(fl.x1); fl.ty = Math.floor(fl.y1); }
      const k = Math.min(1, fl.t / fl.dur);
      fl.x = fl.x0 + (fl.x1 - fl.x0) * k; fl.y = fl.y0 + (fl.y1 - fl.y0) * k; fl.z = (fl.z0 != null ? fl.z0 : 1.3) * (1 - k) + fl.h * 4 * k * (1 - k) + (fl.drone ? 2.4 * k : 0); fl.rot += fl.vr * dt;
      if (X.droneHit && X.droneHit(fl)) { flying.splice(i, 1); fl.power = Math.max(fl.power || 1, 1); land(fl); continue; }
      const gx = Math.floor(fl.x), gy = Math.floor(fl.y - 0.1); if (!W.isWater(W.gAt(S.island, gx, gy))) fl.last = [gx, gy];
      if (rnd() < 0.5) game.fx('puff', fl.x, fl.y - fl.z, 1, '#e8fbff');
      if (k >= 1) { flying.splice(i, 1); land(fl); }
    }
  }
  // 手里还举着东西就进屋 / 关页面：变成材料放进背包
  function dropCarry() {
    const c = S.carry; if (!c) return; S.carry = null;
    const o = c.o;
    if (o.k === 'tree') { if (o.th !== S.t.day) game.give('wood', 3, true); } else if (o.k === 'rock') { if (!(o.d === S.t.day && o.n >= 3)) game.give('stone', 2, true); }
    else if (o.k === 'f') game.give(o.v, 1, true); else if (o.k === 'pub') game.give(game.MOVABLE[o.v], 1, true);
  }
  X.dropCarry = dropCarry;
  window.addEventListener('pagehide', () => { if (S.started && S.carry) { dropCarry(); BI.N.writeSave(S.save); } }, true);

  X._ = { spriteOf, land, boom, shout, flying, ufo, freeNear, unlocked, mode, ui: () => ui(), portrait: () => portrait(), isOut, MODES };

  /* ================= 放大 ================= */
  function enlargeable(o) {
    if (!o || o.g) return false;
    if (o.k === 'tree') return W.treeStage(o, S.t.gm) >= 2;
    if (o.k === 'rock') return !(o.d === S.t.day && o.n >= 3);
    if (o.k === 'crop') return W.cropStage(o, S.t.gm) >= 1;
    return false;
  }
  function enlarge(o, f) {
    const v = Object.assign({}, o, { g: 1 });
    game.setObj(S.room, f.x, f.y, v);
    A.play('zap'); BI.R.shake(4); S.freeze = 0.05;
    game.fx('spark', f.x + 0.5, f.y - 0.2, 16, '#6af8e0'); game.fx('spark', f.x + 0.5, f.y - 0.6, 8, '#fff0a0'); game.fx('dust', f.x + 0.5, f.y + 0.7, 8, '#b8a890');
    shout('big', f.x, f.y); game.swing('ui_glove', 0.3); game.touch();
  }
  // 巨大化以后的收获
  function giantAct(o, f) {
    const t = S.t, room = S.room, cx = f.x + 0.5, cy = f.y + 0.5;
    if (o.k === 'tree') {
      if (W.hasFruit(o, t.gm)) return A_('shake', '摇巨树', D.TREES[o.v].fruit, () => {
        S.shakes.set(f.y * room.S + f.x, 0.7); A.play('shake'); BI.R.shake(4); game.fx('leaf', cx, f.y - 2, 14);
        game.setObj(room, f.x, f.y, Object.assign({}, o, { s: t.gm })); game.spill(D.TREES[o.v].fruit, 8, cx, cy - 0.4, 2.4); game.stat('fruit', 8);
      });
      if (!game.hasTool('axe')) return null;
      return A_('chop', '砍倒巨树', 'axe', () => {
        game.swing('axe'); A.play('chop'); boom(cx, cy, 1.6); game.fx('leaf', cx, f.y - 2.2, 20);
        game.spill('wood', 8, cx, cy - 0.2, 1); game.spill('branch', 2, cx, cy, 1.6); game.stat('wood', 8);
        S.falls.push({ x: f.x, y: f.y, v: o.v, st: 3, t: 0, sc: 2, dir: S.me.dir === 1 ? -1 : S.me.dir === 2 ? 1 : f.x % 2 ? 1 : -1 });
        if (o.p == null) game.setObj(room, f.x, f.y, { k: 'cut', v: o.v, t: t.gm }); else game.removeObj(room, f.x, f.y);
        shout('tree', f.x, f.y);
      });
    }
    if (o.k === 'rock') {
      if (!game.hasTool('shovel')) return null;
      return A_('rock', '敲碎巨石', 'shovel', () => {
        game.swing('shovel'); A.play('rock'); boom(cx, cy, 1.2);
        game.spill('stone', 4, cx, cy - 0.1, 0.8); game.spill('clay', 1, cx, cy, 0.8); game.spill('iron', 1, cx, cy, 0.8); if (rnd() < 0.15) game.spill('gold', 1, cx, cy, 1);
        game.setObj(room, f.x, f.y, { k: 'rock', d: t.day, n: 99 });
      });
    }
    if (o.k === 'crop' && W.cropStage(o, t.gm) >= 3) return A_('harvest', '收获巨型' + D.CROPS[o.v].n, o.v, () => {
      game.removeObj(room, f.x, f.y); game.spill(o.v, 6, cx, cy - 0.3, 1.2); game.stat('crop', 6); A.play('pick'); BI.R.shake(3);
      game.fx('leaf', cx, f.y, 10); game.fx('spark', cx, f.y, 8, '#fffbe0');
    });
    return null;
  }

  /* ================= 地形 ================= */
  function terraWhy(x, y) {
    const room = S.room, m = S.me, i = y * room.S + x;
    if (x < 4 || y < 4 || x >= W.MW - 4 || y >= W.MH - 4) return '太靠边了';
    const g = W.gAt(room, x, y);
    if (g === Gd.VOID || g === Gd.BRIDGE || g === Gd.PLAZA) return '这里改不了';
    if (room.block && room.block[i]) return '这里改不了';
    if (room.plan && room.plan[i]) return '这块地留给以后的村子';
    if (W.doorAt(x, y) || W.doorAt(x, y - 1)) return '别挡住门口';
    if (game.reservedTile && game.reservedTile(x, y)) return '这里要留着走路';
    if (W.isWater(g)) return '';
    if (W.objAt(room, x, y, S.t)) return '上面有东西';
    if (Math.floor(m.x) === x && Math.floor(m.y - 0.1) === y) return '脚下改不了';
    for (const p of S.npcs.concat(S.guests)) if (p.st && Math.floor(p.st.x) === x && Math.floor(p.st.y) === y) return '有人站在那儿';
    if (!game.keepsOpen([[x, y]])) return '这样会把路堵死';
    return '';
  }
  function terra(f) {
    const x = f.x, y = f.y, g = W.gAt(S.room, x, y), cx = x + 0.5, cy = y + 0.6;
    if (W.isWater(g)) {
      game.setGround(x, y, g === Gd.SEA ? Gd.SAND : Gd.GRASS);
      S.fish = S.fish.filter((q) => Math.floor(q.x) !== x || Math.floor(q.y) !== y);
      game.fx('dust', cx, cy, 12, '#c8b07a'); game.fx('spark', cx, cy - 0.2, 8, '#6af8e0');
    } else {
      game.setGround(x, y, Gd.POND);
      game.fx('spark', cx, cy, 14, '#c8f0ff'); game.fx('chip', cx, cy, 8, '#8a5a38'); A.play('splash');
    }
    A.play('warp'); BI.R.shake(2.5); game.swing('ui_glove', 0.22);
    if (rnd() < 0.35) shout('terra', x, y);
    game.touch();
  }

  /* ================= 行动键 ================= */
  X.actInfo = function () {
    if (!S.started) return null;
    if (S.carry) return A_('throw', '扔出去！', 'g_grav', throwIt);
    if (!isOut()) return null;
    const u = ufo(), f = game.front(), room = S.room, t = S.t;
    if (crash) return null;
    // 飞船舱和奥比
    if (u && ((f.x === u.x && f.y === u.y) || (u.met && f.x === u.x + 1 && f.y === u.y) || (u.met && f.x === u.x + 2 && f.y === u.y))) {
      if (!u.met) return A_('use', '看看坠落的飞船舱', 'ui_alien', meet);
      return A_('talk', u.have ? '把零件交给' + ALIEN : '和' + ALIEN + '说话', 'ui_alien', talkAlien);
    }
    const o = W.objAt(room, f.x, f.y, t), md = mode();
    if (md === 1 && liftable(o)) return A_('lift', '举起' + objName(o), 'g_grav', () => lift(o, f));
    if (md === 2) { if (enlargeable(o)) return A_('big', '放大' + (o.k === 'crop' ? D.CROPS[o.v].n : objName(o)), 'g_big', () => enlarge(o, f)); }
    if (md === 3 && !o) {
      const g = W.gAt(room, f.x, f.y), why = terraWhy(f.x, f.y);
      if (g !== Gd.VOID) {
        const lbl = W.isWater(g) ? '填成陆地' : '挖成水塘';
        if (why) return A_('terra', lbl, 'g_terra', () => { A.play('err'); U().toast(why); }, { dim: 1, bad: why });
        return A_('terra', lbl, 'g_terra', () => terra(f));
      }
    }
    if (o && o.g) { const ga = giantAct(o, f); if (ga) return ga; }
    return null;
  };

  /* ================= 每帧 ================= */
  X.update = function (dt) {
    const u = ufo();
    if (X.update2) X.update2(dt);
    if (S.carry) { S.carry.t += dt; if (!isOut()) dropCarry(); }
    updFlying(dt);
    if (crash) {
      crash.t += dt;
      const k = Math.min(1, crash.t / 1.7), e = k * k * (0.4 + 0.6 * k), x = crash.x + 0.5 + (1 - e) * 10, y = crash.y + 0.5 - (1 - e) * 2, z = (1 - e) * 9;
      crash.fx = x; crash.fy = y; crash.fz = z;
      game.fx('spark', x, y - z, 2, rnd() < 0.5 ? '#ffb040' : '#ff6a2a'); if (rnd() < 0.6) game.fx('puff', x + 0.3, y - z, 1, '#8a8a96');
      if (crash.t > 0.9) BI.R.shake(1 + (crash.t - 0.9) * 3);
      if (!crash.tr) crash.tr = []; crash.tr.push([x, y - z]); if (crash.tr.length > 9) crash.tr.shift();
      if (k >= 1) landCrash();
      return;
    }
    if (!u) {
      if (!isOut() || U().blocking() || S.fishing) return;
      crashT += dt;
      if (crashT > (W.has('tent') ? 8 : 5.5)) startCrash(); // 新存档：字幕刚说完就砸下来
      return;
    }
    // 还没打开的飞船舱冒烟
    if (!u.met && isOut() && (smokeT -= dt) < 0) { smokeT = 0.25; game.fx('puff', u.x + 0.5 + (rnd() - 0.5) * 0.6, u.y - 0.4, 1, '#8a8a96'); }
    // 走到零件上就捡起来
    if (u.met && isOut() && u.parts.length) {
      const m = S.me;
      for (let i = u.parts.length - 1; i >= 0; i--) {
        const p = u.parts[i];
        if (Math.hypot(p[0] + 0.5 - m.x, p[1] + 0.5 - m.y) < 0.85) {
          u.parts.splice(i, 1); u.have++; A.play('pick'); A.play('zap');
          game.fx('spark', p[0] + 0.5, p[1], 14, '#6af8e0'); game.float('+1 飞船零件', '#bff8ff'); BI.R.shake(2);
          U().toast('捡到了飞船零件（' + (u.got + u.have) + '/' + PARTS + '）。拿回去给' + ALIEN);
          game.touch(); U().hud(); ui();
        }
      }
    }
    ui();
  };

  /* ================= 画 ================= */
  X.draw = function (push, list, halos, lights, clock, lit) {
    const u = ufo(), m = S.me;
    if (X.draw2) X.draw2(push, list, halos, lights, clock, lit);
    if (u) {
      const bx = u.x * T + 8, by = u.y * T + 16;
      list.push({ s: M.crater, x: bx - 28, y: by - 18, z: by - 30, a: 0.9 });
      if (!u.met) list.push({ s: M.embers, x: bx - 28, y: by - 18, z: by - 29, a: 0.5 + 0.5 * Math.sin(clock * 5) });
      const glow = u.got >= PARTS ? '255,224,112' : '110,248,224';
      halos.push([bx, by - 18, 10 + Math.sin(clock * 3) * 1.5, glow, 0.85, 0.05]);
      if (lit) lights.push([bx, by - 8, 70, glow, 0.85, 0.75, 0.01]);
      if (u.met) {
        const ob = BI.Z && BI.Z.obi && BI.Z.obi(); // 围城时奥比会跑出去修基地、跟着你
        const ax = ob ? Math.round(ob.x * T) : bx + 16, ay = ob ? Math.round(ob.y * T) : by, hop = ob ? ob.hop : u.have ? Math.round(Math.abs(Math.sin(clock * 7)) * 3) : 0;
        const st = ob ? (ob.fix > 0 ? 'fix' : ob.cheer > 0 ? 'cheer' : ob.mvg ? 'walk' : 'idle') : u.have ? 'cheer' : 'idle', set = M.obi[st], fr = set[Math.floor(clock * (st === 'walk' ? 11 : st === 'idle' ? 2.2 : st === 'fix' ? 8 : 5)) % set.length];
        push(G.misc.shadow, ax - 8, ay - 5, ay - 1);
        push(fr, ax - 11, ay - 27 - hop, ay);
      }
      for (const p of u.parts) {
        const px = p[0] * T + 8, py = p[1] * T + 16, bob = Math.round(Math.sin(clock * 3 + p[0]) * 2);
        list.push({ s: M.beam, x: px - 6, y: py - 128, z: py + 1, a: 0.45 + 0.2 * Math.sin(clock * 2.4 + p[1]) });
        push(G.misc.shadow, px - 8, py - 6, py - 15);
        push(M.part, px - 8, py - 20 + bob, py);
        halos.push([px, py - 12, 9, '110,248,224', 0.9, 0.0]);
        if (lit) lights.push([px, py - 8, 46, '110,248,224', 0.8, 0.7, 0]);
      }
    }
    if (crash && crash.fx != null) {
      const X0 = crash.fx * T, Y0 = (crash.fy - crash.fz) * T;
      (crash.tr || []).forEach(([tx, ty], i, a) => list.push({ s: M.meteor, x: tx * T - 10, y: ty * T - 10, z: 1e6 - 9 + i, a: 0.12 + 0.5 * (i / a.length), sc: 0.4 + 0.8 * (i / a.length) }));
      list.push({ s: M.meteor, x: X0 - 10, y: Y0 - 10, z: 1e6, rc: clock * 8, sc: 1.6 });
      halos.push([X0, Y0, 22, '255,170,80', 1, 0]);
      lights.push([X0, Y0, 120, '255,170,80', 1, 0.6, 0]);
    }
    if (S.carry) {
      const c = S.carry, s = c.sp, k = Math.min(1, c.t / 0.22), px = m.x * T, py = m.y * T;
      const sc = c.o.g ? 1.6 : 1, top = py - 37 - s.height * (sc + 1) / 2, hx = c.x0 * T + (px - c.x0 * T) * k, hy = (c.y0 * T - s.height) + (top - (c.y0 * T - s.height)) * k + Math.sin(clock * 4) * 1.5;
      list.push({ s, x: hx - s.width / 2, y: hy, z: py + 3, rc: Math.sin(clock * 3) * 0.08, sc });
      halos.push([px, py - 40, 14, '110,248,224', 0.5, 1]);
    }
    for (const fl of flying) {
      const s = fl.sp;
      list.push({ s, x: fl.x * T - s.width / 2, y: (fl.y - fl.z) * T - s.height * 0.6, z: fl.y * T + 20, rc: fl.rot, sc: fl.o.g ? 1.6 : 1 });
      push(G.misc.shadow, fl.x * T - 8, fl.y * T - 5, fl.y * T - 1, Math.max(0.2, 1 - fl.z / 4));
    }
  };

  /* ================= 手套按钮 ================= */
  let gEl = null, gKey = '';
  function ui() {
    if (!S.started) return;
    if (!gEl) {
      gEl = document.createElement('button'); gEl.id = 'glove'; gEl.className = 'btn';
      gEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); X.cycle(); });
      document.getElementById('hud').append(gEl);
    }
    const u = ufo(), on = !!(u && u.met), md = mode(), parts = u ? u.got + u.have : 0;
    const key = on + '|' + md + '|' + parts + '|' + BI.lang;
    if (key === gKey) return; gKey = key;
    gEl.style.display = on ? '' : 'none';
    if (!on) return;
    const img = document.createElement('img'); img.className = 'ic'; img.src = G.iconURL(MODES[md].icon); img.alt = '';
    const lb = document.createElement('small'); lb.textContent = BI.plain(MODES[md].n);
    const pc = document.createElement('i'); pc.className = 'gparts'; pc.textContent = parts >= PARTS ? '★' : parts + '/' + PARTS;
    const dots = document.createElement('i'); dots.className = 'gdots';
    for (let i = 0; i < unlocked(); i++) { const b = document.createElement('b'); if (i === md) b.className = 'on'; dots.append(b); }
    gEl.replaceChildren(img, lb, dots, pc);
    gEl.classList.toggle('active', md > 0);
  }
  X.ui = ui;
  X.cycle = function () {
    if (!X.hasGlove() || U().blocking()) return;
    const n = unlocked(); S.save.gmode = (mode() + 1) % n;
    A.play('toggle'); game.float(MODES[S.save.gmode].n, '#bff8ff'); game.touch(); ui();
  };
  X.reset = function () { if (X.reset2) X.reset2(); crash = null; crashT = 0; flying.length = 0; S.carry = null; gKey = ''; if (gEl) gEl.style.display = 'none'; };
  // 调试 / 测试用
  X.debug = { crashNow: () => { crashT = 999; }, land: () => { if (crash) { crash.t = 99; X.update(0); } }, crash: () => crash };

  /* ================= 目标卡 ================= */
  // 没见过奥比 / 手里有零件：目标卡先说这个；开荒剧情走完以后，接着找零件
  const sg0 = game.storyGoal, gt0 = game.goalTarget;
  let xt = null;
  game.storyGoal = function () {
    const g = X.goal(); if (g) { xt = g.tgt; return g; }
    const s = sg0(); if (s) { xt = null; return s; }
    const pg = X.partGoal(); xt = pg ? pg.tgt : null; return pg;
  };
  game.goalTarget = () => xt || gt0();

  /* ================= 英文 ================= */
  const EN = {
    '空手': 'Hand', '引力': 'Gravity', '放大': 'Enlarge', '地形': 'Terrain', '奥比': 'Obi',
    '刚才那棵树是飞过去的吗？！': 'Did that tree just FLY past?!', '树……会飞了？': 'Trees... fly now?', '我得坐下来缓缓。': 'I need to sit down.',
    '石头从天上掉下来了！': 'Rocks are falling from the sky!', '谁在扔石头啊！': 'Who is throwing rocks?!', '地面在发抖……': 'The ground is shaking...',
    '这东西怎么突然这么大？': 'Why is that suddenly HUGE?', '我是不是变小了？': 'Did I just shrink?',
    '水……是从地里冒出来的？': 'Water... from the ground?', '这里刚才还是一片地！': 'That was dry land a second ago!',
    '什么东西掉下来了？！': 'What just fell?!', '天上着火了！': 'The sky is on fire!', '快看那边！': 'Look over there!',
    '……我什么都没看见。': '...I saw nothing.', '这岛上的物理规则去哪儿了？': 'Where did physics go on this island?', '再来一次！': 'Do it again!',
    '天上……那是什么？': 'Up in the sky... what is that?', '有东西砸进了岛上！过去看看': 'Something crashed into the island! Go take a look',
    '（舱门“嗤”地一声弹开，一团绿色的小东西滚了出来。）': '(The hatch hisses open, and a little green blob tumbles out.)',
    '咕……咕噜？你、你好！我叫奥比，从很远很远的地方来。': 'Gurr... gurgle? H-hello! I\'m Obi. I come from very, very far away.',
    '我的飞船本来只是路过，结果撞上了一只特别大的鸟……总之，零件全撒到你们岛上了。': 'My ship was just passing by, then it hit a really big bird... anyway, its parts are scattered all over your island.',
    '这个给你：万能手套！能把东西举起来，再扔出去。扔坏了算我的。': 'Here, take this: the Do-Anything Glove! It lifts things up and throws them. If anything breaks, blame me.',
    '岛上那几道发光的柱子底下，就是我的零件。帮我捡回来，我就教你手套的其他用法！': 'Under those glowing pillars of light are my parts. Bring them back and I\'ll teach you the glove\'s other tricks!',
    '得到了 万能手套': 'Got the Do-Anything Glove',
    '点右下角的手套按钮（电脑上按 F）切换模式。现在是「引力」：对着树或石头按行动键': 'Tap the glove button (F on PC) to switch modes. Gravity is on: face a tree or rock and press Action',
    '零件！太好了！作为回报，手套解锁「放大」：对着树、石头或者庄稼用一下试试？': 'A part! Wonderful! In return, the glove unlocks Enlarge. Try it on a tree, a rock or a crop!',
    '又一个！手套解锁「地形」：能把地挖成水塘，也能把水填成陆地。小心别把自己围起来哦。': 'Another one! The glove unlocks Terrain: dig land into ponds, or fill water into land. Don\'t trap yourself!',
    '全部找齐了！飞船……修好了！': 'That\'s all of them! The ship... is fixed!',
    '……不过，我好像有点喜欢这座岛了。能让我再待一阵子吗？下次带你上天兜一圈！': '...But I kind of like this island now. Can I stay a while? Next time I\'ll take you for a spin in the sky!',
    '飞船修好啦。我在研究你们的“晚饭”，香得我天线都在抖。': 'The ship is fixed. I\'m studying your "dinner". It smells so good my antennae are shaking.',
    '你们的月亮好近啊。我老家有三个，都很吵。': 'Your moon is so close. Back home we have three, and they\'re all noisy.',
    '手套用得顺手吗？试试把整片海填成沙滩！……开玩笑的，别真那么干。': 'Enjoying the glove? Try filling the whole sea with sand! ...Kidding. Please don\'t.',
    '零件……都去哪儿了呢？': 'Where did all the parts go...?',
    '有东西从天上掉下来了！过去看看': 'Something fell from the sky! Go take a look',
    '走到坠落的飞船舱前，按行动键。': 'Walk up to the crashed pod and press Action.',
    '走到飞船舱旁边按行动键。': 'Walk up to the pod and press Action.',
    '发光的柱子底下就是零件。手套的新用法要靠零件解锁。': 'The parts sit under the glowing pillars. Each part unlocks a new glove trick.',
    '扔出去！': 'Throw!', '看看坠落的飞船舱': 'Check the crashed pod', '摇巨树': 'Shake the giant tree', '砍倒巨树': 'Fell the giant tree', '敲碎巨石': 'Smash the giant rock',
    '填成陆地': 'Fill with land', '挖成水塘': 'Dig a pond', '太靠边了': 'Too close to the edge', '这里改不了': 'Can\'t change this spot',
    '这块地留给以后的村子': 'This land is saved for the future village', '上面有东西': 'Something is on it', '脚下改不了': 'Not under your feet', '有人站在那儿': 'Someone is standing there', '这样会把路堵死': 'That would block the way',
    '+1 飞船零件': '+1 Ship part', '飞船零件': 'Ship part', '石头': 'Rock',
  };
  const PAT = [
    ['把飞船零件交给奥比（(\\d+) 个）', 'Bring the ship parts to Obi ($1)'],
    ['找飞船零件 (\\d+)/(\\d+)', 'Find ship parts $1/$2'],
    ['还差 (\\d+) 个！飞船上的灯又亮了一格。', '$1 to go! Another light on the ship is back on.'],
    ['还差 (\\d+) 个零件。找那几道发光的柱子！', '$1 parts to go. Look for the glowing pillars!'],
    ['捡到了飞船零件（(\\d+)/(\\d+)）。拿回去给奥比', 'Found a ship part ($1/$2). Bring it to Obi'],
    ['举起(.+)', 'Lift: $1'], ['放大(.+)', 'Enlarge: $1'], ['收获巨型(.+)', 'Harvest giant $1'],
    ['和奥比说话', 'Talk to Obi'], ['把零件交给奥比', 'Give the parts to Obi'],
  ];
  const en = BI.I18N && BI.I18N.en;
  if (en) {
    Object.assign(en.exact, EN);
    en.pat = PAT.concat(en.pat || []);
    if (BI.setLangDict) BI.setLangDict();
  }
})();
