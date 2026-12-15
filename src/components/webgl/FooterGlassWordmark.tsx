"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  glassWordmarkFragmentShader,
  glassWordmarkVertexShader,
} from "@/shaders/glassWordmark.glsl";
import { webglBus } from "@/providers/WebGLStateStore";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { resolveFontFamily } from "@/lib/fonts";

const MASK_W = 2048;
const MASK_H = 340;

function useWordmarkMask(text: string) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let cancelled = false;
    let created: THREE.CanvasTexture | null = null;

    const draw = async () => {
      const family = resolveFontFamily("--font-sora", "system-ui, sans-serif");
      const font = `800 250px ${family}`;
      try {
        await document.fonts.load(font, text);
      } catch {
        // Fall through with whatever family is available.
      }
      if (cancelled) return;

      const canvas = document.createElement("canvas");
      canvas.width = MASK_W;
      canvas.height = MASK_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = font;

      // Fit the wordmark to ~96% of the mask width.
      const measured = ctx.measureText(text).width;
      const scale = Math.min(1, (MASK_W * 0.96) / Math.max(measured, 1));
      ctx.save();
      ctx.translate(MASK_W / 2, MASK_H / 2 + 8);
      ctx.scale(scale, scale);
      // A soft pass builds an alpha ramp the shader turns into a bevel normal.
      ctx.shadowColor = "rgba(255,255,255,0.95)";
      ctx.shadowBlur = 10;
      ctx.fillText(text, 0, 0);
      ctx.shadowBlur = 0;
      ctx.fillText(text, 0, 0);
      ctx.restore();

      created = new THREE.CanvasTexture(canvas);
      created.minFilter = THREE.LinearFilter;
      created.magFilter = THREE.LinearFilter;
      created.needsUpdate = true;
      setTexture(created);
    };

    draw();

    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, [text]);

  return texture;
}

function GlassWordmarkMesh({
  mask,
  reducedMotion,
}: {
  mask: THREE.Texture;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();

  const uniforms = useMemo(
    () => ({
      uMask: { value: mask },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerVelocity: { value: 0 },
      uTexel: { value: new THREE.Vector2(1 / MASK_W, 1 / MASK_H) },
    }),
    [mask]
  );

  useEffect(() => {
    const mat = matRef.current;
    return () => mat?.dispose();
  }, []);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    if (!reducedMotion) mat.uniforms.uTime.value += Math.min(delta, 0.05);
    mat.uniforms.uPointer.value.set(webglBus.pointerX, webglBus.pointerY);
    mat.uniforms.uPointerVelocity.value = reducedMotion ? 0 : webglBus.pointerVelocity;
  });

  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={glassWordmarkVertexShader}
        fragmentShader={glassWordmarkFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}

export function FooterGlassWordmark({ text = "WEB RISE" }: { text?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const isTabVisible = useDocumentVisibility();
  const reducedMotion = useReducedMotionSafe();
  const mask = useWordmarkMask(text);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={text}
      className="relative w-full select-none"
      style={{ aspectRatio: `${MASK_W} / ${MASK_H}` }}
    >
      {mask && (
        <Canvas
          dpr={[1, 1.25]}
          frameloop={inView && isTabVisible ? "always" : "never"}
          gl={{ alpha: true, antialias: false, powerPreference: "high-performance" }}
        >
          <GlassWordmarkMesh mask={mask} reducedMotion={reducedMotion} />
        </Canvas>
      )}
    </div>
  );
}
