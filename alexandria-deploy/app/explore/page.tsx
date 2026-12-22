import type { Metadata } from "next";
import Link from "next/link"; import Cover from "@/components/Cover"; import { withUser, gbp, hue } from "@/lib/db"; import { currentUserId } from "@/lib/session";
export const metadata: Metadata = { title: "Discover books" };
export const dynamic = "force-dynamic";
export default async function Explore({ searchParams }: { searchParams: Promise<{ q?: string; genre?: string; sort?: string }> }) {
  const { q = "", genre = "", sort = "new" } = await searchParams; const uid = await currentUserId();
  const { books, genres } = await withUser(uid, async db => ({
    books: await db(`select b.id,b.title,b.subtitle,b.price_pence,(b.cover_path is not null) has_cover,a.pen_name,g.name genre from books b
      join author_profiles a on a.user_id=b.author_id left join genres g on g.id=b.genre_id
      where ($1::text='' or b.title ilike '%'||$1||'%' or a.pen_name ilike '%'||$1||'%') and ($2::text='' or g.name=$2)
      order by (case when $3='price' then b.price_pence end) asc, b.published_at desc nulls last`, [q.slice(0, 100), genre, sort]),
    genres: await db("select name from genres order by name") }));
  return (<>
    <section style={{ padding: "48px 0 0" }}><h1 style={{ margin: 0 }}>Books from authors who finished something.</h1>
      <p className="meta">{books.length} title{books.length === 1 ? "" : "s"} · every one reviewed before listing</p></section>
    <form className="filters" method="get"><input name="q" aria-label="Search titles and authors" defaultValue={q} placeholder="Search titles and authors" style={{ flex: 1, minWidth: 200 }} />
      <select name="genre" aria-label="Genre" defaultValue={genre}><option value="">All genres</option>{genres.map(g => <option key={g.name}>{g.name}</option>)}</select>
      <select name="sort" aria-label="Sort order" defaultValue={sort}><option value="new">Newest first</option><option value="price">Price: low to high</option></select><button>Apply</button></form>
    {books.length === 0 ? <p className="empty">No books match. Try clearing the filters.</p> :
      <div className="grid">{books.map(b => (<div className="card" key={b.id}><Link href={`/books/${b.id}`}>
        <Cover id={b.id} title={b.title} has={b.has_cover} />
        <h2 style={{ margin: "10px 0 0", fontSize: 18 }}>{b.title}</h2><div className="meta">{b.pen_name} · {b.genre ?? "Uncategorised"}</div><div>{gbp(b.price_pence)}</div></Link></div>))}</div>}</>);
}
