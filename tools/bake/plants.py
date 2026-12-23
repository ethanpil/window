"""Plants, path traced once and lit live (assets/plants/).

A window hardly moves, so a tree seen through it can be a picture - if the
picture can still be lit from anywhere. Each plant is rendered in Blender from
a scanned model under six wide suns at once (left, right, above, below, behind
the viewer, behind the plant), each in a light group of its own. The page then
mixes the six by where its sun and sky are: real shade inside the crown, real
light through the leaves.

  <set>.webp      the plant's own colour, and its outline in alpha
  <set>-l.webp    light from the left, the right and above
  <set>-m.webp    light from the front and from behind, and which part is leaf
  plants.json     where each plant is in its set

render: python plants.py render <models> <work> <name>...   (needs bpy, OpenEXR)
pack:   python plants.py pack <work> <out> [set...]
"""
import sys, os, json, math, time, re

# name: (model, object's name starts with, turned by degrees, options)
#   bare  without its leaves          up  seen from this many degrees above
#   sx    stretched sideways          px  height of the picture
T = {
  'fir_a':   ('fir_tree_01', 'fir_tree_01_a_LOD0', 0, {}),
  'fir_b':   ('fir_tree_01', 'fir_tree_01_b_LOD0', 40, {}),
  'fir_c':   ('fir_tree_01', 'fir_tree_01_c_LOD0', 0, {}),
  'fir_d':   ('fir_sapling_medium', 'fir_sapling_medium_a_LOD0', 0, {}),
  'fir_e':   ('fir_sapling_medium', 'fir_sapling_medium_b_LOD0', 70, {}),
  'pine_a':  ('pine_tree_01', 'pine_tree_01_a_LOD0', 0, {}),
  'pine_b':  ('pine_tree_01', 'pine_tree_01_b_LOD0', 0, {}),
  'pine_c':  ('pine_tree_01', 'pine_tree_01_c_LOD0', 60, {}),
  'pine_d':  ('pine_sapling_medium', 'pine_sapling_medium_a_LOD0', 0, {}),
  'pine_e':  ('pine_sapling_medium', 'pine_sapling_medium_b_LOD0', 0, {}),
  'leaf_a':  ('jacaranda_tree', 'jacaranda_tree_LOD0', 0, {}),
  'leaf_c':  ('tree_small_02', 'tree_small_02_LOD0', 0, {}),
  'bare_a':  ('jacaranda_tree', 'jacaranda_tree_LOD0', 0, {'bare': 1}),
  'bare_b':  ('island_tree_01', 'island_tree_01_LOD0', 0, {'bare': 1}),
  'bare_c':  ('tree_small_02', 'tree_small_02_LOD0', 0, {'bare': 1}),
  'bare_d':  ('island_tree_01', 'island_tree_01_LOD0', 120, {'bare': 1}),
  'olive_a': ('island_tree_01', 'island_tree_01_LOD0', 0, {}),
  'olive_b': ('island_tree_01', 'island_tree_01_LOD0', 120, {}),
  'olive_c': ('island_tree_02', 'island_tree_02_LOD0', 0, {}),
  'olive_d': ('island_tree_02', 'island_tree_02_LOD0', 90, {}),
  'palm_a': ('palm', ('coco', 3), 0, {}),
  'palm_b': ('palm', ('coco', 8), 200, {}),
  'palm_c': ('palm', ('date', 5), 0, {}),
  'palm_d': ('palm', ('date', 11), 0, {}),
  'acacia_a': ('island_tree_02', 'island_tree_02_LOD0', 0, {'umbrella': .95}),
  'acacia_b': ('island_tree_02', 'island_tree_02_LOD0', 75, {'umbrella': 1.1}),
  'acacia_c': ('island_tree_02', 'island_tree_02_LOD0', 200, {'umbrella': .8}),
  'scrub_a': ('searsia_burchellii', 'searsia_burchellii_large_LOD0', 0, {'px': 512}),
  'scrub_b': ('searsia_burchellii', 'searsia_burchellii_medium_LOD0', 0, {'px': 512}),
  'scrub_c': ('searsia_lucida', 'searsia_lucida_a_LOD0', 0, {'px': 512}),
  'scrub_d': ('searsia_lucida', 'searsia_lucida_b_LOD0', 0, {'px': 512}),
  'scrub_e': ('othonna_cerarioides', 'othonna_cerarioides_a_LOD0', 0, {'px': 512}),
  'scrub_f': ('othonna_cerarioides', 'othonna_cerarioides_c_LOD0', 0, {'px': 512}),
  'scrub_g': ('searsia_burchellii', 'searsia_burchellii_small_LOD0', 0, {'px': 512}),
  'scrub_h': ('searsia_lucida', 'searsia_lucida_c_LOD0', 0, {'px': 512}),
  'dry_a': ('wild_rooibos_bush', 'wild_rooibos_bush_a', 0, {'px': 512}),
  'dry_b': ('wild_rooibos_bush', 'wild_rooibos_bush_b', 0, {'px': 512}),
  'dry_c': ('wild_rooibos_bush', 'wild_rooibos_bush_c', 0, {'px': 512}),
  'dead_a': ('searsia_lucida', 'searsia_lucida_c_LOD0', 0, {'px': 512, 'bare': 1}),
  'dead_b': ('searsia_burchellii', 'searsia_burchellii_small_LOD0', 0, {'px': 512, 'bare': 1}),
  'dead_c': ('searsia_burchellii', 'searsia_burchellii_medium_LOD0', 0, {'px': 512, 'bare': 1}),
  'grass_a': ('grass_medium_01', r'grass_medium_01_(large|mid|small)_._LOD0', 0, {'clump': (34, .34, .16), 'up': 13, 'px': 512, 'spp': 64}),
  'grass_b': ('grass_medium_01', r'grass_medium_01_(tall|mid|large)_._LOD0', 0, {'clump': (30, .30, .15), 'up': 13, 'px': 512, 'spp': 64}),
  'grass_c': ('grass_medium_02', r'grass_medium_02_[bcd]$', 0, {'clump': (16, .30, .14), 'up': 13, 'px': 512, 'spp': 64}),
  'grass_d': ('grass_medium_02', r'grass_medium_02_[cde]$', 0, {'clump': (12, .24, .12), 'up': 13, 'px': 512, 'spp': 64}),
  'grass_e': ('grass_medium_01', r'grass_medium_01_(large|small)_._LOD0', 0, {'clump': (20, .22, .13), 'up': 13, 'px': 512, 'spp': 64}),
  'grass_f': ('grass_medium_02', r'grass_medium_02_[de]$', 0, {'clump': (6, .13, .10), 'up': 13, 'px': 512, 'spp': 64}),
  'flora_a': ('flower_ursinia', r'flower_ursinia_[abc]_LOD0', 0, {'clump': (5, .22, .12), 'up': 16, 'px': 512, 'spp': 64}),
  'flora_b': ('flower_gazania', r'flower_gazania_[fgh]_LOD0', 0, {'clump': (4, .18, .10), 'up': 16, 'px': 512, 'spp': 64}),
  'flora_c': ('celandine_01', r'celandine_01_[abcde]_LOD0', 0, {'clump': (9, .24, .12), 'up': 16, 'px': 512, 'spp': 64}),
  'flora_d': ('flower_heliophila', r'flower_heliophila_(small|medium)_LOD0', 0, {'clump': (4, .18, .10), 'up': 13, 'px': 512, 'spp': 64}),
  'flora_e': ('flower_empodium', r'flower_empodium_[abc]_LOD0', 0, {'clump': (6, .16, .10), 'up': 13, 'px': 512, 'spp': 64}),
  'flora_f': ('flower_stinkkruid', r'flower_stinkkruid_[abd]_LOD0', 0, {'clump': (4, .18, .10), 'up': 13, 'px': 512, 'spp': 64}),
  'fern_a': ('fern_02', r'fern_02_b$', 0, {'clump': (1, 0, 0), 'up': 14, 'px': 512, 'spp': 64}),
  'fern_b': ('fern_02', r'fern_02_c$', 0, {'clump': (1, 0, 0), 'up': 14, 'px': 512, 'spp': 64}),
  'heath_a': ('heath', (260, .34, .30, 1.0, 3), 0, {'up': 13, 'px': 512, 'spp': 64}),
  'heath_b': ('heath', (150, .22, .34, 1.0, 8), 0, {'up': 13, 'px': 512, 'spp': 64}),
  'heath_c': ('heath', (330, .42, .24, 1.0, 11), 0, {'up': 13, 'px': 512, 'spp': 64}),
  # things to stand on a window sill
  'sill_a': ('potted_plant_04', '', 0, {'still': [('.', 0, 0, 0, 20, 1)]}),
  'sill_b': ('potted_plant_02', '', 0, {'still': [('.', 0, 0, 0, 40, .52)]}),
  'sill_c': ('potted_plant_01', '', 0, {'still': [('.', 0, 0, 0, 0, .42)]}),
  'sill_d': ('tea_set_01', '', 0, {'still': [('teapot', -.11, 0, 0, 125, 1), ('cup_small_01', .12, -.03, .012, 30, .9), ('saucer_circular_03', .12, -.03, 0, 0, .9)]}),
  'sill_e': ('tea_set_01', '', 0, {'still': [('cup_small_02', 0, 0, .012, -40, .95), ('saucer_circular_04', 0, 0, 0, 0, .95)]}),
  'sill_f': ('vintage_binocular', '', 0, {'still': [('.', 0, 0, 0, 215, 1)]}),
  'sill_g': ('concrete_cat_statue', '', 0, {'still': [('.', 0, 0, 0, 35, 1)]}),
  'sill_h': ('horse_statue_01', '', 0, {'still': [('.', 0, 0, 0, 60, 1.1)]}),
  'sill_i': ('Lantern_01', '', 0, {'still': [('.', 0, 0, 0, 25, 1)]}),
  'sill_j': ('antique_ceramic_vase_01', '', 0, {'still': [('.', 0, 0, 0, 0, .72)]}),
  'sill_k': ('brass_vase_02', '', 0, {'still': [('.', 0, 0, 0, 0, .62)]}),
  'sill_l': ('watering_can_metal_01', '', 0, {'still': [('.', 0, 0, 0, 70, .8)]}),
  'sill_m': ('wooden_candlestick', '', 0, {'still': [('.', 0, 0, 0, 0, 1)]}),
  'sill_n': ('book_encyclopedia_set_01', '', 0, {'still': [('book01', 0, 0, 0, 12, 1, 1), ('book13', .01, .0, .043, -4, 1, 1), ('book04', -.01, 0, .083, 25, 1, 1)]}),
  'sill_o': ('decorative_book_set_01', '', 0, {'still': [('cover02', -.086, 0, 0, 0, 1), ('cover08', -.044, 0, 0, 0, 1), ('cover13', .002, 0, 0, 0, 1), ('cover24$', .044, 0, 0, 0, 1), ('cover36', .086, 0, 0, 0, 1)]}),
  'sill_p': ('lambis_shell', '', 0, {'still': [('.', 0, 0, 0, 30, 1.25)]}),
}
for k in T:
    if k.startswith('sill'): T[k][3].update(clump=(0, 0, 0), up=18, px=512, spp=128)
