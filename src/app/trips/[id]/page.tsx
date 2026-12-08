import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TripSeatPicker } from "@/components/booking/trip-seat-picker";
import { getMumbaiPackageBySlug } from "@/config/mumbai-packages";
import { getDb } from "@/db";
import { getPreviewTripDetail } from "@/lib/booking/preview-trips";
import {
  getTripDetailWithSeats,
  type TripDetailData,
} from "@/lib/booking/queries";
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
        <div className="mx-auto flex max-w-[1160px] flex-col justify-between gap-4 px-4 py-5 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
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
              {selectedTier ? (
                <span className="rounded-md border border-[#9A0606]/25 bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-bold text-[#9A0606] sm:text-sm">
                  {selectedTier.name}
                </span>
              ) : (
                <span className="rounded-md border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-xs font-bold text-zinc-900 sm:text-sm">
                  {trip.acType === "AC" ? "2×2 AC Luxury Bus" : "Non-AC Bus"}
                </span>
              )}
            </div>

            <p className="text-sm font-semibold tabular-nums text-zinc-800 sm:text-base">
              Departs {formatIstDateTime(trip.departureTimeIso)}
            </p>
          </div>

          <ol
            aria-label="Booking progress"
            className="hidden items-center gap-3 text-sm font-bold md:flex"
          >
            <li className="inline-flex items-center gap-2 text-[#9A0606]">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#9A0606] text-xs font-bold text-white">
                1
              </span>
              <span>Select Seats</span>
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

      {/* Interactive Seat Selection Workspace */}
      <div className="mx-auto max-w-[1160px] px-4 py-6 sm:py-8">
        <TripSeatPicker trip={trip} isPreview={isPreview} />
      </div>
    </div>
  );
}
