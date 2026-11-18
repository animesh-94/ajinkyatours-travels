"use client";

import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import { SITE_CONFIG } from "@/config/site";
import type { Locale } from "@/i18n";

const HERO_ANIMATION_CSS = `
@keyframes hy-scroll-stops {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
@keyframes hy-scroll-hills-far {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
@keyframes hy-scroll-hills-near {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-50%, 0, 0); }
}
@keyframes hy-scroll-road {
  0% { transform: translate3d(0, 0, 0); }
  100% { transform: translate3d(-112px, 0, 0); }
}
@keyframes hy-spin-wheel {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}
@keyframes hy-coach-float {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50% { transform: translate3d(0, -1.2px, 0); }
}
.hy-stops-track {
  display: flex;
  width: max-content;
  animation: hy-scroll-stops 54s linear infinite;
  will-change: transform;
}
.hy-hills-far {
  display: flex;
  width: 200%;
  animation: hy-scroll-hills-far 72s linear infinite;
  will-change: transform;
}
.hy-hills-near {
  display: flex;
  width: 200%;
  animation: hy-scroll-hills-near 46s linear infinite;
  will-change: transform;
}
.hy-road-dashes {
  width: calc(100% + 112px);
  animation: hy-scroll-road 0.72s linear infinite;
  will-change: transform;
}
.hy-coach-chassis {
  animation: hy-coach-float 1.9s ease-in-out infinite;
}
.hy-wheel-spin {
  transform-box: fill-box;
  transform-origin: center;
  animation: hy-spin-wheel 0.65s linear infinite;
}
.hy-stage:hover .hy-stops-track {
  animation-play-state: paused;
}
@media (prefers-reduced-motion: reduce) {
  .hy-stops-track,
  .hy-hills-far,
  .hy-hills-near,
  .hy-road-dashes,
  .hy-coach-chassis,
  .hy-wheel-spin {
    animation: none !important;
  }
}
`;

