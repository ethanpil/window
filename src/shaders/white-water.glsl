/// Falling water from a picture of its threads (tools/bake/fx.py). p: metres
/// across, and metres down (already drawn out toward the foot, so that it
/// quickens); d: 0 at the lip, 1 at the foot. Two sheets slide past each other,
/// the near one faster. x: how much water, y: spray, z: its light and shade.
vec3 whiteWater(sampler2D map, vec2 p, float d){
  vec3 a = texture2D(map, vec2(p.x / 7.0, -p.y / 26.0 + uTime * 0.30)).rgb;
  vec3 b = texture2D(map, vec2(p.x / 4.3 + 0.37, -p.y / 17.0 + uTime * 0.52)).rgb;
  float c = texture2D(map, vec2(p.x / 15.0 + 0.7, -p.y / 44.0 + uTime * 0.21)).g;
  float w = (a.r * 0.6 + b.r * 0.4) * mix(1.0, 0.45 + 1.1 * c, 0.35 + 0.5 * d);
  return vec3(w, a.b * 0.5 + b.b * 0.5, 0.62 + 0.55 * a.r * b.r + 0.35 * c);
}
