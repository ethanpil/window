#include "tone.glsl"
uniform sampler2D uMap; uniform vec3 uColour, uAmbCol, uSunCol;
uniform float uSpin;
varying vec2 vUv; varying float vA, vTone;
void main(){
  float a = texture2D(uMap, vUv).a;
  if (uSpin > 0.5) {
    /// pointed at both ends, with a rib down the middle
    vec2 p = vUv * 2.0 - 1.0; float w = 0.62 * (1.0 - p.x * p.x) * (1.0 + 0.25 * p.x) - abs(p.y), e = max(fwidth(w), 0.02);
    a = smoothstep(-e, e, w);
  }
  vec3 c = uColour * vTone * (uAmbCol * 1.5 + uSunCol * 0.35);
  gl_FragColor = vec4(c, a * vA * 0.9);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}
