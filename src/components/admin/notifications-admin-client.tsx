"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Megaphone } from "lucide-react";
import {
  dispatchOutboxNowAction,
  getTripDispatchRecipientsAction,
  sendTripAlertAction,
  updateAnnouncementAction,
} from "@/actions/admin";
import {
  BusDispatchDrawer,
  type BusDispatchTripInfo,
  type DispatchChannelStatus,
} from "@/components/admin/bus-dispatch-drawer";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { DispatchBookingRecipient } from "@/lib/notifications/bus-dispatch";
import { formatIstDateTime } from "@/lib/time";

export interface AdminOutboxRow {
  id: string;
  eventType: string;
  channel: "EMAIL" | "SMS" | "WHATSAPP";
  recipient: string;
  subject: string | null;
  status: "PENDING" | "PROCESSING" | "SENT" | "FAILED";
  attemptCount: number;
  lastError: string | null;
  sentAtIso: string | null;
  createdAtIso: string;
}

interface NotificationsAdminClientProps {
  initialAnnouncement: string;
  channelStatus?: DispatchChannelStatus;
  upcomingTrips: Array<{
    id: string;
    label: string;
    routeName: string;
    departureTimeIso: string;
  }>;
  outbox: AdminOutboxRow[];
}

function outboxTone(status: AdminOutboxRow["status"]) {
  switch (status) {
    case "SENT":
      return "emerald" as const;
    case "PENDING":
    case "PROCESSING":
      return "amber" as const;
    case "FAILED":
      return "rose" as const;
  }
}

