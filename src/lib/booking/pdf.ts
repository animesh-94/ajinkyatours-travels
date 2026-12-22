import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";
import type { BookingTicketView } from "./queries";

export async function generateTicketPdf(
  ticket: BookingTicketView,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595, 842]);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);

  let y = 790;
  const left = 48;

  page.drawText(SITE_CONFIG.brandName, {
    x: left,
    y,
    size: 20,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 20;
  page.drawText(SITE_CONFIG.taglineEn, {
    x: left,
    y,
    size: 10,
    font: fontRegular,
    color: rgb(0.3, 0.35, 0.42),
  });

  y -= 16;
  page.drawLine({
    start: { x: left, y },
    end: { x: 547, y },
    thickness: 1.5,
    color: rgb(0.83, 0.69, 0.22),
  });

  y -= 28;
  const seatList = ticket.passengers.map((p) => p.seatNumber).join(", ");
  page.drawText(`E-Ticket / Seat Confirmation — Seats: ${seatList}`, {
    x: left,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 18;
  page.drawText(`Status: ${ticket.status}`, {
    x: left,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.1, 0.45, 0.25),
  });

  const rows: [string, string][] = [
    ["Route", ticket.routeNameEn],
    ["Vehicle", `${ticket.vehicleName} (${ticket.vehicleRegistration}, ${ticket.acType})`],
    ["Departure", formatIstDateTime(ticket.departureTimeIso)],
    ["Arrival", formatIstDateTime(ticket.arrivalTimeIso)],
    ["Boarding Point", ticket.boardingPoint],
    ["Dropping Point", ticket.droppingPoint],
    ["Primary Contact", `${ticket.customerName} (${ticket.customerPhone})`],
    ["Email", ticket.customerEmail],
  ];

  y -= 26;
  for (const [label, value] of rows) {
    page.drawText(`${label}:`, {
      x: left,
      y,
      size: 10,
      font: fontBold,
      color: rgb(0.2, 0.24, 0.3),
    });
    page.drawText(value, {
      x: left + 125,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.06, 0.09, 0.16),
    });
    y -= 18;
  }

  y -= 14;
  page.drawText("Passenger & Seat Manifest", {
    x: left,
    y,
    size: 12,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 18;

  for (const pax of ticket.passengers) {
    page.drawText(
      `Seat ${pax.seatNumber} — ${pax.passengerName} (${pax.passengerAge} yrs, ${pax.passengerGender})`,
      {
        x: left + 8,
        y,
        size: 10,
        font: fontRegular,
        color: rgb(0.06, 0.09, 0.16),
      },
    );
    y -= 16;
  }

  y -= 16;
  page.drawLine({
    start: { x: left, y },
    end: { x: 547, y },
    thickness: 1,
    color: rgb(0.8, 0.82, 0.85),
  });

  y -= 20;
  const fareParts = [
    `Base Fare: ${formatInrFromPaise(ticket.baseFareTotalPaise)}`,
    ...(ticket.pricingAdjustmentPaise !== 0
      ? [`Adjustment: ${formatInrFromPaise(ticket.pricingAdjustmentPaise)}`]
      : []),
    ...(ticket.gstPaise > 0
      ? [`Tax: ${formatInrFromPaise(ticket.gstPaise)}`]
      : []),
  ];
  page.drawText(fareParts.join("   |   "), {
    x: left,
    y,
    size: 10,
    font: fontRegular,
    color: rgb(0.2, 0.24, 0.3),
  });
  y -= 20;
  page.drawText(
    `Total Amount Paid: ${formatInrFromPaise(ticket.totalAmountPaise)}`,
    {
      x: left,
      y,
      size: 13,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    },
  );

  y -= 36;
  page.drawText(
    `Helpline: ${SITE_CONFIG.supportPhone}   |   On-Route Emergency: ${SITE_CONFIG.emergencyPhone}`,
    {
      x: left,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.3, 0.35, 0.42),
    },
  );
  y -= 16;
  page.drawText(SITE_CONFIG.officeAddressEn, {
    x: left,
    y,
    size: 9,
    font: fontRegular,
    color: rgb(0.4, 0.45, 0.52),
  });

  return doc.save();
}

