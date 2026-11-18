"use client";

import Link from "next/link";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  AlertTriangle,
  ArrowRight,
  Bus,
  IndianRupee,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { Progress } from "@/components/ui/progress";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDateTime } from "@/lib/time";

export interface AdminOverviewData {
  pendingBrokersCount: number;
  approvedBrokersCount: number;
  activeVehiclesCount: number;
  decommissionedVehiclesCount: number;
  scheduledTripsCount: number;
  confirmedBookingsCount: number;
  confirmedRevenuePaise: number;
  attentionRefundsCount: number;
  failedOutboxCount?: number;
  periodStats: {
    todayBookings: number;
    weekBookings: number;
    monthBookings: number;
    todayRevenuePaise: number;
    weekRevenuePaise: number;
    monthRevenuePaise: number;
  };
  channelBreakdown: Array<{
    channel: "GUEST_WEB" | "BROKER_PORTAL";
    label: string;
    bookingsCount: number;
    revenuePaise: number;
  }>;
  recentTransactions: Array<{
    id: string;
    pnr: string;
    customerName: string;
    amountPaise: number;
    status: string;
    gatewayName: string;
    gatewayPaymentId: string | null;
    createdAtIso: string;
  }>;
  weeklyThroughput: Array<{
    week: string;
    confirmed: number;
    cancelled: number;
  }>;
  upcomingDepartures: Array<{
    id: string;
    routeCode: string;
    routeName: string;
    vehicleName: string;
    registrationNumber: string;
    vehicleType: "LUXURY_BUS" | "PRIVATE_CAR";
    departureTimeIso: string;
    bookedSeats: number;
    heldSeats: number;
    totalSeats: number;
    occupancyPct: number;
  }>;
  recentAudits: Array<{
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    reason: string | null;
    actorName: string | null;
    actorEmail: string | null;
    createdAtIso: string;
  }>;
}

interface AdminOverviewClientProps {
  data: AdminOverviewData;
  isPreview?: boolean;
}

const THROUGHPUT_CHART_CONFIG: ChartConfig = {
  cancelled: {
    label: "Cancelled / Auto-refunded",
    theme: {
      light: "#71717a",
      dark: "#a1a1aa",
    },
  },
  confirmed: {
    label: "Confirmed bookings",
    theme: {
      light: "#18181b",
      dark: "#fafafa",
    },
  },
};

