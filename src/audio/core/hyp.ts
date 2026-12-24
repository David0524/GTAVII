// Allocation-free distances for per-frame code. V8 does not inline Math.hypot (measured in Node 22 TurboFan: ~80 B
// of boxed doubles per call, 0 B for this form), and at the Maglev tier the boxed result is a heap allocation too.
// The overflow guard Math.hypot buys is irrelevant at city scale.
export function hyp(a: number, b: number): number { return Math.sqrt(a * a + b * b); }
export function hyp3(a: number, b: number, c: number): number { return Math.sqrt(a * a + b * b + c * c); }
