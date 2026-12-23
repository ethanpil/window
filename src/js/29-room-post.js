/* ---------- the room, the window ---------- */
function openingPoints(P, e, cw) {
  var w = P.win.w, h = P.win.h, cy = P.win.cy;
  var arch = P.win.arch;
  var x0 = -w / 2 - e, x1 = w / 2 + e;
  var y0 = cy - h / 2 - e, y1 = cy + h / 2 + e;
  var r = w / 2 + e;
  var springY = cy + h / 2 - w / 2;
  var pts = [];
  pts.push(new THREE.Vector2(x0, y0));
  if (arch) {
    pts.push(new THREE.Vector2(x0, springY));
    var seg = 26;
    for (var i = 0; i <= seg; i++) {
      var a = Math.PI - Math.PI * (i / seg);
      pts.push(new THREE.Vector2(Math.cos(a) * r, springY + Math.sin(a) * r));
    }
  } else {
    pts.push(new THREE.Vector2(x0, y1));
    pts.push(new THREE.Vector2(x1, y1));
  }
  pts.push(new THREE.Vector2(x1, y0));
  if (!cw) pts.reverse();
  return pts;
}

/* A moulding carried round the opening: prof is its section, [out from the
   opening, z] points in order; smooth: points whose two faces run into one
   another. The grain (uv.x, metres) runs along it. */
