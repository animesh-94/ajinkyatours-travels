import { SITE_CONFIG } from "@/config/site";
import { formatIstDate } from "@/lib/time";

export interface ParsedBoardingStop {
  stopName: string;
  timingLabel: string | null;
  sortMinutes: number;
}

export interface BusDispatchDetailsInput {
  busNumber?: string;
  driverName?: string;
  driverPhone?: string;
  tourManagerName?: string;
  tourManagerPhone?: string;
  timingShiftMinutes?: number;
  customMessage?: string;
  subjectOverride?: string;
}

export interface DispatchBookingRecipient {
  bookingId: string;
  tripId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  boardingStopName: string;
  droppingStopName: string;
  seats: string[];
  passengerCount: number;
  routeName: string;
  routeCode: string;
  departureTimeIso: string;
}

export interface PersonalizedDispatchMessage {
  subject: string;
  stopName: string;
  baseTimingLabel: string | null;
  adjustedTimingLabel: string | null;
  whatsappText: string;
  smsText: string;
  whatsappUrl: string;
  smsUrl: string;
  phoneE164Digits: string;
}

/**
 * Parses a stop string like "Sion – Circle · 5:55 AM" into its stop name,
 * formatted timing label, and sortable minute-of-day value.
 */
export function parseBoardingStopTiming(rawStopName: string): ParsedBoardingStop {
  const cleaned = rawStopName.trim();
  if (!cleaned) {
    return { stopName: "Scheduled Pickup Point", timingLabel: null, sortMinutes: 9999 };
  }

  const timeMatch = cleaned.match(/(\d{1,2}:\d{2}\s*(?:AM|PM))/i);
  if (!timeMatch) {
    return { stopName: cleaned, timingLabel: null, sortMinutes: 9999 };
  }

  const timingLabel = timeMatch[1]!.replace(/\s+/g, " ").toUpperCase();
  const stopName = cleaned
    .replace(timeMatch[0], "")
    .replace(/[·|•—–-]\s*$/u, "")
    .replace(/^\s*[·|•—–-]/u, "")
    .replace(/\s*\(\s*\)\s*/g, " ")
    .trim();

  const sortMinutes = parse12HourToMinutes(timingLabel) ?? 9999;

  return {
    stopName: stopName || cleaned,
    timingLabel,
    sortMinutes,
  };
}

function parse12HourToMinutes(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = Number.parseInt(match[1]!, 10);
  const minutes = Number.parseInt(match[2]!, 10);
  const period = match[3]!.toUpperCase();
  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 1 ||
    hours > 12 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  if (period === "AM") {
    if (hours === 12) hours = 0;
  } else {
    if (hours !== 12) hours += 12;
  }

  return hours * 60 + minutes;
}

