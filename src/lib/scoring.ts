import type { AiAssessment, AssessmentInput, LeadClassification, ScoreDimension } from "./types";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export const SERVICE_REQUIREMENTS: Record<string, { label: string; minNgn: number; complexity: number; recurring: number }> = {
  website: { label: "Website", minNgn: 250_000, complexity: 1, recurring: 1 },
  mobile: { label: "Mobile app", minNgn: 1_500_000, complexity: 3, recurring: 2 },
  custom: { label: "Custom software", minNgn: 1_500_000, complexity: 3, recurring: 2 },
  ai: { label: "AI automation", minNgn: 500_000, complexity: 3, recurring: 3 },
  cloud: { label: "Cloud engineering", minNgn: 1_500_000, complexity: 2, recurring: 2 },
  consultancy: { label: "Technology consultancy", minNgn: 75_000, complexity: 1, recurring: 2 },
  training: { label: "Training", minNgn: 250_000, complexity: 1, recurring: 1 },
  "not-sure": { label: "Not sure", minNgn: 250_000, complexity: 1, recurring: 1 },
};

export const FX_TO_NGN: Record<"NGN" | "USD" | "GBP", number> = { NGN: 1, USD: 1550, GBP: 1950 };

export const BUDGET_RANGES: Record<"NGN" | "USD" | "GBP", { label: string; value: string; ngn: number | null }[]> = {
  NGN: [
    { label: "Under ₦500,000", value: "under-500k", ngn: 300_000 },
    { label: "₦500,000 – ₦1.5m", value: "500k-1.5m", ngn: 1_000_000 },
    { label: "₦1.5m – ₦3m", value: "1.5m-3m", ngn: 2_250_000 },
    { label: "₦3m – ₦7.5m", value: "3m-7.5m", ngn: 5_250_000 },
    { label: "₦7.5m – ₦15m", value: "7.5m-15m", ngn: 11_250_000 },
    { label: "₦15m+", value: "15m-plus", ngn: 20_000_000 },
    { label: "Not sure yet", value: "not-sure", ngn: null },
  ],
  USD: [
    { label: "Under $1,000", value: "under-1k", ngn: 500 * FX_TO_NGN.USD },
    { label: "$1,000 – $3,000", value: "1k-3k", ngn: 2_000 * FX_TO_NGN.USD },
    { label: "$3,000 – $7,000", value: "3k-7k", ngn: 5_000 * FX_TO_NGN.USD },
    { label: "$7,000 – $15,000", value: "7k-15k", ngn: 11_000 * FX_TO_NGN.USD },
    { label: "$15,000 – $30,000", value: "15k-30k", ngn: 22_000 * FX_TO_NGN.USD },
    { label: "$30,000+", value: "30k-plus", ngn: 40_000 * FX_TO_NGN.USD },
    { label: "Not sure yet", value: "not-sure", ngn: null },
  ],
  GBP: [
    { label: "Under £750", value: "under-750", ngn: 400 * FX_TO_NGN.GBP },
    { label: "£750 – £2,500", value: "750-2.5k", ngn: 1_600 * FX_TO_NGN.GBP },
    { label: "£2,500 – £6,000", value: "2.5k-6k", ngn: 4_200 * FX_TO_NGN.GBP },
    { label: "£6,000 – £12,000", value: "6k-12k", ngn: 9_000 * FX_TO_NGN.GBP },
    { label: "£12,000 – £25,000", value: "12k-25k", ngn: 18_000 * FX_TO_NGN.GBP },
    { label: "£25,000+", value: "25k-plus", ngn: 32_000 * FX_TO_NGN.GBP },
    { label: "Not sure yet", value: "not-sure", ngn: null },
  ],
};

function budgetMidpoint(range: string, currency: "NGN" | "USD" | "GBP"): number | null {
  const found = BUDGET_RANGES[currency].find((item) => item.value === range);
  return found?.ngn ?? null;
}

