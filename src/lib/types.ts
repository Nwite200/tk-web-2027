export type Currency = "NGN" | "USD" | "GBP";

export type LeadStatus = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";

export type LeadClassification = "Priority opportunity" | "Qualified opportunity" | "Nurture" | "Early-stage enquiry";

export type Role = "owner" | "admin" | "analyst" | "viewer";

export type Permission =
  | "leads:read"
  | "leads:write"
  | "clients:read"
  | "clients:write"
  | "projects:read"
  | "projects:write"
  | "proposals:read"
  | "proposals:write"
  | "finance:read"
  | "finance:write"
  | "team:manage"
  | "settings:manage"
  | "ai:run"
  | "ai:approve"
  | "concierge:manage"
  | "analytics:read";

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  passwordSalt: string;
  mfaEnabled: boolean;
  mfaSecret?: string;
  lastActiveAt: string;
  status: "active" | "invited" | "suspended";
}

export interface AuthSession {
  userId: string;
  role: Role;
  token: string;
  expiresAt: number;
  mfaVerified: boolean;
}

export interface ContactDetails {
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  website: string;
}

export interface BusinessDetails {
  industry: string;
  size: string;
  stage: string;
  systems: string;
}

export interface ChallengeDetails {
  problem: string;
  currentProcess: string;
  notWorking: string;
  success: string;
}

export interface BudgetDetails {
  range: string;
  currency: Currency;
  start: string;
  delivery: string;
}

export interface MeetingDetails {
  preference: "WhatsApp" | "Phone call" | "Video meeting" | "Email";
  notes: string;
}

export interface ScoreDimension {
  key: string;
  label: string;
  weight: number;
  score: number;
  reason: string;
}

export interface AiAssessment {
  score: number;
  classification: LeadClassification;
  summary: string;
  dimensions: ScoreDimension[];
  missing: string[];
  questions: string[];
  nextSteps: string[];
  recurringPotential: "High" | "Medium" | "Low";
  technicalComplexity: "Standard" | "Moderate" | "High";
  urgency: "Immediate" | "Near-term" | "Exploratory";
  generatedBy: "rule-engine" | "ai-provider";
  generatedAt: string;
  model?: string;
}

export interface Lead {
  id: string;
  ref: string;
  createdAt: string;
  updatedAt: string;
  contact: ContactDetails;
  business: BusinessDetails;
  services: string[];
  challenge: ChallengeDetails;
  budget: BudgetDetails;
  meeting: MeetingDetails;
  status: LeadStatus;
  owner: string;
  source: string;
  score: number;
  classification: LeadClassification;
  assessment: AiAssessment;
  tags: string[];
  followUpAt?: string;
  notes: LeadNote[];
  consent: boolean;
  demo?: boolean;
}

export interface LeadNote {
  id: string;
  createdAt: string;
  author: string;
  body: string;
  kind: "note" | "status" | "ai" | "outreach";
}

export interface Client {
  id: string;
  name: string;
  industry: string;
  country: string;
  contactName: string;
  contactEmail: string;
  status: "active" | "onboarding" | "dormant";
  since: string;
  arr: number;
  currency: Currency;
  health: number;
  demo?: boolean;
}

export interface Project {
  id: string;
  name: string;
  clientId: string;
  status: "discovery" | "design" | "build" | "qa" | "launch" | "live" | "on-hold";
  progress: number;
  value: number;
  currency: Currency;
  startDate: string;
  dueDate: string;
  lead: string;
  summary: string;
  milestones: { title: string; done: boolean; due: string }[];
  risks: { title: string; severity: "low" | "medium" | "high"; mitigation: string }[];
  demo?: boolean;
}

export interface Task {
  id: string;
  title: string;
  projectId?: string;
  assignee: string;
  priority: "low" | "medium" | "high";
  status: "todo" | "in-progress" | "review" | "done";
  due: string;
  demo?: boolean;
}

export interface Proposal {
  id: string;
  ref: string;
  leadId?: string;
  clientId?: string;
  title: string;
  amount: number;
  currency: Currency;
  status: "draft" | "pending-approval" | "approved" | "sent" | "accepted" | "declined";
  createdAt: string;
  validUntil: string;
  scope: string[];
  preparedBy: string;
  approval?: { approvedBy: string; approvedAt: string; note: string };
  demo?: boolean;
}

export interface SupportRequest {
  id: string;
  clientId: string;
  subject: string;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "in-progress" | "resolved";
  createdAt: string;
  assignee: string;
  sla: string;
  demo?: boolean;
}

export interface Invoice {
  id: string;
  ref: string;
  clientId: string;
  amount: number;
  currency: Currency;
  status: "paid" | "pending" | "overdue";
  issued: string;
  due: string;
  demo?: boolean;
}

export interface Expense {
  id: string;
  label: string;
  amount: number;
  currency: Currency;
  month: string;
  category: string;
  demo?: boolean;
}

export interface Campaign {
  id: string;
  name: string;
  channel: string;
  status: "live" | "scheduled" | "completed" | "draft";
  budget: number;
  spend: number;
  leads: number;
  conversions: number;
  start: string;
  end: string;
  demo?: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  accessRole: Role;
  focus: string;
  status: "active" | "invited";
  demo?: boolean;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  kind: "lead" | "project" | "proposal" | "finance" | "ai" | "auth" | "system" | "support";
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  meta?: string;
}

