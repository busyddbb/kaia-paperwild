# 菇咪：现代魔法。帽子就是脑袋的蘑菇小法师。标志：大蘑菇帽、奶白卷毛双马尾、星星披肩
from rig import *
def make():
    K = Kid('morel', sw=.235, ua=.145, hand=.18, lw=.11, head=.25); P1, P2, PD = '#8a4fd6', '#c391ff', '#4a2a92'; CR, CW = '#fff1dc', '#ffe0c8'; HP, HL, HD = '#f7a8cc', '#ffd9e8', '#c86aa6'; SK, SKD = '#fff0e4', '#ffcdbb'; GO = '#ffc94a'; NV, NL = '#3b2a86', '#6a55d0'
    yh = K.yh; cy = yh + .42; hy = cy + .13
    K.fly('hat', 'head', 0, cy + .3, 0, 2, 2, 1.7, .5, 110); K.fly('tip', 'hat', .02, cy + .80, -.04, 6, 6, 2.1, 1.2, 40)
    for s, n in ((-1, 'R'), (1, 'L')): K.fly('tail' + n, 'head', s * .44, cy - .02, -.06, 7, 4, 2.3, 1.4, 48); K.fly('curl' + n, 'tail' + n, s * .57, cy - .30, -.05, 7, 6, 2.6, 1.6, 40)
    K.fly('capeB', 'chest', 0, K.yc + .16, -.1, 5, 2.5, 2.2, .8, 60); K.fly('bowL', 'chest', .08, K.yc + .12, .2, 4, 4, 2.7, 1, 60)
    F_ = K.fig(); add = F_.add
    skull = U(ball((0, cy, 0), (.485, .43, .45)), ball((.22, cy - .15, .17), .235), ball((-.22, cy - .15, .17), .235), k=.22); nose = ball((0, cy - .125, .435), (.026, .02, .024)); hd = U(skull, nose, k=.03)
    add(hd, paint(grad(SKD, SK, cy - .42, cy - .2), ('#ff8ea6', lambda P, N: .5 * np.exp(-((np.abs(P[:, 0]) - .28) / .08) ** 2 - ((P[:, 1] - cy + .18) / .05) ** 2) * (P[:, 2] > .1))), 'head', (-.6, cy - .5, -.55), (.6, cy + .5, .6), .16, gloss=.25, edge=.12)
    # —— 头发：后脑一团软毛 + 厚刘海 + 两条大卷
    back = cut(off(skull, .055), ball((0, cy - .22, .50), (.43, .43, .44)), k=.03); gro = lambda P: .010 * np.cos(np.arctan2(P[:, 0], P[:, 2] + .1) * 22 + P[:, 1] * 3); add(disp(back, gro), grad(HD, HP, cy - .4, cy + .1), 'head', (-.66, cy - .55, -.62), (.66, cy + .55, .5), .16, gloss=.45)
    fr = []
    for x, d, l in ((-.36, -.05, .30), (-.25, -.02, .235), (-.13, .015, .20), (-.01, .03, .185), (.11, .03, .20), (.24, .02, .235), (.36, .05, .30)): z = np.sqrt(max(.01, .235 - x * x * 1.02)); fr.append(tube([(x * .7, cy + .34, z * .80), (x * .98, cy + .24, z + .015), (x * 1.08 + d * .5, cy + .22 - l * .5, z + .055 - abs(x) * .05), (x * 1.06 + d, cy + .22 - l, z + .03 - abs(x) * .10)], [.07, .088, .062, .008], 14, ((x * 1.1, .1, 1), .6)))
    add(U(*fr, k=.018), grad(HP, HL, cy - .05, cy + .3), 'head', (-.6, cy - .16, .02), (.6, cy + .46, .66), .22, vox=.012, gloss=.5)
    for s, n in ((-1, 'R'), (1, 'L')): # 螺旋大卷
        N_ = 40; pts = []; R_ = []
        for i in range(N_ + 1): u = i / N_; a = u * 2 * np.pi * 2.35 * s + .6; q = .052 + .045 * np.sin(u * np.pi) ** .8 * (1 if u < .75 else 1 - (u - .75) * 2.2); pts.append((s * (.47 + .13 * np.sin(u * 1.9)) + np.cos(a) * q, cy + .06 - u * .56, -.05 + np.sin(a) * q)); R_.append(.045 + .064 * np.sin(min(1, .14 + u * .95) * np.pi) ** .7 * (1 - u * .25))
        T = tube(pts, R_, 40, None, False); core = tube([(s * .47, cy + .08, -.05), (s * .56, cy - .12, -.05), (s * .60, cy - .36, -.05)], [.05, .085, .04], 10); sw = joint('tail' + n, 'curl' + n, (s * .57, cy - .28, 0), (0, -1, 0), .12); w = lambda P, sw=sw, s=s: {'head': ss(cy + .03, cy + .12, P[:, 1]), **{k: v * (1 - ss(cy + .03, cy + .12, P[:, 1])) for k, v in sw(P).items()}}
        add(U(T, core, k=.012), grad(HL, HP, cy - .52, cy - .05), w, (min(s * .28, s * .84), cy - .66, -.28), (max(s * .28, s * .84), cy + .22, .18), .22, vox=.012, gloss=.5)
        add(X(cut(ball((s * .455, cy + .07, -.05), (.10, .072, .10)), k=0), k=0), flatc(GO), 'head', (s * .455 - .14, cy - .03, -.18), (s * .455 + .14, cy + .17, .08), .25, gloss=.8, metal=.8)
    # —— 蘑菇帽：帽檐软软往下翻，底下有菌褶
    wob = lambda P: 1 + .035 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 3 + .8) + .02 * np.sin(np.arctan2(P[:, 0], P[:, 2]) * 5)
    top = rev([(.0, .60), (.10, .59), (.19, .53), (.29, .43), (.43, .335), (.58, .235), (.69, .115), (.715, .02), (.68, -.035), (.60, -.03), (.44, .02), (.2, .06), (0, .07)], sm=52)
    HR = eul((-9, 0, 4)); H0 = V(0, hy, -.02); loc = lambda P: (P - H0) @ HR
    def hat(P): q = loc(P).copy(); a = np.arctan2(q[:, 0], q[:, 2]); k = wob(q); r_ = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2); q[:, 0] /= k; q[:, 2] /= k; q[:, 1] -= .045 * np.sin(a * 2 + 1.2) * ss(.3, .7, r_); return top(q) * .9
    under = lambda P: ss(-.1, -.5, (P @ np.zeros(3) + (P * 0).sum(1))) # 占位
    gill = lambda P: -.0
    add(hat, paint(grad(PD, P1, hy - .06, hy + .14), (P2, lambda P, N: .75 * ss(hy + .2, hy + .6, P[:, 1])), (CR, lambda P, N: ss(-.25, -.55, N[:, 1]) * ss(.67, .62, ln(loc(P)[:, [0, 2]])))), joint('head', 'hat', (0, hy + .02, 0), (0, 1, 0), .06), (-.86, hy - .24, -.86), (.86, hy + .72, .86), .15, vox=.017, gloss=.5, edge=.3)
    def gills(P): q = loc(P); a = np.arctan2(q[:, 0], q[:, 2]); r_ = np.sqrt(q[:, 0] ** 2 + q[:, 2] ** 2); y = -.045 + .04 * np.clip((.62 - r_) / .3, 0, 1) - .045 * np.sin(a * 2 + 1.2) * -1 * ss(.3, .7, r_); return np.maximum(np.maximum(np.abs(q[:, 1] - y) - .022, np.maximum(r_ - .625, .3 - r_)), (np.abs(((a / (2 * np.pi) * 44) % 1) - .5) / 44 * 2 * np.pi * r_) - .013) * .8
    add(gills, grad(CW, CR, hy - .1, hy + .02), 'head', (-.72, hy - .22, -.72), (.72, hy + .12, .72), .14, vox=.013, gloss=.2)
    tip = tube([(.0, hy + .55, -.03), (.02, hy + .70, -.05), (.10, hy + .80, -.06), (.21, hy + .79, -.05), (.27, hy + .72, -.04)], [.105, .078, .06, .042, .026], 16); add(tip, grad(P1, P2, hy + .5, hy + .8), joint('hat', 'tip', (0, hy + .64, 0), (.2, 1, 0), .07), (-.16, hy + .42, -.2), (.36, hy + .92, .12), .25, gloss=.5)
    add(xf(ext(star(.115, .056), .032, .02), (.30, hy + .655, -.03), (0, 12, -14)), grad('#ffb52e', '#ffe07a', hy + .55, hy + .75), 'tip', (.12, hy + .5, -.12), (.46, hy + .82, .06), .3, gloss=.7, em=.35)
    for x, z, y0, r_ in ((-.30, .40, .27, .095), (.17, .47, .235, .075), (.02, .27, .44, .06), (.47, .26, .22, .085), (-.56, .12, .17, .07), (-.27, .05, .45, .062), (.36, -.10, .33, .078), (.52, -.32, .16, .066), (-.10, -.36, .36, .09), (-.50, -.33, .16, .08), (.12, -.56, .17, .075)): # 帽子上鼓起来的白点
        c = H0 + V(x, y0, z) @ HR.T; pr = c.copy()[None]; 
        for _ in range(30): g = np.array([(hat(pr + e) - hat(pr - e))[0] for e in np.eye(3, dtype=F) * .004]); g /= np.linalg.norm(g) + 1e-9; pr = pr - (g * hat(pr)[0])[None].astype(F)
        c = tuple(float(q) for q in pr[0]); add(X(off(hat, .012), ball(c, (r_, r_, r_)), k=.02), flatc('#fff6e6'), 'hat', tuple(V(*c) - r_ - .04), tuple(V(*c) + r_ + .04), .28, vox=.012, gloss=.4, em=.12)
    band_ = lambda P: np.sqrt((ln(loc(P)[:, [0, 2]]) - .275) ** 2 + (loc(P)[:, 1] - .462) ** 2) - .024; add(band_, flatc(GO), 'hat', (-.4, hy + .30, -.4), (.4, hy + .60, .4), .22, gloss=.8, metal=.85)
    # —— 身体：小斗篷 + 泡泡裙
    dr = rev([(.12, K.yc + .20), (.17, K.yc + .10), (.185, K.yb + .06), (.22, K.yb - .02), (.285, K.yb - .10), (.33, K.yb - .165), (.30, K.yb - .19), (0, K.yb - .15)], sm=28); ple = lambda P: .014 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 13) * ss(K.yb + .05, K.yb - .15, P[:, 1]); wd = lambda P: {'body': 1 - ss(K.yb + .05, K.yc + .05, P[:, 1]), 'chest': ss(K.yb + .05, K.yc + .05, P[:, 1])}; add(disp(dr, ple), grad(NV, NL, K.yb - .2, K.yb + .12), wd, (-.42, K.yb - .26, -.42), (.42, K.yc + .26, .42), .16, vox=.013, gloss=.35)
    add(X(off(disp(dr, ple), .012), lambda P: P[:, 1] - (K.yb - .125), lambda P: (K.yb - .152) - P[:, 1], k=.005), flatc(GO), 'body', (-.42, K.yb - .24, -.42), (.42, K.yb - .06, .42), .2, vox=.012, gloss=.7, metal=.7); add(rev([(.29, K.yb - .15), (.345, K.yb - .20), (.32, K.yb - .225), (.2, K.yb - .19)], sm=16), flatc(CR), 'body', (-.4, K.yb - .27, -.4), (.4, K.yb - .1, .4), .2, gloss=.2)
    for i in range(7): # 裙子上的小星星
        a = i / 7 * 2 * np.pi + .22; p = (np.sin(a) * .262, K.yb - .072, np.cos(a) * .262); add(xf(ext(star(.034, .016), .012, .004), p, (-38, 0, 0)) if False else (lambda P, a=a, p=p: ext(star(.036, .017), .02, .004)(((P - V(*p)) @ eul((0, np.degrees(a), 0))) @ eul((-42, 0, 0)))), flatc('#ffe07a'), 'body', tuple(V(*p) - .06), tuple(V(*p) + .06), .5, vox=.008, gloss=.6, em=.3)
    cp = rev([(.12, K.yc + .235), (.20, K.yc + .19), (.275, K.yc + .09), (.325, K.yc - .02), (.30, K.yc - .035), (.2, K.yc + .06), (.1, K.yc + .16)], sm=26); vc = lambda P: .055 * np.abs(P[:, 0]) - 0; cape = disp(cp, lambda P: .010 * np.cos(np.arctan2(P[:, 0], P[:, 2]) * 9)); slit = lambda P: -(np.abs(P[:, 0]) - .016 - .25 * np.maximum(0, K.yc + .13 - P[:, 1])) * (P[:, 2] > 0) - 9 * (P[:, 2] <= 0); wc = lambda P: {'chest': 1 - .7 * ss(K.yc + .15, K.yc - .02, P[:, 1]) * (P[:, 2] < .05), 'capeB': .7 * ss(K.yc + .15, K.yc - .02, P[:, 1]) * (P[:, 2] < .05)}
    add(X(cape, slit, k=.02), grad(P1, P2, K.yc - .04, K.yc + .22), wc, (-.42, K.yc - .1, -.42), (.42, K.yc + .28, .42), .2, vox=.013, gloss=.35); add(X(off(cape, .010), slit, lambda P: P[:, 1] - (K.yc + .012), k=.006), flatc(CR), wc, (-.42, K.yc - .1, -.42), (.42, K.yc + .06, .42), .22, vox=.012, gloss=.2)
    # 领口大蝴蝶结
    by = K.yc + .145; 
    for s in (-1, 1): add(cut(tube([(s * .02, by, .235), (s * .10, by + .045, .27), (s * .17, by + .01, .235)], [.03, .066, .058], 10, ((0, 0, 1), .55)), ball((s * .16, by + .005, .275), (.05, .035, .04)), k=.02), grad(HD, HP, by - .06, by + .06), 'chest', (min(0, s * .26), by - .1, .12), (max(0, s * .26), by + .13, .36), .24, gloss=.5); add(X(tube([(s * .015, by - .01, .25), (s * .06, by - .11, .275), (s * .085, by - .20, .27)], [.024, .04, .045], 8, ((0, .1, 1), .4)), k=0), grad(HD, HP, by - .22, by), 'bowL', (min(-.02, s * .16), by - .26, .18), (max(.02, s * .16), by + .03, .34), .25, gloss=.5)
    add(xf(ext(star(.062, .031), .02, .014), (0, by, .30)), grad('#ffb52e', '#ffe07a', by - .06, by + .06), 'chest', (-.09, by - .09, .24), (.09, by + .09, .36), .35, vox=.009, gloss=.75, em=.3)
    for s in (-1, 1):
        c = 'R' if s < 0 else 'L'; w = K.wArm(s); L_ = np.minimum(K.AP(s, -.02), K.AP(s, .3)); H_ = np.maximum(K.AP(s, -.02), K.AP(s, .3)); D = V(*K.AD(s))
        sl = X(cone(K.AP(s, .0), K.AP(s, .26), .075, .125), lambda P, s=s: (P - V(*K.AP(s, .245))) @ D, k=.02); sl = cut(sl, ball(K.AP(s, .275), (.09, .09, .09)), k=.015); add(sl, grad(NV, NL, K.ys - .25, K.ys), w, tuple(L_ - .15), tuple(H_ + .15), .2, gloss=.35); add(edge(cone(K.AP(s, .0), K.AP(s, .26), .075, .125), lambda P, s=s: (P - V(*K.AP(s, .235))) @ D, .02), flatc(CR), 'el' + c, tuple(L_ - .15), tuple(H_ + .15), .22, gloss=.2)
        h0 = K.AP(s, K.o['ua'] + K.o['hand']); add(K.hand(s, .078), grad(SKD, SK, h0[1] - .09, h0[1] + .02), 'el' + c, tuple(V(*h0) - .14), tuple(V(*h0) + .14), .22, vox=.011, gloss=.25, edge=.2)
        x = s * K.o['lw']; add(cone((x, .32, 0), (x, .14, 0), .082, .078), paint(CR, ('#d8b8ff', lambda P, N: (np.sin(P[:, 1] * 95) > 0) * 1.)), K.wLeg(s), (x - .13, .06, -.13), (x + .13, .42, .13), .3, vox=.011, gloss=.2)
        bt = X(U(cone((x, .15, -.005), (x, .085, 0), .092, .1), ball((x, .072, .065), (.104, .078, .15)), k=.05), plane((0, -1, 0), 0), k=.02); add(bt, paint(grad(PD, P1, .0, .2), (P2, lambda P, N: .6 * ss(.1, .2, P[:, 2]))), 'kn' + c, (x - .17, -.03, -.17), (x + .17, .28, .27), .2, gloss=.65); add(tor((x, .175, -.005), .088, .032, (4, 0, 0)), flatc(CR), 'kn' + c, (x - .15, .12, -.15), (x + .15, .24, .15), .24, gloss=.15); add(ball((x, .15, .1), .03), flatc(GO), 'kn' + c, (x - .05, .1, .05), (x + .05, .2, .15), .4, gloss=.8, metal=.8)
    F_.build(); F_.facepatch(hd, (0, cy, 0), .92, .62, -.30); return K, K.meta()
if __name__ == '__main__': K, m = make(); K.F.save('../js/fig/morel.js', m)
