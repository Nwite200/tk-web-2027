import { useSyncExternalStore } from "react";
import type { Database } from "./types";
import { detectBrowser, detectDevice, detectOS, randomId, safeParse, timezoneRegion } from "./utils";

export type ConsentState = "granted" | "denied" | null;

export interface AnalyticsSession {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  landingPage: string;
  referrer: string;
  source: string;
  medium: string;
  campaign: string;
  device: string;
  browser: string;
  os: string;
  screen: string;
  region: string;
  sample?: boolean;
}

export interface AnalyticsEvent {
  id: string;
  sessionId: string;
  type: "page_view" | "cta_click" | "assessment_start" | "assessment_complete" | "event";
  name: string;
  path: string;
  ts: string;
  meta?: Record<string, string | number | boolean>;
  sample?: boolean;
}

interface AnalyticsState {
  sessions: AnalyticsSession[];
  events: AnalyticsEvent[];
}

const CONSENT_KEY = "tk.consent.v1";
const SESSION_KEY = "tk.analytics.session.v1";
const DATA_KEY = "tk.analytics.data.v1";
const RETENTION_KEY = "tk.analytics.retention.v1";
const SAMPLE_KEY = "tk.analytics.sample.v1";

let state: AnalyticsState = load();
const listeners = new Set<() => void>();

function load(): AnalyticsState {
  if (typeof localStorage === "undefined") return { sessions: [], events: [] };
  return safeParse<AnalyticsState>(localStorage.getItem(DATA_KEY), { sessions: [], events: [] });
}

function persist() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
  } catch {
    // Storage may be full or disabled. Tracking must never break the site.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeAnalytics(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAnalytics(): AnalyticsState {
  return useSyncExternalStore(subscribeAnalytics, getAnalyticsSnapshot, getAnalyticsSnapshot);
}

export function getAnalyticsSnapshot(): AnalyticsState {
  return state;
}

export function getConsent(): ConsentState {
  const value = localStorage.getItem(CONSENT_KEY);
  return value === "granted" || value === "denied" ? value : null;
}

export function setConsent(value: "granted" | "denied") {
  localStorage.setItem(CONSENT_KEY, value);
  if (value === "denied") {
    localStorage.removeItem(SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent("tk:consent-changed", { detail: value }));
}

export function getRetentionDays() {
  return Number(localStorage.getItem(RETENTION_KEY) || "180");
}

export function setRetentionDays(days: number) {
  localStorage.setItem(RETENTION_KEY, String(Math.max(30, Math.min(730, days))));
  prune();
  persist();
}

export function clearAnalyticsData() {
  state = { sessions: [], events: [] };
  localStorage.removeItem(SAMPLE_KEY);
  persist();
}

function prune() {
  const cutoff = Date.now() - getRetentionDays() * 86_400_000;
  state.events = state.events.filter((event) => new Date(event.ts).getTime() >= cutoff);
  const activeSessions = new Set(state.events.map((event) => event.sessionId));
  state.sessions = state.sessions.filter((session) => new Date(session.lastSeenAt).getTime() >= cutoff && activeSessions.has(session.id));
}

function parseReferrer(referrer: string) {
  if (!referrer) return { source: "Direct", medium: "none" };
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host.includes("google")) return { source: "Google", medium: "organic" };
    if (host.includes("bing")) return { source: "Bing", medium: "organic" };
    if (host.includes("linkedin")) return { source: "LinkedIn", medium: "social" };
    if (host.includes("instagram")) return { source: "Instagram", medium: "social" };
    if (host.includes("facebook")) return { source: "Facebook", medium: "social" };
    if (host.includes("x.com") || host.includes("twitter")) return { source: "X", medium: "social" };
    return { source: host, medium: "referral" };
  } catch {
    return { source: "Other", medium: "referral" };
  }
}

function getOrCreateSession(): AnalyticsSession {
  const existingId = sessionStorage.getItem(SESSION_KEY);
  if (existingId) {
    const existing = state.sessions.find((s) => s.id === existingId);
    if (existing && Date.now() - new Date(existing.lastSeenAt).getTime() < 30 * 60_000) {
      return existing;
    }
  }

  const params = new URLSearchParams(location.search);
  const referrer = document.referrer;
  const parsed = parseReferrer(referrer);
  const session: AnalyticsSession = {
    id: randomId("s_"),
    startedAt: new Date().toISOString(),
    lastSeenAt: new Date().toISOString(),
    landingPage: location.pathname,
    referrer: referrer ? new URL(referrer).hostname : "",
    source: params.get("utm_source") || parsed.source,
    medium: params.get("utm_medium") || parsed.medium,
    campaign: params.get("utm_campaign") || "",
    device: detectDevice(),
    browser: detectBrowser(),
    os: detectOS(),
    screen: `${window.screen.width}x${window.screen.height}`,
    region: `${timezoneRegion()} (approx.)`,
  };
  sessionStorage.setItem(SESSION_KEY, session.id);
  state.sessions.push(session);
  return session;
}

