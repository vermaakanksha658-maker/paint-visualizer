import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, activityLogs, systemSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { registerSchema } from "@/lib/validation";
import { hashPassword, signSessionToken, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    // Respect admin system configuration toggle
    const [regSetting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "allow_public_registration"))
      .limit(1);

    if (regSetting && regSetting.value === false) {
      return NextResponse.json(
        { error: "Public registration is currently disabled by administrator." },
        { status: 403 }
      );
    }

    const emailNormalized = parsed.data.email.toLowerCase();
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, emailNormalized))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    const passwordHash = await hashPassword(parsed.data.password);

    // Always force standard 'user' role on public registration
    await db.insert(users).values({
      id,
      name: parsed.data.name,
      email: emailNormalized,
      passwordHash,
      role: "user",
      favoriteColorIds: [],
      favoritePatternIds: [],
      sessionSeconds: 0,
    });

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: id,
      action: "user_registered",
      entityType: "user",
      entityId: id,
      metadata: { email: emailNormalized },
    });

    const token = await signSessionToken({
      sub: id,
      email: emailNormalized,
      name: parsed.data.name,
      role: "user",
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        user: {
          id,
          name: parsed.data.name,
          email: emailNormalized,
          role: "user",
          favoriteColorIds: [],
          favoritePatternIds: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unable to complete registration. Please try again." },
      { status: 500 }
    );
  }
}
