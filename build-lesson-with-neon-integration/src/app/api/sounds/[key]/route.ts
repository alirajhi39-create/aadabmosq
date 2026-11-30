import { db, ensureSchema } from "@/db";
import { customSounds } from "@/db/schema";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string }> }
) {
  try {
    await ensureSchema();
    const { key } = await context.params;
    const rows = await db
      .select()
      .from(customSounds)
      .where(eq(customSounds.key, key))
      .limit(1);

    if (!rows[0]) {
      return new Response("Not Found", { status: 404 });
    }

    const buf = Buffer.from(rows[0].dataBase64, "base64");
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": rows[0].mimeType || "audio/mpeg",
        "Content-Length": String(buf.length),
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch {
    return new Response("Server Error", { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ key: string }> }
) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { key } = await context.params;
    await db.delete(customSounds).where(eq(customSounds.key, key));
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
