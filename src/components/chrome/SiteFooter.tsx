"use client";

import React, { useEffect, useRef } from "react";
import { siteConfig } from "@/data/site-config";
import { KineticRollerLink } from "@/components/ui/KineticRollerLink";
import { StartProjectButton } from "@/components/ui/StartProjectButton";
import { StudioClock } from "@/components/ui/StudioClock";
import { FooterGlassWordmark } from "@/components/webgl/FooterGlassWordmark";
import { webglBus } from "@/providers/WebGLStateStore";

/**
 * Full-100dvh transparent studio footer over the persistent dark liquid-chrome
 * WebGL canvas, culminating in the refractive bevel-glass WEB RISE wordmark.
 */
export function SiteFooter() {
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        webglBus.iridescenceTarget = entry.isIntersecting ? 0.92 : 0.38;
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer
      id="site-footer"
      data-webgl-exposed="true"
      ref={footerRef}
      className="relative z-20 flex min-h-[100dvh] flex-col justify-between pt-[var(--space-xl)] pb-[var(--space-sm)] text-paper"
    >
      {/* Top CTA row */}
      <div className="site-grid items-start gap-y-[var(--space-base)]">
        <div className="col-span-12 md:col-span-7">
          <p className="mb-[var(--space-xs)] font-mono type-2xs uppercase text-electric-cyan">
            {siteConfig.tagline}
          </p>
          <h2 className="type-2xl font-medium">
            Let&rsquo;s design your brand to rise
          </h2>
        </div>

        <div className="col-span-12 flex md:col-span-5 md:justify-end">
          <StartProjectButton size="body" tone="paper" />
        </div>
      </div>

      {/* Middle 3-column directory */}
      <div
        className="site-grid my-[var(--space-lg)] gap-y-[var(--space-base)]"
        style={{ textShadow: "0 2px 20px rgba(4, 8, 20, 0.75)" }}
      >
        <div className="col-span-6 md:col-span-3">
          <p className="mb-[var(--space-xs)] type-xs text-muted-on-dark">Menu</p>
          <ul className="flex flex-col gap-1 type-body font-medium">
            {siteConfig.navItems.map((item) => (
              <li key={item.href}>
                <KineticRollerLink href={item.href} label={item.label} />
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-6 md:col-span-3 md:col-start-5">
          <p className="mb-[var(--space-xs)] type-xs text-muted-on-dark">Follow</p>
          <ul className="flex flex-col gap-1 type-body font-medium">
            {siteConfig.socialLinks.map((link) => (
              <li key={link.label}>
                <KineticRollerLink
                  href={link.href}
                  label={link.label}
                  external
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-12 md:col-span-4 md:col-start-9 md:text-right">
          <p className="mb-[var(--space-xs)] type-xs text-muted-on-dark">
            Contact
          </p>
          <div className="flex flex-col gap-1 type-body font-medium md:items-end">
            <KineticRollerLink
              href={`mailto:${siteConfig.email}`}
              label={siteConfig.email}
            />
            <p className="text-muted-on-dark">
              <StudioClock /> · {siteConfig.location}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom refractive bevel-glass WebGL wordmark + brand motto */}
      <div className="px-[var(--spacing-margin)]">
        <FooterGlassWordmark text={siteConfig.wordmarkPrimary} />

        <div className="mt-[var(--space-xs)] flex flex-col items-center justify-between gap-2 border-t border-white/12 pt-[var(--space-xs)] text-center sm:flex-row sm:text-left">
          <p className="font-mono type-2xs uppercase text-muted-on-dark">
            {siteConfig.motto}
          </p>
          <p className="font-mono type-2xs tabular-nums text-muted-on-dark">
            &copy; {siteConfig.copyrightYear} {siteConfig.name.toUpperCase()}
          </p>
        </div>
      </div>
    </footer>
  );
}
