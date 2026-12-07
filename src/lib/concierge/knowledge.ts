import type { ConciergeConfig, KnowledgeEntry } from "../types";
import { SERVICES } from "../../data/services";
import { INDUSTRIES } from "../../data/industries";
import { CASE_STUDIES } from "../../data/work";
import { PRICING_GROUPS, formatPrice } from "../../data/pricing";

const at = new Date().toISOString();

function entry(data: Omit<KnowledgeEntry, "active" | "version" | "source" | "updatedAt" | "updatedBy" | "demo"> & Partial<Pick<KnowledgeEntry, "active" | "version" | "demo">>): KnowledgeEntry {
  return {
    active: true,
    version: 1,
    source: "Approved website content",
    updatedAt: at,
    updatedBy: "TK system seed",
    demo: true,
    ...data,
  };
}

function pricingText(groupKey: string): { summary: string; content: string; keywords: string[] } {
  const group = PRICING_GROUPS.find((item) => item.key === groupKey);
  if (!group) return { summary: "", content: "", keywords: [] };
  const lines = group.tiers.map((tier) => {
    const ngn = tier.ngn === null ? "Custom" : formatPrice(tier.ngn, "NGN");
    const usd = tier.usd === null ? "Custom" : formatPrice(tier.usd, "USD");
    return `${tier.name}: ${ngn}${tier.suffix ?? " starting"} / ${usd}${tier.suffix ?? " starting"}. ${tier.blurb}`;
  });
  return {
    summary: `${group.title} starting points: ${group.tiers.slice(0, 3).map((tier) => `${tier.name} ${tier.ngn === null ? "custom" : formatPrice(tier.ngn, "NGN")}`).join("; ")}.`,
    content: `${group.description}\n\nApproved starting prices:\n${lines.join("\n")}\n\n${group.note ?? "Every figure is a starting point. Final scope and quotation follow discovery. VAT, third-party hosting, licences and usage-based AI costs are separate unless stated."}`,
    keywords: [group.title, group.key, "price", "pricing", "cost", "starting price", "quote", "quotation", ...group.tiers.map((tier) => tier.name.toLowerCase())],
  };
}

