import { NextResponse } from "next/server";
import { db } from "@/db";
import { presetRooms } from "@/db/schema";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  const rooms = await db.select().from(presetRooms).orderBy(asc(presetRooms.name));
  return NextResponse.json({ rooms });
}
