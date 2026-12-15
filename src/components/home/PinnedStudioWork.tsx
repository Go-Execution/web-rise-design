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

/**
 * Timeline beats across the pinned 560vh Studio -> Portfolio section (total = 14.0):
 *   0.0 -> 0.85  Beat A/B hold: full Studio statement + inline Project #1 thumbnail are 100% solid & readable
 *   0.85 -> 3.85 Beat B: "Studio" label + statement words blur and fade OUT top-to-bottom while thumbnail stays sharp
 *   3.75 -> 6.30 Beat C: sibling cards (#2..#5) rise from below viewport while Project #1 thumbnail FLIP-morphs
 *                        diagonally down-left and scales into Card #1; top project header & progress bar reveal
 *   6.40 -> 14.0 Beat D: horizontal portfolio rail scrubs through P / 01 .. P / 05 with inner image parallax
 */
const DOCK_READY_BEAT = 5.95;
const TRACK_START = 6.4;
const TOTAL = 14.0;
const DOCK_READY_PROGRESS = DOCK_READY_BEAT / TOTAL;
const TRACK_START_PROGRESS = TRACK_START / TOTAL;

function splitWords(text: string) {
  return text.split(" ").filter(Boolean);
}

export function PinnedStudioWork() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const phaseARef = useRef<HTMLDivElement>(null);
  const studioLabelRef = useRef<HTMLSpanElement>(null);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const thumbAnchorRef = useRef<HTMLSpanElement>(null);

  const infoHeaderRef = useRef<HTMLDivElement>(null);
  const progressTrackRef = useRef<HTMLSpanElement>(null);
  const progressThumbRef = useRef<HTMLSpanElement>(null);
  const seeAllBtnRef = useRef<HTMLButtonElement>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLElement>(null);

  const activeRef = useRef(0);
  const dockedRef = useRef(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDocked, setIsDocked] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const statementWords = [
    ...splitWords(siteConfig.studioStatementLead),
    ...splitWords(siteConfig.studioStatementTail),
  ];

  const syncScrollState = useCallback((progress: number) => {
    const nextDocked = progress >= DOCK_READY_PROGRESS;
    if (nextDocked !== dockedRef.current) {
      dockedRef.current = nextDocked;
      setIsDocked(nextDocked);
    }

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
      const stage = stageRef.current;
      const phaseA = phaseARef.current;
      const studioLabel = studioLabelRef.current;
      const statement = statementRef.current;
      const thumbAnchor = thumbAnchorRef.current;
      const infoHeader = infoHeaderRef.current;
      const progressTrack = progressTrackRef.current;
      const progressThumb = progressThumbRef.current;
      const seeAllBtn = seeAllBtnRef.current;
      const track = trackRef.current;
      const firstCard = firstCardRef.current;

      if (
        !section ||
        !stage ||
        !phaseA ||
        !studioLabel ||
        !statement ||
        !thumbAnchor ||
        !infoHeader ||
        !progressTrack ||
        !progressThumb ||
        !seeAllBtn ||
        !track ||
        !firstCard
      ) {
        return;
      }

      const words = gsap.utils.toArray<HTMLElement>("[data-word]", statement);
      const cards = gsap.utils.toArray<HTMLElement>("[data-portfolio-card]", track);
      const siblingCards = cards.slice(1);
      const infoLines = gsap.utils.toArray<HTMLElement>("[data-info-line]", infoHeader);
      const parallaxLayers = gsap.utils.toArray<HTMLElement>("[data-card-parallax]", track);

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
            gsap.set(words, { autoAlpha: 1, y: 0, filter: "none" });
            if (isDesktop) {
              dockedRef.current = true;
              setIsDocked(true);
              gsap.set(phaseA, { autoAlpha: 0 });
              gsap.set([firstCard, ...siblingCards], {
                clearProps: "transform",
                autoAlpha: 1,
              });
              gsap.set([infoLines, progressTrack, seeAllBtn], {
                autoAlpha: 1,
                yPercent: 0,
              });

              ScrollTrigger.create({
                trigger: section,
                start: "top top",
                end: "bottom bottom",
                onUpdate: (self) => {
                  const p = Math.min(Math.max((self.progress - 0.1) / 0.9, 0), 1);
                  const idx = Math.round(p * (projects.length - 1));
                  if (idx !== activeRef.current) {
                    activeRef.current = idx;
                    setActiveIndex(idx);
                  }
                  const lastCard = track.lastElementChild as HTMLElement | null;
                  if (!lastCard) return;
                  const padRight = parseFloat(getComputedStyle(track).paddingLeft) || 0;
                  const maxShift = Math.max(
                    lastCard.offsetLeft + lastCard.offsetWidth + padRight - track.clientWidth,
                    0
                  );
                  gsap.set(track, { x: -maxShift * p });
                  gsap.set(progressThumb, {
                    xPercent: p * (projects.length - 1) * 100,
                  });
                },
              });
            }
            return;
          }

          if (!isDesktop) {
            dockedRef.current = true;
            setIsDocked(true);
            gsap.set([words, studioLabel], { autoAlpha: 1, y: 0, filter: "none" });
            return;
          }

          /**
           * Transform-invariant FLIP measurement from Card #1's natural bottom-left
           * docked slot up into the inline float-left paragraph thumbnail anchor.
           */
          const computeFlip = () => {
            const stageRect = stage.getBoundingClientRect();
            const anchorRect = thumbAnchor.getBoundingClientRect();

            const anchorX = anchorRect.left - stageRect.left;
            const anchorY = anchorRect.top - stageRect.top;
            const anchorW = Math.max(anchorRect.width, 1);

            const dockedW = Math.max(firstCard.offsetWidth, 1);
            const dockedH = Math.max(firstCard.offsetHeight, 1);
            const dockedX = firstCard.offsetLeft;
            const dockedY = stage.clientHeight - dockedH;

            return {
              dx: anchorX - dockedX,
              dy: anchorY - dockedY,
              s: anchorW / dockedW,
            };
          };

          const getRailShift = () => {
            const lastCard = track.lastElementChild as HTMLElement | null;
            if (!lastCard) return 0;
            const padRight = parseFloat(getComputedStyle(track).paddingLeft) || 0;
            return -Math.max(
              lastCard.offsetLeft + lastCard.offsetWidth + padRight - track.clientWidth,
              0
            );
          };

          // Initial Beat A state: statement is 100% crisp & readable; Card #1 sits inside the paragraph anchor
          gsap.set([studioLabel, ...words], {
            autoAlpha: 1,
            y: 0,
            filter: "blur(0px)",
          });
          gsap.set(firstCard, {
            transformOrigin: "0% 0%",
            x: () => computeFlip().dx,
            y: () => computeFlip().dy,
            scale: () => computeFlip().s,
            force3D: true,
          });
          gsap.set(siblingCards, {
            yPercent: 112,
            force3D: true,
          });
          gsap.set(progressTrack, { autoAlpha: 0 });
          gsap.set(seeAllBtn, { autoAlpha: 0, yPercent: 110 });
          gsap.set(infoLines, { autoAlpha: 0, yPercent: 115 });
          gsap.set(progressThumb, { xPercent: 0 });
          gsap.set(parallaxLayers, { xPercent: -5 });

          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => syncScrollState(self.progress),
            },
          });

          // Beat B (0.85 -> 3.85): "Studio" label + statement words blur and fade OUT top-to-bottom
          tl.to(
            studioLabel,
            {
              autoAlpha: 0,
              y: -12,
              filter: "blur(5px)",
              duration: 0.9,
              ease: "power1.in",
            },
            0.85
          ).to(
            words,
            {
              autoAlpha: 0,
              y: -14,
              filter: "blur(7px)",
              duration: 0.78,
              stagger: 2.22 / Math.max(words.length, 1),
              ease: "power1.in",
            },
            0.85
          );

          // Beat C (3.75 -> 6.30): Sibling cards rise in stagger while Project #1 morphs down-left into Card #1
          tl.fromTo(
            siblingCards,
            { yPercent: 112 },
            {
              yPercent: 0,
              duration: 1.55,
              stagger: 0.26,
              ease: "power2.out",
            },
            3.75
          )
            .fromTo(
              firstCard,
              {
                x: () => computeFlip().dx,
                y: () => computeFlip().dy,
                scale: () => computeFlip().s,
              },
              {
                x: 0,
                y: 0,
                scale: 1,
                duration: 2.25,
                ease: "power2.inOut",
              },
              3.92
            )
            .to(
              progressTrack,
              {
                autoAlpha: 1,
                duration: 0.65,
                ease: "power2.out",
              },
              5.05
            )
            .to(
              seeAllBtn,
              {
                autoAlpha: 1,
                yPercent: 0,
                duration: 0.7,
                ease: "power3.out",
              },
              5.25
            )
            .to(
              infoLines,
              {
                autoAlpha: 1,
                yPercent: 0,
                duration: 0.75,
                stagger: 0.08,
                ease: "power3.out",
              },
              5.42
            );

          // Beat D (6.40 -> 14.0): Horizontal rail pan + sliding 20% progress thumb + inner card parallax
          tl.fromTo(
            track,
            { x: 0 },
            {
              x: getRailShift,
              duration: TOTAL - TRACK_START,
              ease: "none",
            },
            TRACK_START
          )
            .fromTo(
              progressThumb,
              { xPercent: 0 },
              {
                xPercent: (projects.length - 1) * 100,
                duration: TOTAL - TRACK_START,
                ease: "none",
              },
              TRACK_START
            )
            .fromTo(
              parallaxLayers,
              { xPercent: -5 },
              {
                xPercent: 5,
                duration: TOTAL - TRACK_START,
                ease: "none",
              },
              TRACK_START
            );
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef, dependencies: [syncScrollState] }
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
      className="relative z-10 bg-paper text-ink md:h-[560vh]"
    >
      {/* Desktop #work anchor lands right as Card #1 finishes docking into the horizontal portfolio stage */}
      <div
        id="work"
        aria-hidden="true"
        className="pointer-events-none hidden md:absolute md:inset-x-0 md:top-[45%] md:block md:h-px"
      />

      <div
        ref={stageRef}
        className="relative md:sticky md:top-0 md:h-[100dvh] md:overflow-hidden"
      >
        {/* Phase A / Beat A & B: Full readable Studio Statement that dissolves top-to-bottom on scroll */}
        <div
          ref={phaseARef}
          className="site-grid pointer-events-none pt-[var(--space-xl)] md:absolute md:inset-x-0 md:top-0 md:z-10 md:pt-[clamp(104px,14.2dvh,164px)]"
        >
          <div className="col-span-12 mb-[var(--space-sm)] md:col-span-3 md:mb-0">
            <span ref={studioLabelRef} className="label-link inline-block type-xs">
              Studio
            </span>
          </div>

          <p ref={statementRef} className="col-span-12 type-xl text-ink md:col-span-9">
            {/* Desktop float-left geometry anchor where Card #1 perches before morphing down into the rail */}
            <span
              ref={thumbAnchorRef}
              aria-hidden="true"
              className="float-left mr-[20px] mt-[0.14em] hidden aspect-video w-[clamp(165px,14.32vw,236px)] md:block"
            />
            {/* Mobile inline floated image */}
            <span
              aria-hidden="true"
              className="media-frame float-left mr-[0.45em] mt-[0.14em] aspect-video h-[2.5em] overflow-hidden bg-ink md:hidden"
            >
              <img
                src={projects[0].image}
                alt=""
                className="h-full w-full object-cover"
              />
            </span>
            {statementWords.map((w, i) => (
              <span key={`w-${i}`} data-word className="inline-block">
                {w}&nbsp;
              </span>
            ))}
          </p>
        </div>

        {/* Mobile #work anchor */}
        <div id="work-mobile" aria-hidden="true" className="h-0 md:hidden" />

        {/* Desktop Shared Top Project Header (Beat C reveal + Beat D active project swap) */}
        <div
          ref={infoHeaderRef}
          aria-live="polite"
          className="site-grid pointer-events-none hidden md:absolute md:inset-x-0 md:top-[clamp(96px,13.3dvh,154px)] md:z-20 md:grid"
        >
          <div className="col-span-3 pr-2">
            <div className="line-mask">
              <div data-info-line>
                <p key={`cat-${active.id}`} className="meta-in type-xs font-medium text-ink">
                  <span className="mr-2 font-mono tabular-nums text-electric-blue">
                    {active.indexLabel}
                  </span>
                  {active.category}
                </p>
              </div>
            </div>
            <div className="line-mask mt-[var(--space-2xs)]">
              <div data-info-line>
                <p key={`del-${active.id}`} className="meta-in type-xs text-muted">
                  {active.deliverables.join(" · ")}
                </p>
              </div>
            </div>
          </div>

          <div className="col-span-6 col-start-4">
            <div className="line-mask pb-1">
              <div data-info-line>
                <h2 key={`title-${active.id}`} className="meta-in type-2xl font-medium text-ink">
                  {active.title}
                </h2>
              </div>
            </div>
            <div className="line-mask mt-[var(--space-xs)]">
              <div data-info-line>
                <p
                  key={`sum-${active.id}`}
                  className="meta-in max-w-[38ch] type-small text-ink/82 lg:type-body"
                >
                  {active.summary}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Portfolio Stage: Mobile stacked list / Desktop bottom-docked horizontal rail */}
        <div className="flex flex-col pb-[var(--space-xl)] pt-[var(--space-xl)] md:absolute md:inset-x-0 md:bottom-0 md:z-20 md:pb-0 md:pt-0">
          {/* Mobile section heading */}
          <div className="md:hidden">
            <div className="site-grid mb-[var(--space-base)]">
              <span className="label-link col-span-12 type-xs">Selected work</span>
            </div>
          </div>

          {/* Desktop right-aligned CTA + 5-segment sliding progress bar sitting 20px above the cards */}
          <div className="mb-[20px] hidden flex-col items-end gap-3.5 pr-[var(--spacing-margin)] md:flex">
            <div className="line-mask">
              <button
                ref={seeAllBtnRef}
                type="button"
                tabIndex={isDocked ? 0 : -1}
                onClick={(e) => openProject(activeIndex, e.currentTarget)}
                className="pressable group inline-flex min-h-[32px] items-center gap-2 type-xs font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-electric-blue"
              >
                Open case study
                <ArrowRight className="cta-arrow size-[0.95em]" weight="bold" aria-hidden="true" />
              </button>
            </div>

            <span
              ref={progressTrackRef}
              aria-hidden="true"
              className="relative block h-px w-[clamp(160px,15.3vw,240px)] overflow-hidden bg-ink/18"
            >
              <span
                ref={progressThumbRef}
                className="block h-full bg-ink will-change-transform"
                style={{ width: `${100 / projects.length}%` }}
              />
            </span>
          </div>

          {/* Card Rail (flush with bottom of viewport on desktop; Card #1 morphs down from thumbAnchorRef) */}
          <div
            ref={trackRef}
            className="relative flex flex-col gap-[var(--space-base)] px-[var(--spacing-margin)] will-change-transform md:flex-row md:gap-[20px] md:pr-0"
          >
            {projects.map((project, i) => {
              const cardInteractive = i === 0 ? isDocked : true;
              return (
                <article
                  key={project.id}
                  ref={i === 0 ? firstCardRef : undefined}
                  data-portfolio-card
                  className="w-full shrink-0 md:w-[min(37.8vw,calc(40dvh*16/9))]"
                >
                  <button
                    type="button"
                    tabIndex={cardInteractive ? 0 : -1}
                    disabled={!cardInteractive}
                    onClick={(e) => openProject(i, e.currentTarget)}
                    aria-label={`Open case study ${project.indexLabel}: ${project.title}`}
                    className={`block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-electric-blue focus-visible:ring-offset-4 focus-visible:ring-offset-paper ${
                      cardInteractive ? "cursor-pointer" : "pointer-events-none"
                    }`}
                  >
                    <ProjectDistortCanvas
                      imageSrc={project.image}
                      alt={`${project.title} showcase photograph`}
                      interactive={cardInteractive}
                      parallax
                    />

                    {/* Mobile-only per-card captions (desktop displays clean flush cards + top shared header like crz.studio) */}
                    <span className="mt-[var(--space-xs)] flex items-baseline gap-3 type-xs md:hidden">
                      <span className="font-mono tabular-nums text-electric-blue">
                        {project.indexLabel}
                      </span>
                      <span className="font-medium">{project.title}</span>
                    </span>
                    <span className="mt-2 block type-small text-ink/75 md:hidden">
                      {project.summary}
                    </span>
                    <span className="mt-1 block type-xs text-muted md:hidden">
                      {project.category}
                    </span>
                  </button>
                </article>
              );
            })}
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
