import React from "react";
import { db } from "@/db";
import {
  colors,
  patterns,
  presetRooms,
  projects,
  projectTrials,
  systemSettings,
} from "@/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { VisualizerStudio } from "@/components/VisualizerStudio";
import type { ProjectItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{
    room?: string;
    color?: string;
    pattern?: string;
    project?: string;
  }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();

  const [colorRows, patternRows, roomRows, disclaimerRow] = await Promise.all([
    db.select().from(colors).where(eq(colors.isActive, true)).orderBy(asc(colors.code)),
    db.select().from(patterns).where(eq(patterns.isActive, true)).orderBy(asc(patterns.code)),
    db.select().from(presetRooms).orderBy(asc(presetRooms.name)),
    db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "disclaimer_text"))
      .limit(1),
  ]);

  let initialProject: ProjectItem | null = null;
  if (sp.project && user) {
    const [found] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, sp.project))
      .limit(1);

    if (found && (found.userId === user.id || user.role === "admin")) {
      const trialRows = await db
        .select()
        .from(projectTrials)
        .where(eq(projectTrials.projectId, found.id))
        .orderBy(desc(projectTrials.createdAt));

      const colorMap = new Map(colorRows.map((c) => [c.id, c]));
      const patternMap = new Map(patternRows.map((p) => [p.id, p]));

      initialProject = {
        ...found,
        sourceType: found.sourceType === "upload" ? "upload" : "preset",
        wallMode:
          found.wallMode === "dual-tone"
            ? "dual-tone"
            : found.wallMode === "pattern"
              ? "pattern"
              : "solid",
        selectionTool: found.selectionTool === "brush" ? "brush" : "polygon",
        dualSplitDirection:
          found.dualSplitDirection === "vertical" ? "vertical" : "horizontal",
        finish:
          found.finish === "eggshell" ||
          found.finish === "satin" ||
          found.finish === "glossy"
            ? found.finish
            : "matte",
        primaryColor: found.primaryColorId
          ? colorMap.get(found.primaryColorId) ?? null
          : null,
        secondaryColor: found.secondaryColorId
          ? colorMap.get(found.secondaryColorId) ?? null
          : null,
        pattern: found.patternId ? patternMap.get(found.patternId) ?? null : null,
        trials: trialRows.map((t) => ({
          ...t,
          wallMode:
            t.wallMode === "dual-tone"
              ? "dual-tone"
              : t.wallMode === "pattern"
                ? "pattern"
                : "solid",
          finish:
            t.finish === "eggshell" || t.finish === "satin" || t.finish === "glossy"
              ? t.finish
              : "matte",
          dualSplitDirection:
            t.dualSplitDirection === "vertical" ? "vertical" : "horizontal",
          primaryColor: t.primaryColorId
            ? colorMap.get(t.primaryColorId) ?? null
            : null,
          secondaryColor: t.secondaryColorId
            ? colorMap.get(t.secondaryColorId) ?? null
            : null,
          pattern: t.patternId ? patternMap.get(t.patternId) ?? null : null,
        })),
      };
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />
      <VisualizerStudio
        initialColors={colorRows}
        initialPatterns={patternRows}
        presetRooms={roomRows}
        initialProject={initialProject}
        initialRoomSlug={sp.room}
        initialColorCode={sp.color}
        initialPatternCode={sp.pattern}
        disclaimerText={
          typeof disclaimerRow[0]?.value === "string"
            ? disclaimerRow[0].value
            : undefined
        }
      />
    </div>
  );
}
