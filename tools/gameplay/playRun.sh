#!/bin/bash
# play.sh <run name> <mission[_tag]> <quality> [extra env...]: a folder of its own for each run (vite serves one preview per folder), then the story bot.
# BASE: a built checkout; SAVES: where storySave.cjs put its files
set -e; N=$1; M=$2; Q=$3; shift 3; BASE=${BASE:-/home/user/play/set2}; SAVES=${SAVES:-/home/user/play/saves}; T=/home/user/play/trees/$N; O=/home/user/play/runs/$N; rm -rf "$T"; mkdir -p "$T" "$O"; cp -al "$BASE/dist" "$T/dist"; cp -a "$BASE/content" "$BASE/tools" "$BASE/vite.config.ts" "$T/"
for x in node_modules src public package.json; do ln -sfn "$BASE/$x" "$T/$x"; done; git -C "$BASE" rev-parse --short HEAD > "$O/SHA"; cd "$T"; set +e
env BOT_QUALITY=$Q BOT_SAVE=$SAVES/save_m$M.t74save.json BOT_TRACE=1 BOT_MEM=1 BOT_PLAY=1 BOT_FAIR=1 BOT_SEED=1974 BOT_STRICT=start "$@" node tools/gameplay/storyRun.cjs "$T" "$O" ${M%%_*} ${M%%_*} 110 > "$O/run.log" 2>&1; echo "exit $?"; rm -rf "$T"; grep -vE "  mem|  trace" "$O/run.log" | tail -30 | cut -c1-700
