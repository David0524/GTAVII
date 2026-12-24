#!/bin/sh
# bake and look, no game: look.sh <dish> <scan> "<el az dm step>" ... with TILES set
d=$1; scan=$2; shift 2; timeout 110 $S/bl/bin/python tools/food/$d.py $scan $S/bake 2>&1 | grep -E "Error|KB|pieces|, line" ; i=0
for a in "$@"; do set -- $a; $S/bl/bin/python tools/food/check.py $S/bake/$d.bin $S/c$i.png $1 $2 $3 $4 $TILES >/dev/null 2>&1 & i=$((i+1)); done; wait
$S/bl/bin/python -c "
from PIL import Image
s=Image.new('RGB',(900,650*$i))
for i in range($i): s.paste(Image.open(f'$S/c{i}.png').convert('RGB'),(0,i*650))
s.save('$S/p.jpg')"
