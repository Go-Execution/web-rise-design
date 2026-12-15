"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Copy } from "@phosphor-icons/react";
import { siteConfig } from "@/data/site-config";

const INQUIRY_TRACKS = [
  {
    id: "new-project",
    label: "New project",
    lead: "Tell us what you are building. A senior partner replies within one US business day.",
  },
  {
    id: "redesign",
    label: "Redesign & growth",
    lead: "Share your current URL and conversion goals. We will review performance before our call.",
  },
  {
    id: "storefront",
    label: "Online store",
    lead: "Launching or replatforming e-commerce? Let us know your SKU count and checkout stack.",
  },
  {
    id: "general",
    label: "General hello",
    lead: "Partnership, press or retainer availability—drop a note directly to our studio desk.",
  },
] as const;

const SERVICE_OPTIONS = [
  "Website design & build",
  "Brand identity",
  "Next.js development",
  "E-commerce store",
  "Motion & WebGL",
  "SEO & digital growth",
] as const;

const BUDGET_OPTIONS = [
  "$5k – $10k",
  "$10k – $25k",
  "$25k – $50k",
  "$50k+",
] as const;

const TIMELINE_OPTIONS = [
  "Within 4 weeks",
  "1 – 2 months",
  "3+ months",
  "Flexible",
] as const;

