"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Download,
  RotateCcw,
  Share2,
} from "lucide-react";
import { useLocale } from "@/components/layout/locale-provider";
import { PosReceiptPrinter } from "@/components/ui/pos-receipt-printer";
import { SITE_CONFIG } from "@/config/site";
import type { BookingTicketView } from "@/lib/booking/queries";
import { formatIstDateTime } from "@/lib/time";

function toIcsTimestamp(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

function buildIcsHref(ticket: BookingTicketView): string {
  const seatSummary = ticket.passengers.map((p) => p.seatNumber).join(", ");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ajinkya Tours//Mumbai Yatra//EN",
    "BEGIN:VEVENT",
    `UID:${ticket.pnr}@ajinkyatours.com`,
    `DTSTART:${toIcsTimestamp(ticket.departureTimeIso)}`,
    `DTEND:${toIcsTimestamp(ticket.arrivalTimeIso)}`,
    `SUMMARY:${ticket.routeNameEn} (Seats: ${seatSummary})`,
    `LOCATION:${ticket.boardingPoint}`,
    `DESCRIPTION:Booked Seats: ${seatSummary}. Helpline: ${SITE_CONFIG.supportPhone}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

export function TicketConfirmation({ ticket }: { ticket: BookingTicketView }) {
  const { locale, messages } = useLocale();
  const [printTrigger, setPrintTrigger] = React.useState(0);

  const isMr = locale === "mr";
  const routeName = isMr ? ticket.routeNameMr : ticket.routeNameEn;
  const isAutoRefunded = ticket.status === "FAILED_EXPIRED_AUTO_REFUND";
  const pdfHref = `/api/tickets/${encodeURIComponent(ticket.pnr)}/pdf?phone=${encodeURIComponent(ticket.customerPhone)}`;

  const seatSummary = ticket.passengers.map((p) => p.seatNumber).join(", ");
  const whatsappText = encodeURIComponent(
    `${SITE_CONFIG.brandName} — Confirmed Booking\nBooked Seats: ${seatSummary}\nRoute: ${ticket.routeNameEn}\nDeparts: ${formatIstDateTime(ticket.departureTimeIso)}\nBoarding: ${ticket.boardingPoint}`,
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;
  const calendarHref = buildIcsHref(ticket);
  const seatFileSlug = ticket.passengers.map((p) => p.seatNumber).join("-");

  return (
    <div className="mx-auto flex w-full max-w-[440px] flex-col items-center">
      {/* Clean Single-Stage Confirmation Header */}
      <div className="mb-6 flex flex-col items-center text-center">
        <span
          className={
            isAutoRefunded
              ? "inline-flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700"
              : "inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm"
          }
        >
          <Check className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </span>

        <h1 className="mt-3 text-xl font-bold tracking-tight text-zinc-950">
          {isAutoRefunded
            ? messages.ticket.autoRefundTitle
            : isMr
              ? "पेमेंट यशस्वी झाले"
              : "Payment Successful"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {isAutoRefunded
            ? messages.ticket.autoRefundBody
            : `E-ticket sent to ${ticket.customerEmail}`}
        </p>
      </div>

      {/* The POS Card Machine & Thermal Receipt — Single Source of Truth */}
      <PosReceiptPrinter
        merchantName={SITE_CONFIG.brandName}
        merchantAddress={SITE_CONFIG.officeAddressEn}
        merchantPhone={SITE_CONFIG.supportPhone}
        merchantGst={SITE_CONFIG.gstNumber}
        pnr={ticket.pnr}
        status={ticket.status}
        routeName={routeName}
        vehicleSummary={`${ticket.vehicleName} · ${ticket.vehicleRegistration} (${ticket.acType})`}
        departureLabel={formatIstDateTime(ticket.departureTimeIso)}
        arrivalLabel={formatIstDateTime(ticket.arrivalTimeIso)}
        boardingPoint={ticket.boardingPoint}
        droppingPoint={ticket.droppingPoint}
        customerEmail={ticket.customerEmail}
        customerPhone={ticket.customerPhone}
        passengers={ticket.passengers}
        subtotalPaise={ticket.baseFareTotalPaise + ticket.pricingAdjustmentPaise}
        gstPaise={ticket.gstPaise}
        totalPaise={ticket.totalAmountPaise}
        printTrigger={printTrigger}
      />

      {/* Compact Balanced Action Dock directly beneath the receipt */}
      <div className="mt-3 w-full max-w-[388px] space-y-2.5">
        <a
          href={pdfHref}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#D84E55] px-5 text-sm font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[#C43C43]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>{messages.ticket.downloadPdf}</span>
        </a>

        <div className="grid grid-cols-3 gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 no-underline shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
          >
            <Share2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <a
            href={calendarHref}
            download={`yatra-seats-${seatFileSlug}.ics`}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 no-underline shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
          >
            <CalendarPlus
              className="h-3.5 w-3.5 text-[#D84E55]"
              aria-hidden="true"
            />
            <span>Calendar</span>
          </a>

          <button
            type="button"
            onClick={() => setPrintTrigger((n) => n + 1)}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-700 shadow-2xs transition-colors hover:border-zinc-300 hover:bg-zinc-50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
            <span>Reprint</span>
          </button>
        </div>
      </div>

      {/* Quiet Single-Line Help & Navigation Footer */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-zinc-500">
        <a
          href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
          className="font-medium tabular-nums text-zinc-600 no-underline hover:text-zinc-950"
        >
          Helpline: {SITE_CONFIG.supportPhone}
        </a>
        <span aria-hidden="true" className="text-zinc-300">
          ·
        </span>
        <Link
          href="/#mumbai-packages"
          className="inline-flex items-center gap-1 font-medium text-zinc-600 no-underline hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isMr ? "सर्व मार्ग" : "Back to routes"}</span>
        </Link>
      </div>
    </div>
  );
}
