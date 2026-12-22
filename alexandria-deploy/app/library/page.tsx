import type { Metadata } from "next";
import Link from "next/link"; import { redirect } from "next/navigation"; import { withUser, gbp } from "@/lib/db"; import { currentUserId } from "@/lib/session";
export const metadata: Metadata = { title: "Your library" };
export const dynamic = "force-dynamic";
export default async function Library({ searchParams }: { searchParams: Promise<{ bought?: string }> }) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const { bought } = await searchParams;
  const rows = await withUser(uid, db => db(`select b.id,b.title,a.pen_name,p.price_pence,p.created_at,rp.percent from purchases p join books b on b.id=p.book_id left join reading_progress rp on rp.book_id=b.id and rp.reader_id=p.reader_id
    join author_profiles a on a.user_id=b.author_id where p.reader_id=$1 order by p.created_at desc`, [uid]));
  return (<div style={{ padding: "40px 0" }}><h1>Your library</h1>{bought && <p className="box">Simulated purchase complete. This was not a real payment.</p>}
    {rows.length === 0 ? <p className="empty">Nothing here yet. <Link href="/">Discover books</Link></p> :
      <ul>{rows.map(r => <li key={r.id}><Link href={`/books/${r.id}`}>{r.title}</Link> — {r.pen_name} · <Link href={`/read/${r.id}`}>{r.percent ? `Continue (${r.percent}%)` : "Read"}</Link> <span className="meta">({gbp(r.price_pence)}, simulated)</span></li>)}</ul>}
    </div>);
}
