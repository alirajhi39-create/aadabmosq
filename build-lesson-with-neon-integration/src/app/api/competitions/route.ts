import { db, ensureSchema } from "@/db";
import { appSettings, competitions } from "@/db/schema";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { eq } from "drizzle-orm";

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

    const settingsRows = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, "lesson_settings"))
      .limit(1);
    const settings = settingsRows[0]
      ? normalizeSettings(settingsRows[0].value)
      : DEFAULT_SETTINGS;
    const durationSec = settings.competition.seconds || 20;

    await db.insert(competitions).values({
      code,
      classroom,
      status: "lobby",
      questionIndex: 0,
      durationSec,
    });

    return Response.json({ ok: true, code, durationSec });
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
