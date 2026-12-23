/// The picture's film: scene light in, screen colour out. Light is added and
/// multiplied in linear units everywhere else and developed once, here, so a
/// sunlit wall is several times its shaded side and the sky can be brighter
/// than white paper, as they are. The curve is AgX (T. Sobotka; the fitted
/// polynomial is B. Wrensch's): bright colours run out to pale and then to
/// white as film does, instead of clipping to neon. After it a little
/// contrast and colour, which is taste.
vec3 develop(vec3 c){
  c = mat3(0.842479062, 0.042328242, 0.042375655, 0.078433600, 0.878468636, 0.078433600, 0.079223745, 0.079166127, 0.879142974) * c;
  c = clamp((log2(max(c, vec3(1e-6))) + 12.47393) / 16.5, 0.0, 1.0);
  vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  c = pow(max(c, vec3(0.0)), vec3(1.30));
  c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.22);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.38);
  c = mat3(1.196879005, -0.052896852, -0.052971636, -0.098020881, 1.151903130, -0.098043450, -0.099029744, -0.098961177, 1.151073673) * c;
  return clamp(c, 0.0, 1.0);
}
