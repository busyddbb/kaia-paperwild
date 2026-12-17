/* 莓果岛 — 牧场与野外事件：牧场动物 / 牧羊犬 / 偷东西的狐狸 / 夜袭的狼群
   设计原则：
   - 不会有动物真的死掉或永久丢失：被叼走的都关在森林里的狼穴 / 狐狸洞，白天去就能救回来。
   - 玩家在场时靠“动作”解决（挥工具、敲锣、追上去），不在场时靠“准备”（关门、养狗）。
   - 牧场属于玩家自己（存在私人存档里），事件发生的时间由日期确定性决定，方便以后联机。 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, A = BI.A, S = BI.S, game = BI.game;
  const M = (BI.M = {});
  const U = () => BI.U, rnd = Math.random, RC = W.RANCH;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  S.mobs = [];
  let raid = null, fox = null, gongCd = 0, tick = 0, region = '', notes = [], warned = -1;
  M.raid = () => raid; M.fox = () => fox;

  /* ---------- 存档里的牧场数据 ---------- */
  const lastNight = (t) => (t.hour < 3 ? t.day - 2 : t.day - 1); // 最近一个已经结束的夜晚
  function rs() {
    const s = S.save;
    if (!s.ranch) s.ranch = { an: [], feed: 0, dog: 0, gate: 1, day: S.t.day, nid: 1, fox: [], foxF: 0, foxDay: S.t.day, foxGift: -1, raidDone: lastNight(S.t), due: -1, since: 1e9, wins: 0 };
    return s.ranch;
  }
  M.data = rs;
  const alive = () => rs().an.filter((a) => !a.lost);
  const penSpot = () => ({ x: RC.x0 + 0.5 + rnd() * (RC.x1 - RC.x0), y: RC.y0 + 1.6 + rnd() * (RC.y1 - RC.y0 - 0.9) });
  const say = (text) => { if (S.started && !U().blocking()) U().toast(text); else notes.push(text); };

  /* ---------- 动物的实体 ---------- */
  function mobOf(an) { return S.mobs.find((m) => m.an === an); }
  function spawnAnimal(an, at) {
    const p = at || penSpot();
    const m = { k: an.k, an, x: p.x, y: p.y, tx: p.x, ty: p.y, st: 'idle', t: 1 + rnd() * 4, dir: rnd() < 0.5 ? 1 : -1, ph: rnd() * 4, em: null, emT: 0, hop: 0, flash: 0, sp: D.ANIMALS[an.k].sp };
    S.mobs.push(m); return m;
  }
  function spawnDog() { if (!S.mobs.find((m) => m.k === 'dog')) S.mobs.push({ k: 'dog', x: RC.kennel[0] - 0.5, y: RC.kennel[1] + 0.9, tx: 0, ty: 0, st: 'idle', t: 2, dir: -1, ph: 0, em: null, emT: 0, hop: 0, flash: 0, bite: 0 }); }
  const emote = (m, e, t) => { m.em = e; m.emT = t || 1.2; };
  const voice = (k) => A.play(k === 'chicken' ? 'cluck' : k === 'sheep' ? 'baa' : k === 'cow' ? 'moo' : k === 'dog' ? 'bark' : 'yelp');

  M.init = function () {
    S.mobs.length = 0; raid = null; fox = null; notes = []; pest = null; shots.length = 0; cds.clear(); scanT = 0;
    const r = rs(); W.gateOpen = !!r.gate;
    r.an.forEach((a) => { if (!a.lost) spawnAnimal(a); });
    if (r.dog) spawnDog();
    catchUp();
    region = W.region(Math.floor(S.me.x), Math.floor(S.me.y));
  };

  /* ---------- 每天结算：吃饲料、出产品 ---------- */
  function layEgg() {
    for (let n = 0; n < 30; n++) {
      const p = penSpot(), x = Math.floor(p.x), y = Math.floor(p.y);
      if (!W.objAt(S.island, x, y, S.t) && !W.solidAt(S.island, x, y, S.t)) { game.setObj(S.island, x, y, { k: 'it', v: 'egg', n: 1 }); return; }
    }
  }
  function dayPass() {
    const r = rs(); let hungry = 0;
    for (const a of r.an) {
      if (a.lost) continue;
      if (r.feed > 0) {
        r.feed--; a.g = (a.g || 0) + 1;
        a.sh = 0; if (a.g >= D.ANIMALS[a.k].every) { a.g = 0; if (a.k === 'chicken') layEgg(); else a.rd = 1; }
      } else { hungry++; a.aff = Math.max(0, (a.aff || 0) - 2); }
    }
    return hungry;
  }
  function catchUp() {
    const r = rs(), t = S.t;
    if (r.day < t.day) {
      let hungry = 0;
      for (let d = Math.max(r.day + 1, t.day - 2); d <= t.day; d++) hungry = dayPass();
      r.day = t.day;
      if (hungry) say('🌾 牧场的食槽空了，有 ' + hungry + ' 只动物今天没吃饱（饿着肚子不出产品）');
      else if (alive().length) say('🌾 牧场的动物们吃饱了，去看看有没有蛋、奶和羊毛吧');
    }
    // 错过的夜晚（睡觉 / 没上线）：按“门关没关、有没有狗”直接出结果
    const ln = lastNight(t);
    if (!raid && r.raidDone < ln) {
      for (let n = Math.max(r.raidDone + 1, ln - 2); n <= ln; n++) if (raidTonight(n)) { autoRaid(); break; }
      r.raidDone = ln;
    }
    if (warned !== t.day && raidTonight(t.day) && t.hour < 20.5 && r.raidDone < t.day && (warned = t.day)) say('🐺 森林那边传来狼嚎——今晚狼群可能会下山。天黑前记得关好牧场的门！');
    BI.U && U().hud && S.started && U().hud();
  }
  M.newDay = catchUp;

  /* ---------- 牧场操作 ---------- */
  M.buy = function (k) {
    const r = rs(), def = D.ANIMALS[k];
    if (r.an.length >= D.RANCH_MAX) { A.play('err'); U().toast('牧场住满了（最多 ' + D.RANCH_MAX + ' 只）'); return false; }
    if (S.save.coins < def.cost) { A.play('err'); U().toast(D.COIN + '不够'); return false; }
    game.coins(-def.cost);
    const used = r.an.map((a) => a.nm), free = D.PET_NAMES.filter((n) => !used.includes(n));
    const an = { id: r.nid++, k, nm: pick(free.length ? free : D.PET_NAMES), aff: 10, g: 0, rd: 0, pet: -1, lost: 0 };
    r.an.push(an);
    if (r.since > S.t.day) { r.since = S.t.day; r.due = S.t.day + 1; }
    const m = spawnAnimal(an, { x: RC.gate[0] + 0.5, y: RC.gate[1] - 0.6 }); emote(m, 'h', 2); m.hop = 0.4;
    voice(k); A.play('coin'); game.fx('spark', m.x, m.y - 0.6, 10);
    U().toast('🎉 ' + def.n + '「' + an.nm + '」来到了牧场！记得往食槽里放饲料');
    game.touch(); return true;
  };
  M.buyDog = function () {
    const r = rs();
    if (r.dog) return false;
    if (S.save.coins < D.DOG_COST) { A.play('err'); U().toast(D.COIN + '不够'); return false; }
    game.coins(-D.DOG_COST); r.dog = 1; spawnDog(); A.play('bark'); A.play('coin');
    U().toast('🐕 牧羊犬「阿旺」住进了狗屋。它会帮你赶狐狸、咬狼。'); game.touch(); return true;
  };
  M.rename = function (an, nm) { nm = (nm || '').trim().slice(0, 6); if (nm) { an.nm = nm; game.touch(); } };
  M.raidTonight = raidTonight;
  function raidTonight(n) {
    const r = rs();
    return alive().length > 0 && n > r.since && (n === r.due || W.hash(n, 71, 5) < 0.28);
  }
  M.forecast = function () {
    const t = S.t, r = rs();
    if (raid) return { k: 'raid', n: raid.wolves.filter((w) => w.st !== 'flee').length, wave: raid.wave, waves: raid.waves };
    if (pest) return { k: 'pest', kind: pest.kind, n: pest.list.filter((b) => b.st !== 'flee').length };
    const cur = t.hour < 3 ? t.day - 1 : t.day;
    if (r.raidDone < cur && raidTonight(cur)) return { k: 'tonight' };
    return null;
  };

  function feedTrough() {
    const r = rs(), inv = S.save.inv, val = (id) => D.FEED_VAL[id] || (D.ITEMS[id] && D.ITEMS[id].t === 'crop' ? 3 : 0);
    if (r.feed >= D.TROUGH_MAX) { U().toast('食槽已经满了（' + r.feed + ' 份，够 ' + alive().length + ' 只动物吃 ' + Math.floor(r.feed / Math.max(1, alive().length)) + ' 天）'); return; }
    let si = S.save.sel;
    if (!inv[si] || !val(inv[si].id)) si = inv.findIndex((it) => it && it.id === 'feed');
    if (si < 0) si = inv.findIndex((it) => it && it.id === 'weed');
    if (si < 0) { A.play('err'); U().toast('食槽里还有 ' + r.feed + ' 份。手上没有饲料——杂货铺有卖，杂草和农作物也能倒进去'); return; }
    const it = inv[si], v = val(it.id), nm = D.ITEMS[it.id].n; let used = 0;
    while (inv[si] && r.feed < D.TROUGH_MAX) { r.feed = Math.min(D.TROUGH_MAX, r.feed + v); game.takeSlot(si, 1); used++; }
    A.play('plant'); game.fx('leaf', RC.trough[0] + 0.5, RC.trough[1] + 0.2, 6, '#e8c860');
    const n = Math.max(1, alive().length);
    U().toast('倒进了 ' + used + ' 份' + nm + '。食槽 ' + r.feed + '/' + D.TROUGH_MAX + '，够吃 ' + Math.floor(r.feed / n) + ' 天');
    game.touch();
  }
  function toggleGate() {
    const r = rs(), m = S.me;
    if (r.gate && Math.floor(m.x) === RC.gate[0] && Math.floor(m.y - 0.1) === RC.gate[1]) return;
    if (r.gate && S.mobs.some((w) => (w.k === 'wolf' || w.k === 'fox') && Math.floor(w.x) === RC.gate[0] && Math.floor(w.y - 0.1) === RC.gate[1])) return;
    r.gate = r.gate ? 0 : 1; W.gateOpen = !!r.gate; A.play('door'); game.touch();
    if (raid) raid.gateHp = 10;
    game.float(r.gate ? '门开了' : '门关好了', '#fff8d0');
  }
  function backHome(list, word) {
    list.forEach((a, i) => { a.lost = 0; a.aff = Math.max(0, (a.aff || 0) - 3); const m = spawnAnimal(a); emote(m, 'h', 2.5 + i * 0.2); });
    game.touch(); A.play('fanfare');
    U().toast('🏡 ' + list.map((a) => a.nm).join('、') + ' ' + word);
  }
  function denDialog() {
    const r = rs(), held = r.an.filter((a) => a.lost === 2), loot = r.fox, fruit = S.save.inv.findIndex((it) => it && D.ITEMS[it.id].t === 'fruit');
    const opts = [];
    let text = r.foxF >= 3 ? '狐狸从洞里探出头，冲你摇了摇尾巴。' : '树根底下有个洞，洞口散落着几根橘色的毛。';
    if (held.length || loot.length) {
      text = '洞里堆着：' + loot.map((l) => D.ITEMS[l.id].n + '×' + l.n).concat(held.map((a) => D.ANIMALS[a.k].n + '「' + a.nm + '」')).join('、') + '。' + (r.foxF >= 3 ? '' : '狐狸缩在最里面，假装不关它的事。');
      opts.push({ t: '全部拿回来', f: () => { loot.forEach((l) => game.give(l.id, l.n)); r.fox = []; if (held.length) backHome(held, '已经送回牧场了'); else A.play('pick'); game.touch(); } });
    }
    if (fruit >= 0 && r.foxGift !== S.t.day) opts.push({ t: '留下一个' + D.ITEMS[S.save.inv[fruit].id].n + '给它', f: () => {
      game.takeSlot(fruit, 1); r.foxGift = S.t.day; r.foxF++; A.play('pick'); game.fx('spark', W.DEN[0] + 0.5, W.DEN[1], 8); game.touch();
      U().toast(r.foxF === 3 ? '🦊 狐狸叼走了水果，蹭了蹭你的手——它把你当朋友了！以后不会再来偷东西，偶尔还会带礼物来看你' : r.foxF < 3 ? '🦊 洞里伸出一只爪子，飞快地把水果扒了进去（再喂 ' + (3 - r.foxF) + ' 次也许能和它交朋友）' : '🦊 狐狸开心地叼走了水果');
    } });
    opts.push({ t: '离开' });
    U().dialog({ name: '狐狸洞', text, options: opts });
  }
  function caveDialog() {
    const r = rs(), held = r.an.filter((a) => a.lost === 1);
    if (raid || S.dark > 0.5) return U().dialog({ name: '狼穴', text: '黑漆漆的洞里有几双绿莹莹的眼睛在盯着你……还是白天再来吧。', options: [{ t: '赶紧走' }] });
    if (!held.length) return U().dialog({ name: '狼穴', text: '一个很深的山洞，里面传来低低的呼噜声。狼白天都在睡觉。', options: [{ t: '悄悄离开' }] });
    U().dialog({ name: '狼穴', text: '洞口的草堆上蜷着' + held.map((a) => D.ANIMALS[a.k].n + '「' + a.nm + '」').join('、') + '，看见你来了直往你身上蹭。狼群在洞里睡得正香。', options: [{ t: '悄悄带它们回家', f: () => backHome(held, '被你从狼穴救回来了') }, { t: '再等等' }] });
  }
  function kennelDialog() {
    const r = rs();
    if (r.dog) return U().toast('狗屋：阿旺的窝。有它在，狐狸不敢靠近牧场，狼来了它也会上去咬');
    U().dialog({ name: '空狗屋', text: '可以领养一只牧羊犬。它会赶走溜进牧场的狐狸，狼群来的时候也会帮你一起守。领养费 ' + D.DOG_COST.toLocaleString() + ' ' + D.COIN + '。', options: [{ t: '领养', f: M.buyDog }, { t: '以后再说' }] });
  }
  M.pub = function (v) {
    switch (v) {
      case 'trough': feedTrough(); return true;
      case 'gate': toggleGate(); return true;
      case 'rsign': U().open('ranch'); return true;
      case 'barn': U().open('ranch'); return true;
      case 'kennel': kennelDialog(); return true;
      case 'den': denDialog(); return true;
      case 'cave': caveDialog(); return true;
    }
    return false;
  };
  M.pubPrompt = (v) => ({ trough: '往食槽里放饲料（' + rs().feed + '/' + D.TROUGH_MAX + '）', gate: rs().gate ? '关上牧场的门' : '打开牧场的门', rsign: '查看牧场', barn: '查看牧场', kennel: rs().dog ? '阿旺的狗屋' : '空狗屋', den: '看看狐狸洞', cave: '看看狼穴' }[v] || '');
  W.pubVar = (v) => (v === 'gate' ? (W.gateOpen ? 'gateo' : 'gate') : v === 'trough' ? (S.save && S.save.ranch && S.save.ranch.feed > 0 ? 'troughf' : 'trough') : v);

  /* ---------- 和动物互动 ---------- */
  function nearMob(test, range) {
    const f = game.front(), m = S.me; let best = null, bd = range || 1.25;
    for (const o of S.mobs) {
      if (!test(o)) continue;
      const d = Math.min(Math.hypot(o.x - (f.x + 0.5), o.y - (f.y + 0.6)), Math.hypot(o.x - m.x, o.y - m.y) - 0.15);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  const tame = (o) => o.an || o.k === 'dog';
  M.prompt = function () {
    if (S.room.interior) return '';
    const fo = nearMob((o) => o.k === 'fox' && o.loot, 1.5); if (fo) return '抓住狐狸！';
    const o = nearMob(tame); if (!o || o.carrier) return '';
    if (o.k === 'dog') return '摸摸阿旺';
    const a = o.an;
    if (a.rd && a.k === 'sheep') return '给' + a.nm + '剪羊毛';
    if (a.rd && a.k === 'cow') return '给' + a.nm + '挤奶';
    return a.pet === S.t.day ? a.nm + '（今天摸过了）' : '摸摸' + a.nm;
  };
  M.interact = function () {
    if (S.room.interior) return false;
    const fo = nearMob((o) => o.k === 'fox' && o.loot, 1.5); if (fo) { foxCaught(fo, '你一把抓住了狐狸的尾巴！'); return true; }
    let o = nearMob(tame);
    if (M.want && S.mobs.includes(M.want) && dist(M.want, S.me) < 2) o = M.want; // 点击走过来的：摸点到的那一只
    M.want = null;
    if (!o || o.carrier) return false;
    const m = S.me; o.dir = m.x < o.x ? -1 : 1; o.st = 'idle'; o.t = 1.5;
    if (o.k === 'dog') { emote(o, 'h', 1.5); o.hop = 0.3; A.play('bark'); game.fx('spark', o.x, o.y - 0.8, 4, '#ff8aa8'); return true; }
    const a = o.an, def = D.ANIMALS[a.k];
    if (a.rd && a.k !== 'chicken') {
      const n = (a.aff || 0) >= 60 && rnd() < 0.5 ? 2 : 1;
      a.rd = 0; a.sh = 1; game.give(def.prod, n); game.stat('ranchp', n); A.play(a.k === 'sheep' ? 'swing' : 'water'); voice(a.k);
      game.fx(a.k === 'sheep' ? 'puff' : 'spark', o.x, o.y - 0.5, 8, '#ffffff'); o.hop = 0.25; emote(o, 'n', 1.2); game.touch();
      return true;
    }
    if (a.pet !== S.t.day) {
      a.pet = S.t.day; a.aff = Math.min(100, (a.aff || 0) + 4); emote(o, 'h', 1.6); o.hop = 0.3; voice(a.k);
      game.fx('spark', o.x, o.y - 0.8, 5, '#ff8aa8'); game.float('♥ ' + a.nm, '#ffb0c4'); game.stat('pet'); game.touch();
    } else { emote(o, 'n', 1); o.hop = 0.2; voice(a.k); }
    return true;
  };
  // 点击走路时用：点到了哪只动物
  M.tapMob = function (wx, wy) {
    let best = null, bd = 0.9;
    for (const o of S.mobs) if (tame(o) || (o.k === 'fox' && o.loot)) { const d = Math.hypot(o.x - wx, o.y - 0.5 - wy); if (d < bd) { bd = d; best = o; } }
    if (best && best.an) { M.want = best; best.st = 'idle'; best.t = 4; } // 被点到的动物会停下来等你
    return best;
  };

  /* ---------- 挥工具 / 敲锣 ---------- */
  function wolfHit(w, from, power) {
    if (w.st === 'flee') return;
    w.hp -= power || 1; w.flash = 0.16; w.stun = 0.45;
    const a = Math.atan2(w.y - from.y, w.x - from.x); w.kx = Math.cos(a) * 9; w.ky = Math.sin(a) * 9;
    A.play('yelp'); game.fx('spark', w.x, w.y - 0.6, 8, '#fff6c0');
    if (w.carry) { release(w.carry); w.carry = null; }
    if (w.hp <= 0) {
      w.st = 'flee'; w.path = null; emote(w, 'x', 1.5); raid && raid.repelled++;
      game.stat('guard');
      if (rnd() < 0.45) game.give('tuft', 1);
    } else if (w.st === 'steal') { w.st = 'hunt'; w.path = null; w.target = null; }
  }
  function release(mob) {
    mob.carrier = null; mob.st = 'home'; mob.an.lost = 0; emote(mob, '!', 1); mob.hop = 0.3;
    const p = penSpot(); mob.tx = p.x; mob.ty = p.y; voice(mob.k);
  }
  function foxCaught(f, text) {
    if (f.st === 'flee' && !f.loot) return;
    if (f.loot) {
      if (f.loot.mob) { release(f.loot.mob); U().toast('🦊 ' + text + ' ' + f.loot.mob.an.nm + ' 得救了'); }
      else { game.give(f.loot.id, f.loot.n); U().toast('🦊 ' + text + ' ' + D.ITEMS[f.loot.id].n + ' 抢回来了'); }
      f.loot = null;
    } else U().toast('🦊 狐狸吓了一大跳，夹着尾巴跑了');
    f.st = 'flee'; f.path = null; f.t = 0; f.flash = 0.16; emote(f, 'x', 1.2); A.play('yelp'); game.stat('guard');
    game.fx('spark', f.x, f.y - 0.5, 8, '#fff6c0');
  }
  // 挥动任意工具时调用；打到东西返回 true
  // 挥一下能打到的那只（没有就是 null）：行动键用它来决定「赶走它」
  M.swingTarget = function () {
    if (!S.room || S.room.interior || !S.mobs) return null;
    const f = game.front(), c = { x: f.x + 0.5, y: f.y + 0.6 }, m = S.me; let best = null, bd = 1.35;
    for (const o of S.mobs) {
      if ((o.k !== 'wolf' && o.k !== 'fox' && o.k !== 'boar' && o.k !== 'crow') || o.st === 'flee' || o.st === 'gone' || (o.k === 'crow' && o.z > 1.2)) continue;
      const d = Math.min(dist(o, c), dist(o, m) - 0.1); if (d < bd) { bd = d; best = o; }
    }
    return best;
  };
  M.hostileNear = (r) => !!(S.mobs && !S.room.interior && S.mobs.some((o) => (o.k === 'wolf' || o.k === 'fox' || o.k === 'boar') && hostile(o) && o.st !== 'flee' && dist(o, S.me) < r));
  M.gongNear = () => !!(S.mobs && S.mobs.some((o) => (o.k === 'wolf' || o.k === 'fox') && hostile(o) && dist(o, S.me) < 6.5));
  M.swing = function (tool) {
    const best = M.swingTarget(), m = S.me;
    if (!best) return false;
    game.swing(tool, 0.28); A.play('chop'); BI.R.shake(3); S.freeze = 0.07; // 打中的一瞬间顿一下
    strike(best, m, 1);
    return true;
  };
  M.gong = function () {
    if (gongCd > 0) { A.play('err'); U().toast('手还麻着呢，再等 ' + Math.ceil(gongCd) + ' 秒'); return; }
    const m = S.me; gongCd = 8; game.swing('gong', 0.4); A.play('gong'); BI.R.shake(4); S.rings = S.rings || []; S.rings.push({ x: m.x, y: m.y - 0.5, t: 0 });
    let n = 0;
    for (const o of S.mobs.slice()) {
      const d = dist(o, m);
      if (o.k === 'wolf' && d < 6.5) { wolfHit(o, m); n++; }
      else if (o.k === 'fox' && d < 6.5) { foxCaught(o, '哐——狐狸吓得松了口，'); n++; }
      else if (o.an && d < 5) { emote(o, '!', 0.8); o.hop = 0.25; }
    }
    if (!n) game.float('哐——！', '#ffe070');
  };

  /* ---------- 狐狸 ---------- */
  function spotAround(cx, cy, r0, r1, awayFrom) {
    const room = S.island;
    for (let n = 0; n < 60; n++) {
      const a = rnd() * 6.283, r = r0 + rnd() * (r1 - r0), x = Math.floor(cx + Math.cos(a) * r), y = Math.floor(cy + Math.sin(a) * r);
      if (x < 2 || y < 2 || x >= room.W - 2 || y >= room.H - 2 || !room.reach[y * room.S + x] || W.solidAt(room, x, y, S.t)) continue;
      if (awayFrom && Math.hypot(x - awayFrom.x, y - awayFrom.y) < 8 && n < 40) continue;
      return [x, y];
    }
    return null;
  }
  function foxTargets() {
    const r = rs(), room = S.island, t = S.t, out = [];
    const dog = !!r.dog;
    for (const [i, o] of room.ovr) {
      const x = i % room.S, y = (i / room.S) | 0;
      if (o.k === 'crop' && W.cropStage(o, t.gm) >= 3 && !M.guarded(x, y)) out.push({ type: 'crop', x, y, id: o.v, where: '菜地' });
      else if (o.k === 'it' && o.v === 'egg' && W.inPen(x, y) && !dog) out.push({ type: 'egg', x, y, id: 'egg', where: '牧场' });
    }
    if (!dog && rnd() < 0.3) for (const m of S.mobs) if (m.k === 'chicken' && !m.carrier) out.push({ type: 'chicken', x: Math.floor(m.x), y: Math.floor(m.y), mob: m, where: '牧场' });
    return out;
  }
  function startFox() {
    const r = rs(), t = S.t, me = S.me, friend = r.foxF >= 3;
    r.foxDay = t.day; game.touch();
    let tg;
    if (friend) { if (S.room.interior) return; tg = { type: 'visit', x: Math.floor(me.x), y: Math.floor(me.y) }; }
    else { const list = foxTargets(); if (!list.length) return; tg = pick(list); }
    const sp = spotAround(tg.x, tg.y, friend ? 8 : 10, friend ? 11 : 15, friend ? null : me); if (!sp) return;
    const path = W.pathMob(S.island, sp[0], sp[1], tg.x, tg.y, t, true); if (!path || path.length > 60) return;
    fox = { k: 'fox', x: sp[0] + 0.5, y: sp[1] + 0.6, st: friend ? 'visit' : 'sneak', path, pi: 0, tg, loot: null, t: 0, dir: 1, ph: 0, em: null, emT: 0, hop: 0, flash: 0, said: false, home: sp };
    S.mobs.push(fox);
  }
  function follow(o, sp, dt) {
    // 沿着路径走；走完返回 true
    const p = o.path; if (!p || o.pi >= p.length) return true;
    let step = sp * dt;
    while (step > 0 && o.pi < p.length) {
      const [tx, ty] = p[o.pi], dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
      if (d <= step) { o.x = tx; o.y = ty; o.pi++; step -= d; }
      else { o.x += (dx / d) * step; o.y += (dy / d) * step; if (Math.abs(dx) > 0.05) o.dir = dx > 0 ? 1 : -1; step = 0; }
    }
    return o.pi >= p.length;
  }
  // 路线上下一格被玩家摆的东西（栅栏等）挡住了吗
  function blockedAhead(o) {
    const p = o.path; if (!p || o.pi >= p.length - 1) return false;
    const x = Math.floor(p[o.pi][0]), y = Math.floor(p[o.pi][1]), ov = S.island.ovr.get(y * S.island.S + x);
    return !!(ov && W.objSolid(ov, S.t.gm));
  }
  M.blockedAhead = blockedAhead;
  function toward(o, tx, ty, sp, dt) {
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 0.05) return true;
    const s = Math.min(d, sp * dt); o.x += (dx / d) * s; o.y += (dy / d) * s; if (Math.abs(dx) > 0.05) o.dir = dx > 0 ? 1 : -1;
    return d - s < 0.08;
  }
  function removeMob(o) { const i = S.mobs.indexOf(o); if (i >= 0) S.mobs.splice(i, 1); }
  function updFox(dt) {
    const f = fox, me = S.me, d = dist(f, me), r = rs(), out = !S.room.interior;
    f.t += dt; f.ph += dt * (f.st === 'sneak' ? 5 : 12);
    const dog = S.mobs.find((m) => m.k === 'dog');
    switch (f.st) {
      case 'sneak': {
        if (!f.said && f.t > 2.5) { f.said = true; say('🦊 有只狐狸鬼鬼祟祟地溜向' + f.tg.where + '……（走近它，或者挥工具吓跑它）'); }
        if (out && d < 3) { emote(f, '!', 0.7); f.st = 'flee'; f.t = 0; f.hop = 0.35; game.stat('guard'); A.play('yelp'); U().toast('🦊 狐狸发现了你，一溜烟跑了'); break; }
        if (dog && dist(dog, f) < 7) { emote(f, '!', 0.7); f.st = 'flee'; f.t = 0; f.hop = 0.35; A.play('bark'); emote(dog, '!', 1); say('🐕 阿旺把狐狸吼跑了'); break; }
        if (f.tg.mob) { const last = f.path[f.path.length - 1]; last[0] = f.tg.mob.x; last[1] = f.tg.mob.y; }
        if (follow(f, 2.3, dt)) { f.st = 'grab'; f.t = 0; }
        break;
      }
      case 'grab':
        if (out && d < 2.2) { emote(f, '!', 0.7); f.st = 'flee'; f.t = 0; f.hop = 0.35; game.stat('guard'); A.play('yelp'); U().toast('🦊 狐狸正要下嘴，被你吓跑了'); break; }
        if (f.t > 1.1) {
          const tg = f.tg, o = W.objAt(S.island, tg.x, tg.y, S.t);
          if (tg.type === 'chicken') { if (tg.mob.carrier || !S.mobs.includes(tg.mob)) { f.st = 'flee'; f.t = 0; break; } tg.mob.carrier = f; tg.mob.an.lost = 2; f.loot = { mob: tg.mob }; voice('chicken'); }
          else if (o && ((tg.type === 'crop' && o.k === 'crop') || (tg.type === 'egg' && o.k === 'it'))) { game.removeObj(S.island, tg.x, tg.y); f.loot = { id: tg.id, n: 1 }; A.play('pick'); }
          f.st = 'flee'; f.t = 0; f.path = null;
          if (f.loot) say('🦊 狐狸叼起' + (f.loot.mob ? f.loot.mob.an.nm : D.ITEMS[f.loot.id].n) + '就跑！快追！');
        }
        break;
      case 'flee': {
        if (!f.path) { f.path = W.pathMob(S.island, Math.floor(f.x), Math.floor(f.y), W.DEN[0], W.DEN[1] + 1, S.t, true) || []; f.pi = 0; }
        const done = follow(f, f.loot ? 3.9 : 6.4, dt);
        if (done || (f.t > 3 && (!out || d > 15)) || f.t > 40) {
          if (f.loot) {
            if (f.loot.mob) { removeMob(f.loot.mob); say('🦊 狐狸把' + f.loot.mob.an.nm + '叼进了森林……去南边森林的狐狸洞找找看'); }
            else { const e = r.fox.find((l) => l.id === f.loot.id); if (e) e.n += f.loot.n; else r.fox.push(f.loot); say('🦊 狐狸叼着' + D.ITEMS[f.loot.id].n + '跑进了森林……东西应该藏在南边森林的狐狸洞里'); }
            game.touch();
          }
          removeMob(f); fox = null;
        }
        break;
      }
      case 'visit': {
        if (!out) { f.st = 'leave'; f.path = null; break; }
        if (d < 1.8) { f.st = 'gift'; f.t = 0; emote(f, 'h', 2); f.hop = 0.3; break; }
        if (f.t > 1) { f.t = 0; f.path = W.pathMob(S.island, Math.floor(f.x), Math.floor(f.y), Math.floor(me.x), Math.floor(me.y), S.t, true) || []; f.pi = 1; }
        follow(f, 4.2, dt);
        break;
      }
      case 'gift':
        f.dir = me.x > f.x ? 1 : -1;
        if (f.t > 1.2 && !f.gave) {
          f.gave = true; const id = pick(['mush', 'sh_star', 'sh_conch', 'apple', 'peach', 'wood', 'clay', 'iron', 'egg']);
          game.give(id, 1); A.play('pick'); U().toast('🦊 狐狸朋友给你带来了' + D.ITEMS[id].n);
        }
        if (f.t > 3) { f.st = 'leave'; f.path = null; }
        break;
      case 'leave':
        if (!f.path) { f.path = W.pathMob(S.island, Math.floor(f.x), Math.floor(f.y), f.home[0], f.home[1], S.t, true) || []; f.pi = 0; f.t = 0; }
        if (follow(f, 4.6, dt) || f.t > 20) { removeMob(f); fox = null; }
        break;
    }
  }

  /* ---------- 狼群 ---------- */
  function startRaid(id) {
    const n = Math.max(2, Math.min(5, 2 + Math.floor(alive().length / 2))), cx = W.CAVE[0], cy = W.CAVE[1];
    const wins = rs().wins || 0;
    raid = { id, wolves: [], n, total: n, wave: 1, waves: 1 + (wins >= 2 ? 1 : 0) + (wins >= 6 ? 1 : 0), stolen: 0, repelled: 0, gateHp: 10, t: 0, bashT: 0, quota: Math.max(1, Math.ceil(alive().length / 2)) }; // quota：这一趟最多叼走几只
    addWolves(n);
    A.play('howl'); setTimeout(() => A.play('howl'), 1400);
    say(raid.waves > 1 ? '🐺 嗷呜——狼群下山了，今晚要来 ' + raid.waves + ' 波！（挥工具能赶跑它们，弹弓塔和陷阱会帮忙）' : '🐺 嗷呜——狼群下山了，正往牧场来！（挥动手里的工具能赶跑它们，地图上能看到它们的位置）');
    U().hud();
  }
  function addWolves(n) {
    const cx = W.CAVE[0], cy = W.CAVE[1];
    for (let i = 0; i < n; i++) {
      const w = { k: 'wolf', x: cx - 1.5 + i * 0.9 + rnd() * 0.3, y: cy + 1.5 + (i % 2) * 0.7, st: 'howl', t: -i * 0.5, hp: 2, path: null, pi: 0, carry: null, target: null, dir: i % 2 ? 1 : -1, ph: i, em: null, emT: 0, hop: 0, flash: 0, stun: 0, kx: 0, ky: 0 };
      raid.wolves.push(w); S.mobs.push(w);
    }
  }
  function nextWave() {
    raid.wave++; const n = Math.max(2, raid.n - 1); raid.total += n; addWolves(n);
    A.play('howl'); say('🐺 第 ' + raid.wave + ' 波狼群来了！'); U().hud();
  }
  function endRaid(aborted) {
    const r = rs(), rd = raid; raid = null;
    r.raidDone = Math.max(r.raidDone, rd.id);
    for (const w of rd.wolves) { if (w.carry) release(w.carry); removeMob(w); }
    for (const m of S.mobs) if (m.an && m.st === 'panic') { m.st = 'idle'; m.t = 1; }
    if (aborted) { autoRaid(); U().hud(); return; }
    if (rd.stolen === 0) {
      const rew = 200 + 120 * rd.total; r.wins++; game.coins(rew); A.play('fanfare'); game.fx('spark', S.me.x, S.me.y - 1.2, 16);
      say('🐺 狼群被赶跑了，牧场一只都没丢！　+' + rew + ' ' + D.COIN);
    } else say('🐺 狼群叼走了 ' + rd.stolen + ' 只动物。等天亮去南边森林深处的狼穴，可以把它们救回来');
    game.touch(); U().hud();
  }
  // 人不在（睡着了 / 没上线）时的结果：门关着就没事，有狗多半没事
  function autoRaid() {
    const r = rs(), list = alive();
    if (!list.length) return;
    if (!r.gate) { say('🐺 昨晚狼群来过。牧场的门关得好好的，它们绕了几圈就走了'); return; }
    scan();
    if (defs.some((d) => d.d === 'sling' && d.x > RC.x0 - 7 && d.x < RC.x1 + 7 && d.y > RC.y0 - 7 && d.y < RC.y1 + 8) && rnd() < 0.75) { say('🐺 昨晚狼群来过，被牧场边的弹弓塔打跑了。不过门没关，有点悬——睡前记得关门'); return; }
    let k = r.dog ? (rnd() < 0.6 ? 0 : 1) : 1 + (rnd() < 0.4 && list.length > 2 ? 1 : 0);
    k = Math.min(k, list.length);
    if (!k) { say('🐺 昨晚狼群来过，被阿旺赶跑了。不过牧场的门没关，有点悬——睡前记得关门'); return; }
    const names = [];
    for (let i = 0; i < k; i++) { const a = list.splice(Math.floor(rnd() * list.length), 1)[0]; a.lost = 1; names.push(a.nm); const m = mobOf(a); if (m) removeMob(m); }
    say('🐺 昨晚狼群趁你不在溜进了牧场（门没关），叼走了' + names.join('、') + '。去南边森林深处的狼穴把它们救回来吧');
    game.touch();
  }
  function updWolf(w, dt) {
    const me = S.me;
    w.ph += dt * (w.st === 'howl' || w.st === 'bash' ? 3 : 11);
    if (w.kx || w.ky) { w.x += w.kx * dt; w.y += w.ky * dt; w.kx *= Math.pow(0.0005, dt); w.ky *= Math.pow(0.0005, dt); if (Math.abs(w.kx) + Math.abs(w.ky) < 0.3) w.kx = w.ky = 0; }
    if (w.stun > 0) { w.stun -= dt; return; }
    w.t += dt;
    switch (w.st) {
      case 'howl': if (w.t > 3) { w.st = 'come'; w.path = W.pathMob(S.island, Math.floor(w.x), Math.floor(w.y), RC.out[0], RC.out[1], S.t, false) || []; w.pi = 0; } break;
      case 'come': if (blockedAhead(w)) { const np = W.pathMob(S.island, Math.floor(w.x), Math.floor(w.y), RC.out[0], RC.out[1], S.t, false); if (np) { w.path = np; w.pi = 0; } }
        if (follow(w, 3.3 * slow(w), dt)) { w.st = W.gateOpen ? 'hunt' : 'bash'; w.t = 0; w.path = null; } break;
      case 'bash': {
        if (W.gateOpen) { w.st = 'hunt'; break; }
        toward(w, RC.out[0] + 0.5 + Math.sin(w.ph * 0.7 + w.hp) * 0.9, RC.out[1] + 0.75 + (raid.wolves.indexOf(w) % 2) * 0.5, 2, dt); w.dir = RC.gate[0] + 0.5 > w.x ? 1 : -1;
        raid.gateHp -= dt / Math.max(1, raid.wolves.filter((o) => o.st === 'bash').length); // 不管几只狼，门都能撑 10 秒左右
        if ((raid.bashT -= dt) < 0) { raid.bashT = 0.7; A.play('bash'); S.shakes.set(RC.gate[1] * S.island.S + RC.gate[0], 0.3); game.fx('dust', RC.gate[0] + 0.5, RC.gate[1] + 0.8, 3, '#c8914a'); }
        if (raid.gateHp <= 0) { rs().gate = 1; W.gateOpen = true; A.play('chop'); BI.R.shake(3); game.fx('leaf', RC.gate[0] + 0.5, RC.gate[1] + 0.4, 10, '#c8914a'); say('💥 牧场的门被狼撞开了！'); game.touch(); }
        break;
      }
      case 'hunt': {
        if (!W.gateOpen && !W.inPen(Math.floor(w.x), Math.floor(w.y))) { w.st = 'come'; w.path = [[RC.out[0] + 0.5, RC.out[1] + 0.6]]; w.pi = 0; break; }
        if (!w.target || w.target.carrier || !S.mobs.includes(w.target)) {
          let best = null, bd = 99;
          for (const m of S.mobs) if (m.an && !m.carrier) { const d = dist(m, w) + raid.wolves.filter((o) => o !== w && o.target === m).length * 4; if (d < bd) { bd = d; best = m; } }
          w.target = best;
          if (!best || raid.stolen + raid.wolves.filter((o) => o.carry).length >= raid.quota) { w.st = 'flee'; w.target = null; w.path = null; raid.left = (raid.left || 0) + 1; break; }
        }
        // 先穿过门，再直奔目标
        if (w.y > RC.gate[1] + 0.2) { toward(w, RC.gate[0] + 0.5, RC.gate[1] + 0.1, 3.6, dt); break; }
        if (toward(w, w.target.x, w.target.y, 3.6 * slow(w), dt) || dist(w, w.target) < 0.6) { w.st = 'grab'; w.t = 0; }
        break;
      }
      case 'grab':
        if (w.t > 0.55) {
          const m = w.target;
          if (!m || m.carrier || !S.mobs.includes(m)) { w.st = 'hunt'; w.target = null; break; }
          if (raid.stolen + raid.wolves.filter((o) => o.carry).length >= raid.quota) { w.st = 'flee'; w.target = null; w.path = null; break; } // 同伴已经叼够了，撤
          m.carrier = w; w.carry = m; voice(m.k); emote(m, '!', 1.5); w.st = 'steal'; w.path = null; w.t = 0;
          say('🐺 一只狼叼起了' + m.an.nm + '！快追上去打它！');
        }
        break;
      case 'steal': {
        if (!w.path) { if (w.y < RC.gate[1] + 0.3 && W.inPen(Math.floor(w.x), Math.floor(w.y))) { if (!toward(w, RC.gate[0] + 0.5, RC.gate[1] + 0.9, 3.4, dt)) break; } w.path = W.pathMob(S.island, Math.floor(w.x), Math.floor(w.y), W.CAVE[0], W.CAVE[1] + 1, S.t, false) || []; w.pi = 0; }
        if (follow(w, 3.4, dt)) {
          const m = w.carry; m.an.lost = 1; removeMob(m); raid.stolen++; w.carry = null; game.touch();
          say('🐺 ' + m.an.nm + '被叼回狼穴了……'); w.st = 'gone';
        }
        break;
      }
      case 'flee': {
        if (!w.path) { w.path = W.pathMob(S.island, Math.floor(w.x), Math.floor(w.y), W.CAVE[0], W.CAVE[1] + 1, S.t, true) || []; w.pi = 0; w.t = 0; }
        if (follow(w, 6.2, dt) || (w.t > 2.5 && (S.room.interior || dist(w, me) > 14)) || w.t > 25) w.st = 'gone';
        break;
      }
    }
  }


  /* ---------- 田地保卫：防御设施 + 野猪 + 乌鸦 ----------
     防御设施就是带 def 属性的家具（data.js）：
       scare 稻草人   乌鸦和狐狸不敢碰它周围 4 格内的作物
       torch 火把     狼和野猪在它 2.6 格内放慢脚步
       sling 弹弓塔   自动用石子打 5.5 格内的敌人
       spike 荆棘陷阱 踩上去的狼 / 野猪被扎一下并愣住，能用 3 次
     偷菜的来客（pest）：白天是乌鸦（啄幼苗），傍晚和夜里是野猪（拱菜地）。 */
  const ITEMS = D.ITEMS;
  let defs = [], crops = [], scanT = 0, pest = null;
  const shots = [], cds = new Map();
  M.isDefense = (o) => !!(o && o.k === 'f' && ITEMS[o.v] && ITEMS[o.v].def);
  M.shots = () => shots; M.defs = () => defs; M.pest = () => pest;
  const hostile = (o) => (o.k === 'wolf' || o.k === 'boar' || o.k === 'crow' || (o.k === 'fox' && (o.st === 'sneak' || o.st === 'grab' || (o.st === 'flee' && o.loot)))) && o.st !== 'gone' && !(o.st === 'flee' && o.k !== 'fox');
  M.hostile = hostile;
  // 天外来客：扔过来的树和石头砸在附近，把坏家伙震飞
  M.blast = function (x, y, r) { let n = 0; for (const o of S.mobs.slice()) if (hostile(o) && Math.hypot(o.x - x, o.y - y) < r) { strike(o, { x, y }, 3); n++; } return n; };
  function scan() {
    defs = []; crops = [];
    const R = S.island; if (!R) return;
    for (const [i, o] of R.ovr) {
      if (o.k === 'f' && o.bp == null) { const d = ITEMS[o.v] && ITEMS[o.v].def; if (d) defs.push({ i, x: i % R.S, y: (i / R.S) | 0, d }); }
      else if (o.k === 'crop') crops.push({ i, x: i % R.S, y: (i / R.S) | 0, o });
    }
    for (const k of cds.keys()) if (!defs.some((d) => d.i === k)) cds.delete(k);
  }
  const nearDef = (kind, x, y, r) => defs.some((d) => d.d === kind && Math.hypot(d.x + 0.5 - x, d.y + 0.5 - y) < r);
  M.guarded = (x, y) => nearDef('scare', x + 0.5, y + 0.5, 4.2);
  const slow = (o) => (nearDef('torch', o.x, o.y, 2.6) ? 0.55 : 1);
  function pestHit(b, from, power) {
    if (b.st === 'flee' || b.st === 'gone') return;
    if (b.k === 'crow') { b.st = 'flee'; b.t = 0; emote(b, '!', 1); A.play('caw'); game.fx('leaf', b.x, b.y - 0.6, 5, '#34343e'); pest && pest.repelled++; game.stat('guard'); return; }
    b.hp -= power || 1; b.flash = 0.16; b.stun = 0.5;
    const a = Math.atan2(b.y - from.y, b.x - from.x); b.kx = Math.cos(a) * 7; b.ky = Math.sin(a) * 7;
    A.play('oink'); game.fx('spark', b.x, b.y - 0.5, 8, '#fff6c0');
    if (b.hp <= 0) { b.st = 'flee'; b.path = null; b.t = 0; emote(b, 'x', 1.5); pest && pest.repelled++; game.stat('guard'); }
  }
  // 任何来源（工具、弹弓、陷阱）打到敌人都走这里
  function strike(o, from, power, byTower) {
    if (o.k === 'wolf') wolfHit(o, from, power);
    else if (o.k === 'fox') foxCaught(o, byTower ? '弹弓塔打中了狐狸，' : '啪！狐狸挨了一下，');
    else pestHit(o, from, power);
  }
  function updDefs(dt) {
    if ((scanT -= dt) <= 0) { scanT = 0.8; scan(); }
    const foes = S.mobs.filter(hostile);
    for (let i = shots.length - 1; i >= 0; i--) {
      const sh = shots[i]; sh.t += dt;
      const k = Math.min(1, sh.t / sh.dur); sh.x = sh.x0 + (sh.tg.x - sh.x0) * k; sh.y = sh.y0 + (sh.tg.y - 0.5 - sh.y0) * k; sh.z = Math.sin(k * Math.PI) * 0.9;
      if (k >= 1) { shots.splice(i, 1); if (S.mobs.includes(sh.tg) && hostile(sh.tg)) { strike(sh.tg, { x: sh.x0, y: sh.y0 }, sh.tg.k === 'wolf' ? 0.5 : 1, true); A.play('thud'); } }
    }
    if (!foes.length) return;
    for (const d of defs) {
      const cx = d.x + 0.5, cy = d.y + 0.5;
      if (d.d === 'sling') {
        let cd = (cds.get(d.i) || 0) - dt;
        if (cd <= 0) {
          let best = null, bd = 5.5;
          for (const f of foes) { const dd = Math.hypot(f.x - cx, f.y - cy); if (dd < bd && !(f.k === 'crow' && f.st === 'fly' && f.z > 2)) { bd = dd; best = f; } }
          if (best) { cd = 1.5; shots.push({ x0: cx, y0: cy - 1.1, x: cx, y: cy - 1.1, z: 0, t: 0, dur: Math.max(0.16, bd / 13), tg: best }); A.play('twang'); S.shakes.set(d.i, 0.18); }
          else cd = 0.15;
        }
        cds.set(d.i, cd);
      } else if (d.d === 'spike') {
        for (const f of foes) if (f.k !== 'crow' && f.k !== 'fox' && !(f.spk > 0) && Math.hypot(f.x - cx, f.y - cy + 0.1) < 0.75) {
          f.spk = 2.5; strike(f, { x: cx - (f.dir || 1) * 0.5, y: cy }, 1); f.stun = 1.1; game.fx('leaf', cx, cy - 0.3, 6, '#5a8a3a');
          const o = W.objAt(S.island, d.x, d.y, S.t); if (!o || o.k !== 'f') continue;
          const u = (o.u || 0) + 1;
          if (u >= 3) { game.removeObj(S.island, d.x, d.y); say('荆棘陷阱用坏了，再做一个吧'); scanT = 0; }
          else game.setObj(S.island, d.x, d.y, Object.assign({}, o, { u }));
        }
      }
    }
    for (const f of foes) if (f.spk > 0) f.spk -= dt;
  }
  function freeCrops(young) { return crops.filter((c) => { const o = W.objAt(S.island, c.x, c.y, S.t); return o && o.k === 'crop' && !(young && M.guarded(c.x, c.y)); }); }
  function startPest(kind) {
    scan();
    const t = S.t, me = S.me, list = freeCrops(kind === 'crow');
    if (kind === 'crow' && !list.length && crops.length) { say('🐦 一群乌鸦在菜地上空转了几圈，被稻草人吓得不敢落下来'); A.play('caw'); return true; }
    if (!list.length) return false;
    const n = Math.min(kind === 'crow' ? 4 : 3, 1 + Math.floor(list.length / 3) + (kind === 'crow' ? 1 : 0));
    pest = { kind, list: [], eaten: 0, repelled: 0, n, t: 0 }; A.play('attn');
    for (let i = 0; i < n; i++) {
      const tg = list[(i * 3 + Math.floor(rnd() * list.length)) % list.length];
      if (kind === 'crow') {
        const a = rnd() * 6.28, b = { k: 'crow', x: tg.x + 0.5 + Math.cos(a) * 15, y: tg.y + 0.5 + Math.sin(a) * 11, z: 5 + rnd() * 2, st: 'fly', tg, t: -i * 0.7, dir: 1, ph: i, em: null, emT: 0, hop: 0, flash: 0 };
        pest.list.push(b); S.mobs.push(b);
      } else {
        const sp = spotAround(tg.x, tg.y, 11, 16, me); if (!sp) continue;
        const path = W.pathMob(S.island, sp[0], sp[1], tg.x, tg.y, t, true); if (!path || path.length > 70) continue;
        const b = { k: 'boar', x: sp[0] + 0.5, y: sp[1] + 0.6, st: 'come', hp: 3, path, pi: 0, tg, ate: 0, t: -i * 0.8, dir: 1, ph: i, em: null, emT: 0, hop: 0, flash: 0, stun: 0, kx: 0, ky: 0 };
        pest.list.push(b); S.mobs.push(b);
      }
    }
    if (!pest.list.length) { pest = null; return false; }
    pest.n = pest.list.length;
    if (kind === 'crow') { A.play('caw'); say('🐦 乌鸦来啄菜苗了！走过去或者挥工具把它们赶走（稻草人能让它们不敢落地）'); }
    else { A.play('oink'); say('🐗 野猪来拱菜地了！挥工具赶走它们（火把让它们慢下来，弹弓塔和荆棘陷阱会帮你打）'); }
    U().hud();
    return true;
  }
  function eatCrop(b) {
    const tg = b.tg, o = tg && W.objAt(S.island, tg.x, tg.y, S.t);
    if (o && o.k === 'crop') { game.removeObj(S.island, tg.x, tg.y); game.fx('dust', tg.x + 0.5, tg.y + 0.6, 8, '#8a5a38'); pest.eaten++; scanT = 0; return true; }
    return false;
  }
  function nextCrop(b, young) {
    scan(); const list = freeCrops(young); if (!list.length) return null;
    let best = null, bd = 99; for (const c of list) { const d = Math.hypot(c.x + 0.5 - b.x, c.y + 0.5 - b.y) + pest.list.filter((o) => o !== b && o.tg === c).length * 3; if (d < bd) { bd = d; best = c; } }
    return best;
  }
  function updBoar(b, dt) {
    b.ph += dt * (b.st === 'eat' ? 4 : 10);
    if (b.kx || b.ky) { b.x += b.kx * dt; b.y += b.ky * dt; b.kx *= Math.pow(0.0005, dt); b.ky *= Math.pow(0.0005, dt); if (Math.abs(b.kx) + Math.abs(b.ky) < 0.3) b.kx = b.ky = 0; }
    if (b.stun > 0) { b.stun -= dt; return; }
    b.t += dt; if (b.t < 0) return;
    switch (b.st) {
      case 'come':
        if (blockedAhead(b)) { // 路上新摆了栅栏之类的：绕路，绕不过去就放弃
          const np = W.pathMob(S.island, Math.floor(b.x), Math.floor(b.y), b.tg.x, b.tg.y, S.t, true);
          if (np) { b.path = np; b.pi = 0; } else { b.st = 'flee'; b.path = null; b.t = 0; break; }
        }
        if (b.kx === 0 && b.repath) { b.repath = 0; b.path = W.pathMob(S.island, Math.floor(b.x), Math.floor(b.y), b.tg.x, b.tg.y, S.t, true) || []; b.pi = 0; }
        if (follow(b, 2.7 * slow(b), dt)) { b.st = 'eat'; b.t = 0; }
        break;
      case 'eat':
        if (Math.floor(b.t * 3) !== Math.floor((b.t - dt) * 3)) { game.fx('dust', b.tg.x + 0.5, b.tg.y + 0.6, 2, '#8a5a38'); S.shakes.set(b.tg.i, 0.2); }
        if (b.t > 2.6) {
          if (eatCrop(b)) { b.ate++; if (pest.eaten === 1) say('🐗 野猪拱掉了一棵菜！'); }
          const nx = b.ate < 2 ? nextCrop(b, false) : null;
          if (nx) { b.tg = nx; b.st = 'come'; b.path = W.pathMob(S.island, Math.floor(b.x), Math.floor(b.y), nx.x, nx.y, S.t, true) || []; b.pi = 0; }
          else { b.st = 'flee'; b.path = null; b.t = 0; }
        }
        break;
      case 'flee':
        if (!b.path) { const sp = spotAround(Math.floor(b.x), Math.floor(b.y), 13, 18, S.me) || [W.CAVE[0], W.CAVE[1] + 1]; b.path = W.pathMob(S.island, Math.floor(b.x), Math.floor(b.y), sp[0], sp[1], S.t, true) || []; b.pi = 0; b.t = 0; }
        if (follow(b, 5.6, dt) || b.t > 14 || (b.t > 2.5 && dist(b, S.me) > 13)) b.st = 'gone';
        break;
    }
    if (b.stun <= 0 && b.st === 'come' && b.kx !== 0) b.repath = 1;
  }
  function updCrow(c, dt) {
    c.ph += dt * (c.st === 'peck' ? 5 : 9); c.t += dt; if (c.t < 0) return;
    const me = S.me, tx = c.tg.x + 0.5, ty = c.tg.y + 0.75;
    switch (c.st) {
      case 'fly': {
        const d = Math.hypot(tx - c.x, ty - c.y);
        toward(c, tx, ty, 5.2, dt); c.z = Math.max(0, Math.min(c.z, d * 0.55));
        if (d < 5 && M.guarded(c.tg.x, c.tg.y)) { c.st = 'flee'; c.t = 0; break; }
        if (d < 0.15) { c.st = 'peck'; c.t = 0; c.z = 0; if (!pest.said) { pest.said = 1; A.play('caw'); } }
        break;
      }
      case 'peck':
        if (!S.room.interior && dist(c, me) < 2.1) { pestHit(c, me); break; }
        if (c.t > 3.4) {
          if (eatCrop(c) && pest.eaten === 1) say('🐦 乌鸦啄掉了一棵菜苗！');
          const nx = nextCrop(c, true);
          if (nx && pest.eaten < pest.n + 1) { c.tg = nx; c.st = 'fly'; c.z = 0.01; c.t = 0; } else { c.st = 'flee'; c.t = 0; }
        }
        break;
      case 'flee':
        c.z = Math.min(7, c.z + dt * 4); c.x += (c.x < tx ? -1 : 1) * 5.5 * dt; c.y -= 2.2 * dt; c.dir = c.x < tx ? -1 : 1;
        if (c.t > 3.2) c.st = 'gone';
        break;
    }
  }
  function endPest() {
    const p = pest; pest = null;
    const r = rs(); r.pestNext = S.t.gm + 420 + Math.floor(rnd() * 600); game.touch();
    if (p.eaten === 0) { const rew = 60 + 40 * p.n; game.coins(rew); A.play('fanfare'); say((p.kind === 'crow' ? '🐦 乌鸦' : '🐗 野猪') + '被赶跑了，菜地一棵都没少！　+' + rew + ' ' + D.COIN); }
    else say((p.kind === 'crow' ? '🐦 乌鸦啄掉了 ' : '🐗 野猪拱掉了 ') + p.eaten + ' 棵菜。在菜地边摆上稻草人、火把或弹弓塔，下次就不怕了');
    U().hud();
  }
  function updPest(dt) {
    pest.t += dt;
    for (const b of pest.list.slice()) { if (b.k === 'boar') updBoar(b, dt); else updCrow(b, dt); if (b.st === 'gone') { removeMob(b); pest.list.splice(pest.list.indexOf(b), 1); } }
    if (!pest.list.length) endPest();
  }
  // 每秒检查一次：该不该来一拨偷菜的
  function pestCheck() {
    const r = rs(), t = S.t;
    if (pest || raid || S.room.interior || U().blocking() || !W.has('pier')) return; // 码头建好以前，岛上还没有乌鸦野猪来捣乱
    if (r.pestNext == null) { r.pestNext = t.gm + 300 + Math.floor(rnd() * 300); return; }
    if (t.gm < r.pestNext) return;
    if (crops.length < 3) { r.pestNext = t.gm + 120; return; }
    const day = t.hour >= 6 && t.hour < 18;
    if (!startPest(day && rnd() < 0.75 ? 'crow' : 'boar')) r.pestNext = t.gm + 90; else if (!pest) r.pestNext = t.gm + 420 + Math.floor(rnd() * 420);
  }

  /* ---------- 牧场动物 / 狗的日常 ---------- */
  function updAnimal(m, dt) {
    if (m.carrier) { const c = m.carrier; m.x = c.x + c.dir * 0.75; m.y = c.y - 0.05; m.dir = c.dir; m.ph += dt * 14; return; }
    const sp = m.sp, night = S.dark > 0.85 && !raid;
    m.t -= dt;
    const danger = raid && raid.wolves.some((w) => w.st !== 'flee' && w.st !== 'howl' && dist(w, m) < 9);
    if (m.st === 'home') { m.ph += dt * 12; if (toward(m, m.tx, m.ty, sp * 3.2, dt)) { m.st = 'idle'; m.t = 2; } return; }
    if (danger) {
      if (m.st !== 'panic') { m.st = 'panic'; m.t = 0; emote(m, '!', 1); voice(m.k); }
      if (m.t <= 0) { const p = penSpot(); m.tx = p.x; m.ty = p.y; m.t = 0.6 + rnd() * 0.9; }
      m.ph += dt * 14; toward(m, m.tx, m.ty, sp * 2.8, dt); return;
    }
    if (m.st === 'panic') { m.st = 'idle'; m.t = 1 + rnd() * 2; }
    if (night) {
      if (m.st !== 'sleep' && m.st !== 'tobed') { m.st = 'tobed'; m.tx = RC.x1 - 6 + rnd() * 6.5; m.ty = RC.y0 + 1.7 + rnd() * 2.2; }
      if (m.st === 'tobed') { m.ph += dt * 6; if (toward(m, m.tx, m.ty, sp, dt)) { m.st = 'sleep'; m.t = rnd() * 4; } }
      else if (m.t <= 0) { emote(m, 'z', 1.6); m.t = 4 + rnd() * 5; }
      return;
    }
    if (m.st === 'sleep' || m.st === 'tobed') { m.st = 'idle'; m.t = rnd() * 3; }
    if (m.st === 'walk') { m.ph += dt * 6; if (toward(m, m.tx, m.ty, sp, dt) || m.t < -8) { m.st = 'idle'; m.t = 1.5 + rnd() * 4.5; m.peck = rnd() < 0.6; } }
    else if (m.t <= 0) { const p = penSpot(); m.tx = p.x; m.ty = p.y; m.st = 'walk'; m.t = 0; }
    else m.ph += dt * 1.6;
  }
  function updDog(d, dt) {
    const me = S.me; d.t -= dt; d.bite -= dt;
    let prey = null, bd = 16;
    if (raid) for (const w of raid.wolves) if (w.st !== 'flee' && w.st !== 'howl' && w.st !== 'gone') { const dd = dist(w, d); if (dd < bd && Math.hypot(w.x - RC.gate[0], w.y - RC.gate[1]) < 14) { bd = dd; prey = w; } }
    if (prey) {
      d.st = 'chase'; d.ph += dt * 14;
      if (toward(d, prey.x - prey.dir * 0.5, prey.y + 0.1, 4.8, dt) || bd < 0.9) {
        if (d.bite <= 0) { d.bite = 1.5; A.play('bark'); emote(d, '!', 0.6); wolfHit(prey, d); }
      }
      return;
    }
    const night = S.dark > 0.85;
    if (d.st === 'chase') { d.st = 'walk'; d.tx = RC.kennel[0] - 0.6; d.ty = RC.kennel[1] + 0.9; }
    if (!S.room.interior && W.inPen(Math.floor(me.x), Math.floor(me.y)) && !night) {
      const dd = dist(d, me);
      if (dd > 2) { d.st = 'walk'; d.tx = me.x; d.ty = me.y + 0.2; d.ph += dt * 12; toward(d, d.tx, d.ty, 3.4, dt); return; }
      d.st = 'idle'; d.dir = me.x > d.x ? 1 : -1; d.ph += dt * 2; return;
    }
    if (d.st === 'walk') { d.ph += dt * 9; if (toward(d, d.tx, d.ty, 2.2, dt)) { d.st = night ? 'sleep' : 'idle'; d.t = 2 + rnd() * 5; } return; }
    if (night) { if (d.st !== 'sleep') { d.st = 'walk'; d.tx = RC.kennel[0] - 0.6; d.ty = RC.kennel[1] + 0.9; } else if (d.t <= 0) { emote(d, 'z', 1.6); d.t = 5 + rnd() * 4; } return; }
    if (d.st === 'sleep') d.st = 'idle';
    d.ph += dt * 2;
    if (d.t <= 0) { const p = penSpot(); d.tx = p.x; d.ty = p.y; d.st = 'walk'; }
  }

  /* ---------- 每帧 ---------- */
  M.update = function (dt) {
    const t = S.t, r = rs();
    if (gongCd > 0) gongCd -= dt;
    if (S.rings) for (let i = S.rings.length - 1; i >= 0; i--) if ((S.rings[i].t += dt) > 0.7) S.rings.splice(i, 1);
    for (const m of S.mobs) { if (m.emT > 0 && (m.emT -= dt) <= 0) m.em = null; if (m.hop > 0) m.hop -= dt; if (m.flash > 0) m.flash -= dt; }
    for (const m of S.mobs.slice()) { if (m.an) updAnimal(m, dt); else if (m.k === 'dog') updDog(m, dt); }
    if (fox) updFox(dt);
    updDefs(dt);
    if (pest) updPest(dt);
    if (raid) {
      raid.t += dt;
      for (const w of raid.wolves.slice()) { updWolf(w, dt); if (w.st === 'gone') { removeMob(w); raid.wolves.splice(raid.wolves.indexOf(w), 1); U().hud(); } }
      if (!raid.wolves.length) { if (raid.wave < raid.waves && raid.stolen < raid.quota && alive().length && !(t.hour >= 5 && t.hour < 21)) nextWave(); else endRaid(false); }
      else if (t.hour >= 5 && t.hour < 21) endRaid(raid.wolves.some((w) => w.st !== 'flee')); // 天亮了（多半是玩家去睡觉了）
    }
    // 攒着没说的话，等对话框关了再说
    if (notes.length && S.started && !U().blocking() && (M.noteT = (M.noteT || 0) - dt) <= 0) { U().toast(notes.shift()); M.noteT = 2.2; }
    // 低频检查：新的一天、今晚的狼、今天的狐狸、走进了新的区域
    if ((tick -= dt) > 0) return;
    tick = 1;
    if (r.day < t.day || r.raidDone < lastNight(t)) catchUp();
    const cur = t.hour >= 21 ? t.day : t.hour < 3 ? t.day - 1 : null;
    if (cur != null && !raid && r.raidDone < cur && raidTonight(cur)) startRaid(cur);
    if (!fox && !raid && W.has('ranch') && r.foxDay < t.day && t.day > W.firstDay && t.hour >= 6.5 + W.hash(t.day, 91, 3) * 11 && t.hour < 19.5) { if (W.hash(t.day, 92, 3) < 0.6) startFox(); else { r.foxDay = t.day; } }
    pestCheck();
    if (!S.room.interior) {
      const reg = W.region(Math.floor(S.me.x), Math.floor(S.me.y));
      if (reg !== region) { region = reg; U().area && U().area(W.regionName(reg)); }
    }
  };
  // 调试 / 测试用
  M.debug = { startPest: (k) => startPest(k || 'boar'), endPest: () => pest && endPest(), scan, startRaid: () => startRaid(S.t.hour < 3 ? S.t.day - 1 : S.t.day), startFox, endRaid: () => raid && endRaid(false) };
})();
