import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, PhoneCall } from "lucide-react";
import { AboutFleetHero } from "@/components/booking/about-fleet-hero";
import { MUMBAI_YATRA_PACKAGES } from "@/config/mumbai-packages";
import { SITE_CONFIG } from "@/config/site";
import { formatInrFromPaise } from "@/lib/money";

export const metadata: Metadata = {
  title: `About — ${SITE_CONFIG.brandName}`,
  description:
    "Ajinkya Tours, Dadar Mumbai — scheduled 2x2 AC luxury bus Ashtavinayak yatras: Ashtavinayak–Jejuri–Balaji (3 Days), Shastrokta Ashtavinayak (3 Days), and Ashtavinayak (2 Days).",
  alternates: {
    canonical: "/about",
  },
};

const FACTS = [
  {
    value: "3 Routes",
    label: "Official Ashtavinayak Tours",
    detail:
      "Ashtavinayak–Jejuri–Balaji (3D), Shastrokta Ashtavinayak (3D) & Ashtavinayak (2D)",
  },
  {
    value: "49 Seats",
    label: "2×2 Push-Back AC Luxury Bus",
    detail: "Standardized seating map (A–N & 1–35) with 5-seat rear bench",
  },
  {
    value: "Dadar, Mumbai",
    label: "Direct Dispatch Office",
    detail: "Giridhari Sadan, D.L. Vaidya Road, Dadar (W), Mumbai 400028",
  },
  {
    value: "5% Off",
    label: "Every Online Booking",
    detail: "Transparent GST-inclusive billing with instant seat confirmation",
  },
] as const;

const PRINCIPLES = [
  {
    num: "01",
    title: "Published Timetables & Corridor Pickups",
    body: "Every departure operates across 24 timed Mumbai, Thane, and Navi Mumbai boarding points (Borivali National Park 4:45 AM through Kalamboli McDonald's 8:00 AM) with matching return drops and zero last-minute bus swaps.",
  },
  {
    num: "02",
    title: "Planned Hotel Stays & Vegetarian Meals",
    body: "Two nights in Pune for our Friday 3-Day Ashtavinayak–Jejuri–Balaji and Shastrokta Ashtavinayak tours, and one night at Ozar/Narayangaon for our 2-Day Ashtavinayak tour, paired with wholesome daily vegetarian meals and tea.",
  },
  {
    num: "03",
    title: "Exact Seat Selection & Transparent Fares",
    body: "Choose your preferred seat numbers directly on our official 49-seat 2×2 coach layout with a 7-minute checkout hold. Both AC and Non-AC hotel room tariffs are published upfront with a 5% online discount.",
  },
] as const;

export default function AboutPage() {
  return (
    <div className="bg-white text-zinc-950">
      {/* 1. Luminara-Style Editorial Hero with 4 Luxury Buses Popping Out on X-Z Plane */}
      <AboutFleetHero />

      {/* 2. Architectural 4-Column Fact Ledger */}
      <section
        aria-label="Key operational facts"
        className="border-y border-zinc-200 bg-[#F8F8FA]"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 divide-y divide-zinc-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {FACTS.map((fact) => (
              <div
                key={fact.label}
                className="py-7 sm:px-6 sm:py-9 lg:first:pl-0 lg:last:pr-0"
              >
                <p className="font-serif text-3xl font-bold tracking-tight text-[#9A0606]">
                  {fact.value}
                </p>
                <p className="mt-2 text-base font-bold text-zinc-950">
                  {fact.label}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-700">
                  {fact.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. All Three Official Circuits — Editorial Index */}
      <section className="border-b border-zinc-200 bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9A0606]">
                Our Three Pilgrimage Circuits
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-zinc-950">
                Scheduled Ashtavinayak Departures from Mumbai
              </h2>
            </div>
            <p className="text-sm font-semibold text-zinc-700">
              24 Pickups: Borivali (4:45 AM) → Dadar → Thane → Kalamboli (8:00 AM)
            </p>
          </div>

          <div className="mt-10 grid gap-7 lg:grid-cols-3">
            {MUMBAI_YATRA_PACKAGES.map((pkg) => (
              <article
                key={pkg.slug}
                className="flex flex-col justify-between rounded-xl border border-zinc-200 border-t-4 border-t-[#9A0606] bg-white p-6 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-zinc-700">
                    <span className="font-mono font-bold uppercase tracking-wider text-[#9A0606]">
                      Route 0{pkg.routeNumber} · {pkg.scheduleBadge}
                    </span>
                    <span>Stay: {pkg.hotelStaySummary}</span>
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-bold text-zinc-950">
                    {pkg.cardTitle}
                  </h3>

                  {/* Day-by-Day Compact Route Flow */}
                  <ol className="mt-5 space-y-2.5 border-t border-zinc-200 pt-4">
                    {pkg.itinerary.map((day) => (
                      <li
                        key={day.dayLabel}
                        className="grid grid-cols-12 gap-2 text-sm"
                      >
                        <span className="col-span-3 font-mono text-xs font-bold uppercase tracking-wider text-[#9A0606]">
                          {day.dayLabel}
                        </span>
                        <span className="col-span-9 font-semibold text-zinc-900">
                          {day.title}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-4">
                  <div className="text-sm tabular-nums">
                    <span className="text-xs font-medium text-zinc-600">
                      From{" "}
                    </span>
                    <span className="font-serif text-xl font-bold text-zinc-950">
                      {formatInrFromPaise(pkg.startingPricePaise)}
                    </span>
                    <span className="text-xs font-medium text-zinc-600">
                      {" "}
                      / adult
                    </span>
                  </div>

                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="group/link inline-flex items-center gap-1.5 text-sm font-bold text-[#9A0606] no-underline hover:text-zinc-950"
                  >
                    <span>View tariff &amp; seats</span>
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Operating Principles — Pure Typography & Whitespace */}
      <section className="border-b border-zinc-200 bg-[#F8F8FA] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9A0606]">
              How We Operate
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-zinc-950">
              Three standards we hold on every departure.
            </h2>
          </div>

          <div className="mt-10 grid gap-8 border-t border-zinc-200 pt-10 md:grid-cols-3 md:gap-10">
            {PRINCIPLES.map((item) => (
              <div key={item.num} className="space-y-3">
                <span className="font-mono text-xs font-bold tracking-widest text-[#9A0606]">
                  {item.num}
                </span>
                <h3 className="font-serif text-xl font-bold text-zinc-950">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-700 sm:text-base">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dadar Office & Direct Helpline Bar */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col justify-between gap-8 rounded-xl bg-[#181412] px-6 py-10 text-white sm:px-10 sm:py-12 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF9933]">
              Dadar Head Office
            </p>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {SITE_CONFIG.officeAddressEn}
            </h2>
            <p className="text-sm text-white/80 sm:text-base">
              Speak directly with our booking desk for group seat allocations,
              senior-citizen seating preferences, or monthly 2-Day Ashtavinayak
              departure dates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg bg-[#9A0606] px-5 text-sm font-bold tabular-nums text-white no-underline transition-colors hover:bg-[#7D0505]"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>{SITE_CONFIG.supportPhone}</span>
            </a>
            <a
              href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-white/25 px-5 text-sm font-bold tabular-nums text-white no-underline transition-colors hover:border-white/60 hover:bg-white/10"
            >
              <span>{SITE_CONFIG.emergencyPhone}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
