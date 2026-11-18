import { NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { getPool } from "@/db";
import { logError, logWarn } from "@/lib/logger";

export const dynamic = "force-dynamic";

type CheckState = "ok" | "error" | "not_configured";

interface CheckResult {
  status: CheckState;
  latencyMs?: number;
  error?: string;
}

async function checkPostgres(): Promise<CheckResult> {
  if (!process.env.DATABASE_URL) {
    return { status: "error", error: "DATABASE_URL is not configured" };
  }
  const started = Date.now();
  try {
    await getPool().query("SELECT 1");
    return { status: "ok", latencyMs: Date.now() - started };
  } catch (err) {
    logError("health_check_postgres_failed", err, { route: "/api/health" });
    return {
      status: "error",
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : "Database ping failed",
    };
  }
}

async function checkRedis(): Promise<CheckResult> {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
  )?.trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
  )?.trim();
  if (!url || !token) {
    return { status: "not_configured" };
  }

  const started = Date.now();
  try {
    const res = await fetch(`${url.replace(/\/+$/, "")}/ping`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(2500),
      cache: "no-store",
    });
    if (!res.ok) {
      logWarn("health_check_redis_bad_status", {
        route: "/api/health",
        statusCode: res.status,
      });
      return {
        status: "error",
        latencyMs: Date.now() - started,
        error: `HTTP ${res.status}`,
      };
    }
    return { status: "ok", latencyMs: Date.now() - started };
  } catch (err) {
    logError("health_check_redis_failed", err, { route: "/api/health" });
    return {
      status: "error",
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : "Redis ping failed",
    };
  }
}

export async function GET() {
  const [database, redis] = await Promise.all([checkPostgres(), checkRedis()]);
  const degraded = database.status === "error" || redis.status === "error";

  return NextResponse.json(
    {
      ok: !degraded,
      service: SITE_CONFIG.brandName,
      timezone: SITE_CONFIG.timezone,
      timestamp: new Date().toISOString(),
      checks: {
        database,
        redis,
      },
    },
    { status: degraded ? 503 : 200 },
  );
}
