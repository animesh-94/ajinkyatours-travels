import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { logError, logInfo, pingHeartbeat } from "@/lib/logger";
import { dispatchOutboxBatch } from "@/lib/notifications/outbox";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

async function handleDispatchOutbox(request: NextRequest) {
  const route = "/api/cron/dispatch-outbox";
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  try {
    const db = getDb();
    const summary = await dispatchOutboxBatch(db, { limit: 50 });
    await pingHeartbeat(process.env.CRON_HEARTBEAT_OUTBOX_URL, "ok");
    logInfo("cron_dispatch_outbox_completed", {
      route,
      ...summary,
      durationMs: Date.now() - started,
    });
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    logError("cron_dispatch_outbox_failed", err, {
      route,
      durationMs: Date.now() - started,
    });
    await pingHeartbeat(process.env.CRON_HEARTBEAT_OUTBOX_URL, "fail");
    return NextResponse.json(
      { ok: false, error: "Outbox dispatch failed" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleDispatchOutbox(request);
}

export async function POST(request: NextRequest) {
  return handleDispatchOutbox(request);
}
