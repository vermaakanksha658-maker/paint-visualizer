import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import {
  projects,
  colors,
  patterns,
  projectTrials,
  activityLogs,
  users,
} from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { createProjectSchema } from "@/lib/validation";
import { saveDataUrlImage } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to view saved designs." }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const wantAll = url.searchParams.get("all") === "true" && user.role === "admin";

    const rows = wantAll
      ? await db.select().from(projects).orderBy(desc(projects.updatedAt))
      : await db
          .select()
          .from(projects)
          .where(eq(projects.userId, user.id))
          .orderBy(desc(projects.updatedAt));

    if (rows.length === 0) {
      return NextResponse.json({ projects: [] });
    }

    const colorIds = new Set<string>();
    const patternIds = new Set<string>();
    const userIds = new Set<string>();
    const projectIds = rows.map((r) => r.id);

    for (const r of rows) {
      if (r.primaryColorId) colorIds.add(r.primaryColorId);
      if (r.secondaryColorId) colorIds.add(r.secondaryColorId);
      if (r.patternId) patternIds.add(r.patternId);
      userIds.add(r.userId);
    }

    const colorRows =
      colorIds.size > 0
        ? await db.select().from(colors).where(inArray(colors.id, Array.from(colorIds)))
        : [];
    const patternRows =
      patternIds.size > 0
        ? await db.select().from(patterns).where(inArray(patterns.id, Array.from(patternIds)))
        : [];
    const trialRows = await db
      .select({ projectId: projectTrials.projectId, id: projectTrials.id })
      .from(projectTrials)
      .where(inArray(projectTrials.projectId, projectIds));
    const userRows =
      userIds.size > 0
        ? await db
            .select({ id: users.id, name: users.name, email: users.email })
            .from(users)
            .where(inArray(users.id, Array.from(userIds)))
        : [];

    const colorMap = new Map(colorRows.map((c) => [c.id, c]));
    const patternMap = new Map(patternRows.map((p) => [p.id, p]));
    const userMap = new Map(userRows.map((u) => [u.id, u]));
    const trialCounts = new Map<string, number>();
    for (const t of trialRows) {
      trialCounts.set(t.projectId, (trialCounts.get(t.projectId) || 0) + 1);
    }

    const enriched = rows.map((p) => ({
      ...p,
      primaryColor: p.primaryColorId ? colorMap.get(p.primaryColorId) ?? null : null,
      secondaryColor: p.secondaryColorId ? colorMap.get(p.secondaryColorId) ?? null : null,
      pattern: p.patternId ? patternMap.get(p.patternId) ?? null : null,
      owner: userMap.get(p.userId) ?? null,
      trialCount: trialCounts.get(p.id) || 0,
    }));

    return NextResponse.json({ projects: enriched });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json({ error: "Failed to fetch projects." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save your visualization." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid project data." },
        { status: 400 }
      );
    }

    let previewImageUrl: string | null = null;
    if (parsed.data.previewDataUrl) {
      try {
        const savedPreview = await saveDataUrlImage(parsed.data.previewDataUrl);
        previewImageUrl = savedPreview.url;
      } catch {
        // Non-fatal: continue saving project metadata even if thumbnail fails
        previewImageUrl = null;
      }
    }

    // Validate image url is safe local path
    const origUrl = parsed.data.originalImageUrl;
    if (!origUrl.startsWith("/images/") && !origUrl.startsWith("/api/uploads/")) {
      return NextResponse.json({ error: "Invalid room image source URL." }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const [created] = await db
      .insert(projects)
      .values({
        id,
        userId: user.id,
        title: parsed.data.title,
        roomType: parsed.data.roomType,
        sourceType: parsed.data.sourceType,
        originalImageUrl: origUrl,
        previewImageUrl,
        wallMode: parsed.data.wallMode,
        selectionTool: parsed.data.selectionTool,
        polygonsJson: parsed.data.polygonsJson,
        primaryColorId: parsed.data.primaryColorId ?? null,
        secondaryColorId: parsed.data.secondaryColorId ?? null,
        patternId: parsed.data.patternId ?? null,
        dualSplitRatio: parsed.data.dualSplitRatio,
        dualSplitDirection: parsed.data.dualSplitDirection,
        finish: parsed.data.finish,
        opacity: parsed.data.opacity,
        brightness: parsed.data.brightness,
        patternScale: parsed.data.patternScale,
        notes: parsed.data.notes,
      })
      .returning();

    // Auto-create initial Trial 1 snapshot so user can compare trials seamlessly
    await db.insert(projectTrials).values({
      id: crypto.randomUUID(),
      projectId: id,
      label: `Trial 1 · ${parsed.data.wallMode === "pattern" ? "Pattern" : parsed.data.finish}`,
      wallMode: parsed.data.wallMode,
      primaryColorId: parsed.data.primaryColorId ?? null,
      secondaryColorId: parsed.data.secondaryColorId ?? null,
      patternId: parsed.data.patternId ?? null,
      finish: parsed.data.finish,
      opacity: parsed.data.opacity,
      brightness: parsed.data.brightness,
      patternScale: parsed.data.patternScale,
      dualSplitRatio: parsed.data.dualSplitRatio,
      dualSplitDirection: parsed.data.dualSplitDirection,
    });

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user.id,
      action: "design_saved",
      entityType: "project",
      entityId: id,
      metadata: { title: created.title, wallMode: created.wallMode },
    });

    return NextResponse.json({ project: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json({ error: "Could not save project." }, { status: 500 });
  }
}
