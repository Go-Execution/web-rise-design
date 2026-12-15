"use client";

import React from "react";
import { ArrowRight } from "@phosphor-icons/react";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";

interface StartProjectButtonProps {
  label?: string;
  size?: "xs" | "body";
  tone?: "blue" | "paper";
  onClick?: () => void;
  className?: string;
}

/** Button-in-button CTA: label plus a nested square arrow badge. */
export function StartProjectButton({
  label = "Start a project",
  size = "xs",
  tone = "blue",
  onClick,
  className = "",
}: StartProjectButtonProps) {
  const { scrollToTarget } = useSmoothScroll();

  const palette =
    tone === "blue"
      ? { shell: "bg-electric-blue text-paper", badge: "bg-paper text-electric-blue" }
      : { shell: "bg-paper text-ink", badge: "bg-ink text-paper" };

  return (
    <button
      type="button"
      onClick={() => (onClick ? onClick() : scrollToTarget("#contact"))}
      className={`pressable group inline-flex min-h-[40px] items-center gap-[0.7em] py-[0.3em] pl-[0.85em] pr-[0.3em] font-medium outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-ink ${
        size === "xs" ? "type-xs" : "type-body"
      } ${palette.shell} ${className}`}
    >
      <span className="whitespace-nowrap">{label}</span>
      <span className={`grid size-[1.75em] place-items-center ${palette.badge}`}>
        <ArrowRight className="cta-arrow size-[0.95em]" weight="bold" aria-hidden="true" />
      </span>
    </button>
  );
}
