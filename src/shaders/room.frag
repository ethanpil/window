#include "tone.glsl"
/// The room side: the wall, the joinery and the sill. The opening is the
/// light, an oblong of sky over an oblong of land, and its share of what each
/// point sees is worked out exactly; the sun comes in between the bars.
uniform sampler2D uMap, uNor; uniform vec3 uTint, uFill, uSkyL, uLandL; uniform float uGloss, uMetal, uBump, uVary, uPer, uEyeY;
uniform vec4 uStand[3];
varying vec3 vW, vN; varying vec2 vUv;
#include "opening.glsl"
/// Light from an oblong on a facing surface (Lambert's edge formula, with the
/// horizon handled as for a sphere of the same light).
vec3 edge(vec3 a, vec3 b){
  float c = clamp(dot(a, b), -0.9999, 0.9999);
  return cross(a, b) * (acos(c) / max(sqrt(1.0 - c * c), 1e-3));
}
float oblong(vec3 p, vec3 n, float y0, float y1){
  float z = min(uPlane, p.z - 0.006);
  vec3 a = normalize(vec3(uOpen.x, y0, z) - p), b = normalize(vec3(uOpen.z, y0, z) - p), c = normalize(vec3(uOpen.z, y1, z) - p), d = normalize(vec3(uOpen.x, y1, z) - p);
  vec3 f = -(edge(a, b) + edge(b, c) + edge(c, d) + edge(d, a)) / 6.2831853;
  float l = length(f);
  return max((l * l + dot(f, n)) / (l + 1.0), 0.0);
}
void main(){
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
  if (dot(N, V) < 0.0) N = -N;
  vec3 flatN = N, alb = uTint;
  float hollow = 1.0;
#ifdef SCAN
  vec2 suv = vUv / uPer;
  vec3 d3 = texture2D(uMap, suv).rgb, nt = texture2D(uNor, suv).rgb;
  alb *= mix(vec3(1.0), d3 * d3 * 4.0, uVary);
  /// the grain's relief, in the frame the texture itself lies in
  vec3 px = dFdx(vW), py = dFdy(vW); vec2 ux = dFdx(vUv), uy = dFdy(vUv);
  vec3 qx = cross(N, px), qy = cross(py, N), T = qy * ux.x + qx * uy.x, B = qy * ux.y + qx * uy.y;
  float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20));
  vec2 nn = (nt.xy * 2.0 - 1.0) * uBump;
  N = normalize(N + (T * nn.x + B * nn.y) * m);
  hollow = nt.b;
#else
  alb *= lin(texture2D(uMap, vUv / uPer).rgb);
#endif
  float ey = clamp(uEyeY, uOpen.y + 0.05, uOpen.w - 0.05);
  /// a surface in the plane of the glass has the light at its back
  vec3 p = vW;
  float sky = oblong(p, N, ey, uOpen.w), land = oblong(p, N, uOpen.y, ey);
  float out1 = smoothstep(uPlane + 0.01, uPlane - 0.05, p.z);
  sky = max(sky, out1 * (0.5 + 0.5 * N.y) * 0.8);
  /// corners: where the sill, the reveals and the frame meet, light is lost
  vec3 far = abs(flatN);
  float ins = step(p.z, -0.001);
  float dx = min(p.x - uOpen.x, uOpen.z - p.x), dy = p.y - uOpen.y, dz = p.z - uPlane - 0.05;
  float ao = 1.0 - 0.42 * exp(-max(dx, 0.0) * 13.0) * (1.0 - far.x) * ins;
  ao *= 1.0 - 0.42 * exp(-max(dy, 0.0) * 13.0) * (1.0 - far.y) * step(0.0, dy) * ins;
  ao *= 1.0 - 0.45 * exp(-max(dz, 0.0) * 22.0) * (1.0 - far.z) * step(0.0, dz);
  /// under the things that stand on the sill; their shade reaches into the room
  if (flatN.y > 0.6) for (int i = 0; i < 3; i++) {
    vec2 q = (p.xz - uStand[i].xy) / max(uStand[i].z, 0.01);
    float inR = exp(-dot(q, q) * 2.2);
    q.y = q.y > 0.0 ? q.y * 0.34 : q.y * 1.6;
    ao *= 1.0 - uStand[i].w * max(0.75 * inR, 0.42 * exp(-dot(q, q) * 1.4));
  }
  vec3 light = (uSkyL * sky + uLandL * land) * ao + uFill * (0.80 + 0.20 * N.y) * mix(1.0, ao, 0.7);
  float lit = sunAt(p), nl = max(dot(N, normalize(uSunDir)), 0.0);
  light += uSunCol * nl * lit;
  /// what a varnished sill or a painted bar shows of the window
  vec3 R = reflect(-V, N);
  float t = (uPlane - p.z) / min(R.z, -0.02), soft = 0.03 + abs(t) * (1.0 - uGloss) * 0.8;
  vec2 q = p.xy + R.xy * t;
  vec2 e = smoothstep(uOpen.xy - soft, uOpen.xy + soft, q) * smoothstep(uOpen.zw + soft, uOpen.zw - soft, q);
  float seen = e.x * e.y * smoothstep(0.0, -0.08, R.z) * smoothstep(0.0, 0.05, p.z - uPlane);
  vec3 mir = mix(uFill, mix(uLandL, uSkyL, smoothstep(-0.12 - soft * 0.2, 0.12 + soft * 0.2, R.y)), seen);
  vec3 F0 = mix(vec3(0.04), alb, uMetal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - max(dot(N, V), 0.0), 5.0) * uGloss;
  vec3 H = normalize(V + normalize(uSunDir));
  float pw = exp2(3.0 + 7.0 * uGloss);
  vec3 c = alb * light * (1.0 - 0.75 * uMetal) + mir * F * mix(0.35, 1.0, uGloss) * mix(1.0, ao, 0.6);
  c += uSunCol * lit * nl * F * pow(max(dot(N, H), 0.0), pw) * (pw + 8.0) * 0.04;
  gl_FragColor = vec4(tone(c * mix(0.55, 1.0, hollow)), 1.0);
}
