uniform float uOutlineWidth;

void main() {
  // Expand vertices along normals to create outline (rendered cull_front)
  vec3 offset = normalize(normal) * uOutlineWidth;
  vec4 mvPos = modelViewMatrix * vec4(position + offset, 1.0);
  gl_Position = projectionMatrix * mvPos;
}
