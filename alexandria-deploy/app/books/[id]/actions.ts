"use server";
import { redirect } from "next/navigation"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session";
export async function buy(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  const id = String(fd.get("book"));   // only the book id is read from the client; price/commission are computed in the database
  await withUser(uid, db => db("select purchase_book($1::uuid)", [id])); redirect("/library?bought=1");
}
import { reportBook, submitReview } from "@/lib/community";
const back = (id: string, k: string, v: string) => redirect(`/books/${id}?${k}=${encodeURIComponent(v)}`);
export async function report(fd: FormData) {
  const uid = await currentUserId(); const id = String(fd.get("book")); if (!uid) redirect("/login");
  try { await reportBook(uid, id, String(fd.get("details") ?? "")); } catch (e) { back(id, "err", (e as Error).message); } back(id, "msg", "Thank you. Your report has been sent to our moderators.");
}
export async function review(fd: FormData) {
  const uid = await currentUserId(); const id = String(fd.get("book")); if (!uid) redirect("/login");
  try { await submitReview(uid, id, Number(fd.get("rating")), String(fd.get("body") ?? "")); } catch (e) { back(id, "err", (e as Error).message); } back(id, "msg", "Review posted.");
}
