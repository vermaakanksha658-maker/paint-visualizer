import { NextResponse } from "next/server";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { settingUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  const settings = await db.select().from(systemSettings).orderBy(asc(systemSettings.key));
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ error: "Admin access required." }, { status: 403 });

  try {
    const body = await req.json();
    const parsed = settingUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid setting update." },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, parsed.data.key))
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(systemSettings)
        .set({
          value: parsed.data.value,
          description: parsed.data.description ?? existing.description,
          updatedAt: new Date(),
        })
        .where(eq(systemSettings.key, parsed.data.key))
        .returning();
      return NextResponse.json({ setting: updated });
    } else {
      const [created] = await db
        .insert(systemSettings)
        .values({
          key: parsed.data.key,
          value: parsed.data.value,
          description: parsed.data.description || "Custom system configuration.",
        })
        .returning();
      return NextResponse.json({ setting: created }, { status: 201 });
    }
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to save configuration." }, { status: 500 });
  }
}
