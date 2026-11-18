"use client";

import * as React from "react";
import { Bus, Car, Quote, Star } from "lucide-react";
import type { Locale } from "@/i18n";
import { cn } from "@/lib/utils";

interface PilgrimReview {
  id: string;
  name: string;
  city: string;
  vehicle: "LUXURY_BUS" | "PRIVATE_CAR";
  vehicleLabel: string;
  rating: number;
  quoteEn: string;
  quoteMr: string;
}

const REVIEWS: PilgrimReview[] = [
  {
    id: "rev-1",
    name: "Suresh Deshpande",
    city: "Pune · Swargate Batch",
    vehicle: "LUXURY_BUS",
    vehicleLabel: "Volvo 9600 AC",
    rating: 5,
    quoteEn:
      "Booked 4 seats from Swargate Gate 3 for our parents. Every temple darshan followed exact timings, and the conductor coordinated Lenyadri steps calmly.",
    quoteMr:
      "स्वारगेट येथून आई-वडिलांसाठी ४ आसने बुक केली. प्रत्येक मंदिराचे दर्शन वेळेवर झाले आणि लेण्याद्री येथे उत्तम मदत मिळाली.",
  },
  {
    id: "rev-2",
    name: "Meenakshi Joshi",
    city: "Mumbai · Dadar Batch",
    vehicle: "PRIVATE_CAR",
    vehicleLabel: "Innova Crysta (6 Pax)",
    rating: 5,
    quoteEn:
      "Reserved the full Innova package with two rooms included. Transparent 5% GST billing with zero surprise driver extras at any toll or temple halt.",
    quoteMr:
      "इनोव्हा कार पॅकेज घेतले होते. २ खोल्यांसह संपूर्ण प्रवास अत्यंत आरामदायी झाला आणि एकही अतिरिक्त शुल्क आकारले गेले नाही.",
  },
  {
    id: "rev-3",
    name: "Prakash Patil",
    city: "Nashik · CBS Batch",
    vehicle: "LUXURY_BUS",
    vehicleLabel: "BharatBenz Sleeper",
    rating: 5,
    quoteEn:
      "Clean sleeper berths, punctual 5:30 AM departure from Nashik CBS, and instant PDF PNR confirmation right after payment.",
    quoteMr:
      "स्वच्छ स्लीपर बर्थ, नाशिक येथून वेळेवर प्रस्थान आणि त्वरित पीएनआर तिकीट मिळाले.",
  },
  {
    id: "rev-4",
    name: "Anjali Kulkarni",
    city: "Pune · Family Yatra",
    vehicle: "PRIVATE_CAR",
    vehicleLabel: "Maruti Ertiga AC",
    rating: 5,
    quoteEn:
      "With toddlers and elders in our family, having our own Ertiga made all eight Ashtavinayak stops peaceful without rushing.",
    quoteMr:
      "लहान मुले आणि ज्येष्ठ नागरिकांसाठी खाजगी अर्टिगा गाडीमुळे अष्टविनायक दर्शन अत्यंत शांतपणे व वेळेत पूर्ण झाले.",
  },
  {
    id: "rev-5",
    name: "Vikas Shinde",
    city: "Mumbai · Thane Pickup",
    vehicle: "LUXURY_BUS",
    vehicleLabel: "Semi-Sleeper Express",
    rating: 5,
    quoteEn:
      "Used the 7-minute seat lock to confirm seats for six relatives together. Boarding team at Teen Hath Naka called 15 minutes early.",
    quoteMr:
      "६ नातेवाईकांसाठी एकत्र सीट निवडल्या. ठाणे येथे वेळेच्या १५ मिनिटे आधीच बोर्डिंग टीमचा फोन आला.",
  },
  {
    id: "rev-6",
    name: "Neha Gokhale",
    city: "Pune · Shivajinagar",
    vehicle: "LUXURY_BUS",
    vehicleLabel: "Volvo 9600 AC",
    rating: 5,
    quoteEn:
      "Had to reschedule one passenger seat 36 hours ahead and the online cancellation processed cleanly without chasing phone lines.",
    quoteMr:
      "३६ तास आधी एक तिकीट रद्द करावे लागले आणि ऑनलाइन रद्द प्रक्रिया अत्यंत सहज पार पडली.",
  },
];

const MARQUEE_CSS = `
@keyframes pr-marquee-left {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
.pr-marquee-track {
  display: flex;
  width: max-content;
  animation: pr-marquee-left 48s linear infinite;
  will-change: transform;
}
.pr-marquee-wrap:hover .pr-marquee-track {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .pr-marquee-track {
    animation: none !important;
    width: auto;
    flex-wrap: wrap;
  }
}
`;

