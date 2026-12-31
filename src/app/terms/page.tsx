import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `Terms & Conditions — ${SITE_CONFIG.brandName}`,
  description:
    "Booking terms, reporting schedules, published tour tariffs, and cancellation/refund policy for Ajinkya Tours & Travels.",
  alternates: {
    canonical: "/terms",
  },
};

const SECTIONS = [
  {
    title: "1. Reservations & Seat Holds",
    points: [
      `Bookings are confirmed only after successful online payment through Razorpay or direct confirmation at our Dadar, Mumbai booking desk (${SITE_CONFIG.officeAddressEn}).`,
      `Seats selected on the 2x2 AC Luxury Coach layout are held exclusively for ${Math.round(SITE_CONFIG.bookingRules.holdDurationSeconds / 60)} minutes while completing checkout.`,
      `Book any number of available seats in a single online checkout (including family and group bookings). For custom charter buses, call ${SITE_CONFIG.supportPhone}.`,
    ],
  },
  {
    title: "2. Fares, Broker Coupons & Billing",
    points: [
      "Published per-person tariffs cover 2x2 Push-Back AC Luxury Bus travel (Mumbai to Mumbai), scheduled hotel accommodation (Pune 2 Nights for 3-Day Ashtavinayak & Shastrokta tours; Ozar/Narayangaon 1 Night for 2-Day Ashtavinayak), and breakfast, lunch & dinner as listed on each package page.",
      `Every seat booked online or through a verified travel agent / broker receives an instant ₹${SITE_CONFIG.bookingRules.instantCheckoutDiscountPaise / 100} per-seat discount applied at checkout.`,
      `All confirmed online bookings receive an official digital e-ticket and payment receipt issued under ${SITE_CONFIG.legalEntityName}.`,
    ],
  },
  {
    title: "3. Boarding, Pickups & Identification",
    points: [
      "Passengers must report at their selected Mumbai, Thane, or Navi Mumbai pickup point (starting from Borivali – Gokul Hotel, Chamunda Circle at 4:45 AM through Kalamboli McDonald's at 8:00 AM) at least 15 minutes before the scheduled pickup timing.",
      "Every passenger must carry a valid government-issued photo ID (Aadhaar, PAN, Passport, or Voter ID) for hotel check-in and travel verification.",
      "Return drop-offs are available at Sion, Bandra, Borivali / Anywhere along Western Expressway (till Borivali), and Anywhere along Eastern Expressway.",
    ],
  },
  {
    title: "4. Cancellation & Refund Policy",
    points: [
      "Cancellations requested more than 72 hours prior to scheduled departure incur a 20% cancellation charge (80% refunded back to the original payment method within 5–7 business days via Razorpay).",
      "Cancellations requested within 72 hours of scheduled departure or no-shows at the scheduled boarding point are non-refundable (no refund).",
      "If Ajinkya Tours cancels a scheduled departure due to force majeure or operational reasons, affected passengers receive a 100% full refund or complimentary transfer to the next batch.",
    ],
  },
  {
    title: "5. Itinerary & Temple Darshan Guidelines",
    points: [
      "Temple darshan queues, VIP pass availability, abhishek dakshina, and Lenyadri doli/ropeway charges are governed by local temple trusts and are excluded from the package fare.",
      "Ajinkya Tours reserves the right to adjust darshan sequence or halt timings due to highway traffic, weather conditions, or festival crowd advisories while completing all listed shrines wherever safely possible.",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <div className="bg-[#F5F5F7] text-[#1A1614]">
      <div className="mx-auto max-w-[960px] space-y-8 px-4 py-12 sm:px-6">
        <header className="border-b border-zinc-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A3412]">
            Legal &amp; Booking Policy
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Applies to all online and office bookings made with{" "}
            <strong className="font-semibold text-zinc-900">
              {SITE_CONFIG.legalEntityName}
            </strong>{" "}
            on{" "}
            <Link href="/" className="text-[#9A3412] underline">
              bookashtavinayakyatra.com
            </Link>
            .
          </p>
        </header>

        <div className="space-y-6">
          {SECTIONS.map((section) => (
            <section
              key={section.title}
              className="rounded-lg border border-zinc-200 bg-white p-6"
            >
              <h2 className="text-lg font-bold text-zinc-900">
                {section.title}
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-sm text-zinc-600">
          <p>
            Questions? Call{" "}
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="font-semibold text-zinc-900 underline"
            >
              {SITE_CONFIG.supportPhone}
            </a>{" "}
            or email{" "}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-semibold text-zinc-900 underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/cancellation-policy"
              className="text-[#9A3412] underline"
            >
              Cancellation Policy
            </Link>
            <Link href="/privacy" className="text-[#9A3412] underline">
              Privacy Policy
            </Link>
            <Link href="/contact" className="text-[#9A3412] underline">
              Contact Us
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
