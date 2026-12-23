attribute vec3 iPos; attribute vec4 iAttr;
uniform float uTime, uFogDensity, uShadow, uTall, uRow, uDown, uSpeed, uOther;
uniform vec3 uCamPos, uSunDir, uSunCol, uAmbCol, uFogCol;
varying vec2 vUv; varying float vFog, vFlip, vSh; varying vec3 vHaze, vSun;
#include "common.glsl"
#ifdef HERD
attribute vec2 iGrad;
#include "wander.glsl"
#endif
/// A real animal, modelled and drawn from ten sides (tools/bake/beasts.py):
/// five ways of facing between toward us and away, mirrored for the other
/// side, and each of those with its head up or down.
void main(){
  float ph = iAttr.y, size = iAttr.x * uTall;
#ifdef HERD
  float t = uTime * uSpeed * iAttr.z + ph;
  vec3 wp = wander(iPos, iGrad, t, ph);
  vec2 head = wanderVel(t, ph);
  vec2 bk = bakedRG(wp.xz);
  /// feeding for long stretches, looking around now and then
  float down = step(fract(t * 0.6 + ph * 0.13), uDown);
#else
  /// ducks paddle in slow arcs and bob; a heron barely moves at all
  float t = uTime * iAttr.z * 0.10 + ph;
  vec3 wp = iPos;
  wp.x += (sin(t) * 2.6 + sin(t * 0.43 + ph) * 1.5) * uSpeed;
  wp.z += (cos(t * 0.77 + ph) * 2.2 + cos(t * 0.31) * 1.2) * uSpeed;
  wp.y += sin(uTime * 0.5 + ph) * 0.012 * uSpeed;
  vec2 head = mix(vec2(cos(ph), sin(ph)), vec2(cos(t) * 2.6 + 0.43 * cos(t * 0.43 + ph) * 1.5, -0.77 * sin(t * 0.77 + ph) * 2.2 - 0.31 * sin(t * 0.31) * 1.2), uSpeed);
  vec2 bk = vec2(1.0);
  float down = step(fract(uTime * 0.045 + ph * 0.7), uDown);
#endif
  vec3 toCam = normalize(vec3(uCamPos.x - wp.x, 0.0, uCamPos.z - wp.z));
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), toCam));
  head = normalize(head + vec2(1e-4, 0.0));
  float side = floor(acos(clamp(dot(head, toCam.xz), -1.0, 1.0)) / 0.7853982 + 0.5);
  vFlip = dot(head, right.xz) < 0.0 ? -1.0 : 1.0;
  float row = uRow + step(fract(ph * 7.3), uOther);
  vUv = vec2((side + 5.0 * down + 0.5 + position.x * vFlip) / 10.0, 1.0 - (row + 1.0 - position.y) / 8.0);
  vec3 p = wp + (right * position.x * 1.25 + vec3(0.0, position.y - 0.08, 0.0)) * size;
  vSh = mix(1.0 - uShadow, 1.0, cloudShade(wp.xz, uTime)) * mix(0.03, 1.0, bk.x);
  vSun = vec3(dot(uSunDir, right), uSunDir.y, dot(uSunDir, toCam));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vFog = fogAmtH(-mv.z, uFogDensity, p.y);
  vHaze = hazeAt(uFogCol, normalize(p - cameraPosition), uSunDir, uSunCol, vFog);
  gl_Position = projectionMatrix * mv;
}
