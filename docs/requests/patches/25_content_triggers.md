# Request 25: narrative's trigger files in the live game (gameplay side done: 78c76f2a, wiring helper 2c… see the commit below)
Gameplay owns the rules (conditions, cooldowns, the overhear real-time floor) and the routing
(`src/gameplay/integration/contentTriggers.ts`, tested in `content_triggers.test.ts`). The engine needs one call, made
once both `missions` (MissionRuntime) and `gp` (gameplay) exist, e.g. next to the MissionGlue setup in `main.ts`:

```ts
import { wireContentTriggers } from './gameplay/integration/contentTriggers';
const triggerFiles = import.meta.glob('/content/triggers/*.json', { eager: true, import: 'default' });
wireContentTriggers(gp.g, {
  files: triggerFiles,
  resolve: (ref) => { const p = missions.resolve(ref); return p ? [p.x, p.z] : null; },
  flag: (f) => !!missionState().flags[f],          // the save's narrative flags
  weather: () => worldClock.weather,
  overhear: (o) => audioGlue?.audio.dialogue.overhear({ script: o.script, at: { x: o.at[0], y: heightAt(o.at[0], o.at[1]) + 1.6, z: o.at[1] }, radius: o.radius, falloff: o.falloff }),
  encounter: (spec, spot, done) => { /* start the encounter (as enc_ev); call done() when it ends */ done(); },
});
```
- `overhear` may return a promise; the slot frees when it settles (or after 60 s, so a voice that never settles can't
  hold it). Returning nothing frees it at once.
- Until encounters have a starter, `done()` straight away is fine: the overheard talk is the part that's missing live.
