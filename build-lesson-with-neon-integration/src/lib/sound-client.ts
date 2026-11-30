import { STATIONS } from "./lesson-data";

export interface SoundSlotDef {
  key: string;
  stationKey?: string;
  slideNumber?: number;
  page?: string;
  icon?: string;
  defaultText?: string;
  group: "effects" | "narration";
  label: string;
  hint: string;
}

export interface CustomSoundMeta {
  key: string;
  filename: string;
  mimeType: string;
  size: number;
  updatedAt: string;
}

export function getSlideSoundSlotKey(stationKey: string): string {
  return `tts-${stationKey}`;
}

export const EFFECT_SLOTS: SoundSlotDef[] = [
  {
    key: "fx-correct",
    group: "effects",
    label: "صوت الإجابة الصحيحة",
    hint: "يُشغَّل عند كل إجابة صحيحة بدل النغمة الافتراضية",
  },
  {
    key: "fx-wrong",
    group: "effects",
    label: "صوت المحاولة الخاطئة",
    hint: "يُشغَّل عند الإجابة غير الصحيحة",
  },
  {
    key: "fx-complete",
    group: "effects",
    label: "صوت إتمام الدرس والشهادة",
    hint: "يُشغَّل عند إنهاء جميع الشرائح بنجاح",
  },
  {
    key: "fx-question-reveal",
    group: "effects",
    label: "صوت ظهور نتيجة السؤال في المسابقة",
    hint: "يُشغَّل عند كشف نتيجة الطلاب لكل سؤال (اختياري بدل النغمة الموسيقية)",
  },
];

export const SLIDE_SOUND_SLOTS: SoundSlotDef[] = STATIONS.map((st, idx) => ({
  key: getSlideSoundSlotKey(st.key),
  stationKey: st.key,
  slideNumber: idx + 1,
  page: st.page,
  icon: st.icon,
  defaultText: st.tts,
  group: "narration" as const,
  label: `الشريحة ${idx + 1}: ${st.title}`,
  hint: `${st.page} • ${st.subtitle}`,
}));

export const SOUND_SLOTS: SoundSlotDef[] = [
  ...SLIDE_SOUND_SLOTS,
  ...EFFECT_SLOTS,
];

let audioCtx: AudioContext | null = null;
let activeAudioEl: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudioContext(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore
  }
}

const COUNTDOWN_MELODY_NOTES = [
  523.25, // C5
  659.25, // E5
  587.33, // D5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  523.25, // C5
  392.0,  // G4
];

const URGENT_MELODY_NOTES = [
  1046.5, // C6
  987.77, // B5
  880.0,  // A5
  783.99, // G5
  659.25, // E5
];

