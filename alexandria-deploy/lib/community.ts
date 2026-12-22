import { withUser } from "./db.ts";
const friendly = (e: unknown) => { const c = (e as { code?: string }).code, m = (e as Error).message;
  if (c === "23505") return "You have already done this."; if (c === "42501") return "You are not allowed to do that (only buyers can review)."; if (c === "23514") return "That value is not allowed."; return m; };
async function guarded<T>(f: () => Promise<T>): Promise<T> { try { return await f(); } catch (e) { throw new Error(friendly(e)); } }
export const reportBook = (uid: string, bookId: string, details: string) => {
  const d = details.trim(); if (d.length < 20 || d.length > 2000) throw new Error("Please describe the concern in 20–2000 characters.");
  return guarded(() => withUser(uid, q => q("insert into copyright_reports(book_id, reporter_id, details) values ($1, auth.uid(), $2)", [bookId, d])));
};
export const submitReview = (uid: string, bookId: string, rating: number, body: string) => {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error("Choose a rating from 1 to 5."); if (body.length > 2000) throw new Error("Review is too long (max 2000).");
  return guarded(() => withUser(uid, q => q("insert into reviews(book_id, reader_id, rating, body) values ($1, auth.uid(), $2, $3)", [bookId, rating, body.trim()])));
};
export const resolveReport = (adminId: string, reportId: string, takedown: boolean, note: string) => guarded(() => withUser(adminId, q => q("select resolve_report($1,$2,$3)", [reportId, takedown, note])));
export const restoreBook = (adminId: string, bookId: string, note: string) => guarded(() => withUser(adminId, q => q("select restore_book($1,$2)", [bookId, note])));
