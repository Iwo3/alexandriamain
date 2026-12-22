import type { Metadata } from "next";
import { notFound } from "next/navigation"; import { withUser, gbp } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { review } from "./actions";
export const metadata: Metadata = { title: "Review submissions" };
export const dynamic = "force-dynamic";
export default async function Admin({ searchParams }: { searchParams: Promise<{ err?: string; done?: string }> }) {
  const uid = await currentUserId(); const { err, done } = await searchParams;
  const rows = await withUser(uid, async q => (await q("select is_admin() a"))[0].a ? q("select b.id,b.title,b.description,b.price_pence,a.pen_name from books b join author_profiles a on a.user_id=b.author_id where b.status='pending' order by b.created_at") : null);
  if (!rows) notFound();   // enforcement is in the database + reviewBook(); this just hides the page
  return (<div style={{ padding: "40px 0" }}><h1>Review submissions</h1><p><a href="/admin/reports">Copyright reports and moderation log →</a></p>{err && <p className="err">{err}</p>}{done && <p className="box">Decision recorded.</p>}
    {rows.length === 0 ? <p className="empty">Nothing waiting for review.</p> : rows.map(b => (<div className="box" key={b.id}><h2 style={{ fontSize: 20 }}>{b.title} <span className="meta">by {b.pen_name} · {gbp(b.price_pence)}</span></h2><p>{b.description}</p>
      <form action={review}><input type="hidden" name="book" value={b.id} /><input name="reason" placeholder="Reason (required to reject)" style={{ width: 280 }} />{" "}
        <button name="decision" value="approve">Approve</button>{" "}<button name="decision" value="reject" className="ghost">Reject</button></form></div>))}</div>);
}
