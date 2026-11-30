import { db, ensureSchema } from "@/db";
import { attempts, students } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as {
      attemptId?: number;
      score?: number;
      maxScore?: number;
      durationSec?: number;
      certName?: string;
    };

    const attemptId = Number(body.attemptId);
    if (!Number.isFinite(attemptId) || attemptId <= 0) {
      return Response.json({ ok: false, error: "محاولة غير صالحة" }, { status: 400 });
    }

    const durationSec = Math.max(1, Math.round(Number(body.durationSec ?? 0)));
    const score =
      typeof body.score === "number" ? Math.max(0, Math.round(body.score)) : undefined;
    const maxScore =
      typeof body.maxScore === "number" && body.maxScore > 0
        ? Math.round(body.maxScore)
        : undefined;

    const updated = await db
      .update(attempts)
      .set({
        completedAt: new Date(),
        durationSec,
        ...(score !== undefined ? { score } : {}),
        ...(maxScore !== undefined ? { maxScore } : {}),
      })
      .where(eq(attempts.id, attemptId))
      .returning({ studentId: attempts.studentId });

    if (updated[0]) {
      const certName = (body.certName ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
      await db
        .update(students)
        .set({
          updatedAt: new Date(),
          ...(certName.length >= 2 ? { name: certName } : {}),
        })
        .where(eq(students.id, updated[0].studentId));
    }

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر إكمال المحاولة",
      },
      { status: 500 }
    );
  }
}
