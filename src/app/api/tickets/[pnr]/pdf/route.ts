import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { generateTicketPdf } from "@/lib/booking/pdf";
import { getBookingTicket } from "@/lib/booking/queries";
import { checkRateLimit } from "@/lib/rate-limit";
import { trackBookingInputSchema } from "@/lib/validation/booking";

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ pnr: string }> },
) {
  const { pnr } = await context.params;
  const phone = request.nextUrl.searchParams.get("phone") ?? "";

  const parsed = trackBookingInputSchema.safeParse({ pnr, phone });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Valid booking reference and 10-digit phone number are required." },
      { status: 400 },
    );
  }

  const db = getDb();
  const rl = await checkRateLimit(db, {
    bucket: "ticket_pdf",
    identifier: getClientIp(request),
    limit: 20,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many ticket download attempts. Wait one minute and retry." },
      { status: 429 },
    );
  }

  const ticket = await getBookingTicket(db, parsed.data.pnr, parsed.data.phone);
  if (!ticket) {
    return NextResponse.json(
      { error: "Booking not found for this reference and phone." },
      { status: 404 },
    );
  }

  const seatSlug = ticket.passengers.map((p) => p.seatNumber).join("-") || "seats";
  const pdfBytes = await generateTicketPdf(ticket);
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ajinkya-ticket-seats-${seatSlug}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}

