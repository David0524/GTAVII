/** The index of the first of these voice folders that is in the build (a dev server answers a missing file with its page: not JSON). */
export async function voiceIndex(base: string, dirs: readonly string[]): Promise<{ dir: string; index: any } | null> {
  for (const dir of dirs) try { const r = await fetch(`${base}${dir}manifest.json`); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) return { dir, index: await r.json() }; } catch { /* offline, or not there */ }
  return null;
}
