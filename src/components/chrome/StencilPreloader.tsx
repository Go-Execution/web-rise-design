"use client";

import React, { useEffect, useState } from "react";
import { projects } from "@/data/projects";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { webglBus } from "@/providers/WebGLStateStore";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { WordmarkSvg } from "@/components/ui/WordmarkSvg";

type Phase = "counting" | "solid" | "curtain" | "done";

function announceReady() {
  webglBus.preloaderDone = true;
  window.dispatchEvent(new Event("webrise:ready"));
}

/**
 * Paper curtain with a bottom-aligned WEB RISE stencil sharing the exact hero
 * wordmark geometry. Project frames cycle inside the letterforms while a
 * tabular counter climbs; at 100% the stencil turns solid ink and the curtain
 * wipes upward to reveal the live WebGL hero.
 */
export function StencilPreloader() {
  const [progress, setProgress] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("counting");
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
    const timers: number[] = [];
    let rafId = 0;
    const start = performance.now();
    const duration = 1500;

    const release = () => {
      if (released) return;
      released = true;
      document.documentElement.removeAttribute("data-loading");
      setScrollLocked(false);
    };

    const tick = (now: number) => {
      const raw = Math.min((now - start) / duration, 1);
      const eased =
        raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      setProgress(Math.round(eased * 100));
      setFrameIndex(Math.floor(raw * projects.length * 2) % projects.length);

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      setPhase("solid");
      timers.push(
        window.setTimeout(() => {
          setPhase("curtain");
          announceReady();
          timers.push(
            window.setTimeout(() => {
              release();
              setPhase("done");
            }, 780)
          );
        }, 240)
      );
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      timers.forEach((t) => window.clearTimeout(t));
      release();
    };
  }, [reducedMotion, setScrollLocked]);

  if (phase === "done") return null;

  const activeVisual = projects[frameIndex]?.image ?? projects[0].image;
  const settled = phase === "solid" || phase === "curtain";

  return (
    <div
      data-page-loader="true"
      aria-hidden="true"
      className="fixed inset-0 z-[80] flex flex-col justify-end overflow-hidden bg-paper select-none"
      style={{
        transform: phase === "curtain" ? "translate3d(0,-100%,0)" : "translate3d(0,0,0)",
        transitionProperty: "transform",
        transitionDuration: "780ms",
        transitionTimingFunction: "var(--ease-curtain)",
      }}
    >
      <div className="w-full px-[var(--spacing-margin)] pb-[var(--space-sm)]">
        <div className="line-mask mb-[var(--space-2xs)]">
          <span
            className="block font-mono type-xs font-medium tabular-nums text-ink"
            style={{
              transform: settled ? "translate3d(0,110%,0)" : "translate3d(0,0,0)",
              transitionProperty: "transform",
              transitionDuration: "320ms",
              transitionTimingFunction: "var(--ease-out-strong)",
            }}
          >
            {progress}%
          </span>
        </div>

        <WordmarkSvg
          clipId="webrise-preloader-stencil"
          fill="#080F24"
          imageHref={settled ? undefined : activeVisual}
        />
      </div>
    </div>
  );
}
