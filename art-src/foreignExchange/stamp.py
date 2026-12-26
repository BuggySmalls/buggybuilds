# Foreign Exchange Student (#49): a passport entry stamp in rubber-stamp ink.
# The look is a real impression, not a vector badge: the stamp is drawn as a mask, then inked with uneven pressure
# (heavier on one side), paper-tooth dropout, a slight bleed into the fibers and a darker rim where ink pools at the edges.
# Paper = a passport visa page: pale mint security print (guilloche rosettes + fine wave lines), page number, microprint.
# Usage: python stamp.py emblem OUT.png          (transparent, then emblem_out.py)
#        python stamp.py banner BG.jpg RIGHT.png FULL.png
import sys, math, cairocffi as cairo, numpy as np, cv2
INKR = (0.50, 0.09, 0.24)   # violet-red entry ink
INKB = (0.13, 0.22, 0.52)   # older blue exit stamp
PAPER = (0.90, 0.94, 0.89); GUIL = (0.55, 0.74, 0.68); GUIL2 = (0.86, 0.66, 0.58)

def surf(w, h): s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); return s, cairo.Context(s)
def alpha(s, w, h): return np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4)[..., 3].astype('f4') / 255

def guilloche(c, w, h, seed=3, scale=1.0):
    """security print: wave bands across the page and two rosettes"""
    c.set_source_rgb(*PAPER); c.paint()
    r = np.random.default_rng(seed)
    c.set_line_width(0.9 * scale)
    for k in range(0, int(h / (7 * scale)) + 2):
        y0 = k * 7 * scale; ph = k * 0.35
        c.set_source_rgba(*GUIL, .55); c.new_path()
        for x in range(0, w + 6, 4):
            y = y0 + 3.2 * scale * math.sin(x / (23 * scale) + ph) + 1.6 * scale * math.sin(x / (9 * scale) - ph)
            (c.line_to if x else c.move_to)(x, y)
        c.stroke()
    for cx, cy, R, col, k, al in ((w * .32, h * .58, min(w, h) * .62, GUIL2, 11, .30), (w * .86, h * .24, min(w, h) * .45, GUIL, 9, .35)):
        c.set_source_rgba(*col, al); c.set_line_width(0.6 * scale)
        for j in range(26):   # hypotrochoid bands: each line a slightly phased copy
            c.new_path(); ph = j * 2 * math.pi / 26 / k; rr0 = R * (.55 + .012 * j)
            for t in range(0, 721):
                th = math.radians(t * .5)
                rr = rr0 + R * .16 * math.cos(k * th + ph * k)
                x, y = cx + rr * math.cos(th), cy + rr * math.sin(th)
                (c.line_to if t else c.move_to)(x, y)
            c.close_path(); c.stroke()

def pin(c, x, y, s):
    """bowling pin silhouette, feet at (x,y), s = height"""
    c.save(); c.translate(x, y); c.scale(s / 38, s / 38); c.translate(-12, -39)
    c.new_path(); c.move_to(12, 2); c.curve_to(15, 2, 16.5, 4, 16.5, 7); c.curve_to(16.5, 9.5, 15.2, 10.7, 15.2, 12.3)
    c.curve_to(15.2, 14.6, 18.5, 17.6, 18.5, 23.3); c.curve_to(18.5, 29.3, 15.8, 34.3, 15.2, 39); c.line_to(8.8, 39)
    c.curve_to(8.2, 34.3, 5.5, 29.3, 5.5, 23.3); c.curve_to(5.5, 17.6, 8.8, 14.6, 8.8, 12.3); c.curve_to(8.8, 10.7, 7.5, 9.5, 7.5, 7)
    c.curve_to(7.5, 4, 9, 2, 12, 2); c.close_path(); c.restore()

