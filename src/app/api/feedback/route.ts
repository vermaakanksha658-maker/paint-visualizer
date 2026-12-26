import crypto from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { feedback, activityLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { feedbackSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  try {
    const body = await req.json();
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please choose a rating between 1 and 5." },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const [created] = await db
      .insert(feedback)
      .values({
        id,
        userId: user?.id ?? null,
        projectId: parsed.data.projectId ?? null,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user?.id ?? null,
      action: "feedback_submitted",
      entityType: "feedback",
      entityId: id,
      metadata: { rating: parsed.data.rating },
    });

    return NextResponse.json({ feedback: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/feedback error:", err);
    return NextResponse.json({ error: "Could not save feedback." }, { status: 500 });
  }
}
