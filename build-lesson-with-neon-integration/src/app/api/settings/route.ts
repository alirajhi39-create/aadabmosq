import { db, ensureSchema } from "@/db";
import { appSettings } from "@/db/schema";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const SETTINGS_KEY = "lesson_settings";

export async function GET() {
  try {
    await ensureSchema();
    const rows = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, SETTINGS_KEY))
      .limit(1);

    const settings = rows[0]
      ? normalizeSettings(rows[0].value)
      : DEFAULT_SETTINGS;

    return Response.json({ ok: true, settings });
  } catch {
    return Response.json({ ok: true, settings: DEFAULT_SETTINGS });
  }
}

export async function PUT(req: Request) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const body = await req.json().catch(() => ({}));
    const settings = normalizeSettings(body);

    await db
      .insert(appSettings)
      .values({
        key: SETTINGS_KEY,
        value: settings,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: appSettings.key,
        set: {
          value: settings,
          updatedAt: new Date(),
        },
      });

    return Response.json({ ok: true, settings });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر حفظ الإعدادات",
      },
      { status: 500 }
    );
  }
}
