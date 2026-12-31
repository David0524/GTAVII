# bldR.sh <out tree>: head merged with weather and crowd, built for pictures
S=/tmp/claude-0/s/075469068258/scratchpad; cd $S/dev; H=$(git -C /home/user/GTAVII rev-parse ${2:-HEAD}); git reset -q --hard $H; git clean -fdq src tests tools public; sed -i 's/LISLE_DOOR = false/LISLE_DOOR = true/' src/world/exteriors/fifth/index.ts; git -c user.name=t -c user.email=t@t commit -qam lisle
for b in eedd7479d 6322dfd4e; do git merge --no-commit --no-ff $b >/dev/null 2>&1; for f in $(git diff --name-only --diff-filter=U); do case $f in docs/*|tools/exteriors/*) git checkout --ours -- $f;; *) echo CONFLICT $b $f; git show :1:$f > ../b.txt; git show :2:$f > ../o.txt; git show :3:$f > ../t.txt; git merge-file -p --theirs ../o.txt ../b.txt ../t.txt > $f;; esac; done; git add -A; git -c user.name=t -c user.email=t@t commit -qm merged; done
npx vite build --outDir ../$1 --emptyOutDir > ../br.log 2>&1; echo build $1 $? $H
python3 - $1 <<'P'
import json,sys
p='/tmp/claude-0/s/075469068258/scratchpad/%s/data/interiors/index.json'%sys.argv[1]; d=json.load(open(p)); ids={1556,1925,662,1441,1364,1036,1623,4369,4155,4030,494,4080,2066,3981,2655,3317,1055,2835,2834,4130,536,2433,3325,4910,947,948,900032}
def go(o):
    if isinstance(o,list):
        if len(o)>14 and type(o[0]) is int and o[0] in ids and isinstance(o[14],list): o[14]=[]; return
        for v in o: go(v)
    elif isinstance(o,dict):
        for v in o.values(): go(v)
go(d); json.dump(d,open(p,'w'),separators=(',',':'))
P
