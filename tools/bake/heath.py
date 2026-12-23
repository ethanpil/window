"""Heather (ling) grown in Blender: no scanned one is to be had. A low cushion of
wiry stems, each a few sprigs of tiny scale leaves with its bells up the top."""
import math
import numpy as np


def grow(bpy, stems, wide, tall, bells, seed):
    R = np.random.default_rng(seed)
    V, F, C, M = [], [], [], []; n = [0]

    def put(v, f, c, m):
        V.append(v); F.append(f + n[0]); C.append(np.broadcast_to(c, v.shape) if np.ndim(c) == 1 else c); M.append(np.full(len(f), m)); n[0] += len(v)

    # a pointed scale: a four-sided spindle, for a leaf or (short and fat) a bell
    spin = np.array([[0, 0, 0], [1, 0, .45], [0, 1, .45], [-1, 0, .45], [0, -1, .45], [0, 0, 1]], float)
    tri = np.array([[0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4], [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]])

    def scales(at, along, thick, length, col, mat):
        k = len(at); a = np.cross(along, [.31, .92, .22]); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(along, a)
        v = at[:, None] + a[:, None] * (spin[None, :, :1] * thick[:, None, None]) + b[:, None] * (spin[None, :, 1:2] * thick[:, None, None]) + along[:, None] * (spin[None, :, 2:] * length[:, None, None])
        put(v.reshape(-1, 3), (tri[None] + np.arange(k)[:, None, None] * 6).reshape(-1, 3), np.repeat(col, 6, 0), mat)

    def sprig(o, d, L, flower, tone):
        seg = 9; pts = [o]; p = o
        for i in range(seg):
            d = d + np.array([R.normal(0, .07), R.normal(0, .07), .10]); d /= np.linalg.norm(d); p = p + d * L / seg; pts.append(p)
        pts = np.array(pts); q = np.linspace(0, 1, seg + 1)
        # the stem, three-sided
        t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; a = np.cross(t, [.2, .9, .1]); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(t, a)
        ring = np.stack([pts + (a * math.cos(w) + b * math.sin(w)) * (.0011 * (1.3 - q))[:, None] for w in (0, 2.09, 4.19)], 1).reshape(-1, 3)
        f = [(i * 3 + j, i * 3 + (j + 1) % 3, i * 3 + 3 + j) for i in range(seg) for j in range(3)] + [(i * 3 + (j + 1) % 3, i * 3 + 3 + (j + 1) % 3, i * 3 + 3 + j) for i in range(seg) for j in range(3)]
        put(ring, np.array(f), np.array([.10, .060, .036]), 0)
        at = lambda u: np.stack([np.interp(u, q, pts[:, i]) for i in range(3)], 1)
        dr = lambda u: np.stack([np.interp(u, q, t[:, i]) for i in range(3)], 1)
        k = int(L * 620); u = R.uniform(.22, 1, k); out = R.normal(0, 1, (k, 3)); out /= np.linalg.norm(out, axis=1)[:, None]
        g = np.array([.088, .112, .036]) * tone * R.uniform(.7, 1.3, (k, 1)) * np.where(u > .9, 1.4, 1)[:, None]
        al = dr(u) * .8 + out * .75; al /= np.linalg.norm(al, axis=1)[:, None]
        scales(at(u), al, np.full(k, .00085), R.uniform(.0035, .0065, k), g, 0)
        if flower > 0:
            k = int(L * 470 * flower); u = 1 - .62 * R.random(k) ** 1.15; out = R.normal(0, 1, (k, 3)) - [0, 0, .25]; out /= np.linalg.norm(out, axis=1)[:, None]
            c = np.array([.46, .20, .40]) * R.uniform(.72, 1.3, (k, 1)) + R.uniform(0, .10, (k, 1))
            scales(at(u) + out * .0028, out, np.full(k, .0019), np.full(k, .0052), c, 1)

    for i in range(stems):
        th, r = R.uniform(0, 6.283), math.sqrt(R.random()); x, y = math.cos(th) * r, math.sin(th) * r
        top = tall * math.sqrt(max(1 - .80 * r * r, .05)) * R.uniform(.72, 1.12)
        o = np.array([x * wide * .72, y * wide * .5, 0]); d = np.array([x * .75, y * .6, 1.]) + np.append(R.normal(0, .16, 2), 0); d /= np.linalg.norm(d)
        tone = R.uniform(.7, 1.25) * np.array([R.uniform(.9, 1.35), 1, 1]); fl = bells * R.uniform(.35, 1.2)
        sprig(o, d, top, fl, tone)
        for j in range(R.integers(2, 5)):
            h = R.uniform(.30, .72); a = R.uniform(0, 6.283); e = d + np.array([math.cos(a), math.sin(a), 0]) * .55
            sprig(o + d * top * h, e / np.linalg.norm(e), top * (1.02 - h) * R.uniform(.75, 1.1), fl, tone)
    V, F, C, M = np.concatenate(V), np.concatenate(F), np.concatenate(C), np.concatenate(M)
    me = bpy.data.meshes.new('heath'); me.from_pydata(V.tolist(), [], F.tolist()); me.update()
    at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.concatenate([np.clip(C, 0, 1), np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    for nm in ('palm_leaves', 'palm_bells'):
        m = bpy.data.materials.new(nm); m.use_nodes = True; me.materials.append(m)
    me.polygons.foreach_set('material_index', M.astype(np.int32))
    ob = bpy.data.objects.new('heath', me); bpy.context.scene.collection.objects.link(ob)
    return ob
