attribute vec4 iAttr; attribute vec3 iCol; attribute vec4 iLane; attribute vec4 aPart;
uniform float uTime, uFogDensity, uLen, uShadow, uNight, uLift, uSnow;
uniform vec2 uDir;
uniform vec3 uOrigin, uCamPos, uSunDir, uSunCol, uAmbCol, uFogCol;
varying vec3 vCol; varying vec3 vMir; varying float vFog; varying vec3 vHaze; varying vec3 vLoc; varying float vEnd; varying vec4 vPart; varying vec2 vKind;
#include "common.glsl"
void main(){
  float dir = iLane.y, truck = iLane.w, part = aPart.x;
  float u = fract(iAttr.w + uTime * iLane.z / uLen * dir + 1.0);
  float along = (u - 0.5) * uLen;
  vec2 across = vec2(-uDir.y, uDir.x);
  /// no two cars alike: a saloon with a boot, a hatchback, an estate or a tall
  /// one, by how far back the roof runs and how high
  float own = fract(iAttr.w * 97.31 + iCol.r * 7.7 + iAttr.x * 3.1);
  float tail = own < 0.35 ? 0.0 : (own < 0.75 ? 0.6 : 1.0), tall = step(0.82, own);
  vec3 q = position;
  float back = part < 0.5 ? 0.0 : (part < 1.5 ? step(2.0, aPart.z) : (part < 2.5 ? aPart.z : 0.0));
  if (part < 2.5 && truck < 0.5) {
    q.x -= back * tail * mix(0.065, 0.185, smoothstep(0.62, 0.96, q.y));
    q.y *= 1.0 + 0.10 * tall * step(0.5, part) * smoothstep(0.6, 0.96, q.y);
  }
  /// the other kind's parts fold away to nothing
  q *= 1.0 - step(0.5, abs(aPart.y - truck));
  /// heading the other way it is turned round
  vec3 lp = q * vec3(iAttr.x * dir, iAttr.y, iAttr.z * dir);
  vec2 xz = uOrigin.xz + uDir * (along + lp.x) + across * (iLane.x + lp.z);
  vec3 p = vec3(xz.x, uOrigin.y + lp.y + 0.02, xz.y);
  vec2 nxz = (uDir * normal.x + across * normal.z) * dir;
  vec3 n = normalize(vec3(nxz.x, normal.y, nxz.y));
  vec3 L = normalize(uSunDir), V = normalize(uCamPos - p);
  float diff = max(dot(n, L), 0.0);
  float sh = mix(1.0 - uShadow, 1.0, cloudShade(xz, uTime)) * mix(0.03, 1.0, bakedSun(p, uLift));
  vec3 base = pow(iCol, vec3(2.2));
  if (part > 5.5) base = mix(vec3(0.62, 0.63, 0.63), base, step(0.55, own));      /// a lorry's box: white, or the firm's colour
  else if (part > 4.5) base = vec3(0.02);
  else if (part > 2.5) base = vec3(0.012);
  /// under the sills little light gets in
  float low = mix(0.45, 1.0, smoothstep(0.05, 0.42, q.y));
  base = mix(base, vec3(0.78, 0.82, 0.88), uSnow * 0.8 * smoothstep(0.6, 0.95, n.y) * max(step(part, 2.5), step(5.5, part)) * step(iLane.z, 0.1));
  vCol = base * (hemi(n, uAmbCol * 1.1) * low + uSunCol * diff * 1.05 * sh);
  if (part > 3.5 && part < 4.5) vCol = vec3(0.004) * (1.0 + uAmbCol);
  /// what the paint and the glass mirror: the sky above, the road below, the
  /// sun a highlight that runs along the body as it passes
  vec3 R = reflect(-V, n);
  float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vMir = (mix(uGroundCol, uAmbCol * 1.5 + uFogCol * 0.25, smoothstep(-0.15, 0.35, R.y)) + uSunCol * pow(max(dot(R, L), 0.0), 90.0) * 9.0 * sh);
  vCol += vMir * fres * (part < 2.5 ? 0.75 : (part > 5.5 ? 0.25 : 0.0));
  vMir *= max(fres, 0.10);
  vEnd = normal.x; vKind = vec2(truck, step(0.1, iLane.z));
  vLoc = position; vPart = vec4(part, aPart.y, aPart.z - 4.0 * step(4.0, aPart.z), aPart.w);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vFog = fogAmtH(-mv.z, uFogDensity, p.y);
  vHaze = hazeAt(uFogCol, normalize(p - cameraPosition), uSunDir, uSunCol, vFog);
  gl_Position = projectionMatrix * mv;
}
