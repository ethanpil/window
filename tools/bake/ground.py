"""Ground and rock: scans to detail maps.  python -I ground.py <downloads> <assets/ground>
                                    ... or <downloads> <assets/room> room
Names after the sheet's bake only those.

A place keeps its own palette, so what is taken from a scan is how it departs
from its mean colour: <key>.webp holds sqrt(colour / mean) / 2 a channel, linear
light, so 0.5 is "no change" and distance averages to it. <key>-n.webp holds
the normal's x and y and, in blue, the hollows (ambient occlusion). "-s" is the
half size, for small screens. ground.json: metres across a tile.
Sources: Poly Haven and ambientCG, CC0."""
import sys, os, json, glob
import numpy as np, cv2
from PIL import Image

GROUNDS = {  # key: (folder, metres across, pull toward grey 0..1, how much of the broad stains to keep)
  'turf':    ('acg/Grass004', 1.7, .35, .3),
  'wild':    ('ground/forrest_ground_01', 2.6, .25, .5),
  'litter':  ('ground/forest_leaves_02', 2.6, .15, .5),
  'soil':    ('ground/brown_mud', 1.6, .3, .6),
  'stony':   ('ground/dry_ground_rocks', 3.6, .3, .5),
  'beach':   ('ground/coast_sand_01', 5.0, .3, .5),
  'sand':    ('ground/aerial_beach_01', 9.0, .3, .5),
  'snow':    ('ground/snow_02', 3.0, .8, .0),
  'granite': ('ground/marble_cliff_05', 17.0, .2, .8),
  'crag':    ('ground/rock_face_03', 6.0, .3, .8),
  'strata':  ('ground/cliff_side', 7.0, .3, .8),
  # what things are built of, courses level
  'ashlar':  ('walls/stone_brick_wall_001', 2.5, .4, .3),
  'brick':   ('walls/red_bricks_04', 2.5, .2, .3),
  'boards':  ('walls/weathered_plank_siding', 1.57, .5, .4),
  'tiles':   ('walls/roof_07', 2.0, .35, .3),
  'slates':  ('walls/roof_slates_03', 3.0, .5, .3),
  'concrete': ('walls/concrete_wall_004', 4.0, .6, .5),
}
ROOM = {     # the inside of the room (assets/room): grain runs along x
  'oak':     ('oak_veneer_01', 1.4, .2, .9, 'turn'),
  'walnut':  ('walnut_veneer', 1.5, .1, .9, 'turn'),
  'plaster': ('white_plaster_02', 1.3, .9, .12),
  'paint':   ('white_stucco', .9, 1, .3),
}
SIZE = 1024
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def find(d, *names):
    for n in names:
        g = glob.glob(os.path.join(d, n))
        if g: return g[0]

def load(p, size):
    a = cv2.imread(p, cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255
    return a

def shrink(a, n): return cv2.resize(a, (n, n), interpolation=cv2.INTER_AREA)

def blur(a, s):   # a tile's blur wraps round
    k = int(s * 3) | 1
    b = cv2.copyMakeBorder(a, k, k, k, k, cv2.BORDER_WRAP)
    return cv2.GaussianBlur(b, (0, 0), s)[k:-k, k:-k]

def main(src, out, sheet='ground', *only):
    os.makedirs(out, exist_ok=True); fj = os.path.join(out, sheet + '.json'); meta = json.load(open(fj)) if only else {}
    for key, (d, metres, grey, broad, *turn) in {'ground': GROUNDS, 'room': ROOM}[sheet].items():
        if only and key not in only: continue
        d = os.path.join(src, d)
        col = shrink(lin(load(find(d, 'diff.jpg', '*_Color.jpg'), 0)), SIZE)
        nor = shrink(load(find(d, 'nor.jpg', '*_NormalGL.jpg'), 0), SIZE)
        aop = find(d, 'ao.jpg', '*_AmbientOcclusion.jpg')
        ao = shrink(load(aop, 0), SIZE)[:, :, :1] if aop else np.ones((SIZE, SIZE, 1), np.float32)
        if turn:
            col, nor, ao = (np.swapaxes(a, 0, 1).copy() for a in (col, nor, ao)); nor = np.dstack([1 - nor[:, :, 1], 1 - nor[:, :, 0], nor[:, :, 2]])
        r = col / col.mean((0, 1), keepdims=True)
        # stains metres across would show the tile: keep only part of them
        low = np.stack([blur(r[:, :, i], SIZE / 9) for i in range(3)], -1)
        r = r / np.maximum(low, .05) * (1 + (low - 1) * broad)
        g = r @ np.array([.2126, .7152, .0722], np.float32)
        r = r * (1 - grey) + g[:, :, None] * grey
        r /= r.mean((0, 1), keepdims=True)
        e = np.clip(np.sqrt(np.clip(r, 0, 4)) / 2, 0, 1)
        n = nor * 2 - 1
        n[:, :, :2] -= n[:, :, :2].mean((0, 1), keepdims=True)      # a scan that leans would lean the whole field
        n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-3)
        ao = ao / max(float(np.percentile(ao, 90)), .2)
        nm = np.dstack([n[:, :, 0] * .5 + .5, n[:, :, 1] * .5 + .5, np.clip(ao[:, :, 0], 0, 1)])
        for suf, s, q in (('', SIZE, 0), ('-s', 512, 6)):
            for name, a in (('', e), ('-n', nm)):
                Image.fromarray((np.clip(shrink(a.astype(np.float32), s), 0, 1) * 255 + .5).astype(np.uint8)).save(
                    os.path.join(out, key + name + suf + '.webp'), quality=q + (72 if name else 76), method=6)
        meta[key] = {'m': metres, 'src': os.path.basename(d)}
        print(key, [os.path.getsize(os.path.join(out, key + x + '.webp')) // 1024 for x in ('', '-n', '-s', '-n-s')], 'KB', flush=True)
    json.dump(meta, open(fj, 'w'), separators=(',', ':'))

main(*sys.argv[1:])
