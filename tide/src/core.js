// 画面核心：共用的光、水、雾、风，全场景的材质都打同一套补丁，所以颜色和光线永远是一致的
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const V = THREE, BI = (window.BI = window.BI || {}), M = BI.TM, PI = Math.PI;
export const cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const col = (c) => new V.Color(c);
// 手机画质：材质轻一档、灯少几盏、阴影取样少一些
export const LITE = !/[?&]hq/.test(location.search) && (matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory || 8) < 4 || /[?&]lite/.test(location.search));
if (LITE) V.ShaderChunk.shadowmap_pars_fragment = V.ShaderChunk.shadowmap_pars_fragment.replace(/shadow = \(\s*texture2DCompare\( shadowMap, uv, shadowCoord\.z \)[\s\S]*?\* \( 1\.0 \/ 9\.0 \);/, 'shadow = mix( mix( texture2DCompare( shadowMap, uv, shadowCoord.z ), texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ), f.x ), mix( texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ), texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ), f.x ), f.y );');
export const Matte = LITE ? V.MeshLambertMaterial : V.MeshStandardMaterial;

/* —— 细节贴图：R 石块边缘距离  G 石块编号  B 柔和噪声  A 细颗粒；四方连续 —— */
function detail() {
  const N = 256, C = 9, d = new Uint8Array(N * N * 4), R = rng(7), P = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) P.push([(i + 0.5 + (R() - 0.5) * 0.72) / C, (j + 0.5 + (R() - 0.5) * 0.72) / C, R()]);
  const G = (n) => { const q = new Float32Array(n * n).map(() => R()); return (x, y) => { x *= n; y *= n; const i = x | 0, j = y | 0, u = x - i, v = y - j, s = (t) => t * t * (3 - 2 * t), g = (a, b) => q[((b + n) % n) * n + ((a + n) % n)], U = s(u), W = s(v); return (g(i, j) * (1 - U) + g(i + 1, j) * U) * (1 - W) + (g(i, j + 1) * (1 - U) + g(i + 1, j + 1) * U) * W; }; }, a = G(5), b = G(11), c = G(23), e = G(64), f = G(128);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + 0.5) / N, v = (y + 0.5) / N, ci = (u * C) | 0, cj = (v * C) | 0; let d1 = 9, d2 = 9, id = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = P[((cj + j + C) % C) * C + ((ci + i + C) % C)]; let dx = Math.abs(p[0] - u), dy = Math.abs(p[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const q = Math.hypot(dx, dy) * C; if (q < d1) { d2 = d1; d1 = q; id = p[2]; } else if (q < d2) d2 = q; } const o = (y * N + x) * 4; d[o] = cl((d2 - d1) * 1.3, 0, 1) * 255; d[o + 1] = id * 255; d[o + 2] = cl(a(u, v) * 0.5 + b(u, v) * 0.3 + c(u, v) * 0.2, 0, 1) * 255; d[o + 3] = cl(e(u, v) * 0.6 + f(u, v) * 0.4, 0, 1) * 255; }
  const t = new V.DataTexture(d, N, N, V.RGBAFormat); t.wrapS = t.wrapT = V.RepeatWrapping; t.magFilter = V.LinearFilter; t.minFilter = V.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const HF = V.DataUtils.toHalfFloat, hm = new Uint16Array(M.PW * M.PH * 2), lv = new Float32Array(M.MW * M.MH * 4);
