"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  projectDistortFragmentShader,
  projectDistortVertexShader,
} from "@/shaders/projectDistort.glsl";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

const RASTER_W = 1280;
const RASTER_H = 720;
const DROP_COUNT = 8;

interface CardRippleHost {
  container: HTMLDivElement;
  imageSrc: string;
  onActiveChange: (visible: boolean) => void;
}

/**
 * Single shared vanilla Three.js ripple renderer pooled across all project cards.
 * Eliminates the ~100ms new WebGLRenderer() + shader compile hitch on pointerenter
 * by keeping one pre-warmed canvas and moving it via DOM appendChild (0.02ms).
 */
class SharedCardRippleEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.OrthographicCamera | null = null;
  private material: THREE.ShaderMaterial | null = null;
  private textures = new Map<string, THREE.CanvasTexture>();
  private loading = new Set<string>();

  private activeHost: CardRippleHost | null = null;
  private hovered = false;
  private rafId = 0;
  private lastNow = 0;
  private elapsed = 0;

  private pointerTarget = new THREE.Vector2(0.5, 0.5);
  private pointerCurrent = new THREE.Vector2(0.5, 0.5);
  private flowVel = new THREE.Vector2(0, 0);
  private lastDropPos = new THREE.Vector2(-10, -10);
  private lastDropTime = -10;
  private dropCursor = 0;
  private drops: THREE.Vector4[] = Array.from(
    { length: DROP_COUNT },
    () => new THREE.Vector4(-10, -10, -10, 0)
  );

  private ensureRenderer() {
    if (this.renderer || typeof window === "undefined") return;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.setAttribute("aria-hidden", "true");

    const material = new THREE.ShaderMaterial({
      vertexShader: projectDistortVertexShader,
      fragmentShader: projectDistortFragmentShader,
      uniforms: {
        uTexture: { value: null },
        uHover: { value: 0 },
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uFlowVel: { value: new THREE.Vector2(0, 0) },
        uDrops: { value: this.drops },
      },
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;

    const scene = new THREE.Scene();
    scene.add(mesh);
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.renderer = renderer;
    this.material = material;
    this.scene = scene;
    this.camera = camera;
  }

  preloadTexture(imageSrc: string) {
    if (
      typeof window === "undefined" ||
      this.textures.has(imageSrc) ||
      this.loading.has(imageSrc)
    ) {
      return;
    }
    this.loading.add(imageSrc);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      this.loading.delete(imageSrc);
      const canvas = document.createElement("canvas");
      canvas.width = RASTER_W;
      canvas.height = RASTER_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, RASTER_W, RASTER_H);
      ctx.drawImage(img, 0, 0, RASTER_W, RASTER_H);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      this.textures.set(imageSrc, tex);

      // Pre-create WebGL context on idle once first texture finishes rasterizing
      this.ensureRenderer();

      if (this.activeHost?.imageSrc === imageSrc && this.material) {
        this.material.uniforms.uTexture.value = tex;
        this.activeHost.onActiveChange(this.hovered);
        this.startLoop();
      }
    };
    img.onerror = () => {
      this.loading.delete(imageSrc);
    };
    img.src = imageSrc;
  }

  private spawnDrop(uvX: number, uvY: number, strength: number) {
    const d = this.drops[this.dropCursor];
    d.set(uvX, uvY, this.elapsed, strength);
    this.dropCursor = (this.dropCursor + 1) % DROP_COUNT;
    this.lastDropPos.set(uvX, uvY);
    this.lastDropTime = this.elapsed;
  }

  attach(host: CardRippleHost, uvX: number, uvY: number) {
    this.ensureRenderer();
    this.preloadTexture(host.imageSrc);
    if (!this.renderer || !this.material) return;

    if (this.activeHost && this.activeHost.container !== host.container) {
      this.activeHost.onActiveChange(false);
    }

    this.activeHost = host;
    this.hovered = true;

    const rect = host.container.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width), 1);
    const h = Math.max(Math.round(rect.height), 1);
    this.renderer.setSize(w, h, false);

    if (this.renderer.domElement.parentElement !== host.container) {
      host.container.appendChild(this.renderer.domElement);
    }

    // Reset drops for new card so previous card's waves don't bleed across
    for (let i = 0; i < DROP_COUNT; i++) {
      this.drops[i].set(-10, -10, -10, 0);
    }
    this.pointerTarget.set(uvX, uvY);
    this.pointerCurrent.set(uvX, uvY);
    this.flowVel.set(0, 0);
    this.material.uniforms.uPointer.value.set(uvX, uvY);
    this.material.uniforms.uHover.value = 0.25;

    const tex = this.textures.get(host.imageSrc) ?? null;
    this.material.uniforms.uTexture.value = tex;

    this.spawnDrop(uvX, uvY, 0.92);

    if (tex) {
      host.onActiveChange(true);
      this.startLoop();
    }
  }

  move(container: HTMLDivElement, uvX: number, uvY: number) {
    if (this.activeHost?.container !== container) return;

    const dx = uvX - this.pointerTarget.x;
    const dy = uvY - this.pointerTarget.y;
    const dist = Math.hypot(dx, dy);

    this.flowVel.x = THREE.MathUtils.clamp(this.flowVel.x + dx * 2.4, -1.2, 1.2);
    this.flowVel.y = THREE.MathUtils.clamp(this.flowVel.y + dy * 2.4, -1.2, 1.2);
    this.pointerTarget.set(uvX, uvY);

    const movedSinceDrop = Math.hypot(
      uvX - this.lastDropPos.x,
      uvY - this.lastDropPos.y
    );
    if (
      movedSinceDrop > 0.042 ||
      (dist > 0.006 && this.elapsed - this.lastDropTime > 0.055)
    ) {
      const strength = THREE.MathUtils.clamp(0.48 + dist * 9.5, 0.48, 1.15);
      this.spawnDrop(uvX, uvY, strength);
    }

    this.startLoop();
  }

  leave(container: HTMLDivElement) {
    if (this.activeHost?.container !== container) return;
    this.hovered = false;
    this.activeHost.onActiveChange(false);
  }

  detachIfOwned(container: HTMLDivElement) {
    if (this.activeHost?.container !== container) return;
    this.hovered = false;
    if (this.renderer?.domElement.parentElement === container) {
      container.removeChild(this.renderer.domElement);
    }
    this.activeHost = null;
  }

  private startLoop() {
    if (this.rafId) return;
    this.lastNow = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.rafId = 0;
    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      !this.material ||
      !this.activeHost ||
      document.visibilityState === "hidden"
    ) {
      return;
    }

    const tex = this.material.uniforms.uTexture.value;
    if (!tex) return;

    const dt = Math.min((now - this.lastNow) * 0.001, 0.05);
    this.lastNow = now;
    this.elapsed += dt;

    const targetHover = this.hovered ? 1 : 0;
    const nextHover =
      this.material.uniforms.uHover.value +
      (targetHover - this.material.uniforms.uHover.value) * 0.16;
    this.material.uniforms.uHover.value = nextHover;
    this.material.uniforms.uTime.value = this.elapsed;

    this.pointerCurrent.lerp(this.pointerTarget, 0.22);
    this.material.uniforms.uPointer.value.copy(this.pointerCurrent);

    this.flowVel.multiplyScalar(0.88);
    this.material.uniforms.uFlowVel.value.copy(this.flowVel);

    this.renderer.render(this.scene, this.camera);

    if (this.hovered || nextHover > 0.015) {
      this.rafId = requestAnimationFrame(this.tick);
    }
  };
}

