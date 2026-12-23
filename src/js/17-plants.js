/* ---------- plants from pictures ---------- */
/* Trees and bushes path traced from scanned models (tools/bake/plants.py),
   drawn as one card each that turns to the window and lit here from any sun.
   plantSet says which set of pictures a kind of plant is taken from; null, and
   the drawn plants stand in, if the set has not come. */
var PLANT_SETS = {
  pine: function (P) {
    if (/^(alpine|fjord|cascade|tundra)$/.test(P.biomeKey)) return 'fir';
    return RNG(P.base + '/plants/conifer').f() < 0.35 ? 'fir' : 'pine';
  },
  broadleaf: function (P) { return leafless(P) ? 'bare' : 'leaf'; },
  blossom: function (P) { return leafless(P) ? 'bare' : 'leaf'; },
  olive: function () { return 'olive'; },
  acacia: function () { return 'acacia'; },
  palm: function () { return 'palm'; },
  shrub: function () { return 'scrub'; },
  hedge: function () { return 'scrub'; },
  creosote: function () { return 'scrub'; },
  brittlebush: function () { return 'dry'; },
  deadbush: function () { return 'dead'; }
};
function leafless(P) { return P.seasonKey === 'winter' && !NO_WINTER[P.biomeKey]; }
function plantKeys(set) {
  var s = App.qTier > 0 ? '' : '-s';
  return ['plants/' + set + s + '.webp', 'plants/' + set + '-l' + s + '.webp', 'plants/' + set + '-m' + s + '.webp'];
}
function plantSet(P, kind) {
  var f = PLANT_SETS[kind], set = f && MANIFEST.plants ? f(P) : null;
  return set && MANIFEST.plants[set] ? set : null;
}
/* the sets a place will ask for */
function plantsFor(P) {
  var kinds = (P.props || []).map(function (s) { return s.kind; }), want = [];
  if (P.treeline) kinds.push(P.treelineKind);
  if (BOUNDARY_KINDS.shelter.biomes.indexOf(P.biomeKey) >= 0) kinds.push(beltKind(P));
  if (BOUNDARY_KINDS.hedge && BOUNDARY_KINDS.hedge.biomes.indexOf(P.biomeKey) >= 0) kinds.push('hedge');
  if (/^(city|penthouse|urban)$/.test(P.biomeKey)) kinds.push('broadleaf');
  kinds.forEach(function (k) {
    var set = plantSet(P, k);
    if (set && want.indexOf(set) < 0) want.push(set);
  });
  if (MANIFEST.plants && MANIFEST.plants.grass && turfed(P)) want.push('grass');
  if (MANIFEST.plants && MANIFEST.plants.heath && MANIFEST.plants.grass && P.coverStyle === 'heather' && P.coverCount) want.push('heath', 'grass');
  if (MANIFEST.plants && MANIFEST.plants.fern && FERNY[P.biomeKey] && !leafless(P)) want.push('fern');
  if (MANIFEST.plants && MANIFEST.plants.flora && P.flowerCount) want.push('flora');
  return want.reduce(function (a, set) { return a.concat(plantKeys(set)); }, []);
}
function plantMaps(P, kind) { return setMaps(plantSet(P, kind)); }
function setMaps(set) {
  if (!set || !MANIFEST.plants || !MANIFEST.plants[set]) return null;
  var k = plantKeys(set), a = Assets.tex(k[0], { alpha: true, aniso: false }), b = Assets.tex(k[1], { aniso: false }), c = Assets.tex(k[2], { aniso: false });
  return a && b && c ? { set: set, map: a, lit: b, lit2: c, sheet: MANIFEST.plants[set] } : null;
}
/* What colour a tree's leaves are: the season's, each tree a little its own.
   k: how far the picture's own green gives way to it. */
