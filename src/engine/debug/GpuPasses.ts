import type * as THREE from 'three/webgpu';

/**
 * Per-pass GPU time from three's timestamp queries (?bench=1 / ?gpu=1).
 *
 * three r187 keys each render call's timestamp as `r:<frameCalls>:<contextId>:f<frame>` and only reports a sum per
 * frame. We label every call when its uid is assigned (Backend.updateTimeStampUID, which runs inside _renderScene
 * after frameCalls increments) using a stack of what _renderScene is drawing, then sum the resolved durations
 * by label. Labels:
 * - post quads by QuadMesh name with the "[ ... ]" suffix dropped (AO, TRAA, Bloom, ...);
 * - the main scene through the main camera: "scene", or "normals pre-pass" for an MRT without velocity
 *   (the Ultra GTAO pre-pass);
 * - the main scene through any other camera: "shadows";
 * - anything else: "other: <name|type>" (thumbnails, PMREM, cube cameras).
 */
type Rec = { scene: THREE.Object3D; camera: THREE.Camera; mrt: unknown };

export class GpuPasses {
  /** label -> per-frame GPU ms samples (one per resolved frame) */
  private samples = new Map<string, number[]>();
  private labels = new Map<string, string>();
  private stack: Rec[] = [];
  private on = true;
  readonly available: boolean;

  constructor(private renderer: THREE.WebGPURenderer, private mainScene: THREE.Scene, private mainCamera: () => THREE.Camera) {
    const r = renderer as unknown as { _renderScene: (s: THREE.Object3D, c: THREE.Camera, ...a: unknown[]) => unknown; getMRT(): unknown; backend: { trackTimestamp?: boolean; updateTimeStampUID(rc: unknown): void; get(rc: unknown): { timestampUID?: string } } };
    this.available = !!r.backend.trackTimestamp;
    if (!this.available) return;
    const orig = r._renderScene.bind(renderer), stack = this.stack;
    r._renderScene = (s, c, ...a) => { stack.push({ scene: s, camera: c, mrt: r.getMRT() }); try { return orig(s, c, ...a); } finally { stack.pop(); } };
    const be = r.backend, origUid = be.updateTimeStampUID.bind(be);
    be.updateTimeStampUID = (rc) => {
      origUid(rc);
      const top = stack[stack.length - 1], uid = be.get(rc).timestampUID;
      if (this.on && top && uid?.startsWith('r:')) this.labels.set(uid, this.label(top));
    };
  }

  private label(t: Rec): string {
    const s = t.scene as THREE.Object3D & { isQuadMesh?: boolean; material?: { name?: string } };
    if (s.isQuadMesh) return (s.name || s.material?.name || 'post quad').replace(/\s*\[.*$/, '').trim() || 'post quad';
    if (s === this.mainScene) {
      if (t.camera !== this.mainCamera()) return 'shadows';
      const m = t.mrt as { outputNodes?: Record<string, unknown> } | null;
      return m?.outputNodes && !('velocity' in m.outputNodes) ? 'normals pre-pass' : 'scene';
    }
    return `other: ${s.name || s.type}`;
  }

  /** Call after renderer.resolveTimestampsAsync() resolves: folds the pool's per-uid durations into per-label frames. */
  collect() {
    if (!this.available) return;
    const pool = (this.renderer as unknown as { backend: { timestampQueryPool?: Record<string, { timestamps?: Map<string, number> } | undefined> } }).backend.timestampQueryPool?.render;
    const ts = pool?.timestamps; if (!ts || !ts.size) return;
    const perFrame = new Map<string, Map<string, number>>(); // frame -> label -> ms
    for (const [uid, ms] of ts) {
      const lab = this.labels.get(uid) ?? 'unlabelled', f = uid.slice(uid.lastIndexOf(':f') + 2);
      let m = perFrame.get(f); if (!m) perFrame.set(f, (m = new Map()));
      m.set(lab, (m.get(lab) ?? 0) + ms);
    }
    for (const m of perFrame.values()) for (const [lab, ms] of m) { let a = this.samples.get(lab); if (!a) this.samples.set(lab, (a = [])); a.push(ms); if (a.length > 600) a.shift(); }
    if (this.labels.size > 20000) { const keep = [...this.labels].slice(-4000); this.labels = new Map(keep); }
  }

  reset() { this.samples.clear(); }
  pause(p: boolean) { this.on = !p; }

  /** Median GPU ms per frame for each label, largest first. */
  table(): { label: string; ms: number; n: number }[] {
    const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] ?? 0; };
    return [...this.samples].map(([label, a]) => ({ label, ms: med(a), n: a.length })).sort((x, y) => y.ms - x.ms);
  }

  text(): string {
    if (!this.available) return 'gpu passes: timestamp queries unavailable (needs WebGPU "timestamp-query" or WebGL EXT_disjoint_timer_query_webgl2)';
    const t = this.table(); if (!t.length) return 'gpu passes: no samples (timestamps were requested but none resolved: this browser/driver likely lacks timer queries, e.g. WebGL without EXT_disjoint_timer_query_webgl2)';
    const total = t.reduce((s, r) => s + r.ms, 0);
    return ['gpu passes (median ms per frame, timestamp queries):', ...t.map((r) => `  ${r.label.padEnd(20)} ${r.ms.toFixed(2).padStart(6)} ms  (${r.n} frames)`), `  ${'sum of medians'.padEnd(20)} ${total.toFixed(2).padStart(6)} ms`].join('\n');
  }
}
