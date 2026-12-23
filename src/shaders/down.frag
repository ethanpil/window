uniform sampler2D tex; uniform vec2 uStep; uniform float uFirst; varying vec2 vUv;
/// One halving of the glow's chain (Jimenez): thirteen taps in five
/// overlapping boxes, so a bright speck cannot drop in and out of it as it
/// moves. On the first, each box counts for less the brighter it is, or a
/// single glint on the water would throw a halo of its own.
float wt(vec3 c){ return mix(1.0, 1.0 / (1.0 + max(c.r, max(c.g, c.b))), uFirst); }
/// a pixel that is not a number fails the test and counts as black: it would
/// spread through every step below and take the whole frame with it
vec3 at(float x, float y){ vec3 c = texture2D(tex, vUv + vec2(x, y) * uStep).rgb; return c.r + c.g + c.b >= 0.0 ? min(c, vec3(40.0)) : vec3(0.0); }
void main(){
  vec3 a = at(-2.0, 2.0), b = at(0.0, 2.0), c = at(2.0, 2.0), d = at(-2.0, 0.0), e = at(0.0, 0.0), f = at(2.0, 0.0),
       g = at(-2.0, -2.0), h = at(0.0, -2.0), i = at(2.0, -2.0), j = at(-1.0, 1.0), k = at(1.0, 1.0), l = at(-1.0, -1.0), m = at(1.0, -1.0);
  vec3 q0 = (j + k + l + m) * 0.25, q1 = (a + b + d + e) * 0.25, q2 = (b + c + e + f) * 0.25, q3 = (d + e + g + h) * 0.25, q4 = (e + f + h + i) * 0.25;
  float w0 = wt(q0) * 0.5, w1 = wt(q1) * 0.125, w2 = wt(q2) * 0.125, w3 = wt(q3) * 0.125, w4 = wt(q4) * 0.125;
  gl_FragColor = vec4((q0 * w0 + q1 * w1 + q2 * w2 + q3 * w3 + q4 * w4) / (w0 + w1 + w2 + w3 + w4), 1.0);
}