function leafColour(P, kind) {
  var d = P.leafDark, l = P.leafLight;
  if (kind === 'blossom' && P.seasonKey !== 'autumn') return { a: P.blossomCol || '#f2d3de', b: '#fff4f6', k: 0.93 };
  if (kind === 'broadleaf' && P.biome.autumn || /broadleaf|blossom/.test(kind) && P.seasonKey === 'autumn' && !NO_WINTER[P.biomeKey]) return { a: d, b: l, k: 0.9 };
  if (kind === 'pine') return { a: '#465c3a', b: '#66794a', k: 0.75 };
  if (kind === 'palm') return { a: '#4c6130', b: '#66763a', k: 0.25 };
  if (kind === 'acacia') return { a: '#4e5a2e', b: '#6b7440', k: 0.6 };
  if (kind === 'shrub') return { a: '#54603c', b: '#7a8656', k: 0.45 };
  if (kind === 'hedge') return P.seasonKey === 'autumn' ? { a: '#4c4a2a', b: '#7a5a2c', k: 0.8 } : (P.seasonKey === 'winter' ? { a: '#3f4430', b: '#57573c', k: 0.8 } : { a: '#3c5230', b: '#5b7038', k: 0.75 });
  if (kind === 'creosote') return { a: '#4f5a30', b: '#6d7440', k: 0.6 };
  if (kind === 'brittlebush') return { a: '#8e9a80', b: '#b4bba0', k: 0.8 };
  if (kind === 'deadbush') return { a: '#8b7444', b: '#8b7444', k: 0 };
  if (kind === 'olive') return { a: '#6d7a55', b: '#8b9670', k: 0.6 };
  return { a: d || P.grass.base, b: l || P.grass.tip, k: 0.45 };
}

/* items: [x, y of its foot, z, height]. One mesh, one draw. */
function buildPlants(scene, P, U, kind, items, opts) {
  opts = opts || {};
  var M = plantMaps(P, kind);
  if (!M || !items.length) return null;
  var S = RNG(P.base + '/build/plants/' + (opts.name || kind) + (P.nonce ? '/' + P.nonce : ''));
  if (/pine|broadleaf/.test(kind) && App._trees) App._trees = App._trees.concat(items);
  var tiles = M.sheet.tiles, tall = tiles.reduce(function (m, t) { return Math.max(m, t[5]); }, 0);
  var n = items.length, iPos = new Float32Array(n * 3), iAttr = new Float32Array(n * 4), iRect = new Float32Array(n * 4), iTint = new Float32Array(n * 3);
  var lc = leafColour(P, kind), ca = new THREE.Color(lc.a).convertSRGBToLinear(), cb = new THREE.Color(lc.b).convertSRGBToLinear(), c = new THREE.Color();
  /* far to near, so the edges of the near ones blend over what is behind */
  items = items.slice().sort(function (a, b) { return b[0] * b[0] + b[2] * b[2] - a[0] * a[0] - a[2] * a[2]; });
  for (var i = 0; i < n; i++) {
    var it = items[i], pick = tiles;
    /* a street tree is kept off the road and the house fronts */
    if (opts.slim) pick = tiles.filter(function (t) { return t[4] < 1; });
    /* a young conifer is not a shrunk old one */
    if (kind === 'pine') pick = tiles.filter(function (t) { return it[3] < 9 ? t[5] < 12 : t[5] > 10; });
    var t = S.pick(pick.length ? pick : tiles), h = it[3];
    /* a bush is as wide as it is high and stands on its skirts: on a slope it
       is set in deep enough for its lower side to meet the ground */
    iPos[i * 3] = it[0]; iPos[i * 3 + 1] = it[1] - (opts.H ? Math.min(slopeAt(opts.H, it[0], it[2]), 0.8) * h * t[4] * 0.4 : 0); iPos[i * 3 + 2] = it[2];
    iAttr[i * 4] = h; iAttr[i * 4 + 1] = t[4] * (opts.wide || 1) * S.range(0.92, 1.1) * (S.f() < 0.5 ? -1 : 1);
    iAttr[i * 4 + 2] = S.range(0, 6.283); iAttr[i * 4 + 3] = 1;
    iRect.set(t.slice(0, 4), i * 4);
    c.copy(ca).lerp(cb, S.f()).multiplyScalar(S.range(0.88, 1.12));
    iTint[i * 3] = c.r * S.range(0.94, 1.06); iTint[i * 3 + 1] = c.g; iTint[i * 3 + 2] = c.b * S.range(0.9, 1.1);
  }
  /* never thinned: the nearest are last, and they are few and cheap */
  return plantMesh(scene, U, M, n, iPos, iAttr, iRect, iTint, { sway: opts.sway || 0.055, k: lc.k, bands: 5, noTrim: true });
}

