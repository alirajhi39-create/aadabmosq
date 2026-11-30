import { db, ensureSchema } from "@/db";
import { competitions } from "@/db/schema";
import { isTeacherAuthorized } from "@/lib/teacher-auth";

export const dynamic = "force-dynamic";

function generateCode(): string {
  const digits = "23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += digits[Math.floor(Math.random() * digits.length)];
  }
  return code;
}

export async function POST(req: Request) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as { classroom?: string };
    const classroom = (body.classroom ?? "").trim().slice(0, 40);
    const code = generateCode();

    await db.insert(competitions).values({
      code,
      classroom,
      status: "lobby",
      questionIndex: 0,
    });

    return Response.json({ ok: true, code });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر إنشاء المسابقة",
      },
      { status: 500 }
    );
  }
}
