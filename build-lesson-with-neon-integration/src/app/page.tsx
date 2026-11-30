"use client";

import {
  MosqueCertificate,
  MosqueHeroIllustration,
} from "@/components/MosqueHeroIllustration";
import { StationPlayer } from "@/components/StationPlayer";
import {
  calcPercent,
  calcStars,
  getGradeLabel,
  GRADE_TITLE,
  HERO_TITLE_BADGE,
  LESSON_NUMBER,
  LESSON_TITLE,
  PAGES_RANGE,
  STATIONS,
  SUBJECT_TITLE,
  TOPIC_CHIPS,
} from "@/lib/lesson-data";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type AppSettings,
} from "@/lib/settings";
import {
  playCustomOrSynthEffect,
  stopAllAudio,
  type CustomSoundMeta,
} from "@/lib/sound-client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const STORAGE_PROGRESS_KEY = "mosque_etiquette_student_progress_v1";

interface SavedStationRecord {
  points: number;
  maxPoints: number;
  tries: number;
  correct: boolean;
}

interface StudentProgress {
  attemptId: number | null;
  name: string;
  classroom: string;
  currentIndex: number;
  startedAt: number;
  completedAt: number | null;
  records: Record<string, SavedStationRecord>;
}

const CONFETTI_COLORS = [
  "#d49b1f",
  "#0f766e",
  "#14959c",
  "#10b981",
  "#f59e0b",
  "#f43f5e",
];

