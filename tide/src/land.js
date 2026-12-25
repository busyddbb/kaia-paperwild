// 地形、水面、草和花
import { V, M, PI, U, fx, COMMON, cl, lerp, ss, rng, col, Kit, MAT, Matte, LITE, upH, upS } from './core.js';
const g3 = (c) => { const q = col(c); return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`; };
// 草地颜色：地面和草叶用同一条公式，草才会长在地上而不是浮着
const GRASS = `vec3 grassC(vec2 P,float up){vec4 a=texture2D(tN,P*.045),b=texture2D(tN,P*.17+.3);float v=a.b*.62+b.b*.38,k=rfK(P);vec3 c=mix(RC(0,k),RC(1,k),smoothstep(.36,.56,v));c=mix(c,RC(2,k),smoothstep(.54,.72,v));c=mix(c,mix(c,RC(3,k),.45),up);
    float w=mix(uRk.x,uRk.y,step(.5,k));if(w>4.5){float s=sin((P.x+P.y*.62)*2.3);c*=1.+.075*smoothstep(-.25,.25,s)-.03;}else if(w>2.5&&w<3.5){float e=texture2D(tN,P*.062+.2).r;c*=.72+.28*smoothstep(.02,.2,e);}return c;}
    // 草地上会发光的花纹：仙侠薄雾、魔法星屑、外星脉络、科技网格
    vec3 grassE(vec2 P){float k=rfK(P),w=mix(uRk.x,uRk.y,step(.5,k));vec3 g=RC(12,k);if(w<.5)return vec3(0.);
    if(w<1.5){float m=texture2D(tN,P*.028+vec2(uT*.006,uT*.002)).b*.6+texture2D(tN,P*.075-vec2(uT*.007,0.)).b*.4;return vec3(.55,.72,.68)*smoothstep(.50,.66,m)*.30*mix(1.,.35,uNight);}
    if(w<2.5){vec2 q=P*2.1,f=fract(q)-.5;float h=fract(sin(dot(floor(q),vec2(12.98,78.23)))*43758.5);return g*step(.9,h)*smoothstep(.17,.02,length(f))*(.35+.65*sin(uT*2.4+h*91.))*mix(.75,1.5,uNight);}
    if(w<3.5){float e=texture2D(tN,P*.062+.2).r;return g*smoothstep(.085,.0,e)*(.30+.24*sin(uT*1.8-length(P-uRf.xy)*.6))*mix(.8,1.6,uNight);}
    if(w<4.5){vec2 q=abs(fract(P*.5)-.5);float l=smoothstep(.022,.006,.5-max(q.x,q.y));float d=length(P-uRf.xy);float pu=smoothstep(.86,1.,sin(d*.45-uT*1.7));return g*l*(.12+.75*pu)*mix(.8,1.5,uNight);}
    return vec3(0.);}`;
const S_PER = 4, NX = M.MW * S_PER, NZ = M.MH * S_PER;
export function makeLand(scene) {
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3), nor = new Float32Array(pos.length), idx = new Uint32Array(12 * 12 * S_PER * S_PER * 6); let q = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const o = (j * (NX + 1) + i) * 3; pos[o] = i / S_PER; pos[o + 2] = j / S_PER; nor[o + 1] = 1; }
  // 分成 12×12 格的小块，镜头外的整块不画
  const P = new V.BufferAttribute(pos, 3), nA = new V.BufferAttribute(nor, 3), CK = 12, parts = []; for (let cj = 0; cj < M.MH; cj += CK) for (let ci = 0; ci < M.MW; ci += CK) { q = 0; for (let j = cj * S_PER; j < (cj + CK) * S_PER; j++) for (let i = ci * S_PER; i < (ci + CK) * S_PER; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; if ((i + j) & 1) { idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; } else { idx[q++] = a; idx[q++] = c; idx[q++] = d; idx[q++] = a; idx[q++] = d; idx[q++] = b; } } const e = new V.BufferGeometry(); e.setAttribute('position', P); e.setAttribute('normal', nA); e.setIndex(new V.BufferAttribute(idx.slice(0, q), 1)); e.boundingSphere = new V.Sphere(new V.Vector3(ci + CK / 2, 3, cj + CK / 2), 0); parts.push([e, ci, cj]); }
  const setY = (i, j) => { const o = (j * (NX + 1) + i) * 3; pos[o + 1] = M.hy(i / S_PER, j / S_PER); };
  const m = fx(new Matte(LITE ? { color: '#fff' } : { color: '#fff', roughness: 0.92 }), { fhead: GRASS + 'vec3 TN;vec3 gE;', light: 'outgoingLight+=gE;', frag: `
    vec2 P=vWP.xz;float hh=vWP.y;{float e=.11;float hx=hAt(P+vec2(e,0.))-hAt(P-vec2(e,0.)),hz=hAt(P+vec2(0.,e))-hAt(P-vec2(0.,e));TN=normalize(vec3(-hx,2.*e,-hz));}
    vec4 sp=texture2D(tS,P/uMap),n0=texture2D(tN,P*.045),n1=texture2D(tN,P*.17),n2=texture2D(tN,P*.75),n3=texture2D(tN,P*.105+.5);float slope=1.-TN.y;
    float gm=smoothstep(.47,.54,sp.r+(n1.b-.5)*.42+(n2.b-.5)*.16);
    // 沙滩 → 湿沙 → 海床
    vec3 sa=mix(${g3('#e9c98c')},${g3('#f9e6b4')},smoothstep(.35,.65,n1.b));sa=mix(sa,${g3('#d8b07c')},smoothstep(.62,.7,n2.a)*.5);float rk=rfK(P);sa*=RC(10,rk);
    vec3 si=mix(${g3('#a08a86')},${g3('#cbb497')},smoothstep(1.02,1.55,hh+(n1.b-.5)*.35));si=mix(si,${g3('#6d7288')},smoothstep(1.05,.55,hh+(n0.b-.5)*.5));
    float rp=sin(hh*46.+n1.b*13.+P.x*1.4+P.y*.7);si*=1.+.055*rp*(1.-smoothstep(.02,.12,slope));
    float peb=smoothstep(.24,.4,n3.r)*step(.74,n3.g)*smoothstep(.5,.62,n0.b);si=mix(si,mix(${g3('#857c94')},${g3('#b9aeb0')},n1.b),peb*.8);
    si=mix(si,${g3('#5f8a6c')},smoothstep(.6,.72,n0.b*.7+n2.b*.3)*.6*smoothstep(1.6,1.2,hh));
    vec3 c=mix(si,sa,smoothstep(1.5,1.78,hh+(n1.b-.5)*.3));
    vec3 gr=grassC(P,smoothstep(3.6,4.2,hh));gr*=.93+.16*n2.a;
    float lip=smoothstep(.47,.5,sp.r+(n1.b-.5)*.42+(n2.b-.5)*.16)-gm;c=mix(c,gr,gm);c=mix(c,${g3('#8a6a4c')},lip*(1.-gm)*.9);
    // 石板路：每块石头颜色略有不同，缝里长草
    {float pm=sp.g+(n1.b-.5)*.3;float st=smoothstep(.5,.6,pm);vec4 cb=texture2D(tN,P*.155+.13);float sto=smoothstep(.1,.26,cb.r);vec3 sc=mix(${g3('#a79a98')},${g3('#ded0bc')},cb.g);sc*=.9+.2*n2.a;sc=mix(sc,sc*vec3(.8,.92,.76),smoothstep(.55,.75,n1.b)*.6);vec3 gap=mix(c*.72,${g3('#7f8f52')},.35);float dr=step(cb.g,smoothstep(.45,.95,pm)*1.2);sc*=RC(11,rk);gap=mix(gap,gr*.8,.5);c=mix(c,mix(gap,sc,sto*dr),st);}
    // 崖壁：横向岩层加裂缝，顶上有草垂下来
    {float rk=smoothstep(.27,.42,slope+(n2.b-.5)*.22);rk*=1.-smoothstep(.5,.6,sp.g)*step(hh,4.52)*step(slope,.55);if(rk>.01&&hh<2.2){float up=max(max(hB(P+vec2(.9,0.)),hB(P-vec2(.9,0.))),max(hB(P+vec2(0.,.9)),hB(P-vec2(0.,.9))));rk*=max(smoothstep(1.7,2.15,hh),smoothstep(2.3,2.9,up));} // 矮沙岸不上岩石色，大石头照旧
     vec2 cu=vec2(P.x*.8+P.y*.62,hh*1.5)*.2;vec4 ck=texture2D(tN,cu),ck2=texture2D(tN,cu*2.7+.4);float ba=hh*1.7+n1.b*2.2+ck.b*.8;float bn=smoothstep(.2,.8,abs(fract(ba)-.5)*2.);
     vec3 rc=mix(${g3('#7a6483')},${g3('#b59aa0')},bn);rc=mix(rc,${g3('#d9bca8')},smoothstep(.6,.8,ck.g)*.55);rc*=.62+.38*smoothstep(.02,.16,ck.r);rc*=.85+.2*smoothstep(.0,.2,ck2.r);
     float dp=smoothstep(1.4,2.9,hh);rc=mix(rc*vec3(.62,.72,.8),rc,dp);rc=mix(rc,RC(0,rfK(P)),smoothstep(.56,.66,ck2.b)*.6*smoothstep(2.6,3.2,hh)*smoothstep(.75,.45,slope));rc*=RC(11,rfK(P));c=mix(c,rc,rk);
     float top=(1.-smoothstep(.1,.3,slope))*smoothstep(4.9,5.6,hh);c=mix(c,mix(gr,RC(0,rfK(P)),.4),top*.85);
     float snow=smoothstep(10.6,12.4,hh+(n1.b-.5)*3.)*smoothstep(.62,.3,slope);c=mix(c,${g3('#eaf4ff')},snow);}
    float ao=sp.b;c*=mix(vec3(.42,.40,.62),vec3(1.),smoothstep(.3,.98,ao));
    diffuseColor.rgb=c;gE=grassE(P)*gm*(1.-smoothstep(.27,.42,slope));roughnessFactorX=mix(.94,.55,smoothstep(1.6,1.1,hh));`, norm: 1 });
  const obc = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { obc(s, r); s.fragmentShader = s.fragmentShader.replace('vec3 TN;vec3 gE;', 'vec3 TN;vec3 gE;float roughnessFactorX;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(TN,0.)).xyz);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughnessFactorX;'); };
  const mesh = new V.Group(); for (const [e] of parts) { const c = new V.Mesh(e, m); c.receiveShadow = c.castShadow = true; e.ms = c; mesh.add(c); } scene.add(mesh); const bound = () => { for (const [e, ci, cj] of parts) { let lo = 99, hi = -99; for (let j = 0; j <= 12; j++) for (let i = 0; i <= 12; i++) { const h = pos[((cj + j) * S_PER * (NX + 1) + (ci + i) * S_PER) * 3 + 1]; lo = Math.min(lo, h); hi = Math.max(hi, h); } e.boundingSphere.center.y = (lo + hi) / 2; e.boundingSphere.radius = Math.hypot(8.6, (hi - lo) / 2 + 0.6); if (LITE && e.ms) e.ms.castShadow = hi - lo > 4.2; } };
  const land = { mesh, sync() { if (!M.dirtyTiles.length) return; const all = M.dirtyTiles.includes('all'); if (all) { for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) setY(i, j); upS(); } else for (const [x, y] of M.dirtyTiles) for (let j = 0; j <= S_PER; j++) for (let i = 0; i <= S_PER; i++) setY(x * S_PER + i, y * S_PER + j); const dt = M.dirtyTiles.slice(); M.dirtyTiles.length = 0; if (!all) { let a = NZ, b = 0; for (const [, y] of dt) { a = Math.min(a, y * S_PER); b = Math.max(b, y * S_PER + S_PER); } P.addUpdateRange(a * (NX + 1) * 3, (b - a + 1) * (NX + 1) * 3); } P.needsUpdate = true; upH(all ? null : dt); if (all) bound(); } }; land.sync(); return land;
}

export function makeWater(scene, lite) {
  const n = lite ? 1 : 2, W = M.MW * n, Hh = M.MH * n, g = new V.PlaneGeometry(M.MW, M.MH, W, Hh); g.rotateX(-PI / 2); g.translate(M.MW / 2, 0, M.MH / 2);
  // 外海：四周再接一圈大平面，跟地图边缘的水位齐平
  const far = [], fi = [], B = 260, xs = [-B, 0, M.MW, M.MW + B], zs = [-B, 0, M.MH, M.MH + B]; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) far.push(xs[i], 0, zs[j]); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (!(i === 1 && j === 1)) { const a = j * 4 + i; fi.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } const fg = new V.BufferGeometry(); fg.setAttribute('position', new V.Float32BufferAttribute(far, 3)); fg.setIndex(fi);
  const m = new V.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, uniforms: Object.assign({}, U, { NL: undefined }), vertexShader: `${COMMON}
    varying vec3 vWP;void main(){vec3 p=position;vec2 q=clamp(p.xz,vec2(.6),uMap-.6);float L=texture2D(tL,q/uMap).r;p.y=L+.05;float h=hAt(q);float dp=clamp((L-h-.2)*.6,0.,1.);{vec2 e=min(p.xz,uMap-p.xz);dp*=smoothstep(0.,3.,min(e.x,e.y));}p.y+=(sin(p.x*.9+uT*1.3)+sin(p.z*1.1-uT*1.1+p.x*.4))*.028*dp;vWP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `${COMMON}
    varying vec3 vWP;
    float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 P=vWP.xz;bool inn=P.x>0.&&P.y>0.&&P.x<uMap.x&&P.y<uMap.y;vec4 LQ=inn?lvAt(P):vec4(vWP.y,0.,0.,0.);float h=inn?hAt(P):-1.6;float d=LQ.r-h;if(d<=0.)discard;
    vec4 a=texture2D(tN,P*.052+vec2(uT*.011,uT*.007)),b=texture2D(tN,P*.13-vec2(uT*.016,-uT*.012)),c=texture2D(tN,P*.4+vec2(-uT*.03,uT*.024));
    float w=(a.b-.5)*1.1+(b.b-.5)*.8;vec2 e=vec2(.35,0.);float wx=texture2D(tN,(P+e.xy)*.13-vec2(uT*.016,-uT*.012)).b+texture2D(tN,(P+e.xy)*.4+vec2(-uT*.03,uT*.024)).b*.5,wz=texture2D(tN,(P+e.yx)*.13-vec2(uT*.016,-uT*.012)).b+texture2D(tN,(P+e.yx)*.4+vec2(-uT*.03,uT*.024)).b*.5,w0=b.b+c.b*.5;
    vec3 N=normalize(vec3((w0-wx)*1.1,1.,(w0-wz)*1.1)),E=normalize(uCam-vWP);
    float dk=1.-exp(-d*.85);float rk=rfK(P);vec3 co=mix(RC(4,rk),RC(5,rk),dk);co=mix(co,co*1.22,smoothstep(.02,.35,w));co*=mix(1.,.60,uNight);co*=mix(vec3(1.),vec3(.74,.80,.90),cloudS(P));
    float fr=pow(1.-max(0.,dot(N,E)),4.);vec3 sky=mix(uFog*1.05,vec3(.42,.36,.56),uNight);co=mix(co,sky,fr*.75);
    // 陡岸和石头边：看看周围是不是陆地
    float nr=9.;if(inn){for(int i=0;i<6;i++){float t=float(i)*1.0472+.3;vec2 o=vec2(cos(t),sin(t));nr=min(nr,LQ.r-hB(P+o*.42));nr=min(nr,LQ.r-hB(P+o*.2)+.04);}}
    float sh=min(d*1.0,max(0.,nr+.16)*1.1+.02);
    float n=b.b*.6+c.b*.4;float nk=mix(1.,.55,uNight);float edge=1.-smoothstep(.05*nk,.10*nk,sh+(n-.5)*.18);float bd=sin(sh*17.-uT*1.5+a.b*9.)*.5+.5;float band=smoothstep(.72,.8,bd*(1.-smoothstep(.06,.62,sh))+(n-.5)*.35);float foam=max(edge,band*mix(.7,.35,uNight));
    float op=smoothstep(.6,.66,a.b*.5+b.b*.5)*smoothstep(.13,.02,c.r)*.0;float cr=smoothstep(.69,.72,b.b+(c.b-.5)*.34)*smoothstep(.62,.7,a.b+.12)*smoothstep(.5,1.4,d)*.15;foam=max(foam,cr*(1.-uNight*.75));
    vec3 fc=mix(uFoam,vec3(.62,.86,.98)*(.86+.14*sin(uT*2.+P.x*.6+P.y*.4)),uNight);
    // 太阳 / 月亮在水上的碎光
    vec3 Hv=normalize(E+uSun);float spc=pow(max(0.,dot(normalize(vec3(N.x*1.6,N.y,N.z*1.6)),Hv)),160.);co+=uSunC*spc*mix(2.2,.42,uNight);vec2 gc=fract(P*5.)-.5;float gl=step(.955,hsh(floor(P*5.)))*smoothstep(.75,1.,sin(uT*3.+hsh(floor(P*5.)+3.)*40.))*smoothstep(.45,.6,a.b)*(smoothstep(.05,0.,abs(gc.x))*smoothstep(.3,0.,abs(gc.y))+smoothstep(.05,0.,abs(gc.y))*smoothstep(.3,0.,abs(gc.x)));co+=gl*1.1*mix(vec3(1.),vec3(.5,.9,1.),uNight);
    float al=mix(mix(.2,.42,uNight),.88,1.-exp(-d*1.5));al=max(al,fr*.8);vec3 lp=lamps(vWP,vec3(0.,1.,0.));co+=co*lp*1.6+lp*.10;
    float bm=beamAt(vWP)*uNight;co+=vec3(1.,.80,.45)*bm*(.05+.22*smoothstep(.54,.7,b.b));
    co=mix(co,fc,foam*mix(.94,.85,uNight));al=max(al,foam*.95);
    // 冰、电
    if(LQ.a>.01){vec4 ic=texture2D(tN,P*.1);float k=smoothstep(.15,.5,LQ.a+(ic.b-.5)*.4);vec3 I=mix(vec3(.62,.86,1.),vec3(.95,1.,1.),smoothstep(.0,.1,ic.r))*mix(vec3(1.),vec3(.34,.5,.72),uNight);I=mix(mix(vec3(1.2),vec3(.7,.95,1.1),uNight),I,smoothstep(.02,.07,ic.r));co=mix(co,I,k*.9);al=max(al,k*.92);}
    if(LQ.g>.01){vec2 z=P*.34+vec2(floor(uT*14.)*.37,floor(uT*14.)*.21);float l=pow(1.-texture2D(tN,z).r,14.)+pow(1.-texture2D(tN,z*1.9+.3).r,18.)*.7;l*=smoothstep(.42,.68,b.b*.6+a.b*.5);co+=uZap*(l*1.15+.05)*LQ.g;al=max(al,LQ.g*(l*.8+.08));}
    if(LQ.b>.01){float q=smoothstep(.45,.55,fract((P.x+P.y)*1.2-uT*.5));co=mix(co,vec3(.35,.7,1.),LQ.b*.35*q);}
    {float rg=rfG(P);co+=(uRg*.9+vec3(.3)*rg)*rg*.8;al=max(al,min(.95,rg));}
    float df=length(P-uTgt.xz);float f=smoothstep(uFogR.x,uFogR.y,df);co=mix(co,uFog,f);al=mix(al,1.,smoothstep(20.,40.,df));{vec2 e=min(P,uMap-P);float bz=smoothstep(4.5,2.5,min(e.x,e.y))*smoothstep(.5,1.,d);co*=mix(1.,.94,bz);al=mix(al,1.,bz);} // 地图边上底下没有地，水要不透明，才看不出接缝
    {vec2 e=min(P,uMap-P);al=mix(1.,al,inn?smoothstep(.2,5.,min(e.x,e.y)):0.);}
    gl_FragColor=vec4(co,al);}` });
  delete m.uniforms.NL; const a = new V.Mesh(g, m), b = new V.Mesh(fg, m); a.frustumCulled = b.frustumCulled = false; a.renderOrder = 2; b.renderOrder = 1; { const bed = new V.Mesh(fg, new V.MeshBasicMaterial({ color: '#1c5a78' })); bed.position.y = -1.6; bed.frustumCulled = false; scene.add(bed); } scene.add(a, b); return { a, b, m };
}

