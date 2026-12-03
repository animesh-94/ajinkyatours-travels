"use client";

import * as React from "react";
import Link from "next/link";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { Drawer } from "@/components/shared/drawer";
import { PrivateCarTable } from "@/components/shared/private-car-table";
import { SearchBar, type SearchQueryValues } from "@/components/shared/search-bar";
import { SeatMap } from "@/components/shared/seat-map";
import { TripCard } from "@/components/shared/trip-card";
import { YatraRouteSpine } from "@/components/shared/yatra-route-spine";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { TripCardSkeleton } from "@/components/ui/skeleton";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import {
  DEV_BROKER_ROWS,
  DEV_BUS_SEATS,
  DEV_BUS_TRIPS,
  DEV_CAR_SEATS,
  DEV_PRIVATE_CAR_PACKAGES,
  type DevBrokerRow,
} from "./fixtures";

export function UiCheckClient() {
  const [lastSearch, setLastSearch] = React.useState<SearchQueryValues>({
    city: "PUNE",
    date: "2026-11-22",
    vehicleType: "ALL",
    acType: "ALL",
  });
  const [busSelectedSeats, setBusSelectedSeats] = React.useState<string[]>([
    "l5",
  ]);
  const [carSelectedSeats, setCarSelectedSeats] = React.useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [drawerTitle, setDrawerTitle] = React.useState("Trip Seat Selection");
  const [lastActionNote, setLastActionNote] = React.useState<string | null>(
    null,
  );

  const brokerColumns: DataTableColumn<DevBrokerRow>[] = [
    {
      key: "agency",
      header: "Agency",
      sortValue: (r) => r.agencyName,
      render: (r) => (
        <div>
          <p className="font-semibold text-text-primary">{r.agencyName}</p>
          <p className="text-xs text-text-muted">
            {r.contactPerson} · {r.city}
          </p>
        </div>
      ),
    },
    {
      key: "commission",
      header: "Commission",
      align: "right",
      sortValue: (r) => r.commissionBps,
      render: (r) => formatCommissionPctFromBps(r.commissionBps),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge
          tone={
            r.status === "APPROVED"
              ? "emerald"
              : r.status === "PENDING"
                ? "amber"
                : "rose"
          }
        >
          {r.status}
        </Badge>
      ),
    },
    {
      key: "earned",
      header: "Earned",
      align: "right",
      sortValue: (r) => r.totalEarnedPaise,
      render: (r) => formatInrFromPaise(r.totalEarnedPaise),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-gold/50 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Development Visual Check
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-text-primary">
            Ajinkya Tour & Travels — Component & Token Surface
          </h1>
        </div>
        <Link
          href="/dev/admin-preview"
          className="inline-flex min-h-[44px] items-center rounded-sm border border-primary bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-saffron-hover"
        >
          Admin Dashboard Preview
        </Link>
      </div>
      {lastActionNote ? (
        <p className="rounded-sm border border-saffron bg-surface-elevated px-3 py-2 text-sm text-text-primary">
          Event: {lastActionNote}
        </p>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          1. Solid Search Panel
        </h2>
        <SearchBar
          initialValues={lastSearch}
          onSearch={(values) => {
            setLastSearch(values);
            setLastActionNote(
              `Searched ${values.city} on ${values.date} (${values.vehicleType}, ${values.acType})`,
            );
          }}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          2. Timetable Trip Cards (GST-Inclusive + Inline Fare Breakup)
        </h2>
        <div className="space-y-3">
          {DEV_BUS_TRIPS.map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              onSelect={(id) => {
                setDrawerTitle(`Bus Seats — ${id}`);
                setDrawerOpen(true);
              }}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-text-primary">
          3. Private Car Full-Vehicle Tour Cost Table
        </h2>
        <PrivateCarTable
          packages={DEV_PRIVATE_CAR_PACKAGES}
          onBookCar={(id) => {
            setLastActionNote(`Selected full-car package ${id}`);
            setCarSelectedSeats(DEV_CAR_SEATS.map((s) => s.id));
          }}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            4A. Bus Seat Map (Lower Seater + Upper Sleeper)
          </h2>
          <SeatMap
            seats={DEV_BUS_SEATS}
            rows={2}
            cols={4}
            aisleAfterCol={1}
            hasUpperDeck={true}
            bookingMode="PER_SEAT"
            selectedSeatIds={busSelectedSeats}
            onSelectionChange={setBusSelectedSeats}
            onHoldConfirm={(ids) =>
              setLastActionNote(`Requested hold for bus seats: ${ids.join(", ")}`)
            }
          />
        </div>

        <div className="space-y-3">
          <h2 className="text-lg font-bold text-text-primary">
            4B. Private Car Grid (Full-Car Allocation)
          </h2>
          <SeatMap
            seats={DEV_CAR_SEATS}
            rows={3}
            cols={3}
            aisleAfterCol={null}
            hasUpperDeck={false}
            bookingMode="FULL_VEHICLE"
            fullVehiclePricePaise={3600000}
            selectedSeatIds={carSelectedSeats}
            onSelectionChange={setCarSelectedSeats}
            onHoldConfirm={(ids) =>
              setLastActionNote(`Requested full-car hold (${ids.length} seats)`)
            }
          />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-text-primary">
            5. Data Table & Slide-Over Drawer
          </h2>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open Sample Drawer
          </Button>
        </div>
        <DataTable
          rows={DEV_BROKER_ROWS}
          columns={brokerColumns}
          getRowId={(r) => r.id}
          searchPlaceholder="Search agency or contact..."
          matchesSearch={(r, q) =>
            r.agencyName.toLowerCase().includes(q) ||
            r.contactPerson.toLowerCase().includes(q)
          }
          filterOptions={[
            { value: "ALL", label: "All" },
            { value: "APPROVED", label: "Approved" },
            { value: "PENDING", label: "Pending" },
            { value: "SUSPENDED", label: "Suspended" },
          ]}
          matchesFilter={(r, f) => r.status === f}
          emptyTitle="No matching brokers"
          emptyDescription="Adjust the search text or status filter."
          onRowClick={(r) => {
            setDrawerTitle(r.agencyName);
            setDrawerOpen(true);
          }}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-text-primary">
          6. Skeleton, Empty & Error States
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <TripCardSkeleton />
          <div className="space-y-4">
            <EmptyState
              title="No departures on this date"
              description="Try selecting the next morning departure or switching to Private Car."
              actionLabel="Reset date"
              onAction={() => setLastActionNote("Reset date clicked")}
            />
            <ErrorState
              title="Payment verification timed out"
              description="Do not pay again. Check your booking confirmation email or retry verification."
              retryLabel="Verify status"
              onRetry={() => setLastActionNote("Retry clicked")}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">
          7. Signature Element: Yatra Route Spine
        </h2>
        <YatraRouteSpine stops={ASHTAVINAYAK_SPINE_STOPS} />
      </section>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerTitle}
        subtitle="Responsive bottom sheet on mobile, right drawer on desktop"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Close
            </Button>
            <Button onClick={() => setDrawerOpen(false)}>Confirm</Button>
          </div>
        }
      >
        <p className="text-base text-text-secondary">
          This drawer is used for passenger inspection, vehicle decommission dry-runs,
          and mobile seat selection details.
        </p>
      </Drawer>
    </div>
  );
}

