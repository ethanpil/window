#include "tone.glsl"
uniform vec3 uZenith, uSunCol, uSunDir, uMoonDir, uCloudL;
uniform float uTime, uSunVis, uNight, uStars, uMoonPhase, uBow, uFlash;
uniform sampler2D uSkyCloud; uniform vec2 uSkyOff;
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
  /// The deck slides (horizon.glsl), and its clouds swell and fray a little
  /// as they go. One copy gives way to the other here before there, by the
  /// same slow noise, so clouds form and dissolve and the sky never fades as
  /// a whole. The glare round the sun stays put, and so do the stars.
  float hold = adrift(d, sd) * (1.0 - uStars);
  vec2 p = d.xz / max(d.y, 0.09);
  /// the noise goes along with the clouds, at about their speed
  float n1 = texture2D(uSkyCloud, p * 0.22 + uSkyOff).r, n2 = texture2D(uSkyCloud, p * 0.27 + uSkyOff + 0.37).r;
  vec2 fray = (vec2(n1, n2) - 0.5) * 0.05;
  float w = clamp((uDeckW - 0.5) * 2.4 + 0.5 + clamp((n1 - 0.5) * 1.6, -0.7, 0.7), 0.0, 1.0);
  w = w * w * (3.0 - 2.0 * w);
  vec3 sky = unpackSky(mix(skyTap(skyUv(carried(d, (uDeck.xy + fray) * hold))), skyTap(skyUv(carried(d, (uDeck.zw + fray) * hold))), w)) * uPhotoK;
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
