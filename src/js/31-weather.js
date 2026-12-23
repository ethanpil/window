/* ============================================================
   9. weather over time
   ============================================================ */
var _c1 = new THREE.Color(), _c2 = new THREE.Color(), _cw = new THREE.Color();
function mixHex(out, a, b, t) {
  _c1.set(a); _c2.set(b);
  out.copy(_c1).lerp(_c2, t);
  return out;
}
function desat(c, amount) {
  var l = c.r * 0.30 + c.g * 0.59 + c.b * 0.11;
  c.r = lerp(c.r, l, amount); c.g = lerp(c.g, l, amount); c.b = lerp(c.b, l, amount);
  return c;
}

/* A colour picked in screen units, as light (k: how much of it) */
function mixLight(out, a, b, t, k) { return mixHex(out, a, b, t).convertSRGBToLinear().multiplyScalar(k); }
/* The sun's colour by its height, degrees: what is left of white light after
   that much air (Kasten and Young's air mass), reckoned from the noon sun, so
   noon is white, a low sun gold and a setting one red. */
function sunlight(out, el) {
  el = Math.max(el, 0.5);
  var m = 1 / (Math.sin(el * Math.PI / 180) + 0.50572 * Math.pow(el + 6.07995, -1.6364)) - 1;
  return out.setRGB(Math.exp(-0.075 * m), Math.exp(-0.128 * m), Math.exp(-0.235 * m));
}
/* a sun behind cloud can't be measured from its picture: the most it can stand at each hour */
var SUN_TOP = { night: 40, dawn: 12, morning: 45, midday: 80, afternoon: 56, golden: 20, dusk: 7 };
var MOONLIGHT = [0.50, 0.66, 1.0];

/* the viewer's own hour: how high their sun stands, degrees, and what we call it */
function liveHour() {
  var now = new Date(), hr = now.getHours() + now.getMinutes() / 60, rising = hr < 12;
  var deg = 62 * Math.sin((hr - 6) / 12 * Math.PI);
  return { deg: deg, key: deg < -8 ? 'night' : (deg < 4 ? (rising ? 'dawn' : 'dusk')
    : (deg < 16 ? (rising ? 'dawn' : 'golden')
    : (deg < 38 ? (rising ? 'morning' : 'afternoon') : 'midday'))) };
}
function hourNow(P) { return App.liveClock ? liveHour().key : P.timeA; }
/* On the viewer's own clock the hour moves on, and the photograph with it. */
function followSky(time) {
  var P = App.P;
  if (time === App.photo.time) { App.photoWant = null; return; }
  if (App.photoWant === time) return;
  App.photoWant = time;
  var name = pickSky(P, time);
  Assets.load(skyKey(name)).then(function () {
    if (App.P !== P || App.photoWant !== time) return;
    var ph = usePhoto(P, name, time), S = App.skyU;
    if (!ph) { setTimeout(function () { if (App.photoWant === time) App.photoWant = null; }, 30000); return; }   /* ask again later */
    App.photo.lut.dispose();
    App.photo = ph;
    S.uSkyPhoto.value = ph.tex; S.uHorLut.value = ph.lut; S.uStars.value = ph.stars ? 1 : 0;
  });
}

/* how deep a snowfall settles if it keeps going */
function snowTarget(W) { return clamp(0.35 + W.snow * 0.55, 0, 0.92); }

