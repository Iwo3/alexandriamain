import { jwtVerify, createRemoteJWKSet, type JWTVerifyGetKey } from "jose";
export type Key = Uint8Array | JWTVerifyGetKey;
/** Key material from env: legacy HS256 secret if SUPABASE_JWT_SECRET is set, otherwise the project's JWKS (asymmetric signing keys). */
export function supabaseKeyFromEnv(): { key: Key; issuer: string } {
  const u = process.env.NEXT_PUBLIC_SUPABASE_URL; if (!u) throw new Error("Supabase is not configured."); const issuer = `${u.replace(/\/$/, "")}/auth/v1`; const secret = process.env.SUPABASE_JWT_SECRET;
  return { issuer, key: secret ? new TextEncoder().encode(secret) : createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`)) };
}
/** Returns the user id (sub) only for a validly signed, unexpired, correctly-issued user token. The anon key (role "anon") and every malformed token return null. */
export async function verifySupabaseJwt(token: string, key: Key, issuer: string): Promise<string | null> {
  try {
    const algorithms = key instanceof Uint8Array ? ["HS256"] : ["ES256", "RS256", "EdDSA"];   // pinned: no alg confusion, no "none"
    const { payload } = key instanceof Uint8Array ? await jwtVerify(token, key, { issuer, audience: "authenticated", algorithms }) : await jwtVerify(token, key, { issuer, audience: "authenticated", algorithms });
    return payload.role === "authenticated" && typeof payload.sub === "string" && /^[0-9a-f-]{36}$/.test(payload.sub) ? payload.sub : null;
  } catch { return null; }
}
