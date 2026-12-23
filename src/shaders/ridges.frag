#include "tone.glsl"
uniform vec3 uFogCol, uFogAway, uSunCol, uSunDir, uAmbCol, uWood, uCrag, uOpen; uniform float uHazeK, uHeight, uSnowCap, uSnow, uShadow;
varying vec3 vW, vN; varying float vFar;
#include "horizon.glsl"
/// Hills forty kilometres deep, drawn small and near: lit as ground, then
/// given the air that would lie in front of them.
void main(){
  vec3 vd = normalize(vW - cameraPosition), n = normalize(vN), sd = normalize(uSunDir);
  if (n.y < 0.0) n = -n;
  vec3 hor = horizonMix(vd, uFogAway, uFogCol, uSunDir);
  float hN = vW.y / uHeight;
  /// woods on the gentle slopes, open ground on the tops, crag where it is steep
  float steep = smoothstep(0.80, 0.55, n.y);
  vec3 c = mix(mix(uWood, uOpen, smoothstep(0.25, 0.65, hN)), uCrag, steep);
  float lie = smoothstep(uSnowCap, uSnowCap + 0.16, hN + (n.y - 0.75) * 0.5);
  lie = max(lie, smoothstep(0.35, 0.75, uSnow) * smoothstep(0.45, 0.75, n.y));
  c = mix(c, vec3(0.78, 0.82, 0.88), lie * (1.0 - 0.45 * steep));
  /// (ambient falls off in the gullies, whose sides see half the sky)
  c *= uAmbCol * (0.35 + 0.65 * n.y * n.y) + uSunCol * 1.15 * max(dot(n, sd), 0.0) * (1.0 - 0.6 * uShadow);
  /// the valleys hold the haze; summits stand clearer
  float haze = clamp(mix(0.40, 0.86, pow(vFar, 0.8)) + 0.10 * smoothstep(0.45, 0.0, hN), 0.0, 0.97);
  c = mix(c, hor, haze) + uSunCol * pow(max(dot(vd, sd), 0.0), 3.0) * uHazeK * 0.02;
  /// the near edge comes out of the land's own haze
  gl_FragColor = vec4(tone(mix(hor, c, smoothstep(0.0, 0.07, vFar))), 1.0);
}
