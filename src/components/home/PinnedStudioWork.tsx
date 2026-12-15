"use client";

import React, { useCallback, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRight } from "@phosphor-icons/react";
import { projects } from "@/data/projects";
import { siteConfig } from "@/data/site-config";
import { ProjectDistortCanvas } from "@/components/webgl/ProjectDistortCanvas";
import { CaseStudyInspector } from "@/components/projects/CaseStudyInspector";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
}

// Timeline beats (arbitrary units, total 10.8):
// 0 -> 4.0  statement words resolve from blur to sharp
// 4.2 -> 5.4 statement exits, showcase enters
// 5.4 -> 10.8 horizontal track scrubs through P / 01 .. P / 05
const TRACK_START = 5.4;
const TOTAL = 10.8;
const TRACK_START_PROGRESS = TRACK_START / TOTAL;

function splitWords(text: string) {
  return text.split(" ").filter(Boolean);
}

/**
 * Desktop: a 420vh section with a sticky 100dvh stage. One scrubbed GSAP
 * timeline plays the studio statement (word-by-word blur reveal), hands off
 * to the indexed project showcase, then pans the card track horizontally.
 * Mobile: everything unpins into a natural vertical flow.
 */
export function PinnedStudioWork() {
  const sectionRef = useRef<HTMLElement>(null);
  const phaseARef = useRef<HTMLDivElement>(null);
  const phaseBRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const activeRef = useRef(0);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const leadWords = splitWords(siteConfig.studioStatementLead);
  const tailWords = splitWords(siteConfig.studioStatementTail);

  const updateActive = useCallback((progress: number) => {
    const local = Math.min(
      Math.max((progress - TRACK_START_PROGRESS) / (1 - TRACK_START_PROGRESS), 0),
      1
    );
    const idx = Math.round(local * (projects.length - 1));
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActiveIndex(idx);
    }
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const phaseA = phaseARef.current;
      const phaseB = phaseBRef.current;
      const track = trackRef.current;
      const bar = progressRef.current;
      const statement = statementRef.current;
      if (!section || !phaseA || !phaseB || !track || !bar || !statement) return;

      const words = gsap.utils.toArray<HTMLElement>("[data-word]", statement);
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 768px)",
          isMobile: "(max-width: 767px)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (ctx) => {
          const { isDesktop, reduce } = ctx.conditions as {
            isDesktop: boolean;
            isMobile: boolean;
            reduce: boolean;
          };

          if (reduce) {
            gsap.set(words, { opacity: 1, filter: "none" });
            if (isDesktop) {
              // Static fallback: show the showcase stage directly, no pin choreography.
              gsap.set(phaseA, { autoAlpha: 0 });
              gsap.set(phaseB, { autoAlpha: 1, y: 0 });
              ScrollTrigger.create({
                trigger: section,
                start: "top top",
                end: "bottom bottom",
                onUpdate: (self) => {
                  updateActive(self.progress);
                  const lastCard = track.lastElementChild as HTMLElement | null;
                  if (!lastCard) return;
                  const maxShift = Math.max(
                    lastCard.offsetLeft + lastCard.offsetWidth - track.clientWidth +
                      parseFloat(getComputedStyle(track).paddingLeft),
                    0
                  );
                  const p = Math.min(Math.max((self.progress - 0.15) / 0.85, 0), 1);
                  gsap.set(track, { x: -maxShift * p });
                  gsap.set(bar, { scaleX: Math.max(p, 1 / projects.length) });
                },
              });
            }
            return;
          }

          if (isDesktop) {
            const getShift = () => {
              const lastCard = track.lastElementChild as HTMLElement | null;
              if (!lastCard) return 0;
              const padRight = parseFloat(getComputedStyle(track).paddingLeft) || 0;
              return -Math.max(
                lastCard.offsetLeft + lastCard.offsetWidth + padRight - track.clientWidth,
                0
              );
            };

            gsap.set(words, { opacity: 0.12, filter: "blur(6px)" });
            gsap.set(phaseB, { autoAlpha: 0, y: () => window.innerHeight * 0.08 });

            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: section,
                start: "top top",
                end: "bottom bottom",
                scrub: 0.6,
                invalidateOnRefresh: true,
                onUpdate: (self) => updateActive(self.progress),
              },
            });

            tl.to(
              words,
              {
                opacity: 1,
                filter: "blur(0px)",
                duration: 0.6,
                stagger: 3.4 / Math.max(words.length, 1),
              },
              0
            )
              .to(phaseA, { autoAlpha: 0, y: () => -window.innerHeight * 0.1, duration: 1 }, 4.2)
              .to(phaseB, { autoAlpha: 1, y: 0, duration: 1 }, 4.4)
              .fromTo(track, { x: 0 }, { x: getShift, duration: TOTAL - TRACK_START }, TRACK_START)
              .fromTo(
                bar,
                { scaleX: 1 / projects.length },
                { scaleX: 1, duration: TOTAL - TRACK_START },
                TRACK_START
              );
            return;
          }

          // Mobile: scrubbed word reveal only; layout flows naturally.
          gsap.fromTo(
            words,
            { opacity: 0.15, filter: "blur(4px)" },
            {
              opacity: 1,
              filter: "blur(0px)",
              ease: "none",
              stagger: 0.05,
              scrollTrigger: {
                trigger: statement,
                start: "top 82%",
                end: "bottom 55%",
                scrub: 0.5,
              },
            }
          );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [updateActive] }
  );

  const openProject = (index: number, trigger: HTMLElement) => {
    lastTriggerRef.current = trigger;
    setOpenIndex(index);
  };

  const closeProject = useCallback(() => {
    setOpenIndex(null);
    lastTriggerRef.current?.focus({ preventScroll: true });
  }, []);

  const active = projects[activeIndex];

  return (
    <section
      id="studio"
      ref={sectionRef}
      aria-label="Studio and selected work"
      className="relative bg-paper text-ink md:h-[420vh]"
    >
      {/* Desktop #work anchor sits at 52% of the outer 420vh scroll track */}
      <div
        id="work"
        aria-hidden="true"
        className="pointer-events-none hidden md:block md:absolute md:inset-x-0 md:top-[52%] md:h-px"
      />
      <div className="md:sticky md:top-0 md:h-[100dvh] md:overflow-hidden">
        {/* Phase A: studio statement */}
        <div
          ref={phaseARef}
          className="site-grid pt-[var(--space-xl)] md:absolute md:inset-x-0 md:top-0 md:pt-[clamp(110px,11vw,190px)]"
        >
          <div className="col-span-12 mb-[var(--space-sm)] md:col-span-3 md:mb-0">
            <span className="label-link type-xs">Studio</span>
          </div>
          <p ref={statementRef} className="col-span-12 type-xl md:col-span-9">
            <span
              aria-hidden="true"
              className="media-frame float-left mr-[0.4em] mt-[0.14em] aspect-video h-[2.6em] overflow-hidden bg-ink"
            >
              <img
                src={projects[0].image}
                alt=""
                className="h-full w-full object-cover"
              />
            </span>
            {leadWords.map((w, i) => (
              <span key={`l-${i}`} data-word className="inline-block will-change-[opacity,filter]">
                {w}&nbsp;
              </span>
            ))}
            {tailWords.map((w, i) => (
              <span
                key={`t-${i}`}
                data-word
                className="inline-block text-muted will-change-[opacity,filter]"
              >
                {w}&nbsp;
              </span>
            ))}
          </p>
        </div>

        {/* Mobile #work anchor sits right above the unpinned Selected Work list */}
        <div id="work-mobile" aria-hidden="true" className="h-0 md:hidden" />

        {/* Phase B: indexed selected work */}
        <div
          ref={phaseBRef}
          className="flex flex-col pb-[var(--space-xl)] pt-[var(--space-xl)] md:absolute md:inset-0 md:justify-between md:pb-[var(--space-sm)] md:pt-[clamp(76px,7.8dvh,124px)]"
        >
          {/* Mobile heading */}
          <div className="site-grid mb-[var(--space-base)] md:hidden">
            <span className="label-link col-span-12 type-xs">Selected work</span>
          </div>

          {/* Desktop shared meta */}
          <div className="site-grid hidden md:grid md:mb-[var(--space-sm)]">
            <div key={`cat-${active.id}`} className="meta-in col-span-3">
              <p className="font-mono type-xs tabular-nums text-electric-blue">
                {active.indexLabel}
                <span className="text-muted"> / {String(projects.length).padStart(2, "0")}</span>
              </p>
              <p className="mt-[var(--space-xs)] type-xs">{active.category}</p>
              <p className="mt-1 type-xs text-muted">{active.deliverables.join(" · ")}</p>
            </div>
            <div key={`title-${active.id}`} className="meta-in col-span-5">
              <h2 className="type-2xl font-medium">{active.title}</h2>
              <p className="mt-[var(--space-2xs)] max-w-[36ch] line-clamp-3 type-small text-ink/80 lg:type-body">
                {active.summary}
              </p>
            </div>
            <div className="col-span-3 col-start-10 flex flex-col items-end justify-end gap-3 self-end">
              <button
                type="button"
                onClick={(e) => openProject(activeIndex, e.currentTarget)}
                className="pressable group inline-flex min-h-[44px] items-center gap-2 type-small font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              >
                Open case study
                <ArrowRight className="cta-arrow size-[1em]" weight="bold" aria-hidden="true" />
              </button>
              <span className="relative block h-px w-[clamp(140px,11vw,220px)] bg-muted/25">
                <span
                  ref={progressRef}
                  className="absolute inset-0 origin-left bg-ink"
                  style={{ transform: `scaleX(${1 / projects.length})` }}
                />
              </span>
            </div>
          </div>

          {/* Card track */}
          <div
            ref={trackRef}
            className="flex flex-col gap-[var(--space-base)] px-[var(--spacing-margin)] will-change-transform md:flex-row md:gap-[var(--spacing-gutter)] md:pr-0"
          >
            {projects.map((project, i) => (
              <article
                key={project.id}
                className="w-full shrink-0 md:w-[min(38vw,calc(44dvh*16/9))]"
              >
                <button
                  type="button"
                  onClick={(e) => openProject(i, e.currentTarget)}
                  aria-label={`Open case study ${project.indexLabel}: ${project.title}`}
                  className="block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-4 focus-visible:ring-offset-paper"
                >
                  <ProjectDistortCanvas
                    imageSrc={project.image}
                    alt={`${project.title} website shown on a laptop`}
                  />
                  <span className="mt-[var(--space-xs)] flex items-baseline gap-3 type-xs">
                    <span
                      className={`font-mono tabular-nums ${
                        i === activeIndex ? "text-electric-blue" : "text-muted"
                      }`}
                    >
                      {project.indexLabel}
                    </span>
                    <span className="font-medium">{project.title}</span>
                  </span>
                  {/* Mobile-only detail */}
                  <span className="mt-2 block type-small text-ink/75 md:hidden">
                    {project.summary}
                  </span>
                  <span className="mt-1 block type-xs text-muted md:hidden">
                    {project.category}
                  </span>
                </button>
              </article>
            ))}
          </div>
        </div>
      </div>

      {openIndex !== null && (
        <CaseStudyInspector
          project={projects[openIndex]}
          nextProject={projects[(openIndex + 1) % projects.length]}
          onNext={() => setOpenIndex((idx) => ((idx ?? 0) + 1) % projects.length)}
          onClose={closeProject}
        />
      )}
    </section>
  );
}
