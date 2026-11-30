"use client";

import {
  calcPercent,
  calcStars,
  formatDateGregorianAr,
  formatDateHijriAr,
  getGradeLabel,
  GRADE_TITLE,
  HERO_TITLE_BADGE,
  LESSON_NUMBER,
  LESSON_SHORT_TITLE,
  SUBJECT_TITLE,
} from "@/lib/lesson-data";

const STARS: Array<[number, number, number]> = [
  [75, 65, 1],
  [155, 42, 0.8],
  [245, 88, 0.75],
  [345, 44, 1],
  [455, 52, 0.85],
  [580, 62, 0.9],
  [685, 48, 1],
  [735, 115, 0.75],
  [62, 165, 0.7],
  [742, 215, 0.8],
];

export function MosqueHeroIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 560"
      className={className}
      role="img"
      aria-label="رسم توضيحي للمسجد وبابه المشرق وآداب الدخول بالقدم اليمنى والخروج بالقدم اليسرى"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="m-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ecfdf5" />
          <stop offset="55%" stopColor="#fffbf0" />
          <stop offset="100%" stopColor="#fef0c7" />
        </linearGradient>
        <linearGradient id="m-teal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#14959c" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id="m-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#0b4f3f" />
        </linearGradient>
        <linearGradient id="m-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe082" />
          <stop offset="100%" stopColor="#d49b1f" />
        </linearGradient>
        <linearGradient id="m-sandstone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff7e6" />
          <stop offset="100%" stopColor="#f4dfb6" />
        </linearGradient>
        <linearGradient id="m-door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6b4423" />
          <stop offset="100%" stopColor="#3e2411" />
        </linearGradient>
      </defs>

      <rect width="800" height="560" rx="40" fill="url(#m-sky)" />

      {/* Decorative arch frame */}
      <path
        d="M60 520 V210 A340 210 0 0 1 740 210 V520"
        fill="none"
        stroke="#14959c"
        strokeOpacity="0.14"
        strokeWidth="4"
      />

      {/* Twinkling stars */}
      {STARS.map(([x, y, s], i) => {
        const r = 9 * s;
        const d = `M${x} ${y - r} L${x + 0.3 * r} ${y - 0.3 * r} L${x + r} ${y} L${x + 0.3 * r} ${y + 0.3 * r} L${x} ${y + r} L${x - 0.3 * r} ${y + 0.3 * r} L${x - r} ${y} L${x - 0.3 * r} ${y - 0.3 * r} Z`;
        return (
          <path key={i} d={d} fill="#d49b1f">
            <animate
              attributeName="opacity"
              values="0.35;1;0.35"
              dur="2.8s"
              begin={`${(i % 5) * 0.45}s`}
              repeatCount="indefinite"
            />
          </path>
        );
      })}

      {/* Ground courtyard */}
      <ellipse cx="400" cy="500" rx="310" ry="26" fill="#0b4f3f" opacity="0.1" />
      <path
        d="M110 495 H690 L730 545 H70 Z"
        fill="#f6e7c8"
        opacity="0.75"
      />

      {/* Left & Right Minarets */}
      <rect x="175" y="185" width="58" height="305" rx="10" fill="url(#m-sandstone)" stroke="#e2c893" strokeWidth="2" />
      <rect x="170" y="255" width="68" height="12" rx="5" fill="url(#m-teal)" />
      <path d="M172 188 A32 36 0 0 1 236 188 Z" fill="url(#m-teal)" />
      <line x1="204" y1="136" x2="204" y2="154" stroke="#b87e1b" strokeWidth="3.5" />
      <circle cx="204" cy="132" r="5" fill="#d49b1f" />
      <rect x="194" y="290" width="20" height="40" rx="10" fill="#0f766e" opacity="0.85" />

      <rect x="567" y="185" width="58" height="305" rx="10" fill="url(#m-sandstone)" stroke="#e2c893" strokeWidth="2" />
      <rect x="562" y="255" width="68" height="12" rx="5" fill="url(#m-teal)" />
      <path d="M564 188 A32 36 0 0 1 628 188 Z" fill="url(#m-teal)" />
      <line x1="596" y1="136" x2="596" y2="154" stroke="#b87e1b" strokeWidth="3.5" />
      <circle cx="596" cy="132" r="5" fill="#d49b1f" />
      <rect x="586" y="290" width="20" height="40" rx="10" fill="#0f766e" opacity="0.85" />

      {/* Main Mosque Building */}
      <path d="M265 268 A135 125 0 0 1 535 268 Z" fill="url(#m-teal)" />
      <path
        d="M305 240 Q400 165 495 240"
        fill="none"
        stroke="#99f6e4"
        strokeWidth="6"
        strokeLinecap="round"
        opacity="0.45"
      />
      <line x1="400" y1="112" x2="400" y2="145" stroke="#b87e1b" strokeWidth="4.5" />
      <path
        d="M400 86 A15 15 0 1 0 400 116 A16 16 0 0 1 400 86 Z"
        fill="url(#m-gold)"
      />

      <rect x="233" y="268" width="334" height="222" rx="14" fill="url(#m-sandstone)" stroke="#e2c893" strokeWidth="2.5" />
      <rect x="233" y="264" width="334" height="16" rx="6" fill="url(#m-gold)" />

      {/* Mosque Windows */}
      <path d="M268 415 V358 A22 22 0 0 1 312 358 V415 Z" fill="url(#m-deep)" />
      <path d="M274 410 V360 A16 16 0 0 1 306 360 V410 Z" fill="#fef3c7" />
      <path d="M488 415 V358 A22 22 0 0 1 532 358 V415 Z" fill="url(#m-deep)" />
      <path d="M494 410 V360 A16 16 0 0 1 526 360 V410 Z" fill="#fef3c7" />

      {/* Grand Mosque Doorway */}
      <path d="M342 490 V362 A58 58 0 0 1 458 362 V490 Z" fill="url(#m-gold)" />
      <path d="M350 490 V366 A50 50 0 0 1 450 366 V490 Z" fill="url(#m-door)" />
      <line x1="400" y1="318" x2="400" y2="490" stroke="#d49b1f" strokeWidth="3" />
      <circle cx="388" cy="418" r="4.5" fill="#ffd56a" />
      <circle cx="412" cy="418" r="4.5" fill="#ffd56a" />

      {/* Courtyard Greenery */}
      <ellipse cx="132" cy="482" rx="44" ry="22" fill="#0f766e" />
      <ellipse cx="102" cy="488" rx="28" ry="15" fill="#14b8a6" />
      <ellipse cx="668" cy="482" rx="44" ry="22" fill="#0f766e" />
      <ellipse cx="698" cy="488" rx="28" ry="15" fill="#14b8a6" />

      {/* Dua Banner Pill at Bottom */}
      <rect x="205" y="504" width="390" height="40" rx="20" fill="#ffffff" stroke="#14959c" strokeWidth="2.5" />
      <text
        x="400"
        y="530"
        textAnchor="middle"
        fill="#0b4f3f"
        fontSize="19"
        fontWeight="800"
        fontFamily="Cairo, Tahoma, sans-serif"
      >
        «أَحَبُّ البِلَادِ إِلَى اللَّهِ تَعَالَى مَسَاجِدُهَا»
      </text>
    </svg>
  );
}

