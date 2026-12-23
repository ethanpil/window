/* ---------- roofs, for the view down from a tower ----------
   Seen from above, roofs are most of what there is, and they were flat lids. */
function buildRoofs(scene, P, R, U, items) {
  var B = { pos: [], nor: [], idx: [], rib: [] };
  pushCyl(B, 0, 0, 0, 0.5, 0.47, 1.0, 20);            /* a timber water tank, hooped, under a cone */
  for (var hp0 = 0; hp0 < 5; hp0++) pushCyl(B, 0, 0.08 + hp0 * 0.19 * (0.8 + hp0 * 0.05), 0, 0.512 - 0.006 * hp0, 0.51 - 0.006 * hp0, 0.022, 20);
  pushCone(B, 0, 0.99, 0, 0.55, 0.30, 20);
  pushBox(B, 0, -0.04, 0, 0.44, 0.04, 0.44, 0);
  for (var l = 0; l < 4; l++) {
    var la = l * 1.5708 + 0.785, tie = Math.atan2(0.9, 0.55);
    pushBox(B, Math.cos(la) * 0.39, -0.58, Math.sin(la) * 0.39, 0.03, 0.53, 0.03, 0);
    var lm = l * 1.5708, ln = Math.sqrt(0.9 * 0.9 + 0.55 * 0.55) * 0.5;
    for (var tq = -1; tq <= 1; tq += 2) pushBox(B, Math.cos(lm) * 0.276, -0.58, Math.sin(lm) * 0.276, ln, 0.012, 0.012, lm + 1.5708, tie * tq);
  }
  var tank = finishGeo(B);
  /* plant on the roof: a housing on a kerb, its louvred sides sunk behind
     corner posts, a lid, and fans in drums along the top */
  var C = { pos: [], nor: [], idx: [], rib: [] };
  pushBox(C, 0, 0.03, 0, 0.5, 0.03, 0.5, 0);
  pushBox(C, 0, 0.47, 0, 0.47, 0.43, 0.47, 0);
  for (l = 0; l < 4; l++) pushBox(C, (l & 1 ? 1 : -1) * 0.475, 0.47, (l & 2 ? 1 : -1) * 0.475, 0.022, 0.43, 0.022, 0);
  for (l = 0; l < 6; l++) pushBox(C, 0, 0.16 + l * 0.12, 0, 0.482, 0.022, 0.482, 0);
  pushBox(C, 0, 0.905, 0, 0.50, 0.018, 0.50, 0);
  var trimC = [C.rib.length];
  for (l = -1; l <= 1; l += 2) { pushCyl(C, l * 0.23, 0.92, 0, 0.17, 0.18, 0.08, 16); pushCyl(C, l * 0.23, 0.985, 0, 0.16, 0.0, 0.0005, 16); }
  trimC.push(C.rib.length);
  for (l = 0; l < C.rib.length; l++) C.rib[l] = l >= trimC[0] ? 1 : 0;
  var hut = finishGeo(C);
  var D = { pos: [], nor: [], idx: [], rib: [] };
  pushCyl(D, 0, 0, 0, 0.022, 0.010, 1.0, 8);          /* an aerial: a mast, its dipoles, a dish and stays */
  for (l = 0; l < 5; l++) pushBox(D, 0, 0.55 + l * 0.09, 0, 0.006, 0.006, 0.13 - l * 0.014, l * 1.5708);
  pushCyl(D, 0.05, 0.40, 0, 0.05, 0.05, 0.09, 10);
  for (l = 0; l < 3; l++) { var ga = l * 2.0944, gl = Math.sqrt(0.6 * 0.6 + 0.22 * 0.22) * 0.5; pushBox(D, Math.cos(ga) * 0.11, 0.30, Math.sin(ga) * 0.11, gl, 0.0025, 0.0025, ga, -Math.atan2(0.6, 0.22)); }
  var mast = finishGeo(D);
  var E = { pos: [], nor: [], idx: [], rib: [] };
  pushCyl(E, 0, 0, 0, 0.5, 0.44, 0.10, 20); pushCyl(E, 0, 0.10, 0, 0.36, 0.30, 0.12, 20); pushCyl(E, 0, 0.22, 0, 0.20, 0.10, 0.22, 20);      /* a spire stepped up from its drums */
  pushCyl(E, 0, 0.44, 0, 0.05, 0.035, 0.28, 10); pushCyl(E, 0, 0.72, 0, 0.018, 0.006, 0.28, 6);
  var spireG = finishGeo(E);

  /* further off than FAR metres the same things in a few faces each */
  var FAR = 170, Bf = { pos: [], nor: [], idx: [], rib: [] }, Cf = { pos: [], nor: [], idx: [], rib: [] };
  pushCyl(Bf, 0, 0, 0, 0.5, 0.47, 1.0, 10); pushCone(Bf, 0, 0.99, 0, 0.55, 0.30, 10);
  for (l = 0; l < 4; l++) pushBox(Bf, Math.cos(l * 1.5708 + 0.785) * 0.39, -0.58, Math.sin(l * 1.5708 + 0.785) * 0.39, 0.035, 0.53, 0.035, 0);
  pushBox(Cf, 0, 0.45, 0, 0.48, 0.45, 0.48, 0); pushBox(Cf, 0, 0.91, 0, 0.50, 0.02, 0.50, 0);
  for (l = 0; l < Cf.rib.length; l++) Cf.rib[l] = 0;
  var tankF = finishGeo(Bf), hutF = finishGeo(Cf);
  var tanks = [], huts = [], masts = [], spires = [];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var top = it[1] + it[3] * it[5];                  /* base + width * (height/width) */
    var w = it[3] * 0.5;
    var d = Math.sqrt(it[0] * it[0] + it[2] * it[2]);
    /* a crown carries its spire and nothing else; its height comes from the
       building's own seed so the builder stream is not drawn from */
    if (it.spire) { spires.push([it[0], top, it[2], it.spire * 1.1, it[4], 2.5 + 3 * ((it[7] * 7.31) % 1), 1]); continue; }
    if (d > 700) continue;
    var r = R.f();
    /* placed in the building's own frame, turned with it, and kept inside
       the roof's edge: offsets in world x and z put plant rooms in mid-air
       off the corner of a turned tower */
    var hw = w, hd = it[3] * it[6] * 0.5, rc = Math.cos(it[4]), rs = Math.sin(it[4]);
    var onRoof = function (fx, fz, rx, rz) {
      var lx = fx * Math.max(hw - rx, 0), lz = fz * Math.max(hd - rz, 0);
      return [it[0] + lx * rc - lz * rs, it[2] + lx * rs + lz * rc];
    };
    var fx1 = R.range(-0.8, 0.8), fz1 = R.range(-0.8, 0.8), tr = R.range(0, 6.283);
    var ts = Math.min(R.range(2.6, 4.6), hw * 0.8, hd * 0.8);
    /* the tank stands on its legs, which reach 1.1 of its size below it */
    var tp = onRoof(fx1, fz1, ts * 0.55, ts * 0.55);
    if (r < 0.30) tanks.push([tp[0], top + ts * 1.1, tp[1], ts, tr, 1, 1]);
    var fx2 = R.range(-1, 1), fz2 = R.range(-1, 1), hsy2 = R.range(0.5, 1.0);
    var hs2 = Math.min(R.range(3, 7), hw * 1.6), hsz2 = Math.min(R.range(0.7, 1.4), hd * 1.6 / hs2);
    var hp = onRoof(fx2, fz2, hs2 * 0.5, hs2 * hsz2 * 0.5);
    if (r > 0.25 && r < 0.75) huts.push([hp[0], top, hp[1], hs2, it[4], hsy2, hsz2]);
    var mp = onRoof(R.range(-0.9, 0.9), R.range(-0.9, 0.9), 0.5, 0.5), ms = R.range(4, 11), mr = R.range(0, 6.283);
    if (r > 0.7) masts.push([mp[0], top, mp[1], ms, mr, 1, 1]);
    /* air-handling units and condensers, a few to a roof */
    var nac = R.int(0, 4);
    for (var q = 0; q < 4; q++) {
      var as = R.range(1.4, 3.2), asz = R.range(0.6, 1.6), ap = onRoof(R.range(-1, 1), R.range(-1, 1), as * 0.5, as * asz * 0.5);
      if (q < nac && as < hw * 1.5 && as * asz < hd * 1.5) huts.push([ap[0], top, ap[1], as, it[4], R.range(0.35, 0.6), asz]);
    }
  }
  var mt = solidMat(U, '#8a7a62', { rib: 0, grain: 1, spines: 0, barkN: 20, barkPlate: 6 });
  var mh = solidMat(U, '#8b8c8a', { rib: 0, grain: 0, spines: 0, body2: '#4a4c4d', twoTone: 1 });
  var mm = solidMat(U, '#6f7276', { rib: 0, grain: 0, spines: 0 });
  var isNear = function (t) { return t[0] * t[0] + t[2] * t[2] < FAR * FAR; }, isFar = function (t) { return !isNear(t); };
  [[tank, tanks.filter(isNear), mt], [tankF, tanks.filter(isFar), mt], [hut, huts.filter(isNear), mh], [hutF, huts.filter(isFar), mh]].forEach(function (g) {
    if (g[1].length) instanceSolid(scene, g[0], g[1], g[2]); else g[0].dispose();
  });
  if (masts.length) instanceSolid(scene, mast, masts, mm);
  if (spires.length) instanceSolid(scene, spireG, spires, solidMat(U, '#8d9296', { rib: 0, grain: 0, spines: 0, aoH: 0 }));
}

