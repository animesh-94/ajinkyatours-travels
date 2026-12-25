"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireAdminAction } from "@/lib/auth/guards";
import {
  adminDirectBookSchema,
  adminHoldSeatsSchema,
  adminReleaseHoldSchema,
  createAdminDirectBooking,
  createAdminSeatHold,
  getAdminTripSeatConsole,
  releaseAdminSeatHold,
} from "@/lib/admin/admin-booking";

function revalidateBookingSurfaces(tripId?: string) {
  revalidatePath("/admin/book");
  revalidatePath("/admin/schedule");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin");
  revalidatePath("/broker/book");
  revalidatePath("/packages", "layout");
  revalidatePath("/");
  if (tripId) {
    revalidatePath(`/trips/${tripId}`);
  }
}

export async function adminLoadTripConsoleAction(tripId: string) {
  try {
    await requireAdminAction();
    const db = getDb();
    const data = await getAdminTripSeatConsole(db, tripId);
    if (!data) {
      return { ok: false as const, error: "Trip not found or no longer active." };
    }
    return { ok: true as const, data };
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to load bus seat map.",
    };
  }
}

export async function adminHoldSeatsAction(rawInput: unknown) {
  try {
    const admin = await requireAdminAction();
    const parsed = adminHoldSeatsSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Check hold details.",
      };
    }

    const db = getDb();
    const res = await createAdminSeatHold(db, parsed.data, admin.userId);
    if (!res.ok) return res;

    revalidateBookingSurfaces(parsed.data.tripId);
    return res;
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to hold seats.",
    };
  }
}

export async function adminReleaseHoldAction(rawInput: unknown) {
  try {
    const admin = await requireAdminAction();
    const parsed = adminReleaseHoldSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message ?? "Invalid release request.",
      };
    }

    const db = getDb();
    const res = await releaseAdminSeatHold(db, parsed.data, admin.userId);
    if (!res.ok) return res;

    revalidateBookingSurfaces(res.tripId);
    return res;
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to release hold.",
    };
  }
}

export async function adminBookSeatsAction(rawInput: unknown) {
  try {
    const admin = await requireAdminAction();
    const parsed = adminDirectBookSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false as const,
        error:
          parsed.error.issues[0]?.message ?? "Check booking & passenger details.",
      };
    }

    const db = getDb();
    const res = await createAdminDirectBooking(db, parsed.data, admin.userId);
    if (!res.ok) return res;

    revalidateBookingSurfaces(parsed.data.tripId);
    return res;
  } catch (err) {
    return {
      ok: false as const,
      error: err instanceof Error ? err.message : "Failed to confirm booking.",
    };
  }
}
