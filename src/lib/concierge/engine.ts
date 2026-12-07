import type {
  ConciergeAction,
  ConciergeConfig,
  ConciergeConversation,
  ConciergeFacts,
  ConciergeIntent,
  ConciergeSource,
  KnowledgeEntry,
} from "../types";

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "than", "so", "to", "of", "in", "on", "at", "for", "with",
  "about", "is", "are", "was", "were", "be", "been", "being", "am", "do", "does", "did", "can", "could", "would",
  "should", "will", "shall", "may", "might", "must", "i", "me", "my", "we", "our", "you", "your", "it", "its",
  "this", "that", "these", "those", "how", "what", "when", "where", "why", "who", "which", "there", "here",
  "please", "hello", "hi", "hey", "need", "want", "looking", "help", "just", "very", "also", "from", "have", "has",
]);

const SERVICE_PATTERNS: { key: string; pattern: RegExp }[] = [
  { key: "ai-automation", pattern: /\b(ai|a\.i\.|artificial intelligence|agent|agents|chatbot|assistant|automation|automate|workflow|machine learning|llm)\b/i },
  { key: "mobile-applications", pattern: /\b(app|apps|mobile|iphone|android|ios|play store|app store|customer app)\b/i },
  { key: "website-engineering", pattern: /\b(website|web site|site|landing page|web presence|seo|corporate web|online presence|webpage)\b/i },
  { key: "cloud-engineering", pattern: /\b(cloud|hosting|server|infrastructure|integration|api|devops|deployment|scalability)\b/i },
  { key: "enterprise-systems", pattern: /\b(enterprise|erp|multi[- ]branch|multi[- ]location|large organisation|large organization|procurement|approval workflow)\b/i },
  { key: "technology-consultancy", pattern: /\b(consult|consultancy|advis|strategy|roadmap|assessment|audit|due diligence|not sure|don'?t know|don't know|unsure|review our|independent)\b/i },
  { key: "training-advisory", pattern: /\b(training|workshop|teach|upskill|learning|course|enablement)\b/i },
  { key: "managed-services", pattern: /\b(support|maintenance|maintain|managed|care plan|retainer|uptime|monitor)\b/i },
  { key: "enterprise-integration", pattern: /\b(process automation|paperwork|approval|approvals|back office|operations|workflow automation|repetitive)\b/i },
  { key: "custom-software", pattern: /\b(software|system|platform|portal|dashboard|crm|inventory|stock|pos|point of sale|supermarket|super market|school fees|fees|booking|records|database|internal tool|business software|management system)\b/i },
];

const INDUSTRY_PATTERNS: { slug: string; pattern: RegExp }[] = [
  { slug: "real-estate", pattern: /\b(real estate|property|properties|estate|landlord|tenant|letting|realtor|listing|listings)\b/i },
  { slug: "retail-ecommerce", pattern: /\b(retail|retailer|shop|shops|store|stores|supermarket|super market|e-?commerce|ecommerce|inventory|stock|sales channels)\b/i },
  { slug: "laundry-cleaning", pattern: /\b(laundry|cleaning|cleaner|dry cleaning|pickup|delivery service|wash)\b/i },
  { slug: "education", pattern: /\b(school|schools|education|academy|college|university|student|students|guardian|parent portal|learning)\b/i },
  { slug: "professional-services", pattern: /\b(professional services|law firm|lawyer|legal|consultancy|consulting firm|agency|accounting|accountant|advisory)\b/i },
  { slug: "logistics", pattern: /\b(logistics|transport|delivery|fleet|warehouse|dispatch|courier|supply chain)\b/i },
  { slug: "finance", pattern: /\b(finance|financial services|bank|insurance|fintech|loan|lending)\b/i },
  { slug: "healthcare", pattern: /\b(health|healthcare|clinic|hospital|medical|patient|pharmacy)\b/i },
  { slug: "hospitality", pattern: /\b(hotel|hospitality|restaurant|bar|booking|tourism)\b/i },
];