export interface Approval {
  id: string;
  createdAt: string;
  type: "proposal" | "message" | "pricing" | "publish";
  title: string;
  requestedBy: string;
  detail: string;
  status: "pending" | "approved" | "rejected";
  leadId?: string;
  proposalId?: string;
  payload?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export type AgentId =
  | "lead-intelligence"
  | "business-development"
  | "proposal-assistant"
  | "project-intelligence"
  | "management-intelligence"
  | "content-assistant";

export interface AgentConfig {
  id: AgentId;
  name: string;
  purpose: string;
  enabled: boolean;
  requiresApproval: boolean;
  autonomy: "suggest" | "draft" | "execute-with-approval";
}

export interface AppSettings {
  orgName: string;
  primaryEmail: string;
  phone: string;
  whatsapp: string;
  address: string;
  defaultCurrency: Currency;
  analyticsConsentRequired: boolean;
  retentionDays: number;
  notifyEmail: string;
  mfaRequiredForAdmins: boolean;
  aiProviderConfigured: boolean;
}

export type KnowledgeType = "company" | "service" | "industry" | "pricing" | "faq" | "case-study" | "policy" | "document";

export interface KnowledgeEntry {
  id: string;
  type: KnowledgeType;
  title: string;
  summary: string;
  content: string;
  keywords: string[];
  url?: string;
  active: boolean;
  version: number;
  source: string;
  updatedAt: string;
  updatedBy: string;
  serviceKey?: string;
  industrySlug?: string;
  demo?: boolean;
}

export type ConciergeAction = "lead-capture" | "human-handover" | "support" | "schedule" | null;

export type ConciergeIntent =
  | "greeting"
  | "thanks"
  | "goodbye"
  | "pricing"
  | "service-discovery"
  | "recommendation"
  | "portfolio"
  | "process"
  | "timeline"
  | "payment"
  | "company"
  | "international"
  | "ai"
  | "support"
  | "human"
  | "partnership"
  | "consultation"
  | "existing-client"
  | "smalltalk"
  | "unclear";

export interface ConciergeSource {
  title: string;
  url?: string;
  type: KnowledgeType;
}

export interface ConciergeMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  at: string;
  sources?: ConciergeSource[];
  suggestions?: string[];
  action?: ConciergeAction;
  intent?: ConciergeIntent;
  lowConfidence?: boolean;
}

export interface ConciergeFacts {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  country?: string;
  industry?: string;
  services?: string[];
  challenge?: string;
  currentSystems?: string;
  budget?: string;
  timeline?: string;
  decisionAuthority?: string;
  page?: string;
  meetingPreference?: string;
  preferredTime?: string;
  existingClient?: boolean;
}

export type ConversationStatus = "active" | "lead-captured" | "handover" | "support" | "closed";

export interface ConciergeConversation {
  id: string;
  sessionId: string;
  visitorRef: string;
  startedAt: string;
  updatedAt: string;
  page: string;
  status: ConversationStatus;
  messages: ConciergeMessage[];
  facts: ConciergeFacts;
  leadId?: string;
  handoverId?: string;
  supportRequestId?: string;
  summary?: string;
  score?: number;
  classification?: LeadClassification;
  feedback?: "helpful" | "not-helpful" | null;
  reviewed?: boolean;
  unanswered?: boolean;
  provider: "grounded-local" | "provider";
  demo?: boolean;
}

export type HandoverStatus = "pending" | "in-progress" | "resolved";
export type HandoverDepartment = "sales" | "support" | "billing" | "partnership" | "general";

export interface ConciergeHandover {
  id: string;
  conversationId: string;
  createdAt: string;
  reason: string;
  urgency: "low" | "normal" | "urgent";
  department: HandoverDepartment;
  name: string;
  email: string;
  phone: string;
  summary: string;
  status: HandoverStatus;
  assignedTo?: string;
  resolvedAt?: string;
}

export interface ConciergeConfig {
  enabled: boolean;
  greeting: string;
  greetingDelaySeconds: number;
  businessStart: string;
  businessEnd: string;
  timezone: string;
  businessDays: number[];
  leadCaptureEnabled: boolean;
  handoverEnabled: boolean;
  supportEnabled: boolean;
  schedulingEnabled: boolean;
  calendarConfigured: boolean;
  providerConfigured: boolean;
  providerMode: "grounded-local" | "provider";
  maxMessagesPerConversation: number;
  retentionDays: number;
  showSources: boolean;
  escalationTriggers: string[];
}

export interface Database {
  version: number;
  seededAt: string;
  users: AdminUser[];
  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  proposals: Proposal[];
  supportRequests: SupportRequest[];
  invoices: Invoice[];
  expenses: Expense[];
  campaigns: Campaign[];
  team: TeamMember[];
  activity: ActivityEvent[];
  audit: AuditEntry[];
  approvals: Approval[];
  agents: AgentConfig[];
  settings: AppSettings;
  knowledge: KnowledgeEntry[];
  knowledgeHistory: KnowledgeEntry[];
  conversations: ConciergeConversation[];
  handovers: ConciergeHandover[];
  concierge: ConciergeConfig;
}

export interface AssessmentInput {
  contact: ContactDetails;
  business: BusinessDetails;
  services: string[];
  challenge: ChallengeDetails;
  budget: BudgetDetails;
  meeting: MeetingDetails;
  consent: boolean;
  source?: string;
}
