#!/bin/bash
# pick.sh commit...: cherry-pick in order with res3; stops where a person has to look
for c in "$@"; do o=$(git -c merge.conflictStyle=diff3 cherry-pick $c 2>&1); if [ $? -ne 0 ]; then
  if echo "$o" | grep -qE "is now empty|nothing to commit"; then git cherry-pick --skip; echo "empty $c"; continue; fi
  if git status --short | grep -qE "^(DU|UD|AA|DD) "; then echo "STOP $c"; git status --short | grep -E "^(DU|UD|AA|UU) "; exit 1; fi
  F=$(git diff --name-only --diff-filter=U); if python3 -I "$(dirname "$0")/res3.py" $F; then git add -A .; git -c core.editor=true cherry-pick --continue >/dev/null 2>&1 || { echo "STOP $c (continue)"; git status --short | head -5; exit 1; }; echo "resolved $c: $F"; else echo "STOP $c: $F"; exit 1; fi
else echo "ok $c"; fi; done
