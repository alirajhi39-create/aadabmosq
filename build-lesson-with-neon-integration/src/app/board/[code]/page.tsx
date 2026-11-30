"use client";

import { LESSON_SHORT_TITLE } from "@/lib/lesson-data";
import { teacherFetch } from "@/lib/teacher-token";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

interface LiveCompetition {
  id: number;
  code: string;
  classroom: string;
  status: "lobby" | "question" | "reveal" | "finished";
  questionIndex: number;
  totalQuestions: number;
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

export default function CompetitionBoardPage() {
  const params = useParams<{ code: string }>();
  const code = params?.code ?? "";
  const [comp, setComp] = useState<LiveCompetition | null>(null);
  const [busyAction, setBusyAction] = useState(false);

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
    const id = window.setInterval(() => void poll(), 2000);
    return () => window.clearInterval(id);
  }, [poll]);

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

  return (
    <div className="min-h-screen pb-12">
      <header className="pattern-bg text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-black">
              📱 مسابقة الأجهزة الحية — {LESSON_SHORT_TITLE}
            </h1>
            <p className="text-xs font-bold text-emerald-100">
              يدخل الطلاب من أجهزتهم عبر الرابط أو الكود الرباعي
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
          <section className="card p-8 text-center space-y-5">
            <div className="text-6xl">🏆🎉</div>
            <h2 className="text-3xl font-black text-mosque-deep">
              الترتيب النهائي لأبطال المسابقة
            </h2>
            <ol className="mx-auto max-w-lg space-y-2.5 text-right">
              {comp.players.map((p, idx) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-white px-5 py-3 text-lg font-black"
                >
                  <span>
                    {idx === 0
                      ? "🥇"
                      : idx === 1
                        ? "🥈"
                        : idx === 2
                          ? "🥉"
                          : `${idx + 1}.`}{" "}
                    {p.name}
                  </span>
                  <span className="text-mosque-teal">{p.score} نقطة</span>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <section className="card p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-mosque-mint px-4 py-1 text-sm font-black text-mosque-deep">
                السؤال {comp.questionIndex + 1} من {comp.totalQuestions} •{" "}
                {comp.question.page}
              </span>
              <span className="rounded-full bg-amber-100 px-4 py-1 text-sm font-black text-amber-900">
                أجاب{" "}
                {comp.players.filter((p) => p.answeredCurrent).length} من{" "}
                {comp.players.length} طالب
              </span>
            </div>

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
                    className={`rounded-2xl border-2 p-4 text-lg font-black ${
                      isCorrect
                        ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                        : "border-emerald-100 bg-white text-slate-800"
                    }`}
                  >
                    {idx + 1}. {opt} {isCorrect ? " ✅" : ""}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-between gap-3 border-t border-emerald-100 pt-4">
              <div className="flex flex-wrap gap-2">
                {comp.players.slice(0, 5).map((p, idx) => (
                  <span
                    key={p.id}
                    className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700"
                  >
                    {idx + 1}. {p.name} ({p.score})
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                {comp.status === "question" ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void sendAction("reveal")}
                    className="btn-gold px-6 py-2.5"
                  >
                    ✨ إظهار الإجابة الصحيحة
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void sendAction("next")}
                    className="btn-primary px-6 py-2.5"
                  >
                    {comp.questionIndex + 1 >= comp.totalQuestions
                      ? "🏆 عرض النتائج النهائية"
                      : "السؤال التالي ⬅"}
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
