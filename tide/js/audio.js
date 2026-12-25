/* 界潮 — 声音：全部用 WebAudio 合成
   音效按“材质”分家，听到材质就知道是哪一类事：
   木头/按键 = 输入（点按、选择、开关）  空气 = 移动（开窗、关窗、翻页、数字滚动）
   木琴 = 结果（成功、提醒、失败）        玻璃 = 出现（来人、提示）
   每次播放都带一点点音高和力度的变化，连续重复会变轻，同一个音 40ms 内不叠；
   方向（前/后、开/关）让同一个音升或降；强调分 subtle / normal / strong 三档。 */
(function () {
  const BI = (window.BI = window.BI || {});
  const hash = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 0x9e3779b9, 668265263) ^ Math.imul((c | 0) + 77, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const A = (BI.A = { sfxVol: 0.6, musVol: 0.35, ctx: null });
  let ctx, master, wet, musGain, noiseBuf, timer = null, step = 0, nextT = 0;
  A.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ctx.createDynamicsCompressor(); // 很多声音叠在一起时不爆音
      comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
      comp.connect(ctx.destination);
      master = ctx.createGain(); master.connect(comp);
      // 一个小房间：木琴和玻璃的尾音送一点进去，听起来不那么“干”
      const len = Math.floor(ctx.sampleRate * 0.7), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 3.2); }
      const room = ctx.createConvolver(); room.buffer = ir;
      wet = ctx.createGain(); wet.gain.value = 0.5; wet.connect(room); room.connect(master);
      musGain = ctx.createGain(); musGain.gain.value = A.musVol * 0.5; musGain.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      timer = setInterval(sched, 120);
    } catch (e) { ctx = null; }
  };
  // 切到后台就停；回来、或者被电话打断以后再碰一下屏幕，就接着响
  A.wake = (on) => { if (!ctx || ctx.state === 'closed') return; try { if (!on) ctx.suspend(); else if (ctx.state !== 'running') ctx.resume(); } catch (e) {} };
  A.mute = (m, quiet) => { A.sfxVol = m ? 0 : 0.6; A.setMus(m ? 0 : 0.35); if (!quiet) try { localStorage.setItem('tide.mute', m ? '1' : '0'); } catch (e) {} };
  A.setMus = (v) => { A.musVol = v; if (musGain) musGain.gain.value = v * 0.5; };
  function tone(f, t, dur, type, vol, dest, slide, atk) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (atk || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.02);
    return g;
  }
  function noise(t, dur, vol, freq, q, to, swell) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true; s.loopStart = Math.random() * 0.3; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q || 1;
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (swell) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * swell); } else g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }
  const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const send = (g, amt) => { if (wet && g) { const s = ctx.createGain(); s.gain.value = amt; g.connect(s); s.connect(wet); } };
  // —— 四种材质 ——
  // 木头：一下短促的敲击（正弦快速下滑 + 一点点“嗒”）
  function wood(t, v, f, tick) { tone(f, t, 0.055, 'sine', v, null, f * 0.62, 0.002); tone(f * 2.4, t, 0.022, 'triangle', v * 0.35, null, f * 1.6, 0.001); if (tick !== 0) noise(t, 0.012, v * 0.5, 3800, 1.2); }
  // 木琴：软槌敲一下，基音 + 很快消失的高泛音，尾音进小房间
  function mallet(t, v, f, dur) { send(tone(f, t, dur || 0.5, 'sine', v, null, 0, 0.004), 0.5); tone(f * 4, t, 0.07, 'sine', v * 0.22, null, 0, 0.002); tone(f * 2, t, (dur || 0.5) * 0.45, 'triangle', v * 0.1, null, 0, 0.003); }
  // 玻璃：不成整数倍的泛音，响得久一点
  function glass(t, v, f, dur) { send(tone(f, t, dur, 'sine', v, null, 0, 0.003), 0.7); send(tone(f * 2.76, t, dur * 0.55, 'sine', v * 0.3, null, 0, 0.002), 0.5); tone(f * 5.4, t, dur * 0.22, 'sine', v * 0.12, null, 0, 0.002); }
  // 空气：一口气，升或降
  function air(t, v, f0, f1, dur) { noise(t, dur, v, f0, 0.9, f1, 0.35); }

  const SC = [72, 74, 76, 79, 81, 84, 86, 88]; // 连续捡东西：顺着五声音阶往上走，停一下就从头来
  const SFX = {
    // —— 界面 ——
    ui: (t, v, o) => { if (o.em === 'subtle') wood(t, v * 0.1, 1250 * o.p, 0); else wood(t, v * 0.16, 1250 * o.p); },
    sel: (t, v, o) => wood(t, v * 0.15, (o.dir < 0 ? 760 : o.dir > 0 ? 960 : 860) * o.p, 0),
    toggle: (t, v, o) => { const on = o.dir >= 0; wood(t, v * 0.16, (on ? 700 : 930) * o.p); tone(on ? 520 : 700, t + 0.012, 0.07, 'sine', v * 0.1, null, on ? 700 : 520, 0.004); },
    open: (t, v, o) => { air(t, v * (o.em === 'subtle' ? 0.16 : 0.22), 700, 2600, 0.14); if (o.em !== 'subtle') mallet(t + 0.03, v * 0.08, N(79) * o.p, 0.28); },
    close: (t, v, o) => { air(t, v * (o.em === 'subtle' ? 0.15 : 0.2), 2200, 520, 0.13); if (o.em !== 'subtle') tone(N(60) * o.p, t + 0.02, 0.12, 'sine', v * 0.1, null, N(57), 0.004); },
    nav: (t, v, o) => (o.dir < 0 ? air(t, v * 0.22, 2400, 800, 0.12) : air(t, v * 0.22, 800, 2400, 0.12)),
    ok: (t, v, o) => { const k = o.em === 'subtle' ? 0.6 : 1; [60, 67, 76].forEach((n, i) => mallet(t + i * 0.035, v * 0.11 * k, N(n), 0.7)); if (o.em === 'strong') mallet(t + 0.08, v * 0.08, N(48), 1.1); },
    warn: (t, v) => { mallet(t, v * 0.12, N(69), 0.5); mallet(t + 0.02, v * 0.1, N(76), 0.5); },
    err: (t, v, o) => { [48, 51, 54].forEach((n) => tone(N(n) * o.p, t, 0.14, 'triangle', v * 0.1, null, 0, 0.004)); noise(t, 0.03, v * 0.12, 400, 1); },
    ready: (t, v, o) => glass(t, v * (o.em === 'subtle' ? 0.07 : 0.11), N(81), 0.9),
    attn: (t, v) => { glass(t, v * 0.14, N(88), 1.4); glass(t + 0.16, v * 0.1, N(88), 1.2); },
    count: (t, v, o) => { const d = Math.max(0.3, Math.min(2, o.dur || 0.8)); if (o.dir < 0) air(t, v * 0.13, 2600, 900, d); else air(t, v * 0.13, 900, 2800, d); },
    // —— 收获 ——
    pick: (t, v, o) => { const n = SC[Math.min(o.rep, SC.length - 1)]; mallet(t, v * 0.13, N(n), 0.22); tone(N(n + 7), t + 0.045, 0.12, 'sine', v * 0.07, null, 0, 0.004); },
    coin: (t, v, o) => { const n = 88 + Math.min(o.rep, 4) * 2; glass(t, v * 0.09, N(n), 0.3); glass(t + 0.06, v * 0.09, N(n + 5), 0.45); },
    catch: (t, v) => { [72, 76, 79].forEach((n, i) => mallet(t + i * 0.08, v * 0.13, N(n), 0.3)); [72, 76, 79, 84].forEach((n) => mallet(t + 0.26, v * 0.09, N(n), 0.9)); },
    fanfare: (t, v) => { [72, 72, 79, 76].forEach((n, i) => mallet(t + i * 0.11, v * 0.13, N(n), 0.3)); [60, 67, 76, 84].forEach((n) => mallet(t + 0.46, v * 0.1, N(n), 1.2)); glass(t + 0.46, v * 0.05, N(96), 1.1); },
    // —— 动手 ——
    chop: (t, v, o) => { if (o.raw === "stone" || o.raw === "metal") { noise(t, 0.04, v * 0.4, 2600 * o.p, 2); tone(900 * o.p, t, 0.1, "triangle", v * 0.12, null, 700, 0.001); return; } noise(t, 0.1, v * 0.42, 520 * o.p, 0.8); wood(t, v * 0.3, 210 * o.p, 0); noise(t, 0.015, v * 0.3, 3000, 1); },
    dig: (t, v, o) => { noise(t, 0.15, v * 0.4, 900 * o.p, 0.6, 500); tone(110, t, 0.06, 'sine', v * 0.18, null, 70, 0.003); },
    rock: (t, v, o) => { noise(t, 0.05, v * 0.42, 2600 * o.p, 2); tone(1500 * o.p, t, 0.05, 'sine', v * 0.1, null, 900, 0.001); tone(180, t, 0.05, 'sine', v * 0.16, null, 100, 0.002); },
    shake: (t, v, o) => { for (let i = 0; i < 3; i++) noise(t + i * 0.1, 0.09, v * (0.24 - i * 0.03), (3200 - (i % 2) * 400) * o.p, 1); },
    swing: (t, v, o) => noise(t, 0.14, v * 0.26, 1200 * o.p, 0.6, 2600, 0.5),
    cast: (t, v, o) => noise(t, 0.22, v * 0.18, 1600 * o.p, 0.7, 3200, 0.4),
    // 天外来客
    siren: (t, v) => { for (let i = 0; i < 3; i++) { tone(620, t + i * 0.5, 0.25, 'square', v * 0.05, null, 980, 0.01); tone(980, t + i * 0.5 + 0.25, 0.25, 'square', v * 0.05, null, 620, 0.01); } },
    combo: (t, v, o) => { const n = Math.min(14, o.raw || 2); mallet(t, v * 0.16, N(67 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31][n - 1]), 0.45); tone(N(79 + n), t + 0.05, 0.12, 'triangle', v * 0.05, null, 0, 0.002); },
    beam: (t, v, o) => { send(tone(420 * o.p, t, 0.32, 'sine', v * 0.16, null, 1320 * o.p, 0.01), 0.6); tone(840 * o.p, t + 0.04, 0.26, 'triangle', v * 0.05, null, 2100 * o.p, 0.01); },
    whoosh: (t, v, o) => { air(t, v * 0.42, 500 * o.p, 2600 * o.p, 0.32); },
    boom: (t, v, o) => { noise(t, 0.45, v * 0.6, 260 * o.p, 0.7, 60); tone(110 * o.p, t, 0.4, 'sine', v * 0.45, null, 38, 0.003); noise(t, 0.06, v * 0.3, 1800, 1); },
    zap: (t, v, o) => { [0, 0.06, 0.12].forEach((d, i) => send(tone((660 + i * 330) * o.p, t + d, 0.18, 'square', v * 0.035, null, (990 + i * 440) * o.p, 0.004), 0.5)); glass(t + 0.16, v * 0.12, 1760 * o.p, 0.5); },
    warp: (t, v, o) => { send(tone(980 * o.p, t, 0.3, 'sine', v * 0.12, null, 220 * o.p, 0.005), 0.6); noise(t, 0.2, v * 0.15, 900, 0.8, 3000); },
    meteor: (t, v, o) => { air(t, v * 0.5, 3200, 300, 1.5); tone(900, t, 1.4, 'sawtooth', v * 0.025, null, 90, 0.3); },
    splash: (t, v, o) => { noise(t, 0.25, v * 0.4, 1400 * o.p, 0.5, 600); tone(300, t, 0.08, 'sine', v * 0.12, null, 140, 0.004); },
    nibble: (t, v, o) => tone(660 * o.p, t, 0.04, 'sine', v * 0.2, null, 520, 0.003),
    bite: (t, v) => { glass(t, v * 0.16, N(84), 0.2); glass(t + 0.09, v * 0.16, N(84), 0.25); noise(t, 0.3, v * 0.35, 1000, 0.5, 500); },
    water: (t, v, o) => { noise(t, 0.3, v * 0.2, 3000 * o.p, 0.4, 1800, 0.2); },
    plant: (t, v, o) => { wood(t, v * 0.2, 330 * o.p, 0); tone(N(69) * o.p, t + 0.05, 0.09, 'sine', v * 0.14, null, 0, 0.004); },
    place: (t, v, o) => { wood(t, v * 0.3, 190 * o.p, 0); noise(t, 0.02, v * 0.15, 900, 1); },
    door: (t, v) => { wood(t, v * 0.22, 260, 0); wood(t + 0.1, v * 0.2, 200, 0); },
    miss: (t, v, o) => tone(400 * o.p, t, 0.18, 'sine', v * 0.16, null, 200),
    talk: (t, v, o) => tone(380 * (o.raw || 1) * o.p, t, 0.04, 'triangle', v * 0.11, null, 0, 0.003),
    // 脚步：踩在什么上面，就是什么声音
    step: (t, v, o) => {
      const k = o.raw;
      if (k === 'sand') noise(t, 0.07, v * 0.13, 1500 * o.p, 0.5, 900);
      else if (k === 'stone') { noise(t, 0.02, v * 0.07, 2400 * o.p, 1.4); tone(170 * o.p, t, 0.03, 'sine', v * 0.05, null, 110, 0.002); }
      else if (k === 'wood') wood(t, v * 0.09, 150 * o.p, 0);
      else noise(t, 0.05, v * 0.2, 720 * o.p, 0.9);
    },
    // —— 动物和事件 ——
    cluck: (t, v, o) => { tone(700 * o.p, t, 0.05, 'square', v * 0.09, null, 950); tone(820 * o.p, t + 0.08, 0.05, 'square', v * 0.09, null, 1050); tone(900 * o.p, t + 0.16, 0.09, 'square', v * 0.09, null, 600); },
    baa: (t, v, o) => { for (let i = 0; i < 5; i++) tone((430 + (i % 2) * 28) * o.p, t + i * 0.06, 0.07, 'sawtooth', v * 0.08, null, 400 + (i % 2) * 20); },
    moo: (t, v, o) => tone(150 * o.p, t, 0.6, 'sawtooth', v * 0.13, null, 118, 0.06),
    bark: (t, v, o) => { tone(330 * o.p, t, 0.07, 'square', v * 0.15, null, 190); noise(t, 0.07, v * 0.2, 900, 1); tone(360 * o.p, t + 0.13, 0.08, 'square', v * 0.15, null, 200); noise(t + 0.13, 0.07, v * 0.2, 900, 1); },
    yelp: (t, v, o) => { tone(900 * o.p, t, 0.09, 'triangle', v * 0.22, null, 1500); tone(1400 * o.p, t + 0.09, 0.16, 'triangle', v * 0.2, null, 600); },
    howl: (t, v) => { send(tone(280, t, 0.5, 'sine', v * 0.2, null, 520, 0.08), 0.6); send(tone(520, t + 0.5, 1.1, 'sine', v * 0.22, null, 470, 0.05), 0.6); tone(470, t + 1.6, 0.7, 'sine', v * 0.16, null, 300); tone(284, t + 0.02, 0.5, 'triangle', v * 0.06, null, 526); },
    bell: (t, v) => { for (const [f, d, g] of [[523, 1.6, 0.26], [1046, 1.1, 0.16], [1568, 0.7, 0.1], [2614, 0.35, 0.06]]) send(tone(f, t, d, 'sine', v * g, null, f * 0.996), 0.6); noise(t, 0.04, v * 0.4, 3000, 1.4); },
    horn: (t, v) => { for (const k of [0, 0.22]) { tone(415, t + k, 0.17, 'sawtooth', v * 0.07, null, 412); tone(523, t + k, 0.17, 'sawtooth', v * 0.07, null, 520); } },
    gong: (t, v) => { send(tone(196, t, 1.4, 'sine', v * 0.35, null, 190), 0.6); tone(293, t, 1.0, 'triangle', v * 0.18, null, 288); tone(588, t, 0.5, 'sine', v * 0.1); noise(t, 0.08, v * 0.5, 1500, 1); },
    caw: (t, v, o) => { tone(520 * o.p, t, 0.14, 'sawtooth', v * 0.1, null, 380); tone(500 * o.p, t + 0.2, 0.16, 'sawtooth', v * 0.1, null, 340); },
    oink: (t, v, o) => { tone(170 * o.p, t, 0.12, 'sawtooth', v * 0.16, null, 120); tone(150 * o.p, t + 0.14, 0.16, 'sawtooth', v * 0.14, null, 95); },
    twang: (t, v, o) => { tone(660 * o.p, t, 0.1, 'triangle', v * 0.2, null, 240); noise(t, 0.04, v * 0.2, 2400, 1); },
    thud: (t, v, o) => { noise(t, 0.06, v * 0.35, 500 * o.p, 0.9); tone(140, t, 0.07, 'triangle', v * 0.25, null, 80); },
    clang: (t, v, o) => { const k = o.em === 'strong' ? 1.4 : 1; noise(t, 0.03, v * 0.4 * k, 3200 * o.p, 1.6); tone(1180 * o.p, t, 0.16, 'triangle', v * 0.13 * k, null, 1040, 0.001); tone(1770 * o.p, t, 0.1, 'sine', v * 0.07 * k, null, 1600, 0.001); noise(t, 0.05, v * 0.3, 420, 0.9); },
    toss: (t, v, o) => { noise(t, 0.12, v * 0.24, 900 * o.p, 0.7, 2200); tone(340 * o.p, t, 0.12, 'triangle', v * 0.12, null, 620, 0.004); },
    sizzle: (t, v, o) => { noise(t, 0.3, v * 0.26, 4200 * o.p, 0.5, 1600); tone(180, t, 0.12, 'sine', v * 0.22, null, 60); },
    horse: (t, v, o) => { for (let i = 0; i < 4; i++) { noise(t + i * 0.09, 0.04, v * 0.3, 620 * o.p, 1.2); tone(210 * o.p, t + i * 0.09, 0.05, 'triangle', v * 0.2, null, 130, 0.001); } },
    bash: (t, v, o) => { noise(t, 0.1, v * 0.5, 320 * o.p, 0.9); tone(95, t, 0.1, 'triangle', v * 0.35, null, 55); },
    tick: (t, v) => { wood(t, v * 0.22, 1900, 0); },
    star: (t, v, o) => { glass(t, v * 0.1, N(91 + Math.min(o.rep, 6)), 0.35); glass(t + 0.05, v * 0.07, N(98 + Math.min(o.rep, 6)), 0.5); },
    // —— 外星围城 ——
    pew: (t, v, o) => { tone(1320 * o.p, t, 0.07, 'square', v * 0.03, null, 520 * o.p, 0.002); tone(2640 * o.p, t, 0.04, 'sine', v * 0.04, null, 900, 0.002); },
    ahit: (t, v, o) => { tone(520 * o.p, t, 0.06, 'square', v * 0.05, null, 260, 0.002); noise(t, 0.04, v * 0.12, 2600 * o.p, 1.2); },
    apop: (t, v, o) => { tone(300 * o.p, t, 0.14, 'sine', v * 0.2, null, 900 * o.p, 0.004); glass(t + 0.05, v * 0.08, N(86 + Math.min(o.rep, 5) * 2), 0.3); noise(t, 0.08, v * 0.2, 1400, 0.8); },
    hurt: (t, v) => { tone(260, t, 0.16, 'sawtooth', v * 0.12, null, 120, 0.004); noise(t, 0.12, v * 0.3, 700, 0.9); },
    lvup: (t, v) => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => mallet(t + i * 0.055, v * 0.12, N(n), 0.5)); glass(t + 0.4, v * 0.1, N(96), 1.2); },
    card: (t, v) => { [72, 79, 84].forEach((n, i) => glass(t + i * 0.05, v * 0.1, N(n), 0.6)); },
    portal: (t, v) => { send(tone(110, t, 1.4, 'sawtooth', v * 0.05, null, 330, 0.3), 0.7); send(tone(1660, t, 1.2, 'sine', v * 0.04, null, 440, 0.2), 0.7); air(t, v * 0.25, 300, 2400, 1.2); },
    laser: (t, v, o) => { tone(1900 * o.p, t, 0.08, 'sine', v * 0.04, null, 1300 * o.p, 0.002); },
    shock: (t, v, o) => { noise(t, 0.12, v * 0.18, 4200 * o.p, 2); tone(160, t, 0.12, 'square', v * 0.04, null, 90, 0.003); },
    capture: (t, v) => { send(tone(300, t, 0.5, 'sine', v * 0.16, null, 1200, 0.01), 0.6); [79, 84, 88, 91].forEach((n, i) => glass(t + 0.35 + i * 0.06, v * 0.1, N(n), 0.5)); },
    // —— 打击感：低音重击、碎裂、角色的叫声 ——
    thump: (t, v, o) => { tone(120 * o.p, t, 0.12, 'sine', v * 0.5, null, 42, 0.002); noise(t, 0.05, v * 0.35, 380, 0.9); },
    crunch: (t, v, o) => { tone(90 * o.p, t, 0.16, 'triangle', v * 0.4, null, 38, 0.002); noise(t, 0.09, v * 0.4, 1100 * o.p, 0.7); noise(t + 0.03, 0.06, v * 0.25, 3200, 1.4); },
    slash: (t, v, o) => { air(t, v * 0.35, 3200 * o.p, 900, 0.09); noise(t, 0.05, v * 0.15, 2600 * o.p, 1.6); },
    squeak: (t, v, o) => { tone(1500 * o.p, t, 0.06, 'triangle', v * 0.12, null, 2300 * o.p); tone(1900 * o.p, t + 0.07, 0.05, 'triangle', v * 0.1, null, 1400); },
    // 打在不同东西上：甲壳“嘎”、软的“噗”、石头“当”
    whack: (t, v, o) => { const st = o.em === 'strong' ? 1.35 : 1; tone(150 * o.p, t, 0.1 * st, 'sine', v * 0.42 * st, null, 46, 0.001); if (o.raw === 'goo') { noise(t, 0.09, v * 0.34, 900 * o.p, 0.6, 300); tone(420 * o.p, t, 0.09, 'sine', v * 0.16, null, 160, 0.002); } else if (o.raw === 'stone') { noise(t, 0.05, v * 0.42, 2100 * o.p, 1.6); tone(620 * o.p, t, 0.08, 'triangle', v * 0.12, null, 480, 0.001); } else { noise(t, 0.045, v * 0.45, 1500 * o.p, 1.1); tone(310 * o.p, t, 0.05, 'square', v * 0.05, null, 150, 0.001); } if (o.em === 'strong') { noise(t, 0.012, v * 0.5, 4200, 0.8); noise(t + 0.02, 0.14, v * 0.3, 240, 0.7); } },
    crack: (t, v, o) => { for (let i = 0; i < 4; i++) noise(t + i * 0.035 + Math.random() * 0.012, 0.03, v * (0.5 - i * 0.08), (1700 - i * 260) * o.p, 1.6); wood(t, v * 0.32, 260 * o.p); tone(120, t, 0.2, 'triangle', v * 0.2, null, 60, 0.002); },
    smash: (t, v, o) => { noise(t, 0.05, v * 0.4, 2600 * o.p, 1.2); [2300, 3100, 1800, 2700].forEach((f, i) => tone(f * o.p, t + 0.01 + i * 0.026, 0.07, 'sine', v * 0.07, null, f * 0.8, 0.001)); },
    fell: (t, v, o) => { noise(t, 0.42, v * 0.6, 200 * o.p, 0.6, 70); tone(74 * o.p, t, 0.32, 'sine', v * 0.55, null, 34, 0.002); for (let i = 0; i < 5; i++) noise(t + 0.02 + i * 0.05, 0.07, v * 0.18, 2600 - i * 200, 0.9); },
    grass: (t, v, o) => noise(t, 0.08, v * 0.12, 4600 * o.p, 0.7, 2800),
    boing: (t, v, o) => { tone(180 * o.p, t, 0.28, 'sine', v * 0.3, null, 520 * o.p, 0.004); tone(520 * o.p, t + 0.14, 0.18, 'sine', v * 0.14, null, 260, 0.004); },
    chord: (t, v, o) => { const B = o.em === 'strong' ? [40, 47, 52, 56, 59] : o.dir > 0 ? [52, 59, 64] : [50, 57, 62], d = o.em === 'strong' ? 0.75 : 0.2; B.forEach((n, i) => { send(tone(N(n), t + i * 0.012, d, 'sawtooth', v * 0.065, null, N(n) * 0.995, 0.003), 0.35); tone(N(n) * 1.004, t + i * 0.012, d * 0.8, 'square', v * 0.03, null, 0, 0.003); }); noise(t, 0.03, v * 0.25, 3000, 1); },
    stomp: (t, v, o) => { tone(70 * o.p, t, 0.1, 'sine', v * 0.35, null, 40, 0.002); noise(t, 0.06, v * 0.18, 260, 0.8); },
    charge: (t, v, o) => { tone(180 * o.p, t, 0.5, 'sawtooth', v * 0.07, null, 520 * o.p, 0.02); },
    aim: (t, v, o) => { tone(1100 * o.p, t, 0.32, 'sine', v * 0.05, null, 1700 * o.p, 0.01); },
    freeze: (t, v) => { [88, 91, 96].forEach((n, i) => glass(t + i * 0.04, v * 0.09, N(n), 0.5)); noise(t, 0.2, v * 0.12, 5200, 2); },
    bubble: (t, v, o) => { tone(500 * o.p, t, 0.08, 'sine', v * 0.18, null, 1100 * o.p, 0.004); },
    // —— 四个角色的招 ——
    scratch: (t, v, o) => { for (let i = 0; i < 3; i++) noise(t + i * 0.016, 0.05, v * 0.3, (3400 - i * 420) * o.p * (o.dir < 0 ? 0.88 : 1), 1.6, 1500); air(t, v * 0.2, 1200, 3400, 0.09); },
    meow: (t, v, o) => { tone(620 * o.p, t, 0.1, 'triangle', v * 0.16, null, 980 * o.p, 0.012); tone(980 * o.p, t + 0.09, 0.2, 'triangle', v * 0.16, null, 560 * o.p, 0.004); tone(1960 * o.p, t + 0.09, 0.14, 'sine', v * 0.04, null, 1150, 0.004); },
    roar: (t, v, o) => { const k = o.em === 'strong' ? 1.35 : 1, d = 0.55 * k; send(tone(96 * o.p, t, d, 'sawtooth', v * 0.17 * k, null, 58, 0.05), 0.4); tone(147 * o.p, t + 0.01, d * 0.9, 'sawtooth', v * 0.1 * k, null, 82, 0.05); noise(t, d, v * 0.42 * k, 420 * o.p, 0.7, 170); for (let i = 0; i < 6; i++) noise(t + 0.05 + i * 0.07, 0.05, v * 0.16 * k, 700, 1.2); },
    sonic: (t, v, o) => { const n = [57, 60, 64, 45][o.raw || 0], k = o.em === 'strong' ? 1.4 : 1; tone(N(n), t, 0.16, 'sawtooth', v * 0.07 * k, null, N(n) * 0.98, 0.003); tone(N(n + 12), t, 0.12, 'square', v * 0.035 * k, null, 0, 0.003); tone(120, t, 0.09, 'sine', v * 0.28 * k, null, 48, 0.002); if (k > 1) [n + 12, n + 19, n + 24].forEach((m, i) => glass(t + 0.02 + i * 0.03, v * 0.08, N(m), 0.35)); },
    bop: (t, v, o) => { const n = 60 + [0, 2, 4, 7, 9, 12, 14, 16, 19][Math.min(8, o.raw || 0)]; tone(N(n) * 0.75, t, 0.11, 'sine', v * 0.34, null, N(n) * 1.5, 0.002); tone(N(n + 12), t + 0.02, 0.09, 'triangle', v * 0.1, null, 0, 0.003); noise(t, 0.03, v * 0.3, 900 * o.p, 1); },
    pop: (t, v, o) => { const k = o.em === 'strong' ? 1.5 : 1; tone(280 * o.p, t, 0.07, 'sine', v * 0.36 * k, null, 1250 * o.p, 0.001); noise(t + 0.02, 0.05 * k, v * 0.42, 2400 * o.p, 0.8); glass(t + 0.04, v * 0.07, N(88 + Math.min(o.rep, 6) * 2), 0.28); if (k > 1) { tone(90, t, 0.3, 'sine', v * 0.4, null, 40, 0.002); for (let i = 0; i < 5; i++) tone((700 + i * 170) * o.p, t + 0.06 + i * 0.04, 0.05, 'sine', v * 0.1, null, 1500 + i * 120, 0.002); } },
    blow: (t, v, o) => { const d = o.em === 'strong' ? 0.34 : 0.2; air(t, v * 0.26, 500, 1500, d); tone(240 * o.p, t, d, 'sine', v * 0.13, null, 640 * o.p, 0.02); tone(720 * o.p, t + d, 0.05, 'sine', v * 0.16, null, 1300, 0.002); },
    fluff: (t, v, o) => { const k = o.em === 'strong' ? 1.4 : 1; noise(t, 0.12 * k, v * 0.42 * k, 420 * o.p, 0.6, 190); tone(130 * o.p, t, 0.1 * k, 'sine', v * 0.3 * k, null, 62, 0.004); noise(t + 0.02, 0.16, v * 0.09, 4200, 0.7); },
    pencil: (t, v, o) => { air(t, v * 0.24, 900 * o.p, 4200, 0.16); tone(900 * o.p, t, 0.15, 'triangle', v * 0.09, null, 2300 * o.p, 0.004); noise(t, 0.03, v * 0.3, 1600, 1); },
    rage: (t, v) => { send(tone(90, t, 0.9, 'sawtooth', v * 0.14, null, 60, 0.05), 0.5); noise(t, 0.6, v * 0.3, 300, 0.7); },
    fix: (t, v, o) => { glass(t, v * 0.07, N(84), 0.15); wood(t + 0.05, v * 0.12, 1400 * o.p, 0); },
    thunder: (t, v) => { noise(t, 0.5, v * 0.9, 220, 0.5); noise(t + 0.12, 1.9, v * 0.8, 85, 0.6); noise(t + 0.5, 2.6, v * 0.5, 55, 0.5); },
  };
  // 每个音最短间隔（秒）；没列出的是 0.04
  const GAP = { whack: 0.045, grass: 0.12, crack: 0.08, fell: 0.12, smash: 0.06, chop: 0.05, thump: 0.05, crunch: 0.06, squeak: 0.12, stomp: 0.09, aim: 0.15, bubble: 0.08, fix: 0.3, slash: 0.05, pew: 0.06, ahit: 0.05, laser: 0.07, shock: 0.08, portal: 1, lvup: 0.8, siren: 2, step: 0.12, talk: 0.045, err: 0.25, open: 0.12, close: 0.12, fanfare: 0.6, ok: 0.3, ready: 0.5, attn: 1, count: 0.35, howl: 1.5, thunder: 1, roar: 0.4, meow: 0.25, pencil: 0.05, bop: 0.05, pop: 0.05, scratch: 0.05, fluff: 0.06 };
  // 连续重复多久算“一串”（秒）：一串里的下一个会变轻，pick / coin 会往上走
  const RUN = { pick: 1.1, coin: 1.1, star: 1.4, apop: 1.2, pop: 1.2 };
  const FIXED = { lvup: 1, card: 1, capture: 1, portal: 1, siren: 1, combo: 1, meteor: 1, fanfare: 1, catch: 1, ok: 1, warn: 1, attn: 1, ready: 1, howl: 1, gong: 1, thunder: 1, door: 1, bite: 1, count: 1 }; // 这些是“和弦”或长音，不加音高抖动
  const last = {};
  // A.play(名字, 选项)。选项可以是数字（对白的音高），也可以是 { dir: 1|-1, em: 'subtle'|'strong', dur: 秒, raw }
  A.play = function (name, p) {
    if (!ctx || A.sfxVol <= 0 || !SFX[name]) return;
    const now = ctx.currentTime, L = last[name] || (last[name] = { t: -9, rep: 0 }), gap = now - L.t;
    if (gap < (GAP[name] || 0.04)) return;
    L.rep = gap < (RUN[name] || 0.28) ? L.rep + 1 : 0; L.t = now;
    const opt = p && typeof p === 'object' ? p : { raw: p };
    const o = { raw: opt.raw, dir: opt.dir || 0, em: opt.em, dur: opt.dur, rep: L.rep, p: FIXED[name] ? 1 : 1 + (Math.random() - 0.5) * 0.07 };
    let v = A.sfxVol * (0.88 + Math.random() * 0.12);
    if (!RUN[name] && L.rep) v *= Math.max(0.55, 1 - 0.14 * L.rep); // 快速重复越来越轻
    if (o.em === 'subtle') v *= 0.75;
    try { SFX[name](now + 0.005, v, o); } catch (e) {}
  };
  /* 生成式背景音乐：五声音阶 + 四小节和弦循环 */
  const CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]];
  const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79];
  A.night = false;
  function sched() {
    if (!ctx || A.musVol <= 0 || ctx.state !== 'running') { nextT = 0; return; }
    const spb = A.night ? 0.42 : A.fast ? 0.21 : 0.3; // A.fast：冲分模式，节奏快一些
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.3) {
      const bar = Math.floor(step / 8) % 8, ch = CH[bar % 4], s = step % 8;
      const h = hash(Math.floor(step / 8), s, Math.floor(step / 256));
if (s === 0) tone(N(ch[0] - 24), nextT, spb * 6, 'triangle', 0.22, musGain);
      if (s === 4) tone(N(ch[2] - 24), nextT, spb * 3, 'triangle', 0.14, musGain);
      if (s % 2 === 0) tone(N(ch[(s / 2) % 4] - (A.night ? 12 : 0)), nextT, spb * 1.8, 'sine', 0.1, musGain);
      if (h < (A.night ? 0.3 : 0.55) && bar % 8 !== 7) {
        const n = PENTA[Math.floor(hash(step, 3, bar) * PENTA.length)] + 12;
        tone(N(n), nextT, spb * (h < 0.15 ? 3 : 1.4), A.night ? 'sine' : 'triangle', 0.13, musGain);
      }
      nextT += spb; step++;
    }
  }
})();
