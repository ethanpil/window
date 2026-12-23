uniform sampler2D tex; uniform vec2 uStep; uniform float uGain; varying vec2 vUv;
/// and one doubling back up, a soft tent, added to the level above it
void main(){
  vec3 c = texture2D(tex, vUv).rgb * 4.0;
  c += (texture2D(tex, vUv + vec2(uStep.x, 0.0)).rgb + texture2D(tex, vUv - vec2(uStep.x, 0.0)).rgb
      + texture2D(tex, vUv + vec2(0.0, uStep.y)).rgb + texture2D(tex, vUv - vec2(0.0, uStep.y)).rgb) * 2.0;
  c += texture2D(tex, vUv + uStep).rgb + texture2D(tex, vUv - uStep).rgb
     + texture2D(tex, vUv + vec2(uStep.x, -uStep.y)).rgb + texture2D(tex, vUv + vec2(-uStep.x, uStep.y)).rgb;
  gl_FragColor = vec4(c / 16.0 * uGain, 1.0);
}
