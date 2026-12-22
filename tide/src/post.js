// 后期：辉光 + 调色。画面先画到一张大图上，再统一上色
import { V, U } from './core.js';
const quad = new V.Mesh(new V.PlaneGeometry(2, 2)), qs = new V.Scene(), qc = new V.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad); quad.frustumCulled = false;
const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', sm = (f, u) => new V.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + f, uniforms: u, depthTest: false, depthWrite: false });
export class Post {
  constructor(r) { this.r = r; this.bloom = 1; const T = () => new V.WebGLRenderTarget(4, 4, { type: V.HalfFloatType, depthBuffer: false }); this.main = new V.WebGLRenderTarget(4, 4, { type: V.HalfFloatType, samples: 4 }); this.a = T(); this.b = T(); this.c = T(); this.d = T();
    this.br = sm('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=min(texture2D(t,vUv+px*vec2(i,j)).rgb,vec3(2.4));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,1.7,l),1.);}', { t: { value: null }, px: { value: new V.Vector2() } });
    this.bl = sm('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vUv).rgb*.2270;c+=(texture2D(t,vUv+px*1.3846).rgb+texture2D(t,vUv-px*1.3846).rgb)*.3162;c+=(texture2D(t,vUv+px*3.2308).rgb+texture2D(t,vUv-px*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new V.Vector2() } });
    this.fin = sm(`uniform sampler2D t,b1,b2;uniform float bl,uNight,hurt,flash,cold,asp;uniform vec3 wc;
    vec3 tm(vec3 x){x*=1.02;vec3 a=x*(x*1.9+.12),b=x*(x*1.72+.62)+.10;return clamp(a/b,0.,1.);}
    void main(){vec3 c=texture2D(t,vUv).rgb;c+=(texture2D(b1,vUv).rgb*.55+texture2D(b2,vUv).rgb*.75)*bl;c=tm(c);
    float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,mix(1.16,1.26,uNight));c=mix(c,c*c*(3.-2.*c),mix(.08,.26,uNight));c=mix(c,c*mix(vec3(1.02,.99,.96),vec3(.99,.98,1.04),uNight),.8);c+=mix(vec3(.012,.008,.03),vec3(.006,.008,.03),uNight)*(1.-l);
    vec2 q=(vUv-.5)*vec2(min(1.25,asp),min(1.25,1./asp));float v=dot(q,q);c*=1.-v*mix(.42,.55,uNight);c=mix(c,vec3(.9,.12,.18),hurt*smoothstep(.1,.5,v)*.7);c=mix(c,vec3(.75,.93,1.),cold*(.12+smoothstep(.08,.45,v)*.6));c+=flash;
    c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, bl: { value: 1 }, uNight: U.uNight, hurt: { value: 0 }, flash: { value: 0 }, cold: { value: 0 }, asp: { value: 1 }, wc: { value: new V.Color() } }); }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.c.setSize(a >> 2 || 1, b >> 2 || 1); this.d.setSize(a >> 2 || 1, b >> 2 || 1); this.fin.uniforms.asp.value = w / h; }
  pass(m, to) { quad.material = m; this.r.setRenderTarget(to); this.r.render(qs, qc); }
  render(s, cam) { const r = this.r; r.setRenderTarget(this.main); r.render(s, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.bloom) { const { br, bl } = this; br.uniforms.t.value = this.main.texture; br.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(br, this.a); const go = (s0, d0, w, h, x, y) => { bl.uniforms.t.value = s0.texture; bl.uniforms.px.value.set(x / w, y / h); this.pass(bl, d0); }; go(this.a, this.b, this.a.width, this.a.height, 1, 0); go(this.b, this.a, this.a.width, this.a.height, 0, 1); go(this.a, this.c, this.c.width, this.c.height, 0.6, 0.6); go(this.c, this.d, this.c.width, this.c.height, 1, 0); go(this.d, this.c, this.c.width, this.c.height, 0, 1); }
    const u = this.fin.uniforms; u.t.value = this.main.texture; u.b1.value = this.a.texture; u.b2.value = this.c.texture; u.bl.value = this.bloom ? 0.7 : 0; this.pass(this.fin, null); r.shadowMap.autoUpdate = sh; }
}
