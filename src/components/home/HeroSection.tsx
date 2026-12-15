"use client";

import React, { useEffect, useState } from "react";
import { siteConfig } from "@/data/site-config";
import { webglBus } from "@/providers/WebGLStateStore";
import { WordmarkSvg } from "@/components/ui/WordmarkSvg";

/**
 * Transparent hero over the fixed liquid-chrome canvas: left-column brand
 * statement, and a full-bleed WEB RISE wordmark anchored to the bottom edge
 * in the same geometry the preloader stencil used.
 */
export function HeroSection() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (webglBus.preloaderDone) {
      setReady(true);
      return;
    }
    const onReady = () => setReady(true);
    window.addEventListener("webrise:ready", onReady);
    return () => window.removeEventListener("webrise:ready", onReady);
  }, []);

  const rise = (delay: number): React.CSSProperties => ({
    opacity: ready ? 1 : 0,
    transform: ready ? "translate3d(0,0,0)" : "translate3d(0,18px,0)",
    transitionProperty: "opacity, transform",
    transitionDuration: "820ms",
    transitionTimingFunction: "var(--ease-out-strong)",
    transitionDelay: `${delay}ms`,
  });

  return (
    <>
      {/* Non-sticky top-100dvh sentinel so WebGL pauses once #studio fully covers the sticky Hero */}
      <div
        data-webgl-exposed="true"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[100dvh]"
      />
      <section
        id="top"
        aria-labelledby="hero-title"
        className="sticky top-0 z-0 flex min-h-[100dvh] flex-col justify-between text-paper"
      >
        <div className="site-grid pt-[34dvh] md:pt-[36dvh]">
          <div
            className="col-span-12 sm:col-span-7 md:col-span-5 lg:col-span-4 xl:col-span-3"
            style={{ textShadow: "0 2px 24px rgba(4, 8, 20, 0.72)" }}
          >
            <p
              className="mb-[var(--space-xs)] font-mono type-2xs font-medium uppercase text-electric-cyan"
              style={rise(80)}
            >
              {siteConfig.tagline}
            </p>
            <p className="type-body" style={rise(160)}>
              {siteConfig.heroBlurb}
            </p>
          </div>
        </div>

        <div className="px-[var(--spacing-margin)] pb-[var(--space-sm)]">
          <h1 id="hero-title">
            <span className="sr-only">Web Rise Design</span>
            <WordmarkSvg fill="#F8FAFF" />
          </h1>
        </div>
      </section>
    </>
  );
}
