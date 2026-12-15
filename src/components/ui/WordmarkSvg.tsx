import React from "react";

export const WORDMARK_VIEWBOX = { w: 1360, h: 185 } as const;

/**
 * Full-bleed WEB RISE wordmark. textLength forces the glyph run to span the
 * exact viewBox width regardless of font metrics, so the preloader stencil and
 * the hero H1 occupy identical geometry and the handoff between them is exact.
 */
export function WordmarkSvg({
  fill = "#F8FAFF",
  clipId,
  imageHref,
  className = "",
}: {
  fill?: string;
  clipId?: string;
  imageHref?: string;
  className?: string;
}) {
  const textProps = {
    x: 4,
    y: 158,
    textLength: WORDMARK_VIEWBOX.w - 8,
    lengthAdjust: "spacingAndGlyphs" as const,
    fontSize: 200,
    fontWeight: 800,
    style: { fontFamily: "var(--font-display-stack)", letterSpacing: "-0.04em" },
  };

  return (
    <svg
      viewBox={`0 0 ${WORDMARK_VIEWBOX.w} ${WORDMARK_VIEWBOX.h}`}
      className={`block h-auto w-full ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {clipId ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <text {...textProps}>WEB RISE</text>
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect width={WORDMARK_VIEWBOX.w} height={WORDMARK_VIEWBOX.h} fill={fill} />
            {imageHref && (
              <image
                href={imageHref}
                x="0"
                y="-290"
                width={WORDMARK_VIEWBOX.w}
                height="765"
                preserveAspectRatio="xMidYMid slice"
              />
            )}
          </g>
        </>
      ) : (
        <text {...textProps} fill={fill}>
          WEB RISE
        </text>
      )}
    </svg>
  );
}
