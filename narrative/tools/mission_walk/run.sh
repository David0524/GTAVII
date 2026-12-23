#!/bin/bash
# Walk all 32 missions and the side pieces through the real MissionRuntime with a simulated player (no browser).
#   narrative/tools/mission_walk/run.sh <git ref of the runner> [patch]
# "patch" applies runner.patch first. Content is read from this checkout.
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../../.." && pwd); D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
cd "$R"; git archive "$1" src/mission src/gameplay/missions src/gameplay/integration/carryOn.ts src/world/Clock.ts public/data/streets.json public/data/world.json | tar x -C "$D"
{ git grep -oh "'interior\.[a-z_0-9]*'" "$1" -- src/interiors/gen src/interiors/heroChildren.ts; } | tr -d "'" | sort -u > "$D/rooms.txt"
cd "$D"; [ "$2" = patch ] && patch -sp1 < "$H/runner.patch"
cp "$H"/*.ts .; sed -i -E "s#from '(\.[^']+)'#from '\1.ts'#" src/mission/*.ts src/gameplay/missions/*.ts src/gameplay/integration/carryOn.ts src/world/Clock.ts
export CONTENT="$R/content/"; N="node --experimental-transform-types --no-warnings"
hold=; [ "$2" = patch ] && hold=1
for idle in 0 3; do echo "== campaign, $idle idle days after each mission"; HOLD=$hold $N campaign.ts asis $idle | grep -v "scene not play"; done
echo "== side pieces"; $N side.ts; echo "== locked choices"; $N ends.ts
