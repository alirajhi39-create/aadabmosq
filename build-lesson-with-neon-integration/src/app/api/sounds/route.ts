import { db, ensureSchema } from "@/db";
import { customSounds } from "@/db/schema";
import { SOUND_SLOTS } from "@/lib/sound-client";
import { isTeacherAuthorized } from "@/lib/teacher-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const rows = await db
      .select({
        key: customSounds.key,
        filename: customSounds.filename,
        mimeType: customSounds.mimeType,
        size: customSounds.size,
        updatedAt: customSounds.updatedAt,
      })
      .from(customSounds);

    const sounds: Record<
      string,
      {
        key: string;
        filename: string;
        mimeType: string;
        size: number;
        updatedAt: string;
      }
    > = {};

    for (const r of rows) {
      sounds[r.key] = {
        key: r.key,
        filename: r.filename,
        mimeType: r.mimeType,
        size: r.size,
        updatedAt: r.updatedAt.toISOString(),
      };
    }

    return Response.json({ ok: true, sounds });
  } catch {
    return Response.json({ ok: true, sounds: {} });
  }
}

export async function POST(req: Request) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const form = await req.formData();
    const key = String(form.get("key") ?? "").trim();
    const file = form.get("file");

    const validKeys = new Set(SOUND_SLOTS.map((s) => s.key));
    if (!validKeys.has(key)) {
      return Response.json({ ok: false, error: "خانة صوت غير صالحة" }, { status: 400 });
    }

    if (!(file instanceof Blob)) {
      return Response.json({ ok: false, error: "لم يتم إرفاق ملف صوتي" }, { status: 400 });
    }

    if (file.size > 3 * 1024 * 1024) {
      return Response.json(
        { ok: false, error: "حجم الملف يتجاوز الحد المسموح (3 م.ب)" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename =
      "name" in file && typeof file.name === "string" && file.name
        ? file.name
        : `${key}.webm`;
    const mimeType = file.type || "audio/mpeg";

    await db
      .insert(customSounds)
      .values({
        key,
        filename,
        mimeType,
        size: buffer.length,
        dataBase64: buffer.toString("base64"),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: customSounds.key,
        set: {
          filename,
          mimeType,
          size: buffer.length,
          dataBase64: buffer.toString("base64"),
          updatedAt: new Date(),
        },
      });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر رفع الصوت",
      },
      { status: 500 }
    );
  }
}
