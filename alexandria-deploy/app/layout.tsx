import "./globals.css";
import Link from "next/link";
import { currentUserId, localAuthEnabled } from "@/lib/session";
import { signOut } from "./auth/actions"; import { withUser } from "@/lib/db";
export const metadata = { title: { default: "Alexandria — independent books", template: "%s · Alexandria" }, description: "Independent authors, direct to readers." };
export default async function Root({ children }: { children: React.ReactNode }) {
  const uid = await currentUserId(); const admin = uid ? await withUser(uid, async q => (await q("select is_admin() a"))[0].a) : false;
  return (<html lang="en"><body>
    <a href="#main" className="skip">Skip to content</a>
    <header><div className="banner"><div className="wrap">Working prototype · Demonstration catalogue · Simulated purchases only{localAuthEnabled() ? " · Local dev sign-in" : ""}</div></div>
    <div className="wrap bar"><Link href="/" className="brand">Alexandria</Link>
      <nav aria-label="Main"><Link href="/explore">Discover</Link><Link href="/authors">Authors</Link><Link href="/academy">Academy</Link><Link href="/library">Library</Link>{uid && <Link href="/author">Studio</Link>}{uid && <Link href="/account">Account</Link>}{admin && <Link href="/admin">Admin</Link>}
        {uid ? <form action={signOut}><button className="ghost">Sign out</button></form> : <Link href="/login">Sign in</Link>}</nav></div></header>
    <main id="main" className="wrap">{children}</main><footer><div className="wrap meta" style={{ padding: "32px 24px", borderTop: "1px solid var(--line)" }}>Alexandria · working prototype with demonstration content · purchases are simulated, no real payments</div></footer></body></html>);
}
