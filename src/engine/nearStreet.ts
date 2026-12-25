/**
 * Nobody is let go over a half-drawn street (oversight 2026-12-24): before the opening's card lifts, and before the player gets
 * control after a load, a respawn or a fast trip, the ground, road, pavement, fronts and shop glass within 60 m, the lead and the
 * scene's prebuilt people are built, linked and drawn once. Holds HOLD_MS beyond the gates there were before, longer where few pictures fit into that; what was
 * still missing then is named in the load report. ?nearhold=<seconds> (0: off, as before).
 *
 * What stands behind the camera is never drawn, so its shader would first be built when the player turns round: while it
 * holds, the near street is drawn whichever way the camera looks (frustum culling off), and hidden prebuilt people with it.
 */
import type * as THREE from 'three/webgpu';

export const NEAR_M = 60, HOLD_MS = 5000;
/** on a slow machine 5 s are a handful of pictures, and new fronts need some 40 to be swapped in: it holds on for that many, HOLD_MAX_MS at most */
export const HOLD_FRAMES = 40, HOLD_MAX_MS = 20_000;
/** ...but never gives up before this many pictures (integration, 25 Dec: an overloaded machine drew none in 20 s and was let go with 1 of 15
 *  fronts), except after HOLD_LAST_MS. For CATCHUP_FRAMES pictures after giving up, the builds get half of each picture's time */
export const HOLD_MIN_FRAMES = 12, HOLD_LAST_MS = 60_000, CATCHUP_FRAMES = 60;
/** per tracked mesh: were all its materials drawn with a linked program in the last picture it was in? (render/buildBudget.ts) */
export type Track = Map<object, { frame: number; ok: boolean }>;
/** ground, road, pavement, fronts, shop windows, by the names their owners give them */
const STREET = /^(ground|buildings|lod1|plugs|props|detail|ext_\w+|glass|storefrontSigns|farGround)$/;
export interface NearHost {
  scene: THREE.Object3D; camera: THREE.Camera; budget: { track?: Track | null };
  /** where the player stands (or will) */ at(): { x: number; z: number };
  /** the lead and the scene's people; hidden ones are shown while this holds */ people(): THREE.Object3D[];
  /** what within NEAR_M has not arrived or still shows its plain shell, by name: it is on no list of meshes */ coming?(): string[];
  now?(): number; holdMs?: number; /** pictures drawn so far */ frames?(): number;
}
type Mesh = THREE.Mesh & { count?: number };

/** one console line for a player's own machine (oversight 2026-12-24: is HOLD_MS enough on a real card?); fine: files of the nearest 15 m still coming, all, done */
export function streetLine(why: string, n: NearStreet['last'], fine?: { nearLeft: number; queued: number; done: number }): string {
  return `[near street] ${why}: ${n.drawn} of ${n.meshes} meshes within ${NEAR_M} m drawn, waited ${(n.heldMs / 1000).toFixed(1)} s, ${n.frames} frames${n.capped ? ` (gave up; missing ${n.missing.join(', ')})` : ''}${fine ? `; full textures: ${fine.nearLeft} of the nearest still to come, ${fine.done} of ${fine.queued} in place` : ''}`;
}

export class NearStreet {
  /** the last hold: ms past the other gates, meshes asked for, and what was missing when it ended */
  last = { heldMs: 0, meshes: 0, /** of them drawn with every program linked */ drawn: 0, missing: [] as string[], capped: false, frames: 0 };
  private track: Track | null = null; private culled: Mesh[] = []; private shown: THREE.Object3D[] = []; private since = 0; private from = 0; private listed = 0; private near: Mesh[] = [];
  constructor(private h: NearHost) {}
  private now() { return this.h.now?.() ?? performance.now(); }
  get holding() { return !!this.track; }
  private get cap() { return this.h.holdMs ?? HOLD_MS; }

  /** from here on the near street is drawn whole (behind a card, or while the player waits) */
  begin() { if (this.cap <= 0) return; if (this.track) { if (this.now() - this.listed > 250) this.list(); return; } this.track = this.h.budget.track = new Map(); this.since = 0; this.list(); }

