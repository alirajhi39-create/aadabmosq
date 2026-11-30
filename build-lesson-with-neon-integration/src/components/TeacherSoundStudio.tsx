"use client";

import { STATIONS } from "@/lib/lesson-data";
import { normalizeSettings, type AppSettings } from "@/lib/settings";
import {
  EFFECT_SLOTS,
  previewTtsText,
  SLIDE_SOUND_SLOTS,
  stopAllAudio,
  type CustomSoundMeta,
  type SoundSlotDef,
} from "@/lib/sound-client";
import { teacherFetch } from "@/lib/teacher-token";
import { useEffect, useRef, useState } from "react";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} ب`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} ك.ب`;
  return `${(bytes / 1048576).toFixed(1)} م.ب`;
}

interface TeacherSoundStudioProps {
  settings: AppSettings;
  onSettingsUpdated: (next: AppSettings) => void;
  sounds: Record<string, CustomSoundMeta>;
  onSoundsReload: () => Promise<void>;
  focusStationKey?: string;
}

export function TeacherSoundStudio({
  settings,
  onSettingsUpdated,
  sounds,
  onSoundsReload,
  focusStationKey,
}: TeacherSoundStudioProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [recKey, setRecKey] = useState<string | null>(null);
  const [recSeconds, setRecSeconds] = useState(0);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [editingTextKey, setEditingTextKey] = useState<string | null>(
    focusStationKey ?? null
  );
  const [draftTexts, setDraftTexts] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (focusStationKey) {
      setEditingTextKey(focusStationKey);
    }
  }, [focusStationKey]);

  useEffect(() => {
    return () => {
      stopAllAudio();
      audioRef.current?.pause();
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function getActiveText(stationKey: string): string {
    if (draftTexts[stationKey] !== undefined) return draftTexts[stationKey];
    const custom = settings.sound.customTexts?.[stationKey];
    if (custom) return custom;
    return STATIONS.find((s) => s.key === stationKey)?.tts ?? "";
  }

  function getDefaultText(stationKey: string): string {
    return STATIONS.find((s) => s.key === stationKey)?.tts ?? "";
  }

  async function uploadSound(slotKey: string, blob: Blob, filename: string) {
    setBusyKey(slotKey);
    setMsg("");
    try {
      const form = new FormData();
      form.append("key", slotKey);
      form.append("file", blob, filename);
      const res = await teacherFetch("/api/sounds", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error ?? "تعذر حفظ الملف الصوتي");
      }
      setMsg("✅ تم حفظ الملف الصوتي في قاعدة البيانات وسيعمل فوراً لدى الطلاب.");
      await onSoundsReload();
    } catch (err) {
      setMsg(`⚠️ ${err instanceof Error ? err.message : "تعذر الرفع"}`);
    } finally {
      setBusyKey(null);
    }
  }

  async function deleteSound(slotKey: string) {
    setBusyKey(slotKey);
    setMsg("");
    try {
      const res = await teacherFetch(`/api/sounds/${encodeURIComponent(slotKey)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("تعذر الحذف");
      setMsg("🗑️ تم حذف الملف المخصص واستعادة القراءة النصية للشريحة.");
      await onSoundsReload();
    } catch {
      setMsg("⚠️ تعذر حذف الملف الصوتي.");
    } finally {
      setBusyKey(null);
    }
  }

  async function startRecording(slotKey: string, label: string) {
    try {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        setMsg("⚠️ التسجيل الصوتي غير مدعوم في هذا المتصفح — استخدم زر رفع ملف.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined
      );
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const finalMime = rec.mimeType || mime || "audio/webm";
        const ext = finalMime.includes("mp4")
          ? "m4a"
          : finalMime.includes("ogg")
            ? "ogg"
            : "webm";
        const blob = new Blob(chunksRef.current, { type: finalMime });
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        setRecKey(null);
        if (timerRef.current) window.clearInterval(timerRef.current);
        if (blob.size > 0) {
          void uploadSound(slotKey, blob, `record-${slotKey}.${ext}`);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecKey(slotKey);
      setRecSeconds(0);
      setMsg(`🎙️ جارٍ التسجيل لـ «${label}»... اضغط «إيقاف وحفظ» عند الانتهاء.`);
      timerRef.current = window.setInterval(
        () => setRecSeconds((s) => s + 1),
        1000
      );
    } catch {
      setMsg("⚠️ لم يُسمح بالوصول إلى الميكروفون.");
    }
  }

  function handlePreviewSlot(slot: SoundSlotDef) {
    if (playingKey === slot.key) {
      audioRef.current?.pause();
      stopAllAudio();
      setPlayingKey(null);
      return;
    }

    audioRef.current?.pause();
    stopAllAudio();

    const custom = sounds[slot.key];
    if (custom) {
      const audio = new Audio(
        `/api/sounds/${encodeURIComponent(slot.key)}?t=${encodeURIComponent(custom.updatedAt)}`
      );
      audio.volume = settings.sound.volume;
      audio.onended = () => setPlayingKey(null);
      audioRef.current = audio;
      setPlayingKey(slot.key);
      audio.play().catch(() => {
        setPlayingKey(null);
        setMsg("⚠️ تعذر تشغيل الملف الصوتي في هذا المتصفح.");
      });
      return;
    }

    if (slot.stationKey) {
      const text = getActiveText(slot.stationKey);
      setPlayingKey(slot.key);
      previewTtsText(text, {
        volume: settings.sound.volume,
        rate: settings.sound.rate,
        onEnded: () => setPlayingKey(null),
      });
    }
  }

  async function saveCustomSlideText(stationKey: string, nextValue: string) {
    setBusyKey(`text-${stationKey}`);
    setMsg("");
    try {
      const nextCustomTexts = { ...(settings.sound.customTexts ?? {}) };
      const cleaned = nextValue.trim();
      const defaultVal = getDefaultText(stationKey).trim();

      if (!cleaned || cleaned === defaultVal) {
        delete nextCustomTexts[stationKey];
      } else {
        nextCustomTexts[stationKey] = cleaned;
      }

      const payload: AppSettings = {
        ...settings,
        sound: {
          ...settings.sound,
          customTexts: nextCustomTexts,
        },
      };

      const res = await teacherFetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.settings) {
        throw new Error(data?.error ?? "تعذر حفظ النص");
      }
      const norm = normalizeSettings(data.settings);
      onSettingsUpdated(norm);
      setDraftTexts((prev) => {
        const copy = { ...prev };
        delete copy[stationKey];
        return copy;
      });
      setMsg("✅ تم حفظ النص الصوتي للشريحة وسيُطبَّق على أجهزة الطلاب فوراً.");
    } catch (err) {
      setMsg(`⚠️ ${err instanceof Error ? err.message : "تعذر الحفظ"}`);
    } finally {
      setBusyKey(null);
    }
  }

  function renderSlotCard(slot: SoundSlotDef) {
    const custom = sounds[slot.key];
    const isBusy =
      busyKey === slot.key ||
      (slot.stationKey ? busyKey === `text-${slot.stationKey}` : false);
    const isRec = recKey === slot.key;
    const isPlaying = playingKey === slot.key;
    const stationKey = slot.stationKey;
    const hasCustomText = Boolean(
      stationKey && settings.sound.customTexts?.[stationKey]
    );
    const isEditingText = Boolean(stationKey && editingTextKey === stationKey);

    return (
      <div
        key={slot.key}
        className={`rounded-2xl border-2 p-4 transition ${
          custom
            ? "border-emerald-300 bg-emerald-50/50"
            : hasCustomText
              ? "border-amber-300 bg-amber-50/40"
              : "border-emerald-100 bg-white"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-black text-slate-800">
              {slot.icon ? `${slot.icon} ` : ""}
              {slot.label}
            </p>
            <p className="mt-0.5 text-xs font-bold text-slate-500">
              {slot.hint}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                custom
                  ? "bg-emerald-200 text-emerald-950"
                  : hasCustomText
                    ? "bg-amber-200 text-amber-950"
                    : "bg-slate-100 text-slate-500"
              }`}
            >
              {custom
                ? "صوت مخصص ✅"
                : hasCustomText
                  ? "نص معدّل ✏️"
                  : "افتراضي"}
            </span>
          </div>
        </div>

        {custom && (
          <p className="mt-1.5 truncate text-xs font-bold text-emerald-800">
            📁 {custom.filename} • {formatBytes(custom.size)}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {(custom || stationKey) && (
            <button
              type="button"
              onClick={() => handlePreviewSlot(slot)}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              {isPlaying ? "⏹ إيقاف" : custom ? "▶️ تشغيل الملف" : "🔊 استماع للنص"}
            </button>
          )}

          <label
            className={`btn-ghost cursor-pointer px-3 py-1.5 text-xs ${
              isBusy || Boolean(recKey) ? "pointer-events-none opacity-50" : ""
            }`}
          >
            📤 {custom ? "استبدال بملف" : "رفع ملف صوتي"}
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.webm"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadSound(slot.key, f, f.name);
                e.target.value = "";
              }}
            />
          </label>

          {isRec ? (
            <button
              type="button"
              onClick={() => recorderRef.current?.stop()}
              className="animate-pulse rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
            >
              ⏹ إيقاف وحفظ ({recSeconds} ث)
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusy || Boolean(recKey)}
              onClick={() => void startRecording(slot.key, slot.label)}
              className="btn-ghost px-3 py-1.5 text-xs"
            >
              🎙️ تسجيل بصوتك
            </button>
          )}

          {stationKey && (
            <button
              type="button"
              onClick={() =>
                setEditingTextKey(isEditingText ? null : stationKey)
              }
              className={`rounded-xl border px-3 py-1.5 text-xs font-black transition cursor-pointer ${
                isEditingText
                  ? "border-mosque-teal bg-mosque-teal text-white"
                  : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
              }`}
            >
              ✏️ {isEditingText ? "إخفاء النص" : "تعديل النص الصوتي"}
            </button>
          )}

          {custom && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void deleteSound(slot.key)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-black text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              🗑️ حذف الصوت
            </button>
          )}
        </div>

        {/* Inline Slide Narration Text Editor */}
        {stationKey && isEditingText && (
          <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-white p-3">
            <label className="block text-xs font-black text-mosque-deep">
              📝 النص المقروء عند ضغط «استمع للشريحة» (إذا لم يوجد ملف صوتي مخصص):
            </label>
            <textarea
              rows={3}
              value={getActiveText(stationKey)}
              onChange={(e) =>
                setDraftTexts((prev) => ({
                  ...prev,
                  [stationKey]: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-emerald-200 p-2.5 text-sm font-bold leading-relaxed outline-none focus:border-mosque-teal"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    void saveCustomSlideText(
                      stationKey,
                      getActiveText(stationKey)
                    )
                  }
                  className="btn-primary px-4 py-1.5 text-xs"
                >
                  {isBusy ? "⏳..." : "💾 حفظ النص"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    previewTtsText(getActiveText(stationKey), {
                      volume: settings.sound.volume,
                      rate: settings.sound.rate,
                    })
                  }
                  className="btn-ghost px-3 py-1.5 text-xs"
                >
                  🔊 تجربة النطق
                </button>
              </div>
              {hasCustomText && (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    void saveCustomSlideText(
                      stationKey,
                      getDefaultText(stationKey)
                    )
                  }
                  className="text-xs font-black text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  ↺ استعادة النص الأصلي
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (focusStationKey) {
    const targetSlot = SLIDE_SOUND_SLOTS.find(
      (s) => s.stationKey === focusStationKey
    );
    if (!targetSlot) return null;
    return (
      <div className="card space-y-3 border-2 border-amber-300 bg-amber-50/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-mosque-deep">
            🎙️ تعديل وإضافة الصوت للشريحة الحالية
          </h3>
          <span className="text-xs font-bold text-slate-500">
            يُحفظ مباشرة في قاعدة البيانات
          </span>
        </div>
        {msg && <p className="text-sm font-black text-mosque-green">{msg}</p>}
        {renderSlotCard(targetSlot)}
      </div>
    );
  }

  const customSlidesCount = SLIDE_SOUND_SLOTS.filter(
    (s) => sounds[s.key]
  ).length;
  const customTextsCount = Object.keys(
    settings.sound.customTexts ?? {}
  ).length;
  const customFxCount = EFFECT_SLOTS.filter((s) => sounds[s.key]).length;

  return (
    <details className="card overflow-hidden">
      <summary className="cursor-pointer select-none px-5 py-4 text-xl font-black text-mosque-deep hover:bg-mosque-mint/40">
        🎵 استوديو الصوت — إضافة وتعديل الصوت لجميع الشرائح ({STATIONS.length} شرائح) والمؤثرات
        <span className="mr-2 rounded-full bg-mosque-mint px-3 py-0.5 text-xs font-black text-mosque-deep">
          {customSlidesCount + customFxCount} ملف صوتي • {customTextsCount} نص معدّل
        </span>
      </summary>

      <div className="space-y-6 border-t border-emerald-100 p-5">
        <p className="rounded-2xl bg-mosque-sand px-4 py-2.5 text-xs font-bold text-mosque-deep sm:text-sm">
          يمكنك هنا <strong>تسجيل صوتك</strong> أو <strong>رفع ملف صوتي</strong>{" "}
          (mp3 / wav / ogg / m4a حتى ٣ م.ب) أو <strong>تعديل النص الصوتي</strong>{" "}
          لأي شريحة من الشرائح العشر. تُحفظ جميع التعديلات تلقائياً في قاعدة
          بيانات Neon / PostgreSQL وتعمل فوراً لدى الطلاب.
        </p>

        {msg && (
          <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-black text-mosque-green border border-emerald-200">
            {msg}
          </p>
        )}

        {/* Section 1: All 10 Slides */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-black text-mosque-deep">
              🗣️ أصوات الشرائح العشر (١ إلى {SLIDE_SOUND_SLOTS.length})
            </h3>
            <span className="text-xs font-bold text-slate-500">
              يُشغَّل عند ضغط زر «استمع للشريحة» أو تلقائياً عند التفعيل
            </span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {SLIDE_SOUND_SLOTS.map((slot) => renderSlotCard(slot))}
          </div>
        </div>

        {/* Section 2: Effects */}
        <div className="space-y-3 border-t border-emerald-100 pt-5">
          <div>
            <h3 className="text-lg font-black text-mosque-deep">
              🔔 المؤثرات الصوتية للتعزيز
            </h3>
            <p className="text-xs font-bold text-slate-500">
              تُشغَّل عند الإجابة الصحيحة والخاطئة وإتمام الشهادة بدلاً من النغمات الافتراضية
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            {EFFECT_SLOTS.map((slot) => renderSlotCard(slot))}
          </div>
        </div>
      </div>
    </details>
  );
}
