/**
 * Falling rain (weather, 2026-12-23): three draws while it rains, one (the drips) while the street is still soaked, else none.
 *   drops     each instance is one drop, drawn as the short streak it leaves during the shutter (1/60 s), wrapped in a
 *             box round the camera. A drop is a lens: it shows the light around it, so at night a streak is dark until it
 *             falls through a street lamp's light.
 *   splashes  one small crown per hit, on the ground (WetMap's height), over in a tenth of a second.
 *   drips     from the edges of awnings, marquees and ledges, for as long as the street is soaked. Each tries a random spot
 *             and shows only where the canopy map has an edge, so nobody places them.
 * Never a sheet: no texture, every streak is its own thin ribbon, never thinner than a pixel (it fades instead).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { Fn, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, clamp, cross, dot, float, floor, fract, hash, instanceIndex, max, min, mix, normalize, positionGeometry, screenSize, smoothstep, step, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { lampScatter } from '../render/lampLight';
import { wetMapAt, wetU } from '../render/wetness';
import { canopyAt, roofAt } from '../render/RainShelter';
import type { QualitySettings } from '../engine/quality';

const DROPS: Record<QualitySettings['name'], number> = { low: 6000, medium: 18000, high: 30000, ultra: 42000 };
const SPLASHES: Record<QualitySettings['name'], number> = { low: 0, medium: 700, high: 2400, ultra: 4000 };
const DRIPS: Record<QualitySettings['name'], number> = { low: 0, medium: 2000, high: 6000, ultra: 9000 };
const SHUTTER = 1 / 60; // the eye's, not a camera's: long and faint

function quads(n: number) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  return g;
}

export class Rain {
  readonly object = new THREE.Group();
  readonly wind = uniform(new THREE.Vector2(0.9, 0.35));
  /** light from the sky on a drop, scene-linear */
  readonly ambient = uniform(new THREE.Color(0.3, 0.3, 0.32));
  private drops: THREE.Mesh; private splashes: THREE.Mesh | null = null; private drips: THREE.Mesh | null = null;
  /** fewer drops, drawn over less detail: each has to show more */
  private strong = 0.44; private shutter = SHUTTER; private few = 0.5;
  constructor(q: QualitySettings) {
    if (q.name === 'medium') { this.strong = 1.15; this.few = 1; } else if (q.name === 'low') { this.strong = 1.8; this.shutter = 1 / 36; this.few = 1; }
    this.object.name = 'rain'; this.object.visible = false;
    this.drops = this.mesh(DROPS[q.name], this.dropMaterial(), 'rain:drops');
    if (SPLASHES[q.name]) this.splashes = this.mesh(SPLASHES[q.name], this.splashMaterial(), 'rain:splashes');
    if (DRIPS[q.name]) this.drips = this.mesh(DRIPS[q.name], this.dripMaterial(), 'rain:drips');
  }
  private mesh(n: number, m: THREE.Material, name: string) {
    const o = new THREE.Mesh(quads(n), m); o.name = name; o.frustumCulled = false; o.renderOrder = 20; this.object.add(o); return o;
  }
  private material() { return new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }); }

  private dropMaterial() {
    const m = this.material(), BOX = vec3(26, 13, 26), i: any = float(instanceIndex);
    const alpha: any = varying(float(0), 'vRainA'), lit: any = varying(vec3(0), 'vRainC');
    const at: any = varying(vec2(0), 'vRainQ');
    m.vertexNode = Fn(() => {
      const s: any = vec3(hash(i), hash(i.add(7919)), hash(i.add(15731))), big: any = hash(i.add(23456));
      const v: any = vec3((this.wind as any).x, mix(float(-6.5), float(-9), big), (this.wind as any).y).toVar(); // m/s, by drop size
      // packed towards the camera: half the drops in the inner half of the box (they are the ones that read)
      const near: any = step(0.5, hash(i.add(3331))), box: any = BOX.mul(mix(float(1), vec3(0.42, 0.7, 0.42), near)).toVar();
      const corner: any = cameraPosition.sub(vec3(box.x.mul(0.5), box.y.mul(0.32), box.z.mul(0.5)));
      const P: any = fract(s.add(v.mul(wetU.time).sub(corner).div(box))).mul(box).add(corner).toVar();
      const dist: any = P.sub(cameraPosition).length().toVar();
      const side: any = normalize(cross(v, P.sub(cameraPosition))), q: any = positionGeometry;
      // a 2 mm drop: from ~2 m on it is under a pixel, so the ribbon stays about a pixel wide and gets fainter instead
      const pixel: any = dist.div((cameraProjectionMatrix as any).element(1).y).mul(2).div(screenSize.y), r: any = mix(float(0.0005), float(0.0009), big);
      const w: any = max(r, pixel.mul(0.5));
      // a picture of few lines (Low, a small window) has fat pixels: faded by them the rain was gone at 180 lines and nearly at 540. It fades as at 1200 lines (High, with five times the drops: half way there)
      const thin: any = r.div(max(r, pixel.mul(0.5).mul(screenSize.y.div(1200).min(1).pow(this.few))));
      const lamps: any = lampScatter(P, normalize(P.sub(cameraPosition))).mul(0.42);
      lit.assign(vec3(this.ambient as any).mul(0.95).add(lamps));
      alpha.assign(thin.mul(this.strong).mul(smoothstep(1.3, 4.2, dist)).mul(smoothstep(13, 3.5, dist)).mul(step(hash(i.add(40503)), wetU.rain)).mul(step(roofAt(P.xz), P.y)));
      at.assign(q.xy);
      return (cameraProjectionMatrix as any).mul((cameraViewMatrix as any).mul(vec4(P.add(side.mul(q.x).mul(w)).add(v.mul(q.y.mul(this.shutter))), 1)));
    })();
    // soft at both ends and both sides: a streak, not a bar
    m.colorNode = lit;
    m.opacityNode = alpha.mul(smoothstep(0, 0.3, at.y)).mul(smoothstep(1, 0.7, at.y)).mul(float(1).sub(at.x.mul(at.x)));
    return m;
  }

  private dripMaterial() {
    const m = this.material(), i: any = float(instanceIndex), R = 13;
    const alpha: any = varying(float(0), 'vDripA'), lit: any = varying(vec3(0), 'vDripC'), at: any = varying(vec2(0), 'vDripQ');
    m.vertexNode = Fn(() => {
      const phase: any = wetU.time.mul(mix(float(0.5), float(1.1), hash(i.add(41)))).add(hash(i.add(43))), beat: any = floor(phase);
      const k: any = i.add(floor(beat.div(6)).mul(977)), a: any = hash(k.add(3)).mul(6.2832), rr: any = hash(k.add(9)).sqrt().mul(R); // the same spot drips six times
      const xz: any = floor(cameraPosition.xz.div(4)).mul(4).add(vec2(a.cos(), a.sin()).mul(rr)).toVar();
      const top: any = canopyAt(xz).toVar(), ground: any = wetMapAt(xz).g.add(wetU.baseY).toVar(), g = 0.3;
      const low: any = min(min(canopyAt(xz.add(vec2(g, 0))), canopyAt(xz.sub(vec2(g, 0)))), min(canopyAt(xz.add(vec2(0, g))), canopyAt(xz.sub(vec2(0, g)))));
      const edge: any = step(ground.add(1.8), top).mul(step(top, ground.add(8.5))).mul(step(low, top.sub(1)));
      const fall: any = fract(phase).mul(1.6), v: any = fall.mul(9.8), y: any = top.sub(fall.mul(fall).mul(4.9)).toVar(); // free fall, then a pause
      const P: any = vec3(xz.x, y, xz.y).toVar(), to: any = P.sub(cameraPosition).toVar(), dist: any = to.length().toVar(), q: any = positionGeometry;
      const side: any = normalize(cross(vec3(0, 1, 0), to)), pixel: any = dist.div((cameraProjectionMatrix as any).element(1).y).mul(2).div(screenSize.y), r = 0.004, w: any = max(float(r), pixel.mul(0.7));
      lit.assign(vec3(this.ambient as any).mul(2).add(lampScatter(P, normalize(to)).mul(0.5)));
      alpha.assign(float(r).div(w).mul(0.85).mul(edge).mul(step(ground, y)).mul(smoothstep(0.5, 1.0, dist)).mul(smoothstep(R, R * 0.7, dist)).mul(smoothstep(0.75, 0.95, wetU.wet)));
      at.assign(q.xy);
      return (cameraProjectionMatrix as any).mul((cameraViewMatrix as any).mul(vec4(P.add(side.mul(q.x).mul(w)).add(vec3(0, 1, 0).mul(q.y.mul(max(v.mul(1 / 30), 0.012)))), 1)));
    })();
    m.colorNode = lit;
    m.opacityNode = alpha.mul(float(1).sub(at.x.mul(at.x))).mul(smoothstep(0, 0.2, at.y)).mul(smoothstep(1, 0.6, at.y));
    return m;
  }

  private splashMaterial() {
    const m = this.material(), i: any = float(instanceIndex), R = 11;
    const alpha: any = varying(float(0), 'vSplA'), lit: any = varying(vec3(0), 'vSplC'), at: any = varying(vec3(0), 'vSplQ');
    m.vertexNode = Fn(() => {
      const phase: any = wetU.time.mul(4).add(hash(i.add(91))), beat: any = floor(phase), age: any = fract(phase).toVar();
      const k: any = i.add(beat.mul(1301)), rr: any = hash(k.add(5)).mul(R * R).sqrt(), a: any = hash(k.add(11)).mul(6.2832);
      // around a point a little ahead of the camera, snapped so a walking camera doesn't drag splashes along
      const c: any = floor(cameraPosition.xz.div(4)).mul(4);
      const xz: any = c.add(vec2(a.cos(), a.sin()).mul(rr)).toVar(), y: any = wetMapAt(xz).g.add(wetU.baseY);
      const P: any = vec3(xz.x, y.add(0.004), xz.y).toVar(), to: any = P.sub(cameraPosition).toVar(), dist: any = to.length();
      const side: any = normalize(cross(vec3(0, 1, 0), to)), size: any = mix(float(0.01), float(0.034), hash(k.add(23)).pow(2));
      const q: any = positionGeometry, grow: any = age.sqrt();
      lit.assign(vec3(this.ambient as any).mul(1.3).add(lampScatter(P.add(vec3(0, 0.05, 0)), normalize(to)).mul(0.3)));
      alpha.assign(float(1).sub(age).mul(0.8).mul(smoothstep(R, R * 0.6, dist)).mul(smoothstep(0.6, 1.4, dist)).mul(step(hash(k.add(77)), wetU.rain)).mul(step(roofAt(xz), y.add(1.6))));
      at.assign(vec3(q.xy, age));
      return (cameraProjectionMatrix as any).mul((cameraViewMatrix as any).mul(vec4(P.add(side.mul(q.x).mul(size).mul(grow.mul(0.8).add(0.3))).add(vec3(0, 1, 0).mul(q.y.mul(size).mul(1.5))), 1)));
    })();
    m.colorNode = lit;
    m.opacityNode = Fn(() => {
      // the crown: a thin bowl opening upwards, and the drop thrown up in the middle
      const x: any = at.x, y: any = at.y, rise: any = at.z.mul(at.z.oneMinus()).mul(3.4).add(0.08);
      const wall: any = smoothstep(0.16, 0.0, y.sub(x.mul(x).mul(rise)).abs()).mul(step(y, rise));
      const bead: any = smoothstep(0.15, 0.05, vec2(x, y.sub(rise.mul(1.05)).mul(1.5)).length());
      return alpha.mul(clamp(wall.mul(smoothstep(1, 0.8, x.abs())).add(bead), 0, 1));
    })();
    return m;
  }

  /** `outside` 0..1: 0 in a room (no rain falls indoors) */
  update(outside: number, sky: THREE.Color, skyLevel: number) {
    const falling = wetU.rain.value > 0.01, on = outside > 0.5 && (falling || (!!this.drips && wetU.wet.value > 0.75)); this.object.visible = on;
    this.drops.visible = falling; if (this.splashes) this.splashes.visible = falling;
    if (on) (this.ambient.value as THREE.Color).copy(sky).multiplyScalar(skyLevel);
  }
  get draws() { return this.object.visible ? this.object.children.filter((c) => c.visible).length : 0; }
  dispose() { for (const m of [this.drops, this.splashes, this.drips]) if (m) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
void dot;