function mouldGeo(P, prof, smooth) {
  var rings = prof.map(function (q) { return openingPoints(P, q[0], true); }), n = rings[0].length;
  var pos = [], nor = [], uv = [], i, j, k, along = 0, across = [0];
  var mid = rings[0], side = [], face = [];
  for (j = 0; j < n; j++) {        /* which way is out, for each side of the opening */
    var A = mid[j], B = mid[(j + 1) % n], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    side.push([-dy / l, dx / l, l]);
  }
  for (i = 0; i + 1 < prof.length; i++) {
    var de = prof[i + 1][0] - prof[i][0], dz = prof[i + 1][1] - prof[i][1], m = Math.hypot(de, dz) || 1;
    face.push([-dz / m, de / m]); across.push(across[i] + m);
  }
  var at = function (i, end) {     /* the section's own normal at an end of a face */
    var f = face[i], g = face[end ? i + 1 : i - 1];
    if (!g || !smooth || smooth.indexOf(end ? i + 1 : i) < 0) return f;
    var x = f[0] + g[0], z = f[1] + g[1], l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };
  var lane = 0;
  for (j = 0; j < n; j++) {
    var s0 = side[j], sp = side[(j + n - 1) % n], sn = side[(j + 1) % n];
    var bend = function (q) { return s0[0] * q[0] + s0[1] * q[1] > 0.9 ? [(s0[0] + q[0]) / 2, (s0[1] + q[1]) / 2] : s0; };   /* an arch is round */
    var n0 = bend(sp), n1 = bend(sn), jn = (j + 1) % n;
    if (s0[0] * sp[0] + s0[1] * sp[1] < 0.9) lane += 0.37;            /* round a corner, another board */
    for (i = 0; i < face.length; i++) {
      var c = [[i, j, n0, 0], [i, jn, n1, 0], [i + 1, jn, n1, 1], [i, j, n0, 0], [i + 1, jn, n1, 1], [i + 1, j, n0, 1]];
      for (k = 0; k < 6; k++) {
        var v = c[k], r = rings[v[0]][v[1]], h = at(i, v[3]);
        pos.push(r.x, r.y, prof[v[0]][1]);
        nor.push(v[2][0] * h[0], v[2][1] * h[0], h[1]);
        uv.push(along + (v[1] === jn ? s0[2] : 0), across[v[0]] + lane);
      }
    }
    along += s0[2];
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/* a straight length of a section, [across, up] points in order, running along x and closed at its ends */
function lengthGeo(len, sec, off) {
  var pos = [], nor = [], uv = [], run = 0, n = sec.length;
  for (var i = 0; i + 1 < n; i++) {
    var a = sec[i], b = sec[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (c) {
      var q = c[1] ? b : a;
      pos.push((c[0] - 0.5) * len, q[0], q[1]); nor.push(0, -dy / l, dx / l); uv.push(c[0] * len + off, run + c[1] * l + off);
    });
    run += l;
  }
  for (var e = -1; e <= 1; e += 2) for (i = 1; i + 1 < n; i++) [0, i, i + 1].forEach(function (k) {
    pos.push(e * len / 2, sec[k][0], sec[k][1]); nor.push(e, 0, 0); uv.push(sec[k][1] + off, sec[k][0]);
  });
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
/* the scans indoors (assets/room) */
function roomKeys(P) {
  if (!MANIFEST.room || !P.win) return [];
  var s = App.qTier > 0 ? '' : '-s', k = [];
  ['plaster', finishScan(P.win.finish)].forEach(function (n) { k.push('room/' + n + s + '.webp', 'room/' + n + '-n' + s + '.webp'); });
  if (MANIFEST.plants && MANIFEST.plants.sill && sillThings(P).length) k = k.concat(plantKeys('sill'));
  return k;
}
function finishScan(fin) { return fin.type === 'wood' ? (fin.name === 'walnut' ? 'walnut' : 'oak') : 'paint'; }
function roomScan(name) {
  if (!MANIFEST.room || !MANIFEST.room[name]) return null;
  var s = App.qTier > 0 ? '' : '-s', a = Assets.tex('room/' + name + s + '.webp', { repeat: true }), b = Assets.tex('room/' + name + '-n' + s + '.webp', { repeat: true });
  return a && b ? { map: a, nor: b, m: MANIFEST.room[name].m } : null;
}

/* What stands on the sill: nothing, one thing or two, toward the ends of it,
   where they are company and not in the way. Tiles of plants/sill, in order. */
var SILL = ['plant', 'plant', 'plant', 'tea', 'cup', 'binoculars', 'cat', 'horse', 'lantern', 'vase', 'vase', 'can', 'candlestick', 'books', 'books', 'shell'];
function sillThings(P) {
  if (P._sill) return P._sill;
  var R = RNG(P.base + '/sill'), out = [], n = R.weighted([[0, 2], [1, 5], [2, 4]]), side = R.f() < 0.5 ? -1 : 1, had = {};
  for (var i = 0; i < n; i++) {
    var t = R.int(0, SILL.length - 1), at = R.range(0.60, 0.80), flip = R.f() < 0.5 ? -1 : 1, size = R.range(0.92, 1.08);
    if (had[SILL[t]]) t = (t + 5) % SILL.length;
    if (SILL[t] === 'books') flip = 1;          /* their titles would read backwards */
    had[SILL[t]] = 1;
    out.push({ tile: t, at: at * side, flip: flip, size: size });
    side = -side;
  }
  P._sill = out;
  return out;
}
function buildSill(g, P, y, z) {
  var list = sillThings(P), M = list.length ? setMaps('sill') : null;
  if (!M) return;
  var room = P.win.sillDepth + P.win.wallDepth * P.win.setback, w = P.win.w / 2;
  var quad = new THREE.PlaneGeometry(1, 1); quad.translate(0, 0.5, 0);
  var geo = new THREE.InstancedBufferGeometry(), n = list.length, a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4);
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  list.forEach(function (o, i) {
    var t = M.sheet.tiles[o.tile % M.sheet.tiles.length], h = t[5] * o.size, wide = h * t[4], half = wide / 2;
    var x = clamp(o.at * w, -w + half + 0.05, w - half - 0.05), zz = z + clamp(room * 0.48, 0.12, 0.26);
    a.set([x, y, zz, o.flip], i * 4); b.set([h, t[4], t[6] || 0.05, 0], i * 4); c.set(t.slice(0, 4), i * 4);
    App.roomU.uStand.value[i].set(x, zz, Math.min(half, 0.13), 1);
  });
  geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(a, 4));
  geo.setAttribute('iSize', new THREE.InstancedBufferAttribute(b, 4));
  geo.setAttribute('iRect', new THREE.InstancedBufferAttribute(c, 4));
  geo.instanceCount = n;
  var m = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: Object.assign({ uMap: { value: M.map }, uLit: { value: M.lit }, uLit2: { value: M.lit2 } }, App.roomU),
    vertexShader: GLSL['still.vert'], fragmentShader: GLSL['still.frag'], transparent: true, side: THREE.DoubleSide,
    extensions: { derivatives: true }, defines: App.hdr ? { HDR: 1 } : {}
  }));
  m.frustumCulled = false; m.renderOrder = 8;
  g.add(m);
}

