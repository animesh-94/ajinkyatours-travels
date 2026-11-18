import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolConfig } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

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

    // Remote managed Postgres (e.g. Supabase Supavisor / Neon) uses TLS with a proxy cert chain.
    return { rejectUnauthorized: false };
  } catch {
    return undefined;
  }
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  return new Pool({
    connectionString,
    ssl: resolveSslConfig(connectionString),
    max: 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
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
