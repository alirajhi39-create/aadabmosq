"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function JoinCompetitionCodePage() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim();
    if (cleaned.length >= 3) {
      router.push(`/play/${encodeURIComponent(cleaned)}`);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4">
      <section className="card w-full max-w-md animate-pop p-8 text-center space-y-5">
        <div className="text-5xl">📱🕌</div>
        <h1 className="text-2xl font-black text-mosque-deep">
          الانضمام إلى مسابقة الفصل
        </h1>
        <p className="text-sm font-bold text-slate-500">
          أدخل الكود الرباعي المعروض على سبورة المعلم
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="مثال: 4829"
            inputMode="numeric"
            maxLength={8}
            required
            autoFocus
            className="w-full rounded-2xl border-2 border-emerald-200 bg-white px-4 py-3.5 text-center text-3xl font-black tracking-widest outline-none focus:border-mosque-teal"
          />
          <button type="submit" className="btn-primary w-full py-3.5 text-lg">
            🚀 دخول الغرفة
          </button>
        </form>

        <Link
          href="/"
          className="inline-block text-sm font-bold text-mosque-teal hover:underline"
        >
          ↩ العودة لصفحة الدرس
        </Link>
      </section>
    </main>
  );
}
