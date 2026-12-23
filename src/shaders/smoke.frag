#include "tone.glsl"
varying float vA; varying vec2 vUv; varying vec3 vTint, vSun, vAmb, vTo;
#ifdef PUFFS
uniform sampler2D uMap;
#endif
void main(){
#ifdef PUFFS
  /// thickness, and its own shade with the sun beside it and above it
  vec3 t = texture2D(uMap, vUv).rgb;
  float a = vA * t.r;
  if (a < 0.004) discard;
  vec3 w = vTo * vTo;
  /// in front of the sun it glows where it is thin
  float lit = w.x * t.g + w.y * t.b + w.z * (vTo.z > 0.0 ? 0.85 : 1.6 * (1.0 - t.r) + 0.15);
  gl_FragColor = vec4(tone(0.82 * (vSun * lit * 0.55 + vAmb * (0.55 + 0.45 * t.b))), a);
#else
  float d = length(vUv - 0.5);
  float a = vA * (1.0 - smoothstep(0.14, 0.5, d));
  if (a < 0.004) discard;
  gl_FragColor = vec4(tone(vTint * 0.92), a);
#endif
}
