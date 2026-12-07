import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, generateTotp, generateTotpSecret, hashPassword, verifyTotp } from "../src/lib/crypto";

describe("cryptographic utilities", () => {
  it("derives a stable PBKDF2 password hash", async () => {
    const password = `runtime-${crypto.randomUUID()}`;
    const salt = crypto.randomUUID().replace(/-/g, "");
    const first = await hashPassword(password, salt);
    const second = await hashPassword(password, salt);
    const wrong = await hashPassword(`${password}-different`, salt);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).toBe(second);
    expect(first).not.toBe(wrong);
  });

  it("round-trips base32 secrets", () => {
    const secret = generateTotpSecret();
    const decoded = base32Decode(secret);
    expect(decoded.length).toBe(20);
    expect(base32Encode(decoded)).toBe(secret);
  });

  it("generates and verifies a current TOTP code", async () => {
    const secret = generateTotpSecret();
    const code = await generateTotp(secret);
    expect(code).toMatch(/^\d{6}$/);
    expect(await verifyTotp(secret, code)).toBe(true);
    expect(await verifyTotp(secret, "000000")).toBe(false);
    expect(await verifyTotp(secret, "123")).toBe(false);
  });

  it("accepts the previous 30-second window for clock drift", async () => {
    const secret = generateTotpSecret();
    const previous = await generateTotp(secret, -1);
    expect(await verifyTotp(secret, previous)).toBe(true);
  });
});
