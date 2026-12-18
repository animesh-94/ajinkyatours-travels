"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/i18n";
import { cn } from "@/lib/utils";

interface GallerySlide {
  id: string;
  image: string;
  kickerEn: string;
  kickerMr: string;
  titleEn: string;
  titleMr: string;
  descEn: string;
  descMr: string;
}

const YATRA_SLIDES: GallerySlide[] = [
  {
    id: "morgaon",
    image: "/images/yatra/slide-1-morgaon.jpg",
    kickerEn: "MUMBAI DEPARTURE · FIRST SHRINE",
    kickerMr: "मुंबईहून प्रस्थान · प्रथम स्थान",
    titleEn: "Morgaon Shrine",
    titleMr: "मोरगाव मयूरेश्वर",
    descEn:
      "Every Ashtavinayak batch departs from Mumbai across Borivali, Dadar, Thane & Navi Mumbai and reaches Mayureshwar for peaceful darshan.",
    descMr:
      "मुंबईतून (बोरिवली, दादर, ठाणे व नवी मुंबई) सुटणारी प्रत्येक फेरी मोरगावच्या मयूरेश्वराचे शांत व वेळेवर दर्शन घडवते.",
  },
  {
    id: "coach",
    image: "/images/yatra/slide-2-coach.jpg",
    kickerEn: "FLEET · 2×2 AC LUXURY BUS",
    kickerMr: "ताफा · २×२ एसी लक्झरी बस",
    titleEn: "Ajinkya Express",
    titleMr: "अजिंक्य एक्सप्रेस",
    descEn:
      "Official 49-seat 2×2 Push-Back AC Luxury Coaches built for ghat climbs, with reclining comfort and 7-minute seat lock booking.",
    descMr:
      "घाट चढण्यासाठी सक्षम ४९ आसनी २×२ पुश-बॅक एसी लक्झरी बसेस, आरामदायी आसनांसह ७ मिनिटांच्या सीट लॉक सुविधेसह.",
  },
  {
    id: "siddhatek",
    image: "/images/yatra/slide-3-siddhatek.jpg",
    kickerEn: "AHILYANAGAR · BHIMA RIVER",
    kickerMr: "अहिल्यानगर · भीमा नदी",
    titleEn: "Siddhatek Ghat",
    titleMr: "सिद्धटेक घाट",
    descEn:
      "Mid-morning arrival beside the calm Bhima waters gives families and senior citizens unhurried footing up to the right-trunk shrine.",
    descMr:
      "भीमा नदीच्या शांत काठावरील या स्थानावर कुटुंब आणि ज्येष्ठ नागरिकांना गडबडीशिवाय निवांत दर्शन करता येते.",
  },
  {
    id: "lenyadri",
    image: "/images/yatra/slide-4-lenyadri.jpg",
    kickerEn: "JUNNAR · SAHYADRI CLIFFS",
    kickerMr: "जुन्नर · सह्याद्री डोंगर",
    titleEn: "Lenyadri Caves",
    titleMr: "लेण्याद्री लेणी",
    descEn:
      "Our conductors coordinate step ascent pacing and shaded rest breaks at Girijatmaj so multi-generational groups travel safely together.",
    descMr:
      "गिरीजात्मज लेणी चढताना आमचे वाहनप्रमुख ज्येष्ठ प्रवाशांची काळजी घेऊन योग्य विश्रांतीचे नियोजन करतात.",
  },
  {
    id: "theur",
    image: "/images/yatra/slide-5-theur.jpg",
    kickerEn: "THEUR · SHRI CHINTAMANI",
    kickerMr: "थेऊर · श्री चिंतामणी",
    titleEn: "Theur Mandapam",
    titleMr: "थेऊर चिंतामणी",
    descEn:
      "Crafted around temple aarti hours departing from Mumbai — 24 fixed pickup bays from Borivali to Kalamboli, transparent 5% GST fares, and zero surprise halts.",
    descMr:
      "मुंबईहून आरतीच्या वेळेनुसार आखलेला प्रवास — बोरिवली ते कळंबोली २४ निश्चित पिकअप ठिकाणे आणि ५% जीएसटी सह पारदर्शक दर.",
  },
  {
    id: "pali",
    image: "/images/yatra/slide-6-pali.jpg",
    kickerEn: "RAIGAD · KONKAN VALLEY",
    kickerMr: "रायगड · कोकण खोरे",
    titleEn: "Pali Sanctuary",
    titleMr: "पाली बल्लाळेश्वर",
    descEn:
      "Golden-hour crossing through Raigad valleys brings pilgrims to Ballaleshwar for concluding darshan before the comfortable evening return.",
    descMr:
      "रायगडच्या निसर्गरम्य खोऱ्यातून बल्लाळेश्वराचे सांगता दर्शन घेऊन परतीचा सुरक्षित प्रवास होतो.",
  },
  {
    id: "car",
    image: "/images/yatra/slide-7-family-car.jpg",
    kickerEn: "PRIVATE · FAMILY CARS",
    kickerMr: "खाजगी · कुटुंब कार",
    titleEn: "Private Touring",
    titleMr: "खाजगी कार पॅकेज",
    descEn:
      "Reserve an entire Innova Crysta (6 pax) or Maruti Ertiga (4 pax) with 1 or 2 hotel rooms included for quiet family pace across all 8 shrines.",
    descMr:
      "कुटुंबाच्या सोयीनुसार १ किंवा २ हॉटेल खोल्यांसह संपूर्ण इनोव्हा क्रिस्टा किंवा अर्टिगा गाडीचे खाजगी पॅकेज निवडा.",
  },
];

