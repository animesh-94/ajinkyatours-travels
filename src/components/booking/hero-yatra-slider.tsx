"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  ASHTAVINAYAK_3D_IDOLS,
  HERO_SLIDE_DEMO_PHOTOS,
} from "@/config/hero-slides";
import type { Locale } from "@/i18n";

const SLIDE_INTERVALS_MS = [4000, 4000, 3000, 3000, 3500, 3500] as const;

function LotusMandalaSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="120"
        cy="120"
        r="112"
        stroke="#D4A620"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle cx="120" cy="120" r="94" stroke="#D4A620" strokeWidth="1.4" />
      <circle cx="120" cy="120" r="68" stroke="#D4A620" strokeWidth="1.2" />
      <circle cx="120" cy="120" r="42" stroke="#D4A620" strokeWidth="1.2" />
      <circle cx="120" cy="120" r="18" stroke="#D4A620" strokeWidth="1.2" />
      {Array.from({ length: 16 }).map((_, idx) => {
        const angle = idx * 22.5;
        return (
          <g key={angle} transform={`rotate(${angle} 120 120)`}>
            <path
              d="M120 14 C128 36 128 54 120 68 C112 54 112 36 120 14 Z"
              stroke="#D4A620"
              strokeWidth="1.2"
            />
            <path
              d="M120 52 C125 66 125 80 120 92 C115 80 115 66 120 52 Z"
              stroke="#D4A620"
              strokeWidth="1"
            />
            <circle cx="120" cy="24" r="2.2" fill="#D4A620" />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Slide 1: 3D-Elevated 8 Real Ashtavinayak Ganapati Showcase arranged in the
 * exact staggered UP-DOWN-UP-DOWN wave over a golden mandala banner.
 */
function SlideAshtavinayak3D() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-r from-[#FCE26C] via-[#FDE87C] to-[#F7D152] px-8 py-4 sm:px-14 sm:py-5">
      {/* Three ornamental lotus mandalas matching the reference backdrop */}
      <LotusMandalaSvg className="pointer-events-none absolute top-1/2 -left-16 h-[320px] w-[320px] -translate-y-1/2 opacity-40 sm:h-[380px] sm:w-[380px]" />
      <LotusMandalaSvg className="pointer-events-none absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 opacity-40 sm:h-[400px] sm:w-[400px]" />
      <LotusMandalaSvg className="pointer-events-none absolute top-1/2 -right-16 h-[320px] w-[320px] -translate-y-1/2 opacity-40 sm:h-[380px] sm:w-[380px]" />

      {/* 8 Staggered 3D Photo-Model Ganapati Frames (UP / DOWN alternating) */}
      <div
        className="relative z-10 mx-auto grid w-full max-w-[1140px] grid-cols-4 items-center gap-x-3 gap-y-2 md:grid-cols-8 md:gap-x-3.5 lg:gap-x-5"
        style={{ perspective: "1200px" }}
      >
        {ASHTAVINAYAK_3D_IDOLS.map((idol) => {
          const staggerClass =
            idol.position === "up"
              ? "md:-translate-y-6 lg:-translate-y-7"
              : "md:translate-y-6 lg:translate-y-7";

          return (
            <div
              key={idol.id}
              className={`group relative flex flex-col items-center ${staggerClass}`}
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Angled white brush-stroke accent card behind each frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rotate-[12deg] rounded-sm bg-white/75 shadow-xs transition-transform duration-300 group-hover:rotate-[16deg]"
              />

              {/* Crisp white outer border frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 border-[2.5px] border-white/95"
              />

              {/* 3D Floating Pedestal Shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 left-1/2 h-3.5 w-[82%] -translate-x-1/2 rounded-full bg-[#7A4B00]/35 blur-[5px]"
              />

              {/* 3D Sculpted Photo Frame housing real Ganapati idol */}
              <div
                className="relative aspect-[3/4] w-full max-w-[116px] overflow-hidden rounded-lg border-[2.5px] border-white bg-[#9A0606] shadow-[0_14px_26px_-8px_rgba(92,38,0,0.55),inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-[#B45309]/40 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-105"
                style={{
                  transform: `rotateY(${idol.tiltDeg}deg) rotateX(4deg) translateZ(18px)`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={idol.src}
                  alt={`Shri ${idol.name} — ${idol.place}`}
                  style={{ objectPosition: idol.objectPosition }}
                  className={`h-full w-full object-cover ${idol.scaleClass}`}
                />
                {/* Subtle 3D top specular glass sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-black/35"
                />
                {/* Shrine Nameplate */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#5C0303]/95 via-[#7A0404]/80 to-transparent px-1 pt-3 pb-1 text-center">
                  <p className="truncate text-[9px] font-bold leading-tight tracking-wide text-[#FFE999] sm:text-[10px]">
                    {idol.place}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Slide 2: Heritage Marathi Brand Banner (Ajinkya Tours — 3D Extruded Devanagari Title)
 */
function SlideBrandHeritage() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-r from-[#C84B00] via-[#E39A00] to-[#C84B00] px-6 text-center">
      {/* Warm painted temple silhouette backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/yatra/slide-1-morgaon.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-multiply"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#D99B00]/45 via-transparent to-[#A83200]/75"
      />

      <div className="relative z-10 flex flex-col items-center">
        <p
          className="font-serif text-4xl font-extrabold tracking-tight text-white sm:text-6xl md:text-7xl lg:text-8xl"
          style={{
            textShadow:
              "-2px 2px 0 #5C1D00, -4px 4px 0 #4D1800, -6px 6px 0 #3E1200, -8px 8px 0 #2F0D00, -10px 10px 18px rgba(0,0,0,0.45)",
          }}
        >
          अजिंक्य <span className="text-3xl sm:text-5xl md:text-6xl">टूर्स</span>
        </p>
        <p
          className="mt-2 font-serif text-base font-bold tracking-wide text-[#FFF1A8] sm:mt-3 sm:text-2xl md:text-3xl"
          style={{ textShadow: "0 2px 10px rgba(62, 18, 0, 0.75)" }}
        >
          विश्वासाचं एक अतूट नातं ...
        </p>
        <p className="mt-2 rounded-full bg-[#5C0303]/75 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-white sm:text-xs">
          Ashtavinayak Yatra with Ajinkya Tours · Mumbai
        </p>
      </div>
    </div>
  );
}

/**
 * Slide 3: "EVERY FRIDAY DEPARTURE" + 3 White-Bordered Group Photo Frames
 */
function SlideFridayDeparture() {
  return (
    <div
      className="relative flex h-full w-full items-center overflow-hidden px-8 py-4 sm:px-14"
      style={{
        background:
          "linear-gradient(180deg, #FF7A00 0%, #FFB000 20%, #FFD624 22%, #FFDF38 76%, #FF6A00 78%, #F24E00 100%)",
      }}
    >
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-3 md:grid-cols-12 md:gap-4">
        <div className="text-center md:col-span-2">
          <p className="text-xl font-extrabold leading-tight tracking-tight text-[#B80000] sm:text-2xl lg:text-[28px]">
            EVERY
            <br />
            FRIDAY
            <br />
            DEPARTURE
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 md:col-span-10">
          {HERO_SLIDE_DEMO_PHOTOS.fridayGroup.map((photo, idx) => (
            <div
              key={photo.src + idx}
              className="aspect-[16/10] w-full overflow-hidden border-[3px] border-white bg-zinc-900 shadow-lg sm:border-[4px]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                style={{ objectPosition: photo.objectPosition }}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 4: "ALL BUSES" — 5 Slightly Tilted White-Bordered Fleet Showcase
 */
function SlideAllBuses() {
  return (
    <div
      className="relative flex h-full w-full items-center overflow-hidden px-8 py-4 sm:px-14"
      style={{
        background:
          "linear-gradient(180deg, #FF8A00 0%, #FFD524 24%, #FFE147 52%, #FF9500 84%, #F24E00 100%)",
      }}
    >
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-3 items-center gap-3 sm:gap-4 md:grid-cols-5">
        {HERO_SLIDE_DEMO_PHOTOS.fleetBuses.map((photo, idx) => (
          <div
            key={photo.src + idx}
            className={`aspect-[4/3] w-full overflow-hidden border-[3px] border-white bg-zinc-900 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] sm:border-[4px] ${
              idx >= 3 ? "hidden md:block" : ""
            }`}
            style={{ transform: `rotate(${photo.tiltDeg}deg)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.src}
              alt={photo.alt}
              style={{ objectPosition: photo.objectPosition }}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Slide 5: "CUSTOMIZED TOUR" + 3 Slightly Tilted White-Bordered Photos
 */
function SlideCustomizedTour() {
  return (
    <div
      className="relative flex h-full w-full items-center overflow-hidden px-8 py-4 sm:px-14"
      style={{
        background:
          "linear-gradient(180deg, #FF7A00 0%, #FFB000 20%, #FFD624 22%, #FFDF38 76%, #FF6A00 78%, #F24E00 100%)",
      }}
    >
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-3 md:grid-cols-12 md:gap-4">
        <div className="text-center md:col-span-3">
          <p className="text-xl font-extrabold leading-tight tracking-tight text-[#B80000] sm:text-3xl lg:text-4xl">
            CUSTOMIZED
            <br />
            TOUR
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-5 md:col-span-9">
          {HERO_SLIDE_DEMO_PHOTOS.customizedTour.map((photo, idx) => (
            <div
              key={photo.src + idx}
              className="aspect-[16/10] w-full overflow-hidden border-[3px] border-white bg-zinc-900 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] sm:border-[4px]"
              style={{ transform: `rotate(${photo.tiltDeg}deg)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={photo.alt}
                style={{ objectPosition: photo.objectPosition }}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Slide 6: "HOTELS" — 4 Slightly Tilted White-Bordered Hotel Room Photos
 */
function SlideHotels() {
  return (
    <div
      className="relative flex h-full w-full items-center overflow-hidden px-8 py-4 sm:px-14"
      style={{
        background:
          "linear-gradient(180deg, #FF8A00 0%, #FFD524 24%, #FFE147 52%, #FF9500 84%, #F24E00 100%)",
      }}
    >
      <div className="mx-auto grid w-full max-w-[1320px] grid-cols-2 items-center gap-3 sm:gap-5 md:grid-cols-4">
        {HERO_SLIDE_DEMO_PHOTOS.hotels.map((photo, idx) => (
          <div
            key={photo.src + idx}
            className="aspect-[16/11] w-full overflow-hidden border-[3px] border-white bg-zinc-900 shadow-[0_12px_24px_-8px_rgba(0,0,0,0.45)] sm:border-[4px]"
            style={{ transform: `rotate(${photo.tiltDeg}deg)` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.src}
              alt={photo.alt}
              style={{ objectPosition: photo.objectPosition }}
              className="h-full w-full object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const SLIDE_LABELS = [
  "Ashtavinayak 8 Ganapati 3D Banner",
  "Ajinkya Tours Marathi Brand Banner",
  "Every Friday Departure",
  "Luxury AC Bus Fleet",
  "Customized Group & Family Tours",
  "Verified Pune & Ozar Hotels",
] as const;

export function HeroYatraSlider({ locale = "en" }: { locale?: Locale }) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const totalSlides = SLIDE_INTERVALS_MS.length;

  const goNext = React.useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = React.useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  React.useEffect(() => {
    if (paused) return;
    const delay = SLIDE_INTERVALS_MS[activeIndex] ?? 3500;
    const timer = window.setTimeout(goNext, delay);
    return () => window.clearTimeout(timer);
  }, [activeIndex, paused, goNext]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={
        locale === "mr"
          ? "अजिंक्य टूर्स अष्टविनायक यात्रा मुख्य बॅनर"
          : "Ajinkya Tours Ashtavinayak Yatra Hero Showcase"
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative z-0 w-full overflow-hidden border-b border-amber-300/60 bg-[#FCE26C] select-none"
    >
      {/* Hidden accessible H1 for SEO & screen readers */}
      <h1 className="sr-only">Ashtavinayak Yatra with Ajinkya Tours</h1>

      {/* Horizontal Sliding Track matching ashtavinayakyatra.in */}
      <div
        className="flex h-[240px] w-full transition-transform duration-700 ease-in-out sm:h-[290px] md:h-[320px] lg:h-[350px]"
        style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
      >
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 0}
        >
          <SlideAshtavinayak3D />
        </div>
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 1}
        >
          <SlideBrandHeritage />
        </div>
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 2}
        >
          <SlideFridayDeparture />
        </div>
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 3}
        >
          <SlideAllBuses />
        </div>
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 4}
        >
          <SlideCustomizedTour />
        </div>
        <div
          className="h-full w-full shrink-0"
          aria-hidden={activeIndex !== 5}
        >
          <SlideHotels />
        </div>
      </div>

      {/* Previous Arrow */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous slide"
        className="absolute top-1/2 left-2 z-20 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/15 text-white transition-colors hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-4 sm:h-11 sm:w-11"
      >
        <ChevronLeft className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
      </button>

      {/* Next Arrow */}
      <button
        type="button"
        onClick={goNext}
        aria-label="Next slide"
        className="absolute top-1/2 right-2 z-20 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/15 text-white transition-colors hover:bg-black/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-4 sm:h-11 sm:w-11"
      >
        <ChevronRight className="h-6 w-6 stroke-[2.2]" aria-hidden="true" />
      </button>

      {/* Subtle Bottom Slide Indicator Dots */}
      <div
        role="tablist"
        aria-label="Hero slides"
        className="absolute inset-x-0 bottom-2.5 z-20 flex items-center justify-center gap-1.5"
      >
        {SLIDE_LABELS.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-label={label}
            aria-selected={activeIndex === idx}
            onClick={() => setActiveIndex(idx)}
            className={`h-2 cursor-pointer rounded-full transition-all duration-300 ${
              activeIndex === idx
                ? "w-6 bg-[#9A0606] shadow-xs"
                : "w-2 bg-white/80 hover:bg-white"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