/* The card every plant shares. o: sway, k (leafK), bands up the card; near:
   ground cover, which leans back to be looked down on, sinks in snow and thins
   out from o.far[0] to o.far[1] metres; bury: how much of it deep snow hides; petal: the colour its flowers take. */
function plantMesh(scene, U, M, n, iPos, iAttr, iRect, iTint, o) {
  var quad = new THREE.PlaneGeometry(1, 1, 1, o.bands || 1); quad.translate(0, 0.5, 0);
  var geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
  geo.setAttribute('iAttr', new THREE.InstancedBufferAttribute(iAttr, 4));
  geo.setAttribute('iRect', new THREE.InstancedBufferAttribute(iRect, 4));
  geo.setAttribute('iTint', new THREE.InstancedBufferAttribute(iTint, 3));
  geo.instanceCount = n;
  var img = M.map.image, lum = function (c) { return Math.max(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], 0.004); };
  var defs = {};
  if (o.near) defs.NEAR = 1;
  if (o.petal) defs.PETAL = 1;
  if (o.bells) defs.BELLS = 1;
  var mat = new THREE.ShaderMaterial({
    defines: defs,
    uniforms: {
      uTime: U.uTime, uWind: U.uWind, uGust: U.uGust, uWindDir: U.uWindDir,
      uSunDir: U.uSunDir, uSunCol: U.uSunCol, uAmbCol: U.uAmbCol, uFogCol: U.uFogCol,
      uFogDensity: U.uFogDensity, uHazeK: U.uHazeK, uShadow: U.uShadow, uShadowMap: U.uShadowMap, uShadowOrigin: U.uShadowOrigin, uShadowScale: U.uShadowScale,
      uSnow: U.uSnow, uCamPos: U.uCamPos, uSway: { value: o.sway }, uBury: { value: o.bury || 0.75 }, uFar: { value: new THREE.Vector2(o.far ? o.far[0] : 0, o.far ? o.far[1] : 1) },
      uMap: { value: M.map }, uLit: { value: M.lit }, uLit2: { value: M.lit2 },
      uTexel: { value: new THREE.Vector2(img.naturalWidth || img.width, img.naturalHeight || img.height) },
      uLeafK: { value: lum(M.sheet.leaf) > 0.004 ? o.k : 0 }, uLeafL: { value: lum(M.sheet.leaf) },
      uPetal: { value: new THREE.Color(o.petal || '#ffffff') }, uPetalL: { value: o.petal ? lum(M.sheet.petal[o.tile]) : 1 }
    },
    extensions: { derivatives: true },
    alphaToCoverage: true, side: THREE.DoubleSide,
    vertexShader: GLSL['plants.vert'], fragmentShader: GLSL['plants.frag']
  });
  var m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.userData.noTrim = !!o.noTrim;
  scene.add(m);
  if (!o.near) App.propMeshes.push(m);
  return m;
}

/* ---------- the sward ----------
   Grass as clumps of a scanned one, in place of single blades: a few thousand
   cards for what took tens of thousands of blades. Which places have it: plain
   grass; crops, lavender and reeds are still grown blade by blade. */
/* A moor is a mosaic: heather in cushions that run together, and between them
   bleached moor grass and the green of bilberry. heathAt says which stands at
   x,z (above 0, heather); the terrain shader's heathF is the same sum, so the
   ground goes on in the same patches past the last plant. */