SETS = {
  'sill':  ([['sill_' + c for c in r] for r in ('abcd', 'efgh', 'ijkl', 'mnop')], 2048, 2048),
  'grass': ([['grass_a', 'grass_b', 'grass_c'], ['grass_d', 'grass_e', 'grass_f']], 2048, 1024),
  'flora': ([['flora_a', 'flora_b', 'flora_c'], ['flora_d', 'flora_e', 'flora_f']], 2048, 1024),
  'heath': ([['heath_a', 'heath_b', 'heath_c']], 2048, 512),
  'fern':  ([['fern_a', 'fern_b']], 1024, 256),
  'palm':  ([['palm_a', 'palm_b', 'palm_c', 'palm_d']], 2048, 1024),
  'acacia': ([['acacia_a'], ['acacia_b', 'acacia_c']], 2048, 2048),
  'scrub': ([['scrub_a', 'scrub_b', 'scrub_c', 'scrub_d'], ['scrub_e', 'scrub_f', 'scrub_g', 'scrub_h']], 2048, 1024),
  'dry':   ([['dry_a', 'dry_b', 'dry_c']], 1024, 256),
  'dead':  ([['dead_a', 'dead_b', 'dead_c']], 1024, 256),
  'fir':   ([['fir_a', 'fir_b', 'fir_c', 'fir_d', 'fir_e']], 2048, 1024),
  'pine':  ([['pine_a', 'pine_b', 'pine_c', 'pine_d', 'pine_e']], 2048, 1024),
  'leaf':  ([['leaf_a', 'leaf_c'], ['olive_a', 'olive_b']], 2048, 2048),
  'bare':  ([['bare_a', 'bare_c'], ['bare_b', 'bare_d']], 2048, 2048),
  'olive': ([['olive_c', 'olive_b', 'olive_d']], 2048, 1024),
}
# gain: the scan's colour corrected; needle: how much greener than red a leaf is
# light: a sward is lit as deep as it is; the ground it stands on is painted as if flat
GRADE = {'heath': {'bells': 1, 'light': 1.35}, 'flora': {'petal': 1, 'light': 1.7}, 'grass': {'even': .40, 'lum': .10}, 'fern': {'light': 1.5}, 'fir': {'light': 1.6}, 'pine': {'light': 1.5}}
GROUPS = 'rltbfk'          # right, left, top, bottom, front, back


