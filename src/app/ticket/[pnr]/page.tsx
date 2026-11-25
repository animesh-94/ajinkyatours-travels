import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketConfirmation } from "@/components/booking/ticket-confirmation";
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
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="rounded-md border border-border bg-surface p-6 space-y-4">
          <h1 className="text-xl font-bold text-text-primary">
            Verify Phone to View Ticket
          </h1>
          <p className="text-base text-text-secondary">
            For passenger privacy, open the ticket confirmation link sent to
            your registered email or contact our Mumbai helpline on{" "}
            <strong className="font-semibold text-foreground">
              +91 20 2445 7890
            </strong>
            .
          </p>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-sm border border-saffron bg-saffron px-4 py-2 text-base font-semibold text-saffron-ink no-underline hover:bg-saffron-hover"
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
    <div className="mx-auto max-w-4xl px-4 py-8">
      <TicketConfirmation ticket={ticket} />
    </div>
  );
}

