"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import type { PaintColor, PatternItem } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { Search, Heart, ArrowUpRight, Copy, Check } from "lucide-react";

export function CatalogBrowser({
  colors,
  patterns,
}: {
  colors: PaintColor[];
  patterns: PatternItem[];
}) {
  const { user, toggleFavorite } = useAuth();
  const [tab, setTab] = useState<"colors" | "patterns">("colors");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("all");
  const [tag, setTag] = useState("all");
  const [style, setStyle] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const brands = useMemo(
    () => Array.from(new Set(colors.map((c) => c.brand))).sort(),
    [colors]
  );
  const allTags = useMemo(() => {
    const s = new Set<string>();
    colors.forEach((c) => c.tags.forEach((t) => s.add(t)));
    return Array.from(s).sort();
  }, [colors]);
  const allStyles = useMemo(
    () => Array.from(new Set(patterns.map((p) => p.style))).sort(),
    [patterns]
  );

  const filteredColors = useMemo(() => {
    return colors.filter((c) => {
      if (brand === "favorites" && !user?.favoriteColorIds.includes(c.id)) return false;
      if (brand !== "all" && brand !== "favorites" && c.brand !== brand) return false;
      if (tag !== "all" && !c.tags.includes(tag)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${c.name} ${c.code} ${c.brand} ${c.hex} ${c.undertone} ${c.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [colors, brand, tag, search, user?.favoriteColorIds]);

  const filteredPatterns = useMemo(() => {
    return patterns.filter((p) => {
      if (style !== "all" && p.style !== style) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${p.name} ${p.code} ${p.style} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [patterns, style, search]);

  const copyHex = (hex: string, id: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-lg bg-gray-100 p-1">
          <button
            type="button"
            onClick={() => setTab("colors")}
            className={`rounded-md px-4 py-2 text-[13px] font-medium transition-all ${
              tab === "colors"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Paint Shades ({colors.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("patterns")}
            className={`rounded-md px-4 py-2 text-[13px] font-medium transition-all ${
              tab === "patterns"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            Wallcoverings &amp; Textures ({patterns.length})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === "colors"
                ? "Search by shade name, code, HEX..."
                : "Search textures or style..."
            }
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-3 text-[13px] text-gray-900 focus:border-gray-900 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Filter Pills */}
      {tab === "colors" ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Brand:
          </span>
          {["all", ...(user ? ["favorites"] : []), ...brands].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBrand(b)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium capitalize transition-colors ${
                brand === b
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {b === "all" ? "All Brands" : b}
            </button>
          ))}

          <span className="ml-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Space:
          </span>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="rounded-full border border-gray-200 bg-white px-3 py-1 text-[12px] font-medium text-gray-700 focus:outline-none"
          >
            <option value="all">All Rooms &amp; Moods</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Style:
          </span>
          {["all", ...allStyles].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyle(s)}
              className={`rounded-full border px-3 py-1 text-[12px] font-medium capitalize transition-colors ${
                style === s
                  ? "border-gray-900 bg-gray-900 text-white"
                  : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
              }`}
            >
              {s === "all" ? "All Styles" : s}
            </button>
          ))}
        </div>
      )}

      {/* Results Grid */}
      {tab === "colors" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredColors.map((c) => {
            const isFav = user?.favoriteColorIds.includes(c.id) || false;
            return (
              <div
                key={c.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all hover:border-gray-300 hover:shadow-md"
              >
                <div
                  className="relative h-36 w-full border-b border-black/5"
                  style={{ backgroundColor: c.hex }}
                >
                  {user && (
                    <button
                      type="button"
                      onClick={() => toggleFavorite("color", c.id)}
                      aria-label={`Toggle favorite ${c.name}`}
                      className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-gray-700 shadow-sm backdrop-blur-xs transition-transform hover:scale-105"
                    >
                      <Heart
                        className={`h-4 w-4 ${isFav ? "fill-red-500 text-red-500" : ""}`}
                      />
                    </button>
                  )}
                  <span className="absolute bottom-2.5 left-3 rounded-md bg-white/90 px-2 py-0.5 font-mono text-[11px] font-medium text-gray-900 backdrop-blur-xs">
                    {c.code}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[15px] font-semibold text-gray-900">
                        {c.name}
                      </h3>
                      <p className="text-[12px] text-gray-500">
                        {c.brand} · {c.undertone}
                      </p>
                    </div>
                    <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[10px] text-gray-600">
                      LRV {c.lrv}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between rounded-lg bg-gray-50 px-2.5 py-1.5 font-mono text-[11px] text-gray-600">
                    <span>{c.hex}</span>
                    <button
                      type="button"
                      onClick={() => copyHex(c.hex, c.id)}
                      className="inline-flex items-center gap-1 text-gray-500 hover:text-gray-900"
                    >
                      {copiedId === c.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1">
                    {c.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  <Link
                    href={`/studio?color=${c.code}`}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white py-2 text-[12px] font-semibold text-gray-900 transition-colors hover:border-gray-900 hover:bg-gray-900 hover:text-white"
                  >
                    Preview in Studio
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
          {filteredColors.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-gray-300 bg-white py-14 text-center text-[14px] text-gray-500">
              No paint shades match your current filters.
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPatterns.map((p) => (
            <div
              key={p.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all hover:border-gray-300 hover:shadow-md"
            >
              <div className="relative h-48 overflow-hidden bg-gray-100">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-gray-900">
                  {p.style}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-gray-900">{p.name}</h3>
                  <span className="font-mono text-[11px] text-gray-400">{p.code}</span>
                </div>
                <p className="mt-2 flex-1 text-[13px] leading-relaxed text-gray-600">
                  {p.description}
                </p>
                <div className="mt-3 flex items-center justify-between text-[12px] text-gray-500">
                  <span>{p.dimensions}</span>
                  <span className="font-mono text-[11px]">Scale {p.scaleFactor}×</span>
                </div>
                <Link
                  href={`/studio?pattern=${p.code}`}
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-gray-800"
                >
                  Apply to Room Wall
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