const tH = new V.DataTexture(hm, M.PW, M.PH, V.RGFormat, V.HalfFloatType), lvh = new Uint16Array(M.MW * M.MH * 4), tL = new V.DataTexture(lvh, M.MW, M.MH, V.RGBAFormat, V.HalfFloatType), tS = new V.DataTexture(M.SP, M.PW, M.PH, V.RGBAFormat);
for (const t of [tH, tL, tS]) { t.magFilter = t.minFilter = V.LinearFilter; t.wrapS = t.wrapT = V.ClampToEdgeWrapping; }
// 第二格存磨圆的高度：浪花边用它算，陡岸也不会一格一格的
const bA = new Float32Array(M.PW * M.PH); export const upH = (l) => { const W = M.PW, H = M.PH, h = M.H; let x0 = 0, x1 = W - 1, y0 = 0, y1 = H - 1; if (l) { x0 = W; y0 = H; x1 = y1 = 0; for (const [x, y] of l) { x0 = Math.min(x0, x * M.T - 3); x1 = Math.max(x1, x * M.T + M.T + 2); y0 = Math.min(y0, y * M.T - 3); y1 = Math.max(y1, y * M.T + M.T + 2); } x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1); } // 只动一小块就只算那一小块
  for (let y = Math.max(0, y0 - 2); y <= Math.min(H - 1, y1 + 2); y++) for (let x = x0, o = y * W; x <= x1; x++) bA[o + x] = (h[o + Math.max(0, x - 2)] + h[o + Math.min(W - 1, x + 2)] + 4 * (h[o + Math.max(0, x - 1)] + h[o + Math.min(W - 1, x + 1)]) + 6 * h[o + x]) / 16;
  for (let y = y0; y <= y1; y++) { const o = y * W, a = Math.max(0, y - 2) * W, b = Math.max(0, y - 1) * W, c = Math.min(H - 1, y + 1) * W, d = Math.min(H - 1, y + 2) * W; for (let x = x0; x <= x1; x++) { const i = o + x; hm[i * 2] = HF(h[i] / 1000); hm[i * 2 + 1] = HF((bA[a + x] + bA[d + x] + 4 * (bA[b + x] + bA[c + x]) + 6 * bA[i]) / 16000); } } tH.needsUpdate = true; }; export const upS = () => { tS.needsUpdate = true; };
