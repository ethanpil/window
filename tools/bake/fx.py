"""Waves and smoke, worked out rather than photographed.

  python tools/bake/fx.py waves out-folder    slopes of a wind-ruffled surface, 16 m square, seamless
  python tools/bake/fx.py falls out-folder    falling water, seamless
  python tools/bake/fx.py puffs out-folder    eight puffs of smoke, lit from the right and from above

waves.webp    r, g: slope along x and z, (value - .5) * 2 * SLOPE;  b: height, for foam
falls.webp    r: threads;  g: clumps;  b: threads and spray
puffs.webp    r: how thick;  g: its light with the sun to the right;  b: with the sun overhead
Each comes with a -s version at half the size.
"""
import sys, os
import numpy as np
from PIL import Image

SLOPE = .55            # the steepest slope the picture holds; water.frag knows it too


def save(a, out, name, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    im.save(os.path.join(out, name + '.webp'), quality=q, method=6)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(os.path.join(out, name + '-s.webp'), quality=q, method=6)
    print(name, im.size, os.path.getsize(os.path.join(out, name + '.webp')) >> 10, 'KB')


def sample(f, x, y):
    """f read at fractional places, wrapping round."""
    n = f.shape[0]; xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi
    g = lambda i, j: f[j % n, i % n]
    return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy


def waves(out, n=512, size=16.0, peak=2.6):
    rng = np.random.default_rng(4)
    k1 = np.fft.fftfreq(n, size / n) * 2 * np.pi
    kx, ky = np.meshgrid(k1, k1); k = np.hypot(kx, ky); k[0, 0] = 1
    kp = 2 * np.pi / peak
    # waves of every length above the peak, their energy falling as they shorten; most run with the wind (+x)
    amp = k ** -2.0 * np.exp(-.6 * (kp / k) ** 2) * np.exp(-(k * .035) ** 2)
    c = kx / k
    amp *= .30 + .70 * np.clip(c, 0, 1) ** 2 + .12 * np.clip(-c, 0, 1)
    amp[0, 0] = 0
    H = amp * (rng.normal(size=(n, n)) + 1j * rng.normal(size=(n, n)))
    re = lambda F: np.real(np.fft.ifft2(F))
    h, dx, dy = re(H), re(-1j * kx / k * H), re(-1j * ky / k * H)
    sx = re(1j * kx * H); norm = .16 / sx.std(); h, dx, dy = h * norm, dx * norm, dy * norm
    # crests pinch and troughs widen as each point is drawn toward the crest
    j, i = np.mgrid[0:n, 0:n].astype(float); s = n / size
    for _ in range(1):
        h = sample(h, i - 1.1 * dx * s, j - 1.1 * dy * s)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s / 2
    print('slope rms', gx.std(), gy.std(), 'past the limit', (np.maximum(abs(gx), abs(gy)) > SLOPE).mean())
    save(np.dstack([gx / SLOPE / 2 + .5, gy / SLOPE / 2 + .5, (h - h.min()) / np.ptp(h)]), out, 'waves', 88)


def falls(out, w=512, h=1024):
    """Water in the air: threads and drops drawn out down the fall. Seamless both ways."""
    rng = np.random.default_rng(12)
    kx, ky = np.meshgrid(np.fft.fftfreq(w, 1 / w), np.fft.fftfreq(h, 1 / h))
    def field(cx, cy, p):       # noise with features about w/cx wide and h/cy long
        k = np.hypot(kx / cx, ky / cy); a = k ** 1.0 / (1 + k ** 2) ** p; a[0, 0] = 0
        f = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(h, w))) * a)); return f / f.std()
    broad, thread, fine, drops = field(5, 2, 1.8), field(26, 5, 1.7), field(80, 16, 1.6), field(150, 110, 2)
    # threads wander as they fall: each row is pushed sideways a little
    j, i = np.mgrid[0:h, 0:w].astype(float); push = field(4, 5, 2.2) * 5
    warp = lambda f: f[j.astype(int), (i + push).astype(int) % w]
    v = .55 * broad + .75 * warp(thread) + .5 * warp(fine) + .30 * drops
    v = 1 / (1 + np.exp(-1.15 * v))
    clump = 1 / (1 + np.exp(-1.6 * field(9, 7, 1.9)))          # the sheet breaks into falling clumps
    save(np.dstack([v, clump, .6 * v + .4 / (1 + np.exp(-1.5 * drops))]), out, 'falls', 82)


def noise3(rng, n, cells):
    """Smooth noise on an n-cube, `cells` lumps across."""
    g = rng.random((cells + 2,) * 3); t = np.linspace(0, cells, n, endpoint=False); i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
    for ax in range(3):
        sh = [1, 1, 1]; sh[ax] = n
        g = np.take(g, i, ax) * (1 - f.reshape(sh)) + np.take(g, i + 1, ax) * f.reshape(sh)
    return g


def puff(rng, n=144):
    t = np.linspace(-1, 1, n); z, y, x = np.meshgrid(t, t, t, indexing='ij')
    v = sum((.5 ** o) * noise3(rng, n, 3 * 2 ** o) for o in range(5)) / 1.94
    b = sum((.5 ** o) * abs(noise3(rng, n, 5 * 2 ** o) * 2 - 1) for o in range(4)) / 1.88
    r = np.sqrt(x * x + y * y * 1.15 + z * z)
    d = np.clip(1.15 - r * 1.35 + (v - .5) * 1.9 - b * .5, 0, 1) * (r < .98)
    d = d * d * (3 - 2 * d) * 8 / n
    tau = lambda ax, flip: (np.cumsum(d[::-1] if ax == 0 and flip else np.flip(d, ax) if flip else d, ax))
    right = np.exp(-.55 * np.flip(tau(2, True), 2)); top = np.exp(-.55 * np.flip(tau(1, True), 1))   # +x right, +y up
    see = np.exp(-(np.cumsum(d, 0) - d)); w = see * (1 - np.exp(-d))
    a = w.sum(0); den = np.maximum(a, 1e-4)
    return np.flip(np.dstack([a, (w * right).sum(0) / den, (w * top).sum(0) / den]), 0)


def puffs(out, n=144, cell=256):
    rng = np.random.default_rng(9); sheet = np.zeros((cell * 2, cell * 4, 3))
    for i in range(8):
        p = puff(rng, n); p[..., 1:] = np.where(p[..., :1] > .003, p[..., 1:], p[..., 1:].mean())
        im = np.dstack([np.asarray(Image.fromarray(p[..., c].astype(np.float32)).resize((cell, cell), Image.BICUBIC)) for c in range(3)])
        sheet[(i // 4) * cell:(i // 4 + 1) * cell, (i % 4) * cell:(i % 4 + 1) * cell] = im
    save(sheet, out, 'puffs', 84)


if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True)
    {'waves': waves, 'falls': falls, 'puffs': puffs}[sys.argv[1]](sys.argv[2])
