"use server";
import { redirect } from "next/navigation"; import { currentUserId } from "@/lib/session"; import { setLessonDone } from "@/lib/academy";
export async function toggleLesson(fd: FormData) {
  const uid = await currentUserId(); if (!uid) redirect("/login");
  const back = String(fd.get("back")); if (!/^\/academy\/[a-z0-9-]+\/[a-z0-9-]+$/.test(back)) redirect("/academy");   // no open redirects
  await setLessonDone(uid, Number(fd.get("lesson")), fd.get("done") === "1"); redirect(back);
}
