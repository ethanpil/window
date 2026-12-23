/// The opening as a light, for the room and what stands on the sill.
uniform vec4 uOpen;      // x0, y0, x1, y1
uniform vec4 uBars;      // columns, rows, how wide a bar is, how wide the frame
uniform float uPlane;    // z of the glass
uniform float uArch;     // height an arch springs from, or 0
uniform vec3 uSunDir, uSunCol;
/// Does the sun reach p through the glass? Between the bars, through the
/// arch, and softer the further it has come.
float sunAt(vec3 p){
  vec3 d = normalize(uSunDir);
  if (d.z > -0.02) return 0.0;
  float t = (p.z - uPlane) / -d.z;
  if (t < 0.0) return 1.0;
  vec2 q = p.xy + d.xy * t;
  float s = 0.004 + t * 0.007;
  vec2 lo = uOpen.xy + uBars.w, hi = uOpen.zw - uBars.w;
  vec2 e = smoothstep(vec2(-s), vec2(s), q - lo) * smoothstep(vec2(-s), vec2(s), hi - q);
  float k = e.x * e.y, top = hi.y;
  if (uArch > 0.0) {
    float r = (hi.x - lo.x) * 0.5; top = uArch;
    if (q.y > uArch) k = smoothstep(s, -s, length(vec2(q.x, q.y - uArch)) - r);
  }
  /// the glazing bars, evenly spaced between the frame
  vec2 cell = vec2(hi.x - lo.x, top - lo.y) / uBars.xy, g = (q - lo) / cell;
  vec2 off = abs(fract(g + 0.5) - 0.5) * cell, real = step(vec2(0.5), g) * step(g, uBars.xy - 0.5);
  vec2 b = 1.0 - (1.0 - smoothstep(vec2(uBars.z * 0.5 - s), vec2(uBars.z * 0.5 + s), off)) * real;
  return k * b.x * b.y * smoothstep(0.02, 0.10, -d.z);
}
