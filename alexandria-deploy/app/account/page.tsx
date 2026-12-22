import Link from "next/link"; import { redirect } from "next/navigation"; import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { saveName, changePw, signOutEverywhere } from "../auth/actions";
export const metadata = { title: "Account settings" }; export const dynamic = "force-dynamic";
export default async function Account({ searchParams }: { searchParams: Promise<{ err?: string; msg?: string }> }) {
  const uid = await currentUserId(); if (!uid) redirect("/login"); const { err, msg } = await searchParams;
  const d = await withUser(uid, async q => ({ me: (await q("select display_name, role from profiles where id=$1", [uid]))[0],
    reviews: await q("select r.rating, r.body, b.id, b.title from reviews r join books b on b.id=r.book_id where r.reader_id=$1 order by r.created_at desc", [uid]) }));
  return (<div style={{ padding: "40px 0", maxWidth: 560 }}><h1>Account settings</h1>{msg && <p className="box" role="status">{msg}</p>}{err && <p className="err" role="alert">{err}</p>}
    <form action={saveName}><p><label className="field">Display name<input name="name" defaultValue={d.me.display_name} maxLength={60} /></label></p><button>Save</button></form>
    <h2>Change password</h2><form action={changePw}><p><label className="field">Current password<input name="current" type="password" required autoComplete="current-password" /></label></p>
      <p><label className="field">New password (at least 10 characters)<input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password" /></label></p><button>Change password</button></form>
    <h2>Your reviews</h2>{d.reviews.length === 0 ? <p className="meta">You haven’t written any reviews.</p> : <ul>{d.reviews.map(r => <li key={r.id}><Link href={`/books/${r.id}`}>{r.title}</Link> — {r.rating}/5 {r.body && `· ${r.body}`}</li>)}</ul>}
    <h2>Sessions</h2><form action={signOutEverywhere}><button className="ghost">Sign out on all devices</button></form></div>);
}
