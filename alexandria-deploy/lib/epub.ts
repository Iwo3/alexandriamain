import { unzipSync, strFromU8 } from "fflate";
export const MAX_UNZIPPED = 200 * 1024 * 1024;   // total declared size of all entries
export type Epub = { files: Record<string, Uint8Array>; spine: string[] };
const attr = (tag: string, n: string) => new RegExp(`\\b${n}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];
const dirname = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/") + 1) : "");
function resolve(base: string, href: string) {
  const out: string[] = []; let h = href.split("#")[0]; try { h = decodeURIComponent(h); } catch { /* keep raw */ }
  for (const s of (base + h).split("/")) { if (s === "..") out.pop(); else if (s && s !== ".") out.push(s); } return out.join("/");
}
/** Parses structure only. Throws on anything malformed or oversized. Paths are only ever looked up inside the zip, never on disk. */
export function parseEpub(buf: Buffer): Epub {
  const u8 = new Uint8Array(buf); let total = 0;
  unzipSync(u8, { filter: f => { total += f.originalSize; return false; } });          // pass 1: sum declared sizes, decompress nothing
  if (total > MAX_UNZIPPED) throw new Error("EPUB expands to too much data.");
  const files = unzipSync(u8);
  const container = files["META-INF/container.xml"]; if (!container) throw new Error("missing container.xml");
  const opfPath = attr(/<rootfile\b[^>]*>/i.exec(strFromU8(container))?.[0] ?? "", "full-path");
  if (!opfPath || !files[opfPath]) throw new Error("missing package document");
  const opf = strFromU8(files[opfPath]), base = dirname(opfPath), manifest: Record<string, string> = {}, navIds = new Set<string>();
  for (const m of opf.matchAll(/<item\b[^>]*>/gi)) { const id = attr(m[0], "id"), href = attr(m[0], "href"); if (id && href) { manifest[id] = resolve(base, href); if (/\bnav\b/.test(attr(m[0], "properties") ?? "")) navIds.add(id); } }
  const refs = [...opf.matchAll(/<itemref\b[^>]*>/gi)].map(m => attr(m[0], "idref") ?? "");
  const pick = (skipNav: boolean) => refs.filter(r => !(skipNav && navIds.has(r))).map(r => manifest[r]).filter(p => p && files[p]);
  let spine = pick(true); if (!spine.length) spine = pick(false);   // the reader has its own chapter list, so skip the EPUB3 nav page
  if (!spine.length) throw new Error("no readable chapters");
  return { files, spine };
}
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif" };
export const clampSize = (n: number) => (Number.isFinite(n) ? Math.min(200, Math.max(80, Math.round(n))) : 100);
export function chapterTitles(e: Epub) {
  return e.spine.map((p, i) => { const m = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i.exec(strFromU8(e.files[p])); const t = m?.[1].replace(/<[^>]+>/g, "").trim().slice(0, 60); return t || `Section ${i + 1}`; });
}
/** Returns a complete HTML document. Defence in depth: scripts/handlers are stripped here AND the route serves it under a sandbox CSP. */
export function chapterHtml(e: Epub, i: number, size: number): string {
  const path = e.spine[i]; let h = strFromU8(e.files[path]); const body = /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(h); h = body ? body[1] : h;
  const bad = "script|style|iframe|object|embed|link|form|meta|base";
  h = h.replace(new RegExp(`<(${bad})\\b[\\s\\S]*?(</\\1>|/>)`, "gi"), "").replace(new RegExp(`<(${bad})\\b[^>]*>`, "gi"), "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "").replace(/javascript:/gi, "");
  h = h.replace(/<(a|span|div|p|em|strong|i|b|td|th|tr|li|ul|ol|section|h[1-6])\b([^>]*?)\s*\/>/gi, "<$1$2></$1>");   // self-closing non-void tags break HTML parsing
  let budget = 8 * 1024 * 1024;
  h = h.replace(/<(img|image)\b[^>]*>/gi, tag => {            // inline internal images as data: URIs; drop everything else (no external requests)
    const src = attr(tag, "src") ?? attr(tag, "xlink:href"); const ext = src?.split(".").pop()?.toLowerCase() ?? "";
    const f = src && !/^[a-z][a-z0-9+.-]*:/i.test(src) ? e.files[resolve(dirname(path), src)] : undefined;
    if (!f || !MIME[ext] || f.length > budget) return ""; budget -= f.length;
    return `<img alt="${(attr(tag, "alt") ?? "").replace(/[<>"&]/g, "")}" src="data:${MIME[ext]};base64,${Buffer.from(f).toString("base64")}">`;
  });
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:${clampSize(size)}%/1.7 Georgia,'Times New Roman',serif;max-width:36rem;margin:0 auto;padding:1.5rem 1.25rem 3rem;color:#1d1b18;background:#fbf9f4}img{max-width:100%;height:auto}h1,h2,h3{line-height:1.2}</style><body>${h}`;
}
