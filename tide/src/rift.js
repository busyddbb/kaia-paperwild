// 裂变：选中一个世界，月亮裂开一道缝，一圈光从月亮脚下扫过全岛。光走过的地方，草、树、沙、水、天都换成那个世界的
import { V, U, BI, M, PI, cl, lerp, ss, col, Kit, fx, LITE, rng } from './core.js';
/* 每个世界十三种颜色：0-3 草（暗、中、亮、草丘） 4 浅水 5 深水 6-7 绿叶（暗、亮） 8-9 花树（暗、亮） 10 沙 11 石 12 发光
   k 地上的花纹  top 天顶 fog 远处 nf 夜里的远处 sun 阳光 */
export const PAL = {
  old: { k: 0, c: ['#3f9a52', '#74c455', '#a4d65e', '#6fc27a', '#3fc4b8', '#0f5a86', '#2f8a4c', '#a4dc58', '#d2502a', '#ffc24a', '#ffffff', '#ffffff', '#ffd27a'], top: '#216bcc', fog: '#a8dbe6', nf: '#4a5596', sun: '#ffe6bd' },
  xian: { k: 1, c: ['#2a9684', '#66cfa8', '#c0f2cc', '#94e6cc', '#86ecd2', '#0e6a78', '#1f8a78', '#92ecbc', '#f08ab0', '#fff0f6', '#d6f6ea', '#c4ecec', '#c8fff0'], top: '#4aa6b4', fog: '#cdeee4', nf: '#3a6a8a', sun: '#fff0d4' },
  magic: { k: 2, c: ['#4640a4', '#6e62d0', '#a28cf0', '#8c7ce8', '#7c8cf0', '#2c2c84', '#3438a0', '#8c9cff', '#9434bc', '#ff9cf0', '#c6a8f8', '#b8a4f0', '#ffe9a0'], top: '#4a3ab0', fog: '#b6a8ea', nf: '#4a3a9a', sun: '#ffdcf0' },
  alien: { k: 3, c: ['#6c2a74', '#aa4488', '#ea8296', '#cc68ac', '#5ae49a', '#0f5a5c', '#0c8478', '#78ffc0', '#74b418', '#e6ff70', '#ffc6b6', '#dca4c8', '#9aff6a'], top: '#9a467a', fog: '#f0bcae', nf: '#5a2a6a', sun: '#ffd2a4' },
  tech: { k: 4, c: ['#34608e', '#5488b2', '#86bed8', '#66a6ca', '#46c4ff', '#0a3f8c', '#1a66b4', '#7ee8ff', '#8498c0', '#f2faff', '#a6c0ea', '#a4bce8', '#5af0ff'], top: '#1a4a9a', fog: '#a8d0f0', nf: '#1f3a7a', sun: '#eaf4ff' },
  city: { k: 5, c: ['#2fa86a', '#5ecb70', '#a2e67a', '#74d690', '#dca0dc', '#54469e', '#2aa878', '#9cf0a2', '#ff5a9a', '#ffd2e6', '#ffc4d4', '#e2cef0', '#ff7ab8'], top: '#ee8496', fog: '#ffc8cc', nf: '#6a3a8a', sun: '#ffcf9c' },
};
const C3 = {}; for (const w in PAL) C3[w] = { c: PAL[w].c.map((q) => { const v = col(q); return new V.Vector3(v.r, v.g, v.b); }), top: col(PAL[w].top), fog: col(PAL[w].fog), nf: col(PAL[w].nf), sun: col(PAL[w].sun) };
const FULL = 62, DUR = 3.4; // 扫完全岛的半径和时间
export const SKY = { top: col(PAL.old.top), fog: col(PAL.old.fog), nf: col(PAL.old.nf), sun: col(PAL.old.sun) };
let A = 'old', B = 'old', deco = null;
const load = (arr, w) => C3[w].c.forEach((v, i) => arr[i].copy(v));
load(U.uRA.value, 'old'); load(U.uRB.value, 'old');
/* —— 每个世界散在岛上的小景：跟着光圈长出来，下一次裂变再缩回去 —— */
const S = Math.sin, C = Math.cos, GOLD = '#f0b54a', ST = ['#d9d0ce', '#b9aeb8', '#8f859c'], WD = ['#c08a56', '#9a6640', '#6c4432'], INK = '#2a2140';
const DECO = {
  old: [
    (k) => { k.box(0.72, 0.2, 0.72, ST[2], 0, 0.1, 0).cyl(0.24, 0.28, 0.95, ST[1], 0, 0.66, 0, { n: 12, c2: ST[0] }).tor(0.28, 0.05, ST[0], 0, 0.24, 0, { r: [PI / 2, 0, 0], n: 16 }).rock(0.24, ST[0], 0.02, 1.14, 0, { d: 1, s: [1.1, 0.6, 1] }).rock(0.14, '#7fb062', 0.18, 0.24, 0.24, { d: 1, s: [1.4, 0.4, 1] }); for (let i = 0; i < 6; i++) k.box(0.03, 0.7, 0.03, ST[2], C(i * 1.05) * 0.255, 0.66, S(i * 1.05) * 0.255, { b: 0, ink: 0 }); },
    (k) => { k.cyl(0.035, 0.045, 1.7, WD[1], 0, 0.85, 0, { n: 7 }).cyl(0.03, 0.03, 0.6, WD[1], 0.2, 1.62, 0, { n: 6, r: [0, 0, PI / 2] }).sph(0.06, GOLD, 0, 1.74, 0, { n: 8 }).ext([[0, 0], [0.42, 0], [0.42, -0.82], [0.21, -0.98], [0, -0.82]], 0.03, '#d8443a', 0.04, 1.58, 0, { b: 0.008, c2: '#f07a4a' }).cyl(0.11, 0.11, 0.05, '#ffe2a0', 0.25, 1.18, 0, { n: 14, r: [PI / 2, 0, 0], ink: 0 }); },
    (k) => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.1 + (i % 4) * 0.12; k.sph(0.075, ['#e8602e', '#ffb03c', '#f08a3a'][i % 3], C(a) * r, 0.04, S(a) * r, { n: 6, s: [1.3, 0.25, 0.9], r: [0, a, 0.2], ink: 0 }); } },
  ],
  xian: [
    (k) => { k.rock(0.42, '#8fb0b0', 0, 1.15, 0, { d: 2, s: [1.2, 0.75, 1.1], c2: '#dff4ec' }).cone(0.36, 0.62, '#7a9aa0', 0, 0.78, 0, { n: 8, r: [PI, 0, 0], j: 0.04 }).sph(0.4, '#6cc8a0', 0, 1.36, 0, { n: 12, s: [1.15, 0.36, 1.05], c2: '#c0f2cc' }).tube([[0, 1.42, 0], [0.08, 1.66, 0], [-0.06, 1.88, 0.02]], 0.045, WD[1], { n: 6 }); for (const [x, y, r] of [[-0.24, 1.86, 0.2], [0.2, 1.98, 0.17], [-0.02, 2.12, 0.15]]) k.sph(r, '#2f9a80', x, y, 0, { n: 10, s: [1.35, 0.5, 1.1], c2: '#8ae8b4' }); for (const [x, z] of [[0.3, 0.2], [-0.32, -0.1], [0.05, -0.34]]) k.sph(0.16, '#ffffff', x * 1.6, 0.98, z * 1.6, { n: 9, s: [1.5, 0.6, 1.1], ink: 0, em: 0.25 }); },
    (k) => { for (let i = 0; i < 5; i++) { const a = i * 1.26, r = 0.16 + (i % 2) * 0.1, h = 1.3 + (i % 3) * 0.34, x = C(a) * r, z = S(a) * r, l = C(a) * 0.1; for (let j = 0; j < 4; j++) k.cyl(0.045, 0.05, h / 4 - 0.02, j % 2 ? '#7cc878' : '#68b86c', x + l * j * 0.4, h / 8 + j * h / 4, z, { n: 7, r: [0, 0, -l * 0.5] }); for (let j = 0; j < 4; j++) { const b = a + j * 1.5; k.sph(0.16, '#7ad48a', x + l * 1.5 + C(b) * 0.16, h * (0.72 + j * 0.08), z + S(b) * 0.16, { n: 6, s: [1.5, 0.22, 0.5], r: [0, -b, -0.35], c2: '#c0f2b0', ink: 0 }); } } },
    (k) => { for (let i = 0; i < 6; i++) { const a = i * 1.05; k.sph(0.1, '#ff8ab0', C(a) * 0.11, 0.17, S(a) * 0.11, { n: 7, s: [1.25, 0.34, 0.75], r: [0, -a, 0.45], c2: '#ffd2e0', ink: 0 }); } k.sph(0.055, '#ffd45a', 0, 0.19, 0, { n: 7, em: 0.5, ink: 0 }); for (const a of [0.4, 2.5, 4.6]) k.sph(0.13, '#3aa884', C(a) * 0.2, 0.05, S(a) * 0.2, { n: 7, s: [1.4, 0.22, 0.65], r: [0, -a, 0.16], c2: '#8ae8b4', ink: 0 }); }, // 灵草：粉花绿叶，跟白纸鹤分得开
  ],
  magic: [
    (k) => { for (let i = 0; i < 6; i++) { const a = i * 1.05, t = i ? 0.4 : 0.04, h = i ? 0.5 + (i % 3) * 0.16 : 1.15; k.push(C(a) * t * 0.5, -0.04, S(a) * t * 0.5, S(a) * t, a, -C(a) * t); k.cyl(0.1, 0.15, h, i % 2 ? '#ff8ae8' : '#8a7cff', 0, h / 2, 0, { n: 6, flat: 1, em: 0.4, c2: '#f4e4ff' }).cone(0.1, 0.22, '#fbeeff', 0, h + 0.11, 0, { n: 6, flat: 1, em: 0.45 }); k.pop(); } },
    (k) => { k.cyl(0.03, 0.04, 1.35, '#4a3a7a', 0, 0.68, 0, { n: 7 }).tube([[0, 1.3, 0], [0.04, 1.56, 0], [0.24, 1.62, 0], [0.32, 1.46, 0]], 0.028, '#4a3a7a', { n: 6 }).cyl(0.02, 0.1, 0.08, GOLD, 0.32, 1.42, 0, { n: 6 }).sph(0.13, '#ffe9a0', 0.32, 1.26, 0, { n: 12, s: [1, 1.15, 1], em: 1.3 }).tor(0.13, 0.018, GOLD, 0.32, 1.26, 0, { n: 14, ink: 0 }).cone(0.05, 0.1, GOLD, 0.32, 1.06, 0, { n: 6, r: [PI, 0, 0] }); for (let i = 0; i < 5; i++) { const a = i * 1.26; k.sph(0.07, '#c89aff', C(a) * 0.12, 0.05, S(a) * 0.12, { n: 6, s: [1.4, 0.5, 0.8], ink: 0 }); } },
    (k) => { for (const [x, z, h] of [[0, 0, 0.26], [0.18, 0.1, 0.18], [-0.15, 0.12, 0.2]]) k.cyl(0.026, 0.036, h, '#f4e8ff', x, h / 2, z, { n: 7 }).sph(0.1, '#ff7ad8', x, h, z, { n: 10, s: [1, 0.66, 1], em: 0.5, c2: '#ffd0f6' }); },
  ],
  alien: [
    (k) => { for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3, h = 0.9 + (i % 3) * 0.4, q = 0.34 + (i % 2) * 0.12; k.tube([[C(a) * 0.12, -0.05, S(a) * 0.12], [C(a) * q, h * 0.45, S(a) * q], [C(a) * q * 0.7, h * 0.85, S(a) * q * 0.7], [C(a + 0.5) * q * 0.4, h * 1.05, S(a + 0.5) * q * 0.4], [C(a + 1) * q * 0.55, h * 0.92, S(a + 1) * q * 0.55]], (u) => 0.085 * (1 - u * 0.6), '#1f8a80', { n: 7, k: 14, c2: '#7affc0' }).sph(0.1, '#d8ff6a', C(a + 1) * q * 0.55, h * 0.88, S(a + 1) * q * 0.55, { n: 9, em: 1.2 }); } },
    (k) => { k.sph(0.34, '#d87ab8', 0, 0.36, 0, { n: 16, s: [1, 1.2, 1], c2: '#ffd0b0' }); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.sph(0.075, '#9aff6a', C(a) * 0.3, 0.2 + (i % 3) * 0.16, S(a) * 0.3, { n: 8, em: 1 }); } for (let i = 0; i < 5; i++) { const a = i * 1.257; k.tube([[C(a) * 0.2, 0.06, S(a) * 0.2], [C(a) * 0.46, 0.05, S(a) * 0.46], [C(a) * 0.62, -0.06, S(a) * 0.62]], (u) => 0.06 * (1 - u * 0.7), '#8a3a80', { n: 6, k: 6 }); } },
    (k) => { for (let i = 0; i < 5; i++) { const a = i * 1.3, h = 0.16 + (i % 3) * 0.1; k.tube([[C(a) * 0.1, 0, S(a) * 0.1], [C(a) * 0.16, h * 0.6, S(a) * 0.16], [C(a) * 0.24, h, S(a) * 0.24]], 0.02, '#1f8a80', { n: 5, k: 5 }).sph(0.055, '#c8ff70', C(a) * 0.25, h + 0.02, S(a) * 0.25, { n: 8, em: 1.2, ink: 0 }); } },
  ],
  tech: [
    (k) => { k.cyl(0.3, 0.36, 0.14, '#3c4c74', 0, 0.07, 0, { n: 6 }).box(0.3, 1.15, 0.3, '#dce6f4', 0, 0.7, 0, { b: 0.06 }).box(0.32, 0.05, 0.32, '#5af0ff', 0, 0.42, 0, { b: 0, em: 1.5, ink: 0 }).box(0.32, 0.05, 0.32, '#5af0ff', 0, 0.92, 0, { b: 0, em: 1.5, ink: 0 }).cyl(0.02, 0.02, 0.5, '#8a98b4', 0.06, 1.5, 0, { n: 6 }).sph(0.05, '#ff6a8a', 0.06, 1.78, 0, { n: 8, em: 1.6 }).tor(0.24, 0.022, '#5af0ff', 0, 1.36, 0, { r: [PI / 2, 0, 0], n: 20, em: 1.6, ink: 0 }); },
    (k) => { k.cyl(0.24, 0.3, 0.1, '#3c4c74', 0, 0.05, 0, { n: 12 }).cyl(0.17, 0.2, 0.05, '#5af0ff', 0, 0.12, 0, { n: 12, em: 1.5, ink: 0 }); for (const [y, s, r] of [[0.7, 0.26, 0.4], [1.12, 0.17, 0.9]]) k.box(s, s, s, '#9af4ff', 0, y, 0, { r: [0.6, r, 0.6], b: 0.02, em: 0.75 }); },
    (k) => { for (const [x, z, h] of [[0, 0, 0.09], [0.24, 0.14, 0.06], [-0.02, 0.28, 0.05]]) k.cyl(0.14, 0.14, h, '#d2deee', x, h / 2, z, { n: 6 }).cyl(0.06, 0.06, 0.02, '#5af0ff', x, h + 0.005, z, { n: 6, em: 1.5, ink: 0 }); },
  ],
  city: [
    (k) => { k.cyl(0.05, 0.07, 1.5, '#4a4a72', 0, 0.75, 0, { n: 8 }).box(0.92, 0.62, 0.12, '#2a2f5a', 0, 1.62, 0, { b: 0.05 }); const c = ['#ff6aa8', '#ffd23c', '#5ae0ff']; for (let i = 0; i < 3; i++) k.box(0.62 - i * 0.14, 0.07, 0.03, c[i], -0.04 - i * 0.05, 1.77 - i * 0.15, 0.075, { b: 0, em: 1.4, ink: 0 }); k.tor(0.09, 0.025, '#ff6aa8', 0.27, 1.5, 0.075, { n: 14, em: 1.5, ink: 0 }).cyl(0.18, 0.2, 0.08, '#4a4a72', 0, 0.04, 0, { n: 12 }); },
    (k) => { k.box(1.1, 0.07, 0.34, '#ffb07a', 0, 0.4, 0, { b: 0.025 }).box(1.1, 0.28, 0.06, '#ffb07a', 0, 0.68, -0.17, { b: 0.025, r: [-0.16, 0, 0] }); for (const s of [-1, 1]) k.box(0.07, 0.4, 0.32, '#4a4a72', s * 0.42, 0.2, 0, { b: 0.02 }); k.cyl(0.075, 0.06, 0.18, '#ff6aa8', 0.32, 0.53, 0.04, { n: 10 }).cyl(0.012, 0.012, 0.14, '#ffffff', 0.34, 0.66, 0.04, { n: 5, ink: 0 }); },
    (k) => { for (const [x, z, c] of [[0, 0, '#ff8ac0'], [0.18, 0.1, '#ffffff'], [-0.14, 0.12, '#ffd45a'], [0.05, -0.17, '#ffc0dc']]) k.cyl(0.014, 0.018, 0.2, '#4aa860', x, 0.1, z, { n: 5, ink: 0 }).sph(0.075, c, x, 0.22, z, { n: 8, s: [1, 0.6, 1] }).sph(0.03, '#ffb03c', x, 0.26, z, { n: 6, ink: 0 }); },
  ],
};
const decM = (sg) => { const m = LITE ? new V.MeshLambertMaterial({ vertexColors: true }) : new V.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); m.defines = Object.assign(m.defines || {}, { KIT: 1 }); return fx(m, { uniforms: { uDs: { value: sg } }, vhead: 'uniform float uDs;', vert: '{float k=clamp(rfD(instanceMatrix[3].xz)*.45,0.,1.);k=uDs>0.?(k<=0.?0.:k+sin(k*3.1416)*.35):1.-k;transformed*=max(k,.0001);}' }); };
// 小景摆在哪：石柱、灯牌这种大的靠边放，不挡路；小的撒在草地上
function sites() {
  const R = rng(77), Z = BI.Z, big = [], sm = [], ok = (x, z, d) => { const i = M.idx(x | 0, z | 0); if (!M.inb(x | 0, z | 0) || Z.props[i] || M.onRamp(x, z, 1.2)) return 0; if (Object.values(M.PLACE).some((p) => Math.hypot(p.c[0] - x, p.c[1] - z) < d + 2.4 || Math.hypot(p.bell[0] - x, p.bell[1] - z) < 2)) return 0; return 1; };
  for (let g = 0; g < 5000 && big.length < 46; g++) { const x = 5 + R() * 62, z = 9 + R() * 46, i = M.idx(x | 0, z | 0), h = M.h[i]; if (h < 1.5 || !ok(x, z, 1.4) || Math.hypot(x - 36, z - 26) < 9.5) continue; if (big.some((q) => Math.hypot(q[0] - x, q[1] - z) < 4.6) || Z.wild.T.some((q) => Math.hypot(q.x - x, q.y - z) < 1.3)) continue; big.push([x, z, R() * 6.28, 0.9 + R() * 0.35]); }
  for (let g = 0; g < 9000 && sm.length < (LITE ? 110 : 190); g++) { const x = 5 + R() * 62, z = 9 + R() * 46, i = M.idx(x | 0, z | 0), k = M.k[i]; if ((k !== 2 && k !== 3) || M.h[i] < 1.5 || !ok(x, z, 0) || Math.hypot(x - 36, z - 26) < 4.4) continue; if (sm.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.7)) continue; sm.push([x, z, R() * 6.28, 0.8 + R() * 0.5]); }
  return { big, sm };
}
export function makeRift(scene) {
  const mats = { 1: decM(1), '-1': decM(-1) }, at = sites(), geo = {}, mk = (w, sg) => { const g = geo[w] || (geo[w] = DECO[w].map((f, i) => { const k = new Kit(30 + i); f(k); return k.geo(0.016); })), X = new V.Matrix4(), q = new V.Quaternion(), e = new V.Euler(), p = new V.Vector3(), s = new V.Vector3(), G = new V.Group(); [at.big.filter((_, i) => i % 2 === 0), at.big.filter((_, i) => i % 2), at.sm].forEach((l, i) => { const m = new V.InstancedMesh(g[i], mats[sg], l.length); l.forEach(([x, z, r, k], j) => { p.set(x, M.hy(x, z) - 0.02, z); q.setFromEuler(e.set(0, i === 2 ? r : (r - 3.14) * 0.16, 0)); s.setScalar(k * (i === 2 ? 1 : 1.12)); m.setMatrixAt(j, X.compose(p, q, s)); }); m.receiveShadow = true; m.castShadow = i < 2 && !LITE; m.frustumCulled = false; G.add(m); }); scene.add(G); G.w = w; return G; };
  const drop = (G) => { if (!G) return; scene.remove(G); G.children.forEach((m) => m.dispose()); };
  // 光圈：一道立起来的光幕，跟着半径变大
  const N = 96, wg = new V.CylinderGeometry(1, 1, 1, N, 1, true), wm = new V.ShaderMaterial({ transparent: true, depthWrite: false, side: V.DoubleSide, blending: V.AdditiveBlending, uniforms: { uT: U.uT, tN: U.tN, c: { value: new V.Color() }, k: { value: 0 }, rr: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT,k,rr;uniform vec3 c;uniform sampler2D tN;void main(){float q=clamp(1.-u.y,0.,1.),n=texture2D(tN,vec2(u.x*rr*.55,u.y*.35-uT*.22)).b;float a=q*q*smoothstep(.32,.75,n+q*.32);a+=pow(q,14.)*.8;gl_FragColor=vec4(mix(c,vec3(1.),pow(q,6.)*.5)*a*k,1.);}' });
  const wall = new V.Mesh(wg, wm); wall.frustumCulled = false; wall.visible = false; wall.renderOrder = 7; scene.add(wall);
  const out = { r: 999, on: 0, w: null, FULL, DUR };
  const set = (a, b) => { A = a; B = b; load(U.uRA.value, a); load(U.uRB.value, b); U.uRk.value.set(PAL[a].k, PAL[b].k); U.uRg.value.copy(C3[b].c[12]); };
  out.sync = (St, dt, t) => {
    const w = St.world, rf = St.rift, act = rf && rf.r < FULL + 4;
    if (!act) { if (out.w !== w || out.on) { set(w, w); if (!deco || deco.w !== w) { drop(deco); deco = mk(w, 1); } else deco.children.forEach((m) => (m.material = mats[1])); drop(out.old); out.old = null; out.w = w; out.on = 0; } U.uRf.value.set(36, 26, 999, 0); wall.visible = false; }
    else { if (out.w !== w || !out.on) { set(rf.a, w); if (!deco || deco.w !== rf.a) { drop(deco); deco = mk(rf.a, 1); } drop(out.old); out.old = deco; out.old.children.forEach((m) => { m.material = mats[-1]; m.castShadow = false; }); deco = mk(w, 1); out.w = w; out.on = 1; } const r = rf.r, g = r <= 0 ? 0 : 1 - ss(FULL * 0.72, FULL + 2, r); U.uRf.value.set(36, 26, r, g); wall.visible = r > 0.5 && g > 0.01; if (wall.visible) { const h = 5.5 + 2 * ss(0, 20, r); wall.position.set(36, 1.4 + h / 2, 26); wall.scale.set(r, h, r); { const q = C3[w].c[12]; wm.uniforms.c.value.setRGB(q.x, q.y, q.z); } wm.uniforms.k.value = g * 1.1; wm.uniforms.rr.value = Math.max(6, Math.round(r)); } }
    const p = act ? ss(0, FULL * 0.62, Math.max(0, rf.r)) : 1, x = C3[A], y = C3[B]; for (const k of ['top', 'fog', 'nf', 'sun']) SKY[k].copy(x[k]).lerp(y[k], p); U.uTop.value.copy(SKY.top); out.p = p;
  };
  return out;
}
