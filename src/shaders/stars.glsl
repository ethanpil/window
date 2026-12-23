/// Night over either sky: stars, the moon, and by day the bow in the rain.
uniform float uStarK, uMoonVis;
float starHash(vec3 c){ return fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float moonNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(starHash(vec3(i, 1.0)), starHash(vec3(i + vec2(1.0, 0.0), 1.0)), f.x), mix(starHash(vec3(i + vec2(0.0, 1.0), 1.0)), starHash(vec3(i + vec2(1.0), 1.0)), f.x), f.y); }
vec3 nightSky(vec3 sky, vec3 d){
  /// Stars live in a coarse lattice so they hold still as the view drifts.
  /// The hash that decides whether a cell holds a star at all lands in a
  /// sliver just below 1.0 for every star that exists, so taking the
  /// twinkle from that same number gave the whole sky one rate to within
  /// a third of a per cent and one phase to within ten degrees: every
  /// star flashed at once. Rate, phase, brightness and size each get
  /// their own draw now, and a star is a round point of its own size
  /// rather than a whole lattice cell.
  vec3 sp = d * 260.0;
  vec3 sc = floor(sp);
  float hStar = starHash(sc);
  float hSize = starHash(sc + 31.7);
  float hRate = starHash(sc + 57.3);
  float hPhase = starHash(sc + 91.1);
  /// a few bright ones and many faint, rather than all alike
  float mag = smoothstep(0.9958, 1.0, hStar) * (0.30 + 0.70 * hSize * hSize);
  vec3 jit = 0.28 + 0.44 * vec3(starHash(sc + 3.1), starHash(sc + 11.7), starHash(sc + 23.9));
  float rad = 0.26 + 0.40 * hSize;
  float shape = 1.0 - smoothstep(rad * 0.30, rad, length(sp - sc - jit));
  float twinkle = 0.58 + 0.42 * sin(uTime * (0.5 + 3.6 * hRate) + hPhase * 62.83);
  vec3 tint = mix(vec3(0.75, 0.83, 1.0), vec3(1.0, 0.92, 0.78), starHash(sc + 7.0));
  sky += tint * mag * shape * twinkle * uNight * uStarK * smoothstep(-0.02, 0.16, d.y);
  /// the moon: a disc with its seas, a terminator so it shows a phase, and
  /// the glow it lends the air
  vec3 md = normalize(uMoonDir), mx = normalize(cross(md, vec3(0.0, 1.0, 0.0))), my = cross(mx, md);
  float mAng = acos(clamp(dot(d, md), -1.0, 1.0));
  vec2 mq = vec2(dot(d, mx), dot(d, my)) / 0.0125;
  float r2 = dot(mq, mq), disc = 1.0 - smoothstep(0.90, 1.04, r2);
  float term = sqrt(max(1.0 - mq.y * mq.y, 0.0)) * (1.0 - 2.0 * uMoonPhase);
  float lit = smoothstep(-0.10, 0.14, mq.x - term);
  float seas = smoothstep(0.35, 0.72, moonNoise(mq * 1.9 + 4.7) * 0.7 + moonNoise(mq * 5.3) * 0.3);
  vec3 face = vec3(1.0, 0.97, 0.90) * mix(1.0, 0.62, seas) * mix(0.75, 1.0, sqrt(max(1.0 - r2, 0.0)));
  sky = mix(sky, sky + face * mix(0.02, 2.6, lit), disc * uNight * uMoonVis);
  sky += vec3(0.60, 0.68, 0.85) * (0.10 * exp(-mAng * 22.0) + 0.030 * exp(-mAng * 5.0)) * uNight * uMoonVis;
  return sky;
}
/// A rainbow stands opposite the sun at forty-two degrees, so it only
/// shows when the sun is low, behind you, and there is still rain in the
/// air. Red outside, violet in, with a fainter second bow beyond it.
vec3 rainbow(vec3 d){
  float ca = dot(d, -normalize(uSunDir));
  float ang = degrees(acos(clamp(ca, -1.0, 1.0)));
  float band = smoothstep(40.0, 41.2, ang) * (1.0 - smoothstep(42.4, 43.6, ang));
  float t2 = clamp((ang - 40.6) / 2.2, 0.0, 1.0);
  vec3 bow = vec3(0.55 + 0.45 * cos((t2 - 0.05) * 6.2832), 0.5 + 0.5 * cos((t2 - 0.38) * 6.2832), 0.5 + 0.5 * cos((t2 - 0.72) * 6.2832));
  float band2 = smoothstep(51.0, 52.4, ang) * (1.0 - smoothstep(54.0, 55.6, ang));
  float t3 = 1.0 - clamp((ang - 51.7) / 2.8, 0.0, 1.0);
  vec3 bow2 = vec3(0.55 + 0.45 * cos((t3 - 0.05) * 6.2832), 0.5 + 0.5 * cos((t3 - 0.38) * 6.2832), 0.5 + 0.5 * cos((t3 - 0.72) * 6.2832));
  float above = smoothstep(-0.02, 0.10, d.y);
  return max(bow * band * 0.22 + bow2 * band2 * 0.07, vec3(0.0)) * above;
}
