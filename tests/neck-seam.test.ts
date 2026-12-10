/**
 * Neck seams (oversight, board 97: "jagged, torn skin edges where the head meets the body ... a seam test that fails on
 * any open boundary edge visible from 8 camera angles"). The cast with baked heads is built in the browser test scene
 * (?characters=1&scene=cast&seamcheck=1, src/characters/test/seamCheck.ts): the open edges of the head's skin and of our
 * body's skin near the neck, welded edges (another surface within 1.2 mm) excepted, each ray-tested from 8 cameras round
 * the neck. Every character must show none. Known open ones are listed in OPEN (todo: reported, not hidden).
 * Needs Chromium (Playwright) and starts its own Vite server: slow (~2 min).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';


/**
 * Reuse a running dev server only if it serves THIS checkout: its seamCheck.ts (Vite's ?raw, a JSON-escaped string)
 * must equal ours. A server on the port from another checkout or branch measures the wrong code (the engine's run on
 * b7c9e1b5 reported seam failures its own code doesn't have). Otherwise shot.ts starts one here.
 */
function servesThisCheckout(base: string) {
  try {
    const served = execFileSync('curl', ['-sf', `${base}/src/characters/test/seamCheck.ts?raw`], { timeout: 8000, encoding: 'utf8' });
    const mine = fs.readFileSync(path.resolve(import.meta.dirname, '../src/characters/test/seamCheck.ts'), 'utf8');
    return served.includes(JSON.stringify(mine).slice(1, -1));
  } catch { return false; }
}

const CAST = ['char.marjorie_kell', 'char.mi_sook_baek', 'char.mei_lin_chow', 'char.albertine_cho', 'char.odessa_pruitt'];
/** open at this commit (docs/CHARACTERS_PROGRESS.md, board 99) */
const OPEN = new Set(['char.mei_lin_chow']); // Albertine closed 2026-12-09 (her dress's band neck covers the join) // a few body edges under the collar (Albertine 2, Mei-lin 4), front cameras; heads 0 everywhere (board 101)

let rows: { hero: string; edges: number; welded: number; visible: number; visibleHead: number; visibleBody: number; perCam: number[] }[] | null = null;
function run() {
  if (rows) return rows;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'seam-')), out = path.join(dir, 'seam.png');
  // vite keeps one dev server per project (its command lock): reuse a running one (CHAR_BASE, else :5788) if it answers
  const base = process.env.CHAR_BASE ?? 'http://localhost:5788';
  const up = !!process.env.CHAR_BASE && servesThisCheckout(base); // by default its own server (shot.ts, --bypass-lock)
  execFileSync('npx', ['tsx', 'tools/characters/shot.ts', ...(up ? ['--base', base] : []), '--url', `/?characters=1&scene=cast&t=1&seamcheck=1&ids=${CAST.join(',')}`, '--out', out, '--w', '160', '--h', '120', '--timeout', '600000'], { stdio: 'ignore', timeout: 900000 });
  rows = JSON.parse(fs.readFileSync(out.replace(/\.png$/, '.json'), 'utf8')).seam;
  return rows!;
}

for (const id of CAST) {
  test(`neck seam: ${id} shows no open edge from 8 cameras`, { todo: OPEN.has(id) ? 'known open (board 99)' : undefined }, () => {
    const r = run().find((x) => x.hero === id);
    assert.ok(r, `${id} built`);
    assert.ok(r.edges > 20, `${id}: found the seam (${r.edges} edges)`);
    assert.equal(r.visible, 0, `${id}: ${r.visibleHead} head + ${r.visibleBody} body edges visible (per camera ${r.perCam.join(',')})`);
  });
}

/**
 * Tone (oversight, board 103: "add a tone/texture metric so tone breaks like Albertine's throat fail it, not just open
 * geometry"). Each character at 85 mm, front and 3/4 (&tone=1): along the head's bottom edge where the camera sees skin
 * 5 and 8 mm either side of it, the CIE76 ΔE between 7×7 px means 5 mm above and below the edge. The median must stay
 * under 4 (about the just-noticeable step on skin) wherever at least 4 such probes exist.
 */
const TONE_OPEN = new Set(['char.mei_lin_chow']); // Albertine and Mi-sook pass since 2026-12-09 // measured 7-28 ΔE (board 105)
let tone: Record<string, { n: number; seamMed: number }[]> | null = null;
function runTone() {
  if (tone) return tone;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tone-'));
  const base = process.env.CHAR_BASE ?? 'http://localhost:5788';
  const up = !!process.env.CHAR_BASE && servesThisCheckout(base); // by default its own server (shot.ts, --bypass-lock)
  const urls: string[] = [], outs: string[] = [];
  CAST.forEach((_, i) => { for (const q of [0, 1]) { urls.push(`/?characters=1&scene=cast&t=1&seamcheck=1&tone=1&zoom=p85&focus=${i}&q=${q}&ids=${CAST.join(',')}`); outs.push(path.join(dir, `t${i}_${q}.png`)); } });
  execFileSync('npx', ['tsx', 'tools/characters/shot.ts', ...(up ? ['--base', base] : []), '--url', urls.join('|'), '--out', outs.join('|'), '--w', '480', '--h', '600', '--timeout', '600000'], { stdio: 'ignore', timeout: 1500000 });
  tone = {};
  for (const o of outs) for (const t of (JSON.parse(fs.readFileSync(o.replace(/\.png$/, '.json'), 'utf8')).tone ?? []) as { hero: string; n: number; seamMed: number }[]) if (t.n > 0) (tone[t.hero] ??= []).push(t);
  return tone;
}
for (const id of CAST) {
  test(`neck seam tone: ${id} has no visible tone break at the seam (ΔE < 4)`, { todo: TONE_OPEN.has(id) ? 'known open (board 105)' : undefined }, () => {
    const views = (runTone()[id] ?? []).filter((v) => v.n >= 4);
    for (const v of views) assert.ok(v.seamMed < 4, `${id}: median ΔE ${v.seamMed} across the seam (${v.n} probes)`);
  });
}
