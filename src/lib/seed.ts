import type {
  ActivityEvent,
  AgentConfig,
  AssessmentInput,
  AuditEntry,
  Campaign,
  Client,
  Database,
  Expense,
  Invoice,
  Lead,
  LeadNote,
  LeadStatus,
  Project,
  Proposal,
  SupportRequest,
  Task,
  ConciergeConversation,
  ConciergeHandover,
  ConciergeMessage,
} from "./types";
import { scoreEnquiry } from "./scoring";
import { leadRef, randomId } from "./utils";
import { buildSeedKnowledge, CONCIERGE_DEFAULT_CONFIG } from "./concierge/knowledge";

const now = Date.now();
const daysAgo = (days: number, hours = 0) => new Date(now - days * 86_400_000 - hours * 3_600_000).toISOString();
const daysAhead = (days: number) => new Date(now + days * 86_400_000).toISOString();

function note(days: number, author: string, body: string, kind: LeadNote["kind"] = "note"): LeadNote {
  return { id: randomId("n_"), createdAt: daysAgo(days), author, body, kind };
}

function demoLead(
  data: {
    id: string;
    name: string;
    email: string;
    phone: string;
    company: string;
    country: string;
    website: string;
    industry: string;
    size: string;
    stage: string;
    systems: string;
    services: string[];
    problem: string;
    currentProcess: string;
    notWorking: string;
    success: string;
    range: string;
    currency: "NGN" | "USD" | "GBP";
    start: string;
    delivery: string;
    status: LeadStatus;
    owner: string;
    tags: string[];
    days: number;
    followUpAt?: string;
    notes?: LeadNote[];
  },
): Lead {
  const input: AssessmentInput = {
    contact: { name: data.name, email: data.email, phone: data.phone, company: data.company, country: data.country, website: data.website },
    business: { industry: data.industry, size: data.size, stage: data.stage, systems: data.systems },
    services: data.services,
    challenge: { problem: data.problem, currentProcess: data.currentProcess, notWorking: data.notWorking, success: data.success },
    budget: { range: data.range, currency: data.currency, start: data.start, delivery: data.delivery },
    meeting: { preference: "Video meeting", notes: "" },
    consent: true,
    source: "website",
  };
  const assessment = scoreEnquiry(input);
  return {
    id: data.id,
    ref: leadRef(),
    createdAt: daysAgo(data.days),
    updatedAt: daysAgo(Math.max(0, data.days - 1), 2),
    contact: input.contact,
    business: input.business,
    services: data.services,
    challenge: input.challenge,
    budget: input.budget,
    meeting: input.meeting,
    status: data.status,
    owner: data.owner,
    source: data.days % 2 === 0 ? "Organic search" : "LinkedIn",
    score: assessment.score,
    classification: assessment.classification,
    assessment,
    tags: data.tags,
    followUpAt: data.followUpAt,
    notes: data.notes ?? [],
    consent: true,
    demo: true,
  };
}

