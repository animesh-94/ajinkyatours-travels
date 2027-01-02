import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `Cancellation & Refund Policy — ${SITE_CONFIG.brandName}`,
  description:
    "Official tour cancellation, date rescheduling, and Razorpay refund policy for Ajinkya Tours & Travels Ashtavinayak Yatra packages from Mumbai.",
  alternates: {
    canonical: "/cancellation-policy",
  },
};

const POLICY_SECTIONS = [
  {
    title: "1. Standard Cancellation Window",
    points: [
      `Cancellations requested more than ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours prior to the scheduled bus departure time incur a 20% cancellation charge (80% refunded to the original payment source).`,
      `Cancellations requested within ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours of scheduled departure are non-refundable (no refund).`,
      "Refunds for online bookings paid via Razorpay (UPI, Credit/Debit Card, or Net Banking) are initiated back to the original payment method within 5–7 business days.",
      "Once a refund is initiated, you will receive an automated confirmation email with the refund reference details.",
    ],
  },
  {
    title: "2. Last-Minute Cancellations & No-Shows",
    points: [
      `Cancellations requested within ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours of scheduled departure are non-refundable (no refund), as 2x2 AC coach seating and Pune / Ozar-Narayangaon hotel rooms are locked in advance for your batch.`,
      "Passengers who miss their scheduled boarding pickup point (Borivali – Gokul Hotel, Chamunda Circle 4:45 AM through Kalamboli 8:00 AM) or fail to board the coach without prior notice are treated as no-shows and are not eligible for a refund.",
      "Partial refunds are not applicable for unused meals, hotel nights, or temple darshans once the tour has commenced.",
    ],
  },
  {
    title: "3. Date Rescheduling & Batch Transfer",
    points: [
      `If you need to postpone your Ashtavinayak Yatra, call our Dadar Head Office more than ${SITE_CONFIG.bookingRules.cancellationCutoffHours} hours before departure to request a transfer to the next available Friday or monthly batch.`,
      "Batch transfers are subject to seat and hotel room availability on the requested departure date. Any fare difference between room categories or packages applies.",
    ],
  },
  {
    title: "4. Cancellation by Ajinkya Tours (Operator Cancellation)",
    points: [
      "In the rare event that Ajinkya Tours cancels a scheduled departure due to severe weather, highway closure, government advisory, or operational force majeure, affected passengers receive a 100% full refund to their original payment method or a complimentary transfer to the next departure.",
    ],
  },
  {
    title: "5. How to Request a Cancellation or Refund",
    points: [
      `Call our Dadar booking desk on ${SITE_CONFIG.supportPhone} or ${SITE_CONFIG.emergencyPhone} (Daily 6:00 AM – 10:00 PM IST), or email ${SITE_CONFIG.supportEmail}.`,
      "Please share your Booking Reference Number, registered passenger mobile number, and seat numbers so our team can process your request promptly.",
      `Office bookings made in cash or offline at ${SITE_CONFIG.officeAddressEn} are refunded via bank transfer/UPI or in person at our Dadar office.`,
    ],
  },
] as const;

export default function CancellationPolicyPage() {
  return (
    <div className="bg-[#F5F5F7] text-zinc-950">
      <div className="mx-auto max-w-[960px] space-y-8 px-4 py-12 sm:px-6">
        <header className="border-b border-zinc-300 pb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#9A0606]">
            Booking &amp; Refund Policy
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="mt-2 text-base text-zinc-800">
            Applies to all online and office Ashtavinayak Yatra bookings with{" "}
            <strong className="font-bold text-zinc-950">
              {SITE_CONFIG.legalEntityName}
            </strong>{" "}
            on{" "}
            <Link href="/" className="font-semibold text-[#9A0606] underline">
              bookashtavinayakyatra.com
            </Link>
            .
          </p>
        </header>

        {/* Quick Summary Table */}
        <section
          aria-label="Cancellation Summary"
          className="overflow-hidden rounded-xl border border-zinc-300 bg-white shadow-sm"
        >
          <div className="border-b border-zinc-200 bg-[#9A0606] px-5 py-3 text-sm font-bold uppercase tracking-wider text-white">
            Quick Refund Summary
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm sm:text-base">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="px-5 py-3.5 font-bold text-zinc-950">
                    Cancellation Timing
                  </th>
                  <th className="px-5 py-3.5 font-bold text-zinc-950">
                    Refund / Transfer Eligibility
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 text-zinc-900">
                <tr>
                  <td className="px-5 py-3.5 font-bold text-zinc-950">
                    Before 72 hours of departure
                  </td>
                  <td className="px-5 py-3.5">
                    20% cancellation charges apply (80% refunded to original
                    payment source in 5–7 business days via Razorpay) or batch
                    date transfer subject to seat availability.
                  </td>
                </tr>
                <tr className="bg-zinc-50/70">
                  <td className="px-5 py-3.5 font-bold text-zinc-950">
                    Within 72 hours of departure / No-Show
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-[#9A0606]">
                    No refund — non-refundable (bus seats &amp; hotel rooms
                    already confirmed for the batch).
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-bold text-zinc-950">
                    Cancelled by Ajinkya Tours
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-emerald-800">
                    100% full refund or free shift to next departure date.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-5 py-3.5">
            <p className="text-xs font-medium text-zinc-700 sm:text-sm">
              Need to cancel a booking more than 72 hours before departure?
              Verify with Email OTP for an automatic 80% Razorpay refund.
            </p>
            <Link
              href="/manage-booking"
              className="inline-flex items-center rounded-lg bg-[#9A0606] px-4 py-2 text-xs font-bold text-white no-underline transition-colors hover:bg-[#7D0505]"
            >
              Cancel Booking Online
            </Link>
          </div>
        </section>

        <div className="space-y-5">
          {POLICY_SECTIONS.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-zinc-300 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 className="text-lg font-bold text-zinc-950">
                {section.title}
              </h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-900 sm:text-base">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-300 pt-6 text-sm text-zinc-800 sm:text-base">
          <p>
            Need help cancelling or rescheduling? Call{" "}
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="font-bold text-zinc-950 underline"
            >
              {SITE_CONFIG.supportPhone}
            </a>{" "}
            or email{" "}
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="font-bold text-zinc-950 underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
            .
          </p>
          <div className="flex items-center gap-4 font-semibold">
            <Link href="/terms" className="text-[#9A0606] underline">
              Terms &amp; Conditions
            </Link>
            <Link href="/privacy" className="text-[#9A0606] underline">
              Privacy Policy
            </Link>
            <Link href="/contact" className="text-[#9A0606] underline">
              Contact Us
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
