import type { Metadata } from "next";
import Link from "next/link"; import { redirect } from "next/navigation"; import { withUser, gbp } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { joinAsAuthor } from "./actions";
export const metadata: Metadata = { title: "Author studio" };
export const dynamic = "force-dynamic";
export default async function Studio({ searchParams }: { searchParams: Promise<{ err?: string; saved?: string }> }) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const { err, saved } = await searchParams;
  const d = await withUser(uid, async q => ({ me: (await q("select * from author_profiles where user_id=$1", [uid]))[0],
    books: await q("select id,title,status,price_pence,rejection_reason from books where author_id=$1 order by created_at desc", [uid]),
    sales: (await q("select count(*)::int n, coalesce(sum(p.author_pence),0)::int earn from purchases p join books b on b.id=p.book_id where b.author_id=$1", [uid]))[0] }));
  if (!d.me) return (<div style={{ padding: "40px 0", maxWidth: 520 }}><h1>Publish on Alexandria</h1><p>Create an author profile. Your reader account stays the same.</p>
    {err && <p className="err">{err}</p>}<form action={joinAsAuthor}><p><label className="field">Pen name<input name="pen_name" placeholder="e.g. Ines Calloway" required minLength={2} maxLength={80} /></label></p>
    <p><label className="field">Short bio<textarea name="bio" rows={4} maxLength={2000} style={{ width: "100%" }} /></label></p><button>Create author profile</button></form></div>);
  return (<div style={{ padding: "40px 0" }}><h1>Author studio — {d.me.pen_name}</h1>
    {saved && <p className="box">{saved === "submitted" ? "Submitted for review." : "Draft saved."}</p>}
    <div className="box"><strong>{d.sales.n}</strong> simulated sale(s) · <strong>{gbp(d.sales.earn)}</strong> simulated earnings <span className="meta">(demonstration figures, not real money)</span></div>
    <p><Link className="btn" href="/author/book">New book</Link></p>
    <details><summary>Edit author profile</summary><form action={joinAsAuthor}><p><label className="field">Pen name<input name="pen_name" defaultValue={d.me.pen_name} required minLength={2} maxLength={80} /></label></p>
      <p><label className="field">Short bio<textarea name="bio" rows={4} defaultValue={d.me.bio} maxLength={2000} style={{ width: "100%" }} /></label></p><button>Save profile</button></form></details>
    {d.books.length === 0 ? <p className="empty">No books yet.</p> : <ul>{d.books.map(b => (<li key={b.id}><strong>{b.title}</strong> <span className={`badge ${b.status}`}>{b.status}</span> {gbp(b.price_pence)}
      {(b.status === "draft" || b.status === "rejected") && <> · <Link href={`/author/book?id=${b.id}`}>edit</Link></>}{b.rejection_reason && b.status === "rejected" && <div className="err">Rejected: {b.rejection_reason}</div>}</li>))}</ul>}</div>);
}
