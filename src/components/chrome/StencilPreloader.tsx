"use client";

import React, { useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { webglBus } from "@/providers/WebGLStateStore";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { WORDMARK_GLYPHS, WordmarkSvg } from "@/components/ui/WordmarkSvg";

type Phase = "hold" | "counting" | "solid" | "counterOut" | "curtain" | "done";

const HOLD_MS = 220;
const COUNT_MS = 1850;
const SOLID_HOLD_MS = 170;
const COUNTER_OUT_MS = 240;
const CURTAIN_MS = 860;
const GLYPH_START_OFFSET = 250; // SVG viewBox units below viewport baseline

function announceReady() {
  if (webglBus.preloaderDone) return;
  webglBus.preloaderDone = true;
  window.dispatchEvent(new Event("webrise:ready"));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

/**
 * Builds an objectBoundingBox [0..1] SVG clip-path whose bottom horizon bows
 * upward into a shallow convex arc as it wipes from bottom (p=0) to top (p=1).
 */
function buildConvexCurtainPath(p: number): string {
  const clamped = Math.min(Math.max(p, 0), 1);
  const edgeY = 1.0 - clamped * 1.14;
  const arcLift = Math.sin(clamped * Math.PI) * 0.14;
  const centerY = edgeY - arcLift;
  return `M 0 0 L 1 0 L 1 ${edgeY.toFixed(4)} Q 0.5 ${centerY.toFixed(4)} 0 ${edgeY.toFixed(4)} Z`;
}

/**
 * CRZ.STUDIO 5-beat preloader choreography adapted for Web Rise Design:
 *  1. Brief solid paper hold (0%)
 *  2. Left-to-right staggered rising WEB RISE glyphs masking rapidly cycling
 *     project frames while the top-left tabular counter climbs 0% -> 100%
 *  3. At 100%, glyphs snap to solid Midnight Navy ink (#080F24)
 *  4. Counter translates cleanly out of its overflow-hidden clip box
 *  5. Curved convex upward curtain wipe sweeps across stationary WEB RISE,
 *     splitting pixels into dark-on-paper above the arc and white-on-WebGL below.
 */
export function StencilPreloader() {
  const [progress, setProgress] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("hold");
  const [glyphOffsets, setGlyphOffsets] = useState<number[]>(() =>
    WORDMARK_GLYPHS.map(() => GLYPH_START_OFFSET)
  );
  const clipPathRef = useRef<SVGPathElement>(null);

  const { setScrollLocked } = useSmoothScroll();
  const reducedMotion = useReducedMotionSafe();

  useEffect(() => {
    if (reducedMotion) {
      document.documentElement.removeAttribute("data-loading");
      setPhase("done");
      announceReady();
      return;
    }

    setScrollLocked(true);
    let released = false;
    let rafId = 0;
    const startTime = performance.now();

    const release = () => {
      if (released) return;
      released = true;
      document.documentElement.removeAttribute("data-loading");
      setScrollLocked(false);
    };

    const countEnd = HOLD_MS + COUNT_MS;
    const solidEnd = countEnd + SOLID_HOLD_MS;
    const counterOutEnd = solidEnd + COUNTER_OUT_MS;
    const curtainEnd = counterOutEnd + CURTAIN_MS;
    let localPhase: Phase = "hold";

    const tick = (now: number) => {
      const elapsed = now - startTime;

      if (elapsed < HOLD_MS) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (elapsed < countEnd) {
        const raw = Math.min((elapsed - HOLD_MS) / COUNT_MS, 1);
        const easedProgress =
          raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;

        if (localPhase !== "counting") {
          localPhase = "counting";
          setPhase("counting");
        }
        setProgress(Math.max(1, Math.min(99, Math.round(easedProgress * 100))));
        setFrameIndex(Math.floor((elapsed - HOLD_MS) / 165) % projects.length);

        const nextOffsets = WORDMARK_GLYPHS.map((_, idx) => {
          const letterStart = idx * 0.095;
          const letterDuration = 0.36;
          const local = Math.min(Math.max((raw - letterStart) / letterDuration, 0), 1);
          return GLYPH_START_OFFSET * (1 - easeOutCubic(local));
        });
        setGlyphOffsets(nextOffsets);

        rafId = requestAnimationFrame(tick);
        return;
      }

      if (elapsed < solidEnd) {
        if (localPhase !== "solid") {
          localPhase = "solid";
          setProgress(100);
          setGlyphOffsets(WORDMARK_GLYPHS.map(() => 0));
          setPhase("solid");
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (elapsed < counterOutEnd) {
        if (localPhase !== "counterOut") {
          localPhase = "counterOut";
          setPhase("counterOut");
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      if (elapsed < curtainEnd) {
        if (localPhase !== "curtain") {
          localPhase = "curtain";
          setPhase("curtain");
        }
        const curtainRaw = Math.min((elapsed - counterOutEnd) / CURTAIN_MS, 1);
        const p = easeInOutQuart(curtainRaw);
        if (clipPathRef.current) {
          clipPathRef.current.setAttribute("d", buildConvexCurtainPath(p));
        }
        if (curtainRaw >= 0.24) {
          announceReady();
        }
        rafId = requestAnimationFrame(tick);
        return;
      }

      announceReady();
      release();
      setPhase("done");
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      release();
    };
  }, [reducedMotion, setScrollLocked]);

  if (phase === "done") return null;

  const activeVisual = projects[frameIndex]?.image ?? projects[0].image;
  const showImageMask = phase === "counting";
  const counterVisible = phase === "counting" || phase === "solid";

  return (
    <>
      {/* Zero-size normalized clipPath driving the curved upward curtain wipe */}
      <svg
        width="0"
        height="0"
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0"
      >
        <defs>
          <clipPath id="webrise-curtain-arc" clipPathUnits="objectBoundingBox">
            <path ref={clipPathRef} d="M 0 0 L 1 0 L 1 1 L 0 1 Z" />
          </clipPath>
        </defs>
      </svg>

      <div
        role="status"
        aria-label="Loading Web Rise Design"
        data-page-loader="true"
        className="fixed inset-0 z-[80] flex flex-col justify-end overflow-hidden bg-paper select-none"
        style={{
          clipPath: phase === "curtain" ? "url(#webrise-curtain-arc)" : undefined,
          WebkitClipPath: phase === "curtain" ? "url(#webrise-curtain-arc)" : undefined,
        }}
      >
        <div className="relative w-full px-[var(--spacing-margin)] pb-[var(--space-sm)]">
          {/* Top-left percentage counter aligned flush above the 'W' */}
          <div
            aria-hidden="true"
            className="line-mask pointer-events-none absolute -translate-y-full pb-[var(--space-2xs)]"
          >
            <p
              className="font-mono type-xs font-normal tabular-nums text-ink"
              style={{
                transform: counterVisible
                  ? "translate3d(0,0%,0)"
                  : "translate3d(0,115%,0)",
                opacity: phase === "hold" ? 0 : 1,
                transitionProperty: "transform, opacity",
                transitionDuration: "240ms",
                transitionTimingFunction: "var(--ease-out-strong)",
              }}
            >
              {progress}%
            </p>
          </div>

          <WordmarkSvg
            clipId="webrise-preloader-stencil"
            fill="#080F24"
            imageHref={showImageMask ? activeVisual : undefined}
            glyphOffsets={glyphOffsets}
          />
        </div>
      </div>
    </>
  );
}
