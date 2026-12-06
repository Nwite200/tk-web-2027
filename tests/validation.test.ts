import { describe, expect, it } from "vitest";
import { emptyAssessment, isValidEmail, isValidPhone, isValidUrl, validateAssessment, validateAssessmentStep } from "../src/lib/validation";
import type { AssessmentInput } from "../src/lib/types";

function completeInput(): AssessmentInput {
  return {
    ...emptyAssessment,
    contact: {
      name: "Test User",
      email: "test@company.com",
      phone: "+234 801 234 5678",
      company: "Test Company",
      country: "Nigeria",
      website: "company.com",
    },
    business: { industry: "Retail & E-commerce", size: "11–50 people", stage: "Growing", systems: "Spreadsheets" },
    services: ["website"],
    challenge: {
      problem: "Our team copies enquiries from email into a spreadsheet every morning and we lose track of follow-ups.",
      currentProcess: "Email and a shared spreadsheet.",
      notWorking: "Enquiries are missed and reporting is manual.",
      success: "One enquiry record with owners, reminders and a weekly report.",
    },
    budget: { range: "500k-1.5m", currency: "NGN", start: "Within 1–2 months", delivery: "Standard phased delivery" },
    meeting: { preference: "Video meeting", notes: "" },
    consent: true,
  };
}

describe("assessment validation", () => {
  it("requires core contact fields and a valid email", () => {
    const errors = validateAssessmentStep(1, emptyAssessment);
    expect(errors["contact.name"]).toBeTruthy();
    expect(errors["contact.email"]).toBeTruthy();
    expect(errors["contact.company"]).toBeTruthy();
  });

  it("accepts a complete, valid assessment", () => {
    expect(validateAssessment(completeInput())).toEqual({});
  });

  it("requires at least one service selection", () => {
    const input = completeInput();
    input.services = [];
    expect(validateAssessmentStep(3, input).services).toBeTruthy();
  });

  it("requires a meaningful problem statement", () => {
    const input = completeInput();
    input.challenge.problem = "Too short";
    expect(validateAssessmentStep(4, input)["challenge.problem"]).toBeTruthy();
  });

  it("rejects a budget range from a different currency", () => {
    const input = completeInput();
    input.budget.currency = "USD";
    input.budget.range = "3m-7.5m";
    expect(validateAssessmentStep(5, input)["budget.range"]).toBeTruthy();
  });

  it("requires consent before submission", () => {
    const input = completeInput();
    input.consent = false;
    expect(validateAssessmentStep(6, input).consent).toBeTruthy();
  });

  it("validates email, phone and URL helpers", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
    expect(isValidEmail("invalid@")).toBe(false);
    expect(isValidPhone("08012345678")).toBe(true);
    expect(isValidPhone("12")).toBe(false);
    expect(isValidUrl("")).toBe(true);
    expect(isValidUrl("example.com")).toBe(true);
    expect(isValidUrl("not a url")).toBe(false);
  });
});
