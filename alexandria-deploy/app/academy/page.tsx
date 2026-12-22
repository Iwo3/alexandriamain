import type { Metadata } from "next";
import Link from "next/link"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session";
export const metadata: Metadata = { title: "Writing Academy" };
export const dynamic = "force-dynamic";
export default async function Academy() {
  const uid = await currentUserId();
  const { courses, lessons, done } = await withUser(uid, async q => ({ courses: await q("select * from courses order by position"), lessons: await q("select id,course_id,slug,title,minutes from lessons order by position"),
    done: new Set((uid ? await q("select lesson_id from lesson_progress") : []).map(r => r.lesson_id)) }));
  return (<div style={{ padding: "48px 0" }}><p className="meta">THE WRITING ACADEMY</p><h1 style={{ margin: 0 }}>Lessons for the first draft, and the one after it.</h1>
    <p className="meta">Original demonstration lessons. Free to read; sign in to track your progress.</p>
    {courses.map(c => { const ls = lessons.filter(l => l.course_id === c.id); const n = ls.filter(l => done.has(l.id)).length; return (<section key={c.id} style={{ margin: "36px 0" }}>
      <h2 style={{ marginBottom: 0 }}>{c.title}</h2><p className="meta">{c.summary}{uid && ` · ${n} of ${ls.length} complete`}</p>
      <ol>{ls.map(l => <li key={l.id}><Link href={`/academy/${c.slug}/${l.slug}`}>{l.title}</Link> <span className="meta">{l.minutes} min{done.has(l.id) ? " · ✓ done" : ""}</span></li>)}</ol></section>); })}</div>);
}
