// 空气里飘的东西：全在显卡里算，一次画完。跟着镜头走，出了一边就从另一边回来
import { V, U, COMMON, LITE, col } from './core.js';
// 形状：0 光点 1 花瓣/叶子 2 星星 3 方片 4 雨丝；c 两种颜色；v 往哪飘；s 多大；w 左右晃多少；g 发光多少
const AIR = {
  old: { k: 1, c: ['#e9a24a', '#c9d66a'], v: [0.7, -0.42, 0.25], s: 0.13, w: 0.7, g: 0 },
  xian: { k: 1, c: ['#ffc2d6', '#fff0f4'], v: [0.95, -0.36, 0.3], s: 0.14, w: 0.9, g: 0 },
  magic: { k: 2, c: ['#d9a8ff', '#ffe6ff'], v: [0.1, 0.3, 0.05], s: 0.15, w: 0.5, g: 1 },
  alien: { k: 0, c: ['#a8ff7a', '#f0ffc0'], v: [0.15, 0.22, -0.1], s: 0.13, w: 0.8, g: 1 },
  tech: { k: 3, c: ['#6ad8ff', '#d8f6ff'], v: [0, 0.55, 0], s: 0.09, w: 0.12, g: 1 },
  city: { k: 4, c: ['#a8c4ff', '#ffb0dc'], v: [0.5, -7.5, 0], s: 0.34, w: 0, g: 0.5 },
};
export class Air {
  constructor(scene) {
    const n = (this.n = LITE ? 130 : 360), g = new V.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random();
    g.setAttribute('position', new V.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aR', new V.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const u = (this.u = { kd: { value: 1 }, vl: { value: new V.Vector3() }, sz: { value: 0.1 }, wb: { value: 0 }, gw: { value: 0 }, al: { value: 0 }, c1: { value: new V.Color() }, c2: { value: new V.Color() }, bx: { value: new V.Vector3(34, 9, 30) } });
    const m = new V.ShaderMaterial({ transparent: true, depthWrite: false, side: V.DoubleSide, blending: V.CustomBlending, blendSrc: V.OneFactor, blendDst: V.OneMinusSrcAlphaFactor, uniforms: Object.assign({}, U, { NL: undefined }, u), vertexShader: `${COMMON}
      attribute vec4 aR;uniform vec3 vl,bx;uniform float kd,sz,wb;varying vec2 q;varying vec4 r;varying float fa,lt;
      void main(){r=aR;q=position.xy;vec3 p=aR.xyz*bx+vl*uT*(.6+.8*aR.w);p.x+=sin(uT*(.5+aR.w)+aR.y*40.)*wb;p.z+=cos(uT*(.4+aR.w*.7)+aR.x*40.)*wb*.7;
      vec3 o=uTgt-vec3(bx.x*.5,1.2,bx.z*.55);p=mod(p-o,bx);vec3 e=p/bx;fa=smoothstep(0.,.14,e.y)*smoothstep(1.,.8,e.y)*smoothstep(0.,.1,e.x)*smoothstep(1.,.9,e.x)*smoothstep(0.,.1,e.z)*smoothstep(1.,.86,e.z);p+=o;
      float s=sz*(.6+.8*aR.w);vec2 k=position.xy;float t=uT*(1.2+aR.w*2.)+aR.x*30.;if(kd<1.5&&kd>.5){k.y*=.55;k.x*=.35+.65*abs(cos(t*.9));float c=cos(t*.6),d=sin(t*.6);k=mat2(c,d,-d,c)*k;}else if(kd>3.5)k.x*=.035;else if(kd>1.5&&kd<2.5)s*=.45+.75*pow(.5+.5*sin(t*1.6),2.);
      lt=.72+.28*abs(cos(t*.9));vec4 v=viewMatrix*vec4(p,1.);v.xy+=k*s;gl_Position=projectionMatrix*v;}`, fragmentShader: `${COMMON}
      uniform vec3 c1,c2;uniform float kd,gw,al;varying vec2 q;varying vec4 r;varying float fa,lt;
      void main(){float d=length(q),a;if(kd<.5)a=exp(-d*d*5.)*.55+smoothstep(.26,.12,d);else if(kd<1.5)a=smoothstep(1.,.8,d+abs(q.x)*q.x*.25);else if(kd<2.5){float s=abs(q.x*q.y);a=smoothstep(.05,.0,s)*smoothstep(1.,.1,d)+exp(-d*d*9.)*.5;}else if(kd<3.5){float s=max(abs(q.x),abs(q.y));a=smoothstep(.92,.86,s)*(.25+.75*smoothstep(.6,.66,s));}else a=smoothstep(1.,.2,abs(q.y))*.55;
      a=min(a,1.)*fa*al;if(a<.01)discard;vec3 c=mix(c1,c2,r.w)*lt;c*=mix(mix(1.,.62,uNight),1.15+.5*uNight,gw);gl_FragColor=vec4(c*a,a*(1.-gw*.75));}` });
    const o = (this.o = new V.Mesh(g, m)); o.frustumCulled = false; o.renderOrder = 6; scene.add(o);
  }
  // 换世界的时候先淡出，再换成新的淡入
  sync(St, dt, z) {
    const u = this.u, w = AIR[St.world] ? St.world : 'old'; if (this.w !== w) { u.al.value -= dt * 2.5; if (u.al.value <= 0 || !this.w) { this.w = w; const A = AIR[w]; u.al.value = 0; u.kd.value = A.k; u.vl.value.fromArray(A.v); u.sz.value = A.s; u.wb.value = A.w; u.gw.value = A.g; u.c1.value.copy(col(A.c[0])); u.c2.value.copy(col(A.c[1])); } }
    else u.al.value = Math.min(w === 'city' ? 0.5 : 0.92, u.al.value + dt * 1.2); u.bx.value.set(30 * z + 6, 9, 26 * z + 6);
  }
}
