import { db, ensureSchema } from "@/db";
import { attempts, students } from "@/db/schema";
import { DEFAULT_CLASSROOMS, TOTAL_MAX_SCORE } from "@/lib/lesson-data";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureSchema();
    const body = (await req.json().catch(() => ({}))) as {
      name?: string;
      classroom?: string;
      maxScore?: number;
    };

    const name = (body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
    const rawClassroom = (body.classroom ?? "").trim();
    const classroom = DEFAULT_CLASSROOMS.includes(rawClassroom)
      ? rawClassroom
      : DEFAULT_CLASSROOMS[0];
    const maxScore =
      typeof body.maxScore === "number" && body.maxScore > 0
        ? Math.round(body.maxScore)
        : TOTAL_MAX_SCORE;

    if (name.length < 2) {
      return Response.json(
        { ok: false, error: "يرجى إدخال اسم الطالب" },
        { status: 400 }
      );
    }

    const existing = await db
      .select()
      .from(students)
      .where(and(eq(students.name, name), eq(students.classroom, classroom)))
      .limit(1);

    let studentId: number;
    if (existing[0]) {
      studentId = existing[0].id;
      await db
        .update(students)
        .set({ updatedAt: new Date() })
        .where(eq(students.id, studentId));
    } else {
      const inserted = await db
        .insert(students)
        .values({ name, classroom })
        .returning({ id: students.id });
      studentId = inserted[0].id;
    }

    const createdAttempt = await db
      .insert(attempts)
      .values({
        studentId,
        score: 0,
        maxScore,
        startedAt: new Date(),
      })
      .returning({ id: attempts.id });

    return Response.json({
      ok: true,
      studentId,
      attemptId: createdAttempt[0].id,
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر بدء المحاولة",
      },
      { status: 500 }
    );
  }
}