export function PilgrimReviewsSection({
  locale = "en",
}: {
  locale?: Locale;
}) {
  const [filter, setFilter] = React.useState<"ALL" | "LUXURY_BUS" | "PRIVATE_CAR">(
    "ALL",
  );

  const visibleReviews = React.useMemo(() => {
    if (filter === "ALL") return REVIEWS;
    return REVIEWS.filter((r) => r.vehicle === filter);
  }, [filter]);

  const marqueeItems = [...visibleReviews, ...visibleReviews];

  return (
    <section
      id="reviews"
      aria-label={locale === "mr" ? "प्रवाशांचे अभिप्राय" : "Pilgrim Reviews"}
      className="mx-auto max-w-[1200px] px-4 py-14 sm:py-20"
    >
      <style>{MARQUEE_CSS}</style>

      {/* Header bar + 21st.dev filter switcher */}
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B83214]">
            {locale === "mr" ? "भाविकांचे अनुभव" : "REVIEWS"}
          </p>
          <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#1C1917] sm:text-4xl">
            {locale === "mr"
              ? "हजारो यात्रेकरूंचे खरे अभिप्राय"
              : "Voices from completed Ashtavinayak batches"}
          </h2>

          <div className="inline-flex items-center gap-2.5 pt-1 text-xs font-semibold text-[#57453A]">
            <span className="inline-flex items-center gap-0.5 text-[#E84C1C]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="h-3.5 w-3.5 fill-current"
                  aria-hidden="true"
                />
              ))}
            </span>
            <span className="tabular-nums font-bold text-[#1C1917]">
              4.9 / 5
            </span>
            <span className="text-zinc-300">·</span>
            <span>
              {locale === "mr"
                ? "१,२००+ सत्यापित प्रवासी अभिप्राय"
                : "1,200+ verified traveler reviews"}
            </span>
          </div>
        </div>

        {/* Interactive segmented filter tabs */}
        <div
          role="tablist"
          aria-label="Filter reviews by vehicle"
          className="inline-flex rounded-full border border-[#E7E0D2] bg-white p-1 text-xs font-medium shadow-xs"
        >
          {(
            [
              { id: "ALL", label: locale === "mr" ? "सर्व" : "All Reviews" },
              {
                id: "LUXURY_BUS",
                label: locale === "mr" ? "लक्झरी बस" : "Luxury Bus",
              },
              {
                id: "PRIVATE_CAR",
                label: locale === "mr" ? "खाजगी कार" : "Private Car",
              },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 transition-colors",
                  active
                    ? "bg-[#E84C1C] font-semibold text-white"
                    : "text-[#57453A] hover:text-[#1C1917]",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 21st.dev / Aceternity Infinite Moving Cards Track */}
      <div
        className="pr-marquee-wrap relative overflow-hidden py-2"
        style={{
          maskImage:
            "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 6%, black 94%, transparent)",
        }}
      >
        <div className="pr-marquee-track gap-4">
          {marqueeItems.map((rev, idx) => {
            const isBus = rev.vehicle === "LUXURY_BUS";
            return (
              <article
                key={`${rev.id}-${idx}`}
                className="flex w-[320px] shrink-0 flex-col justify-between rounded-xl border border-[#E7E0D2] bg-white p-5 shadow-xs transition-colors hover:border-[#E84C1C]/40 sm:w-[360px]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-0.5 text-[#E84C1C]">
                      {Array.from({ length: rev.rating }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className="h-3.5 w-3.5 fill-current"
                          aria-hidden="true"
                        />
                      ))}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                        isBus
                          ? "bg-[#FFF2E6] text-[#B83214]"
                          : "bg-[#EFF6FF] text-sky-800",
                      )}
                    >
                      {isBus ? (
                        <Bus className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Car className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{rev.vehicleLabel}</span>
                    </span>
                  </div>

                  <Quote
                    className="h-4 w-4 text-[#D98245]/60"
                    aria-hidden="true"
                  />

                  <p className="text-sm leading-relaxed text-[#3F3A36]">
                    {locale === "mr" ? rev.quoteMr : rev.quoteEn}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-3 border-t border-zinc-100 pt-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F4EDE0] text-xs font-bold text-[#B83214]">
                    {rev.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#1C1917]">
                      {rev.name}
                    </p>
                    <p className="truncate text-[11px] text-[#6E5D53]">
                      {rev.city}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

