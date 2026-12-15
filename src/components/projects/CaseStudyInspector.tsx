"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "@phosphor-icons/react";
import type { ProjectCaseStudy } from "@/data/projects";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { setOverlayOpen, webglBus } from "@/providers/WebGLStateStore";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, select, textarea';

/**
 * Full-screen case study sheet that keeps the experience on one page.
 * Enters with a bottom-up clip-path curtain (760ms, a deliberate one-off
 * transition) and exits faster (420ms). Lenis is paused while it is open,
 * focus is trapped inside, and Escape closes it.
 */
export function CaseStudyInspector({
  project,
  nextProject,
  onNext,
  onClose,
}: {
  project: ProjectCaseStudy;
  nextProject: ProjectCaseStudy;
  onNext: () => void;
  onClose: () => void;
}) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closingRef = useRef(false);
  const reducedMotion = useReducedMotionSafe();
  const { setScrollLocked } = useSmoothScroll();

  useEffect(() => {
    setScrollLocked(true);
    setOverlayOpen(true);
    webglBus.iridescenceTarget = 0.9;
    const raf = requestAnimationFrame(() => setOpen(true));
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      cancelAnimationFrame(raf);
      setOverlayOpen(false);
      setScrollLocked(false);
      webglBus.iridescenceTarget = 0.38;
    };
  }, [setScrollLocked]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [project.slug]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    setOpen(false);
    window.setTimeout(onClose, reducedMotion ? 0 : 420);
  }, [onClose, reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        requestClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
      ).filter((n) => n.offsetParent !== null);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestClose]);

  const duration = reducedMotion ? 0 : open ? 760 : 420;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      className="fixed inset-0 z-[70] bg-ink text-paper"
      style={{
        clipPath: open ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
        transitionProperty: "clip-path",
        transitionDuration: `${duration}ms`,
        transitionTimingFunction: open ? "var(--ease-curtain)" : "var(--ease-drawer)",
      }}
    >
      <div
        ref={scrollRef}
        data-lenis-prevent
        className="h-full overflow-y-auto overscroll-contain"
      >
        {/* Sticky top bar */}
        <div className="sticky top-0 z-10 border-b border-white/10 bg-ink/85 backdrop-blur-md">
          <div className="site-grid items-center py-[var(--space-xs)]">
            <span className="col-span-4 font-mono type-xs tabular-nums text-electric-cyan md:col-span-3">
              {project.indexLabel}
            </span>
            <span className="col-span-5 hidden type-xs text-muted-on-dark md:block">
              {project.category}
            </span>
            <div className="col-span-8 flex justify-end md:col-span-4 md:col-start-9">
              <button
                ref={closeRef}
                type="button"
                onClick={requestClose}
                className="pressable inline-flex min-h-[44px] items-center gap-2 px-2 type-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan"
              >
                Close
                <X className="size-4" weight="bold" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <article key={project.slug} className="meta-in">
          {/* Header */}
          <header className="site-grid pt-[var(--space-lg)]">
            <p className="col-span-12 type-xs text-muted-on-dark md:col-span-6">
              {project.category}, {project.year} · {project.location}
            </p>
            <p className="col-span-12 mt-2 type-xs text-muted-on-dark md:col-span-6 md:mt-0 md:text-right">
              {project.deliverables.join(", ")}
            </p>
            <h2
              id="case-study-title"
              className="col-span-12 mt-[var(--space-sm)] type-3xl font-semibold"
            >
              {project.title}
            </h2>
          </header>

          <div className="mt-[var(--space-md)] px-[var(--spacing-margin)]">
            <img
              src={project.image}
              alt={`${project.title} website shown on a laptop`}
              className="media-frame-dark aspect-video w-full object-cover"
            />
          </div>

          {/* Brief + specs */}
          <section className="site-grid gap-y-[var(--space-base)] py-[var(--space-xl)]">
            <div className="col-span-12 md:col-span-7">
              <h3 className="label-link mb-[var(--space-sm)] type-xs">The brief</h3>
              <p className="type-xl">{project.brief}</p>
            </div>
            <dl className="col-span-12 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 self-start type-small md:col-span-4 md:col-start-9">
              <dt className="text-muted-on-dark">Client</dt>
              <dd>{project.client}</dd>
              <dt className="text-muted-on-dark">Services</dt>
              <dd>{project.deliverables.join(", ")}</dd>
              <dt className="text-muted-on-dark">Year</dt>
              <dd className="tabular-nums">{project.year}</dd>
              <dt className="text-muted-on-dark">Timeline</dt>
              <dd>{project.timeline}</dd>
              <dt className="text-muted-on-dark">Live site</dt>
              <dd className="underline underline-offset-4">{project.liveDomain}</dd>
            </dl>
          </section>

          {/* Approach + outcomes */}
          <section className="site-grid gap-y-[var(--space-base)] border-t border-white/10 py-[var(--space-lg)]">
            <div className="col-span-12 flex flex-col gap-[var(--space-base)] md:col-span-4">
              <div>
                <h3 className="mb-2 type-xs text-muted-on-dark">Approach</h3>
                <p className="type-body">{project.approach}</p>
              </div>
              <div>
                <h3 className="mb-2 type-xs text-muted-on-dark">Technology</h3>
                <p className="type-body">{project.architecture}</p>
              </div>
            </div>
            <div className="col-span-12 md:col-span-7 md:col-start-6">
              <ul className="grid grid-cols-1 border-t border-white/10 sm:grid-cols-3">
                {project.metrics.map((m) => (
                  <li
                    key={m.label}
                    className="border-b border-white/10 py-[var(--space-sm)] sm:border-b-0 sm:border-r sm:pr-4 sm:last:border-r-0 sm:[&:not(:first-child)]:pl-4"
                  >
                    <span className="block font-display type-2xl font-semibold tabular-nums">
                      {m.value}
                    </span>
                    <span className="mt-2 block type-xs text-muted-on-dark">{m.label}</span>
                  </li>
                ))}
              </ul>
              {project.galleryImages[1] && (
                <img
                  src={project.galleryImages[1]}
                  alt={`${project.title} interface detail`}
                  loading="lazy"
                  className="media-frame-dark mt-[var(--space-base)] aspect-video w-full object-cover"
                />
              )}
            </div>
          </section>

          {/* Quote */}
          <section className="site-grid border-t border-white/10 py-[var(--space-xl)]">
            <blockquote className="col-span-12 md:col-span-9 md:col-start-4">
              <p className="type-xl">&ldquo;{project.quote.text}&rdquo;</p>
              <footer className="mt-[var(--space-sm)] type-small text-muted-on-dark">
                {project.quote.author}, {project.quote.role}
              </footer>
            </blockquote>
          </section>

          {/* Next project */}
          <button
            type="button"
            onClick={onNext}
            className="group block w-full border-t border-white/10 text-left outline-none focus-visible:bg-ink-elevated"
          >
            <span className="site-grid items-end py-[var(--space-xl)]">
              <span className="col-span-12 mb-[var(--space-xs)] font-mono type-xs text-electric-cyan md:col-span-3 md:mb-0">
                Next · {nextProject.indexLabel}
              </span>
              <span className="col-span-12 flex items-center justify-between gap-6 md:col-span-9">
                <span className="type-2xl font-semibold">{nextProject.title}</span>
                <span className="grid size-[clamp(44px,4vw,72px)] shrink-0 place-items-center bg-electric-blue text-paper">
                  <ArrowRight className="cta-arrow size-1/2" weight="bold" aria-hidden="true" />
                </span>
              </span>
            </span>
          </button>
        </article>
      </div>
    </div>
  );
}
