"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  Smartphone,
  Users,
} from "lucide-react";
import { broadcastBusDispatchAction } from "@/actions/admin";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildPersonalizedDispatchMessage,
  parseBoardingStopTiming,
  type DispatchBookingRecipient,
} from "@/lib/notifications/bus-dispatch";
import { formatIstDate } from "@/lib/time";
import { cn } from "@/lib/utils";

export interface DispatchChannelStatus {
  emailReady: boolean;
  whatsappApiReady: boolean;
  smsGatewayReady: boolean;
}

export interface BusDispatchTripInfo {
  tripId: string;
  routeName: string;
  routeCode: string;
  vehicleName?: string;
  departureTimeIso: string;
}

interface BusDispatchDrawerProps {
  open: boolean;
  onClose: () => void;
  trip: BusDispatchTripInfo | null;
  recipients: DispatchBookingRecipient[];
  loadingRecipients?: boolean;
  channelStatus?: DispatchChannelStatus;
}

const QUICK_NOTES = [
  "Please report 15 mins before your pickup time and carry original Aadhaar / Govt Photo ID.",
  "Bus is running 15 mins behind schedule. Revised pickup time is shown above.",
  "Morning tea & breakfast will be served en route after Kalamboli.",
] as const;

const TIMING_SHIFT_PRESETS = [
  { label: "On time", value: 0 },
  { label: "-15 min", value: -15 },
  { label: "-10 min", value: -10 },
  { label: "+10 min", value: 10 },
  { label: "+15 min", value: 15 },
  { label: "+30 min", value: 30 },
] as const;

