import Link from "next/link"; import Cover from "@/components/Cover"; import { notFound } from "next/navigation"; import { withUser, gbp, hue } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { buy, report, review } from "./actions";
export const dynamic = "force-dynamic";
export default async function Book({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ msg?: string; err?: string }> }) {
  const { id } = await params; const { msg, err } = await searchParams; const uid = await currentUserId();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const r = await withUser(uid, db => db(`select b.*, a.pen_name, a.bio, g.name genre, commission_for(b.price_pence) comm, (b.cover_path is not null) has_cover
    from books b join author_profiles a on a.user_id=b.author_id left join genres g on g.id=b.genre_id where b.id=$1`, [id]));
  const b = r[0]; if (!b) notFound();
  const owned = uid ? await withUser(uid, async db => (await db("select has_purchased($1::uuid) o", [id]))[0].o) : false;
  const x = await withUser(uid, async d => ({ reviews: await d("select rating, body from reviews where book_id=$1 order by created_at desc limit 10", [id]),
    similar: await d("select id,title,(cover_path is not null) has_cover from books where genre_id=$2::int and id<>$1 limit 4", [id, b.genre_id]),
    mine: uid ? (await d("select 1 from reviews where book_id=$1 and reader_id=$2::uuid", [id, uid])).length > 0 : false }));
  return (<><div className="detail"><Cover id={b.id} title={b.title} has={b.has_cover} />
    <div><p className="meta">{b.genre} · EPUB</p><h1 style={{ margin: 0 }}>{b.title}</h1>{b.subtitle && <p className="meta">{b.subtitle}</p>}
      <p>by <Link href={`/authors/${b.author_id}`}><strong>{b.pen_name}</strong></Link></p><p>{b.description}</p>
      <div className="box"><div style={{ fontSize: 24 }}>{gbp(b.price_pence)}</div>
        <div className="meta">Author receives {gbp(b.price_pence - b.comm)} · platform commission {gbp(b.comm)}</div>
        {owned ? <p><Link className="btn" href={`/read/${b.id}`}>Read now</Link></p> :
          <form action={buy}><input type="hidden" name="book" value={b.id} /><button>Buy now (simulated)</button>
            <p className="meta">Simulated checkout: no card is taken and no real money moves.{uid ? "" : " You'll be asked to sign in."}</p></form>}</div>
      <p className="meta">About the author: {b.bio}</p></div></div>
    {msg && <p className="box" role="status">{msg}</p>}{err && <p className="err" role="alert">{err}</p>}
    <section><h2>Reviews</h2><p className="meta">Only readers who bought this book through Alexandria can review it.</p>
      {x.reviews.length === 0 ? <p className="empty">No reviews yet.</p> : <ul>{x.reviews.map((r, i) => <li key={i}><span aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <span className="meta">Verified reader</span><br />{r.body}</li>)}</ul>}
      {owned && !x.mine && <form action={review}><input type="hidden" name="book" value={b.id} /><label className="field">Rating<select name="rating" defaultValue="5"><option value="5">5 – Excellent</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1 – Poor</option></select></label>
        <label className="field">Your review (optional)<textarea name="body" rows={3} maxLength={2000} style={{ width: "100%" }} /></label><p><button>Post review</button></p></form>}</section>
    {x.similar.length > 0 && <section><h2>More in {b.genre}</h2><div className="grid">{x.similar.map(m => <div className="card" key={m.id}><Link href={`/books/${m.id}`}><Cover id={m.id} title={m.title} has={m.has_cover} /><h3 style={{ margin: "10px 0 0", fontSize: 18 }}>{m.title}</h3></Link></div>)}</div></section>}
    <section style={{ padding: "0 0 60px" }}>{uid ? <details><summary>Report a copyright concern</summary><form action={report}><input type="hidden" name="book" value={b.id} />
      <label className="field">Describe the concern (20–2000 characters). Alexandria does not verify rights ownership automatically; reports are reviewed by an administrator.<textarea name="details" rows={4} required minLength={20} maxLength={2000} style={{ width: "100%" }} /></label><p><button>Send report</button></p></form></details>
      : <p className="meta"><Link href="/login">Sign in</Link> to report a copyright concern.</p>}</section></>);
}
