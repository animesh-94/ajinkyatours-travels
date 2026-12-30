"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  reorderPricingRulePriorityAction,
  togglePricingRuleAction,
  updateMaxSurgeCapAction,
  upsertPricingRuleAction,
} from "@/actions/admin";
import { Drawer } from "@/components/shared/drawer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import { calculateTripFare, type PricingRuleInput } from "@/lib/pricing/engine";
import { formatIstDateTime } from "@/lib/time";

export interface AdminPricingRuleRow {
  id: string;
  name: string;
  ruleType:
    | "LOW_INVENTORY_SURGE"
    | "FESTIVE_MULTIPLIER"
    | "WEEKEND_SURCHARGE"
    | "FLAT_ADJUSTMENT";
  isEnabled: boolean;
  priority: number;
  validFromIso: string | null;
  validUntilIso: string | null;
  thresholdPct: number | null;
  multiplierBps: number;
  flatAdjustmentPaise: number;
  appliesToRouteId: string | null;
  appliesToVehicleType: "LUXURY_BUS" | "PRIVATE_CAR" | null;
}

interface PricingAdminClientProps {
  initialMaxSurgeBps: number;
  gstRateBps: number;
  routes: Array<{ id: string; code: string; nameEn: string }>;
  rules: AdminPricingRuleRow[];
}

function isoToLocalIstInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const istMs = d.getTime() + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 16);
}

