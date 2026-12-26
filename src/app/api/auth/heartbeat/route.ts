import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const delta = Math.min(120, Math.max(5, Number(body?.seconds) || 30));
    await db
      .update(users)
      .set({ sessionSeconds: sql`${users.sessionSeconds} + ${Math.round(delta)}` })
      .where(eq(users.id, user.id));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
