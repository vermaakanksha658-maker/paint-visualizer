import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/db";
import { activityLogs, systemSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { saveValidatedImageBuffer, MAX_UPLOAD_BYTES } from "@/lib/uploads";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to upload your own room photograph." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const [maxSetting] = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, "max_upload_mb"))
      .limit(1);

    const maxMb =
      typeof maxSetting?.value === "number"
        ? Math.min(10, Math.max(1, maxSetting.value))
        : 8;
    const effectiveLimit = Math.min(MAX_UPLOAD_BYTES, maxMb * 1024 * 1024);

    if (file.size > effectiveLimit) {
      return NextResponse.json(
        { error: `Image exceeds the ${maxMb} MB upload limit.` },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveValidatedImageBuffer(buffer);

    await db.insert(activityLogs).values({
      id: crypto.randomUUID(),
      userId: user.id,
      action: "room_uploaded",
      entityType: "upload",
      entityId: saved.filename,
      metadata: { bytes: saved.bytes, format: saved.format, originalName: file.name.slice(0, 80) },
    });

    return NextResponse.json(
      {
        url: saved.url,
        filename: saved.filename,
        format: saved.format,
        bytes: saved.bytes,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "INVALID_IMAGE_FORMAT") {
      return NextResponse.json(
        { error: "Only valid JPG, PNG, or WEBP room images are supported." },
        { status: 400 }
      );
    }
    if (message === "FILE_TOO_LARGE") {
      return NextResponse.json(
        { error: "Image file is too large. Maximum allowed size is 8 MB." },
        { status: 400 }
      );
    }
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}
