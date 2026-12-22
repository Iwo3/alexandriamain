import Link from "next/link"; import { signUp } from "../auth/actions";
export const metadata = { title: "Create an account" };
export default async function Register({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  return (<div style={{ padding: "40px 0", maxWidth: 440 }}><h1>Create an account</h1><p className="meta">One account lets you read, buy and publish.</p>{err && <p className="err" role="alert">{err}</p>}
    <form action={signUp}>{process.env.AUTH_DRIVER !== "supabase" && <p><label className="field">Display name (optional)<input name="name" maxLength={60} autoComplete="nickname" /></label></p>}<p><label className="field">Email<input name="email" type="email" required autoComplete="email" /></label></p>
      <p><label className="field">Password (at least 10 characters)<input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label></p><button>Create account</button></form>
    <p className="meta">Already have an account? <Link href="/login">Sign in</Link></p></div>);
}
