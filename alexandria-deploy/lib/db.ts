import { Pool } from "pg";
const url = process.env.DATABASE_URL ?? "";
const remote = !!url && !/@(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url);
// Remote databases (Supabase) require TLS. With DATABASE_CA_CERT set we verify the server certificate; without it the connection is encrypted but the certificate is NOT verified (documented limitation).
const ssl = process.env.DATABASE_CA_CERT ? { ca: process.env.DATABASE_CA_CERT, rejectUnauthorized: true } : remote ? { rejectUnauthorized: false } : undefined;
const pool = new Pool({ connectionString: url, ssl, max: Number(process.env.DB_POOL_MAX ?? 5) });
type Q = (sql: string, params?: unknown[]) => Promise<any[]>;
/** Runs fn in a transaction AS the given user: Postgres RLS + grants apply exactly as they will on Supabase. */
export async function withUser<T>(userId: string | null, fn: (q: Q) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('request.jwt.claim.sub',$1,true), set_config('role',$2,true), set_config('request.jwt.claims',$3,true)", [userId ?? "", userId ? "authenticated" : "anon", JSON.stringify(userId ? { sub: userId, role: "authenticated" } : { role: "anon" })]);
    const r = await fn(async (s, p) => (await c.query(s, p)).rows);
    await c.query("commit"); return r;
  } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
}
export { pool };
export const devUsers = async () => (await pool.query("select p.id, p.display_name, p.role, u.email from profiles p join auth.users u on u.id=p.id order by u.email")).rows;
export const gbp = (pence: number) => "£" + (pence / 100).toFixed(2);
export const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
