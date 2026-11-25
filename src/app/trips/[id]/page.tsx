import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bus, Car } from "lucide-react";
import { TripSeatPicker } from "@/components/booking/trip-seat-picker";
import { Badge } from "@/components/ui/badge";
import { getMumbaiPackageBySlug } from "@/config/mumbai-packages";
import { getDb } from "@/db";
import { getPreviewTripDetail } from "@/lib/booking/preview-trips";
import { getTripDetailWithSeats, type TripDetailData } from "@/lib/booking/queries";
import { formatIstDateTime, getIstQuickDates } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function TripDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const rawQuery = await searchParams;
  const pkgSlug = typeof rawQuery.pkg === "string" ? rawQuery.pkg : undefined;
  const tierId = typeof rawQuery.tier === "string" ? rawQuery.tier : undefined;
  const selectedPkg = pkgSlug ? getMumbaiPackageBySlug(pkgSlug) : undefined;
  const selectedTier = selectedPkg?.tiers.find((t) => t.id === tierId);

  let trip: TripDetailData | null = null;
  let isPreview = false;

  if (id.startsWith("preview-") || !process.env.DATABASE_URL) {
    isPreview = true;
    const defaultDateIso = getIstQuickDates(1)[0]?.iso ?? "2026-11-18";
    trip = getPreviewTripDetail(id, defaultDateIso);
  } else {
    trip = await getTripDetailWithSeats(getDb(), id);
  }

  if (!trip) {
    notFound();
  }

  const isBus = trip.vehicleType === "LUXURY_BUS";
  const backHref = selectedPkg
    ? `/packages/${selectedPkg.slug}`
    : "/#mumbai-packages";
  const backLabel = selectedPkg
    ? `Back to ${selectedPkg.cardTitle}`
    : "Back to Mumbai Packages";

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-[#F7F6F3]">
      {/* Header Bar + Progress Stepper */}
      <div className="border-b border-[#EAD9C4] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="space-y-1">
            <Link
              href={backHref}
              className="btn-tactile group/back inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83214] no-underline hover:text-[#1C1917]"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover/back:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>{backLabel}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#FFF2E6] text-[#E84C1C]">
                {isBus ? (
                  <Bus className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Car className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <h1 className="font-serif text-xl font-bold text-zinc-950 sm:text-2xl">
                {trip.vehicleName}
              </h1>
              <Badge tone={trip.acType === "AC" ? "emerald" : "neutral"}>
                {trip.acType === "AC" ? "AC" : "Non-AC"}
              </Badge>
              {selectedTier ? (
                <Badge tone="amber">{selectedTier.name}</Badge>
              ) : null}
            </div>

            <p className="text-xs font-medium tabular-nums text-zinc-500 sm:text-sm">
              {trip.routeNameEn} · Departs{" "}
              {formatIstDateTime(trip.departureTimeIso)}
            </p>
          </div>

          <ol
            aria-label="Booking progress"
            className="hidden items-center gap-2 text-xs font-semibold sm:flex"
          >
            <li className="rounded-full bg-[#E84C1C] px-3 py-1 text-white">
              1. Select Seats
            </li>
            <li className="text-zinc-300">→</li>
            <li className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-600">
              2. Boarding &amp; Drop
            </li>
            <li className="text-zinc-300">→</li>
            <li className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-500">
              3. Passenger &amp; Pay
            </li>
          </ol>
        </div>
      </div>

      {/* Main RedBus Interactive Seat Map Workspace */}
      <div className="mx-auto max-w-[1200px] px-4 py-6 sm:py-8">
        <TripSeatPicker trip={trip} isPreview={isPreview} />
      </div>
    </div>
  );
}
