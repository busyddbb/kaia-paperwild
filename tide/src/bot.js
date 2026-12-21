/* 潮汐灯塔 — 主角机器人
   在玩家自己的浏览器里把 3D 模型现场渲染成一帧帧贴图，所以怎么改装都行。
   js/bot.js 是打包结果（含 three.js，MIT 许可），改这里以后跑 ./build-bot.sh */
import * as B from './robot.js';
const BI = (window.BI = window.BI || {}), BOT = (BI.BOT = { ok: false, HD: 3, PAL: B.PAL, TOP: B.TOP, EYE: B.EYE, BACK: B.BACK, look: { pal: 0, top: 0, eye: 0, back: 0 } });
const PI = Math.PI, S = Math.sin, C = Math.cos, W = 76, H = 76, VH = 3.9, SS = 2; let sc = null, R = null, shot = 0; const cache = new Map();
// 每个动作有几帧
const N = (BOT.N = { idle: 8, walk: 12, cut0: 6, cut1: 6, cut2: 7, dash: 1, hurt: 1, cheer: 8, down: 1 });
const lerp = (ks, u) => { let i = 0; while (i < ks.length - 2 && u > ks[i + 1][0]) i++; const [a, p] = ks[i], [b, q] = ks[i + 1], k = Math.max(0, Math.min(1, (u - a) / (b - a))), e = k * k * (3 - 2 * k), o = {}; for (const n of new Set([...Object.keys(p), ...Object.keys(q)])) o[n] = (p[n] || 0) + ((q[n] || 0) - (p[n] || 0)) * e; return o; };
const POSE = {
  idle: (i) => { const a = i / 8 * 2 * PI, b = S(a); return { by: b * 0.018, hup: S(a - 0.6) * 0.014, hz: S(a - 0.4) * 1.6, Az: 13 + b * 3, Bz: 13 + b * 3, Ae: -16, Be: -16, prop: i * 15, face: i === 6 ? 'blink' : 'idle' }; },
  walk: (i) => { const a = i / 12 * 2 * PI, s = S(a), c = C(a); return { by: -Math.abs(s) * 0.05 + 0.02, lean: 7, hipZ: c * 3.5, hipY: s * 7, cy: -s * 13, hx: -5, hy: s * 5, hz: -c * 3, lz: -c * 5, Lx: -s * 38, Lk: Math.max(0, -c) * 46 + 4, Mx: s * 38, Mk: Math.max(0, c) * 46 + 4, Ly: Math.max(0, -c) * 0.05, My: Math.max(0, c) * 0.05, Ax: s * 44, Bx: -s * 44, Ae: -38, Be: -38, Az: 12, Bz: 12, prop: i * 60 }; },
  cut0: (i) => Object.assign(lerp([[0, { Ax: -72, Az: 78, Ae: -20, cy: -44, lean: 2, hy: 26, Lx: 14, Mx: -16, Bx: -30, Be: -60 }], [0.45, { Ax: -86, Az: -12, Ae: -6, cy: 26, lean: 12, hy: -14, Lx: -26, Lk: 12, Mx: 26, Bx: 34, Be: -30, by: -0.05 }], [0.7, { Ax: -78, Az: -42, Ae: -14, cy: 46, lean: 9, hy: -26, Lx: -24, Lk: 12, Mx: 24, Bx: 38, Be: -30, by: -0.04 }], [1, { Ax: -30, Az: 0, Ae: -30, cy: 14, Lx: -8, Mx: 8, Bz: 12 }]], i / 5), { blade: i === 5 ? 0.6 : 1, face: 'focus' }),
  cut1: (i) => Object.assign(lerp([[0, { Ax: -78, Az: -44, Ae: -22, cy: 46, lean: 6, hy: -26, Lx: -20, Mx: 20, Bx: 30, Be: -30 }], [0.45, { Ax: -88, Az: 34, Ae: -4, cy: -20, lean: 12, hy: 14, Lx: 24, Mx: -28, Mk: 12, Bx: -30, Be: -60, by: -0.05 }], [0.7, { Ax: -74, Az: 82, Ae: -8, cy: -46, lean: 8, hy: 28, Lx: 24, Mx: -26, Mk: 12, Bx: -36, Be: -60, by: -0.04 }], [1, { Ax: -26, Az: 30, Ae: -30, cy: -14, Lx: 8, Mx: -8, Bz: 12 }]], i / 5), { blade: i === 5 ? 0.6 : 1, face: 'focus' }),
  cut2: (i) => Object.assign(lerp([[0, { Ax: -188, Az: 10, Ae: -34, lean: -12, cy: -16, hx: 6, Lx: 10, Mx: -14, Bx: -150, Be: -30, by: 0.05, y: 0.12 }], [0.3, { Ax: -160, Az: 4, Ae: -10, lean: 4, cy: -4, Lx: -10, Mx: 14, Bx: -110, Be: -20, y: 0.16 }], [0.5, { Ax: -58, Az: -8, Ae: 0, lean: 24, cy: 16, hx: -14, Lx: -36, Lk: 22, Mx: 34, Mk: 8, Bx: 30, Be: -20, by: -0.12 }], [0.8, { Ax: -44, Az: -10, Ae: 0, lean: 22, cy: 18, hx: -14, Lx: -34, Lk: 22, Mx: 32, Mk: 8, Bx: 34, Be: -20, by: -0.12 }], [1, { Ax: -26, Az: 8, Ae: -24, lean: 6, Lx: -10, Mx: 10, Bz: 12 }]], i / 6), { blade: i === 6 ? 0.7 : 1.25, face: 'focus' }),
  dash: () => ({ lean: 34, hx: -22, Lx: 34, Lk: 30, Mx: -34, Mk: 52, Ax: 62, Bx: 62, Az: 24, Bz: 24, Ae: -10, Be: -10, by: -0.06, prop: 40, lx: -20, face: 'focus' }),
  hurt: () => ({ lean: -16, hx: -10, hz: 9, Ax: -40, Bx: -40, Az: 62, Bz: 62, Lx: -26, Mx: 12, Mk: 20, face: 'hurt' }),
  cheer: (i) => { const z = Math.abs(S(i / 8 * 2 * PI)), q = S(i / 8 * 2 * PI); return { y: z * 0.24, Ax: -168, Bx: -168, Az: 24 + z * 16, Bz: 24 + z * 16, Ae: -10, Be: -10, Lz: z * 13, Mz: z * 13, Lk: z * 16, Mk: z * 16, hz: q * 9, hipZ: q * 4, prop: i * 50, face: 'happy' }; },
  down: () => ({ y: -0.02, by: -0.3, lean: 26, hx: 22, hz: 10, Lx: -84, Mx: -84, Lz: 14, Mz: 14, Ly: -0.3, My: -0.3, Ax: 0, Bx: 0, Az: 26, Bz: 26, face: 'hurt' }),
};
const boot = () => { if (sc || BOT.dead) return !!sc; try { sc = B.scene(W * BOT.HD * SS, H * BOT.HD * SS, { vh: VH, el: 24, ow: 0.026 }); sc.r.domElement.addEventListener('webglcontextlost', () => { BOT.ok = false; BOT.dead = 1; }); BOT.ok = true; } catch (e) { BOT.dead = 1; BOT.ok = false; } return BOT.ok; };
const LENS = { old: '#ffb04a', xian: '#5ff0d0', magic: '#c88aff', alien: '#9aff6a', tech: '#4ad0ff', city: '#ff6ab4' };
const model = () => { if (R) return; R = B.makeRobot(BOT.look); sc.s.add(R.root); };
BOT.set = (look) => { Object.assign(BOT.look, look); if (R) { sc.s.remove(R.root); R.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); R.tex.dispose(); R = null; } cache.clear(); };
let world = 'old'; BOT.world = (w) => { if (w !== world) { world = w; cache.clear(); } };
const render = (p, yaw) => { model(); const c = LENS[world] || '#59f0e0'; R.lens.emissive.set(c); R.bladeM.color.set(c).lerp(new R.bladeM.color.constructor('#ffffff'), 0.45); const f = (p.face || 'idle') + c; if (R.f !== f) { R.f = f; B.face(R, p.face || 'idle', '#7ff5e6'); } B.pose(R, Object.assign({}, p, { yaw })); sc.r.render(sc.s, sc.cam); };
const EL = 24 * PI / 180, footPx = (H / 2) + (1.05 * C(EL)) * H / VH;
BOT.ax = W / 2; BOT.ay = footPx - 0.5; BOT.w = W; BOT.h = H;
const YAW = [64, 38, 0, -38, -64, -130, 180, 130]; // 侧身时稍微转向镜头，看得到脸
// 取一帧：动作、角度（0 右，π/2 下）、第几帧
BOT.fr = (pose, ang, i) => { if (!boot()) return null; const d = ((Math.round(ang / (PI / 4)) % 8) + 8) % 8, k = pose + d + '_' + i; let q = cache.get(k); if (!q) { const t0 = performance.now(); render(POSE[pose](i), YAW[d]); q = document.createElement('canvas'); q.width = W * BOT.HD; q.height = H * BOT.HD; const g = q.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(sc.r.domElement, 0, 0, q.width, q.height); q.hd = BOT.HD; cache.set(k, q); if (shot++ > 3) BOT.cost += (performance.now() - t0 - BOT.cost) * 0.2; } return q; };
// 空闲时先把常用的帧准备好，跑起来不卡
const ORDER = []; for (const p of ['idle', 'walk', 'cut0', 'cut1', 'cut2', 'dash', 'hurt', 'cheer']) for (let d = 0; d < 8; d++) for (let i = 0; i < N[p]; i++) ORDER.push([p, d, i]);
let turn = 0; BOT.cost = 0; BOT.warm = (ms) => { if (BOT.dead) return 1; if (BOT.cost > 20 && turn++ % 12) return 0; const t = performance.now(); let n = 0; for (const [p, d, i] of ORDER) { if (cache.has(p + d + '_' + i)) { n++; continue; } if (performance.now() - t > ms) break; BOT.fr(p, d * PI / 4, i); n++; } return n / ORDER.length; };
// 改装界面里的大图：慢慢转，时不时挥手、挥刀
BOT.show = (cv, t, yaw) => { if (!boot()) return false; const u = t % 9, p = u > 6 && u < 7.6 ? POSE.cheer(((u - 6) * 10 | 0) % 8) : POSE.idle((t * 6 | 0) % 8); render(p, yaw); const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.clearRect(0, 0, cv.width, cv.height); const w = sc.r.domElement.width, h = sc.r.domElement.height, z = 0.93; const sw = w * z * Math.min(1, cv.width / cv.height), sh = h * z; g.drawImage(sc.r.domElement, (w - sw) / 2, h * 0.0, sw, sh, 0, 0, cv.width, cv.height); return true; };
BOT.count = () => shot; BOT.POSE = POSE; BOT.raw = (p, yaw) => { boot(); render(p, yaw); return sc.r.domElement; };
