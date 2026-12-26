"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "./AuthProvider";
import {
  ChevronDown,
  LogOut,
  ShieldCheck,
  FolderHeart,
  Paintbrush,
  Menu,
  X,
} from "lucide-react";

const NAV_LINKS = [
  { href: "/studio", label: "Visualizer" },
  { href: "/catalog", label: "Color Catalog" },
  { href: "/projects", label: "Saved Designs" },
  { href: "/guide", label: "How It Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 h-16 w-full border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus:outline-none"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="6" fill="#111827" />
            <path d="M5 7C5 5.89543 5.89543 5 7 5H15V23H7C5.89543 23 5 22.1046 5 21V7Z" fill="#355C7D" />
            <path d="M15 5H21C22.1046 5 23 5.89543 23 7V14H15V5Z" fill="#C87D55" />
            <path d="M15 14H23V21C23 22.1046 22.1046 23 21 23H15V14Z" fill="#8A9A86" />
          </svg>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[17px] font-semibold tracking-tight text-gray-900">
              HueWall
            </span>
            <span className="hidden text-[11px] font-medium uppercase tracking-widest text-gray-400 sm:inline">
              Studio
            </span>
          </div>
        </Link>

        {/* Center Navigation */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-[14px] font-medium transition-colors ${
                  active
                    ? "bg-gray-100 text-gray-900"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-[14px] font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-gray-900 text-white"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Admin
            </Link>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2.5">
          {!user ? (
            <>
              <Link
                href="/login"
                className="hidden shrink-0 whitespace-nowrap rounded-md px-3.5 py-2 text-[14px] font-medium text-gray-700 transition-colors hover:bg-gray-100 sm:inline-flex"
              >
                Sign In
              </Link>
              <Link
                href="/studio"
                className="shrink-0 whitespace-nowrap rounded-md bg-gray-900 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition-colors hover:bg-gray-800"
              >
                Open Studio
              </Link>
            </>
          ) : (
            <div className="relative" ref={dropRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-gray-200 bg-white py-1.5 pl-1.5 pr-3 text-[13px] font-medium text-gray-800 transition-colors hover:bg-gray-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-[11px] font-semibold uppercase text-white">
                  {user.name.slice(0, 1)}
                </span>
                <span className="max-w-[120px] truncate">{user.name.split(" ")[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                  <div className="border-b border-gray-100 px-3 py-2">
                    <p className="truncate text-[13px] font-semibold text-gray-900">
                      {user.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-gray-500">
                      {user.email}
                    </p>
                  </div>
                  <Link
                    href="/studio"
                    onClick={() => setMenuOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-gray-700 hover:bg-gray-50"
                  >
                    <Paintbrush className="h-4 w-4 text-gray-400" />
                    Visualizer Studio
                  </Link>
                  <Link
                    href="/projects"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] text-gray-700 hover:bg-gray-50"
                  >
                    <FolderHeart className="h-4 w-4 text-gray-400" />
                    Saved Designs
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-gray-900 hover:bg-gray-50"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#355c7d]" />
                      Admin Panel &amp; KPIs
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-lg border-t border-gray-100 px-3 py-2 text-[13px] text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-gray-200 text-gray-700 md:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-b border-gray-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-[14px] font-medium text-gray-700 hover:bg-gray-100"
              >
                {item.label}
              </Link>
            ))}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-[14px] font-medium text-[#355c7d] hover:bg-gray-100"
              >
                Admin Panel
              </Link>
            )}
            {!user && (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-[14px] font-medium text-gray-900 hover:bg-gray-100"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
