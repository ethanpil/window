#include "tone.glsl"
/// The glass itself, and the frost on it: a faint veil of what the panes catch.
uniform sampler2D uMap; uniform vec3 uSkyL; uniform float uOpacity, uFrost;
varying vec3 vW, vN; varying vec2 vUv;
void main(){
  vec4 t = texture2D(uMap, vUv);
  vec3 c = mix(lin(t.rgb) * uSkyL * 0.55, vec3(0.86, 0.92, 0.98) * uSkyL * 1.05, uFrost);
  gl_FragColor = vec4(tone(c), mix(1.0, t.a, uFrost) * uOpacity);
}
