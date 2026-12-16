// Photos and logos, stored in the database so a single file backs up everything.
import type { DB } from "./db";

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

/** Works out the image type from its first bytes, not from what the browser claims. SVG is refused (it can carry scripts). */
export function sniffImage(buf: Buffer): "image/png" | "image/jpeg" | "image/webp" | "image/gif" | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 12 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (buf.length > 6 && (buf.toString("ascii", 0, 6) === "GIF87a" || buf.toString("ascii", 0, 6) === "GIF89a")) return "image/gif";
  return null;
}

export type SaveImageResult = { id: number } | { error: string } | null;

/** Saves an uploaded file. Returns null when no file was chosen. */
export async function saveUpload(db: DB, businessId: number, file: FormDataEntryValue | null): Promise<SaveImageResult> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_IMAGE_BYTES) return { error: "That photo is too big. Please use one under 3 MB." };
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(buf);
  if (!mime) return { error: "Please upload a JPG, PNG, WebP or GIF image." };
  const { lastInsertRowid } = db.prepare("INSERT INTO images (business_id, mime, data) VALUES (?, ?, ?)").run(businessId, mime, buf);
  return { id: Number(lastInsertRowid) };
}

export function getImage(db: DB, businessId: number, id: number): { mime: string; data: Buffer } | undefined {
  return db.prepare("SELECT mime, data FROM images WHERE id = ? AND business_id = ?").get(id, businessId) as
    | { mime: string; data: Buffer }
    | undefined;
}
