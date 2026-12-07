import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConciergeConversation } from "../src/lib/types";
import { CONCIERGE_DEFAULT_CONFIG, buildSeedKnowledge } from "../src/lib/concierge/knowledge";
import {
  detectIntent,
  detectServices,
  generateConciergeReply,
  retrieveKnowledge,
  teamAvailability,
} from "../src/lib/concierge/engine";

const knowledge = buildSeedKnowledge();
const config = CONCIERGE_DEFAULT_CONFIG;

function conversation(userMessages: string[], page = "/"): ConciergeConversation {
  return {
    id: "cc_test",
    sessionId: "sess_test",
    visitorRef: "Visitor TEST",
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    page,
    status: "active",
    facts: { page },
    messages: [
      {
        id: "greeting",
        role: "assistant",
        content: "Welcome.",
        at: new Date().toISOString(),
        intent: "greeting",
      },
      ...userMessages.map((content, index) => ({
        id: `u${index}`,
        role: "user" as const,
        content,
        at: new Date().toISOString(),
      })),
    ],
    feedback: null,
    unanswered: false,
    provider: "grounded-local" as const,
  };
}

describe("AI Concierge intent and retrieval", () => {
  it("understands a supermarket business description as a custom software opportunity", () => {
    expect(detectIntent("I need software for my supermarket")).toBe("recommendation");
    expect(detectServices("I need software for my supermarket")).toContain("custom-software");
    const reply = generateConciergeReply({
      message: "I need software for my supermarket",
      conversation: conversation(["I need software for my supermarket"]),
      knowledge,
      config,
      page: "/",
    });
    expect(reply.content).toMatch(/Custom Software Engineering/i);
    expect(reply.content).toMatch(/starting|₦/i);
    expect(reply.sources.length).toBeGreaterThan(0);
  });

  it("answers website pricing from the approved pricing entries only", () => {
    const reply = generateConciergeReply({
      message: "How much does a website cost?",
      conversation: conversation(["How much does a website cost?"]),
      knowledge,
      config,
      page: "/pricing",
    });
    expect(reply.intent).toBe("pricing");
    expect(reply.content).toContain("250,000");
    expect(reply.content).toMatch(/starting point|starting price/i);
    expect(reply.content).toMatch(/final quote|final quotation/i);
    expect(reply.content).not.toMatch(/unlimited/i);
  });

  it("routes a human request to a handover without claiming availability", () => {
    const reply = generateConciergeReply({
      message: "I need to speak to a human about an enterprise procurement process",
      conversation: conversation(["I need to speak to a human about an enterprise procurement process"]),
      knowledge,
      config,
      page: "/pricing",
    });
    expect(reply.intent).toBe("human");
    expect(reply.action).toBe("human-handover");
    expect(reply.content).toMatch(/cannot confirm/i);
  });

  it("identifies existing-client support and offers a support form", () => {
    const reply = generateConciergeReply({
      message: "I am an existing client and my portal is not working",
      conversation: conversation(["I am an existing client and my portal is not working"]),
      knowledge,
      config,
      page: "/contact",
    });
    expect(reply.intent).toBe("support");
    expect(reply.action).toBe("support");
    expect(reply.content).toMatch(/private project|verify|not disclose/i);
  });

  it("answers international questions from the approved FAQ", () => {
    const reply = generateConciergeReply({
      message: "Do you work with international clients?",
      conversation: conversation(["Do you work with international clients?"]),
      knowledge,
      config,
      page: "/",
    });
    expect(reply.intent).toBe("international");
    expect(reply.content).toMatch(/USD/i);
    expect(reply.sources.some((source) => /international/i.test(source.title))).toBe(true);
  });

  it("falls back honestly and flags an unknown question", () => {
    const reply = generateConciergeReply({
      message: "Can you repair my car engine?",
      conversation: conversation(["Can you repair my car engine?"]),
      knowledge,
      config,
      page: "/",
    });
    expect(reply.lowConfidence).toBe(true);
    expect(reply.content).toMatch(/do not guess|approved knowledge base/i);
    expect(reply.action).toBe("human-handover");
  });

  it("uses page context in suggested starting questions", () => {
    const reply = generateConciergeReply({
      message: "What can you do?",
      conversation: conversation(["What can you do?"]),
      knowledge,
      config,
      page: "/services/ai-automation",
    });
    expect(reply.intent === "service-discovery" || reply.intent === "ai" || reply.intent === "recommendation").toBe(true);
  });

  it("retrieves active knowledge and excludes disabled entries", () => {
    const hits = retrieveKnowledge("artificial intelligence assistant", knowledge, "/services/ai-automation");
    expect(hits[0].entry.title).toMatch(/AI/i);
    const disabled = knowledge.map((entry) => entry.id === "kb_service_ai-automation" ? { ...entry, active: false } : entry);
    const after = retrieveKnowledge("AI automation assistant", disabled, "/services/ai-automation");
    expect(after.some((hit) => hit.entry.id === "kb_service_ai-automation")).toBe(false);
  });

  it("respects configured business hours without pretending humans are online", () => {
    const sunday = new Date("2026-12-06T12:00:00.000Z");
    const result = teamAvailability(config, sunday);
    expect(result.online).toBe(false);
    expect(result.label).toMatch(/offline|outside/i);
  });
});

async function loadStore() {
  return import("../src/lib/store");
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});

