"use server";
import { redirect } from "next/navigation"; import { currentUserId } from "@/lib/session"; import { reviewBook } from "@/lib/publishing"; import { resolveReport, restoreBook } from "@/lib/community";
export async function review(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  try { await reviewBook(uid, String(fd.get("book")), fd.get("decision") === "approve", String(fd.get("reason") ?? "")); } catch (e) { redirect("/admin?err=" + encodeURIComponent((e as Error).message)); }
  redirect("/admin?done=1");
}

export async function moderate(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const kind = String(fd.get("kind")), note = String(fd.get("note") ?? "");
  try { if (kind === "restore") await restoreBook(uid, String(fd.get("book")), note); else await resolveReport(uid, String(fd.get("report")), kind === "takedown", note); }
  catch (e) { redirect("/admin/reports?err=" + encodeURIComponent((e as Error).message)); } redirect("/admin/reports?done=1");
}
