/* ---------- sky ---------- */
/* Which photograph of the sky this place is under (MANIFEST.sky): one taken at
   the hour and in the weather asked for, or failing that in the weather, from a
   stream of its own so that no builder's draws move. With no files it is null
   and the sky is drawn (sky.frag). */
function pickSky(P, time) {
  var all = MANIFEST.sky || {}, S = RNG(P.base + '/sky');
  var fit = function (byTime) {
    return Object.keys(all).filter(function (k) {
      return all[k].weather.indexOf(P.weatherKey) >= 0 && (!byTime || all[k].times.indexOf(time) >= 0);
    });
  };
  var some = fit(true);
  if (!some.length) some = fit(false);
  return some.length ? some[Math.floor(S.f() * some.length)] : null;
}
/* the picture in the size this screen and tier can use */
function skyKey(name) {
  var big = App.qTier > 0 && Math.max(window.innerWidth, window.innerHeight) * Math.min(window.devicePixelRatio || 1, Q().pixel) > 1000;
  return 'sky/' + name + (big ? '' : '-s') + '.webp';
}
/* or in the other size, if that is the one that came (the window was resized meanwhile) */
function skyHere(name) {
  var k = skyKey(name), other = /-s\.webp$/.test(k) ? k.replace('-s.webp', '.webp') : k.replace('.webp', '-s.webp');
  return Assets.data(k) || !Assets.data(other) ? k : other;
}
/* A grey sky was photographed at one hour and serves them all: how bright it
   is by the hour, and the colour of the light in it. */
var GREY_HOUR = {
  night: [0.055, 0.62, 0.80, 1.25], dawn: [0.55, 1.05, 0.98, 0.98], morning: [0.95, 1, 1, 1], midday: [1.1, 1, 1, 1],
  afternoon: [1.0, 1.01, 1, 0.98], golden: [0.72, 1.10, 1.0, 0.86], dusk: [0.34, 0.92, 0.94, 1.14]
};
/* Set the world's sky to the photograph, if it is here: the numbers the light
   is worked out from (updateWeather), and the horizon it fades to. */
function usePhoto(P, name, time) {
  var e = name && MANIFEST.sky[name], t = e && Assets.tex(skyHere(name), { mirror: true });
  if (!t) return null;
  var grey = /^(grey|mist)/.test(name) || e.times.indexOf(time) < 0;
  var h = grey ? GREY_HOUR[time] : [1, 1, 1, 1];
  var bytes = new Uint8Array(14 * 3);
  /* the horizon is packed as the picture is, over the same gain */
  for (var i = 0; i < 14; i++) for (var c = 0; c < 3; c++) {
    var x = e.hor[i][c] / e.gain;
    bytes[i * 3 + c] = Math.round(Math.sqrt(x / (x + 1)) * 255);
  }
  var lut = new THREE.DataTexture(bytes, 14, 1, THREE.RGBFormat);
  lut.unpackAlignment = 1;
  lut.minFilter = lut.magFilter = THREE.LinearFilter;
  lut.needsUpdate = true;
  /* the eye opens as the light goes: a dusk is dim, but not a dark picture */
  var eye = { night: 2.8, dawn: 1.45, morning: 1.2, midday: 1.12, afternoon: 1.18, golden: 1.45, dusk: 1.9 }[time];
  return {
    eye: eye,
    name: name, e: e, tex: t, lut: lut, time: time, grey: grey,
    k: h[0], tint: [h[1], h[2], h[3]],
    night: time === 'night', stars: /^night/.test(name)
  };
}
function buildSky(scene, P, R, U) {
  var geo = new THREE.SphereGeometry(3000, 32, 20);
  var uni = {
    uZenith: { value: new THREE.Color(0x3f7ec9) },
    uHorizon: { value: new THREE.Color(0xc3daea) },
    uHorizonAway: { value: new THREE.Color(0xc3daea) },
    uSunCol: { value: new THREE.Color(0xfff2d8) },
    uSunDir: U.uSunDir,
    uSunVis: { value: 1 },
    uBow: { value: 0 },
    uNight: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(0, 0.6, -0.8) },
    uMoonPhase: { value: R.range(0.15, 1.0) },
    uStarK: { value: 0.5 }, uMoonVis: { value: 1 }, uStars: { value: 0 }, uFlash: { value: 0 },
    uDeck: { value: new THREE.Vector4() }, uDeckW: { value: 0 },
    uSkyPhoto: { value: null }, uHorLut: { value: null },
    uPhoto: { value: new THREE.Vector4() }, uPhotoK: { value: new THREE.Vector3(1, 1, 1) }, uHorK: { value: new THREE.Vector3(1, 1, 1) },
    uTime: U.uTime,
    uCover: { value: P.weather.cover },
    uSoft: { value: P.weather.soft },
    uCloudOp: { value: P.weather.op },
    uCloudL: { value: new THREE.Color(0xffffff) },
    uCloudD: { value: new THREE.Color(0xa7b1bf) },
    uScale: { value: R.range(0.030, 0.062) },
    uOff1: { value: new THREE.Vector2() },
    uOff2: { value: new THREE.Vector2() },
    uCloudTex: { value: (function () {
      var cseed = R.int(1, 99999);
      var puffy = P.weatherKey === 'clear' || P.weatherKey === 'fair' || P.weatherKey === 'breezy';
      /* heaped cumulus cost 60 to 230 ms of folding per world: they come
         from eight fields that are kept, and the sky's own scale and drift
         make each one look new */
      if (puffy) cseed = 1 + cseed % 8;
      return cached('cloud|' + cseed + '|' + Q().tex + (puffy ? '|puffy' : ''), function () { return makeCloudTexture(cseed, Q().tex, puffy); });
    })() }
  };
  App.skyU = uni;
  var ph = App.photo = usePhoto(P, pickSky(P, hourNow(P)), hourNow(P));
  App.photoWant = null;
  if (ph) {
    uni.uSkyPhoto.value = ph.tex; uni.uHorLut.value = ph.lut;
    /* the sun to the left of the window: the picture as it was taken; to the
       right: the other way round */
    uni.uPhoto.value.set(P.sunAz, P.sunAz > 0 ? -1 : 1, 0, 0);
    uni.uStars.value = ph.stars ? 1 : 0;
  }
  var mat = new THREE.ShaderMaterial({
    uniforms: uni,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,      /* drawn last among opaques: early-z skips covered pixels */
    fog: false,
    vertexShader: GLSL['sky.vert'],
    fragmentShader: ph ? GLSL['sky-photo.frag'] : GLSL['sky.frag']
  });
  var sky = new THREE.Mesh(geo, mat);
  sky.renderOrder = 900;
  sky.frustumCulled = false;
  scene.add(sky);
  App.sky = sky;
}

