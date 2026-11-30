"use client";

import { TopThreePodium } from "@/components/TopThreePodium";
import { shuffleArray } from "@/lib/lesson-data";
import {
  playCountdownMusicNote,
  playCustomOrSynthEffect,
  playQuestionResultSound,
  unlockAudioContext,
} from "@/lib/sound-client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface PlayerCompetitionState {
  code: string;
  status: "lobby" | "question" | "reveal" | "finished";
  questionIndex: number;
  totalQuestions: number;
  durationSec: number;
  secondsLeft: number;
  question: {
    id: number;
    prompt: string;
    options: Array<{ id: number; text: string }>;
    answer?: number;
  };
  players: Array<{
    id: number;
    name: string;
    score: number;
    correctCount: number;
    avgResponseMs: number | null;
    answeredCurrent: boolean;
    currentAnswer: {
      option: number;
      correct: boolean;
      points: number;
      responseMs?: number;
      timedOut?: boolean;
    } | null;
  }>;
}

export default function PlayCompetitionRoomPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";

  const [comp, setComp] = useState<PlayerCompetitionState | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [player, setPlayer] = useState<{ id: number; name: string } | null>(
    null
  );
  const [nameInput, setNameInput] = useState("");
  const [joining, setJoining] = useState(false);

  // Per-question shuffled options on each student's device
  const [shuffledOptions, setShuffledOptions] = useState<
    Array<{ id: number; text: string }>
  >([]);
  const [localAnswered, setLocalAnswered] = useState<
    Record<
      number,
      {
        optionId: number;
        correct?: boolean;
        points?: number;
        timedOut?: boolean;
      }
    >
  >({});
  const [displaySeconds, setDisplaySeconds] = useState(20);
  const [muted, setMuted] = useState(false);
  const lastBeepKeyRef = useRef<string>("");
  const lastFeedbackQRef = useRef<number>(-1);
  const finishedCelebratedRef = useRef(false);

  const poll = useCallback(async () => {
    if (!code) return;
    try {
      const res = await fetch(`/api/competitions/${code}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      const json = await res.json();
      if (json?.ok && json?.competition) {
        setComp(json.competition);
        setDisplaySeconds(json.competition.secondsLeft ?? 0);
      }
    } catch {}
  }, [code]);

  useEffect(() => {
    void poll();
    const intervalMs = comp?.status === "lobby" ? 1500 : 1000;
    const id = window.setInterval(() => void poll(), intervalMs);
    return () => window.clearInterval(id);
  }, [poll, comp?.status]);

  // Smooth local timer
  useEffect(() => {
    if (comp?.status !== "question") return;
    const id = window.setInterval(() => {
      setDisplaySeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [comp?.status, comp?.questionIndex]);

  // Musical countdown tick on student device (until student submits answer)
  useEffect(() => {
    if (
      !comp ||
      !player ||
      comp.status !== "question" ||
      displaySeconds <= 0 ||
      localAnswered[comp.questionIndex] !== undefined
    ) {
      return;
    }
    const key = `${comp.questionIndex}:${displaySeconds}`;
    if (lastBeepKeyRef.current === key) return;
    lastBeepKeyRef.current = key;
    playCountdownMusicNote(displaySeconds, 0.55, muted);
  }, [comp, player, displaySeconds, localAnswered, muted]);

  // Shuffle options locally whenever the question changes
  useEffect(() => {
    if (!comp?.question?.options) return;
    setShuffledOptions(shuffleArray(comp.question.options));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comp?.questionIndex, comp?.question?.id]);

  // Audio feedback when question reveals or finishes
  useEffect(() => {
    if (!comp || !player) return;
    const me = comp.players.find((p) => p.id === player.id);

    if (
      comp.status === "reveal" &&
      lastFeedbackQRef.current !== comp.questionIndex
    ) {
      lastFeedbackQRef.current = comp.questionIndex;
      const ans = me?.currentAnswer;
      playQuestionResultSound(Boolean(ans?.correct), {}, 0.75, muted);
    }

    if (comp.status === "finished" && !finishedCelebratedRef.current) {
      finishedCelebratedRef.current = true;
      const myRank = comp.players.findIndex((p) => p.id === player.id);
      if (myRank >= 0 && myRank < 3) {
        playCustomOrSynthEffect("complete", {}, 0.85, muted);
      }
    }
  }, [comp, player, muted]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    unlockAudioContext();
    const cleaned = nameInput.trim();
    if (cleaned.length < 2) return;
    setJoining(true);
    try {
      const res = await fetch(`/api/competitions/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "join", name: cleaned }),
      });
      const json = await res.json();
      if (res.ok && json?.player) {
        setPlayer(json.player);
      }
    } finally {
      setJoining(false);
    }
  }

  async function submitChoice(optionId: number) {
    unlockAudioContext();
    if (!player || !comp || comp.status !== "question") return;
    const qIdx = comp.questionIndex;
    if (localAnswered[qIdx] !== undefined) return;

    setLocalAnswered((prev) => ({
      ...prev,
      [qIdx]: { optionId },
    }));

    try {
      const res = await fetch(`/api/competitions/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "answer",
          playerId: player.id,
          option: optionId,
        }),
      });
      const json = await res.json().catch(() => ({}));
      setLocalAnswered((prev) => ({
        ...prev,
        [qIdx]: {
          optionId: json?.timedOut ? -1 : optionId,
          correct: Boolean(json?.correct),
          points: Number(json?.points ?? 0),
          timedOut: Boolean(json?.timedOut),
        },
      }));
      await poll();
    } catch {}
  }

  if (notFound) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-md p-8 text-center space-y-4">
          <div className="text-5xl">❓</div>
          <h1 className="text-2xl font-black text-mosque-deep">
            كود المسابقة غير موجود
          </h1>
          <Link href="/play" className="btn-primary">
            إدخال كود آخر
          </Link>
        </section>
      </main>
    );
  }

  if (!player) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card w-full max-w-md animate-pop p-8 text-center space-y-4">
          <div className="text-5xl">🧑🕌</div>
          <h1 className="text-2xl font-black text-mosque-deep">
            غرفة المسابقة #{code}
          </h1>
          <form onSubmit={handleJoin} className="space-y-4">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="اكتب اسمك للانضمام"
              required
              autoFocus
              className="w-full rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3 text-center text-xl font-bold outline-none focus:border-mosque-teal"
            />
            <button
              type="submit"
              disabled={joining}
              className="btn-primary w-full py-3.5 text-lg"
            >
              {joining ? "⏳ جارٍ الانضمام..." : "انضم الآن"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (!comp || comp.status === "lobby") {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-md p-8 text-center space-y-3">
          <div className="animate-float text-5xl">🕌</div>
          <h2 className="text-2xl font-black text-mosque-deep">
            أهلاً يا {player.name}!
          </h2>
          <p className="font-bold text-slate-500">
            تم انضمامك بنجاح. انتظر بدء المعلم للسؤال الأول على السبورة...
          </p>
        </section>
      </main>
    );
  }

  const me = comp.players.find((p) => p.id === player.id);

  if (comp.status === "finished") {
    const myRank = comp.players.findIndex((p) => p.id === player.id) + 1;
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 space-y-6">
        <section className="card animate-pop p-6 sm:p-8 text-center space-y-4">
          <div className="text-6xl">
            {myRank === 1
              ? "🥇👑"
              : myRank === 2
                ? "🥈🎉"
                : myRank === 3
                  ? "🥉🌟"
                  : "🏆"}
          </div>
          <h2 className="text-2xl font-black text-mosque-deep sm:text-3xl">
            انتهت المسابقة يا {player.name}!
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            <span className="rounded-full bg-mosque-mint px-4 py-1.5 text-base font-black text-mosque-deep">
              🏅 رصيدك: {me?.score ?? 0} نقطة
            </span>
            {myRank > 0 && (
              <span className="rounded-full bg-amber-100 px-4 py-1.5 text-base font-black text-amber-900">
                🎯 ترتيبك: المركز {myRank} من {comp.players.length}
              </span>
            )}
          </div>

          <TopThreePodium
            players={comp.players}
            totalQuestions={comp.totalQuestions}
            highlightPlayerId={player.id}
          />

          <div className="pt-2">
            <Link href="/" className="btn-primary px-8 py-3">
              🏠 العودة لصفحة الدرس
            </Link>
          </div>
        </section>
      </main>
    );
  }

  const localChoice = localAnswered[comp.questionIndex];
  const serverChoice = me?.currentAnswer;
  const chosenOptionId = serverChoice?.option ?? localChoice?.optionId;
  const hasAnswered = chosenOptionId !== undefined || Boolean(serverChoice);
  const timedOutWithoutAnswer = Boolean(
    serverChoice?.timedOut ||
      localChoice?.timedOut ||
      (comp.status === "reveal" && !hasAnswered)
  );
  const displayOpts =
    shuffledOptions.length > 0 ? shuffledOptions : comp.question.options;
  const durationSec = comp.durationSec || 20;
  const timerPercent = Math.max(
    0,
    Math.min(100, Math.round((displaySeconds / durationSec) * 100))
  );

  return (
    <main className="mx-auto max-w-xl px-4 py-8 space-y-5">
      <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-black text-mosque-deep">🧑 {player.name}</p>
          <p className="text-xs font-bold text-amber-700">
            ⭐ نقاطك: {me?.score ?? 0}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              unlockAudioContext();
              setMuted((m) => !m);
            }}
            className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-xs font-black text-mosque-deep cursor-pointer"
          >
            {muted ? "🔇" : "🎵"}
          </button>
          <span className="rounded-full bg-mosque-mint px-3 py-1 text-xs font-black text-mosque-deep">
            السؤال {comp.questionIndex + 1} / {comp.totalQuestions}
          </span>
          {comp.status === "question" && (
            <span
              className={`rounded-full px-3 py-1 text-sm font-black ${
                displaySeconds <= 5
                  ? "animate-pulse bg-rose-100 text-rose-700"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              ⏱️ {displaySeconds} ث
            </span>
          )}
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            comp.status === "reveal"
              ? "bg-emerald-500"
              : displaySeconds <= 5
                ? "bg-rose-500"
                : "bg-mosque-teal"
          }`}
          style={{
            width: comp.status === "reveal" ? "100%" : `${timerPercent}%`,
          }}
        />
      </div>

      <section className="card p-6 space-y-4">
        <h2 className="font-amiri text-2xl font-bold text-mosque-deep">
          {comp.question.prompt}
        </h2>

        <div className="space-y-3">
          {displayOpts.map((opt) => {
            const isPicked = chosenOptionId === opt.id;
            const isCorrectReveal =
              comp.status === "reveal" && comp.question.answer === opt.id;
            const isWrongPicked =
              comp.status === "reveal" &&
              isPicked &&
              comp.question.answer !== opt.id;

            let cls =
              "border-emerald-100 bg-white text-slate-800 hover:border-mosque-teal hover:bg-mosque-mint/40";
            if (isCorrectReveal) {
              cls = "border-emerald-500 bg-emerald-100 text-emerald-950";
            } else if (isWrongPicked) {
              cls = "border-rose-400 bg-rose-50 text-rose-900";
            } else if (isPicked) {
              cls = "border-mosque-teal bg-mosque-mint text-mosque-deep";
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={hasAnswered || comp.status !== "question" || displaySeconds <= 0}
                onClick={() => void submitChoice(opt.id)}
                className={`w-full rounded-2xl border-2 p-4 text-right text-base font-black transition cursor-pointer disabled:cursor-default ${cls}`}
              >
                {opt.text} {isCorrectReveal ? " ✅" : isWrongPicked ? " ❌" : ""}
              </button>
            );
          })}
        </div>

        {/* Status Banner */}
        {comp.status === "question" && hasAnswered && !timedOutWithoutAnswer && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-center text-sm font-black text-mosque-deep">
            ✅ تم تسجيل إجابتك! بانتظار بقية زملائك للانتقال تلقائياً...
          </div>
        )}

        {comp.status === "reveal" && (
          <div
            className={`rounded-2xl border-2 p-4 text-center font-black ${
              timedOutWithoutAnswer
                ? "border-rose-300 bg-rose-50 text-rose-800"
                : serverChoice?.correct
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-rose-300 bg-rose-50 text-rose-800"
            }`}
          >
            {timedOutWithoutAnswer ? (
              <p>⏰ انتهى الوقت ولم تُجب! احتُسبت الإجابة خطأ (0 نقطة)</p>
            ) : serverChoice?.correct ? (
              <p>
                🎉 أحسنت! إجابة صحيحة — كسبت +{serverChoice.points} نقطة{" "}
                {typeof serverChoice.responseMs === "number"
                  ? `(السرعة: ${(serverChoice.responseMs / 1000).toFixed(1)} ث)`
                  : ""}
              </p>
            ) : (
              <p>❌ إجابة غير صحيحة (0 نقطة) — انتبه للسؤال التالي!</p>
            )}
            <p className="mt-1 text-xs font-bold opacity-80">
              ⏳ جارٍ الانتقال للسؤال التالي تلقائياً...
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
