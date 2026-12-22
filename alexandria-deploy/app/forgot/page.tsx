import { forgot } from "../auth/actions";
export const metadata = { title: "Reset your password" };
export default async function Forgot({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const { sent } = await searchParams;
  return (<div style={{ padding: "40px 0", maxWidth: 440 }}><h1>Reset your password</h1>{sent ? <p className="box" role="status">If an account exists for that address, we have sent a reset link. It expires in one hour.</p> :
    <form action={forgot}><p><label className="field">Email<input name="email" type="email" required autoComplete="email" /></label></p><button>Send reset link</button></form>}</div>);
}
