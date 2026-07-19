import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED_PAGES = ["/dashboard", "/account", "/reset-password", "/checkout", "/admin"];
const PROTECTED_APIS = ["/api/private"];

export async function middleware(request: NextRequest) {
  // Standard @supabase/ssr pattern: refresh the session on every request and
  // mirror any rotated cookies onto both the request and the response.
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getUser() validates the JWT against Supabase — never trust getSession()
  // alone in middleware.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtectedApi = PROTECTED_APIS.some((p) => path.startsWith(p));
  const isProtectedPage = PROTECTED_PAGES.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );

  if (!user && isProtectedApi) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!user && isProtectedPage) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  // /admin additionally requires the admin role (pages re-check server-side)
  if (user && (path === "/admin" || path.startsWith("/admin/"))) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profile?.role !== "admin") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    // everything except static assets
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
