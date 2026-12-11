import crypto from "node:crypto";
import { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "rotonda_admin_session";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSCODE || "rotonda-secret-key";
}

export function getExpectedPasscode(): string {
  return process.env.ADMIN_PASSCODE || "ROTONDA-ADMIN";
}

export function createAdminSessionToken(): string {
  const payload = `admin:${Date.now()}`;
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function isAdminRequest(req: NextRequest): boolean {
  const cookieToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (verifyAdminSessionToken(cookieToken)) return true;
  const headerPass = req.headers.get("x-admin-passcode");
  return Boolean(headerPass && headerPass === getExpectedPasscode());
}
