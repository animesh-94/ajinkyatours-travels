import { notFound } from "next/navigation";
import { TicketConfirmation } from "@/components/booking/ticket-confirmation";
import type { BookingTicketView } from "@/lib/booking/queries";

export const dynamic = "force-dynamic";

const SAMPLE_CONFIRMED_TICKET: BookingTicketView = {
  pnr: "AJT2611268421",
  status: "CONFIRMED",
  customerName: "Rajesh Kulkarni",
  customerPhone: "9822045123",
  customerEmail: "rajesh.kulkarni@example.com",
  routeNameEn: "Ashtavinayak – Jejuri – Prati Balaji (3 Days)",
  routeNameMr: "अष्टविनायक – जेजुरी – प्रतिबालाजी (३ दिवस)",
  vehicleName: "Ajinkya 2x2 AC Luxury Bus (AC Room Package)",
  vehicleRegistration: "MH12AT2002",
  acType: "AC",
  departureTimeIso: "2026-11-27T23:00:00.000Z", // 28 Nov 04:30 AM IST
  arrivalTimeIso: "2026-11-30T15:30:00.000Z", // 30 Nov 09:00 PM IST
  boardingPoint: "Dadar — Giridhari Sadan / Dadar TT Circle",
  droppingPoint: "Dadar — Dadar TT / Giridhari Sadan Drop",
  baseFareTotalPaise: 1300000, // 2 seats x ₹6,500
  pricingAdjustmentPaise: -65000, // 5% universal instant discount (-₹650)
  gstPaise: 61750, // 5% GST on ₹12,350
  totalAmountPaise: 1296750, // ₹12,967.50 total paid
  canSelfCancel: false,
  refundStatus: null,
  passengers: [
    {
      seatNumber: "A",
      passengerName: "Rajesh Kulkarni",
      passengerAge: 42,
      passengerGender: "MALE",
    },
    {
      seatNumber: "B",
      passengerName: "Sunita Kulkarni",
      passengerAge: 39,
      passengerGender: "FEMALE",
    },
  ],
};

export default function DevReceiptPreviewPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] px-4 py-10 sm:py-14">
      <TicketConfirmation ticket={SAMPLE_CONFIRMED_TICKET} />
    </div>
  );
}
