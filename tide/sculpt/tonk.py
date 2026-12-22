# 铜铜：古代。戴着青铜小兽头盔的小将，兽头的上颚就是盔沿。标志：兽头盔、大红围巾、短披风
from rig import *
def make():
    K = Kid('tonk'); BR, BH, BD = '#b4621e', '#e39a3c', '#6e3616'; TE, TL = '#158a7e', '#7fe8cf'; RE, RD, RL = '#d8242e', '#941428', '#ff5a48'; CR, SK, SKD = '#fff0d2', '#ffdcb8', '#f6b48c'; HA = '#4a261c'; GO = '#f2b338'
    yh = K.yh; cy = yh + .44
    K.fly('cape0', 'chest', 0, K.yc + .2, -.2, 6, 3, 2.2, .8, 60); K.fly('cape1', 'cape0', 0, K.yc - .02, -.27, 7, 5, 2.6, 1, 45); K.fly('plume0', 'head', 0, cy + .5, -.1, 5, 3, 2.0, 1, 55); K.fly('plume1', 'plume0', 0, cy + .62, -.36, 9, 6, 2.4, 1.4, 38); K.fly('earR', 'head', -.45, cy + .24, -.05, 2, 3, 3.1, .6, 90); K.fly('earL', 'head', .45, cy + .24, -.05, 2, 3, 3.1, .6, 90)
    F_ = K.fig(); add = F_.add
    # —— 头：额头宽、腮帮鼓、下巴短
    skull = U(ball((0, cy, 0), (.515, .455, .48)), ball((.235, cy - .16, .17), .245), ball((-.235, cy - .16, .17), .245), k=.22)
    nose = ball((0, cy - .125, .455), (.034, .026, .03)); hd = U(skull, nose, k=.035)
    add(hd, paint(grad(SKD, SK, cy - .42, cy - .2), ('#ff9a86', lambda P, N: .55 * np.exp(-((np.abs(P[:, 0]) - .3) / .085) ** 2 - ((P[:, 1] - cy + .185) / .055) ** 2) * (P[:, 2] > .1)), ('#ff9478', lambda P, N: .5 * ss(.05, .02, ln(P - V(0, cy - .125, .47))))), 'head', (-.6, cy - .5, -.55), (.6, cy + .5, .6), .16, gloss=.25, edge=.15)
    # —— 头盔
    helm = off(skull, .058); face = ball((0, cy - .16, .5), (.43, .365, .42)); # 露脸的洞
    muz = U(ball((0, cy + .275, .335), (.215, .125, .17)), ball((.09, cy + .245, .43), (.105, .085, .09)), ball((-.09, cy + .245, .43), (.105, .085, .09)), k=.05)
    brow = mir(tube([(.05, cy + .40, .36), (.17, cy + .455, .30), (.30, cy + .40, .24)], [.035, .06, .03], 10)); shape = cut(U(helm, brow, k=.06), face, off(skull, .012), k=.012)
    for a, z1, ln_ in ((.50, .02, .34), (.86, .03, .36), (1.22, .02, .33), (1.58, .0, .28)): # 盔上的青铜纹：左右各四道，前粗后尖，嵌在表面
        clip = lambda P, a=a, z1=z1, ln_=ln_: np.abs(np.arctan2(np.abs(P[:, 0]), P[:, 1] - cy + .05) - a - .35 * (z1 - P[:, 2]) ** 2) * .55 - np.float32(.042) * np.maximum(0, np.sin(np.clip((z1 - P[:, 2]) / ln_, 0, 1) * np.pi)) ** .7 + .001
        add(X(off(helm, .010), clip, k=.004), flatc(TE), 'head', (-.68, cy - .25, z1 - ln_ - .02), (.68, cy + .6, z1 + .02), .30, vox=.012, gloss=.6, metal=.35)
    add(shape, paint(grad(BD, BR, cy - .45, cy + .1), (BH, lambda P, N: .75 * ss(.2, .55, P[:, 1] - cy) * ss(0, .8, N[:, 1]))), 'head', (-.68, cy - .55, -.62), (.68, cy + .62, .66), .2, gloss=.62, metal=.75)
    add(edge(helm, face, .038), grad(BH, GO, cy - .4, cy + .2), 'head', (-.6, cy - .62, -.1), (.6, cy + .3, .62), .22, gloss=.7, metal=.9)
    add(muz, paint(grad('#f2d29a', CR, cy + .17, cy + .33), (BD, lambda P, N: .8 * ss(.012, .003, np.abs(P[:, 0])) * ss(cy + .3, cy + .26, P[:, 1]) * (P[:, 2] > .4))), 'head', (-.3, cy + .1, .1), (.3, cy + .45, .6), .22, gloss=.35, edge=.4)
    add(ball((0, cy + .325, .485), (.062, .042, .045)), flatc(RD), 'head', (-.1, cy + .25, .4), (.1, cy + .4, .56), .3, gloss=.8)
    for s in (-1, 1): # 两颗小虎牙、宝石眼、圆耳朵
        add(cone((s * .15, cy + .2, .455), (s * .155, cy + .105, .468), .03, .006), flatc('#fffaf0'), 'head', (s * .15 - .06, cy + .06, .38), (s * .15 + .06, cy + .26, .54), .3, gloss=.7)
        e = (s * .215, cy + .375, .345); add(ball(e, (.082, .088, .06)), flatc('#fff8e6'), 'head', (e[0] - .12, e[1] - .12, .24), (e[0] + .12, e[1] + .12, .46), .25, gloss=.6); add(ball((e[0] - s * .012, e[1] - .008, e[2] + .03), (.054, .062, .046)), grad(TL, TE, e[1] - .06, e[1] + .05), 'head', (e[0] - .1, e[1] - .1, .3), (e[0] + .1, e[1] + .1, .48), .3, gloss=.95); add(ball((e[0] - s * .016, e[1] - .006, e[2] + .066), (.02, .032, .014)), flatc('#123a3a'), 'head', (e[0] - .06, e[1] - .06, .34), (e[0] + .06, e[1] + .06, .48), .4, gloss=.9); add(ball((e[0] - s * .004 - .014, e[1] + .026, e[2] + .068), .013), flatc('#ffffff'), 'head', (e[0] - .06, e[1] - .03, .34), (e[0] + .06, e[1] + .08, .48), .5, em=.6)
        c = 'earR' if s < 0 else 'earL'; ec = (s * .5, cy + .27, -.03); ear = cut(ball(ec, (.15, .16, .075)), ball((ec[0], ec[1] + .005, ec[2] + .085), (.105, .115, .07)), k=.02); add(ear, paint(grad(BR, BH, ec[1] - .1, ec[1] + .15), (RE, lambda P, N, ec=ec: ss(.012, -.004, ball((ec[0], ec[1] + .005, ec[2] + .085), (.108, .118, .073))(P)))), joint('head', c, (s * .43, cy + .22, 0), (s, .5, 0), .05), (ec[0] - .2, ec[1] - .2, -.16), (ec[0] + .2, ec[1] + .2, .1), .24, gloss=.55, metal=.6)
        add(U(ball((s * .52, cy - .17, .06), (.05, .1, .1)), k=0), flatc(TE), 'head', (s * .52 - .1, cy - .3, -.08), (s * .52 + .1, cy - .04, .2), .3, gloss=.7, metal=.5); add(tor((s * .553, cy - .17, .06), .078, .018, (0, 0, 90)), flatc(GO), 'head', (s * .55 - .06, cy - .3, -.08), (s * .55 + .06, cy - .04, .2), .35, gloss=.8, metal=.9)
    for s in (-1, 1): h = tube([(s * .2, cy + .47, .13), (s * .29, cy + .6, .15), (s * .4, cy + .66, .12), (s * .46, cy + .75, .07)], [.055, .05, .036, .008], 14); add(h, grad(BD, GO, cy + .48, cy + .7), 'head', (min(s * .12, s * .55), cy + .38, -.02), (max(s * .12, s * .55), cy + .82, .24), .2, gloss=.8, metal=.9)
    # 红缨：一根粗辫子往后甩
    pl = [(0, cy + .47, -.06), (0, cy + .63, -.12), (0, cy + .68, -.28), (0, cy + .54, -.46), (0, cy + .28, -.60), (0, cy + .02, -.62)]; T = tube(pl, lambda u: .035 + .095 * np.sin(min(1, u * 1.12) * np.pi) ** .7 * (1 if u < .9 else (1 - u) * 6 + .4), 22)
    tuft = disp(T, lambda P: -.010 * np.abs(np.sin(np.arctan2(P[:, 0], .3) * 34)) * ss(.05, .2, T.u(P))); add(tuft, paint(lambda P, N: mix(hx(RD), hx(RE), ss(.0, .35, T.u(P))), (RL, lambda P, N: ss(.6, 1., T.u(P)))), chain(['head', 'plume0', 'plume1'], T, [0, .3, .8]), (-.2, cy - .15, -.8), (.2, cy + .85, .1), .3, vox=.012, gloss=.3)
    add(U(rev([(.10, 0), (.085, .05), (.06, .075), (.075, .11), (0, .125)], (0, cy + .475, -.05), rot=(-10, 0, 0)), k=0), flatc(GO), 'head', (-.14, cy + .43, -.2), (.14, cy + .63, .1), .3, gloss=.8, metal=.95)
    # 刘海：盔沿底下露出一点
    add(X(U(*[tube([(x, cy + .2, .455 - x * x * 1.0), (x * 1.06 + d, cy + .09, .505 - x * x * 1.15), (x * 1.1 + d * 2.2, cy + .02, .492 - x * x * 1.2)], [.05, .042, .006], 8, ((x * 1.2, 0, 1), .5)) for x, d in ((-.2, -.02), (-.1, .012), (.0, -.012), (.1, .012), (.2, .02))], k=.012), off(helm, .02), k=.01), grad('#8a4a2c', HA, cy + .02, cy + .16), 'head', (-.34, cy - .02, .3), (.34, cy + .24, .6), .3, vox=.010, gloss=.45)
    # —— 围巾：绕一圈，打个结
    ys = K.yc + .2; sc = U(tor((0, ys, 0), .2, .082, (6, 0, 0), (1.12, 1)), ball((.12, ys - .03, .2), (.075, .062, .055)), k=.03); fold = lambda P: .009 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 11 + P[:, 1] * 26); add(disp(sc, fold), paint(grad(RD, RE, ys - .08, ys + .05), (RL, lambda P, N: .5 * ss(.3, 1, N[:, 1]))), 'chest', (-.38, ys - .16, -.36), (.38, ys + .14, .36), .2, gloss=.2)
    tl = tube([(.13, ys - .04, .24), (.17, ys - .14, .29), (.15, ys - .27, .30)], [.035, .058, .065], 10, ((0, .2, 1), .38)); add(X(tl, plane((.15, -1, 0), -(ys - .27) + .03), k=.01), grad(RL, RE, ys - .3, ys - .12), 'chest', (.02, ys - .36, .18), (.28, ys, .4), .25, gloss=.2)
    # —— 躯干：圆筒小胸甲
    tr = rev([(.17, K.yb - .10), (.225, K.yb - .06), (.25, K.yb + .06), (.245, K.yb + .2), (.21, K.yb + .33), (.12, K.yb + .39)], sc=(1.08, .96), sm=18, r=.015); add(tr, grad(BD, BR, K.yb - .1, K.yb + .2), K.wBody(), (-.34, K.yb - .16, -.32), (.34, K.yb + .44, .32), .2, gloss=.6, metal=.75)
    pl_ = X(off(tr, .022), ball((0, K.yb + .17, .3), (.205, .165, .22)), k=.02); add(pl_, paint(grad(BR, BH, K.yb + .02, K.yb + .3)), K.wBody(), (-.26, K.yb - .02, .05), (.26, K.yb + .36, .36), .22, gloss=.7, metal=.85)
    for s in (-1, 1): # 胸甲上的云纹：两个反向的卷
        p = [(s * (.02 + .062 * np.cos(a) * (1 - i * .055) + .055), K.yb + .2 + .062 * np.sin(a) * (1 - i * .055)) for i, a in enumerate(np.linspace(-2.2, 4.2, 14))]; q = [(x, y, .3) for x, y in p]; t2 = tube(q, .0135, 26, None, True); add(X(lambda P, t2=t2: t2(np.stack([P[:, 0], P[:, 1], np.full(len(P), .3, F)], 1)), off(tr, .036), k=.004), flatc(TE), K.wBody(), (s * .085 - .11, K.yb + .1, .1), (s * .085 + .11, K.yb + .3, .36), .35, vox=.008, gloss=.6, metal=.4)
    belt = band(tr, .034, plane((0, 1, 0), K.yb + .045), plane((0, -1, 0), -(K.yb - .035))); add(belt, flatc(RD), 'body', (-.34, K.yb - .06, -.34), (.34, K.yb + .07, .34), .25, gloss=.4)
    add(cyl((0, K.yb + .003, .268), .072, .024, .012, (90, 0, 0)), flatc(GO), 'body', (-.1, K.yb - .1, .2), (.1, K.yb + .1, .34), .3, gloss=.85, metal=.95); add(ball((0, K.yb + .003, .293), (.04, .04, .02)), flatc(TE), 'body', (-.07, K.yb - .07, .24), (.07, K.yb + .07, .34), .35, gloss=.95)
    # 甲裙：六片甲叶，一片红一片铜，下缘镶金
    for i in range(7):
        a = (i - 3) * 50 + 25 * 0; 
        if abs(a) > 151: continue
        r_ = np.radians(a); c = (np.sin(r_) * .262, K.yb - .10, np.cos(r_) * .238); R0 = (16, 0, 0); g = box((0, 0, 0), (.092, .105, .02), .018); 
        tf = lambda P, c=c, a=a: ((P - V(*c)) @ eul((0, a, 0))) @ eul((-17, 0, 0)); pnl = lambda P, tf=tf, g=g: g(tf(P)); trim = lambda P, tf=tf: box((0, -.088, .004), (.095, .02, .024), .012)(tf(P)); w = lambda P, r_=r_: {'body': 1 - .55 * ss(K.yb - .04, K.yb - .2, P[:, 1]) * (abs(r_) < 1.2), ('hpR' if np.sin(r_) < -.1 else 'hpL' if np.sin(r_) > .1 else 'body2'): .55 * ss(K.yb - .04, K.yb - .2, P[:, 1]) * (abs(r_) < 1.2)}
        ww = (lambda P, w=w: {k: v for k, v in w(P).items() if k != 'body2'}); lo, hi = (c[0] - .17, K.yb - .27, c[2] - .17), (c[0] + .17, K.yb + .05, c[2] + .17); add(pnl, grad(RD if i % 2 == 0 else BD, RE if i % 2 == 0 else BR, K.yb - .22, K.yb - .02), ww, lo, hi, .2, gloss=.45, metal=0 if i % 2 == 0 else .7); add(trim, flatc(GO), ww, lo, hi, .25, gloss=.8, metal=.95)
    # —— 披风
    def cape(P):
        t = np.clip((K.yc + .2 - P[:, 1]) / .5, 0, 1); w = .2 + .16 * t; zc = -.2 - .13 * t - .04 * t * t + .10 * (P[:, 0] / w) ** 2 * (1 - .5 * t) + .018 * np.sin(P[:, 0] * 34) * t; d = np.maximum(np.abs(P[:, 2] - zc) * .85 - .014, np.abs(P[:, 0]) - w); d = np.maximum(d, P[:, 1] - K.yc - .2); bot = K.yc - .28 - .035 * np.cos(P[:, 0] / w * np.pi); return np.maximum(d, bot - P[:, 1]) * .8 - .008
    ck = along(['chest', 'cape0', 'cape1'], [K.yc + .2, K.yc + .04, K.yc - .24]); lo, hi = (-.46, K.yc - .38, -.52), (.46, K.yc + .26, .02); hem = lambda P: P[:, 1] - (K.yc - .28 - .035 * np.cos(P[:, 0] / .36 * np.pi)) - .035
    add(cape, paint(grad(RD, RE, K.yc - .3, K.yc + .1), (RL, lambda P, N: .35 * ss(.2, .9, N[:, 0] * np.sin(P[:, 0] * 34)))), ck, lo, hi, .2, gloss=.2, edge=.3); add(X(off(cape, .009), hem, k=.006), flatc(GO), ck, lo, hi, .2, gloss=.7, metal=.8)
    # —— 手臂、手、护肩、护腕
    for s in (-1, 1):
        c = 'R' if s < 0 else 'L'; w = K.wArm(s); add(cone(K.AP(s, -.02), K.AP(s, .22), .078, .07), grad(RD, RE, K.ys - .2, K.ys), w, tuple(np.minimum(K.AP(s, -.02), K.AP(s, .22)) - .12), tuple(np.maximum(K.AP(s, -.02), K.AP(s, .22)) + .12), .22, gloss=.2)
        for i, (r, col) in enumerate(((.135, BR), (.112, RE))): # 两层护肩
            p = K.AP(s, .015 + i * .052, .02); lay = X(ball(p, (r, r, r * 1.08)), (lambda P, s=s, i=i: (P - V(*K.AP(s, .035 + i * .055))) @ V(*K.AD(s))), k=.012); add(lay, grad(BD if i == 0 else RD, BH if i == 0 else RL, p[1] - .1, p[1] + .12), rigid('sh' + c), (p[0] - .2, p[1] - .2, -.2), (p[0] + .2, p[1] + .2, .2), .34, gloss=.6 if i == 0 else .4, metal=.8 if i == 0 else 0)
            if i == 0: add(ball(K.AP(s, -.03, .135), .032), flatc(GO), 'sh' + c, tuple(V(*K.AP(s, -.03, .135)) - .06), tuple(V(*K.AP(s, -.03, .135)) + .06), .4, gloss=.85, metal=.95)
        cf = cone(K.AP(s, .2), K.AP(s, .275), .085, .105); lo, hi = tuple(np.minimum(K.AP(s, .15), K.AP(s, .3)) - .13), tuple(np.maximum(K.AP(s, .15), K.AP(s, .3)) + .13); D = V(*K.AD(s)); cp = lambda P, s=s: np.maximum((P - V(*K.AP(s, .3))) @ D, -(P - V(*K.AP(s, .175))) @ D); add(X(cf, cp, k=.02), grad(BD, BR, K.ys - .3, K.ys - .1), 'el' + c, lo, hi, .2, gloss=.6, metal=.8); add(edge(cf, lambda P, s=s: (P - V(*K.AP(s, .29))) @ D, .02), flatc(GO), 'el' + c, lo, hi, .25, gloss=.8, metal=.95)
        h0 = K.AP(s, K.o['ua'] + K.o['hand']); add(K.hand(s), grad(SKD, SK, h0[1] - .09, h0[1] + .03), 'el' + c, tuple(V(*h0) - .15), tuple(V(*h0) + .15), .22, vox=.011, gloss=.25, edge=.3)
        # 腿和虎头靴
        x = s * K.o['lw']; wl = K.wLeg(s); add(cone((x, .34, 0), (x, .16, 0), .108, .09), flatc(RD), wl, (x - .16, .08, -.16), (x + .16, .46, .16), .22, gloss=.2)
        bt = U(cone((x, .19, -.005), (x, .09, 0), .098, .1), ball((x, .07, .06), (.108, .075, .155)), k=.05); bt = X(bt, plane((0, -1, 0), 0), k=.02); add(bt, paint(grad(BD, BR, .0, .22), (BH, lambda P, N: ss(.1, .16, P[:, 2]) * .8)), 'kn' + c, (x - .17, -.03, -.17), (x + .17, .3, .27), .2, gloss=.55, metal=.7); add(edge(cone((x, .19, -.005), (x, .09, 0), .098, .1), plane((0, 1, 0), .205), .022), flatc(GO), 'kn' + c, (x - .17, .14, -.17), (x + .17, .27, .17), .25, gloss=.8, metal=.95)
    F_.build(); F_.facepatch(hd, (0, cy, 0), .92, .62, -.30); return K, K.meta()
if __name__ == '__main__': K, m = make(); K.F.save('../js/fig/tonk.js', m)
