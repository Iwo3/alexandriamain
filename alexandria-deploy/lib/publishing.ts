import { withUser } from "./db.ts"; import { parseEpub } from "./epub.ts"; import { checkEpub, checkCover, coverType, storeFile } from "./files.ts";
export type BookInput = { id?: string; title: string; subtitle: string; description: string; genreId: string; price: string; rights: boolean; submit: boolean };
export type Result = { ok: true; id: string } | { ok: false; errors: Record<string, string> };
class Invalid extends Error { errors: Record<string, string>; constructor(errors: Record<string, string>) { super("invalid"); this.errors = errors; } }
/** "4.99" -> 499. Rejects anything that isn't a plain amount between £0 and £1000. Integer pence, no floats stored. */
export function parsePrice(s: string): number | null {
  const m = /^\d{1,4}(\.\d{1,2})?$/.exec(s.trim()); if (!m) return null; const p = Math.round(parseFloat(s) * 100); return p <= 100000 ? p : null;
}
export async function becomeAuthor(uid: string, penName: string, bio: string) {
  const n = penName.trim(); if (n.length < 2 || n.length > 80) throw new Error("Pen name must be 2–80 characters.");
  await withUser(uid, d => d("insert into author_profiles(user_id,pen_name,bio) values ($1,$2,$3) on conflict (user_id) do update set pen_name=excluded.pen_name, bio=excluded.bio", [uid, n, bio.slice(0, 2000)]));
}
export async function saveBook(uid: string, f: BookInput, files: { epub?: Buffer; cover?: Buffer }): Promise<Result> {
  const e: Record<string, string> = {}; const price = parsePrice(f.price);
  if (!f.title.trim() || f.title.length > 200) e.title = "Title is required (max 200 characters).";
  if (f.description.length > 5000) e.description = "Description is too long (max 5000).";
  if (price === null) e.price = "Enter a price between 0 and 1000, e.g. 4.99.";
  if (files.epub) { const m = checkEpub(files.epub); if (m) e.epub = m; else { try { parseEpub(files.epub); } catch (x) { e.epub = "This EPUB could not be read: " + (x as Error).message + "."; } } }
  if (files.cover) { const m = checkCover(files.cover); if (m) e.cover = m; }
  if (Object.keys(e).length) return { ok: false, errors: e };
  const epub = files.epub ? await storeFile(uid, "epub", files.epub) : null;
  const cover = files.cover ? await storeFile(uid, coverType(files.cover)!, files.cover) : null;
  const genre = f.genreId ? Number(f.genreId) : null;
  try {
    const id = await withUser(uid, async d => {
      let row;
      if (!f.id) row = (await d("insert into books(author_id,title,subtitle,description,genre_id,price_pence,rights_declared,epub_path,cover_path) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id,epub_path,cover_path",
        [uid, f.title.trim(), f.subtitle.trim() || null, f.description, genre, price, f.rights, epub, cover]))[0];
      else row = (await d("update books set title=$2,subtitle=$3,description=$4,genre_id=$5,price_pence=$6,rights_declared=$7,epub_path=coalesce($8,epub_path),cover_path=coalesce($9,cover_path) where id=$1 and author_id=$10 returning id,epub_path,cover_path",
        [f.id, f.title.trim(), f.subtitle.trim() || null, f.description, genre, price, f.rights, epub, cover, uid]))[0];
      if (!row) throw new Invalid({ form: "Book not found or not editable." });
      if (f.submit) {
        const m: Record<string, string> = {};
        if (!row.epub_path) m.epub = "Upload an EPUB before submitting."; if (!row.cover_path) m.cover = "Upload a cover before submitting.";
        if (!f.rights) m.rights = "You must confirm you hold the rights to publish this book."; if (Object.keys(m).length) throw new Invalid(m);
        await d("update books set status='pending' where id=$1", [row.id]);
      }
      return row.id as string;
    });
    return { ok: true, id };
  } catch (x) { if (x instanceof Invalid) return { ok: false, errors: x.errors }; return { ok: false, errors: { form: (x as Error).message } }; }
}
export async function reviewBook(adminId: string, bookId: string, approve: boolean, reason = "") {
  if (!approve && reason.trim().length < 10) throw new Error("Give a rejection reason of at least 10 characters.");
  const r = await withUser(adminId, d => approve
    ? d("update books set status='approved' where id=$1 and status='pending' returning id", [bookId])
    : d("update books set status='rejected', rejection_reason=$2 where id=$1 and status='pending' returning id", [bookId, reason.trim()]));
  if (!r.length) throw new Error("Not permitted, or book is not pending review.");
}