describe("AI Concierge data flow", () => {
  it("creates a conversation, captures a lead and links the transcript", async () => {
    const store = await loadStore();
    const conv = store.ensureConciergeConversation("sess_test", "Visitor TEST", "/");
    expect(conv.messages[0].role).toBe("assistant");
    store.appendConciergeMessage(conv.id, { role: "user", content: "I need software for my supermarket" });
    store.updateConciergeFacts(conv.id, { industry: "retail-ecommerce", services: ["custom-software"], challenge: "Stock visibility across two shops and a warehouse." });
    const result = store.captureConciergeLead(conv.id, {
      name: "Concierge Buyer",
      email: "buyer@example.com",
      phone: "+234 800 000 0000",
      whatsapp: "",
      company: "FreshMart",
      country: "Nigeria",
      industry: "retail-ecommerce",
      budget: "1.5m-3m",
      currency: "NGN",
      timeline: "Within 1–2 months",
      meetingPreference: "Video meeting",
      preferredTime: "",
      notes: "We reconcile stock manually across two shops and a warehouse.",
      consent: true,
    });
    expect(result.ok).toBe(true);
    expect(result.lead?.source).toBe("TK AI Concierge");
    expect(result.lead?.score).toBeGreaterThan(0);
    const linked = store.getDbSnapshot().conversations.find((item) => item.id === conv.id);
    expect(linked?.leadId).toBe(result.lead?.id);
    expect(linked?.status).toBe("lead-captured");
    expect(linked?.summary).toContain("FreshMart");
    expect(store.getDbSnapshot().tasks.some((task) => task.title.includes("FreshMart"))).toBe(true);

    const again = store.captureConciergeLead(conv.id, {
      name: "Concierge Buyer", email: "buyer@example.com", phone: "", whatsapp: "", company: "FreshMart", country: "Nigeria",
      industry: "retail-ecommerce", budget: "1.5m-3m", currency: "NGN", timeline: "Within 1–2 months", meetingPreference: "Video meeting",
      preferredTime: "", notes: "", consent: true,
    });
    expect(again.duplicate).toBe(true);
    expect(store.getDbSnapshot().leads.filter((lead) => lead.contact.email === "buyer@example.com")).toHaveLength(1);
  });

  it("creates a support request and a pending handover for an existing client", async () => {
    const store = await loadStore();
    const conv = store.ensureConciergeConversation("sess_support", "Visitor SUPPORT", "/contact");
    const result = store.captureConciergeSupport(conv.id, {
      name: "Support Tester",
      email: "support@example.com",
      company: "Existing Client",
      ticketRef: "TK-123",
      subject: "Cannot download receipt",
      description: "A guardian cannot download a term receipt from the portal.",
      priority: "medium",
      consent: true,
    });
    expect(result.ok).toBe(true);
    expect(store.getDbSnapshot().supportRequests.some((request) => request.id === result.reference)).toBe(true);
    expect(store.getDbSnapshot().handovers.some((handover) => handover.conversationId === conv.id && handover.department === "support")).toBe(true);
  });

  it("creates a human handover and a linked sales lead when consent is given", async () => {
    const store = await loadStore();
    const conv = store.ensureConciergeConversation("sess_human", "Visitor HUMAN", "/services/technology-consultancy");
    const result = store.captureConciergeHandover(conv.id, {
      reason: "Enterprise procurement and independent assessment",
      urgency: "urgent",
      department: "sales",
      name: "Enterprise Buyer",
      email: "enterprise@example.com",
      phone: "+234 800 111 2222",
      company: "Enterprise Co",
      notes: "Board decision expected this quarter.",
      consent: true,
    });
    expect(result.ok).toBe(true);
    const db = store.getDbSnapshot();
    const handover = db.handovers.find((item) => item.id === result.handover?.id);
    expect(handover?.status).toBe("pending");
    expect(handover?.department).toBe("sales");
    const linked = db.conversations.find((item) => item.id === conv.id);
    expect(linked?.status).toBe("handover");
    expect(linked?.leadId).toBeTruthy();
    expect(db.leads.some((lead) => lead.contact.email === "enterprise@example.com")).toBe(true);
  });

  it("restricts Concierge configuration to the concierge permission", async () => {
    const store = await loadStore();
    await store.signIn("analyst@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    expect(() => store.updateConciergeConfig({ enabled: false })).toThrow(/permission/i);
    store.signOut();
    await store.signIn("admin@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    store.updateConciergeConfig({ greetingDelaySeconds: 6 });
    expect(store.getConciergeConfig().greetingDelaySeconds).toBe(6);
    expect(store.getDbSnapshot().audit.some((entry) => entry.action === "concierge.config_updated")).toBe(true);
  });

  it("requires explicit consent before creating a lead", async () => {
    const store = await loadStore();
    const conv = store.ensureConciergeConversation("sess_consent", "Visitor CONSENT", "/");
    const result = store.captureConciergeLead(conv.id, {
      name: "No Consent", email: "no@example.com", phone: "", whatsapp: "", company: "No Consent Ltd", country: "Nigeria",
      industry: "Other", budget: "not-sure", currency: "NGN", timeline: "Not sure yet", meetingPreference: "Email",
      preferredTime: "", notes: "", consent: false,
    });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/consent/i);
  });

  it("keeps admin knowledge changes versioned and audited", async () => {
    const store = await loadStore();
    await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    const created = store.saveKnowledgeEntry({
      type: "faq",
      title: "Test approved entry",
      summary: "A verified test answer.",
      content: "This is an approved knowledge entry for testing retrieval.",
      keywords: ["test", "approved"],
      url: "",
      active: true,
    });
    expect(created.version).toBe(1);
    const updated = store.saveKnowledgeEntry({
      id: created.id,
      type: "faq",
      title: "Test approved entry updated",
      summary: "A verified test answer.",
      content: "This is an approved knowledge entry for testing retrieval.",
      keywords: ["test", "approved"],
      url: "",
      active: true,
    });
    expect(updated.version).toBe(2);
    expect(store.getDbSnapshot().audit.some((entry) => entry.action === "concierge.knowledge_updated")).toBe(true);
  });
});
