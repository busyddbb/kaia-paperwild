/* 界潮 — 开荒
   月亮脚下是一小片干净的草坪，外面一圈是荒地：杂草一刀一片，荆棘两刀，树桩三刀，石头四刀。
   清干净 → 锄头划一遍翻成耕地 → 再划一遍播种 → 等它长 → 怪来了自己跳出来打（crew.js）。清出来的地这一局不会再长草。
   潮水淹过的耕地变成淤泥，长得快一倍：想要快，就挖水渠把潮水引上来。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, F = (Z.F = {}), S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), H = (a, b, c) => M.ih(a, b, c);
  // 平滑的噪声：荒地成片，不是撒芝麻
  const vn = (x, y, c, s) => { const X = Math.floor(x / c), Y = Math.floor(y / c), u = x / c - X, v = y / c - Y, e = (k) => k * k * (3 - 2 * k), a = H(X, Y, s), b = H(X + 1, Y, s), d = H(X, Y + 1, s), f = H(X + 1, Y + 1, s); return a + (b - a) * e(u) + (d - a) * e(v) + (a - b - d + f) * e(u) * e(v); };
  F.R0 = 6.2; F.R1 = 12.5; // 草坪有多大、荒地到哪里
  F.lay = function (free) {
    const o = []; for (let y = 14; y < 42; y++) for (let x = 20; x < 53; x++) {
      const i = M.idx(x, y), k = M.k[i], X = x + 0.5, Y = y + 0.5, d = Math.hypot(X - M.CX, (Y - M.CY - 0.5) * 1.06); if ((k !== 2 && k !== 3) || d < F.R0 || d > F.R1 || M.onRamp(X, Y, 0.75) || Math.hypot(X - 41.7, Y - 18.8) < 2.1 || Math.hypot(X - Z.NEST[0], Y - Z.NEST[1]) < 2 || !free(X, Y)) continue;
      const n = vn(x, y, 4.2, 301), q = H(x, y, 302); if (n < 0.37) continue; const deep = n > 0.55, j = (c) => (H(x, y, c) - 0.5) * 0.3, kk = deep && q < 0.1 ? 'stump' : deep && q < 0.18 ? 'rock' : q > 0.88 ? 'thorn' : 'weed'; o.push({ k: kk, x: X + j(303), y: Y + j(304), r: H(x, y, 305) * 6.283, s: kk === 'rock' ? 0.72 + H(x, y, 306) * 0.16 : 0.92 + H(x, y, 306) * 0.22, f: 1, i });
    } return o;
  };
  F.WILD = { weed: 1, thorn: 1, stump: 1, rock: 1 };
  F.at = (i) => (F.map && F.map.get(i)) || null; // 这一格上还没清掉的荒物
  F.reset = () => { const m = (F.map = new Map()); for (const q of Z.wild.T) if (q.f) m.set(q.i, q); F.all = m.size; };
  F.why = (q) => ({ weed: L('先把杂草割掉', 'Cut the weeds first'), thorn: L('先把荆棘砍掉', 'Clear the brambles first'), stump: L('先把树桩砍掉', 'Chop out the stump first'), rock: L('先把石头敲开', 'Break the rock first') }[q.k]);
  // 开够多少块，就挖到点什么
  const GOAL = (F.GOAL = [[12, 'chest'], [30, 'heart'], [55, 'sand'], [90, 'heart']]);
  F.next = () => { const n = S().clr.length; return GOAL.find((g) => g[0] > n && g[0] <= F.all) || null; };
  const gift = (q, k) => {
    const s = S(), h = s.hero, n = s.clr.length; snd('fanfare'); X().ring(q.x, q.y, 2.2, '#ffe27a', 0.6); Z.puff(q.x, q.y, '#ffe9b0', 16, 1.6);
    if (k === 'chest') { s.nodes.push({ k: 'chest', x: q.x, y: q.y, hp: 2, v: 0, hit: 0, r: 0.45 }); BI.TU.toast(L('开出 ' + n + ' 块地，挖到一个宝箱！', n + ' plots cleared. You dug up a chest!'), 5); }
    if (k === 'heart') { h.max++; h.hp++; Z.say(h.x, h.y - 1.6, '♥ +1', '#ff7a90', 1); BI.TU.toast(L('开出 ' + n + ' 块地，多了一颗心！', n + ' plots cleared. You gained a heart!'), 5); }
    if (k === 'sand') { Z.G.gain(20); BI.TU.toast(L('开出 ' + n + ' 块地，挖到 20 星砂！', n + ' plots cleared. You dug up 20 star sand!'), 5); } BI.TU.sync();
  }, X = () => Z._;
  // 清掉一格：小东西当场给，底下偶尔埋着好东西
  F.clear = function (q) {
    const s = S(), d = X().drop, u = H(q.i, 7, 311); F.map.delete(q.i); s.clr.push(q.id); if (q.k === 'weed') { if (u < 0.1) d('fruit', q.x, q.y, 1); else if (u > 0.965) { d('crystal', q.x, q.y, 2); Z.say(q.x, q.y - 1, L('挖到了！', 'Found some!'), '#8ff0ff'); } } if (q.k === 'thorn') d('fruit', q.x, q.y, u < 0.6 ? 1 : 2); if (q.k === 'stump') { if (u < 0.35) { d('crystal', q.x, q.y, 3); Z.say(q.x, q.y - 1, L('底下埋着晶石！', 'Crystals underneath!'), '#8ff0ff', 1); } else d('stone', q.x, q.y, 1); } if (q.k === 'rock') { d('stone', q.x, q.y, 2); if (u < 0.3) d('crystal', q.x, q.y, 1); }
    const g = GOAL.find((c) => c[0] === s.clr.length); if (g) gift(q, g[1]); else if (s.clr.length === 1) BI.TU.toast(L('开出第一块地！用锄头划一遍翻土，再划一遍播种', 'First plot cleared! Drag the hoe to till, then again to sow'), 6);
  };
  F.load = (l) => { const W = Z.wild; S().clr = []; for (const id of l || []) { const q = W.T[id]; if (q && q.f && q.st === 'up') { q.st = 'gone'; q.t = 9; F.map.delete(q.i); S().clr.push(id); } } W.ver++; };
  // 锄头：荒地清干净了才能翻；翻过的再划一遍就播种
  F.can = function (i) { const b = M.B[i], q = F.at(i); if (b && b.v === 'plot' && !b.s) return (S().und && b.mk === S().und.length && b.mt > S().t - 1.2) ? '' : Z.lack('plot') || 1; if (q) return F.why(q); return 0; };
  F.hoe = function (x, y) {
    const s = S(), i = M.idx(x, y), b = M.B[i]; if (b) { b.s = 1; b.g = 0; b.c = Z.C.seed(); b.au = Math.random() < 0.05 ? 1 : 0; b.born = s.t; s.res.fruit--; s.sown = (s.sown || 0) + 1; snd('plant'); Z.puff(x + 0.5, y + 0.3, '#8fcc74', 4); return b; }
    snd('dig'); Z.puff(x + 0.5, y + 0.4, '#a8764a', 6, 1.1); if (!s.till) { s.till = 1; BI.TU.toast(L('翻好了。再划一遍就播种，每格一颗果子', 'Tilled. Drag over it again to sow, one fruit per tile'), 5); } return null;
  };
})();
