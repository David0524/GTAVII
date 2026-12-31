# esb.sh <built tree> <out> <jobs "time:views[:extra]" ...>
S=/tmp/claude-0/s/075469068258/scratchpad; cd /home/user/GTAVII; D=$1; O=$S/$2; shift 2; mkdir -p $O; export WAIT=1500 WIDTH=1920
(cd $S/$D && exec python3 -m http.server 8894 --bind 127.0.0.1 >/dev/null 2>&1) & P=$!; sleep 1
for j in "$@"; do IFS=/ read t v x <<< "$j"; npx tsx tools/exteriors/fifth_shots.ts $O $t $v 8894 ${TIER:-high} "clouds=clear&story=0$x" >> $O/log.txt 2>&1; echo "$t $v $?"; done; kill $P; echo done
