# "It's a Good Score in Golf" full-art banner: golfer at the finish on the left, the bowling ball he just hit on the right,
# the shot's wind trail runs under the title as its underline. Bold ink on a fairway. 720x132 (drawn at 4x).
import cairocffi as cairo, math, numpy as np, cv2, sys
S = 4; W, H = 720, 132
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W*S, H*S); c = cairo.Context(surf); c.scale(S, S)
# fairway: deep green with mowing stripes
g = cairo.LinearGradient(0, 0, 0, H); g.add_color_stop_rgb(0, .07, .30, .16); g.add_color_stop_rgb(1, .03, .19, .10)
c.set_source(g); c.paint()
for i in range(-4, 30):
    if i % 2: continue
    x = i*36; c.move_to(x, 0); c.line_to(x+36, 0); c.line_to(x+6, H); c.line_to(x-30, H); c.close_path()
    c.set_source_rgba(1, 1, 1, .035); c.fill()
CREAM = (.96, .92, .80); SHAD = (0, .08, .03, .55)
def P(*pts):  # smooth path through points
    c.move_to(*pts[0])
    for a, b in zip(pts[1:-1], pts[2:]):
        mx, my = (a[0]+b[0])/2, (a[1]+b[1])/2; c.curve_to(a[0], a[1], a[0], a[1], mx, my)
    c.line_to(*pts[-1])
def limb(pts, w):
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_width(w); P(*pts); c.stroke()
def golfer(dx=0, dy=0, col=CREAM):
    c.save(); c.translate(dx, dy); c.set_source_rgba(*col)
    # club shaft behind the back, clubhead low on the left
    c.set_line_width(2.2); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(46, 21); c.line_to(18, 52); c.stroke()
    c.move_to(14, 50); c.curve_to(13, 55, 19, 58, 23, 55); c.line_to(20, 50); c.close_path(); c.fill()
    # trail leg: knee kicked in toward the target, up on the toe
    # lead leg: posted up, straight
    limb([(59, 66), (64, 94), (63, 120)], 10)
    tl = [(52, 66), (67, 91), (50, 114)]
    if col == CREAM: c.set_source_rgba(.03, .2, .1, 1); limb(tl[1:], 12); c.set_source_rgba(*col)
    limb(tl, 9.5); limb([(50, 114), (46, 121)], 6)
    c.move_to(41, 118); c.line_to(48, 116); c.line_to(54, 126); c.line_to(45, 126); c.close_path(); c.fill()
    c.move_to(58, 119); c.curve_to(58, 128, 60, 127, 76, 127); c.curve_to(77, 122, 72, 119, 66, 118); c.close_path(); c.fill()
    # torso, chest open to the target, slight reverse C
    c.move_to(49, 32); c.curve_to(56, 28, 64, 29, 68, 33); c.curve_to(68, 46, 65, 57, 62, 68); c.line_to(48, 68); c.curve_to(47, 56, 47, 44, 49, 32); c.close_path(); c.fill()
    # arms wrapped up high, hands by the left ear
    limb([(64, 34), (56, 25), (45, 20)], 6.5); limb([(52, 34), (43, 31), (44, 21)], 6.5)
    c.arc(45, 20, 4, 0, 2*math.pi); c.fill()
    # head turned to watch it go, flat cap with brim forward
    c.arc(61, 18, 7.2, 0, 2*math.pi); c.fill(); limb([(58, 25), (60, 30)], 5)
    c.move_to(53, 15); c.curve_to(55, 7, 67, 7, 69, 14); c.line_to(75, 15); c.curve_to(74, 17, 70, 17, 68, 16); c.line_to(54, 16); c.close_path(); c.fill()
    c.restore()
golfer(2.5, 2, SHAD); golfer()
# the shot: tapered wind streak from the impact spot under the title, rising into the ball
BX, BY, BR = 662, 60, 33
def bez(p, t):
    u = 1-t; return tuple(u**3*p[0][i] + 3*u*u*t*p[1][i] + 3*u*t*t*p[2][i] + t**3*p[3][i] for i in (0, 1))
