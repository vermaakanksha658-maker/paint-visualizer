import { NextResponse } from "next/server";
import { db } from "@/db";
import { patterns } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { patternInputSchema } from "@/lib/validation";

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
    const parsed = patternInputSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid pattern update." },
        { status: 400 }
      );
    }

    const updates: Partial<typeof patterns.$inferInsert> = {};
    if (parsed.data.code !== undefined) updates.code = parsed.data.code.toUpperCase();
    if (parsed.data.name !== undefined) updates.name = parsed.data.name;
    if (parsed.data.description !== undefined) updates.description = parsed.data.description;
    if (parsed.data.style !== undefined) updates.style = parsed.data.style;
    if (parsed.data.imageUrl !== undefined) updates.imageUrl = parsed.data.imageUrl;
    if (parsed.data.scaleFactor !== undefined) updates.scaleFactor = parsed.data.scaleFactor;
    if (parsed.data.dimensions !== undefined) updates.dimensions = parsed.data.dimensions;
    if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;

    const [updated] = await db
      .update(patterns)
      .set(updates)
      .where(eq(patterns.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Pattern not found." }, { status: 404 });
    }
    return NextResponse.json({ pattern: updated });
  } catch (err) {
    console.error("PATCH /api/patterns/[id] error:", err);
    return NextResponse.json({ error: "Failed to update pattern." }, { status: 500 });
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
  const [deleted] = await db.delete(patterns).where(eq(patterns.id, id)).returning();
  if (!deleted) {
    return NextResponse.json({ error: "Pattern not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
