import Link from "next/link";
import { AdminNav } from "@/components/AdminNav";
import { ProductImage } from "@/components/ProductImage";
import { getDb } from "@/lib/db";
import { listProducts } from "@/lib/store";
import { requireAdmin } from "@/lib/tenant";
import { brandVars, THEME_IDS, THEMES, themeOf } from "@/lib/themes";
import { saveLookAction } from "../actions";

export default async function LookPage({
  params,
  searchParams,
}: {
  params: Promise<{ business: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const b = await requireAdmin((await params).business);
  const { saved, error } = await searchParams;
  const current = themeOf(b.theme);
  const sample = listProducts(getDb(), b.id).find((p) => p.image_id) ?? listProducts(getDb(), b.id)[0];
  const base = `/${b.slug}`;
  return (
    <>
      <AdminNav slug={b.slug} current="/look" />
      <h1>Website look</h1>
      <p className="hint">
        Choose a template, then make it yours with your colour, logo and photos. Changes show on your site straight away.{" "}
        <Link href={base} target="_blank">View your site</Link>
      </p>
      {saved && <p className="notice notice-ok" role="status">Saved. Your site has been updated.</p>}
      {error && <p className="notice notice-error" role="alert">{error}</p>}

      <form action={saveLookAction} encType="multipart/form-data">
        <input type="hidden" name="business" value={b.slug} />
        <h2>Template</h2>
        <div className="theme-picker">
          {THEME_IDS.map((id) => (
            <label key={id} className="theme-option">
              <div className={`site theme-${id} mini`} style={brandVars(id, b.brand_color) as React.CSSProperties} aria-hidden>
                <div className="mini-scale">
                  <header className="site-header">
                    <div className="header-inner" style={{ padding: "0.8rem 1.2rem" }}>
                      <span className="brand-name">{b.business_name}</span>
                      <span className="btn btn-small header-call">Call us</span>
                    </div>
                  </header>
                  <section className="hero-band">
                    <div className="hero-grid" style={{ gridTemplateColumns: "1.3fr 1fr" }}>
                      <div className="hero-copy">
                        <p className="eyebrow">Bouncy castle hire</p>
                        <h1>Bouncy castles for every party</h1>
                        <span className="btn">See prices</span>
                      </div>
                      {sample && (
                        <div className="hero-art">
                          <ProductImage base={base} product={sample} />
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              </div>
              <div className="theme-meta">
                <input type="radio" name="theme" value={id} defaultChecked={id === current} />
                <strong>{THEMES[id].name}</strong>
                {id === current && <span className="badge badge-ok" style={{ marginLeft: "0.4rem" }}>current</span>}
                <br />
                <span className="hint">{THEMES[id].blurb}</span>
              </div>
            </label>
          ))}
        </div>

        <h2>Your colour</h2>
        <div className="card">
          <div className="field" style={{ maxWidth: "14rem" }}>
            <label htmlFor="brand_color">Main colour</label>
            <input id="brand_color" name="brand_color" type="color" defaultValue={b.brand_color ?? THEMES[current].color} style={{ height: "3rem" }} />
          </div>
          <label className="check">
            <input type="checkbox" name="use_template_colour" defaultChecked={!b.brand_color} /> Use the template&apos;s own colour instead
          </label>
        </div>

        <h2>Your words</h2>
        <div className="card">
          <div className="field">
            <label htmlFor="tagline">Headline <span className="hint">(the big line at the top of your home page)</span></label>
            <input id="tagline" name="tagline" type="text" maxLength={120} defaultValue={b.tagline} placeholder="Bouncy castles delivered to your party" />
          </div>
          <div className="field">
            <label htmlFor="about_text">About you <span className="hint">(optional, shown on your home page)</span></label>
            <textarea id="about_text" name="about_text" rows={4} maxLength={2000} defaultValue={b.about_text}
              placeholder="Family-run in Rotherham since 2015. Every inflatable is PIPA tested and cleaned after every hire." />
          </div>
        </div>

        <h2>Your logo</h2>
        <div className="card">
          {b.logo_image_id && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`${base}/img/${b.logo_image_id}`} alt="Your logo" style={{ maxHeight: 64, display: "block", marginBottom: "0.6rem" }} />
          )}
          <div className="field">
            <label htmlFor="logo">Upload a logo <span className="hint">(PNG with a see-through background looks best, up to 3 MB)</span></label>
            <input id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
          </div>
          {b.logo_image_id && <label className="check"><input type="checkbox" name="remove_logo" /> Remove logo and show my company name instead</label>}
        </div>
        <p className="hint">Add photos of your inflatables on <Link href={`${base}/admin/setup`}>Products, areas and settings</Link>. Until then, your site shows drawings in your colours.</p>
        <p>
          <button className="btn" type="submit">Save website look</button>
        </p>
      </form>
    </>
  );
}
