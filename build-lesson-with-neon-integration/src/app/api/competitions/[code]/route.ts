import { db, ensureSchema } from "@/db";
import { competitionPlayers, competitions } from "@/db/schema";
import { COMPETITION_QUESTIONS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    await ensureSchema();
    const { code } = await context.params;
    const compRows = await db
      .select()
      .from(competitions)
      .where(eq(competitions.code, code))
      .limit(1);

    if (!compRows[0]) {
      return Response.json(
        { ok: false, error: "المسابقة غير موجودة" },
        { status: 404 }
      );
    }

    const comp = compRows[0];
    const players = await db
      .select()
      .from(competitionPlayers)
      .where(eq(competitionPlayers.competitionId, comp.id))
      .orderBy(desc(competitionPlayers.score));

    const currentQ =
      COMPETITION_QUESTIONS[comp.questionIndex] ?? COMPETITION_QUESTIONS[0];

    return Response.json({
      ok: true,
      competition: {
        id: comp.id,
        code: comp.code,
        classroom: comp.classroom,
        status: comp.status,
        questionIndex: comp.questionIndex,
        totalQuestions: COMPETITION_QUESTIONS.length,
        questionStartedAt: comp.questionStartedAt
          ? comp.questionStartedAt.toISOString()
          : null,
        question: {
          id: currentQ.id,
          prompt: currentQ.prompt,
          options: currentQ.options,
          page: currentQ.page,
          answer:
            comp.status === "reveal" || comp.status === "finished"
              ? currentQ.answer
              : undefined,
        },
        players: players.map((p) => ({
          id: p.id,
          name: p.name,
          score: p.score,
          answeredCurrent: Boolean(
            p.answers && p.answers[String(comp.questionIndex)] !== undefined
          ),
        })),
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر جلب المسابقة",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  if (!(await isTeacherAuthorized(req))) {
    return Response.json({ ok: false, error: "غير مصرح" }, { status: 401 });
  }

  try {
    await ensureSchema();
    const { code } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      action?: "start" | "reveal" | "next" | "finish";
    };

    const compRows = await db
      .select()
      .from(competitions)
      .where(eq(competitions.code, code))
      .limit(1);

    if (!compRows[0]) {
      return Response.json({ ok: false, error: "غير موجودة" }, { status: 404 });
    }
    const comp = compRows[0];

    if (body.action === "start") {
      await db
        .update(competitions)
        .set({
          status: "question",
          questionIndex: 0,
          questionStartedAt: new Date(),
        })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "reveal") {
      await db
        .update(competitions)
        .set({ status: "reveal" })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "next") {
      const nextIdx = comp.questionIndex + 1;
      if (nextIdx >= COMPETITION_QUESTIONS.length) {
        await db
          .update(competitions)
          .set({ status: "finished" })
          .where(eq(competitions.id, comp.id));
      } else {
        await db
          .update(competitions)
          .set({
            status: "question",
            questionIndex: nextIdx,
            questionStartedAt: new Date(),
          })
          .where(eq(competitions.id, comp.id));
      }
    } else if (body.action === "finish") {
      await db
        .update(competitions)
        .set({ status: "finished" })
        .where(eq(competitions.id, comp.id));
    }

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

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    await ensureSchema();
    const { code } = await context.params;
    const body = (await req.json().catch(() => ({}))) as {
      type?: "join" | "answer";
      name?: string;
      playerId?: number;
      option?: number;
    };

    const compRows = await db
      .select()
      .from(competitions)
      .where(eq(competitions.code, code))
      .limit(1);

    if (!compRows[0]) {
      return Response.json({ ok: false, error: "الكود غير صحيح" }, { status: 404 });
    }
    const comp = compRows[0];

    if (body.type === "join") {
      const name = (body.name ?? "").trim().replace(/\s+/g, " ").slice(0, 40);
      if (name.length < 2) {
        return Response.json(
          { ok: false, error: "اكتب اسمك أولاً" },
          { status: 400 }
        );
      }
      const created = await db
        .insert(competitionPlayers)
        .values({
          competitionId: comp.id,
          name,
          score: 0,
          answers: {},
        })
        .returning({ id: competitionPlayers.id, name: competitionPlayers.name });

      return Response.json({ ok: true, player: created[0] });
    }

    if (body.type === "answer") {
      const playerId = Number(body.playerId);
      const option = Number(body.option);
      if (comp.status !== "question") {
        return Response.json(
          { ok: false, error: "انتهى وقت السؤال" },
          { status: 400 }
        );
      }
      const pRows = await db
        .select()
        .from(competitionPlayers)
        .where(eq(competitionPlayers.id, playerId))
        .limit(1);

      if (!pRows[0]) {
        return Response.json({ ok: false, error: "لاعب غير موجود" }, { status: 404 });
      }
      const player = pRows[0];
      const qKey = String(comp.questionIndex);
      if (player.answers && player.answers[qKey] !== undefined) {
        return Response.json({ ok: true, alreadyAnswered: true });
      }

      const q =
        COMPETITION_QUESTIONS[comp.questionIndex] ?? COMPETITION_QUESTIONS[0];
      const correct = option === q.answer;
      const points = correct ? 100 : 0;
      const nextAnswers = {
        ...(player.answers ?? {}),
        [qKey]: { option, correct, points },
      };

      await db
        .update(competitionPlayers)
        .set({
          score: player.score + points,
          answers: nextAnswers,
        })
        .where(eq(competitionPlayers.id, player.id));

      return Response.json({ ok: true, correct, points });
    }

    return Response.json({ ok: false, error: "طلب غير معروف" }, { status: 400 });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "تعذر تنفيذ العملية",
      },
      { status: 500 }
    );
  }
}
