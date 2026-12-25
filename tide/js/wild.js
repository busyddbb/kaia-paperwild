/* 界潮 — 周围的一切都能打坏
   树、灌木、箱子、木桶、陶罐、栅栏、路灯、石灯笼、蘑菇……都有自己的血。
   树挨打会晃、会掉叶子，断的时候朝你打的方向倒下去，砸到谁谁倒霉；火药桶会炸；被打飞的敌人撞上去也算。
   打坏的东西下一次退潮长回来（上面盖了东西就不长）。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, MW = M.MW, W = (Z.wild = {}), X = () => Z._, S = () => Z.S, snd = (n, o) => BI.A && BI.A.play(n, o), rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), live = (f) => f.st !== 'ko' && f.st !== 'gone';
  const TREE = { oak: 1, pink: 1, pine: 1, palm: 1 };
  // hp 血；r 多大；b 挡不挡路；m 什么材质（决定声音和碎片）；fall 会不会倒
  const KIND = (W.KIND = {
    oak: { hp: 5, r: 0.42, m: 'wood', len: 3.0 }, pink: { hp: 5, r: 0.42, m: 'wood', len: 3.0 }, pine: { hp: 4, r: 0.36, m: 'wood', len: 3.3 }, palm: { hp: 4, r: 0.3, m: 'wood', len: 2.8 },
    bush: { hp: 1, r: 0.5, m: 'leaf' }, crate: { hp: 2, r: 0.42, m: 'wood' }, barrel: { hp: 2, r: 0.38, m: 'wood' }, tnt: { hp: 1, r: 0.38, m: 'wood' }, jar: { hp: 1, r: 0.32, m: 'clay' }, fence: { hp: 2, r: 0.5, m: 'wood' }, post: { hp: 3, r: 0.22, m: 'metal', len: 1.9 }, sign: { hp: 2, r: 0.3, m: 'wood' },
    lantern: { hp: 3, r: 0.36, m: 'stone' }, cone: { hp: 1, r: 0.28, m: 'metal' }, shroom: { hp: 2, r: 0.42, m: 'leaf' }, pod: { hp: 1, r: 0.36, m: 'goo' }, tank: { hp: 2, r: 0.36, m: 'metal' }, pot: { hp: 1, r: 0.3, m: 'clay' }, rock: { hp: 4, r: 0.55, m: 'stone' }, stool: { hp: 1, r: 0.34, m: 'wood' },
    weed: { hp: 1, r: 0.45, m: 'grass' }, thorn: { hp: 2, r: 0.45, m: 'grass' }, stump: { hp: 3, r: 0.44, m: 'wood' },
  });
  W.TREE = TREE;
  /* —— 摆哪里 —— 种子固定，每一局都一样，玩家会记得火药桶在哪 */
  const lay = () => {
    const o = [], h = (a, b) => M.ih(a, b, 977), props = Z.props, free = (x, y, d = 1.1) => { const i = M.idx(Math.floor(x), Math.floor(y)), k = M.k[i]; return M.inb(Math.floor(x), Math.floor(y)) && !props[i] && k !== 4 && k !== 5 && M.h[i] > 1.2 && !o.some((q) => Math.hypot(q.x - x, q.y - y) < d) && !M.onRamp(x, y, 1) && !Object.values(M.PLACE).some((p) => Math.hypot(p.bell[0] - x, p.bell[1] - y) < 1.6) && !M.door(x, y, 2) && Math.hypot(x - 39.4, y - 29.4) > 1.4 && Math.hypot(x - M.CX, y - M.CY - 3.6) > 1.6; };
    const put = (k, x, y, r) => { if (free(x, y, 0.72)) o.push({ k, x, y, r: r == null ? h(o.length, 3) * 6.283 : r, s: 0.92 + h(o.length, 4) * 0.2 }); };
    // 月亮脚下留空：只有门口两盆花、路边两盏灯；火药桶放在三条路的路口外面
    for (const [k, x, y] of [['pot', 34.4, 28.4], ['pot', 37.7, 28.5], ['post', 34.2, 32.6], ['sign', 37.6, 33.2], ['post', 43.6, 28.8], ['tnt', 34.4, 38.6], ['tnt', 48.6, 30.2], ['tnt', 23.4, 30.4], ['barrel', 44.7, 47.6], ['crate', 45.4, 48.4], ['crate', 44.2, 48.8]]) put(k, x, y);
    o.push(...Z.F.lay((x, y) => free(x, y, 1.05)));
    // 每处遗迹有自己的杂物
    const TH = { old: ['jar', 'jar', 'lantern', 'rock'], city: ['cone', 'cone', 'crate', 'post'], xian: ['lantern', 'jar', 'lantern', 'rock'], tech: ['tank', 'crate', 'tank', 'cone'], alien: ['pod', 'pod', 'rock', 'pod'], magic: ['shroom', 'shroom', 'lantern', 'shroom'] };
    let n = 0; for (const id in M.PLACE) { const p = M.PLACE[id]; let c = 0; for (let g = 0; g < 80 && c < 7; g++) { const a = h(g, n + 11) * 6.283, d = 2.6 + h(g, n + 12) * (p.r || 4), x = p.c[0] + Math.cos(a) * d, y = p.c[1] + Math.sin(a) * d * 0.9; if (free(x, y, 1.3)) { put(TH[id][c % 4], x, y); c++; } } n += 7; }
    // 海滩和草地上零星几样
    for (let g = 0, c = 0; g < 400 && c < 18; g++) { const x = 8 + h(g, 21) * 56, y = 16 + h(g, 22) * 36, i = M.idx(x | 0, y | 0); if (M.k[i] > 2 || M.h[i] < 1.5 || Math.hypot(x - M.CX, y - M.CY) < 13.5 || !free(x, y, 3.2)) continue; put(M.k[i] === 2 ? ['bush', 'bush', 'rock', 'stool', 'barrel'][c % 5] : ['crate', 'rock', 'barrel', 'jar', 'tnt'][c % 5], x, y); c++; }
    return o;
  };
  let base = null; const bases = {}, grid = new Map(), key = (x, y) => ((y / 3) | 0) * 64 + ((x / 3) | 0);
  W.reset = () => {
    const mk = M.key || 'home'; for (const k in bases) if (k !== 'home' && k !== mk) delete bases[k]; base = bases[mk]; if (!base && M.Q) { const q = M.Q; base = bases[mk] = [...q.trees.map((t) => ({ k: t.k, x: t.x, y: t.z, r: t.r, s: t.s, b: t.b, tr: t })), ...q.stuff.map((t) => ({ k: t.k, x: t.x, y: t.y, r: t.r, s: t.s }))]; base.more = []; for (const t of base) if (t.k === 'bush' && !t.tr) base.more.push((t.tr = { k: 'bush', x: t.x, z: t.y, s: t.s, r: t.r })); }
    if (!base) { base = bases[mk] = [...M.TREES.map((t) => ({ k: t.k, x: t.x, y: t.z, r: t.r, s: t.s, b: t.b, tr: t })), ...lay()]; base.more = []; for (const q of base) if (q.k === 'bush' && !q.tr) base.more.push((q.tr = { k: 'bush', x: q.x, z: q.y, s: q.s, r: q.r })); }
    W.more = base.more; W.T = base.map((q, i) => ({ id: i, k: q.k, x: q.x, y: q.y, r: q.r, s: q.s, b: q.b, tr: q.tr, f: q.f, i: q.i, hp: KIND[q.k].hp, st: 'up', t: 0, hit: 0, a: 0, sw: 0, gr: 1 })); W.mv = new Set(); grid.clear(); for (const q of W.T) { const k = key(q.x, q.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(q); } W.ver = (W.ver || 0) + 1; Z.F.reset(); S().clr = [];
  };
  const near = (x, y, r, fn) => { const R = r + 0.7; for (let j = ((y - R) / 3) | 0; j <= ((y + R) / 3) | 0; j++) for (let i = ((x - R) / 3) | 0; i <= ((x + R) / 3) | 0; i++) { const l = grid.get(j * 64 + i); if (l) for (const q of l) if (q.st === 'up' && Math.hypot(q.x - x, q.y - y) < r + KIND[q.k].r) fn(q); } };
  W.near = (x, y, r) => { let b = null, bd = 9; near(x, y, r, (q) => { const d = Math.hypot(q.x - x, q.y - y) - KIND[q.k].r; if (d < bd) { bd = d; b = q; } }); return b; };

  /* —— 碎片 —— */
  const CHIP = { grass: ['grass', 9], wood: ['wood', 9], leaf: ['leaf', 10], clay: ['clay', 9], stone: ['chip', 8], metal: ['chip', 7], goo: ['goo', 9] };
  const chips = (W.chips = (m, x, y, a, n, sp = 1) => { const s = S(); if (s.fx.length > 420) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const b = a == null ? rnd(0, 6.283) : a + rnd(-0.9, 0.9), v = rnd(1.4, 5) * sp; s.fx.push({ k: 'd', m, x, y, z: rnd(0.2, 0.9), vx: Math.cos(b) * v, vy: Math.sin(b) * v, vz: rnd(2.2, 6) * (0.7 + sp * 0.3), r: rnd(0, 6), w: rnd(-14, 14), s: rnd(0.6, 1.25), t: 0, d: rnd(0.6, 1.05) }); } });
  const LF = (q) => (q.k === 'pink' ? 'petal' : 'leaf');
  // 挨一下：p 多重（刀 1，重击 2，锤子和炮 3），a 往哪个方向
  W.dmg = function (q, p, a, by) {
    if (q.st !== 'up' || q.gr < 1) return false; const K = KIND[q.k], s = S(); if (q.hit > 0.2) return false; q.hp -= p; q.hit = 0.26; q.sw = Math.min(1.6, q.sw + 0.5 + p * 0.25); q.a = a; W.mv.add(q); const t = !!TREE[q.k];
    if (t || q.k === 'bush') chips(LF(q), q.x, q.y, null, t ? 5 : 3, 0.8);
    if (q.hp > 0) { chips(CHIP[K.m][0], q.x - Math.cos(a) * K.r, q.y - Math.sin(a) * K.r, a + Math.PI, 4, 0.8); snd('chop', { raw: K.m, em: p > 1 ? 'strong' : 'normal' }); if (K.m === 'stone' || K.m === 'metal') snd('rock'); return true; }
    brk(q, a, by); return true;
  };
  function brk(q, a, by) {
    const K = KIND[q.k], s = S(), c = CHIP[K.m]; q.n = s.n; s.stat.brk = (s.stat.brk || 0) + 1; if (q.b) { Z.props[M.idx(Math.floor(q.x), Math.floor(q.y))] = 0; s.rf = Math.max(s.rf || 0, 0.12); }
    if (K.len) { q.st = 'fall'; q.t = 0; q.a = a; W.mv.add(q); snd('crack'); chips(c[0], q.x, q.y, a, 8, 1); return; }
    q.st = 'gone'; q.t = 0; W.mv.add(q); chips(c[0], q.x, q.y, a, c[1], 1.25); Z.puff(q.x, q.y, { grass: '#a8d06a', wood: '#d8b48a', leaf: '#8fcc74', clay: '#e0a078', stone: '#d0c8d8', metal: '#d8e0f0', goo: '#b8ff9a' }[K.m], 8, 1.2); snd({ clay: 'smash', stone: 'crunch', metal: 'rock', leaf: 'shake', grass: 'grass', goo: 'bubble' }[K.m] || 'crack'); if (K.m !== 'grass') s.shake = Math.max(s.shake, 2);
    if (q.k === 'tnt') { s.late.push({ t: 0.05, fn: () => W.boom(q.x, q.y, 2.7, 46) }); return; } if (q.k === 'tank') { Z.shock(Z.water([X().tileOf(q)], 4, q.x, q.y), 14, 0.7); X().ring(q.x, q.y, 2.2, '#8ff6ff', 0.35); for (const f of s.foes) if (live(f) && Math.hypot(f.x - q.x, f.y - q.y) < 2.2) Z.hurt(f, 14, { stun: 0.6, c: '#8ff6ff' }); snd('zap'); }
    if (q.k === 'shroom') { X().ring(q.x, q.y, 2.4, '#e8b8ff', 0.4); snd('boing'); for (const f of s.foes) if (live(f) && Math.hypot(f.x - q.x, f.y - q.y) < 2.4) { const b = Math.atan2(f.y - q.y, f.x - q.x); Z.hurt(f, 8, { kx: Math.cos(b) * 8, ky: Math.sin(b) * 8, up: 7, stun: 0.4 }); } }
    if (q.k === 'pod') { for (const f of s.foes) if (live(f) && Math.hypot(f.x - q.x, f.y - q.y) < 2) { f.slow = 2.5; Z.hurt(f, 8, { c: '#c8ff9a' }); } }
    loot(q);
  }
  const loot = (q) => { if (q.f) return Z.F.clear(q); const r = Math.random(), k = q.k, d = X().drop; if (TREE[k]) { if (r < 0.34) d('fruit', q.x + Math.cos(q.a) * 1.2, q.y + Math.sin(q.a) * 1.2, 1); } else if (k === 'crate' || k === 'barrel') { if (r < 0.6) d('stone', q.x, q.y, 1); else if (r < 0.75) d('fruit', q.x, q.y, 1); } else if (k === 'jar' || k === 'lantern' || k === 'pod') { if (r < 0.45) d('crystal', q.x, q.y, 1); } else if (k === 'rock') { if (r < 0.7) d('stone', q.x, q.y, 1); } else if (k === 'bush' || k === 'pot') { if (r < 0.15) d('fruit', q.x, q.y, 1); } };
  // 炸一片：敌人、别的东西一起遭殃
  W.boom = function (x, y, r, d) { const s = S(), h = s.hero; s.fx.push({ k: 'bm', x, y, r: r + 0.3, wet: M.depthAt(x, y) > 0.12, v: 1, t: 0, d: 0.6 }); s.fx.push({ k: 'dc', x, y, r: r * 0.7, c: 1, t: 0, d: 6 }); s.shake = Math.max(s.shake, 9); s.zp = 0.05; s.stop = Math.max(s.stop, 0.06); snd('boom'); snd('thump'); X().buzz(20); for (const f of s.foes) if (live(f)) { const q = Math.hypot(f.x - x, f.y - y) - f.r * 0.6; if (q < r) { const a = Math.atan2(f.y - y, f.x - x); Z.hurt(f, d, { kx: Math.cos(a) * 11, ky: Math.sin(a) * 11, up: 7, crit: 1, stun: 0.6 }); } } W.hit(x, y, r, 3, null); if (Math.hypot(h.x - x, h.y - y) < r && h.inv <= 0) { const a = Math.atan2(h.y - y, h.x - x); h.vx += Math.cos(a) * 12; h.vy += Math.sin(a) * 12; } };
  // 一片范围：a 有值就只打前面那一扇
  W.hit = function (x, y, r, p, a, half) { let n = 0; const l = []; near(x, y, r, (q) => l.push(q)); for (const q of l) { const b = Math.atan2(q.y - y, q.x - x); if (a != null && half) { const da = Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))); if (da > half && Math.hypot(q.x - x, q.y - y) > KIND[q.k].r + 0.5) continue; } if (W.dmg(q, p, a == null ? b : a)) n++; } W.cut(x, y, r, a, half); return n; };
  W.cuts = []; W.cut = (x, y, r, a, half) => { if (W.cuts.length < 40) W.cuts.push([x, y, r, a, half]); };
  // 倒下来砸在地上
  const land = (q) => {
    const s = S(), K = KIND[q.k], L0 = K.len * q.s, c = Math.cos(q.a), k = Math.sin(q.a), t = !!TREE[q.k]; q.st = 'gone'; q.t = 0; let n = 0;
    for (const f of s.foes) if (live(f)) { const dx = f.x - q.x, dy = f.y - q.y, al = dx * c + dy * k, ac = -dx * k + dy * c; if (al < -0.3 || al > L0 + f.r || Math.abs(ac) > (t ? 1.15 : 0.6) + f.r) continue; const sd = Math.sign(ac) || 1; Z.hurt(f, t ? 34 : 14, { kx: -k * sd * 5 + c * 2, ky: c * sd * 5 + k * 2, up: 4, crit: 1, stun: 0.9 }); n++; }
    for (let i = 1; i < 5; i++) { const x = q.x + c * L0 * i / 4.4, y = q.y + k * L0 * i / 4.4; if (t) chips(LF(q), x, y, null, 5, 0.9); if (i % 2) chips(t ? 'wood' : 'chip', x, y, null, 2, 0.8); Z.puff(x, y, M.depthAt(x, y) > 0.1 ? '#d8f6ff' : '#e8dcc0', 4, 1.3); } if (t) near(q.x + c * L0 * 0.7, q.y + k * L0 * 0.7, 0.9, (e) => e !== q && s.late.push({ t: 0.03, fn: () => W.dmg(e, 2, q.a) }));
    s.shake = Math.max(s.shake, t ? 6 : 3); s.zp = Math.max(s.zp || 0, 0.02); snd('fell'); if (n) { s.stop = Math.max(s.stop, 0.08); snd('crunch'); if (n > 1 || t) Z.say(q.x + c * 1.5, q.y + k * 1.5 - 1, L(t ? '树砸中 ' + n + ' 只！' : '砸中了！', t ? 'Timber! ×' + n : 'Bonk!'), '#ffe27a', 1); s.stat.tim = (s.stat.tim || 0) + n; } loot(q);
  };
  /* —— 每一步 —— 只算在动的 */
  W.step = function (dt) {
    const s = S(), h = s.hero; for (const q of W.mv) { q.hit = Math.max(0, q.hit - dt); q.sw *= Math.pow(0.02, dt); q.t += dt; if (q.st === 'fall' && q.t > 0.62) land(q); if (q.gr < 1 && q.st === 'up') q.gr = Math.min(1, q.gr + dt / 0.9); if (q.sw < 0.02 && q.hit <= 0 && q.st !== 'fall' && q.gr >= 1 && q.t > 0.9) { q.sw = 0; W.mv.delete(q); (W.done = W.done || []).push(q); } }
    // 主角绕着走，冲刺直接撞碎；敌人一路踩过去
    if (h.down <= 0) near(h.x, h.y, 0.24, (q) => { const K = KIND[q.k]; if (q.gr < 1) return; if (h.dash > 0 && !TREE[q.k] && q.k !== 'tnt' && q.k !== 'rock' && q.k !== 'post') { W.dmg(q, 3, h.da); return; } if (q.k === 'bush' || KIND[q.k].m === 'grass') { q.sw = Math.max(q.sw, 0.35); W.mv.add(q); return; } if (q.b) return; const a = Math.atan2(h.y - q.y, h.x - q.x), d = Math.hypot(h.x - q.x, h.y - q.y), o = K.r + 0.24 - d; if (o > 0) { h.x += Math.cos(a) * o; h.y += Math.sin(a) * o; } });
    for (const f of s.foes) if (live(f) && !(f.z > 0.1)) { const big = f.boss || f.elite; near(f.x, f.y, f.r * (big ? 0.9 : 0.5), (q) => { if (q.gr < 1 || q.f) return; if (big) W.dmg(q, f.boss ? 9 : 2, Math.atan2(q.y - f.y, q.x - f.x)); else if (!TREE[q.k] && q.k !== 'tnt' && q.k !== 'rock') W.dmg(q, 1, Math.atan2(f.vy, f.vx)); else if (!q.b) { const a = Math.atan2(f.y - q.y, f.x - q.x); f.x += Math.cos(a) * dt * 2; f.y += Math.sin(a) * dt * 2; } }); }
  };
  // 退潮：上一潮打坏的都长回来
  // 这一格上要盖东西：还立着的先挪走。live = 正在玩（箱子照样掉东西，火药桶悄悄收走，树不归这里管）
  // 出门去别的世界：岛上的草木原样收好，回来再摆出来
  W.stash = () => ({ T: W.T, mv: W.mv, more: W.more, base, g: new Map(grid), F: Z.F.map, all: Z.F.all }); W.restore = (o) => { W.T = o.T; W.mv = o.mv; W.more = o.more; base = o.base; grid.clear(); for (const [k, v] of o.g) grid.set(k, v); Z.F.map = o.F; Z.F.all = o.all; W.ver++; };
  W.off = function (i, live) { for (const q of W.T) { if (q.st !== 'up' || q.f || M.idx(Math.floor(q.x), Math.floor(q.y)) !== i) continue; if (live && q.b) continue; if (live && q.k !== 'tnt') { q.gr = 1; q.hit = 0; W.dmg(q, 9, 0); continue; } q.st = 'gone'; q.t = 9; q.n = S().n; if (q.b) Z.props[i] = 0; W.ver++; } };
  W.regrow = function () { const s = S(); for (const q of W.T) { if (q.f || q.st === 'up' || (q.n >= s.n && s.phase === 'low')) continue; const i = M.idx(Math.floor(q.x), Math.floor(q.y)); if (M.B[i] || Math.hypot(q.x - s.hero.x, q.y - s.hero.y) < 1.3) continue; q.st = 'up'; q.hp = KIND[q.k].hp; q.gr = -M.ih(q.id, 5, 9) * 1.4; q.t = 0; q.hit = 0; q.sw = 0; if (q.b) Z.props[i] = 1; W.mv.add(q); } };
})();