function heathAt(P, x, z) {
  var p = (P.terrainSeed % 628) / 100;
  return Math.sin(x * 0.071 + 1.7 * Math.sin(z * 0.053 + p)) + Math.sin(z * 0.088 + 1.4 * Math.sin(x * 0.061 + 2 * p)) + 0.7 * Math.sin(x * 0.19 - z * 0.15 + p) + 0.45;
}
var MOOR_YEAR = {
  /* bells, heather seen from afar, moor grass, bilberry */
  summer: ['#b99cb4', '#75626b', '#85845f', '#5f6b43'],
  autumn: ['#9c8486', '#6d5b56', '#9a8a63', '#7a5f46'],
  winter: ['#84715c', '#65574a', '#a1946f', '#6a6748'],
  spring: ['#83775f', '#666149', '#8d8b61', '#66743f']
};
function moorYear(P) { return MOOR_YEAR[P.seasonKey] || MOOR_YEAR.summer; }
function buildHeath(scene, P, U, H, ok) {
  var M = P.coverStyle === 'heather' ? setMaps('heath') : null, G = M && setMaps('grass');
  if (!G) return null;
  var Y = moorYear(P);
  var lin = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
  var kinds = [
    { M: M, want: P.coverCount * Q().grassMul / 15, h: 1.5, a: lin(P.seasonKey === 'winter' ? '#584a30' : '#4f5a2e'), b: lin('#6d6a3a'), o: { sway: 0.2, k: 0.7, petal: Y[0], tile: 0, bells: true } },
    { M: G, want: P.coverCount * Q().grassMul / 22, h: 1.35, a: lin(Y[2]), b: lin(Y[3]), o: { sway: 0.5, k: 0.9 } }
  ];
  return kinds.map(function (K, ki) {
    /* a stream each: how many there are goes by the tier */
    var HR = RNG(P.base + '/build/heath/' + ki + (P.nonce ? '/' + P.nonce : ''));
    var want = Math.round(K.want), n = 0, guard = 0, reach = 38, tiles = K.M.sheet.tiles, c = new THREE.Color();
    var iPos = new Float32Array(want * 3), iAttr = new Float32Array(want * 4), iRect = new Float32Array(want * 4), iTint = new Float32Array(want * 3);
    while (n < want && guard < want * 10) {
      guard++;
      var a = HR.range(-1.25, 1.25), r = 1.5 + Math.pow(HR.f(), 1.4) * reach, x = Math.sin(a) * r, z = -Math.cos(a) * r;
      var u = HR.f(), v = HR.f(), w = HR.f(), t = HR.f(), f = heathAt(P, x, z) + (u - 0.5) * 0.7, hm = ok(x, z);
      if (!hm || hm < 0.2 + 0.5 * w || (ki ? f > 0.1 : f < 0)) continue;
      /* a cushion is lower at the edge of its patch */
      var h = P.grassHeight * K.h * hm * (0.75 + 0.5 * v) * (ki ? 1 : 0.65 + 0.35 * smoothstep(0, 0.9, f));
      var tile = tiles[ki ? [2, 3, 5, 0, 2, 3][Math.floor(t * 6)] % tiles.length : Math.floor(t * tiles.length)];
      iPos[n * 3] = x; iPos[n * 3 + 1] = H(x, z) - h * (ki ? 0.10 : 0.22); iPos[n * 3 + 2] = z;
      iAttr[n * 4] = h; iAttr[n * 4 + 1] = tile[4] * (ki ? clamp(0.8 / Math.max(h * tile[4], 0.05), 0.5, 1.2) : 1.15) * (w < 0.5 ? -1 : 1); iAttr[n * 4 + 2] = x * 1.1 + z * 0.9 + v * 2; iAttr[n * 4 + 3] = 1;
      iRect.set(tile.slice(0, 4), n * 4);
      c.copy(K.a).lerp(K.b, ki ? smoothstep(-0.9, -1.6, f) * 0.8 : v).multiplyScalar(0.85 + 0.3 * w);
      iTint[n * 3] = c.r; iTint[n * 3 + 1] = c.g; iTint[n * 3 + 2] = c.b;
      n++;
    }
    K.o.near = true; K.o.bury = 1; K.o.far = [reach * 0.62, reach]; K.o.bands = 2;
    return n ? plantMesh(scene, U, K.M, n, iPos, iAttr, iRect, iTint, K.o) : null;
  });
}
function turfed(P) {
  return !!(P.coverCount && (P.coverStyle || 'grass') === 'grass' && !P.crop && (!P.rowSpacing || P.biome.flowers === 'dense'));
}
function buildTurf(scene, P, U, H, ok) {
  var M = turfed(P) ? setMaps('grass') : null;
  if (!M) return null;
  var TR = RNG(P.base + '/build/turf' + (P.nonce ? '/' + P.nonce : ''));
  var want = Math.round(P.coverCount * Q().grassMul / (P.biome.flowers === 'dense' ? 9 : 5)), n = 0, guard = 0;
  var iPos = new Float32Array(want * 3), iAttr = new Float32Array(want * 4), iRect = new Float32Array(want * 4), iTint = new Float32Array(want * 3);
  var lin = function (h) { return new THREE.Color(h).convertSRGBToLinear(); };
  var base = lin(P.grass.cb || P.grass.base), tip = lin(P.grass.ct || P.grass.tip), dry = lin(P.grass.dry), c = new THREE.Color();
  var reach = P.coverRows ? 46 : 33, tiles = M.sheet.tiles, tall = P.grassHeight > 0.42;
  /* on a mown lawn (ok: 0.2) the scanned turf underneath is all there is to
     see; the long grass thins out toward its edge */
  while (n < want && guard < want * 8) {
    guard++;
    var a = TR.range(-1.25, 1.25), r = 1.3 + Math.pow(TR.f(), 1.45) * reach, x = Math.sin(a) * r, z = -Math.cos(a) * r;
    var thin = fbm2(x * 0.045 + 3.1, z * 0.045, P.terrainSeed + 5, 2), u = TR.f(), v = TR.f(), w = TR.f(), t = TR.f(), k = TR.f();
    var hm = ok(x, z);
    if (!hm || hm < 0.2 + 0.5 * w || thin < -0.48 && u < 0.8) continue;
    var h = P.grassHeight * hm * (0.75 + 0.35 * (fbm2(x * 0.05, z * 0.05, P.terrainSeed + 9, 2) * 0.5 + 0.5)) * (0.8 + 0.5 * v);
    /* long grass stands in arching tussocks, short grass in low sods */
    var tile = tiles[(tall ? [2, 3, 5, 1][Math.floor(t * 4)] : [0, 1, 4, 0, 1, 2][Math.floor(t * 6)]) % tiles.length];
    var wide = tile[4] * clamp(0.8 / Math.max(h * tile[4], 0.05), 0.5, 1.2);
    iPos[n * 3] = x; iPos[n * 3 + 1] = H(x, z) - h * 0.10; iPos[n * 3 + 2] = z;
    iAttr[n * 4] = h; iAttr[n * 4 + 1] = wide * (w < 0.5 ? -1 : 1); iAttr[n * 4 + 2] = x * 1.1 + z * 0.9 + k * 2; iAttr[n * 4 + 3] = 1;
    iRect.set(tile.slice(0, 4), n * 4);
    var dryF = clamp(smoothstep(-0.15, 0.65, fbm2(x * 0.03, z * 0.03, P.terrainSeed + 31, 3)) * 0.7 + (k - 0.5) * 0.3, 0, 1);
    c.copy(base).lerp(tip, 0.6 + 0.4 * (v - 0.5)).lerp(dry, dryF * 0.6).multiplyScalar(0.85 + 0.3 * w);
    iTint[n * 3] = c.r; iTint[n * 3 + 1] = c.g; iTint[n * 3 + 2] = c.b;
    n++;
  }
  if (!n) return null;
  return plantMesh(scene, U, M, n, iPos, iAttr, iRect, iTint, { near: true, sway: 0.45, k: 0.86, far: [reach * 0.62, reach], bands: 2 });
}

