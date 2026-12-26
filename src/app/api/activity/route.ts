import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const eventSchema = z.object({
  action: z.enum(["design_downloaded", "studio_opened", "before_after_compared"]),
  entityId: z.string().max(120).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  try {
    const body = await req.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }
    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user?.id ?? null,
      action: parsed.data.action,
      entityType: "studio",
      entityId: parsed.data.entityId ?? null,
      metadata: parsed.data.metadata ?? {},
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
