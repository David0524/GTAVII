#!/bin/bash
# Walk all 32 missions and the side pieces through the real MissionRuntime with a simulated player (no browser).
#   narrative/tools/mission_walk/run.sh <git ref of the runner>
# Content is read from this checkout. Gameplay's permanent version is tests/storyWalk.test.ts on its branch.
set -e
H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$H/../../.." && pwd); D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
cd "$R"; git archive "$1" src/mission src/gameplay/missions src/gameplay/integration/carryOn.ts src/world/Clock.ts public/data/streets.json public/data/world.json | tar x -C "$D"
{ git grep -oh "'interior\.[a-z_0-9]*'" "$1" -- src/interiors/gen src/interiors/heroChildren.ts; } | tr -d "'" | sort -u > "$D/rooms.txt"
cd "$D"
cp "$H"/*.ts .; sed -i -E "s#from '(\.[^']+)'#from '\1.ts'#" src/mission/*.ts src/gameplay/missions/*.ts src/gameplay/integration/carryOn.ts src/world/Clock.ts
export CONTENT="$R/content/"; N="node --experimental-transform-types --no-warnings"
for idle in 0 3 40; do echo "== campaign, $idle idle days after each mission"; HOLD=1 $N campaign.ts asis $idle | grep -v "scene not play"; done
echo "== side pieces"; $N side.ts; echo "== locked choices"; $N ends.ts
