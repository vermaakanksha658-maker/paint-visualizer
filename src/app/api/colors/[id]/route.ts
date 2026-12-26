import { NextResponse } from "next/server";
import { db } from "@/db";
import { colors } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { colorInputSchema } from "@/lib/validation";
import { hexToRgbString, normalizeHex } from "@/lib/color-utils";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = colorInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update details." },
        { status: 400 }
      );
    }

    const updates: Partial<typeof colors.$inferInsert> = {};
    if (parsed.data.code !== undefined) updates.code = parsed.data.code.toUpperCase();
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.hex !== undefined) {
      const hex = normalizeHex(parsed.data.hex);
      updates.hex = hex;
      updates.rgb = hexToRgbString(hex);
    }
    if (parsed.data.brand !== undefined) updates.brand = parsed.data.brand;
    if (parsed.data.finishOptions !== undefined) updates.finishOptions = parsed.data.finishOptions;
    if (parsed.data.tags !== undefined) updates.tags = parsed.data.tags;
    if (parsed.data.undertone !== undefined) updates.undertone = parsed.data.undertone;
    if (parsed.data.lrv !== undefined) updates.lrv = parsed.data.lrv;
    if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;

    const [updated] = await db
      .update(colors)
      .set(updates)
      .where(eq(colors.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Paint color not found." }, { status: 404 });
    }
    return NextResponse.json({ color: updated });
  } catch (err) {
    console.error("PATCH /api/colors/[id] error:", err);
    return NextResponse.json({ error: "Failed to update paint color." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  const { id } = await context.params;
  const [deleted] = await db.delete(colors).where(eq(colors.id, id)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Paint color not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
