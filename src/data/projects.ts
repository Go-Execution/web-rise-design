export interface ProjectMetric {
  value: string;
  label: string;
}

export interface ProjectCaseStudy {
  id: string;
  indexLabel: string;
  slug: string;
  title: string;
  client: string;
  location: string;
  category: string;
  year: string;
  timeline: string;
  liveDomain: string;
  deliverables: string[];
  summary: string;
  brief: string;
  approach: string;
  architecture: string;
  image: string;
  galleryImages: string[];
  accentHex: string;
  secondaryHex: string;
  surfaceHex: string;
  metrics: ProjectMetric[];
  quote: {
    text: string;
    author: string;
    role: string;
  };
}

export const projects: ProjectCaseStudy[] = [
  {
    id: "01",
    indexLabel: "P / 01",
    slug: "vael-clinical-skin",
    title: "Vael Clinical Skin",
    client: "Vael Dermatology Lab",
    location: "Austin, TX",
    category: "Clinical Skincare & Commerce",
    year: "2026",
    timeline: "8 weeks",
    liveDomain: "vaelskin.com",
    deliverables: [
      "E-commerce design",
      "Routine builder UX",
      "Headless storefront",
      "Subscription checkout",
    ],
    summary:
      "A routine-guided online store and consultation platform for an Austin clinical skincare label, pairing dermatologist regimen logic with one-step refills.",
    brief:
      "Vael Clinical Skin needed an online flagship capable of explaining active ingredient pairings without overwhelming first-time buyers. Their team also needed direct control over bundle pricing, clinical study callouts and refill intervals.",
    approach:
      "We structured every product page around morning-and-evening skin routines rather than isolated bottles, using tactile motion cues to show texture, concentration and pairing order.",
    architecture:
      "Next.js App Router storefront backed by Shopify Storefront GraphQL, edge-cached product collections and a zero-layout-shift slide-over regimen cart.",
    image: "/projects/project-01.svg",
    galleryImages: ["/projects/project-01.svg", "/projects/project-01-detail.svg"],
    accentHex: "#246BFD",
    secondaryHex: "#38D9FF",
    surfaceHex: "#0B1633",
    metrics: [
      { value: "+46%", label: "Routine kit checkout rate" },
      { value: "0.7s", label: "Median mobile LCP" },
      { value: "3.2x", label: "Consultation bookings" },
    ],
    quote: {
      text: "Customers stopped asking how our serums layer together—the site guides them straight to the right three-step kit in under a minute.",
      author: "Dr. Camille Reyes",
      role: "Founder, Vael Dermatology Lab",
    },
  },
  {
    id: "02",
    indexLabel: "P / 02",
    slug: "solis-architectural-lighting",
    title: "Solis Architectural",
    client: "Solis Lighting Systems",
    location: "Chicago, IL",
    category: "Architectural Hardware & Catalog",
    year: "2026",
    timeline: "10 weeks",
    liveDomain: "solisarchitectural.com",
    deliverables: [
      "Brand system",
      "Interactive spec builder",
      "Technical SEO",
      "Structured CMS",
    ],
    summary:
      "An interactive fixture configurator and trade specification portal for a Chicago architectural lighting manufacturer serving commercial interior studios.",
    brief:
      "Interior architects were digging through static 90-page PDFs to verify beam angles, Kelvin ratings and mounting trims. Solis wanted an unmistakable digital catalog that felt as precise as their machined brass fixtures.",
    approach:
      "We designed a dark-room photometric visual language paired with an instant spec-sheet builder that compiles custom luminaire codes and IES files in two clicks.",
    architecture:
      "Statically indexed SKU architecture covering 1,400+ fixture configurations with instant client-side filtering and automated PDF schedule generation.",
    image: "/projects/project-02.svg",
    galleryImages: ["/projects/project-02.svg", "/projects/project-02-detail.svg"],
    accentHex: "#38D9FF",
    secondaryHex: "#246BFD",
    surfaceHex: "#081228",
    metrics: [
      { value: "+61%", label: "Trade spec downloads" },
      { value: "1,400+", label: "Indexed SKU pages" },
      { value: "99", label: "Lighthouse performance" },
    ],
    quote: {
      text: "Lighting designers tell our reps it is the fastest trade catalog in the category. Spec requests doubled in the first quarter.",
      author: "Marcus Lindqvist",
      role: "VP of Commercial Sales, Solis",
    },
  },
  {
    id: "03",
    indexLabel: "P / 03",
    slug: "harborline-wealth-partners",
    title: "Harborline Advisory",
    client: "Harborline Wealth Partners",
    location: "Boston, MA",
    category: "Fiduciary Wealth & Brand Identity",
    year: "2026",
    timeline: "7 weeks",
    liveDomain: "harborlinepartners.com",
    deliverables: [
      "Visual identity",
      "Editorial web design",
      "Interactive calculators",
      "CRM intake pipeline",
    ],
    summary:
      "A complete brand identity and editorial web platform for an independent Boston fiduciary firm advising founders through liquidity and multi-generational planning.",
    brief:
      "Harborline had outgrown its template brochure site. Managing $1.8B in client assets, the partners needed quiet authority, crystal-clear fee transparency and an intake flow tailored to post-exit founders.",
    approach:
      "We stripped away stock financial clichés in favor of sharp typographic hierarchy, interactive tax-horizon models and direct partner commentary.",
    architecture:
      "Server-rendered Next.js editorial platform with compliant archival publishing, encrypted HubSpot intake routing and full keyboard/screen-reader accessibility.",
    image: "/projects/project-03.svg",
    galleryImages: ["/projects/project-03.svg", "/projects/project-03-detail.svg"],
    accentHex: "#7C3AED",
    secondaryHex: "#246BFD",
    surfaceHex: "#10132E",
    metrics: [
      { value: "+54%", label: "Qualified partner intros" },
      { value: "4.1m", label: "Average reading session" },
      { value: "100%", label: "WCAG AA compliance" },
    ],
    quote: {
      text: "Prospective families arrive on our first call already trusting our process because the website communicates with total clarity.",
      author: "Eleanor Vance",
      role: "Managing Partner, Harborline",
    },
  },
  {
    id: "04",
    indexLabel: "P / 04",
    slug: "kinetix-forged-motorsport",
    title: "Kinetix Forged",
    client: "Kinetix Motorsport Group",
    location: "Charlotte, NC",
    category: "Automotive Commerce & 3D",
    year: "2025",
    timeline: "9 weeks",
    liveDomain: "kinetixforged.com",
    deliverables: [
      "3D finish visualizer",
      "Chassis fitment engine",
      "Custom storefront",
      "Search architecture",
    ],
    summary:
      "A fitment-first performance wheel and brake storefront featuring real-time metallic finish inspection and verified offset matching by chassis code.",
    brief:
      "High-ticket wheel buyers hesitated at checkout due to offset uncertainty, generating dozens of manual fitment calls daily. Kinetix needed guaranteed fitment clarity before cart addition.",
    approach:
      "We anchored the shopping flow around a persistent vehicle selector and high-contrast studio renders showing caliper clearance, concave profile and brushed finish tone.",
    architecture:
      "Edge-indexed fitment matrix querying 18,000+ year/make/chassis combinations in under 40ms, integrated with split-shipment order tracking.",
    image: "/projects/project-04.svg",
    galleryImages: ["/projects/project-04.svg", "/projects/project-04-detail.svg"],
    accentHex: "#246BFD",
    secondaryHex: "#7C3AED",
    surfaceHex: "#09132B",
    metrics: [
      { value: "+38%", label: "Mobile checkout conversion" },
      { value: "-41%", label: "Pre-sale fitment tickets" },
      { value: "38ms", label: "Fitment query latency" },
    ],
    quote: {
      text: "Buyers lock in four-figure forged sets on their phones with confidence. Our support queue dropped almost overnight.",
      author: "Devon Mercer",
      role: "Director of Digital, Kinetix",
    },
  },
  {
    id: "05",
    indexLabel: "P / 05",
    slug: "hearth-timber-homes",
    title: "Hearth & Timber",
    client: "Hearth & Timber Dwellings",
    location: "Denver, CO",
    category: "Architectural Homes & Estimator",
    year: "2025",
    timeline: "8 weeks",
    liveDomain: "hearthtimber.com",
    deliverables: [
      "Interactive floorplans",
      "Transparent cost builder",
      "Local & regional SEO",
      "Lead qualification",
    ],
    summary:
      "An interactive floorplan explorer and site-cost estimator built for a Colorado architectural home builder specializing in mountain-ready residences.",
    brief:
      "Landowners researching custom builds wanted honest turnkey pricing ranges and snow-load specs upfront rather than gated sales brochures.",
    approach:
      "We built a daylight-oriented architectural showcase paired with an interactive parcel & finish estimator that outputs downloadable line-item budgets.",
    architecture:
      "Next.js interactive SVG elevation switcher, regional county permitting database lookup and automated CRM brief delivery for pre-qualified landowners.",
    image: "/projects/project-05.svg",
    galleryImages: ["/projects/project-05.svg", "/projects/project-05-detail.svg"],
    accentHex: "#38D9FF",
    secondaryHex: "#7C3AED",
    surfaceHex: "#0A1730",
    metrics: [
      { value: "2.8x", label: "Pre-qualified land leads" },
      { value: "68%", label: "Cost estimator completion" },
      { value: "Top 3", label: "Regional organic search rank" },
    ],
    quote: {
      text: "Every inquiry now lands with parcel details, target square footage and realistic budget alignment already filled in.",
      author: "Owen Callahan",
      role: "Principal Architect, Hearth & Timber",
    },
  },
];
