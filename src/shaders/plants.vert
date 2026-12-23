attribute vec3 iPos; attribute vec4 iAttr, iRect; attribute vec3 iTint;
uniform float uTime, uWind, uGust, uFogDensity, uShadow, uSway, uSnow; uniform vec2 uFar;
uniform vec2 uWindDir; uniform vec3 uCamPos, uSunCol, uAmbCol, uFogCol, uSunDir;
varying vec2 vUv; varying vec4 vHz; varying vec3 vSun, vSunCol, vUp, vSide, vDown, vTint; varying vec2 vFlut;
#include "common.glsl"
/// A plant is a picture that turns to face the window. iAttr: height, width
/// over height (negative: mirrored), a number of its own, how far it sways.
void main(){
  float size = iAttr.x;
#ifdef NEAR
  float dCam = length(iPos - cameraPosition), gone = smoothstep(uFar.x, uFar.y, dCam);
  size *= (1.0 - gone) * (1.0 - 0.75 * smoothstep(0.12, 0.55, uSnow));
#endif
  float wide = abs(iAttr.y), flip = sign(iAttr.y), ph = iAttr.z;
  vec3 toCam = normalize(vec3(uCamPos.x - iPos.x, 0.0, uCamPos.z - iPos.z));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
  vec3 up = vec3(0.0, 1.0, 0.0);
#ifdef NEAR
  /// looked down on, a clump leans back to meet the eye
  vec3 e = normalize(uCamPos - iPos); up = normalize(mix(up, cross(e, right), 0.6));
#endif
  vec3 lp = right * position.x * size * wide + up * position.y * size;
  float gust = gustWave(iPos.xz, uWindDir, uTime, 0.10, 0.9, 0.0);
  float sway = gust * 0.5 + sin(uTime * 0.62 + ph) * 0.35 + sin(uTime * 1.27 + ph * 2.1 + position.x) * 0.15;
  lp.xz += uWindDir * (sway + 0.35) * uWind * (0.35 + 0.75 * uGust) * position.y * position.y * size * uSway * iAttr.w;
  vec3 wp = iPos + lp;
  vUv = iRect.xy + vec2(uv.x * flip + 0.5 - 0.5 * flip, uv.y) * iRect.zw;
  vFlut.y = uv.y;
  vFlut.x = uWind * (0.4 + 0.6 * uGust) * smoothstep(0.12, 0.6, uv.y) * iRect.w * 0.0016;
  /// the sun as the picture sees it: to its right, above it, in front of it
  vec3 L = normalize(uSunDir);
  vSun = vec3(dot(L, right) * flip, L.y, dot(L, toCam));
  vec2 bk = bakedRG(iPos.xz);
  vSunCol = uSunCol * mix(1.0 - uShadow, 1.0, cloudShade(iPos.xz, uTime)) * 
#ifdef NEAR
    mix(0.03, 1.0, bk.x);
#else
    /// a shadow that lies on the ground here reaches only so far up a tree
    mix(mix(0.05, 1.0, bk.x), 1.0, smoothstep(0.2, 0.9, uv.y) * 0.6);
#endif
  vec3 amb = uAmbCol * mix(1.0, bk.y, 0.5 * (1.0 - uv.y));
  vUp = amb; vSide = hemi(vec3(0.0), amb); vDown = uGroundCol;
  vTint = iTint;
  vec4 mv = modelViewMatrix * vec4(wp, 1.0);
  vHz.w = fogAmtH(-mv.z, uFogDensity, wp.y);
  vHz.rgb = hazeAt(uFogCol, normalize(wp - cameraPosition), uSunDir, uSunCol, vHz.w);
  gl_Position = projectionMatrix * mv;
}
