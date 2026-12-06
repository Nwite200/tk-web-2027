import type { AnalyticsSummary } from "./analytics";
import type { Database, Lead, Project, Proposal } from "./types";
import { BUDGET_RANGES, FX_TO_NGN, SERVICE_REQUIREMENTS } from "./scoring";

export function toNgn(value: number, currency: "NGN" | "USD" | "GBP") {
  return value * FX_TO_NGN[currency];
}

export function leadMidpoint(lead: Lead): number | null {
  return BUDGET_RANGES[lead.budget.currency].find((range) => range.value === lead.budget.range)?.ngn ?? null;
}

export function leadValue(lead: Lead): number {
  const midpoint = leadMidpoint(lead);
  if (midpoint) return midpoint;
  const requirements = lead.services.map((service) => SERVICE_REQUIREMENTS[service]?.minNgn ?? 250_000);
  return requirements.reduce((sum, value) => sum + value, 0);
}

export function isActiveLead(lead: Lead) {
  return lead.status !== "won" && lead.status !== "lost";
}

export function getExecutiveMetrics(db: Database, analytics?: AnalyticsSummary) {
  const activeLeads = db.leads.filter(isActiveLead);
  const overdueFollowUps = activeLeads.filter((lead) => lead.followUpAt && new Date(lead.followUpAt).getTime() < Date.now());
  const qualified = db.leads.filter((lead) => ["qualified", "proposal"].includes(lead.status));
  const highPriority = activeLeads.filter((lead) => lead.classification === "Priority opportunity");
  const won = db.leads.filter((lead) => lead.status === "won");
  const pipeline = activeLeads.reduce((sum, lead) => sum + leadValue(lead), 0);
  const collected = db.invoices.filter((invoice) => invoice.status === "paid").reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0);
  const outstanding = db.invoices.filter((invoice) => invoice.status !== "paid").reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0);
  const overdue = db.invoices.filter((invoice) => invoice.status === "overdue").reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0);
  const recurring = db.clients.reduce((sum, client) => sum + toNgn(client.arr, client.currency), 0);
  const activeProjects = db.projects.filter((project) => project.status !== "live" && project.status !== "on-hold").length;
  const pendingProposals = db.proposals.filter((proposal) => ["draft", "pending-approval", "sent"].includes(proposal.status)).length;
  const conversion = db.leads.length === 0 ? 0 : Math.round((won.length / db.leads.length) * 100);

  return {
    totalEnquiries: db.leads.length,
    qualifiedLeads: qualified.length,
    highPriority: highPriority.length,
    pipeline,
    wonContracts: won.length,
    collected,
    activeProjects,
    pendingProposals,
    recurring,
    overdueFollowUps: overdueFollowUps.length,
    outstanding,
    overdue,
    conversion,
    activeLeads: activeLeads.length,
    avgScore: activeLeads.length ? Math.round(activeLeads.reduce((sum, lead) => sum + lead.score, 0) / activeLeads.length) : 0,
    sessions: analytics?.sessions ?? 0,
    assessmentCompletes: analytics?.assessmentCompletes ?? 0,
    analyticsConversion: analytics?.conversionRate ?? 0,
  };
}

export function pipelineStages(db: Database) {
  const stages = [
    { key: "new", label: "New", color: "#6b93ff" },
    { key: "contacted", label: "Contacted", color: "#55c9ff" },
    { key: "qualified", label: "Qualified", color: "#9a7bff" },
    { key: "proposal", label: "Proposal", color: "#f5b85a" },
    { key: "won", label: "Won", color: "#48dda4" },
  ];
  return stages.map((stage) => {
    const leads = db.leads.filter((lead) => lead.status === stage.key);
    return { ...stage, count: leads.length, value: leads.reduce((sum, lead) => sum + leadValue(lead), 0) };
  });
}

export function projectHealth(project: Project) {
  const overdue = new Date(project.dueDate).getTime() < Date.now() && project.status !== "live";
  const highRisks = project.risks.filter((risk) => risk.severity === "high").length;
  if (overdue || highRisks > 0) return "at-risk" as const;
  if (project.progress < 35 && project.status !== "live") return "attention" as const;
  return "healthy" as const;
}

export function financeSummary(db: Database) {
  const paid = db.invoices.filter((invoice) => invoice.status === "paid");
  const pending = db.invoices.filter((invoice) => invoice.status === "pending");
  const overdue = db.invoices.filter((invoice) => invoice.status === "overdue");
  const expenses = db.expenses.reduce((sum, expense) => sum + toNgn(expense.amount, expense.currency), 0);
  const collected = paid.reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0);
  const expected = [...pending, ...overdue].reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0);
  const mrr = db.clients.reduce((sum, client) => sum + toNgn(client.arr, client.currency), 0) / 12;
  return {
    collected,
    expected,
    overdue: overdue.reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0),
    expenses,
    mrr,
    net: collected - expenses,
    margin: collected > 0 ? Math.round(((collected - expenses) / collected) * 100) : 0,
  };
}

