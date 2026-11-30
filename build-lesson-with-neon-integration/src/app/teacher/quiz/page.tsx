"use client";

import {
  COMPETITION_QUESTIONS,
  LESSON_SHORT_TITLE,
  shuffleArray,
} from "@/lib/lesson-data";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import {
  playCountdownMusicNote,
  playCustomOrSynthEffect,
  playQuestionResultSound,
  unlockAudioContext,
} from "@/lib/sound-client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export default function TwoTeamQuizPage() {
  const [teamAName, setTeamAName] = useState("فريق السكينة 🕌");
  const [teamBName, setTeamBName] = useState("فريق الوقار 🌟");
  const [scoreA, setScoreA] = useState(0);
  const [scoreB, setScoreB] = useState(0);
  const [started, setStarted] = useState(false);
  const [qIdx, setQIdx] = useState(0);
  const [turn, setTurn] = useState<"A" | "B">("A");
  const [selected, setSelected] = useState<number | null>(null);
  const [durationSec, setDurationSec] = useState(
    DEFAULT_SETTINGS.competition.seconds
  );
  const [secondsLeft, setSecondsLeft] = useState(
    DEFAULT_SETTINGS.competition.seconds
  );
  const [finished, setFinished] = useState(false);
  const [roundNonce, setRoundNonce] = useState(1);
  const [lastEarned, setLastEarned] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const lastBeepKeyRef = useRef<string>("");

  const currentQ = COMPETITION_QUESTIONS[qIdx] ?? COMPETITION_QUESTIONS[0];

  const [shuffledOptions, setShuffledOptions] = useState<
    Array<{ text: string; isCorrect: boolean }>
  >(() =>
    currentQ.options.map((text, idx) => ({
      text,
      isCorrect: idx === currentQ.answer,
    }))
  );

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          const norm = normalizeSettings(d.settings);
          setDurationSec(norm.competition.seconds);
          setSecondsLeft(norm.competition.seconds);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const indexed = currentQ.options.map((text, idx) => ({
      text,
      isCorrect: idx === currentQ.answer,
    }));
    setShuffledOptions(shuffleArray(indexed));
    setLastEarned(null);
  }, [currentQ, roundNonce]);

  // Countdown tick + musical sound
  useEffect(() => {
    if (!started || finished || selected !== null) return;
    if (secondsLeft <= 0) {
      playQuestionResultSound(false, {}, 0.8, muted);
      setSelected(-1);
      setLastEarned(0);
      return;
    }

    const key = `${roundNonce}:${qIdx}:${secondsLeft}`;
    if (lastBeepKeyRef.current !== key) {
      lastBeepKeyRef.current = key;
      playCountdownMusicNote(secondsLeft, 0.75, muted);
    }

    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [started, finished, selected, secondsLeft, qIdx, roundNonce, muted]);

  function handleAnswer(idx: number, isCorrect: boolean) {
    unlockAudioContext();
    if (selected !== null) return;
    setSelected(idx);
    if (isCorrect) {
      const ratio = Math.max(0, Math.min(1, secondsLeft / durationSec));
      const pts = Math.round(50 + 50 * ratio);
      setLastEarned(pts);
      playQuestionResultSound(true, {}, 0.85, muted);
      if (turn === "A") setScoreA((s) => s + pts);
      else setScoreB((s) => s + pts);
    } else {
      setLastEarned(0);
      playQuestionResultSound(false, {}, 0.85, muted);
    }
  }

  function handleNext() {
    unlockAudioContext();
    if (qIdx + 1 >= COMPETITION_QUESTIONS.length) {
      setFinished(true);
      playCustomOrSynthEffect("complete", {}, 0.9, muted);
      return;
    }
    setQIdx((i) => i + 1);
    setTurn((t) => (t === "A" ? "B" : "A"));
    setSelected(null);
    setSecondsLeft(durationSec);
  }

  return (
    <div className="min-h-screen pb-12" onClick={() => unlockAudioContext()}>
      <header className="pattern-bg text-white shadow">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">
              🏆 مسابقة المجموعتين — {LESSON_SHORT_TITLE}
            </h1>
            <p className="text-xs font-bold text-emerald-100">
              تنافس صفي مباشر على السبورة الذكية • خلط تلقائي ومؤثرات موسيقية
            </p>
          </div>
          <div className="flex items-center gap-2">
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
              {muted ? "🔇 صامت" : "🎵 الصوت مفعّل"}
            </button>
            <Link
              href="/teacher"
              className="rounded-xl bg-white px-4 py-2 text-sm font-black text-mosque-deep"
            >
              ↩ لوحة المعلم
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 pt-6">
        {/* Scoreboard */}
        <div className="grid grid-cols-2 gap-4">
          <div
            className={`card p-5 text-center transition ${
              started && !finished && turn === "A"
                ? "ring-4 ring-mosque-teal"
                : ""
            }`}
          >
            <p className="text-lg font-black text-mosque-deep">{teamAName}</p>
            <p className="mt-1 text-4xl font-black text-mosque-teal">
              {scoreA}
            </p>
            {started && !finished && turn === "A" && (
              <span className="mt-2 inline-block rounded-full bg-mosque-mint px-3 py-0.5 text-xs font-black text-mosque-deep">
                🎯 دور هذه المجموعة
              </span>
            )}
          </div>

          <div
            className={`card p-5 text-center transition ${
              started && !finished && turn === "B"
                ? "ring-4 ring-amber-400"
                : ""
            }`}
          >
            <p className="text-lg font-black text-mosque-deep">{teamBName}</p>
            <p className="mt-1 text-4xl font-black text-amber-600">{scoreB}</p>
            {started && !finished && turn === "B" && (
              <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-black text-amber-900">
                🎯 دور هذه المجموعة
              </span>
            )}
          </div>
        </div>

        {!started && (
          <section className="card mx-auto max-w-xl p-6 space-y-4 text-center">
            <h2 className="text-2xl font-black text-mosque-deep">
              تجهيز أسماء المجموعتين
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 text-right">
              <div>
                <label className="mb-1 block text-xs font-black text-slate-600">
                  المجموعة الأولى
                </label>
                <input
                  value={teamAName}
                  onChange={(e) => setTeamAName(e.target.value)}
                  className="w-full rounded-xl border-2 border-emerald-200 px-3.5 py-2.5 font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-black text-slate-600">
                  المجموعة الثانية
                </label>
                <input
                  value={teamBName}
                  onChange={(e) => setTeamBName(e.target.value)}
                  className="w-full rounded-xl border-2 border-amber-200 px-3.5 py-2.5 font-bold"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                unlockAudioContext();
                setStarted(true);
                setRoundNonce((r) => r + 1);
                setSecondsLeft(durationSec);
              }}
              className="btn-primary px-8 py-3.5 text-lg"
            >
              🚀 ابدأ المسابقة ({COMPETITION_QUESTIONS.length} أسئلة)
            </button>
          </section>
        )}

        {started && !finished && (
          <section className="card animate-pop p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-mosque-mint px-4 py-1 text-sm font-black text-mosque-deep">
                السؤال {qIdx + 1} من {COMPETITION_QUESTIONS.length} •{" "}
                {currentQ.page}
              </span>
              <span
                className={`rounded-full px-4 py-1 text-base font-black ${
                  secondsLeft <= 5
                    ? "bg-rose-100 text-rose-700 animate-pulse"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                🎵⏱️ {secondsLeft} ثانية
              </span>
            </div>

            <h2 className="font-amiri text-3xl font-bold text-mosque-deep sm:text-4xl">
              {currentQ.prompt}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {shuffledOptions.map((opt, idx) => {
                let cls =
                  "border-emerald-200 bg-white text-slate-800 hover:border-mosque-teal hover:bg-mosque-mint/50";
                if (selected !== null) {
                  if (opt.isCorrect) {
                    cls = "border-emerald-500 bg-emerald-100 text-emerald-950";
                  } else if (selected === idx) {
                    cls = "border-rose-400 bg-rose-50 text-rose-900";
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleAnswer(idx, opt.isCorrect)}
                    className={`rounded-2xl border-2 p-4 text-right text-lg font-black transition cursor-pointer ${cls}`}
                  >
                    {opt.text}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <span className="text-sm font-black text-mosque-deep">
                  {selected === -1
                    ? "⏰ انتهى الوقت! (0 نقطة)"
                    : lastEarned && lastEarned > 0
                      ? `🎉 إجابة صحيحة! +${lastEarned} نقطة حسب السرعة`
                      : "❌ إجابة غير صحيحة (0 نقطة)"}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  className="btn-primary px-8 py-3 text-lg"
                >
                  {qIdx + 1 >= COMPETITION_QUESTIONS.length
                    ? "🏆 إعلان الفائز"
                    : "السؤال التالي ⬅"}
                </button>
              </div>
            )}
          </section>
        )}

        {finished && (
          <section className="card animate-pop p-8 text-center space-y-4">
            <div className="text-6xl">🎉🏆🎉</div>
            <h2 className="text-3xl font-black text-mosque-deep">
              {scoreA > scoreB
                ? `الفائز: ${teamAName}!`
                : scoreB > scoreA
                  ? `الفائز: ${teamBName}!`
                  : "تعادل رائع بين المجموعتين!"}
            </h2>
            <p className="text-lg font-bold text-slate-600">
              {teamAName}: {scoreA} نقطة • {teamBName}: {scoreB} نقطة
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  unlockAudioContext();
                  setScoreA(0);
                  setScoreB(0);
                  setQIdx(0);
                  setTurn("A");
                  setSelected(null);
                  setFinished(false);
                  setRoundNonce((r) => r + 1);
                  setSecondsLeft(durationSec);
                }}
                className="btn-primary px-6 py-3"
              >
                🔁 جولة جديدة
              </button>
              <Link href="/teacher" className="btn-ghost px-6 py-3">
                👨‍🏫 العودة للوحة المعلم
              </Link>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
