#!/bin/sh
# bake one dish, pack, photograph in its room: go.sh <dish> <scan.glb|-> <out dir> [shots args]   (S = work folder with bl/ and bake/)
set -e; d=$1; scan=$2; o=$3; shift 3; $S/bl/bin/python tools/food/$d.py $scan $S/bake 2>&1 | grep -v "INFO\|^$" ; cp $S/bake/$d.bin public/food/; python3 tools/food/pack.py $S/bake public/food
timeout 100 node tools/food/shots.mjs --out $o "$@" 2>&1 | cut -c1-600
