import type { Env } from "./security";
import { clean, randomHex } from "./security";

export interface AiNarrative {
  summary: string;
  missing: string[];
  questions: string[];
  nextSteps: string[];
  model: string;
  promptVersion: string;
  inputTokens?: number;
  outputTokens?: number;
}

const PROMPT_VERSION = "tk-lead-narrative-2027-01";

function safeArray(value: unknown, max = 5, length = 240): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string").map((item) => clean(item, length)).filter(Boolean).slice(0, max);
}

export function aiConfigured(env: Env): boolean {
  return Boolean(env.AI_PROVIDER_BASE_URL && env.AI_PROVIDER_API_KEY && env.AI_MODEL);
}

export async function generateLeadNarrative(
  env: Env,
  input: { reference: string; contact: unknown; business: unknown; services: string[]; challenge: unknown; budget: unknown; assessment: unknown },
): Promise<{ ok: true; narrative: AiNarrative } | { ok: false; reason: string }> {
  if (!aiConfigured(env)) return { ok: false, reason: "AI provider is not configured." };

  const monthlyCap = Number(env.AI_MAX_MONTHLY_USD ?? "0");
  if (monthlyCap > 0) {
    const spend = await env.DB.prepare(
      "SELECT COALESCE(SUM(estimated_cost_usd), 0) AS total FROM ai_runs WHERE created_at >= datetime('now', 'start of month')",
    ).first<{ total: number }>();
    if ((spend?.total ?? 0) >= monthlyCap) return { ok: false, reason: "Monthly AI budget cap reached." };
  }

  const system = `You are the TK Software Solutions Lead Intelligence Agent.
You write internal qualification notes for authorised staff.
Rules:
- Use only the facts supplied. Never invent revenue, budget, headcount, technical requirements or client commitments.
- Do not change or restate the rule-engine score.
- Never recommend automatic rejection. A human decides.
- Keep the summary under 120 words and factual.
- Return strict JSON with this shape: {"summary": string, "missing": string[], "questions": string[], "nextSteps": string[]}
- missing: up to 5 gaps in the submitted information.
- questions: up to 5 useful discovery questions.
- nextSteps: up to 5 internal actions requiring human review.`;
  const user = JSON.stringify(input);

  let response: Response;
  try {
    response = await fetch(`${env.AI_PROVIDER_BASE_URL!.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.AI_PROVIDER_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.AI_MODEL,
        temperature: 0.2,
        max_tokens: 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    await recordRun(env, input.reference, "error", "Provider request failed or timed out.", 0, 0);
    return { ok: false, reason: "AI provider request failed." };
  }

  if (!response.ok) {
    await recordRun(env, input.reference, "error", `Provider returned ${response.status}.`, 0, 0);
    return { ok: false, reason: `AI provider returned ${response.status}.` };
  }

  let payload: {
    choices?: { message?: { content?: string } }[];
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  try {
    payload = await response.json();
  } catch {
    await recordRun(env, input.reference, "error", "Provider returned invalid JSON.", 0, 0);
    return { ok: false, reason: "AI provider returned invalid JSON." };
  }

  const content = payload.choices?.[0]?.message?.content ?? "";
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(content);
  } catch {
    await recordRun(env, input.reference, "error", "Model output was not valid structured JSON.", 0, 0);
    return { ok: false, reason: "Model output could not be parsed." };
  }

  const summary = clean(parsed.summary, 900);
  if (!summary) {
    await recordRun(env, input.reference, "error", "Model returned an empty summary.", 0, 0);
    return { ok: false, reason: "Model output was incomplete." };
  }

  const narrative: AiNarrative = {
    summary,
    missing: safeArray(parsed.missing),
    questions: safeArray(parsed.questions),
    nextSteps: safeArray(parsed.nextSteps),
    model: env.AI_MODEL!,
    promptVersion: PROMPT_VERSION,
    inputTokens: payload.usage?.prompt_tokens,
    outputTokens: payload.usage?.completion_tokens,
  };

  await recordRun(env, input.reference, "success", summary.slice(0, 160), narrative.inputTokens ?? 0, narrative.outputTokens ?? 0, narrative.model);
  await env.DB.prepare(
    "UPDATE leads SET ai_narrative = ?, ai_model = ?, ai_generated_at = datetime('now'), updated_at = datetime('now') WHERE reference = ?",
  )
    .bind(JSON.stringify(narrative), narrative.model, input.reference)
    .run();

  return { ok: true, narrative };
}

async function recordRun(
  env: Env,
  reference: string,
  status: "success" | "error",
  detail: string,
  inputTokens: number,
  outputTokens: number,
  model?: string,
) {
  // Provider pricing is not assumed. Cost stays zero unless a billing integration supplies it.
  await env.DB.prepare(
    "INSERT INTO ai_runs (id, agent, target, status, detail, model, input_tokens, output_tokens, estimated_cost_usd, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))",
  )
    .bind(randomHex(10), "lead-intelligence", reference, status, detail, model ?? env.AI_MODEL ?? null, inputTokens, outputTokens)
    .run()
    .catch(() => undefined);
}
