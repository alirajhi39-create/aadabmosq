"use client";

import { StationPlayer } from "@/components/StationPlayer";
import { TeacherSoundStudio } from "@/components/TeacherSoundStudio";
import {
  LESSON_NUMBER,
  LESSON_TITLE,
  PAGES_RANGE,
  STATIONS,
} from "@/lib/lesson-data";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type AppSettings,
} from "@/lib/settings";
import { stopAllAudio, type CustomSoundMeta } from "@/lib/sound-client";
import { getStoredTeacherToken } from "@/lib/teacher-token";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function TeacherSlidesPresenterPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [customSounds, setCustomSounds] = useState<
    Record<string, CustomSoundMeta>
  >({});
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [hasTeacherAuth, setHasTeacherAuth] = useState(false);
  const [showAudioEditor, setShowAudioEditor] = useState(false);

  const loadSounds = useCallback(async () => {
    try {
      const res = await fetch("/api/sounds", { cache: "no-store" });
      const d = await res.json();
      if (d?.sounds) setCustomSounds(d.sounds);
    } catch {}
  }, []);

  useEffect(() => {
    setHasTeacherAuth(Boolean(getStoredTeacherToken()));

    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) setSettings(normalizeSettings(d.settings));
      })
      .catch(() => {});

    void loadSounds();
  }, [loadSounds]);

  const slides = onlyEnabled
    ? STATIONS.filter((s) => settings.enabledSlideKeys.includes(s.key))
    : STATIONS;

  const safeIndex = Math.min(index, Math.max(0, slides.length - 1));
  const current = slides[safeIndex] ?? STATIONS[0];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        stopAllAudio();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === "ArrowRight") {
        stopAllAudio();
        setIndex((i) => Math.max(0, i - 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);

  return (
    <div className="min-h-screen pb-12">
      <header className="pattern-bg text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p className="text-xs font-bold text-emerald-100">
              🖥️ وضع العرض على السبورة الذكية • الدرس {LESSON_NUMBER} (ص{" "}
              {PAGES_RANGE})
            </p>
            <h1 className="font-amiri text-2xl font-bold sm:text-3xl">
              {LESSON_TITLE}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasTeacherAuth && (
              <button
                type="button"
                onClick={() => setShowAudioEditor((v) => !v)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition cursor-pointer ${
                  showAudioEditor
                    ? "bg-white text-mosque-deep shadow"
                    : "bg-emerald-400 text-mosque-deep hover:bg-emerald-300"
                }`}
              >
                🎙️ {showAudioEditor ? "إغلاق محرر الصوت" : "تعديل صوت الشريحة"}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setOnlyEnabled((v) => !v);
                setIndex(0);
              }}
              className="rounded-xl border border-white/40 px-3 py-1.5 text-xs font-black hover:bg-white/10 cursor-pointer"
            >
              {onlyEnabled
                ? `الشرائح المفعّلة (${slides.length})`
                : `كامل الشرائح (${STATIONS.length})`}
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !muted;
                setMuted(next);
                if (next) stopAllAudio();
              }}
              className="rounded-xl border border-white/40 px-3 py-1.5 text-sm font-black hover:bg-white/10 cursor-pointer"
            >
              {muted ? "🔇 صامت" : "🔊 صوت"}
            </button>
            <Link
              href="/teacher/quiz"
              className="rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-mosque-deep hover:bg-amber-300"
            >
              🏆 مسابقة المجموعتين
            </Link>
            <Link
              href="/teacher"
              className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-black text-mosque-deep hover:bg-emerald-50"
            >
              👨‍🏫 لوحة المعلم
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-6">
        {/* Slide Quick Jump Strip */}
        <div className="card flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="flex flex-wrap gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  stopAllAudio();
                  setIndex(idx);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                  idx === safeIndex
                    ? "bg-mosque-teal text-white shadow"
                    : "bg-slate-100 text-slate-600 hover:bg-mosque-mint"
                }`}
              >
                {idx + 1}. {s.icon} {s.page}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => {
                stopAllAudio();
                setIndex((i) => Math.max(0, i - 1));
              }}
              className="btn-ghost px-4 py-1.5 text-sm"
            >
              ➡ السابقة
            </button>
            <button
              type="button"
              disabled={safeIndex >= slides.length - 1}
              onClick={() => {
                stopAllAudio();
                setIndex((i) => Math.min(slides.length - 1, i + 1));
              }}
              className="btn-primary px-4 py-1.5 text-sm"
            >
              التالية ⬅
            </button>
          </div>
        </div>

        {hasTeacherAuth && showAudioEditor && (
          <TeacherSoundStudio
            settings={settings}
            onSettingsUpdated={setSettings}
            sounds={customSounds}
            onSoundsReload={loadSounds}
            focusStationKey={current.key}
          />
        )}

        <StationPlayer
          station={current}
          stationNumber={safeIndex + 1}
          totalStations={slides.length}
          settings={settings}
          customSounds={customSounds}
          muted={muted}
          isLast={safeIndex === slides.length - 1}
          presenterMode
          onComplete={() => {}}
        />
      </main>
    </div>
  );
}
