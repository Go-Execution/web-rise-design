"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  liquidChromeFragmentShader,
  liquidChromeVertexShader,
} from "@/shaders/liquidChrome.glsl";
import { webglBus } from "@/providers/WebGLStateStore";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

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

function LiquidChromeQuad({ reducedMotion }: { reducedMotion: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const { size, gl } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1440, 900) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerVelocity: { value: 0 },
      uScroll: { value: 0 },
      uIridescence: { value: 0.38 },
    }),
    []
  );

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    uniforms.uResolution.value.set(size.width * dpr, size.height * dpr);
  }, [size.width, size.height, gl, uniforms]);

  useEffect(() => {
    const mat = materialRef.current;
    return () => {
      mat?.dispose();
    };
  }, []);

  useFrame((_, delta) => {
    const mat = materialRef.current;
    if (!mat) return;

    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) {
      mat.uniforms.uTime.value += dt;
    }

    // Smooth pointer spring-like damping without React re-renders
    const prevX = webglBus.pointerX;
    const prevY = webglBus.pointerY;
    webglBus.pointerX += (webglBus.pointerTargetX - webglBus.pointerX) * 0.085;
    webglBus.pointerY += (webglBus.pointerTargetY - webglBus.pointerY) * 0.085;

    const vx = webglBus.pointerX - prevX;
    const vy = webglBus.pointerY - prevY;
    const instantVel = Math.min(Math.hypot(vx, vy) * 14, 1.5);
    webglBus.pointerVelocity += (instantVel - webglBus.pointerVelocity) * 0.12;

    webglBus.iridescence +=
      (webglBus.iridescenceTarget - webglBus.iridescence) * 0.07;

    mat.uniforms.uPointer.value.set(webglBus.pointerX, webglBus.pointerY);
    mat.uniforms.uPointerVelocity.value = reducedMotion
      ? 0
      : webglBus.pointerVelocity;
    mat.uniforms.uScroll.value = reducedMotion
      ? 0
      : webglBus.scrollY * 0.0012;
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
  const [isMobile, setIsMobile] = useState(false);
  const isTabVisible = useDocumentVisibility();
  const reducedMotion = useReducedMotionSafe();

  useEffect(() => {
    setSupported(checkWebGLSupport());

    const updateViewport = () => {
      setIsMobile(window.innerWidth < 768);
    };
    updateViewport();

    const onPointerMove = (e: PointerEvent) => {
      webglBus.pointerTargetX = (e.clientX / window.innerWidth) * 2 - 1;
      webglBus.pointerTargetY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    window.addEventListener("resize", updateViewport, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  if (!supported) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 72% 28%, rgba(36,107,253,0.28), rgba(124,58,237,0.14) 38%, #080F24 75%)",
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none select-none"
    >
      <Canvas
        dpr={isMobile ? 1 : [1, 2]}
        frameloop={isTabVisible ? "always" : "never"}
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
        <LiquidChromeQuad reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
