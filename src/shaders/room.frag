#include "tone.glsl"
/// The room side: the wall, the joinery and the sill. The opening is the
/// light. How much of its sky a point sees is worked out from where the point
/// is, so the reveals and the sill glow and the face turned to us does not.
uniform sampler2D uMap; uniform vec3 uTint, uFill, uSkyL, uSunDir, uSunCol; uniform vec4 uOpen; uniform float uGloss;
varying vec3 vW, vN; varying vec2 vUv;
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 alb = lin(texture2D(uMap, vUv).rgb) * uTint;
  /// the opening as a light: from its nearest edge to its middle, averaged,
  /// so a reveal is lit by the far side of it and the sill by all of it
  vec3 mid = vec3((uOpen.xy + uOpen.zw) * 0.5, -0.45), near = vec3(clamp(vW.xy, uOpen.xy + 0.12, uOpen.zw - 0.12), -0.45);
  vec3 L1 = normalize(mid - vW), L2 = normalize(near - vW);
  float outK = smoothstep(0.30, -0.45, vW.z);
  float sky = (max(dot(N, L1), 0.0) + max(dot(N, L2), 0.0)) * 0.5 * mix(0.22, 0.85, outK) + 0.10 * outK;
  float sun = max(dot(N, normalize(uSunDir)), 0.0) * smoothstep(0.02, -0.12, vW.z);
  vec3 light = uFill * (0.72 + 0.28 * N.y) + uSkyL * sky * 0.85 + uSunCol * sun * 0.8;
  float F = 0.04 + 0.60 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N);
  vec3 c = alb * light + mix(uFill * 0.5, uSkyL, smoothstep(0.05, -0.35, R.z)) * F * uGloss * outK;
  gl_FragColor = vec4(tone(c), 1.0);
}