def text(c, s, x, y, size, font='Anton', spacing=0, center=True, maxw=None):
    c.select_font_face(font, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(size)
    if maxw:
        tw = sum(c.text_extents(ch)[4] for ch in s) + spacing * (len(s) - 1)
        if tw > maxw: k = maxw / tw; size *= k; spacing *= k; c.set_font_size(size)
    widths = [c.text_extents(ch)[4] for ch in s]; tw = sum(widths) + spacing * (len(s) - 1)
    xx = x - tw / 2 if center else x
    for ch, wd in zip(s, widths): c.move_to(xx, y); c.show_text(ch); xx += wd + spacing

def entry_stamp(c, W, H):
    """the fresh entry stamp, centered in a W x H box: double rounded frame, ADMITTED, the pin, CLT ✈ R.I., the date"""
    def rr(x, y, w, h, r):
        c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
        c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 3 * math.pi / 2); c.close_path()
    u = W / 100
    c.set_line_width(3.2 * u); rr(2 * u, 2 * u, W - 4 * u, H - 4 * u, 7 * u); c.stroke()
    c.set_line_width(1.1 * u); rr(5.5 * u, 5.5 * u, W - 11 * u, H - 11 * u, 4.5 * u); c.stroke()
    text(c, 'ADMITTED', W / 2, H * .30, 30 * u, 'Anton', 1.4 * u, maxw=W * .76)
    c.set_line_width(1.2 * u); c.new_path(); c.move_to(11 * u, H * .375); c.line_to(W - 11 * u, H * .375); c.stroke()
    # middle: pin | R.I. over KINGSTOWN BOWL
    pin(c, W * .215, H * .89, H * .50); c.fill()
    text(c, 'R.I.', W * .60, H * .68, 40 * u, 'Archivo Black', .5 * u, maxw=W * .48)
    text(c, 'KINGSTOWN BOWL', W * .60, H * .80, 10 * u, 'Anton', .9 * u, maxw=W * .50)
    text(c, 'DEC 30 2026', W * .60, H * .895, 10 * u, 'Anton', 1.2 * u, maxw=W * .34)

def exit_stamp(c, R):
    """older round exit stamp, centered at 0,0"""
    c.set_line_width(R * .07); c.new_path(); c.arc(0, 0, R * .95, 0, 2 * math.pi); c.stroke()
    c.set_line_width(R * .025); c.new_path(); c.arc(0, 0, R * .66, 0, 2 * math.pi); c.stroke()
    c.select_font_face('Anton', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(R * .2)
    rad = R * .73; gap = R * .02
    def arc_text(word, center, top):
        widths = [c.text_extents(ch)[4] for ch in word]; total = (sum(widths) + gap * (len(word) - 1)) / rad
        a = center - total / 2 if top else center + total / 2
        for ch, wd in zip(word, widths):
            d = (wd / 2) / rad; mid = a + d if top else a - d
            c.save(); c.translate(rad * math.cos(mid), rad * math.sin(mid)); c.rotate(mid + math.pi / 2 if top else mid - math.pi / 2)
            c.move_to(-wd / 2, R * .07 if top else R * .07); c.show_text(ch); c.restore()
            a = a + (wd + gap) / rad if top else a - (wd + gap) / rad
    arc_text('DEPARTED', -math.pi / 2, True); arc_text('CHARLOTTE N.C.', math.pi / 2, False)
    c.set_font_size(R * .34); e = c.text_extents('CLT'); c.move_to(-e[4] / 2, R * .12); c.show_text('CLT')
    c.set_font_size(R * .13); e = c.text_extents('DEC 29 2026'); c.move_to(-e[4] / 2, R * .36); c.show_text('DEC 29 2026')

def ink(mask, seed, press=(1.0, .55), angle=.4, grain=1.0):
    """turn a hard mask into a rubber-stamp impression → coverage 0..1. Mostly solid like a real inked stamp:
    pressure falls off to one side, a few ink-starved patches on the light side, a little paper tooth, edges bleed and pool."""
    h, w = mask.shape; r = np.random.default_rng(seed); px = max(w, h) / 1000
    yy, xx = np.mgrid[0:h, 0:w].astype('f4'); t = (xx / w * math.cos(angle) + yy / h * math.sin(angle)); t = (t - t.min()) / (t.max() - t.min() + 1e-6)
    p = press[0] * (1 - t) + press[1] * t
    blot = cv2.resize(r.normal(0, 1, (7, 9)).astype('f4'), (w, h), interpolation=cv2.INTER_CUBIC)
    starve = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype('f4'), (0, 0), sigmaX=9 * px, sigmaY=2.2 * px); starve /= starve.std() + 1e-6   # streaks along the rock
    voids = np.clip((starve + 1.4 * (1 - p) - 2.35) * 1.0, 0, .6) * grain      # thin, partial, only where pressure was light
    tooth = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype('f4'), (0, 0), .8 * px); tooth /= tooth.std() + 1e-6
    dens = np.clip(.72 + .28 * p + .06 * blot + .07 * tooth * grain, 0, 1) * (1 - .85 * voids)
    m = cv2.GaussianBlur(mask, (0, 0), .6 * px)
    rim = np.clip(m - cv2.GaussianBlur(cv2.erode(mask, np.ones((3, 3), np.uint8), iterations=max(1, int(2.5 * px))), (0, 0), 1.0 * px), 0, 1)
    # rough the outer edge a touch (rubber + paper fibers)
    edge = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype('f4'), (0, 0), 1.2 * px); m = np.clip(m * (1 + .35 * edge * (1 - m) * 4), 0, 1)
    return np.clip(m * dens + .18 * rim, 0, 1)

