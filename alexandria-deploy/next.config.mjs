/** - globalNotFound: unmatched URLs render their own <html lang="en"> (verified).
 *  - Content-Language header: fallback language signal for notFound() pages, whose raw HTML lacks lang because Next.js swaps in its own error shell. */
export default {
  experimental: { globalNotFound: true },
  async headers() { return [{ source: "/:path*", headers: [{ key: "Content-Language", value: "en" }] }]; },
};