def render(models, work, names):
    import bpy, numpy as np, OpenEXR
    from mathutils import Vector, Matrix
    for name in names:
        t0 = time.time()
        model, start, turn, opt = T[name]
        if model in ('palm', 'heath'):
            sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
            import palm, heath
            bpy.ops.wm.open_mainfile(filepath=os.path.join(models, 'shrub_03', 'm.blend'), use_scripts=False)     # only for its scene: an empty one writes no passes
            dict(palm=palm, heath=heath)[model].grow(bpy, *start); start = model; bpy.context.view_layer.update()
        else: bpy.ops.wm.open_mainfile(filepath=os.path.join(models, model, 'm.blend'), use_scripts=False)
        sc = bpy.context.scene
        keep = [o for o in bpy.data.objects if o.type == 'MESH' and (re.match(start, o.name) if opt.get('clump') else o.name.startswith(start))
                and (opt.get('all') or o.name in bpy.context.view_layer.objects)]
        assert keep, name
        ob = keep[0]
        if opt.get('still'):      # a few pieces set out by hand: (which, x, y, z, turned, size, laid flat)
            made = []
            for spec in opt['still']:
                pat, x, y, z, a, s = spec[:6]; objs = [o for o in keep if re.search(pat, o.name)]; assert objs, pat
                pts = np.array([list(o.matrix_world @ Vector(c)) for o in objs for c in o.bound_box]); lo_, hi_ = pts.min(0), pts.max(0)
                M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(a), 4, 'Z') @ Matrix.Scale(s, 4)
                if len(spec) > 6: M = M @ Matrix.Translation((0, 0, (hi_[0] - lo_[0]) / 2)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y') @ Matrix.Translation((0, 0, -(hi_[2] - lo_[2]) / 2))
                M = M @ Matrix.Translation((-(lo_[0] + hi_[0]) / 2, -(lo_[1] + hi_[1]) / 2, -lo_[2]))
                for o in objs:
                    c = o.copy(); c.data = o.data.copy(); sc.collection.objects.link(c); w = o.matrix_world.copy(); c.parent = None; c.modifiers.clear(); c.matrix_world = M @ w; made.append(c)
        elif opt.get('clump'):      # several tufts scattered into one: (how many, how wide, how deep)
            R = np.random.default_rng(len(name) * 97 + ord(name[-1])); k, rw, rd = opt['clump']; made = []
            keep.sort(key=lambda o: o.name)
            for i in range(k):
                o = keep[i % len(keep)].copy(); o.data = o.data.copy(); sc.collection.objects.link(o); o.parent = None; o.modifiers.clear()
                th, q = R.uniform(0, 6.283), math.sqrt(R.random()); z = R.uniform(.8, 1.2) * (1.15 - .4 * q)
                o.matrix_world = Matrix.Translation((math.cos(th) * q * rw, math.sin(th) * q * rd, 0)) @ Matrix.Rotation(R.uniform(0, 6.283), 4, 'Z') @ Matrix.Diagonal((z, z, z, 1))
                made.append(o)
        if opt.get('clump'):
            bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
            for o in made: o.select_set(True)
            bpy.context.view_layer.objects.active = made[0]; bpy.ops.object.join(); ob = made[0]
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        for o in list(bpy.data.objects):
            if o is not ob: bpy.data.objects.remove(o, do_unlink=True)
        ob.parent = None
        s = opt.get('sx', 1)
        ob.matrix_world = Matrix.Diagonal((s, s, 1, 1)) @ Matrix.Rotation(math.radians(turn), 4, 'Z')
        leafy = []
        for m in ob.data.materials: leafy.append(material(bpy, m, opt))
        if opt.get('bare'):
            import bmesh
            idx = np.zeros(len(ob.data.polygons), np.int32); ob.data.polygons.foreach_get('material_index', idx)
            hide = np.isin(idx, [i for i, l in enumerate(leafy) if l])
            bm = bmesh.new(); bm.from_mesh(ob.data); bm.faces.ensure_lookup_table()
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if hide[f.index]], context='FACES'); bm.to_mesh(ob.data); bm.free()
        n = len(ob.data.vertices); co = np.zeros(n * 3, np.float32); ob.data.vertices.foreach_get('co', co)
        if opt.get('umbrella'):      # an acacia: the limbs carried out, the crown pressed into a flat top
            c3 = co.reshape(-1, 3); top = c3[:, 2].max(); q = np.clip((c3[:, 2] / top - .22) / .45, 0, 1); q = q * q * (3 - 2 * q)
            c3[:, :2] *= (1 + opt['umbrella'] * q)[:, None]; z = c3[:, 2] / top; k = .62
            c3[:, 2] = top * np.where(z > k, k + (z - k) * .42, z); co = c3.ravel(); ob.data.vertices.foreach_set('co', co); ob.data.update()
        co = co.reshape(-1, 3) @ np.array(ob.matrix_world.to_3x3()).T
        zlo, zhi = float(co[:, 2].min()), float(co[:, 2].max()); h = zhi - max(zlo, -0.03 * zhi); z0 = zhi - h
        # the trunk stands in the middle of its picture
        foot = co[co[:, 2] < z0 + h * 0.06]; cx, cy = (0, 0) if opt.get('clump') else foot[:, :2].mean(0)
        up = math.radians(opt.get('up', 0)); dist = h * 4.5
        eye = Vector((cx, cy - dist * math.cos(up), z0 + h * 0.12 + dist * math.sin(up)))
        d = np.stack([co[:, 0] - eye.x, (co[:, 1] - eye.y), co[:, 2] - eye.z], 1)
        f = np.array([0, math.cos(up), -math.sin(up)]); u = np.array([0, math.sin(up), math.cos(up)])
        depth = d @ f; px = d[:, 0] / depth; py = (d @ u) / depth
        half = float(max(abs(px.min()), abs(px.max()))) * 1.01; lo = float(np.percentile(py, 0.02)) if not opt.get('up') else float(py.min()); hi = float(py.max()) * 1.0
        hi += (hi - lo) * 0.006
        at = np.array([0, dist * math.cos(up), z0 - eye.z]); foot_ = float(((at @ u) / (at @ f) - lo) / (hi - lo))      # where it stands, up the picture
        H = opt.get('px', 1024); W = int(math.ceil(H * 2 * half / (hi - lo) / 4) * 4)
        cam = bpy.data.cameras.new('c'); co_ = bpy.data.objects.new('c', cam); sc.collection.objects.link(co_); sc.camera = co_
        co_.location = eye; co_.rotation_euler = (math.pi / 2 - up, 0, 0); cam.clip_end = 1e5; cam.clip_start = dist * 0.01
        cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36; cam.lens = 36 / (hi - lo); cam.shift_y = (hi + lo) / 2 / (hi - lo)
        if W > H: cam.shift_y *= 1.0
        vl = bpy.context.view_layer
        rot = {'r': (0, math.pi / 2, 0), 'l': (0, -math.pi / 2, 0), 't': (0, 0, 0), 'b': (math.pi, 0, 0), 'f': (math.pi / 2, 0, 0), 'k': (-math.pi / 2, 0, 0)}
        for g in GROUPS:
            vl.lightgroups.add(name=g)
            l = bpy.data.lights.new(g, 'SUN'); l.energy = math.pi; l.angle = math.radians(34)
            lo_ = bpy.data.objects.new(g, l); sc.collection.objects.link(lo_); lo_.rotation_euler = rot[g]; lo_.lightgroup = g
        sc.world = None
        vl.use_pass_diffuse_color = True
        a = vl.aovs.add(); a.name = 'leaf'; a.type = 'VALUE'
        a = vl.aovs.add(); a.name = 'alb'; a.type = 'COLOR'
        r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.use_compositing = False; r.use_sequencer = False
        cy_ = sc.cycles; cy_.samples = opt.get('spp', 96); cy_.use_denoising = False; cy_.max_bounces = 4; cy_.diffuse_bounces = 3
        cy_.transmission_bounces = 3; cy_.glossy_bounces = 1; cy_.transparent_max_bounces = 48; cy_.use_adaptive_sampling = False
        cy_.sample_clamp_indirect = 4; cy_.pixel_filter_type = 'GAUSSIAN'; cy_.filter_width = 1.3
        r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
        r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'
        vl.name = 'v'; fp = os.path.join(work, name + '.exr'); r.filepath = fp; bpy.ops.render.render(write_still=True)
        chans = OpenEXR.File(fp, separate_channels=True).channels()
        c = {'.'.join(k.split('.')[-2:]): v.pixels.astype(np.float32) for k, v in chans.items()}
        get = lambda p: np.stack([c[p + '.' + x] for x in 'RGB'], -1)
        alpha = np.clip(c['Combined.A'] if 'Combined.A' in c else c['Combined_r.A'], 0, 1)
        leaf = c.get('leaf.X', c.get('leaf.V')); diff = get('Diffuse Color'); alb = get('alb')
        if opt.get('still'): diff = alb           # polished brass has no diffuse colour of its own
        lum = lambda x: x @ np.array([.2126, .7152, .0722], np.float32)
        resp = np.stack([lum(get('Combined_' + g)) for g in GROUPS], -1)
        np.savez(os.path.join(work, name + '.npz'), alpha=alpha, leaf=leaf, diff=diff, alb=alb, resp=resp, size=(hi - lo) * dist if opt.get('still') else h, foot=foot_)
        os.remove(fp)
        print('done', name, W, H, 'h=%.1f' % h, '%.0fs' % (time.time() - t0), 'leaf diff/alb %.2f' % float(lum(diff)[leaf > .9].mean() / max(1e-6, lum(alb)[leaf > .9].mean()) if (leaf > .9).any() else 0), flush=True)


