"use client";

import { useEffect, useState } from "react";

interface HealthState {
  ok: boolean;
  database?: {
    configured: boolean;
    host: string | null;
    provider: "neon" | "local" | "postgres" | "none";
    source: string | null;
    connected: boolean;
    schemaReady: boolean;
  };
}

const PROVIDER_LABELS: Record<string, string> = {
  neon: "Neon PostgreSQL (سحابي تلقائي)",
  local: "PostgreSQL (محلي)",
  postgres: "PostgreSQL",
  none: "غير مضبوطة",
};

export function DatabaseStatusBadge({ light = false }: { light?: boolean }) {
  const [health, setHealth] = useState<HealthState | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: HealthState) => {
        if (!cancelled) setHealth(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
          light
            ? "bg-rose-500/20 text-rose-100 border border-rose-300/40"
            : "bg-rose-50 text-rose-700 border border-rose-200"
        }`}
      >
        🔴 تعذر الاتصال بقاعدة البيانات
      </span>
    );
  }

  if (!health) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
          light ? "bg-white/15 text-emerald-50" : "bg-slate-100 text-slate-600"
        }`}
      >
        ⏳ فحص قاعدة البيانات...
      </span>
    );
  }

  const db = health.database;
  const connected = Boolean(health.ok && db?.connected);
  const label = PROVIDER_LABELS[db?.provider ?? "none"] ?? "PostgreSQL";

  return (
    <span
      title={db?.host ? `المضيف: ${db.host} (${db.source ?? ""})` : undefined}
      className={`inline-flex flex-wrap items-center gap-1.5 rounded-full px-3 py-1 text-xs font-black ${
        connected
          ? light
            ? "bg-emerald-400/20 text-white border border-emerald-200/40"
            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
          : light
            ? "bg-amber-400/25 text-amber-50 border border-amber-200/40"
            : "bg-amber-50 text-amber-800 border border-amber-200"
      }`}
    >
      <span>{connected ? "🟢" : "🟠"}</span>
      <span>قاعدة البيانات: {label}</span>
      {connected && db?.schemaReady && <span>• الجداول مهيأة تلقائياً ✅</span>}
    </span>
  );
}
