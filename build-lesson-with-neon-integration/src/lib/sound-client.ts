export interface SoundSlotDef {
  key: string;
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

export const SOUND_SLOTS: SoundSlotDef[] = [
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
    key: "tts-mosque-virtue",
    group: "narration",
    label: "حديث فضل المسجد (الشريحة ١)",
    hint: "«أحب البلاد إلى الله تعالى مساجدها»",
  },
  {
    key: "tts-enter-exit-feet",
    group: "narration",
    label: "آداب الدخول والخروج (الشريحة ٢)",
    hint: "شرح القدم اليمنى واليسرى ودعاءي المسجد",
  },
  {
    key: "tts-order-mosque-duas",
    group: "narration",
    label: "قراءة دعاءي الدخول والخروج (الشريحة ٣)",
    hint: "تسميع دعاء الدخول ودعاء الخروج",
  },
  {
    key: "tts-activity-1-quiet",
    group: "narration",
    label: "قصة مهند في المسجد (الشريحة ٤)",
    hint: "قراءة نشاط (١) ص ٧٣",
  },
  {
    key: "tts-enrichment-home-duas",
    group: "narration",
    label: "إثراء: أدعية المنزل (الشريحة ٧)",
    hint: "دعاء الخروج من المنزل ودعاء الدخول إليه ص ٧٥",
  },
  {
    key: "tts-recommended-deeds",
    group: "narration",
    label: "الأعمال المستحبة قبل الإقامة (الشريحة ٥)",
    hint: "قراءة قائمة الأعمال المستحبة داخل المسجد ص ٧٣",
  },
  {
    key: "tts-activity-2-cleanliness",
    group: "narration",
    label: "قراءة سلوكات نشاط ٢ (الشريحة ٦)",
    hint: "قراءة سلوكات نظافة المسجد ورائحته ص ٧٤",
  },
  {
    key: "tts-eval-1-match",
    group: "narration",
    label: "قراءة دعاءي التقويم الأول (الشريحة ٨)",
    hint: "ربط الدعاء بالصورة المناسبة له ص ٧٦",
  },
  {
    key: "tts-eval-3-truefalse",
    group: "narration",
    label: "قراءة عبارات التقويم الثالث (الشريحة ١٠)",
    hint: "قراءة عبارات صح وخطأ الختامية ص ٧٦",
  },
  {
    key: "tts-eval-2-tahiyyah",
    group: "narration",
    label: "حديث تحية المسجد (الشريحة ٩)",
    hint: "«إذا دخل أحدكم المسجد فليركع ركعتين قبل أن يجلس»",
  },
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
  options: { volume: number; rate: number; muted: boolean; ttsEnabled: boolean }
): void {
  if (options.muted || typeof window === "undefined") return;
  const slotKey = `tts-${stationKey}`;

  if (customMap[slotKey]) {
    try {
      window.speechSynthesis?.cancel();
      activeAudioEl?.pause();
      const audio = new Audio(
        `/api/sounds/${encodeURIComponent(slotKey)}?t=${encodeURIComponent(customMap[slotKey].updatedAt)}`
      );
      audio.volume = Math.min(1, Math.max(0, options.volume));
      activeAudioEl = audio;
      audio.play().catch(() => {});
      return;
    } catch {
      // fallback to speechSynthesis
    }
  }

  if (!options.ttsEnabled || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "ar-SA";
    utter.rate = options.rate;
    utter.volume = options.volume;
    const voices = window.speechSynthesis.getVoices();
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arVoice) utter.voice = arVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore unsupported browser TTS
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
