export const DEFAULT_SCHOOL_NAME = "مدرسة العروس الابتدائية";
export const SUBJECT_TITLE = "الدراسات الإسلامية – الفقه والسلوك";
export const GRADE_TITLE = "الصف الثالث الابتدائي";
export const LESSON_NUMBER = 9;
export const LESSON_TITLE = "آدَابُ دُخُولِ المَسْجِدِ وَالخُرُوجِ مِنْهُ";
export const LESSON_SHORT_TITLE = "آداب دخول المسجد والخروج منه";
export const PAGES_RANGE = "72–76";
export const HERO_TITLE_BADGE = "بَطَلُ آدَابِ المَسْجِدِ";
export const DEFAULT_CLASSROOMS = ["شعبة أ", "شعبة ب"];

export const TOPIC_CHIPS = [
  { icon: "🕌", label: "فضل المسجد (ص 72)" },
  { icon: "🦶", label: "القدم اليمنى واليسرى (ص 72)" },
  { icon: "🤲", label: "دعاء الدخول والخروج (ص 72)" },
  { icon: "🤫", label: "الهدوء وتحية المسجد (ص 73)" },
  { icon: "🧼", label: "نظافة المسجد ورائحته (ص 74)" },
  { icon: "🏠", label: "إثراء: أدعية المنزل (ص 75)" },
  { icon: "✅", label: "التقويم الشامل (ص 76)" },
];

export type LearnBlock =
  | {
      kind: "hadith";
      narrator?: string;
      text: string;
      source: string;
    }
  | {
      kind: "highlight";
      title: string;
      text: string;
      tone?: "teal" | "amber";
    }
  | {
      kind: "list";
      title?: string;
      items: string[];
    }
  | {
      kind: "image";
      src: string;
      alt: string;
      caption?: string;
    }
  | {
      kind: "enrichment";
      items: {
        intro: string;
        dua: string;
        badge: string;
        imageSrc: string;
      }[];
    };

