import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  Upload,
  Pentagon,
  Brush,
  SplitSquareHorizontal,
  Download,
  Layers,
  Code2,
  Database,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

export default function GuidePage() {
  const endpoints = [
    { method: "POST", path: "/api/auth/register", desc: "Create homeowner user account & issue JWT cookie" },
    { method: "POST", path: "/api/auth/login", desc: "Authenticate credentials & set httpOnly JWT session" },
    { method: "POST", path: "/api/auth/logout", desc: "Clear session cookie" },
    { method: "GET", path: "/api/auth/me", desc: "Fetch active session user profile & favorites" },
    { method: "GET / POST", path: "/api/colors", desc: "Filter active shades; Admin creates new shade" },
    { method: "PATCH / DELETE", path: "/api/colors/[id]", desc: "Admin updates or removes shade details" },
    { method: "GET / POST", path: "/api/patterns", desc: "Browse seamless wallcoverings; Admin adds texture" },
    { method: "GET", path: "/api/preset-rooms", desc: "Fetch sunlit architectural rooms & default wall polygons" },
    { method: "POST", path: "/api/upload", desc: "Validate magic-bytes (JPG/PNG/WEBP) & store room photo" },
    { method: "GET / POST", path: "/api/projects", desc: "List user saved designs or persist new visualization" },
    { method: "GET / PATCH / DELETE", path: "/api/projects/[id]", desc: "Manage room mask polygons, colors, sheen & notes" },
    { method: "POST", path: "/api/projects/[id]/trials", desc: "Save additional design trial variant per room image" },
    { method: "GET", path: "/api/admin/overview", desc: "Admin real-time KPIs, 7-day trend & satisfaction ratings" },
    { method: "GET / PATCH", path: "/api/admin/settings", desc: "Admin system configurations management" },
    { method: "POST", path: "/api/feedback", desc: "Submit user satisfaction rating (1–5) & review comment" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/40">
      <Navbar />
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-6 py-12 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
            User Guide · PRD &amp; Developer Reference
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900 sm:text-4xl">
            How to use HueWall Smart Wall Paint Visualizer
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-gray-600">
            Step-by-step instructions for homeowners, interior designers, and paint
            consultants — plus complete REST API and database schema documentation
            matching the Smart Wall Paint Visualizer PRD.
          </p>
        </div>

        {/* Step-by-step Guide Cards */}
        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Upload,
              title: "1. Upload or Choose a Room",
              desc: "Start immediately with one of our 4 sunlit preset rooms or sign in to upload your own JPG, PNG, or WEBP room photograph (up to 8 MB). Ensure good natural daylight for realistic previews.",
            },
            {
              icon: Pentagon,
              title: "2. Trace with Polygon Tool",
              desc: "Select Draw Polygon and click each corner around your target wall. Click the first dark dot (or press Close Wall) to seal the wall area. Switch to Adjust Nodes to drag any corner live.",
            },
            {
              icon: Brush,
              title: "3. Refine with Brush & Eraser",
              desc: "Use Brush Paint to fill tight alcoves and Erase Edge to cleanly remove paint from lamps, curtains, wall sockets, or indoor plants. Hit Undo anytime.",
            },
            {
              icon: Layers,
              title: "4. Try Solid, Dual-Tone & Patterns",
              desc: "Pick any curated shade in Solid mode, create horizontal or vertical wainscoting splits in Dual-Tone mode, or tile seamless herringbone, botanical, terrazzo, linen & art deco wallpapers.",
            },
            {
              icon: SplitSquareHorizontal,
              title: "5. Compare Before & After",
              desc: "Click Before / After in the top bar and drag the vertical split handle directly across your photograph, or press and hold Hold Original to verify your shade under true lighting.",
            },
            {
              icon: Download,
              title: "6. Save Trials & Export Spec PNG",
              desc: "Save your project to PostgreSQL, record multiple Design Trials on the same photo for side-by-side comparison, and Export PNG with an embedded paint code & HEX specification strip.",
            },
          ].map((s) => (
            <div key={s.title} className="rounded-2xl border border-gray-200 bg-white p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-gray-900">
                <s.icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-[16px] font-semibold text-gray-900">{s.title}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-gray-600">{s.desc}</p>
            </div>
          ))}
        </section>

        {/* Calibration Disclaimer Banner */}
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-[13px] text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong>Color Calibration Notice:</strong> Uploaded photos must be owned by
            you. Our multiply lighting engine preserves real room shadows and plaster
            texture, but actual paint appearance varies depending on bulb warmth, window
            direction, primer, screen calibration, and finish sheen. Always verify with a
            physical sample swatch before full repainting.
          </p>
        </div>

        {/* Architecture & Stack Note */}
        <section className="mt-14 rounded-2xl border border-gray-200 bg-white p-7">
          <div className="flex items-center gap-2.5">
            <Database className="h-5 w-5 text-[#355c7d]" />
            <h2 className="text-xl font-semibold text-gray-900">
              Data Model &amp; Stack Architecture
            </h2>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
            This live full-stack implementation adapts the Smart Wall Paint Visualizer PRD
            to a modern production <strong>Next.js (App Router) + React + TypeScript +
            Node.js REST API + PostgreSQL (Drizzle ORM) + HTML5 Canvas + HS256 JWT
            Authentication</strong> stack. Normalized relational tables mirror every
            collection specified in the PRD: <code className="font-mono text-xs">users</code>,{" "}
            <code className="font-mono text-xs">colors</code>,{" "}
            <code className="font-mono text-xs">patterns</code>,{" "}
            <code className="font-mono text-xs">preset_rooms</code>,{" "}
            <code className="font-mono text-xs">projects</code>,{" "}
            <code className="font-mono text-xs">project_trials</code>,{" "}
            <code className="font-mono text-xs">activity_logs</code>,{" "}
            <code className="font-mono text-xs">system_settings</code>, and{" "}
            <code className="font-mono text-xs">feedback</code>.
          </p>
        </section>

        {/* REST API Reference */}
        <section id="api" className="mt-8 rounded-2xl border border-gray-200 bg-white p-7">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-[#355c7d]" />
            <h2 className="text-xl font-semibold text-gray-900">REST API Reference</h2>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-gray-200 bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-4 py-2.5">Method</th>
                  <th className="px-4 py-2.5">Endpoint</th>
                  <th className="px-4 py-2.5">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {endpoints.map((ep) => (
                  <tr key={ep.path}>
                    <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-[#355c7d]">
                      {ep.method}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[12px] text-gray-900">
                      {ep.path}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600">{ep.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-5 py-2.5 text-[14px] font-medium text-white hover:bg-gray-800"
          >
            Open Visualizer Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/admin"
            className="rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-[14px] font-medium text-gray-800 hover:bg-gray-50"
          >
            Explore Admin KPIs
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
