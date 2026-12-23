#include "tone.glsl"
uniform sampler2D uMap, uLit, uLit2; uniform float uTime, uSnow, uLeafK, uLeafL; uniform vec2 uTexel;
#ifdef PETAL
uniform vec3 uPetal; uniform float uPetalL;
#endif
varying vec2 vUv; varying vec4 vHz; varying vec3 vSun, vSunCol, vUp, vSide, vDown, vTint; varying vec2 vFlut;
#ifndef NEAR
varying vec4 vBough;
#endif
/// Lit from six baked answers (tools/bake/plants.py): how bright each point
/// is with a wide sun to the left, right, above, in front and behind it, its
/// own shade and the light through its leaves included. A sun anywhere is the
/// three it lies between, by the squares of its direction, which sum to one.
void main(){
  /// leaves shiver: a few texels, more the higher up the plant
  vec2 uvw = vUv + vFlut.x * vec2(sin(uTime * 2.3 + vUv.y * 170.0 + vUv.x * 60.0), 0.6 * sin(uTime * 2.9 + vUv.x * 210.0));
  float inside = 1.0;
#ifndef NEAR
  /// boughs rise and fall, each side and storey in its own time, more the
  /// further they reach from the trunk
  float reach = smoothstep(0.03, 0.42, abs(vBough.x)), q = uTime * 1.6 + vBough.y + vBough.x * 5.0 + vFlut.y * 4.0;
  vec2 bob = vFlut.x / vBough.w * 8.0 * reach * vec2(0.5 * sin(q * 0.77 + 1.3), sin(q) + 0.4 * sin(q * 1.9 + vFlut.y * 6.0));
  uvw += bob * vBough.zw;
  inside = step(abs(vBough.x + bob.x), 0.5) * step(vFlut.y + bob.y, 1.0);      /* not into the next picture */
#endif
  vec4 t = texture2D(uMap, uvw);
  /// mip-maps thin fine twigs out: hold the outline to a pixel's width, and
  /// let the smaller sizes keep their cover
  vec2 px = max(abs(dFdx(vUv)), abs(dFdy(vUv))) * uTexel;
  float lod = clamp(log2(max(max(px.x, px.y), 1.0)), 0.0, 5.0);
  float a = clamp((t.a * (1.0 + 0.22 * lod) - 0.42) / max(fwidth(t.a), 0.22) + 0.5, 0.0, 1.0);
#ifdef NEAR
  /// the foot of a clump melts into the ground it grows from
  a *= smoothstep(0.02, 0.34, vFlut.y);
#endif
  a *= inside;
  if (a < 0.04) discard;
  vec3 A = texture2D(uLit, uvw).rgb, B = texture2D(uLit2, uvw).rgb;
  A *= A * 1.5; B.xy *= B.xy * 1.5;
  float under = min(A.r, A.g) * 0.6;
  vec3 w = vSun * vSun, c = lin(t.rgb);
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(c, vTint * lum / uLeafL, B.b * uLeafK);
#ifdef BELLS
  /// flowers too small to tell from the leaves by the pixel: both take their own colour outright
  c = mix(c, lum * mix(uPetal / uPetalL, vTint / uLeafL, B.b), 0.94);
#elif defined(PETAL)
  c = mix(c, uPetal * lum / uPetalL, (1.0 - B.b) * 0.92);
#endif
  float front = w.x * (vSun.x > 0.0 ? A.r : A.g) + w.y * (vSun.y > 0.0 ? A.b : under) + w.z * max(sign(vSun.z), 0.0) * B.r;
  /// light that came through a leaf has lost its blue
  vec3 thru = w.z * max(-sign(vSun.z), 0.0) * B.g * mix(vec3(1.0), vec3(1.25, 1.15, 0.55), B.b);
  /// a grey sky all round is the six together, each two thirds of its own
  vec3 sky = 0.667 * (A.b * vUp + (A.r + A.g + B.r + B.g) * vSide + under * vDown);
  /// snow lies where light falls from straight above
#ifdef NEAR
  /// a dusting whitens the tips only; the sward goes white with the ground
  float laid = smoothstep(0.08, 0.42, uSnow) * smoothstep(0.02, 0.16, A.b) + 0.5 * uSnow * smoothstep(0.55, 1.0, vFlut.y);
#else
  float laid = uSnow * smoothstep(0.02, 0.16, A.b + 0.03 * uSnow);
#endif
  c = mix(c, vec3(0.80, 0.84, 0.90), min(laid, 1.0) * 0.92);
  vec3 col = c * (vSunCol * (front + thru) + sky);
  gl_FragColor = vec4(mix(col, vHz.rgb, vHz.w), a);
  gl_FragColor.rgb = tone(gl_FragColor.rgb);
}
