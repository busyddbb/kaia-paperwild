/* 界潮 — 照看月亮、修东西、升级
   月亮的血量就是月相。挨打会掉下碎片（晶石），捡起来站到旁边就能补回去。
   站在哪儿，按钮就变成哪儿能做的事：补月亮、修建筑、升级塔。永远只有一个按钮（电脑是 E）。
   角色在一局里打怪攒经验，升一级从三样里挑一样。 */
(function () {
  const BI = window.BI, M = BI.TM, Z = BI.Z, L = Z.L, K = (Z.K = {}), S = () => Z.S, X = () => Z._, U = () => BI.TU, snd = (n, o) => BI.A && BI.A.play(n, o), rnd = (a, b) => a + Math.random() * (b - a), live = (f) => f.st !== 'ko' && f.st !== 'gone';

  /* —— 角色局内升级 —— */
  const PERKS = (K.PERKS = [
    { id: 'atk', max: 5, n: ['大力气', 'Strong arm'], d: ['所有攻击多疼 15%', 'Everything you do hits 15% harder'] },
    { id: 'crit', max: 4, n: ['看准了打', 'Sharp eye'], d: ['每一下有 12% 的机会打出双倍', '12% chance for a double-damage hit'] },
    { id: 'spd', max: 3, n: ['快脚', 'Quick feet'], d: ['走得快 8%，冲刺更勤', 'Move 8% faster and dash more often'] },
    { id: 'heart', max: 3, n: ['大心脏', 'Big heart'], d: ['多 1 颗心，马上补满', '+1 heart and a full heal'] },
    { id: 'ult', max: 3, n: ['热血', 'Hot blood'], d: ['大招攒得快 30%', 'Your power charges 30% faster'] },
    { id: 'tower', max: 4, n: ['好手艺', 'Good hands'], d: ['所有的塔多疼 25%', 'All your towers hit 25% harder'] },
    { id: 'moon', max: 3, n: ['圆月亮', 'Rounder moon'], d: ['月亮上限加 25，马上补 25', 'Moon max +25, and mends 25 now'] },
    { id: 'beam', max: 3, n: ['亮月光', 'Brighter beams'], d: ['月光更宽，扫到敌人更疼', 'Wider moonbeams that burn harder'] },
    { id: 'pull', max: 2, n: ['大口袋', 'Deep pockets'], d: ['老远就能捡东西，敌人多掉材料', 'Pick things up from far away. Foes drop more'] },
    { id: 'farm', max: 2, n: ['好收成', 'Good harvest'], d: ['庄稼长得快一半，打得更疼，多留 1 颗果子', 'Crops grow 50% faster, hit harder and leave +1 fruit'] },
  ]);
  const by = {}; PERKS.forEach((p) => (by[p.id] = p)); K.by = by;
  K.p = (id) => { const s = S(); return (s && s.perk && s.perk[id]) || 0; };
  K.need = (lv) => 5 + lv * 6;
  K.xp = (n) => { const s = S(); if (s.title || s.over === 'lose') return; s.xp += n * (Z.A.is('rush') ? 2 : 1); while (s.xp >= K.need(s.lv)) { s.xp -= K.need(s.lv); s.lv++; s.lvq++; up(); } };
  const up = () => { const s = S(), h = s.hero; h.cheer = 0.8; h.inv = Math.max(h.inv, 0.9); s.slow = Math.max(s.slow || 0, 0.4); s.lvT = Math.max(s.lvT || 0, 0.5); snd('lvup'); X().ring(h.x, h.y, 3, '#ffe27a', 0.55); X().ring(h.x, h.y, 1.6, '#ffffff', 0.4); Z.puff(h.x, h.y - 0.4, '#ffe27a', 16, 1.8); Z.say(h.x, h.y - 2, L('升级！', 'Level up!'), '#ffe27a', 1); s.late.push({ t: 0, fn: () => { for (const f of s.foes) if (live(f) && !f.boss) { const d = Math.hypot(f.x - h.x, f.y - h.y); if (d < 3.2) { const a = Math.atan2(f.y - h.y, f.x - h.x); Z.hurt(f, 6, { kx: Math.cos(a) * 9, ky: Math.sin(a) * 9, up: 4, stun: 0.4, soft: 1 }); } } } }); };
  // 三样里挑一样：不重复，挑满的不再出现
  K.offer = () => { const s = S(); if (s.lvo) return s.lvo.map((id) => by[id]); if (Z.E && Z.E.turn()) { const e = Z.E.offer(); if (e.length) { s.lvo = e.map((p) => p.id); return e; } } const l = PERKS.filter((p) => K.p(p.id) < p.max && !(s.ch && /^(tower|moon|beam|farm)$/.test(p.id)) && !(p.id === 'farm' && !s.sown && Math.random() < 0.7) && !(p.id === 'tower' && !s.built && Math.random() < 0.7)), o = []; while (o.length < 3 && l.length) { const w = l.map((p) => (p.id === 'moon' && s.core < s.coreMax * 0.5 ? 2.5 : p.id === 'heart' && s.hero.hp <= 2 ? 2.5 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < l.length - 1) i++; o.push(l.splice(i, 1)[0]); } s.lvo = o.map((p) => p.id); return o; };
  K.take = (id) => { const s = S(), h = s.hero; if (s.pick !== 'lv') return false; if (by[id]) { s.perk[id] = K.p(id) + 1; if (id === 'heart') { h.max++; h.hp = h.max; } if (id === 'moon') { s.coreMax += 25; s.core = Math.min(s.coreMax, s.core + 25); s.mend = 0.9; } K.apply(); Z.say(h.x, h.y - 1.8, L(...by[id].n), '#ffe27a', 1); } s.lvo = null; s.lvq = Math.max(0, s.lvq - 1); s.lvT = 0.12; s.pick = 0; U().sync(); return true; };
  // 伤害系数跟着角色走：换人、读档、升级以后都重新算一次
  K.apply = () => { const s = S(); if (s && s.hero && Z.G) s.hero.pwr = (1 + 0.06 * (Math.max(1, Z.G.lv(s.hero.who)) - 1)) * (1 + 0.15 * K.p('atk')) * (Z.A ? Z.A.pw() : 1); };
  K.crit = () => { const c = 0.12 * K.p('crit') + Z.TR.v('coin'); if (!c || Math.random() > c) return 1; const h = S().hero; Z.say(h.x, h.y - 1.8, L('双倍！', 'Double!'), '#ffb04a', 1); return 2; };

  /* —— 一个按钮：现在站的地方能做什么 —— */
  K.UP = { pylon: [0, { stone: 2, crystal: 4 }, { stone: 4, crystal: 8 }], statue: [0, { stone: 5, crystal: 2 }, { stone: 9, crystal: 5 }] };
  K.HP = [1, 1.6, 2.4]; const lack = (K.lack = (c) => { const r = S().res; for (const k in c) if (r[k] < c[k]) return { stone: L('石料不够', 'Not enough stone'), crystal: L('晶石不够', 'Not enough crystal'), fruit: L('果子不够', 'Not enough fruit') }[k]; return ''; });
  const pay = (c) => { const r = S().res; for (const k in c) r[k] -= c[k]; };
  // 盖它一共花了多少（拆掉全退，连升级的钱一起）
  K.inv = (b) => { if (b.v === 'plot' && !b.s) return {}; const c = Object.assign({}, Z.TOOL[b.v].c), u = K.UP[b.v]; if (u) for (let i = 1; i < (b.lv || 1); i++) for (const k in u[i]) c[k] = (c[k] || 0) + u[i][k]; return c; };
  K.range = (v, i, lv) => (v === 'pylon' ? Z.RANGE.pylon + (S().relics.arc ? 3 : 0) + (lv - 1) * 0.8 : (M.k[i] === 3 ? Z.RANGE.hill : Z.RANGE.statue) + (lv - 1));
  K.can = (i) => { const b = M.B[i], u = b && K.UP[b.v], lv = b && b.lv || 1; return u && u[lv] ? { c: u[lv], lv: lv + 1 } : null; };
  K.near = () => {
    const s = S(), h = s && s.hero; if (!s || s.title || s.over || s.tool || h.down > 0 || s.pick) return null;
    if (Math.hypot(h.x - M.CX, h.y - M.CY) < 3.5 && s.core < s.coreMax - 0.5) return { k: 'moon', x: M.CX, y: M.CY, c: { crystal: 1 }, n: L('补月亮', 'Mend the moon') };
    let b = null, bd = 1.75; for (let y = Math.floor(h.y) - 2; y <= h.y + 2; y++) for (let x = Math.floor(h.x) - 2; x <= h.x + 2; x++) { const i = M.inb(x, y) ? M.idx(x, y) : -1, q = i >= 0 && M.B[i]; if (!q || q.v === 'plot' || q.v === 'ditch') continue; const d = Math.hypot(x + 0.5 - h.x, y + 0.5 - h.y), hurt = q.hp < q.max - 0.5; if (d > 1.75 || (!hurt && !K.can(i))) continue; const w = d - (hurt ? 0.8 : 0); if (w < bd) { bd = w; b = { i, x: x + 0.5, y: y + 0.5, b: q, hurt }; } }
    if (!b) return null; if (b.hurt) return Object.assign(b, { k: 'fix', c: { stone: 1 }, n: L('修理', 'Repair') }); const u = K.can(b.i); return Object.assign(b, { k: 'up', c: u.c, n: L('升到 ' + u.lv + ' 级', 'Upgrade to ' + u.lv) });
  };
  K.fix = (i) => { const b = M.B[i], x = i % M.MW + 0.5, y = ((i / M.MW) | 0) + 0.5; b.hp = Math.min(b.max, b.hp + (b.v === 'dyke' ? b.max : b.max * 0.5)); snd('place'); Z.puff(x, y - 0.3, '#ffe9b0', 8, 1.2); X().ring(x, y, 0.9, '#ffe9b0', 0.35); };
  K.up = (i) => { const u = K.can(i), b = M.B[i]; if (!u) return ''; const lk = lack(u.c); if (lk) return lk; pay(u.c); b.lv = u.lv; const k = b.hp / b.max; b.max = Z.TOOL[b.v].hp * K.HP[u.lv - 1]; b.hp = Math.max(b.max * k, b.max * 0.7); b.born = S().t; b.upT = 0.8; const x = i % M.MW + 0.5, y = ((i / M.MW) | 0) + 0.5; snd('lvup'); X().ring(x, y, 1.8, '#ffe27a', 0.5); Z.puff(x, y - 0.6, '#ffe27a', 16, 1.6); Z.say(x, y - 2, L(u.lv + ' 级！', 'Level ' + u.lv + '!'), '#ffe27a', 1); S().ups = (S().ups || 0) + 1; U().sync(); return 1; };
  // 按住可以一直补、一直修；升级要松开再按一次，免得一下花光
  K.act = (held) => {
    const s = S(), h = s.hero, q = K.near(); if (!q) return false; if (s.t < (s.actT || 0) || (held && (q.k === 'up' || s.actW))) return true; s.actW = 0;
    const lk = lack(q.c); if (lk) { if (!held || s.actT > s.t - 0.6) { U().toast(q.k === 'moon' ? L('晶石不够。月亮挨打会掉碎片，海滩上也有', 'Not enough crystal. The moon drops shards when hit, and the beach has more') : lk); snd('err'); s.actW = 1; } return true; }
    h.ang = Math.atan2(q.y - h.y, q.x - h.x); X().face(h); h.cheer = 0.34; s.actT = s.t + 0.3;
    if (q.k === 'up') { K.up(q.i); s.actW = 1; return true; } pay(q.c);
    if (q.k === 'moon') { const a = Math.min(12, s.coreMax - s.core); s.core += a; s.mend = 0.9; s.mendN = (s.mendN || 0) + 1; snd('star'); s.fx.push({ k: 'md', x: h.x, y: h.y, t: 0, d: 0.55 }); Z.say(M.CX, M.CY - 1.2, '+' + Math.ceil(a), '#ffe9a0', 1); if (s.core >= s.coreMax - 0.5) { snd('fanfare'); X().ring(M.CX, M.CY, 3.4, '#ffe9a0', 0.6); U().toast(L('月亮又圆了！', 'The moon is full again!'), 3); talk('圆啦！谢谢你', 'All round again! Thank you', '#8a5a10', 2.4); } else if (s.mendN % 3 === 1) { const q = any([['舒服～', 'That feels nice'], ['再来一点', 'A little more'], ['谢谢你', 'Thank you']]); talk(q[0], q[1], '#8a5a10'); } }
    else K.fix(q.i); U().sync(); return true;
  };

  const talk = (K.talk = (zh, en, c, d = 1.8) => { const s = S(); if (s.mb && s.mb.t > 0.4 && !c) return; s.mb = { s: L(zh, en), t: d, d, c }; }), any = (a) => a[(Math.random() * a.length) | 0];
  /* —— 月亮挨打 —— 每掉 10 点，掉下一片碎片（晶石）；缺到一定程度就喊人 */
  K.hit = (d, f) => {
    const s = S(), a = s.core + d, m = s.coreMax, cross = (k) => a > m * k && s.core <= m * k; if (s.t - (s.ouT || -9) > 2.4) { s.ouT = s.t; const q = s.core < m * 0.4 ? any([['救救我！', 'Help me!'], ['要灭了…', 'I am fading…'], ['你在哪儿呀', 'Where are you?']]) : any([['好疼！', 'Ouch!'], ['别敲我！', 'Stop that!'], ['呜哇！', 'Waah!']]); talk(q[0], q[1], '#c8264a'); } s.hitT = s.t; s.chip = (s.chip || 0) + d; const n = Math.floor(s.chip / 10); s.chip -= n * 10; const b = f ? Math.atan2(f.y - M.CY, f.x - M.CX) : 1.57;
    if (n) Z.drop('crystal', M.CX + Math.cos(b) * 2.3, M.CY + Math.sin(b) * 2.3, n); Z.wild.chips('glass', M.CX + Math.cos(b) * 1.7, M.CY + Math.sin(b) * 1.7, b, 4 + n * 3, 1);
    if (s.core <= 0) return; if (cross(0.7) && !s.toldM) { s.toldM = 1; U().toast(L('月亮被打缺了！捡起碎片，站到旁边' + (BI.TU.touch ? '点「补月亮」' : '按 E') + '补回去', 'The moon is chipped! Grab the shards and ' + (BI.TU.touch ? 'tap Mend' : 'press E') + ' beside it'), 6); } if (cross(0.4)) { snd('attn'); U().banner(L('月亮只剩一半不到了', 'Less than half a moon left'), L('回去守住它，用晶石补', 'Get back to it and mend it with crystal')); } if (cross(0.18)) { snd('attn'); snd('howl'); s.flash = 0.15; U().banner(L('月亮快灭了！', 'The moon is going out!'), L('快回去！', 'Get back now!')); }
  };
  // 开局：月亮真的从天上掉下来
  K.fall = () => { S().fallT = K.FALL; }; K.FALL = 1.35;
  const land = () => { const s = S(), h = s.hero, x = M.CX, y = M.CY; s.shake = 16; s.flash = 0.22; s.stop = 0.08; s.zp = 0.05; snd('boom'); snd('thump'); snd('gong'); X().buzz(40); X().ring(x, y, 7, '#fff2c0', 0.7); X().ring(x, y, 4.5, '#ffd88a', 0.55); X().ring(x, y, 2.6, '#ffffff', 0.4); Z.puff(x, y + 1.2, '#e8d2a8', 40, 3); Z.puff(x, y + 1.6, '#fff2c0', 24, 3.4); Z.wild.chips('clay', x, y + 1.8, null, 18, 1.5); Z.wild.chips('grass', x, y + 2, null, 24, 1.6); s.fx.push({ k: 'dc', x, y, r: 3, c: 1, t: 0, d: 8 }); const a = Math.atan2(h.y - y, h.x - x); h.vx += Math.cos(a) * 9; h.vy += Math.sin(a) * 9; };
  K.step = (dt) => { const s = S(); s.mend = (s.mend || 0) - dt; if (s.mb && s.mb.t > 0) s.mb.t -= dt; if (!s.ch && !s.over && !(s.fallT > 0) && (s.idT = (s.idT == null ? 6 : s.idT) - dt) < 0) { s.idT = rnd(9, 15); const w = s.phase === 'rise' || s.phase === 'high', k = s.core / s.coreMax, h = s.hero, near = Math.hypot(h.x - M.CX, h.y - M.CY) < 6; const q = k < 0.72 && !w ? any([['缺了一块…', 'A piece is missing…'], ['能帮我补补吗', 'Could you patch me up?']]) : w ? any([['加油！', 'You can do it!'], ['它们来了…', 'Here they come…']]) : near ? any([['困…', 'So sleepy…'], ['天上好远呀', 'The sky is so far away'], ['这儿的草好软', 'This grass is soft']]) : ['呼…呼…', 'Zzz…']; talk(q[0], q[1]); } if (s.fallT > 0 && (s.fallT -= dt) <= 0) { s.fallT = 0; land(); } if (s.lvq > 0 && !s.pick && !s.over && !s.cut && !(s.boss && s.boss.hp <= 0) && !(U().dragging && U().dragging()) && s.hero.down <= 0 && (s.lvT = (s.lvT || 0) - dt) <= 0) { s.pick = 'lv'; K.offer(); snd('open'); U().levels(); } };
})();
