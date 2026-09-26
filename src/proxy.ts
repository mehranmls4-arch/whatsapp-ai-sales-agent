import { NextRequest, NextResponse } from "next/server";

/**
 * HTTP Basic Auth in front of the internal CRM admin dashboard and
 * its data-mutating APIs. Deliberately EXCLUDED from this list:
 *  - /api/webhooks/whatsapp — Meta calls it directly and authenticates
 *    via the webhook signature / verify token instead.
 *  - /api/customers, /api/simulator/*, /demo/whatsapp — the public
 *    portfolio demo surface. It runs against fictional NovaHome data
 *    only, and is intentionally credential-free so a recruiter or
 *    client can try the agent without asking for a login. A real
 *    production deployment would put this behind its own auth or a
 *    separate demo-only dataset — see README "Security" section.
 */
export function proxy(req: NextRequest) {
  const auth = req.headers.get("authorization");
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "";

  if (auth?.startsWith("Basic ")) {
    const decoded = Buffer.from(auth.slice(6), "base64").toString("utf8");
    const sep = decoded.indexOf(":");
    const user = decoded.slice(0, sep);
    const pass = decoded.slice(sep + 1);
    if (user === expectedUser && pass === expectedPass && expectedPass.length > 0) {
      return NextResponse.next();
    }
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="NovaHome Admin"' },
  });
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/leads/:path*",
    "/api/products/:path*",
    "/api/appointments/:path*",
    "/api/automation/:path*",
    "/api/handoffs/:path*",
    "/api/conversations/:path*",
  ],
};