/* Which clump stands for a flower; its petals take the flower's own colour. */
var FLORA = { daisies: 0, 'ox-eye': 0, poppies: 1, buttercups: 2, cornflowers: 3, 'wild lupin': 3, 'red campion': 4, clover: 5, yarrow: 3 };
function plantFlowers(scene, P, U, sp, n, iPos, iAttr) {
  var M = setMaps('flora');
  if (!M || !n || !M.sheet.tiles[FLORA[sp.name] || 0]) return null;
  /* each picture is a clump of several, so a fifth as many of them; in a field
     of flowers they stand clear of the grass and close together */
  var dense = P.biome.flowers === 'dense';
  var FR = RNG(P.base + '/build/flora/' + sp.name + (P.nonce ? '/' + P.nonce : ''));
  var m = Math.max(1, Math.round(n / (dense ? 3 : 5) * Math.min(1, 0.4 + 0.6 * Q().grassMul))), ti = FLORA[sp.name] || 0, tile = M.sheet.tiles[ti];
  var pos = iPos.slice(0, m * 3), attr = new Float32Array(m * 4), rect = new Float32Array(m * 4), tint = new Float32Array(m * 3);
  var g = new THREE.Color(P.grass.cb || P.grass.base).convertSRGBToLinear();
  for (var i = 0; i < m; i++) {
    var h = Math.max(Math.min(tile[5], 0.4) * FR.range(0.9, 1.35) * (P.flowerScale || 1), P.grassHeight * (dense ? 1.15 : 0.85));
    attr[i * 4] = h; attr[i * 4 + 1] = tile[4] * FR.range(0.8, 1.05) * (FR.f() < 0.5 ? -1 : 1);
    attr[i * 4 + 2] = iAttr[i * 3 + 1]; attr[i * 4 + 3] = iAttr[i * 3 + 2];
    pos[i * 3 + 1] -= h * 0.04;
    rect.set(tile.slice(0, 4), i * 4);
    var v = FR.range(0.85, 1.15); tint[i * 3] = g.r * v; tint[i * 3 + 1] = g.g * v; tint[i * 3 + 2] = g.b * v;
  }
  return plantMesh(scene, U, M, m, pos, attr, rect, tint, { near: true, sway: 0.4, k: 0.4, far: dense ? [30, 40] : [24, 36], petal: sp.petal, tile: ti, bands: 2 });
}

