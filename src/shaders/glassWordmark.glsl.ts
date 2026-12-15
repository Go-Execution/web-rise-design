export const glassWordmarkVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const glassWordmarkFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  uniform sampler2D uMask;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerVelocity;
  uniform vec2 uTexel;

  void main() {
    float aC = texture2D(uMask, vUv).a;
    if (aC < 0.015) {
      discard;
    }

    // Estimate 3D bevel normal from glyph alpha gradient
    float aL = texture2D(uMask, vUv - vec2(uTexel.x * 3.5, 0.0)).a;
    float aR = texture2D(uMask, vUv + vec2(uTexel.x * 3.5, 0.0)).a;
    float aD = texture2D(uMask, vUv - vec2(0.0, uTexel.y * 3.5)).a;
    float aU = texture2D(uMask, vUv + vec2(0.0, uTexel.y * 3.5)).a;

    vec2 grad = vec2(aL - aR, aD - aU);
    float edgeStrength = clamp(length(grad) * 1.45, 0.0, 1.0);
    vec3 normal = normalize(vec3(grad * 2.6, 1.0));

    vec3 lightA = normalize(vec3(uPointer.x * 0.8 + 0.45, uPointer.y * 0.6 + 0.65, 0.7));
    vec3 lightB = normalize(vec3(-0.6, -0.4, 0.65));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);

    float specA = pow(max(dot(normal, normalize(lightA + viewDir)), 0.0), 22.0);
    float specB = pow(max(dot(normal, normalize(lightB + viewDir)), 0.0), 14.0);

    // Liquid metallic interior reflection bands + pointer ripple refraction
    vec2 ptrUv = uPointer * 0.5 + 0.5;
    float ptrDist = length((vUv - ptrUv) * vec2(3.2, 1.0));
    float ptrRipple = sin(ptrDist * 18.0 - uTime * 5.0) * exp(-ptrDist * 2.6) * (0.04 + uPointerVelocity * 0.14);
    vec2 refractedUv = vUv + normal.xy * 0.08 + ptrRipple;
    float chromeWave = sin(refractedUv.x * 16.0 + uTime * 1.1 + sin(refractedUv.y * 9.0 - uTime * 0.8) * 2.2);
    float band = smoothstep(-0.2, 0.85, chromeWave);

    vec3 darkGlass = vec3(0.06, 0.10, 0.22);
    vec3 brightChrome = vec3(0.94, 0.97, 1.0);
    vec3 interior = mix(darkGlass, brightChrome, band * 0.58 + 0.12);

    // Prismatic bevel dispersion (Electric Blue / Vivid Violet / Electric Cyan)
    vec3 electricBlue = vec3(0.141, 0.420, 0.992);
    vec3 vividViolet  = vec3(0.486, 0.227, 0.929);
    vec3 electricCyan = vec3(0.220, 0.851, 1.000);

    float phase = normal.x * 2.5 - normal.y * 2.1 + uTime * 0.4;
    vec3 bevelPrism = mix(electricCyan, electricBlue, 0.5 + 0.5 * cos(phase));
    bevelPrism = mix(bevelPrism, vividViolet, 0.5 + 0.5 * sin(phase * 1.3));

    vec3 finalCol = interior;
    finalCol += brightChrome * (specA * 0.95 + specB * 0.35);
    finalCol += bevelPrism * edgeStrength * 0.85;

    float alpha = smoothstep(0.02, 0.35, aC) * 0.94;
    gl_FragColor = vec4(finalCol, alpha);
  }
`;
