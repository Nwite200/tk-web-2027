import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AssessmentInput } from "../src/lib/types";

function input(email = "founder@example.com", problem = "Our operations team copies requests from email into spreadsheets every day and misses follow-ups."): AssessmentInput {
  return {
    contact: { name: "Test Founder", email, phone: "+234 800 555 0100", company: "Example Works", country: "Nigeria", website: "example.com" },
    business: { industry: "Professional Services", size: "11–50 people", stage: "Established and growing", systems: "Spreadsheets" },
    services: ["custom"],
    challenge: {
      problem,
      currentProcess: "Email and a shared spreadsheet maintained by two people.",
      notWorking: "Requests are missed and managers cannot get a reliable weekly view.",
      success: "One queue with ownership and a reliable weekly report.",
    },
    budget: { range: "1.5m-3m", currency: "NGN", start: "Within 1–2 months", delivery: "Standard phased delivery" },
    meeting: { preference: "Email", notes: "" },
    consent: true,
    source: "Test",
  };
}

async function loadStore() {
  return import("../src/lib/store");
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});

describe("assessment persistence and duplicate protection", () => {
  it("creates a lead that can be retrieved by reference", async () => {
    const store = await loadStore();
    const result = store.submitAssessment(input(), { startedAt: Date.now() - 10_000 });
    expect(result.ok).toBe(true);
    expect(result.reference).toMatch(/^TK-\d{4}-[A-Z0-9]{4}$/);
    const lead = store.findLeadByRef(result.reference!);
    expect(lead).toBeTruthy();
    expect(lead?.contact.company).toBe("Example Works");
    expect(lead?.assessment.dimensions).toHaveLength(7);
  });

  it("blocks an identical submission within the duplicate window", async () => {
    const store = await loadStore();
    const first = store.submitAssessment(input(), { startedAt: Date.now() - 10_000 });
    const second = store.submitAssessment(input(), { startedAt: Date.now() - 10_000 });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.error).toMatch(/already been submitted/i);
  });

  it("rejects a honeypot submission without saving", async () => {
    const store = await loadStore();
    const before = store.getDbSnapshot().leads.length;
    const result = store.submitAssessment(input("bot@example.com"), { honeypot: "spam", startedAt: Date.now() - 10_000 });
    expect(result.ok).toBe(false);
    expect(store.getDbSnapshot().leads.length).toBe(before);
  });

  it("rejects a submission completed suspiciously quickly", async () => {
    const store = await loadStore();
    const result = store.submitAssessment(input("fast@example.com"), { startedAt: Date.now() });
    expect(result.ok).toBe(false);
    expect(result.error).toMatch(/take a moment/i);
  });

  it("rejects invalid assessment data", async () => {
    const store = await loadStore();
    const bad = input("invalid-email");
    bad.contact.email = "not-an-email";
    const result = store.submitAssessment(bad, { startedAt: Date.now() - 10_000 });
    expect(result.ok).toBe(false);
  });

  it("accepts a contact form enquiry as an early-stage lead", async () => {
    const store = await loadStore();
    const result = store.submitContactEnquiry({
      name: "Contact Tester",
      email: "contact@example.org",
      company: "Contact Co",
      country: "United Kingdom",
      topic: "AI and automation",
      message: "We would like to explore an assistant for our approved policy documents and support team.",
      consent: true,
    });
    expect(result.ok).toBe(true);
    expect(store.findLeadByRef(result.reference!)).toBeTruthy();
  });
});

describe("authentication, roles and MFA", () => {
  it("signs in a seeded owner and loads the correct permissions", async () => {
    const store = await loadStore();
    const result = await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    expect(result.ok).toBe(true);
    const user = store.currentUser();
    expect(user?.role).toBe("owner");
    expect(store.can(user?.role, "settings:manage")).toBe(true);
    expect(store.can(user?.role, "finance:write")).toBe(true);
  });

  it("refuses an invalid password", async () => {
    const store = await loadStore();
    const result = await store.signIn("owner@tksoftwaresolutions.com", "wrong-password");
    expect(result.ok).toBe(false);
    if (!result.ok && "error" in result) expect(result.error).toMatch(/incorrect/i);
    expect(store.currentUser()).toBeNull();
  });

  it("enforces least privilege for an analyst", async () => {
    const store = await loadStore();
    await store.signIn("analyst@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    const user = store.currentUser();
    expect(user?.role).toBe("analyst");
    expect(store.can(user?.role, "leads:write")).toBe(true);
    expect(store.can(user?.role, "finance:write")).toBe(false);
    expect(store.can(user?.role, "settings:manage")).toBe(false);
    expect(() => store.resetDemoData()).toThrow(/permission/i);
  });

  it("enrolls MFA and requires a valid TOTP at the next sign-in", async () => {
    const store = await loadStore();
    const { generateTotp } = await import("../src/lib/crypto");
    await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    const owner = store.currentUser()!;
    const setup = await store.beginMfaSetup(owner.id, owner.email);
    const code = await generateTotp(setup.secret);
    const confirmed = await store.confirmMfaSetup(setup.secret, code);
    expect(confirmed.ok).toBe(true);
    store.signOut();

    const passwordOnly = await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    expect(passwordOnly.ok).toBe(false);
    if (!passwordOnly.ok) expect("mfaRequired" in passwordOnly && passwordOnly.mfaRequired).toBe(true);

    const withCode = await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]", await generateTotp(setup.secret));
    expect(withCode.ok).toBe(true);
    expect(store.currentUser()?.mfaEnabled).toBe(true);
  });
});

describe("lead-to-proposal workflow", () => {
  it("prevents sending a proposal before human approval", async () => {
    const store = await loadStore();
    const submitted = store.submitAssessment(input("proposal@example.com"), { startedAt: Date.now() - 10_000 });
    await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    const proposal = store.createProposalFromLead(submitted.lead!.id);
    expect(proposal.status).toBe("draft");
    expect(() => store.markProposalSent(proposal.id)).toThrow(/approved/i);

    store.submitProposalForApproval(proposal.id);
    const updated = store.getDbSnapshot().proposals.find((item) => item.id === proposal.id);
    expect(updated?.status).toBe("pending-approval");
    const approval = store.getDbSnapshot().approvals.find((item) => item.proposalId === proposal.id);
    expect(approval?.status).toBe("pending");

    store.resolveApproval(approval!.id, "approved", "Scope and price reviewed.");
    expect(store.getDbSnapshot().proposals.find((item) => item.id === proposal.id)?.status).toBe("approved");
    store.markProposalSent(proposal.id);
    expect(store.getDbSnapshot().proposals.find((item) => item.id === proposal.id)?.status).toBe("sent");
  });

  it("records AI-assisted outreach as pending approval and never marks it sent", async () => {
    const store = await loadStore();
    const submitted = store.submitAssessment(input("outreach@example.com"), { startedAt: Date.now() - 10_000 });
    await store.signIn("owner@tksoftwaresolutions.com", "[REMOVED_DEMO_CREDENTIAL]");
    const approval = store.generateOutreachDraft(submitted.lead!.id);
    expect(approval.status).toBe("pending");
    expect(approval.type).toBe("message");
    expect(approval.payload).toContain("Hi");
    store.resolveApproval(approval.id, "approved", "Approved for manual sending.");
    const note = store.findLeadByRef(submitted.reference!)?.notes[0];
    expect(note?.body).toMatch(/approved for manual sending/i);
  });
});
