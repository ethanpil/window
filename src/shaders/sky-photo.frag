#include "tone.glsl"
uniform vec3 uZenith, uSunCol, uSunDir, uMoonDir, uCloudL;
uniform float uTime, uSunVis, uNight, uStars, uMoonPhase, uBow, uFlash;
uniform vec2 uDrift;
varying vec3 vDir;
#include "horizon.glsl"
#include "stars.glsl"
/// Eight bits a channel is not enough for a clear evening sky: where the fine
/// picture and its own soft average agree to within a step or so there is no
/// detail, only the staircase, and the average, which is smooth, is used.
vec3 skyTap(vec2 uv){
  vec3 a = texture2D(uSkyPhoto, uv).rgb, b = texture2D(uSkyPhoto, uv, 5.0).rgb;
  vec3 k = smoothstep(vec3(0.008), vec3(0.028), abs(a - b));
  return mix(b, a, max(k.r, max(k.g, k.b)));
}
void main(){
  vec3 d = normalize(vDir), sd = normalize(uSunDir);
  float ang = acos(clamp(dot(d, sd), -1.0, 1.0));
  /// The clouds move. The picture is carried along the wind as a deck
  /// overhead would be, sliding slower the lower it is seen, for forty
  /// seconds, while a second copy half a cycle behind fades in over it, so it
  /// drifts for ever and never runs out. The glare round the sun stays put,
  /// and so do the stars.
  float ph = fract(uTime / 40.0), ph2 = fract(ph + 0.5);
  float hold = smoothstep(0.06, 0.24, ang) * (1.0 - uStars) * smoothstep(0.0, 0.10, d.y);
  vec2 p = d.xz / max(d.y, 0.09);
  vec3 d1 = normalize(vec3(p.x - uDrift.x * (ph - 0.5) * hold, 1.0, p.y - uDrift.y * (ph - 0.5) * hold));
  vec3 d2 = normalize(vec3(p.x - uDrift.x * (ph2 - 0.5) * hold, 1.0, p.y - uDrift.y * (ph2 - 0.5) * hold));
  float low = smoothstep(0.09, 0.11, d.y);
  d1 = normalize(mix(d, d1, low)); d2 = normalize(mix(d, d2, low));
  float w = abs(ph * 2.0 - 1.0);
  vec3 sky = unpackSky(mix(skyTap(skyUv(d1)), skyTap(skyUv(d2)), w)) * uPhotoK;
  sky = mix(sky, uZenith, smoothstep(0.62, 0.80, d.y));
  /// the land's haze and the sky meet at the horizon in one colour
  sky = mix(horizonMix(d, vec3(0.0), vec3(0.0), sd), sky, smoothstep(-0.012, 0.045, d.y));
  float disk = 1.0 - smoothstep(0.0060, 0.0078, ang);
  sky += uSunCol * uSunVis * (disk * 26.0 + 0.9 * exp(-ang * 46.0) + 0.10 * exp(-ang * 9.0));
  if (uNight > 0.01) sky = nightSky(sky, d);
  sky = mix(sky, vec3(0.80, 0.86, 1.0) * 1.3, uFlash * 0.6);
  if (uBow > 0.001) sky += rainbow(d) * uBow;
  gl_FragColor = vec4(tone(sky), 1.0);
}
