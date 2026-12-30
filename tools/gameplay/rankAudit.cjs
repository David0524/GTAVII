#!/usr/bin/env node
/**
 * Level audit of a drivable strip: is there a way out a real player could also miss? (oversight 2026-12-17, after the
 * M3 cab-rank exit beat the bot in dr10-dr19). Loads a built checkout on foot at the strip (?at=, sim=0: no moving
 * traffic), then reports:
 *   - every physics collider whose origin lies in the box, with shape type, size, pose and parent body type;
 *   - an occupancy grid at bumper (0.35 m) and bonnet (0.9 m) height above the local ground, from the physics world,
 *     next to the height of the VISIBLE geometry at the same cell (three.js raycast down): a cell that is solid in
 *     physics but has nothing visible above 0.3 m is an invisible collider;
 *   - per z row, the widest clear x run at bumper height (the drivable width);
 *   - parked cars (Driving's parked list) in the box;
 *   - a top-down screenshot with physics-solid cells drawn red and invisible-solid cells magenta.
 *
 *   node tools/gameplay/rankAudit.cjs <built checkout> <out dir> [x0,x1,z0,z1] [step]
 * Default box: the Penn Station cab rank strip, x -630..-580, z -760..-670, step 1 m.
 */
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');

const [W, OUT, BOX = '-630,-580,-760,-670', STEP = '1'] = process.argv.slice(2);
if (!W || !OUT) { console.error('usage: rankAudit.cjs <built checkout> <out dir> [x0,x1,z0,z1] [step]'); process.exit(2); }
const [x0, x1, z0, z1] = BOX.split(',').map(Number), step = Number(STEP);
fs.mkdirSync(OUT, { recursive: true });
const PORT = 4700 + Math.floor(Math.random() * 200);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: W, stdio: 'ignore', detached: true });
  let browser;
  try {
    for (let k = 0; k < 120; k++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch {} await sleep(500); }
    browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    await p.goto(`http://localhost:${PORT}/?webgl=1&quality=low&dpr=0.5&seed=1974&sim=0&at=${cx},${cz},0`, { timeout: 180000 });
    await p.waitForFunction(() => window.__T74 && window.__T74.player && window.__T74.player.active, null, { timeout: 900000, polling: 2000 });
    // let the strip's chunks, props and parked cars stream in around the player
    await Promise.race([p.evaluate(() => window.__T74.whenIdle()), sleep(120000)]);
    await sleep(5000);
    const res = await p.evaluate(async ([x0, x1, z0, z1, step]) => {
      const T = window.__T74, W = T.physics.world, R = T.RAPIER, THREE = T.THREE;
      const SHAPES = Object.fromEntries(Object.entries(R.ShapeType ?? {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [v, k]));
      const BODY = Object.fromEntries(Object.entries(R.RigidBodyType ?? {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [v, k]));
      const inBox = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
      // 1. colliders by origin
      const cols = [];
      W.forEachCollider((c) => {
        const t = c.translation(); if (!inBox(t.x, t.z)) return;
        const st = c.shapeType?.() ?? c.shape?.type, r = c.rotation(), body = c.parent?.();
        const o = { handle: c.handle, shape: SHAPES[st] ?? st, x: +t.x.toFixed(2), y: +t.y.toFixed(2), z: +t.z.toFixed(2), yaw: +(2 * Math.atan2(r.y, r.w)).toFixed(2), sensor: c.isSensor?.() ?? false, body: body ? (BODY[body.bodyType?.()] ?? body.bodyType?.()) : null };
        try { const he = c.halfExtents?.(); if (he) o.half = [+he.x.toFixed(2), +he.y.toFixed(2), +he.z.toFixed(2)]; } catch {}
        try { const rad = c.radius?.(); if (rad) o.radius = +rad.toFixed(2); } catch {}
        try { const hh = c.halfHeight?.(); if (hh) o.halfHeight = +hh.toFixed(2); } catch {}
        try { const u = body?.userData; if (u) o.tag = typeof u === 'object' ? (u.name ?? u.kind ?? u.id ?? JSON.stringify(u).slice(0, 60)) : String(u); } catch {}
        cols.push(o);
      });
      // 2. ground and occupancy per cell (physics), visible top per cell (render meshes)
      const down = (x, z) => { const h = W.castRay(new R.Ray({ x, y: 30, z }, { x: 0, y: -1, z: 0 }), 60, true); return h ? 30 - (h.timeOfImpact ?? h.toi) : null; };
      const solidAt = (x, y, z) => { let hit = false; W.intersectionsWithPoint({ x, y, z }, (c) => { if (!c.isSensor?.()) { hit = true; return false; } return true; }); return hit; };
      const meshes = []; const sph = new THREE.Sphere(), boxC = new THREE.Vector3(cx(), 0, cz()), rad = Math.hypot(x1 - x0, z1 - z0) / 2 + 5;
      function cx() { return (x0 + x1) / 2; } function cz() { return (z0 + z1) / 2; }
      T.scene.updateMatrixWorld(true);
      // every visible mesh, instanced and batched included: rank2 filtered by the geometry's bounding sphere, which leaves out
      // instanced/batched buildings (their instances spread far past one geometry), and found no visible hit at all
      T.scene.traverse((o) => { if (!o.isMesh || !o.geometry) return; let v = true; for (let q = o; q; q = q.parent) if (!q.visible) { v = false; break; } if (!v || o.name === 'rankAudit') return;
        if (o.isInstancedMesh || o.isBatchedMesh) { try { o.computeBoundingSphere(); } catch {} meshes.push(o); return; }
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); sph.center.y = 0; if (sph.center.distanceTo(boxC) <= rad + 40 + sph.radius) meshes.push(o); });
      const rc = new THREE.Raycaster(); rc.far = 60;
      const visTop = (x, z, ground) => { rc.set(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0)); const hits = rc.intersectObjects(meshes, false); for (const h of hits) { const y = h.point.y - (ground ?? 0); if (y > 0.05 && y < 6) return +y.toFixed(2); } return 0; };
      // horizontal scans from the centreline (the cab's path) out to each side, at bumper and bonnet height: the first physics
      // hit (and which collider) against the first visible-mesh hit on the same ray. A physics hit well short of anything
      // visible is an invisible or oversized collider. (Point containment misses open trimesh facades: rank1 found 0 cells.)
      const midX = (x0 + x1) / 2, reach = (x1 - x0) / 2 + 20;
      const physHit = (ox, oy, oz, dx) => { let best = null; const h = W.castRayAndGetNormal(new R.Ray({ x: ox, y: oy, z: oz }, { x: dx, y: 0, z: 0 }), reach, true, undefined, undefined, undefined, undefined, (c) => !c.isSensor?.() && c.parent?.()?.bodyType?.() !== 2 /* not the kinematic player */);
        if (h) { const c = h.collider, t = c.translation(), st = c.shapeType?.() ?? c.shape?.type; best = { d: +(h.timeOfImpact ?? h.toi).toFixed(2), shape: SHAPES[st] ?? st, origin: [+t.x.toFixed(1), +t.y.toFixed(1), +t.z.toFixed(1)], handle: c.handle }; try { const he = c.halfExtents?.(); if (he) best.half = [+he.x.toFixed(2), +he.y.toFixed(2), +he.z.toFixed(2)]; } catch {} } return best; };
      // finite hits only (rank3: some intersections came back with a NaN distance, which JSON turned into null)
      const nanFrom = {};
      const visHit = (ox, oy, oz, dx) => { rc.set(new THREE.Vector3(ox, oy, oz), new THREE.Vector3(dx, 0, 0)); rc.far = reach; let hs = []; try { hs = rc.intersectObjects(meshes, false); } catch (e) { nanFrom.error = String(e).slice(0, 120); }
        for (const h of hs) if (!Number.isFinite(h.distance)) { const k = `${h.object.isBatchedMesh ? 'batched' : h.object.isInstancedMesh ? 'instanced' : 'mesh'}:${(h.object.name || h.object.parent?.name || '?').slice(0, 30)}`; nanFrom[k] = (nanFrom[k] ?? 0) + 1; }
        const f = hs.filter((h) => Number.isFinite(h.distance) && h.distance > 0.05); return f.length ? { d: +f[0].distance.toFixed(2), mesh: (f[0].object.name || f[0].object.parent?.name || '').slice(0, 40) } : null; };
      const rows = [], invisible = [], solidCells = [];
      for (let z = z0; z <= z1; z += step) {
        const g = down(midX, z) ?? 0, row = { z, ground: +g.toFixed(2) };
        for (const [hn, hy] of [['bumper', 0.35], ['bonnet', 0.9]]) {
          const L = physHit(midX, g + hy, z, -1), Rr = physHit(midX, g + hy, z, 1), Lv = visHit(midX, g + hy, z, -1), Rv = visHit(midX, g + hy, z, 1);
          row[hn] = { left: L ? +(midX - L.d).toFixed(2) : null, right: Rr ? +(midX + Rr.d).toFixed(2) : null, width: L && Rr ? +(L.d + Rr.d).toFixed(2) : null, leftVis: Lv ? +(midX - Lv.d).toFixed(2) : null, rightVis: Rv ? +(midX + Rv.d).toFixed(2) : null, leftCol: L, rightCol: Rr };
          for (const [side, ph, vi] of [['left', L, Lv], ['right', Rr, Rv]]) if (ph && (!vi || vi.d - ph.d > 0.3)) invisible.push({ z, height: hn, side, physAt: +(midX + (side === 'left' ? -ph.d : ph.d)).toFixed(2), visibleAt: vi ? +(midX + (side === 'left' ? -vi.d : vi.d)).toFixed(2) : null, gap: vi ? +(vi.d - ph.d).toFixed(2) : null, collider: ph, mesh: vi?.mesh ?? null });
          if (L) solidCells.push([midX - L.d, z, g]); if (Rr) solidCells.push([midX + Rr.d, z, g]);
        }
        row.clearWidth = row.bumper.width; rows.push(row);
      }
      const parked = []; try { for (const q of T.driving?.d?.parked?.() ?? []) if (inBox(q.x, q.z)) parked.push({ id: q.id, x: +q.x.toFixed(1), z: +q.z.toFixed(1), yaw: q.yaw != null ? +q.yaw.toFixed(2) : null, vclass: q.vclass }); } catch {}
      // 3. draw the cells for the top-down shot
      const grp = new THREE.Group(); grp.name = 'rankAudit';
      const red = new THREE.MeshBasicMaterial({ color: 0xff2020, depthTest: false, transparent: true, opacity: 0.6 }), mag = new THREE.MeshBasicMaterial({ color: 0xff00ff, depthTest: false });
      const geo = new THREE.PlaneGeometry(step * 0.9, step * 0.9).rotateX(-Math.PI / 2);
      const inv = new Set(invisible.map((c) => `${c.x},${c.z}`));
      for (const [x, z, g] of solidCells) { const m = new THREE.Mesh(geo, inv.has(`${x},${z}`) ? mag : red); m.position.set(x, g + 3, z); m.renderOrder = 999; grp.add(m); }
      T.scene.add(grp);
      return { box: [x0, x1, z0, z1], step, meshesConsidered: meshes.length, nanFrom, meshKinds: meshes.reduce((a, m) => { const k = m.isBatchedMesh ? 'batched' : m.isInstancedMesh ? 'instanced' : 'mesh'; a[k] = (a[k] ?? 0) + 1; return a; }, {}), colliders: cols, rows, invisible, parked, solidCells: solidCells.length };
    }, [x0, x1, z0, z1, step]);
    const narrowest = res.rows.filter((r) => r.clearWidth != null).reduce((a, r) => (!a || r.clearWidth < a.clearWidth ? r : a), null) ?? res.rows[0];
    res.narrowest = narrowest;
    fs.writeFileSync(path.join(OUT, 'rank_audit.json'), JSON.stringify(res, null, 1));
    // top-down: height to fit the box in a 16:9 frame at the default fov
    const span = Math.max(x1 - x0, (z1 - z0) * 16 / 9);
    await p.evaluate(([cx, cz, h]) => window.__T74.setCamera(cx, h, cz, 0, -89.9), [(x0 + x1) / 2, (z0 + z1) / 2, span * 1.1]);
    await Promise.race([p.evaluate(() => window.__T74.whenIdle()), sleep(60000)]); await sleep(3000);
    await p.screenshot({ path: path.join(OUT, 'rank_topdown.png') });
    console.log(JSON.stringify({ colliders: res.colliders.length, solidCells: res.solidCells, invisible: res.invisible.length, parked: res.parked.length, narrowest: { z: narrowest.z, clearWidth: narrowest.clearWidth, left: narrowest.bumper?.left, right: narrowest.bumper?.right }, meshes: res.meshesConsidered }));
  } finally {
    await browser?.close().catch(() => {});
    try { process.kill(-server.pid); } catch {}
  }
})().catch((e) => { console.error(e); process.exit(1); });
