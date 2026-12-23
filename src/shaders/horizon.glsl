#ifdef PHOTO
/// The sky is a photograph (tools/bake/skies.py): 195 degrees of it, from 45
/// one side of the sun to 150 the other, -1.5 to 43.5 up, mirrored so it runs
/// on past its ends, and stored as sqrt(x / (x + 1)). uPhoto: the sun's
/// bearing, which way round the picture lies; uPhotoK: its brightness and tint.
/// uHorLut is the picture's own horizon, so land fades into just the sky
/// that stands behind it.
uniform sampler2D uSkyPhoto, uHorLut; uniform vec4 uPhoto; uniform vec3 uPhotoK, uHorK;
vec3 unpackSky(vec3 e){ e *= e; return e / (1.004 - e); }
float skyU(vec2 xz){
  float rel = (atan(xz.x, -xz.y) - uPhoto.x) * uPhoto.y;
  rel = mod(rel - 0.9163 + 3.14159, 6.28318) - 3.14159 + 0.9163;
  return (rel + 0.7854) / 3.40339;
}
vec2 skyUv(vec3 d){ return vec2(skyU(d.xz + vec2(1e-5, 0.0)), clamp((asin(clamp(d.y, -1.0, 1.0)) + 0.02618) / 0.785398, 0.004, 0.996)); }
/// The clouds move: the picture is carried down the wind as a deck overhead
/// would be, slower the lower it is seen. No picture lasts for ever, so two
/// copies take turns, each fading out before it has gone too far (uDeck: how
/// far each has come, in deck heights; uDeckW: the turn, 0 first, 1 second).
uniform vec4 uDeck; uniform float uDeckW;
vec3 carried(vec3 d, vec2 by){
  vec2 p = d.xz / max(d.y, 0.09) - by * smoothstep(0.0, 0.10, d.y);
  return normalize(mix(d, normalize(vec3(p.x, 1.0, p.y)), smoothstep(0.09, 0.11, d.y)));
}
/// where the picture has a sun (uPhoto.z), its glare stays under the sun
float adrift(vec3 d, vec3 sunDir){ return mix(1.0, smoothstep(0.06, 0.24, distance(d, normalize(sunDir))), uPhoto.z); }
vec3 horizonMix(vec3 dir, vec3 away, vec3 toward, vec3 sunDir){
  float u = skyU(dir.xz + vec2(1e-5, 0.0)); u = abs(u); u = u > 1.0 ? 2.0 - u : u;
  return unpackSky(texture2D(uHorLut, vec2((u * 13.0 + 0.5) / 14.0, 0.5)).rgb) * uHorK;
}
#else
/// The horizon is the colour of the sky toward the sun and cooler, pinker,
/// away from it when the sun is low, blended by azimuth. The sky passes its
/// own pair; the land's haze its own (horizonAt), so they meet without a seam.
vec3 horizonMix(vec3 dir, vec3 away, vec3 toward, vec3 sunDir){
  float w = dot(normalize(dir.xz + vec2(1e-5)), normalize(sunDir.xz + vec2(1e-5))) * 0.5 + 0.5;
  return mix(away, toward, smoothstep(0.0, 1.0, w)); }
#endif
