import { withUser } from "@/lib/db"; import { currentUserId } from "@/lib/session"; import { readStored, coverType } from "@/lib/files";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  // RLS decides visibility: approved books for everyone; unapproved only for the author and admins.
  const r = await withUser(await currentUserId(), d => d("select cover_path from books where id=$1", [id]));
  if (!r[0]?.cover_path) return new Response("Not found", { status: 404 });
  const b = await readStored(r[0].cover_path);
  return new Response(new Uint8Array(b), { headers: { "content-type": coverType(b) === "png" ? "image/png" : "image/jpeg", "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" } });
}
