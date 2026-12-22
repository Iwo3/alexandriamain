import "./globals.css"; import Link from "next/link";
export const metadata = { title: "Page not found · Alexandria" };
export default function GlobalNotFound() {
  return (<html lang="en"><body><main id="main" className="wrap" style={{ padding: "80px 24px" }}><h1>We couldn’t find that page</h1>
    <p className="meta">It may not exist, or you may not have access to it.</p><p><Link className="btn" href="/explore">Browse books</Link> <Link href="/">Home</Link></p></main></body></html>);
}
