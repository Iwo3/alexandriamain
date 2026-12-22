import type { Metadata } from "next";
import Link from "next/link"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session";
export const metadata: Metadata = { title: "Authors" };
export const dynamic = "force-dynamic";
export default async function Authors() {
  const rows = await withUser(await currentUserId(), q => q("select a.user_id id, a.pen_name, left(a.bio,140) bio, count(b.id)::int n from author_profiles a join books b on b.author_id=a.user_id group by a.user_id order by a.pen_name"));
  return (<div style={{ padding: "48px 0" }}><h1 style={{ margin: 0 }}>{rows.length} authors writing books and selling them themselves.</h1><p className="meta">Demonstration profiles.</p>
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))" }}>{rows.map(a => <Link key={a.id} href={`/authors/${a.id}`} className="box" style={{ textDecoration: "none" }}><h2 style={{ margin: 0, fontSize: 22 }}>{a.pen_name}</h2><p className="meta">{a.bio}</p><span className="meta">{a.n} book{a.n === 1 ? "" : "s"}</span></Link>)}</div></div>);
}