const INTENT_PATTERNS: { intent: ConciergeIntent; pattern: RegExp }[] = [
  { intent: "greeting", pattern: /^(hi|hello|hey|good morning|good afternoon|good evening|start|start again)[!. ]*$/i },
  { intent: "thanks", pattern: /\b(thanks|thank you|appreciate it|that helps|helpful)\b/i },
  { intent: "goodbye", pattern: /\b(bye|goodbye|see you|later|that'?s all|no thanks)\b/i },
  { intent: "human", pattern: /\b(human|real person|representative|someone from|speak to (a )?(person|someone|human)|talk to (a )?(person|someone|human)|call me|contact me|callback|call back)\b/i },
  { intent: "support", pattern: /\b(existing client|already (a )?client|my project|my app|my website|my system|ticket|support issue|not working|broken|bug|complaint|billing|invoice|payment issue|refund|urgent issue|down)\b/i },
  { intent: "partnership", pattern: /\b(partner|partnership|affiliate|reseller|collaborat|joint venture)\b/i },
  { intent: "consultation", pattern: /\b(book|schedule|meeting|appointment|consultation|demo|discovery call|video call|phone call)\b/i },
  { intent: "pricing", pattern: /\b(price|prices|pricing|cost|costs|how much|budget|quote|quotation|fees?|charges?|rate)\b/i },
  { intent: "timeline", pattern: /\b(how long|timeline|duration|weeks?|months?|delivery time|when can|launch date|turnaround)\b/i },
  { intent: "payment", pattern: /\b(payment|pay|deposit|instal?ment|milestone|billing terms|invoice terms)\b/i },
  { intent: "portfolio", pattern: /\b(portfolio|case stud|case studies|examples?|past work|previous work|projects have you|clients have you)\b/i },
  { intent: "process", pattern: /\b(process|how do you work|your approach|steps|discovery process|what happens after)\b/i },
  { intent: "international", pattern: /\b(international|outside nigeria|uk|united kingdom|u\.s\.|usa|united states|canada|ghana|kenya|south africa|europe|overseas|global|gbp|usd|dollar|pound)\b/i },
  { intent: "company", pattern: /\b(who are you|about (tk|you)|where are you based|where are you located|your (location|office|email|phone|whatsapp|contact)|contact (you|details|number)|business hours|opening hours)\b/i },
  { intent: "service-discovery", pattern: /\b(what services|which services|services do you|what do you offer|what can you (do|build)|capabilities|how can you help)\b/i },
];

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9+#.\-'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(" ")
    .map((token) => token.replace(/^[.'-]+|[.'-]+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token))
    .map((token) => {
      if (token.length > 5 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
      if (token.length > 4 && token.endsWith("ing")) return token.slice(0, -3);
      if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
      return token;
    });
}

export function detectIntent(message: string, page = "/"): ConciergeIntent {
  const text = normalizeText(message);
  if (!text) return "unclear";
  for (const item of INTENT_PATTERNS) {
    if (item.pattern.test(text)) {
      // A greeting plus a real request should be treated as the request.
      if (item.intent === "greeting" && text.split(" ").length > 4) continue;
      return item.intent;
    }
  }
  if (SERVICE_PATTERNS.some((item) => item.pattern.test(text))) return page.startsWith("/pricing") ? "pricing" : "recommendation";
  if (INDUSTRY_PATTERNS.some((item) => item.pattern.test(text))) return "recommendation";
  return "unclear";
}

export function detectServices(message: string): string[] {
  const text = normalizeText(message);
  return SERVICE_PATTERNS.filter((item) => item.pattern.test(text)).map((item) => item.key);
}

export function detectIndustry(message: string): string | undefined {
  const text = normalizeText(message);
  return INDUSTRY_PATTERNS.find((item) => item.pattern.test(text))?.slug;
}

export function retrieveKnowledge(
  query: string,
  knowledge: KnowledgeEntry[],
  page = "/",
  limit = 5,
): { entry: KnowledgeEntry; score: number }[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const pageType = page.includes("/pricing")
    ? "pricing"
    : page.includes("/industries")
      ? "industry"
      : page.includes("/services")
        ? "service"
        : page.includes("/work")
          ? "case-study"
          : "";
  const pageSlug = page.split("/").filter(Boolean).pop() ?? "";

  return knowledge
    .filter((entry) => entry.active)
    .map((entry) => {
      const titleTokens = new Set(tokenize(entry.title));
      const keywordTokens = new Set(entry.keywords.flatMap((keyword) => tokenize(keyword)));
      const contentTokens = new Set(tokenize(`${entry.summary} ${entry.content}`));
      let score = 0;
      for (const token of tokens) {
        if (titleTokens.has(token)) score += 5;
        if (keywordTokens.has(token)) score += 3;
        if (contentTokens.has(token)) score += 1;
      }
      if (entry.type === pageType) score += 1.5;
      if (pageSlug && (entry.url ?? "").includes(pageSlug)) score += 4;
      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function toSources(entries: KnowledgeEntry[], config: ConciergeConfig): ConciergeSource[] {
  if (!config.showSources) return [];
  const seen = new Set<string>();
  return entries
    .filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    })
    .slice(0, 3)
    .map((entry) => ({ title: entry.title, url: entry.url, type: entry.type }));
}

function entryByUrl(knowledge: KnowledgeEntry[], url: string): KnowledgeEntry | undefined {
  return knowledge.find((entry) => entry.active && entry.url === url);
}

function serviceEntry(knowledge: KnowledgeEntry[], key: string): KnowledgeEntry | undefined {
  return knowledge.find((entry) => entry.active && entry.serviceKey === key && (entry.type === "service" || entry.type === "pricing"));
}

function pricingEntry(knowledge: KnowledgeEntry[], serviceKey?: string): KnowledgeEntry | undefined {
  return knowledge.find((entry) => entry.active && entry.type === "pricing" && (!serviceKey || entry.serviceKey === serviceKey));
}

function faqEntry(knowledge: KnowledgeEntry[], id: string): KnowledgeEntry | undefined {
  return knowledge.find((entry) => entry.id === id && entry.active);
}

export function pageService(path: string): string | null {
  const match = path.match(/^\/services\/([^/]+)/);
  return match?.[1] ?? null;
}

export function pageIndustry(path: string): string | null {
  const match = path.match(/^\/industries\/([^/]+)/);
  return match?.[1] ?? null;
}

export function titleForServiceKey(key: string): string {
  return key
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function conciergeGreetingForPage(path: string, knowledge: KnowledgeEntry[]): string {
  const service = pageService(path);
  if (service) {
    const entry = entryByUrl(knowledge, `/services/${service}`);
    if (entry) return `Exploring ${entry.title}? I can explain how we approach it, what is included and the published starting point. What would you like to understand?`;
  }
  const industry = pageIndustry(path);
  if (industry) {
    const entry = entryByUrl(knowledge, `/industries/${industry}`);
    if (entry) return `Looking at ${entry.title.toLowerCase()}? I can help translate your operating process into a sensible system. What is the biggest friction in the business today?`;
  }
  if (path === "/pricing") return "Have a question about our starting prices, what is included or how a quotation works? I can help.";
  if (path === "/work") return "Would you like to understand how we approached a similar programme, or what the outcome meant in practice?";
  if (path === "/insights") return "Looking for a practical perspective on AI, software or operations? I can point you to the relevant approved insight.";
  if (path === "/about") return "I can explain how TK works, the markets we serve and where a sensible first conversation would start. What would you like to know?";
  return "Welcome to TK Software Solutions. I am TK AI Concierge, your intelligent technology guide. I can help with services, pricing, industry solutions or connecting you with the team. What would you like to achieve today?";
}

export function suggestedQuestionsForPage(path: string): string[] {
  const service = pageService(path);
  if (service === "ai-automation") return ["How much does an AI assistant cost?", "Can it use our own documents?", "How do you keep AI accurate?", "Talk to the team"];
  if (service) return ["What is included?", "What does it cost?", "How long does it take?", "Talk to the team"];
  const industry = pageIndustry(path);
  if (industry === "retail-ecommerce") return ["We lose track of stock", "Can you connect our online shop?", "What does a retail system cost?", "Talk to the team"];
  if (industry) return ["What do you build for this sector?", "What would a first phase look like?", "See pricing", "Talk to the team"];
  if (path === "/pricing") return ["What does a website cost?", "How do custom quotes work?", "Do you offer payment plans?", "Talk to the team"];
  if (path === "/contact") return ["I have a project enquiry", "I am an existing client", "What happens after contact?"];
  if (path === "/start-project") return ["What happens after I submit?", "How should I prepare?", "Talk to the team"];
  return ["What services do you offer?", "I need a custom system", "How much does a website cost?", "I want to automate my business"];
}

export function teamAvailability(config: ConciergeConfig, date = new Date()): { online: boolean; label: string } {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: config.timezone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const weekday = parts.find((part) => part.type === "weekday")?.value ?? "Mon";
    const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
    const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
    const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const day = dayMap[weekday] ?? 1;
    const [startHour, startMinute] = config.businessStart.split(":").map(Number);
    const [endHour, endMinute] = config.businessEnd.split(":").map(Number);
    const minutes = hour * 60 + minute;
    const online = config.businessDays.includes(day) && minutes >= startHour * 60 + startMinute && minutes < endHour * 60 + endMinute;
    const zone = config.timezone === "Africa/Lagos" ? "WAT" : config.timezone;
    if (online) return { online: true, label: `Team online now · ${config.businessStart}–${config.businessEnd} ${zone}` };
    return { online: false, label: `Team offline · ${config.businessStart}–${config.businessEnd} ${zone}. The AI can still record your request.` };
  } catch {
    return { online: false, label: "Team availability is configured in TK’s admin settings." };
  }
}

function nextQuestion(facts: ConciergeFacts, intent: ConciergeIntent, service?: string): string {
  if (!facts.industry) return "Which industry is the business in?";
  if (!facts.challenge || facts.challenge.length < 30) return "How do you currently handle that process today?";
  if (!facts.budget && (intent === "pricing" || intent === "recommendation")) return "Do you have an indicative budget or timeline in mind?";
  if (!facts.timeline) return "When would you like to start?";
  if (service) return "Would you like the team to review this and suggest a sensible first phase?";
  return "What outcome matters most to the business?";
}

function baseSuggestions(facts: ConciergeFacts): string[] {
  const list = ["See pricing", "How long does it take?", "Talk to the team"];
  if (facts.industry) list.unshift("What would a first phase look like?");
  return list.slice(0, 4);
}

export interface ConciergeReply {
  content: string;
  intent: ConciergeIntent;
  sources: ConciergeSource[];
  suggestions: string[];
  action?: ConciergeAction;
  factsPatch?: Partial<ConciergeFacts>;
  lowConfidence?: boolean;
}

export function generateConciergeReply(input: {
  message: string;
  conversation: ConciergeConversation;
  knowledge: KnowledgeEntry[];
  config: ConciergeConfig;
  page: string;
}): ConciergeReply {
  const { message, conversation, knowledge, config, page } = input;
  const text = normalizeText(message);
  const intent = detectIntent(message, page);
  const detectedServices = detectServices(message);
  const detectedIndustry = detectIndustry(message);
  const pageServiceKey = pageService(page);
  const pageIndustrySlug = pageIndustry(page);
  const facts: ConciergeFacts = {
    ...conversation.facts,
    services: Array.from(new Set([...(conversation.facts.services ?? []), ...detectedServices, ...(pageServiceKey ? [pageServiceKey] : [])])),
    industry: detectedIndustry ?? conversation.facts.industry ?? pageIndustrySlug ?? undefined,
    page,
  };
  if (text.length > 12 && !["greeting", "thanks", "goodbye"].includes(intent)) {
    const addition = message.trim().slice(0, 500);
    const existing = facts.challenge ?? "";
    if (!existing.includes(addition)) facts.challenge = `${existing}${existing ? " " : ""}${addition}`.slice(0, 900);
  }
  const primaryService = detectedServices[0] ?? pageServiceKey ?? undefined;
  const serviceKnowledge = primaryService ? knowledge.find((entry) => entry.active && entry.type === "service" && (entry.url === `/services/${primaryService}` || entry.serviceKey === primaryService)) : undefined;
  const pricingServiceSlug = primaryService === "enterprise-systems" || primaryService === "enterprise-integration" || primaryService === "cloud-engineering"
    ? "custom-software"
    : primaryService === "training-advisory"
      ? undefined
      : primaryService;
  const priceKnowledge = pricingServiceSlug ? pricingEntry(knowledge, pricingServiceSlug) : undefined;
  const availability = teamAvailability(config);
  const suggestions = baseSuggestions(facts);
  const sources: ConciergeSource[] = [];


  // Human and support pathways are checked first because they need escalation, not a sales pitch.
  if (intent === "support") {
    const supportEntry = faqEntry(knowledge, "kb_faq_support");
    return {
      content:
        "I can record this for the TK support team. I cannot verify an account or disclose private project information in this chat, so the team will validate ownership before discussing records.\n\n" +
        (config.supportEnabled
          ? "Use the support form below to share your contact, a short description and any ticket reference. I will create a support request and flag it for a human."
          : "Support capture is currently disabled. Please email hello@tksoftwaresolutions.com with your project name and issue.") +
        `\n\n${availability.label}`,
      intent,
      sources: toSources(supportEntry ? [supportEntry] : [], config),
      suggestions: ["Create a support request", "I need a human", "What are your support plans?"],
      action: config.supportEnabled ? "support" : config.handoverEnabled ? "human-handover" : undefined,
      factsPatch: { ...facts, existingClient: true },
    };
  }

  if (intent === "human" || intent === "partnership") {
    const department = intent === "partnership" ? "partnership" : "general";
    return {
      content:
        (intent === "partnership"
          ? "I can route partnership enquiries to the TK team. I do not have authority to confirm a partnership or its terms."
          : "I can arrange a human handover and pass the conversation context to the TK team. I cannot confirm that a person is available right now.") +
        `\n\n${availability.label}\n\n` +
        (config.handoverEnabled
          ? "Share the best contact details and a short note below. The team will follow up through the channel you choose."
          : "Human handover is currently disabled. Please email hello@tksoftwaresolutions.com and the team will respond during business hours."),
      intent,
      sources: toSources(faqEntry(knowledge, "kb_company_contact") ? [faqEntry(knowledge, "kb_company_contact")!] : [], config),
      suggestions: ["Arrange a callback", "See contact options", "Continue chatting"],
      action: config.handoverEnabled ? "human-handover" : undefined,
      factsPatch: { ...facts, challenge: facts.challenge ?? (intent === "partnership" ? "Partnership enquiry via AI Concierge." : undefined) },
    };
  }

  const escalationTrigger = config.escalationTriggers.find((trigger) => trigger.trim() && text.includes(normalizeText(trigger)));
  if (escalationTrigger && config.handoverEnabled) {
    return {
      content: `I have flagged this for a human handover because it matches the configured escalation trigger “${escalationTrigger}”. I cannot confirm immediate human availability.\n\n${availability.label}\n\nShare the best contact details and context below, and the team can follow up through an appropriate channel.`,
      intent: "human",
      sources: toSources(faqEntry(knowledge, "kb_company_contact") ? [faqEntry(knowledge, "kb_company_contact")!] : [], config),
      suggestions: ["Arrange a callback", "I need urgent help", "Continue chatting"],
      action: "human-handover",
      factsPatch: { ...facts, challenge: facts.challenge ?? `Escalation: ${escalationTrigger}` },
    };
  }

  if (intent === "greeting") {
    return {
      content: `${conciergeGreetingForPage(page, knowledge)}\n\nI answer from TK’s approved knowledge base. If I cannot verify something, I will say so and offer a human handover.`,
      intent,
      sources: [],
      suggestions: suggestedQuestionsForPage(page),
      factsPatch: facts,
    };
  }

  if (intent === "thanks") {
    return {
      content: "You are welcome. If you would like, I can help turn this into a next step, point you to a relevant service page, or arrange a conversation with the team.",
      intent,
      sources: [],
      suggestions: ["Arrange a conversation", "Explore a service", "No thanks"],
      factsPatch: facts,
    };
  }

  if (intent === "goodbye") {
    return {
      content: "Thank you for visiting TK Software Solutions. You can reopen the Concierge whenever you need. For anything urgent, email hello@tksoftwaresolutions.com.",
      intent,
      sources: [],
      suggestions: [],
      factsPatch: facts,
    };
  }

  if (intent === "pricing") {
    const targetPrice = priceKnowledge ?? (primaryService ? pricingEntry(knowledge, primaryService) : undefined);
    const broadEntries = ["website", "custom", "ai", "managed"].map((key) => pricingEntry(knowledge, key));
    const chosen = targetPrice ? [targetPrice] : broadEntries.filter(Boolean) as KnowledgeEntry[];
    if (chosen.length === 0) {
      return {
        content: "I do not have an approved price for that scope in the knowledge base. Pricing depends on the final requirements, so I would rather not guess. I can connect you with the team for a scoped quotation.",
        intent,
        sources: [],
        suggestions: ["Request a quotation", "Talk to the team"],
        action: config.leadCaptureEnabled ? "lead-capture" : undefined,
        factsPatch: facts,
        lowConfidence: true,
      };
    }
    const intro = targetPrice && serviceKnowledge
      ? `For ${serviceKnowledge.title.toLowerCase()}, our approved starting points are: ${targetPrice.summary}`
      : chosen.length === 1
        ? `Our approved starting point is: ${chosen[0].summary}`
        : `Starting points depend on the scope. Approved examples from the TK knowledge base:\n${chosen.map((entry) => `• ${entry.summary}`).join("\n")}`;
    return {
      content:
        `${intro}\n\nThese are starting points, not final quotations. Third-party hosting, licences, payment fees and AI usage are separate unless stated. A final quote follows discovery.\n\n${nextQuestion(facts, intent, primaryService)}`,
      intent,
      sources: toSources([...chosen, ...(serviceKnowledge ? [serviceKnowledge] : [])], config),
      suggestions: targetPrice ? ["What is included?", "Talk to the team", "How long does it take?"] : baseSuggestions(facts),
      action: config.leadCaptureEnabled && (conversation.messages.filter((message) => message.role === "user").length >= 2 || /contact|quote|quotation|proposal|call me/i.test(text)) ? "lead-capture" : undefined,
      factsPatch: facts,
    };
  }

  if (intent === "timeline" || intent === "payment" || intent === "process" || intent === "international") {
    const entryId = intent === "timeline" ? "kb_faq_timeline" : intent === "payment" ? "kb_faq_payment" : intent === "international" ? "kb_faq_international" : "kb_company_principles";
    const entry = faqEntry(knowledge, entryId);
    if (entry) {
      return {
        content: `${entry.summary}\n\n${entry.content.split("\n\n").slice(0, 2).join("\n\n")}\n\n${nextQuestion(facts, intent, primaryService)}`,
        intent,
        sources: toSources([entry], config),
        suggestions: baseSuggestions(facts),
        factsPatch: facts,
      };
    }
  }

  if (intent === "company") {
    const profile = faqEntry(knowledge, "kb_company_profile");
    const contact = faqEntry(knowledge, "kb_company_contact");
    if (profile) {
      return {
        content: `${profile.summary}\n\n${profile.content.split("\n\n")[1] ?? ""}\n\n${availability.label}\n\nWhat would you like to explore: services, pricing or a specific business problem?`,
        intent,
        sources: toSources([profile, ...(contact ? [contact] : [])], config),
        suggestions: ["What services do you offer?", "See pricing", "Talk to the team"],
        factsPatch: facts,
      };
    }
  }

  if (intent === "portfolio") {
    const studies = knowledge.filter((entry) => entry.active && entry.type === "case-study").slice(0, 3);
    const industryEntry = facts.industry ? knowledge.find((entry) => entry.active && entry.type === "industry" && entry.industrySlug === facts.industry) : undefined;
    const studySummary = studies.map((entry) => entry.summary).join(" ") || "The approved portfolio is being reviewed.";
    return {
      content:
        `${studySummary}\n\nThese are representative programmes; client identities are anonymised and each page states the basis of its metrics. TK does not publish unverified testimonials; for a relevant reference, the team will share only approved material during a conversation.` +
        (industryEntry ? `\n\nFor ${industryEntry.title.toLowerCase()}: ${industryEntry.summary}` : "") +
        `\n\n${nextQuestion(facts, intent, primaryService)}`,
      intent,
      sources: toSources([...studies, ...(industryEntry ? [industryEntry] : [])], config),
      suggestions: ["See our work", "Talk to the team", "What services do you offer?"],
      factsPatch: facts,
    };
  }

  if (intent === "consultation") {
    return {
      content:
        "I can record a consultation request for the TK team. I cannot confirm a booking until the scheduling service or a person confirms it." +
        (config.calendarConfigured
          ? " The calendar integration will be checked before confirmation."
          : " Calendar integration is not configured in this environment, so the team will confirm your preferred time manually.") +
        `\n\n${availability.label}\n\nWould you like to share your details and preferred meeting method?`,
      intent,
      sources: toSources(faqEntry(knowledge, "kb_company_contact") ? [faqEntry(knowledge, "kb_company_contact")!] : [], config),
      suggestions: ["Share details", "Continue anonymously", "See contact options"],
      action: config.leadCaptureEnabled ? "lead-capture" : config.handoverEnabled ? "human-handover" : undefined,
      factsPatch: facts,
    };
  }

  if (intent === "service-discovery" && detectedServices.length === 0) {
    const serviceEntries = knowledge.filter((entry) => entry.active && entry.type === "service").slice(0, 6);
    const servicesText = serviceEntries.map((entry) => `• ${entry.title}: ${entry.summary.split(".")[0]}.`).join("\n");
    return {
      content: `TK works across these approved capability areas:\n${servicesText}\n\nThe right starting point depends on the business problem rather than the technology label. Are you mainly looking to improve customer experience, operations, data visibility or AI automation?`,
      intent,
      sources: toSources(serviceEntries, config),
      suggestions: ["Improve operations", "Customer experience", "AI automation", "Talk to the team"],
      factsPatch: facts,
    };
  }

  if (intent === "recommendation" || intent === "service-discovery" || detectedServices.length > 0) {
    if (!serviceKnowledge && facts.industry) {
      const industryEntry = knowledge.find((entry) => entry.active && entry.type === "industry" && entry.industrySlug === facts.industry);
      if (industryEntry) {
        return {
          content: `${industryEntry.summary}\n\nWhether the first move is a customer-facing experience or an internal operating system depends on where the friction is. Are you mainly trying to win more customers, or make the current operation faster and more reliable?`,
          intent,
          sources: toSources([industryEntry], config),
          suggestions: ["Improve customer experience", "Improve internal operations", "Talk to the team"],
          factsPatch: facts,
        };
      }
    }
    if (serviceKnowledge) {
      const industryEntry = facts.industry
        ? knowledge.find((entry) => entry.active && entry.type === "industry" && entry.industrySlug === facts.industry)
        : undefined;
      const alreadyDiscussed = (conversation.facts.services ?? []).some((service) => service === primaryService);
      if (alreadyDiscussed) {
        const contextNote = /stock|inventory|warehouse|shop|store/i.test(text)
          ? "The detail you have added suggests the first conversation should focus on one reliable stock record, clear ownership and the exceptions that currently consume the team's time."
          : "The detail you have added gives the team enough context to move from a generic capability discussion to a focused discovery conversation.";
        return {
          content: `${contextNote}\n\n${nextQuestion(facts, intent, primaryService)}`,
          intent,
          sources: toSources(priceKnowledge ? [serviceKnowledge, priceKnowledge] : [serviceKnowledge], config),
          suggestions: baseSuggestions(facts),
          action: config.leadCaptureEnabled && conversation.messages.filter((message) => message.role === "user").length >= 2 ? "lead-capture" : undefined,
          factsPatch: facts,
        };
      }
      const why = facts.industry
        ? `For a ${industryEntry?.title.replace(/ solutions$/i, "").toLowerCase() ?? facts.industry.replace(/-/g, " ")} business, this is the relevant capability based on what you have described.`
        : "Based on what you have described, this is the closest approved capability.";
      return {
        content:
          `${why}\n\n${serviceKnowledge.title}: ${serviceKnowledge.summary}\n\n` +
          `${(serviceKnowledge.content.split("\n\n").find((part) => part.toLowerCase().startsWith("typical inclusions")) ?? "").split("\n").slice(0, 4).join("\n")}\n\n` +
          (priceKnowledge ? `Published starting point: ${priceKnowledge.summary} Final scope and price follow discovery.\n\n` : "") +
          nextQuestion(facts, intent, primaryService),
        intent,
        sources: toSources([serviceKnowledge, ...(priceKnowledge ? [priceKnowledge] : [])], config),
        suggestions: baseSuggestions(facts),
        action: config.leadCaptureEnabled && conversation.messages.filter((message) => message.role === "user").length >= 2 && facts.challenge && facts.industry ? "lead-capture" : undefined,
        factsPatch: facts,
      };
    }
    return {
      content:
        "I can help translate the business need into a technology direction. A sensible first step is often an independent assessment rather than choosing a tool immediately.\n\nWhat is the biggest bottleneck today: customer acquisition, manual operations, disconnected data, or an ageing system?",
      intent,
      sources: toSources(faqEntry(knowledge, "kb_faq_discovery") ? [faqEntry(knowledge, "kb_faq_discovery")!] : [], config),
      suggestions: ["Manual operations", "Disconnected data", "Customer experience", "I don't know"],
      factsPatch: facts,
    };
  }

  // Grounded retrieval for anything else that resembles an approved topic.
  const found = retrieveKnowledge(message, knowledge, page, 4);
  const relevant = found.filter((item) => item.score >= 5);
  if (relevant.length > 0) {
    const top = relevant[0].entry;
    const summary = top.summary || top.content.split("\n\n")[0];
    return {
      content: `${summary}\n\n${top.type === "faq" || top.type === "company" ? top.content.split("\n\n")[1] ?? "" : ""}\n\n${nextQuestion(facts, intent, primaryService)}`.replace(/\n{3,}/g, "\n\n"),
      intent,
      sources: toSources(relevant.map((item) => item.entry), config),
      suggestions: baseSuggestions(facts),
      factsPatch: facts,
    };
  }

  return {
    content:
      "I want to make sure I do not guess. That is not something I can verify from TK’s approved knowledge base yet. I can either ask the team to follow up, or you can email hello@tksoftwaresolutions.com.\n\nAre you asking about a new project, support for an existing system, or a partnership?",
    intent: "unclear",
    sources: [],
    suggestions: ["New project", "Existing client support", "Partnership", "Talk to the team"],
    action: config.handoverEnabled ? "human-handover" : undefined,
    factsPatch: facts,
    lowConfidence: true,
  };
}

export function summarizeConversation(conversation: ConciergeConversation): string {
  const facts = conversation.facts;
  const lastUser = [...conversation.messages].reverse().find((message) => message.role === "user")?.content;
  return [
    facts.company ? `${facts.company} enquiry.` : "Website visitor enquiry.",
    facts.industry ? `Industry: ${facts.industry}.` : "",
    facts.services?.length ? `Interested in: ${facts.services.join(", ")}.` : "",
    facts.challenge ? `Context: ${facts.challenge.slice(0, 500)}` : lastUser ? `Latest visitor message: ${lastUser.slice(0, 300)}` : "",
    facts.budget ? `Budget: ${facts.budget}.` : "Budget not established.",
    facts.timeline ? `Timeline: ${facts.timeline}.` : "Timeline not established.",
    conversation.unanswered ? "There is information the agent could not verify from the knowledge base." : "",
  ]
    .filter(Boolean)
    .join(" ");
}
