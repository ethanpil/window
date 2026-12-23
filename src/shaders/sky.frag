#include "tone.glsl"
uniform vec3 uZenith, uHorizon, uHorizonAway, uSunCol, uSunDir, uCloudL, uCloudD, uMoonDir;
uniform float uTime, uCover, uSoft, uCloudOp, uScale, uSunVis, uNight, uMoonPhase, uBow;
uniform vec2 uOff1, uOff2;
uniform sampler2D uCloudTex;
varying vec3 vDir;
#include "horizon.glsl"
#include "stars.glsl"
void main(){
  vec3 d = normalize(vDir);
  float h = max(d.y, 0.0);
  /// the same horizon the land fades to (horizonAt in common.glsl)
  vec3 hor = horizonMix(d, uHorizonAway, uHorizon, uSunDir);
  vec3 sky = mix(hor, uZenith, pow(h, 0.45));
  sky = mix(sky, hor * 0.86, smoothstep(0.0, -0.14, d.y));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  float ang = acos(clamp(sd, -1.0, 1.0));
  float disk = 1.0 - smoothstep(0.0085, 0.017, ang);
  /// Mie: a broad warm glow spreads from the sun, strongest low in the sky
  sky += uSunCol * (pow(sd, 220.0) * 0.55 + pow(sd, 12.0) * 0.16 + pow(sd, 3.0) * 0.10 * (1.2 - h) + disk * 14.0) * uSunVis;
  sky = mix(sky, hor * 1.04, smoothstep(0.22, 0.0, d.y) * 0.40);
  if (uNight > 0.01) sky = nightSky(sky, d);
  float band = smoothstep(0.005, 0.20, d.y);
  /// Toward the horizon the deck is too far to resolve: instead of fading
  /// it out (which left a clear band under every overcast), it turns into
  /// its own average cover, hazed toward the horizon colour.
  float far = 1.0 - smoothstep(0.03, 0.22, d.y);
  float above = smoothstep(-0.03, 0.004, d.y);
  vec2 p = d.xz / max(d.y, 0.055);
  vec2 uv = p * uScale;
  /// the deck: two octaves at one height
  float n = texture2D(uCloudTex, uv * 0.55 + uOff1).r * 0.58
          + texture2D(uCloudTex, uv * 1.37 + uOff2).r * 0.42;
  /// a lower, faster, darker scud in front of it: the parallax is in the
  /// different drift rates and the different projection scale
  vec2 uvLo = p * uScale * 1.9 + uOff2 * 2.6 + vec2(0.27, 0.71);
  float nLo = texture2D(uCloudTex, uvLo).r;
  float scud = smoothstep(uCover + 0.22, uCover + 0.40, nLo) * band * 0.55 * uCloudOp * smoothstep(0.02, 0.35, d.y);
  float covM = smoothstep(uCover - 0.35, uCover + uSoft + 0.25, 0.5);
  float cov = mix(smoothstep(uCover, uCover + uSoft, n), covM, far) * above * uCloudOp;
  float thick = smoothstep(uCover - 0.06, uCover + 0.34, n);
  /// sample the cloud again a little toward the sun; where density falls
  /// off in that direction we are on the lit face, else in its own shadow
  vec2 toSun = normalize(uSunDir.xz + vec2(1e-4)) * 0.011;
  float n2 = texture2D(uCloudTex, uv * 0.55 + uOff1 + toSun).r * 0.58
           + texture2D(uCloudTex, uv * 1.37 + uOff2 + toSun * 2.5).r * 0.42;
  /// Lit faces: density falling off toward the sun, and Beer-Lambert through
  /// the cloud between here and the sun, with a powder term so thin wisps
  /// are not the brightest part
  float beer = exp(-max(n2 - uCover, 0.0) * 6.0);
  float powder = 1.0 - exp(-max(n - uCover, 0.0) * 8.0);
  float litFace = (smoothstep(-0.03, 0.09, n - n2) * 0.5 + beer * mix(0.55, 1.0, powder) * 0.5) * uSunVis;
  vec2 uvHi = p * uScale * 0.36 + uOff1 * 0.55 + vec2(0.61, 0.13);
  float nHi = texture2D(uCloudTex, uvHi).r;
  float cirrus = smoothstep(uCover + 0.14, uCover + 0.36, nHi) * band * 0.5 * uCloudOp;
  sky = mix(sky, mix(uCloudL, uSunCol, 0.12) * 1.02, cirrus);
  /// the thick middle of a cloud is its flat underside, darker
  vec3 cc = mix(uCloudL, uCloudD * 0.92, thick * 0.95);
  cc = mix(cc * 0.82, cc * 1.10 + uSunCol * 0.08, litFace);
  cc += uSunCol * pow(sd, 7.0) * 0.30 * (1.0 - thick) * uSunVis;
  cc = mix(cc, mix(mix(uCloudL, uCloudD, 0.45), hor, 0.55), far);
  sky = mix(sky, cc, clamp(cov, 0.0, 1.0));
  sky = mix(sky, uCloudD * 0.82, scud);
  if (uBow > 0.001) sky += rainbow(d) * uBow;
  gl_FragColor = vec4(sky, 1.0);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}
