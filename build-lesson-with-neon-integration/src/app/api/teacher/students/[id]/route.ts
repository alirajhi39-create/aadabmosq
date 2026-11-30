import { db, ensureSchema } from "@/db";
import { students } from "@/db/schema";
import { DEFAULT_CLASSROOMS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { id } = await context.params;
    const studentId = Number(id);
    if (!Number.isFinite(studentId) || studentId <= 0) {
      return Response.json({ ok: false, error: "معرف غير صالح" }, { status: 400 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      name?: string;
      classroom?: string;
    };
    const name = (body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 60);
    const rawClassroom = (body.classroom ?? "").trim();
    const validClassroom = DEFAULT_CLASSROOMS.includes(rawClassroom)
      ? rawClassroom
      : undefined;

    if (name.length < 2) {
      return Response.json(
        { ok: false, error: "الاسم قصير جداً" },
        { status: 400 }
      );
    }

    await db
      .update(students)
      .set({
        name,
        ...(validClassroom ? { classroom: validClassroom } : {}),
        updatedAt: new Date(),
      })
      .where(eq(students.id, studentId));

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر التحديث",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { id } = await context.params;
    const studentId = Number(id);
    if (!Number.isFinite(studentId) || studentId <= 0) {
      return Response.json({ ok: false, error: "معرف غير صالح" }, { status: 400 });
    }

    await db.delete(students).where(eq(students.id, studentId));
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر الحذف",
      },
      { status: 500 }
    );
  }
}
