/**
 * Where are the walls? Casts horizontal rays through the game's static colliders along lines of constant z (or x) and
 * prints every surface crossed, so a cutscene mark can be put on the sidewalk and a camera in the street, not inside a
 * building. Loads the real game (the colliders are the city's), so it takes a minute or two under SwiftShader.
 *   npx tsx tools/ui/facadeProbe.ts z <x0> <x1> <z...>      e.g. z -300 -220 -680 -682.5 -685
 *   npx tsx tools/ui/facadeProbe.ts x <z0> <z1> <x...>
 *   [--y 1.6] ray height above the ground
 */
import { chromium } from 'playwright';
import { withServer } from './shots';

const args = process.argv.slice(2);
const yi = args.indexOf('--y'); const Y = yi >= 0 ? Number(args.splice(yi, 2)[1]) : 1.6;
const [axis, a0s, a1s, ...lines] = args;
const a0 = Number(a0s), a1 = Number(a1s), ls = lines.map(Number);
if (!['x', 'z'].includes(axis) || !ls.length) { console.log('usage: facadeProbe.ts z <x0> <x1> <z...> | x <z0> <z1> <x...> [--y 1.6]'); process.exit(1); }

await withServer(async (base) => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const mid = (a0 + a1) / 2, l0 = ls[0];
  const [cx, cz] = axis === 'z' ? [mid, l0] : [l0, mid];
  await p.goto(`${base}/?title=0&quality=low&cam=${cx},4,${cz},0,0`);
  await p.waitForFunction(() => (window as any).__T74?.physics, null, { timeout: 600_000 });
  // the city's colliders stream around the player: put them on the line and let it load
  await p.evaluate(`window.__T74.player.teleport(${cx}, 2, ${cz}, 0)`);
  await p.waitForTimeout(12000);
  // a plain string: tsx's keepNames helpers (__name) don't exist in the page. Rays go through the rendered meshes (what a
  // camera sees), not physics: the city's colliders are coarser than its facades.
  const out = (await p.evaluate(`(() => {
    const A = ${JSON.stringify({ axis, a0, a1, ls, Y })};
    const T = window.__T74, THREE = T.THREE, rc = new THREE.Raycaster(), ph = T.physics;
    const ground = (x, z) => { const d = ph.ray(x, 200, z, 0, -1, 0, 400); return d === null ? 0 : 200 - d; };
    const meshes = []; T.scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && o.visible && !o.isSkinnedMesh) meshes.push(o); });
    const res = [];
    for (const l of A.ls) {
      const x0 = A.axis === 'z' ? A.a0 : l, z0 = A.axis === 'z' ? l : A.a0, y = ground(x0, z0) + A.Y;
      const dir = A.axis === 'z' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
      rc.set(new THREE.Vector3(x0, y, z0), dir); rc.far = A.a1 - A.a0;
      const hits = rc.intersectObjects(meshes, false).map((h) => +((A.axis === 'z' ? h.point.x : h.point.z)).toFixed(2));
      const faces = []; for (const h of hits) if (!faces.length || Math.abs(h - faces[faces.length - 1]) > 0.4) faces.push(h);
      res.push({ line: l, faces });
    }
    return res;
  })()`)) as { line: number; faces: number[] }[];
  for (const r of out) console.log(`${axis === 'z' ? 'z' : 'x'} = ${r.line}: surfaces at ${axis === 'z' ? 'x' : 'z'} ${r.faces.join(', ') || '(none)'}`);
  await b.close();
});
