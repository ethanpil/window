attribute vec3 iAttr;
uniform float uTime, uWind, uFogDensity, uScale, uSpray;
uniform vec2 uWindDir; uniform vec3 uCamPos, uOrigin, uFogCol, uSunDir, uSunCol, uAmbCol;
varying float vA; varying vec2 vUv; varying vec3 vTint, vSun, vAmb, vTo;
#include "common.glsl"
void main(){
  float life = fract(iAttr.x + uTime * 0.055);
  float rise = life * uScale * mix(2.6, 0.75, uSpray);
  vec3 wp = uOrigin + vec3(0.0, rise, 0.0);
  /// the wind bends the column over as it climbs
  wp.xz += uWindDir * life * life * uScale * mix(2.2 + 5.0 * uWind, 0.4 + 0.9 * uWind, uSpray);
  wp.xz += uSpray * vec2(fract(iAttr.y * 3.7) * 2.0 - 1.0, 0.5 * fract(iAttr.y * 9.1)) * sqrt(life) * uScale * 0.9;
  wp.x += sin(uTime * 0.5 + iAttr.y) * life * uScale * 0.30;
  float size = uScale * (0.16 + life * 0.85) * iAttr.z;
  vec3 toCam = normalize(uCamPos - wp);
  vec3 right = normalize(cross(vec3(0.0,1.0,0.0), toCam));
  vec3 up = normalize(cross(toCam, right));
#ifdef PUFFS
  /// the picture is lit from its right: turned over when the sun is to the left
  vec3 L = normalize(uSunDir); float sx = dot(L, right), flip = sx < 0.0 ? -1.0 : 1.0;
  size *= 1.7;
  float rs = sin(iAttr.y * 3.0) * 0.45, rc = cos(rs);
  vec2 q = vec2(position.x * rc - position.y * rs, position.x * rs + position.y * rc);
  vec3 p = wp + right * q.x * size + up * q.y * size;
  vTo = vec3(abs(sx), max(L.y, 0.0), dot(L, toCam));
  vSun = uSunCol; vAmb = uAmbCol;
  float pick = floor(fract(iAttr.y * 5.37) * 8.0);
  vA = smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.30, 1.0, life)) * 0.62;
  vTint = vec3(0.0);
  vUv = (vec2(mod(pick, 4.0), floor(pick / 4.0)) + clamp(vec2((uv.x - 0.5) * flip + 0.5, uv.y), 0.004, 0.996)) * vec2(0.25, 0.5);
#else
  vec3 p = wp + right * position.x * size + up * position.y * size;
  vA = smoothstep(0.0, 0.10, life) * (1.0 - smoothstep(0.35, 1.0, life)) * 0.42;
  vSun = vAmb = vTo = vec3(0.0);
  vTint = uAmbCol * 1.2 + uSunCol * 0.55 * max(uSunDir.y, 0.0);
  vUv = uv;
#endif
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vA *= 1.0 - fogAmt(-mv.z, uFogDensity);
  vA *= mix(1.0, 0.34, uSpray);
  gl_Position = projectionMatrix * mv;
}
