import { NextResponse } from "next/server";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

export const dynamic = "force-dynamic";

const PUBLIC_KEYS = new Set([
  "app_name",
  "max_upload_mb",
  "disclaimer_text",
  "allow_public_registration",
  "default_opacity",
  "supported_finishes",
]);

export async function GET() {
  const rows = await db.select().from(systemSettings);
  const result: Record<string, unknown> = {};
  for (const row of rows) {
    if (PUBLIC_KEYS.has(row.key)) {
      result[row.key] = row.value;
    }
  }
  return NextResponse.json({ settings: result });
}
