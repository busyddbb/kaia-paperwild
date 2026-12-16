/* 莓果岛 — 角色个性
   - 围城时岛民按各自的性格行动：老熊抄棍子上、团子躲起来给你加油、阿墨懒洋洋地点评、
     栗子满地捡晶体塞给你、波波吐泡泡黏住外星人、小雪把怪冻住
   - 奥比跟着你：基地掉血就跑去修，打得好会给你喝彩
   - 平时每个人都有自己的招牌小动作（团子蹦、阿墨打哈欠、栗子抛橡果、波波吐舌头抓虫、老熊哼歌、小雪转圈）
   - 守住基地以后主角跳起来转一圈 */
(function () {
  const BI = window.BI, S = BI.S, W = BI.W, A = BI.A, game = BI.game, G = BI.G, Z = BI.Z;
  if (!Z) return;
  const C = (BI.C = {}), T = 16, PI = Math.PI;
  const R = () => BI.R, P = () => BI.P;
  const vr = Math.random, pick = (a) => a[Math.floor(vr() * a.length)];
  const plain = (s) => BI.plain(s);
  const FONT = 'BerryPixel,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';

  /* ================= 台词 ================= */
  const LINES = {
    laoxiong: { start: ['吼！谁敢动我的岛！', '老熊来也！'], act: ['吃我一棍！', '再来啊！', '嘿——哈！', '这棍子可是老橡木做的！'], win: ['哈哈，痛快！'], lose: ['可恶……下次揍回来！'] },
    tuanzi: { start: ['呀——外星人！我、我先躲起来……'], act: ['加、加油！', '好可怕……你好厉害！', '别过来别过来……', '我在这儿给你加油！'], scare: ['呀！它过来了！'], win: ['赢了吗？真的赢了！'], lose: ['呜……我们的东西……'] },
    amo: { start: ['喵……吵死了。'], act: ['左边那只，打它。', '哈欠……你们继续。', '那个铁皮的，冲过来前会先亮红线。', '我在看着呢，别偷懒喵。', '晶体掉地上了，捡啊。', '打残了用引力手套收编，懂？'], swat: ['……走开。'], win: ['……还行吧，喵。'], lose: ['早说了要多盖几座塔。'] },
    lizi: { start: ['我去捡晶体！'], act: ['给你，刚捡的！', '又找到一块！', '接着！'], win: ['今天的晶体真多！'], lose: ['晶体……还剩一块，给你。'] },
    bobo: { start: ['呱，泡泡准备好了。'], act: ['呱！泡泡！', '黏住你！', '呱呱呱！'], win: ['呱呱，下次还来。'], lose: ['呱……'] },
    xiaoxue: { start: ['……冷静。一个一个来。'], act: ['冻住。', '别动。', '冷静一点。'], win: ['嗯，守住了。'], lose: ['……下次会更好。'] },
    obi: { start: ['咕噜！我来修基地！'], fix: ['修好一点了！', '咕噜咕噜，拧紧！'], cheer: ['咕噜！好厉害！', '咕噜噜！再来！', '你是地球最强的！'], boss: ['咕……是大眼王！小心它的光球！'], win: ['咕噜噜！守住了！'], lose: ['咕……基地……'] },
    me: { win: ['耶！', '守住啦！', '还有谁！'] },
  };
  if (BI.I18N && BI.I18N.en) {
    Object.assign(BI.I18N.en.exact, {
      '吼！谁敢动我的岛！': 'Rawr! Who dares touch my island!', '老熊来也！': 'Old Bear is here!', '吃我一棍！': 'Eat stick!', '再来啊！': 'Come on then!', '嘿——哈！': 'Hii—YAH!',
      '这棍子可是老橡木做的！': 'This stick is solid old oak!', '哈哈，痛快！': 'Haha, that felt great!', '可恶……下次揍回来！': "Rats... I'll get them next time!",
      '呀——外星人！我、我先躲起来……': "Eek, aliens! I-I'm hiding...", '加、加油！': 'Y-you can do it!', '好可怕……你好厉害！': "So scary... you're amazing!",
      '别过来别过来……': "Don't come here, don't come here...", '我在这儿给你加油！': "I'm cheering for you from here!", '呀！它过来了！': "Eek! It's coming!",
      '赢了吗？真的赢了！': 'Did we win? We really won!', '呜……我们的东西……': 'Waah... our stuff...',
      '喵……吵死了。': 'Meow... so noisy.', '左边那只，打它。': 'The one on the left. Hit it.', '哈欠……你们继续。': '*yawn*... carry on.',
      '那个铁皮的，冲过来前会先亮红线。': 'The tin one flashes a red line before it charges.', '我在看着呢，别偷懒喵。': "I'm watching. No slacking, meow.",
      '晶体掉地上了，捡啊。': 'Crystals on the ground. Pick them up.', '打残了用引力手套收编，懂？': 'Beat one down, then tame it with the gravity glove. Got it?',
      '……走开。': '...Go away.', '……还行吧，喵。': '...Not bad, meow.', '早说了要多盖几座塔。': 'Told you to build more towers.',
      '我去捡晶体！': "I'll grab crystals!", '给你，刚捡的！': 'Here, fresh pick!', '又找到一块！': 'Found another one!', '接着！': 'Catch!',
      '今天的晶体真多！': 'So many crystals today!', '晶体……还剩一块，给你。': "One crystal left... it's yours.",
      '呱，泡泡准备好了。': 'Ribbit, bubbles ready.', '呱！泡泡！': 'Ribbit! Bubbles!', '黏住你！': 'Stick!', '呱呱呱！': 'Ribbit ribbit!', '呱呱，下次还来。': 'Ribbit, come again.', '呱……': 'Ribbit...',
      '……冷静。一个一个来。': '...Stay calm. One at a time.', '冻住。': 'Freeze.', '别动。': "Don't move.", '冷静一点。': 'Chill out.', '嗯，守住了。': 'Mm. We held.', '……下次会更好。': '...Next time will be better.',
      '咕噜！我来修基地！': "Gurgle! I'll fix the base!", '修好一点了！': 'Patched up a bit!', '咕噜咕噜，拧紧！': 'Gurgle gurgle, tighten!', '咕噜！好厉害！': 'Gurgle! Amazing!',
      '咕噜噜！再来！': 'Gurrr! More!', '你是地球最强的！': "You're the strongest on Earth!", '咕……是大眼王！小心它的光球！': 'Gurk... the Eye King! Watch its orbs!',
      '咕噜噜！守住了！': 'Gurrr! We held!', '咕……基地……': 'Gurk... the base...', '耶！': 'Yeah!', '守住啦！': 'We held!', '还有谁！': 'Who else wants some!',
      '黏糊糊的！': 'Sticky!',
    });
    if (BI.setLangDict) BI.setLangDict();
  }

  /* ================= 对话气泡 ================= */
  const bubbles = [];
  function say(who, text, life) {
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].who === who) bubbles.splice(i, 1);
    bubbles.push({ who, text, t: 0, life: life || 2.8 });
    if (bubbles.length > 5) bubbles.shift();
    const pitch = who === 'obi' ? 1.6 : who === 'me' ? 1.1 : who.def ? who.def.pitch || 1 : 1;
    A.play('talk', { raw: pitch });
  }
  C.say = say;
  function posOf(who) {
    if (who === 'me') return { x: S.me.x, y: S.me.y, h: 50 };
    if (who === 'obi') { const o = obiAt(); return o ? { x: o.x, y: o.y, h: 36 } : null; }
    return who.st ? { x: who.st.x, y: who.st.y, h: 49 } : null;
  }
  const npc = (id) => S.npcs.find((n) => n.def.id === id && n.st);

  /* ================= 围城时的岛民 ================= */
  const isle = () => S.room && S.room === S.island;
  let was = false, crew = [], spits = [], streak = [], cheerT = 0, bossSaid = false;
  const free = (x, y) => { const room = S.island, gx = Math.floor(x), gy = Math.floor(y); return gx > 0 && gy > 0 && gx < room.W - 1 && gy < room.H - 1 && !W.isWater(W.gAt(room, gx, gy)) && !W.solidAt(room, gx, gy, S.t); };
  function spotNear(x, y) { for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) { const an = (k / 12) * PI * 2, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.8; if (free(px, py)) return { x: Math.floor(px) + 0.5, y: Math.floor(py) + 0.6 }; } return { x, y }; }
  function walk(c, tx, ty, sp, dt) {
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
    if (d < 0.15) { c.mv = false; return true; }
    const st = Math.min(d, sp * dt), nx = c.x + (dx / d) * st, ny = c.y + (dy / d) * st;
    if (free(nx, ny)) { c.x = nx; c.y = ny; } else if (free(nx, c.y)) c.x = nx; else if (free(c.x, ny)) c.y = ny;
    else if (d > 6) { c.x = nx; c.y = ny; } // 卡住太远就硬穿过去（反正是剧情角色）
    c.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; c.mv = true;
    return false;
  }
  const face = (c, x, y) => { const dx = x - c.x, dy = y - c.y; c.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : dy < 0 ? 3 : 0; };
  function nearestFoe(x, y, r, ok) { let best = null, bd = r; for (const a of Z.foes()) { if (a.rise > 0 || a.cap || a.dead) continue; if (ok && !ok(a)) continue; const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = a; } } return best; }
  function line(n, k) { const L = LINES[n === 'obi' ? 'obi' : n.def.id]; if (L && L[k]) say(n, pick(L[k])); }
  function begin() {
    const sg = Z.siege(), core = sg.core;
    crew = []; spits.length = 0; bossSaid = false; streak.length = 0;
    let k = 0;
    for (const n of S.npcs) {
      if (!n.st || n.hold || !LINES[n.def.id]) continue;
      const c = { n, id: n.def.id, x: n.st.x, y: n.st.y, dir: n.st.dir, mv: false, cd: 1.5 + vr() * 2, talk: 6 + vr() * 6, sw: 0 };
      if (c.id === 'laoxiong') c.home = spotNear(core.x - 1.6, core.y + 1.3);
      else if (c.id === 'bobo') c.home = spotNear(core.x + 1.8, core.y + 1.1);
      else if (c.id === 'xiaoxue') c.home = spotNear(core.x - 1.8, core.y - 0.6);
      else if (c.id === 'lizi') { c.home = spotNear(core.x + 0.6, core.y + 2.2); c.ph = 'seek'; c.cd = 6 + vr() * 4; }
      else if (c.id === 'tuanzi') { const p = sg.portal, d = Math.hypot(core.x - p.x, core.y - p.y) || 1; c.home = spotNear(core.x + ((core.x - p.x) / d) * 2.6, core.y + ((core.y - p.y) / d) * 2.2); }
      else c.home = { x: c.x, y: c.y };
      crew.push(c);
      setTimeout(() => { if (Z.siege()) line(n, 'start'); }, 900 + k++ * 1300);
    }
    obi = obiHome(); if (obi) { obi.on = 1; setTimeout(() => Z.siege() && say('obi', pick(LINES.obi.start)), 400); }
  }
  function release(won) {
    let k = 0;
    for (const c of crew) { const n = c.n; if (n.hold && n.hold.sg) n.hold = null; setTimeout(() => line(n, won ? 'win' : 'lose'), 300 + k++ * 700); if (won) { n.hopT = 0.34; n.cheerT = 2.4; } else n.sadT = 3.5; }
    crew = []; spits.length = 0;
    if (obi) obi.on = 0;
  }
  function crewTick(dt) {
    const sg = Z.siege(), me = S.me; if (!sg) return;
    const core = sg.core, fight = sg.st === 'wave';
    for (const c of crew) {
      const n = c.n; if (S.talkNpc === n) continue;
      c.cd -= dt; c.talk -= dt; if (c.sw > 0) c.sw -= dt; if (c.cast > 0) c.cast -= dt;
      switch (c.id) {
        case 'laoxiong': { // 老熊：抄起棍子冲上去
          const a = fight && nearestFoe(c.x, c.y, 6.5, (a) => Math.hypot(a.x - core.x, a.y - core.y) < 11);
          if (a) { if (Math.hypot(a.x - c.x, a.y - c.y) > 0.9) walk(c, a.x, a.y, 2.6, dt); else { c.mv = false; face(c, a.x, a.y); if (c.cd <= 0) { c.cd = 1.1; c.sw = 0.28; c.swd = a.x < c.x ? -1 : 1; Z.hurt(a, 2.5, { x: c.x, y: c.y }, 3, 'npc'); A.play('thud'); game.fx('dust', a.x, a.y, 3); if (Math.hypot(me.x - c.x, me.y - c.y) < 7) R().shake(1.2); if (c.talk <= 0) { c.talk = 7 + vr() * 5; line(n, 'act'); } } } }
          else walk(c, c.home.x, c.home.y, 2, dt);
          break;
        }
        case 'tuanzi': { // 团子：躲到基地后面，抖着给你加油
          const a = nearestFoe(c.x, c.y, 2.4);
          if (a && c.cd <= 0) { c.cd = 4; line(n, 'scare'); c.home = spotNear(core.x + (core.x - a.x) * 1.2, core.y + (core.y - a.y) * 1.2); n.hopT = 0.34; }
          if (walk(c, c.home.x, c.home.y, 3.2, dt)) { face(c, me.x, me.y); c.jit = (vr() - 0.5) * 0.07; if (c.talk <= 0) { c.talk = 8 + vr() * 5; line(n, 'act'); n.hopT = 0.34; } } else c.jit = 0;
          break;
        }
        case 'amo': { // 阿墨：原地坐着点评；怪贴脸了才懒懒地拍一爪
          c.mv = false; const a = nearestFoe(c.x, c.y, 6); if (a) face(c, a.x, a.y);
          if (a && Math.hypot(a.x - c.x, a.y - c.y) < 1.2 && c.cd <= 0) { c.cd = 4; Z.hurt(a, 1.5, { x: c.x, y: c.y }, 5, 'npc'); A.play('chop'); line(n, 'swat'); c.sw = 0.2; c.swd = a.x < c.x ? -1 : 1; }
          else if (c.talk <= 0) { c.talk = 9 + vr() * 6; line(n, 'act'); }
          break;
        }
        case 'lizi': { // 栗子：满场跑着捡晶体，隔一阵塞给你一块
          if (c.ph === 'seek') { if (walk(c, c.home.x, c.home.y, 3.4, dt) || c.cd <= 0) { if (c.cd <= 0) c.ph = 'give'; else c.home = spotNear(core.x + (vr() - 0.5) * 8, core.y + (vr() - 0.5) * 6); } }
          else { const d = Math.hypot(me.x - c.x, me.y - c.y); if (d > 14) { c.mv = false; break; } walk(c, me.x + 0.6, me.y + 0.3, 4.2, dt); if (d < 0.9) { game.give('xcrys', 1); line(n, 'act'); n.hopT = 0.34; game.fx('spark', me.x, me.y - 1, 6, '#c8a8ff'); c.ph = 'seek'; c.cd = 12 + vr() * 5; c.home = spotNear(core.x + (vr() - 0.5) * 8, core.y + (vr() - 0.5) * 6); } }
          break;
        }
        case 'bobo': { // 波波：守在基地边上吐泡泡，黏住的怪走不动
          const a = fight && nearestFoe(c.x, c.y, 4.6);
          if (!walk(c, c.home.x, c.home.y, 1.6, dt)) break;
          if (a) { face(c, a.x, a.y); if (c.cd <= 0) { c.cd = 2.3; const sx = c.x + (c.dir === 1 ? -0.3 : c.dir === 2 ? 0.3 : 0), sy = c.y - 0.7, d = Math.hypot(a.x - sx, a.y - 0.5 - sy) || 1; spits.push({ x: sx, y: sy, vx: ((a.x - sx) / d) * 5.5, vy: ((a.y - 0.5 - sy) / d) * 5.5, t: 0, tg: a }); c.tongue = 0.18; A.play('bubble'); if (c.talk <= 0) { c.talk = 8 + vr() * 6; line(n, 'act'); } } }
          break;
        }
        case 'xiaoxue': { // 小雪：冷静地挑最难缠的那只冻住
          if (!walk(c, c.home.x, c.home.y, 2.2, dt)) break;
          if (fight && c.cd <= 0) {
            let best = null; for (const a of Z.foes()) { if (a.rise > 0 || a.cap || a.frz > 0 || Z.KIND[a.k].boss) continue; if (Math.hypot(a.x - c.x, a.y - c.y) > 5.5) continue; if (!best || a.hp > best.hp) best = a; }
            if (best) { c.cd = 7; c.cast = 0.5; face(c, best.x, best.y); Z.freeze(best, 2.4); Z.fxs.push({ k: 'bolt', x: c.x, y: c.y - 0.9, x2: best.x, y2: best.y - 0.5, t: 0, life: 0.3, col: '190,235,255' }); game.fx('spark', c.x, c.y - 1, 6, '#d8f4ff'); if (c.talk <= 0) { c.talk = 6 + vr() * 5; line(n, 'act'); } }
            else c.cd = 0.5;
          }
          break;
        }
      }
      n.hold = { x: c.x + (c.jit || 0), y: c.y, dir: c.dir, mv: c.mv, sg: 1 };
    }
    // 波波的泡泡
    for (let i = spits.length - 1; i >= 0; i--) {
      const b = spits[i]; b.t += dt;
      if (b.tg && !b.tg.dead) { const d = Math.hypot(b.tg.x - b.x, b.tg.y - 0.5 - b.y) || 1; b.vx += ((b.tg.x - b.x) / d) * 12 * dt; b.vy += ((b.tg.y - 0.5 - b.y) / d) * 12 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      let hit = null; for (const a of Z.foes()) if (!a.rise && !a.cap && Math.hypot(a.x - b.x, a.y - 0.5 - b.y) < Z.KIND[a.k].r + 0.2) { hit = a; break; }
      if (hit || b.t > 1.6) { spits.splice(i, 1); game.fx('puff', b.x, b.y, 3, '#d8f4ff'); if (hit) { Z.hurt(hit, 0.8, null, 0, 'npc'); hit.slowT = Math.max(hit.slowT, 2.6); A.play('bubble'); } }
    }
  }

  /* ================= 奥比 ================= */
  let obi = null;
  function obiHome() { const u = S.save && S.save.ufo; if (!u || !u.met || u.x == null) return null; return { x: u.x + 1.5, y: u.y + 1, hx: u.x + 1.5, hy: u.y + 1, t: 0, cd: 0, hop: 0, on: 0, dir: 1 }; }
  function obiAt() { if (obi) return obi; const u = S.save && S.save.ufo; return u && u.met && u.x != null ? { x: u.x + 1.5, y: u.y + 1 } : null; }
  Z.obi = () => (obi ? { x: obi.x, y: obi.y, hop: obi.hop } : null);
  function obiTick(dt) {
    if (!obi) return;
    const me = S.me, sg = Z.siege(); obi.t += dt; obi.cd -= dt; obi.mvg = false; if (obi.fix > 0) obi.fix -= dt; if (obi.cheer > 0) obi.cheer -= dt;
    const mv = (tx, ty, sp) => { const dx = tx - obi.x, dy = ty - obi.y, d = Math.hypot(dx, dy); if (d < 0.12) return true; if (d > 12) { obi.x = tx; obi.y = ty; return true; } const k = Math.min(d, sp * dt) / d; obi.x += dx * k; obi.y += dy * k; obi.mvg = true; obi.dir = dx < -0.02 ? 1 : dx > 0.02 ? 2 : obi.dir; obi.hop = Math.round(Math.abs(Math.sin(obi.t * 12)) * 2); return false; };
    obi.hop = 0;
    if (!obi.on || !sg) { if (mv(obi.hx, obi.hy, 3)) obi = null; return; }
    const core = sg.core, hurt = core.hp < core.max * 0.85;
    if (hurt) {
      if (mv(core.x + 1, core.y + 0.5, 3.6) && obi.cd <= 0) { // 修基地
        obi.cd = 1.6; obi.fix = 0.5; core.hp = Math.min(core.max, core.hp + 1); A.play('fix', { em: 'subtle' }); game.fx('spark', core.x + 0.4, core.y - 0.5, 4, '#6af8e0'); obi.hop = 3;
        S.floats.push({ text: '+1', col: '#6af8e0', x: core.x + 0.3, y: core.y - 1.2, t: 0 });
        if (vr() < 0.12) say('obi', pick(LINES.obi.fix));
      }
    } else { const bx = me.x - (me.dir === 2 ? 1.3 : me.dir === 1 ? -1.3 : 0.9), by = me.y + (me.dir === 3 ? 1 : 0.4); if (Math.hypot(bx - obi.x, by - obi.y) > 0.7) mv(bx, by, 4.2); }
    if (!bossSaid && Z.foes().some((a) => Z.KIND[a.k].boss)) { bossSaid = true; say('obi', LINES.obi.boss[0], 3.2); }
  }
  C.onKill = function (a, src) {
    if (src === 'npc' || src === 'tower') return;
    const n = performance.now(); streak.push(n); while (streak.length && n - streak[0] > 2500) streak.shift();
    if (streak.length >= 4 && n > cheerT && obi && obi.on) { cheerT = n + 9000; streak.length = 0; say('obi', pick(LINES.obi.cheer)); obi.hop = 4; obi.cheer = 1.4; }
  };

  /* ================= 胜利 / 失败 ================= */
  let vT = 0;
  C.victory = function () {
    vT = 1.5; release(true);
    setTimeout(() => say('me', pick(LINES.me.win), 2), 200);
    if (obi || obiAt()) setTimeout(() => say('obi', LINES.obi.win[0]), 900);
    const cols = ['#ffe070', '#ff8aa8', '#6af8e0', '#9af07a', '#c8a8ff'];
    for (let k = 0; k < 5; k++) setTimeout(() => game.fx('spark', S.me.x + (vr() - 0.5) * 1.6, S.me.y - 1.2 - vr(), 10, cols[k]), k * 140);
    R().punch(0.05); Z.buzz([40, 60, 40]);
  };
  C.defeat = function () { release(false); if (obiAt()) setTimeout(() => say('obi', LINES.obi.lose[0]), 600); };
  Z.pose = () => { if (vT <= 0) return null; const k = 1 - vT / 1.5, q = (k * 2) % 1; return { y: Math.round(Math.sin(q * PI) * 8), dir: k < 0.5 ? [0, 2, 3, 1][Math.floor(k * 16) % 4] : 0 }; };

  /* ================= 平时的招牌小动作 ================= */
  // 每个人隔一阵做一次：团子蹦两下、阿墨打哈欠、栗子抛橡果、波波吐舌头抓虫、老熊哼歌、小雪原地转一圈
  /* 居民这一帧的姿势（render.js 来问）：打架、躲、坐、吐泡泡、施法、欢呼、沮丧、招牌小动作 */
  C.npcPose = function (n, clock) {
    const id = n.def.id, ph = n.i * 0.37, run = () => ({ p: 'run', i: Math.floor((clock + ph) * 22.5) % 12 });
    if (n.cheerT > 0) return { p: 'cheer', i: Math.floor((clock + ph) * 6) % 2 };
    if (n.sadT > 0) return { p: 'sad', i: Math.floor(clock * 2) % 2 };
    const c = n.hold && n.hold.sg ? crew.find((q) => q.n === n) : null;
    if (c) switch (id) {
      case 'laoxiong': if (c.sw > 0) return { p: 'swing', i: Math.min(2, Math.floor((1 - c.sw / 0.28) * 3)), d: c.swd < 0 ? 1 : 2 }; return c.mv ? run() : { p: 'angry', i: Math.floor(clock * 2.5) % 2 };
      case 'tuanzi': return c.mv ? run() : { p: 'scared', i: Math.floor(clock * 12) % 2 };
      case 'amo': return c.sw > 0 ? { p: 'swing', i: 1, d: c.swd < 0 ? 1 : 2 } : { p: 'sit', i: 0, f: Math.floor(clock * 0.7 + ph) % 4 === 0 ? 'b' : null };
      case 'lizi': return c.mv ? run() : null;
      case 'bobo': return c.tongue > 0 ? { p: 'shout', i: 1 } : c.mv ? run() : null;
      case 'xiaoxue': return c.cast > 0 ? { p: 'shoot', i: c.cast > 0.38 ? 1 : 0 } : c.mv ? run() : null;
    }
    if (n.sgT > 0 && n.st && !n.st.moving) switch (id) {
      case 'tuanzi': return { p: 'hop', i: n.hopT > 0 ? 1 : 0 };
      case 'amo': return { p: 'sleep', i: Math.floor(clock * 1.5) % 2 };
      case 'lizi': return { p: 'hold', i: Math.floor(clock * 5) % 2, d: 0 };
      case 'bobo': return { p: 'shout', i: 0 };
      case 'laoxiong': return { p: 'idle', i: Math.floor(clock * 4) % 4, f: 'h' };
      case 'xiaoxue': return { p: 'cheer', i: 0, f: 'h' };
    }
    return null;
  };
  const SIG = { tuanzi: 1, amo: 2.2, lizi: 1.6, bobo: 0.9, laoxiong: 2.4, xiaoxue: 1 };
  function sigTick(dt) {
    for (const n of S.npcs) {
      const st = n.st; if (!st || !SIG[n.def.id]) continue;
      if (n.sgT > 0) { n.sgT -= dt; if (n.def.id === 'tuanzi' && n.sgT < 0.5 && n.sgT + dt >= 0.5) n.hopT = 0.34; continue; }
      if (st.moving || (n.hold && !n.hold.sg) || (n.hold && n.hold.sg && Z.siege())) { n.sgN = Math.max(n.sgN || 0, 3); continue; }
      if ((n.sgN = (n.sgN == null ? 4 + vr() * 8 : n.sgN) - dt) > 0) continue;
      n.sgN = 7 + vr() * 9; n.sgT = SIG[n.def.id]; n.sg0 = SIG[n.def.id];
      if (n.def.id === 'tuanzi') n.hopT = 0.34;
      if (n.def.id === 'bobo' && Math.hypot(st.x - S.me.x, st.y - S.me.y) < 8) A.play('bubble', { em: 'subtle' });
    }
  }

  /* ================= 每帧 ================= */
  const upd0 = BI.M.update;
  BI.M.update = function (dt) {
    upd0.apply(this, arguments);
    if (!S.started || !S.save) return;
    const on = !!Z.siege() && isle();
    if (on && !was) begin();
    if (!on && was && crew.length) release(false);
    was = on;
    if (on) crewTick(dt);
    if (isle()) obiTick(dt);
    for (let i = bubbles.length - 1; i >= 0; i--) if ((bubbles[i].t += dt) > bubbles[i].life) bubbles.splice(i, 1);
  };
  const frame0 = P().frame;
  P().frame = function (dt) {
    frame0.apply(this, arguments);
    if (!S.started || !S.save) return;
    if (vT > 0) vT -= dt;
    for (const n of S.npcs) { if (n.cheerT > 0) n.cheerT -= dt; if (n.sadT > 0) n.sadT -= dt; }
    if (!isle()) return;
    sigTick(dt);
    for (const n of S.npcs) if (n.st && n.sgT > 0 && n.def.id === 'xiaoxue') n.st.dir = [0, 2, 3, 1][Math.floor((1 - n.sgT / n.sg0) * 8) % 4];
  };
  const start0 = game.start;
  game.start = function () { crew = []; spits.length = 0; bubbles.length = 0; obi = null; was = false; vT = 0; return start0.apply(this, arguments); };

  /* ================= 画 ================= */
  const draw0 = P().draw;
  P().draw = function (push, list, halos, lights, clock) {
    draw0.apply(this, arguments);
    if (!S.save || !isle()) return;
    // 围城时：老熊的木棍、阿墨的爪子、波波的舌头
    for (const c of crew) {
      const st = c.n.st; if (!st) continue; const X0 = st.x * T, Y0 = st.y * T;
      if (c.id === 'laoxiong') {
        const sw = c.sw > 0 ? 1 - c.sw / 0.28 : 0, side = c.swd || (st.dir === 1 ? -1 : 1), an = c.sw > 0 ? -PI / 2 - 0.6 * side + side * sw * 2.6 : -PI / 2 + side * 0.5 + Math.sin(clock * 3) * 0.08;
        list.push({ z: Y0 + 0.5, fn: (g, cx, cy) => { const hx = Math.round(X0 + side * 7 - cx), hy = Math.round(Y0 - 17 - cy); for (let k = 0; k <= 11; k++) { const x = Math.round(hx + Math.cos(an) * k), y = Math.round(hy + Math.sin(an) * k); g.fillStyle = OUT; g.fillRect(x - 1, y - 1, 3, 3); } for (let k = 0; k <= 11; k++) { g.fillStyle = k > 8 ? '#a8743a' : '#7a4a22'; g.fillRect(Math.round(hx + Math.cos(an) * k), Math.round(hy + Math.sin(an) * k), 1, 1); } } });
        if (c.sw > 0.05) list.push({ z: 1e6, fn: (g, cx, cy) => { const x = Math.round(X0 + side * 7 - cx), y = Math.round(Y0 - 17 - cy); g.strokeStyle = 'rgba(255,240,200,' + (c.sw / 0.28).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 12, an - side * 0.9, an, side < 0); g.stroke(); } });
      }
      if (c.id === 'bobo' && c.tongue > 0) { c.tongue -= 1 / 60; const dx = st.dir === 1 ? -1 : st.dir === 2 ? 1 : 0; list.push({ z: Y0 + 0.5, fn: (g, cx, cy) => { g.fillStyle = '#ff7a9a'; g.fillRect(Math.round(X0 + dx * 8 - cx), Math.round(Y0 - 19 - cy), dx ? dx * 5 : 1, dx ? 1 : 4); } }); }
    }
    for (const b of spits) { const X0 = b.x * T, Y0 = b.y * T; list.push({ z: Y0 + 40, fn: (g, cx, cy) => { const x = Math.round(X0 - cx), y = Math.round(Y0 - cy); g.strokeStyle = 'rgba(220,250,255,0.95)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, 3, 0, PI * 2); g.stroke(); g.fillStyle = 'rgba(180,235,255,0.35)'; g.fill(); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 2, 1, 1); } }); halos.push([X0, Y0, 6, '190,240,255', 0.6, 0]); }
    // 平时的小动作
    for (const n of S.npcs) {
      if (!n.st || !(n.sgT > 0)) continue;
      const st = n.st, X0 = st.x * T, Y0 = st.y * T, k = 1 - n.sgT / n.sg0;
      switch (n.def.id) {
        case 'lizi': { const h = Math.round(Math.abs(Math.sin(k * PI * 2)) * 10); list.push({ z: Y0 + 0.5, fn: (g, cx, cy) => { const x = Math.round(X0 + 3 - cx), y = Math.round(Y0 - 42 - h - cy); g.fillStyle = OUT; g.fillRect(x - 1, y - 1, 5, 6); g.fillStyle = '#a8642a'; g.fillRect(x, y + 1, 3, 3); g.fillStyle = '#6a3a1a'; g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y - 1, 1, 1); } }); break; }
        case 'bobo': if (k < 0.4) { const L = Math.round(Math.sin((k / 0.4) * PI) * 9), dx = st.dir === 1 ? -1 : 1; list.push({ z: Y0 + 0.5, fn: (g, cx, cy) => { g.fillStyle = '#ff7a9a'; const x = Math.round(X0 + dx * 8 - cx), y = Math.round(Y0 - 19 - cy); g.fillRect(dx > 0 ? x : x - L, y, L, 1); g.fillRect(x + dx * L - (dx > 0 ? 1 : 0), y - 1, 2, 2); if (k < 0.2) { g.fillStyle = '#2a2a3a'; g.fillRect(x + dx * 9, y - 3, 1, 1); } } }); } break;
        case 'xiaoxue': for (let j = 0; j < 4; j++) { const an = k * PI * 4 + j * 1.57; list.push({ z: Y0 + (Math.sin(an) > 0 ? 1 : -1), fn: (g, cx, cy) => { g.fillStyle = 'rgba(235,250,255,0.9)'; g.fillRect(Math.round(X0 + Math.cos(an) * 12 - cx), Math.round(Y0 - 16 + Math.sin(an) * 4 - cy), 1, 1); } }); } halos.push([X0, Y0 - 12, 10, '200,235,255', 0.35, 0]); break;
      }
    }
  };
  const OUT = '#2a1e2a';

  /* ================= 文字层：气泡、哈欠、哼歌 ================= */
  const ov0 = P().overlay;
  P().overlay = function (og, text, cx, cy, z, clock, fs) {
    ov0.apply(this, arguments);
    if (!S.save || !isle()) return;
    for (const n of S.npcs) {
      if (!n.st || !(n.sgT > 0)) continue;
      const k = 1 - n.sgT / n.sg0, X0 = (n.st.x * T - cx) * z, Y0 = (n.st.y * T - 46 - cy) * z - k * 14 * z / 3, al = Math.min(1, n.sgT * 3, k * 6);
      if (n.def.id === 'amo') { text('Z', X0 + 6 * z / 3, Y0, '#d8e0ff', fs * 0.9, al); text('z', X0 + 14 * z / 3, Y0 - 8 * z / 3, '#d8e0ff', fs * 0.7, al * 0.8); }
      else if (n.def.id === 'laoxiong') { text('♪', X0 + Math.sin(k * 9) * 5 * z / 3, Y0, '#ffd080', fs, al); if (k > 0.35) text('♫', X0 + 10 * z / 3 + Math.sin(k * 9 + 2) * 4, Y0 + 6 * z / 3, '#ffb070', fs * 0.9, al); }
      else if (n.def.id === 'tuanzi') text('♥', X0 + 5 * z / 3, Y0, '#ff8aa8', fs, al);
    }
    if (!bubbles.length || BI.U.blocking()) return;
    const sz = Math.max(11, Math.round(fs * 0.92)); og.font = sz + 'px ' + FONT; og.textAlign = 'center';
    const used = []; // 气泡互相叠住时往上挪
    for (const b of bubbles) {
      const p = posOf(b.who); if (!p) continue;
      const s = plain(b.text), w = og.measureText(s).width + 12, h = sz + 9, pop = Math.min(1, b.t * 7), al = Math.min(1, (b.life - b.t) * 3);
      const X0 = (p.x * T - cx) * z; let Y0 = (p.y * T - p.h - cy) * z - (1 - pop) * 6;
      for (let k = 0; k < 4; k++) { const hit = used.find((u) => Math.abs(u[0] - X0) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - Y0) < h + 6); if (!hit) break; Y0 = hit[1] - h - 8; }
      used.push([X0, Y0, w]);
      const WW = og.canvas.clientWidth || og.canvas.width; if (X0 < -w || X0 > WW + w) continue;
      const sh = Math.max(w / 2 + 6, Math.min(WW - w / 2 - 6, X0)) - X0; // 贴着屏幕边时气泡往里挪，小尾巴还指着人
      og.globalAlpha = al; og.save(); og.translate(X0, Y0); og.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
      const rx = -w / 2 + sh, ry = -h;
      og.fillStyle = 'rgba(50,34,30,0.92)'; rr(og, rx - 2, ry - 2, w + 4, h + 4, 7); og.fill();
      og.beginPath(); og.moveTo(-6, -2); og.lineTo(0, 8); og.lineTo(6, -2); og.fill();
      og.fillStyle = b.who === 'obi' ? '#dffff4' : b.who === 'me' ? '#fff6c8' : '#fff8ee'; rr(og, rx, ry, w, h, 5); og.fill();
      og.beginPath(); og.moveTo(-4, -1); og.lineTo(0, 5); og.lineTo(4, -1); og.fill();
      og.fillStyle = '#3a2a2a'; og.fillText(s, sh, ry + h - 6);
      og.restore(); og.globalAlpha = 1;
    }
  };
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  C.debug = { crew: () => crew, bubbles: () => bubbles, obi: () => obi };
})();
