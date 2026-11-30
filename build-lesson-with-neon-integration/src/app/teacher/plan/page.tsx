"use client";

import {
  DEFAULT_SCHOOL_NAME,
  GRADE_TITLE,
  LESSON_NUMBER,
  LESSON_TITLE,
  PAGES_RANGE,
  STATIONS,
  SUBJECT_TITLE,
  TEACHING_STRATEGIES,
} from "@/lib/lesson-data";
import { DEFAULT_SETTINGS, normalizeSettings } from "@/lib/settings";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function TeacherLessonPlanPage() {
  const [schoolName, setSchoolName] = useState(DEFAULT_SCHOOL_NAME);
  const [teacherName, setTeacherName] = useState(DEFAULT_SETTINGS.teacherName);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.settings) {
          const norm = normalizeSettings(d.settings);
          setSchoolName(norm.schoolName);
          setTeacherName(norm.teacherName);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen py-6 px-4">
      <div className="no-print mx-auto mb-6 flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link href="/teacher" className="btn-ghost text-sm">
          ↩ العودة إلى لوحة المعلم
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary px-6 py-2.5"
        >
          🖨️ طباعة خطة الدرس / حفظ PDF
        </button>
      </div>

      <article className="card mx-auto max-w-5xl space-y-6 p-6 sm:p-10">
        <header className="border-b-2 border-mosque-teal pb-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-black text-mosque-teal">
                🕌 المملكة العربية السعودية • وزارة التعليم • {schoolName}
              </p>
              <h1 className="mt-1 font-amiri text-3xl font-bold text-mosque-deep sm:text-4xl">
                خطة تحضير درس تفاعلي: {LESSON_TITLE}
              </h1>
            </div>
            <div className="rounded-2xl bg-mosque-mint px-4 py-3 text-xs font-black text-mosque-deep">
              <p>المادة: {SUBJECT_TITLE}</p>
              <p>الصف: {GRADE_TITLE}</p>
              <p>
                الدرس: التاسع ({LESSON_NUMBER}) • الصفحات: ص {PAGES_RANGE}
              </p>
              <p>إعداد: {teacherName}</p>
            </div>
          </div>
        </header>

        {/* Behavioral Objectives */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-xl font-black text-mosque-deep">
            🎯 أولاً: الأهداف السلوكية المتوقعة (أن يكون الطالب قادراً على أن):
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 text-sm font-bold text-slate-700">
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ١. يستدل من السنة النبوية على فضل المسجد («أحب البلاد إلى الله
              تعالى مساجدها»).
            </li>
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ٢. يطبق عملياً الدخول إلى المسجد بالقدم اليمنى والخروج بالقدم
              اليسرى مع نطق الدعاء المشروع.
            </li>
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ٣. يعدد الأعمال المستحبة بعد دخول المسجد وقبل إقامة الصلاة (تحية
              المسجد، قراءة القرآن، الذكر والدعاء).
            </li>
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ٤. ينقد السلوكات الخاطئة المخلة بنظافة المسجد ورائحته وهدوئه ويقترح
              البديل الصحيح.
            </li>
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ٥. يذكر دعاء الخروج من المنزل ودعاء الدخول إليه (إثراء ص ٧٥).
            </li>
            <li className="rounded-xl bg-emerald-50/70 p-3">
              ٦. يعظم بيوت الله تعالى ويحرص على السكينة والوقار وترتيب المصاحف.
            </li>
          </ul>
        </section>

        {/* Warm-up */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-xl font-black text-mosque-deep">
            🌅 ثانياً: التمهيد والتهيئة الحافزة (٥ دقائق):
          </h2>
          <p className="rounded-2xl border border-emerald-100 bg-white p-4 text-sm font-bold leading-relaxed text-slate-700">
            يعرض المعلم صورة المسجد في الشريحة الأولى، ويسأل الطلاب: ما المكان
            الذي نسمع منه الأذان خمس مرات كل يوم ونجتمع فيه للصلاة؟ وما أحب
            الأماكن إلى الله تعالى؟ ثم يستنتج معهم عنوان الدرس التاسع: «آداب
            دخول المسجد والخروج منه».
          </p>
        </section>

        {/* Slides Breakdown */}
        <section className="space-y-3">
          <h2 className="text-xl font-black text-mosque-deep">
            🗺️ ثالثاً: سير الدرس وتوزيع الشرائح العشر التفاعلية (٣٠ دقيقة):
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm border border-emerald-200">
              <thead className="bg-mosque-mint text-xs font-black text-mosque-deep">
                <tr>
                  <th className="p-3 border-b border-emerald-200">الشريحة</th>
                  <th className="p-3 border-b border-emerald-200">الصفحة</th>
                  <th className="p-3 border-b border-emerald-200">العنوان</th>
                  <th className="p-3 border-b border-emerald-200">
                    النشاط التفاعلي والتقويم البنائي
                  </th>
                  <th className="p-3 border-b border-emerald-200">الدرجة</th>
                </tr>
              </thead>
              <tbody>
                {STATIONS.map((s, idx) => (
                  <tr
                    key={s.key}
                    className="border-b border-emerald-100 odd:bg-white even:bg-emerald-50/30"
                  >
                    <td className="p-2.5 font-black">
                      {idx + 1} {s.icon}
                    </td>
                    <td className="p-2.5 font-bold text-amber-800">{s.page}</td>
                    <td className="p-2.5 font-black text-mosque-deep">
                      {s.title}
                    </td>
                    <td className="p-2.5 font-bold text-slate-600">
                      {s.subtitle}
                    </td>
                    <td className="p-2.5 font-black text-emerald-700">
                      {s.maxPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Strategies */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-xl font-black text-mosque-deep">
            🛠️ رابعاً: استراتيجيات التدريس المستخدمة:
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {TEACHING_STRATEGIES.map((st) => (
              <div
                key={st.name}
                className="rounded-xl border border-emerald-100 p-3 text-xs font-bold"
              >
                <p className="text-sm font-black text-mosque-deep">
                  {st.icon} {st.name} ({st.stations})
                </p>
                <p className="mt-1 text-slate-600">{st.how}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Closure & Homework */}
        <section className="print-break-inside-avoid rounded-2xl bg-mosque-sand/60 p-4 text-sm font-bold text-mosque-deep space-y-1">
          <p className="font-black">🏁 خامساً: الغلق الختامي والواجب المنزلي (١٠ دقائق):</p>
          <p>
            • تنفيذ «مسابقة المجموعتين» أو «مسابقة الأجهزة» من لوحة المعلم، وحصول
            الطلاب المجتازين على شهادة «بطل آداب المسجد».
          </p>
          <p>
            • التطبيق العملي: الحرص على تطبيق دعاء الخروج من المنزل ودعاء دخول
            المسجد والخروج منه في الصلوات اليومية مع الأسرة.
          </p>
        </section>
      </article>
    </div>
  );
}
