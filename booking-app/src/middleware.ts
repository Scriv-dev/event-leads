import { NextResponse, type NextRequest } from "next/server";

// 1. Hire company subdomains: with ROOT_DOMAIN=example.co.uk, "acme.example.co.uk/hire" serves "/acme/hire".
// 2. The platform owner's page (/platform) is protected by PLATFORM_PASSWORD (username "platform").
//    Each hire company's own admin pages have their own login (see src/lib/tenant.ts).
export function middleware(req: NextRequest) {
  const url = req.nextUrl;

  if (url.pathname.startsWith("/platform")) {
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

  const root = process.env.ROOT_DOMAIN;
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (root && host.endsWith(`.${root}`)) {
    const slug = host.slice(0, -(root.length + 1));
    if (slug && slug !== "www" && !url.pathname.startsWith(`/${slug}/`) && url.pathname !== `/${slug}`) {
      const rewritten = url.clone();
      rewritten.pathname = `/${slug}${url.pathname === "/" ? "" : url.pathname}`;
      return NextResponse.rewrite(rewritten);
    }
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|favicon.ico|api/stripe|api/cron).*)"] };
