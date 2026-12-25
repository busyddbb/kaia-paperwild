/* 界潮 — 一局之外的事：成就、每日挑战、月下小院
   都存在 Z.G.sv 里，只在这台设备上。 */
(function () {
  const BI = window.BI, Z = BI.Z, L = Z.L, G = Z.G, A = (Z.A = {}), S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), any = (l) => l[(Math.random() * l.length) | 0];
  /* —— 成就：都是玩着玩着就会碰到的 —— */
  const P = () => G.sv.prog, cnt = (o) => Object.keys(o || {}).length;
  A.L = [
    ['t1', 'tides', 3, 10, ['站稳脚跟', 'Finding your feet'], ['一共守住 3 潮', 'Hold 3 tides in all']], ['t2', 'tides', 30, 60, ['老潮人', 'Old salt'], ['一共守住 30 潮', 'Hold 30 tides in all']],
    ['w1', 'win', 1, 30, ['送它回家', 'Homeward'], ['把月亮送回天上', 'Send the moon home']], ['w5', 'win', 5, 80, ['月亮的老朋友', 'Friend of the moon'], ['送月亮回家 5 次', 'Send the moon home 5 times']],
    ['k1', 'ko', 100, 15, ['热身', 'Warmed up'], ['一共打退 100 只', 'Beat 100 foes']], ['k2', 'ko', 2000, 80, ['一夫当关', 'One-person wall'], ['一共打退 2000 只', 'Beat 2,000 foes']],
    ['c1', 'combo', 30, 20, ['停不下来', 'On a roll'], ['连着打退 30 只', 'Reach a streak of 30']], ['c2', 'combo', 80, 50, ['一口气', 'In one breath'], ['连着打退 80 只', 'Reach a streak of 80']],
    ['s1', 'slam', 30, 20, ['贴墙站好', 'Wall bouncer'], ['把怪撞上墙或者树 30 次', 'Slam foes into walls or trees 30 times']],
    ['f1', 'crew', 10, 15, ['自家种的', 'Home-grown'], ['10 棵庄稼跳出来帮忙', 'Have 10 crops jump in to help']], ['f2', 'big', 1, 20, ['好大一个', 'What a whopper'], ['四格合成一只巨型庄稼', 'Merge four crops into a giant']], ['f3', 'big', 15, 60, ['巨物农场', 'Giant farm'], ['合出 15 只巨型庄稼', 'Merge 15 giants']],
    ['e1', 'rea', 10, 20, ['火遇到水', 'Mix it up'], ['打出 10 次元素反应', 'Trigger 10 element reactions']], ['e2', 'rea', 150, 60, ['元素大师', 'Element master'], ['打出 150 次元素反应', 'Trigger 150 element reactions']],
    ['q1', 'qz', 1, 15, ['玩得不错', 'Good sport'], ['赢一次退潮小挑战', 'Win a low-tide game']], ['q2', 'qz', 15, 60, ['海滩之星', 'Star of the beach'], ['赢 15 次退潮小挑战', 'Win 15 low-tide games']],
    ['p1', 'kin', 1, 15, ['你好呀', 'Hello there'], ['孵出第一只伙伴', 'Hatch your first companion']], ['p2', () => cnt(G.sv.dex), 12, 60, ['交际花', 'Everybody\'s friend'], ['认识 12 种伙伴', 'Meet 12 kinds of companion']],
    ['b1', () => cnt(G.sv.boss), 6, 80, ['都打服了', 'Six for six'], ['六位首领都打赢过', 'Beat all six bosses']], ['h1', () => A.yard().pets.length, 4, 30, ['热热闹闹', 'Full of life'], ['小院里住进 4 只伙伴', 'Give 4 companions a home in the yard']], ['h2', 'baby', 1, 30, ['新成员', 'New arrival'], ['小院里孵出一只宝宝', 'Hatch a baby in the yard']],
    ['d1', 'daily', 1, 20, ['今天也来了', 'Here today'], ['完成一次每日挑战', 'Finish a daily challenge']], ['d2', 'daily', 7, 80, ['风雨无阻', 'Come rain or shine'], ['完成 7 次每日挑战', 'Finish 7 daily challenges']],
    ['g1', 'chap', 1, 30, ['第一扇门', 'Through the gate'], ['在世界里打赢一位守层的首领', 'Beat a layer boss in any world']], ['g2', () => Z.CH.cleared(), 6, 120, ['六界走遍', 'All six worlds'], ['六个世界的首领都打赢', 'Beat the boss of all six worlds']], ['g3', () => Math.max(0, ...Object.values(G.sv.ch || {}).map((v) => v.l || 0)), 15, 80, ['往深处走', 'Deep diver'], ['走到第 15 层', 'Reach layer 15']],
    ['g4', () => Z.TR.got(), 9, 60, ['半架珍宝', 'Half a shelf'], ['找到 9 件珍宝', 'Find 9 treasures']], ['g5', () => Z.TR.got(), 18, 200, ['满架生辉', 'Full shelf'], ['找齐 18 件珍宝', 'Find all 18 treasures']],
  ].map(([id, k, n, star, t, d]) => ({ id, k, n, star, t, d })); A.val = (a) => Math.min(a.n, typeof a.k === 'function' ? a.k() : P()[a.k] || 0); A.got = () => A.L.filter((a) => G.sv.ach[a.id]).length;
  A.check = () => { for (const a of A.L) if (!G.sv.ach[a.id] && A.val(a) >= a.n) { G.sv.ach[a.id] = 1; G.sv.star += a.star; G.save(); const s = S(), go = () => { snd('fanfare'); BI.TU.award ? BI.TU.award(a) : BI.TU.toast(L('成就：', 'Achievement: ') + L(...a.t) + '　+' + a.star, 5); }; if (s && s.late && !s.title) s.late.push({ t: 0.3, fn: go }); else go(); return; } };
  // 不用到处埋点：隔半秒看一眼这一局的数字涨了多少
  const K = ['ko', 'slam', 'crew', 'big', 'rea', 'qz', 'kin']; let of = null, last = {}, tm = 0;
  A.step = (dt) => { const s = S(); if (s.title) return; if (of !== s) { of = s; last = {}; for (const k of K) last[k] = s.stat[k] || 0; } if ((tm -= dt) > 0) return; tm = 0.6; const p = P(); let ch = 0; for (const k of K) { const v = s.stat[k] || 0, d = v - last[k]; if (d > 0) { p[k] = (p[k] || 0) + d; ch = 1; } last[k] = v; } if ((s.stat.combo || 0) > (p.combo || 0)) { p.combo = s.stat.combo; ch = 1; } if (ch) A.dirty = 1; A.check(); };

  /* —— 每日挑战：一天一个角色、一个世界、一条规则 —— */
  A.R = {
    ench: { n: ['满手元素', 'All elements'], d: ['每次升级都是附魔', 'Every level-up is an element'] },
    glass: { n: ['一碰就碎', 'Glass heart'], d: ['打得疼一倍，但只有 2 颗心', 'Double damage, but only 2 hearts'] },
    tower: { n: ['塔说了算', 'Tower day'], d: ['塔的伤害翻倍，自己打得轻', 'Towers hit twice as hard, you hit softer'] },
    farm: { n: ['大丰收', 'Bumper crop'], d: ['带着 14 颗果子开局，庄稼长得飞快', 'Start with 14 fruit, and crops grow at speed'] },
    rush: { n: ['赶海', 'Quick tides'], d: ['退潮时间减半，升级快一倍', 'Low tide is half as long, levels come twice as fast'] },
  };
  A.day = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  A.daily = () => { const d = A.day(), h = (n) => { let x = Math.imul(d ^ (n * 7919), 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; }, pick = (l, n) => l[h(n) % l.length], q = G.sv.daily, on = q && q.d === d; return { d, who: pick(Z.CAST, 1).id, world: pick(Z.WORLDS, 2).id, rule: pick(Object.keys(A.R), 3), best: on ? q.best : 0, done: on ? q.done : 0, goal: 4 }; };
  A.is = (r) => { const s = S(); return !!(s && s.daily && s.daily.rule === r); };
  A.score = () => { const s = S(), t = s.stat; return (s.n - 1) * 200 + t.ko * 5 + t.combo * 4 + (t.rea || 0) * 4 + (t.qz || 0) * 60 + (t.big || 0) * 20; };
  // 开一局每日：先记下平时用谁，打完换回来
  A.start = () => { const q = A.daily(); Z.first = q.world; G.trial = q.who; Z.new(); Z.first = null; const s = S(); s.daily = { d: q.d, rule: q.rule, who: q.who }; A.rule(s, 1); };
  A.rule = (s, fresh) => { if (!s.daily) return; if (s.daily.rule === 'farm' && fresh) s.res.fruit = 14; if (s.daily.rule === 'glass') { s.hero.max = s.hero.base = Math.min(2, s.hero.max); s.hero.hp = Math.min(s.hero.hp, s.hero.max); } Z.K.apply(); };
  A.pw = () => (A.is('glass') ? 2 : A.is('tower') ? 0.65 : 1);
  // 守过第几潮、打完了都来这里记分
  A.mark = () => { const s = S(); if (!s.daily) return null; const d = s.daily.d, q = G.sv.daily && G.sv.daily.d === d ? G.sv.daily : (G.sv.daily = { d, best: 0, done: 0 }), v = A.score(); const nw = v > q.best; q.best = Math.max(q.best, v); let gift = 0; if (!q.done && s.n > 4) { q.done = 1; gift = 30; G.gain(30); P().daily = (P().daily || 0) + 1; } G.save(); return { v, best: q.best, nw, gift, done: q.done }; };
  A.low = () => { const s = S(); if (s.daily && s.n > 4) { const r = A.mark(); if (r && r.gift) { snd('fanfare'); BI.TU.toast(L('今日挑战完成！星砂 +30。接着守，分数还能涨', 'Daily challenge done! Star sand +30. Keep going for a higher score'), 7); } } A.guest(); if (A.dirty) { A.dirty = 0; G.save(); } };

  /* —— 月下小院 —— */
  A.CAP = 12; A.V = [['', ''], ['樱粉', 'Blossom'], ['海蓝', 'Ocean'], ['薄荷', 'Mint'], ['夜紫', 'Dusk'], ['金光', 'Golden']]; A.VC = ['#fff', '#ff9ac8', '#5ac8ff', '#7af0c0', '#b08aff', '#ffd23c'];
  A.yard = () => { const v = G.sv; if (!v.yard) v.yard = { pets: [], at: Date.now(), pair: null, id: 1, help: 0 }; return v.yard; };
  const H = 36e5; A.rate = () => A.yard().pets.reduce((a, p) => a + 0.5 + 0.5 * p.s + (p.v ? 0.5 : 0), 0); // 每小时攒多少
  A.sand = () => Math.floor(A.rate() * Math.min(12, Math.max(0, (Date.now() - A.yard().at) / H)));
  A.collect = () => { const n = A.sand(), y = A.yard(); if (n < 1) return 0; y.at = Date.now(); G.sv.star += n; G.save(); return n; };
  const settle = () => { const n = A.sand(); if (n) A.collect(); else if (!A.yard().pets.length) A.yard().at = Date.now(); };
  // 住进来：已经有一样的，就给它加一颗星
  A.home = (k, v, q) => { const y = A.yard(); v = v || 0; const o = y.pets.find((p) => p.k === k && p.v === v); settle(); if (o) { if (o.s < 5) { o.s++; G.save(); A.check(); return { up: 1, p: o }; } G.sv.star += 20; G.save(); return { full: 1, p: o }; } if (y.pets.length >= A.CAP) return null; const p = { i: y.id++, k, v, q: q || 'quick', s: 1 }; y.pets.push(p); if (!y.help) y.help = p.i; G.save(); A.check(); return { p }; };
  A.leave = (i) => { const y = A.yard(), p = y.pets.find((o) => o.i === i); if (!p) return 0; settle(); y.pets = y.pets.filter((o) => o !== p); if (y.pair && (y.pair.a === i || y.pair.b === i)) y.pair = null; if (y.help === i) y.help = (y.pets[0] || {}).i || 0; const n = 8 * p.s; G.sv.star += n; G.save(); return n; };
  // 配对：两只待在一起，再守三潮就有一颗蛋；宝宝随爸妈其中一个，常常换个新花色
  A.NEED = 3; A.pair = (a, b) => { const y = A.yard(); if (a === b || y.pair) return false; y.pair = { a, b, t: P().tides || 0 }; G.save(); return true; }; A.left = () => { const q = A.yard().pair; return q ? Math.max(0, A.NEED - ((P().tides || 0) - q.t)) : 0; };
  A.hatch = () => { const y = A.yard(), q = y.pair; if (!q || A.left() > 0) return null; const a = y.pets.find((p) => p.i === q.a), b = y.pets.find((p) => p.i === q.b); y.pair = null; if (!a || !b) { G.save(); return null; } const o = any([a, b]), r = Math.random(), v = r < 0.05 + 0.01 * (a.s + b.s) ? 5 : r < 0.65 ? 1 + ((Math.random() * 4) | 0) : any([a.v, b.v]); P().baby = (P().baby || 0) + 1; const dx = G.sv.dex; dx[o.k] = 1; const res = A.home(o.k, v, any(Object.keys(Z.PT.Q))) || { none: 1, p: { k: o.k, v, s: 1 } }; if (res.none) G.sv.star += 30; G.save(); A.check(); return res; };
  // 帮手：第三潮来串门，几颗星就是几级
  A.guest = () => { const s = S(), y = A.yard(), p = y.pets.find((o) => o.i === y.help); if (!p || s.n !== 3 || s.guest || s.pets.some((o) => o.k === p.k) || s.pets.length >= Z.PT.MAX) return; s.guest = 1; s.late.push({ t: 5, fn: () => { const h = s.hero, q = Z.PT.make(p.k, h.x + 1.2, h.y + 0.6, p.s, null, p.q); q.v = p.v; s.pets.push(q); snd('fanfare'); Z._.ring(q.x, q.y, 2, '#ffe27a', 0.5); Z.puff(q.x, q.y - 0.3, '#ffe27a', 18, 1.6); BI.TU.toast(L('小院里的' + Z.KIN[p.k].n[0] + '来帮忙了！', Z.KIN[p.k].n[1] + ' came over from your yard to help!'), 5); BI.TU.sync(); } }); };
})();
