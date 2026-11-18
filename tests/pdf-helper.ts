import { generateTicketPdf } from "@/lib/booking/pdf";

export async function generatePdfBytesCheck(): Promise<Uint8Array> {
  return generateTicketPdf({
    pnr: "AT261122AABBCC",
    status: "CONFIRMED",
    customerName: "Rajesh Kulkarni",
    customerPhone: "9822045123",
    customerEmail: "rajesh@example.com",
    routeNameEn: "Pune Swargate to Morgaon & Ashtavinayak (2-Day)",
    routeNameMr: "पुणे स्वारगेट ते मोरगाव आणि अष्टविनायक (२ दिवस)",
    vehicleName: "Volvo B11R Multi-Axle",
    vehicleRegistration: "MH-12-TR-4581",
    acType: "AC",
    departureTimeIso: "2026-11-22T00:00:00.000Z",
    arrivalTimeIso: "2026-11-23T15:30:00.000Z",
    boardingPoint: "Pune Swargate Stand",
    droppingPoint: "Pune Swargate Stand",
    baseFareTotalPaise: 285000,
    pricingAdjustmentPaise: 0,
    gstPaise: 14250,
    totalAmountPaise: 299250,
    canSelfCancel: true,
    refundStatus: null,
    passengers: [
      {
        seatNumber: "L1",
        passengerName: "Sunita Kulkarni",
        passengerAge: 48,
        passengerGender: "FEMALE",
      },
    ],
  });
}

