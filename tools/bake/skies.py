"""Bake the photographic skies.

    python skies.py WORKDIR ../../assets/sky

Downloads CC0 "pure sky" HDRIs from Poly Haven, cuts the part a window can
see, and packs it for the web:

  * the cut runs from 45 degrees left of the sun to 150 degrees right of it
    and from -1.5 to 43.5 degrees up (the scene mirrors it when the sun is on
    the other side, so one cut serves every bearing);
  * linear light x (over the sky's gain) is stored as sqrt(x / (x + 1)),
    decoded in the shader;
  * sky.json holds what the lighting needs, measured on the whole dome:
    ambient, zenith, cloud tones and the horizon's colour round the compass.
"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch import get
import numpy as np, cv2
from PIL import Image

# key: (Poly Haven slug, hours it suits, weathers it suits, target ambient, sun strength 0..1)
SKIES = {
  'night-stars':   ('kloppenheim_02_puresky', 'night', 'clear fair breezy', .030, 1.0),
  'night-moon':    ('qwantani_moonrise_puresky', 'night', 'clear', .032, 1.0),
  'night-milky':   ('qwantani_night_puresky', 'night', 'clear', .026, .5),
  'dawn-clear':    ('qwantani_sunrise_puresky', 'dawn', 'clear breezy mist', .26, .9),
  'dawn-veil':     ('rocky_ridge_puresky', 'dawn golden', 'clear breezy fair', .30, .9),
  'dawn-puffs':    ('kloppenheim_06_puresky', 'dawn golden', 'fair breezy', .33, .85),
  'dawn-mackerel': ('citrus_orchard_road_puresky', 'dawn dusk', 'fair', .28, .5),
  'morning-clear': ('qwantani_morning_puresky', 'morning', 'clear', .38, 1.0),
  'morning-fair':  ('kloofendal_38d_partly_cloudy_puresky', 'morning afternoon', 'fair breezy', .42, 1.0),
  'morning-blue':  ('rustig_koppie_puresky', 'morning', 'clear breezy fair', .38, 1.0),
  'noon-clear':    ('pizzo_pernice_puresky', 'midday', 'clear', .42, 1.0),
  'noon-dots':     ('kloppenheim_05_puresky', 'midday', 'clear breezy', .44, 1.0),
  'noon-cumulus':  ('kloofendal_48d_partly_cloudy_puresky', 'midday morning', 'fair breezy', .44, 1.0),
  'noon-streaks':  ('kloppenheim_03_puresky', 'midday', 'fair breezy', .46, .9),
  'aft-clear':     ('qwantani_afternoon_puresky', 'afternoon', 'clear', .40, 1.0),
  'aft-cumulus':   ('sunflowers_puresky', 'afternoon midday', 'fair breezy', .44, 1.0),
  'aft-heaped':    ('farm_field_puresky', 'afternoon midday morning', 'fair breezy overcast', .44, .6),
  'gold-clear':    ('syferfontein_18d_clear_puresky', 'golden', 'clear', .32, 1.0),
  'gold-heaped':   ('table_mountain_1_puresky', 'golden', 'fair breezy', .34, 1.0),
  'gold-broken':   ('table_mountain_2_puresky', 'golden dawn', 'fair breezy', .32, 1.0),
  'gold-wisps':    ('scythian_tombs_puresky', 'golden', 'fair clear breezy', .36, .9),
  'gold-rows':     ('evening_road_01_puresky', 'golden', 'fair', .36, .7),
  'gold-ember':    ('wasteland_clouds_puresky', 'golden dusk', 'fair breezy clear', .33, .8),
  'dusk-clear':    ('syferfontein_0d_clear_puresky', 'dusk', 'clear breezy', .17, .5),
  'dusk-rose':     ('qwantani_dusk_2_puresky', 'dusk', 'clear mist', .18, .35),
  'dusk-clouds':   ('industrial_sunset_puresky', 'dusk', 'fair breezy', .22, .6),
  'dusk-violet':   ('belfast_sunset_puresky', 'dusk dawn', 'fair clear', .22, .7),
  'dusk-bank':     ('qwantani_dusk_1_puresky', 'dusk', 'fair', .19, .35),
  'grey-soft':     ('kloofendal_overcast_puresky', 'dawn morning midday afternoon golden dusk', 'overcast drizzle', .46, .25),
  'grey-heavy':    ('overcast_soil_puresky', 'dawn morning midday afternoon golden dusk night', 'rainstorm storm overcast', .34, .1),
  'grey-flat':     ('mud_road_puresky', 'morning midday afternoon dusk night', 'drizzle rainstorm snowstorm snowfall', .40, .05),
  'grey-winter':   ('snow_field_puresky', 'dawn morning golden midday afternoon', 'snowfall overcast', .48, .3),
  'grey-low':      ('snow_field_2_puresky', 'dawn golden dusk', 'overcast drizzle snowfall', .36, .15),
  'mist-pale':     ('kloofendal_misty_morning_puresky', 'morning midday afternoon night', 'mist snowstorm snowfall', .52, .25),
  'mist-sun':      ('kloofendal_28d_misty_puresky', 'morning afternoon midday', 'mist', .50, .6),
  'mist-low':      ('kloppenheim_01_puresky', 'dawn dusk golden', 'mist', .34, .5),
}
AZ0, AZ1, EL0, EL1 = -45., 150., -1.5, 43.5
W, H = 4096, 1024
STORE = .42   # every cut is stored at this ambient level, so a night keeps its precision; gain undoes it
LUM = np.array([.2126, .7152, .0722], np.float32)
enc = lambda x: np.sqrt(x / (x + 1.))
srgb = lambda c: [round(float(v), 4) for v in c]

def angles(h, w):
    el = 90 - (np.arange(h) + .5) / h * 180
    az = (np.arange(w) + .5) / w * 360 - 180
    return az, el

def main(work, out):
    os.makedirs(out, exist_ok=True)
    idx = {}
    for key, (slug, times, wx, target, sunk) in SKIES.items():
        p = get(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/8k/{slug}_8k.hdr', f'{work}/{slug}/8k.hdr')
        im = cv2.imread(p, -1)[..., ::-1].astype(np.float32)
        h, w, _ = im.shape
        # a small copy of the whole dome, for finding the sun and measuring
        sm = cv2.resize(im, (720, 360), interpolation=cv2.INTER_AREA)
        az, el = angles(360, 720)
        Ls = cv2.GaussianBlur(sm @ LUM, (0, 0), 1.2)
        up = el > .3
        y, x = np.unravel_index(np.argmax(np.where(up[:, None], Ls, -1)), Ls.shape)
        saz, sel = az[x], el[y]
        A, E = np.meshgrid(np.radians(az - saz), np.radians(el))
        d = np.stack([np.cos(E) * np.sin(A), np.sin(E), np.cos(E) * np.cos(A)], -1)
        s = np.array([0, np.sin(np.radians(sel)), np.cos(np.radians(sel))])
        ang = np.degrees(np.arccos(np.clip(d @ s, -1, 1)))
        # ambient: the cosine-weighted dome without the sun itself, and with
        # the glare round it held down so one hot patch doesn't set the colour
        med = np.median((sm @ LUM)[up])
        cl = np.minimum(sm, med * 12)
        wgt = np.cos(E) * np.clip(np.sin(E), 0, 1) * (ang > 4)
        amb = (cl * wgt[..., None]).sum((0, 1)) / wgt.sum()
        k = target / float(amb @ LUM)
        cl = cl * k; amb = amb * k
        def mean(m): return cl[m].mean(0)
        relaz = np.degrees(np.arctan2(np.sin(A), np.cos(A)))
        zen = mean((E > np.radians(50)) & (ang > 25))
        # the horizon's colour every 15 degrees of the cut
        band = (np.degrees(E) > .6) & (np.degrees(E) < 4)
        hor = []
        for a in np.linspace(AZ0, AZ1, 27 // 2 + 1):
            da = np.abs((relaz - a + 180) % 360 - 180)
            hor.append(srgb(mean(band & (da < 9))))
        vis = (np.degrees(E) > 5) & (np.degrees(E) < 40) & (ang > 15)
        lum = (cl @ LUM)
        hi, lo = np.percentile(lum[vis], [92, 25])
        cL, cD = mean(vis & (lum >= hi)), mean(vis & (lum <= lo))
        # the cut itself
        u = (np.arange(W) + .5) / W; v = (np.arange(H) + .5) / H
        ca = AZ0 + u * (AZ1 - AZ0) + saz; ce = EL1 - v * (EL1 - EL0)
        mx = (((ca + 180) / 360) % 1) * w - .5
        my = (90 - ce) / 180 * h - .5
        big = cv2.copyMakeBorder(im, 0, 0, 4, 4, cv2.BORDER_WRAP)
        cut = cv2.remap(big, np.tile((mx + 4).astype(np.float32), (H, 1)), np.tile(my.astype(np.float32)[:, None], (1, W)), cv2.INTER_LINEAR) * k * (STORE / target)
        e = np.clip(enc(np.maximum(cut, 0)), 0, .985)
        rng = np.random.default_rng(1)
        img = Image.fromarray((e * 255 + rng.random(e.shape[:2] + (1,))).clip(0, 255).astype(np.uint8))
        img.save(f'{out}/{key}.webp', quality=93, method=6)
        img.resize((2048, 512), Image.LANCZOS).save(f'{out}/{key}-s.webp', quality=88, method=6)
        idx[key] = dict(times=times.split(), weather=wx.split(), el=round(float(max(sel, 1.5)), 1), sun=sunk, gain=round(target / STORE, 4),
                        amb=srgb(amb), zen=srgb(zen), hor=hor, cl=srgb(cL), cd=srgb(cD), src=slug)
        print(key, 'el', round(float(sel), 1), 'amb', srgb(amb), 'zen', srgb(zen), os.path.getsize(f'{out}/{key}.webp') // 1024, 'KB', os.path.getsize(f'{out}/{key}-s.webp') // 1024, 'KB', flush=True)
        if '--keep' not in sys.argv: os.remove(p)
    json.dump(idx, open(f'{out}/sky.json', 'w'), indent=0)

main(sys.argv[1], sys.argv[2])
