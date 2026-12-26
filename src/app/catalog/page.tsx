import React from "react";
import { db } from "@/db";
import { colors, patterns } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CatalogBrowser } from "@/components/CatalogBrowser";

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const [colorRows, patternRows] = await Promise.all([
    db.select().from(colors).where(eq(colors.isActive, true)).orderBy(asc(colors.code)),
    db.select().from(patterns).where(eq(patterns.isActive, true)).orderBy(asc(patterns.code)),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-gray-50/50">
      <Navbar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-10 lg:px-8">
        <div className="mb-8">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[#355c7d]">
            Behr &amp; Architectural Palette Directory
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-900">
            Paint Shades &amp; Wallcovering Catalog
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] text-gray-600">
            Browse manufacturer shade codes, Light Reflectance Values (LRV), undertones,
            and seamless wall textures. Click any item to test it live inside your room
            photograph.
          </p>
        </div>

        <CatalogBrowser colors={colorRows} patterns={patternRows} />
      </main>
      <Footer />
    </div>
  );
}