export function HeroYatraAnimation({
  locale = "en",
  children,
}: {
  locale?: Locale;
  children?: React.ReactNode;
}) {
  const loopStops = [...ASHTAVINAYAK_SPINE_STOPS, ...ASHTAVINAYAK_SPINE_STOPS];

  return (
    <section className="relative bg-background pb-6 sm:pb-8">
      <style>{HERO_ANIMATION_CSS}</style>

      {/* Clipped animated sunrise sky, hills, passing highway boards, and road */}
      <div className="relative overflow-hidden border-b border-[#EAD9C4] bg-gradient-to-b from-[#FFF9F2] via-[#FFECD8] to-[#FAD8B4] pb-12 sm:pb-14">
        {/* Clean Editorial Title (no decorative pills or glow blobs) */}
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 pt-8 pb-3 text-center sm:pt-10">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B83214]">
            {locale === "mr"
              ? "मुंबई · पुणे · नाशिक — अष्टविनायक यात्रा"
              : "Mumbai · Pune · Nashik — Ashtavinayak Yatra"}
          </p>

          <h1 className="mx-auto mt-2.5 max-w-3xl font-serif text-3xl font-bold leading-tight tracking-tight text-[#1C1917] sm:text-5xl">
            {locale === "mr"
              ? `${SITE_CONFIG.brandNameMr} — अष्टविनायक वेळापत्रक`
              : "Ashtavinayak Yatra, Scheduled to Every Aarti"}
          </h1>

          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#57453A] sm:text-base">
            {locale === "mr"
              ? "आठही अष्टविनायक गणपती मंदिरांसाठी निश्चित वेळेनुसार लक्झरी बस आणि खाजगी कार सेवा. सर्व दर ५% जीएसटी सह."
              : "Direct luxury coaches and family cars across all eight sacred Ganesh temples with verified boarding bays and transparent fares."}
          </p>
        </div>

        {/* Highway Stage */}
        <div
          className="hy-stage relative mx-auto mt-2 h-[220px] w-full overflow-hidden sm:h-[246px]"
          aria-label={
            locale === "mr"
              ? "अष्टविनायक यात्रा बस आणि येणारे मंदिर थांबे"
              : "Ajinkya luxury coach cruising past Ashtavinayak temple stops"
          }
        >
          {/* Far Sahyadri hill range */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[62px] h-[118px] overflow-hidden opacity-35"
          >
            <div className="hy-hills-far h-full">
              <svg
                viewBox="0 0 1200 118"
                preserveAspectRatio="none"
                className="h-full w-1/2 shrink-0"
              >
                <path
                  d="M0 118 L0 74 Q110 24 240 60 T490 36 T740 66 T980 28 L1200 74 L1200 118 Z"
                  fill="#DF9564"
                />
              </svg>
              <svg
                viewBox="0 0 1200 118"
                preserveAspectRatio="none"
                className="h-full w-1/2 shrink-0"
              >
                <path
                  d="M0 118 L0 74 Q110 24 240 60 T490 36 T740 66 T980 28 L1200 74 L1200 118 Z"
                  fill="#DF9564"
                />
              </svg>
            </div>
          </div>

          {/* Near rolling hills */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[58px] h-[84px] overflow-hidden opacity-55"
          >
            <div className="hy-hills-near h-full">
              <svg
                viewBox="0 0 1200 84"
                preserveAspectRatio="none"
                className="h-full w-1/2 shrink-0"
              >
                <path
                  d="M0 84 L0 50 Q160 18 320 46 T640 34 T940 52 L1200 50 L1200 84 Z"
                  fill="#CE7B49"
                />
              </svg>
              <svg
                viewBox="0 0 1200 84"
                preserveAspectRatio="none"
                className="h-full w-1/2 shrink-0"
              >
                <path
                  d="M0 84 L0 50 Q160 18 320 46 T640 34 T940 52 L1200 50 L1200 84 Z"
                  fill="#CE7B49"
                />
              </svg>
            </div>
          </div>

          {/* Generously spaced Ashtavinayak highway destination billboards */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[68px] z-10 overflow-hidden"
          >
            <div className="hy-stops-track items-end gap-64 px-16 sm:gap-80 lg:gap-[26rem]">
              {loopStops.map((stop, idx) => (
                <div
                  key={`${stop.order}-${idx}`}
                  className="flex shrink-0 flex-col items-center"
                >
                  {/* National highway gantry sign styling */}
                  <div className="min-w-[210px] rounded-md border-2 border-[#FFFFFF] bg-[#14532D] px-4 py-2 text-white shadow-sm">
                    <div className="flex items-center justify-between gap-3 border-b border-white/25 pb-1 text-[10px] font-semibold tracking-wider text-[#FDE047] uppercase">
                      <span>STOP 0{stop.order}</span>
                      <span className="tabular-nums">{stop.typicalTime} IST</span>
                    </div>
                    <p className="mt-1 text-xs font-bold whitespace-nowrap text-white sm:text-sm">
                      {locale === "mr" ? stop.templeMr : stop.templeEn}
                    </p>
                    <p className="text-[11px] whitespace-nowrap text-white/80">
                      {locale === "mr" ? stop.placeMr : stop.placeEn}
                    </p>
                  </div>
                  {/* Twin steel gantry posts down to highway verge */}
                  <div className="flex w-24 justify-between">
                    <div className="h-14 w-[3px] bg-[#6B5A4E]" />
                    <div className="h-14 w-[3px] bg-[#6B5A4E]" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Highway shoulder & multi-lane asphalt */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[76px] bg-[#2D2826] sm:h-[80px]"
          >
            <div className="h-2 w-full bg-[#C9763D]" />
            <div className="h-1 w-full bg-[#EFE5D8]/60" />
            <div className="relative mt-6 h-1.5 overflow-hidden">
              <div
                className="hy-road-dashes h-full"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(90deg, #FBBF24 0 52px, transparent 52px 112px)",
                }}
              />
            </div>
          </div>

          {/* Sleek Static Luxury Touring Coach (Volvo-class 2.5D livery) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[22px] left-1/2 z-20 -translate-x-1/2 sm:bottom-[26px]"
          >
            <svg
              viewBox="0 0 460 148"
              className="h-[112px] w-[348px] drop-shadow-[0_14px_16px_rgba(28,25,23,0.3)] sm:h-[132px] sm:w-[410px]"
              fill="none"
            >
              <defs>
                <linearGradient id="hyBodyOrange" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#D63B12" />
                  <stop offset="0.65" stopColor="#E84C1C" />
                  <stop offset="1" stopColor="#F2642A" />
                </linearGradient>
                <linearGradient id="hyGlassTint" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#263147" />
                  <stop offset="1" stopColor="#141B29" />
                </linearGradient>
                <linearGradient id="hyHeadlightBeam" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#FFE58F" stopOpacity="0.6" />
                  <stop offset="1" stopColor="#FFE58F" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Soft tarmac contact shadow */}
              <ellipse
                cx="222"
                cy="135"
                rx="198"
                ry="7"
                fill="#120F0E"
                fillOpacity="0.42"
              />

              {/* Headlight glow */}
              <path
                d="M414 98 L460 88 L460 124 L414 112 Z"
                fill="url(#hyHeadlightBeam)"
              />

              <g className="hy-coach-chassis">
                {/* Low-profile roof AC unit */}
                <path
                  d="M126 14 H276 C281 14 285 17 286 21 H118 C119 17 122 14 126 14 Z"
                  fill="#ECE6DC"
                  stroke="#D1C7B8"
                  strokeWidth="1"
                />

                {/* Aerodynamic Coach Shell */}
                <path
                  d="M28 24 C28 19 32 17 38 17 H368 C384 17 397 23 403 38 L416 78 C418 85 418 106 413 114 C410 118 403 119 396 119 H32 C24 119 20 114 20 107 V32 C20 27 23 24 28 24 Z"
                  fill="#FFFFFF"
                  stroke="#C9BCB0"
                  strokeWidth="1.5"
                />

                {/* Lower sweeping vermilion livery skirt */}
                <path
                  d="M20 75 L356 75 C376 75 394 64 409 58 L416 78 C418 85 418 106 413 114 C410 118 403 119 396 119 H32 C24 119 20 114 20 107 Z"
                  fill="url(#hyBodyOrange)"
                />

                {/* Crisp gold accent ribbon */}
                <path
                  d="M20 75 L356 75 C376 75 394 64 409 58 L410 62 C395 68 377 79 356 79 L20 79 Z"
                  fill="#FFD23F"
                />

                {/* Flush-mounted panoramic side glass fascia */}
                <path
                  d="M32 27 H360 C366 27 371 31 372 37 L374 63 C374 66 372 68 368 68 H32 C29 68 27 66 27 63 V32 C27 29 29 27 32 27 Z"
                  fill="url(#hyGlassTint)"
                />

                {/* Sleek dark structural pillars splitting bays cleanly */}
                <rect x="92" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="160" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="228" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="296" y="27" width="4" height="41" fill="#0F141E" />

                {/* Subtle glass sheen streaks */}
                <path d="M46 29 L58 29 L48 66 L36 66 Z" fill="#FFFFFF" fillOpacity="0.1" />
                <path d="M180 29 L192 29 L182 66 L170 66 Z" fill="#FFFFFF" fillOpacity="0.1" />
                <path d="M316 29 L328 29 L318 66 L306 66 Z" fill="#FFFFFF" fillOpacity="0.1" />

                {/* Panoramic front windshield */}
                <path
                  d="M379 26 H392 C397 26 401 31 404 39 L409 55 C409 58 407 60 404 60 H379 Z"
                  fill="url(#hyGlassTint)"
                />
                <path
                  d="M385 28 H392 L387 58 H381 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.18"
                />

                {/* Front boarding passenger door glass */}
                <rect
                  x="358"
                  y="79"
                  width="24"
                  height="34"
                  rx="2"
                  stroke="#9A240E"
                  strokeWidth="1.2"
                  fill="#B83214"
                />
                <rect x="362" y="83" width="16" height="16" rx="1.5" fill="#1E293B" />

                {/* Underfloor luggage bays (clean hairline seams between wheels) */}
                <rect
                  x="146"
                  y="85"
                  width="54"
                  height="28"
                  rx="2"
                  stroke="#9A240E"
                  strokeWidth="1"
                  fill="#DF4518"
                />
                <rect
                  x="204"
                  y="85"
                  width="54"
                  height="28"
                  rx="2"
                  stroke="#9A240E"
                  strokeWidth="1"
                  fill="#DF4518"
                />
                <rect
                  x="262"
                  y="85"
                  width="52"
                  height="28"
                  rx="2"
                  stroke="#9A240E"
                  strokeWidth="1"
                  fill="#DF4518"
                />

                {/* Operator wordmark centered cleanly above luggage bays */}
                <text
                  x="230"
                  y="82"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="7.5"
                  fontWeight="800"
                  letterSpacing="1.8"
                >
                  AJINKYA ASHTAVINAYAK EXPRESS
                </text>

                {/* Extended chrome/dark front wing mirror */}
                <path
                  d="M402 36 L418 33 C421 33 423 35 423 38 V49 C423 51 421 53 418 53 L414 53"
                  stroke="#1C1917"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect x="415" y="34" width="6" height="15" rx="2" fill="#1C1917" />

                {/* LED Headlamp cluster & Amber indicator & Tail lamp */}
                <path d="M401 96 H416 C417 101 416 107 413 108 H401 Z" fill="#FFF7D6" />
                <rect x="20" y="92" width="6" height="12" rx="1.5" fill="#991B1B" />
                <rect x="20" y="84" width="6" height="6" rx="1" fill="#FBBF24" />
                {/* Side orange reflector markers */}
                <rect x="70" y="113" width="8" height="2.5" rx="1" fill="#FFD23F" />
                <rect x="225" y="113" width="8" height="2.5" rx="1" fill="#FFD23F" />
                <rect x="386" y="113" width="8" height="2.5" rx="1" fill="#FFD23F" />
              </g>

              {/* Wheel arches */}
              <path d="M84 119 A24 24 0 0 1 132 119 Z" fill="#1A1615" />
              <path d="M318 119 A24 24 0 0 1 366 119 Z" fill="#1A1615" />

              {/* Rear forged alloy wheel */}
              <g className="hy-wheel-spin">
                <circle cx="108" cy="119" r="20" fill="#1F1C1B" />
                <circle cx="108" cy="119" r="13" fill="#E5E7EB" />
                <circle cx="108" cy="119" r="10" fill="#374151" />
                <line x1="108" y1="107" x2="108" y2="131" stroke="#E5E7EB" strokeWidth="2.2" />
                <line x1="97.5" y1="113" x2="118.5" y2="125" stroke="#E5E7EB" strokeWidth="2.2" />
                <line x1="97.5" y1="125" x2="118.5" y2="113" stroke="#E5E7EB" strokeWidth="2.2" />
                <circle cx="108" cy="119" r="4" fill="#E84C1C" />
              </g>

              {/* Front forged alloy wheel */}
              <g className="hy-wheel-spin">
                <circle cx="342" cy="119" r="20" fill="#1F1C1B" />
                <circle cx="342" cy="119" r="13" fill="#E5E7EB" />
                <circle cx="342" cy="119" r="10" fill="#374151" />
                <line x1="342" y1="107" x2="342" y2="131" stroke="#E5E7EB" strokeWidth="2.2" />
                <line x1="331.5" y1="113" x2="352.5" y2="125" stroke="#E5E7EB" strokeWidth="2.2" />
                <line x1="331.5" y1="125" x2="352.5" y2="113" stroke="#E5E7EB" strokeWidth="2.2" />
                <circle cx="342" cy="119" r="4" fill="#E84C1C" />
              </g>
            </svg>
          </div>
        </div>
      </div>

      {/* Floating unclipped search card overlapping bottom edge of hero banner */}
      <div
        id="quick-booking"
        className="relative z-30 mx-auto -mt-8 max-w-[1160px] px-4 sm:-mt-10"
      >
        {children}
      </div>
    </section>
  );
}
