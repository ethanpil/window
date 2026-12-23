/* ============================================================
   8. layout / framing
   ============================================================ */
var resizeTimer = null;
function layout() {
  if (!App.P || !App.camera || !App.renderer) return;
  var w = window.innerWidth, h = window.innerHeight;
  var P = App.P, cam = App.camera, r = App.renderer;
  /* A view that has not been laid out yet reports no size at all, and 0/0 is
     NaN. That ran on through the window sizing into the wall texture, where a
     non-finite gradient throws, and the throw left the view black for good.
     Carry on with a plain square until a real size arrives. */
  cam.aspect = (w > 0 && h > 0) ? w / h : 1;
  var changed = sizeWindow(P, cam.aspect);
  App.camDist = P.win.dist;

  cam.position.set(0, P.win.cy, App.camDist);
  cam.lookAt(0, P.win.cy - PITCH * (20 + App.camDist), -20);
  cam.updateProjectionMatrix();
  r.setPixelRatio(qualityRatio());
  r.setSize(Math.max(1, w), Math.max(1, h), false);
  setupPost();
  FX.resize();

  /* the opening changes shape with the screen, so the joinery is rebuilt --
     debounced, since this regenerates geometry and textures */
  if (changed && App.room) {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuildRoom, 220);
  }
}
function rebuildRoom() {
  if (!App.room || !App.P || switching) return;
  App.scene.remove(App.room);
  disposeDeep(App.room);
  App.room = null;
  buildRoom(App.scene, App.P, App.U);
  updateWeather(App.t);
}
/* Drawn pixels for each CSS pixel. A tier has a ratio of its own, and a range
   of whole pictures it is good for, in megapixels: a phone's small screen gets
   its fine pixels even at a low tier, and a wall of a monitor is drawn a
   little softer rather than slowly. */
var SHARP = [[0.8, 2.2], [1.3, 3.8], [2.2, 6.5], [3.6, 12]];
function qualityRatio() {
  var dpr = window.devicePixelRatio || 1, mp = window.innerWidth * window.innerHeight / 1e6 || 1, m = SHARP[App.qTier] || SHARP[1];
  var step = [1, 0.86, 0.72, 0.60][Math.min(App.quality, 3)];
  return Math.max(0.55, Math.min(dpr, clamp(Q().pixel, Math.sqrt(m[0] / mp), Math.sqrt(m[1] / mp))) * step);
}
/* The detail to begin with, by what the graphics are called: a first guess,
   which the frame times then correct (govern, in the loop). */
function guessTier(gl) {
  var name = '';
  try {
    name = String(gl.getParameter(gl.RENDERER));
    var x = /^(webkit webgl|mozilla)?$/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info');
    if (x) name = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL));
  } catch (e) {}
  var phone = Math.min(window.screen.width, window.screen.height) < 600, touch = (navigator.maxTouchPoints || 0) > 1;
  if (/swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)) return 0;
  if (phone || (touch && /adreno|mali|powervr|xclipse/i.test(name))) return /mali-[4t]|adreno.*\b[2-5]\d\d\b|powervr/i.test(name) || (navigator.deviceMemory || 4) < 3 ? 0 : 1;
  if (/rtx|radeon rx|radeon pro|geforce gtx 1[06-9]|arc\(?.*\ba\d|apple m\d/i.test(name)) return 2;
  if (/intel.*(hd graphics|gma)|geforce [2-7]\d\d\b/i.test(name) && !/iris|uhd/i.test(name)) return 0;
  return 1;
}
/* the most detail auto may try: a phone's screen shows no more */
function topTier() { return Math.min(window.screen.width, window.screen.height) < 600 ? 2 : QUALITY.length - 1; }
