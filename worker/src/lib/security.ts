/**
 * TK Client Intelligence API — Cloudflare Worker
 *
 * Required bindings are declared in worker/wrangler.toml.
 * Secrets must be set with `wrangler secret put`; never commit them.
 */

export interface D1Result<T> {
  results: T[];
  success: boolean;
  meta: { duration?: number; changes?: number; last_row_id?: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(column?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<unknown>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<unknown>;
}

export interface KVNamespace {
  get(key: string, options?: { type?: "text" | "json" }): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
  size: number;
  customMetadata?: Record<string, string>;
}

export interface R2Bucket {
  put(key: string, value: ArrayBuffer | ReadableStream, options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string): Promise<void>;
}

export interface Queue<T> {
  send(message: T, options?: { delaySeconds?: number }): Promise<void>;
}

export interface MessageBatch<T> {
  messages: { body: T; ack(): void; retry(): void }[];
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  DB: D1Database;
  CACHE?: KVNamespace;
  DOCS?: R2Bucket;
  NOTIFICATIONS?: Queue<NotificationMessage>;
  ENVIRONMENT: string;
  ALLOWED_ORIGIN: string;
  ANALYTICS_RETENTION_DAYS?: string;
  AI_PROVIDER_BASE_URL?: string;
  AI_MODEL?: string;
  AI_PROVIDER_API_KEY?: string;
  AI_MAX_MONTHLY_USD?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL?: string;
  FROM_EMAIL?: string;
  MFA_ENCRYPTION_KEY?: string;
  SESSION_TTL_HOURS?: string;
  TURNSTILE_SECRET_KEY?: string;
}

export interface NotificationMessage {
  type: "assessment.created" | "contact.created";
  reference: string;
  name: string;
  email: string;
  company: string;
  score?: number;
  classification?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "analyst" | "viewer";
  status: string;
  mfa_enabled: number;
  mfa_secret?: string | null;
}

const encoder = new TextEncoder();

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-frame-options", "DENY");
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function fail(status: number, message: string, code = "request_failed"): Response {
  return json({ ok: false, error: message, code }, { status });
}

export async function readJson<T>(request: Request, limit = 64_000): Promise<T | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return null;
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > limit) return null;
  try {
    const text = await request.text();
    if (text.length > limit) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function clean(value: unknown, max = 500): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

export function hashHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export function randomHex(bytes = 32): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return toHex(arr);
}

export async function sha256(value: string): Promise<string> {
  return hashHex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

export async function hashPassword(password: string, saltHex: string, iterations = 210_000): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: toArrayBuffer(fromHex(saltHex)), iterations, hash: "SHA-256" },
    key,
    256,
  );
  return hashHex(bits);
}

export function parseCookies(request: Request): Record<string, string> {
  const cookie = request.headers.get("cookie") ?? "";
  return cookie.split(";").reduce<Record<string, string>>((acc, part) => {
    const [name, ...rest] = part.trim().split("=");
    if (name) acc[name] = decodeURIComponent(rest.join("="));
    return acc;
  }, {});
}

