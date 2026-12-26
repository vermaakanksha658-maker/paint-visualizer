import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects, colors, patterns, projectTrials } from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { updateProjectSchema } from "@/lib/validation";
import { saveDataUrlImage } from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  const trials = await db
    .select()
    .from(projectTrials)
    .where(eq(projectTrials.projectId, project.id))
    .orderBy(desc(projectTrials.createdAt));

  const colorIds = new Set<string>();
  const patternIds = new Set<string>();
  if (project.primaryColorId) colorIds.add(project.primaryColorId);
  if (project.secondaryColorId) colorIds.add(project.secondaryColorId);
  if (project.patternId) patternIds.add(project.patternId);
  for (const t of trials) {
    if (t.primaryColorId) colorIds.add(t.primaryColorId);
    if (t.secondaryColorId) colorIds.add(t.secondaryColorId);
    if (t.patternId) patternIds.add(t.patternId);
  }

  const colorRows =
    colorIds.size > 0
      ? await db.select().from(colors).where(inArray(colors.id, Array.from(colorIds)))
      : [];
  const patternRows =
    patternIds.size > 0
      ? await db.select().from(patterns).where(inArray(patterns.id, Array.from(patternIds)))
      : [];

  const colorMap = new Map(colorRows.map((c) => [c.id, c]));
  const patternMap = new Map(patternRows.map((p) => [p.id, p]));

  return NextResponse.json({
    project: {
      ...project,
      primaryColor: project.primaryColorId ? colorMap.get(project.primaryColorId) ?? null : null,
      secondaryColor: project.secondaryColorId
        ? colorMap.get(project.secondaryColorId) ?? null
        : null,
      pattern: project.patternId ? patternMap.get(project.patternId) ?? null : null,
      trials: trials.map((t) => ({
        ...t,
        primaryColor: t.primaryColorId ? colorMap.get(t.primaryColorId) ?? null : null,
        secondaryColor: t.secondaryColorId ? colorMap.get(t.secondaryColorId) ?? null : null,
        pattern: t.patternId ? patternMap.get(t.patternId) ?? null : null,
      })),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const [existing] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (existing.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = updateProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload." },
        { status: 400 }
      );
    }

    const updates: Partial<typeof projects.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (parsed.data.title !== undefined) updates.title = parsed.data.title;
    if (parsed.data.roomType !== undefined) updates.roomType = parsed.data.roomType;
    if (parsed.data.wallMode !== undefined) updates.wallMode = parsed.data.wallMode;
    if (parsed.data.selectionTool !== undefined) updates.selectionTool = parsed.data.selectionTool;
    if (parsed.data.polygonsJson !== undefined) updates.polygonsJson = parsed.data.polygonsJson;
    if (parsed.data.primaryColorId !== undefined) updates.primaryColorId = parsed.data.primaryColorId;
    if (parsed.data.secondaryColorId !== undefined) updates.secondaryColorId = parsed.data.secondaryColorId;
    if (parsed.data.patternId !== undefined) updates.patternId = parsed.data.patternId;
    if (parsed.data.dualSplitRatio !== undefined) updates.dualSplitRatio = parsed.data.dualSplitRatio;
    if (parsed.data.dualSplitDirection !== undefined) updates.dualSplitDirection = parsed.data.dualSplitDirection;
    if (parsed.data.finish !== undefined) updates.finish = parsed.data.finish;
    if (parsed.data.opacity !== undefined) updates.opacity = parsed.data.opacity;
    if (parsed.data.brightness !== undefined) updates.brightness = parsed.data.brightness;
    if (parsed.data.patternScale !== undefined) updates.patternScale = parsed.data.patternScale;
    if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes;

    if (parsed.data.previewDataUrl) {
      try {
        const saved = await saveDataUrlImage(parsed.data.previewDataUrl);
        updates.previewImageUrl = saved.url;
      } catch {
        // Non-fatal preview skip
      }
    }

    const [updated] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, id))
      .returning();

    return NextResponse.json({ project: updated });
  } catch (err) {
    console.error("PATCH /api/projects/[id] error:", err);
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const [existing] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!existing) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (existing.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  await db.delete(projects).where(eq(projects.id, id));
  return NextResponse.json({ ok: true });
}
