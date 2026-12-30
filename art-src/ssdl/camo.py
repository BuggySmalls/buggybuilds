"""S.S.D.L. banner (Nick, Dec 30 2026): a dark woodland-camo rank bar. Hand-built pattern, a few of the pale blotches are bowling pins.
Run: python3 camo.py <out.jpg>"""
import sys, numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from PIL import Image, ImageDraw
W, H, S = 1600, 230, 2
w, h = W * S, H * S
R = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 42)
def noise(sx, sy=None):
    n = gf(R.standard_normal((h, w)), (sy or sx, sx), mode='wrap'); return (n - n.mean()) / n.std()
# ragged printed edges: push every lookup around by finer noise
yy, xx = np.mgrid[0:h, 0:w].astype(float)
dx, dy = noise(16) * 13 + noise(6) * 3.5, noise(16) * 13 + noise(6) * 3.5
warp = lambda f, k=1: map_coordinates(f, [yy + dy * k, xx + dx * k], order=1, mode='reflect')
def pin(cx, cy, size, deg):
    """bowling pin silhouette, 0..1"""
    prof = [(-.5, .0), (-.485, .06), (-.45, .092), (-.40, .104), (-.35, .094), (-.28, .058), (-.21, .054), (-.12, .086), (0, .146), (.10, .178), (.20, .178), (.32, .142), (.43, .094), (.49, .075), (.5, .0)]
    t = np.linspace(-.5, .5, 120); r = np.interp(t, [p[0] for p in prof], [p[1] for p in prof]); r = np.convolve(np.pad(r, 3, 'edge'), np.ones(7) / 7, 'valid')
    pts = [(-a, b) for a, b in zip(r, t)] + [(a, b) for a, b in zip(r[::-1], t[::-1])]
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); size *= S
    im = Image.new('L', (w, h)); ImageDraw.Draw(im).polygon([(cx * S + size * (x * c - y * s), cy * S + size * (x * s + y * c)) for x, y in pts], fill=255)
    return np.asarray(im) / 255.
soft = lambda f, t: np.clip((f - t) * 9 + .5, 0, 1)[..., None]     # crisp but not aliased
base, dark, mid, pale = [np.array(c, float) for c in ((70, 86, 74), (38, 48, 44), (97, 108, 84), (150, 156, 124))]
img = np.ones((h, w, 3)) * base
a = warp(noise(74, 40)); img = img * (1 - soft(a, .30)) + mid * soft(a, .30)
b = warp(noise(62, 34)); img = img * (1 - soft(b, .55)) + dark * soft(b, .55)
PINS = [(150, 116, 212, 38), (470, 112, 196, -62), (1150, 118, 206, 64), (1465, 112, 208, -30)]
clear = np.zeros((h, w)); pins = np.zeros((h, w))
for p in PINS:
    m = pin(*p); pins = np.maximum(pins, m); clear = np.maximum(clear, gf(m, 26 * S / 2))
c = warp(noise(50, 28)) - clear * 4.2                               # keep loose pale blotches off the pins so they still read
mid_x = np.exp(-((xx / S - W / 2) / 210) ** 2); c -= mid_x * 1.1     # quieter behind the letters
img = img * (1 - soft(c, .92)) + pale * soft(c, .92)
# dark shadow blotch tucked beside each pin, the way woodland prints key their light shapes
sh = np.clip(np.roll(gf(pins, 5), (16, -14), (0, 1)) - pins, 0, 1); sh = warp(sh, .5)
img = img * (1 - soft(sh, .5)) + dark * soft(sh, .5)
pm = warp(pins, .14); img = img * (1 - soft(pm, .5)) + pale * soft(pm, .5)
# cloth: ripstop weave, uneven dye, soft folds
weave = (np.sin(xx * np.pi / 3) * .5 + np.sin(yy * np.pi / 3) * .5) * 3.2
grid = ((xx % 44 < 2.4) | (yy % 44 < 2.4)) * -7.
img += (weave + grid + noise(1.2) * 3 + noise(40) * 4)[..., None]
img *= (1 + .10 * noise(150, 60))[..., None].clip(.8, 1.2)
# pressed-in bar: shade from the top edge, light vignette
v = 1 - .50 * np.exp(-(yy / h) / .13) - .20 * np.exp(-((h - yy) / h) / .09) - .22 * np.exp(-(xx / w) / .02) - .22 * np.exp(-((w - xx) / w) / .02)
img *= v[..., None]
Image.fromarray(img.clip(0, 255).astype('uint8')).resize((W, H), Image.LANCZOS).save(sys.argv[1], quality=86, optimize=True)
