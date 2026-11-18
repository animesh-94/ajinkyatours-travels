"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Clock, Compass, MapPin, ShieldCheck } from "lucide-react";
import { AshtavinayakCircuitInfo } from "@/components/booking/ashtavinayak-circuit-info";
import {
  AceternityTimeline,
  type TimelineEntry,
} from "@/components/ui/aceternity-timeline";
import {
  ASHTAVINAYAK_SPINE_STOPS,
  BOARDING_POINTS_DIRECTORY,
} from "@/config/yatra-circuit";
import type { Locale } from "@/i18n";

const SHRINE_HIGHLIGHTS_EN: Record<number, string> = {
  1: "Yatra begins with Lord Mayureshwar (Swayambhu idol with trunk turned left) at Morgaon — Shastra sequence always starts and concludes here.",
  2: "Perched beside the Bhima river on a quiet hillock; famous for the rare right-trunk Siddhivinayak swayambhu murti.",
  3: "Located near the Mula-Mutha-Bhima confluence at Theur; sacred site associated with Lord Ganesha's serene Chintamani form.",
  4: "Set along the Pune–Nagar corridor; revered as Mahaganpati with a sanctum oriented toward the rising sun.",
  5: "Situated along the Kukadi river near Narayangaon; marble-clad courtyard with golden spires celebrated during Bhadrapad.",
  6: "The only mountain cave shrine among the eight — rock-cut Buddhist-era hillside chamber reached via 307 carved stone steps.",
  7: "Nestled in the Sahyadri foothills off Khopoli–Khalapur; devotees enjoy direct sanctum darshan of Varadavinayak.",
  8: "Concluding Raigad valley shrine before return; famous for the historic stone bell brought from Vasai and serene morning aarti.",
};

const SHRINE_HIGHLIGHTS_MR: Record<number, string> = {
  1: "शास्त्रोक्त प्रथेप्रमाणे अष्टविनायक यात्रेची सुरुवात व सांगता मोरगावच्या श्री मयूरेश्वर दर्शनाने होते.",
  2: "भीमा नदीकाठच्या शांत टेकडीवर वसलेले उजव्या सोंडेचे दुर्मिळ सिद्धिविनायक स्वयंभू स्थान.",
  3: "मुळा-मुठा-भीमा त्रिवेणी संगमाजवळ थेऊर येथे चिंता दूर करणारे श्री चिंतामणी मंदिर.",
  4: "पुणे-नगर महामार्गावर रांजणगाव येथे पूर्वमुखी गाभारा असलेले प्रसिद्ध श्री महागणपती स्थान.",
  5: "कुकडी नदीकाठी ओझर येथे सुवर्ण कळस व प्रशस्त प्रांगणासह श्री विघ्नहर देवस्थान.",
  6: "अष्टविनायकांमधील एकमेव डोंगरातील लेणी मंदिर; ३०७ दगडी पायऱ्या चढून गिरीजात्मज दर्शन.",
  7: "सह्याद्रीच्या कुशीत महड येथे गाभाऱ्यातून थेट स्पर्श दर्शनासाठी प्रसिद्ध वरदविनायक मंदिर.",
  8: "सुधागड-पाली परिसरातील आठवे सांगता स्थान; ऐतिहासिक घंटेसाठी आणि शांत आरतीसाठी प्रसिद्ध.",
};

