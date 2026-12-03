import { notFound } from "next/navigation";
import { PaymentSuccessAnimationDemo } from "@/components/booking/payment-success-animation-demo";

export const dynamic = "force-dynamic";

export default function DevPaymentAnimationPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-[#F5F5F7] px-4 py-8 sm:py-12">
      <PaymentSuccessAnimationDemo />
    </div>
  );
}