// 每格一个像素：R 水面高度  G 电光  B 会被淹的预告  A 冰
export const LV = lv; export const upL = () => { for (let i = 0; i < lv.length; i++) lvh[i] = HF(lv[i]); tL.needsUpdate = true; };
const NL = LITE ? 4 : 10; export const U = {
  uT: { value: 0 }, uNight: { value: 0 }, uBeam: { value: 0 }, uBeamW: { value: 0.16 }, uSun: { value: new V.Vector3(-0.5, 0.75, 0.42).normalize() }, uSunC: { value: col('#fff0d2') }, uHero: { value: new V.Vector3(36, 3, 30) }, uCam: { value: new V.Vector3() }, uTgt: { value: new V.Vector3() },
  tH: { value: tH }, tL: { value: tL }, tS: { value: tS }, tN: { value: detail() }, uMap: { value: new V.Vector2(M.MW, M.MH) }, uFog: { value: col('#a9d8e8') }, uFogR: { value: new V.Vector2(34, 74) }, uDeep: { value: col('#0f5c92') }, uShal: { value: col('#3fc8c4') }, uFoam: { value: col('#ffffff') }, uRim: { value: 0.35 },
  uPL: { value: Array.from({ length: NL }, () => new V.Vector4(0, -99, 0, 1)) }, uPC: { value: Array.from({ length: NL }, () => new V.Vector3()) }, uOcc: { value: 0 }, uCold: { value: 0 }, uWorld: { value: col('#e0a050') },
  uRA: { value: Array.from({ length: 13 }, () => new V.Vector3()) }, uRB: { value: Array.from({ length: 13 }, () => new V.Vector3()) }, uRf: { value: new V.Vector4(36, 26, 999, 0) }, uRk: { value: new V.Vector2() }, uRg: { value: new V.Vector3() }, uTop: { value: col('#216bcc') }, uZap: { value: new V.Vector3(0.35, 1.05, 1.35) },
}; U.NL = NL;
export const COMMON = `
uniform float uT,uNight,uBeam,uBeamW,uRim,uOcc,uCold;uniform vec3 uSun,uSunC,uHero,uCam,uTgt,uFog,uDeep,uShal,uFoam,uWorld;uniform vec2 uMap,uFogR;uniform sampler2D tH,tL,tS,tN;uniform vec4 uPL[${NL}];uniform vec3 uPC[${NL}];uniform vec3 uRA[13],uRB[13],uRg,uTop,uZap;uniform vec4 uRf;uniform vec2 uRk;
float hAt(vec2 p){vec2 u=p/uMap;return (u.x<0.||u.y<0.||u.x>1.||u.y>1.)?-1.6:texture2D(tH,u).r;}
float hB(vec2 p){return texture2D(tH,p/uMap).g;}
vec4 lvAt(vec2 p){return texture2D(tL,p/uMap);}
// 裂变：离月亮多远就什么时候变。rfD>0 是光圈已经走过的地方，rfK 是换了几成，rfG 是光圈那一道亮边
float rfD(vec2 p){return uRf.w>0.||uRf.z<900.?uRf.z-length(p-uRf.xy)-(texture2D(tN,p*.05).b-.5)*4.:99.;}
float rfK(vec2 p){return smoothstep(0.,1.4,rfD(p));}
float rfG(vec2 p){if(uRf.w<=0.)return 0.;float d=rfD(p);return uRf.w*(exp(-d*d*2.2)*.95+smoothstep(-.2,.4,d)*exp(-max(0.,d)*.42)*.22);}
#define RC(i,k) mix(uRA[i],uRB[i],k)
// 树叶换颜色：绿叶一套，花树一套，明暗照旧
vec3 leafC(vec3 c,vec2 p){float k=rfK(p);float f=step(c.g,c.r);float t=mix(smoothstep(.06,.62,c.g),smoothstep(.3,1.,c.r),f);vec3 lo=mix(RC(6,k),RC(8,k),f),hi=mix(RC(7,k),RC(9,k),f);return mix(lo*.55,hi,t);}
// 云影：大片大片慢慢飘过去，晚上就没有了
float cloudS(vec2 p){vec2 q=p*.0125+vec2(uT*.0052,uT*.0021);return smoothstep(.50,.64,texture2D(tN,q).b*.8+texture2D(tN,q*2.7).b*.2)*(1.-uNight*.85);}
float caus(vec2 p){float a=texture2D(tN,p*.09+vec2(uT*.012,uT*.009)).r,b=texture2D(tN,p*.075-vec2(uT*.010,-uT*.013)+.37).r;return pow(1.-min(a,b),7.);}
// 月光：两道对着转的光束，夜里照到哪亮到哪
float beamAt(vec3 p){vec2 d=p.xz-vec2(36.,26.);float r=length(d),a=atan(d.y,d.x)-uBeam;a=abs(mod(a+1.5707963,3.14159265)-1.5707963);return smoothstep(uBeamW,uBeamW*.35,a)*smoothstep(1.6,4.,r)*(1.-smoothstep(13.,26.,r));}
vec3 lamps(vec3 p,vec3 n){vec3 c=vec3(0.);${LITE ? 'if(uNight<.02)return c;' : ''}for(int i=0;i<${NL};i++){vec3 d=uPL[i].xyz-p;float q=dot(d,d),r=uPL[i].w;float a=max(0.,1.-q/(r*r));c+=uPC[i]*a*a*(.45+.55*max(0.,dot(n,d*inversesqrt(q+.001))));}return c;}
vec3 fogged(vec3 c,vec3 p){float d=length(p.xz-uTgt.xz);float f=smoothstep(uFogR.x,uFogR.y,d);return mix(c,uFog,f);}
`;
/* 材质补丁。o.wind 随风摆  o.occ 挡住主角时变透明  o.water=0 不受水影响 */
export function fx(m, o = {}) {
  m.onBeforeCompile = (s) => {
    for (const k in U) if (U[k] && U[k].value !== undefined) s.uniforms[k] = U[k]; if (o.uniforms) Object.assign(s.uniforms, o.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COMMON}\nvarying vec3 vWP;\n#ifdef KIT\nattribute vec3 aM;varying vec3 vM;\n#endif\n#ifdef IFX\nattribute vec4 aFx;varying vec4 vFx;\n#endif\n${o.vhead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef KIT\nvM=aM;\n#endif\n#ifdef IFX\nvFx=aFx;\n#endif\n${o.vert || ''}`)
      .replace('#include <project_vertex>', `
      vec4 wp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
      #endif
      wp=modelMatrix*wp;
      ${o.wind ? `{float w=${o.wind};vec2 q=wp.xz;float g=texture2D(tN,q*.018+vec2(uT*.035,uT*.02)).b;float a=sin(uT*2.1+q.x*.7+q.y*.5)*.35+(g-.42)*2.6;wp.xz+=vec2(.85,.4)*a*w;${o.push ? `vec2 hd=wp.xz-uHero.xz;float hl=length(hd);float pu=smoothstep(1.05,.2,hl)*step(abs(wp.y-uHero.y),1.4)*step(.01,w);wp.xz+=hd/(hl+.01)*pu*.55*min(1.,w*3.);wp.y-=pu*w*.9;` : ''}}` : ''}
      vWP=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON}\nvarying vec3 vWP;\n#ifdef KIT\nvarying vec3 vM;\n#endif\n#ifdef IFX\nvarying vec4 vFx;\n#endif\n${o.fhead || ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${o.occ ? `{vec3 cd=normalize(uHero+vec3(0.,.8,0.)-uCam);vec3 hd=vWP-uCam;float al=dot(hd,cd);float hdist=length(uHero-uCam);float ac=length(hd-cd*al);float k=smoothstep(${o.occ === 2 ? '3.4,2.' : '2.3,1.2'},ac)*step(al,hdist-1.1)*uOcc;if(uOcc>1.5&&al<hdist-1.1)discard;if(k>0.){vec2 g=mod(floor(gl_FragCoord.xy),4.);float th=fract(dot(g,vec2(.25,.0625*3.))+.06);if(th<k*.8)discard;}}` : ''}\n${o.frag || ''}`)
      .replace('#include <opaque_fragment>', `
      {vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz);vec3 A=diffuseColor.rgb;${o.sky === 0 ? '' : 'outgoingLight*=mix(vec3(1.),vec3(.66,.72,.88),cloudS(vWP.xz+uSun.xz*vWP.y));'}
      outgoingLight+=A*lamps(vWP,N);
      float bm=beamAt(vWP)*uNight;outgoingLight+=A*vec3(1.,.80,.42)*bm*(.42+.3*max(0.,N.y*.4+.3));
      ${o.rim === 0 ? '' : 'float rm=pow(1.-max(0.,dot(N,normalize(uCam-vWP))),3.);outgoingLight+=A*rm*uRim*mix(vec3(.9,1.,1.1),vec3(.8,.75,1.15),uNight);'}
      #ifdef KIT
      outgoingLight+=vColor.rgb*vM.y*mix(.35,1.35,uNight);
      outgoingLight=mix(outgoingLight,vec3(.045,.03,.10)+vec3(.02,.03,.08)*uNight,vM.x);
      #endif
      ${o.light || ''}
      #ifdef IFX
      {float lu=dot(outgoingLight,vec3(.3,.59,.11));float fr=pow(1.-max(0.,dot(N,normalize(uCam-vWP))),2.);
      outgoingLight=mix(outgoingLight,vec3(.34,.78,1.)*(.35+lu*1.5)+vec3(.7,.95,1.)*fr*.8,vFx.y*.82);outgoingLight=mix(outgoingLight,vec3(.62,.57,.55)*(.18+lu*1.35),vFx.z*.92);
      outgoingLight=mix(outgoingLight,outgoingLight*.7+vec3(1.,.12,.2)*(.55+fr),max(0.,vFx.w));outgoingLight+=vec3(1.,.72,.60)*(fr*.6+lu*.05)*max(0.,-vFx.w);outgoingLight=mix(outgoingLight,outgoingLight*1.55+vec3(.40,.17,.10)*(.45+fr*1.4),clamp(vFx.x,0.,1.)*.95);}
      #endif
      ${o.water === 0 ? '' : `vec4 LQ=lvAt(vWP.xz);float wd=LQ.r-vWP.y;if(vWP.x<0.||vWP.z<0.||vWP.x>uMap.x||vWP.z>uMap.y)wd=uTgt.y*0.+${'lvAt(vec2(1.,1.)).r'}-vWP.y;
      if(wd>0.){float k=1.-exp(-wd*.62);vec3 cs=vec3(.75,1.,.92)*caus(vWP.xz+wd*.4)*max(0.,N.y)*exp(-wd*.5)*smoothstep(0.,.2,wd);outgoingLight+=A*cs*mix(.80,.20,uNight);outgoingLight*=mix(vec3(1.),vec3(.45,.86,.9),min(1.,wd*1.1));float rk=rfK(vWP.xz);outgoingLight=mix(outgoingLight,mix(RC(4,rk)*.5,RC(5,rk),min(1.,wd*.32))*mix(1.,.5,uNight),k);}
      else{outgoingLight*=mix(.66,1.,smoothstep(0.,.16,-wd+(1.-smoothstep(-3.,-.5,wd))));}`}
      {float rg=rfG(vWP.xz);if(rg>.01)outgoingLight+=(uRg*.85+vec3(.25)*rg)*rg*(.35+.9*dot(A,vec3(.33)));}
      outgoingLight=fogged(outgoingLight,vWP);}
      #include <opaque_fragment>`).replace('#include <fog_fragment>', '');
  };
  m.customProgramCacheKey = () => JSON.stringify([o.wind, o.push, o.occ, o.frag, o.light, o.vert, o.water, o.rim]) + (m.defines ? JSON.stringify(m.defines) : ''); return m;
}
/* —— 积木：所有模型都用它拼，合成一个网格，颜色、描边、发光写在顶点里 —— */
const T4 = new V.Matrix4(), E = new V.Euler(), QQ = new V.Quaternion();
const cache = {}, g0 = (k, f) => cache[k] || (cache[k] = f());
// 手机用的倒角方块：每条棱只切一刀，44 个三角形（原来 108 个），法线还是朝正面，看着一样圆润
const chamferL = (w, h, d, b) => { const a = [w / 2, h / 2, d / 2], P = [], N = [], I = [], id = (x, s, p, q) => x * 8 + (s > 0) * 4 + (p > 0) * 2 + (q > 0); for (let x = 0; x < 3; x++) for (const s of [-1, 1]) for (const p of [-1, 1]) for (const q of [-1, 1]) { const v = [0, 0, 0], n = [0, 0, 0], u = (x + 1) % 3, t = (x + 2) % 3; v[x] = s * a[x]; v[u] = p * (a[u] - b); v[t] = q * (a[t] - b); n[x] = s; P.push(...v); N.push(...n); }
  const at = (i) => new V.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), tri = (i, j, k) => { const A = at(i), B = at(j), C = at(k), m = A.clone().add(B).add(C); B.sub(A).cross(C.sub(A)).dot(m) > 0 ? I.push(i, j, k) : I.push(i, k, j); }, quad = (i, j, k, l) => { tri(i, j, k); tri(i, k, l); };
  for (let x = 0; x < 3; x++) for (const s of [-1, 1]) { quad(id(x, s, -1, -1), id(x, s, 1, -1), id(x, s, 1, 1), id(x, s, -1, 1)); const u = (x + 1) % 3; for (const p of [-1, 1]) { quad(id(x, s, p, -1), id(x, s, p, 1), id(u, p, 1, s), id(u, p, -1, s)); } } for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri(id(0, x, y, z), id(1, y, z, x), id(2, z, x, y));
  const g = new V.BufferGeometry(); g.setAttribute('position', new V.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new V.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; };