export function playCountdownMusicNote(
  secondsLeft: number,
  volume = 0.8,
  muted = false
): void {
  if (muted || secondsLeft <= 0 || typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const vol = Math.min(0.32, Math.max(0.05, volume * 0.25));
  const isUrgent = secondsLeft <= 5;

  if (!isUrgent) {
    // Cheerful marimba/bell beat + subtle warm bass on alternate beats
    const note =
      COUNTDOWN_MELODY_NOTES[secondsLeft % COUNTDOWN_MELODY_NOTES.length];
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(note, now);
    harm.type = "sine";
    harm.frequency.setValueAtTime(note * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    harmGain.gain.setValueAtTime(0.001, now);
    harmGain.gain.linearRampToValueAtTime(vol * 0.28, now + 0.01);
    harmGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    harm.connect(harmGain);
    gain.connect(ctx.destination);
    harmGain.connect(ctx.destination);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.24);
    harm.stop(now + 0.16);

    // Warm rhythmic bass note on even seconds
    if (secondsLeft % 2 === 0) {
      const bass = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bass.type = "sine";
      bass.frequency.setValueAtTime(secondsLeft % 4 === 0 ? 130.81 : 196.0, now);
      bassGain.gain.setValueAtTime(0.001, now);
      bassGain.gain.linearRampToValueAtTime(vol * 0.55, now + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      bass.connect(bassGain);
      bassGain.connect(ctx.destination);
      bass.start(now);
      bass.stop(now + 0.3);
    }
  } else {
    // Final 5 seconds: energetic double musical chime
    const idx = Math.max(0, Math.min(4, secondsLeft - 1));
    const leadFreq = URGENT_MELODY_NOTES[idx] ?? 783.99;
    [leadFreq, leadFreq * 1.25].forEach((freq, beatIdx) => {
      const startAt = now + beatIdx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(vol * 1.15, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.18);
    });
  }
}

export function playQuestionResultSound(
  hasSuccess: boolean,
  customMap: Record<string, CustomSoundMeta> = {},
  volume = 0.8,
  muted = false
): void {
  if (muted || typeof window === "undefined") return;

  if (customMap["fx-question-reveal"]) {
    try {
      activeAudioEl?.pause();
      const audio = new Audio(
        `/api/sounds/${encodeURIComponent("fx-question-reveal")}?t=${encodeURIComponent(customMap["fx-question-reveal"].updatedAt)}`
      );
      audio.volume = Math.min(1, Math.max(0, volume));
      activeAudioEl = audio;
      audio.play().catch(() => {});
      return;
    } catch {
      // fallback to synth
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const vol = Math.min(0.35, Math.max(0.06, volume * 0.3));

  const notes = hasSuccess
    ? [523.25, 659.25, 783.99, 1046.5] // C5 - E5 - G5 - C6 celebratory fanfare
    : [440.0, 392.0, 329.63]; // A4 - G4 - E4 gentle time-up / reveal cadence

  notes.forEach((freq, idx) => {
    const startAt = now + idx * 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = hasSuccess ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.001, startAt);
    gain.gain.linearRampToValueAtTime(vol, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + 0.36);
  });
}

export function playCustomOrSynthEffect(
  type: "correct" | "wrong" | "complete",
  customMap: Record<string, CustomSoundMeta>,
  volume = 0.8,
  muted = false
): void {
  if (muted || typeof window === "undefined") return;
  const slotKey =
    type === "correct"
      ? "fx-correct"
      : type === "wrong"
        ? "fx-wrong"
        : "fx-complete";

  if (customMap[slotKey]) {
    try {
      activeAudioEl?.pause();
      const audio = new Audio(
        `/api/sounds/${encodeURIComponent(slotKey)}?t=${encodeURIComponent(customMap[slotKey].updatedAt)}`
      );
      audio.volume = Math.min(1, Math.max(0, volume));
      activeAudioEl = audio;
      audio.play().catch(() => {});
      return;
    } catch {
      // fall through to synth
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const gainLevel = Math.min(0.35, Math.max(0.05, volume * 0.3));

  if (type === "correct") {
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);
      gain.gain.setValueAtTime(gainLevel, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.25);
    });
  } else if (type === "wrong") {
    const notes = [310, 250];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(gainLevel * 0.8, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.23);
    });
  } else {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(gainLevel, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.38);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.4);
    });
  }
}

export function speakNarration(
  stationKey: string,
  text: string,
  customMap: Record<string, CustomSoundMeta>,
  options: {
    volume: number;
    rate: number;
    muted: boolean;
    ttsEnabled: boolean;
    onEnded?: () => void;
  }
): void {
  if (options.muted || typeof window === "undefined") {
    options.onEnded?.();
    return;
  }
  const slotKey = getSlideSoundSlotKey(stationKey);

  if (customMap[slotKey]) {
    try {
      window.speechSynthesis?.cancel();
      activeAudioEl?.pause();
      const audio = new Audio(
        `/api/sounds/${encodeURIComponent(slotKey)}?t=${encodeURIComponent(customMap[slotKey].updatedAt)}`
      );
      audio.volume = Math.min(1, Math.max(0, options.volume));
      audio.onended = () => options.onEnded?.();
      activeAudioEl = audio;
      audio.play().catch(() => options.onEnded?.());
      return;
    } catch {
      // fallback to speechSynthesis
    }
  }

  if (!options.ttsEnabled || !("speechSynthesis" in window)) {
    options.onEnded?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-SA";
    utter.rate = options.rate;
    utter.volume = options.volume;
    const voices = window.speechSynthesis.getVoices();
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arVoice) utter.voice = arVoice;
    utter.onend = () => options.onEnded?.();
    utter.onerror = () => options.onEnded?.();
    window.speechSynthesis.speak(utter);
  } catch {
    options.onEnded?.();
  }
}

export function previewTtsText(
  text: string,
  options: { volume: number; rate: number; onEnded?: () => void }
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    options.onEnded?.();
    return;
  }
  try {
    activeAudioEl?.pause();
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-SA";
    utter.rate = options.rate;
    utter.volume = options.volume;
    const voices = window.speechSynthesis.getVoices();
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arVoice) utter.voice = arVoice;
    utter.onend = () => options.onEnded?.();
    utter.onerror = () => options.onEnded?.();
    window.speechSynthesis.speak(utter);
  } catch {
    options.onEnded?.();
  }
}

export function stopAllAudio(): void {
  if (typeof window === "undefined") return;
  try {
    activeAudioEl?.pause();
    window.speechSynthesis?.cancel();
  } catch {
    // ignore
  }
}
