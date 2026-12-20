/* 莓果岛 — 外星围城：打怪 · 升级 · 科技塔防 · 收编外星人当炮塔
   把已有的玩法串成一条线：
   - 砍树、敲石头、收菜、抓虫钓鱼、赶走狼和野猪，都给经验；升级时三选一能力卡（这一局 / 这座岛一直有效）
   - 外星人隔一阵从海滩的传送门登陆，一波波冲向飞船舱（基地）；手环自动开火，行动键近战，
     引力手套扔树和石头砸进怪堆（连锁照样算）
   - 科技塔（激光 / 冰冻 / 引力井 / 电网）用外星晶体在工作台「防御」页做；弹弓塔、荆棘陷阱、火把也打外星人
   - 招牌玩法：把外星人打到残血，用引力手套「收编」，它就地变成你的炮塔；放大手套能把炮塔临时放大
   - 收菜能回血（种菜变成补给）；冲分模式变成「3 分钟外星围城」，另有每日挑战（同一天大家的波次和卡一样） */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, S = BI.S, N = BI.N, game = BI.game, U = BI.U;
  const Z = (BI.Z = {}), T = 16, PI = Math.PI;
  const X = () => BI.X, M = () => BI.M, R = () => BI.R, P = () => BI.P;
  const $ = (id) => document.getElementById(id);
  const en = () => BI.lang === 'en';
  const plain = (s) => BI.plain(s);
  const banner = (a, b, c) => { if (X() && X().banner) X().banner(a, b, c); };
  const el = (tag, cls, kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids || []) if (k != null) e.append(typeof k === 'string' ? document.createTextNode(plain(k)) : k); return e; };
  const icon = (id, cls) => { const im = document.createElement('img'); im.className = 'ic ' + (cls || ''); im.alt = ''; im.draggable = false; im.src = G.iconURL(id); return im; };
  // 随机数：每日挑战用同一个种子，大家碰到的外星人和能力卡一样
  let seed = 0;
  const rnd = () => { if (!seed) return Math.random(); seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  /* ================= 像素图 ================= */
  const P_ = G.P, IC = G.IC, SPR = {};
  const OUTL = '#2a1e2a';
  IC.xcrys = (p) => { p.r(6, 2, 4, 11, '#a070f0').r(7, 1, 2, 2, '#c8a8ff').r(3, 6, 3, 7, '#7ae0e0').r(10, 5, 3, 8, '#7ae0e0').r(7, 3, 1, 8, '#e8dcff').r(4, 7, 1, 4, '#d8ffff').r(11, 6, 1, 4, '#d8ffff').r(2, 13, 12, 2, '#5a4a8a'); };
  IC.ui_xp = (p) => { p.r(7, 1, 2, 2, '#9af07a').r(5, 3, 6, 2, '#9af07a').r(3, 5, 10, 6, '#6fd65a').r(5, 11, 6, 2, '#4aa83a').r(7, 13, 2, 2, '#4aa83a').r(6, 4, 2, 4, '#e8ffe0'); };
  IC.ui_skull = (p) => { p.el(8, 7, 5.5, 5, '#e8e0f0').r(5, 11, 6, 3, '#e8e0f0').el(5.8, 7.5, 1.6, 1.8, '#3a2440').el(10.2, 7.5, 1.6, 1.8, '#3a2440').r(6, 12, 1, 2, '#3a2440').r(9, 12, 1, 2, '#3a2440'); };
  IC.cd_shot = (p) => { p.r(2, 7, 9, 2, '#ffe070').r(1, 6, 3, 4, '#fff4b0').r(10, 6, 3, 4, '#6af8e0').r(12, 7, 3, 2, '#d8ffff'); };
  IC.cd_multi = (p) => { for (const [y, d] of [[3, -1], [8, 0], [13, 1]]) p.r(3, y - 1, 7, 2, '#ffe070').r(9, y - 1 + d, 4, 2, '#6af8e0'); };
  IC.cd_pierce = (p) => { p.r(1, 7, 14, 2, '#6af8e0').r(12, 5, 2, 6, '#d8ffff').el(5, 8, 2.5, 4, '#a070f0').el(10, 8, 2.5, 4, '#a070f0').r(1, 7, 14, 2, '#6af8e0'); };
  IC.cd_fist = (p) => { p.r(4, 5, 8, 7, '#f0c090').r(4, 4, 2, 2, '#f0c090').r(6, 3, 2, 2, '#f0c090').r(8, 3, 2, 2, '#f0c090').r(10, 4, 2, 2, '#f0c090').r(4, 12, 8, 2, '#c8905a').r(2, 6, 2, 4, '#f0c090').r(5, 6, 6, 1, '#ffe0c0'); };
  IC.cd_boom = (p) => { p.el(8, 9, 6, 5.5, '#ff8a3a').el(8, 9, 4, 3.6, '#ffd060').el(8, 9, 2, 1.8, '#ffffff'); for (const [x, y] of [[8, 1], [2, 4], [14, 4], [1, 11], [15, 11]]) p.r(x, y, 1, 2, '#ffd060'); };
  IC.cd_tower = (p) => { p.r(6, 5, 4, 9, '#8a94a4').r(4, 13, 8, 2, '#6a7080').el(8, 4, 3, 3, '#6af8e0').el(8, 4, 1.5, 1.5, '#ffffff').r(11, 3, 4, 1, '#6af8e0'); };
  IC.cd_mag = (p) => { p.r(2, 3, 4, 9, '#e84a4a').r(10, 3, 4, 9, '#4a6ae8').r(2, 10, 12, 4, '#8a94a4').r(2, 3, 4, 2, '#ffffff').r(10, 3, 4, 2, '#ffffff'); };
  IC.cd_boot = (p) => { p.r(5, 2, 5, 9, '#c8783a').r(5, 10, 9, 4, '#c8783a').r(5, 13, 9, 1, '#5a3418').r(6, 3, 2, 6, '#e8a060').r(1, 5, 3, 1, '#d8fffa').r(0, 8, 4, 1, '#d8fffa'); };
  IC.cd_crit = (p) => { p.r(7, 0, 2, 16, '#ffe070').r(0, 7, 16, 2, '#ffe070').r(3, 3, 10, 10, '#ff6a6a').r(5, 5, 6, 6, '#ffd0d0').r(7, 7, 2, 2, '#ffffff'); };
  IC.cd_leaf = (p) => { p.el(8, 8, 5, 6, '#5ac84a').ln(4, 13, 11, 3, '#2a7a2a').p(6, 6, '#b8f0a0').r(11, 10, 3, 1, '#f0506a').r(12, 9, 1, 3, '#f0506a'); };

  function blob(w, h, fn) { const p = new P_(w, h); fn(p); return p.outline().c; }
  // 外星人：逐部件光影 + 彩色描边（和岛民同一套画法），每种 4 帧
  const B_ = (w, h) => new G.Buf(w, h);
  // 每帧身体（和眼睛）上下挪多少
  const DY = { grub: [0, 1, 1, 2], jelly: [0, 1, 1, 0], mech: [0, 1, 0, 1], eye: [0, 0, 1, 1], boss: [0, 1, 1, 0] };
  // 绿豆仔：一只大眼睛的小绿团，成群蹦过来（起跳拉长 / 空中收脚 / 空中 / 落地压扁）
  SPR.grub = [0, 1, 2, 3].map((f) => {
    const b = B_(16, 16), y = DY.grub[f], G1 = 0x5cc84a, G2 = 0x3e9a32, sq = [-0.6, 0, 0.2, 0.9][f];
    const ft = f === 1 || f === 2 ? -1 : 0;
    b.ell(4.6 - sq * 0.5, 14 + ft, 1.9, 1.2, G2); b.ell(11.4 + sq * 0.5, 14 + ft, 1.9, 1.2, G2);
    b.cap(9, 6 + y, 6.5 + (f % 2), 1.6 + y, 0.6, G2); b.ell(6.5 + (f % 2), 1.6 + y, 1.3, 1.3, 0xff6af0);
    const bd = b.ell(8, 9.2 + y + sq * 0.5, 6.4 + sq, 4.8 - sq, G1);
    b.ell(8, 11.2 + y + sq * 0.6, 4 + sq * 0.6, 1.7, 0x9af080, { line: 0, grp: bd, flat: 1 });
    b.on(11, 6 + y, 0x3e9a32, bd); b.on(12, 7 + y, 0x3e9a32, bd); b.on(4, 7 + y, 0x3e9a32, bd);
    b.ell(8, 8 + y, 3.1, 2.9, 0xffffff, { line: 1, grp: bd, flat: 1 });
    b.px(7, 12 + y, 0x2a6a22); b.px(8, 12 + y, 0x2a6a22); b.px(9, 12 + y, 0x2a6a22);
    return b.done();
  });
  // 果冻怪：半透明的粉紫果冻，肚子里有泡泡，被打爆会分成两只绿豆仔
  SPR.jelly = [0, 1, 2, 3].map((f) => {
    const b = B_(22, 19), y = DY.jelly[f], w = [0, 0.6, 0.3, -0.3][f], C1 = 0xe090f0, C2 = 0xb060d0;
    const bd = b.ell(11, 11 + y * 0.5, 9.4 + w, 7.6 - w * 0.6 - y * 0.3, C1, { clip: (x, yy) => yy <= 16 });
    for (let x = 3; x <= 19; x++) if ((x + f) % 4 === 0) b.px(x, 17, C2);
    b.ell(11, 13 + y * 0.5, 3.4, 2.6, 0x9a4ac0, { line: 0, grp: bd }); b.ell(11, 13 + y * 0.5, 1.6, 1.2, 0xffb0f0, { line: 0, grp: bd, flat: 1 });
    for (const [bx, by2] of [[5, 13 - (f % 2)], [16, 12 + (f % 2)], [14, 15]]) { b.px(bx, by2 + y, 0xfff0ff); b.px(bx + 1, by2 + y, 0xf8c8ff); }
    for (let x = 6; x <= 9; x++) b.on(x, 5 + y + (x === 6 ? 1 : 0), 0xfff0ff, bd);
    b.on(5, 7 + y, 0xfff0ff, bd);
    for (const ex of [7.5, 14.5]) b.ell(ex, 9 + y, 1.9, 2.3, 0xffffff, { grp: bd, flat: 1 });
    return b.done();
  });
  // 铁皮机甲：慢、硬，手环的子弹只算一半（一步一步踩过来）
  SPR.mech = [0, 1, 2, 3].map((f) => {
    const b = B_(24, 26), y = DY.mech[f], M1 = 0x8a94a4, M2 = 0x6a7080, M3 = 0xc8d0dc, M4 = 0x4a5060;
    const ll = f === 1 ? -2 : 0, rl = f === 3 ? -2 : 0;
    for (const [x, l] of [[8, ll], [16, rl]]) { b.box(x - 2, 17 + y, 4, 5 + l - y, M2, { rr: 0 }); b.box(x - 3, 22 + l, 6, 3, M4, { rr: 1 }); b.px(x - 1, 19 + y, M3); }
    b.cap(12, 4 + y, 12, 1 + y, 0.6, M4); b.ell(12, 1 + y, 1.2, 1.2, 0xff6a6a);
    for (const s2 of [-1, 1]) { b.box(s2 < 0 ? 0 : 20, 8 + y + (f % 2 ? s2 : 0), 4, 8, M2, { rr: 1 }); b.px(s2 < 0 ? 1 : 22, 15 + y + (f % 2 ? s2 : 0), 0xffb040); }
    const bd = b.box(3, 4 + y, 18, 14, M1, { rr: 1 });
    for (const s2 of [3, 17]) b.ell(s2 + 2, 6 + y, 3, 2.4, M3, {});
    b.box(7, 9 + y, 10, 4, 0x1a2a3a, { rr: 1, flat: 1, grp: bd });
    for (let x = 4; x <= 19; x++) b.on(x, 14 + y, M2, bd);
    for (const [x, yy] of [[5, 16], [18, 16], [11, 16], [12, 16]]) b.on(x, yy + y, M3, bd);
    b.on(11, 15 + y, 0x6af8e0, bd); b.on(12, 15 + y, 0x6af8e0, bd);
    return b.done();
  });
  // 飞眼：会飞、会远程射光球（翅膀扇四下）
  SPR.eye = [0, 1, 2, 3].map((f) => {
    const b = B_(22, 17), y = DY.eye[f], wy = [-3, 0, 3, 0][f], C1 = 0xb080f0, C2 = 0x8a6ad8;
    for (const s2 of [-1, 1]) { const x0 = 11 + s2 * 5, x1 = 11 + s2 * 10.5; b.tri(x0, 4 + y, x1, 2 + wy + y, x0 + s2 * 0.5, 12 + y, C2); b.tri(x1 - s2 * 1.5, 4 + wy + y, x1, 2 + wy + y, x1 - s2 * 0.5, 7 + wy * 0.5 + y, C2, { grp: b.k }); b.ln(Math.round(x0 + s2 * 2), 6 + y, Math.round(x1 - s2 * 1.5), 3 + wy + y, 0xc8b0ff); }
    b.cap(9.5, 13 + y, 8.5 + (f % 2), 16, 0.6, C2); b.cap(12.5, 13 + y, 13.5 - (f % 2), 16, 0.6, C2);
    const bd = b.ell(11, 8.5 + y, 6.6, 6.6, C1);
    b.ell(11, 8.5 + y, 5.1, 5.1, 0xfff8ff, { grp: bd, flat: 1 });
    for (let x = 0; x < 3; x++) b.px(8 + x, 6 + y, 0xffffff);
    return b.done();
  });
  // 大眼王：围城最后一波的首领（触手一甩一甩）
  SPR.boss = [0, 1, 2, 3].map((f) => {
    const b = B_(48, 40), y = DY.boss[f], C1 = 0xa87af0, C2 = 0x8a5ad0, C3 = 0x6a3aa8;
    for (let i = 0; i < 7; i++) { const x = 7 + i * 5.6, ph = (f + i) % 4, sw = [-2, -0.5, 2, 0.5][ph]; b.cap(x, 26 + y, x + sw, 33, 1.7, C2); b.cap(x + sw, 33, x + sw * 1.6 + (i < 3 ? -1.5 : 1.5), 37.5, 1.2, C2, { grp: b.k }); b.px(Math.round(x + sw - 0.5), 34, 0xd8c0ff); }
    for (const s2 of [-1, 1]) { const x = 24 + s2 * 9; b.tri(x - 2.5, 8 + y, x + 2.5, 8 + y, x + s2 * 1.5, 1 + y, C3); }
    b.tri(21, 7 + y, 27, 7 + y, 24, -0.5 + y, C3); b.ell(24, 3 + y, 1.6, 1.6, 0xffe070);
    const bd = b.ell(24, 20 + y, 21, 12, C2);
    b.ell(24, 16.5 + y, 18, 10, C1, { grp: bd });
    for (let x = 12; x <= 19; x++) b.on(x, 9 + y + Math.round(Math.abs(x - 15.5) * 0.3), 0xd8c0ff, b.k);
    b.ell(24, 17 + y, 10, 8.8, 0xfff8ff, { flat: 1 });
    for (const s2 of [-1, 1]) { b.ell(24 + s2 * 16, 22 + y, 1.8, 1.3, 0x6af8e0, { flat: 1, line: 0, grp: bd }); b.px(24 + s2 * 16, 22 + y, 0xe8fffc); }
    for (let x = 18; x <= 30; x += 3) b.on(x, 28 + y, 0x6af8e0, bd);
    return b.done();
  });
  // 眼睛单独画：会盯着你看、会眨眼、挨打时眯成 ><，发怒时皱眉
  // [x, y, 第二帧下移, 眼白半径 x, y, 眼珠半径, 眼珠颜色, 瞳孔半径, 能转多远, 眼皮颜色]
  const EYES = {
    grub: [[8, 8, 1, 3.1, 2.9, 1.3, '#1a1a2a', 0, 1.3, '#8ae870']],
    jelly: [[7.5, 9, 1, 1.9, 2.3, 1.1, '#2a1a3a', 0, 0.8, '#e090f0'], [14.5, 9, 1, 1.9, 2.3, 1.1, '#2a1a3a', 0, 0.8, '#e090f0']],
    eye: [[11, 8.5, 1, 5.1, 5.1, 2.9, '#e84a8a', 1.4, 1.8, '#b080f0']],
    boss: [[24, 17, 1, 10, 8.8, 6, '#ff4a7a', 3, 2.8, '#a87af0']],
  };
  const eyeC = new Map(), DK = '#2a1e2a';
  function eyeSpr(k, f, lx, ly, st) {
    const key = k + f + lx + ',' + ly + st; let c = eyeC.get(key); if (c) return c;
    const K = KIND[k], p = new P_(K.w, K.h);
    if (k === 'mech') { // 机甲：面罩里一个亮点扫来扫去
      const y = 10 + DY.mech[f];
      if (st === 'h') p.r(8, y, 8, 2, '#ff6a6a').r(9, y, 1, 1, '#ffffff').r(14, y + 1, 1, 1, '#ffffff');
      else if (st === 'a') p.r(8, y, 8, 2, '#d83a3a').r(11 + lx * 2, y, 2, 2, '#fff0c0');
      else if (st === 'b') p.r(8, y + 1, 8, 1, '#3ab8c0');
      else p.r(8, y + 1, 8, 1, '#4ad8d0').r(11 + lx * 3, y, 2, 2, '#e8ffff').r(10 + lx * 3, y + 1, 4, 1, '#8af0e8');
    } else for (const e of EYES[k]) {
      const x = e[0], y = e[1] + e[2] * DY[k][f];
      if (st === 'b' || st === 'h') {
        p.el(x, y, e[3] + 0.5, e[4] + 0.5, e[9]);
        if (st === 'b') p.r(Math.round(x - e[3]), Math.round(y), Math.max(2, Math.round(e[3] * 2)), 1, DK);
        else if (EYES[k].length > 1) { const d = x < K.w / 2 ? 1 : -1; for (let j = -1; j <= 1; j++) p.p(Math.round(x - d * 0.5 + d * (1 - Math.abs(j)) - (d < 0 ? 1 : 0)), Math.round(y + j), DK); }
        else { const r = Math.max(1, Math.round(Math.min(e[3], e[4]) * 0.6)); p.ln(Math.round(x - r), Math.round(y - r), Math.round(x + r), Math.round(y + r), DK).ln(Math.round(x - r), Math.round(y + r), Math.round(x + r), Math.round(y - r), DK); }
      } else {
        const ix = x + lx * e[8], iy = y + ly * e[8] * 0.7;
        if (e[5] < 1.5) p.r(Math.round(ix - 1), Math.round(iy - 1.5), 2, 3, e[6]).p(Math.round(ix - 1), Math.round(iy - 1.5), '#ffffff');
        else { p.el(ix, iy, e[5], e[5], e[6]); if (e[7]) p.el(ix, iy, e[7], e[7], '#1a0a1a'); p.p(Math.round(ix - e[5] * 0.5), Math.round(iy - e[5] * 0.5), '#ffffff'); }
        if (st === 'a') { const x0 = Math.round(x - e[3] - 0.5), x1 = Math.round(x + e[3] * 0.7), y0 = Math.round(y - e[4] - 1); p.ln(x0, y0, x1, y0 + Math.max(1, Math.round(e[4] * 0.45)), DK); }
      }
    }
    c = p.c; eyeC.set(key, c); return c;
  }
  // 碎块的颜色、地上留下的黏液颜色
  const PAL = { grub: ['#5cc84a', '#8ae870', '#3e9a32', '#e8ffe0'], jelly: ['#e090f0', '#c870e0', '#fff0ff', '#8a3ab0'], mech: ['#8a94a4', '#c8d0dc', '#6a7080', '#6af8e0', '#4a5060'], eye: ['#b080f0', '#8a6ad8', '#fff8ff', '#e84a8a'], boss: ['#a87af0', '#8a5ad0', '#fff8ff', '#ff4a7a', '#6af8e0'] };
  const GOO = { grub: '90,190,70', jelly: '210,120,230', mech: '40,40,52', eye: '160,110,230', boss: '150,80,220' };
  // 经验晶体（地上的小绿钻）
  SPR.gem = blob(7, 9, (p) => { p.r(3, 0, 1, 9, '#5cc84a').r(2, 1, 3, 7, '#5cc84a').r(1, 3, 5, 3, '#5cc84a').r(3, 1, 1, 4, '#e8ffe0').r(2, 3, 1, 2, '#b8f0a0'); });
  SPR.gem2 = blob(9, 11, (p) => { p.r(4, 0, 1, 11, '#ffd34a').r(3, 1, 3, 9, '#ffd34a').r(1, 3, 7, 5, '#ffb020').r(4, 1, 1, 5, '#fff8d0').r(3, 3, 1, 2, '#fff4b0'); });

  // 炮塔（16×24，和家具一样摆）
  const F_ = {};
  const base = (p, c1, c2) => { p.r(2, 19, 12, 4, c1).r(2, 19, 12, 1, c2).r(1, 22, 14, 2, '#4a5060'); };
  F_.laser = (p) => { base(p, '#6a7080', '#9aa4b4'); p.r(6, 9, 4, 10, '#8a94a4').r(6, 9, 1, 10, '#c8d0dc').r(4, 6, 8, 4, '#4a5060').el(8, 5, 3.5, 3.5, '#2a7a8a').el(8, 5, 2.4, 2.4, '#6af8e0').p(7, 4, '#ffffff').r(11, 4, 4, 2, '#4a5060').r(14, 4, 2, 2, '#6af8e0'); };
  F_.frost = (p) => { base(p, '#5a7a9a', '#a8d0f0'); p.r(5, 6, 6, 13, '#a8e0ff').r(6, 4, 4, 2, '#d8f4ff').r(7, 2, 2, 2, '#ffffff').r(6, 7, 1, 10, '#ffffff').r(9, 8, 1, 9, '#78b8e8'); p.r(1, 9, 3, 1, '#d8f4ff').r(2, 8, 1, 3, '#d8f4ff').r(12, 12, 3, 1, '#d8f4ff').r(13, 11, 1, 3, '#d8f4ff'); };
  F_.well = (p) => { p.el(8, 20, 7, 3, '#3a2a50').el(8, 20, 5, 2, '#1a1028').el(8, 20, 2.6, 1, '#a070f0'); p.r(2, 14, 2, 6, '#6a5a8a').r(12, 14, 2, 6, '#6a5a8a'); p.el(8, 8, 4.5, 4.5, '#6a3aa8').el(8, 8, 3.2, 3.2, '#a070f0').el(8, 8, 1.6, 1.6, '#f0e0ff').p(6, 6, '#ffffff'); };
  F_.zap = (p) => { base(p, '#6a6050', '#a89870'); p.r(7, 4, 2, 15, '#8a94a4'); for (let i = 0; i < 4; i++) p.r(4, 6 + i * 3, 8, 2, i % 2 ? '#c87a3a' : '#e8a050'); p.el(8, 3, 2.5, 2.5, '#ffe070').p(8, 3, '#ffffff').r(2, 1, 1, 2, '#fff4b0').r(13, 2, 1, 2, '#fff4b0'); };
  const ped = (p) => { p.r(3, 17, 10, 6, '#6a5a8a').r(3, 17, 10, 1, '#a090c0').r(2, 22, 12, 2, '#3a2a50').r(6, 19, 4, 2, '#6af8e0'); };
  F_.cgrub = (p) => { ped(p); p.el(8, 12, 6, 4.5, '#5cc84a').el(8, 11, 5, 3, '#8ae870').el(8, 11, 2.6, 2.4, '#ffffff').el(8.6, 11.2, 1.3, 1.4, '#1a1a2a').r(12, 9, 4, 2, '#8a94a4').ln(8, 7, 6, 4, '#3e9a32').p(6, 4, '#ff6af0'); };
  F_.cjelly = (p) => { ped(p); p.r(3, 6, 10, 11, '#c870e0').r(4, 7, 8, 8, '#e090f0').r(5, 8, 2, 2, '#fff0ff').r(5, 10, 2, 2, '#2a1a3a').r(9, 10, 2, 2, '#2a1a3a').r(2, 5, 12, 1, '#d8fbff').r(2, 5, 1, 12, '#d8fbff').r(13, 5, 1, 12, '#d8fbff'); };
  F_.cmech = (p) => { ped(p); p.r(2, 7, 12, 10, '#8a94a4').r(3, 7, 10, 2, '#c8d0dc').r(4, 10, 8, 3, '#1a2a3a').r(5, 11, 6, 1, '#6af8e0').r(10, 3, 6, 4, '#6a7080').r(14, 4, 2, 2, '#ff8a3a'); };
  F_.ceye = (p) => { ped(p); p.r(7, 11, 2, 6, '#6a5a8a'); p.r(1, 6, 3, 2, '#8a6ad8').r(12, 6, 3, 2, '#8a6ad8').el(8, 7, 4.8, 4.8, '#b080f0').el(8, 7, 3.6, 3.6, '#fff8ff').el(8.6, 7.4, 2, 2, '#e84a8a').el(8.8, 7.6, 1, 1, '#1a0a1a'); };
  for (const k in F_) { const p = new P_(16, 24); F_[k](p); G.furn['f_' + k] = p.outline().c; }
  const LASER_BODY = (() => { const p = new P_(16, 24); base(p, '#6a7080', '#9aa4b4'); p.r(6, 9, 4, 10, '#8a94a4').r(6, 9, 1, 10, '#c8d0dc').r(4, 6, 8, 4, '#4a5060').el(8, 5, 3.5, 3.5, '#2a7a8a').el(8, 5, 2.4, 2.4, '#6af8e0').p(7, 4, '#ffffff'); return p.outline().c; })();

  // 物品
  const ITEMS = D.ITEMS;
  ITEMS.xcrys = { id: 'xcrys', n: '外星晶体', t: 'mat', p: 60, d: '外星人掉下来的晶体，能做科技塔、升级炮塔。' };
  const TW = { // 科技塔 + 收编炮塔
    f_laser: { n: '激光塔', def: 'laser', p: 600, r: 5, d: '对准 5 格内最近的外星人连续发射激光。' },
    f_frost: { n: '冰冻塔', def: 'frost', p: 500, r: 3.4, d: '周围 3 格的外星人走得慢一半，每隔一会儿冻一下。站在水里的直接冻住；水面结冰后不导电。' },
    f_well: { n: '引力井', def: 'well', p: 700, r: 4.5, d: '每隔几秒把周围的外星人吸到一起砸一下，配激光塔最好用。' },
    f_zap: { n: '电网桩', def: 'zap', p: 400, r: 2.4, d: '电击靠近的外星人，电流会跳到旁边的同伙身上。水会导电：踩在同一片水里的全都被电麻。' },
    f_cgrub: { n: '收编·绿豆炮', def: 'cgrub', p: 300, r: 5, cap: 1, d: '收编来的绿豆仔，连珠炮一样打得很快。' },
    f_cjelly: { n: '收编·果冻炮', def: 'cjelly', p: 450, r: 4.5, cap: 1, d: '收编来的果冻怪，吐出黏糊糊的果冻弹，炸开一片。' },
    f_cmech: { n: '收编·机甲炮', def: 'cmech', p: 800, r: 6.5, cap: 1, d: '收编来的铁皮机甲，重炮打得慢，但一炮能把怪轰飞。' },
    f_ceye: { n: '收编·飞眼塔', def: 'ceye', p: 600, r: 7, cap: 1, d: '收编来的飞眼，射出会拐弯的追踪光球，飞着的也打得到。' },
  };
  for (const id in TW) { const t = TW[id]; ITEMS[id] = { id, n: t.n, t: 'furn', p: t.p, solid: 1, def: t.def, tw: 1, d: t.d }; }
  D.RECIPES.push(
    { out: 'f_laser', need: { wood: 4, iron: 2, xcrys: 3 } }, { out: 'f_frost', need: { stone: 6, xcrys: 3 } },
    { out: 'f_well', need: { iron: 3, xcrys: 5 } }, { out: 'f_zap', need: { wood: 2, iron: 1, xcrys: 2 } });
  const TWK = {}; for (const id in TW) TWK[TW[id].def] = id;
  const isTower = (o) => !!(o && o.k === 'f' && o.bp == null && (TW[o.v] || o.v === 'f_sling'));

  /* ================= 英文 ================= */
  if (BI.I18N && BI.I18N.en) {
    Object.assign(BI.I18N.en.exact, {
      '外星晶体': 'Alien crystal', '外星人掉下来的晶体，能做科技塔、升级炮塔。': 'Dropped by aliens. Used for tech towers and upgrades.',
      '激光塔': 'Laser tower', '冰冻塔': 'Frost tower', '引力井': 'Gravity well', '电网桩': 'Shock post',
      '收编·绿豆炮': 'Tamed Grub Gun', '收编·果冻炮': 'Tamed Jelly Gun', '收编·机甲炮': 'Tamed Mech Cannon', '收编·飞眼塔': 'Tamed Eye Tower',
      '对准 5 格内最近的外星人连续发射激光。': 'Fires a rapid laser at the nearest alien within 5 tiles.',
      '周围 3 格的外星人走得慢一半，每隔一会儿冻一下。站在水里的直接冻住；水面结冰后不导电。': 'Aliens within 3 tiles move at half speed and get frosted now and then. Any standing in water freeze solid; frozen water does not carry a shock.',
      '每隔几秒把周围的外星人吸到一起砸一下，配激光塔最好用。': 'Every few seconds, pulls nearby aliens together and slams them. Great next to lasers.',
      '电击靠近的外星人，电流会跳到旁边的同伙身上。水会导电：踩在同一片水里的全都被电麻。': 'Shocks nearby aliens; the current jumps to their friends. Water carries the shock: every alien standing in the same water is stunned.',
      '导电': 'Shock', '水会导电！': 'Water carries the shock!', '把外星人引进水里，电网桩一下全麻住': 'Lure aliens into water and one shock post stuns them all',
      '泼水': 'Pour water', '在电网桩旁边的空地上泼一滩水：踩进去的外星人会一起被电麻': 'Pour a puddle next to a shock post: aliens that step in it all get stunned together', '泼了一滩水': 'Poured a puddle',
      '收编来的绿豆仔，连珠炮一样打得很快。': 'A tamed grub. Fires very fast.',
      '收编来的果冻怪，吐出黏糊糊的果冻弹，炸开一片。': 'A tamed jelly. Spits sticky blobs that splash.',
      '收编来的铁皮机甲，重炮打得慢，但一炮能把怪轰飞。': 'A tamed mech. Slow, heavy shots that blast aliens back.',
      '收编来的飞眼，射出会拐弯的追踪光球，飞着的也打得到。': 'A tamed eye. Homing orbs that hit flyers too.',
      '绿豆仔': 'Grub', '果冻怪': 'Jelly', '铁皮机甲': 'Mech', '飞眼': 'Eye', '大眼王': 'Eye King',
      '外星围城': 'Alien Siege', '外星人要登陆了！': 'Aliens incoming!', '守住飞船舱': 'Defend the pod', '现在开打': 'Fight now', '基地': 'Base',
      '守住了！': 'Base defended!', '基地被攻破了…': 'The base fell…', '外星人抢了莓币跑了': 'The aliens ran off with some berry coins',
      '首领来了！': 'Boss incoming!', '大眼王登场': 'The Eye King has arrived', '打倒首领！': 'Boss down!',
      '升级！': 'Level up!', '选一张能力卡': 'Pick one power', '收编成功！': 'Tamed!', '它现在是你的炮塔了': "It's your tower now", '它成了你的伙伴，会跟着你走': 'It is your buddy now and will follow you',
      '倒下了…': 'Knocked down…', '在飞船舱旁边爬起来': 'Getting back up by the pod', '外星手环': 'Alien blaster', '会自动打最近的外星人': 'Auto-fires at the nearest alien',
      '连发手环': 'Rapid fire', '散射': 'Spread shot', '穿透弹': 'Piercing shot', '高能弹': 'Power shot', '重拳': 'Heavy punch', '引力炸弹': 'Gravity bomb',
      '炮塔超频': 'Overclock', '驯兽师': 'Tamer', '晶体磁铁': 'Crystal magnet', '疾风靴': 'Wind boots', '心之容器': 'Heart container', '暴击': 'Critical hit',
      '莓币雨': 'Coin rain', '光合作用': 'Photosynthesis',
      '手环开火快 20%': 'Blaster fires 20% faster', '每次多打一发子弹': 'One more bullet per shot', '子弹多穿过一只怪': 'Bullets pass through one more alien',
      '子弹伤害 +50%': 'Bullet damage +50%', '近战伤害 +2，击退更远': 'Melee damage +2, more knockback', '扔出去的东西爆炸更大更痛': 'Thrown things explode bigger and harder',
      '所有炮塔开火快 20%': 'All towers fire 20% faster', '血量更高时也能收编，收编来的炮塔更强': 'Tame aliens at higher health; tamed towers hit harder',
      '吸经验和晶体的范围更大': 'Pick up XP and crystals from farther away', '跑得快 10%': 'Run 10% faster', '血量上限 +1，回满血': 'Max HP +1 and full heal',
      '12% 的几率打出双倍伤害': '12% chance to deal double damage', '围城奖励的莓币 +25%': 'Siege coin rewards +25%', '收菜回 2 点血，每 20 秒回 1 点血': 'Harvesting heals 2; regain 1 HP every 20s',
      '打外星人': 'Hit the alien', '提升到满级了': 'Max level', '外星晶体不够': 'Not enough alien crystals',
      '3 分钟外星围城': '3-Min Siege', '每日挑战': 'Daily challenge', '今天的波次和能力卡大家都一样': "Everyone gets the same waves and powers today",
      '基地被毁！': 'Base destroyed!', '外星人从海滩登陆，守住飞船舱': 'Aliens land on the beach. Defend the pod!',
      '击倒': 'Kills', '大眼王暴怒了！': 'The Eye King is furious!', '它会更快、更狠': 'Faster and meaner now', '招式会连着来': 'Attacks come in chains now', '奥比送你一座激光塔，摆在飞船舱旁边，外星人来了它会帮你打': 'Obi gave you a laser tower. Put it next to the pod and it will help fight the aliens', '等级': 'Level', '收编': 'Tamed',
    });
    const pat = BI.I18N.en.pat, N_ = '(\\d[\\d,.]*)';
    pat.unshift(
      ['第 ' + N_ + '/' + N_ + ' 波', 'Wave $1/$2'], ['第 ' + N_ + ' 波', 'Wave $1'], [N_ + ' 秒后登陆', 'Landing in $1s'], ['还剩 ' + N_ + ' 只', '$1 left'],
      ['收编(.+)', 'Tame the $1'], ['升级(.+) Lv' + N_ + '（晶体 ' + N_ + '）', 'Upgrade $1 to Lv$2 ($3 crystals)'], ['放大(.+)', 'Enlarge the $1'],
      ['Lv' + N_ + ' 升级！', 'Lv$1 Level up!'], ['第 ' + N_ + ' 次围城', 'Siege #$1'], ['已有 ' + N_ + ' 层', 'Have $1'],
      ['击倒 ' + N_ + ' · 收编 ' + N_ + ' · 等级 ' + N_, 'Kills $1 · Tamed $2 · Level $3'], ['\\+' + N_ + ' 经验', '+$1 XP']);
    if (BI.setLangDict) BI.setLangDict();
  }

  /* ================= 主角：血、经验、等级、能力卡 ================= */
  const CARDS = [
    ['rapid', '连发手环', '手环开火快 20%', 'cd_shot', 5], ['multi', '散射', '每次多打一发子弹', 'cd_multi', 4], ['pierce', '穿透弹', '子弹多穿过一只怪', 'cd_pierce', 3],
    ['power', '高能弹', '子弹伤害 +50%', 'ui_bolt', 5], ['punch', '重拳', '近战伤害 +2，击退更远', 'cd_fist', 5], ['bomb', '引力炸弹', '扔出去的东西爆炸更大更痛', 'cd_boom', 4],
    ['over', '炮塔超频', '所有炮塔开火快 20%', 'cd_tower', 5], ['tamer', '驯兽师', '血量更高时也能收编，收编来的炮塔更强', 'ui_alien', 4], ['magnet', '晶体磁铁', '吸经验和晶体的范围更大', 'cd_mag', 3],
    ['swift', '疾风靴', '跑得快 10%', 'cd_boot', 3], ['heart', '心之容器', '血量上限 +1，回满血', 'ui_heart', 5], ['crit', '暴击', '12% 的几率打出双倍伤害', 'cd_crit', 4],
    ['greed', '莓币雨', '围城奖励的莓币 +25%', 'ui_coin', 4], ['regen', '光合作用', '收菜回 2 点血，每 20 秒回 1 点血', 'cd_leaf', 3],
  ];
  const CARD = {}; for (const c of CARDS) CARD[c[0]] = c;
  function hero() {
    const s = S.save; if (!s) return null;
    if (!s.hero) s.hero = { lv: 1, xp: 0, hp: 5, pk: {}, kills: {}, cap: 0, sg: 0, won: 0 };
    return s.hero;
  }
  const pk = (id) => { const h = hero(); return (h && h.pk[id]) || 0; };
  const maxHp = () => 5 + pk('heart');
  const need = (lv) => 14 + lv * 11;
  const arc = () => (P() && P().arcade && P().arcade()) || null;
  const fight = () => !!(S.save && S.save.ufo && S.save.ufo.fight === 1); // 开场：陨石坑里爬出来的第一批外星虫
  const armed = () => !!arc() || !!(S.save && S.save.ufo && (S.save.ufo.met || S.save.ufo.fight === 1)); // 见到奥比以后手环就戴上了
  Z.hero = hero; Z.CARDS = CARDS;
  let pend = 0, cardEl = null, cardOpen = false, regenT = 0;
  Z.xp = function (n, x, y) {
    const h = hero(); if (!h || !armed() || !n) return;
    h.xp += n * (arc() ? 1.6 : 1);
    while (h.xp >= need(h.lv)) { h.xp -= need(h.lv); h.lv++; pend++; if (arc()) arc().score += 100; }
    hudKey = '';
  };
  function heal(n) { const h = hero(); if (!h) return; const was = h.hp; h.hp = Math.min(maxHp(), h.hp + n); if (h.hp > was) { game.fx('spark', S.me.x, S.me.y - 1, 6, '#ff8aa8'); hudKey = ''; } }
  Z.heal = heal;
  function offer() {
    const h = hero(), ok = CARDS.filter((c) => (h.pk[c[0]] || 0) < c[4]);
    const out = []; const pool = ok.slice();
    while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }
  function openCards() {
    const h = hero(), list = offer(); if (!list.length) { pend = 0; return; }
    cardOpen = true; pend--; S.freeze = 1e6; S.keys = {}; if (S.joy) S.joy.x = S.joy.y = 0;
    A.play('lvup'); R().shake(3);
    const box = el('div', 'cardwin', [el('div', 'cardtop', [el('b', '', ['Lv' + h.lv + ' 升级！']), el('small', '', ['选一张能力卡'])])]);
    const row = el('div', 'cards');
    list.forEach((c, i) => {
      const n = h.pk[c[0]] || 0;
      const b = el('button', 'card', [el('span', 'ckey', [String(i + 1)]), icon(c[3]), el('b', '', [c[1]]), el('span', 'cdesc', [c[2]]), el('span', 'cpips', [Array.from({ length: c[4] }, (_, k) => (k < n ? '◆' : k === n ? '◇' : '·')).join('')])]);
      b.onclick = () => choose(c[0]);
      row.append(b);
    });
    box.append(row);
    cardEl = el('div', '', [box]); cardEl.id = 'cardov'; document.body.append(cardEl);
    setTimeout(() => cardEl && cardEl.classList.add('on'), 20);
    cardEl._list = list;
  }
  function choose(id) {
    if (!cardOpen) return;
    const h = hero(); h.pk[id] = (h.pk[id] || 0) + 1;
    if (id === 'heart') h.hp = maxHp();
    A.play('card'); game.fx('spark', S.me.x, S.me.y - 1, 18, '#ffe070'); X() && X().ring && X().ring(S.me.x, S.me.y, 2.2, '255,240,160');
    cardOpen = false; S.freeze = 0; if (cardEl) { cardEl.remove(); cardEl = null; }
    applyPerks(); game.touch(); hudKey = '';
  }
  window.addEventListener('keydown', (e) => {
    if (!cardOpen || !cardEl) return;
    const k = +e.key; if (k >= 1 && k <= 3 && cardEl._list[k - 1]) { e.preventDefault(); e.stopPropagation(); choose(cardEl._list[k - 1][0]); }
  }, true);
  let slimeT = 0;
  function applyPerks() {
    let k = 1;
    if (isle() && S.me) for (const d of decals) if (d.k === 'slime' && d.t < d.life - 0.8 && Math.abs(d.x - S.me.x) < 0.45 && Math.abs(d.y - S.me.y) < 0.32) { k = 0.6; break; }
    if (k < 1 && S.me.moving && (slimeT -= 1 / 60) <= 0) { slimeT = 0.35; game.fx('puff', S.me.x, S.me.y, 1, '#e090f0'); }
    S.spK = (1 + 0.1 * pk('swift')) * k;
  }
  /* ---------- 元素联动：水会导电，冰冻塔能把水冻住，火把能把积水烤干 ----------
     「湿」的地方 = 河、池塘、海 + 下雨积的水洼 + 浇水壶泼出来的水。
     规矩：一次放电只结算一次 —— conduct() 先定下谁被电到（踩着同一片水、不会飞的，每只只算一次），
     伤害、特效、声音、数字都照这份名单来。冻成冰的水不导电；火把周围留不住积水。 */
  const pud = new Map(), ice = new Map(), arcs = [], wetC = new Map();
  let rainW = 0, wetCT = 0;
  const wkey = (x, y) => y * 1024 + x;
  const h2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // 下雨时哪里会积水：成片的低洼处（平滑噪声），不是满地随机的点
  const lowSpot = (x, y) => { const i = Math.floor(x / 2.2), j = Math.floor(y / 2.2), fx = x / 2.2 - i, fy = y / 2.2 - j, a = h2(i, j), b = h2(i + 1, j), c = h2(i, j + 1), d = h2(i + 1, j + 1); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy > 0.7; };
  const pudOK = (g) => { const Gd = W.G; return g === Gd.GRASS || g === Gd.PATH || g === Gd.SAND || g === Gd.PLAZA || g === Gd.PAVE; };
  // 这一格现在是什么：0 干的，1 河 / 池塘 / 海，2 水洼，3 冰
  function wetKind(x, y) {
    const room = S.island; if (!room || x < 0 || y < 0 || x >= room.W || y >= room.H) return 0;
    const k = wkey(x, y); let v = wetC.get(k); if (v !== undefined) return v;
    const g = W.gAt(room, x, y);
    if (ice.has(k)) v = 3;
    else if (W.isWater(g)) v = 1;
    else if (pudOK(g) && (pud.has(k) || (rainW > 0.5 && lowSpot(x, y))) && !torchNear(x + 0.5, y + 0.5)) v = 2;
    else v = 0;
    wetC.set(k, v); return v;
  }
  const wetAt = (x, y) => { const v = wetKind(x, y); return v === 1 || v === 2; };
  Z.wetAt = wetAt; Z.wetKind = wetKind; Z.rainWet = () => rainW;
  Z.pour = (x, y, sec) => { const room = S.island; if (!room || !isle() || !pudOK(W.gAt(room, x, y))) return false; pud.set(wkey(x, y), sec || 45); wetC.delete(wkey(x, y)); return true; };
  Z.canPour = (x, y) => !!(sg && isle() && S.island && pudOK(W.gAt(S.island, x, y)) && !pud.has(wkey(x, y)) && !W.objAt(S.island, x, y, S.t));
  function updWet(dt) {
    rainW = Math.max(0, Math.min(1, rainW + (S.weather === 'rain' ? dt / 10 : -dt / 45)));
    if ((wetCT -= dt) <= 0) { wetCT = 0.4; wetC.clear(); }
    for (const [k, t] of pud) { if (t - dt <= 0) { pud.delete(k); wetC.delete(k); } else pud.set(k, t - dt); }
    for (const [k, t] of ice) { if (t - dt <= 0) { ice.delete(k); wetC.delete(k); } else ice.set(k, t - dt); }
    for (let i = arcs.length - 1; i >= 0; i--) if ((arcs[i].t += dt) > arcs[i].life) arcs.splice(i, 1);
  }
  // 放电顺着水走：direct 是被直接电到的；返回 { tiles: 电流走过的水格, hits: Map(怪 → 从落点到它脚下的路) }
  function conduct(direct) {
    const seen = new Map(), q = [], hits = new Map();
    for (const a of direct) { if (KIND[a.k].fly) continue; const x = Math.floor(a.x), y = Math.floor(a.y), k = wkey(x, y); if (wetAt(x, y) && !seen.has(k)) { seen.set(k, -1); q.push(x, y); } }
    for (let i = 0; i < q.length && seen.size < 120; i += 2) {
      const x = q[i], y = q[i + 1], k0 = wkey(x, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = wkey(nx, ny); if (seen.has(k) || !wetAt(nx, ny)) continue; seen.set(k, k0); q.push(nx, ny); }
    }
    if (seen.size) for (const a of foes) {
      if (a.dead || a.cap || a.rise > 0 || KIND[a.k].fly || direct.includes(a)) continue;
      let k = wkey(Math.floor(a.x), Math.floor(a.y)); if (!seen.has(k)) continue;
      const path = [[a.x, a.y]]; for (let n = 0; k !== -1 && n < 200; n++) { path.push([(k % 1024) + 0.5, Math.floor(k / 1024) + 0.5]); k = seen.get(k); }
      hits.set(a, path.reverse());
    }
    return { tiles: [...seen.keys()], hits };
  }
  Z.conduct = conduct;
  // 一次电击的全部后果：直接命中的 + 水里连带的。站在水里的会被电麻（动不了）
  function shock(direct, dmg, src) {
    const c = conduct(direct), stunT = 1.5;
    for (const a of direct.slice()) { const wet = !KIND[a.k].fly && wetAt(Math.floor(a.x), Math.floor(a.y)); hurtFoe(a, dmg, null, 0, src); if (wet && !a.dead && !KIND[a.k].boss) { a.stun = Math.max(a.stun || 0, stunT); a.shk = stunT; a.chg = null; } }
    let n = 0;
    for (const [a, path] of c.hits) {
      n++; arcs.push({ pts: path, t: 0, life: 0.34 });
      fxs.push({ k: 'bolt', x: a.x, y: a.y, x2: a.x, y2: a.y - KIND[a.k].h / T * 0.7, t: 0, life: 0.2, col: '255,246,170' });
      hurtFoe(a, dmg, null, 0, src); if (!a.dead && !KIND[a.k].boss) { a.stun = Math.max(a.stun || 0, stunT); a.shk = stunT; a.chg = null; }
    }
    if (c.tiles.length) arcs.push({ tiles: c.tiles, t: 0, life: 0.42 });
    if (n) {
      const f = direct[0]; S.floats.push({ text: plain('导电') + ' ×' + n, col: '#ffe46a', x: f.x, y: f.y - 1.5, t: 0, big: 1.2, dx: 0 });
      A.play('zap'); R().shake(1.5 + Math.min(3, n * 0.5));
      const h = hero(); if (h && !h.wetTip) { h.wetTip = 1; banner('水会导电！', '把外星人引进水里，电网桩一下全麻住', 'won'); }
    }
    return { direct: direct.length, conducted: n, tiles: c.tiles.length };
  }
  Z.shock = shock;
  // 冰冻塔的寒气碰到水：站在水里的直接冻住，这片水结一会儿冰（冰面不导电，也不再拖慢脚步）
  function frostWater(t, rr) {
    let n = 0;
    for (const a of foes.slice()) { if (a.dead || a.cap || KIND[a.k].fly || KIND[a.k].boss || Math.hypot(a.x - t.x, a.y - t.y) >= rr) continue; if (wetAt(Math.floor(a.x), Math.floor(a.y))) { Z.freeze(a, 2.4); n++; } }
    const R0 = Math.ceil(rr), tx = Math.floor(t.x), ty = Math.floor(t.y), list = [];
    for (let y = ty - R0; y <= ty + R0; y++) for (let x = tx - R0; x <= tx + R0; x++) if (Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y) < rr && wetAt(x, y)) list.push(wkey(x, y));
    for (const k of list) { ice.set(k, 5); wetC.delete(k); }
    return n;
  }
  const pudSpr = [], iceSpr = [];
  // 水洼 / 冰面的贴图：m 是四条边里哪几条挨着干地（1 左 2 右 4 上 8 下）；两条干边夹的角切圆，干边描一道深色的湿痕
  function wetSprites() {
    if (pudSpr.length) return;
    const GL = [[[5, 5, 4], [8, 11, 3]], [[3, 8, 3], [9, 4, 4]], [[6, 12, 4], [10, 7, 2]]];
    for (let v = 0; v < 3; v++) for (let f = 0; f < 2; f++) for (let m = 0; m < 16; m++) for (const ic of [0, 1]) {
      const L = m & 1, R = m & 2, U = m & 4, D = m & 8, p = new P_(16, 16);
      const cut = (x, y) => (L && U && x + y < 3) || (R && U && (15 - x) + y < 3) || (L && D && x + (15 - y) < 3) || (R && D && (15 - x) + (15 - y) < 3) || x < 0 || y < 0 || x > 15 || y > 15;
      const edge = (x, y) => (L && x === 0) || (R && x === 15) || (U && y === 0) || (D && y === 15) || (L && U && x + y === 3) || (R && U && (15 - x) + y === 3) || (L && D && x + (15 - y) === 3) || (R && D && (15 - x) + (15 - y) === 3);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!cut(x, y)) p.p(x, y, ic ? (edge(x, y) ? 'rgba(126,176,226,0.95)' : 'rgba(210,238,255,0.88)') : edge(x, y) ? 'rgba(40,80,128,0.5)' : 'rgba(86,142,208,0.44)');
      if (ic) { for (const [x, y, n] of [[3 + v, 5, 4], [9 - v, 10, 4], [5, 13, 2]]) for (let i = 0; i < n; i++) if (!cut(x + i, y - i) && !edge(x + i, y - i)) p.p(x + i, y - i, '#ffffff'); }
      else for (const [x, y, n] of GL[v]) for (let i = 0; i < n; i++) { const X = x + i + f; if (!cut(X, y) && !edge(X, y)) p.p(X, y, 'rgba(206,234,255,0.8)'); }
      (ic ? iceSpr : pudSpr)[(v * 2 + f) * 16 + m] = p.c;
    }
  }
  // 碎块弹跳、地上的痕迹慢慢淡掉
  function updBits(dt) {
    for (let i = chunks.length - 1; i >= 0; i--) {
      const c = chunks[i]; c.t += dt; if (c.t > c.life) { chunks.splice(i, 1); continue; }
      c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 22 * dt; c.z += c.vz * dt;
      if (c.z <= 0) { c.z = 0; if (c.vz < -1.2) { c.vz = -c.vz * 0.42; c.vx *= 0.6; c.vy *= 0.6; } else { c.vz = 0; c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt); } }
    }
    for (let i = decals.length - 1; i >= 0; i--) if ((decals[i].t += dt) > decals[i].life) decals.splice(i, 1);
  }
  // 能力卡打开时整个游戏停住
  const blk0 = U.blocking;
  U.blocking = () => blk0() || cardOpen;

  /* ================= 外星人 ================= */
  const KIND = {
    grub: { n: '绿豆仔', hp: 3, sp: 2.3, dmg: 1, xp: 3, r: 0.36, w: 16, h: 16, cap: 'f_cgrub', score: 30, crys: 0.35 },
    jelly: { n: '果冻怪', hp: 9, sp: 1.5, dmg: 1, xp: 6, r: 0.48, w: 22, h: 19, cap: 'f_cjelly', score: 60, crys: 0.6, split: 1 },
    mech: { n: '铁皮机甲', hp: 24, sp: 1.05, dmg: 2, xp: 14, r: 0.55, w: 24, h: 26, cap: 'f_cmech', score: 150, crys: 1, armor: 0.5 },
    eye: { n: '飞眼', hp: 7, sp: 1.9, dmg: 1, xp: 8, r: 0.42, w: 22, h: 17, cap: 'f_ceye', score: 80, crys: 0.6, fly: 1, ranged: 1 },
    boss: { n: '大眼王', hp: 220, sp: 0.75, dmg: 2, xp: 120, r: 1.1, w: 48, h: 40, score: 2000, crys: 6, fly: 1, boss: 1 },
  };
  const foes = [], bolts = [], orbs = [], gems = [], fxs = [], chunks = [], decals = [];
  const vr = Math.random; // 只影响画面的随机数（不打乱每日挑战的种子）
  // 顿帧（有间隔，满屏怪死的时候不会一直卡）、手机震动、挨打红边
  let lastStop = 0, lastBuzz = 0, hurtEl = null;
  function stopT(t) { const n = performance.now(); if (n - lastStop < 140) return; lastStop = n; S.freeze = Math.max(S.freeze || 0, t); }
  const touchy = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function buzz(ms) { const n = performance.now(); if (!touchy || !navigator.vibrate || n - lastBuzz < 90 || (S.save && S.save.novib)) return; lastBuzz = n; try { navigator.vibrate(ms); } catch (e) { /* 不支持就算了 */ } }
  function hurtFlash(big) { if (!hurtEl) { hurtEl = document.createElement('div'); hurtEl.id = 'hurtfx'; document.body.append(hurtEl); } hurtEl.classList.remove('on', 'big'); void hurtEl.offsetWidth; hurtEl.classList.add('on'); if (big) hurtEl.classList.add('big'); }
  const emote = (a, c, life) => { a.emo = { c, t: 0, life: life || 0.9 }; };
  function decal(k, x, y, r, c) {
    const b = [[0, 0, r]], n = k === 'slime' ? 1 : 3 + Math.floor(vr() * 3);
    for (let i = 0; i < n; i++) { const an = vr() * PI * 2, d = r * (k === 'slime' ? 0.5 : 0.9 + vr() * 0.8); b.push([Math.cos(an) * d, Math.sin(an) * d * 0.6, r * (k === 'slime' ? 0.6 : 0.18 + vr() * 0.25)]); }
    decals.push({ k, x, y, b, c, a: k === 'scorch' ? 0.42 : k === 'slime' ? 0.4 : k === 'oil' ? 0.55 : 0.5, t: 0, life: k === 'slime' ? 6 : 14 });
    if (decals.length > 70) decals.shift();
  }
  function burst(a, ux, uy, pal, n) {
    const K = KIND[a.k], h = K.h / T * 0.5 + (K.fly ? 0.4 : 0); pal = pal || PAL[a.k]; n = n || (K.boss ? 44 : Math.round(6 + K.w * 0.4));
    for (let i = 0; i < n; i++) { const an = vr() * PI * 2, sp = 1 + vr() * 3.5; chunks.push({ x: a.x, y: a.y, z: h, vx: Math.cos(an) * sp + ux * 2.5, vy: Math.sin(an) * sp * 0.6 + uy * 2, vz: 3 + vr() * 5, c: pal[Math.floor(vr() * pal.length)], s: vr() < 0.3 ? 3 : 2, t: 0, life: 1.1 + vr() * 0.9 }); }
    while (chunks.length > 280) chunks.shift();
  }
  const ICE = ['#e8f8ff', '#a8e0ff', '#78c0f0', '#ffffff'];
  Z.foes = () => foes;
  let sg = null; // 当前的围城：{ st: warn|wave|gap|end, wave, waves, t, queue, core, portal, boss }
  let cd = 100, hudKey = '';
  Z.active = () => !!sg;
  Z.busy = () => !!sg && (sg.st === 'warn' || foes.length > 0 || sg.queue.length > 0);
  Z.siege = () => sg;
  const isle = () => S.room && S.room === S.island;
  function coreAt() { const u = S.save && S.save.ufo; if (u && u.x != null) return { x: u.x + 0.5, y: u.y + 0.6 }; return { x: W.SPAWN.x, y: W.SPAWN.y }; }
  function level() { const h = hero(); return arc() ? Math.floor(arc().t / 30) + Math.floor(h.lv / 3) : (h.sg || 0) + Math.floor(h.lv / 4); }
  function spawn(k, x, y) {
    const K = KIND[k], lv = level(), f = 1 + 0.14 * lv;
    const a = { k, x, y, hp: Math.round(K.hp * (K.boss ? 1 + 0.25 * lv : f)), sp: K.sp * (1 + Math.min(0.3, lv * 0.03)) * (0.9 + rnd() * 0.2), t: 0, ph: rnd() * 4, dir: 1, kx: 0, ky: 0, flash: 0, atk: 0, shoot: 1 + rnd() * 2, rise: 0.5, slowT: 0, zapT: 0, spkT: 0, frT: 0,
      sq: 0, frz: 0, stun: 0, fear: 0, cc: 2.5 + vr() * 2.5, nb: vr() * 3, bl: 0, emo: null, lg: 0, lgx: 0, lgy: 0 };
    a.max = a.hp; foes.push(a); return a;
  }
  // 登陆点：离基地 9–20 格的沙滩（找不到就随便一块空地）
  function landing(core) {
    const room = S.island, Gd = W.G; let best = null;
    for (let k = 0; k < 400; k++) {
      const a = rnd() * PI * 2, d = (arc() ? 9 : 12) + rnd() * (arc() ? 5 : 8), x = Math.floor(core.x + Math.cos(a) * d), y = Math.floor(core.y + Math.sin(a) * d * 0.85);
      if (x < 2 || y < 2 || x >= room.W - 2 || y >= room.H - 2) continue;
      const g = W.gAt(room, x, y); if (W.isWater(g) || W.solidAt(room, x, y, S.t) || W.doorAt(x, y)) continue;
      if (g === Gd.SAND) return { x: x + 0.5, y: y + 0.5 };
      if (!best && k > 150) best = { x: x + 0.5, y: y + 0.5 };
    }
    return best || { x: core.x + 10, y: core.y };
  }
  function waveList(w, last, boss) {
    const lv = level(), n = (arc() ? 5 : 4) + w * 2 + Math.min(12, lv), out = [];
    for (let i = 0; i < n; i++) {
      const r = rnd();
      if ((w >= 2 || lv >= 3) && r < 0.12 + lv * 0.01) out.push('mech');
      else if ((w >= 1 || lv >= 2) && r < 0.34) out.push('eye');
      else if (r < 0.6) out.push('jelly');
      else out.push('grub', 'grub');
    }
    if (last && boss) out.push('boss');
    return out;
  }
  function startSiege(now) {
    const h = hero(), core = coreAt(), a = arc();
    const boss = a ? false : (h.sg + 1) % 3 === 0;
    sg = { st: 'warn', t: 0, warn: now ? 0.6 : a ? 4 : 15, wave: 0, waves: a ? 99 : 3 + Math.min(2, Math.floor(h.sg / 2)), queue: [], qT: 0, core: { x: core.x, y: core.y, hp: 0, max: 0 }, portal: landing(core), boss, kills: 0, cap: 0, gap: 0 };
    sg.core.max = sg.core.hp = a ? 100 : 50 + 10 * Math.min(10, h.sg);
    A.play('siren'); A.play('portal');
    banner('外星人要登陆了！', a ? '外星人从海滩登陆，守住飞船舱' : '守住飞船舱', 'warn');
    { const h = hero(); if (h && !h.pourTip && game.hasTool('can') && towers.some((t) => t.v === 'f_zap')) { h.pourTip = 1; setTimeout(() => U.toast('在电网桩旁边的空地上泼一滩水：踩进去的外星人会一起被电麻'), 2600); } }
    hudKey = '';
  }
  Z.start = (now) => { if (!sg && isle()) startSiege(now); return !!sg; }; // 测试用
  function nextWave() {
    sg.wave++; sg.st = 'wave'; sg.t = 0;
    const a = arc(), last = !a && sg.wave >= sg.waves;
    sg.queue = waveList(sg.wave - 1, last, sg.boss);
    if (a && !a.boss && a.t > 128) { a.boss = 1; sg.queue.push('boss'); }
    if (sg.queue.includes('boss')) { banner('首领来了！', '大眼王登场', 'big'); A.play('meteor'); }
    else banner(a ? '第 ' + sg.wave + ' 波' : '第 ' + sg.wave + '/' + sg.waves + ' 波', null, 'warn');
    if (rnd() < 0.5 && !a) sg.portal = landing(sg.core);
    A.play('portal'); X() && X().ring && X().ring(sg.portal.x, sg.portal.y, 2.4, '200,140,255');
    hudKey = '';
  }
  function endSiege(won) {
    const h = hero(), a = arc();
    if (won) {
      const k = 1 + 0.25 * pk('greed'), c = Math.round((90 * sg.waves + 30 * sg.kills) * k / 10) * 10;
      h.sg++; h.won++;
      A.play('fanfare'); banner('守住了！', '+' + c + ' ' + D.COIN, 'won'); if (BI.C && BI.C.victory) BI.C.victory();
      if (P() && P().coinBurst) { game.coins(c); P().coinBurst(c, S.me.x, S.me.y - 1); } else game.coins(c);
      game.spill('xcrys', 2 + sg.waves, sg.core.x, sg.core.y, 0.8);
      Z.xp(20 * sg.waves);
    } else {
      h.sg++;
      const lost = Math.min(300, Math.floor(S.save.coins * 0.1));
      if (lost > 0) game.coins(-lost);
      A.play('err'); banner('基地被攻破了…', lost ? '外星人抢了莓币跑了' : null, 'warn'); if (BI.C && BI.C.defeat) BI.C.defeat();
      for (const f of foes) game.fx('spark', f.x, f.y - 0.5, 6, '#c8a8ff');
      foes.length = 0;
    }
    for (const g of gems) g.home = 1; // 地上的经验都飞过来
    orbs.length = 0; hz.length = 0; sg = null; cd = 200 + rnd() * 100; hudKey = '';
    A.fast = !!a; game.touch();
  }

  /* ================= 伤害 ================= */
  function dmgOf(base) { const c = rnd() < 0.12 * pk('crit'); return [base * (c ? 2 : 1), c]; }
  function hurtFoe(a, n, from, kb, src, crit) {
    if (a.dead || a.cap) return;
    const K = KIND[a.k]; if (src === 'bolt' && K.armor) n *= K.armor;
    if (a.frz > 0) { n *= 1.5; if (src === 'melee' || src === 'throw') { a.frz = 0; burst(a, 0, 0, ICE, 10); A.play('freeze'); } } // 冻住的怪更脆，一拳就碎冰
    if (a.daze > 0) { n *= 1.5; if (src === 'melee') crit = true; } // 首领砸完地晕着：这时候打最疼
    a.hp -= n; a.flash = 0.1; a.sq = Math.min(1, a.sq + (n >= 3 ? 1 : 0.55));
    let ux = 0, uy = 0;
    if (from) { const d = Math.hypot(a.x - from.x, a.y - from.y) || 1, k = (kb || 2) * (K.boss ? 0.15 : K.armor ? 0.5 : 1); ux = (a.x - from.x) / d; uy = (a.y - from.y) / d; a.kx += ux * k; a.ky += uy * k; }
    if (crit) { S.floats.push({ text: Math.round(n) + '!', col: '#ffd34a', x: a.x, y: a.y - K.h / T - 0.3, t: 0, big: 1.5, dx: vr() - 0.5 }); game.fx('spark', a.x, a.y - K.h / T / 2, 8, '#ffe070'); A.play('thump'); }
    else if (n >= 3) S.floats.push({ text: String(Math.round(n)), col: n >= 8 ? '#ffd34a' : '#fff4e0', x: a.x, y: a.y - K.h / T - 0.2, t: 0, big: n >= 8 ? 1.2 : 0, dx: (vr() - 0.5) * 0.8 });
    if (a.hp <= 0) kill(a, src, ux, uy);
    else { A.play('ahit'); if (a.k === 'grub' && vr() < 0.3) A.play('squeak', { em: 'subtle' }); if (a.k === 'mech' && n >= 3) game.fx('spark', a.x, a.y - 0.7, 4, '#ffe070'); }
  }
  Z.hurt = hurtFoe;
  Z.freeze = (a, t) => { if (!a || a.dead || KIND[a.k].boss) return; a.frz = Math.max(a.frz, t); a.chg = null; A.play('freeze'); burst(a, 0, -0.3, ICE, 6); };
  function kill(a, src, ux, uy) {
    const K = KIND[a.k]; a.dead = 1; ux = ux || 0; uy = uy || 0;
    if (game.stat) game.stat('kill');
    const i = foes.indexOf(a); if (i >= 0) foes.splice(i, 1);
    const mine = src === 'bolt' || src === 'melee' || src === 'throw';
    A.play('apop'); A.play('crunch', { em: K.boss || a.k === 'mech' ? 'strong' : 'subtle' });
    burst(a, ux, uy); game.fx('spark', a.x, a.y - 0.5, K.boss ? 40 : 8, K.fly ? '#c8a8ff' : '#9af07a');
    decal(a.k === 'mech' ? 'oil' : 'goo', a.x + ux * 0.3, a.y + uy * 0.2, K.boss ? 1.6 : 0.3 + (K.w / T) * 0.25, GOO[a.k]);
    if (X() && X().ring) X().ring(a.x, a.y, K.boss ? 4 : 0.9, K.fly ? '200,160,255' : '170,255,150');
    if (mine) { stopT(K.boss ? 0.12 : a.k === 'mech' ? 0.07 : 0.035); R().kick(ux * (a.k === 'mech' ? 3 : 1.6), uy * (a.k === 'mech' ? 2.4 : 1.2)); }
    if (a.k === 'mech') { R().punch(0.04); R().shake(2.5); buzz(30); }
    if (K.boss) { R().shake(16); R().punch(0.11); X() && X().slow && X().slow(0.9); S.freeze = 0.12; banner('打倒首领！', null, 'won'); A.play('boom'); buzz([60, 40, 140]); decal('scorch', a.x, a.y, 2.2, '30,22,26'); }
    // 绿豆仔胆小：同伴一死，旁边的吓得四散
    let sc = 0; for (const b of foes) if (b.k === 'grub' && !b.cap && b.rise <= 0 && Math.hypot(b.x - a.x, b.y - a.y) < 2.8) { b.fear = 0.9 + vr() * 0.7; emote(b, '!', 0.8); sc++; }
    if (sc) A.play('squeak');
    // 经验晶体
    let xp = K.xp; while (xp > 0) { const v = xp >= 10 ? 10 : xp >= 5 ? 5 : xp; xp -= v; gems.push({ x: a.x + (rnd() - 0.5) * 0.6, y: a.y + (rnd() - 0.5) * 0.4, v, t: 0, z: 0.6, vz: 3 + rnd() * 2, vx: (rnd() - 0.5) * 3, vy: (rnd() - 0.5) * 2 }); }
    if (rnd() < K.crys) game.spill('xcrys', Math.max(1, Math.round(K.crys)), a.x, a.y - 0.2, 0.5);
    if (K.split) { for (let k = 0; k < 2; k++) { const g = spawn('grub', a.x + (k ? 0.4 : -0.4), a.y); g.rise = 0; g.kx = (k ? 3 : -3); g.fear = 0.6; } }
    const h = hero(); h.kills[a.k] = (h.kills[a.k] || 0) + 1; if (sg) sg.kills++;
    const ar = arc(); if (ar) { ar.score += K.score; ar.kills = (ar.kills || 0) + 1; }
    if (P() && P().hit) P().hit('fight', a.x, a.y);
    if (BI.C && BI.C.onKill) BI.C.onKill(a, src);
    hudKey = '';
  }
  // 扔出去的东西砸下来：外星人也被砸
  const blast0 = M().blast;
  M().blast = function (x, y, r) {
    const n = blast0.apply(this, arguments) || 0; let k = 0;
    const R0 = r + 0.6 + 0.45 * pk('bomb'), dmg = 9 + 5 * pk('bomb');
    for (const a of foes.slice()) { const d = Math.hypot(a.x - x, a.y - y); if (d < R0) { hurtFoe(a, dmg * (1 - d / R0 * 0.4), { x, y }, 6, 'throw'); k++; } }
    if (k && pk('bomb')) { game.fx('spark', x, y - 0.4, 14, '#ff8a3a'); X() && X().ring && X().ring(x, y, R0, '255,170,90'); }
    if (k && isle()) { decal('scorch', x, y, Math.min(1.4, R0 * 0.45), '30,22,26'); R().punch(0.05); buzz(40); }
    return n + k;
  };
  // 主角挨打
  let iT = 0, downT = 0, shotT = 0, shotD = 0, hurtT = 0;
  function hurtMe(n, from) {
    const h = hero(); if (!h || iT > 0 || downT > 0 || cardOpen) return;
    if (S.me.inv > 0) { // 冲刺的无敌时间里躲开了：时间慢一下，奖励一点经验
      const now = performance.now(); if (now - (hurtMe.lastDodge || 0) > 600) { hurtMe.lastDodge = now; S.floats.push({ text: plain('闪避！'), col: '#9ff8ff', x: S.me.x, y: S.me.y - 1.6, t: 0, big: 1.2 }); A.play('whoosh'); if (X() && X().slow) X().slow(0.35); Z.xp(1); }
      return;
    }
    h.hp -= n; iT = 1; hurtT = 0.4; hudKey = '';
    A.play('hurt'); A.play('thump'); R().shake(2.5); S.freeze = 0.07; game.fx('spark', S.me.x, S.me.y - 0.8, 10, '#ff6a8a'); hurtFlash(n >= 2 || h.hp <= 1); buzz(n >= 2 ? 120 : 70); R().punch(0.025);
    if (from) { const d = Math.hypot(S.me.x - from.x, S.me.y - from.y) || 1, ux = (S.me.x - from.x) / d, uy = (S.me.y - from.y) / d; S.me.vx += ux * 7; S.me.vy += uy * 7; R().kick(ux * 4, uy * 3); }
    if (P() && P().breakCombo) P().breakCombo();
    if (h.hp <= 0) { h.hp = 0; downT = 2.2; A.play('miss'); banner('倒下了…', '在飞船舱旁边爬起来', 'warn'); }
  }
  Z.hurtMe = hurtMe;
  Z.alien = () => ({ SPR, eyeSpr, KIND, shoot, emote, capOk, foes, isle, arc });
  Z.foeNear = (r) => isle() && foes.some((a) => !a.rise && !a.cap && !a.dead && Math.hypot(a.x - S.me.x, a.y - S.me.y) < r);

  /* ================= 每帧（随游戏时间，慢动作和顿帧都算） ================= */
  const upd0 = M().update;
  M().update = function (dt) {
    upd0.apply(this, arguments);
    if (!S.started || !S.save || cardOpen) return;
    if (isle()) updWet(dt); // 积水、结冰不看有没有戴手环：下雨就该有水洼
    tick(dt);
  };
  let fireCd = 0, towerT = 0, towers = [], bigs = new Map();
  Z.bigAt = (i) => (bigs.get(i) || 0) > 0;
  function tick(dt) {
    const h = hero(); if (!h || !armed()) return;
    applyPerks();
    if (iT > 0) iT -= dt;
    if (shotT > 0) shotT -= dt; if (hurtT > 0) hurtT -= dt;
    if (downT > 0) { downT -= dt; if (downT <= 0) { const c = sg ? sg.core : coreAt(); S.me.x = c.x; S.me.y = c.y + 1.2; h.hp = maxHp(); iT = 2; hudKey = ''; game.fx('spark', S.me.x, S.me.y - 1, 16, '#6af8e0'); A.play('warp'); } }
    if (pk('regen') && h.hp < maxHp() && (regenT += dt) > 20) { regenT = 0; heal(1); }
    for (const [i, t] of bigs) { if (t - dt <= 0) bigs.delete(i); else bigs.set(i, t - dt); }
    if (!isle()) return; // 室内：外面的一切先停住
    // 什么时候来
    if (fight()) introTick(dt);
    else if (!sg) {
      const a = arc();
      if (a) { if (arcTowers && S.save.ufo && S.save.ufo.met) { arcTowers = 0; giveArcTowers(); } if (a.t > 6) startSiege(); }
      else if (!U.blocking() && !S.fishing && !(M().raid && M().raid()) && !(X() && (X().event() || X().crashing())) && !(P() && P().event && P().event())) { if ((cd -= dt) <= 0) startSiege(); }
    } else if (!Z.hold) updSiege(dt);
    updFoes(dt); updHz(dt); updBolts(dt); updOrbs(dt); updGems(dt); updTowers(dt); fire(dt); updBits(dt);
    for (let i = fxs.length - 1; i >= 0; i--) if ((fxs[i].t += dt) > fxs[i].life) fxs.splice(i, 1);
  }
  function updSiege(dt) {
    sg.t += dt;
    if (sg.st === 'warn') { if (sg.t >= sg.warn) nextWave(); return; }
    if (sg.st === 'wave') {
      if (sg.queue.length && (sg.qT -= dt) <= 0) {
        const k = sg.queue.shift(), p = sg.portal; spawn(k, p.x + (rnd() - 0.5) * 1.2, p.y + (rnd() - 0.5) * 0.8);
        sg.qT = k === 'boss' ? 1.5 : arc() ? 0.42 : 0.55; hudKey = '';
      }
      if (!sg.queue.length && !foes.length) {
        if (!arc() && sg.wave >= sg.waves) return endSiege(true);
        sg.st = 'gap'; sg.t = 0; A.play('ok', { em: 'strong' }); hudKey = '';
        sg.core.hp = Math.min(sg.core.max, sg.core.hp + Math.round(sg.core.max * 0.08)); // 两波之间基地自己修一点
      }
    } else if (sg.st === 'gap') { if (sg.t > (arc() ? 3 : 5)) nextWave(); }
    if (sg.core.hp <= 0) {
      const a = arc(); if (a) { banner('基地被毁！', null, 'warn'); a.left = 0; a.lost = 1; sg.core.hp = 0; return; }
      endSiege(false);
    }
  }
  const torchNear = (x, y) => M().defs && M().defs().some((d) => d.d === 'torch' && Math.hypot(d.x + 0.5 - x, d.y + 0.5 - y) < 2.6);
  function updFoes(dt) {
    const me = S.me, room = S.island, core = sg ? sg.core : coreAt(), down = downT > 0;
    for (const a of foes.slice()) {
      const K = KIND[a.k];
      a.t += dt; a.ph += dt * (K.fly ? 6 : a.k === 'grub' ? 7 : 8) * (a.slowT > 0 ? 0.5 : 1) * (a.frz > 0 || a.stun > 0 ? 0 : 1);
      if (a.flash > 0) a.flash -= dt; if (a.sq > 0) a.sq = Math.max(0, a.sq - dt * 6); if (a.lg > 0) a.lg -= dt;
      if (a.emo && (a.emo.t += dt) > a.emo.life) a.emo = null;
      if (a.t > a.nb) { a.bl = 0.13; a.nb = a.t + 1.8 + vr() * 3.5; } if (a.bl > 0) a.bl -= dt;
      if (!K.fly && Math.abs(a.kx) + Math.abs(a.ky) > 3.5 && (a.dT = (a.dT || 0) - dt) <= 0) { a.dT = 0.05; game.fx('dust', a.x, a.y, 1); } // 被打飞时拖一道土
      if (a.rise > 0) { a.rise -= dt; continue; }
      if (a.cap) { a.cap -= dt; if (a.cap <= 0) finishCapture(a); continue; }
      if (a.slowT > 0) a.slowT -= dt; if (a.zapT > 0) a.zapT -= dt; if (a.spkT > 0) a.spkT -= dt;
      const knock = () => { a.x += a.kx * dt; a.y += a.ky * dt; a.kx *= Math.pow(0.0015, dt); a.ky *= Math.pow(0.0015, dt); a.x = Math.max(1, Math.min(room.W - 1, a.x)); a.y = Math.max(1, Math.min(room.H - 1, a.y)); };
      if (K.boss && bossTick(a, dt, knock)) continue; // 首领出招中：自己控制走位
      if (a.frz > 0) { a.frz -= dt; knock(); if (a.frz <= 0) burst(a, 0, 0, ICE, 5); continue; } // 冻住：只会被打飞
      if (a.stun > 0) { a.stun -= dt; if (a.shk > 0) { a.shk -= dt; if ((a.shkT = (a.shkT || 0) - dt) <= 0) { a.shkT = 0.16; game.fx('spark', a.x + (Math.random() - 0.5) * 0.6, a.y - Math.random() * K.h / T, 1, '#fff4a8'); } } knock(); continue; } // 撞晕了 / 电麻了
      if (a.hst > 0) { a.hst -= dt; knock(); continue; } // 挨打硬直：被打的一瞬间动不了
      // 铁皮机甲：冲撞（先在地上亮一道红线，躲开就撞空）
      if (a.chg) {
        const c = a.chg; c.t += dt;
        if (c.ph === 'aim') { knock(); if (c.t >= 0.75) { c.ph = 'run'; c.t = 0; A.play('thud'); } continue; }
        a.x += c.ux * 8.5 * dt; a.y += c.uy * 8.5 * dt; knock(); a.ph += dt * 10;
        if ((a.dT = (a.dT || 0) - dt) <= 0) { a.dT = 0.04; game.fx('dust', a.x - c.ux * 0.4, a.y, 1); }
        const hitMe = !down && Math.hypot(me.x - a.x, me.y - a.y) < 0.85, hitCore = sg && Math.hypot(core.x - a.x, core.y - a.y) < 1.1;
        if (hitMe || hitCore || c.t > 0.6) {
          if (hitMe) hurtMe(2, a);
          else if (hitCore) { sg.core.hp -= 3; hudKey = ''; A.play('bash'); R().shake(4); game.fx('spark', core.x, core.y - 0.8, 10, '#ff8a6a'); }
          a.chg = null; a.stun = hitMe || hitCore ? 0.9 : 0.7; emote(a, '?', 1); a.kx = -c.ux * 2; a.ky = -c.uy * 2;
        }
        continue;
      }
      if (a.fear > 0) a.fear -= dt;
      // 目标：离主角近就追主角，否则去打基地
      const dm = Math.hypot(me.x - a.x, me.y - a.y), tgMe = !down && (a.hunt || dm < (K.ranged ? 6 : 4.2));
      let tx = tgMe ? me.x : core.x, ty = tgMe ? me.y : core.y;
      if (a.fear > 0) { tx = a.x + (a.x - me.x) * 3; ty = a.y + (a.y - me.y) * 3; } // 吓跑：背着主角跑
      const d = Math.hypot(tx - a.x, ty - a.y) || 0.01;
      let sp = a.sp * (a.slowT > 0 ? 0.5 : 1) * (a.fear > 0 ? 1.3 : 1) * (a.rage ? 1.35 : 1);
      const gx = Math.floor(a.x), gy = Math.floor(a.y);
      if (!K.fly) { if (W.isWater(W.gAt(room, gx, gy)) && !ice.has(wkey(gx, gy))) sp *= 0.38; const o = W.objAt(room, gx, gy, S.t); if (o && o.k === 'f' && (o.v === 'f_fence' || o.v === 'f_rootwall')) sp *= o.v === 'f_rootwall' ? 0.12 : 0.25; }
      if (torchNear(a.x, a.y)) sp *= 0.6;
      let mx = 0, my = 0;
      const keep = a.fear > 0 ? 0 : K.ranged ? 3.4 : K.boss ? 1.6 : 0.5 + K.r;
      if (d > keep) { mx = (tx - a.x) / d; my = (ty - a.y) / d; }
      else if (K.ranged && d < keep - 1) { mx = -(tx - a.x) / d; my = -(ty - a.y) / d; }
      // 互相挤开一点
      for (const b of foes) { if (b === a || b.rise > 0) continue; const dx = a.x - b.x, dy = a.y - b.y, dd = Math.hypot(dx, dy), rr = K.r + KIND[b.k].r; if (dd > 0.001 && dd < rr) { mx += (dx / dd) * (1 - dd / rr) * 1.6; my += (dy / dd) * (1 - dd / rr) * 1.6; } }
      a.x += (mx * sp + a.kx) * dt; a.y += (my * sp + a.ky) * dt;
      a.kx *= Math.pow(0.0015, dt); a.ky *= Math.pow(0.0015, dt);
      a.x = Math.max(1, Math.min(room.W - 1, a.x)); a.y = Math.max(1, Math.min(room.H - 1, a.y));
      if (Math.abs(mx) > 0.05) a.dir = mx > 0 ? 1 : -1;
      const moving = Math.abs(mx) + Math.abs(my) > 0.1;
      a.near = !K.ranged && a.fear <= 0 && d <= keep + 0.25;
      // 果冻怪走过的地方留下一道黏液，踩上去会变慢
      if (a.k === 'jelly' && moving && (a.slT = (a.slT || 0) - dt) <= 0) { a.slT = 0.42; decal('slime', a.x, a.y + 0.05, 0.32, '220,140,240'); }
      // 铁皮机甲：每一步地面都震一下
      const fr = Math.floor(a.ph) % 2;
      if (a.k === 'mech' && moving && fr !== a.lf) { a.lf = fr; if (dm < 7) { R().shake(0.7); A.play('stomp', { em: 'subtle' }); } game.fx('dust', a.x + (fr ? 0.3 : -0.3), a.y, 1); }
      if (a.k === 'mech' && (a.cc -= dt) <= 0 && d > 2 && d < 6 && a.slowT <= 0) { a.chg = { ph: 'aim', t: 0, ux: (tx - a.x) / d, uy: (ty - a.y) / d, L: Math.min(6.5, d + 1.2) }; a.cc = 5 + vr() * 3; emote(a, 'anger', 1); A.play('charge'); continue; }
      // 近战：贴上去就打（先缩一下蓄力，再往前一扑）
      if (a.near) {
        if ((a.atk -= dt) <= 0) {
          a.atk = K.boss ? 1.4 : tgMe ? 1 : 1.4; a.lg = 0.12; a.lgx = (tx - a.x) / d; a.lgy = (ty - a.y) / d;
          if (tgMe) hurtMe(K.dmg, a); else if (sg) { sg.core.hp -= K.dmg; hudKey = ''; A.play('bash'); game.fx('spark', core.x + (rnd() - 0.5), core.y - 0.8, 4, '#ff8a6a'); R().shake(1.5); }
        }
      } else if (!K.ranged) a.atk = Math.max(a.atk, 0.3);
      // 飞眼：射之前先亮一道瞄准线（最后一下才锁定，跑得快能躲开）
      if (K.ranged) {
        a.shoot -= dt;
        if (a.shoot < 0.6) {
          if (d >= 7.5 || a.fear > 0) { a.shoot = 0.6; a.aim = 0; }
          else { if (!a.aim) { a.aim = 1; A.play('aim', { em: 'subtle' }); } if (a.shoot > 0.15) { a.atx = tx; a.aty = ty - (tgMe ? 0.6 : 0.4); } }
        }
        if (a.shoot <= 0) {
          const sx = a.x, sy = a.y - 0.8, dd = Math.hypot(a.atx - sx, a.aty - sy) || 1;
          orbs.push({ x: sx, y: sy, vx: ((a.atx - sx) / dd) * 4.6, vy: ((a.aty - sy) / dd) * 4.6, t: 0, tgMe }); A.play('laser');
          a.aim = 0; a.shoot = 2.2 + rnd(); a.sq = 0.6;
        }
      }
    }
  }
  /* ================= 首领「大眼王」：每一招都有预警，看准了就能躲 =================
     凝视光束：先亮一道细线跟着你转，锁定时闪白，再扫过一片——往光束扫的反方向跑，或冲刺穿过去
     陨眼重砸：升空，地上亮红圈追着你，落地砸出一圈冲击波——冲刺的无敌时间正好能穿过波纹；砸完会晕一下，是还手的时候
     泪弹螺旋：缩一下蓄力，喷出几条旋转的泪弹，弹幕之间留着缝
     暴怒（半血）：招式连着出、更快；残血时连砸三下 */
  const hz = []; // 首领的危险区：光束、冲击波
  Z.hazards = hz;
  function bossTick(a, dt, knock) {
    const me = S.me, rg = a.rage ? 1 : 0;
    if (a.daze > 0) a.daze -= dt;
    if (!a.rage && a.hp < a.max * 0.5) { a.rage = 1; a.bp = null; a.bpT = 1.2; banner('大眼王暴怒了！', '招式会连着来', 'warn'); A.play('rage'); R().shake(9); R().punch(0.08); buzz(160); emote(a, 'anger', 1e9); }
    const bp = a.bp;
    if (!bp) {
      if (a.bpT == null) a.bpT = 2.2;
      if ((a.bpT -= dt) > 0) return false; // 空档：慢慢飘过来，也会贴身撞你
      const q = a.bq && a.bq.length ? a.bq : (a.bq = nextPlan(a));
      start(a, q.shift()); return true;
    }
    bp.t += dt; a.kx *= Math.pow(0.02, dt); a.ky *= Math.pow(0.02, dt);
    const d2me = Math.hypot(me.x - a.x, me.y - a.y) || 1;
    if (bp.k === 'gaze') {
      if (bp.ph === 'aim') { // 细线慢慢跟着主角转
        const want = Math.atan2(me.y - 0.5 - (a.y - 1), me.x - a.x); let da = want - bp.an; while (da > PI) da -= PI * 2; while (da < -PI) da += PI * 2; bp.an += da * Math.min(1, dt * (rg ? 5 : 3.5));
        a.dir = Math.cos(bp.an) < 0 ? -1 : 1;
        if (bp.t > (rg ? 0.62 : 0.8)) { bp.ph = 'lock'; bp.t = 0; A.play('aim'); bp.sw = (Math.random() < 0.5 ? -1 : 1) * (rg ? 1.15 : 0.85); }
      } else if (bp.ph === 'lock') { if (bp.t > 0.2) { bp.ph = 'fire'; bp.t = 0; A.play('laser'); A.play('zap'); R().shake(3); a.sq = 1; } }
      else if (bp.ph === 'fire') {
        const dur = rg ? 0.75 : 0.85, k = Math.min(1, bp.t / dur), an = bp.an - bp.sw / 2 + bp.sw * (k * k * (3 - 2 * k));
        bp.cur = an; R().shake(0.6);
        beamHit(a, an, 9); if (rg) beamHit(a, an + PI, 9);
        if (bp.t > dur) { bp.ph = 'rest'; bp.t = 0; }
      } else if (bp.t > (rg ? 0.25 : 0.45)) return done(a);
      return true;
    }
    if (bp.k === 'slam') {
      if (bp.ph === 'up') { a.bz = Math.min(2.4, (a.bz || 0) + dt * 6); moveTo(a, me.x, me.y, dt, 3.2); if (bp.t > 0.45) { bp.ph = 'mark'; bp.t = 0; A.play('charge'); bp.tx = me.x; bp.ty = me.y; } }
      else if (bp.ph === 'mark') { // 红圈先跟着主角，最后 0.25 秒锁死
        const lockT = rg ? 0.42 : 0.6;
        if (bp.t < lockT - 0.25) { bp.tx += (me.x - bp.tx) * Math.min(1, dt * 7); bp.ty += (me.y - bp.ty) * Math.min(1, dt * 7); }
        moveTo(a, bp.tx, bp.ty, dt, 9);
        if (bp.t > lockT) { bp.ph = 'drop'; bp.t = 0; A.play('whoosh'); }
      } else if (bp.ph === 'drop') {
        a.bz = Math.max(0, a.bz - dt * 26); a.x = bp.tx; a.y = bp.ty;
        if (a.bz <= 0) {
          A.play('boom'); A.play('stomp'); R().shake(rg ? 10 : 8); R().punch(0.06); buzz(90); S.freeze = 0.05;
          game.fx('dust', a.x, a.y, 18, '#b8a890'); decal('scorch', a.x, a.y, 1.4, '40,26,40');
          if (Math.hypot(me.x - a.x, me.y - a.y) < 1.6) hurtMe(2, a);
          hz.push({ k: 'wave', x: a.x, y: a.y, r: 0.6, R: rg ? 6 : 5.2, sp: 6.5, t: 0, hit: false });
          bp.n = (bp.n || 1) - 1;
          if (bp.n > 0) { bp.ph = 'up'; bp.t = 0; } else { bp.ph = 'daze'; bp.t = 0; a.daze = rg ? 1.0 : 1.5; emote(a, '?', 1); }
        }
      } else if (bp.ph === 'daze') { knock(); if (bp.t > (rg ? 1.0 : 1.5)) return done(a); }
      return true;
    }
    if (bp.k === 'tears') {
      if (bp.ph === 'wind') { a.sq = Math.max(a.sq, 0.5 + bp.t); if (bp.t > 0.45) { bp.ph = 'spray'; bp.t = 0; bp.e = 0; bp.rot = Math.random() * PI * 2; A.play('zap'); } }
      else if (bp.ph === 'spray') {
        const arms = rg ? 4 : 3, dur = rg ? 1.5 : 1.3;
        if ((bp.e -= dt) <= 0) { bp.e = rg ? 0.085 : 0.11; bp.rot += (rg ? 0.32 : 0.26) * (bp.dir || 1); for (let k = 0; k < arms; k++) { const an = bp.rot + (k / arms) * PI * 2; orbs.push({ x: a.x, y: a.y - 1, vx: Math.cos(an) * 3.6, vy: Math.sin(an) * 3.6, t: 0, tgMe: true }); } A.play('pew', { em: 'subtle' }); }
        if (bp.t > dur) { bp.ph = 'rest'; bp.t = 0; }
      } else if (bp.t > 0.5) return done(a);
      return true;
    }
    if (bp.k === 'call') { if (bp.t > 0.5) { for (let k = 0; k < (rg ? 3 : 2); k++) { const g = spawn('grub', a.x + (rnd() - 0.5) * 2.4, a.y + 0.8); g.rise = 0.3; } A.play('portal'); return done(a); } return true; }
    return done(a);
  }
  function nextPlan(a) {
    const low = a.hp < a.max * 0.2, rg = a.rage;
    a.cyc = (a.cyc || 0) + 1;
    if (low && !a.last3) { a.last3 = 1; return [{ k: 'slam', n: 3 }]; } // 残血：连砸三下
    const pool = ['gaze', 'slam', 'tears'].filter((k) => k !== a.lastK);
    const first = pool[Math.floor(rnd() * pool.length)];
    const plan = [{ k: first }];
    if (rg) { const p2 = ['gaze', 'slam', 'tears'].filter((k) => k !== first); plan.push({ k: p2[Math.floor(rnd() * p2.length)] }); } // 暴怒：两招连着来
    if (a.cyc % 3 === 0 && foes.length < 8) plan.push({ k: 'call' });
    return plan;
  }
  function start(a, p) {
    a.lastK = p.k; a.atk = 1.2;
    const me = S.me;
    a.bp = { k: p.k, t: 0, n: p.n || (p.k === 'slam' && a.rage ? 2 : 1), ph: p.k === 'gaze' ? 'aim' : p.k === 'slam' ? 'up' : p.k === 'tears' ? 'wind' : 'go', an: Math.atan2(me.y - 0.5 - (a.y - 1), me.x - a.x), dir: rnd() < 0.5 ? -1 : 1 };
    if (p.k === 'slam') A.play('whoosh');
    if (p.k === 'gaze') { emote(a, '!', 0.6); A.play('aim'); }
  }
  function done(a) { a.bp = null; a.bz = 0; a.bpT = a.bq && a.bq.length ? 0.35 : a.rage ? 0.7 : 1.2; return true; }
  function moveTo(a, x, y, dt, sp) { const d = Math.hypot(x - a.x, y - a.y); if (d < 0.02) return; const k = Math.min(d, sp * dt); a.x += ((x - a.x) / d) * k; a.y += ((y - a.y) / d) * k; a.dir = x < a.x ? -1 : 1; }
  function beamHit(a, an, L) { // 主角离光束的线段多近
    const me = S.me, ox = a.x, oy = a.y - 1, px = me.x - ox, py = me.y - 0.5 - oy, ux = Math.cos(an), uy = Math.sin(an), along = px * ux + py * uy;
    if (along < 0 || along > L) return; if (Math.abs(px * uy - py * ux) < 0.5) hurtMe(2, { x: me.x - ux, y: me.y - uy });
  }
  function updHz(dt) {
    const me = S.me;
    for (let i = hz.length - 1; i >= 0; i--) {
      const h = hz[i]; h.t += dt;
      if (h.k === 'wave') { h.r += h.sp * dt; if (h.r > h.R) { hz.splice(i, 1); continue; } if (!h.hit && Math.abs(Math.hypot(me.x - h.x, (me.y - h.y) / 0.8) - h.r) < 0.32) { h.hit = me.inv > 0 ? 'dodge' : true; hurtMe(1, h); } }
    }
  }
  function updOrbs(dt) {
    const me = S.me, core = sg ? sg.core : null;
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i]; o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.t > 3.5) { orbs.splice(i, 1); continue; }
      if (Math.hypot(o.x - me.x, o.y - (me.y - 0.6)) < 0.55) { orbs.splice(i, 1); hurtMe(1, o); continue; }
      if (core && Math.hypot(o.x - core.x, o.y - core.y) < 1) { orbs.splice(i, 1); core.hp -= 1; hudKey = ''; game.fx('spark', o.x, o.y, 5, '#c8a8ff'); }
    }
  }
  function updGems(dt) {
    const me = S.me, mag = 1.6 + 1.4 * pk('magnet');
    for (let i = gems.length - 1; i >= 0; i--) {
      const g = gems[i]; g.t += dt;
      if (g.z > 0 || g.vz > 0) { g.vz -= 18 * dt; g.z = Math.max(0, g.z + g.vz * dt); g.x += g.vx * dt; g.y += g.vy * dt; if (g.z === 0) g.vz = 0; }
      const d = Math.hypot(me.x - g.x, me.y - g.y);
      if (g.home || (d < mag && g.t > 0.35) || g.t > 25) {
        const sp = 7 + g.t * 2; g.x += ((me.x - g.x) / (d || 1)) * Math.min(d, sp * dt); g.y += ((me.y - 0.3 - g.y) / (d || 1)) * Math.min(d, sp * dt);
        if (d < 0.5) { gems.splice(i, 1); Z.xp(g.v); A.play('star'); }
      }
    }
  }

  /* ================= 手环：自动开火 ================= */
  function fire(dt) {
    if (!arc() && !(S.save.ufo && S.save.ufo.met)) return; // 开场还没拿到手环：只能用拳头
    if ((fireCd -= dt) > 0 || downT > 0 || U.blocking() || S.fishing) return;
    const me = S.me, R0 = 6;
    let best = null, bd = R0;
    for (const a of foes) { if (a.rise > 0 || a.cap) continue; const d = Math.hypot(a.x - me.x, a.y - me.y); if (d < bd) { bd = d; best = { x: a.x, y: a.y - KIND[a.k].h / T / 2 }; } }
    // 狼、野猪、乌鸦、狐狸也打；UFO 偷岛的小飞碟也能打（4 发一架）
    if (!best && M().hostile) for (const o of S.mobs) { if (!M().hostile(o)) continue; const d = Math.hypot(o.x - me.x, o.y - me.y); if (d < 5 && d < bd) { bd = d; best = { x: o.x, y: o.y - 0.4, mob: o }; } }
    const ev = X() && X().event && X().event();
    if (!best && ev && ev.ph === 'fight') for (const dr of ev.drones) { if (!dr.alive || dr.show < 1) continue; const d = Math.hypot(dr.x - me.x, dr.y - me.y); if (d < 7 && d < bd) { bd = d; best = { x: dr.x, y: dr.y - dr.z, drone: dr }; } }
    if (!best) { fireCd = 0.12; return; }
    fireCd = 0.45 * Math.pow(0.8, pk('rapid'));
    const n = 1 + pk('multi'), sx = me.x, sy = me.y - 0.9, a0 = Math.atan2(best.y - sy, best.x - sx);
    for (let k = 0; k < n; k++) {
      const an = a0 + (k - (n - 1) / 2) * 0.17, [dm, crit] = dmgOf(1.5 + 0.75 * pk('power'));
      bolts.push({ x: sx, y: sy, vx: Math.cos(an) * 14, vy: Math.sin(an) * 14, t: 0, dmg: dm, crit, pierce: pk('pierce'), hit: [], col: crit ? '#ffd34a' : '#6af8e0', mob: best.mob, drone: best.drone });
    }
    A.play('pew'); shotT = 0.22; shotD = Math.abs(Math.cos(a0)) > Math.abs(Math.sin(a0)) * 0.8 ? (Math.cos(a0) < 0 ? 1 : 2) : Math.sin(a0) < 0 ? 3 : 0;
    fxs.push({ k: 'muz', x: sx + Math.cos(a0) * 0.45, y: sy + Math.sin(a0) * 0.45, t: 0, life: 0.07 }); // 枪口火光 + 一点点后坐
    R().kick(-Math.cos(a0) * 0.5, -Math.sin(a0) * 0.4);
  }
  function updBolts(dt) {
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i]; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.home) { // 追踪光球：拐向最近的外星人
        let tg = null, bd = 6; for (const a of foes) { if (a.rise > 0) continue; const d = Math.hypot(a.x - b.x, a.y - 0.5 - b.y); if (d < bd) { bd = d; tg = a; } }
        if (tg) { const an = Math.atan2(tg.y - 0.5 - b.y, tg.x - b.x), sp = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx); let da = an - cur; while (da > PI) da -= PI * 2; while (da < -PI) da += PI * 2; const nn = cur + Math.max(-dt * 6, Math.min(dt * 6, da)); b.vx = Math.cos(nn) * sp; b.vy = Math.sin(nn) * sp; }
      }
      if (b.t > (b.life || 0.6)) { bolts.splice(i, 1); if (b.splash) splash(b); continue; }
      let gone = false;
      for (const a of foes) {
        if (a.rise > 0 || a.cap || b.hit.includes(a)) continue; const K = KIND[a.k];
        if (Math.hypot(a.x - b.x, a.y - K.h / T / 2 - b.y) < K.r + 0.25) {
          b.hit.push(a); if (b.splash) { splash(b); gone = true; break; }
          hurtFoe(a, b.dmg, { x: b.x - b.vx * 0.02, y: b.y - b.vy * 0.02 }, b.kb || 1.6, b.tower ? 'tower' : 'bolt', b.crit);
          if (b.big) { decal('scorch', a.x, a.y, 0.45, '30,22,26'); R().shake(1.5); }
          game.fx('spark', b.x, b.y, 3, b.col);
          if (b.pierce-- <= 0) { gone = true; break; }
        }
      }
      if (!gone && b.mob && S.mobs.includes(b.mob) && Math.hypot(b.mob.x - b.x, b.mob.y - 0.4 - b.y) < 0.55) { M().blast(b.mob.x, b.mob.y, 0.2); gone = true; }
      if (!gone && b.drone && b.drone.alive && Math.hypot(b.drone.x - b.x, b.drone.y - b.drone.z - b.y) < 0.7) {
        b.drone.zhp = (b.drone.zhp == null ? 4 : b.drone.zhp) - 1; game.fx('spark', b.x, b.y, 4, '#ffb040'); A.play('ahit');
        if (b.drone.zhp <= 0 && X().droneHit) X().droneHit({ x: b.drone.x, y: b.drone.y, z: 1, drone: b.drone });
        gone = true;
      }
      if (gone) bolts.splice(i, 1);
    }
  }
  function splash(b) { const r = b.splash; for (const a of foes.slice()) { const d = Math.hypot(a.x - b.x, a.y - 0.4 - b.y); if (d < r) { hurtFoe(a, b.dmg * (1 - d / r * 0.5), b, 1.2, 'tower'); a.slowT = Math.max(a.slowT, 1.2); } } game.fx('spark', b.x, b.y, 8, '#e090f0'); fxs.push({ k: 'ring', x: b.x, y: b.y + 0.3, r, t: 0, life: 0.3, col: '230,140,240' }); }

  /* ================= 炮塔 ================= */
  function scanTowers() {
    const R_ = S.island, prev = new Map(towers.map((t) => [t.i, t])); towers = [];
    for (const [i, o] of R_.ovr) if (isTower(o)) { const q = prev.get(i); towers.push({ i, x: (i % R_.S) + 0.5, y: ((i / R_.S) | 0) + 0.5, v: o.v, lv: o.lv || 1, cd: q ? q.cd : rnd() }); }
  }
  Z.towers = () => towers;
  function nearest(x, y, r, fly) { let best = null, bd = r; for (const a of foes) { if (a.rise > 0 || a.cap) continue; if (fly === false && KIND[a.k].fly) continue; const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = a; } } return best; }
  function updTowers(dt) {
    if ((towerT -= dt) <= 0) { towerT = 0.7; scanTowers(); }
    if (!foes.length) return;
    const over = Math.pow(1.2, pk('over')), tame = 1 + 0.25 * pk('tamer');
    for (const t of towers) {
      const big = Z.bigAt(t.i), lv = t.lv, kd = big ? 2 : 1, kr = big ? 2 : 0, def = TW[t.v] || { def: 'sling', r: 5.5 };
      const rr = (def.r || 5) + 0.4 * (lv - 1) + kr, top = { x: t.x, y: t.y - 1.1 * (big ? 1.5 : 1) };
      t.cd -= dt * over;
      if (def.def === 'frost') { for (const a of foes) if (Math.hypot(a.x - t.x, a.y - t.y) < rr) a.slowT = Math.max(a.slowT, 0.3); if (t.cd <= 0) { t.cd = 1.6; let n = 0; for (const a of foes.slice()) if (Math.hypot(a.x - t.x, a.y - t.y) < rr) { hurtFoe(a, 0.6 * lv * kd, null, 0, 'tower'); a.slowT = 1.6; n++; } if (n) { frostWater(t, rr); fxs.push({ k: 'ring', x: t.x, y: t.y, r: rr, t: 0, life: 0.45, col: '170,220,255' }); A.play('shock', { em: 'subtle' }); ta(t.i).rk = 1; } } continue; }
      if (t.cd > 0) continue;
      const tg = nearest(t.x, t.y, rr, def.def === 'ceye' || def.def === 'laser' ? undefined : def.def === 'sling' ? false : undefined);
      if (!tg) { t.cd = 0.15; continue; }
      const ty = tg.y - KIND[tg.k].h / T / 2;
      switch (def.def) {
        case 'laser': { t.cd = 0.38; hurtFoe(tg, (1 + 0.5 * (lv - 1)) * kd, null, 0, 'tower'); const an = Math.atan2(ty - (t.y - 0.69), tg.x - t.x), o0 = big ? top : { x: t.x + Math.cos(an) * 0.38, y: t.y - 0.69 + Math.sin(an) * 0.38 }; fxs.push({ k: 'beam', x: o0.x, y: o0.y, x2: tg.x, y2: ty, t: 0, life: 0.09, col: '110,248,224' }); A.play('laser'); break; }
        case 'well': {
          t.cd = Math.max(2.2, 4.6 - 0.6 * lv); let n = 0;
          for (const a of foes.slice()) { const d = Math.hypot(a.x - t.x, a.y - t.y); if (d < rr && !KIND[a.k].boss) { a.kx += ((t.x - a.x) / (d || 1)) * Math.min(9, d * 3); a.ky += ((t.y - a.y) / (d || 1)) * Math.min(9, d * 3); n++; } }
          if (n) { setTimeout(() => { for (const a of foes.slice()) if (Math.hypot(a.x - t.x, a.y - t.y) < 1.8) hurtFoe(a, 2 * lv * kd, null, 0, 'tower'); fxs.push({ k: 'ring', x: t.x, y: t.y, r: 1.8, t: 0, life: 0.35, col: '200,150,255' }); R().shake(2); }, 380); fxs.push({ k: 'pull', x: t.x, y: t.y, r: rr, t: 0, life: 0.5, col: '170,120,255' }); A.play('warp'); }
          else t.cd = 0.3;
          break;
        }
        case 'zap': {
          t.cd = 1.3; const hit = [tg]; let cur = tg;
          for (let k = 0; k < 1 + lv; k++) { let nx = null, nd = 2.2; for (const a of foes) { if (hit.includes(a) || a.rise > 0) continue; const d = Math.hypot(a.x - cur.x, a.y - cur.y); if (d < nd) { nd = d; nx = a; } } if (!nx) break; hit.push(nx); cur = nx; }
          let px = top.x, py = top.y; for (const a of hit) { const ay = a.y - KIND[a.k].h / T / 2; fxs.push({ k: 'bolt', x: px, y: py, x2: a.x, y2: ay, t: 0, life: 0.16, col: '255,240,140' }); px = a.x; py = ay; }
          shock(hit, 2.5 * lv * kd, 'tower'); A.play('shock'); break;
        }
        case 'sling': t.cd = 1.4; shoot(top, tg, ty, { dmg: 1.5 * kd, col: '#b8b0a0', life: 0.7, sp: 11 }); A.play('twang'); break;
        case 'cgrub': t.cd = 0.42; shoot(top, tg, ty, { dmg: 1 * lv * tame * kd, col: '#9af07a', sp: 13 }); A.play('pew', { em: 'subtle' }); break;
        case 'cjelly': t.cd = 1.4; shoot(top, tg, ty, { dmg: 3 * lv * tame * kd, col: '#e090f0', sp: 8, splash: 1.3 + 0.2 * lv, life: Math.hypot(tg.x - top.x, ty - top.y) / 8 }); A.play('ahit'); break;
        case 'cmech': t.cd = 2.2; shoot(top, tg, ty, { dmg: 9 * lv * tame * kd, col: '#ffb040', sp: 12, kb: 7, big: 1 }); A.play('thud'); R().shake(1.5); break;
        case 'ceye': t.cd = 1; shoot(top, tg, ty, { dmg: 2 * lv * tame * kd, col: '#ff8ad0', sp: 7, home: 1, life: 1.6 }); A.play('laser'); break;
      }
      const q = ta(t.i); q.rk = 1; q.at = Math.atan2(ty - (t.y - 0.69), tg.x - t.x);
    }
  }
  // 炮塔的小动画：激光头转向目标、冰冻塔飘雪、引力井光球绕圈、电网冒火花、收编来的炮塔一蹦一蹦
  const TA = new Map(); const ta = (i) => { let q = TA.get(i); if (!q) TA.set(i, (q = { at: 0, cur: 0, rk: 0, lt: 0 })); return q; };
  Z.isTw = (v) => !!TW[v];
  Z.towerFx = function (o, i, bx, by, zz, list, halos, clock) {
    const it = list[list.length - 1], q = ta(i), def = TW[o.v].def, dt = Math.min(0.1, Math.max(0, clock - q.lt)); q.lt = clock;
    q.rk = Math.max(0, q.rk - dt * 6);
    if (Z.bigAt(i)) return;
    if (def === 'laser') {
      if (!foes.length || clock - (q.ft || 0) > 2) q.at = Math.sin(clock * 0.5 + i) * 1.1 + (Math.sin(i) > 0 ? 0 : PI);
      if (q.rk > 0.9) q.ft = clock;
      let da = q.at - q.cur; while (da > PI) da -= PI * 2; while (da < -PI) da += PI * 2; q.cur += Math.max(-dt * 9, Math.min(dt * 9, da));
      it.s = LASER_BODY;
      const c = Math.cos(q.cur), sn = Math.sin(q.cur), L = 6 - q.rk * 2.5;
      list.push({ z: zz + (sn > 0.2 ? 0.02 : -0.02), fn: (g, cx, cy) => {
        const hx = bx - cx, hy = by - 19 - cy;
        g.fillStyle = OUTL; for (let k = 2; k <= L; k++) g.fillRect(Math.round(hx + c * k) - 1, Math.round(hy + sn * k) - 1, 3, 3);
        g.fillStyle = '#6a7080'; for (let k = 2; k <= L; k++) g.fillRect(Math.round(hx + c * k), Math.round(hy + sn * k), 1, 1);
        g.fillStyle = q.rk > 0.5 ? '#ffffff' : '#6af8e0'; g.fillRect(Math.round(hx + c * L), Math.round(hy + sn * L), 1, 1);
        if (sn > 0.2) { g.fillStyle = '#6af8e0'; g.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 2, 2); }
      } });
      halos.push([bx + c * L, by - 19 + sn * L, 3 + q.rk * 5, '110,248,224', 0.5 + q.rk * 0.5, 0]);
    } else if (def === 'frost') {
      list.push({ z: zz + 0.02, fn: (g, cx, cy) => { for (let k = 0; k < 5; k++) { const ph = (clock * 0.45 + k / 5 + i * 0.13) % 1, x = bx - cx + Math.sin(clock * 1.7 + k * 1.9) * 6, y = by - 26 - cy + ph * 18; g.fillStyle = 'rgba(235,250,255,' + (0.9 * Math.sin(ph * PI)).toFixed(2) + ')'; g.fillRect(Math.round(x), Math.round(y), 1, 1); if (k % 2) { g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); } } } });
      halos.push([bx, by - 18, 9 + Math.sin(clock * 2 + i) * 1.5 + q.rk * 6, '170,220,255', 0.45 + q.rk * 0.4, 0]);
    } else if (def === 'well') {
      for (let k = 0; k < 3; k++) {
        const an = clock * (2.2 + q.rk * 6) + k * 2.094, ox = Math.cos(an) * 7, oy = Math.sin(an) * 2.5, front = oy > 0;
        list.push({ z: zz + (front ? 0.02 : -0.02), fn: (g, cx, cy) => { const x = Math.round(bx + ox - cx), y = Math.round(by - 16 + oy - cy); g.fillStyle = '#6a3aa8'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = front ? '#e8d8ff' : '#a070f0'; g.fillRect(x, y, 1, 1); } });
      }
      halos.push([bx, by - 16, 8 + q.rk * 8, '190,140,255', 0.5 + q.rk * 0.4, 1]);
    } else if (def === 'zap') {
      if (Math.sin(clock * 13 + i * 3) > 0.55 || q.rk > 0.5) {
        list.push({ z: zz + 0.02, fn: (g, cx, cy) => { g.strokeStyle = 'rgba(255,244,176,0.95)'; g.lineWidth = 1; g.beginPath(); let x = bx - cx, y = by - 21 - cy; g.moveTo(x, y); for (let k = 0; k < 3; k++) { x += (vr() - 0.5) * 7; y += -1 + vr() * 4; g.lineTo(Math.round(x) + 0.5, Math.round(y) + 0.5); } g.stroke(); } });
        halos.push([bx, by - 21, 6, '255,240,140', 0.8, 1]);
      }
    } else if (TW[o.v].cap) {
      it.y -= Math.sin(clock * 4 + i) > 0.3 ? 1 : 0;
      if (Math.sin(clock * 0.9 + i * 2) > 0.97) halos.push([bx + 4, by - 22, 3, '110,248,224', 0.9, 0]);
    }
    if (q.rk > 0.4) it.y += 1; // 开炮时往下一沉
  };
  function shoot(from, tg, ty, o) {
    const d = Math.hypot(tg.x - from.x, ty - from.y) || 1, sp = o.sp || 12;
    bolts.push({ x: from.x, y: from.y, vx: ((tg.x - from.x) / d) * sp, vy: ((ty - from.y) / d) * sp, t: 0, dmg: o.dmg, pierce: 0, hit: [], col: o.col, tower: 1, kb: o.kb, splash: o.splash, life: o.life || 0.7, home: o.home, big: o.big });
  }

  /* ================= 收编 / 近战 / 升级炮塔 / 放大炮塔 ================= */
  const capOk = (a) => !KIND[a.k].boss && a.hp / a.max <= 0.35 + 0.12 * pk('tamer');
  function frontFoe() {
    if (!isle()) return null;
    const f = game.front(), c = { x: f.x + 0.5, y: f.y + 0.6 }, m = S.me; let best = null, bd = game.mode && game.mode() === 'atk' ? 2.5 : 1.5; // 攻击键：够得着的范围更大，会扑过去

    for (const a of foes) { if (a.rise > 0 || a.cap) continue; const d = Math.min(Math.hypot(a.x - c.x, a.y - c.y), Math.hypot(a.x - m.x, a.y - m.y) - 0.15); if (d < bd + KIND[a.k].r * 0.6) { bd = d; best = a; } }
    return best;
  }
  /* 近战：三连击（第三下是旋风收尾）+ 冲刺中出手伤害更高 + 按住蓄力、松手旋风斩 */
  let combo = 0, comboT = -9, chargeT = 0, chargeOn = false;
  const tool = () => (game.hasTool('axe') ? 'axe' : 'shovel');
  function melee(a) {
    const me = S.me, now = performance.now() / 1000;
    combo = now - comboT < 0.62 ? (combo + 1) % 3 : 0; comboT = now;
    if (combo === 2) return spin(false);
    const d = Math.hypot(a.x - me.x, a.y - me.y) || 1, ux = (a.x - me.x) / d, uy = (a.y - me.y) / d, dashHit = !!me.dash || now - (me.dashEnd || -9) < 0.22;
    game.swing(tool(), combo ? 0.2 : 0.24); me.act.alt = combo; A.play('chop'); A.play('slash'); A.play('thump');
    const [dm, crit0] = dmgOf((3 + 2 * pk('punch')) * (combo ? 1.15 : 1) * (dashHit ? 1.6 : 1)), crit = crit0 || dashHit;
    const far = Math.max(0, d - 1.1) * 6; // 离得远：扑过去
    me.vx += ux * ((dashHit ? 7 : 4.5) + far); me.vy += uy * ((dashHit ? 5 : 3.5) + far); // 往前一冲
    me.dir = Math.abs(ux) > Math.abs(uy) ? (ux < 0 ? 1 : 2) : uy < 0 ? 3 : 0; // 转身朝着它
    fxs.push({ k: 'slash', x: me.x + ux * 0.5, y: me.y - 0.55 + uy * 0.35, an: Math.atan2(uy * 0.8, ux), t: 0, life: 0.17, crit, flip: combo === 1 });
    R().kick(ux * (crit ? 4 : 2.6), uy * (crit ? 3 : 2)); R().shake(1.5); S.freeze = crit ? 0.1 : 0.065; buzz(crit ? 35 : 18); if (crit) R().punch(0.035);
    hurtFoe(a, dm, me, (4 + 1.5 * pk('punch')) * (dashHit ? 1.5 : 1), 'melee', crit); a.hst = 0.3;
    if (!a.dead && P() && P().hit) P().hit('fight', a.x, a.y);
  }
  function spin(charged) {
    const me = S.me, R0 = charged ? 2.3 : 1.7, mul = charged ? 2.6 : 1.7;
    game.swing(tool(), charged ? 0.42 : 0.32); me.act.spin = 1; A.play('whoosh'); A.play('slash'); A.play('thump'); if (charged) A.play('boom');
    fxs.push({ k: 'spin', x: me.x, y: me.y - 0.4, t: 0, life: charged ? 0.38 : 0.28, r: R0, crit: charged });
    let n = 0;
    for (const a of foes.slice()) {
      if (a.rise > 0 || a.cap || a.dead) continue;
      if (Math.hypot(a.x - me.x, a.y - me.y) > R0 + KIND[a.k].r) continue;
      const [dm, crit] = dmgOf((3 + 2 * pk('punch')) * mul); hurtFoe(a, dm, me, charged ? 11 : 8, 'melee', crit || charged); a.hst = 0.45; n++;
      if (!a.dead && P() && P().hit) P().hit('fight', a.x, a.y);
    }
    R().shake(charged ? 6 : 3.5); R().punch(charged ? 0.07 : 0.045); S.freeze = n ? (charged ? 0.14 : 0.1) : 0.03; buzz(charged ? 60 : 40);
    if (charged && X() && X().ring) X().ring(me.x, me.y, R0, '255,230,140');
    combo = 0; comboT = -9;
  }
  const holdHit = {
    start() { chargeT = 0; chargeOn = false; },
    tick(t) { chargeT = t; if (t > 0.5 && !chargeOn) { chargeOn = true; A.play('charge'); game.fx('spark', S.me.x, S.me.y - 0.9, 6, '#ffe070'); } },
    end() { const on = chargeOn; chargeOn = false; chargeT = 0; if (on && !U.blocking()) spin(true); },
  };
  Z.chargeK = () => (chargeOn ? 1 : chargeT > 0.15 ? Math.min(1, chargeT / 0.5) * 0.6 : 0);
  // 开场：陨石坑里爬出三只外星虫，赤手空拳打完，奥比才出来
  let introN = 0, introT = 0, introPend = false;
  Z.introFight = function (x, y) {
    const u = S.save.ufo; if (window.__noIntroFight) { u.fight = 2; U.toast(plain('有东西砸进了岛上！过去看看')); return; }
    u.fight = 1; introN = 0; introT = 0; introPend = true;
    const touch = document.body.classList.contains('touch');
    setTimeout(() => banner('外星虫子爬出来了！', touch ? '点右下的拳头揍它 · 「冲刺」键闪开' : 'J / 空格 揍它 · Shift 冲刺闪开 · 按住蓄力', 'warn'), 700);
    [[-1.2, 1.1], [1.3, 1.0], [0.1, 1.7]].forEach(([dx, dy], i) => setTimeout(() => {
      if (!fight()) return;
      const a = spawn('grub', x + 0.5 + dx, y + 0.6 + dy); a.hunt = 1; a.hp = a.max = 4; a.sp *= 0.75; a.rise = 0.7; a.atk = 1.2; introN++;
      game.fx('dust', a.x, a.y, 8, '#b8a890'); A.play('portal'); R().shake(1.5);
      if (i === 2) introPend = false;
    }, 1100 + i * 700));
  };
  function introTick(dt) {
    const u = S.save.ufo;
    if (!introPend && introN === 0 && !foes.length) return Z.introFight(u.x, u.y); // 读档回来：重新爬出来
    if (introPend || foes.length) return;
    if ((introT += dt) > 1.0) { u.fight = 2; hudKey = ''; game.touch(); if (X() && X().obiPop) X().obiPop(); }
  }
  function capture(a) {
    a.cap = 0.6; a.kx = a.ky = 0; A.play('capture'); R().shake(2);
    if (X() && X().ring) X().ring(a.x, a.y, 1.2, '110,248,224');
    game.swing('ui_glove', 0.4);
  }
  function finishCapture(a) {
    const K = KIND[a.k], room = S.island; const i = foes.indexOf(a); if (i >= 0) foes.splice(i, 1);
    let spot = null;
    for (let r = 0; r < 3 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r && !spot; dx++) {
      const x = Math.floor(a.x) + dx, y = Math.floor(a.y) + dy;
      if (x < 1 || y < 1 || x >= room.W - 1 || y >= room.H - 1) continue;
      if (W.isWater(W.gAt(room, x, y)) || W.solidAt(room, x, y, S.t) || W.objAt(room, x, y, S.t) || W.doorAt(x, y) || (room.block && room.block[y * room.S + x])) continue;
      if (Math.abs(x + 0.5 - S.me.x) < 0.8 && Math.abs(y + 0.5 - S.me.y) < 0.8) continue;
      spot = [x, y];
    }
    const pet = !arc() && BI.PT && BI.PT.tame && BI.PT.tame(a.k, a.x, a.y); // 外星伙伴：收编来的跟着你走（3 分钟围城里还是变成炮塔）
    if (!pet) { if (spot) game.setObj(room, spot[0], spot[1], { k: 'f', v: K.cap }); else game.give(K.cap, 1); }
    const h = hero(); h.cap = (h.cap || 0) + 1; if (sg) sg.cap++; towerT = 0;
    const ar = arc(); if (ar) { ar.score += 200; ar.tamed = (ar.tamed || 0) + 1; }
    game.fx('spark', a.x, a.y - 0.6, 20, '#6af8e0'); A.play('fanfare'); banner('收编成功！', pet ? '它成了你的伙伴，会跟着你走' : '它现在是你的炮塔了', 'won');
    Z.xp(K.xp); game.touch();
  }
  function upCost(lv) { return 4 * lv; }
  function upgrade(o, at) {
    const lv = o.lv || 1, c = upCost(lv);
    if (game.count('xcrys') < c) { A.play('err'); U.toast(plain('外星晶体不够') + ' ' + game.count('xcrys') + '/' + c); return; }
    takeItem('xcrys', c); U.hud();
    game.setObj(S.island, at.x, at.y, Object.assign({}, o, { lv: lv + 1 })); towerT = 0;
    A.play('fanfare'); game.fx('spark', at.x + 0.5, at.y - 0.6, 20, '#6af8e0'); R().shake(2);
    U.toast(ITEMS[o.v].n + ' → Lv' + (lv + 1)); game.touch(); U.hud();
  }
  function takeItem(id, n) { const inv = S.save.inv; for (let i = 0; i < inv.length && n > 0; i++) { const it = inv[i]; if (it && it.id === id) { const k = Math.min(n, it.n); it.n -= k; n -= k; if (!it.n) inv[i] = null; } } }
  function giant(i) { bigs.set(i, 30); A.play('warp'); R().shake(3); towerT = 0; const R_ = S.island, x = (i % R_.S) + 0.5, y = ((i / R_.S) | 0) + 0.5; game.fx('spark', x, y - 1, 18, '#6af8e0'); X() && X().ring && X().ring(x, y, 2, '110,248,224'); }
  // 行动键：在手套 / 飞船舱之前先看面前有没有外星人、炮塔
  const xa0 = X().actInfo;
  X().actInfo = function () {
    if (S.started && armed() && isle() && !S.fishing) {
      const A_ = game.A_, a = frontFoe(), md = game.mode && game.mode();
      if (a) {
        // 收编：互动键（或智能键）对着打残的外星人；攻击键永远是打
        if (md !== 'atk' && capOk(a) && (md || X().mode() === 1)) return A_('cap', '收编' + KIND[a.k].n, 'g_grav', () => capture(a));
        if (md === 'tame' || md === 'use') return null;
        return A_('hit', '打外星人', 'cd_fist', () => melee(a), { hold: holdHit, atk: 1 });
      }
      if (md === 'tame') return null;
      const f = game.front(), o = W.objAt(S.island, f.x, f.y, S.t);
      if (o && o.k === 'f' && TW[o.v]) {
        const i = f.y * S.island.S + f.x, at = { x: f.x, y: f.y }, pick = game.pickInfo && game.pickInfo(o, at);
        if (X().mode() === 2) return A_('big', '放大' + ITEMS[o.v].n, 'g_big', () => giant(i), { pick });
        const lv = o.lv || 1;
        if (lv < 3) return A_('use', '升级' + ITEMS[o.v].n + ' Lv' + (lv + 1) + '（晶体 ' + upCost(lv) + '）', 'xcrys', () => upgrade(o, at), { pick, dim: game.count('xcrys') < upCost(lv) ? 1 : 0 });
      }
    }
    return xa0.apply(this, arguments);
  };

  /* ================= 经验：岛上的一切都算 ================= */
  const hit0 = P().hit;
  P().hit = function (k, x, y) {
    hit0.apply(this, arguments);
    if (k === 'fight') return;
    Z.xp(1);
    if (k === 'harvest') heal(pk('regen') ? 2 : 1); // 收菜回血：种菜变成补给
  };
  const stat0 = game.stat;
  game.stat = function (k) { const r = stat0.apply(this, arguments); if (k === 'guard') Z.xp(5); return r; };

  /* ================= 画（世界层） ================= */
  const draw0 = P().draw;
  P().draw = function (push, list, halos, lights, clock) {
    draw0.apply(this, arguments);
    if (!S.save || !isle()) return;
    const dark = S.dark || 0;
    // 传送门
    if (sg && sg.portal) {
      const p = sg.portal, X0 = p.x * T, Y0 = p.y * T, k = sg.st === 'warn' ? Math.min(1, sg.t / sg.warn) : 1, pul = 0.5 + 0.5 * Math.sin(clock * 5);
      list.push({ z: Y0 - 14, fn: (g, cx, cy) => {
        const x = X0 - cx, y = Y0 - cy, rw = 14 * k + 2, rh = 6 * k + 1;
        g.fillStyle = 'rgba(40,10,60,0.7)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), rw, rh, 0, 0, PI * 2); g.fill();
        g.strokeStyle = 'rgba(200,140,255,' + (0.6 + 0.4 * pul).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), rw, rh, 0, 0, PI * 2); g.stroke();
        g.strokeStyle = 'rgba(110,248,224,0.7)'; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(x), Math.round(y), rw * 0.6, rh * 0.6, clock, 0, PI * 1.4); g.stroke();
        if (k > 0.3) { const gr = g.createLinearGradient(0, y - 60, 0, y); gr.addColorStop(0, 'rgba(200,140,255,0)'); gr.addColorStop(1, 'rgba(200,140,255,' + (0.25 * k).toFixed(2) + ')'); g.fillStyle = gr; g.fillRect(Math.round(x - rw * 0.7), Math.round(y - 60), Math.round(rw * 1.4), 60); }
      } });
      halos.push([X0, Y0 - 6, 18 * k + 4, '200,140,255', 0.8, 1]);
      lights.push([X0, Y0 - 8, 60, '200,140,255', 0.8, 0.8, 0]);
    }
    // 水洼、冰面（贴地，在所有东西下面）；顺着水跑的电弧（整像素的折线，不用半透明渐隐）
    if (rainW > 0.5 || pud.size || ice.size) list.push({ z: -1e8 - 2, fn: (g, cx, cy) => {
      wetSprites();
      const x0 = Math.floor(cx / T), y0 = Math.floor(cy / T), x1 = Math.ceil((cx + g.canvas.width) / T), y1 = Math.ceil((cy + g.canvas.height) / T), fr = Math.floor(clock * 1.6) & 1, rain = S.weather === 'rain', tk = Math.floor(clock * 5);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const v = wetKind(x, y); if (v < 2) continue;
        const same = (dx, dy) => { const q = wetKind(x + dx, y + dy); return v === 3 ? q === 3 : q === 2 || q === 1; };
        const m = (same(-1, 0) ? 0 : 1) | (same(1, 0) ? 0 : 2) | (same(0, -1) ? 0 : 4) | (same(0, 1) ? 0 : 8), vv = Math.floor(h2(x, y) * 3);
        g.drawImage((v === 3 ? iceSpr : pudSpr)[(vv * 2 + ((fr + x + y) & 1)) * 16 + m], x * T - cx, y * T - cy);
        if (v === 2 && rain && h2(x * 31 + tk, y * 17 - tk) < 0.12) { const px = x * T - cx + 3 + Math.floor(h2(x + tk, y) * 9), py = y * T - cy + 4 + Math.floor(h2(x, y + tk) * 8); g.fillStyle = '#d8f0ff'; g.fillRect(px, py, 3, 1); g.fillRect(px - 1, py + 1, 1, 1); g.fillRect(px + 3, py + 1, 1, 1); g.fillRect(px, py + 2, 3, 1); }
      }
    } });
    if (arcs.length) {
      list.push({ z: -1e8 + 2, fn: (g, cx, cy) => {
        const seg = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); };
        for (const e of arcs) {
          const k = e.t / e.life, sd = Math.floor(e.t * 30);
          if (e.tiles) { // 电流扫过的整片水：每格闪几个亮点，越到后面越稀
            g.fillStyle = k < 0.35 ? '#ffffff' : '#fff2a0';
            for (const q of e.tiles) { const x = q % 1024, y = Math.floor(q / 1024); for (let j = 0; j < 2; j++) { if (h2(x * 13 + sd + j, y * 7 + j) < k) continue; const px = x * T - cx + Math.floor(h2(x + sd, y + j) * 14), py = y * T - cy + Math.floor(h2(x + j, y + sd) * 14); g.fillRect(px, py, 2, 1); g.fillRect(px + 1, py - 1, 1, 3); } }
          } else { // 从落点到怪脚下的那条路：抖动的折线
            for (let pass = 0; pass < 2; pass++) {
              g.fillStyle = pass ? '#ffffff' : '#ffe46a';
              let px = e.pts[0][0] * T - cx, py = e.pts[0][1] * T - cy;
              for (let i = 1; i < e.pts.length; i++) {
                if (h2(i + sd * 3, pass + 5) < k * 0.8) { px = e.pts[i][0] * T - cx; py = e.pts[i][1] * T - cy; continue; } // 后半段一截一截断掉
                const mx = (px + e.pts[i][0] * T - cx) / 2 + (h2(i * 5 + sd, pass) - 0.5) * 7, my = (py + e.pts[i][1] * T - cy) / 2 + (h2(i * 3, sd + pass) - 0.5) * 7, nx = e.pts[i][0] * T - cx, ny = e.pts[i][1] * T - cy;
                seg(px + pass, py, mx + pass, my); seg(mx + pass, my, nx + pass, ny); px = nx; py = ny;
              }
            }
          }
        }
      } });
      for (const e of arcs) if (e.pts) { const q = e.pts[e.pts.length - 1]; halos.push([q[0] * T, q[1] * T, 10, '255,240,150', 1 - e.t / e.life, 0]); }
    }
    // 地上的黏液、焦痕；落地的碎块（都在最底下）；飞在空中的碎块（最上面）
    const me = S.me;
    if (decals.length) list.push({ z: -1e8, fn: (g, cx, cy) => {
      for (const d of decals) {
        const k = Math.min(1, d.t * 8, (d.life - d.t) / 2); g.fillStyle = 'rgba(' + d.c + ',' + (d.a * k).toFixed(3) + ')';
        for (const b of d.b) { g.beginPath(); g.ellipse(Math.round((d.x + b[0]) * T - cx), Math.round((d.y + b[1]) * T - cy), b[2] * T, b[2] * T * 0.55, 0, 0, PI * 2); g.fill(); }
        if (d.k === 'goo' && k > 0.5) { g.fillStyle = 'rgba(255,255,255,' + (0.35 * k).toFixed(2) + ')'; g.fillRect(Math.round((d.x - d.b[0][2] * 0.4) * T - cx), Math.round((d.y - d.b[0][2] * 0.2) * T - cy), 2, 1); }
      }
    } });
    if (chunks.length) {
      const dc = (air) => (g, cx, cy) => { for (const c of chunks) { if ((c.z > 0.03) !== air) continue; g.globalAlpha = Math.min(1, (c.life - c.t) / 0.4); const x = Math.round(c.x * T - cx), y = Math.round(c.y * T - cy); if (air) { g.fillStyle = 'rgba(30,20,30,0.3)'; g.fillRect(x, y, c.s, 1); } g.fillStyle = c.c; g.fillRect(x, Math.round(y - c.z * T) - c.s, c.s, c.s); } g.globalAlpha = 1; };
      list.push({ z: -1e8 + 1, fn: dc(false) }, { z: 1e6 - 1, fn: dc(true) });
    }
    // 外星人：会眨眼、眼珠跟着你转；挨打压扁再弹回来；各有各的走路样子
    for (const a of foes) {
      const K = KIND[a.k], f = a.k === 'grub' ? Math.floor((((a.ph % 1) + 1) % 1) * 4) : ((Math.floor(a.ph * 2) % 4) + 4) % 4, s0 = SPR[a.k][f], fl = a.flash > 0, s = fl ? G.white(s0) : s0;
      const X0 = a.x * T, Y0 = a.y * T, rise = a.rise > 0 ? a.rise / 0.5 : 0, capK = a.cap ? a.cap / 0.6 : 1;
      let hov = K.fly ? 6 + Math.sin(a.t * 4 + a.x) * 2 : 0, sx = 1, sy = 1, ox = 0, oy = 0;
      if (a.bz) hov += a.bz * T; if (a.daze > 0) { hov = Math.max(0, hov - 6); sx += 0.08; sy -= 0.1; }
      if (a.k === 'grub' && a.frz <= 0 && !a.rise) { const hp_ = Math.abs(Math.sin(a.ph * PI)); hov += Math.round(hp_ * (a.fear > 0 ? 4 : 3)); if (hp_ < 0.25) { sx += 0.14; sy -= 0.14; } } // 一蹦一蹦
      if (a.k === 'jelly' && a.frz <= 0) { const w = Math.sin(a.t * 7 + a.ph) * 0.09; sx += w; sy -= w; } // 果冻一摇一摆
      if (a.k === 'boss' && a.rage) ox = Math.round((vr() - 0.5) * 2);
      if (a.near && a.atk < 0.22 && a.frz <= 0) { sx += 0.1; sy -= 0.13; } // 蓄力
      if (a.lg > 0) { ox += a.lgx * 3 * (a.lg / 0.12); oy += a.lgy * 2 * (a.lg / 0.12); } // 扑过去
      if (a.chg) { if (a.chg.ph === 'aim') ox += Math.round(Math.sin(a.t * 70)); else { sx += 0.12; sy -= 0.1; } }
      if (a.sq > 0) { sx += 0.4 * a.sq; sy -= 0.32 * a.sq; }
      if (a.cap) { sx *= Math.max(0.15, capK); sy *= Math.max(0.15, capK); }
      // 眼睛：看着主角（离得远就看前面）
      const ldx = Math.hypot(me.x - a.x, me.y - a.y) < 9 ? me.x - a.x : a.dir, ldy = Math.hypot(me.x - a.x, me.y - a.y) < 9 ? me.y - 0.5 - (a.y - K.h / T / 2 - hov / T) : 0;
      const lx = (Math.abs(ldx) > 0.4 ? Math.sign(ldx) : 0) * (a.dir < 0 ? -1 : 1), ly = ldy > 0.5 ? 1 : ldy < -0.5 ? -1 : 0;
      const est = a.stun > 0 || a.sq > 0.6 ? 'h' : a.bl > 0 && !a.rage ? 'b' : a.chg || a.rage || a.aim || (a.near && a.atk < 0.3) || (a.emo && a.emo.c === 'anger') ? 'a' : 'n';
      const al = (1 - rise * 0.8) * (a.cap ? 0.4 + 0.6 * capK : 1), frz = a.frz > 0, stun = a.stun > 0;
      push(G.misc.shadow, X0 - 8, Y0 - 5, Y0 - 1, K.boss ? 1 : 0.7);
      if (K.boss) push(G.misc.shadow, X0 - 18, Y0 - 5, Y0 - 1), push(G.misc.shadow, X0 + 2, Y0 - 5, Y0 - 1);
      list.push({ z: Y0, fn: (g, cx, cy) => {
        const fx = Math.round(X0 - cx + ox), fy = Math.round(Y0 - cy - hov + rise * 10 + oy);
        g.globalAlpha = al; g.save(); g.translate(fx, fy); g.scale(a.dir < 0 ? -sx : sx, sy);
        g.drawImage(s, -K.w / 2, -K.h, K.w, K.h);
        if (!fl) g.drawImage(eyeSpr(a.k, f, lx, ly, est), -K.w / 2, -K.h);
        if (frz) { g.globalAlpha = al * 0.55; g.drawImage(G.white(s0), -K.w / 2, -K.h, K.w, K.h); }
        g.restore(); g.globalAlpha = 1;
        if (frz) { g.strokeStyle = 'rgba(200,240,255,0.9)'; g.lineWidth = 1; g.strokeRect(fx - K.w / 2 - 1.5, fy - K.h - 1.5, K.w + 3, K.h + 3); g.fillStyle = '#ffffff'; g.fillRect(fx - K.w / 2, fy - K.h, 2, 1); g.fillRect(fx + K.w / 2 - 3, fy - 3, 1, 2); }
        if (stun) for (let k = 0; k < 3; k++) { const an = a.t * 6 + k * 2.09; g.fillStyle = k ? '#ffe070' : '#ffffff'; g.fillRect(Math.round(fx + Math.cos(an) * K.w * 0.4), Math.round(fy - K.h - 3 + Math.sin(an) * 2), 2, 2); } // 头上转圈的星星
      } });
      if (frz) halos.push([X0, Y0 - K.h / 2, K.r * T + 6, '170,230,255', 0.75, 0]);
      else if (a.slowT > 0) halos.push([X0, Y0 - K.h / 2, K.r * T + 3, '170,220,255', 0.5, 0]);
      if (a.rage) halos.push([X0, Y0 - K.h * 0.55 - hov, 30 + Math.sin(a.t * 9) * 4, '255,70,90', 0.7, 1]);
      else if (dark > 0.25 || K.fly) halos.push([X0, Y0 - K.h * 0.55 - hov, K.boss ? 22 : 7, K.fly ? '200,150,255' : '150,255,120', 0.6, 1]);
      if (dark > 0.3) lights.push([X0, Y0 - 8, K.boss ? 70 : 26, a.rage ? '255,90,90' : K.fly ? '200,150,255' : '150,255,120', 0.55, 0.8, 0]);
      if (a.cap) list.push({ z: Y0 + 1, fn: (g, cx, cy) => { const mx = S.me.x * T - cx, my = S.me.y * T - 14 - cy; g.strokeStyle = 'rgba(110,248,224,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.round(mx), Math.round(my)); g.lineTo(Math.round(X0 - cx), Math.round(Y0 - K.h / 2 - cy)); g.stroke(); } });
      // 机甲冲撞前：地上一道闪烁的红线
      if (a.chg && a.chg.ph === 'aim') { const c = a.chg, k = c.t / 0.75; list.push({ z: -1e8 + 2, fn: (g, cx, cy) => {
        const x0 = X0 - cx, y0 = Y0 - cy, x1 = x0 + c.ux * c.L * T, y1 = y0 + c.uy * c.L * T, fl2 = 0.35 + 0.45 * k + (Math.sin(a.t * 30) > 0 ? 0.2 : 0);
        g.strokeStyle = 'rgba(255,60,60,' + (fl2 * 0.35).toFixed(2) + ')'; g.lineWidth = 9; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = 'rgba(255,90,80,' + fl2.toFixed(2) + ')'; g.lineWidth = 2; g.setLineDash([4, 3]); g.lineDashOffset = -a.t * 40; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
        const an = Math.atan2(c.uy, c.ux); g.fillStyle = 'rgba(255,90,80,' + fl2.toFixed(2) + ')'; g.beginPath(); g.moveTo(x1 + Math.cos(an) * 5, y1 + Math.sin(an) * 5); g.lineTo(x1 + Math.cos(an + 2.4) * 5, y1 + Math.sin(an + 2.4) * 5); g.lineTo(x1 + Math.cos(an - 2.4) * 5, y1 + Math.sin(an - 2.4) * 5); g.fill();
      } }); }
      // 飞眼瞄准：一根细细的红线
      if (a.aim && a.atx != null) { const k = 1 - Math.max(0, a.shoot) / 0.6, ey = Y0 - K.h / 2 - hov; list.push({ z: 1e6, fn: (g, cx, cy) => {
        g.strokeStyle = 'rgba(255,80,130,' + (0.25 + 0.6 * k + (a.shoot < 0.15 ? 0.15 : 0)).toFixed(2) + ')'; g.lineWidth = a.shoot < 0.15 ? 2 : 1; g.setLineDash([2, 2]); g.beginPath(); g.moveTo(Math.round(X0 - cx), Math.round(ey - cy)); g.lineTo(Math.round(a.atx * T - cx), Math.round(a.aty * T - cy)); g.stroke(); g.setLineDash([]);
        g.fillStyle = 'rgba(255,80,130,0.9)'; g.fillRect(Math.round(a.atx * T - cx) - 1, Math.round(a.aty * T - cy) - 1, 3, 3);
      } }); halos.push([X0, ey, 5 + k * 6, '255,80,130', 0.7, 0]); }
    }
    // 首领：凝视光束（细线 → 闪白 → 光束）、重砸红圈、冲击波
    for (const a of foes) {
      const bp = a.bp; if (!bp || !KIND[a.k].boss) continue;
      const ox0 = a.x * T, oy0 = (a.y - 1) * T - (a.bz || 0) * T - 6;
      if (bp.k === 'gaze') {
        const L = 9 * T, ph = bp.ph, an = ph === 'fire' ? bp.cur : bp.an, two = a.rage && ph === 'fire';
        list.push({ z: 1e6 - 2, fn: (g, cx, cy) => {
          const x0 = Math.round(ox0 - cx), y0 = Math.round(oy0 - cy);
          const ray = (an2) => { const x1 = x0 + Math.cos(an2) * L, y1 = y0 + Math.sin(an2) * L;
            if (ph === 'aim') { g.strokeStyle = 'rgba(255,80,130,' + (0.3 + 0.4 * Math.min(1, bp.t / 0.8)).toFixed(2) + ')'; g.lineWidth = 1; g.setLineDash([3, 3]); g.lineDashOffset = -bp.t * 30; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); }
            else if (ph === 'lock') { const on = Math.floor(bp.t * 30) % 2 === 0; g.strokeStyle = on ? 'rgba(255,255,255,0.95)' : 'rgba(255,80,130,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
              // 扫的方向：一排小箭头
              const sa = an2 + Math.sign(bp.sw) * 0.35; g.fillStyle = 'rgba(255,200,220,0.8)'; for (let j = 2; j < 9; j += 2) g.fillRect(Math.round(x0 + Math.cos(sa) * j * T) - 1, Math.round(y0 + Math.sin(sa) * j * T) - 1, 2, 2); }
            else if (ph === 'fire') { g.lineCap = 'round'; g.strokeStyle = 'rgba(255,70,140,0.45)'; g.lineWidth = 14; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,150,200,0.9)'; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineCap = 'butt'; } };
          ray(an); if (two) ray(an + PI);
        } });
        if (ph === 'fire') { halos.push([ox0, oy0, 26, '255,90,150', 0.9, 1]); for (const an2 of two ? [an, an + PI] : [an]) for (let j = 2; j <= 8; j += 3) halos.push([ox0 + Math.cos(an2) * j * T, oy0 + Math.sin(an2) * j * T, 14, '255,90,150', 0.55, 1]); }
        else halos.push([ox0, oy0, 6 + bp.t * 8, '255,80,130', 0.8, 0]);
      }
      if (bp.k === 'slam' && (bp.ph === 'mark' || bp.ph === 'drop')) {
        const lockT = a.rage ? 0.42 : 0.6, k = bp.ph === 'drop' ? 1 : Math.min(1, bp.t / lockT), X0 = bp.tx * T, Y0 = bp.ty * T, r = 1.6 * T;
        list.push({ z: -1e8 + 3, fn: (g, cx, cy) => {
          const x = Math.round(X0 - cx), y = Math.round(Y0 - cy), fl = Math.floor(bp.t * 16) % 2 ? 0.2 : 0;
          g.fillStyle = 'rgba(255,50,70,' + (0.12 + 0.22 * k + fl * k).toFixed(2) + ')'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, PI * 2); g.fill();
          g.strokeStyle = 'rgba(255,90,90,0.9)'; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, PI * 2); g.stroke();
          g.strokeStyle = 'rgba(255,230,230,0.9)'; g.beginPath(); g.ellipse(x, y, r * k, r * k * 0.6, 0, 0, PI * 2); g.stroke(); // 里圈长满就砸下来
        } });
      }
    }
    for (const h of hz) if (h.k === 'wave') {
      const X0 = h.x * T, Y0 = h.y * T, al = 1 - h.r / h.R;
      list.push({ z: -1e8 + 4, fn: (g, cx, cy) => { const x = Math.round(X0 - cx), y = Math.round(Y0 - cy), r = h.r * T; g.strokeStyle = 'rgba(255,120,150,' + (0.35 * al).toFixed(2) + ')'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); g.stroke(); g.strokeStyle = 'rgba(255,240,240,' + (0.9 * al).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, PI * 2); g.stroke(); } });
    }
    // 地上的经验
    for (const gm of gems) {
      const X0 = gm.x * T, Y0 = gm.y * T, b = Math.round(Math.sin(clock * 5 + gm.x * 3) * 1.2), big = gm.v >= 10, s = big ? SPR.gem2 : SPR.gem;
      push(s, X0 - s.width / 2, Y0 - s.height - gm.z * T + b, Y0, 1);
      halos.push([X0, Y0 - 5 - gm.z * T, big ? 7 : 5, big ? '255,220,100' : '150,255,120', 0.7, 1]);
    }
    // 子弹、光球、塔的光束
    for (const b of bolts) {
      const X0 = b.x * T, Y0 = b.y * T, L = b.big ? 3 : 2;
      list.push({ z: Y0 + 40, fn: (g, cx, cy) => { g.fillStyle = b.col; const x = Math.round(X0 - cx), y = Math.round(Y0 - cy); if (b.splash || b.home || b.big) { g.beginPath(); g.arc(x, y, L + 0.5, 0, PI * 2); g.fill(); } else { const ux = b.vx / 14, uy = b.vy / 14; g.fillRect(x - 1, y - 1, 2, 2); g.fillRect(Math.round(x - ux * 4) - 1, Math.round(y - uy * 4) - 1, 2, 2); g.globalAlpha = 0.5; g.fillRect(Math.round(x - ux * 7) - 1, Math.round(y - uy * 7) - 1, 2, 2); g.globalAlpha = 1; } } });
      halos.push([X0, Y0, b.big ? 8 : 5, hexRGB(b.col), 0.8, 0]);
    }
    for (const o of orbs) { const X0 = o.x * T, Y0 = o.y * T; list.push({ z: Y0 + 40, fn: (g, cx, cy) => { g.fillStyle = '#e8a0ff'; g.beginPath(); g.arc(Math.round(X0 - cx), Math.round(Y0 - cy), 3, 0, PI * 2); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(Math.round(X0 - cx) - 1, Math.round(Y0 - cy) - 1, 2, 2); } }); halos.push([X0, Y0, 8, '220,150,255', 0.9, 1]); }
    for (const e of fxs) {
      const k = 1 - e.t / e.life;
      if (e.k === 'beam' || e.k === 'bolt') list.push({ z: 1e6, fn: (g, cx, cy) => {
        g.strokeStyle = 'rgba(' + e.col + ',' + k.toFixed(2) + ')'; g.lineWidth = e.k === 'beam' ? 2 : 1.5; g.beginPath(); g.moveTo(Math.round(e.x * T - cx), Math.round(e.y * T - cy));
        if (e.k === 'bolt') { const n = 4; for (let j = 1; j < n; j++) { const q = j / n; g.lineTo(Math.round((e.x + (e.x2 - e.x) * q) * T - cx + (Math.random() - 0.5) * 6), Math.round((e.y + (e.y2 - e.y) * q) * T - cy + (Math.random() - 0.5) * 6)); } }
        g.lineTo(Math.round(e.x2 * T - cx), Math.round(e.y2 * T - cy)); g.stroke(); } });
      else if (e.k === 'ring' || e.k === 'pull') list.push({ z: e.y * T - 2, fn: (g, cx, cy) => { const r = (e.k === 'pull' ? 0.3 + 0.7 * k : 0.3 + 0.7 * (1 - k)) * e.r * T; g.strokeStyle = 'rgba(' + e.col + ',' + (k * 0.85).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(e.x * T - cx), Math.round(e.y * T - cy), r, r * 0.55, 0, 0, PI * 2); g.stroke(); } });
      else if (e.k === 'slash') list.push({ z: 1e6, fn: (g, cx, cy) => { // 刀光：一道弯弯的白弧
        const x = Math.round(e.x * T - cx), y = Math.round(e.y * T - cy), sw = Math.min(1, (1 - k) * 3.5), r = 11 + (1 - k) * 5 + (e.crit ? 3 : 0), a0 = e.flip ? e.an + 1.25 - 2.5 * sw : e.an - 1.25, a1 = e.flip ? e.an + 1.25 : a0 + 2.5 * sw;
        g.lineCap = 'round'; g.strokeStyle = e.crit ? 'rgba(255,220,90,' + k.toFixed(2) + ')' : 'rgba(255,255,255,' + k.toFixed(2) + ')'; g.lineWidth = e.crit ? 5 : 4; g.beginPath(); g.arc(x, y, r, a0, a1); g.stroke();
        g.strokeStyle = 'rgba(255,240,170,' + (k * 0.8).toFixed(2) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r - 4, a0 + 0.3, a1); g.stroke(); g.lineCap = 'butt';
      } });
      else if (e.k === 'spin') list.push({ z: e.y * T + 6, fn: (g, cx, cy) => { // 旋风斩：绕身一圈的刀光
        const x = Math.round(e.x * T - cx), y = Math.round(e.y * T - cy), p = 1 - k, r = e.r * T * (0.5 + 0.5 * Math.min(1, p * 2)), c = e.crit ? '255,220,110' : '255,255,255';
        g.lineCap = 'round';
        for (let j = 0; j < 3; j++) { const a0 = p * PI * 2.8 - j * 0.55; g.strokeStyle = 'rgba(' + c + ',' + (k * (1 - j * 0.3)).toFixed(2) + ')'; g.lineWidth = (e.crit ? 5 : 4) - j; g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, a0, a0 + 2.2); g.stroke(); }
        g.lineCap = 'butt';
      } });
      else if (e.k === 'muz') list.push({ z: 1e6, fn: (g, cx, cy) => { const x = Math.round(e.x * T - cx), y = Math.round(e.y * T - cy), r = 1 + Math.round(k * 3); g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 3, 3); g.fillStyle = 'rgba(160,255,240,0.9)'; g.fillRect(x - r - 1, y, r * 2 + 3, 1); g.fillRect(x, y - r - 1, 1, r * 2 + 3); } });
      if (e.k === 'beam' || e.k === 'bolt') halos.push([e.x2 * T, e.y2 * T, 8, e.col, k, 0]);
      if (e.k === 'muz') halos.push([e.x * T, e.y * T, 9, '160,255,240', k, 0]);
      if (e.k === 'spin') halos.push([e.x * T, e.y * T, e.r * T, e.crit ? '255,220,90' : '200,240,255', k * 0.35, 0]);
      if (e.k === 'slash') halos.push([e.x * T, e.y * T, 9, e.crit ? '255,220,90' : '255,255,255', k * 0.25, 0]);
    }
    // 炮塔：放大的发光；拿着炮塔时显示射程
    for (const t of towers) { if (Z.bigAt(t.i)) halos.push([t.x * T, t.y * T - 20, 16, '110,248,224', 0.6 + 0.3 * Math.sin(clock * 6), 1]); else if (dark > 0.3 && TW[t.v]) halos.push([t.x * T, t.y * T - 18, 5, TW[t.v].cap ? '200,150,255' : '110,248,224', 0.8, 1]); }
    const it = S.save.inv[S.save.sel], d = it && TW[it.id];
    if (d && !U.blocking()) { const f = game.front(), X0 = (f.x + 0.5) * T, Y0 = (f.y + 0.5) * T, rr = d.r * T; list.push({ z: Y0 - 3, fn: (g, cx, cy) => { const n = Math.round(d.r * 9); g.fillStyle = 'rgba(110,248,224,0.8)'; for (let i = 0; i < n; i++) { const an = (i / n) * PI * 2 + clock * 0.35; g.fillRect(Math.round(X0 - cx + Math.cos(an) * rr), Math.round(Y0 - cy + Math.sin(an) * rr), 1, 1); } } }); }
    // 主角受伤时一闪一闪
    if (iT > 0 && $('pv')) $('pv').style.opacity = Math.floor(iT * 12) % 2 ? '0.45' : '1'; else if ($('pv') && $('pv').style.opacity) $('pv').style.opacity = '';
  };
  function hexRGB(h) { if (h[0] !== '#') return h; const n = parseInt(h.slice(1), 16); return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); }

  /* ================= 画（文字层）：血条、指向传送门的箭头 ================= */
  const ov0 = P().overlay;
  P().overlay = function (og, text, cx, cy, z, clock, fs) {
    ov0.apply(this, arguments);
    if (!S.save || !isle()) return;
    for (const a of foes) {
      if (a.hp >= a.max || a.rise > 0 || KIND[a.k].boss) continue;
      const K = KIND[a.k], w = Math.max(14, K.w) * z * 0.8, h = Math.max(2, z * 0.9), X0 = (a.x * T - cx) * z - w / 2, Y0 = (a.y * T - K.h - (K.fly ? 9 : 3) - cy) * z;
      og.fillStyle = 'rgba(40,20,40,0.8)'; og.fillRect(Math.round(X0) - 1, Math.round(Y0) - 1, Math.round(w) + 2, Math.round(h) + 2);
      og.fillStyle = capOk(a) && armed() ? '#6af8e0' : '#ff6a8a'; og.fillRect(Math.round(X0), Math.round(Y0), Math.round(w * Math.max(0, a.hp / a.max)), Math.round(h));
    }
    // 头顶的表情：！？和怒气符号
    for (const a of foes) {
      const e = a.emo; if (!e || a.rise > 0) continue;
      const K = KIND[a.k], pop = Math.min(1, e.t * 9), X0 = (a.x * T - cx) * z + (K.w * 0.25) * z, Y0 = (a.y * T - K.h - (K.fly ? 14 : 6) - cy) * z - pop * 5 - (e.c === 'anger' ? 0 : Math.abs(Math.sin(e.t * 9)) * 3), al = Math.min(1, (e.life - e.t) * 4);
      if (e.c === 'anger') {
        const r = Math.max(3, z * 1.6) * (0.8 + 0.25 * Math.abs(Math.sin(e.t * 8))); og.globalAlpha = al; og.lineWidth = Math.max(2, z * 0.8); og.lineCap = 'round';
        for (const [qx, qy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const an = Math.atan2(-qy, -qx); og.strokeStyle = 'rgba(60,10,20,0.9)'; og.lineWidth = Math.max(3.5, z * 1.3); og.beginPath(); og.arc(X0 + qx * r * 1.25, Y0 + qy * r * 1.25, r, an - 0.85, an + 0.85); og.stroke(); og.strokeStyle = '#ff4a4a'; og.lineWidth = Math.max(2, z * 0.7); og.beginPath(); og.arc(X0 + qx * r * 1.25, Y0 + qy * r * 1.25, r, an - 0.85, an + 0.85); og.stroke(); }
        og.globalAlpha = 1; og.lineCap = 'butt';
      } else text(e.c, X0, Y0, e.c === '!' ? '#ff6a5a' : '#bff8ff', fs * 1.5 * (0.6 + 0.4 * pop), al);
    }
    // 箭头：外星人或传送门在远处时
    if (sg && !U.blocking()) {
      const m = S.me; let tg = sg.portal, bd = Math.hypot(tg.x - m.x, tg.y - m.y);
      for (const a of foes) { const d = Math.hypot(a.x - m.x, a.y - m.y); if (d < bd) { bd = d; tg = a; } }
      if (bd > 7) {
        const ux = (tg.x - m.x) / bd, uy = (tg.y - m.y) / bd, R0 = 46 * z / 3 + 30, X0 = (m.x * T - cx) * z + ux * R0, Y0 = (m.y * T - 12 - cy) * z + uy * R0, k = Math.max(7, z * 3);
        og.save(); og.translate(X0, Y0); og.rotate(Math.atan2(uy, ux));
        og.beginPath(); og.moveTo(k * 1.25, 0); og.lineTo(-k * 0.8, -k); og.lineTo(-k * 0.35, 0); og.lineTo(-k * 0.8, k); og.closePath();
        og.lineWidth = 3; og.strokeStyle = 'rgba(40,20,50,0.9)'; og.stroke(); og.fillStyle = '#c890ff'; og.fill(); og.restore();
      }
    }
  };

  /* ================= HUD：等级 / 血 / 经验条；围城进度条 ================= */
  let heroEl = null, sgEl = null, sgKey = '';
  function heroHud() {
    const h = hero(), show = !!h && armed() && S.started;
    if (!heroEl) { heroEl = el('div', ''); heroEl.id = 'herobar'; const b = $('bottom'), hb = $('hotbar'); if (b && hb) b.insertBefore(heroEl, hb); else ($('hud') || document.body).append(heroEl); }
    heroEl.style.display = show ? '' : 'none'; if (!show) return;
    const key = h.lv + '|' + Math.floor(h.xp) + '|' + h.hp + '|' + maxHp() + '|' + BI.lang;
    if (key === hudKey) return; hudKey = key;
    const hearts = el('span', 'hearts'); for (let i = 0; i < maxHp(); i++) hearts.append(el('i', i < h.hp ? 'on' : ''));
    const bar = el('i', 'xpbar'), fill = el('b'); fill.style.width = Math.round((h.xp / need(h.lv)) * 100) + '%'; bar.append(fill);
    heroEl.replaceChildren(el('b', 'lv', ['Lv' + h.lv]), hearts, bar);
    heroEl.classList.toggle('low', h.hp <= 1);
  }
  function siegeHud() {
    if (!sgEl) { sgEl = el('div', ''); sgEl.id = 'siegebar'; ($('hud') || document.body).append(sgEl); }
    if (!sg || !isle()) { if (sgKey) { sgKey = ''; sgEl.className = ''; } return; }
    const a = arc(), boss = foes.find((f) => KIND[f.k].boss), left = sg.queue.length + foes.length;
    const key = sg.st + sg.wave + '|' + Math.ceil(sg.warn - sg.t) + '|' + Math.ceil(sg.core.hp) + '|' + left + '|' + (boss ? Math.ceil(boss.hp) : '') + BI.lang;
    if (key === sgKey) return; sgKey = key;
    const kids = [icon('ui_alien', 'sm')];
    if (sg.st === 'warn') {
      kids.push(el('span', '', [plain(Math.ceil(sg.warn - sg.t) + ' 秒后登陆')]));
      if (!a && sg.warn - sg.t > 2) { const b = el('button', 'btn sm pri', ['现在开打']); b.onclick = (e) => { e.stopPropagation(); A.play('ui'); sg.warn = sg.t + 0.1; }; kids.push(b); }
    } else {
      kids.push(el('span', '', [a ? '第 ' + sg.wave + ' 波' : '第 ' + sg.wave + '/' + sg.waves + ' 波']));
      if (boss) { const bb = el('i', 'boss'), bf = el('b'); bf.style.width = Math.round((boss.hp / boss.max) * 100) + '%'; bb.append(bf); kids.push(icon('ui_skull', 'sm'), bb); }
      else kids.push(el('span', 'sec', [plain('还剩 ' + left + ' 只')]));
    }
    const cb = el('i', 'core'), cf = el('b'); cf.style.width = Math.round(Math.max(0, sg.core.hp / sg.core.max) * 100) + '%'; cb.append(cf);
    kids.push(el('span', 'clab', ['基地']), cb);
    sgEl.replaceChildren(...kids);
    sgEl.className = 'on' + (sg.core.hp / sg.core.max < 0.3 ? ' hurry' : '') + (sg.st === 'warn' ? ' warn' : '');
  }
  // HUD 按真实时间刷新；等级卡在没有别的窗口时弹出
  const frame0 = P().frame;
  P().frame = function (dt) {
    frame0.apply(this, arguments);
    if (!S.started || !S.save) return;
    heroHud(); siegeHud();
    if (pend > 0 && !cardOpen && !blk0() && !(X() && X().crashing && X().crashing()) && downT <= 0 && !(Z.pose && Z.pose())) openCards(); // 胜利姿势做完再弹卡
    // 第一次拿到手环：说一声
    const h = hero();
    if (h && armed() && !fight() && S.save.ufo && S.save.ufo.met && !h.intro && !arc() && isle() && !blk0()) { h.intro = 1; game.give('f_laser', 1); setTimeout(() => banner('外星手环', '会自动打最近的外星人', 'won'), 2500); setTimeout(() => U.toast(plain('奥比送你一座激光塔，摆在飞船舱旁边，外星人来了它会帮你打')), 5500); }
  };

  /* ================= 冲分 → 3 分钟外星围城；每日挑战 ================= */
  const sa0 = P().startArcade;
  P().startArcade = function (daily) {
    foes.length = bolts.length = orbs.length = gems.length = chunks.length = decals.length = 0; sg = null; pend = 0; downT = 0; pud.clear(); ice.clear(); arcs.length = 0; wetC.clear();
    seed = daily ? (W.time().day * 2654435761) >>> 0 || 7 : 0;
    Z.daily = !!daily;
    sa0.apply(this, arguments);
    const h = hero(); h.hp = maxHp();
    arcTowers = 1;
  };
  let arcTowers = 0;
  // 冲分开局：飞船舱两边各送一座激光塔，再给几块晶体（一上来就能看到塔防）
  function giveArcTowers() {
    const u = S.save.ufo, room = S.island; if (!u || u.x == null) return;
    let n = 0;
    for (const [dx, dy] of [[-2, 1], [3, 1], [-2, -1], [3, -1], [0, 3], [1, 3]]) {
      if (n >= 2) break; const x = u.x + dx, y = u.y + dy;
      if (W.isWater(W.gAt(room, x, y)) || W.solidAt(room, x, y, S.t) || W.objAt(room, x, y, S.t) || W.doorAt(x, y)) continue;
      game.setObj(room, x, y, { k: 'f', v: 'f_laser' }); game.fx('spark', x + 0.5, y, 12, '#6af8e0'); n++;
    }
    game.add('xcrys', 8); towerT = 0;
  }
  Z.arcStats = () => { const a = arc(), h = hero(); return a ? { kills: a.kills || 0, tamed: a.tamed || 0, lv: h ? h.lv : 1 } : null; };
  // 读档 / 换存档时把场上的清掉
  const start0 = game.start;
  game.start = function () { foes.length = bolts.length = orbs.length = gems.length = chunks.length = decals.length = 0; sg = null; cd = 100; downT = 0; iT = 0; const r = start0.apply(this, arguments); applyPerks(); hudKey = ''; return r; };
  Z.KIND = KIND; Z.SPR = SPR; Z.eyeSpr = (k, f, lx, ly, st) => eyeSpr(k, f, lx, ly, st); Z.emote = emote; Z.burst = burst; Z.decal = decal; Z.buzz = buzz; Z.coreAt = coreAt; Z.isle = isle; Z.armed = armed; Z.down = () => downT > 0; Z.shot = () => (shotT > 0 && downT <= 0 ? { k: 1 - shotT / 0.22, dir: shotD } : null); Z.hurtT = () => hurtT; Z.fxs = fxs; Z.arc = arc; Z.cardOpen = () => cardOpen;
  Z.debug = { calm: () => { foes.length = orbs.length = bolts.length = 0; iT = 0; downT = 0; Z.hold = true; }, state: () => ({ iT, downT, cardOpen, pend, blocking: U.blocking(), b0: blk0(), freeze: S.freeze, lock: S.me.lock }), spawn: (k, dx, dy) => spawn(k || 'grub', S.me.x + (dx == null ? 3 : dx), S.me.y + (dy || 0)), clear: () => { foes.length = 0; }, siege: () => startSiege(), frost: (x, y, r) => frostWater({ x, y }, r), rain: (v) => { rainW = v; wetC.clear(); }, cards: () => { pend++; }, choose, endNow: (won) => sg && endSiege(won), offer };
})();
