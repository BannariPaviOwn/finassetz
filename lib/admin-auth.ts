import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "finassetz_admin";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

function adminPassword() {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function passwordsMatch(input: string, expected: string) {
  const a = createHmac("sha256", "finassetz-admin").update(input).digest();
  const b = createHmac("sha256", "finassetz-admin").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function createAdminSessionValue() {
  const secret = adminPassword();
  if (!secret) return null;
  const expires = String(Date.now() + SESSION_MS);
  return `${expires}.${sign(expires, secret)}`;
}

export function isValidAdminSession(value: string | undefined) {
  const secret = adminPassword();
  if (!secret || !value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature) return false;
  const expiry = Number(expires);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;
  return safeEqual(signature, sign(expires, secret));
}

export async function isAdminAuthenticated() {
  const store = await cookies();
  return isValidAdminSession(store.get(ADMIN_COOKIE)?.value);
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  };
}
