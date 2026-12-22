import { NextResponse, type NextRequest } from "next/server"; import { refreshIfNeeded } from "@/lib/supabase-edge";
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
/** Supabase mode only: keeps sessions alive by refreshing an expired access token before the page renders. Local mode: no-op. */
export async function middleware(req: NextRequest) {
  if (process.env.AUTH_DRIVER !== "supabase") return NextResponse.next();
  const access = req.cookies.get("sb-access")?.value, refresh = req.cookies.get("sb-refresh")?.value; if (!access && !refresh) return NextResponse.next();
  let r: Awaited<ReturnType<typeof refreshIfNeeded>>; try { r = await refreshIfNeeded(access, refresh); } catch { return NextResponse.next(); }
  if (r === "ok") return NextResponse.next();
  const others = req.cookies.getAll().filter(c => !c.name.startsWith("sb-")).map(c => `${c.name}=${c.value}`); if (r) others.push(`sb-access=${r.access}`, `sb-refresh=${r.refresh}`);
  const headers = new Headers(req.headers); headers.set("cookie", others.join("; ")); const res = NextResponse.next({ request: { headers } });
  const o = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
  if (r) { res.cookies.set("sb-access", r.access, { ...o, maxAge: 7 * 86400 }); res.cookies.set("sb-refresh", r.refresh, { ...o, maxAge: 30 * 86400 }); } else { res.cookies.delete("sb-access"); res.cookies.delete("sb-refresh"); }
  return res;
}
