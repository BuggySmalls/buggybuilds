# Layered version for the site (Dec 21 2026): the banner's height changes a lot (one line in standings, two in cards),
# so the art is three layers: field.jpg stretches, golfer.png pins left, ball.png pins right. The underline runs along
# the bottom of the field to the right edge, and the ball layer picks it up and rises into the ball.
import cairocffi as cairo, math, numpy as np, cv2, sys, os
OUT = sys.argv[1]; S = 4; W, H = 720, 132
CREAM = (.96, .92, .80); SHAD = (0, .08, .03, .55); LINE_Y = 109
def ctx(w):
    sf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w*S, H*S); c = cairo.Context(sf); c.scale(S, S); return sf, c
def grain(im, a=7):
    n = np.random.default_rng(7).normal(0, a, im.shape[:2]).astype(np.int16)
    out = im.copy(); out[..., :3] = np.clip(im[..., :3].astype(np.int16) + n[..., None], 0, 255); return out
def save(sf, path, w, jpg=False):
    sf.write_to_png('/tmp/_l.png'); im = cv2.imread('/tmp/_l.png', cv2.IMREAD_UNCHANGED)
    im = cv2.resize(im, (w*2, H*2), interpolation=cv2.INTER_AREA); im = grain(im)
    if jpg: cv2.imwrite(path, im[..., :3], [cv2.IMWRITE_JPEG_QUALITY, 88])
    else: cv2.imwrite(path, im)
def taper(c, pts, w0, w1, a0, a1, x0, x1):
    n = len(pts)-1; up, dn = [], []
    for k, (x, y) in enumerate(pts):
        xa, ya = pts[max(k-1, 0)]; xb, yb = pts[min(k+1, n)]; L = math.hypot(xb-xa, yb-ya) or 1; nx, ny = -(yb-ya)/L, (xb-xa)/L
        hw = (w0 + (w1-w0)*(k/n)**1.5)/2; up.append((x+nx*hw, y+ny*hw)); dn.append((x-nx*hw, y-ny*hw))
    c.move_to(*up[0]); [c.line_to(*q) for q in up[1:]]; [c.line_to(*q) for q in dn[::-1]]; c.close_path()
    g = cairo.LinearGradient(x0, 0, x1, 0)
    for k in range(21):
        t = k/20; al = a0(t) if callable(a0) else a0 + (a1-a0)*t; g.add_color_stop_rgba(t, *CREAM, al)
    c.set_source(g); c.fill()
# 1) field: green, mowing stripes, the underline along the bottom (it stretches sideways with the banner)
sf, c = ctx(W)
g = cairo.LinearGradient(0, 0, 0, H); g.add_color_stop_rgb(0, .07, .30, .16); g.add_color_stop_rgb(1, .03, .19, .10); c.set_source(g); c.paint()
for i in range(-4, 30, 2):
    x = i*36; c.move_to(x, 0); c.line_to(x+36, 0); c.line_to(x+6, H); c.line_to(x-30, H); c.close_path(); c.set_source_rgba(1, 1, 1, .035); c.fill()
# the underline: one brush stroke that gets fatter and brighter toward the ball, plus broken speed streaks
def ramp(t, a=.06, b=.2, c2=.8, d=.9): return 0 if t < a or t > d else min(1, (t-a)/(b-a), (d-t)/(d-c2))
taper(c, [(W*t/100, LINE_Y) for t in range(101)], 15, 20, lambda t: ramp(t), None, 0, W)
import random; rnd = random.Random(4)
for dy, h, al in [(-16, 4.5, .8), (14, 3.5, .6)]:
    x = rnd.uniform(40, 90)
    while x < W:
        t = x / W; ln = 14 + 70*t*rnd.uniform(.6, 1.2); gap = 10 + 30*(1-t)*rnd.uniform(.5, 1.3)
        taper(c, [(x + ln*k/20, LINE_Y + dy) for k in range(21)], .3, h*(.5+t), al*(.3+.7*t)*.4, al*(.3+.7*t), x, x+ln); x += ln + gap
