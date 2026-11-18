import { lt, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { rateLimits } from "@/db/schema";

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

export async function checkRateLimit(
  db: Database,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + config.windowSeconds * 1000);
  const key = `${config.bucket}:${config.identifier}`;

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

