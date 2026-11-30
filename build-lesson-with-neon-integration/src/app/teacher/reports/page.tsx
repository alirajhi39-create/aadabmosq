"use client";

import {
  calcStars,
  DEFAULT_CLASSROOMS,
  formatDateGregorianAr,
  formatDateTimeAr,
  formatDurationAr,
  getGradeLabel,
  GRADE_TITLE,
  LESSON_NUMBER,
  LESSON_TITLE,
  PAGES_RANGE,
  STATIONS,
  SUBJECT_TITLE,
} from "@/lib/lesson-data";
import type { AppSettings } from "@/lib/settings";
import { teacherFetch, UnauthorizedError } from "@/lib/teacher-token";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

interface BulkReportsPayload {
  classroom: string;
  settings: AppSettings;
  summary: {
    totalStudents: number;
    completedStudents: number;
    avgPercent: number;
    stationAnalytics: Array<{
      index: number;
      key: string;
      page: string;
      icon: string;
      title: string;
      completedCount: number;
      avgPercent: number;
    }>;
  };
  reports: Array<{
    student: {
      id: number;
      name: string;
      classroom: string;
      updatedAt: string;
    };
    attemptsCount: number;
    completedCount: number;
    bestAttempt: {
      id: number;
      score: number;
      maxScore: number;
      percent: number;
      startedAt: string;
      completedAt: string | null;
      durationSec: number;
      results: Array<{
        stationIndex: number;
        stationKey: string;
        stationTitle: string;
        icon: string;
        points: number;
        maxPoints: number;
        tries: number;
        correct: boolean;
      }>;
    } | null;
  }>;
}

