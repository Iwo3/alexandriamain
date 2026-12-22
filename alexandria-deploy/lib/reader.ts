import { withUser } from "./db.ts"; import { readStored } from "./files.ts"; import { parseEpub, type Epub } from "./epub.ts";
const UUID = /^[0-9a-f-]{36}$/;
/** Access rule: the buyer, the book's own author (preview), or an admin (review). Everyone else gets null. Enforced here AND by RLS on the books query. */
export async function openBook(uid: string | null, id: string): Promise<{ epub: Epub; bought: boolean; title: string } | null> {
  if (!uid || !UUID.test(id)) return null;
  const r = (await withUser(uid, d => d("select title, epub_path, has_purchased(id) bought, (author_id = auth.uid()) own, is_admin() adm from books where id=$1", [id])))[0];
  if (!r || !r.epub_path || !(r.bought || r.own || r.adm)) return null;
  try { return { epub: parseEpub(await readStored(r.epub_path)), bought: r.bought, title: r.title }; } catch { return null; }
}
export async function saveProgress(uid: string, id: string, chapter: number, total: number) {
  await withUser(uid, d => d("insert into reading_progress(reader_id,book_id,chapter,percent) values (auth.uid(),$1,$2,$3) on conflict (reader_id,book_id) do update set chapter=excluded.chapter, percent=excluded.percent, updated_at=now()",
    [id, chapter, Math.round(((chapter + 1) * 100) / total)]));
}
export const getProgress = async (uid: string, id: string) => (await withUser(uid, d => d("select chapter, percent from reading_progress where book_id=$1", [id])))[0] as { chapter: number; percent: number } | undefined;