export function buildSeedKnowledge(): KnowledgeEntry[] {
  const entries: KnowledgeEntry[] = [
    entry({
      id: "kb_company_profile",
      type: "company",
      title: "TK Software Solutions company profile",
      summary:
        "TK Software Solutions is a technology consultancy and software engineering company serving organisations in Nigeria and international markets.",
      content:
        "TK Software Solutions is a technology consultancy and software engineering company. We help organisations solve complex challenges through custom software engineering, AI-powered automation, intelligent business systems and digital transformation. Our message is: Innovate. Automate. Grow.\n\nWe work with leadership and operational teams to design systems that make work clearer, faster and easier to govern. We serve clients in Nigeria and internationally, using NGN, USD and GBP engagement models. Our base is Lagos, Nigeria, with remote-first delivery. The primary public contact channel is hello@tksoftwaresolutions.com. Business hours and response commitments are confirmed in the approved company settings.\n\nWe do not sell software for its own sake. We remove operational friction, build the smallest sensible system well, and leave the client able to operate it.",
      keywords: ["who are you", "about tk", "company", "consultancy", "software company", "nigeria", "lagos", "international", "markets", "mission"],
      url: "/about",
    }),
    entry({
      id: "kb_company_principles",
      type: "company",
      title: "How TK works and what it values",
      summary: "TK starts with the operating problem, designs for the people who run the system, and leaves the client stronger.",
      content:
        "Our approach has three principles: start with the operating problem; design for the people who operate the system; and leave the client stronger through documentation, sensible architecture and honest handover.\n\nOur delivery rhythm is Discover, Design, Build, Operate. Discovery maps workflows, constraints and commercial outcomes. Design defines the operating model, architecture and a validated prototype. Build delivers usable slices with security, testing and observability. Operate launches with monitoring, documentation and a support path.\n\nWe do not promise unlimited features, revisions or AI usage. We do not send external messages, change prices or publish AI-generated content without human approval.",
      keywords: ["values", "mission", "process", "how do you work", "approach", "delivery", "principles", "discover", "design", "build", "operate"],
      url: "/about",
    }),
    entry({
      id: "kb_company_contact",
      type: "company",
      title: "Contacting TK Software Solutions",
      summary: "Contact TK by email at hello@tksoftwaresolutions.com. The team is based in Lagos and works remotely with international clients.",
      content:
        "The primary contact channel is hello@tksoftwaresolutions.com. TK is based in Lagos, Nigeria and delivers remotely to clients in Nigeria and internationally. The public website offers a project assessment and a contact form.\n\nThe public phone and WhatsApp details shown in the demo settings are placeholders and must not be treated as verified until replaced by an administrator. Business hours are configured by the TK team in the admin settings and may change. A callback or meeting request is recorded for the team to confirm; the AI Concierge cannot confirm a human is immediately available.",
      keywords: ["contact", "email", "phone", "whatsapp", "location", "office", "hours", "speak to someone", "talk to"],
      url: "/contact",
    }),
    entry({
      id: "kb_company_pricing_policy",
      type: "pricing",
      title: "How TK pricing and quotations work",
      summary: "Published prices are starting points. Every final quote follows discovery and separates third-party costs.",
      content:
        "TK publishes starting prices rather than fixed quotations. The final scope and price are confirmed after discovery. Prices exclude VAT, withholding tax, third-party hosting, domains, software licences, payment fees and usage-based AI costs unless a managed plan explicitly states otherwise.\n\nDefined projects may use milestone payments. Managed services are billed monthly or annually in advance. The payment schedule is written into the proposal. Enterprise engagements are quoted individually. TK does not offer unlimited features, unlimited revisions or unlimited AI usage.",
      keywords: ["pricing policy", "quotation", "quote", "tax", "vat", "payment", "milestone", "hidden cost", "third party", "enterprise quote"],
      url: "/pricing",
    }),
    entry({
      id: "kb_company_ai_policy",
      type: "company",
      title: "TK approach to AI and human approval",
      summary: "TK designs AI with grounded data, clear permissions and human approval at commercial decision points.",
      content:
        "TK builds AI assistants, agents and workflow automation around defined business decisions. Approved data is retrieved with permissions, outputs are constrained, and human review is required for external messages, pricing changes, publishing and financial actions unless a documented policy states otherwise.\n\nTK does not reject prospects automatically based on an AI score. AI can prepare an assessment and draft next steps, but a person decides. Provider credentials stay server-side. Usage and cost are monitored. AI systems can be wrong; they are designed with fallbacks and escalation rather than blind automation.",
      keywords: ["ai safety", "human approval", "ai policy", "agents", "guardrails", "data", "automatic decision", "ai risk"],
      url: "/services/ai-automation",
    }),
    entry({
      id: "kb_faq_timeline",
      type: "faq",
      title: "How long does a project take?",
      summary: "Timelines depend on scope: focused websites are typically 3–6 weeks; larger custom platforms usually need 8–16 weeks or more.",
      content:
        "A focused website typically takes around 3–6 weeks. A multi-step platform, integration or custom business system usually takes 8–16 weeks and can take longer for enterprise scope. Mobile applications and AI programmes depend on integrations, data readiness and approval requirements.\n\nThese are planning ranges, not guarantees. TK confirms a schedule after discovery, including the client decisions, content and access required to hold it. A phased approach is often the responsible way to start.",
      keywords: ["timeline", "how long", "duration", "weeks", "months", "delivery time", "when can", "launch"],
      url: "/pricing",
    }),
    entry({
      id: "kb_faq_payment",
      type: "faq",
      title: "Payment arrangements",
      summary: "TK uses milestone-based payments for defined projects and monthly or annual billing for managed services.",
      content:
        "Defined projects typically use a milestone-based payment schedule. Managed service plans are billed monthly or annually in advance. The exact schedule, currency, taxes and accepted payment methods are written into the proposal before work begins.\n\nTK does not publish a universal deposit percentage because the right schedule depends on scope and duration. Ask for the proposal terms if you need a specific arrangement for procurement.",
      keywords: ["payment", "deposit", "instalment", "installment", "milestone", "billing", "invoice", "how do i pay"],
      url: "/pricing",
    }),
    entry({
      id: "kb_faq_discovery",
      type: "faq",
      title: "What happens in project discovery?",
      summary: "Discovery confirms the problem, constraints, people, systems and success measures before a build is scoped.",
      content:
        "Discovery is a structured conversation and review. TK maps the current process and exceptions, interviews the people who operate it, reviews systems and data, and agrees what success will be measured against. The output is a written problem statement, scope options, risks, assumptions and a recommended first phase.\n\nYou do not need to know which technology you need. The public project assessment is designed to capture the business context without technical jargon.",
      keywords: ["discovery", "first step", "assessment", "requirements", "consultation", "scope", "how do we start"],
      url: "/start-project",
    }),
    entry({
      id: "kb_faq_support",
      type: "faq",
      title: "Support, maintenance and managed services",
      summary: "TK offers Care, Growth, Business Partner and Enterprise managed plans from ₦50,000 per month.",
      content:
        "Managed technology services cover monitoring, security patching, backups, support and improvement work. Published plans start at ₦50,000 per month for Care, ₦100,000 per month for Growth, and ₦250,000 per month for Business Partner. Enterprise plans are custom.\n\nSupport coverage, response targets and included improvement hours are defined in the selected plan. Third-party hosting and licence costs are separate unless stated. Existing clients should use their agreed support channel; the Concierge can record a support request but cannot disclose project records without verification.",
      keywords: ["support", "maintenance", "managed service", "care plan", "retainer", "monthly", "existing client", "sla"],
      url: "/services/managed-services",
    }),
    entry({
      id: "kb_faq_international",
      type: "faq",
      title: "International clients and currencies",
      summary: "TK works with international clients, displays USD and indicative GBP pricing, and agrees the invoicing currency in the proposal.",
      content:
        "Yes. TK works with clients outside Nigeria. USD is the default international reference and GBP is displayed indicatively. The invoicing currency and exchange basis are confirmed in the proposal. Delivery is remote-first, with meetings scheduled to respect the client's timezone where practical.\n\nInternational projects may require additional review of data protection, payment processing and procurement requirements. These are scoped during discovery.",
      keywords: ["international", "outside nigeria", "uk", "us", "usa", "gbp", "usd", "currency", "remote", "overseas"],
      url: "/pricing",
    }),
    entry({
      id: "kb_faq_testimonials",
      type: "faq",
      title: "Client testimonials and verified outcomes",
      summary: "TK does not publish unverified testimonials. Case studies are illustrative or anonymised unless approved.",
      content:
        "TK does not publish invented or unverified client testimonials. The case studies on the public website are illustrative of delivery patterns; client identities are anonymised and each page states the basis of its metrics. Any future testimonial, logo or named outcome must be approved by the client before publication.\n\nIf you want references for a specific type of engagement, ask the team during discovery. They will share only what has been approved for that purpose.",
      keywords: ["testimonial", "review", "reference", "case study", "client", "results", "proof"],
      url: "/work",
    }),
    entry({
      id: "kb_faq_security",
      type: "policy",
      title: "Security and data protection approach",
      summary: "TK applies least-privilege access, server-side validation, rate limits, audit logs and protected storage.",
      content:
        "TK treats security as a baseline: least-privilege roles, server-side input validation, rate limiting, secure session management, protected secrets, audit logging and backup procedures. AI provider credentials stay server-side. Documents are stored in protected object storage and accessed through authorised endpoints.\n\nNo system is completely secure. For an engagement, security requirements, data processing terms, retention and recovery objectives are agreed in the proposal or a separate agreement. The public privacy policy explains how TK handles website and enquiry data.",
      keywords: ["security", "data protection", "privacy", "gdpr", "ndpa", "backup", "audit", "confidential", "nda"],
      url: "/privacy",
    }),
  ];

  for (const service of SERVICES) {
    const group = service.pricingKey ? PRICING_GROUPS.find((item) => item.key === service.pricingKey) : undefined;
    const priceSummary = group ? pricingText(group.key).summary : `Starting from ${service.startingAt}. Enterprise scope is quoted individually.`;
    entries.push(
      entry({
        id: `kb_service_${service.slug}`,
        type: "service",
        title: service.name,
        summary: `${service.tagline} ${service.summary}`,
        content: [
          service.tagline,
          "",
          service.summary,
          "",
          ...service.overview,
          "",
          "Typical inclusions:",
          ...service.deliverables.map((item) => `- ${item}`),
          "",
          `Pricing: ${priceSummary}`,
          "Every price is a starting point; the final quotation follows discovery.",
          "",
          `More information: /services/${service.slug}`,
        ].join("\n"),
        keywords: [service.name, service.category, service.slug, "service", "services", ...service.name.toLowerCase().split(/\s+/), ...service.stack, ...service.deliverables.slice(0, 4)],
        url: `/services/${service.slug}`,
        serviceKey: service.slug,
      }),
    );
  }

  for (const industry of INDUSTRIES) {
    entries.push(
      entry({
        id: `kb_industry_${industry.slug}`,
        type: "industry",
        title: `${industry.name} solutions`,
        summary: `${industry.tagline} ${industry.summary}`,
        content: [
          industry.summary,
          "",
          "Typical challenges:",
          ...industry.challenges.map((item) => `- ${item}`),
          "",
          "What TK can connect:",
          ...industry.systems.map((system) => `- ${system.title}: ${system.detail}`),
          "",
          "Typical module areas:",
          ...industry.modules.map((item) => `- ${item}`),
          "",
          `More information: /industries/${industry.slug}`,
        ].join("\n"),
        keywords: [industry.name, industry.slug, "industry", "sector", ...industry.challenges.slice(0, 3)],
        url: `/industries/${industry.slug}`,
        industrySlug: industry.slug,
      }),
    );
  }

  for (const group of PRICING_GROUPS) {
    const text = pricingText(group.key);
    entries.push(
      entry({
        id: `kb_pricing_${group.key}`,
        type: "pricing",
        title: `${group.title} starting prices`,
        summary: text.summary,
        content: text.content,
        keywords: text.keywords,
        url: "/pricing",
        serviceKey: group.serviceSlug,
      }),
    );
  }

  for (const study of CASE_STUDIES) {
    entries.push(
      entry({
        id: `kb_case_${study.slug}`,
        type: "case-study",
        title: study.title,
        summary: study.summary,
        content: [
          `Industry: ${study.industry}`,
          `Client: ${study.client} (anonymised)`,
          "",
          "Challenge:",
          ...study.challenge.map((item) => `- ${item}`),
          "",
          "Approach:",
          ...study.approach.map((item) => `- ${item.title}: ${item.detail}`),
          "",
          "Delivered:",
          ...study.solution.map((item) => `- ${item}`),
          "",
          "Technology: " + study.stack.join(", "),
          "Services: " + study.services.join(", "),
          "",
          study.note,
        ].join("\n"),
        keywords: [study.title, study.industry, "case study", "portfolio", "project", ...study.services],
        url: `/work/${study.slug}`,
      }),
    );
  }

  entries.push(
    entry({
      id: "kb_company_portfolio",
      type: "case-study",
      title: "TK delivery portfolio",
      summary: "The published portfolio covers property enquiry management, retail operations and education fee reconciliation programmes.",
      content:
        "The public portfolio includes representative programmes in real estate, retail and education. These are illustrative of TK delivery patterns; client identities are anonymised and metrics are stated on each case study page. The technology stack includes React, TypeScript, Cloudflare Workers, D1, R2, Queues and API integrations.\n\nTK does not claim client relationships, certifications or outcomes that are not documented. For a relevant reference in a live engagement, the team will share only approved material.",
      keywords: ["portfolio", "projects", "case studies", "work", "examples", "clients", "technologies"],
      url: "/work",
    }),
  );

  return entries;
}

export const CONCIERGE_DEFAULT_CONFIG: ConciergeConfig = {
  enabled: true,
  greeting:
    "Welcome to TK Software Solutions. I am TK AI Concierge, your intelligent technology guide. I can help you explore our services, understand pricing, find the right solution or connect you with the team. What would you like to achieve today?",
  greetingDelaySeconds: 5,
  businessStart: "09:00",
  businessEnd: "18:00",
  timezone: "Africa/Lagos",
  businessDays: [1, 2, 3, 4, 5],
  leadCaptureEnabled: true,
  handoverEnabled: true,
  supportEnabled: true,
  schedulingEnabled: true,
  calendarConfigured: false,
  providerConfigured: false,
  providerMode: "grounded-local",
  maxMessagesPerConversation: 80,
  retentionDays: 180,
  showSources: true,
  escalationTriggers: ["complaint", "legal threat", "urgent outage", "billing dispute", "data breach"],
};