export interface McqQuestion {
  prompt: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface FillLineSegmentText {
  text: string;
}
export interface FillLineSegmentBlank {
  blank: string;
}
export type FillSegment = string | FillLineSegmentBlank;

export interface FillCardItem {
  badge: string;
  redQuestion: string;
  segments: FillSegment[];
  duaLabel: string;
  duaText: string;
  footnote: string;
  imageSrc: string;
  imageAlt: string;
}

export interface OrderTask {
  label: string;
  hint: string;
  chunks: string[];
  source: string;
}

export interface BehaviorItem {
  id: number;
  behavior: string;
  verdict: "wrong";
  correctOpinion: string;
  distractorOpinion: string;
}

export interface MatchPair {
  id: string;
  dua: string;
  targetLabel: string;
  imageSrc: string;
  footHint: string;
}

export interface TrueFalseStatement {
  text: string;
  answer: boolean;
  explain: string;
}

export type StationSlide =
  | {
      type: "learn-check";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      tts: string;
      blocks: LearnBlock[];
      checkQuestion?: McqQuestion;
    }
  | {
      type: "textbook-fill";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      tts: string;
      prompt: string;
      cards: FillCardItem[];
      bank: string[];
      success: string;
    }
  | {
      type: "order-duas";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      tts: string;
      prompt: string;
      tasks: OrderTask[];
      success: string;
    }
  | {
      type: "story-mcq";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      badge: string;
      story: string;
      questionPrompt: string;
      imageSrc: string;
      tts: string;
      question: McqQuestion;
    }
  | {
      type: "behavior-opinion";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      badge: string;
      prompt: string;
      items: BehaviorItem[];
      success: string;
    }
  | {
      type: "match-dua";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      badge: string;
      prompt: string;
      pairs: MatchPair[];
      success: string;
    }
  | {
      type: "hadith-eval";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      badge: string;
      hadithPrefix: string;
      hadithText: string;
      hadithSource: string;
      tts: string;
      question: McqQuestion;
    }
  | {
      type: "truefalse";
      key: string;
      page: string;
      icon: string;
      title: string;
      subtitle: string;
      maxPoints: number;
      badge: string;
      prompt: string;
      statements: TrueFalseStatement[];
    };

export const STATIONS: StationSlide[] = [
  // 1. ص 72: فضل المسجد
  {
    type: "learn-check",
    key: "mosque-virtue",
    page: "ص 72",
    icon: "🕌",
    title: "فَضْلُ المَسْجِدِ",
    subtitle: "الدَّرْسُ التَّاسِعُ • مَكَانَةُ بُيُوتِ اللَّهِ تَعَالَى",
    maxPoints: 10,
    tts: "فضل المسجد. عن أبي هريرة رضي الله عنه أن النبي صلى الله عليه وسلم قال: أحب البلاد إلى الله تعالى مساجدها. أخرجه مسلم.",
    blocks: [
      {
        kind: "image",
        src: "/images/mosque-exterior.jpg",
        alt: "المسجد بيت الله تعالى",
        caption: "المَسَاجِدُ بُيُوتُ اللَّهِ تَعَالَى فِي الأَرْضِ، نَقْصِدُهَا لِلصَّلَاةِ وَالذِّكْرِ وَقِرَاءَةِ القُرْآنِ.",
      },
      {
        kind: "hadith",
        narrator: "عَنْ أَبِي هُرَيْرَةَ رَضِيَ اللَّهُ عَنْهُ أَنَّ النَّبِيَّ ﷺ قَالَ:",
        text: "« أَحَبُّ البِلَادِ إِلَى اللَّهِ تَعَالَى مَسَاجِدُهَا »",
        source: "أَخْرَجَهُ مُسْلِمٌ (٦٧١)",
      },
      {
        kind: "list",
        title: "مَاذَا نَتَعَلَّمُ مِنَ الحَدِيثِ الشَّرِيفِ؟",
        items: [
          "🕌 المَسَاجِدُ هِيَ أَحَبُّ البِقَاعِ وَالأَمَاكِنِ إِلَى اللَّهِ تَعَالَى.",
          "💚 المُسْلِمُ يُحِبُّ المَسْجِدَ وَيَحْتَرِمُهُ وَيَتَأَدَّبُ بِآدَابِهِ عِنْدَ الدُّخُولِ وَالخُرُوجِ.",
        ],
      },
    ],
    checkQuestion: {
      prompt: "مَا أَحَبُّ البِلَادِ إِلَى اللَّهِ تَعَالَى كَمَا وَرَدَ فِي حَدِيثِ النَّبِيِّ ﷺ؟",
      options: ["مَسَاجِدُهَا", "أَسْوَاقُهَا", "مَلَاعِبُهَا"],
      answer: 0,
      explain: "أَحْسَنْتَ! قَالَ النَّبِيُّ ﷺ: «أَحَبُّ البِلَادِ إِلَى اللَّهِ تَعَالَى مَسَاجِدُهَا».",
    },
  },

  // 2. ص 72: آداب الدخول إلى المسجد والخروج منه (إكمال الفراغ كما في ص 72)
  {
    type: "textbook-fill",
    key: "enter-exit-feet",
    page: "ص 72",
    icon: "🦶",
    title: "آدَابُ الدُّخُولِ إِلَى المَسْجِدِ وَالخُرُوجِ مِنْهُ",
    subtitle: "بِأَيِّ القَدَمَيْنِ نَبْدَأُ؟ وَمَاذَا نَقُولُ؟",
    maxPoints: 10,
    tts: "عند دخول المسجد يبدأ المسلم بقدمه اليمنى، ويقول: اللهم افتح لي أبواب رحمتك. وعند الخروج من المسجد يبدأ بقدمه اليسرى، ويقول: اللهم إني أسألك من فضلك.",
    prompt: "اخْتَرِ الكَلِمَةَ المُنَاسِبَةَ مِنْ بَنْكِ الكَلِمَاتِ لإِكْمَالِ الفَرَاغِ كَمَا فِي الكِتَابِ المَدْرَسِيِّ (ص ٧٢):",
    cards: [
      {
        badge: "١ • عِنْدَ دُخُولِ المَسْجِدِ",
        redQuestion: "بِأَيِّ القَدَمَيْنِ يَبْدَأُ هَذَا الشَّابُّ عِنْدَ دُخُولِ المَسْجِدِ؟",
        segments: ["يَبْدَأُ عِنْدَ دُخُولِ المَسْجِدِ بِقَدَمِهِ ", { blank: "اليُمْنَى" }],
        duaLabel: "وَيَقُولُ:",
        duaText: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
        footnote: "أخرجه مسلم (٧١٣)",
        imageSrc: "/images/enter-mosque-right.jpg",
        imageAlt: "شاب يدخل المسجد بقدمه اليمنى",
      },
      {
        badge: "٢ • عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ",
        redQuestion: "وَبِأَيِّ القَدَمَيْنِ يَبْدَأُ عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ؟",
        segments: ["يَبْدَأُ عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ بِقَدَمِهِ ", { blank: "اليُسْرَى" }],
        duaLabel: "وَيَقُولُ:",
        duaText: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
        footnote: "أخرجه مسلم (٧١٣)",
        imageSrc: "/images/exit-mosque-left.jpg",
        imageAlt: "شاب يخرج من المسجد بقدمه اليسرى",
      },
    ],
    bank: ["اليُمْنَى", "اليُسْرَى"],
    success: "مَا شَاءَ اللَّهُ! نَدْخُلُ المَسْجِدَ بِالقَدَمِ اليُمْنَى، وَنَخْرُجُ مِنْهُ بِالقَدَمِ اليُسْرَى.",
  },

  // 3. ص 72: ترتيب دعاء الدخول ودعاء الخروج
  {
    type: "order-duas",
    key: "order-mosque-duas",
    page: "ص 72",
    icon: "🤲",
    title: "رَتِّبْ دُعَاءَيِ الدُّخُولِ وَالخُرُوجِ",
    subtitle: "نَحْفَظُ السُّنَّةَ النَّبَوِيَّةَ عِنْدَ بَابِ المَسْجِدِ",
    maxPoints: 10,
    tts: "دعاء دخول المسجد: اللهم افتح لي أبواب رحمتك. ودعاء الخروج من المسجد: اللهم إني أسألك من فضلك.",
    prompt: "اضْغَطْ عَلَى الكَلِمَاتِ بِالتَّرْتِيبِ الصَّحِيحِ لِتَكْوِينِ الدُّعَاءِ المَأْثُورِ:",
    tasks: [
      {
        label: "🚪 أولاً: دُعَاءُ دُخُولِ المَسْجِدِ",
        hint: "نَقُولُهُ وَنَحْنُ نُقَدِّمُ القَدَمَ اليُمْنَى:",
        chunks: ["اللَّهُمَّ", "افْتَحْ لِي", "أَبْوَابَ", "رَحْمَتِكَ"],
        source: "أخرجه مسلم (٧١٣)",
      },
      {
        label: "🚶 ثانياً: دُعَاءُ الخُرُوجِ مِنَ المَسْجِدِ",
        hint: "نَقُولُهُ وَنَحْنُ نُقَدِّمُ القَدَمَ اليُسْرَى:",
        chunks: ["اللَّهُمَّ", "إِنِّي أَسْأَلُكَ", "مِنْ", "فَضْلِكَ"],
        source: "أخرجه مسلم (٧١٣)",
      },
    ],
    success: "بَارَكَ اللَّهُ فِيكَ! أَتْقَنْتَ دُعَاءَ دُخُولِ المَسْجِدِ وَدُعَاءَ الخُرُوجِ مِنْهُ.",
  },

  // 4. ص 73: الهدوء في المسجد - نشاط (1) موقف مهند
  {
    type: "story-mcq",
    key: "activity-1-quiet",
    page: "ص 73",
    icon: "🤫",
    title: "الهُدُوءُ فِي المَسْجِدِ",
    subtitle: "نَشَاطٌ (١) • مَوْقِفُ مُهَنَّدٍ مَعَ وَالِدِهِ",
    maxPoints: 10,
    badge: "نشاط ١ — ص ٧٣",
    story:
      "دَخَلَ مُهَنَّدٌ المَسْجِدَ مَعَ وَالِدِهِ قَبْلَ إِقَامَةِ الصَّلَاةِ، فَصَلَّى مَعَ وَالِدِهِ رَكْعَتَيْنِ (تَحِيَّةَ المَسْجِدِ)، ثُمَّ سَأَلَ وَالِدَهُ: مَتَى سَتُقَامُ الصَّلَاةُ يَا وَالِدِي؟ فَقَالَ لَهُ وَالِدُهُ: بَعْدَ عَشْرِ دَقَائِقَ يَا بُنَيَّ.",
    questionPrompt:
      "لَوْ كُنْتَ مَكَانَ مُهَنَّدٍ، مَاذَا سَتَفْعَلُ خِلَالَ هَذِهِ العَشْرِ دَقَائِقَ؟ اِخْتَرِ الإِجَابَةَ المُنَاسِبَةَ مِمَّا يَلِي:",
    imageSrc: "/images/quiet-quran-mosque.jpg",
    tts: "دخل مهند المسجد مع والده قبل إقامة الصلاة، فصلى مع والده ركعتين تحية المسجد، ثم سأل والده: متى ستقام الصلاة يا والدي؟ فقال له والده: بعد عشر دقائق يا بني. لو كنت مكان مهند، ماذا ستفعل خلال هذه العشر دقائق؟",
    question: {
      prompt: "اِخْتَرِ التَّصَرُّفَ الصَّحِيحَ دَاخِلَ المَسْجِدِ:",
      options: [
        "أَخْرُجُ لِسَاحَةِ المَسْجِدِ وَأَلْعَبُ حَتَّى تُقَامَ الصَّلَاةُ.",
        "أَطْلُبُ مِنْ وَالِدِي أَنْ يُعْطِيَنِي هَاتِفَهُ الذَّكِيَّ، وَأَلْعَبُ بِأَحَدِ الأَلْعَابِ حَتَّى تُقَامَ الصَّلَاةُ.",
        "أَتَنَاوَلُ أَحَدَ المَصَاحِفِ وَأَقْرَأُ إِحْدَى السُّوَرِ الَّتِي تَعَلَّمْتُهَا فِي المَدْرَسَةِ حَتَّى تُقَامَ الصَّلَاةُ.",
      ],
      answer: 2,
      explain:
        "أَحْسَنْتَ! يَشْتَغِلُ المُسْلِمُ فِي المَسْجِدِ بِقِرَاءَةِ القُرْآنِ الكَرِيمِ وَالذِّكْرِ وَالدُّعَاءِ بِهُدُوءٍ وَسَكِينَةٍ حَتَّى تُقَامَ الصَّلَاةُ.",
    },
  },

  // 5. ص 73: الأعمال التي يستحب القيام بها بعد دخول المسجد وقبل إقامة الصلاة
  {
    type: "learn-check",
    key: "recommended-deeds",
    page: "ص 73",
    icon: "📖",
    title: "الأَعْمَالُ المُسْتَحَبَّةُ قَبْلَ إِقَامَةِ الصَّلَاةِ",
    subtitle: "مَاذَا نَفْعَلُ بَعْدَ دُخُولِ المَسْجِدِ وَقَبْلَ الإِقَامَةِ؟",
    maxPoints: 5,
    tts: "الأعمال التي يستحب القيام بها بعد دخول المسجد وقبل إقامة الصلاة: أولاً: الصلاة ركعتين تحية المسجد. ثانياً: قراءة القرآن الكريم. ثالثاً: ذكر الله عز وجل والدعاء.",
    blocks: [
      {
        kind: "highlight",
        title: "الأَعْمَالُ الَّتِي يُسْتَحَبُّ القِيَامُ بِهَا بَعْدَ دُخُولِ المَسْجِدِ وَقَبْلَ إِقَامَةِ الصَّلَاةِ:",
        text: "نَسْتَثْمِرُ الدَّقَائِقَ الثَّمِينَةَ قَبْلَ إِقَامَةِ الصَّلَاةِ بِالطَّاعَةِ وَالسَّكِينَةِ وَالوَقَارِ:",
        tone: "teal",
      },
      {
        kind: "list",
        items: [
          "🧎 ١. الصَّلَاةُ رَكْعَتَيْنِ (تَحِيَّةَ المَسْجِدِ).",
          "📖 ٢. قِرَاءَةُ القُرْآنِ الكَرِيمِ.",
          "🤲 ٣. ذِكْرُ اللَّهِ عَزَّ وَجَلَّ وَالدُّعَاءُ.",
        ],
      },
    ],
    checkQuestion: {
      prompt: "أَيُّ الأَعْمَالِ الآتِيَةِ يُسْتَحَبُّ القِيَامُ بِهِ بَعْدَ دُخُولِ المَسْجِدِ وَقَبْلَ إِقَامَةِ الصَّلَاةِ؟",
      options: [
        "قِرَاءَةُ القُرْآنِ الكَرِيمِ وَذِكْرُ اللَّهِ وَالدُّعَاءُ",
        "رَفْعُ الصَّوْتِ بِالأَحَادِيثِ الجَانِبِيَّةِ",
        "الجَرْيُ بَيْنَ صُفُوفِ المُصَلِّينَ",
      ],
      answer: 0,
      explain: "مُمْتَاز! يُسْتَحَبُّ صَلَاةُ رَكْعَتَيْنِ (تَحِيَّةَ المَسْجِدِ) وَقِرَاءَةُ القُرْآنِ وَذِكْرُ اللَّهِ وَالدُّعَاءُ.",
    },
  },

  // 6. ص 74: نشاط (2) المحافظة على نظافة المسجد ورائحته
  {
    type: "behavior-opinion",
    key: "activity-2-cleanliness",
    page: "ص 74",
    icon: "🧼",
    title: "المُحَافَظَةُ عَلَى نَظَافَةِ المَسْجِدِ وَرَائِحَتِهِ",
    subtitle: "نَشَاطٌ (٢) • مَا رَأْيُكَ فِي السُّلُوكَاتِ التَّالِيَةِ دَاخِلَ المَسْجِدِ؟",
    maxPoints: 15,
    badge: "نشاط ٢ — ص ٧٤",
    prompt: "اقْرَأْ كُلَّ سُلُوكٍ مِنَ السُّلُوكَاتِ الخَمْسَةِ فِي الكِتَابِ (ص ٧٤)، ثُمَّ اخْتَرِ الرَّأْيَ الصَّحِيحَ فِيهِ:",
    items: [
      {
        id: 1,
        behavior: "إِلْقَاءُ أَوْرَاقٍ أَوْ مَنَادِيلَ أَوْ أَكْوَابِ مَاءٍ.",
        verdict: "wrong",
        correctOpinion: "سُلُوكٌ خَاطِئٌ؛ يَجِبُ وَضْعُهَا فِي سَلَّةِ المُهْمَلَاتِ لِلْمُحَافَظَةِ عَلَى نَظَافَةِ المَسْجِدِ.",
        distractorOpinion: "سُلُوكٌ مَقْبُولٌ دَاخِلَ المَسْجِدِ.",
      },
      {
        id: 2,
        behavior: "البَصْقُ عَلَى أَرْضِ المَسْجِدِ.",
        verdict: "wrong",
        correctOpinion: "سُلُوكٌ خَاطِئٌ وَمُؤْذٍ؛ يَجِبُ تَنْزِيهُ أَرْضِ المَسْجِدِ وَفَرْشِهِ عَنِ الأَقْذَارِ.",
        distractorOpinion: "سُلُوكٌ صَحِيحٌ لَا ضَرَرَ فِيهِ.",
      },
      {
        id: 3,
        behavior: "حُضُورُ بَعْضِ المُصَلِّينَ بِمَلَابِسَ مُتَّسِخَةٍ.",
        verdict: "wrong",
        correctOpinion: "سُلُوكٌ خَاطِئٌ؛ يُشْرَعُ لُبْسُ المَلَابِسِ النَّظِيفَةِ وَالتَّجَمُّلُ عِنْدَ الذَّهَابِ لِلْمَسْجِدِ.",
        distractorOpinion: "سُلُوكٌ مُنَاسِبٌ لِأَدَاءِ الصَّلَاةِ.",
      },
      {
        id: 4,
        behavior: "انْبِعَاثُ رَوَائِحَ كَرِيهَةٍ مِنْ جَوَارِبِ بَعْضِ المُصَلِّينَ.",
        verdict: "wrong",
        correctOpinion: "سُلُوكٌ خَاطِئٌ؛ يُؤْذِي المُصَلِّينَ، وَيَجِبُ لُبْسُ جَوَارِبَ نَظِيفَةٍ طَيِّبَةِ الرَّائِحَةِ.",
        distractorOpinion: "سُلُوكٌ حَسَنٌ لَا يُزْعِجُ أَحَدًا.",
      },
      {
        id: 5,
        behavior: "تَنَاوُلُ البَصَلِ أَوِ الثُّومِ قَبْلَ الذَّهَابِ لِلصَّلَاةِ فِي المَسْجِدِ.",
        verdict: "wrong",
        correctOpinion: "سُلُوكٌ خَاطِئٌ؛ لِأَنَّ رَائِحَتَهُمَا الكَرِيهَةَ تُؤْذِي المُصَلِّينَ وَالمَلَائِكَةَ.",
        distractorOpinion: "سُلُوكٌ مُسْتَحَبٌّ قَبْلَ الصَّلَاةِ.",
      },
    ],
    success: "رَائِعٌ جِدًّا! المُسْلِمُ يُحَافِظُ دَائِمًا عَلَى نَظَافَةِ المَسْجِدِ وَطِيبِ رَائِحَتِهِ.",
  },

  // 7. ص 75: إثراء - دعاء الخروج من المنزل ودعاء الدخول إليه
  {
    type: "learn-check",
    key: "enrichment-home-duas",
    page: "ص 75",
    icon: "🏠",
    title: "إِثْرَاءٌ: أَدْعِيَةُ الخُرُوجِ مِنَ المَنْزِلِ وَالعَوْدَةِ إِلَيْهِ",
    subtitle: "نَحْفَظُ أَذْكَارَ المَنْزِلِ فِي ذَهَابِنَا لِلْمَسْجِدِ وَالمَدْرَسَةِ",
    maxPoints: 5,
    tts: "إثراء: حينما أخرج من منزلي للصلاة في المسجد أو الذهاب إلى المدرسة فأنا أقول دعاء الخروج وهو: بسم الله، توكلت على الله، ولا حول ولا قوة إلا بالله. وحينما أعود إلى منزلي فأنا أقول دعاء الدخول وهو: اللهم إني أسألك خير المولج وخير المخرج، بسم الله ولجنا، وبسم الله خرجنا، وعلى الله ربنا توكلنا.",
    blocks: [
      {
        kind: "enrichment",
        items: [
          {
            badge: "١ • عِنْدَ الخُرُوجِ مِنَ المَنْزِلِ",
            intro:
              "حِينَمَا أَخْرُجُ مِنْ مَنْزِلِي لِلصَّلَاةِ فِي المَسْجِدِ أَوِ الذَّهَابِ إِلَى المَدْرَسَةِ فَأَنَا أَقُولُ دُعَاءَ الخُرُوجِ وَهُوَ:",
            dua: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.",
            imageSrc: "/images/exit-mosque-left.jpg",
          },
          {
            badge: "٢ • عِنْدَ العَوْدَةِ إِلَى المَنْزِلِ",
            intro: "حِينَمَا أَعُودُ إِلَى مَنْزِلِي فَأَنَا أَقُولُ دُعَاءَ الدُّخُولِ وَهُوَ:",
            dua: "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ المَوْلِجِ وَخَيْرَ المَخْرَجِ، بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا.",
            imageSrc: "/images/enter-mosque-right.jpg",
          },
        ],
      },
    ],
    checkQuestion: {
      prompt: "مَا الدُّعَاءُ الَّذِي أَقُولُهُ حِينَمَا أَخْرُجُ مِنْ مَنْزِلِي لِلصَّلَاةِ فِي المَسْجِدِ أَوِ الذَّهَابِ لِلْمَدْرَسَةِ؟",
      options: [
        "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
        "الحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا",
        "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
      ],
      answer: 0,
      explain: "أَحْسَنْتَ! نَقُولُ عِنْدَ الخُرُوجِ مِنَ المَنْزِلِ: «بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ».",
    },
  },

  // 8. ص 76: التقويم (1) أربط الدعاء بالصورة المناسبة له
  {
    type: "match-dua",
    key: "eval-1-match",
    page: "ص 76",
    icon: "🔗",
    title: "التَّقْوِيمُ (١): أَرْبِطُ الدُّعَاءَ بِالصُّورَةِ المُنَاسِبَةِ",
    subtitle: "السُّؤَالُ الأَوَّلُ مِنْ تَقْوِيمِ الكِتَابِ المَدْرَسِيِّ (ص ٧٦)",
    maxPoints: 10,
    badge: "التقويم (١) — ص ٧٦",
    prompt: "اضْغَطْ عَلَى الدُّعَاءِ فِي الأَعْلَى ثُمَّ اضْغَطْ عَلَى الصُّورَةِ المُنَاسِبَةِ لَهُ فِي الأَسْفَلِ لِرَبْطِهِمَا:",
    pairs: [
      {
        id: "exit",
        dua: "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
        targetLabel: "صُورَةُ الخُرُوجِ مِنَ المَسْجِدِ",
        imageSrc: "/images/exit-mosque-left.jpg",
        footHint: "عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ (بِالقَدَمِ اليُسْرَى)",
      },
      {
        id: "enter",
        dua: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
        targetLabel: "صُورَةُ الدُّخُولِ إِلَى المَسْجِدِ",
        imageSrc: "/images/enter-mosque-right.jpg",
        footHint: "عِنْدَ دُخُولِ المَسْجِدِ (بِالقَدَمِ اليُمْنَى)",
      },
    ],
    success: "مُمْتَاز! رَبَطْتَ كُلَّ دُعَاءٍ بِالصُّورَةِ الصَّحِيحَةِ لَهُ كَمَا فِي التَّقْوِيمِ.",
  },

  // 9. ص 76: التقويم (2) حديث تحية المسجد
  {
    type: "hadith-eval",
    key: "eval-2-tahiyyah",
    page: "ص 76",
    icon: "🧎",
    title: "التَّقْوِيمُ (٢): حَدِيثُ تَحِيَّةِ المَسْجِدِ",
    subtitle: "السُّؤَالُ الثَّانِي مِنْ تَقْوِيمِ الكِتَابِ المَدْرَسِيِّ (ص ٧٦)",
    maxPoints: 10,
    badge: "التقويم (٢) — ص ٧٦",
    hadithPrefix: "قَالَ رَسُولُ اللَّهِ ﷺ:",
    hadithText: "« إِذَا دَخَلَ أَحَدُكُمُ المَسْجِدَ فَلْيَرْكَعْ رَكْعَتَيْنِ قَبْلَ أَنْ يَجْلِسَ »",
    hadithSource: "أَخْرَجَهُ مُسْلِمٌ (٧١٤)",
    tts: "قال رسول الله صلى الله عليه وسلم: إذا دخل أحدكم المسجد فليركع ركعتين قبل أن يجلس. أخرجه مسلم.",
    question: {
      prompt: "٢. أُسَمِّي العَمَلَ الَّذِي وَرَدَ فِي الحَدِيثِ وَيُؤَدَّى فِي المَسْجِدِ:",
      options: [
        "صَلَاةُ تَحِيَّةِ المَسْجِدِ (رَكْعَتَانِ قَبْلَ الجُلُوسِ)",
        "صَلَاةُ الوِتْرِ بَعْدَ النَّوْمِ",
        "صَلَاةُ الاسْتِسْقَاءِ فِي الصَّحْرَاءِ",
      ],
      answer: 0,
      explain: "بَارَكَ اللَّهُ فِيكَ! العَمَلُ الوَارِدُ فِي الحَدِيثِ هُوَ: صَلَاةُ تَحِيَّةِ المَسْجِدِ (رَكْعَتَانِ قَبْلَ الجُلُوسِ).",
    },
  },

  // 10. ص 76: التقويم (3) أضع إشارة صح أو خطأ
  {
    type: "truefalse",
    key: "eval-3-truefalse",
    page: "ص 76",
    icon: "✅",
    title: "التَّقْوِيمُ (٣): صَحٌّ (✔) أَمْ خَطَأٌ (✘)؟",
    subtitle: "السُّؤَالُ الثَّالِثُ مِنْ تَقْوِيمِ الكِتَابِ المَدْرَسِيِّ (ص ٧٦)",
    maxPoints: 15,
    badge: "التقويم (٣) — ص ٧٦",
    prompt: "أَضَعُ إِشَارَةَ (✔) أَمَامَ السُّلُوكِ الصَّحِيحِ وَإِشَارَةَ (✘) أَمَامَ السُّلُوكِ غَيْرِ الصَّحِيحِ:",
    statements: [
      {
        text: "١. الصَّلَاةُ بِمَلَابِسَ مُتَّسِخَةٍ.",
        answer: false,
        explain: "سُلُوكٌ غَيْرُ صَحِيحٍ (✘)؛ يَجِبُ لُبْسُ المَلَابِسِ النَّظِيفَةِ الطَّاهِرَةِ عِنْدَ الصَّلَاةِ فِي المَسْجِدِ.",
      },
      {
        text: "٢. دُخُولُ المَسْجِدِ وَالخُرُوجُ مِنْهُ بِسَكِينَةٍ وَوَقَارٍ.",
        answer: true,
        explain: "سُلُوكٌ صَحِيحٌ (✔)؛ المُسْلِمُ يَدْخُلُ المَسْجِدَ وَيَخْرُجُ مِنْهُ بِهُدُوءٍ وَسَكِينَةٍ وَوَقَارٍ.",
      },
      {
        text: "٣. إِزْعَاجُ المُصَلِّينَ بِرَفْعِ الصَّوْتِ.",
        answer: false,
        explain: "سُلُوكٌ غَيْرُ صَحِيحٍ (✘)؛ لَا يَجُوزُ رَفْعُ الصَّوْتِ وَالتَّشْوِيشُ عَلَى المُصَلِّينَ وَالتَّالِينَ لِلْقُرْآنِ.",
      },
      {
        text: "٤. لَعِبُ الأَطْفَالِ فِي المَسْجِدِ.",
        answer: false,
        explain: "سُلُوكٌ غَيْرُ صَحِيحٍ (✘)؛ المَسْجِدُ مَكَانٌ لِلْعِبَادَةِ وَالصَّلَاةِ وَالذِّكْرِ وَلَيْسَ لِلَّعِبِ.",
      },
      {
        text: "٥. صَبُّ المَاءِ عَلَى فَرْشِ المَسْجِدِ.",
        answer: false,
        explain: "سُلُوكٌ غَيْرُ صَحِيحٍ (✘)؛ يَجِبُ المُحَافَظَةُ عَلَى فَرْشِ المَسْجِدِ جَافًّا وَنَظِيفًا.",
      },
      {
        text: "٦. وَضْعُ المَصَاحِفِ فِي أَمَاكِنِهَا المُخَصَّصَةِ لَهَا.",
        answer: true,
        explain: "سُلُوكٌ صَحِيحٌ (✔)؛ مِنْ تَعْظِيمِ القُرْآنِ الكَرِيمِ وَتَرْتِيبِ المَسْجِدِ إِعَادَةُ المَصَاحِفِ إِلَى أَمَاكِنِهَا.",
      },
    ],
  },
];

export const TOTAL_STATIONS = STATIONS.length;
export const TOTAL_MAX_SCORE = STATIONS.reduce((sum, s) => sum + s.maxPoints, 0);

export interface SlidePreset {
  id: string;
  label: string;
  description: string;
  keys: string[];
}

export const SLIDE_PRESETS: SlidePreset[] = [
  {
    id: "full-10",
    label: "كامل الدرس (١٠ شرائح شاملة ص ٧٢–٧٦)",
    description: "يغطي جميع فقرات الدرس والأنشطة والإثراء والتقويم بالتفصيل (١٠٠ نقطة).",
    keys: STATIONS.map((s) => s.key),
  },
  {
    id: "standard-7",
    label: "الحصة المتوسطة (٧ شرائح مركّزة)",
    description: "يشمل فضل المسجد، آداب الدخول والخروج، نشاطي الكتاب ١ و٢، وأسئلة التقويم الثلاثة.",
    keys: [
      "mosque-virtue",
      "enter-exit-feet",
      "activity-1-quiet",
      "activity-2-cleanliness",
      "eval-1-match",
      "eval-2-tahiyyah",
      "eval-3-truefalse",
    ],
  },
  {
    id: "quick-5",
    label: "مراجعة سريعة (٥ شرائح تطبيقية وتقويمية)",
    description: "مناسب للمراجعة الختامية أو الحصة القصيرة (الأنشطة والتقويم فقط).",
    keys: [
      "enter-exit-feet",
      "activity-1-quiet",
      "eval-1-match",
      "eval-2-tahiyyah",
      "eval-3-truefalse",
    ],
  },
];

export interface CompetitionQuestion {
  id: number;
  prompt: string;
  options: string[];
  answer: number;
  page: string;
}

export const COMPETITION_QUESTIONS: CompetitionQuestion[] = [
  {
    id: 1,
    prompt: "مَا أَحَبُّ البِلَادِ إِلَى اللَّهِ تَعَالَى كَمَا قَالَ النَّبِيُّ ﷺ؟",
    options: ["مَسَاجِدُهَا", "أَسْوَاقُهَا", "مَلَاعِبُهَا", "طُرُقَاتُهَا"],
    answer: 0,
    page: "ص 72",
  },
  {
    id: 2,
    prompt: "بِأَيِّ القَدَمَيْنِ يَبْدَأُ المُسْلِمُ عِنْدَ دُخُولِ المَسْجِدِ؟",
    options: ["بِقَدَمِهِ اليُمْنَى", "بِقَدَمِهِ اليُسْرَى", "بِالقَدَمَيْنِ مَعًا", "لَا فَرْقَ"],
    answer: 0,
    page: "ص 72",
  },
  {
    id: 3,
    prompt: "مَا الدُّعَاءُ المَشْرُوعُ عِنْدَ دُخُولِ المَسْجِدِ؟",
    options: [
      "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
      "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
      "غُفْرَانَكَ",
      "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    ],
    answer: 0,
    page: "ص 72",
  },
  {
    id: 4,
    prompt: "بِأَيِّ القَدَمَيْنِ يَبْدَأُ المُسْلِمُ عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ؟",
    options: ["بِقَدَمِهِ اليُسْرَى", "بِقَدَمِهِ اليُمْنَى", "قَفْزًا", "لَا يُحَدَّدُ"],
    answer: 0,
    page: "ص 72",
  },
  {
    id: 5,
    prompt: "مَاذَا يَقُولُ المُسْلِمُ عِنْدَ الخُرُوجِ مِنَ المَسْجِدِ؟",
    options: [
      "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
      "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
      "الحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا",
      "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا",
    ],
    answer: 0,
    page: "ص 72",
  },
  {
    id: 6,
    prompt: "مَا الصَّلَاةُ الَّتِي يُصَلِّيهَا المُسْلِمُ رَكْعَتَيْنِ عِنْدَ دُخُولِ المَسْجِدِ قَبْلَ أَنْ يَجْلِسَ؟",
    options: ["تَحِيَّةُ المَسْجِدِ", "صَلَاةُ الضُّحَى", "صَلَاةُ الوِتْرِ", "صَلَاةُ العِيدِ"],
    answer: 0,
    page: "ص 73 / 76",
  },
  {
    id: 7,
    prompt: "مَاذَا يَفْعَلُ المُسْلِمُ إِذَا بَقِيَ عَشْرُ دَقَائِقَ عَلَى إِقَامَةِ الصَّلَاةِ فِي المَسْجِدِ؟",
    options: [
      "يَقْرَأُ القُرْآنَ الكَرِيمَ وَيَذْكُرُ اللَّهَ بِهُدُوءٍ",
      "يَلْعَبُ بِالهَاتِفِ الذَّكِيِّ",
      "يَخْرُجُ لِلَّعِبِ فِي السَّاحَةِ",
      "يَرْفَعُ صَوْتَهُ بِالكَلَامِ",
    ],
    answer: 0,
    page: "ص 73",
  },
  {
    id: 8,
    prompt: "مَا رَأْيُكَ فِي تَنَاوُلِ البَصَلِ أَوِ الثُّومِ قَبْلَ الذَّهَابِ لِلصَّلَاةِ فِي المَسْجِدِ؟",
    options: [
      "سُلُوكٌ خَاطِئٌ يُؤْذِي المُصَلِّينَ وَالمَلَائِكَةَ بِرَائِحَتِهِ",
      "سُلُوكٌ مُسْتَحَبٌّ قَبْلَ الصَّلَاةِ",
      "سُلُوكٌ وَاجِبٌ عَلَى المُصَلِّي",
      "لَا عَلَاقَةَ لَهُ بِآدَابِ المَسْجِدِ",
    ],
    answer: 0,
    page: "ص 74",
  },
  {
    id: 9,
    prompt: "مَاذَا نَقُولُ عِنْدَ الخُرُوجِ مِنَ المَنْزِلِ لِلصَّلَاةِ فِي المَسْجِدِ أَوِ الذَّهَابِ لِلْمَدْرَسَةِ؟",
    options: [
      "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
      "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
      "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ",
      "سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ",
    ],
    answer: 0,
    page: "ص 75",
  },
  {
    id: 10,
    prompt: "أَيُّ السُّلُوكَاتِ الآتِيَةِ يُعَدُّ سُلُوكًا صَحِيحًا دَاخِلَ المَسْجِدِ؟",
    options: [
      "وَضْعُ المَصَاحِفِ فِي أَمَاكِنِهَا المُخَصَّصَةِ لَهَا",
      "صَبُّ المَاءِ عَلَى فَرْشِ المَسْجِدِ",
      "إِزْعَاجُ المُصَلِّينَ بِرَفْعِ الصَّوْتِ",
      "الصَّلَاةُ بِمَلَابِسَ مُتَّسِخَةٍ",
    ],
    answer: 0,
    page: "ص 76",
  },
];

export const TEACHING_STRATEGIES = [
  {
    icon: "🎭",
    name: "النمذجة والتمثيل العملي",
    desc: "يمثّل أحد الطلاب أمام زملائه طريقة دخول المسجد بالقدم اليمنى والخروج بالقدم اليسرى مع نطق الدعاء.",
    stations: "الشريحتان 2 و 3 (ص 72)",
    how: "يضع المعلم شريطاً لاصقاً يمثل عتبة باب المسجد ويطبّق الطلاب الدخول باليمنى والخروج باليسرى عملياً.",
  },
  {
    icon: "🤔",
    name: "حل المشكلات ودراسة الحالة",
    desc: "تحليل موقف «مهند» مع والده قبل إقامة الصلاة بعشر دقائق واختيار البديل التربوي الأنسب.",
    stations: "الشريحتان 4 و 5 (ص 73)",
    how: "يقرأ الطلاب القصة ثم يناقشون لماذا نبتعد عن الهاتف واللعب داخل المسجد ونشتغل بالقرآن والذكر.",
  },
  {
    icon: "⚖️",
    name: "التفكير الناقد وتقويم السلوك",
    desc: "إبداء الرأي المعلّل في السلوكات الخمسة المتعلقة بنظافة المسجد ورائحته.",
    stations: "الشريحة 6 (ص 74)",
    how: "يعرض المعلم كل سلوك ويطلب من كل مجموعة ذكر الضرر الناتج عنه والبديل الصحيح.",
  },
  {
    icon: "🔊",
    name: "القراءة النموذجية والترديد الجماعي",
    desc: "الاستماع إلى الأحاديث النبوية وأدعية المسجد والمنزل ثم ترديدها جماعياً وفردياً.",
    stations: "الشرائح 1 و 3 و 7 و 9",
    how: "يضغط المعلم زر «استمع» ثم يردد الطلاب الحديث والدعاء مع ضبط الشكل والحركات.",
  },
  {
    icon: "🔗",
    name: "التعلم البصري والمطابقة",
    desc: "ربط دعاء الدخول ودعاء الخروج بالصورة المعبرة عنه لترسيخ التمييز البصري.",
    stations: "الشريحة 8 (ص 76)",
    how: "يلاحظ الطالب اتجاه الشاب في الصورة وحركة قدمه قبل اختيار الدعاء المناسب.",
  },
  {
    icon: "🏆",
    name: "التعلم باللعب والمسابقات الصفية",
    desc: "رحلة تفاعلية بنقاط ونجوم وشهادة ختامية، مع مسابقة المجموعتين أو المسابقة الحية بالأجهزة.",
    stations: "جميع الشرائح + ختام الدرس",
    how: "يفتح المعلم مسابقة المجموعتين على السبورة أو مسابقة الأجهزة في آخر 5 دقائق لمراجعة الدرس.",
  },
];

const PRAISE_MESSAGES = [
  "أَحْسَنْتَ يَا بَطَلُ! 🎉",
  "مُمْتَاز! بَارَكَ اللَّهُ فِيكَ ⭐",
  "إِجَابَةٌ رَائِعَةٌ! 🌟",
  "مَا شَاءَ اللَّهُ عَلَيْكَ! 💚",
  "عَمَلٌ مُتْقَنٌ وَمُمَيَّزٌ! 👏",
  "أَبْدَعْتَ يَا بَطَلَ آدَابِ المَسْجِدِ! 🏆",
];

const RETRY_MESSAGES = [
  "حَاوِلْ مَرَّةً أُخْرَى يَا بَطَلُ 💪",
  "قَرِيبٌ جِدًّا! فَكِّرْ قَلِيلًا 🤔",
  "لَا بَأْسَ، تَذَكَّرْ مَا تَعَلَّمْنَاهُ وَجَرِّبْ ثَانِيَةً 🌱",
  "اقْرَأْ بِتَمَهُّلٍ وَأَعِدِ المُحَاوَلَةَ 📚",
];

export function randomPraise(): string {
  return PRAISE_MESSAGES[Math.floor(Math.random() * PRAISE_MESSAGES.length)];
}

export function randomRetry(): string {
  return RETRY_MESSAGES[Math.floor(Math.random() * RETRY_MESSAGES.length)];
}

export function calcPointsForTries(maxPoints: number, tries: number): number {
  if (tries <= 1) return maxPoints;
  if (tries === 2) return Math.ceil(maxPoints * 0.7);
  return Math.max(2, Math.floor(maxPoints * 0.4));
}

export function calcPercent(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  return Math.min(100, Math.round((score / maxScore) * 100));
}

export function calcStars(score: number, maxScore: number): number {
  if (maxScore <= 0) return 1;
  const ratio = score / maxScore;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

export function getGradeLabel(percent: number): string {
  if (percent >= 90) return "ممتاز";
  if (percent >= 80) return "جيد جدًا";
  if (percent >= 70) return "جيد";
  if (percent >= 50) return "مقبول";
  return "يحتاج إلى متابعة";
}

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatDateTimeAr(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function formatDateGregorianAr(d: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatDateHijriAr(d: Date): string {
  try {
    return new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  } catch {
    return "";
  }
}

export function formatDurationAr(sec: number | null | undefined): string {
  if (!sec || sec <= 0) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m === 0 ? `${s} ث` : `${m} د ${s} ث`;
}