  private drawable(m: Mesh) {
    const g = m.geometry; if (!m.isMesh || !g || m.count === 0 || !m.layers.test(this.h.camera.layers)) return false;
    if (g.drawRange.count === 0 || (g.index ? g.index.count : g.attributes.position?.count ?? 0) === 0) return false;
    if ([m.material].flat().every((x) => !x || x.visible === false)) return false;
    for (let o: THREE.Object3D | null = m; o; o = o.parent) if (!o.visible) return false;
    return true;
  }
  /** what stands near now: chunks and buildings still arrive while it holds */
  private list() {
    this.listed = this.now(); const { x, z } = this.h.at(), people = this.h.people(); this.near = [];
    for (const p of people) if (!p.visible) { p.visible = true; this.shown.push(p); }
    const add = (m: Mesh) => { if (!this.drawable(m)) return; this.near.push(m); if (!this.track!.has(m)) this.track!.set(m, { frame: -1, ok: false }); if (m.frustumCulled) { m.frustumCulled = false; this.culled.push(m); } };
    for (const p of people) p.traverse((o) => add(o as Mesh));
    this.h.scene.traverseVisible((o) => {
      const m = o as Mesh; if (!m.isMesh || !STREET.test(m.name) || !m.geometry) return;
      if (!m.geometry.boundingSphere) { if (!m.geometry.attributes.position?.array?.length) return; m.geometry.computeBoundingSphere(); }
      const s = m.geometry.boundingSphere!, e = m.matrixWorld.elements, c = s.center, X = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12], Z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      if (Math.hypot(X - x, Z - z) - s.radius * m.matrixWorld.getMaxScaleOnAxis() <= NEAR_M) add(m);
    });
  }
  /** what is not there yet, one name a kind */
  missing(): string[] {
    const out = new Set<string>(); for (const m of this.near) if (!this.track?.get(m)?.ok && this.drawable(m)) { let n = m.name; for (let o: THREE.Object3D | null = m; o; o = o.parent) if (o.name.startsWith('character:')) n = o.name; out.add(n || 'unnamed'); }
    for (const n of this.h.coming?.() ?? []) out.add(n);
    return [...out];
  }
  /** how much of the near street is drawn, 0..1 */
  progress() { return this.track && this.near.length ? this.near.filter((m) => this.track!.get(m)?.ok).length / this.near.length : 0; }
  /** the other gates are open: is the street? True at the latest after holdMs. */
  done(): boolean {
    if (this.cap <= 0) return true;
    this.begin(); const t = this.now(); if (!this.since) { this.since = t; this.from = this.h.frames?.() ?? 0; }
    const missing = this.missing(), heldMs = Math.round(t - this.since), frames = this.h.frames ? this.h.frames() - this.from : HOLD_FRAMES;
    const capped = missing.length > 0 && heldMs >= this.cap && (frames >= HOLD_FRAMES || (heldMs >= Math.max(this.cap, HOLD_MAX_MS) && (frames >= HOLD_MIN_FRAMES || heldMs >= HOLD_LAST_MS)));
    // nothing listed at all: the world has not arrived, which is the other gates' business, not a reason to wait here
    if (missing.length && !capped) return false;
    this.last = { heldMs, meshes: this.near.length, drawn: this.near.filter((m) => this.track!.get(m)?.ok || !this.drawable(m)).length, missing, capped, frames }; this.gaveUpAt = capped ? this.h.frames?.() ?? -1 : -1; this.end(); return true;
  }
  private gaveUpAt = -1;
  /** let go with something missing a few pictures ago: build it quickly */
  get catchingUp() { return this.gaveUpAt >= 0 && !!this.h.frames && this.h.frames() - this.gaveUpAt < CATCHUP_FRAMES; }
  /** culling and hidden people as they were; `keep` says which people are still nobody's (a taken one is on stage) */
  end(keep: (o: THREE.Object3D) => boolean = this.stillHidden) {
    if (!this.track) return; for (const m of this.culled) m.frustumCulled = true; for (const p of this.shown) if (keep(p)) p.visible = false;
    this.culled = []; this.shown = []; this.near = []; this.track = this.h.budget.track = null; this.since = 0;
  }
  stillHidden: (o: THREE.Object3D) => boolean = () => true;
}