/* —— 草、花、海底的小东西：按 12 格一块分开，看不见的不画 —— */
const CH = 12; const chunks = (list, mk) => { const o = {}; for (const q of list) { const k = ((q.x / CH) | 0) + '_' + ((q.z / CH) | 0); (o[k] = o[k] || []).push(q); } return Object.values(o).map(mk); };
const inst = (scene, geo, mat, list, o = {}) => chunks(list, (l) => { const m = new V.InstancedMesh(geo, mat, l.length), X = new V.Matrix4(), q = new V.Quaternion(), e = new V.Euler(), p = new V.Vector3(), s = new V.Vector3(); l.forEach((t, i) => { p.set(t.x, t.y == null ? M.hy(t.x, t.z) : t.y, t.z); q.setFromEuler(e.set(t.rx || 0, t.r || 0, t.rz || 0)); s.set(t.s, t.s * (t.sy || 1), t.s); m.setMatrixAt(i, X.compose(p, q, s)); (t.h = t.h || []).push([m, i]); if (t.c) m.setColorAt(i, col(t.c)); }); m.castShadow = !!o.cast && !(LITE && o.small); m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += o.cast ? 3 : 1; scene.add(m); return m; });
export { inst }; export const flora = { g: [], f: [] };
export function makeFlora(scene, blocked, lite) {
  const R = rng(5), free = (x, z) => !blocked(x, z) && !M.FLOOR.some((f) => Math.hypot(f[0] - x, f[1] - z) < f[2]), sp = (x, z, c) => M.SP[(((z * M.T) | 0) * M.PW + ((x * M.T) | 0)) * 4 + c] / 255, kk = (x, z) => M.K[((z * M.T) | 0) * M.PW + ((x * M.T) | 0)];
  // 草：一丛五片叶子
  const pos = [], nor = [], w = []; for (let i = 0; i < 6; i++) { const a = i * 1.05 + R(), rr = 0.05 + R() * 0.13, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 0.2 + R() * 0.2, bx = Math.cos(a + 1.5) * 0.034, bz = Math.sin(a + 1.5) * 0.034, tx = x * 2.2, tz = z * 2.2, mx = x * 1.35, mz = z * 1.35; for (const [X, Y, Z] of [[x - bx, 0, z - bz], [x + bx, 0, z + bz], [mx + bx * 0.75, h * 0.6, mz + bz * 0.75], [x - bx, 0, z - bz], [mx + bx * 0.75, h * 0.6, mz + bz * 0.75], [mx - bx * 0.75, h * 0.6, mz - bz * 0.75], [mx - bx * 0.75, h * 0.6, mz - bz * 0.75], [mx + bx * 0.75, h * 0.6, mz + bz * 0.75], [tx, h, tz]]) { pos.push(X, Y, Z); nor.push(x * 0.6, 1, z * 0.6); w.push(Y / 0.4); } }
  const gg = new V.BufferGeometry(); gg.setAttribute('position', new V.Float32BufferAttribute(pos, 3)); gg.setAttribute('normal', new V.Float32BufferAttribute(nor, 3)); gg.setAttribute('aw', new V.Float32BufferAttribute(w, 1));
  const gm = fx(new V.MeshLambertMaterial({ side: V.DoubleSide }), { vhead: GRASS + 'attribute float aw;varying vec3 vG;', vert: 'vec2 gp=vec2(instanceMatrix[3][0],instanceMatrix[3][2]);vG=grassC(gp,smoothstep(3.6,4.2,instanceMatrix[3][1]));vG=mix(vG*.8,vG*1.22+vec3(.02,.03,.01),aw);{float rg=rfG(gp);transformed.y*=1.+rg*.9;}', fhead: 'varying vec3 vG;', frag: 'diffuseColor.rgb=vG;', wind: 'aw*.16', push: 1, rim: 0 });
  const obc = gm.onBeforeCompile; gm.onBeforeCompile = (s, r) => { obc(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;'); };
  const gl = [], fl = [], N = lite ? 6500 : 13000; for (let g = 0; g < N * 6 && gl.length < N; g++) { const x = 5 + R() * 62, z = 10 + R() * 44, k = kk(x, z); if ((k !== 2 && k !== 3) || sp(x, z, 0) < 0.56 || sp(x, z, 1) > 0.5 || !free(x, z)) continue; const v = M.vn(x, z, 2.4, 40); if (R() > ss(0.3, 0.62, v) * 0.85 + 0.15) continue; gl.push({ x, z, s: 0.75 + v * 0.7 + R() * 0.25, r: R() * 6 }); if (R() < (Math.hypot(x - 36, z - 26.5) < 7 ? 0.014 : 0.04) && M.vn(x, z, 3, 41) > 0.52) for (let q = 0; q < 3; q++) fl.push({ x: x + R() * 0.7 - 0.35, z: z + R() * 0.7 - 0.35, s: 0.8 + R() * 0.5, r: R() * 6, c: ['#ffffff', '#ffc2d8', '#ffe27a', '#c9c2ff', '#ff9a86'][(M.vn(x, z, 5, 42) * 5) | 0] }); }
  flora.g = gl; flora.f = fl; inst(scene, gg, gm, gl); flora.kit = [gg, gm]; const F = new Kit(3); F.cyl(0.012, 0.016, 0.26, '#5fae58', 0, 0.13, 0, { n: 5, w: 0.1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; F.sph(0.05, '#ffffff', Math.cos(a) * 0.055, 0.27, Math.sin(a) * 0.055, { s: [1.05, 0.4, 0.7], r: [0, -a, 0.25], n: 6, w: 0.1, ao: 0 }); } F.sph(0.034, '#ffd05a', 0, 0.285, 0, { n: 6, em: 0.2 }); flora.kit.push(F.geo()); inst(scene, flora.kit[2], MAT.sway, fl);
  // 海床：珊瑚、海草、海星、贝壳、鹅卵石
  const bed = (n, f, rule) => { const o = []; for (let g = 0; g < n * 30 && o.length < n; g++) { const x = 3 + R() * 66, z = 12 + R() * 46, k = kk(x, z), h = M.hy(x, z); if (k > 1 || !free(x, z) || !rule(x, z, h, k)) continue; o.push(Object.assign({ x, z, r: R() * 6, s: 0.7 + R() * 0.7 }, f ? f(x, z) : {})); } return o; };
  const lane = (x, z) => M.LANES.some((l) => l.c.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + 0.3)), cq = (x, z) => M.vn(x, z, 4, 44);
  const coral = (c, c2, sd) => { const k = new Kit(sd), br = (x, y, z, a, t, l, r, d) => { const X = x + Math.cos(a) * Math.sin(t) * l, Y = y + Math.cos(t) * l, Z = z + Math.sin(a) * Math.sin(t) * l; k.tube([[x, y, z], [(x + X) / 2 + 0.02, (y + Y) / 2, (z + Z) / 2], [X, Y, Z]], (u) => r * (1 - u * 0.35), c, { c2, k: 4, n: 6 }); if (d) for (let i = 0; i < 2; i++) br(X, Y, Z, a + (i ? 1.1 : -1.2) + k.R(), t * 0.6 + 0.35 * k.R(), l * 0.72, r * 0.66, d - 1); else k.sph(r * 0.8, c2, X, Y, Z, { n: 6 }); }; for (let i = 0; i < 4; i++) br(0, -0.05, 0, i * 1.6 + k.R(), 0.45 + k.R() * 0.3, 0.26, 0.055, 1); return k.geo(); };
  const dc = (x, z, h) => h > 0.5 && !lane(x, z) && cq(x, z) > 0.56; inst(scene, coral('#e8557e', '#ffa8b8', 1), MAT.kit, bed(lite ? 50 : 90, 0, dc), { cast: 1, small: 1 }); inst(scene, coral('#f08a3c', '#ffd58a', 2), MAT.kit, bed(lite ? 40 : 70, 0, dc), { cast: 1, small: 1 }); inst(scene, coral('#8a6ae0', '#d0b8ff', 4), MAT.kit, bed(lite ? 30 : 50, 0, dc), { cast: 1, small: 1 });
  const kp = new Kit(8); for (let i = 0; i < 5; i++) { const a = i * 1.3, x = Math.cos(a) * 0.1, z = Math.sin(a) * 0.1, h = 0.5 + kp.R() * 0.6; kp.tube([[x, 0, z], [x + 0.06, h * 0.35, z], [x - 0.05, h * 0.7, z + 0.04], [x + 0.05, h, z]], (u) => 0.045 * (1 - u * 0.8), i % 2 ? '#3f8a62' : '#5aa85e', { k: 6, n: 4, w: 0.35, c2: '#9ad070' }); } inst(scene, kp.geo(), MAT.weed, bed(lite ? 90 : 170, 0, (x, z, h) => h > 0.3 && h < 1.5 && cq(x, z) < 0.46));
  const st = new Kit(9); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; st.sph(0.1, '#ff8a6a', Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1, { s: [1.3, 0.35, 0.55], r: [0, -a, 0], n: 7, c2: '#ffc09a' }); } st.sph(0.08, '#ffb08a', 0, 0.035, 0, { s: [1, 0.45, 1], n: 7 }); inst(scene, st.geo(), MAT.kit, bed(46, 0, (x, z, h) => h > 0.9 && h < 2.2));
  const sh = new Kit(10); sh.sph(0.11, '#fff0e0', 0, 0.02, 0, { s: [1, 0.5, 0.85], n: 9, c2: '#ffc4b8' }); for (let i = -2; i <= 2; i++) sh.box(0.012, 0.02, 0.16, '#e0a8a0', i * 0.035, 0.065, 0, { r: [0, i * 0.18, 0], b: 0 }); inst(scene, sh.geo(), MAT.gloss, bed(60, 0, (x, z, h) => h > 1.1 && h < 2.3));
  const pb = new Kit(11); pb.rock(0.16, '#8f879c', 0, 0.04, 0, { d: 1 }); pb.rock(0.11, '#b4a8aa', 0.2, 0.02, 0.08, { d: 1 }); pb.rock(0.08, '#74708c', -0.08, 0.02, 0.2, { d: 1 }); inst(scene, pb.geo(), MAT.kit, bed(lite ? 90 : 170, 0, (x, z, h) => h > 0.4 && h < 2.2), { cast: 1, small: 1 });
}
