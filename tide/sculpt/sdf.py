# 雕塑管线：用距离场（SDF）捏形状 → 抽网格 → 减面 → 贴回曲面 → 上色 / AO / 骨骼权重 → 导出
# 坐标和游戏一致：y 朝上，+z 是正面，角色右手在 -x
import numpy as np, json, base64, sys, os
from skimage.measure import marching_cubes
import fast_simplification as fs
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
F = np.float32
import threading; LK = threading.Lock()
def V(*a): return np.array(a, F)
def ln(v): return np.sqrt(np.einsum('ij,ij->i', v, v))
# —— 组合 ——
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def U(*fs_, k=0.0): # 融合
    def f(P):
        d = fs_[0](P)
        for g in fs_[1:]: d = smin(d, g(P), k)
        return d
    return f
def X(a, *bs, k=0.0): # 相交
    def f(P):
        d = a(P)
        for b in bs: d = smax(d, b(P), k)
        return d
    return f
def cut(a, *bs, k=0.0): # 挖掉
    def f(P):
        d = a(P)
        for b in bs: d = smax(d, -b(P), k)
        return d
    return f
def off(a, r): return lambda P: a(P) - r
def shell(a, t): return lambda P: np.abs(a(P)) - t
def disp(a, fn): return lambda P: a(P) + fn(P)
def mir(a): return lambda P: a(np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)) # 左右对称
def xf(a, pos=(0, 0, 0), rot=(0, 0, 0), s=1.0): # 先转后移（欧拉 xyz，度）
    R = eul(rot); p = V(*pos)
    return lambda P: a(((P - p) @ R) / F(s)) * F(s)
def eul(r):
    x, y, z = np.radians(r); cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Rx @ Ry @ Rz).astype(F)
