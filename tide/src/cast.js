// 脸：机器人是一块屏幕；三个 IP 角色是六个表情拼成的一张图。身体都在 js/fig/*.js 里
import { THREE as V } from './robot.js'; import { texOf } from './fig.js';
// 机器人：脸是一块屏幕，胸口有一只会变色的舷窗
const robotFace = (R, geo, D, look) => { R.skin = 0; R.look = Object.assign({ eye: 0 }, look); R.cv = document.createElement('canvas'); R.cv.width = 512; R.cv.height = 400; R.tex = new V.CanvasTexture(R.cv); R.tex.colorSpace = V.SRGBColorSpace; R.tex.anisotropy = 8; R.face = new V.MeshStandardMaterial(); R.head.add(new V.Mesh(geo, R.face)); const l = new V.Mesh(new V.SphereGeometry(0.072, 20, 14), R.lens); l.position.set(...D.lens); l.scale.set(1, 1, 0.42); R.chest.add(l); };
// 三个 IP 角色：六个表情画在一张图上，换表情只挪一下位置
const MOOD = { idle: 0, blink: 1, happy: 2, hurt: 3, focus: 4, wow: 5 };
const atlasFace = (R, geo, D) => { R.tex = texOf(D, 'ftex'); R.face = new V.MeshStandardMaterial({ map: R.tex, transparent: true }); R.draw = (k) => { const i = MOOD[k] || 0; R.tex.offset.set((i % 3) / 3, i > 2 ? 0.5 : 0); return false; }; R.head.add(new V.Mesh(geo, R.face)); };
export const figFace = (id) => (id === 'wick' ? robotFace : atlasFace);
