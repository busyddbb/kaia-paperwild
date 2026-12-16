/* 莓果岛：天外来客 —— 连锁物理、慢动作、UFO 偷岛
   - 扔出去的东西落地会撞东西：树朝外倒下，倒下的树再压倒旁边的树（多米诺）；石头、家具被撞飞，落地再撞别的。
     一次扔出去引起的所有碰撞算一条「连锁」，连锁 ≥3 放慢动作，结束时按连锁数给莓币。
   - 每天一次（第一次在见到奥比后不久）：母舰压在屏幕顶上，放下几架小飞碟，用光束把树、石头、庄稼往天上吸。
     把东西扔向飞碟（自动追踪）打下来；全部打下就拿到能量核心，手套升级。 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, S = BI.S, game = BI.game, X = BI.X;
  const U = () => BI.U, T = 16, PI = Math.PI, rnd = Math.random;
  const XI = X._, M = G.misc;

  /* ================= 像素图 ================= */
  {
    const p = new G.P(96, 38);
    p.el(48, 13, 17, 11, '#3a8a9a').el(48, 12, 15, 9.5, '#6af8e0').el(42, 8, 5, 3, '#d8fffa');
    p.el(48, 25, 47, 10, '#4a3a6a').el(48, 22, 46, 8.5, '#c8d0dc').el(48, 20, 40, 5, '#e8eef4');
    p.r(3, 24, 90, 3, '#7a84a0').r(3, 24, 90, 1, '#a8b0c0');
    p.el(48, 31, 12, 4, '#2a2040').el(48, 31, 7, 2.4, '#ffe070');
    for (let i = 0; i < 11; i++) p.r(8 + i * 8, 25, 3, 2, ['#ff6a8a', '#ffe070', '#6af8e0'][i % 3]);
    M.ship = p.outline().c;
  }
  {
    const p = new G.P(26, 16);
    p.el(13, 6, 5.5, 4.5, '#3a8a9a').el(13, 6, 4.5, 3.6, '#6af8e0').p(11, 4, '#ffffff');
    p.el(13, 10, 12, 4, '#9aa4b4').el(13, 9, 11, 2.6, '#d8dce4').r(2, 10, 22, 1, '#5a6070');
    p.r(6, 11, 2, 1, '#ff6a8a').r(12, 12, 2, 1, '#ffe070').r(18, 11, 2, 1, '#ff6a8a');
    M.drone = p.outline().c;
  }

  /* ================= 慢动作 ================= */
  let slowT = 0;
  X.ts = (dt) => { if (slowT > 0) { slowT -= dt; return 0.32; } return 1; };
  X.slow = (t) => { slowT = Math.max(slowT, t); };
  // 坠落、慢动作、UFO、有东西在飞的时候，都不显示摆放预览格
  X.busy = () => slowT > 0 || !!(X.crashing && X.crashing()) || !!ev || !!(X.flying && X.flying().length);

  /* ================= 冲击波圈 ================= */
  const rings = [];
  function ring(x, y, r, col) { rings.push({ x, y, r, t: 0, life: 0.45 + r * 0.06, col: col || '255,244,214' }); }
  X.ring = ring;

  /* ================= 连锁 ================= */
  const chains = [], later = [];
  X.newChain = () => { const c = { n: 0, idle: 0 }; chains.push(c); return c; };
  let cEl = null, hideT = 0;
  function comboEl() { if (!cEl) { cEl = document.createElement('div'); cEl.id = 'combo'; document.getElementById('hud').append(cEl); } return cEl; }
  function banner(text, sub, cls) {
    const el = comboEl(); el.className = ''; void el.offsetWidth; el.className = 'on ' + (cls || '');
    const a = document.createElement('b'); a.textContent = BI.plain(text); el.replaceChildren(a);
    if (sub) { const s = document.createElement('small'); s.textContent = BI.plain(sub); el.append(s); }
    hideT = cls === 'won' ? 3 : 1.4;
  }
  X.banner = banner;
  function bump(c) {
    if (!c) return; c.n++; c.idle = 0;
    if (c.n >= 2) { banner('连锁 ×' + c.n + '！', null, c.n >= 5 ? 'big' : ''); A.play('combo', { raw: c.n }); }
    if (c.n === 3) X.slow(0.45);
    if (c.n === 6) { X.slow(0.6); BI.R.shake(12); }
    if (c.n >= 3) { const u = XI.ufo(); if (u && !u.tut) { u.tut = 1; game.touch(); } }
  }
  function endChain(c) {
    if (c.n < 2) return;
    const coins = Math.min(2000, c.n * c.n * 5);
    game.coins(coins); A.play('coin');
    banner('连锁 ×' + c.n + '！', '+' + coins + ' ' + D.COIN, c.n >= 5 ? 'big' : '');
    game.float('+' + coins + ' ' + D.COIN, '#ffe070');
    if (c.n >= 4) XI.shout('misc', S.me.x, S.me.y, 12);
  }
  const SMALLS = { weed: 0, twig: 'branch', pebble: 'stone', mush: 0, fl: 0, shell: 0 };
  // 落点附近的东西：树倒、石头和家具飞、小东西震飞
  X.impact = function (cx, cy, c, power, skip) {
    const room = S.island, t = S.t, r = 1.5 + 0.4 * (power - 1);
    ring(cx, cy, 1 + power * 0.9);
    const x0 = Math.floor(cx), y0 = Math.floor(cy);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = x0 + dx, y = y0 + dy; if (skip && skip[0] === x && skip[1] === y) continue;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d > r) continue;
      const o = W.objAt(room, x, y, t); if (!o) continue;
      if (o.k === 'tree' && W.treeStage(o, t.gm) >= 2) topple(x, y, o, Math.sign(x + 0.5 - cx) || (rnd() < 0.5 ? -1 : 1), c, power * 0.78);
      else if (o.k === 'rock' || (o.k === 'f' && G.furn[o.v] && !D.ITEMS[o.v].flat)) {
        let vx = x + 0.5 - cx, vy = y + 0.5 - cy; if (Math.hypot(vx, vy) < 0.2) { vx = rnd() - 0.5; vy = rnd() - 0.5; }
        const L = Math.hypot(vx, vy); launch(x, y, o, vx / L, vy / L, 2 + 2 * power, c, power * 0.7);
      } else if (SMALLS[o.k] !== undefined) {
        game.removeObj(room, x, y); game.fx('leaf', x + 0.5, y + 0.4, 4);
        if (SMALLS[o.k]) game.spill(SMALLS[o.k], 1, x + 0.5, y + 0.5, 0.8);
        else if (o.k === 'shell' || o.k === 'fl') game.spill(o.v, 1, x + 0.5, y + 0.5, 0.8);
      }
    }
  };
  // 冲击波（陨石落地）：半径内的树全部朝外倒
  X.shock = function (cx, cy, r) {
    const room = S.island, t = S.t;
    ring(cx, cy, r * 1.4, '255,200,120'); ring(cx, cy, r * 0.8);
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      if (!dx && !dy) continue;
      const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, d = Math.hypot(dx, dy); if (d > r) continue;
      const o = W.objAt(room, x, y, t); if (!o) continue;
      if (o.k === 'tree' && W.treeStage(o, t.gm) >= 1) later.push({ t: d * 0.06, f: () => { const q = W.objAt(room, x, y, S.t); if (q && q.k === 'tree') topple(x, y, q, dx > 0 ? 1 : dx < 0 ? -1 : rnd() < 0.5 ? -1 : 1, null, 0); } });
      else if (SMALLS[o.k] !== undefined) game.removeObj(room, x, y);
    }
  };
  function topple(x, y, o, dir, c, pw) {
    const room = S.island, t = S.t, st = W.treeStage(o, t.gm), i = y * room.S + x;
    delete S.hits[i];
    if (W.hasFruit(o, t.gm)) game.spill(D.TREES[o.v].fruit, o.g ? 6 : 3, x + 0.5, y + 0.3, 1.7);
    game.spill('wood', st === 3 ? (o.g ? 6 : 2) : 1, x + 0.5 + dir * 0.8, y + 0.4, 0.8);
    S.falls.push({ x, y, v: o.v, st: Math.max(1, st), t: 0, dir, sc: o.g ? 2 : undefined });
    if (o.p == null) game.setObj(room, x, y, { k: 'cut', v: o.v, t: t.gm }); else game.removeObj(room, x, y);
    game.fx('leaf', x + 0.5, y - 1, 8); A.play('chop'); BI.R.shake(3);
    bump(c);
    // 倒下去的树压到旁边的东西
    later.push({ t: 0.5, c, f: () => {
      const L = o.g ? 4 : st === 3 ? 2 : 1;
      ring(x + 0.5 + dir * 1.6, y + 0.6, 1.1);
      for (let k = 1; k <= L; k++) {
        const q = W.objAt(room, x + dir * k, y, S.t); if (!q) continue;
        if (q.k === 'tree' && W.treeStage(q, S.t.gm) >= 2) { topple(x + dir * k, y, q, dir, c, (pw || 0) * 0.9); break; }
        if (q.k === 'rock' || (q.k === 'f' && G.furn[q.v] && !D.ITEMS[q.v].flat)) { launch(x + dir * k, y, q, dir, (rnd() - 0.5) * 0.4, 3, c, 0.8); break; }
      }
      // 树冠砸在地上：余波还会推倒旁边的（越传越弱）
      if (pw >= 0.5) X.impact(x + 0.5 + dir * (L + 0.2), y + 0.5, c, pw, [x, y]);
    } });
  }
  function launch(x, y, o, ux, uy, dist, c, power) {
    const room = S.island, keep = Object.assign({}, o);
    game.removeObj(room, x, y);
    let tx = x, ty = y;
    for (let i = 1; i <= Math.round(dist); i++) { const nx = Math.round(x + ux * i), ny = Math.round(y + uy * i); if (nx < 3 || ny < 3 || nx >= W.MW - 3 || ny >= W.MH - 3) break; tx = nx; ty = ny; }
    XI.flying.push({ o: keep, sp: XI.spriteOf(keep), x0: x + 0.5, y0: y + 0.6, x1: tx + 0.5, y1: ty + 0.6, tx, ty, t: 0, dur: 0.32 + 0.06 * dist, h: 0.8 + 0.18 * dist, z0: 0.2, rot: 0, vr: (rnd() < 0.5 ? -1 : 1) * 12, big: keep.g ? 1.5 : 1, last: [x, y], chain: c, power });
    game.fx('dust', x + 0.5, y + 0.6, 6, '#b8a890'); A.play('whoosh');
    bump(c);
  }

  /* ================= 自动瞄准 ================= */
  X.aim = function (px, py, dx, dy) {
    const m = S.me;
    if (ev && ev.ph === 'fight') { // 有飞碟：瞄最近的
      let best = null, bd = 18;
      for (const d of ev.drones) if (d.alive && d.show >= 1) { const r = Math.hypot(d.x - m.x, d.y - m.y); if (r < bd) { bd = r; best = d; } }
      if (best) return { drone: best };
    }
    const room = S.island, t = S.t, nx = -dy, ny = dx;
    let best = null, bs = 0.9;
    for (let dist = 3; dist <= 6; dist++) for (let lat = -1; lat <= 1; lat++) {
      const tx = px + dx * dist + nx * lat, ty = py + dy * dist + ny * lat;
      if (tx < 3 || ty < 3 || tx >= W.MW - 3 || ty >= W.MH - 3 || W.isWater(W.gAt(room, tx, ty))) continue;
      let s = 0;
      for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
        const o = W.objAt(room, tx + xx, ty + yy, t); if (!o) continue;
        const w = Math.abs(xx) + Math.abs(yy) === 2 ? 0.5 : 1;
        if (o.k === 'tree' && W.treeStage(o, t.gm) >= 2) s += 2 * w; else if (o.k === 'rock') s += 1.4 * w;
      }
      s -= Math.abs(lat) * 0.4 + Math.abs(dist - 5) * 0.1;
      if (s > bs) { bs = s; best = { tx, ty }; }
    }
    return best;
  };

  /* ================= UFO 偷岛 ================= */
  let ev = null, evT = 0, barEl = null;
  X.event = () => ev;
  const LIFT = 15; // 秒：被吸上天要多久
  function stealable(o) { return o && ((o.k === 'tree' && W.treeStage(o, S.t.gm) >= 2) || o.k === 'rock' || (o.k === 'crop' && W.cropStage(o, S.t.gm) >= 1)); }
  function findTargets(n, taken) {
    const room = S.island, t = S.t, m = S.me, mx = Math.floor(m.x), my = Math.floor(m.y), c = [];
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const x = mx + dx, y = my + dy, r = Math.hypot(dx, dy); if (r < 2.5 || r > 8.5) continue;
      if (!stealable(W.objAt(room, x, y, t))) continue;
      if (taken.some((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y) < 3)) continue;
      c.push([x, y, r + rnd() * 3 + (Math.abs(dy) > 5 ? 3 : 0)]);
    }
    c.sort((a, b) => a[2] - b[2]);
    const out = [];
    for (const p of c) { if (out.length >= n) break; if (out.every((q) => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) >= 3)) out.push([p[0], p[1]]); }
    return out;
  }
  function startEvent() {
    const u = XI.ufo(), tg = findTargets(3, []);
    evT = 0; if (tg.length < 2) return;
    u.evDay = S.t.day; game.touch();
    ev = { t: 0, ph: 'in', dur: 80, killed: 0, stolen: 0, total: tg.length, drones: tg.map((p, i) => ({ x: p[0] + 0.5, y: p[1] + 0.55, tgt: p, o: null, lift: 0, alive: true, show: 0, delay: 1.6 + i * 1.1, ph: rnd() * 6, z: 3.6 })) };
    if (u && !u.tut) u.tut = 1;
    A.play('siren'); BI.R.shake(8); banner('UFO 来偷东西了！', '举起东西，砸向飞碟', 'warn');
    XI.shout('crash', S.me.x, S.me.y, 14);
  }
  X.startEvent = () => { if (!ev) startEvent(); return !!ev; }; // 测试用
  function grab(d) {
    const room = S.island, [x, y] = d.tgt, o = W.objAt(room, x, y, S.t);
    if (!stealable(o)) { // 目标没了：换一个
      const tg = findTargets(1, ev.drones.filter((q) => q !== d && q.alive).map((q) => q.tgt));
      if (tg.length) { d.tgt = tg[0]; d.mx = tg[0][0] + 0.5; d.my = tg[0][1] + 0.55; } else d.idle = 1;
      return;
    }
    d.o = Object.assign({}, o); d.sp = XI.spriteOf(d.o); d.lift = 0;
    game.removeObj(room, x, y); A.play('beam'); game.fx('spark', x + 0.5, y + 0.4, 8, '#6af8e0');
  }
  function dropBack(d) {
    if (!d.o) return;
    const room = S.island, o = d.o, [x, y] = d.tgt; d.o = null;
    const spot = W.objAt(room, x, y, S.t) ? XI.freeNear(x, y, o.k !== 'crop') : [x, y];
    if (spot && o.k !== 'crop') game.setObj(room, spot[0], spot[1], o);
    else if (spot && o.k === 'crop' && W.gAt(room, spot[0], spot[1]) === W.G.SOIL) game.setObj(room, spot[0], spot[1], o);
    else if (o.k === 'crop') game.spill(o.v, 1, x + 0.5, y + 0.5, 1);
    game.fx('dust', x + 0.5, y + 0.6, 10, '#b8a890'); A.play('thud');
  }
  // 飞着的东西碰到飞碟
  X.droneHit = function (fl) {
    if (!ev || ev.ph !== 'fight') return false;
    for (const d of ev.drones) {
      if (!d.alive || d.show < 1) continue;
      if (Math.hypot(fl.x - d.x, fl.y - d.y) > (fl.drone === d ? 0.9 : 0.65) || fl.z < 0.6) continue;
      d.alive = false; ev.killed++;
      const zy = d.y - d.z;
      game.fx('spark', d.x, zy, 26, '#ffb040'); game.fx('spark', d.x, zy, 14, '#6af8e0'); game.fx('chip', d.x, zy, 12, '#9aa4b4');
      ring(d.x, d.y, 2.6, '255,200,120'); A.play('boom'); A.play('zap'); BI.R.shake(14); X.slow(0.55); S.freeze = 0.08;
      dropBack(d); bump(fl.chain || X.newChain());
      game.coins(150); game.float('+150 ' + D.COIN, '#ffe070');
      banner('打下飞碟 ' + ev.killed + '/' + ev.total + '！', null, 'big');
      fl.tx = Math.floor(d.x); fl.ty = Math.floor(d.y);
      return true;
    }
    return false;
  };
  function finish(won) {
    const u = XI.ufo();
    ev.ph = 'out'; ev.t = 0; ev.won = won;
    for (const d of ev.drones) if (d.alive && d.o) { ev.stolen++; d.o = null; }
    if (won) {
      const lv0 = XI.unlocked();
      u.cores = (u.cores || 0) + 1; const lv1 = XI.unlocked();
      const coins = 500; game.coins(coins);
      BI.R.bolt(); A.play('fanfare'); X.slow(0.9); BI.R.shake(10);
      if (lv1 > lv0) { S.save.gmode = lv1 - 1; banner('打退了 UFO！', '能量核心：手套解锁「' + XI.MODES[lv1 - 1].n + '」 +' + coins + ' ' + D.COIN, 'won'); }
      else banner('打退了 UFO！', '+' + coins + ' ' + D.COIN, 'won');
      XI.shout('misc', S.me.x, S.me.y, 14);
    } else { banner('UFO 跑了……', '带走了 ' + ev.stolen + ' 样东西。明天它们还会来', 'warn'); A.play('err'); }
    if (!u.ev1) { u.ev1 = 1; setTimeout(() => { if (S.started && !U().blocking()) U().story([won ? '干得漂亮！它们还会再来的——每天都会。' : '它们还会再来的——每天都会。下次把东西扔准一点！', '对了，我飞船的零件散在岛上，发光的柱子底下就是。找回来，手套还能更强。'], { name: '奥比', por: XI.portrait() }); }, 2600); }
    game.touch(); XI.ui(); U().hud();
  }
  function updEvent(dt) {
    const u = XI.ufo();
    if (!ev) {
      if (!u || !u.met || !XI.isOut() || U().blocking() || S.fishing || (BI.M.raid && BI.M.raid()) || (BI.Z && BI.Z.active())) return;
      evT += dt;
      const t = S.t;
      if (!u.ev1 ? evT > 35 : u.evDay !== t.day && t.hour >= 9 && t.hour < 18 && evT > 50) startEvent();
      return;
    }
    if (!XI.isOut()) return;
    ev.t += dt;
    if (ev.ph === 'in') { if (ev.t > 2) { ev.ph = 'fight'; ev.t = 0; } return; }
    if (ev.ph === 'out') { if (ev.t > 2.6) ev = null; return; }
    for (const d of ev.drones) {
      if (!d.alive) continue;
      if (d.delay > 0) { d.delay -= dt; continue; }
      if (d.show < 1) { d.show = Math.min(1, d.show + dt * 1.4); if (d.show >= 1) A.play('beam'); continue; }
      if (d.mx != null) { d.x += (d.mx - d.x) * Math.min(1, dt * 2); d.y += (d.my - d.y) * Math.min(1, dt * 2); if (Math.hypot(d.mx - d.x, d.my - d.y) < 0.05) d.mx = null; continue; }
      if (!d.o) { if (!d.idle) grab(d); continue; }
      d.lift += dt / LIFT;
      if (rnd() < dt * 8) game.fx('spark', d.x + (rnd() - 0.5) * 0.6, d.y - d.lift * 2.4, 1, '#6af8e0');
      if (d.lift >= 1) { // 被偷走了，换下一个
        ev.stolen++; d.o = null; A.play('warp'); game.fx('spark', d.x, d.y - d.z, 10, '#6af8e0');
        U().toast('飞碟偷走了一样东西！');
        const tg = findTargets(1, ev.drones.filter((q) => q !== d && q.alive).map((q) => q.tgt));
        if (tg.length) { d.tgt = tg[0]; d.mx = tg[0][0] + 0.5; d.my = tg[0][1] + 0.55; } else d.idle = 1;
      }
    }
    if (ev.killed >= ev.total) finish(true);
    else if (ev.t > ev.dur) finish(false);
  }
  function bar() {
    if (!barEl) { barEl = document.createElement('div'); barEl.id = 'ufobar'; document.getElementById('hud').append(barEl); }
    const on = !!(ev && ev.ph === 'fight' && XI.isOut());
    barEl.style.display = on ? '' : 'none';
    if (!on) return;
    const txt = BI.plain('打下飞碟 ' + ev.killed + '/' + ev.total + ' · ' + Math.max(0, Math.ceil(ev.dur - ev.t)) + ' 秒');
    if (barEl.textContent !== txt) barEl.textContent = txt;
  }
  X.goal2 = function () {
    const u = XI.ufo(); if (!u || !u.met) return null;
    if (ev && ev.ph === 'fight') {
      const m = S.me; let best = null, bd = 1e9;
      for (const d of ev.drones) if (d.alive) { const r = Math.hypot(d.x - m.x, d.y - m.y); if (r < bd) { bd = r; best = d; } }
      return { t: 'UFO 来了！举起东西砸飞碟', more: '对着树或石头按行动键举起来，再按一下就会自动扔向最近的飞碟。', tgt: best ? [best.x, best.y] : null };
    }
    if (!u.tut) return { t: '举起石头或树，扔出去砸出连锁！', more: '对着树或石头按行动键举起来，再按一下扔出去。东西撞东西，连得越多奖励越多。' };
    return null;
  };

  /* ================= 每帧 ================= */
  X.update2 = function (dt) {
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > rings[i].life) rings.splice(i, 1); }
    for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; l.t -= dt; if (l.t <= 0) { later.splice(i, 1); l.f(); } }
    for (let i = chains.length - 1; i >= 0; i--) {
      const c = chains[i];
      if (XI.flying.some((f) => f.chain === c) || later.some((l) => l.c === c)) { c.idle = 0; continue; }
      c.idle += dt; if (c.idle > 0.9) { chains.splice(i, 1); endChain(c); }
    }
    if (cEl && hideT > 0) { hideT -= dt; if (hideT <= 0) cEl.className = 'out'; }
    updEvent(dt); bar();
  };

  /* ================= 画 ================= */
  X.draw2 = function (push, list, halos, lights, clock, lit) {
    for (const r of rings) {
      const k = r.t / r.life, rad = r.r * T * (0.25 + 0.75 * Math.sqrt(k)), X0 = r.x * T, Y0 = r.y * T;
      list.push({ z: Y0 - 40, fn: (g, cx, cy) => { g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = 'rgb(' + r.col + ')'; g.lineWidth = Math.max(1, 3 * (1 - k)); g.beginPath(); g.ellipse(Math.round(X0 - cx), Math.round(Y0 - cy), rad, rad * 0.5, 0, 0, PI * 2); g.stroke(); } });
    }
    if (!ev || !XI.isOut()) return;
    // 母舰：钉在屏幕顶上
    const R = BI.R, vw = window.innerWidth / R.zoom, s = M.ship, sc = Math.max(1, Math.min(1.6, (vw * 0.5) / s.width));
    const off = ev.ph === 'in' ? (1 - Math.min(1, ev.t / 2)) * -140 : ev.ph === 'out' ? -Math.pow(ev.t / 2.6, 2) * 180 : 0;
    const sx = R.cx + vw / 2, top = R.cy + (window.innerWidth < 700 ? 58 : 6) / R.zoom - 8 * sc + off + Math.sin(clock * 1.6) * 2.5;
    list.push({ s, x: sx - s.width / 2, y: top + s.height * sc - s.height, z: 1e7, sc });
    halos.push([sx, top + 30 * sc, 26 * sc, '255,224,112', 0.7, 0]);
    lights.push([sx, top + 40 * sc, 150, '110,248,224', 0.7, 0.6, 0]);
    // 小飞碟、光束、被吸上去的东西
    for (const d of ev.drones) {
      if (!d.alive || d.delay > 0) continue;
      const a = d.show, bob = Math.sin(clock * 3 + d.ph) * 2, dx_ = d.x * T, dy_ = (d.y - d.z) * T + bob - (1 - a) * 90, gy = d.y * T;
      if (a >= 1 && (d.o || !d.idle) && d.mx == null) {
        const pulse = 0.24 + 0.1 * Math.sin(clock * 10 + d.ph);
        list.push({ z: gy + 30, fn: (g, cx, cy) => { const X0 = dx_ - cx, top = dy_ - cy + 10, bot = gy - cy + 3; g.globalAlpha = pulse; g.fillStyle = '#6af8e0'; g.beginPath(); g.moveTo(X0 - 4, top); g.lineTo(X0 + 4, top); g.lineTo(X0 + 11, bot); g.lineTo(X0 - 11, bot); g.closePath(); g.fill(); g.globalAlpha = pulse * 0.9; g.fillStyle = '#e8fffa'; g.fillRect(Math.round(X0 - 1), top, 2, bot - top); g.globalAlpha = pulse * 0.7; g.beginPath(); g.ellipse(X0, bot, 11, 4, 0, 0, PI * 2); g.fill(); } });
        halos.push([dx_, gy - 4, 12, '110,248,224', 0.6, 0]);
      }
      if (d.o && d.sp) {
        const sp = d.sp, k = d.lift, y = gy - k * (d.z - 0.6) * T;
        list.push({ s: sp, x: dx_ - sp.width / 2, y: y - sp.height, z: gy + 31, rc: Math.sin(clock * 2 + d.ph) * 0.15 * k, sc: d.o.g ? 1.6 : 1 });
      }
      push(G.misc.shadow, dx_ - 8, gy - 5, gy - 1, 0.5 * a);
      list.push({ s: M.drone, x: dx_ - 13, y: dy_ - 8, z: gy + 32, a, sc: 1.7 });
      if (lit) lights.push([dx_, dy_, 40, '110,248,224', 0.6, 0.7, 0]);
    }
  };

  X.reset2 = function () { ev = null; evT = 0; rings.length = 0; chains.length = 0; later.length = 0; slowT = 0; if (barEl) barEl.style.display = 'none'; if (cEl) cEl.className = ''; };
  // 关页面时还挂在光束上的东西放回原处
  window.addEventListener('pagehide', () => { if (ev && S.started) { for (const d of ev.drones) dropBack(d); BI.N.writeSave(S.save); } }, true);

  /* ================= 英文 ================= */
  const en = BI.I18N && BI.I18N.en;
  if (en) {
    Object.assign(en.exact, {
      'UFO 来偷东西了！': 'UFOs are stealing the island!', '举起东西，砸向飞碟': 'Lift something and hurl it at the saucers', '打退了 UFO！': 'UFOs driven off!', 'UFO 跑了……': 'The UFOs got away...',
      '飞碟偷走了一样东西！': 'A saucer stole something!', 'UFO 来了！举起东西砸飞碟': 'UFOs! Lift things and hit the saucers',
      '对着树或石头按行动键举起来，再按一下就会自动扔向最近的飞碟。': 'Face a tree or rock and press Action to lift it; press again and it homes in on the nearest saucer.',
      '举起石头或树，扔出去砸出连锁！': 'Lift a rock or tree and throw it to start a chain!',
      '对着树或石头按行动键举起来，再按一下扔出去。东西撞东西，连得越多奖励越多。': 'Face a tree or rock and press Action to lift it, press again to throw. Things knock into things; longer chains pay more.',
      '干得漂亮！它们还会再来的——每天都会。': 'Nice work! They\'ll be back. Every day.',
      '它们还会再来的——每天都会。下次把东西扔准一点！': 'They\'ll be back. Every day. Aim better next time!',
      '对了，我飞船的零件散在岛上，发光的柱子底下就是。找回来，手套还能更强。': 'Oh, and my ship\'s parts are scattered around the island, under the glowing pillars. Bring them back and the glove gets even stronger.',
      '咕噜！我叫奥比。飞船撞坏了……没时间解释了，这个给你：万能手套！': 'Gurgle! I\'m Obi. My ship\'s wrecked... no time to explain. Take this: the Do-Anything Glove!',
      '举起东西，扔出去！东西撞东西，连得越多越好。小心——追我的飞碟可能马上就到。': 'Lift things and throw them! Things knock into things, and the longer the chain the better. Careful: the saucers chasing me could show up any minute.',
      '对着石头或树按行动键举起来，再按一下扔出去！': 'Face a rock or tree and press Action to lift it, then press again to throw!',
      '零件！谢谢你！飞船上的灯又亮了一格。': 'A part! Thank you! Another light on the ship is back on.',
    });
    en.pat = [
      ['连锁 ×(\\d+)！', 'Chain ×$1!'], ['打下飞碟 (\\d+)/(\\d+)！', 'Saucer down $1/$2!'], ['打下飞碟 (\\d+)/(\\d+) · (\\d+) 秒', 'Saucers down $1/$2 · $3s'],
      ['带走了 (\\d+) 样东西。明天它们还会来', 'They took $1 things. They\'ll be back tomorrow'],
      ['能量核心：手套解锁「(.+)」 \\+(\\d+) 莓币', 'Energy core: glove unlocks $1  +$2 Berry Coins'],
      ['还差 (\\d+) 个！', '$1 to go!'],
    ].concat(en.pat || []);
    if (BI.setLangDict) BI.setLangDict();
  }
})();
