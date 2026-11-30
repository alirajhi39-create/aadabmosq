"use client";

import { DatabaseStatusBadge } from "@/components/DatabaseStatusBadge";
import {
  calcStars,
  formatDateTimeAr,
  formatDurationAr,
  getGradeLabel,
  GRADE_TITLE,
  LESSON_NUMBER,
  LESSON_SHORT_TITLE,
  PAGES_RANGE,
  SLIDE_PRESETS,
  STATIONS,
  SUBJECT_TITLE,
  TEACHING_STRATEGIES,
} from "@/lib/lesson-data";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  type AppSettings,
} from "@/lib/settings";
import { SOUND_SLOTS, type CustomSoundMeta } from "@/lib/sound-client";
import {
  clearTeacherToken,
  getStoredTeacherToken,
  saveTeacherToken,
  teacherFetch,
  UnauthorizedError,
} from "@/lib/teacher-token";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

interface AttemptResultItem {
  stationIndex: number;
  stationKey: string;
  stationTitle: string;
  icon: string;
  points: number;
  maxPoints: number;
  tries: number;
  correct: boolean;
}

interface StudentAttemptItem {
  id: number;
  score: number;
  maxScore: number;
  percent: number;
  startedAt: string;
  completedAt: string | null;
  durationSec: number;
  stationsDone: number;
  results: AttemptResultItem[];
}

interface StudentOverviewRow {
  id: number;
  name: string;
  classroom: string;
  lastActivity: string;
  completedCount: number;
  best: StudentAttemptItem | null;
  latest: StudentAttemptItem | null;
  attempts: StudentAttemptItem[];
}

interface OverviewPayload {
  classroom: string;
  totals: {
    totalStudents: number;
    completedStudents: number;
    totalAttempts: number;
    avgPercent: number;
  };
  stationAnalytics: Array<{
    index: number;
    key: string;
    page: string;
    icon: string;
    title: string;
    completedCount: number;
    firstTryPercent: number;
    avgPercent: number;
  }>;
  students: StudentOverviewRow[];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} ب`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} ك.ب`;
  return `${(bytes / 1048576).toFixed(1)} م.ب`;
}

function TeacherLoginScreen({
  onSuccess,
}: {
  onSuccess: (token: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitPassword(pw: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/teacher/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pw }),
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.token) {
        onSuccess(data.token);
      } else {
        setError(data?.error ?? "كلمة المرور غير صحيحة");
      }
    } catch {
      setError("تعذر الاتصال بالخادم، حاول مرة أخرى");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <section className="card w-full max-w-md animate-pop p-8">
        <div className="text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-mosque-teal to-mosque-deep text-4xl text-white shadow-lg">
            👨‍🏫
          </div>
          <h1 className="mt-4 text-3xl font-black text-mosque-deep">
            دخول المعلم
          </h1>
          <p className="mt-1 text-sm font-bold text-slate-500">
            {SUBJECT_TITLE} • الدرس {LESSON_NUMBER}: {LESSON_SHORT_TITLE}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPassword(password);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="teacher-password"
              className="mb-1.5 block font-black text-mosque-deep"
            >
              🔑 كلمة المرور
            </label>
            <input
              id="teacher-password"
              type="password"
              inputMode="numeric"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
              autoFocus
              className="w-full rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3 text-lg font-bold outline-none transition focus:border-mosque-teal focus:ring-4 focus:ring-emerald-100"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary w-full py-3.5 text-lg"
          >
            {busy ? "⏳ جارٍ التحقق..." : "دخول إلى لوحة المتابعة"}
          </button>
        </form>

        <p className="mt-6 text-center">
          <Link
            href="/"
            className="font-bold text-mosque-teal underline-offset-4 hover:underline"
          >
            ↩ العودة إلى صفحة الطالب
          </Link>
        </p>
      </section>
    </main>
  );
}

