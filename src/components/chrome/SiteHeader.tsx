"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { List, X } from "@phosphor-icons/react";
import { siteConfig } from "@/data/site-config";
import { WebRiseLogo } from "@/components/ui/WebRiseLogo";
import { KineticRollerLink } from "@/components/ui/KineticRollerLink";
import { StartProjectButton } from "@/components/ui/StartProjectButton";
import { AvailabilityBadge } from "@/components/ui/AvailabilityBadge";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { setOverlayOpen } from "@/providers/WebGLStateStore";

/**
 * Two stacked fixed layers share one 12-column grid:
 *  - Layer A uses mix-blend-difference so the wordmark and nav auto-invert
 *    between the navy WebGL canvas and the paper sections (CRZ.STUDIO).
 *  - Layer B is unblended, so the coloured ribbon mark, availability pill and
 *    blue CTA keep their true brand colours on every surface.
 */
export function SiteHeader() {
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const hiddenRef = useRef(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pendingTargetRef = useRef<string | null>(null);
  const { setScrollLocked, scrollToTarget } = useSmoothScroll();

  useEffect(() => {
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const next = self.direction === 1 && self.scroll() > 140;
        if (next !== hiddenRef.current) {
          hiddenRef.current = next;
          setHidden(next);
        }
      },
    });
    return () => trigger.kill();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const triggerButton = menuButtonRef.current;
    setScrollLocked(true);
    setOverlayOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      setOverlayOpen(false);
      setScrollLocked(false);

      const target = pendingTargetRef.current;
      pendingTargetRef.current = null;
      if (target) {
        requestAnimationFrame(() => {
          scrollToTarget(target);
        });
      } else {
        triggerButton?.focus({ preventScroll: true });
      }
    };
  }, [menuOpen, setScrollLocked, scrollToTarget]);

  const handleMobileNavigate = useCallback((href: string) => {
    pendingTargetRef.current = href;
    setMenuOpen(false);
  }, []);

  const shift = hidden && !menuOpen ? "translate3d(0,-110%,0)" : "translate3d(0,0,0)";
  const layerStyle: React.CSSProperties = {
    transform: shift,
    opacity: hidden && !menuOpen ? 0 : 1,
    transitionProperty: "transform, opacity",
    transitionDuration: hidden ? "350ms" : "600ms",
    transitionTimingFunction: "var(--ease-out-strong)",
  };

  return (
    <>
      {/* Layer A: blended wordmark + navigation */}
      <header
        className="pointer-events-none fixed inset-x-0 top-0 z-50 text-white mix-blend-difference"
        style={layerStyle}
      >
        <div className="site-grid items-start py-[var(--space-sm)]">
          <a
            href="#top"
            aria-label="Web Rise Design, back to top"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget("#top");
            }}
            className="pressable pointer-events-auto col-span-7 w-max type-logo md:col-span-3"
          >
            <WebRiseLogo hideMark />
          </a>

          <nav aria-label="Primary" className="col-span-3 hidden md:block">
            <ul className="flex flex-col type-small font-medium">
              {siteConfig.navItems.map((item) => (
                <li key={item.href} className="pointer-events-auto w-max">
                  <KineticRollerLink href={item.href} label={item.label} />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Layer B: true-colour brand elements */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-50"
        style={layerStyle}
      >
        <div className="site-grid items-start py-[var(--space-sm)]">
          <span className="col-span-7 w-max type-logo md:col-span-3" aria-hidden="true">
            <WebRiseLogo hideText />
          </span>

          <div className="col-span-3 col-start-7 hidden lg:block">
            <AvailabilityBadge className="pointer-events-auto" />
          </div>

          <div className="col-span-5 flex items-center justify-end gap-2 md:col-span-3 md:col-start-10">
            <div className="pointer-events-auto hidden md:block">
              <StartProjectButton />
            </div>
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((v) => !v)}
              className="pressable pointer-events-auto inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-[#080F24]/92 px-4 type-xs font-medium text-paper md:hidden"
            >
              {menuOpen ? (
                <X className="size-4" weight="bold" aria-hidden="true" />
              ) : (
                <List className="size-4" weight="bold" aria-hidden="true" />
              )}
              {menuOpen ? "Close" : "Menu"}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
        className="fixed inset-0 z-[45] flex flex-col justify-between bg-ink px-[var(--spacing-margin)] pb-8 pt-28 text-paper md:hidden"
        style={{
          clipPath: menuOpen ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
          transitionProperty: "clip-path",
          transitionDuration: menuOpen ? "520ms" : "300ms",
          transitionTimingFunction: "var(--ease-drawer)",
        }}
      >
        <nav aria-label="Mobile">
          <ul className="flex flex-col gap-1 type-2xl">
            {siteConfig.navItems.map((item, i) => (
              <li
                key={item.href}
                style={{
                  opacity: menuOpen ? 1 : 0,
                  transform: menuOpen ? "translate3d(0,0,0)" : "translate3d(0,24px,0)",
                  transitionProperty: "opacity, transform",
                  transitionDuration: "460ms",
                  transitionTimingFunction: "var(--ease-out-strong)",
                  transitionDelay: menuOpen ? `${120 + i * 50}ms` : "0ms",
                }}
              >
                <KineticRollerLink
                  href={item.href}
                  label={item.label}
                  className="min-h-[44px] items-center"
                  onCustomNavigate={handleMobileNavigate}
                />
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col items-start gap-4">
          <AvailabilityBadge />
          <StartProjectButton
            size="body"
            onClick={() => handleMobileNavigate("#contact")}
          />
        </div>
      </div>
    </>
  );
}
