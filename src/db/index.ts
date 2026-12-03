import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

/**
 * Strips Prisma-only query parameters (such as `?pgbouncer=true`) if pasted
 * verbatim from the Supabase Pro Transaction Pooler (:6543) dashboard snippet.
 */
function normalizeConnectionString(raw: string): string {
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("pgbouncer");
    parsed.searchParams.delete("connection_limit");
    return parsed.toString();
  } catch {
    return raw;
  }
}

function resolveSslConfig(connectionString: string): PoolConfig["ssl"] {
  const caCert = process.env.DATABASE_CA_CERT?.trim();
  if (caCert) {
    return {
      rejectUnauthorized: true,
      ca: caCert.replace(/\\n/g, "\n"),
    };
  }

  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();

    if (
      sslMode === "disable" ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1"
    ) {
      return undefined;
    }

    if (sslMode === "verify-full" || sslMode === "verify-ca") {
      return true;
    }

    // Supabase Pro Supavisor (:6543 Transaction / :5432 Session) uses TLS.
    return { rejectUnauthorized: false };
  } catch {
    return undefined;
  }
}

function resolvePoolMax(): number {
  const raw = Number.parseInt(process.env.DATABASE_POOL_MAX ?? "", 10);
  if (Number.isFinite(raw) && raw >= 2 && raw <= 100) {
    return raw;
  }
  // Tuned for long-running Hostinger Node.js server against Supabase Pro ($25/mo)
  // Supavisor Transaction Pooler (:6543) or Session Pooler (:5432).
  return 15;
}

function createPool(): Pool {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  const connectionString = normalizeConnectionString(rawUrl);

  const pool = new Pool({
    connectionString,
    ssl: resolveSslConfig(connectionString),
    max: resolvePoolMax(),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10_000,
    statement_timeout: 30_000,
  });

  // Prevent unhandled idle socket resets from crashing a persistent Hostinger Node process.
  pool.on("error", (err) => {
    console.error("[db:pool] unexpected idle client error:", err.message);
  });

  return pool;
}

export function getPool(): Pool {
  if (!globalForDb.pgPool) {
    globalForDb.pgPool = createPool();
  }
  return globalForDb.pgPool;
}

export function getDb() {
  return drizzle(getPool(), { schema });
}

export type Database = ReturnType<typeof getDb>;
