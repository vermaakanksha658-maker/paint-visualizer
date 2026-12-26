import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { patterns, activityLogs } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { patternInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const style = (url.searchParams.get("style") || "").trim().toLowerCase();
    const includeInactive = url.searchParams.get("includeInactive") === "true";

    let allowInactive = false;
    if (includeInactive) {
      const user = await getCurrentUser();
      allowInactive = user?.role === "admin";
    }

    const rows = allowInactive
      ? await db.select().from(patterns).orderBy(asc(patterns.code))
      : await db
          .select()
          .from(patterns)
          .where(eq(patterns.isActive, true))
          .orderBy(asc(patterns.code));

    const filtered = rows.filter((p) => {
      if (search) {
        const hay = `${p.name} ${p.code} ${p.style} ${p.description}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (style && style !== "all" && p.style.toLowerCase() !== style) return false;
      return true;
    });

    return NextResponse.json({ patterns: filtered });
  } catch (err) {
    console.error("GET /api/patterns error:", err);
    return NextResponse.json({ error: "Failed to load patterns." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = patternInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid pattern input." },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const [created] = await db
      .insert(patterns)
      .values({
        id,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        description: parsed.data.description,
        style: parsed.data.style,
        imageUrl: parsed.data.imageUrl,
        scaleFactor: parsed.data.scaleFactor,
        dimensions: parsed.data.dimensions,
        isActive: parsed.data.isActive,
      })
      .returning();

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user.id,
      action: "pattern_created",
      entityType: "pattern",
      entityId: created.id,
      metadata: { code: created.code, name: created.name },
    });

    return NextResponse.json({ pattern: created }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      return NextResponse.json({ error: "A pattern with that code already exists." }, { status: 409 });
    }
    console.error("POST /api/patterns error:", err);
    return NextResponse.json({ error: "Failed to create pattern." }, { status: 500 });
  }
}
