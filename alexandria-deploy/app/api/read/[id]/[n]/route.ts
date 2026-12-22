import { currentUserId } from "@/lib/session"; import { openBook } from "@/lib/reader"; import { chapterHtml } from "@/lib/epub";
export async function GET(req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params; const b = await openBook(await currentUserId(), id); const i = Number(n);
  if (!b || !Number.isInteger(i) || i < 0 || i >= b.epub.spine.length) return new Response("Not found", { status: 404 });
  return new Response(chapterHtml(b.epub, i, Number(new URL(req.url).searchParams.get("size") ?? 100)), { headers: {
    "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "x-content-type-options": "nosniff",
    // sandbox with no allow-* tokens: no scripts, opaque origin, no forms/popups; only inline styles and data: images
    "content-security-policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'" } });
}
