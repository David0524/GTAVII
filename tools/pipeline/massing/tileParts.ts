/** A city tile taken apart into its sections and put together again, byte for byte (format: src/shared/chunkFormat.ts). */
export type Parts = Map<string, Buffer>;
/** the head (12 bytes) under '' and each section's payload under its tag, in the file's order */
export function parts(b: Buffer): Parts { const m: Parts = new Map([['', b.subarray(0, 12)]]); for (let o = 12; o < b.length;) { const n = b.readUInt32LE(o + 4); m.set(b.toString('latin1', o, o + 4), b.subarray(o + 8, o + 8 + n)); o += 8 + n; } return m; }
export function join(m: Parts): Buffer { const out: Buffer[] = [m.get('')!]; for (const [t, p] of m) if (t) { const h = Buffer.alloc(8); h.write(t, 0, 'latin1'); h.writeUInt32LE(p.length, 4); out.push(h, p); } return Buffer.concat(out); }
