"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

interface PlayerCompetitionState {
  code: string;
  status: "lobby" | "question" | "reveal" | "finished";
  questionIndex: number;
  totalQuestions: number;
  question: {
    id: number;
    prompt: string;
    options: string[];
    answer?: number;
  };
  players: Array<{
    id: number;
    name: string;
    score: number;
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
  const [answeredQ, setAnsweredQ] = useState<Record<number, number>>({});
  const [joining, setJoining] = useState(false);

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
      }
    } catch {}
  }, [code]);

  useEffect(() => {
    void poll();
    const id = window.setInterval(() => void poll(), 2000);
    return () => window.clearInterval(id);
  }, [poll]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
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

  async function submitChoice(optIdx: number) {
    if (!player || !comp || answeredQ[comp.questionIndex] !== undefined) return;
    setAnsweredQ((prev) => ({ ...prev, [comp.questionIndex]: optIdx }));
    try {
      await fetch(`/api/competitions/${code}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "answer",
          playerId: player.id,
          option: optIdx,
        }),
      });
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

  if (comp.status === "finished") {
    const me = comp.players.find((p) => p.id === player.id);
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-md p-8 text-center space-y-4">
          <div className="text-6xl">🏆</div>
          <h2 className="text-2xl font-black text-mosque-deep">
            انتهت المسابقة يا {player.name}!
          </h2>
          <p className="text-xl font-black text-mosque-teal">
            رصيدك: {me?.score ?? 0} نقطة
          </p>
          <Link href="/" className="btn-primary">
            🏠 العودة لصفحة الدرس
          </Link>
        </section>
      </main>
    );
  }

  const chosen = answeredQ[comp.questionIndex];

  return (
    <main className="mx-auto max-w-xl px-4 py-8 space-y-5">
      <div className="card p-5 flex items-center justify-between">
        <span className="font-black text-mosque-deep">🧑 {player.name}</span>
        <span className="rounded-full bg-mosque-mint px-3 py-1 text-xs font-black text-mosque-deep">
          السؤال {comp.questionIndex + 1} / {comp.totalQuestions}
        </span>
      </div>

      <section className="card p-6 space-y-4">
        <h2 className="font-amiri text-2xl font-bold text-mosque-deep">
          {comp.question.prompt}
        </h2>

        <div className="space-y-3">
          {comp.question.options.map((opt, idx) => {
            const isPicked = chosen === idx;
            const isCorrect =
              comp.status === "reveal" && comp.question.answer === idx;
            return (
              <button
                key={idx}
                type="button"
                disabled={chosen !== undefined || comp.status !== "question"}
                onClick={() => void submitChoice(idx)}
                className={`w-full rounded-2xl border-2 p-4 text-right text-base font-black transition ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                    : isPicked
                      ? "border-mosque-teal bg-mosque-mint text-mosque-deep"
                      : "border-emerald-100 bg-white text-slate-800 hover:border-mosque-teal"
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {chosen !== undefined && comp.status === "question" && (
          <p className="text-center text-sm font-black text-mosque-teal">
            ✅ تم إرسال إجابتك! انتظر إعلان النتيجة على السبورة...
          </p>
        )}
      </section>
    </main>
  );
}
