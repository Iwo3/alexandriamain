import Link from "next/link"; import { notFound, redirect } from "next/navigation"; import { currentUserId } from "@/lib/session"; import { openBook, saveProgress, getProgress } from "@/lib/reader"; import { chapterTitles, clampSize } from "@/lib/epub";
export const dynamic = "force-dynamic";
export default async function Reader({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ c?: string; size?: string }> }) {
  const { id } = await params; const sp = await searchParams; const uid = await currentUserId(); if (!uid) redirect("/login");
  const b = await openBook(uid, id); if (!b) notFound();
  const total = b.epub.spine.length; const saved = b.bought ? await getProgress(uid, id) : undefined;
  const c = Math.min(total - 1, Math.max(0, sp.c !== undefined ? parseInt(sp.c) || 0 : saved?.chapter ?? 0)); const size = clampSize(Number(sp.size ?? 100));
  if (b.bought) await saveProgress(uid, id, c, total);   // chapter-level progress, recorded only for buyers
  const titles = chapterTitles(b.epub); const href = (n: number, s = size) => `/read/${id}?c=${n}&size=${s}`;
  return (<div style={{ padding: "20px 0" }}>
    <p className="meta"><Link href="/library">← Library</Link> · {b.title} · Chapter {c + 1} of {total} ({Math.round(((c + 1) * 100) / total)}%){!b.bought && " · preview (not a purchase, progress not saved)"}</p>
    <p className="meta">Text size: <Link href={href(c, clampSize(size - 10))}>A−</Link> {size}% <Link href={href(c, clampSize(size + 10))}>A+</Link></p>
    <iframe title={`${b.title}, chapter ${c + 1}`} src={`/api/read/${id}/${c}?size=${size}`} sandbox="" style={{ width: "100%", height: "70vh", border: "1px solid var(--line)", background: "#fbf9f4" }} />
    <p style={{ display: "flex", justifyContent: "space-between" }}>{c > 0 ? <Link className="btn" href={href(c - 1)}>← Previous</Link> : <span />}{c < total - 1 ? <Link className="btn" href={href(c + 1)}>Next →</Link> : <span className="meta">End of book</span>}</p>
    <details><summary>Chapters</summary><ol>{titles.map((t, n) => <li key={n}>{n === c ? <strong>{t}</strong> : <Link href={href(n)}>{t}</Link>}</li>)}</ol></details></div>);
}
