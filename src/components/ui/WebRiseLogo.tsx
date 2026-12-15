import React from "react";

interface WebRiseLogoProps {
  /** Render the ribbon mark invisibly (keeps its footprint for alignment). */
  hideMark?: boolean;
  /** Render the wordmark text invisibly (keeps its footprint for alignment). */
  hideText?: boolean;
  textColor?: string;
  className?: string;
}

/**
 * Vector recreation of the Web Rise Design rising-ribbon submark
 * (Electric Blue #246BFD, Vivid Violet #7C3AED, Electric Cyan #38D9FF)
 * paired with the WEB RISE / DESIGN wordmark.
 */
export function WebRiseLogo({
  hideMark = false,
  hideText = false,
  textColor = "currentColor",
  className = "",
}: WebRiseLogoProps) {
  const uid = React.useId().replace(/:/g, "");

  return (
    <span className={`inline-flex items-center gap-[0.45em] select-none ${className}`}>
      <svg
        viewBox="0 0 120 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-[1.7em] w-auto shrink-0"
        style={{ visibility: hideMark ? "hidden" : "visible" }}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`wr-b-${uid}`} x1="12" y1="84" x2="72" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E38B1" />
            <stop offset="55%" stopColor="#246BFD" />
            <stop offset="100%" stopColor="#38D9FF" />
          </linearGradient>
          <linearGradient id={`wr-v-${uid}`} x1="34" y1="86" x2="104" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4C1D95" />
            <stop offset="50%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#9F67FF" />
          </linearGradient>
          <linearGradient id={`wr-c-${uid}`} x1="58" y1="58" x2="116" y2="4" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#246BFD" />
            <stop offset="100%" stopColor="#38D9FF" />
          </linearGradient>
        </defs>
        <ellipse cx="15" cy="56" rx="5.5" ry="2.7" transform="rotate(18 15 56)" fill="#246BFD" />
        <ellipse cx="11" cy="66" rx="5" ry="2.5" transform="rotate(6 11 66)" fill="#7C3AED" />
        <ellipse cx="8" cy="76" rx="4.6" ry="2.4" transform="rotate(-24 8 76)" fill="#38D9FF" />
        <path d="M58 64C68 38 82 22 103 14C109 11.5 113 8 116 3C115 12 109 19 98 24C81 31.5 70 45 62 67L58 64Z" fill={`url(#wr-c-${uid})`} />
        <path d="M14 82C23 64 34 50 46 50C57 50 63 60 65 73L54 79C52 67 48 61 42 61C34 61 27 72 22 85C19 85 16 84 14 82Z" fill={`url(#wr-b-${uid})`} />
        <path d="M38 84C54 83 65 69 75 49C83 34 93 24 107 19C97 27 89 38 81 54C70 75 56 88 38 84Z" fill={`url(#wr-v-${uid})`} />
        <path d="M64 85C79 80 91 67 93 56C94 50 90 47 85 49C87 44 94 43 98 48C102 54 97 68 85 77C78 82 71 84.5 64 85Z" fill="#246BFD" />
      </svg>

      <span
        className="inline-flex flex-col leading-none"
        style={{ visibility: hideText ? "hidden" : "visible", color: textColor }}
      >
        <span className="font-display font-bold tracking-[-0.04em]">WEB RISE</span>
        <span className="mt-[0.18em] text-[0.4em] font-semibold uppercase tracking-[0.42em] opacity-75">
          Design
        </span>
      </span>
    </span>
  );
}