export function MosqueCertificate({
  name,
  classroom,
  score,
  maxScore,
  date,
  schoolName,
  teacherName,
}: {
  name: string;
  classroom: string;
  score: number;
  maxScore: number;
  date: Date;
  schoolName: string;
  teacherName: string;
}) {
  const percent = calcPercent(score, maxScore);
  const stars = calcStars(score, maxScore);
  const hijri = formatDateHijriAr(date);
  const gregorian = formatDateGregorianAr(date);

  return (
    <div id="certificate-wrap" className="w-full">
      <style>{`
        @media print {
          @page { size: A4 landscape; margin: 8mm; }
          #certificate-wrap { width: 272mm !important; max-width: 272mm !important; margin: 0 auto !important; }
          #certificate { box-shadow: none !important; }
        }
      `}</style>

      <div
        id="certificate"
        dir="rtl"
        className="relative mx-auto aspect-[1.414/1] w-full overflow-hidden rounded-3xl border-8 border-[#d49b1f] bg-[#fffbf2] text-[#0b4f3f] shadow-2xl"
        style={{
          printColorAdjust: "exact",
          WebkitPrintColorAdjust: "exact",
        }}
      >
        {/* Subtle Islamic Geometric Pattern */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="mosque-cert-geo"
              width="64"
              height="64"
              patternUnits="userSpaceOnUse"
            >
              <g
                fill="none"
                stroke="#d49b1f"
                strokeOpacity="0.22"
                strokeWidth="1.2"
              >
                <rect x="16" y="16" width="32" height="32" />
                <rect
                  x="16"
                  y="16"
                  width="32"
                  height="32"
                  transform="rotate(45 32 32)"
                />
                <circle cx="32" cy="32" r="6" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#mosque-cert-geo)" />
        </svg>

        <div className="pointer-events-none absolute inset-3 rounded-2xl border-2 border-[#d49b1f]" />
        <div className="pointer-events-none absolute inset-5 rounded-xl border border-[#0f766e]/40" />

        <div className="relative z-10 flex h-full flex-col items-center justify-between px-8 py-6 text-center sm:px-14 sm:py-10">
          <div>
            <p className="text-base font-black text-[#0f766e] sm:text-xl">
              🕌 {schoolName}
            </p>
            <p className="text-xs font-bold text-slate-500 sm:text-sm">
              {SUBJECT_TITLE} • {GRADE_TITLE}
            </p>
          </div>

          <div className="space-y-1 sm:space-y-2">
            <h2 className="font-amiri text-3xl font-bold text-[#b87e1b] sm:text-5xl">
              شَهَادَةُ شُكْرٍ وَتَقْدِيرٍ
            </h2>
            <p className="text-sm font-bold text-[#0b4f3f] sm:text-lg">
              تَفْخَرُ إِدَارَةُ المَدْرَسَةِ وَمُعَلِّمُ المَادَّةِ بِتَكْرِيمِ الطَّالِبِ:
            </p>
            <p className="mx-auto inline-block rounded-2xl border-2 border-[#d49b1f]/60 bg-white/90 px-8 py-2 font-amiri text-2xl font-bold text-[#0b4f3f] shadow-sm sm:text-4xl">
              {name || "بطل آداب المسجد"}
            </p>
            <p className="text-xs font-extrabold text-slate-600 sm:text-base">
              الفصل: <span className="text-[#0f766e]">{classroom}</span> • لإتقانه
              الدرس ({LESSON_NUMBER}):{" "}
              <span className="font-black text-[#0b4f3f]">
                «{LESSON_SHORT_TITLE}»
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-full bg-[#e6f7f5] px-4 py-1.5 text-xs font-black text-[#0b4f3f] sm:text-base">
              🏅 اللقب: {HERO_TITLE_BADGE}
            </span>
            <span className="rounded-full bg-[#fef3db] px-4 py-1.5 text-xs font-black text-[#92600e] sm:text-base">
              📊 النتيجة: {score} / {maxScore} ({percent}% — {getGradeLabel(percent)})
            </span>
            <span className="text-lg sm:text-2xl">{"⭐".repeat(stars)}</span>
          </div>

          <div className="flex w-full items-end justify-between border-t border-[#d49b1f]/30 pt-3 text-xs font-bold text-slate-600 sm:text-sm">
            <div className="text-right">
              <p>📅 التاريخ الهجري: {hijri}</p>
              <p>🗓️ الموافق: {gregorian}</p>
            </div>
            <div className="text-left">
              <p className="font-black text-[#0b4f3f]">إشراف المعلم</p>
              <p className="text-[#0f766e]">{teacherName}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
