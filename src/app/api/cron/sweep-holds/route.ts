import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { sweepExpiredHolds } from "@/lib/booking/holds";
import { logError, logInfo, pingHeartbeat } from "@/lib/logger";

export const dynamic = "force-dynamic";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

async function handleSweepHolds(request: NextRequest) {
  const route = "/api/cron/sweep-holds";
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const started = Date.now();
  try {
    const db = getDb();
    const result = await sweepExpiredHolds(db);
    await pingHeartbeat(process.env.CRON_HEARTBEAT_SWEEP_URL, "ok");
    logInfo("cron_sweep_holds_completed", {
      route,
      releasedSeats: result.releasedSeats,
      durationMs: Date.now() - started,
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    logError("cron_sweep_holds_failed", err, {
      route,
      durationMs: Date.now() - started,
    });
    await pingHeartbeat(process.env.CRON_HEARTBEAT_SWEEP_URL, "fail");
    return NextResponse.json(
      { ok: false, error: "Hold sweep failed" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleSweepHolds(request);
}

export async function POST(request: NextRequest) {
  return handleSweepHolds(request);
}
