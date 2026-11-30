import { db, ensureSchema } from "@/db";
import { attempts, stationResults, students } from "@/db/schema";
import { calcPercent, formatDateTimeAr, getGradeLabel, STATIONS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { desc, eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

function csvCell(val: string | number): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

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

    const header = [
      "#",
      "الاسم",
      "الشعبة",
      "عدد المحاولات",
      "أفضل درجة",
      "الدرجة العظمى",
      "النسبة المئوية",
      "التقدير",
      "الحالة",
      "آخر نشاط",
      ...STATIONS.map((s, idx) => `شريحة ${idx + 1}: ${s.title}`),
    ];

    const lines = [header.map(csvCell).join(",")];

    allStudents.forEach((student, i) => {
      const sAttempts = allAttempts.filter((a) => a.studentId === student.id);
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

      const percent = best ? calcPercent(best.score, best.maxScore) : 0;
      const bestResults = best ? resultsByAttempt.get(best.id) ?? [] : [];
      const resMap = new Map(bestResults.map((r) => [r.stationKey, r]));

      const row = [
        i + 1,
        student.name,
        student.classroom,
        sAttempts.length,
        best ? best.score : 0,
        best ? best.maxScore : 100,
        best ? `${percent}%` : "—",
        best && completed.length > 0 ? getGradeLabel(percent) : "—",
        completed.length > 0
          ? "أكمل الدرس"
          : sAttempts.length > 0
            ? "قيد التنفيذ"
            : "لم يبدأ",
        formatDateTimeAr(student.updatedAt),
        ...STATIONS.map((st) => {
          const r = resMap.get(st.key);
          return r ? `${r.points}/${r.maxPoints}` : "—";
        }),
      ];

      lines.push(row.map(csvCell).join(","));
    });

    const csvContent = "\uFEFF" + lines.join("\r\n");
    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="mosque-etiquette-report.csv"`,
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر التصدير",
      },
      { status: 500 }
    );
  }
}
