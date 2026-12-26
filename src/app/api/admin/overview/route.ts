import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  users,
  projects,
  colors,
  patterns,
  activityLogs,
  feedback,
} from "@/db/schema";
import { desc } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  try {
    const [
      allUsers,
      allProjects,
      allColors,
      allPatterns,
      recentLogs,
      allFeedback,
    ] = await Promise.all([
      db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          sessionSeconds: users.sessionSeconds,
          favoriteColorIds: users.favoriteColorIds,
          createdAt: users.createdAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt)),
      db.select().from(projects).orderBy(desc(projects.createdAt)),
      db.select().from(colors),
      db.select().from(patterns),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(60),
      db.select().from(feedback).orderBy(desc(feedback.createdAt)).limit(25),
    ]);

    const uploadedRoomLogs = recentLogs.filter((l) => l.action === "room_uploaded").length;
    const downloadLogs = recentLogs.filter((l) => l.action === "design_downloaded").length;

    const avgSessionSeconds =
      allUsers.length > 0
        ? Math.round(
            allUsers.reduce((acc, u) => acc + (u.sessionSeconds || 0), 0) / allUsers.length
          )
        : 0;

    const avgSatisfaction =
      allFeedback.length > 0
        ? Number(
            (
              allFeedback.reduce((acc, f) => acc + f.rating, 0) / allFeedback.length
            ).toFixed(1)
          )
        : 0;

    // 7-day activity trend chart
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const trendMap = new Map<string, { day: string; uploads: number; saved: number; downloads: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      trendMap.set(key, { day: label.split(",")[0] || key, uploads: 0, saved: 0, downloads: 0 });
    }
    for (const log of recentLogs) {
      const key = new Date(log.createdAt).toISOString().slice(0, 10);
      const bucket = trendMap.get(key);
      if (!bucket) continue;
      if (log.action === "room_uploaded") bucket.uploads += 1;
      if (log.action === "design_saved") bucket.saved += 1;
      if (log.action === "design_downloaded") bucket.downloads += 1;
    }

    // Color usage breakdown
    const colorUsageMap = new Map<string, number>();
    for (const p of allProjects) {
      if (p.primaryColorId) {
        colorUsageMap.set(p.primaryColorId, (colorUsageMap.get(p.primaryColorId) || 0) + 1);
      }
      if (p.secondaryColorId) {
        colorUsageMap.set(p.secondaryColorId, (colorUsageMap.get(p.secondaryColorId) || 0) + 1);
      }
    }
    for (const u of allUsers) {
      for (const cid of u.favoriteColorIds || []) {
        colorUsageMap.set(cid, (colorUsageMap.get(cid) || 0) + 1);
      }
    }
    const colorById = new Map(allColors.map((c) => [c.id, c]));
    const topColors = Array.from(colorUsageMap.entries())
      .map(([cid, count]) => ({
        name: colorById.get(cid)?.name || "Unknown",
        hex: colorById.get(cid)?.hex || "#6b7280",
        brand: colorById.get(cid)?.brand || "",
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const projectCountByUser = new Map<string, number>();
    for (const p of allProjects) {
      projectCountByUser.set(p.userId, (projectCountByUser.get(p.userId) || 0) + 1);
    }

    const userNameById = new Map(allUsers.map((u) => [u.id, u.name]));

    return NextResponse.json({
      kpis: {
        totalUsers: allUsers.length,
        roomsUploaded: Math.max(
          uploadedRoomLogs,
          allProjects.filter((p) => p.sourceType === "upload").length
        ),
        designsSaved: allProjects.length,
        designsDownloaded: downloadLogs,
        activeColors: allColors.filter((c) => c.isActive).length,
        activePatterns: allPatterns.filter((p) => p.isActive).length,
        avgSessionSeconds,
        avgSatisfaction,
        feedbackCount: allFeedback.length,
      },
      trend: Array.from(trendMap.values()),
      topColors,
      users: allUsers.map((u) => ({
        ...u,
        projectCount: projectCountByUser.get(u.id) || 0,
      })),
      recentActivity: recentLogs.slice(0, 20).map((l) => ({
        ...l,
        userName: l.userId ? userNameById.get(l.userId) || "User" : "Guest",
      })),
      feedback: allFeedback.map((f) => ({
        ...f,
        userName: f.userId ? userNameById.get(f.userId) || "User" : "Guest",
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ error: "Failed to load analytics overview." }, { status: 500 });
  }
}
