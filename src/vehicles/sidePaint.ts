import { heroWorker } from './assets';
import type { SideKind } from './gen/fleetSide';

/**
 * Truck sides painted in the vehicle worker before the truck is built: 1536 x 644 of sheets, rivets and lettering was
 * 7 ms to paint and 10 to copy on the main thread, twice a truck. The worker hands over a finished picture.
 */
const BASE = import.meta.env?.BASE_URL ?? '/';
const done = new Map<string, ImageBitmap | null>(), asked = new Set<string>(); // null: it failed, paint here
const KEEP = 3;
const keyOf = (kind: SideKind, seed: number, dark: boolean) => `S|${kind}|${seed}|${dark ? 1 : 0}`;
let wired = false;
/** True once the side is there, or can only be painted here; the first call asks for it. */
export function sideReady(kind: SideKind, seed: number, dark: boolean): boolean {
  const key = keyOf(kind, seed, dark);
  if (done.has(key)) return true;
  if (typeof OffscreenCanvas === 'undefined' || typeof document === 'undefined') return true;
  const w = heroWorker(); if (!w) return true;
  if (!wired) {
    wired = true;
    w.addEventListener('message', (e: MessageEvent<{ key: string; side?: ImageBitmap; error?: string }>) => {
      const { key: k, side } = e.data; if (!k.startsWith('S|')) return;
      asked.delete(k); done.set(k, side ?? null);
      while (done.size > KEEP) { const [old, im] = done.entries().next().value!; im?.close(); done.delete(old); } // never fetched: its car left
    });
  }
  if (!asked.has(key)) { asked.add(key); w.postMessage({ key, side: { kind, seed, dark, fonts: new URL(`${BASE}fonts/`, document.baseURI).href } }); }
  return false;
}
/** The painted side, handed over for good; null: paint it here. */
export function takeSide(kind: SideKind, seed: number, dark: boolean): ImageBitmap | null {
  const key = keyOf(kind, seed, dark), im = done.get(key) ?? null; done.delete(key); return im;
}
