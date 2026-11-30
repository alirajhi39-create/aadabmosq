import { db, ensureSchema, pool } from "@/db";
import {
  competitionPlayers,
  competitions,
  type CompetitionAnswerRecord,
} from "@/db/schema";
import { COMPETITION_QUESTIONS } from "@/lib/lesson-data";
import { isTeacherAuthorized } from "@/lib/teacher-auth";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const REVEAL_DURATION_MS = 3500;

function seededShuffleOptions(
  code: string,
  questionIndex: number,
  options: string[]
): Array<{ id: number; text: string }> {
  const items = options.map((text, id) => ({ id, text }));
  let seed = 2166136261;
  const seedStr = `${code}:${questionIndex}:mosque`;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const nextRand = () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function computeSpeedPoints(elapsedMs: number, durationMs: number): number {
  const clampedElapsed = Math.max(0, Math.min(durationMs, elapsedMs));
  const remainingRatio = Math.max(
    0,
    Math.min(1, (durationMs - clampedElapsed) / durationMs)
  );
  // 1000 points for immediate answer down to 500 points right before timeout
  return Math.round(500 + 500 * remainingRatio);
}

async function markUnansweredAsTimedOut(
  compId: number,
  qKey: string,
  players: Array<typeof competitionPlayers.$inferSelect>
) {
  for (const p of players) {
    const ans = p.answers ?? {};
    if (ans[qKey] === undefined) {
      const updatedAnswers: Record<string, CompetitionAnswerRecord> = {
        ...ans,
        [qKey]: {
          option: -1,
          correct: false,
          points: 0,
          timedOut: true,
        },
      };
      await db
        .update(competitionPlayers)
        .set({ answers: updatedAnswers })
        .where(eq(competitionPlayers.id, p.id));
      p.answers = updatedAnswers;
    }
  }
}

async function syncCompetitionProgress(
  comp: typeof competitions.$inferSelect,
  players: Array<typeof competitionPlayers.$inferSelect>
): Promise<typeof competitions.$inferSelect> {
  const nowMs = Date.now();
  const durationMs = Math.max(10, comp.durationSec || 20) * 1000;
  const qKey = String(comp.questionIndex);

  if (comp.status === "question") {
    const startedMs = comp.questionStartedAt
      ? comp.questionStartedAt.getTime()
      : nowMs;
    const elapsedMs = nowMs - startedMs;
    const timedOut = elapsedMs >= durationMs;
    const allAnswered =
      players.length > 0 &&
      players.every((p) => p.answers && p.answers[qKey] !== undefined);

    if (timedOut || allAnswered) {
      const res = await pool.query(
        `UPDATE competitions
         SET status = 'reveal', reveal_started_at = NOW()
         WHERE id = $1 AND status = 'question' AND question_index = $2
         RETURNING id, code, classroom, status, question_index AS "questionIndex",
                   duration_sec AS "durationSec", question_started_at AS "questionStartedAt",
                   reveal_started_at AS "revealStartedAt", created_at AS "createdAt"`,
        [comp.id, comp.questionIndex]
      );
      if (res.rows[0]) {
        comp = res.rows[0] as typeof competitions.$inferSelect;
      } else {
        const refreshed = await db
          .select()
          .from(competitions)
          .where(eq(competitions.id, comp.id))
          .limit(1);
        if (refreshed[0]) comp = refreshed[0];
      }

      if (timedOut) {
        await markUnansweredAsTimedOut(comp.id, qKey, players);
      }
    }
  }

  if (comp.status === "reveal") {
    const revealStartMs = comp.revealStartedAt
      ? comp.revealStartedAt.getTime()
      : nowMs;
    if (nowMs - revealStartMs >= REVEAL_DURATION_MS) {
      const nextIdx = comp.questionIndex + 1;
      if (nextIdx >= COMPETITION_QUESTIONS.length) {
        const res = await pool.query(
          `UPDATE competitions
           SET status = 'finished', reveal_started_at = NULL
           WHERE id = $1 AND status = 'reveal' AND question_index = $2
           RETURNING id, code, classroom, status, question_index AS "questionIndex",
                     duration_sec AS "durationSec", question_started_at AS "questionStartedAt",
                     reveal_started_at AS "revealStartedAt", created_at AS "createdAt"`,
          [comp.id, comp.questionIndex]
        );
        if (res.rows[0]) {
          comp = res.rows[0] as typeof competitions.$inferSelect;
        }
      } else {
        const res = await pool.query(
          `UPDATE competitions
           SET status = 'question', question_index = $3, question_started_at = NOW(), reveal_started_at = NULL
           WHERE id = $1 AND status = 'reveal' AND question_index = $2
           RETURNING id, code, classroom, status, question_index AS "questionIndex",
                     duration_sec AS "durationSec", question_started_at AS "questionStartedAt",
                     reveal_started_at AS "revealStartedAt", created_at AS "createdAt"`,
          [comp.id, comp.questionIndex, nextIdx]
        );
        if (res.rows[0]) {
          comp = res.rows[0] as typeof competitions.$inferSelect;
        }
      }
    }
  }

  return comp;
}

function summarizePlayerStats(
  p: typeof competitionPlayers.$inferSelect,
  currentQKey: string
) {
  const answers = p.answers ?? {};
  const entries = Object.values(answers);
  const correctCount = entries.filter((e) => e.correct).length;
  const responseTimes = entries
    .filter((e) => e.correct && typeof e.responseMs === "number")
    .map((e) => e.responseMs as number);
  const totalResponseMs = responseTimes.reduce((sum, ms) => sum + ms, 0);
  const avgResponseMs =
    responseTimes.length > 0
      ? Math.round(totalResponseMs / responseTimes.length)
      : null;

  const currentAns = answers[currentQKey] ?? null;

  return {
    id: p.id,
    name: p.name,
    score: p.score,
    correctCount,
    totalResponseMs,
    avgResponseMs,
    answeredCurrent: currentAns !== null,
    currentAnswer: currentAns,
  };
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

    const rawPlayers = await db
      .select()
      .from(competitionPlayers)
      .where(eq(competitionPlayers.competitionId, compRows[0].id))
      .orderBy(asc(competitionPlayers.id));

    const comp = await syncCompetitionProgress(compRows[0], rawPlayers);
    const currentQ =
      COMPETITION_QUESTIONS[comp.questionIndex] ?? COMPETITION_QUESTIONS[0];
    const qKey = String(comp.questionIndex);
    const nowMs = Date.now();
    const durationSec = Math.max(10, comp.durationSec || 20);
    const durationMs = durationSec * 1000;

    let secondsLeft = durationSec;
    if (comp.status === "question" && comp.questionStartedAt) {
      const startedMs = new Date(comp.questionStartedAt).getTime();
      secondsLeft = Math.max(
        0,
        Math.ceil((startedMs + durationMs - nowMs) / 1000)
      );
    } else if (comp.status === "reveal") {
      secondsLeft = 0;
    }

    let revealSecondsLeft = 0;
    if (comp.status === "reveal" && comp.revealStartedAt) {
      const rStart = new Date(comp.revealStartedAt).getTime();
      revealSecondsLeft = Math.max(
        0,
        Math.ceil((rStart + REVEAL_DURATION_MS - nowMs) / 1000)
      );
    }

    const summarizedPlayers = rawPlayers
      .map((p) => summarizePlayerStats(p, qKey))
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.totalResponseMs !== b.totalResponseMs) {
          return a.totalResponseMs - b.totalResponseMs;
        }
        return a.id - b.id;
      });

    const shuffledOptions = seededShuffleOptions(
      comp.code,
      comp.questionIndex,
      currentQ.options
    );

    return Response.json({
      ok: true,
      competition: {
        id: comp.id,
        code: comp.code,
        classroom: comp.classroom,
        status: comp.status,
        questionIndex: comp.questionIndex,
        totalQuestions: COMPETITION_QUESTIONS.length,
        durationSec,
        secondsLeft,
        revealSecondsLeft,
        questionStartedAt: comp.questionStartedAt
          ? new Date(comp.questionStartedAt).toISOString()
          : null,
        serverNow: new Date(nowMs).toISOString(),
        question: {
          id: currentQ.id,
          prompt: currentQ.prompt,
          options: shuffledOptions,
          page: currentQ.page,
          answer:
            comp.status === "reveal" || comp.status === "finished"
              ? currentQ.answer
              : undefined,
        },
        players: summarizedPlayers,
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
          revealStartedAt: null,
        })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "reveal") {
      const players = await db
        .select()
        .from(competitionPlayers)
        .where(eq(competitionPlayers.competitionId, comp.id));
      await markUnansweredAsTimedOut(comp.id, String(comp.questionIndex), players);
      await db
        .update(competitions)
        .set({ status: "reveal", revealStartedAt: new Date() })
        .where(eq(competitions.id, comp.id));
    } else if (body.action === "next") {
      const nextIdx = comp.questionIndex + 1;
      if (nextIdx >= COMPETITION_QUESTIONS.length) {
        await db
          .update(competitions)
          .set({ status: "finished", revealStartedAt: null })
          .where(eq(competitions.id, comp.id));
      } else {
        await db
          .update(competitions)
          .set({
            status: "question",
            questionIndex: nextIdx,
            questionStartedAt: new Date(),
            revealStartedAt: null,
          })
          .where(eq(competitions.id, comp.id));
      }
    } else if (body.action === "finish") {
      await db
        .update(competitions)
        .set({ status: "finished", revealStartedAt: null })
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
      const allPlayers = await db
        .select()
        .from(competitionPlayers)
        .where(eq(competitionPlayers.competitionId, comp.id));

      const syncedComp = await syncCompetitionProgress(comp, allPlayers);
      if (syncedComp.status !== "question") {
        return Response.json(
          {
            ok: false,
            timedOut: true,
            error: "انتهى وقت السؤال! تم احتساب الإجابة خطأ",
          },
          { status: 400 }
        );
      }

      const player = allPlayers.find((p) => p.id === playerId);
      if (!player) {
        return Response.json({ ok: false, error: "لاعب غير موجود" }, { status: 404 });
      }

      const qKey = String(syncedComp.questionIndex);
      if (player.answers && player.answers[qKey] !== undefined) {
        const existing = player.answers[qKey];
        return Response.json({
          ok: true,
          alreadyAnswered: true,
          correct: existing.correct,
          points: existing.points,
          timedOut: Boolean(existing.timedOut),
        });
      }

      const nowMs = Date.now();
      const durationMs = Math.max(10, syncedComp.durationSec || 20) * 1000;
      const startedMs = syncedComp.questionStartedAt
        ? new Date(syncedComp.questionStartedAt).getTime()
        : nowMs;
      const elapsedMs = Math.max(0, nowMs - startedMs);

      const q =
        COMPETITION_QUESTIONS[syncedComp.questionIndex] ??
        COMPETITION_QUESTIONS[0];
      const correct = option === q.answer;
      const points = correct ? computeSpeedPoints(elapsedMs, durationMs) : 0;

      const nextAnswers: Record<string, CompetitionAnswerRecord> = {
        ...(player.answers ?? {}),
        [qKey]: {
          option,
          correct,
          points,
          responseMs: elapsedMs,
          timedOut: false,
        },
      };

      await db
        .update(competitionPlayers)
        .set({
          score: player.score + points,
          answers: nextAnswers,
        })
        .where(eq(competitionPlayers.id, player.id));

      player.answers = nextAnswers;

      // Check if all joined players have now answered -> auto-reveal and advance
      const allAnsweredNow =
        allPlayers.length > 0 &&
        allPlayers.every((p) => p.answers && p.answers[qKey] !== undefined);

      if (allAnsweredNow) {
        await pool.query(
          `UPDATE competitions
           SET status = 'reveal', reveal_started_at = NOW()
           WHERE id = $1 AND status = 'question' AND question_index = $2`,
          [syncedComp.id, syncedComp.questionIndex]
        );
      }

      return Response.json({
        ok: true,
        correct,
        points,
        responseMs: elapsedMs,
        allAnswered: allAnsweredNow,
      });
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
