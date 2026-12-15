export const fluidRippleSimVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * 2D viscous damped wave + directional velocity-advection simulation (256x256 ping-pong FBO).
 * Channels:
 *   R = wave surface height (h)
 *   G = vertical wave velocity (v)
 *   B = horizontal fluid drag velocity X
 *   A = horizontal fluid drag velocity Y
 */
export const fluidRippleSimFragmentShader = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uPrevState;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform vec2 uPointer;
  uniform vec2 uPrevPointer;
  uniform float uImpulse;
  uniform float uClickPulse;
  uniform float uEncoded;

  vec4 decodeState(vec4 raw) {
    return uEncoded > 0.5 ? (raw - 0.5) * 2.0 : raw;
  }

  vec4 encodeState(vec4 state) {
    return uEncoded > 0.5 ? clamp(state * 0.5 + 0.5, 0.0, 1.0) : state;
  }

  void main() {
    vec2 stepUv = uTexel * 1.35;

    vec4 c   = decodeState(texture2D(uPrevState, vUv));
    vec4 nL  = decodeState(texture2D(uPrevState, vUv - vec2(stepUv.x, 0.0)));
    vec4 nR  = decodeState(texture2D(uPrevState, vUv + vec2(stepUv.x, 0.0)));
    vec4 nD  = decodeState(texture2D(uPrevState, vUv - vec2(0.0, stepUv.y)));
    vec4 nU  = decodeState(texture2D(uPrevState, vUv + vec2(0.0, stepUv.y)));

    float hLD = decodeState(texture2D(uPrevState, vUv + vec2(-stepUv.x, -stepUv.y))).r;
    float hRD = decodeState(texture2D(uPrevState, vUv + vec2( stepUv.x, -stepUv.y))).r;
    float hLU = decodeState(texture2D(uPrevState, vUv + vec2(-stepUv.x,  stepUv.y))).r;
    float hRU = decodeState(texture2D(uPrevState, vUv + vec2( stepUv.x,  stepUv.y))).r;

    float h = c.r;
    float v = c.g;

    // 9-point isotropic neighbor stencil produces circular, grid-free water rings
    float avgH = (nL.r + nR.r + nD.r + nU.r) * 0.15 + (hLD + hRD + hLU + hRU) * 0.10;

    // Unconditionally stable semi-implicit 2D damped wave step (k = 1.35 < 2.0 CFL limit)
    float force = (avgH - h) * 1.32;
    v = (v + force) * 0.972;
    h = (h + v) * 0.989;
    h = mix(h, avgH, 0.088);

    // Diffuse & decay directional fluid wake velocity (BA channels)
    vec2 avgVel = (nL.ba + nR.ba + nD.ba + nU.ba) * 0.25;
    vec2 fluidVel = mix(c.ba, avgVel, 0.22) * 0.962;

    // Continuous capsule brush from uPrevPointer -> uPointer (zero beading on fast sweeps)
    vec2 scale = vec2(uAspect, 1.0);
    vec2 pa = (vUv - uPrevPointer) * scale;
    vec2 ba = (uPointer - uPrevPointer) * scale;
    float segLen = length(ba);
    float proj = segLen > 0.00005 ? clamp(dot(pa, ba) / (segLen * segLen), 0.0, 1.0) : 0.0;
    float dist = length(pa - ba * proj);

    float speed = clamp(segLen * 34.0, 0.0, 1.6);

    if (uImpulse > 0.001) {
      float radiusSq = 0.00135 + speed * 0.00145;
      float brush = exp(-(dist * dist) / radiusSq) * uImpulse;
      // Wide, glassy surface-tension wavelet well above grid Nyquist frequency
      float profile = brush * (1.0 - (dist * dist) / (radiusSq * 1.65));
      v -= profile * (0.24 + speed * 0.48);

      vec2 dir = segLen > 0.00005 ? (ba / segLen) : vec2(0.0);
      fluidVel += dir * brush * (0.16 + speed * 0.54);
    }

    if (uClickPulse > 0.001) {
      float clickDist = length((vUv - uPointer) * scale);
      float drop = exp(-(clickDist * clickDist) / 0.0014) * uClickPulse;
      v -= drop * 0.62;
    }

    // Absorb waves cleanly at screen edges so borders don't reflect noisy interference
    vec2 edge = smoothstep(vec2(0.0), vec2(0.03), vUv) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - vUv);
    float boundaryMask = mix(0.82, 1.0, edge.x * edge.y);
    h *= boundaryMask;
    v *= boundaryMask;

    vec4 nextState = vec4(
      clamp(h, -1.2, 1.2),
      clamp(v, -1.2, 1.2),
      clamp(fluidVel, vec2(-1.0), vec2(1.0))
    );

    gl_FragColor = encodeState(nextState);
  }
`;
