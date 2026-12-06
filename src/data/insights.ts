export interface ArticleBlock {
  type: "p" | "h2" | "list" | "callout";
  text?: string;
  items?: string[];
}

export interface Article {
  slug: string;
  title: string;
  category: "AI & Automation" | "Engineering" | "Strategy" | "Operations";
  excerpt: string;
  date: string;
  readTime: string;
  author: string;
  authorRole: string;
  featured?: boolean;
  blocks: ArticleBlock[];
  takeaways: string[];
}

export const ARTICLES: Article[] = [
  {
    slug: "ai-agents-need-boundaries",
    title: "Your AI agent does not need more autonomy. It needs better boundaries.",
    category: "AI & Automation",
    excerpt:
      "The useful question is not how much an agent can do. It is where the decision boundary sits, who reviews the exception and what the system records.",
    date: "2026-11-18",
    readTime: "7 min read",
    author: "TK Advisory",
    authorRole: "AI and automation practice",
    featured: true,
    blocks: [
      {
        type: "p",
        text: "Most failed AI pilots are described as model problems. In practice, they are usually boundary problems. The team could not agree what the agent was allowed to decide, which data it could use, or who owned the outcome when it was wrong.",
      },
      {
        type: "p",
        text: "A useful agent is not the one with the widest remit. It is the one whose remit is small enough to evaluate, clear enough to explain and safe enough to improve.",
      },
      { type: "h2", text: "Start with the decision, not the demo" },
      {
        type: "p",
        text: "Write down a single decision the business makes repeatedly: qualifying an enquiry, approving a refund, classifying a support request, preparing a follow-up. Then write down what good looks like, what information is required and what happens when confidence is low.",
      },
      {
        type: "list",
        items: [
          "What may the agent read, and where does that data come from?",
          "What may it write, and which actions require a named human?",
          "What evidence must accompany its output?",
          "What is the fallback when the provider is slow, unavailable or wrong?",
          "How will quality be measured after launch, not just before it?",
        ],
      },
      { type: "h2", text: "Autonomy is a dial, not a switch" },
      {
        type: "p",
        text: "A sensible progression is suggest, draft, act with approval, then act within a narrow policy. Most organisations should live at draft and approval for a long time. That is not a lack of ambition. It is how trust is earned with evidence.",
      },
      {
        type: "callout",
        text: "If you cannot describe the worst acceptable outcome of an agent action, the workflow is not ready for autonomy. It needs a human checkpoint first.",
      },
      { type: "h2", text: "Evaluate against the work, not the benchmark" },
      {
        type: "p",
        text: "Public benchmarks tell you very little about an agent operating on your documents, your exceptions and your tone. Build a small evaluation set from real examples, including the awkward ones. Review outputs with the people who do the job. Track corrections as a quality signal, not as an inconvenience.",
      },
      {
        type: "p",
        text: "Then instrument the economics. Provider cost, human review time and rework are all part of the operating cost. An agent that saves ten minutes but creates twelve minutes of checking is a hobby, not an improvement.",
      },
      { type: "h2", text: "Governance is a product feature" },
      {
        type: "p",
        text: "Logs, permissions, approval queues and provider abstraction are not paperwork you add at the end. They determine whether the system can be changed safely. Treat them as features with owners, acceptance criteria and a place in the roadmap.",
      },
      {
        type: "p",
        text: "The organisations that benefit most from AI in 2027 will not be the ones with the most agents. They will be the ones with the clearest operating rules for the agents they have.",
      },
    ],
    takeaways: [
      "Define the decision and its failure modes before selecting a model.",
      "Use a progression from suggestion to narrow, approved autonomy.",
      "Evaluate on real work, and include review time in the business case.",
      "Treat logs, permissions and approvals as product features.",
    ],
  },
  {
    slug: "custom-software-vs-off-the-shelf",
    title: "Build or buy? Five questions that expose the real answer",
    category: "Strategy",
    excerpt:
      "The honest answer is rarely ideological. Use these five questions to separate a genuine differentiator from a workflow that a standard tool already handles well.",
    date: "2026-10-29",
    readTime: "6 min read",
    author: "TK Advisory",
    authorRole: "Technology consultancy",
    featured: true,
    blocks: [
      {
        type: "p",
        text: "Every operations leader eventually faces the same conversation. The current tools no longer fit, a vendor promises a complete platform, and someone suggests building something bespoke. All three options can be right. The mistake is choosing before understanding the cost of each.",
      },
      { type: "h2", text: "1. Is this process a source of advantage?" },
      {
        type: "p",
        text: "Payroll, accounting and email are necessary, but they are rarely why a customer chooses you. Buy the commodity. Build or configure where the workflow is genuinely specific to how you create value.",
      },
      { type: "h2", text: "2. How unusual are the exceptions?" },
      {
        type: "p",
        text: "A standard tool handles the happy path well. If a meaningful share of your work involves exceptions that staff manage manually, an off-the-shelf system may force those exceptions into spreadsheets. That is where hidden cost accumulates.",
      },
      { type: "h2", text: "3. Who will own it in three years?" },
      {
        type: "p",
        text: "Custom software is a commitment to ownership. You need a technical owner, documentation, environment access and a support path. If no one can own it, a managed platform may be the more responsible choice even if it fits less perfectly.",
      },
      { type: "h2", text: "4. What does change cost?" },
      {
        type: "p",
        text: "Compare the cost of the first year with the cost of the third. Licence increases, per-seat expansion, integration work and workarounds all compound. Custom software has its own compounding cost: maintenance. Neither is free.",
      },
      { type: "h2", text: "5. What decision are you avoiding?" },
      {
        type: "p",
        text: "Sometimes the build-versus-buy question masks a process problem. If three teams define the same customer differently, software will encode the confusion faster. Fix the operating agreement first.",
      },
      {
        type: "callout",
        text: "A useful test: if the proposed system disappeared tomorrow, which part of the business would feel it first? That is the part worth designing carefully.",
      },
      {
        type: "p",
        text: "We usually recommend a mixed approach: buy the commodity, configure where possible, and build only the workflow that creates a defensible advantage. The goal is not more software. It is less friction with fewer long-term hostages.",
      },
    ],
    takeaways: [
      "Build where the workflow creates genuine differentiation.",
      "Count exception handling as a real cost of standard tools.",
      "Plan ownership before committing to custom software.",
      "Compare total cost across three years, not the first invoice.",
    ],
  },
  {
    slug: "automation-roi-before-you-scale",
    title: "How to prove automation ROI before you scale it",
    category: "Operations",
    excerpt:
      "A simple measurement frame for automation pilots: baseline the work, isolate the change and include the cost of review and exceptions.",
    date: "2026-09-24",
    readTime: "8 min read",
    author: "TK Delivery",
    authorRole: "Automation engineering",
    blocks: [
      {
        type: "p",
        text: "Automation business cases often fail in the same place: the pilot is celebrated, the rollout disappoints. The gap is usually measurement. The team measured activity during the pilot but never established a baseline for the work it replaced.",
      },
      { type: "h2", text: "Baseline the work, not the tool" },
      {
        type: "p",
        text: "Before implementation, measure the current process for two to four weeks. Capture volume, cycle time, error rate, rework and the number of people involved. Keep the sample honest by including busy periods and exceptions.",
      },
      {
        type: "list",
        items: [
          "Volume: how many items per week, by type?",
          "Cycle time: from arrival to a correct outcome, not just first touch.",
          "Error rate: how often is work returned, corrected or duplicated?",
          "Review cost: how much human checking is already happening?",
          "Exception share: what percentage cannot follow the standard path?",
        ],
      },
      { type: "h2", text: "Isolate the change" },
      {
        type: "p",
        text: "A pilot that coincides with a new hire, a pricing change and a marketing campaign cannot tell you what the automation did. Where possible, run a comparison group or a staged rollout. If that is not possible, keep a manual sample and compare like with like.",
      },
      { type: "h2", text: "Cost the new work honestly" },
      {
        type: "p",
        text: "Automation creates new work: monitoring, exception review, prompt or rule maintenance and provider management. Include it. A workflow that removes data entry but creates a queue of ambiguous cases may simply move the cost.",
      },
      {
        type: "callout",
        text: "The number to defend is cost per correct outcome. It captures speed, quality and rework in one measure.",
      },
      { type: "h2", text: "Set the scale decision in advance" },
      {
        type: "p",
        text: "Agree before the pilot what result would justify expansion, what would justify redesign and what would justify stopping. This prevents enthusiasm from making the decision and gives the team permission to report an honest result.",
      },
      {
        type: "p",
        text: "Automation is most valuable when it is boring: reliable, measured and quietly removing friction. The interesting work is deciding what deserves to be automated at all.",
      },
    ],
    takeaways: [
      "Measure the existing process before introducing automation.",
      "Use cost per correct outcome as the primary metric.",
      "Include exception handling and monitoring in the cost.",
      "Agree scale, redesign and stop thresholds before the pilot.",
    ],
  },
  {
    slug: "data-readiness-for-ai",
    title: "The data work hiding inside every AI project",
    category: "Engineering",
    excerpt:
      "Retrieval, permissions and record quality determine whether an AI system is useful long before model choice becomes interesting.",
    date: "2026-08-30",
    readTime: "6 min read",
    author: "TK Engineering",
    authorRole: "Platform engineering",
    blocks: [
      {
        type: "p",
        text: "An AI assistant is only as good as the records it is allowed to see and the clarity of the question it is answering. Teams that skip the data work usually end up with an impressive demo and an untrustworthy product.",
      },
      { type: "h2", text: "Permission-aware retrieval is mandatory" },
      {
        type: "p",
        text: "If a system retrieves from a shared knowledge base, it can accidentally surface information a user should not see. Access rules must apply at retrieval time, not only at the interface. This is especially important for HR, finance and client records.",
      },
      { type: "h2", text: "One authoritative source per fact" },
      {
        type: "p",
        text: "When two documents disagree about a price or policy, the model cannot resolve the conflict reliably. Identify the authoritative record, deprecate duplicates and attach effective dates. This is unglamorous work with a direct effect on answer quality.",
      },
      {
        type: "list",
        items: [
          "Which record is the source of truth for each fact?",
          "How quickly do changes need to appear in the assistant?",
          "What must be cited, and at what granularity?",
          "Which content is restricted, sensitive or out of scope?",
          "What is the retention and deletion policy for indexed content?",
        ],
      },
      { type: "h2", text: "Design for missing information" },
      {
        type: "p",
        text: "A good assistant says it does not know. It asks a clarifying question or routes to a human when the source is absent. Build this behaviour deliberately and test it. Confidence without evidence is the most expensive failure mode.",
      },
      {
        type: "callout",
        text: "The quality of an AI answer is capped by the quality of the record it can cite. Fix the record before tuning the prompt.",
      },
      {
        type: "p",
        text: "None of this makes AI less useful. It makes the usefulness durable. The organisations that invest in permission-aware retrieval and clean operational records will get more from every model generation that follows.",
      },
    ],
    takeaways: [
      "Apply access controls during retrieval, not after generation.",
      "Resolve conflicting records before indexing them.",
      "Test refusal and clarification behaviour explicitly.",
      "Plan retention and deletion for indexed content.",
    ],
  },
];

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug);
