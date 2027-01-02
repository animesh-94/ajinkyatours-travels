"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import {
  requestCancelOtpAction,
  trackBookingAction,
  verifyAndCancelGuestBookingAction,
} from "@/actions/booking";
import { SITE_CONFIG } from "@/config/site";
import { calculateCancellationQuote } from "@/lib/booking/cancellation-policy";
import type { BookingTicketView } from "@/lib/booking/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export function ManageBookingClient({
  initialPnr = "",
  initialPhone = "",
}: {
  initialPnr?: string;
  initialPhone?: string;
}) {
  const [pnr, setPnr] = React.useState(initialPnr);
  const [phone, setPhone] = React.useState(initialPhone);
  const [ticket, setTicket] = React.useState<BookingTicketView | null>(null);
  const [lookupError, setLookupError] = React.useState<string | null>(null);

  // Cancellation OTP flow state
  const [cancelReason, setCancelReason] = React.useState("");
  const [challengeToken, setChallengeToken] = React.useState<string | null>(
    null,
  );
  const [maskedEmail, setMaskedEmail] = React.useState<string | null>(null);
  const [otp, setOtp] = React.useState("");
  const [cancelError, setCancelError] = React.useState<string | null>(null);
  const [cancelSuccess, setCancelSuccess] = React.useState<{
    refundAmountPaise: number;
  } | null>(null);

  const [isPending, startTransition] = React.useTransition();

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setLookupError(null);
    setCancelError(null);
    setCancelSuccess(null);
    setChallengeToken(null);
    setMaskedEmail(null);
    setOtp("");

    startTransition(async () => {
      const res = await trackBookingAction({ pnr, phone });
      if (!res.ok) {
        setTicket(null);
        setLookupError(res.message);
      } else {
        setTicket(res.ticket);
      }
    });
  }

  function handleSendOtp() {
    if (!ticket) return;
    setCancelError(null);
    startTransition(async () => {
      const res = await requestCancelOtpAction({
        pnr: ticket.pnr,
        phone,
      });
      if (!res.ok) {
        setCancelError(res.message);
      } else {
        setChallengeToken(res.challengeToken);
        setMaskedEmail(res.maskedEmail);
        setOtp("");
      }
    });
  }

  function handleVerifyAndCancel(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket || !challengeToken) return;
    setCancelError(null);

    startTransition(async () => {
      const res = await verifyAndCancelGuestBookingAction({
        pnr: ticket.pnr,
        phone,
        otp,
        challengeToken,
        reason: cancelReason,
      });
      if (!res.ok) {
        setCancelError(res.message);
      } else {
        setCancelSuccess({ refundAmountPaise: res.refundAmountPaise });
        setChallengeToken(null);
        // Refresh ticket state
        const refreshed = await trackBookingAction({ pnr: ticket.pnr, phone });
        if (refreshed.ok) {
          setTicket(refreshed.ticket);
        }
      }
    });
  }

  const quote = React.useMemo(() => {
    if (!ticket) return null;
    return calculateCancellationQuote({
      departureTime: ticket.departureTimeIso,
      totalPaidPaise: ticket.totalAmountPaise,
    });
  }, [ticket]);

  return (
    <div className="space-y-6">
      {/* Step 1: Lookup Booking */}
      <section className="rounded-xl border border-zinc-300 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A0606]">
          <Ticket className="h-4 w-4" aria-hidden="true" />
          <span>Step 1 · Locate Your Booking</span>
        </div>
        <h2 className="mt-1 text-lg font-bold text-zinc-950">
          Enter Booking Reference &amp; WhatsApp Number
        </h2>
        <p className="mt-1 text-sm text-zinc-700">
          Download your e-ticket PDF or cancel online with instant 6-digit email
          OTP verification and automated Razorpay refund.
        </p>

        <form
          onSubmit={handleLookup}
          className="mt-4 grid gap-3 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label
              htmlFor="manage-booking-ref"
              className="mb-1 block text-xs font-bold text-zinc-900"
            >
              Booking Reference (from ticket email)
            </label>
            <input
              id="manage-booking-ref"
              type="text"
              required
              value={pnr}
              onChange={(e) => setPnr(e.target.value.toUpperCase())}
              placeholder="e.g. AT261229C219AC"
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm font-semibold uppercase text-zinc-950 placeholder:font-sans placeholder:font-normal placeholder:text-zinc-400 focus:border-[#9A0606] focus:outline-none focus:ring-2 focus:ring-[#9A0606]/20"
            />
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="manage-booking-phone"
              className="mb-1 block text-xs font-bold text-zinc-900"
            >
              10-Digit WhatsApp Number
            </label>
            <input
              id="manage-booking-phone"
              type="tel"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="98XXXXXXXX"
              className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 font-mono text-sm font-semibold text-zinc-950 placeholder:font-sans placeholder:font-normal placeholder:text-zinc-400 focus:border-[#9A0606] focus:outline-none focus:ring-2 focus:ring-[#9A0606]/20"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#9A0606] px-4 text-sm font-bold text-white transition-colors hover:bg-[#7D0505] disabled:opacity-60"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{isPending ? "Searching..." : "Find Booking"}</span>
            </button>
          </div>
        </form>

        {lookupError ? (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            <span>{lookupError}</span>
          </div>
        ) : null}
      </section>

      {/* Step 2: Ticket Summary + Self-Service OTP Cancellation */}
      {ticket ? (
        <div className="space-y-6">
          {cancelSuccess ? (
            <div className="rounded-xl border-2 border-emerald-500/50 bg-emerald-50 p-5 text-emerald-950">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                <div className="space-y-1">
                  <h3 className="text-base font-bold">
                    Booking Cancelled &amp; Refund Initiated
                  </h3>
                  <p className="text-sm leading-relaxed">
                    Your seats have been released and an automatic Razorpay
                    refund of{" "}
                    <strong>
                      {formatInrFromPaise(cancelSuccess.refundAmountPaise)}
                    </strong>{" "}
                    (80% of fare after 20% cancellation charge) has been
                    triggered back to your original payment method. Please allow
                    5–7 business days for bank credit. A confirmation email has
                    been sent to your inbox.
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          <section className="rounded-xl border border-zinc-300 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {ticket.vehicleName}
                </p>
                <h3 className="mt-0.5 text-xl font-bold text-zinc-950">
                  {ticket.routeNameEn}
                </h3>
                <p className="mt-1 text-sm font-semibold text-zinc-700">
                  Departure: {formatIstDateTime(ticket.departureTimeIso)}
                </p>
              </div>
              <span
                className={
                  ticket.status === "CONFIRMED"
                    ? "rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-emerald-900"
                    : "rounded-full bg-rose-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-rose-900"
                }
              >
                {ticket.status.replace(/_/g, " ")}
              </span>
            </div>

            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  Primary Passenger
                </dt>
                <dd className="mt-0.5 font-bold text-zinc-950">
                  {ticket.customerName}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  Booked Seats
                </dt>
                <dd className="mt-0.5 font-bold text-zinc-950">
                  {ticket.passengers.map((p) => p.seatNumber).join(", ") ||
                    "Confirmed"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  Total Paid
                </dt>
                <dd className="mt-0.5 font-bold tabular-nums text-zinc-950">
                  {formatInrFromPaise(ticket.totalAmountPaise)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  Boarding Point
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-900">
                  {ticket.boardingPoint}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  Dropping Point
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-900">
                  {ticket.droppingPoint}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-zinc-500">
                  WhatsApp Contact
                </dt>
                <dd className="mt-0.5 font-mono font-semibold text-zinc-900">
                  {ticket.customerPhone}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-2.5 border-t border-zinc-200 pt-4">
              <Link
                href={`/ticket/${ticket.pnr}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-xs font-bold text-zinc-900 no-underline hover:bg-zinc-100"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>View E-Ticket</span>
              </Link>
              <a
                href={`/api/tickets/${ticket.pnr}/pdf?phone=${encodeURIComponent(phone)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-50 px-3.5 py-2 text-xs font-bold text-zinc-900 no-underline hover:bg-zinc-100"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Ticket PDF</span>
              </a>
            </div>
          </section>

          {/* Self-Service Cancellation & Auto Refund Box */}
          {ticket.status === "CONFIRMED" && quote ? (
            <section className="rounded-xl border border-zinc-300 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#9A0606]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Step 2 · Online Cancellation &amp; Automated Refund</span>
              </div>

              {quote.isWithinCutoff ? (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                  <p className="font-bold">
                    Within {quote.cutoffHours} hours of departure — Non-Refundable
                  </p>
                  <p className="mt-1 leading-relaxed">
                    As per Ajinkya Tours cancellation policy, bookings within{" "}
                    {quote.cutoffHours} hours of departure are non-refundable
                    and cannot be cancelled online. For emergencies or special
                    assistance, call our Dadar desk at{" "}
                    <a
                      href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                      className="font-bold underline"
                    >
                      {SITE_CONFIG.supportPhone}
                    </a>
                    .
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  <div className="grid gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs font-semibold text-zinc-500">
                        Total Paid
                      </p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-zinc-950">
                        {formatInrFromPaise(ticket.totalAmountPaise)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-500">
                        Cancellation Charge ({quote.feePct}%)
                      </p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-700">
                        − {formatInrFromPaise(quote.feePaise)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-zinc-500">
                        Auto Razorpay Refund ({quote.refundPct}%)
                      </p>
                      <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-700">
                        {formatInrFromPaise(quote.refundPaise)}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-600">
                    Your departure is{" "}
                    <strong>
                      {Math.floor(quote.hoursUntilDeparture)} hours away
                    </strong>{" "}
                    (&gt;72 hours). To verify ownership without a login password,
                    we email a <strong>6-digit OTP</strong> to the email address
                    used at booking. Once verified, your seats are released and{" "}
                    <strong>{formatInrFromPaise(quote.refundPaise)}</strong> is
                    automatically refunded via Razorpay (5–7 business days).
                  </p>

                  {cancelError ? (
                    <div className="flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-900">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                      <span>{cancelError}</span>
                    </div>
                  ) : null}

                  {!challengeToken ? (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="cancel-reason-input"
                          className="mb-1 block text-xs font-bold text-zinc-900"
                        >
                          Reason for Cancellation (optional)
                        </label>
                        <input
                          id="cancel-reason-input"
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="e.g. Change of travel plans"
                          className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-zinc-950 focus:border-[#9A0606] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={handleSendOtp}
                        className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#9A0606] px-5 text-sm font-bold text-white transition-colors hover:bg-[#7D0505] disabled:opacity-60"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isPending
                            ? "Sending 6-digit OTP..."
                            : "Send 6-Digit Verification OTP to My Email"}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleVerifyAndCancel}
                      className="space-y-3 rounded-lg border border-[#9A0606]/30 bg-red-50/40 p-4"
                    >
                      <p className="text-sm font-semibold text-zinc-900">
                        We emailed a 6-digit verification code to{" "}
                        <strong className="font-mono text-[#9A0606]">
                          {maskedEmail}
                        </strong>{" "}
                        (valid for 5 minutes). Check your Spam folder if you
                        don&apos;t see it within 30 seconds.
                      </p>

                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                        <div className="sm:w-56">
                          <label
                            htmlFor="cancel-otp-input"
                            className="mb-1 block text-xs font-bold text-zinc-900"
                          >
                            Enter 6-Digit Email OTP
                          </label>
                          <input
                            id="cancel-otp-input"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={otp}
                            onChange={(e) =>
                              setOtp(e.target.value.replace(/\D/g, ""))
                            }
                            placeholder="123456"
                            className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3.5 text-center font-mono text-lg font-bold tracking-[0.3em] text-zinc-950 focus:border-[#9A0606] focus:outline-none"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isPending || otp.length !== 6}
                          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#9A0606] px-5 text-sm font-bold text-white transition-colors hover:bg-[#7D0505] disabled:opacity-60"
                        >
                          <span>
                            {isPending
                              ? "Verifying & Refunding..."
                              : `Verify OTP & Refund ${formatInrFromPaise(quote.refundPaise)}`}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          disabled={isPending}
                          onClick={handleSendOtp}
                          className="inline-flex h-11 cursor-pointer items-center justify-center rounded-lg border border-zinc-300 bg-white px-3.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60"
                        >
                          Resend OTP
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </section>
          ) : null}
        </div>
      ) : null}

      {/* Helpline Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-5 py-4 text-sm text-zinc-700">
        <p className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-[#9A0606]" aria-hidden="true" />
          <span>
            Need help with date rescheduling or group bookings? Call{" "}
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="font-bold text-zinc-950 underline"
            >
              {SITE_CONFIG.supportPhone}
            </a>
          </span>
        </p>
        <Link
          href="/cancellation-policy"
          className="font-bold text-[#9A0606] underline"
        >
          Read Full Cancellation Policy
        </Link>
      </div>
    </div>
  );
}
