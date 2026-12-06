import type { Currency } from "../lib/types";

export interface PriceTier {
  name: string;
  blurb: string;
  ngn: number | null;
  usd: number | null;
  gbp?: number | null;
  suffix?: string;
  features: string[];
  popular?: boolean;
}

export interface PricingGroup {
  key: string;
  title: string;
  description: string;
  serviceSlug: string;
  tiers: PriceTier[];
  note?: string;
}

export const PRICING_GROUPS: PricingGroup[] = [
  {
    key: "website",
    title: "Website Engineering",
    description:
      "Marketing sites, corporate platforms and content-led experiences engineered for clarity, speed and conversion.",
    serviceSlug: "website-engineering",
    tiers: [
      {
        name: "Essential",
        blurb: "A credible, fast foundation for a new or small business.",
        ngn: 250000,
        usd: 750,
        gbp: 550,
        features: ["Up to 5 pages", "Mobile-first responsive build", "Contact and WhatsApp enquiry", "Basic on-page SEO", "Analytics-ready", "2 weeks support"],
      },
      {
        name: "Professional",
        blurb: "For established businesses that need a stronger digital presence.",
        ngn: 550000,
        usd: 1500,
        gbp: 1150,
        popular: true,
        features: ["Up to 10 pages", "Custom design system", "CMS for news and content", "Lead capture and routing", "SEO and performance pass", "30 days support"],
      },
      {
        name: "Premium",
        blurb: "A differentiated brand experience with richer interactions.",
        ngn: 1200000,
        usd: 3000,
        gbp: 2350,
        features: ["Up to 20 pages", "Advanced motion and interactions", "Multi-step enquiry flows", "Bespoke components", "Integrations and automations", "60 days support"],
      },
      {
        name: "Enterprise",
        blurb: "Multi-market, multi-team digital estate with governance.",
        ngn: 2500000,
        usd: null,
        gbp: null,
        features: ["Custom architecture", "Multi-language and multi-region", "Design governance and documentation", "Accessibility and security review", "Analytics and experimentation", "Managed support options"],
      },
    ],
    note: "Prices are starting points in USD for international clients. Enterprise website programmes are quoted after discovery.",
  },
  {
    key: "mobile",
    title: "Mobile Applications",
    description:
      "Native-quality mobile products for customers, field teams and internal operations on iOS and Android.",
    serviceSlug: "mobile-applications",
    tiers: [
      {
        name: "MVP",
        blurb: "Validate the core experience with a focused first release.",
        ngn: 1500000,
        usd: 5000,
        gbp: 3900,
        features: ["Single platform", "Core user journeys", "Authentication", "Push notifications", "Store submission support", "30 days support"],
      },
      {
        name: "Professional",
        blurb: "A production application with integrations and back office.",
        ngn: 3500000,
        usd: 9000,
        gbp: 7000,
        popular: true,
        features: ["iOS and Android", "Custom API integration", "Payments or subscriptions", "Admin and operations tooling", "Analytics instrumentation", "60 days support"],
      },
      {
        name: "Advanced",
        blurb: "Complex workflows, offline capability and scale.",
        ngn: 6000000,
        usd: 15000,
        gbp: 11800,
        features: ["Offline-first architecture", "Multi-role permissions", "Advanced integrations", "Automated test coverage", "Performance and load testing", "90 days support"],
      },
      {
        name: "Enterprise",
        blurb: "A governed mobile programme across teams and markets.",
        ngn: null,
        usd: null,
        features: ["Custom scope", "Security review and threat modelling", "MDM and enterprise distribution", "Dedicated delivery team", "Service levels and managed support", "Roadmap partnership"],
      },
    ],
  },
  {
    key: "custom",
    title: "Custom Software",
    description:
      "Purpose-built systems that remove operational friction and create durable advantage.",
    serviceSlug: "custom-software",
    tiers: [
      {
        name: "Basic",
        blurb: "Replace a spreadsheet process with a focused internal tool.",
        ngn: 1500000,
        usd: 3500,
        gbp: 2750,
        features: ["Single workflow", "Roles and permissions", "Data model and migrations", "Web interface", "Deployment and handover", "30 days support"],
      },
      {
        name: "Professional",
        blurb: "A multi-module system for a growing operation.",
        ngn: 3500000,
        usd: 7500,
        gbp: 5900,
        popular: true,
        features: ["Multiple workflows", "Role-based access", "Reporting dashboard", "Third-party integrations", "Audit logging", "60 days support"],
      },
      {
        name: "Advanced",
        blurb: "High-consequence software with automation at the core.",
        ngn: 7500000,
        usd: 15000,
        gbp: 11800,
        features: ["Complex domain modelling", "Event-driven architecture", "AI or rules automation", "Advanced reporting", "Performance and security testing", "90 days support"],
      },
      {
        name: "Enterprise",
        blurb: "Mission-critical platforms with governance and SLAs.",
        ngn: 12000000,
        usd: null,
        features: ["Dedicated squad", "Architecture and security review", "Migration from legacy systems", "Multi-region deployment", "Observability and runbooks", "Managed service agreement"],
      },
    ],
  },
  {
    key: "ai",
    title: "AI and Automation",
    description:
      "Practical intelligence embedded into the work your team already does, with human control at the right points.",
    serviceSlug: "ai-automation",
    tiers: [
      {
        name: "Workflow automation",
        blurb: "Connect tools and remove repetitive manual handoffs.",
        ngn: 500000,
        usd: 1000,
        gbp: 800,
        features: ["Process mapping", "2–3 automated workflows", "Approved tool integrations", "Failure alerts", "Documentation", "30 days support"],
      },
      {
        name: "AI assistant",
        blurb: "A grounded assistant over your approved knowledge.",
        ngn: 750000,
        usd: 1500,
        gbp: 1150,
        popular: true,
        features: ["Knowledge ingestion", "Retrieval-grounded answers", "Source citations", "Admin controls", "Usage dashboard", "30 days support"],
      },
      {
        name: "Business automation",
        blurb: "A joined-up automation programme across teams.",
        ngn: 1500000,
        usd: 3000,
        gbp: 2350,
        features: ["Cross-team process design", "Custom integration services", "AI-assisted classification", "Human review queues", "Audit trail", "60 days support"],
      },
      {
        name: "Multi-agent implementation",
        blurb: "Specialised agents with defined roles and approvals.",
        ngn: 3000000,
        usd: 6000,
        gbp: 4700,
        features: ["Agent architecture", "Role and permission model", "Tool access controls", "Approval workflows", "Evaluation suite", "90 days support"],
      },
      {
        name: "Enterprise",
        blurb: "AI governance, scale and integration across the organisation.",
        ngn: null,
        usd: null,
        features: ["AI strategy and governance", "Security and data review", "Model routing and fallbacks", "Cost and usage controls", "Team enablement", "Managed AI operations"],
      },
    ],
    note: "AI usage and third-party API costs are billed separately and scoped transparently. No unlimited usage is sold.",
  },
  {
    key: "consultancy",
    title: "Consultancy",
    description:
      "Clear technical direction, pragmatic assessment and transformation roadmaps you can act on.",
    serviceSlug: "technology-consultancy",
    tiers: [
      {
        name: "Technical consultation",
        blurb: "A structured working session on a specific decision.",
        ngn: 75000,
        usd: 150,
        gbp: 120,
        suffix: "/ session",
        features: ["90-minute session", "Pre-reading", "Written summary", "Recommended next steps", "Follow-up questions by email"],
      },
      {
        name: "Business technology assessment",
        blurb: "Independent review of systems, process and risk.",
        ngn: 250000,
        usd: 500,
        gbp: 395,
        popular: true,
        features: ["Stakeholder interviews", "Systems and process review", "Findings report", "Prioritised recommendations", "Executive presentation"],
      },
      {
        name: "Digital transformation roadmap",
        blurb: "A sequenced plan with business cases and ownership.",
        ngn: 750000,
        usd: 1500,
        gbp: 1180,
        features: ["Discovery workshops", "Current-state mapping", "Target architecture", "12-month roadmap", "Business case and success measures", "Two review sessions"],
      },
      {
        name: "Enterprise consultancy",
        blurb: "Ongoing advisory for leadership and delivery teams.",
        ngn: null,
        usd: null,
        features: ["Retained advisory", "Architecture review board", "Vendor selection support", "Delivery assurance", "Executive reporting", "Custom engagement"],
      },
    ],
  },
  {
    key: "managed",
    title: "Managed Technology Services",
    description:
      "Ongoing engineering care, improvement and a dependable technical partner after launch.",
    serviceSlug: "managed-services",
    tiers: [
      {
        name: "Care",
        blurb: "Keep a live product healthy and supported.",
        ngn: 50000,
        usd: 150,
        gbp: 120,
        suffix: "/ month",
        features: ["Monitoring and uptime checks", "Security patching", "Monthly backups", "Business-hours support", "Quarterly health report"],
      },
      {
        name: "Growth",
        blurb: "Support plus a monthly improvement allowance.",
        ngn: 100000,
        usd: 300,
        gbp: 235,
        suffix: "/ month",
        popular: true,
        features: ["Everything in Care", "Monthly improvement hours", "Performance and SEO checks", "Priority support", "Monthly roadmap review"],
      },
      {
        name: "Business Partner",
        blurb: "A fractional engineering function for your business.",
        ngn: 250000,
        usd: 750,
        gbp: 590,
        suffix: "/ month",
        features: ["Everything in Growth", "Dedicated engineering time", "Quarterly strategy session", "Incident escalation", "Vendor coordination", "Executive technical advisory"],
      },
      {
        name: "Enterprise",
        blurb: "Contracted SLAs, runbooks and multi-system coverage.",
        ngn: null,
        usd: null,
        features: ["Custom SLAs", "24/7 escalation options", "Multi-system coverage", "Disaster recovery testing", "Dedicated engineering team", "Quarterly business reviews"],
      },
    ],
    note: "Managed service plans are monthly and exclude third-party hosting, software licences and usage-based AI costs unless stated.",
  },
];

