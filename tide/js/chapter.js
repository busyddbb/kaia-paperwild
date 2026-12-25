/* 界潮 — 世界门的界面：门前的小卡片、珍宝架、过场、门里的提示、开宝箱 */
(function () {
  const BI = window.BI, Z = BI.Z, L = Z.L, U = BI.TU, R = BI.TV, M = BI.TM, G = Z.G, Q = Z.CH, T = Z.TR, { $, el, img, modal, close } = U._, A = () => BI.TA, snd = (n, o) => BI.A.play(n, o), mm = (s) => Math.floor(s / 60) + ':' + ('0' + Math.floor(s % 60)).slice(-2);
  const stars = (n) => `<u class="st">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></u>`, btn = (c, h, f) => { const b = el('button', c, h); b.onclick = f; return b; };

  /* —— 门前的小卡片 —— 走近亮着的门就冒出来：这个世界会带来什么、首领是谁、里面有哪些珍宝 */
  let ds = ''; const dc = document.body.appendChild(Object.assign(el('div'), { id: 'dcard' }));
  U.door = function () {
    const s = Z.S, id = !s.title && !s.over && !s.pick && !s.paused && !s.fly && !s.fallT && s.phase === 'low' ? Q.near() : null; if (!id) { if (ds) { ds = ''; dc.className = ''; } return; }
    const n = Q.lvl(), k = [id, n, s.n, Z.lang].join(); if (k !== ds) { if (!ds) U.hush(1); ds = k; const w = Z.WB[id], E = s.evs && Z.SG.E[s.evs[id]], nb = s.choose ? s.n : s.n, bs = nb % 3 === 0, D = Z.BO.B[id], f = Z.BO.formOf(nb), lb = n % 5 === 0; dc.style.setProperty('--w', w.c);
      dc.innerHTML = `<header><b>${L(...Q.D[id].n)}</b><i>${L('第 ' + n + ' 层', 'Layer ' + n)}</i></header>` + (lb ? `<p class="lb">${L('这一层就守着首领', 'Its boss waits on this very layer')}</p>` : '') + `<div class="tv">${T.L.filter((t) => t.w === id).map((t) => `<i class="${T.lv(t.id) ? '' : 'x'}" style="--r:${T.RC[t.r]}">${img(A().tr[t.id])}</i>`).join('')}<span>${L('首领手里的珍宝', 'Treasures its boss may hold')}</span></div><hr><small>${L('打完回来，岛就接上这个世界', 'When you return, the isle joins this world')}</small>` + (E ? `<p style="--e:${E.c}"><s></s><span><b>${L(...E.n)}</b>${L(...E.d)}</span></p>` : '') + (bs ? `<p style="--e:${D.c}">${img(A().pet['b_' + id])}<span><b>${L(...D.n[f - 1])}</b>${L('涨潮时会来，打赢得「' + D.gift.n[0] + '」形态', 'Comes at high tide. Beat it for the ' + D.gift.n[1] + ' form')}</span></p>` : '') + `<p>${img(A().wprop[id][1])}<span><b>${L(w.orb[0], w.orb[1])}</b>${L(w.orb[2], w.orb[3])}</span></p>`; dc.className = 'on'; }
    const q = Q.doorAt(id), p = R.toScreen(q.x, q.y, M.hy(q.x, q.y) + 1.6), W = dc.offsetWidth, H = dc.offsetHeight, side = p.x + 70 + W < R.W - 10 ? p.x + 70 : p.x - 70 - W; dc.style.transform = R.W < 640 ? `translate(${Math.round((R.W - W) / 2)}px,${Math.round(Math.max(138, p.y - 84 - H))}px)` : `translate(${Math.round(Math.max(10, Math.min(R.W - W - (U.touch ? 176 : 10), side)))}px,${Math.round(Math.max(66, Math.min(R.H - H - 20, p.y - H / 2)))}px)`;
  };

  /* —— 珍宝架 —— */
  let sel = null; const shelf = (w, again) => {
    const n = T.slots(), on = T.on(), g = el('div', 'trg'); if (!sel || !T.by[sel]) sel = on[0] || (T.L.find((q) => T.lv(q.id)) || T.L[0]).id;
    for (const id of Q.ORDER) { const r = el('div', 'row'); r.style.setProperty('--w', Z.WB[id].c); r.append(el('small', '', L(...Q.D[id].n))); for (const q of T.L.filter((t) => t.w === id)) { const lv = T.lv(q.id), b = btn((lv ? '' : 'x') + (q.id === sel ? ' on' : '') + (on.includes(q.id) ? ' wr' : ''), img(A().tr[q.id]) + (lv ? stars(lv) : ''), () => { snd('sel'); sel = q.id; again(); }); b.style.setProperty('--r', T.RC[q.r]); b.dataset.t = q.id; b.setAttribute('aria-label', T.name(q.id)); r.append(b); } g.append(r); } w.append(g);
    const q = T.by[sel], lv = T.lv(sel), wr = on.includes(sel), d = el('div', 'trd', `<span class="${lv ? '' : 'x'}">${img(A().tr[sel])}</span><div><b>${T.name(sel)}<i>${L(...T.RN[q.r])}</i>${lv ? stars(lv) : ''}</b><p>${T.desc(sel)}</p>${lv ? T.pair(sel) && lv < 3 ? `<em class="pr">${L('和同一个世界的珍宝成对了，当多一颗星', 'Paired with a treasure from the same world: counts as one star higher')}</em>` : lv < 3 ? `<em>${L('再得到一件就升星：', 'Find another to add a star: ')}${T.desc(sel, lv + 1)}</em>` : '' : `<em>${L('在' + Q.D[q.w].n[0] + '的首领手里', 'Held by the boss of ' + Q.D[q.w].n[1])}</em>`}</div>`); d.style.setProperty('--r', T.RC[q.r]);
    if (lv) { const b = btn(wr ? 'ghost' : 'big', wr ? L('放回去', 'Take off') : L('带上', 'Wear'), () => { T.wear(sel); snd(wr ? 'ui' : 'pick'); again(); }); b.id = 'trWear'; d.append(b); } w.append(d); w.append(el('p', 'trn', L(`带在身上才管用。同一个世界的两件一起带，两件都当多一颗星。现在能带 ${n} 件` + (n < 3 ? `，打赢 ${n < 2 ? 2 : 4} 个世界的首领再多一件` : ''), `Treasures work while worn. Two from the same world count as one star higher. You can wear ${n}` + (n < 3 ? `. Beat ${n < 2 ? 2 : 4} world bosses for one more` : ''))));
  };
  U.troves = function (then) { const w = el('div', 'box trv'); w.append(el('h2', '', L('珍宝架', 'Treasure shelf'))); shelf(w, () => U.troves(then)); const r = el('div', 'btns'); r.append(btn('big', L('好', 'OK'), () => { snd('ui'); close(); if (then) then(); })); w.append(r); modal(w); }; U.shelf = shelf;

  /* —— 层间过场 —— 一圈光合上，换好地图再打开 */
  let ir = null, irT = 0, key = '', irA = 0; const where = () => M.key + (Z.S.ch ? Z.S.ch.l : ''), iris = (c, a, b) => { key = where(); irA = performance.now(); ir = $('iris') || document.body.appendChild(Object.assign(el('div'), { id: 'iris' })); ir.style.setProperty('--c', c); ir.innerHTML = `<div><b>${a}</b><span>${b}</span></div>`; ir.className = ''; void ir.offsetWidth; ir.className = 'in'; irT = 0; }, open = () => { if (!ir || ir.className !== 'in') return; ir.className = 'out'; setTimeout(() => { if (ir && ir.className === 'out') ir.className = ''; }, 520); };
  U.chHome = () => iris('#ffd88a', L('回岛', 'Homeward'), L('海接上了' + Q.D[Z.S.ch.w].n[0], 'The sea joins ' + Q.D[Z.S.ch.w].n[1]));
  U.chGo = (k) => { if (k === 'home') return U.chHome(); const c = Z.S.ch, D = Q.G[(c.l + 1) % 5 === 0 ? 'boss' : k]; iris(D.c, L('第 ' + (c.l + 1) + ' 层', 'Layer ' + (c.l + 1)), L(...D.n)); };

  /* —— 走进门 —— r：接着上次打到一半的那层 */
  let busy = 0; U.goWorld = async function (w, r) {
    if (busy || Z.S.ch) return; busy = 1; const s = Z.S; s.pick = 'go'; snd('portal'); const l = r ? r.l : Q.lvl(); iris(Z.WB[w].c, L(...Q.D[w].n), L('第 ' + l + ' 层', 'Layer ' + l));
    await Promise.all([BI.fig('m_' + w), new Promise((k) => setTimeout(k, 520))]); if (w !== 'alien') BI.fig('b_' + w); try { if (Z.S === s) { Q.go(w, r); R.cut = 1; U.sync(); } } finally { if (s.pick === 'go') s.pick = 0; busy = 0; }
  };
  const back = (how) => { close(); if (!Z.S.ch) return; snd('portal'); U.chHome(); setTimeout(() => { if (Z.S.ch) Q.back(how); R.cut = 1; U.sync(); }, 520); }; U.back = back;
  // 回主页：岛和打到一半的层都存着
  U.home = function () { snd('ui'); close(); Z.G.trial = null; Z.new(); document.body.className = ''; R.cut = 1; U.bar(); U.title(); U.sync(); };

  /* —— 战斗时 —— */
  let sg = ''; const lamps = (n) => Array.from({ length: 3 }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('');
  U.chFrame = function () {
    const s = Z.S, c = s.ch; if (document.body.classList.contains('chp') !== !!c) { document.body.classList.toggle('chp', !!c); U.sync(); } if (ir && ir.className === 'in') { if (where() !== key ? irT++ > 2 : s.title && !busy || performance.now() - irA > 20000) open(); } if (!c) { if (sg) { sg = ''; $('evb').className = ''; } return; }
    const e = $('ban').classList.contains('on') ? null : c.ev, v = e ? Math.round(Q.bar() * 100) : -1, k = [c.l, c.lives, c.w, Z.lang, e ? e.k : '', v].join(); if (k !== sg) { sg = k; $('day').textContent = L('第 ' + c.l + ' 层', 'Layer ' + c.l); { const w = Q.TW[c.sp.tw]; $('when').innerHTML = `<span class="lps">${lamps(c.lives)}</span>` + (w ? `<span class="twn" style="--w:${w.c}">${L(...w.n)}</span>` : ''); } const b = $('evb'); b.className = e ? 'on' : ''; if (e) b.innerHTML = `<b>${L(...Q.EV[e.k].n)}</b><div class="trk"><i style="width:${v}%"></i></div>`; }
  };
  // 带着的珍宝：小图标，冷却时一圈慢慢转满
  let tk = ''; U.trs = function () { const s = Z.S, l = s.title ? [] : T.on().slice(0, T.slots()).filter((q) => T.lv(q)), k = l.join() + Z.lang, w = $('trs'); if (k !== tk) { tk = k; w.innerHTML = l.map((q) => `<i style="--r:${T.RC[T.by[q].r]}" title="${T.name(q)}">${img(A().tr[q])}</i>`).join(''); } if (s.tr) l.forEach((q, i) => { const t = s.tr.t[q], v = T.v(q), p = q === 'eye' ? s.tr.n / v : q === 'puppet' ? (s.tr.up > 0 ? 1 : 0) : t == null || t <= 0 || t > v ? 1 : 1 - t / v, e = w.children[i], n = Math.round(p * 40) * 2.5; if (e && e._k !== n) { e._k = n; e.style.setProperty('--k', n + '%'); } }); };
  // 小地图上的房间
  const SY = { shop: '#ff9a5a', cage: '#ff8ac0', chest: '#ffc83a', event: '#b48aff', spring: '#5af0a8', exit: '#ffffff', boss: '#ff4a8a' };
  U.chMap = function (g, K, dot, S, big) {
    const c = S.ch, ex = M.Q.exit; c.rooms.forEach((r, i) => { const X = r[0], Y = r[1], seen = c.seen.has(i); if (i === ex) { const op = c.gOpen === c.l, q = c.kind === 'boss' ? SY.boss : op ? '#5af0c0' : '#fff'; if (op) { const u = (S.t * 0.9) % 1; g.globalAlpha = 1 - u; g.strokeStyle = q; g.lineWidth = 3; g.beginPath(); g.arc(X * K, Y * K, 7 + u * 13, 0, 7); g.stroke(); g.globalAlpha = 1; } dot(X, Y, 9, q); g.fillStyle = '#2a2140'; g.beginPath(); if (c.kind === 'boss') { const x = X * K, y = Y * K, b = big; g.moveTo(x - 4 * b, y + 3 * b); g.lineTo(x - 5 * b, y - 3 * b); g.lineTo(x - 2 * b, y - 0.5 * b); g.lineTo(x, y - 4 * b); g.lineTo(x + 2 * b, y - 0.5 * b); g.lineTo(x + 5 * b, y - 3 * b); g.lineTo(x + 4 * b, y + 3 * b); } else { const x = X * K, y = Y * K, b = big; g.moveTo(x - 4 * b, y - 2.5 * b); g.lineTo(x + 4 * b, y - 2.5 * b); g.lineTo(x, y + 3.5 * b); } g.fill(); return; } if (!seen) { dot(X, Y, 7, '#8a7f9e'); g.fillStyle = '#fff'; g.font = `900 ${Math.round(9 * big)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', X * K, Y * K + 0.5); } else if (!r.done && SY[r.role]) dot(X, Y, 6, SY[r.role]); });
  };

  /* —— 路边的小摊 —— */
  U.shop = function (q) {
    const s = Z.S; if (s.pick) return; s.pick = 'shop'; snd('ui'); const w = el('div', 'box shop'); w.append(el('h2', '', L('路边小摊', 'Roadside stall'))); const l = el('div', 'pcs');
    const D = { heal: [A().item.fruit, L('热果汤', 'Warm fruit soup'), L('心全部补满', 'Refill all your hearts')], skill: [A().item.star, L('旧笔记', 'Old notebook'), L('挑一样本事', 'Pick a skill')], heart: [A().item.fruit, L('大红果', 'Big red fruit'), L('多一颗心', 'One more heart')] };
    for (const o of q.of) { const T1 = o.k === 'tr' && T.by[o.id], d = T1 ? [A().tr[o.id], T.name(o.id), T.desc(o.id, Math.min(3, T.lv(o.id) + 1))] : D[o.k], b = btn('pc' + (o.sold ? ' sd' : Q.can(o) ? '' : ' no'), `${img(d[0])}<span><b>${d[1]}</b><small>${d[2]}</small></span><em>${o.sold ? L('换走了', 'Sold') : Object.keys(o.c).map((r) => `<i class="${s.res[r] < o.c[r] ? 'no' : ''}">${img(A().item[r])}${o.c[r]}</i>`).join('')}</em>`, () => { if (!Q.can(o)) { snd('no'); return; } Q.buy(o); s.pick = 0; close(); if (s.lvq <= 0) U.shop(q); }); b.style.setProperty('--r', T1 ? T.RC[T1.r] : '#ffb42e'); b.dataset.o = o.k; l.append(b); }
    const r = el('div', 'btns'), x = btn('big', L('走了', 'Leave'), () => { s.pick = 0; snd('ui'); close(); }); x.id = 'shX'; r.append(x); w.append(l, el('p', 'trn', L('袋子里：石头 ' + s.res.stone + '，晶石 ' + s.res.crystal + '，果子 ' + s.res.fruit, 'In your bag: ' + s.res.stone + ' stone, ' + s.res.crystal + ' crystal, ' + s.res.fruit + ' fruit')), r); modal(w);
  };

  /* —— 开宝箱 —— */
  const prize = (r) => { const q = T.by[r.id], e = el('div', 'prz r' + q.r, `<i class="ray"></i><i class="ray b"></i><span>${img(A().tr[r.id])}</span>`); e.style.setProperty('--r', T.RC[q.r]); return e; }, say = (r) => { const q = T.by[r.id]; return `<b class="pn" style="--r:${T.RC[q.r]}">${T.name(r.id)}<i>${L(...T.RN[q.r])}</i>${stars(r.lv)}</b><p>${T.desc(r.id)}</p><em class="pe">${r.full ? L('已经三颗星，换成 ' + 40 * q.r + ' 星砂', 'Already three stars: +' + 40 * q.r + ' star sand') : r.nw ? T.on().includes(r.id) ? L('第一次得到，已经带上了', 'New! It is already on') : L('第一次得到，去珍宝架换上', 'New! Put it on at the treasure shelf') : L('升到 ' + r.lv + ' 颗星', 'Now ' + r.lv + ' stars')}</em>`; };
  U.chGot = (r) => { snd('fanfare'); U.toast(`${img(A().tr[r.id])}<span><b>${L('珍宝：', 'Treasure: ')}${T.name(r.id)}</b>　${r.full ? '' : stars(r.lv)}<br>${T.desc(r.id)}</span>`, 6, 1); };
  U.chEnd = function () {
    const s = Z.S, c = s.ch, q = c && c.res; if (!q) return; const t0 = performance.now(), ok = () => performance.now() - t0 > 420, w = el('div', 'box end che win'), r = el('div', 'btns');
    w.append(el('h2', '', L('首领的宝箱', "The boss's chest")), prize(q.T), el('div', 'pd', say(q.T)), el('div', 'stat', [[L('打到第几层', 'Layer'), c.l], [L('用时', 'Time'), mm(q.time)], [L('打退', 'Beaten'), s.stat.ko - c.ko0], [L('星砂', 'Star sand'), '+' + q.sand]].map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join(''))); if (q.pet) w.append(el('p', 'nx', L('这位首领的小家伙跟你回小院了', 'A little one came home to your yard')));
    const a = btn('big', L('带着珍宝回岛', 'Back to the isle'), () => ok() && back('won')), b = btn('ghost', L('继续往下', 'Go deeper'), () => { if (!ok()) return; snd('portal'); close(); iris(Q.G.camp.c, L('第 ' + (c.l + 1) + ' 层', 'Layer ' + (c.l + 1)), L(...Q.D[c.w].n)); setTimeout(() => { if (Z.S.ch) Q.deeper(); U.sync(); }, 520); }); a.id = 'ceHome'; b.id = 'ceGo'; r.append(a, b); w.append(r); modal(w); snd('star');
  };
})();
