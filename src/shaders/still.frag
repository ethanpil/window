#include "tone.glsl"
/// Things on the sill, lit from the window behind them out of six baked
/// answers (see plants.frag): most of the light comes from behind and above.
uniform sampler2D uMap, uLit, uLit2; uniform vec3 uFill, uSkyL, uLandL;
varying vec2 vUv; varying vec3 vP, vW;
#include "opening.glsl"
void main(){
  vec4 t = texture2D(uMap, vUv);
  float a = clamp((t.a - 0.45) / max(fwidth(t.a), 0.15) + 0.5, 0.0, 1.0);
  if (a < 0.04) discard;
  vec3 A = texture2D(uLit, vUv).rgb, B = texture2D(uLit2, vUv).rgb;
  if (vP.x < 0.0) A.rg = A.gr;       /// a mirrored picture
  A *= A * 1.5; B.xy *= B.xy * 1.5;
  float under = min(A.r, A.g) * 0.6, x = vP.z / max(uOpen.z, 0.1);
  /// the further to one side it stands, the more the window is on its other side
  vec3 win = uSkyL * (0.46 * B.g + 0.34 * A.b) + uLandL * (0.30 * B.g + 0.10 * under)
    + mix(uSkyL, uLandL, 0.4) * (A.r * (0.22 - 0.18 * x) + A.g * (0.22 + 0.18 * x));
  vec3 light = win + uFill * (0.55 * B.r + 0.25 * (A.r + A.g) + 0.2 * A.b);
  vec3 d = normalize(uSunDir), w = d * d;
  light += uSunCol * sunAt(vW) * (w.x * (d.x > 0.0 ? A.r : A.g) + w.y * A.b + w.z * B.g);
  gl_FragColor = vec4(tone(lin(t.rgb) * light), a);
}
