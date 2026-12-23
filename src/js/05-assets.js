/* ============================================================
   4b. photographs, scans and recordings
   ============================================================ */
/* The page draws everything it needs by itself, and draws it better with the
   files in assets/ (CC0 photographs, scans and recordings; assets/CREDITS.md).
   build.js writes MANIFEST from that folder: what each file holds, and a short
   hash that goes on its URL so a changed file is never read stale.

   A world is built in one go, so what it will use is fetched first
   (Assets.ready, called with the keys a place wants), and the builders then ask
   Assets.tex(key) for it. A null answer is ordinary: no network, a page opened
   straight from disk or in a sandboxed frame. The builder falls back to what it
   can draw, and nothing is reported. */
var Assets = {
  img: {},        /* key -> {state: 'loading'|'ok'|'failed', p, data} */
  used: 0,
  dead: 0,        /* failures in a row: after a few with no success, stop asking */
  got: 0,
  has: function (key) { return Object.prototype.hasOwnProperty.call(MANIFEST.files, key); },
  url: function (key) { return 'assets/' + key + '?v=' + MANIFEST.files[key]; },
  /* fetch one file; the promise always resolves, true if it can be used */
  load: function (key) {
    var A = Assets, e = A.img[key];
    if (!A.has(key) || (!A.got && A.dead > 3)) return Promise.resolve(false);
    if (e && e.state !== 'failed') { e.at = ++A.used; return e.p; }
    e = A.img[key] = { state: 'loading', at: ++A.used, data: null };
    var done = function (data) { e.data = data; e.state = data ? 'ok' : 'failed'; if (data) A.got++; else A.dead++; return !!data; };
    if (/\.(webp|jpg|png)$/.test(key)) {
      e.p = new Promise(function (res) {
        var im = new Image();
        im.onload = function () {
          /* decoded before the build, off the main thread where that exists,
             so the upload is not also a decode in the first frame */
          var ok = function () { res(done(im)); };
          if (im.decode) im.decode().then(ok, ok); else ok();
        };
        im.onerror = function () { res(done(null)); };
        im.crossOrigin = 'anonymous';
        im.src = A.url(key);
      });
    } else {
      e.p = (window.fetch ? fetch(A.url(key)) : Promise.reject()).then(function (r) { return r.ok ? r.arrayBuffer() : null; })
        .then(done, function () { return done(null); });
    }
    return e.p;
  },
  /* Resolve once every key has arrived or failed, or after ms at the latest:
     a slow line gets the drawn version of whatever is late. onStep(0..1). */
  ready: function (keys, ms, onStep) {
    var n = 0, all = keys.map(function (k) {
      return Assets.load(k).then(function (ok) { n++; if (onStep) onStep(n / keys.length); return ok; });
    });
    var timer = null;
    return Promise.race([Promise.all(all), new Promise(function (res) { timer = setTimeout(function () { res(null); }, ms); })])
      .then(function (r) { clearTimeout(timer); Assets.trim(keys); return r; });
  },
  data: function (key) { var e = Assets.img[key]; return e && e.state === 'ok' ? e.data : null; },
  /* a texture of a loaded picture, or null. Kept between worlds with the
     picture; opts: repeat, mirror, aniso, flat (no mip-maps) */
  tex: function (key, opts) {
    var e = Assets.img[key];
    if (!e || e.state !== 'ok') return null;
    if (e.tex) return e.tex;
    opts = opts || {};
    var t = new THREE.Texture(e.data);
    t.format = opts.alpha ? THREE.RGBAFormat : THREE.RGBFormat;
    if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (opts.mirror) t.wrapS = THREE.MirroredRepeatWrapping;
    if (opts.flat) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
    t.anisotropy = opts.aniso === false ? 1 : (App.maxAniso || 4);
    t.needsUpdate = true;
    t.userData = { cacheKey: 'asset|' + key };       /* disposeDeep leaves it alone */
    e.tex = t;
    return t;
  },
  /* what a picture costs once it is a texture, bytes: four a pixel, mip-maps, and the picture itself */
  size: function (e) { return e.data && e.data.naturalWidth ? e.data.naturalWidth * e.data.naturalHeight * 6.5 : (e.data ? e.data.byteLength : 0); },
  /* Keep the pictures of the last few worlds, not of a whole evening's. This
     runs before the new world is built, so the one still up is spared too. */
  trim: function (keep) {
    var A = Assets, old = Object.keys(A.img).filter(function (k) { return A.img[k].state === 'ok' && keep.indexOf(k) < 0; });
    old.sort(function (a, b) { return A.img[a].at - A.img[b].at; });
    var held = old.reduce(function (n, k) { return n + A.size(A.img[k]); }, 0);
    var room = App.P ? assetsFor(App.P) : [], most = Math.min(window.innerWidth, window.innerHeight) < 600 ? 40e6 : 110e6;
    while (held > most && old.length) {
      var k = old.shift();
      held -= A.size(A.img[k]);
      if (room.indexOf(k) >= 0) continue;
      if (A.img[k].tex) A.img[k].tex.dispose();
      delete A.img[k];
    }
  }
};

/* the files a place will ask for at this detail tier */
function assetsFor(P) {
  var want = [], sky = pickSky(P, hourNow(P));
  if (sky) want.push(skyKey(sky));
  return want;
}
