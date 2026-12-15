export const projectDistortVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Multi-wave liquid trail + directional wake refraction shader for 16:9 project cards.
 * Each uDrops[i] = vec4(uvX, uvY, birthTime, strength).
 */
export const projectDistortFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexture;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uFlowVel;
  uniform vec4 uDrops[8];

  void main() {
    vec2 aspectScale = vec2(16.0 / 9.0, 1.0);
    vec2 invAspect = vec2(9.0 / 16.0, 1.0);

    vec2 totalDisp = vec2(0.0);
    float caustic = 0.0;

    // Sum 8 expanding circular water wave packets spawned along the cursor trail
    for (int i = 0; i < 8; i++) {
      vec4 drop = uDrops[i];
      float age = uTime - drop.z;
      if (age > 0.0 && age < 1.45 && drop.w > 0.001) {
        vec2 d = (vUv - drop.xy) * aspectScale;
        float dist = length(d);
        float radius = age * 0.78;
        float band = (dist - radius) * 10.5;
        float env = exp(-band * band) * exp(-age * 2.05) * drop.w;
        float phase = (dist - radius) * 46.0;
        vec2 dir = dist > 0.0001 ? (d / dist) : vec2(0.0);

        totalDisp += (dir * invAspect) * sin(phase) * env * 0.026;
        caustic += cos(phase) * env;
      }
    }

    // Continuous viscous surface drag directly under the moving pointer
    vec2 liveD = (vUv - uPointer) * aspectScale;
    float liveDistSq = dot(liveD, liveD);
    float liveWake = exp(-liveDistSq * 10.5) * uHover;
    totalDisp -= uFlowVel * liveWake * 0.048;

    // Gentle ambient liquid breathing while hovered
    float swell = sin(vUv.x * 7.0 + uTime * 2.1) * cos(vUv.y * 6.0 - uTime * 1.7) * 0.0028 * uHover;
    totalDisp += vec2(swell, swell * 0.7) * liveWake;

    totalDisp *= uHover;

    float dispMag = length(totalDisp);
    float chroma = clamp(dispMag * 0.38 + length(uFlowVel) * 0.008 * liveWake, 0.0, 0.014) * uHover;

    vec2 uvR = clamp(vUv + totalDisp + vec2(chroma, 0.0), 0.002, 0.998);
    vec2 uvG = clamp(vUv + totalDisp, 0.002, 0.998);
    vec2 uvB = clamp(vUv + totalDisp - vec2(chroma, 0.0), 0.002, 0.998);

    float r = texture2D(uTexture, uvR).r;
    float g = texture2D(uTexture, uvG).g;
    float b = texture2D(uTexture, uvB).b;
    vec3 col = vec3(r, g, b);

    // Subtle specular liquid-crest highlight along expanding wave rings
    float highlight = clamp(caustic, 0.0, 1.0) * uHover;
    col += mix(vec3(0.22, 0.85, 1.0), vec3(0.96, 0.98, 1.0), 0.65) * highlight * 0.13;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;