export function NotificationsAdminClient({
  initialAnnouncement,
  channelStatus = {
    emailReady: true,
    whatsappApiReady: false,
    smsGatewayReady: false,
  },
  upcomingTrips,
  outbox,
}: NotificationsAdminClientProps) {
  const router = useRouter();
  const [announcement, setAnnouncement] = React.useState(initialAnnouncement);
  const [tripId, setTripId] = React.useState(upcomingTrips[0]?.id ?? "");
  const [channel, setChannel] = React.useState<"EMAIL" | "SMS" | "WHATSAPP">(
    "EMAIL",
  );
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const [dispatchTrip, setDispatchTrip] =
    React.useState<BusDispatchTripInfo | null>(null);
  const [dispatchRecipients, setDispatchRecipients] = React.useState<
    DispatchBookingRecipient[]
  >([]);
  const [loadingRecipients, setLoadingRecipients] = React.useState(false);

  async function handleOpenDispatchBroadcaster() {
    const selected = upcomingTrips.find((t) => t.id === tripId);
    if (!selected) return;
    setDispatchTrip({
      tripId: selected.id,
      routeName: selected.routeName,
      routeCode: selected.label.split(" — ")[0] ?? "YATRA",
      departureTimeIso: selected.departureTimeIso,
    });
    setLoadingRecipients(true);
    try {
      const res = await getTripDispatchRecipientsAction(selected.id);
      if (res.ok) {
        setDispatchRecipients(res.recipients);
      } else {
        setDispatchRecipients([]);
        setFeedback({ type: "err", text: res.error });
      }
    } finally {
      setLoadingRecipients(false);
    }
  }

  function handleSaveAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await updateAnnouncementAction({
        announcementText: announcement,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: res.announcementText
            ? "Public announcement notice updated."
            : "Public notice banner cleared.",
        });
        router.refresh();
      }
    });
  }

  function handleSendAlert(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await sendTripAlertAction({
        tripId,
        channel,
        subject,
        message,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Queued ${res.queuedCount} passenger alert(s) into notification outbox.`,
        });
        setSubject("");
        setMessage("");
        router.refresh();
      }
    });
  }

  function handleDispatchNow() {
    setFeedback(null);
    startTransition(async () => {
      const res = await dispatchOutboxNowAction();
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Dispatched batch: ${res.sent} sent, ${res.failed} failed out of ${res.processed}.`,
        });
        router.refresh();
      }
    });
  }

  const columns: DataTableColumn<AdminOutboxRow>[] = [
    {
      key: "event",
      header: "Event & Recipient",
      render: (r) => (
        <div>
          <p className="text-xs font-semibold text-foreground">{r.eventType}</p>
          <p className="text-xs text-muted-foreground">
            {r.channel} · {r.recipient}
          </p>
        </div>
      ),
    },
    {
      key: "subject",
      header: "Subject / Error",
      render: (r) => (
        <div className="text-xs">
          <p className="text-foreground">{r.subject ?? "—"}</p>
          {r.lastError ? (
            <p className="text-danger">{r.lastError}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={outboxTone(r.status)}>
          {r.status} ({r.attemptCount})
        </Badge>
      ),
    },
    {
      key: "when",
      header: "Queued (IST)",
      align: "right",
      render: (r) => (
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatIstDateTime(r.createdAtIso)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {feedback ? (
        <div
          className={
            feedback.type === "ok"
              ? "rounded-sm border border-emerald-700/35 bg-[var(--success-bg)] px-3 py-2 text-xs font-medium text-success"
              : "rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-danger"
          }
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Live Channel Readiness & Smart Bus Dispatch Broadcaster Banner */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-foreground">
                Personalized Bus &amp; Pickup Broadcaster
              </p>
              <Badge tone={channelStatus.emailReady ? "emerald" : "amber"}>
                Email SMTP: {channelStatus.emailReady ? "Live" : "Check Env"}
              </Badge>
              <Badge tone={channelStatus.whatsappApiReady ? "emerald" : "amber"}>
                WhatsApp:{" "}
                {channelStatus.whatsappApiReady
                  ? "Meta API Auto"
                  : "Free 1-Click Sheet"}
              </Badge>
              <Badge tone={channelStatus.smsGatewayReady ? "emerald" : "amber"}>
                SMS:{" "}
                {channelStatus.smsGatewayReady
                  ? "Gateway Auto"
                  : "Free 1-Click Mobile"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter Bus Number, Driver &amp; Tour Manager once — automatically
              personalizes each passenger&apos;s own pickup point &amp; timing
              (e.g. Sion 5:55 AM vs Borivali 4:45 AM) across Email, WhatsApp
              &amp; SMS.
            </p>
          </div>
          <Button
            type="button"
            disabled={!tripId}
            onClick={() => void handleOpenDispatchBroadcaster()}
            className="shrink-0 bg-[#9A0606] text-white hover:bg-[#7D0505]"
          >
            <Megaphone className="h-4 w-4" aria-hidden="true" />
            <span>Open Bus Dispatch Broadcaster</span>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Passenger Trip Alert Broadcaster
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendAlert} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Target Scheduled Departure
                </label>
                <select
                  value={tripId}
                  onChange={(e) => setTripId(e.target.value)}
                  className="min-h-[42px] w-full rounded-sm border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {upcomingTrips.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.routeName} · {formatIstDateTime(t.departureTimeIso)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["EMAIL", "SMS", "WHATSAPP"] as const).map((ch) => (
                  <Button
                    key={ch}
                    type="button"
                    size="sm"
                    variant={channel === ch ? "primary" : "secondary"}
                    onClick={() => setChannel(ch)}
                  >
                    {ch}
                  </Button>
                ))}
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Subject
                </label>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Boarding gate update for Dadar pickup"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Message to Confirmed Passengers
                </label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Your Ashtavinayak coach will arrive 15 mins early near Dadar."
                  className="w-full rounded-sm border border-border bg-surface p-2.5 text-sm text-foreground"
                  required
                />
              </div>
              <Button
                type="submit"
                disabled={isPending || !tripId}
                className="w-full"
              >
                {isPending ? "Queueing alerts..." : "Send passenger alert"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Public Yatra Service Banner Notice
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <form onSubmit={handleSaveAnnouncement} className="space-y-3">
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Homepage Service Announcement (leave blank to clear)
                </label>
                <textarea
                  rows={3}
                  value={announcement}
                  onChange={(e) => setAnnouncement(e.target.value)}
                  placeholder="e.g. Maghi Ganeshotsav extra buses open from Borivali, Dadar & Thane."
                  className="w-full rounded-sm border border-border bg-surface p-2.5 text-sm text-foreground"
                />
              </div>
              <Button type="submit" variant="secondary" disabled={isPending}>
                Save public notice
              </Button>
            </form>

            <div className="border-t border-border pt-4">
              <p className="font-semibold text-foreground">
                Transactional Outbox Dispatcher
              </p>
              <p className="mt-1 text-muted-foreground">
                Manually flush queued Email, SMS, and WhatsApp alerts outside
                the scheduled cron interval.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-3"
                disabled={isPending}
                onClick={handleDispatchNow}
              >
                Dispatch pending outbox batch
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <DataTable
        rows={outbox}
        columns={columns}
        getRowId={(r) => r.id}
        searchPlaceholder="Search recipient, event, or subject..."
        matchesSearch={(row, q) =>
          [row.eventType, row.recipient, row.subject ?? "", row.channel]
            .join(" ")
            .toLowerCase()
            .includes(q)
        }
        filterOptions={[
          { value: "PENDING", label: "Pending" },
          { value: "SENT", label: "Sent" },
          { value: "FAILED", label: "Failed" },
        ]}
        matchesFilter={(row, s) => row.status === s}
        emptyTitle="Outbox queue is empty"
        emptyDescription="Booking confirmations, broker reviews, decommission alerts, and trip broadcasts appear here."
      />
      <BusDispatchDrawer
        open={Boolean(dispatchTrip)}
        onClose={() => setDispatchTrip(null)}
        trip={dispatchTrip}
        recipients={dispatchRecipients}
        loadingRecipients={loadingRecipients}
        channelStatus={channelStatus}
      />
    </div>
  );
}