export function RoutesShowcase({ locale = "en" }: { locale?: Locale }) {
  const isMr = locale === "mr";
  const reducedMotion = useReducedMotion();

  const timelineEntries: TimelineEntry[] = React.useMemo(
    () =>
      ASHTAVINAYAK_SPINE_STOPS.map((stop) => {
        const temple = isMr ? stop.templeMr : stop.templeEn;
        const place = isMr ? stop.placeMr : stop.placeEn;
        const note = isMr ? stop.noteMr : stop.noteEn;
        const highlight = isMr
          ? SHRINE_HIGHLIGHTS_MR[stop.order]
          : SHRINE_HIGHLIGHTS_EN[stop.order];

        return {
          id: `temple-${stop.order}`,
          badge: isMr
            ? `थांबा ०${stop.order} · ${stop.typicalTime} IST`
            : `Shrine 0${stop.order} · ${stop.typicalTime} IST`,
          title: temple,
          subtitle: place,
          content: (
            <div className="rounded-xl border border-[#E7E0D2] bg-white p-5 shadow-xs transition-shadow hover:shadow-md sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F4EDE0] pb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B83214]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{note}</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FAF6EE] px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-[#57453A]">
                  <Clock className="h-3 w-3 text-[#E84C1C]" aria-hidden="true" />
                  {stop.typicalTime} IST
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#3F3A36]">
                {highlight}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href="/search?city=PUNE"
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[#E84C1C]/30 bg-[#FFF5EC] px-3 py-1.5 text-xs font-bold text-[#B83214] no-underline hover:bg-[#FFE8D6]"
                >
                  <span>{isMr ? "पुण्यातून तिकीट बुक करा" : "Book from Pune"}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </Link>
                <Link
                  href="/search?city=MUMBAI"
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[#E7E0D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] no-underline hover:bg-[#FAF6EE]"
                >
                  <span>{isMr ? "मुंबईतून बुक करा" : "From Mumbai"}</span>
                </Link>
                <Link
                  href="/search?city=NASHIK"
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-md border border-[#E7E0D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] no-underline hover:bg-[#FAF6EE]"
                >
                  <span>{isMr ? "नाशिकमधून बुक करा" : "From Nashik"}</span>
                </Link>
              </div>
            </div>
          ),
        };
      }),
    [isMr],
  );

  return (
    <div className="bg-[#FBF7EE]">
      {/* Sacred Route Hero */}
      <section className="border-b border-[#E7E0D2] bg-[#181412] text-white">
        <div className="mx-auto max-w-[1200px] px-4 py-12 sm:py-16">
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl space-y-4"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF9933]">
              {isMr
                ? "शास्त्रोक्त ८ मंदिरे दर्शन क्रम"
                : "SACRED ASHTAVINAYAK CIRCUIT · ~710 KM · ~54 HOURS"}
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              {isMr
                ? "संपूर्ण अष्टविनायक यात्रा मार्ग व दर्शन वेळापत्रक"
                : "The 8-Temple Ashtavinayak Route Map & Darshan Timeline"}
            </h1>
            <p className="text-sm leading-relaxed text-zinc-300 sm:text-base">
              {isMr
                ? "पुणे व रायगड जिल्ह्यातील आठही स्वयंभू गणपती मंदिरांचा शास्त्रोक्त प्रवासक्रम, नकाशा आणि मुंबई, पुणे व नाशिक येथील अधिकृत बोर्डिंग पॉईंट्स पहा."
                : "Inspect every sacred stop from Morgaon to Pali in authentic Shastra order — 6 temples in Pune & Ahilyanagar and 2 in Raigad — plus verified pickup bays across Mumbai, Pune, and Nashik."}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/search?city=PUNE"
                className="btn-shimmer group/cta inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#E84C1C] px-6 text-sm font-bold text-white no-underline hover:bg-[#CC3810]"
              >
                <span>
                  {isMr ? "उपलब्ध बस व कार पहा" : "Explore Live Departures"}
                </span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#timeline"
                className="btn-tactile inline-flex min-h-[46px] items-center rounded-lg border border-white/20 bg-white/5 px-5 text-sm font-semibold text-white no-underline hover:bg-white/10"
              >
                {isMr ? "मंदिर वेळापत्रक पहा" : "Jump to 8-Shrine Timeline"}
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Real OpenStreetMap Route */}
      <AshtavinayakCircuitInfo locale={locale} />

      {/* Aceternity UI Scroll-Animated Temple Sequence Timeline */}
      <section
        id="timeline"
        aria-label={isMr ? "८ मंदिरे प्रवासक्रम" : "Ashtavinayak 8-temple timeline"}
        className="border-t border-[#E7E0D2] bg-white py-14 sm:py-20"
      >
        <div className="mx-auto max-w-[1200px] px-4">
          <div className="mb-8 max-w-2xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B83214]">
              {isMr ? "दर्शन मार्गक्रम" : "SHASTRA DARSHAN SEQUENCE"}
            </p>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-[#1C1917] sm:text-4xl">
              {isMr
                ? "मोरगाव ते पाली — सर्व ८ अष्टविनायक स्थाने"
                : "Step-by-step across all 8 Swayambhu shrines"}
            </h2>
            <p className="text-sm text-[#57453A]">
              {isMr
                ? "खाली स्क्रोल करा आणि प्रत्येक मंदिराची वेळ, जिल्हा व वैशिष्ट्ये पहा."
                : "Scroll through the circuit beam below to inspect arrival windows, district landmarks, and direct departure links."}
            </p>
          </div>

          <AceternityTimeline data={timelineEntries} />
        </div>
      </section>

      {/* Verified Boarding Points Directory */}
      <section
        id="boarding-points"
        aria-label={isMr ? "अधिकृत बोर्डिंग पॉईंट्स" : "Boarding points directory"}
        className="border-t border-[#E7E0D2] bg-[#FBF7EE] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1200px] px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#B83214]">
                {isMr ? "निश्चित प्रस्थान केंद्रे" : "VERIFIED BOARDING BAYS"}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#1C1917] sm:text-3xl">
                {isMr
                  ? "मुंबई, पुणे व नाशिक येथून थेट पिकअप"
                  : "Primary reporting hubs across Maharashtra"}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD9C4] bg-white px-3 py-1 text-xs font-semibold text-[#57453A]">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              {isMr ? "वेळेवर प्रस्थान हमी" : "Fixed reporting bay timings"}
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {BOARDING_POINTS_DIRECTORY.map((item) => {
              const city = isMr ? item.cityMr : item.cityEn;
              const stop = isMr ? item.stopMr : item.stopEn;
              const address = isMr ? item.addressMr : item.addressEn;
              const citySlug = item.cityEn.toUpperCase();

              return (
                <div
                  key={item.cityEn}
                  className="flex flex-col justify-between rounded-xl border border-[#E7E0D2] bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#B83214]">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {city}
                      </span>
                      <span className="rounded bg-[#FFF2E6] px-2 py-0.5 font-mono text-xs font-bold text-[#B83214]">
                        {item.reportingTime}
                      </span>
                    </div>
                    <h3 className="mt-3 font-serif text-xl font-bold text-[#1C1917]">
                      {stop}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#57453A]">
                      {address}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-[#F4EDE0] pt-3">
                    <Link
                      href={`/search?city=${citySlug}`}
                      className="btn-tactile inline-flex items-center gap-1.5 text-xs font-bold text-[#E84C1C] no-underline hover:text-[#1C1917]"
                    >
                      <span>
                        {isMr ? `${city} मधून बस शोधा` : `View ${item.cityEn} departures`}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

