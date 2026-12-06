import { describe, expect, it } from "vitest";
import { base32Decode, base32Encode, generateTotp, generateTotpSecret, hashPassword, verifyTotp } from "../src/lib/crypto";

describe("cryptographic utilities", () => {
  it("derives a stable PBKDF2 password hash", async () => {
    const salt = "1c8aa8debf37b7d69dee79f2e3678a63";
    const first = await hashPassword("[REMOVED_DEMO_CREDENTIAL]", salt);
    const second = await hashPassword("[REMOVED_DEMO_CREDENTIAL]", salt);
    const wrong = await hashPassword("wrong-password", salt);
    expect(first).toBe("108289e0b8dd5a7afe775626643136d6e1d03bed76ce1c13e7c3bce5e03cc857");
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
