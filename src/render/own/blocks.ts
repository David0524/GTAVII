/** What moves or is parked near the camera, as boxes for shopLight.ts (blockGrid.ts). Filled where main.ts tells the contact shade about them */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from 'three/webgpu';
import { attributeArray } from 'three/tsl';
import { frameUniform } from '../frameUniform';
import { BLOCK_SIZE, fillBlocks, type Block } from './blockGrid';
const FAR = 44;
export class Blocks {
  private data = new Float32Array(BLOCK_SIZE).fill(-1); readonly buffer: any = (attributeArray as any)(this.data, 'vec4').toReadOnly(); readonly grid: any = frameUniform(new THREE.Vector4(0, 0, 0, 0));
  private list: (Block & { d: number })[] = []; private x = 0; private z = 0; /** false: nobody throws one */ enabled = true; readonly stats = { boxes: 0, crowded: 0 };
  begin(x: number, z: number) { this.list.length = 0; this.x = x; this.z = z; }
  add(c: { x: number; y: number; z: number; yaw?: number }, long: number, wide: number, high: number, low = 0) { const d = Math.hypot(c.x - this.x, c.z - this.z); if (d < FAR) this.list.push({ d, x: c.x, z: c.z, y0: c.y + low, y1: c.y + high, dx: Math.sin(c.yaw ?? 0), dz: Math.cos(c.yaw ?? 0), long: long / 2, wide: wide / 2 }); }
  end() { this.list.sort((a, b) => a.d - b.d); const r = fillBlocks(this.enabled ? this.list : [], this.x, this.z, this.data); this.buffer.value.needsUpdate = true; this.grid.value.set(r.ox, r.oz, r.used ? 1 : 0, 0); this.stats.boxes = r.used; this.stats.crowded = r.crowded; }
}
