"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { awards, type AwardRow } from "@/data/awards";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

const PREVIEW_SPRING = { stiffness: 210, damping: 24, mass: 0.6 };

export function AwardsSection() {
  const [hoveredAward, setHoveredAward] = useState<AwardRow | null>(null);
  const [finePointer, setFinePointer] = useState(false);
  const reducedMotion = useReducedMotionSafe();

  const pointerX = useMotionValue(-400);
  const pointerY = useMotionValue(-400);
  const smoothX = useSpring(pointerX, PREVIEW_SPRING);
  const smoothY = useSpring(pointerY, PREVIEW_SPRING);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    setFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setFinePointer(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!finePointer || reducedMotion) return;
    pointerX.set(e.clientX + 24);
    pointerY.set(e.clientY - 110);
  };

  return (
    <section
      id="recognition"
      aria-labelledby="awards-heading"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setHoveredAward(null)}
      className="relative z-10 bg-paper py-[var(--space-xl)] text-ink"
    >
      <div className="site-grid">
        <div className="col-span-12 mb-[var(--space-md)]">
          <h2 id="awards-heading" className="label-link type-xs font-normal">
            Awards &amp; Recognition
          </h2>
        </div>

        <ul className="awards-list col-span-12 border-t border-line">
          {awards.map((award) => (
            <li
              key={award.id}
              onPointerEnter={() => setHoveredAward(award)}
              className="award-row grid grid-cols-12 items-center gap-y-2 border-b border-line py-[var(--space-row)]"
            >
              <div className="col-span-12 flex items-center gap-3 md:col-span-7">
                <span className="type-2xl font-medium">{award.recognition}</span>
                <ArrowUpRight
                  className="size-[1.15em] shrink-0 text-electric-blue"
                  weight="bold"
                  aria-hidden="true"
                />
              </div>

              <div className="col-span-8 md:col-span-3">
                <p className="type-small font-medium text-ink">
                  {award.organization}
                </p>
                <p className="type-small text-muted">{award.project}</p>
              </div>

              <div className="col-span-4 text-right font-mono type-small tabular-nums text-muted md:col-span-2">
                {award.year}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Spring-smoothed floating preview frame (zero React re-renders per mousemove) */}
      {finePointer && !reducedMotion && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-30 w-[300px] overflow-hidden bg-ink shadow-2xl media-frame-dark"
          style={{
            x: smoothX,
            y: smoothY,
          }}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{
            opacity: hoveredAward ? 1 : 0,
            scale: hoveredAward ? 1 : 0.95,
          }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
        >
          {hoveredAward && (
            <img
              src={hoveredAward.previewImage}
              alt=""
              className="aspect-video w-full object-cover"
            />
          )}
        </motion.div>
      )}
    </section>
  );
}