/* ---------- ferns ----------
   Round the feet of the trees in damp woods, thickest close to a trunk. */
var FERNY = { autumn: 1, cascade: 1, fjord: 0.6, bridge: 0.6, river: 0.4 };
function buildFerns(scene, P, U, H) {
  var k = FERNY[P.biomeKey], trees = App._trees || [], M = k && !leafless(P) ? setMaps('fern') : null;
  if (!M) return;
  var FR = RNG(P.base + '/build/ferns' + (P.nonce ? '/' + P.nonce : '')), near = trees.filter(function (t) { return t[0] * t[0] + t[2] * t[2] < 3600; });
  if (!near.length) return;
  var want = Math.round(Math.min(near.length * 9, 260) * k), pos = [], attr = [], rect = [], tint = [], tiles = M.sheet.tiles;
  var c1 = new THREE.Color(P.seasonKey === 'autumn' || P.biome.autumn ? '#8a7a35' : '#47602c').convertSRGBToLinear(), c2 = new THREE.Color(P.seasonKey === 'autumn' ? '#a8702c' : '#6c8440').convertSRGBToLinear(), c = new THREE.Color();
  for (var i = 0; i < want * 3 && pos.length < want * 3; i++) {
    var t = near[Math.floor(FR.f() * near.length)], a = FR.range(0, 6.283), r = 0.7 + Math.abs(FR.gauss()) * 2.6, s = FR.range(0.35, 0.75), u = FR.f(), v = FR.f();
    var x = t[0] + Math.cos(a) * r, z = t[2] + Math.sin(a) * r;
    if (z > -2.5 || !plantable(P, H, x, z, 0.8)) continue;
    var tile = tiles[u < 0.5 ? 0 : 1 % tiles.length];
    pos.push(x, H(x, z) - s * 0.08, z); attr.push(s, tile[4] * (v < 0.5 ? -1 : 1), a, 1); rect.push(tile[0], tile[1], tile[2], tile[3]);
    c.copy(c1).lerp(c2, v); tint.push(c.r, c.g, c.b);
  }
  if (pos.length) plantMesh(scene, U, M, pos.length / 3, new Float32Array(pos), new Float32Array(attr), new Float32Array(rect), new Float32Array(tint), { near: true, sway: 0.3, k: 0.7, far: [48, 62], bands: 2 });
}
