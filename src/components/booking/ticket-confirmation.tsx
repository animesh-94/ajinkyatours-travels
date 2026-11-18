"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "@/components/layout/locale-provider";
import { YatraRouteSpine } from "@/components/shared/yatra-route-spine";
import { Badge } from "@/components/ui/badge";
import { SITE_CONFIG } from "@/config/site";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import { formatMessage } from "@/i18n";
import type { BookingTicketView } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

function toIcsTimestamp(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function buildIcsHref(ticket: BookingTicketView): string {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ajinkya Tour & Travels//Ashtavinayak Yatra//EN",
    "BEGIN:VEVENT",
    `UID:${ticket.pnr}@ajinkyatours.in`,
    `DTSTART:${toIcsTimestamp(ticket.departureTimeIso)}`,
    `DTEND:${toIcsTimestamp(ticket.arrivalTimeIso)}`,
    `SUMMARY:${ticket.routeNameEn} (PNR ${ticket.pnr})`,
    `LOCATION:${ticket.boardingPoint}`,
    `DESCRIPTION:Seats: ${ticket.passengers.map((p) => p.seatNumber).join(", ")}. Helpline: ${SITE_CONFIG.supportPhone}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}

export function TicketConfirmation({ ticket }: { ticket: BookingTicketView }) {
  const { locale, messages } = useLocale();
  const reducedMotion = useReducedMotion();
  const routeName = locale === "mr" ? ticket.routeNameMr : ticket.routeNameEn;
  const isAutoRefunded = ticket.status === "FAILED_EXPIRED_AUTO_REFUND";
  const pdfHref = `/api/tickets/${encodeURIComponent(ticket.pnr)}/pdf?phone=${encodeURIComponent(ticket.customerPhone)}`;

  const whatsappText = encodeURIComponent(
    `${SITE_CONFIG.brandName} Ticket\nPNR: ${ticket.pnr}\nRoute: ${ticket.routeNameEn}\nDeparts: ${formatIstDateTime(ticket.departureTimeIso)}\nBoarding: ${ticket.boardingPoint}\nSeats: ${ticket.passengers.map((p) => p.seatNumber).join(", ")}`,
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;
  const calendarHref = buildIcsHref(ticket);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center gap-4 rounded-md border border-border bg-surface p-5">
        <svg
          width="44"
          height="44"
          viewBox="0 0 44 44"
          fill="none"
          aria-hidden="true"
          className="shrink-0"
        >
          <circle
            cx="22"
            cy="22"
            r="20"
            stroke={isAutoRefunded ? "var(--warning)" : "var(--primary)"}
            strokeWidth="2"
          />
          <motion.path
            d={
              isAutoRefunded
                ? "M15 15L29 29M29 15L15 29"
                : "M13 22.5L19 28.5L31 16.5"
            }
            stroke={isAutoRefunded ? "var(--warning)" : "var(--primary)"}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.6, ease: "easeOut" }}
          />
        </svg>

        <div>
          <h1 className="text-xl font-bold text-foreground">
            {isAutoRefunded
              ? messages.ticket.autoRefundTitle
              : messages.ticket.confirmedTitle}
          </h1>
          <p className="mt-1 text-base text-text-secondary">
            {isAutoRefunded
              ? messages.ticket.autoRefundBody
              : formatMessage(messages.ticket.emailSentNote, {
                  email: ticket.customerEmail,
                })}
          </p>
        </div>
      </div>

      <motion.article
        initial={reducedMotion ? { opacity: 0 } : { y: 8, opacity: 0 }}
        animate={reducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="space-y-5 rounded-md border border-border bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-accent-gold/60 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {messages.ticket.pnrLabel}
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {ticket.pnr}
            </p>
          </div>
          <Badge tone={ticket.status === "CONFIRMED" ? "emerald" : "amber"}>
            {ticket.status}
          </Badge>
        </div>

        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-semibold text-foreground">
            {routeName}
          </h2>
          <p className="text-sm tabular-nums text-muted-foreground">
            {ticket.vehicleName} ({ticket.vehicleRegistration}, {ticket.acType})
          </p>
        </div>

        <div className="grid gap-3 rounded-sm border border-border bg-surface-raised p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-muted-foreground">Departure</p>
            <p className="font-semibold tabular-nums text-foreground">
              {formatIstDateTime(ticket.departureTimeIso)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Arrival</p>
            <p className="font-semibold tabular-nums text-foreground">
              {formatIstDateTime(ticket.arrivalTimeIso)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">{messages.trip.boarding}</p>
            <p className="font-semibold text-foreground">
              {ticket.boardingPoint}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">{messages.trip.dropping}</p>
            <p className="font-semibold text-foreground">
              {ticket.droppingPoint}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {messages.ticket.passengerManifest}
          </h3>
          <ul className="divide-y divide-border rounded-sm border border-border">
            {ticket.passengers.map((p) => (
              <li
                key={p.seatNumber}
                className="flex items-center justify-between px-3 py-2.5 text-base"
              >
                <span className="font-medium tabular-nums text-foreground">
                  Seat {p.seatNumber} — {p.passengerName}
                </span>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {p.passengerAge}y · {p.passengerGender}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-1 border-t border-border pt-4 text-base">
          <div className="flex justify-between text-text-secondary">
            <span>{messages.checkout.subtotal}</span>
            <span className="tabular-nums">
              {formatInrFromPaise(
                ticket.baseFareTotalPaise + ticket.pricingAdjustmentPaise,
              )}
            </span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>{messages.checkout.gst}</span>
            <span className="tabular-nums">
              {formatInrFromPaise(ticket.gstPaise)}
            </span>
          </div>
          <div className="flex justify-between font-bold text-foreground">
            <span>{messages.checkout.totalPayable}</span>
            <span className="tabular-nums">
              {formatInrFromPaise(ticket.totalAmountPaise)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-sm tabular-nums text-muted-foreground">
            Helpline: {SITE_CONFIG.supportPhone} · Emergency:{" "}
            {SITE_CONFIG.emergencyPhone}
          </p>

          <div className="flex flex-wrap gap-2">
            <a
              href={calendarHref}
              download={`yatra-${ticket.pnr}.ics`}
              className="inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground hover:bg-surface-raised"
            >
              {locale === "mr" ? "कॅलेंडरमध्ये जोडा" : "Add to calendar"}
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-foreground hover:bg-surface-raised"
            >
              {locale === "mr" ? "व्हाट्सअॅपवर शेअर करा" : "Share on WhatsApp"}
            </a>
            <a
              href={pdfHref}
              className="inline-flex min-h-[44px] items-center rounded-sm border border-primary bg-primary px-4 py-2 text-base font-semibold text-primary-foreground hover:bg-saffron-hover"
            >
              {messages.ticket.downloadPdf}
            </a>
          </div>
        </div>
      </motion.article>

      <YatraRouteSpine stops={ASHTAVINAYAK_SPINE_STOPS} compact />
    </div>
  );
}
