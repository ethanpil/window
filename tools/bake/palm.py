"""A palm grown in Blender: no scanned one is to be had. The trunk, each frond's
rib and every leaflet are real geometry, so plants.py can light it like the rest."""
import math
import numpy as np


def grow(bpy, kind, seed):
    R = np.random.default_rng(seed)
    V, F, C, M = [], [], [], []      # vertices, faces, a colour each vertex, material each face

    def tube(path, rad, sides, col, mat, ripple=None):
        base = len(V)
        for i, (p, r) in enumerate(zip(path, rad)):
            t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; t /= np.linalg.norm(t)
            a = np.cross(t, [0.3, 1, 0.1]); a /= np.linalg.norm(a); b = np.cross(t, a)
            for k in range(sides):
                th = k / sides * 2 * math.pi
                q = r * (1 + (ripple(i, th) if ripple else 0))
                V.append(p + (a * math.cos(th) + b * math.sin(th)) * q); C.append(col(i, th))
            if i:
                for k in range(sides):
                    j = (k + 1) % sides; A = base + (i - 1) * sides
                    F.append((A + k, A + j, A + sides + j, A + sides + k)); M.append(mat)

    coco = kind == 'coco'
    H = R.uniform(7.5, 9) if coco else R.uniform(6, 7)
    lean = R.uniform(1.0, 2.2) if coco else R.uniform(0, 0.35)
    n = 260
    path = [np.array([lean * (i / n) ** 1.7, 0.25 * math.sin(i / n * 3) * (1 if coco else .3), H * i / n]) for i in range(n + 1)]
    if coco:
        rad = [0.15 * (1 + 0.9 * math.exp(-i / n * 22)) * (1 - 0.25 * i / n) for i in range(n + 1)]
        rip = lambda i, th: 0.035 * (abs((i / 6.0) % 1 - .5) * 2) ** 3 + 0.02 * math.sin(3 * th + i * .05)
        bark = lambda i, th: np.array([.30, .255, .20]) * (0.72 + 0.28 * abs((i / 6.0) % 1 - .5) * 2) * (0.86 + 0.28 * R.random())
    else:
        rad = [0.26 * (1 + 0.5 * math.exp(-i / n * 20)) * (0.9 + 0.2 * i / n) for i in range(n + 1)]
        # the cut feet of old fronds, in two crossing spirals
        d = lambda i, th: abs(((i / 9.0 + 5 * th / (2 * math.pi)) % 1) - .5) * 2 * abs(((i / 9.0 - 5 * th / (2 * math.pi)) % 1) - .5) * 2
        rip = lambda i, th: 0.32 * d(i, th)
        bark = lambda i, th: np.array([.26, .19, .125]) * (0.40 + 0.95 * d(i, th)) * (0.8 + 0.4 * R.random())
    tube(path, rad, 40, bark, 0, rip)
    top = path[-1]
    fronds = 27 if coco else 46
    for f in range(fronds):
        age = f / (fronds - 1)                        # 0 the spear, 1 the oldest
        az = f * 2.39996 + R.uniform(-.2, .2)
        el = math.radians((82 - 118 * age ** 1.05 if coco else 84 - 112 * age ** 1.1) + R.uniform(-6, 6))
        L = (R.uniform(3.6, 4.4) if coco else R.uniform(2.7, 3.3)) * (0.62 + 0.38 * min(1, age * 5))
        droop = (1.35 if coco else 0.75) * (0.55 + 0.6 * age)
        dead = age > (0.93 if coco else 0.9)
        seg = 44; p = top + np.array([math.cos(az), math.sin(az), 0]) * 0.10 - np.array([0, 0, 0.25 * age]); rib = [p.copy()]; dirs = []
        twist = R.uniform(-.5, .5)
        for s in range(seg):
            q = s / seg; e = el - droop * q ** 1.4
            dv = np.array([math.cos(az + twist * q * .3) * math.cos(e), math.sin(az + twist * q * .3) * math.cos(e), math.sin(e)]); dirs.append(dv); p = p + dv * L / seg; rib.append(p.copy())
        dirs.append(dirs[-1])
        young = np.array([.115, .165, .036]); old = np.array([.058, .094, .024]); g = young * (1 - age) + old * age
        if dead: g = np.array([.23, .155, .075])
        elif age > .8: g = g * .6 + np.array([.16, .13, .04]) * .4
        tube(rib, [0.036 * (1 - .85 * i / seg) + .004 for i in range(seg + 1)], 6, lambda i, th: (np.array([.21, .21, .07]) if not dead else g), 1)
        per = 2
        for s in range(seg * per):
            q = s / (seg * per)
            if q < (.16 if coco else .10): continue
            i = int(q * seg); fr = q * seg - i; o = rib[i] * (1 - fr) + rib[i + 1] * fr; t = dirs[i]
            side = np.cross(t, [0, 0, 1]); side /= max(np.linalg.norm(side), 1e-6); up = np.cross(side, t)
            ll = (0.95 if coco else 0.48) * (math.sin(min(1, (q - .05) * 1.9) * math.pi / 2)) * (1 - .72 * max(0, q - .45) / .55) * R.uniform(.88, 1.06)
            for sg in (-1, 1):
                if R.random() < (.04 + .10 * age): continue        # torn by the wind
                sweep = math.radians(58 - 34 * q + R.uniform(-6, 6)); lift = math.radians((14 if coco else 34) + R.uniform(-9, 9))
                dv = t * math.cos(sweep) + side * sg * math.sin(sweep) * math.cos(lift) + up * math.sin(sweep) * math.sin(lift)
                dv /= np.linalg.norm(dv); w = (0.030 if coco else 0.017); k = 5; base = len(V)
                hang = (1.7 if coco else .45) * (1.5 if dead else 1) * R.uniform(.7, 1.25)
                c = g * R.uniform(.78, 1.25) * np.array([R.uniform(.92, 1.12), 1, R.uniform(.85, 1.1)])
                pp = o.copy(); d2 = dv.copy()
                for m in range(k + 1):
                    wq = w * (1 - (m / k) ** 2.2) * (0.55 + .45 * min(1, m)) + .001
                    across = np.cross(d2, up); across /= max(np.linalg.norm(across), 1e-6)
                    fold = up * wq * .55
                    V.extend([pp + across * wq + fold, pp, pp - across * wq + fold]); tip = c * (1 if m < k - 1 else 1.15); C.extend([tip, tip * .8, tip])
                    if m:
                        A = base + (m - 1) * 3
                        F.extend([(A, A + 1, A + 4, A + 3), (A + 1, A + 2, A + 5, A + 4)]); M.extend([1, 1])
                    d2 = d2 + np.array([0, 0, -hang * ll * .35]) * (m + .5) / k; d2 /= np.linalg.norm(d2); pp = pp + d2 * ll / k
    for b in range(R.integers(7, 12) if coco else 0):
        az = R.uniform(0, 6.283); r = .15; o = top + np.array([math.cos(az) * .27, math.sin(az) * .27, -.32 - R.uniform(0, .3)])
        ring = [o + np.array([0, 0, -r * math.cos(k / 8 * math.pi)]) for k in range(9)]; col = np.array([.17, .19, .05]) if R.random() < .6 else np.array([.26, .17, .06])
        tube(ring, [r * .85 * math.sin(k / 8 * math.pi) + .002 for k in range(9)], 12, lambda i, th: col, 0)
    me = bpy.data.meshes.new('palm'); me.from_pydata([tuple(v) for v in V], [], F); me.update()
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.concatenate([np.clip(np.array(C), 0, 1), np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    me.polygons.foreach_set('material_index', np.array(M, np.int32))
    for name in ('palm_bark', 'palm_leaves'): m = bpy.data.materials.new(name); m.use_nodes = True; me.materials.append(m)
    ob = bpy.data.objects.new('palm', me); bpy.context.scene.collection.objects.link(ob)
    return ob
