import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, PhoneCall } from "lucide-react";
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
    <div className="bg-[#FAF6EE] text-[#1A1614]">
      {/* 1. Editorial Hero Spread */}
      <section className="border-b border-[#DFD6C3]">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
          <div className="space-y-6 lg:col-span-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A3412]">
              About {SITE_CONFIG.brandName} · Dadar, Mumbai
            </p>
            <h1 className="font-serif text-4xl font-bold leading-[1.1] tracking-tight text-[#1A1614] sm:text-5xl">
              Pilgrimage travel from Mumbai, built on discipline and care.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#574A40]">
              Operating from{" "}
              <strong className="font-semibold text-[#1A1614]">
                {SITE_CONFIG.officeAddressEn}
              </strong>
              , {SITE_CONFIG.brandName} organizes dedicated 2-day and 3-day{" "}
              2×2 push-back AC luxury bus Ashtavinayak tours from Mumbai. We
              focus deeply on three official circuits so every shrine halt,
              hotel check-in, and meal runs smoothly for families and elders.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/#mumbai-packages"
                className="group/cta inline-flex min-h-[46px] items-center gap-2.5 bg-[#1A1614] px-6 text-sm font-semibold text-white no-underline transition-colors hover:bg-[#9A3412]"
              >
                <span>Explore All 3 Yatra Routes</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[46px] items-center border border-[#1A1614]/25 bg-transparent px-6 text-sm font-semibold text-[#1A1614] no-underline transition-colors hover:border-[#1A1614] hover:bg-white"
              >
                Visit Dadar Office
              </Link>
            </div>
          </div>

          <figure className="lg:col-span-5">
            <div className="overflow-hidden bg-[#181412]">
              <div className="aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/yatra/slide-1-morgaon.jpg"
                  alt="Stone heritage temple architecture along the Ashtavinayak pilgrimage circuit"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
            <figcaption className="mt-3 flex items-center justify-between text-xs text-[#6E5E52]">
              <span>Mumbai to Mumbai · 2×2 AC Luxury Bus</span>
              <span className="font-mono">Dadar West, Mumbai - 28</span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 2. Architectural 4-Column Fact Ledger */}
      <section
        aria-label="Key operational facts"
        className="border-b border-[#DFD6C3] bg-white"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 divide-y divide-[#DFD6C3] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            {FACTS.map((fact) => (
              <div
                key={fact.label}
                className="py-7 sm:px-6 sm:py-9 lg:first:pl-0 lg:last:pr-0"
              >
                <p className="font-serif text-3xl font-bold tracking-tight text-[#9A3412]">
                  {fact.value}
                </p>
                <p className="mt-2 text-sm font-semibold text-[#1A1614]">
                  {fact.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#6E5E52]">
                  {fact.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Both Official Circuits — Side-by-Side Editorial Index */}
      <section className="border-b border-[#DFD6C3] py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#DFD6C3] pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A3412]">
                Our Two Pilgrimage Circuits
              </p>
              <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#1A1614]">
                Scheduled 3-Day Departures from Mumbai
              </h2>
            </div>
            <p className="text-xs font-medium text-[#6E5E52]">
              24 Pickups: Borivali (4:45 AM) → Dadar → Thane → Kalamboli (8:00 AM)
            </p>
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-12">
            {MUMBAI_YATRA_PACKAGES.map((pkg, idx) => (
              <article
                key={pkg.slug}
                className="flex flex-col justify-between border-t-2 border-[#1A1614] bg-white p-6 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6E5E52]">
                    <span className="font-mono font-semibold uppercase tracking-wider text-[#9A3412]">
                      Circuit 0{idx + 1} · {pkg.scheduleBadge}
                    </span>
                    <span>Stay: {pkg.hotelStaySummary}</span>
                  </div>

                  <h3 className="mt-3 font-serif text-2xl font-bold text-[#1A1614]">
                    {pkg.cardTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#574A40]">
                    {pkg.shrinesSubtitle}
                  </p>

                  {/* Day-by-Day Compact Route Flow */}
                  <ol className="mt-6 space-y-3 border-t border-[#ECE4D4] pt-5">
                    {pkg.itinerary.map((day) => (
                      <li
                        key={day.dayLabel}
                        className="grid grid-cols-12 gap-2 text-sm"
                      >
                        <span className="col-span-3 font-mono text-xs font-semibold uppercase tracking-wider text-[#9A3412] sm:col-span-2">
                          {day.dayLabel}
                        </span>
                        <span className="col-span-9 font-medium text-[#1A1614] sm:col-span-10">
                          {day.title}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#ECE4D4] pt-5">
                  <div className="text-sm tabular-nums">
                    <span className="text-xs text-[#6E5E52]">From </span>
                    <span className="font-serif text-xl font-bold text-[#1A1614]">
                      {formatInrFromPaise(pkg.startingPricePaise)}
                    </span>
                    <span className="text-xs text-[#6E5E52]"> / adult</span>
                  </div>

                  <Link
                    href={`/packages/${pkg.slug}`}
                    className="group/link inline-flex items-center gap-2 text-sm font-semibold text-[#9A3412] no-underline hover:text-[#1A1614]"
                  >
                    <span>View full tariff &amp; seats</span>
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
      <section className="border-b border-[#DFD6C3] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9A3412]">
              How We Operate
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#1A1614]">
              Three standards we hold on every departure.
            </h2>
          </div>

          <div className="mt-10 grid gap-8 border-t border-[#DFD6C3] pt-10 md:grid-cols-3 md:gap-10">
            {PRINCIPLES.map((item) => (
              <div key={item.num} className="space-y-3">
                <span className="font-mono text-xs font-bold tracking-widest text-[#9A3412]">
                  {item.num}
                </span>
                <h3 className="font-serif text-xl font-bold text-[#1A1614]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#574A40]">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dadar Office & Direct Helpline Bar */}
      <section className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col justify-between gap-8 bg-[#181412] px-6 py-10 text-white sm:px-10 sm:py-12 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#FF9933]">
              Dadar Head Office
            </p>
            <h2 className="font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {SITE_CONFIG.officeAddressEn}
            </h2>
            <p className="text-sm text-white/75">
              Speak directly with our booking desk for group seat allocations,
              senior-citizen seating preferences, or monthly 2-Day Ashtavinayak
              departure dates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`tel:${SITE_CONFIG.supportPhone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[46px] items-center gap-2 bg-[#E84C1C] px-5 text-sm font-semibold tabular-nums text-white no-underline transition-colors hover:bg-[#CC3810]"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
              <span>{SITE_CONFIG.supportPhone}</span>
            </a>
            <a
              href={`tel:${SITE_CONFIG.emergencyPhone.replace(/\s+/g, "")}`}
              className="inline-flex min-h-[46px] items-center gap-2 border border-white/25 px-5 text-sm font-semibold tabular-nums text-white no-underline transition-colors hover:border-white/60 hover:bg-white/5"
            >
              <span>{SITE_CONFIG.emergencyPhone}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
