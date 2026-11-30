"use client";

export type LessonSceneId =
  | "mosque-exterior"
  | "enter-mosque-right"
  | "exit-mosque-left"
  | "quiet-quran-mosque"
  | "exit-home"
  | "enter-home";

export function LessonIllustration({
  scene,
  alt,
  className = "",
}: {
  scene: LessonSceneId;
  alt: string;
  className?: string;
}) {
  switch (scene) {
    case "mosque-exterior":
      return <MosqueExteriorScene alt={alt} className={className} />;
    case "enter-mosque-right":
      return <EnterMosqueRightScene alt={alt} className={className} />;
    case "exit-mosque-left":
      return <ExitMosqueLeftScene alt={alt} className={className} />;
    case "quiet-quran-mosque":
      return <QuietQuranMosqueScene alt={alt} className={className} />;
    case "exit-home":
      return <ExitHomeScene alt={alt} className={className} />;
    case "enter-home":
      return <EnterHomeScene alt={alt} className={className} />;
  }
}

/* 1. ص 72 أعلى: مشهد المسجد من الخارج والمصلين المتجهين إليه */
function MosqueExteriorScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 720 420"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="ext-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="65%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#fef9ee" />
        </linearGradient>
        <linearGradient id="ext-wall" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7dfc0" />
          <stop offset="100%" stopColor="#e3be8e" />
        </linearGradient>
        <linearGradient id="ext-wall-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9b07c" />
          <stop offset="100%" stopColor="#c4955e" />
        </linearGradient>
        <linearGradient id="ext-courtyard" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f3e8d2" />
          <stop offset="100%" stopColor="#dfd0b4" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect width="720" height="420" fill="url(#ext-sky)" />
      <circle cx="610" cy="74" r="34" fill="#fef08a" opacity="0.85" />

      {/* Soft Clouds */}
      <g fill="#ffffff" opacity="0.85">
        <ellipse cx="150" cy="70" rx="46" ry="16" />
        <ellipse cx="180" cy="64" rx="34" ry="18" />
        <ellipse cx="430" cy="56" rx="42" ry="14" />
      </g>

      {/* Courtyard Floor */}
      <polygon points="0,305 720,305 720,420 0,420" fill="url(#ext-courtyard)" />
      <polygon points="240,305 560,305 690,420 140,420" fill="#efe4ce" />

      {/* Minaret (matching textbook sandstone minaret) */}
      <g>
        <rect x="368" y="88" width="52" height="218" rx="4" fill="url(#ext-wall)" stroke="#c79c66" strokeWidth="2" />
        <rect x="361" y="138" width="66" height="10" rx="3" fill="#b88449" />
        <rect x="374" y="96" width="40" height="42" fill="#edd0ab" />
        {/* Minaret Cone Top & Crescent */}
        <polygon points="374,96 394,44 414,96" fill="#d9a96c" />
        <line x1="394" y1="28" x2="394" y2="44" stroke="#92600e" strokeWidth="3" />
        <circle cx="394" cy="24" r="5" fill="#d97706" />
        {/* Minaret Windows */}
        <path d="M387 126 V108 A7 7 0 0 1 401 108 V126 Z" fill="#3b2614" />
        <path d="M387 195 V174 A7 7 0 0 1 401 174 V195 Z" fill="#3b2614" />
      </g>

      {/* Main Mosque Facade & Side Wing */}
      <polygon points="86,178 215,178 215,315 86,315" fill="url(#ext-wall-shade)" />
      <polygon points="215,152 446,152 446,315 215,315" fill="url(#ext-wall)" stroke="#c79c66" strokeWidth="2" />
      {/* Decorative Crenellations */}
      <rect x="215" y="144" width="231" height="10" rx="2" fill="#c79860" />
      <circle cx="330" cy="186" r="14" fill="#fdf6e9" stroke="#c79860" strokeWidth="3" />

      {/* Three Arched Mosque Entrances (like textbook p. 72) */}
      {[248, 308, 368].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 315 V236 A22 24 0 0 1 ${x + 44} 236 V315 Z`}
            fill="#291c10"
          />
          <path
            d={`M${x + 4} 315 V238 A18 20 0 0 1 ${x + 40} 238 V315 Z`}
            fill="#14532d"
            opacity="0.55"
          />
        </g>
      ))}
      {/* Mosque Steps */}
      <rect x="225" y="313" width="210" height="7" fill="#d6c5a9" />
      <rect x="215" y="320" width="230" height="7" fill="#c7b292" />

      {/* Lush Green Trees on the Right (matching textbook tree) */}
      <g>
        <rect x="556" y="245" width="18" height="72" rx="4" fill="#6b4423" />
        <circle cx="565" cy="188" r="68" fill="#15803d" />
        <circle cx="520" cy="206" r="48" fill="#16a34a" />
        <circle cx="605" cy="204" r="52" fill="#166534" />
        <circle cx="555" cy="148" r="46" fill="#22c55e" opacity="0.85" />
      </g>

      {/* Father & Boy in Clean White Thobes Walking Calmly to Mosque */}
      {/* Father */}
      <g transform="translate(415, 272)">
        <ellipse cx="22" cy="118" rx="18" ry="5" fill="#000000" opacity="0.14" />
        {/* White Thobe */}
        <path d="M10 34 L34 34 L40 112 L4 112 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        {/* Head & Ghutra */}
        <circle cx="22" cy="18" r="11" fill="#eac096" />
        <path d="M9 16 Q22 2 35 16 L38 38 L30 38 L28 22 L16 22 L14 38 L6 38 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.2" />
        <rect x="11" y="10" width="22" height="4" rx="2" fill="#1e293b" />
      </g>

      {/* Boy */}
      <g transform="translate(462, 296)">
        <ellipse cx="18" cy="94" rx="14" ry="4" fill="#000000" opacity="0.14" />
        <path d="M8 28 L28 28 L33 88 L3 88 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <circle cx="18" cy="15" r="9.5" fill="#eac096" />
        <path d="M9 13 Q18 3 27 13 Q26 7 18 7 Q10 7 9 13 Z" fill="#1e293b" />
      </g>
    </svg>
  );
}

/* 2. ص 72 وسط & ص 76: شاب يدخل المسجد مقدماً قدمه اليمنى */
function EnterMosqueRightScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 640 460"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="in-carpet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id="in-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3b2313" />
          <stop offset="50%" stopColor="#52321c" />
          <stop offset="100%" stopColor="#2c190d" />
        </linearGradient>
        <linearGradient id="in-interior" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>

      {/* Left: Outer Marble Wall & Courtyard */}
      <rect x="0" y="0" width="230" height="360" fill="#f5efe6" />
      <rect x="0" y="360" width="250" height="100" fill="#e5dccb" />

      {/* Right: Warm Illuminated Mosque Interior */}
      <rect x="230" y="0" width="410" height="335" fill="url(#in-interior)" />
      {/* Distant Mosque Arches & Chandelier */}
      <path d="M350 335 V150 A65 65 0 0 1 480 150 V335 Z" fill="#fef3c7" stroke="#d97706" strokeOpacity="0.35" strokeWidth="3" />
      <line x1="415" y1="0" x2="415" y2="68" stroke="#b45309" strokeWidth="3" />
      <circle cx="415" cy="82" r="18" fill="#fbbf24" opacity="0.85" />
      <circle cx="415" cy="82" r="28" fill="#fde047" opacity="0.3" />

      {/* Wooden Mushaf Shelf Inside Mosque */}
      <rect x="515" y="195" width="76" height="125" rx="6" fill="#78350f" />
      <rect x="523" y="210" width="60" height="22" fill="#fef3c7" />
      <rect x="523" y="242" width="60" height="22" fill="#fef3c7" />
      <rect x="523" y="274" width="60" height="22" fill="#fef3c7" />

      {/* Mosque Green Prayer Carpet (Right Side) */}
      <polygon points="245,335 640,335 640,460 225,460" fill="url(#in-carpet)" />
      {/* Golden Prayer Row Stripes */}
      <line x1="280" y1="365" x2="640" y2="365" stroke="#fcd34d" strokeWidth="3" strokeDasharray="12 6" opacity="0.7" />
      <line x1="260" y1="415" x2="640" y2="415" stroke="#fcd34d" strokeWidth="4" opacity="0.8" />

      {/* Ornate Dark Carved Mosque Doorframe (Center-Left) */}
      <rect x="176" y="0" width="78" height="385" fill="url(#in-wood)" />
      <rect x="190" y="24" width="50" height="145" rx="4" fill="none" stroke="#92600e" strokeWidth="2.5" />
      <rect x="190" y="190" width="50" height="155" rx="4" fill="none" stroke="#92600e" strokeWidth="2.5" />
      {/* Brass Door Handle */}
      <rect x="234" y="185" width="7" height="46" rx="3" fill="#eab308" />
      {/* Marble Threshold */}
      <polygon points="168,382 260,382 250,410 158,410" fill="#d6d3d1" stroke="#a8a29e" strokeWidth="2" />

      {/* Direction Arrow Into Mosque */}
      <g opacity="0.9">
        <path d="M355 280 H435 L435 268 L462 290 L435 312 L435 300 H355 Z" fill="#0f766e" />
      </g>

      {/* Boy in Crisp White Saudi Thobe Facing RIGHT (Into the Mosque) */}
      {/* Because he faces RIGHT, the side facing the viewer is his RIGHT side! */}
      <g>
        {/* Shadow */}
        <ellipse cx="290" cy="414" rx="68" ry="12" fill="#000000" opacity="0.18" />

        {/* Back Foot (LEFT Foot - still back on threshold) */}
        <g>
          <path d="M222 396 Q244 396 250 406 L214 406 Z" fill="#eab688" stroke="#c68b59" strokeWidth="1.5" />
        </g>

        {/* Stepping Forward Foot (RIGHT Foot - stepping onto green mosque carpet!) */}
        <g>
          <circle cx="338" cy="405" r="26" fill="#fde047" opacity="0.4" />
          <circle cx="338" cy="405" r="26" fill="none" stroke="#eab308" strokeWidth="2.5" strokeDasharray="5 4" />
          <path d="M314 395 Q352 394 362 408 L312 408 Z" fill="#f1c297" stroke="#b47b48" strokeWidth="1.8" />
        </g>

        {/* Crisp White Saudi Thobe Body */}
        <path
          d="M254 156 L304 156 L334 392 L228 392 Z"
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="2"
        />
        {/* Thobe Collar */}
        <rect x="266" y="145" width="28" height="13" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* Right Arm (Foreground, swinging gently forward) */}
        <path
          d="M270 168 L312 254 L294 262 L256 184 Z"
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeWidth="1.8"
        />
        <circle cx="306" cy="262" r="9" fill="#f1c297" />

        {/* Head Facing Right (into the mosque) */}
        <circle cx="282" cy="115" r="28" fill="#f1c297" />
        {/* Neat Dark Hair */}
        <path
          d="M254 118 Q252 84 286 84 Q312 86 310 105 Q296 98 280 102 Q266 106 258 120 Z"
          fill="#1e293b"
        />
        {/* Polite Smile & Eye Facing Right */}
        <circle cx="297" cy="112" r="3.2" fill="#1e293b" />
        <path d="M294 126 Q302 130 306 125" fill="none" stroke="#9a5b3c" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* 3. ص 72 أسفل & ص 76: شاب يخرج من المسجد مقدماً قدمه اليسرى */
function ExitMosqueLeftScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 640 460"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="out-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2c190d" />
          <stop offset="50%" stopColor="#4a2c18" />
          <stop offset="100%" stopColor="#29170b" />
        </linearGradient>
        <linearGradient id="out-carpet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>

      {/* Outer Stone Wall Framing the Mosque Entrance */}
      <rect width="640" height="370" fill="#efe8dc" />

      {/* Open Ornate Dark Carved Double Mosque Doors (Left & Right, like textbook p. 72 bottom) */}
      <rect x="92" y="16" width="118" height="356" fill="url(#out-wood)" stroke="#1f1209" strokeWidth="3" />
      <rect x="430" y="16" width="118" height="356" fill="url(#out-wood)" stroke="#1f1209" strokeWidth="3" />

      {/* Carved Geometric Panels on Doors */}
      {[42, 195].map((y) => (
        <g key={y}>
          <rect x="112" y={y} width="78" height="130" rx="4" fill="none" stroke="#854d0e" strokeWidth="2.5" />
          <circle cx="151" cy={y + 65} r="22" fill="none" stroke="#854d0e" strokeWidth="2" />
          <rect x="450" y={y} width="78" height="130" rx="4" fill="none" stroke="#854d0e" strokeWidth="2.5" />
          <circle cx="489" cy={y + 65} r="22" fill="none" stroke="#854d0e" strokeWidth="2" />
        </g>
      ))}
      {/* Brass Handles */}
      <circle cx="194" cy="205" r="6" fill="#eab308" />
      <circle cx="446" cy="205" r="6" fill="#eab308" />

      {/* Center Background: Mosque Interior & Prayer Carpet Behind the Boy */}
      <rect x="210" y="16" width="220" height="245" fill="#fef3c7" />
      <polygon points="210,260 430,260 430,372 210,372" fill="url(#out-carpet)" />
      <line x1="210" y1="305" x2="430" y2="305" stroke="#fde047" strokeWidth="2.5" opacity="0.6" />
      <line x1="210" y1="345" x2="430" y2="345" stroke="#fde047" strokeWidth="2.5" opacity="0.6" />

      {/* Foreground Bright Sunny Courtyard Floor Outside Mosque */}
      <polygon points="0,372 640,372 640,460 0,460" fill="#f5f0e6" />
      <rect x="82" y="368" width="476" height="14" fill="#d6d3d1" stroke="#a8a29e" strokeWidth="1.5" />
      <line x1="0" y1="412" x2="640" y2="412" stroke="#e7e0d2" strokeWidth="2" />

      {/* Boy Facing Straight Outward Toward Viewer (Exiting Mosque) */}
      {/* In front view: Viewer's LEFT = Boy's RIGHT; Viewer's RIGHT = Boy's LEFT! */}
      <g>
        <ellipse cx="320" cy="426" rx="64" ry="12" fill="#000000" opacity="0.16" />

        {/* Boy's RIGHT Foot (Viewer's left — further back on threshold) */}
        <ellipse cx="294" cy="396" rx="14" ry="8" fill="#e5b284" stroke="#b47b48" strokeWidth="1.5" />

        {/* Boy's LEFT Foot (Viewer's right — stepping FORWARD out onto courtyard!) */}
        <circle cx="352" cy="422" r="25" fill="#bae6fd" opacity="0.55" />
        <circle cx="352" cy="422" r="25" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeDasharray="5 4" />
        <ellipse cx="352" cy="422" rx="16" ry="10" fill="#f1c297" stroke="#b47b48" strokeWidth="1.8" />

        {/* Crisp White Saudi Thobe (Front View) */}
        <path
          d="M276 154 L364 154 L382 396 L266 392 Z"
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="2"
        />
        {/* Thobe Placket & Collar */}
        <rect x="303" y="142" width="34" height="14" rx="4" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="320" y1="156" x2="320" y2="235" stroke="#cbd5e1" strokeWidth="2" />

        {/* Sleeves & Hands */}
        <path d="M276 158 L248 265 L268 270 L286 184 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.8" />
        <path d="M364 158 L392 265 L372 270 L354 184 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.8" />
        <circle cx="257" cy="274" r="9" fill="#f1c297" />
        <circle cx="383" cy="274" r="9" fill="#f1c297" />

        {/* Head (Front View, Calm & Polite) */}
        <circle cx="320" cy="110" r="29" fill="#f1c297" />
        <path
          d="M291 108 Q292 76 320 76 Q348 76 349 108 Q336 94 320 94 Q304 94 291 108 Z"
          fill="#1e293b"
        />
        <circle cx="309" cy="110" r="3" fill="#1e293b" />
        <circle cx="331" cy="110" r="3" fill="#1e293b" />
        <path d="M312 124 Q320 130 328 124" fill="none" stroke="#9a5b3c" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* 4. ص 73 نشاط 1: مهند يقرأ القرآن بهدوء وسكينة داخل المسجد بجانب والده */
function QuietQuranMosqueScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 640 440"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="q-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="100%" stopColor="#fef3c7" />
        </linearGradient>
        <linearGradient id="q-carpet" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#115e59" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>

      {/* Peaceful Mosque Interior Wall */}
      <rect width="640" height="270" fill="url(#q-wall)" />

      {/* Arched Windows */}
      {[110, 460].map((x) => (
        <g key={x}>
          <path d={`M${x} 210 V105 A35 35 0 0 1 ${x + 70} 105 V210 Z`} fill="#bae6fd" stroke="#d97706" strokeWidth="4" />
          <path d={`M${x + 12} 210 V112 A23 23 0 0 1 ${x + 58} 112 V210 Z`} fill="#e0f2fe" />
        </g>
      ))}

      {/* Wooden Quran Bookshelf (المصاحف مرتبة في أماكنها المخصصة) */}
      <g transform="translate(250, 88)">
        <rect x="0" y="0" width="140" height="170" rx="8" fill="#78350f" stroke="#451a03" strokeWidth="3" />
        {[20, 68, 116].map((y) => (
          <g key={y}>
            <rect x="12" y={y} width="116" height="36" fill="#451a03" />
            {[18, 36, 54, 72, 90, 108].map((bx) => (
              <rect key={bx} x={bx} y={y + 5} width="13" height="29" rx="2" fill="#065f46" stroke="#fbbf24" strokeWidth="1" />
            ))}
          </g>
        ))}
      </g>

      {/* Teal & Gold Mosque Carpet */}
      <rect x="0" y="265" width="640" height="175" fill="url(#q-carpet)" />
      <line x1="0" y1="295" x2="640" y2="295" stroke="#fcd34d" strokeWidth="3" opacity="0.65" />
      <line x1="0" y1="395" x2="640" y2="395" stroke="#fcd34d" strokeWidth="4" opacity="0.75" />

      {/* Father Sitting Calmly Making Dhikr (Left) */}
      <g transform="translate(135, 190)">
        <ellipse cx="60" cy="182" rx="64" ry="14" fill="#000000" opacity="0.2" />
        {/* Seated White Thobe */}
        <path d="M28 65 L92 65 L112 168 Q60 184 12 168 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <ellipse cx="60" cy="168" rx="54" ry="18" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        {/* Head & Red-White Shemagh */}
        <circle cx="60" cy="36" r="22" fill="#f1c297" />
        <path d="M34 32 Q60 4 86 32 L92 76 L76 76 L72 44 L48 44 L44 76 L28 76 Z" fill="#ffffff" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
        <rect x="38" y="18" width="44" height="7" rx="3.5" fill="#1e293b" />
        <circle cx="53" cy="37" r="2.5" fill="#1e293b" />
        <circle cx="67" cy="37" r="2.5" fill="#1e293b" />
        <path d="M54 47 Q60 51 66 47" fill="none" stroke="#9a5b3c" strokeWidth="2" />
      </g>

      {/* Muhannad Sitting Calmly Reading the Open Mushaf (Right) */}
      <g transform="translate(365, 212)">
        <ellipse cx="62" cy="162" rx="58" ry="13" fill="#000000" opacity="0.2" />
        {/* Wooden Quran Stand (كرسي المصحف) */}
        <path d="M36 162 L88 126 M88 162 L36 126" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />

        {/* Seated Boy Thobe */}
        <path d="M32 58 L92 58 L108 146 Q62 160 16 146 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />

        {/* Open Mushaf Held Respectfully */}
        <path d="M24 106 Q43 98 62 108 Q81 98 100 106 L96 132 Q78 124 62 134 Q46 124 28 132 Z" fill="#fef9c3" stroke="#065f46" strokeWidth="3" />
        <line x1="62" y1="108" x2="62" y2="134" stroke="#b45309" strokeWidth="2" />

        {/* Boy Head Looking Down Peacefully at Mushaf */}
        <circle cx="62" cy="30" r="22" fill="#f1c297" />
        <path d="M40 28 Q42 4 62 4 Q82 4 84 28 Q72 18 62 18 Q52 18 40 28 Z" fill="#1e293b" />
        <path d="M52 30 Q55 33 58 30" fill="none" stroke="#1e293b" strokeWidth="2" />
        <path d="M66 30 Q69 33 72 30" fill="none" stroke="#1e293b" strokeWidth="2" />
        <path d="M56 41 Q62 45 68 41" fill="none" stroke="#9a5b3c" strokeWidth="2" />
      </g>
    </svg>
  );
}

/* 5. ص 75 إثراء أعلى: الخروج من المنزل للصلاة في المسجد أو المدرسة */
function ExitHomeScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 560 400"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Cream House Exterior Wall */}
      <rect width="560" height="325" fill="#faf5ec" />
      {/* Ornate Dark Wrought-Iron Home Door (matching textbook p. 75) */}
      <rect x="145" y="18" width="270" height="308" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
      <rect x="165" y="36" width="104" height="272" fill="#273549" stroke="#64748b" strokeWidth="2" />
      <rect x="291" y="36" width="104" height="272" fill="#111827" />
      {/* Decorative Scrollwork on Home Door */}
      <circle cx="217" cy="120" r="28" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
      <circle cx="217" cy="220" r="28" fill="none" stroke="#94a3b8" strokeWidth="2.5" />

      {/* Home Entrance Steps */}
      <rect x="115" y="324" width="330" height="18" fill="#475569" />
      <rect x="90" y="342" width="380" height="20" fill="#64748b" />
      <rect x="0" y="362" width="560" height="38" fill="#e2e8f0" />

      {/* Boy Stepping Out of His Home */}
      <g transform="translate(235, 86)">
        <ellipse cx="52" cy="272" rx="44" ry="8" fill="#000000" opacity="0.2" />
        {/* Shoes (appropriate outdoors when leaving home) */}
        <ellipse cx="38" cy="256" rx="13" ry="7" fill="#334155" />
        <ellipse cx="68" cy="268" rx="14" ry="8" fill="#1e293b" />
        {/* White Thobe */}
        <path d="M22 58 L82 58 L94 252 L14 252 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M22 62 L2 146 L18 150 L30 82 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
        <path d="M82 62 L104 146 L88 150 L74 82 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.6" />
        <circle cx="9" cy="153" r="7.5" fill="#f1c297" />
        <circle cx="97" cy="153" r="7.5" fill="#f1c297" />
        <circle cx="52" cy="26" r="22" fill="#f1c297" />
        <path d="M30 24 Q32 2 52 2 Q72 2 74 24 Q62 14 52 14 Q42 14 30 24 Z" fill="#1e293b" />
        <circle cx="44" cy="27" r="2.6" fill="#1e293b" />
        <circle cx="60" cy="27" r="2.6" fill="#1e293b" />
        <path d="M46 37 Q52 42 58 37" fill="none" stroke="#9a5b3c" strokeWidth="2" />
      </g>
    </svg>
  );
}

/* 6. ص 75 إثراء أسفل: العودة والدخول إلى المنزل */
function EnterHomeScene({
  alt,
  className,
}: {
  alt: string;
  className: string;
}) {
  return (
    <svg
      viewBox="0 0 560 400"
      role="img"
      aria-label={alt}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Cream House Exterior Wall */}
      <rect width="560" height="325" fill="#faf5ec" />
      {/* Ornate Home Door Open Welcoming Inside */}
      <rect x="145" y="18" width="270" height="308" rx="6" fill="#1e293b" stroke="#0f172a" strokeWidth="4" />
      <rect x="165" y="36" width="110" height="272" fill="#fef3c7" />
      <rect x="285" y="36" width="110" height="272" fill="#273549" stroke="#64748b" strokeWidth="2" />
      <circle cx="340" cy="120" r="28" fill="none" stroke="#94a3b8" strokeWidth="2.5" />
      <circle cx="340" cy="220" r="28" fill="none" stroke="#94a3b8" strokeWidth="2.5" />

      {/* Home Entrance Steps */}
      <rect x="115" y="324" width="330" height="18" fill="#475569" />
      <rect x="90" y="342" width="380" height="20" fill="#64748b" />
      <rect x="0" y="362" width="560" height="38" fill="#e2e8f0" />

      {/* Back View of Boy Stepping Into His Home (matching textbook p. 75 bottom photo!) */}
      <g transform="translate(185, 78)">
        <ellipse cx="52" cy="256" rx="40" ry="8" fill="#000000" opacity="0.2" />
        <ellipse cx="38" cy="252" rx="12" ry="7" fill="#1e293b" />
        <ellipse cx="68" cy="238" rx="12" ry="7" fill="#334155" />
        {/* White Thobe from Back */}
        <path d="M22 56 L82 56 L90 244 L16 244 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M22 60 L6 138 L22 142 L30 82 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" />
        <path d="M82 60 L98 138 L82 142 L74 82 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" />
        {/* Back of Head & Hair */}
        <circle cx="52" cy="26" r="22" fill="#f1c297" />
        <path d="M30 30 Q30 4 52 4 Q74 4 74 30 Q64 38 52 38 Q40 38 30 30 Z" fill="#1e293b" />
      </g>
    </svg>
  );
}
