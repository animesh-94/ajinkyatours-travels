import { describe, expect, it } from "vitest";
import { formatMessage, getMessages } from "@/i18n";
import { formatCommissionPctFromBps, formatInrFromPaise } from "@/lib/money";
import { formatDurationMinutes, formatIstTime } from "@/lib/time";

describe("Phase 1 formatters and i18n", () => {
  it("formats integer paise to INR cleanly without floats in storage", () => {
    expect(formatInrFromPaise(2600000)).toBe("Rs. 26,000");
    expect(formatInrFromPaise(299250)).toBe("Rs. 2,992.50");
    expect(formatInrFromPaise(0)).toBe("Rs. 0");
  });

  it("formats basis points to percentage strings", () => {
    expect(formatCommissionPctFromBps(800)).toBe("8%");
    expect(formatCommissionPctFromBps(750)).toBe("7.50%");
  });

  it("formats UTC ISO timestamps in Asia/Kolkata", () => {
    expect(formatIstTime("2026-11-22T00:00:00.000Z")).toMatch(/5:30\s*am/i);
    expect(formatDurationMinutes(150)).toBe("2h 30m");
  });

  it("provides English and Marathi message bundles with interpolation", () => {
    const en = getMessages("en");
    const mr = getMessages("mr");
    expect(
      formatMessage(en.trip.seatsLeft, { count: 4, total: 36 }),
    ).toBe("4 of 36 seats available");
    expect(
      formatMessage(mr.trip.seatsLeft, { count: 4, total: 36 }),
    ).toBe("36 पैकी 4 जागा उपलब्ध");
  });
});

