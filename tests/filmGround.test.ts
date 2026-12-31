import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { applyLayout, type Cutscene } from '../src/cinematics/schema';
import { filmGround, keysOf, onFilmGround } from '../src/shared/filmGround';
import { heightAt, setTerrainData, CURB_HEIGHT } from '../src/shared/terrain';
import { Simulation, SIM_DT } from '../src/sim';
import { VendorCarts } from '../src/engine/vendorCarts';
const bin = async (p: string) => { const b = fs.readFileSync(`public/data/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
setTerrainData(await bin('terrain.bin')); const ground = (x: number, z: number) => heightAt(x, z) + CURB_HEIGHT;
const read = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8')), films = fs.readdirSync('content/cutscenes/layout').filter((f) => f.endsWith('.layout.json')).map((f) => f.replace('.layout.json', '')).filter((f) => fs.existsSync(`content/cutscenes/${f}.json`)).map((f) => ({ id: f, scene: applyLayout(read(`content/cutscenes/${f}.json`), read(`content/cutscenes/layout/${f}.layout.json`)).scene as Cutscene }));
const level = (x: number, y: number, z: number, hi: number) => { const h = y - ground(x, z); return h > -1.2 && h < hi; };

test('every film names the street it needs: round its lens, round everybody who plays, and between them', () => {
  assert.ok(films.length > 20, `${films.length} films`); let street = 0;
  for (const { id, scene } of films) {
    const g = filmGround(scene, ground); if (g.discs.length) street++;
    for (const s of scene.shots) { if (s.screen) continue; const cast = keysOf(s).flat();
      for (const k of s.camera?.keys ?? []) { if (Math.hypot(...k.pos) < 1e-6 || !level(k.pos[0], k.pos[1], k.pos[2], 3.6)) continue; assert.ok(onFilmGround(g, k.pos[0], k.pos[2]), `${id} ${s.id}: the lens`);
        for (const c of cast) { const y = c.y ?? ground(c.x, c.z); if (!level(c.x, y, c.z, 2) || Math.hypot(c.x - k.pos[0], c.z - k.pos[2]) > 45) continue; for (let t = 0; t <= 1; t += 0.1) assert.ok(onFilmGround(g, k.pos[0] + (c.x - k.pos[0]) * t, k.pos[2] + (c.z - k.pos[2]) * t), `${id} ${s.id}: between the lens and the cast`); } }
      for (const c of cast) if (level(c.x, c.y ?? ground(c.x, c.z), c.z, 2)) assert.ok(onFilmGround(g, c.x, c.z), `${id} ${s.id}: who plays`); }
  }
  assert.ok(street >= 10, `${street} films with a street`);
});
test('a room on the eleventh floor or under the street needs none of the street over or below it', () => {
  const shot = (y: number) => ({ shots: [{ id: 's1', camera: { keys: [{ t: 0, pos: [0, y + 1.6, 0], look: [0, y + 1.5, 4] }] }, actors: { a: { keys: [{ t: 0, x: 0, y, z: 4 }] } } }] }) as unknown as Cutscene;
  for (const y of [40, -7]) { const g = filmGround(shot(y), () => 0); assert.equal(g.discs.length + g.lines.length, 0, `${y}`); } assert.ok(filmGround(shot(0), () => 0).discs.length);
  const crane = filmGround({ shots: [{ id: 's1', camera: { keys: [{ t: 0, pos: [0, 21.5, 0], look: [0, 1.5, 40] }] }, actors: { a: { keys: [{ t: 0, x: 0, y: 0, z: 40 }] } } }] } as unknown as Cutscene, () => 0); assert.ok(!onFilmGround(crane, 0, 20), 'far over the street'); assert.ok(onFilmGround(crane, 0, 37));
});
test('while a film runs no cart, seller or line stands on its ground, in any film; they are not put back before the player\'s eyes', async () => {
  const sim = new Simulation({ seed: 1974, maxVehicles: 4, maxPeds: 160, fetchBinary: bin } as never); await sim.load(); sim.setClock(18 * 60);
  type V = { id: string; kind: string; cartX: number; cartZ: number; pedId: number }; const S = sim as unknown as { vendorViews: V[]; core: { view: unknown; pedById: Map<number, { x: number; z: number }> }; setFilm(g: unknown): void; vendors: { filmed: Set<number> } };
  // the worst day: a hot dog man on every spot there is, at any hour
  const W = S.vendors as unknown as { kindFor(i: number): string; trading(): boolean }; W.kindFor = () => 'hot_dog'; W.trading = () => true;
  let had = 0; const run = (at: { x: number; z: number }, s: number) => { for (let t = 0; t < s; t += SIM_DT) sim.update(SIM_DT, at); };
  const on = (g: ReturnType<typeof filmGround>) => S.vendorViews.filter((v) => v.kind !== 'newsstand' && onFilmGround(g, v.cartX, v.cartZ, 0.3));
  for (const { id, scene } of films) {
    const g = filmGround(scene, ground), d = g.discs[0]; if (!d) continue; const at = { x: d.x, z: d.z }; run(at, 1.5); const before = on(g).length; had += before;
    S.setFilm(g); assert.deepEqual(on(g).map((v) => v.id), [], `${id}: at once`); run(at, 1.5); assert.deepEqual(on(g).map((v) => v.id), [], `${id}: while it runs`);
    // he stands where the film was and sees all round: nobody comes back
    S.core.view = { x: at.x, z: at.z, dx: 0, dz: 1, cosHalf: -2, fade: 200 }; S.setFilm(null); run(at, 1.5); assert.deepEqual(on(g).filter((v) => Math.hypot(v.cartX - at.x, v.cartZ - at.z) < 55).map((v) => v.id), [], `${id}: in sight`); S.core.view = null;
  }
  assert.ok(had > 0, 'no film had a cart on its ground: this proves nothing');
});
test('the carts\' bodies and what fell off them go at once, the kiosk stays', () => {
  const view = (id: string, x: number, prop: string) => ({ id, prop, cartX: x, cartZ: 0, cartYaw: 0, open: true, umbrella: true, variant: 0, state: 'open' }), views = [view('a', 1, 'cart_hot_dog'), view('b', 30, 'cart_pretzel'), view('k', 2, 'stand_news')]; let synced: string[] = [], swept = 0;
  const c = new VendorCarts({ on: () => () => true, sync: (v: { id: string }[]) => { synced = v.map((q) => q.id); }, update() {}, dispose() {}, right() {}, shove() {}, sweep: () => { swept++; } } as never, { vendorViews: views, vendorCartMoved: () => true, on: () => 0 } as never, { reach: 100, ground: () => true, game: () => null });
  const g = { discs: [{ x: 0, z: 0, r: 4 }], lines: [] }; for (let i = 0; i < 3; i++) c.sync({ x: 0, z: 0 }); assert.deepEqual(synced, ['a', 'b', 'k']); c.film(g); c.sync({ x: 0, z: 0 }); assert.deepEqual(synced, ['b', 'k']); assert.equal(swept, 1); c.film(null); c.sync({ x: 0, z: 0 }); assert.ok(synced.includes('a'));
});
