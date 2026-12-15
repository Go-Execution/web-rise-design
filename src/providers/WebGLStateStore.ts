export interface WebGLUniformBus {
  scrollY: number;
  scrollProgress: number;
  scrollVelocity: number;
  pointerTargetX: number;
  pointerTargetY: number;
  pointerX: number;
  pointerY: number;
  pointerVelocity: number;
  iridescenceTarget: number;
  iridescence: number;
  preloaderDone: boolean;
}

/**
 * Mutable ref-like singleton read inside R3F useFrame loops.
 * Eliminates React state updates on 60-120Hz scroll and pointer events.
 */
export const webglBus: WebGLUniformBus = {
  scrollY: 0,
  scrollProgress: 0,
  scrollVelocity: 0,
  pointerTargetX: 0,
  pointerTargetY: 0,
  pointerX: 0,
  pointerY: 0,
  pointerVelocity: 0,
  iridescenceTarget: 0.38,
  iridescence: 0.38,
  preloaderDone: false,
};
