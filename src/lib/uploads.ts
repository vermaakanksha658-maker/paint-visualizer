import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

export const UPLOADS_DIR = path.join(process.cwd(), "uploads");
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8MB

export type AllowedImageFormat = "png" | "jpg" | "webp";

export function detectImageFormat(buffer: Buffer): AllowedImageFormat | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export function getContentTypeForExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    default:
      return "image/jpeg";
  }
}

export async function ensureUploadsDir() {
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

export async function saveValidatedImageBuffer(buffer: Buffer): Promise<{
  filename: string;
  url: string;
  format: AllowedImageFormat;
  bytes: number;
}> {
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error("FILE_TOO_LARGE");
  }
  const format = detectImageFormat(buffer);
  if (!format) {
    throw new Error("INVALID_IMAGE_FORMAT");
  }

  await ensureUploadsDir();
  const filename = `${crypto.randomUUID()}.${format}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, buffer);

  return {
    filename,
    url: `/api/uploads/${filename}`,
    format,
    bytes: buffer.length,
  };
}

export async function saveDataUrlImage(dataUrl: string): Promise<{
  filename: string;
  url: string;
  format: AllowedImageFormat;
  bytes: number;
}> {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error("INVALID_IMAGE_FORMAT");
  }
  const buffer = Buffer.from(match[2], "base64");
  return saveValidatedImageBuffer(buffer);
}

export function isSafeUploadFilename(filename: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i.test(
    filename
  );
}
