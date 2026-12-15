"use client";

import React from "react";
import { siteConfig } from "@/data/site-config";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";

/** Live status pill. The breathing ring pauses while the tab is hidden. */
export function AvailabilityBadge({ className = "" }: { className?: string }) {
  const visible = useDocumentVisibility();

  return (
    <span
      className={`inline-flex items-center gap-[0.75em] rounded-full border border-white/12 bg-ink/70 py-[0.65em] pl-[0.85em] pr-[1.1em] font-mono type-2xs font-medium uppercase text-paper backdrop-blur-md ${className}`}
    >
      <span className="relative grid size-[0.7em] place-items-center" aria-hidden="true">
        <span
          className="status-ring absolute inset-0 rounded-full bg-electric-cyan"
          data-paused={visible ? "false" : "true"}
        />
        <span className="relative size-full rounded-full bg-electric-cyan" />
      </span>
      <span>{siteConfig.availabilityLabel}</span>
    </span>
  );
}
