/**
 * No-repeat shuffle bags for barks (narrative's request, BARK_PASS.md): a uniform pick repeats the busiest context's
 * line within 10 minutes 50-75% of the time even with 12 lines; a bag deals every line once before any repeats, and
 * a reshuffle keeps the most recently heard half of the lines for the back half of the next cycle. One bag per (pool, context, emotion filter), kept
 * across pool fetches; rebuilt if the pool's line set changes.
 */
export interface Rand { next(): number }
export class ShuffleBags {
  private bags = new Map<string, { sig: string; order: number[]; pos: number; last: number }>();
  /** Index of the next line among `n` candidates (identified by `sig`, e.g. their texts joined). */
  draw(key: string, n: number, sig: string, rng: Rand): number {
    if (n <= 1) return 0;
    const b = this.bag(key, n, sig, rng); const i = b.order[b.pos++]; b.last = i; return i;
  }
  /** The next `k` draws without taking them (voice banks: lines worth caching while their bank is loaded anyway). A
   *  reshuffle a peek needs happens now and is kept, so what was peeked is what gets dealt. Never spans two cycles. */
  peek(key: string, n: number, sig: string, rng: Rand, k: number): number[] {
    if (n <= 1) return n ? [0] : [];
    const b = this.bag(key, n, sig, rng); return b.order.slice(b.pos, b.pos + k);
  }
  private bag(key: string, n: number, sig: string, rng: Rand) {
    let b = this.bags.get(key);
    if (!b || b.sig !== sig) { b = { sig, order: [], pos: 0, last: -1 }; this.bags.set(key, b); }
    if (b.pos >= b.order.length) {
      // Reshuffle so the lines heard most recently (the last half of the old cycle) go to the back half of the new one:
      // still random, but nothing comes back sooner than about n/2 draws after it played.
      const shuffle = (a: number[]) => { for (let i = a.length - 1; i > 0; i--) { const j = (rng.next() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const recent = new Set(b.order.length === n ? b.order.slice(n - (n >> 1)) : b.last >= 0 ? [b.last] : []);
      const all = Array.from({ length: n }, (_, i) => i);
      b.order = [...shuffle(all.filter((i) => !recent.has(i))), ...shuffle(all.filter((i) => recent.has(i)))];
      b.pos = 0;
    }
    return b;
  }
}