function addEvent(type: AnalyticsEvent["type"], name: string, path: string, meta?: AnalyticsEvent["meta"]) {
  if (getConsent() !== "granted") return;
  const session = getOrCreateSession();
  session.lastSeenAt = new Date().toISOString();
  state.events.push({
    id: randomId("e_"),
    sessionId: session.id,
    type,
    name,
    path,
    ts: new Date().toISOString(),
    meta,
  });
  if (state.events.length % 25 === 0) prune();
  persist();
}

export function trackPageView(path: string) {
  addEvent("page_view", "Page view", path);
}

export function trackEvent(type: "cta_click" | "assessment_start" | "assessment_complete" | "event", name: string, meta?: AnalyticsEvent["meta"]) {
  addEvent(type, name, location.pathname, meta);
}

export function trackAssessmentStart() {
  trackEvent("assessment_start", "Project assessment started");
}

export function trackAssessmentComplete(ref: string) {
  trackEvent("assessment_complete", "Project assessment completed", { ref });
}

// Deterministic sample data so the analytics console is useful on first run.
// It is clearly labelled in the admin interface and can be cleared in Settings.
export function ensureSampleAnalytics() {
  if (localStorage.getItem(SAMPLE_KEY) === "seeded") return;
  if (state.sessions.some((s) => s.sample)) return;
  const rand = mulberry32(20261206);
  const paths = ["/", "/services", "/pricing", "/work", "/insights", "/services/ai-automation", "/services/custom-software", "/industries/real-estate", "/start-project", "/about"];
  const sources = [
    { source: "Google", medium: "organic", weight: 38 },
    { source: "LinkedIn", medium: "social", weight: 22 },
    { source: "Direct", medium: "none", weight: 26 },
    { source: "Referral", medium: "referral", weight: 14 },
  ];
  const sessions: AnalyticsSession[] = [];
  const events: AnalyticsEvent[] = [];

  for (let i = 0; i < 360; i++) {
    const dayOffset = Math.floor(rand() * 30);
    const date = new Date(Date.now() - dayOffset * 86_400_000 - Math.floor(rand() * 20) * 3_600_000);
    const sourcePool = sources.flatMap((s) => Array.from({ length: s.weight }, () => s));
    const source = sourcePool[Math.floor(rand() * sourcePool.length)];
    const landing = paths[Math.floor(rand() * paths.length)];
    const device = rand() > 0.62 ? "Mobile" : rand() > 0.14 ? "Desktop" : "Tablet";
    const sessionId = `s_sample_${i}`;
    const isLagos = rand() > 0.42;
    const session: AnalyticsSession = {
      id: sessionId,
      startedAt: date.toISOString(),
      lastSeenAt: new Date(date.getTime() + 8 * 60_000).toISOString(),
      landingPage: landing,
      referrer: source.source === "Google" ? "google.com" : source.source === "LinkedIn" ? "linkedin.com" : "",
      source: source.source,
      medium: source.medium,
      campaign: source.source === "LinkedIn" && rand() > 0.5 ? "ai-operations-2027" : "",
      device,
      browser: rand() > 0.3 ? "Chrome" : "Safari",
      os: device === "Mobile" ? (rand() > 0.45 ? "iOS" : "Android") : "macOS",
      screen: device === "Mobile" ? "390x844" : "1440x900",
      region: isLagos ? "Africa/Lagos (approx.)" : rand() > 0.5 ? "Europe/London (approx.)" : "America/New_York (approx.)",
      sample: true,
    };
    sessions.push(session);
    const pageCount = 1 + Math.floor(rand() * 4);
    for (let p = 0; p < pageCount; p++) {
      const pageDate = new Date(date.getTime() + p * (60_000 + rand() * 180_000));
      events.push({
        id: `e_sample_${i}_${p}`,
        sessionId,
        type: "page_view",
        name: "Page view",
        path: p === 0 ? landing : paths[Math.floor(rand() * paths.length)],
        ts: pageDate.toISOString(),
        sample: true,
      });
    }
    if (rand() > 0.66) {
      events.push({
        id: `e_sample_${i}_cta`,
        sessionId,
        type: "cta_click",
        name: rand() > 0.5 ? "Start a project" : "Explore services",
        path: landing,
        ts: new Date(date.getTime() + 3 * 60_000).toISOString(),
        sample: true,
      });
    }
    if (landing === "/start-project" || rand() > 0.88) {
      events.push({ id: `e_sample_${i}_as`, sessionId, type: "assessment_start", name: "Project assessment started", path: "/start-project", ts: new Date(date.getTime() + 2 * 60_000).toISOString(), sample: true });
      if (rand() > 0.42) {
        events.push({ id: `e_sample_${i}_ac`, sessionId, type: "assessment_complete", name: "Project assessment completed", path: "/start-project", ts: new Date(date.getTime() + 7 * 60_000).toISOString(), sample: true });
      }
    }
  }

  state = { sessions, events };
  localStorage.setItem(SAMPLE_KEY, "seeded");
  persist();
}

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface AnalyticsSummary {
  pageViews: number;
  sessions: number;
  ctaClicks: number;
  assessmentStarts: number;
  assessmentCompletes: number;
  conversionRate: number;
  avgPages: number;
  daily: { date: string; views: number; sessions: number }[];
  topPages: { path: string; views: number }[];
  sources: { source: string; sessions: number }[];
  devices: { device: string; sessions: number }[];
  regions: { region: string; sessions: number }[];
  campaigns: { campaign: string; sessions: number; conversions: number }[];
  sampleCount: number;
}