function buildRoom(scene, P, U) {
  var R = RNG(P.base + '/room');
  var g = new THREE.Group();
  var w = P.win.w, h = P.win.h, cy = P.win.cy, W = P.win;
  var arch = W.arch;
  var springY = cy + h / 2 - w / 2;
  var wallW = 40, wallH = 26, zSash = -W.wallDepth * W.setback, sillY = cy - h / 2 + 0.006;      /* the sill lies on the masonry */
  var fin = W.finish, metal = fin.type === 'metal';

  /* one light for everything indoors (updateWeather sets it) */
  App.roomU = {
    uFill: { value: new THREE.Color(0x202020) }, uSkyL: { value: new THREE.Color(0x808080) }, uLandL: { value: new THREE.Color(0x404040) },
    uSunDir: U.uSunDir, uSunCol: U.uSunCol,
    uOpen: { value: new THREE.Vector4(-w / 2, sillY, w / 2, cy + h / 2) },
    uBars: { value: new THREE.Vector4(W.cols, W.rows, W.bar, W.frame + 0.012) },
    uPlane: { value: zSash }, uArch: { value: arch ? springY : 0 }, uEyeY: { value: cy },
    uStand: { value: [new THREE.Vector4(0, 9, 0.01, 0), new THREE.Vector4(0, 9, 0.01, 0), new THREE.Vector4(0, 9, 0.01, 0)] }
  };
  var roomMat = function (scan, plain, tint, o) {
    return new THREE.ShaderMaterial({
      uniforms: Object.assign({
        uMap: { value: scan ? scan.map : plain }, uNor: { value: scan ? scan.nor : null }, uPer: { value: scan ? scan.m : 0.5 },
        uTint: { value: new THREE.Color(tint).convertSRGBToLinear() }, uGloss: { value: o.gloss }, uMetal: { value: o.metal || 0 }, uBump: { value: o.bump }, uVary: { value: o.vary == null ? 1 : o.vary }
      }, App.roomU),
      vertexShader: GLSL['room.vert'], fragmentShader: GLSL['room.frag'], side: THREE.DoubleSide,
      extensions: { derivatives: true },
      defines: Object.assign(App.hdr ? { HDR: 1 } : {}, scan ? { SCAN: 1 } : {})
    });
  };
  var plaster = roomScan('plaster');
  var wallMat = roomMat(plaster, plaster ? null : makePlasterTexture(R), W.wallTint, { gloss: 0.05, bump: 0.8, vary: 0.45 });
  var own = roomScan(finishScan(fin));
  var frameMat = roomMat(own, own ? null : makeFinishTexture(fin, R), own ? fin.col : '#ffffff',
    { gloss: metal ? 0.62 : fin.type === 'wood' ? 0.45 : 0.55, metal: metal ? 0.6 : 0, bump: fin.type === 'wood' ? 0.7 : metal ? 0.12 : 0.35 });

  /* --- the wall, and the reveal cut through it --- */
  var shape = new THREE.Shape([
    new THREE.Vector2(-wallW / 2, cy - wallH / 2),
    new THREE.Vector2(wallW / 2, cy - wallH / 2),
    new THREE.Vector2(wallW / 2, cy + wallH / 2),
    new THREE.Vector2(-wallW / 2, cy + wallH / 2)
  ]);
  shape.holes.push(new THREE.Path(openingPoints(P, 0, true)));
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(shape), wallMat));
  g.add(new THREE.Mesh(mouldGeo(P, [[0, -W.wallDepth], [0, 0]]), wallMat));

  /* --- the architrave round it: a bead, a hollow, a flat, a back band. Steel gets a plain one --- */
  var c = W.casing, d = W.casingDepth, prof = metal
    ? [[0.004, -0.004], [0.004, d * 0.8], [0.008, d], [c - 0.004, d], [c, d * 0.8], [c, 0]]
    : [[0.004, -0.004], [0.004, d * 0.42], [0.007, d * 0.60], [0.014, d * 0.68], [0.021, d * 0.60], [0.024, d * 0.46],
       [c * 0.36, d * 0.50], [c * 0.44, d * 0.58], [c * 0.52, d * 0.78], [c * 0.58, d * 0.84],
       [c * 0.84, d * 0.84], [c * 0.86, d * 1.20], [c * 0.90, d * 1.32], [c * 0.96, d * 1.32], [c, d * 1.18], [c, 0]];
  g.add(new THREE.Mesh(mouldGeo(P, prof, metal ? [] : [2, 3, 4, 7, 8, 12, 13]), frameMat));

  /* --- sash frame, set back into the reveal --- */
  var sash = new THREE.Group(), f = W.frame, e0 = -0.012, sd = 0.055;
  /* hinged on one jamb, so opening it reads at a glance */
  sash.position.set(-w / 2, 0, zSash);
  var sashGeo = mouldGeo(P, metal
    ? [[e0, 0], [e0, sd], [e0 - f * 0.80, sd], [e0 - f * 0.86, sd - 0.004], [e0 - f * 0.86, sd * 0.4], [e0 - f, sd * 0.4], [e0 - f, 0]]
    : [[e0, 0], [e0, sd - 0.003], [e0 - 0.003, sd], [e0 - f * 0.62, sd], [e0 - f * 0.64, sd - 0.004], [e0 - f * 0.76, sd - 0.007], [e0 - f * 0.90, sd - 0.016], [e0 - f, sd - 0.031], [e0 - f, 0]],
    metal ? [] : [5, 6]);
  sashGeo.translate(w / 2, 0, 0);
  sash.add(new THREE.Mesh(sashGeo, frameMat));
  g.add(sash);
  App.sash = sash;

  /* --- glazing bars: the same moulding both sides of a narrow flat --- */
  var cols = W.cols, rows = W.rows, bar = W.bar;
  var innerX0 = -w / 2 + f, innerX1 = w / 2 - f;
  var innerY0 = sillY + f;
  var innerY1 = arch ? springY : cy + h / 2 - f;
  var barGeo = function (len, bw, i) {
    var q = bw / 2, D = 0.045;
    return lengthGeo(len, metal
      ? [[q, 0], [q, D * 0.45], [q * 0.35, D * 0.5], [q * 0.35, D], [-q * 0.35, D], [-q * 0.35, D * 0.5], [-q, D * 0.45], [-q, 0]]
      : [[q, 0], [q, D * 0.42], [q * 0.80, D * 0.72], [q * 0.50, D * 0.90], [q * 0.32, D * 0.92], [q * 0.28, D], [-q * 0.28, D], [-q * 0.32, D * 0.92], [-q * 0.50, D * 0.90], [-q * 0.80, D * 0.72], [-q, D * 0.42], [-q, 0]], i * 0.31);
  };
  var addBar = function (len, bw, x, y, turn, i) {
    var b = new THREE.Mesh(barGeo(len, bw, i), frameMat);
    b.position.set(x + w / 2, y, 0.004); b.rotation.z = turn;
    sash.add(b);
  };
  var i;
  for (i = 1; i < cols; i++) addBar(innerY1 - innerY0, bar, innerX0 + (innerX1 - innerX0) * (i / cols), (innerY0 + innerY1) / 2, Math.PI / 2, i);
  for (i = 1; i < rows; i++) addBar(innerX1 - innerX0, W.meetingRow && i === W.meetingRow ? bar * 1.9 : bar, 0, innerY0 + (innerY1 - innerY0) * (i / rows), 0, i + 9);
  if (arch && !W.clear) {
    /* transom at the spring line + radial bars in the fan light */
    addBar(innerX1 - innerX0, bar * 1.6, 0, springY, 0, 21);
    var rr = w / 2 - f, fan = cols > 1 ? 3 : 2;
    for (i = 1; i <= fan; i++) {
      var ang = Math.PI * (i / (fan + 1));
      addBar(rr, bar, Math.cos(ang) * rr / 2, springY + Math.sin(ang) * rr / 2, ang, 30 + i);
    }
  }

  /* --- sill, with a rounded nose, and the apron under it --- */
  var sillW = w + c * 2 + 0.14, zb = -W.wallDepth, zf = W.sillDepth, r = 0.0275;
  var nose = [[0, zb], [0, zf - r]];
  for (i = 1; i <= 6; i++) nose.push([-r + Math.cos(i / 6 * Math.PI) * r, zf - r + Math.sin(i / 6 * Math.PI) * r]);
  nose.push([-2 * r, 0]);
  /* sections run the other way round here so that the faces look out */
  var sill = new THREE.Mesh(lengthGeo(sillW, nose.reverse(), 0.17), frameMat);
  sill.position.set(0, sillY, 0);
  g.add(sill);
  var apron = new THREE.Mesh(lengthGeo(sillW * 0.90, [[-0.15, 0], [-0.15, 0.012], [-0.135, 0.020], [-0.06, 0.020], [-0.045, 0.030], [-0.02, 0.040], [0, 0.040]].reverse(), 0.71), frameMat);
  apron.position.set(0, sillY - 2 * r, 0);
  g.add(apron);
  buildSill(g, P, sillY, zSash);

  /* --- glass --- */
  var glassGeo = new THREE.PlaneGeometry(w * 1.02, h * 1.02);
  var paneMat = function (map, frost) {
    var u = { value: 0 }, m = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: map }, uSkyL: App.roomU.uSkyL, uOpacity: u, uFrost: { value: frost } },
      vertexShader: GLSL['room.vert'], fragmentShader: GLSL['pane.frag'], transparent: true, depthWrite: false,
      blending: frost ? THREE.NormalBlending : THREE.AdditiveBlending, defines: App.hdr ? { HDR: 1 } : {}
    });
    Object.defineProperty(m, 'opacity', { get: function () { return u.value; }, set: function (v) { u.value = v; } });
    return m;
  };
  var glassMat = paneMat(makeGlassTexture(R), 0);
  var glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(w / 2, cy, 0.01);
  glass.renderOrder = 6;
  sash.add(glass);
  /* frost forms on the glass itself, so the glazing bars sit in front of it
     and it reads as outside the pane rather than a film over the window */
  if (P.weather.snow > 0 || P.baseSnow > 0.3) {
    var frostMat = paneMat(tex(makeFrostCanvas(P), false), 1);
    var frost = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.02, h * 1.02), frostMat);
    frost.position.set(w / 2, cy, 0.014);
    frost.renderOrder = 5;
    sash.add(frost);
    App.frostMat = frostMat;
    App.frostTarget = clamp(0.18 + (P.weather.snow || 0) * 0.28 + (P.baseSnow || 0) * 0.12, 0, 0.55);
  } else { App.frostMat = null; App.frostTarget = 0; }
  App.glass = glass;
  App.glassMat = glassMat;

  g.visible = !App.bare;
  scene.add(g);
  App.room = g;
  App.sashAngle = App.sashAngle || 0;
}


