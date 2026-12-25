/* 界潮 — 珍宝
   只有篇章的首领才有。六个世界各三件，越稀有越难得；重复拿到会升星，最多三星。
   带在身上才管用，哪种玩法都算数。能带几件看你闯过几个世界。 */
(function () {
  const BI = window.BI, Z = BI.Z, L = Z.L, T = (Z.TR = {}), S = () => Z.S, X = () => Z._, C = Math.cos, N = Math.sin, snd = (n, o) => BI.A && BI.A.play(n, o), live = (f) => f.st !== 'ko' && f.st !== 'gone', dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const P = (v) => Math.round(v * 100) + '%';
  /* id 世界 稀有度(1 少见 2 珍贵 3 传说) 每颗星的数值 名字 说明 */
  T.L = [
    ['bell', 'old', 1, [9, 7, 5.5], ['青铜小铃', 'Bronze bell'], (v) => ['每 ' + v + ' 秒响一次，震开身边的怪', 'Rings every ' + v + 's and shoves foes away']],
    ['tiger', 'old', 2, [0.15, 0.22, 0.3], ['虎头令', 'Tiger token'], (v) => ['打头目和首领，伤害 +' + P(v), '+' + P(v) + ' damage to leaders and bosses']],
    ['puppet', 'old', 3, [1, 1, 2], ['不倒铜人', 'Bronze tumbler'], (v, n) => ['倒下时弹起来接着打，每局 ' + v + ' 次，回' + (n > 1 ? '满血' : '一半血'), 'Bounce back when you fall, ' + v + (v > 1 ? ' times' : ' time') + ' a run, with ' + (n > 1 ? 'full' : 'half') + ' hearts']],
    ['shoes', 'xian', 1, [0.07, 0.1, 0.13], ['踏云鞋', 'Cloud shoes'], (v) => ['走得快 ' + P(v), 'Move ' + P(v) + ' faster']],
    ['gourd', 'xian', 2, [26, 21, 16], ['玉葫芦', 'Jade gourd'], (v) => ['每 ' + v + ' 秒回一颗心', 'Mends one heart every ' + v + 's']],
    ['swords', 'xian', 3, [3.6, 2.9, 2.2], ['飞剑匣', 'Sword case'], (v) => ['每 ' + v + ' 秒飞出三把小剑，自己找怪', 'Every ' + v + 's, three little swords hunt foes']],
    ['bubble', 'magic', 1, [26, 21, 17], ['泡泡瓶', 'Bubble vial'], (v) => ['每 ' + v + ' 秒裹一层泡泡，挡一次伤害', 'A bubble blocks one hit every ' + v + 's']],
    ['hat', 'magic', 2, [0.25, 0.37, 0.5], ['星星尖帽', 'Starry hat'], (v) => ['附魔和反应，伤害 +' + P(v), 'Elements hit ' + P(v) + ' harder']],
    ['mirror', 'magic', 3, [0.16, 0.21, 0.27], ['回声镜', 'Echo mirror'], (v) => ['打中时有 ' + P(v) + ' 的机会再打一遍', P(v) + ' of your hits land twice']],
    ['magnet', 'alien', 1, [0.2, 0.3, 0.4], ['磁力环', 'Magnet ring'], (v) => ['东西老远就飞过来，星砂多拿 ' + P(v), 'Loot flies to you, and ' + P(v) + ' more star sand']],
    ['pullb', 'alien', 2, [2.6, 3.1, 3.6], ['引力珠', 'Gravity bead'], (v) => ['重击把 ' + v + ' 步内的怪拽到一起', 'Heavy hits drag in foes within ' + v + ' steps']],
    ['ufo', 'alien', 3, [1.7, 1.35, 1.05], ['口袋飞碟', 'Pocket saucer'], (v) => ['跟着你飞，每 ' + v + ' 秒电一只怪', 'Follows you and zaps a foe every ' + v + 's']],
    ['chip', 'tech', 1, [0.08, 0.12, 0.16], ['超频芯片', 'Overclock chip'], (v) => ['出手快 ' + P(v), 'Attack ' + P(v) + ' faster']],
    ['cellb', 'tech', 2, [0.18, 0.27, 0.36], ['小电池', 'Pocket battery'], (v) => ['大招攒得快 ' + P(v), 'Your power charges ' + P(v) + ' faster']],
    ['eye', 'tech', 3, [9, 7, 6], ['激光眼', 'Laser eye'], (v) => ['每打中 ' + v + ' 下，射出一道激光', 'Every ' + v + ' hits fires a laser']],
    ['coin', 'city', 1, [0.07, 0.1, 0.13], ['幸运币', 'Lucky coin'], (v) => ['有 ' + P(v) + ' 的机会打出双倍', P(v) + ' chance of double damage']],
    ['radio', 'city', 2, [6.5, 5.4, 4.4], ['小音箱', 'Boombox'], (v) => ['每 ' + v + ' 秒放一圈音波，震晕旁边的怪', 'Every ' + v + 's a sound wave stuns nearby foes']],
    ['egg', 'city', 3, [1, 2, 3], ['金扭蛋', 'Golden capsule'], (v) => ['每局开头先挑 ' + v + ' 样本事', 'Start every run with ' + v + (v > 1 ? ' picks' : ' pick')]],
  ].map(([id, w, r, v, n, d]) => ({ id, w, r, v, n, d })); const by = (T.by = {}); T.L.forEach((q) => (by[q.id] = q));
  T.RN = [0, ['少见', 'Rare'], ['珍贵', 'Epic'], ['传说', 'Legendary']]; T.RC = [0, '#58c0ff', '#c08aff', '#ffb42e'];
  T.lv = (id) => (Z.G.sv.tr || {})[id] || 0; T.on = () => Z.G.sv.trOn || (Z.G.sv.trOn = []); T.got = () => T.L.filter((q) => T.lv(q.id)).length;
  T.slots = () => { const n = Z.CH.cleared(); return 1 + (n >= 2) + (n >= 4); }; T.v = (id) => { const l = Z.G.sv.trOn; return l && l.includes(id) ? by[id].v[T.eff(id) - 1] : 0; };
  // 成对：同一个世界的两件一起带着，两件都当多一颗星
  T.pair = (id) => { const l = Z.G.sv.trOn; return !!l && l.includes(id) && l.some((o) => o !== id && by[o] && by[o].w === by[id].w); }; T.eff = (id) => Math.min(3, Math.max(1, T.lv(id)) + (T.pair(id) ? 1 : 0));
  T.desc = (id, n) => { n = n || T.eff(id); return L(...by[id].d(by[id].v[n - 1], n)); }; T.name = (id) => L(...by[id].n);
  T.wear = (id) => { const l = T.on(), i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else { if (!T.lv(id)) return false; if (l.length >= T.slots()) l.shift(); l.push(id); } Z.G.save(); return true; };
  // 掉哪一件：越深越容易出好的，还没有的机会大
  T.roll = (w, d, first) => { const l = T.L.filter((q) => q.w === w), W = [0, 62 - 9 * Math.min(4, d - 1), 28 + 5 * Math.min(4, d - 1), 10 + 6 * Math.min(4, d - 1)]; let a = l.map((q) => W[q.r] * (T.lv(q.id) ? (T.lv(q.id) >= 3 ? 0.4 : 1) : 2.2)), r = Math.random() * a.reduce((x, y) => x + y, 0), q = l[0]; for (let i = 0; i < l.length; i++) if ((r -= a[i]) <= 0) { q = l[i]; break; } return T.give(q.id); };
  T.give = (id) => { const q = by[id], sv = Z.G.sv; sv.tr = sv.tr || {}; const o = sv.tr[q.id] || 0, res = { id: q.id, nw: !o, lv: Math.min(3, o + 1), full: o >= 3 }; if (res.full) Z.G.gain(40 * q.r); else sv.tr[q.id] = o + 1; if (!o && T.on().length < T.slots()) T.on().push(q.id); Z.G.save(); return res; };

  /* —— 管用的地方 —— */
  T.begin = (again) => { const s = S(); s.tr = { t: {}, up: T.v('puppet'), n: 0, bub: 0 }; const e = T.v('egg'); if (e && !again && !s.trE) { s.trE = 1; s.lvq += e; s.lvT = 2.2; } };
  const near = (R, n) => { const h = S().hero; return S().foes.filter((f) => Z.H.bad(f) && dist(f, h) < R).sort((a, b) => dist(a, h) - dist(b, h)).slice(0, n); }, pw = () => (S().hero.pwr || 1) * (1 + 0.12 * Math.max(0, S().n - 1));
  let busy = 0;
  T.dmg = (f) => (f.boss || f.elite ? 1 + T.v('tiger') : 1);
  T.hit = function (f, d, o) { // 主角自己打中的
    if (busy || o.form || o.pet || o.tw) return; const s = S(), h = s.hero, t = s.tr; if (!t) return; busy = 1; try {
      const m = T.v('mirror'); if (m && !o.soft && Math.random() < m) s.late.push({ t: 0.13, fn: () => { if (live(f)) { X().ring(f.x, f.y, 1.1, '#d8a8ff', 0.3); Z.hurt(f, d, Object.assign({}, o, { form: 1, c: '#e0b8ff' })); } } });
      const e = T.v('eye'); if (e && !o.soft && ++t.n >= e) { t.n = 0; const a = Math.atan2(f.y - h.y, f.x - h.x); s.late.push({ t: 0.06, fn: () => Z.BO.CAST.tech(h.x, h.y, 1.1 * pw(), null, a) }); }
      const g = T.v('pullb'); if (g && o.crit && !(t.g > s.t)) { t.g = s.t + 0.9; X().ring(f.x, f.y, g, '#a8ff8a', 0.35); for (const q of s.foes) if (q !== f && Z.H.bad(q) && !q.boss && dist(q, f) < g) { const a = Math.atan2(f.y - q.y, f.x - q.x), k = dist(q, f) * 3.2; q.kx = C(a) * k; q.ky = N(a) * k; q.stun = Math.max(q.stun, 0.25); } snd('warp', { em: 'subtle' }); }
    } finally { busy = 0; } };
  T.guard = () => { const s = S(), h = s.hero, t = s.tr; if (!t || !(t.bub > 0) || h.inv > 0 || h.down > 0 || h.dash > 0) return false; t.bub = 0; t.t.bubble = T.v('bubble'); h.inv = 0.8; s.stop = 0.05; X().ring(h.x, h.y, 1.9, '#ffb0f0', 0.4); Z.puff(h.x, h.y - 0.4, '#ffd0f8', 14, 1.6); snd('pop'); Z.say(h.x, h.y - 1.8, L('泡泡挡住了！', 'Bubble blocked it!'), '#ffb0f0', 1); return true; };
  T.rise = () => { const s = S(), h = s.hero, t = s.tr; if (!t || !(t.up > 0)) return false; t.up--; h.hp = T.eff('puppet') > 1 ? h.max : Math.ceil(h.max / 2); h.inv = 2.4; s.slow = 0.5; s.flash = 0.2; h.cheer = 0.7; X().ring(h.x, h.y, 3.6, '#ffc24a', 0.55); Z.puff(h.x, h.y, '#ffd76a', 20, 2); snd('gong'); snd('lvup'); for (const f of near(3.4, 20)) { const a = Math.atan2(f.y - h.y, f.x - h.x); Z.hurt(f, 20 * pw(), { kx: C(a) * 13, ky: N(a) * 13, up: 6, stun: 0.8, form: 1 }); } Z.say(h.x, h.y - 1.8, L('弹起来了！', 'Bounced back!'), '#ffd76a', 1); return true; };
  T.step = function (dt) {
    const s = S(), h = s.hero; if (!s.tr) T.begin(s.n > 1 || s.trips > 0); const t = s.tr; if (h.down > 0 || s.over) return; const l = T.on(); if (!l.length) return; const tick = (id, need) => { const v = T.v(id); if (!v) return 0; const k = t.t[id] == null ? (t.t[id] = v * 0.6) : t.t[id]; if (k > 0) { t.t[id] = k - dt; return 0; } if (need && !near(need, 1).length) return 0; t.t[id] = v; return v; };
    if (tick('bell', 2.6)) { X().ring(h.x, h.y, 2.9, '#ffc24a', 0.45); s.fx.push({ k: 'bw', x: h.x, y: h.y, r: 2.7, c: '#ffc23c', t: 0, d: 0.45 }); snd('bell', { em: 'subtle' }); for (const f of near(2.8, 20)) { const a = Math.atan2(f.y - h.y, f.x - h.x); Z.hurt(f, 14 * pw(), { kx: C(a) * 11, ky: N(a) * 11, up: 4, stun: 0.5, form: 1, c: '#ffd76a' }); } }
    if (h.hp < h.max && tick('gourd')) { h.hp++; Z.say(h.x, h.y - 1.5, '♥', '#7af0c0', 1); snd('pick'); BI.TU.sync(); }
    if (tick('swords', 6.5)) { near(6.5, 3).forEach((f, i, a) => { for (let j = 0; j < (a.length === 1 ? 3 : a.length === 2 && !i ? 2 : 1); j++) s.late.push({ t: i * 0.08 + j * 0.12, fn: () => { if (!live(f)) return; const a = Math.atan2(f.y - 0.4 - h.y, f.x - h.x); s.shots.push({ x: h.x, y: h.y - 0.2, vx: C(a) * 15, vy: N(a) * 15, d: 12 * pw(), t: 0 }); } }); }); snd('slash', { em: 'subtle' }); }
    if (T.v('bubble') && !(t.bub > 0) && tick('bubble')) { t.bub = 1; X().ring(h.x, h.y, 1.4, '#ffb0f0', 0.4); snd('bubble', { em: 'subtle' }); }
    if (tick('ufo', 5.5)) { const f = near(5.5, 1)[0]; X().bolt({ x: h.x - 0.7, y: h.y - 0.9 }, f); Z.hurt(f, 15 * pw(), { form: 1, volt: 1, stun: 0.3, c: '#b8ff9a' }); snd('zap', { em: 'subtle' }); }
    if (tick('radio', 3)) { X().ring(h.x, h.y, 3.2, '#ff8ad0', 0.4); X().ring(h.x, h.y, 2, '#ffd0f0', 0.3); snd('sonic', { em: 'subtle' }); for (const f of near(3.1, 20)) Z.hurt(f, 9 * pw(), { stun: 0.8, up: 3, form: 1, c: '#ff9ad8' }); }
  };
})();
