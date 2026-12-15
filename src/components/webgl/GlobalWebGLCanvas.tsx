"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  liquidChromeFragmentShader,
  liquidChromeVertexShader,
} from "@/shaders/liquidChrome.glsl";
import {
  fluidRippleSimFragmentShader,
  fluidRippleSimVertexShader,
} from "@/shaders/fluidRippleSim.glsl";
import { OVERLAY_EVENT, isOverlayOpen, webglBus } from "@/providers/WebGLStateStore";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

const SIM_RES = 256;

function computeTargetDpr(isMobile: boolean): number {
  if (typeof window === "undefined") return 0.85;
  const raw = window.devicePixelRatio || 1;
  if (isMobile) {
    return Math.min(Math.max(raw * 0.5, 0.5), 0.72);
  }
  // Native ~0.9x on 1x desktop monitors, capped at 1.0x physical-to-CSS on 2x/3x Retina
  return raw > 1.35 ? Math.min(raw * 0.62, 1.0) : 0.9;
}

function checkWebGLSupport(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/**
 * The canvas is only visible through elements marked [data-webgl-exposed]
 * (hero, capability cards, footer). Everywhere else it sits under solid paper,
 * so the render loop pauses instead of burning GPU fill-rate on hidden frames.
 */
function useCanvasExposure() {
  const [exposed, setExposed] = useState(true);
  const [overlay, setOverlay] = useState(false);

  useEffect(() => {
    const onOverlay = () => setOverlay(isOverlayOpen());
    window.addEventListener(OVERLAY_EVENT, onOverlay);

    let observer: IntersectionObserver | null = null;
    let rafId = 0;

    const attachObserver = () => {
      const targets = Array.from(
        document.querySelectorAll<HTMLElement>("[data-webgl-exposed]")
      );
      if (targets.length === 0) return false;

      const visible = new Set<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
          }
          setExposed(visible.size > 0);
        },
        { rootMargin: "160px 0px" }
      );
      targets.forEach((t) => observer?.observe(t));
      return true;
    };

    if (!attachObserver()) {
      rafId = requestAnimationFrame(() => {
        attachObserver();
      });
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener(OVERLAY_EVENT, onOverlay);
    };
  }, []);

  return exposed && !overlay;
}

interface PointerTracker {
  uvX: number;
  uvY: number;
  prevUvX: number;
  prevUvY: number;
  initialized: boolean;
  impulse: number;
  clickPulse: number;
}