function countWords(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

function specificity(value: string) {
  const text = value.toLowerCase();
  const signals = [
    "manual",
    "spreadsheet",
    "whatsapp",
    "email",
    "hours",
    "days",
    "week",
    "customer",
    "client",
    "invoice",
    "payment",
    "stock",
    "inventory",
    "report",
    "staff",
    "team",
    "booking",
    "order",
    "approval",
    "data",
    "portal",
    "app",
    "website",
    "automate",
    "reconcil",
    "compliance",
    "audit",
  ];
  const matches = signals.filter((signal) => text.includes(signal)).length;
  const hasNumber = /\d/.test(text);
  return Math.min(4, matches) + (hasNumber ? 1 : 0);
}

export function scoreEnquiry(input: AssessmentInput): AiAssessment {
  const problemWords = countWords(input.challenge.problem);
  const successWords = countWords(input.challenge.success);
  const processWords = countWords(input.challenge.currentProcess);
  const notWorkingWords = countWords(input.challenge.notWorking);
  const totalProblemWords = problemWords + successWords + processWords + notWorkingWords;

  const dimensions: ScoreDimension[] = [];
  const missing: string[] = [];
  const questions: string[] = [];

  // 1. Problem clarity — 20%
  let clarity = 30;
  if (problemWords >= 12) clarity += 25;
  if (problemWords >= 30) clarity += 15;
  if (successWords >= 8) clarity += 15;
  if (processWords >= 8) clarity += 5;
  clarity += Math.min(10, specificity(input.challenge.problem + " " + input.challenge.notWorking) * 2);
  clarity = clamp(clarity, 0, 100);
  if (problemWords < 12) missing.push("A more specific description of the business problem");
  if (successWords < 8) missing.push("A measurable definition of success");
  dimensions.push({
    key: "clarity",
    label: "Problem clarity",
    weight: 20,
    score: clarity,
    reason:
      problemWords === 0
        ? "No problem statement was provided."
        : `${totalProblemWords} words across the challenge section with ${specificity(input.challenge.problem + " " + input.challenge.notWorking)} recognisable operational signals.`,
  });

  // 2. Budget alignment — 20%
  const requested = input.services.length ? input.services : ["not-sure"];
  const requirements = requested.map((s) => SERVICE_REQUIREMENTS[s] ?? SERVICE_REQUIREMENTS["not-sure"]);
  const maxRequirement = Math.max(...requirements.map((r) => r.minNgn));
  const required = maxRequirement * (1 + Math.max(0, requirements.length - 1) * 0.3);
  const midpoint = budgetMidpoint(input.budget.range, input.budget.currency);
  let budgetScore = 45;
  let budgetReason = "The budget range has not been set, so alignment cannot be assessed.";
  if (midpoint !== null) {
    const ratio = midpoint / required;
    if (ratio >= 1.5) { budgetScore = 96; budgetReason = `Stated budget midpoint is comfortably above the typical starting point for the selected scope.`; }
    else if (ratio >= 1) { budgetScore = 84; budgetReason = `Stated budget aligns with the typical starting point for the selected scope.`; }
    else if (ratio >= 0.6) { budgetScore = 58; budgetReason = `Stated budget is below the typical starting point; scope may need phasing.`; }
    else { budgetScore = 32; budgetReason = `Stated budget is materially below the range usually required for this scope.`; }
    if (input.budget.range === "not-sure") budgetReason = "The prospect has not yet established a budget; this is common at early stage.";
  } else {
    missing.push("An indicative budget range or decision constraints");
    questions.push("What budget range has been approved for this initiative, and who owns that decision?");
  }
  dimensions.push({ key: "budget", label: "Budget alignment", weight: 20, score: budgetScore, reason: budgetReason });

  // 3. Timeline — 15%
  const start = input.budget.start.toLowerCase();
  let timeline = 45;
  let urgency: AiAssessment["urgency"] = "Exploratory";
  if (start.includes("immediate") || start.includes("as soon")) { timeline = 95; urgency = "Immediate"; }
  else if (start.includes("1") || start.includes("2 month")) { timeline = 85; urgency = "Near-term"; }
  else if (start.includes("quarter")) { timeline = 75; urgency = "Near-term"; }
  else if (start.includes("3") || start.includes("6 month")) { timeline = 55; urgency = "Exploratory"; }
  else if (start.includes("explor") || start.includes("not sure")) { timeline = 35; urgency = "Exploratory"; }
  dimensions.push({
    key: "timeline",
    label: "Timeline",
    weight: 15,
    score: timeline,
    reason: `Expected start: ${input.budget.start || "not specified"}. Delivery expectation: ${input.budget.delivery || "not specified"}.`,
  });
  if (!input.budget.start) missing.push("An expected project start");

  // 4. Business fit — 15%
  const industryBoost = /real estate|education|retail|professional|finance|logistics|health/.test(input.business.industry.toLowerCase()) ? 10 : 0;
  const serviceClarity = input.services.length === 0 || input.services.includes("not-sure") ? -15 : 0;
  const sizeBoost = /1-10|11-50|51-200|201-500|500\+/.test(input.business.size) ? 8 : 0;
  const fit = clamp(62 + industryBoost + sizeBoost + serviceClarity + (input.contact.company ? 6 : 0), 0, 100);
  if (!input.services.length || input.services.includes("not-sure")) {
    missing.push("A clear view of the capability required");
    questions.push("If you had to describe the outcome rather than the technology, what would be different six months from now?");
  }
  dimensions.push({
    key: "fit",
    label: "Business fit",
    weight: 15,
    score: fit,
    reason: `${input.business.industry || "Industry not specified"} organisation, ${input.business.size || "size not specified"}, seeking ${requested.map((s) => SERVICE_REQUIREMENTS[s]?.label ?? s).join(", ")}.`,
  });

  // 5. Decision authority — 10%
  let authority = 35;
  if (input.contact.company) authority += 15;
  if (input.contact.email && !/gmail|yahoo|hotmail|outlook/i.test(input.contact.email)) authority += 10;
  if (input.contact.phone) authority += 5;
  if (/201-500|500\+/.test(input.business.size)) authority += 5;
  authority = clamp(authority, 0, 65);
  missing.push("Confirmation that the contact can approve scope and budget");
  questions.push("Who else will be involved in approving the scope, budget and start date?");
  dimensions.push({
    key: "authority",
    label: "Decision authority",
    weight: 10,
    score: authority,
    reason: "Authority is not assumed from job title or email domain. It will need to be confirmed during discovery.",
  });

  // 6. Project readiness — 10%
  let readiness = 40;
  if (input.business.systems && input.business.systems !== "None") readiness += 15;
  if (input.challenge.currentProcess.trim().length > 20) readiness += 10;
  if (input.challenge.success.trim().length > 15) readiness += 10;
  if (input.business.stage && /established|growing|scaling|enterprise/i.test(input.business.stage)) readiness += 10;
  if (input.consent) readiness += 5;
  readiness = clamp(readiness, 0, 100);
  if (!input.business.systems) missing.push("The current systems and tool landscape");
  dimensions.push({
    key: "readiness",
    label: "Project readiness",
    weight: 10,
    score: readiness,
    reason: `Business stage: ${input.business.stage || "not specified"}. Current systems: ${input.business.systems || "not specified"}.`,
  });

  // 7. Long-term opportunity — 10%
  const recurringSignals = requirements.reduce((sum, r) => sum + r.recurring, 0) / requirements.length;
  let longTerm = 40 + recurringSignals * 10;
  if (/201-500|500\+|51-200/.test(input.business.size)) longTerm += 8;
  if (input.services.includes("ai") || input.services.includes("custom") || input.services.includes("cloud")) longTerm += 10;
  if (input.budget.delivery.toLowerCase().includes("phase") || input.budget.delivery.toLowerCase().includes("partner")) longTerm += 6;
  longTerm = clamp(longTerm, 0, 100);
  const recurringPotential: AiAssessment["recurringPotential"] = longTerm >= 75 ? "High" : longTerm >= 55 ? "Medium" : "Low";
  dimensions.push({
    key: "longterm",
    label: "Long-term opportunity",
    weight: 10,
    score: longTerm,
    reason: `Recurring support potential is ${recurringPotential.toLowerCase()} based on selected scope, organisation size and delivery expectations.`,
  });

  const weighted = dimensions.reduce((sum, dim) => sum + dim.score * (dim.weight / 100), 0);
  const score = Math.round(clamp(weighted, 0, 100));
  const classification: LeadClassification =
    score >= 78 ? "Priority opportunity" : score >= 60 ? "Qualified opportunity" : score >= 42 ? "Nurture" : "Early-stage enquiry";

  const complexityValue = requirements.reduce((max, r) => Math.max(max, r.complexity), 1);
  const technicalComplexity: AiAssessment["technicalComplexity"] = complexityValue >= 3 ? "High" : complexityValue === 2 ? "Moderate" : "Standard";

  const serviceLabels = requested.map((s) => SERVICE_REQUIREMENTS[s]?.label ?? s);
  const summary = `${input.contact.company || input.contact.name} is ${input.business.size ? `a ${input.business.size} organisation` : "an organisation"} in ${input.business.industry || "an unspecified sector"}, exploring ${serviceLabels.join(", ")}. The enquiry scored ${score}/100 and is classified as a ${classification.toLowerCase()}. Strongest signal: ${dimensions
    .slice()
    .sort((a, b) => b.score - a.score)[0].label.toLowerCase()}. Main information gap: ${missing[0]?.toLowerCase() ?? "none identified"}.`;

  const nextSteps: string[] = [];
  if (classification === "Priority opportunity") {
    nextSteps.push("Schedule a 30-minute discovery call within two business days.");
    nextSteps.push("Prepare a scoped discovery agenda and confirm the commercial decision-maker.");
  } else if (classification === "Qualified opportunity") {
    nextSteps.push("Send a discovery invitation and confirm the problem statement and budget range.");
    nextSteps.push("Prepare indicative scope options based on the requested services.");
  } else if (classification === "Nurture") {
    nextSteps.push("Add to a structured follow-up sequence and share relevant case studies.");
    nextSteps.push("Check in after 30 days rather than issuing a proposal prematurely.");
  } else {
    nextSteps.push("Send a short qualifying note with two or three focused questions.");
    nextSteps.push("Include the organisation in the monthly insight briefing for longer-term nurturing.");
  }
  if (input.services.includes("ai")) nextSteps.push("Clarify data availability, permitted sources and human approval requirements before proposing an AI build.");
  if (input.business.size.match(/201-500|500\+/)) nextSteps.push("Identify security, procurement and legal review requirements early.");

  if (!questions.length) {
    questions.push("What would a successful outcome look like in the first 90 days?");
  }
  questions.push("What is the cost of leaving this problem unchanged for another six months?");

  const blocks: AiAssessment = {
    score,
    classification,
    summary,
    dimensions,
    missing: Array.from(new Set(missing)).slice(0, 6),
    questions: Array.from(new Set(questions)).slice(0, 5),
    nextSteps: Array.from(new Set(nextSteps)).slice(0, 5),
    recurringPotential,
    technicalComplexity,
    urgency,
    generatedBy: "rule-engine",
    generatedAt: new Date().toISOString(),
  };

  return blocks;
}

export function scoreClass(score: number) {
  if (score >= 78) return "text-mint-400 border-mint-400/25 bg-mint-400/10";
  if (score >= 60) return "text-electric-300 border-electric-400/30 bg-electric-500/10";
  if (score >= 42) return "text-amber-400 border-amber-400/25 bg-amber-400/10";
  return "text-mist-400 border-mist-400/20 bg-white/5";
}
