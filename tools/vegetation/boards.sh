#!/usr/bin/env bash
# Vegetation boards: tiers x views x times at Madison Square, in game, WebGL2 headless (tools/vegetation/shoot.ts).
#   bash tools/vegetation/boards.sh <out_dir> [tiers="ultra high low"] [times="15:00 20:15"]
set -e
OUT=${1:?out dir}; TIERS=${2:-"ultra high low"}; TIMES=${3:-"15:00 20:15"}
declare -A CAM=(
  [close]="33.3,1.7,-141.7,-54.5,22"     # under a plane (40.3, -146.7), looking up into the crown
  [mid]="40,1.7,-160,30,6"               # inside the park, along the lawn
  [far]="60,170,-320,180,-45"           # elevated, ~230 m from the park centre: street-level 250 m sightlines are blocked by the canyon
)
shots=()
for q in $TIERS; do for v in ${VIEWS:-close mid far}; do for t in $TIMES; do
  shots+=("${q}_${v}_${t/:/}|quality=$q&cam=${CAM[$v]}&time=$t")
done; done; done
npx tsx tools/vegetation/shoot.ts "$OUT" --page index.html --wait 5000 "${shots[@]}"
