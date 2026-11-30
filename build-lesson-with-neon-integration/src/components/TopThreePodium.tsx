"use client";

export interface PodiumPlayer {
  id: number;
  name: string;
  score: number;
  correctCount?: number;
  avgResponseMs?: number | null;
}

export function TopThreePodium({
  players,
  totalQuestions,
  highlightPlayerId,
}: {
  players: PodiumPlayer[];
  totalQuestions: number;
  highlightPlayerId?: number | null;
}) {
  const top1 = players[0] ?? null;
  const top2 = players[1] ?? null;
  const top3 = players[2] ?? null;

  function formatSpeed(ms: number | null | undefined) {
    if (typeof ms !== "number" || ms <= 0) return null;
    return `${(ms / 1000).toFixed(1)} ث`;
  }

  return (
    <div className="space-y-6">
      {/* Podium Stage */}
      <div className="mx-auto flex max-w-3xl items-end justify-center gap-3 px-2 pt-8 sm:gap-6">
        {/* 2nd Place (Right in RTL) */}
        <div className="flex w-1/3 flex-col items-center">
          {top2 ? (
            <>
              <div
                className={`mb-2 w-full rounded-2xl border-2 p-3 text-center shadow-sm ${
                  highlightPlayerId === top2.id
                    ? "border-mosque-teal bg-mosque-mint"
                    : "border-slate-300 bg-white"
                }`}
              >
                <div className="text-3xl sm:text-4xl">🥈</div>
                <p className="mt-1 truncate text-sm font-black text-slate-800 sm:text-lg">
                  {top2.name}
                </p>
                <p className="text-base font-black text-slate-600 sm:text-xl">
                  {top2.score} نقطة
                </p>
                {typeof top2.correctCount === "number" && (
                  <p className="text-[11px] font-bold text-slate-500">
                    ✓ {top2.correctCount}/{totalQuestions}
                    {formatSpeed(top2.avgResponseMs)
                      ? ` • ⚡ ${formatSpeed(top2.avgResponseMs)}`
                      : ""}
                  </p>
                )}
              </div>
              <div className="flex h-28 w-full flex-col items-center justify-center rounded-t-3xl border-2 border-b-0 border-slate-300 bg-gradient-to-b from-slate-200 to-slate-300 text-3xl font-black text-slate-700 shadow-inner sm:h-32">
                <span>٢</span>
                <span className="text-xs font-extrabold">المركز الثاني</span>
              </div>
            </>
          ) : (
            <div className="flex h-24 w-full items-center justify-center rounded-t-3xl border-2 border-b-0 border-dashed border-slate-200 bg-slate-50 text-xs font-bold text-slate-400">
              المركز الثاني
            </div>
          )}
        </div>

        {/* 1st Place (Center, Tallest Gold Podium) */}
        <div className="flex w-1/3 flex-col items-center">
          {top1 ? (
            <>
              <div
                className={`relative mb-2 w-full rounded-3xl border-2 p-3.5 text-center shadow-lg ${
                  highlightPlayerId === top1.id
                    ? "border-mosque-teal bg-amber-50 ring-4 ring-amber-300"
                    : "border-amber-400 bg-gradient-to-b from-amber-50 to-white"
                }`}
              >
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 animate-float text-4xl">
                  👑
                </span>
                <div className="mt-2 text-4xl sm:text-5xl">🥇</div>
                <p className="mt-1 truncate text-base font-black text-mosque-deep sm:text-xl">
                  {top1.name}
                </p>
                <p className="text-lg font-black text-amber-600 sm:text-2xl">
                  {top1.score} نقطة
                </p>
                {typeof top1.correctCount === "number" && (
                  <p className="text-xs font-bold text-amber-900">
                    ✓ {top1.correctCount}/{totalQuestions}
                    {formatSpeed(top1.avgResponseMs)
                      ? ` • ⚡ ${formatSpeed(top1.avgResponseMs)}`
                      : ""}
                  </p>
                )}
              </div>
              <div className="flex h-36 w-full flex-col items-center justify-center rounded-t-3xl border-2 border-b-0 border-amber-400 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-4xl font-black text-mosque-deep shadow-lg sm:h-44">
                <span>١</span>
                <span className="text-xs font-black sm:text-sm">
                  البطل الأول
                </span>
              </div>
            </>
          ) : null}
        </div>

        {/* 3rd Place (Left in RTL) */}
        <div className="flex w-1/3 flex-col items-center">
          {top3 ? (
            <>
              <div
                className={`mb-2 w-full rounded-2xl border-2 p-3 text-center shadow-sm ${
                  highlightPlayerId === top3.id
                    ? "border-mosque-teal bg-mosque-mint"
                    : "border-orange-300 bg-white"
                }`}
              >
                <div className="text-3xl sm:text-4xl">🥉</div>
                <p className="mt-1 truncate text-sm font-black text-slate-800 sm:text-lg">
                  {top3.name}
                </p>
                <p className="text-base font-black text-orange-700 sm:text-xl">
                  {top3.score} نقطة
                </p>
                {typeof top3.correctCount === "number" && (
                  <p className="text-[11px] font-bold text-slate-500">
                    ✓ {top3.correctCount}/{totalQuestions}
                    {formatSpeed(top3.avgResponseMs)
                      ? ` • ⚡ ${formatSpeed(top3.avgResponseMs)}`
                      : ""}
                  </p>
                )}
              </div>
              <div className="flex h-20 w-full flex-col items-center justify-center rounded-t-3xl border-2 border-b-0 border-orange-300 bg-gradient-to-b from-orange-200 to-amber-600/40 text-2xl font-black text-orange-950 shadow-inner sm:h-24">
                <span>٣</span>
                <span className="text-xs font-extrabold">المركز الثالث</span>
              </div>
            </>
          ) : (
            <div className="flex h-16 w-full items-center justify-center rounded-t-3xl border-2 border-b-0 border-dashed border-slate-200 bg-slate-50 text-xs font-bold text-slate-400">
              المركز الثالث
            </div>
          )}
        </div>
      </div>

      {/* Remaining Leaderboard */}
      {players.length > 0 && (
        <div className="mx-auto max-w-2xl space-y-2 text-right">
          <p className="text-sm font-black text-mosque-deep">
            📊 ترتيب جميع المشاركين ({players.length}):
          </p>
          <ol className="space-y-2">
            {players.map((p, idx) => (
              <li
                key={p.id}
                className={`flex items-center justify-between rounded-2xl border px-4 py-2.5 text-sm font-black sm:text-base ${
                  highlightPlayerId === p.id
                    ? "border-mosque-teal bg-mosque-mint text-mosque-deep"
                    : "border-emerald-100 bg-white text-slate-800"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 text-center">
                    {idx === 0
                      ? "🥇"
                      : idx === 1
                        ? "🥈"
                        : idx === 2
                          ? "🥉"
                          : `${idx + 1}.`}
                  </span>
                  <span>{p.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  {typeof p.correctCount === "number" && (
                    <span className="text-xs font-bold text-slate-500">
                      ✓ {p.correctCount}/{totalQuestions}
                    </span>
                  )}
                  {formatSpeed(p.avgResponseMs) && (
                    <span className="text-xs font-bold text-amber-700">
                      ⚡ {formatSpeed(p.avgResponseMs)}
                    </span>
                  )}
                  <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-mosque-teal">
                    {p.score} نقطة
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
