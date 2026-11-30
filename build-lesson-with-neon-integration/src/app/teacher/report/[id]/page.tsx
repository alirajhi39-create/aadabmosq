"use client";

import { MosqueCertificate } from "@/components/MosqueHeroIllustration";
import {
  formatDateTimeAr,
  formatDurationAr,
  getGradeLabel,
  LESSON_NUMBER,
  LESSON_TITLE,
  STATIONS,
} from "@/lib/lesson-data";
import type { AppSettings } from "@/lib/settings";
import { teacherFetch, UnauthorizedError } from "@/lib/teacher-token";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface ReportData {
  student: { id: number; name: string; classroom: string };
  attempt: {
    id: number;
    score: number;
    maxScore: number;
    percent: number;
    startedAt: string;
    completedAt: string | null;
    durationSec: number;
  };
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
  settings: AppSettings;
}

export default function TeacherStudentReportPage() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportData | null>(null);
  const [unauth, setUnauth] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params?.id) return;
    teacherFetch(`/api/teacher/report/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d?.report) setReport(d.report);
        else setError(d?.error ?? "تعذر جلب التقرير");
      })
      .catch((err) => {
        if (err instanceof UnauthorizedError) setUnauth(true);
        else setError("تعذر الاتصال بالخادم");
      });
  }, [params?.id]);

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

  if (!report) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="card px-8 py-6 font-black text-mosque-deep">
          ⏳ جارٍ تجهيز تقرير الطالب...
        </div>
      </main>
    );
  }

  const byKey = new Map(report.results.map((r) => [r.stationKey, r]));

  return (
    <div className="min-h-screen py-6 px-4 space-y-6">
      <div className="no-print mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
        <Link href="/teacher" className="btn-ghost text-sm">
          ↩ العودة إلى لوحة المعلم
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="btn-primary px-6 py-2.5"
        >
          🖨️ طباعة التقرير والشهادة (PDF)
        </button>
      </div>

      <section className="card mx-auto max-w-5xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-100 pb-4">
          <div>
            <p className="text-xs font-black text-mosque-teal">
              🕌 {report.settings.schoolName} • تقرير أداء طالب
            </p>
            <h1 className="mt-1 text-2xl font-black text-mosque-deep">
              الطالب: {report.student.name} ({report.student.classroom})
            </h1>
            <p className="text-xs font-bold text-slate-500">
              الدرس {LESSON_NUMBER}: {LESSON_TITLE}
            </p>
          </div>
          <div className="rounded-2xl bg-mosque-mint px-4 py-3 text-xs font-black text-mosque-deep">
            <p>
              الدرجة: {report.attempt.score} / {report.attempt.maxScore} (
              {report.attempt.percent}%)
            </p>
            <p>التقدير: {getGradeLabel(report.attempt.percent)}</p>
            <p>الزمن: {formatDurationAr(report.attempt.durationSec)}</p>
            <p>التاريخ: {formatDateTimeAr(report.attempt.startedAt)}</p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {STATIONS.map((s, idx) => {
            const r = byKey.get(s.key);
            return (
              <div
                key={s.key}
                className="flex items-center justify-between rounded-xl border border-emerald-100 bg-white px-4 py-2.5 text-xs font-bold"
              >
                <span>
                  {idx + 1}. {s.icon} {s.title} ({s.page})
                </span>
                <span className="font-black text-mosque-deep">
                  {r
                    ? `${r.points}/${r.maxPoints} (${
                        r.tries === 1 ? "من أول مرة" : `${r.tries} محاولات`
                      })`
                    : "غير منجزة"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mx-auto max-w-5xl">
        <MosqueCertificate
          name={report.student.name}
          classroom={report.student.classroom}
          score={report.attempt.score}
          maxScore={report.attempt.maxScore}
          date={
            report.attempt.completedAt
              ? new Date(report.attempt.completedAt)
              : new Date(report.attempt.startedAt)
          }
          schoolName={report.settings.schoolName}
          teacherName={report.settings.teacherName}
        />
      </div>
    </div>
  );
}
