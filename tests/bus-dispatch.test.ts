import { describe, expect, it } from "vitest";
import {
  buildPersonalizedDispatchMessage,
  formatIndianWhatsAppPhone,
  groupManifestRowsByBooking,
  parseBoardingStopTiming,
  shiftTimeLabel,
} from "@/lib/notifications/bus-dispatch";
import { renderNotificationEmail } from "@/lib/notifications/smtp-notifier";
import { broadcastBusDispatchSchema } from "@/lib/validation/admin";

describe("Personalized Bus Dispatch & Broadcast Service", () => {
  it("parses stop name and pickup timing accurately", () => {
    const borivali = parseBoardingStopTiming(
      "Borivali – Gokul Hotel, Chamunda Circle · 4:45 AM",
    );
    expect(borivali.stopName).toBe("Borivali – Gokul Hotel, Chamunda Circle");
    expect(borivali.timingLabel).toBe("4:45 AM");
    expect(borivali.sortMinutes).toBe(4 * 60 + 45);

    const sion = parseBoardingStopTiming("Sion – Circle · 5:55 AM");
    expect(sion.stopName).toBe("Sion – Circle");
    expect(sion.timingLabel).toBe("5:55 AM");
    expect(sion.sortMinutes).toBeGreaterThan(borivali.sortMinutes);
  });

  it("shifts 12-hour pickup timings cleanly across hours and AM/PM", () => {
    expect(shiftTimeLabel("5:55 AM", 0)).toBe("5:55 AM");
    expect(shiftTimeLabel("5:55 AM", 15)).toBe("6:10 AM");
    expect(shiftTimeLabel("4:45 AM", -15)).toBe("4:30 AM");
    expect(shiftTimeLabel("11:50 AM", 20)).toBe("12:10 PM");
    expect(shiftTimeLabel(null, 15)).toBeNull();
  });

  it("normalizes Indian mobile numbers to E.164 digits for wa.me & Cloud API", () => {
    expect(formatIndianWhatsAppPhone("98201 12345")).toBe("919820112345");
    expect(formatIndianWhatsAppPhone("+91-98201-12345")).toBe("919820112345");
    expect(formatIndianWhatsAppPhone("09820112345")).toBe("919820112345");
  });

  it("groups multi-seat bookings to 1 primary contact sorted by earliest pickup", () => {
    const grouped = groupManifestRowsByBooking([
      {
        bookingId: "b-sion",
        tripId: "trip-1",
        seatNumber: "10",
        customerName: "Sion Family",
        customerPhone: "9820111111",
        customerEmail: "sion@example.com",
        boardingStopName: "Sion – Circle · 5:55 AM",
        droppingStopName: "Sion",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
        bookingStatus: "CONFIRMED",
      },
      {
        bookingId: "b-borivali",
        tripId: "trip-1",
        seatNumber: "A",
        customerName: "Borivali Family",
        customerPhone: "9820222222",
        customerEmail: "borivali@example.com",
        boardingStopName: "Borivali – Gokul Hotel, Chamunda Circle · 4:45 AM",
        droppingStopName: "Borivali",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
        bookingStatus: "CONFIRMED",
      },
      {
        bookingId: "b-borivali",
        tripId: "trip-1",
        seatNumber: "B",
        customerName: "Borivali Family",
        customerPhone: "9820222222",
        customerEmail: "borivali@example.com",
        boardingStopName: "Borivali – Gokul Hotel, Chamunda Circle · 4:45 AM",
        droppingStopName: "Borivali",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
        bookingStatus: "CONFIRMED",
      },
      {
        bookingId: "b-cancelled",
        tripId: "trip-1",
        seatNumber: "14",
        customerName: "Cancelled Guest",
        customerPhone: "9820333333",
        customerEmail: "cancelled@example.com",
        boardingStopName: "Dadar – Veer Kotwal Udyan · 5:45 AM",
        droppingStopName: "Sion",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
        bookingStatus: "CANCELLED",
      },
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.bookingId).toBe("b-borivali");
    expect(grouped[0]?.seats).toEqual(["A", "B"]);
    expect(grouped[0]?.passengerCount).toBe(2);
    expect(grouped[1]?.bookingId).toBe("b-sion");
    expect(grouped[1]?.seats).toEqual(["10"]);
  });

  it("personalizes pickup point & time per booking while sharing the same bus number", () => {
    const sharedBus = {
      busNumber: "MH-04-FK-4512",
      driverName: "Suresh Patil",
      driverPhone: "9820100001",
      tourManagerName: "Ramesh Kulkarni",
      tourManagerPhone: "9820100002",
      timingShiftMinutes: 15,
      customMessage: "Carry Aadhaar ID.",
    };

    const sionMsg = buildPersonalizedDispatchMessage(
      {
        bookingId: "b-sion",
        tripId: "trip-1",
        customerName: "Rajesh Sharma",
        customerPhone: "9820111111",
        customerEmail: "rajesh@example.com",
        boardingStopName: "Sion – Circle · 5:55 AM",
        droppingStopName: "Sion",
        seats: ["10", "11"],
        passengerCount: 2,
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
      },
      sharedBus,
    );

    const borivaliMsg = buildPersonalizedDispatchMessage(
      {
        bookingId: "b-borivali",
        tripId: "trip-1",
        customerName: "Meena Joshi",
        customerPhone: "9820222222",
        customerEmail: "meena@example.com",
        boardingStopName: "Borivali – Gokul Hotel, Chamunda Circle · 4:45 AM",
        droppingStopName: "Borivali",
        seats: ["A"],
        passengerCount: 1,
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        routeCode: "MUM-ASHTA-01",
        departureTimeIso: "2027-01-12T00:15:00.000Z",
      },
      sharedBus,
    );

    // Same bus number & crew
    expect(sionMsg.whatsappText).toContain("MH-04-FK-4512");
    expect(borivaliMsg.whatsappText).toContain("MH-04-FK-4512");
    expect(sionMsg.whatsappText).toContain("Suresh Patil (9820100001)");

    // Personalized pickup & shifted timing per passenger
    expect(sionMsg.stopName).toBe("Sion – Circle");
    expect(sionMsg.adjustedTimingLabel).toBe("6:10 AM");
    expect(sionMsg.whatsappText).toContain("Sion – Circle");
    expect(sionMsg.whatsappText).toContain("6:10 AM");
    expect(sionMsg.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919820111111\?text=/);
    expect(sionMsg.smsUrl).toMatch(/^sms:\+919820111111\?body=/);

    expect(borivaliMsg.stopName).toBe("Borivali – Gokul Hotel, Chamunda Circle");
    expect(borivaliMsg.adjustedTimingLabel).toBe("5:00 AM");
    expect(borivaliMsg.whatsappText).toContain("5:00 AM");
  });

  it("renders a structured HTML and text email for TRIP_BUS_DISPATCH events", () => {
    const rendered = renderNotificationEmail({
      id: "outbox-1",
      eventType: "TRIP_BUS_DISPATCH",
      channel: "EMAIL",
      recipient: "rajesh@example.com",
      subject: "Ajinkya Tours — Bus & Boarding Details (12 Jan 2027)",
      payload: {
        customerName: "Rajesh Sharma",
        routeName: "Ashtavinayak – Jejuri – Balaji (3 Days)",
        boardingPoint: "Sion – Circle",
        pickupTime: "5:55 AM",
        seats: ["10", "11"],
        busNumber: "MH-04-FK-4512",
        driverName: "Suresh Patil",
        driverPhone: "9820100001",
        tourManagerName: "Ramesh Kulkarni",
        tourManagerPhone: "9820100002",
        customMessage: "Carry Aadhaar ID.",
      },
    });

    expect(rendered.html).toContain("Bus &amp; Boarding Details");
    expect(rendered.html).toContain("Sion – Circle");
    expect(rendered.html).toContain("5:55 AM");
    expect(rendered.html).toContain("MH-04-FK-4512");
    expect(rendered.text).toContain("Your Pickup Point: Sion – Circle");
    expect(rendered.text).toContain("Bus Number: MH-04-FK-4512");
  });

  it("validates broadcastBusDispatchSchema requirements", () => {
    const valid = broadcastBusDispatchSchema.safeParse({
      tripId: "11111111-1111-4111-8111-111111111111",
      busNumber: "MH-04-FK-4512",
      sendEmail: true,
      sendWhatsappApi: false,
      sendSmsGateway: false,
    });
    expect(valid.success).toBe(true);

    const noChannels = broadcastBusDispatchSchema.safeParse({
      tripId: "11111111-1111-4111-8111-111111111111",
      busNumber: "MH-04-FK-4512",
      sendEmail: false,
      sendWhatsappApi: false,
      sendSmsGateway: false,
    });
    expect(noChannels.success).toBe(false);

    const emptyDetails = broadcastBusDispatchSchema.safeParse({
      tripId: "11111111-1111-4111-8111-111111111111",
      timingShiftMinutes: 0,
      sendEmail: true,
    });
    expect(emptyDetails.success).toBe(false);
  });
});
