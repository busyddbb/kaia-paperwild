/* 界潮 — 给武器附上元素
   每升三级，三张卡换成金色的附魔：火、冰、电、风、花、星，一局最多带三种，每种三级。
   元素碰到一起会起反应：烧着的怪下水冒蒸汽，冻住的怪被电打碎，水里放电变成雷暴。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, K = Z.K, E = (Z.E = {}), S = () => Z.S, X = () => Z._, snd = (n, o) => BI.A && BI.A.play(n, o), C = Math.cos, N = Math.sin;
  const live = (f) => X().live(f), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), pw = () => (1 + (Z.TR ? Z.TR.v('hat') : 0)) * (S().hero.pwr || 1) * (1 + 0.05 * Math.max(0, S().n - 3)), fxp = (o) => S().fx.push(Object.assign({ t: 0 }, o));
  E.L = [
    { id: 'fire', c: '#ff8a3c', max: 3, e: 1, n: ['火', 'Fire'], d: ['打中的怪会烧起来，倒下时炸开', 'Hits set foes on fire. Burning foes burst when they fall'] },
    { id: 'ice', c: '#7fd8ff', max: 3, e: 1, n: ['冰', 'Ice'], d: ['打中就变慢，多打几下冻成冰块', 'Hits slow foes. Keep hitting to freeze them solid'] },
    { id: 'volt', c: '#ffe04a', max: 3, e: 1, n: ['电', 'Volt'], d: ['常常窜出电来，连着打好几只', 'Hits often spark and jump to several foes'] },
    { id: 'wind', c: '#8ff0c0', max: 3, e: 1, n: ['风', 'Wind'], d: ['推得更远，每五下甩出一道风刃', 'Knock foes farther. Every 5th hit throws a wind blade'] },
    { id: 'flower', c: '#ff9ac8', max: 3, e: 1, n: ['花', 'Bloom'], d: ['打着打着开花：补心，心满了补月亮', 'Hits grow a bloom that mends hearts, then the moon'] },
    { id: 'star', c: '#c9a8ff', max: 3, e: 1, n: ['星', 'Star'], d: ['每打十下，掉一颗星星砸下来', 'Every 10 hits, a star falls on your target'] },
  ]; E.L.forEach((p) => (K.by[p.id] = p));
  const lv = (E.lv = (id) => K.p(id)); E.on = () => E.L.filter((p) => lv(p.id));
  E.turn = () => { const s = S(); return Z.A.is('ench') || (s.lv - s.lvq + 1) % 3 === 0; }; // 第 3、6、9… 级轮到附魔
  E.offer = () => { const o = E.on(), l = (o.length >= 3 ? o : E.L).filter((p) => lv(p.id) < p.max), r = []; while (r.length < 3 && l.length) r.push(l.splice((Math.random() * l.length) | 0, 1)[0]); return r; };
  // 反应：第一次见到就说一声
  const react = (k, f, n, c) => { const s = S(), q = s.rea || (s.rea = {}); Z.say(f.x, f.y - 1.7, n, c, 1); s.stat.rea = (s.stat.rea || 0) + 1; if (!q[k]) { q[k] = 1; BI.TU.toast({ steam: L('<b>蒸汽</b>：烧着的怪碰到水，烫伤一片', '<b>Steam</b>: a burning foe in water scalds everything near it'), shat: L('<b>碎冰</b>：冻住的怪被电打中，炸成冰渣', '<b>Shatter</b>: lightning blows a frozen foe to bits'), storm: L('<b>雷暴</b>：在水里放电，整片水都带电', '<b>Thunderstorm</b>: sparks over water electrify all of it') }[k], 5, 1); } };
  const area = (x, y, r, d, o) => { let n = 0; for (const e of S().foes.slice()) if (live(e) && !(e.still && e.k !== 'cell') && Math.hypot(e.x - x, e.y - y) < r + e.r * 0.6) { const a = Math.atan2(e.y - y, e.x - x), k = o.k == null ? 5 : o.k; Z.hurt(e, d, Object.assign({ kx: C(a) * k, ky: N(a) * k, form: 1, soft: 1 }, o)); n++; } return n; };
  E.burn = (f, d, t) => { if (!live(f) || f.still) return; f.bnT = Math.max(f.bnT || 0, t); f.bnD = Math.max(f.bnD || 0, d); f.bnK = f.bnK == null ? 0.5 : f.bnK; };
  const burst = (f) => { f.bnT = 0; const l = lv('fire'); if (!l) return; const x = f.x, y = f.y; S().late.push({ t: 0.12, fn: () => { fxp({ k: 'efb', x, y, r: 1.5 + 0.25 * l, d: 0.45 }); snd('boom', { em: 'subtle' }); area(x, y, 1.5 + 0.25 * l, (6 + 4 * l) * pw(), { c: '#ffb060', up: 3 }); } }); };
  let busy = 0;
  E.hit = function (f, d, o) {
    if (busy || o.pet || o.tw || !live(f)) return d; busy = 1; try {
      const s = S(), h = s.hero, w = o.soft ? 0.4 : 1, p = pw(), on = E.on(); let l; if (on.length && (s.espT || 0) < s.t) { const q = on[(s.espN = (s.espN || 0) + 1) % on.length]; s.espT = s.t + 0.05; fxp({ k: 'esp', id: q.id, c: q.c, x: f.x, y: f.y, sd: Math.random() * 6, d: 0.32 }); }
      if ((l = lv('ice')) && !f.still) { if (f.ice > 0) d *= 1 + 0.1 * l; f.slow = Math.max(f.slow || 0, 1.6 + 0.3 * l); if (!f.boss && !(f.ice > 0)) { f.chl = (f.chlT > s.t ? f.chl || 0 : 0) + w; f.chlT = s.t + 3; if (f.chl >= (f.elite ? 9 : 6) - l) { f.chl = 0; Z.W.freeze(f, (f.elite ? 0.7 : 1.1) + 0.35 * l); fxp({ k: 'eic', x: f.x, y: f.y, d: 0.4 }); snd('freeze', { em: 'subtle' }); } } }
      if ((l = lv('volt')) && Math.random() < (0.16 + 0.07 * l) * w) {
        const wet = M.wetTile(X().tileOf(f)); if (f.ice > 0) { f.ice = 0; react('shat', f, L('碎冰！', 'Shatter!'), '#bff0ff'); fxp({ k: 'ish', x: f.x, y: f.y, d: 0.5 }); snd('freeze'); const q = 14 * (1 + 0.35 * l) * p; d += q; const F = f; s.late.push({ t: 0.03, fn: () => area(F.x, F.y, 2.2, q * 0.7, { c: '#bff0ff', up: 3 }) }); }
        if (wet && s.t > (s.strmT || 0)) { s.strmT = s.t + 1.1; react('storm', f, L('雷暴！', 'Thunderstorm!'), '#ffe95a'); fxp({ k: 'hl', x: f.x, y: f.y, d: 0.45, big: 1, sd: Math.random() * 99 }); snd('thunder', { em: 'subtle' }); const x = f.x, y = f.y; s.late.push({ t: 0.02, fn: () => { const q = Z.water([X().tileOf({ x, y })], 2.4 + 0.5 * l, x, y); if (q.size) Z.shock(q, (5 + 2.5 * l) * p, 0.3); } }); }
        else { let a = f; const seen = new Set([f]), D = (4 + 3 * l) * p; snd('zap', { em: 'subtle' }); for (let i = 0; i < 1 + l; i++) { let b = null, bd = 3.6; for (const e of s.foes) if (!seen.has(e) && live(e) && !e.still) { const q = dist(e, a); if (q < bd) { bd = q; b = e; } } if (!b) break; seen.add(b); X().bolt(a, b); Z.hurt(b, D, { c: '#ffe95a', soft: 1, volt: 1, stun: 0.12 }); a = b; } if (a === f) { d += D * 0.6; fxp({ k: 'ps', x: f.x, y: f.y, a: h.ang, w: 1, d: 0.2 }); } }
      }
      if ((l = lv('fire'))) { E.burn(f, (1.6 + 1.3 * l) * p, 2.4 + 0.4 * l); if (f.hp - d <= 0 && !f.boss) burst(f); }
      if ((l = lv('wind'))) { if (o.kx != null) { o.kx *= 1 + 0.2 * l; o.ky *= 1 + 0.2 * l; } s.ew = (s.ew || 0) + w; if (s.ew >= 5) { s.ew = 0; const a = Math.atan2(f.y - h.y, f.x - h.x); fxp({ k: 'ewd', x: h.x + C(a) * 0.6, y: h.y + N(a) * 0.6, a, r: 1 + 0.18 * l, d: 0.55, hit: new Set([f]), D: (6 + 4 * l) * p }); snd('swing'); } }
      if ((l = lv('flower'))) { s.ef = (s.ef || 0) + w; if (s.ef >= 50 - 9 * l) { s.ef = 0; fxp({ k: 'efl', x: f.x, y: f.y, to: h, d: 0.7 }); s.late.push({ t: 0.6, fn: () => { if (h.down > 0) return; if (h.hp < h.max) { h.hp++; Z.say(h.x, h.y - 1.5, '♥', '#ff7a90', 1); } else if (s.core < s.coreMax) { s.core = Math.min(s.coreMax, s.core + 2 + l); s.mend = 0.8; Z.say(M.CX, M.CY - 1.6, '+' + (2 + l), '#ffe27a', 1); } snd('pick'); BI.TU.sync(); } }); } }
      if ((l = lv('star'))) { s.es = (s.es || 0) + w; if (s.es >= 10) { s.es = 0; const x = f.x, y = f.y; fxp({ k: 'est', x, y, d: 0.75, T: 0.42 }); s.late.push({ t: 0.42, fn: () => { snd('star'); snd('thump', { em: 'subtle' }); s.shake = Math.max(s.shake, 2.5); area(x, y, 1.6 + 0.2 * l, (11 + 7 * l) * p, { c: '#ffe9a0', up: 4.5, stun: 0.3, k: 6, soft: 0 }); Z.wild.hit(x, y, 1.3, 1, null); } }); } }
    } finally { busy = 0; } return d;
  };
  E.step = function (dt) {
    const s = S(); for (const f of s.foes) if (f.bnT > 0) {
      if (!live(f)) { f.bnT = 0; continue; } f.bnT -= dt; f.bnK -= dt; f.stmT = (f.stmT || 0) - dt;
      if (lv('fire') && f.stmT <= 0 && !f.boss && !f.fly && M.wetTile(X().tileOf(f))) { f.stmT = 3.5; const l = lv('fire'), x = f.x, y = f.y; react('steam', f, L('蒸汽！', 'Steam!'), '#ffffff'); fxp({ k: 'esm', x, y, r: 1.9, d: 0.9 }); snd('splash', { em: 'subtle' }); area(x, y, 1.9, (5 + 3 * l) * pw(), { c: '#ffffff', stun: 0.35, k: 3 }); if (!live(f)) continue; }
      if (f.bnK <= 0) { f.bnK = 0.5; const d = f.bnD * 0.5 * (f.boss ? 0.7 : 1); if (f.hp - d <= 0 && !f.boss) burst(f); Z.hurt(f, d, { c: '#ffa050', soft: 1, form: 1 }); }
    }
    for (const q of s.fx) if (q.k === 'ewd') { q.x += C(q.a) * 13 * dt; q.y += N(q.a) * 13 * dt; for (const e of s.foes) if (live(e) && !e.still && !q.hit.has(e) && dist(e, q) < q.r + e.r * 0.5) { q.hit.add(e); Z.hurt(e, q.D, { kx: C(q.a) * 8, ky: N(q.a) * 8, up: 2.5, c: '#a8ffd8', form: 1 }); } if (!q.gr) { q.gr = 1; } Z.wild.hit(q.x, q.y, 0.7, 1, null); }
  };
})();
