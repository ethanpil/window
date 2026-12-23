#include "tone.glsl"
uniform sampler2D uMap, uNorm; uniform vec3 uSunCol, uAmbCol;
varying vec2 vUv; varying float vFog, vFlip, vSh; varying vec3 vHaze, vSun;
#include "common.glsl"
void main(){
  vec4 t = texture2D(uMap, vUv);
  float a = clamp((t.a - 0.45) / max(fwidth(t.a), 0.2) + 0.5, 0.0, 1.0);
  if (a < 0.05) discard;
  vec3 n = normalize(texture2D(uNorm, vUv).xyz * 2.0 - 1.0 + vec3(0.0, 0.0, 1e-3));
  n.x *= vFlip;
  /// a coat is soft: the light wraps a little way round, and the edge of the
  /// animal glows when the sun is behind it
  float d = max((dot(n, vSun) + 0.18) / 1.18, 0.0);
  float rim = pow(1.0 - max(n.z, 0.0), 3.0) * max(-vSun.z, 0.0) * 0.5;
  vec3 col = lin(t.rgb) * (hemi(vec3(0.0, n.y, 0.0), uAmbCol) + uSunCol * (d + rim) * vSh);
  gl_FragColor = vec4(tone(mix(col, vHaze, vFog)), a);
}
