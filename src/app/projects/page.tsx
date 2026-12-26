import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProjectsGallery } from "@/components/ProjectsGallery";

export const dynamic = "force-dynamic";

export default function ProjectsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50/50">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 lg:px-8">
        <div className="mb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
            Personal Design Library
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            Saved Designs &amp; Comparison Trials
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] text-gray-600">
            Re-open any saved room visualization to fine-tune wall polygon masks, switch
            between saved color trials, or export updated paint specification sheets.
          </p>
        </div>

        <ProjectsGallery />
      </main>
      <Footer />
    </div>
  );
}
