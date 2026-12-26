import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects, projectTrials, colors, patterns } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { createTrialSchema } from "@/lib/validation";

export async function POST(
  req: Request,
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

  try {
    const body = await req.json();
    const parsed = createTrialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid trial data." },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(projectTrials)
      .values({
        id: crypto.randomUUID(),
        projectId: id,
        label: parsed.data.label,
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
      })
      .returning();

    const [primaryColor] = created.primaryColorId
      ? await db.select().from(colors).where(eq(colors.id, created.primaryColorId)).limit(1)
      : [null];
    const [secondaryColor] = created.secondaryColorId
      ? await db.select().from(colors).where(eq(colors.id, created.secondaryColorId)).limit(1)
      : [null];
    const [pattern] = created.patternId
      ? await db.select().from(patterns).where(eq(patterns.id, created.patternId)).limit(1)
      : [null];

    return NextResponse.json(
      {
        trial: {
          ...created,
          primaryColor: primaryColor ?? null,
          secondaryColor: secondaryColor ?? null,
          pattern: pattern ?? null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/projects/[id]/trials error:", err);
    return NextResponse.json({ error: "Could not save design trial." }, { status: 500 });
  }
}
