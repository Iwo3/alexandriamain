// Edge-safe (fetch + jose only): used by middleware and the Supabase auth adapter. No Node-only imports here.
import { supabaseKeyFromEnv, verifySupabaseJwt, type Key } from "./supabase-jwt.ts";
export type Session = { access: string; refresh: string };
const base = () => { const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY; if (!u || !k) throw new Error("Supabase auth is not configured."); return { u: u.replace(/\/$/, "") + "/auth/v1", k }; };
/** Calls Supabase Auth (GoTrue) REST. Request shapes follow Supabase's documented API but are tested only against a local mock, never a real project. */
export async function sbCall(path: string, o: { method?: string; body?: unknown; bearer?: string } = {}) {
  const { u, k } = base(); const r = await fetch(u + path, { method: o.method ?? "POST", headers: { apikey: k, "content-type": "application/json", ...(o.bearer ? { authorization: `Bearer ${o.bearer}` } : {}) }, body: o.body === undefined ? undefined : JSON.stringify(o.body) });
  return { ok: r.ok, status: r.status, j: (await r.json().catch(() => ({}))) as Record<string, any> };
}
export const toSession = (j: Record<string, any>): Session | null => (j?.access_token && j?.refresh_token ? { access: j.access_token, refresh: j.refresh_token } : null);
let cached: { sig: string; v: { key: Key; issuer: string } } | undefined;
export async function sbUserFromAccess(token: string | undefined): Promise<string | null> {
  if (!token || token.length > 4000) return null; const sig = `${process.env.NEXT_PUBLIC_SUPABASE_URL}|${process.env.SUPABASE_JWT_SECRET ?? ""}`;
  if (cached?.sig !== sig) cached = { sig, v: supabaseKeyFromEnv() }; return verifySupabaseJwt(token, cached.v.key, cached.v.issuer);
}
export async function sbRefresh(refresh: string) { const r = await sbCall("/token?grant_type=refresh_token", { body: { refresh_token: refresh } }); return r.ok ? toSession(r.j) : null; }
/** "ok" = access token still valid (no network call); a Session = freshly refreshed; null = signed out. */
export async function refreshIfNeeded(access?: string, refresh?: string): Promise<"ok" | Session | null> {
  if (access && (await sbUserFromAccess(access))) return "ok"; return refresh ? sbRefresh(refresh) : null;
}
