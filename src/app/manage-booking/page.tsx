import type { Metadata } from "next";
import { ManageBookingClient } from "@/components/booking/manage-booking-client";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: `Manage & Cancel Booking — ${SITE_CONFIG.brandName}`,
  description:
    "Look up your Ajinkya Tours Ashtavinayak Yatra e-ticket, download PDF, or cancel online more than 72 hours before departure with 6-digit email OTP verification and automatic 80% Razorpay refund.",
  alternates: { canonical: "/manage-booking" },
};

export default async function ManageBookingPage({
  searchParams,
}: {
  searchParams: Promise<{ pnr?: string; phone?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="bg-zinc-50 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6">
        <header className="space-y-3 border-b border-zinc-300 pb-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9A0606]">
            {SITE_CONFIG.legalEntityName} · Self-Service Desk
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl">
            Manage or Cancel Booking
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-zinc-800">
            View your confirmed Ashtavinayak Yatra e-ticket, download your PDF
            receipt, or request an automated online cancellation (&gt;72 hours
            before departure = 20% fee, 80% auto Razorpay refund).
          </p>
        </header>

        <ManageBookingClient
          initialPnr={params.pnr ?? ""}
          initialPhone={params.phone ?? ""}
        />
      </div>
    </div>
  );
}