function SettingsAndSlidesManager({
  onSettingsSaved,
}: {
  onSettingsSaved?: (s: AppSettings) => void;
}) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) setSettings(normalizeSettings(d.settings));
      })
      .catch(() => {});
  }, []);

  function toggleSlideKey(key: string) {
    const exists = settings.enabledSlideKeys.includes(key);
    if (exists && settings.enabledSlideKeys.length <= 1) {
      setStatusMsg("⚠️ يجب إبقاء شريحة واحدة على الأقل مفعّلة للطلاب.");
      return;
    }
    const nextKeys = exists
      ? settings.enabledSlideKeys.filter((k) => k !== key)
      : STATIONS.map((s) => s.key).filter(
          (k) => k === key || settings.enabledSlideKeys.includes(k)
        );
    setSettings({ ...settings, enabledSlideKeys: nextKeys });
  }

  async function saveAll() {
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await teacherFetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.settings) {
        const norm = normalizeSettings(data.settings);
        setSettings(norm);
        onSettingsSaved?.(norm);
        setStatusMsg(
          `✅ تم حفظ الإعدادات بنجاح (${norm.enabledSlideKeys.length} شرائح مفعّلة) وستُطبَّق فوراً على أجهزة الطلاب.`
        );
      } else {
        setStatusMsg(`⚠️ ${data?.error ?? "تعذر حفظ الإعدادات"}`);
      }
    } catch {
      setStatusMsg("⚠️ تعذر الاتصال بالخادم لحفظ الإعدادات.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="card overflow-hidden" open>
      <summary className="cursor-pointer select-none px-5 py-4 text-xl font-black text-mosque-deep hover:bg-mosque-mint/40">
        🎛️ التحكم في عدد الشرائح وإعدادات الدرس والصوت
        <span className="mr-2 rounded-full bg-mosque-mint px-3 py-0.5 text-xs font-black text-mosque-deep">
          {settings.enabledSlideKeys.length} من {STATIONS.length} شرائح مفعّلة
        </span>
      </summary>

      <div className="space-y-6 border-t border-emerald-100 p-5">
        {/* School & Teacher Identity */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-black text-mosque-deep">
              🏫 اسم المدرسة (يظهر في الهيدر والشهادة)
            </label>
            <input
              value={settings.schoolName}
              onChange={(e) =>
                setSettings({ ...settings, schoolName: e.target.value })
              }
              className="w-full rounded-xl border-2 border-emerald-200 bg-white px-3.5 py-2.5 font-bold outline-none focus:border-mosque-teal"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-black text-mosque-deep">
              👨‍🏫 اسم المعلم (يظهر في شهادة الطالب)
            </label>
            <input
              value={settings.teacherName}
              onChange={(e) =>
                setSettings({ ...settings, teacherName: e.target.value })
              }
              className="w-full rounded-xl border-2 border-emerald-200 bg-white px-3.5 py-2.5 font-bold outline-none focus:border-mosque-teal"
            />
          </div>
        </div>

        {/* Slide Presets */}
        <div>
          <p className="text-base font-black text-mosque-deep">
            📑 قوالب سريعة لعدد الشرائح حسب زمن الحصة:
          </p>
          <div className="mt-2 grid gap-3 md:grid-cols-3">
            {SLIDE_PRESETS.map((preset) => {
              const active =
                preset.keys.length === settings.enabledSlideKeys.length &&
                preset.keys.every((k) => settings.enabledSlideKeys.includes(k));
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setSettings({ ...settings, enabledSlideKeys: preset.keys })
                  }
                  className={`rounded-2xl border-2 p-3.5 text-right transition cursor-pointer ${
                    active
                      ? "border-mosque-teal bg-mosque-mint/60"
                      : "border-emerald-100 bg-white hover:border-emerald-300"
                  }`}
                >
                  <p className="text-sm font-black text-mosque-deep">
                    {preset.label}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate-500">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Individual Slide Toggles */}
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {STATIONS.map((s, idx) => {
              const checked = settings.enabledSlideKeys.includes(s.key);
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => toggleSlideKey(s.key)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-black transition cursor-pointer ${
                    checked
                      ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                      : "border-slate-200 bg-slate-50 text-slate-400"
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {s.icon} {s.title}
                  </span>
                  <span>{checked ? "✅" : "⬜"}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sound & Competition Controls */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-white p-3.5 font-black text-mosque-deep cursor-pointer">
            <input
              type="checkbox"
              checked={settings.sound.effects}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  sound: { ...settings.sound, effects: e.target.checked },
                })
              }
              className="h-5 w-5 accent-teal-600"
            />
            <span>🔔 المؤثرات الصوتية</span>
          </label>

          <label className="flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-white p-3.5 font-black text-mosque-deep cursor-pointer">
            <input
              type="checkbox"
              checked={settings.sound.tts}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  sound: { ...settings.sound, tts: e.target.checked },
                })
              }
              className="h-5 w-5 accent-teal-600"
            />
            <span>🗣️ القراءة الصوتية الآلية</span>
          </label>

          <div className="rounded-2xl border border-emerald-100 bg-white p-3.5">
            <label className="block text-xs font-black text-slate-600">
              🔊 مستوى الصوت ({Math.round(settings.sound.volume * 100)}%)
            </label>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.1}
              value={settings.sound.volume}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  sound: { ...settings.sound, volume: Number(e.target.value) },
                })
              }
              className="mt-2 w-full accent-teal-600"
            />
          </div>

          <div className="rounded-2xl border border-emerald-100 bg-white p-3.5">
            <label className="block text-xs font-black text-slate-600">
              ⏱️ وقت سؤال المسابقة ({settings.competition.seconds} ثانية)
            </label>
            <input
              type="range"
              min={10}
              max={60}
              step={5}
              value={settings.competition.seconds}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  competition: { seconds: Number(e.target.value) },
                })
              }
              className="mt-2 w-full accent-teal-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-4">
          <p className="text-sm font-black text-mosque-green">{statusMsg}</p>
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveAll()}
            className="btn-primary px-6 py-2.5 text-base"
          >
            {saving ? "⏳ جارٍ الحفظ..." : "💾 حفظ الإعدادات وتطبيقها"}
          </button>
        </div>
      </div>
    </details>
  );
}

