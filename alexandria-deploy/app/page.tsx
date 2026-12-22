import Link from "next/link"; import { withUser, gbp } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import Cover from "@/components/Cover";
export const dynamic = "force-dynamic";
export default async function Home() {
  const d = await withUser(await currentUserId(), async q => ({
    books: await q("select b.id,b.title,b.price_pence,a.pen_name,(b.cover_path is not null) has_cover from books b join author_profiles a on a.user_id=b.author_id order by b.published_at desc nulls last limit 4"),
    authors: await q("select a.user_id id, a.pen_name, left(a.bio,110) bio from author_profiles a join books b on b.author_id=a.user_id group by a.user_id order by max(b.published_at) desc limit 3"),
    genres: await q("select g.name, count(b.id)::int n from genres g join books b on b.genre_id=g.id group by g.id order by g.name"),
    bps: (await q("select commission_bps from app_settings"))[0].commission_bps as number }));
  const pct = d.bps / 100;
  return (<>
    <section style={{ padding: "72px 0 48px", maxWidth: 780 }}><p className="meta">INDEPENDENT BOOKS, DIRECT FROM THE AUTHOR</p>
      <h1 style={{ margin: "0 0 16px" }}>Read the books the big publishers never saw.</h1>
      <p style={{ fontSize: 19 }}>Alexandria is a marketplace where independent authors sell their finished books straight to readers, and where new writers can learn how to get there.</p>
      <p><Link className="btn" href="/explore">Browse books</Link>{"  "}<Link href="/author">Publish your book →</Link></p></section>
    <section><h2>Recently published</h2><div className="grid">{d.books.map(b => <div className="card" key={b.id}><Link href={`/books/${b.id}`}><Cover id={b.id} title={b.title} has={b.has_cover} />
      <h3 style={{ margin: "10px 0 0", fontSize: 18 }}>{b.title}</h3><div className="meta">{b.pen_name} · {gbp(b.price_pence)}</div></Link></div>)}</div></section>
    <section style={{ padding: "20px 0 40px" }}><h2>Browse by genre</h2><p>{d.genres.map(g => <Link key={g.name} href={`/explore?genre=${encodeURIComponent(g.name)}`} className="box" style={{ display: "inline-block", margin: "0 10px 10px 0", padding: "8px 14px", textDecoration: "none" }}>{g.name} <span className="meta">{g.n}</span></Link>)}</p></section>
    <section style={{ padding: "20px 0 40px" }}><h2>Authors to discover</h2><div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", paddingBottom: 0 }}>{d.authors.map(a => <Link key={a.id} href={`/authors/${a.id}`} className="box" style={{ textDecoration: "none" }}><h3 style={{ margin: 0 }}>{a.pen_name}</h3><p className="meta">{a.bio}</p></Link>)}</div></section>
    <section className="box" style={{ padding: 32, margin: "20px 0 40px" }}><h2 style={{ marginTop: 0 }}>How publishing works</h2><ol style={{ paddingLeft: 20 }}>
      <li><strong>Upload.</strong> Add your EPUB, cover, description and price.</li><li><strong>Review.</strong> An administrator checks each submission before it is listed.</li>
      <li><strong>Sell.</strong> Readers buy and read in the browser. Alexandria keeps a {pct}% commission; you receive the rest, before any payment-processing costs.</li></ol>
      <p className="meta">This is a prototype: purchases are simulated and no real money moves.</p></section>
    <section style={{ padding: "0 0 60px" }}><h2>Learn to write and publish</h2><p style={{ maxWidth: 560 }}>The Writing Academy has short, original lessons on starting, structuring and finishing a book, and preparing it for readers.</p><Link className="btn" href="/academy">Explore the Academy</Link></section></>);
}
