import { lt, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { rateLimits } from "@/db/schema";
import { logWarn } from "@/lib/logger";

export interface RateLimitConfig {
  bucket: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

function getRedisCredentials(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
  )?.trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
  )?.trim();

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function checkRedisRateLimit(
  creds: { url: string; token: string },
  key: string,
  config: RateLimitConfig,
): Promise<RateLimitResult | null> {
  try {
    const redisKey = `rl:${key}`;
    const res = await fetch(`${creds.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${creds.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["TTL", redisKey],
      ]),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });

    if (!res.ok) {
      logWarn("redis_rate_limit_http_error", {
        bucket: config.bucket,
        statusCode: res.status,
      });
      return null;
    }

    const body = (await res.json()) as Array<{
      result?: unknown;
      error?: string;
    }>;
    const count = Number(body[0]?.result);
    let ttlSeconds = Number(body[1]?.result);

    if (!Number.isFinite(count) || count <= 0) {
      return null;
    }

    if (!Number.isFinite(ttlSeconds) || ttlSeconds < 0) {
      ttlSeconds = config.windowSeconds;
      await fetch(`${creds.url}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${creds.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([["EXPIRE", redisKey, config.windowSeconds]]),
        signal: AbortSignal.timeout(1500),
        cache: "no-store",
      }).catch(() => undefined);
    }

    return {
      allowed: count <= config.limit,
      remaining: Math.max(0, config.limit - count),
      resetAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  } catch (err) {
    logWarn("redis_rate_limit_fallback", {
      bucket: config.bucket,
      errorMessage: err instanceof Error ? err.message : "Redis error",
    });
    return null;
  }
}

export async function checkRateLimit(
  db: Database,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const key = `${config.bucket}:${config.identifier}`;
  const redisCreds = getRedisCredentials();
  if (redisCreds) {
    const redisResult = await checkRedisRateLimit(redisCreds, key, config);
    if (redisResult) {
      return redisResult;
    }
  }

  const now = new Date();
  const nextExpiry = new Date(now.getTime() + config.windowSeconds * 1000);

  await db.delete(rateLimits).where(lt(rateLimits.expiresAt, now));

  const rows = await db
    .insert(rateLimits)
    .values({
      key,
      count: 1,
      windowStart: now,
      expiresAt: nextExpiry,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN ${now} ELSE ${rateLimits.windowStart} END`,
        expiresAt: sql`CASE WHEN ${rateLimits.expiresAt} <= ${now} THEN ${nextExpiry} ELSE ${rateLimits.expiresAt} END`,
      },
    })
    .returning({
      count: rateLimits.count,
      expiresAt: rateLimits.expiresAt,
    });

  const row = rows[0];
  if (!row) {
    return { allowed: true, remaining: config.limit - 1, resetAt: nextExpiry };
  }

  return {
    allowed: row.count <= config.limit,
    remaining: Math.max(0, config.limit - row.count),
    resetAt: row.expiresAt,
  };
}