function SoundLibraryManager() {
  const [sounds, setSounds] = useState<Record<string, CustomSoundMeta>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [recKey, setRecKey] = useState<string | null>(null);
  const [recSeconds, setRecSeconds] = useState(0);
  const [msg, setMsg] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadSounds = useCallback(async () => {
    try {
      const res = await fetch("/api/sounds", { cache: "no-store" });
      const data = await res.json();
      if (data?.sounds) setSounds(data.sounds);
    } catch {}
  }, []);

  useEffect(() => {
    void loadSounds();
  }, [loadSounds]);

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
      setMsg("✅ تم حفظ الملف الصوتي في قاعدة البيانات بنجاح.");
      await loadSounds();
    } catch (err) {
      setMsg(`⚠️ ${err instanceof Error ? err.message : "تعذر الرفع"}`);
    } finally {
      setBusyKey(null);
    }
  }

  async function deleteSound(slotKey: string) {
    setBusyKey(slotKey);
    try {
      await teacherFetch(`/api/sounds/${encodeURIComponent(slotKey)}`, {
        method: "DELETE",
      });
      setMsg("🗑️ تم حذف الصوت المخصص واستعادة الصوت الافتراضي.");
      await loadSounds();
    } catch {
      setMsg("⚠️ تعذر الحذف");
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
        const blob = new Blob(chunksRef.current, { type: finalMime });
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        setRecKey(null);
        if (timerRef.current) window.clearInterval(timerRef.current);
        if (blob.size > 0) {
          void uploadSound(slotKey, blob, `record-${slotKey}.webm`);
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecKey(slotKey);
      setRecSeconds(0);
      setMsg(`🎙️ جارٍ التسجيل لـ «${label}»... اضغط إيقاف وحفظ عند الانتهاء.`);
      timerRef.current = window.setInterval(
        () => setRecSeconds((s) => s + 1),
        1000
      );
    } catch {
      setMsg("⚠️ لم يُسمح بالوصول إلى الميكروفون.");
    }
  }

  const narrationSlots = SOUND_SLOTS.filter((s) => s.group === "narration");
  const effectSlots = SOUND_SLOTS.filter((s) => s.group === "effects");
  const customNarrations = narrationSlots.filter((s) => sounds[s.key]).length;
  const customEffects = effectSlots.filter((s) => sounds[s.key]).length;

  function renderSlotCard(slot: (typeof SOUND_SLOTS)[number]) {
    const custom = sounds[slot.key];
    const isBusy = busyKey === slot.key;
    const isRec = recKey === slot.key;

    return (
      <div
        key={slot.key}
        className={`rounded-2xl border p-3.5 ${
          custom
            ? "border-emerald-300 bg-emerald-50/50"
            : "border-emerald-100 bg-white"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-black text-slate-800">{slot.label}</p>
            <p className="text-xs font-bold text-slate-500">{slot.hint}</p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
              custom
                ? "bg-emerald-200 text-emerald-900"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {custom ? "مخصص ✅" : "افتراضي"}
          </span>
        </div>

        {custom && (
          <p className="mt-1 text-xs font-bold text-emerald-800">
            📁 {custom.filename} • {formatBytes(custom.size)}
          </p>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {custom && (
            <button
              type="button"
              onClick={() => {
                audioRef.current?.pause();
                const a = new Audio(
                  `/api/sounds/${encodeURIComponent(slot.key)}?t=${encodeURIComponent(custom.updatedAt)}`
                );
                audioRef.current = a;
                a.play().catch(() => {});
              }}
              className="btn-ghost px-3 py-1 text-xs"
            >
              ▶️ تشغيل
            </button>
          )}

          <label className="btn-ghost cursor-pointer px-3 py-1 text-xs">
            📤 {custom ? "استبدال" : "رفع ملف"}
            <input
              type="file"
              accept="audio/*"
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
              className="animate-pulse rounded-xl bg-rose-500 px-3 py-1 text-xs font-black text-white cursor-pointer"
            >
              ⏹ إيقاف وحفظ ({recSeconds} ث)
            </button>
          ) : (
            <button
              type="button"
              disabled={isBusy || Boolean(recKey)}
              onClick={() => void startRecording(slot.key, slot.label)}
              className="btn-ghost px-3 py-1 text-xs"
            >
              🎙️ تسجيل
            </button>
          )}

          {custom && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void deleteSound(slot.key)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-1 text-xs font-black text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              🗑️ حذف
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <details className="card overflow-hidden">
      <summary className="cursor-pointer select-none px-5 py-4 text-xl font-black text-mosque-deep hover:bg-mosque-mint/40">
        🎵 مكتبة الأصوات المخصصة — التحكم الكامل في قراءة جميع الشرائح العشر
        <span className="mr-2 text-sm font-bold text-slate-500">
          ({Object.keys(sounds).length} من {SOUND_SLOTS.length} مخصصة)
        </span>
      </summary>

      <div className="space-y-5 border-t border-emerald-100 p-5">
        <p className="rounded-2xl bg-mosque-sand px-4 py-2.5 text-xs font-bold text-mosque-deep sm:text-sm">
          💡 يمكنك رفع ملف صوتي جاهز (MP3/WAV/M4A) أو الضغط على «🎙️ تسجيل»
          لتسجيل صوتك مباشرة لكل شريحة؛ تُحفظ الأصوات المخصصة داخل قاعدة بيانات
          Neon / PostgreSQL لتعمل على Vercel بدون الحاجة لتخزين خارجي.
        </p>
        {msg && <p className="text-sm font-black text-mosque-green">{msg}</p>}

        <div>
          <h3 className="text-lg font-black text-mosque-deep">
            🗣️ قراءة وتسميع الشرائح العشر (زر «استمع» عند الطالب والسبورة)
            <span className="mr-2 text-xs font-bold text-slate-500">
              ({customNarrations} من {narrationSlots.length} مخصصة)
            </span>
          </h3>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {narrationSlots.map(renderSlotCard)}
          </div>
        </div>

        <div className="border-t border-emerald-100 pt-4">
          <h3 className="text-lg font-black text-mosque-deep">
            🔔 المؤثرات الصوتية للتقييم والتحفيز
            <span className="mr-2 text-xs font-bold text-slate-500">
              ({customEffects} من {effectSlots.length} مخصصة)
            </span>
          </h3>
          <div className="mt-3 grid gap-3 lg:grid-cols-3">
            {effectSlots.map(renderSlotCard)}
          </div>
        </div>
      </div>
    </details>
  );
}

function TeacherDashboardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const classroomFilter = searchParams.get("classroom") ?? "";

  const [state, setState] = useState<"init" | "login" | "loading" | "ready" | "error">("init");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [errMsg, setErrMsg] = useState("");
  const [creatingComp, setCreatingComp] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  // Student inline edit modal state
  const [editingStudent, setEditingStudent] = useState<{
    id: number;
    name: string;
    classroom: string;
  } | null>(null);

  const loadOverview = useCallback(async () => {
    if (!getStoredTeacherToken()) {
      setState("login");
      return;
    }
    setState((prev) => (prev === "ready" ? "ready" : "loading"));
    try {
      const res = await teacherFetch(
        `/api/teacher/overview?classroom=${encodeURIComponent(classroomFilter)}`
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok || !json?.data) {
        throw new Error(json?.error ?? "تعذر جلب البيانات");
      }
      setData(json.data);
      setErrMsg("");
      setState("ready");
    } catch (err) {
      if (err instanceof UnauthorizedError) {
        clearTeacherToken();
        setData(null);
        setState("login");
        return;
      }
      setErrMsg(err instanceof Error ? err.message : "خطأ غير متوقع");
      setState("error");
    }
  }, [classroomFilter]);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) setSettings(normalizeSettings(d.settings));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handleLogout() {
    try {
      await fetch("/api/teacher/logout", { method: "POST" });
    } catch {}
    clearTeacherToken();
    setData(null);
    setState("login");
  }

  async function handleCreateDeviceCompetition() {
    setCreatingComp(true);
    try {
      const res = await teacherFetch("/api/competitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ classroom: classroomFilter }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.code) {
        router.push(`/board/${json.code}`);
      } else {
        window.alert(json?.error ?? "تعذر إنشاء المسابقة");
        setCreatingComp(false);
      }
    } catch {
      window.alert("تعذر إنشاء المسابقة");
      setCreatingComp(false);
    }
  }

  async function handleExportCsv() {
    setExportingCsv(true);
    try {
      const res = await teacherFetch(
        `/api/teacher/export?classroom=${encodeURIComponent(classroomFilter)}`
      );
      if (!res.ok) throw new Error("فشل التصدير");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `تقرير-آداب-المسجد${classroomFilter ? "-" + classroomFilter : ""}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.alert("تعذر تصدير ملف CSV");
    } finally {
      setExportingCsv(false);
    }
  }

  async function handleDeleteStudent(id: number, name: string) {
    if (!window.confirm(`هل تريد حذف الطالب «${name}» وجميع محاولاته؟`)) return;
    try {
      const res = await teacherFetch(`/api/teacher/students/${id}`, {
        method: "DELETE",
      });
      if (res.ok) void loadOverview();
    } catch {}
  }

  async function handleSaveStudentEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      const res = await teacherFetch(
        `/api/teacher/students/${editingStudent.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editingStudent.name,
            classroom: editingStudent.classroom,
          }),
        }
      );
      if (res.ok) {
        setEditingStudent(null);
        void loadOverview();
      }
    } catch {}
  }

  if (state === "login") {
    return (
      <TeacherLoginScreen
        onSuccess={(token) => {
          saveTeacherToken(token);
          void loadOverview();
        }}
      />
    );
  }

  if (state === "init" || (state === "loading" && !data)) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="card flex items-center gap-4 px-8 py-6">
          <span className="animate-float text-4xl">🕌</span>
          <p className="text-lg font-black text-mosque-deep">
            جارٍ تحميل بيانات لوحة المعلم...
          </p>
        </div>
      </main>
    );
  }

  if (state === "error" || !data) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-lg p-8 text-center">
          <div className="text-5xl">⚠️</div>
          <h1 className="mt-3 text-2xl font-black text-mosque-deep">
            تعذر تحميل بيانات الطلاب
          </h1>
          {errMsg && (
            <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">
              {errMsg}
            </p>
          )}
          <p className="mt-3 text-sm font-bold text-slate-500">
            عند النشر على Vercel، يُربط النظام تلقائياً بقاعدة بيانات{" "}
            <code>Neon</code> من تبويب <code>Storage → Neon</code> (عبر{" "}
            <code>NEON_DATABASE_URL</code> أو <code>DATABASE_URL</code>).
          </p>
          <div className="mt-4 flex justify-center">
            <DatabaseStatusBadge />
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="btn-primary"
            >
              🔄 إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="btn-ghost"
            >
              🚪 تسجيل الخروج
            </button>
          </div>
        </section>
      </main>
    );
  }

  const { totals } = data;

  return (
    <div className="min-h-screen pb-14">
      {/* Top Teacher Header */}
      <header className="pattern-bg text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6">
          <div>
            <h1 className="text-2xl font-black sm:text-3xl">
              👨‍🏫 لوحة المعلم — التحكم بالشرائح ومتابعة الطلاب
            </h1>
            <p className="mt-1 text-sm font-bold text-emerald-100">
              {settings.schoolName} • {GRADE_TITLE} • الدرس {LESSON_NUMBER}:{" "}
              {LESSON_SHORT_TITLE} (ص {PAGES_RANGE})
            </p>
            <div className="mt-2.5">
              <DatabaseStatusBadge light />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="rounded-xl border-2 border-white/40 px-3.5 py-2 text-sm font-black hover:bg-white/10"
            >
              🏠 صفحة الطالب
            </Link>
            <Link
              href="/teacher/slides"
              className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-black text-mosque-deep shadow hover:bg-amber-300"
            >
              🖥️ عرض الشرائح للسبورة
            </Link>
            <Link
              href="/teacher/quiz"
              className="rounded-xl bg-emerald-400 px-4 py-2 text-sm font-black text-mosque-deep shadow hover:bg-emerald-300"
            >
              🏆 مسابقة المجموعتين
            </Link>
            <button
              type="button"
              disabled={creatingComp}
              onClick={() => void handleCreateDeviceCompetition()}
              className="rounded-xl bg-rose-500 px-4 py-2 text-sm font-black text-white shadow hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
            >
              {creatingComp ? "⏳ جارٍ التجهيز..." : "📱 مسابقة بالأجهزة"}
            </button>
            <button
              type="button"
              disabled={exportingCsv}
              onClick={() => void handleExportCsv()}
              className="rounded-xl bg-white px-3.5 py-2 text-sm font-black text-mosque-deep hover:bg-emerald-50 cursor-pointer"
            >
              {exportingCsv ? "⏳..." : "⬇️ تصدير Excel (CSV)"}
            </button>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="rounded-xl border border-white/40 px-3.5 py-2 text-sm font-black hover:bg-white/10 cursor-pointer"
            >
              🔄 تحديث
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-xl bg-black/25 px-3.5 py-2 text-sm font-black hover:bg-black/40 cursor-pointer"
            >
              🚪 خروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-6">
        {/* Classroom Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black text-mosque-deep">
              🏫 تصفية حسب الشعبة:
            </span>
            <Link
              href="/teacher"
              className={`rounded-full px-4 py-1.5 text-sm font-black transition ${
                !classroomFilter
                  ? "bg-mosque-teal text-white shadow"
                  : "bg-white text-slate-700 border border-emerald-200 hover:bg-mosque-mint"
              }`}
            >
              الكل
            </Link>
            {settings.classrooms.map((cls) => (
              <Link
                key={cls}
                href={`/teacher?classroom=${encodeURIComponent(cls)}`}
                className={`rounded-full px-4 py-1.5 text-sm font-black transition ${
                  classroomFilter === cls
                    ? "bg-mosque-teal text-white shadow"
                    : "bg-white text-slate-700 border border-emerald-200 hover:bg-mosque-mint"
                }`}
              >
                {cls}
              </Link>
            ))}
          </div>

          <Link
            href="/teacher/plan"
            className="btn-ghost px-4 py-1.5 text-xs sm:text-sm"
          >
            🖨️ خطة الدرس الرسمية القابلة للطباعة
          </Link>
        </div>

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: "👥",
              label: "إجمالي الطلاب المسجلين",
              value: totals.totalStudents,
              sub: classroomFilter || "جميع الشعب",
            },
            {
              icon: "✅",
              label: "أكملوا رحلة الدرس",
              value: totals.completedStudents,
              sub: `من أصل ${totals.totalStudents} طالب`,
            },
            {
              icon: "📊",
              label: "متوسط الإتقان العام",
              value: `${totals.avgPercent}%`,
              sub: getGradeLabel(totals.avgPercent),
            },
            {
              icon: "📝",
              label: "إجمالي المحاولات المحفوظة",
              value: totals.totalAttempts,
              sub: "مزامنة تلقائية في قاعدة البيانات",
            },
          ].map((card) => (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between">
                <span className="text-3xl">{card.icon}</span>
                <span className="rounded-full bg-mosque-mint px-2.5 py-0.5 text-xs font-black text-mosque-deep">
                  {card.sub}
                </span>
              </div>
              <p className="mt-3 text-3xl font-black text-mosque-deep">
                {card.value}
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-500">
                {card.label}
              </p>
            </div>
          ))}
        </section>

        {/* Per-Slide Analytics */}
        <section className="card p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-black text-mosque-deep">
                📈 تحليل أداء الطلاب في الشرائح العشر (ص {PAGES_RANGE})
              </h2>
              <p className="text-xs font-bold text-slate-500">
                يساعد المعلم على معرفة الشريحة التي تحتاج إلى مراجعة وتعزيز داخل
                الحصة
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {data.stationAnalytics.map((st) => (
              <div
                key={st.key}
                className="rounded-2xl border border-emerald-100 bg-white p-3.5"
              >
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-mosque-deep">
                    {st.index}. {st.icon}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-800">
                    {st.page}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-sm font-black text-slate-800" title={st.title}>
                  {st.title}
                </p>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-mosque-teal"
                    style={{ width: `${st.avgPercent}%` }}
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-slate-500">
                  <span>إنجاز: {st.completedCount}</span>
                  <span>متوسط: {st.avgPercent}%</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Settings & Slide Count Manager */}
        <SettingsAndSlidesManager onSettingsSaved={setSettings} />

        {/* Sound Library */}
        <SoundLibraryManager />

        {/* Teaching Strategies */}
        <details className="card overflow-hidden">
          <summary className="cursor-pointer select-none px-5 py-4 text-xl font-black text-mosque-deep hover:bg-mosque-mint/40">
            📚 استراتيجيات التدريس المقترحة للدرس
            <span className="mr-2 text-sm font-bold text-slate-500">
              ({TEACHING_STRATEGIES.length} استراتيجيات مرتبطة بشرائح الدرس)
            </span>
          </summary>
          <div className="border-t border-emerald-100 p-5">
            <div className="grid gap-3 md:grid-cols-2">
              {TEACHING_STRATEGIES.map((st) => (
                <div
                  key={st.name}
                  className="rounded-2xl border border-emerald-100 bg-white p-4"
                >
                  <p className="flex items-center gap-2 text-lg font-black text-mosque-deep">
                    <span className="text-2xl">{st.icon}</span> {st.name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-600">
                    {st.desc}
                  </p>
                  <p className="mt-2 text-xs font-black text-mosque-teal">
                    📍 {st.stations}
                  </p>
                  <p className="mt-1 text-xs font-bold text-slate-500">
                    🛠️ {st.how}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <Link href="/teacher/plan" className="btn-primary px-6 py-2.5">
                🖨️ فتح خطة الدرس الكاملة القابلة للطباعة
              </Link>
            </div>
          </div>
        </details>

        {/* Students Table */}
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-100 px-5 py-4">
            <h2 className="text-xl font-black text-mosque-deep">
              🎓 سجل نتائج الطلاب ({data.students.length})
            </h2>
            <span className="text-xs font-bold text-slate-500">
              اضغط «▾ التفاصيل» تحت اسم الطالب لعرض نقاط كل شريحة
            </span>
          </div>

          {data.students.length === 0 ? (
            <div className="p-10 text-center">
              <div className="text-5xl">🕌</div>
              <p className="mt-3 text-lg font-black text-slate-600">
                لا يوجد طلاب مسجلون بعد
              </p>
              <p className="mt-1 text-sm font-bold text-slate-400">
                بمجرد بدء أي طالب للرحلة من الصفحة الرئيسية ستظهر نتائجه هنا
                لحظياً في قاعدة البيانات.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-right text-sm">
                <thead className="bg-mosque-mint text-xs font-black text-mosque-deep">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">الاسم والتفاصيل</th>
                    <th className="px-4 py-3">الشعبة</th>
                    <th className="px-4 py-3">المحاولات</th>
                    <th className="px-4 py-3">أفضل نتيجة</th>
                    <th className="px-4 py-3">التقدير</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">آخر نشاط</th>
                    <th className="px-4 py-3">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {data.students.map((st, idx) => {
                    const best = st.best;
                    const reportTarget = best ?? st.latest;
                    const statusBadge =
                      st.attempts.length === 0
                        ? {
                            label: "لم يبدأ",
                            cls: "bg-slate-100 text-slate-600",
                          }
                        : st.completedCount > 0
                          ? {
                              label: "أكمل الدرس ✅",
                              cls: "bg-emerald-100 text-emerald-800",
                            }
                          : {
                              label: `قيد التنفيذ ⏳ (${st.latest?.stationsDone ?? 0}/${settings.enabledSlideKeys.length})`,
                              cls: "bg-amber-100 text-amber-800",
                            };

                    return (
                      <tr
                        key={st.id}
                        className="border-t border-emerald-50 align-top odd:bg-white even:bg-emerald-50/25"
                      >
                        <td className="px-4 py-3 font-bold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-black text-slate-800">{st.name}</p>
                          <details className="mt-1">
                            <summary className="cursor-pointer select-none text-xs font-black text-mosque-teal hover:underline">
                              ▾ التفاصيل ({st.attempts.length} محاولة)
                            </summary>
                            <div className="mt-2 w-[min(76vw,860px)] space-y-2.5">
                              {st.attempts.map((att, aIdx) => {
                                const byKey = new Map(
                                  att.results.map((r) => [r.stationKey, r])
                                );
                                return (
                                  <div
                                    key={att.id}
                                    className="rounded-2xl border border-emerald-100 bg-white p-3.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                                      <span className="font-black text-mosque-deep">
                                        المحاولة {st.attempts.length - aIdx} (#
                                        {att.id})
                                      </span>
                                      <div className="flex flex-wrap items-center gap-2 text-slate-600">
                                        <span>
                                          🕒 {formatDateTimeAr(att.startedAt)}
                                        </span>
                                        <span>
                                          ⏱️ {formatDurationAr(att.durationSec)}
                                        </span>
                                        <span className="rounded-full bg-mosque-mint px-2.5 py-0.5 font-black text-mosque-deep">
                                          {att.score}/{att.maxScore} (
                                          {att.percent}%)
                                        </span>
                                      </div>
                                    </div>

                                    <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                                      {STATIONS.map((slide, sIdx) => {
                                        const r = byKey.get(slide.key);
                                        return (
                                          <div
                                            key={slide.key}
                                            className={`rounded-xl border px-2 py-1.5 text-center text-[11px] font-black ${
                                              !r
                                                ? "border-slate-200 bg-slate-50 text-slate-400"
                                                : r.correct
                                                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                                                  : "border-amber-200 bg-amber-50 text-amber-900"
                                            }`}
                                          >
                                            <div>
                                              {sIdx + 1}. {slide.icon}
                                            </div>
                                            <div>
                                              {r
                                                ? `${r.points}/${r.maxPoints}`
                                                : "—"}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </details>
                        </td>
                        <td className="px-4 py-3 font-bold">{st.classroom}</td>
                        <td className="px-4 py-3 font-bold">
                          {st.attempts.length}
                        </td>
                        <td className="px-4 py-3 font-black text-mosque-deep">
                          {best ? (
                            <>
                              {best.score}/{best.maxScore}{" "}
                              <span className="text-xs text-slate-500">
                                ({best.percent}%)
                              </span>
                              <div className="text-amber-500">
                                {"⭐".repeat(calcStars(best.score, best.maxScore))}
                              </div>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 font-bold">
                          {best && st.completedCount > 0
                            ? getGradeLabel(best.percent)
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-black ${statusBadge.cls}`}
                          >
                            {statusBadge.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-slate-500">
                          {formatDateTimeAr(st.lastActivity)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {reportTarget && (
                              <Link
                                href={`/teacher/report/${reportTarget.id}`}
                                className="rounded-xl bg-mosque-teal px-3 py-1.5 text-xs font-black text-white hover:bg-mosque-deep"
                              >
                                📄 تقرير PDF
                              </Link>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setEditingStudent({
                                  id: st.id,
                                  name: st.name,
                                  classroom: st.classroom,
                                })
                              }
                              className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-black text-mosque-deep hover:bg-mosque-mint cursor-pointer"
                            >
                              ✏️ تعديل
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteStudent(st.id, st.name)
                              }
                              className="rounded-xl border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-black text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              🗑️ حذف
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form
            onSubmit={handleSaveStudentEdit}
            className="card w-full max-w-md animate-pop p-6 space-y-4"
          >
            <h3 className="text-xl font-black text-mosque-deep">
              ✏️ تعديل بيانات الطالب
            </h3>
            <div>
              <label className="mb-1 block text-sm font-black text-slate-700">
                الاسم
              </label>
              <input
                value={editingStudent.name}
                onChange={(e) =>
                  setEditingStudent({ ...editingStudent, name: e.target.value })
                }
                required
                className="w-full rounded-xl border-2 border-emerald-200 px-3.5 py-2.5 font-bold outline-none focus:border-mosque-teal"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-black text-slate-700">
                الشعبة
              </label>
              <select
                value={editingStudent.classroom}
                onChange={(e) =>
                  setEditingStudent({
                    ...editingStudent,
                    classroom: e.target.value,
                  })
                }
                className="w-full rounded-xl border-2 border-emerald-200 bg-white px-3.5 py-2.5 font-bold outline-none focus:border-mosque-teal"
              >
                {settings.classrooms.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="btn-ghost px-4 py-2 text-sm"
              >
                إلغاء
              </button>
              <button type="submit" className="btn-primary px-5 py-2 text-sm">
                حفظ التعديلات
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function TeacherPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center px-4">
          <div className="card flex items-center gap-4 px-8 py-6">
            <span className="animate-float text-4xl">🕌</span>
            <p className="text-lg font-black text-mosque-deep">
              جارٍ التحميل...
            </p>
          </div>
        </main>
      }
    >
      <TeacherDashboardInner />
    </Suspense>
  );
}
