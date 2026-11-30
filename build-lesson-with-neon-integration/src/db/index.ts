import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type DbProvider = "neon" | "local" | "postgres" | "none";

export interface DbConnectionMeta {
  configured: boolean;
  url: string | null;
  source: string | null;
  host: string | null;
  provider: DbProvider;
  ssl: boolean;
}

const ENV_CANDIDATES = [
  "NEON_DATABASE_URL",
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "DATABASE_URL_UNPOOLED",
  "POSTGRES_URL_NON_POOLING",
] as const;

export function resolveDatabaseMeta(): DbConnectionMeta {
  for (const key of ENV_CANDIDATES) {
    const raw = process.env[key]?.trim();
    if (raw) {
      let host: string | null = null;
      try {
        const parsed = new URL(raw);
        host = parsed.hostname;
      } catch {
        host = null;
      }
      const lower = (raw + " " + (host ?? "")).toLowerCase();
      const isNeon =
        lower.includes("neon.tech") || lower.includes("vercel-storage.com");
      const isLocal =
        host === "127.0.0.1" || host === "localhost" || host === "::1";
      const ssl =
        !isLocal &&
        (isNeon ||
          lower.includes("sslmode=require") ||
          lower.includes("ssl=true"));
      const provider: DbProvider = isNeon
        ? "neon"
        : isLocal
          ? "local"
          : "postgres";

      return {
        configured: true,
        url: raw,
        source: key,
        host,
        provider,
        ssl,
      };
    }
  }

  return {
    configured: false,
    url: null,
    source: null,
    host: null,
    provider: "none",
    ssl: false,
  };
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlSchemaPromise?: Promise<void>;
};

function createPool(): Pool {
  const meta = resolveDatabaseMeta();
  if (!meta.url) {
    // Return an unconfigured lazy pool during static build if env vars are absent;
    // actual queries check resolveDatabaseMeta().configured via ensureSchema().
    return new Pool({
      connectionString:
        "postgresql://postgres:postgres@127.0.0.1:5432/app_db",
      max: 1,
    });
  }

  return new Pool({
    connectionString: meta.url,
    ssl: meta.ssl ? { rejectUnauthorized: false } : undefined,
    max: meta.provider === "neon" ? 5 : 10,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
  });
}

export const pool: Pool =
  globalForDb.__arenaNextJsPostgresqlPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db: NodePgDatabase<typeof schema> = drizzle(pool, { schema });

export async function ensureSchema(): Promise<void> {
  const meta = resolveDatabaseMeta();
  if (!meta.configured) {
    throw new Error(
      "قاعدة البيانات غير مضبوطة. يرجى ربط Neon من Vercel (Storage → Neon) أو ضبط متغير DATABASE_URL / NEON_DATABASE_URL."
    );
  }

  if (!globalForDb.__arenaNextJsPostgresqlSchemaPromise) {
    globalForDb.__arenaNextJsPostgresqlSchemaPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS students (
          id SERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          classroom TEXT NOT NULL DEFAULT 'شعبة أ',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS attempts (
          id SERIAL PRIMARY KEY,
          student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
          score INTEGER NOT NULL DEFAULT 0,
          max_score INTEGER NOT NULL DEFAULT 100,
          started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          completed_at TIMESTAMPTZ,
          duration_sec INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS station_results (
          id SERIAL PRIMARY KEY,
          attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
          station_index INTEGER NOT NULL,
          station_key TEXT NOT NULL,
          station_title TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT '🕌',
          points INTEGER NOT NULL DEFAULT 0,
          max_points INTEGER NOT NULL DEFAULT 10,
          tries INTEGER NOT NULL DEFAULT 1,
          correct BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT station_results_attempt_station_uniq UNIQUE (attempt_id, station_key)
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS custom_sounds (
          key TEXT PRIMARY KEY,
          filename TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          size INTEGER NOT NULL,
          data_base64 TEXT NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS competitions (
          id SERIAL PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          classroom TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'lobby',
          question_index INTEGER NOT NULL DEFAULT 0,
          question_started_at TIMESTAMPTZ,
          question_duration_sec INTEGER NOT NULL DEFAULT 20,
          option_order JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        ALTER TABLE competitions ADD COLUMN IF NOT EXISTS question_duration_sec INTEGER NOT NULL DEFAULT 20;
        ALTER TABLE competitions ADD COLUMN IF NOT EXISTS option_order JSONB NOT NULL DEFAULT '[]'::jsonb;

        CREATE TABLE IF NOT EXISTS competition_players (
          id SERIAL PRIMARY KEY,
          competition_id INTEGER NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
          name TEXT NOT NULL,
          score INTEGER NOT NULL DEFAULT 0,
          answers JSONB NOT NULL DEFAULT '{}'::jsonb,
          joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      globalForDb.__arenaNextJsPostgresqlSchemaPromise = undefined;
      throw err;
    });
  }

  return globalForDb.__arenaNextJsPostgresqlSchemaPromise;
}
