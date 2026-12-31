import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import * as THREE from 'three';
import { buildStreetLights, farBowlGeometry, glareScale } from '../src/world/StreetLights'; import { SQUARE_LAMPS, squareLamp } from '../src/world/streets/squareLamp'; import { Kit } from '../src/world/exteriors/kit'; import { CURB_HEIGHT, heightAt } from '../src/shared/terrain';

/** the picture's height and width at a tenth of the distance is enough to see 5 cm: this many meters aside at most */
const NEAR = 0.05, middle = (p: ArrayLike<number>) => new THREE.Box3().setFromArray(p as never).getCenter(new THREE.Vector3());
test('every street lamp in the city, however it is turned: its glare is centered on its lens', () => {
  const streets = JSON.parse(fs.readFileSync('public/data/streets.json', 'utf8')), g = buildStreetLights(streets), glare = g.getObjectByName('streetLights:glare') as THREE.InstancedMesh, bowls = g.getObjectByName('streetLights:bowls') as THREE.InstancedMesh;
  const at = (glare.geometry.attributes.glarePos as THREE.BufferAttribute).array, n = bowls.count, lens = middle(farBowlGeometry().attributes.position.array), m = new THREE.Matrix4(), q = new THREE.Vector3(), turns = new Set<string>(); let worst = 0;
  for (let i = 0; i < n; i++) { bowls.getMatrixAt(i, m); q.copy(lens).applyMatrix4(m); worst = Math.max(worst, Math.hypot(at[i * 3] - q.x, at[i * 3 + 1] - q.y, at[i * 3 + 2] - q.z)); turns.add(Math.atan2(m.elements[8], m.elements[0]).toFixed(1)); }
  assert.ok(n > 1900 && turns.size > 8, `${n} lamps, ${turns.size} turns`); assert.ok(worst < NEAR, `${worst.toFixed(3)} m beside its lens`);
  // the two-arm posts, whose lenses are built elsewhere
  const pair = SQUARE_LAMPS.flatMap((l) => { const k = new Kit(); squareLamp(k, l, () => 0, true); const p = k.finish().globe!.position, y = heightAt(l.x, l.z) + CURB_HEIGHT; return [-1, 1].map((s) => { const mine: number[] = []; for (let i = 0; i < p.length; i += 3) if (Math.sign(p[i] - l.x) === s) mine.push(p[i], p[i + 1] + y, p[i + 2]); return middle(mine); }); });
  assert.equal(glare.count, n + pair.length); pair.forEach((p, i) => { const j = (n + i) * 3, d = Math.hypot(at[j] - p.x, at[j + 1] - p.y, at[j + 2] - p.z); assert.ok(d < NEAR, `two-arm lamp ${i}: ${d.toFixed(3)} m`); });
});
test('drawn a little nearer than its lamp, the glare stays on the line from the eye through the lens', () => {
  for (const depth of [2, 5, 10, 40, 200]) for (const aside of [-0.8, 0, 0.3, 0.8]) { const k = glareScale(depth), x = aside * depth; assert.ok(Math.abs((x * k) / (depth * k) - x / depth) * depth < 1e-6); assert.ok(k > 0 && k < 1 && Math.abs(depth * (1 - k) - 0.5) < 1e-6); }
  const code = fs.readFileSync('src/world/StreetLights.ts', 'utf8'), line = code.split('\n').find((l) => l.includes('glareMat.vertexNode'))!; // the shader itself does not run here: it has to scale all three alike
  assert.match(line, /\.mul\(near\), view\.z\.mul\(near\), 1\)/); assert.ok(!/view\.z\.add/.test(code));
});