# —— 基本形 ——
def ball(c, r):
    c = V(*c); r = V(*(r if hasattr(r, '__len__') else (r, r, r)))
    def f(P):
        q = P - c; k0 = ln(q / r); k1 = ln(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
    return f
def cone(a, b, ra, rb): # 两头粗细不同的胶囊
    a, b = V(*a), V(*b); ba = b - a; L = float(ba @ ba)
    def f(P):
        t = np.clip(((P - a) @ ba) / L, 0, 1); return ln(P - a - t[:, None] * ba) - (ra + (rb - ra) * t)
    return f
def box(c, h, r=.02, rot=(0, 0, 0)):
    c = V(*c); h = V(*h) - r; R = eul(rot)
    def f(P):
        q = np.abs((P - c) @ R) - h; return ln(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r
    return f
def tor(c, R0, r, rot=(0, 0, 0), sc=(1, 1)): # 环躺在 xz 平面
    c = V(*c); R = eul(rot)
    def f(P):
        q = (P - c) @ R; x = ln(np.stack([q[:, 0] / sc[0], q[:, 2] / sc[1]], 1)) - R0; return np.sqrt(x * x + q[:, 1] ** 2) - r
    return f
def cyl(c, r, h, rd=.02, rot=(0, 0, 0)): # 圆柱，h 是半高
    c = V(*c); R = eul(rot)
    def f(P):
        q = (P - c) @ R; dx = ln(q[:, [0, 2]]) - r + rd; dy = np.abs(q[:, 1]) - h + rd
        return np.minimum(np.maximum(dx, dy), 0) + np.sqrt(np.maximum(dx, 0) ** 2 + np.maximum(dy, 0) ** 2) - rd
    return f
def plane(n, d): # 法线 n 一侧是外面
    n = V(*n); n = n / np.linalg.norm(n); return lambda P: P @ n - d
def smooth(p, n=24): # Catmull-Rom 细分
    p = np.array(p, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(len(p) - 1):
        a, b, c, d = q[i:i + 4]; m = max(2, int(np.ceil(n / (len(p) - 1))))
        for j in range(m): t = j / m; o.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    o.append(p[-1]); return np.array(o, F)
def tube(p, r, n=20, flat=None, sm=True): # 粗细会变的管子。r：数字 / 列表 / 函数(0..1)。flat=(法线,比例,参考点) 压扁
    p = smooth(p, n) if sm else np.array(p, F); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); u = L / L[-1]
    R = np.array([r(x) for x in u], F) if callable(r) else np.interp(u, np.linspace(0, 1, len(r)), r).astype(F) if hasattr(r, '__len__') else np.full(len(p), r, F)
    if flat: fn = V(*flat[0]); fn = fn / np.linalg.norm(fn); fk = flat[1]; fc = V(*flat[2]) if len(flat) > 2 else p[len(p) // 2]
    lo, hi = p.min(0) - R.max() - .01, p.max(0) + R.max() + .01
    def f(P, uv=False):
        k = 1.0
        if flat:
            P = P + np.outer((P - fc) @ fn, fn) * (1 / fk - 1); q = p + np.outer((p - fc) @ fn, fn) * (1 / fk - 1); k = fk if fk < 1 else 1
        else: q = p
        d = np.full(len(P), 1e9, F); uu = np.zeros(len(P), F)
        for i in range(len(q) - 1):
            a, ba = q[i], q[i + 1] - q[i]; t = np.clip(((P - a) @ ba) / max(1e-9, float(ba @ ba)), 0, 1); e = ln(P - a - t[:, None] * ba) - (R[i] + (R[i + 1] - R[i]) * t); m = e < d; d[m] = e[m]; uu[m] = u[i] + (u[i + 1] - u[i]) * t[m]
        return uu if uv else d * k
    f.u = lambda P: f(P, True); return f
def poly2(pts): # 平面多边形的有符号距离
    v = np.array(pts, F); n = len(v)
    def f(x, y):
        d = (x - v[0, 0]) ** 2 + (y - v[0, 1]) ** 2; s = np.ones(len(x), F); j = n - 1
        for i in range(n):
            ex, ey = v[j] - v[i]; wx, wy = x - v[i, 0], y - v[i, 1]; t = np.clip((wx * ex + wy * ey) / max(1e-12, ex * ex + ey * ey), 0, 1); d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
            c1, c2, c3 = y >= v[i, 1], y < v[j, 1], ex * wy > ey * wx; m = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); s[m] *= -1; j = i
        return s * np.sqrt(d)
    return f
def rev(pts, c=(0, 0, 0), sc=(1, 1), r=.0, rot=(0, 0, 0), sm=0): # 旋转体：[(半径,高度)…]，首尾自动接回轴
    q = [tuple(p) for p in pts]; q = smooth([(a, b, 0) for a, b in q], sm)[:, :2].tolist() if sm else q; q = [(0, q[0][1])] + q + [(0, q[-1][1])] if q[0][0] > 0 else q; g = poly2(q); c = V(*c); R = eul(rot)
    def f(P): p = (P - c) @ R; return g(np.sqrt((p[:, 0] / sc[0]) ** 2 + (p[:, 2] / sc[1]) ** 2), p[:, 1]) - r
    return f
def ext(pts, h, rd=.01, pos=(0, 0, 0), rot=(0, 0, 0)): # 平面图形拉出厚度（xy 平面，沿 z）
    g = poly2(pts); p0 = V(*pos); R = eul(rot)
    def f(P):
        p = (P - p0) @ R; a = g(p[:, 0], p[:, 1]) + rd; b = np.abs(p[:, 2]) - h + rd; return np.minimum(np.maximum(a, b), 0) + np.sqrt(np.maximum(a, 0) ** 2 + np.maximum(b, 0) ** 2) - rd
    return f
def star(R, r, n=5): return [(np.sin(i * np.pi / n) * (r if i % 2 else R), np.cos(i * np.pi / n) * (r if i % 2 else R)) for i in range(2 * n)]
def ring(n, f, a0=0.0): return [f(a0 + i / n * 2 * np.pi, i) for i in range(n)]
# —— 颜色 ——
def hx(c):
    if not isinstance(c, str): return np.array(c, F)
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], F) / 255
def mix(a, b, t): t = np.clip(np.asarray(t, F), 0, 1); return a * (1 - t[..., None]) + b * t[..., None]
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def flatc(c): c = hx(c); return lambda P, N: np.tile(c, (len(P), 1))
def grad(c0, c1, y0, y1, ax=1): a, b = hx(c0), hx(c1); return lambda P, N: mix(a, b, ss(y0, y1, P[:, ax]))
def paint(base, *layers): # layers: (颜色, 遮罩函数 P,N→0..1)
    def f(P, N):
        c = base(P, N) if callable(base) else flatc(base)(P, N)
        for col, m in layers: c = mix(c, col(P, N) if callable(col) else hx(col), m(P, N))
        return c
    return f