def apply(img, cov, col, op=.92):
    c = np.array(col[::-1], 'f4') * 255       # BGR
    a = (cov * op)[..., None]
    # ink multiplies onto the paper (keeps the security print showing through)
    mult = img.astype('f4') * (1 - a) + (img.astype('f4') * (c / 255) * .9) * a
    return np.clip(mult, 0, 255)

def page(w, h, seed=3, scale=1.0):
    s, c = surf(w, h); guilloche(c, w, h, seed, scale)
    img = np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4)[..., :3].astype('f4')
    r = np.random.default_rng(seed + 9); n = cv2.GaussianBlur(r.normal(0, 1, (h, w)).astype('f4'), (0, 0), 1.0) * 5
    return np.clip(img + n[..., None], 0, 255)

def stamp_mask(w, h, draw, rot=0):
    s, c = surf(w, h); c.translate(w / 2, h / 2); c.rotate(rot); c.set_source_rgb(0, 0, 0); draw(c); return alpha(s, w, h)

if sys.argv[1] == 'emblem':
    S = 1100
    # a loose passport page, slightly turned, a soft shadow under it
    pw, ph = 860, 980
    pg = page(pw, ph, seed=5, scale=1.4)
    # page furniture: page number, microprint rule
    s, c = surf(pw, ph); c.set_source_rgb(0, 0, 0)
    c.select_font_face('Archivo Black', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(46); c.move_to(pw - 98, ph - 40); c.show_text('17')
    c.set_font_size(30); c.move_to(48, 70); c.show_text('VISAS')
    fur = alpha(s, pw, ph); pg = pg * (1 - fur[..., None] * .45) + np.array([120, 120, 70], 'f4') * fur[..., None] * .45
    # older blue exit stamp, upper left, mostly under the new one
    ex = stamp_mask(pw, ph, lambda c: (c.translate(150, -265), c.rotate(-.35), exit_stamp(c, 175)))
    pg = apply(pg, ink(ex, 11, (.75, .35), 2.2, 1.2), INKB, .7)
    # the fresh entry stamp, big, rocked heavy on the left
    en = stamp_mask(pw, ph, lambda c: (c.translate(0, 110), c.rotate(-.10), c.translate(-350, -235), entry_stamp(c, 700, 470)))
    pg = apply(pg, ink(en, 7, (1.05, .62), .3), INKR, .95)
    # place the page on a transparent canvas, rotated
    out = np.zeros((S, S, 4), 'f4'); M = cv2.getRotationMatrix2D((pw / 2, ph / 2), 4, 1.0); M[:, 2] += [(S - pw) / 2, (S - ph) / 2]
    col = cv2.warpAffine(pg, M, (S, S), flags=cv2.INTER_CUBIC); al = cv2.warpAffine(np.ones((ph, pw), 'f4'), M, (S, S), flags=cv2.INTER_LINEAR)
    # slight page curl shading on the right edge
    sh = cv2.GaussianBlur(cv2.warpAffine(np.ones((ph, pw), 'f4'), M, (S, S)), (0, 0), 14)
    shd = np.roll(np.roll(sh, 14, 0), 10, 1) * .45
    A = al + shd * (1 - al); C = (col * al[..., None]) / np.maximum(A[..., None], 1e-4)
    cv2.imwrite(sys.argv[2], np.dstack([np.clip(C, 0, 255), np.clip(A * 255, 0, 255)]).astype(np.uint8))
else:
    W, H = 1440, 264
    bg = page(W, H, seed=8, scale=1.0)
    # the binding on the far left: gutter shadow + stitches
    x = np.arange(W, dtype='f4'); g = np.clip(1 - x / 60, 0, 1) ** 2 * .35; bg *= (1 - g)[None, :, None]
    s, c = surf(W, H); c.set_source_rgb(0, 0, 0); c.set_line_width(2)
    for y in range(8, H, 22): c.new_path(); c.move_to(10, y); c.line_to(10, y + 12); c.stroke()
    st = alpha(s, W, H); bg = bg * (1 - st[..., None] * .5) + np.array([60, 60, 90], 'f4') * st[..., None] * .5
    # machine-readable line along the bottom, faint, like the data page
    s, c = surf(W, H); c.set_source_rgb(0, 0, 0); c.select_font_face('DejaVu Sans Mono', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(15)
    c.move_to(36, H - 12); c.show_text('V<USACEREAL<<BOWLER<<FOREIGN<EXCHANGE<STUDENT<<<<<<<<<<<<<<<<<<CLT<<KINGSTOWN<RI<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<')
    mz = alpha(s, W, H); bg = bg * (1 - mz[..., None] * .28) + np.array([70, 70, 50], 'f4') * mz[..., None] * .28
    # page number + VISAS, top right
    s, c = surf(W, H); c.set_source_rgb(0, 0, 0); c.select_font_face('Archivo Black', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    c.set_font_size(20); c.move_to(W - 52, 32); c.show_text('17')
    fur = alpha(s, W, H); bg = bg * (1 - fur[..., None] * .4) + np.array([120, 120, 70], 'f4') * fur[..., None] * .4
    # a few old faded stamps under where the title sits (low contrast so the title reads)
    for (cx, cy, R, rot, sd) in ((360, 118, 84, -.5, 21), (700, 160, 70, .4, 22)):
        m = stamp_mask(W, H, lambda c, cx=cx, cy=cy, R=R, rot=rot: (c.translate(cx - W / 2, cy - H / 2), c.rotate(rot), exit_stamp(c, R)))
        bg = apply(bg, ink(m, sd, (.5, .2), 1.0, 1.3), INKB, .16)
    bgu = np.clip(bg, 0, 255).astype(np.uint8)
    cv2.imwrite(sys.argv[2], bgu, [cv2.IMWRITE_JPEG_QUALITY, 90])
    # right layer: the fresh entry stamp + an exit stamp under it, on the same paper
    LW = 520; x0 = W - LW
    lay = bg[:, x0:].copy()
    ex = stamp_mask(LW, H, lambda c: (c.translate(-140, 22), c.rotate(.5), exit_stamp(c, 92)))
    lay = apply(lay, ink(ex, 31, (.7, .35), 2.0, 1.2), INKB, .7)
    en = stamp_mask(LW, H, lambda c: (c.translate(60, 0), c.rotate(-.07), c.translate(-150, -100), entry_stamp(c, 300, 200)))
    lay = apply(lay, ink(en, 33, (1.05, .6), .3), INKR, .95)
    al = np.ones((H, LW), 'f4'); al[:, :80] *= np.linspace(0, 1, 80)
    lay8 = np.clip(lay, 0, 255).astype(np.uint8)
    cv2.imwrite(sys.argv[3], cv2.resize(np.dstack([lay8, (al * 255).astype(np.uint8)]), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
    full = bgu.copy(); full[:, x0:] = (bgu[:, x0:] * (1 - al[..., None]) + lay8 * al[..., None]).astype(np.uint8); cv2.imwrite(sys.argv[4], full)
