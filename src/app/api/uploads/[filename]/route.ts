import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  UPLOADS_DIR,
  isSafeUploadFilename,
  getContentTypeForExt,
} from "@/lib/uploads";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!isSafeUploadFilename(filename)) {
    return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
  }

  try {
    const resolved = path.join(UPLOADS_DIR, filename);
    const data = await fs.readFile(resolved);
    const ext = path.extname(filename).replace(".", "");
    return new Response(data, {
      status: 200,
      headers: {
        "Content-Type": getContentTypeForExt(ext),
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }
}
