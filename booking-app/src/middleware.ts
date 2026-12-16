import { NextResponse, type NextRequest } from "next/server";

// 1. Hire companies' own domains: "www.creamcastles.co.uk/hire" serves "/cream-castles/hire".
// 2. Subdomains: with ROOT_DOMAIN=example.co.uk, "acme.example.co.uk/hire" serves "/acme/hire".
// 3. The platform owner's page (/platform) is protected by PLATFORM_PASSWORD (username "platform").
//    Each hire company's own admin pages have their own login (see src/lib/tenant.ts).

const domainCache = new Map<string, { slug: string | null; until: number }>();
const CACHE_MS = 60_000;

function platformHosts(): Set<string> {
  const hosts = new Set(["localhost", "127.0.0.1"]);
  for (const u of [process.env.APP_URL]) {
    try {
      if (u) hosts.add(new URL(u).hostname.toLowerCase());
    } catch {}
  }
  if (process.env.ROOT_DOMAIN) {
    hosts.add(process.env.ROOT_DOMAIN.toLowerCase());
    hosts.add(`www.${process.env.ROOT_DOMAIN.toLowerCase()}`);
  }
  return hosts;
}

async function slugForCustomDomain(host: string): Promise<string | null> {
  const cached = domainCache.get(host);
  if (cached && cached.until > Date.now()) return cached.slug;
  const internal = (process.env.INTERNAL_URL || `http://127.0.0.1:${process.env.PORT || 3000}`).replace(/\/$/, "");
  let slug: string | null = null;
  try {
    const res = await fetch(`${internal}/api/domain?host=${encodeURIComponent(host)}`, { cache: "no-store" });
    if (res.ok) slug = ((await res.json()) as { slug: string | null }).slug;
  } catch {
    return null; // don't cache a failed lookup
  }
  domainCache.set(host, { slug, until: Date.now() + CACHE_MS });
  return slug;
}

function rewriteTo(req: NextRequest, slug: string) {
  const url = req.nextUrl;
  if (url.pathname === `/${slug}` || url.pathname.startsWith(`/${slug}/`)) return NextResponse.next();
  const rewritten = url.clone();
  rewritten.pathname = `/${slug}${url.pathname === "/" ? "" : url.pathname}`;
  return NextResponse.rewrite(rewritten);
}

export async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();

  if (url.pathname.startsWith("/platform")) {
    if (!platformHosts().has(host)) return new NextResponse("Not found", { status: 404 });
    const password = process.env.PLATFORM_PASSWORD;
    if (!password) return new NextResponse("Set PLATFORM_PASSWORD to use the platform page.", { status: 503 });
    const [scheme, encoded] = (req.headers.get("authorization") ?? "").split(" ");
    if (scheme === "Basic" && encoded) {
      const [user, pass] = atob(encoded).split(":");
      if (user === "platform" && pass === password) return NextResponse.next();
    }
    return new NextResponse("Login required", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Platform", charset="UTF-8"' },
    });
  }

  if (platformHosts().has(host)) return NextResponse.next();

  const root = process.env.ROOT_DOMAIN?.toLowerCase();
  if (root && host.endsWith(`.${root}`)) {
    const slug = host.slice(0, -(root.length + 1));
    if (slug && !slug.includes(".")) return rewriteTo(req, slug);
  }

  const slug = await slugForCustomDomain(host);
  if (slug) return rewriteTo(req, slug);
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|favicon.ico|api/stripe|api/cron|api/domain).*)"] };
