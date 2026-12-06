import { describe, expect, it } from "vitest";
import type { AssessmentInput } from "../src/lib/types";
import { scoreEnquiry } from "../src/lib/scoring";

export function baseInput(overrides: Partial<AssessmentInput> = {}): AssessmentInput {
  return {
    contact: {
      name: "Ada Test",
      email: "ada@northstar.example",
      phone: "+234 800 123 4567",
      company: "Northstar Logistics",
      country: "Nigeria",
      website: "northstar.example",
    },
    business: {
      industry: "Logistics & Transport",
      size: "51–200 people",
      stage: "Established and growing",
      systems: "Multiple connected systems",
    },
    services: ["custom", "ai"],
    challenge: {
      problem:
        "Our dispatch team copies delivery requests from email and WhatsApp into a shared spreadsheet. Jobs are missed during peak periods and customers call to check status. We need one queue and automated updates.",
      currentProcess:
        "Requests arrive through email and two WhatsApp groups. A coordinator assigns them in a spreadsheet every morning and calls drivers with updates.",
      notWorking:
        "Jobs are missed, customers call for status and we cannot measure on-time delivery. Reporting takes a full day of manual work each week.",
      success:
        "One dispatch queue with automatic notifications, a driver status view and a daily on-time delivery report produced without manual work.",
    },
    budget: {
      range: "3m-7.5m",
      currency: "NGN",
      start: "Within 1–2 months",
      delivery: "Standard phased delivery",
    },
    meeting: { preference: "Video meeting", notes: "" },
    consent: true,
    ...overrides,
  };
}

describe("lead scoring engine", () => {
  it("produces a transparent weighted score within 0–100", () => {
    const result = scoreEnquiry(baseInput());
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.dimensions).toHaveLength(7);
    expect(result.dimensions.reduce((sum, dimension) => sum + dimension.weight, 0)).toBe(100);
    for (const dimension of result.dimensions) {
      expect(dimension.reason.length).toBeGreaterThan(5);
      expect(dimension.score).toBeGreaterThanOrEqual(0);
      expect(dimension.score).toBeLessThanOrEqual(100);
    }
  });

  it("returns a high classification for a clear, well-funded, near-term opportunity", () => {
    const result = scoreEnquiry(baseInput());
    expect(["Priority opportunity", "Qualified opportunity"]).toContain(result.classification);
    expect(result.urgency).toBe("Near-term");
    expect(result.nextSteps.length).toBeGreaterThan(0);
    expect(result.questions.length).toBeGreaterThan(0);
  });

  it("lowers budget alignment when the stated budget is below the selected scope", () => {
    const strong = scoreEnquiry(baseInput());
    const weak = scoreEnquiry(
      baseInput({
        budget: { range: "under-500k", currency: "NGN", start: "Exploring options", delivery: "Flexible / to be agreed" },
      }),
    );
    const strongBudget = strong.dimensions.find((dimension) => dimension.key === "budget")!;
    const weakBudget = weak.dimensions.find((dimension) => dimension.key === "budget")!;
    expect(weakBudget.score).toBeLessThan(strongBudget.score);
    expect(weak.score).toBeLessThan(strong.score);
    expect(weakBudget.reason).toMatch(/below/i);
  });

  it("identifies missing budget and decision authority without rejecting the enquiry", () => {
    const result = scoreEnquiry(
      baseInput({
        budget: { range: "not-sure", currency: "NGN", start: "Exploring options", delivery: "Flexible / to be agreed" },
        challenge: { problem: "We need a website.", currentProcess: "", notWorking: "", success: "" },
      }),
    );
    expect(result.missing.join(" ")).toMatch(/budget/i);
    expect(result.missing.join(" ")).toMatch(/authority|approve/i);
    expect(result.score).toBeLessThan(60);
    expect(["Nurture", "Early-stage enquiry"]).toContain(result.classification);
    expect(result.nextSteps.length).toBeGreaterThan(0);
  });

  it("does not invent revenue or headcount facts", () => {
    const result = scoreEnquiry(baseInput());
    expect(result.summary).not.toMatch(/revenue|turnover|profit/i);
    expect(result.summary).toContain("Northstar Logistics");
    expect(result.summary).toContain("51–200 people");
  });

  it("marks AI scopes as higher complexity and flags the data review next step", () => {
    const result = scoreEnquiry(baseInput());
    expect(result.technicalComplexity).toBe("High");
    expect(result.nextSteps.join(" ")).toMatch(/data availability|permitted sources|human approval/i);
  });
});
