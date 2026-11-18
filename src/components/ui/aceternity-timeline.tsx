"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

export interface TimelineEntry {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  content: React.ReactNode;
}

/**
 * Scroll-animated vertical timeline inspired by Aceternity UI's Timeline
 * pattern, styled with Ajinkya Tour & Travels' cream, vermilion, and gold tokens.
 */
export function AceternityTimeline({ data }: { data: TimelineEntry[] }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState(0);
  const reducedMotion = useReducedMotion();

  React.useEffect(() => {
    const updateHeight = () => {
      if (ref.current) {
        setHeight(ref.current.getBoundingClientRect().height);
      }
    };
    updateHeight();
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, [data]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 15%", "end 60%"],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.08], [0, 1]);

  return (
    <div ref={containerRef} className="w-full">
      <div ref={ref} className="relative mx-auto max-w-[1200px] pb-10">
        {data.map((item) => (
          <div
            key={item.id}
            className="flex justify-start pt-8 md:gap-10 md:pt-14"
          >
            {/* Sticky Left Temple Milestone Header */}
            <div className="sticky top-28 z-20 flex max-w-xs flex-col items-start self-start md:w-full md:flex-row md:items-center lg:max-w-sm">
              <div className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#EAD9C4] bg-white shadow-xs">
                <span className="h-3.5 w-3.5 rounded-full bg-[#E84C1C] ring-4 ring-[#FFF2E6]" />
              </div>
              <div className="hidden pl-20 md:block">
                <span className="inline-block rounded-full border border-[#EAD9C4] bg-[#FFF5EC] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#B83214]">
                  {item.badge}
                </span>
                <h3 className="mt-1.5 font-serif text-2xl font-bold leading-snug text-[#1C1917] lg:text-3xl">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#6E5D53]">
                  {item.subtitle}
                </p>
              </div>
            </div>

            {/* Right Shrine Detail Card */}
            <div className="relative w-full pl-16 pr-2 md:pl-4">
              <div className="mb-3 block md:hidden">
                <span className="inline-block rounded-full border border-[#EAD9C4] bg-[#FFF5EC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B83214]">
                  {item.badge}
                </span>
                <h3 className="mt-1 font-serif text-xl font-bold text-[#1C1917]">
                  {item.title}
                </h3>
                <p className="text-xs font-medium text-[#6E5D53]">
                  {item.subtitle}
                </p>
              </div>
              {item.content}
            </div>
          </div>
        ))}

        {/* Vertical Scroll-Animated Progress Beam */}
        <div
          style={{ height: `${height}px` }}
          className="absolute top-0 left-8 w-[2px] overflow-hidden bg-gradient-to-b from-transparent via-[#EAD9C4] to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_8%,black_92%,transparent_100%)]"
        >
          {reducedMotion ? (
            <div className="h-full w-[2px] bg-[#E84C1C]/60" />
          ) : (
            <motion.div
              style={{
                height: heightTransform,
                opacity: opacityTransform,
              }}
              className="absolute inset-x-0 top-0 w-[2px] rounded-full bg-gradient-to-t from-[#E84C1C] via-[#FF9933] to-[#D4AF37]"
            />
          )}
        </div>
      </div>
    </div>
  );
}

