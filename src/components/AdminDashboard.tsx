"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import type { PaintColor, PatternItem } from "@/lib/types";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import {
  BarChart3,
  Palette,
  Grid,
  Users,
  Settings,
  Plus,
  Trash2,
  ShieldAlert,
  Save,
  Star,
  Check,
  AlertCircle,
  Upload,
  Layers,
  Download,
  Clock,
} from "lucide-react";

type AdminTab = "analytics" | "colors" | "patterns" | "users" | "settings";

interface OverviewData {
  kpis: {
    totalUsers: number;
    roomsUploaded: number;
    designsSaved: number;
    designsDownloaded: number;
    activeColors: number;
    activePatterns: number;
    avgSessionSeconds: number;
    avgSatisfaction: number;
    feedbackCount: number;
  };
  trend: Array<{ day: string; uploads: number; saved: number; downloads: number }>;
  topColors: Array<{ name: string; hex: string; brand: string; count: number }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    sessionSeconds: number;
    projectCount: number;
    createdAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    userName: string;
    action: string;
    entityType: string;
    createdAt: string;
  }>;
  feedback: Array<{
    id: string;
    userName: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
}

interface SettingRow {
  key: string;
  value: unknown;
  description: string;
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s}s`;
}

export function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>("analytics");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [colors, setColors] = useState<PaintColor[]>([]);
  const [patterns, setPatterns] = useState<PatternItem[]>([]);
  const [settings, setSettings] = useState<SettingRow[]>([]);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Add Color form state
  const [newColor, setNewColor] = useState({
    code: "",
    name: "",
    hex: "#4A6FA5",
    brand: "Behr",
    undertone: "Cool Slate",
    lrv: 34,
    tags: "Living Room, Accent",
  });

  // Add Pattern form state
  const [newPattern, setNewPattern] = useState({
    code: "",
    name: "",
    style: "Geometric",
    description: "",
    imageUrl: "/images/pattern-herringbone.jpg",
    scaleFactor: 1.0,
    dimensions: "53cm × 10m roll",
  });

  const flash = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 3200);
  };

  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;
    let active = true;
    Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/colors?includeInactive=true", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/patterns?includeInactive=true", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null
      ),
      fetch("/api/admin/settings", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([ov, cData, pData, sData]) => {
      if (!active) return;
      if (ov) setOverview(ov);
      if (cData) setColors(cData.colors || []);
      if (pData) setPatterns(pData.patterns || []);
      if (sData) setSettings(sData.settings || []);
    });
    return () => {
      active = false;
    };
  }, [authLoading, user]);

  const handleAddColor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/colors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newColor.code,
        name: newColor.name,
        hex: newColor.hex,
        brand: newColor.brand,
        undertone: newColor.undertone,
        lrv: Number(newColor.lrv) || 40,
        tags: newColor.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        finishOptions: ["matte", "eggshell", "satin", "glossy"],
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash("err", data.error || "Could not add paint color.");
      return;
    }
    setColors((prev) => [...prev, data.color]);
    setNewColor({
      code: "",
      name: "",
      hex: "#4A6FA5",
      brand: "Behr",
      undertone: "Cool Slate",
      lrv: 34,
      tags: "Living Room, Accent",
    });
    flash("ok", `Added shade ${data.color.name} (${data.color.code}).`);
  };

  const handleDeleteColor = async (id: string) => {
    const res = await fetch(`/api/colors/${id}`, { method: "DELETE" });
    if (res.ok) {
      setColors((prev) => prev.filter((c) => c.id !== id));
      flash("ok", "Paint color removed.");
    }
  };

  const handleToggleColor = async (c: PaintColor) => {
    const res = await fetch(`/api/colors/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      const data = await res.json();
      setColors((prev) => prev.map((x) => (x.id === c.id ? data.color : x)));
    }
  };

  const handleAddPattern = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/patterns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newPattern,
        scaleFactor: Number(newPattern.scaleFactor) || 1.0,
        isActive: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      flash("err", data.error || "Could not add pattern.");
      return;
    }
    setPatterns((prev) => [...prev, data.pattern]);
    setNewPattern({
      code: "",
      name: "",
      style: "Geometric",
      description: "",
      imageUrl: "/images/pattern-herringbone.jpg",
      scaleFactor: 1.0,
      dimensions: "53cm × 10m roll",
    });
    flash("ok", `Added texture ${data.pattern.name}.`);
  };

  const handleDeletePattern = async (id: string) => {
    const res = await fetch(`/api/patterns/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPatterns((prev) => prev.filter((p) => p.id !== id));
      flash("ok", "Pattern removed.");
    }
  };

  const handleSaveSetting = async (row: SettingRow, nextVal: unknown) => {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: row.key, value: nextVal }),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings((prev) => prev.map((s) => (s.key === row.key ? data.setting : s)));
      flash("ok", `Saved setting "${row.key}".`);
    } else {
      flash("err", "Failed to save configuration.");
    }
  };

  if (authLoading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white" />
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          Administrator Access Required
        </h2>
        <p className="mt-2 text-[13px] text-gray-600">
          Please sign in with an administrator account to manage paint shades, patterns,
          system settings, and KPI analytics.
        </p>
        <Link
          href="/login?next=/admin"
          className="mt-6 inline-flex rounded-lg bg-gray-900 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800"
        >
          Sign In as Admin
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-gray-200 bg-white p-1">
          {[
            { id: "analytics" as AdminTab, label: "KPI Analytics", icon: BarChart3 },
            { id: "colors" as AdminTab, label: `Colors (${colors.length})`, icon: Palette },
            { id: "patterns" as AdminTab, label: `Patterns (${patterns.length})`, icon: Grid },
            { id: "users" as AdminTab, label: "Users & Activity", icon: Users },
            { id: "settings" as AdminTab, label: "System Config", icon: Settings },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                tab === t.id
                  ? "bg-gray-900 text-white"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        {notice && (
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${
              notice.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {notice.type === "ok" ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            {notice.text}
          </div>
        )}
      </div>

      {/* ANALYTICS & KPI TAB */}
      {tab === "analytics" && overview && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              {
                label: "Rooms Uploaded",
                value: overview.kpis.roomsUploaded,
                icon: Upload,
                sub: "JPG/PNG/WEBP",
              },
              {
                label: "Designs Saved",
                value: overview.kpis.designsSaved,
                icon: Layers,
                sub: `${overview.kpis.totalUsers} users`,
              },
              {
                label: "PNG Downloads",
                value: overview.kpis.designsDownloaded,
                icon: Download,
                sub: "Exported specs",
              },
              {
                label: "Avg Session",
                value: formatDuration(overview.kpis.avgSessionSeconds),
                icon: Clock,
                sub: "Active studio time",
              },
              {
                label: "Satisfaction",
                value: `${overview.kpis.avgSatisfaction || "—"} / 5`,
                icon: Star,
                sub: `${overview.kpis.feedbackCount} reviews`,
              },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium text-gray-500">{kpi.label}</span>
                  <kpi.icon className="h-4 w-4 text-gray-400" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold text-gray-900">
                  {kpi.value}
                </p>
                <p className="mt-1 text-[11px] text-gray-400">{kpi.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* 7-day Usage Trend */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-7">
              <h3 className="text-[15px] font-semibold text-gray-900">
                7-Day Platform Activity
              </h3>
              <p className="text-[12px] text-gray-500">
                Uploads, saved room designs, and exported PNG previews
              </p>
              <div className="mt-5 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#6b7280" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6b7280" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid #e5e7eb",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="uploads" name="Uploads" fill="#355c7d" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="saved" name="Saved Designs" fill="#8a9a86" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="downloads" name="Downloads" fill="#c87d55" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Most Selected Paint Shades */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 lg:col-span-5">
              <h3 className="text-[15px] font-semibold text-gray-900">
                Most Popular Shades
              </h3>
              <p className="text-[12px] text-gray-500">
                Based on saved room visualizations &amp; favorites
              </p>
              <div className="mt-5 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.topColors} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={120}
                      tick={{ fontSize: 11, fill: "#374151" }}
                    />
                    <Tooltip />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {overview.topColors.map((entry, idx) => (
                        <Cell key={idx} fill={entry.hex} stroke="#e5e7eb" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COLORS CRUD TAB */}
      {tab === "colors" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddColor}
            className="h-fit space-y-3 rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-4"
          >
            <h3 className="text-[15px] font-semibold text-gray-900">
              Add New Paint Shade
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-gray-600">Shade Code</label>
                <input
                  required
                  value={newColor.code}
                  onChange={(e) => setNewColor({ ...newColor, code: e.target.value })}
                  placeholder="HW-V701"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-gray-600">Brand</label>
                <input
                  required
                  value={newColor.brand}
                  onChange={(e) => setNewColor({ ...newColor, brand: e.target.value })}
                  placeholder="Behr"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">Shade Name</label>
              <input
                required
                value={newColor.name}
                onChange={(e) => setNewColor({ ...newColor, name: e.target.value })}
                placeholder="Nordic Dusk Blue"
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-gray-600">HEX Color</label>
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="color"
                    value={newColor.hex}
                    onChange={(e) => setNewColor({ ...newColor, hex: e.target.value.toUpperCase() })}
                    className="h-9 w-10 cursor-pointer rounded border border-gray-200"
                  />
                  <input
                    required
                    value={newColor.hex}
                    onChange={(e) => setNewColor({ ...newColor, hex: e.target.value.toUpperCase() })}
                    className="w-full rounded-lg border border-gray-200 px-2.5 py-1.5 font-mono text-[12px]"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-medium text-gray-600">LRV (1-99)</label>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={newColor.lrv}
                  onChange={(e) => setNewColor({ ...newColor, lrv: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 font-mono text-[13px]"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">Undertone</label>
              <input
                value={newColor.undertone}
                onChange={(e) => setNewColor({ ...newColor, undertone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">
                Tags (comma-separated)
              </label>
              <input
                value={newColor.tags}
                onChange={(e) => setNewColor({ ...newColor, tags: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
              />
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              Add Paint Shade
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Shade</th>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Brand</th>
                    <th className="px-4 py-3">HEX / LRV</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {colors.map((c) => (
                    <tr key={c.id} className="hover:bg-gray-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-7 w-7 rounded-md border border-black/10"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span className="font-medium text-gray-900">{c.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-gray-600">{c.code}</td>
                      <td className="px-4 py-3 text-gray-600">{c.brand}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-gray-600">
                        {c.hex} · {c.lrv}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleColor(c)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            c.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {c.isActive ? "Active" : "Hidden"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteColor(c.id)}
                          className="rounded p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${c.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* PATTERNS CRUD TAB */}
      {tab === "patterns" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddPattern}
            className="h-fit space-y-3 rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-4"
          >
            <h3 className="text-[15px] font-semibold text-gray-900">
              Add Wallpaper / Texture
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-gray-600">Code</label>
                <input
                  required
                  value={newPattern.code}
                  onChange={(e) => setNewPattern({ ...newPattern, code: e.target.value })}
                  placeholder="PAT-006"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 font-mono text-[13px]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-gray-600">Style</label>
                <input
                  required
                  value={newPattern.style}
                  onChange={(e) => setNewPattern({ ...newPattern, style: e.target.value })}
                  placeholder="Minimal"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">Pattern Name</label>
              <input
                required
                value={newPattern.name}
                onChange={(e) => setNewPattern({ ...newPattern, name: e.target.value })}
                placeholder="Soft Chalk Limewash"
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">Description</label>
              <textarea
                required
                rows={2}
                value={newPattern.description}
                onChange={(e) =>
                  setNewPattern({ ...newPattern, description: e.target.value })
                }
                placeholder="Subtle textured interior wallcovering swatch..."
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-gray-600">
                Texture Image Path
              </label>
              <select
                value={newPattern.imageUrl}
                onChange={(e) => setNewPattern({ ...newPattern, imageUrl: e.target.value })}
                className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[13px]"
              >
                <option value="/images/pattern-herringbone.jpg">Herringbone Plaster</option>
                <option value="/images/pattern-botanical.jpg">Botanical Line</option>
                <option value="/images/pattern-terrazzo.jpg">Terrazzo Speck</option>
                <option value="/images/pattern-linen.jpg">Flax Linen</option>
                <option value="/images/pattern-artdeco.jpg">Slate Art Deco</option>
              </select>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-900 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              Add Texture Pattern
            </button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {patterns.map((p) => (
              <div
                key={p.id}
                className="flex gap-3.5 rounded-2xl border border-gray-200 bg-white p-4"
              >
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-20 w-20 shrink-0 rounded-xl border border-gray-100 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="truncate text-[14px] font-semibold text-gray-900">
                      {p.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleDeletePattern(p.id)}
                      className="text-gray-400 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-gray-400">
                    {p.code} · {p.style} · {p.dimensions}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[12px] text-gray-600">
                    {p.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS, ACTIVITY & FEEDBACK TAB */}
      {tab === "users" && overview && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white lg:col-span-7">
            <div className="border-b border-gray-200 px-5 py-4">
              <h3 className="text-[15px] font-semibold text-gray-900">
                Registered Users ({overview.users.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-gray-50 text-[11px] uppercase tracking-wider text-gray-500">
                  <tr>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Designs</th>
                    <th className="px-4 py-2.5">Session Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {overview.users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{u.name}</p>
                        <p className="font-mono text-[11px] text-gray-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${
                            u.role === "admin"
                              ? "bg-[#355c7d]/10 text-[#355c7d]"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px]">{u.projectCount}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-gray-600">
                        {formatDuration(u.sessionSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <h3 className="text-[15px] font-semibold text-gray-900">
                Recent Activity Feed
              </h3>
              <div className="mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {overview.recentActivity.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between border-b border-gray-100 pb-2 text-[12px]"
                  >
                    <div>
                      <span className="font-medium text-gray-900">{ev.userName}</span>{" "}
                      <span className="font-mono text-[11px] text-[#355c7d]">
                        {ev.action}
                      </span>
                    </div>
                    <span className="text-[10px] text-gray-400">
                      {new Date(ev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <h3 className="text-[15px] font-semibold text-gray-900">
                Satisfaction Feedback ({overview.feedback.length})
              </h3>
              <div className="mt-3 space-y-3">
                {overview.feedback.map((f) => (
                  <div key={f.id} className="rounded-xl bg-gray-50 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-gray-900">
                        {f.userName}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-mono text-[#c87d55]">
                        <Star className="h-3 w-3 fill-[#c87d55]" /> {f.rating}/5
                      </span>
                    </div>
                    {f.comment && (
                      <p className="mt-1 text-[12px] text-gray-600">{f.comment}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SYSTEM SETTINGS TAB */}
      {tab === "settings" && (
        <div className="rounded-2xl border border-gray-200 bg-white p-6">
          <h3 className="text-[16px] font-semibold text-gray-900">
            System Configurations
          </h3>
          <p className="mt-1 text-[13px] text-gray-500">
            Changes take effect immediately across uploads, registration, and the studio.
          </p>
          <div className="mt-6 divide-y divide-gray-100">
            {settings.map((row) => (
              <SettingRowEditor
                key={row.key}
                row={row}
                onSave={(nextVal) => handleSaveSetting(row, nextVal)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SettingRowEditor({
  row,
  onSave,
}: {
  row: SettingRow;
  onSave: (val: unknown) => Promise<void>;
}) {
  const [val, setVal] = useState<string>(() =>
    typeof row.value === "string" ? row.value : JSON.stringify(row.value)
  );
  const [boolVal, setBoolVal] = useState<boolean>(row.value === true);

  const isBoolean = typeof row.value === "boolean";

  return (
    <div className="grid items-center gap-4 py-4 sm:grid-cols-12">
      <div className="sm:col-span-5">
        <p className="font-mono text-[13px] font-semibold text-gray-900">{row.key}</p>
        <p className="mt-0.5 text-[12px] text-gray-500">{row.description}</p>
      </div>
      <div className="sm:col-span-5">
        {isBoolean ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-gray-800">
            <input
              type="checkbox"
              checked={boolVal}
              onChange={(e) => setBoolVal(e.target.checked)}
              className="h-4 w-4 accent-gray-900"
            />
            {boolVal ? "Enabled" : "Disabled"}
          </label>
        ) : (
          <input
            value={val}
            onChange={(e) => setVal(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-[12px] focus:border-gray-900 focus:bg-white focus:outline-none"
          />
        )}
      </div>
      <div className="sm:col-span-2 sm:text-right">
        <button
          type="button"
          onClick={() => {
            if (isBoolean) {
              onSave(boolVal);
            } else {
              try {
                const parsed = JSON.parse(val);
                onSave(parsed);
              } catch {
                onSave(val);
              }
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-[12px] font-medium text-gray-800 hover:bg-gray-900 hover:text-white"
        >
          <Save className="h-3.5 w-3.5" />
          Save
        </button>
      </div>
    </div>
  );
}