export function ContactSection() {
  const [activeTrack, setActiveTrack] = useState<string>(INQUIRY_TRACKS[0].id);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    "Website design & build",
  ]);
  const [budget, setBudget] = useState<string>("$10k – $25k");
  const [timeline, setTimeline] = useState<string>("1 – 2 months");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [brief, setBrief] = useState("");

  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    brief?: string;
  }>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "submitted">(
    "idle"
  );
  const [copied, setCopied] = useState(false);

  const currentTrack =
    INQUIRY_TRACKS.find((t) => t.id === activeTrack) ?? INQUIRY_TRACKS[0];

  const toggleService = (service: string) => {
    setSelectedServices((prev) =>
      prev.includes(service)
        ? prev.filter((item) => item !== service)
        : [...prev, service]
    );
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${siteConfig.email}`;
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; brief?: string } = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Please enter your name.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Please enter a valid work email address.";
    }
    if (brief.trim().length < 12) {
      nextErrors.brief = "Share a short summary of your project or goals.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus("submitting");
    window.setTimeout(() => {
      setStatus("submitted");
    }, 520);
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setCompany("");
    setBrief("");
    setErrors({});
    setStatus("idle");
  };

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative z-10 border-t border-line bg-paper py-[var(--space-xl)] text-ink"
    >
      <div className="site-grid gap-y-[var(--space-lg)]">
        {/* Sticky Left Inquiry Rail (CRZ.STUDIO /contact architecture on single page) */}
        <div className="col-span-12 lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <h2 id="contact-heading" className="label-link type-xs font-normal">
              Contact
            </h2>

            <div
              role="tablist"
              aria-label="Inquiry type"
              className="mt-[var(--space-base)] flex flex-col items-start gap-1.5"
            >
              {INQUIRY_TRACKS.map((track) => {
                const isSelected = track.id === activeTrack;
                return (
                  <button
                    key={track.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setActiveTrack(track.id);
                      if (status === "submitted") setStatus("idle");
                    }}
                    className={`pressable min-h-[40px] text-left font-display type-xl font-medium outline-none focus-visible:underline ${
                      isSelected ? "text-ink" : "text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink/70"
                    }`}
                  >
                    {track.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-[var(--space-lg)] border-t border-line pt-[var(--space-sm)]">
              <p className="type-xs text-muted">Prefer direct email?</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${siteConfig.email}`}
                  className="type-small font-medium underline underline-offset-4"
                >
                  {siteConfig.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy studio email address"
                  className="pressable inline-flex min-h-[36px] items-center gap-1.5 border border-line bg-white px-3 font-mono type-2xs uppercase text-ink outline-none focus-visible:border-electric-blue"
                >
                  {copied ? (
                    <>
                      <Check className="size-3.5 text-electric-blue" weight="bold" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2 font-mono type-xs tabular-nums text-muted">
                {siteConfig.phone}
              </p>
            </div>
          </div>
        </div>

        {/* Right Interactive Project Brief Form */}
        <div className="col-span-12 lg:col-span-7 lg:col-start-6">
          <p key={currentTrack.id} className="meta-in type-xl font-medium">
            {currentTrack.lead}
          </p>

          {status === "submitted" ? (
            <div
              role="status"
              aria-live="polite"
              className="meta-in mt-[var(--space-md)] border border-line bg-white p-[var(--space-base)]"
            >
              <span className="inline-flex items-center gap-2 font-mono type-2xs uppercase text-electric-blue">
                <Check className="size-4" weight="bold" />
                Brief received
              </span>
              <h3 className="mt-[var(--space-xs)] font-display type-xl font-medium">
                Thank you, {name}. Your inquiry is with our lead producers.
              </h3>
              <p className="mt-[var(--space-xs)] max-w-[54ch] type-body text-ink/75">
                We sent a confirmation summary to{" "}
                <span className="font-medium text-ink">{email}</span> covering{" "}
                {selectedServices.length > 0
                  ? selectedServices.join(", ")
                  : "your scope"}{" "}
                ({budget}, {timeline.toLowerCase()}). Expect a direct response
                within one working day.
              </p>
              <button
                type="button"
                onClick={resetForm}
                className="pressable mt-[var(--space-base)] inline-flex min-h-[44px] items-center gap-2 border border-ink px-5 type-xs font-medium text-ink"
              >
                Send another brief
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-[var(--space-md)] flex flex-col gap-[var(--space-base)]"
            >
              {/* Multi-select services chips */}
              <fieldset>
                <legend className="type-small font-medium text-ink">
                  I&rsquo;m interested in...{" "}
                  <span className="font-normal text-muted">(pick any)</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {SERVICE_OPTIONS.map((service) => {
                    const active = selectedServices.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleService(service)}
                        className={`pressable min-h-[44px] border px-4 type-small outline-none focus-visible:ring-2 focus-visible:ring-electric-blue ${
                          active
                            ? "border-electric-blue bg-ink text-paper"
                            : "border-line bg-white text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink/40"
                        }`}
                      >
                        {service}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Contact fields (labels strictly above inputs per design-taste-frontend Rule 6) */}
              <div className="grid grid-cols-1 gap-[var(--space-sm)] sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label htmlFor="inquiry-name" className="type-small font-medium">
                    Name
                  </label>
                  <input
                    id="inquiry-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Ellis"
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "inquiry-name-error" : undefined}
                    className="min-h-[48px] border-b border-line bg-transparent py-2 type-field text-ink placeholder:text-muted/60 outline-none focus:border-electric-blue"
                  />
                  {errors.name && (
                    <p id="inquiry-name-error" className="type-xs text-error">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="inquiry-email" className="type-small font-medium">
                    Work email
                  </label>
                  <input
                    id="inquiry-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@company.com"
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "inquiry-email-error" : undefined}
                    className="min-h-[48px] border-b border-line bg-transparent py-2 type-field text-ink placeholder:text-muted/60 outline-none focus:border-electric-blue"
                  />
                  {errors.email && (
                    <p id="inquiry-email-error" className="type-xs text-error">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="inquiry-company" className="type-small font-medium">
                  Company or current website{" "}
                  <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  id="inquiry-company"
                  name="company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Vael Lab · vaelskin.com"
                  className="min-h-[48px] border-b border-line bg-transparent py-2 type-field text-ink placeholder:text-muted/60 outline-none focus:border-electric-blue"
                />
              </div>

              {/* Budget & Timeline selectors */}
              <div className="grid grid-cols-1 gap-[var(--space-base)] md:grid-cols-2">
                <fieldset>
                  <legend className="type-small font-medium">
                    Estimated budget (USD)
                  </legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {BUDGET_OPTIONS.map((option) => {
                      const active = budget === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setBudget(option)}
                          className={`pressable min-h-[42px] border px-3.5 font-mono type-xs tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-electric-blue ${
                            active
                              ? "border-electric-blue bg-electric-blue text-paper"
                              : "border-line bg-white text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink/40"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="type-small font-medium">Target launch</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {TIMELINE_OPTIONS.map((option) => {
                      const active = timeline === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTimeline(option)}
                          className={`pressable min-h-[42px] border px-3.5 type-xs outline-none focus-visible:ring-2 focus-visible:ring-electric-blue ${
                            active
                              ? "border-ink bg-ink text-paper"
                              : "border-line bg-white text-ink [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink/40"
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </div>

              {/* Project summary */}
              <div className="flex flex-col gap-2">
                <label htmlFor="inquiry-brief" className="type-small font-medium">
                  About the project
                </label>
                <textarea
                  id="inquiry-brief"
                  name="brief"
                  rows={4}
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="What are you launching, what needs to change, and what outcomes matter most?"
                  aria-invalid={Boolean(errors.brief)}
                  aria-describedby={errors.brief ? "inquiry-brief-error" : undefined}
                  className="border-b border-line bg-transparent py-2 type-field text-ink placeholder:text-muted/60 outline-none focus:border-electric-blue"
                />
                {errors.brief && (
                  <p id="inquiry-brief-error" className="type-xs text-error">
                    {errors.brief}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="pressable group inline-flex min-h-[50px] items-center gap-[0.8em] bg-ink py-[0.35em] pl-[1.1em] pr-[0.35em] type-body font-medium text-paper outline-none focus-visible:ring-2 focus-visible:ring-electric-blue disabled:opacity-65"
                >
                  <span>
                    {status === "submitting" ? "Sending brief..." : "Send project brief"}
                  </span>
                  <span className="grid size-[1.8em] place-items-center bg-electric-blue text-paper">
                    <ArrowRight
                      className="cta-arrow size-[0.95em]"
                      weight="bold"
                      aria-hidden="true"
                    />
                  </span>
                </button>

                <span className="font-mono type-2xs uppercase text-muted">
                  NDA available prior to kickoff
                </span>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
