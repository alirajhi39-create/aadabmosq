import {
  DEFAULT_CLASSROOMS,
  DEFAULT_SCHOOL_NAME,
  STATIONS,
} from "./lesson-data";

export interface AppSettings {
  schoolName: string;
  teacherName: string;
  classrooms: string[];
  enabledSlideKeys: string[];
  sound: {
    effects: boolean;
    tts: boolean;
    volume: number;
    rate: number;
  };
  competition: {
    seconds: number;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  schoolName: DEFAULT_SCHOOL_NAME,
  teacherName: "معلم الدراسات الإسلامية",
  classrooms: DEFAULT_CLASSROOMS,
  enabledSlideKeys: STATIONS.map((s) => s.key),
  sound: {
    effects: true,
    tts: true,
    volume: 0.8,
    rate: 0.92,
  },
  competition: {
    seconds: 20,
  },
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function normalizeSettings(raw: unknown): AppSettings {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const soundObj =
    obj.sound && typeof obj.sound === "object"
      ? (obj.sound as Record<string, unknown>)
      : {};
  const compObj =
    obj.competition && typeof obj.competition === "object"
      ? (obj.competition as Record<string, unknown>)
      : {};

  const validKeys = new Set(STATIONS.map((s) => s.key));
  const rawSlideKeys = Array.isArray(obj.enabledSlideKeys)
    ? obj.enabledSlideKeys.filter(
        (k): k is string => typeof k === "string" && validKeys.has(k)
      )
    : [];

  // Preserve canonical lesson order
  const orderedSlideKeys = STATIONS.map((s) => s.key).filter((k) =>
    rawSlideKeys.includes(k)
  );

  return {
    schoolName:
      typeof obj.schoolName === "string" && obj.schoolName.trim().length > 0
        ? obj.schoolName.trim().slice(0, 80)
        : DEFAULT_SETTINGS.schoolName,
    teacherName:
      typeof obj.teacherName === "string" && obj.teacherName.trim().length > 0
        ? obj.teacherName.trim().slice(0, 80)
        : DEFAULT_SETTINGS.teacherName,
    classrooms: DEFAULT_CLASSROOMS,
    enabledSlideKeys:
      orderedSlideKeys.length > 0
        ? orderedSlideKeys
        : DEFAULT_SETTINGS.enabledSlideKeys,
    sound: {
      effects:
        typeof soundObj.effects === "boolean"
          ? soundObj.effects
          : DEFAULT_SETTINGS.sound.effects,
      tts:
        typeof soundObj.tts === "boolean"
          ? soundObj.tts
          : DEFAULT_SETTINGS.sound.tts,
      volume:
        typeof soundObj.volume === "number" && Number.isFinite(soundObj.volume)
          ? clamp(soundObj.volume, 0, 1)
          : DEFAULT_SETTINGS.sound.volume,
      rate:
        typeof soundObj.rate === "number" && Number.isFinite(soundObj.rate)
          ? clamp(soundObj.rate, 0.6, 1.3)
          : DEFAULT_SETTINGS.sound.rate,
    },
    competition: {
      seconds:
        typeof compObj.seconds === "number" && Number.isFinite(compObj.seconds)
          ? clamp(Math.round(compObj.seconds), 10, 90)
          : DEFAULT_SETTINGS.competition.seconds,
    },
  };
}
