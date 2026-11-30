"use client";

import { TopThreePodium } from "@/components/TopThreePodium";
import { LESSON_SHORT_TITLE } from "@/lib/lesson-data";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import {
  playCountdownMusicNote,
  playCustomOrSynthEffect,
  playQuestionResultSound,
  unlockAudioContext,
  type CustomSoundMeta,
} from "@/lib/sound-client";
import { teacherFetch } from "@/lib/teacher-token";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

interface LiveCompetition {
  id: number;
  code: string;
  classroom: string;
  status: "lobby" | "question" | "reveal" | "finished";
  questionIndex: number;
  totalQuestions: number;
  durationSec: number;
  secondsLeft: number;
  revealSecondsLeft: number;
  question: {
    id: number;
    prompt: string;
    options: Array<{ id: number; text: string }>;
    page: string;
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

export default function CompetitionBoardPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";
  const [comp, setComp] = useState<LiveCompetition | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [displaySeconds, setDisplaySeconds] = useState(20);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_SETTINGS.sound.volume);
  const [customSounds, setCustomSounds] = useState<
    Record<string, CustomSoundMeta>
  >({});

  const lastBeepKeyRef = useRef<string>("");
  const lastRevealedQRef = useRef<number>(-1);
  const finishedCelebratedRef = useRef(false);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          const norm = normalizeSettings(d.settings);
          setVolume(norm.sound.volume);
        }
      })
      .catch(() => {});

    fetch("/api/sounds", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.sounds) setCustomSounds(d.sounds);
      })
      .catch(() => {});
  }, []);

  const poll = useCallback(async () => {
    if (!code) return;
    try {
      const res = await fetch(`/api/competitions/${code}`, {
        cache: "no-store",
      });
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

  // Smooth local countdown synced with server
  useEffect(() => {
    if (comp?.status !== "question") return;
    const id = window.setInterval(() => {
      setDisplaySeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [comp?.status, comp?.questionIndex]);

  // Musical sound on every countdown tick
  useEffect(() => {
    if (!comp || comp.status !== "question" || displaySeconds <= 0) return;
    const key = `${comp.questionIndex}:${displaySeconds}`;
    if (lastBeepKeyRef.current === key) return;
    lastBeepKeyRef.current = key;
    playCountdownMusicNote(displaySeconds, volume, muted);
  }, [comp, displaySeconds, volume, muted]);

  // Result reveal sound when each question's student results appear
  useEffect(() => {
    if (!comp) return;
    if (
      comp.status === "reveal" &&
      lastRevealedQRef.current !== comp.questionIndex
    ) {
      lastRevealedQRef.current = comp.questionIndex;
      const anyCorrect = comp.players.some((p) => p.currentAnswer?.correct);
      playQuestionResultSound(anyCorrect, customSounds, volume, muted);
    }

    if (comp.status === "finished" && !finishedCelebratedRef.current) {
      finishedCelebratedRef.current = true;
      playCustomOrSynthEffect("complete", customSounds, volume, muted);
    }
  }, [comp, customSounds, volume, muted]);

  async function sendAction(action: "start" | "reveal" | "next" | "finish") {
    unlockAudioContext();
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

  const answeredCount = comp
    ? comp.players.filter((p) => p.answeredCurrent).length
    : 0;
  const correctInCurrent = comp
    ? comp.players.filter((p) => p.currentAnswer?.correct).length
    : 0;
  const totalPlayers = comp ? comp.players.length : 0;
  const allAnswered = totalPlayers > 0 && answeredCount === totalPlayers;
  const durationSec = comp?.durationSec || 20;
  const timerPercent = Math.max(
    0,
    Math.min(100, Math.round((displaySeconds / durationSec) * 100))
  );

  return (
    <div
      className="min-h-screen pb-12"
      onClick={() => unlockAudioContext()}
    >
      <header className="pattern-bg text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">
              📱 مسابقة الأجهزة الحية — {LESSON_SHORT_TITLE}
            </h1>
            <p className="text-xs font-bold text-emerald-100">
              عدّاد موسيقي تفاعلي • انتقال تلقائي عند إجابة الجميع أو انتهاء
              الوقت
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                unlockAudioContext();
                setMuted((m) => !m);
              }}
              className={`rounded-xl px-3.5 py-2 text-sm font-black transition cursor-pointer ${
                muted
                  ? "bg-rose-500/85 text-white"
                  : "bg-emerald-400 text-mosque-deep"
              }`}
            >
              {muted ? "🔇 الصوت مكتوم" : "🎵 الصوت مفعّل"}
            </button>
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

            <div className="mx-auto flex max-w-2xl flex-wrap justify-center gap-2 text-xs font-black text-mosque-deep">
              <span className="rounded-full bg-mosque-mint px-3.5 py-1.5">
                ⏱️ مدة السؤال: {comp.durationSec} ثانية
              </span>
              <span className="rounded-full bg-amber-100 px-3.5 py-1.5 text-amber-900">
                ⚡ حتى ١٠٠٠ نقطة للإجابة الأسرع
              </span>
              <span className="rounded-full bg-emerald-100 px-3.5 py-1.5 text-emerald-900">
                🎵 مؤثرات موسيقية للعداد والنتائج
              </span>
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
                🚀 ابدأ المسابقة ({comp.totalQuestions} أسئلة)
              </button>
            </div>
          </section>
        ) : comp.status === "finished" ? (
          <section className="card animate-pop p-6 sm:p-10 text-center space-y-6">
            <div>
              <div className="text-5xl sm:text-6xl">🏆🎉👑</div>
              <h2 className="mt-2 text-3xl font-black text-mosque-deep sm:text-4xl">
                منصة التتويج — الأوائل في المسابقة
              </h2>
              <p className="mt-1 text-sm font-bold text-slate-500">
                حُسبت النقاط بناءً على صحة الإجابة وسرعة الاستجابة
              </p>
            </div>

            <TopThreePodium
              players={comp.players}
              totalQuestions={comp.totalQuestions}
            />

            <div className="pt-2">
              <Link href="/teacher" className="btn-primary px-8 py-3">
                👨‍🏫 العودة إلى لوحة المعلم
              </Link>
            </div>
          </section>
        ) : (
          <section className="card p-6 sm:p-8 space-y-5">
            {/* Top Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-mosque-mint px-4 py-1 text-sm font-black text-mosque-deep">
                السؤال {comp.questionIndex + 1} من {comp.totalQuestions} •{" "}
                {comp.question.page}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-4 py-1 text-sm font-black text-emerald-900 border border-emerald-200">
                  أجاب {answeredCount} من {totalPlayers} طالب
                </span>

                {comp.status === "question" ? (
                  <span
                    className={`rounded-full px-4 py-1 text-base font-black ${
                      displaySeconds <= 5
                        ? "animate-pulse bg-rose-100 text-rose-700"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    🎵⏱️ {displaySeconds} ثانية
                  </span>
                ) : (
                  <span className="rounded-full bg-mosque-teal px-4 py-1 text-sm font-black text-white">
                    {allAnswered
                      ? "⚡ أجاب الجميع!"
                      : "⏰ انتهى الوقت!"}{" "}
                    ({correctInCurrent}/{totalPlayers} إجابة صحيحة)
                  </span>
                )}
              </div>
            </div>

            {/* Timer Progress Bar */}
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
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

            <h2 className="font-amiri text-3xl font-bold text-mosque-deep sm:text-4xl">
              {comp.question.prompt}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {comp.question.options.map((opt, idx) => {
                const isCorrect =
                  comp.status === "reveal" && comp.question.answer === opt.id;
                return (
                  <div
                    key={opt.id}
                    className={`rounded-2xl border-2 p-4 text-lg font-black transition ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-100 text-emerald-950 shadow-md"
                        : comp.status === "reveal"
                          ? "border-slate-200 bg-slate-50 text-slate-400"
                          : "border-emerald-100 bg-white text-slate-800"
                    }`}
                  >
                    {idx + 1}. {opt.text} {isCorrect ? " ✅" : ""}
                  </div>
                );
              })}
            </div>

            {/* Per-Question Student Results Strip on Reveal */}
            {comp.status === "reveal" && comp.players.length > 0 && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-2">
                <p className="text-sm font-black text-mosque-deep">
                  📊 نتيجة الطلاب في هذا السؤال (الانتقال تلقائياً للسؤال التالي...):
                </p>
                <div className="flex flex-wrap gap-2">
                  {comp.players.map((p) => {
                    const ans = p.currentAnswer;
                    return (
                      <span
                        key={p.id}
                        className={`rounded-full px-3 py-1 text-xs font-black ${
                          ans?.correct
                            ? "bg-emerald-600 text-white"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {ans?.correct ? "✓" : "✗"} {p.name}{" "}
                        {ans?.correct ? `+${ans.points}` : ans?.timedOut ? "(انتهى الوقت)" : "(0)"}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-4">
              <div className="flex flex-wrap gap-2">
                {comp.players.slice(0, 5).map((p, idx) => (
                  <span
                    key={p.id}
                    className={`rounded-full px-3 py-1 text-xs font-black ${
                      idx === 0
                        ? "bg-amber-100 text-amber-900"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}.`}{" "}
                    {p.name} ({p.score})
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {comp.status === "question" ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void sendAction("reveal")}
                    className="btn-gold px-5 py-2 text-sm"
                  >
                    ⏭️ كشف الإجابة الآن
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void sendAction("next")}
                    className="btn-primary px-5 py-2 text-sm"
                  >
                    {comp.questionIndex + 1 >= comp.totalQuestions
                      ? "🏆 عرض المنصة الآن"
                      : "⏭️ التالي فوراً"}
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
