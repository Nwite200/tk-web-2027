import type { ConciergeConversation, ConciergeHandover } from "../types";

export interface ConciergeMetrics {
  conversations: number;
  live: number;
  messages: number;
  userMessages: number;
  leadsCaptured: number;
  handovers: number;
  pendingHandovers: number;
  supportRequests: number;
  unanswered: number;
  reviewed: number;
  helpful: number;
  notHelpful: number;
  avgMessages: number;
  localConversations: number;
  providerConversations: number;
  daily: { date: string; conversations: number; messages: number }[];
  intents: { intent: string; count: number }[];
  leadConversion: number;
}

export function getConciergeMetrics(
  conversations: ConciergeConversation[],
  handovers: ConciergeHandover[],
  days = 30,
): ConciergeMetrics {
  const cutoff = Date.now() - days * 86_400_000;
  const windowed = conversations.filter((conversation) => new Date(conversation.startedAt).getTime() >= cutoff);
  const messages = windowed.reduce((sum, conversation) => sum + conversation.messages.length, 0);
  const userMessages = windowed.reduce((sum, conversation) => sum + conversation.messages.filter((message) => message.role === "user").length, 0);
  const leadIds = new Set(windowed.map((conversation) => conversation.leadId).filter(Boolean));
  const handoverIds = new Set(windowed.map((conversation) => conversation.handoverId).filter(Boolean));
  const supportIds = new Set(windowed.map((conversation) => conversation.supportRequestId).filter(Boolean));
  const dailyMap = new Map<string, { conversations: number; messages: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    dailyMap.set(key, { conversations: 0, messages: 0 });
  }
  windowed.forEach((conversation) => {
    const key = conversation.startedAt.slice(0, 10);
    const row = dailyMap.get(key);
    if (row) {
      row.conversations += 1;
      row.messages += conversation.messages.length;
    }
  });
  const intentMap = new Map<string, number>();
  windowed.forEach((conversation) => {
    conversation.messages.forEach((message) => {
      if (message.intent && message.intent !== "greeting") intentMap.set(message.intent, (intentMap.get(message.intent) ?? 0) + 1);
    });
  });
  const recentHandovers = handovers.filter((handover) => new Date(handover.createdAt).getTime() >= cutoff);
  return {
    conversations: windowed.length,
    live: conversations.filter((conversation) => conversation.status !== "closed" && Date.now() - new Date(conversation.updatedAt).getTime() < 15 * 60_000).length,
    messages,
    userMessages,
    leadsCaptured: leadIds.size,
    handovers: handoverIds.size + recentHandovers.filter((handover) => !handoverIds.has(handover.id)).length,
    pendingHandovers: handovers.filter((handover) => handover.status === "pending").length,
    supportRequests: supportIds.size,
    unanswered: windowed.filter((conversation) => conversation.unanswered).length,
    reviewed: windowed.filter((conversation) => conversation.reviewed).length,
    helpful: windowed.filter((conversation) => conversation.feedback === "helpful").length,
    notHelpful: windowed.filter((conversation) => conversation.feedback === "not-helpful").length,
    avgMessages: windowed.length ? Math.round((messages / windowed.length) * 10) / 10 : 0,
    localConversations: windowed.filter((conversation) => conversation.provider === "grounded-local").length,
    providerConversations: windowed.filter((conversation) => conversation.provider === "provider").length,
    daily: Array.from(dailyMap, ([date, value]) => ({ date, ...value })),
    intents: Array.from(intentMap, ([intent, count]) => ({ intent, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    leadConversion: windowed.length ? Math.round((leadIds.size / windowed.length) * 100) : 0,
  };
}
