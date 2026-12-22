import Link from "next/link";
import { ArrowLeft, Phone } from "lucide-react";
import { YatraLoginShowcase } from "@/components/auth/yatra-ascii-bus";
import { RegisterWizard } from "@/components/broker/register-wizard";
import { SITE_CONFIG } from "@/config/site";

export default function BrokerRegisterPage() {
  return (
    <section className="grid min-h-[calc(100vh-6.6rem)] bg-white lg:grid-cols-2">
      {/* Left interactive borderless MeshGradient + running ASCII coach */}
      <div className="p-3 sm:p-4">
        <YatraLoginShowcase
          topSlot={
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-flex h-6 w-6 items-center justify-center rounded-sm bg-[#ff8a4c] text-xs font-bold text-[#141129]"
              >
                *
              </span>
              <span className="text-base font-semibold tracking-tight text-white">
                Ajinkya Tour &amp; Travels
              </span>
            </div>
          }
          bottomSlot={
            <div className="max-w-md space-y-2">
              <h2 className="text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
                Partner with Maharashtra&apos;s Ashtavinayak fleet.
              </h2>
              <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
                Apply once with your Aadhaar card and bank details to access
                partner coach bookings, 5% broker coupon codes, and instant ₹500
                commission tracking.
              </p>
            </div>
          }
        />
      </div>

      {/* Right clean white multi-step agency registration column */}
      <div className="flex flex-col bg-white px-6 py-6 text-zinc-950 sm:px-10 sm:py-8">
        <div className="flex items-center justify-between gap-4 text-xs text-zinc-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 no-underline transition-colors hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to home</span>
          </Link>

          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 font-medium text-zinc-600 no-underline transition-colors hover:text-zinc-950"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{SITE_CONFIG.supportPhone}</span>
          </Link>
        </div>

        <div className="my-auto py-8">
          <RegisterWizard />
        </div>
      </div>
    </section>
  );
}
