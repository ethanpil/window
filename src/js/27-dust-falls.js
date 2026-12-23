/* ---------- dust drifting low over the ground ----------
   Tumbleweeds read as comedy props. Sheets of blown dust are what actually
   moves in a desert, and they move slowly. */
function buildDust(scene, P, R, U, H) {
  if (!P.dust) return;
  var COUNT = P.dust;
  var quad = new THREE.PlaneGeometry(1, 1);
  var geo = new THREE.InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  var iPos = new Float32Array(COUNT * 3);
  var iAttr = new Float32Array(COUNT * 4);
  for (var i = 0; i < COUNT; i++) {
    var a = R.range(-1.0, 1.0), rr = R.range(18, 130);
    var x = Math.sin(a) * rr, z = -Math.cos(a) * rr;
    iPos[i * 3] = x; iPos[i * 3 + 1] = H(x, z); iPos[i * 3 + 2] = z;
    iAttr[i * 4] = R.range(9, 30);            /* width */
    iAttr[i * 4 + 1] = R.range(1.4, 4.2);     /* height */
    iAttr[i * 4 + 2] = R.range(0, 200);       /* phase */
    iAttr[i * 4 + 3] = R.range(0.5, 1.2);     /* speed */
  }
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(iPos, 3));
  geo.setAttribute('iAttr', new THREE.InstancedBufferAttribute(iAttr, 4));
  geo.instanceCount = COUNT;
  var mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime, uWind: U.uWind, uGust: U.uGust, uWindDir: U.uWindDir,
      uFogCol: U.uFogCol, uFogDensity: U.uFogDensity, uHazeK: U.uHazeK, uCamPos: U.uCamPos,
      uAmbCol: U.uAmbCol, uSunCol: U.uSunCol, uSunDir: U.uSunDir,
      uMap: { value: makeCloudTexture(R.int(1, 99999)) }
    },
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: GLSL['dust.vert'],
    fragmentShader: GLSL['dust.frag']
  });
  mat.uniforms.uFogCol = U.uFogCol;
  var m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 2;
  scene.add(m);
  App.dust = m;
}

