import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketConfirmation } from "@/components/booking/ticket-confirmation";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { getBookingTicket } from "@/lib/booking/queries";
import { trackBookingInputSchema } from "@/lib/validation/booking";

export const dynamic = "force-dynamic";

export default async function TicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ pnr: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { pnr } = await params;
  const raw = await searchParams;
  const phone = typeof raw.phone === "string" ? raw.phone : "";

  const parsed = trackBookingInputSchema.safeParse({ pnr, phone });
  if (!parsed.success) {
    return (
      <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] px-4 py-14">
        <div className="mx-auto max-w-md space-y-4 rounded-xl border border-zinc-200 bg-white p-6 text-center shadow-xs">
          <h1 className="text-lg font-bold text-zinc-950">
            Verify Phone to View Receipt
          </h1>
          <p className="text-sm leading-relaxed text-zinc-600">
            Open the confirmation link sent to your email or call Ajinkya Tours
            Dadar desk on{" "}
            <strong className="font-semibold text-zinc-950">
              {SITE_CONFIG.supportPhone}
            </strong>
            .
          </p>
          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center rounded-lg bg-[#D84E55] px-5 text-sm font-semibold text-white no-underline hover:bg-[#C43C43]"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const ticket = await getBookingTicket(
    getDb(),
    parsed.data.pnr,
    parsed.data.phone,
  );
  if (!ticket) {
    notFound();
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] px-4 py-10 sm:py-14">
      <TicketConfirmation ticket={ticket} />
    </div>
  );
}
