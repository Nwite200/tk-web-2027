export interface CaseStudy {
  slug: string;
  title: string;
  client: string;
  industry: string;
  year: string;
  summary: string;
  challenge: string[];
  approach: { title: string; detail: string }[];
  solution: string[];
  stack: string[];
  services: string[];
  metrics: { value: string; label: string }[];
  note: string;
  accent: string;
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "property-enquiry-platform",
    title: "A property group stops losing enquiries in the handoff",
    client: "Lagos property group",
    industry: "Real Estate",
    year: "2026",
    summary:
      "A connected listing, enquiry and viewing platform replaced a chain of spreadsheets and chat threads for a multi-branch property business.",
    challenge: [
      "Enquiries arrived through the website, two property portals, WhatsApp and walk-ins. There was no consistent owner or response target.",
      "Agents maintained their own lists, so leadership could not see the true pipeline or measure follow-through.",
      "Listing content was updated in several places and often disagreed.",
    ],
    approach: [
      { title: "One enquiry record", detail: "We designed a single enquiry object with source, property, owner, stage and follow-up date." },
      { title: "Routing rules", detail: "New enquiries were assigned by branch and availability, with escalation when the first response target was missed." },
      { title: "Listing workflow", detail: "A structured content model made the website and agent view read from the same record." },
      { title: "Leadership visibility", detail: "A pipeline and response-time dashboard replaced the weekly manual report." },
    ],
    solution: [
      "Property listings platform with structured content and fast search",
      "Enquiry capture from web forms and portal imports",
      "Agent assignment, viewing schedule and follow-up workflow",
      "Automated first-response reminders and escalation",
      "Branch and portfolio reporting for leadership",
    ],
    stack: ["React", "TypeScript", "Cloudflare Workers", "D1", "R2", "Queues"],
    services: ["Website Engineering", "Custom Software", "Business Automation"],
    metrics: [
      { value: "1", label: "source of enquiry truth" },
      { value: "4h", label: "first-response target" },
      { value: "6", label: "branches on one pipeline" },
      { value: "0", label: "manual weekly reports" },
    ],
    note: "Client anonymised. Metrics describe programme targets agreed at kickoff, not audited financial outcomes.",
    accent: "from-blue-500/25 via-indigo-500/10 to-transparent",
  },
  {
    slug: "retail-operations-hub",
    title: "A growing retailer connects stock, orders and customer updates",
    client: "Multi-channel retail brand",
    industry: "Retail & E-commerce",
    year: "2026",
    summary:
      "A unified operations hub gave a retail team one view of inventory and orders while customers received consistent delivery updates.",
    challenge: [
      "The storefront, physical shop and warehouse each held a separate stock count. Oversells were discovered after payment.",
      "Order status updates were sent manually, consuming hours each day and creating inconsistent customer experiences.",
      "Promotions were applied differently across channels, making margin analysis unreliable.",
    ],
    approach: [
      { title: "Stock as a service", detail: "We introduced a single inventory record with controlled adjustments and channel sync." },
      { title: "Order state machine", detail: "Every order followed explicit states, with tasks and notifications triggered by transitions." },
      { title: "Exception first", detail: "The operations view surfaced payment, stock and delivery exceptions rather than a long list of happy-path orders." },
      { title: "Measure before expand", detail: "We kept the first release focused on accuracy and response time, leaving broader personalisation for a later phase." },
    ],
    solution: [
      "Inventory synchronisation across storefront and physical locations",
      "Order operations workspace with fulfilment tasks",
      "Automated customer status messages at defined milestones",
      "Promotion rules and margin reporting",
      "Daily exception report for the operations lead",
    ],
    stack: ["React", "TypeScript", "Cloudflare Workers", "D1", "Queues", "Payment API integration"],
    services: ["Custom Software", "Cloud Engineering", "AI and Automation"],
    metrics: [
      { value: "1", label: "inventory record" },
      { value: "3", label: "channels synchronised" },
      { value: "5", label: "automated order milestones" },
      { value: "daily", label: "exception review" },
    ],
    note: "Client anonymised. Operational figures are illustrative of the implemented workflow scope.",
    accent: "from-violet-500/25 via-fuchsia-500/10 to-transparent",
  },
  {
    slug: "school-fees-portal",
    title: "A school replaces fee reconciliation with a traceable portal",
    client: "Independent education provider",
    industry: "Education",
    year: "2025",
    summary:
      "Admissions, student records and fee payments moved into a single portal for staff, guardians and finance.",
    challenge: [
      "Fee payments were recorded in a spreadsheet and reconciled against bank alerts manually.",
      "Guardians called the office for balances and receipts that staff had to look up across files.",
      "Admissions documents arrived through several channels, often incomplete.",
    ],
    approach: [
      { title: "Design for the office", detail: "We observed the real reconciliation process, including part payments and exceptions, before designing screens." },
      { title: "Guardian self-service", detail: "Secure access to balances, payment history and downloadable receipts reduced routine calls." },
      { title: "Controls and audit", detail: "Fee adjustments required approval and every change left a named audit trail." },
      { title: "Phased rollout", detail: "We started with one academic cycle and one fee category, then expanded after reconciliation accuracy was proven." },
    ],
    solution: [
      "Admissions application and document workflow",
      "Student and guardian records with role-based access",
      "Fee schedules, invoices and part-payment tracking",
      "Guardian portal with balances and receipts",
      "Finance reconciliation dashboard and audit log",
    ],
    stack: ["React", "TypeScript", "Cloudflare Workers", "D1", "R2", "Email notifications"],
    services: ["Custom Software", "Website Engineering", "Managed Services"],
    metrics: [
      { value: "1", label: "student record" },
      { value: "24/7", label: "guardian balance access" },
      { value: "named", label: "audit trail on changes" },
      { value: "1", label: "academic cycle to prove accuracy" },
    ],
    note: "Client anonymised. Delivery scope is representative of a completed education engagement.",
    accent: "from-cyan-500/20 via-blue-500/10 to-transparent",
  },
];

export const getCaseStudy = (slug: string) => CASE_STUDIES.find((c) => c.slug === slug);