function ConfettiOverlay() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 50 }, (_, i) => ({
        left: (i * 19) % 100,
        delay: (i % 7) * 0.35,
        duration: 2.8 + (i % 4) * 0.5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 8 + (i % 5) * 2,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-50 overflow-hidden"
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

export default function StudentLessonPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [customSounds, setCustomSounds] = useState<
    Record<string, CustomSoundMeta>
  >({});
  const [dbReady, setDbReady] = useState(true);
  const [muted, setMuted] = useState(false);

  const [view, setView] = useState<"home" | "register" | "play" | "done">(
    "home"
  );
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [busyStart, setBusyStart] = useState(false);
  const [certName, setCertName] = useState("");
  const [syncWarning, setSyncWarning] = useState(false);

  // Student registration inputs
  const [inputName, setInputName] = useState("");
  const [inputClassroom, setInputClassroom] = useState(
    DEFAULT_SETTINGS.classrooms[0]
  );
  const [formErr, setFormErr] = useState("");

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          const norm = normalizeSettings(d.settings);
          setSettings(norm);
          setInputClassroom(norm.classrooms[0] ?? "شعبة أ");
        }
      })
      .catch(() => {});

    fetch("/api/sounds", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.sounds) setCustomSounds(d.sounds);
      })
      .catch(() => {});

    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setDbReady(Boolean(d?.ok)))
      .catch(() => setDbReady(false));

    try {
      const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StudentProgress;
        if (parsed && parsed.name) {
          setProgress(parsed);
          setCertName(parsed.name);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const activeSlides = useMemo(() => {
    const enabled = new Set(settings.enabledSlideKeys);
    const filtered = STATIONS.filter((s) => enabled.has(s.key));
    return filtered.length > 0 ? filtered : STATIONS;
  }, [settings.enabledSlideKeys]);

  const activeMaxScore = useMemo(
    () => activeSlides.reduce((sum, s) => sum + s.maxPoints, 0),
    [activeSlides]
  );

  function persistProgress(next: StudentProgress | null) {
    setProgress(next);
    if (typeof window === "undefined") return;
    try {
      if (next) {
        window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(STORAGE_PROGRESS_KEY);
      }
    } catch {}
  }

  async function handleStartJourney(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = inputName.trim().replace(/\s+/g, " ");
    if (cleaned.length < 2) {
      setFormErr("اكتب اسمك الثنائي أو الثلاثي من فضلك (حرفان على الأقل)");
      return;
    }
    setFormErr("");
    setBusyStart(true);
    setSyncWarning(false);

    let attemptId: number | null = null;
    try {
      const res = await fetch("/api/student/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleaned,
          classroom: inputClassroom,
          maxScore: activeMaxScore,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.attemptId) {
        attemptId = Number(data.attemptId);
      } else {
        setSyncWarning(true);
      }
    } catch {
      setSyncWarning(true);
    } finally {
      setBusyStart(false);
    }

    const fresh: StudentProgress = {
      attemptId,
      name: cleaned,
      classroom: inputClassroom,
      currentIndex: 0,
      startedAt: Date.now(),
      completedAt: null,
      records: {},
    };
    setCertName(cleaned);
    persistProgress(fresh);
    setView("play");
  }

  async function handleCompleteSlide(result: {
    points: number;
    tries: number;
    correct: boolean;
  }) {
    if (!progress) return;
    stopAllAudio();
    const currentSlide = activeSlides[progress.currentIndex];
    if (!currentSlide) return;

    const nextRecords: Record<string, SavedStationRecord> = {
      ...progress.records,
      [currentSlide.key]: {
        points: result.points,
        maxPoints: currentSlide.maxPoints,
        tries: result.tries,
        correct: result.correct,
      },
    };

    const canonicalIdx = STATIONS.findIndex((s) => s.key === currentSlide.key);

    if (progress.attemptId) {
      fetch("/api/student/station", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: progress.attemptId,
          stationIndex: canonicalIdx >= 0 ? canonicalIdx : progress.currentIndex,
          stationKey: currentSlide.key,
          stationTitle: currentSlide.title,
          icon: currentSlide.icon,
          points: result.points,
          maxPoints: currentSlide.maxPoints,
          tries: result.tries,
          correct: result.correct,
        }),
      }).catch(() => setSyncWarning(true));
    }

    const isLast = progress.currentIndex + 1 >= activeSlides.length;
    if (!isLast) {
      const updated: StudentProgress = {
        ...progress,
        currentIndex: progress.currentIndex + 1,
        records: nextRecords,
      };
      persistProgress(updated);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Completed all active slides!
    const finishedAt = Date.now();
    const totalScore = Object.values(nextRecords).reduce(
      (acc, r) => acc + r.points,
      0
    );
    const durationSec = Math.max(
      1,
      Math.round((finishedAt - progress.startedAt) / 1000)
    );

    const finishedProgress: StudentProgress = {
      ...progress,
      completedAt: finishedAt,
      records: nextRecords,
    };
    persistProgress(finishedProgress);
    setView("done");

    if (settings.sound.effects) {
      playCustomOrSynthEffect(
        "complete",
        customSounds,
        settings.sound.volume,
        muted
      );
    }

    if (progress.attemptId) {
      fetch("/api/student/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: progress.attemptId,
          score: totalScore,
          maxScore: activeMaxScore,
          durationSec,
          certName: progress.name,
        }),
      }).catch(() => setSyncWarning(true));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCertNameBlur() {
    if (!progress || !progress.attemptId) return;
    const cleaned = certName.trim().replace(/\s+/g, " ");
    if (cleaned.length < 2) return;
    fetch("/api/student/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId: progress.attemptId,
        durationSec: Math.max(
          1,
          Math.round(((progress.completedAt ?? Date.now()) - progress.startedAt) / 1000)
        ),
        certName: cleaned,
      }),
    }).catch(() => {});
  }

  const currentScore = useMemo(() => {
    if (!progress) return 0;
    return Object.values(progress.records).reduce((s, r) => s + r.points, 0);
  }, [progress]);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Sticky Top Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-emerald-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => {
              stopAllAudio();
              setView("home");
            }}
            className="flex items-center gap-3 text-right cursor-pointer"
          >
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-mosque-teal to-mosque-deep text-2xl text-white shadow-lg shadow-emerald-900/20">
              🕌
            </div>
            <div className="leading-tight">
              <p className="text-base font-black text-mosque-deep sm:text-lg">
                {settings.schoolName}
              </p>
              <p className="text-xs font-bold text-slate-500 sm:text-sm">
                {SUBJECT_TITLE}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                if (next) stopAllAudio();
              }}
              className="btn-ghost px-3 py-2 text-lg"
              aria-label={muted ? "تشغيل الصوت" : "كتم الصوت"}
              title={muted ? "تشغيل الصوت" : "كتم الصوت"}
            >
              {muted ? "🔇" : "🔊"}
            </button>
            <Link
              href="/play"
              className="btn-ghost hidden px-3.5 py-2 text-xs sm:inline-flex sm:text-sm"
            >
              📱 كود مسابقة
            </Link>
            <Link
              href="/teacher"
              className="btn-gold px-4 py-2 text-sm sm:text-base"
            >
              👨‍🏫 دخول المعلم
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-10">
        {view === "home" && (
          <div className="space-y-8">
            <section className="card relative overflow-hidden p-6 sm:p-10">
              <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-mosque-gold/15" />
              <div className="pointer-events-none absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-mosque-teal/10" />

              <div className="relative grid items-center gap-8 lg:grid-cols-2">
                <div className="space-y-5 text-center lg:text-right">
                  <span className="inline-flex items-center gap-2 rounded-full bg-mosque-mint px-4 py-1.5 text-sm font-black text-mosque-deep">
                    📘 الدرس {LESSON_NUMBER} • {GRADE_TITLE} • ص {PAGES_RANGE}
                  </span>

                  <h1 className="font-amiri text-4xl font-bold leading-snug text-mosque-deep sm:text-5xl lg:text-6xl">
                    {LESSON_TITLE}
                  </h1>

                  <p className="text-lg font-bold leading-loose text-slate-600 sm:text-xl">
                    رحلة تعليمية تفاعلية من{" "}
                    <span className="rounded-lg bg-mosque-gold/25 px-2.5 py-0.5 font-black text-mosque-gold-dark">
                      {activeSlides.length} شرائح
                    </span>
                    : استمع، اكتشف، طبّق آداب المسجد، وأجب عن أنشطة الكتاب… ثم
                    احصل على شهادة{" "}
                    <span className="font-black text-mosque-green">
                      «{HERO_TITLE_BADGE}»
                    </span>
                    !
                  </p>

                  <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                    {TOPIC_CHIPS.map((chip) => (
                      <span
                        key={chip.label}
                        className="chip px-3 py-1.5 text-xs sm:text-sm"
                      >
                        <span className="text-base">{chip.icon}</span>{" "}
                        {chip.label}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2 lg:justify-start">
                    <button
                      type="button"
                      onClick={() => setView("register")}
                      className="btn-primary px-8 py-4 text-xl"
                    >
                      🚀 ابدأ الدرس التفاعلي
                    </button>

                    {progress && !progress.completedAt && (
                      <button
                        type="button"
                        onClick={() => setView("play")}
                        className="btn-gold px-5 py-4 text-base"
                      >
                        ▶️ متابعة رحلة {progress.name} (الشريحة{" "}
                        {Math.min(progress.currentIndex + 1, activeSlides.length)}
                        )
                      </button>
                    )}

                    {progress && progress.completedAt && (
                      <button
                        type="button"
                        onClick={() => setView("done")}
                        className="btn-ghost px-5 py-3.5 text-base"
                      >
                        🏆 عرض شهادة {progress.name}
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative mx-auto w-full max-w-md">
                  <MosqueHeroIllustration className="h-auto w-full animate-float rounded-[2rem] shadow-xl shadow-emerald-900/10" />
                  <span className="pointer-events-none absolute -right-3 -top-3 animate-twinkle text-4xl">
                    ✨
                  </span>
                  <span className="pointer-events-none absolute -bottom-3 -left-2 animate-twinkle text-4xl">
                    ⭐
                  </span>
                </div>
              </div>
            </section>

            {/* 4 Pillars */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: "🕌",
                  title: "اكتشف وتأمّل",
                  text: "فضل المسجد والأحاديث الشريفة والصور التوضيحية من الكتاب",
                },
                {
                  icon: "🦶",
                  title: "طبّق عملياً",
                  text: "إكمال فراغات القدم اليمنى واليسرى وترتيب أدعية المسجد",
                },
                {
                  icon: "🤔",
                  title: "فكّر وقوّم السلوك",
                  text: "موقف مهند في المسجد وتقويم السلوكات الخمسة لنظافة المسجد",
                },
                {
                  icon: "🏆",
                  title: "التقويم والشهادة",
                  text: "ربط الدعاء بالصورة، تحية المسجد، وشهادة قابلة للطباعة",
                },
              ].map((item) => (
                <div key={item.title} className="card p-5 text-center">
                  <div className="text-4xl">{item.icon}</div>
                  <p className="mt-2 text-lg font-black text-mosque-deep">
                    {item.title}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-500">
                    {item.text}
                  </p>
                </div>
              ))}
            </section>

            {/* Slide Map */}
            <section className="card p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xl font-black text-mosque-deep">
                  🗺️ خريطة شرائح الدرس ({activeSlides.length} شرائح • ص{" "}
                  {PAGES_RANGE})
                </p>
                <span className="rounded-full bg-mosque-mint px-3.5 py-1 text-xs font-black text-mosque-deep">
                  مجموع النقاط: {activeMaxScore} نقطة
                </span>
              </div>

              <ol className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-2">
                {activeSlides.map((slide, idx) => (
                  <li
                    key={slide.key}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mosque-mint text-sm font-black text-mosque-deep">
                        {idx + 1}
                      </span>
                      <span className="text-2xl">{slide.icon}</span>
                      <div>
                        <p className="font-extrabold text-slate-800">
                          {slide.title}
                        </p>
                        <p className="text-xs font-bold text-slate-500">
                          {slide.subtitle}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-800 border border-amber-200">
                      {slide.page}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}

        {view === "register" && (
          <section className="card mx-auto max-w-xl animate-pop p-6 sm:p-8">
            <div className="text-center">
              <div className="text-6xl">👦🕌</div>
              <h2 className="mt-3 text-3xl font-black text-mosque-deep">
                مَنْ بَطَلُ آدَابِ المَسْجِدِ اليَوْمَ؟
              </h2>
              <p className="mt-1 font-bold text-slate-500">
                اكتب اسمك واختر فصلك لنبدأ الشرائح ونرسل نتيجتك إلى لوحة المعلم
                تلقائياً
              </p>
            </div>

            {!dbReady && (
              <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900">
                ⚠️ قاعدة البيانات غير متصلة حالياً؛ يمكنك إتمام الدرس وطباعة
                الشهادة، وعند ربط Neon ستُحفظ النتائج تلقائياً.
              </p>
            )}

            <form onSubmit={handleStartJourney} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="student-name"
                  className="mb-1.5 block font-black text-mosque-deep"
                >
                  ✏️ اسم الطالب
                </label>
                <input
                  id="student-name"
                  value={inputName}
                  onChange={(e) => setInputName(e.target.value)}
                  placeholder="مثال: مهند عبد الله"
                  autoComplete="name"
                  maxLength={60}
                  autoFocus
                  className="w-full rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3.5 text-xl font-bold outline-none transition focus:border-mosque-teal focus:ring-4 focus:ring-emerald-100"
                />
              </div>

              <div>
                <p className="mb-2 font-black text-mosque-deep">🏫 الشعبة</p>
                <div className="grid grid-cols-2 gap-3">
                  {settings.classrooms.map((cls, idx) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setInputClassroom(cls)}
                      className={`rounded-2xl border-2 px-4 py-3.5 text-lg font-black transition cursor-pointer ${
                        inputClassroom === cls
                          ? "border-mosque-teal bg-mosque-teal text-white shadow-md"
                          : "border-emerald-200 bg-white text-mosque-deep hover:bg-mosque-mint"
                      }`}
                    >
                      {idx === 0 ? "🅰️ " : "🅱️ "}
                      {cls}
                    </button>
                  ))}
                </div>
              </div>

              {formErr && (
                <p className="rounded-xl bg-rose-50 px-4 py-2.5 font-bold text-rose-700">
                  {formErr}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setView("home")}
                  className="btn-ghost"
                >
                  ↩ رجوع
                </button>
                <button
                  type="submit"
                  disabled={busyStart}
                  className="btn-primary px-8 py-3.5 text-lg"
                >
                  {busyStart ? "⏳ لحظة..." : "🕌 بسم الله نبدأ!"}
                </button>
              </div>
            </form>
          </section>
        )}

        {view === "play" && progress && (
          <div className="space-y-5">
            {/* Progress Header Card */}
            <div className="card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-mosque-mint text-xl">
                    🧑
                  </span>
                  <div>
                    <p className="font-black text-mosque-deep">{progress.name}</p>
                    <p className="text-xs font-bold text-slate-500">
                      {progress.classroom}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-amber-100 px-4 py-1.5 text-sm font-black text-amber-900">
                    ⭐ النقاط: {currentScore} / {activeMaxScore}
                  </span>
                  <span className="rounded-full bg-mosque-mint px-3.5 py-1.5 text-sm font-black text-mosque-deep">
                    {Math.min(progress.currentIndex + 1, activeSlides.length)} /{" "}
                    {activeSlides.length}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-mosque-teal to-emerald-500 transition-all duration-300"
                  style={{
                    width: `${Math.round(
                      ((progress.currentIndex + 1) / activeSlides.length) * 100
                    )}%`,
                  }}
                />
              </div>

              {/* Slide Pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeSlides.map((s, idx) => {
                  const doneRec = progress.records[s.key];
                  const isCurrent = idx === progress.currentIndex;
                  return (
                    <span
                      key={s.key}
                      title={`${idx + 1}. ${s.title}`}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black ${
                        isCurrent
                          ? "bg-mosque-teal text-white shadow"
                          : doneRec
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-400"
                      }`}
                    >
                      <span>{s.icon}</span>
                      <span>{idx + 1}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {activeSlides[progress.currentIndex] && (
              <StationPlayer
                station={activeSlides[progress.currentIndex]}
                stationNumber={progress.currentIndex + 1}
                totalStations={activeSlides.length}
                settings={settings}
                customSounds={customSounds}
                muted={muted}
                isLast={progress.currentIndex + 1 >= activeSlides.length}
                onComplete={handleCompleteSlide}
              />
            )}
          </div>
        )}

        {view === "done" && progress && (
          <div className="space-y-6">
            <ConfettiOverlay />
            {(() => {
              const pct = calcPercent(currentScore, activeMaxScore);
              const stars = calcStars(currentScore, activeMaxScore);
              const firstTryCount = Object.values(progress.records).filter(
                (r) => r.tries === 1
              ).length;
              const elapsedSec = Math.max(
                1,
                Math.round(
                  ((progress.completedAt ?? Date.now()) - progress.startedAt) /
                    1000
                )
              );
              const mins = Math.floor(elapsedSec / 60);

              return (
                <>
                  <section className="card no-print animate-pop p-6 text-center sm:p-8">
                    <div className="text-5xl sm:text-6xl">🎉🏆🕌</div>
                    <h2 className="mt-3 text-3xl font-black text-mosque-deep sm:text-4xl">
                      مُبَارَكٌ يَا {progress.name}! أَتْمَمْتَ الدَّرْسَ بِنَجَاحٍ
                    </h2>
                    <p className="mt-2 text-lg font-bold text-slate-600">
                      حَصَلْتَ عَلَى لَقَبِ{" "}
                      <span className="font-black text-mosque-green">
                        «{HERO_TITLE_BADGE}»
                      </span>{" "}
                      — تَقْدِيرُكَ:{" "}
                      <span className="font-black text-mosque-gold-dark">
                        {getGradeLabel(pct)}
                      </span>
                    </p>
                    <p className="mt-2 text-3xl">{"⭐".repeat(stars)}</p>

                    <div className="mt-6 grid gap-3 sm:grid-cols-4">
                      {[
                        {
                          label: "النِّقَاطُ",
                          value: `${currentScore} / ${activeMaxScore}`,
                          icon: "🏅",
                        },
                        { label: "النِّسْبَةُ", value: `${pct}%`, icon: "📊" },
                        {
                          label: "مِنْ أَوَّلِ مُحَاوَلَةٍ",
                          value: `${firstTryCount} / ${activeSlides.length}`,
                          icon: "🥇",
                        },
                        {
                          label: "الْوَقْتُ",
                          value: `${mins} د ${elapsedSec % 60} ث`,
                          icon: "⏱️",
                        },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-2xl bg-mosque-mint p-4"
                        >
                          <div className="text-2xl">{kpi.icon}</div>
                          <p className="mt-1 text-2xl font-black text-mosque-deep">
                            {kpi.value}
                          </p>
                          <p className="text-xs font-bold text-slate-500">
                            {kpi.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    {syncWarning && (
                      <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800">
                        ⚠️ تعذر حفظ بعض البيانات على الخادم؛ يمكنك طباعة شهادتك
                        الآن مباشرة.
                      </p>
                    )}

                    <div className="mt-6 flex flex-col items-center gap-3">
                      <label
                        htmlFor="cert-name"
                        className="font-black text-mosque-deep"
                      >
                        ✍️ الاسم كما سيظهر في الشهادة
                      </label>
                      <input
                        id="cert-name"
                        value={certName}
                        onChange={(e) => setCertName(e.target.value)}
                        onBlur={handleCertNameBlur}
                        maxLength={60}
                        className="w-full max-w-md rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3 text-center text-xl font-bold outline-none focus:border-mosque-teal focus:ring-4 focus:ring-emerald-100"
                      />
                      <div className="flex flex-wrap justify-center gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="btn-primary px-7 py-3"
                        >
                          🖨️ طباعة الشهادة / حفظ PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            persistProgress(null);
                            setInputName("");
                            setView("register");
                          }}
                          className="btn-ghost px-6 py-3"
                        >
                          🔁 محاولة جديدة
                        </button>
                      </div>
                    </div>
                  </section>

                  <MosqueCertificate
                    name={certName}
                    classroom={progress.classroom}
                    score={currentScore}
                    maxScore={activeMaxScore}
                    date={
                      progress.completedAt
                        ? new Date(progress.completedAt)
                        : new Date()
                    }
                    schoolName={settings.schoolName}
                    teacherName={settings.teacherName}
                  />

                  {/* Per-slide Summary */}
                  <section className="card no-print p-6">
                    <p className="mb-3 text-xl font-black text-mosque-deep">
                      📋 مُلَخَّصُ أَدَائِكَ فِي الشَّرَائِحِ
                    </p>
                    <ul className="grid gap-2.5 sm:grid-cols-2">
                      {activeSlides.map((s, idx) => {
                        const rec = progress.records[s.key];
                        return (
                          <li
                            key={s.key}
                            className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-4 py-3"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="text-xl">{s.icon}</span>
                              <div>
                                <p className="text-sm font-black text-slate-800">
                                  {idx + 1}. {s.title}
                                </p>
                                <p className="text-xs font-bold text-slate-400">
                                  {s.page} •{" "}
                                  {rec?.tries === 1
                                    ? "من أول محاولة 🌟"
                                    : `${rec?.tries ?? 1} محاولات`}
                                </p>
                              </div>
                            </div>
                            <span className="rounded-full bg-mosque-mint px-3 py-1 text-xs font-black text-mosque-deep">
                              {rec?.points ?? 0} / {s.maxPoints}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                </>
              );
            })()}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-emerald-100 bg-white/75 py-4 text-center text-xs font-bold text-slate-500 sm:text-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4">
          <p>
            🕌 {settings.schoolName} • {GRADE_TITLE} • الدرس {LESSON_NUMBER}:{" "}
            {LESSON_TITLE} • ص {PAGES_RANGE}
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/teacher/slides"
              className="font-black text-mosque-teal hover:underline"
            >
              عرض السبورة
            </Link>
            <Link
              href="/teacher"
              className="font-black text-mosque-deep hover:underline"
            >
              لوحة المعلم
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