function wrapRelativeIndex(index: number, activeIndex: number, length: number): number {
  const half = Math.floor(length / 2);
  return ((index - activeIndex + length + half) % length) - half;
}

export function AboutCurvedCarousel({ locale = "en" }: { locale?: Locale }) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const dragStartX = React.useRef<number | null>(null);
  const draggedRef = React.useRef(false);

  const count = YATRA_SLIDES.length;
  const activeSlide = YATRA_SLIDES[activeIndex] ?? YATRA_SLIDES[0]!;

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % count);
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    dragStartX.current = e.clientX;
    draggedRef.current = false;
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    if (Math.abs(e.clientX - dragStartX.current) > 12) {
      draggedRef.current = true;
    }
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (dx <= -42) {
      goNext();
    } else if (dx >= 42) {
      goPrev();
    }
  }

  const counterText = `${String(activeIndex + 1).padStart(2, "0")} / ${String(count).padStart(2, "0")}`;
  const progressPct = ((activeIndex + 1) / count) * 100;

  return (
    <section
      aria-label={
        locale === "mr" ? "अजिंक्य टूर्स विषयी" : "About Ajinkya Tour & Travels"
      }
      className="overflow-hidden bg-[#FBF7EE] py-12 sm:py-16"
    >
      <div className="mx-auto max-w-[1260px] px-4">
        {/* Top micro-header bar matching 21st.dev carousel */}
        <div className="mb-4 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.2em]">
          <span className="text-[#B83214]">
            {locale === "mr"
              ? "अजिंक्य यात्रा — ताफा व मंदिरे"
              : "AJINKYA YATRA — ABOUT & FLEET"}
          </span>
          <span className="text-[#8C7769]">
            {locale === "mr" ? "स्लाइड करा" : "DRAG TO EXPLORE"}
          </span>
        </div>

        {/* Interactive 3D Curved Perspective Deck */}
        <div
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") goPrev();
            if (e.key === "ArrowRight") goNext();
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            dragStartX.current = null;
          }}
          className="relative h-[300px] w-full cursor-grab select-none focus-visible:outline-none active:cursor-grabbing sm:h-[360px] lg:h-[395px]"
          style={{
            perspective: "1200px",
            maskImage:
              "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          }}
        >
          <div
            className="relative flex h-full w-full items-center justify-center"
            style={{ transformStyle: "preserve-3d" }}
          >
            {YATRA_SLIDES.map((slide, idx) => {
              const rel = wrapRelativeIndex(idx, activeIndex, count);
              const abs = Math.abs(rel);
              const hidden = abs > 3;

              // Concave panoramic curve: center is crisp upright; outer panels tilt gently inward
              const rotateY = -rel * 14;
              const scale = 0.88 + abs * 0.055;
              const translateZ = abs * abs * 14;
              const translateXPercent = rel * 107;
              const opacity = hidden ? 0 : abs === 3 ? 0.65 : 1;

              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={locale === "mr" ? slide.titleMr : slide.titleEn}
                  onClick={() => {
                    if (!draggedRef.current) setActiveIndex(idx);
                  }}
                  style={{
                    transform: `translateX(${translateXPercent}%) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                    opacity,
                    zIndex: 10 - abs,
                    pointerEvents: hidden ? "none" : "auto",
                  }}
                  className={cn(
                    "group absolute aspect-[3/4] w-[160px] cursor-pointer overflow-hidden rounded-xl border bg-[#EFE5D8] transition-all duration-500 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E84C1C] sm:w-[205px] lg:w-[228px]",
                    rel === 0
                      ? "border-[#E84C1C]/45 shadow-[0_24px_45px_-20px_rgba(28,25,23,0.38)]"
                      : "border-[#E7E0D2] shadow-[0_14px_30px_-18px_rgba(28,25,23,0.28)]",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.image}
                    alt={locale === "mr" ? slide.titleMr : slide.titleEn}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Caption (left) + Counter & Arrows (right) */}
        <div className="mt-4 flex flex-col justify-between gap-6 border-t border-[#E7E0D2]/80 pt-5 md:flex-row md:items-end">
          <div className="max-w-xl space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B83214]">
              {locale === "mr" ? activeSlide.kickerMr : activeSlide.kickerEn}
            </p>
            <h2 className="font-serif text-3xl font-bold leading-none tracking-tight text-[#1C1917] sm:text-5xl">
              {locale === "mr" ? activeSlide.titleMr : activeSlide.titleEn}
            </h2>
            <p className="pt-1.5 text-sm leading-relaxed text-[#57453A] sm:text-base">
              {locale === "mr" ? activeSlide.descMr : activeSlide.descEn}
            </p>
            <div className="pt-1">
              <Link
                href="/about"
                className="group inline-flex items-center gap-1.5 text-xs font-bold text-[#B83214] no-underline hover:text-[#1C1917]"
              >
                <span>
                  {locale === "mr"
                    ? "आमची सेवा आणि ताफा जाणून घ्या"
                    : "Explore our story & fleet standards"}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          {/* Right Slide Progress & Arrows */}
          <div className="flex flex-col items-start gap-3 md:items-end">
            <div className="flex flex-col items-start gap-2 md:items-end">
              <span className="font-mono text-xs font-semibold tabular-nums text-[#6E5D53]">
                {counterText}
              </span>
              <div className="h-[2px] w-28 overflow-hidden rounded-full bg-[#DFD4C4]">
                <div
                  className="h-full bg-[#E84C1C] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="btn-tactile group/nav inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#DFD4C4] bg-white text-[#1C1917] shadow-xs hover:border-[#E84C1C] hover:text-[#E84C1C]"
              >
                <ChevronLeft
                  className="h-4 w-4 transition-transform duration-200 group-hover/nav:-translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="btn-tactile group/nav inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#DFD4C1] bg-white text-[#1C1917] shadow-xs hover:border-[#E84C1C] hover:text-[#E84C1C]"
              >
                <ChevronRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/nav:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

