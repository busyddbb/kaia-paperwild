/* 莓果岛 — 游戏逻辑 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, A = BI.A, N = BI.N, Gd = W.G;
  const DX = [0, -1, 1, 0], DY = [1, 0, 0, -1];
  const S = (BI.S = {
    save: null, me: { x: 0, y: 0, vx: 0, vy: 0, dir: 0, moving: false, walkT: 0, act: null, lock: 0, push: 0 },
    room: null, island: null, inHouse: false, t: null, weather: 'clear', dark: 0,
    bugs: [], fish: [], fx: [], floats: [], shakes: new Map(), hits: {}, shook: {}, drops: [], falls: [],
    fishing: null, hold: null, talkNpc: null, npcs: [], guests: [], keys: {}, joy: { x: 0, y: 0 }, started: false, fade: 0,
  });
  const game = (BI.game = {});
  const U = () => BI.U;
  const rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)];
  const item = (id) => D.ITEMS[id];
  let dirty = false;
  const touch = () => (dirty = true);

  /* ---------- 存档 ---------- */
  // 新存档：腰上一把旧斧头、一把旧铲子；背包里一个帐篷包、一捆生火的东西；0 莓币。
  game.newSave = function (name, look) {
    const inv = new Array(D.INV).fill(null);
    inv[0] = { id: 'k_tent', n: 1 }; inv[1] = { id: 'k_fire', n: 1 };
    const tools = { axe: { lv: 0, d: D.TOOLS.axe.dur[0] }, shovel: { lv: 0, d: D.TOOLS.shovel.dur[0] } }; // 腰上挂着旧斧头和旧铲子
    return { v: 1, name, look, inv, sel: 0, coins: 0, tools, dex: {}, stats: {}, ach: {}, npc: {}, pos: null, set: { mus: 0.35, sfx: 0.6 }, seenHelp: 1, intro: 0 };
  };

  /* ---------- 背包 ---------- */
  game.count = (id) => S.save.inv.reduce((s, it) => s + (it && it.id === id ? it.n : 0), 0);
  game.add = function (id, n) {
    n = n || 1;
    const inv = S.save.inv, stack = item(id).t !== 'tool';
    if (stack) for (const it of inv) if (it && it.id === id && it.n < D.MAXSTACK) { const k = Math.min(n, D.MAXSTACK - it.n); it.n += k; n -= k; if (!n) break; }
    for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const k = stack ? Math.min(n, D.MAXSTACK) : 1; inv[i] = { id, n: k }; n -= k; }
    touch(); U().hud();
    return n; // 放不下的数量
  };
  game.take = function (id, n) {
    n = n || 1;
    const inv = S.save.inv;
    for (let i = inv.length - 1; i >= 0 && n > 0; i--) if (inv[i] && inv[i].id === id) { const k = Math.min(n, inv[i].n); inv[i].n -= k; n -= k; if (!inv[i].n) inv[i] = null; }
    touch(); U().hud();
  };
  game.takeSlot = function (i, n) { const it = S.save.inv[i]; if (!it) return; it.n -= n || 1; if (it.n <= 0) S.save.inv[i] = null; touch(); U().hud(); };
  game.coins = function (n) { S.save.coins = Math.max(0, S.save.coins + n); touch(); U().hud(); };
  // 获得物品：飘字 + 放不下就掉在脚边
  game.give = function (id, n, quiet) {
    n = n || 1;
    const left = game.add(id, n);
    if (!quiet) float('+' + n + ' ' + item(id).n, '#fff8d0');
    if (left > 0) { dropNear(id, left); U().toast('背包满了，' + item(id).n + '掉在了地上'); }
    return left;
  };
  /* 掉落物：砍树、敲石头、摇树出来的东西先蹦到地上，再自己滚进口袋（看得见“东西是从哪儿来的”） */
  game.spill = function (id, n, x, y, z) {
    for (let k = 0; k < (n || 1); k++) {
      const a = rnd() * 6.283, v = 1.1 + rnd() * 1.3;
      S.drops.push({ id, x, y, z: z == null ? 0.7 : z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 + 0.5, vz: (z > 1.2 ? 0.8 : 4) + rnd() * 1.6, t: -k * 0.07, rest: 0, b: 0 });
    }
  };
  function collectDrop(d) {
    const left = game.add(d.id, 1);
    if (left > 0) { dropNear(d.id, 1); if (!S.fullT || S.t.gm !== S.fullT) { S.fullT = S.t.gm; U().toast('背包满了，' + item(d.id).n + '掉在了地上'); } return; }
    A.play('pick'); float('+1 ' + item(d.id).n, '#fff8d0'); touch(); U().hud();
  }
  function flushDrops() { const l = S.drops; while (l.length) collectDrop(l.pop()); S.falls.length = 0; }
  game.flushDrops = flushDrops;
  // 关页面或切到后台时，还在地上滚的东西直接进背包，免得丢
  const flushOnHide = () => { if (S.started && S.drops.length) { flushDrops(); N.writeSave(S.save); } };
  window.addEventListener('pagehide', flushOnHide, true);
  window.addEventListener('visibilitychange', () => { if (document.hidden) flushOnHide(); }, true);
  function updDrops(dt) {
    const m = S.me, l = S.drops;
    for (let i = l.length - 1; i >= 0; i--) {
      const d = l[i]; d.t += dt; if (d.t < 0) continue;
      if (!d.rest) { // 抛出去、落地、弹一下
        d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.vz -= 26 * dt;
        if (d.z <= 0) { d.z = 0; if (d.b < 1 && d.vz < -3) { d.b++; d.vz = -d.vz * 0.38; d.vx *= 0.5; d.vy *= 0.5; } else { d.rest = 0.001; d.vx = d.vy = 0; } }
      } else { // 歇一下，然后朝主角滚过去
        d.rest += dt;
        if (d.rest > 0.15) {
          const dx = m.x - d.x, dy = m.y - 0.25 - d.y, r = Math.hypot(dx, dy) || 0.001, sp = Math.min(14, 3 + (d.rest - 0.15) * 24);
          if (r < 0.3 || r < sp * dt || r > 9) { l.splice(i, 1); collectDrop(d); continue; }
          d.x += (dx / r) * sp * dt; d.y += (dy / r) * sp * dt; d.z = Math.min(0.5, d.z + dt * 2.4);
        }
      }
    }
    for (let i = S.falls.length - 1; i >= 0; i--) { // 倒下的树
      const f = S.falls[i]; f.t += dt;
      if (!f.hit && f.t >= 0.55) { f.hit = 1; A.play('thud'); BI.R.shake(3); fx('dust', f.x + 0.5 + f.dir * 1.5, f.y + 0.55, 9, '#c8914a'); fx('leaf', f.x + 0.5 + f.dir * 1.7, f.y + 0.1, 12); }
      if (f.t > 0.95) S.falls.splice(i, 1);
    }
  }
  function dropNear(id, n) {
    const m = S.me, px = Math.floor(m.x), py = Math.floor(m.y - 0.1);
    for (let r = 0; r < 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = px + dx, y = py + dy;
      if (W.solidAt(S.room, x, y, S.t) || W.objAt(S.room, x, y, S.t)) continue;
      if (S.room.interior && S.room.mat.x === x && S.room.mat.y === y) continue;
      setObj(S.room, x, y, { k: 'it', v: id, n }); return true;
    }
    return false;
  }
  game.drop = function (slot, all) {
    const it = S.save.inv[slot]; if (!it) return;
    const n = all ? it.n : 1;
    if (dropNear(it.id, n)) { game.takeSlot(slot, n); A.play('place'); } else U().toast('附近没有空地可以放');
  };
  game.swap = function (a, b) { const inv = S.save.inv, t = inv[a]; inv[a] = inv[b]; inv[b] = t; touch(); U().hud(); };
  game.select = function (i) { S.save.sel = i; touch(); U().hud(); };

  /* ---------- 统计与成就 ---------- */
  game.statVal = function (k) {
    const s = S.save;
    if (k === 'dexf') return Object.keys(s.dex).filter((i) => i.startsWith('fi_')).length;
    if (k === 'dexb') return Object.keys(s.dex).filter((i) => i.startsWith('bu_')).length;
    if (k === 'friend') return Object.values(s.npc).reduce((a, r) => a + (r.f || 0), 0);
    return s.stats[k] || 0;
  };
  function stat(k, n) {
    S.save.stats[k] = (S.save.stats[k] || 0) + (n || 1); touch(); checkDaily(); checkAch();
    U().hud();
  }
  /* ---------- 今日清单：每天 3 件小事，做完有奖励，连续做完奖励更多 ---------- */
  function dailyDef(day) {
    const order = D.DAILY.map((d, i) => [W.hash(day, i, 31), i]).filter(([, i]) => (W.has('kapi') || (D.DAILY[i][0] !== 'sell' && D.DAILY[i][0] !== 'quest')) && (W.has('fire') || !['clear', 'root', 'kill'].includes(D.DAILY[i][0]))).sort((a, b) => a[0] - b[0]).slice(0, 3);
    return order.map(([hv, i]) => { const d = D.DAILY[i], hi = W.hash(day, i, 47) < 0.5 ? 0 : 1, goal = d[0] === 'talk' ? Math.max(1, Math.min(d[2][hi], S.npcs.length)) : d[2][hi]; return { k: d[0], goal, label: d[1].replace('{n}', goal.toLocaleString()), rew: d[3] + (hi && d[2][1] !== d[2][0] ? 120 : 0) }; });
  }
  function ensureDaily() {
    const s = S.save, day = S.t.day;
    if (s.daily && s.daily.d === day) return s.daily;
    if (!s.daily || s.daily.d !== day - 1 || !s.daily.all) s.streak = 0; // 断了就从头数
    const base = {}; for (const q of dailyDef(day)) base[q.k] = s.stats[q.k] || 0;
    s.daily = { d: day, base, done: [0, 0, 0], all: 0 }; touch();
    return s.daily;
  }
  game.daily = function () {
    const dd = ensureDaily(), s = S.save;
    const tasks = dailyDef(dd.d).map((q, i) => Object.assign(q, { cur: Math.min(q.goal, (s.stats[q.k] || 0) - (dd.base[q.k] || 0)), done: !!dd.done[i] }));
    return { tasks, n: dd.done.filter(Boolean).length, all: !!dd.all, streak: s.streak || 0, bonus: 300 + 100 * Math.min(7, (s.streak || 0) + (dd.all ? 0 : 1)) };
  };
  function checkDaily() {
    if (!S.started || !W.has('board')) return; // 公告板立起来以后才有每日清单
    const dd = ensureDaily(), s = S.save, info = game.daily();
    // 卡皮的船来之前岛上还没有莓币：清单的奖励先记在公告板上（s.owed），船第一次靠岸时卡皮一起兑现
    const pay = (n) => { if (W.has('kapi')) s.coins += n; else { s.owed = (s.owed || 0) + n; if (!s.owedTold) { s.owedTold = 1; setTimeout(() => { if (!W.has('kapi')) U().toast('岛上还没有莓币呢：清单的奖励先记在公告板上，等有了买卖再兑现。'); }, 1500); } } };
    info.tasks.forEach((q, i) => {
      if (dd.done[i] || q.cur < q.goal) return;
      dd.done[i] = 1; pay(q.rew); A.play('coin'); fx('spark', S.me.x, S.me.y - 1.3, 8);
      U().toast('📋 今日清单：' + q.label + ' ✓　+' + q.rew + ' ' + D.COIN);
    });
    if (!dd.all && dd.done.every(Boolean)) {
      dd.all = 1; s.streak = (s.streak || 0) + 1;
      const bonus = 300 + 100 * Math.min(7, s.streak), pool = Object.keys(D.ITEMS).filter((id) => (id.startsWith('f_') || id.startsWith('wp_') || id.startsWith('fp_')) && D.ITEMS[id].b);
      const gift = pool.length ? pool[Math.floor(W.hash(dd.d, 9, 5) * pool.length)] : null;
      pay(bonus); A.play('fanfare'); fx('spark', S.me.x, S.me.y - 1.6, 18);
      U().toast('🎉 今日清单全部完成！连续 ' + s.streak + ' 天　+' + bonus + ' ' + D.COIN + (gift ? '，还收到了' + item(gift).n : ''));
      if (gift) game.give(gift, 1, true);
    }
    touch();
  }
  game.ensureDaily = ensureDaily;
  /* ---------- 储物柜（在家里才能存取，放在存档里） ---------- */
  game.stash = function (slot) {
    const s = S.save, it = s.inv[slot]; if (!it) return false;
    const st = s.store || (s.store = []), ex = st.find((x) => x.id === it.id);
    if (!ex && st.length >= D.STORE) { A.play('err'); U().toast('储物柜放满了'); return false; }
    if (ex) ex.n += it.n; else st.push({ id: it.id, n: it.n });
    s.inv[slot] = null; A.play('place'); touch(); U().hud(); return true;
  };
  game.unstash = function (i, all) {
    const s = S.save, st = s.store || [], it = st[i]; if (!it) return;
    const want = all ? it.n : Math.min(it.n, item(it.id).t === 'tool' ? 1 : D.MAXSTACK), left = game.add(it.id, want);
    it.n -= want - left; if (it.n <= 0) st.splice(i, 1);
    if (left === want) { A.play('err'); U().toast('背包满了'); } else A.play('pick');
    touch(); U().hud();
  };
  game.stat = stat;
  function checkAch() {
    const s = S.save;
    if (!W.has('kapi')) return; // 岛上还没有买卖（卡皮的船还没来过）：成就先攒着，船来了再一起发
    for (const [id, name, , tiers, rew] of D.ACH) {
      const v = game.statVal(id), cur = s.ach[id] || 0;
      if (cur < 3 && v >= tiers[cur]) {
        s.ach[id] = cur + 1; game.coins(rew[cur]); A.play('fanfare'); if (S.started) fx('spark', S.me.x, S.me.y - 1.3, 14);
        U().toast('🏅 成就达成：' + name + ' ' + 'ⅠⅡⅢ'[cur] + '　+' + rew[cur] + ' ' + D.COIN);
        return checkAch();
      }
    }
    U().hud();
  }

  /* ---------- 世界改动（统一走 N.patch，联机时自动同步） ---------- */
  function setObj(room, x, y, val) {
    const i = y * room.S + x;
    if (val) room.ovr.set(i, val); else room.ovr.delete(i);
    N.patch(room.interior ? 'h.me' : 'i.' + (x >> 4) + '.' + (y >> 4), { ['o' + i]: val || 0 });
  }
  function removeObj(room, x, y) {
    const i = y * room.S + x, o = room.ovr.get(i), t = S.t;
    if (room.interior) return setObj(room, x, y, 0);
    const live = o && o.k !== 'e' && o.k !== 'gone' && !(o.k === 'cut' && t.gm - o.t >= W.REGROW);
    if (live) return setObj(room, x, y, room.base[i] ? { k: 'e' } : 0);
    if (room.base[i]) return setObj(room, x, y, { k: 'e' });
    setObj(room, x, y, { k: 'gone', d: t.day });
  }
  function setGround(x, y, g) {
    const r = S.island, i = y * r.S + x;
    r.gov.set(i, g); N.patch('i.' + (x >> 4) + '.' + (y >> 4), { ['g' + i]: g });
    BI.R.redrawTile(x, y);
  }
  function applyDocs() {
    for (const key in N.docs) if (key.startsWith('i.')) {
      const f = N.docs[key];
      for (const k in f) {
        const i = +k.slice(1);
        if (k[0] === 'o') { if (f[k]) S.island.ovr.set(i, f[k]); } else if (k[0] === 'g') S.island.gov.set(i, f[k]);
      }
    }
  }
  game.houseDoc = () => N.docs['h.me'];

  /* ---------- 特效 ---------- */
  function float(text, col) {
    // 同一样东西连着进账（连锁、摇树）合成一行「+3 樱桃」，不堆成一长串
    const m = /^\+(\d+) (.+)$/.exec(text);
    if (m) { const same = S.floats.find((f) => f.item === m[2] && f.t < 0.6); if (same) { same.n += +m[1]; same.text = '+' + same.n + ' ' + m[2]; same.t = Math.min(same.t, 0.12); return; } }
    S.floats.push({ text, col: col || '#fff', x: S.me.x, y: S.me.y - 1.6 - S.floats.filter((f) => f.t < 0.4).length * 0.45, t: 0, item: m ? m[2] : null, n: m ? +m[1] : 0 });
  }
  game.float = float;
  function fx(kind, x, y, n, col) {
    for (let i = 0; i < (n || 6); i++) {
      const p = { k: kind, x: x + (rnd() - 0.5) * 0.6, y: y + (rnd() - 0.5) * 0.4, vx: (rnd() - 0.5) * 2.4, vy: -1 - rnd() * 2.2, t: 0, life: 0.5 + rnd() * 0.4, col };
      if (kind === 'puff') { p.x = x + (rnd() - 0.5) * 0.3; p.y = y + (rnd() - 0.5) * 0.15; p.vx *= 0.3; p.vy = -0.25 - rnd() * 0.3; p.g = 0; p.life = 0.3 + rnd() * 0.25; } // 脚边的尘土
      else if (kind === 'spark') { const a = rnd() * 6.283, v = 1.2 + rnd() * 2.2; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v * 0.8 - 0.8; p.g = 1.6; p.life = 0.55 + rnd() * 0.5; } // 闪光
      else if (kind === 'chip') { const a = rnd() * 6.283, v = 1.5 + rnd() * 2; p.vx = Math.cos(a) * v; p.vy = -1.2 - rnd() * 2.2; p.g = 9; p.life = 0.35 + rnd() * 0.25; } // 木屑
      else if (kind === 'leaf') { p.vx = (rnd() - 0.5) * 3; p.vy = -0.4 - rnd() * 1.4; p.g = 2.4; p.life = 0.8 + rnd() * 0.6; } // 飘落的叶子
      S.fx.push(p);
    }
  }
  // 每一下有收获的动作都报给快节奏模块（手速连击、限时挑战、冲分）
  const hit = (k, x, y) => { if (BI.P) BI.P.hit(k, x, y); };
  game.fx = fx; game.setGround = setGround; game.setObj = setObj; game.removeObj = removeObj; game.touch = touch;

  /* ---------- 位置 / 碰撞 ---------- */
  function canStand(x, y) {
    const r = S.room, t = S.t;
    for (const [ox, oy] of [[-0.28, -0.3], [0.28, -0.3], [-0.28, 0.1], [0.28, 0.1]]) if (W.solidAt(r, Math.floor(x + ox), Math.floor(y + oy), t)) return false;
    return true;
  }
  let fOv = null; // 智能选目标时临时换掉「面前那格」
  function front() {
    if (fOv) return fOv;
    const m = S.me, px = Math.floor(m.x), py = Math.floor(m.y - 0.1);
    return { x: px + DX[m.dir], y: py + DY[m.dir], px, py };
  }
  game.front = front;
  function unstick() {
    const m = S.me; if (canStand(m.x, m.y)) return;
    for (let r = 1; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = Math.floor(m.x) + dx + 0.5, y = Math.floor(m.y) + dy + 0.6;
      if (canStand(x, y)) { m.x = x; m.y = y; return; }
    }
  }
  const busy = () => S.me.lock > 0 || S.hold || U().blocking();

  /* ---------- 房屋进出 ---------- */
  game.enterHouse = function (silent) {
    flushDrops(); S.room = W.makeHouse(game.houseDoc()); S.inHouse = true;
    S.me.x = S.room.mat.x + 0.5; S.me.y = S.room.mat.y + 0.55; S.me.dir = 3;
    S.bugs.length = 0; S.fish.length = 0; S.fishing = null;
    if (!silent) { A.play('door'); S.fade = 1; }
  };
  game.exitHouse = function () {
    const b = W.BUILD.find((b) => b.owner === 'me');
    S.room = S.island; S.inHouse = false;
    S.me.x = b.door[0] + 0.5; S.me.y = b.door[1] + 1.6; S.me.dir = 0;
    A.play('door'); S.fade = 1; unstick();
  };
  game.goHome = function () {
    if (S.fishing) return;
    if (S.inHouse) { U().toast('你已经在家里了'); return; }
    if (!W.has('home') && !W.tentPos()) { A.play('err'); U().toast('还没有家呢——先找块空地把帐篷搭起来吧'); return; }
    const b = W.BUILD.find((b) => b.owner === 'me');
    S.me.x = b.door[0] + 0.5; S.me.y = b.door[1] + 1.6; S.me.dir = 3; S.fade = 1; A.play('door'); unstick();
  };
  game.upgradeHouse = function () {
    const doc = game.houseDoc(), nx = D.HOUSE[(doc.lv || 1) + 1];
    if (!nx || !W.has('home')) return;
    if (S.save.coins < nx.cost) { A.play('err'); U().toast(D.COIN + '不够'); return; }
    game.coins(-nx.cost); N.patch('h.me', { lv: doc.lv + 1 }); A.play('fanfare');
    U().toast('🏠 房子扩建完成！现在是 ' + nx.w + '×' + nx.h + ' 的大房间');
    if (S.inHouse) { const m = S.me, x = m.x, y = m.y; game.enterHouse(true); m.x = x; m.y = y; }
  };
  game.setRoof = function (i) { N.patch('h.me', { rc: i }); };

  /* ---------- 工具腰带：五样工具挂在身上，不占背包、不用切换 ---------- */
  const TL = D.TOOLS;
  game.tool = (id) => (S.save && S.save.tools && S.save.tools[id]) || null;
  game.hasTool = (id) => !!game.tool(id);
  game.toolMax = (id, lv) => { const tl = game.tool(id); return TL[id].dur[lv != null ? lv : tl ? tl.lv : 0]; };
  game.dull = (id) => { const tl = game.tool(id); return !!tl && tl.d <= 0; };
  game.toolName = (id, lv) => TL[id].n[lv != null ? lv : (game.tool(id) || { lv: 0 }).lv];
  // 拿到一把工具（已经有同档或更好的就不变）
  function grantTool(id, lv) {
    const s = S.save; s.tools = s.tools || {};
    const cur = s.tools[id]; if (cur && cur.lv >= lv) return false;
    s.tools[id] = { lv, d: TL[id].dur[lv] }; touch(); U().hud(); return true;
  }
  game.grantTool = grantTool;
  // 用一下磨损一点；磨到 0 就「钝了」：还能用，只是费劲
  function wear(id, n) {
    const tl = game.tool(id); if (!tl || tl.d <= 0) return;
    const was = tl.d; tl.d = Math.max(0, tl.d - (n || 1)); touch();
    if (tl.d === 0) { A.play('warn'); U().toast(game.toolName(id) + '钝了——还能用，就是费劲。到工作台修一修吧。'); U().hud(); }
    else if (was > game.toolMax(id) * 0.2 && tl.d <= game.toolMax(id) * 0.2) { U().toast(game.toolName(id) + '有点钝了'); U().hud(); }
  }
  game.wear = wear;
  function toolMissing(id) { A.play('err'); U().toast('还没有' + item(id).n + '——' + TL[id].from + '。'); }
  game.repairCost = (id) => { const tl = game.tool(id); return tl ? D.TOOL_FIX[tl.lv] : null; };
  game.upgradeCost = (id) => { const tl = game.tool(id); return tl && tl.lv < 2 ? D.TOOL_UP[tl.lv + 1] : null; };
  game.canPay = (need) => !!need && Object.keys(need).every((k) => haveMat(k) >= need[k]);
  function payMats(need) {
    for (const k in need) {
      const n = need[k], inBag = Math.min(n, game.count(k)); if (inBag) game.take(k, inBag);
      if (n > inBag) { const st = stored(k); st.n -= n - inBag; if (st.n <= 0) S.save.store.splice(S.save.store.indexOf(st), 1); } // 背包不够的从家里储物柜扣
    }
  }
  game.repairTool = function (id) {
    const tl = game.tool(id), need = game.repairCost(id);
    if (!tl || tl.d >= game.toolMax(id) || !game.canPay(need)) { A.play('err'); return false; }
    payMats(need); tl.d = game.toolMax(id); touch(); U().hud();
    A.play('bash'); setTimeout(() => A.play('ok'), 160); U().toast(game.toolName(id) + '修好了，又跟新的一样'); stat('craft'); return true;
  };
  game.upgradeTool = function (id) {
    const tl = game.tool(id), need = game.upgradeCost(id);
    if (!tl || !need || !game.canPay(need)) { A.play('err'); return false; }
    payMats(need); tl.lv++; tl.d = game.toolMax(id); touch(); U().hud();
    A.play('bash'); setTimeout(() => A.play('bash'), 160); setTimeout(() => A.play('fanfare'), 360); fx('spark', S.me.x, S.me.y - 1.2, 12);
    U().toast('换成了' + game.toolName(id) + '！'); stat('craft'); return true;
  };
  // 每档工具的手感（钝了以后打折扣）
  const axeHits = () => TL.axe.hits[game.tool('axe').lv] * (game.dull('axe') ? 2 : 1);
  const netReach = () => (game.hasTool('net') ? (game.dull('net') ? 0.9 : TL.net.reach[game.tool('net').lv]) : 1.15);
  game.netReach = netReach;
  const rodWin = () => (game.hasTool('rod') ? TL.rod.win[game.tool('rod').lv] * (game.dull('rod') ? 0.75 : 1) : 1);
  const rodRare = () => (game.hasTool('rod') && !game.dull('rod') ? TL.rod.rare[game.tool('rod').lv] : 1);
  const rockMax = () => TL.shovel.rock[game.tool('shovel').lv];
  game.rockMax = rockMax;
  Object.assign(game, { axeHits, rodWin, rodRare }); // 测试和工作台说明用

  /* ---------- 一个行动键：看面前是什么，自动决定做什么 ---------- */
  function swing(tool, dur) { S.me.act = { k: 'swing', t: 0, dur: dur || 0.32, tool }; S.me.lock = dur || 0.32; }
  game.swing = swing;
  const PICKS = { it: 1, shell: 1, weed: 1, mush: 1, twig: 1, pebble: 1 };
  const MOVABLE = { campfire: 'k_fire', wbench: 'k_wbench', board: 'k_board' }; // 可以长按挪走的营地设施
  game.MOVABLE = MOVABLE;
  function frontPerson(f) {
    const m = S.me; let best = null, bd = 1.3;
    for (const n of people()) if (n.st) { const d = Math.min(Math.hypot(n.st.x - (f.x + 0.5), n.st.y - (f.y + 0.6)), Math.hypot(n.st.x - m.x, n.st.y - m.y) - 0.2); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  function bugNear(f) {
    const cx = f.x + 0.5, cy = f.y + 0.5, m = S.me, r = netReach(); let best = null, bd = 9;
    for (const b of S.bugs) { if (b.flee) continue; const d = Math.min(Math.hypot(b.x - cx, b.y - cy), Math.hypot(b.x - m.x, b.y - (m.y - 0.3)) + 0.35); if (d < r && d < bd) { bd = d; best = b; } }
    return best;
  }
  const A_ = (k, label, icon, run, x) => Object.assign({ k, label, icon, run }, x || {});
  // 规划好要盖东西的地
  const PLAN_MSG = '这里是规划好的建设用地，先留着吧（公告板上能看到要建什么）', PLAN_MSG0 = '这块地留给以后的村子，往旁边挪一挪吧';
  const planMsg_ = () => (W.has('board') ? PLAN_MSG : PLAN_MSG0);
  // 搭帐篷、放东西时可以顺手收走的小东西
  const SMALL = { weed: 1, twig: 1, pebble: 1, shell: 1, mush: 1 };
  // 这里能不能放东西：返回 '' 表示可以，否则是原因
  function placeWhy(x, y, solid, soft) {
    const room = S.room, t = S.t, m = S.me, i = y * room.S + x;
    const meX = Math.floor(m.x), meY = Math.floor(m.y - 0.1);
    if (room.interior) {
      if ((room.mat.x === x && room.mat.y === y) || W.objAt(room, x, y, t) || W.solidAt(room, x, y, t)) return '这里放不下';
      return solid && x === meX && y === meY ? '这里放不下' : '';
    }
    if (x < 2 || y < 2 || x >= W.MW - 2 || y >= W.MH - 2) return '这里放不下';
    const g = W.gAt(room, x, y);
    if (W.isWater(g) || g === Gd.VOID || g === Gd.BRIDGE) return '这里放不下';
    const ob = W.objAt(room, x, y, t);
    if (ob ? !(soft && SMALL[ob.k]) : W.solidAt(room, x, y, t)) return '这里放不下';
    if (room.plan && room.plan[i]) return planMsg_();
    if (W.doorAt(x, y - 1) || W.doorAt(x, y)) return '别挡住门口';
    if (reservedTile(x, y)) return '这里要留着走路';
    if (solid && x === meX && y === meY) return '这里放不下';
    if (solid && !keepsOpen([[x, y]])) return '这样会把路堵死——留个口子吧';
    return '';
  }
  game.placeWhy = placeWhy; game.reservedTile = (x, y) => reservedTile(x, y);
  // 一些不能堵的格子：卡皮站的码头、访客的露营地、牧场门口、上岸的地方
  function reservedTile(x, y) {
    const near = (p, r) => Math.abs(p[0] - x) <= (r || 0) && Math.abs(p[1] - y) <= (r || 0);
    const R = W.RANCH;
    return near([Math.floor(W.PIER.keeper[0]), Math.floor(W.PIER.keeper[1])], 1) || near([55, 9], 1) || near([56, 10], 1) || near(R.out) || near([R.out[0], R.out[1] + 1]) || near(R.gate) || near([Math.floor(W.LAND.x), Math.floor(W.LAND.y)], 1) || (y >= 27 && y <= 28 && x >= 41 && x <= 43); // 卡皮小摊的位置
  }
  // 把这些格子变成挡路的以后，周围能走的地方还连在一起吗（不能把自己、门口或别人围死）
  function keepsOpen(tiles) {
    const room = S.room, t = S.t, R = 16, set = new Set(tiles.map(([x, y]) => x + ',' + y));
    const x0 = Math.min(...tiles.map((p) => p[0])) - R, x1 = Math.max(...tiles.map((p) => p[0])) + R, y0 = Math.min(...tiles.map((p) => p[1])) - R, y1 = Math.max(...tiles.map((p) => p[1])) + R;
    const free = (x, y) => !set.has(x + ',' + y) && !W.solidAt(room, x, y, t);
    const nb = [];
    for (const [x, y] of tiles) for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (free(X, Y)) nb.push([X, Y]); }
    const seen = new Map(); let groups = 0, closed = 0;
    for (const [sx, sy] of nb) {
      if (seen.has(sx + ',' + sy)) continue;
      groups++; let open = false; const q = [[sx, sy]]; seen.set(sx + ',' + sy, groups);
      while (q.length) {
        const [x, y] = q.pop();
        if (x <= x0 || x >= x1 || y <= y0 || y >= y1) { open = true; continue; }
        for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d], k = X + ',' + Y; if (!seen.has(k) && free(X, Y)) { seen.set(k, groups); q.push([X, Y]); } }
      }
      if (!open) closed++;
    }
    return groups <= 1 || !closed;
  }
  game.keepsOpen = keepsOpen;
  // 帐篷占 3×2 格，门朝下；面朝哪边就搭在哪边
  function tentRect(f) {
    const d = S.me.dir;
    const x = d === 1 ? f.x - 2 : d === 2 ? f.x : f.x - 1, y = d === 0 ? f.y : d === 3 ? f.y - 1 : f.y - 1;
    return { x, y };
  }
  function tentWhy(f) {
    if (S.room.interior) return '帐篷要搭在外面';
    const { x, y } = tentRect(f), tiles = [], m = S.me;
    for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 3; xx++) { const w = placeWhy(xx, yy, false, true); if (w) return w === PLAN_MSG || w === PLAN_MSG0 ? w : '这里不够宽——帐篷要一块 3×2 的空地'; tiles.push([xx, yy]); }
    const dx = x + 1, dy = y + 2;
    if (S.room.plan && S.room.plan[dy * S.room.S + dx]) return planMsg_();
    if (W.solidAt(S.room, dx, dy, S.t)) return '帐篷门口要留出走路的地方';
    if (tiles.some(([a, b]) => a === Math.floor(m.x) && b === Math.floor(m.y - 0.1))) return '这里不够宽——帐篷要一块 3×2 的空地';
    if (!keepsOpen(tiles)) return '这样会把路堵死——留个口子吧';
    return '';
  }
  // 帐篷占的 6 格 + 门口那一格
  function tentFoot(f) { const { x, y } = tentRect(f), a = []; for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 3; xx++) a.push([xx, yy]); a.push([x + 1, y + 2, 1]); return a; }
  // 手上的东西要放在哪：附上落位的格子（画预览用）和"本来想做什么"（放不了时按钮上也写着）
  function placeInfo(it, f) {
    const a = placeInfo0(it, f); if (!a) return a;
    const def = item(it.id), tent = it.id === 'k_tent';
    if (def.t !== 'wall' && def.t !== 'floor' && !(tent && (S.room.interior || W.tentPos() || W.has('home')))) a.foot = tent ? tentFoot(f) : [[f.x, f.y]];
    if (a.bad) a.want = tent ? '搭帐篷' : def.t === 'build' ? '铺路' : def.t === 'furn' || def.t === 'kit' ? '放下' + def.n : def.t === 'wall' || def.t === 'floor' ? '换上' + def.n : '种下' + def.n;
    return a;
  }
  function placeInfo0(it, f) {
    const def = item(it.id), room = S.room, t = S.t, i = f.y * room.S + f.x, g = W.gAt(room, f.x, f.y), o = W.objAt(room, f.x, f.y, t);
    const no = (why) => A_('none', '', it.id, () => { A.play('err'); U().toast(why); if (/规划|留给以后/.test(why)) BI.R.planUntil = performance.now() + 3000; }, { bad: why });
    const planMsg = !room.interior && room.plan && room.plan[i] ? planMsg_() : '';
    switch (def.t) {
      case 'seed':
        if (room.interior || o || room.block[i] || (g !== Gd.GRASS && g !== Gd.SOIL)) return no('种子要种在空的草地或翻过的土上');
        if (planMsg) return no(planMsg);
        return A_('plant', '种下' + def.n, it.id, () => plantSeed(it, f, g));
      case 'flower':
        if (room.interior || o || room.block[i] || (g !== Gd.GRASS && g !== Gd.SOIL)) return no('花要种在空的草地上');
        if (planMsg) return no(planMsg);
        return A_('plant', '种下' + def.n, it.id, () => { setObj(room, f.x, f.y, { k: 'fl', v: it.id }); game.takeSlot(S.save.sel); A.play('plant'); stat('plant'); });
      case 'sapling': case 'fruit': {
        if (room.interior) return null;
        const kind = def.tree || it.id, sand = !!D.TREES[kind].sand;
        let ok = !o && g === (sand ? Gd.SAND : Gd.GRASS) && !room.block[i];
        if (ok) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = W.objAt(room, f.x + dx, f.y + dy, t); if (n && (n.k === 'tree' || n.k === 'cut')) ok = false; }
        if (!ok) return def.t === 'fruit' ? null : no(sand ? '椰子要种在空的沙滩上，旁边不能有别的树' : '要种在空的草地上，旁边不能紧挨着别的树');
        if (planMsg) return no(planMsg);
        return A_('plant', '种下' + def.n, it.id, () => { setObj(room, f.x, f.y, { k: 'tree', v: kind, p: t.gm }); game.takeSlot(S.save.sel); A.play('plant'); stat('plant'); U().toast('种下了' + D.TREES[kind].n + '，3 天后长大'); });
      }
      case 'furn': {
        const why = placeWhy(f.x, f.y, !!def.solid); if (why) return no(why);
        return A_('place', '放下' + def.n, it.id, () => { setObj(room, f.x, f.y, { k: 'f', v: it.id }); game.takeSlot(S.save.sel); A.play('place'); if (it.id !== 'f_fence') stat('furn'); });
      }
      case 'build': { // 铺路砖
        if (room.interior || o || room.block[i] || !(g === Gd.GRASS || g === Gd.SAND || g === Gd.SOIL)) return no('铺路砖要铺在空的草地或沙地上');
        if (planMsg) return no(planMsg);
        return A_('pave', '铺路', it.id, () => { setGround(f.x, f.y, Gd.PAVE); game.takeSlot(S.save.sel); A.play('place'); A.play('step', 'stone'); fx('dust', f.x + 0.5, f.y + 0.6, 4, '#c8c0b0'); });
      }
      case 'kit': {
        if (it.id === 'k_tent') {
          if (W.tentPos() || W.has('home')) return no('你已经有住的地方了');
          const why = tentWhy(f); if (why) return no(why);
          return A_('place', '搭帐篷', it.id, () => pitchTent(f));
        }
        const why = room.interior ? '这个要放在外面' : placeWhy(f.x, f.y, true); if (why) return no(why);
        return A_('place', '放下' + def.n, it.id, () => placeKit(it.id, f));
      }
      case 'wall': case 'floor':
        if (!S.inHouse) return no('只能在自己家里使用');
        return A_('place', '换上' + def.n, it.id, () => { N.patch('h.me', def.t === 'wall' ? { wl: def.v } : { fl: def.v }); if (def.t === 'wall') room.wl = def.v; else room.fl = def.v; game.takeSlot(S.save.sel); A.play('place'); U().toast('换上了' + def.n); });
      default: return null;
    }
  }
  function plantSeed(it, f, g) {
    const room = S.room, t = S.t, def = item(it.id);
    if (g === Gd.GRASS) { setGround(f.x, f.y, Gd.SOIL); A.play('dig'); fx('dust', f.x + 0.5, f.y + 0.6, 5, '#8a5a38'); } // 草地：顺手翻好土再种
    setObj(room, f.x, f.y, { k: 'crop', v: def.crop, p: t.gm, b: 0 }); game.takeSlot(S.save.sel); A.play('plant'); fx('dust', f.x + 0.5, f.y + 0.6, 4, '#8a5a38');
    swing('shovel', 0.26);
  }
  // 建造模式：在指定格子放下背包里的东西 / 收起格子上的东西（返回 '' 表示放好了，否则是原因）
  game.placeAt = function (id, x, y) {
    const inv = S.save.inv, idx = inv.findIndex((it) => it && it.id === id); if (idx < 0) return '背包里没有';
    const old = S.save.sel; S.save.sel = idx;
    try { const a = placeInfo(inv[idx], { x, y }); if (!a || !a.run) return '这里放不下'; if (a.bad) return a.bad; a.run(); return ''; } finally { S.save.sel = old; }
  };
  game.pickAt = function (x, y) { const fn = pickInfo(W.objAt(S.room, x, y, S.t), { x, y }); if (fn) { fn(); return true; } return false; };
  game.payMats = (need) => payMats(need);
  // 长按能收起来的东西
  function pickInfo(o, at) {
    const room = S.room, t = S.t;
    if (o) {
      if (o.k === 'f') return () => { if (game.add(o.v, 1)) { A.play('err'); U().toast('背包满了'); } else { removeObj(room, at.x, at.y); A.play('pick'); float('收好了' + item(o.v).n, '#fff8d0'); } };
      if (o.k === 'fl') return () => { game.give(o.v); removeObj(room, at.x, at.y); A.play('dig'); };
      if (o.k === 'tree' && o.p != null && W.treeStage(o, t.gm) === 0) return () => { game.give(D.TREES[o.v].fruit || 's_' + o.v); removeObj(room, at.x, at.y); A.play('dig'); };
      if (o.k === 'pub' && MOVABLE[o.v] && room.ovr.get(at.y * room.S + at.x) === o) return () => { if (game.add(MOVABLE[o.v], 1)) { A.play('err'); U().toast('背包满了'); return; } removeObj(room, at.x, at.y); A.play('pick'); float('收好了' + item(MOVABLE[o.v]).n, '#fff8d0'); };
      return null;
    }
    if (room.interior) return null;
    const i = at.y * room.S + at.x, g = W.gAt(room, at.x, at.y), g0 = room.ground[i];
    if (g === Gd.PAVE) return () => { setGround(at.x, at.y, g0 === Gd.PAVE ? Gd.GRASS : g0); game.give('pave'); A.play('dig'); };
    if (g === Gd.SOIL && g0 !== Gd.SOIL) return () => { setGround(at.x, at.y, g0); A.play('dig'); fx('dust', at.x + 0.5, at.y + 0.6, 4, '#6a9a48'); };
    return null;
  }
  function actInfo() {
    if (!S.started) return null;
    if (S.fishing) return A_('reel', S.fishing.state === 'bite' ? '快收竿！' : '收竿', 'rod', reel);
    if (BI.X) { const xa = BI.X.actInfo(); if (xa) return xa; } // 天外来客：手套、飞船舱、巨大化的东西
    const f = front(), room = S.room, t = S.t, m = S.me, out = !room.interior;
    const it = S.save.inv[S.save.sel], def = it && item(it.id);
    if (out) {
      if (it && it.id === 'gong' && BI.M.gongNear()) return A_('gong', '敲锣', 'gong', () => BI.M.gong());
      if (BI.M.swingTarget()) { const tl = game.hasTool('axe') ? 'axe' : 'shovel'; return A_('hit', '赶走它', tl, () => BI.M.swing(tl), { atk: 1 }); }
      const p = frontPerson(f); if (p) return A_('talk', '和' + p.def.n + '说话', 'ui_talk', () => game.talk(p));
      const mp = BI.M.prompt(); if (mp) return A_('mob', mp, 'ui_hand', () => BI.M.interact());
    }
    // 先看面前，再看脚下（捡东西、贴地的家具）
    let o = W.objAt(room, f.x, f.y, t), at = f;
    const under = W.objAt(room, f.px, f.py, t), feet = { x: f.px, y: f.py };
    if ((!o || !PICKS[o.k]) && under && PICKS[under.k]) { o = under; at = feet; }
    if (o && PICKS[o.k]) {
      const nm = o.k === 'twig' ? '树枝' : o.k === 'pebble' ? '小石子' : item(o.v || o.k).n;
      return A_('pick', o.k === 'weed' ? '拔草' : o.k === 'mush' ? '采蘑菇' : '捡起' + nm, o.k === 'it' ? o.v : o.k === 'shell' ? o.v : o.k === 'twig' ? 'branch' : o.k === 'pebble' ? 'stone' : o.k, () => pickUp(o, at));
    }
    // 虫子：在网够得着的地方
    if (out && bugNear(f)) return game.hasTool('net') ? A_('net', '捕虫', 'net', () => useNet(f)) : A_('net', '捕虫', 'net', () => toolMissing('net'), { dim: 1 });
    if (out && m.dir === 3) { const b = W.doorAt(f.x, f.y); if (b) return A_('door', b.name ? '进入' + b.name : b.owner ? (W.has('home') ? '回家' : '钻进帐篷') : b.npc ? D.NPCS.find((n) => n.id === b.npc).n + (W.bState(b) === 'tent' ? '的帐篷' : '的家') : '看看', 'ui_door', () => doorAction(b), { pick: b.owner && !W.has('home') ? packTent : null }); }
    if (o) {
      const i = at.y * room.S + at.x, pick = pickInfo(o, at);
      switch (o.k) {
        case 'crop': {
          const st = W.cropStage(o, t.gm), c = D.CROPS[o.v];
          if (st >= 3) return A_('harvest', '收获' + c.n, o.v, () => harvest(o, at));
          if (o.wd === t.day) return A_('none', c.n + '（今天浇过了）', o.v, () => U().toast(c.n + '还没成熟（今天浇过水了）'));
          return game.hasTool('can') ? A_('water', '浇水', 'can', () => useCan(f), { repeat: 1 }) : A_('water', '浇水', 'can', () => toolMissing('can'), { dim: 1 });
        }
        case 'tree': {
          const st = W.treeStage(o, t.gm);
          if (st < 1) return A_('none', '小树苗', D.TREES[o.v].fruit || 's_' + o.v, () => U().toast('小芽正在努力长大（长按可以移栽）'), { pick });
          if (W.hasFruit(o, t.gm)) return A_('shake', '摇树摘果子', D.TREES[o.v].fruit, () => shakeTree(o, at));
          return A_('chop', '砍树', 'axe', () => chop(o, f), { repeat: 1, atk: 1 });
        }
        case 'cut': { // 树桩：斧头或铲子都能把树根挖出来，挖掉的地方就空出来了
          const tool = game.hasTool('axe') ? 'axe' : game.hasTool('shovel') ? 'shovel' : null;
          if (!tool) return A_('root', '挖树根', 'root', () => toolMissing('axe'), { dim: 1, atk: 1 });
          return A_('root', '挖树根', 'root', () => digRoot(o, f, tool), { repeat: 1, atk: 1 });
        }
        case 'rub': return A_(game.hasTool('shovel') ? 'dig' : 'pick', '扒开碎石堆', 'rubble', () => clearRub(o, f), { repeat: 1, atk: 1 });
        case 'rock': return A_('rock', o.d === t.day && o.n >= rockMax() ? '石头（今天敲完了）' : '敲石头', 'shovel', () => hitRock(f, o), { repeat: 1, atk: 1 });
        case 'dig': return A_('dig', '挖宝', 'shovel', () => digSpot(f), { atk: 1 });
        case 'fl': return A_('none', item(o.v).n, o.v, () => U().toast(item(o.v).n + '开得正好（长按可以移栽）'), { pick });
        case 'pub': {
          if (o.v === 'spot') break;
          const lbl = { rowboat: '看看小船', rowboat_: '看看小船', board: '看公告板', wbench: '使用工作台', stall: '逛逛卡皮的小摊', stall_: '逛逛卡皮的小摊', site: '看看告示牌', campfire: '烤烤火', log: '坐一会儿', fount: '看看喷泉', bench: '坐一会儿' }[o.v] || BI.M.pubPrompt(o.v.replace('_', ''));
          const icon = { board: 'k_board', wbench: 'ui_hammer', campfire: 'k_fire', stall: 'ui_coin', stall_: 'ui_coin', site: 'k_board' }[o.v] || 'ui_hand';
          return A_('use', lbl || '看看', icon, () => usePub(o), { pick: MOVABLE[o.v] ? pick : null });
        }
        case 'f': {
          const fd = item(o.v);
          if (fd.use === 'craft') return A_('use', '使用工作台', 'ui_hammer', () => U().open('craft'), { pick });
          if ((o.v === 'f_bed' || o.v === 'f_bedroll') && S.inHouse) return A_('use', '睡到明天早上', 'ui_moon', game.sleep, { pick });
          return A_('none', fd.n, o.v, () => U().toast(fd.n + '（长按可以收起来）'), { pick, hint: 1 });
        }
      }
    }
    if (out) {
      if (room.block[f.y * room.S + f.x]) {
        const b = W.BUILD.find((b) => f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.h);
        if (b && b.owner && W.bState(b) === 'tent') return A_('none', '我的帐篷', 'ui_tent', () => U().toast('门在下面中间（长按可以收起帐篷）'), { pick: packTent, hint: 1 });
        if (b && W.bState(b) === 'lot') return A_('use', '看看空地', 'k_board', () => { if (b.npc && D.NPCS.find((n) => n.id === b.npc)) U().open('board', 0); else U().toast('空地 —— 以后会有新邻居搬来'); });
      }
      const g = W.gAt(room, f.x, f.y);
      if (W.isWater(g)) return game.hasTool('rod') ? A_('cast', '钓鱼', 'rod', () => castRod(f)) : A_('cast', '钓鱼', 'rod', () => toolMissing('rod'), { dim: 1 });
    } else if (f.px === room.mat.x && f.py === room.mat.y) return A_('exit', '出门', 'ui_door', game.exitHouse);
    // 手上选中的东西能放 / 能种
    // 外星人来袭时：对着空地用浇水壶泼一滩水当陷阱（手上拿的是种子也先泼水；要摆的炮塔、家具照常能摆）
    const pour = out && !o && game.hasTool('can') && BI.Z && BI.Z.canPour && BI.Z.canPour(f.x, f.y) ? A_('water', '泼水', 'can', () => useCan(f), { repeat: 1 }) : null;
    if (it) { const pl = placeInfo(it, f); if (pl && !(pour && pl.k === 'plant')) { const pk = !o && pickInfo(null, f); if (pk) pl.pick = pk; return pl; } }
    if (pour) return pour;
    const pk = !o && pickInfo(null, f);
    if (pk) return A_('none', W.gAt(room, f.x, f.y) === Gd.PAVE ? '铺路砖' : '翻过的土', W.gAt(room, f.x, f.y) === Gd.PAVE ? 'pave' : 'shovel', () => U().toast('长按可以恢复成原来的地面'), { pick: pk, hint: 1 });
    // 脚下贴地的家具（地毯、坐垫、睡袋）：长按收起
    if (under && under.k === 'f' && under.v === 'f_bedroll' && S.inHouse) return A_('use', '睡到明天早上', 'ui_moon', game.sleep, { pick: pickInfo(under, feet) });
    if (under && under.k === 'f' && !item(under.v).solid) { const pu = pickInfo(under, feet); if (pu) return A_('none', item(under.v).n, under.v, () => U().toast(item(under.v).n + '（长按可以收起来）'), { pick: pu, hint: 1 }); }
    return null;
  }
  game.actInfo = actInfo; game.pickInfo = pickInfo; game.A_ = A_;
  /* ---------- 三种按键 ----------
     攻击键（J / Z / 手机「攻击」）：只打——外星人、野兽 → 树、石头、树桩、碎石堆 → 没东西就空挥一下。绝不会种东西、甩鱼竿。
     互动键（F）：只用手——说话、捡、收获、种、浇水、摆放、钓鱼、收编……
     智能键（空格 / E / 回车 / 手机大按钮）：平时做面前最该做的事；附近有外星人或野兽时，自动变成攻击。
     选目标：面前那格没有能做的事，就看看斜前方、身边那格（人站在两格之间时更靠近的那边），不用站得很正。 */
  let curMode = null;
  game.mode = () => curMode;
  const OKM = { atk: (a) => !!a.atk, use: (a) => !a.atk };
  function cands() {
    const m = S.me, px = Math.floor(m.x), py = Math.floor(m.y - 0.1), d = m.dir, F = { x: px + DX[d], y: py + DY[d], px, py };
    const out = [F], side = d === 1 || d === 2 ? [0, 1] : [1, 0], off = side[0] ? m.x - (px + 0.5) : m.y - 0.1 - (py + 0.5), sg = off >= 0 ? 1 : -1;
    out.push({ x: F.x + side[0] * sg, y: F.y + side[1] * sg, px, py }); // 斜前方（靠近的那边）
    out.push({ x: px + side[0] * sg, y: py + side[1] * sg, px, py, beside: 1 }); // 身边
    if (Math.abs(off) < 0.2) out.push({ x: F.x - side[0] * sg, y: F.y - side[1] * sg, px, py }); // 正中间：另一边的斜前方也看看
    return out;
  }
  const inCombat = () => !S.room.interior && ((BI.Z && BI.Z.foeNear && BI.Z.foeNear(4.5)) || (BI.M.hostileNear && BI.M.hostileNear(3.2)));
  game.inCombat = inCombat;
  function airSwing() {
    const tl = game.hasTool('axe') ? 'axe' : game.hasTool('shovel') ? 'shovel' : 'ui_hand';
    return A_('swing', '挥一下', tl === 'ui_hand' ? 'cd_fist' : tl, () => { game.swing(tl === 'ui_hand' ? 'ui_glove' : tl, 0.2); A.play('whoosh'); BI.R.kick(DX[S.me.dir] * 1.2, DY[S.me.dir] * 1); }, { atk: 1, air: 1 });
  }
  function pickAct(mode) {
    if (!S.started) return null;
    if (S.fishing || S.carry) return actInfo(); // 收竿、扔东西：照旧
    if (mode !== 'use' && inCombat()) { // 打架的时候：智能键只打（打残了的能收编），不会去种树、钓鱼
      if (!mode) { curMode = 'tame'; try { const t = actInfo(); if (t && t.k === 'cap') return t; } finally { curMode = null; } }
      mode = 'atk';
    }
    curMode = mode;
    try {
      const list = cands(); let first = null;
      for (let i = 0; i < list.length; i++) {
        fOv = i ? list[i] : null; let a;
        try { a = actInfo(); } finally { fOv = null; }
        if (a && mode && !OKM[mode](a)) a = null;
        if (a && i && (a.k === 'cast' || a.k === 'door' || a.k === 'exit' || a.k === 'throw' || a.k === 'reel' || (a.foot && !a.atk))) a = null; // 钓鱼、进门、摆东西只认正前方
        if (!i) first = a;
        if (a && a.k !== 'none' && !a.dim) { if (i) a.at = list[i]; return a; }
      }
      if (first) return first;
      return mode === 'atk' ? airSwing() : null;
    } finally { curMode = null; }
  }
  game.pickAct = pickAct;
  game.smartInfo = () => pickAct(null);
  function faceAt(t) { if (!t) return; const m = S.me, dx = t.x - t.px, dy = t.y - t.py; if (dx || dy) m.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; }
  function runAt(a, fn) {
    if (!a.at) return fn();
    faceAt(a.at); fOv = a.at.beside ? null : a.at; // 身边那格：先转过去，转过去以后它就是正前方
    try { return fn(); } finally { fOv = null; }
  }
  game.runAt = runAt;
  // 立刻执行（测试和点击走路用）；长按的东西请用 game.longPress
  game.act = function () {
    if (S.fishing) return reel();
    if (busy()) return;
    const a = pickAct(null); if (a && a.run) runAt(a, a.run);
    return a ? a.k : null;
  };
  game.use = game.act; game.interact = game.act; // 老名字：都只是同一个行动键
  game.longPress = function () { if (busy()) return false; const a = pickAct('use'), p = a && (a.pick || a.pickAt); if (!p) return false; runAt(a, p); touch(); U().hud(); return true; };
  // 按下 / 松开行动键：能长按收起的东西，等松手（或按满 0.45 秒）再决定
  const LONG = 0.45;
  let press = null, realDt = 0;
  // 按键缓冲：挥砍、冲刺还没结束时按的那一下先记住（0.2 秒内），一能动就立刻接上——连招不会吞键
  let pBuf = null, dBuf = 0;
  game.press = function (mode) {
    if (!S.started) return;
    mode = mode === 'atk' || mode === 'use' ? mode : null;
    S.holdStop = 0;
    if (S.fishing) { reel(); return; }
    if (S.me.lock > 0 && !S.hold && !U().blocking()) { pBuf = { t: 0.2, held: true, mode }; press = { t: 0, a: null, rep: true, mode }; return; }
    pBuf = null;
    if (busy()) { press = { t: 0, a: null, rep: true, mode }; return; }
    const a = pickAct(mode);
    press = { t: 0, a, rep: !!(a && a.repeat), mode };
    if (a && (a.pick || a.pickAt)) return; // 等松手
    if (a && a.hold) a.hold.start();
    if (a && a.run) runAt(a, a.run);
  };
  game.attack = () => { game.press('atk'); };
  game.useKey = () => { game.press('use'); };
  game.release = function () {
    if (pBuf) pBuf.held = false;
    const p = press; press = null;
    if (p && p.a && p.a.hold) p.a.hold.end(p.t);
    if (p && p.a && (p.a.pick || p.a.pickAt) && p.t < LONG && !busy()) runAt(p.a, p.a.run);
  };
  game.pressing = () => !!press;
  // 冲刺闪避：朝摇杆方向（没按方向就朝面前）一冲，前一小段无敌；冲完 0.2 秒内出手是「冲刺斩」
  game.dash = function () {
    const m = S.me;
    if (S.started && !U().blocking() && !m.dash && (m.dashCd || 0) > 0 && m.dashCd < 0.2) { dBuf = 0.2; return false; } // 冲刺快结束时按的也记住
    if (!S.started || U().blocking() || S.fishing || S.hold || S.carry || m.dash || (m.dashCd || 0) > 0 || S.room.interior) return false;
    dBuf = 0;
    const k = S.keys;
    let ix = (k.ArrowRight || k.d || k.D ? 1 : 0) - (k.ArrowLeft || k.a || k.A ? 1 : 0) + S.joy.x, iy = (k.ArrowDown || k.s || k.S ? 1 : 0) - (k.ArrowUp || k.w || k.W ? 1 : 0) + S.joy.y;
    if (Math.hypot(ix, iy) < 0.25) { ix = m.dir === 1 ? -1 : m.dir === 2 ? 1 : 0; iy = m.dir === 3 ? -1 : m.dir === 0 ? 1 : 0; }
    const d = Math.hypot(ix, iy) || 1;
    m.dash = { t: 0, ux: ix / d, uy: iy / d }; m.dashCd = 0.42; m.inv = 0.26; m.lock = 0; m.act = null; S.auto = null;
    if (Math.abs(ix) > Math.abs(iy) * 1.2) m.dir = ix < 0 ? 1 : 2; else m.dir = iy < 0 ? 3 : 0;
    A.play('whoosh'); fx('puff', m.x, m.y - 0.05, 4, '#e8f4d0');
    if (BI.Z && BI.Z.xp) { /* 冲刺本身不给经验 */ }
    return true;
  };
  function updBuf(dt) {
    if (dBuf > 0) { dBuf -= dt; if (!S.me.dash && !(S.me.dashCd > 0)) { dBuf = 0; game.dash(); } }
    if (!pBuf) return;
    if ((pBuf.t -= dt) <= 0 || U().blocking()) { pBuf = null; return; }
    if (S.me.lock > 0 || S.hold) return;
    const held = pBuf.held, md = pBuf.mode; pBuf = null; game.press(md); if (!held) game.release();
  }
  game.updBuf = updBuf;
  function updPress(dt) {
    const p = press; if (!p) return;
    p.t += dt;
    if (U().blocking()) { if (p.a && p.a.hold) p.a.hold.end(0); press = null; return; }
    if (p.a && p.a.hold) { p.a.hold.tick(p.t); return; } // 按住蓄力
    if (p.a && (p.a.pick || p.a.pickAt)) {
      if (p.t >= LONG) { press = null; runAt(p.a, p.a.pick || p.a.pickAt); touch(); U().hud(); BI.R.shake(1); }
      return;
    }
    // 按住不放：砍树、敲石头、浇水一下接一下
    if (p.rep && p.t > 0.3 && S.me.lock <= 0 && !S.auto && !S.fishing) {
      if (S.holdStop) { S.holdStop = 0; press = null; return; } // 树砍倒了：按住不会接着去挖树根，要再按一次
      const a = pickAct(p.mode); if (a && a.repeat && a.run && !a.dim) runAt(a, a.run); else if (p.t > 1.2) press = null;
    }
  }

  function pickUp(o, at) {
    const room = S.room;
    switch (o.k) {
      case 'weed': removeObj(room, at.x, at.y); game.give('weed'); A.play('pick'); stat('pick'); cleared(); return;
      case 'mush': removeObj(room, at.x, at.y); game.give('mush'); A.play('pick'); stat('pick'); return;
      case 'twig': removeObj(room, at.x, at.y); game.give('branch'); A.play('pick'); stat('pick'); return;
      case 'pebble': removeObj(room, at.x, at.y); game.give('stone'); A.play('pick'); stat('pick'); return;
      case 'shell': removeObj(room, at.x, at.y); game.give(o.v); A.play('pick'); stat('pick'); return;
      case 'it': {
        if (D.TOOLS[o.v]) { removeObj(room, at.x, at.y); if (!grantTool(o.v, o.lv != null ? o.lv : 1)) U().toast('腰带上已经有一把一样好的了'); A.play('pick'); return; } // 掉在地上的旧工具
        const left = game.add(o.v, o.n || 1);
        if (left === (o.n || 1)) { A.play('err'); U().toast('背包满了'); return; }
        float('+' + ((o.n || 1) - left) + ' ' + item(o.v).n, '#fff8d0'); A.play('pick');
        if (left) setObj(room, at.x, at.y, { k: 'it', v: o.v, n: left }); else removeObj(room, at.x, at.y);
      }
    }
  }
  function harvest(o, at) {
    const room = S.room;
    removeObj(room, at.x, at.y); const n = rnd() < 0.25 ? 2 : 1; game.give(o.v, n); stat('crop'); A.play('pick'); fx('leaf', at.x + 0.5, at.y + 0.3, 5); fx('spark', at.x + 0.5, at.y, 4, '#fffbe0'); hit('crop', at.x + 0.5, at.y);
  }
  function shakeTree(o, at) {
    const room = S.room, t = S.t, i = at.y * room.S + at.x;
    S.shakes.set(i, 0.5); A.play('shake'); fx('leaf', at.x + 0.5, at.y - 1, 6); S.me.lock = 0.35;
    const v = { k: 'tree', v: o.v, s: t.gm }; if (o.p != null) v.p = o.p;
    setObj(room, at.x, at.y, v); game.spill(D.TREES[o.v].fruit, 3, at.x + 0.5, at.y + 0.3, 1.7); stat('fruit', 3); hit('shake', at.x + 0.5, at.y - 1);
  }
  function usePub(o) {
    if (BI.M.pub(o.v.replace('_', ''))) return;
    if (o.v === 'rowboat' || o.v === 'rowboat_') return U().toast('划着它漂到了这座岛。船底有点漏水，暂时别想出海了。');
    if (o.v === 'board') U().open('board');
    else if (o.v === 'wbench') U().open('craft');
    else if (o.v === 'stall' || o.v === 'stall_') U().open('shop');
    else if (o.v === 'site') U().open('board', 0);
    else if (o.v === 'campfire') U().toast('篝火噼啪作响，暖洋洋的。');
    else if (o.v === 'log' || o.v === 'bench') U().toast('坐下歇了一会儿，看了看天。');
    else if (o.v === 'fount') U().toast('喷泉哗啦啦地响，凉凉的。');
  }
  function hitRock(f, o) {
    const t = S.t, used = o.d === t.day ? o.n : 0;
    swing('shovel');
    A.play('rock'); fx('dust', f.x + 0.5, f.y + 0.5, 5, '#b8bcc4'); fx('spark', f.x + 0.5, f.y + 0.3, 2, '#ffffff'); BI.R.shake(1.8); S.shakes.set(f.y * S.room.S + f.x, 0.2); S.freeze = Math.max(S.freeze || 0, 0.035);
    if (used >= rockMax()) { U().toast('这块石头今天已经敲不出东西了，明天再来'); return; }
    wear('shovel');
    setObj(S.room, f.x, f.y, { k: 'rock', d: t.day, n: used + 1 }); // 钝铲子敲空了也算一下
    if (game.dull('shovel') && rnd() < 0.5) { float('铲子钝了，没敲下来', '#e0e0e0'); return; }
    const lv = game.tool('shovel').lv, r = rnd();
    const odds = [[0.56, 0.76, 0.96, 0.985], [0.5, 0.7, 0.94, 0.97], [0.4, 0.58, 0.9, 0.95]][lv]; // 石头 / 黏土 / 铁矿 / 钱袋 / 金矿
    const id = r < odds[0] ? 'stone' : r < odds[1] ? 'clay' : r < odds[2] ? 'iron' : r < odds[3] ? 'coinbag' : 'gold';
    game.spill(id, 1, f.x + 0.5, f.y + 0.4, 0.4); if (id === 'gold') { A.play('fanfare'); fx('spark', f.x + 0.5, f.y + 0.2, 12); }
    hit('rock', f.x + 0.5, f.y);
  }
  function digSpot(f) {
    const room = S.room;
    swing('shovel'); wear('shovel');
    removeObj(room, f.x, f.y); A.play('dig'); fx('dust', f.x + 0.5, f.y + 0.6, 8, '#8a5a38');
    const r = rnd();
    let got;
    if (r < 0.6) { const fr = rnd(); got = fr < 0.25 ? 'fo_ammo' : fr < 0.5 ? 'fo_trilo' : fr < 0.72 ? 'fo_amber' : fr < 0.87 ? 'fo_tooth' : fr < 0.96 ? 'fo_egg' : 'fo_skull'; }
    else got = r < 0.8 ? 'coinbag' : r < 0.9 ? 'clay' : r < 0.97 ? 'iron' : 'gold';
    game.give(got); stat('fossil'); A.play('pick'); fx('spark', f.x + 0.5, f.y + 0.3, 6); hit('dig', f.x + 0.5, f.y);
    if (item(got).t === 'fossil' && !S.save.dex[got]) { S.save.dex[got] = 1; U().toast('挖到了' + item(got).n + '！可以捐给博物馆'); }
  }
  function chop(o, f) {
    const room = S.room, t = S.t, i = f.y * room.S + f.x, st = W.treeStage(o, t.gm);
    swing('axe');
    A.play('chop'); S.shakes.set(i, 0.3); fx('leaf', f.x + 0.5, f.y - 0.8, 4); BI.R.shake(1.5); S.freeze = Math.max(S.freeze || 0, 0.04); hit('chop', f.x + 0.5, f.y - 0.5);
    S.hits[i] = (S.hits[i] || 0) + 1; wear('axe');
    const need = axeHits(), h = S.hits[i], last = h >= need;
    fx('chip', f.x + 0.5, f.y + 0.1, 5, '#d9a45c');
    // 大树一共出三根木头：砍到最后三下时每下一根（只要两下的好斧头，第一下一根、倒下时两根）；小树只在砍倒时出一根
    const wood = st === 3 ? (need >= 3 ? (h > need - 3 ? 1 : 0) : last ? 4 - need : 1) : last ? 1 : 0;
    if (wood) { game.spill('wood', wood, f.x + 0.5, f.y + 0.35, 0.8); stat('wood', wood); }
    if (h === 1 && st === 3 && rnd() < 0.3) game.spill('branch', 1, f.x + 0.5, f.y + 0.3, 1.6); // 震下来一根枯枝
    if (last) {
      delete S.hits[i];
      if (W.hasFruit(o, t.gm)) { game.spill(D.TREES[o.v].fruit, 3, f.x + 0.5, f.y + 0.3, 1.7); stat('fruit', 3); }
      S.holdStop = 1;
      S.falls.push({ x: f.x, y: f.y, v: o.v, st, t: 0, dir: S.me.dir === 1 ? -1 : S.me.dir === 2 ? 1 : f.x % 2 ? 1 : -1 });
      if (o.p == null) setObj(room, f.x, f.y, { k: 'cut', v: o.v, t: t.gm }); else removeObj(room, f.x, f.y);
      fx('dust', f.x + 0.5, f.y + 0.5, 6, '#c8914a'); fx('leaf', f.x + 0.5, f.y - 1.2, 8); S.freeze = 0.075;
    }
  }
  /* ---------- 开荒：挖树根、扒碎石堆，清得越多开荒等级越高 ---------- */
  const rootHits = (tool) => { const tl = game.tool(tool); return (tl && tl.lv >= 1 ? 2 : 3) + (game.dull(tool) ? 1 : 0); };
  function digRoot(o, f, tool) {
    const room = S.room, i = f.y * room.S + f.x;
    swing(tool); wear(tool); A.play(tool === 'axe' ? 'chop' : 'dig');
    S.shakes.set(i, 0.32); BI.R.shake(1.3); S.freeze = Math.max(S.freeze || 0, 0.04);
    fx('chip', f.x + 0.5, f.y + 0.2, 6, '#b07a44'); fx('dust', f.x + 0.5, f.y + 0.6, 4, '#8a5a38'); hit('root', f.x + 0.5, f.y - 0.2);
    S.hits[i] = (S.hits[i] || 0) + 1;
    if (S.hits[i] < rootHits(tool)) return;
    delete S.hits[i];
    removeObj(room, f.x, f.y); // 挖掉就不会再长回来
    const n = o.old ? 2 : 1 + (rnd() < 0.35 ? 1 : 0);
    game.spill('root', n, f.x + 0.5, f.y + 0.3, 1.8); game.spill('wood', 1, f.x + 0.5, f.y + 0.3, 1.3); stat('wood', 1);
    const r = rnd(), bonus = r < 0.1 && D.ITEMS.xcrys ? 'xcrys' : r < 0.16 ? 'coinbag' : r < 0.22 ? 'clay' : null;
    if (bonus) { game.spill(bonus, 1, f.x + 0.5, f.y + 0.3, 2); setTimeout(() => float('树根底下缠着' + item(bonus).n + '！', '#ffe070'), 250); }
    A.play('pick'); fx('dust', f.x + 0.5, f.y + 0.5, 12, '#8a5a38'); fx('chip', f.x + 0.5, f.y, 10, '#c8925a'); BI.R.shake(2.6); S.freeze = 0.08;
    stat('root', n); cleared();
  }
  function clearRub(o, f) {
    const room = S.room, i = f.y * room.S + f.x, sh = game.hasTool('shovel');
    if (sh) { swing('shovel'); wear('shovel'); } else S.me.act = { k: 'swing', t: 0, dur: 0.28 };
    S.me.lock = 0.28; A.play('dig'); S.shakes.set(i, 0.25); fx('dust', f.x + 0.5, f.y + 0.6, 5, '#9aa0a8'); hit('rub', f.x + 0.5, f.y + 0.2);
    S.hits[i] = (S.hits[i] || 0) + 1;
    if (S.hits[i] < (sh ? 2 : 3)) return;
    delete S.hits[i]; removeObj(room, f.x, f.y);
    game.spill('rubble', 2 + (rnd() < 0.5 ? 1 : 0), f.x + 0.5, f.y + 0.3, 1.5);
    const r = rnd(), bonus = r < 0.12 ? 'stone' : r < 0.2 ? 'iron' : r < 0.25 ? 'fo_ammo' : null;
    if (bonus && D.ITEMS[bonus]) game.spill(bonus, 1, f.x + 0.5, f.y + 0.3, 1.8);
    A.play('pick'); fx('chip', f.x + 0.5, f.y + 0.2, 8, '#b0b6be'); BI.R.shake(1.6);
    cleared();
  }
  // 开荒等级：清掉的树桩、碎石堆、杂草越多等级越高，每升一级送一份东西
  const CLEAR_AT = [5, 15, 30, 50, 80, 120, 170, 230, 300];
  game.CLEAR_AT = CLEAR_AT;
  game.clearInfo = function () {
    const n = (S.save.stats && S.save.stats.clear) || 0; let lv = 0;
    while (lv < CLEAR_AT.length && n >= CLEAR_AT[lv]) lv++;
    return { lv, n, prev: lv ? CLEAR_AT[lv - 1] : 0, next: CLEAR_AT[lv] || null, title: D.CLEAR_TITLES[lv] };
  };
  function cleared() {
    const lv0 = game.clearInfo().lv; stat('clear'); const c = game.clearInfo();
    if (c.lv <= lv0) return;
    const rew = D.CLEAR_REW[c.lv - 1] || {}, names = [];
    for (const k in rew) { const id = k === 'xcrys' && !D.ITEMS.xcrys ? 'iron' : k; game.give(id, rew[k], true); names.push(item(id).n + (rew[k] > 1 ? ' ×' + rew[k] : '')); }
    A.play('fanfare'); fx('spark', S.me.x, S.me.y - 1.4, 18, '#ffe070'); BI.R.shake(2);
    if (BI.X && BI.X.banner) BI.X.banner('开荒 Lv' + c.lv + '！', c.title + ' · 奖励：' + names.join('、'), 'won');
    else U().toast('开荒 Lv' + c.lv + ' · ' + c.title + '　奖励：' + names.join('、'));
  }
  game.cleared = cleared;
  function castRod(f) {
    const room = S.room;
    const x2 = f.x + DX[S.me.dir], y2 = f.y + DY[S.me.dir], far = W.isWater(W.gAt(room, x2, y2));
    S.fishing = { x: (far ? x2 : f.x) + 0.5, y: (far ? y2 : f.y) + 0.5, t: 0, state: 'fly', fish: null, hint: false };
    S.me.act = { k: 'cast', t: 0, dur: 0.3 }; A.play('cast'); wear('rod');
  }
  function useNet(f) {
    swing('net', 0.36); A.play('swing'); wear('net');
    const best = bugNear(f), cx = f.x + 0.5, cy = f.y + 0.5;
    if (best) { S.bugs.splice(S.bugs.indexOf(best), 1); caught(best.sp.id, 'bug'); }
    else for (const b of S.bugs) if (Math.hypot(b.x - cx, b.y - cy) < 2.6) b.flee = 1;
  }
  // 浇水：旧壶一格，结实的一排三格，精良的面前 3×3；钝了只浇一格
  function useCan(f) {
    const room = S.room, t = S.t, m = S.me, lv = game.dull('can') ? 0 : game.tool('can').lv, dx = DX[m.dir], dy = DY[m.dir];
    swing('can', 0.4); A.play('water'); wear('can');
    let tiles = [[f.x, f.y]];
    if (lv === 1) tiles = [0, 1, 2].map((k) => [f.x + dx * k, f.y + dy * k]);
    else if (lv === 2) { tiles = []; const cx = f.x + dx, cy = f.y + dy; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) tiles.push([cx + a, cy + b]); }
    let n = 0;
    for (const [x, y] of tiles) {
      fx('drop', x + 0.5, y + 0.2, lv ? 4 : 8, '#88c8f0');
      const o = W.objAt(room, x, y, t);
      if (o && o.k === 'crop' && o.wd !== t.day && W.cropStage(o, t.gm) < 3) { setObj(room, x, y, Object.assign({}, o, { wd: t.day, b: (o.b || 0) + 1 })); n++; }
    }
    // 泼在空地上就是一滩水：外星人踩进去以后，电网桩能把它们一起电麻
    let wet = 0; if (BI.Z && BI.Z.pour && !room.interior) for (const [x, y] of tiles) { const o = W.objAt(room, x, y, t); if (!o && BI.Z.pour(x, y)) wet++; }
    if (n) { float(n > 1 ? '浇了 ' + n + ' 棵' : '长得更快了！', '#a8e8ff'); stat('water', n); }
    else if (wet) float('泼了一滩水', '#a8e8ff');
  }
  function doorAction(b) {
    if (b.type === 'shop') { A.play('door'); return U().open('shop'); }
    if (b.type === 'museum') { A.play('door'); return U().open('museum'); }
    if (b.owner === 'me') return game.enterHouse();
    if (b.npc) {
      const n = S.npcs.find((n) => n.def.id === b.npc); if (!n) return;
      U().dialog({ name: n.def.n + (W.bState(b) === 'tent' ? '的帐篷' : '的家'), text: n.st ? '门上挂着牌子：「出门散步啦！」' : '屋里传来均匀的呼吸声……' + n.def.n + '正在睡觉。' });
    }
  }
  game.sleep = function () {
    const t = S.t, d = (t.min < 360 ? 360 : 1440 + 360) - t.min; flushDrops();
    W.offset += d; N.patch('meta', { off: W.offset });
    S.fade = 2.2; A.play('fanfare'); S.t = W.time(); S.bugs.length = 0; S.fish.length = 0;
    setTimeout(() => U().toast('☀️ 早上好！新的一天开始了'), 900);
  };

  /* ---------- 捕获 ---------- */
  function caught(id, kind) {
    const s = S.save, isNew = !s.dex[id];
    if (game.count(id) === 0 && !s.inv.includes(null)) {
      U().toast('背包满了！' + item(id).n + '只好放走了'); A.play('err'); return;
    }
    s.dex[id] = (s.dex[id] || 0) + 1;
    game.add(id, 1); stat(kind);
    S.hold = { id, t: 0, dur: 1.5 }; S.me.dir = 0; A.play(isNew ? 'fanfare' : 'catch'); fx('spark', S.me.x, S.me.y - 2.1, isNew ? 16 : 8); hit('catch', S.me.x, S.me.y - 1);
    U().catchPopup(id, isNew, kind);
  }

  /* ---------- 钓鱼 ---------- */
  function reel() {
    const F = S.fishing; if (!F || F.state === 'fly') return;
    if (F.state === 'bite') {
      const fish = F.fish; S.fish.splice(S.fish.indexOf(fish), 1);
      fx('drop', F.x, F.y, 10, '#c8ecff'); A.play('splash');
      S.fishing = null; S.me.lock = 0.2;
      return caught(fish.sp.id, 'fish');
    }
    if (F.fish) { F.fish.state = 'flee'; F.fish.t = 0; U().toast('收竿太早，鱼被吓跑了……'); A.play('miss'); }
    S.fishing = null; S.me.lock = 0.25;
  }
  function updFishing(dt) {
    const F = S.fishing; if (!F) return;
    F.t += dt;
    if (F.state === 'fly') { if (F.t > 0.3) { F.state = 'wait'; F.t = 0; A.play('splash'); fx('drop', F.x, F.y, 5, '#c8ecff'); } return; }
    if (F.state === 'wait') {
      if (!F.fish) {
        let best = null, bd = 3;
        for (const f of S.fish) if (f.state === 'swim') { const d = Math.hypot(f.x - F.x, f.y - F.y); if (d < bd) { bd = d; best = f; } }
        if (best) { F.fish = best; best.state = 'approach'; }
        else if (F.t > 3.5 && !F.hint) { F.hint = true; U().toast('附近好像没有鱼影……换个有鱼影的地方试试'); }
      } else if (F.fish.state === 'ready') { F.state = 'nibble'; F.t = 0; F.nib = Math.floor(rnd() * 4); F.next = 0.5 + rnd() * 0.9; }
      return;
    }
    if (F.state === 'nibble') {
      if (F.t >= F.next) {
        F.t = 0;
        if (F.nib > 0) { F.nib--; F.next = 0.5 + rnd() * 1.1; F.dip = 0.25; A.play('nibble'); }
        else { F.state = 'bite'; F.win = [1.05, 0.85, 0.68][F.fish.sp.size - 1] * rodWin(); A.play('bite'); fx('drop', F.x, F.y, 8, '#ffffff'); }
      }
      if (F.dip > 0) F.dip -= dt;
      return;
    }
    if (F.state === 'bite' && F.t > F.win) {
      F.fish.state = 'flee'; F.fish.t = 0; S.fishing = null; S.me.lock = 0.3;
      U().toast('慢了一步，鱼跑掉了……'); A.play('miss');
    }
  }
  function condOK(sp, t, weather) {
    if (sp.se[t.season] !== '1') return false;
    if (!(sp.h0 === 0 && sp.h1 === 24) && !W.inHours(t.hour, sp.h0, sp.h1)) return false;
    if (sp.o.rain && weather !== 'rain' && weather !== 'snow') return false;
    return true;
  }
  game.condOK = condOK;
  function weighted(list) {
    let tot = 0; for (const s of list) tot += s.w;
    let r = rnd() * tot; for (const s of list) { r -= s.w; if (r <= 0) return s; }
    return list[0];
  }
  let fishT = 0;
  function updFish(dt) {
    const m = S.me, room = S.room;
    if (room.interior) return;
    fishT -= dt;
    if (fishT <= 0) {
      fishT = 1.2;
      if (S.fish.length < 6) for (let k = 0; k < 12; k++) {
        const a = rnd() * 6.283, r = 3 + rnd() * 9, x = Math.floor(m.x + Math.cos(a) * r), y = Math.floor(m.y + Math.sin(a) * r);
        const g = W.gAt(room, x, y); if (!W.isWater(g)) continue;
        let land = false; for (let d = 1; d <= 2 && !land; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (!W.isWater(W.gAt(room, x + dx, y + dy))) land = true;
        if (!land || S.fish.some((f) => Math.hypot(f.x - x, f.y - y) < 2.5)) continue;
        const kind = W.WATERKIND[g], rare = rodRare(), list = D.FISH.filter((s) => s.where === kind && condOK(s, S.t, S.weather)).map((s) => ({ sp: s, w: s.w * (s.p >= 1000 ? rare : 1) }));
        if (!list.length) continue;
        S.fish.push({ sp: weighted(list).sp, x: x + 0.5, y: y + 0.5, tx: x + 0.5, ty: y + 0.5, t: 0, life: 90 + rnd() * 120, state: 'swim', a: rnd() * 6.28, ph: rnd() * 9 });
        break;
      }
    }
    for (let i = S.fish.length - 1; i >= 0; i--) {
      const f = S.fish[i]; f.t += dt; f.life -= dt;
      const F = S.fishing, tied = F && F.fish === f;
      if (f.state === 'swim') {
        if (Math.hypot(f.tx - f.x, f.ty - f.y) < 0.1) {
          if (rnd() < dt * 0.5) for (let k = 0; k < 4; k++) { const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]); const nx = Math.floor(f.x) + dx, ny = Math.floor(f.y) + dy; if (W.isWater(W.gAt(room, nx, ny))) { f.tx = nx + 0.5; f.ty = ny + 0.5; break; } }
        } else moveTo(f, f.tx, f.ty, 0.55 * dt);
        if (f.life <= 0 || Math.hypot(f.x - m.x, f.y - m.y) > 22) S.fish.splice(i, 1);
      } else if (f.state === 'approach') {
        if (!tied) { f.state = 'swim'; f.tx = f.x; f.ty = f.y; continue; }
        const d = Math.hypot(F.x - f.x, F.y - f.y);
        if (d < 0.75) f.state = 'ready'; else moveTo(f, F.x, F.y, 1.3 * dt, 0.7);
      } else if (f.state === 'ready') { if (!tied) { f.state = 'swim'; f.tx = f.x; f.ty = f.y; } }
      else if (f.state === 'flee') { f.x += Math.cos(f.a + 3.14) * 3 * dt; f.y += Math.sin(f.a + 3.14) * 3 * dt; if (f.t > 0.8) S.fish.splice(i, 1); }
    }
  }
  function moveTo(e, tx, ty, step, stop) {
    const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1e-3) return;
    e.a = Math.atan2(dy, dx);
    const s = Math.min(step, Math.max(0, d - (stop || 0)));
    e.x += (dx / d) * s; e.y += (dy / d) * s;
  }

  /* ---------- 虫 ---------- */
  let bugT = 0;
  function findTile(test, rmin, rmax) {
    const m = S.me;
    for (let k = 0; k < 30; k++) {
      const a = rnd() * 6.283, r = rmin + rnd() * (rmax - rmin), x = Math.floor(m.x + Math.cos(a) * r), y = Math.floor(m.y + Math.sin(a) * r);
      if (x < 1 || y < 1 || x >= W.MW - 1 || y >= W.MH - 1) continue;
      if (test(x, y)) return [x, y];
    }
    return null;
  }
  function spawnBug() {
    const room = S.room, t = S.t, list = D.BUGS.filter((s) => condOK(s, t, S.weather));
    if (!list.length) return;
    const sp = weighted(list), obj = (x, y) => W.objAt(room, x, y, t);
    let p = null, oy = 0;
    if (sp.kind === 'fly') {
      if (rnd() < 0.6) p = findTile((x, y) => { const o = obj(x, y); return o && o.k === 'fl'; }, 4, 12);
      if (!p) p = findTile((x, y) => W.gAt(room, x, y) === Gd.GRASS && !obj(x, y), 5, 12);
    } else if (sp.kind === 'flower') p = findTile((x, y) => { const o = obj(x, y); return o && o.k === 'fl'; }, 3, 13);
    else if (sp.kind === 'tree') { p = findTile((x, y) => { const o = obj(x, y); return o && o.k === 'tree' && o.v !== 'coconut' && W.treeStage(o, t.gm) === 3; }, 3, 13); oy = -0.25; }
    else if (sp.kind === 'beach') p = findTile((x, y) => W.gAt(room, x, y) === Gd.SAND && !obj(x, y), 4, 13);
    else p = findTile((x, y) => { const g = W.gAt(room, x, y); return (g === Gd.GRASS || g === Gd.PATH) && !obj(x, y); }, 4, 12);
    if (!p) return;
    const x = p[0] + 0.5, y = p[1] + 0.55 + oy;
    if (S.bugs.some((b) => Math.hypot(b.x - x, b.y - y) < 1.5)) return;
    S.bugs.push({ sp, kind: sp.kind, x, y, hx: x, hy: y, tx: x, ty: y, t: rnd() * 3, life: 70 + rnd() * 80, ph: rnd() * 9, flee: 0, hop: 0 });
  }
  function updBugs(dt) {
    const m = S.me;
    if (S.room.interior) return;
    bugT -= dt;
    if (bugT <= 0) { bugT = 1.6; if (S.bugs.length < (S.weather === 'rain' ? 5 : 8)) spawnBug(); }
    for (let i = S.bugs.length - 1; i >= 0; i--) {
      const b = S.bugs[i]; b.t += dt; b.life -= dt;
      const dp = Math.hypot(b.x - m.x, b.y - m.y);
      if (b.flee) { b.flee += dt; const a = Math.atan2(b.y - m.y, b.x - m.x); b.x += Math.cos(a) * 5 * dt; b.y += Math.sin(a) * 5 * dt - 2 * dt; if (b.flee > 1.2) S.bugs.splice(i, 1); continue; }
      if (b.life <= 0 || dp > 24 || (b.life < 40 && !condOK(b.sp, S.t, S.weather))) { if (dp > 9 || b.life < -20) { S.bugs.splice(i, 1); continue; } }
      if (b.kind === 'fly') {
        if (Math.hypot(b.tx - b.x, b.ty - b.y) < 0.15) { b.tx = b.hx + (rnd() - 0.5) * 5; b.ty = b.hy + (rnd() - 0.5) * 4; }
        moveTo(b, b.tx, b.ty, (b.sp.shape === 'dragon' ? 2 : 1.1) * dt);
      } else if (b.kind === 'ground' || b.kind === 'beach') {
        if (b.hop > 0) { b.hop -= dt; moveTo(b, b.tx, b.ty, 3.2 * dt); }
        else if (dp < 0.85 && m.moving) { const a = Math.atan2(b.y - m.y, b.x - m.x) + (rnd() - 0.5); b.tx = b.x + Math.cos(a) * 1.8; b.ty = b.y + Math.sin(a) * 1.8; b.hop = 0.5; if (W.solidAt(S.room, Math.floor(b.tx), Math.floor(b.ty), S.t)) { b.tx = b.x; b.ty = b.y; } }
        else if (b.t > 3 && b.sp.shape !== 'snail' && b.sp.shape !== 'pill') { b.t = rnd(); const a = rnd() * 6.28; const tx = b.x + Math.cos(a) * 0.8, ty = b.y + Math.sin(a) * 0.8; if (!W.solidAt(S.room, Math.floor(tx), Math.floor(ty), S.t)) { b.tx = tx; b.ty = ty; b.hop = 0.3; } }
      }
    }
  }

  /* ---------- 居民 ---------- */
  game.friendLv = function (f) { let n = D.FRIEND_LV[0][1]; for (const [v, name] of D.FRIEND_LV) if (f >= v) n = name; return n; };
  const rec = (id) => S.save.npc[id] || (S.save.npc[id] = { f: 0 });
  function addFriend(n, v) {
    const r = rec(n.def.id), old = r.f; r.f += v; touch();
    for (const th in D.FRIEND_GIFT) if (old < +th && r.f >= +th) return D.FRIEND_GIFT[th];
    return null;
  }
  game.questFor = function (def, day) {
    const ni = D.NPCS.indexOf(def), h = (k) => W.hash(day, ni * 13 + k, 41), t = S.t;
    const pools = [];
    pools.push(['apple', 'orange', 'peach', 'pear', 'cherry'].map((id) => [id, 2 + Math.floor(h(1) * 2)]));
    pools.push([['wood', 3 + Math.floor(h(2) * 3)], ['stone', 2 + Math.floor(h(2) * 2)], ['weed', 3 + Math.floor(h(2) * 3)]]);
    pools.push([['sh_scallop', 1 + Math.floor(h(3) * 2)], ['sh_conch', 1]]);
    pools.push(D.FISH.filter((s) => s.w >= 5 && s.se[t.season] === '1' && s.h0 === 0 && s.h1 === 24).map((s) => [s.id, 1]));
    pools.push(D.BUGS.filter((s) => s.w >= 5 && s.se[t.season] === '1' && !s.o.rain).map((s) => [s.id, 1]));
    pools.push([['turnip', 1 + Math.floor(h(4) * 2)], ['carrot', 1], ...D.FLOWERS.map((id) => [id, 1])]);
    const pl = pools.filter((p) => p.length), p = pl[Math.floor(h(5) * pl.length)], q = p[Math.floor(h(6) * p.length)];
    return { item: q[0], n: q[1], reward: Math.max(300, Math.round((item(q[0]).p * q[1] * 2 + 200) / 50) * 50) };
  };
  game.talk = function (n) {
    if (n.guest) return n.onTalk(n);
    const def = n.def, r = rec(def.id), t = S.t, s = S.save;
    S.talkNpc = n; n.hold = { x: n.st.x, y: n.st.y, dir: S.me.x < n.st.x - 0.3 ? 1 : S.me.x > n.st.x + 0.3 ? 2 : S.me.y < n.st.y ? 3 : 0 };
    const say = (text, options) => U().dialog({ name: def.n, npc: def, text, options, onClose: () => { S.talkNpc = null; n.hold = null; } });
    const gift = (id) => (id ? '\n对了，这个送给你！（获得了' + item(id).n + '）' : '');
    const giveGift = (id) => { if (id) { game.give(id, 1, true); A.play('ok'); } };
    const menu = (text) => say(text, [
      { t: '聊聊天', f: chat }, { t: '有什么要帮忙的吗？', f: quest }, { t: '送礼物', f: present }, { t: '再见' },
    ]);
    function chat() {
      let line; const x = rnd();
      if (x < 0.14 && t.hour >= 5 && t.hour < 10) line = pick(def.morning);
      else if (x < 0.14 && (t.hour >= 19 || t.hour < 4)) line = pick(def.night);
      else if (x < 0.3 && (S.weather === 'rain' || S.weather === 'snow')) line = pick(def.rain);
      else if (x < 0.45) line = def.season[t.season];
      else if (x < 0.62 && r.f >= 15) line = pick(def.friend);
      else line = pick(def.chat);
      let g = null;
      if (r.td !== t.day) { r.td = t.day; g = addFriend(n, 1); giveGift(g); stat('talk'); }
      say(line + gift(g), [{ t: '再聊聊', f: chat }, { t: '回头见' }]);
    }
    function quest() {
      if (r.qd === t.day) return say('今天已经麻烦过你啦，明天再说吧！', [{ t: '好的' }]);
      if (!W.has('kapi')) return say('现在还没什么要麻烦你的！等岛上热闹起来再说吧。', [{ t: '好的' }]);
      const q = game.questFor(def, t.day), it = item(q.item), have = game.count(q.item);
      r.q = { d: t.day, item: q.item, n: q.n }; touch();
      const opts = [];
      if (have >= q.n) opts.push({
        t: '给你！（交出 ' + q.n + ' 个' + it.n + '）', f: () => {
          game.take(q.item, q.n); game.coins(q.reward); r.qd = t.day; r.q = null;
          const g = addFriend(n, 3); giveGift(g); stat('quest'); A.play('coin');
          say('太感谢了！这是一点谢礼。（获得了 ' + q.reward + ' ' + D.COIN + '）' + gift(g), [{ t: '不客气' }]);
        },
      });
      opts.push({ t: have >= q.n ? '我再留着用用' : '我去找找看（现有 ' + have + '/' + q.n + '）' });
      say('我现在特别想要 ' + q.n + ' 个「' + it.n + '」……你能帮我找来吗？', opts);
    }
    function present() {
      if (r.gd === t.day) return say('今天已经收过你的礼物啦，心意我领了！', [{ t: '好的' }]);
      U().pickItem('送什么给' + def.n + '？', (slot) => {
        if (slot == null) return menu('嗯？改变主意了吗？');
        const it = s.inv[slot], d = item(it.id);
        if (d.t === 'tool' || d.t === 'kit') return say('这个你自己留着用吧！', [{ t: '好吧' }]);
        game.takeSlot(slot, 1); r.gd = t.day;
        const like = def.like.includes(d.t), v = (like ? 3 : 1) + (d.p >= 1000 ? 1 : 0);
        const g = addFriend(n, v); giveGift(g); stat('gift'); A.play('pick');
        say((like ? '哇！' + d.n + '！这是我最喜欢的东西！太谢谢你了！' : '是' + d.n + '呀，谢谢你！我会好好珍惜的。') + gift(g), [{ t: '不客气' }]);
      });
    }
    const first = r.met ? pick(def.greet) : '你好呀，你就是新搬来的' + s.name + '吧？我叫' + def.n + '，以后请多关照！';
    if (!r.met) { r.met = 1; touch(); }
    menu(first);
  };

  /* ---------- 商店 / 手工 / 博物馆 / 公告板 ---------- */
  game.shopStock = function () {
    const day = S.t.day, se = S.t.season, h = (k) => W.hash(day, k, 5);
    const pickN = (arr, n, salt) => { const a = arr.slice(), out = []; for (let i = 0; i < n && a.length; i++) out.push(a.splice(Math.floor(h(salt + i) * a.length), 1)[0]); return out; };
    let furn = D.SHOP_FURN.filter((id) => (id !== 'f_snowman' || se === 3) && (id !== 'f_pumpkinlamp' || se === 2));
    if (!W.has('shop')) return { stall: 1, boat: !W.has('stall'), tools: [], seeds: ['sd_turnip', 'sd_carrot', 's_oak'].filter((id) => D.ITEMS[id]), furn: [] };
    return {
      tools: ['gong', 'feed'],
      seeds: Object.keys(D.CROPS).map((k) => 'sd_' + k).concat(['s_oak', 's_pine']).concat(pickN(D.FLOWERS, 3, 10)),
      furn: pickN(furn, 6, 20).concat(pickN(D.WALLS.slice(1).map((w) => 'wp_' + w[0]), 1, 40), pickN(D.FLOORS.slice(1).map((w) => 'fp_' + w[0]), 1, 50)),
    };
  };
  const HOT = [['fish', '鱼'], ['bug', '虫'], ['fruit', '水果'], ['shell', '贝壳'], ['crop', '农作物'], ['fossil', '化石']];
  game.hotType = () => HOT[Math.floor(W.hash(S.t.day, 3, 99) * HOT.length)];
  game.sellPrice = (id) => Math.round(item(id).p * (item(id).t === game.hotType()[0] ? 1.5 : 1));
  game.sell = function (slot, all) {
    const it = S.save.inv[slot]; if (!it) return;
    const n = all ? it.n : 1, v = game.sellPrice(it.id) * n;
    game.takeSlot(slot, n); game.coins(v); stat('sell', v); A.play('coin');
    if (!W.has('stall')) N.patch('story', { sold: (story().sold || 0) + v }); // 卖给卡皮的总额（够多了他就会留下来）
  };
  game.buy = function (id) {
    const d = item(id);
    if (!d || !(d.b > 0) || d.t === 'tool') { A.play('err'); return false; } // 工具不卖（在腰带上，靠修理和升级）；没有标价的东西也不卖
    if (S.save.coins < d.b) { A.play('err'); U().toast(D.COIN + '不够'); return false; }
    if (game.add(id, 1)) { A.play('err'); U().toast('背包满了'); return false; }
    game.coins(-d.b); A.play('coin'); return true;
  };
  game.canCraft = (r) => Object.keys(r.need).every((k) => game.count(k) >= r.need[k]);
  game.craft = function (r) {
    if (!game.canCraft(r)) { A.play('err'); return; }
    for (const k in r.need) game.take(k, r.need[k]);
    game.give(r.out, r.n || 1, true); stat('craft'); A.play('chop'); setTimeout(() => A.play('pick'), 200);
    U().toast('做好了：' + item(r.out).n + (r.n > 1 ? ' ×' + r.n : ''));
  };
  game.MUSEUM_TYPES = ['fish', 'bug', 'fossil', 'shell'];
  game.donatable = function () {
    const mu = N.docs.museum || {}, seen = {}, out = [];
    S.save.inv.forEach((it, i) => { if (it && game.MUSEUM_TYPES.includes(item(it.id).t) && !mu[it.id] && !seen[it.id]) { seen[it.id] = 1; out.push(i); } });
    return out;
  };
  game.donate = function () {
    const list = game.donatable(); if (!list.length) return 0;
    const patch = {};
    for (const i of list) { const id = S.save.inv[i].id; patch[id] = { by: S.save.name, d: S.t.day }; game.takeSlot(i, 1); stat('museum'); }
    N.patch('museum', patch); game.coins(150 * list.length); A.play('fanfare');
    return list.length;
  };
  game.postNote = function (text) {
    text = String(text || '').trim().slice(0, 60); if (!text) return;
    N.patch('board', { ['m' + Date.now().toString(36)]: { n: S.save.name, t: text, d: S.t.day } });
  };
  game.delNote = (k) => N.patch('board', { [k]: 0 });

  /* ---------- 点一下就走过去：点空地走过去，点东西/居民/门会走到旁边并互动 ---------- */
  game.tapAt = function (wx, wy) {
    if (!S.started || U().blocking() || S.hold) return;
    if (S.fishing) { reel(); return; }
    const room = S.room, t = S.t, m = S.me, tx = Math.floor(wx), ty = Math.floor(wy);
    const adj = (x, y) => [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]];
    let goals = null, face = [tx + 0.5, ty + 0.5], act = null;
    if (!room.interior) {
      const n = people().find((n) => n.st && Math.abs(n.st.x - wx) < 0.6 && wy > n.st.y - 1.8 && wy < n.st.y + 0.3);
      const b = n || BI.M.tapMob(wx, wy) ? null : W.BUILD.find((b) => W.bState(b) && W.bState(b) !== 'lot' && tx >= b.x && tx < b.x + b.w && ty >= b.y - 2 && ty < b.y + b.h);
      const mob = n ? null : BI.M.tapMob(wx, wy);
      if (n) { goals = adj(Math.floor(n.st.x), Math.floor(n.st.y - 0.1)); face = [n.st.x, n.st.y - 0.1]; act = 'interact'; }
      else if (mob) { goals = adj(Math.floor(mob.x), Math.floor(mob.y - 0.1)); face = [mob.x, mob.y - 0.1]; act = 'interact'; }
      else if (b) { goals = [[b.door[0], b.door[1] + 1]]; face = [b.door[0] + 0.5, b.door[1] + 0.5]; act = 'interact'; }
    } else if ((tx === room.mat.x && ty >= room.mat.y) || ty >= room.H) { goals = [[room.mat.x, room.mat.y]]; face = [room.mat.x + 0.5, room.mat.y + 0.5]; act = 'exit'; }
    if (!goals) {
      let o = null, oy = ty;
      for (let d = 0; d < 3 && !o; d++) { // 树和高的东西：点到上半截也算
        const q = W.objAt(room, tx, ty + d, t);
        if (q && (d === 0 || ((q.k === 'tree' || q.k === 'cut') && (d === 1 || W.treeStage(q, t.gm) === 3)) || (d === 1 && (q.k === 'pub' || q.k === 'f')))) { o = q; oy = ty + d; }
      }
      if (o) { face = [tx + 0.5, oy + 0.5]; act = 'interact'; goals = W.objSolid(o, t.gm) ? adj(tx, oy) : [[tx, oy]]; }
      else if (!W.solidAt(room, tx, ty, t)) goals = [[tx, ty]];
    }
    // 广度优先找路（只在附近找）
    const sx = Math.floor(m.x), sy = Math.floor(m.y - 0.1), key = (x, y) => (y + 64) * 512 + x + 64;
    const goalSet = new Set((goals || []).map(([x, y]) => key(x, y))), prev = new Map([[key(sx, sy), null]]);
    let q = [[sx, sy]], hit = goalSet.has(key(sx, sy)) ? [sx, sy] : null, best = null, bd = Math.hypot(sx + 0.5 - face[0], sy + 0.5 - face[1]);
    while (q.length && !hit) {
      const nq = [];
      for (const [x, y] of q) {
        for (let d = 0; d < 4 && !hit; d++) {
          const X = x + DX[d], Y = y + DY[d], k = key(X, Y);
          if (prev.has(k) || Math.abs(X - sx) > 30 || Math.abs(Y - sy) > 22 || W.solidAt(room, X, Y, t)) continue;
          prev.set(k, [x, y]); nq.push([X, Y]);
          if (goalSet.has(k)) hit = [X, Y];
          else { const dd = Math.hypot(X + 0.5 - face[0], Y + 0.5 - face[1]); if (dd < bd - 0.01) { bd = dd; best = [X, Y]; } }
        }
        if (hit) break;
      }
      q = nq;
    }
    if (!hit) { act = null; hit = best; } // 到不了：走到最近的地方
    BI.R.ping(face[0], face[1]);
    if (!hit) { faceTo(face); return; }
    let tiles = [];
    for (let c = hit; c; c = prev.get(key(c[0], c[1]))) tiles.push(c);
    tiles.reverse();
    for (let i = 0; i + 2 < tiles.length; i++) { // 拐角能斜着走就斜着走
      const a = tiles[i], c = tiles[i + 2];
      if (a[0] !== c[0] && a[1] !== c[1] && !W.solidAt(room, a[0], c[1], t) && !W.solidAt(room, c[0], a[1], t)) tiles.splice(i + 1, 1);
    }
    S.auto = { path: tiles.slice(1).map(([x, y]) => [x + 0.5, y + 0.6]), i: 0, face, act, room, stuck: 0 };
  };
  function faceTo(face) {
    const m = S.me, dx = face[0] - m.x, dy = face[1] - (m.y - 0.1);
    if (Math.hypot(dx, dy) > 0.3) m.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
  }

  /* ---------- 主循环 ---------- */
  let last = 0, saveT = 0, stepT = 0, printT = 0, side = false, npcFrames = null, daySeen = -1;
  function update(dt) {
    const m = S.me, t = (S.t = W.time());
    S.weather = W.weather(t); S.dark = W.dark(t.hour); A.night = S.dark > 0.6;
    if (BI.R.season !== t.season) BI.R.setSeason(t.season);
    if (m.lock > 0) m.lock -= dt;
    if (m.act) { m.act.t += dt; if (m.act.t >= m.act.dur) m.act = null; }
    if (S.hold) { S.hold.t += dt; if (S.hold.t > S.hold.dur) S.hold = null; }
    if (S.fade > 0) S.fade -= dt * 2.2;
    if (t.day !== daySeen) { daySeen = t.day; ensureDaily(); U().hud(); } // 新的一天：换一张清单
    updPress(realDt || dt); // 行动键：长按收起 / 按住连砍
    updBuf(realDt || dt); // 缓冲的挥砍、冲刺
    if (BI.X) BI.X.update(dt);
    // 移动
    let ix = 0, iy = 0;
    const blocked = U().blocking();
    if (!blocked) {
      const k = S.keys;
      ix = (k.ArrowRight || k.d || k.D ? 1 : 0) - (k.ArrowLeft || k.a || k.A ? 1 : 0) + S.joy.x;
      iy = (k.ArrowDown || k.s || k.S ? 1 : 0) - (k.ArrowUp || k.w || k.W ? 1 : 0) + S.joy.y;
    }
    if (S.auto) { // 点击走路：沿着路线一格一格走
      const a = S.auto;
      if (blocked || a.room !== S.room || Math.hypot(ix, iy) > 0.25 || S.fishing) S.auto = null;
      else if (m.lock <= 0 && !S.hold) {
        let wp = a.path[a.i];
        while (wp && Math.hypot(wp[0] - m.x, wp[1] - m.y) < 0.14) wp = a.path[++a.i];
        if (wp) { const dx = wp[0] - m.x, dy = wp[1] - m.y, d = Math.hypot(dx, dy), sp = a.i === a.path.length - 1 ? Math.min(1, 0.4 + d * 2.5) : 1; ix = (dx / d) * sp; iy = (dy / d) * sp; }
        else { S.auto = null; m.vx = m.vy = 0; faceTo(a.face); if (a.act === 'interact') game.act(); else if (a.act === 'exit') game.exitHouse(); }
      }
    }
    if (m.dashCd > 0) m.dashCd -= dt; if (m.inv > 0) m.inv -= dt;
    const mag = Math.hypot(ix, iy), want = mag > 0.25 && m.lock <= 0 && !S.hold && !m.dash;
    let tvx = 0, tvy = 0, moved = false;
    m.moving = false; if (!want) { m.runT = 0; m.run = 1; }
    if (want) {
      if (S.fishing) reel();
      else {
        if (Math.abs(ix) > Math.abs(iy) * 1.2) m.dir = ix < 0 ? 1 : 2; else if (Math.abs(iy) > Math.abs(ix) * 1.2 || (m.dir !== 1 && m.dir !== 2)) m.dir = iy < 0 ? 3 : 0;
        // 一直往前走会越走越快（最多 1.45 倍），停下或转身就回到走路速度
        m.runT = (m.runT || 0) + dt; const run = S.room.interior || S.auto ? 1 : 1 + 0.45 * Math.min(1, Math.max(0, (m.runT - 0.45) / 0.5)); m.run = run;
        const sp = 4.6 * Math.min(1, mag) * run * (S.spK || 1); /* spK：升级卡「疾风靴」 */ tvx = (ix / mag) * sp; tvy = (iy / mag) * sp;
      }
    }
    // 起步和停下都带一点缓冲，不会一顿一顿的
    // 起步约 0.07 秒到速、松手约 0.06 秒停住；反方向推摇杆时直接掉头，不会先滑一段
    const rev = (tvx || tvy) && m.vx * tvx + m.vy * tvy < 0, ak = rev ? 1 : Math.min(1, dt * (tvx || tvy ? 34 : 40));
    if (m.dash) { // 冲刺：先猛后缓
      const q = (m.dash.t += dt) / 0.2;
      if (q >= 1) { m.dash = null; m.dashEnd = performance.now() / 1000; m.vx *= 0.35; m.vy *= 0.35; }
      else { const sp = 15.5 * (1 - q * 0.55); m.vx = m.dash.ux * sp; m.vy = m.dash.uy * sp; m.run = 1.6; }
    } else { m.vx += (tvx - m.vx) * ak; m.vy += (tvy - m.vy) * ak; }
    if (!tvx && Math.abs(m.vx) < 0.25) m.vx = 0;
    if (!tvy && Math.abs(m.vy) < 0.25) m.vy = 0;
    if (m.vx || m.vy) {
      const dx = m.vx * dt, dy = m.vy * dt;
      // 被树角、墙角挡住时，看旁边错开一点能不能过：能就顺着滑过去，不会卡住
      const slide = (bx, by, px, py) => { for (const o of [0.14, 0.28, 0.42]) for (const sg of [1, -1]) { const ox = px * o * sg, oy = py * o * sg; if (canStand(m.x + bx + ox, m.y + by + oy) && canStand(m.x + ox * 0.5, m.y + oy * 0.5)) { const st = Math.min(o, 3.2 * dt); m.x += px * st * sg; m.y += py * st * sg; return true; } } return false; };
      if (dx) { if (canStand(m.x + dx, m.y)) { m.x += dx; moved = true; } else if (!dy && !m.dash && slide(dx, 0, 0, 1)) moved = true; else m.vx = 0; }
      if (dy) { if (canStand(m.x, m.y + dy)) { m.y += dy; moved = true; } else if (!dx && !m.dash && slide(0, dy, 1, 0)) moved = true; else m.vy = 0; }
      if (moved) {
        m.moving = Math.hypot(m.vx, m.vy) > 0.8; m.walkT += dt * (m.dash ? 2.2 : m.run || 1); m.push = 0;
        stepT -= dt; if (stepT <= 0) { stepT = 0.3; const gt = W.gAt(S.room, Math.floor(m.x), Math.floor(m.y)), GT = W.G; A.play('step', gt === GT.SAND ? 'sand' : gt === GT.PLAZA || gt === GT.PATH || gt === GT.PAVE ? 'stone' : gt === GT.BRIDGE || gt === GT.FLOOR ? 'wood' : 'grass'); }
        printT -= dt;
        if (printT <= 0 && m.moving) { // 脚印和脚边的尘土
          printT = 0.15; side = !side; BI.R.step(m.x, m.y, m.dir, side);
          const q = W.gAt(S.room, Math.floor(m.x), Math.floor(m.y));
          const pc = S.room.interior ? null : q === Gd.SAND ? '#f6e8bc' : q === Gd.PATH ? '#e2cda4' : q === Gd.SOIL ? '#a87850' : S.t.season === 3 && q === Gd.GRASS ? '#ffffff' : null;
          if (pc) fx('puff', m.x, m.y - 0.05, m.run > 1.3 ? 2 : 1, pc); else if (m.run > 1.3 && !S.room.interior) fx('puff', m.x, m.y - 0.05, 1, '#e8f4d0');
          if (S.weather === 'rain' && !S.room.interior) fx('drop', m.x, m.y - 0.05, 1, '#d4e8ff');
        }
      }
    }
    if (tvx || tvy) {
      if (S.auto) { if (moved) S.auto.stuck = 0; else if ((S.auto.stuck += dt) > 0.5) S.auto = null; }
      if (!moved) {
        // 顶着门走 = 进门；室内在门垫上往下走 = 出门
        m.push += dt;
        if (m.push > 0.22) {
          m.push = 0; const f = front();
          if (!S.room.interior && m.dir === 3 && W.doorAt(f.x, f.y)) doorAction(W.doorAt(f.x, f.y));
          else if (S.room.interior && m.dir === 0 && f.px === S.room.mat.x && f.py === S.room.mat.y) game.exitHouse();
        }
      }
    } else m.push = 0;
    updFishing(dt); updFish(dt); updBugs(dt); BI.M.update(dt);
    // 居民
    const tf = W.nowF();
    S.npcs.forEach((n) => { n.st = n.hold ? { x: n.hold.x, y: n.hold.y, dir: n.hold.dir, moving: !!n.hold.mv } : S.room.interior ? null : W.npcState(S.island, n.def, n.i, tf); });
    storyTick(dt);
    // 居民的小动作：你走近时转过来蹦一下打招呼；没人理的时候隔几秒左右张望
    for (const n of people()) {
      if (n.hopT > 0) n.hopT -= dt;
      const st = n.st; if (!st || st.moving || n.hold) { if (st && st.moving) n.near = 0; continue; }
      const dx = m.x - st.x, dy = m.y - st.y, d = Math.hypot(dx, dy);
      if (d < 3.2) { st.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 1) : dy > 0 ? 0 : 3; if (!n.near) { n.near = 1; n.hopT = 0.34; } }
      else { if (d > 4.6) n.near = 0; const k = Math.floor(performance.now() / 3700 + n.i * 1.7); if (k % 3 === 1) st.dir = [1, 2, 0][(k + n.i) % 3]; }
    }
    for (const [k, v] of S.shakes) { if (v - dt <= 0) S.shakes.delete(k); else S.shakes.set(k, v - dt); }
    if (S.drops.length || S.falls.length) updDrops(dt);
    for (let i = S.fx.length - 1; i >= 0; i--) { const p = S.fx[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g == null ? 7 : p.g) * dt; if (p.t > p.life) S.fx.splice(i, 1); }
    for (let i = S.floats.length - 1; i >= 0; i--) { const p = S.floats[i]; p.t += dt; if (p.t > 1.4) S.floats.splice(i, 1); }
    // 提示 / 自动保存
    U().tick(dt);
    saveT += dt;
    if (saveT > 4) { saveT = 0; S.save.pos = { h: S.inHouse ? 1 : 0, x: m.x, y: m.y }; if (dirty || true) { N.writeSave(S.save); dirty = false; } }
  }
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    const sdt = dt * (BI.X && BI.X.ts ? BI.X.ts(dt) : 1); // 慢动作（连锁、打下飞碟）
    realDt = dt; // 长按、按住连砍按真实时间算，不受慢动作影响
    if (S.started) { if (S.freeze > 0) S.freeze -= dt; else update(sdt); if (BI.P) BI.P.frame(dt); if (S.started) BI.R.draw(sdt); } // freeze：打中时的一瞬停顿；P：快节奏（按真实时间）
    requestAnimationFrame(loop);
  }
  // 当前面对的东西能做什么（屏幕下方的提示和行动键上的字）
  game.prompt = function () {
    if (!S.started || U().blocking()) return '';
    const a = actInfo(); if (!a || !a.label) return '';
    return a.label + (a.hint ? ' · 长按收起' : '');
  };

  // 地图从 88 格宽扩到 140 格宽：格子编号 = y * 宽 + x，老存档里的编号要换算一次（坐标本身不变）
  function migrateWorld() {
    const meta = N.docs.meta;
    if (meta.mv === 2) return;
    for (const key in N.docs) if (key.startsWith('i.')) {
      const f = N.docs[key], nf = {};
      for (const k in f) { const i = +k.slice(1); nf[k[0] + (Math.floor(i / 88) * W.MW + (i % 88))] = f[k]; }
      N.docs[key] = nf; N.patch(key, {});
    }
    N.patch('meta', { mv: 2 });
  }

  /* ---------- 开荒建设 ---------- */
  function refreshNpcs() {
    const old = S.npcs || [];
    S.npcs = D.NPCS.map((def, i) => ({ def, i })).filter((o) => W.npcHere(o.def.id)).map((o) => old.find((n) => n.def === o.def) || { def: o.def, i: o.i, frames: G.charFrames(G.npcOpts(o.def)), st: null, hold: null });
  }
  const stored = (id) => (S.save.store || []).find((x) => x.id === id);
  const haveMat = (id) => game.count(id) + ((stored(id) || {}).n || 0);
  game.haveMat = haveMat;
  // 每个项目现在的状态：done 已建好 / ok 材料够了 / lack 还差东西 / lock 要先建别的
  // 项目要「到时候」才出现在公告板上：前提项目都建好了、剧情也走到了（vis）
  game.projVisible = (p) => W.has(p.id) || ((!p.vis || W.has(p.vis)) && (p.need || []).every((id) => W.has(id)));
  game.projects = function () {
    if (!W.has('board')) return [];
    return D.PROJECTS.filter(game.projVisible).map((p) => {
      const need = (p.need || []).filter((id) => !W.has(id)).map((id) => D.PROJECTS.find((q) => q.id === id).n);
      const cost = Object.keys(p.cost).map((k) => ({ k, n: p.cost[k], have: k === 'coins' ? S.save.coins : haveMat(k) }));
      return { p, cost, need, st: W.has(p.id) ? 'done' : need.length ? 'lock' : cost.every((c) => c.have >= c.n) ? 'ok' : 'lack' };
    });
  };
  game.build = function (id) {
    const info = game.projects().find((o) => o.p.id === id), p = info && info.p;
    if (!info || info.st !== 'ok' || S.inHouse) { A.play('err'); return false; }
    for (const c of info.cost) { if (c.k === 'coins') game.coins(-c.n); else payMats({ [c.k]: c.n }); }
    N.patch('town', { [id]: S.t.day });
    rebuild();
    S.fade = 1; A.play('bash'); setTimeout(() => A.play('bash'), 180); setTimeout(() => A.play('bash'), 360); setTimeout(() => A.play('fanfare'), 620);
    BI.R.shake(2.5); fx('spark', S.me.x, S.me.y - 1.2, 16);
    stat('build'); U().hud();
    const lv = W.townLv(), nm = W.TOWN_LV[lv];
    if (S.save.townLv !== lv) { S.save.townLv = lv; if (lv > 0) setTimeout(() => U().area && U().area('🎉 ' + nm), 900); }
    if (p.npc && p.npc !== 'tuanzi') {
      const def = D.NPCS.find((n) => n.id === p.npc);
      U().close(); U().dialog({ name: def.n, npc: def, text: W.town['w_' + p.npc] > 1 ? '小屋盖好啦！有屋顶、有窗户……谢谢你！\n今晚我再在帐篷里睡最后一晚，明天一早就搬进去！' : `你好呀，我是${def.n}！听说这座岛正一点点建起来，我就搬来了。\n新房子我很喜欢——以后就是邻居啦，请多关照！` });
    } else if (p.npc) { const def = D.NPCS[0]; U().close(); U().dialog({ name: def.n, npc: def, text: '哇——！是给我的房子吗？！有屋顶、有窗户，还有烟囱！\n谢谢你！我再也不用怕下雨了！' }); }
    else U().toast('🎉 ' + p.n + ' 建好了！' + (p.done || ''));
    touch(); return true;
  };


  /* ---------- 从零开荒：剧情（进度都在世界文档 town / story 里，以后联机全岛共享） ---------- */
  const story = () => N.docs.story || {};
  game.story = story;
  const people = () => (S.guests.length ? S.npcs.concat(S.guests) : S.npcs); // 居民 + 来访的人
  game.people = people;
  game.KAPI_STAY = 1000; // 卖给卡皮这么多莓币的东西，他就决定留下来摆摊
  function flag(k, v) { N.patch('town', { [k]: v || S.t.day }); }
  // 岛上多了 / 少了东西：重新生成小岛（和建设项目建好时一样）
  function rebuild() {
    S.island = W.genIsland(); applyDocs(); if (!S.inHouse) S.room = S.island; W.clearPaths();
    // 以防万一：新东西压住的东西，家具还给玩家，其余清掉
    for (const [i, o] of [...S.island.ovr]) {
      const b = S.island.base[i];
      if (!S.island.block[i] && !(b && b.k === 'pub') || o.k === 'e' || o.k === 'gone') continue;
      if (o.k === 'f') game.give(o.v, 1, true);
      else if (o.k === 'pub' && MOVABLE[o.v]) game.give(MOVABLE[o.v], 1, true); // 营地设施：收回背包，换个地方再摆
      S.island.ovr.delete(i); N.patch('i.' + ((i % W.MW) >> 4) + '.' + (Math.floor(i / W.MW) >> 4), { ['o' + i]: 0 });
    }
    refreshNpcs(); BI.R.setSeason(S.t.season); if (!S.inHouse) unstick();
  }
  game.rebuild = rebuild;
  const lines = (arr, o, done) => U().story(arr, o, done);
  const TZ = () => ({ npc: D.NPCS[0], name: D.NPCS[0].n });
  /* 营地设施：帐篷包、营火、工作台、公告板。找块空地放下就行，以后长按还能挪 */
  const KIT_PUB = { k_fire: 'campfire', k_wbench: 'wbench', k_board: 'board' };
  const KIT_FLAG = { k_fire: 'fire', k_wbench: 'wbench', k_board: 'board' };
  function placeKit(id, f) {
    const v = KIT_PUB[id], k = KIT_FLAG[id];
    setObj(S.island, f.x, f.y, { k: 'pub', v }); game.takeSlot(S.save.inv.findIndex((x) => x && x.id === id));
    A.play('bash'); setTimeout(() => A.play('place'), 140); fx('spark', f.x + 0.5, f.y - 0.4, 10); BI.R.shake(1.5);
    const first = !W.has(k);
    if (first) flag(k);
    touch(); U().hud();
    if (first && k === 'fire') U().toast('营火噼啪作响，一缕炊烟慢慢飘上了天空……');
  }
  game.placeKit = placeKit;
  function pitchTent(f) {
    const { x, y } = tentRect(f);
    for (let yy = y; yy < y + 2; yy++) for (let xx = x; xx < x + 3; xx++) { const o = W.objAt(S.room, xx, yy, S.t); if (o && SMALL[o.k]) pickUp(o, { x: xx, y: yy }); } // 脚下的杂草、树枝、小石子顺手收走
    game.take('k_tent', 1);
    const first = !W.has('tent'), up = { tp: [x, y] }; if (first) up.tent = S.t.day;
    N.patch('town', up);
    if (first && !(N.docs['h.me'] || {}).o19) N.patch('h.me', { o19: { k: 'f', v: 'f_bedroll' } }); // 帐篷里铺好睡袋
    rebuild();
    S.fade = 0.6; A.play('bash'); setTimeout(() => A.play('bash'), 160); setTimeout(() => A.play(first ? 'fanfare' : 'place'), 380); BI.R.shake(2); fx('spark', x + 1.5, y + 0.6, 14);
    touch(); U().hud();
    if (first) U().toast('⛺ 帐篷搭好了！钻进去，在睡袋上就能一觉睡到天亮。');
  }
  game.pitchTent = pitchTent;
  function packTent() {
    if (S.inHouse || !W.tentPos()) return;
    if (game.add('k_tent', 1)) { A.play('err'); U().toast('背包满了'); return; }
    N.patch('town', { tp: 0 }); rebuild(); A.play('pick'); U().toast('帐篷收起来了，里面的东西都还在。找块空地重新搭吧。'); touch(); U().hud();
  }
  game.packTent = packTent;
  // 团子来的时候：工作台和公告板摆在营火旁边的空地上
  function nearFree(cx, cy) {
    const room = S.island, t = S.t;
    for (let r = 2; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = cx + dx, y = cy + dy;
      if (!room.reach[y * room.S + x] || placeWhy(x, y, true)) continue;
      if (W.solidAt(room, x, y + 1, t) || W.objAt(room, x, y + 1, t)) continue; // 前面留出站的地方
      return [x, y];
    }
    return null;
  }
  function campCenter() {
    for (const [i, o] of S.island.ovr) if (o.k === 'pub' && o.v === 'campfire') return [i % S.island.S, Math.floor(i / S.island.S)];
    const tp = W.tentPos(); if (tp) return [tp[0] + 1, tp[1] + 3];
    return [Math.floor(S.me.x), Math.floor(S.me.y)];
  }
  function setupCamp() {
    const was = S.room; S.room = S.island; // placeWhy 看的是当前房间
    const [cx, cy] = campCenter();
    for (const id of ['k_wbench', 'k_board']) {
      const k = KIT_FLAG[id]; if (W.has(k)) continue;
      const p = nearFree(cx, cy);
      if (p) setObj(S.island, p[0], p[1], { k: 'pub', v: KIT_PUB[id] }); else game.give(id, 1, true); // 实在没地方：交给玩家自己摆
      flag(k);
    }
    S.room = was;
  }
  game.setupCamp = setupCamp;
  /* 团子：营火生起来的第二天早上，看见炊烟划船上岛 */
  let arrive = null;
  const GFR = {}, frames = (def) => GFR[def.n] || (GFR[def.n] = G.charFrames(G.npcOpts(def)));
  const GU = {};
  function guest(id, def, x, y, dir, onTalk, moving) {
    const g = GU[id] || (GU[id] = { id, def, i: 20 + Object.keys(GU).length, guest: true, frames: frames(def), st: null, hopT: 0 });
    g.st = { x, y, dir, moving: !!moving }; g.onTalk = onTalk; return g;
  }
  function startArrival() {
    const m = S.me, room = S.island, t = S.t;
    let best = null;
    for (let k = 0; k < 80 && !best; k++) { // 从离主角 6–9 格、走得过来的地方走过来（先找北边：海滩在那边）
      const a = -Math.PI / 2 + (rnd() - 0.5) * (k < 40 ? 1.8 : 6.2), r = 6 + rnd() * 3, x = Math.floor(m.x + Math.cos(a) * r), y = Math.floor(m.y + Math.sin(a) * r);
      if (x < 1 || y < 1 || x >= W.MW - 1 || y >= W.MH - 1 || W.solidAt(room, x, y, t)) continue;
      const path = W.pathMob(room, x, y, Math.floor(m.x), Math.floor(m.y - 0.1), t, false);
      if (path && path.length > 3 && path.length < 18) best = { x: x + 0.5, y: y + 0.6, path, pi: 1 };
    }
    arrive = Object.assign(best || { x: m.x + 1.2, y: m.y, path: [], pi: 0 }, { t: 0, dir: 0, talked: false });
    U().toast('远处的海面上，一条粉色的小船靠了岸……有人朝这边跑过来了！');
  }
  function updArrival(dt) {
    const a = arrive, m = S.me; a.t += dt;
    if (a.talked) return;
    const d = Math.hypot(m.x - a.x, m.y - a.y);
    let moving = false;
    if (d > 1.15 && a.t < 12 && a.pi < a.path.length) {
      const wp = a.path[a.pi], dx = wp[0] - a.x, dy = wp[1] - a.y, dd = Math.hypot(dx, dy), st = 3.4 * dt;
      if (dd <= st) { a.x = wp[0]; a.y = wp[1]; a.pi++; } else { a.x += (dx / dd) * st; a.y += (dy / dd) * st; }
      a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; moving = true;
    } else if (!U().blocking() && !S.inHouse) {
      a.talked = true; const dx = m.x - a.x, dy = m.y - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0;
      S.me.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 2 : 1) : dy < 0 ? 0 : 3; S.auto = null;
      A.play('fanfare');
      lines(['呼——呼——！果然有人！我在海上漂了好几天，昨天晚上忽然看见这边升起了一缕炊烟！', '我叫团子！你是一个人上岛的吗？好厉害……这座岛好漂亮，我也想住下来！',
        '这个送你——我多带了一根钓竿和一张捕虫网，都是旧的，不过还能用。水里有鱼影就甩一竿，看见虫子就挥一网！',
        '船上还有我爷爷的旧工作台和一块公告板，我帮你摆在营火边上啦。工具钝了就在工作台上修，攒够材料还能换更好的。',
        '公告板上写着岛上要建的东西。先修一座小码头吧！我有个跑船做买卖的朋友叫卡皮，有了码头他就能靠岸。'], TZ(), () => {
        flag('tz'); arrive = null; grantTool('rod', 0); grantTool('net', 0); setupCamp(); rebuild(); S.fade = 0.5; A.play('pick');
        U().toast('⛺ 团子在你的帐篷旁边搭起了她的帐篷。腰带上多了钓竿和捕虫网。'); touch(); U().hud();
      });
    }
    a.moving = moving;
  }
  /* 卡皮：码头建好以后隔天来一趟，卖得够多就留下来 */
  function talkKapi() {
    const open = () => U().open('shop', 'boat');
    if (!story().kmet) {
      N.patch('story', { kmet: S.t.day });
      return lines(['哟——！你就是团子说的那位岛主吧？我是卡皮，跑船做点小买卖。', '码头修得真结实！以后我隔一天来一趟，岛上捡到、钓到、种出来的东西，我都收。', '见面礼：一把旧浇水壶，还有五包芜菁种子。选中种子对着草地按一下就种好了，每天浇浇水，长得更快！', '这座岛上的莓币，就从我这儿开始流通啦。来，看看今天有什么要卖的！'], { npc: D.KEEPER, name: D.KEEPER.n }, () => {
        if (grantTool('can', 0)) U().toast('腰带上多了一把旧浇水壶');
        game.give('sd_turnip', 5); touch(); open();
      });
    }
    open();
  }
  game.afterShop = function () {
    if (W.has('stall') || (story().sold || 0) < game.KAPI_STAY || !W.kapiDock(S.t)) return;
    lines(['生意比我想的好太多了！这座岛上的好东西，又多又新鲜。', '我决定了——不走了！我这就去营地北边把小摊支起来，以后天天都能找我买卖。', '等岛上再热闹些，我还想盖一间像样的杂货铺呢！'], { npc: D.KEEPER, name: D.KEEPER.n }, () => {
      flag('stall'); rebuild(); S.fade = 0.6; A.play('fanfare'); touch(); U().hud();
      U().toast('🏪 卡皮在营地北边摆起了小摊。公告板上也多了新的建设项目！');
    });
  };
  function updGuests() {
    const t = S.t, out = [];
    if (!S.room.interior) {
      if (W.kapiDock(t)) out.push(guest('kapi', D.KEEPER, W.PIER.keeper[0], W.PIER.keeper[1], 0, talkKapi));
      if (arrive) out.push(guest('tz', D.NPCS[0], arrive.x, arrive.y, arrive.dir, () => {}, arrive.moving));
      if (BI.game.visitorGuests) out.push(...BI.game.visitorGuests());
    }
    S.guests = out;
  }
  // 随剧情出现的船和小帐篷（画在世界里）
  game.scenery = function () {
    const t = S.t, out = [];
    if (S.room.interior) return out;
    if (W.kapiDock(t)) out.push({ s: 'tradeboat', x: 49.7, y: 5.6 });
    if (arrive || (W.has('tz') && W.town.tz === t.day && !W.has('board'))) out.push({ s: 'pinkboat', x: 53, y: 7.4 });
    if (game.visitorScenery) out.push(...game.visitorScenery());
    return out;
  };
  let stT = 0, stDay = 0;
  function storyTick(dt) {
    const t = S.t;
    if (t.day !== stDay) { if (stDay) refreshNpcs(); stDay = t.day; } // 新的一天：盖好小屋的访客搬进去
    if (arrive) updArrival(dt);
    updGuests();
    if ((stT -= dt) > 0) return; stT = 0.5;
    if (U().blocking()) return;
    if (W.has('fire') && !W.has('tz') && !arrive && !S.inHouse && t.day > W.town.fire && t.hour >= 6 && t.hour < 20) startArrival();
    if (W.kapiDock(t)) {
      if (!W.has('kapi')) {
        flag('kapi'); const s = S.save;
        if (s.owed) { s.coins += s.owed; U().toast(`卡皮把公告板上记着的清单奖励兑成了莓币：+${s.owed} ${D.COIN}`); s.owed = 0; touch(); }
        checkAch(); U().hud();
      }
      if (S.save.kseen !== t.day) { S.save.kseen = t.day; touch(); U().toast('卡皮的货船靠在北边的码头上了（傍晚 7 点前都在）'); A.play('ready'); }
    }
    if (game.visitorTick) game.visitorTick();
  }
  /* 目标卡：只有一行建议（点一下展开说明），从不挡路；开荒三幕走完交给原来的引导 */
  let goalTgt = null;
  game.goalTarget = () => goalTgt;
  const pos = (o) => { for (const [i, q] of S.island.ovr) if (q.k === 'pub' && q.v === o) return [i % S.island.S + 0.5, Math.floor(i / S.island.S) + 1.4]; return null; };
  game.storyGoal = function () {
    goalTgt = null;
    if (W.has('stall')) return null;
    const H = W.has, t = S.t;
    let g;
    if (!H('tent')) g = { t: '点「建造」，把帐篷搭起来', more: '「建造」→「营地」→ 帐篷包，在一块 3×2 格的空地上点一下。搭在哪儿都行。', btn: 1 };
    else if (!H('fire')) g = { t: '在帐篷附近生一堆营火', more: '「建造」→「营地」→ 营火，点一下空地。以后用「拆除」就能收回来换地方。', btn: 1 };
    else if (!H('tz')) {
      const slept = t.day > W.town.fire;
      g = slept ? { t: '炊烟飘得很远……四处走走看', more: '白天在营火附近转转，说不定会有人来。' } : { t: '钻进帐篷，睡到天亮', more: '面对帐篷门按行动键进去，对着睡袋再按一下。' };
      if (!slept && W.tentPos()) g.tgt = [W.tentPos()[0] + 1.5, W.tentPos()[1] + 3.2];
    } else if (!H('pier')) {
      const ok = game.projects().some((o) => o.p.id === 'pier' && o.st === 'ok');
      g = { t: ok ? '材料够了！去公告板建小码头' : '为小码头攒材料：木材、石头、树枝', more: '公告板的「建设」页写着要多少。砍树得木材，敲石头得石头，树下能捡到树枝。', go: 'board', tgt: ok ? pos('board') : null };
    } else if (!story().kmet) g = { t: H('kapi') || W.kapiDock(t) ? '卡皮的货船靠岸了，去码头打个招呼' : '等卡皮的货船靠岸（隔天来一次）', more: '码头建好的第二天起，卡皮隔一天来一趟，白天停在北边的码头。', tgt: W.kapiDock(t) ? [W.PIER.keeper[0], W.PIER.keeper[1] + 1.4] : null };
    else {
      const sold = Math.min(game.KAPI_STAY, story().sold || 0);
      g = { t: `卖东西给卡皮 ${sold.toLocaleString()}/${game.KAPI_STAY.toLocaleString()}`, more: '鱼、虫、水果、种出来的菜都能卖。卖得够多，卡皮也许会留下来摆摊。' };
    }
    goalTgt = g.tgt || null;
    return g;
  };
  function intro() {
    S.me.dir = 0;
    // 不挡操作：一上来就能走，字幕在上面自己淡出
    U().hud(); U().caption(['……终于靠岸了。岛上一个人也没有。', '天黑之前，找块平地把帐篷搭起来吧。']);
  }
  // 老存档：开荒剧情算作已经走完（帐篷、营火、团子、工作台、公告板、码头、卡皮的小摊都在）
  function oldFlags() { const f = { v: 2 }; W.STORY.forEach((k) => (f[k] = 1)); f.pier = 1; f.antler = 1; if (game.oldVisitorFlags) Object.assign(f, game.oldVisitorFlags()); return f; }
  /* 调试 / 测试用（界面上没有入口） */
  game.debug = {
    // 跳过开荒：三幕都算走完；腰带上五样结实的工具，背包里 5 包芜菁种子，500 莓币；营地设施摆在老位置
    skipIntro() {
      U().closeDialog(); U().close();
      const f = oldFlags(); for (const k in f) if (W.town[k] && k !== 'v') delete f[k];
      const P = W.PLOTS[W.PLAYER_PLOT]; if (!W.has('home') && !W.tentPos()) f.tp = [P.x, P.y];
      f.v3 = 1; N.patch('town', f); N.patch('h.me', { o19: N.docs['h.me'].o19 || { k: 'f', v: 'f_bedroll' } });
      if (!story().kmet) N.patch('story', { kmet: S.t.day });
      const inv = S.save.inv; for (let i = 0; i < inv.length; i++) if (inv[i] && item(inv[i].id).t === 'kit') inv[i] = null;
      D.TOOL_IDS.forEach((id) => grantTool(id, 1));
      if (!game.count('sd_turnip')) game.add('sd_turnip', 5);
      if (S.save.coins < 500) S.save.coins = 500;
      S.save.intro = 1; S.save.sel = Math.max(0, inv.findIndex((x) => x && x.id === 'sd_turnip'));
      arrive = null; rebuild();
      const I = S.island, has = (v) => [...I.ovr.values()].some((o) => o.k === 'pub' && o.v === v);
      if (!has('board')) setObj(I, 44, 30, { k: 'pub', v: 'board' });
      if (!has('wbench')) setObj(I, 49, 30, { k: 'pub', v: 'wbench' });
      if (!S.inHouse) { S.me.x = W.SPAWN.x; S.me.y = W.SPAWN.y; unstick(); }
      touch(); U().hud(); checkAch();
    },
    skip(min) { W.offset += min; N.patch('meta', { off: W.offset }); S.t = W.time(); }, // 时间往前拨 min 游戏分钟
    flag, rebuild,
  };


  /* ---------- 人气和访客（P2）：新邻居是自己坐船来的，不是买来的 ---------- */
  // 人气：建设项目 12、居民 10、种下的花 1（最多 40）、摆在岛上的家具 2（最多 60）、博物馆藏品 1（最多 60）
  game.appeal = function () {
    let fl = 0, fu = 0;
    for (const [i, o] of S.island.ovr) if (o.k === 'fl') fl++; else if (o.k === 'f' && o.v !== 'f_fence') fu++; // 栅栏不算家具（便宜，算进去人气就太好刷了）
    const proj = D.PROJECTS.filter((p) => W.has(p.id)).length, res = D.NPCS.filter((n) => W.npcHere(n.id)).length, mu = Object.keys(N.docs.museum || {}).length;
    return proj * 12 + res * 10 + Math.min(40, fl) + Math.min(60, fu * 2) + Math.min(60, mu);
  };
  const VCAMP = { tent: [55.5, 9.9], at: [56.7, 10.5] }; // 码头东边的沙滩
  const vis = () => story().vis || null; // { id, d: 到达那天, w: 心愿种类, ok: 心愿达成那天 }
  // 下一位该来的访客（还没搬来、也没在露营的）
  game.nextVisitor = function () {
    for (const [id, need] of D.VISITORS) if (!W.has('w_' + id)) return { id, need, def: D.NPCS.find((n) => n.id === id) };
    return null;
  };
  game.oldVisitorFlags = () => { const f = {}; D.VISITORS.forEach(([id]) => (f['w_' + id] = 1)); return f; };
  function visitorHere(t) {
    const v = vis(); if (!v) return null;
    if (W.has('h_' + v.id) && t.day > W.town['h_' + v.id]) return null; // 已经搬进小屋了
    if (!v.ok && t.day > v.d + 1) return null; // 两天没帮上忙：先走了
    return v;
  }
  game.visitorNow = () => visitorHere(S.t);
  game.visitorGuests = function () {
    const t = S.t, v = visitorHere(t); if (!v) return [];
    const def = D.NPCS.find((n) => n.id === v.id); if (t.hour < 7 || t.hour >= 20) return []; // 晚上在帐篷里睡觉
    return [guest('v_' + v.id, def, VCAMP.at[0], VCAMP.at[1], 0, talkVisitor)];
  };
  game.visitorScenery = function () { const v = visitorHere(S.t); return v ? [{ s: 'smalltent', x: VCAMP.tent[0], y: VCAMP.tent[1] }] : []; };
  function talkVisitor() {
    const v = vis(), def = D.NPCS.find((n) => n.id === v.id), kind = D.KIND_N[v.w], o = { npc: def, name: def.n };
    if (v.ok) return lines(W.has('h_' + v.id) ? ['小屋盖好啦？！我收拾一下，明天一早就搬进去！'] : ['公告板上已经贴出我的小屋啦！材料凑齐了就能盖。', '盖好的第二天早上，我就搬进去！'], o);
    const has = S.save.inv.findIndex((x) => x && item(x.id).t === v.w);
    if (!v.met) {
      N.patch('story', { vis: Object.assign({}, v, { met: 1 }) });
      return lines([`你好呀！我叫${def.n}。在海上就听说这座岛越来越热闹了，就划船过来看看。`, '这里真不错……要是能在这儿住下就好了。', `对了，我一直想要一样「${kind}」。要是你能帮我找来，我就下定决心搬过来！`], o, has >= 0 ? talkVisitor : null);
    }
    if (has < 0) return lines([`要是能有一样「${kind}」就好了……我会在这儿待到明天。`], o);
    U().dialog({ name: def.n, npc: def, text: `咦，你带着${item(S.save.inv[has].id).n}！可以送给我吗？`, options: [{ t: `送给${def.n}`, f: () => {
      const id = S.save.inv[has].id; game.takeSlot(has); stat('gift');
      N.patch('story', { vis: Object.assign({}, vis(), { ok: S.t.day }) }); N.patch('town', { ['w_' + v.id]: S.t.day });
      const r = rec(v.id); r.met = 1; r.f = (r.f || 0) + 3; touch(); A.play('fanfare'); U().hud();
      lines([`哇——${item(id).n}！谢谢你！我决定了，就住在这座岛上！`, '我去和团子商量一下，把我的小屋贴到公告板上。材料凑齐了就能盖！'], o, () => U().toast(`🏠 公告板上多了「${def.n}的小屋」`));
    } }, { t: '再想想' }] });
  }
  // 每过一会儿看看：人气够了，下一位访客坐船来；没帮上忙走掉的，过三天再来
  function visitorTick() {
    const t = S.t;
    if (!W.has('stall') || S.room.interior || t.hour < 7 || t.hour >= 17) return;
    const v = vis();
    if (v && !W.has('w_' + v.id)) { // 上一位还没定下来
      if (t.day <= v.d + 1) return;
      if (t.day < v.d + 5) return; // 走掉以后过几天再回来
    } else if (v && !(W.has('h_' + v.id) && t.day > W.town['h_' + v.id])) return; // 心愿达成了、还没搬进去
    const nx = game.nextVisitor(); if (!nx || game.appeal() < nx.need) return;
    const again = v && v.id === nx.id;
    N.patch('story', { vis: { id: nx.id, d: t.day, w: again ? v.w : nx.def.like[Math.floor(W.hash(t.day, 31, 7) * nx.def.like.length)], met: again ? 1 : 0 } });
    A.play('ready');
    U().toast(again ? `${nx.def.n}又划着小船回来了，还在码头东边的沙滩上露营。` : '一条小船靠在了码头边……有位访客在东边的沙滩上搭起了小帐篷！');
  }
  // 鹿博士：图鉴里的发现够多了，他就会坐卡皮的船来
  function antlerTick() {
    if (W.has('antler') || !W.has('stall') || S.room.interior || S.t.hour < 7 || S.t.hour >= 19) return;
    const dex = new Set(Object.keys(S.save.dex).concat(Object.keys(N.docs.museum || {}))).size;
    if (dex < D.ANTLER_DEX) return;
    lines(['你好，你好！我是研究鱼、虫和化石的鹿博士。听卡皮说，这座岛上的新发现一样接一样。', '我想在这里开一座博物馆，把大家找到的东西都好好收藏起来。营地北边那块空地就很合适！', '博物馆的工程我已经贴到公告板上了。建好以后，第一次发现的东西都可以捐进来。'], { npc: D.CURATOR, name: D.CURATOR.n }, () => { flag('antler'); rebuild(); U().hud(); });
  }
  game.visitorTick = function () { visitorTick(); antlerTick(); };

  /* ---------- 启动 ---------- */
  /* ---------- 老存档：工具从背包搬到腰带上，营地设施变成能挪的东西 ---------- */
  function migrateTools(save) {
    const tools = save.tools || (save.tools = {});
    const up = (id, lv) => { const c = tools[id]; if (!c || c.lv < lv) tools[id] = { lv, d: D.TOOLS[id].dur[lv] }; };
    const take = (list) => { for (let i = 0; i < list.length; i++) { const it = list[i]; if (!it) continue; const id = it.id === 'axe0' ? 'axe' : it.id; if (D.TOOLS[id]) { up(id, it.id === 'axe0' ? 0 : 1); list[i] = null; } } };
    take(save.inv); if (save.store) { take(save.store); save.store = save.store.filter(Boolean); }
    up('axe', 0); up('shovel', 0);
    if (W.has('tz')) { up('rod', 0); up('net', 0); }
    if (W.has('kapi')) up('can', 0);
    if (save.set) delete save.set.auto; // 「智能工具」开关没有了：一直是智能的
    for (const key in N.docs) if (key.startsWith('i.') || key === 'h.me') { // 地上掉着的旧工具：捡起来就挂回腰带
      const f = N.docs[key], p = {};
      for (const k in f) if (f[k] && f[k].k === 'it' && f[k].v === 'axe0') p[k] = Object.assign({}, f[k], { v: 'axe', lv: 0 });
      if (Object.keys(p).length) N.patch(key, p);
    }
    if (W.town.v3) return false;
    const f = { v3: 1 }, P = W.PLOTS[W.PLAYER_PLOT];
    if (W.has('tent') && !W.has('home')) f.tp = [P.x, P.y]; // 老帐篷就在原来的宅地上
    N.patch('town', f);
    const inv = save.inv, has = (id) => inv.some((x) => x && x.id === id);
    if (!W.has('tent') && !has('k_tent')) { const i = inv.indexOf(null); if (i >= 0) inv[i] = { id: 'k_tent', n: 1 }; }
    if (!W.has('fire') && !has('k_fire')) { const i = inv.indexOf(null); if (i >= 0) inv[i] = { id: 'k_fire', n: 1 }; }
    return true;
  }
  function migrateCamp() {
    const I = S.island, put = (x, y, v) => { if (!I.ovr.get(y * I.S + x)) setObj(I, x, y, { k: 'pub', v }); };
    if (W.has('board')) put(44, 30, 'board');
    if (W.has('wbench')) put(49, 30, 'wbench');
    if (W.has('fire') && !W.has('plaza')) put(45, 33, 'campfire');
    if (W.has('tz')) { setupCamp(); S.save.inv = S.save.inv.map((x) => (x && (x.id === 'k_wbench' || x.id === 'k_board') ? null : x)); }
  }
  game.start = function (save) {
    S.save = save;
    if (!Number.isFinite(save.coins)) save.coins = 0; // 坏掉的莓币数（比如 NaN 存成了 null）
    const fresh = !N.docs.meta;
    if (!N.docs.meta) {
      const raw = (Date.now() - W.EPOCH) / 1000, gm0 = Math.ceil(raw / 40320) * 40320 + 8 * 60;
      N.patch('meta', { off: gm0 - raw, first: Math.floor(gm0 / 1440) });
    }
    W.offset = N.docs.meta.off; W.firstDay = N.docs.meta.first;
    if (!N.docs['h.me']) N.patch('h.me', { lv: 1, wl: 'w0', fl: 'l0', rc: 0 });
    // 「从零开荒」以前的老存档（还没有 town 文档）：所有建设项目和开荒剧情都算完成；
    // 上一版开荒存档（town 里没有 v: 2）：项目照旧，开荒剧情算作走完。全新的世界：什么都没有。
    if (!N.docs.town) { const all = { v: 2, v3: 1 }; if (!fresh) { D.PROJECTS.forEach((p) => (all[p.id] = 1)); Object.assign(all, oldFlags()); delete all.v3; } N.patch('town', all); }
    else if (N.docs.town.v !== 2) { const f = oldFlags(); for (const k in f) if (N.docs.town[k] && k !== 'v') delete f[k]; N.patch('town', f); }
    W.town = N.docs.town;
    // 新捏的角色来到一座早就开荒完的岛（比如在老世界上重新开始）：用不着帐篷包，照老规矩发结实的工具
    if (!save.intro && W.has('stall') && save.inv.filter(Boolean).every((x) => x.id === 'k_tent' || x.id === 'k_fire')) {
      save.inv = save.inv.map(() => null); save.tools = {};
      D.TOOL_IDS.forEach((id) => (save.tools[id] = { lv: 1, d: D.TOOLS[id].dur[1] }));
      save.inv[0] = { id: 'sd_turnip', n: 5 }; save.sel = 0; save.coins = 500; save.seenHelp = 0;
    }
    const camp = migrateTools(save); // 工具搬到腰带上；老营地的位置记下来
    migrateWorld(); S.island = W.genIsland(); applyDocs();
    S.room = S.island; S.t = W.time(); S.weather = W.weather(S.t);
    if (camp) migrateCamp();
    refreshNpcs();
    BI.R.init();
    const m = S.me;
    if (save.pos && save.pos.h) game.enterHouse(true);
    if (save.pos) { m.x = save.pos.x; m.y = save.pos.y; } else if (!W.has('tent')) { m.x = W.LAND.x; m.y = W.LAND.y; m.dir = 0; } else { m.x = W.SPAWN.x; m.y = W.SPAWN.y; }
    unstick(); BI.M.init();
    A.sfxVol = save.set.sfx; A.setMus(save.set.mus); BI.R.fancy = save.set.fx !== 0;
    S.meFrames = G.charFrames(G.lookToOpts(save.look));
    if (BI.X) BI.X.reset();
    S.started = true; S.fade = 1;
    U().hud(); N.writeSave(save);
    if (!save.intro) { save.intro = 1; if (!W.has('tent')) intro(); } // 新存档：主角自己的几句心里话，然后就交给玩家
    if (!save.seenHelp) { save.seenHelp = 1; U().open('help'); }
  };
  game.relook = function () { S.meFrames = G.charFrames(G.lookToOpts(S.save.look)); touch(); };
  game.boot = async function () {
    await N.init();
    const save = await N.loadSave();
    U().init(); BI.input();
    U().title(save);
    requestAnimationFrame(loop);
  };

  /* ---------- 输入 ---------- */
  const ACT_KEYS = [' ', 'e', 'E', 'x', 'X', 'Enter']; // 智能键
  const ATK_KEYS = ['j', 'J', 'z', 'Z']; // 攻击键
  const USE_KEYS = ['f', 'F']; // 互动键
  const ALL_KEYS = ACT_KEYS.concat(ATK_KEYS, USE_KEYS);
  BI.input = function () {
    const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    window.addEventListener('keydown', (e) => {
      if (typing(e) || !S.started) return;
      const k = e.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
      if (U().key(k)) return;
      S.keys[k] = true;
      if (e.repeat) return;
      if (ACT_KEYS.includes(k)) game.press();
      else if (ATK_KEYS.includes(k)) game.press('atk');
      else if (USE_KEYS.includes(k)) game.press('use');
      else if (k === 'Shift' || k === 'k' || k === 'K' || k === 'l' || k === 'L' || k === 'c' || k === 'C') game.dash();
      else if (k >= '1' && k <= '8') { A.play('sel', { dir: Math.sign(+k - 1 - S.save.sel) }); game.select(+k - 1); }
      else if (k === 'q' || k === 'Q') { game.select((S.save.sel + D.HOT - 1) % D.HOT); A.play('sel', { dir: -1 }); }
      else if (k === 'r' || k === 'R') { game.select((S.save.sel + 1) % D.HOT); A.play('sel', { dir: 1 }); }
      else if (k === 'i' || k === 'I' || k === 'Tab') { e.preventDefault(); U().open('inv'); }
      else if (k === 'b' || k === 'B') U().open('book');
      else if (k === 'h' || k === 'H') game.goHome();
      else if (k === 'm' || k === 'M') U().open('map');
      else if ((k === 'g' || k === 'G') && BI.X) BI.X.cycle();
    });
    window.addEventListener('keyup', (e) => { S.keys[e.key] = false; if (ALL_KEYS.includes(e.key) && !ALL_KEYS.some((q) => S.keys[q])) game.release(); });
    window.addEventListener('blur', () => { S.keys = {}; game.release(); });
    window.addEventListener('wheel', (e) => { if (!S.started || U().blocking()) return; game.select((S.save.sel + (e.deltaY > 0 ? 1 : D.HOT - 1)) % D.HOT); }, { passive: true });
  };
})();