def material(bpy, m, opt):
    """Leaves get one simple honest material: they scatter, and let light
    through. Bark keeps the model's own."""
    if not m or not m.node_tree: return False
    if m.name.startswith('palm_'): return palm_material(m)
    nt = m.node_tree; m.displacement_method = 'BUMP'
    im = {}
    for n in nt.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            k = n.image.name.lower()
            for t in ('dry_diff', 'diff', 'alpha', 'opacity', 'nor_gl', 'rough'):
                if t in k: im.setdefault('alpha' if t == 'opacity' else t, n.image); break
    name = m.name.lower()
    if 'alpha' not in im or ('twigs' in name and 'fir' not in name) or name in ('othonna_cerarioides', 'wild_rooibos_bush'):
        if opt.get('still'):
            p = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None); b = nt.nodes.new('ShaderNodeOutputAOV'); b.aov_name = 'alb'
            i = p and p.inputs['Base Color']
            if i and i.is_linked: nt.links.new(i.links[0].from_socket, b.inputs['Color'])
            else: b.inputs['Color'].default_value = i.default_value if i else (.5, .5, .5, 1)
        return False
    if opt.get('dry') and 'dry_diff' in im: im['diff'] = im['dry_diff']
    nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); mix = N('ShaderNodeMixShader'); tr = N('ShaderNodeBsdfTransparent')
    body = N('ShaderNodeMixShader'); body.inputs[0].default_value = 0.42
    d, t = N('ShaderNodeBsdfDiffuse'), N('ShaderNodeBsdfTranslucent')
    gl = N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = 0.5; add = N('ShaderNodeMixShader'); add.inputs[0].default_value = 0.035
    col = N('ShaderNodeTexImage'); col.image = im['diff']; al = N('ShaderNodeTexImage'); al.image = im['alpha']; al.image.colorspace_settings.name = 'Non-Color'
    if 'nor_gl' in im:
        nt_ = N('ShaderNodeTexImage'); nt_.image = im['nor_gl']; nt_.image.colorspace_settings.name = 'Non-Color'
        nm = N('ShaderNodeNormalMap'); L(nt_.outputs[0], nm.inputs['Color']); L(nm.outputs[0], d.inputs['Normal']); L(nm.outputs[0], gl.inputs['Normal'])
    L(col.outputs[0], d.inputs[0]); L(col.outputs[0], t.inputs[0]); L(d.outputs[0], body.inputs[1]); L(t.outputs[0], body.inputs[2])
    L(body.outputs[0], add.inputs[1]); L(gl.outputs[0], add.inputs[2])
    L(al.outputs[0], mix.inputs[0]); L(tr.outputs[0], mix.inputs[1]); L(add.outputs[0], mix.inputs[2]); L(mix.outputs[0], out.inputs[0])
    a = N('ShaderNodeOutputAOV'); a.aov_name = 'leaf'; a.inputs['Value'].default_value = 1
    b = N('ShaderNodeOutputAOV'); b.aov_name = 'alb'; L(col.outputs[0], b.inputs['Color'])
    return True