export function BusDispatchDrawer({
  open,
  onClose,
  trip,
  recipients,
  loadingRecipients = false,
  channelStatus = {
    emailReady: true,
    whatsappApiReady: false,
    smsGatewayReady: false,
  },
}: BusDispatchDrawerProps) {
  const router = useRouter();
  const [busNumber, setBusNumber] = React.useState("");
  const [driverName, setDriverName] = React.useState("");
  const [driverPhone, setDriverPhone] = React.useState("");
  const [tourManagerName, setTourManagerName] = React.useState("");
  const [tourManagerPhone, setTourManagerPhone] = React.useState("");
  const [timingShiftMinutes, setTimingShiftMinutes] = React.useState(0);
  const [customMessage, setCustomMessage] = React.useState<string>(
    QUICK_NOTES[0],
  );
  const [sendEmail, setSendEmail] = React.useState(true);
  const [sendWhatsappApi, setSendWhatsappApi] = React.useState(
    channelStatus.whatsappApiReady,
  );
  const [sendSmsGateway, setSendSmsGateway] = React.useState(
    channelStatus.smsGatewayReady,
  );
  const [previewBookingId, setPreviewBookingId] = React.useState<string>("");
  const [waSentIds, setWaSentIds] = React.useState<Set<string>>(() => new Set());
  const [smsSentIds, setSmsSentIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  // Reset per-trip tracking state when switching buses
  React.useEffect(() => {
    setFeedback(null);
    setWaSentIds(new Set());
    setSmsSentIds(new Set());
    setPreviewBookingId(recipients[0]?.bookingId ?? "");
  }, [trip?.tripId, recipients]);

  React.useEffect(() => {
    setSendWhatsappApi(channelStatus.whatsappApiReady);
    setSendSmsGateway(channelStatus.smsGatewayReady);
  }, [channelStatus.whatsappApiReady, channelStatus.smsGatewayReady]);

  const dispatchDetails = React.useMemo(
    () => ({
      busNumber,
      driverName,
      driverPhone,
      tourManagerName,
      tourManagerPhone,
      timingShiftMinutes,
      customMessage,
    }),
    [
      busNumber,
      driverName,
      driverPhone,
      tourManagerName,
      tourManagerPhone,
      timingShiftMinutes,
      customMessage,
    ],
  );

  const personalizedRows = React.useMemo(() => {
    return recipients.map((r) => ({
      recipient: r,
      message: buildPersonalizedDispatchMessage(r, dispatchDetails),
    }));
  }, [recipients, dispatchDetails]);

  const pickupBreakdown = React.useMemo(() => {
    const grouped = new Map<
      string,
      { stopName: string; timingLabel: string | null; count: number; seats: number }
    >();
    for (const item of personalizedRows) {
      const key = `${item.message.stopName}__${item.message.adjustedTimingLabel ?? ""}`;
      const prev = grouped.get(key) ?? {
        stopName: item.message.stopName,
        timingLabel: item.message.adjustedTimingLabel,
        count: 0,
        seats: 0,
      };
      prev.count += 1;
      prev.seats += item.recipient.passengerCount;
      grouped.set(key, prev);
    }
    return Array.from(grouped.values());
  }, [personalizedRows]);

  const activePreview =
    personalizedRows.find((r) => r.recipient.bookingId === previewBookingId) ??
    personalizedRows[0] ??
    null;

  function handleAutoBroadcast(e: React.FormEvent) {
    e.preventDefault();
    if (!trip) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await broadcastBusDispatchAction({
        tripId: trip.tripId,
        busNumber,
        driverName,
        driverPhone,
        tourManagerName,
        tourManagerPhone,
        timingShiftMinutes,
        customMessage,
        sendEmail,
        sendWhatsappApi,
        sendSmsGateway,
      });

      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
        return;
      }

      const parts: string[] = [];
      if (res.queuedEmails > 0) parts.push(`${res.queuedEmails} email(s)`);
      if (res.queuedWhatsapp > 0)
        parts.push(`${res.queuedWhatsapp} WhatsApp API msg(s)`);
      if (res.queuedSms > 0) parts.push(`${res.queuedSms} SMS gateway msg(s)`);

      setFeedback({
        type: "ok",
        text: `Personalized broadcast queued for ${res.recipientCount} booking(s): ${parts.join(", ")}. Delivered immediately: ${res.sentNow}${res.failedNow > 0 ? ` (${res.failedNow} scheduled for retry in Outbox)` : ""}.`,
      });
      router.refresh();
    });
  }

  function handleCopy(id: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    }
  }

  function markWaSent(bookingId: string) {
    setWaSentIds((prev) => {
      const next = new Set(prev);
      next.add(bookingId);
      return next;
    });
  }

  function markSmsSent(bookingId: string) {
    setSmsSentIds((prev) => {
      const next = new Set(prev);
      next.add(bookingId);
      return next;
    });
  }

  const totalSeatsCount = recipients.reduce(
    (sum, r) => sum + r.passengerCount,
    0,
  );

  return (
    <Drawer
      open={open && Boolean(trip)}
      onClose={onClose}
      size="xl"
      title={
        trip
          ? `Broadcast Bus Details · ${trip.routeName}`
          : "Broadcast Bus Details"
      }
      subtitle={
        trip
          ? `${formatIstDate(trip.departureTimeIso)} · ${recipients.length} confirmed booking(s) (${totalSeatsCount} seats) — each passenger gets their own pickup point & timing.`
          : undefined
      }
    >
      {trip ? (
        <div className="space-y-5">
          {feedback ? (
            <div
              className={cn(
                "flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium",
                feedback.type === "ok"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300",
              )}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          ) : null}

          {loadingRecipients ? (
            <div className="rounded-lg border border-border bg-surface p-6 text-center text-sm text-muted-foreground">
              Loading confirmed bookings and pickup timings...
            </div>
          ) : recipients.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface p-6 text-center text-sm text-muted-foreground">
              No confirmed bookings on this departure yet. Once passengers book
              seats on this bus, their pickup points and contact details will
              appear here automatically.
            </div>
          ) : (
            <>
              {/* Pickup Point Cluster Summary */}
              <div className="rounded-lg border border-border bg-surface p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                    <MapPin className="h-3.5 w-3.5 text-[#9A0606]" />
                    <span>
                      Pickup Clusters on This Bus ({pickupBreakdown.length}{" "}
                      stops)
                    </span>
                  </p>
                  <span className="text-xs font-semibold text-muted-foreground">
                    {recipients.length} primary contacts · {totalSeatsCount}{" "}
                    seats
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {pickupBreakdown.map((stop) => (
                    <span
                      key={`${stop.stopName}-${stop.timingLabel ?? ""}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground"
                    >
                      <span className="font-semibold">{stop.stopName}</span>
                      {stop.timingLabel ? (
                        <span className="font-mono text-[#9A0606]">
                          {stop.timingLabel}
                        </span>
                      ) : null}
                      <span className="rounded bg-surface-raised px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                        {stop.count} bkg · {stop.seats} st
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Step 1: Bus & Crew Details Form */}
              <form
                onSubmit={handleAutoBroadcast}
                className="space-y-4 rounded-lg border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-foreground">
                    1. Enter Bus &amp; Crew Details (Shared for This Bus)
                  </h4>
                  <Badge tone="amber">Pickup &amp; Time Auto-Personalized</Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Allocated Bus Number
                    </label>
                    <Input
                      value={busNumber}
                      onChange={(e) => setBusNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. MH-04-FK-4512"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Pickup Timing Adjustment (minutes)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {TIMING_SHIFT_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setTimingShiftMinutes(preset.value)}
                          className={cn(
                            "cursor-pointer rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors",
                            timingShiftMinutes === preset.value
                              ? "border-[#9A0606] bg-[#9A0606] text-white"
                              : "border-border bg-background text-foreground hover:bg-surface-raised",
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Driver Name
                    </label>
                    <Input
                      value={driverName}
                      onChange={(e) => setDriverName(e.target.value)}
                      placeholder="e.g. Suresh Patil"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Driver Phone
                    </label>
                    <Input
                      value={driverPhone}
                      onChange={(e) => setDriverPhone(e.target.value)}
                      placeholder="e.g. 98201 XXXXX"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Tour Manager Name
                    </label>
                    <Input
                      value={tourManagerName}
                      onChange={(e) => setTourManagerName(e.target.value)}
                      placeholder="e.g. Ramesh Kulkarni"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-foreground">
                      Tour Manager Phone
                    </label>
                    <Input
                      value={tourManagerPhone}
                      onChange={(e) => setTourManagerPhone(e.target.value)}
                      placeholder="e.g. 98202 XXXXX"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-foreground">
                      Broadcast Note / Instructions
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {QUICK_NOTES.map((note, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCustomMessage(note)}
                          className="cursor-pointer rounded border border-border bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                        >
                          Preset {idx + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Instructions sent to every passenger along with their pickup stop & time..."
                    className="w-full rounded-md border border-border bg-background p-2.5 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A0606]"
                  />
                </div>

                {/* Live Personalized Message Preview */}
                {activePreview ? (
                  <div className="rounded-lg border border-border bg-background p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                      <p className="text-xs font-bold text-foreground">
                        Live Preview (Per-Passenger Personalization)
                      </p>
                      <select
                        aria-label="Preview passenger message"
                        value={activePreview.recipient.bookingId}
                        onChange={(e) => setPreviewBookingId(e.target.value)}
                        className="h-8 max-w-[260px] rounded border border-border bg-surface px-2 text-xs font-medium text-foreground"
                      >
                        {personalizedRows.map(({ recipient, message }) => (
                          <option
                            key={recipient.bookingId}
                            value={recipient.bookingId}
                          >
                            {recipient.customerName} — {message.stopName}
                            {message.adjustedTimingLabel
                              ? ` (${message.adjustedTimingLabel})`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                    <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-foreground/90">
                      {activePreview.message.whatsappText}
                    </pre>
                  </div>
                ) : null}

                {/* Step 2: 1-Click Automated Broadcast Channels */}
                <div className="space-y-2.5 border-t border-border pt-3">
                  <p className="text-xs font-bold text-foreground">
                    2. Automated Broadcast Channels (1-Click to All{" "}
                    {recipients.length} Bookings)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-border bg-background p-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={sendEmail}
                        onChange={(e) => setSendEmail(e.target.checked)}
                        className="mt-0.5 accent-[#9A0606]"
                      />
                      <div>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <Mail className="h-3.5 w-3.5" />
                          Email (SMTP)
                        </span>
                        <span className="block text-[11px] text-emerald-600 dark:text-emerald-400">
                          {channelStatus.emailReady
                            ? "Live · ₹0 Free"
                            : "Check SMTP env"}
                        </span>
                      </div>
                    </label>

                    <label
                      className={cn(
                        "flex items-start gap-2 rounded-lg border border-border bg-background p-2.5 text-xs",
                        channelStatus.whatsappApiReady
                          ? "cursor-pointer"
                          : "cursor-not-allowed opacity-70",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={sendWhatsappApi}
                        disabled={!channelStatus.whatsappApiReady}
                        onChange={(e) => setSendWhatsappApi(e.target.checked)}
                        className="mt-0.5 accent-[#9A0606]"
                      />
                      <div>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp API
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {channelStatus.whatsappApiReady
                            ? "Meta Cloud Active"
                            : "Use ₹0 sheet below"}
                        </span>
                      </div>
                    </label>

                    <label
                      className={cn(
                        "flex items-start gap-2 rounded-lg border border-border bg-background p-2.5 text-xs",
                        channelStatus.smsGatewayReady
                          ? "cursor-pointer"
                          : "cursor-not-allowed opacity-70",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={sendSmsGateway}
                        disabled={!channelStatus.smsGatewayReady}
                        onChange={(e) => setSendSmsGateway(e.target.checked)}
                        className="mt-0.5 accent-[#9A0606]"
                      />
                      <div>
                        <span className="flex items-center gap-1 font-semibold text-foreground">
                          <Smartphone className="h-3.5 w-3.5" />
                          SMS Gateway
                        </span>
                        <span className="block text-[11px] text-muted-foreground">
                          {channelStatus.smsGatewayReady
                            ? "Gateway Active"
                            : "Use ₹0 SMS below"}
                        </span>
                      </div>
                    </label>
                  </div>

                  <Button
                    type="submit"
                    disabled={
                      isPending ||
                      (!sendEmail && !sendWhatsappApi && !sendSmsGateway)
                    }
                    className="w-full bg-[#9A0606] text-white hover:bg-[#7D0505]"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {isPending
                        ? "Sending personalized broadcast..."
                        : `Send Automated Broadcast to All ${recipients.length} Booking(s)`}
                    </span>
                  </Button>
                </div>
              </form>

              {/* Step 3: ₹0 1-Click Personalized WhatsApp & Mobile SMS Dispatch Sheet */}
              <div className="space-y-3 rounded-lg border border-emerald-600/30 bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      <span>
                        3. Free ₹0 1-Click WhatsApp &amp; SMS Dispatch Sheet
                      </span>
                    </h4>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Click WhatsApp on each row — opens WhatsApp Web/App with
                      that passenger&apos;s exact pickup point, timing, seats &amp;
                      bus number pre-typed. Just press Enter!
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Badge tone="emerald">
                      WA Sent: {waSentIds.size}/{recipients.length}
                    </Badge>
                    {waSentIds.size > 0 || smsSentIds.size > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setWaSentIds(new Set());
                          setSmsSentIds(new Set());
                        }}
                        className="cursor-pointer text-xs font-medium text-muted-foreground underline hover:text-foreground"
                      >
                        Reset ticks
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {personalizedRows.map(({ recipient, message }) => {
                    const waDone = waSentIds.has(recipient.bookingId);
                    const smsDone = smsSentIds.has(recipient.bookingId);
                    const isCopied = copiedId === recipient.bookingId;
                    const parsedRaw = parseBoardingStopTiming(
                      recipient.boardingStopName,
                    );

                    return (
                      <div
                        key={recipient.bookingId}
                        className={cn(
                          "flex flex-col gap-2.5 rounded-lg border p-3 transition-colors sm:flex-row sm:items-center sm:justify-between",
                          waDone
                            ? "border-emerald-500/40 bg-emerald-500/5"
                            : "border-border bg-background",
                        )}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-foreground">
                              {recipient.customerName}
                            </p>
                            <span className="inline-flex items-center gap-1 rounded bg-surface-raised px-1.5 py-0.5 text-[11px] font-semibold text-foreground">
                              <Users className="h-3 w-3" />
                              Seats:{" "}
                              {recipient.seats.length > 0
                                ? recipient.seats.join(", ")
                                : recipient.passengerCount}
                            </span>
                            {waDone ? (
                              <Badge tone="emerald">WA Sent ✓</Badge>
                            ) : null}
                          </div>
                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground">
                              {message.stopName || parsedRaw.stopName}
                            </span>
                            {message.adjustedTimingLabel ? (
                              <span className="inline-flex items-center gap-0.5 font-mono font-bold text-[#9A0606]">
                                <Clock className="h-3 w-3" />
                                {message.adjustedTimingLabel}
                              </span>
                            ) : null}
                            <span>·</span>
                            <span className="font-mono">
                              {recipient.customerPhone}
                            </span>
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <a
                            href={message.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => markWaSent(recipient.bookingId)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                              waDone
                                ? "border border-emerald-600/40 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-emerald-600 text-white hover:bg-emerald-700",
                            )}
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>{waDone ? "Resend WA" : "WhatsApp"}</span>
                          </a>

                          <a
                            href={message.smsUrl}
                            onClick={() => markSmsSent(recipient.bookingId)}
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                              smsDone
                                ? "border-sky-600/40 bg-sky-600/15 text-sky-700 dark:text-sky-300"
                                : "border-border bg-surface text-foreground hover:bg-surface-raised",
                            )}
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                            <span>{smsDone ? "SMS ✓" : "SMS"}</span>
                          </a>

                          <button
                            type="button"
                            onClick={() =>
                              handleCopy(
                                recipient.bookingId,
                                message.whatsappText,
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border bg-surface px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                            title="Copy personalized message"
                          >
                            {isCopied ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{isCopied ? "Copied" : "Copy"}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}
