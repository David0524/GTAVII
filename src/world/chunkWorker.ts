/// <reference lib="webworker" />
import { readChunk } from '../shared/chunkFormat';
import { buildChunk, type ChunkMeshes, type MeshArrays } from './meshBuilder';
import { loadTerrain, heightAt } from '../shared/terrain';
import { loadOpenings, edgeOpenings, unitDoorNear, unitFloorsIn, groundOpeningsIn, overGone } from './openings';
import { acDrips } from './props';
import { buildDressing, type Avoid, type Dressing, type DressStreet, type Mark } from './streets/dressing';
import { STEAM_VENTS } from './steamVents';
import { applyHeroCuts, stoopsOff, type HeroCut, type CutShell } from './heroCut';

/** interiorsUrl: interiors' unit index; when set, facades are cut at doors and storefronts (plugs fill them). */
export interface ChunkRequest { key: string; url: string; chunkSize: number; terrainUrl: string; i: number; j: number; interiorsUrl?: string; heroCuts?: HeroCut[] }
/** heroes: exteriors heroes cut out of this chunk (heroCut.ts); heroShell: the cut shell triangles, for physics only */
export type ChunkResponse = { ok: true; mesh: ChunkMeshes; parseMs: number; heroes?: string[]; heroShell?: CutShell | null; dressing?: Dressing | null } | { ok: false; key: string; error: string };

const transfer = (m: MeshArrays) => [m.position.buffer, m.normal.buffer, m.color.buffer, m.index.buffer, ...(m.uv ? [m.uv.buffer] : []), ...(m.facade ? [m.facade.buffer] : []), ...(m.wallAO ? [m.wallAO.buffer] : [])];

/** the streets and what stands on them, sent once before the first chunk; without it chunks come undressed */
export interface DressInit { dress: { streets: DressStreet[]; avoid: Avoid[]; marks?: Mark[] } }
let dress: DressInit['dress'] | null = null;

self.onmessage = async (ev: MessageEvent<ChunkRequest | DressInit>) => {
  if ('dress' in ev.data) { dress = ev.data.dress; return; }
  const { key, url, chunkSize, terrainUrl, i, j, interiorsUrl, heroCuts } = ev.data;
  try {
    const t0 = performance.now();
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = readChunk(await res.arrayBuffer());
    await Promise.all([loadTerrain(terrainUrl), interiorsUrl ? loadOpenings(interiorsUrl) : undefined]);
    const ox = (i + 0.5) * chunkSize, oz = (j + 0.5) * chunkSize;
    if (heroCuts?.length) data.doors = stoopsOff(data.doors, heroCuts, ox, oz);
    const mesh = buildChunk(data, chunkSize, (x, z) => heightAt(ox + x, oz + z), ox, { oz, openings: interiorsUrl ? edgeOpenings : undefined, doorNear: interiorsUrl ? unitDoorNear : undefined, floors: interiorsUrl ? unitFloorsIn : undefined, groundOpenings: interiorsUrl ? groundOpeningsIn : undefined, overGone: interiorsUrl ? overGone : undefined });
    const cut = heroCuts?.length ? applyHeroCuts(mesh, heroCuts, ox, oz) : null;
    const dressing = dress ? buildDressing(data, chunkSize, (x, z) => heightAt(ox + x, oz + z), ox, oz, { ...dress, drips: acDrips, ground: mesh.ground, vents: STEAM_VENTS.filter((v) => v.kind === 'manhole'), openings: interiorsUrl ? edgeOpenings : undefined }) : null;
    const msg: ChunkResponse = { ok: true, mesh, parseMs: performance.now() - t0, heroes: cut?.heroes, heroShell: cut?.shell, dressing };
    (self as unknown as Worker).postMessage(msg, [...(dressing ? [dressing.curb.position.buffer, dressing.curb.normal.buffer, dressing.curb.facade!.buffer, dressing.curb.index.buffer, ...Object.values(dressing.decals).map((a) => a.buffer)] : []), ...(cut?.shell ? [cut.shell.position.buffer, cut.shell.index.buffer] : []), ...transfer(mesh.buildings), ...transfer(mesh.ground), ...transfer(mesh.buildingsLod1), ...transfer(mesh.props), ...mesh.detail.flatMap(transfer), ...transfer(mesh.spill), ...transfer(mesh.marquee), ...transfer(mesh.plugs), mesh.windows.buffer] as Transferable[]);
  } catch (e) {
    (self as unknown as Worker).postMessage({ ok: false, key, error: String(e) } satisfies ChunkResponse);
  }
};
