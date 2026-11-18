"use client";

import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { ASHTAVINAYAK_SPINE_STOPS } from "@/config/yatra-circuit";
import type { Locale } from "@/i18n";
import { cn } from "@/lib/utils";

interface TempleGeo {
  order: number;
  lat: number;
  lng: number;
  districtEn: string;
  districtMr: string;
  labelPos: "top" | "bottom" | "right" | "left";
}

const TEMPLE_GEO: TempleGeo[] = [
  {
    order: 1,
    lat: 18.2697,
    lng: 74.3192,
    districtEn: "Pune District",
    districtMr: "पुणे जिल्हा",
    labelPos: "bottom",
  },
  {
    order: 2,
    lat: 18.4633,
    lng: 74.6397,
    districtEn: "Ahilyanagar",
    districtMr: "अहिल्यानगर",
    labelPos: "bottom",
  },
  {
    order: 3,
    lat: 18.4926,
    lng: 74.0396,
    districtEn: "Pune District",
    districtMr: "पुणे जिल्हा",
    labelPos: "bottom",
  },
  {
    order: 4,
    lat: 18.7534,
    lng: 74.2407,
    districtEn: "Pune District",
    districtMr: "पुणे जिल्हा",
    labelPos: "right",
  },
  {
    order: 5,
    lat: 19.2074,
    lng: 73.9379,
    districtEn: "Pune District",
    districtMr: "पुणे जिल्हा",
    labelPos: "right",
  },
  {
    order: 6,
    lat: 19.2489,
    lng: 73.894,
    districtEn: "Pune District",
    districtMr: "पुणे जिल्हा",
    labelPos: "top",
  },
  {
    order: 7,
    lat: 18.75,
    lng: 73.3833,
    districtEn: "Raigad District",
    districtMr: "रायगड जिल्हा",
    labelPos: "right",
  },
  {
    order: 8,
    lat: 18.5353,
    lng: 73.3142,
    districtEn: "Raigad District",
    districtMr: "रायगड जिल्हा",
    labelPos: "bottom",
  },
];

// OpenStreetMap Web Mercator zoom 9 slippy tile viewport framing all 8 shrines
const TILE_ZOOM = 9;
const START_TILE_X = 360;
const START_TILE_Y = 227;
const TILE_SIZE = 256;
const CROP_LEFT = 24;
const CROP_TOP = 215;
const VIEW_WIDTH = 640;
const VIEW_HEIGHT = 500;

function projectToViewport(lat: number, lng: number): { x: number; y: number } {
  const n = 2 ** TILE_ZOOM;
  const xTile = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yTile =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    n;

  const rawX = (xTile - START_TILE_X) * TILE_SIZE - CROP_LEFT;
  const rawY = (yTile - START_TILE_Y) * TILE_SIZE - CROP_TOP;

  return {
    x: Math.round(rawX * 10) / 10,
    y: Math.round(rawY * 10) / 10,
  };
}

const OSM_TILES = [0, 1, 2].flatMap((row) =>
  [0, 1, 2].map((col) => ({
    x: START_TILE_X + col,
    y: START_TILE_Y + row,
    left: col * TILE_SIZE - CROP_LEFT,
    top: row * TILE_SIZE - CROP_TOP,
  })),
);