def near(sd, w=.01): return lambda P, N: ss(w, -w, sd(P)) # 距离场里面的地方上色
# —— 零件 ——
class Part:
    def __init__(s, f, col, bone, lo, hi, vox=.014, err=.0009, gloss=.35, metal=0., em=0., edge=.5, name='', slot=0, cull=True, opt=''):
        s.f, s.col, s.bone, s.lo, s.hi, s.vox, s.err, s.gloss, s.metal, s.em, s.edge, s.name, s.slot, s.cull, s.opt = f, col if callable(col) else flatc(col), bone, V(*lo), V(*hi), vox, err, gloss, metal, em, edge, name, slot, cull, opt
    def mesh(s):
        v = s.vox; n = np.ceil((s.hi - s.lo) / v / 4).astype(int) * 4 + 1; ax = [s.lo[i] + np.arange(n[i]) * v for i in range(3)]; B = 4; nb = (n - 1) // B
        cx = [s.lo[i] + (np.arange(nb[i]) * B + B / 2) * v for i in range(3)]; C = np.stack(np.meshgrid(*cx, indexing='ij'), -1).reshape(-1, 3).astype(F); dc = s.f(C).reshape(nb); act = np.abs(dc) < B * v * 1.35
        D = np.repeat(np.repeat(np.repeat(np.sign(dc) * 9, B, 0), B, 1), B, 2).astype(F); D = np.pad(D, ((0, 1),) * 3, mode='edge'); m = np.zeros(n, bool); I = np.argwhere(act)
        for dx in range(B + 1):
            for dy in range(B + 1):
                for dz in range(B + 1): m[I[:, 0] * B + dx, I[:, 1] * B + dy, I[:, 2] * B + dz] = True
        J = np.argwhere(m); P = s.lo + J.astype(F) * F(v); d = np.concatenate([s.f(P[i:i + 400000]) for i in range(0, len(P), 400000)]); D[m] = d
        if D.min() > 0: print('  空零件', s.name); return None
        vt, fc, _, _ = marching_cubes(D, 0.0, spacing=(v, v, v)); vt = vt.astype(F) + s.lo; fc = fc[:, ::-1].astype(np.int32) if False else fc.astype(np.int32)
        # 减面：误差小的地方合并得多
        if len(fc) > 60:
            with LK: vt, fc = fs.simplify(vt, fc, target_count=max(40, int(len(fc) * s.red()))) # 这个库不能多线程同时用
        vt = vt.astype(F); 
        for _ in range(3): g, d = s.gr(vt); vt = vt - g * np.clip(d, -v * .5, v * .5)[:, None]
        N, _ = s.gr(vt); a, b, c = vt[fc[:, 0]], vt[fc[:, 1]], vt[fc[:, 2]]; fn = np.cross(b - a, c - a); ar = np.linalg.norm(fn, axis=1); ok = ar > 1e-9; fc, fn = fc[ok], fn[ok]
        if (np.einsum('ij,ij->i', fn, N[fc[:, 0]] + N[fc[:, 1]] + N[fc[:, 2]]) < 0).mean() > .5: fc = fc[:, ::-1]
        s.v, s.t, s.n = vt, fc[:, [0, 1, 2]], N; return s
    def red(s): return min(1., s.err_ratio) if hasattr(s, 'err_ratio') else .22
    def gr(s, P, h=.0025):
        e = np.eye(3, dtype=F) * h; g = np.stack([s.f(P + e[i]) - s.f(P - e[i]) for i in range(3)], 1) / (2 * h); l = np.maximum(ln(g), 1e-6); return g / l[:, None], s.f(P) / np.maximum(l, .3)
    def curv(s, P, h=.022): d = s.f(P); return (sum(s.f(P + o) for o in np.concatenate([np.eye(3), -np.eye(3)]).astype(F) * F(h)) / 6 - d) / h
