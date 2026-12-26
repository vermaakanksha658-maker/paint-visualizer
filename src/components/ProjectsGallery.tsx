"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import type { ProjectItem } from "@/lib/types";
import { formatFinishLabel } from "@/lib/color-utils";
import {
  Plus,
  Trash2,
  ArrowUpRight,
  Layers,
  FolderOpen,
  Lock,
} from "lucide-react";

export function ProjectsGallery() {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAllAdmin, setShowAllAdmin] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    if (!user) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const url =
      showAllAdmin && user.role === "admin" ? "/api/projects?all=true" : "/api/projects";
    fetch(url, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { projects: [] }))
      .then((data) => {
        if (active) setItems(data.projects || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user, showAllAdmin]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this saved visualization and all its design trials?")) return;
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((p) => p.id !== id));
    }
  };

  if (authLoading || loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((k) => (
          <div
            key={k}
            className="h-80 animate-pulse rounded-2xl border border-gray-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-700">
          <Lock className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          Sign in to view saved designs
        </h2>
        <p className="mt-2 text-[13px] text-gray-600">
          Your uploaded room photographs, wall masks, and design trials are privately
          linked to your account.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login?next=/projects"
            className="rounded-lg bg-gray-900 px-5 py-2.5 text-[13px] font-medium text-white hover:bg-gray-800"
          >
            Sign In / Register
          </Link>
          <Link
            href="/studio"
            className="rounded-lg border border-gray-200 px-4 py-2.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
          >
            Try Studio
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-[13px] font-medium text-gray-600">
            {items.length} saved project{items.length !== 1 ? "s" : ""}
          </span>
          {user.role === "admin" && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-[12px] font-medium text-gray-700">
              <input
                type="checkbox"
                checked={showAllAdmin}
                onChange={(e) => setShowAllAdmin(e.target.checked)}
                className="accent-gray-900"
              />
              Show All Users (Admin)
            </label>
          )}
        </div>

        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-[13px] font-medium text-white hover:bg-gray-800"
        >
          <Plus className="h-4 w-4" />
          New Room Visualization
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-gray-400" />
          <h3 className="mt-3 text-[16px] font-semibold text-gray-900">
            No saved room designs yet
          </h3>
          <p className="mt-1 text-[13px] text-gray-500">
            Open the Visualizer Studio, paint a wall, and click Save Project to build your
            comparison gallery.
          </p>
          <Link
            href="/studio"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-5 py-2.5 text-[13px] font-medium text-white"
          >
            Launch Visualizer
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <div
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all hover:border-gray-300 hover:shadow-md"
            >
              <Link
                href={`/studio?project=${p.id}`}
                className="relative aspect-[3/2] overflow-hidden bg-gray-100"
              >
                <img
                  src={p.previewImageUrl || p.originalImageUrl}
                  alt={p.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-gray-900 backdrop-blur-xs">
                    {p.wallMode}
                  </span>
                  <span className="rounded-full bg-gray-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                    {formatFinishLabel(p.finish)}
                  </span>
                </div>
                {(p.trialCount || 0) > 0 && (
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-medium text-gray-800 shadow-sm">
                    <Layers className="h-3 w-3 text-[#355c7d]" />
                    {p.trialCount} trial{p.trialCount !== 1 ? "s" : ""}
                  </span>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold text-gray-900">
                      {p.title}
                    </h3>
                    <p className="text-[12px] text-gray-500">
                      {p.roomType}
                      {showAllAdmin && p.owner ? ` · ${p.owner.name}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center -space-x-1">
                    {p.wallMode === "pattern" && p.pattern ? (
                      <img
                        src={p.pattern.imageUrl}
                        alt={p.pattern.name}
                        className="h-7 w-7 rounded-full border border-white object-cover shadow-sm"
                      />
                    ) : (
                      <>
                        {p.primaryColor && (
                          <span
                            className="h-7 w-7 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: p.primaryColor.hex }}
                            title={p.primaryColor.name}
                          />
                        )}
                        {p.wallMode === "dual-tone" && p.secondaryColor && (
                          <span
                            className="h-7 w-7 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: p.secondaryColor.hex }}
                            title={p.secondaryColor.name}
                          />
                        )}
                      </>
                    )}
                  </div>
                </div>

                <p className="mt-2 font-mono text-[11px] text-gray-500">
                  {p.wallMode === "pattern" && p.pattern
                    ? `${p.pattern.name} (${p.pattern.code})`
                    : `${p.primaryColor?.name || "Custom"} · ${p.primaryColor?.hex || ""} · Opacity ${Math.round(p.opacity * 100)}%`}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">
                  <Link
                    href={`/studio?project=${p.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gray-900 py-2 text-[12px] font-medium text-white hover:bg-gray-800"
                  >
                    Re-Open &amp; Edit
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    aria-label={`Delete ${p.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
