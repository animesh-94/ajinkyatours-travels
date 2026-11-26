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
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] py-6 sm:py-8">
      <div className="mx-auto max-w-[1160px] px-4">
        <CheckoutClient hold={hold} />
      </div>
    </div>
  );
}
