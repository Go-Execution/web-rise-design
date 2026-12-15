"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, invalidate, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  projectDistortFragmentShader,
  projectDistortVertexShader,
} from "@/shaders/projectDistort.glsl";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

type PointerState = { x: number; y: number; vx: number };

const RASTER_W = 1280;
const RASTER_H = 720;

/**
 * Rasterizes vector SVG artwork onto an offscreen 2D canvas so WebGL2/WebGL1
 * always receives deterministic RGBA pixel dimensions with zero black-texture quirks.
 */
function useRasterizedSvgTexture(imageSrc: string, enabled: boolean) {
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let created: THREE.CanvasTexture | null = null;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (cancelled) return;
      const canvas = document.createElement("canvas");
      canvas.width = RASTER_W;
      canvas.height = RASTER_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, RASTER_W, RASTER_H);
      ctx.drawImage(img, 0, 0, RASTER_W, RASTER_H);

      created = new THREE.CanvasTexture(canvas);
      created.colorSpace = THREE.NoColorSpace;
      created.minFilter = THREE.LinearFilter;
      created.magFilter = THREE.LinearFilter;
      created.generateMipmaps = false;
      created.needsUpdate = true;
      setTexture(created);
      invalidate();
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
      created?.dispose();
    };
  }, [imageSrc, enabled]);

  return texture;
}

function DistortedPlane({
  texture,
  hovered,
  pointer,
}: {
  texture: THREE.CanvasTexture;
  hovered: boolean;
  pointer: React.MutableRefObject<PointerState>;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const targetRef = useRef(new THREE.Vector2(0.5, 0.5));
  const { viewport } = useThree();

  const uniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uVelocity: { value: 0 },
    }),
    [texture]
  );

  useEffect(() => {
    const mat = matRef.current;
    return () => mat?.dispose();
  }, []);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;

    mat.uniforms.uTime.value += Math.min(delta, 0.05);
    const targetHover = hovered ? 1 : 0;
    mat.uniforms.uHover.value += (targetHover - mat.uniforms.uHover.value) * 0.12;

    targetRef.current.set(pointer.current.x, pointer.current.y);
    mat.uniforms.uPointer.value.lerp(targetRef.current, 0.15);
    pointer.current.vx *= 0.9;
    mat.uniforms.uVelocity.value = pointer.current.vx;
  });

  return (
    <mesh scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1, 28, 28]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={projectDistortVertexShader}
        fragmentShader={projectDistortFragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}

/**
 * Renders the crisp vector <img> at rest, and smoothly cross-fades the live
 * WebGL wave + chromatic-velocity distortion plane during pointer hover.
 */
export function ProjectDistortCanvas({
  imageSrc,
  alt,
  className = "",
}: {
  imageSrc: string;
  alt: string;
  className?: string;
}) {
  const settleTimer = useRef<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const [active, setActive] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const pointer = useRef<PointerState>({ x: 0.5, y: 0.5, vx: 0 });
  const isTabVisible = useDocumentVisibility();
  const reducedMotion = useReducedMotionSafe();

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener("change", onChange);

    return () => {
      mq.removeEventListener("change", onChange);
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
    };
  }, []);

  const canUseWebGL = finePointer && !reducedMotion;
  const texture = useRasterizedSvgTexture(imageSrc, canUseWebGL);

  const onEnter = () => {
    if (!canUseWebGL) return;
    if (settleTimer.current) window.clearTimeout(settleTimer.current);
    setHovered(true);
    setActive(true);
  };

  const onLeave = () => {
    setHovered(false);
    settleTimer.current = window.setTimeout(() => setActive(false), 650);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = 1 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    pointer.current.vx = Math.min(
      Math.hypot(nx - pointer.current.x, ny - pointer.current.y) * 8,
      1.2
    );
    pointer.current.x = nx;
    pointer.current.y = ny;
  };

  const showCanvas = canUseWebGL && active && Boolean(texture);

  return (
    <div
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerMove={onMove}
      className={`relative aspect-video w-full overflow-hidden bg-[#0B1530] media-frame ${className}`}
    >
      <img
        src={imageSrc}
        alt={alt}
        className="h-full w-full object-cover select-none"
        loading="lazy"
        draggable={false}
      />
      {showCanvas && texture && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: hovered ? 1 : 0,
            transitionProperty: "opacity",
            transitionDuration: "220ms",
            transitionTimingFunction: "var(--ease-out-strong)",
          }}
        >
          <Canvas
            dpr={[1, 1.75]}
            frameloop={isTabVisible ? "always" : "never"}
            camera={{ position: [0, 0, 1.2], fov: 45 }}
            gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
          >
            <DistortedPlane texture={texture} hovered={hovered} pointer={pointer} />
          </Canvas>
        </div>
      )}
    </div>
  );
}
