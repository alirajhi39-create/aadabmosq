import { db, ensureSchema } from "@/db";
import { appSettings, attempts, stationResults, students } from "@/db/schema";
import { calcPercent } from "@/lib/lesson-data";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { id } = await context.params;
    const attemptId = Number(id);
    if (!Number.isFinite(attemptId) || attemptId <= 0) {
      return Response.json({ ok: false, error: "رقم محاولة غير صالح" }, { status: 400 });
    }

    const attemptRows = await db
      .select()
      .from(attempts)
      .where(eq(attempts.id, attemptId))
      .limit(1);

    if (!attemptRows[0]) {
      return Response.json({ ok: false, error: "المحاولة غير موجودة" }, { status: 404 });
    }

    const attempt = attemptRows[0];
    const studentRows = await db
      .select()
      .from(students)
      .where(eq(students.id, attempt.studentId))
      .limit(1);

    const results = await db
      .select()
      .from(stationResults)
      .where(eq(stationResults.attemptId, attemptId));

    const settingsRow = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, "lesson_settings"))
      .limit(1);

    const settings = settingsRow[0]
      ? normalizeSettings(settingsRow[0].value)
      : DEFAULT_SETTINGS;

    return Response.json({
      ok: true,
      report: {
        student: studentRows[0] ?? {
          id: attempt.studentId,
          name: "طالب",
          classroom: "—",
        },
        attempt: {
          id: attempt.id,
          score: attempt.score,
          maxScore: attempt.maxScore,
          percent: calcPercent(attempt.score, attempt.maxScore),
          startedAt: attempt.startedAt.toISOString(),
          completedAt: attempt.completedAt
            ? attempt.completedAt.toISOString()
            : null,
          durationSec: attempt.durationSec,
        },
        results: results
          .sort((a, b) => a.stationIndex - b.stationIndex)
          .map((r) => ({
            stationIndex: r.stationIndex,
            stationKey: r.stationKey,
            stationTitle: r.stationTitle,
            icon: r.icon,
            points: r.points,
            maxPoints: r.maxPoints,
            tries: r.tries,
            correct: r.correct,
          })),
        settings,
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر جلب التقرير",
      },
      { status: 500 }
    );
  }
}
