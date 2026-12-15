/**
 * next/font generates hashed family names (e.g. "__Sora_3f1a2b"), so canvas and
 * SVG text must resolve the real family from the CSS variable it exposes.
 */
export function resolveFontFamily(cssVar: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(cssVar)
    .trim();
  return value ? `${value}, ${fallback}` : fallback;
}
