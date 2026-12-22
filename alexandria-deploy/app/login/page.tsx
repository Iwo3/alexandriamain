import Link from "next/link"; import { devUsers } from "@/lib/db"; import { localAuthEnabled } from "@/lib/session"; import { login as devLogin } from "./actions"; import { signIn } from "../auth/actions";
export const metadata = { title: "Sign in" };
export default async function Login({ searchParams }: { searchParams: Promise<{ err?: string; msg?: string }> }) {
  const { err, msg } = await searchParams; const users = localAuthEnabled() ? await devUsers() : [];
  return (<div style={{ padding: "40px 0", maxWidth: 440 }}><h1>Sign in</h1>{err && <p className="err" role="alert">{err}</p>}{msg && <p className="box" role="status">{msg}</p>}
    <form action={signIn}><p><label className="field">Email<input name="email" type="email" required autoComplete="email" /></label></p><p><label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label></p><button>Sign in</button></form>
    <p className="meta"><Link href="/forgot">Forgot your password?</Link> · <Link href="/register">Create an account</Link></p>
    {users.length > 0 && <details style={{ marginTop: 40 }}><summary>Local dev only: pick a demo user</summary><p className="meta">Replaces real sign-in for seeded demo accounts. Disabled unless LOCAL_DEV_AUTH=1; never enable in production.</p>
      <form action={devLogin} className="filters"><select name="uid" aria-label="Choose a demo user">{users.map(u => <option key={u.id} value={u.id}>{u.email} ({u.role})</option>)}</select><button>Continue</button></form></details>}</div>);
}
