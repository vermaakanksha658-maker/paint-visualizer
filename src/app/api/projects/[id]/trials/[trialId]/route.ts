import { NextResponse } from "next/server";
import { db } from "@/db";
import { projects, projectTrials } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; trialId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id, trialId } = await context.params;
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }
  if (project.userId !== user.id && user.role !== "admin") {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  await db
    .delete(projectTrials)
    .where(and(eq(projectTrials.id, trialId), eq(projectTrials.projectId, id)));

  return NextResponse.json({ ok: true });
}
