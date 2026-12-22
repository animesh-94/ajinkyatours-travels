import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { BOARDING_POINTS_DIRECTORY } from "@/config/yatra-circuit";

export const metadata: Metadata = {
  title: `Contact — ${SITE_CONFIG.brandName}`,
  description:
    "Contact Ajinkya Tours Dadar West, Mumbai head office for Ashtavinayak–Jejuri–Balaji, Shastrokta Ashtavinayak, and 2-Day Ashtavinayak bookings, boarding assistance, or travel partner onboarding.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-10 px-4 py-10">
      <div className="border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-saffron-text">
          Pilgrim Helpdesk &amp; Offices
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Contact {SITE_CONFIG.brandName}
        </h1>
        <p className="mt-2 max-w-2xl text-base text-text-secondary">
          Reach our Dadar, Mumbai operations desk for group bookings, seat
          allocations, boarding assistance, or travel partner onboarding.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-md border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Phone className="h-4 w-4 text-saffron-text" aria-hidden="true" />
            <span>Booking Helpline</span>
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="text-foreground no-underline hover:underline"
            >
              {SITE_CONFIG.supportPhone}
            </a>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Daily 6:00 AM – 10:00 PM IST ({SITE_CONFIG.timezone})
          </p>
        </div>

        <div className="rounded-md border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldCheck
              className="h-4 w-4 text-saffron-text"
              aria-hidden="true"
            />
            <span>24x7 On-Route Support</span>
          </div>
          <p className="mt-2 text-xl font-bold tabular-nums text-foreground">
            <a
              href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
              className="text-foreground no-underline hover:underline"
            >
              {SITE_CONFIG.emergencyPhone}
            </a>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            For passengers currently travelling on an active Yatra coach
          </p>
        </div>

        <div className="rounded-md border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Mail className="h-4 w-4 text-saffron-text" aria-hidden="true" />
            <span>Email &amp; Corporate Desk</span>
          </div>
          <p className="mt-2 text-base font-bold text-foreground">
            <a
              href={`mailto:${SITE_CONFIG.supportEmail}`}
              className="text-foreground no-underline hover:underline"
            >
              {SITE_CONFIG.supportEmail}
            </a>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {SITE_CONFIG.legalEntityName} · Dadar, Mumbai
          </p>
        </div>
      </section>

      <section className="rounded-md border border-border bg-surface p-6">
        <div className="flex items-start gap-3">
          <MapPin
            className="mt-0.5 h-5 w-5 shrink-0 text-saffron-text"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-base font-bold text-foreground">
              Head Office — Dadar West, Mumbai
            </h2>
            <p className="mt-1 text-sm text-text-secondary">
              {SITE_CONFIG.officeAddressEn}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href="/#mumbai-packages"
                className="inline-flex min-h-[40px] items-center rounded-sm bg-primary px-4 text-sm font-semibold text-primary-foreground no-underline hover:bg-saffron-hover"
              >
                Explore Mumbai Packages
              </Link>
              <Link
                href="/broker/register"
                className="inline-flex min-h-[40px] items-center rounded-sm border border-border bg-surface-raised px-4 text-sm font-semibold text-foreground no-underline hover:bg-surface"
              >
                Partner / Agent Onboarding
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-foreground">
          Mumbai, Thane &amp; Navi Mumbai Boarding Hubs
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {BOARDING_POINTS_DIRECTORY.map((bp) => (
            <div
              key={bp.cityEn}
              className="space-y-1.5 rounded-md border border-border bg-surface p-5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-serif text-xl font-semibold text-foreground">
                  {bp.cityEn}
                </h3>
                <span className="text-xs font-semibold tabular-nums text-saffron-text">
                  {bp.reportingTime}
                </span>
              </div>
              <p className="text-sm font-semibold text-foreground">
                {bp.stopEn}
              </p>
              <p className="text-sm text-muted-foreground">{bp.addressEn}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

