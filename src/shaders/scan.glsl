/// Scanned detail (tools/bake/ground.py): how a surface departs from its own
/// mean colour, sqrt(ratio) / 2 a channel, so the colour stays the place's and
/// the grain is real. Its normal map holds x, y and, in blue, the hollows.
vec3 scanCol(vec3 t){ return t * t * 4.0; }
vec3 scanTri(sampler2D t, sampler2D tn, vec3 p, vec3 n, float k, out vec3 bent, out float hollow){
  vec3 w = abs(n); w = w * w * w; w /= w.x + w.y + w.z + 1e-4;
  vec3 a = texture2D(tn, p.zy).rgb, b = texture2D(tn, p.xz).rgb, c = texture2D(tn, p.xy).rgb;
  hollow = a.b * w.x + b.b * w.y + c.b * w.z;
  a.xy = a.xy * 2.0 - 1.0; b.xy = b.xy * 2.0 - 1.0; c.xy = c.xy * 2.0 - 1.0;
  bent = normalize(n + (vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z) * k);
  return scanCol(texture2D(t, p.zy).rgb) * w.x + scanCol(texture2D(t, p.xz).rgb) * w.y + scanCol(texture2D(t, p.xy).rgb) * w.z;
}
