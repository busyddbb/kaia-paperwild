/* 莓果岛 — 快节奏
   - 手速连击：砍、敲、收、摇、挖、抓，两下之间不超过 2.4 秒就接上；头顶显示 ×N，每满 10 下爆一次莓币，断了按长度结算
   - 岛上小事件：见到奥比以后，每隔一阵冒出一件，十几秒就结束——流星雨、天降宝箱、金色蝴蝶、限时挑战
   - 3 分钟冲分：标题画面的第二个按钮。一座新岛，手套直接到手，事件更密，倒计时结束按得分评级
     冲分用的是临时岛（N.arcade），不读不写正式存档。
   跑起来会越跑越快的「冲刺」在 game.js 的移动里。 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, S = BI.S, N = BI.N, game = BI.game, U = BI.U;
  const P = (BI.P = {}), T = 16, PI = Math.PI, rnd = Math.random;
  const X = () => BI.X, R = () => BI.R;
  const KBEST = 'berryisle.arcade.best', KGO = 'berryisle.arcade.go', KDAY = 'berryisle.arcade.day.';
  const banner = (a, b, c) => { if (BI.X && BI.X.banner) BI.X.banner(a, b, c); };
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids || []) if (k != null) e.append(typeof k === 'string' ? document.createTextNode(BI.plain(k)) : k); return e; };
  const icon = (id, cls) => { const im = document.createElement('img'); im.className = 'ic ' + (cls || ''); im.alt = ''; im.draggable = false; im.src = G.iconURL(id); return im; };
  const en = () => BI.lang === 'en';

  /* ================= 像素图 ================= */
  G.IC.ui_timer = (p) => { p.el(8, 9, 6.5, 6.5, '#3b2a26').el(8, 9, 5.2, 5.2, '#fff8e8').r(6, 0, 5, 2, '#3b2a26').r(7, 2, 3, 1, '#3b2a26').r(8, 5, 1, 5, '#3b2a26').r(8, 9, 4, 1, '#ee4f74').p(12, 4, '#3b2a26').p(13, 3, '#3b2a26'); };
  G.IC.ui_bolt = (p) => { p.r(8, 1, 4, 1, '#ffd34a').r(7, 2, 4, 2, '#ffd34a').r(6, 4, 4, 2, '#ffd34a').r(5, 6, 8, 2, '#ffd34a').r(8, 8, 3, 2, '#ffb020').r(7, 10, 3, 2, '#ffb020').r(6, 12, 3, 2, '#ffb020').r(5, 14, 2, 1, '#ffb020').r(8, 2, 2, 1, '#fff4b0').r(7, 4, 2, 1, '#fff4b0'); };
  const SPR = {};
  {
    const p = new G.P(11, 11), Y = '#ffd34a', L = '#fff4b0';
    p.r(5, 0, 1, 11, Y).r(0, 5, 11, 1, Y).r(4, 2, 3, 7, Y).r(2, 4, 7, 3, Y).r(3, 3, 5, 5, Y).r(5, 2, 1, 6, L).r(3, 5, 5, 1, L).p(5, 5, '#ffffff');
    SPR.star = p.outline().c;
  }
  {
    const p = new G.P(18, 15);
    p.r(1, 5, 16, 9, '#8a5428').r(1, 5, 16, 2, '#a86a34').r(1, 1, 16, 5, '#b87a3c').r(2, 1, 14, 1, '#d89a58').r(1, 6, 16, 1, '#5a3418');
    p.r(3, 1, 2, 13, '#ffd34a').r(13, 1, 2, 13, '#ffd34a').r(3, 1, 2, 1, '#fff0a0').r(13, 1, 2, 1, '#fff0a0').r(8, 5, 2, 4, '#ffe070').r(8, 7, 2, 1, '#7a4a10');
    SPR.chest = p.outline().c;
  }
  SPR.fly = [0, 1].map((f) => {
    const p = new G.P(13, 10), Y = '#ffd34a', O = '#ffa020', L = '#fff4b0';
    if (!f) p.el(3.5, 3.5, 3, 3, Y).el(9.5, 3.5, 3, 3, Y).el(4, 7, 2, 1.6, O).el(9, 7, 2, 1.6, O).p(3, 3, L).p(9, 3, L).p(2, 4, L).p(10, 4, L);
    else p.el(4.6, 4, 1.4, 3, Y).el(8.4, 4, 1.4, 3, Y).el(5, 7, 1, 1.4, O).el(8, 7, 1, 1.4, O);
    p.r(6, 2, 1, 7, '#5a3418').p(5, 1, '#5a3418').p(7, 1, '#5a3418');
    return p.outline().c;
  });

  /* ================= 词典（英文） ================= */
  if (BI.I18N && BI.I18N.en) {
    Object.assign(BI.I18N.en.exact, {
      '3 分钟冲分': '3-Min Rush', '流星雨！': 'Meteor shower!', '去把星星捡起来': 'Grab the fallen stars', '流星雨': 'Meteor shower',
      '天降宝箱！': 'A chest fell from the sky!', '跑过去就能打开': 'Run over to open it', '宝箱': 'Treasure chest',
      '金色蝴蝶！': 'Golden butterfly!', '追上去碰到它': 'Chase it and touch it', '金色蝴蝶': 'Golden butterfly',
      '限时挑战！': 'Speed challenge!', '限时挑战': 'Speed challenge', '挑战成功！': 'Challenge complete!', '差一点！': 'So close!', '下次再快一点': 'A bit faster next time',
      '外星手套到手！': 'Alien glove ready!', '举起树和石头扔出去，砸出连锁': 'Lift trees and rocks, throw them, start chain reactions',
      '冲分开始！': 'Rush started!', '3 分钟里拿到尽量多的分': 'Score as much as you can in 3 minutes', '得分': 'Score', '时间到！': "Time's up!",
      '再来一局': 'Play again', '回到标题': 'Back to title', '新纪录！': 'New best!', '最高纪录': 'Best', '评价': 'Rank', '冲分选手': 'Runner',
      '砍、敲、收、抓，连着做就有连击；扔东西砸出连锁分更高。': 'Chop, mine, harvest, catch — keep it going for combos. Throw things for big chain scores.',
      '最后 10 秒！': 'Last 10 seconds!',
    });
    const pat = BI.I18N.en.pat, N_ = '(\\d[\\d,.]*)';
    pat.unshift(['×' + N_ + ' 连击', '×$1 combo'], ['手速 ×' + N_ + '！', 'Speed ×$1!'], [N_ + ' 秒内砍、敲、收 ' + N_ + ' 下', 'Chop, mine or harvest $2 times in $1s'],
      ['动手 ' + N_ + ' 下 · 最高连击 ×' + N_, '$1 hits · best combo ×$2'], ['找到 ' + N_ + ' 件宝贝', 'Found $1 treasures']); // 规则本来就整段匹配（lang.js 会加 ^ $）
    if (BI.setLangDict) BI.setLangDict();
  }

  /* ================= 莓币飞进钱包 ================= */
  function screenOf(wx, wy) { const r = R(), z = r.zoom; return [(wx * T - r.cx) * z, (wy * T - r.cy) * z]; }
  function coinBurst(n, wx, wy) {
    const tgt = $('coins'), hud = $('hud'); if (!tgt || !hud || !R() || !document.body.animate) return;
    const r = tgt.getBoundingClientRect(), [sx, sy] = screenOf(wx, wy), k = Math.min(9, 3 + Math.floor(n / 30));
    const tx = r.left + 16, ty = r.top + r.height / 2;
    for (let i = 0; i < k; i++) {
      const im = icon('ui_coin', 'flycoin'); hud.append(im);
      const a = rnd() * PI * 2, d = 26 + rnd() * 44, mx = sx + Math.cos(a) * d, my = sy + Math.sin(a) * d * 0.7 - 26;
      const an = im.animate([{ transform: `translate(${sx}px,${sy}px) scale(.5)`, opacity: 1 }, { transform: `translate(${mx}px,${my}px) scale(1.25)`, offset: 0.32 }, { transform: `translate(${tx}px,${ty}px) scale(.75)`, opacity: 0.9 }],
        { duration: 620 + i * 55, easing: 'cubic-bezier(.45,0,.7,.35)', fill: 'forwards' });
      an.onfinish = () => { im.remove(); A.play('coin'); };
    }
  }
  P.coinBurst = coinBurst;
  function reward(n, x, y) {
    if (!n) return;
    game.coins(n); coinBurst(n, x, y);
    S.floats.push({ text: '+' + n + ' ' + D.COIN, col: '#ffe070', x, y: y - 0.6, t: 0 });
  }
  // 冲分时：赚到的莓币都算分
  const coins0 = game.coins;
  game.coins = function (n) { if (arc && !arc.ended && n > 0) arc.score += n; return coins0(n); };

  /* ================= 手速连击 ================= */
  let combo = 0, comboT = 0, pop = 0, comboX = 0, comboY = 0;
  const WIN = 2.4;
  P.combo = () => combo;
  P.breakCombo = () => { if (comboT > 0) { comboT = 0; endCombo(); } };
  P.hit = function (k, x, y) {
    if (!S.started) return;
    combo = comboT > 0 ? combo + 1 : 1; comboT = WIN; pop = 1; comboX = x; comboY = y;
    if (BI.X && BI.X.ring && x != null) BI.X.ring(x, y + 0.3, 0.55, '255,248,220'); // 打中的地方一圈小冲击波
    if (arc) { arc.hits++; arc.best = Math.max(arc.best, combo); arc.score += Math.round(10 * (1 + Math.floor(combo / 5) * 0.5)); }
    if (combo >= 3) A.play('combo', { raw: Math.min(14, combo - 1) });
    if (combo % 10 === 0) {
      const b = combo * (arc ? 5 : 2);
      reward(b, S.me.x, S.me.y - 1); banner('手速 ×' + combo + '！', '+' + b + ' ' + D.COIN, combo >= 20 ? 'big' : '');
      game.fx('spark', S.me.x, S.me.y - 1.2, 14, '#ffe070'); R().shake(3);
    }
    if (ev && ev.k === 'rush' && !ev.done) { ev.n++; if (ev.n >= ev.need) rushWin(); }
  };
  function endCombo() {
    const n = combo; combo = 0;
    if (n < 5) return;
    const b = Math.min(arc ? 800 : 240, n * (arc ? 6 : 3));
    reward(b, S.me.x, S.me.y - 1);
  }

  /* ================= 岛上小事件 ================= */
  const things = []; // 地上的星星、宝箱、金蝴蝶
  let ev = null, cd = 45;
  P.event = () => ev; P.things = () => things;
  const out = () => S.room && !S.room.interior;
  const calm = () => out() && !U.blocking() && !S.fishing && !S.hold && !(X() && (X().busy() || X().event())) && !(BI.Z && BI.Z.busy());
  const ready = () => !!arc || !!(S.save && S.save.ufo && S.save.ufo.met);
  function spot(rmin, rmax) {
    const m = S.me, room = S.room, hw = R().vw ? R().vw / T / 2 - 1.2 : 6, hh = R().vh ? R().vh / T / 2 - 1.5 : 4;
    for (let k = 0; k < 60; k++) {
      const a = rnd() * PI * 2, d = rmin + rnd() * (rmax - rmin), x = Math.floor(m.x + Math.max(-hw, Math.min(hw, Math.cos(a) * d))), y = Math.floor(m.y + Math.max(-hh, Math.min(hh, Math.sin(a) * d * 0.8)));
      if (x < 1 || y < 1 || x >= room.W - 1 || y >= room.H - 1 || Math.hypot(x + 0.5 - m.x, y + 0.5 - m.y) < rmin * 0.7) continue;
      if (W.isWater(W.gAt(room, x, y)) || W.solidAt(room, x, y, S.t) || W.objAt(room, x, y, S.t) || W.doorAt(x, y)) continue;
      if (things.some((q) => Math.abs(q.x - x - 0.5) + Math.abs(q.y - y - 0.5) < 1.5)) continue;
      return [x + 0.5, y + 0.6];
    }
    return null;
  }
  const KINDS = ['stars', 'chest', 'fly', 'rush'];
  let lastKind = '';
  function startEvent(k) {
    k = k || KINDS.filter((q) => q !== lastKind)[Math.floor(rnd() * 3)]; lastKind = k;
    if (k === 'stars') {
      const n = arc ? 7 : 5; let got = 0;
      for (let i = 0; i < n; i++) { const p = spot(1.6, 6); if (!p) continue; things.push({ k: 'star', x: p[0], y: p[1], t: -i * 0.32 - 0.4, fall: 0.7 }); got++; }
      if (!got) return false;
      ev = { k, t: 0, dur: arc ? 13 : 16, n: 0, need: got }; A.play('meteor'); banner('流星雨！', '去把星星捡起来');
    } else if (k === 'chest') {
      const p = spot(3, 7); if (!p) return false;
      things.push({ k: 'chest', x: p[0], y: p[1], t: -0.2, fall: 0.8 });
      ev = { k, t: 0, dur: arc ? 14 : 20, n: 0, need: 1 }; A.play('whoosh'); banner('天降宝箱！', '跑过去就能打开');
    } else if (k === 'fly') {
      const p = spot(3, 6); if (!p) return false;
      things.push({ k: 'fly', x: p[0], y: p[1], t: 0, vx: 0, vy: 0, a: rnd() * 6, z: 0.9 });
      ev = { k, t: 0, dur: arc ? 12 : 15, n: 0, need: 1 }; A.play('ready'); banner('金色蝴蝶！', '追上去碰到它');
    } else {
      const need = arc ? 12 : 8, dur = arc ? 12 : 15;
      ev = { k: 'rush', t: 0, dur, n: 0, need }; A.play('warn'); banner('限时挑战！', dur + ' 秒内砍、敲、收 ' + need + ' 下');
    }
    return true;
  }
  function rushWin() { ev.done = 1; const b = arc ? 160 : 60; reward(b, S.me.x, S.me.y - 1); A.play('fanfare'); banner('挑战成功！', '+' + b + ' ' + D.COIN, 'won'); game.fx('spark', S.me.x, S.me.y - 1, 16); }
  function endEvent() {
    if (ev.k === 'rush' && !ev.done) banner('差一点！', '下次再快一点');
    for (let i = things.length - 1; i >= 0; i--) { const q = things[i]; if (q.t > 0) game.fx('puff', q.x, q.y - 0.3, 4, '#fff8d0'); things.splice(i, 1); }
    ev = null; cd = arc ? 7 + rnd() * 5 : 50 + rnd() * 40; bar();
  }
  P.startEvent = (k) => { if (ev) return false; return startEvent(k); }; // 测试用
  function updThings(dt) {
    const m = S.me;
    for (let i = things.length - 1; i >= 0; i--) {
      const q = things[i], was = q.t; q.t += dt; if (q.t < 0) continue;
      if (q.k === 'star') {
        if (q.t < q.fall) { const k = q.t / q.fall; game.fx('spark', q.x + (1 - k) * 4, q.y - (1 - k) * 7.5, 1, rnd() < 0.5 ? '#ffd34a' : '#fff4b0'); continue; }
        if (was < q.fall) { game.fx('spark', q.x, q.y - 0.3, 8, '#ffe070'); game.fx('dust', q.x, q.y, 4, '#e8d8a8'); R().shake(1.5); A.play('zap'); }
        if (Math.hypot(q.x - m.x, q.y - m.y) < 0.95) { things.splice(i, 1); ev && ev.n++; A.play('star'); game.fx('spark', q.x, q.y - 0.4, 10, '#ffe070'); reward(arc ? 30 : 12, q.x, q.y - 0.5); if (arc) arc.loot++; if (ev && ev.n >= ev.need) ev.done = 1; }
      } else if (q.k === 'chest') {
        if (q.t < q.fall) continue;
        if (was < q.fall) { A.play('boom'); R().shake(5); game.fx('dust', q.x, q.y, 12, '#d8c8a0'); game.fx('spark', q.x, q.y - 0.5, 6); S.freeze = 0.05; }
        if (Math.hypot(q.x - m.x, q.y - m.y) < 1.15) {
          things.splice(i, 1); const b = (arc ? 2 : 1) * (60 + Math.floor(rnd() * 9) * 10);
          A.play('fanfare'); R().shake(4); game.fx('spark', q.x, q.y - 0.6, 22, '#ffe070'); game.fx('spark', q.x, q.y - 0.6, 10, '#ffffff');
          reward(b, q.x, q.y - 0.8); game.spill(['wood', 'stone', 'iron', 'clay'][Math.floor(rnd() * 4)], 2, q.x, q.y - 0.2, 0.6);
          if (arc) arc.loot++; if (ev) ev.done = 1;
        }
      } else if (q.k === 'fly') { // 金蝴蝶：东飘西飘，你一靠近就往外躲（但躲不过冲刺）
        q.a += (rnd() - 0.5) * dt * 6;
        let ax = Math.cos(q.a) * 1.6, ay = Math.sin(q.a) * 1.1;
        const dx = q.x - m.x, dy = q.y - m.y, d = Math.hypot(dx, dy) || 0.01;
        if (d < 2.6) { ax += (dx / d) * 2.6; ay += (dy / d) * 2.0; } else if (d > 6) { ax -= (dx / d) * 2; ay -= (dy / d) * 2; }
        q.vx += (ax - q.vx) * Math.min(1, dt * 3); q.vy += (ay - q.vy) * Math.min(1, dt * 3);
        const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
        if (nx > 1 && nx < S.room.W - 1) q.x = nx; else q.a += PI;
        if (ny > 1 && ny < S.room.H - 1) q.y = ny; else q.a += PI;
        if (rnd() < dt * 6) game.fx('spark', q.x, q.y - q.z - 0.3, 1, '#ffe070');
        if (d < 0.85) { things.splice(i, 1); const b = arc ? 180 : 80; A.play('catch'); R().shake(3); game.fx('spark', q.x, q.y - 1, 18, '#ffe070'); reward(b, q.x, q.y - 1); if (arc) arc.loot++; if (ev) ev.done = 1; }
      }
    }
  }
  function updEvent(dt) {
    if (ev) { ev.t += dt; if (ev.done || ev.t > ev.dur) endEvent(); return; }
    if (!ready() || !calm()) return;
    if ((cd -= dt) > 0) return;
    if (!startEvent()) cd = 3;
  }
  // 事件进度条
  let barEl = null, barKey = '';
  function bar() {
    if (!barEl) { barEl = el('div', ''); barEl.id = 'pacebar'; $('hud').append(barEl); }
    if (!ev || ev.done) { if (barKey) { barKey = ''; barEl.className = ''; } return; }
    const left = Math.max(0, Math.ceil(ev.dur - ev.t)), name = { stars: '流星雨', chest: '宝箱', fly: '金色蝴蝶', rush: '限时挑战' }[ev.k];
    const key = ev.k + ev.n + '/' + left;
    if (key === barKey) return; barKey = key;
    const fill = el('b'); fill.style.width = Math.round((1 - ev.t / ev.dur) * 100) + '%';
    barEl.replaceChildren(icon(ev.k === 'rush' ? 'ui_bolt' : ev.k === 'chest' ? 'ui_coin' : 'ui_timer', 'sm'), el('span', '', [BI.plain(name) + (ev.need > 1 ? ' ' + ev.n + '/' + ev.need : '')]), el('i', '', [fill]), el('span', 'sec', [left + (en() ? 's' : ' 秒')]));
    barEl.className = 'on' + (left <= 3 ? ' hurry' : '');
  }

  /* ================= 画 ================= */
  P.draw = function (push, list, halos, lights, clock) {
    const dark = S.dark || 0;
    for (const q of things) {
      if (q.t < 0) continue;
      if (q.k === 'star') {
        if (q.t < q.fall) { const k = q.t / q.fall, x = q.x + (1 - k) * 4, y = q.y - (1 - k) * 7.5; push(SPR.star, x * T - 5, y * T - 10, q.y * T + 40); halos.push([x * T, y * T - 5, 12, '255,226,120', 0.9, 1]); continue; }
        const b = Math.round(Math.sin(clock * 4 + q.x) * 1.5);
        push(G.misc.shadow, q.x * T - 8, q.y * T - 5, q.y * T - 1, 0.6); push(SPR.star, q.x * T - 5, q.y * T - 13 + b, q.y * T);
        halos.push([q.x * T, q.y * T - 8 + b, 10 + Math.sin(clock * 6 + q.y) * 2, '255,226,120', 0.75, 1]);
        if (dark > 0.3) lights.push([q.x * T, q.y * T - 6, 26, '255,226,120', 0.7, 0.8, 0]);
      } else if (q.k === 'chest') {
        const k = Math.min(1, q.t / q.fall), z = (1 - k * k) * 9 * T, X = q.x * T, Y = q.y * T;
        push(G.misc.shadow, X - 8, Y - 5, Y - 1, 0.4 + 0.6 * k);
        const sq = q.t > q.fall && q.t < q.fall + 0.18 ? 1 : 0; // 落地压扁一下
        list.push({ s: SPR.chest, x: X - 9, y: Y - 15 - z + sq * 2, z: Y, sc: sq ? 1.12 : 0 });
        if (k >= 1) list.push({ z: Y - 2, fn: (g, cx, cy) => { const a = 0.22 + 0.1 * Math.sin(clock * 5), gr = g.createLinearGradient(0, Y - 70 - cy, 0, Y - cy); gr.addColorStop(0, 'rgba(255,230,140,0)'); gr.addColorStop(1, 'rgba(255,230,140,' + a.toFixed(3) + ')'); g.fillStyle = gr; g.fillRect(Math.round(X - 6 - cx), Math.round(Y - 70 - cy), 12, 66); } });
        halos.push([X, Y - 8, 16, '255,220,120', 0.6, 1]);
      } else if (q.k === 'fly') {
        const X = q.x * T, Y = q.y * T, b = Math.sin(clock * 5 + q.x) * 3, f = Math.floor(clock * 12) % 2;
        push(G.misc.shadow, X - 8, Y - 5, Y - 1, 0.45); push(SPR.fly[f], X - 6, Y - q.z * T - 8 + b, Y + 8);
        halos.push([X, Y - q.z * T - 4 + b, 12, '255,220,90', 0.85, 1]);
      }
    }
  };
  // 头顶的连击数、事件目标的指向箭头（高清文字层）
  P.overlay = function (og, text, cx, cy, z, clock, fs) {
    const m = S.me;
    if (combo >= 2 && comboT > 0 && !S.room.interior) {
      const X = (m.x * T - cx) * z + 18 * z, Y = (m.y * T - cy - 30) * z, k = 1 + 0.45 * pop;
      const col = combo >= 20 ? '#ff6f92' : combo >= 10 ? '#ff9a5a' : combo >= 5 ? '#ffd34a' : '#fff8d0';
      text('×' + combo, X, Y, col, fs * 1.7 * k, 1);
      const w = 30 * Math.max(1, z / 3), h = Math.max(3, z);
      og.fillStyle = 'rgba(50,34,30,.85)'; og.fillRect(Math.round(X - w / 2) - 1, Math.round(Y + 5) - 1, w + 2, h + 2);
      og.fillStyle = col; og.fillRect(Math.round(X - w / 2), Math.round(Y + 5), Math.round(w * comboT / WIN), h);
    }
    // 箭头：指向最近的一个事件目标（在屏幕外或者离得远时）
    if (things.length && !S.room.interior && !U.blocking()) {
      let best = null, bd = 1e9; for (const q of things) { if (q.t < 0) continue; const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; best = q; } }
      if (best && bd > 3) {
        const dx = best.x - m.x, dy = best.y - m.y, ux = dx / bd, uy = dy / bd, R0 = 40 * z / 3 + 24 + Math.sin(clock * 6) * 3, X = (m.x * T - cx) * z + ux * R0, Y = (m.y * T - 12 - cy) * z + uy * R0, k = Math.max(7, z * 3);
        og.save(); og.translate(X, Y); og.rotate(Math.atan2(uy, ux)); og.globalAlpha = Math.min(1, (bd - 3) / 2);
        og.beginPath(); og.moveTo(k * 1.25, 0); og.lineTo(-k * 0.8, -k); og.lineTo(-k * 0.35, 0); og.lineTo(-k * 0.8, k); og.closePath();
        og.lineWidth = 3; og.strokeStyle = 'rgba(50,34,30,0.9)'; og.stroke(); og.fillStyle = '#ff9ab2'; og.fill(); og.restore(); og.globalAlpha = 1;
      }
    }
  };

  /* ================= 3 分钟冲分 ================= */
  let arc = null, arcEl = null, arcKey = '';
  P.arcade = () => arc;
  const LEN = 180;
  const RANKS = [[22000, 'S'], [14000, 'A'], [8000, 'B'], [0, 'C']]; // 按自动试玩定的：只站桩打、不收编，大约 1 万分
  P.startArcade = function (daily) {
    N.arcade = true; N.docs = {};
    const look = [Math.floor(rnd() * G.SKINS.length), Math.floor(rnd() * G.HAIRS.length), Math.floor(rnd() * G.STYLES.length), Math.floor(rnd() * G.CLOTHES.length), Math.floor(rnd() * G.PANTS.length), 0, Math.floor(rnd() * G.OUTFITS.length)];
    const s = game.newSave(BI.plain('冲分选手'), look);
    s.intro = 1; s.seenHelp = 1; s.inv = s.inv.map(() => null); s.tools = {};
    D.TOOL_IDS.forEach((id) => (s.tools[id] = { lv: 1, d: D.TOOLS[id].dur[1] }));
    arc = { left: LEN, t: 0, score: 0, hits: 0, best: 0, loot: 0, ended: false, sec: -1, daily: !!daily };
    document.body.classList.add('arcade'); A.fast = true;
    combo = 0; comboT = 0; things.length = 0; ev = null; cd = 8;
    game.start(s);
    banner(daily ? '每日挑战' : '3 分钟外星围城', daily ? '今天的波次和能力卡大家都一样' : '外星人从海滩登陆，守住飞船舱', 'won');
    arcHud();
  };
  function arcTick(dt, blocking) {
    if (arc.ended) return;
    arc.t += dt;
    const x = X();
    if (x && !S.save.ufo && arc.t > 0.6 && x.debug && !x.crashing()) x.debug.crashNow(); // 一开局就砸下来
    const u = S.save.ufo;
    if (u && !u.met) { u.met = 1; u.got = 2; u.parts = []; S.save.gmode = 1; game.touch(); U.hud(); if (x && x.ui) x.ui(); setTimeout(() => banner('外星手套到手！', '举起树和石头扔出去，砸出连锁', 'won'), 900); }
    if (!blocking) arc.left -= dt;
    const sec = Math.ceil(arc.left);
    if (sec !== arc.sec) { arc.sec = sec; if (sec <= 10 && sec > 0) A.play('tick'); if (sec === 10) banner('最后 10 秒！', null, 'warn'); }
    if (arc.left <= 0) endArcade();
  }
  function arcHud() {
    if (!arc) return;
    if (!arcEl) { arcEl = el('div', ''); arcEl.id = 'arcbar'; $('hud').append(arcEl); }
    const left = Math.max(0, Math.ceil(arc.left)), key = left + '|' + arc.score;
    if (key === arcKey) return; arcKey = key;
    arcEl.replaceChildren(icon('ui_timer', 'sm'), el('b', 'atime', [Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')]), el('i', 'hsep'), el('span', 'alab', ['得分']), el('b', 'ascore', [arc.score.toLocaleString()]));
    arcEl.classList.toggle('hurry', left <= 10);
  }
  function endArcade() {
    arc.ended = true; arc.left = 0; arcHud();
    S.started = false; S.keys = {}; A.fast = false; game.release && game.release();
    A.play('fanfare');
    const kb = arc.daily ? KDAY + W.time().day : KBEST;
    let best = 0; try { best = +localStorage.getItem(kb) || 0; } catch (e) {}
    const isNew = arc.score > best; if (isNew) { best = arc.score; try { localStorage.setItem(kb, String(best)); } catch (e) {} }
    const zs = BI.Z && BI.Z.arcStats && BI.Z.arcStats();
    const rank = RANKS.find((r) => arc.score >= r[0])[1];
    const again = el('button', 'btn pri big', ['再来一局']), back = el('button', 'btn', ['回到标题']);
    again.onclick = () => { A.play('ui'); try { sessionStorage.setItem(KGO, arc.daily ? 'd' : '1'); } catch (e) {} location.reload(); };
    back.onclick = () => { A.play('ui'); location.reload(); };
    const box = el('div', 'win arcwin', [el('div', 'wtitle', [arc.lost ? '基地被毁！' : '时间到！']),
      el('div', 'arcrow', [el('div', 'arcscore', [el('small', '', ['得分']), el('b', '', [arc.score.toLocaleString()])]), el('div', 'arcrank r' + rank, [el('small', '', ['评价']), el('b', '', [rank])])]),
      arc.daily ? el('div', 'arcstat', ['每日挑战']) : null,
      zs ? el('div', 'arcstat', ['击倒 ' + zs.kills + ' · 收编 ' + zs.tamed + ' · 等级 ' + zs.lv]) : null,
      el('div', 'arcstat', ['动手 ' + arc.hits + ' 下 · 最高连击 ×' + arc.best]), arc.loot ? el('div', 'arcstat', ['找到 ' + arc.loot + ' 件宝贝']) : null,
      el('div', 'arcbest' + (isNew ? ' isnew' : ''), [isNew ? '新纪录！' : el('span', '', [BI.plain('最高纪录') + ' ' + best.toLocaleString()])]),
      el('div', 'brow', [again, back])]);
    const ov = el('div', '', [box]); ov.id = 'arcres'; document.body.append(ov);
  }

  /* ================= 每帧 ================= */
  P.frame = function (dt) {
    if (!S.started || !S.save) return;
    const blocking = U.blocking();
    if (comboT > 0 && !blocking) { comboT -= dt; if (comboT <= 0) endCombo(); }
    pop = Math.max(0, pop - dt * 5);
    if (arc) { arcTick(dt, blocking); arcHud(); if (arc.ended) return; }
    if (blocking || !out()) return;
    updThings(dt); updEvent(dt); bar();
  };

  /* ================= 标题画面上的按钮 ================= */
  const title0 = U.title;
  U.title = function (save, relook) {
    title0(save, relook);
    if (relook) return;
    let go = ''; try { go = sessionStorage.getItem(KGO) || ''; sessionStorage.removeItem(KGO); } catch (e) {}
    if (go) { U.closeTitle(); P.startArcade(go === 'd'); return; }
    const card = document.querySelector('#title .tcard'); if (!card) return;
    let best = 0; try { best = +localStorage.getItem(KBEST) || 0; } catch (e) {}
    const b = el('button', 'btn arcbtn', [icon('ui_alien', 'sm'), el('span', '', ['3 分钟外星围城']), best ? el('small', '', [BI.plain('最高纪录') + ' ' + best.toLocaleString()]) : null]);
    b.onclick = () => { A.init(); A.play('ui'); U.closeTitle(); P.startArcade(); };
    let dbest = 0; try { dbest = +localStorage.getItem(KDAY + W.time().day) || 0; } catch (e) {}
    const d = el('button', 'btn arcbtn day', [icon('ui_timer', 'sm'), el('span', '', ['每日挑战']), dbest ? el('small', '', [BI.plain('最高纪录') + ' ' + dbest.toLocaleString()]) : null]);
    d.onclick = () => { A.init(); A.play('ui'); U.closeTitle(); P.startArcade(true); };
    const rows = card.querySelectorAll('.brow'), row = rows[rows.length - 1];
    const wrap = el('div', 'brow arcrow0', [b, d]);
    if (row) row.after(wrap); else card.append(wrap);
  };
})();