function LiquidChromeQuad({
  reducedMotion,
  pointerTracker,
}: {
  reducedMotion: boolean;
  pointerTracker: React.MutableRefObject<PointerTracker>;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { gl, size } = useThree();

  // Offscreen 256x256 ping-pong FBO rig for real-time 2D liquid wave simulation
  const simRig = useMemo(() => {
    const rawGl = gl.getContext();
    const canRenderHalfFloat =
      gl.capabilities.isWebGL2 &&
      Boolean(
        rawGl.getExtension("EXT_color_buffer_float") ||
          rawGl.getExtension("EXT_color_buffer_half_float")
      );

    const encoded = canRenderHalfFloat ? 0 : 1;
    const rtOptions: THREE.RenderTargetOptions = {
      type: canRenderHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    };

    const rtA = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, rtOptions);
    const rtB = new THREE.WebGLRenderTarget(SIM_RES, SIM_RES, rtOptions);

    // Initialize neutral rest state (0.0 for HalfFloat, 0.5 gray for UnsignedByte fallback)
    const prevClearColor = gl.getClearColor(new THREE.Color());
    const prevClearAlpha = gl.getClearAlpha();
    const prevTarget = gl.getRenderTarget();

    if (encoded > 0.5) {
      gl.setClearColor(new THREE.Color(0.5, 0.5, 0.5), 0.5);
    } else {
      gl.setClearColor(new THREE.Color(0, 0, 0), 0);
    }
    gl.setRenderTarget(rtA);
    gl.clear(true, false, false);
    gl.setRenderTarget(rtB);
    gl.clear(true, false, false);

    gl.setRenderTarget(prevTarget);
    gl.setClearColor(prevClearColor, prevClearAlpha);

    const simUniforms = {
      uPrevState: { value: rtA.texture },
      uTexel: { value: new THREE.Vector2(1 / SIM_RES, 1 / SIM_RES) },
      uAspect: { value: 16 / 10 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uPrevPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uImpulse: { value: 0 },
      uClickPulse: { value: 0 },
      uEncoded: { value: encoded },
    };

    const simMaterial = new THREE.ShaderMaterial({
      vertexShader: fluidRippleSimVertexShader,
      fragmentShader: fluidRippleSimFragmentShader,
      uniforms: simUniforms,
      depthTest: false,
      depthWrite: false,
    });

    const simGeometry = new THREE.PlaneGeometry(2, 2);
    const simMesh = new THREE.Mesh(simGeometry, simMaterial);
    simMesh.frustumCulled = false;

    const simScene = new THREE.Scene();
    simScene.add(simMesh);
    const simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    return {
      rtA,
      rtB,
      readRt: rtA,
      writeRt: rtB,
      encoded,
      simUniforms,
      simMaterial,
      simGeometry,
      simScene,
      simCamera,
    };
  }, [gl]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uIridescence: { value: 0.38 },
      uRippleMap: { value: simRig.rtA.texture },
      uRippleTexel: { value: new THREE.Vector2(1 / SIM_RES, 1 / SIM_RES) },
      uRippleEncoded: { value: simRig.encoded },
    }),
    [simRig]
  );

  useEffect(() => {
    uniforms.uResolution.value.set(size.width, size.height);
    simRig.simUniforms.uAspect.value = size.width / Math.max(size.height, 1);
  }, [size.width, size.height, uniforms, simRig]);

  useEffect(() => {
    const mat = materialRef.current;
    return () => {
      mat?.dispose();
      simRig.rtA.dispose();
      simRig.rtB.dispose();
      simRig.simMaterial.dispose();
      simRig.simGeometry.dispose();
    };
  }, [simRig]);

  useFrame((_, delta) => {
    const mat = materialRef.current;
    if (!mat) return;

    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) mat.uniforms.uTime.value += dt;

    const prevX = webglBus.pointerX;
    const prevY = webglBus.pointerY;
    webglBus.pointerX += (webglBus.pointerTargetX - webglBus.pointerX) * 0.12;
    webglBus.pointerY += (webglBus.pointerTargetY - webglBus.pointerY) * 0.12;

    const instantVel = Math.min(
      Math.hypot(webglBus.pointerX - prevX, webglBus.pointerY - prevY) * 14,
      1.5
    );
    webglBus.pointerVelocity += (instantVel - webglBus.pointerVelocity) * 0.14;
    webglBus.iridescence += (webglBus.iridescenceTarget - webglBus.iridescence) * 0.08;

    // Step 2D fluid wave FBO (2 sub-steps/frame for crisp, fast-spreading water waves)
    if (!reducedMotion) {
      const pt = pointerTracker.current;
      const startX = pt.prevUvX;
      const startY = pt.prevUvY;
      const endX = pt.uvX;
      const endY = pt.uvY;
      const midX = (startX + endX) * 0.5;
      const midY = (startY + endY) * 0.5;

      const prevTarget = gl.getRenderTarget();

      // Sub-step 1: start -> mid
      simRig.simUniforms.uPrevState.value = simRig.readRt.texture;
      simRig.simUniforms.uPrevPointer.value.set(startX, startY);
      simRig.simUniforms.uPointer.value.set(midX, midY);
      simRig.simUniforms.uImpulse.value = pt.impulse;
      simRig.simUniforms.uClickPulse.value = pt.clickPulse;

      gl.setRenderTarget(simRig.writeRt);
      gl.render(simRig.simScene, simRig.simCamera);

      let tmp = simRig.readRt;
      simRig.readRt = simRig.writeRt;
      simRig.writeRt = tmp;

      // Sub-step 2: mid -> end
      simRig.simUniforms.uPrevState.value = simRig.readRt.texture;
      simRig.simUniforms.uPrevPointer.value.set(midX, midY);
      simRig.simUniforms.uPointer.value.set(endX, endY);
      simRig.simUniforms.uImpulse.value = pt.impulse;
      simRig.simUniforms.uClickPulse.value = 0;

      gl.setRenderTarget(simRig.writeRt);
      gl.render(simRig.simScene, simRig.simCamera);

      tmp = simRig.readRt;
      simRig.readRt = simRig.writeRt;
      simRig.writeRt = tmp;

      gl.setRenderTarget(prevTarget);

      pt.prevUvX = endX;
      pt.prevUvY = endY;
      pt.impulse *= 0.56;
      if (pt.impulse < 0.003) pt.impulse = 0;
      pt.clickPulse = 0;

      mat.uniforms.uRippleMap.value = simRig.readRt.texture;
    }

    mat.uniforms.uPointer.value.set(webglBus.pointerX, webglBus.pointerY);
    mat.uniforms.uScroll.value = reducedMotion ? 0 : webglBus.scrollY * 0.0012;
    mat.uniforms.uIridescence.value = webglBus.iridescence;
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={liquidChromeVertexShader}
        fragmentShader={liquidChromeFragmentShader}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

export function GlobalWebGLCanvas() {
  const [supported, setSupported] = useState(true);
  const [targetDpr, setTargetDpr] = useState(0.9);
  const isTabVisible = useDocumentVisibility();
  const reducedMotion = useReducedMotionSafe();
  const exposed = useCanvasExposure();

  const pointerTracker = useRef<PointerTracker>({
    uvX: 0.5,
    uvY: 0.5,
    prevUvX: 0.5,
    prevUvY: 0.5,
    initialized: false,
    impulse: 0,
    clickPulse: 0,
  });

  useEffect(() => {
    setSupported(checkWebGLSupport());

    const updateViewport = () => {
      const mobile = window.innerWidth < 768;
      setTargetDpr(computeTargetDpr(mobile));
    };
    updateViewport();

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const uvX = e.clientX / w;
      const uvY = 1 - e.clientY / h;

      webglBus.pointerTargetX = uvX * 2 - 1;
      webglBus.pointerTargetY = uvY * 2 - 1;

      const pt = pointerTracker.current;
      if (!pt.initialized) {
        pt.initialized = true;
        pt.prevUvX = uvX;
        pt.prevUvY = uvY;
      }
      pt.uvX = uvX;
      pt.uvY = uvY;
      pt.impulse = 1.0;
    };

    const onPointerDown = (e: PointerEvent) => {
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      const uvX = e.clientX / w;
      const uvY = 1 - e.clientY / h;
      const pt = pointerTracker.current;
      if (!pt.initialized) {
        pt.initialized = true;
        pt.prevUvX = uvX;
        pt.prevUvY = uvY;
      }
      pt.uvX = uvX;
      pt.uvY = uvY;
      pt.impulse = 1.0;
      pt.clickPulse = 1.0;
    };

    window.addEventListener("resize", updateViewport, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });

    return () => {
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  if (!supported) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(circle at 72% 28%, rgba(36,107,253,0.28), rgba(124,58,237,0.14) 38%, #080F24 75%)",
        }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 select-none">
      <Canvas
        dpr={targetDpr}
        frameloop={isTabVisible && exposed ? "always" : "never"}
        gl={{
          powerPreference: "high-performance",
          antialias: false,
          alpha: false,
          stencil: false,
          depth: false,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.NoToneMapping;
        }}
      >
        <LiquidChromeQuad
          reducedMotion={reducedMotion}
          pointerTracker={pointerTracker}
        />
      </Canvas>
    </div>
  );
}
