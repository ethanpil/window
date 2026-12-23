"""Animals for the middle distance, modelled here as smooth solids and drawn from ten sides.

  python tools/bake/beasts.py out-folder [preview]

beasts.webp     colour (with the shade in its folds) and outline
beasts-n.webp   which way each point faces: right, up, toward the viewer (value * 2 - 1)
One row to a kind (ROWS), ten tiles across: facing us, half toward, across to the
right, half away, away - head up, then the same five with the head down.
Every tile is TALL metres high for its kind; the feet stand FOOT of the way up it.
"""
import sys, os
os.environ.setdefault('OMP_NUM_THREADS', '1'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
from multiprocessing import Pool
import numpy as np
from PIL import Image

REACH = .62             # nothing sticks out further than this toward the viewer, in tile heights
TW, TH, SS = 160, 128, 2
FOOT = .08
YAWS = [0, 45, 90, 135, 180]
UP = np.radians(5)

# A part: from, to, radius at each end, colour, how much it is flattened sideways, how softly it joins.
# x forward, y up, z to its right; side parts are given once with z > 0 and doubled.


def cow(down, coat, face, patch):
    leg, hoof = coat, (.10, .09, .08)
    nk = [((.62, .98, 0), (1.08, .62, 0), .27, .15), ((1.08, .60, 0), (1.27, .17, 0), .145, .085)] if down else \
         [((.62, 1.05, 0), (1.10, 1.30, 0), .27, .16), ((1.12, 1.33, 0), (1.50, 1.10, 0), .145, .085)]
    h0, h1 = np.array(nk[1][0]), np.array(nk[1][1])
    ear = h0 + (-.02, .06, 0)
    p = [((.50, .93, 0), (-.10, .90, 0), .37, .41, coat, .78, .1), ((-.10, .92, 0), (-.74, 1.02, 0), .41, .33, coat, .80, .1),
         ((.55, 1.20, 0), (-.85, 1.24, 0), .12, .13, coat, 1, .12),
         (*nk[0][:2], *nk[0][2:], coat, .72, .12), (*nk[1][:2], *nk[1][2:], face, .85, .05),
         (h1 + (.01, -.01, 0), h1 + (.03, -.03, 0), .082, .07, (.42, .30, .27), 1, .03),
         (ear + (0, 0, .10), ear + (-.05, .0, .27), .05, .04, coat, 1, .02),
         ((.48, .85, .17), (.50, .42, .17), .15, .070, leg, 1, .06), ((.50, .42, .17), (.48, .08, .17), .065, .045, leg, 1, .03),
         ((.49, .07, .17), (.52, .03, .17), .062, .062, hoof, 1, .01),
         ((-.74, .95, .17), (-.70, .56, .18), .24, .11, leg, .8, .08), ((-.70, .56, .18), (-.86, .42, .18), .10, .062, leg, 1, .04),
         ((-.86, .42, .18), (-.80, .08, .18), .058, .045, leg, 1, .03), ((-.79, .07, .18), (-.76, .03, .18), .062, .062, hoof, 1, .01),
         ((-1.02, 1.20, 0), (-1.10, .62, 0), .035, .022, coat, 1, .03), ((-1.10, .60, 0), (-1.10, .42, 0), .04, .05, (.09, .07, .06), 1, .02),
         ((-.45, .55, 0), (-.55, .54, 0), .13, .12, (.55, .40, .34), 1, .05)]
    return p, patch


def sheep(down):
    wool, skin = (.62, .57, .48), (.13, .115, .10)
    h0, h1 = ((.60, .45, 0), (.74, .13, 0)) if down else ((.60, .86, 0), (.82, .74, 0))
    n0 = (.40, .62, 0) if down else (.38, .72, 0)
    e = np.array(h0)
    p = [((.28, .60, 0), (-.34, .61, 0), .27, .29, wool, .86, .1), ((.20, .72, 0), (-.30, .72, 0), .18, .18, wool, 1, .1),
         (n0, h0, .20, .115, wool, .85, .08), (h0, h1, .088, .052, skin, .9, .03),
         (e + (0, .03, .06), e + (-.03, .02, .17), .028, .022, skin, 1, .01),
         ((.28, .42, .11), (.28, .28, .11), .085, .045, wool, 1, .05), ((.28, .30, .11), (.28, .03, .11), .034, .028, skin, 1, .02),
         ((-.40, .46, .12), (-.44, .28, .12), .12, .045, wool, 1, .05), ((-.44, .30, .12), (-.41, .03, .12), .034, .028, skin, 1, .02),
         ((-.62, .66, 0), (-.66, .44, 0), .05, .035, wool, 1, .04)]
    return p, 'wool'


def goat(down):
    c, d, horn = (.40, .30, .20), (.12, .09, .07), (.25, .21, .16)
    h0, h1 = ((.66, .42, 0), (.80, .14, 0)) if down else ((.62, .92, 0), (.83, .78, 0))
    e = np.array(h0)
    p = [((.28, .62, 0), (-.36, .62, 0), .20, .22, c, .8, .1), ((.30, .76, 0), (-.42, .76, 0), .07, .08, d, 1, .06),
         ((.34, .68, 0), h0, .15, .085, c, .8, .08), (h0, h1, .078, .042, c, .85, .03),
         (np.array(h1) + (-.03, -.05, 0), np.array(h1) + (-.07, -.17, 0), .025, .008, d, 1, .01),
         (e + (0, .02, .05), e + (-.05, -.03, .15), .024, .018, c, 1, .01),
         (e + (.0, .07, .03), e + (-.10, .20, .05), .024, .017, horn, 1, .01), (e + (-.10, .20, .05), e + (-.22, .20, .08), .017, .006, horn, 1, .01),
         ((.27, .55, .09), (.28, .30, .09), .085, .034, c, 1, .05), ((.28, .30, .09), (.28, .03, .09), .030, .026, d, 1, .02),
         ((-.40, .60, .10), (-.38, .36, .10), .13, .048, c, .8, .05), ((-.38, .36, .10), (-.46, .27, .10), .042, .031, c, 1, .02),
         ((-.46, .27, .10), (-.42, .03, .10), .029, .026, d, 1, .02), ((-.54, .78, 0), (-.63, .84, 0), .035, .022, d, 1, .02)]
    return p, ''


def deer(down):
    c, u, d, a = (.33, .19, .095), (.52, .43, .31), (.10, .075, .055), (.27, .19, .12)
    h0, h1 = ((.90, .48, 0), (1.06, .16, 0)) if down else ((.80, 1.42, 0), (1.05, 1.30, 0))
    e = np.array(h0)
    p = [((.38, .90, 0), (-.12, .88, 0), .225, .21, c, .75, .1), ((-.12, .89, 0), (-.56, .95, 0), .21, .20, c, .78, .1),
         ((.30, .78, 0), (-.30, .78, 0), .12, .11, u, .8, .06),
         ((.46, 1.0, 0), h0, .17, .078, c, .75, .08), (h0, h1, .085, .042, c, .85, .03), (np.array(h1), np.array(h1) + (.015, -.01, 0), .042, .038, d, 1, .01),
         (e + (-.02, .05, .05), e + (-.07, .12, .19), .034, .022, c, 1, .01),
         (e + (0, .08, .04), e + (-.10, .30, .16), .018, .015, a, 1, .01), (e + (-.10, .30, .16), e + (.02, .56, .20), .015, .008, a, 1, .01),
         (e + (-.03, .15, .08), e + (.10, .28, .11), .013, .007, a, 1, .01), (e + (-.09, .37, .17), e + (.08, .46, .24), .012, .006, a, 1, .01),
         ((.38, .82, .10), (.40, .48, .10), .11, .040, c, .9, .05), ((.40, .48, .10), (.39, .03, .10), .032, .025, c, 1, .02),
         ((-.56, .90, .11), (-.50, .58, .11), .165, .058, c, .75, .06), ((-.50, .58, .11), (-.62, .46, .11), .050, .034, c, 1, .03),
         ((-.62, .46, .11), (-.57, .03, .11), .030, .025, c, 1, .02), ((-.72, 1.02, 0), (-.78, .88, 0), .055, .035, u, 1, .02)]
    return p, ''


def camel(down):
    c, d = (.46, .32, .18), (.30, .20, .11)
    nk = [((.75, 1.45, 0), (1.25, .95, 0), .22, .12), ((1.25, .95, 0), (1.62, .55, 0), .12, .10), ((1.62, .55, 0), (1.80, .22, 0), .115, .07)] if down else \
         [((.75, 1.42, 0), (1.25, 1.28, 0), .22, .13), ((1.25, 1.28, 0), (1.52, 2.02, 0), .13, .10), ((1.52, 2.08, 0), (1.90, 1.96, 0), .125, .075)]
    p = [((.60, 1.42, 0), (-.55, 1.45, 0), .35, .31, c, .78, .1), ((.06, 1.62, 0), (-.04, 1.86, 0), .36, .20, c, .72, .24),
         ((.75, 1.40, 0), (.80, 1.15, 0), .24, .12, d, .7, .08)]
    p += [(*q[:2], *q[2:], c, .8, .08) for q in nk]
    h = np.array(nk[2][0])
    p += [(h + (-.05, .06, .07), h + (-.08, .13, .11), .035, .02, c, 1, .01),
          ((.55, 1.25, .16), (.56, .68, .16), .17, .075, c, 1, .06), ((.56, .68, .16), (.55, .06, .16), .068, .046, c, 1, .03), ((.55, .05, .16), (.62, .04, .16), .072, .065, d, 1, .01),
          ((-.62, 1.32, .16), (-.52, .80, .17), .23, .085, c, .8, .08), ((-.52, .80, .17), (-.70, .64, .17), .080, .058, c, 1, .03),
          ((-.70, .64, .17), (-.62, .06, .17), .055, .044, c, 1, .03), ((-.62, .05, .17), (-.55, .04, .17), .072, .065, d, 1, .01),
          ((-.86, 1.48, 0), (-.95, .95, 0), .035, .03, c, 1, .03)]
    return p, ''


def duck(down):
    b, g, y, w, br = (.36, .33, .29), (.03, .13, .07), (.55, .38, .06), (.62, .60, .55), (.13, .075, .05)
    n0, h = (.13, .06, 0), (.21, .10, 0) if down else (.19, .235, 0)
    e = np.array(h)
    p = [((.10, .055, 0), (-.10, .06, 0), .085, .085, b, .95, .03), ((-.10, .08, 0), (-.25, .115, 0), .06, .018, (.10, .09, .08), .9, .03),
         ((.12, .07, 0), n0, .082, .075, br, .9, .03), (n0, e + (-.02, -.03, 0), .055, .034, g, 1, .02), (e, e + (.02, 0, 0), .045, .042, g, .9, .01),
         (e + (.04, -.008, 0), e + (.105, -.022, 0), .020, .013, y, 1.5, .005), ((.04, .10, .06), (-.16, .10, .05), .045, .022, w, .7, .01)]
    return p, ''


def heron(down):
    b, w, d, y = (.27, .30, .34), (.62, .62, .60), (.05, .055, .07), (.50, .34, .08)
    k = [((.13, .60, 0), (.24, .70, 0)), ((.24, .70, 0), (.19, .84, 0)), ((.19, .84, 0), (.27, .97, 0))] if not down else \
        [((.13, .58, 0), (.30, .66, 0)), ((.30, .66, 0), (.42, .56, 0)), ((.42, .56, 0), (.52, .46, 0))]
    h = np.array(k[2][1]); q = np.array((.20, -.03, 0)) if not down else np.array((.13, -.15, 0))
    p = [((.10, .56, 0), (-.14, .50, 0), .095, .085, b, .8, .04), ((-.14, .51, 0), (-.34, .40, 0), .075, .022, (.12, .13, .15), .8, .03)]
    p += [(*s, r0, r1, w, 1, .03) for s, r0, r1 in zip(k, (.055, .034, .028), (.034, .028, .026))]
    p += [(h, h + (.05, 0, 0), .034, .028, w, .9, .01), (h + (.02, .022, 0), h + (-.10, .012, 0), .018, .006, d, 1, .01), (h + q * .25, h + q, .015, .005, y, 1, .005),
          ((.0, .48, .03), (.01, .27, .035), .022, .011, d, 1, .01), ((.01, .27, .035), (.0, 0, .035), .010, .009, d, 1, .005)]
    return p, ''


BLACK, WHITE, RED = (.035, .031, .029), (.50, .47, .42), (.17, .072, .034)
ROWS = [
    ('sheep', 1.45, sheep), ('cattle', 2.3, lambda d: cow(d, WHITE, BLACK, 'pied')), ('cattle2', 2.3, lambda d: cow(d, RED, WHITE, '')),
    ('goat', 1.55, goat), ('deer', 2.35, deer), ('camel', 3.1, camel), ('duck', .52, duck), ('heron', 1.25, heron),
]


def noise(p, seed):
    """A few sines at odd angles: smooth, and good enough for patches and wool."""
    r = np.random.default_rng(seed); s = 0
    for _ in range(7):
        k = r.normal(size=3); s = s + np.sin(p @ (k / np.linalg.norm(k) * r.uniform(.7, 1.5)) + r.uniform(0, 6.283))
    return s / 2.6


def field(parts, p, colour=False, hip=1.):
    d = np.full(p.shape[:-1], 9.); cw = np.zeros(p.shape[:-1]); cc = np.zeros(p.shape)
    for a, b, ra, rb, col, flat, k in parts:
        a, b = np.array(a, float), np.array(b, float)
        for side in ((1, -1) if a[2] > 0 or b[2] > 0 else (1,)):
            s = np.array((1, 1, side)); q = p * s; ab = b - a; w = np.array((1, 1, 1 / flat))
            if side < 0 and abs(a[2] - b[2]) < .02 and a[1] <= hip * 1.4:       # the far legs stand a pace behind the near ones
                q[..., 0] += .13 * hip * np.clip(1 - q[..., 1] / hip, 0, 1)
            t = np.clip(((q - a) @ ab) / (ab @ ab + 1e-9), 0, 1)
            e = (np.sqrt((((q - a - t[..., None] * ab) * w) ** 2).sum(-1)) - (ra + (rb - ra) * t)) * min(flat, 1)
            if colour:
                m = np.exp(-np.maximum(e, 0) / .012) + 1e-9; cw += m; cc += m[..., None] * col
            h = np.maximum(k - abs(d - e), 0) / k
            d = np.minimum(d, e) - h * h * k * .25
    return (d, cc / cw[..., None]) if colour else d


def draw(parts, skin, tall, yaw, seed):
    w, h = TW * SS, TH * SS
    th = np.radians(yaw)
    # the way we look at it: at 0 it faces us, at 90 it walks to our right
    fwd = lambda v: np.stack([v[..., 0] * np.sin(th) + v[..., 2] * np.cos(th), v[..., 1], v[..., 0] * -np.cos(th) + v[..., 2] * np.sin(th)], -1)
    right, up, toward = fwd(np.array([1., 0, 0])), fwd(np.array([0, np.cos(UP), -np.sin(UP)])), fwd(np.array([0, np.sin(UP), np.cos(UP)]))
    j, i = np.mgrid[0:h, 0:w]; m = tall / h
    mid = lead(parts) * np.sin(th); hip = tall * .36         # the head sticks out: centre the animal in its tile
    x, y = (i + .5 - w / 2) * m + mid, (h - j - .5) * m - FOOT * tall
    p = x[..., None] * right + y[..., None] * up + REACH * tall * toward
    t = np.zeros((h, w)); d = np.full((h, w), 9.); live = np.ones((h, w), bool)
    for _ in range(70):
        dl = field(parts, p[live] - t[live][:, None] * toward, hip=hip); d[live] = dl; t[live] += dl * .85
        live = live & (d > .001 * tall) & (t < 2 * REACH * tall)
        if not live.any(): break
    hit = (d < .003 * tall) & (t < 2 * REACH * tall)
    q = p[hit] - t[hit][:, None] * toward
    e = .008 * (tall / 2)
    nn = np.stack([field(parts, q + e * v, hip=hip) - field(parts, q - e * v, hip=hip) for v in np.eye(3)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True) + 1e-9
    _, col = field(parts, q, True, hip=hip)
    if skin == 'pied': col = np.where((noise(q * 4.2, seed) > -.05)[:, None] & (q[:, 1] > .5)[:, None], BLACK, col)
    if skin == 'wool':
        nn = nn + .22 * np.stack([noise(q * 75, 50 + k) for k in range(3)], -1); nn /= np.linalg.norm(nn, axis=-1, keepdims=True)
        col = col * (1 + .07 * noise(q * 48, 9))[:, None]
    col = col * (1 + .10 * noise(q * 9 / tall, 3) + .06 * noise(q * np.array((60, 25, 60)) / tall, 4))[:, None]
    ao = np.ones(len(q))
    for s in (.03, .07, .15, .3): ao -= np.clip(s * tall / 2 - field(parts, q + nn * s * tall / 2, hip=hip), 0, None) / (s * tall / 2) * .20
    ao *= .55 + .45 * np.clip(q[:, 1] / (tall * .30), 0, 1)            # the grass and its own bulk shade the legs
    C, N, A = np.zeros((h, w, 3)), np.zeros((h, w, 3)), np.zeros((h, w))
    C[hit] = np.clip(col, 0, 1) * np.clip(ao, .15, 1)[:, None]; A[hit] = 1
    N[hit] = np.stack([nn @ right, nn @ np.array([0, 1., 0]), nn @ fwd(np.array([0, 0, 1.]))], -1)
    f = lambda a: a.reshape(TH, SS, TW, SS, -1).mean((1, 3))
    a = f(A)[..., 0]; k = np.maximum(a, 1e-6)[..., None]
    return f(C) / k, f(N) / k, a


def bleed(c, a):
    """Carry the colour out past the outline, so small sizes keep it."""
    c, w = c * a[..., None], a.copy()
    for _ in range(6):
        s, sw = np.zeros_like(c), np.zeros_like(w)
        for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            s += np.roll(c, (dy, dx), (0, 1)); sw += np.roll(w, (dy, dx), (0, 1))
        k = w < 1e-3; c[k], w[k] = s[k] / np.maximum(sw[k], 1e-6)[:, None], np.minimum(sw[k], 1)
    return c / np.maximum(w, 1e-6)[..., None]


def lead(parts):
    x = [v[0] for q in parts for v in q[:2]]
    return (max(x) + min(x)) / 2


def tile(job):
    r, down, yaw = job; name, tall, make = ROWS[r]; parts, skin = make(down)
    return draw(parts, skin, tall, yaw, 21 + r)


def main(out):
    with Pool() as pool: done = pool.map(tile, [(r, d, y) for r in range(len(ROWS)) for d in (0, 1) for y in YAWS], 1)
    C, N, A = [], [], []
    for r, (name, tall, make) in enumerate(ROWS):
        row = done[r * 10:r * 10 + 10]
        c, n, a = (np.concatenate([t[k] for t in row], 1) for k in range(3))
        edge = max(a[:3].max(), a[-3:].max(), max(t[2][:, [0, -1]].max() for t in row)); print(name, 'touches the edge' if edge > .02 else 'ok')
        C.append(bleed(c, a)); N.append(bleed(n, a)); A.append(a)
    C, N, A = np.concatenate(C), np.concatenate(N), np.concatenate(A)
    rgb = np.clip(C, 0, 1) ** (1 / 2.2)
    im = Image.fromarray((np.dstack([rgb, A]) * 255 + .5).astype(np.uint8)); nm = Image.fromarray((np.clip(N * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8))
    im, nm = (i.resize((2048, 1024), Image.LANCZOS) for i in (im, nm))          # WebGL1 wants powers of two
    for n, i, kw in (('beasts', im, dict(quality=84, alpha_quality=90, exact=True)), ('beasts-n', nm, dict(quality=84))):
        i.save(os.path.join(out, n + '.webp'), method=6, **kw)
        i.resize((i.width // 2, i.height // 2), Image.LANCZOS).save(os.path.join(out, n + '-s.webp'), method=6, **kw)
        print(n, i.size, os.path.getsize(os.path.join(out, n + '.webp')) >> 10, 'KB')
    if len(sys.argv) > 2:      # lit from the upper left, on grass, to look at
        L = np.array([-.5, .65, .57]); l = np.clip(N @ L, 0, 1)[..., None] * 1.6 + .45 + .25 * N[..., 1:2]
        v = np.clip(C * l, 0, 1) * A[..., None] + np.array([.12, .17, .05]) * (1 - A[..., None])
        Image.fromarray((v ** (1 / 2.2) * 255).astype(np.uint8)).save(sys.argv[2])


if __name__ == '__main__': main(sys.argv[1])
