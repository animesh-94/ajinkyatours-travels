import Link from "next/link";
import { YatraRouteSpine } from "@/components/shared/yatra-route-spine";
import { SITE_CONFIG } from "@/config/site";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1200px] space-y-10 px-4 py-10">
      <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-5 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-saffron-text">
            About {SITE_CONFIG.brandName}
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Dedicated Ashtavinayak Yatra Coach &amp; Private Car Operations
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">
            Headquartered near Swargate Bus Stand in Pune,{" "}
            <strong className="font-semibold text-foreground">
              {SITE_CONFIG.legalEntityName}
            </strong>{" "}
            operates scheduled luxury AC coaches and full-vehicle family car
            packages across Mumbai, Pune, and Nashik covering all eight sacred
            Ashtavinayak Ganpati temples.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-md border border-border bg-surface p-5">
              <h2 className="text-base font-bold text-foreground">
                Fixed Timetable Discipline
              </h2>
              <p className="mt-1.5 text-sm text-text-secondary">
                Every departure publishes exact reporting times, temple halts in
                traditional darshan sequence, and GST-inclusive fares with no
                hidden charges.
              </p>
            </div>
            <div className="rounded-md border border-border bg-surface p-5">
              <h2 className="text-base font-bold text-foreground">
                Verified Fleet &amp; Partners
              </h2>
              <p className="mt-1.5 text-sm text-text-secondary">
                GPS-monitored Volvo coaches, sleeper buses, private Innova
                Crystas with included rooms, and KYC-verified regional travel
                agents.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/#mumbai-packages"
              className="inline-flex min-h-[44px] items-center rounded-sm bg-primary px-5 text-sm font-semibold text-primary-foreground no-underline hover:bg-saffron-hover"
            >
              View Mumbai Yatra Packages
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[44px] items-center rounded-sm border border-border bg-surface px-5 text-sm font-semibold text-foreground no-underline hover:bg-surface-raised"
            >
              Contact Operations Desk
            </Link>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <YatraRouteSpine stops={ASHTAVINAYAK_SPINE_STOPS} />
        </aside>
      </section>
    </div>
  );
}

