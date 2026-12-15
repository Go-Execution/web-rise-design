export const projectDistortVertexShader = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uPointer;

  void main() {
    vUv = uv;
    vec3 pos = position;

    float dist = distance(uv, uPointer);
    float ripple = sin(dist * 14.0 - uTime * 4.2) * exp(-dist * 3.2);
    float wave = sin(uv.x * 5.5 + uTime * 2.4) * cos(uv.y * 4.5 + uTime * 1.9);

    pos.z += (ripple * 0.06 + wave * 0.025) * uHover;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const projectDistortFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uHover;
  uniform vec2 uPointer;
  uniform float uVelocity;
  uniform float uTime;

  void main() {
    vec2 dir = vUv - uPointer;
    float dist = length(dir);
    float falloff = exp(-dist * 3.6) * uHover;

    vec2 flowOffset = dir * sin(dist * 15.0 - uTime * 4.0) * 0.018 * falloff;
    float chroma = (0.004 + uVelocity * 0.016) * uHover * (0.4 + falloff);

    vec2 uvR = clamp(vUv + flowOffset + vec2(chroma, 0.0), 0.002, 0.998);
    vec2 uvG = clamp(vUv + flowOffset, 0.002, 0.998);
    vec2 uvB = clamp(vUv + flowOffset - vec2(chroma, 0.0), 0.002, 0.998);

    float r = texture2D(uTexture, uvR).r;
    float g = texture2D(uTexture, uvG).g;
    float b = texture2D(uTexture, uvB).b;

    vec3 col = vec3(r, g, b);

    // Subtle sheen sweep across screen on hover
    float sheen = smoothstep(0.35, 0.0, abs((vUv.x + vUv.y * 0.45) - fract(uTime * 0.22) * 1.6 + 0.1)) * uHover * 0.08;
    col += vec3(0.22, 0.65, 1.0) * sheen;

    gl_FragColor = vec4(col, 1.0);
  }
`;
