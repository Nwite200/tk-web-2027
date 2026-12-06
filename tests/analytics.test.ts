import { describe, expect, it } from "vitest";
import { summariseAnalytics, type AnalyticsEvent, type AnalyticsSession } from "../src/lib/analytics";

function session(id: string, startedAt: string, overrides: Partial<AnalyticsSession> = {}): AnalyticsSession {
  return {
    id,
    startedAt,
    lastSeenAt: startedAt,
    landingPage: "/",
    referrer: "google.com",
    source: "Google",
    medium: "organic",
    campaign: "",
    device: "Mobile",
    browser: "Chrome",
    os: "Android",
    screen: "390x844",
    region: "Africa/Lagos (approx.)",
    ...overrides,
  };
}

function event(id: string, sessionId: string, type: AnalyticsEvent["type"], ts: string, path = "/"): AnalyticsEvent {
  return { id, sessionId, type, name: type, path, ts };
}

describe("privacy-conscious analytics summary", () => {
  const now = new Date();
  const today = now.toISOString();
  const yesterday = new Date(now.getTime() - 86_400_000).toISOString();
  const old = new Date(now.getTime() - 60 * 86_400_000).toISOString();

  const data = {
    sessions: [
      session("s1", today, { campaign: "ai-2027" }),
      session("s2", yesterday, { source: "LinkedIn", device: "Desktop", region: "Europe/London (approx.)" }),
      session("s3", old),
    ],
    events: [
      event("e1", "s1", "page_view", today),
      event("e2", "s1", "page_view", today, "/services"),
      event("e3", "s1", "cta_click", today),
      event("e4", "s1", "assessment_start", today, "/start-project"),
      event("e5", "s1", "assessment_complete", today, "/start-project"),
      event("e6", "s2", "page_view", yesterday, "/pricing"),
      event("e7", "s3", "page_view", old, "/old"),
    ],
  };

  it("filters records outside the requested window", () => {
    const summary = summariseAnalytics(data, 30);
    expect(summary.sessions).toBe(2);
    expect(summary.pageViews).toBe(3);
    expect(summary.topPages.some((page) => page.path === "/old")).toBe(false);
  });

  it("computes the assessment funnel and completion rate", () => {
    const summary = summariseAnalytics(data, 30);
    expect(summary.ctaClicks).toBe(1);
    expect(summary.assessmentStarts).toBe(1);
    expect(summary.assessmentCompletes).toBe(1);
    expect(summary.conversionRate).toBe(100);
  });

  it("groups acquisition, device and campaign attribution without personal identifiers", () => {
    const summary = summariseAnalytics(data, 30);
    expect(summary.sources.map((source) => source.source)).toContain("Google");
    expect(summary.devices.find((device) => device.device === "Desktop")?.sessions).toBe(1);
    expect(summary.campaigns[0].campaign).toBe("ai-2027");
    expect(JSON.stringify(summary)).not.toMatch(/email|phone|@/i);
  });

  it("returns a zero-safe summary when there is no data", () => {
    const summary = summariseAnalytics({ sessions: [], events: [] }, 30);
    expect(summary.sessions).toBe(0);
    expect(summary.conversionRate).toBe(0);
    expect(summary.avgPages).toBe(0);
    expect(summary.daily).toHaveLength(30);
  });
});
