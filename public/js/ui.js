/* 莓果岛 — 界面 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, N = BI.N, S = BI.S;
  const U = (BI.U = {});
  const game = () => BI.game;
  const $ = (id) => document.getElementById(id);
  const item = (id) => D.ITEMS[id];
  // 小型 DOM 构造器（所有文本都走 textContent）
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (k === 'class') e.className = v; else if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]);
      else if (k === 'style') e.style.cssText = v; else if (v != null && v !== false) e.setAttribute(k, k === 'placeholder' || k === 'title' ? BI.plain(v) : v);
    }
    for (const c of kids.flat(9)) if (c != null && c !== false) { if (c.nodeType) e.append(c); else if (typeof c === 'string' && tag !== 'kbd') e.append(...BI.rich(c)); else e.append(document.createTextNode(String(c))); }
    return e;
  }
  const tx = (s) => BI.plain(s);
  const ic = (id, cls) => h('img', { class: 'ic ' + (cls || ''), src: G.iconURL(id), alt: '', draggable: 'false' });
  const btn = (text, fn, cls, dis, snd) => h('button', { class: 'btn ' + (cls || ''), disabled: dis ? '' : null, on: { click: (e) => { e.stopPropagation(); if (snd !== 0 && cls !== 'x') A.play('ui'); fn(e); } } }, text);
  const coin = (n) => h('span', { class: 'coin' }, ic('ui_coin', 'sm'), String(n));
  const spr = (c, cls) => h('img', { class: 'spr ' + (cls || ''), src: G.url(c), alt: '', draggable: 'false' });

  let modal = null, dlg = null, titleOn = true, clockT = 0, promptT = 0, lastPrompt = null;
  U.blocking = () => !!(modal || dlg || titleOn);
  U.closeTitle = () => { titleOn = false; const box = $('title'); box.style.display = 'none'; box.replaceChildren(); };

  /* ---------- 初始化 ---------- */
  U.init = function () {
    const hb = $('hotbar'), first = !U._inited; U._inited = 1;
    document.body.classList.toggle('en', BI.lang === 'en'); document.documentElement.lang = BI.lang === 'en' ? 'en' : 'zh-CN';
    hb.replaceChildren(); goalKey = null; clockKey = ''; lastPrompt = null; beltKey = ''; actKey = '';
    for (let i = 0; i < D.HOT; i++) hb.append(h('div', { class: 'slot', 'data-i': i, on: { click: () => { A.play('sel', { dir: Math.sign(i - S.save.sel) }); game().select(i); } } }, h('span', { class: 'key' }, i + 1)));
    // 像素边框交给 CSS：--f-paper、--f-btn……（见 style.css 里的 .fr）
    for (const k of G.FRAMES) document.documentElement.style.setProperty('--f-' + k, `url(${G.frame(k)})`);
    for (const k of G.DISCS) document.documentElement.style.setProperty('--d-' + k, `url(${G.disc(k)})`);
    const tb = (icon, label, fn) => btn([ic(icon), h('small', null, label)], fn, 'sq');
    $('topbtns').replaceChildren(tb('ui_bag', '背包', () => U.toggle('inv')), tb('ui_book', '手册', () => U.open('book')), tb('ui_home', '回家', () => game().goHome()), tb('ui_map', '地图', () => U.open('map')), tb('ui_gear', '设置', () => U.open('settings')), tb('ui_menu', '菜单', () => U.toggle('menu')));
    const tips = ['背包 (I)', '手册 (B)', '回家 (H)', '地图 (M)', '设置', '菜单'];
    if (!first) return;
    // 目标卡：点一下展开 / 收起说明（展开时再点「去公告板」能直接打开）
    $('guide').addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.ggo')) return; goalOpen = !goalOpen; goalKey = null; A.play('ui', { em: 'subtle' }); U.hud(); });
    $('belt').addEventListener('click', (e) => { const el = e.target.closest && e.target.closest('.bt'); if (!el) return; A.play('ui', { em: 'subtle' }); U.toast(beltTip(el.dataset.id)); });
    $('daily').addEventListener('click', () => { A.play('ui'); state.bookTab = 3; U.open('book'); });
    $('wolf').addEventListener('click', () => U.open('map'));
    // 点一下画面：对话时翻页，平时走过去 / 互动
    const app = $('app'), pad = $('pad'), nub = $('nub');
    let pid = null, ox = 0, oy = 0;
    const tapWorld = (e) => { const R = BI.R; game().tapAt((e.clientX / R.zoom + R.cx) / 16, (e.clientY / R.zoom + R.cy) / 16); };
    let fl = null; // 浮动摇杆：{ id, x, y, t, moved }
    app.addEventListener('pointerdown', (e) => {
      if (e.target !== app || !S.started) return;
      if (dlg) { advance(); return; }
      if (U.blocking()) return;
      if (document.body.classList.contains('touch') && e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.55 && e.clientY > innerHeight * 0.3 && pid == null) {
        fl = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, ev: e };
        try { app.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }
      if (e.pointerType === 'mouse' && e.button === 0 && game().inCombat && game().inCombat()) { // 打架时左键 = 朝鼠标方向打
        const R = BI.R, wx = (e.clientX / R.zoom + R.cx) / 16, wy = (e.clientY / R.zoom + R.cy) / 16, m = S.me, dx = wx - m.x, dy = wy - (m.y - 0.5);
        m.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; game().press('atk'); game().release(); return;
      }
      tapWorld(e);
    });
    app.addEventListener('pointermove', (e) => {
      if (!fl || e.pointerId !== fl.id) return;
      if (!fl.moved && Math.hypot(e.clientX - fl.x, e.clientY - fl.y) > 10) { fl.moved = true; pid = fl.id; ox = fl.x; oy = fl.y; pad.style.left = ox - 66 + 'px'; pad.style.top = oy - 66 + 'px'; pad.classList.add('on'); S.auto = null; }
      if (fl.moved) setJoy(e);
    });
    const flEnd = (e) => { if (!fl || e.pointerId !== fl.id) return; const f = fl; fl = null; if (f.moved) { pid = null; S.joy.x = S.joy.y = 0; nub.style.transform = ''; pad.classList.remove('on'); pad.style.left = pad.style.top = ''; } else if (e.type === 'pointerup' && performance.now() - f.t < 450) tapWorld(f.ev); };
    app.addEventListener('pointerup', flEnd); app.addEventListener('pointercancel', flEnd);
    [...$('topbtns').children].forEach((b, i) => (b.title = BI.plain(tips[i])));
    // 触屏（摇杆本身在上面的浮动摇杆里出现）
    const setJoy = (e) => { const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), m = 44, k = d > m ? m / d : 1; nub.style.transform = `translate(${dx * k}px,${dy * k}px)`; S.joy.x = d < 8 ? 0 : (dx * k) / m; S.joy.y = d < 8 ? 0 : (dy * k) / m; };
    pad.addEventListener('pointerdown', (e) => { pid = e.pointerId; pad.setPointerCapture(pid); const r = pad.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; setJoy(e); e.preventDefault(); });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === pid) setJoy(e); });
    const end = (e) => { if (e.pointerId === pid) { pid = null; S.joy.x = S.joy.y = 0; nub.style.transform = ''; } };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    // 一个大行动键：按下 = 做面前该做的事；按住 = 连着砍 / 敲 / 浇；长按自己摆的东西 = 收起来
    let aid = null;
    $('btnA').addEventListener('pointerdown', (e) => { e.preventDefault(); aid = e.pointerId; try { $('btnA').setPointerCapture(aid); } catch (_) {} game().press(); });
    for (const ev of ['pointerup', 'pointercancel']) $('btnA').addEventListener(ev, (e) => { if (e.pointerId === aid) { aid = null; game().release(); } });
    let xid = null; const xb = $('btnX');
    if (xb) { xb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); xid = e.pointerId; try { xb.setPointerCapture(xid); } catch (_) {} game().press('atk'); }); for (const ev of ['pointerup', 'pointercancel']) xb.addEventListener(ev, (e) => { if (e.pointerId === xid) { xid = null; game().release(); } }); }
    const bd = $('btnD'); if (bd) { bd.replaceChildren(h('b', null, '»'), h('small', null, '冲刺')); bd.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); game().dash(); }); }
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse) document.body.classList.add('touch');
    window.addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
    $('modal').addEventListener('click', (e) => { if (e.target === $('modal') && modal && !modal.sticky) U.close(); });
    document.addEventListener('contextmenu', (e) => { if (S.started) e.preventDefault(); });
  };

  /* ---------- HUD ---------- */
  U.hud = function () {
    if (!S.save) return;
    const s = S.save;
    if (shownCoins == null) { shownCoins = s.coins; $('coins').replaceChildren(coin(s.coins.toLocaleString())); }
    else if (s.coins !== coinGoal) { const el = $('coins'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); if (Math.abs(s.coins - coinGoal) >= 100) A.play('count', { dir: s.coins > coinGoal ? 1 : -1, dur: 0.55 }); }
    coinGoal = s.coins;
    [...$('hotbar').children].forEach((el, i) => {
      const it = s.inv[i];
      el.classList.toggle('sel', i === s.sel); el.classList.toggle('has', !!it);
      const n = it ? it.id + ':' + it.n : '', was = slotWas[i]; slotWas[i] = n; // 东西进了这一格：图标弹一下
      if (n !== was || !el.querySelector('.ic') !== !it) { // 只在这一格的东西变了时才重画（打怪时每一下都会刷新 HUD）
        [...el.querySelectorAll('.ic,.cnt')].forEach((x) => x.remove());
        if (it) { el.append(ic(it.id)); if (it.n > 1) el.append(h('span', { class: 'cnt' }, it.n)); }
      }
      if (was != null && it && n !== was && (!was || was.split(':')[0] !== it.id || +was.split(':')[1] < it.n)) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    });
    const dl = game().daily(), dp = $('daily');
    dp.style.display = W.has('board') ? '' : 'none'; // 公告板立起来以后才有每日清单
    { // 清单小卡：直接写出下一件要做的事和进度，不再是三个看不懂的小方块
      const nx = dl.tasks.find((q) => !q.done), dk = dl.n + '|' + (nx ? nx.label + nx.cur : '') + '|' + BI.lang;
      if (dk !== dailyKey) { dailyKey = dk; dp.replaceChildren(ic('ui_list', 'sm'), h('b', { class: 'dn' }, dl.n + '/3'), nx ? h('span', { class: 'dt' }, nx.label) : h('span', { class: 'dt' }, '今天的清单全部完成！'), nx ? h('span', { class: 'dc' }, nx.cur + '/' + nx.goal) : null); }
      dp.classList.toggle('done', dl.all);
    }
    wolfPill();
    // 目标卡：只有一行建议；点一下展开说明（开荒时是剧情的下一步，之后是新手引导和正在攒材料的建设项目）
    const sg = game().storyGoal(), costs = (pj) => h('span', { class: 'costs' }, pj.cost.map((c) => h('span', { class: 'cost' + (c.have >= c.n ? ' ok' : '') }, c.k === 'coins' ? [ic('ui_coin', 'sm'), c.n.toLocaleString()] : [ic(c.k, 'sm'), Math.min(c.have, c.n) + '/' + c.n])));
    const gd = !sg && D.GUIDE.find(([k]) => !game().statVal(k));
    const pj = game().projects().filter((o) => (sg ? o.p.id === 'pier' && sg.go === 'board' : true) && (o.st === 'ok' || o.st === 'lack')).sort((a, b) => (a.st === 'ok' ? 0 : 1) - (b.st === 'ok' ? 0 : 1))[0];
    const line = sg ? sg.t : gd ? gd[1] : pj ? (pj.st === 'ok' ? '材料齐了！去公告板建' + pj.p.n : '攒材料：' + pj.p.n) : '';
    const more = sg ? sg.more : gd && pj ? '再看看：' + pj.p.n : '';
    const key = goalOpen + '|' + line + '|' + more + '|' + (pj ? pj.p.id + pj.st + pj.cost.map((c) => Math.min(c.have, c.n)).join(',') : '');
    if (key !== goalKey) {
      goalKey = key; const g = $('guide');
      g.classList.toggle('open', goalOpen);
      g.replaceChildren(...(line ? [h('div', { class: 'grow1 gone' }, ic(sg ? 'ui_book' : 'ui_bulb', 'sm'), h('span', null, line), h('i', { class: 'gmore' }, goalOpen ? '▴' : '▾'))] : []),
        ...(goalOpen && line ? [more && h('div', { class: 'gdet' }, more), pj && h('div', { class: 'grow1 pj' + (pj.st === 'ok' ? ' ok' : '') }, ic('ui_hammer', 'sm'), h('b', null, pj.p.n), costs(pj)),
          W.has('board') && pj && h('button', { class: 'btn sm ggo', on: { click: (e) => { e.stopPropagation(); A.play('ui'); U.open('board', 0); } } }, '去公告板看看')].filter(Boolean) : []));
      g.style.display = line ? '' : 'none';
    }
    renderBelt();
    const it = s.inv[s.sel];
    $('held').textContent = tx(it ? item(it.id).n : '空手');
    if (modal && modal.refresh) modal.refresh();
  };
  const WICON = { clear: '☀️', cloud: '☁️', rain: '🌧️', snow: '❄️' };
  const slotWas = [];
  let atkKey = '', dailyKey = '', shownCoins = null, coinGoal = 0, lastDlgClose = 0, goalKey = null, goalOpen = false, clockKey = '', beltKey = '', actKey = '';
  // 工具腰带：五个小图标（没有的变暗）、档位小点、耐久细条；钝了的条变红、图标上一个小感叹号
  function beltTip(id) {
    const g = game(), tl = g.tool(id);
    if (!tl) return '还没有' + item(id).n + '——' + D.TOOLS[id].from + '。';
    return g.toolName(id) + ' · 耐久 ' + tl.d + '/' + g.toolMax(id) + (tl.d <= 0 ? ' · 钝了，到工作台修理' : '');
  }
  function renderBelt() {
    const g = game(), key = D.TOOL_IDS.map((id) => { const tl = g.tool(id); return tl ? tl.lv + ':' + Math.ceil((tl.d / g.toolMax(id)) * 12) : '-'; }).join();
    if (key === beltKey) return; beltKey = key;
    $('belt').replaceChildren(...D.TOOL_IDS.map((id) => {
      const tl = g.tool(id), k = tl ? tl.d / g.toolMax(id) : 0, dull = tl && tl.d <= 0;
      return h('span', { class: 'bt' + (tl ? '' : ' off') + (dull ? ' dull' : k <= 0.2 && tl ? ' low' : ''), 'data-id': id, title: beltTip(id) }, ic(id),
        tl && h('i', { class: 'pips' }, [0, 1, 2].map((n) => h('b', { class: n <= tl.lv ? 'on' : '' }))),
        tl && h('i', { class: 'bar' }, h('b', { style: 'width:' + Math.max(dull ? 100 : 6, Math.round(k * 100)) + '%' })), dull && h('i', { class: 'warn' }, '!'));
    }));
  }
  function wolfPill() {
    const fc = BI.M.forecast(), wp = $('wolf');
    wp.className = 'pill' + (fc ? ' on' : '') + (fc && fc.k === 'raid' ? ' raid' : '');
    const txt = fc ? (fc.k === 'raid' ? (fc.waves > 1 ? '第 ' + fc.wave + '/' + fc.waves + ' 波 · 狼 ×' + fc.n : '狼群来袭 ×' + fc.n) : fc.k === 'pest' ? (fc.kind === 'crow' ? '乌鸦偷菜 ×' : '野猪偷菜 ×') + fc.n : '今晚有狼') : '';
    wp.classList.toggle('raid', !!fc && fc.k !== 'tonight');
    if (wp.dataset.t !== txt) { wp.dataset.t = txt; wp.replaceChildren(...(fc ? [ic(fc.k === 'pest' ? (fc.kind === 'crow' ? 'ui_crow' : 'ui_boar') : 'ui_wolf', 'sm'), ...BI.rich(txt)] : [])); }
  }
  let wolfT = 0;
  U.area = function (name) { areaT = performance.now() + 2600; const el = $('area'); el.textContent = '— ' + tx(name) + ' —'; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); };
  U.tick = function (dt) {
    clockT -= dt; promptT -= dt;
    if ((wolfT -= dt) < 0) { wolfT = 2; wolfPill(); }
    if (shownCoins != null && shownCoins !== coinGoal) { // 莓币数字滚动
      const d = coinGoal - shownCoins, st = Math.max(1, Math.abs(d) * Math.min(1, dt * 9));
      shownCoins = Math.abs(d) <= st ? coinGoal : Math.round(shownCoins + Math.sign(d) * st);
      $('coins').replaceChildren(coin(shownCoins.toLocaleString()));
    }
    if (clockT <= 0) {
      clockT = 0.5; const t = S.t, hh = Math.floor(t.hour), mm = Math.floor((t.min % 60) / 10) * 10;
      const wi = S.weather === 'clear' ? (t.hour >= 19 || t.hour < 5 ? 'ui_moon' : 'ui_sun') : { cloud: 'ui_cloud', rain: 'ui_rain', snow: 'ui_snow' }[S.weather] || 'ui_cloud';
      const ck = [wi, t.year, t.season, t.dos, hh, mm].join();
      if (ck !== clockKey) { clockKey = ck; $('clock').replaceChildren(ic(wi), h('div', { class: 'cdate' }, h('small', null, `第${t.year}年`), h('span', { class: 'sea s' + t.season }, D.SEASONS[t.season] + ' ' + t.dos + '日')), h('b', { class: 'ctime' }, String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'))); }
    }
    if (promptT <= 0) {
      promptT = 0.12; const a = U.blocking() ? null : game().smartInfo(); U.lastAct = a;
      const p = a && a.label ? a.label + (a.hint ? ' · 长按收起' : '') : '';
      if (p !== lastPrompt) { lastPrompt = p; $('prompt').replaceChildren(h('kbd', null, 'Space'), ...BI.rich(p || '')); $('prompt').style.opacity = p ? 1 : 0; }
      // 行动键上：要做的事的小图标 + 两三个字
      const dim = !!(a && (a.dim || a.bad)), short = a && (a.label || a.want) ? tx((a.label || a.want).replace(/（.*?）/g, '')) : '', lbl = !short ? '' : BI.lang === 'zh' ? (short.length <= 6 ? short : short.slice(0, 5) + '…') : short.length <= 15 ? short : short.slice(0, 14) + '…';
      const ak = (a ? a.icon : '') + '|' + lbl + '|' + dim;
      if (ak !== actKey) { actKey = ak; const b = $('btnA'); b.replaceChildren(ic(a && a.icon ? a.icon : 'ui_hand'), h('small', null, lbl || '·')); b.classList.toggle('idle', !lbl); b.classList.toggle('dim', dim); }
      // 攻击键：图标跟着要打的东西变（拳头 / 斧头 / 铲子）
      const xb = $('btnX');
      if (xb && document.body.classList.contains('touch')) { const x = U.blocking() ? null : game().pickAct('atk'), xk = (x ? x.icon + (x.air ? '' : '!') : '') + BI.lang; if (xk !== atkKey) { atkKey = xk; xb.replaceChildren(ic(x && x.icon ? x.icon : 'cd_fist'), h('small', null, x && !x.air ? tx(x.label.replace(/（.*?）/g, '')).slice(0, BI.lang === 'zh' ? 4 : 9) : '攻击')); xb.classList.toggle('live', !!(x && !x.air)); } }
    }
    if (dlg && dlg.i < dlg.text.length) {
      dlg.acc += dt * 38;
      while (dlg.acc >= 1 && dlg.i < dlg.text.length) { dlg.acc -= 1; dlg.i++; if (dlg.i % 3 === 0) A.play('talk', dlg.pitch); }
      dlg.textEl.textContent = dlg.text.slice(0, dlg.i);
      if (dlg.i >= dlg.text.length) showOpts();
    }
  };
  U.toast = function (text) {
    const el = h('div', { class: 'toast' }, text), tb = $('toasts'), key = el.textContent;
    for (const o of [...tb.children]) if (o.textContent === key) o.remove(); // 同一句不叠两遍
    tb.append(el);
    const max = innerWidth < 700 || innerHeight < 500 ? 2 : 3;
    while (tb.children.length > max) tb.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 2800); setTimeout(() => el.remove(), 3300);
    U.lanes();
  };
  // 电影字幕：屏幕上方一句一句淡入淡出，不挡操作
  U.caption = function (lines) {
    let box = $('caption'); if (!box) { box = h('div', { id: 'caption' }); document.body.append(box); }
    lines.forEach((t, i) => setTimeout(() => { const el = h('div', { class: 'cap' }, t); box.replaceChildren(el); U.lanes(); setTimeout(() => el.classList.add('out'), 2900); setTimeout(() => { el.remove(); U.lanes(); }, 3400); }, i * 3300));
  };
  // 通知排队：地名 → 大横幅 → 字幕 → 小提示，从上往下各占一行，谁也不压谁
  let areaT = 0;
  U.lanes = function () {
    const vw = innerWidth, vh = innerHeight, rect = (id) => { const e = $(id); return e && e.offsetParent ? e.getBoundingClientRect() : null; };
    const tl = rect('tl'), bt = rect('bottom');
    let L = tl ? tl.right + 10 : 10, R = vw - 10;
    for (const id of ['topbtns', 'pets', 'glove', 'abtn']) { const r = rect(id); if (r && r.width && r.top < vh * 0.5 && r.left > vw * 0.4) R = Math.min(R, r.left - 10); }
    let y, w, cx = vw / 2;
    if (vw >= 700 && vw - 2 * L >= 380) { y = 64; w = Math.min(540, vw - 2 * L); }          // 电脑：正上方居中
    else if ((vh < 500 && R - L >= 160) || (vw >= 700 && R - L >= 300)) { y = vh < 500 ? 10 : 64; w = Math.min(540, R - L); cx = (L + R) / 2; } // 横屏/窄电脑：左右按钮中间的空档
    else { y = tl ? tl.bottom + 8 : 64; w = Math.min(vw * 0.94, 540); }                    // 竖屏：目标卡片下面
    const limit = Math.min(bt ? bt.top - 6 : vh - 90, vw < 700 && vh >= 500 ? vh * 0.66 : vh) ;
    const cb = $('combo'), cap = $('caption'), ar = $('area'), tb = $('toasts');
    const items = [[ar, performance.now() < areaT], [cb, !!cb && cb.classList.contains('on')], [cap, !!cap && cap.childElementCount > 0], [tb, tb.childElementCount > 0]];
    const place = () => {
      let yy = y;
      for (const [el, on] of items) {
        if (!el) continue;
        el.style.left = Math.round(cx) + 'px'; el.style.maxWidth = Math.round(w) + 'px'; if (el === tb) el.style.width = Math.round(w) + 'px';
        if (!on) continue;
        el.style.top = Math.round(yy) + 'px'; yy += el.offsetHeight + 6;
      }
      return yy;
    };
    let end = place();
    while (end > limit && tb.childElementCount > 1) { tb.firstChild.remove(); end = place(); } // 放不下：先丢旧提示
    if (cap) { cap.style.visibility = ''; if (end > limit && items[2][1]) { items[2][1] = false; cap.style.visibility = 'hidden'; end = place(); } }
  };
  setInterval(() => { if ($('toasts')) U.lanes(); }, 150);
  U.catchPopup = function (id, isNew, kind) {
    const d = item(id), sp = d.sp;
    const el = h('div', { class: 'catch' }, ic(id, 'big'),
      h('div', null, h('div', { class: 'ct' }, (kind === 'fish' ? '钓到了' : '抓到了') + d.n + '！', isNew && h('span', { class: 'new' }, '新发现')),
        h('div', { class: 'cs' }, (kind === 'fish' ? D.WATERNAME[sp.where] : D.BUGKIND[sp.kind]) + ' · 价值 ' + d.p + ' ' + D.COIN + (isNew ? ' · 可以捐给博物馆' : ''))));
    $('catchbox').replaceChildren(el);
    setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3000);
  };

  /* ---------- 对话 ---------- */
  U.dialog = function (o) {
    const box = $('dialog');
    dlg = { text: tx(o.text), i: 0, acc: 0, options: o.options || [], onClose: o.onClose, pitch: (o.npc && o.npc.pitch) || 1, sel: 0 };
    const por = o.npc ? h('img', { class: 'por', src: G.portrait(G.npcOpts(o.npc)), alt: '' }) : o.icon ? ic(o.icon, 'por') : null;
    dlg.textEl = h('div', { class: 'dtext' });
    dlg.optEl = h('div', { class: 'dopts' });
    box.replaceChildren(h('div', { class: 'dbox' + (performance.now() - lastDlgClose > 90 ? ' in' : ''), on: { click: () => advance() } }, h('div', { class: 'dname' }, o.name || ''), h('div', { class: 'drow' }, por, dlg.textEl), dlg.optEl));
    box.style.display = 'flex';
  };
  // 连着说几句话（开场白、居民上岛……），右上角可以一下子跳过
  U.story = function (lines, o, done) {
    o = o || {}; let i = 0;
    const next = () => {
      if (i >= lines.length) { if (done) done(); return; }
      const last = i === lines.length - 1;
      U.dialog({ npc: o.npc, name: o.name, icon: o.icon, text: lines[i++], onClose: next });
      if (o.por) $('dialog').querySelector('.drow').prepend(h('img', { class: 'por', src: o.por, alt: '' }));
      if (!last) $('dialog').querySelector('.dbox').append(h('button', { class: 'btn sm dskip', on: { click: (e) => { e.stopPropagation(); A.play('ui'); i = lines.length; dlg.onClose = null; choose(-1); if (done) done(); } } }, '跳过'));
    };
    next();
  };
  U.closeDialog = () => { if (dlg) { dlg = null; $('dialog').style.display = 'none'; } };
  function showOpts() {
    if (!dlg) return;
    if (!dlg.options.length) { dlg.optEl.replaceChildren(h('div', { class: 'dmore' }, '▼')); return; }
    dlg.optEl.replaceChildren(...dlg.options.map((op, i) => h('button', { class: 'btn dopt' + (i === dlg.sel ? ' hi' : ''), on: { click: (e) => { e.stopPropagation(); choose(i); } } }, op.t)));
  }
  function advance() {
    if (!dlg) return;
    if (dlg.i < dlg.text.length) { dlg.i = dlg.text.length; dlg.textEl.textContent = dlg.text; showOpts(); return; }
    if (!dlg.options.length) choose(-1);
  }
  function choose(i) {
    const d = dlg, op = d.options[i]; A.play('ui');
    dlg = null; $('dialog').style.display = 'none'; lastDlgClose = performance.now();
    if (op && op.f) op.f();
    if (!dlg && !modal && d.onClose) d.onClose();
  }
  U.key = function (k) {
    if (titleOn) return true;
    if (dlg) {
      if (k === ' ' || k === 'Enter' || k === 'e' || k === 'E' || k === 'j' || k === 'J' || k === 'z' || k === 'k') { if (dlg.i < dlg.text.length || !dlg.options.length) advance(); else choose(dlg.sel); }
      else if (dlg.options.length && dlg.i >= dlg.text.length) {
        if (k === 'ArrowDown' || k === 'ArrowRight' || k === 's' || k === 'd') { dlg.sel = (dlg.sel + 1) % dlg.options.length; showOpts(); }
        else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'w' || k === 'a') { dlg.sel = (dlg.sel + dlg.options.length - 1) % dlg.options.length; showOpts(); }
        else if (k >= '1' && +k <= dlg.options.length) choose(+k - 1);
        else if (k === 'Escape') choose(dlg.options.length - 1);
      }
      return true;
    }
    if (modal) { if (k === 'Escape' || ((k === 'i' || k === 'I' || k === 'Tab' || k === 'b' || k === 'B') && !modal.sticky)) U.close(); return true; }
    if (k === 'Escape') { U.open('settings'); return true; }
    return false;
  };

  /* ---------- 窗口 ---------- */
  U.close = function () {
    if (!modal) return;
    const m = modal; modal = null; $('modal').style.display = 'none'; $('modal').replaceChildren(); document.body.classList.remove('winopen');
    A.play('close');
    S.keys = {};
    if (m.onClose) m.onClose();
  };
  const TITLE_IC = { '🎒': 'ui_bag', '🔨': 'ui_hammer', '🏛️': 'ui_museum', '📌': 'ui_pin', '📖': 'ui_book', '🗺️': 'ui_map', '🐄': 'ui_ranch', '🍓': 'berry', '⚙️': 'ui_gear', '🏪': 'ui_shop', '⛺': 'ui_shop', '🎁': 'ui_bag' };
  function win(title, body, o) {
    o = o || {};
    modal = { refresh: o.refresh, onClose: o.onClose, sticky: o.sticky };
    const m = /^(\S+) (.*)$/.exec(title), tic = m && (m[1][0] === '@' ? m[1].slice(1) : TITLE_IC[m[1]]);
    const el = h('div', { class: 'win ' + (o.cls || '') }, h('div', { class: 'wtitle' }, h('span', null, tic ? [ic(tic), m[2]] : title), o.sticky ? null : btn('✕', U.close, 'x')), body);
    $('modal').replaceChildren(el); $('modal').style.display = 'flex'; document.body.classList.add('winopen'); // 开着窗口时开场字幕先藏起来
    S.keys = {}; S.joy.x = S.joy.y = 0;
    return el;
  }
  const SEC_IC = { '🌱': 'sd_turnip', '🔧': 'ui_hammer', '🪑': 'ui_home', '🐾': 'ui_ranch', '📖': 'ui_book', '🗄️': 'ui_bag', '🛒': 'ui_shop' };
  function sec(t) { const m = /^(\S+) (.*)$/.exec(t), k = m && (m[1][0] === '@' ? m[1].slice(1) : SEC_IC[m[1]]); return h('div', { class: 'sec' }, k ? [ic(k, 'sm'), m[2]] : t); }
  // 「@图标id 文字」→ [小图标, 文字]
  const lab = (s) => { const m = /^@(\S+) (.*)$/.exec(s); return m ? [ic(m[1], 'sm'), m[2]] : s; };
  function tabs(names, cur, onPick) { return h('div', { class: 'tabs' }, names.map((n, i) => h('button', { class: 'tab' + (i === cur ? ' on' : ''), on: { click: () => { A.play('sel', { dir: Math.sign(i - cur) }); onPick(i); } } }, n))); }
  const state = { boardTab: 0, shopTab: 0, bookTab: 0, dexTab: 0, musTab: 0, invSel: -1, stSel: -1, invMove: -1 };
  U.open = function (name, tab) {
    if (dlg || (modal && modal.sticky)) return;
    A.play('open');
    if (name === 'board' && tab != null) state.boardTab = tab;
    if (name === 'shop') state.shopMode = tab || '';
    ({ inv: openInv, shop: openShop, craft: openCraft, museum: openMuseum, board: openBoard, book: openBook, help: openHelp, settings: openSettings, map: openMap, ranch: openRanch, menu: openMenu })[name] ? ({ inv: openInv, shop: openShop, craft: openCraft, museum: openMuseum, board: openBoard, book: openBook, help: openHelp, settings: openSettings, map: openMap, ranch: openRanch, menu: openMenu })[name]() : U.ext[name](tab);
    if (modal) { modal.name = name; if (PAGES.some((p) => p[0] === name)) addPages(name); }
  };
  // 背包 / 手册 / 地图 之间一点就切，不用先关窗口
  const PAGES = [['inv', 'ui_bag', '背包'], ['book', 'ui_book', '手册'], ['map', 'ui_map', '地图']];
  function addPages(cur) {
    const w = $('modal').querySelector('.win'), t = w && w.querySelector('.wtitle'); if (!t) return; w.classList.add('paged');
    t.after(h('div', { class: 'pages' }, PAGES.map(([k, icn, label]) => h('button', { class: 'tab page' + (k === cur ? ' on' : ''), on: { click: () => { if (k === cur) return; A.play('sel', { dir: 1 }); const m = modal; modal = null; if (m && m.onClose) m.onClose(); U.open(k); } } }, ic(icn, 'sm'), h('span', null, label)))));
  }
  // 顶部按钮再点一下就关上
  U.ext = {}; // 别的模块加的窗口（外星伙伴……）
  U.kit = () => ({ h, ic, btn, coin, sec, tabs, win, tx, state, refresh: () => modal && modal.refresh && modal.refresh() });
  U.toggle = (name) => (modal && modal.name === name ? U.close() : U.open(name));

  /* 背包 */
  function invGrid(onClick, sel, filter) {
    return h('div', { class: 'grid' }, S.save.inv.map((it, i) => {
      const dis = it && filter && !filter(it);
      return h('div', { class: 'slot' + (i < D.HOT ? ' hot' : '') + (i === sel ? ' sel' : '') + (dis ? ' dis' : ''), on: { click: () => { if (!dis) { A.play('ui'); onClick(i); } } } }, it && ic(it.id), it && it.n > 1 && h('span', { class: 'cnt' }, it.n), i < D.HOT && h('span', { class: 'key' }, i + 1));
    }));
  }
  function openInv() {
    const body = h('div', { class: 'wbody' });
    const draw = () => full();
    const draw0 = () => {
      const s = S.save, sel = state.invSel, it = sel >= 0 ? s.inv[sel] : null;
      const info = h('div', { class: 'info' });
      if (it) {
        const d = item(it.id);
        info.append(h('div', { class: 'irow' }, ic(it.id, 'big'), h('div', null, h('b', null, d.n + (it.n > 1 ? ' ×' + it.n : '')), h('div', { class: 'dim' }, d.d || (d.sp ? '可以卖掉，或者捐给博物馆。' : '')), d.t !== 'kit' && h('div', { class: 'dim' }, '售价 ', coin(game().sellPrice(it.id))))),
          h('div', { class: 'brow' }, btn('拿着走', () => U.close(), 'pri'), btn(state.invMove === sel ? '取消换位' : '换位置', () => { state.invMove = state.invMove === sel ? -1 : sel; draw(); }), btn('放在地上', () => { game().drop(sel); if (!s.inv[sel]) state.invSel = -1; draw(); }), it.n > 1 && btn('全部放下', () => { game().drop(sel, true); state.invSel = -1; draw(); })));
        if (state.invMove === sel) info.append(h('div', { class: 'dim sm movehint' }, '再点一个格子，和它换位置。'));
      } else info.append(h('div', { class: 'dim sm' }, '点一下物品就拿在手上，再点一下收起背包。'));
      // 储物柜：只有在自己家里才能存取
      const st = s.store || (s.store = []), home = S.inHouse, sx = home && state.stSel >= 0 ? st[state.stSel] : null;
      if (sx) info.classList.remove('empty'), info.replaceChildren(h('div', { class: 'irow' }, ic(sx.id, 'big'), h('div', null, h('b', null, item(sx.id).n + ' ×' + sx.n), h('div', { class: 'dim' }, '存在储物柜里。'))),
        h('div', { class: 'brow' }, btn('取出', () => { game().unstash(state.stSel); if (!st[state.stSel]) state.stSel = -1; draw(); }), sx.n > D.MAXSTACK && btn('全部取出', () => { game().unstash(state.stSel, true); if (!st[state.stSel]) state.stSel = -1; draw(); })));
      else if (it && home) info.lastChild.append(btn('存进储物柜', () => { if (game().stash(sel)) state.invSel = -1; draw(); }, 'pri'));
      const store = h('div', { class: 'store' }, sec('🗄️ 储物柜' + (home || st.length ? ` ${st.length}/${D.STORE}` : '')),
        !home ? h('div', { class: 'dim' }, st.length ? `家里的柜子里存着 ${st.length} 种东西，回家后可以在这里取。` : '回到自己家里，就可以把东西存进储物柜，背包满了也不怕。')
          : st.length ? h('div', { class: 'grid' }, st.map((x, i) => h('div', { class: 'slot' + (state.stSel === i ? ' sel' : ''), on: { click: () => { A.play('ui'); state.stSel = state.stSel === i ? -1 : i; state.invSel = -1; draw(); } } }, ic(x.id), x.n > 1 && h('span', { class: 'cnt' }, x.n))))
            : h('div', { class: 'dim' }, '柜子是空的。选中背包里的东西，再点「存进储物柜」。'));
      body.replaceChildren(invGrid((i) => {
        state.stSel = -1;
        const g = game();
        // 换位置模式：再点一个格子就对调
        if (state.invMove >= 0) { const a = state.invMove; state.invMove = -1; if (a !== i) { g.swap(a, i); if (s.sel === a || s.sel === i) g.select(s.sel); } state.invSel = s.inv[i] ? i : -1; return draw(); }
        if (!s.inv[i]) { state.invSel = -1; return draw(); }
        // 已经拿在手上的再点一下：收起背包，直接去用
        if (state.invTap === i && state.invSel === i && (i === s.sel || i >= D.HOT)) return U.close();
        // 点一下就拿在手上：快捷栏里的直接换手；背包深处的先换到手上那一格
        if (i < D.HOT) { g.select(i); state.invSel = i; }
        else { g.swap(i, s.sel); g.select(s.sel); state.invSel = s.sel; }
        state.invTap = state.invSel; // 打开背包时预先选好的不算「点过」，第一下不会把背包关掉
        A.play('sel', { dir: 1 });
        draw();
      }, sx ? -1 : sel), info, store);
    };
    // 腰带上的工具（不占背包格子，也不用选）
    const belt = () => h('div', { class: 'beltrow' }, sec('@axe 腰带上的工具'), h('div', { class: 'belts' }, D.TOOL_IDS.map((id) => { const g = game(), tl = g.tool(id); return h('div', { class: 'bcard' + (tl ? '' : ' off') + (tl && tl.d <= 0 ? ' dull' : '') }, ic(id), h('small', null, tl ? g.toolName(id) : '还没有'), tl && h('i', { class: 'bar' }, h('b', { style: 'width:' + Math.max(tl.d <= 0 ? 100 : 4, Math.round((tl.d / g.toolMax(id)) * 100)) + '%' }))); })));
    const full = () => { draw0(); body.append(belt()); };
    state.stSel = state.invMove = state.invTap = -1; state.invSel = S.save.inv[S.save.sel] ? S.save.sel : -1; win('🎒 背包', body, {}); full();
  }
  // 选择一个物品（送礼用）
  U.pickItem = function (title, cb) {
    let done = false;
    const body = h('div', { class: 'wbody' }, invGrid((i) => { if (!S.save.inv[i]) return; done = true; U.close(); cb(i); }, -1), h('div', { class: 'dim' }, '点一个物品送出去。'));
    win('🎁 ' + title, body, { onClose: () => { if (!done) cb(null); } });
  };

  /* 商店 */
  function openShop() {
    const body = h('div', { class: 'wbody' });
    const draw = () => {
      const g = game(), s = S.save, stock = g.shopStock(), hot = g.hotType();
      const row = (id) => { const d = item(id); return h('div', { class: 'lrow' }, ic(id), h('div', { class: 'lname' }, h('b', null, d.n), h('div', { class: 'dim sm' }, d.d || '')), btn([ic('ui_coin', 'sm'), String(d.b)], () => { g.buy(id); }, 'price' + (s.coins < d.b ? ' poor' : ''), s.coins < d.b)); };
      let content;
      if (stock.stall && state.shopTab > 1) state.shopTab = 0;
      if (state.shopTab === 0) content = stock.stall
        ? h('div', { class: 'list' }, sec('🌱 种子与树苗'), stock.seeds.map(row), h('div', { class: 'dim pad sm' }, stock.boat ? '船上地方小，只带了这些。东西卖得多了，说不定卡皮会愿意留在岛上。' : '地摊上只摆得下这些。在公告板的「建设」里把杂货铺盖起来，就有家具、墙纸、花种和牧场用品了。'))
        : h('div', { class: 'list' }, sec('🌱 种子与树苗'), stock.seeds.map(row), sec('🪑 今日家具（每天更换）'), stock.furn.map(row), sec('🌾 牧场用品'), stock.tools.map(row));
      else if (state.shopTab === 1) {
        const rows = s.inv.map((it, i) => it && item(it.id).t !== 'tool' && item(it.id).t !== 'kit' && h('div', { class: 'lrow' }, ic(it.id), h('div', { class: 'lname' }, h('b', null, item(it.id).n + ' ×' + it.n), item(it.id).t === hot[0] && h('span', { class: 'new' }, '高价')), coin(g.sellPrice(it.id)), btn('卖 1', () => g.sell(i)), it.n > 1 && btn('全卖', () => g.sell(i, true)))).filter(Boolean);
        content = h('div', { class: 'list' }, rows.length ? rows : h('div', { class: 'dim pad' }, '背包里没有可以卖的东西。'));
      } else {
        const doc = g.houseDoc(), lv = doc.lv || 1, cur = D.HOUSE[W.has('home') ? lv : 0], nx = D.HOUSE[lv + 1];
        content = h('div', { class: 'list' }, h('div', { class: 'pad' }, h('b', null, '🏠 我的家'), h('div', { class: 'dim' }, `现在的房间：${cur.w} × ${cur.h} 格`),
          !W.has('home') ? h('div', { class: 'dim' }, '你现在还住帐篷。先在公告板的「建设」里盖好「我的小屋」，才能继续扩建。') : nx ? h('div', { class: 'lrow' }, h('div', { class: 'lname' }, `扩建成 ${nx.w} × ${nx.h} 格`), coin(nx.cost), btn('扩建', () => g.upgradeHouse(), '', s.coins < nx.cost)) : h('div', { class: 'dim' }, '已经是最大的房子啦！'),
          sec('屋顶颜色（免费）'), h('div', { class: 'swatches' }, D.ROOFS.map((c, i) => h('button', { class: 'sw' + ((doc.rc || 0) === i ? ' on' : ''), style: 'background:' + c, on: { click: () => { A.play('ui'); g.setRoof(i); draw(); } } })))));
      }
      body.replaceChildren(h('div', { class: 'keeper' }, h('img', { class: 'por', src: G.portrait(G.npcOpts(D.KEEPER)), alt: '' }), h('div', null, h('b', null, D.KEEPER.n + '老板'), h('div', { class: 'dim' }, (stock.boat ? '跑船的小买卖，什么都收～' : stock.stall ? '小本生意，什么都收～' : '欢迎光临～') + `今天高价收购「${hot[1]}」，多给五成！`)), h('div', { class: 'grow' }), coin(s.coins.toLocaleString())),
        tabs(stock.stall ? ['购买', '出售'] : ['购买', '出售', '房屋'], state.shopTab, (i) => { state.shopTab = i; draw(); }), content);
    };
    win(W.has('shop') ? '🏪 卡皮杂货铺' : W.has('stall') ? '@ui_shop 卡皮的小摊' : '@ui_boat 卡皮的货船', body, { refresh: draw, cls: 'tall', onClose: () => game().afterShop() }); draw();
  }

  /* 手工 */
  // 每档工具的作用（工作台「工具」页上显示）
  const TFX = {
    axe: ['砍倒一棵树要 4 下', '砍倒一棵树要 3 下', '砍倒一棵树要 2 下'],
    shovel: ['每块石头每天能敲 4 下', '每块石头每天能敲 6 下，更容易敲出铁矿', '每块石头每天能敲 8 下，最容易敲出铁矿和金矿'],
    rod: ['普通的收竿时机', '收竿时机宽一些，稀有的鱼更常见', '收竿时机最宽，稀有的鱼最常见'],
    net: ['要贴得很近才能网到', '网够得远一些', '网够得最远'],
    can: ['一次浇 1 格', '一次浇面前一排 3 格', '一次浇面前 3×3 一片'],
  };
  const TDULL = { axe: '钝了：砍树要多砍一倍', shovel: '钝了：一半的时候敲不下东西', rod: '钝了：收竿时机变短', net: '钝了：网够不远', can: '钝了：只能浇 1 格' };
  function openCraft() {
    const body = h('div', { class: 'wbody' });
    const draw = () => {
      const g = game();
      const needs = (need) => h('div', { class: 'needs' }, Object.keys(need).map((k) => h('span', { class: 'need' + (g.haveMat(k) >= need[k] ? '' : ' lack') }, ic(k, 'sm'), `${Math.min(g.haveMat(k), need[k])}/${need[k]}`)));
      const row = (r) => {
        const d = item(r.out), ok = g.canCraft(r);
        return h('div', { class: 'lrow' }, ic(r.out), h('div', { class: 'lname' }, h('b', null, d.n + (r.n > 1 ? ' ×' + r.n : '')), d.def || d.t === 'build' || r.out === 'f_fence' ? h('div', { class: 'dim sm' }, d.d) : null, h('div', { class: 'needs' }, Object.keys(r.need).map((k) => h('span', { class: 'need' + (g.count(k) >= r.need[k] ? '' : ' lack') }, ic(k, 'sm'), `${g.count(k)}/${r.need[k]}`)))), btn('制作', () => g.craft(r), '', !ok));
      };
      // 工具：修理（花一点）/ 升级（花多一点，最高一档要稀有的东西）
      const toolRow = (id) => {
        const tl = g.tool(id);
        if (!tl) return h('div', { class: 'lrow trow off' }, ic(id), h('div', { class: 'lname' }, h('b', null, item(id).n), h('div', { class: 'dim sm' }, '还没有——' + D.TOOLS[id].from + '。')));
        const max = g.toolMax(id), dull = tl.d <= 0, fix = g.repairCost(id), up = g.upgradeCost(id);
        return h('div', { class: 'lrow trow' + (dull ? ' dull' : '') }, ic(id), h('div', { class: 'lname' },
          h('b', null, g.toolName(id)), h('div', { class: 'dim sm' }, TFX[id][tl.lv]), dull && h('div', { class: 'warn sm' }, TDULL[id]),
          h('div', { class: 'tdur' }, h('i', { class: 'bar' }, h('b', { style: 'width:' + Math.max(dull ? 100 : 3, Math.round((tl.d / max) * 100)) + '%' })), h('span', { class: 'sm' }, '耐久 ' + tl.d + '/' + max)),
          tl.d < max && h('div', { class: 'tact' }, h('span', { class: 'sm' }, '修理'), needs(fix)),
          up ? h('div', { class: 'tact' }, h('span', { class: 'sm' }, '升级成' + g.toolName(id, tl.lv + 1)), needs(up), h('div', { class: 'dim sm' }, TFX[id][tl.lv + 1])) : h('div', { class: 'dim sm' }, '已经是最好的一档了')),
          h('div', { class: 'tbtns' }, btn('修理', () => { g.repairTool(id); draw(); }, tl.d < max && g.canPay(fix) ? 'pri' : '', tl.d >= max || !g.canPay(fix)), up && btn('升级', () => { g.upgradeTool(id); draw(); }, g.canPay(up) ? 'pri' : '', !g.canPay(up))));
      };
      const tab = state.craftTab || 0;
      const isDef = (r) => !!item(r.out).def, isBuild = (r) => D.BUILDS.includes(r.out), isFurn = (r) => !isBuild(r) && !isDef(r);
      const list = tab === 1 ? D.RECIPES.filter(isBuild) : tab === 2 ? D.RECIPES.filter(isFurn) : tab === 3 ? D.RECIPES.filter(isDef) : null;
      const tip = ['工具挂在腰带上，用久了会钝。钝了还能用，只是费劲；在这里修好或者换成更好的。', '铺路砖铺在地上，栅栏挨着摆会连起来。长按就能收起。', '用收集到的材料制作家具。', '🛡️ 把防御设施摆在菜地和牧场边上：拿在手里能看到作用范围，长按可以收起来。'][tab];
      body.replaceChildren(tabs(['工具', '建造', '家具', '防御'], tab, (i) => { state.craftTab = i; draw(); }),
        h('div', { class: 'dim pad' }, tip),
        h('div', { class: 'list' }, list ? list.map(row) : D.TOOL_IDS.map(toolRow)));
    };
    win('🔨 工作台', body, { refresh: draw, cls: 'tall' }); draw();
  }

  /* 博物馆 */
  const TYPE_LIST = { fish: () => D.FISH.map((f) => f.id), bug: () => D.BUGS.map((b) => b.id), fossil: () => D.FOSSILS, shell: () => D.SHELLS };
  function openMuseum() {
    const body = h('div', { class: 'wbody' });
    const draw = () => {
      const g = game(), mu = N.docs.museum || {}, types = g.MUSEUM_TYPES, names = ['鱼类', '昆虫', '化石', '贝壳'];
      const total = types.reduce((a, t) => a + TYPE_LIST[t]().length, 0), have = Object.keys(mu).length, can = g.donatable();
      const ids = TYPE_LIST[types[state.musTab]]();
      body.replaceChildren(h('div', { class: 'keeper' }, h('img', { class: 'por', src: G.portrait(G.npcOpts(D.CURATOR)), alt: '' }), h('div', null, h('b', null, D.CURATOR.n), h('div', { class: 'dim' }, can.length ? `哦哦！你带来了 ${can.length} 件馆里没有的东西！愿意捐给博物馆吗？` : '第一次发现的鱼、虫、化石和贝壳，都可以捐给博物馆哦。')), h('div', { class: 'grow' }), btn(`捐赠 ${can.length} 件`, () => { const n = g.donate(); U.toast(`捐赠了 ${n} 件展品，获得感谢金 ${150 * n} ${D.COIN}`); draw(); }, 'pri', !can.length)),
        h('div', { class: 'bar' }, h('div', { class: 'barin', style: `width:${(have / total) * 100}%` }), h('span', null, `馆藏 ${have} / ${total}`)),
        tabs(names.map((n, i) => `${n} ${TYPE_LIST[types[i]]().filter((id) => mu[id]).length}/${TYPE_LIST[types[i]]().length}`), state.musTab, (i) => { state.musTab = i; draw(); }),
        h('div', { class: 'grid dex' }, ids.map((id) => h('div', { class: 'slot' + (mu[id] ? '' : ' unk'), title: mu[id] ? item(id).n : '？？？' }, ic(id), mu[id] && h('span', { class: 'nm' }, item(id).n)))));
    };
    win('🏛️ 莓果岛博物馆', body, { refresh: draw, cls: 'tall' }); draw();
  }

  /* 公告板 */
  function openBoard() {
    const body = h('div', { class: 'wbody' });
    const pickTab = (i) => { state.boardTab = i; draw(); };
    const draw = () => {
      const g = game(), t = S.t, hot = g.hotType(), notes = N.docs.board || {};
      const fc = [0, 1, 2, 3].map((k) => ic({ clear: k === 0 || k === 3 ? 'ui_moon' : 'ui_sun', cloud: 'ui_cloud', rain: 'ui_rain', snow: 'ui_snow' }[W.weather({ day: t.day, hour: k * 6, season: t.season })], 'sm'));
      const here = S.npcs.map((n) => n.def), npc = here[Math.floor(W.hash(t.day, 8, 8) * here.length)], line = npc && npc.chat[Math.floor(W.hash(t.day, 9, 9) * npc.chat.length)];
      const inp = h('input', { class: 'inp', maxlength: '60', placeholder: '写点什么贴上去…' });
      const post = () => { if (inp.value.trim()) { g.postNote(inp.value); draw(); } };
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') post(); e.stopPropagation(); });
      if (state.boardTab === 0) return body.replaceChildren(tabs(TABS, 0, pickTab), buildList(draw));
      body.replaceChildren(tabs(TABS, 1, pickTab), h('div', { class: 'list' },
        h('div', { class: 'note y' }, h('b', null, `📅 第${t.year}年 ${D.SEASONS[t.season]}${t.dos}日`), h('div', { class: 'fcast' }, '天气预报', ['凌晨', '上午', '下午', '夜晚'].map((n, k) => h('span', null, n, fc[k])))),
        h('div', { class: 'note g' }, h('b', null, lab(W.has('shop') ? '🏪 卡皮杂货铺' : W.has('stall') ? '@ui_shop 卡皮的小摊' : '@ui_boat 卡皮的货船')), h('div', null, `今日高价收购：${hot[1]}（售价 ×1.5）`)),
        npc && h('div', { class: 'note p' }, h('b', null, '💬 ' + npc.n + ' 的留言'), h('div', null, line)),
        Object.keys(notes).filter((k) => notes[k]).sort().reverse().slice(0, 12).map((k) => h('div', { class: 'note w' }, h('b', null, '📝 ' + notes[k].n), h('div', null, notes[k].t), btn('撕掉', () => { g.delNote(k); draw(); }, 'x sm')))),
        h('div', { class: 'brow' }, inp, btn('贴上去', post, 'pri')));
    };
    win('📌 公告板', body, { cls: 'tall', refresh: () => { if (state.boardTab === 0) draw(); } }); draw();
  }
  // 公告板的「建设」页：岛的等级 + 每个项目要什么、还差什么
  function buildList(redraw) {
    const g = game(), list = g.projects(), done = list.filter((o) => o.st === 'done').length, lv = W.townLv();
    const chip = (c) => h('span', { class: 'cost' + (c.have >= c.n ? ' ok' : '') }, c.k === 'coins' ? coin(c.n.toLocaleString()) : [ic(c.k), item(c.k).n + ' ' + Math.min(c.have, c.n) + '/' + c.n]);
    const row = (o) => {
      const p = o.p, npc = p.npc && D.NPCS.find((n) => n.id === p.npc);
      return h('div', { class: 'proj ' + o.st },
        npc ? h('img', { class: 'por sm', src: G.portrait(G.npcOpts(npc)), alt: '' }) : h('div', { class: 'pic' }, projPic(p.id)),
        h('div', { class: 'lname' }, h('b', null, p.n), o.st === 'done' && h('span', { class: 'tag' }, '已建成'),
          o.st !== 'done' && h('div', { class: 'dim sm' }, p.d),
          o.st === 'lock' ? h('div', { class: 'sm lockt' }, '🔒 要先建好：' + o.need.join('、')) : o.st !== 'done' && h('div', { class: 'costs' }, o.cost.map(chip))),
        o.st === 'ok' || o.st === 'lack' ? btn('建造', () => { if (g.build(p.id) && modal) redraw(); }, o.st === 'ok' ? 'pri' : '', o.st !== 'ok') : null);
    };
    const order = { ok: 0, lack: 1, lock: 2, done: 3 };
    return h('div', { class: 'list' },
      h('div', { class: 'note y' }, h('b', null, W.TOWN_LV[lv] + '　', h('span', { class: 'stars' }, '★'.repeat(lv + 1), h('i', null, '★'.repeat(2 - lv)))), h('div', null, `已经建好 ${done} / ${list.length} 个项目。材料放在背包或家里的储物柜都算数。`),
        h('div', { class: 'bar sm' }, h('div', { class: 'barin', style: `width:${(done / list.length) * 100}%` }), h('span', null, done === list.length ? '全部建成！' : `${done} / ${list.length}`)), done < list.length && h('div', { class: 'dim sm' }, '砍树得木材，铲子敲石头得石头和铁矿，挖树根得树根。')),
      appealNote(),
      list.slice().sort((a, b) => order[a.st] - order[b.st]).map(row).filter(Boolean));
  }
  // 人气：五颗星，每颗代表一位坐船来的访客
  function appealNote() {
    const g = game(); if (!W.has('stall')) return null;
    const ap = g.appeal(), nx = g.nextVisitor(), v = g.visitorNow(), n = nx || v ? D.VISITORS.filter(([, need]) => ap >= need).length : 5; // 邻居都搬来了就是满星
    const vd = v && D.NPCS.find((x) => x.id === v.id);
    const hint = v ? (v.ok ? `${vd.n}正在码头东边的沙滩上露营。小屋盖好的第二天早上，就会搬进来。` : `${vd.n}正在码头东边的沙滩上露营，想要一样「${D.KIND_N[v.w]}」。`) : nx && ap >= nx.need ? '人气够了！新的访客白天会坐船到码头，去看看吧。' : nx ? `再热闹一点，也许会有新的访客坐船来（人气 ${ap}/${nx.need}）。盖新建筑、种花、在外面摆家具都能让人气变高。` : '岛上已经住满了邻居！';
    return h('div', { class: 'note p' }, h('b', null, '人气　', h('span', { class: 'stars' }, '★'.repeat(n), h('i', null, '★'.repeat(5 - n)))), h('div', null, hint));
  }
  const TABS = ['建设', '公告'];
  function projPic(id) {
    const roof = D.ROOFS[(game().houseDoc().rc || 0) % D.ROOFS.length];
    const c = { plaza: () => G.misc.fount, home: () => G.house(roof, 0), shop: () => G.shop(0), museum: () => G.museum(0), ranch: () => G.misc.barn, roads: () => G.misc.lamp, trail: () => G.tree('pine', 0, 3, false) }[id];
    return c ? spr(c()) : ic(id === 'bridge' ? 'ui_bridge' : 'ui_hammer');
  }

  /* 手册：图鉴 / 成就 / 居民 */
  const hrs = (s) => (s.h0 === 0 && s.h1 === 24 ? '全天' : `${s.h0}点–${s.h1}点`);
  const sea = (s) => (s.se === '1111' ? '全年' : [...s.se].map((c, i) => (c === '1' ? D.SEASONS[i] : '')).join(''));
  const DAILY_IC = { fish: 'rod', bug: 'net', fruit: 'apple', wood: 'wood', sell: 'ui_coin', talk: 'ui_talk', gift: 'ui_bag', quest: 'ui_list', pick: 'sh_scallop', water: 'can', fossil: 'shovel', craft: 'ui_hammer', clear: 'rubble', root: 'root', kill: 'ui_alien' };
  function openBook() {
    const body = h('div', { class: 'wbody' });
    let pick = null;
    const draw = () => {
      const g = game(), s = S.save;
      let content;
      if (state.bookTab === 0) {
        const groups = [['鱼类', D.FISH.map((f) => f.id)], ['昆虫', D.BUGS.map((b) => b.id)], ['化石与贝壳', D.FOSSILS.concat(D.SHELLS)]];
        const ids = groups[state.dexTab][1], d = pick && item(pick), sp = d && d.sp;
        content = h('div', null, tabs(groups.map(([n, l]) => `${n} ${l.filter((id) => s.dex[id] || (N.docs.museum || {})[id]).length}/${l.length}`), state.dexTab, (i) => { state.dexTab = i; pick = null; draw(); }),
          h('div', { class: 'grid dex' }, ids.map((id) => { const known = s.dex[id] || (N.docs.museum || {})[id]; return h('div', { class: 'slot' + (known ? '' : ' unk') + (pick === id ? ' sel' : ''), on: { click: () => { if (known) { A.play('ui'); pick = id; draw(); } } } }, ic(id), known && h('span', { class: 'nm' }, item(id).n)); })),
          h('div', { class: 'info' }, d ? h('div', { class: 'irow' }, ic(pick, 'big'), h('div', null, h('b', null, d.n), h('div', { class: 'dim' }, sp ? `${sp.where ? D.WATERNAME[sp.where] : D.BUGKIND[sp.kind]} · ${sea(sp)} · ${hrs(sp)}${sp.o.rain ? ' · 只在雨天' : ''}` : d.d), h('div', { class: 'dim' }, '售价 ', coin(d.p), s.dex[pick] > 1 ? `　已捕获 ${s.dex[pick]} 次` : ''))) : h('div', { class: 'dim' }, '点一个已发现的条目查看它出现的地点、季节和时间。')));
      } else if (state.bookTab === 1) {
        content = h('div', { class: 'list' }, D.ACH.map(([id, name, desc, tiers, rew]) => {
          const lv = s.ach[id] || 0, v = g.statVal(id), goal = tiers[Math.min(lv, 2)];
          return h('div', { class: 'lrow' }, h('div', { class: 'medal m' + lv }, lv ? 'ⅠⅡⅢ'[lv - 1] : '·'), h('div', { class: 'lname' }, h('b', null, name), h('div', { class: 'dim sm' }, desc.replace('{n}', goal.toLocaleString())), h('div', { class: 'bar sm' }, h('div', { class: 'barin', style: `width:${Math.min(100, (v / goal) * 100)}%` }), h('span', null, lv >= 3 ? '全部达成！' : `${Math.min(v, goal).toLocaleString()} / ${goal.toLocaleString()}`))), lv < 3 && coin('+' + rew[lv]));
        }));
      } else if (state.bookTab === 2) {
        content = h('div', { class: 'list' }, D.NPCS.length > S.npcs.length && h('div', { class: 'dim pad sm' }, `岛上现在有 ${S.npcs.length} 位居民。岛上越热闹，越会有访客坐船来；帮访客实现心愿、盖好小屋，就会有新邻居搬来（一共 ${D.NPCS.length} 位）。`), S.npcs.map((o) => o.def).map((n) => {
          const r = s.npc[n.id] || { f: 0 }, q = r.q && r.q.d === S.t.day && r.qd !== S.t.day ? r.q : null, nxt = D.FRIEND_LV.find(([v]) => v > r.f);
          return h('div', { class: 'lrow' }, h('img', { class: 'por sm', src: G.portrait(G.npcOpts(n)), alt: '' }), h('div', { class: 'lname' }, h('b', null, n.n), h('span', { class: 'tag' }, r.met ? g.friendLv(r.f) : '还没打过招呼'), h('div', { class: 'dim sm' }, `好感 ${'♥'.repeat(Math.min(10, Math.ceil(r.f / 3)))}${nxt ? `（${r.f}/${nxt[0]}）` : '（满）'}　活动时间 ${n.awake[0]}点–${n.awake[1] % 24}点`), q && h('div', { class: 'quest' }, '📋 今日委托：', ic(q.item, 'sm'), `${item(q.item).n} ${g.count(q.item)}/${q.n}`), r.qd === S.t.day && h('div', { class: 'dim sm' }, '✅ 今天的委托已完成')));
        }));
      } else {
        const dl = g.daily(), left = Math.max(1, Math.ceil(1440 - S.t.min));
        const ci = g.clearInfo(), nr = D.CLEAR_REW[ci.lv];
        const clearCard = h('div', { class: 'lrow clearc' }, ic('root'), h('div', { class: 'lname' }, h('b', null, '开荒等级 Lv' + ci.lv + ' · ' + ci.title),
          h('div', { class: 'bar sm' }, h('div', { class: 'barin', style: `width:${ci.next ? Math.min(100, ((ci.n - ci.prev) / (ci.next - ci.prev)) * 100) : 100}%` }), h('span', null, ci.next ? `${ci.n} / ${ci.next}` : '满级！')),
          h('div', { class: 'dim sm' }, ci.next ? '挖树桩、扒碎石堆、拔杂草都算开荒。' : '整座岛都被你收拾得干干净净。'),
          nr && h('div', { class: 'needs' }, h('span', { class: 'sm' }, '下一级奖励'), Object.keys(nr).map((k) => h('span', { class: 'need' }, ic(k === 'xcrys' && !D.ITEMS.xcrys ? 'iron' : k, 'sm'), '×' + nr[k])))));
        content = h('div', { class: 'list' }, clearCard,
          h('div', { class: 'dim' }, `每天零点换一张新的清单，做完一件就有奖励。下一张大约 ${Math.max(1, Math.ceil(left / 60))} 分钟后送到（岛上时间还有 ${Math.floor(left / 60)} 小时 ${left % 60} 分）。`),
          dl.tasks.map((q) => h('div', { class: 'lrow' + (q.done ? ' ok' : '') }, q.done ? h('div', { class: 'medal m3' }, '✓') : ic(DAILY_IC[q.k] || 'ui_list'), h('div', { class: 'lname' }, h('b', null, q.label), h('div', { class: 'bar sm' }, h('div', { class: 'barin', style: `width:${Math.min(100, (q.cur / q.goal) * 100)}%` }), h('span', null, q.done ? '完成！' : `${q.cur.toLocaleString()} / ${q.goal.toLocaleString()}`))), coin(q.rew))),
          h('div', { class: 'lrow' + (dl.all ? ' ok' : '') }, h('div', { class: 'medal m' + (dl.all ? 3 : 0) }, '🎁'), h('div', { class: 'lname' }, h('b', null, dl.all ? '今天的清单全部完成了！' : '三件全部完成的额外奖励'), h('div', { class: 'dim sm' }, (dl.streak ? `已经连续完成 ${dl.streak} 天。` : '') + '连续天数越多奖励越高，还会送一件家具或墙纸地板。')), coin(dl.bonus)));
      }
      body.replaceChildren(tabs(['图鉴', '成就', '居民', '今日清单'], state.bookTab, (i) => { state.bookTab = i; draw(); }), content);
    };
    win('📖 岛民手册', body, { cls: 'tall' }); draw();
  }

  /* 地图 */
  function openMap() {
    const TS = 6, r = S.island, Gd = W.G, pal = G.PAL[S.t.season], t = S.t;
    // 只画岛屿周围一圈，不浪费地方画海
    let x0 = r.W, y0 = r.H, x1 = 0, y1 = 0;
    for (let y = 0; y < r.H; y++) for (let X = 0; X < r.W; X++) if (W.WATERKIND[W.gAt(r, X, y)] !== 'sea') { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(r.W - 1, x1 + 3); y1 = Math.min(r.H - 1, y1 + 3);
    const MW = x1 - x0 + 1, MH = y1 - y0 + 1;
    const cvs = h('canvas', { class: 'mapcv', width: MW * TS, height: MH * TS }), x = cvs.getContext('2d');
    x.translate(-x0 * TS, -y0 * TS);
    const COL = { [Gd.SAND]: '#f2e2aa', [Gd.GRASS]: pal.g[1], [Gd.PATH]: '#dcc08c', [Gd.BRIDGE]: '#a8743c', [Gd.PLAZA]: '#d2d2da', [Gd.SOIL]: '#8a5a38' };
    for (let y = y0; y <= y1; y++) for (let X = x0; X <= x1; X++) {
      const q = W.gAt(r, X, y), wat = W.isWater(q);
      x.fillStyle = wat ? (W.WATERKIND[q] === 'sea' ? ((X + y) & 1 ? '#3f8fd8' : '#4294dc') : '#5cace8') : COL[q] || '#888'; x.fillRect(X * TS, y * TS, TS, TS);
      if (wat) continue;
      const o = W.objAt(r, X, y, t);
      if (o && (o.k === 'tree' || o.k === 'cut')) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(X * TS + 1, y * TS + 2, 5, 4); x.fillStyle = t.season === 3 ? '#dfeaf2' : pal.leaf ? pal.leaf[1] : '#2f8a3f'; x.fillRect(X * TS + 1, y * TS, 4, 4); }
      else if (o && o.k === 'rock') { x.fillStyle = '#8f949c'; x.fillRect(X * TS + 2, y * TS + 2, 3, 3); }
    }
    const marks = [], labeled = [];
    for (const b of W.BUILD) {
      const bs = W.bState(b); if (!bs) continue;
      const mine = b.owner, n = b.npc && D.NPCS.find((n) => n.id === b.npc), lot = bs === 'lot';
      x.fillStyle = '#5a3d2b'; x.fillRect(b.x * TS - 1, (b.y - 1) * TS - 1, b.w * TS + 2, (b.h + 1) * TS + 2);
      x.fillStyle = lot || !(mine || n || b.type !== 'house') ? '#c8a878' : b.type === 'shop' ? '#4aa870' : b.type === 'museum' ? '#e4e0d6' : mine ? D.ROOFS[(game().houseDoc().rc || 0) % D.ROOFS.length] : n.shirt;
      x.fillRect(b.x * TS, (b.y - 1) * TS, b.w * TS, (b.h + 1) * TS);
      x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(b.x * TS, (b.y + b.h - 1) * TS + 2, b.w * TS, TS - 2);
      if (!lot) labeled.push({ b, mine, n });
    }
    // 标签错开摆：大建筑往两边让，挨着的两户人家一上一下
    for (const L of labeled) {
      const b = L.b, big = L.mine || b.type !== 'house', cx = b.x + b.w / 2;
      const right = labeled.find((o) => o !== L && Math.abs(o.b.y - b.y) < 3 && o.b.x > b.x && o.b.x - b.x < 8), left = labeled.find((o) => o !== L && Math.abs(o.b.y - b.y) < 3 && o.b.x < b.x && b.x - o.b.x < 8);
      if (big) marks.push([cx, b.y - 1.2, b.type === 'shop' ? '@ui_shop 杂货铺' : b.type === 'museum' ? '@ui_museum 博物馆' : W.has('home') ? '@ui_home 我家' : '@ui_home 我的帐篷', 'big' + (b.type === 'house' ? '' : right ? ' al' : left ? ' ar' : '')]);
      else if (right) marks.push([b.x - 0.4, b.y + b.h / 2 - 0.5, L.n.n, 'lf']); else marks.push([cx, b.y - 1.2, L.n.n, '']);
    }
    if (W.has('ranch')) marks.push([W.RANCH.x0 + 7, W.RANCH.y0 - 1.5, '@ui_ranch 牧场', 'big']);
    if (W.has('stall') && !W.has('shop')) marks.push([42.5, 25.6, '@ui_shop 卡皮的小摊', 'big al']);
    if (W.has('pier')) marks.push([W.PIER.x0 + 1, W.PIER.y0 - 0.6, '@ui_boat 小码头', 'big']);
    marks.push([W.DEN[0] + 0.5, W.DEN[1] - 1, '狐狸洞', ''], [W.CAVE[0] + 0.5, W.CAVE[1] - 1.5, '@ui_wolf 狼穴', 'big'], [28, 12.5, W.regionName('town'), ''], ...(W.has('ranch') ? [] : [[118, 20, '东边草原', '']]), [74, 76, '野森林', '']);
    x.fillStyle = W.has('ranch') ? '#b07840' : 'rgba(0,0,0,0)'; x.fillRect((W.RANCH.x0 - 1) * TS, (W.RANCH.y0 - 1) * TS, (W.RANCH.x1 - W.RANCH.x0 + 3) * TS, 2); x.fillRect((W.RANCH.x0 - 1) * TS, (W.RANCH.y1 + 1) * TS + 3, (W.RANCH.x1 - W.RANCH.x0 + 3) * TS, 2); x.fillRect((W.RANCH.x0 - 1) * TS + 2, (W.RANCH.y0 - 1) * TS, 2, (W.RANCH.y1 - W.RANCH.y0 + 3) * TS); x.fillRect((W.RANCH.x1 + 1) * TS + 2, (W.RANCH.y0 - 1) * TS, 2, (W.RANCH.y1 - W.RANCH.y0 + 3) * TS);
    const pct = (el, X, Y) => { el.style.left = ((X - x0) / MW) * 100 + '%'; el.style.top = ((Y - y0) / MH) * 100 + '%'; return el; };
    const me = h('div', { class: 'mme' }), heads = S.npcs.map((n) => h('img', { class: 'mnpc', src: G.portrait(G.npcOpts(n.def)), alt: n.def.n, title: n.def.n }));
    const danger = h('div', null);
    const wrap = h('div', { class: 'mapwrap' }, cvs, marks.map(([X, Y, s, c]) => { const m = /^@(\S+) (.*)$/.exec(s); return pct(h('span', { class: 'mlab ' + c }, m ? [ic(m[1], 'sm'), m[2]] : s), X, Y); }), heads, danger, me);
    const upd = () => {
      const home = W.BUILD.find((b) => b.owner), m = S.me;
      pct(me, S.inHouse ? home.x + home.w / 2 : m.x, S.inHouse ? home.y + home.h : m.y - 0.5);
      S.npcs.forEach((n, i) => { const st = S.inHouse ? W.npcState(S.island, n.def, n.i, W.nowF()) : n.st; heads[i].style.display = st ? '' : 'none'; if (st) pct(heads[i], st.x, st.y - 0.6); });
      danger.replaceChildren(...S.mobs.filter((o) => o.k === 'wolf' || o.k === 'fox' || o.k === 'boar' || o.k === 'crow').map((o) => pct(h('div', { class: o.k === 'wolf' || o.k === 'boar' ? 'mwolf' : 'mfox' }), o.x, o.y - 0.4)));
    };
    upd(); const timer = setInterval(upd, 400);
    // 摆好以后再检查一遍：两个地名叠在一起就把后一个往下挪开
    const unclash = () => { const ls = [...wrap.querySelectorAll('.mlab')], placed = [], wr = wrap.getBoundingClientRect();
      for (const el of ls) { let r = el.getBoundingClientRect(), dy = 0;
        // 先把字收进地图框里（靠边的地名不出框）
        const dx = r.left < wr.left + 2 ? wr.left + 2 - r.left : r.right > wr.right - 2 ? wr.right - 2 - r.right : 0;
        if (dx) { el.style.marginLeft = dx + 'px'; r = el.getBoundingClientRect(); }
        if (r.top < wr.top + 2) { el.style.marginTop = (wr.top + 2 - r.top) + 'px'; r = el.getBoundingClientRect(); }
        for (let k = 0; k < 6; k++) { const hit = placed.find((q) => r.left < q.right - 2 && r.right > q.left + 2 && r.top + dy < q.bottom - 1 && r.bottom + dy > q.top + 1); if (!hit) break; dy = hit.bottom - r.top + 1; }
        if (dy) el.style.marginTop = ((parseFloat(el.style.marginTop) || 0) + dy) + 'px';
        r = el.getBoundingClientRect(); placed.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom }); } };
    requestAnimationFrame(() => requestAnimationFrame(unclash));
    win('🗺️ 岛屿地图', h('div', { class: 'wbody' }, wrap, h('div', { class: 'dim sm' }, '红点是你，头像是正在外面活动的居民。狼群下山或狐狸出没时，地图上会出现闪动的圆点。')), { onClose: () => clearInterval(timer) });
  }

  /* 牧场 */
  const mobURL = {}, mobImg = (k) => h('img', { class: 'mobimg', src: mobURL[k] || (mobURL[k] = G.mob[k].r.idle[0].toDataURL()), alt: '' });
  function openRanch() {
    const body = h('div', { class: 'wbody' });
    const draw = () => {
      const M = BI.M, r = M.data(), s = S.save, t = S.t, fc = M.forecast();
      const here = r.an.filter((a) => !a.lost), wolf = r.an.filter((a) => a.lost === 1), foxed = r.an.filter((a) => a.lost === 2);
      const hearts = (a) => { const n = Math.min(5, Math.floor((a.aff || 0) / 20) + 1); return h('span', { class: 'hearts' }, '♥'.repeat(n), h('i', null, '♥'.repeat(5 - n))); };
      const status = (a) => a.lost === 1 ? '被狼叼走了，在狼穴' : a.lost === 2 ? '被狐狸叼走了，在狐狸洞' : a.rd && a.k === 'sheep' ? '毛长好了，可以剪' : a.rd && a.k === 'cow' ? '可以挤奶了' : a.pet === t.day ? '今天摸过了' : '想被摸摸';
      const arow = (a) => h('div', { class: 'lrow' + (a.rd && !a.lost ? ' ok' : '') }, mobImg(a.k), h('div', { class: 'lname' }, h('b', null, a.nm + ' '), h('span', { class: 'dim sm' }, D.ANIMALS[a.k].n), h('div', { class: 'dim sm' }, status(a))), hearts(a),
        btn('改名', () => { state.rename = a.id; draw(); const el = body.querySelector('input.inp'); if (el) { el.focus(); el.select(); } }, 'sm'));
      const erow = (a) => { const inp = h('input', { class: 'inp', maxlength: '6', value: BI.plain(a.nm), style: 'flex:1;min-width:0;font-size:15px;padding:4px 8px' }); const ok = () => { if (inp.value !== BI.plain(a.nm)) M.rename(a, inp.value); state.rename = 0; draw(); }; inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(); }); return h('div', { class: 'lrow' }, mobImg(a.k), inp, btn('好', ok)); };
      const brow = (k) => { const d = D.ANIMALS[k]; return h('div', { class: 'lrow' }, mobImg(k), h('div', { class: 'lname' }, h('b', null, d.n), h('div', { class: 'dim sm' }, d.d)), coin(d.cost.toLocaleString()), btn('买', () => { M.buy(k); draw(); }, '', s.coins < d.cost || r.an.length >= D.RANCH_MAX)); };
      const days = here.length ? Math.floor(r.feed / here.length) : 0;
      body.replaceChildren(...[
        h('div', { class: 'rstat' }, h('span', null, '🌾 食槽 ' + r.feed + '/' + D.TROUGH_MAX + (here.length ? '（够吃 ' + days + ' 天）' : '')), h('span', null, '🚪 门' + (r.gate ? '开着' : '关着')), h('span', null, r.dog ? '🐕 阿旺在岗' : '🐕 还没有狗'), h('span', null, '🛡️ 守住 ' + r.wins + ' 次')),
        fc ? h('div', { class: 'rwarn' }, fc.k === 'raid' ? '🐺 狼群正在袭击牧场！挥动工具打它们，铜锣能一次吓退一圈。' : '🐺 今晚狼群会下山（晚上 9 点以后）。人在场就拿工具打跑它们；不在场的话，睡前把门关上它们就进不来。') : null,
        wolf.length || foxed.length ? h('div', { class: 'rlost' }, (wolf.length ? wolf.map((a) => a.nm).join('、') + ' 在南边森林最深处的狼穴（白天去接）。' : '') + (foxed.length ? foxed.map((a) => a.nm).join('、') + ' 在南边森林的狐狸洞。' : '')) : null,
        h('div', { class: 'list' },
          sec('🐾 我的动物 ' + r.an.length + '/' + D.RANCH_MAX), r.an.length ? r.an.map((a) => (state.rename === a.id ? erow(a) : arow(a))) : h('div', { class: 'dim' }, '牧场还空着。先买一只小鸡试试吧——记得往食槽里放饲料，每天摸一摸它。'),
          sec('🛒 买动物'), Object.keys(D.ANIMALS).map(brow),
          r.dog ? null : h('div', { class: 'lrow' }, mobImg('dog'), h('div', { class: 'lname' }, h('b', null, '牧羊犬'), h('div', { class: 'dim sm' }, '赶狐狸、咬狼。你不在的晚上也多一层保险。')), coin(D.DOG_COST.toLocaleString()), btn('领养', () => { M.buyDog(); draw(); }, '', s.coins < D.DOG_COST)),
          sec('📖 牧场须知'),
          h('div', { class: 'dim sm' }, '· 每天零点动物各吃一份饲料，吃饱了才出产品：鸡蛋下在草地上，羊毛和牛奶走过去收。'), h('div', { class: 'dim sm' }, '· 每天摸一摸涨好感，♥ 满 3 颗以后有机会一次收两份。'),
          h('div', { class: 'dim sm' }, '· 白天偶尔有狐狸来偷蛋、偷鸡、偷成熟的菜：走近它或挥工具就能吓跑，叼着东西的可以追上去抢回来。'), h('div', { class: 'dim sm' }, '· 被叼走的动物不会有事，都在森林里的狼穴或狐狸洞，去了就能带回来。'))].filter(Boolean));
    };
    win('🐄 我的牧场', body, { refresh: draw }); draw();
  }

  /* 帮助 */
  function openHelp() {
    const k = (s) => h('kbd', null, s);
    // 一张图看懂怎么玩：开荒 → 建造 → 守岛 → 变强 → 再去开更大的荒
    const step = (n, icon, t, d) => h('div', { class: 'lstep' }, h('i', { class: 'lnum' }, n), ic(icon, 'big'), h('b', null, t), h('div', { class: 'dim sm' }, d));
    const loop = h('div', { class: 'loop' },
      step(1, 'root', '开荒', '砍树、挖树根、敲石头、拔草，清出空地，攒材料'),
      step(2, 'ui_hammer', '建造', '点「建造」（电脑按 T）：铺路、开田、围栏杆、伙伴窝、炮塔，想放哪就放哪'),
      step(3, 'ui_paw', '收编伙伴', '打残的外星虫、喂果子的小毛球都能变成伙伴：帮你盖房、种地、开荒、守岛'),
      step(4, 'b_base', '基地升级', '盖得越多基地等级越高，解锁新的路、炮塔和装饰；新邻居也会搬来'));
    win('🍓 欢迎来到莓果岛', h('div', { class: 'wbody help' }, loop,
      h('div', { class: 'today' }, ic('ui_list', 'sm'), h('span', null, '每天 3 分钟：看左上角「清单」做 3 件小事 → 清几个树桩和碎石堆 → 守住一波外星虫。')),
      h('p', null, W.has('plaza') ? '这是一座可以慢慢生活的小岛：钓鱼、捉虫、种田、砍树、做家具、布置自己的家，和岛上的居民做朋友。没有任务期限，想做什么都可以。' : !W.has('stall') ? '这是一座还没有人住过的荒岛。你划着一条漏水的小船漂到了这里，腰上挂着一把旧斧头和一把旧铲子，背包里只有一个帐篷包和一捆生火的东西。' : '营地里已经有了帐篷、工作台和公告板，卡皮也在营地北边摆起了小摊。除此之外，岛上的一切都还等着你来建。'),
      !W.has('stall') && h('p', null, '找块空地搭起帐篷，在旁边生一堆营火，睡一觉。也许会有人看见炊烟，划船过来……左上角的绿色卡片只写一行建议，点一下能看详细说明。'),
      W.has('stall') && !W.has('plaza') && h('p', null, '砍树、敲石头、钓鱼、捉虫，把材料和莓币攒起来，到营地的', h('b', null, '公告板'), '上一样一样地建：广场、小屋、杂货铺、桥、博物馆、牧场……每建好一处，岛就热闹一点，新邻居也会搬来。没有期限，慢慢来。'),
      sec('操作'),
      h('ul', null,
        h('li', null, k('W'), k('A'), k('S'), k('D'), ' / 方向键：走路（触屏用左下角摇杆）'),
        h('li', null, k('J'), ' / ', k('Z'), '：攻击键——只打：外星虫、野兽、树、石头、树桩，没东西就空挥。打架时鼠标左键朝鼠标方向打。', ' ', k('F'), '：互动键——只用手：说话、捡、收获、种、喂伙伴、收编。', ' ', k('Shift'), ' / ', k('K'), '：冲刺。'),
        h('li', null, k(BI.L('空格')), ' / ', k('E'), '：行动键——看面前是什么就做什么（附近有外星虫时只会打或收编，不会误种、误钓）：说话、捡东西、收获、浇水、摇树、砍树、敲石头、捕虫、钓鱼、进门、放下选中的东西。按住可以连着砍、敲、浇。'),
        h('li', null, k('T'), '：建造模式（铺路、开田、盖伙伴窝）'),
        h('li', null, '长按行动键：把自己摆的家具、营火、工作台、公告板、栅栏、铺路砖、花和帐篷收起来，换个地方再摆。'),
        h('li', null, k('1'), '–', k('8'), ' / ', k('Q'), ' ', k('R'), ' 或滚轮：选快捷栏（只放种子、家具这些要用掉或摆出来的东西）　', k('I'), ' 背包　', k('B'), ' 手册　', k('M'), ' 地图　', k('H'), ' 回家'),
        h('li', null, '👆 手机或鼠标：点一下地面就会走过去；点树、东西、居民或房门，会自己走到旁边并互动。')),
      sec('小贴士'),
      h('ul', null,
        h('li', null, '🎣 水里的黑影就是鱼。抛竿到它附近，浮标晃动别急，「❗」沉下去的瞬间再收竿。'),
        h('li', null, '🦋 虫子有的白天出来，有的晚上出来；花上、树上、沙滩上各有不同。'),
        h('li', null, '🌱 选中种子对着草地按一下：翻土、播种一次完成。每天浇水，熟了再按一下收获。水果和树苗也能直接种在草地上。'),
        h('li', null, '🔨 公告板的「建设」里列着所有能建的东西和要用的材料。斧头砍树出木材；铲子敲石头出石头、黏土和铁矿。'),
        h('li', null, '🪵 砍完树留下的树桩会挡路：对着它按住行动键，用斧头或铲子挖两三下，就能把树根整个拔出来，地就空出来了。营火生起来以后，岛上每天还会冒出长满青苔的老树桩和碎石堆。挖树根、扒碎石、拔杂草都算「开荒」，清得越多开荒等级越高，每升一级都有奖励。树根能在工作台做树根凳、树根灯和挡外星人的树根拒马。'),
        h('li', null, '🛡️ 种了菜就会招来偷吃的：白天是乌鸦，傍晚和夜里是野猪。对着它们按行动键能赶走；在工作台的「防御」里做稻草人、火把、荆棘陷阱和弹弓塔，「建造」里做栅栏，野猪和狼会绕着栅栏走。'),
        h('li', null, '🔧 五样工具挂在腰带上（左上角那一排），不占背包，也不用切换：面对树就砍，面对石头就敲，面对水就钓。工具有旧的、结实的、精良的三档，用久了会钝；在工作台的「工具」页修理或升级。'),
        h('li', null, W.has('stall') ? '🏪 营地北边是卡皮的小摊，什么都收。盖成杂货铺以后货更全；博物馆建好后，新发现的东西先捐一份吧！' : '🏪 建好码头以后，卡皮的货船隔一天来一趟，什么都收——岛上的莓币就从他那儿开始。'),
        h('li', null, '📋 左上角的「清单」每天有 3 件小事，做完有奖励；连续几天都做完，奖励更多。'),
        h('li', null, '🗄️ 背包满了？回到自己家，打开背包就能把东西存进储物柜。'),
        h('li', null, '🛏️ 在帐篷里的睡袋上，或者自己家里的床上，就能一觉睡到第二天早上。'),
        h('li', null, '🐄 牧场要先在公告板上建。建好后沿着大路一直往东：在告示牌买小鸡、绵羊、奶牛，往食槽放饲料（杂草也行），每天摸一摸，就有蛋、羊毛和牛奶。'),
        h('li', null, '🦊 白天偶尔有狐狸来偷蛋偷菜：走近或挥工具就能吓跑；它叼着东西跑的时候追上去按互动，能抢回来。'),
        h('li', null, '🐺 有些晚上狼群会下山（左上角会提前提醒）。挥工具能打跑它们，铜锣能吓退一圈；睡前关好牧场的门，它们就进不来。被叼走的动物都在南边森林的狼穴里，白天去接就行。'),
        h('li', null, '⏰ 岛上的一天是现实的 24 分钟，一个季节 7 天。不同季节、时间、天气会出现不同的鱼和虫。')),
      h('div', { class: 'brow' }, btn('开始生活！', U.close, 'pri'))), { cls: 'tall' });
  }

  /* 设置 */
  // 手机上的「菜单」：四个大按钮
  function openMenu() {
    const big = (icon, label, fn) => h('button', { class: 'mbig', on: { click: () => { A.play('ui'); U.close(); fn(); } } }, ic(icon), h('span', null, label));
    win('@ui_menu 菜单', h('div', { class: 'wbody mgrid' }, big('ui_book', '手册', () => U.open('book')), big('ui_map', '地图', () => U.open('map')), big('ui_home', '回家', () => game().goHome()), big('ui_gear', '设置', () => U.open('settings'))), { cls: 'small' });
  }
  function openSettings() {
    const s = S.save, body = h('div', { class: 'wbody' });
    const slider = (label, val, fn) => { const r = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: val }); r.addEventListener('input', () => fn(+r.value)); return h('label', { class: 'lrow' }, h('span', { class: 'lname' }, label), r); };
    const ta = h('textarea', { class: 'inp ta', placeholder: '把存档码粘贴到这里，再点「读取存档码」' });
    ta.addEventListener('keydown', (e) => e.stopPropagation());
    const msg = h('div', { class: 'dim sm' }, N.storageOK() ? '游戏会自动保存在这台设备的浏览器里。换设备或清理浏览器前，记得导出存档码。' : '⚠️ 这个浏览器不允许保存数据：关掉页面进度就会丢失，请用存档码手动备份。');
    const fxBtn = btn(BI.R.fancy ? '华丽' : '简洁', () => { BI.R.fancy = !BI.R.fancy; s.set.fx = BI.R.fancy ? 1 : 0; fxBtn.textContent = tx(BI.R.fancy ? '华丽' : '简洁'); A.play('toggle', { dir: BI.R.fancy ? 1 : -1 }); }, '', false, 0);
    let sure = false;
    const resetBtn = btn('删除存档重新开始', () => { if (!sure) { sure = true; resetBtn.textContent = tx('再点一次确认删除'); return; } N.wipe(); location.reload(); }, 'danger');
    body.append(
      slider('音乐', s.set.mus, (v) => { s.set.mus = v; A.setMus(v); }), slider('音效', s.set.sfx, (v) => { s.set.sfx = v; A.sfxVol = v; A.play('pick'); }),
      h('div', { class: 'lrow' }, h('span', { class: 'lname' }, '光影特效', h('div', { class: 'dim sm' }, '卡顿的话可以切到「简洁」')), fxBtn),
      h('div', { class: 'lrow' }, h('span', { class: 'lname' }, ic('ui_lang', 'sm'), ' 语言 / Language'), h('span', { class: 'brow', style: 'margin:0' }, BI.LANGS.map(([k, n]) => h('button', { class: 'btn sm' + (BI.lang === k ? ' pri' : ''), on: { click: () => { if (BI.lang === k) return; A.play('ui'); BI.setLang(k); N.writeSave(S.save); N.flush(); location.reload(); } } }, document.createTextNode(n))))),
      h('div', { class: 'brow' }, btn('换造型', () => { U.close(); U.title(S.save, true); }), btn('玩法说明', () => { U.close(); U.open('help'); })),
      sec('存档'), msg, ta,
      h('div', { class: 'brow' }, btn('生成存档码', () => { N.writeSave(S.save); N.flush(); ta.value = N.exportAll(); ta.select(); try { navigator.clipboard.writeText(ta.value).then(() => U.toast('存档码已复制'), () => {}); } catch (e) {} }), btn('读取存档码', () => { try { N.importAll(ta.value); location.reload(); } catch (e) { A.play('err'); U.toast('存档码不正确'); } }), resetBtn));
    win('⚙️ 设置', body, { onClose: () => N.writeSave(S.save) });
  }

  /* ---------- 标题 / 捏人 ---------- */
  U.title = function (save, relook) {
    const box = $('title'); titleOn = true; box.style.display = 'flex';
    const look = save ? save.look.slice() : [0, 0, 0, Math.floor(Math.random() * 8), Math.floor(Math.random() * 6), 0, 0, 0];
    while (look.length < 8) look.push(0);
    const pv = h('canvas', { class: 'preview', width: '64', height: '88' }), pg = pv.getContext('2d');
    let dir = 0;
    let rig = null, lk = '', fi = 0, seen = false;
    const redraw = () => { const k = look.join(','); if (k !== lk) { lk = k; rig = G.makeRig(G.lookToOpts(look)); } pg.clearRect(0, 0, 64, 88); pg.imageSmoothingEnabled = false; pg.drawImage(rig.fr(dir, 'walk', fi), 0, 0, 64, 88); };
    const tm = setInterval(() => { if (!pv.isConnected) { if (seen) clearInterval(tm); return; } seen = true; fi = (fi + 1) % 12; redraw(); }, 80); // 预览里的小人一直在原地走
    pv.addEventListener('click', () => { dir = [1, 3, 0, 2][dir]; redraw(); });
    const row = (label, arr, idx, isStyle) => h('div', { class: 'lookrow' }, h('span', null, label), h('div', { class: 'swatches' }, arr.map((c, i) => h('button', { class: 'sw' + (look[idx] === i ? ' on' : '') + (isStyle ? ' txt' : ''), style: isStyle ? '' : 'background:' + c, on: { click: (e) => { look[idx] = i; [...e.currentTarget.parentNode.children].forEach((b, j) => b.classList.toggle('on', j === i)); redraw(); } } }, isStyle ? c : ''))));
    const name = h('input', { class: 'inp', maxlength: '8', placeholder: '给自己起个名字', value: save ? save.name : '' });
    const looks = h('div', { class: 'looks' });
    const fillLooks = () => looks.replaceChildren(row('毛色', (G.HEROES[look[7]] || G.HEROES[0]).furs, 0), row('衣服', G.CLOTHES, 3), row('裤子', G.PANTS, 4));
    fillLooks();
    // 主角三选一：芽芽 / 铁蛋 / 狐灵
    const heroBtns = G.HEROES.map((hh, i) => h('button', { class: 'hero' + ((look[7] || 0) === i ? ' on' : ''), on: { click: () => { look[7] = i; look[0] = 0; heroBtns.forEach((b, j) => b.classList.toggle('on', j === i)); fillLooks(); redraw(); A.play('ui'); } } },
      h('img', { src: G.portrait(G.lookToOpts([0, 0, 0, look[3], look[4], 0, 0, i])), alt: '' }), h('b', null, hh.n), hh.d.split(' · ').map((t) => h('small', null, t))));
    const heroRow = h('div', { class: 'heroes' }, heroBtns);
    const rnd = (n) => Math.floor(Math.random() * n);
    const shuffle = () => { look[0] = rnd(5); look[3] = rnd(G.CLOTHES.length); look[4] = rnd(G.PANTS.length); fillLooks(); redraw(); };
    let more = !!relook;
    const moreBtn = h('button', { class: 'btn sm ghost', on: { click: () => { more = !more; looks.style.display = more ? '' : 'none'; moreBtn.textContent = tx(more ? '收起' : '自己挑'); A.play('toggle', { dir: more ? 1 : -1 }); } } }, '自己挑');
    if (!more) looks.style.display = 'none';
    const editor = h('div', { class: 'editor' + (relook ? '' : ' quick') }, h('div', { class: 'pvwrap' }, pv, h('div', { class: 'dim sm' }, '点一下转身')),
      h('div', { class: 'qcol' }, heroRow, !relook && name, h('div', { class: 'brow2' }, btn('换个颜色', shuffle, 'sm', false, 0), moreBtn)), looks);
    const go = (s) => { A.init(); titleOn = false; box.style.display = 'none'; box.replaceChildren(); if (relook) { S.save.look = look; game().relook(); N.writeSave(S.save); } else game().start(s); };
    let content;
    if (relook) content = [h('h2', null, '换个造型'), editor, h('div', { class: 'brow' }, btn('就这样', () => go()))];
    else if (save) {
      let sure = false;
      const nb = btn('重新开始', () => { if (!sure) { sure = true; nb.textContent = tx('确定删除旧存档？再点一次'); return; } N.wipe(); location.reload(); }, 'ghost');
      content = [logo(), h('div', { class: 'cont' }, h('img', { class: 'por', src: G.portrait(G.lookToOpts(save.look)), alt: '' }), h('div', null, h('b', null, save.name), h('div', { class: 'dim sm' }, coin((Number.isFinite(save.coins) ? save.coins : 0).toLocaleString()), ' · 图鉴 ' + Object.keys(save.dex).length))), h('div', { class: 'brow' }, btn('继续游戏', () => go(save), 'pri big'), nb)];
    } else content = [logo(), editor, h('div', { class: 'brow' }, btn('上岛！', () => { const n = name.value.trim() || '岛民'; go(game().newSave(n.slice(0, 8), look)); }, 'pri big')), h('div', { class: 'dim sm tc' }, '走到哪，按一下行动键，面前是什么就做什么。'), h('div', { class: 'dim sm tc' }, '点「建造」随便铺路、开田、盖房子，伙伴们会跑来帮你一起盖。')];
    const lb = relook ? null : h('button', { class: 'btn sm langbtn', on: { click: () => { A.play('ui'); BI.setLang(BI.lang === 'zh' ? 'en' : 'zh'); U.init(); U.title(save); } } }, ic('ui_lang', 'sm'), document.createTextNode(BI.lang === 'zh' ? ' English' : ' 中文'));
    const big = relook ? null : content[0] && content[0].classList && content[0].classList.contains('logo') ? content.shift() : null;
    if (big) big.classList.add('tlogo');
    box.replaceChildren(...[relook ? null : titleScene(box), big, lb, h('div', { class: 'tcard' }, content)].filter(Boolean));
    redraw();
  };
  // 标题画面的背景：一幅会动的像素小景（天空、云、海、沙滩、营地）
  function titleScene(box) {
    const cv = h('canvas', { class: 'tscene' }), g = cv.getContext('2d');
    const clouds = [0, 1, 2, 3, 4, 5].map((i) => ({ x: W.hash(i, 1, 9), y: 0.06 + W.hash(i, 2, 9) * 0.3, s: 0.7 + W.hash(i, 3, 9) * 0.9, v: 0.004 + W.hash(i, 4, 9) * 0.006 }));
    const roof = D.ROOFS[0];
    let t = 0;
    const draw = () => {
      if (!cv.isConnected) { if (t > 1) clearInterval(timer); return; }
      const w = Math.ceil(box.clientWidth / 3), hh = Math.ceil(box.clientHeight / 3);
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      t += 0.1; g.imageSmoothingEnabled = false;
      const hz = Math.round(hh * 0.5), beach = Math.round(hh * 0.66), grass = beach + 9;
      const sky = ['#62b8f0', '#74c4f4', '#88d0f8', '#a0dcfa', '#bce8fc', '#d8f3ff'];
      sky.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round((hz * i) / sky.length), w, Math.ceil(hz / sky.length) + 1); });
      const sx = Math.round(w * 0.78), sy = Math.round(hh * 0.16);
      g.fillStyle = 'rgba(255,250,210,0.35)'; g.beginPath(); g.arc(sx, sy, 17 + Math.sin(t * 0.8) * 1.5, 0, 7); g.fill(); g.fillStyle = '#fff8cc'; g.beginPath(); g.arc(sx, sy, 10, 0, 7); g.fill();
      for (const c of clouds) {
        const x = Math.round((((c.x + t * c.v) % 1.3) - 0.15) * w), y = Math.round(c.y * hh), k = c.s;
        g.fillStyle = '#ffffff'; g.fillRect(x, y, Math.round(26 * k), Math.round(6 * k)); g.fillRect(x + Math.round(5 * k), y - Math.round(4 * k), Math.round(12 * k), Math.round(5 * k)); g.fillRect(x + Math.round(13 * k), y - Math.round(2 * k), Math.round(9 * k), Math.round(4 * k));
        g.fillStyle = '#e0f0fc'; g.fillRect(x + 2, y + Math.round(6 * k) - 1, Math.round(26 * k) - 4, 1);
      }
      // 远处的小岛
      g.fillStyle = '#5aa868'; for (let i = 0; i < 46; i++) { const hgt = Math.round(Math.sin((i / 45) * Math.PI) * 9 + (i % 5 === 2 ? 3 : 0) + (i % 7 === 3 ? 2 : 0)); g.fillRect(Math.round(w * 0.1) + i, hz - hgt, 1, hgt); }
      g.fillStyle = '#f0e0a8'; g.fillRect(Math.round(w * 0.1) - 2, hz - 1, 50, 1);
      // 海
      const sea = ['#3a8fd8', '#4298de', '#4aa2e4', '#56acea', '#66b8f0'];
      sea.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, hz + Math.round(((beach - hz) * i) / sea.length), w, Math.ceil((beach - hz) / sea.length) + 1); });
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 46; i++) { const px = Math.floor(W.hash(i, 5, 3) * w), py = hz + 2 + Math.floor(W.hash(i, 6, 3) * (beach - hz - 6)); if (Math.sin(t * 1.4 + i * 1.7) > 0.45) g.fillRect(px, py, 3 + (i % 3), 1); }
      // 沙滩（边缘一进一退的浪）和草地
      const tide = Math.round(Math.sin(t * 0.9) * 1.5);
      g.fillStyle = '#eaf6ff'; for (let x = 0; x < w; x++) g.fillRect(x, beach - 2 + tide + Math.round(Math.sin(x * 0.11) * 1.5), 1, 3);
      g.fillStyle = '#f4e4b0'; for (let x = 0; x < w; x++) { const y = beach + tide + Math.round(Math.sin(x * 0.11) * 1.5); g.fillRect(x, y, 1, hh - y); }
      g.fillStyle = '#7cc45a'; for (let x = 0; x < w; x++) { const y = grass + Math.round(Math.sin(x * 0.07 + 1) * 2); g.fillRect(x, y, 1, hh - y); }
      g.fillStyle = '#6ab54c'; for (let i = 0; i < 90; i++) { const x = Math.floor(W.hash(i, 7, 3) * w), y = grass + 6 + Math.floor(W.hash(i, 8, 3) * (hh - grass - 6)); g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y - 1, 1, 1); }
      // 营地：树、一顶帐篷、篝火，沙滩上搁着那条小船（都用游戏里的同一套像素画）
      const put = (c, fx, by) => g.drawImage(c, Math.round(w * fx - c.width / 2), by - c.height);
      const base = Math.min(hh - 4, grass + Math.round((hh - grass) * 0.62));
      // 中间留给标题卡片：左边是营地，右边是地摊
      const L = Math.max(34, Math.round(w * 0.5 - 112)), Rr = w - L, ks = Math.max(0.5, Math.min(1, (L - 10) / 110)), px = (x, c, by) => g.drawImage(c, Math.round(x - c.width / 2), by - c.height);
      put(G.tree('coconut', 0, 3, true), 0.05, beach + 6); put(G.tree('coconut', 0, 3, true), 0.95, beach + 4);
      px(L - 100 * ks, G.tree('pine', 0, 3, false), base - 14); px(L - 6, G.tree('apple', 0, 3, true), base - 12); px(Rr + 108 * ks, G.tree('cherry', 0, 3, true), base - 8); px(Rr + 6, G.tree('orange', 0, 3, true), base - 10); px(Rr + 140 * ks, G.tree('oak', 0, 3, false), base + 8);
      px(L - 28 * ks, G.tent(roof, 0), base + 6);
      px(L - 56 * ks, G.misc[Math.floor(t * 7) % 2 ? 'campfire2' : 'campfire'], base + 14); px(Rr + 50 * ks, G.misc.rowboat, beach + 10 + tide);
    };
    const timer = setInterval(draw, 90); setTimeout(draw, 0);
    return cv;
  }
  function logo() { return h('div', { class: 'logo' }, h('div', { class: 'l1' }, ic('berry', 'big'), h('span', null, '莓果岛')), h('div', { class: 'l3' }, 'BERRY ISLE'), h('div', { class: 'l2' }, '收编外星小怪，一起建造你的荒岛基地')); }
})();
