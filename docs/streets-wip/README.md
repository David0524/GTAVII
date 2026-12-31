# Streets on the map step

`mapstep.bundle`, branch `streets-mapstep`: integration's `nextfifth` 86f96e83e with streets eb186c032 merged in and everything set out again on the new houses. To take it, both of those commits must be present:

    git fetch docs/streets-wip/mapstep.bundle streets-mapstep:streets-mapstep

Checked: type check clean; full suite 7,136 tests, 6 failed. The same six fail on 86f96e83e without streets (rooms, doors, one room's traced light).

**Files beyond streets' own code:** chunks -1_-1 and 0_-1 (corners at Fifth and W 23rd), -3_-10 and -4_-10 (Times Square north of W 46th), `furniture.json`, `curbtrash.json`, `shopwork.json`, `busstops.json`, `lanes.bin`.

**On a later map:** keep that map's version of these files, then run in this order. The furniture-to-lanes part was run twice with the same files as a result.

    npx tsx tools/streets/northGround.ts --write
    npx tsx tools/streets/corners.ts -18 -32 30 --write
    npx tsx tools/streets/heraldTip.ts --write      (new since the bundle)
    npx tsx tools/vegetation/lawns.ts               (after heraldTip: soil, and the fences' sides, which go by their place in the list)
    npx tsx tools/streets/sideDashes.ts --write     (new since the bundle: 134 chunks, paint only)
    npx tsx tools/streets/furniture.ts --write
    npx tsx tools/streets/curbTrash.ts
    npx tsx tools/exteriors/heraldbays.ts '^tl' > /tmp/bays.json
    npx tsx tools/streets/shopWork.ts /tmp/bays.json content/exteriors/garment_doors.json
    npx tsx tools/streets/busSigns.ts --write
    npm run -s data:lanes

Greeley Square's newsstand belongs at -314.85, -755.4. On maps from before the engine's 381563dd0 a house is in the way, and the tool steps it aside to -316.24, -752.85; run on a newer map, it goes to its own place.
