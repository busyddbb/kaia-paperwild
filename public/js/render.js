/* 莓果岛 — 渲染
   画面分三层：
   #cv 主角身后的世界 / #pv 主角 / #cf 主角身前的东西（都按整数像素绘制，镜头和主角的小数部分用 CSS 位移补上 → 滚动和走路都顺滑）
   #lm 光照贴图（正片叠底：天色、云影、暗角、灯光光池）
   #gl 辉光层（滤色：灯芯光晕、晨昏光柱、闪电、萤火）
   后两层分辨率很低，由浏览器平滑放大，所以光是柔和的。 */
(function () {
  const BI = window.BI, D = BI.D, W = BI.W, G = BI.G, Gd = W.G, S = BI.S;
  const R = (BI.R = { season: -1, zoom: 3, cx: 0, cy: 0, fancy: true });
  const T = 16, PI = Math.PI;
  let cv, g, ga, cf, gb, pv, pg, ov, og, lm, lg, gl, hg, ground, gg, shC, sg, vig, vw = 320, vh = 180, dpr = 1, clock = 0;
  let lookX = 0, lookY = 0, sq = 0, sqV = 0, sqDash = null, sqAct = null, sqMove = false;
  let camX = 0, camY = 0, camRoom = null, lastCX = 0, lastCY = 0, shakeT = 0, first = true, kickX = 0, kickY = 0, punchK = 0, punchOn = false;
  let cloudK = 0, rainK = 0, snowK = 0, flash = 0, flash2 = -1, boltT = 5, smokeT = 0;
  const weatherP = [], marks = [], prints = [], smoke = [], motes = [], birds = [];
  let birdT = 12;
  const BLEND = !!(window.CSS && CSS.supports && CSS.supports('mix-blend-mode', 'multiply'));
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sstep = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function ih(a, b, c) { let n = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }

  R.init = function () {
    const $ = (id) => document.getElementById(id);
    cv = $('cv'); g = ga = cv.getContext('2d');
    cf = $('cf'); gb = cf.getContext('2d'); pv = $('pv'); pg = pv.getContext('2d');
    lm = $('lm'); lg = lm.getContext('2d');
    gl = $('gl'); hg = gl.getContext('2d');
    ov = $('ov'); og = ov.getContext('2d');
    shC = G.mk(4, 4); sg = shC.getContext('2d'); vig = G.mk(4, 4);
    ground = G.mk(W.MW * T, W.MH * T); gg = ground.getContext('2d');
    if (!BLEND) lm.style.display = gl.style.display = 'none';
    window.addEventListener('resize', resize); resize();
    R.setSeason(S.t.season);
  };
  const HDK = 2;
  function resize() {
    // 缩放：手机竖屏大约横着看到 10 格、电脑大约 20 格；按设备像素取整，像素点才不会糊
    const w = window.innerWidth, h = window.innerHeight, dp = window.devicePixelRatio || 1, want = Math.max(2, Math.min(6, Math.sqrt(w * h) / 240));
    const z = (R.zoom = Math.max(HDK, Math.round((want * dp) / HDK) * HDK) / dp); R.dp = dp; // 屏幕像素正好是画布像素的整数倍：像素点大小一致，不发糊
    vw = Math.ceil(w / z); vh = Math.ceil(h / z); R.vw = vw; R.vh = vh;
    for (const c of [cv, cf]) { c.width = (vw + 1) * HDK; c.height = (vh + 1) * HDK; c.style.width = (vw + 1) * z + 'px'; c.style.height = (vh + 1) * z + 'px'; }
    shC.width = Math.ceil((vw + 1) / 2); shC.height = Math.ceil((vh + 1) / 2); /* 影子画在半分辨率上，放大时被抹柔 */ pv.width = 64 * HDK; pv.height = 72 * HDK; pv.style.width = 64 * z + 'px'; pv.style.height = 72 * z + 'px';
    for (const c of [lm, gl]) { c.width = vw; c.height = vh; c.style.width = vw * z + 'px'; c.style.height = vh * z + 'px'; }
    vig.width = vw; vig.height = vh;
    const vg = vig.getContext('2d'), gr = vg.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.34, vw / 2, vh / 2, Math.hypot(vw, vh) * 0.56);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgb(188,182,210)'); vg.fillStyle = gr; vg.fillRect(0, 0, vw, vh);
    dpr = Math.min(3, window.devicePixelRatio || 1); // 文字按屏幕实际像素画，三倍屏也清楚
    ov.width = w * dpr; ov.height = h * dpr; ov.style.width = w + 'px'; ov.style.height = h + 'px';
    for (const x of [ga, gb, pg]) { x.setTransform(HDK, 0, 0, HDK, 0, 0); x.imageSmoothingEnabled = false; } // 主画面按 2 倍精度存，角色的细像素才画得出来
    weatherP.length = 0; motes.length = 0; first = true;
  }
  R.setSeason = function (s) { R.season = s; G.buildTiles(s); texCache = null; groundRect(0, 0, W.MW, W.MH); prints.length = 0; };
  R.redrawTile = function (x, y) { groundRect(x - 1, y - 1, x + 2, y + 2); };
  R.bolt = function () { flash = 1; flash2 = 0.14; }; // 一道闪电
  let ping = null, lastFancy = null;
  R.ping = function (x, y) { ping = { x, y, t: 0 }; }; // 点击位置的小圈
  R.shake = function (n) { if (R.fancy) shakeT = Math.max(shakeT, n); };
  // 打击感：画面朝打击的方向顿一下再弹回来；重击时镜头猛地推近一点
  R.kick = function (dx, dy) { if (!R.fancy) return; kickX = clamp(kickX + dx, -7, 7); kickY = clamp(kickY + dy, -6, 6); };
  R.punch = function (n) { if (R.fancy) punchK = Math.min(0.12, Math.max(punchK, n)); };
  /* 沙滩和雪地上的脚印 */
  R.step = function (x, y, dir, side) {
    if (S.room.interior) return;
    const q = W.gAt(S.room, Math.floor(x), Math.floor(y)), snow = R.season === 3 && q === Gd.GRASS;
    if (q !== Gd.SAND && !snow) return;
    prints.push({ x: Math.round(x * T), y: Math.round(y * T), t: 0, snow, h: dir === 1 || dir === 2, s: side });
    if (prints.length > 40) prints.shift();
  };
  const NAME = { [Gd.SAND]: 'sand', [Gd.GRASS]: 'grass', [Gd.PATH]: 'path', [Gd.BRIDGE]: 'bridge', [Gd.PLAZA]: 'plaza', [Gd.SOIL]: 'soil', [Gd.PAVE]: 'pave' };
  const isFence = (x, y, t) => { const q = W.objAt(S.room, x, y, t); return !!q && q.k === 'f' && q.v === 'f_fence'; };
  const fenceMask = (x, y, t) => (isFence(x - 1, y, t) ? 1 : 0) | (isFence(x + 1, y, t) ? 2 : 0) | (isFence(x, y - 1, t) ? 4 : 0) | (isFence(x, y + 1, t) ? 8 : 0);
  /* ---------- 地面 ----------
     天然地面（海、沙滩、草地、土路）逐像素混合：边界按四个格子中心双线性插值再加一点噪声，
     所以海岸是圆润弯曲的，带浪花和浅水；草地边缘有深一点的描边和投在沙上的影子；
     草地有大块的深浅变化、小草丛和小花。农田、广场、石砖、木桥这些人造地块整格画在上面。 */
  const CLS = (t) => (t <= 2 || t === Gd.BRIDGE || t === Gd.VOID ? 0 : t === Gd.SAND ? 1 : t === Gd.PATH ? 3 : 2);
  const CRISP = { [Gd.SOIL]: 1, [Gd.PLAZA]: 1, [Gd.PAVE]: 1, [Gd.BRIDGE]: 1 };
  const ih32 = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smo = (f) => f * f * (3 - 2 * f);
  function vnoise(x, y, sc, seed) { const gx = x / sc, gy = y / sc, i = Math.floor(gx), j = Math.floor(gy), fx = smo(gx - i), fy = smo(gy - j); const a = ih32(i, j, seed), b = ih32(i + 1, j, seed), c = ih32(i, j + 1, seed), d = ih32(i + 1, j + 1, seed); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  const relics = [];
  let texCache = null, shoreL = null, shoreT = null, shoreW = 0, waveC = null, wg = null, waveImg = null, wave32 = null;
  function texData() {
    if (texCache) return texCache;
    const get = (c) => c.getContext('2d').getImageData(0, 0, 16, 16).data;
    texCache = { 1: G.tiles.sand.map(get), 2: G.tiles.grass.map(get), 3: G.tiles.path.map(get) };
    return texCache;
  }
  const hexRGB = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function groundRect(x0, y0, x1, y1) {
    const r = S.island; if (!r) return;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(r.W, x1); y1 = Math.min(r.H, y1); if (x1 <= x0 || y1 <= y0) return;
    const MWt = r.W, MHt = r.H, cl = new Uint8Array((x1 - x0 + 2) * (y1 - y0 + 2) + 64);
    // 海浪要用的「离岸程度」：每个靠海的像素记一个 0~1 的值（0 = 深水，0.5 = 水边线，1 = 干沙）
    if (!shoreL || shoreW !== MWt * T || shoreL.length !== MWt * T * MHt * T) { shoreW = MWt * T; shoreL = new Uint8Array(MWt * T * MHt * T); shoreT = new Uint8Array(MWt * MHt); }
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) shoreT[j * MWt + i] = 0;
    const cls = (x, y) => CLS(W.gAt(r, Math.max(0, Math.min(MWt - 1, x)), Math.max(0, Math.min(MHt - 1, y))));
    // 水离岸多远（格），用来给深海加深颜色
    const depth = (x, y) => { if (cls(x, y) !== 0) return 0; for (let d = 1; d <= 5; d++) for (let k = -d; k <= d; k++) { if (cls(x + k, y - d) || cls(x + k, y + d) || cls(x - d, y + k) || cls(x + d, y + k)) return d; } return 6; };
    const tx = texData(), season = R.season, pal = G.PAL[season], rim = hexRGB(G.mixH(G.shade(pal.g[1], 0.74), '#2a4a70', 0.16)), gLt = hexRGB(G.mixH(pal.g[0], pal.g[2], 0.5)), gLt2 = hexRGB(pal.g[2]), gDk = hexRGB(G.mixH(pal.g[0], pal.g[1], 0.55)), gDk2 = hexRGB(pal.g[1]);
    const bx = (x1 - x0) * T, by = (y1 - y0) * T, img = gg.createImageData(bx, by), D = img.data, win = new Uint8Array(bx * by);
    // 每个格子的类别、深度（多取一圈）
    const W2 = x1 - x0 + 2, ctab = new Uint8Array(W2 * (y1 - y0 + 2)), dtab = new Float32Array(W2 * (y1 - y0 + 2));
    for (let j = y0 - 1; j <= y1; j++) for (let i = x0 - 1; i <= x1; i++) { const k = (j - y0 + 1) * W2 + (i - x0 + 1); ctab[k] = cls(i, j); dtab[k] = depth(i, j); }
    const sc = [0, 0, 0, 0];
    for (let py = y0 * T; py < y1 * T; py++) {
      const gy = (py + 0.5) / T - 0.5, j0 = Math.floor(gy), sy = smo(gy - j0);
      for (let px = x0 * T; px < x1 * T; px++) {
        const gx = (px + 0.5) / T - 0.5, i0 = Math.floor(gx), sx = smo(gx - i0);
        const kA = (j0 - y0 + 1) * W2 + (i0 - x0 + 1), kB = kA + 1, kC = kA + W2, kD = kC + 1;
        const cA = ctab[kA], cB = ctab[kB], cC = ctab[kC], cD = ctab[kD];
        const wA = (1 - sx) * (1 - sy), wB = sx * (1 - sy), wC = (1 - sx) * sy, wD = sx * sy;
        let best = cA, second = cA, margin = 1, wWater = 0, wGrassUp = 0;
        if (cA !== cB || cA !== cC || cA !== cD) {
          sc[0] = sc[1] = sc[2] = sc[3] = 0; sc[cA] += wA; sc[cB] += wB; sc[cC] += wC; sc[cD] += wD;
          wWater = sc[0];
          const n1 = (vnoise(px, py, 5, 11) - 0.5) * 0.34, n2 = (vnoise(px, py, 4, 23) - 0.5) * 0.3, n3 = (vnoise(px, py, 4, 37) - 0.5) * 0.24;
          if (sc[1]) sc[1] += n1; if (sc[2]) sc[2] += n2 + 0.03; if (sc[3]) sc[3] += n3;
          let b = -9, s2 = -9; for (let c = 0; c < 4; c++) { const v = sc[c]; if (v === 0 && c !== cA && c !== cB && c !== cC && c !== cD) continue; if (v > b) { s2 = b; second = best; b = v; best = c; } else if (v > s2) { s2 = v; second = c; } }
          margin = b - s2;
          wGrassUp = (cA === 2 ? 1 - sx : 0) + (cB === 2 ? sx : 0);
        } else wWater = cA === 0 ? 1 : 0;
        const o = ((py - y0 * T) * bx + (px - x0 * T)) * 4; win[o >> 2] = best;
        { const l = 1 - wWater, si = py * shoreW + px; if ((best === 0 || best === 1) && l > 0.03 && l < 0.9) { shoreL[si] = 1 + Math.round(l * 250); shoreT[(py >> 4) * MWt + (px >> 4)] = 1; } else shoreL[si] = 0; }
        if (best === 0) {
          const land = 1 - wWater, dp = dtab[kA] * wA + dtab[kB] * wB + dtab[kC] * wC + dtab[kD] * wD;
          if (land > 0.02 && margin < 0.085) { D[o] = 255; D[o + 1] = 255; D[o + 2] = 248; D[o + 3] = 240; } // 贴岸的一圈白沫
          else if (land > 0.3) { D[o] = 176; D[o + 1] = 240; D[o + 2] = 232; D[o + 3] = 168; } // 浅水：两层平涂的色带
          else if (land > 0.13) { D[o] = 150; D[o + 1] = 228; D[o + 2] = 232; D[o + 3] = 92; }
          else { const dn = dp + (vnoise(px, py, 22, 41) - 0.5) * 1.6, a = dn > 4.6 ? 0.3 : dn > 2.9 ? 0.15 : 0; D[o] = 20; D[o + 1] = 50; D[o + 2] = 128; D[o + 3] = a * 255; } // 深水：一圈一圈加深
          continue;
        }
        const tv = (((px >> 4) * 7 + (py >> 4) * 13) % 4), tp = tx[best][tv], ti = ((py & 15) * 16 + (px & 15)) * 4;
        let R0 = tp[ti], G0 = tp[ti + 1], B0 = tp[ti + 2], f = 1;
        if (best === 2) { // 草：大块深浅、边缘描边
          const n = vnoise(px, py, 46, 5) * 0.66 + vnoise(px, py, 15, 9) * 0.34 + (ih32(px, py, 3) - 0.5) * 0.012;
          if (n > 0.585) { R0 = gLt[0]; G0 = gLt[1]; B0 = gLt[2]; if (n > 0.69) { R0 = gLt2[0]; G0 = gLt2[1]; B0 = gLt2[2]; } }
          else if (n < 0.415) { R0 = gDk[0]; G0 = gDk[1]; B0 = gDk[2]; if (n < 0.31) { R0 = gDk2[0]; G0 = gDk2[1]; B0 = gDk2[2]; } }
          if (second !== 2 && margin < 0.07) { R0 = rim[0]; G0 = rim[1]; B0 = rim[2]; f = 1; }
        } else if (best === 1) { // 沙：靠海的地方是湿的；草地下沿投一点影子
          if (wWater > 0.12) { const k = Math.min(1, (wWater - 0.12) / 0.34); f = 1 - 0.2 * k; B0 += 6 * k; }
          if (second === 2 && margin < 0.13 && wGrassUp > 0.3) f *= 0.84;
        } else { // 土路
          if (second === 2 && margin < 0.06) f = 0.86;
          else if (second === 2 && margin < 0.13 && wGrassUp > 0.3) f = 0.9;
        }
        D[o] = Math.min(255, R0 * f); D[o + 1] = Math.min(255, G0 * f); D[o + 2] = Math.min(255, B0 * f); D[o + 3] = 255;
      }
    }
    // 草地上的小草丛和小花（只画在内部，不压边）
    if (season < 3) {
      const FL = [[255, 255, 240], [255, 226, 90], [246, 150, 186], [170, 196, 255]], dk = hexRGB(G.mixH(G.shade(pal.g[1], 0.8), '#2a4a70', 0.12)), lt = hexRGB(G.shade(pal.g[2], 1.05));
      const put = (x, y, c) => { if (x < 0 || y < 0 || x >= bx || y >= by || win[y * bx + x] !== 2) return; const o = (y * bx + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; };
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        if (W.gAt(r, i, j) !== Gd.GRASS) continue;
        const lx = (i - x0) * T, ly = (j - y0) * T, h1 = ih32(i, j, 71), h2 = ih32(i, j, 72);
        const ok = (x, y) => win[(ly + y) * bx + lx + x] === 2 && win[(ly + y) * bx + lx + x + 2] === 2 && win[(ly + y + 2) * bx + lx + x] === 2;
        // 草丛成片长：三根草叶，尖上亮一点
        if (h1 < (vnoise(i, j, 5, 81) > 0.52 ? 0.38 : 0.07)) { const x = 2 + Math.floor(ih32(i, j, 73) * 9), y = 3 + Math.floor(ih32(i, j, 74) * 9); if (ok(x, y) && ok(x + 2, y)) { for (const [dx, dy] of [[0, 1], [0, 2], [1, 2], [2, 0], [2, 1], [2, 2], [3, 2], [4, 1], [4, 2]]) put(lx + x + dx, ly + y + dy, dk); put(lx + x + 1, ly + y + 1, lt); put(lx + x + 3, ly + y, lt); } }
        // 小花也成片开：一片花甸里是同一种颜色
        const mead = vnoise(i, j, 6, 83) > 0.7;
        if (h2 < (mead ? 0.46 : 0.02)) { const x = 3 + Math.floor(ih32(i, j, 75) * 9), y = 3 + Math.floor(ih32(i, j, 76) * 9), c = FL[mead ? Math.floor(ih32(Math.round(i / 9), Math.round(j / 9), 77) * 4) : Math.floor(ih32(i, j, 77) * 4)]; if (ok(x - 1, y - 1)) { put(lx + x, ly + y - 1, c); put(lx + x - 1, ly + y, c); put(lx + x + 1, ly + y, c); put(lx + x, ly + y + 1, c); put(lx + x, ly + y, [250, 200, 60]); put(lx + x, ly + y + 2, dk); } }
      }
    }
    // 沙滩上的细节：风吹出的沙纹、亮一点的沙粒、偶尔一小片贝壳碎；草地上再加几丛三叶草
    {
      const putS = (x, y, k, want) => { if (x < 0 || y < 0 || x >= bx || y >= by || win[y * bx + x] !== want) return; const o = (y * bx + x) * 4; D[o] = Math.min(255, D[o] * k); D[o + 1] = Math.min(255, D[o + 1] * k); D[o + 2] = Math.min(255, D[o + 2] * k); };
      const putC = (x, y, c, want) => { if (x < 0 || y < 0 || x >= bx || y >= by || win[y * bx + x] !== want) return; const o = (y * bx + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; };
      const dry = (x, y) => { const si = (y0 * T + y) * shoreW + x0 * T + x; return !shoreL[si] || shoreL[si] > 225; };
      const clov = hexRGB(G.shade(pal.g[2], 1.08)), clovD = hexRGB(G.shade(pal.g[1], 0.86));
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        const q = W.gAt(r, i, j), lx = (i - x0) * T, ly = (j - y0) * T, h = ih32(i, j, 91);
        if (q === Gd.SAND) {
          if (h < 0.26) { // 沙纹：一道浅浅的弧，下沿带一点阴影
            const x = lx + 2 + Math.floor(ih32(i, j, 92) * 7), y = ly + 3 + Math.floor(ih32(i, j, 93) * 10), n = 4 + Math.floor(ih32(i, j, 94) * 4);
            for (let k = 0; k < n; k++) { const yy = y + (k === 0 || k === n - 1 ? 1 : 0); if (dry(x + k, yy)) { putS(x + k, yy, 1.07, 1); putS(x + k, yy + 1, 0.93, 1); } }
          }
          if (h > 0.55) { const x = lx + Math.floor(ih32(i, j, 95) * 16), y = ly + Math.floor(ih32(i, j, 99) * 16); if (dry(x, y)) putS(x, y, 0.9, 1); }
          if (h > 0.93) { const x = lx + 4 + Math.floor(ih32(i, j, 103) * 8), y = ly + 4 + Math.floor(ih32(i, j, 104) * 8); if (dry(x, y) && dry(x + 1, y + 1)) { const c = ih32(i, j, 105) < 0.5 ? [250, 214, 214] : [255, 246, 232]; putC(x, y, c, 1); putC(x + 1, y, c, 1); putC(x, y + 1, [214, 170, 150], 1); } }
        } else if (q === Gd.GRASS && season < 3 && h > 0.975) { // 三叶草：三片小圆叶
          const x = lx + 3 + Math.floor(ih32(i, j, 106) * 8), y = ly + 3 + Math.floor(ih32(i, j, 107) * 8);
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [3, 1], [4, 1], [3, 2], [4, 2], [1, 3], [2, 3], [1, 4], [2, 4]]) putC(x + dx, y + dy, dy === 4 || (dx >= 3 && dy === 2) || (dx <= 1 && dy === 1) ? clovD : clov, 2);
        }
      }
    }
    // 岸边的白沫：紧贴陆地的那一圈水是实心的白线，再往外一圈半透明（不再是断断续续的虚线）
    {
      const land = (x, y) => x >= 0 && y >= 0 && x < bx && y < by && win[y * bx + x] !== 0;
      for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) {
        if (win[y * bx + x] !== 0) continue; const o = (y * bx + x) * 4;
        if (land(x - 1, y) || land(x + 1, y) || land(x, y - 1) || land(x, y + 1)) { D[o] = 255; D[o + 1] = 255; D[o + 2] = 248; D[o + 3] = 244; }
        else if (land(x - 2, y) || land(x + 2, y) || land(x, y - 2) || land(x, y + 2) || land(x - 1, y - 1) || land(x + 1, y - 1) || land(x - 1, y + 1) || land(x + 1, y + 1)) { D[o] = 214; D[o + 1] = 246; D[o + 2] = 244; D[o + 3] = 190; }
      }
    }
    // 草地的描边补成连续的：紧挨着沙或水的那一圈草都压深
    {
      const edge = (x, y) => { if (x < 0 || y < 0 || x >= bx || y >= by) return false; const q = win[y * bx + x]; return q === 0 || q === 1; };
      for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) { if (win[y * bx + x] !== 2 || !(edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1))) continue; const o = (y * bx + x) * 4; D[o] = rim[0]; D[o + 1] = rim[1]; D[o + 2] = rim[2]; }
    }
    // 岛上的来历：草里偶尔露出半埋的符文石板（古文明）和一小簇外星水晶（坠落的飞船）
    {
      for (let k = relics.length - 1; k >= 0; k--) { const q = relics[k]; if (q[0] >= x0 && q[0] < x1 && q[1] >= y0 && q[1] < y1) relics.splice(k, 1); }
      const SLAB = ['.ooooo.', 'oLLLLLo', 'oMcMcMo', 'oMMcMMo', 'oDDDDDo', '.ooooo.'], CRY = ['..o...', '.oLo..', '.oLMo.', 'oLMMo.', 'oMMDoo', 'oMDoLo', '.ooMDo', '..ooo.'];
      const SC = { o: [74, 58, 92], L: [222, 216, 234], M: [182, 174, 204], D: [138, 128, 166], c: [122, 240, 224] }, CC = { o: [86, 50, 120], L: [246, 220, 255], M: [206, 150, 244], D: [150, 96, 204] };
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
        if (W.gAt(r, i, j) !== Gd.GRASS) continue; const h = ih32(i, j, 131); if (h > 0.011) continue;
        const art = h < 0.006 ? SLAB : CRY, col = art === SLAB ? SC : CC, lx = (i - x0) * T + 4, ly = (j - y0) * T + 5;
        let fits = true; for (const [dx, dy] of [[0, 0], [7, 0], [0, 8], [7, 8]]) { const x = lx + dx, y = ly + dy; if (x < 0 || y < 0 || x >= bx || y >= by || win[y * bx + x] !== 2) fits = false; }
        if (!fits) continue;
        relics.push([i, j, art === SLAB ? 0 : 1]);
        for (let y = 0; y < art.length; y++) for (let x = 0; x < art[y].length; x++) { const ch = art[y][x]; if (ch === '.') continue; const c = col[ch], o = ((ly + y) * bx + lx + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255; }
      }
    }
    gg.clearRect(x0 * T, y0 * T, bx, by); gg.putImageData(img, x0 * T, y0 * T);
    // 人造地块：整格画上去
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = W.gAt(r, x, y); if (CRISP[t]) crispTile(r, x, y, t); }
  }
  function crispTile(r, x, y, t) {
    const px = x * T, py = y * T;
    gg.drawImage(G.tiles[NAME[t]][(x * 7 + y * 13) % 4], px, py);
    if (t === Gd.SOIL) {
      gg.fillStyle = '#6e4428';
      const n = (dx, dy) => { const q = W.gAt(r, x + dx, y + dy); return q !== t && !W.isWater(q); };
      if (n(0, -1)) gg.fillRect(px, py, T, 1); if (n(-1, 0)) gg.fillRect(px, py, 1, T); if (n(1, 0)) gg.fillRect(px + 15, py, 1, T); if (n(0, 1)) gg.fillRect(px, py + 15, T, 1);
    }
    if (t === Gd.PAVE || t === Gd.PLAZA) { gg.fillStyle = 'rgba(60,50,40,0.25)'; if (CLS(W.gAt(r, x, y + 1)) && !CRISP[W.gAt(r, x, y + 1)]) gg.fillRect(px, py + 15, T, 1); }
    if (t === Gd.BRIDGE) {
      gg.fillStyle = '#7a4a20'; if (W.isWater(W.gAt(r, x, y - 1))) gg.fillRect(px, py, T, 2); if (W.isWater(W.gAt(r, x, y + 1))) gg.fillRect(px, py + 14, T, 2);
      if (W.isWater(W.gAt(r, x - 1, y))) { gg.fillRect(px, py, 2, T); gg.fillStyle = '#5a3618'; gg.fillRect(px, py + 5, 3, 4); gg.fillStyle = '#7a4a20'; }
      if (W.isWater(W.gAt(r, x + 1, y))) { gg.fillRect(px + 14, py, 2, T); gg.fillStyle = '#5a3618'; gg.fillRect(px + 13, py + 5, 3, 4); }
      if (W.isWater(W.gAt(r, x, y + 1))) { gg.fillStyle = 'rgba(10,40,90,0.3)'; gg.fillRect(px, py + 16, T, 3); }
    }
  }

  /* ---------- 天色 / 太阳 ---------- */
  // 一天里环境光的颜色（正片叠底到画面上）
  const SKY = [[0, .27, .34, .64], [4.4, .27, .34, .64], [5.3, .56, .50, .72], [6.1, 1, .82, .74], [7.3, 1, .93, .84], [9, 1, .99, .96], [15.5, 1, 1, .97],
    [17, 1, .92, .76], [18.1, 1, .74, .60], [19, .70, .52, .72], [20, .40, .40, .70], [21, .27, .34, .64], [24, .27, .34, .64]];
  function skyAt(h) {
    let i = 1; while (i < SKY.length - 1 && SKY[i][0] <= h) i++;
    const a = SKY[i - 1], b = SKY[i], k = sstep(a[0], b[0], h);
    return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
  }
  // 影子的方向、长度、浓度：早上朝西拉长，中午最短，傍晚朝东；夜里是淡淡的月影
  function sunAt(h) {
    const k = (h - 5.4) / 13.4, wf = 1 - 0.55 * cloudK - 0.8 * rainK - 0.5 * snowK;
    let dx, L, a;
    if (k > 0 && k < 1) { const el = Math.sin(PI * k); dx = -Math.cos(PI * k); L = 0.28 + 2.3 * Math.pow(1 - el, 1.6); a = 0.27 * sstep(0, 0.22, el); }
    else { dx = 0.5; L = 0.7; a = 0.13 * S.dark; }
    const n = Math.hypot(dx, 0.32);
    return { ux: dx / n, uy: 0.32 / n, L, a: a * wf, day: k > 0 && k < 1 ? Math.sin(PI * k) : 0, east: dx < 0 };
  }

  /* ---------- 光斑贴图缓存 ---------- */
  const spr = {};
  const mixW = (c, k) => c.split(',').map((v) => Math.round(+v + (255 - v) * k)).join(',');
  function radial(key, stops) {
    if (spr[key]) return spr[key];
    const c = G.mk(96, 96), x = c.getContext('2d'), gr = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr; x.fillRect(0, 0, 96, 96);
    return (spr[key] = c);
  }
  const pool = (c) => radial('p' + c, [[0, `rgba(${mixW(c, 0.65)},1)`], [0.28, `rgba(${mixW(c, 0.3)},0.74)`], [0.6, `rgba(${c},0.3)`], [1, `rgba(${c},0)`]]);
  const halo = (c) => radial('h' + c, [[0, `rgba(${mixW(c, 0.75)},1)`], [0.22, `rgba(${c},0.5)`], [0.6, `rgba(${c},0.13)`], [1, `rgba(${c},0)`]]);
  const cloudSpr = () => radial('cloud', [[0, 'rgb(150,160,198)'], [0.5, 'rgb(186,194,222)'], [1, 'rgb(255,255,255)']]);
  const WARM = '255,206,138', WHITE = '255,238,205', BLOOM = '255,160,80';
  // 居民这一帧摆什么姿势：走路 8 帧、站着呼吸、跳一下；战斗/招牌动作由 crew.js 决定
  function npcFrame(n, st, sd) {
    const rg = n.frames.rig, ov = BI.C && BI.C.npcPose ? BI.C.npcPose(n, clock) : null, ph = n.i * 0.37;
    if (ov) return rg.fr(ov.d != null ? ov.d : st.dir, ov.p, ov.i || 0, ov.f);
    if (n.hopT > 0) return rg.fr(st.dir, 'hop', 1);
    if (st.moving) return rg.fr(st.dir, 'walk', Math.floor((clock + ph) * 19.5) % 12);
    return rg.fr(st.dir, 'idle', Math.floor((clock + ph) * 2.6) % 4, blinkNow(n.i * 7 + sd) && st.dir !== 3 ? 'b' : null);
  }
  // 主角这一帧的姿势
  function meFrame(m) {
    const rg = S.meFrames.rig, Z = BI.Z, act = m.act, ps = Z && Z.pose && Z.pose(), shot = Z && Z.shot && Z.shot(), down = Z && Z.down && Z.down(), hurt = Z && Z.hurtT ? Z.hurtT() : 0;
    if (ps) return rg.fr(ps.dir != null ? ps.dir : m.dir, 'cheer', Math.floor(clock * 8) % 2);
    if (down) return rg.fr(m.dir === 3 ? 0 : m.dir, 'down', 0);
    if (S.hold || S.carry) return m.moving ? rg.fr(m.dir, 'carry', Math.floor(m.walkT * 24) % 12) : rg.fr(m.dir, 'hold', Math.floor(clock * 2.5) % 2);
    if (act && act.spin) { const k = act.t / act.dur; return rg.fr([m.dir, [1, 3, 2, 0][m.dir] , [3, 2, 0, 1][m.dir], [2, 0, 1, 3][m.dir]][Math.floor(k * 4) % 4], 'swing', 1); } // 旋风：原地转一圈
    if (act && (act.k === 'swing' || act.k === 'cast')) { const k = act.t / act.dur; return rg.fr(m.dir, act.k, act.alt === 1 ? (k < 0.3 ? 2 : 1) : k < 0.2 ? 0 : k < 0.62 ? 1 : 2); }
    if (hurt > 0.12) return rg.fr(m.dir, 'hurt', Math.floor(clock * 14) % 2);
    if (S.fishing) return rg.fr(m.dir, 'fish', 0);
    if (shot) return rg.fr(m.moving ? m.dir : shot.dir, 'shoot', shot.k < 0.4 ? 1 : 0);
    if (m.moving) return rg.fr(m.dir, m.run > 1.1 ? 'run' : 'walk', Math.floor(m.walkT * 24) % 12);
    return rg.fr(m.dir, 'idle', Math.floor(clock * 2.6) % 4, blinkNow(0) && m.dir !== 3 ? 'b' : null);
  }
  const ghosts = []; let ghostT = 0;
  // 站在草地上：脚边几根草叶盖住鞋子，跟着风轻轻晃；站在水边：水里有个倒影
  function feet(x, y, seed, fr, mv) {
    const q = W.gAt(S.room, Math.floor(x), Math.floor(y));
    if (q === Gd.GRASS && R.season < 3 && !S.room.interior) list.push({ z: y * T + 0.4, fn: (g, cx, cy) => {
      const X = Math.round(x * T - cx), Y = Math.round(y * T - cy) + 1, w = Math.sin(clock * 2.2 + seed) * 0.8;
      const C = R.season === 2 ? ['#b8a040', '#8a7a30'] : ['#6ab84a', '#3f8a3a'];
      for (let i = 0; i < 5; i++) { const ox = [-5, -2, 1, 4, 6][i] + ((seed * 7 + i * 3) % 2), h = [3, 4, 2, 4, 3][i] - (mv ? 1 : 0), tip = Math.round(w * (i % 2 ? 1 : -1)); g.fillStyle = C[i % 2]; g.fillRect(X + ox, Y - h + 1, 1, h - 1); g.fillRect(X + ox + tip, Y - h, 1, 1); }
    } });
    if (fr && W.isWater(W.gAt(S.room, Math.floor(x), Math.floor(y + 0.9)))) list.push({ z: -1e7, fn: (g, cx, cy) => { // 倒影：上下翻转、发蓝、一晃一晃
      const X = Math.round(x * T - cx) - 16, Y = Math.round(y * T - cy) + 2, wob = Math.round(Math.sin(clock * 3 + seed) * 0.7);
      g.save(); g.globalAlpha = 0.32; g.translate(X + wob, Y); g.scale(1, -0.8); g.drawImage(wtint(fr), 0, -44, 32, 44); g.restore(); g.globalAlpha = 1;
    } });
  }
  const tintOf = (col) => { const m = new WeakMap(); return (s) => { let c = m.get(s); if (!c) { c = G.mk(s.width, s.height); const g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = col; g.fillRect(0, 0, s.width, s.height); c.hd = s.hd; m.set(s, c); } return c; }; };
  const tint = tintOf('rgba(120,240,255,0.78)'), wtint = tintOf('rgba(70,130,200,0.5)');
  const blinkNow = (seed) => { const per = 3100 + ((seed * 53) % 7) * 420; return (performance.now() + seed * 977) % per < 110; };
  const FLIGHT = { f_torch: ['255,160,70', 0.12], f_fire: ['255,160,70', 0.1], f_lantern: ['255,200,120', 0.03], f_lamp: [WARM, 0], f_mushlamp: ['255,150,190', 0.02], f_pumpkinlamp: ['255,150,50', 0.07], f_tank: ['110,205,255', 0.03], f_goldstatue: ['255,220,110', 0], f_trophy: ['255,220,110', 0], f_tv: ['140,180,255', 0.22] };

  /* ---------- 主绘制 ---------- */
  const list = [];
  const push = (s, x, y, z, a, sx, sw, cut) => list.push({ s, x, y, z, a, sx, sw, cut });
  R.draw = function (dt) {
    clock += dt;
    if (R.fancy !== lastFancy) { lastFancy = R.fancy; document.body.classList.toggle('nofx', !R.fancy); }
    const m = S.me, room = S.room, t = S.t, in_ = room.interior, fancy = R.fancy, z = R.zoom;
    const RW = room.W * T, RH = room.H * T, VW = vw + 1, VH = vh + 1;
    // 镜头：平滑跟随 + 震动；整数部分用于绘制，小数部分交给 CSS
    // 镜头往跑的方向多看一点（冲刺时不追，免得镜头甩）；慢慢跟上，不会一跑一停就晃
    { const k = 1 - Math.exp(-dt * 3.2), lx = m.dash ? lookX : clamp((m.vx || 0) * T * 0.16, -18, 18), ly = m.dash ? lookY : clamp((m.vy || 0) * T * 0.12, -12, 12); lookX += (lx - lookX) * k; lookY += (ly - lookY) * k; }
    let tx = m.x * T - vw / 2 + (in_ ? 0 : lookX), ty = (m.y - 0.6) * T - vh / 2 + (in_ ? 0 : lookY);
    if (in_) { tx = RW <= vw - 32 ? (RW - vw) / 2 : clamp(tx, -16, RW - vw + 16); ty = RH + 48 <= vh ? (RH - 24 - vh) / 2 : clamp(ty, -40, RH - vh + 24); }
    else { tx = clamp(tx, 0, RW - vw); ty = clamp(ty, 0, RH - vh); }
    if (first || camRoom !== room || Math.abs(tx - camX) > 110 || Math.abs(ty - camY) > 110 || S.fade > 0.95) { camX = tx; camY = ty; if (camRoom !== room) { marks.length = 0; smoke.length = 0; } camRoom = room; }
    else { const k = 1 - Math.exp(-dt * 11); camX += (tx - camX) * k; camY += (ty - camY) * k; }
    let fxc = camX, fyc = camY;
    if (shakeT > 0.08) { fxc += Math.sin(clock * 91) * shakeT; fyc += Math.cos(clock * 73) * shakeT * 0.7; shakeT *= Math.exp(-dt * 13); } else shakeT = 0;
    if (kickX || kickY) { fxc -= kickX; fyc -= kickY; const kd = Math.exp(-dt * 17); kickX *= kd; kickY *= kd; if (Math.abs(kickX) + Math.abs(kickY) < 0.05) kickX = kickY = 0; }
    const cx = Math.floor(fxc), cy = Math.floor(fyc);
    const snap = (v) => Math.round(v * R.dp) / R.dp; // 对齐到屏幕像素，画面才不会糊
    cv.style.transform = cf.style.transform = 'translate3d(' + snap(-(fxc - cx) * z) + 'px,' + snap(-(fyc - cy) * z) + 'px,0)';
    pv.style.transform = 'translate3d(' + snap((m.x * T - 32 - fxc) * z) + 'px,' + snap((m.y * T - 56 - fyc) * z) + 'px,0)';
    if (punchK > 0.002) { // 以主角为中心放大一点点
      const sc = ' scale(' + (1 + punchK).toFixed(4) + ')', PX = (m.x * T - fxc) * z, PY = ((m.y - 0.6) * T - fyc) * z, ox = snap(-(fxc - cx) * z), oy = snap(-(fyc - cy) * z);
      cv.style.transformOrigin = cf.style.transformOrigin = (PX - ox) + 'px ' + (PY - oy) + 'px'; cv.style.transform += sc;
      pv.style.transformOrigin = 32 * z + 'px ' + 46 * z + 'px'; pv.style.transform += sc;
      lm.style.transformOrigin = gl.style.transformOrigin = PX + 'px ' + PY + 'px'; lm.style.transform = gl.style.transform = sc;
      punchK *= Math.exp(-dt * 15); punchOn = true;
    } else if (punchOn) { punchOn = false; punchK = 0; lm.style.transform = gl.style.transform = ''; }
    g = ga; gb.clearRect(0, 0, VW, VH);
    R.cx = fxc; R.cy = fyc;
    const x0 = Math.floor(cx / T), y0 = Math.floor(cy / T), x1 = Math.ceil((cx + VW) / T), y1 = Math.ceil((cy + VH) / T);
    // 天气过渡、天色
    const w = S.weather, wk = first ? 1 : Math.min(1, dt * 0.7);
    cloudK += ((w === 'cloud' ? 1 : 0) - cloudK) * wk; rainK += ((w === 'rain' ? 1 : 0) - rainK) * wk; snowK += ((w === 'snow' ? 1 : 0) - snowK) * wk;
    const sun = sunAt(t.hour), dark = S.dark, lightK = sstep(0.1, in_ ? 0.6 : 0.75, dark);
    let amb = skyAt(t.hour);
    amb = [amb[0] * (1 - 0.10 * cloudK - 0.27 * rainK - 0.08 * snowK), amb[1] * (1 - 0.08 * cloudK - 0.22 * rainK - 0.05 * snowK), amb[2] * (1 - 0.04 * cloudK - 0.11 * rainK)];
    if (in_) { const lum = 0.86 + 0.14 * (amb[0] + amb[1] + amb[2]) / 3; amb = [lum + (0.50 - lum) * dark, 0.97 * lum + (0.48 - 0.97 * lum) * dark, 0.9 * lum + (0.68 - 0.9 * lum) * dark]; }
    const fl = flash * (in_ ? 0.45 : 0.85);
    if (fl > 0) amb = [amb[0] + (1 - amb[0]) * fl, amb[1] + (1 - amb[1]) * fl, amb[2] + (1 - amb[2]) * fl];
    list.length = 0;
    const lights = [], halos = [], deco = [];
    // 夜里符文石板和外星水晶自己会发一点光（一明一暗地呼吸）
    if (!in_ && lightK > 0.25) for (const q of relics) { if (q[0] < x0 - 1 || q[0] > x1 || q[1] < y0 - 1 || q[1] > y1) continue; const pu = 0.6 + 0.4 * Math.sin(clock * 1.6 + q[0] * 1.3 + q[1]); halos.push([q[0] * T + 8, q[1] * T + 9, 8, q[2] ? '214,160,255' : '122,240,224', lightK * 0.75 * pu, 1]); }
    const windAmp = fancy && !in_ ? 0.85 + rainK * 1.1 + cloudK * 0.25 : 0;
    const wind = (x, y) => { const v = Math.sin(clock * 1.7 + x * 0.83 + y * 0.57) * (0.6 + 0.4 * Math.sin(clock * 0.37 + x * 0.13 + y * 0.07)) * windAmp; return v > 0.5 ? (v > 1.5 ? 2 : 1) : v < -0.5 ? (v < -1.5 ? -2 : -1) : 0; };
    const shadowOn = !in_ && fancy && sun.a > 0.01;
    if (shadowOn) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, shC.width, shC.height); sg.setTransform(0.5, 0, 0, 0.5, 0, 0); sg.fillStyle = '#000'; }
    const cast = (bx, by, hw, hgt) => {
      if (!shadowOn) return;
      const len = hgt * sun.L;
      sg.beginPath(); sg.ellipse(bx - cx + sun.ux * len * 0.5, by - cy + sun.uy * len * 0.3, hw + Math.abs(sun.ux) * len * 0.5, Math.max(1.5, hw * 0.45) + sun.uy * len * 0.25, 0, 0, 7); sg.fill();
    };

    if (in_) {
      g.fillStyle = '#241c2c'; g.fillRect(0, 0, VW, VH);
      const flr = G.floorTile[room.fl], wl = G.wallTile[room.wl];
      if (room.tent) { // 帐篷里：帆布墙、地布，没有窗户，顶上挂一盏小灯
        g.fillStyle = '#efe2c0'; g.fillRect(-cx, -32 - cy, RW, 32); g.fillStyle = '#e2d2aa'; g.fillRect(-cx, -6 - cy, RW, 6);
        g.fillStyle = '#d6c498'; for (let x = 0; x <= room.W; x++) g.fillRect(x * T - cx - (x === room.W ? 1 : 0), -32 - cy, 1, 32);
        g.fillStyle = '#cdb98a'; for (let k = 0; k < 14; k++) { g.fillRect(-cx, -32 - cy + k, 14 - k, 1); g.fillRect(RW - 14 + k - cx, -32 - cy + k, 14 - k, 1); }
        g.fillStyle = '#b9a67a'; g.fillRect(-cx, -cy, RW, RH); g.fillStyle = '#c4b287'; for (let y = 0; y < room.H; y++) for (let x = 0; x < room.W; x++) if ((x + y) % 2) g.fillRect(x * T - cx, y * T - cy, T, T);
        g.fillStyle = '#a8946a'; g.fillRect(2 - cx, 2 - cy, RW - 4, 1); g.fillRect(2 - cx, RH - 3 - cy, RW - 4, 1); g.fillRect(2 - cx, 2 - cy, 1, RH - 4); g.fillRect(RW - 3 - cx, 2 - cy, 1, RH - 4);
        g.fillStyle = '#6a4a28'; g.fillRect(RW / 2 - cx, -32 - cy, 1, 9); g.fillStyle = '#f8d870'; g.fillRect(RW / 2 - 2 - cx, -23 - cy, 5, 6); g.fillStyle = '#6a4a28'; g.fillRect(RW / 2 - 3 - cx, -24 - cy, 7, 1); g.fillRect(RW / 2 - 3 - cx, -17 - cy, 7, 1);
        halos.push([RW / 2, -20, 15, '255,214,130', 0.55, 1]); lights.push([RW / 2, 14, 70, '255,214,130', 0.9, 0.8, 0.01]);
      } else
      for (let x = 0; x < room.W; x++) { g.drawImage(wl, x * T - cx, -32 - cy); for (let y = 0; y < room.H; y++) g.drawImage(flr, x * T - cx, y * T - cy); }
      g.fillStyle = room.tent ? '#8a6a40' : '#5a3a28'; g.fillRect(-3 - cx, -35 - cy, 3, RH + 38); g.fillRect(RW - cx, -35 - cy, 3, RH + 38); g.fillRect(-3 - cx, RH - cy, RW + 6, 3); g.fillRect(-3 - cx, -35 - cy, RW + 6, 3);
      // 墙根的一道阴影，让墙和地板分开
      g.fillStyle = 'rgba(40,24,30,0.22)'; g.fillRect(-cx, -cy, RW, 2); g.fillStyle = 'rgba(40,24,30,0.1)'; g.fillRect(-cx, 2 - cy, RW, 2);
      // 窗户 + 门垫
      const nite = dark > 0.5;
      for (const wx of room.tent ? [] : [1, room.W - 2]) {
        g.fillStyle = '#7a4a20'; g.fillRect(wx * T + 1 - cx, -26 - cy, 14, 14); g.fillStyle = nite ? '#28306a' : '#a8dcf8'; g.fillRect(wx * T + 3 - cx, -24 - cy, 10, 10);
        if (nite) { g.fillStyle = '#f8f4d0'; g.fillRect(wx * T + 5 - cx, -22 - cy, 1, 1); g.fillRect(wx * T + 10 - cx, -18 - cy, 1, 1); } else { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(wx * T + 4 - cx, -23 - cy, 2, 4); }
        g.fillStyle = '#7a4a20'; g.fillRect(wx * T + 7 - cx, -24 - cy, 2, 10);
        halos.push([wx * T + 8, -19, 16, nite ? '150,170,255' : '255,244,210', nite ? 0.5 : 0.28, 1]);
      }
      g.fillStyle = '#c85a4a'; g.fillRect(room.mat.x * T + 1 - cx, room.mat.y * T + 5 - cy, 14, 10); g.fillStyle = '#f0c8a0'; g.fillRect(room.mat.x * T + 3 - cx, room.mat.y * T + 7 - cy, 10, 6);
    } else {
      const fr = Math.floor(clock * 2.2) % 4;
      // 水面闪光：白天是日光，晚上是月光
      const gd = fancy ? (0.055 - 0.035 * cloudK - 0.055 * rainK - 0.03 * snowK) * (1 - dark * 0.55) : 0, gcol = dark > 0.5 ? '#c4d4ff' : sun.day < 0.45 ? '#fff0c0' : '#ffffff';
      const glints = [];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const q = W.gAt(room, x, y);
        if (!W.isWater(q)) continue;
        g.drawImage(G.water[W.WATERKIND[q]][fr], (x & 3) * T, (y & 3) * T, T, T, x * T - cx, y * T - cy, T, T);
        if (gd > 0.004) {
          const v = clock * 1.5 + ih(x, y, 3) * 9, tk = Math.floor(v);
          if (ih(x, y, tk) < gd) glints.push(x * T + 2 + Math.floor(ih(x, y, tk + 50) * 12) - cx, y * T + 3 + Math.floor(ih(x, y, tk + 90) * 10) - cy, Math.sin((v - tk) * PI), ih(x, y, tk + 7));
        }
      }
      g.fillStyle = gcol;
      for (let i = 0; i < glints.length; i += 4) {
        const a = glints[i + 2]; g.globalAlpha = a * 0.9; g.fillRect(glints[i], glints[i + 1], 1, 1);
        if (glints[i + 3] < 0.45 && a > 0.5) { g.globalAlpha = a * 0.5; g.fillRect(glints[i] - 1, glints[i + 1], 3, 1); if (glints[i + 3] < 0.15) g.fillRect(glints[i], glints[i + 1] - 1, 1, 3); }
      }
      g.globalAlpha = 1;
      // 鱼影
      for (const f of S.fish) {
        const s = G.misc.fish[f.sp.size - 1], wob = Math.sin(clock * 5 + f.ph) * 0.12;
        g.save(); g.globalAlpha = 0.55; g.translate(Math.round(f.x * T - cx), Math.round(f.y * T - cy)); g.rotate(f.a + PI + wob); g.drawImage(s, -s.width / 2, -6); g.restore();
        if (f.sp.shape === 'shark') g.drawImage(G.misc.fin, Math.round(f.x * T - cx) - 4, Math.round(f.y * T - cy) - 9);
      }
      g.drawImage(ground, cx, cy, VW, VH, 0, 0, VW, VH);
      if (fancy) waves(cx, cy, VW, VH, dark);
      groundMarks(dt, cx, cy);
    }
    // 物件
    const lit = dark > 0.45;
    for (let y = y0 - 1; y < y1 + 4; y++) for (let x = x0 - 3; x < x1 + 3; x++) {
      const o = W.objAt(room, x, y, t); if (!o) continue;
      const bx = x * T + 8, by = y * T + 16, i = y * room.S + x;
      let s = null, zz = by;
      switch (o.k) {
        case 'tree': case 'cut': {
          const st = W.treeStage(o, t.gm); s = G.tree(o.v, R.season, st, W.hasFruit(o, t.gm), (x * 7 + y * 13) % 3);
          const k = S.shakes.get(i);
          const sw = k ? Math.round(Math.sin(k * 46) * 2.2 * Math.min(1, k * 5)) : st >= 1 ? wind(x, y) : 0;
          cast(bx, by - 1, st === 3 ? 9 : st === 2 ? 6 : st === 1 ? 4 : st === 0 ? 2 : 5, st === 3 ? 34 : st === 2 ? 22 : st === 1 ? 11 : 4);
          push(s, bx - 16, by - 47, zz, 1, 1, sw, st === 3 ? 30 : st === 2 ? 35 : 41); if (o.g) { list[list.length - 1].sc = 2; cast(bx, by - 1, 16, 60); }
          if (k > 0.2 && o.k === 'tree') { const q = Object.assign({}, list[list.length - 1]); q.s = G.white(s); q.a = Math.min(0.85, (k - 0.2) * 9); q.z += 0.01; list.push(q); } // 刚砍中的一瞬闪白
          continue;
        }
        case 'rock': { s = G.misc.rock; cast(bx, by - 2, 6, 6); if (o.g) { list.push({ s, x: bx - 8, y: by - 16, z: zz, sc: 2 }); continue; }
          const k = S.shakes.get(i); if (k) { const j = Math.round(Math.sin(k * 90) * 1.4); push(s, bx - 8 + j, by - 16, zz); if (k > 0.12) push(G.white(s), bx - 8 + j, by - 16, zz + 0.01, Math.min(0.85, (k - 0.12) * 10)); continue; } break; }
        case 'weed': push(G.misc.weed, bx - 8, by - 16, zz, 1, 1, wind(x, y), 10); continue;
        case 'rub': { const k = S.shakes.get(i), j = k ? Math.round(Math.sin(k * 90) * 1.2) : 0; cast(bx, by - 2, 6, 5); push(G.misc.rub, bx - 8 + j, by - 16, zz); continue; }
        case 'mush': s = G.misc.mush; break;
        case 'twig': push(G.misc.twig, bx - 8, by - 16, by - 15); continue;
        case 'pebble': push(G.misc.stones, bx - 8, by - 16, by - 15); continue;
        case 'fl': push(G.misc.flower[o.v], bx - 8, by - 16, zz, 1, 1, wind(x + 3, y), 9); continue;
        case 'shell': s = G.misc.shell[o.v]; zz = by - 14; push(s, bx - 8, by - 15, zz); continue;
        case 'dig': push(G.misc.dig, bx - 8, by - 16, by - 15, 0.6 + 0.4 * Math.sin(clock * 4)); continue;
        case 'crop': { const st = W.cropStage(o, t.gm); s = G.misc.crop[o.v][st]; push(s, bx - 8, by - 17, zz, 1, 1, st > 0 ? wind(x, y + 2) : 0, 10); if (o.g) list[list.length - 1].sc = 2; if (o.wd === t.day && st < 3) push(null, bx, by, zz + 1, 0, 'wet'); continue; }
        case 'it': { const ic = G.icon(o.v), bob = Math.round(Math.sin(clock * 3 + x) * 1); push(G.misc.shadow, bx - 8, by - 6, by - 15); push(ic, bx - 8, by - 17 + bob, zz - 1); continue; }
        case 'f': {
          if (o.bp != null && BI.BD) { BI.BD.drawSite(o, x, y, list, push); cast(bx, by - 1, 6, 11); continue; }
          const def = D.ITEMS[o.v]; s = o.v === 'f_fence' ? G.fenceJ(fenceMask(x, y, t)) : G.furn[o.v]; if (!s) continue;
          push(s, bx - 8, by - 24, def.flat ? by - 15.5 : zz);
          if (BI.Z && BI.Z.bigAt(i)) list[list.length - 1].sc = 1.5; // 放大手套放大的炮塔
          if (BI.Z && BI.Z.towerFx && BI.Z.isTw(o.v)) BI.Z.towerFx(o, i, bx, by, zz, list, halos, clock); // 炮塔转头、飘雪、光球、火花
          if (!def.flat) cast(bx, by - 1, 6, 11);
          const L = FLIGHT[o.v];
          if (L) { const r = (def.light || 2.6) * T; lights.push([bx, by - 9, r, L[0], 0.95, 0.82, L[1]]); halos.push([bx, by - 15, o.v === 'f_tv' ? 9 : 12, L[0], 0.8, L[1]]); }
          else if (def.light) lights.push([bx, by - 9, def.light * T, WARM, 0.9, 0.82, 0]);
          continue;
        }
        case 'pub': {
          s = G.misc[o.v === 'campfire' ? (Math.floor(clock * 7) % 2 ? 'campfire2' : 'campfire') : W.pubVar(o.v)]; if (!s) continue;
          if (o.v === 'rowboat') { push(s, bx - 10, by - s.height + 3, by); cast(bx + 8, by - 2, 16, 5); continue; }
          push(s, bx - s.width / 2 + (S.shakes.has(i) ? Math.round(Math.sin(clock * 55) * 1.6) : 0), by - s.height, zz);
          if (o.v === 'fenceh' || o.v === 'gate') { cast(bx, by - 1, 8, 10); continue; }
          if (o.v === 'campfire') { lights.push([bx, by - 6, 78, '255,160,70', 1, 0.8, 0.1]); halos.push([bx, by - 10, 13, '255,170,80', 0.9, 0.1], [bx, by - 8, 44, '255,150,60', 0.22, 0.06]); continue; }
          if (o.v === 'stall') { cast(bx, by - 1, 20, 22); if (lit) { lights.push([bx, by - 8, 52, WARM, 0.9, 0.75, 0.01]); halos.push([bx - 12, by - 22, 7, WARM, 0.8, 0.02]); } continue; }
          if (o.v === 'fencev') { cast(bx, by - 1, 2, 13); continue; }
          if (o.v === 'barn') { cast(bx, by - 1, 24, 30); if (lit) { lights.push([bx + 16, by - 10, 46, WARM, 0.9, 0.7, 0.01]); halos.push([bx + 16, by - 14, 11, WARM, 0.75, 0.02]); } continue; }
          if (o.v === 'cave') { cast(bx, by - 1, 22, 16); if (lightK > 0.4) halos.push([bx - 4, by - 9, 2.5, '190,255,120', 0.9, 0.05], [bx + 3, by - 9, 2.5, '190,255,120', 0.9, 0.05]); continue; }
          if (o.v === 'lamp') { if (fancy && lightK > 0.35) deco.push(bx, by - 31, 0); cast(bx, by - 1, 2, 34); lights.push([bx, by - 8, 86, WARM, 1, 0.78, 0.012]); halos.push([bx, by - 31, 15, WARM, 1, 0.02], [bx, by - 31, 40, WARM, 0.3, 0.02], [bx, by - 10, 66, BLOOM, 0.2, 0.01]); }
          else if (o.v === 'fount') { if (fancy) deco.push(bx, by - 27, 1); cast(bx, by - 2, 13, 12); } else cast(bx, by - 1, 7, 9);
          continue;
        }
      }
      if (s) push(s, bx - 8, by - 16, zz);
    }
    if (!in_) {
      smokeT -= dt; const puff = smokeT <= 0 && fancy; if (puff) smokeT = 0.42;
      for (const b of W.BUILD) {
        if (b.x + b.w < x0 - 4 || b.x > x1 + 4 || b.y + b.h < y0 - 2 || b.y - 5 > y1) continue;
        const bx = b.x * T, by = (b.y + b.h) * T;
        let s, home = false;
        const bs = W.bState(b); if (!bs) continue;
        if (bs === 'shop') s = G.shop(lit); else if (bs === 'museum') s = G.museum(lit);
        else if (bs === 'lot') s = G.lot;
        else if (b.owner) { const rc = D.ROOFS[(BI.game.houseDoc().rc || 0) % D.ROOFS.length]; s = bs === 'tent' ? G.tent(rc, lit && !S.inHouse) : G.house(rc, lit && !S.inHouse); }
        else { const n = S.npcs.find((n) => n.def.id === b.npc); home = !!n && !n.st; s = bs === 'tent' ? G.tent(n ? n.def.shirt : '#f08aa8', lit && home) : G.house(n ? n.def.shirt : '#f08aa8', lit && home); }
        const sx = bx + (b.w * T - s.width) / 2, mid = bx + b.w * 8;
        push(s, sx, by - s.height + (s === G.lot ? 2 : 0), by - 2);
        if (s === G.lot) continue;
        if (shadowOn) { // 建筑的影子：把墙脚那一条沿着光的方向拖出去
          const len = (b.type === 'house' ? 40 : 54) * sun.L, vx = sun.ux * len * 0.6, vy = sun.uy * len * 0.35, X0 = sx + 3 - cx, X1 = sx + s.width - 3 - cx, YT = by - 12 - cy, YB = by - cy;
          sg.beginPath();
          if (vx >= 0) { sg.moveTo(X0, YT); sg.lineTo(X1, YT); sg.lineTo(X1 + vx, YT + vy); sg.lineTo(X1 + vx, YB + vy); sg.lineTo(X0 + vx, YB + vy); sg.lineTo(X0, YB); }
          else { sg.moveTo(X0, YT); sg.lineTo(X1, YT); sg.lineTo(X1, YB); sg.lineTo(X1 + vx, YB + vy); sg.lineTo(X0 + vx, YB + vy); sg.lineTo(X0 + vx, YT + vy); }
          sg.fill();
        }
        const on = b.type !== 'house' || (b.owner ? !S.inHouse : home);
        if (lit && on) {
          if (b.type === 'house') { lights.push([mid, by + 3, 54, WARM, 0.85, 0.66, 0.01]); halos.push([sx + 13, by - 12, 12, WARM, 0.7, 0.02], [sx + 43, by - 12, 12, WARM, 0.7, 0.02], [mid, by - 4, 50, BLOOM, 0.17, 0.01]); }
          else if (b.type === 'shop') { lights.push([mid, by + 3, 84, WARM, 0.95, 0.62, 0.01]); halos.push([sx + 20, by - 20, 17, WARM, 0.7, 0.02], [sx + 68, by - 20, 17, WARM, 0.7, 0.02], [sx + 44, by - 18, 12, WARM, 0.6, 0.02], [mid, by - 4, 74, BLOOM, 0.17, 0.01]); }
          else { lights.push([mid, by + 3, 88, WHITE, 0.9, 0.6, 0]); halos.push([sx + 60, by - 32, 14, WARM, 0.7, 0.02]); }
        }
        // 烟囱：有人在家就冒烟
        if (puff && b.type === 'house' && (home || (b.owner && R.season === 3))) smoke.push({ x: sx + 41, y: by - 64, t: 0, life: 2.4 + Math.random(), vx: 2 + Math.random() * 3 + rainK * 6 });
      }
      // 居民
      for (const n of S.npcs) if (n.st) {
        const st = n.st;
        cast(st.x * T, st.y * T - 1, 5, 24);
        push(G.misc.shadow, st.x * T - 8, st.y * T - 5, st.y * T - 1);
        { const f = npcFrame(n, st, 3); push(f, st.x * T - 16, st.y * T - 41 - (n.hopT > 0 ? Math.round(Math.sin((n.hopT / 0.34) * PI) * 4) : 0), st.y * T); feet(st.x, st.y, n.i, f, st.moving); }
      }
      // 来访的人（卡皮、刚上岛的团子、旅人……）和随剧情出现的船、小帐篷
      for (const sc of BI.game.scenery()) { const s2 = G.misc[sc.s]; if (!s2) continue; push(s2, sc.x * T - s2.width / 2, sc.y * T - s2.height, sc.y * T + (sc.z || 0)); if (sc.s === 'smalltent') cast(sc.x * T, sc.y * T - 1, 14, 14); }
      for (const n of S.guests) if (n.st) {
        const st = n.st;
        cast(st.x * T, st.y * T - 1, 5, 24);
        push(G.misc.shadow, st.x * T - 8, st.y * T - 5, st.y * T - 1);
        push(npcFrame(n, st, 5), st.x * T - 16, st.y * T - 41 - (n.hopT > 0 ? Math.round(Math.sin((n.hopT / 0.34) * PI) * 4) : 0), st.y * T);
      }
      // 牧场动物 / 狗 / 狐狸 / 狼
      for (const m of S.mobs) {
        if (m.x < x0 - 3 || m.x > x1 + 3 || m.y < y0 - 3 || m.y > y1 + 4) continue;
        const def = G.mob[m.k === 'sheep' && m.an.sh ? 'sheep2' : m.k], st = m.st, ph = Math.floor(m.ph);
        let an = 'idle', fr = 0;
        if (m.carrier) { an = 'run'; fr = ph; }
        else if (m.an) { if (st === 'walk' || st === 'tobed') { an = 'walk'; fr = ph; } else if (st === 'panic' || st === 'home') { an = 'run'; fr = ph; } else if (st === 'sleep') an = 'sleep'; else fr = m.peck && ph % 3 === 0 ? 1 : 0; }
        else if (m.k === 'dog') { if (st === 'chase') { an = m.em === '!' ? 'bark' : 'run'; fr = ph; } else if (st === 'walk') { an = 'walk'; fr = ph; } else if (st === 'sleep') an = 'sleep'; }
        else if (m.k === 'boar') { if (m.stun > 0) fr = 0; else if (st === 'eat') { an = 'eat'; fr = ph; } else if (m.t < 0) fr = 0; else { an = st === 'flee' ? 'run' : 'walk'; fr = ph; } }
        else if (m.k === 'crow') { if (st === 'peck') { an = 'peck'; fr = ph; } else { an = 'fly'; fr = ph; } }
        else if (m.k === 'fox') { if (st === 'sneak') { an = 'sneak'; fr = ph; } else if (st === 'flee' || st === 'visit' || st === 'leave') { an = 'run'; fr = ph; } }
        else { if (m.stun > 0) fr = 0; else if (st === 'howl') { an = 'howl'; fr = m.t < 0 || ph % 4 === 3 ? 1 : 0; } else if (st === 'bash' || st === 'grab') fr = ph % 2; else { an = 'run'; fr = ph; } }
        const set = def[(m.flash > 0 ? 'f' : '') + (m.dir >= 0 ? 'r' : 'l')][an], sp = set[fr % set.length];
        const hop = m.hop > 0 ? Math.round(Math.sin(Math.min(1, m.hop / 0.3) * PI) * 4) : 0, lift = m.carrier ? 5 : m.z ? Math.round(m.z * 9) : 0;
        const jx = st === 'grab' && m.k === 'fox' ? Math.round(Math.sin(clock * 40)) : 0, mx = m.x * T, my = m.y * T;
        if (!m.carrier) { cast(mx, my - 1, def.w * 0.36, def.h * 0.8); push(G.misc.shadow, mx - 8, my - 5, my - 1); if (def.w > 18) push(G.misc.shadow, mx - 8 + (m.dir >= 0 ? -5 : 5), my - 5, my - 1); }
        push(sp, mx - def.w / 2 + jx, my - def.h + 1 - hop - lift, my + (m.carrier ? 2 : 0));
        if (m.em) push(G.emote[m.em], mx - 5, my - def.h - 12 - hop + Math.round(Math.sin(clock * 6)), my + 3);
        if (m.k === 'wolf' && lightK > 0.3 && st !== 'gone') halos.push([mx + m.dir * 9, my - 10, 3, '255,225,90', 0.95, 1]);
      }
      // 弹弓塔打出去的小石子
      for (const sh of BI.M.shots()) { push(G.misc.pebble, sh.x * T - 2, sh.y * T - 2 - Math.round(sh.z * 10), sh.y * T + 20); push(G.misc.shadow, sh.x * T - 8, sh.y * T + 6, sh.y * T - 1); }
      // 虫
      for (const b of S.bugs) {
        const ic = G.icon(b.sp.id);
        let yy = b.y * T - 12, sx = 1;
        if (b.kind === 'fly') { yy -= 8 + Math.sin(clock * 4 + b.ph) * 3; sx = b.sp.shape === 'bfly' ? 0.35 + 0.65 * Math.abs(Math.sin(clock * 9 + b.ph)) : 1; push(G.misc.shadow, b.x * T - 8, b.y * T - 5, b.y * T - 2, 0.5); }
        else if (b.hop > 0) yy -= Math.sin(Math.min(1, b.hop * 2.5) * 3.14) * 5;
        if (b.flee) yy -= b.flee * 10;
        push(ic, b.x * T - 8, yy, b.kind === 'tree' ? (Math.floor(b.y) + 1) * T + 1 : b.y * T + 1, 1, sx);
        if (b.sp.o.glow) { const pl = 0.55 + 0.45 * Math.sin(clock * 3.2 + b.ph); lights.push([b.x * T, yy + 10, 22, '200,255,120', 0.6 * pl, 1, 0]); halos.push([b.x * T, yy + 8, 9, '215,255,110', pl, 0]); }
      }
    }
    if (BI.X && !in_) BI.X.draw(push, list, halos, lights, clock, lit);
    if (BI.P && !in_) BI.P.draw(push, list, halos, lights, clock);
    // 玩家
    {
      const px = m.x * T, py = m.y * T;
      cast(px, py - 1, 5, 24);
      // 主角画在自己的小画布上（64×72，脚在 32,56），由 CSS 定位
      const swing = !S.hold && m.act && m.act.k === 'swing', me = { sx: 'tool', x: px, y: py };
      pg.clearRect(0, 0, 64, 72); g = pg;
      pg.drawImage(G.misc.shadow, 24, 51);
      if (swing && m.dir === 3) special(me, px - 32, py - 56, halos);
      { const ps = BI.Z && BI.Z.pose && BI.Z.pose(), fr = meFrame(m); // 挤压拉伸：冲出去时身子拉长，急停、落刀时压扁一下，再弹回来
        if (m.dash && m.dash !== sqDash) sqV -= 9; else if (!m.dash && sqDash) sqV += 7;
        if (m.act && m.act !== sqAct && m.act.k === 'swing') sqV += m.act.spin ? 6 : 4;
        if (sqMove && !m.moving && !m.dash) sqV += 2.5;
        sqDash = m.dash; sqAct = m.act; sqMove = m.moving;
        sqV += (-sq * 420 - sqV * 22) * Math.min(dt, 0.03); sq = clamp(sq + sqV * Math.min(dt, 0.03), -0.2, 0.18);
        if (Math.abs(sq) < 0.004 && Math.abs(sqV) < 0.05) sq = sqV = 0;
        if (sq) { const w = Math.round(32 * (1 + sq) / 2) * 2, h = Math.round(44 * (1 - sq * 0.9)); pg.drawImage(fr, 32 - w / 2, 59 - h - (ps ? ps.y : 0), w, h); }
        else pg.drawImage(fr, 16, 15 - (ps ? ps.y : 0), 32, 44); if (!m.dash) feet(m.x, m.y, 0, fr, m.moving);
        // 残影：冲刺和旋风斩时，身后留下几道淡青色的影子
        if ((m.dash || (m.act && m.act.spin)) && (ghostT -= dt) <= 0) { ghostT = 0.028; ghosts.push({ x: px, y: py, s: fr, t: 0 }); }
        const ck = BI.Z && BI.Z.chargeK ? BI.Z.chargeK() : 0; // 蓄力：脚下一圈金光
        if (ck > 0) { halos.push([px, py - 3, 12 + ck * 8 + Math.sin(clock * 30) * 1.5 * ck, '255,226,120', 0.14 + 0.3 * ck, 1]); if (ck >= 1 && Math.random() < 0.5) BI.game.fx('spark', m.x + (Math.random() - 0.5) * 0.8, m.y - Math.random() * 1.2, 1, '#ffe070'); } }
      if (S.hold) { pg.drawImage(G.icon(S.hold.id), 24, 14 - Math.min(4, Math.round(S.hold.t * 20)) + Math.round(Math.sin(clock * 5) * 0.7)); halos.push([px, py - 36, 26 + Math.sin(clock * 6) * 2, '255,236,160', 0.22, 1]); }
      else if (swing && m.dir !== 3) special(me, px - 32, py - 56, halos);
      else if (S.fishing) { me.sx = 'rod'; special(me, px - 32, py - 56, halos); }
      g = ga;
      lights.push([px, py - 8, in_ ? 42 : 50, WHITE, 0.55, 0.86, 0]);
    }
    for (let i = ghosts.length - 1; i >= 0; i--) { const q = ghosts[i]; if ((q.t += dt) > 0.24) { ghosts.splice(i, 1); continue; } push(tint(q.s), q.x - 16, q.y - 41, q.y - 0.5, 0.55 * (1 - q.t / 0.24)); }
    // 影子（先全部画到一张图上再半透明盖上去，重叠处不会变得更黑）
    if (shadowOn) { g.globalAlpha = sun.a * 1.08; g.imageSmoothingEnabled = true; g.drawImage(shC, 0, 0, shC.width * 2, shC.height * 2); g.imageSmoothingEnabled = false; g.globalAlpha = 1; }
    // 掉落物（蹦出来的木头、石头、水果）和倒下的树
    for (const d of S.drops) { if (d.t < 0) continue; const ic = G.icon(d.id), X = d.x * T, Y = d.y * T; cast(X, Y + 1, 3, 2); list.push({ s: ic, x: X - 8, y: Y - 13 - d.z * T, z: Y + 2 }); }
    for (const f of S.falls) {
      const k = Math.min(1, f.t / 0.55), a = f.dir * 1.5 * k * k * (k < 1 ? 1 : 1), fade = f.t > 0.6 ? Math.max(0, 1 - (f.t - 0.6) / 0.35) : 1;
      list.push({ s: G.tree(f.v, R.season, f.st, false), x: f.x * T + 8, y: f.y * T + 14, z: f.y * T + 17, a: fade, rot: a, sc: f.sc });
    }
    // 特效粒子
    for (const p of S.fx) push(null, p.x * T, p.y * T, p.y * T + 30, 1 - p.t / p.life, p);
    list.sort((a, b) => a.z - b.z);
    const pz = m.y * T;
    for (const d of list) {
      if (d.z > pz) g = gb; // 排在主角前面的，画到上层
      if (d.fn) { d.fn(g, cx, cy); g.globalAlpha = 1; continue; } // 自己画的（冲击波圈、光束）
      const s = d.s;
      if (!s) { special(d, cx, cy, halos); continue; }
      if (d.a != null && d.a !== 1) g.globalAlpha = d.a;
      const X = Math.round(d.x - cx), Y = Math.round(d.y - cy);
      if (d.rot != null) { g.save(); g.translate(X, Y); g.rotate(d.rot); if (d.sc) g.scale(d.sc, d.sc); g.drawImage(s, -16, -45); g.restore(); g.globalAlpha = 1; continue; } // 倒下的树：绕树根转
      const SW = s.hd ? s.width / s.hd : s.width, SH = s.hd ? s.height / s.hd : s.height;
      if (d.rc != null || d.sc) { // 转着飞的东西（绕中心）/ 放大的东西（脚底中间不动）
        const k = d.sc || 1, w = Math.round(SW * k), h_ = Math.round(SH * k);
        if (d.rc != null) { g.save(); g.translate(X + SW / 2, Y + SH / 2); g.rotate(d.rc); g.drawImage(s, -w / 2, -h_ / 2, w, h_); g.restore(); }
        else g.drawImage(s, Math.round(X + (SW - w) / 2), Y + SH - h_, w, h_);
        g.globalAlpha = 1; continue;
      }
      if (d.sx != null && d.sx !== 1) { const ww = SW * d.sx; g.drawImage(s, Math.round(d.x - cx + (SW - ww) / 2), Y, ww, SH); }
      else if (s.hd) g.drawImage(s, X, Y, SW, SH);
      else if (d.sw) { // 被风吹动：上半截错开一两个像素
        const c = d.cut, sw = d.sw, W_ = s.width, H_ = s.height;
        if (sw > 1 || sw < -1) { g.drawImage(s, 0, 0, W_, c - 8, X + sw, Y, W_, c - 8); g.drawImage(s, 0, c - 8, W_, 8, X + (sw > 0 ? 1 : -1), Y + c - 8, W_, 8); }
        else g.drawImage(s, 0, 0, W_, c, X + sw, Y, W_, c);
        g.drawImage(s, 0, c, W_, H_ - c, X, Y + c, W_, H_ - c);
      } else g.drawImage(s, X, Y);
      g.globalAlpha = 1;
    }
    g = gb;
    // 路灯边的飞蛾、喷泉的水珠
    for (let i = 0; i < deco.length; i += 3) {
      const X = deco[i], Y = deco[i + 1];
      if (deco[i + 2]) { g.fillStyle = '#eaf8ff'; for (let j = 0; j < 5; j++) { const k = (clock * 1.3 + j * 0.2 + (j & 1) * 0.07) % 1, sd = j % 2 ? 1 : -1; g.globalAlpha = 0.9 * (1 - k * 0.5); g.fillRect(Math.round(X + sd * k * (5 + j)) - cx, Math.round(Y - Math.sin(k * PI) * 5 + k * 15) - cy, 1, k > 0.6 ? 1 : 2); } }
      else { g.fillStyle = '#fff6d8'; for (let j = 0; j < 2; j++) { const a = clock * (2.3 + j * 0.9) + X * 0.7 + j * 2; g.globalAlpha = 0.85; g.fillRect(Math.round(X + Math.cos(a) * (5 + j * 2) + Math.sin(a * 2.3) * 2) - cx, Math.round(Y + Math.sin(a * 1.4) * 4) - cy, 1, 1); } }
    }
    g.globalAlpha = 1;
    // 炊烟
    if (smoke.length) {
      g.fillStyle = dark > 0.5 ? '#b8b4d0' : '#f4f0f8';
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i]; p.t += dt; if (p.t > p.life) { smoke.splice(i, 1); continue; }
        const k = p.t / p.life, sz = 2 + Math.floor(k * 4), X = Math.round(p.x + p.vx * p.t + Math.sin(p.t * 2 + p.life * 9) * 1.5 - cx), Y = Math.round(p.y - p.t * 9 - cy);
        g.globalAlpha = 0.42 * (1 - k) * Math.min(1, p.t * 4); g.fillRect(X - (sz >> 1), Y - (sz >> 1), sz, sz); g.fillRect(X - (sz >> 1) + 1, Y - (sz >> 1) - 1, Math.max(1, sz - 2), sz + 2);
      }
      g.globalAlpha = 1;
    }
    // 天上偶尔飞过一小群鸟（白天、不下雨），地上跟着一串影子
    if (!in_ && fancy) {
      birdT -= dt;
      if (birdT <= 0 && !birds.length && dark < 0.4 && rainK < 0.3) {
        birdT = 18 + Math.random() * 26; const dir = Math.random() < 0.5 ? 1 : -1, y = cy + vh * (0.15 + Math.random() * 0.5), n = 3 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) birds.push({ x: (dir > 0 ? cx - 30 : cx + vw + 30) - dir * (i * 9 + Math.random() * 5), y: y + (i % 2 ? 6 : -4) * Math.ceil(i / 2) + Math.random() * 3, v: dir * (46 + Math.random() * 4), ph: Math.random() * 6 });
      }
      for (let i = birds.length - 1; i >= 0; i--) {
        const b = birds[i]; b.x += b.v * dt; b.y -= dt * 3;
        if ((b.v > 0 && b.x > cx + vw + 60) || (b.v < 0 && b.x < cx - 60)) { birds.splice(i, 1); continue; }
        const X = Math.round(b.x - cx), Y = Math.round(b.y - cy), up = Math.sin(clock * 11 + b.ph) > 0;
        g.globalAlpha = 0.16; g.fillStyle = '#1a2a30'; g.fillRect(X + 14, Y + 34, 4, 1); g.fillRect(X + 15, Y + 35, 2, 1);
        g.globalAlpha = 1; g.fillStyle = '#3a3040';
        if (up) { g.fillRect(X, Y - 1, 1, 1); g.fillRect(X + 1, Y, 1, 1); g.fillRect(X + 2, Y + 1, 1, 1); g.fillRect(X + 3, Y, 1, 1); g.fillRect(X + 4, Y - 1, 1, 1); }
        else { g.fillRect(X, Y + 1, 1, 1); g.fillRect(X + 1, Y, 3, 1); g.fillRect(X + 2, Y + 1, 1, 1); g.fillRect(X + 4, Y + 1, 1, 1); }
      }
    } else if (birds.length) birds.length = 0;
    // 目标格提示
    if (!BI.U.blocking() && !S.fishing && !S.hold) {
      const it = S.save.inv[S.save.sel];
      { const dd = it && D.ITEMS[it.id] && D.ITEMS[it.id].def, rr = dd === 'sling' ? 5.5 : dd === 'scare' ? 4.2 : dd === 'torch' ? 2.6 : 0;
        if (rr) { const f = BI.game.front(), ox = (f.x + 0.5) * T - cx, oy = (f.y + 0.5) * T - cy, n = Math.round(rr * 9), sp = clock * 0.35; g.fillStyle = dd === 'sling' ? 'rgba(255,240,160,0.75)' : dd === 'scare' ? 'rgba(190,240,170,0.75)' : 'rgba(255,190,120,0.75)'; for (let i = 0; i < n; i++) { const an = (i / n) * 6.2832 + sp; g.fillRect(Math.round(ox + Math.cos(an) * rr * T), Math.round(oy + Math.sin(an) * rr * T), 1, 1); } } }
      { const pa = BI.U.lastAct; if (pa && pa.foot && !BI.U.blocking() && !S.carry && !(BI.X && BI.X.busy && BI.X.busy())) { const al = 0.26 + 0.1 * Math.sin(clock * 4), ok = !pa.bad; if (room.plan && pa.bad && /规划|留给以后/.test(pa.bad) && performance.now() < (R.planUntil || 0)) { const qx0 = Math.max(0, Math.floor(cx / T)), qy0 = Math.max(0, Math.floor(cy / T)), qx1 = Math.min(room.W - 1, Math.ceil((cx + vw) / T)), qy1 = Math.min(room.H - 1, Math.ceil((cy + vh) / T)); for (let py = qy0; py <= qy1; py++) for (let px = qx0; px <= qx1; px++) if (room.plan[py * room.S + px]) { const X = px * T - cx, Y = py * T - cy; g.fillStyle = 'rgba(255,238,190,' + (0.1 + al * 0.45) + ')'; g.fillRect(X, Y, T, T); g.fillStyle = 'rgba(255,250,225,0.55)'; for (let k = 1; k < T; k += 8) g.fillRect(X + k + (py % 2) * 4, Y + 7, 3, 1); } } for (const [fx, fy, door] of pa.foot) { const X = fx * T - cx, Y = fy * T - cy; if (!ok && !door) { g.fillStyle = 'rgba(255,236,224,' + (0.35 + al) + ')'; for (let k = 0; k < T; k += 4) { g.fillRect(X + k, Y, 2, 1); g.fillRect(X + k, Y + T - 1, 2, 1); g.fillRect(X, Y + k, 1, 2); g.fillRect(X + T - 1, Y + k, 1, 2); } continue; } g.fillStyle = door ? 'rgba(255,255,255,' + (al * 0.7) + ')' : 'rgba(150,255,130,' + (al + 0.12) + ')'; g.fillRect(X + 1, Y + 1, T - 2, T - 2); g.fillStyle = door ? 'rgba(255,255,255,0.5)' : 'rgba(235,255,215,0.9)'; g.fillRect(X, Y, T, 1); g.fillRect(X, Y + T - 1, T, 1); g.fillRect(X, Y, 1, T); g.fillRect(X + T - 1, Y, 1, T); } } }
      const ca = BI.U.lastAct; if (ca && ca.label && ca.k !== 'talk' && ca.k !== 'mob' && ca.k !== 'hit' && ca.k !== 'reel' && ca.k !== 'swing' && ca.k !== 'cap') { const f = ca.at || BI.game.front(), a = 0.4 + 0.22 * Math.sin(clock * 5), e = Math.round(Math.sin(clock * 5) * 0.6), X = f.x * T - cx - e, Y = f.y * T - cy - e, q = 15 + e * 2; g.fillStyle = 'rgba(255,255,255,' + a + ')'; for (const [ax, ay] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { g.fillRect(X + (ax ? q - 3 : 0), Y + (ay ? q : 0), 4, 1); g.fillRect(X + (ax ? q : 0), Y + (ay ? q - 3 : 0), 1, 4); } }
    }
    if (S.rings) for (const q of S.rings) { // 敲锣的声波
      const k = q.t / 0.7, r = 6 + k * 96; g.strokeStyle = 'rgba(255,236,150,' + (0.8 * (1 - k)).toFixed(3) + ')'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(Math.round(q.x * T - cx), Math.round(q.y * T - cy), r, r * 0.62, 0, 0, 7); g.stroke();
    }
    if (ping) {
      ping.t += dt; const k = ping.t / 0.45;
      if (k >= 1) ping = null;
      else { const r = 2 + k * 6; g.strokeStyle = 'rgba(255,255,255,' + (0.85 * (1 - k)).toFixed(3) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(Math.round(ping.x * T - cx) + 0.5, Math.round(ping.y * T - cy) + 0.5, r, r * 0.6, 0, 0, 7); g.stroke(); }
    }
    // 钓鱼：线与浮标
    if (S.fishing) {
      const F = S.fishing, px = m.x * T - cx + [0, -10, 10, 0][m.dir], py = m.y * T - cy - 26;
      let bx = F.x * T - cx, by = F.y * T - cy;
      if (F.state === 'fly') { const k = F.t / 0.3; bx = px + (bx - px) * k; by = py + (by - py) * k - Math.sin(k * 3.14) * 14; }
      else if (F.state === 'bite') by += 3; else if (F.dip > 0) by += 1; else by += Math.round(Math.sin(clock * 3) * 0.6);
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo((px + bx) / 2, Math.max(py, by) + 6, bx, by - 2); g.stroke();
      g.drawImage(G.misc.bobber, Math.round(bx - 4), Math.round(by - 5));
      if (F.state !== 'fly') { for (const o of [0, 2.5]) { const rr = 2 + ((clock * 5 + o) % 5), a = 0.55 * (1 - (rr - 2) / 5); g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.beginPath(); g.ellipse(bx, by + 1, rr, rr * 0.45, 0, 0, 7); g.stroke(); } }
      if (F.state === 'bite') halos.push([F.x * T, F.y * T, 16, '255,255,255', 0.4, 1]);
    }
    weather(dt, in_, cx, cy, t);
    lighting(lights, halos, in_, fxc, fyc, amb, lightK, sun, room, dt);
    overlay(fxc, fyc);
    lastCX = fxc; lastCY = fyc; first = false;
  };

  const TOOLROT = [[0.4, 2.2], [-2.6, -0.9], [-0.5, 1.2], [-1.2, 0.6]];
  function special(d, cx, cy, halos) {
    const m = S.me;
    if (d.sx === 'tool') {
      const k = m.act.t / m.act.dur, ic = G.icon(m.act.tool), r = TOOLROT[m.dir], kk = Math.min(1, Math.max(0, (k - 0.2) / 0.42)), e = k < 0.2 ? -0.28 * Math.sin((k / 0.2) * 1.5708) : -0.28 + 1.28 * (1 + 2.2 * Math.pow(kk - 1, 3) + 1.2 * Math.pow(kk - 1, 2)), ang = r[0] + (r[1] - r[0]) * e;
      g.save(); g.translate(Math.round(d.x - cx + [0, -5, 5, 0][m.dir]), Math.round(d.y - cy - 12));
      if (m.dir === 1) { g.scale(-1, 1); const q = TOOLROT[2]; g.rotate(q[0] + (q[1] - q[0]) * e); } else g.rotate(ang);
      g.drawImage(ic, -3, -15); g.restore();
    } else if (d.sx === 'rod') {
      g.strokeStyle = '#a06a30'; g.lineWidth = 1; const hx = d.x - cx, hy = d.y - cy - 10, tx = hx + [0, -10, 10, 0][m.dir], ty = hy - 13;
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke();
    } else if (d.sx === 'wet') {
      g.fillStyle = 'rgba(120,200,255,0.9)'; const k = Math.floor(clock * 3) % 3; g.fillRect(d.x - cx - 6 + k * 4, d.y - cy - 5, 1, 1); g.fillRect(d.x - cx + 4 - k * 3, d.y - cy - 9, 1, 1);
    } else if (d.sx && d.sx.k) {
      const p = d.sx, X = Math.round(d.x - cx), Y = Math.round(d.y - cy), a = Math.max(0, d.a);
      g.globalAlpha = a;
      if (p.k === 'leaf') { g.fillStyle = p.col || G.PAL[R.season].leaf[1 + ((p.life * 10) & 1)]; const fw = Math.sin(p.t * 14 + p.life * 20) > 0 ? 2 : 1; g.fillRect(X, Y, fw, 3 - fw); }
      else if (p.k === 'puff') { const sz = 1 + Math.floor((1 - a) * 3); g.globalAlpha = a * 0.6; g.fillStyle = p.col || '#fff'; g.fillRect(X - (sz >> 1), Y - (sz >> 1), sz, sz); }
      else if (p.k === 'spark') { // 四角星闪光
        const tw = Math.sin(p.t * 22 + p.life * 30) > 0; g.fillStyle = p.col || '#fff4a8'; g.fillRect(X, Y, 1, 1);
        if (tw && a > 0.25) { g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); if (a > 0.6) { g.globalAlpha = a * 0.6; g.fillRect(X - 2, Y, 5, 1); g.fillRect(X, Y - 2, 1, 5); } }
        halos.push([d.x, d.y, 7, '255,236,150', a * 0.7, 1]);
      } else { g.fillStyle = p.col || '#fff'; g.fillRect(X, Y, p.k === 'drop' ? 1 : 2, 2); }
      g.globalAlpha = 1;
    }
  }

  /* 海浪：一层层推上沙滩，留下一道白沫，再退回去。逐像素按「离岸程度」算，只算屏幕里靠海的格子。 */
  function waves(cx, cy, VW, VH, dark) {
    const r = S.island; if (!shoreL || S.room !== r) return;
    if (!waveC || waveC.width !== VW || waveC.height !== VH) { waveC = G.mk(VW, VH); wg = waveC.getContext('2d'); waveImg = wg.createImageData(VW, VH); wave32 = new Uint32Array(waveImg.data.buffer); }
    const tx0 = Math.max(0, Math.floor(cx / T)), ty0 = Math.max(0, Math.floor(cy / T)), tx1 = Math.min(r.W - 1, Math.floor((cx + VW - 1) / T)), ty1 = Math.min(r.H - 1, Math.floor((cy + VH - 1) / T));
    const nite = dark > 0.5, FOAM = nite ? 0xd8e8d0c8 : 0xf0fffffa, FOAM2 = nite ? 0x80e8d0c8 : 0x90fffffa, FILM = nite ? 0x40a08a70 : 0x58e8e0a8, DOT = nite ? 0x90e8d0c8 : 0xc0fffffa;
    const tm = clock * 0.19;
    let any = false;
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!shoreT[ty * r.W + tx]) continue;
      if (!any) { wave32.fill(0); any = true; }
      const pyA = Math.max(ty * T, cy), pyB = Math.min(ty * T + T, cy + VH), pxA = Math.max(tx * T, cx), pxB = Math.min(tx * T + T, cx + VW);
      for (let py = pyA; py < pyB; py++) {
        const row = py * shoreW, orow = (py - cy) * VW - cx;
        for (let px = pxA; px < pxB; px++) {
          const q = shoreL[row + px]; if (!q) continue;
          const l = (q - 1) / 250, ph = 0.14 * Math.sin(px * 0.043 + py * 0.017) + 0.1 * Math.sin(py * 0.061 - px * 0.011);
          let u = tm + ph; u -= Math.floor(u);
          const up = u < 0.5, run = up ? smo(u * 2) : 1 - smo((u - 0.5) * 2), Lf = 0.05 + 0.76 * run, d = Lf - l;
          let c = 0;
          if (d >= 0 && d < 0.05) c = up || ih32(px, py, Math.floor(u * 12)) > 0.4 ? FOAM : 0; // 浪头的白沫（退的时候碎成点）
          else if (d >= 0.05 && l > 0.47) c = FILM; // 漫上沙滩的一层薄水
          else { // 外面再跟一道小浪
            let u2 = u + 0.5; u2 -= Math.floor(u2); const r2 = u2 < 0.5 ? smo(u2 * 2) : 1 - smo((u2 - 0.5) * 2), d2 = 0.05 + 0.34 * r2 - l;
            if (d2 >= 0 && d2 < 0.022 && l < 0.47) c = u2 < 0.5 ? FOAM2 : 0;
            else if (!up && d < 0 && d > -0.03 && l > 0.45 && ih32(px, py, 7) > 0.72) c = DOT; // 退潮后留在沙上的泡沫点
          }
          if (c) wave32[orow + px] = c;
        }
      }
    }
    if (!any) return;
    wg.putImageData(waveImg, 0, 0); g.drawImage(waveC, 0, 0);
  }

  /* 地面上的痕迹：脚印、雨点砸出的涟漪和水花（画在物件下面） */
  function groundMarks(dt, cx, cy) {
    for (let i = prints.length - 1; i >= 0; i--) {
      const p = prints[i]; p.t += dt; if (p.t > 9) { prints.splice(i, 1); continue; }
      g.fillStyle = (p.snow ? 'rgba(96,120,170,' : 'rgba(140,100,50,') + (0.42 * (1 - p.t / 9)).toFixed(3) + ')';
      if (p.h) g.fillRect(p.x - 1 - cx, p.y + (p.s ? -3 : 0) - cy, 2, 1); else g.fillRect(p.x + (p.s ? -3 : 1) - cx, p.y - 2 - cy, 1, 2);
    }
    if (rainK > 0.05 && R.fancy) {
      let n = rainK * vw * vh * dt * 0.0011; n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0);
      while (n-- > 0 && marks.length < 160) { const x = cx + Math.random() * vw, y = cy + Math.random() * vh; marks.push({ x, y, t: 0, w: W.isWater(W.gAt(S.room, Math.floor(x / T), Math.floor(y / T))) }); }
    }
    g.lineWidth = 1;
    for (let i = marks.length - 1; i >= 0; i--) {
      const p = marks[i]; p.t += dt; const life = p.w ? 0.55 : 0.2, k = p.t / life;
      if (k >= 1) { marks.splice(i, 1); continue; }
      const X = Math.round(p.x - cx), Y = Math.round(p.y - cy);
      if (p.w) { g.strokeStyle = 'rgba(230,244,255,' + (0.55 * (1 - k)).toFixed(3) + ')'; g.beginPath(); g.ellipse(X + 0.5, Y + 0.5, 1 + k * 5, 0.5 + k * 2.2, 0, 0, 7); g.stroke(); }
      else { g.fillStyle = 'rgba(225,238,255,' + (0.6 * (1 - k)).toFixed(3) + ')'; const e = k > 0.5 ? 2 : 1; g.fillRect(X - e, Y - (e - 1), 1, 1); g.fillRect(X + e, Y - (e - 1), 1, 1); if (k < 0.5) g.fillRect(X, Y, 1, 1); }
    }
  }

  function weather(dt, in_, cx, cy, t) {
    const w = S.weather, s = R.season;
    // 雷：只有部分雨天会打雷
    if (w === 'rain' && R.fancy && W.hash(t.day * 4 + Math.floor(t.hour / 6), 5, 9) < 0.55) {
      boltT -= dt;
      if (boltT <= 0) { boltT = 8 + Math.random() * 16; R.bolt(); setTimeout(() => BI.A.play('thunder'), 350 + Math.random() * 700); if (!in_) R.shake(1.2); }
    }
    if (flash2 > 0) { flash2 -= dt; if (flash2 <= 0) flash = Math.max(flash, 0.75); }
    if (flash > 0) flash = Math.max(0, flash - dt * 3.2);
    if (in_) { weatherP.length = 0; return; }
    const want = w === 'rain' ? Math.round(vw * vh / 900) : w === 'snow' ? Math.round(vw * vh / 1300) : (s === 0 || s === 2) ? 14 : 0;
    while (weatherP.length < want) weatherP.push({ x: Math.random() * (vw + 60), y: Math.random() * vh, v: 0.55 + Math.random() * 0.7, p: Math.random() * 6 });
    if (weatherP.length > want) weatherP.length = want;
    // 粒子跟着世界走，而不是贴在屏幕上
    const dcx = first ? 0 : R.cx - lastCX, dcy = first ? 0 : R.cy - lastCY;
    for (const p of weatherP) {
      p.x -= dcx * p.v; p.y -= dcy * p.v;
      if (w === 'rain') {
        p.y += 300 * p.v * dt; p.x -= 95 * p.v * dt;
        g.fillStyle = p.v > 0.9 ? 'rgba(205,228,255,0.6)' : 'rgba(190,215,250,0.32)'; const X = p.x | 0, Y = p.y | 0, l = p.v > 0.9 ? 3 : 2;
        g.fillRect(X, Y, 1, l); g.fillRect(X - 1, Y + l, 1, l);
      } else if (w === 'snow') {
        p.y += 24 * p.v * dt; p.x += Math.sin(clock * 1.2 + p.p) * 9 * dt;
        g.fillStyle = p.v > 0.85 ? '#ffffff' : 'rgba(255,255,255,0.7)'; const sz = p.v > 0.95 ? 2 : 1; g.fillRect(p.x | 0, p.y | 0, sz, sz);
      } else {
        p.y += 13 * p.v * dt; p.x += (10 + Math.sin(clock * 2 + p.p) * 13) * dt;
        g.fillStyle = s === 0 ? (p.v > 0.9 ? '#ffd0e0' : '#ffb0c8') : ['#e07a30', '#f0a848', '#c85028'][(p.p | 0) % 3];
        const fw = Math.sin(clock * 6 + p.p * 3) > 0 ? 2 : 1; g.fillRect(p.x | 0, p.y | 0, fw, 3 - fw);
      }
      if (p.y > vh + 4) { p.y = -6; p.x = Math.random() * (vw + 60); } else if (p.y < -10) p.y = vh + 2;
      if (p.x < -6) p.x = vw + 4; else if (p.x > vw + 64) p.x = -4;
    }
  }

  /* ---------- 光照 ---------- */
  function lighting(lights, halos, in_, fx, fy, amb, lightK, sun, room, dt) {
    const fancy = R.fancy, dark = S.dark, h = S.t.hour, clear = Math.max(0, 1 - cloudK * 0.7 - rainK - snowK * 0.6);
    // ① 光照贴图：天色
    lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
    lg.fillStyle = 'rgb(' + Math.round(amb[0] * 255) + ',' + Math.round(amb[1] * 255) + ',' + Math.round(amb[2] * 255) + ')'; lg.fillRect(0, 0, vw, vh);
    lg.globalCompositeOperation = 'multiply';
    // 云影：几团慢慢飘过地面的暗影
    const ck = in_ || !fancy ? 0 : (0.5 * clear + 0.25 * cloudK) * (1 - dark * 0.9);
    if (ck > 0.02) {
      const cs = cloudSpr(), SX = room.W * T + 700, SY = room.H * T + 500; lg.globalAlpha = ck;
      for (let i = 0; i < 6; i++) {
        const X = ((i * 431 + clock * 7) % SX) - 350 - fx, Y = ((i * 277 + clock * 2.4 + i * i * 53) % SY) - 250 - fy, rx = 150 + (i % 3) * 40, ry = 80 + (i % 2) * 30;
        if (X < -rx || X > vw + rx || Y < -ry || Y > vh + ry) continue;
        lg.drawImage(cs, X - rx, Y - ry, rx * 2, ry * 2); lg.drawImage(cs, X - rx * 0.2, Y - ry * 1.3, rx * 1.3, ry * 1.5);
      }
    }
    // 暗角
    lg.globalAlpha = fancy ? 0.5 + 0.5 * dark : 0; if (fancy) lg.drawImage(vig, 0, 0);
    // 灯光：把那一片从夜色"洗"回暖色
    lg.globalCompositeOperation = 'source-over';
    if (lightK > 0.01) for (const l of lights) {
      const f = l[6] ? 1 + l[6] * (Math.sin(clock * 11 + l[0]) + Math.sin(clock * 23.7 + l[1])) : 1, r = l[2] * f, ry = r * l[5], X = l[0] - fx, Y = l[1] - fy;
      if (X < -r || Y < -ry || X > vw + r || Y > vh + ry) continue;
      lg.globalAlpha = Math.min(1, l[4] * lightK * (l[6] ? 0.94 + 0.06 * f : 1)); lg.drawImage(pool(l[3]), X - r, Y - ry, r * 2, ry * 2);
    }
    lg.globalAlpha = 1;

    // ② 辉光层
    hg.globalCompositeOperation = 'source-over'; hg.globalAlpha = 1; hg.clearRect(0, 0, vw, vh);
    hg.globalCompositeOperation = 'lighter';
    if (!in_) {
      // 晨昏的暖雾
      const eve = sstep(16.3, 17.8, h) * (1 - sstep(18.4, 19.4, h)), morn = sstep(5.0, 6.0, h) * (1 - sstep(6.6, 7.8, h)), hz = Math.max(eve, morn) * (0.35 + 0.65 * clear);
      if (hz > 0.01) { hg.fillStyle = eve > morn ? 'rgba(255,128,56,' + (0.09 * hz).toFixed(3) + ')' : 'rgba(255,150,150,' + (0.06 * hz).toFixed(3) + ')'; hg.fillRect(0, 0, vw, vh); }
      // 斜射的光柱
      const rk = fancy ? Math.max(sstep(15.8, 17.3, h) * (1 - sstep(18.0, 18.9, h)), sstep(5.6, 6.5, h) * (1 - sstep(7.2, 8.4, h))) * clear : 0;
      if (rk > 0.02) {
        const R_ = vw * 0.62; hg.globalAlpha = 0.26 * rk; hg.drawImage(halo('255,196,120'), (sun.east ? vw : 0) - R_, -R_ * 0.95, R_ * 2, R_ * 2); hg.globalAlpha = 1; // 太阳那一侧的暖光
        const sl = sun.east ? -0.6 : 0.6, span = vw + 0.6 * vh + 80;
        hg.save(); hg.transform(1, 0, sl, 1, 0, 0);
        for (let i = 0; i < 7; i++) {
          const wd = 16 + (i * 13) % 30, X = (((i * 97 - fx * 0.55 + clock * 2.5 + i * i * 31) % span) + span) % span - 40 - (sl > 0 ? sl * vh : 0), a = rk * (0.04 + 0.03 * Math.sin(clock * 0.5 + i * 2.1));
          const gr = hg.createLinearGradient(X, 0, X + wd, 0); gr.addColorStop(0, 'rgba(255,226,160,0)'); gr.addColorStop(0.5, 'rgba(255,226,160,' + Math.max(0, a).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,226,160,0)');
          hg.fillStyle = gr; hg.fillRect(X, 0, wd, vh);
        }
        hg.restore();
      }
      const moon = fancy ? sstep(0.6, 1, dark) * clear : 0; // 月光
      if (moon > 0.02) { const R_ = vw * 0.5; hg.globalAlpha = 0.2 * moon; hg.drawImage(halo('150,180,255'), vw * 0.86 - R_, -vh * 0.12 - R_, R_ * 2, R_ * 2); hg.globalAlpha = 1; }
      // 夜里飘着的萤光（春夏秋的晴夜）
      const mk = fancy && R.season !== 3 ? sstep(0.55, 0.95, dark) * (1 - rainK) : 0;
      if (mk > 0.02) {
        while (motes.length < 16) motes.push({ x: fx + Math.random() * vw, y: fy + Math.random() * vh, p: Math.random() * 9, a: Math.random() * 6.3 });
        for (const p of motes) {
          p.a += (Math.sin(clock * 0.7 + p.p) * 0.9) * dt; p.x += Math.cos(p.a) * 7 * dt; p.y += Math.sin(p.a) * 4.5 * dt;
          if (p.x < fx - 20) p.x += vw + 40; else if (p.x > fx + vw + 20) p.x -= vw + 40;
          if (p.y < fy - 20) p.y += vh + 40; else if (p.y > fy + vh + 20) p.y -= vh + 40;
          const pl = Math.max(0, Math.sin(clock * 1.9 + p.p * 3)); if (pl < 0.05) continue;
          const X = p.x - fx, Y = p.y - fy; hg.globalAlpha = pl * mk * 0.9; hg.drawImage(halo('210,255,120'), X - 6, Y - 6, 12, 12);
          hg.globalAlpha = pl * mk; hg.fillStyle = '#f0ffc0'; hg.fillRect(X - 0.5, Y - 0.5, 1, 1);
        }
      } else if (motes.length) motes.length = 0;
    } else {
      // 室内：从窗户斜照到地板上的光
      const dayK = sun.day > 0 ? sstep(0, 0.3, sun.day) * (0.4 + 0.6 * clear) : 0, a = dayK > 0.02 ? 0.2 * dayK : 0.13 * dark * clear, col = dayK > 0.02 ? '255,236,190' : '160,185,255';
      if (a > 0.01) for (const wx of [1, room.W - 2]) {
        const X = wx * T + 2 - fx, Y = -2 - fy, sk = (dayK > 0.02 ? sun.ux : 0.5) * 16, len = 30;
        const gr = hg.createLinearGradient(0, Y, 0, Y + len); gr.addColorStop(0, 'rgba(' + col + ',' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
        hg.fillStyle = gr; hg.beginPath(); hg.moveTo(X, Y); hg.lineTo(X + 12, Y); hg.lineTo(X + 16 + sk, Y + len); hg.lineTo(X - 4 + sk, Y + len); hg.fill();
      }
    }
    // 光晕
    for (const l of halos) {
      const k = l[5] === 1 ? 1 : lightK; if (k <= 0.01) continue;
      const f = l[5] && l[5] !== 1 ? 1 + l[5] * 2 * (Math.sin(clock * 13 + l[0]) + Math.sin(clock * 29 + l[1])) : 1, r = l[2] * f, X = l[0] - fx, Y = l[1] - fy;
      if (X < -r || Y < -r || X > vw + r || Y > vh + r) continue;
      hg.globalAlpha = Math.min(1, l[4] * k); hg.drawImage(halo(l[3]), X - r, Y - r, r * 2, r * 2);
    }
    hg.globalAlpha = 1;
    if (flash > 0.01) { hg.fillStyle = 'rgba(215,228,255,' + (flash * (in_ ? 0.12 : 0.3)).toFixed(3) + ')'; hg.fillRect(0, 0, vw, vh); }
  }

  /* 高清文字层：名字、飘字、感叹号、转场 */
  function overlay(cx, cy) {
    const z = R.zoom, m = S.me, WW = ov.width / dpr, HH = ov.height / dpr;
    og.setTransform(dpr, 0, 0, dpr, 0, 0); og.clearRect(0, 0, WW, HH);
    og.textAlign = 'center'; og.lineJoin = 'round';
    const FONT = 'BerryPixel,"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif';
    const text = (s0, x, y, col, size, a) => { const it = BI.iconText(s0), s = it[1]; og.font = Math.round(size) + 'px ' + FONT; if (it[0]) { const k = size / 13, w = og.measureText(s).width; og.globalAlpha = a == null ? 1 : clamp(a, 0, 1); og.imageSmoothingEnabled = false; og.drawImage(G.icon(it[0]), Math.round(x - w / 2 - 16 * k - (s ? 3 : -8 * k)), Math.round(y - 13 * k), 16 * k, 16 * k); if (s) x += 8 * k; } og.globalAlpha = a == null ? 1 : clamp(a, 0, 1); og.lineWidth = Math.max(3, size / 4); og.strokeStyle = 'rgba(50,34,30,0.9)'; og.strokeText(s, x, y); og.fillStyle = col; og.fillText(s, x, y); og.globalAlpha = 1; };
    const fs = Math.max(12, Math.min(16, z * 4.2));
    if (!S.room.interior) for (const n of S.npcs.concat(S.guests)) if (n.st) { const d = Math.hypot(n.st.x - m.x, n.st.y - m.y); if (d < 5) text(n.def.n, (n.st.x * T - cx) * z, (n.st.y * T - cy - 33) * z, '#fff8e0', fs, (5 - d) * 1.6); }
    // 目标卡指着的地方离得远时，主角身边画一个小箭头
    const tg = !S.room.interior && !BI.U.blocking() && BI.game.goalTarget && BI.game.goalTarget();
    if (tg) {
      const dx = tg[0] - m.x, dy = tg[1] - m.y, d = Math.hypot(dx, dy);
      if (d > 6) {
        const ux = dx / d, uy = dy / d, bob = Math.sin(clock * 5) * 2.5, R0 = 30 * z / 3 + 22 + bob, X = (m.x * T - cx) * z + ux * R0, Y = (m.y * T - 12 - cy) * z + uy * R0, k = Math.max(7, z * 3.2);
        og.save(); og.translate(X, Y); og.rotate(Math.atan2(uy, ux)); og.globalAlpha = Math.min(1, (d - 6) / 2) * 0.92;
        og.beginPath(); og.moveTo(k * 1.25, 0); og.lineTo(-k * 0.8, -k); og.lineTo(-k * 0.35, 0); og.lineTo(-k * 0.8, k); og.closePath();
        og.lineWidth = 3; og.strokeStyle = 'rgba(50,34,30,0.9)'; og.stroke(); og.fillStyle = '#ffe070'; og.fill(); og.restore(); og.globalAlpha = 1;
      }
    }
    for (const f of S.floats) { const k = Math.min(1, f.t * 5), pop = 1 + (f.big ? 0.9 : 0.35) * (1 - k), bo = f.big ? Math.abs(Math.sin(f.t * 10)) * Math.max(0, 1 - f.t * 1.6) * 9 : 0; text(f.text, (f.x * T - cx) * z + (f.dx || 0) * f.t * z * 14, (f.y * T - cy) * z - (1 - Math.pow(1 - Math.min(1, f.t / 1.4), 2.5)) * 34 - bo, f.col, (fs + 1) * pop * (f.big || 1), Math.min(1, (1.4 - f.t) * 2.5)); }
    if (S.fishing && S.fishing.state === 'bite') text('❗', (m.x * T - cx) * z, (m.y * T - cy - 36) * z - Math.abs(Math.sin(clock * 14)) * 5, '#ff5a4a', fs * 2);
    if (S.hold) text(D.ITEMS[S.hold.id].n, (m.x * T - cx) * z, (m.y * T - cy - 50) * z, '#fff8b0', fs + 2, S.hold.t * 6);
    if (!S.room.interior) for (const b of W.BUILD) if ((b.name || b.owner) && W.bState(b)) { const X = ((b.x + b.w / 2) * T - cx) * z, Y = ((b.y + b.h) * T - cy - (W.bState(b) === 'tent' ? 50 : b.type === 'house' ? 66 : b.type === 'shop' ? 80 : 88)) * z, d = Math.hypot(b.x + b.w / 2 - m.x, b.y + b.h - m.y); if (X > -100 && X < WW + 100 && d < 7.5) text(b.name || S.save.name + (W.has('home') ? '的家' : '的帐篷'), X, Y, '#fff8e0', fs, (7.5 - d) * 1.2); }
    if (BI.P) BI.P.overlay(og, text, cx, cy, z, clock, fs);
    // 转场：以主角为圆心张开的圆
    if (S.fade > 0) {
      const f = Math.min(1, S.fade), k = 1 - f;
      og.fillStyle = '#17121f';
      if (k < 0.004) og.fillRect(0, 0, WW, HH);
      else { og.beginPath(); og.rect(0, 0, WW, HH); og.arc((m.x * T - cx) * z, (m.y * T - cy - 12) * z, Math.hypot(WW, HH) * k * k * (0.35 + 0.65 * k) + 2, 0, PI * 2, true); og.fill('evenodd'); }
    }
  }
})();
