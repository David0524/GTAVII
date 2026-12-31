#!/bin/sh
# The finished voice files (24 kHz Opus, their index and mouth timings) live on a branch of their own, claude/audio-voices-74, never on a code branch
# (the owner's yes: 30 December 2026). A machine that goes away then costs a few minutes of recording.
#   tools/audio/push-voices.sh push <work dir> [every s]    what is new, now, or again and again until the recorder has ended
#   tools/audio/push-voices.sh fetch                        put them in public/audio/voice_kokoro; the recorder goes on where they stop
set -eu
B=claude/audio-voices-74; V="$(git rev-parse --show-toplevel)/public/audio/voice_kokoro"
case "$1" in
fetch) git fetch -q origin "$B"; mkdir -p "$V"; git archive FETCH_HEAD | tar -x -C "$V"; echo "$(ls "$V" | grep -c webm) banks in $V";;
push) W="$2"; [ -d "$W/.git" ] || { U="$(git remote get-url origin)"; git init -q -b "$B" "$W"; git -C "$W" remote add origin "$U"; if git -C "$W" fetch -q --depth 1 origin "$B" 2>/dev/null; then git -C "$W" reset -q --hard FETCH_HEAD; fi; }
  git -C "$W" config user.name "$(git config user.name || git log -1 --format=%an)"; git -C "$W" config user.email "$(git config user.email || git log -1 --format=%ae)"
  while :; do
    LIVE=0; pgrep -f 'voices.ts --engine kokoro --masters' >/dev/null && LIVE=1
    if [ -f "$V/manifest.json" ]; then cp -u "$V"/*.webm "$V/manifest.json" "$V/lips.json" "$W/"
      for f in "$W"/*.webm; do [ -f "$V/${f##*/}" ] || rm "$f"; done
      [ -f "$W/README.md" ] || printf '%s\n' "# Voices of Tenderloin '74" "" "Generated speech (Kokoro-82M, Apache-2.0, stock voices; no real person is imitated). Made by tools/audio/voices.ts on claude/audio-tenderloin-74; fetch with tools/audio/push-voices.sh fetch." > "$W/README.md"
      git -C "$W" add -A; if ! git -C "$W" diff --cached --quiet; then git -C "$W" commit -q -F - <<M
Voices: $(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1])).totals;console.log(`${t.lines24k} lines, ${t.banks} files, ${(t.opus/1048576).toFixed(0)} MB`)' "$W/manifest.json")

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01H4ZSJ6zQP5er585qGhpRft
M
      fi
      n=0; until git -C "$W" push -q -u origin "$B"; do n=$((n+1)); [ $n -ge 4 ] && { echo "push failed, next round"; break; }; sleep $((2 ** n)); done; git -C "$W" log -1 --format='%h %s'; fi
    [ "${3:-0}" -gt 0 ] && [ $LIVE = 1 ] || break; sleep "$3"
  done;;
esac
