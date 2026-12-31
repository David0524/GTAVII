/** 42nd Street, Bryant Park, Grand Central and Fifth Avenue in the running game: every camera stands where a player can, the sim runs, nothing is
 *  hidden or moved but the HUD (survey.ts's way). From a built tree:
 *    npx tsx tools/exteriors/north_shots.ts <out dir> <HH:MM> <view,view…|all> [port] [tier] [extra query]
 *  WGPU_PROBE=<path to tools/perf/wgpuProbe.js of claude/perf-74> draws with WebGPU instead of WebGL2: each frame waits for the GPU to finish the one
 *  before, and the picture is read back from the frame's own texture (this container can't put a WebGPU canvas on a page).
 *  Prints draws and triangles of the whole frame, and of exteriors' own: facades (seen, before culling), shadow casters (never seen), road dressing. */
import { holdStill } from '../look/holdStill';
import { chromium } from 'playwright'; import { spawn } from 'node:child_process'; import fs from 'node:fs';
import { loadTerrain, heightAt } from '../../src/shared/terrain';
type P3 = [number, number, number];
export const VIEWS: Record<string, { at: P3; to: P3 }> = {
  deuce_east: { at: [-830, 1.7, -1538], to: [-640, 12, -1558] }, deuce_west: { at: [-640, 1.7, -1560], to: [-800, 13, -1545] },
  moon: { at: [-724, 1.7, -1537.5], to: [-738, 9, -1565] }, deuce_south: { at: [-748, 1.7, -1561], to: [-728, 9, -1534] }, moon_close: { at: [-731, 1.7, -1558], to: [-737, 2.6, -1566] },
  palisade: { at: [-802, 1.7, -1561], to: [-815, 8, -1531] }, ballyhoo: { at: [-633, 1.7, -1543], to: [-646, 9, -1566] }, lyre: { at: [-752, 1.7, -1560], to: [-765, 9, -1534] },
  gc_front: { at: [287, 1.7, -1541], to: [287, 17, -1582] }, gc_close: { at: [280, 1.7, -1566], to: [288, 4.5, -1582] },
  times: { at: [-655, 1.7, -1538], to: [-585, 42, -1573] }, busterm: { at: [-880, 1.7, -1561], to: [-1000, 14, -1520] }, bryant: { at: [-300, 1.7, -1538], to: [-185, 34, -1580] },
  fifth_40: { at: [-10, 1.7, -1395], to: [-30, 20, -1480] }, fifth_37: { at: [-34, 1.7, -1175], to: [0, 18, -1235] }, east42: { at: [60, 1.7, -1562], to: [190, 40, -1530] }, park_ave: { at: [262, 1.7, -1562], to: [325, 34, -1530] }, eighth: { at: [-880, 1.7, -1640], to: [-862, 12, -1560] },
  phone: { at: [-335, 1.7, -1562], to: [-400, 60, -1520] }, broadway: { at: [-560, 1.7, -1560], to: [-470, 14, -1590] }, square: { at: [-603, 1.7, -1712], to: [-590, 24, -1620] },
  confused: { at: [-600, 1.7, -1537], to: [-586, 9, -1563] }, nerves: { at: [-604, 1.7, -1634], to: [-627, 16, -1613] }, nerves2: { at: [-604, 1.7, -1634], to: [-627, 16, -1613] }, zephyr: { at: [-600, 1.7, -1630], to: [-553, 27, -1602] }, zephyr2: { at: [-592, 1.7, -1613], to: [-553, 27, -1602] },
  park_wall: { at: [-150, 1.7, -1535], to: [-190, 42, -1580] }, park_sixth: { at: [-330, 1.7, -1535], to: [-230, 45, -1580] }, grace: { at: [-262, 1.7, -1553], to: [-225, 14, -1566] }, bank: { at: [-14, 1.7, -1612], to: [-50, 10, -1598] },
  lordling: { at: [-12, 1.7, -1222], to: [-38, 16, -1255] }, store_close: { at: [-29, 1.7, -1248], to: [-35.5, 3, -1262] }, cummer: { at: [-42, 1.7, -1392], to: [-7, 13, -1360] }, knox: { at: [-14, 1.7, -1402], to: [-45, 22, -1370] },
  lib_front: { at: [-14, 1.7, -1463], to: [-62, 10, -1467] }, lib_lion: { at: [-45, 1.7, -1449], to: [-60, 4, -1462] }, lib_park: { at: [-215, 1.7, -1450], to: [-149, 16, -1468] },
  sixth_south: { at: [-332, 1.7, -1490], to: [-380, 60, -1425] }, sixth_north: { at: [-332, 1.7, -1600], to: [-380, 60, -1675] }, bway_40: { at: [-528, 1.7, -1500], to: [-487, 50, -1445] }, fifth_42: { at: [-32, 1.7, -1546], to: [8, 50, -1505] }, wing: { at: [-462, 1.7, -1558], to: [-425, 14, -1530] },
  madison_42: { at: [172, 1.7, -1540], to: [90, 50, -1585] },
  sq_up: { at: [-606, 1.7, -1668], to: [-592, 20, -1790] }, sq_state: { at: [-617, 1.7, -1757], to: [-585, 13, -1757] }, sq_down: { at: [-608, 1.7, -1792], to: [-600, 22, -1650] }, sq_west: { at: [-592, 1.7, -1712], to: [-624, 12, -1690] }, sq_long: { at: [-606, 1.7, -1798], to: [-637, 13, -1830] },
  // out of the map at each edge (src/world/Fringe.ts): from the last place a player can stand
  edge_n8: { at: [-881, 1.7, -1668], to: [-881, 14, -1960] }, edge_n7: { at: [-612, 1.7, -1668], to: [-612, 14, -1960] }, edge_s6: { at: [-338, 1.7, 86], to: [-338, 12, 380] }, edge_s8: { at: [-885, 1.7, 86], to: [-885, 12, 380] }, edge_w34: { at: [-1286, 1.7, -907], to: [-1580, 12, -907] }, edge_e42: { at: [464, 1.7, -1547], to: [760, 12, -1547] }, edge_e23: { at: [207, 1.7, -31], to: [500, 12, -31] },
  shop_w34: { at: [-1300, 1.7, -912], to: [-1318, 3, -920] }, shop_s6: { at: [-342, 1.7, 74], to: [-352, 2.6, 82] },
  // block 1277 from where the photographs of the record stand (docs/research/buildings/1277.json)
  // 42nd Street's south side after the photographs of 1972 to 1978 (docs/research/buildings/1013.json, west branch): from the Candler looking west, across from the arch, from Eighth looking east
  // and its north side (docs/research/buildings/1014.json, west branch)
  n42_e: { at: [-764, 1.7, -1534], to: [-786, 10, -1564] }, n42_mid: { at: [-812, 1.7, -1534], to: [-806, 11, -1564] }, n42_8: { at: [-893, 1.7, -1538], to: [-845, 8, -1572] },
  park_lawn: { at: [-205, 1.7, -1512], to: [-155, 8, -1490] }, park_south: { at: [-215, 1.7, -1440], to: [-241, 6, -1419] }, dicey: { at: [-800, 1.7, -1537], to: [-797, 60, -1597] },
  busterm8: { at: [-868, 1.7, -1404], to: [-902, 11, -1436] }, busterm41: { at: [-893, 1.7, -1465.5], to: [-1000, 13, -1455] }, eighth_row: { at: [-868, 1.7, -1478], to: [-900, 6, -1504] }, biltmore: { at: [240, 1.7, -1640], to: [195, 38, -1676] }, commodore_42: { at: [440, 1.7, -1535], to: [392, 34, -1582] },
  marquee_walk: { at: [-707, 1.7, -1537.6], to: [-760, 2.6, -1537.2] }, marquee_walk2: { at: [-738, 1.7, -1537.6], to: [-790, 2.6, -1537.2] }, marquee_near: { at: [-748, 1.7, -1538.6], to: [-770, 2.4, -1536] },
  seventh_west: { at: [-603, 1.7, -1549], to: [-660, 12, -1549] }, deuce8_walk: { at: [-846, 1.7, -1560], to: [-800, 4.2, -1562] }, busterm41_e: { at: [-940, 1.7, -1458.5], to: [-912, 5, -1470] }, pershing: { at: [272, 1.7, -1557], to: [330, 45, -1505] }, lincoln: { at: [262, 1.7, -1562], to: [212, 75, -1515] }, chanin: { at: [455, 1.7, -1557], to: [405, 62, -1505] }, fifth500: { at: [-14, 1.7, -1530], to: [-70, 80, -1585] },
  bway1451: { at: [-530, 1.7, -1461], to: [-566, 13, -1493] }, bway1465: { at: [-552, 1.7, -1553], to: [-578, 13, -1524] }, bway1460: { at: [-552, 1.7, -1461], to: [-512, 24, -1487] }, sq1485: { at: [-598, 1.7, -1606], to: [-624, 7, -1590] }, ninth_west: { at: [-1147, 1.7, -1486], to: [-1172, 6, -1510] },
  w40_park: { at: [-150, 1.7, -1400], to: [-108, 24, -1377] }, w40_club: { at: [-122, 1.7, -1399], to: [-131, 13, -1377] }, w40_west: { at: [-196, 1.7, -1410], to: [-182, 26, -1377] }, w40_lawn: { at: [-215, 1.7, -1452], to: [-190, 26, -1377] },
  six42: { at: [-322, 1.7, -1553], to: [-353, 9, -1588] }, blue_row: { at: [-968, 1.7, -1539], to: [-998, 9, -1564] },
  eighth693: { at: [-878, 1.7, -1678], to: [-899, 7, -1691] }, eighth717: { at: [-879, 1.7, -1740], to: [-900, 15, -1800] }, blue42: { at: [-940, 1.7, -1536], to: [-1030, 62, -1530] },
  eighth636: { at: [-893, 1.7, -1472], to: [-864, 7, -1447] }, eighth630: { at: [-890, 1.7, -1428], to: [-866, 6, -1437] },
  s7_corner: { at: [-605, 1.7, -1561], to: [-640, 14, -1526] }, s7_hotel: { at: [-601, 1.7, -1490], to: [-626, 17, -1512] }, s42_216: { at: [-684, 1.7, -1560], to: [-683, 11, -1534] },
  deuce_walk: { at: [-700, 1.7, -1537.5], to: [-800, 5, -1536] },
  bank8: { at: [-893, 1.7, -1562], to: [-858, 7, -1522] }, s42_e: { at: [-706, 1.7, -1560.5], to: [-742, 11, -1534] }, s42_mid: { at: [-752, 1.7, -1560.5], to: [-758, 9, -1534] }, s42_w: { at: [-806, 1.7, -1564], to: [-772, 11, -1534] }, s42_long: { at: [-690, 1.7, -1549], to: [-800, 9, -1541] },
  b1472: { at: [-570, 1.7, -1541], to: [-540, 22, -1572] }, vand_42: { at: [232, 1.7, -1537], to: [198, 22, -1578] }, liggett: { at: [122, 1.7, -1534], to: [158, 34, -1582] }, mad_43: { at: [122, 1.7, -1648], to: [156, 24, -1612] }, e43_48: { at: [191, 1.7, -1645], to: [193.5, 13, -1626] },
  north_47: { at: [-612, 1.7, -1775], to: [-600, 40, -1950] }, knell_42: { at: [-330, 1.7, -1562], to: [-368, 24, -1530] },
  painted: { at: [-790, 1.7, -1538], to: [-818, 26, -1572] }, painted_far: { at: [-752, 1.7, -1546], to: [-822, 20, -1572] }, knell: { at: [-338, 1.7, -1455], to: [-366, 9, -1475] },
  lion_close: { at: [-46.2, 1.75, -1481.2], to: [-49.6, 4.9, -1484.2] },
  lib_attic: { at: [-36, 1.7, -1462], to: [-60, 19, -1467] }, lib_niche: { at: [-58, 3.1, -1492], to: [-68.5, 4.6, -1484] },
  library: { at: [-11, 1.7, -1435], to: [-70, 12, -1468] }, fifth: { at: [-11, 1.7, -1190], to: [-40, 26, -1300] }, terminal: { at: [214, 1.7, -1545], to: [290, 20, -1588] }, commodore: { at: [440, 1.7, -1538], to: [330, 24, -1575] },
};
const [out, time, names, port = '8811', tier = 'high', extra = ''] = process.argv.slice(2), PORT = +port, PROBE = process.env.WGPU_PROBE;
fs.mkdirSync(out, { recursive: true });
// one preview server per tree: use the one that is up (several of these can share it), or start our own
const up = async () => { try { return (await fetch(`http://localhost:${PORT}/data/world.json`)).ok; } catch { return false; } };
const srv = (await up()) ? null : spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: true });
for (let k = 0; k < 60 && !(await up()); k++) await new Promise((r) => setTimeout(r, 500));
await loadTerrain(`http://localhost:${PORT}/data/terrain.bin`);
const b = await chromium.launch({ args: [...(PROBE ? ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--use-vulkan=swiftshader'] : []), '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const pose = (n: string) => { const v = VIEWS[n], [x, h, z] = v.at, y = h + heightAt(x, z) + 0.15, dx = v.to[0] - x, dz = v.to[2] - z, dy = v.to[1] + heightAt(v.to[0], v.to[2]) + 0.15 - y; return [x, +y.toFixed(2), z, +((-Math.atan2(dx, -dz) * 180) / Math.PI).toFixed(1), +((Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI).toFixed(1)]; };
  const vs = names === 'all' ? Object.keys(VIEWS) : names.split(',');
  const p = await b.newPage({ viewport: { width: +(process.env.W ?? 1280), height: Math.round((+(process.env.W ?? 1280) * 9) / 16) } }); p.setDefaultTimeout(600_000); p.on('pageerror', (e) => console.log('pageerror', e.message)); p.on('console', (m) => { if (/exteriors|hero/i.test(m.text()) && m.type() !== 'log') console.log(m.type(), m.text().slice(0, 300)); });
  if (PROBE) await p.addInitScript({ path: PROBE });
  await p.goto(`http://localhost:${PORT}/?${PROBE ? 'webgpu=1' : 'webgl=1'}&quality=${tier}&fresh=1&title=0&hud=0&minimap=0&time=${time}&weather=clear&seed=1974&autoq=0&asynclink=0&look=hdr&clearhold=0&story=0&edge=0&parkedlod0=1&cam=${pose(vs[0]).join(',')}${extra ? '&' + extra : ''}`);
  await p.waitForFunction('window.__T74'); await p.evaluate(`window.__T74.renderer.domElement.id = 'surveycv'`); await p.addStyleTag({ content: 'body *{visibility:hidden!important}#surveycv{visibility:visible!important}' });
  for (const n of vs) {
    const t0 = Date.now(); await p.evaluate(`window.__T74.setCamera(${pose(n).join(',')})`); await p.evaluate('window.__T74.whenIdle()'); await p.waitForTimeout(4000);
    await p.waitForFunction(`(() => { const h = window.__T74.world.heroes; if (!h) return true; const n = h.heroIds.size + '/' + !!h.nextBuild, w = window.__hw ??= { n: '', t: 0 }; if (n !== w.n) { w.n = n; w.t = performance.now(); } return !h.nextBuild && performance.now() - w.t > 6000; })()`, undefined, { timeout: 240_000 }).catch(async () => console.log(n, 'FRONTS STILL HELD BACK', await p.evaluate(`(() => { const h = window.__T74.world.heroes, N = h.next; return JSON.stringify({ frames: N?.frames, wants: N ? [...N.ids] : null, installed: h.heroIds.size, inScene: h.heroes.size, nextBuild: !!h.nextBuild, parts: N ? N.set.group.children.map((o) => [o.userData.key, o.geometry.drawRange.count, o.visible, !!o.material, window.__T74.renderer.properties?.has?.(o)]) : null }); })()`)));
    // a quiet queue isn't enough: a large front (the hotel) can still be in the worker, and its chunk then shows the plain shell
    await p.waitForFunction(`(() => { const w = window.__T74.world; for (const c of w.chunks.values()) if (c.heroCut && c.heroCut.some((i) => !w.heroes.heroIds.has(i))) return false; return true; })()`, undefined, { timeout: 240_000 }).catch(() => console.log(n, 'NOT ALL FRONTS IN'));
    const f0 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${f0 + 4}`);
    if (process.env.HEROES) console.log(await p.evaluate(`(() => { const w = window.__T74.world, h = w.heroes, o = []; for (const [k, c] of w.chunks) if (c.heroCut) o.push([k, 'lod' + c.lod, c.full, c.heroCut.filter((i) => !h.heroIds.has(i)).join(' ') || 'all in', c.heroCut.length]); return JSON.stringify({ stats: h.stats, o }); })()`)); // which chunks still wait for a hero
    // the baked light blends in over some 400 frames; a software WebGPU draws one in seconds, and a picture taken before shows the old light pools with dark gaps. Bigger uploads, then wait until all of it is in
    console.log(n, 'baked light', await p.waitForFunction(`(() => { const g = window.__T74.gi; if (!g) return 'none'; g.slices = 1000; const st = [...g.state.values()]; return g.stats.ready && g.mix === 1 && g.show === 1 && !g.pending && !g.busy && st.length && st.every((q) => q.full !== 'loading' && q.low !== 'loading') ? 'in' : false; })()`, undefined, { timeout: +(process.env.LIGHT ?? 900) * 1000 }).then((h) => h.jsonValue(), () => 'NOT ALL IN'));
    // FREE=5: the picture waits for a moment when nobody walks nearer than that in front of the camera and at least three come toward it. This machine draws too few frames
    // for the street to move on by itself: the sim runs on between them at a tenth of a second a step, up to ten minutes; then it holds still for the picture
    if (process.env.FREE) { let r = ''; for (let c = 0; c < 60 && !r; c++) { r = (await p.evaluate(`(() => { const t = window.__T74, c = t.camera, S = t.sim, e = c.matrixWorld.elements, fx = -e[8], fz = -e[10], l = Math.hypot(fx, fz); if (!S?.peds) return 'no sim';
        for (let i = 0; i < 100; i++) { S.update(0.1, { x: c.position.x, z: c.position.z }); let near = 0, come = 0; for (const q of S.peds) { if (!q.alive) continue; const x = q.x - c.position.x, z = q.z - c.position.z, d = Math.hypot(x, z), a = (x * fx + z * fz) / l; if (a < 0.2 || a < d * 0.62) continue; if (d < ${+process.env.FREE}) near++; else if (d < 20 && ((q.x - (q.px ?? q.x)) * fx + (q.z - (q.pz ?? q.z)) * fz) < 0) come++; } if (!near && come >= (${c} < 8 ? 3 : 0)) { t.freeze(true); return 'free view, ' + come + ' coming'; } } return ''; })()`)) as string; const g0 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${g0}`); }
      console.log(n, r || 'NO FREE VIEW'); await p.waitForTimeout(8000); const g1 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${g1 + 6}`); }
    // near cars and people get their detailed form over some sixty drawn frames (tools/look/holdStill.ts): quick in a small window
    const size = p.viewportSize()!; await p.setViewportSize({ width: 480, height: 270 }); const held = await holdStill(p); if (!held.ready) console.log(n, 'NOT HELD STILL', JSON.stringify(held)); await p.setViewportSize(size); { const g2 = (await p.evaluate('window.__T74.drawnFrames')) as number; await p.waitForFunction(`window.__T74.drawnFrames > ${g2 + 6}`); }
    const file = `${out}/${n}_${time.replace(':', '')}${PROBE ? '_webgpu' : ''}.jpg`;
    if (!PROBE) await p.screenshot({ path: file, type: 'jpeg', quality: 86, timeout: 300_000 });
    else {
      const url = (await p.evaluate(`(async () => { const W = window.__wgpu, t = W.canvasTex, d = W.dev, w = t.width, h = t.height, row = Math.ceil((w * 4) / 256) * 256, b = d.createBuffer({ size: row * h, usage: 9 }), e = d.createCommandEncoder();
        e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [w, h]); d.queue.submit([e.finish()]); await b.mapAsync(1); const a = new Uint8Array(b.getMappedRange()), o = new ImageData(w, h), bgr = t.format.startsWith('bgra');
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * row + x * 4, j = (y * w + x) * 4; o.data[j] = a[i + (bgr ? 2 : 0)]; o.data[j + 1] = a[i + 1]; o.data[j + 2] = a[i + (bgr ? 0 : 2)]; o.data[j + 3] = 255; }
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(o, 0, 0); return c.toDataURL('image/jpeg', 0.86); })()`)) as string;
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); console.log(await p.evaluate(`JSON.stringify({ errors: window.__wgpu.errorCount, first: window.__wgpu.errors[0], lost: window.__wgpu.lost, failed: window.__wgpu.failed.map((f) => f.label) })`));
    }
    if (process.env.FREE) await p.evaluate('window.__T74.freeze(false)');
    for (let i = 1; i <= +(process.env.SERIES ?? 0); i++) { await p.waitForTimeout(2500); await p.screenshot({ path: file.replace('.jpg', `_${i}.jpg`), type: 'jpeg', quality: 80, timeout: 300_000 }); } // what moves (signs)
    { const c = (await p.evaluate(`(() => { const t = window.__T74, c = t.camera; return c ? [c.position.x, c.position.y, c.position.z] : null; })()`)) as number[] | null, w = pose(n); if (!c) console.log(n, 'camera not readable: look at the picture'); else if (Math.hypot(c[0] - w[0], c[1] - w[1], c[2] - w[2]) > 1) console.log(n, 'WRONG PLACE: the game moved the camera to', c.map((v) => v.toFixed(0)).join(',')); } // (a cutscene once took it over)
    const load = await p.evaluate(`(() => { const t = window.__T74, i = t.renderer.info.render; const n = { facade: 0, casters: 0, road: 0 }; let draws = 0; t.scene.traverse((o) => { if (!o.isMesh || !o.geometry.index) return; let q = o, v = true, r = ''; while (q) { v = v && q.visible; if (/^exteriors_/.test(q.name || '')) r = q.name; q = q.parent; } if (!v || !r) return; const c = Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; if (o.name === 'ext_caster') n.casters += c; else if (r === 'exteriors_road') n.road += c; else { n.facade += c; if (c) draws++; } }); for (const k in n) n[k] = Math.round(n[k]); return JSON.stringify({ calls: i.drawCalls ?? i.calls, tris: i.triangles, ...n, facadeDraws: draws }); })()`);
    if (process.env.CASTERS) console.log(await p.evaluate(`(() => { const o = {}; window.__T74.scene.traverse((m) => { if (!m.isMesh || !m.castShadow || !m.geometry.index) return; let q = m, v = true, r = ''; while (q) { v = v && q.visible; if (/^exteriors_/.test(q.name)) r = q.name; q = q.parent; } if (!v || !r) return; const g = m.geometry, c = Math.min(g.index.count, g.drawRange.count) / 3; o[r] = (o[r] || 0) + c; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 25).map((e) => e[0].slice(10) + ' ' + Math.round(e[1])).join(', '); })()`));
    if (process.env.DRAWS) console.log(await p.evaluate(`(() => { const o = []; window.__T74.scene.traverse((m) => { if (!m.isMesh || !m.geometry.index || m.name === 'ext_caster') return; let q = m, v = true, r = ''; while (q) { v = v && q.visible; if (/^exteriors_/.test(q.name || '')) r = q.name; q = q.parent; } const c = Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3; if (v && r && r !== 'exteriors_road' && c) o.push([(m.name || m.userData.key || m.material?.name || '?') + '', Math.round(c)]); }); return o.sort((a, b) => a[1] - b[1]).map((e) => e.join(' ')).join(', '); })()`));
    console.log(n, time, tier, pose(n).join(','), load, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally { await b.close(); if (srv) process.kill(-srv.pid!); }
