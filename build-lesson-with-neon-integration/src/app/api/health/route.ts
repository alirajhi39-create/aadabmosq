import { db, ensureSchema, resolveDatabaseMeta } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const meta = resolveDatabaseMeta();
  if (!meta.configured) {
    return Response.json(
      {
        ok: false,
        database: {
          configured: false,
          host: null,
          provider: "none",
          source: null,
          connected: false,
          schemaReady: false,
        },
      },
      { status: 500 }
    );
  }

  try {
    await db.execute(sql`select 1`);
    await ensureSchema();
    return Response.json({
      ok: true,
      database: {
        configured: true,
        host: meta.host,
        provider: meta.provider,
        source: meta.source,
        connected: true,
        schemaReady: true,
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Database error",
        database: {
          configured: true,
          host: meta.host,
          provider: meta.provider,
          source: meta.source,
          connected: false,
          schemaReady: false,
        },
      },
      { status: 500 }
    );
  }
}
