`side_houses.json` here is the side street table for engine's map a8c5f39fe ("Chelsea: ten houses give way…"), written on 2026-12-31. When that map is in the branch:

    cp tools/exteriors/chelsea/next/side_houses.json src/world/exteriors/chelsea/side_houses.json
    sed -i 's/BATCH3 = false as boolean/BATCH3 = true as boolean/' src/world/exteriors/chelsea/parts.ts

If engine's map has moved on since, write the table again instead (head of tools/exteriors/chelsea/side.py). Then delete this folder.
