// 主角的动作。i 可以是小数，所以画面里每一帧都是连续的，不是一张张贴图
const PI = Math.PI, S = Math.sin, C = Math.cos;
const lerp = (ks, u) => { let i = 0; while (i < ks.length - 2 && u > ks[i + 1][0]) i++; const [a, p] = ks[i], [b, q] = ks[i + 1], k = Math.max(0, Math.min(1, (u - a) / (b - a))), e = k * k * (3 - 2 * k), o = {}; for (const n of new Set([...Object.keys(p), ...Object.keys(q)])) o[n] = (p[n] || 0) + ((q[n] || 0) - (p[n] || 0)) * e; return o; };
// 拿着武器站和走的时候，手怎么摆：叠在 idle / walk 上面
export const HOLD = {
  blade: () => ({}), swords: () => ({}),
  cannon: (p, w) => ({ Ax: -34 + (p.Ax || 0) * 0.14, Ae: -46, Az: 6, Bx: -46 + (p.Bx || 0) * 0.1, Be: -52, Bz: -14, wr: 6 }),
  hammer: (p, w) => ({ Ax: -6 + (p.Ax || 0) * 0.16, Ae: -96, Az: 30, wr: -116, wz: -62, Bx: (p.Bx || 0) * 0.8 }),
  staff: (p, w) => ({ Ax: -14 + (p.Ax || 0) * 0.2, Ae: -76, Az: 34, wr: -92, wz: -44 }),
  ray: (p, w) => ({ Ax: -22 + (p.Ax || 0) * 0.2, Ae: -56, Az: 10, wr: 0 }),
  fist: (p) => ({ Ax: -20 + (p.Ax || 0) * 0.5, Ae: -78, Az: 20, Bx: -26 + (p.Bx || 0) * 0.5, Be: -84, Bz: 14 }),
  xbow: (p) => ({ Ax: -32 + (p.Ax || 0) * 0.14, Ae: -52, Az: 6, Bx: -48 + (p.Bx || 0) * 0.1, Be: -50, Bz: -16, wr: 4 }),
  fan: (p) => ({ Ax: -28 + (p.Ax || 0) * 0.25, Ae: -92, Az: 26, wr: -34, wz: 12 }),
  potion: (p) => ({ Ax: -16 + (p.Ax || 0) * 0.25, Ae: -84, Az: 22, wr: 80 }),
  orb: (p) => ({ Ax: -24 + (p.Ax || 0) * 0.2, Ae: -58, Az: 12, wr: 0 }),
  guitar: (p) => ({ Ax: -10 + (p.Ax || 0) * 0.16, Ae: -98, Az: 28, wr: -118, wz: -58, Bx: (p.Bx || 0) * 0.8 }),
};
export const POSE = {
  idle: (i) => { const a = i / 8 * 2 * PI, b = S(a); return { by: b * 0.018, hup: S(a - 0.6) * 0.014, hz: S(a - 0.4) * 1.6, Az: 13 + b * 3, Bz: 13 + b * 3, Ae: -16, Be: -16, prop: i * 15, face: i === 6 ? 'blink' : 'idle' }; },
  walk: (i) => { const a = i / 12 * 2 * PI, s = S(a), c = C(a); return { by: -Math.abs(s) * 0.05 + 0.02, lean: 7, hipZ: c * 3.5, hipY: s * 7, cy: -s * 13, hx: -5, hy: s * 5, hz: -c * 3, lz: -c * 5, Lx: -s * 38, Lk: Math.max(0, -c) * 46 + 4, Mx: s * 38, Mk: Math.max(0, c) * 46 + 4, Ly: Math.max(0, -c) * 0.05, My: Math.max(0, c) * 0.05, Ax: s * 44, Bx: -s * 44, Ae: -38, Be: -38, Az: 12, Bz: 12, prop: i * 60 }; },
  cut0: (i) => Object.assign(lerp([[0, { Ax: -72, Az: 78, Ae: -20, cy: -44, lean: 2, hy: 26, Lx: 14, Mx: -16, Bx: -30, Be: -60 }], [0.45, { Ax: -86, Az: -12, Ae: -6, cy: 26, lean: 12, hy: -14, Lx: -26, Lk: 12, Mx: 26, Bx: 34, Be: -30, by: -0.05 }], [0.7, { Ax: -78, Az: -42, Ae: -14, cy: 46, lean: 9, hy: -26, Lx: -24, Lk: 12, Mx: 24, Bx: 38, Be: -30, by: -0.04 }], [1, { Ax: -30, Az: 0, Ae: -30, cy: 14, Lx: -8, Mx: 8, Bz: 12 }]], i / 5), { blade: i === 5 ? 0.6 : 1, face: 'focus' }),
  cut1: (i) => Object.assign(lerp([[0, { Ax: -78, Az: -44, Ae: -22, cy: 46, lean: 6, hy: -26, Lx: -20, Mx: 20, Bx: 30, Be: -30 }], [0.45, { Ax: -88, Az: 34, Ae: -4, cy: -20, lean: 12, hy: 14, Lx: 24, Mx: -28, Mk: 12, Bx: -30, Be: -60, by: -0.05 }], [0.7, { Ax: -74, Az: 82, Ae: -8, cy: -46, lean: 8, hy: 28, Lx: 24, Mx: -26, Mk: 12, Bx: -36, Be: -60, by: -0.04 }], [1, { Ax: -26, Az: 30, Ae: -30, cy: -14, Lx: 8, Mx: -8, Bz: 12 }]], i / 5), { blade: i === 5 ? 0.6 : 1, face: 'focus' }),
  cut2: (i) => Object.assign(lerp([[0, { Ax: -188, Az: 10, Ae: -34, lean: -12, cy: -16, hx: 6, Lx: 10, Mx: -14, Bx: -150, Be: -30, by: 0.05, y: 0.12 }], [0.3, { Ax: -160, Az: 4, Ae: -10, lean: 4, cy: -4, Lx: -10, Mx: 14, Bx: -110, Be: -20, y: 0.16 }], [0.5, { Ax: -58, Az: -8, Ae: 0, lean: 24, cy: 16, hx: -14, Lx: -36, Lk: 22, Mx: 34, Mk: 8, Bx: 30, Be: -20, by: -0.12 }], [0.8, { Ax: -44, Az: -10, Ae: 0, lean: 22, cy: 18, hx: -14, Lx: -34, Lk: 22, Mx: 32, Mk: 8, Bx: 34, Be: -20, by: -0.12 }], [1, { Ax: -26, Az: 8, Ae: -24, lean: 6, Lx: -10, Mx: 10, Bz: 12 }]], i / 6), { blade: i === 6 ? 0.7 : 1.25, face: 'focus' }),
  // 重锤：抡过头顶 → 砸下去（u 0→1，h 是砸到地面的那一刻）
  smash: (u, h, v) => { const k = u < h ? u / h : 1, e = k * k, r = u < h ? 0 : (u - h) / (1 - h); if (u < h) return { Ax: -60 - 135 * k, Az: 4, Ae: -30 + 10 * k, Bx: -50 - 135 * k, Bz: 4, Be: -30, cy: v === 1 ? 20 * k : -12 * k, lean: -6 - 14 * k, hx: 8, y: (v === 2 ? 0.75 : 0.16) * S(k * PI * 0.55), Lx: -18 * k, Lk: 30 * k, Mx: 16 * k, Mk: 24 * k, wr: -20 + 40 * e, face: 'focus' }; const q = 1 - r * r; return { Ax: -42 * q - 12, Az: 4, Ae: -4 - 14 * r, Bx: -36 * q - 8, Bz: 6, Be: -12, lean: 30 * q, cy: 6 * q, hx: -18 * q, by: -0.16 * q, Lx: -34 * q, Lk: 30 * q, Mx: 28 * q, Mk: 6, wr: -14 * q, face: 'focus' }; },
  // 开炮：往后一顿
  fire: (u) => { const k = Math.pow(1 - u, 2); return { Ax: -84 - 9 * k, Az: -4, Ae: -4 - 15 * k, Bx: -66 - 8 * k, Bz: -26, Be: -34, lean: -4 - 16 * k, cy: 10 + 8 * k, hx: 4 + 4 * k, Lx: -16, Lk: 10, Mx: 22, by: -0.04 - 0.05 * k, face: 'focus' }; },
  // 飞拳：扭腰一记直拳，打完人往后仰
  punch: (u) => lerp([[0, { Ax: 46, Az: 30, Ae: -96, cy: -52, lean: -6, hy: 30, Lx: 18, Mx: -20, Bx: -70, Be: -40, by: -0.06 }], [0.3, { Ax: -98, Az: -10, Ae: 0, cy: 44, lean: 20, hy: -22, Lx: -34, Lk: 18, Mx: 34, Bx: 46, Be: -70, by: -0.12 }], [0.62, { Ax: -92, Az: -6, Ae: -4, cy: 36, lean: 10, hy: -18, Lx: -28, Lk: 14, Mx: 28, Bx: 38, Be: -70, by: -0.08 }], [1, { Ax: -70, Az: 4, Ae: -14, cy: 14, lean: -4, hy: -8, Lx: -14, Mx: 14, Bx: 0, Be: -40 }]], u),
  // 折扇：横着一扇，第三下原地转一圈
  fan: (u, v) => { const k = Math.min(1, u * 1.9), e = 1 - Math.pow(1 - k, 3), d = v === 1 ? -1 : 1, z = 1 - Math.max(0, (u - 0.7) / 0.3); return { Ax: -84, Az: d > 0 ? 82 - 128 * e : -46 + 128 * e, Ae: -10 - 16 * (1 - e), cy: d * (-44 + 92 * e) * z, yaw: v === 2 ? 360 * e : 0, lean: 6 + 8 * e, hy: d * (26 - 50 * e) * z, Bx: -20 + 50 * e, Bz: 46, Be: -50, Lx: -26 * e, Lk: 12 * e, Mx: 26 * e, y: v === 2 ? 0.26 * S(k * PI) : 0, wr: 6, wz: 0, face: 'focus' }; },
  // 药瓶：抡圆了扔出去
  toss: (u) => lerp([[0, { Ax: -178, Az: 18, Ae: -78, cy: -30, lean: -14, hx: 8, Lx: 14, Mx: -14, Bx: -80, Be: -20, wr: 40 }], [0.4, { Ax: -76, Az: -8, Ae: 0, cy: 30, lean: 22, hx: -10, Lx: -32, Lk: 18, Mx: 32, Bx: 40, Be: -40, by: -0.08 }], [0.7, { Ax: -48, Az: -16, Ae: -4, cy: 32, lean: 16, hx: -8, Lx: -28, Lk: 16, Mx: 28, Bx: 40, Be: -40, by: -0.06 }], [1, { Ax: -20, Az: 10, Ae: -40, Lx: -8, Mx: 8 }]], u),
  // 电吉他：两只手抡
  whirl: (u, v) => { const k = Math.min(1, u * 1.8), e = 1 - Math.pow(1 - k, 3), d = v === 1 ? -1 : 1; return { Ax: -86, Az: d > 0 ? 88 - 140 * e : -52 + 140 * e, Ae: -4, Bx: -80, Bz: d > 0 ? -50 + 110 * e : 60 - 110 * e, Be: -14, cy: d * (-56 + 108 * e), lean: 8 + 8 * e, hy: d * (30 - 58 * e), Lx: d * -28 * e, Lk: 14, Mx: d * 28 * e, Mk: 10, by: -0.06 * e, wr: 0, face: 'focus' }; },
  // 扫弦：往后一仰，跳起来落地
  strum: (u) => { const j = S(Math.min(1, u / 0.42) * PI), q = Math.max(0, Math.min(1, (u - 0.3) / 0.16)), z = 1 - Math.max(0, (u - 0.75) / 0.25); return { Ax: -34, Az: -26 - 10 * q, Ae: -72 + 40 * q, Bx: -128 + 100 * q, Bz: 26, Be: -46, wr: -20, wz: 84 * z, y: 0.34 * j, by: -0.14 * q * z, lean: (-20 + 8 * q) * z, hx: 14 * z, hz: 10 * q * z, Lx: -30 * z, Lk: 30 * j + 24 * q * z, Mx: 26 * z, Mk: 40 * j, Lz: 10, Mz: 10, face: 'happy' }; },
  aim: (t) => ({ Ax: -86 + S(t * 50) * 1.6, Az: -4, Ae: -3, Bx: -64, Bz: -24, Be: -32, lean: 5, cy: 10, Lx: -14, Lk: 10, Mx: 20, by: -0.04 + S(t * 44) * 0.008, face: 'focus' }),
  // 御剑：剑指一点
  point: (u, v) => { const k = 1 - u, w = S(Math.min(1, u * 2.4) * PI / 2); return { Ax: -96 * w - 12, Az: 30 * k - 6, Ae: -8 - 40 * (1 - w), Bx: -30 - 60 * (v === 1 ? w : 0), Bz: 40, Be: -80, cy: (v === 1 ? -26 : 26) * w, lean: 8 * w, hy: (v === 1 ? 14 : -14) * w, Lx: -14 * w, Mx: 20 * w, y: 0.05 * w, face: 'focus' }; },
  // 施法：法杖往前一送
  cast: (u, v) => { const w = S(Math.min(1, u * 2) * PI / 2), k = 1 - u; return { Ax: -100 * w - 10, Az: v ? -8 : 22, Ae: -10 - 26 * (1 - w), Bx: v === 2 ? -120 * w : -46, Bz: v === 2 ? 40 : 30, Be: -40, cy: 18 * w * k + 4, lean: v === 2 ? -8 * w : 8 * w, y: v === 2 ? 0.16 * w * k * 2 : 0, wr: 40 * (1 - w), face: v === 2 ? 'happy' : 'focus' }; },
  // 大招：蹲一下，腾空亮相
  ult: (u) => { const j = u < 0.2 ? 0 : S(Math.min(1, (u - 0.2) / 0.7) * PI); return u < 0.2 ? { by: -0.18, lean: 16, Ax: 30, Bx: 30, Az: 34, Bz: 34, Lx: -40, Lk: 50, Mx: -30, Mk: 50, face: 'focus' } : { y: j * 0.55, lean: -10 * j, Ax: -172, Az: 20, Ae: -6, Bx: -40, Bz: 74, Be: -16, cy: 16 * j, hx: -8, Lx: -30 * j, Lk: 54 * j, Mx: 18 * j, Mk: 20 * j, prop: u * 900, wr: 0, face: 'focus' }; },
  dash: () => ({ lean: 34, hx: -22, Lx: 34, Lk: 30, Mx: -34, Mk: 52, Ax: 62, Bx: 62, Az: 24, Bz: 24, Ae: -10, Be: -10, by: -0.06, prop: 40, lx: -20, face: 'focus' }),
  hurt: () => ({ lean: -16, hx: -10, hz: 9, Ax: -40, Bx: -40, Az: 62, Bz: 62, Lx: -26, Mx: 12, Mk: 20, face: 'hurt' }),
  cheer: (i) => { const z = Math.abs(S(i / 8 * 2 * PI)), q = S(i / 8 * 2 * PI); return { y: z * 0.24, Ax: -168, Bx: -168, Az: 24 + z * 16, Bz: 24 + z * 16, Ae: -10, Be: -10, Lz: z * 13, Mz: z * 13, Lk: z * 16, Mk: z * 16, hz: q * 9, hipZ: q * 4, prop: i * 50, face: 'happy' }; },
  down: () => ({ y: -0.02, by: -0.3, lean: 26, hx: 22, hz: 10, Lx: -84, Mx: -84, Lz: 14, Mz: 14, Ly: -0.3, My: -0.3, Ax: 0, Bx: 0, Az: 26, Bz: 26, face: 'hurt' }),
};

