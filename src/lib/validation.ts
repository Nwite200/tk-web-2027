import type { AssessmentInput, Currency } from "./types";
import { BUDGET_RANGES } from "./scoring";

export type AssessmentErrors = Record<string, string>;

export const COUNTRIES = [
  "Nigeria",
  "United Kingdom",
  "United States",
  "Canada",
  "Ghana",
  "Kenya",
  "South Africa",
  "United Arab Emirates",
  "Germany",
  "France",
  "Netherlands",
  "Australia",
  "India",
  "Other",
];

export const INDUSTRY_OPTIONS = [
  "Real Estate",
  "Retail & E-commerce",
  "Laundry & Cleaning",
  "Education",
  "Professional Services",
  "Financial Services",
  "Logistics & Transport",
  "Healthcare",
  "Hospitality",
  "Construction",
  "Non-profit",
  "Other",
];

export const BUSINESS_SIZES = ["1–10 people", "11–50 people", "51–200 people", "201–500 people", "500+ people"];

export const BUSINESS_STAGES = ["Idea / pre-launch", "Early stage", "Established and growing", "Scaling", "Enterprise"];

export const SYSTEM_OPTIONS = [
  "None / mostly manual",
  "Spreadsheets",
  "Off-the-shelf software",
  "Custom internal systems",
  "Multiple connected systems",
  "Legacy systems",
  "Not sure",
];

export const SERVICE_OPTIONS = [
  { value: "website", label: "Website" },
  { value: "mobile", label: "Mobile application" },
  { value: "custom", label: "Custom software" },
  { value: "ai", label: "AI automation" },
  { value: "cloud", label: "Cloud engineering" },
  { value: "consultancy", label: "Technology consultancy" },
  { value: "training", label: "Training" },
  { value: "not-sure", label: "Not sure yet" },
];

export const START_OPTIONS = ["Immediately", "Within 1–2 months", "This quarter", "Within 3–6 months", "Exploring options", "Not sure yet"];

export const DELIVERY_OPTIONS = [
  "Standard phased delivery",
  "Accelerated delivery",
  "Flexible / to be agreed",
  "Building a long-term partner relationship",
];

export const MEETING_OPTIONS = ["WhatsApp", "Phone call", "Video meeting", "Email"] as const;

export const STEPS = [
  { id: 1, name: "Contact", hint: "Who we should speak with" },
  { id: 2, name: "Business", hint: "Context about the organisation" },
  { id: 3, name: "Service", hint: "Where you need support" },
  { id: 4, name: "Challenge", hint: "The problem to solve" },
  { id: 5, name: "Budget & timeline", hint: "Commercial expectations" },
  { id: 6, name: "Meeting", hint: "How to continue" },
];

export const emptyAssessment: AssessmentInput = {
  contact: { name: "", email: "", phone: "", company: "", country: "Nigeria", website: "" },
  business: { industry: "", size: "", stage: "", systems: "" },
  services: [],
  challenge: { problem: "", currentProcess: "", notWorking: "", success: "" },
  budget: { range: "", currency: "NGN" as Currency, start: "", delivery: "" },
  meeting: { preference: "Video meeting", notes: "" },
  consent: false,
  source: "website",
};

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidUrl(value: string) {
  if (!value.trim()) return true;
  try {
    new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    return true;
  } catch {
    return false;
  }
}

export function validateAssessmentStep(step: number, input: AssessmentInput): AssessmentErrors {
  const errors: AssessmentErrors = {};
  const c = input.contact;
  const b = input.business;
  const ch = input.challenge;

  if (step === 1) {
    if (!c.name.trim()) errors["contact.name"] = "Enter your full name.";
    else if (c.name.trim().length < 2) errors["contact.name"] = "Enter a valid full name.";
    if (!c.email.trim()) errors["contact.email"] = "Enter your work email.";
    else if (!isValidEmail(c.email)) errors["contact.email"] = "Enter a valid email address.";
    if (!c.phone.trim()) errors["contact.phone"] = "Enter a phone number.";
    else if (!isValidPhone(c.phone)) errors["contact.phone"] = "Enter a valid phone number including country code.";
    if (!c.company.trim()) errors["contact.company"] = "Enter your company or organisation name.";
    if (!c.country) errors["contact.country"] = "Select a country.";
    if (!isValidUrl(c.website)) errors["contact.website"] = "Enter a valid website address.";
  }

  if (step === 2) {
    if (!b.industry) errors["business.industry"] = "Select your industry.";
    if (!b.size) errors["business.size"] = "Select your business size.";
    if (!b.stage) errors["business.stage"] = "Select your business stage.";
    if (!b.systems) errors["business.systems"] = "Tell us what you currently use.";
  }

  if (step === 3) {
    if (input.services.length === 0) errors.services = "Select at least one area, or choose “Not sure yet”.";
  }

  if (step === 4) {
    if (ch.problem.trim().length < 20) errors["challenge.problem"] = "Please provide at least 20 characters so we can understand the problem.";
    if (ch.currentProcess.trim().length < 10) errors["challenge.currentProcess"] = "Describe how this works today (at least 10 characters).";
    if (ch.notWorking.trim().length < 10) errors["challenge.notWorking"] = "Describe what is not working (at least 10 characters).";
    if (ch.success.trim().length < 10) errors["challenge.success"] = "Describe what success would look like.";
  }

  if (step === 5) {
    if (!input.budget.range) errors["budget.range"] = "Select an indicative budget range.";
    if (!BUDGET_RANGES[input.budget.currency].some((r) => r.value === input.budget.range && r.value !== "")) {
      errors["budget.range"] = "Select a budget range for the chosen currency.";
    }
    if (!input.budget.start) errors["budget.start"] = "Select an expected start.";
    if (!input.budget.delivery) errors["budget.delivery"] = "Select a delivery expectation.";
  }

  if (step === 6) {
    if (!input.meeting.preference) errors["meeting.preference"] = "Select a preferred meeting method.";
    if (!input.consent) errors.consent = "Please confirm you agree to be contacted about this enquiry.";
  }

  return errors;
}

export function validateAssessment(input: AssessmentInput): AssessmentErrors {
  return [1, 2, 3, 4, 5, 6].reduce<AssessmentErrors>((all, step) => ({ ...all, ...validateAssessmentStep(step, input) }), {});
}

export function getField(input: AssessmentInput, path: string): unknown {
  return path.split(".").reduce<unknown>((obj, key) => (obj && typeof obj === "object" ? (obj as Record<string, unknown>)[key] : ""), input);
}

export function setField(input: AssessmentInput, path: string, value: unknown): AssessmentInput {
  const clone = structuredClone(input);
  const parts = path.split(".");
  let cursor: Record<string, unknown> = clone as unknown as Record<string, unknown>;
  for (let i = 0; i < parts.length - 1; i++) {
    cursor = cursor[parts[i]] as Record<string, unknown>;
  }
  cursor[parts[parts.length - 1]] = value;
  return clone;
}

export function progressPercent(step: number) {
  return Math.round((step / STEPS.length) * 100);
}

export function duplicateKey(input: AssessmentInput) {
  return `${input.contact.email.trim().toLowerCase()}::${input.challenge.problem.trim().toLowerCase().slice(0, 80)}`;
}