export const INTERNATIONAL_STARTING_PRICES = [
  { label: "Business website", usd: 750 },
  { label: "Professional website", usd: 1500 },
  { label: "Premium website", usd: 3000 },
  { label: "Custom web application", usd: 3500 },
  { label: "Mobile application", usd: 5000 },
  { label: "Business automation", usd: 1000 },
  { label: "AI assistant", usd: 1500 },
];

const gbpRound = (value: number) => {
  if (value >= 1000) return Math.round(value / 50) * 50;
  return Math.round(value / 5) * 5;
};

export function formatPrice(
  value: number | null,
  currency: Currency,
  opts: { suffix?: string; starting?: boolean; compact?: boolean } = {},
): string {
  if (value === null) return "Custom";
  let shown = "";
  if (currency === "NGN") {
    shown = `₦${value.toLocaleString("en-NG")}`;
  } else if (currency === "USD") {
    shown = `$${value.toLocaleString("en-US")}`;
  } else {
    shown = `£${gbpRound(value * 0.79).toLocaleString("en-GB")}`;
  }
  return `${shown}${opts.starting === false ? "" : "+"}${opts.suffix ?? ""}`;
}

export function tierPrice(tier: PriceTier, currency: Currency): string {
  const value = currency === "NGN" ? tier.ngn : currency === "USD" ? tier.usd : tier.gbp ?? (tier.usd !== null ? gbpRound(tier.usd * 0.79) : null);
  return formatPrice(value, currency, { suffix: tier.suffix });
}