/* ---------- ridges stacked into the distance ----------
   Real distance comes in layers, each paler and bluer than the one in front.
   A single fading noise field cannot do that; these can. */
function buildRidges(scene, P, R, U) {
  if (P.biomeKey === 'penthouse') return;
  /* dry country weathers into mesas and buttes: flat caps, steep sides,
     scree spreading at the foot */
  var mesa = P.biome.dryAir && P.biome.ground === 'sand';
  var snowy = !mesa && (P.seasonKey === 'winter' || P.biomeKey === 'alpine' || P.biomeKey === 'fjord' || P.biomeKey === 'tundra');
  var high = /^(alpine|fjord|cascade|bridge)$/.test(P.biomeKey);
  var seed = R.int(1, 9999), H = 2600 * R.range(0.045, 0.085) * (high ? 1.5 : (mesa ? 0.8 : 1)), rough = R.range(0.55, 1.0);
  /* A strip of country beyond the terrain's own relief (it reaches 2400 m) and
     inside the sky (3000 m), a fan round the window: real ground, with spurs
     and gullies for the sun to find, drawn small and near for hills that are
     large and far. The haze between one range and the next is by its depth. */
  var NA = [220, 320, 440, 560][App.qTier] || 320, NR = [22, 30, 40, 48][App.qTier] || 30, A = 1.18, r0 = 2430, r1 = 2930;
  var pos = new Float32Array((NA + 1) * (NR + 1) * 3), t01 = new Float32Array((NA + 1) * (NR + 1)), idx = [];
  /* ridged noise in which a slope is only as rough as the ridge above it:
     sharp crests, smooth valley sides */
  var relief = function (x, z) {
    var wx = x + 160 * fbm2(x * 0.0011, z * 0.0011, seed + 3, 2), wz = z + 160 * fbm2(x * 0.0011 + 9.2, z * 0.0011, seed + 4, 2);
    var sum = 0, amp = 0.62, w = 1, f = 0.00125;
    for (var o = 0; o < 6; o++) {
      var n = 1 - Math.min(1, Math.abs(fbm2(wx * f, wz * f, seed + 11 * o, 1)) * 1.7);
      n = n * n * w;
      w = clamp(n * 1.9, 0, 1);
      sum += n * amp; amp *= 0.5 * rough + 0.10; f *= 2.07;
    }
    return sum;
  };
  for (var j = 0, k = 0; j <= NR; j++) {
    /* the strip's own width is stretched to a range forty kilometres deep */
    var t = j / NR, r = lerp(r0, r1, t);
    for (var i = 0; i <= NA; i++, k++) {
      var a = lerp(-A, A, i / NA), x = Math.sin(a) * r, z = -Math.cos(a) * r;
      var sx = a * 2600, sz = t * 2600;
      /* where the country stands high and where it is only downs */
      var lift = smoothstep(-0.55, 0.65, fbm2(sx * 0.00042, sz * 0.0006 + 3.7, seed + 90, 2));
      var y = relief(sx, sz) * (0.25 + 0.95 * lift) * lerp(0.42, 1.12, t);
      if (mesa) {
        var u = y * 4.2, fl = Math.floor(u), fr = u - fl;
        y = lerp(y, (fl + 0.86 * smoothstep(0.62, 0.90, fr) + 0.14 * Math.min(fr, 0.62) / 0.62) / 4.2, 0.92);
      }
      pos[k * 3] = x; pos[k * 3 + 1] = y * H * smoothstep(0, 0.10, t + 0.02) - H * 0.10; pos[k * 3 + 2] = z;
      t01[k] = t;
      if (i < NA && j < NR) { var q = NA + 1; idx.push(k, k + 1, k + q + 1, k, k + q + 1, k + q); }
    }
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aFar', new THREE.BufferAttribute(t01, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  var wood = mesa ? P.rockCol : (/^(tundra|moor|saltflat)$/.test(P.biomeKey) ? P.grass.dry : '#33402a');
  var mat = new THREE.ShaderMaterial({
    uniforms: {
      uFogCol: U.uFogCol, uSunCol: U.uSunCol, uSunDir: U.uSunDir, uAmbCol: U.uAmbCol, uHazeK: U.uHazeK, uShadow: U.uShadow,
      uHeight: { value: H }, uSnow: U.uSnow,
      uSnowCap: { value: snowy ? 0.42 : (high ? 0.78 : 9.0) },
      uWood: { value: new THREE.Color(wood) }, uCrag: { value: new THREE.Color(P.rockCol) }, uOpen: { value: new THREE.Color(mesa ? P.rockCol : (P.grass.cb || P.grass.base)) }
    },
    side: THREE.DoubleSide,
    vertexShader: GLSL['ridges.vert'],
    fragmentShader: GLSL['ridges.frag']
  });
  var m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 890;                    /* behind the land, in front of the sky */
  scene.add(m);
  App.propMeshes.push(m);
}
