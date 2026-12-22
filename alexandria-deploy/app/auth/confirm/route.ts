import { cookies } from "next/headers"; import { NextResponse } from "next/server"; import { sbVerify } from "@/lib/supabase-auth";
/** Email-confirmation link target (Supabase mode): /auth/confirm?token_hash=...&type=signup. Configure the Supabase "Confirm signup" email template to link here. */
export async function GET(req: Request) {
  const u = new URL(req.url), th = u.searchParams.get("token_hash") ?? "", type = u.searchParams.get("type");
  if (process.env.AUTH_DRIVER !== "supabase" || !th || (type !== "signup" && type !== "email")) return NextResponse.redirect(new URL("/login", u));
  try { const x = await sbVerify(th, type); const j = await cookies(), o = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
    j.set("sb-access", x.access, { ...o, maxAge: 7 * 86400 }); j.set("sb-refresh", x.refresh, { ...o, maxAge: 30 * 86400 }); return NextResponse.redirect(new URL("/account", u)); }
  catch { return NextResponse.redirect(new URL("/login?err=" + encodeURIComponent("This link is invalid or has expired."), u)); }
}
