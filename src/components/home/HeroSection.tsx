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
    filter: ready ? "blur(0px)" : "blur(6px)",
    transitionProperty: "opacity, transform, filter",
    transitionDuration: "900ms",
    transitionTimingFunction: "var(--ease-out-strong)",
    transitionDelay: `${delay}ms`,
  });

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative flex min-h-[100dvh] flex-col justify-between text-paper"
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
        <h1 id="hero-title" className="line-mask">
          <span className="sr-only">Web Rise Design</span>
          <span
            className="block"
            style={{
              transform: ready ? "translate3d(0,0,0)" : "translate3d(0,102%,0)",
              transitionProperty: "transform",
              transitionDuration: "1100ms",
              transitionTimingFunction: "var(--ease-curtain)",
            }}
          >
            <WordmarkSvg fill="#F8FAFF" />
          </span>
        </h1>
      </div>
    </section>
  );
}
