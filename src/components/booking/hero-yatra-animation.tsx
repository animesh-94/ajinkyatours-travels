"use client";

import * as React from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { Sparkles } from "lucide-react";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import type { Locale } from "@/i18n";

const BILLBOARD_SPEED_PX_PER_SEC = 185;
const ROAD_SPEED_PX_PER_SEC = 170;
const HILLS_FAR_PCT_PER_SEC = 0.7;
const HILLS_NEAR_PCT_PER_SEC = 1.25;
const WHEEL_DEG_PER_SEC = 520;

export function HeroYatraAnimation({
  locale = "en",
  children,
}: {
  locale?: Locale;
  children?: React.ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const stageWidthRef = React.useRef<number>(1280);
  const billboardWidthRef = React.useRef<number>(256);
  const pausedRef = React.useRef<boolean>(false);
  const busPhaseRef = React.useRef<number>(0);

  const [stopIndex, setStopIndex] = React.useState(0);

  // Single shared animation clock drives billboard, road, hills, wheels & bus float
  const billboardX = useMotionValue<number>(860);
  const roadOffset = useMotionValue<number>(0);
  const hillsFarPct = useMotionValue<number>(0);
  const hillsNearPct = useMotionValue<number>(0);
  const wheelDeg = useMotionValue<number>(0);
  const busBobY = useMotionValue<number>(0);

  const hillsFarTransform = useTransform(
    hillsFarPct,
    (v) => `translate3d(${v}%, 0, 0)`,
  );
  const hillsNearTransform = useTransform(
    hillsNearPct,
    (v) => `translate3d(${v}%, 0, 0)`,
  );
  const roadTransform = useTransform(
    roadOffset,
    (v) => `translate3d(${v}px, 0, 0)`,
  );

  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateBounds = () => {
      const w = el.getBoundingClientRect().width;
      if (w > 0) {
        stageWidthRef.current = w;
        billboardWidthRef.current = w < 640 ? 208 : 256;
      }
    };

    updateBounds();

    if (reducedMotion) {
      billboardX.set(
        Math.max(16, (stageWidthRef.current - billboardWidthRef.current) / 2),
      );
    } else {
      billboardX.set(Math.max(220, stageWidthRef.current * 0.68));
    }

    const observer = new ResizeObserver(updateBounds);
    observer.observe(el);
    return () => observer.disconnect();
  }, [billboardX, reducedMotion]);

  useAnimationFrame((_time, deltaMs) => {
    if (pausedRef.current || reducedMotion) return;

    const dt = Math.min(deltaMs, 48) / 1000;
    const stageW = stageWidthRef.current;
    const bbW = billboardWidthRef.current;

    // Move current billboard end-to-end; next billboard appears ONLY after current exits left
    const nextX = billboardX.get() - BILLBOARD_SPEED_PX_PER_SEC * dt;
    if (nextX <= -bbW) {
      billboardX.set(stageW);
      setStopIndex((prev) => (prev + 1) % ASHTAVINAYAK_SPINE_STOPS.length);
    } else {
      billboardX.set(nextX);
    }

    // Road lane dashes (-112px loop)
    const nextRoad = roadOffset.get() - ROAD_SPEED_PX_PER_SEC * dt;
    roadOffset.set(nextRoad <= -112 ? nextRoad + 112 : nextRoad);

    // Parallax hills (-50% of 200% track)
    const nextFar = hillsFarPct.get() - HILLS_FAR_PCT_PER_SEC * dt;
    hillsFarPct.set(nextFar <= -50 ? nextFar + 50 : nextFar);

    const nextNear = hillsNearPct.get() - HILLS_NEAR_PCT_PER_SEC * dt;
    hillsNearPct.set(nextNear <= -50 ? nextNear + 50 : nextNear);

    // Coach wheels & suspension float
    wheelDeg.set((wheelDeg.get() + WHEEL_DEG_PER_SEC * dt) % 360);
    busPhaseRef.current += dt * 3.2;
    busBobY.set(Math.sin(busPhaseRef.current) * 1.2);
  });

  const currentStop =
    ASHTAVINAYAK_SPINE_STOPS[stopIndex] ?? ASHTAVINAYAK_SPINE_STOPS[0]!;
  const isMr = locale === "mr";

  return (
    <section className="relative bg-background pb-6 sm:pb-8">
      {/* Sunrise sky gradient with balanced spacing around the headline */}
      <div className="relative overflow-hidden border-b border-[#EAD9C4] bg-gradient-to-b from-[#FFF9F2] via-[#FFECD8] to-[#FAD8B4] pb-4 sm:pb-6">
        {/* Clean Hero Headline — balanced air from navbar above and poster below */}
        <div className="relative z-10 mx-auto max-w-[1200px] px-4 pt-7 pb-4 text-center sm:pt-9 sm:pb-5">
          <h1 className="mx-auto max-w-4xl font-serif text-2xl font-bold leading-tight tracking-tight text-[#1C1917] sm:text-5xl">
            YATRA, WITH AJINKYA TOURS
          </h1>
        </div>

        {/* Full-Width Interactive Highway Stage (Hover pauses bus, road, hills & billboard) */}
        <div
          ref={stageRef}
          onMouseEnter={() => {
            pausedRef.current = true;
          }}
          onMouseLeave={() => {
            pausedRef.current = false;
          }}
          onFocus={() => {
            pausedRef.current = true;
          }}
          onBlur={() => {
            pausedRef.current = false;
          }}
          tabIndex={0}
          aria-label={
            isMr
              ? "अष्टविनायक यात्रा बस आणि पोस्टर फलक अ‍ॅनिमेशन"
              : "Ajinkya luxury coach cruising past Ashtavinayak poster billboards"
          }
          className="relative mx-auto h-[330px] w-full overflow-hidden outline-none sm:h-[395px]"
        >
          {/* Far Sahyadri mountain range */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[56px] h-[108px] overflow-hidden opacity-35 sm:bottom-[64px] sm:h-[120px]"
          >
            <motion.div
              style={{ transform: hillsFarTransform }}
              className="flex h-full w-[200%] will-change-transform"
            >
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
            </motion.div>
          </div>

          {/* Near rolling hills */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[52px] h-[78px] overflow-hidden opacity-55 sm:bottom-[60px] sm:h-[86px]"
          >
            <motion.div
              style={{ transform: hillsNearTransform }}
              className="flex h-full w-[200%] will-change-transform"
            >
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
            </motion.div>
          </div>

          {/* Single Sequential Poster Billboard — anchored cleanly from top-[8px] down to road verge */}
          <motion.div
            style={{ x: billboardX }}
            aria-hidden="true"
            className="pointer-events-none absolute top-[8px] bottom-[56px] left-0 z-10 flex w-[208px] flex-col items-center will-change-transform sm:top-[10px] sm:bottom-[64px] sm:w-[256px]"
          >
            {/* Poster Hoarding Frame — full image & headers guaranteed 100% unclipped */}
            <div className="w-full shrink-0 overflow-hidden rounded-xl border-2 border-[#C88A2E] bg-[#FFFDF8] shadow-[0_12px_26px_-8px_rgba(28,25,23,0.28)]">
              {/* Top Devotional Crimson & Gold Header */}
              <div className="flex items-center justify-between border-b-2 border-[#FFD23F] bg-[#9A0606] px-2.5 py-1 text-[9px] font-bold tracking-wider text-white uppercase sm:px-3 sm:py-1.5 sm:text-[10px]">
                <span className="text-[#FFE899]">ॐ SHREE ASHTAVINAYAK</span>
                <span className="rounded bg-white/15 px-1.5 py-0.5 tabular-nums">
                  0{currentStop.order} / 08
                </span>
              </div>

              {/* Crisp Framed Poster Photograph */}
              <div className="bg-[#FFF9F0] p-1 sm:p-1.5">
                <div className="h-[96px] w-full overflow-hidden rounded-md border border-[#E5C996] bg-zinc-900 sm:h-[124px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentStop.posterImage}
                    alt={isMr ? currentStop.templeMr : currentStop.templeEn}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              </div>

              {/* Poster Caption Strip */}
              <div className="border-t border-[#EAD8B8] bg-[#FFF8EB] px-2.5 py-1 text-center sm:px-3 sm:py-1.5">
                <p className="truncate text-[11px] font-bold tracking-tight text-[#9A0606] sm:text-xs">
                  {isMr ? currentStop.templeMr : currentStop.templeEn}
                </p>
                <p className="truncate text-[9px] font-semibold text-zinc-800 sm:text-[10px]">
                  {isMr ? currentStop.placeMr : currentStop.placeEn}
                </p>
              </div>
            </div>

            {/* Twin Steel Gantry Pillars automatically stretch cleanly down to highway verge */}
            <div className="flex w-28 flex-1 justify-between sm:w-36">
              <div className="h-full w-1.5 bg-gradient-to-b from-[#4B3F39] to-[#6B5A4E]" />
              <div className="h-full w-1.5 bg-gradient-to-b from-[#4B3F39] to-[#6B5A4E]" />
            </div>
          </motion.div>

          {/* Highway shoulder & multi-lane asphalt */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[58px] bg-[#2D2826] sm:h-[68px]"
          >
            <div className="h-1.5 w-full bg-[#C9763D] sm:h-2" />
            <div className="h-0.5 w-full bg-[#EFE5D8]/60 sm:h-1" />
            <div className="relative mt-4 h-1.5 overflow-hidden sm:mt-5">
              <motion.div
                style={{
                  transform: roadTransform,
                  backgroundImage:
                    "repeating-linear-gradient(90deg, #FBBF24 0 52px, transparent 52px 112px)",
                }}
                className="h-full w-[calc(100%+112px)] will-change-transform"
              />
            </div>
          </div>

          {/* Designated Ganpati Chant Speech Bubble cleanly positioned above the Bus */}
          <div
            aria-live="polite"
            className="pointer-events-none absolute bottom-[98px] left-1/2 z-30 w-max max-w-[260px] -translate-x-1/2 sm:bottom-[132px] sm:max-w-[340px]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStop.order}
                initial={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: 4, scale: 0.96 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  reducedMotion
                    ? { opacity: 1 }
                    : { opacity: 0, y: -4, scale: 0.96 }
                }
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="relative rounded-xl border-2 border-[#9A0606] bg-white px-3 py-1.5 text-center shadow-[0_8px_18px_-4px_rgba(154,6,6,0.2)] sm:px-4 sm:py-2"
              >
                <p className="flex items-center justify-center gap-1.5 text-xs font-bold tracking-tight text-[#9A0606] sm:text-sm">
                  <Sparkles
                    className="h-3.5 w-3.5 shrink-0 text-[#D97706]"
                    aria-hidden="true"
                  />
                  <span>{currentStop.chantMr}</span>
                </p>

                {/* Speech pointer triangle */}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-[7px] left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#9A0606] bg-white"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Sleek Luxury Touring Coach */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[14px] left-1/2 z-20 -translate-x-1/2 sm:bottom-[18px]"
          >
            <svg
              viewBox="0 0 460 148"
              className="h-[78px] w-[244px] drop-shadow-[0_14px_16px_rgba(28,25,23,0.3)] sm:h-[110px] sm:w-[342px]"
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
                <linearGradient
                  id="hyHeadlightBeam"
                  x1="0"
                  y1="0"
                  x2="1"
                  y2="0"
                >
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

              <motion.g style={{ y: busBobY }}>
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

                {/* Structural window pillars */}
                <rect x="92" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="160" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="228" y="27" width="4" height="41" fill="#0F141E" />
                <rect x="296" y="27" width="4" height="41" fill="#0F141E" />

                {/* Subtle glass sheen */}
                <path
                  d="M46 29 L58 29 L48 66 L36 66 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.1"
                />
                <path
                  d="M180 29 L192 29 L182 66 L170 66 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.1"
                />
                <path
                  d="M316 29 L328 29 L318 66 L306 66 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.1"
                />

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
                <rect
                  x="362"
                  y="83"
                  width="16"
                  height="16"
                  rx="1.5"
                  fill="#1E293B"
                />

                {/* Underfloor luggage bays */}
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

                {/* Operator wordmark */}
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

                {/* Extended wing mirror */}
                <path
                  d="M402 36 L418 33 C421 33 423 35 423 38 V49 C423 51 421 53 418 53 L414 53"
                  stroke="#1C1917"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <rect
                  x="415"
                  y="34"
                  width="6"
                  height="15"
                  rx="2"
                  fill="#1C1917"
                />

                {/* LED Headlamp cluster & lamps */}
                <path
                  d="M401 96 H416 C417 101 416 107 413 108 H401 Z"
                  fill="#FFF7D6"
                />
                <rect x="20" y="92" width="6" height="12" rx="1.5" fill="#991B1B" />
                <rect x="20" y="84" width="6" height="6" rx="1" fill="#FBBF24" />
                <rect
                  x="70"
                  y="113"
                  width="8"
                  height="2.5"
                  rx="1"
                  fill="#FFD23F"
                />
                <rect
                  x="225"
                  y="113"
                  width="8"
                  height="2.5"
                  rx="1"
                  fill="#FFD23F"
                />
                <rect
                  x="386"
                  y="113"
                  width="8"
                  height="2.5"
                  rx="1"
                  fill="#FFD23F"
                />
              </motion.g>

              {/* Wheel arches */}
              <path d="M84 119 A24 24 0 0 1 132 119 Z" fill="#1A1615" />
              <path d="M318 119 A24 24 0 0 1 366 119 Z" fill="#1A1615" />

              {/* Rear alloy wheel */}
              <motion.g
                style={{
                  rotate: wheelDeg,
                  transformBox: "fill-box",
                  transformOrigin: "center",
                }}
              >
                <circle cx="108" cy="119" r="20" fill="#1F1C1B" />
                <circle cx="108" cy="119" r="13" fill="#E5E7EB" />
                <circle cx="108" cy="119" r="10" fill="#374151" />
                <line
                  x1="108"
                  y1="107"
                  x2="108"
                  y2="131"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <line
                  x1="97.5"
                  y1="113"
                  x2="118.5"
                  y2="125"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <line
                  x1="97.5"
                  y1="125"
                  x2="118.5"
                  y2="113"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <circle cx="108" cy="119" r="4" fill="#E84C1C" />
              </motion.g>

              {/* Front alloy wheel */}
              <motion.g
                style={{
                  rotate: wheelDeg,
                  transformBox: "fill-box",
                  transformOrigin: "center",
                }}
              >
                <circle cx="342" cy="119" r="20" fill="#1F1C1B" />
                <circle cx="342" cy="119" r="13" fill="#E5E7EB" />
                <circle cx="342" cy="119" r="10" fill="#374151" />
                <line
                  x1="342"
                  y1="107"
                  x2="342"
                  y2="131"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <line
                  x1="331.5"
                  y1="113"
                  x2="352.5"
                  y2="125"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <line
                  x1="331.5"
                  y1="125"
                  x2="352.5"
                  y2="113"
                  stroke="#E5E7EB"
                  strokeWidth="2.2"
                />
                <circle cx="342" cy="119" r="4" fill="#E84C1C" />
              </motion.g>
            </svg>
          </div>
        </div>
      </div>

      {children ? (
        <div
          id="quick-booking"
          className="relative z-30 mx-auto -mt-8 max-w-[1160px] px-4 sm:-mt-10"
        >
          {children}
        </div>
      ) : null}
    </section>
  );
}
