import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AdminDashboard } from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50/50">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 lg:px-8">
        <div className="mb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
            Administration &amp; Telemetry
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            Admin Console &amp; Real-Time KPIs
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] text-gray-600">
            Manage paint shade specifications, wallpaper patterns, user activity,
            satisfaction feedback, and live platform settings.
          </p>
        </div>

        <AdminDashboard />
      </main>
      <Footer />
    </div>
  );
}