const chamfer = LITE ? (...a) => chamferL(...a) : (...a) => chamferH(...a);
const chamferH = (w, h, d, b) => { const g = new V.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, a = [w, h, d]; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)].map((q, j) => { const s = a[j] / 2, t = Math.abs(q) > s - 1e-4 ? 1 : 0; return [Math.sign(q), t, s]; }); const o = v.map(([s, t, r]) => (t ? r : r - b)); const n = v.filter((q) => q[1]).length; const k = n === 1 ? 0 : n === 2 ? b * 0.29 : b * 0.42; p.setXYZ(i, v[0][0] * (o[0] - (v[0][1] ? k : 0)), v[1][0] * (o[1] - (v[1][1] ? k : 0)), v[2][0] * (o[2] - (v[2][1] ? k : 0))); } g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < p.count; i++) { const e = [w, h, d].map((q, j) => { const c = [p.getX(i), p.getY(i), p.getZ(i)][j], l = q / 2 - b; return Math.max(0, Math.abs(c) - l + 1e-4) * Math.sign(c); }); const l = Math.hypot(...e); if (l > 0) N.setXYZ(i, e[0] / l, e[1] / l, e[2] / l); } return g; };
export class Kit {
  constructor(seed = 1) { this.l = []; this.R = rng(seed); this.m = new V.Matrix4(); this.st = []; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.m.clone()); this.m.multiply(T4.compose(new V.Vector3(x, y, z), QQ.setFromEuler(E.set(rx, ry, rz)), Array.isArray(s) ? new V.Vector3(...s) : new V.Vector3(s, s, s))); return this; }
  pop() { this.m = this.st.pop(); return this; }
  // o: r 旋转  s 缩放  ink 描边粗细  em 发光  j 顶点抖动  c2 顶部颜色  tone 深浅随机
  add(g, c, x = 0, y = 0, z = 0, o = {}) {
    g = g.clone(); if (g.index && o.flat) { g = g.toNonIndexed(); } if (o.j) { const p = g.attributes.position, sd = this.R() * 99; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), h = (k) => { const q = Math.sin(a * 12.99 + b * 78.2 + d * 37.7 + k + sd) * 43758.5; return q - Math.floor(q) - 0.5; }; p.setXYZ(i, a + h(1) * o.j, b + h(2) * o.j, d + h(3) * o.j); } } if (o.flat || o.j) g.computeVertexNormals();
    const p = g.attributes.position, n = p.count, C = new Float32Array(n * 3), A = new Float32Array(n * 3), a = col(c), b = o.c2 ? col(o.c2) : a, t = 1 + (this.R() - 0.5) * (o.tone == null ? 0.1 : o.tone); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1;
    for (let i = 0; i < n; i++) { const u = (p.getY(i) - y0) / yh, k = t * (o.ao === 0 ? 1 : 0.84 + 0.16 * u); C[i * 3] = lerp(a.r, b.r, u) * k; C[i * 3 + 1] = lerp(a.g, b.g, u) * k; C[i * 3 + 2] = lerp(a.b, b.b, u) * k; A[i * 3 + 1] = o.em || 0; A[i * 3 + 2] = o.w ? o.w * u : 0; }
    g.setAttribute('color', new V.BufferAttribute(C, 3)); g.setAttribute('aM', new V.BufferAttribute(A, 3)); for (const k in g.attributes) if (!['position', 'normal', 'color', 'aM'].includes(k)) g.deleteAttribute(k); if (!g.index) { const I = new (p.count > 65535 ? Uint32Array : Uint16Array)(p.count); for (let i = 0; i < I.length; i++) I[i] = i; g.setIndex(new V.BufferAttribute(I, 1)); }
    const s = o.s || 1, m = new V.Matrix4().compose(new V.Vector3(x, y, z), QQ.setFromEuler(E.set(...(o.r || [0, 0, 0]))), Array.isArray(s) ? new V.Vector3(...s) : new V.Vector3(s, s, s)); g.applyMatrix4(m).applyMatrix4(this.m); g.userData.ink = o.ink; g.userData.flat = o.flat || o.j; this.l.push(g); return this;
  }
  box(w, h, d, c, x, y, z, o = {}) { const b = o.b == null ? Math.min(w, h, d) * 0.16 : o.b; return this.add(b ? chamfer(w, h, d, b) : new V.BoxGeometry(w, h, d), c, x, y, z, o); }
  cyl(a, b, h, c, x, y, z, o = {}) { return this.add(new V.CylinderGeometry(a, b, h, o.n || 14, o.hs || 1, !!o.open), c, x, y, z, o); }
  cone(r, h, c, x, y, z, o = {}) { return this.add(new V.ConeGeometry(r, h, o.n || 14, o.hs || 1), c, x, y, z, o); }
  sph(r, c, x, y, z, o = {}) { return this.add(g0('s' + (o.n || 14), () => new V.SphereGeometry(1, o.n || 14, Math.round((o.n || 14) * 0.7))), c, x, y, z, Object.assign({}, o, { s: (Array.isArray(o.s) ? o.s : [1, 1, 1]).map((q) => q * r) })); }
  tor(r, t, c, x, y, z, o = {}) { return this.add(new V.TorusGeometry(r, t, o.m || 8, o.n || 24, o.arc || PI * 2), c, x, y, z, o); }
  lathe(p, c, x, y, z, o = {}) { return this.add(new V.LatheGeometry((o.hard ? p.map(([a, b]) => new V.Vector2(a, b)) : new V.SplineCurve(p.map(([a, b]) => new V.Vector2(a, b))).getPoints(o.k || 16)), o.n || 20), c, x, y, z, o); }
  tube(pts, r, c, o = {}) { const cv = new V.CatmullRomCurve3(pts.map((p) => new V.Vector3(...p)), !!o.closed), k = o.k || pts.length * 5, g = new V.TubeGeometry(cv, k, 1, o.n || 7, !!o.closed), p = g.attributes.position, P = cv.getSpacedPoints(k), rn = o.n || 7; for (let i = 0; i <= k; i++) { const u = i / k, rr = typeof r === 'function' ? r(u) : r; for (let j = 0; j <= rn; j++) { const q = i * (rn + 1) + j; p.setXYZ(q, P[i].x + (p.getX(q) - P[i].x) * rr, P[i].y + (p.getY(q) - P[i].y) * rr, P[i].z + (p.getZ(q) - P[i].z) * rr); } } return this.add(g, c, 0, 0, 0, o); }
  ext(pts, d, c, x, y, z, o = {}) { const s = new V.Shape(pts.map((p) => new V.Vector2(...p))), g = new V.ExtrudeGeometry(s, { depth: d, bevelEnabled: o.b !== 0, bevelSize: o.b || 0.03, bevelThickness: o.b || 0.03, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2); return this.add(g, c, x, y, z, o); }
  // 石头：多面体随机削几刀，棱角分明
  rock(r, c, x, y, z, o = {}) { const g = new V.IcosahedronGeometry(1, o.d || 2), p = g.attributes.position, cut = []; for (let i = 0; i < (o.cuts || 9); i++) { const v = new V.Vector3(this.R() - 0.5, (this.R() - 0.35) * 0.9, this.R() - 0.5).normalize(); cut.push([v, 0.62 + this.R() * 0.3]); } const q = new V.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); for (const [n, d] of cut) { const e = q.dot(n) - d; if (e > 0) q.addScaledVector(n, -e); } p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); const s = o.s || [1, 0.8, 1]; return this.add(g, c, x, y, z, Object.assign({ tone: 0.16 }, o, { s: s.map((k) => k * r), r: o.r || [0, this.R() * 6, 0] })); }
  geo(ink) { // ink>0：整体描边，用翻面的外壳
    const L = this.l.map((g) => g); if (ink) for (const g of this.l) { const w = g.userData.ink == null ? ink : g.userData.ink; if (!w) continue; const h = g.clone(), p = h.attributes.position, N = h.attributes.normal, a = h.attributes.aM, key = {}, kk = (i) => Math.round(p.getX(i) * 200) + ',' + Math.round(p.getY(i) * 200) + ',' + Math.round(p.getZ(i) * 200); for (let i = 0; i < p.count; i++) { const k = kk(i), q = key[k] || (key[k] = [0, 0, 0]); q[0] += N.getX(i); q[1] += N.getY(i); q[2] += N.getZ(i); } const ks = []; for (let i = 0; i < p.count; i++) ks.push(key[kk(i)]); for (let i = 0; i < p.count; i++) { const q = ks[i], l = Math.hypot(...q) || 1; p.setXYZ(i, p.getX(i) + q[0] / l * w, p.getY(i) + q[1] / l * w, p.getZ(i) + q[2] / l * w); a.setXYZ(i, 1, 0, a.getZ(i)); } { const t = h.index.array; for (let i = 0; i < t.length; i += 3) { const s = t[i + 1]; t[i + 1] = t[i + 2]; t[i + 2] = s; } } L.push(h); }
    const g = mergeGeometries(L, false); g.computeBoundingSphere(); return g; }
  mesh(mat, ink) { const m = new V.Mesh(this.geo(ink), mat); m.castShadow = m.receiveShadow = true; return m; }
}
const kitM = (o, p) => { const m = LITE && !(p && p.roughness < 0.5) ? new V.MeshLambertMaterial({ vertexColors: true }) : new V.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: 0.78, metalness: 0 }, p)); m.defines = Object.assign(m.defines || {}, { KIT: 1 }, o.def); return fx(m, o); };
// 绿的部分跟着世界换颜色，木头和石头不动
const LEAFV = '#ifdef USE_INSTANCING\nif(vColor.g>max(vColor.r,vColor.b)*1.12)vColor.rgb=leafC(vColor.rgb,instanceMatrix[3].xz);\n#endif\n';
export const MAT = { kit: kitM({}), occ: kitM({ occ: 1 }), big: kitM({ occ: 2 }), gloss: kitM({}, { roughness: 0.34 }), sway: kitM({ wind: 'aM.z', push: 1 }), weed: kitM({ wind: 'aM.z', push: 1, vert: LEAFV }), leaf: kitM({ vert: LEAFV }), leafO: kitM({ occ: 1, vert: LEAFV }), inst: kitM({ def: { IFX: 1 } }, { roughness: 0.55 }), glow: null };
// 会变透明的材质很费，只给挡在镜头和主角中间的那几件用，其余换成普通的
export const PLAIN = new Map([[MAT.leafO, MAT.leaf], [MAT.occ, MAT.kit], [MAT.big, MAT.kit]]);
/* —— 实例池：一种模型一次画完，敌人、石头、建筑都走这里 —— */
export class Pool {
  constructor(scene, geo, max, mat, o = {}) { this.g = geo.clone ? geo : geo; const f = (this.f = new V.InstancedBufferAttribute(new Float32Array(max * 4), 4)); this.g.setAttribute('aFx', f); const m = (this.m = new V.InstancedMesh(this.g, mat || MAT.inst, max)); m.castShadow = o.cast !== 0; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.n = 0; this.max = max; scene.add(m); if (o.ink) { const k = (this.k = new V.InstancedMesh(this.g, o.ink, max)); k.instanceMatrix = m.instanceMatrix; k.frustumCulled = false; k.count = 0; scene.add(k); } }
  begin() { this.n = 0; } put(mx, a = 0, b = 0, c = 0, d = 0) { if (this.n >= this.max) return; this.m.setMatrixAt(this.n, mx); this.f.setXYZW(this.n, a, b, c, d); this.n++; }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; if (this.k) { this.k.count = this.n; this.k.visible = this.n > 0; } if (this.n) { const A = this.m.instanceMatrix; A.clearUpdateRanges(); A.addUpdateRange(0, this.n * 16); this.f.clearUpdateRanges(); this.f.addUpdateRange(0, this.n * 4); this.m.instanceMatrix.needsUpdate = true; this.f.needsUpdate = true; } }
}
