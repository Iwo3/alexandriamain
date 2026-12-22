import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto"; import { promisify } from "node:util"; import { pool } from "./db.ts"; import { sendMail } from "./mail.ts";
export class AuthError extends Error {}   // messages are safe to show to users
const scryptP = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
export const SESSION_DAYS = 14;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `scrypt$${salt.toString("base64")}$${(await scryptP(pw, salt, 64)).toString("base64")}`; }
export async function verifyPassword(pw: string, stored: string) {
  const [alg, s, h] = stored.split("$"); if (alg !== "scrypt" || !s || !h) return false;
  const want = Buffer.from(h, "base64"); return timingSafeEqual(await scryptP(pw, Buffer.from(s, "base64"), want.length), want);
}
let dummy: Promise<string> | undefined; const dummyHash = () => (dummy ??= hashPassword("timing-equaliser-not-a-real-password"));
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/; export const normEmail = (e: string) => e.trim().toLowerCase();
export const checkPassword = (pw: string) => (pw.length < 10 ? "Use at least 10 characters." : pw.length > 128 ? "Password is too long (max 128)." : null);
export async function register(email: string, password: string, name: string) {
  const e = normEmail(email); if (!EMAIL.test(e)) throw new AuthError("Enter a valid email address."); const pe = checkPassword(password); if (pe) throw new AuthError(pe);
  const hash = await hashPassword(password);
  try {
    const id = (await pool.query("insert into auth.users(email, password_hash) values ($1,$2) returning id", [e, hash])).rows[0].id as string;   // role is never taken from input
    const dn = name.trim().slice(0, 60); if (dn) await pool.query("update profiles set display_name=$2 where id=$1", [id, dn]); return id;
  } catch (x) { if ((x as { code?: string }).code === "23505") throw new AuthError("An account with this email may already exist. Try signing in or resetting your password."); throw x; }
}
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");   // only a hash is stored
  await pool.query("delete from auth.local_sessions where expires_at < now()"); await pool.query("insert into auth.local_sessions(token_hash,user_id,expires_at) values ($1,$2, now() + ($3 || ' days')::interval)", [sha(token), userId, String(SESSION_DAYS)]);
  return { token, userId };
}
export async function login(email: string, password: string) {
  const e = normEmail(email);
  if ((await pool.query("select count(*)::int n from auth.login_attempts where email=$1 and at > now() - interval '15 minutes'", [e])).rows[0].n >= 5) throw new AuthError("Too many failed attempts. Try again in 15 minutes.");
  const u = (await pool.query("select id, password_hash from auth.users where lower(email)=$1", [e])).rows[0];
  const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));   // same work whether or not the account exists
  if (!u?.password_hash || !ok) { await pool.query("insert into auth.login_attempts(email) values ($1)", [e]); throw new AuthError("Incorrect email or password."); }
  await pool.query("delete from auth.login_attempts where email=$1", [e]); return createSession(u.id as string);
}
export async function userFromToken(token: string | undefined): Promise<string | null> {
  if (!token || token.length > 100) return null; return (await pool.query("select user_id from auth.local_sessions where token_hash=$1 and expires_at > now()", [sha(token)])).rows[0]?.user_id ?? null;
}
export const destroySession = (token: string) => pool.query("delete from auth.local_sessions where token_hash=$1", [sha(token)]);
export const destroyAllSessions = (uid: string) => pool.query("delete from auth.local_sessions where user_id=$1", [uid]);
/** Always behaves the same to the caller whether or not the email exists (no account enumeration). */
export async function requestReset(email: string) {
  const e = normEmail(email); const u = (await pool.query("select id from auth.users where lower(email)=$1", [e])).rows[0]; if (!u) return;
  if ((await pool.query("select count(*)::int n from auth.local_reset_tokens where user_id=$1 and created_at > now() - interval '1 hour'", [u.id])).rows[0].n >= 3) return;
  const token = randomBytes(32).toString("base64url"); await pool.query("insert into auth.local_reset_tokens(token_hash,user_id,expires_at) values ($1,$2, now() + interval '1 hour')", [sha(token), u.id]);
  await sendMail(e, "Reset your Alexandria password", `Use this link within one hour to choose a new password:\n${process.env.APP_URL ?? "http://localhost:3000"}/reset?token=${token}\n\nIf you did not ask for this, ignore this email.`);
}
export async function resetPassword(token: string, next: string) {
  const pe = checkPassword(next); if (pe) throw new AuthError(pe); const hash = await hashPassword(next);
  const r = await pool.query("update auth.local_reset_tokens set used=true where token_hash=$1 and not used and expires_at > now() returning user_id", [sha(token.slice(0, 100))]);
  if (!r.rows[0]) throw new AuthError("This reset link is invalid or has expired."); const uid = r.rows[0].user_id as string;
  await pool.query("update auth.users set password_hash=$2 where id=$1", [uid, hash]); await destroyAllSessions(uid);
}
export async function changePassword(uid: string, current: string, next: string) {
  const pe = checkPassword(next); if (pe) throw new AuthError(pe);
  const u = (await pool.query("select password_hash from auth.users where id=$1", [uid])).rows[0]; if (!u?.password_hash || !(await verifyPassword(current, u.password_hash))) throw new AuthError("Your current password is incorrect.");
  await pool.query("update auth.users set password_hash=$2 where id=$1", [uid, await hashPassword(next)]); await destroyAllSessions(uid); return createSession(uid);
}
