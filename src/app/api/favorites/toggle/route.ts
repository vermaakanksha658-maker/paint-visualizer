import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

const toggleSchema = z.object({
  type: z.enum(["color", "pattern"]),
  itemId: z.string().uuid(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to save favorites." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid favorite request." }, { status: 400 });
    }

    if (parsed.data.type === "color") {
      const exists = user.favoriteColorIds.includes(parsed.data.itemId);
      const nextIds = exists
        ? user.favoriteColorIds.filter((id) => id !== parsed.data.itemId)
        : [...user.favoriteColorIds, parsed.data.itemId];
      await db
        .update(users)
        .set({ favoriteColorIds: nextIds })
        .where(eq(users.id, user.id));
      return NextResponse.json({
        favorited: !exists,
        favoriteColorIds: nextIds,
        favoritePatternIds: user.favoritePatternIds,
      });
    } else {
      const exists = user.favoritePatternIds.includes(parsed.data.itemId);
      const nextIds = exists
        ? user.favoritePatternIds.filter((id) => id !== parsed.data.itemId)
        : [...user.favoritePatternIds, parsed.data.itemId];
      await db
        .update(users)
        .set({ favoritePatternIds: nextIds })
        .where(eq(users.id, user.id));
      return NextResponse.json({
        favorited: !exists,
        favoriteColorIds: user.favoriteColorIds,
        favoritePatternIds: nextIds,
      });
    }
  } catch (err) {
    console.error("Favorite toggle error:", err);
    return NextResponse.json({ error: "Could not update favorites." }, { status: 500 });
  }
}
