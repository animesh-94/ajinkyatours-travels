import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { generateTicketPdf } from "@/lib/booking/pdf";
import { getBookingTicket } from "@/lib/booking/queries";
import { trackBookingInputSchema } from "@/lib/validation/booking";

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

