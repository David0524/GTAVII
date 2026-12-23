# Street crowd: progress

Owner: the street crowd chat (`claude/crowd-74`). Scope: mid ring, far ring, the hand-over between rings, variety. Files: `src/characters/crowd/*`, `tools/crowd/*`.

## Step 1a: near builds that never arrived (2026-12-23)

- **Seen by players:** yes. People stood at mid detail right in front of the camera for as long as they lived; one was 0.7 m away for 145 s.
- **Cause:** `requestNear` waits for the head to load, then read `a.id`. The sim reuses its `PedView` objects, so by then `a` was another ped. The build went out under that ped's id (logged: 154 sent as 155, 282 as 284), the reply was dropped, and the right person stayed `pending` for good. It needs a head that isn't cached yet; it doesn't depend on machine speed.
- **Fix:** the id and archetype are taken when the request is made (`?oldnearid`: before). The worker answers every request (`buildFailed`, retried after 5 s), and a request unanswered for 20 s is asked again (`?neartimeout=` s). `crowdStats.nearFailed` / `nearRetries` count them.
- **Checked:** engine head 1ac827927 plus this change, High, WebGL2 on SwiftShader, 23rd & 5th, one run: nobody left waiting at +20 s, 0 failures, 0 retries (the timeout never fired, so the id fix alone did it). Before: 2 stuck in each of two runs.
- **For engine:** `docs/crowd/step1-stuck-builds-on-1ac827927.patch`.

## Baseline: who is at low detail within 15 m

`tools/crowd/probe.ts`: every on-screen person within 15 m, logged on every crowd update. Engine head 1ac827927 before the fix, default spawn, one run each. SwiftShader is slow, so "waiting" is worse here than on a real desktop; "over the limit" is not affected by speed.

| tier | full detail | over the near limit | waiting for a build |
|---|---|---|---|
| High (limit 10) | 315 | 299 | 108 |
| Ultra (limit 14) | 420 | 236 | 76 |

Still open: the people over the limit.