let sharedEngine: SharedCardRippleEngine | null = null;
function getSharedEngine(): SharedCardRippleEngine {
  if (!sharedEngine) {
    sharedEngine = new SharedCardRippleEngine();
  }
  return sharedEngine;
}

/**
 * Renders the crisp vector <img> at rest and instantly attaches the pre-warmed
 * shared WebGL multi-wave liquid ripple plane on desktop pointer hover.
 */
export function ProjectDistortCanvas({
  imageSrc,
  alt,
  interactive = true,
  parallax = false,
  className = "",
}: {
  imageSrc: string;
  alt: string;
  interactive?: boolean;
  parallax?: boolean;
  className?: string;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const reducedMotion = useReducedMotionSafe();

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const canUseWebGL = finePointer && !reducedMotion && interactive;

  // Pre-rasterize & warm texture cache during browser idle time so hover is 0ms
  useEffect(() => {
    if (!canUseWebGL) return;
    const overlayEl = overlayRef.current;
    const timer = window.setTimeout(() => {
      getSharedEngine().preloadTexture(imageSrc);
    }, 180);

    return () => {
      window.clearTimeout(timer);
      if (overlayEl) {
        getSharedEngine().detachIfOwned(overlayEl);
      }
    };
  }, [imageSrc, canUseWebGL]);

  const readUv = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const uvX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const uvY = 1 - (e.clientY - rect.top) / Math.max(rect.height, 1);
    return { uvX, uvY };
  };

  const onEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canUseWebGL || !overlayRef.current) return;
    const { uvX, uvY } = readUv(e);
    getSharedEngine().attach(
      {
        container: overlayRef.current,
        imageSrc,
        onActiveChange: setVisible,
      },
      uvX,
      uvY
    );
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canUseWebGL || !overlayRef.current) return;
    const { uvX, uvY } = readUv(e);
    getSharedEngine().move(overlayRef.current, uvX, uvY);
  };

  const onLeave = () => {
    if (!canUseWebGL || !overlayRef.current) return;
    getSharedEngine().leave(overlayRef.current);
  };

  return (
    <div
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`relative aspect-video w-full overflow-hidden bg-[#0B1530] media-frame ${className}`}
    >
      <div
        data-card-parallax={parallax ? "true" : undefined}
        className={
          parallax
            ? "relative -left-[8%] h-full w-[116%] will-change-transform"
            : "relative h-full w-full"
        }
      >
        <img
          src={imageSrc}
          alt={alt}
          className="h-full w-full object-cover select-none"
          loading="eager"
          decoding="async"
          draggable={false}
        />
        <div
          ref={overlayRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: visible ? 1 : 0,
            transitionProperty: "opacity",
            transitionDuration: "180ms",
            transitionTimingFunction: "var(--ease-out-strong)",
          }}
        />
      </div>
    </div>
  );
}
