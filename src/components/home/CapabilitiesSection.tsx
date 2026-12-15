"use client";

import React, { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { capabilities, capabilitiesIntro } from "@/data/capabilities";
import { siteConfig } from "@/data/site-config";
import { webglBus } from "@/providers/WebGLStateStore";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

/**
 * CRZ.STUDIO #services architecture adapted for Web Rise Design:
 * - Solid Tech White (#F8FAFF) intro header + 4-column studio proof metrics.
 * - 3-column full-height capability cards over a transparent track: each card
 *   owns a .capability-curtain (#F8FAFF) that slides downward on hover to
 *   expose the live Midnight Navy + prismatic WebGL liquid-chrome shader below.
 */
export function CapabilitiesSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLParagraphElement>(null);
  const introWords = capabilitiesIntro.split(" ").filter(Boolean);

  useGSAP(
    () => {
      const intro = introRef.current;
      if (!intro) return;

      const words = gsap.utils.toArray<HTMLElement>("[data-cap-word]", intro);
      const mm = gsap.matchMedia();

      mm.add(
        {
          motionOk: "(prefers-reduced-motion: no-preference)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (ctx) => {
          const { reduce } = ctx.conditions as { reduce: boolean };
          if (reduce) {
            gsap.set(words, { opacity: 1, y: 0 });
            return;
          }

          gsap.fromTo(
            words,
            { opacity: 0.16, y: 8, force3D: true },
            {
              opacity: 1,
              y: 0,
              force3D: true,
              ease: "none",
              stagger: 0.04,
              scrollTrigger: {
                trigger: intro,
                start: "top 84%",
                end: "bottom 58%",
                scrub: true,
              },
            }
          );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      aria-labelledby="capabilities-heading"
      className="relative z-10 text-ink"
    >
      {/* Solid paper header + measurable agency proof strip */}
      <div className="bg-paper pt-[var(--space-xl)] pb-[var(--space-lg)]">
        <div className="site-grid">
          <div className="col-span-12 mb-[var(--space-sm)] md:col-span-3 md:mb-0">
            <h2 id="capabilities-heading" className="label-link type-xs font-normal">
              Services
            </h2>
          </div>

          <p ref={introRef} className="col-span-12 type-xl md:col-span-9">
            {introWords.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                data-cap-word
                className="inline-block"
              >
                {word}&nbsp;
              </span>
            ))}
          </p>
        </div>

        {/* Studio in numbers strip */}
        <div className="site-grid mt-[var(--space-lg)]">
          <dl className="col-span-12 grid grid-cols-2 gap-y-[var(--space-base)] border-t border-line pt-[var(--space-base)] lg:grid-cols-4">
            {siteConfig.studioMetrics.map((metric, idx) => (
              <div
                key={metric.label}
                className={`${
                  idx > 0 ? "lg:border-l lg:border-line lg:pl-[var(--space-sm)]" : ""
                } pr-[var(--space-sm)]`}
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-2">
                  <dd className="whitespace-nowrap type-2xl sm:type-3xl font-semibold tabular-nums text-ink">
                    {metric.value}
                  </dd>
                  <dt className="font-mono type-2xs uppercase text-muted">
                    ({metric.label})
                  </dt>
                </div>
                <p className="mt-[var(--space-xs)] type-small text-ink/75">
                  {metric.detail}
                </p>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* 3-column WebGL-cutout capability cards */}
      <div
        data-webgl-exposed="true"
        className="grid grid-cols-1 border-y border-line lg:grid-cols-3"
      >
        {capabilities.map((cap, idx) => (
          <article
            key={cap.id}
            onPointerEnter={() => {
              webglBus.iridescenceTarget = 1.05;
            }}
            onPointerLeave={() => {
              webglBus.iridescenceTarget = 0.38;
            }}
            className={`capability-card relative flex min-h-[clamp(440px,42vw,920px)] flex-col justify-between overflow-hidden px-[var(--spacing-margin)] py-[var(--space-md)] lg:px-[var(--space-base)] ${
              idx > 0 ? "border-t border-line lg:border-t-0 lg:border-l" : ""
            }`}
          >
            {/* Paper layer that slides down on hover to reveal fixed WebGL canvas */}
            <div
              aria-hidden="true"
              className="capability-curtain pointer-events-none absolute inset-0 bg-paper"
            />

            <div className="relative z-10">
              <span
                className="cap-muted font-mono type-2xs uppercase tabular-nums text-muted"
              >
                0{idx + 1} / Capability
              </span>
              <h3 className="cap-text mt-[var(--space-xs)] type-2xl font-medium text-ink">
                {cap.title}
              </h3>
              <p className="cap-text mt-[var(--space-sm)] max-w-[36ch] type-body text-ink/85">
                {cap.description}
              </p>
            </div>

            <div className="relative z-10 mt-[var(--space-lg)]">
              <p className="cap-muted mb-[var(--space-xs)] type-small text-muted">
                Includes
              </p>
              <ul className="cap-line border-t border-line">
                {cap.includes.map((item) => (
                  <li
                    key={item}
                    className="cap-text cap-line border-b border-line py-[0.75em] type-small text-ink"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
