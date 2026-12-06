export interface ServiceFAQ {
  q: string;
  a: string;
}

export interface Service {
  slug: string;
  name: string;
  category: "Build" | "Transform" | "Operate";
  icon: string;
  tagline: string;
  summary: string;
  overview: string[];
  problems: string[];
  deliverables: string[];
  outcomes: string[];
  process: { title: string; detail: string }[];
  useCases: { title: string; detail: string }[];
  stack: string[];
  faqs: ServiceFAQ[];
  pricingKey?: string;
  hasDetail: boolean;
  startingAt: string;
}

export const SERVICES: Service[] = [
  {
    slug: "website-engineering",
    name: "Website Engineering",
    category: "Build",
    icon: "code",
    tagline: "Websites that earn trust, then earn business.",
    summary:
      "Brand-led websites and content platforms engineered for speed, clarity, accessibility and measurable conversion.",
    overview: [
      "A website is often the first serious test of whether a business is credible. We design and engineer sites that load quickly, explain value without noise and turn interest into a clear next step.",
      "Every build starts with your commercial goal, not a template. We map the journeys that matter, design a system your team can extend and instrument the result so decisions are based on evidence.",
    ],
    problems: [
      "The current site looks dated or inconsistent with the quality of the business.",
      "Enquiries arrive with too little context to qualify properly.",
      "Content updates depend on a developer or an agency retainer.",
      "Mobile experience and page speed are costing conversions.",
    ],
    deliverables: [
      "Discovery, audience and messaging alignment",
      "Custom design system and page templates",
      "Responsive, accessible front-end build",
      "Content management setup and editor training",
      "Lead capture, routing and notifications",
      "Analytics, SEO foundations and performance budget",
    ],
    outcomes: [
      "A clearer story in the first ten seconds",
      "Fewer low-context enquiries and more qualified conversations",
      "A site the marketing team can operate independently",
      "A measured baseline for future improvement",
    ],
    process: [
      { title: "Align", detail: "We agree the commercial goal, audience, must-win journeys and success measures before design begins." },
      { title: "Design", detail: "We build the information architecture and a distinctive visual system that supports the content, not the reverse." },
      { title: "Engineer", detail: "We build with modern tooling, enforce accessibility and performance budgets, and test on real devices." },
      { title: "Launch and learn", detail: "We deploy, verify analytics and support your team through the first weeks of live traffic." },
    ],
    useCases: [
      { title: "Corporate credibility site", detail: "For consultancies and B2B firms that need to explain complex capability clearly and support high-value sales conversations." },
      { title: "Content and insight platform", detail: "For organisations that publish regularly and need a fast, structured editorial workflow." },
      { title: "Conversion-led service site", detail: "For businesses whose revenue depends on enquiries, bookings or applications from organic and paid traffic." },
    ],
    stack: ["React", "TypeScript", "Cloudflare", "Headless CMS", "Plausible or first-party analytics"],
    faqs: [
      { q: "Do you work from existing brand assets?", a: "Yes. If you have a brand system we extend it into a digital design language. If it is incomplete, we can define the missing digital components as part of the engagement." },
      { q: "Who writes the content?", a: "We can work with your copy, edit it, or provide structured content guidance. Full copywriting is scoped separately and quoted clearly." },
      { q: "Can our team update the site?", a: "Yes. We configure a content management workflow for the pages you need to control and provide a short, recorded training session." },
      { q: "Is hosting included?", a: "Hosting and domain costs are third-party and quoted separately unless included in a managed service plan. We set everything up and document ownership." },
    ],
    pricingKey: "website",
    hasDetail: true,
    startingAt: "₦250,000+",
  },
  {
    slug: "mobile-applications",
    name: "Mobile Application Development",
    category: "Build",
    icon: "device",
    tagline: "Products your customers keep, and your field teams trust.",
    summary:
      "Mobile products for iOS and Android: customer experiences, field operations and internal tools built for real-world conditions.",
    overview: [
      "Mobile applications succeed when they respect the context they operate in: unreliable connectivity, limited device performance, busy users and workflows that cannot afford friction.",
      "We build mobile products around a focused job to be done, with a clear data strategy, thoughtful permission handling and an operations model that survives after launch.",
    ],
    problems: [
      "A mobile idea is being treated as a smaller version of a desktop product.",
      "Field teams rely on paper, WhatsApp and spreadsheets that lose information.",
      "An existing app is slow, hard to maintain or stuck with a previous vendor.",
      "You need to test a commercial idea before committing to a large programme.",
    ],
    deliverables: [
      "Product definition and MVP scope",
      "User flow prototyping and usability testing",
      "iOS and Android application build",
      "Backend API and data model",
      "Authentication, roles and notifications",
      "Store submission, monitoring and handover",
    ],
    outcomes: [
      "A focused release that can be measured in the market",
      "Cleaner operational data with fewer manual reconciliations",
      "A maintainable codebase with clear ownership",
      "A roadmap grounded in real usage rather than assumptions",
    ],
    process: [
      { title: "Define", detail: "We narrow the product to the smallest commercially meaningful release and agree what must be true for it to succeed." },
      { title: "Prototype", detail: "We test the critical journeys before engineering, reducing expensive rework." },
      { title: "Build in slices", detail: "We deliver usable increments with a working backend, not a demo that only works on one device." },
      { title: "Release and operate", detail: "We handle store submissions, monitoring and a structured post-launch improvement cycle." },
    ],
    useCases: [
      { title: "Customer service app", detail: "Bookings, payments, account management and notifications for recurring customer relationships." },
      { title: "Field operations app", detail: "Task assignment, proof of delivery, inspections and offline capture for distributed teams." },
      { title: "Membership or community product", detail: "Access-controlled content, events and engagement for professional or consumer communities." },
    ],
    stack: ["React Native or native Swift/Kotlin", "TypeScript", "Cloudflare Workers", "D1 or PostgreSQL", "Expo / TestFlight"],
    faqs: [
      { q: "Do you build for both platforms?", a: "We recommend a cross-platform approach for most MVPs to reduce time and cost. Where native performance or platform-specific features are essential, we build natively." },
      { q: "Who owns the app store accounts?", a: "You do. We help you set them up and manage submissions under your organisation so you retain full control." },
      { q: "Can you take over an existing app?", a: "Often, yes. We start with a technical review to identify risks and produce a remediation plan before committing to a timeline." },
      { q: "What about maintenance?", a: "We offer monthly Care and Growth plans that cover monitoring, OS compatibility updates, security patching and a defined improvement allowance." },
    ],
    pricingKey: "mobile",
    hasDetail: true,
    startingAt: "₦1,500,000+",
  },
  {
    slug: "custom-software",
    name: "Custom Software Engineering",
    category: "Build",
    icon: "layers",
    tagline: "Software shaped around how your business actually works.",
    summary:
      "Internal platforms, portals and line-of-business systems that replace manual processes with dependable, observable software.",
    overview: [
      "Off-the-shelf tools are excellent until the work becomes specific. That is where spreadsheets, inboxes and disconnected apps quietly become the operating system of the business.",
      "We design custom systems around the real workflow, with data integrity, permissions and reporting built in. The goal is not to add software. It is to remove work.",
    ],
    problems: [
      "Critical processes live in spreadsheets only one or two people understand.",
      "Teams re-enter the same data across multiple systems.",
      "Managers cannot get a reliable view of performance without manual reports.",
      "A legacy system is too expensive to change but too important to replace carelessly.",
    ],
    deliverables: [
      "Process and domain discovery",
      "System architecture and data model",
      "Role-based access and audit logging",
      "Core workflow implementation",
      "Dashboards and operational reporting",
      "Migration, testing and handover documentation",
    ],
    outcomes: [
      "Fewer manual handoffs and duplicated records",
      "A single, trusted source of operational truth",
      "Faster onboarding for new team members",
      "A platform that can evolve without starting again",
    ],
    process: [
      { title: "Map the domain", detail: "We observe the real process, identify exceptions and agree what the system must guarantee." },
      { title: "Design the system", detail: "We define the data model, permissions, integrations and reporting before writing production code." },
      { title: "Deliver usable slices", detail: "We release working increments to real users early, with feedback loops built into the plan." },
      { title: "Stabilise and transfer", detail: "We test critical paths, document operations and train the team who will own the system." },
    ],
    useCases: [
      { title: "Operations platform", detail: "Replace spreadsheet coordination with one workflow for requests, approvals, fulfilment and reporting." },
      { title: "Client portal", detail: "Give clients governed access to documents, progress, invoices and support without email chasing." },
      { title: "Data and reporting system", detail: "Consolidate records from multiple sources into a reliable operational view with auditability." },
    ],
    stack: ["React", "TypeScript", "Cloudflare Workers", "D1 / PostgreSQL", "R2 object storage", "Queue-based jobs"],
    faqs: [
      { q: "How do you control scope?", a: "We agree a bounded first release with explicit acceptance criteria. Additional ideas are captured in a prioritised backlog, not silently absorbed into the current build." },
      { q: "Will we be locked into TK?", a: "No. We document the architecture and hand over repositories and credentials. Managed services are optional, not a condition of the build." },
      { q: "How do you handle data migration?", a: "We audit the source data, build a repeatable import with validation and run a rehearsal before the live migration." },
      { q: "What happens after launch?", a: "You can take over with internal engineers or retain us for support. Either way you receive runbooks, environment documentation and a handover session." },
    ],
    pricingKey: "custom",
    hasDetail: true,
    startingAt: "₦1,500,000+",
  },
  {
    slug: "enterprise-systems",
    name: "Enterprise Business Systems",
    category: "Transform",
    icon: "buildings",
    tagline: "Connected systems for organisations that cannot afford guesswork.",
    summary:
      "ERP-adjacent platforms, workflow systems and integration layers that bring structure to complex, multi-team operations.",
    overview: [
      "As organisations grow, the cost of disconnected systems compounds. Information arrives late, decisions are made on different versions of the truth and teams build workarounds that become permanent.",
      "We design enterprise systems around clear ownership, integration contracts and governance. The result is a platform that supports operations today and can absorb change without destabilising the business.",
    ],
    problems: [
      "Finance, sales and operations report different numbers.",
      "Approval processes are inconsistent across teams and locations.",
      "Core systems cannot exchange data without manual intervention.",
      "Access and audit controls do not meet internal or regulatory expectations.",
    ],
    deliverables: [
      "Enterprise process and systems assessment",
      "Target architecture and integration map",
      "Workflow and approval engine",
      "Role-based access and segregation of duties",
      "Data quality and reconciliation controls",
      "Audit trails, reporting and operational dashboards",
    ],
    outcomes: [
      "A consistent operational picture across teams",
      "Faster, traceable approvals",
      "Reduced reconciliation effort and control risk",
      "A documented architecture that supports future change",
    ],
    process: [
      { title: "Assess", detail: "We map systems, data flows, control points and the exceptions that current tools handle badly." },
      { title: "Architect", detail: "We define the target state, integration contracts and a sequenced transition that avoids a risky big-bang replacement." },
      { title: "Implement", detail: "We build and integrate in controlled phases with data validation at every boundary." },
      { title: "Assure", detail: "We test controls, rehearse recovery and provide the documentation needed for internal audit and continuity." },
    ],
    useCases: [
      { title: "Operations and approvals", detail: "Centralise requests, approvals, procurement and fulfilment with clear ownership and audit history." },
      { title: "Systems integration", detail: "Connect finance, CRM and operational tools through governed APIs and reliable retry handling." },
      { title: "Multi-location oversight", detail: "Give leadership a consistent view of performance across branches, regions or business units." },
    ],
    stack: ["Cloudflare Workers", "D1 / PostgreSQL", "R2", "Queues", "OpenAPI", "Role-based access control"],
    faqs: [
      { q: "Do you replace our ERP?", a: "Only when the evidence supports it. Most engagements connect and extend existing systems rather than rip them out." },
      { q: "Can you work with our IT team?", a: "Yes. We agree interfaces, review gates and ownership early, and document decisions so internal teams can maintain the result." },
      { q: "How is risk managed?", a: "We phase delivery, preserve rollback paths, test data migration and define explicit acceptance criteria before cutover." },
      { q: "Do you provide SLAs?", a: "Enterprise managed service agreements can include contracted response times, escalation paths and recovery objectives." },
    ],
    pricingKey: "custom",
    hasDetail: true,
    startingAt: "₦7,500,000+",
  },
  {
    slug: "ai-automation",
    name: "AI and Automation",
    category: "Transform",
    icon: "robot",
    tagline: "Automate the work, not the judgement.",
    summary:
      "AI agents, assistants and workflow automation designed around clear rules, approved data and human control.",
    overview: [
      "Most AI programmes fail for organisational reasons, not model reasons. The work is poorly defined, the data is not ready and nobody agrees what a good answer looks like.",
      "We start with a specific, measurable workflow. We define what the system may decide, what must be reviewed and how every action is logged. Then we build something your team can actually operate.",
    ],
    problems: [
      "Skilled staff spend hours copying data, drafting the same messages and chasing status.",
      "Knowledge is trapped in documents, inboxes and individual memory.",
      "Teams are experimenting with AI tools without governance or a measurable outcome.",
      "Enquiry response times are slow, especially outside working hours.",
    ],
    deliverables: [
      "Automation opportunity assessment and business case",
      "Workflow and decision mapping",
      "Grounded assistant or agent implementation",
      "Human approval and exception handling",
      "Usage, cost and quality monitoring",
      "Governance, documentation and team enablement",
    ],
    outcomes: [
      "Hours returned to higher-value work each week",
      "Faster, more consistent first responses",
      "AI actions that are explainable and reviewable",
      "A governed foundation for further automation",
    ],
    process: [
      { title: "Find the wedge", detail: "We identify a workflow with measurable cost, clear rules and tolerable risk." },
      { title: "Define the contract", detail: "We specify inputs, approved data, allowed actions, escalation points and quality thresholds." },
      { title: "Build and evaluate", detail: "We implement with an evaluation set and human review before expanding autonomy." },
      { title: "Monitor and govern", detail: "We track quality, cost and usage, with logs and a review cadence so the system stays trustworthy." },
    ],
    useCases: [
      { title: "Lead intelligence", detail: "Read enquiries, score opportunity fit and prepare a transparent brief for the sales team, without rejecting anyone automatically." },
      { title: "Operational assistant", detail: "Answer staff questions from approved documents, with citations and an escalation path when confidence is low." },
      { title: "Document processing", detail: "Extract structured data from forms, invoices or applications, with exceptions routed for human review." },
    ],
    stack: ["Provider-independent AI layer", "Structured outputs", "Cloudflare Workers", "Queues", "D1", "Evaluation harness"],
    faqs: [
      { q: "Which AI models do you use?", a: "The model is selected for the task, not by default. Our integration layer supports multiple providers and keeps credentials server-side so the provider can be changed without rebuilding the workflow." },
      { q: "Will AI make decisions about clients?", a: "Not without explicit policy. Scoring and drafting can be automated, but pricing, external commitments and rejection decisions require human approval by default." },
      { q: "How do you prevent invented facts?", a: "We ground responses in approved records, require citations where applicable, constrain outputs to defined schemas and test against a curated evaluation set." },
      { q: "What does it cost to run?", a: "Usage-based provider costs are separate and monitored. We set budgets, alert thresholds and fallbacks, and report actual consumption." },
    ],
    pricingKey: "ai",
    hasDetail: true,
    startingAt: "₦500,000+",
  },
  {
    slug: "cloud-engineering",
    name: "Cloud Engineering & Integration",
    category: "Operate",
    icon: "cloud",
    tagline: "Infrastructure that is quiet, observable and ready for growth.",
    summary:
      "Cloud architecture, deployment pipelines, integrations and reliability engineering for products that must stay available.",
    overview: [
      "Good infrastructure is mostly invisible. It deploys predictably, fails safely, recovers quickly and tells you what is happening before customers do.",
      "We design and operate cloud platforms with clear environments, least-privilege access and sensible automation. We favour serverless and edge architecture where it genuinely reduces operational overhead.",
    ],
    problems: [
      "Deployments are manual, stressful and difficult to reverse.",
      "There is no clear separation between staging and production.",
      "Systems fail without warning and diagnosis takes too long.",
      "Cloud spend is rising without a clear picture of what drives it.",
    ],
    deliverables: [
      "Architecture and environment design",
      "CI/CD pipelines and release controls",
      "Secrets, identity and access management",
      "Monitoring, logging and alerting",
      "Backup, retention and recovery testing",
      "Cost and performance optimisation",
    ],
    outcomes: [
      "Faster, lower-risk releases",
      "Fewer surprises and faster incident recovery",
      "Clear ownership of environments and credentials",
      "Infrastructure costs that match business value",
    ],
    process: [
      { title: "Review", detail: "We assess the current architecture, failure modes, access paths and operational cost." },
      { title: "Design", detail: "We define environments, deployment flow, observability and recovery objectives." },
      { title: "Implement", detail: "We build pipelines and infrastructure as code, with staging validation before production." },
      { title: "Operate", detail: "We document runbooks, test recovery and hand over or provide managed coverage." },
    ],
    useCases: [
      { title: "Edge-first web platform", detail: "Global delivery with serverless compute, managed data and predictable operating costs." },
      { title: "Integration layer", detail: "A governed API layer connecting internal systems and external partners with retries and audit." },
      { title: "Reliability uplift", detail: "Observability and recovery work for an existing product that has outgrown its initial setup." },
    ],
    stack: ["Cloudflare Workers", "Pages", "D1", "R2", "KV", "Queues", "GitHub Actions"],
    faqs: [
      { q: "Are you Cloudflare-only?", a: "Cloudflare is our preferred default for edge and serverless workloads, but we work with AWS, Azure and Google Cloud where client constraints require it." },
      { q: "Can you support an existing cloud setup?", a: "Yes. We start with a review and a prioritised remediation plan rather than assuming a rebuild is necessary." },
      { q: "How do you manage secrets?", a: "Secrets stay server-side in the platform's secret store. They are never committed to source control or embedded in front-end bundles." },
      { q: "Do you test backups?", a: "Yes. A backup is not a control until restoration has been tested. We schedule and document recovery drills." },
    ],
    pricingKey: "custom",
    hasDetail: true,
    startingAt: "₦1,500,000+",
  },
  {
    slug: "technology-consultancy",
    name: "Technology Consultancy",
    category: "Transform",
    icon: "compass",
    tagline: "Clarity before commitment.",
    summary:
      "Independent advisory for leaders making consequential technology, systems and transformation decisions.",
    overview: [
      "Technology decisions are business decisions. They deserve a clear problem statement, honest options and a plan that accounts for cost, risk and organisational reality.",
      "We provide independent assessment, architecture guidance and transformation roadmaps. Where implementation follows, it is because the case is sound, not because it was bundled into the advice.",
    ],
    problems: [
      "Leadership is presented with technical options but no clear trade-offs.",
      "A digital transformation programme is stalling or has lost its business case.",
      "An internal build or vendor proposal needs an independent review.",
      "The organisation needs a sequenced roadmap it can fund and govern.",
    ],
    deliverables: [
      "Structured discovery and stakeholder interviews",
      "Current-state systems and process assessment",
      "Options analysis with costs, risks and trade-offs",
      "Target architecture and capability model",
      "Funded, sequenced transformation roadmap",
      "Governance, metrics and decision ownership",
    ],
    outcomes: [
      "A defensible decision with documented reasoning",
      "Reduced risk of expensive rework",
      "Alignment between leadership, operations and technology",
      "A plan the organisation can actually execute",
    ],
    process: [
      { title: "Frame", detail: "We agree the decision to be made, the constraints and what evidence is needed." },
      { title: "Investigate", detail: "We interview stakeholders, review systems and test assumptions against real operational data." },
      { title: "Recommend", detail: "We present options with honest trade-offs, cost ranges and a recommended sequence." },
      { title: "Support", detail: "We stay available through decision-making and, if needed, implementation oversight." },
    ],
    useCases: [
      { title: "Build vs buy", detail: "An independent assessment of total cost, differentiation, control and delivery risk." },
      { title: "Digital transformation reset", detail: "Re-baseline a programme that has drifted from its outcomes or lost stakeholder confidence." },
      { title: "Technical due diligence", detail: "Review a platform, team or vendor before an investment, merger or major commitment." },
    ],
    stack: ["Discovery", "Architecture", "Cost modelling", "Delivery assurance", "Governance design"],
    faqs: [
      { q: "Will you recommend a build just to win implementation work?", a: "No. Advisory is independent. The recommendation must stand on its own, and you are free to implement it with any provider." },
      { q: "How long does an assessment take?", a: "A focused assessment typically runs two to four weeks depending on stakeholder availability and system complexity. We agree the timeline and evidence base upfront." },
      { q: "Who participates?", a: "Usually leadership, operations owners and technical stakeholders. We design interviews to avoid pulling the same people into repeated sessions." },
      { q: "What do we receive?", a: "A written report, a prioritised roadmap, an executive presentation and a working session to agree next decisions." },
    ],
    pricingKey: "consultancy",
    hasDetail: true,
    startingAt: "₦75,000+",
  },
  {
    slug: "enterprise-integration",
    name: "Business Process Automation",
    category: "Transform",
    icon: "gear",
    tagline: "Remove the handoffs that quietly slow the business down.",
    summary:
      "Structured automation of recurring processes across sales, operations, finance and support, with human review where it matters.",
    overview: [
      "Automation is not a licence to remove people from every decision. The best programmes automate the repetitive work and make the exceptions visible to the people best placed to handle them.",
      "We map the process end to end, quantify the friction and automate only where the rules, data and failure handling are clear.",
    ],
    problems: [
      "Approvals wait in WhatsApp or email threads.",
      "Teams copy data between tools several times a day.",
      "Routine requests consume skilled staff time.",
    ],
    deliverables: ["Process mapping", "Automation design", "Workflow implementation", "Exception queues", "Audit and alerts", "Runbook and training"],
    outcomes: ["Shorter cycle times", "Fewer manual errors", "Clear ownership and visibility", "Capacity returned to the team"],
    process: [
      { title: "Map", detail: "Document the real process, including exceptions and informal workarounds." },
      { title: "Prioritise", detail: "Select the changes with the best balance of value, risk and effort." },
      { title: "Automate", detail: "Build with explicit failure handling and human review points." },
      { title: "Improve", detail: "Measure cycle time and error rates, then refine." },
    ],
    useCases: [
      { title: "Enquiry routing", detail: "Capture, enrich and route enquiries with clear ownership and response targets." },
      { title: "Approvals", detail: "Turn unstructured approvals into a traceable workflow with delegated limits." },
      { title: "Reporting", detail: "Assemble recurring reports from approved sources without manual consolidation." },
    ],
    stack: ["Workflow engines", "APIs", "Cloudflare Workers", "Queues", "AI classification"],
    faqs: [
      { q: "Do we need new software?", a: "Often not. We begin by connecting and configuring what you already use. A custom component is considered only where a genuine gap exists." },
      { q: "How do you measure success?", a: "We agree baseline cycle time, volume and error rate before implementation, then report against them after adoption." },
      { q: "What if a step is judgement-based?", a: "It stays with a human, supported by structured information and a clear escalation path." },
    ],
    hasDetail: false,
    startingAt: "₦500,000+",
  },
  {
    slug: "training-advisory",
    name: "Technology Training & Advisory",
    category: "Operate",
    icon: "graduation",
    tagline: "Capability that stays after the engagement ends.",
    summary:
      "Practical training and advisory for teams adopting new systems, AI tools and engineering practices.",
    overview: [
      "A new platform only creates value when people can use it confidently. We design short, practical enablement programmes around the work your team actually does.",
      "For leadership, we provide plain-language advisory on AI, architecture and delivery risk, without requiring deep technical background.",
    ],
    problems: [
      "Adoption stalls after a system launch.",
      "Teams use AI tools without shared standards or safeguards.",
      "Internal engineers need a stronger delivery or security baseline.",
    ],
    deliverables: ["Capability assessment", "Role-based curriculum", "Live workshops", "Practical exercises", "Reference guides", "Follow-up clinic"],
    outcomes: ["Confident adoption", "Consistent practice", "Reduced support burden", "Internal ownership of improvement"],
    process: [
      { title: "Assess", detail: "Identify the skills gap and the workflows where it matters most." },
      { title: "Design", detail: "Build role-specific sessions with practical exercises." },
      { title: "Deliver", detail: "Run focused workshops, recorded where appropriate." },
      { title: "Reinforce", detail: "Provide guides and a follow-up clinic to embed the change." },
    ],
    useCases: [
      { title: "AI literacy for teams", detail: "Practical usage, data boundaries, review habits and approved tools." },
      { title: "Admin system training", detail: "Role-based onboarding for a new internal platform." },
      { title: "Engineering practice", detail: "Code review, testing, security and delivery habits for internal teams." },
    ],
    stack: ["Workshops", "Playbooks", "Recordings", "Reference guides"],
    faqs: [
      { q: "Is training virtual or in person?", a: "Both. Virtual delivery works well for distributed teams. In-person sessions are available in Lagos and can be arranged internationally." },
      { q: "Can training be recorded?", a: "Yes, with your agreement. Recordings remain your property and are stored in your environment where practical." },
      { q: "How large can a session be?", a: "Workshops are most effective with 8–20 participants. Larger programmes are delivered as a series." },
    ],
    hasDetail: false,
    startingAt: "₦250,000+",
  },
  {
    slug: "managed-services",
    name: "Managed Technology Services",
    category: "Operate",
    icon: "lifebuoy",
    tagline: "A dependable technical partner after launch.",
    summary:
      "Monitoring, maintenance, security patching and continuous improvement for the systems your business relies on.",
    overview: [
      "Launch is a milestone, not the finish line. Software needs monitoring, updates, security attention and a route for improvement.",
      "Our managed plans provide a defined level of care with honest boundaries. We report what we did, what we found and what needs a decision.",
    ],
    problems: [
      "No one owns the system after the original developer leaves.",
      "Security updates and backups are handled inconsistently.",
      "Small improvements wait months for a new project budget.",
    ],
    deliverables: ["Uptime and error monitoring", "Security patching", "Backups and recovery checks", "Priority support", "Monthly improvement allowance", "Reporting and roadmap review"],
    outcomes: ["Fewer avoidable incidents", "Faster response when something breaks", "A maintained, improving product", "Clear technical ownership"],
    process: [
      { title: "Baseline", detail: "Inventory systems, access, dependencies and current risks." },
      { title: "Stabilise", detail: "Fix the highest-risk gaps before ongoing work begins." },
      { title: "Operate", detail: "Run monitoring, maintenance and support against agreed response targets." },
      { title: "Improve", detail: "Use the improvement allowance on prioritised product and performance work." },
    ],
    useCases: [
      { title: "Post-launch care", detail: "Keep a product secure and supported while the business grows." },
      { title: "Fractional engineering", detail: "Access senior technical capacity without a full-time hire." },
      { title: "Multi-system oversight", detail: "Coordinate vendors and maintain visibility across several platforms." },
    ],
    stack: ["Monitoring", "Runbooks", "Security patching", "Backups", "Incident response"],
    faqs: [
      { q: "What is included in support hours?", a: "Each plan defines coverage windows and response targets. Work beyond the included allowance is quoted before it is carried out." },
      { q: "Do you support systems you did not build?", a: "Yes, following a technical review. We do not take on systems we cannot responsibly support." },
      { q: "Are hosting costs included?", a: "No, unless explicitly stated. Third-party platform and usage costs remain separate and transparent." },
    ],
    pricingKey: "managed",
    hasDetail: false,
    startingAt: "₦50,000/month",
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);
export const DETAILED_SERVICES = SERVICES.filter((s) => s.hasDetail);
