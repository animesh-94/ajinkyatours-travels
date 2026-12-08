"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

const BUS_LOADER_CSS = `
@keyframes bl-wheel-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes bl-road-dash {
  from { transform: translate3d(0, 0, 0); }
  to { transform: translate3d(-48px, 0, 0); }
}
@keyframes bl-coach-hover {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-1.5px); }
}
@keyframes bl-speed-streak {
  0% { transform: translateX(18px); opacity: 0; }
  35% { opacity: 0.85; }
  100% { transform: translateX(-64px); opacity: 0; }
}
.bl-wheel-spin {
  transform-box: fill-box;
  transform-origin: center;
  animation: bl-wheel-spin 0.5s linear infinite;
}
.bl-road-dash {
  animation: bl-road-dash 0.42s linear infinite;
}
.bl-coach-hover {
  animation: bl-coach-hover 1.1s ease-in-out infinite;
}
.bl-streak-1 { animation: bl-speed-streak 0.7s ease-out infinite; }
.bl-streak-2 { animation: bl-speed-streak 0.7s ease-out 0.24s infinite; }
.bl-streak-3 { animation: bl-speed-streak 0.7s ease-out 0.48s infinite; }
@media (prefers-reduced-motion: reduce) {
  .bl-wheel-spin,
  .bl-road-dash,
  .bl-coach-hover,
  .bl-streak-1,
  .bl-streak-2,
  .bl-streak-3 {
    animation: none !important;
  }
}
`;

const BUS_LOADER_EVENT = "ajinkya:bus-route-loader";

export function triggerBusRouteLoader() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(BUS_LOADER_EVENT));
}

