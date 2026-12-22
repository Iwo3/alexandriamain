import Link from "next/link"; import { notFound } from "next/navigation"; import { withUser, gbp } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import Cover from "@/components/Cover";
export const dynamic = "force-dynamic";
export default async function Author({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const d = await withUser(await currentUserId(), async q => ({ a: (await q("select pen_name, bio from author_profiles where user_id=$1", [id]))[0],
    books: await q("select id,title,price_pence,(cover_path is not null) has_cover from books where author_id=$1 and status='approved' order by published_at desc", [id]) }));   // only approved books are ever listed publicly
  if (!d.a) notFound();
  return (<div style={{ padding: "48px 0" }}><p className="meta">AUTHOR</p><h1 style={{ margin: 0 }}>{d.a.pen_name}</h1><p style={{ maxWidth: 600 }}>{d.a.bio}</p>
    <h2>Books</h2>{d.books.length === 0 ? <p className="empty">No published books yet.</p> : <div className="grid">{d.books.map(b => <div className="card" key={b.id}><Link href={`/books/${b.id}`}><Cover id={b.id} title={b.title} has={b.has_cover} /><h3 style={{ margin: "10px 0 0", fontSize: 18 }}>{b.title}</h3><div>{gbp(b.price_pence)}</div></Link></div>)}</div>}</div>);
}
