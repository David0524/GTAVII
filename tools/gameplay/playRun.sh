#!/bin/bash
# play.sh <run name> <mission> <quality> [extra env...]: a tree of its own for each run (vite serves one preview per folder), then the story bot
set -e; N=$1; M=$2; Q=$3; shift 3; T=/home/user/play/trees/$N; O=/home/user/play/runs/$N; rm -rf "$T"; mkdir -p "$T" "$O"; cp -al /home/user/play/c/dist "$T/dist"; cp -a /home/user/play/c/content /home/user/play/c/tools /home/user/play/c/vite.config.ts /home/user/play/c/SHA "$T/"
for x in node_modules src public package.json; do ln -sfn /home/user/gtavii/$x "$T/$x"; done; cd "$T"; cp SHA "$O/SHA"; set +e
env BOT_QUALITY=$Q BOT_SAVE=/home/user/gtavii/docs/mission_play_c/saves/save_m$M.t74save.json BOT_TRACE=1 BOT_MEM=1 BOT_PLAY=1 BOT_FAIR=1 BOT_SEED=1974 BOT_STRICT=start "$@" node tools/gameplay/storyRun.cjs "$T" "$O" ${M%%_*} ${M%%_*} 110 > "$O/run.log" 2>&1; echo "exit $?"; rm -rf "$T"; grep -vE "  mem|  trace" "$O/run.log" | tail -30 | cut -c1-700
