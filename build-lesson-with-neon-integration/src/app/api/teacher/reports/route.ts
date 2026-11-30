import { db, ensureSchema } from "@/db";
import { appSettings, attempts, stationResults, students } from "@/db/schema";
import { calcPercent, STATIONS } from "@/lib/lesson-data";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { asc, desc, eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { searchParams } = new URL(req.url);
    const classroom = (searchParams.get("classroom") ?? "").trim();

    const allStudents = classroom
      ? await db
          .select()
          .from(students)
          .where(eq(students.classroom, classroom))
          .orderBy(asc(students.name))
      : await db
          .select()
          .from(students)
          .orderBy(asc(students.classroom), asc(students.name));

    const studentIds = allStudents.map((s) => s.id);
    const allAttempts =
      studentIds.length > 0
        ? await db
            .select()
            .from(attempts)
            .where(inArray(attempts.studentId, studentIds))
            .orderBy(desc(attempts.startedAt))
        : [];

    const attemptIds = allAttempts.map((a) => a.id);
    const allResults =
      attemptIds.length > 0
        ? await db
            .select()
            .from(stationResults)
            .where(inArray(stationResults.attemptId, attemptIds))
        : [];

    const resultsByAttempt = new Map<number, typeof allResults>();
    for (const r of allResults) {
      const arr = resultsByAttempt.get(r.attemptId) ?? [];
      arr.push(r);
      resultsByAttempt.set(r.attemptId, arr);
    }

    const settingsRow = await db
      .select()
      .from(appSettings)
      .where(eq(appSettings.key, "lesson_settings"))
      .limit(1);
    const settings = settingsRow[0]
      ? normalizeSettings(settingsRow[0].value)
      : DEFAULT_SETTINGS;

    const studentReports = allStudents.map((s) => {
      const sAttempts = allAttempts.filter((a) => a.studentId === s.id);
      const completed = sAttempts.filter((a) => a.completedAt !== null);
      const poolForBest = completed.length > 0 ? completed : sAttempts;
      const best =
        poolForBest.length > 0
          ? [...poolForBest].sort(
              (a, b) =>
                calcPercent(b.score, b.maxScore) -
                calcPercent(a.score, a.maxScore)
            )[0]
          : null;

      const bestResults = best
        ? (resultsByAttempt.get(best.id) ?? []).sort(
            (x, y) => x.stationIndex - y.stationIndex
          )
        : [];

      return {
        student: {
          id: s.id,
          name: s.name,
          classroom: s.classroom,
          updatedAt: s.updatedAt.toISOString(),
        },
        attemptsCount: sAttempts.length,
        completedCount: completed.length,
        bestAttempt: best
          ? {
              id: best.id,
              score: best.score,
              maxScore: best.maxScore,
              percent: calcPercent(best.score, best.maxScore),
              startedAt: best.startedAt.toISOString(),
              completedAt: best.completedAt
                ? best.completedAt.toISOString()
                : null,
              durationSec: best.durationSec,
              results: bestResults.map((r) => ({
                stationIndex: r.stationIndex,
                stationKey: r.stationKey,
                stationTitle: r.stationTitle,
                icon: r.icon,
                points: r.points,
                maxPoints: r.maxPoints,
                tries: r.tries,
                correct: r.correct,
              })),
            }
          : null,
      };
    });

    const completedStudents = studentReports.filter(
      (r) => r.completedCount > 0
    ).length;
    const scored = studentReports.filter((r) => r.bestAttempt !== null);
    const avgPercent =
      scored.length > 0
        ? Math.round(
            scored.reduce(
              (sum, r) => sum + (r.bestAttempt?.percent ?? 0),
              0
            ) / scored.length
          )
        : 0;

    const bestResultRows = studentReports.flatMap(
      (r) => r.bestAttempt?.results ?? []
    );
    const stationAnalytics = STATIONS.map((st, idx) => {
      const matching = bestResultRows.filter((r) => r.stationKey === st.key);
      const count = matching.length;
      const avgStationPercent =
        count > 0
          ? Math.round(
              matching.reduce(
                (sum, r) => sum + calcPercent(r.points, r.maxPoints),
                0
              ) / count
            )
          : 0;
      return {
        index: idx + 1,
        key: st.key,
        page: st.page,
        icon: st.icon,
        title: st.title,
        completedCount: count,
        avgPercent: avgStationPercent,
      };
    });

    return Response.json({
      ok: true,
      classroom,
      settings,
      summary: {
        totalStudents: studentReports.length,
        completedStudents,
        avgPercent,
        stationAnalytics,
      },
      reports: studentReports,
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "تعذر جلب التقارير الجماعية",
      },
      { status: 500 }
    );
  }
}
