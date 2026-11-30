"use client";

import { LessonIllustration } from "@/components/LessonIllustrations";
import {
  calcPointsForTries,
  randomPraise,
  randomRetry,
  shuffleArray,
  type LearnBlock,
  type StationSlide,
} from "@/lib/lesson-data";
import type { AppSettings } from "@/lib/settings";
import {
  getSlideSoundSlotKey,
  playCustomOrSynthEffect,
  speakNarration,
  stopAllAudio,
  type CustomSoundMeta,
} from "@/lib/sound-client";
import { useEffect, useMemo, useState } from "react";

interface StationPlayerProps {
  station: StationSlide;
  stationNumber: number;
  totalStations: number;
  settings: AppSettings;
  customSounds: Record<string, CustomSoundMeta>;
  muted: boolean;
  isLast: boolean;
  presenterMode?: boolean;
  onComplete: (result: { points: number; tries: number; correct: boolean }) => void;
}

export function StationPlayer({
  station,
  stationNumber,
  totalStations,
  settings,
  customSounds,
  muted,
  isLast,
  presenterMode = false,
  onComplete,
}: StationPlayerProps) {
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [earnedPoints, setEarnedPoints] = useState(station.maxPoints);
  const [feedback, setFeedback] = useState<{
    tone: "ok" | "err";
    text: string;
  } | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const customSlideText = settings.sound.customTexts?.[station.key]?.trim();
  const ttsText =
    customSlideText && customSlideText.length > 0
      ? customSlideText
      : "tts" in station && station.tts
        ? station.tts
        : station.title;
  const hasCustomAudio = Boolean(customSounds[getSlideSoundSlotKey(station.key)]);

  // Reset per slide and optionally auto-play narration
  useEffect(() => {
    setTries(0);
    setDone(false);
    setEarnedPoints(station.maxPoints);
    setFeedback(null);
    stopAllAudio();
    setIsSpeaking(false);

    if (settings.sound.autoPlay && !muted && (hasCustomAudio || settings.sound.tts)) {
      setIsSpeaking(true);
      speakNarration(station.key, ttsText, customSounds, {
        volume: settings.sound.volume,
        rate: settings.sound.rate,
        muted,
        ttsEnabled: settings.sound.tts || hasCustomAudio,
        onEnded: () => setIsSpeaking(false),
      });
    }
    return () => {
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key, station.maxPoints]);

  function playEffect(kind: "correct" | "wrong") {
    if (!settings.sound.effects) return;
    playCustomOrSynthEffect(kind, customSounds, settings.sound.volume, muted);
  }

  function handleSpeak(text: string) {
    if (isSpeaking) {
      stopAllAudio();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakNarration(station.key, text, customSounds, {
      volume: settings.sound.volume,
      rate: settings.sound.rate,
      muted,
      ttsEnabled: true,
      onEnded: () => setIsSpeaking(false),
    });
  }

  function markIncorrect(customMsg?: string) {
    setTries((prev) => prev + 1);
    setShakeTick((t) => t + 1);
    playEffect("wrong");
    setFeedback({
      tone: "err",
      text: customMsg ?? randomRetry(),
    });
  }

  function markSolved(customExplain?: string, forceFirstTry = false) {
    const finalTries = forceFirstTry ? 1 : tries + 1;
    const pts = calcPointsForTries(station.maxPoints, finalTries);
    setTries(finalTries);
    setEarnedPoints(pts);
    setDone(true);
    playEffect("correct");
    setFeedback({
      tone: "ok",
      text: customExplain ? `${randomPraise()} — ${customExplain}` : randomPraise(),
    });
  }

  return (
    <section
      key={`${station.key}-${shakeTick}`}
      className={`card animate-pop overflow-hidden p-5 sm:p-8 ${
        feedback?.tone === "err" && !done ? "animate-shake" : ""
      }`}
    >
      {/* Top Meta Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mosque-mint px-3.5 py-1 text-xs font-black text-mosque-deep sm:text-sm">
            <span>{station.icon}</span>
            <span>
              الشريحة {stationNumber} من {totalStations}
            </span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900 sm:text-sm">
            📖 الكتاب {station.page}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800 sm:text-sm">
            🏅 {station.maxPoints} نقاط
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleSpeak(ttsText)}
          className={`px-3.5 py-1.5 text-xs sm:text-sm transition ${
            isSpeaking
              ? "rounded-2xl border-2 border-mosque-teal bg-mosque-teal font-black text-white shadow cursor-pointer"
              : "btn-ghost"
          }`}
        >
          {isSpeaking
            ? "⏹ إيقاف الصوت"
            : hasCustomAudio
              ? "🎙️ استمع بصوت المعلم"
              : "🔊 استمع للشريحة"}
        </button>
      </div>

      {/* Title */}
      <div className="mt-4">
        <h2 className="font-amiri text-3xl font-bold text-mosque-deep sm:text-4xl">
          {station.title}
        </h2>
        <p className="mt-1 text-sm font-bold text-slate-500 sm:text-base">
          {station.subtitle}
        </p>
      </div>

      {/* Slide Content Renderer */}
      <div className="mt-6">
        {station.type === "learn-check" && (
          <LearnCheckView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "textbook-fill" && (
          <TextbookFillView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "order-duas" && (
          <OrderDuasView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "story-mcq" && (
          <StoryMcqView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "behavior-opinion" && (
          <BehaviorOpinionView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "match-dua" && (
          <MatchDuaView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "hadith-eval" && (
          <HadithEvalView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onListen={() => handleSpeak(station.tts)}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}

        {station.type === "truefalse" && (
          <TrueFalseView
            station={station}
            done={done}
            presenterMode={presenterMode}
            onWrong={markIncorrect}
            onSolved={markSolved}
          />
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`mt-6 rounded-2xl border-2 px-5 py-3.5 text-base font-extrabold sm:text-lg ${
            feedback.tone === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Next / Finish Action */}
      {done && !presenterMode && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-5">
          <p className="text-sm font-black text-mosque-green sm:text-base">
            🌟 كسبتَ {earnedPoints} من {station.maxPoints} نقطة في هذه الشريحة!
          </p>
          <button
            type="button"
            onClick={() =>
              onComplete({
                points: earnedPoints,
                tries: Math.max(1, tries),
                correct: tries <= 1,
              })
            }
            className="btn-primary px-8 py-3.5 text-lg"
          >
            {isLast ? "🏆 عرض النتيجة والشهادة" : "الشَّرِيحَةُ التَّالِيَةُ ⬅"}
          </button>
        </div>
      )}
    </section>
  );
}

function renderBlock(block: LearnBlock, idx: number) {
  if (block.kind === "image") {
    return (
      <figure
        key={idx}
        className="overflow-hidden rounded-3xl border-2 border-emerald-100 bg-white shadow-sm"
      >
        <LessonIllustration
          scene={block.scene}
          alt={block.alt}
          className="h-64 sm:h-80 w-full"
        />
        {block.caption && (
          <figcaption className="bg-mosque-mint/60 px-4 py-2.5 text-center text-sm font-extrabold text-mosque-deep">
            {block.caption}
          </figcaption>
        )}
      </figure>
    );
  }

  if (block.kind === "hadith") {
    return (
      <div
        key={idx}
        className="rounded-3xl border-2 border-mosque-teal/30 bg-gradient-to-br from-mosque-mint/70 via-white to-mosque-sand/60 p-6 text-center shadow-sm"
      >
        {block.narrator && (
          <p className="text-base font-extrabold text-slate-700 sm:text-lg">
            {block.narrator}
          </p>
        )}
        <p className="hadith-text mt-2 text-2xl font-bold text-mosque-teal sm:text-4xl">
          {block.text}
        </p>
        <p className="mt-3 inline-block rounded-full bg-white px-4 py-1 text-xs font-black text-slate-500 border border-emerald-100">
          📚 {block.source}
        </p>
      </div>
    );
  }

  if (block.kind === "highlight") {
    return (
      <div
        key={idx}
        className="rounded-3xl border-2 border-mosque-teal/30 bg-mosque-mint/50 p-5"
      >
        <p className="inline-block rounded-xl bg-mosque-teal px-4 py-1.5 text-base font-black text-white">
          {block.title}
        </p>
        <p className="mt-3 text-lg font-extrabold leading-relaxed text-mosque-deep">
          {block.text}
        </p>
      </div>
    );
  }

  if (block.kind === "list") {
    return (
      <div
        key={idx}
        className="rounded-3xl border border-emerald-200 bg-white p-5 space-y-3"
      >
        {block.title && (
          <p className="text-lg font-black text-mosque-deep">{block.title}</p>
        )}
        <ul className="space-y-2.5">
          {block.items.map((item, i) => (
            <li
              key={i}
              className="rounded-2xl bg-emerald-50/60 px-4 py-3 text-base font-extrabold text-slate-800 sm:text-lg"
            >
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (block.kind === "enrichment") {
    return (
      <div
        key={idx}
        className="rounded-3xl border-2 border-[#b77729]/50 bg-[#fffaf0] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <span className="rounded-2xl bg-[#b77729] px-5 py-1.5 text-base font-black text-white shadow">
            ✨ إثراء — ص ٧٥
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {block.items.map((item, i) => (
            <div
              key={i}
              className="flex flex-col justify-between rounded-2xl border border-[#b77729]/30 bg-white p-4 shadow-sm"
            >
              <div>
                <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                  {item.badge}
                </span>
                <p className="mt-3 text-base font-extrabold leading-relaxed text-slate-800">
                  {item.intro}
                </p>
                <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50/80 p-3.5 text-center">
                  <p className="hadith-text text-xl font-bold text-[#9a5b13] sm:text-2xl">
                    « {item.dua} »
                  </p>
                </div>
              </div>
              <LessonIllustration
                scene={item.scene}
                alt={item.badge}
                className="mt-4 w-full rounded-xl border border-amber-100"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

function LearnCheckView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "learn-check" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const q = station.checkQuestion;
  const [selected, setSelected] = useState<number | null>(null);
  const [shuffledOptions, setShuffledOptions] = useState<
    Array<{ text: string; origIdx: number }>
  >(() => (q ? q.options.map((text, origIdx) => ({ text, origIdx })) : []));

  useEffect(() => {
    setSelected(null);
    if (q) {
      setShuffledOptions(
        shuffleArray(q.options.map((text, origIdx) => ({ text, origIdx })))
      );
    } else {
      setShuffledOptions([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key]);

  return (
    <div className="space-y-5">
      {station.blocks.map((b, i) => renderBlock(b, i))}

      {q ? (
        <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-lg font-black text-mosque-deep sm:text-xl">
              ❓ سُؤَالُ التَّثْبِيتِ: {q.prompt}
            </p>
            {presenterMode && !done && (
              <button
                type="button"
                onClick={() => {
                  setSelected(q.answer);
                  onSolved(q.explain, true);
                }}
                className="btn-gold px-3 py-1.5 text-xs"
              >
                ✨ إظهار الإجابة
              </button>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {shuffledOptions.map((opt) => {
              const isChosen = selected === opt.origIdx;
              const isCorrect = opt.origIdx === q.answer;
              let cls =
                "border-emerald-200 bg-white text-slate-800 hover:border-mosque-teal hover:bg-mosque-mint/40";
              if (done && isCorrect) {
                cls = "border-emerald-500 bg-emerald-100 text-emerald-950";
              } else if (isChosen && !isCorrect) {
                cls = "border-rose-400 bg-rose-50 text-rose-900";
              }
              return (
                <button
                  key={opt.origIdx}
                  type="button"
                  disabled={done}
                  onClick={() => {
                    setSelected(opt.origIdx);
                    if (opt.origIdx === q.answer) {
                      onSolved(q.explain);
                    } else {
                      onWrong();
                    }
                  }}
                  className={`rounded-2xl border-2 px-4 py-3.5 text-right text-base font-black transition sm:text-lg ${cls}`}
                >
                  {opt.text}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        !done && (
          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={() => onSolved("قرأتَ الشريحةَ بتمعنٍ واستفدتَ منها!", true)}
              className="btn-primary px-8 py-3 text-lg"
            >
              ✅ قرأتُ وفهمتُ الشريحة
            </button>
          </div>
        )
      )}
    </div>
  );
}

function TextbookFillView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "textbook-fill" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [filled, setFilled] = useState<Record<number, string>>({});
  const [shuffledBank, setShuffledBank] = useState<string[]>(station.bank);

  useEffect(() => {
    setFilled({});
    setShuffledBank(shuffleArray(station.bank));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key]);

  // Find first unfilled card index
  const activeCardIdx = station.cards.findIndex((_, i) => !filled[i]);

  function handlePickWord(word: string) {
    if (done || activeCardIdx === -1) return;
    const targetCard = station.cards[activeCardIdx];
    const blankSeg = targetCard.segments.find(
      (s): s is { blank: string } => typeof s === "object" && "blank" in s
    );
    if (!blankSeg) return;

    if (word === blankSeg.blank) {
      const next = { ...filled, [activeCardIdx]: word };
      setFilled(next);
      if (Object.keys(next).length === station.cards.length) {
        onSolved(station.success);
      }
    } else {
      onWrong("تَأَمَّلِ الصُّورَةَ جَيِّدًا: بِأَيِّ قَدَمٍ نَدْخُلُ وَبِأَيِّ قَدَمٍ نَخْرُجُ؟");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-mosque-mint/60 px-4 py-3">
        <p className="text-sm font-black text-mosque-deep sm:text-base">
          ✍️ {station.prompt}
        </p>
        {presenterMode && !done && (
          <button
            type="button"
            onClick={() => {
              const all: Record<number, string> = {};
              station.cards.forEach((c, idx) => {
                const b = c.segments.find(
                  (s): s is { blank: string } =>
                    typeof s === "object" && "blank" in s
                );
                if (b) all[idx] = b.blank;
              });
              setFilled(all);
              onSolved(station.success, true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار الحل
          </button>
        )}
      </div>

      {/* Word Bank */}
      {!done && (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-mosque-teal/40 bg-white p-4">
          <span className="text-sm font-black text-slate-500">
            اضغط على الكلمة لملء الفراغ المضيء:
          </span>
          {shuffledBank.map((word) => {
            const used = Object.values(filled).includes(word);
            return (
              <button
                key={word}
                type="button"
                disabled={used}
                onClick={() => handlePickWord(word)}
                className={`rounded-2xl border-2 px-6 py-2.5 text-xl font-black transition ${
                  used
                    ? "border-slate-200 bg-slate-100 text-slate-400 opacity-50"
                    : "border-mosque-gold bg-mosque-sand text-mosque-deep shadow hover:-translate-y-0.5 hover:bg-amber-200"
                }`}
              >
                {word}
              </button>
            );
          })}
        </div>
      )}

      {/* Two Textbook Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {station.cards.map((card, idx) => {
          const isCurrent = idx === activeCardIdx && !done;
          const val = filled[idx];
          return (
            <div
              key={idx}
              className={`rounded-3xl border-2 bg-white p-5 transition ${
                isCurrent
                  ? "border-mosque-teal ring-4 ring-emerald-100"
                  : "border-emerald-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-mosque-teal px-3.5 py-1 text-xs font-black text-white">
                  {card.badge}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {card.footnote}
                </span>
              </div>

              <LessonIllustration
                scene={card.scene}
                alt={card.imageAlt}
                className="mt-3 w-full rounded-2xl border border-emerald-100"
              />

              <p className="mt-4 text-base font-black text-rose-700 sm:text-lg">
                {card.redQuestion}
              </p>

              <p className="mt-2 flex flex-wrap items-center gap-2 text-lg font-extrabold text-slate-800">
                {card.segments.map((seg, sIdx) =>
                  typeof seg === "string" ? (
                    <span key={sIdx}>{seg}</span>
                  ) : (
                    <span
                      key={sIdx}
                      className={`inline-flex min-w-28 items-center justify-center rounded-xl border-2 px-4 py-1 text-xl font-black ${
                        val
                          ? "border-emerald-500 bg-emerald-100 text-emerald-900"
                          : isCurrent
                            ? "animate-pulse border-mosque-gold bg-amber-50 text-amber-800"
                            : "border-slate-300 bg-slate-50 text-slate-400"
                      }`}
                    >
                      {val ?? "..............."}
                    </span>
                  )
                )}
              </p>

              <div className="mt-4 rounded-2xl border border-amber-300 bg-gradient-to-l from-amber-100/90 to-amber-50 px-4 py-3">
                <span className="text-xs font-black text-amber-900">
                  {card.duaLabel}
                </span>
                <p className="hadith-text mt-1 text-center text-xl font-bold text-slate-900 sm:text-2xl">
                  « {card.duaText} »
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderDuasView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "order-duas" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [taskIdx, setTaskIdx] = useState(0);
  const [chosen, setChosen] = useState<string[]>([]);
  const currentTask = station.tasks[taskIdx] ?? station.tasks[0];
  const [pool, setPool] = useState<string[]>(currentTask.chunks);

  useEffect(() => {
    setTaskIdx(0);
    setChosen([]);
  }, [station.key]);

  useEffect(() => {
    setPool(shuffleArray(currentTask.chunks));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key, taskIdx]);

  function handleSelectChunk(chunk: string) {
    if (done) return;
    const expected = currentTask.chunks[chosen.length];
    if (chunk === expected) {
      const nextChosen = [...chosen, chunk];
      setChosen(nextChosen);
      if (nextChosen.length === currentTask.chunks.length) {
        if (taskIdx + 1 < station.tasks.length) {
          setTimeout(() => {
            setTaskIdx((i) => i + 1);
            setChosen([]);
          }, 450);
        } else {
          onSolved(station.success);
        }
      }
    } else {
      onWrong("تَذَكَّرْ تَرْتِيبَ كَلِمَاتِ الدُّعَاءِ وَجَرِّبِ الكَلِمَةَ التَّالِيَةَ الصَّحِيحَةَ!");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-extrabold text-slate-700">{station.prompt}</p>
        {presenterMode && !done && (
          <button
            type="button"
            onClick={() => {
              setTaskIdx(station.tasks.length - 1);
              setChosen(station.tasks[station.tasks.length - 1].chunks);
              onSolved(station.success, true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار الترتيب
          </button>
        )}
      </div>

      {/* Progress Indicator for the 2 Duas */}
      <div className="flex gap-2">
        {station.tasks.map((t, i) => (
          <span
            key={i}
            className={`rounded-full px-4 py-1 text-xs font-black ${
              done || i < taskIdx
                ? "bg-emerald-500 text-white"
                : i === taskIdx
                  ? "bg-mosque-teal text-white"
                  : "bg-slate-100 text-slate-500"
            }`}
          >
            {t.label} {done || i < taskIdx ? "✓" : ""}
          </span>
        ))}
      </div>

      <div className="rounded-3xl border-2 border-mosque-teal/30 bg-mosque-mint/40 p-5 sm:p-6">
        <p className="text-lg font-black text-mosque-deep">{currentTask.label}</p>
        <p className="text-sm font-bold text-slate-600">{currentTask.hint}</p>

        {/* Assembled Slots */}
        <div className="mt-4 flex min-h-16 flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-emerald-300 bg-white p-4">
          {chosen.length === 0 ? (
            <span className="text-sm font-bold text-slate-400">
              اضغط على الكلمات بالترتيب لتكوين الدعاء هنا...
            </span>
          ) : (
            chosen.map((c, idx) => (
              <span
                key={idx}
                className="animate-pop rounded-xl bg-emerald-600 px-4 py-2 font-amiri text-2xl font-bold text-white shadow"
              >
                {c}
              </span>
            ))
          )}
        </div>

        {/* Clickable Word Chunks */}
        {!done && (
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {pool.map((chunk, idx) => {
              const used = chosen.includes(chunk);
              return (
                <button
                  key={`${chunk}-${idx}`}
                  type="button"
                  disabled={used}
                  onClick={() => handleSelectChunk(chunk)}
                  className={`rounded-2xl border-2 px-5 py-2.5 font-amiri text-2xl font-bold transition ${
                    used
                      ? "border-slate-200 bg-slate-100 text-slate-300"
                      : "border-amber-300 bg-amber-50 text-mosque-deep shadow-sm hover:-translate-y-0.5 hover:bg-amber-100"
                  }`}
                >
                  {chunk}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StoryMcqView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "story-mcq" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [shuffledOptions, setShuffledOptions] = useState<
    Array<{ text: string; origIdx: number }>
  >(() =>
    station.question.options.map((text, origIdx) => ({ text, origIdx }))
  );

  useEffect(() => {
    setSelected(null);
    setShuffledOptions(
      shuffleArray(
        station.question.options.map((text, origIdx) => ({ text, origIdx }))
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key]);

  return (
    <div className="space-y-5">
      <div className="grid items-center gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3 rounded-3xl border-2 border-mosque-teal/30 bg-mosque-mint/40 p-5 sm:p-6">
          <span className="inline-block rounded-xl bg-mosque-teal px-4 py-1 text-sm font-black text-white">
            {station.badge}
          </span>
          <p className="mt-3 text-lg font-extrabold leading-loose text-slate-800 sm:text-xl">
            {station.story}
          </p>
          <p className="mt-3 text-base font-black text-mosque-deep sm:text-lg">
            {station.questionPrompt}
          </p>
        </div>

        <div className="lg:col-span-2">
          <LessonIllustration
            scene={station.scene}
            alt={station.title}
            className="h-60 sm:h-64 w-full rounded-3xl border-2 border-emerald-100 shadow-md"
          />
        </div>
      </div>

      {presenterMode && !done && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSelected(station.question.answer);
              onSolved(station.question.explain, true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار الإجابة المناسبة
          </button>
        </div>
      )}

      <div className="space-y-3">
        {shuffledOptions.map((opt) => {
          const isChosen = selected === opt.origIdx;
          const isCorrect = opt.origIdx === station.question.answer;
          let cls =
            "border-mosque-teal/30 bg-[#eaf6f6] text-[#124e66] hover:border-mosque-teal hover:bg-mosque-mint";
          if (done && isCorrect) {
            cls = "border-emerald-500 bg-emerald-100 text-emerald-950 shadow-md";
          } else if (isChosen && !isCorrect) {
            cls = "border-rose-400 bg-rose-50 text-rose-900";
          }

          return (
            <button
              key={opt.origIdx}
              type="button"
              disabled={done}
              onClick={() => {
                setSelected(opt.origIdx);
                if (opt.origIdx === station.question.answer) {
                  onSolved(station.question.explain);
                } else {
                  onWrong("فَكِّرْ يَا بَطَلُ: المَسْجِدُ بَيْتُ اللَّهِ لِلْعِبَادَةِ وَالهُدُوءِ وَلَيْسَ لِلَّعِبِ!");
                }
              }}
              className={`flex w-full items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4 text-right text-base font-black transition sm:text-lg ${cls}`}
            >
              <span>{opt.text}</span>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-current text-sm">
                {done && isCorrect ? "✓" : isChosen && !isCorrect ? "✗" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function BehaviorOpinionView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "behavior-opinion" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [solvedMap, setSolvedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setSolvedMap({});
  }, [station.key]);

  function chooseVerdict(itemId: number, isCorrectChoice: boolean) {
    if (done || solvedMap[itemId]) return;
    if (isCorrectChoice) {
      const next = { ...solvedMap, [itemId]: true };
      setSolvedMap(next);
      if (Object.keys(next).length === station.items.length) {
        onSolved(station.success);
      }
    } else {
      onWrong("هَلْ يَلِيقُ هَذَا السُّلُوكُ بِنَظَافَةِ المَسْجِدِ وَطِيبِ رَائِحَتِهِ؟ فَكِّرْ مَرَّةً أُخْرَى!");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-xl bg-mosque-teal px-4 py-1 text-sm font-black text-white">
          {station.badge}
        </span>
        {presenterMode && !done && (
          <button
            type="button"
            onClick={() => {
              const all: Record<number, boolean> = {};
              station.items.forEach((it) => {
                all[it.id] = true;
              });
              setSolvedMap(all);
              onSolved(station.success, true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار جميع الآراء
          </button>
        )}
      </div>

      <p className="text-base font-extrabold text-mosque-teal sm:text-lg">
        {station.prompt}
      </p>

      <div className="space-y-3">
        {station.items.map((item) => {
          const isItemDone = Boolean(solvedMap[item.id] || done);
          return (
            <div
              key={item.id}
              className={`rounded-2xl border-2 p-4 transition ${
                isItemDone
                  ? "border-emerald-300 bg-emerald-50/50"
                  : "border-emerald-100 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2.5 text-base font-black text-slate-800 sm:text-lg">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-mosque-teal text-sm font-black text-mosque-teal">
                    {item.id}
                  </span>
                  <span>{item.behavior}</span>
                </p>

                {!isItemDone && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => chooseVerdict(item.id, false)}
                      className="rounded-xl border-2 border-emerald-200 bg-white px-3.5 py-1.5 text-sm font-black text-emerald-700 hover:bg-emerald-50"
                    >
                      👍 سلوك صحيح
                    </button>
                    <button
                      type="button"
                      onClick={() => chooseVerdict(item.id, true)}
                      className="rounded-xl border-2 border-rose-200 bg-rose-50/70 px-3.5 py-1.5 text-sm font-black text-rose-700 hover:bg-rose-100"
                    >
                      👎 سلوك غير صحيح
                    </button>
                  </div>
                )}
              </div>

              {isItemDone ? (
                <p className="mt-2.5 rounded-xl border border-dashed border-emerald-400 bg-white px-4 py-2 text-sm font-extrabold text-emerald-900 sm:text-base">
                  ✍️ الرأي: {item.correctOpinion}
                </p>
              ) : (
                <p className="mt-2 text-xs font-bold text-slate-400">
                  ................................................................................................
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MatchDuaView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "match-dua" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [duaCards, setDuaCards] = useState(station.pairs);
  const [imageCards, setImageCards] = useState(() => [...station.pairs].reverse());
  const [activeDuaId, setActiveDuaId] = useState<string | null>(
    station.pairs[0]?.id ?? null
  );
  const [matched, setMatched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const shuffledDuas = shuffleArray(station.pairs);
    const shuffledImgs = shuffleArray(station.pairs);
    setDuaCards(shuffledDuas);
    setImageCards(shuffledImgs);
    setActiveDuaId(shuffledDuas[0]?.id ?? null);
    setMatched({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key]);

  function handleClickImage(targetId: string) {
    if (done || matched[targetId]) return;
    if (!activeDuaId) {
      onWrong("اضْغَطْ أَوَّلًا عَلَى بِطَاقَةِ الدُّعَاءِ فِي الأَعْلَى ثُمَّ اخْتَرِ الصُّورَةَ المُنَاسِبَةَ!");
      return;
    }
    if (activeDuaId === targetId) {
      const next = { ...matched, [targetId]: true };
      setMatched(next);
      const remaining = station.pairs.find((p) => !next[p.id]);
      setActiveDuaId(remaining ? remaining.id : null);
      if (Object.keys(next).length === station.pairs.length) {
        onSolved(station.success);
      }
    } else {
      onWrong("دَقِّقْ فِي الصُّورَةِ: هَلِ الشَّابُّ يَدْخُلُ إِلَى المَسْجِدِ أَمْ يَخْرُجُ مِنْهُ؟");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-extrabold text-slate-700">{station.prompt}</p>
        {presenterMode && !done && (
          <button
            type="button"
            onClick={() => {
              const all: Record<string, boolean> = {};
              station.pairs.forEach((p) => {
                all[p.id] = true;
              });
              setMatched(all);
              onSolved(station.success, true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار الربط الصحيح
          </button>
        )}
      </div>

      {/* Top Row: Dua Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {duaCards.map((pair) => {
          const isMatched = Boolean(matched[pair.id] || done);
          const isSelected = activeDuaId === pair.id && !isMatched;
          return (
            <button
              key={pair.id}
              type="button"
              disabled={isMatched}
              onClick={() => setActiveDuaId(pair.id)}
              className={`rounded-2xl border-2 px-5 py-4 text-center transition ${
                isMatched
                  ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                  : isSelected
                    ? "border-mosque-teal bg-amber-100 text-slate-900 ring-4 ring-emerald-100"
                    : "border-amber-200 bg-[#faecd8] text-slate-800 hover:border-amber-400"
              }`}
            >
              <p className="hadith-text text-xl font-bold sm:text-2xl">
                « {pair.dua} »
              </p>
              <span className="mt-1 inline-block text-xs font-black text-slate-600">
                {isMatched
                  ? "✅ تم الربط بنجاح"
                  : isSelected
                    ? "👇 اختر الصورة المناسبة بالأسفل"
                    : "اضغط لاختيار هذا الدعاء"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Row: Image Cards */}
      <div className="grid gap-5 sm:grid-cols-2">
        {imageCards.map((card) => {
          const isMatched = Boolean(matched[card.id] || done);
          return (
            <button
              key={card.id}
              type="button"
              disabled={isMatched}
              onClick={() => handleClickImage(card.id)}
              className={`group overflow-hidden rounded-3xl border-2 bg-white p-3 text-center transition ${
                isMatched
                  ? "border-emerald-500 bg-emerald-50"
                  : "border-emerald-200 hover:-translate-y-1 hover:border-mosque-teal hover:shadow-lg"
              }`}
            >
              <LessonIllustration
                scene={card.scene}
                alt={card.targetLabel}
                className="w-full rounded-2xl border border-emerald-100"
              />
              <p className="mt-3 text-base font-black text-mosque-deep">
                {card.footHint}
              </p>
              {isMatched && (
                <p className="mt-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-amiri text-lg font-bold text-white">
                  🔗 « {card.dua} »
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function HadithEvalView({
  station,
  done,
  presenterMode,
  onListen,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "hadith-eval" }>;
  done: boolean;
  presenterMode: boolean;
  onListen: () => void;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [readChecked, setReadChecked] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [shuffledOptions, setShuffledOptions] = useState<
    Array<{ text: string; origIdx: number }>
  >(() =>
    station.question.options.map((text, origIdx) => ({ text, origIdx }))
  );

  useEffect(() => {
    setReadChecked(false);
    setSelected(null);
    setShuffledOptions(
      shuffleArray(
        station.question.options.map((text, origIdx) => ({ text, origIdx }))
      )
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [station.key]);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border-2 border-mosque-teal/30 bg-gradient-to-br from-mosque-mint/60 via-white to-amber-50/50 p-6 text-center">
        <p className="text-lg font-black text-slate-700">
          {station.hadithPrefix}
        </p>
        <p className="hadith-text mt-2 text-2xl font-bold text-sky-700 sm:text-4xl">
          {station.hadithText}
        </p>
        <p className="mt-2 text-xs font-black text-slate-500">
          📚 {station.hadithSource}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              onListen();
              setReadChecked(true);
            }}
            className="btn-ghost px-4 py-2 text-sm"
          >
            🔊 ١. أستمع وأقرأ الحديث
          </button>
          <button
            type="button"
            onClick={() => setReadChecked(true)}
            className={`rounded-xl px-4 py-2 text-sm font-black transition ${
              readChecked || done
                ? "bg-emerald-600 text-white"
                : "bg-mosque-mint text-mosque-deep hover:bg-emerald-200"
            }`}
          >
            {readChecked || done ? "✅ تمّت قراءة الحديث" : "📖 أقرأُ الحديثَ"}
          </button>
        </div>
      </div>

      <div className="rounded-3xl border-2 border-emerald-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-black text-mosque-deep sm:text-xl">
            {station.question.prompt}
          </p>
          {presenterMode && !done && (
            <button
              type="button"
              onClick={() => {
                setReadChecked(true);
                setSelected(station.question.answer);
                onSolved(station.question.explain, true);
              }}
              className="btn-gold px-3 py-1.5 text-xs"
            >
              ✨ إظهار الإجابة
            </button>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {shuffledOptions.map((opt) => {
            const isChosen = selected === opt.origIdx;
            const isCorrect = opt.origIdx === station.question.answer;
            let cls =
              "border-emerald-200 bg-white text-slate-800 hover:border-mosque-teal hover:bg-mosque-mint/40";
            if (done && isCorrect) {
              cls = "border-emerald-500 bg-emerald-100 text-emerald-950";
            } else if (isChosen && !isCorrect) {
              cls = "border-rose-400 bg-rose-50 text-rose-900";
            }

            return (
              <button
                key={opt.origIdx}
                type="button"
                disabled={done}
                onClick={() => {
                  setReadChecked(true);
                  setSelected(opt.origIdx);
                  if (opt.origIdx === station.question.answer) {
                    onSolved(station.question.explain);
                  } else {
                    onWrong();
                  }
                }}
                className={`rounded-2xl border-2 px-4 py-3.5 text-right text-base font-black transition sm:text-lg ${cls}`}
              >
                {opt.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function TrueFalseView({
  station,
  done,
  presenterMode,
  onWrong,
  onSolved,
}: {
  station: Extract<StationSlide, { type: "truefalse" }>;
  done: boolean;
  presenterMode: boolean;
  onWrong: (msg?: string) => void;
  onSolved: (explain?: string, forceFirst?: boolean) => void;
}) {
  const [answers, setAnswers] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setAnswers({});
  }, [station.key]);

  function handleAnswer(idx: number, val: boolean) {
    if (done || answers[idx] !== undefined) return;
    const st = station.statements[idx];
    if (val === st.answer) {
      const next = { ...answers, [idx]: val };
      setAnswers(next);
      if (Object.keys(next).length === station.statements.length) {
        onSolved("أَتْمَمْتَ جَمِيعَ فِقْرَاتِ التَّقْوِيمِ بِنَجَاحٍ بَاهِرٍ!");
      }
    } else {
      onWrong(st.explain);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base font-extrabold text-mosque-deep sm:text-lg">
          {station.prompt}
        </p>
        {presenterMode && !done && (
          <button
            type="button"
            onClick={() => {
              const all: Record<number, boolean> = {};
              station.statements.forEach((s, idx) => {
                all[idx] = s.answer;
              });
              setAnswers(all);
              onSolved("تم عرض الإجابات النموذجية للتقويم!", true);
            }}
            className="btn-gold px-3 py-1.5 text-xs"
          >
            ✨ إظهار جميع الإشارات
          </button>
        )}
      </div>

      <div className="space-y-3">
        {station.statements.map((st, idx) => {
          const solved = answers[idx] !== undefined || done;
          return (
            <div
              key={idx}
              className={`rounded-2xl border-2 p-4 transition ${
                solved
                  ? "border-emerald-300 bg-emerald-50/50"
                  : "border-emerald-100 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-base font-black text-slate-800 sm:text-lg">
                  {st.text}
                </p>

                {solved ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-black ${
                      st.answer
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    {st.answer ? "✔ سلوك صحيح" : "✘ سلوك غير صحيح"}
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAnswer(idx, true)}
                      className="rounded-xl border-2 border-emerald-300 bg-emerald-50 px-4 py-2 text-base font-black text-emerald-800 transition hover:bg-emerald-600 hover:text-white"
                    >
                      ✔ صح
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAnswer(idx, false)}
                      className="rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-2 text-base font-black text-rose-800 transition hover:bg-rose-600 hover:text-white"
                    >
                      ✘ خطأ
                    </button>
                  </div>
                )}
              </div>

              {solved && (
                <p className="mt-2 text-xs font-bold text-slate-600 sm:text-sm">
                  💡 {st.explain}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