/* ---------- post ----------
   The scene is drawn as light, in a floating-point target, its glow gathered
   over a chain of ever smaller copies and added back, and the whole developed
   to screen colour (comp.frag, film.glsl) with a little grain. */
/* can this machine draw light at all: WebGL2, and a float target it can render to */
function canHDR() {
  if (App._hdr == null) {
    var r = App.renderer;
    var gl = r.getContext();
    App._hdr = !!(r.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget && gl.getExtension('EXT_color_buffer_float'));
    /* how many samples a pixel this format can take here (the general limit,
       which is what three asks for, may be higher) */
    if (App._hdr) {
      var can = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES), n = 0;
      for (var i = 0; can && i < can.length; i++) if (can[i] <= 4) n = Math.max(n, can[i]);
      App._msaa = n;
      if (!n) App._hdr = false;
    }
    /* r128 won't pair a three-channel float target with the RGB transfer
       format that kind of texture insists on, so the pair is put right here */
    var tex2D = gl.texImage2D;
    if (App._hdr) gl.texImage2D = function (a, b, internal) {
      if (internal === gl.R11F_G11F_B10F) arguments[6] = gl.RGB;
      return tex2D.apply(gl, arguments);
    };
  }
  return App._hdr;
}
function setupPost() {
  var r = App.renderer;
  if (!r) return;
  disposePost();
  /* the materials were compiled for one or the other when the world was built */
  if (!App.hdr) return;
  var size = new THREE.Vector2();
  r.getDrawingBufferSize(size);
  var w = Math.max(2, size.x | 0), h = Math.max(2, size.y | 0);
  /* The scene is drawn larger than the screen and filtered down, on top of
     4x multisampling: fine moving detail gets ten-odd samples a pixel and
     stops crawling when the view shifts. */
  var ss = Q().ss || 1;
  var sw = Math.min(4096, Math.round(w * ss)), sh = Math.min(4096, Math.round(h * ss));
  /* R11F_G11F_B10F: the range of light in the four bytes a pixel an ordinary
     colour takes. stencilBuffer:true is what makes three give the target a
     24-bit depth buffer; without it the depth is 16-bit and the near field
     z-fights */
  var light = function (opts) {
    opts.minFilter = opts.magFilter = THREE.LinearFilter;
    opts.format = THREE.RGBAFormat; opts.type = THREE.HalfFloatType;
    return opts;
  };
  var full = light({ depthBuffer: true, stencilBuffer: true });
  var P = {
    w: w, h: h, sw: sw, sh: sh,
    scene: new THREE.WebGLMultisampleRenderTarget(sw, sh, full),
    mips: [],
    cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sceneQ: new THREE.Scene()
  };
  P.scene.samples = App._msaa;
  P.scene.texture.internalFormat = 'R11F_G11F_B10F';
  for (var i = 0, mw = w >> 1, mh = h >> 1; i < 6 && mw > 7 && mh > 7; i++) {
    if (i) {
      var t = new THREE.WebGLRenderTarget(mw, mh, light({ depthBuffer: false, stencilBuffer: false }));
      t.texture.internalFormat = 'R11F_G11F_B10F';
      P.mips.push(t);
    }
    mw >>= 1; mh >>= 1;
  }
  var quad = function (frag, uniforms, more) {
    return new THREE.ShaderMaterial(Object.assign({
      uniforms: uniforms, depthTest: false, depthWrite: false,
      vertexShader: GLSL['post.vert'], fragmentShader: frag
    }, more || {}));
  };
  P.matDown = quad(GLSL['down.frag'], { tex: { value: null }, uStep: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
  P.matUp = quad(GLSL['up.frag'], { tex: { value: null }, uStep: { value: new THREE.Vector2() }, uGain: { value: 1 } },
    { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  P.matComp = quad(GLSL['comp.frag'], {
    tex: { value: null }, bloom: { value: null }, uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(w, h) }, uBloom: { value: new THREE.Vector2() },
    uTexel: { value: new THREE.Vector2(1 / sw, 1 / sh) }
  });
  P.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), P.matComp);
  P.quad.frustumCulled = false;
  P.sceneQ.add(P.quad);
  App.post = P;
  setupMirror(w, h);
}
function disposePost() {
  disposeMirror();
  var P = App.post;
  if (!P) return;
  P.scene.dispose();
  P.mips.forEach(function (t) { t.dispose(); });
  P.matDown.dispose(); P.matUp.dispose(); P.matComp.dispose(); P.quad.geometry.dispose();
  App.post = null;
}
function renderFrame() {
  var r = App.renderer, P = App.post;
  if (!P) { r.setRenderTarget(null); r.render(App.scene, App.camera); return; }
  var pass = function (mat, src, dst) {
    P.quad.material = mat; mat.uniforms.tex.value = src.texture;
    r.setRenderTarget(dst); r.render(P.sceneQ, P.cam);
  };
  drawMirror();
  r.setRenderTarget(P.scene); r.render(App.scene, App.camera);
  var n = P.mips.length, i, src = P.scene;
  for (i = 0; i < n; i++) {
    /* the first step goes from the whole frame to a quarter of it: its taps
       stand twice as far apart */
    var sw = i ? src.width : P.w >> 1, sh = i ? src.height : P.h >> 1;
    P.matDown.uniforms.uStep.value.set(1 / sw, 1 / sh);
    P.matDown.uniforms.uFirst.value = i ? 0 : 1;
    pass(P.matDown, src, P.mips[i]);
    src = P.mips[i];
  }
  r.autoClear = false;
  for (i = n - 1; i > 0; i--) {
    P.matUp.uniforms.uStep.value.set(1 / P.mips[i].width, 1 / P.mips[i].height);
    P.matUp.uniforms.uGain.value = 1;
    pass(P.matUp, P.mips[i], P.mips[i - 1]);
  }
  r.autoClear = true;
  var U = P.matComp.uniforms;
  U.bloom.value = n ? P.mips[0].texture : P.scene.texture;
  U.uBloom.value.set(n ? 0.06 : 0, n ? 0.06 / n : 0);
  U.uTime.value = App.t || 0;
  pass(P.matComp, P.scene, null);
}
