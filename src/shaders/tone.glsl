/// How a shaded pixel leaves a material. With the post chain (HDR) it stays
/// light, and comp.frag develops the whole frame after the bloom; without it
/// each pixel is developed on its own, so every tier has the same look.
/// lin() turns a painted or picked colour, which is in screen units, into the
/// share of light it reflects. Colour uniforms are already turned
/// (shareCommon); pictures read in a shader and colours written in one are not.
#include "film.glsl"
vec3 lin(vec3 c){ return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
#ifdef HDR
/// (the test, unlike clamp, also turns a not-a-number into black: one such pixel
/// would spread through the glow and take the whole frame with it)
vec3 tone(vec3 c){ return vec3(c.r > 0.0 ? min(c.r, 60.0) : 0.0, c.g > 0.0 ? min(c.g, 60.0) : 0.0, c.b > 0.0 ? min(c.b, 60.0) : 0.0); }
#else
vec3 tone(vec3 c){ return develop(c); }
#endif
