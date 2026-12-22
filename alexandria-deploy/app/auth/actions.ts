"use server";
import { cookies } from "next/headers"; import { redirect } from "next/navigation";
import { AuthError, SESSION_DAYS, register, login, createSession, destroySession, destroyAllSessions, requestReset, resetPassword, changePassword } from "@/lib/auth";
import { sbSignUp, sbSignIn, sbRecover, sbVerify, sbUpdatePassword, sbEmailOf, sbSignOut, type Session } from "@/lib/supabase-auth";
import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session";
const SB = () => process.env.AUTH_DRIVER === "supabase"; const s = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const opts = () => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" });
async function setSession(token: string) { (await cookies()).set("session", token, { ...opts(), maxAge: SESSION_DAYS * 86400 }); }
async function setSb(x: Session) { const j = await cookies(); j.set("sb-access", x.access, { ...opts(), maxAge: 7 * 86400 }); j.set("sb-refresh", x.refresh, { ...opts(), maxAge: 30 * 86400 }); }
const accessCookie = async () => (await cookies()).get("sb-access")?.value ?? "";
const fail = (path: string, e: unknown): never => redirect(`${path}?err=` + encodeURIComponent(e instanceof AuthError ? e.message : "Something went wrong. Please try again."));
export async function signUp(fd: FormData) {
  let dest = "/account";   // redirect() throws, so it is always called outside try/catch
  try { if (SB()) { const x = await sbSignUp(s(fd, "email"), s(fd, "password")); if (x) await setSb(x); else dest = "/login?msg=" + encodeURIComponent("Check your email to confirm your account, then sign in."); } else { const id = await register(s(fd, "email"), s(fd, "password"), s(fd, "name")); await setSession((await createSession(id)).token); } } catch (e) { fail("/register", e); }
  redirect(dest);
}
export async function signIn(fd: FormData) { try { if (SB()) await setSb(await sbSignIn(s(fd, "email"), s(fd, "password"))); else await setSession((await login(s(fd, "email"), s(fd, "password"))).token); } catch (e) { fail("/login", e); } redirect("/library"); }
export async function signOut() { const j = await cookies(); if (SB()) { const a = await accessCookie(); if (a) await sbSignOut(a).catch(() => {}); j.delete("sb-access"); j.delete("sb-refresh"); } else { const t = j.get("session")?.value; if (t) await destroySession(t); j.delete("session"); } j.delete("dev_uid"); redirect("/"); }
export async function forgot(fd: FormData) { try { if (SB()) await sbRecover(s(fd, "email")); else await requestReset(s(fd, "email")); } catch { /* never reveal anything */ } redirect("/forgot?sent=1"); }
export async function resetPw(fd: FormData) {
  try { if (SB()) { const x = await sbVerify(s(fd, "token"), "recovery"); await sbUpdatePassword(x.access, s(fd, "password")); await sbSignOut(x.access, true).catch(() => {}); } else await resetPassword(s(fd, "token"), s(fd, "password")); } catch (e) { fail("/reset", e); }
  redirect("/login?msg=" + encodeURIComponent("Password changed. Please sign in."));
}
export async function changePw(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  try { if (SB()) { const email = await sbEmailOf(await accessCookie()); const cur = await sbSignIn(email, s(fd, "current")).catch(() => { throw new AuthError("Your current password is incorrect."); }); await sbUpdatePassword(cur.access, s(fd, "password")); await setSb(await sbSignIn(email, s(fd, "password"))); } else await setSession((await changePassword(uid, s(fd, "current"), s(fd, "password"))).token); } catch (e) { fail("/account", e); }
  redirect("/account?msg=" + encodeURIComponent("Password changed."));
}
export async function saveName(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const n = s(fd, "name").trim().slice(0, 60);
  await withUser(uid, q => q("update profiles set display_name=$2 where id=$1", [uid, n])); redirect("/account?msg=" + encodeURIComponent("Saved."));
}
export async function signOutEverywhere() { if (SB()) { const a = await accessCookie(); if (a) await sbSignOut(a, true).catch(() => {}); const j = await cookies(); j.delete("sb-access"); j.delete("sb-refresh"); } else { const uid = await currentUserId(); if (uid) await destroyAllSessions(uid); (await cookies()).delete("session"); } redirect("/login"); }
