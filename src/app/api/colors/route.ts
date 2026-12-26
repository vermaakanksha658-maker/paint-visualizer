import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { colors, activityLogs } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { colorInputSchema } from "@/lib/validation";
import { hexToRgbString, normalizeHex } from "@/lib/color-utils";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const brand = (url.searchParams.get("brand") || "").trim().toLowerCase();
    const tag = (url.searchParams.get("tag") || "").trim().toLowerCase();
    const includeInactive = url.searchParams.get("includeInactive") === "true";

    let allowInactive = false;
    if (includeInactive) {
      const user = await getCurrentUser();
      allowInactive = user?.role === "admin";
    }

    const rows = allowInactive
      ? await db.select().from(colors).orderBy(asc(colors.code))
      : await db
          .select()
          .from(colors)
          .where(eq(colors.isActive, true))
          .orderBy(asc(colors.code));

    const filtered = rows.filter((c) => {
      if (search) {
        const hay = `${c.name} ${c.code} ${c.brand} ${c.hex} ${c.undertone} ${c.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (brand && brand !== "all" && c.brand.toLowerCase() !== brand) return false;
      if (tag && tag !== "all" && !c.tags.some((t) => t.toLowerCase() === tag)) return false;
      return true;
    });

    return NextResponse.json({ colors: filtered });
  } catch (err) {
    console.error("GET /api/colors error:", err);
    return NextResponse.json({ error: "Failed to load paint colors." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = colorInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid paint shade input." },
        { status: 400 }
      );
    }

    const hex = normalizeHex(parsed.data.hex);
    const id = crypto.randomUUID();
    const [created] = await db
      .insert(colors)
      .values({
        id,
        code: parsed.data.code.toUpperCase(),
        name: parsed.data.name,
        hex,
        rgb: hexToRgbString(hex),
        brand: parsed.data.brand,
        finishOptions: parsed.data.finishOptions,
        tags: parsed.data.tags,
        undertone: parsed.data.undertone,
        lrv: parsed.data.lrv,
        isActive: parsed.data.isActive,
      })
      .returning();

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user.id,
      action: "color_created",
      entityType: "color",
      entityId: created.id,
      metadata: { code: created.code, name: created.name },
    });

    return NextResponse.json({ color: created }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") {
      return NextResponse.json({ error: "A paint color with that shade code already exists." }, { status: 409 });
    }
    console.error("POST /api/colors error:", err);
    return NextResponse.json({ error: "Failed to create paint shade." }, { status: 500 });
  }
}
