#!/bin/bash
# Shirts with a tie and the two suits, from nothing: rebuild_ties.sh <work dir> <python with numpy scipy numba pillow matplotlib bpy> [keep: cloth already hung]
# About 25 minutes. A suit takes its shirt's pictures at 2048, the shared shirts end at 1024: hence the order at the end.
set -e; W=$1; PY=$2; KEEP=$3; cd "$(dirname "$0")/../../.."; D=tools/characters/drape; X="npx tsx $D/export.ts"; mkdir -p $W/{man,nick,slim}/{exp,rest}
MAN=${MAN:-teddy} # whom the shared shirts hang on. Teddy: his neck is as long as Nick's; from a man of the street (neck 2 cm shorter) the collar stood up to Nick's chin
SLIM='{"weight":0.66,"muscle":0.6}'; SLOC='{"measure/measure-shoulder-dist-incr":0.5,"measure/measure-neck-circ-incr":-0.3,"neck/neck-scale-vert-incr":0.4,"torso/torso-scale-depth-incr":0.25,"measure/measure-waist-circ-incr":0.4,"armslegs/lr-hand-scale-incr":0.3,"head/head-scale-horiz-incr":0.3,"eyebrows/eyebrows-trans-forward":0.4}'
trousers() { [ -f $W/$1/trp.npz ] || { $PY $D/trousers.py $W/$1/rest $W/$1/tr.npz 7; $PY $D/trousers_kit.py $W/$1/tr.npz $W/$1/rest $W/$1/trp.npz; rm -f $W/$1/tr.npz; }; }
kitshirt() { TROUSERS=$W/man/trp.npz $PY $D/shirt_kit.py $W/man/exp $W/man/$1.npz $2 $3; }
if [ "$KEEP" != keep ]; then
  $X --who $MAN --kit mh_h_longshirt --out $W/man/exp; $X --who $MAN --kit mh_h_longshirt --q oldrest --out $W/man/rest; trousers man
  for s in longtie tie; do TROUSERS=$W/man/trp.npz $PY $D/shirt.py $W/man/exp $W/man/$s.npz 6 $s; done
fi
kitshirt longtie mh_h_longshirt_tie
N="$X --who char.nick_varelas --kit mh_h_longshirt_tie"
$N --out $W/nick/exp; $N --q oldrest --out $W/nick/rest; $N --macro "$SLIM" --locals "$SLOC" --out $W/slim/exp; $N --macro "$SLIM" --locals "$SLOC" --q oldrest --out $W/slim/rest
for p in "nick belly mh_nick_suit74" "slim suit mh_nick_navy"; do set -- $p; trousers $1
  [ "$KEEP" = keep ] || TROUSERS=$W/$1/trp.npz $PY $D/jacket.py $W/$1/exp $W/$1/jk.npz 6 $2
  TROUSERS=$W/$1/trp.npz $PY $D/jacket_kit.py $W/$1/exp $W/$1/jk.npz $3 7000; npx tsx tools/characters/ktx2-garments.ts $3 --force; echo "DONE $3"
done
KITTEX=1024 kitshirt tie mh_h_shirt_tie 3000; KITTEX=1024 kitshirt longtie mh_h_longshirt_tie
for k in mh_h_shirt_tie mh_h_longshirt_tie; do npx tsx tools/characters/ktx2-garments.ts $k --force; done; echo ALLDONE
