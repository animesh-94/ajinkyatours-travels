"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface MeshGradientProps
  extends React.HTMLAttributes<HTMLDivElement> {
  colors?: string[];
  distortion?: number;
  softness?: number;
  grain?: number;
  grainSize?: number;
  transition?: number;
}

const DEFAULT_COLORS = [
  "var(--background)",
  "#ffd6e0",
  "#c9e4ff",
  "var(--primary)",
];

function resolveCssColor(el: HTMLElement, raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^var\(\s*(--[A-Za-z0-9_-]+)\s*\)$/);
  if (!match?.[1]) return trimmed;
  const computed = getComputedStyle(el).getPropertyValue(match[1]).trim();
  return computed || "#ffffff";
}

function parseColorRgb(
  canvasCtx: CanvasRenderingContext2D,
  colorStr: string,
): [number, number, number] {
  canvasCtx.fillStyle = "#000000";
  canvasCtx.fillStyle = colorStr;
  const normalized = canvasCtx.fillStyle;
  if (normalized.startsWith("#")) {
    const hex = normalized.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : hex;
    const num = Number.parseInt(full, 16);
    if (!Number.isNaN(num)) {
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
  }
  const rgbMatch = normalized.match(/\d+/g);
  if (rgbMatch && rgbMatch.length >= 3) {
    return [
      Number(rgbMatch[0]) || 0,
      Number(rgbMatch[1]) || 0,
      Number(rgbMatch[2]) || 0,
    ];
  }
  return [251, 247, 238];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function MeshGradient({
  colors = DEFAULT_COLORS,
  distortion = 0.8,
  softness = 0.8,
  grain = 0.6,
  grainSize = 2,
  transition = 2,
  className,
  style,
  ...props
}: MeshGradientProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const filterId = "mg" + React.useId().replace(/[^A-Za-z0-9_-]/g, "");

  const paletteSignature = colors.join("|");
  const colorsRef = React.useRef(colors);
  colorsRef.current = colors;
  const prevPaletteRef = React.useRef<Array<[number, number, number]> | null>(
    null,
  );
  const targetPaletteRef = React.useRef<Array<[number, number, number]>>([]);
  const fadeStartRef = React.useRef<number>(0);

  React.useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const refreshPalette = () => {
      const activeColors = colorsRef.current;
      const resolved = (activeColors.length > 0 ? activeColors : DEFAULT_COLORS).map(
        (col) => parseColorRgb(ctx, resolveCssColor(container, col)),
      );
      while (resolved.length < 4) {
        resolved.push(resolved[resolved.length - 1] ?? [251, 247, 238]);
      }
      if (targetPaletteRef.current.length > 0) {
        prevPaletteRef.current = targetPaletteRef.current;
        fadeStartRef.current = performance.now();
      } else {
        prevPaletteRef.current = resolved;
      }
      targetPaletteRef.current = resolved.slice(0, 4);
    };

    refreshPalette();

    const mo = new MutationObserver(refreshPalette);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    let visible = true;

    const anchors: Array<{
      bx: number;
      by: number;
      ax: number;
      ay: number;
      fx: number;
      fy: number;
      phase: number;
      radius: number;
    }> = [
      { bx: 0.18, by: 0.22, ax: 0.16, ay: 0.12, fx: 0.22, fy: 0.19, phase: 0, radius: 0.85 },
      { bx: 0.82, by: 0.2, ax: 0.14, ay: 0.15, fx: 0.18, fy: 0.24, phase: 1.7, radius: 0.8 },
      { bx: 0.26, by: 0.8, ax: 0.15, ay: 0.13, fx: 0.21, fy: 0.17, phase: 3.1, radius: 0.85 },
      { bx: 0.78, by: 0.78, ax: 0.17, ay: 0.14, fx: 0.16, fy: 0.21, phase: 4.5, radius: 0.82 },
    ];

    const resize = () => {
      const w = Math.max(240, Math.floor(container.clientWidth / 2));
      const h = Math.max(180, Math.floor(container.clientHeight / 2));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = (now: number) => {
      raf = 0;
      const w = canvas.width;
      const h = canvas.height;
      const tSec = reduced ? 0 : now / 1000;
      const transitionMs = Math.max(1, transition * 1000);
      const mixFactor = prevPaletteRef.current
        ? Math.min(1, Math.max(0, (now - fadeStartRef.current) / transitionMs))
        : 1;

      const currentColors = targetPaletteRef.current.map((tgt, idx) => {
        const prv = prevPaletteRef.current?.[idx] ?? tgt;
        return mixRgb(prv, tgt, mixFactor);
      });

      const baseCol = currentColors[0] ?? [251, 247, 238];
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgb(${baseCol[0]}, ${baseCol[1]}, ${baseCol[2]})`;
      ctx.fillRect(0, 0, w, h);

      const distScale = Math.max(0, Math.min(2, distortion));
      const softScale = Math.max(0.25, Math.min(1.2, softness));
      const diag = Math.hypot(w, h);

      for (let i = 0; i < anchors.length; i++) {
        const a = anchors[i]!;
        const col = currentColors[i % currentColors.length]!;
        const cx =
          w *
          (a.bx + Math.sin(tSec * a.fx + a.phase) * a.ax * distScale);
        const cy =
          h *
          (a.by + Math.cos(tSec * a.fy + a.phase * 1.3) * a.ay * distScale);
        const r = diag * a.radius * (0.65 + softScale * 0.45);

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.72)`);
        grad.addColorStop(
          0.55,
          `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${(0.34 * softScale).toFixed(2)})`,
        );
        grad.addColorStop(1, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0)`);

        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      if (visible && (!reduced || mixFactor < 1)) {
        raf = requestAnimationFrame(draw);
      }
    };

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible && !raf) {
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(container);
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, [paletteSignature, distortion, softness, transition]);

  const clampedGrain = Math.max(0, Math.min(1, grain));
  const baseFreq = (0.95 / Math.max(0.6, grainSize)).toFixed(3);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn("relative overflow-hidden", className)}
      style={style}
      {...props}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      {clampedGrain > 0 ? (
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{
            opacity: Number((clampedGrain * 0.22).toFixed(3)),
            mixBlendMode: "overlay",
          }}
        >
          <filter id={filterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency={baseFreq}
              numOctaves="2"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${filterId})`} />
        </svg>
      ) : null}
    </div>
  );
}
