/** Payment-fee economics, in integer pence. ESTIMATES for planning only: rates are Stripe UK list prices as published in third-party 2026 sources and MUST be re-checked at stripe.com/gb/pricing before launch.
 *  The commission formula deliberately mirrors the database's commission_for() (half-up); scripts/fees.test.ts cross-checks them. */
export type FeeConfig = { pctBps: number; fixedPence: number };
export const UK_STANDARD: FeeConfig = { pctBps: 150, fixedPence: 20 }, UK_PREMIUM: FeeConfig = { pctBps: 190, fixedPence: 20 }, EEA: FeeConfig = { pctBps: 250, fixedPence: 20 }, INTERNATIONAL: FeeConfig = { pctBps: 325, fixedPence: 20 };
export const commission = (price: number, bps: number) => Math.floor((price * bps + 5000) / 10000);
export const processingFee = (price: number, c: FeeConfig) => (price <= 0 ? 0 : Math.floor((price * c.pctBps + 5000) / 10000) + c.fixedPence);
export type Model = "platform_bears_fee" | "author_bears_fee";
/** platform_bears_fee: author gets price - commission; the platform pays the card fee out of its commission (can go negative).
 *  author_bears_fee: platform keeps its commission; the card fee is deducted from the author's share. */
export function breakdown(price: number, bps: number, c: FeeConfig, model: Model) {
  const com = commission(price, bps), fee = processingFee(price, c);
  const authorNet = model === "platform_bears_fee" ? price - com : price - com - fee, platformNet = model === "platform_bears_fee" ? com - fee : com;
  return { price, commission: com, processingFee: fee, authorNet, platformNet };
}
/** Lowest price from which the platform never loses money on the card fee at ANY higher price (penny rounding makes net profit non-monotonic, so "first price that breaks even" would be misleading). */
export function breakEvenPrice(bps: number, c: FeeConfig) { let lastLoss = 0; for (let p = 1; p <= 100000; p++) if (breakdown(p, bps, c, "platform_bears_fee").platformNet < 0) lastLoss = p; return lastLoss + 1; }