function updateWeather(t) {
  var P = App.P, U = App.U, W = P.weather;
  var A = TIMES[P.timeA], B = TIMES[P.timeB];
  var k;

  /* the light breathes slowly between two hours of the day */
  k = 0.5 - 0.5 * Math.cos((t / P.driftPeriod) * 6.283 + P.driftPhase);
  k *= P.driftAmount;
  var elev = lerp(A.elev, B.elev, k) * Math.PI / 180;

  /* weather intensity also wanders, so nothing loops */
  var mood = 0.5 + 0.5 * Math.sin(t * 0.0121 + 1.3) * 0.6 + 0.5 * Math.sin(t * 0.0043 - 0.7) * 0.4;
  mood = clamp(mood, 0, 1);

  var az = P.sunAz;

  /* a live clock overrides the seeded hour with the viewer's own */
  if (App.liveClock) {
    var live = liveHour();
    elev = live.deg * Math.PI / 180;
    A = B = TIMES[live.key];
    k = 0;
    App.liveLabel = live.key;
  } else App.liveLabel = null;

  var night = clamp((-elev * 180 / Math.PI - 1) / 9, 0, 1);
  var sd = U.uSunDir.value;
  if (night > 0.02) {
    /* after sunset the moon takes over as the light, from the other side */
    var mel = (12 + 34 * night) * Math.PI / 180;
    var maz = az + Math.PI;
    sd.set(Math.sin(maz) * Math.cos(mel), Math.sin(mel), -Math.cos(maz) * Math.cos(mel)).normalize();
    App.skyU.uMoonDir.value.copy(sd);
  } else {
    sd.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
    App.skyU.uMoonDir.value.set(Math.sin(az + Math.PI), 0.5, -Math.cos(az + Math.PI)).normalize();
  }
  /* Under a photographed sky the sun stands where the photograph has it: its
     glare is in the picture. A grey sky has none, and keeps the hour's. */
  var ph = App.photo;
  if (ph) followSky(hourNow(P));
  if (ph) {
    night = ph.night ? 1 : 0;
    var pel = ph.stars ? clamp(ph.e.el, 6, 40) : (ph.night ? 24 : (ph.grey ? Math.max(ph.e.el * 0.4 + A.elev * 0.6, 2) : Math.min(ph.e.el, SUN_TOP[ph.time])));
    elev = pel * Math.PI / 180;
    sd.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev)).normalize();
    App.skyU.uMoonDir.value.copy(sd);
    if (ph.night) elev = A.elev * Math.PI / 180;
  }
  App.skyU.uNight.value = night;
  App.skyU.uMoonVis.value = clamp(W.lightMul * 1.6 - 0.6, 0, 1);

  var lightMul = W.lightMul * (1 - 0.14 * mood);
  var sunI = lerp(A.sunI, B.sunI, k) * lightMul;
  /* x1.1: the sun no longer leaks into baked shadow, so the sky that does
     light it is a little stronger */
  var ambI = lerp(A.ambI, B.ambI, k) * W.ambMul * 1.1;

  var S = App.skyU, PK = S.uPhotoK.value;
  if (ph) {
    /* exposed for the scene, as a photographer would: dark ground opens the
       lens a little, snow and pale sand close it */
    var ground = lerp(App.albedo.r * 0.3 + App.albedo.g * 0.6 + App.albedo.b * 0.1, 0.8, smoothstep(0.30, 0.80, U.uSnow.value));
    var eye = ph.eye * clamp(Math.pow(0.13 / Math.max(ground, 0.01), 0.28), ph.grey && W.snow > 0 && !ph.night ? 1.12 : 0.74, 1.65);     /* a snowfall is a white day, not a grey one */
    App._inSun = App._inSun == null ? App.inSun : lerp(App._inSun, App.inSun, 0.02);
    if (!ph.night && !ph.grey) eye *= lerp(1.95, 1, smoothstep(0, 0.6, App._inSun));
    /* the light of the picture itself, breathing a little */
    var lum = eye * ph.k * (1 - 0.10 * mood) * (1 + 0.05 * Math.sin(t / P.driftPeriod * 6.283 + P.driftPhase));
    PK.set(ph.tint[0], ph.tint[1], ph.tint[2]).multiplyScalar(lum);
    U.uAmbCol.value.setRGB(ph.e.amb[0] * PK.x, ph.e.amb[1] * PK.y, ph.e.amb[2] * PK.z);
    /* an eye in the shade of a blue sky soon takes the shade for grey, and a
       photograph is balanced the same way: half of the blue goes */
    desat(U.uAmbCol.value, 0.48);
    if (ph.night) U.uAmbCol.value.multiplyScalar(1.5);
    if (ph.night) U.uSunCol.value.setRGB(MOONLIGHT[0], MOONLIGHT[1], MOONLIGHT[2]).multiplyScalar(0.15 * eye * lightMul * (ph.stars ? ph.e.sun : 0.5));
    else sunlight(U.uSunCol.value, elev * 180 / Math.PI).multiplyScalar(2.6 * eye * ph.e.sun * (ph.grey ? ph.k * lightMul : 1 - 0.08 * mood));
  } else {
    mixLight(U.uSunCol.value, A.sun, B.sun, k, sunI * 2.5);
    desat(U.uSunCol.value, W.desat * 0.7);
    mixLight(U.uAmbCol.value, A.amb, B.amb, k, ambI * 1.45);
    desat(U.uAmbCol.value, W.desat * 0.5);
  }

  /* haze thickens and thins; dry air on a fine day carries much less of it */
  /* a city's own air shows in dry weather; rain and snow wash it out */
  var cityAir = P.cityHaze && !W.rain && !W.snow;
  U.uFogDensity.value = W.fogD * P.hazeMul * (0.72 + 0.55 * mood) * (cityAir ? P.cityHazeK : 1)
    * (P.dryClear ? 0.5 : 1) * (P.biomeKey === 'canyon' || P.biomeKey === 'alpine' ? 0.6 : 1) * (ph ? 0.72 : 1);   /* a photographed horizon carries its own haze */
  /* the glow in the haze toward the sun needs a sun to glow from */
  U.uHazeK.value = clamp(lightMul * 1.15, 0, 1) * (0.3 + 0.7 * W.cover);   /* cover is high for a clear sky */
  /* a rainbow needs rain in the air, a low sun, and the sun behind the window */
  /* the bow is a circle of 42 degrees around the point opposite the sun, so it
     shows only when the sun is behind the window and low enough to lift that
     point's arc above the horizon */
  var elevSin = Math.sin(elev);
  var wet = Math.max(W.rain, App.wetness || 0);
  var behind = U.uSunDir.value.z;
  var bow = wet * smoothstep(0.03, 0.18, elevSin) * (1 - smoothstep(0.50, 0.78, elevSin))
          * clamp(lightMul * 1.5, 0, 1) * smoothstep(0.05, 0.45, behind) * (1 - night);
  /* the ground dries by the clock, as snow gathers (wdt, below), not by the
     frame: it took 12 s on a fast screen and close to a minute on a slow one */
  var wdt = App._wxT == null ? 0 : clamp(t - App._wxT, 0, 0.25);
  App._wxT = t;
  App.wetness = W.rain > 0.1 ? 1 : Math.max(0, (App.wetness || 0) - 0.036 * wdt);
  /* frozen ground is not wet */
  U.uWet.value = App.wetness * (1 - smoothstep(0.1, 0.4, U.uSnow.value));
  App.bowTarget = clamp(bow * 1.5, 0, 1);
  App.skyU.uBow.value += (App.bowTarget - App.skyU.uBow.value) * 0.02;
  /* snow under fog is a whiteout with nothing to look at; keep the world in reach */
  if (U.uSnow.value > 0.35) U.uFogDensity.value = Math.min(U.uFogDensity.value, 0.0048);
  /* the skyline must always be there to look at */
  if (P.biomeKey === 'urban') U.uFogDensity.value = Math.min(U.uFogDensity.value, 0.0026);
  U.uShadow.value = W.shadow * (0.7 + 0.6 * (1 - mood)) * (1 - night * 0.85);
  /* where the sun's ray from the ground meets the cloud deck, per deck height */
  U.uCloudShift.value.set(sd.x, sd.z).divideScalar(Math.max(sd.y, 0.08));

  if (ph) PK.multiplyScalar(ph.e.gain);
  S.uHorK.value.copy(PK);
  /* the clouds of the photograph: a deck a kilometre up, going by at 9 to 20
     metres a second. Each copy runs for 40 s, half a turn behind the other */
  var far = (0.009 + 0.009 * P.windBase) * 40 * (ph && ph.stars ? 0 : 1), turn = (t / 40) % 1, turn2 = (turn + 0.5) % 1, wd = U.uWindDir.value;
  S.uDeck.value.set(wd.x * far * (turn - 0.5), wd.y * far * (turn - 0.5), wd.x * far * (turn2 - 0.5), wd.y * far * (turn2 - 0.5));
  /* a glare to hold still: a sun that shows, about where the scene has it */
  S.uPhoto.value.z = ph && !ph.grey && ph.e.sun > 0.3 && ph.e.el < SUN_TOP[ph.time] + 6 ? 1 : 0;
  S.uDeckW.value = Math.abs(turn * 2 - 1);
  mixHex(S.uZenith.value, A.zen, B.zen, k);
  desat(S.uZenith.value, W.desat);
  S.uZenith.value.multiplyScalar(lerp(0.72, 1.0, lightMul));
  mixHex(S.uHorizon.value, A.hor, B.hor, k);
  desat(S.uHorizon.value, W.desat * 0.85);
  S.uHorizon.value.multiplyScalar(lerp(0.80, 1.0, lightMul));
  /* the landscape's own air tints the horizon a little: dust warm, sea cool.
     Dry country is dusty only when the wind lifts it, or in a dust haze;
     on a still clear day its air is the cleanest there is, and its sky the
     deepest blue */
  var hz = cityAir ? P.cityHaze : P.biome.haze;
  var dustK = P.biome.dryAir && !cityAir ? ((P.weatherKey === 'breezy' || P.weatherKey === 'mist') ? 1 : 0.25) : 1;
  S.uHorizon.value.r *= lerp(1, hz[0], 0.6 * dustK); S.uHorizon.value.g *= lerp(1, hz[1], 0.6 * dustK); S.uHorizon.value.b *= lerp(1, hz[2], 0.6 * dustK);
  if (P.dryClear) {
    var dz = smoothstep(-2, 12, elev * 180 / Math.PI);
    S.uZenith.value.r *= lerp(1, 0.85, dz); S.uZenith.value.g *= lerp(1, 0.92, dz); S.uZenith.value.b *= lerp(1, 1.06, dz);
  }
  /* Over hot flat ground on a clear day the air just above it bends the low
     sky down: a band of sky lies on the ground at the horizon, the "water"
     of a mirage. Still, not a shimmer. */
  App.U.uMirage.value = P.mirageK ? smoothstep(22, 40, elev * 180 / Math.PI) * P.mirageK : 0;
  if (!ph) { S.uZenith.value.convertSRGBToLinear(); S.uHorizon.value.convertSRGBToLinear(); }
  else {
    var HK = S.uHorK.value, g1 = 1 / ph.e.gain, zn = ph.e.zen, hv = ph.e.hor[Math.round(clamp((Math.abs(az) * 57.3 + 45) / 15, 0, 13))];
    S.uZenith.value.setRGB(zn[0] * HK.x * g1, zn[1] * HK.y * g1, zn[2] * HK.z * g1);
    S.uHorizon.value.setRGB(hv[0] * HK.x * g1, hv[1] * HK.y * g1, hv[2] * HK.z * g1);
  }
  /* the far ground fades to the sky it meets: one colour, so there is no seam */
  U.uFogCol.value.copy(S.uHorizon.value);
  /* Away from a low sun the horizon is not the sun's orange: it is a cooler
     band, going pink under the earth's blue shadow at dusk. High sun, cloud or
     night: the same all round. */
  var elevD = elev * 180 / Math.PI;
  var low = (1 - smoothstep(6, 32, elevD)) * smoothstep(-6, 1, elevD) * clamp(lightMul * 1.3 - 0.3, 0, 1);
  var hl = S.uHorizon.value.r * 0.30 + S.uHorizon.value.g * 0.59 + S.uHorizon.value.b * 0.11;
  var pink = 1 - smoothstep(2, 14, elevD);
  _cw.setRGB(lerp(0.86, 1.04, pink), lerp(0.93, 0.88, pink), lerp(1.10, 1.00, pink)).multiplyScalar(hl * 0.94);
  S.uHorizonAway.value.copy(S.uHorizon.value).lerp(_cw, low);
  U.uFogAway.value.copy(S.uHorizonAway.value);
  /* the near air scatters the sky's blue before it turns to horizon haze */
  U.uInScat.value.copy(S.uHorizon.value).lerp(S.uZenith.value, 0.3);
  /* the ground's bounce: its colour, lit by what reaches it */
  var sunUp = Math.max(Math.sin(elev), 0) * (night > 0.5 ? 0 : 1);
  var snowK = smoothstep(0.30, 0.80, U.uSnow.value);   /* as the ground draws it: a thin fall lies in patches */
  _c1.copy(App.albedo).lerp(U.uSnowCol.value, snowK * 0.8);
  _c2.copy(U.uSunCol.value).multiplyScalar(sunUp * (1 - 0.5 * W.shadow)).add(U.uAmbCol.value);
  U.uGroundCol.value.setRGB(_c1.r * _c2.r, _c1.g * _c2.g, _c1.b * _c2.b).multiplyScalar(0.9);
  mixLight(S.uCloudL.value, A.cl, B.cl, k, lerp(0.42, 1.05, lightMul));
  mixLight(S.uCloudD.value, A.cd, B.cd, k, lerp(0.34, 1.0, lightMul));
  S.uSunCol.value.copy(U.uSunCol.value).multiplyScalar(0.8);
  S.uSunVis.value = (ph && (ph.grey || ph.e.sun < 0.85 || ph.e.el < 5 || ph.time === 'dusk') ? 0 : 1) * clamp(lightMul * 1.15, 0, 1) * smoothstep(-0.02, 0.06, Math.sin(elev)) * (night > 0.5 ? 0 : 1);
  S.uStarK.value = 0.55 * clamp(W.lightMul * 1.8 - 0.7, 0, 1);
  S.uCover.value = clamp(W.cover + (mood - 0.5) * 0.14, 0.0, 0.95);

  /* snow gathers on the ground, and eases off if it stops. By the clock, not
     per frame, so a slow GPU does not get a slower snowfall */
  if (W.snow > 0) {
    U.uSnow.value += (snowTarget(W) - U.uSnow.value) * (1 - Math.exp(-wdt * 0.054));
  } else if (P.baseSnow) {
    U.uSnow.value += (P.baseSnow - U.uSnow.value) * (1 - Math.exp(-wdt * 0.12));
  }

  /* a strike whitens the sky and throws hard light across everything */
  var fl = App.flash || 0;
  S.uFlash.value = fl > 0.002 ? clamp(fl, 0, 1) : 0;
  if (fl > 0.002) {
    U.uAmbCol.value.multiplyScalar(1 + fl * 3.4);
    U.uSunCol.value.multiplyScalar(1 + fl * 0.6);
    S.uHorK.value.multiplyScalar(1 + fl * 1.6);
    U.uFogCol.value.lerp(new THREE.Color(0.86, 0.90, 1.0), fl * 0.55);
    /* all round the horizon, not just toward the sun, and the air's own blue */
    U.uFogAway.value.lerp(new THREE.Color(0.86, 0.90, 1.0), fl * 0.55);
    U.uInScat.value.lerp(new THREE.Color(0.86, 0.90, 1.0), fl * 0.55);
    S.uZenith.value.lerp(new THREE.Color(0.80, 0.86, 1.0), fl * 0.8);
    S.uHorizon.value.lerp(new THREE.Color(0.92, 0.94, 1.0), fl * 0.8);
    S.uHorizonAway.value.lerp(new THREE.Color(0.92, 0.94, 1.0), fl * 0.8);
    S.uCloudL.value.lerp(new THREE.Color(1.0, 1.0, 1.0), fl * 0.7);
    S.uCloudD.value.lerp(new THREE.Color(0.75, 0.78, 0.86), fl * 0.7);
  }

  /* the room: lit by the sky through the opening, by the sun where it comes in,
     and by what little bounces about indoors; after dark, by a lamp */
  if (App.roomU) {
    var RU = App.roomU, dark = smoothstep(0.10, 0.02, U.uAmbCol.value.r * 0.3 + U.uAmbCol.value.g * 0.6 + U.uAmbCol.value.b * 0.1);
    RU.uSkyL.value.copy(U.uInScat.value).lerp(U.uFogCol.value, 0.4);
    RU.uLandL.value.copy(U.uGroundCol.value);
    desat(RU.uLandL.value, 0.55);
    dark = Math.max(dark, night * 0.85);
    /* what comes back off the walls: a share of what comes in, warmed by them */
    RU.uFill.value.setRGB(RU.uSkyL.value.r * 0.66 + RU.uLandL.value.r * 0.4, RU.uSkyL.value.g * 0.62 + RU.uLandL.value.g * 0.4, RU.uSkyL.value.b * 0.54 + RU.uLandL.value.b * 0.4).multiplyScalar(0.31);
    RU.uFill.value.r += 0.085 * dark; RU.uFill.value.g += 0.047 * dark; RU.uFill.value.b += 0.020 * dark;
  }
  if (App.glassMat) App.glassMat.opacity = (0.05 + 0.07 * lightMul) * (1 - night * 0.8);
}