export function CrimsonExpressLoaderView({ visible }: { visible: boolean }) {
  return (
    <div
      role="status"
      aria-label="Loading Ajinkya Tours"
      aria-live="polite"
      aria-busy={visible}
      aria-hidden={!visible}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FFFDF9]/96 px-6 transition-opacity duration-200 ${
        visible
          ? "pointer-events-auto visible opacity-100"
          : "pointer-events-none invisible opacity-0"
      }`}
    >
      <style>{BUS_LOADER_CSS}</style>

      <div className="flex flex-col items-center justify-center">
        {/* Official Ajinkya Tours Wordmark */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/ajinkya-logo.png"
          alt="Ajinkya Tours"
          width={936}
          height={182}
          className="mb-5 h-9 w-auto object-contain sm:h-10"
        />

        {/* Luxury Coach Animation */}
        <div className="relative flex h-24 w-72 flex-col items-center justify-end overflow-hidden">
          <svg
            viewBox="0 0 320 84"
            className="h-20 w-72 overflow-visible"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="blCoachBody" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#8A0505" />
                <stop offset="0.6" stopColor="#9A0606" />
                <stop offset="1" stopColor="#B91C1C" />
              </linearGradient>
              <linearGradient id="blGlass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1E293B" />
                <stop offset="1" stopColor="#0F172A" />
              </linearGradient>
              <linearGradient id="blBeam" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#F59E0B" stopOpacity="0.48" />
                <stop offset="1" stopColor="#F59E0B" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Motion air streaks */}
            <line
              x1="66"
              y1="26"
              x2="30"
              y2="26"
              stroke="#9A0606"
              strokeOpacity="0.35"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="bl-streak-1"
            />
            <line
              x1="58"
              y1="40"
              x2="16"
              y2="40"
              stroke="#D97706"
              strokeOpacity="0.45"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="bl-streak-2"
            />
            <line
              x1="68"
              y1="54"
              x2="36"
              y2="54"
              stroke="#9A0606"
              strokeOpacity="0.25"
              strokeWidth="1.4"
              strokeLinecap="round"
              className="bl-streak-3"
            />

            {/* Soft warm headlight cone */}
            <path d="M254 50 L306 42 L306 66 L254 60 Z" fill="url(#blBeam)" />

            {/* Ground shadow */}
            <ellipse
              cx="164"
              cy="73"
              rx="92"
              ry="3.5"
              fill="#1C1917"
              fillOpacity="0.16"
            />

            {/* Coach chassis */}
            <g className="bl-coach-hover">
              <path
                d="M116 14 H196 C199 14 201 16 202 19 H111 C112 16 114 14 116 14 Z"
                fill="#E4E4E7"
              />
              <path
                d="M74 20 C74 17 77 16 81 16 H232 C242 16 248 21 251 30 L256 49 C257 54 256 63 252 65 H76 C72 65 70 62 70 58 V25 C70 22 72 20 74 20 Z"
                fill="#FFFFFF"
                stroke="#D4D4D8"
                strokeWidth="1.2"
              />
              <path
                d="M70 46 H226 C237 46 246 41 253 38 L256 49 C257 54 256 63 252 65 H76 C72 65 70 62 70 58 Z"
                fill="url(#blCoachBody)"
              />
              <path
                d="M70 45.5 H226 C237 45.5 246 40.5 253 37.5 L253.6 39.8 C246.5 42.8 237.5 47.8 226 47.8 H70 Z"
                fill="#F5B82E"
              />
              <path
                d="M78 22 H228 C231 22 234 24 235 28 L236 40 C236 41.5 234.5 42.5 232 42.5 H78 C76 42.5 75 41.5 75 39.5 V25 C75 23 76 22 78 22 Z"
                fill="url(#blGlass)"
              />
              <rect x="112" y="22" width="2.2" height="20.5" fill="#090D16" />
              <rect x="148" y="22" width="2.2" height="20.5" fill="#090D16" />
              <rect x="184" y="22" width="2.2" height="20.5" fill="#090D16" />
              <path
                d="M239 22 H245 C248 22 250 25 251.5 30 L253 36.5 H239 Z"
                fill="url(#blGlass)"
              />
              <rect
                x="249"
                y="51"
                width="7"
                height="5"
                rx="1.5"
                fill="#FEF3C7"
              />
            </g>

            {/* Wheel arches */}
            <path d="M98 65 A11 11 0 0 1 120 65 Z" fill="#18181B" />
            <path d="M210 65 A11 11 0 0 1 232 65 Z" fill="#18181B" />

            {/* Rear alloy wheel */}
            <g className="bl-wheel-spin">
              <circle cx="109" cy="65" r="9" fill="#18181B" />
              <circle cx="109" cy="65" r="5.5" fill="#E4E4E7" />
              <line
                x1="109"
                y1="60"
                x2="109"
                y2="70"
                stroke="#3F3F46"
                strokeWidth="1.3"
              />
              <line
                x1="104"
                y1="65"
                x2="114"
                y2="65"
                stroke="#3F3F46"
                strokeWidth="1.3"
              />
              <circle cx="109" cy="65" r="2" fill="#9A0606" />
            </g>

            {/* Front alloy wheel */}
            <g className="bl-wheel-spin">
              <circle cx="221" cy="65" r="9" fill="#18181B" />
              <circle cx="221" cy="65" r="5.5" fill="#E4E4E7" />
              <line
                x1="221"
                y1="60"
                x2="221"
                y2="70"
                stroke="#3F3F46"
                strokeWidth="1.3"
              />
              <line
                x1="216"
                y1="65"
                x2="226"
                y2="65"
                stroke="#3F3F46"
                strokeWidth="1.3"
              />
              <circle cx="221" cy="65" r="2" fill="#9A0606" />
            </g>
          </svg>

          {/* Moving hairline road track */}
          <div className="relative -mt-1 h-[2px] w-72 overflow-hidden rounded-full bg-zinc-200">
            <div
              className="bl-road-dash h-full w-[calc(100%+48px)]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #9A0606 0 22px, transparent 22px 48px)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function BusRouteLoaderInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [visible, setVisible] = React.useState(false);

  const startedAtRef = React.useRef<number>(0);
  const hideTimeoutRef = React.useRef<number | null>(null);
  const safetyTimeoutRef = React.useRef<number | null>(null);
  const prevRouteKeyRef = React.useRef<string>(routeKey);

  const clearTimers = React.useCallback(() => {
    if (hideTimeoutRef.current !== null) {
      window.clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
    if (safetyTimeoutRef.current !== null) {
      window.clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
  }, []);

  const startLoader = React.useCallback(() => {
    clearTimers();
    startedAtRef.current = performance.now();
    setVisible(true);

    safetyTimeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setVisible(false);
    }, 6500);
  }, [clearTimers]);

  // Dismiss cleanly once the destination route has rendered
  React.useEffect(() => {
    if (prevRouteKeyRef.current === routeKey) return;
    prevRouteKeyRef.current = routeKey;

    if (!visible) return;

    if (safetyTimeoutRef.current !== null) {
      window.clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }

    const elapsed = performance.now() - startedAtRef.current;
    const minHoldMs = 360;
    const waitMs = Math.max(0, minHoldMs - elapsed);

    hideTimeoutRef.current = window.setTimeout(() => {
      setVisible(false);
    }, waitMs + 90);
  }, [routeKey, visible]);

  // Listen for internal link clicks, programmatic triggers, and browser back/forward
  React.useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.hasAttribute("download")) return;
      const targetAttr = anchor.getAttribute("target");
      if (targetAttr && targetAttr !== "_self") return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("tel:") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("javascript:")
      ) {
        return;
      }

      let destUrl: URL;
      try {
        destUrl = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (destUrl.origin !== window.location.origin) return;
      if (destUrl.pathname.startsWith("/api/")) return;

      const currentPathAndSearch = `${window.location.pathname}${window.location.search}`;
      const destPathAndSearch = `${destUrl.pathname}${destUrl.search}`;
      if (currentPathAndSearch === destPathAndSearch) return;

      startLoader();
    }

    function handleCustomTrigger() {
      startLoader();
    }

    function handlePopState() {
      startLoader();
    }

    document.addEventListener("click", handleClick, true);
    window.addEventListener(BUS_LOADER_EVENT, handleCustomTrigger);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener(BUS_LOADER_EVENT, handleCustomTrigger);
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [startLoader, clearTimers]);

  return <CrimsonExpressLoaderView visible={visible} />;
}

export function BusRouteLoader() {
  return (
    <React.Suspense fallback={null}>
      <BusRouteLoaderInner />
    </React.Suspense>
  );
}
