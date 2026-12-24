# Every vehicle against the six photoreal checks (2026-12-24)

Checks: docs/briefs/PHOTOREAL_STANDARD.md. **yes** = seen and right, **part** = seen, with the fault named, **no** = seen and wrong,
**?** = not checked. Everything so far is WebGL2 on High. No model has been seen on WebGPU or on Ultra, so check 1 is at best "part".

| Model | 1 In-game picture | 2 Four lights | 3 Three distances | 4 Beside a modern photo | 5 Film | 6 Budget |
|---|---|---|---|---|---|---|
| bancroft_cab (taxi) | part: Madison, High | part: noon and night; rain and golden hour ? | part: 4-15 m near and as traffic | ? | ? | ? |
| b60 box truck | part: Madison, High | part: noon | part | ? | ? | ? |
| walkin step van | part: Madison, before the windshield fix | part: noon | part | ? | ? | ? |
| bandbox van | part: Madison, High | part: noon | part | ? | ? | ? |
| bancroft, butterfly, tiverton, ferris, homestead, promenade, fareway | ? as the subject; seen in traffic | part: lot day and night | part: 10 m and from above | ? | ? | ? |
| bancroft_patrol | ? | part: lot | part | ? | ? | ? |
| ct40 bus | ? as the subject; seen in traffic | part: lot | part: riders are flat cards | ? | ? | ? |
| stakebed, tanker, scoop, van_coffee, hauler, medic, courier | ? | part: lot | part | ? | ? | ? |
| b80 garbage truck | ? | part: lot | **no**: blank back, lettering broken over the ribs | ? | ? | ? |
| pumper, ladder | ? | part: lot | **no**: bare red boxes, no pump panel, hoses, lockers or tail lamps to speak of; the ladder truck says ENGINE | ? | ? | ? |

No model passes all six. "Lot" pictures (all 22, front, rear and from above, day and night) are from build 73c26af60.

## Order of work

1. What fills the street: taxi, sedans, bus, box truck, vans. Missing for all: rain, golden hour, WebGPU, Ultra, film, a modern photo beside each, drivers.
2. b80: the hopper and packer at the back, lettering between the ribs.
3. pumper and ladder: rebuild the bodies from photographs (none in the repo yet, see docs/refs/vehicles.md).