export function summariseAnalytics(data: AnalyticsState, days = 30): AnalyticsSummary {
  const cutoff = Date.now() - days * 86_400_000;
  const events = data.events.filter((e) => new Date(e.ts).getTime() >= cutoff);
  const sessions = data.sessions.filter((s) => new Date(s.startedAt).getTime() >= cutoff);
  const pageViews = events.filter((e) => e.type === "page_view").length;
  const ctaClicks = events.filter((e) => e.type === "cta_click").length;
  const starts = events.filter((e) => e.type === "assessment_start").length;
  const completes = events.filter((e) => e.type === "assessment_complete").length;

  const dailyMap = new Map<string, { views: number; sessions: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const key = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    dailyMap.set(key, { views: 0, sessions: 0 });
  }
  events.forEach((event) => {
    if (event.type !== "page_view") return;
    const key = event.ts.slice(0, 10);
    const row = dailyMap.get(key);
    if (row) row.views += 1;
  });
  sessions.forEach((session) => {
    const key = session.startedAt.slice(0, 10);
    const row = dailyMap.get(key);
    if (row) row.sessions += 1;
  });

  const pageMap = new Map<string, number>();
  events.filter((e) => e.type === "page_view").forEach((e) => pageMap.set(e.path, (pageMap.get(e.path) ?? 0) + 1));
  const sourceMap = new Map<string, number>();
  sessions.forEach((s) => sourceMap.set(s.source, (sourceMap.get(s.source) ?? 0) + 1));
  const deviceMap = new Map<string, number>();
  sessions.forEach((s) => deviceMap.set(s.device, (deviceMap.get(s.device) ?? 0) + 1));
  const regionMap = new Map<string, number>();
  sessions.forEach((s) => regionMap.set(s.region, (regionMap.get(s.region) ?? 0) + 1));
  const campaignMap = new Map<string, { sessions: number; conversions: number }>();
  sessions.filter((s) => s.campaign).forEach((s) => {
    const row = campaignMap.get(s.campaign) ?? { sessions: 0, conversions: 0 };
    row.sessions += 1;
    const completed = events.some((e) => e.sessionId === s.id && e.type === "assessment_complete");
    if (completed) row.conversions += 1;
    campaignMap.set(s.campaign, row);
  });

  return {
    pageViews,
    sessions: sessions.length,
    ctaClicks,
    assessmentStarts: starts,
    assessmentCompletes: completes,
    conversionRate: starts === 0 ? 0 : Math.round((completes / starts) * 100),
    avgPages: sessions.length === 0 ? 0 : Math.round((pageViews / sessions.length) * 10) / 10,
    daily: Array.from(dailyMap, ([date, value]) => ({ date, ...value })),
    topPages: Array.from(pageMap, ([path, views]) => ({ path, views })).sort((a, b) => b.views - a.views).slice(0, 8),
    sources: Array.from(sourceMap, ([source, count]) => ({ source, sessions: count })).sort((a, b) => b.sessions - a.sessions),
    devices: Array.from(deviceMap, ([device, count]) => ({ device, sessions: count })),
    regions: Array.from(regionMap, ([region, count]) => ({ region, sessions: count })).sort((a, b) => b.sessions - a.sessions).slice(0, 6),
    campaigns: Array.from(campaignMap, ([campaign, value]) => ({ campaign, ...value })).sort((a, b) => b.sessions - a.sessions),
    sampleCount: sessions.filter((s) => s.sample).length,
  };
}

export function analyticsForDatabase(_db: Database) {
  return state;
}
