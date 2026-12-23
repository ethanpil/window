uniform sampler2D tex, bloom; uniform float uTime; uniform vec2 uBloom; uniform vec2 uRes, uTexel; varying vec2 vUv;
#include "film.glsl"
void main(){
  /// The frame is drawn larger than the screen: four taps bring it down,
  /// each counting for less the brighter it is, so an edge against the sun
  /// is a smooth edge once developed.
  vec2 o = uTexel * 0.36;
  vec3 s0 = texture2D(tex, vUv + vec2(-o.x, -o.y)).rgb, s1 = texture2D(tex, vUv + vec2(o.x, -o.y)).rgb,
       s2 = texture2D(tex, vUv + vec2(-o.x, o.y)).rgb, s3 = texture2D(tex, vUv + vec2(o.x, o.y)).rgb;
  vec4 w = 1.0 / (1.0 + vec4(dot(s0, vec3(0.33)), dot(s1, vec3(0.33)), dot(s2, vec3(0.33)), dot(s3, vec3(0.33))));
  vec3 c = (s0 * w.x + s1 * w.y + s2 * w.z + s3 * w.w) / dot(w, vec4(1.0));
  /// glow: the share of the light a lens scatters, spread over five widths
  c = c * (1.0 - uBloom.x) + texture2D(bloom, vUv).rgb * uBloom.y;
  /// a lens passes a little less light toward its corners
  vec2 q = vUv - 0.5;
  c *= 1.0 - 0.42 * dot(q, q);
  c = develop(c);
  /// grain, finest in the light; it also hides the last steps of eight bits
  float g = fract(sin(dot(floor(vUv * uRes) + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  c += g * 0.016 * (1.0 - 0.65 * dot(c, vec3(0.3, 0.59, 0.11)));
  gl_FragColor = vec4(c, 1.0);
}