export function PricingAdminClient({
  initialMaxSurgeBps,
  gstRateBps,
  routes,
  rules,
}: PricingAdminClientProps) {
  const router = useRouter();
  const [maxCapInput, setMaxCapInput] = React.useState(
    String(initialMaxSurgeBps),
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingRuleId, setEditingRuleId] = React.useState<string | null>(null);

  // Rule form fields
  const [name, setName] = React.useState("");
  const [ruleType, setRuleType] =
    React.useState<AdminPricingRuleRow["ruleType"]>("LOW_INVENTORY_SURGE");
  const [isEnabled, setIsEnabled] = React.useState(true);
  const [priority, setPriority] = React.useState("100");
  const [validFromIst, setValidFromIst] = React.useState("");
  const [validUntilIst, setValidUntilIst] = React.useState("");
  const [thresholdPct, setThresholdPct] = React.useState("10");
  const [multiplierBps, setMultiplierBps] = React.useState("1500");
  const [flatRupees, setFlatRupees] = React.useState("0");
  const [routeIdScope, setRouteIdScope] = React.useState("");
  const [vehicleScope, setVehicleScope] = React.useState<
    "" | "LUXURY_BUS" | "PRIVATE_CAR"
  >("");

  // Live preview state (defaults to Official 49-Seat Bus + ₹6,000 Ashtavinayak base)
  const [previewBaseRupees, setPreviewBaseRupees] = React.useState("6000");
  const [previewRouteId, setPreviewRouteId] = React.useState(
    routes[0]?.id ?? "sample-route",
  );
  const [previewVehicleType, setPreviewVehicleType] = React.useState<
    "LUXURY_BUS" | "PRIVATE_CAR"
  >("LUXURY_BUS");
  const [previewTotalSeats, setPreviewTotalSeats] = React.useState("49");
  const [previewAvailableSeats, setPreviewAvailableSeats] = React.useState("5");
  const [previewDepIst, setPreviewDepIst] = React.useState("2026-11-28T06:00");

  const [feedback, setFeedback] = React.useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function openNewRule() {
    setEditingRuleId(null);
    setName("");
    setRuleType("LOW_INVENTORY_SURGE");
    setIsEnabled(true);
    setPriority(String((rules[rules.length - 1]?.priority ?? 0) + 10));
    setValidFromIst("");
    setValidUntilIst("");
    setThresholdPct("10");
    setMultiplierBps("1500");
    setFlatRupees("0");
    setRouteIdScope("");
    setVehicleScope("");
    setFeedback(null);
    setDrawerOpen(true);
  }

  function openEditRule(rule: AdminPricingRuleRow) {
    setEditingRuleId(rule.id);
    setName(rule.name);
    setRuleType(rule.ruleType);
    setIsEnabled(rule.isEnabled);
    setPriority(String(rule.priority));
    setValidFromIst(isoToLocalIstInput(rule.validFromIso));
    setValidUntilIst(isoToLocalIstInput(rule.validUntilIso));
    setThresholdPct(rule.thresholdPct !== null ? String(rule.thresholdPct) : "10");
    setMultiplierBps(String(rule.multiplierBps));
    setFlatRupees(String(Math.round(rule.flatAdjustmentPaise / 100)));
    setRouteIdScope(rule.appliesToRouteId ?? "");
    setVehicleScope(rule.appliesToVehicleType ?? "");
    setFeedback(null);
    setDrawerOpen(true);
  }

  function handleSaveCap(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const parsed = Number.parseInt(maxCapInput, 10);
    if (Number.isNaN(parsed)) {
      setFeedback({ type: "err", text: "Enter a valid bps integer." });
      return;
    }
    startTransition(async () => {
      const res = await updateMaxSurgeCapAction({
        maxSurgeMultiplierBps: parsed,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({
          type: "ok",
          text: `Global max surge ceiling updated to ${formatCommissionPctFromBps(res.maxSurgeMultiplierBps)} of base fare.`,
        });
        router.refresh();
      }
    });
  }

  function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const validFromIso = validFromIst
      ? new Date(`${validFromIst}:00+05:30`).toISOString()
      : null;
    const validUntilIso = validUntilIst
      ? new Date(`${validUntilIst}:00+05:30`).toISOString()
      : null;

    startTransition(async () => {
      const res = await upsertPricingRuleAction({
        id: editingRuleId ?? undefined,
        name,
        ruleType,
        isEnabled,
        priority: Number.parseInt(priority, 10) || 100,
        validFromIso,
        validUntilIso,
        thresholdPct:
          ruleType === "LOW_INVENTORY_SURGE"
            ? Number.parseInt(thresholdPct || "10", 10)
            : null,
        multiplierBps: Number.parseInt(multiplierBps || "0", 10) || 0,
        flatAdjustmentPaise: Math.round(
          (Number.parseFloat(flatRupees || "0") || 0) * 100,
        ),
        appliesToRouteId: routeIdScope || null,
        appliesToVehicleType: vehicleScope || null,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        setFeedback({ type: "ok", text: "Pricing rule saved." });
        setDrawerOpen(false);
        router.refresh();
      }
    });
  }

  function handleToggle(rule: AdminPricingRuleRow) {
    setFeedback(null);
    startTransition(async () => {
      const res = await togglePricingRuleAction({
        ruleId: rule.id,
        isEnabled: !rule.isEnabled,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        router.refresh();
      }
    });
  }

  function handleNudgePriority(rule: AdminPricingRuleRow, delta: number) {
    setFeedback(null);
    const nextPriority = Math.max(1, rule.priority + delta);
    startTransition(async () => {
      const res = await reorderPricingRulePriorityAction({
        ruleId: rule.id,
        priority: nextPriority,
      });
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error });
      } else {
        router.refresh();
      }
    });
  }

  const liveCalculation = React.useMemo(() => {
    const baseRupees = Number.parseFloat(previewBaseRupees) || 0;
    const baseFarePaise = Math.max(100, Math.round(baseRupees * 100));
    const totalSeats = Math.max(1, Number.parseInt(previewTotalSeats, 10) || 40);
    const availableSeats = Math.max(
      0,
      Math.min(totalSeats, Number.parseInt(previewAvailableSeats, 10) || 0),
    );
    const depDate = new Date(`${previewDepIst}:00+05:30`);
    const validDep = Number.isNaN(depDate.getTime()) ? new Date() : depDate;

    const mappedRules: PricingRuleInput[] = rules.map((r) => ({
      id: r.id,
      name: r.name,
      ruleType: r.ruleType,
      isEnabled: r.isEnabled,
      priority: r.priority,
      validFrom: r.validFromIso ? new Date(r.validFromIso) : null,
      validUntil: r.validUntilIso ? new Date(r.validUntilIso) : null,
      thresholdPct: r.thresholdPct,
      multiplierBps: r.multiplierBps,
      flatAdjustmentPaise: r.flatAdjustmentPaise,
      appliesToRouteId: r.appliesToRouteId,
      appliesToVehicleType: r.appliesToVehicleType,
    }));

    const parsedCap = Number.parseInt(maxCapInput, 10);
    return calculateTripFare({
      baseFarePaise,
      routeId: previewRouteId,
      vehicleType: previewVehicleType,
      totalSeats,
      availableSeats,
      departureTime: validDep,
      evaluatedAt: new Date(),
      maxMultiplierBps: Number.isNaN(parsedCap)
        ? initialMaxSurgeBps
        : parsedCap,
      gstRateBps,
      rules: mappedRules,
    });
  }, [
    previewBaseRupees,
    previewRouteId,
    previewVehicleType,
    previewTotalSeats,
    previewAvailableSeats,
    previewDepIst,
    rules,
    maxCapInput,
    initialMaxSurgeBps,
    gstRateBps,
  ]);

  return (
    <div className="space-y-6">
      {/* Official Two-Route Brochure Tariff Reference */}
      <section className="rounded-md border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
              Official Mumbai Route Tariffs (2x2 AC Luxury Bus)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Published brochure base fares apply; ₹500 per-seat instant discount applies automatically at checkout on all customer &amp; broker bookings.
            </p>
          </div>
          <Badge tone="emerald">
            {MUMBAI_YATRA_PACKAGES.length} Active Routes
          </Badge>
        </div>

        <div className="mt-3 grid gap-3 lg:grid-cols-3">
          {MUMBAI_YATRA_PACKAGES.map((pkg) => {
            const matchedRoute = routes.find((r) => r.code === pkg.routeCode);
            return (
              <div
                key={pkg.slug}
                className="space-y-2 rounded-sm border border-border bg-surface-raised p-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">
                      {pkg.cardTitle}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {pkg.scheduleBadge} · Stay: {pkg.hotelStaySummary} ·{" "}
                      <span className="font-mono">{pkg.routeCode}</span>
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {pkg.tiers.map((tier) => (
                    <div
                      key={tier.id}
                      className="flex flex-col justify-between rounded-sm border border-border bg-surface p-2"
                    >
                      <div>
                        <p className="font-semibold text-foreground">
                          {tier.roomTypeLabel}
                        </p>
                        <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-foreground">
                          {formatInrFromPaise(tier.perAdultPaise)}
                        </p>
                        {typeof tier.thirdPersonPaise === "number" ||
                        typeof tier.child3To8Paise === "number" ? (
                          <p className="text-[10px] tabular-nums text-muted-foreground">
                            3rd:{" "}
                            {typeof tier.thirdPersonPaise === "number"
                              ? formatInrFromPaise(tier.thirdPersonPaise)
                              : "—"}{" "}
                            · Child:{" "}
                            {typeof tier.child3To8Paise === "number"
                              ? formatInrFromPaise(tier.child3To8Paise)
                              : "—"}
                          </p>
                        ) : (
                          <p className="text-[10px] text-muted-foreground">
                            Per adult rate
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="mt-2 h-7 text-[11px]"
                        onClick={() => {
                          setPreviewBaseRupees(
                            String(Math.round(tier.perAdultPaise / 100)),
                          );
                          setPreviewTotalSeats("49");
                          if (matchedRoute) {
                            setPreviewRouteId(matchedRoute.id);
                          }
                        }}
                      >
                        Simulate fare
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                  {pkg.extraPolicies.map((pol) => (
                    <span key={pol.label}>
                      {pol.label}:{" "}
                      <strong className="font-mono text-foreground">
                        {formatInrFromPaise(pol.amountPaise)}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-md border border-border bg-surface p-4">
        <form
          onSubmit={handleSaveCap}
          className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-foreground">
              Global Max Surge Ceiling
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Total fare multiplier ceiling over base fare (10000 bps = 1.00x,
              15000 bps = 1.50x max fare).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Max surge multiplier in basis points"
              type="number"
              min={10000}
              max={30000}
              value={maxCapInput}
              onChange={(e) => setMaxCapInput(e.target.value)}
              className="w-28 font-mono tabular-nums"
            />
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              ({((Number.parseInt(maxCapInput, 10) || 10000) / 10000).toFixed(2)}x cap)
            </span>
            <Button type="submit" disabled={isPending}>
              Save cap
            </Button>
          </div>
        </form>
      </section>

      {feedback && !drawerOpen ? (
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

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Pricing Rules ({rules.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Evaluated in ascending priority order, then clamped by global
                max surge cap.
              </p>
            </div>
            <Button type="button" onClick={openNewRule}>
              Add rule
            </Button>
          </div>

          {rules.length === 0 ? (
            <EmptyState
              title="No dynamic pricing rules"
              description="Create low-inventory surge, weekend surcharge, or festive date-range rules."
            />
          ) : (
            <div className="space-y-2.5">
              {rules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-md border border-border bg-surface p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                          #{rule.priority}
                        </span>
                        <h3 className="text-sm font-bold text-foreground">
                          {rule.name}
                        </h3>
                        <Badge tone={rule.isEnabled ? "emerald" : "neutral"}>
                          {rule.isEnabled ? "Enabled" : "Paused"}
                        </Badge>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                        {rule.ruleType}
                        {rule.multiplierBps !== 0
                          ? ` • ${rule.multiplierBps > 0 ? "+" : ""}${formatCommissionPctFromBps(rule.multiplierBps)}`
                          : ""}
                        {rule.flatAdjustmentPaise !== 0
                          ? ` • ${rule.flatAdjustmentPaise > 0 ? "+" : ""}${formatInrFromPaise(rule.flatAdjustmentPaise)}`
                          : ""}
                        {rule.ruleType === "LOW_INVENTORY_SURGE"
                          ? ` • <= ${rule.thresholdPct ?? 10}% seats left`
                          : ""}
                      </p>
                      {rule.validFromIso || rule.validUntilIso ? (
                        <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
                          Window:{" "}
                          {rule.validFromIso
                            ? formatIstDateTime(rule.validFromIso)
                            : "Any"}{" "}
                          -&gt;{" "}
                          {rule.validUntilIso
                            ? formatIstDateTime(rule.validUntilIso)
                            : "Any"}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() => handleNudgePriority(rule, -10)}
                        title="Higher priority (smaller number)"
                      >
                        Up
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() => handleNudgePriority(rule, 10)}
                        title="Lower priority (larger number)"
                      >
                        Down
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={isPending}
                        onClick={() => handleToggle(rule)}
                      >
                        {rule.isEnabled ? "Disable" : "Enable"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => openEditRule(rule)}
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="lg:col-span-5">
          <div className="sticky top-20 space-y-4 rounded-md border border-border bg-surface p-5">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-bold text-foreground">
                Live Fare Preview Simulator
              </h2>
              <p className="text-xs text-muted-foreground">
                Tests enabled rules against sample trip inventory and timing
                using the live pricing engine.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Base Fare (Rs.)
                </label>
                <Input
                  type="number"
                  min={1}
                  value={previewBaseRupees}
                  onChange={(e) => setPreviewBaseRupees(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Vehicle Type
                </label>
                <select
                  value={previewVehicleType}
                  onChange={(e) =>
                    setPreviewVehicleType(
                      e.target.value as "LUXURY_BUS" | "PRIVATE_CAR",
                    )
                  }
                  className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-xs text-foreground"
                >
                  <option value="LUXURY_BUS">Luxury Bus</option>
                  <option value="PRIVATE_CAR">Private Car</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Total Seats
                </label>
                <Input
                  type="number"
                  min={1}
                  value={previewTotalSeats}
                  onChange={(e) => setPreviewTotalSeats(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-foreground">
                  Available Seats
                </label>
                <Input
                  type="number"
                  min={0}
                  value={previewAvailableSeats}
                  onChange={(e) => setPreviewAvailableSeats(e.target.value)}
                  className="font-mono tabular-nums"
                />
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-semibold text-foreground">
                  Route Scope
                </label>
                <select
                  value={previewRouteId}
                  onChange={(e) => setPreviewRouteId(e.target.value)}
                  className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-xs text-foreground"
                >
                  {routes.length === 0 ? (
                    <option value="sample-route">Sample Route</option>
                  ) : (
                    routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} — {r.nameEn}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="col-span-2">
                <label className="mb-1 block font-semibold text-foreground">
                  Departure (IST — tests Weekend & Festive windows)
                </label>
                <Input
                  type="datetime-local"
                  value={previewDepIst}
                  onChange={(e) => setPreviewDepIst(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2 rounded-sm border border-border bg-surface-raised p-3 text-xs">
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-muted-foreground">Base fare</span>
                <span className="font-semibold text-foreground">
                  {formatInrFromPaise(liveCalculation.baseFarePaise)}
                </span>
              </div>

              {liveCalculation.appliedRules.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  No rules matched this sample trip configuration.
                </p>
              ) : (
                liveCalculation.appliedRules.map((ar, idx) => (
                  <div
                    key={`${ar.ruleId ?? ar.ruleType}-${idx}`}
                    className="flex justify-between font-mono tabular-nums text-[11px]"
                  >
                    <span className="text-text-secondary">
                      {ar.name} ({ar.ruleType})
                    </span>
                    <span className="font-semibold text-foreground">
                      {ar.deltaPaise >= 0 ? "+" : ""}
                      {formatInrFromPaise(ar.deltaPaise)}
                    </span>
                  </div>
                ))
              )}

              <div className="flex justify-between border-t border-border pt-2 font-mono tabular-nums">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold text-foreground">
                  {formatInrFromPaise(liveCalculation.subtotalBeforeGstPaise)}
                </span>
              </div>
              <div className="flex justify-between font-mono tabular-nums">
                <span className="text-muted-foreground">
                  GST ({formatCommissionPctFromBps(gstRateBps)})
                </span>
                <span className="text-foreground">
                  {formatInrFromPaise(liveCalculation.gstPaise)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm font-bold tabular-nums">
                <span className="text-foreground">Final Pilgrim Fare</span>
                <span className="text-foreground">
                  {formatInrFromPaise(liveCalculation.finalInclusivePaise)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingRuleId ? "Edit Pricing Rule" : "Add Pricing Rule"}
        subtitle="Changes immediately reflect in the live simulator and customer search results."
      >
        <form onSubmit={handleSaveRule} className="space-y-4">
          {feedback ? (
            <p className="rounded-sm border border-rose-700/35 bg-[var(--danger-bg)] px-3 py-2 text-xs text-danger">
              {feedback.text}
            </p>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Rule Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Last 10% Seats Surge"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Rule Type
              </label>
              <select
                value={ruleType}
                onChange={(e) =>
                  setRuleType(
                    e.target.value as AdminPricingRuleRow["ruleType"],
                  )
                }
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="LOW_INVENTORY_SURGE">Low Inventory Surge</option>
                <option value="FESTIVE_MULTIPLIER">Festive Multiplier</option>
                <option value="WEEKEND_SURCHARGE">Weekend Surcharge</option>
                <option value="FLAT_ADJUSTMENT">Flat Adjustment</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Priority (lower runs first)
              </label>
              <Input
                type="number"
                min={1}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="font-mono tabular-nums"
                required
              />
            </div>
          </div>

          {ruleType === "LOW_INVENTORY_SURGE" ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Trigger Threshold (% seats remaining &lt;=)
              </label>
              <Input
                type="number"
                min={0}
                max={100}
                value={thresholdPct}
                onChange={(e) => setThresholdPct(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Multiplier (bps, e.g. 1500 = +15%)
              </label>
              <Input
                type="number"
                min={-5000}
                max={10000}
                value={multiplierBps}
                onChange={(e) => setMultiplierBps(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Flat Adjustment (Rs., optional)
              </label>
              <Input
                type="number"
                value={flatRupees}
                onChange={(e) => setFlatRupees(e.target.value)}
                className="font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Valid From (IST, optional)
              </label>
              <Input
                type="datetime-local"
                value={validFromIst}
                onChange={(e) => setValidFromIst(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Valid Until (IST, optional)
              </label>
              <Input
                type="datetime-local"
                value={validUntilIst}
                onChange={(e) => setValidUntilIst(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Route Scope (optional)
              </label>
              <select
                value={routeIdScope}
                onChange={(e) => setRouteIdScope(e.target.value)}
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="">All Routes</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-foreground">
                Vehicle Scope (optional)
              </label>
              <select
                value={vehicleScope}
                onChange={(e) =>
                  setVehicleScope(
                    e.target.value as "" | "LUXURY_BUS" | "PRIVATE_CAR",
                  )
                }
                className="min-h-[44px] w-full rounded-sm border border-border bg-surface px-2 text-sm text-foreground"
              >
                <option value="">All Vehicles</option>
                <option value="LUXURY_BUS">Luxury Bus</option>
                <option value="PRIVATE_CAR">Private Car</option>
              </select>
            </div>
          </div>

          <label className="flex min-h-[44px] items-center gap-2 text-xs font-semibold text-foreground">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
            />
            Rule is enabled
          </label>

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Saving..." : "Save pricing rule"}
          </Button>
        </form>
      </Drawer>
    </div>
  );
}

