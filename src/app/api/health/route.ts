import { NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: SITE_CONFIG.brandName,
    timezone: SITE_CONFIG.timezone,
  });
}