export function proposalValueNgn(proposal: Proposal) {
  return toNgn(proposal.amount, proposal.currency);
}

export function aiPriorityInsights(db: Database) {
  const insights: { tone: "danger" | "warning" | "info" | "success"; title: string; detail: string; leadId?: string }[] = [];
  const activeLeads = db.leads.filter(isActiveLead);
  const overdue = activeLeads.filter((lead) => lead.followUpAt && new Date(lead.followUpAt).getTime() < Date.now());
  if (overdue.length) {
    insights.push({
      tone: "danger",
      title: `${overdue.length} follow-up${overdue.length === 1 ? "" : "s"} overdue`,
      detail: `${overdue.slice(0, 2).map((lead) => lead.contact.company || lead.contact.name).join(", ")} need a response to keep the opportunity warm.`,
      leadId: overdue[0].id,
    });
  }
  const priorityUnread = activeLeads.filter((lead) => lead.classification === "Priority opportunity" && lead.status === "new");
  if (priorityUnread.length) {
    insights.push({
      tone: "info",
      title: `${priorityUnread.length} priority enquir${priorityUnread.length === 1 ? "y" : "ies"} awaiting first contact`,
      detail: "High scores with no owner response. Assign and make first contact before the interest cools.",
      leadId: priorityUnread[0].id,
    });
  }
  const missingBudget = activeLeads.filter((lead) => lead.budget.range === "not-sure");
  if (missingBudget.length) {
    insights.push({
      tone: "warning",
      title: "Budget not established",
      detail: `${missingBudget.length} active enquir${missingBudget.length === 1 ? "y has" : "ies have"} no indicative budget. Discovery should establish the commercial constraint before scoping.`,
      leadId: missingBudget[0].id,
    });
  }
  const noFollowUp = activeLeads.filter((lead) => !lead.followUpAt);
  if (noFollowUp.length) {
    insights.push({
      tone: "warning",
      title: "Active leads without a next action",
      detail: `${noFollowUp.length} enquir${noFollowUp.length === 1 ? "y has" : "ies have"} no scheduled follow-up. A clear next action reduces pipeline leakage.`,
      leadId: noFollowUp[0].id,
    });
  }
  const agentDisabled = db.agents.find((agent) => agent.id === "lead-intelligence" && !agent.enabled);
  if (agentDisabled) insights.push({ tone: "warning", title: "Lead Intelligence is disabled", detail: "New assessments will not receive an assisted report until the agent is enabled in Settings." });
  if (!db.settings.aiProviderConfigured) {
    insights.push({ tone: "info", title: "AI provider not configured", detail: "Lead scoring uses the transparent local rule engine. Narrative generation requires a server-side provider key." });
  }
  const highRecurring = activeLeads.filter((lead) => lead.assessment.recurringPotential === "High");
  if (highRecurring.length) {
    insights.push({ tone: "success", title: `${highRecurring.length} long-term service signal${highRecurring.length === 1 ? "" : "s"}`, detail: "These opportunities show potential for managed support or phased expansion after the first delivery." });
  }
  return insights.slice(0, 5);
}

export function managementReport(db: Database, analytics: AnalyticsSummary, finance: ReturnType<typeof financeSummary>) {
  const exec = getExecutiveMetrics(db, analytics);
  const priorities = aiPriorityInsights(db);
  return {
    generatedAt: new Date().toISOString(),
    summary: `The active pipeline contains ${exec.activeLeads} live enquiries with an estimated value of ₦${Math.round(exec.pipeline).toLocaleString()}. ${exec.highPriority} are classified as priority opportunities and ${exec.overdueFollowUps} follow-up${exec.overdueFollowUps === 1 ? " is" : "s are"} overdue.`,
    sections: [
      { title: "Growth", body: `${exec.totalEnquiries} total enquiries, ${exec.qualifiedLeads} qualified, ${exec.wonContracts} won. Lead conversion is ${exec.conversion}%. The average score across active enquiries is ${exec.avgScore}/100. ${exec.assessmentCompletes} project assessments were completed in the analytics period.` },
      { title: "Delivery", body: `${exec.activeProjects} projects are active across discovery, design, build, QA and launch. ${db.tasks.filter((task) => task.status !== "done").length} open tasks and ${db.supportRequests.filter((request) => request.status !== "resolved").length} unresolved support requests require attention.` },
      { title: "Finance", body: `₦${Math.round(finance.collected).toLocaleString()} has been collected against ₦${Math.round(finance.expected).toLocaleString()} pending or overdue. Recurring client revenue is ₦${Math.round(exec.recurring).toLocaleString()} annualised. Recorded expenses are ₦${Math.round(finance.expenses).toLocaleString()}.` },
      { title: "Risk and attention", body: priorities.map((item) => item.title).join("; ") || "No automated risk signals are currently active. Continue manual review." },
    ],
    priorities,
    exec,
    finance,
  };
}
