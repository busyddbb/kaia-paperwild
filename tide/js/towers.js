/* 界潮 — 塔
   工具栏里还是那两座塔，可是每个世界里它们长得不一样、本事也不一样。裂变的光扫过，盖好的塔当场变身。
   「水边塔」（内部叫 pylon）：本事顺着水传出去，放在水边最划算；
   「远射塔」（内部叫 statue）：打得远，放在草丘上更远。 */
(function () {
  const TH = (f, d, o) => window.BI.Z.hurt(f, d, Object.assign({ tw: 1 }, o)); // 记在塔的账上：凌要看塔打退了多少
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, T = (Z.T = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin, snd = (n, o) => BI.A && BI.A.play(n, o), rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), live = (f) => f.st !== 'ko' && f.st !== 'gone';
  // n 名字 s 按钮上的短名 d 一句话说明 cd 多久一次 h 一次打多少 u 单位（卡片上写）
  const DEF = (T.DEF = {
    old: {
      pylon: { n: ['石狮', 'Stone lion'], s: ['石狮', 'Lion'], d: ['一声吼，把旁边水里的敌人全推开', 'Roars, and throws back every foe in the water beside it'], cd: 2.5, h: 12 },
      statue: { n: ['弩车', 'Ballista'], s: ['弩车', 'Ballista'], d: ['一箭穿过一整排；放在草丘上射得更远', 'One bolt pierces a whole line. Reaches further from a knoll'], cd: 1.15, h: 13 } },
    xian: {
      pylon: { n: ['玉莲', 'Jade lotus'], s: ['玉莲', 'Lotus'], d: ['花一开，旁边水里的敌人都变慢，附近的建筑慢慢修好', 'Slows every foe in the water beside it, and mends buildings nearby'], cd: 1.6, h: 6 },
      statue: { n: ['飞剑台', 'Sword shrine'], s: ['飞剑台', 'Swords'], d: ['飞剑自己追着敌人打，飞在天上的也躲不掉', 'Its swords chase their target, even in the air'], cd: 0.95, h: 11 } },
    magic: {
      pylon: { n: ['雪花球', 'Snow globe'], s: ['雪花球', 'Globe'], d: ['摇一摇，旁边的水连同敌人一起冻住', 'Give it a shake and the water beside it freezes, foes and all'], cd: 3.4, h: 10 },
      statue: { n: ['星星杖', 'Star wand'], s: ['星星杖', 'Wand'], d: ['星星打中一只，再弹到下一只', 'Its star leaps from one foe to the next'], cd: 1.3, h: 10 } },
    alien: {
      pylon: { n: ['引力球', 'Gravity orb'], s: ['引力球', 'Gravity'], d: ['把旁边水里的敌人拽到一起，方便一锅端', 'Drags the foes in the water beside it into one heap'], cd: 2.8, h: 13 },
      statue: { n: ['孢子炮', 'Spore cannon'], s: ['孢子炮', 'Spores'], d: ['往人堆里喷孢子，那一片一直掉血', 'Lobs spores that keep hurting everything in the cloud'], cd: 2.2, h: 6, dot: 7 } },
    tech: {
      pylon: { n: ['电桩', 'Zap post'], s: ['电桩', 'Zapper'], d: ['电到旁边相连的整片水面', 'Shocks all the water connected to it'], cd: 1.5, h: 12 },
      statue: { n: ['激光塔', 'Laser tower'], s: ['激光塔', 'Laser'], d: ['盯住一只不放，越照越疼', 'Locks on to one foe and burns hotter and hotter'], cd: 0.25, h: 2.2, ramp: 3 } },
    city: {
      pylon: { n: ['大音箱', 'Big speaker'], s: ['大音箱', 'Speaker'], d: ['跟着节拍一震，把旁边水里的敌人弹起来', 'Bounces the foes in the water beside it on the beat'], cd: 2.2, h: 12 },
      statue: { n: ['奶茶炮', 'Boba cannon'], s: ['奶茶炮', 'Boba'], d: ['往人堆里喷大珍珠，落地就炸开', 'Lobs giant tapioca pearls that burst on landing'], cd: 1.6, h: 18 } },
  });
  T.wd = (b) => (DEF[b.wd] ? b.wd : S().world); T.is = (v) => v === 'pylon' || v === 'statue'; T.def = (v, w) => (DEF[w || (S() && S().world) || 'old'] || DEF.old)[v];
  // 换世界的时候，工具栏上的名字和说明跟着换
  T.skin = (w) => { for (const v of ['pylon', 'statue']) { const d = DEF[w][v], t = Z.TOOL[v]; t.n = d.n; t.s = d.s; t.d = d.d; } T.w = w; };
  T.skin(Z.first || 'old');
  T.pow = (v, w, lv) => DEF[w][v].h * (v === 'pylon' ? [1, 1.5, 2.1][lv - 1] * (S().relics.arc ? 1.5 : 1) : [1, 1.45, 1.9][lv - 1]) * Z.G.towerK();
  const near = (p, R, ex) => { let b = null, bd = R; for (const f of S().foes) if (live(f) && !(ex && ex.has(f))) { const d = dist(f, p); if (d < bd) { bd = d; b = f; } } return b; };

  /* —— 水边塔 —— */
  const VO = { old: { c: '#ffd890', s: 'roar' }, xian: { c: '#a8ffd8', s: 'star' }, magic: { c: '#d8f0ff', s: 'freeze' }, alien: { c: '#d8a0ff', s: 'warp' }, tech: { c: '#8ff6ff', s: 'zap' }, city: { c: '#ff9ad0', s: 'bop' } };
  const ACT = {
    old: (f, p, k) => { const a = Math.atan2(f.y - p.y, f.x - p.x), v = (f.elite ? 5 : 11) + k; f.kx += C(a) * v; f.ky += N(a) * v; f.wind = 0; f.stun = Math.max(f.stun, 0.35); if (f.shd > 0) { f.shd = 0; Z.wild.chips('wood', f.x, f.y, a, 5, 1); } },
    xian: (f, p, k) => { f.slow = Math.max(f.slow || 0, 2 + k * 0.5); f.lotus = S().t + 2; },
    magic: (f, p, k) => Z.W.freeze(f, 1.1 + k * 0.35),
    alien: () => {}, tech: () => {},
    city: (f, p, k) => { const a = Math.atan2(f.y - p.y, f.x - p.x); f.kx += C(a) * 5; f.ky += N(a) * 5; if (!f.elite) { f.vz = Math.max(f.vz || 0, 5 + k); f.z = Math.max(f.z || 0, 0.02); } f.wind = 0; f.stun = Math.max(f.stun, 0.45); },
  };
  T.water = function (b, i, p) {
    const s = S(), w = T.wd(b), lv = b.lv || 1, D = DEF[w].pylon, d = T.pow('pylon', w, lv), x = i % MW, y = (i / MW) | 0, seeds = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.inb(x + dx, y + dy)) seeds.push(M.idx(x + dx, y + dy));
    const set = Z.water(seeds, Z.K.range('pylon', i, lv), p.x, p.y), F = s.foes.filter(live), wet = set.size ? F.filter((f) => !Z.H.dry(f) && (set.has(X().tileOf(f)) || (f.boss && [-1, 0, 1].some((q) => set.has(X().tileOf({ x: f.x + q, y: f.y })))))) : [], R = w === 'tech' ? 3.6 + (lv - 1) * 0.5 : 2.6 + (lv - 1) * 0.4;
    let dry = F.filter((f) => !wet.includes(f) && dist(f, p) < R + f.r * 0.5); if (w === 'tech') dry = wet.length ? [] : dry.sort((a, c) => dist(a, p) - dist(c, p)).slice(0, lv); if (!wet.length && !dry.length) { b.t = 0.22; return; }
    b.t = D.cd * (lv > 2 ? 0.8 : 1); b.on = b.on0 = w === 'tech' ? 0.3 : 0.5; const V = VO[w];
    if (wet.length) Z.shock(set, d, w === 'tech' ? 0.7 : 0.25, true, V); else snd(V.s, { em: 'subtle' });
    for (const f of dry) { if (w === 'tech') X().bolt({ x: p.x, y: p.y - 0.8 }, f); TH(f, d * 0.6, { c: V.c, stun: 0.3, soft: w !== 'tech', volt: w === 'tech' ? 1 : 0 }); }
    const all = [...wet, ...dry].filter((f) => live(f) && !f.boss && !f.still); for (const f of all) ACT[w](f, p, lv - 1);
    if (w !== 'tech') s.fx.push({ k: 'tw', w, x: p.x, y: p.y, r: R + 0.4, t: 0, d: w === 'alien' ? 0.9 : 0.6 });
    if (w === 'alien' && all.length) { let cx = 0, cy = 0; for (const f of all) { cx += f.x / all.length; cy += f.y / all.length; } const q = Math.hypot(cx - p.x, cy - p.y); if (q < 1.8) { const a = q > 0.1 ? Math.atan2(cy - p.y, cx - p.x) : Math.atan2(p.y - M.CY, p.x - M.CX); cx = p.x + C(a) * 1.8; cy = p.y + N(a) * 1.8; } (s.pulls = s.pulls || []).push({ x: cx, y: cy, l: all, t: 0, d: 0.85 }); }
    if (w === 'xian') Z.eachB((j, u, v, e) => { if (e.hp < e.max && Math.hypot(u + 0.5 - p.x, v + 0.5 - p.y) < 4.2) { e.hp = Math.min(e.max, e.hp + 3 * lv); if (Math.random() < 0.3) Z.puff(u + 0.5, v, '#b8ffd8', 2, 0.6); } });
  };

  /* —— 远射塔 —— */
  const LZ = new WeakMap(); T.laser = (b) => LZ.get(b); // 激光盯着谁（不存进存档）
  const pickT = (p, R) => S().foes.filter((f) => live(f) && dist(f, p) < R).sort((a, c) => Math.hypot(a.x - M.CX, a.y - M.CY) - Math.hypot(c.x - M.CX, c.y - M.CY));
  const heap = (l, r) => { let b = null, bn = -1; for (const f of l.slice(0, 14)) { const n = l.filter((e) => dist(e, f) < r).length + (f.boss ? 3 : 0); if (n > bn) { bn = n; b = f; } } return b; };
  T.far = function (b, i, p, dt0) {
    const s = S(), w = T.wd(b), lv = b.lv || 1, D = DEF[w].statue, d = T.pow('statue', w, lv), rg = Z.K.range('statue', i, lv), ex = (s.relics.statue ? 1 : 0) + (lv > 2 ? 1 : 0), c = pickT(p, rg); b.t = D.cd;
    if (w === 'tech') { // 激光：一直盯着同一只，越照越疼
      const o = LZ.get(b) || { l: [] }; LZ.set(b, o); o.l = o.l.filter((q) => live(q.f) && dist(q.f, p) < rg + 0.8); for (const f of c) { if (o.l.length > ex) break; if (!o.l.some((q) => q.f === f)) o.l.push({ f, k: 0 }); } if (!o.l.length) { b.t = 0.15; return; }
      if (s.t - (o.sn || -9) > 0.9 || s.t < o.sn) { o.sn = s.t; snd('laser', { em: 'subtle' }); } for (const q of o.l) { q.k = Math.min(1, q.k + D.cd / 2); TH(q.f, d * (1 + q.k * D.ramp), { soft: 1, c: '#8ff6ff' }); } b.on = 0.3; return; }
    if (!c.length) { b.t = 0.2; return; } b.on = b.on0 = 0.22; const n = 1 + ex;
    if (w === 'old') { const a0 = Math.atan2(c[0].y - p.y, c[0].x - p.x); for (let k = 0; k < n; k++) { const a = a0 + (k ? (k % 2 ? 0.16 : -0.16) : 0); s.shots.push({ tk: 'bolt', x: p.x + C(a) * 0.5, y: p.y + N(a) * 0.5, a, v: 15, d, T: (rg + 2.5) / 15, t: 0, hit: new Set() }); } snd('twang'); }
    if (w === 'xian') { for (let k = 0; k < n; k++) s.shots.push({ tk: 'sword', x: p.x, y: p.y, a: Math.atan2(c[k % c.length].y - p.y, c[k % c.length].x - p.x) + (k - (n - 1) / 2) * 0.9, f: c[k % c.length], d, t: -0.05 * k, T: 1.7 }); snd('whoosh', { em: 'subtle' }); }
    if (w === 'magic') { for (let k = 0; k < 1 + (s.relics.statue ? 1 : 0); k++) s.shots.push({ tk: 'orb', x: p.x, y: p.y, x0: p.x, y0: p.y, f: c[k % c.length], d, n: 2 + lv, t: 0, T: 2.4, hit: new Set() }); snd('star', { em: 'subtle' }); }
    if (w === 'alien' || w === 'city') { const r = w === 'alien' ? 1.7 : 1.5; let l = c; for (let k = 0; k < n; k++) { const f = heap(l, r) || c[0], lead = 0.35, x = f.x + (f.vx || 0) * lead, y = f.y + (f.vy || 0) * lead; s.shots.push({ tk: w === 'alien' ? 'spore' : 'boba', x: p.x, y: p.y, x0: p.x, y0: p.y, x1: x, y1: y, a: Math.atan2(y - p.y, x - p.x), d, lv, r, t: -0.12 * k, T: w === 'alien' ? 0.75 : 0.62, sd: Math.random() * 9 }); l = l.filter((e) => dist(e, f) > r); if (!l.length) l = c; } snd(w === 'alien' ? 'blow' : 'pop', { em: 'subtle' }); }
  };
  // 飞在半路上的东西。返回 null 就是不归这里管
  T.shot = function (b, dt) {
    if (!b.tk) return null; const s = S(); if (b.t < 0) return true;
    if (b.tk === 'bolt') { b.x += C(b.a) * b.v * dt; b.y += N(b.a) * b.v * dt; for (const f of s.foes) if (live(f) && !b.hit.has(f) && dist(f, b) < f.r + 0.34) { b.hit.add(f); TH(f, b.d, { kx: C(b.a) * 2.6, ky: N(b.a) * 2.6, up: 0, w: 1 }); if (b.hit.size === 3) Z.say(f.x, f.y - 2, L('一箭三只！', 'Three in a row!'), '#ffd890', 1); } Z.wild.hit && Math.random() < dt * 9 && Z.wild.hit(b.x, b.y, 0.4, 1, b.a); return b.t < b.T; }
    if (b.tk === 'sword') { if (!b.f || !live(b.f)) b.f = near(b, 7); const f = b.f; if (f) { const want = Math.atan2(f.y - b.y, f.x - b.x), q = Math.atan2(N(want - b.a), C(want - b.a)); b.a += Math.max(-1, Math.min(1, q)) * Math.min(1, dt * (5 + b.t * 14)); } const v = 5 + Math.min(1, b.t * 3) * 9; b.x += C(b.a) * v * dt; b.y += N(b.a) * v * dt; if (f && dist(f, b) < f.r + 0.35) { s.fx.push({ k: 'cu', x: f.x, y: f.y, a: b.a, t: 0, d: 0.22 }); TH(f, b.d, { kx: C(b.a) * 1.6, ky: N(b.a) * 1.6, up: 0, c: '#c8fff0' }); return false; } return b.t < b.T; }
    if (b.tk === 'orb') { const f = b.f; if (!f || !live(f)) { b.f = near(b, 3.6, b.hit); if (!b.f) return false; return true; } const a = Math.atan2(f.y - b.y, f.x - b.x), q = dist(f, b), v = 11 * dt; b.a = a; if (q > v + f.r * 0.5) { b.x += C(a) * v; b.y += N(a) * v; return b.t < b.T; } b.hit.add(f); TH(f, b.d, { c: '#f0c8ff', stun: 0.15 }); X().ring(f.x, f.y, 0.9, '#e0a8ff', 0.25); snd('star', { em: 'subtle', pitch: 1 + b.hit.size * 0.12 }); b.x = b.x0 = f.x; b.y = b.y0 = f.y; b.t = 0; b.d *= 0.88; if (--b.n <= 0) return false; b.f = near(b, 3.8, b.hit); return !!b.f; }
    const k = Math.min(1, b.t / b.T); b.x = b.x0 + (b.x1 - b.x0) * k; b.y = b.y0 + (b.y1 - b.y0) * k; if (k < 1) return true;
    if (b.tk === 'spore') { (s.clouds = s.clouds || []).push({ x: b.x, y: b.y, r: b.r, t: 0, d: 2.6 + (b.lv > 1 ? 0.6 : 0), h: b.d, n: 0 }); X().ring(b.x, b.y, b.r, '#c8ff7a', 0.35); Z.puff(b.x, b.y, '#c8ff7a', 10, 1.4); snd('bubble'); return false; }
    X().ring(b.x, b.y, b.r + 0.2, '#ff9ad0', 0.35); Z.puff(b.x, b.y, '#ffe0f0', 12, 1.8); s.fx.push({ k: 'so', x: b.x, y: b.y, r: b.r, t: 0, d: 0.45, sd: b.sd }); snd('pop'); snd('splash', { em: 'subtle' }); let n = 0; for (const f of s.foes) if (live(f) && dist(f, b) < b.r + f.r * 0.6) { const a = Math.atan2(f.y - b.y, f.x - b.x); TH(f, b.d, { kx: C(a) * 5, ky: N(a) * 5, up: 2.4, stun: 0.2, c: '#ffc0e0' }); n++; } return false;
  };
  T.tick = (b, i, x, y) => { const p = { x: x + 0.5, y: y + 0.5 }; if (b.v === 'pylon') T.water(b, i, p); else T.far(b, i, p); };
  // 每一帧：引力拽人、孢子云掉血
  T.step = function (dt) {
    const s = S(); if (T.w !== s.world) { T.skin(s.world); if (BI.TU.bar) BI.TU.bar(); }
    if (s.pulls && s.pulls.length) s.pulls = s.pulls.filter((q) => { q.t += dt; for (const f of q.l) if (live(f)) { const d = dist(f, q); f.stun = Math.max(f.stun, 0.12); f.wind = 0; if (d > 0.35) { const v = Math.min(d / Math.max(dt, 0.01), (f.elite ? 2.2 : 6.5) * (0.5 + q.t)); X().move(f, (q.x - f.x) / d * v, (q.y - f.y) / d * v, dt); } } return q.t < q.d; });
    if (s.clouds && s.clouds.length) s.clouds = s.clouds.filter((q) => { q.t += dt; if (q.t > (q.n + 1) * 0.42) { q.n++; for (const f of s.foes) if (live(f) && dist(f, q) < q.r + f.r * 0.5) { TH(f, q.h, { soft: 1, c: '#c8ff7a' }); f.slow = Math.max(f.slow || 0, 0.5); } } return q.t < q.d; });
  };
})();
