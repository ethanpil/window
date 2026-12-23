#include "tone.glsl"
uniform float uNight;
varying vec3 vCol; varying vec3 vMir; varying float vFog; varying vec3 vHaze; varying vec3 vLoc; varying float vEnd; varying vec4 vPart; varying vec2 vKind;
/// inside the band lo..hi, by the pixel's own footprint
float band(float x, float lo, float hi){ float f = fwidth(x) + 1e-4; return smoothstep(lo - f, lo + f, x) * (1.0 - smoothstep(hi - f, hi + f, x)); }
void main(){
  vec3 c = vCol; float p = vPart.x, truck = vKind.x;
  vec3 dark = vec3(0.006, 0.007, 0.008) + vMir;
  /// a car's windows: glass between the pillars, the middle one on its sides
  if (p > 0.5 && p < 1.5) {
    float side = 1.0 - smoothstep(0.45, 0.6, abs(vEnd));
    float pil = band(vPart.z, 0.05, 0.95) * band(vPart.w, 0.03, 0.93) * (1.0 - side * band(vPart.z, 0.475, 0.525));
    c = mix(c * 0.6, dark, pil);
  }
  /// a lorry's windscreen and its doors' windows
  if (p < 0.5 && truck > 0.5) {
    float front = smoothstep(0.5, 0.9, vEnd), sd = 1.0 - smoothstep(0.1, 0.5, abs(vEnd));
    float g = band(vLoc.y, 0.50, 0.76) * (front * band(vLoc.z, -0.44, 0.44) + sd * band(vLoc.x, 0.385, 0.465) * step(0.40, abs(vLoc.z)));
    c = mix(c, dark, clamp(g, 0.0, 1.0));
    c *= 1.0 - 0.65 * front * band(vLoc.y, 0.30, 0.42) * band(vLoc.z, -0.30, 0.30);
  }
  /// a car's joints: the doors, the bumpers, the dark sill
  if (p < 0.5 && truck < 0.5) {
    float sd = 1.0 - smoothstep(0.3, 0.6, abs(vEnd));
    c *= 1.0 - 0.45 * sd * step(vLoc.y, 0.60) * step(0.22, vLoc.y) * max(band(vLoc.x, 0.183, 0.189), max(band(vLoc.x, -0.052, -0.046), band(vLoc.x, -0.258, -0.252))) * (1.0 - smoothstep(0.004, 0.02, fwidth(vLoc.x)));
    c *= 1.0 - 0.80 * (1.0 - smoothstep(0.16, 0.22, vLoc.y));
    c *= 1.0 - 0.7 * smoothstep(0.6, 0.9, vEnd) * band(vLoc.y, 0.22, 0.31) * band(vLoc.z, -0.26, 0.26);
  }
  /// a wheel: rubber, and a bright rim with dark between its spokes
  if (p > 2.5 && p < 3.5) {
    float r = vPart.z, face = step(0.5, vPart.w);
    c = mix(vCol, vec3(0.30) * (vCol / 0.012) * (0.35 + 0.65 * smoothstep(0.5, 0.62, r) + 0.5 * (1.0 - smoothstep(0.10, 0.2, r))), face * (1.0 - smoothstep(0.62, 0.68, r)));
  }
  /// Lamps: headlights in front, red behind, lit while it moves at night, a
  /// lens by day. Once one is under a pixel it fades to its share of the end
  /// face, so it cannot flicker.
  float front = smoothstep(0.35, 0.8, vEnd), back = smoothstep(0.35, 0.8, -vEnd);
  float has = p < 0.5 ? mix(1.0, front, truck) : (p > 5.5 ? back : 0.0);
  float y0 = truck > 0.5 ? mix(0.32, 0.25, front) : mix(0.50, 0.40, front);
  vec2 lq = vec2((abs(vLoc.z) - mix(0.37, 0.32, front)) / 0.085, (vLoc.y - y0) / 0.055);
  float d = length(lq), fd = fwidth(d);
  float spot = mix(1.0 - smoothstep(0.7 - fd, 1.0 + fd, d), 0.10, smoothstep(0.6, 2.5, fd)) * has;
  c = mix(c, vHaze * 0.35 * front + vec3(0.09, 0.006, 0.005) * (0.3 + vHaze) * back, spot * 0.8 * max(front, back) * (1.0 - uNight));
  c += (vec3(1.0, 0.92, 0.76) * 9.0 * front + vec3(1.0, 0.10, 0.06) * 4.0 * back) * spot * uNight * vKind.y;
  gl_FragColor = vec4(tone(mix(c, vHaze, vFog)), 1.0);
}
