import React from "react";

export const WORDMARK_VIEWBOX = { w: 1360, h: 185 } as const;

export interface GlyphSlot {
  char: string;
  x: number;
  w: number;
}

/**
 * Deterministic per-glyph geometry spanning the exact 1360x185 viewBox so
 * StencilPreloader (individual staggered rising glyphs) and HeroSection
 * (settled stationary white wordmark) align to the sub-pixel during the
 * curved upward curtain wipe.
 */
export const WORDMARK_GLYPHS: readonly GlyphSlot[] = [
  { char: "W", x: 4, w: 260 },
  { char: "E", x: 280, w: 164 },
  { char: "B", x: 460, w: 180 },
  { char: "R", x: 716, w: 180 },
  { char: "I", x: 912, w: 72 },
  { char: "S", x: 1000, w: 174 },
  { char: "E", x: 1190, w: 166 },
] as const;

const GLYPH_BASELINE_Y = 160;
const GLYPH_FONT_SIZE = 198;

export function WordmarkSvg({
  fill = "#F8FAFF",
  clipId,
  imageHref,
  glyphOffsets,
  className = "",
}: {
  fill?: string;
  clipId?: string;
  imageHref?: string;
  /** Optional per-glyph Y offset in SVG viewBox units (0 = settled on baseline). */
  glyphOffsets?: readonly number[];
  className?: string;
}) {
  const renderGlyphs = (glyphFill?: string) =>
    WORDMARK_GLYPHS.map((slot, idx) => {
      const dy = glyphOffsets ? (glyphOffsets[idx] ?? 0) : 0;
      return (
        <text
          key={`${slot.char}-${idx}`}
          x={slot.x}
          y={GLYPH_BASELINE_Y + dy}
          textLength={slot.w}
          lengthAdjust="spacingAndGlyphs"
          fontSize={GLYPH_FONT_SIZE}
          fontWeight={800}
          fill={glyphFill}
          style={{ fontFamily: "var(--font-display-stack)" }}
        >
          {slot.char}
        </text>
      );
    });

  return (
    <svg
      viewBox={`0 0 ${WORDMARK_VIEWBOX.w} ${WORDMARK_VIEWBOX.h}`}
      className={`block h-auto w-full overflow-visible ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {clipId ? (
        <>
          <defs>
            <clipPath id={clipId}>{renderGlyphs()}</clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="0"
              y="0"
              width={WORDMARK_VIEWBOX.w}
              height={WORDMARK_VIEWBOX.h + 260}
              fill={fill}
            />
            {imageHref && (
              <image
                href={imageHref}
                x="0"
                y="-220"
                width={WORDMARK_VIEWBOX.w}
                height="765"
                preserveAspectRatio="xMidYMid slice"
              />
            )}
          </g>
        </>
      ) : (
        renderGlyphs(fill)
      )}
    </svg>
  );
}