export function createSeedDatabase(): Database {
  const clients: Client[] = [
    { id: "cl_meridian", name: "Meridian Property Group", industry: "Real Estate", country: "Nigeria", contactName: "Adaeze Okonkwo", contactEmail: "adaeze@meridianproperty.ng", status: "active", since: "2024-03-12", arr: 4_800_000, currency: "NGN", health: 88, demo: true },
    { id: "cl_northline", name: "Northline Retail", industry: "Retail & E-commerce", country: "Nigeria", contactName: "Nneka Balogun", contactEmail: "nneka@northlineretail.com", status: "active", since: "2024-09-02", arr: 6_200_000, currency: "NGN", health: 74, demo: true },
    { id: "cl_cedar", name: "Cedar Grove Schools", industry: "Education", country: "Nigeria", contactName: "Mrs. O. Fashola", contactEmail: "operations@cedargrove.sch.ng", status: "onboarding", since: "2026-10-20", arr: 3_500_000, currency: "NGN", health: 81, demo: true },
    { id: "cl_halcyon", name: "Halcyon Advisory", industry: "Professional Services", country: "United Kingdom", contactName: "Sarah Bennett", contactEmail: "sarah@halcyonadvisory.co.uk", status: "active", since: "2025-06-18", arr: 9_600, currency: "USD", health: 92, demo: true },
    { id: "cl_freshfold", name: "FreshFold Services", industry: "Laundry & Cleaning", country: "Nigeria", contactName: "Ibrahim Musa", contactEmail: "ibrahim@freshfold.ng", status: "active", since: "2025-11-04", arr: 1_800_000, currency: "NGN", health: 67, demo: true },
  ];

  const projects: Project[] = [
    {
      id: "pr_meridian_portal",
      name: "Meridian property portal",
      clientId: "cl_meridian",
      status: "live",
      progress: 100,
      value: 8_500_000,
      currency: "NGN",
      startDate: "2026-02-10",
      dueDate: "2026-07-30",
      lead: "Ada Nwosu",
      summary: "Listings, enquiry routing and viewing pipeline across six branches.",
      milestones: [
        { title: "Discovery and workflow mapping", done: true, due: "2026-02-28" },
        { title: "Design system and prototype", done: true, due: "2026-03-30" },
        { title: "Listings and enquiry build", done: true, due: "2026-05-15" },
        { title: "Branch rollout and training", done: true, due: "2026-07-15" },
      ],
      risks: [{ title: "Portal feed import changes without notice", severity: "medium", mitigation: "Schema validation and alerting on import failures." }],
      demo: true,
    },
    {
      id: "pr_northline_ops",
      name: "Northline operations hub",
      clientId: "cl_northline",
      status: "build",
      progress: 64,
      value: 12_000_000,
      currency: "NGN",
      startDate: "2026-08-04",
      dueDate: "2027-02-27",
      lead: "Ada Nwosu",
      summary: "Single inventory record, order state machine and delivery notifications.",
      milestones: [
        { title: "Inventory model and migration", done: true, due: "2026-09-12" },
        { title: "Order operations workspace", done: true, due: "2026-11-06" },
        { title: "Channel synchronisation", done: false, due: "2027-01-15" },
        { title: "Launch and training", done: false, due: "2027-02-20" },
      ],
      risks: [
        { title: "Legacy stock data quality", severity: "high", mitigation: "Deduplicate and reconcile with physical count before cutover." },
        { title: "Payment provider sandbox delays", severity: "low", mitigation: "Contract tests against recorded fixtures." },
      ],
      demo: true,
    },
    {
      id: "pr_cedar_fees",
      name: "Cedar Grove fees portal",
      clientId: "cl_cedar",
      status: "qa",
      progress: 82,
      value: 5_500_000,
      currency: "NGN",
      startDate: "2026-09-14",
      dueDate: "2027-01-23",
      lead: "Daniel Eze",
      summary: "Guardian portal, fee schedules, part-payment tracking and reconciliation.",
      milestones: [
        { title: "Finance process discovery", done: true, due: "2026-09-28" },
        { title: "Student and fee records", done: true, due: "2026-10-30" },
        { title: "Guardian portal build", done: true, due: "2026-12-04" },
        { title: "Reconciliation rehearsal", done: false, due: "2027-01-08" },
      ],
      risks: [{ title: "Term-start deadline is fixed", severity: "high", mitigation: "Phased release with reception-only launch if required." }],
      demo: true,
    },
    {
      id: "pr_halcyon_workspace",
      name: "Halcyon engagement workspace",
      clientId: "cl_halcyon",
      status: "design",
      progress: 34,
      value: 9_500,
      currency: "USD",
      startDate: "2026-11-10",
      dueDate: "2027-03-18",
      lead: "Tolu Kareem",
      summary: "Client engagement hub with proposal-to-project handoff and reporting.",
      milestones: [
        { title: "Stakeholder workshops", done: true, due: "2026-11-22" },
        { title: "Information architecture", done: true, due: "2026-12-10" },
        { title: "Interaction design", done: false, due: "2027-01-16" },
        { title: "Build sprint one", done: false, due: "2027-02-20" },
      ],
      risks: [{ title: "Two office locations with different handoff habits", severity: "medium", mitigation: "Observe both teams and agree a common exception path." }],
      demo: true,
    },
    {
      id: "pr_freshfold_app",
      name: "FreshFold booking and driver app",
      clientId: "cl_freshfold",
      status: "launch",
      progress: 91,
      value: 3_200_000,
      currency: "NGN",
      startDate: "2026-06-15",
      dueDate: "2026-12-19",
      lead: "Ada Nwosu",
      summary: "Customer booking, order status and a field app for collections and deliveries.",
      milestones: [
        { title: "Booking and pricing rules", done: true, due: "2026-07-30" },
        { title: "Driver app with offline tolerance", done: true, due: "2026-10-14" },
        { title: "Notification flow", done: true, due: "2026-11-20" },
        { title: "Store submission", done: false, due: "2026-12-16" },
      ],
      risks: [{ title: "Android device mix in field team", severity: "medium", mitigation: "Test on three low/mid-range devices before rollout." }],
      demo: true,
    },
    {
      id: "pr_meridian_ai",
      name: "Meridian enquiry intelligence",
      clientId: "cl_meridian",
      status: "discovery",
      progress: 18,
      value: 2_400_000,
      currency: "NGN",
      startDate: "2026-11-24",
      dueDate: "2027-02-27",
      lead: "Daniel Eze",
      summary: "Assisted enquiry summary and routing recommendations for the sales team.",
      milestones: [
        { title: "Data and permission review", done: false, due: "2026-12-18" },
        { title: "Evaluation set creation", done: false, due: "2027-01-15" },
        { title: "Pilot with one branch", done: false, due: "2027-02-10" },
      ],
      risks: [{ title: "Agent summaries mistaken for decisions", severity: "medium", mitigation: "Explicit human approval and clear ‘assisted’ labelling." }],
      demo: true,
    },
  ];

  const tasks: Task[] = [
    { id: "t1", title: "Reconcile Northline stock counts before channel sync", projectId: "pr_northline_ops", assignee: "Ada Nwosu", priority: "high", status: "in-progress", due: daysAhead(3), demo: true },
    { id: "t2", title: "Run Cedar Grove fee reconciliation rehearsal", projectId: "pr_cedar_fees", assignee: "Daniel Eze", priority: "high", status: "todo", due: daysAhead(6), demo: true },
    { id: "t3", title: "Review FreshFold Android test matrix", projectId: "pr_freshfold_app", assignee: "Ada Nwosu", priority: "medium", status: "review", due: daysAhead(1), demo: true },
    { id: "t4", title: "Halcyon reporting workshop notes", projectId: "pr_halcyon_workspace", assignee: "Tolu Kareem", priority: "low", status: "todo", due: daysAhead(8), demo: true },
    { id: "t5", title: "Prepare Meridian AI data permission checklist", projectId: "pr_meridian_ai", assignee: "Daniel Eze", priority: "high", status: "todo", due: daysAhead(2), demo: true },
    { id: "t6", title: "Follow up Lumen Retail discovery questions", assignee: "Samuel Okafor", priority: "medium", status: "in-progress", due: daysAhead(1), demo: true },
    { id: "t7", title: "Q1 security patch cycle", assignee: "Ada Nwosu", priority: "medium", status: "todo", due: daysAhead(11), demo: true },
    { id: "t8", title: "Finalise 2027 pricing page copy", assignee: "Tolu Kareem", priority: "low", status: "done", due: daysAgo(2), demo: true },
  ];

  const proposals: Proposal[] = [
    { id: "ps_041", ref: "TK-P-2026-041", clientId: "cl_meridian", title: "Enquiry intelligence pilot", amount: 2_400_000, currency: "NGN", status: "sent", createdAt: daysAgo(9), validUntil: daysAhead(12), scope: ["Discovery and data permission review", "Evaluation set", "Pilot agent for one branch", "Team enablement"], preparedBy: "Daniel Eze", demo: true },
    { id: "ps_042", ref: "TK-P-2026-042", clientId: "cl_northline", title: "Inventory synchronisation phase 2", amount: 4_800_000, currency: "NGN", status: "approved", createdAt: daysAgo(21), validUntil: daysAhead(4), scope: ["Channel API integration", "Stock exception console", "Reconciliation reporting", "Operations training"], preparedBy: "Ada Nwosu", approval: { approvedBy: "Tolu Kareem", approvedAt: daysAgo(16), note: "Approved following scope review. Payment schedule confirmed." }, demo: true },
    { id: "ps_043", ref: "TK-P-2026-043", clientId: "cl_halcyon", title: "Growth managed service — Q1", amount: 1_800, currency: "USD", status: "sent", createdAt: daysAgo(5), validUntil: daysAhead(18), scope: ["Monitoring and patching", "Monthly improvement hours", "Priority support", "Monthly roadmap review"], preparedBy: "Tolu Kareem", demo: true },
    { id: "ps_044", ref: "TK-P-2026-044", clientId: "cl_cedar", title: "Guardian portal phase 2", amount: 3_800_000, currency: "NGN", status: "pending-approval", createdAt: daysAgo(2), validUntil: daysAhead(24), scope: ["Results and attendance views", "Automated term statements", "SMS notification integration", "Staff training"], preparedBy: "Daniel Eze", demo: true },
    { id: "ps_039", ref: "TK-P-2026-039", clientId: "cl_freshfold", title: "Care plan — annual", amount: 1_200_000, currency: "NGN", status: "accepted", createdAt: daysAgo(48), validUntil: daysAgo(6), scope: ["Monitoring and backups", "Security patching", "Business-hours support", "Quarterly review"], preparedBy: "Tolu Kareem", approval: { approvedBy: "Tolu Kareem", approvedAt: daysAgo(45), note: "Accepted by client." }, demo: true },
    { id: "ps_draft", ref: "TK-P-2026-045", leadId: "ld_priya", title: "Retail operations discovery", amount: 5_000, currency: "USD", status: "draft", createdAt: daysAgo(1), validUntil: daysAhead(28), scope: ["Discovery workshops", "Current-state process map", "Prioritised automation options", "Decision pack"], preparedBy: "Samuel Okafor", demo: true },
  ];

  const supportRequests: SupportRequest[] = [
    { id: "sr1", clientId: "cl_meridian", subject: "Portal feed import missing two agency records", priority: "high", status: "in-progress", createdAt: daysAgo(0, 4), assignee: "Ada Nwosu", sla: "Respond within 4h", demo: true },
    { id: "sr2", clientId: "cl_freshfold", subject: "Driver app crash on one Android model", priority: "critical", status: "in-progress", createdAt: daysAgo(0, 7), assignee: "Ada Nwosu", sla: "Respond within 2h", demo: true },
    { id: "sr3", clientId: "cl_cedar", subject: "Guardian cannot download term receipt", priority: "medium", status: "open", createdAt: daysAgo(1), assignee: "Daniel Eze", sla: "Respond within 1 business day", demo: true },
    { id: "sr4", clientId: "cl_northline", subject: "Add new warehouse location to stock report", priority: "low", status: "resolved", createdAt: daysAgo(4), assignee: "Daniel Eze", sla: "Respond within 2 business days", demo: true },
  ];

  const invoices: Invoice[] = [
    { id: "inv1", ref: "TK-INV-2026-118", clientId: "cl_northline", amount: 3_600_000, currency: "NGN", status: "paid", issued: daysAgo(26), due: daysAgo(12), demo: true },
    { id: "inv2", ref: "TK-INV-2026-121", clientId: "cl_meridian", amount: 2_400_000, currency: "NGN", status: "pending", issued: daysAgo(8), due: daysAhead(6), demo: true },
    { id: "inv3", ref: "TK-INV-2026-122", clientId: "cl_halcyon", amount: 4_750, currency: "USD", status: "paid", issued: daysAgo(18), due: daysAgo(4), demo: true },
    { id: "inv4", ref: "TK-INV-2026-117", clientId: "cl_freshfold", amount: 1_800_000, currency: "NGN", status: "overdue", issued: daysAgo(34), due: daysAgo(19), demo: true },
    { id: "inv5", ref: "TK-INV-2026-123", clientId: "cl_cedar", amount: 2_750_000, currency: "NGN", status: "pending", issued: daysAgo(3), due: daysAhead(11), demo: true },
    { id: "inv6", ref: "TK-INV-2026-108", clientId: "cl_meridian", amount: 3_100_000, currency: "NGN", status: "paid", issued: daysAgo(148), due: daysAgo(132), demo: true },
    { id: "inv7", ref: "TK-INV-2026-110", clientId: "cl_northline", amount: 2_850_000, currency: "NGN", status: "paid", issued: daysAgo(118), due: daysAgo(102), demo: true },
    { id: "inv8", ref: "TK-INV-2026-112", clientId: "cl_halcyon", amount: 4_200, currency: "USD", status: "paid", issued: daysAgo(96), due: daysAgo(80), demo: true },
    { id: "inv9", ref: "TK-INV-2026-114", clientId: "cl_freshfold", amount: 1_650_000, currency: "NGN", status: "paid", issued: daysAgo(72), due: daysAgo(56), demo: true },
    { id: "inv10", ref: "TK-INV-2026-116", clientId: "cl_cedar", amount: 2_200_000, currency: "NGN", status: "paid", issued: daysAgo(48), due: daysAgo(32), demo: true },
  ];

  const expenses: Expense[] = [
    { id: "ex1", label: "Cloud and infrastructure", amount: 420_000, currency: "NGN", month: "2026-11", category: "Infrastructure", demo: true },
    { id: "ex2", label: "AI provider usage", amount: 185_000, currency: "NGN", month: "2026-11", category: "AI usage", demo: true },
    { id: "ex3", label: "Contract engineering", amount: 1_250_000, currency: "NGN", month: "2026-11", category: "Delivery", demo: true },
    { id: "ex4", label: "Software and tooling", amount: 275_000, currency: "NGN", month: "2026-11", category: "Software", demo: true },
    { id: "ex5", label: "Marketing and events", amount: 350_000, currency: "NGN", month: "2026-11", category: "Marketing", demo: true },
  ];

  const campaigns: Campaign[] = [
    { id: "cp1", name: "2027 AI operations briefing", channel: "LinkedIn", status: "live", budget: 450_000, spend: 280_000, leads: 34, conversions: 6, start: daysAgo(14).slice(0, 10), end: daysAhead(20).slice(0, 10), demo: true },
    { id: "cp2", name: "Retail automation guide", channel: "Email", status: "completed", budget: 120_000, spend: 98_000, leads: 61, conversions: 11, start: daysAgo(60).slice(0, 10), end: daysAgo(20).slice(0, 10), demo: true },
    { id: "cp3", name: "Lagos property technology roundtable", channel: "Events", status: "scheduled", budget: 600_000, spend: 0, leads: 0, conversions: 0, start: daysAhead(32).slice(0, 10), end: daysAhead(33).slice(0, 10), demo: true },
    { id: "cp4", name: "Education fees playbook", channel: "Content", status: "draft", budget: 90_000, spend: 0, leads: 0, conversions: 0, start: "", end: "", demo: true },
  ];

  const team = [
    { id: "u_tolu", name: "Tolu Kareem", email: "owner@tksoftwaresolutions.com", roleLabel: "Managing Partner", accessRole: "owner" as const, focus: "Strategy, delivery and client advisory", status: "active" as const, demo: true },
    { id: "u_ada", name: "Ada Nwosu", email: "admin@tksoftwaresolutions.com", roleLabel: "Engineering Lead", accessRole: "admin" as const, focus: "Platform engineering and delivery", status: "active" as const, demo: true },
    { id: "u_samuel", name: "Samuel Okafor", email: "analyst@tksoftwaresolutions.com", roleLabel: "Client Growth Analyst", accessRole: "analyst" as const, focus: "Lead qualification and proposals", status: "active" as const, demo: true },
    { id: "u_grace", name: "Grace Bello", email: "finance@tksoftwaresolutions.com", roleLabel: "Finance & Operations", accessRole: "viewer" as const, focus: "Finance, reporting and operations", status: "active" as const, demo: true },
    { id: "u_daniel", name: "Daniel Eze", email: "daniel@tksoftwaresolutions.com", roleLabel: "AI & Data Engineer", accessRole: "admin" as const, focus: "AI systems, data and automation", status: "active" as const, demo: true },
  ];

  const users = [
    {
      id: "u_tolu",
      name: "Tolu Kareem",
      email: "owner@tksoftwaresolutions.com",
      role: "owner" as const,
      passwordHash: "afedb4b80833b944355b064be4e5e69f8d6606e2c186639a3d3f2c30a69bcf64",
      passwordSalt: "1a1f56626e620cafcdf8fd83612cb7d7",
      mfaEnabled: false,
      lastActiveAt: daysAgo(0, 1),
      status: "active" as const,
    },
    {
      id: "u_ada",
      name: "Ada Nwosu",
      email: "admin@tksoftwaresolutions.com",
      role: "admin" as const,
      passwordHash: "8edc6a375a87af7c94ae7f161008e006aac165f90ed8f457245a9444a4a1c0fe",
      passwordSalt: "71d49b956ffe0d01e8898d7ec66a7bbd",
      mfaEnabled: false,
      lastActiveAt: daysAgo(0, 3),
      status: "active" as const,
    },
    {
      id: "u_samuel",
      name: "Samuel Okafor",
      email: "analyst@tksoftwaresolutions.com",
      role: "analyst" as const,
      passwordHash: "dcc6d79264568ac769085dfe79b20920b36ca3659979e2c36ac6d18165dc010a",
      passwordSalt: "af736b8ac1cf09cc62b07a6d16fc0855",
      mfaEnabled: false,
      lastActiveAt: daysAgo(0, 5),
      status: "active" as const,
    },
  ];

  const leads: Lead[] = [
    demoLead({
      id: "ld_priya",
      name: "Priya Shah",
      email: "priya@lumenretail.co.uk",
      phone: "+44 7700 900421",
      company: "Lumen Retail",
      country: "United Kingdom",
      website: "https://lumenretail.co.uk",
      industry: "Retail & E-commerce",
      size: "51–200 people",
      stage: "Scaling",
      systems: "Multiple connected systems",
      services: ["custom", "ai"],
      problem:
        "Our stock numbers disagree between the Shopify store, two physical shops and the warehouse. We oversell popular items and the operations team spends several hours every day reconciling spreadsheets and WhatsApp messages.",
      currentProcess:
        "The warehouse updates a shared spreadsheet twice daily. Store managers send adjustments by WhatsApp. Orders are checked manually before fulfilment.",
      notWorking:
        "The delays cause oversells, refunds and customer complaints. We cannot see reliable stock by location and month-end reporting takes two days to prepare.",
      success:
        "One reliable stock record across all channels, automatic low-stock alerts and an order exception queue. We want reconciliation to take under thirty minutes a day within four months.",
      range: "15k-30k",
      currency: "USD",
      start: "This quarter",
      delivery: "Standard phased delivery",
      status: "proposal",
      owner: "Samuel Okafor",
      tags: ["Retail", "High value", "Integration"],
      days: 6,
      followUpAt: daysAhead(2),
      notes: [
        note(5, "Samuel Okafor", "Discovery call completed. Priya is the operations director and can approve the phase-one budget. Two-store pilot is preferred before full rollout."),
        note(3, "Daniel Eze", "Technical note: Shopify and warehouse API access confirmed. Historical stock data has duplicate SKUs; include a data cleanup workstream in scope.", "note"),
        note(1, "TK Lead Intelligence", "Draft discovery response prepared. Requires human review before sending.", "ai"),
      ],
    }),
    demoLead({
      id: "ld_kunle",
      name: "Kunle Adebayo",
      email: "kunle@vantagehomes.ng",
      phone: "+234 803 555 0142",
      company: "Vantage Homes",
      country: "Nigeria",
      website: "https://vantagehomes.ng",
      industry: "Real Estate",
      size: "51–200 people",
      stage: "Established and growing",
      systems: "Spreadsheets",
      services: ["website", "custom", "ai"],
      problem:
        "We receive property enquiries from Instagram, WhatsApp, our website and three portals. Nobody owns the follow-up and we do not know how many viewings actually happen. Agents keep separate lists in notebooks.",
      currentProcess:
        "An admin copies enquiries into a spreadsheet each morning and forwards them to agents. Viewing outcomes are reported verbally or in a WhatsApp group.",
      notWorking:
        "Leads go cold, managers cannot see pipeline, and owners ask for reports we cannot produce reliably. We have also had duplicate listings on the website.",
      success:
        "A single enquiry pipeline with clear ownership, automated reminders and a leadership view of enquiries, viewings and conversions across our four offices.",
      range: "3m-7.5m",
      currency: "NGN",
      start: "Within 1–2 months",
      delivery: "Standard phased delivery",
      status: "qualified",
      owner: "Samuel Okafor",
      tags: ["Real estate", "Multi-branch", "Pipeline"],
      days: 3,
      followUpAt: daysAhead(1),
      notes: [
        note(2, "Samuel Okafor", "Kunle is a co-founder and confirmed budget is available for a phase-one build. Wants to start after the December peak."),
      ],
    }),
    demoLead({
      id: "ld_emeka",
      name: "Emeka Nwankwo",
      email: "emeka@safewash.ng",
      phone: "+234 812 555 0198",
      company: "SafeWash Laundry",
      country: "Nigeria",
      website: "https://safewash.ng",
      industry: "Laundry & Cleaning",
      size: "11–50 people",
      stage: "Established and growing",
      systems: "Off-the-shelf software",
      services: ["mobile"],
      problem:
        "Customers call to check whether their clothes are ready. Our riders use a notebook for pickups and deliveries and sometimes go to the wrong address. We need an app for customers and a simple app for riders.",
      currentProcess:
        "Bookings come through WhatsApp. The supervisor writes orders in a book and assigns riders verbally. Customers are called when the order is ready.",
      notWorking:
        "We miss pickups during peak periods and spend too much time answering status calls. We cannot tell which rider is behind or how long deliveries really take.",
      success:
        "Customers can book and track an order, riders see their route and mark completion, and the office sees every active job on one screen.",
      range: "1.5m-3m",
      currency: "NGN",
      start: "Within 1–2 months",
      delivery: "Standard phased delivery",
      status: "contacted",
      owner: "Samuel Okafor",
      tags: ["Laundry", "Mobile", "Operations"],
      days: 8,
      followUpAt: daysAgo(1),
      notes: [
        note(6, "Samuel Okafor", "Initial call completed. Budget is real but the scope may need to start with rider app and booking only. Emeka asked for examples from service businesses."),
      ],
    }),
    demoLead({
      id: "ld_fatima",
      name: "Fatima Yusuf",
      email: "fatima@brightpathacademy.ng",
      phone: "+234 805 555 0107",
      company: "BrightPath Academy",
      country: "Nigeria",
      website: "https://brightpathacademy.ng",
      industry: "Education",
      size: "11–50 people",
      stage: "Growing",
      systems: "Spreadsheets",
      services: ["website", "custom"],
      problem:
        "Our website is old and parents cannot find fee information. We also manage admissions and results in Excel files that only two staff members understand. We want to improve the school's presentation and reduce office admin.",
      currentProcess:
        "Parents call or visit the office. Admissions forms are downloaded, filled and scanned. Results are prepared in Excel and emailed as PDFs.",
      notWorking:
        "The office is overwhelmed at term start. Records are duplicated and sometimes lost. The website does not reflect the quality of the school.",
      success:
        "A professional website and a simple parent portal for results and fees. The office should spend less time on routine requests by the next academic year.",
      range: "500k-1.5m",
      currency: "NGN",
      start: "Exploring options",
      delivery: "Flexible / to be agreed",
      status: "new",
      owner: "Samuel Okafor",
      tags: ["Education", "Website", "Early stage"],
      days: 1,
      followUpAt: daysAhead(4),
      notes: [],
    }),
    demoLead({
      id: "ld_david",
      name: "David Mensah",
      email: "david@accralogistics.com",
      phone: "+233 24 555 0166",
      company: "Accra Logistics Co.",
      country: "Ghana",
      website: "https://accralogistics.com",
      industry: "Logistics & Transport",
      size: "201–500 people",
      stage: "Enterprise",
      systems: "Legacy systems",
      services: ["consultancy", "cloud"],
      problem:
        "We need an independent review of our warehouse technology before committing to a large replacement programme. Our current system is stable but expensive and difficult to integrate with new partners.",
      currentProcess:
        "A legacy warehouse platform handles core operations. Reporting is exported and manipulated in Excel. Integration requests go through a small internal IT team.",
      notWorking:
        "We cannot get a clear total cost of ownership or a credible migration sequence. Vendors are proposing very different approaches and leadership needs an independent view.",
      success:
        "A clear options analysis with costs, risks and a sequenced roadmap that the board can approve. We also need to know what can be kept rather than replaced.",
      range: "under-500k",
      currency: "NGN",
      start: "Within 3–6 months",
      delivery: "Flexible / to be agreed",
      status: "new",
      owner: "Tolu Kareem",
      tags: ["Enterprise", "Advisory", "Legacy"],
      days: 0,
      followUpAt: daysAhead(6),
      notes: [],
    }),
    demoLead({
      id: "ld_chiamaka",
      name: "Chiamaka Eze",
      email: "chiamaka@novalegal.ng",
      phone: "+234 806 555 0123",
      company: "Nova Legal",
      country: "Nigeria",
      website: "https://novalegal.ng",
      industry: "Professional Services",
      size: "11–50 people",
      stage: "Established and growing",
      systems: "Off-the-shelf software",
      services: ["website", "ai"],
      problem:
        "We want a more credible website for corporate clients and an internal assistant that can help junior lawyers find clauses in our approved precedents. Right now research depends heavily on two senior partners.",
      currentProcess:
        "Precedents are stored in folders on a shared drive. Junior lawyers search manually or ask a partner. The website was built in 2021 and does not reflect our current practice.",
      notWorking:
        "Research takes too long and senior partners are interrupted repeatedly. The website does not generate the quality of enquiry we want, and there is no structured intake process.",
      success:
        "A modern website with a structured corporate enquiry form, plus an internal assistant that answers from approved precedents with citations. We want measurable time savings and fewer interruptions.",
      range: "3m-7.5m",
      currency: "NGN",
      start: "Immediately",
      delivery: "Accelerated delivery",
      status: "qualified",
      owner: "Tolu Kareem",
      tags: ["Legal", "AI", "Knowledge"],
      days: 12,
      followUpAt: daysAhead(0),
      notes: [
        note(10, "Tolu Kareem", "Chiamaka is a partner. They have an internal data protection policy and will require a security review. Legal precedents must remain on approved infrastructure."),
        note(7, "Daniel Eze", "AI scope is viable but needs a retrieval permission model and a partner review workflow. Recommend discovery before committing to an assistant build."),
      ],
    }),
  ];

  const activity: ActivityEvent[] = [
    { id: "a1", at: daysAgo(0, 1), actor: "System", action: "New project assessment received", target: "Accra Logistics Co.", kind: "lead" },
    { id: "a2", at: daysAgo(0, 2), actor: "Ada Nwosu", action: "Flagged a critical support request", target: "FreshFold driver app", kind: "support" },
    { id: "a3", at: daysAgo(0, 4), actor: "TK Lead Intelligence", action: "Prepared an assessment for review", target: "Lumen Retail", kind: "ai" },
    { id: "a4", at: daysAgo(1, 2), actor: "Samuel Okafor", action: "Moved a lead to proposal", target: "Lumen Retail", kind: "lead" },
    { id: "a5", at: daysAgo(1, 6), actor: "Tolu Kareem", action: "Approved a proposal", target: "Northline inventory phase 2", kind: "proposal" },
    { id: "a6", at: daysAgo(2, 1), actor: "Daniel Eze", action: "Submitted a proposal for approval", target: "Cedar Grove phase 2", kind: "proposal" },
    { id: "a7", at: daysAgo(3, 3), actor: "System", action: "Invoice marked overdue", target: "TK-INV-2026-117", kind: "finance" },
    { id: "a8", at: daysAgo(4, 4), actor: "Ada Nwosu", action: "Completed a project milestone", target: "Cedar Grove guardian portal", kind: "project" },
    { id: "a9", at: daysAgo(6, 1), actor: "System", action: "New project assessment received", target: "Lumen Retail", kind: "lead" },
    { id: "a10", at: daysAgo(8, 5), actor: "Tolu Kareem", action: "Signed in from Lagos, NG", target: "Admin console", kind: "auth" },
  ];

  const audit: AuditEntry[] = [
    { id: "au1", at: daysAgo(0, 1), actor: "System", action: "assessment.created", target: "TK lead record", meta: "Source: public assessment" },
    { id: "au2", at: daysAgo(1, 2), actor: "Samuel Okafor", action: "lead.status_changed", target: "Lumen Retail", meta: "qualified → proposal" },
    { id: "au3", at: daysAgo(1, 6), actor: "Tolu Kareem", action: "proposal.approved", target: "TK-P-2026-042", meta: "Human approval recorded" },
    { id: "au4", at: daysAgo(2, 1), actor: "Daniel Eze", action: "proposal.submitted_for_approval", target: "TK-P-2026-044", meta: "AI-assisted draft, human reviewed" },
    { id: "au5", at: daysAgo(5, 8), actor: "System", action: "security.rate_limit_triggered", target: "Assessment endpoint", meta: "3 attempts from one session, 429 returned" },
    { id: "au6", at: daysAgo(8, 5), actor: "Tolu Kareem", action: "auth.login", target: "Admin console", meta: "MFA not enrolled (demo account)" },
  ];

  const agents: AgentConfig[] = [
    { id: "lead-intelligence", name: "Lead Intelligence Agent", purpose: "Analyse enquiries, explain the score and prepare a qualification brief.", enabled: true, requiresApproval: false, autonomy: "suggest" },
    { id: "business-development", name: "Business Development Assistant", purpose: "Draft prospect responses and recommend the next follow-up action.", enabled: true, requiresApproval: true, autonomy: "draft" },
    { id: "proposal-assistant", name: "Proposal Assistant", purpose: "Prepare proposals from approved services, pricing and templates.", enabled: true, requiresApproval: true, autonomy: "draft" },
    { id: "project-intelligence", name: "Project Intelligence Assistant", purpose: "Summarise project status, risks, tasks and milestones.", enabled: true, requiresApproval: false, autonomy: "suggest" },
    { id: "management-intelligence", name: "Management Intelligence Assistant", purpose: "Produce business reports from authorised records.", enabled: true, requiresApproval: true, autonomy: "draft" },
    { id: "content-assistant", name: "Website Content Assistant", purpose: "Assist with marketing content, insights and page copy.", enabled: false, requiresApproval: true, autonomy: "draft" },
  ];

  const approvals: Database["approvals"] = [
    {
      id: "ap1",
      createdAt: daysAgo(2),
      type: "proposal",
      title: "Approve proposal TK-P-2026-044",
      requestedBy: "Daniel Eze",
      detail: "Guardian portal phase 2 for Cedar Grove Schools. No discount applied. AI assisted the scope draft; pricing came from the approved rate card.",
      status: "pending",
      proposalId: "ps_044",
    },
    {
      id: "ap2",
      createdAt: daysAgo(1),
      type: "message",
      title: "Review follow-up draft for Lumen Retail",
      requestedBy: "Business Development Assistant",
      detail: "External message prepared for Priya Shah. Review before sending. No email provider is connected, so sending remains manual.",
      status: "pending",
      leadId: "ld_priya",
    },
  ];

  const message = (id: string, role: ConciergeMessage["role"], content: string, at: string, extra: Partial<ConciergeMessage> = {}): ConciergeMessage => ({
    id,
    role,
    content,
    at,
    ...extra,
  });

  const conversations: ConciergeConversation[] = [
    {
      id: "cc_demo_retail",
      sessionId: "demo-session-retail",
      visitorRef: "Visitor R-241",
      startedAt: daysAgo(0, 5),
      updatedAt: daysAgo(0, 3),
      page: "/industries/retail-ecommerce",
      status: "lead-captured",
      leadId: "ld_priya",
      facts: {
        name: "Priya Shah",
        email: "priya@lumenretail.co.uk",
        company: "Lumen Retail",
        country: "United Kingdom",
        industry: "Retail & E-commerce",
        services: ["custom", "ai"],
        challenge: "Stock counts disagree across the Shopify store, two shops and the warehouse. The team reconciles spreadsheets every day.",
        budget: "15k-30k",
        timeline: "This quarter",
        page: "/industries/retail-ecommerce",
        meetingPreference: "Video meeting",
      },
      messages: [
        message("cm1", "assistant", "Welcome. I can help you explore retail operations, stock visibility or customer experience. What is the biggest friction in the business today?", daysAgo(0, 5), { suggestions: ["We lose track of stock", "Orders are manual", "See retail solutions"] }),
        message("cm2", "user", "Our stock numbers disagree between the website and the shops. We oversell and spend hours reconciling spreadsheets.", daysAgo(0, 4.8)),
        message("cm3", "assistant", "That points to a connected inventory and order operations system rather than another standalone tool. Custom software can establish one stock record, channel synchronisation and an exception queue. A first phase usually starts from ₦1.5m and is scoped after discovery. How many locations and sales channels need to stay in sync?", daysAgo(0, 4.7), { sources: [{ title: "Custom Software Engineering", url: "/services/custom-software", type: "service" }, { title: "Retail & E-commerce solutions", url: "/industries/retail-ecommerce", type: "industry" }] }),
        message("cm4", "user", "Two shops, the website and one warehouse. We would also like low-stock alerts and an exception queue.", daysAgo(0, 4.4)),
        message("cm5", "assistant", "That is a sensible phase-one scope: one inventory record, exception handling and alerts. I can connect you with the team for a discovery conversation. Would you like to share a few details?", daysAgo(0, 4.3), { action: "lead-capture", suggestions: ["Yes, contact me", "Continue anonymously"] }),
        message("cm6", "system", "Lead captured through TK AI Concierge.", daysAgo(0, 3), { lowConfidence: false }),
      ],
      summary:
        "Retail operations enquiry from Lumen Retail. Stock is inconsistent across the Shopify store, two physical shops and one warehouse. The visitor wants one inventory record, channel synchronisation, low-stock alerts, an exception queue and reduced manual reconciliation. Budget range USD 15k–30k; expected start this quarter. Discovery is the recommended next step.",
      score: 85,
      classification: "Priority opportunity",
      feedback: "helpful",
      unanswered: false,
      provider: "grounded-local",
      demo: true,
    },
    {
      id: "cc_demo_ai",
      sessionId: "demo-session-ai",
      visitorRef: "Visitor A-108",
      startedAt: daysAgo(1, 6),
      updatedAt: daysAgo(1, 5),
      page: "/services/ai-automation",
      status: "active",
      facts: { industry: "Professional Services", services: ["ai"], challenge: "Exploring an internal assistant for approved documents.", page: "/services/ai-automation" },
      messages: [
        message("ca1", "assistant", "I can help with AI assistants, workflow automation or agent governance. Are you exploring an internal knowledge assistant or a customer-facing agent?", daysAgo(1, 6)),
        message("ca2", "user", "An internal assistant for our approved policies and proposals. We do not want it making up answers.", daysAgo(1, 5.8)),
        message("ca3", "assistant", "That calls for retrieval grounded in approved documents, permission-aware search and citations, with a clear fallback when confidence is low. We would also define what the assistant may not access and where a person must review. AI assistant engagements start from ₦750,000; the final scope follows a data and permissions review. Which document sources would be in scope?", daysAgo(1, 5.7), { sources: [{ title: "AI and Automation", url: "/services/ai-automation", type: "service" }, { title: "TK approach to AI and human approval", url: "/services/ai-automation", type: "company" }] }),
      ],
      summary: "Early exploration of an internal, grounded knowledge assistant for approved policies and proposals. The visitor prioritises citation, permission boundaries and refusal over unsupported answers. No budget or timeline confirmed.",
      score: 58,
      classification: "Nurture",
      feedback: null,
      unanswered: false,
      provider: "grounded-local",
      demo: true,
    },
    {
      id: "cc_demo_support",
      sessionId: "demo-session-support",
      visitorRef: "Visitor S-332",
      startedAt: daysAgo(0, 8),
      updatedAt: daysAgo(0, 7),
      page: "/contact",
      status: "support",
      supportRequestId: "sr3",
      facts: { email: "operations@cedargrove.sch.ng", company: "Cedar Grove Schools", existingClient: true, challenge: "Guardian cannot download term receipt.", page: "/contact" },
      messages: [
        message("cs1", "assistant", "I can help with an existing TK service or record a support request. Please do not share passwords or sensitive records in chat. What is the issue?", daysAgo(0, 8)),
        message("cs2", "user", "One of our guardians cannot download a term receipt from the portal. This is Cedar Grove Schools.", daysAgo(0, 7.9)),
        message("cs3", "assistant", "I have noted this as a support issue. I cannot access private project records or verify your account in this chat, so I will route it for the team to verify. A support request has been recorded with medium priority. Is there a ticket reference we should attach?", daysAgo(0, 7.8), { action: "support", sources: [{ title: "Support and managed services", url: "/services/managed-services", type: "faq" }] }),
      ],
      summary: "Existing client support enquiry from Cedar Grove Schools: a guardian cannot download a term receipt. Support request recorded; team verification required before any account or project details are disclosed.",
      score: 45,
      classification: "Nurture",
      feedback: "helpful",
      unanswered: false,
      provider: "grounded-local",
      demo: true,
    },
    {
      id: "cc_demo_enterprise",
      sessionId: "demo-session-enterprise",
      visitorRef: "Visitor E-076",
      startedAt: daysAgo(0, 2),
      updatedAt: daysAgo(0, 1),
      page: "/services/technology-consultancy",
      status: "handover",
      handoverId: "ch_demo_enterprise",
      leadId: "ld_david",
      facts: {
        name: "David Mensah",
        email: "david@accralogistics.com",
        company: "Accra Logistics Co.",
        country: "Ghana",
        industry: "Logistics & Transport",
        services: ["consultancy", "cloud"],
        challenge: "Independent review of warehouse technology before a large replacement programme.",
        budget: "under-500k",
        timeline: "Within 3–6 months",
        page: "/services/technology-consultancy",
      },
      messages: [
        message("ce1", "user", "We need an independent review of our warehouse platform before a board decision. This is an enterprise procurement process.", daysAgo(0, 2)),
        message("ce2", "assistant", "This needs a careful advisory handover rather than a generic answer. I can capture the context for the TK team and note that procurement and board requirements are involved. I cannot confirm a consultant is immediately available. Would you like me to arrange a human follow-up?", daysAgo(0, 1.9), { action: "human-handover", suggestions: ["Arrange a callback", "See consultancy services"] }),
        message("ce3", "system", "Human handover recorded for the sales team.", daysAgo(0, 1)),
      ],
      summary: "Enterprise advisory handover for Accra Logistics: independent review of warehouse technology, board decision, procurement requirements and a 3–6 month timeline. No consultant availability was promised.",
      score: 67,
      classification: "Qualified opportunity",
      feedback: null,
      unanswered: false,
      provider: "grounded-local",
      demo: true,
    },
  ];

  const handovers: ConciergeHandover[] = [
    {
      id: "ch_demo_enterprise",
      conversationId: "cc_demo_enterprise",
      createdAt: daysAgo(0, 1),
      reason: "Enterprise procurement and independent technology assessment. Board decision involved.",
      urgency: "normal",
      department: "sales",
      name: "David Mensah",
      email: "david@accralogistics.com",
      phone: "+233 24 555 0166",
      summary: "Accra Logistics requires an independent review of its warehouse platform, options analysis and a sequenced roadmap for board approval. Procurement process applies. Expected start within 3–6 months.",
      status: "pending",
      assignedTo: "Tolu Kareem",
    },
    {
      id: "ch_demo_support",
      conversationId: "cc_demo_support",
      createdAt: daysAgo(0, 7),
      reason: "Existing client support issue: guardian cannot download a term receipt.",
      urgency: "low",
      department: "support",
      name: "Cedar Grove Schools",
      email: "operations@cedargrove.sch.ng",
      phone: "",
      summary: "Support request recorded from the AI Concierge. Team must verify account ownership before discussing project or fee records.",
      status: "in-progress",
      assignedTo: "Daniel Eze",
    },
  ];

  return {
    version: 2,
    seededAt: new Date().toISOString(),
    users,
    leads,
    clients,
    projects,
    tasks,
    proposals,
    supportRequests,
    invoices,
    expenses,
    campaigns,
    team,
    activity,
    audit,
    approvals,
    agents,
    settings: {
      orgName: "TK Software Solutions",
      primaryEmail: "hello@tksoftwaresolutions.com",
      phone: "+234 800 000 0000",
      whatsapp: "+234 800 000 0000",
      address: "Lagos, Nigeria",
      defaultCurrency: "NGN",
      analyticsConsentRequired: true,
      retentionDays: 180,
      notifyEmail: "hello@tksoftwaresolutions.com",
      mfaRequiredForAdmins: false,
      aiProviderConfigured: false,
    },
    knowledge: buildSeedKnowledge(),
    knowledgeHistory: [],
    conversations,
    handovers,
    concierge: { ...CONCIERGE_DEFAULT_CONFIG },
  };
}
