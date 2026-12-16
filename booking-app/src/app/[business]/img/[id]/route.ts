import { getDb } from "@/lib/db";
import { getImage } from "@/lib/images";
import { getBusinessBySlug } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ business: string; id: string }> }) {
  const { business, id } = await params;
  const db = getDb();
  const b = getBusinessBySlug(db, business);
  const img = b ? getImage(db, b.id, Number(id)) : undefined;
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "content-type": img.mime,
      // A new upload always gets a new id, so a saved image never changes.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
