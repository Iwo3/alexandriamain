"use server";
import { redirect } from "next/navigation"; import { currentUserId } from "@/lib/session"; import { becomeAuthor, saveBook } from "@/lib/publishing";
export async function joinAsAuthor(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  try { await becomeAuthor(uid, String(fd.get("pen_name") ?? ""), String(fd.get("bio") ?? "")); } catch (e) { redirect("/author?err=" + encodeURIComponent((e as Error).message)); }
  redirect("/author");
}
const buf = async (f: FormDataEntryValue | null) => (f instanceof File && f.size > 0 ? Buffer.from(await f.arrayBuffer()) : undefined);
export async function submitBook(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  const s = (k: string) => String(fd.get(k) ?? "");
  const r = await saveBook(uid, { id: s("id") || undefined, title: s("title"), subtitle: s("subtitle"), description: s("description"), genreId: s("genre"), price: s("price"),
    rights: fd.get("rights") === "on", submit: s("intent") === "submit" }, { epub: await buf(fd.get("epub")), cover: await buf(fd.get("cover")) });
  if (!r.ok) redirect(`/author/book?${s("id") ? "id=" + s("id") + "&" : ""}err=` + encodeURIComponent(Object.values(r.errors).join(" ")));
  redirect("/author?saved=" + (s("intent") === "submit" ? "submitted" : "draft"));
}