def palm_material(m):
    nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new; leaf = 'leaves' in m.name
    out = N('ShaderNodeOutputMaterial'); at = N('ShaderNodeAttribute'); at.attribute_name = 'Col'
    d, t, g = N('ShaderNodeBsdfDiffuse'), N('ShaderNodeBsdfTranslucent'), N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .38
    a, b = N('ShaderNodeMixShader'), N('ShaderNodeMixShader'); a.inputs[0].default_value = .4 if leaf else 0; b.inputs[0].default_value = .05 if leaf else 0
    L(at.outputs['Color'], d.inputs[0]); L(at.outputs['Color'], t.inputs[0]); L(d.outputs[0], a.inputs[1]); L(t.outputs[0], a.inputs[2])
    L(a.outputs[0], b.inputs[1]); L(g.outputs[0], b.inputs[2]); L(b.outputs[0], out.inputs[0])
    if leaf: v = N('ShaderNodeOutputAOV'); v.aov_name = 'leaf'; v.inputs['Value'].default_value = 1
    return leaf


def pack(work, out, names):
    import numpy as np, cv2, io
    from PIL import Image
    os.makedirs(out, exist_ok=True)
    fj = os.path.join(out, 'plants.json'); sheet = json.load(open(fj)) if os.path.exists(fj) else {}
    lumw = np.array([.2126, .7152, .0722], np.float32)
    enc = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)

    def shrink(x, w, h):
        if x.ndim == 3 and x.shape[2] > 4: return np.concatenate([shrink(x[..., :3], w, h), shrink(x[..., 3:], w, h)], -1)
        return cv2.resize(x, (w, h), interpolation=cv2.INTER_AREA)

    def spread(rgb, a):
        """colour under the transparent part, so mip-maps bleed no black"""
        r, w = rgb * a[..., None], a.copy(); acc, wa = r.copy(), w.copy()
        for k in (3, 9, 31, 101):
            f = np.clip(1 - wa / .02, 0, 1)[..., None]
            br, bw = cv2.blur(r, (k, k)), cv2.blur(w, (k, k))
            acc += f * br * 1.0; wa = wa + f[..., 0] * bw
        flat = (r.sum((0, 1)) / max(w.sum(), 1e-6))
        return np.where(wa[..., None] > 1e-5, acc / np.maximum(wa, 1e-5)[..., None], flat)

    for name in names:
        rows, W, H = SETS[name]; rows = [[n for n in r if os.path.exists(os.path.join(work, n + '.npz')) or print('missing', n)] for r in rows]; rows = [r for r in rows if r]; g = GRADE.get(name, {})
        col = np.zeros((H, W, 3), np.float32); al = np.zeros((H, W), np.float32)
        L1 = np.zeros((H // 2, W // 2, 3), np.float32); L2 = L1.copy(); a2 = np.zeros((H // 2, W // 2), np.float32)
        tiles = []; y = 0; rh = H // len(rows); leafsum = np.zeros(3); leafn = 0; petals = []
        for row in rows:
            zs = [np.load(os.path.join(work, n + '.npz')) for n in row]
            gap = 8; aspect = [z['alpha'].shape[1] / z['alpha'].shape[0] for z in zs]
            h = min(rh - gap, (W - gap * (len(row) + 1)) / sum(aspect)); x = gap
            for n, z, asp in zip(row, zs, aspect):
                w_, h_ = int(h * asp) // 2 * 2, int(h) // 2 * 2; y_ = y + rh - 4 - h_
                a = z['alpha']; diff = z['diff']; leaf = z['leaf']; resp = z['resp']
                l = np.maximum(diff @ lumw, .003 * a)[..., None]
                r = resp / np.maximum(l, 1e-4)                   # per tile, still at full size: weigh by cover
                r = np.clip(r, 0, 1.5) * a[..., None]
                A = np.clip(shrink(a, w_, h_), 0, 1); C = shrink(diff, w_, h_) / np.maximum(A, 1e-3)[..., None]
                M = np.clip(shrink(leaf, w_, h_) / np.maximum(A, 1e-3), 0, 1)
                if 'needle' in g:      # a needle is told from its twig by being greener
                    M = M * np.clip((C[..., 1] / np.maximum(C[..., 0], 1e-4) - g['needle'][0]) / g['needle'][1], 0, 1)
                pet = 0
                if 'petal' in g:       # a flower is what is not green: yellower than a leaf and bright, or pale
                    lu = C @ lumw; rg = C[..., 0] / np.maximum(C[..., 1], 1e-4); bg = C[..., 2] / np.maximum(C[..., 1], 1e-4)
                    pet = np.clip((np.maximum(rg, bg) - .98) / .14, 0, 1) * np.clip((lu - .07) / .08, 0, 1)
                    pet = np.maximum(pet, np.clip((lu - .30) / .12, 0, 1) * np.clip((bg - .35) / .2, 0, 1)); M = np.minimum(1, M + 1) * (1 - pet)
                    petals.append((C * (pet * A)[..., None]).sum((0, 1)) / max((pet * A).sum(), 1e-3))
                if 'bells' in g:       # all that is not leaf is flower
                    pet = 1 - M; petals.append((C * (pet * A)[..., None]).sum((0, 1)) / max((pet * A).sum(), 1e-3))
                if 'lum' in g: C = C * (g['lum'] / max(float((C @ lumw)[A > .6].mean()), 1e-3))
                C = C * np.array(g.get('gain', [1, 1, 1]), np.float32)
                col[y_:y_ + h_, x:x + w_] = C; al[y_:y_ + h_, x:x + w_] = A
                A2 = shrink(a, w_ // 2, h_ // 2); R = shrink(r, w_ // 2, h_ // 2) / np.maximum(A2, 1e-3)[..., None]
                ys, xs = y_ // 2, x // 2; sl = np.s_[ys:ys + h_ // 2, xs:xs + w_ // 2]
                k = g.get('light', 1.0)
                if 'even' in g:        # sods from different scans, one field: the same brightness, equally lit
                    q = A2 > .5; k = g['even'] / max(float((R[..., 2] + R[..., 4])[q].mean()) / 2, 1e-3)
                L1[sl] = np.sqrt(np.clip(R[..., [0, 1, 2]] * k / 1.5, 0, 1)); a2[sl] = A2
                L2[sl] = np.stack([np.sqrt(np.clip(R[..., 4] * k / 1.5, 0, 1)), np.sqrt(np.clip(R[..., 5] * k / 1.5, 0, 1)), shrink(M, w_ // 2, h_ // 2)], -1)
                q = (A > .8) & (M > .7); leafsum += C[q].sum(0); leafn += q.sum()
                tiles.append([round(x / W, 5), round(1 - (y_ + h_) / H, 5), round(w_ / W, 5), round(h_ / H, 5), round(w_ / h_, 4), round(float(z['size']), 3 if name == 'sill' else 2)] + ([round(float(z['foot']), 3)] if name == 'sill' else []))
                x += w_ + gap
            y += rh
        rgb = np.clip(enc(spread(col, al)), 0, 1); L1 = spread(L1, a2); L2m = spread(L2, a2)
        size = []
        for suf, div in (('', 1), ('-s', 2)):
            q = 62 if div == 1 else 66
            im = np.dstack([rgb, al]); im = shrink(im, W // div, H // div)
            for part, arr, qq in (('', im, q), ('-l', L1, 58), ('-m', L2m, 58)):
                if part and div > 1: arr = shrink(arr.astype(np.float32), W // 2 // div, H // 2 // div)
                fp = os.path.join(out, name + part + suf + '.webp')
                Image.fromarray((np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8)).save(fp, quality=qq, method=6, alpha_quality=70, exact=True)
                size.append(os.path.getsize(fp) // 1024)
        mean = (leafsum / max(leafn, 1)).tolist()
        sheet[name] = {'tiles': tiles, 'leaf': [round(v, 4) for v in mean]}
        if petals: sheet[name]['petal'] = [[round(float(v), 4) for v in q] for q in petals]
        json.dump(sheet, open(fj, 'w'), separators=(',', ':')); print(name, size, 'KB', sheet[name], flush=True)


if __name__ == '__main__':
    if sys.argv[1] == 'pack': pack(sys.argv[2], sys.argv[3], sys.argv[4:] or list(SETS))
    if sys.argv[1] == 'render': render(sys.argv[2], sys.argv[3], sys.argv[4:])
