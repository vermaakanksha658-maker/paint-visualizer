"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { useAuth } from "@/components/AuthProvider";
import { Eye, EyeOff, ArrowRight, AlertCircle, ShieldCheck, User } from "lucide-react";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/studio";
  const { refreshUser } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      const user = await refreshUser();
      if (user?.role === "admin" && nextPath === "/studio") {
        router.push("/admin");
      } else {
        router.push(nextPath.startsWith("/") ? nextPath : "/studio");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: "user" | "admin") => {
    setMode("login");
    setError(null);
    if (role === "admin") {
      setEmail("admin@huewall.studio");
      setPassword("Admin@12345");
    } else {
      setEmail("demo@huewall.studio");
      setPassword("Demo@12345");
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[1040px] flex-1 items-center gap-10 px-6 py-12 lg:grid-cols-12">
      {/* Left Architectural Editorial Photo */}
      <div className="hidden overflow-hidden rounded-2xl border border-gray-200 bg-gray-100 lg:col-span-6 lg:block">
        <div className="relative aspect-[4/5] w-full">
          <img
            src="/images/hero-split-room.jpg"
            alt="Minimalist architectural slate blue accent wall"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-gray-900/80 via-gray-900/30 to-transparent p-6 text-white">
            <p className="font-mono text-[11px] uppercase tracking-widest text-gray-200">
              HueWall Studio Account
            </p>
            <h2 className="mt-1 text-xl font-semibold">
              Save room photos, build trial boards &amp; export paint specs.
            </h2>
          </div>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="lg:col-span-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h1>
              <p className="mt-1 text-[13px] text-gray-500">
                {mode === "login"
                  ? "Sign in to access saved room designs and custom uploads."
                  : "Start saving virtual paint trials across all your rooms."}
              </p>
            </div>
          </div>

          {/* Toggle Pills */}
          <div className="mt-6 grid grid-cols-2 rounded-lg bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-md py-2 text-[13px] font-medium transition-all ${
                mode === "login"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-md py-2 text-[13px] font-medium transition-all ${
                mode === "register"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Riya Sharma"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[14px] text-gray-900 focus:border-gray-900 focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-gray-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-[14px] text-gray-900 focus:border-gray-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "Minimum 8 characters" : "Enter password"}
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 pr-10 text-[14px] text-gray-900 focus:border-gray-900 focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-700"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-gray-800 disabled:opacity-60"
            >
              {submitting
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                  ? "Sign In"
                  : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo Accounts Quick-Fill Box */}
          <div className="mt-6 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Quick Demo Credentials
            </p>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => fillDemo("user")}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-[12px] transition-colors hover:border-gray-900"
              >
                <User className="h-4 w-4 shrink-0 text-[#8a9a86]" />
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">Demo Homeowner</p>
                  <p className="truncate font-mono text-[10px] text-gray-500">
                    demo@huewall.studio
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin")}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-[12px] transition-colors hover:border-gray-900"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#355c7d]" />
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">Admin Console</p>
                  <p className="truncate font-mono text-[10px] text-gray-500">
                    admin@huewall.studio
                  </p>
                </div>
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-[12px] text-gray-500">
            Want to test first?{" "}
            <Link href="/studio" className="font-medium text-gray-900 underline">
              Launch Studio in Guest Mode
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-50/60">
      <Navbar />
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center text-sm text-gray-500">
            Loading sign in...
          </div>
        }
      >
        <LoginFormContent />
      </Suspense>
    </div>
  );
}
