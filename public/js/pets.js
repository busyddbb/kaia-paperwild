/* 莓果岛 — 外星伙伴（游戏主线）
   一句话：收编掉到岛上的外星小怪，让它们帮你种地、开荒、守岛。
   - 战斗型伙伴：外星围城时把它打到残血，按行动键收编（绿豆仔 / 果冻怪 / 铁皮机甲 / 飞眼）
   - 治愈型伙伴：岛上自己冒出来的，不用打，喂果子就跟你走（毛毛星 / 泡泡鱼）
   - 每只伙伴：名字、等级、好感（♥）、性格、帽子；稀有的「闪光」配色（1/16）
   - 两种状态：跟着我（打架时一起上）/ 在这里干活（以那一格为中心，半径 5 格）
   - 干活的成果装在伙伴的小篮子里，你走过去它就跑来塞给你
   - 联动 / 装扮：PT.addPack({ id, n, hats:[…], skins:{ 物种: { hue, sat } } }) 一次加进一整套帽子和配色
   存档：save.pet = { list:[…], nid, dex:{ 物种: 1 见过 / 2 有了 }, packs:[…] } */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, S = BI.S, game = BI.game, Z = BI.Z, P = () => BI.P;
  if (!Z || !P()) return;
  const PT = (BI.PT = {});
  const U = () => BI.U, R = () => BI.R, T = 16, PI = Math.PI, rnd = Math.random, plain = (s) => BI.plain(s);
  const banner = (a, b, c) => { if (BI.X && BI.X.banner) BI.X.banner(a, b, c); };
  const isle = () => S.room && S.room === S.island;
  const AL = () => Z.alien();

  /* ================= 物种 ================= */
  const SP = {
    grub: { n: '绿豆仔', job: 'farm', jn: '浇水', jd: '给附近没浇水的庄稼浇水', fight: '咬', d: '蹦蹦跳跳的小绿团，最爱给庄稼浇水。', how: '外星围城时把它打到残血，按行动键收编', col: '#6fd65a', w: 16, h: 16 },
    jelly: { n: '果冻怪', job: 'gather', jn: '捡东西', jd: '把附近的树枝、石子、杂草、蘑菇捡回来', fight: '黏', d: '软乎乎的，路过的小东西都会被它黏回来。', how: '外星围城时把它打到残血，按行动键收编', col: '#e090f0', w: 22, h: 19 },
    mech: { n: '铁皮机甲', job: 'clear', jn: '开荒', jd: '挖掉附近的树桩、扒开碎石堆', fight: '撞', d: '力气最大，专门开荒：树桩、碎石堆交给它。', how: '外星围城时把它打到残血，按行动键收编', col: '#a8b4c4', w: 24, h: 26 },
    eye: { n: '飞眼', job: 'guard', jn: '守岛', jd: '守着这一片，外星虫来了就开火', fight: '射', d: '晚上不睡觉的哨兵，射出会拐弯的光球。', how: '外星围城时把它打到残血，按行动键收编', col: '#b080f0', w: 22, h: 17, fly: 1 },
    fluff: { n: '毛毛星', job: 'grow', jn: '催熟', jd: '附近的庄稼长得更快', fight: '治疗', d: '跟着流星掉下来的小毛球。它待过的地方，庄稼长得飞快。', how: '白天在草地上溜达，喂它 3 次果子就会跟你走', col: '#ffe680', w: 16, h: 16, wild: 3 },
    bubble: { n: '泡泡鱼', job: 'fish', jn: '钓鱼', jd: '每天叼一条鱼回来', fight: '泡泡', d: '傍晚在水边吐泡泡的小外星鱼，每天会叼一条鱼给你。', how: '下午到傍晚在水边，喂它 2 次果子就会跟你走', col: '#8ad8f0', w: 18, h: 16, wild: 2, fly: 1 },
  };
  PT.SP = SP;
  const TRAITS = [
    ['勤快', '干活快一截'], ['贪吃', '喂一次涨两颗好感'], ['胆小', '不爱打架，干活更专心'], ['好斗', '打架更狠'], ['爱睡', '中午会打个盹'], ['黏人', '跟着你时走得更近'],
  ];
  PT.TRAITS = TRAITS;
  // 帽子（纯装扮）：好感到了就解锁；联动包能再加
  const HATS = [
    { id: 'leaf', n: '小叶子', love: 2 }, { id: 'bow', n: '蝴蝶结', love: 4 }, { id: 'straw', n: '小草帽', love: 6 }, { id: 'crown', n: '小皇冠', love: 10 },
  ];
  PT.HATS = HATS;
  const PACKS = {}; // 联动 / 季节包
  PT.addPack = function (pk) { PACKS[pk.id] = pk; for (const hh of pk.hats || []) if (!HATS.some((x) => x.id === hh.id)) HATS.push(Object.assign({ pack: pk.id }, hh)); };
  // 自带的一套原创季节包：樱花季（示范联动包的格式）
  PT.addPack({ id: 'sakura', n: '樱花季', hats: [{ id: 'sakura', n: '樱花发卡', love: 3 }], skins: { grub: { hue: 280, sat: 1.1 }, fluff: { hue: 300, sat: 1.2 } } });

  /* ================= 像素图：两只治愈型伙伴 + 图标 ================= */
  const OWN = {};
  OWN.fluff = [0, 1, 2, 3].map((f) => {
    const b = new G.Buf(16, 16), y = [0, 1, 1, 0][f], sw = [-1, 0, 1, 0][f], C = 0xffe680, C2 = 0xe8b848;
    b.ell(5.4, 14.6, 1.7, 1, C2); b.ell(10.6, 14.6, 1.7, 1, C2);
    b.cap(8, 5 + y, 8 + sw, 1.8 + y, 0.5, 0xc89a40); b.ell(8 + sw, 1.6 + y, 1.4, 1.4, 0xfff4b0);
    const bd = b.ell(8, 10 + y * 0.5, 6.2, 5.1 - y * 0.3, C);
    for (const [x, yy] of [[2.4, 9.4], [13.6, 9.4], [4, 6], [12, 6], [8, 5.2]]) b.ell(x, yy + y * 0.5, 1.5, 1.5, C, { grp: bd });
    b.ell(8, 12.4 + y * 0.5, 3.4, 1.5, 0xfff8dc, { line: 0, grp: bd, flat: 1 });
    b.ell(4.6, 11 + y * 0.5, 1.1, 0.8, 0xffa0b4, { line: 0, grp: bd, flat: 1 }); b.ell(11.4, 11 + y * 0.5, 1.1, 0.8, 0xffa0b4, { line: 0, grp: bd, flat: 1 });
    for (const ex of [6, 10]) { b.px(ex, 9 + y, 0x2a1e2a); b.px(ex, 10 + y, 0x2a1e2a); }
    b.px(8, 11 + y, 0x9a6a3a);
    return b.done();
  });
  OWN.bubble = [0, 1, 2, 3].map((f) => {
    const b = new G.Buf(18, 16), y = [0, -1, -1, 0][f], tl = [0, 1, 0, -1][f], C = 0x8ad8f0, C2 = 0x4aa8d0;
    b.tri(1, 5 + y + tl, 1, 13 + y - tl, 5, 9 + y, C2);
    b.tri(8, 5 + y, 12, 5 + y, 9.5, 1.8 + y, C2);
    b.cap(12.5, 5 + y, 14, 1.6 + y, 0.5, C2); b.ell(14, 1.4 + y, 1.1, 1.1, 0xff9ad0);
    const bd = b.ell(10, 9.2 + y, 6.6, 5.2, C);
    b.ell(10, 11.6 + y, 4.6, 1.8, 0xe0f8ff, { line: 0, grp: bd, flat: 1 });
    b.ell(12.6, 8 + y, 2, 2.2, 0xffffff, { grp: bd, flat: 1 }); b.px(13, 8 + y, 0x1a2a3a); b.px(13, 9 + y, 0x1a2a3a);
    b.px(16, 10 + y, 0x2a6a8a); b.ell(8.5, 10 + y, 1, 0.7, 0xffa8c8, { line: 0, grp: bd, flat: 1 });
    return b.done();
  });
  const IC = G.IC;
  IC.pet_grub = (p) => { p.el(8, 9, 6.5, 5, '#5cc84a').el(8, 8, 3, 3, '#ffffff').el(8.5, 8.3, 1.3, 1.5, '#1a1a2a').ln(6, 4, 5, 1, '#3e9a32').p(5, 1, '#ff6af0').r(4, 14, 3, 1, '#3e9a32').r(10, 14, 3, 1, '#3e9a32'); };
  IC.pet_jelly = (p) => { p.el(8, 9, 7, 6, '#e090f0').r(1, 9, 14, 6, '#e090f0').r(3, 6, 3, 1, '#fff0ff').el(5.5, 9, 1.4, 1.8, '#2a1a3a').el(10.5, 9, 1.4, 1.8, '#2a1a3a').el(8, 12, 2, 1.3, '#9a4ac0'); };
  IC.pet_mech = (p) => { p.r(2, 3, 12, 10, '#8a94a4').r(2, 3, 12, 1, '#c8d0dc').r(4, 6, 8, 3, '#1a2a3a').r(6, 7, 4, 1, '#4ad8d0').r(4, 13, 3, 2, '#4a5060').r(9, 13, 3, 2, '#4a5060').r(7, 0, 2, 3, '#4a5060').p(7, 0, '#ff6a6a'); };
  IC.pet_eye = (p) => { p.el(8, 8, 5.5, 5.5, '#b080f0').el(8, 8, 4, 4, '#fff8ff').el(8, 8, 2.2, 2.2, '#e84a8a').el(8, 8, 1, 1, '#1a0a1a').r(0, 5, 3, 2, '#8a6ad8').r(13, 5, 3, 2, '#8a6ad8'); };
  IC.pet_fluff = (p) => { p.el(8, 9.5, 6.5, 5.5, '#ffe680').el(3, 9, 1.6, 1.6, '#ffe680').el(13, 9, 1.6, 1.6, '#ffe680').r(6, 8, 1, 2, '#2a1e2a').r(10, 8, 1, 2, '#2a1e2a').r(4, 11, 2, 1, '#ffa0b4').r(11, 11, 2, 1, '#ffa0b4').ln(8, 4, 8, 1, '#c89a40').el(8, 1.5, 1.4, 1.4, '#fff4b0'); };
  IC.pet_bubble = (p) => { p.el(9, 9, 6, 4.8, '#8ad8f0').el(9, 11, 4, 1.6, '#e0f8ff').r(1, 6, 2, 6, '#4aa8d0').el(11.5, 8, 1.8, 2, '#ffffff').r(12, 8, 1, 2, '#1a2a3a').el(13, 2, 1, 1, '#ff9ad0'); };
  IC.ui_paw = (p) => { p.el(8, 10.5, 4, 3.5, '#f08aa8').el(3.5, 6.5, 1.8, 2.2, '#f08aa8').el(6.5, 3.8, 1.8, 2.2, '#f08aa8').el(9.5, 3.8, 1.8, 2.2, '#f08aa8').el(12.5, 6.5, 1.8, 2.2, '#f08aa8').el(7, 9.5, 1.5, 1, '#ffd0dc'); };

  // 画一只伙伴的一帧（世界坐标里的画布），skin = { hue, sat }，闪光的再偏一个色
  const tintC = new Map();
  function tinted(s, hue, sat) {
    if (!hue && !sat) return s;
    const key = s; let m = tintC.get(key); if (!m) { m = new Map(); tintC.set(key, m); }
    const k2 = hue + ',' + sat; let c = m.get(k2);
    if (!c) { c = G.mk(s.width, s.height); const g = c.getContext('2d'); g.filter = 'hue-rotate(' + (hue || 0) + 'deg) saturate(' + (sat || 1) + ')'; g.drawImage(s, 0, 0); c.hd = s.hd; m.set(k2, c); }
    return c;
  }
  function frameOf(sp, f) { return OWN[sp] ? OWN[sp][f] : AL().SPR[sp][f]; }
  const skinOf = (p) => { const pk = (S.save.pet.skin || {})[p.id], sk = pk && PACKS[pk] && PACKS[pk].skins && PACKS[pk].skins[p.sp]; let hue = sk ? sk.hue : 0, sat = sk ? sk.sat : 0; if (p.sh) { hue = (hue || 0) + 150; sat = (sat || 1) * 1.15; } return [hue, sat]; };

  /* ================= 存档 ================= */
  function ps() {
    const s = S.save; if (!s.pet) s.pet = { list: [], nid: 1, dex: {}, skin: {}, got: 0 };
    return s.pet;
  }
  PT.data = ps;
  const MAX = 8, MAXF = 3;
  // 能住几只：一开始 2 只，每盖一个伙伴窝多 1 只（最多 8 只）。已经有的伙伴不会因此离开
  const cap = () => Math.min(MAX, 2 + (BI.BD ? BI.BD.huts() : MAX));
  PT.cap = cap;
  const rt = new Map(); // 运行时：位置、动作
  const st = (p) => { let r = rt.get(p.id); if (!r) { const m = S.me; r = { x: m.x + (rnd() - 0.5), y: m.y + 0.6, vx: 0, vy: 0, dir: 1, t: rnd() * 9, ph: 0, cd: 2 + rnd() * 3, act: null, atkCd: 0, hop: 0, emo: null, flash: 0, trail: 0 }; rt.set(p.id, r); } return r; };
  const xpNeed = (lv) => 6 + lv * 6;
  function gainXp(p, n) {
    p.xp = (p.xp || 0) + n;
    while (p.lv < 10 && p.xp >= xpNeed(p.lv)) { p.xp -= xpNeed(p.lv); p.lv++; const r = st(p); r.hop = 0.5; game.fx('spark', r.x, r.y - 0.6, 12, '#ffe070'); A.play('star'); float(p, plain(p.nm) + ' Lv' + p.lv + '！', '#ffe070'); }
  }
  function float(p, text, col) { const r = st(p); S.floats.push({ text: plain(text), col: col || '#fff', x: r.x, y: r.y - 1.4, t: 0 }); }
  function emote(r, c, life) { r.emo = { c, t: 0, life: life || 1 }; }
  const NAMES = { grub: ['豆豆', '小豆', '绿绿', '蹦蹦'], jelly: ['果果', '冻冻', '啵啵', '软软'], mech: ['铁蛋', '小钢', '螺丝', '咔咔'], eye: ['眨眨', '圆圆', '哨哨', '亮亮'], fluff: ['毛毛', '球球', '星星', '绒绒'], bubble: ['泡泡', '咕咕', '蓝蓝', '鳍鳍'] };
  function mk(sp) {
    const d = ps(), used = new Set(d.list.map((p) => p.nm)), pool = NAMES[sp].filter((n) => !used.has(n));
    const p = { id: d.nid++, sp, nm: pool.length ? pool[Math.floor(rnd() * pool.length)] : SP[sp].n, lv: 1, xp: 0, love: 0, mode: 'follow', tr: Math.floor(rnd() * TRAITS.length), sh: rnd() < 1 / 16 ? 1 : 0, hat: '', bag: {}, fed: 0, fedDay: -1, born: S.t.day };
    if (d.list.filter((q) => q.mode === 'follow').length >= MAXF) p.mode = 'rest';
    d.list.push(p); d.dex[sp] = 2; d.got = (d.got || 0) + 1;
    return p;
  }
  // 收编：外星围城里打残的外星虫（siege.js 调用），返回 true = 成了伙伴
  PT.tame = function (sp, x, y) {
    if (!SP[sp] || !S.save) return false;
    const d = ps(); if (d.list.length >= cap()) { U().toast(d.list.length >= MAX ? '伙伴已经满 ' + MAX + ' 只了，这只变成了炮塔' : '伙伴窝住满了！再盖一个伙伴窝就能多收一只（这只先变成了炮塔）'); return false; }
    const p = mk(sp), r = st(p); r.x = x; r.y = y; r.hop = 0.6; emote(r, 'heart', 1.6);
    setTimeout(() => { if (p.sh) banner('闪光的' + SP[sp].n + '！', '十六只里才有一只', 'won'); else U().toast(plain(p.nm) + '（' + SP[sp].n + '）成了你的伙伴！点右上角的爪子看看它'); }, 1600);
    game.stat && game.stat('tame'); game.touch(); U().hud();
    return true;
  };

  /* ================= 野生的治愈型伙伴：喂果子就跟你走 ================= */
  const wild = []; PT.wild = wild;
  const EDIBLE = (id) => { const t = D.ITEMS[id] && D.ITEMS[id].t; return t === 'fruit' || t === 'crop' || id === 'mush'; };
  function foodSlot() { const inv = S.save.inv, sel = inv[S.save.sel]; if (sel && EDIBLE(sel.id)) return S.save.sel; return inv.findIndex((it) => it && EDIBLE(it.id)); }
  function eat() { const i = foodSlot(); if (i < 0) return null; const it = S.save.inv[i], id = it.id; it.n--; if (!it.n) S.save.inv[i] = null; return id; }
  let wildT = 3;
  function wildTick(dt) {
    const t = S.t, room = S.island; if (!room || !isle()) return;
    for (let i = wild.length - 1; i >= 0; i--) {
      const w = wild[i]; w.t += dt; w.ph += dt * 6;
      const away = Math.hypot(w.x - S.me.x, w.y - S.me.y);
      if ((w.sp === 'fluff' && (t.hour < 7 || t.hour >= 19)) || (w.sp === 'bubble' && (t.hour < 14 || t.hour >= 21)) || (away > 26 && w.t > 30)) { if (away > 12) wild.splice(i, 1); continue; }
      // 溜达：走走停停；你靠近时停下来看你
      if (away < 3) { w.vx *= 0.8; w.vy *= 0.8; w.dir = S.me.x < w.x ? -1 : 1; }
      else if ((w.wt -= dt) <= 0) { w.wt = 1.5 + rnd() * 3; const a = rnd() * PI * 2, sp = rnd() < 0.4 ? 0 : 0.9; w.vx = Math.cos(a) * sp; w.vy = Math.sin(a) * sp * 0.7; }
      const nx = w.x + w.vx * dt, ny = w.y + w.vy * dt;
      if (okSpot(w.sp, nx, ny)) { w.x = nx; w.y = ny; if (Math.abs(w.vx) > 0.1) w.dir = w.vx < 0 ? -1 : 1; } else { w.vx = -w.vx; w.vy = -w.vy; }
      if (w.emo && (w.emo.t += dt) > w.emo.life) w.emo = null; if (w.hop > 0) w.hop -= dt;
    }
    if ((wildT -= dt) > 0) return; wildT = 6;
    if (U().blocking() || ps().list.length >= cap()) return;
    for (const sp of ['fluff', 'bubble']) {
      if (wild.some((w) => w.sp === sp)) continue;
      if (sp === 'fluff' && (t.hour < 8 || t.hour >= 18)) continue;
      if (sp === 'bubble' && (t.hour < 15 || t.hour >= 20)) continue;
      if (ps().list.filter((p) => p.sp === sp).length >= 2) continue; // 每种最多两只
      for (let k = 0; k < 40; k++) {
        const a = rnd() * PI * 2, r = 8 + rnd() * 6, x = S.me.x + Math.cos(a) * r, y = S.me.y + Math.sin(a) * r * 0.8;
        if (!okSpot(sp, x, y)) continue;
        wild.push({ sp, x, y, vx: 0, vy: 0, dir: 1, t: 0, ph: rnd() * 4, wt: 0, fed: 0, hop: 0, emo: null });
        if (!ps().dex[sp]) ps().dex[sp] = 1;
        break;
      }
    }
  }
  const nearWater = (x, y) => { const room = S.island; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (W.isWater(W.gAt(room, Math.floor(x) + dx, Math.floor(y) + dy))) return true; return false; };
  function okSpot(sp, x, y) {
    const room = S.island, gx = Math.floor(x), gy = Math.floor(y);
    if (gx < 2 || gy < 2 || gx >= room.W - 2 || gy >= room.H - 2) return false;
    const g = W.gAt(room, gx, gy);
    if (sp === 'bubble') return nearWater(x, y) && !W.solidAt(room, gx, gy, S.t);
    return !W.isWater(g) && g !== W.G.VOID && !W.solidAt(room, gx, gy, S.t) && !(room.block && room.block[gy * room.S + gx]);
  }
  function feedWild(w) {
    const id = eat();
    if (!id) { U().toast(SP[w.sp].n + '想吃果子（摇树、收菜都能拿到）'); emote(w, '?', 1); A.play('err'); return; }
    w.fed++; w.hop = 0.35; emote(w, 'heart', 1.2); A.play('pick'); game.fx('spark', w.x, w.y - 0.5, 6, '#ffb0c8'); game.swing('ui_glove', 0.25);
    game.float('-1 ' + D.ITEMS[id].n, '#ffe0e8');
    if (w.fed >= SP[w.sp].wild) {
      wild.splice(wild.indexOf(w), 1);
      const p = mk(w.sp), r = st(p); r.x = w.x; r.y = w.y; r.hop = 0.6; emote(r, 'heart', 2);
      A.play('fanfare'); banner(p.sh ? '闪光的' + SP[w.sp].n + '！' : SP[w.sp].n + '跟你走了！', plain(p.nm) + ' · ' + SP[w.sp].jn + '：' + SP[w.sp].jd, 'won');
      game.stat && game.stat('tame'); game.touch(); U().hud();
    } else U().toast(SP[w.sp].n + '吃得很开心（再喂 ' + (SP[w.sp].wild - w.fed) + ' 次）');
  }

  /* ================= 每只伙伴的动作 ================= */
  function trail() { // 主角走过的路：跟随的伙伴排成一串
    const m = S.me, tr = PT._tr || (PT._tr = []), l = tr[tr.length - 1];
    if (!l || Math.hypot(l[0] - m.x, l[1] - m.y) > 0.35) { tr.push([m.x, m.y]); if (tr.length > 40) tr.shift(); }
    return tr;
  }
  const spd = (p) => (SP[p.sp].fly ? 5.4 : 5) * (1 + p.lv * 0.03);
  function moveTo(p, r, tx, ty, dt, sp) {
    const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
    if (d < 0.08) { r.vx *= 0.7; r.vy *= 0.7; return d; }
    const k = Math.min(1, d * 1.6), vx = (dx / d) * sp * k, vy = (dy / d) * sp * k, a = Math.min(1, dt * 10);
    r.vx += (vx - r.vx) * a; r.vy += (vy - r.vy) * a; r.x += r.vx * dt; r.y += r.vy * dt;
    if (Math.abs(r.vx) > 0.15) r.dir = r.vx < 0 ? -1 : 1;
    return d;
  }
  const jobOf = (p) => SP[p.sp].job;
  const workR = 5;
  function find(p, fn) { // 以干活的那一格为中心找最近的目标
    const room = S.island, t = S.t, cx = Math.floor(p.hx), cy = Math.floor(p.hy); let best = null, bd = 1e9;
    for (let y = cy - workR; y <= cy + workR; y++) for (let x = cx - workR; x <= cx + workR; x++) {
      if (x < 1 || y < 1 || x >= room.W - 1 || y >= room.H - 1) continue;
      const o = W.objAt(room, x, y, t); if (!o || !fn(o, x, y)) continue;
      const d = Math.hypot(x - cx, y - cy); if (d <= workR + 0.5 && d < bd) { bd = d; best = { x, y, o }; }
    }
    return best;
  }
  function bagAdd(p, id, n) { p.bag[id] = (p.bag[id] || 0) + (n || 1); }
  const GATHER = { weed: 'weed', twig: 'branch', pebble: 'stone', mush: 'mush' };
  function pickJob(p) {
    const t = S.t, j = jobOf(p);
    if (j === 'farm') return find(p, (o) => o.k === 'crop' && o.wd !== t.day && W.cropStage(o, t.gm) < 3);
    if (j === 'gather') return find(p, (o) => !!GATHER[o.k] || o.k === 'shell');
    if (j === 'clear') return find(p, (o) => o.k === 'cut' || o.k === 'rub');
    if (j === 'grow') return find(p, (o) => o.k === 'crop' && o.gb !== t.day && W.cropStage(o, t.gm) < 3);
    if (j === 'fish') return p.fishDay !== t.day && nearWater(p.hx, p.hy) ? { x: Math.floor(p.hx), y: Math.floor(p.hy), o: null, fish: 1 } : null;
    return null;
  }
  function doJob(p, r, tg) {
    const room = S.island, t = S.t, j = jobOf(p), o = W.objAt(room, tg.x, tg.y, t); let ok = false;
    if (j === 'farm' && o && o.k === 'crop' && o.wd !== t.day) { game.setObj(room, tg.x, tg.y, Object.assign({}, o, { wd: t.day, b: (o.b || 0) + 1 })); game.fx('drop', tg.x + 0.5, tg.y + 0.2, 8, '#88c8f0'); A.play('water', { em: 'subtle' }); ok = true; }
    else if (j === 'gather' && o && (GATHER[o.k] || o.k === 'shell')) { game.removeObj(room, tg.x, tg.y); bagAdd(p, o.k === 'shell' ? o.v : GATHER[o.k]); if (o.k === 'weed' && game.cleared) game.cleared(); A.play('pick', { em: 'subtle' }); game.fx('puff', tg.x + 0.5, tg.y + 0.5, 4, '#e8f4d0'); ok = true; }
    else if (j === 'clear' && o && (o.k === 'cut' || o.k === 'rub')) {
      game.removeObj(room, tg.x, tg.y);
      if (o.k === 'cut') { bagAdd(p, 'root', o.old ? 2 : 1); bagAdd(p, 'wood', 1); game.stat && game.stat('root'); } else { bagAdd(p, 'rubble', 2); if (rnd() < 0.4) bagAdd(p, 'stone', 1); }
      if (game.cleared) game.cleared();
      A.play('crunch', { em: 'subtle' }); R().shake(0.6); game.fx('dust', tg.x + 0.5, tg.y + 0.5, 10, '#b8a890'); ok = true;
    } else if (j === 'grow' && o && o.k === 'crop' && o.gb !== t.day) {
      const need = D.CROPS[o.v].days * 1440; game.setObj(room, tg.x, tg.y, Object.assign({}, o, { gb: t.day, p: o.p - need * 0.25 }));
      game.fx('spark', tg.x + 0.5, tg.y + 0.3, 8, '#fff4b0'); A.play('star', { em: 'subtle' }); ok = true;
    } else if (j === 'fish' && tg.fish) {
      const pool = D.FISH.filter((f) => f[3] === 'river' || f[3] === 'sea' || f[3] === 'pond').filter((f) => f[2] <= 600), fsh = pool.length ? pool[Math.floor(rnd() * pool.length)] : D.FISH[0];
      if (D.ITEMS[fsh[0]]) bagAdd(p, fsh[0]); p.fishDay = t.day; game.fx('drop', r.x, r.y - 0.3, 8, '#88c8f0'); A.play('splash', { em: 'subtle' }); ok = true;
    }
    if (ok) { gainXp(p, 1); r.hop = 0.3; game.touch(); }
  }
  // 打架：跟着你的伙伴会去打附近的外星虫
  function fight(p, r, dt) {
    const al = AL(), m = S.me; if (!al.isle() || al.arc()) return false;
    let best = null, bd = 5.5;
    for (const a of al.foes) { if (a.rise > 0 || a.cap || a.dead) continue; const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < bd) { bd = d; best = a; } }
    if (!best) return false;
    const tr = TRAITS[p.tr][0], dmg = (1.2 + p.lv * 0.35) * (tr === '好斗' ? 1.4 : tr === '胆小' ? 0.6 : 1), K = al.KIND[best.k];
    const ranged = p.sp === 'eye' || p.sp === 'bubble', reach = ranged ? 4 : 0.7 + K.r;
    const d = Math.hypot(best.x - r.x, best.y - r.y);
    if (d > reach) moveTo(p, r, best.x - (best.x - r.x) / (d || 1) * (reach - 0.2), best.y - (best.y - r.y) / (d || 1) * (reach - 0.2), dt, spd(p) * 1.2);
    else { r.vx *= 0.8; r.vy *= 0.8; r.dir = best.x < r.x ? -1 : 1; }
    if ((r.atkCd -= dt) <= 0 && d <= reach + 0.2) {
      r.atkCd = (ranged ? 1.1 : 0.85) / (1 + p.lv * 0.05);
      if (p.sp === 'eye') al.shoot({ x: r.x, y: r.y - 0.9 }, best, best.y - 0.5, { dmg, col: '#ff8ad0', sp: 7, home: 1, life: 1.4 });
      else if (p.sp === 'bubble') { al.shoot({ x: r.x, y: r.y - 0.5 }, best, best.y - 0.5, { dmg: dmg * 0.6, col: '#a8e8ff', sp: 6, life: 1.2 }); best.slowT = Math.max(best.slowT || 0, 1.5); }
      else if (p.sp === 'fluff') { const h = Z.hero && Z.hero(); if (h && h.hp < h.max && (r.heal = (r.heal || 0) + 1) % 6 === 0) { h.hp++; game.fx('spark', m.x, m.y - 0.8, 8, '#ffe0f0'); float(p, '+1 ♥', '#ffb0c8'); } r.atkCd = 1; }
      else { Z.hurt(best, dmg * (p.sp === 'mech' ? 1.5 : 1), r, p.sp === 'mech' ? 6 : 2, 'pet'); r.lg = 0.15; r.lgx = (best.x - r.x) / (d || 1); if (p.sp === 'jelly') best.slowT = Math.max(best.slowT || 0, 1.2); }
      if (best.dead || best.hp <= 0) gainXp(p, 2);
    }
    return true;
  }
  function guard(p, r, dt) { // 守岛：在自己那一片打外星虫
    const al = AL(); if (!al.isle() || al.arc()) return false;
    let best = null, bd = 6.5;
    for (const a of al.foes) { if (a.rise > 0 || a.cap || a.dead) continue; const d = Math.hypot(a.x - p.hx, a.y - p.hy); if (d < bd) { bd = d; best = a; } }
    if (!best) return false;
    r.dir = best.x < r.x ? -1 : 1;
    if ((r.atkCd -= dt) <= 0) { r.atkCd = 1 / (1 + p.lv * 0.06); al.shoot({ x: r.x, y: r.y - 0.9 }, best, best.y - 0.5, { dmg: 1.4 + p.lv * 0.4, col: '#ff8ad0', sp: 7, home: 1, life: 1.6 }); A.play('laser', { em: 'subtle' }); }
    return true;
  }
  // 盖房子：附近有工地就跑过去敲（base.js 的建造模式放下的大件）
  function build(p, r, dt, cx, cy, rad) {
    const B = BI.BD; if (!B) return false;
    if ((r.bdT = (r.bdT || 0) - dt) <= 0) { r.bdT = 0.6; r.site = B.siteNear(cx, cy, rad); }
    const s = r.site; if (!s || !B.siteAt(s.x, s.y)) { r.site = null; return false; }
    const side = p.id % 2 ? -0.62 : 0.62, dd = moveTo(p, r, s.x + 0.5 + side, s.y + 0.85, dt, spd(p) * 1.1);
    if (dd < 0.3) {
      r.vx = r.vy = 0; r.dir = side > 0 ? -1 : 1;
      if ((r.hitT = (r.hitT || 0) - dt) <= 0) {
        r.hitT = 0.45; r.lg = 0.12; r.lgx = r.dir; r.hop = 0.16;
        if (rnd() < 0.5) A.play('bash', { em: 'subtle' });
        const tr0 = TRAITS[p.tr][0], k = 0.45 * (1 + p.lv * 0.06) * (tr0 === '勤快' ? 1.3 : tr0 === '爱睡' ? 0.8 : 1);
        if (B.work(s.x, s.y, k, 'pet')) { r.site = null; emote(r, 'heart', 1.2); gainXp(p, 3); }
      }
    } else if (!r.emo && rnd() < dt * 0.6) emote(r, '!', 0.5);
    return true;
  }
  let handT = 0;
  function tick(dt) {
    if (!S.started || !S.save) return;
    const d = ps(); if (!isle()) { PT._tr = null; return; }
    wildTick(dt);
    { const al = AL(); if (!d.hintTame && al.isle() && !al.arc() && al.foes.some((a) => !a.rise && !a.cap && !a.dead && al.capOk(a))) { d.hintTame = 1; banner('它没力气了！', '按行动键收编它（攻击键会打倒它）', 'warn'); } }
    const tr = trail(), m = S.me, t = S.t; let fi = 0;
    handT -= dt;
    for (const p of d.list) {
      const r = st(p); r.t += dt; if (r.hop > 0) r.hop -= dt; if (r.lg > 0) r.lg -= dt; if (r.flash > 0) r.flash -= dt;
      if (r.emo && (r.emo.t += dt) > r.emo.life) r.emo = null;
      const speed = Math.hypot(r.vx, r.vy); r.ph += dt * (2 + speed * 2.2);
      const sleepy = TRAITS[p.tr][0] === '爱睡' && t.hour >= 12 && t.hour < 14;
      if (p.mode === 'follow') {
        if (Math.hypot(r.x - m.x, r.y - m.y) > 11) { r.x = m.x - 0.8; r.y = m.y + 0.4; game.fx('puff', r.x, r.y, 5, '#e8f4d0'); }
        if (!fight(p, r, dt) && !build(p, r, dt, m.x, m.y, 8)) {
          const back = (TRAITS[p.tr][0] === '黏人' ? 1 : 2) + fi * 2, pt = tr[Math.max(0, tr.length - 1 - back)] || [m.x, m.y];
          const dd = Math.hypot(pt[0] - r.x, pt[1] - r.y);
          if (dd > 0.5 || Math.hypot(r.x - m.x, r.y - m.y) > 1.6 + fi * 0.9) moveTo(p, r, pt[0] + (fi % 2 ? 0.3 : -0.3), pt[1] + 0.15, dt, Math.max(spd(p), Math.hypot(m.vx || 0, m.vy || 0) * 1.05));
          else { r.vx *= 0.85; r.vy *= 0.85; if (rnd() < dt * 0.3) r.dir = m.x < r.x ? -1 : 1; }
        }
        fi++;
      } else if (p.mode === 'work') {
        if (jobOf(p) === 'guard' && guard(p, r, dt)) { moveTo(p, r, p.hx, p.hy, dt, 2); continue; }
        if (sleepy) { moveTo(p, r, p.hx, p.hy, dt, 1.5); if (!r.emo) emote(r, 'z', 2); continue; }
        if (build(p, r, dt, p.hx, p.hy, 9)) continue;
        if (r.act) {
          const a = r.act, dd = moveTo(p, r, a.x + 0.5 + (r.x < a.x + 0.5 ? -0.55 : 0.55), a.y + 0.7, dt, spd(p) * 0.7);
          if (dd < 0.2) { a.t += dt; r.vx = r.vy = 0; r.dir = a.x + 0.5 < r.x ? -1 : 1; if (a.t > (jobOf(p) === 'clear' ? 1.6 : 0.7)) { doJob(p, r, a); r.act = null; } else if ((r.hitT = (r.hitT || 0) - dt) <= 0) { r.hitT = 0.4; r.lg = 0.12; r.lgx = r.dir; } }
          if ((a.life -= dt) <= 0) r.act = null;
        } else {
          if ((r.cd -= dt) <= 0) {
            const tr0 = TRAITS[p.tr][0]; r.cd = (6 / (1 + p.lv * 0.08)) * (tr0 === '勤快' ? 0.7 : tr0 === '胆小' ? 0.85 : 1) * (0.8 + rnd() * 0.4);
            const tg = pickJob(p); if (tg) { r.act = { x: tg.x, y: tg.y, t: 0, life: 12, fish: tg.fish }; if (!tg.fish && !r.emo) emote(r, '!', 0.6); }
          }
          // 没活干：在那一片溜达
          if (!r.act) { if ((r.wt = (r.wt || 0) - dt) <= 0) { r.wt = 2 + rnd() * 3; r.wx = p.hx + (rnd() - 0.5) * 3; r.wy = p.hy + (rnd() - 0.5) * 2; } moveTo(p, r, r.wx, r.wy, dt, 1.4); }
        }
      } else { // 休息：有伙伴窝就回窝里睡，没有就在飞船舱旁边打盹
        const hl = BI.BD ? BI.BD.hutList() : [], hut = hl.length ? hl[d.list.filter((q) => q.mode === 'rest').indexOf(p) % hl.length] : null;
        const u = S.save.ufo, hx = hut ? hut.x + 0.5 : u && u.x != null ? u.x + 2.5 + (p.id % 3) : W.SPAWN.x, hy = hut ? hut.y + 1.05 : u && u.y != null ? u.y + 1.6 + Math.floor(p.id / 3) % 2 : W.SPAWN.y;
        moveTo(p, r, hx, hy, dt, 2); if (!r.emo && rnd() < dt * 0.2) emote(r, 'z', 2.2);
      }
      // 篮子：你走过来就塞给你
      const n = Object.keys(p.bag).length;
      if (n && handT <= 0 && Math.hypot(r.x - m.x, r.y - m.y) < 2.4 && !U().blocking()) { handT = 0.25; handOver(p); }
    }
  }
  function handOver(p, quiet) {
    const r = st(p); let got = 0;
    for (const id of Object.keys(p.bag)) { const n = p.bag[id]; const left = game.add(id, n); const k = n - left; if (k) { got += k; game.float('+' + k + ' ' + D.ITEMS[id].n, '#fff4c8'); } if (left) p.bag[id] = left; else delete p.bag[id]; }
    if (got) { r.hop = 0.35; if (!quiet) emote(r, 'heart', 1); A.play('pick'); game.touch(); U().hud(); }
    else if (!quiet) U().toast('背包满了，' + plain(p.nm) + '先帮你拿着');
    return got;
  }
  PT.handOver = handOver;

  /* ================= 行动键：摸摸 / 喂 / 派活 ================= */
  function petFront() {
    const f = game.front(), c = { x: f.x + 0.5, y: f.y + 0.6 }, m = S.me; let best = null, bd = 1.05;
    for (const p of ps().list) { const r = st(p), d = Math.min(Math.hypot(r.x - c.x, r.y - c.y), Math.hypot(r.x - m.x, r.y - m.y) - 0.2); if (d < bd) { bd = d; best = p; } }
    return best;
  }
  function wildFront() {
    const f = game.front(), c = { x: f.x + 0.5, y: f.y + 0.6 }, m = S.me; let best = null, bd = 1.3;
    for (const w of wild) { const d = Math.min(Math.hypot(w.x - c.x, w.y - c.y), Math.hypot(w.x - m.x, w.y - m.y) - 0.2); if (d < bd) { bd = d; best = w; } }
    return best;
  }
  const xa0 = BI.X.actInfo;
  BI.X.actInfo = function () {
    const md = game.mode && game.mode();
    if (S.started && S.save && isle() && md !== 'atk' && md !== 'tame' && !S.carry && !S.fishing) {
      const A_ = game.A_, w = wildFront();
      if (w) return A_('pet', foodSlot() >= 0 ? '喂' + SP[w.sp].n + '吃果子' : SP[w.sp].n + '想吃果子', foodSlot() >= 0 ? S.save.inv[foodSlot()].id : 'pet_' + w.sp, () => feedWild(w), { dim: foodSlot() < 0 ? 1 : 0 });
      const p = petFront();
      if (p) return A_('pet', '和' + plain(p.nm) + '玩', 'pet_' + p.sp, () => petMenu(p));
    }
    return xa0.apply(this, arguments);
  };
  function feed(p) {
    const t = S.t; if (p.fedDay !== t.day) { p.fedDay = t.day; p.fed = 0; }
    if (p.fed >= 3) { U().toast(plain(p.nm) + '今天吃饱啦'); return; }
    const id = eat(); if (!id) { U().toast('背包里没有果子或蔬菜'); return; }
    p.fed++; const gain = TRAITS[p.tr][0] === '贪吃' ? 2 : 1, was = p.love; p.love = Math.min(10, p.love + gain); gainXp(p, 2);
    const r = st(p); r.hop = 0.4; emote(r, 'heart', 1.4); A.play('pick'); game.float('-1 ' + D.ITEMS[id].n, '#ffe0e8');
    const nh = HATS.find((hh) => hh.love > was && hh.love <= p.love); if (nh) U().toast('好感 ' + p.love + '：解锁了帽子「' + nh.n + '」');
    game.touch();
  }
  function petMenu(p) {
    const r = st(p), sp = SP[p.sp], here = { x: Math.floor(S.me.x), y: Math.floor(S.me.y - 0.1) };
    r.hop = 0.3; emote(r, 'heart', 1);
    const fol = ps().list.filter((q) => q.mode === 'follow' && q !== p).length;
    const opts = [
      { t: '喂果子', f: () => feed(p) },
      p.mode !== 'follow' ? { t: fol >= MAXF ? '跟着我（最多 ' + MAXF + ' 只）' : '跟着我', f: () => { if (fol >= MAXF) { U().toast('最多 ' + MAXF + ' 只一起跟着你'); return; } setMode(p, 'follow'); } } : null,
      { t: '就在这里' + sp.jn, f: () => setMode(p, 'work', here) },
      p.mode !== 'rest' ? { t: '回去休息', f: () => setMode(p, 'rest') } : null,
      { t: '算了', f: () => {} },
    ].filter(Boolean);
    U().dialog({ name: plain(p.nm) + ' · ' + sp.n + ' Lv' + p.lv, icon: 'pet_' + p.sp, text: line(p), options: opts });
  }
  function line(p) {
    const tr = TRAITS[p.tr][0], sp = SP[p.sp];
    const said = { 勤快: '今天也要好好干活！', 贪吃: '……有吃的吗？', 胆小: '你、你在就不怕了。', 好斗: '外星虫来几只我打几只！', 爱睡: '呼……再睡五分钟……', 黏人: '去哪儿都带上我嘛。' }[tr];
    return '（' + tr + '）' + said + ' 现在：' + (p.mode === 'follow' ? '跟着你' : p.mode === 'work' ? '在干活（' + sp.jn + '）' : '在休息') + '。好感 ' + p.love + '/10。';
  }
  function setMode(p, mode, at) {
    p.mode = mode; const r = st(p); r.act = null;
    if (mode === 'work' && game.stat) game.stat('petwork');
    if (at) { p.hx = at.x + 0.5; p.hy = at.y + 0.6; }
    r.hop = 0.35; emote(r, mode === 'work' ? '!' : mode === 'follow' ? 'heart' : 'z', 1);
    U().toast(plain(p.nm) + (mode === 'follow' ? '跟着你走' : mode === 'work' ? '在这里' + SP[p.sp].jn + '（周围 ' + workR + ' 格）' : BI.BD && BI.BD.huts() ? '回窝里睡觉了' : '回飞船舱旁边休息了'));
    game.touch(); U().hud();
  }
  PT.setMode = setMode; PT.feed = feed; PT.feedWild = feedWild; PT.petMenu = petMenu;

  /* ================= 画 ================= */
  const draw0 = P().draw;
  P().draw = function (push, list, halos, lights, clock) {
    draw0.apply(this, arguments);
    if (!S.save || !isle()) return;
    const dark = S.dark || 0, m = S.me;
    const one = (sp, x, y, dir, ph, o) => {
      const S0 = SP[sp], f = ((Math.floor(ph) % 4) + 4) % 4, fr0 = frameOf(sp, f), fr = tinted(fr0, o.hue, o.sat), X0 = x * T, Y0 = y * T;
      const hov = S0.fly ? 5 + Math.sin(ph * 0.8 + x) * 1.5 : 0, hop = o.hop > 0 ? Math.sin((o.hop / 0.4) * PI) * 4 : 0;
      push(G.misc.shadow, X0 - 8, Y0 - 5, Y0 - 1, 0.55);
      list.push({ z: Y0, fn: (g, cx, cy) => {
        const fx = Math.round(X0 - cx + (o.lg > 0 ? o.lgx * 3 : 0)), fy = Math.round(Y0 - cy - hov - hop);
        g.save(); g.translate(fx, fy); g.scale(dir < 0 ? -1 : 1, 1);
        g.drawImage(fr, -S0.w / 2, -S0.h, S0.w, S0.h);
        if (!OWN[sp]) { const al = AL(); g.drawImage(al.eyeSpr(sp, f, 0, 0, o.sleep ? 'b' : (Math.floor(o.t * 10 + x * 3) % 37 === 0 ? 'b' : 'n')), -S0.w / 2, -S0.h); }
        g.restore();
        if (o.hat) hat(g, o.hat, fx, fy - S0.h + 1, clock);
        if (o.sh && Math.floor(clock * 3 + x) % 5 === 0) { g.fillStyle = '#fffbe0'; g.fillRect(fx + 4, fy - S0.h, 1, 3); g.fillRect(fx + 3, fy - S0.h + 1, 3, 1); }
      } });
      if (o.sh) halos.push([X0, Y0 - S0.h / 2 - hov, 9, '255,240,170', 0.45, 1]);
      if (dark > 0.25) { halos.push([X0, Y0 - S0.h / 2 - hov, 8, hexRGB(S0.col), 0.65, 1]); lights.push([X0, Y0 - 6 - hov, 22, hexRGB(S0.col), 0.4, 0.8, 0]); }
      if (o.emo) list.push({ z: 1e6, fn: (g, cx, cy) => emoDraw(g, o.emo, X0 - cx, Y0 - cy - S0.h - hov - 6) });
    };
    for (const p of ps().list) {
      const r = st(p), [hue, sat] = skinOf(p);
      if (Math.abs(r.x - m.x) > 22 || Math.abs(r.y - m.y) > 16) continue;
      one(p.sp, r.x, r.y, r.dir, r.ph, { hue, sat, hop: r.hop, lg: r.lg, lgx: r.lgx, hat: p.hat, sh: p.sh, emo: r.emo, t: r.t, sleep: r.emo && r.emo.c === 'z' });
      if (Object.keys(p.bag).length) list.push({ z: r.y * T + 1, fn: (g, cx, cy) => { const x = Math.round(r.x * T - cx) + 5, y = Math.round(r.y * T - cy) - 7; g.fillStyle = '#8a5a2a'; g.fillRect(x, y, 6, 4); g.fillStyle = '#c8904a'; g.fillRect(x, y, 6, 1); g.fillStyle = '#ffe070'; g.fillRect(x + 2, y - 1, 2, 1); } });
    }
    for (const w of wild) {
      one(w.sp, w.x, w.y, w.dir, w.ph, { hop: w.hop, emo: w.emo, t: w.t });
      if (w.fed) list.push({ z: 1e6, fn: (g, cx, cy) => { const n = SP[w.sp].wild, x0 = Math.round(w.x * T - cx) - n * 3, y0 = Math.round(w.y * T - cy) - SP[w.sp].h - 12; for (let i = 0; i < n; i++) { g.fillStyle = i < w.fed ? '#ff8ab0' : 'rgba(255,255,255,0.5)'; g.fillRect(x0 + i * 6, y0, 4, 3); g.fillRect(x0 + i * 6 + 1, y0 + 3, 2, 1); } } });
      if (Math.floor(clock * 2) % 4 === 0 && w.sp === 'bubble' && rnd() < 0.2) game.fx('drop', w.x + 0.3, w.y - 0.6, 1, '#d8f4ff');
    }
  };
  function hexRGB(hx) { const n = parseInt(hx.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }
  function hat(g, id, x, y, clock) {
    const r = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
    if (id === 'leaf') { r('#3e9a32', 0, -4, 1, 3); r('#6fd65a', 1, -6, 4, 3); r('#9af080', 2, -6, 2, 1); }
    else if (id === 'bow') { r('#e84a7a', -4, -2, 3, 3); r('#e84a7a', 2, -2, 3, 3); r('#ff8ab0', -1, -1, 3, 2); r('#ffd0e0', -3, -2, 1, 1); }
    else if (id === 'straw') { r('#c8983a', -6, -1, 13, 2); r('#e8c060', -3, -4, 7, 3); r('#e84a4a', -3, -2, 7, 1); r('#fff0b0', -2, -4, 3, 1); }
    else if (id === 'crown') { r('#e8b020', -3, -3, 7, 3); r('#ffd84a', -3, -5, 1, 2); r('#ffd84a', 0, -6, 1, 3); r('#ffd84a', 3, -5, 1, 2); r('#ff4a7a', 0, -2, 1, 1); r('#fff4b0', -2, -3, 2, 1); }
    else if (id === 'sakura') { const c = '#ffb0d0'; r(c, -1, -5, 3, 1); r(c, -2, -4, 5, 2); r(c, -1, -2, 3, 1); r('#ffe070', 0, -4, 1, 1); r('#ffd8e8', -2, -4, 1, 1); }
  }
  function emoDraw(g, e, x, y) {
    const a = Math.min(1, (e.life - e.t) * 4), b = Math.round(-Math.min(1, e.t * 8) * 3 - Math.abs(Math.sin(e.t * 6)) * 1.5); x = Math.round(x); y = Math.round(y + b);
    g.globalAlpha = a;
    if (e.c === 'heart') { g.fillStyle = '#3a1a2a'; g.fillRect(x - 4, y - 3, 9, 6); g.fillRect(x - 2, y + 3, 5, 2); g.fillStyle = '#ff6a9a'; g.fillRect(x - 3, y - 2, 3, 3); g.fillRect(x + 1, y - 2, 3, 3); g.fillRect(x - 2, y + 1, 5, 2); g.fillRect(x, y + 3, 1, 1); g.fillStyle = '#ffd0e0'; g.fillRect(x - 2, y - 1, 1, 1); }
    else if (e.c === '!') { g.fillStyle = '#3a2a1a'; g.fillRect(x - 2, y - 5, 4, 11); g.fillStyle = '#ffe070'; g.fillRect(x - 1, y - 4, 2, 6); g.fillRect(x - 1, y + 3, 2, 2); }
    else if (e.c === '?') { g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 4, 4, 1); g.fillRect(x + 1, y - 3, 1, 2); g.fillRect(x, y - 1, 1, 2); g.fillRect(x, y + 2, 1, 1); }
    else if (e.c === 'z') { const k = Math.floor(e.t * 2) % 3; g.fillStyle = '#d8e8ff'; for (let i = 0; i <= k; i++) { const zx = x + i * 3, zy = y - i * 4; g.fillRect(zx, zy, 3, 1); g.fillRect(zx + 1, zy + 1, 1, 1); g.fillRect(zx, zy + 2, 3, 1); } }
    g.globalAlpha = 1;
  }

  /* ================= 每帧 ================= */
  const fr0 = P().frame;
  P().frame = function (dt) { fr0.apply(this, arguments); if (S.save && !U().blocking()) tick(Math.min(dt, 0.05)); };
  const start0 = game.start;
  game.start = function () { rt.clear(); wild.length = 0; PT._tr = null; const r = start0.apply(this, arguments); ps(); return r; };

  /* ================= 伙伴窗口 ================= */
  const sprURL = new Map();
  function petURL(sp, hue, sat, hatId) {
    const key = sp + hue + ',' + sat + hatId; let u = sprURL.get(key); if (u) return u;
    const S0 = SP[sp], c = G.mk(56, 64), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(2, 2); // 两倍大，像素不糊
    g.drawImage(tinted(frameOf(sp, 0), hue, sat), 14 - S0.w / 2, 31 - S0.h, S0.w, S0.h);
    if (!OWN[sp]) g.drawImage(AL().eyeSpr(sp, 0, 0, 0, 'n'), 14 - S0.w / 2, 31 - S0.h);
    if (hatId) hat(g, hatId, 14, 31 - S0.h + 1, 0);
    u = c.toDataURL(); sprURL.set(key, u); return u;
  }
  function openPets(tab) {
    const K = U().kit(), { h, ic, btn, sec, tabs, win, state } = K;
    if (tab != null) state.petTab = tab;
    const body = h('div', { class: 'wbody' });
    const img = (sp, hue, sat, hatId, cls) => h('img', { class: 'petimg ' + (cls || ''), src: petURL(sp, hue || 0, sat || 0, hatId || ''), alt: '' });
    const draw = () => {
      const d = ps(), tb = state.petTab || 0, out = [tabs(['我的伙伴 ' + d.list.length + '/' + cap(), '图鉴', '装扮'], tb, (i) => { state.petTab = i; draw(); })];
      if (tb === 0) {
        if (!d.list.length) out.push(h('div', { class: 'pethint' }, h('b', null, '还没有伙伴'), h('div', { class: 'dim' }, '· 外星围城时把外星虫打到残血（血条变青色），按行动键收编。'), h('div', { class: 'dim' }, '· 白天草地上的毛毛星、傍晚水边的泡泡鱼，喂果子就会跟你走。')));
        const hearts = (n) => h('span', { class: 'hearts' }, '♥'.repeat(Math.ceil(n / 2)), h('i', null, '♥'.repeat(5 - Math.ceil(n / 2))));
        const bagTxt = (p) => Object.keys(p.bag).map((id) => D.ITEMS[id].n + '×' + p.bag[id]).join('、');
        out.push(h('div', { class: 'list' }, d.list.map((p) => {
          const sp = SP[p.sp], [hue, sat] = skinOf(p), fol = d.list.filter((q) => q.mode === 'follow' && q !== p).length;
          const mode = (k, lbl) => btn(lbl, () => { if (k === 'follow' && fol >= MAXF) { U().toast('最多 ' + MAXF + ' 只一起跟着你'); return; } setMode(p, k, k === 'work' ? { x: Math.floor(S.me.x), y: Math.floor(S.me.y - 0.1) } : null); draw(); }, 'sm' + (p.mode === k ? ' on' : ''));
          return h('div', { class: 'lrow petrow' + (p.sh ? ' shiny' : '') }, img(p.sp, hue, sat, p.hat),
            h('div', { class: 'lname' }, h('b', null, plain(p.nm)), h('span', { class: 'dim sm' }, ' ' + sp.n + ' Lv' + p.lv + (p.sh ? ' ✦闪光' : '')),
              h('div', { class: 'dim sm' }, TRAITS[p.tr][0] + '：' + TRAITS[p.tr][1] + ' · 会' + sp.jn), hearts(p.love),
              bagTxt(p) ? h('div', { class: 'sm petbag' }, '篮子里：' + bagTxt(p)) : null,
              h('div', { class: 'petbtns' }, mode('follow', '跟着我'), mode('work', '在我这里' + sp.jn), mode('rest', '休息'), bagTxt(p) ? btn('收下', () => { handOver(p, 1); draw(); }, 'sm') : null)));
        })));
        out.push(h('div', { class: 'dim sm' }, '「在我这里干活」= 以你现在站的地方为中心，周围 ' + workR + ' 格。跟着你的伙伴会一起打外星虫，最多 ' + MAXF + ' 只。'));
      } else if (tb === 1) {
        out.push(h('div', { class: 'dexgrid' }, Object.keys(SP).map((k) => { const sp = SP[k], has = d.dex[k] === 2, seen = !!d.dex[k];
          return h('div', { class: 'dexcard' + (has ? ' has' : '') }, img(k, 0, 0, '', has ? '' : seen ? 'seen' : 'unk'), h('b', null, has || seen ? sp.n : '？？？'), h('div', { class: 'dim sm' }, has ? sp.jn + '：' + sp.jd : seen ? sp.how : '还没遇见过'), has ? h('div', { class: 'sm' }, sp.d) : null); })));
        out.push(h('div', { class: 'dim sm' }, '图鉴 ' + Object.keys(SP).filter((k) => d.dex[k] === 2).length + '/' + Object.keys(SP).length + ' · 每只都有可能是稀有的「闪光」配色（十六只里一只）'));
      } else {
        if (!d.list.length) out.push(h('div', { class: 'dim' }, '先有伙伴，才能打扮它。'));
        for (const p of d.list) {
          const [hue, sat] = skinOf(p);
          out.push(h('div', { class: 'lrow petrow' }, img(p.sp, hue, sat, p.hat), h('div', { class: 'lname' }, h('b', null, plain(p.nm)), h('div', { class: 'petbtns' },
            btn('不戴', () => { p.hat = ''; game.touch(); draw(); }, 'sm' + (!p.hat ? ' on' : '')),
            HATS.map((hh) => btn(hh.love > p.love ? '♥' + hh.love + ' ' + hh.n : hh.n, () => { if (hh.love > p.love) { U().toast('好感到 ' + hh.love + ' 才能戴'); return; } p.hat = hh.id; game.touch(); draw(); }, 'sm' + (p.hat === hh.id ? ' on' : '') + (hh.love > p.love ? ' lock' : ''))),
            Object.values(PACKS).filter((pk) => pk.skins && pk.skins[p.sp]).map((pk) => btn((S.save.pet.skin[p.id] === pk.id ? '✓ ' : '') + pk.n + '配色', () => { const sk = S.save.pet.skin; sk[p.id] = sk[p.id] === pk.id ? '' : pk.id; game.touch(); draw(); }, 'sm'))))));
        }
        out.push(h('div', { class: 'dim sm' }, '帽子和配色只是好看，不影响能力。季节和联动的装扮包会出现在这里。'));
      }
      body.replaceChildren(...out);
    };
    win('@ui_paw 外星伙伴', body, { refresh: draw }); draw();
  }
  U().ext.pets = openPets;
  PT.open = () => U().open('pets');

  /* ================= HUD：左边一排伙伴小头像（点开伙伴窗口） ================= */
  let hudKey = '';
  PT.hud = function () {
    if (!S.save) return; let el = document.getElementById('pets');
    if (!el) { el = document.createElement('button'); el.id = 'pets'; el.className = 'pill'; el.addEventListener('click', () => { A.play('ui'); U().toggle('pets'); }); const top = document.getElementById('topbtns'); (top ? top.parentNode : document.body).append(el); }
    const d = ps(), key = d.list.map((p) => p.sp + p.mode + (Object.keys(p.bag).length ? 'b' : '') + p.sh + p.hat).join() + '|' + wild.length + BI.lang;
    if (key === hudKey) return; hudKey = key;
    const K = U().kit(), { h, ic } = K;
    const faces = d.list.slice(0, 4).map((p) => { const [hue, sat] = skinOf(p); return h('img', { class: 'pf' + (p.mode === 'follow' ? ' fol' : p.mode === 'work' ? ' wk' : ''), src: petURL(p.sp, hue, sat, p.hat), alt: '' }); });
    const bag = d.list.some((p) => Object.keys(p.bag).length);
    el.replaceChildren(...[ic('ui_paw', 'sm'), ...(faces.length ? faces : [h('span', { class: 'pz' }, '伙伴 0')]), bag ? h('i', { class: 'pdot' }) : null].filter(Boolean));
  };
  const hud0 = U().hud;
  U().hud = function () { const r = hud0.apply(this, arguments); try { PT.hud(); } catch (e) { console.error(e); } return r; };
  const tick0 = U().tick;
  let ht = 0;
  U().tick = function (dt) { tick0.apply(this, arguments); if ((ht -= dt) <= 0) { ht = 0.5; try { PT.hud(); } catch (e) {} } };

  // 测试用
  PT.debug = { give: (sp) => { const p = mk(sp || 'grub'); return p; }, rt: (p) => st(p), wild: (sp, x, y) => { const w = { sp, x, y, vx: 0, vy: 0, dir: 1, t: 0, ph: 0, wt: 9, fed: 0, hop: 0, emo: null }; wild.push(w); return w; }, tick };

  /* ================= 英文 ================= */
  if (BI.I18N && BI.I18N.en) {
    const E = BI.I18N.en.exact;
    Object.assign(E, {
      '绿豆仔': 'Grub', '果冻怪': 'Jelly', '铁皮机甲': 'Tin Mech', '飞眼': 'Flying Eye', '毛毛星': 'Fluffstar', '泡泡鱼': 'Bubblefish',
      '浇水': 'Watering', '捡东西': 'Gathering', '开荒': 'Clearing', '守岛': 'Guarding', '催熟': 'Growing', '钓鱼': 'Fishing',
      '给附近没浇水的庄稼浇水': 'Waters dry crops nearby', '把附近的树枝、石子、杂草、蘑菇捡回来': 'Picks up twigs, pebbles, weeds and mushrooms nearby', '挖掉附近的树桩、扒开碎石堆': 'Digs out stumps and rubble nearby', '守着这一片，外星虫来了就开火': 'Guards this spot and shoots aliens', '附近的庄稼长得更快': 'Nearby crops grow faster', '每天叼一条鱼回来': 'Brings you a fish every day',
      '蹦蹦跳跳的小绿团，最爱给庄稼浇水。': 'A bouncy green blob that loves watering crops.', '软乎乎的，路过的小东西都会被它黏回来。': 'Squishy. Small things stick to it and come home.', '力气最大，专门开荒：树桩、碎石堆交给它。': 'The strongest. Leave stumps and rubble to it.', '晚上不睡觉的哨兵，射出会拐弯的光球。': 'A sentry that never sleeps. Fires homing orbs.', '跟着流星掉下来的小毛球。它待过的地方，庄稼长得飞快。': 'A fluffball that fell with a shooting star. Crops grow fast around it.', '傍晚在水边吐泡泡的小外星鱼，每天会叼一条鱼给你。': 'A little alien fish that blows bubbles by the water at dusk. Brings you a fish every day.',
      '外星围城时把它打到残血，按行动键收编': 'During an alien siege, knock it to low health and press Action to tame it', '白天在草地上溜达，喂它 3 次果子就会跟你走': 'Wanders the grass by day. Feed it fruit 3 times and it follows you', '下午到傍晚在水边，喂它 2 次果子就会跟你走': 'By the water in the afternoon and evening. Feed it fruit twice and it follows you',
      '勤快': 'Hardworking', '干活快一截': 'Works faster', '贪吃': 'Greedy', '喂一次涨两颗好感': 'Gains 2 love per meal', '胆小': 'Timid', '不爱打架，干活更专心': 'Avoids fights, focuses on work', '好斗': 'Feisty', '打架更狠': 'Hits harder', '爱睡': 'Sleepy', '中午会打个盹': 'Naps at noon', '黏人': 'Clingy', '跟着你时走得更近': 'Stays close when following',
      '小叶子': 'Little leaf', '蝴蝶结': 'Bow', '小草帽': 'Straw hat', '小皇冠': 'Tiny crown', '樱花发卡': 'Sakura clip', '樱花季': 'Sakura season',
      '喂果子': 'Feed fruit', '跟着我': 'Follow me', '回去休息': 'Go rest', '算了': 'Never mind', '休息': 'Rest', '收下': 'Take', '不戴': 'None', '图鉴': 'Dex', '装扮': 'Style',
      '外星伙伴': 'Alien buddies', '还没有伙伴': 'No buddies yet', '先有伙伴，才能打扮它。': 'Get a buddy first, then dress it up.', '还没遇见过': 'Not met yet', '？？？': '???',
      '· 外星围城时把外星虫打到残血（血条变青色），按行动键收编。': '· In an alien siege, knock an alien to low health (its bar turns teal) and press Action to tame it.', '· 白天草地上的毛毛星、傍晚水边的泡泡鱼，喂果子就会跟你走。': '· Fluffstars on the grass by day and Bubblefish by the water at dusk follow you if you feed them fruit.',
      '帽子和配色只是好看，不影响能力。季节和联动的装扮包会出现在这里。': 'Hats and colors are just for looks. Seasonal and collab style packs show up here.',
      '背包里没有果子或蔬菜': 'No fruit or veggies in your bag', '收编成功！': 'Tamed!', '挥一下': 'Swing', '攻击': 'Attack', '十六只里才有一只': 'Only one in sixteen',
    });
    const N = '(\\d[\\d,.]*)';
    BI.I18N.en.pat.unshift(
      ['我的伙伴 ' + N + '/' + N, 'My buddies $1/$2'], ['图鉴 ' + N + '/' + N + ' · 每只都有可能是稀有的「闪光」配色（十六只里一只）', 'Dex $1/$2 · Any buddy can be a rare "shiny" color (1 in 16)'],
      ['伙伴 ' + N, 'Buddies $1'], ['-' + N + ' (.+)', '-$1 $2'], ['和(.+)玩', 'Play with $1'], ['喂(.+)吃果子', 'Feed the $1 fruit'], ['(.+)想吃果子', 'The $1 wants fruit'], ['(.+)想吃果子（摇树、收菜都能拿到）', 'The $1 wants fruit (shake trees or harvest crops)'],
      ['(.+)吃得很开心（再喂 ' + N + ' 次）', 'The $1 loved it (feed $2 more)'], ['(.+)跟你走了！', 'The $1 is coming with you!'], ['闪光的(.+)！', 'A shiny $1!'],
      ['(.+) · (.+)：(.+)', '$1 · $2: $3'], ['(.+)（(.+)）成了你的伙伴！点右上角的爪子看看它', '$1 ($2) is your buddy now! Tap the paw at the top right'],
      ['伙伴已经满 ' + N + ' 只了，这只变成了炮塔', 'You already have $1 buddies, so this one became a tower'], ['伙伴窝住满了！再盖一个伙伴窝就能多收一只（这只先变成了炮塔）', 'Your huts are full! Build another buddy hut to take one more (this one became a tower for now)'], ['最多 ' + N + ' 只一起跟着你', 'Up to $1 buddies can follow you'], ['跟着我（最多 ' + N + ' 只）', 'Follow me (max $1)'],
      ['就在这里(.+)', 'Do $1 here'], ['在我这里(.+)', '$1 here'], ['(.+)今天吃饱啦', '$1 is full today'], ['好感 ' + N + '：解锁了帽子「(.+)」', 'Love $1: unlocked the "$2" hat'], ['好感到 ' + N + ' 才能戴', 'Needs love $1'],
      ['(.+)跟着你走', '$1 follows you'], ['(.+)在这里(.+)（周围 ' + N + ' 格）', '$1 is $2 here ($3 tiles around)'], ['(.+)回飞船舱旁边休息了', '$1 went to rest by the pod'], ['(.+)回窝里睡觉了', '$1 went home to its hut to sleep'],
      ['背包满了，(.+)先帮你拿着', 'Bag full. $1 will hold it for you'], ['篮子里：(.+)', 'Basket: $1'], ['(.+)：(.+) · 会(.+)', '$1: $2 · $3'], ['♥' + N + ' (.+)', '♥$1 $2'], ['(.+)配色', '$1 colors'],
      ['(.+) Lv' + N + '！', '$1 Lv$2!'], ['(.+) · (.+) Lv' + N, '$1 · $2 Lv$3'], [' (.+) Lv' + N + '( ✦闪光)?', ' $1 Lv$2$3'],
      ['（(.+)）(.+) 现在：(.+)。好感 ' + N + '/10。', '($1) $2 Now: $3. Love $4/10.'], ['在干活（(.+)）', 'working ($1)'],
      ['「在我这里干活」= 以你现在站的地方为中心，周围 ' + N + ' 格。跟着你的伙伴会一起打外星虫，最多 ' + N + ' 只。', '"Work here" = around where you stand now, $1 tiles. Following buddies fight aliens with you, up to $2.']
    );
    Object.assign(E, { '豆豆': 'Beanie', '小豆': 'Pip', '绿绿': 'Greenie', '蹦蹦': 'Boing', '果果': 'Jelly Bean', '冻冻': 'Wobble', '啵啵': 'Bloop', '软软': 'Squish', '铁蛋': 'Bolt', '小钢': 'Steely', '螺丝': 'Screwy', '咔咔': 'Clank', '眨眨': 'Blinky', '圆圆': 'Orby', '哨哨': 'Watcher', '亮亮': 'Glint', '毛毛': 'Fuzz', '球球': 'Puff', '星星': 'Twinkle', '绒绒': 'Fluff', '泡泡': 'Bubbles', '咕咕': 'Gurgle', '蓝蓝': 'Blue', '鳍鳍': 'Finn' });
    Object.assign(E, { '收编伙伴': 'Tame buddies', '打残的外星虫、喂果子的小毛球都能变成伙伴，派它们种地、开荒、守岛': 'Beaten-up aliens and fruit-fed fluffballs become buddies. Send them to farm, clear land and guard',
      '：攻击键——只打：外星虫、野兽、树、石头、树桩，没东西就空挥。打架时鼠标左键朝鼠标方向打。': ': Attack — only hits: aliens, beasts, trees, rocks, stumps; swings at air if nothing is there. In a fight, left-click attacks toward the mouse.',
      '：互动键——只用手：说话、捡、收获、种、喂伙伴、收编。': ': Interact — hands only: talk, pick up, harvest, plant, feed buddies, tame.', '：冲刺。': ': dash.',
      '：行动键——看面前是什么就做什么（附近有外星虫时只会打或收编，不会误种、误钓）：说话、捡东西、收获、浇水、摇树、砍树、敲石头、捕虫、钓鱼、进门、放下选中的东西。按住可以连着砍、敲、浇。': ': Action — does whatever fits what you face (near aliens it only attacks or tames, never plants or fishes by mistake): talk, pick up, harvest, water, shake, chop, break rocks, catch bugs, fish, open doors, place the selected item. Hold it to keep chopping, breaking or watering.',
      '它没力气了！': "It's worn out!", '按行动键收编它（攻击键会打倒它）': 'Press Action to tame it (Attack knocks it out)', '对着伙伴按 行动键，选「就在这里干活」——它会自己干': 'Press Action facing a buddy and pick "Work here" — it works on its own',
      '还有……最后那只绿豆仔说它不想打了，想跟着你！外星小怪，只要你对它好，就会变成伙伴。': "Also... that last grub says it doesn't want to fight. It wants to follow you! Be nice to little aliens and they become buddies.",
      '打残的外星虫按行动键就能收编；岛上还有不用打的小家伙，喂果子就跟你走。它们会帮你种地、开荒、守岛！': "Press Action on a beaten-up alien to tame it. Some little ones don't need a fight: feed them fruit and they follow you. Buddies farm, clear land and guard the island!",
      '跟着你': 'following you', '在休息': 'resting', '今天也要好好干活！': "Let's work hard today!", '……有吃的吗？': '...got any food?', '你、你在就不怕了。': "I-I'm not scared with you here.", '外星虫来几只我打几只！': "I'll fight as many aliens as come!", '呼……再睡五分钟……': 'Zzz... five more minutes...', '去哪儿都带上我嘛。': 'Take me everywhere!', ' ✦闪光': ' ✦Shiny' });
  }
})();
