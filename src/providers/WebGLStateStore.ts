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

/**
 * Full-screen overlays (case study sheet, mobile menu) completely cover the
 * background canvas, so it can stop rendering while they are open.
 */
export const OVERLAY_EVENT = "webrise:overlay";
let overlayCount = 0;

export function setOverlayOpen(open: boolean) {
  overlayCount = Math.max(0, overlayCount + (open ? 1 : -1));
  window.dispatchEvent(new CustomEvent(OVERLAY_EVENT, { detail: overlayCount > 0 }));
}

export function isOverlayOpen() {
  return overlayCount > 0;
}
