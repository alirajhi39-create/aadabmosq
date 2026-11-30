import crypto from "crypto";
import { cookies } from "next/headers";

export const TEACHER_COOKIE_NAME = "mosque_teacher_token";
const TEACHER_FALLBACK_PIN = "139613";

export function getTeacherPassword(): string {
  const envPass = process.env.TEACHER_PASSWORD?.trim();
  return envPass && envPass.length > 0 ? envPass : TEACHER_FALLBACK_PIN;
}

function getSigningSecret(): string {
  return (
    process.env.TEACHER_TOKEN_SECRET?.trim() ||
    `mosque-etiquette-secret-${getTeacherPassword()}`
  );
}

export function createTeacherToken(): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14; // 14 days
  const payload = Buffer.from(JSON.stringify({ role: "teacher", exp })).toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyTeacherToken(token: string | null | undefined): boolean {
  if (!token || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return false;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    return parsed.role === "teacher" && typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isTeacherAuthorized(req: Request): Promise<boolean> {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (verifyTeacherToken(bearer)) return true;
  }
  try {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(TEACHER_COOKIE_NAME)?.value;
    if (verifyTeacherToken(cookieVal)) return true;
  } catch {
    // ignore
  }
  return false;
}
