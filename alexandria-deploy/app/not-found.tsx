import Link from "next/link";
// Next.js renders notFound() responses inside its own <html id="__next_error__"> shell, dropping the root layout's lang attribute.
// The inline script restores it for browsers/assistive tech (the raw HTML still lacks it; unmatched URLs use global-not-found.tsx, which sets it).
export default function NotFound() {
  return (<div style={{ padding: "60px 0" }}><script dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='en'" }} /><h1>We couldn’t find that page</h1>
    <p className="meta">It may not exist, or you may not have access to it.</p><p><Link className="btn" href="/explore">Browse books</Link></p></div>);
}
