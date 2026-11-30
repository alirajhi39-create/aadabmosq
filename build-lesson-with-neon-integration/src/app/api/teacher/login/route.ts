import {
  createTeacherToken,
  getTeacherPassword,
  TEACHER_COOKIE_NAME,
} from "@/lib/teacher-auth";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  const password = (body.password ?? "").trim();

  if (!password || password !== getTeacherPassword()) {
    return NextResponse.json(
      { ok: false, error: "كلمة المرور غير صحيحة" },
      { status: 401 }
    );
  }

  const token = createTeacherToken();
  const res = NextResponse.json({ ok: true, token });
  res.cookies.set(TEACHER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}
