import { db, ensureSchema, pool } from "@/db";
import { attempts, stationResults, students } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as {
      attemptId?: number;
      stationIndex?: number;
      stationKey?: string;
      stationTitle?: string;
      icon?: string;
      points?: number;
      maxPoints?: number;
      tries?: number;
      correct?: boolean;
    };

    const attemptId = Number(body.attemptId);
    if (!Number.isFinite(attemptId) || attemptId <= 0 || !body.stationKey) {
      return Response.json({ ok: false, error: "بيانات غير مكتملة" }, { status: 400 });
    }

    const stationIndex = Number(body.stationIndex ?? 0);
    const stationKey = String(body.stationKey).slice(0, 60);
    const stationTitle = String(body.stationTitle ?? "").slice(0, 120);
    const icon = String(body.icon ?? "🕌").slice(0, 12);
    const points = Math.max(0, Math.round(Number(body.points ?? 0)));
    const maxPoints = Math.max(1, Math.round(Number(body.maxPoints ?? 10)));
    const tries = Math.max(1, Math.round(Number(body.tries ?? 1)));
    const correct = Boolean(body.correct ?? tries === 1);

    await pool.query(
      `
      INSERT INTO station_results (attempt_id, station_index, station_key, station_title, icon, points, max_points, tries, correct)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT (attempt_id, station_key)
      DO UPDATE SET
        station_index = EXCLUDED.station_index,
        station_title = EXCLUDED.station_title,
        icon = EXCLUDED.icon,
        points = EXCLUDED.points,
        max_points = EXCLUDED.max_points,
        tries = EXCLUDED.tries,
        correct = EXCLUDED.correct
      `,
      [
        attemptId,
        stationIndex,
        stationKey,
        stationTitle,
        icon,
        points,
        maxPoints,
        tries,
        correct,
      ]
    );

    const rows = await db
      .select()
      .from(stationResults)
      .where(eq(stationResults.attemptId, attemptId));

    const totalScore = rows.reduce((sum, r) => sum + r.points, 0);

    const updatedAttempt = await db
      .update(attempts)
      .set({ score: totalScore })
      .where(eq(attempts.id, attemptId))
      .returning({ studentId: attempts.studentId });

    if (updatedAttempt[0]) {
      await db
        .update(students)
        .set({ updatedAt: new Date() })
        .where(eq(students.id, updatedAttempt[0].studentId));
    }

    return Response.json({ ok: true, score: totalScore });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر حفظ النتيجة",
      },
      { status: 500 }
    );
  }
}
