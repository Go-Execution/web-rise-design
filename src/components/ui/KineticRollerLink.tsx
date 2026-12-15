"use client";

import React from "react";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";

interface KineticRollerLinkProps {
  href: string;
  label: string;
  className?: string;
  external?: boolean;
  /** If provided, handles custom navigation (e.g. closing mobile menu before scrolling). */
  onCustomNavigate?: (href: string) => void;
}

/**
 * Each character sits in a 1.2em clip with a duplicate stacked beneath it.
 * On hover (fine pointers only) or keyboard focus the tracks roll up with a
 * 14ms per-character stagger. In-page anchors route through Lenis.
 */
export function KineticRollerLink({
  href,
  label,
  className = "",
  external = false,
  onCustomNavigate,
}: KineticRollerLinkProps) {
  const { scrollToTarget } = useSmoothScroll();
  const chars = Array.from(label);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (href.startsWith("#")) {
      e.preventDefault();
      if (onCustomNavigate) {
        onCustomNavigate(href);
      } else {
        scrollToTarget(href);
      }
    }
  };

  return (
    <a
      href={href}
      aria-label={label}
      onClick={handleClick}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`kinetic-roller pressable inline-flex w-max outline-none focus-visible:underline focus-visible:underline-offset-4 ${className}`}
    >
      {chars.map((char, i) => {
        const glyph = char === " " ? "\u00A0" : char;
        return (
          <span
            key={`${char}-${i}`}
            aria-hidden="true"
            className="roller-char-clip"
            style={{ "--char-index": i } as React.CSSProperties}
          >
            <span className="roller-char-track">
              <span>{glyph}</span>
              <span>{glyph}</span>
            </span>
          </span>
        );
      })}
    </a>
  );
}
