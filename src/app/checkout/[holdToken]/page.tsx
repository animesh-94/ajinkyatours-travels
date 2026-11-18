import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/booking/checkout-client";
import { getDb } from "@/db";
import { getCheckoutHoldDetails } from "@/lib/booking/queries";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ holdToken: string }>;
}) {
  const { holdToken } = await params;
  const hold = await getCheckoutHoldDetails(getDb(), holdToken);
  if (!hold) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-text-primary">
        Complete Your Booking
      </h1>
      <CheckoutClient hold={hold} />
    </div>
  );
}

