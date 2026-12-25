import Link from "next/link";
import {
  ArrowRight,
  IndianRupee,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { BrokerPendingStatus } from "@/components/broker/broker-pending-status";
import { LedgerTable } from "@/components/broker/ledger-table";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { requireBrokerPage } from "@/lib/auth/guards";
import { searchPublicTrips } from "@/lib/booking/queries";
import { getBrokerDashboardData } from "@/lib/broker/queries";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function BrokerDashboardPage() {
  const broker = await requireBrokerPage();

  if (broker.status !== "APPROVED") {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8">
        <BrokerPendingStatus broker={broker} />
      </div>
    );
  }

  const db = getDb();
  const [data, upcomingTrips] = await Promise.all([
    getBrokerDashboardData(db, broker.brokerId, broker.commissionRateBps),
    searchPublicTrips(db, {
      city: "MUMBAI",
      vehicleType: "ALL",
      acType: "ALL",
    }),
  ]);

  const nextDepartures = upcomingTrips.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 4 Crisp KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Fixed Commission
            </p>
            <IndianRupee
              className="h-4 w-4 text-[#9A0606]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-zinc-950">
            {formatInrFromPaise(
              SITE_CONFIG.bookingRules.fixedBrokerCommissionPaise,
            )}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            Per confirmed booking · ₹500 instant customer discount
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Razorpay Route
            </p>
            <ShieldCheck
              className={
                broker.razorpayAccountId
                  ? "h-4 w-4 text-emerald-600"
                  : "h-4 w-4 text-amber-600"
              }
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold text-zinc-950">
            {broker.razorpayAccountId ? "Instant Split" : "Setup Pending"}
          </p>
          <p className="mt-1 truncate font-mono text-xs text-zinc-500">
            {broker.razorpayAccountId
              ? broker.razorpayAccountId
              : "Logged in ledger until linked"}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Earned This Month
            </p>
            <IndianRupee
              className="h-4 w-4 text-emerald-600"
              aria-hidden="true"
            />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-zinc-950">
            {formatInrFromPaise(data.earnedThisMonthPaise)}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            Current month settlements
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Confirmed Bookings
            </p>
            <Ticket className="h-4 w-4 text-zinc-700" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-2xl font-extrabold tabular-nums text-zinc-950">
            {data.confirmedBookingsCount}
          </p>
          <p className="mt-1 text-xs font-medium text-zinc-500">
            Portal + referral bookings
          </p>
        </div>
      </section>

      {/* Upcoming Friday Departures Quick Grid */}
      {nextDepartures.length > 0 ? (
        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-zinc-950">
              Upcoming Friday Departures
            </h2>
            <Link
              href="/broker/book"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#9A0606] no-underline hover:underline"
            >
              <span>Full Friday calendar</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {nextDepartures.map((trip) => (
              <Link
                key={trip.id}
                href="/broker/book"
                className="group flex flex-col justify-between rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5 no-underline transition-colors hover:border-[#9A0606] hover:bg-[#FEF2F2]/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#9A0606]/10 px-2 py-0.5 text-[11px] font-bold text-[#9A0606]">
                      {formatIstDate(trip.departureTimeIso)}
                    </span>
                    <span className="text-xs font-bold tabular-nums text-emerald-700">
                      {trip.seatsAvailable}/{trip.totalSeats} open
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-zinc-950 group-hover:text-[#9A0606]">
                    {trip.routeNameEn}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {trip.vehicleName}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-zinc-200 pt-2.5 text-xs">
                  <span className="font-bold tabular-nums text-zinc-950">
                    {formatInrFromPaise(trip.finalPriceInclusivePaise)}
                  </span>
                  <span className="font-bold text-[#9A0606]">
                    Book seats →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Recent Commission & Route Settlements */}
      <section className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-zinc-950">
            Recent Commission Settlements
          </h2>
          <Link
            href="/broker/ledger"
            className="text-xs font-bold text-[#9A0606] no-underline hover:underline"
          >
            Full ledger →
          </Link>
        </div>
        <LedgerTable rows={data.recentLedger} />
      </section>
    </div>
  );
}
