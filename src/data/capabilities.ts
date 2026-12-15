export interface CapabilityBlock {
  id: string;
  index: string;
  title: string;
  description: string;
  includes: string[];
  accentColor: string;
}

export const capabilitiesIntro =
  "Every digital platform we craft is engineered to do three things: set your brand apart, get your business found, and stay effortless to run as you grow.";

export const capabilities: CapabilityBlock[] = [
  {
    id: "unmistakable",
    index: "01",
    title: "Unmistakable",
    description:
      "Design, brand identity and purposeful motion shaped around what makes your business credible—so prospects remember the site and trust the company behind it.",
    includes: [
      "Custom web & UI design",
      "Brand identity & systems",
      "Interactive WebGL & motion",
      "Conversion-led redesigns",
    ],
    accentColor: "#246BFD",
  },
  {
    id: "fast-and-found",
    index: "02",
    title: "Fast and found",
    description:
      "Clean custom code that loads in under a second on every device and is structured for search visibility, from focused service sites to thousand-SKU catalogs.",
    includes: [
      "Next.js & TypeScript builds",
      "Core Web Vitals tuning",
      "Technical & local US SEO",
      "High-intent growth landing pages",
    ],
    accentColor: "#38D9FF",
  },
  {
    id: "easy-to-run",
    index: "03",
    title: "Easy to run",
    description:
      "Storefronts, booking flows and content systems your team updates, sells from and expands in-house without opening a support ticket.",
    includes: [
      "Shopify & headless commerce",
      "Structured CMS workflows",
      "CRM & booking integrations",
      "Analytics & revenue attribution",
    ],
    accentColor: "#7C3AED",
  },
];
