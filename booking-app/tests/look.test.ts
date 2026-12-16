import { describe, expect, it } from "vitest";
import { openDb, seedDemoBusiness } from "@/lib/db";
import { getImage, saveUpload, sniffImage } from "@/lib/images";
import { getBusinessBySlug } from "@/lib/store";
import { brandVars, THEME_IDS, themeOf } from "@/lib/themes";

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201a5e5e4f40000000049454e44ae426082", "hex");

describe("templates", () => {
  it("has five templates and falls back to the first for unknown ones", () => {
    expect(THEME_IDS).toEqual(["splash", "fresh", "midnight", "pastel", "carnival"]);
    expect(themeOf("nope")).toBe("splash");
    expect(themeOf("midnight")).toBe("midnight");
  });
  it("uses the company's colour, with readable text on it", () => {
    expect(brandVars("splash", "#1d4ed8")["--brand"]).toBe("#1d4ed8");
    expect(brandVars("splash", "#1d4ed8")["--on-brand"]).toBe("#ffffff");
    expect(brandVars("midnight", null)["--on-brand"]).toBe("#0b1020"); // light cyan needs dark text
    expect(brandVars("fresh", "javascript:alert(1)")["--brand"]).toBe("#0d9488"); // junk ignored
  });
  it("new companies start on the first template with no custom colour", () => {
    const db = openDb(":memory:", { seedDemo: false });
    seedDemoBusiness(db, "alpha", "Alpha", "alpha-password");
    const b = getBusinessBySlug(db, "alpha")!;
    expect([b.theme, b.brand_color, b.logo_image_id]).toEqual(["splash", null, null]);
  });
});

describe("photo uploads", () => {
  it("recognises real images and refuses anything else, including SVG", () => {
    expect(sniffImage(PNG)).toBe("image/png");
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]))).toBe("image/jpeg");
    expect(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
  });
  it("stores uploads per company and refuses big or fake files", async () => {
    const db = openDb(":memory:", { seedDemo: false });
    const a = seedDemoBusiness(db, "alpha", "Alpha", "alpha-password");
    const b = seedDemoBusiness(db, "bravo", "Bravo", "bravo-password");
    const saved = await saveUpload(db, a, new File([PNG], "logo.png", { type: "image/png" }));
    expect(saved && "id" in saved).toBe(true);
    const id = (saved as { id: number }).id;
    expect(getImage(db, a, id)?.mime).toBe("image/png");
    expect(getImage(db, b, id)).toBeUndefined(); // another company can't fetch it
    expect(await saveUpload(db, a, new File(["hello"], "x.png", { type: "image/png" }))).toEqual({ error: expect.any(String) });
    expect(await saveUpload(db, a, new File([Buffer.alloc(4 * 1024 * 1024)], "big.jpg"))).toEqual({ error: expect.stringContaining("3 MB") });
    expect(await saveUpload(db, a, null)).toBeNull();
  });
});