export function AshtavinayakCircuitInfo({
  locale = "en",
}: {
  locale?: Locale;
}) {
  const [selectedOrder, setSelectedOrder] = React.useState<number>(1);

  const projectedStops = React.useMemo(
    () =>
      TEMPLE_GEO.map((geo) => {
        const stop = ASHTAVINAYAK_SPINE_STOPS.find(
          (s) => s.order === geo.order,
        )!;
        const pos = projectToViewport(geo.lat, geo.lng);
        return {
          ...geo,
          stop,
          xPct: (pos.x / VIEW_WIDTH) * 100,
          yPct: (pos.y / VIEW_HEIGHT) * 100,
          svgX: pos.x,
          svgY: pos.y,
        };
      }),
    [],
  );

  const activeItem =
    projectedStops.find((item) => item.order === selectedOrder) ??
    projectedStops[0]!;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${activeItem.lat},${activeItem.lng}`;

  return (
    <section
      aria-label={
        locale === "mr"
          ? "अष्टविनायक गणपती माहिती"
          : "Ashtavinayak Ganpati Information"
      }
      className="border-y border-[#E7E0D2] bg-white py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Editorial Sacred Circuit Story */}
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#B83214]">
              {locale === "mr"
                ? "तुमची प्रार्थना, आमचे प्रयत्न"
                : "YOUR PRAYERS, OUR EFFORTS"}
            </p>
            <h2 className="font-serif text-3xl font-bold leading-tight tracking-tight text-[#1C1917] sm:text-4xl">
              {locale === "mr"
                ? "अष्टविनायक गणपती माहिती व तीर्थक्षेत्र क्रम"
                : "Ashtavinayak Ganpati Information"}
            </h2>
            <p className="text-base leading-relaxed text-[#57453A]">
              {locale === "mr"
                ? "अष्टविनायक यात्रा ही महाराष्ट्रातील पुणे (६ मंदिरे) आणि रायगड (२ मंदिरे) जिल्ह्यांतील भगवान गणेशाच्या आठ स्वयंभू स्थानांची पवित्र परिक्रमा आहे."
                : "The Ashtavinayak Yatra covers eight sacred Swayambhu shrines of Lord Ganesha across Maharashtra — six temples in Pune district and two in Raigad district."}
            </p>
            <p className="text-sm leading-relaxed text-[#6E5D53]">
              {locale === "mr"
                ? "शास्त्रोक्त क्रमानुसार यात्रेची सुरुवात मोरगावच्या मयूरेश्वरापासून होऊन सिद्धटेक, थेऊर, रांजणगाव, ओझर, लेण्याद्री, महड आणि पाली दर्शन करून पुन्हा मोरगावला सांगता होते."
                : "According to tradition, pilgrims visit Moreshwar of Morgaon first, followed by Siddhatek, Pali, Mahad, Theur, Lenyadri, Ozar, Ranjangaon, and return to Morgaon."}
            </p>

            {/* Temple Selector Grid */}
            <div className="pt-2">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8C7769]">
                {locale === "mr"
                  ? "सर्व ८ अष्टविनायक स्थाने:"
                  : "All 8 Ashtavinayak Shrines:"}
              </p>

              <div className="grid grid-cols-2 gap-1.5">
                {projectedStops.map((item) => {
                  const active = item.order === selectedOrder;
                  const shortName = (
                    locale === "mr"
                      ? item.stop.templeMr
                      : item.stop.templeEn
                  )
                    .split("—")[0]
                    ?.trim();

                  return (
                    <button
                      key={item.order}
                      type="button"
                      onClick={() => setSelectedOrder(item.order)}
                      className={cn(
                        "cursor-pointer rounded-md border px-2.5 py-2 text-left text-xs font-semibold transition-colors",
                        active
                          ? "border-[#B83214] bg-[#FFF2E6] text-[#B83214]"
                          : "border-[#E7E0D2] bg-[#FBF7EE] text-[#57453A] hover:bg-white",
                      )}
                    >
                      0{item.order}. {shortName}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 rounded-lg border border-[#E7E0D2] bg-[#FBF7EE] px-3.5 py-2.5 text-xs text-[#57453A]">
                <p className="font-bold text-[#1C1917]">
                  0{activeItem.order}.{" "}
                  {locale === "mr"
                    ? activeItem.stop.templeMr
                    : activeItem.stop.templeEn}
                </p>
                <p className="mt-0.5">
                  {locale === "mr"
                    ? activeItem.stop.placeMr
                    : activeItem.stop.placeEn}{" "}
                  · {activeItem.stop.typicalTime} IST
                </p>
              </div>
            </div>
          </div>

          {/* Right Real OpenStreetMap Tile Map displaying all 8 Ganesha temples simultaneously */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-[#E7E0D2] bg-[#F2EFE9]">
              <div
                className="relative w-full overflow-hidden bg-[#F2EFE9]"
                style={{ aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}` }}
                role="region"
                aria-label="Real OpenStreetMap showing all 8 Ashtavinayak temple locations"
              >
                {/* Real OpenStreetMap raster tiles */}
                {OSM_TILES.map((tile) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={`${tile.x}-${tile.y}`}
                    src={`https://tile.openstreetmap.org/${TILE_ZOOM}/${tile.x}/${tile.y}.png`}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="pointer-events-none absolute select-none"
                    style={{
                      width: `${(TILE_SIZE / VIEW_WIDTH) * 100}%`,
                      height: `${(TILE_SIZE / VIEW_HEIGHT) * 100}%`,
                      left: `${(tile.left / VIEW_WIDTH) * 100}%`,
                      top: `${(tile.top / VIEW_HEIGHT) * 100}%`,
                    }}
                  />
                ))}

                {/* Connecting route loop projected onto real coordinates */}
                <svg
                  viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <polygon
                    fill="rgba(232, 76, 28, 0.05)"
                    stroke="#B83214"
                    strokeWidth="2.2"
                    strokeDasharray="6 5"
                    points={projectedStops
                      .map((p) => `${p.svgX},${p.svgY}`)
                      .join(" ")}
                  />
                </svg>

                {/* All 8 Ashtavinayak temple pins */}
                {projectedStops.map((item) => {
                  const active = item.order === selectedOrder;
                  const shortLabel = (
                    locale === "mr"
                      ? item.stop.templeMr
                      : item.stop.templeEn
                  )
                    .split("—")[0]
                    ?.trim();

                  const labelPosClass =
                    item.labelPos === "top"
                      ? "bottom-full left-1/2 -translate-x-1/2 mb-1.5"
                      : item.labelPos === "right"
                        ? "left-full top-1/2 -translate-y-1/2 ml-1.5"
                        : item.labelPos === "left"
                          ? "right-full top-1/2 -translate-y-1/2 mr-1.5"
                          : "top-full left-1/2 -translate-x-1/2 mt-1.5";

                  return (
                    <button
                      key={item.order}
                      type="button"
                      onClick={() => setSelectedOrder(item.order)}
                      aria-label={`0${item.order} ${item.stop.templeEn}`}
                      style={{
                        left: `${item.xPct}%`,
                        top: `${item.yPct}%`,
                      }}
                      className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer focus-visible:outline-none"
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-extrabold tabular-nums shadow-sm transition-transform",
                          active
                            ? "scale-115 border-white bg-[#B83214] text-white"
                            : "border-[#B83214] bg-white text-[#B83214] group-hover:scale-110",
                        )}
                      >
                        {item.order}
                      </span>

                      <span
                        className={cn(
                          "pointer-events-none absolute whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold shadow-xs",
                          labelPosClass,
                          active
                            ? "bg-[#1C1917] text-white"
                            : "bg-white/95 text-[#1C1917]",
                        )}
                      >
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#6E5D53]">
              <span>
                © OpenStreetMap contributors · {activeItem.districtEn} (
                {activeItem.lat.toFixed(4)}° N, {activeItem.lng.toFixed(4)}° E)
              </span>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#B83214] no-underline hover:underline"
              >
                <span>Open in Google Maps</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
