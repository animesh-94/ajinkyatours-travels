import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  TripDateSwitcher,
  type RouteDepartureOption,
} from "@/components/booking/trip-date-switcher";
import { TripSeatPicker } from "@/components/booking/trip-seat-picker";
import {
  getMumbaiPackageBySlug,
  MUMBAI_YATRA_PACKAGES,
} from "@/config/mumbai-packages";
import { getDb } from "@/db";
import { getPreviewTripDetail } from "@/lib/booking/preview-trips";
import {
  getTripDetailWithSeats,
  searchPublicTrips,
  type TripDetailData,
} from "@/lib/booking/queries";
import {
  formatIstDateTime,
  getIstQuickDates,
  toIstDateKey,
} from "@/lib/time";

export const dynamic = "force-dynamic";

function resolveTierMeta(
  vehicleName: string,
  routeCode: string | undefined,
): { tierId: string; roomLabel: string } {
  const pkg = routeCode
    ? MUMBAI_YATRA_PACKAGES.find((p) => p.routeCode === routeCode)
    : undefined;
  const lower = vehicleName.toLowerCase();
  const isNonAc = lower.includes("non-ac") || lower.includes("non ac");

  if (pkg) {
    const match = isNonAc
      ? pkg.tiers.find(
          (t) =>
            t.roomTypeLabel.toLowerCase().includes("non-ac") ||
            t.name.toLowerCase().includes("non-ac"),
        )
      : pkg.tiers.find(
          (t) =>
            !t.roomTypeLabel.toLowerCase().includes("non-ac") &&
            (t.roomTypeLabel.toLowerCase().includes("ac") ||
              t.name.toLowerCase().includes("ac room")),
        );
    if (match) {
      return { tierId: match.id, roomLabel: match.name };
    }
  }

  return {
    tierId: isNonAc ? "non-ac" : "ac",
    roomLabel: isNonAc ? "AC Bus + Non-AC Room" : "AC Bus + AC Room",
  };
}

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
  const tierIdParam =
    typeof rawQuery.tier === "string" ? rawQuery.tier : undefined;
  const selectedPkg = pkgSlug ? getMumbaiPackageBySlug(pkgSlug) : undefined;
  const selectedTier = selectedPkg?.tiers.find((t) => t.id === tierIdParam);

  let trip: TripDetailData | null = null;
  let isPreview = false;
  const routeDepartures: RouteDepartureOption[] = [];

  if (id.startsWith("preview-") || !process.env.DATABASE_URL) {
    isPreview = true;
    const defaultDateIso = getIstQuickDates(1)[0]?.iso ?? "2026-11-18";
    trip = getPreviewTripDetail(id, defaultDateIso);
  } else {
    const db = getDb();
    trip = await getTripDetailWithSeats(db, id);
    if (trip && trip.routeCode) {
      const allUpcoming = await searchPublicTrips(db, {
        city: "MUMBAI",
        vehicleType: "ALL",
        acType: "ALL",
      });
      const sameRoute = allUpcoming.filter(
        (t) => t.routeCode === trip!.routeCode,
      );
      for (const t of sameRoute) {
        const meta = resolveTierMeta(t.vehicleName, t.routeCode);
        routeDepartures.push({
          tripId: t.id,
          dateKey: toIstDateKey(t.departureTimeIso),
          departureTimeIso: t.departureTimeIso,
          roomLabel: meta.roomLabel,
          tierId: meta.tierId,
          seatsAvailable: t.seatsAvailable,
          totalSeats: t.totalSeats,
          baseFarePaise: t.baseFarePaise ?? t.finalPriceInclusivePaise,
          finalPriceInclusivePaise: t.finalPriceInclusivePaise,
        });
      }
    }
  }

  if (!trip) {
    notFound();
  }

  const currentDateKey = toIstDateKey(trip.departureTimeIso);
  const currentMeta = resolveTierMeta(trip.vehicleName, trip.routeCode);
  const effectiveTierId = selectedTier?.id ?? currentMeta.tierId;

  const backHref = selectedPkg
    ? `/packages/${selectedPkg.slug}`
    : "/#mumbai-packages";
  const backLabel = selectedPkg
    ? `Back to ${selectedPkg.cardTitle}`
    : "Back to routes";
  const pageTitle = selectedPkg?.cardTitle ?? trip.routeNameEn;

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7]">
      {/* Clean Studio Header + Unified 3-Step Booking Progress */}
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-4 px-4 py-4 sm:flex-row sm:items-center sm:py-5">
          <div className="space-y-1">
            <Link
              href={backHref}
              className="group/back inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-800 no-underline transition-colors hover:text-[#9A0606]"
            >
              <ArrowLeft
                className="h-4 w-4 transition-transform duration-150 group-hover/back:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>{backLabel}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <h1 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
                {pageTitle}
              </h1>
              <span className="rounded-md border border-[#9A0606]/25 bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-bold text-[#9A0606] sm:text-sm">
                {selectedTier?.name ?? currentMeta.roomLabel}
              </span>
            </div>

            {routeDepartures.length === 0 ? (
              <p className="text-sm font-semibold tabular-nums text-zinc-800">
                Departs {formatIstDateTime(trip.departureTimeIso)}
              </p>
            ) : null}
          </div>

          <ol
            aria-label="Booking progress"
            className="hidden items-center gap-3 text-sm font-bold md:flex"
          >
            <li className="inline-flex items-center gap-2 text-[#9A0606]">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#9A0606] text-xs font-bold text-white">
                1
              </span>
              <span>Date &amp; Seats</span>
            </li>
            <li aria-hidden="true" className="text-zinc-400">
              /
            </li>
            <li className="inline-flex items-center gap-2 text-zinc-700">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-400 text-xs font-bold text-zinc-800">
                2
              </span>
              <span>Passenger Details</span>
            </li>
            <li aria-hidden="true" className="text-zinc-400">
              /
            </li>
            <li className="inline-flex items-center gap-2 text-zinc-700">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-400 text-xs font-bold text-zinc-800">
                3
              </span>
              <span>Payment &amp; Receipt</span>
            </li>
          </ol>
        </div>
      </div>

      {/* Friday Date Calendar + Interactive Seat Selection Workspace */}
      <div className="mx-auto max-w-[1160px] px-4 py-6 sm:py-8">
        {routeDepartures.length > 0 ? (
          <TripDateSwitcher
            currentTripId={trip.tripId}
            currentDateKey={currentDateKey}
            currentDepartureIso={trip.departureTimeIso}
            currentTierId={effectiveTierId}
            options={routeDepartures}
            pkgSlug={pkgSlug ?? selectedPkg?.slug}
          />
        ) : null}
        <TripSeatPicker trip={trip} isPreview={isPreview} />
      </div>
    </div>
  );
}