function BulkReportsInner() {
  const searchParams = useSearchParams();
  const classroomFilter = searchParams.get("classroom") ?? "";

  const [data, setData] = useState<BulkReportsPayload | null>(null);
  const [unauth, setUnauth] = useState(false);
  const [error, setError] = useState("");
  const [includeSummary, setIncludeSummary] = useState(true);
  const [includeStudents, setIncludeStudents] = useState(true);

  useEffect(() => {
    setData(null);
    teacherFetch(
      `/api/teacher/reports?classroom=${encodeURIComponent(classroomFilter)}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok) setData(d);
        else setError(d?.error ?? "تعذر جلب التقارير");
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) setUnauth(true);
        else setError("تعذر الاتصال بالخادم");
      });
  }, [classroomFilter]);

  if (unauth) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-md p-8 text-center">
          <div className="text-5xl">🔒</div>
          <h1 className="mt-3 text-2xl font-black text-mosque-deep">
            يلزم تسجيل دخول المعلم
          </h1>
          <Link href="/teacher" className="btn-primary mt-5">
            👨‍🏫 الذهاب إلى لوحة المعلم
          </Link>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <section className="card max-w-md p-8 text-center">
          <p className="text-lg font-black text-rose-700">{error}</p>
          <Link href="/teacher" className="btn-ghost mt-4">
            ↩ لوحة المعلم
          </Link>
        </section>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="card px-8 py-6 font-black text-mosque-deep">
          ⏳ جارٍ تجهيز تقارير PDF الجماعية...
        </div>
      </main>
    );
  }

  const todayLabel = formatDateGregorianAr(new Date());
  const classroomLabel = classroomFilter || "جميع الشعب (شعبة أ وشعبة ب)";

  return (
    <div className="min-h-screen px-4 py-6 space-y-6">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .report-page-break { break-before: page; page-break-before: always; }
        }
      `}</style>

      {/* Non-print Control Toolbar */}
      <div className="no-print card mx-auto max-w-5xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={
                classroomFilter
                  ? `/teacher?classroom=${encodeURIComponent(classroomFilter)}`
                  : "/teacher"
              }
              className="btn-ghost px-4 py-2 text-sm"
            >
              ↩ العودة إلى لوحة المعلم
            </Link>
            <span className="text-sm font-black text-mosque-deep">
              📄 تقارير PDF الجماعية ({data.reports.length} طالب)
            </span>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary px-6 py-2.5 text-sm sm:text-base"
          >
            🖨️ طباعة جميع التقارير / حفظ PDF
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-black text-slate-600">
              🏫 تصفية الشعبة:
            </span>
            <Link
              href="/teacher/reports"
              className={`rounded-full px-3.5 py-1 text-xs font-black ${
                !classroomFilter
                  ? "bg-mosque-teal text-white"
                  : "border border-emerald-200 bg-white text-slate-700"
              }`}
            >
              الكل
            </Link>
            {DEFAULT_CLASSROOMS.map((cls) => (
              <Link
                key={cls}
                href={`/teacher/reports?classroom=${encodeURIComponent(cls)}`}
                className={`rounded-full px-3.5 py-1 text-xs font-black ${
                  classroomFilter === cls
                    ? "bg-mosque-teal text-white"
                    : "border border-emerald-200 bg-white text-slate-700"
                }`}
              >
                {cls}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-black text-mosque-deep">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeSummary}
                onChange={(e) => setIncludeSummary(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              <span>ملخص الشعبة الشامل</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={includeStudents}
                onChange={(e) => setIncludeStudents(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              <span>صفحة A4 مستقلة لكل طالب</span>
            </label>
          </div>
        </div>
      </div>

      {/* Classroom Summary Page */}
      {includeSummary && (
        <article className="card mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-mosque-teal pb-4">
            <div>
              <p className="text-xs font-black text-mosque-teal">
                🕌 {data.settings.schoolName} • {SUBJECT_TITLE}
              </p>
              <h1 className="mt-1 font-amiri text-3xl font-bold text-mosque-deep">
                التقرير الشامل لأداء الطلاب — {classroomLabel}
              </h1>
              <p className="text-xs font-bold text-slate-500">
                {GRADE_TITLE} • الدرس {LESSON_NUMBER}: {LESSON_TITLE} (ص{" "}
                {PAGES_RANGE})
              </p>
            </div>
            <div className="rounded-2xl bg-mosque-mint px-4 py-2.5 text-xs font-black text-mosque-deep">
              <p>المعلم: {data.settings.teacherName}</p>
              <p>تاريخ التقرير: {todayLabel}</p>
            </div>
          </header>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-emerald-50 p-3">
              <p className="text-2xl font-black text-mosque-deep">
                {data.summary.totalStudents}
              </p>
              <p className="text-xs font-bold text-slate-600">إجمالي الطلاب</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-3">
              <p className="text-2xl font-black text-mosque-teal">
                {data.summary.completedStudents}
              </p>
              <p className="text-xs font-bold text-slate-600">أكملوا الدرس</p>
            </div>
            <div className="rounded-2xl bg-amber-50 p-3">
              <p className="text-2xl font-black text-amber-800">
                {data.summary.avgPercent}%
              </p>
              <p className="text-xs font-bold text-slate-600">
                متوسط الإتقان ({getGradeLabel(data.summary.avgPercent)})
              </p>
            </div>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-black text-mosque-deep">
              📊 متوسط الإنجاز في شرائح الدرس:
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {data.summary.stationAnalytics.map((st) => (
                <div
                  key={st.key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-100 px-3 py-1.5 text-xs font-bold"
                >
                  <span className="truncate">
                    {st.index}. {st.icon} {st.title}
                  </span>
                  <span className="shrink-0 font-black text-mosque-teal">
                    {st.avgPercent}%
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="overflow-x-auto">
            <table className="w-full border border-emerald-200 text-right text-xs">
              <thead className="bg-mosque-mint font-black text-mosque-deep">
                <tr>
                  <th className="border-b border-emerald-200 p-2">#</th>
                  <th className="border-b border-emerald-200 p-2">اسم الطالب</th>
                  <th className="border-b border-emerald-200 p-2">الشعبة</th>
                  <th className="border-b border-emerald-200 p-2">المحاولات</th>
                  <th className="border-b border-emerald-200 p-2">أفضل درجة</th>
                  <th className="border-b border-emerald-200 p-2">النسبة</th>
                  <th className="border-b border-emerald-200 p-2">التقدير</th>
                  <th className="border-b border-emerald-200 p-2">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {data.reports.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="p-4 text-center font-bold text-slate-400"
                    >
                      لا يوجد طلاب مسجلون في هذه الشعبة بعد.
                    </td>
                  </tr>
                ) : (
                  data.reports.map((rep, idx) => {
                    const best = rep.bestAttempt;
                    return (
                      <tr
                        key={rep.student.id}
                        className="border-b border-emerald-100 odd:bg-white even:bg-emerald-50/25"
                      >
                        <td className="p-2 font-bold">{idx + 1}</td>
                        <td className="p-2 font-black text-slate-800">
                          {rep.student.name}
                        </td>
                        <td className="p-2 font-bold">
                          {rep.student.classroom}
                        </td>
                        <td className="p-2 font-bold">{rep.attemptsCount}</td>
                        <td className="p-2 font-black text-mosque-deep">
                          {best ? `${best.score}/${best.maxScore}` : "—"}
                        </td>
                        <td className="p-2 font-black">
                          {best ? `${best.percent}%` : "—"}
                        </td>
                        <td className="p-2 font-bold">
                          {best && rep.completedCount > 0
                            ? getGradeLabel(best.percent)
                            : "—"}
                        </td>
                        <td className="p-2 font-bold">
                          {rep.completedCount > 0
                            ? "مكتمل ✅"
                            : rep.attemptsCount > 0
                              ? "قيد التنفيذ"
                              : "لم يبدأ"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </section>
        </article>
      )}

      {/* Standalone A4 Page Per Student */}
      {includeStudents &&
        data.reports.map((rep, rIdx) => {
          const best = rep.bestAttempt;
          const byKey = new Map(
            (best?.results ?? []).map((r) => [r.stationKey, r])
          );
          const shouldBreak = includeSummary || rIdx > 0;

          return (
            <article
              key={rep.student.id}
              className={`card mx-auto max-w-5xl space-y-5 p-6 sm:p-8 print-break-inside-avoid ${
                shouldBreak ? "report-page-break" : ""
              }`}
            >
              <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-mosque-teal pb-4">
                <div>
                  <p className="text-xs font-black text-mosque-teal">
                    🕌 {data.settings.schoolName} • بطاقة تقرير أداء طالب
                  </p>
                  <h2 className="mt-1 text-2xl font-black text-mosque-deep">
                    الطالب: {rep.student.name}
                  </h2>
                  <p className="text-xs font-bold text-slate-500">
                    الشعبة: {rep.student.classroom} • {GRADE_TITLE} • الدرس{" "}
                    {LESSON_NUMBER}: {LESSON_TITLE}
                  </p>
                </div>

                <div className="rounded-2xl bg-mosque-mint px-4 py-2.5 text-xs font-black text-mosque-deep">
                  <p>
                    النتيجة:{" "}
                    {best
                      ? `${best.score} / ${best.maxScore} (${best.percent}%)`
                      : "لم تبدأ محاولة بعد"}
                  </p>
                  <p>
                    التقدير:{" "}
                    {best
                      ? `${getGradeLabel(best.percent)} ${"⭐".repeat(
                          calcStars(best.score, best.maxScore)
                        )}`
                      : "—"}
                  </p>
                  <p>
                    الزمن المستغرق:{" "}
                    {best ? formatDurationAr(best.durationSec) : "—"}
                  </p>
                  <p>
                    آخر نشاط:{" "}
                    {formatDateTimeAr(
                      best?.completedAt ?? best?.startedAt ?? rep.student.updatedAt
                    )}
                  </p>
                </div>
              </header>

              <table className="w-full border border-emerald-200 text-right text-xs">
                <thead className="bg-mosque-mint font-black text-mosque-deep">
                  <tr>
                    <th className="border-b border-emerald-200 p-2">#</th>
                    <th className="border-b border-emerald-200 p-2">الشريحة</th>
                    <th className="border-b border-emerald-200 p-2">الصفحة</th>
                    <th className="border-b border-emerald-200 p-2">النقاط</th>
                    <th className="border-b border-emerald-200 p-2">
                      المحاولات
                    </th>
                    <th className="border-b border-emerald-200 p-2">الإتقان</th>
                  </tr>
                </thead>
                <tbody>
                  {STATIONS.map((s, sIdx) => {
                    const res = byKey.get(s.key);
                    return (
                      <tr
                        key={s.key}
                        className="border-b border-emerald-100 odd:bg-white even:bg-emerald-50/25"
                      >
                        <td className="p-2 font-bold">{sIdx + 1}</td>
                        <td className="p-2 font-black text-slate-800">
                          {s.icon} {s.title}
                        </td>
                        <td className="p-2 font-bold text-amber-800">
                          {s.page}
                        </td>
                        <td className="p-2 font-black text-mosque-deep">
                          {res ? `${res.points} / ${res.maxPoints}` : "—"}
                        </td>
                        <td className="p-2 font-bold">
                          {res
                            ? res.tries === 1
                              ? "من أول مرة 🌟"
                              : `${res.tries} محاولات`
                            : "—"}
                        </td>
                        <td className="p-2 font-bold">
                          {res ? (res.correct ? "متقن ✅" : "تم الاجتياز") : "غير منجزة"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <footer className="flex items-center justify-between border-t border-emerald-100 pt-3 text-xs font-bold text-slate-600">
                <span>📅 تاريخ الطباعة: {todayLabel}</span>
                <span>👨‍🏫 إشراف المعلم: {data.settings.teacherName}</span>
              </footer>
            </article>
          );
        })}
    </div>
  );
}

export default function TeacherBulkReportsPage() {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center px-4">
          <div className="card px-8 py-6 font-black text-mosque-deep">
            ⏳ جارٍ التحميل...
          </div>
        </main>
      }
    >
      <BulkReportsInner />
    </Suspense>
  );
}
