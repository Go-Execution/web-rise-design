export const liquidChromeVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Analytical-gradient 3D simplex liquid-chrome shader coupled to the live
 * 256x256 2D ping-pong fluid wave FBO (uRippleMap).
 *
 * GPU budget: only 3 simplex evaluations per pixel (down from 16 in v1),
 * returning exact analytical surface derivatives + real-time water wave ripples.
 */
export const liquidChromeFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uScroll;
  uniform float uIridescence;
  uniform sampler2D uRippleMap;
  uniform vec2 uRippleTexel;
  uniform float uRippleEncoded;

  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }

  // Returns vec4(dNoise/dx, dNoise/dy, dNoise/dz, noiseValue) in a single lattice pass
  vec4 snoiseGrad(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);

    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);

    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;

    i = mod(i, 289.0);
    vec4 p = permute(
      permute(
        permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0)
      )
      + i.x + vec4(0.0, i1.x, i2.x, 1.0)
    );

    float n_ = 1.0 / 7.0;
    vec3 ns = n_ * D.wyz - D.xzx;

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);

    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    vec4 m2 = m * m;
    vec4 m4 = m2 * m2;
    vec4 pdotx = vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3));

    vec4 temp = m2 * m * pdotx;
    vec3 grad = -8.0 * (temp.x * x0 + temp.y * x1 + temp.z * x2 + temp.w * x3);
    grad += m4.x * p0 + m4.y * p1 + m4.z * p2 + m4.w * p3;
    grad *= 42.0;

    return vec4(grad, 42.0 * dot(m4, pdotx));
  }

  float decodeScalar(float v) {
    return uRippleEncoded > 0.5 ? (v - 0.5) * 2.0 : v;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * 2.0;
    p.x *= aspect;

    // Sample live 2D fluid wave & advection FBO
    vec4 ripRaw = texture2D(uRippleMap, vUv);
    vec4 ripC = uRippleEncoded > 0.5 ? (ripRaw - 0.5) * 2.0 : ripRaw;

    vec2 tap = uRippleTexel * 1.6;
    float hL = decodeScalar(texture2D(uRippleMap, vUv - vec2(tap.x, 0.0)).r);
    float hR = decodeScalar(texture2D(uRippleMap, vUv + vec2(tap.x, 0.0)).r);
    float hD = decodeScalar(texture2D(uRippleMap, vUv - vec2(0.0, tap.y)).r);
    float hU = decodeScalar(texture2D(uRippleMap, vUv + vec2(0.0, tap.y)).r);

    vec2 ripGrad = vec2(
      (hR - hL) / (3.2 * uRippleTexel.x * aspect),
      (hU - hD) / (3.2 * uRippleTexel.y)
    ) * 0.275;

    vec2 fluidDrag = ripC.ba;

    // Advect domain coordinates by cursor fluid drag + scroll
    vec2 sp = p + vec2(uScroll * 0.08, -uScroll * 0.24) - fluidDrag * 0.56;
    float t = uTime;

    // 1. Divergence-free curl warp field (1 simplex call)
    vec4 warpField = snoiseGrad(vec3(sp * 0.78, t * 0.13));
    vec2 curlFlow = vec2(warpField.y, -warpField.x) * 0.32 + vec2(warpField.w * 0.42);

    // 2. Primary + secondary liquid-mercury swells (2 simplex calls)
    vec2 warpedA = sp + curlFlow * 0.65;
    vec4 waveA = snoiseGrad(vec3(warpedA * 1.12, t * 0.18));

    vec2 warpedB = warpedA * 2.08 - curlFlow * 0.38;
    vec4 waveB = snoiseGrad(vec3(warpedB, t * 0.24));

    // Gentle magnetic surface tension depression around resting pointer
    vec2 pointerPos = uPointer * vec2(aspect, 1.0);
    vec2 dPtr = p - pointerPos;
    float ptrDistSq = dot(dPtr, dPtr);
    float ptrTension = exp(-ptrDistSq * 3.8) * 0.14;
    vec2 ptrGrad = -2.0 * 3.8 * dPtr * ptrTension;

    float hSurface = waveA.w + waveB.w * 0.42 + ptrTension + ripC.r * 0.95;
    vec2 baseGrad = waveA.xy * 1.12 + waveB.xy * (0.42 * 2.08) + ptrGrad;
    vec2 totalGrad = baseGrad * 0.52 + ripGrad * 1.12;

    vec3 normal = normalize(vec3(-totalGrad, 1.0));
    float slope = clamp(length(totalGrad) * 0.28, 0.0, 1.0);
    float rippleCrest = clamp(length(ripGrad) * 0.36, 0.0, 1.0);

    vec3 viewDir = normalize(vec3(-p * 0.28, 1.0));
    vec3 keyDir = normalize(vec3(0.62, 0.55, 0.56));
    vec3 rimDir = normalize(vec3(-0.75, -0.35, 0.55));

    float nhKey = max(dot(normal, normalize(keyDir + viewDir)), 0.0);
    float nhRim = max(dot(normal, normalize(rimDir + viewDir)), 0.0);

    float specBroad = pow(nhKey, 9.0);
    float specKey = pow(nhKey, 44.0);
    float specRim = pow(nhRim, 26.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.4);

    vec3 deepShadow = vec3(0.016, 0.031, 0.078);
    vec3 midnightNavy = vec3(0.031, 0.059, 0.141);
    vec3 chromeSheen = vec3(0.955, 0.972, 1.000);

    vec3 electricBlue = vec3(0.141, 0.420, 0.992);
    vec3 vividViolet  = vec3(0.486, 0.227, 0.929);
    vec3 electricCyan = vec3(0.220, 0.851, 0.996);

    float diffuse = smoothstep(-0.35, 0.85, dot(normal, keyDir));
    vec3 col = mix(deepShadow, midnightNavy, diffuse * 0.85 + 0.15);

    col += chromeSheen * (specBroad * 0.24 + specKey * 0.88 + specRim * 0.36);
    col += mix(electricBlue, chromeSheen, 0.72) * fresnel * 0.26;

    float phase = normal.x * 2.4 + normal.y * 1.9 + hSurface * 3.1 + t * 0.35;
    vec3 prism = mix(electricBlue, vividViolet, 0.5 + 0.5 * sin(phase));
    prism = mix(prism, electricCyan, 0.5 + 0.5 * cos(phase * 1.25 - 0.9));

    float ridgeMask = smoothstep(0.10, 0.76, slope + fresnel * 0.55) * (specBroad * 0.9 + fresnel * 0.75);
    col += prism * ridgeMask * uIridescence * 1.25;

    // Glossy wave-crest caustics while keeping wave troughs deep Midnight Navy for text contrast
    float crestSheen = pow(rippleCrest, 1.85);
    col += prism * crestSheen * (0.22 + uIridescence * 0.22);
    col += chromeSheen * pow(rippleCrest, 2.4) * 0.24;

    float vignette = smoothstep(1.65, 0.32, length(p * vec2(0.75, 0.92)));
    col *= mix(0.66, 1.04, vignette);

    col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;