// 每个人的亮相动作：u 从 0 到 1，选人、过关时用
const E1 = (u, a, b) => { const k = Math.max(0, Math.min(1, (u - a) / (b - a))); return k * k * (3 - 2 * k); }, IO = (u) => E1(u, 0, 0.16) * (1 - E1(u, 0.84, 1));
export const FLAIR = {
  // 阿灯：立正敬礼，蹦一下
  wick: (u, t) => { const k = IO(u), j = S(E1(u, 0.45, 0.75) * PI); return { Ax: -128 * k, Az: 30 * k + 8, Ae: -92 * k, Bx: -8, Bz: 14 + 40 * j, Be: -14, hz: 8 * k, cy: -8 * k, y: j * 0.26, Lx: -14 * j, Lk: 26 * j, Mk: 26 * j, by: -0.03 * k, prop: t * 700, face: u > 0.4 && u < 0.85 ? 'happy' : 'idle' }; },
  // 铜铜：抡一圈往地上一杵，叉腰
  tonk: (u) => { const a = E1(u, 0, 0.26), b = E1(u, 0.26, 0.38), z = 1 - E1(u, 0.88, 1); return { Ax: (-170 * a + 130 * b) * z, Az: 18, Ae: (-20 - 14 * b) * z, Bx: 24 * b * z, Bz: 46 * b * z + 10, Be: -96 * b * z, wr: -30 * b * z, y: 0.22 * S(a * PI) * (1 - b), by: -0.09 * S(b * PI), hx: -12 * b * z, cy: 10 * b * z, Lz: 9 * b * z, Mz: 9 * b * z, lean: -5 * b * z, face: u > 0.38 && u < 0.86 ? 'happy' : 'focus' }; },
  // 云翎：单脚立，剑指划一圈，衣袂飘起来
  plume: (u) => { const k = IO(u), w = E1(u, 0.1, 0.55); return { y: 0.2 * k + 0.03 * S(u * 14), yaw: 360 * E1(u, 0.08, 0.5), Ax: (-150 + 60 * w) * k, Az: 24 * k + 8, Ae: -16, Bx: 16 * k, Bz: 66 * k + 8, Be: -14, Lx: -58 * k, Lk: 96 * k, Mx: 6 * k, lean: 4 * k, hy: -12 * k, hx: -5 * k, face: u > 0.55 && u < 0.88 ? 'focus' : 'idle' }; },
  // 菇咪：转个圈，法杖一点，打个小哈欠
  morel: (u) => { const k = IO(u), j = S(E1(u, 0.1, 0.5) * PI); return { yaw: -360 * E1(u, 0.08, 0.5), y: j * 0.24, Ax: -150 * k, Az: 20 * k + 10, Ae: -18, wr: 4 * k, wz: 0, Bx: -30 * k, Bz: 58 * k + 6, Be: -40 * k, hz: 13 * E1(u, 0.5, 0.62) * k, lean: -4 * k, Lx: -30 * j, Lk: 60 * j, face: u > 0.5 && u < 0.9 ? 'happy' : 'idle' }; },
  // 噗噜：左右摇着蹦，两只手举高高
  blup: (u) => { const k = IO(u), b = Math.abs(S(u * PI * 4)); return { y: b * 0.24 * k, by: -0.05 * (1 - b) * k, Ax: -158 * k, Az: (26 + 14 * S(u * 25)) * k + 8, Ae: -10, Bx: -158 * k, Bz: (26 - 14 * S(u * 25)) * k + 8, Be: -10, hz: 12 * S(u * PI * 4) * k, hipZ: 7 * S(u * PI * 4) * k, Lx: -18 * b * k, Lk: 30 * b * k, Mx: 14 * b * k, Mk: 30 * b * k, face: u > 0.08 && u < 0.92 ? 'happy' : 'idle' }; },
  // 蜥蜥：压低身子点节拍，抬手比个炮
  skitter: (u) => { const k = IO(u), b = Math.abs(S(u * PI * 5)), p = E1(u, 0.5, 0.6) * k; return { by: (-0.09 - 0.05 * b) * k, cy: -26 * k + 34 * p, hy: 22 * k - 26 * p, hx: 9 * b * k * (1 - p), lean: 7 * k, Ax: (-40 - 58 * p) * k, Az: 14, Ae: (-70 + 62 * p) * k - 6, wr: 0, Bx: -30 * k, Bz: 30 * k + 8, Be: -84 * k, Lx: -26 * k, Lk: 38 * k, Mx: 16 * k, Mk: 24 * k, Lz: 8 * k, Mz: 8 * k, face: p > 0.5 ? 'happy' : 'idle' }; },
};
