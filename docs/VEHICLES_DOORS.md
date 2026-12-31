# Getting in and out: doors, seats, feet

Code: `src/vehicles/doors.ts` (`doorData`, `onDoor`), `Vehicle.doorData`, `Vehicle.onDoor`, `Vehicle.setDoor`. Test: `tests/vehicles_doors.test.ts`.
The numbers are measured on the modeled car, so read them from the code; the table below is a print of them.

**Space:** the car's own. +x is its right, +y up from the road, and it faces **-z**. `vehicle.object.localToWorld(p)` gives the world.

| Need | Call |
|---|---|
| Everything about each seat | `vehicle.doorData` → `seat, side, kind, hinge, maxOpen, handle, pull, opening, stand, hip, cushion, feet, floor` |
| Open or shut a door | `vehicle.setDoor(seat, 0..1)`; it eases there at 5/s. `vehicle.doorOpen(seat)` is where it is now, `null` without a door |
| The handle as the door swings, in the world | `vehicle.onDoor(seat)`; `'pull'` for the inside pull; or any point `[x, y, z]` on the shut door |
| Same without a Vehicle | `doorData(spec, asset.lod0)`, `onDoor(data, point, open)` |

- **Angle:** `open * maxOpen` radians, `maxOpen` = 1.22 (70 degrees). The hinge is the door's front edge; the rear edge swings out.
- **kind:** `hinged`; `open` = a doorway without a door (the walk-in `walkin` and the mail van `courier`, whose driver sits on the right); `folding` = the bus's front door: two leaves that turn inward together, 1.5 rad each. The driver and the riders all use it, up steps at 0.45, 0.66 and 0.87 m, so `setDoor` with any seat, `carDoor` with `front_r`, moves both leaves. `handle` is the pole beside the steps, `pull` the push bar on the front leaf, and `maxOpen` is negative (inward). The bus's center door stays shut.
- **What moves with a door** (12-24): skin, card, armrest, pull, crank, window glass and its frame, lock knob, mirror, lettering. The rear doors of the four-door cars are now 0.71 to 0.97 m long and follow the wheel arch; before, they were 0.38 to 0.58 m and ended ahead of the seat.
- **Traffic:** `trafficRenderer.carDoor({ vehicle, door: 'rear_r' | 'rear_l' | 'front_r' | 'front_l', duration })` opens a door on a moving traffic car, holds it and shuts it within `duration` seconds (out in the first quarter, back in the last). It takes the sim's `carDoor` event as it is. The car must be drawn in full detail (the nearest few, about 22 m); the event moves it up in that queue. Farther off nothing shows. No extra draw.
- **Known wrong:** on `pumper` and `ladder` the seat is about 1 m ahead of the door. Both cabs are due to be rebuilt.
- `feet` are estimates for the soles (pedals for the driver, floor for the others), not measured on a body.

