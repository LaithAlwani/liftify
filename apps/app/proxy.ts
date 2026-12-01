import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Next 16 renamed the `middleware` file convention to `proxy`.
//
// Runs before every page: refreshes the Supabase session cookie and gates the
// app. This is what makes the PWA's start URL ("/") land on the dashboard when
// signed in and on /sign-in when not.
const AUTH_PAGES = ["/sign-in", "/sign-up"];
const PUBLIC_PATHS = [...AUTH_PAGES, "/auth/callback", "/robots.txt", "/sitemap.xml"];

function isPathIn(pathname: string, paths: string[]) {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // getClaims() verifies the JWT (unlike getSession(), which trusts the cookie).
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims);
  const { pathname } = request.nextUrl;

  if (!isSignedIn && !isPathIn(pathname, PUBLIC_PATHS)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
  if (isSignedIn && isPathIn(pathname, AUTH_PAGES)) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}

export const config = {
  matcher: [
    // Skip Next internals and static files.
    "/((?!_next|sw\\.js|[^?]*\\.(?:html?|css|js(?!on)|jpg|jpeg|png|gif|svg|ico|webp|avif|woff2?|ttf|otf|map|webmanifest)).*)",
  ],
};
