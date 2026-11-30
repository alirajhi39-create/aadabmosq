import { db, ensureSchema } from "@/db";
import { competitionPlayers, competitions } from "@/db/schema";
import { COMPETITION_QUESTIONS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

function shuffledOrder(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function ensureOptionOrder(
  rawOrder: number[] | null | undefined,
  length: number
): number[] {
  if (
    Array.isArray(rawOrder) &&
    rawOrder.length === length &&
    rawOrder.every((v) => Number.isInteger(v) && v >= 0 && v < length)
  ) {
    return rawOrder;
  }
  return shuffledOrder(length);
}

async function markTimeouts(compId: number, questionIndex: number) {
  const players = await db
    .select()
    .from(competitionPlayers)
    .where(eq(competitionPlayers.competitionId, compId));

  const qKey = String(questionIndex);
  const pending = players.filter((p) => !p.answers || p.answers[qKey] === undefined);

  for (const p of pending) {
    await db
      .update(competitionPlayers)
      .set({
        answers: {
          ...(p.answers ?? {}),
          [qKey]: { option: -1, correct: false, points: 0 },
        },
      })
      .where(eq(competitionPlayers.id, p.id));
  }
}

/**
 * Evaluates whether the current question timer has expired or all players have
 * answered, then marks unanswered students with 0 points and advances the state.
 * Returns the refreshed competition row.
 */
async function resolveAutoAdvance(
  comp: typeof competitions.$inferSelect
): Promise<typeof competitions.$inferSelect> {
  if (comp.status !== "question") return comp;

  const startedAtMs = comp.questionStartedAt
    ? comp.questionStartedAt.getTime()
    : Date.now();
  const elapsedSec = (Date.now() - startedAtMs) / 1000;

  const players = await db
    .select()
    .from(competitionPlayers)
    .where(eq(competitionPlayers.competitionId, comp.id));

  const qKey = String(comp.questionIndex);
  const answeredCount = players.filter(
    (p) => p.answers && p.answers[qKey] !== undefined
  ).length;

  const timerExpired = elapsedSec >= comp.questionDurationSec;
  const allAnswered = players.length > 0 && answeredCount >= players.length;

  if (!timerExpired && !allAnswered) {
    return comp;
  }

  // 1) Mark unanswered students as 0 points (timeout / wrong by default)
  await markTimeouts(comp.id, comp.questionIndex);

  // 2) Reveal the correct answer briefly
  await db
    .update(competitions)
    .set({ status: "reveal" })
    .where(eq(competitions.id, comp.id));

  // 3) Auto-advance to the next question after a short reveal delay
  await new Promise((res) => setTimeout(res, 4000));

  const nextIdx = comp.questionIndex + 1;
  const q = COMPETITION_QUESTIONS[nextIdx];

  if (nextIdx >= COMPETITION_QUESTIONS.length || !q) {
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
        optionOrder: shuffledOrder(q.options.length),
      })
      .where(eq(competitions.id, comp.id));
  }

  const refreshed = await db
    .select()
    .from(competitions)
    .where(eq(competitions.id, comp.id))
    .limit(1);

  return refreshed[0] ?? comp;
}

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

    // Auto-evaluate timeout / all-answered before returning state
    const comp = await resolveAutoAdvance(compRows[0]);

    const players = await db
      .select()
      .from(competitionPlayers)
      .where(eq(competitionPlayers.competitionId, comp.id))
      .orderBy(desc(competitionPlayers.score));

    const currentQ =
      COMPETITION_QUESTIONS[comp.questionIndex] ?? COMPETITION_QUESTIONS[0];
    const order = ensureOptionOrder(comp.optionOrder, currentQ.options.length);
    const shuffledOptions = order.map((idx) => currentQ.options[idx]);
    const shuffledAnswer = order.indexOf(currentQ.answer);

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
        questionDurationSec: comp.questionDurationSec,
        question: {
          id: currentQ.id,
          prompt: currentQ.prompt,
          options: shuffledOptions,
          page: currentQ.page,
          answer:
            comp.status === "reveal" || comp.status === "finished"
              ? shuffledAnswer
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
      const q = COMPETITION_QUESTIONS[0];
      await db
        .update(competitions)
        .set({
          status: "question",
          questionIndex: 0,
          questionStartedAt: new Date(),
          optionOrder: shuffledOrder(q.options.length),
        })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "reveal") {
      await markTimeouts(comp.id, comp.questionIndex);
      await db
        .update(competitions)
        .set({ status: "reveal" })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "next") {
      await markTimeouts(comp.id, comp.questionIndex);
      const nextIdx = comp.questionIndex + 1;
      const nextQ = COMPETITION_QUESTIONS[nextIdx];
      if (nextIdx >= COMPETITION_QUESTIONS.length || !nextQ) {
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
            optionOrder: shuffledOrder(nextQ.options.length),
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
      const order = ensureOptionOrder(comp.optionOrder, q.options.length);
      const originalIndex =
        Number.isInteger(option) && option >= 0 && option < order.length
          ? order[option]
          : -1;

      const correct = originalIndex === q.answer;

      // Speed-scaled points: faster = up to 1000, slowest correct = 300
      const startedAtMs = comp.questionStartedAt
        ? comp.questionStartedAt.getTime()
        : Date.now();
      const elapsedSec = Math.max(0, (Date.now() - startedAtMs) / 1000);
      const speedRatio = Math.min(
        1,
        Math.max(0, 1 - elapsedSec / Math.max(1, comp.questionDurationSec))
      );
      const points = correct ? Math.round(300 + 700 * speedRatio) : 0;

      const nextAnswers = {
        ...(player.answers ?? {}),
        [qKey]: { option: originalIndex, correct, points },
      };

      await db
        .update(competitionPlayers)
        .set({
          score: player.score + points,
          answers: nextAnswers,
        })
        .where(eq(competitionPlayers.id, player.id));

      return Response.json({ ok: true, correct, points, elapsedSec });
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