/* ---------- waterfalls on the steep ground ---------- */
function buildFalls(scene, P, R, U, H) {
  if (!P.falls) return;
  /* the steepest places in view, well apart */
  var FR = RNG(P.base + '/build/falls' + (P.nonce ? '/' + P.nonce : '')), found = [], picks = [];
  for (var g0 = 0; g0 < 1200; g0++) {
    var flim = featureHalfAngle(P) * 0.92;
    var a = FR.range(-flim, flim), rr = FR.range(90, 360);
    var x = Math.sin(a) * rr, z = -Math.cos(a) * rr;
    var top = H(x, z);
    if (P.waterY != null && top < P.waterY + 12) continue;
    /* look downhill toward the viewer: a fall needs a real drop */
    var stepX = -x / rr * 26, stepZ = -z / rr * 26;
    var drop = top - H(x + stepX, z + stepZ);
    if (drop < 17) continue;
    found.push([x, z, top, drop, stepX, stepZ]);
  }
  found.sort(function (p, q) { return q[3] - p[3]; });
  /* Each fall is a ribbon laid down the rock from its lip, a little proud of
     it. It goes the way water goes: over the lowest place near by, then down
     the steepest way, its turns eased so that it swings into a gully rather
     than jerking from side to side, for as long as the ground keeps dropping
     steeply (a ledge or two on the way will not stop it). */
  var trace = function (x0, z0) {
    var l0 = Math.sqrt(x0 * x0 + z0 * z0) || 1, wx = -x0 / l0, wz = -z0 / l0, px = x0, pz = z0, q;
    for (q = -6; q <= 6; q++) { var qx = x0 - wz * q * 2.5, qz = z0 + wx * q * 2.5; if (H(qx, qz) < H(px, pz)) { px = qx; pz = qz; } }
    var h = H(px, pz), top = h, line = [[px, h + 1.2, pz]], easy = 0;
    for (var n = 0; n < 90 && top - h < 180; n++) {
      var gx = H(px - 2, pz) - H(px + 2, pz), gz = H(px, pz - 2) - H(px, pz + 2), gl = Math.sqrt(gx * gx + gz * gz);
      if (gl > 0.4) {
        wx = wx * 0.55 + gx / gl * 0.45; wz = wz * 0.55 + gz / gl * 0.45;
        var wl = Math.sqrt(wx * wx + wz * wz) || 1; wx /= wl; wz /= wl;
      }
      px += wx * 2; pz += wz * 2;
      var h1 = H(px, pz);
      if (P.waterY != null && h1 < P.waterY + 0.3) { line.push([px, Math.max(h1, P.waterY) + 0.6, pz]); easy = 0; break; }
      easy = h - h1 < 1.5 ? easy + 1 : 0;
      line.push([px, h1 + 1.2, pz]); h = h1;
      if (easy > 3) break;
    }
    line.length -= Math.min(easy, line.length - 1);
    return line;
  };
  for (var fi = 0; fi < Math.min(found.length, 80) && picks.length < P.falls; fi++) {
    var f = found[fi], line0 = trace(f[0], f[1]), lip = line0[0], end = line0[line0.length - 1];
    /* a real drop, seen from the window: steep over all, and clear of the others */
    if (lip[1] - end[1] < 18 || lip[1] - end[1] < 0.8 * Math.sqrt((lip[0] - end[0]) * (lip[0] - end[0]) + (lip[2] - end[2]) * (lip[2] - end[2]))) continue;
    if (picks.some(function (p) { return Math.abs(p.line[0][0] - lip[0]) + Math.abs(p.line[0][2] - lip[2]) < 70; })) continue;
    picks.push({ line: line0, w: FR.range(2.2, 4.8) });
    App._features.push(['waterfall', lip[0], lip[2]]);
  }
  if (!picks.length) return;
  var pos = [], side = [], along = [], seeds = [], wids = [], lens = [], idx = [];
  var seedsR = [];
  for (var i = 0; i < picks.length; i++) seedsR.push(FR.range(0, 6.283));
  for (i = 0; i < picks.length; i++) {
    var line = picks[i].line, wd = picks[i].w, mid = line[line.length >> 1], ul = Math.sqrt(mid[0] * mid[0] + mid[2] * mid[2]) || 1, ux = -mid[0] / ul, uz = -mid[2] / ul;
    var fallDrop = line[0][1] - line[line.length - 1][1];
    var start = pos.length / 3;
    /* the edges are set out here, across the line of sight from the window,
       and each sits on the ground under it: set out in the shader at the
       middle's height, they went into any wall that curved round the fall */
    var rx = -uz, rz = ux;
    for (var k = 0; k < line.length; k++) {
      var dnk = k / (line.length - 1), hw = 0.5 * wd * (1 + dnk * 0.5 + smoothstep(0.82, 1.0, dnk) * 1.6);
      /* across the way it runs */
      var la = line[Math.max(k - 1, 0)], lb = line[Math.min(k + 1, line.length - 1)], ld = Math.sqrt((lb[0] - la[0]) * (lb[0] - la[0]) + (lb[2] - la[2]) * (lb[2] - la[2])) || 1;
      rx = -(lb[2] - la[2]) / ld; rz = (lb[0] - la[0]) / ld;
      if (rx * -uz + rz * ux < 0.35) { rx = -uz; rz = ux; }
      for (var e = -1; e <= 1; e += 2) {
        var ex = line[k][0] + rx * e * hw, ez = line[k][2] + rz * e * hw;
        pos.push(ex, Math.max(line[k][1] - 0.6, H(ex, ez) + 0.6), ez);
        side.push(e); along.push(k / (line.length - 1));
        seeds.push(seedsR[i]); wids.push(wd); lens.push(Math.max(fallDrop, 10));
      }
      if (k < line.length - 1) {
        var o = start + k * 2;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      }
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  geo.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  geo.setAttribute('aWidth', new THREE.Float32BufferAttribute(wids, 1));
  geo.setAttribute('aLen', new THREE.Float32BufferAttribute(lens, 1));
  geo.setIndex(idx);
  var threads = Assets.tex(fxKey('falls'), { repeat: true });
  var mat = new THREE.ShaderMaterial({
    defines: threads ? { FALLS: 1 } : {},
    uniforms: {
      uMap: { value: threads },
      uTime: U.uTime, uFogCol: U.uFogCol,
      uFogDensity: U.uFogDensity, uHazeK: U.uHazeK, uAmbCol: U.uAmbCol, uSunCol: U.uSunCol, uSunDir: U.uSunDir
    },
    extensions: { derivatives: true },
    /* it rides clear of the rock, edges and all; a nudge toward the eye in
       depth keeps the face it lies on from cutting it into bands far off */
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: GLSL['falls.vert'],
    fragmentShader: GLSL['falls.frag']
  });
  mat.uniforms.uFogCol = U.uFogCol;
  var m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 1;
  scene.add(m);
  App.falls = m;
}


