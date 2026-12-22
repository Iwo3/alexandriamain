import { AuthError, checkPassword, normEmail } from "./auth.ts"; import { sbCall, toSession, type Session } from "./supabase-edge.ts";
export type { Session };
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;
/** Returns a Session if Supabase signed the user straight in, or null when email confirmation is required. */
export async function sbSignUp(email: string, password: string): Promise<Session | null> {
  const e = normEmail(email); if (!EMAIL.test(e)) throw new AuthError("Enter a valid email address."); const pe = checkPassword(password); if (pe) throw new AuthError(pe);
  const r = await sbCall("/signup", { body: { email: e, password } }); if (!r.ok) throw new AuthError("We couldn’t create that account. Check the email address and try a different password."); return toSession(r.j);
}
export async function sbSignIn(email: string, password: string): Promise<Session> {
  const r = await sbCall("/token?grant_type=password", { body: { email: normEmail(email), password } }); const s = toSession(r.j); if (!r.ok || !s) throw new AuthError("Incorrect email or password."); return s;
}
export async function sbRecover(email: string) { await sbCall("/recover", { body: { email: normEmail(email) } }); }   // result deliberately ignored: never reveals whether the email exists
export async function sbVerify(tokenHash: string, type: "recovery" | "signup" | "email"): Promise<Session> {
  const r = await sbCall("/verify", { body: { token_hash: tokenHash.slice(0, 200), type } }); const s = toSession(r.j); if (!r.ok || !s) throw new AuthError("This link is invalid or has expired."); return s;
}
export async function sbUpdatePassword(access: string, password: string) { const pe = checkPassword(password); if (pe) throw new AuthError(pe); if (!(await sbCall("/user", { method: "PUT", bearer: access, body: { password } })).ok) throw new AuthError("Could not change the password. Please try again."); }
export async function sbEmailOf(access: string): Promise<string> { const r = await sbCall("/user", { method: "GET", bearer: access }); if (!r.ok || !r.j.email) throw new AuthError("Please sign in again."); return r.j.email; }
export const sbSignOut = (access: string, everywhere = false) => sbCall(`/logout?scope=${everywhere ? "global" : "local"}`, { bearer: access });
