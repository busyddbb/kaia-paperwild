// 雕好的小人：sculpt/ 里捏出来的网格 + 骨骼。一个角色一次绘制，关节处是连续的皮，不是拼起来的零件
import { V, PI, U, fx, BI } from './core.js';
const by = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a; };
const LIN = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
export const HU = { uFl: { value: 0 }, uFlC: { value: new V.Color('#ffffff') }, uTn: { value: new V.Vector4(1, 1, 1, 0) } };
const LIT = `{
    vec3 vd=normalize(uCam-vWP),r=reflect(-vd,N),b=A;float nv=max(0.,dot(N,vd)),k=r.y*.5+.5,d=mix(1.,.66,uNight);
    // 铜和金：上半映天、下半映地，中间一道亮线；亮漆：边上带一点反光
    vec3 env=mix(vec3(.40,.27,.26),vec3(1.5,1.42,1.32),smoothstep(.40,.60,k));env=mix(env,vec3(.80,1.,1.25),smoothstep(.72,.98,k)*.6);env*=d;
    outgoingLight=mix(outgoingLight,outgoingLight*.62+b*env*.62,vS.z);float f5=pow(1.-nv,4.);outgoingLight+=env*(f5*.42+.015)*vS.y;
    // 布和皮肤：边缘有一圈柔光，明暗交界透一点暖色
    float nl=dot(N,uSun);outgoingLight+=b*vec3(1.,.42,.30)*smoothstep(-.35,.05,nl)*smoothstep(.45,.05,nl)*.16*(1.-vS.z)*d;outgoingLight+=pow(1.-nv,3.)*mix(vec3(.42,.52,.62),vec3(.62,.58,.95),uNight)*(.35+.65*b)*smoothstep(-.6,.5,N.y)*.75;
    outgoingLight+=b*vS.w*mix(.7,1.6,uNight);outgoingLight*=mix(vec3(.36,.25,.33),vec3(1.),smoothstep(.0,.92,vS.x));`, ROUGH = (m, key) => { const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o(s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.82,.24,vS.y);'); }; m.customProgramCacheKey = () => key; return m; };
const figO = (x) => Object.assign({ rim: 0, vhead: 'attribute vec4 aS;varying vec4 vS;', vert: 'vS=aS;', fhead: 'varying vec4 vS;' }, x);
export const figM = ROUGH(fx(new V.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), figO({ uniforms: HU, fhead: 'varying vec4 vS;uniform float uFl;uniform vec3 uFlC;', light: LIT + 'outgoingLight+=b*uNight*.14;outgoingLight=mix(outgoingLight,uFlC*1.5,uFl);}' })), 'fig');
// 带贴图的小人：花样都画在贴图上，光照和上面同一套
const TXM = {}; const figT = (id) => TXM[id] || (TXM[id] = (() => { const D = BI.FIG[id], m = new V.MeshStandardMaterial({ map: texOf(D, 'tex'), roughness: 0.5 }); return ROUGH(fx(m, figO({ uniforms: HU, fhead: 'varying vec4 vS;uniform float uFl;uniform vec3 uFlC;uniform vec4 uTn;', light: LIT + 'outgoingLight+=b*uNight*.14;outgoingLight*=mix(vec3(1.),uTn.rgb,uTn.w*smoothstep(.22,.42,min(b.r,min(b.g,b.b)+.12))*(1.-vS.z));outgoingLight=mix(outgoingLight,uFlC*1.5,uFl);}' })), 'figt'); })());
// 图片在 BI.fig 里已经解好；没解好的（比如测试时直接塞脚本）等它来了再换上
export function texOf(D, k) { const im = (D._i = D._i || {})[k] || (D._i[k] = (() => { const q = new Image(); q.src = D[k]; return q; })()), t = new V.Texture(im); t.flipY = false; t.colorSpace = V.SRGBColorSpace; t.anisotropy = 8; const go = () => { t.needsUpdate = true; }; if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go); return t; }
// 一群一起画的版本：敌人、飞剑、飞拳
export const figI = (() => { const m = new V.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }); m.defines.IFX = 1; return ROUGH(fx(m, figO({ light: LIT + 'outgoingLight+=b*uNight*.16;}' })), 'figi'); })();
const inkOf = (inst) => { const m = new V.MeshBasicMaterial({ vertexColors: true, side: V.BackSide }); m.onBeforeCompile = (s) => { s.uniforms.uCam = U.uCam; s.uniforms.uNight = U.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uCam;').replace('#include <project_vertex>', `{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
#ifdef USE_SKINNING
vec3 on=objectNormal;
#else
vec3 on=normal;
#endif
transformed+=normalize(on)*clamp(distance(uCam,(modelMatrix*q).xyz)*.00085,.0055,.024);}
#include <project_vertex>`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;').replace('#include <opaque_fragment>', 'outgoingLight=pow(outgoingLight,vec3(1.25))*.20*mix(1.,.75,uNight)+vec3(.012,.006,.022);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'figink' + inst; return m; }, inkM = inkOf(0); export const inkI = inkOf(1);
const GEO = {}; // 网格只解一次，换来换去不用重算
const VAR = {}; // 机器人：同一份顶点，按头顶 / 背包 / 配色换索引和颜色
function geo(id, look, pal) { const B = base(id); if (!B.D.ref || !look) return B; const k = [look.pal, look.top, look.back].join(); if (VAR.k === k) return VAR.v; if (VAR.v) VAR.v.g.dispose(); const D = B.D, g = new V.BufferGeometry(), a = B.g.attributes, ix = B.g.index.array, L = ['', 'top' + look.top, 'back' + look.back].map((n) => D.grp[n]).filter(Boolean), I = new Uint16Array(L.reduce((s, q) => s + q[1], 0)); let o = 0; for (const [s, c] of L) { I.set(ix.subarray(s, s + c), o); o += c; } const col = new Float32Array(a.color.array), S = by(D.S), K = [null, ...D.ref.map((h, i) => { const f = new V.Color(h), t = new V.Color(pal[i] || h); return [t.r / Math.max(0.004, f.r), t.g / Math.max(0.004, f.g), t.b / Math.max(0.004, f.b)]; })]; for (let i = 0; i < S.length; i++) if (S[i]) for (let q = 0; q < 3; q++) col[i * 3 + q] = Math.min(1, col[i * 3 + q] * K[S[i]][q]); for (const n in a) g.setAttribute(n, n === 'color' ? new V.BufferAttribute(col, 3) : a[n]); g.setIndex(new V.BufferAttribute(I, 1)); g.userData.keep = 1; VAR.k = k; return (VAR.v = { g, f: B.f, D }); }
function base(id) {
  if (GEO[id]) return GEO[id]; const D = BI.FIG[id], n = D.n, P = new Uint16Array(by(D.P).buffer), N = new Int8Array(by(D.N).buffer), C = by(D.C), A = D.A ? by(D.A) : new Uint8Array(n).fill(255), M = D.M ? by(D.M) : new Uint8Array(n * 3), J = by(D.J), W = by(D.W), g = new V.BufferGeometry(), p = new Float32Array(n * 3), no = new Int8Array(n * 4), c = new Float32Array(n * 3), s = new Uint8Array(n * 4), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), k = D.sc / 65535;
  for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { p[i * 3 + q] = D.lo[q] + P[i * 3 + q] * k; no[i * 4 + q] = N[i * 3 + q]; c[i * 3 + q] = LIN[C[i * 3 + q]]; } s[i * 4] = A[i]; s[i * 4 + 1] = M[i * 3]; s[i * 4 + 2] = M[i * 3 + 1]; s[i * 4 + 3] = M[i * 3 + 2]; si[i * 4] = J[i * 2]; si[i * 4 + 1] = J[i * 2 + 1]; sw[i * 4] = W[i]; sw[i * 4 + 1] = 255 - W[i]; }
  g.setAttribute('position', new V.BufferAttribute(p, 3)); g.setAttribute('normal', new V.BufferAttribute(no, 4, true)); g.setAttribute('color', new V.BufferAttribute(c, 3)); g.setAttribute('aS', new V.BufferAttribute(s, 4, true)); if (D.U) g.setAttribute('uv', new V.BufferAttribute(new Uint16Array(by(D.U).buffer), 2, true)); if (D.bones.length) { g.setAttribute('skinIndex', new V.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new V.BufferAttribute(sw, 4, true)); } g.setIndex(new V.BufferAttribute(new Uint16Array(by(D.I).buffer), 1)); g.userData.keep = 1;
  let f = null; if (D.face) { f = new V.BufferGeometry(); const fp = new Float32Array(by(D.face.p).buffer), fn = new Int8Array(by(D.face.n).buffer), hd = (D.at && D.at.head) || [0, 0, 0], q = new Float32Array(fn.length); for (let i = 0; i < fp.length; i++) { fp[i] -= hd[i % 3]; q[i] = fn[i] / 127; } f.setAttribute('position', new V.BufferAttribute(fp, 3)); f.setAttribute('normal', new V.BufferAttribute(q, 3)); f.setAttribute('uv', new V.BufferAttribute(new Float32Array(by(D.face.uv).buffer), 2)); f.setIndex(new V.BufferAttribute(new Uint16Array(by(D.face.t).buffer), 1)); f.userData.keep = 1; } return (GEO[id] = { g, f, D });
}
// 同一份网格换一套槽位颜色：敌人每个时代一套，伙伴一套
export function retint(g, id, pal) { const { g: b, D } = base(id), c = b.attributes.color.array, o = g.attributes.color.array, S = D.S ? by(D.S) : [], K = [null, ...D.ref.map((h, i) => { const f = new V.Color(h), t = new V.Color(pal[i] || h); return [t.r / f.r, t.g / f.g, t.b / f.b]; })]; for (let i = 0; i < S.length; i++) for (let q = 0; q < 3; q++) o[i * 3 + q] = S[i] ? Math.min(1, c[i * 3 + q] * K[S[i]][q]) : c[i * 3 + q]; g.attributes.color.needsUpdate = true; return g; }
export function figTint(id, pal) { const b = base(id).g, g = new V.BufferGeometry(); for (const n in b.attributes) g.setAttribute(n, n === 'color' ? new V.BufferAttribute(new Float32Array(b.attributes.color.array), 3) : b.attributes[n]); g.setIndex(b.index); return retint(g, id, pal); }
// 不带骨骼的东西（武器、飞剑、树）
export const figGeo = (id) => base(id).g; export const figMesh = (id) => { const q = new V.Mesh(base(id).g, figM); q.castShadow = q.receiveShadow = true; q.add(new V.Mesh(base(id).g, inkM)); return q; };
export const hasFig = (id) => !!(BI.FIG && BI.FIG[id]);
export function makeFig(id, putFace, look, pal) {
  const { g, f, D } = geo(id, look, pal), R = { root: new V.Group(), look: { eye: 0 }, skin: 1, fig: 1, o: D.o, keep: [], sway: [], arm: {}, leg: {} }, B = {}, L = [], d = PI / 180;
  for (const b of D.bones) { const q = new V.Bone(); q.position.set(...b.at); (b.p ? B[b.p] : R.root).add(q); B[b.n] = q; L.push(q); if (b.sway) { const [x, w, fq, y, k] = b.sway; R.sway.push({ g: q, b: [0, 0, 0], x, w, f: fq, y, k, p: R.sway.length * 1.7 }); } }
  R.body = B.body; R.chest = B.chest; R.head = B.head; R.bone = B; const gr = (p, x, y, z) => { const q = new V.Group(); q.position.set(x, y, z); p.add(q); return q; }; R.lant = B.lant || gr(R.head, 0, D.o.top || 0.9, 0); R.prop = gr(R.chest, 0, 0.2, -0.3);
  for (const [k, s] of [['R', -1], ['L', 1]]) { R.arm[k] = { sh: B['sh' + k], el: B['el' + k], s }; R.leg[k] = { hp: B['hp' + k], kn: B['kn' + k], s }; } R.blade = gr(R.arm.R.el, 0, -D.o.hand, 0.02);
  B.shR.rotation.z = -D.bindA * d; B.shL.rotation.z = D.bindA * d; R.root.updateMatrixWorld(true); const sk = new V.Skeleton(L), BM = D.tex ? figT(id) : figM;
  for (const m of [BM, inkM]) { const q = new V.SkinnedMesh(g, m); q.frustumCulled = false; q.castShadow = q.receiveShadow = m === BM; R.root.add(q); q.bind(sk, new V.Matrix4()); if (m === BM) R.mesh = q; else R.ink = q; } B.shR.rotation.z = B.shL.rotation.z = 0;
  R.lampM = new V.MeshBasicMaterial({ color: '#ffe9a8' }); R.lens = new V.MeshBasicMaterial({ color: '#59f0e0' }); R.bladeM = new V.MeshBasicMaterial({ color: '#c8fff6' }); putFace(R, f, D, look); return R;
}