# —— 骨骼权重 ——
def rigid(b): return lambda P: {b: np.ones(len(P), F)}
def joint(b0, b1, p, n, w): # 平面 p、方向 n：过了平面归 b1，中间 w 宽度平滑过渡
    p = V(*p); n = V(*n); n = n / np.linalg.norm(n)
    def f(P): t = ss(-w, w, (P - p) @ n); return {b0: 1 - t, b1: t}
    return f
def chain(bones, tb, stops): # 沿着管子 u 分段：stops 对应每根骨头完全接管的位置
    def f(P):
        u = tb.u(P); o = {}; 
        for i, b in enumerate(bones): w = np.interp(u, stops, [1. if j == i else 0. for j in range(len(bones))]).astype(F); o[b] = o.get(b, 0) + w
        return o
    return f
def along(bones, pts, axis=1): # 沿某个轴按坐标插值
    xs = [p for p in pts]; od = np.argsort(xs)
    def f(P):
        o = {}
        for i, b in enumerate(bones): w = np.interp(P[:, axis], [xs[j] for j in od], [1. if j == i else 0. for j in od]).astype(F); o[b] = o.get(b, 0) + w
        return o
    return f
# —— 整个角色 ——
class Fig:
    K = .42 # 整体减面力度
    def __init__(s, name, bones): s.name = name; s.bones = bones; s.ids = [b['n'] for b in bones]; s.parts = []; s.face = None
    def add(s, f, col, bone, lo, hi, red=.2, **k): p = Part(f, col, bone if callable(bone) else rigid(bone), lo, hi, **k); p.err_ratio = red * s.K; s.parts.append(p); return p
    def build(s, ao=.4, rays=56, ground=True):
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(4) as ex: s.parts = [p for p in ex.map(lambda p: p.mesh(), s.parts) if p is not None]
        # 看不见的里层去掉：三个顶点都埋在别的零件里
        for p in s.parts:
            if not p.cull: continue
            deep = np.zeros(len(p.v), bool)
            for q in s.parts:
                if q is p or not q.cull or (q.opt and q.opt != p.opt): continue
                m = np.all((p.v > q.lo) & (p.v < q.hi), axis=1)
                if m.any(): i = np.flatnonzero(m); deep[i] |= q.f(p.v[i]) < -.022
            keep = ~deep[p.t].all(1); p.t = p.t[keep]; u, inv = np.unique(p.t, return_inverse=True); p.v, p.n, p.t = p.v[u], p.n[u], inv.reshape(-1, 3).astype(np.int32)
        s.parts = [p for p in s.parts if len(p.t)]
        Vv = np.concatenate([p.v for p in s.parts]); o = np.cumsum([0] + [len(p.v) for p in s.parts]); T = np.concatenate([p.t + o[i] for i, p in enumerate(s.parts)]); Nn = np.concatenate([p.n for p in s.parts])
        gy = float(Vv[:, 1].min()) if ground else -50.; i = np.arange(rays) + .5; ph = np.arccos(1 - i / rays * .97); th = np.pi * (1 + 5 ** .5) * i; H = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1); A = np.ones(len(Vv), F)
        for op in sorted({p.opt for p in s.parts}):
            use = [k for k, p in enumerate(s.parts) if p.opt in ('', op) or (op == '' and p.opt == 'top0')]; Tt = np.concatenate([s.parts[k].t + o[k] for k in use]); gv = np.vstack([Vv, [[-3, gy, -3], [3, gy, -3], [3, gy, 3], [-3, gy, 3]]]); L0 = len(Vv); bv = BVHTree.FromPolygons([Vector(map(float, q)) for q in gv], np.vstack([Tt, [[L0, L0 + 2, L0 + 1], [L0, L0 + 3, L0 + 2]]]).tolist())
            for k, p in enumerate(s.parts):
                if p.opt != op: continue
                for q in range(o[k], o[k + 1]):
                    n = Nn[q]; t = np.array([0, 1, 0.]) if abs(n[1]) < .9 else np.array([1., 0, 0]); x = np.cross(t, n); x /= np.linalg.norm(x) + 1e-9; y = np.cross(n, x); org = Vector(map(float, Vv[q] + n * .006)); oc = 0.
                    for h in H:
                        hit = bv.ray_cast(org, Vector(map(float, x * h[0] + y * h[1] + n * h[2])), ao)
                        if hit[3] is not None: oc += h[2] * (1 - hit[3] / ao) ** .8
                    A[q] = 1 - oc / H[:, 2].sum()
        s.G = np.concatenate([np.full(len(p.t), k) for k, p in enumerate(s.parts)])
        C = []; M = []; BI_ = []; BW = []
        for k, p in enumerate(s.parts):
            c = p.col(p.v, p.n); cu = p.curv(p.v); e = np.clip(cu * 2.2, -1, 1) * p.edge; c = np.where((e > 0)[:, None], c + (1 - c) * (e * .30)[:, None], c * (1 + e * .34)[:, None]); C.append(np.clip(c, 0, 1)); M.append(np.tile([p.gloss, p.metal, p.em, p.slot / 255], (len(p.v), 1)))
            if not s.ids: BI_.append(np.zeros((len(p.v), 2), int)); BW.append(np.ones(len(p.v))); continue
            w = p.bone(p.v); W = np.zeros((len(p.v), len(s.ids)), F)
            for b, x in w.items(): W[:, s.ids.index(b)] += x
            j = np.argsort(-W, axis=1)[:, :2]; ww = np.take_along_axis(W, j, 1); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-6); BI_.append(j); BW.append(ww[:, 0])
        s.V, s.T, s.N, s.A, s.C, s.M, s.J, s.W = Vv, T, Nn, A, np.concatenate(C), np.concatenate(M), np.concatenate(BI_), np.concatenate(BW)
        print(s.name, '顶点', len(Vv), '面', len(T), '零件', len(s.parts)); return s
    # 脸贴图铺在头上：从外面往里找到头的表面
    def facepatch(s, head, c, w, h, y=0., up=0., N=22, K=18, lift=.004):
        P = []; UV = []; T = []; c = V(*c)
        for j in range(K + 1):
            for i in range(N + 1): u, v = i / N * 2 - 1, j / K * 2 - 1; a, b = u * w, y + v * h; d = V(np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)); P.append(d); UV.append((i / N, j / K))
        D = np.array(P, F); t = np.full(len(D), 1.3, F)
        for _ in range(60): t -= np.maximum(head(c + D * t[:, None]), -.05) * .8
        Q = c + D * t[:, None]; p = Part(head, '#ffffff', None, (0, 0, 0), (1, 1, 1)); n, _ = p.gr(Q, .01); Q = Q + n * lift
        for j in range(K):
            for i in range(N): a = j * (N + 1) + i; b = a + N + 1; T += [(a, a + 1, b + 1), (a, b + 1, b)]
        s.face = dict(p=Q, n=n, uv=np.array(UV, F), t=np.array(T, np.int32)); return s
    def screen(s, head, c, w, h, y=0., e=3.0, lift=.004):
        P = []; UV = []; T = []; c = V(*c); N, K = 56, 10
        for j in range(K + 1):
            for i in range(N + 1): a = i / N * 2 * np.pi; ca, sa = np.cos(a), np.sin(a); u = np.sign(ca) * abs(ca) ** (2 / e) * j / K; v = np.sign(sa) * abs(sa) ** (2 / e) * j / K; aa, b = u * w, y + v * h; P.append((np.sin(aa) * np.cos(b), np.sin(b), np.cos(aa) * np.cos(b))); UV.append((.5 + u / 2, .5 + v / 2))
        D = np.array(P, F); t = np.full(len(D), 1.3, F)
        for _ in range(60): t -= np.maximum(head(c + D * t[:, None]), -.05) * .8
        Q = c + D * t[:, None]; n, _ = Part(head, '#ffffff', None, (0, 0, 0), (1, 1, 1)).gr(Q, .01)
        for j in range(K):
            for i in range(N): a = j * (N + 1) + i; b = a + N + 1; T += [(a, b, b + 1), (a, b + 1, a + 1)]
        s.face = dict(p=Q + n * lift, n=n, uv=np.array(UV, F), t=np.array(T, np.int32)); return s
    def save(s, path, meta, mode='w'):
        def b64(a): return base64.b64encode(a.tobytes()).decode()
        lo, hi = s.V.min(0), s.V.max(0); sc = float((hi - lo).max()); q = np.round((s.V - lo) / sc * 65535).astype(np.uint16); ops = sorted({p.opt for p in s.parts}); go = np.array([ops.index(p.opt) for p in s.parts])[s.G]; seg = [order(s.T[go == k], 0) for k in range(len(ops))]; od = np.concatenate(seg); grp = {}; q0 = 0
        for k, nm in enumerate(ops): grp[nm] = [q0 * 3, len(seg[k]) * 3]; q0 += len(seg[k])
        
        rm = np.full(len(s.V), -1, np.int64); u, first = np.unique(od.reshape(-1), return_index=True); seq = u[np.argsort(first)]; rm[seq] = np.arange(len(seq)); t = rm[od].astype(np.uint16); g = lambda a: a[seq]
        N8 = np.round(np.clip(g(s.N), -1, 1) * 127).astype(np.int8); C8 = np.round(g(s.C) * 255).astype(np.uint8); A8 = np.round(np.clip(g(s.A), 0, 1) * 255).astype(np.uint8); M8 = np.round(np.clip(g(s.M), 0, 1) * 255).astype(np.uint8); J8 = g(s.J).astype(np.uint8); W8 = np.round(g(s.W) * 255).astype(np.uint8); f = s.face
        d = dict(meta, n=len(seq), t=len(t), grp=grp, lo=[round(float(x), 5) for x in lo], sc=round(sc, 6), bones=s.bones, P=b64(g(q)), N=b64(N8), C=b64(C8), A=b64(A8), M=b64(M8[:, :3]), S=b64(M8[:, 3]) if s.M[:, 3].any() else '', J=b64(J8), W=b64(W8), I=b64(t))
        if f: d['face'] = dict(p=b64(np.round(f['p'], 5).astype(F)), n=b64(np.round(f['n'] * 127).astype(np.int8)), uv=b64(f['uv']), t=b64(f['t'].astype(np.uint16)))
        os.makedirs(os.path.dirname(path), exist_ok=True); open(path, mode, encoding='utf8').write('(window.BI=window.BI||{}).FIG=Object.assign(BI.FIG||{},{' + json.dumps(s.name) + ':' + json.dumps(d, separators=(',', ':')) + '});'); print(path, round(os.path.getsize(path) / 1024), 'KB')
def order(T, n): # 三角形排个序，顶点缓存和压缩都更好
    a = T.min(1); return T[np.argsort(a, kind='stable')]