| Model | Seat | Kind | Hinge x, y, z | Handle x, y, z | Doorway z front, rear | Sill / top y | Hip x, y, z | Feet, left / right |
|---|---|---|---|---|---|---|---|---|
| bancroft | driver | hinged | -0.99, 0.61, -0.54 | -1.00, 0.86, 0.48 | -0.54, 0.64 | 0.28 / 1.34 | -0.38, 0.55, 0.45 | -0.51, 0.31, -0.03 / -0.30, 0.31, -0.03 |
| bancroft | rearLeft | hinged | -0.99, 0.61, 0.64 | -1.01, 0.86, 1.45 | 0.64, 1.62 | 0.28 / 1.34 | -0.38, 0.55, 1.40 | -0.48, 0.31, 0.98 / -0.28, 0.31, 0.98 |
| butterfly | driver | hinged | -0.99, 0.61, -0.54 | -1.00, 0.86, 0.48 | -0.54, 0.64 | 0.28 / 1.34 | -0.38, 0.55, 0.45 | -0.51, 0.31, -0.03 / -0.30, 0.31, -0.03 |
| butterfly | rearLeft | hinged | -0.99, 0.61, 0.64 | -1.01, 0.86, 1.45 | 0.64, 1.62 | 0.28 / 1.34 | -0.38, 0.55, 1.40 | -0.48, 0.31, 0.98 / -0.28, 0.31, 0.98 |
| bancroft_patrol | driver | hinged | -0.99, 0.61, -0.54 | -1.00, 0.86, 0.48 | -0.54, 0.64 | 0.28 / 1.34 | -0.38, 0.55, 0.45 | -0.51, 0.31, -0.03 / -0.30, 0.31, -0.03 |
| bancroft_patrol | rearLeft | hinged | -0.99, 0.61, 0.64 | -1.01, 0.86, 1.45 | 0.64, 1.62 | 0.28 / 1.34 | -0.38, 0.55, 1.40 | -0.48, 0.31, 0.98 / -0.28, 0.31, 0.98 |
| bancroft_cab | driver | hinged | -0.99, 0.61, -0.54 | -1.00, 0.86, 0.48 | -0.54, 0.64 | 0.28 / 1.34 | -0.38, 0.55, 0.45 | -0.51, 0.31, -0.03 / -0.30, 0.31, -0.03 |
| bancroft_cab | rearLeft | hinged | -0.99, 0.61, 0.64 | -1.01, 0.86, 1.45 | 0.64, 1.62 | 0.28 / 1.34 | -0.38, 0.55, 1.40 | -0.48, 0.31, 0.98 / -0.28, 0.31, 0.98 |
| tiverton | driver | hinged | -0.99, 0.57, -0.34 | -1.00, 0.76, 0.67 | -0.34, 0.83 | 0.32 / 1.26 | -0.38, 0.47, 0.58 | -0.51, 0.35, 0.10 / -0.30, 0.35, 0.10 |
| ferris | driver | hinged | -0.91, 0.56, -0.63 | -0.91, 0.75, 0.24 | -0.63, 0.40 | 0.30 / 1.30 | -0.38, 0.51, 0.30 | -0.51, 0.33, -0.18 / -0.30, 0.33, -0.18 |
| ferris | rearLeft | hinged | -0.91, 0.56, 0.40 | -0.92, 0.75, 1.06 | 0.40, 1.22 | 0.30 / 1.30 | -0.38, 0.51, 1.25 | -0.48, 0.33, 0.83 / -0.28, 0.33, 0.83 |
| homestead | driver | hinged | -0.99, 0.58, -0.48 | -1.00, 0.79, 0.54 | -0.48, 0.70 | 0.30 / 1.36 | -0.38, 0.55, 0.45 | -0.51, 0.33, -0.03 / -0.30, 0.33, -0.03 |
| homestead | rearLeft | hinged | -0.99, 0.58, 0.70 | -1.01, 0.79, 1.46 | 0.70, 1.62 | 0.30 / 1.36 | -0.38, 0.55, 1.40 | -0.48, 0.33, 0.98 / -0.28, 0.33, 0.98 |
| fareway | driver | hinged | -0.98, 0.58, -0.54 | -0.99, 0.79, 0.45 | -0.54, 0.61 | 0.31 / 1.39 | -0.38, 0.58, 0.38 | -0.51, 0.34, -0.10 / -0.30, 0.34, -0.10 |
| fareway | rearLeft | hinged | -0.98, 0.58, 0.61 | -1.00, 0.79, 1.21 | 0.61, 1.46 | 0.31 / 1.39 | -0.38, 0.58, 1.33 | -0.48, 0.34, 0.91 / -0.28, 0.34, 0.91 |
| ct40 | driver | folding | 1.29, 1.47, -5.32 | 0.68, 1.35, -4.20 | -5.33, -4.25 | 0.45 / 2.50 | -0.75, 1.55, -4.85 | -0.85, 0.87, -5.35 / -0.65, 0.87, -5.35 |
| ct40 | passenger | folding | 1.29, 1.47, -5.32 | 0.68, 1.35, -4.20 | -5.33, -4.25 | 0.45 / 2.50 | 0.60, 1.50, -2.50 | 0.50, 0.87, -3.00 / 0.70, 0.87, -3.00 |
| b60 | driver | hinged | -1.08, 1.17, -1.86 | -1.09, 1.55, -1.09 | -1.86, -0.93 | 0.72 / 2.36 | -0.48, 1.62, -1.55 | -0.61, 0.78, -2.10 / -0.40, 0.78, -2.10 |
| walkin | driver | open | -1.13, 0.90, -1.45 | -1.14, 1.18, -0.93 | -1.45, -0.77 | 0.55 / 2.69 | -0.55, 1.40, -1.00 | -0.68, 0.85, -1.55 / -0.47, 0.85, -1.55 |
| b80 | driver | hinged | -1.08, 1.17, -1.69 | -1.09, 1.55, -0.94 | -1.69, -0.78 | 0.72 / 2.36 | -0.48, 1.62, -1.55 | -0.61, 0.78, -2.10 / -0.40, 0.78, -2.10 |
| medic | driver | hinged | -1.01, 0.82, -1.22 | -1.01, 1.08, -0.68 | -1.22, -0.52 | 0.50 / 2.04 | -0.45, 1.25, -0.85 | -0.58, 0.56, -1.40 / -0.37, 0.56, -1.40 |
| pumper | driver | hinged | -1.24, 1.08, -1.89 | -1.24, 1.48, -1.35 | -1.89, -1.19 | 0.62 / 2.69 | -0.55, 1.75, -2.85 | -0.68, 0.68, -3.40 / -0.47, 0.68, -3.40 |
| ladder | driver | hinged | -1.24, 1.08, -2.29 | -1.24, 1.48, -1.75 | -2.29, -1.59 | 0.62 / 2.69 | -0.55, 1.75, -3.25 | -0.68, 0.68, -3.80 / -0.47, 0.68, -3.80 |
| courier | passenger | open | -0.93, 0.75, -0.95 | -0.94, 0.98, -0.49 | -0.95, -0.33 | 0.45 / 2.19 | -0.45, 1.10, -0.68 | -0.55, 0.75, -1.18 / -0.35, 0.75, -1.18 |
| scoop | driver | hinged | -1.01, 0.82, -1.17 | -1.01, 1.08, -0.63 | -1.17, -0.47 | 0.50 / 2.04 | -0.45, 1.25, -1.00 | -0.58, 0.56, -1.55 / -0.37, 0.56, -1.55 |
| van_coffee | driver | hinged | -1.01, 0.82, -1.02 | -1.01, 1.08, -0.48 | -1.02, -0.32 | 0.50 / 2.04 | -0.45, 1.25, -1.00 | -0.58, 0.56, -1.55 / -0.37, 0.56, -1.55 |
| stakebed | driver | hinged | -1.08, 1.17, -1.86 | -1.09, 1.55, -1.09 | -1.86, -0.93 | 0.72 / 2.36 | -0.48, 1.62, -1.55 | -0.61, 0.78, -2.10 / -0.40, 0.78, -2.10 |
| tanker | driver | hinged | -1.08, 1.17, -1.86 | -1.09, 1.55, -1.09 | -1.86, -0.93 | 0.72 / 2.36 | -0.48, 1.62, -1.55 | -0.61, 0.78, -2.10 / -0.40, 0.78, -2.10 |
| promenade | driver | hinged | -1.00, 0.59, -0.42 | -1.01, 0.81, 0.43 | -0.42, 0.59 | 0.31 / 1.30 | -0.38, 0.50, 0.42 | -0.51, 0.34, -0.06 / -0.30, 0.34, -0.06 |
| promenade | rearLeft | hinged | -1.00, 0.59, 0.59 | -1.01, 0.81, 1.13 | 0.59, 1.29 | 0.31 / 1.30 | -0.38, 0.50, 1.37 | -0.48, 0.34, 0.95 / -0.28, 0.34, 0.95 |
| hauler | driver | hinged | -1.01, 0.74, -0.94 | -1.01, 0.95, -0.15 | -0.94, 0.01 | 0.46 / 1.74 | -0.40, 1.00, -0.30 | -0.53, 0.52, -0.85 / -0.32, 0.52, -0.85 |
| bandbox | driver | hinged | -1.01, 0.71, -1.12 | -1.01, 0.93, -0.58 | -1.12, -0.42 | 0.42 / 1.94 | -0.45, 1.10, -0.62 | -0.58, 0.47, -1.17 / -0.37, 0.47, -1.17 |

Left side only (`courier`: its passenger side); the right side is the mirror image.
