"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { MeshGradient } from "@/components/beste/component/mesh-gradient";

const CANVAS_WIDTH = 76;
const WHEEL_CHARS = ["@", "/", "-", "\\"] as const;

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function buildSkyAndMountains(tick: number): string[] {
  const skyShift = Math.floor(tick / 5);
  const mountainShift = Math.floor(tick / 2);
  const rows: string[] = [];

  for (let y = 0; y < 8; y++) {
    let line = "";
    for (let x = 0; x < CANVAS_WIDTH; x++) {
      const mx = mod(x + mountainShift, 96);
      const hillA =
        2.3 +
        Math.sin((mx * 2 * Math.PI) / 96) * 2.1 +
        Math.cos((mx * 4 * Math.PI) / 96 + 0.8) * 1.1;
      const depth = hillA - (7 - y);

      if (depth > 2.6) {
        line += "@";
      } else if (depth > 1.9) {
        line += "%";
      } else if (depth > 1.2) {
        line += "#";
      } else if (depth > 0.65) {
        line += "*";
      } else if (depth > 0.2) {
        line += "+";
      } else if (depth > -0.15) {
        line += ":";
      } else if (y <= 4) {
        const sx = mod(x + skyShift, 96);
        const hash = (sx * 17 + y * 31) % 53;
        if (hash === 0) line += ".";
        else if (hash === 19 && y <= 2) line += "·";
        else if (hash === 41 && y === 1) line += "+";
        else line += " ";
      } else {
        line += " ";
      }
    }
    rows.push(line);
  }

  return rows;
}

function buildRoadRow(pattern: string, shift: number): string {
  const len = pattern.length;
  let out = "";
  for (let i = 0; i < CANVAS_WIDTH; i++) {
    out += pattern[mod(i + shift, len)] ?? " ";
  }
  return out;
}

function buildAsciiScene(tick: number, active: boolean): string {
  const wheel = WHEEL_CHARS[tick % WHEEL_CHARS.length] ?? "@";
  const bounce = tick % 4 === 1 ? " " : "";
  const antiBounce = bounce === " " ? "" : " ";

  const tailLines = active
    ? [
        "            ",
        "            ",
        "   ====>    ",
        "            ",
        " ====>>     ",
        "   . O o .  ",
        " o . O .    ",
        "            ",
      ]
    : [
        "            ",
        "            ",
        "            ",
        "     -->    ",
        "            ",
        "    . o     ",
        "            ",
        "            ",
      ];

  const headLines = active
    ? [
        "              ",
        "              ",
        "              ",
        "  .  --==>    ",
        " :  --====>>  ",
        "  '  --==>    ",
        "  ====> .     ",
        "              ",
      ]
    : [
        "              ",
        "              ",
        "              ",
        "              ",
        "   )>         ",
        "  ))>         ",
        "   )>         ",
        "              ",
      ];

  const coachRows = [
    "  ____________________________________________    ",
    " /  ==========================================  \\ ",
    "|  [  ASHTAVINAYAK EXPRESS  .  MH12 AT 1001 ]    \\",
    "|  [=====] [=====] [=====] [=====] [====]   |####|",
    "|  |  :  | |  :  | |  :  | |  :  | | :: |   |%%%%|",
    "|--+-----+ +-----+ +-----+ +-----+ +----+---+----+",
    "|              AJINKYA   TOURS                (O)|",
    `+---/(${wheel}${wheel})-----------------------------/(${wheel}${wheel})----+`,
  ];

  const framedCoach = coachRows.map((row, idx) => {
    const rawTail = tailLines[idx] ?? "            ";
    const tail = rawTail.slice(bounce.length) + antiBounce;
    const head = (headLines[idx] ?? "              ").slice(
      0,
      14 - bounce.length,
    );
    return `${bounce}${tail}${row}${head}`;
  });

  const roadLine = buildRoadRow("====      ====      ====      ", tick * 2);
  const dustLine = buildRoadRow("  .   :     .   -    :     .    ", tick * 3);

  return [...buildSkyAndMountains(tick), ...framedCoach, roadLine, dustLine].join(
    "\n",
  );
}

export function YatraLoginShowcase({
  topSlot,
  bottomSlot,
}: {
  topSlot?: React.ReactNode;
  bottomSlot?: React.ReactNode;
}) {
  const [tick, setTick] = React.useState(0);
  const [active, setActive] = React.useState(false);
  const boostUntilRef = React.useRef(0);

  React.useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      const isBoosted = performance.now() < boostUntilRef.current;
      setActive(isBoosted);
      setTick((prev) => prev + (isBoosted ? 2 : 1));
    }, 105);

    return () => window.clearInterval(timer);
  }, []);

  function activateScene() {
    boostUntilRef.current = performance.now() + 2400;
    if (!active) setActive(true);
  }

  const scene = buildAsciiScene(tick, active);

  return (
    <div
      onPointerEnter={activateScene}
      onPointerMove={activateScene}
      onPointerDown={() => {
        activateScene();
        setTick((prev) => prev + 2);
      }}
      className="relative flex h-full min-h-[460px] flex-col justify-between overflow-hidden rounded-xl p-6 text-white sm:p-8"
    >
      <MeshGradient
        className="pointer-events-none absolute inset-0"
        colors={["#141129", "#3c2359", "#de8342", "#181533"]}
        distortion={0.85}
        softness={0.8}
        grain={0.65}
        grainSize={1.8}
        transition={2}
      />

      <div className="relative z-10">{topSlot}</div>

      {/* Full-width borderless ASCII scene directly on the gradient canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 my-6 flex flex-1 items-center justify-center"
      >
        <pre
          className={cn(
            "w-full overflow-hidden select-none text-center font-mono text-[8.5px] leading-[1.22] tracking-[0.02em] transition-all duration-300 sm:text-[10.5px] lg:text-[9.5px] xl:text-[11px]",
            active
              ? "text-[#ffedd8] [text-shadow:0_0_20px_rgba(255,160,72,0.38)]"
              : "text-white/80",
          )}
        >
          {scene}
        </pre>
      </div>

      <div className="relative z-10">{bottomSlot}</div>
    </div>
  );
}
