import React from "react";
import Link from "next/link";
import { db } from "@/db";
import { colors, patterns, presetRooms } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { HeroBeforeAfter } from "@/components/HeroBeforeAfter";
import {
  ArrowRight,
  Upload,
  Pentagon,
  SlidersHorizontal,
  Download,
  Sparkles,
  CheckCircle2,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [catalogColors, catalogPatterns, rooms] = await Promise.all([
    db.select().from(colors).where(eq(colors.isActive, true)).orderBy(asc(colors.code)),
    db.select().from(patterns).where(eq(patterns.isActive, true)).orderBy(asc(patterns.code)),
    db.select().from(presetRooms).orderBy(asc(presetRooms.name)),
  ]);

  const heroShades = catalogColors
    .filter((c) => ["HW-B402", "HW-G210", "HW-T305", "HW-B428"].includes(c.code))
    .map((c) => ({ code: c.code, name: c.name, hex: c.hex }));

  const previewColors = catalogColors.slice(0, 8);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="mx-auto max-w-[1440px] px-6 pb-16 pt-12 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-[12px] font-medium text-gray-700">
                <Sparkles className="h-3.5 w-3.5 text-[#355c7d]" />
                Interactive Room Paint &amp; Design Studio
              </div>

              <h1 className="mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-gray-900 sm:text-5xl">
                Visualize real paint colors on your walls before you paint.
              </h1>

              <p className="mt-5 text-[16px] leading-relaxed text-gray-600">
                Stop guessing from tiny shade cards. Upload your room photo, outline
                any wall with polygon or brush tools, apply solid paints, dual-tone
                splits, or textured wallpapers, and compare realistic before-and-after
                daylight previews in seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/studio"
                  className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-3 text-[14px] font-medium text-white shadow-sm transition-colors hover:bg-gray-800"
                >
                  Open Visualizer Studio
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-3 text-[14px] font-medium text-gray-800 transition-colors hover:bg-gray-50"
                >
                  Browse {catalogColors.length} Paint Shades
                </Link>
              </div>

              {/* Clean trust highlights */}
              <div className="mt-8 grid grid-cols-2 gap-3 border-t border-gray-100 pt-6 text-[13px] text-gray-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#8a9a86]" />
                  Realistic multiply lighting
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#8a9a86]" />
                  Dual-tone &amp; pattern modes
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#8a9a86]" />
                  Polygon &amp; brush masking
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#8a9a86]" />
                  Save &amp; compare trials
                </div>
              </div>
            </div>

            {/* Right Interactive Before/After Slider */}
            <div className="lg:col-span-7">
              <HeroBeforeAfter shades={heroShades} />
            </div>
          </div>
        </section>

        {/* HOW IT WORKS STRIP */}
        <section className="border-y border-gray-200 bg-gray-50/60">
          <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
                  4-Step Workflow
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                  Built for confident interior color decisions
                </h2>
              </div>
              <Link
                href="/guide"
                className="text-[13px] font-medium text-gray-700 underline underline-offset-4 hover:text-gray-900"
              >
                Read User Guide &amp; PRD Docs
              </Link>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  step: "01",
                  icon: Upload,
                  title: "Upload Your Room",
                  desc: "Upload a JPG, PNG, or WEBP room photograph or pick one of our sunlit architectural presets.",
                },
                {
                  step: "02",
                  icon: Pentagon,
                  title: "Select Wall Area",
                  desc: "Click corners with the draggable Polygon tool or paint/erase freehand edges using the Brush tool.",
                },
                {
                  step: "03",
                  icon: SlidersHorizontal,
                  title: "Apply Paint & Finish",
                  desc: "Test solid shades, dual-tone splits, or seamless wallpapers with matte, eggshell, satin sheen & opacity.",
                },
                {
                  step: "04",
                  icon: Download,
                  title: "Compare & Export",
                  desc: "Drag the before/after split handle, save multiple design trials per photo, and download PNG mockups.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-gray-200 bg-white p-6 transition-shadow hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-gray-800">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[12px] font-medium text-gray-400">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[16px] font-semibold text-gray-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SAMPLE ROOMS */}
        <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
                Instant Demo Rooms
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                Launch the studio with a pre-masked room
              </h2>
            </div>
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-900 hover:underline"
            >
              Or upload your own room photo
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {rooms.map((room) => (
              <Link
                key={room.id}
                href={`/studio?room=${room.slug}`}
                className="group overflow-hidden rounded-xl border border-gray-200 bg-white transition-all hover:border-gray-300 hover:shadow-md"
              >
                <div className="aspect-[3/2] overflow-hidden bg-gray-100">
                  <img
                    src={room.imageUrl}
                    alt={room.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-center justify-between p-4">
                  <div>
                    <h3 className="text-[14px] font-semibold text-gray-900">
                      {room.name}
                    </h3>
                    <p className="text-[12px] text-gray-500">{room.roomType}</p>
                  </div>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition-colors group-hover:border-gray-900 group-hover:bg-gray-900 group-hover:text-white">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CURATED COLOR & PATTERN PREVIEW */}
        <section className="border-t border-gray-200 bg-gray-50/50">
          <div className="mx-auto max-w-[1440px] px-6 py-16 lg:px-8 lg:py-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
                  Curated Shades &amp; Wallcoverings
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900 sm:text-3xl">
                  Explore paint shades from our live catalog
                </h2>
              </div>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-900 hover:underline"
              >
                View full catalog ({catalogColors.length} shades, {catalogPatterns.length} textures)
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
              {previewColors.map((c) => (
                <Link
                  key={c.id}
                  href={`/studio?color=${c.code}`}
                  className="group overflow-hidden rounded-xl border border-gray-200 bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className="h-24 w-full border-b border-black/5"
                    style={{ backgroundColor: c.hex }}
                  />
                  <div className="p-2.5">
                    <p className="truncate text-[12px] font-semibold text-gray-900">
                      {c.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-gray-500">
                      {c.hex}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {catalogPatterns.map((p) => (
                <Link
                  key={p.id}
                  href={`/studio?pattern=${p.code}`}
                  className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 transition-all hover:border-gray-300 hover:shadow-sm"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-14 w-14 shrink-0 rounded-lg border border-gray-100 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-gray-900">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-gray-500">{p.style}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ARCHITECTURAL CALLOUT */}
        <section className="mx-auto max-w-[1440px] px-6 py-16 lg:px-8">
          <div className="grid overflow-hidden rounded-2xl border border-gray-200 bg-gray-900 lg:grid-cols-12">
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                Built for Homeowners, Designers &amp; Paint Retailers
              </span>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Cut repainting mistakes with realistic digital consultations.
              </h2>
              <p className="mt-4 text-[14px] leading-relaxed text-gray-300">
                Save multiple design trials on the same room photograph, collect client
                satisfaction feedback, and manage your paint catalog &amp; KPI analytics
                from a unified Admin Console.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/studio"
                  className="rounded-lg bg-white px-5 py-2.5 text-[13px] font-semibold text-gray-900 transition-colors hover:bg-gray-100"
                >
                  Start Visualizing Free
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg border border-gray-700 px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-gray-800"
                >
                  Sign In / Demo Accounts
                </Link>
              </div>
            </div>
            <div className="relative min-h-[260px] lg:col-span-6">
              <img
                src="/images/hero-split-room.jpg"
                alt="Architectural slate blue accent wall studio"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
