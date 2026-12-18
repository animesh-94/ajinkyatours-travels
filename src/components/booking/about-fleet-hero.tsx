"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

interface FleetCoachCard {
  id: string;
  src: string;
  alt: string;
  objectPosition: string;
  tag: string;
  slot: "far-left" | "center-left" | "center-right" | "far-right";
}

const FLEET_COACHES: readonly FleetCoachCard[] = [
  {
    id: "neoplan-left",
    src: "/images/fleet/bus-3.jpg",
    alt: "White and copper luxury touring coach lined up for pilgrimage departures",
    objectPosition: "52% 48%",
    tag: "2×2 Push-Back AC",
    slot: "far-left",
  },
  {
    id: "ajinkya-hero",
    src: "/images/yatra/slide-2-coach.jpg",
    alt: "Ajinkya Tours flagship 49-seat AC luxury coach on the Sahyadri highway",
    objectPosition: "52% 72%",
    tag: "Ajinkya Flagship 49-Seater",
    slot: "center-left",
  },
  {
    id: "tourismo-hero",
    src: "/images/fleet/bus-2.jpg",
    alt: "Silver executive AC luxury highway coach for Mumbai Ashtavinayak pilgrimage routes",
    objectPosition: "48% 52%",
    tag: "Executive Touring Coach",
    slot: "center-right",
  },
  {
    id: "setra-right",
    src: "/images/fleet/bus-1.jpg",
    alt: "High-deck luxury touring bus with panoramic windows and reclining seats",
    objectPosition: "50% 52%",
    tag: "Panoramic High-Deck",
    slot: "far-right",
  },
] as const;

