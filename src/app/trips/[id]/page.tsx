import Link from "next/link";
import { notFound } from "next/navigation";
import { TripSeatPicker } from "@/components/booking/trip-seat-picker";
import { Badge } from "@/components/ui/badge";
import { getDb } from "@/db";
import { getTripDetailWithSeats } from "@/lib/booking/queries";
import { formatIstDateTime } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trip = await getTripDetailWithSeats(getDb(), id);
  if (!trip) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-accent-gold/50 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-semibold text-foreground sm:text-3xl">
              {trip.routeNameEn}
            </h1>
            <Badge tone={trip.acType === "AC" ? "emerald" : "neutral"}>
              {trip.acType === "AC" ? "AC" : "Non-AC"}
            </Badge>
          </div>
          <p className="text-base tabular-nums text-text-secondary">
            {trip.vehicleName} · Departs {formatIstDateTime(trip.departureTimeIso)}
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-raised"
        >
          All departures
        </Link>
      </div>

      <TripSeatPicker trip={trip} />
    </div>
  );
}
