import * as THREE from 'three/webgpu';
import RAPIER from './rapier';
import { G, groups } from '../shared/physicsGroups';
import { followHaze, followStreet } from './gen/reflectEnv';

/**
 * The cars' reflections follow the street the camera is in, read off the city's collision (gen/reflectEnv followStreet).
 * The physics world comes with the first car that is made (or `cityWorld`); before that cars mirror the made-up street
 * under the scene's own sky.
 */
const RAYS = groups(0xffff, G.WORLD), suns = new WeakMap<THREE.Object3D, THREE.DirectionalLight>();
let world: RAPIER.World | null = null, ray: RAPIER.Ray | null = null, byTraffic = false;
export function cityWorld(w: RAPIER.World) { world = w; }

/** Once a frame on High and Ultra. The traffic calls it (`traffic`); without one, the ring of detailed cars does. */
export function streetReflections(at: THREE.Object3D, cam: THREE.Vector3, traffic: boolean) {
  if (traffic) byTraffic = true; else if (byTraffic) return;
  let scene: THREE.Object3D = at; while (scene.parent) scene = scene.parent;
  const haze = (scene as THREE.Scene).fog?.color ?? null;
  if (!world) { if (haze) followHaze(haze); return; }
  let sun = suns.get(scene) ?? null;
  if (!sun) { scene.traverse((o) => { const l = o as THREE.DirectionalLight; if (l.isDirectionalLight && l.intensity > (sun?.intensity ?? 0)) sun = l; }); if (sun) suns.set(scene, sun); }
  const r = (ray ??= new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 })), w = world;
  followStreet((ox, oy, oz, dx, dy, dz, max) => {
    r.origin.x = ox; r.origin.y = oy; r.origin.z = oz; r.dir.x = dx; r.dir.y = dy; r.dir.z = dz;
    const h = w.castRayAndGetNormal(r, max, false, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, RAYS);
    return h ? { d: h.timeOfImpact, nx: h.normal.x, ny: h.normal.y, nz: h.normal.z } : null;
  }, cam, sun, haze);
}
