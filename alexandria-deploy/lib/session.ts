import { cookies } from "next/headers"; import { userFromToken } from "./auth"; import { sbUserFromAccess } from "./supabase-edge";
const UUID = /^[0-9a-f-]{36}$/;
export const localAuthEnabled = () => process.env.LOCAL_DEV_AUTH === "1";   // dev-only user picker; must be 0 in production
export async function currentUserId(): Promise<string | null> {
  const jar = await cookies(); if (process.env.AUTH_DRIVER === "supabase") return sbUserFromAccess(jar.get("sb-access")?.value);   // Supabase mode: verified JWT only, no dev picker
  const real = await userFromToken(jar.get("session")?.value); if (real) return real;
  const v = localAuthEnabled() ? jar.get("dev_uid")?.value : undefined; return v && UUID.test(v) ? v : null;
}
