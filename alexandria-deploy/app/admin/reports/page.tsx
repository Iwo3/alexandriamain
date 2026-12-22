import { notFound } from "next/navigation"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { moderate } from "../actions";
export const metadata = { title: "Moderation" }; export const dynamic = "force-dynamic";
export default async function Reports({ searchParams }: { searchParams: Promise<{ err?: string; done?: string }> }) {
  const { err, done } = await searchParams;
  const d = await withUser(await currentUserId(), async q => !(await q("select is_admin() a"))[0].a ? null : ({
    open: await q("select r.id, r.details, r.created_at, b.title, a.pen_name, p.display_name reporter from copyright_reports r join books b on b.id=r.book_id join author_profiles a on a.user_id=b.author_id join profiles p on p.id=r.reporter_id where r.status='open' order by r.created_at"),
    removed: await q("select id, title from books where status='removed' order by title"),
    log: await q("select m.action, m.note, m.created_at, b.title from moderation_actions m left join books b on b.id=m.book_id order by m.id desc limit 20") }));
  if (!d) notFound();
  return (<div style={{ padding: "40px 0" }}><h1>Copyright reports</h1>{err && <p className="err" role="alert">{err}</p>}{done && <p className="box" role="status">Action recorded.</p>}
    {d.open.length === 0 ? <p className="empty">No open reports.</p> : d.open.map(r => (<div className="box" key={r.id}><h2 style={{ fontSize: 20, margin: 0 }}>{r.title} <span className="meta">by {r.pen_name}</span></h2><p className="meta">Reported by {r.reporter}</p><p>{r.details}</p>
      <form action={moderate}><input type="hidden" name="report" value={r.id} /><label className="field">Note (required, recorded in the log)<input name="note" required minLength={5} /></label><p><button name="kind" value="takedown">Remove book</button>{" "}<button name="kind" value="dismiss" className="ghost">Dismiss report</button></p></form></div>))}
    <h2>Removed books</h2>{d.removed.length === 0 ? <p className="meta">None.</p> : d.removed.map(b => (<form key={b.id} action={moderate} className="filters"><input type="hidden" name="book" value={b.id} /><input type="hidden" name="kind" value="restore" /><strong>{b.title}</strong><input name="note" aria-label={`Reason for restoring ${b.title}`} placeholder="Reason" required minLength={5} /><button>Restore</button></form>))}
    <h2>Moderation log</h2>{d.log.length === 0 ? <p className="meta">No actions yet.</p> : <ul>{d.log.map((m, i) => <li key={i}><strong>{m.action}</strong> — {m.title} <span className="meta">· {m.note} · {new Date(m.created_at).toISOString().slice(0, 16).replace("T", " ")} UTC</span></li>)}</ul>}</div>);
}
