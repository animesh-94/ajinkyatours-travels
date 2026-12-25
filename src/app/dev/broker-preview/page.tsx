import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  IndianRupee,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { BrokerBookClient } from "@/components/broker/broker-book-client";
import { BrokerShell } from "@/components/broker/broker-shell";
import { LedgerTable } from "@/components/broker/ledger-table";
import type { TripCardItem } from "@/components/shared/types";
import { formatInrFromPaise } from "@/lib/money";
import { formatIstDate, getUpcomingFridaysIst } from "@/lib/time";

export const dynamic = "force-dynamic";

function buildDemoTrips(): TripCardItem[] {
  const fridays = getUpcomingFridaysIst(8);
  const items: TripCardItem[] = [];

  fridays.forEach((fri, idx) => {
    const depIso = fri.toISOString();
    const arrIso = new Date(fri.getTime() + 60 * 60 * 60 * 1000).toISOString();
    items.push(
      {
        id: `demo-ashta-nonac-${idx}`,
        routeCode: "MUM-ASHTA-01",
        routeNameEn: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeNameMr: "अष्टविनायक – जेजुरी – बालाजी (३ दिवस)",
        departureTimeIso: depIso,
        arrivalTimeIso: arrIso,
        durationMinutes: 3600,
        boardingPoint: "Borivali — National Park",
        droppingPoint: "Borivali — National Park (Drop)",
        vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
        vehicleType: "LUXURY_BUS",
        acType: "AC",
        bookingMode: "PER_SEAT",
        includedRooms: 1,
        packagePersonCount: null,
        amenities: ["2x2 Push-Back AC Coach", "49-Seat Official Matrix"],
        totalSeats: 49,
        seatsAvailable: idx === 0 ? 34 : 49,
        finalPriceInclusivePaise: 600000,
      },
      {
        id: `demo-ashta-ac-${idx}`,
        routeCode: "MUM-ASHTA-01",
        routeNameEn: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeNameMr: "अष्टविनायक – जेजुरी – बालाजी (३ दिवस)",
        departureTimeIso: depIso,
        arrivalTimeIso: arrIso,
        durationMinutes: 3600,
        boardingPoint: "Borivali — National Park",
        droppingPoint: "Borivali — National Park (Drop)",
        vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
        vehicleType: "LUXURY_BUS",
        acType: "AC",
        bookingMode: "PER_SEAT",
        includedRooms: 1,
        packagePersonCount: null,
        amenities: ["2x2 Push-Back AC Coach", "AC Hotel Stay"],
        totalSeats: 49,
        seatsAvailable: idx === 0 ? 41 : 49,
        finalPriceInclusivePaise: 650000,
      },
      {
        id: `demo-shastrokta-nonac-${idx}`,
        routeCode: "MUM-SHASTROKTA-01",
        routeNameEn: "Shastrokta Ashtavinayak (3 Days)",
        routeNameMr: "शास्त्रोक्त अष्टविनायक (३ दिवस)",
        departureTimeIso: depIso,
        arrivalTimeIso: arrIso,
        durationMinutes: 3600,
        boardingPoint: "Borivali — National Park",
        droppingPoint: "Borivali — National Park (Drop)",
        vehicleName: "Ajinkya 2x2 AC Luxury Bus (Non-AC Room Package)",
        vehicleType: "LUXURY_BUS",
        acType: "AC",
        bookingMode: "PER_SEAT",
        includedRooms: 1,
        packagePersonCount: null,
        amenities: ["2x2 Push-Back AC Coach", "Shastrokta Sequence"],
        totalSeats: 49,
        seatsAvailable: idx === 0 ? 44 : 49,
        finalPriceInclusivePaise: 700000,
      },
    );
  });

  return items;
}

const DEMO_LEDGER = [
  {
    id: "led-1",
    bookingId: "demo-booking-1",
    entryType: "PAID" as const,
    amountPaise: 50000,
    rateBpsSnapshot: 800,
    note: "Razorpay Route instant settlement (trf_Q9X8kLm2nP1)",
    pnr: "AJK261225A",
    createdAtIso: new Date().toISOString(),
  },
  {
    id: "led-2",
    bookingId: "demo-booking-1",
    entryType: "EARNED" as const,
    amountPaise: 50000,
    rateBpsSnapshot: 800,
    note: "Ashtavinayak – Jejuri – Balaji · Seats A, B (2 pax)",
    pnr: "AJK261225A",
    createdAtIso: new Date().toISOString(),
  },
  {
    id: "led-3",
    bookingId: "demo-booking-2",
    entryType: "PAID" as const,
    amountPaise: 50000,
    rateBpsSnapshot: 800,
    note: "Razorpay Route instant settlement (trf_P4M2jWq8zR9)",
    pnr: "AJK261218C",
    createdAtIso: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export default async function DevBrokerPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const raw = await searchParams;
  const tab = raw.tab === "book" ? "book" : "dashboard";
  const demoTrips = buildDemoTrips();
  const nextDepartures = demoTrips.slice(0, 6);

  return (
    <BrokerShell
      agencyName="Sahyadri Yatra Travels"
      referralCode="SYT26"
      razorpayAccountId="acc_RouteDemo9482"
      isPreview
      previewTab={tab}
    >
      {tab === "book" ? (
        <BrokerBookClient
          initialTrips={demoTrips}
          effectiveRateBps={800}
          razorpayAccountId="acc_RouteDemo9482"
        />
      ) : (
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
                ₹500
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
                  className="h-4 w-4 text-emerald-600"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-2.5 text-2xl font-extrabold text-zinc-950">
                Instant Split
              </p>
              <p className="mt-1 truncate font-mono text-xs text-zinc-500">
                acc_RouteDemo9482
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
                ₹14,500
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-500">
                Current calendar month settlements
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
                29
              </p>
              <p className="mt-1 text-xs font-medium text-zinc-500">
                Portal + referral code bookings
              </p>
            </div>
          </section>

          {/* Upcoming Friday Departures Quick Grid */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-zinc-950">
                  Upcoming Friday Departures
                </h3>
                <p className="text-xs text-zinc-500">
                  Live seat inventory open for advance customer booking.
                </p>
              </div>
              <Link
                href="/dev/broker-preview?tab=book"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#9A0606] no-underline hover:underline"
              >
                <span>View full Friday calendar</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {nextDepartures.map((trip) => (
                <Link
                  key={trip.id}
                  href="/dev/broker-preview?tab=book"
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

          {/* Recent Settlements */}
          <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-base font-bold text-zinc-950">
              Recent Commission &amp; Route Settlements
            </h3>
            <LedgerTable rows={DEMO_LEDGER} />
          </section>
        </div>
      )}
    </BrokerShell>
  );
}
