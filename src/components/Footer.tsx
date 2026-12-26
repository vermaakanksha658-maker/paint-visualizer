import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50/70">
      <div className="mx-auto max-w-[1440px] px-6 py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 rounded bg-gradient-to-br from-[#355c7d] via-[#8a9a86] to-[#c87d55]" />
              <span className="text-[16px] font-semibold tracking-tight text-gray-900">
                HueWall Smart Wall Paint Visualizer
              </span>
            </div>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-gray-600">
              Preview realistic wall paint colors, dual-tone splits, and textured
              wallcoverings directly on your own room photographs before buying a
              single can of paint. Inspired by Behr Paint Visualizer &amp; Unified Mentor
              collaborative specifications.
            </p>
            <p className="mt-3 text-[11px] text-gray-400">
              Disclaimer: Digital paint shades are calibrated for daylight studio previews.
              Actual finishes may vary depending on ambient lighting, screen calibration,
              primer, and plaster texture.
            </p>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-gray-900">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-gray-600">
              <li>
                <Link href="/studio" className="hover:text-gray-900">
                  Interactive Visualizer
                </Link>
              </li>
              <li>
                <Link href="/catalog" className="hover:text-gray-900">
                  Paint &amp; Pattern Catalog
                </Link>
              </li>
              <li>
                <Link href="/projects" className="hover:text-gray-900">
                  Saved Design Trials
                </Link>
              </li>
              <li>
                <Link href="/guide" className="hover:text-gray-900">
                  How It Works &amp; PRD Docs
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-gray-900">
              Account &amp; Admin
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-gray-600">
              <li>
                <Link href="/login" className="hover:text-gray-900">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-gray-900">
                  Admin Console &amp; KPIs
                </Link>
              </li>
              <li>
                <Link href="/guide#api" className="hover:text-gray-900">
                  REST API Reference
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-gray-200 pt-6 text-[12px] text-gray-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} HueWall Studio — Smart Wall Paint Visualizer.</p>
          <p className="font-mono text-[11px] text-gray-400">
            Next.js · React · HTML5 Canvas · Node.js REST API · PostgreSQL (Drizzle ORM) · JWT Auth
          </p>
        </div>
      </div>
    </footer>
  );
}
