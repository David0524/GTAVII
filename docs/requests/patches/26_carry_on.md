# Request 26: "Carry on" after a fail leaves the job (gameplay helper `src/gameplay/integration/carryOn.ts`, tested)
Three small edits to `src/mission/MissionRuntime.ts`:

```ts
import { CarryOnGuard } from '../gameplay/integration/carryOn';
// field
private carryOn = new CarryOnGuard();
const absMin = () => { const c = this.host.clock(); return dayIndex(c.date) * 1440 + c.minutes; }; // any monotonic game-minute count

// in fail(reason), where lastFailed is set:
{ const p = this.host.player(); this.carryOn.decline(a.def.id, p.x, p.z, absMin()); }

// in update(), before the auto / enter_interior begins:
if ((m.start.type === 'auto' || m.start.type === 'enter_interior') && this.carryOn.blocks(m.id, p.x, p.z, absMin())) continue;

// in retry() and begin():
this.carryOn.clear(m.id);
```
Test (in `tests/missions.test.ts`): fail M1, then Carry on, then stand still for 10 s: still not active. Move 35 m away
and back: active.
