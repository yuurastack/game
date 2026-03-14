uniform sampler2D uAlbedo;
uniform vec3 uColor;
uniform bool uUseTexture;
uniform float uBands;
uniform float uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uSpecularSize;
uniform float uRimStrength;
uniform vec3 uRimColor;

varying vec3 vNormal;
varying vec3 vViewDir;
varying vec2 vUv;

// Discretize a value into N bands
float toonBand(float val, float bands) {
  return floor(val * bands) / bands;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(vViewDir);
  vec3 H = normalize(L + V);

  // Base color
  vec3 baseColor = uUseTexture ? texture2D(uAlbedo, vUv).rgb : uColor;

  // Diffuse bands
  float NdotL = max(0.0, dot(N, L));
  float diffuse = toonBand(NdotL, uBands);

  // Specular (toon hard highlight)
  float NdotH = max(0.0, dot(N, H));
  float spec = step(uSpecularSize, pow(NdotH, 32.0));

  // Rim light (outline-like glow on edges)
  float rim = 1.0 - max(0.0, dot(N, V));
  rim = step(0.6, rim) * uRimStrength;

  // Combine
  vec3 lighting = uLightColor * (uAmbient + diffuse * (1.0 - uAmbient));
  vec3 color = baseColor * lighting;
  color += vec3(1.0) * spec * 0.4;
  color += uRimColor * rim;

  gl_FragColor = vec4(color, 1.0);
}
