export const liquidChromeVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const liquidChromeFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerVelocity;
  uniform float uScroll;
  uniform float uIridescence;

  // Ashima 3D Simplex Noise
  vec4 permute(vec4 x) {
    return mod(((x * 34.0) + 1.0) * x, 289.0);
  }

  vec4 taylorInvSqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
  }

  float snoise(vec3 v) {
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
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }

  // Domain-warped viscous liquid heightfield
  float liquidSurface(vec2 p, float t) {
    vec2 flow = vec2(
      snoise(vec3(p * 0.85, t * 0.14)),
      snoise(vec3(p * 0.85 + vec2(4.2, -2.7), t * 0.14))
    );

    vec2 warp = p + flow * 0.68;
    float waveA = snoise(vec3(warp * 1.15, t * 0.19));
    float waveB = snoise(vec3(warp * 2.15 - flow * 0.45, t * 0.25)) * 0.42;

    // Pointer interactive wake depression & ripple
    vec2 pointerPos = uPointer * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    float dist = length(p - pointerPos);
    float wake = exp(-dist * dist * 4.5) * (0.22 + uPointerVelocity * 0.45);
    float ripple = sin(dist * 16.0 - t * 4.5) * exp(-dist * 3.4) * (0.04 + uPointerVelocity * 0.12);

    return waveA + waveB + wake + ripple;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * 2.0;
    p.x *= aspect;

    // Gentle scroll drift along liquid folds
    vec2 scrolledP = p + vec2(uScroll * 0.08, -uScroll * 0.24);
    float t = uTime;

    float eps = 0.012;
    float hC = liquidSurface(scrolledP, t);
    float hX = liquidSurface(scrolledP + vec2(eps, 0.0), t);
    float hY = liquidSurface(scrolledP + vec2(0.0, eps), t);
    float hX2 = liquidSurface(scrolledP - vec2(eps, 0.0), t);

    vec3 normal = normalize(vec3(-(hX - hC) / eps * 0.55, -(hY - hC) / eps * 0.55, 1.0));
    float curvature = clamp(abs((hX - 2.0 * hC + hX2) / (eps * eps)) * 0.06, 0.0, 1.0);

    vec3 viewDir = normalize(vec3(-p * 0.28, 1.0));

    // Studio key & rim lights matching CRZ.STUDIO liquid-mercury contrast
    vec3 keyDir = normalize(vec3(0.62, 0.55, 0.56));
    vec3 rimDir = normalize(vec3(-0.75, -0.35, 0.55));

    vec3 halfKey = normalize(keyDir + viewDir);
    vec3 halfRim = normalize(rimDir + viewDir);

    float specKey = pow(max(dot(normal, halfKey), 0.0), 42.0);
    float specBroad = pow(max(dot(normal, halfKey), 0.0), 9.0);
    float specRim = pow(max(dot(normal, halfRim), 0.0), 26.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.4);

    // Web Rise Design Midnight Navy palette (#040814 -> #080F24 -> #101E46)
    vec3 deepShadow = vec3(0.016, 0.031, 0.078);
    vec3 midnightNavy = vec3(0.031, 0.059, 0.141);
    vec3 chromeSheen = vec3(0.955, 0.972, 1.000);

    // Brand prismatic accents (#246BFD Electric Blue, #7C3AED Vivid Violet, #38D9FF Electric Cyan)
    vec3 electricBlue = vec3(0.141, 0.420, 0.992);
    vec3 vividViolet  = vec3(0.486, 0.227, 0.929);
    vec3 electricCyan = vec3(0.220, 0.851, 1.000);

    float diffuse = smoothstep(-0.35, 0.85, dot(normal, keyDir));
    vec3 baseCol = mix(deepShadow, midnightNavy, diffuse * 0.85 + 0.15);

    // Chrome liquid folds
    baseCol += chromeSheen * (specBroad * 0.24 + specKey * 0.86 + specRim * 0.34);
    baseCol += mix(electricBlue, chromeSheen, 0.72) * fresnel * 0.26;

    // Continuous normal projection avoids any atan() +/-PI branch-cut seam
    float phase = normal.x * 2.4 + normal.y * 1.9 + hC * 3.2 + t * 0.35;
    vec3 prism = mix(electricBlue, vividViolet, 0.5 + 0.5 * sin(phase));
    prism = mix(prism, electricCyan, 0.5 + 0.5 * cos(phase * 1.25 - 0.9));

    float ridgeMask = smoothstep(0.12, 0.78, curvature + fresnel * 0.55) * (specBroad * 0.9 + fresnel * 0.75);
    baseCol += prism * ridgeMask * uIridescence * 1.25;

    // Subtle radial vignette + single-pass film grain
    float vignette = smoothstep(1.65, 0.32, length(p * vec2(0.75, 0.92)));
    baseCol *= mix(0.66, 1.04, vignette);

    float grain = (hash12(gl_FragCoord.xy + fract(t) * 100.0) - 0.5) * 0.022;
    baseCol += grain;

    // Soft ACES-style highlight roll-off
    baseCol = (baseCol * (2.51 * baseCol + 0.03)) / (baseCol * (2.43 * baseCol + 0.59) + 0.14);

    gl_FragColor = vec4(clamp(baseCol, 0.0, 1.0), 1.0);
  }
`;
