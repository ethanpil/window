attribute float aFar;
varying vec3 vW, vN; varying float vFar;
void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vN = normal; vFar = aFar;
  gl_Position = projectionMatrix * viewMatrix * wp; }
