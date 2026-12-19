import { NextResponse, type NextRequest } from "next/server";

// Our pages are /, /{region}, /{region}/{uni|holidays|settle-in|pr-points} and /api/log: no path segment
// ever has a dot. So probes for files (/.env, /.git/config, /package.json, /wp-login.php…)
// get a plain 404 straight away instead of a rendered not-found page.
export function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/");
  if (segments.some((s) => s.includes(".") || s.includes("%")))
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}

export const config = {
  // Next's own assets and the favicon are real files; skip them.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
