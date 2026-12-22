import { resetPw } from "../auth/actions";
export const metadata = { title: "Choose a new password" };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string; token_hash?: string; err?: string }> }) {
  const sp = await searchParams; const token = sp.token_hash ?? sp.token ?? "", err = sp.err;
  return (<div style={{ padding: "40px 0", maxWidth: 440 }}><h1>Choose a new password</h1>{err && <p className="err" role="alert">{err}</p>}
    <form action={resetPw}><input type="hidden" name="token" value={token} /><p><label className="field">New password (at least 10 characters)<input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label></p><button>Change password</button></form></div>);
}
