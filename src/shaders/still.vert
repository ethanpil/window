attribute vec4 iPos, iSize, iRect;
varying vec2 vUv; varying vec3 vP, vW;
/// A thing on the sill: a picture of it, upright, turned to the eye.
void main(){
  vec3 to = normalize(vec3(cameraPosition.x - iPos.x, 0.0, cameraPosition.z - iPos.z)), right = vec3(to.z, 0.0, -to.x);
  vec3 p = iPos.xyz + right * position.x * iSize.x * iSize.y + vec3(0.0, (position.y - iSize.z) * iSize.x, 0.0);
  /// flat things are seen from above, so the picture lies back a little
  p.z -= (position.y - iSize.z) * iSize.x * 0.15;
  vUv = iRect.xy + vec2(iPos.w > 0.0 ? uv.x : 1.0 - uv.x, uv.y) * iRect.zw;
  vP = vec3(sign(iPos.w), position.y, iPos.x);
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  /// the front of the thing reaches below the line it stands on: draw it over the sill
  vec4 q = projectionMatrix * viewMatrix * vec4(p + normalize(cameraPosition - p) * 0.2, 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
}