save(sf, f'{OUT}/golfscore-bg.jpg', W, True)
# 2) golfer at the finish, pinned left
exec(open(os.path.join(os.path.dirname(__file__) or '.', 'golfer.py')).read())
GW = 124; sf, c = ctx(GW)
def bz(p, t):
    u = 1-t; return tuple(u**3*p[0][i] + 3*u*u*t*p[1][i] + 3*u*t*t*p[2][i] + t**3*p[3][i] for i in (0, 1))
for dy, w0, w, a0, al in [(0, 3, 19, .5, .95), (-14, 1, 4, .3, .7)]:
    p = [(16, 46), (-12, 108 + dy*.3), (30, LINE_Y + dy + 2), (GW + 2, LINE_Y + (dy and -16))]
    pts = [bz(p, k/90) for k in range(91)]; taper(c, pts, w0, w, (lambda t, a0=a0, al=al: (a0 + (al-a0)*min(1, t/.4)) * (1 if t < .55 else max(0, (1-t)/.45))), None, 0, GW)
golfer(c, 2.5, 2, SHAD); golfer(c, 0, 0, CREAM); save(sf, f'{OUT}/golfscore-l.png', GW)
# 3) ball + the trail rising into it, pinned right; the trail starts exactly where the field's lines end (right edge)
BW = 150; sf, c = ctx(BW); BX, BY, BR = BW - 44, 58, 33
def bez(p, t):
    u = 1-t; return tuple(u**3*p[0][i] + 3*u*u*t*p[1][i] + 3*u*t*t*p[2][i] + t**3*p[3][i] for i in (0, 1))
for (y0, w0, w1, a, ex, ey) in [(LINE_Y, 20, 18, 1, -24, 22), (LINE_Y - 16, 4.5, 3.5, .8, -31, 6), (LINE_Y + 14, 3.5, 3, .6, -18, 30)]:
    p = [(-2, y0), (40, y0), (BX-50, y0 - 4), (BX+ex, BY+ey)]
    taper(c, [bez(p, k/80) for k in range(81)], w0, w1, (lambda t, a=a: a*min(1, t/.35)), None, 0, BW)
c.set_source_rgba(0, .06, .02, .5); c.arc(BX+3, BY+3, BR, 0, 2*math.pi); c.fill()
rg = cairo.RadialGradient(BX-12, BY-14, 2, BX, BY, BR); rg.add_color_stop_rgb(0, .95, .35, .30); rg.add_color_stop_rgb(.35, .70, .06, .10); rg.add_color_stop_rgb(1, .22, .01, .04)
c.set_source(rg); c.arc(BX, BY, BR, 0, 2*math.pi); c.fill()
c.set_source_rgba(*CREAM); c.set_line_width(2.4); c.arc(BX, BY, BR, 0, 2*math.pi); c.stroke()
for hx, hy, hr in [(BX+6, BY-14, 3.6), (BX+15, BY-6, 3.6), (BX+2, BY+3, 4.6)]:
    c.set_source_rgb(.08, .01, .02); c.arc(hx, hy, hr, 0, 2*math.pi); c.fill()
c.set_source_rgba(1, 1, 1, .55); c.save(); c.translate(BX-13, BY-15); c.rotate(-.6); c.scale(9, 4.5); c.arc(0, 0, 1, 0, 2*math.pi); c.restore(); c.fill()
c.set_line_cap(cairo.LINE_CAP_ROUND)
for oy, ln in [(-18, 30), (-6, 40), (6, 34)]:
    c.set_source_rgba(*CREAM, .7); c.set_line_width(1.6); c.move_to(BX-BR-6, BY+oy); c.line_to(BX-BR-6-ln, BY+oy+2); c.stroke()
save(sf, f'{OUT}/golfscore-r.png', BW)