export function sessionCookie(token: string, maxAgeSeconds: number, secure = true): string {
  return `tk_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; ${secure ? "Secure; " : ""}Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie(): string {
  return "tk_session=; Path=/; HttpOnly; SameSite=Strict; Secure; Max-Age=0";
}

export function clientIp(request: Request): string {
  return request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function isSameOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser clients still need a valid session cookie.
  const allowed = env.ALLOWED_ORIGIN || new URL(request.url).origin;
  return origin === allowed;
}

// In-memory fallback only applies within a single isolate. KV is preferred for durable limits.
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export async function rateLimit(env: Env, key: string, limit: number, windowSeconds: number): Promise<{ ok: boolean; remaining: number; retryAfter: number }> {
  const now = Date.now();
  const bucketKey = `rate:${key}:${Math.floor(now / (windowSeconds * 1000))}`;
  if (env.CACHE) {
    const current = Number((await env.CACHE.get(bucketKey)) ?? "0");
    if (current >= limit) {
      return { ok: false, remaining: 0, retryAfter: windowSeconds };
    }
    await env.CACHE.put(bucketKey, String(current + 1), { expirationTtl: windowSeconds + 5 });
    return { ok: true, remaining: limit - current - 1, retryAfter: 0 };
  }
  const fallback = memoryBuckets.get(bucketKey);
  if (!fallback || fallback.resetAt < now) {
    memoryBuckets.set(bucketKey, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  fallback.count += 1;
  return { ok: fallback.count <= limit, remaining: Math.max(0, limit - fallback.count), retryAfter: fallback.count > limit ? Math.ceil((fallback.resetAt - now) / 1000) : 0 };
}

export function audit(env: Env, ctx: ExecutionContext, actor: string, action: string, target: string, meta?: string) {
  ctx.waitUntil(
    env.DB.prepare(
      "INSERT INTO audit_logs (id, actor, action, target, meta, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
    )
      .bind(randomHex(10), actor, action, target, meta ?? null)
      .run()
      .catch(() => undefined),
  );
}

// --- Sessions -------------------------------------------------------------

export async function createSession(env: Env, user: AuthUser): Promise<{ token: string; expiresAt: string }> {
  const ttlHours = Number(env.SESSION_TTL_HOURS ?? "8");
  const token = randomHex(32);
  const tokenHash = await sha256(token);
  const expiresAt = new Date(Date.now() + ttlHours * 3_600_000).toISOString();
  await env.DB.prepare(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, mfa_verified, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))",
  )
    .bind(randomHex(12), user.id, tokenHash, expiresAt, user.mfa_enabled ? 1 : 0)
    .run();
  await env.DB.prepare("UPDATE users SET last_active_at = datetime('now') WHERE id = ?").bind(user.id).run();
  return { token, expiresAt };
}

export async function requireUser(request: Request, env: Env, roles?: AuthUser["role"][]): Promise<AuthUser> {
  const token = parseCookies(request).tk_session;
  if (!token) throw new Response("Unauthorised", { status: 401 });
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.status, u.mfa_enabled, u.mfa_secret, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? LIMIT 1`,
  )
    .bind(tokenHash)
    .first<AuthUser & { expires_at: string }>();
  if (!row) throw new Response("Unauthorised", { status: 401 });
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
    throw new Response("Session expired", { status: 401 });
  }
  if (row.status !== "active") throw new Response("Account suspended", { status: 403 });
  if (roles && !roles.includes(row.role)) throw new Response("Forbidden", { status: 403 });
  return row;
}

export async function destroySession(request: Request, env: Env): Promise<void> {
  const token = parseCookies(request).tk_session;
  if (!token) return;
  await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

// --- TOTP + MFA secret encryption -----------------------------------------

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Decode(input: string): Uint8Array {
  const cleaned = input.toUpperCase().replace(/[=\s]/g, "");
  let bits = 0;
  let value = 0;
  const output: number[] = [];
  for (const char of cleaned) {
    const index = BASE32.indexOf(char);
    if (index === -1) continue;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(output);
}

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32[(value << (5 - bits)) & 31];
  return output;
}

export function generateTotpSecret(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return base32Encode(bytes);
}

async function hmacSha1(secret: Uint8Array, message: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", toArrayBuffer(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", key, toArrayBuffer(message));
}

export async function generateTotp(secret: string, offset = 0): Promise<string> {
  const counter = Math.floor(Date.now() / 30000) + offset;
  const message = new Uint8Array(8);
  let temp = counter;
  for (let i = 7; i >= 0; i--) {
    message[i] = temp & 0xff;
    temp = Math.floor(temp / 256);
  }
  const digest = new Uint8Array(await hmacSha1(base32Decode(secret), message));
  const dynamicOffset = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[dynamicOffset] & 0x7f) << 24) |
    ((digest[dynamicOffset + 1] & 0xff) << 16) |
    ((digest[dynamicOffset + 2] & 0xff) << 8) |
    (digest[dynamicOffset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, "0");
}

export async function verifyTotp(secret: string, token: string): Promise<boolean> {
  const cleaned = token.replace(/\D/g, "");
  if (cleaned.length !== 6) return false;
  for (const offset of [-1, 0, 1]) {
    if ((await generateTotp(secret, offset)) === cleaned) return true;
  }
  return false;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function mfaKey(env: Env): Promise<CryptoKey> {
  if (!env.MFA_ENCRYPTION_KEY || env.MFA_ENCRYPTION_KEY.length < 32) {
    throw new Error("MFA_ENCRYPTION_KEY must be configured with at least 32 characters.");
  }
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(env.MFA_ENCRYPTION_KEY));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(env: Env, secret: string): Promise<string> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, await mfaKey(env), encoder.encode(secret));
  return `${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(env: Env, value: string): Promise<string> {
  const [ivPart, dataPart] = value.split(".");
  if (!ivPart || !dataPart) throw new Error("Malformed MFA secret.");
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: toArrayBuffer(base64ToBytes(ivPart)) }, await mfaKey(env), toArrayBuffer(base64ToBytes(dataPart)));
  return new TextDecoder().decode(decrypted);
}
