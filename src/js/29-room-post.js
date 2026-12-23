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

function buildRoom(scene, P, U) {
  var R = RNG(P.base + '/room');
  var g = new THREE.Group();
  var w = P.win.w, h = P.win.h, cy = P.win.cy;
  var arch = P.win.arch;
  var springY = cy + h / 2 - w / 2;
  var wallW = 40, wallH = 26;

  /* --- wall with the opening cut out, extruded to give the reveal --- */
  var shape = new THREE.Shape([
    new THREE.Vector2(-wallW / 2, cy - wallH / 2),
    new THREE.Vector2(wallW / 2, cy - wallH / 2),
    new THREE.Vector2(wallW / 2, cy + wallH / 2),
    new THREE.Vector2(-wallW / 2, cy + wallH / 2)
  ]);
  shape.holes.push(new THREE.Path(openingPoints(P, 0, true)));
  var wallGeo = new THREE.ExtrudeGeometry(shape, { depth: P.win.wallDepth, bevelEnabled: false, steps: 1, curveSegments: 24 });
  wallGeo.translate(0, 0, -P.win.wallDepth);
  var wallTex = makeWallTexture(P, R, wallW, wallH);
  wallTex.repeat.set(1 / wallW, 1 / wallH);
  wallTex.offset.set(0.5, 0.5 - cy / wallH);
  /* one light for everything indoors (updateWeather sets it) */
  App.roomU = {
    uFill: { value: new THREE.Color(0x202020) }, uSkyL: { value: new THREE.Color(0x808080) },
    uSunDir: U.uSunDir, uSunCol: U.uSunCol,
    uOpen: { value: new THREE.Vector4(-w / 2, cy - h / 2, w / 2, cy + h / 2) }
  };
  var roomMat = function (map, tint, gloss) {
    return new THREE.ShaderMaterial({
      uniforms: Object.assign({ uMap: { value: map }, uTint: { value: new THREE.Color(tint).convertSRGBToLinear() }, uGloss: { value: gloss } }, App.roomU),
      vertexShader: GLSL['room.vert'], fragmentShader: GLSL['room.frag'], side: THREE.DoubleSide,
      defines: App.hdr ? { HDR: 1 } : {}
    });
  };
  var wallMat = roomMat(wallTex, P.win.wallTint, 0.1);
  var wall = new THREE.Mesh(wallGeo, wallMat);
  g.add(wall);

  /* --- interior casing --- */
  var casingShape = new THREE.Shape(openingPoints(P, P.win.casing, false));
  casingShape.holes.push(new THREE.Path(openingPoints(P, 0.004, true)));
  var casingGeo = new THREE.ExtrudeGeometry(casingShape, { depth: P.win.casingDepth, bevelEnabled: false, steps: 1, curveSegments: 24 });
  var finTex = makeFinishTexture(P.win.finish, R);
  var frameMat = roomMat(finTex, '#ffffff', P.win.finish.type === 'metal' ? 0.9 : 0.5);
  var casing = new THREE.Mesh(casingGeo, frameMat);
  g.add(casing);

  /* --- sash frame, set back into the reveal --- */
  var zSash = -P.win.wallDepth * P.win.setback;
  var sashShape = new THREE.Shape(openingPoints(P, -0.012, false));
  sashShape.holes.push(new THREE.Path(openingPoints(P, -0.012 - P.win.frame, true)));
  var sash = new THREE.Group();
  /* hinged on one jamb, so opening it reads at a glance */
  sash.position.set(-w / 2, 0, zSash);
  var sashGeo = new THREE.ExtrudeGeometry(sashShape, { depth: 0.055, bevelEnabled: false, steps: 1, curveSegments: 24 });
  sashGeo.translate(w / 2, 0, 0);
  sash.add(new THREE.Mesh(sashGeo, frameMat));
  g.add(sash);
  App.sash = sash;

  /* --- glazing bars --- */
  var cols = P.win.cols, rows = P.win.rows, bar = P.win.bar, bd = 0.042;
  var innerX0 = -w / 2 + P.win.frame, innerX1 = w / 2 - P.win.frame;
  var innerY0 = cy - h / 2 + P.win.frame;
  var innerY1 = arch ? springY : cy + h / 2 - P.win.frame;
  var barMat = frameMat;
  var i, cnvY;
  for (i = 1; i < cols; i++) {
    var bx = innerX0 + (innerX1 - innerX0) * (i / cols);
    var bh = innerY1 - innerY0;
    var vb = new THREE.Mesh(new THREE.BoxGeometry(bar, bh, bd), barMat);
    vb.position.set(bx + w / 2, (innerY0 + innerY1) / 2, 0.027);
    sash.add(vb);
  }
  for (i = 1; i < rows; i++) {
    cnvY = innerY0 + (innerY1 - innerY0) * (i / rows);
    var thick = (P.win.meetingRow && i === P.win.meetingRow) ? bar * 3.1 : bar;
    var hb = new THREE.Mesh(new THREE.BoxGeometry(innerX1 - innerX0, thick, bd * (thick > bar ? 1.25 : 1)), barMat);
    hb.position.set(w / 2, cnvY, 0.027);
    sash.add(hb);
  }
  if (arch && !P.win.clear) {
    /* transom at the spring line + radial bars in the fan light */
    var tr = new THREE.Mesh(new THREE.BoxGeometry(innerX1 - innerX0, bar * 1.6, bd), barMat);
    tr.position.set(w / 2, springY, 0.027);
    sash.add(tr);
    var rr = w / 2 - P.win.frame;
    var fan = cols > 1 ? 3 : 2;
    for (i = 1; i <= fan; i++) {
      var ang = Math.PI * (i / (fan + 1));
      var rb = new THREE.Mesh(new THREE.BoxGeometry(bar, rr, bd), barMat);
      rb.position.set(w / 2 + Math.cos(ang) * rr / 2, springY + Math.sin(ang) * rr / 2, 0.027);
      rb.rotation.z = ang - Math.PI / 2;
      sash.add(rb);
    }
  }

  /* --- sill + apron --- */
  var sillW = w + P.win.casing * 2 + 0.14;
  var sillGeo = new THREE.BoxGeometry(sillW, 0.055, P.win.wallDepth + P.win.sillDepth);
  var sill = new THREE.Mesh(sillGeo, frameMat);
  sill.position.set(0, cy - h / 2 - 0.027, -P.win.wallDepth / 2 + P.win.sillDepth / 2);
  g.add(sill);
  var apron = new THREE.Mesh(new THREE.BoxGeometry(sillW * 0.86, 0.10, 0.028), frameMat);
  apron.position.set(0, cy - h / 2 - 0.115, 0.014);
  g.add(apron);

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