export function AboutFleetHero() {
  const reducedMotion = useReducedMotion();
  const stageRef = React.useRef<HTMLElement | null>(null);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [pointer, setPointer] = React.useState({ x: 0, y: 0 });

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end start"],
  });

  const frontPopY = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const rearPopY = useTransform(scrollYProgress, [0, 1], [0, -14]);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointer({ x: nx, y: ny });
  }

  function handlePointerLeave() {
    setPointer({ x: 0, y: 0 });
    setHoveredId(null);
  }

  return (
    <section
      ref={stageRef}
      aria-label="About Ajinkya Tours Fleet"
      className="relative z-0 isolate overflow-hidden bg-white"
    >
      {/* Top Bright Editorial Studio Stage with 4 Buses on the X-Z Depth Plane */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative overflow-hidden bg-gradient-to-b from-[#EDEAE4] via-[#F5F3EF] to-white pt-8 pb-20 sm:pt-12 sm:pb-28 lg:pt-14 lg:pb-32"
      >
        {/* Soft studio overhead key light */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_75%_65%_at_50%_0%,rgba(255,255,255,0.92),transparent_72%)]"
        />

        {/* Subtle Architectural X-Z Perspective Floor Plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-8 mx-auto h-52 max-w-[1360px] overflow-hidden opacity-75"
          style={{ perspective: "900px" }}
        >
          <div
            className="h-full w-full origin-bottom"
            style={{
              transform: "rotateX(72deg) scale(1.25)",
              backgroundImage:
                "linear-gradient(to right, rgba(154, 6, 6, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(24, 24, 27, 0.08) 1px, transparent 1px)",
              backgroundSize: "72px 56px",
              maskImage:
                "radial-gradient(ellipse 72% 75% at 50% 60%, black 25%, transparent 80%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 72% 75% at 50% 60%, black 25%, transparent 80%)",
            }}
          />
        </div>

        {/* DESKTOP / TABLET: 3D X-Z Plane Showroom V-Formation (4 Coaches Popping Out) */}
        <div
          className="relative mx-auto hidden h-[330px] max-w-[1340px] items-center justify-center px-4 md:flex lg:h-[400px]"
          style={{
            perspective: "1350px",
            perspectiveOrigin: "50% 44%",
          }}
        >
          <div
            className="relative flex h-full w-full items-center justify-center transition-transform duration-300 ease-out"
            style={{
              transformStyle: "preserve-3d",
              transform: reducedMotion
                ? undefined
                : `rotateY(${pointer.x * 3.5}deg) rotateX(${-pointer.y * 2}deg)`,
            }}
          >
            {FLEET_COACHES.map((coach, idx) => {
              const isFrontPair =
                coach.slot === "center-left" || coach.slot === "center-right";
              const isHovered = hoveredId === coach.id;

              const slotGeometry: Record<
                FleetCoachCard["slot"],
                {
                  xPct: string;
                  yPx: number;
                  zPx: number;
                  rotateY: number;
                  scale: number;
                  widthClass: string;
                  zIndex: number;
                }
              > = {
                "far-left": {
                  xPct: "-106%",
                  yPx: -12,
                  zPx: -95,
                  rotateY: 26,
                  scale: 0.86,
                  widthClass: "w-[270px] lg:w-[340px]",
                  zIndex: 10,
                },
                "center-left": {
                  xPct: "-44%",
                  yPx: 14,
                  zPx: 95,
                  rotateY: 10,
                  scale: 1.03,
                  widthClass: "w-[310px] lg:w-[390px]",
                  zIndex: 30,
                },
                "center-right": {
                  xPct: "44%",
                  yPx: 14,
                  zPx: 95,
                  rotateY: -10,
                  scale: 1.03,
                  widthClass: "w-[310px] lg:w-[390px]",
                  zIndex: 30,
                },
                "far-right": {
                  xPct: "106%",
                  yPx: -12,
                  zPx: -95,
                  rotateY: -26,
                  scale: 0.86,
                  widthClass: "w-[270px] lg:w-[340px]",
                  zIndex: 10,
                },
              };

              const geom = slotGeometry[coach.slot];
              const activeZ = isHovered ? geom.zPx + 55 : geom.zPx;
              const activeScale = isHovered ? geom.scale + 0.05 : geom.scale;
              const activeRotateY = isHovered ? geom.rotateY * 0.45 : geom.rotateY;

              return (
                <motion.div
                  key={coach.id}
                  style={{
                    y: reducedMotion ? 0 : isFrontPair ? frontPopY : rearPopY,
                    zIndex: isHovered ? 45 : geom.zIndex,
                    transformStyle: "preserve-3d",
                  }}
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.92 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.55,
                    delay: reducedMotion ? 0 : idx * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`absolute ${geom.widthClass}`}
                >
                  <div
                    onMouseEnter={() => setHoveredId(coach.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="group relative transition-transform duration-500 ease-out"
                    style={{
                      transform: `translate3d(${geom.xPct}, ${geom.yPx}px, ${activeZ}px) rotateY(${activeRotateY}deg) scale(${activeScale})`,
                    }}
                  >
                    {/* Ground contact shadow anchored on the X-Z plane */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-5 left-1/2 h-7 w-[86%] -translate-x-1/2 rounded-full bg-zinc-950/35 blur-md transition-all duration-500 group-hover:w-[92%] group-hover:bg-zinc-950/45"
                    />

                    {/* Elevated Coach Visual Card */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/85 bg-zinc-900 shadow-[0_28px_55px_-16px_rgba(24,24,27,0.42)] ring-1 ring-zinc-900/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={coach.src}
                        alt={coach.alt}
                        style={{ objectPosition: coach.objectPosition }}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-zinc-950/45 via-transparent to-white/10"
                      />
                      <span className="absolute bottom-2.5 left-3 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-bold tracking-wide text-zinc-950 shadow-xs">
                        {coach.tag}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* MOBILE (<768px): Staggered 2×2 Depth Grid */}
        <div
          className="relative mx-auto grid max-w-lg grid-cols-2 gap-3 px-4 md:hidden"
          style={{ perspective: "900px" }}
        >
          {FLEET_COACHES.map((coach, idx) => (
            <div
              key={coach.id}
              className="relative overflow-hidden rounded-xl border border-white bg-zinc-900 shadow-lg ring-1 ring-zinc-900/10"
              style={{
                transform:
                  idx === 1 || idx === 2
                    ? "translateZ(20px)"
                    : "translateZ(-10px)",
              }}
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coach.src}
                  alt={coach.alt}
                  style={{ objectPosition: coach.objectPosition }}
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="absolute bottom-2 left-2 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold text-zinc-950">
                {coach.tag}
              </span>
            </div>
          ))}
        </div>

        {/* Luminara-style Silky Mist Fade Into Pure White */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-white via-white/90 to-transparent sm:h-36"
        />

        {/* Monumental Centered "About us" Display Title Straddling the White Fade */}
        <div className="relative z-30 -mt-6 px-4 text-center sm:-mt-10 lg:-mt-12">
          <h1 className="font-sans text-[clamp(3.5rem,11.5vw,8.5rem)] font-bold leading-[0.95] tracking-[-0.04em] text-[#18181B]">
            About us
          </h1>
        </div>
      </div>

      {/* Luminara-Style Centered Editorial Statement Flowing Directly Below "About us" */}
      <div className="mx-auto max-w-[780px] px-4 pt-4 pb-16 text-center sm:px-6 sm:pt-6 sm:pb-24">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9A0606] sm:text-sm">
          {SITE_CONFIG.brandName} · Dadar, Mumbai
        </p>

        <h2 className="mt-4 text-3xl font-bold leading-[1.12] tracking-[-0.025em] text-zinc-950 sm:text-5xl">
          From sacred darshan to effortless comfort.
        </h2>

        <div className="mx-auto mt-6 max-w-2xl space-y-4 text-base leading-relaxed text-zinc-700 sm:text-lg">
          <p>
            Operating from{" "}
            <strong className="font-semibold text-zinc-950">
              {SITE_CONFIG.officeAddressEn}
            </strong>
            , {SITE_CONFIG.brandName} was built on a simple commitment: every
            Ashtavinayak pilgrimage from Mumbai should feel peaceful, punctual,
            and deeply cared for from the first pickup to the final drop.
          </p>
          <p>
            We combine modern 49-seat 2×2 push-back AC luxury coaches, verified
            Pune and Ozar–Narayangaon hotel stays, and wholesome daily
            vegetarian meals across three dedicated Ashtavinayak routes so
            families and senior citizens travel with complete peace of mind.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
          <Link
            href="/#mumbai-packages"
            className="group/cta inline-flex h-12 items-center gap-2 rounded-lg bg-[#9A0606] px-7 text-sm font-bold text-white no-underline shadow-xs transition-colors hover:bg-[#7D0505] sm:text-base"
          >
            <span>Explore All 3 Yatra Routes</span>
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-12 items-center rounded-lg border border-zinc-300 bg-white px-7 text-sm font-bold text-zinc-900 no-underline transition-colors hover:border-zinc-500 hover:bg-zinc-50 sm:text-base"
          >
            Visit Dadar Office
          </Link>
        </div>
      </div>
    </section>
  );
}
