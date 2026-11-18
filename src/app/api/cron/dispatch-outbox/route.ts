import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { dispatchOutboxBatch } from "@/lib/notifications/outbox";

function isAuthorizedCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function POST(request: NextRequest) {
  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const summary = await dispatchOutboxBatch(db, { limit: 50 });
  return NextResponse.json({ ok: true, ...summary });
}