def streak(p, w, a):
    n = 120; pts = [bez(p, k/n) for k in range(n+1)]; up, dn = [], []
    for k, (x, y) in enumerate(pts):
        x2, y2 = pts[min(k+1, n)] if k < n else pts[k]; x1, y1 = pts[max(k-1, 0)]
        dx, dy = x2-x1, y2-y1; L = math.hypot(dx, dy) or 1; nx, ny = -dy/L, dx/L; t = k/n; hw = .3 + w*t**1.5/2
        up.append((x+nx*hw, y+ny*hw)); dn.append((x-nx*hw, y-ny*hw))
    c.move_to(*up[0]); [c.line_to(*q) for q in up[1:]]; [c.line_to(*q) for q in dn[::-1]]; c.close_path()
    lg = cairo.LinearGradient(p[0][0], 0, p[3][0], 0); lg.add_color_stop_rgba(0, *CREAM, 0); lg.add_color_stop_rgba(.35, *CREAM, a*.55); lg.add_color_stop_rgba(1, *CREAM, a)
    c.set_source(lg); c.fill()
c.set_line_cap(cairo.LINE_CAP_ROUND)
streak([(84, 122), (380, 123), (560, 119), (BX-27, BY+21)], 8, 1)
streak([(160, 118), (420, 118), (560, 112), (BX-31, BY+10)], 2.2, .5)
streak([(240, 127), (460, 127), (590, 124), (BX-22, BY+29)], 1.8, .4)
# bowling ball: deep red resin, hard highlight, three holes, ink outline
c.set_source_rgba(0, .06, .02, .5); c.arc(BX+3, BY+3, BR, 0, 2*math.pi); c.fill()
rg = cairo.RadialGradient(BX-12, BY-14, 2, BX, BY, BR); rg.add_color_stop_rgb(0, .95, .35, .30); rg.add_color_stop_rgb(.35, .70, .06, .10); rg.add_color_stop_rgb(1, .22, .01, .04)
c.set_source(rg); c.arc(BX, BY, BR, 0, 2*math.pi); c.fill()
c.set_source_rgba(*CREAM); c.set_line_width(2.4); c.arc(BX, BY, BR, 0, 2*math.pi); c.stroke()
for hx, hy, hr in [(BX+6, BY-14, 3.6), (BX+15, BY-6, 3.6), (BX+2, BY+3, 4.6)]:
    c.set_source_rgb(.08, .01, .02); c.arc(hx, hy, hr, 0, 2*math.pi); c.fill()
c.set_source_rgba(1, 1, 1, .55); c.save(); c.translate(BX-13, BY-15); c.rotate(-.6); c.scale(9, 4.5); c.arc(0, 0, 1, 0, 2*math.pi); c.restore(); c.fill()
# speed lines off the back of the ball
for oy, ln in [(-18, 34), (-6, 48), (6, 40), (18, 26)]:
    c.set_source_rgba(*CREAM, .7); c.set_line_width(1.6); c.move_to(BX-BR-6, BY+oy); c.line_to(BX-BR-6-ln, BY+oy+2); c.stroke()
surf.write_to_png('/tmp/gs_raw.png')
im = cv2.imread('/tmp/gs_raw.png', cv2.IMREAD_UNCHANGED)[:, :, :3]
im = cv2.resize(im, (W*2, H*2), interpolation=cv2.INTER_AREA)
rng = np.random.default_rng(7); noise = rng.normal(0, 7, im.shape[:2]).astype(np.int16)
im = np.clip(im.astype(np.int16) + noise[..., None], 0, 255).astype(np.uint8)
yy, xx = np.mgrid[0:H*2, 0:W*2]; v = 1 - .28*(((xx/(W*2)-.5)*1.6)**2 + ((yy/(H*2)-.5)*1.2)**2)
im = (im * v[..., None]).clip(0, 255).astype(np.uint8)
cv2.imwrite(sys.argv[1] if len(sys.argv) > 1 else '/tmp/golfscore.jpg', im, [cv2.IMWRITE_JPEG_QUALITY, 90])
