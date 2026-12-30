/**
 * Stale-bundle guard for the interiors capture rigs (oversight, 17 Dec: exteriors' boards ran a dist/ built hours before the
 * sha under test). capture.ts and perfab.ts serve `vite preview` of dist/; this refuses to run if any file under src/ or
 * public/data/interiors is newer than dist/index.html, and returns a caption line: build time, HEAD sha, dirty flag.
 * --allow-stale overrides (prints a warning in the caption).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function newest(dir: string): { t: number; f: string } {
  let best = { t: 0, f: '' };
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const n = newest(p); if (n.t > best.t) best = n; } else { const t = fs.statSync(p).mtimeMs; if (t > best.t) best = { t, f: p }; }
  }
  return best;
}

export function distCaption(root: string, allowStale = process.argv.includes('--allow-stale')): string {
  const idx = path.join(root, 'dist/index.html');
  if (!fs.existsSync(idx)) throw new Error('dist/ missing: run `npm run build` first');
  const built = fs.statSync(idx).mtimeMs;
  const src = [newest(path.join(root, 'src')), newest(path.join(root, 'public/data/interiors'))].sort((a, b) => b.t - a.t)[0];
  const sha = execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { cwd: root }).toString().trim();
  const dirty = execFileSync('git', ['status', '--porcelain', '--', 'src', 'public/data/interiors'], { cwd: root }).toString().trim() ? '+dirty' : '';
  const stale = src.t > built;
  if (stale && !allowStale) throw new Error(`dist/ is stale: built ${new Date(built).toISOString()}, but ${path.relative(root, src.f)} changed ${new Date(src.t).toISOString()}. Run \`npm run build\` (or pass --allow-stale).`);
  return `build ${new Date(built).toISOString().slice(0, 16)}Z  tree ${sha}${dirty}${stale ? '  STALE BUNDLE' : ''}`;
}
