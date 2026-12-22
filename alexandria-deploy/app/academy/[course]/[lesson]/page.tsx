import Link from "next/link"; import { notFound } from "next/navigation"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { toggleLesson } from "../../actions";
export const dynamic = "force-dynamic";
export default async function Lesson({ params }: { params: Promise<{ course: string; lesson: string }> }) {
  const { course, lesson } = await params; const uid = await currentUserId(); if (!/^[a-z0-9-]+$/.test(course + lesson)) notFound();
  const d = await withUser(uid, async q => { const c = (await q("select * from courses where slug=$1", [course]))[0]; if (!c) return null;
    const all = await q("select id,slug,title,body,minutes from lessons where course_id=$1 order by position", [c.id]);
    return { c, all, done: new Set((uid ? await q("select lesson_id from lesson_progress") : []).map(r => r.lesson_id)) }; });
  const i = d ? d.all.findIndex(l => l.slug === lesson) : -1; if (!d || i < 0) notFound(); const l = d.all[i], prev = d.all[i - 1], next = d.all[i + 1], isDone = d.done.has(l.id);
  return (<div style={{ padding: "40px 0", maxWidth: 640 }}><p className="meta"><Link href="/academy">Academy</Link> / {d.c.title} · lesson {i + 1} of {d.all.length} · {l.minutes} min</p>
    <h1>{l.title}</h1>{String(l.body).split(/\n\s*\n/).map((p, n) => <p key={n} style={{ fontSize: 18 }}>{p}</p>)}
    <form action={toggleLesson} style={{ margin: "28px 0" }}><input type="hidden" name="lesson" value={l.id} /><input type="hidden" name="done" value={isDone ? "0" : "1"} /><input type="hidden" name="back" value={`/academy/${d.c.slug}/${l.slug}`} />
      <button className={isDone ? "ghost" : ""}>{isDone ? "✓ Completed — mark as not done" : uid ? "Mark as complete" : "Sign in to track progress"}</button></form>
    <p style={{ display: "flex", justifyContent: "space-between" }}>{prev ? <Link href={`/academy/${d.c.slug}/${prev.slug}`}>← {prev.title}</Link> : <span />}{next ? <Link href={`/academy/${d.c.slug}/${next.slug}`}>{next.title} →</Link> : <Link href="/academy">All courses</Link>}</p></div>);
}
