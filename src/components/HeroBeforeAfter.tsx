"use client";

import React, { useState, useRef, useCallback } from "react";
import { MoveHorizontal } from "lucide-react";

interface HeroShade {
  code: string;
  name: string;
  hex: string;
}

const DEFAULT_HERO_SHADES: HeroShade[] = [
  { code: "HW-B402", name: "Ocean Breeze Blue", hex: "#355C7D" },
  { code: "HW-G210", name: "Eucalyptus Sage", hex: "#8A9A86" },
  { code: "HW-T305", name: "Baked Terracotta", hex: "#C87D55" },
  { code: "HW-B428", name: "Midnight Blueprint", hex: "#233647" },
];

// Normalized SVG polygon points matched to public/images/room-living.jpg
const LIVING_WALL_SVG_POINTS =
  "44,0 1000,0 1000,728 736,728 725,585 690,565 308,565 275,585 260,728 44,728";

export function HeroBeforeAfter({ shades }: { shades?: HeroShade[] }) {
  const palette = shades && shades.length > 0 ? shades : DEFAULT_HERO_SHADES;
  const [selected, setSelected] = useState<HeroShade>(palette[0]);
  const [splitPct, setSplitPct] = useState(56);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateSplit = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.max(8, Math.min(92, raw)));
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSplit(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSplit(e.clientX);
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div className="space-y-3">
      {/* Main Interactive Comparison Frame */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative aspect-[3/2] w-full cursor-ew-resize select-none overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 shadow-[0_20px_50px_-15px_rgba(17,24,39,0.12)] touch-none"
        role="slider"
        aria-label="Before and after wall paint comparison slider"
        aria-valuemin={8}
        aria-valuemax={92}
        aria-valuenow={Math.round(splitPct)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") setSplitPct((p) => Math.max(8, p - 4));
          if (e.key === "ArrowRight") setSplitPct((p) => Math.min(92, p + 4));
        }}
      >
        {/* Base Unpainted Image (Before) */}
        <img
          src="/images/room-living.jpg"
          alt="Sunlit living room before virtual wall painting"
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Painted Layer clipped from 0 to splitPct */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
          }}
        >
          <img
            src="/images/room-living.jpg"
            alt="Sunlit living room after virtual wall painting"
            className="h-full w-full object-cover"
            draggable={false}
          />
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            style={{ mixBlendMode: "multiply" }}
          >
            <polygon
              points={LIVING_WALL_SVG_POINTS}
              fill={selected.hex}
              fillOpacity="0.88"
            />
          </svg>
        </div>

        {/* Crisp Split Divider & Handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_12px_rgba(0,0,0,0.28)]"
          style={{ left: `${splitPct}%`, transform: "translateX(-1px)" }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-800 shadow-lg">
            <MoveHorizontal className="h-4 w-4" />
          </div>
        </div>

        {/* Minimal Floating Labels */}
        <span className="pointer-events-none absolute left-3.5 top-3.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-gray-900 shadow-sm backdrop-blur-sm">
          After · {selected.name}
        </span>
        <span className="pointer-events-none absolute right-3.5 top-3.5 rounded-full bg-gray-900/75 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white backdrop-blur-sm">
          Original Wall
        </span>
      </div>

      {/* Live Hero Shade Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Try Live:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {palette.map((shade) => {
              const active = shade.code === selected.code;
              return (
                <button
                  key={shade.code}
                  type="button"
                  onClick={() => setSelected(shade)}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-all ${
                    active
                      ? "border-gray-900 bg-white text-gray-900 shadow-sm"
                      : "border-transparent bg-transparent text-gray-600 hover:border-gray-200 hover:bg-white"
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: shade.hex }}
                  />
                  <span className="hidden sm:inline">{shade.name.split(" ")[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <span className="font-mono text-[11px] text-gray-500">
          {selected.code} · {selected.hex}
        </span>
      </div>
    </div>
  );
}