function actorInitials(name: string | null): string {
  if (!name) return "SY";
  const parts = name
    .replace(/\(.*\)/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function formatReadableAction(action: string): string {
  return action.replace(/_/g, " ").toLowerCase();
}

export function AdminOverviewClient({
  data,
  isPreview = false,
}: AdminOverviewClientProps) {
  const stats = [
    {
      label: "Confirmed revenue",
      value: formatInrFromPaise(data.confirmedRevenuePaise),
      hint: `${data.confirmedBookingsCount} total confirmed bookings`,
      href: "/admin/bookings",
      previewSection: "bookings",
      icon: IndianRupee,
    },
    {
      label: "Scheduled departures",
      value: String(data.scheduledTripsCount),
      hint: `${data.activeVehiclesCount} active fleet vehicles`,
      href: "/admin/fleet",
      previewSection: "fleet",
      icon: Bus,
    },
    {
      label: "Approved partners",
      value: String(data.approvedBrokersCount),
      hint: `${data.pendingBrokersCount} pending KYC review`,
      href: "/admin/brokers",
      previewSection: "brokers",
      icon: Users,
    },
    {
      label: "Refunds queue",
      value: String(data.attentionRefundsCount),
      hint: `${data.decommissionedVehiclesCount} decommissioned vehicles`,
      href: "/admin/decommission",
      previewSection: "decommission",
      icon: ShieldAlert,
    },
  ];

  const totalChannelBookings = data.channelBreakdown.reduce(
    (sum, item) => sum + item.bookingsCount,
    0,
  );

  const failedOutboxCount = data.failedOutboxCount ?? 0;
  const hasOperationalAlerts =
    data.attentionRefundsCount > 0 || failedOutboxCount > 0;

  return (
    <div className="flex flex-col gap-6">
      {hasOperationalAlerts ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              aria-hidden="true"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            />
            <div>
              <p className="font-semibold">Operational attention required</p>
              <p className="text-xs text-amber-900">
                {data.attentionRefundsCount > 0
                  ? `${data.attentionRefundsCount} refund${data.attentionRefundsCount === 1 ? "" : "s"} need retry or manual review`
                  : ""}
                {data.attentionRefundsCount > 0 && failedOutboxCount > 0
                  ? " · "
                  : ""}
                {failedOutboxCount > 0
                  ? `${failedOutboxCount} outbox notification${failedOutboxCount === 1 ? "" : "s"} exhausted retries`
                  : ""}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data.attentionRefundsCount > 0 ? (
              <Link
                href={
                  isPreview
                    ? "/dev/admin-preview?section=decommission"
                    : "/admin/decommission"
                }
                className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium text-amber-950 no-underline transition-colors hover:bg-amber-100"
              >
                Review refunds
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ) : null}
            {failedOutboxCount > 0 ? (
              <Link
                href={
                  isPreview
                    ? "/dev/admin-preview?section=notifications"
                    : "/admin/notifications"
                }
                className="inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white px-2.5 py-1 text-xs font-medium text-amber-950 no-underline transition-colors hover:bg-amber-100"
              >
                View failed outbox
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Row 1: Primary KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const targetHref = isPreview
            ? `/dev/admin-preview?section=${stat.previewSection}`
            : stat.href;
          return (
            <Link
              key={stat.label}
              href={targetHref}
              className="group block rounded-md no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full transition-colors group-hover:border-foreground/30">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </CardTitle>
                  <Icon
                    aria-hidden="true"
                    className="h-4 w-4 text-muted-foreground"
                  />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stat.hint}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Row 2: Daily / Weekly / Monthly Sales Velocity */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Last 24 hours sales
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {formatInrFromPaise(data.periodStats.todayRevenuePaise)}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {data.periodStats.todayBookings} tickets
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Last 7 days sales
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {formatInrFromPaise(data.periodStats.weekRevenuePaise)}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {data.periodStats.weekBookings} tickets
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">
              Last 30 days sales
            </p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="text-xl font-semibold tabular-nums text-foreground">
                {formatInrFromPaise(data.periodStats.monthRevenuePaise)}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {data.periodStats.monthBookings} tickets
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Throughput Area Chart + Channel Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Booking throughput
            </CardTitle>
            <CardDescription>
              Confirmed bookings against cancellations over the last eight weeks
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={THROUGHPUT_CHART_CONFIG}
              className="h-64 w-full"
            >
              <AreaChart
                data={data.weeklyThroughput}
                margin={{ left: 4, right: 8, top: 8 }}
                accessibilityLayer
              >
                <defs>
                  <linearGradient
                    id="ajinkyaConfirmedGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--color-confirmed)"
                      stopOpacity={0.2}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--color-confirmed)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="week"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={32}
                  allowDecimals={false}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  dataKey="cancelled"
                  type="monotone"
                  stroke="var(--color-cancelled)"
                  strokeDasharray="4 4"
                  fill="none"
                  strokeWidth={2}
                />
                <Area
                  dataKey="confirmed"
                  type="monotone"
                  stroke="var(--color-confirmed)"
                  fill="url(#ajinkyaConfirmedGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-base font-semibold">
              Sales by channel
            </CardTitle>
            <CardDescription>
              Direct website vs. travel partner portal
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {data.channelBreakdown.map((ch) => {
              const sharePct =
                totalChannelBookings > 0
                  ? Math.round((ch.bookingsCount / totalChannelBookings) * 100)
                  : 0;
              return (
                <div key={ch.channel} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-foreground">
                      {ch.label}
                    </span>
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {sharePct}%
                    </span>
                  </div>
                  <Progress
                    value={sharePct}
                    aria-label={`${ch.label} booking share`}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span>{ch.bookingsCount} confirmed bookings</span>
                    <span className="font-medium text-foreground">
                      {formatInrFromPaise(ch.revenuePaise)}
                    </span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Upcoming Departures Occupancy & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-base font-semibold">
                Upcoming departures
              </CardTitle>
              <CardDescription>
                Live seat fill rate across scheduled trips
              </CardDescription>
            </div>
            <Link
              href={
                isPreview
                  ? "/dev/admin-preview?section=fleet"
                  : "/admin/fleet"
              }
              className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-text-secondary no-underline transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <span>Manage fleet</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            {data.upcomingDepartures.length === 0 ? (
              <EmptyState
                title="No upcoming departures"
                description="Schedule a bus or private car trip in Fleet & Routes to track seat occupancy."
              />
            ) : (
              data.upcomingDepartures.map((trip) => {
                const statusLabel =
                  trip.occupancyPct >= 100
                    ? "Full"
                    : trip.occupancyPct >= 80
                      ? "Filling fast"
                      : "Open";
                return (
                  <div key={trip.id} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="truncate text-sm font-medium text-foreground">
                        {trip.routeName}
                      </h4>
                      <Badge
                        tone={trip.occupancyPct >= 100 ? "emerald" : "neutral"}
                        className="shrink-0 font-medium normal-case tracking-normal"
                      >
                        {statusLabel}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {trip.registrationNumber} · {trip.vehicleName}
                    </p>
                    <div className="flex items-center gap-3">
                      <Progress
                        value={trip.occupancyPct}
                        aria-label={`${trip.routeName} occupancy`}
                      />
                      <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                        {trip.occupancyPct}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                      <span>
                        {trip.bookedSeats}/{trip.totalSeats} seats booked
                        {trip.heldSeats > 0 ? ` · ${trip.heldSeats} held` : ""}
                      </span>
                      <span>{formatIstDateTime(trip.departureTimeIso)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
            <div>
              <CardTitle className="text-base font-semibold">
                Recent activity
              </CardTitle>
              <CardDescription>
                Latest admin operations and audit updates
              </CardDescription>
            </div>
            <Link
              href={
                isPreview
                  ? "/dev/admin-preview?section=brokers"
                  : "/admin/brokers"
              }
              className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-text-secondary no-underline transition-colors hover:bg-surface-raised hover:text-foreground"
            >
              <span>Review KYC</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentAudits.length === 0 ? (
              <EmptyState
                title="No audit activity yet"
                description="Broker approvals, commission changes, fleet schedules, and refund retries appear here."
              />
            ) : (
              <ol className="flex flex-col gap-4">
                {data.recentAudits.slice(0, 6).map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-raised text-xs font-medium text-text-secondary">
                      {actorInitials(entry.actorName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug text-foreground">
                        <span className="font-medium">
                          {entry.actorName ?? "System"}
                        </span>{" "}
                        <span className="text-muted-foreground">
                          {formatReadableAction(entry.action)}
                        </span>
                      </p>
                      {entry.reason ? (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {entry.reason}
                        </p>
                      ) : null}
                      <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {formatIstDateTime(entry.createdAtIso)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 5: Financial Transaction Log */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle className="text-base font-semibold">
              Recent financial transactions
            </CardTitle>
            <CardDescription>
              Latest gateway orders, captured payments, and settlement states
            </CardDescription>
          </div>
          <Link
            href={
              isPreview
                ? "/dev/admin-preview?section=bookings"
                : "/admin/bookings"
            }
            className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-text-secondary no-underline transition-colors hover:bg-surface-raised hover:text-foreground"
          >
            <span>All bookings</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {data.recentTransactions.length === 0 ? (
            <EmptyState
              title="No payment transactions yet"
              description="Captured Razorpay payments and refunds will appear here chronologically."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs font-medium text-muted-foreground">
                    <th className="py-2 pr-3">PNR</th>
                    <th className="py-2 pr-3">Customer</th>
                    <th className="py-2 pr-3">Gateway Ref</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3 text-right">Amount</th>
                    <th className="py-2 text-right">Timestamp (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recentTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 text-xs font-semibold tabular-nums text-foreground">
                        {tx.pnr}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-text-secondary">
                        {tx.customerName}
                      </td>
                      <td className="py-2.5 pr-3 text-xs tabular-nums text-muted-foreground">
                        {tx.gatewayPaymentId ?? tx.gatewayName}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          tone={
                            tx.status === "CAPTURED"
                              ? "emerald"
                              : tx.status === "FAILED"
                                ? "rose"
                                : "neutral"
                          }
                          className="font-medium normal-case tracking-normal"
                        >
                          {tx.status.replace(/_/g, " ").toLowerCase()}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3 text-right text-xs font-semibold tabular-nums text-foreground">
                        {formatInrFromPaise(tx.amountPaise)}
                      </td>
                      <td className="py-2.5 text-right text-xs tabular-nums text-muted-foreground">
                        {formatIstDateTime(tx.createdAtIso)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
