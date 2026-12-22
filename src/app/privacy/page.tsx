import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `Privacy Policy — ${SITE_CONFIG.brandName}`,
  description:
    "How Ajinkya Tours & Travels collects, uses, and protects passenger booking details and payment records.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <div className="bg-[#F5F5F7] text-[#1A1614]">
      <div className="mx-auto max-w-[960px] space-y-8 px-4 py-12 sm:px-6">
        <header className="border-b border-zinc-200 pb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A3412]">
            Data Protection &amp; Trust
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Published by{" "}
            <strong className="font-semibold text-zinc-900">
              {SITE_CONFIG.legalEntityName}
            </strong>{" "}
            ({SITE_CONFIG.officeAddressEn}).
          </p>
        </header>

        <div className="space-y-6">
          <section className="rounded-lg border border-zinc-200 bg-white p-6">
            <h2 className="text-lg font-bold text-zinc-900">
              1. Information We Collect
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">
              When you reserve seats on bookashtavinayakyatra.com, we collect only the
              information required to issue your pilgrimage ticket, coordinate
              pickup boarding, and reserve hotel rooms: lead passenger name,
              mobile number, email address, passenger names/ages, selected seat
              numbers, and boarding/dropping stop.
            </p>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-6">
            <h2 className="text-lg font-bold text-zinc-900">
              2. Payment Security
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">
              All online payments are processed securely by Razorpay under
              PCI-DSS standards. Ajinkya Tours never stores your UPI PIN, credit
              or debit card numbers, CVV, or net-banking credentials on its
              servers.
            </p>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-6">
            <h2 className="text-lg font-bold text-zinc-900">
              3. How We Use Your Information
            </h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-zinc-700">
              <li>
                Confirming coach seats, room allocation, and boarding bay
                manifest for your departure.
              </li>
              <li>
                Sending booking confirmation receipts, boarding reminders, and
                schedule updates via email ({SITE_CONFIG.supportEmail}) or
                phone/WhatsApp.
              </li>
              <li>
                Maintaining booking receipts and payment records required for
                passenger support and accounting under {SITE_CONFIG.legalEntityName}.
              </li>
            </ul>
          </section>

          <section className="rounded-lg border border-zinc-200 bg-white p-6">
            <h2 className="text-lg font-bold text-zinc-900">
              4. Data Sharing &amp; Contact
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">
              We never sell or rent passenger information to third-party
              marketers. Details are shared only with partner hotels and coach
              dispatch staff strictly for delivering your booked yatra. To
              request correction or deletion of your contact records, email{" "}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="font-semibold text-[#9A3412] underline"
              >
                {SITE_CONFIG.supportEmail}
              </a>{" "}
              or call{" "}
              <a
                href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
                className="font-semibold text-zinc-900 underline"
              >
                {SITE_CONFIG.supportPhone}
              </a>
              .
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-sm text-zinc-600">
          <Link href="/terms" className="text-[#9A3412] underline">
            Terms &amp; Conditions
          </Link>
          <Link href="/contact" className="text-[#9A3412] underline">
            Contact Dadar Office
          </Link>
        </footer>
      </div>
    </div>
  );
}