function formatMinutesTo12Hour(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const mins = normalized % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

/**
 * Shifts a 12-hour pickup timing like "5:55 AM" by `shiftMinutes` (e.g. +15 -> "6:10 AM").
 */
export function shiftTimeLabel(
  timingLabel: string | null,
  shiftMinutes: number,
): string | null {
  if (!timingLabel) return null;
  const safeShift = Number.isFinite(shiftMinutes) ? Math.trunc(shiftMinutes) : 0;
  if (safeShift === 0) return timingLabel;

  const baseMinutes = parse12HourToMinutes(timingLabel);
  if (baseMinutes === null) return timingLabel;
  return formatMinutesTo12Hour(baseMinutes + safeShift);
}

/**
 * Normalizes an Indian mobile number to digits-only E.164 (e.g. "919876543210")
 * for WhatsApp `wa.me` links and Meta WhatsApp Cloud API.
 */
export function formatIndianWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `91${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  return digits;
}

/**
 * Builds the personalized Email subject, WhatsApp message, SMS text,
 * and zero-cost `wa.me` / `sms:` links for one primary booking recipient.
 */
export function buildPersonalizedDispatchMessage(
  recipient: DispatchBookingRecipient,
  details: BusDispatchDetailsInput,
): PersonalizedDispatchMessage {
  const parsedStop = parseBoardingStopTiming(recipient.boardingStopName);
  const shiftMinutes = Math.trunc(details.timingShiftMinutes ?? 0);
  const adjustedTimingLabel = shiftTimeLabel(
    parsedStop.timingLabel,
    shiftMinutes,
  );
  const departureDateLabel = formatIstDate(recipient.departureTimeIso);
  const seatsLabel =
    recipient.seats.length > 0 ? recipient.seats.join(", ") : "Confirmed";

  const busNumber = details.busNumber?.trim() || "";
  const driverName = details.driverName?.trim() || "";
  const driverPhone = details.driverPhone?.trim() || "";
  const managerName = details.tourManagerName?.trim() || "";
  const managerPhone = details.tourManagerPhone?.trim() || "";
  const customNote = details.customMessage?.trim() || "";

  const subject =
    details.subjectOverride?.trim() ||
    `${SITE_CONFIG.brandName} — Bus & Boarding Details (${departureDateLabel})`;

  const shiftBadge =
    shiftMinutes > 0
      ? ` (revised +${shiftMinutes} mins)`
      : shiftMinutes < 0
        ? ` (revised ${shiftMinutes} mins earlier)`
        : "";

  const driverLine =
    driverName && driverPhone
      ? `${driverName} (${driverPhone})`
      : driverName || driverPhone;

  const managerLine =
    managerName && managerPhone
      ? `${managerName} (${managerPhone})`
      : managerName || managerPhone;

  const waLines: string[] = [
    `*${SITE_CONFIG.brandName} — Bus & Boarding Details*`,
    "",
    `Namaskar ${recipient.customerName} ji,`,
    `Your boarding details for *${recipient.routeName}* are confirmed:`,
    "",
    `*Travel Date:* ${departureDateLabel}`,
    `*Booked Seats:* ${seatsLabel}`,
    `*Your Pickup Point:* ${parsedStop.stopName}`,
  ];

  if (adjustedTimingLabel) {
    waLines.push(
      `*Your Pickup Time:* ${adjustedTimingLabel}${shiftBadge} _(Please report 15 mins early)_`,
    );
  }
  if (busNumber) {
    waLines.push(`*Bus Number:* ${busNumber}`);
  }
  if (driverLine) {
    waLines.push(`*Driver:* ${driverLine}`);
  }
  if (managerLine) {
    waLines.push(`*Tour Manager:* ${managerLine}`);
  }
  if (customNote) {
    waLines.push("", `*Important Note:* ${customNote}`);
  }
  waLines.push(
    "",
    `Helpline: ${SITE_CONFIG.supportPhone} | Emergency: ${SITE_CONFIG.emergencyPhone}`,
  );

  const whatsappText = waLines.join("\n");

  const smsLines: string[] = [
    `${SITE_CONFIG.brandName} — Bus & Boarding Details`,
    `Namaskar ${recipient.customerName} ji,`,
    `Tour: ${recipient.routeName} (${departureDateLabel})`,
    `Seats: ${seatsLabel}`,
    `Pickup: ${parsedStop.stopName}${adjustedTimingLabel ? ` at ${adjustedTimingLabel}${shiftBadge}` : ""} (Report 15 mins early)`,
  ];
  if (busNumber) smsLines.push(`Bus No: ${busNumber}`);
  if (driverLine) smsLines.push(`Driver: ${driverLine}`);
  if (managerLine) smsLines.push(`Tour Manager: ${managerLine}`);
  if (customNote) smsLines.push(`Note: ${customNote}`);
  smsLines.push(`Help: ${SITE_CONFIG.supportPhone}`);

  const smsText = smsLines.join("\n");

  const phoneE164Digits = formatIndianWhatsAppPhone(recipient.customerPhone);
  const whatsappUrl = `https://wa.me/${phoneE164Digits}?text=${encodeURIComponent(whatsappText)}`;
  const smsUrl = `sms:+${phoneE164Digits}?body=${encodeURIComponent(smsText)}`;

  return {
    subject,
    stopName: parsedStop.stopName,
    baseTimingLabel: parsedStop.timingLabel,
    adjustedTimingLabel,
    whatsappText,
    smsText,
    whatsappUrl,
    smsUrl,
    phoneE164Digits,
  };
}

/**
 * Groups seat-level manifest rows into one primary-contact recipient per booking,
 * sorted chronologically by pickup stop timing (earliest Mumbai pickup first).
 */
export function groupManifestRowsByBooking(
  rows: Array<{
    bookingId: string;
    tripId: string;
    seatNumber: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    boardingStopName: string;
    droppingStopName: string;
    routeName: string;
    routeCode: string;
    departureTimeIso: string;
    bookingStatus: string;
  }>,
): DispatchBookingRecipient[] {
  const byBooking = new Map<string, DispatchBookingRecipient>();

  for (const row of rows) {
    if (row.bookingStatus !== "CONFIRMED") continue;
    const existing = byBooking.get(row.bookingId);
    if (existing) {
      if (row.seatNumber && row.seatNumber !== "PKG" && !existing.seats.includes(row.seatNumber)) {
        existing.seats.push(row.seatNumber);
      }
      existing.passengerCount += 1;
    } else {
      byBooking.set(row.bookingId, {
        bookingId: row.bookingId,
        tripId: row.tripId,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        customerEmail: row.customerEmail,
        boardingStopName: row.boardingStopName,
        droppingStopName: row.droppingStopName,
        seats: row.seatNumber && row.seatNumber !== "PKG" ? [row.seatNumber] : [],
        passengerCount: 1,
        routeName: row.routeName,
        routeCode: row.routeCode,
        departureTimeIso: row.departureTimeIso,
      });
    }
  }

  return Array.from(byBooking.values()).sort((a, b) => {
    const pa = parseBoardingStopTiming(a.boardingStopName);
    const pb = parseBoardingStopTiming(b.boardingStopName);
    if (pa.sortMinutes !== pb.sortMinutes) {
      return pa.sortMinutes - pb.sortMinutes;
    }
    return a.customerName.localeCompare(b.customerName);
  });
}
