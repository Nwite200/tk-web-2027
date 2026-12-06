#!/usr/bin/env node
/**
 * Generate a D1 INSERT statement for the first owner account.
 * Usage:
 *   EMAIL=owner@tksoftwaresolutions.com NAME="Owner Name" PASSWORD="a-long-unique-password" \
 *   node worker/scripts/create-admin.mjs > admin.sql
 *
 * The password is never written to the repository. Review admin.sql, then apply it:
 *   wrangler d1 execute tk-client-intelligence --remote --file=admin.sql
 * Delete admin.sql immediately after use.
 */
import { randomBytes, pbkdf2Sync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const email = (process.env.EMAIL || "").trim().toLowerCase();
const name = (process.env.NAME || "").trim();
const role = (process.env.ROLE || "owner").trim();
let password = process.env.PASSWORD || "";

if (!email || !name) {
  console.error("EMAIL and NAME are required.");
  process.exit(1);
}
if (!["owner", "admin", "analyst", "viewer"].includes(role)) {
  console.error("ROLE must be owner, admin, analyst or viewer.");
  process.exit(1);
}

if (!password) {
  if (!stdin.isTTY) {
    console.error("PASSWORD is required in non-interactive mode.");
    process.exit(1);
  }
  const rl = createInterface({ input: stdin, output: stdout });
  password = await rl.question("Password (not echoed by your shell history if exported): ");
  rl.close();
}
if (password.length < 14) {
  console.error("Use a password of at least 14 characters.");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(password, Buffer.from(salt, "hex"), 210_000, 32, "sha256").toString("hex");
const id = `u_${randomBytes(8).toString("hex")}`;
const escape = (value) => value.replace(/'/g, "''");

console.log(`-- Generated ${new Date().toISOString()}`);
console.log(`-- Apply once, then delete this file. Change the password after first sign-in if it was shared.`);
console.log(
  `INSERT INTO users (id, name, email, role, status, password_hash, password_salt, password_iterations, mfa_enabled, created_at)\nVALUES ('${id}', '${escape(name)}', '${escape(email)}', '${role}', 'active', '${hash}', '${salt}', 210000, 0, datetime('now'));`,
);
console.log(`-- MFA is not enabled by default. Sign in, then use POST /api/auth/mfa/setup and /verify to enrol.`);
