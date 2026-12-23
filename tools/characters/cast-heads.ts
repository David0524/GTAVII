/** The size of the head as drawn on each named cast member: the baked or pool head, scaled as Character fits it (fitHead: by the
 *  distance between the eyes), crown to chin, against the stature. Adults run 7 to 8 heads tall; 6.7 is the small end.
 *    npx tsx tools/characters/cast-heads.ts [--all] */
import fs from 'node:fs';
(globalThis as { fetch: unknown }).fetch = async (u: string) => (fs.existsSync(u) ? new Response(fs.readFileSync(u)) : new Response('', { status: 404 }));
const THREE = await import('three/webgpu'); THREE.TextureLoader.prototype.loadAsync = async function () { return new THREE.Texture(); } as never;
const { HeadLibrary, fitHead } = await import('../../src/characters/heads/rocketbox'), { castBuild } = await import('../../src/characters/cast'), { BodyModel } = await import('../../src/characters/body/BodyModel'), { formatReady } = await import('../../src/characters/format');
await formatReady();
const b = fs.readFileSync('public/characters/body.bin'), model = new BodyModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer);
const lib = await new HeadLibrary('public/characters/rb/').init(), used = new Set<string>(), own = lib.index.filter((h) => h.ownHair).map((h) => h.id);
/** bare: without cast.ts HEAD_SIZE, with `over` instead (to work that table out) */
export interface CastHead { id: string; head: string | null; heads: number; eyes: number; stature: number }
export async function castHeads(over: Record<string, number> = {}, bare = false): Promise<CastHead[]> {
  const out: CastHead[] = []; used.clear();
  for (const f of ['principals', 'secondary', 'side']) { let d = JSON.parse(fs.readFileSync(`src/characters/test/fixtures/cast_${f}.json`, 'utf8')); d = Array.isArray(d) ? d : d.characters;
    for (const e of d) {
      const app = castBuild(e).appearance, mine = lib.lead(`lead_cast_${e.id.replace(/^char\./, '')}`)?.id, id = mine ?? lib.pick(app, new Set([...used, ...own])) ?? lib.pick(app, new Set(own)) ?? lib.pick(app, new Set(own), true); if (id) used.add(id);
      const sh = model.evaluate({ ...app.body, stature: app.stature, ...(bare ? { head: over[e.id] ?? 1 } : {}) } as never); if (!id) { out.push({ id: e.id, head: null, heads: 0, eyes: 0, stature: app.stature }); continue; }
      const h = await lib.load(id), fit = fitHead(h, sh.joints), lm = h.meta.landmarks, ey = (lm.LEye[1] + lm.REye[1]) / 2, ez = (lm.LEye[2] + lm.REye[2]) / 2, cx = (lm.LEye[0] + lm.REye[0]) / 2; let top = -9, chin = 9;
      for (let v = 0; v < h.kind.length; v++) { if (h.kind[v]) continue; const x = h.pos[v * 3] - cx, y = h.pos[v * 3 + 1], z = h.pos[v * 3 + 2]; top = Math.max(top, y); if (Math.abs(x) < 0.012 && z > ez - 0.012 && y > ey - 0.17) chin = Math.min(chin, y); }
      out.push({ id: e.id, head: id, heads: sh.height / ((top - chin) * fit.s), eyes: fit.s, stature: app.stature });
    } }
  return out;
}
if (process.argv[1]?.endsWith('cast-heads.ts')) { const R = (await castHeads()).sort((a, c) => a.heads - c.heads); for (const r of R) if (process.argv.includes('--all') || r.heads < 6.9 || r.heads > 8.1) console.log(r.id.padEnd(26), (r.head ?? 'generated').padEnd(28), r.heads.toFixed(2), 'scale', r.eyes.toFixed(3), r.stature.toFixed(2)); console.log(R.length, 'cast'); }
