"use client";

import { LESSON_SHORT_TITLE } from "@/lib/lesson-data";
import { playCustomOrSynthEffect } from "@/lib/sound-client";
import { teacherFetch } from "@/lib/teacher-token";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

interface LiveCompetition {
  id: number;
  code: string;
  classroom: string;
  status: "lobby" | "question" | "reveal" | "finished";
  questionIndex: number;
  totalQuestions: number;
  questionStartedAt: string | null;
  questionDurationSec: number;
  question: {
    id: number;
    prompt: string;
    options: string[];
    page: string;
    answer?: number;
  };
  players: Array<{
    id: number;
    name: string;
    score: number;
    answeredCurrent: boolean;
  }>;
}

const CONFETTI_COLORS = [
  "#d49b1f",
  "#0f766e",
  "#14959c",
  "#10b981",
  "#f59e0b",
  "#f43f5e",
];

function BoardConfetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: (i * 17) % 100,
        delay: (i % 9) * 0.4,
        duration: 3.4 + (i % 5) * 0.6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 9 + (i % 5) * 2.5,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {pieces.map((p, idx) => (
        <span
          key={idx}
          className="absolute -top-4 block animate-confetti rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.6,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function CompetitionBoardPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";
  const [comp, setComp] = useState<LiveCompetition | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [prevStatus, setPrevStatus] = useState<string | null>(null);

  const poll = useCallback(async () => {
    if (!code) return;
    try {
      const res = await fetch(`/api/competitions/${code}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json?.ok && json?.competition) {
        setComp(json.competition);
      }
    } catch {}
  }, [code]);

  useEffect(() => {
    void poll();
    const id = window.setInterval(() => void poll(), 1500);
    return () => window.clearInterval(id);
  }, [poll]);

  // Sound cue on reveal / finish
  useEffect(() => {
    if (!comp) return;
    if (prevStatus === "question" && comp.status === "reveal") {
      playCustomOrSynthEffect("correct", {}, 0.9, false);
    }
    if (prevStatus !== "finished" && comp.status === "finished") {
      playCustomOrSynthEffect("complete", {}, 0.95, false);
    }
    setPrevStatus(comp.status);
  }, [comp, prevStatus]);

  async function sendAction(action: "start" | "reveal" | "next" | "finish") {
    setBusyAction(true);
    try {
      await teacherFetch(`/api/competitions/${code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await poll();
    } catch {
      window.alert("تأكد من تسجيل الدخول كمعلم للتحكم بالمسابقة");
    } finally {
      setBusyAction(false);
    }
  }

  const joinUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/play/${code}`
      : `/play/${code}`;

  const timerSec = useMemo(() => {
    if (!comp || comp.status !== "question" || !comp.questionStartedAt)
      return comp?.questionDurationSec ?? 20;
    const elapsed =
      (Date.now() - new Date(comp.questionStartedAt).getTime()) / 1000;
    return Math.max(0, Math.ceil(comp.questionDurationSec - elapsed));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comp]);

  const answeredCount = comp
    ? comp.players.filter((p) => p.answeredCurrent).length
    : 0;

  return (
    <div className="min-h-screen pb-12">
      {comp?.status === "finished" && <BoardConfetti />}

      <header className="pattern-bg text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">
              📱 مسابقة الأجهزة الحية — {LESSON_SHORT_TITLE}
            </h1>
            <p className="text-xs font-bold text-emerald-100">
              خلط تلقائي للإجابات • نقاط بالسرعة • انتقال تلقائي عند إجابة
              الجميع أو انتهاء الوقت
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-2xl bg-amber-400 px-4 py-1.5 text-lg font-black text-mosque-deep">
              الكود: {code}
            </span>
            <Link
              href="/teacher"
              className="rounded-xl bg-white px-4 py-2 text-sm font-black text-mosque-deep"
            >
              ↩ لوحة المعلم
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6">
        {!comp ? (
          <div className="card p-8 text-center font-black text-mosque-deep">
            ⏳ جارٍ تحميل غرفة المسابقة...
          </div>
        ) : comp.status === "lobby" ? (
          <section className="card p-8 text-center space-y-5">
            <p className="text-lg font-bold text-slate-600">
              اطلب من الطلاب فتح صفحة{" "}
              <code className="rounded bg-mosque-mint px-2 py-1 font-black text-mosque-deep">
                {joinUrl}
              </code>{" "}
              أو إدخال الكود:
            </p>
            <div className="mx-auto inline-block rounded-3xl border-4 border-mosque-gold bg-mosque-sand px-10 py-5 text-6xl font-black tracking-widest text-mosque-deep">
              {comp.code}
            </div>

            <p className="text-xl font-black text-mosque-teal">
              👥 المتسابقون المنضمون ({comp.players.length}):
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {comp.players.length === 0 ? (
                <span className="text-sm font-bold text-slate-400">
                  بانتظار انضمام الطلاب...
                </span>
              ) : (
                comp.players.map((p) => (
                  <span
                    key={p.id}
                    className="animate-pop rounded-full bg-mosque-mint px-4 py-2 text-base font-black text-mosque-deep"
                  >
                    🧑 {p.name}
                  </span>
                ))
              )}
            </div>

            <div className="pt-4">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void sendAction("start")}
                className="btn-primary px-10 py-4 text-xl"
              >
                🚀 ابدأ السؤال الأول
              </button>
            </div>
          </section>
        ) : comp.status === "finished" ? (
          /* ───────────── منصة التتويج للثلاثة الأوائل ───────────── */
          <section className="card animate-pop overflow-hidden p-6 text-center sm:p-10 space-y-6">
            <div className="text-5xl">🎉🏆🎉</div>
            <h2 className="font-amiri text-4xl font-bold text-mosque-deep sm:text-5xl">
              منصة تتويج أبطال المسابقة
            </h2>

            {/* Podium */}
            <div className="mx-auto flex max-w-2xl items-end justify-center gap-4 pt-4 sm:gap-6">
              {/* 2nd Place */}
              {comp.players[1] && (
                <div className="flex flex-1 flex-col items-center">
                  <span className="text-4xl">🥈</span>
                  <p className="mt-1 line-clamp-1 text-lg font-black text-slate-800">
                    {comp.players[1].name}
                  </p>
                  <p className="text-sm font-black text-slate-500">
                    {comp.players[1].score} نقطة
                  </p>
                  <div className="mt-3 flex h-28 w-full items-center justify-center rounded-t-3xl bg-gradient-to-b from-slate-200 to-slate-400 text-4xl font-black text-white shadow-inner">
                    2
                  </div>
                </div>
              )}

              {/* 1st Place */}
              {comp.players[0] && (
                <div className="flex flex-1 flex-col items-center">
                  <span className="animate-float text-5xl">🥇</span>
                  <p className="mt-1 line-clamp-1 text-xl font-black text-mosque-deep">
                    {comp.players[0].name}
                  </p>
                  <p className="text-base font-black text-amber-600">
                    {comp.players[0].score} نقطة
                  </p>
                  <div className="mt-3 flex h-40 w-full items-center justify-center rounded-t-3xl bg-gradient-to-b from-amber-300 to-amber-600 text-5xl font-black text-white shadow-lg">
                    1
                  </div>
                </div>
              )}

              {/* 3rd Place */}
              {comp.players[2] && (
                <div className="flex flex-1 flex-col items-center">
                  <span className="text-4xl">🥉</span>
                  <p className="mt-1 line-clamp-1 text-lg font-black text-slate-800">
                    {comp.players[2].name}
                  </p>
                  <p className="text-sm font-black text-slate-500">
                    {comp.players[2].score} نقطة
                  </p>
                  <div className="mt-3 flex h-20 w-full items-center justify-center rounded-t-3xl bg-gradient-to-b from-amber-700 to-amber-900 text-4xl font-black text-white shadow-inner">
                    3
                  </div>
                </div>
              )}
            </div>

            {/* Rest of leaderboard */}
            {comp.players.length > 3 && (
              <ol className="mx-auto max-w-lg space-y-2 pt-2 text-right">
                {comp.players.slice(3).map((p, idx) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-4 py-2 text-base font-black text-slate-700"
                  >
                    <span>
                      {idx + 4}. {p.name}
                    </span>
                    <span className="text-mosque-teal">{p.score} نقطة</span>
                  </li>
                ))}
              </ol>
            )}

            <Link href="/teacher" className="btn-primary px-8 py-3 text-lg">
              👨‍🏫 العودة إلى لوحة المعلم
            </Link>
          </section>
        ) : (
          /* ───────────── شاشة السؤال الحية على السبورة ───────────── */
          <section className="card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-mosque-mint px-4 py-1 text-sm font-black text-mosque-deep">
                السؤال {comp.questionIndex + 1} من {comp.totalQuestions} •{" "}
                {comp.question.page}
              </span>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-amber-100 px-4 py-1 text-sm font-black text-amber-900">
                  أجاب {answeredCount} من {comp.players.length} طالب
                </span>
                {comp.status === "question" && (
                  <span
                    className={`rounded-full px-4 py-1 text-base font-black ${
                      timerSec <= 5
                        ? "animate-pulse bg-rose-100 text-rose-700"
                        : "bg-mosque-mint text-mosque-deep"
                    }`}
                  >
                    ⏱️ {timerSec} ث
                  </span>
                )}
              </div>
            </div>

            {/* Progress Bar for Timer */}
            {comp.status === "question" && (
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ${
                    timerSec <= 5 ? "bg-rose-500" : "bg-mosque-teal"
                  }`}
                  style={{
                    width: `${(timerSec / comp.questionDurationSec) * 100}%`,
                  }}
                />
              </div>
            )}

            <h2 className="font-amiri text-3xl font-bold text-mosque-deep sm:text-4xl">
              {comp.question.prompt}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {comp.question.options.map((opt, idx) => {
                const isCorrect =
                  comp.status === "reveal" && comp.question.answer === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-2xl border-2 p-4 text-lg font-black transition ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-100 text-emerald-950 shadow-md"
                        : "border-emerald-100 bg-white text-slate-800"
                    }`}
                  >
                    {idx + 1}. {opt} {isCorrect ? " ✅" : ""}
                  </div>
                );
              })}
            </div>

            {comp.status === "reveal" && (
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-center text-base font-black text-emerald-900">
                ⏳ الانتقال تلقائياً إلى السؤال التالي خلال لحظات...
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-4">
              <div className="flex flex-wrap gap-2">
                {comp.players.slice(0, 6).map((p, idx) => (
                  <span
                    key={p.id}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700"
                  >
                    {idx + 1}. {p.name} ({p.score})
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {comp.status === "question" && (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void sendAction("reveal")}
                    className="btn-gold px-5 py-2.5"
                  >
                    ✨ إظهار الإجابة الآن
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void sendAction("next")}
                  className="btn-primary px-5 py-2.5"
                >
                  {comp.questionIndex + 1 >= comp.totalQuestions
                    ? "🏆 عرض منصة التتويج"
                    : "السؤال التالي ⬅"}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
