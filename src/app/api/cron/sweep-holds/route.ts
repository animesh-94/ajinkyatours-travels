import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { sweepExpiredHolds } from "@/lib/booking/holds";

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
  const result = await sweepExpiredHolds(db);
  return NextResponse.json({ ok: true, ...result });
}

