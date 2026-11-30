import { db, ensureSchema } from "@/db";
import { attempts, stationResults, students } from "@/db/schema";
import { calcPercent, STATIONS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { desc, eq, inArray } from "drizzle-orm";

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
          .orderBy(desc(students.updatedAt))
      : await db.select().from(students).orderBy(desc(students.updatedAt));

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

    const attemptsByStudent = new Map<
      number,
      Array<{
        id: number;
        score: number;
        maxScore: number;
        percent: number;
        startedAt: string;
        completedAt: string | null;
        durationSec: number;
        stationsDone: number;
        results: Array<{
          stationIndex: number;
          stationKey: string;
          stationTitle: string;
          icon: string;
          points: number;
          maxPoints: number;
          tries: number;
          correct: boolean;
        }>;
      }>
    >();

    for (const a of allAttempts) {
      const res = (resultsByAttempt.get(a.id) ?? []).sort(
        (x, y) => x.stationIndex - y.stationIndex
      );
      const formatted = {
        id: a.id,
        score: a.score,
        maxScore: a.maxScore,
        percent: calcPercent(a.score, a.maxScore),
        startedAt: a.startedAt.toISOString(),
        completedAt: a.completedAt ? a.completedAt.toISOString() : null,
        durationSec: a.durationSec,
        stationsDone: res.length,
        results: res.map((r) => ({
          stationIndex: r.stationIndex,
          stationKey: r.stationKey,
          stationTitle: r.stationTitle,
          icon: r.icon,
          points: r.points,
          maxPoints: r.maxPoints,
          tries: r.tries,
          correct: r.correct,
        })),
      };
      const list = attemptsByStudent.get(a.studentId) ?? [];
      list.push(formatted);
      attemptsByStudent.set(a.studentId, list);
    }

    const studentRows = allStudents.map((s) => {
      const list = attemptsByStudent.get(s.id) ?? [];
      const completed = list.filter((x) => x.completedAt !== null);
      const poolForBest = completed.length > 0 ? completed : list;
      const best =
        poolForBest.length > 0
          ? [...poolForBest].sort((a, b) => b.percent - a.percent)[0]
          : null;
      const latest = list[0] ?? null;
      return {
        id: s.id,
        name: s.name,
        classroom: s.classroom,
        lastActivity: s.updatedAt.toISOString(),
        completedCount: completed.length,
        best,
        latest,
        attempts: list,
      };
    });

    const completedStudents = studentRows.filter(
      (s) => s.completedCount > 0
    ).length;
    const scoredStudents = studentRows.filter((s) => s.best !== null);
    const avgPercent =
      scoredStudents.length > 0
        ? Math.round(
            scoredStudents.reduce((acc, s) => acc + (s.best?.percent ?? 0), 0) /
              scoredStudents.length
          )
        : 0;

    // Per-slide performance analytics across all 10 stations
    const stationAnalytics = STATIONS.map((st, idx) => {
      const matching = allResults.filter((r) => r.stationKey === st.key);
      const count = matching.length;
      const firstTryCount = matching.filter((r) => r.tries === 1).length;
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
        firstTryPercent:
          count > 0 ? Math.round((firstTryCount / count) * 100) : 0,
        avgPercent: avgStationPercent,
      };
    });

    return Response.json({
      ok: true,
      data: {
        classroom,
        totals: {
          totalStudents: studentRows.length,
          completedStudents,
          totalAttempts: allAttempts.length,
          avgPercent,
        },
        stationAnalytics,
        students: studentRows,
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "تعذر جلب بيانات الطلاب",
      },
      { status: 500 }
    );
  }
}
