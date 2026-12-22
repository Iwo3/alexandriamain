import type { Metadata } from "next";
import { redirect } from "next/navigation"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { submitBook } from "../actions";
export const metadata: Metadata = { title: "Book details" };
export const dynamic = "force-dynamic";
export default async function BookForm({ searchParams }: { searchParams: Promise<{ id?: string; err?: string }> }) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const { id, err } = await searchParams;
  const { me, genres, b } = await withUser(uid, async q => ({ me: (await q("select 1 from author_profiles where user_id=$1", [uid]))[0], genres: await q("select id,name from genres order by name"),
    b: id && /^[0-9a-f-]{36}$/.test(id) ? (await q("select * from books where id=$1 and author_id=$2 and status in ('draft','rejected')", [id, uid]))[0] : undefined }));
  if (!me) redirect("/author"); if (id && !b) redirect("/author");
  return (<div style={{ padding: "40px 0", maxWidth: 620 }}><h1>{b ? "Edit book" : "New book"}</h1>{err && <p className="err">{err}</p>}
    <form action={submitBook} encType="multipart/form-data"><input type="hidden" name="id" value={b?.id ?? ""} />
      <p><label className="field">Title<input name="title" placeholder="Title" defaultValue={b?.title} required maxLength={200} style={{ width: "100%" }} /></label></p>
      <p><label className="field">Subtitle (optional)<input name="subtitle" placeholder="Subtitle (optional)" defaultValue={b?.subtitle ?? ""} style={{ width: "100%" }} /></label></p>
      <p><label className="field">Description<textarea name="description" placeholder="Description" rows={6} defaultValue={b?.description} maxLength={5000} style={{ width: "100%" }} /></label></p>
      <p><select name="genre" aria-label="Genre" defaultValue={b?.genre_id ?? ""}><option value="">Genre…</option>{genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>{" "}
        <label>Price £<input name="price" aria-label="Price in pounds" placeholder="4.99" defaultValue={b ? (b.price_pence / 100).toFixed(2) : ""} required size={6} /></label></p>
      <p>EPUB file (max 25 MB){b?.epub_path ? " — one already uploaded; choose a file to replace it" : ""}<br /><input type="file" name="epub" aria-label="EPUB file" accept=".epub,application/epub+zip" /></p>
      <p>Cover image, PNG or JPEG (max 5 MB){b?.cover_path ? " — one already uploaded" : ""}<br /><input type="file" name="cover" aria-label="Cover image" accept="image/png,image/jpeg" /></p>
      <p><label><input type="checkbox" name="rights" defaultChecked={b?.rights_declared} /> I own the rights to this work or have permission to publish it. I understand Alexandria does not independently verify this and may remove content on a valid copyright report.</label></p>
      <p><button name="intent" value="draft" className="ghost" style={{ marginRight: 16 }}>Save draft</button><button name="intent" value="submit">Submit for review</button></p></form></div>);
}
