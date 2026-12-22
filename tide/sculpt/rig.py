from sdf import *
A0 = 42.0 # 雕的时候手臂往外张的角度，介于垂手和平举之间，两头都不容易拉坏
def edge(a, b, r): return lambda P: np.sqrt(a(P) ** 2 + b(P) ** 2) - r # 两个面的交线上滚一条边
def band(sd, t, *clip, k=.006): return X(off(sd, t), *clip, k=k) # 贴着表面的一层
class Kid: # 通用小人：大头、没脖子、短手短脚
    def __init__(s, name, **o):
        s.o = dict(hip=.34, body=.40, chest=.18, head=.27, sw=.27, sy=.15, lw=.125, lg=.14, ua=.15, hand=.19, top=.9); s.o.update(o); q = s.o; s.name = name
        s.yb = q['body']; s.yc = s.yb + q['chest']; s.yh = s.yc + q['head']; s.ys = s.yc + q['sy']; B = []
        def b(n, p, x, y, z, **k): B.append(dict(n=n, p=p, at=[round(x, 4), round(y, 4), round(z, 4)], **k))
        b('body', '', 0, q['body'], 0); b('chest', 'body', 0, q['chest'], 0); b('head', 'chest', 0, q['head'], 0)
        for sd, c in ((-1, 'R'), (1, 'L')): b('sh' + c, 'chest', sd * q['sw'], q['sy'], 0); b('el' + c, 'sh' + c, 0, -q['ua'], 0); b('hp' + c, '', sd * q['lw'], q['hip'], 0); b('kn' + c, 'hp' + c, 0, -q['lg'], 0)
        s.B = B; s.F = None; a = np.radians(A0); s.a = (np.sin(a), np.cos(a))
    def fly(s, n, p, x, y, z, sx=7, w=3, f=2.2, sy=1, k=60): # 会飘的骨头，x y z 是绝对位置；父骨头原点用表算
        o = s.org(p); s.B.append(dict(n=n, p=p, at=[round(x - o[0], 4), round(y - o[1], 4), round(z - o[2], 4)], sway=[sx, w, f, sy, k])); return n
    def org(s, n):
        d = {b['n']: b for b in s.B}; p = np.zeros(3)
        if n[:2] in ('sh', 'el') and n in ('shR', 'shL', 'elR', 'elL'):
            c = -1 if n[2] == 'R' else 1; return np.array(s.AP(c, 0 if n[:2] == 'sh' else s.o['ua']))
        while n: p += d[n]['at']; n = d[n]['p']
        return p
    def fig(s): s.F = Fig(s.name, s.B); return s.F
    def AP(s, sd, d, out=0., z=0.): return (sd * (s.o['sw'] + s.a[0] * d + s.a[1] * out), s.ys - s.a[1] * d + s.a[0] * out, z) # 手臂上离肩膀 d 的点；out 往上外侧
    def AD(s, sd): return (sd * s.a[0], -s.a[1], 0)
    def arot(s, sd): return (0, 0, sd * A0) # 让局部 -y 顺着手臂
    def wArm(s, sd, w=.05, sh=.05):
        c = 'R' if sd < 0 else 'L'; e = V(*s.AP(sd, s.o['ua'])); d = V(*s.AD(sd)); s0 = V(*s.AP(sd, .02))
        def f(P): t = ss(-w, w, (P - e) @ d); u = ss(-sh, sh, (P - s0) @ d); return {'chest': 1 - u, 'sh' + c: u * (1 - t), 'el' + c: u * t}
        return f
    def wLeg(s, sd, w=.05): c = 'R' if sd < 0 else 'L'; return joint('hp' + c, 'kn' + c, (0, s.o['hip'] - s.o['lg'], 0), (0, -1, 0), w)
    def wBody(s, y0=None, y1=None): y0 = s.yb if y0 is None else y0; y1 = s.yc + .06 if y1 is None else y1; return along(['body', 'chest'], [y0, y1])
    def hand(s, sd, r=.088, grip=True, fingers=3): # 圆手套：掌、拇指、浅浅的指缝
        d0 = s.o['ua'] + s.o['hand']; c = s.AP(sd, d0); tm0 = s.AP(sd, d0 - .035, 0, .06); tm1 = s.AP(sd, d0 + .015, -.02 if grip else .02, .105 if not grip else .1)
        f = U(ball(c, (r, r * 1.02, r * 1.08)), cone(tm0, tm1, r * .42, r * .38), k=.04); D = V(*s.AD(sd)); n = V(sd * s.a[1], s.a[0], 0) # n：手背方向
        def g(P): # 指缝：在手指那一半刻浅沟
            q = P - V(*c); z = q[:, 2]; a = q @ D; gr = np.zeros(len(P), F)
            for zz in ((-.03, .03) if fingers == 3 else (0.,)): gr += np.exp(-((z - zz) / .008) ** 2)
            return f(P) + gr * .012 * ss(.0, .05, a)
        return g
    def meta(s): return dict(bindA=A0, o=s.o, at={'head': [0, round(s.yh, 4), 0]})
