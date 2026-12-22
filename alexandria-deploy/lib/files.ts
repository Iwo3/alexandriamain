import fs from "node:fs/promises"; import path from "node:path"; import { randomUUID } from "node:crypto";
export const MAX_EPUB = 25 * 1024 * 1024, MAX_COVER = 5 * 1024 * 1024;
const root = () => path.resolve(process.env.STORAGE_DIR ?? "storage");   // private: never inside /public
/** Validates by CONTENT, not by filename or browser-supplied type. Returns an error message or null. */
export function checkEpub(b: Buffer): string | null {
  if (b.length > MAX_EPUB) return "EPUB must be 25 MB or smaller.";
  // EPUB spec: first zip entry is "mimetype", stored uncompressed, containing application/epub+zip.
  // Read the real local-header lengths: many packagers add extra fields, so fixed offsets would reject valid books.
  let ok = b.length >= 30 && b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 3, 4])) && b.readUInt16LE(8) === 0;
  if (ok) { const n = b.readUInt16LE(26), x = b.readUInt16LE(28), at = 30 + n + x;
    ok = b.subarray(30, 30 + n).toString() === "mimetype" && b.subarray(at, at + 20).toString() === "application/epub+zip"; }
  return ok ? null : "This is not a valid EPUB file.";
}
export function coverType(b: Buffer): "png" | "jpg" | null {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg"; return null;
}
export function checkCover(b: Buffer): string | null { return b.length > MAX_COVER ? "Cover must be 5 MB or smaller." : coverType(b) ? null : "Cover must be a PNG or JPEG image."; }
const KEY = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(epub|png|jpg)$/;   // the only shape of storage key we ever create or accept
const bucketOf = (rel: string) => (rel.endsWith(".epub") ? "ebooks" : "covers");
const ctypeOf = (rel: string) => (rel.endsWith(".epub") ? "application/epub+zip" : rel.endsWith(".png") ? "image/png" : "image/jpeg");
type Driver = { put(rel: string, b: Buffer): Promise<void>; get(rel: string): Promise<Buffer> };
const safe = (rel: string) => { const p = path.resolve(root(), rel); if (!p.startsWith(root() + path.sep)) throw new Error("bad path"); return p; };
const local: Driver = { async put(rel, b) { const p = safe(rel); await fs.mkdir(path.dirname(p), { recursive: true }); await fs.writeFile(p, b); }, async get(rel) { return fs.readFile(safe(rel)); } };
const cfg = () => { const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY; if (!u || !k) throw new Error("Supabase storage is not configured."); return { u: u.replace(/\/$/, ""), k }; };
/** Supabase Storage over its REST API with the server-only service-role key. Buckets are private with NO client policies: every read/write goes through our authorised server code.
 *  Request shapes follow Supabase's documented REST API but have only been tested against a local mock, never a real project. */
const supabase: Driver = {
  async put(rel, b) { const { u, k } = cfg(); const r = await fetch(`${u}/storage/v1/object/${bucketOf(rel)}/${rel}`, { method: "POST", headers: { authorization: `Bearer ${k}`, apikey: k, "content-type": ctypeOf(rel), "x-upsert": "false" }, body: new Uint8Array(b) }); if (!r.ok) throw new Error(`Storage upload failed (${r.status})`); },
  async get(rel) { const { u, k } = cfg(); const r = await fetch(`${u}/storage/v1/object/authenticated/${bucketOf(rel)}/${rel}`, { headers: { authorization: `Bearer ${k}`, apikey: k } }); if (!r.ok) throw new Error(`Storage download failed (${r.status})`); return Buffer.from(await r.arrayBuffer()); },
};
const driver = () => (process.env.STORAGE_DRIVER === "supabase" ? supabase : local);
/** Server picks the name; the client's filename is never used. Returns the key "<userId>/<uuid>.<ext>". */
export async function storeFile(uid: string, ext: "epub" | "png" | "jpg", b: Buffer) { const rel = `${uid}/${randomUUID()}.${ext}`; if (!KEY.test(rel)) throw new Error("bad key"); await driver().put(rel, b); return rel; }
export async function readStored(rel: string) { if (!KEY.test(rel)) throw new Error("bad path"); return driver().get(rel); }
