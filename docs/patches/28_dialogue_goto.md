# 28. Dialogue: honor line-level `goto` and negated `if` (narrative pass13, P1)

File: `src/mission/MissionRuntime.ts` (engine). Helper: `src/gameplay/meta/dialogueWalk.ts` (gameplay, tested in `dialogue_walk.test.ts`).

## The bug

- `runDialogue` follows a choice's `goto`, then walks straight down the array.
  - A branch's last line carries `"goto": "l_end"`, but nothing reads it, so every branch after the chosen one plays too.
  - In m01_offer, the player picks "No." and then hears l_hard, l_hard2, l_soft, l_soft2, l_who, l_who2 and l_end.
  - 188 line-level gotos in 39 scripts depend on this.
- `if` is read as a plain flag key: `st.flags[l.if]`.
  - Narrative's ed97a29b uses `"!flag.m01_witness_stopped"`. That looks up a flag literally named `!flag.…`, so the line is always skipped.

## The patch

```ts
import { lineIf } from '../gameplay/meta/dialogueWalk';
// DialogueLine: add  goto?: string;

for (let i = 0; i < d.lines.length; i++) {
  if (!live()) return;
  const l = d.lines[i];
  if (!lineIf(l.if, st.flags)) continue;               // was: if (l.if && !st.flags[l.if]) continue;
  if (l.choices?.length) { /* unchanged: the choice's goto sets i = byId.get(c.goto)! - 1 */ continue; }
  if (l.text) {
    const key = `${script}/${l.id}`;
    if (!(this.retrying && this.host.skip?.(key))) { this.host.heard?.(key); await this.host.say(l, script); }
  }
  if (l.goto && byId.has(l.goto)) i = byId.get(l.goto)! - 1;   // new: also taken when a retry skips the line
}
```

- The retry skip changes from `continue` to a guarded block, so a skipped line still takes its `goto`.
- Optional: add a step guard (`lines.length * 4`) against content loops.
- `walkDialogue` in the helper does the same walk, and the test runs every shipped script through it: no branch runs into a sibling.

## Test (engine side)

- m01_offer, pick 0 → l1–l5, c1, l_hard, l_hard2, l_end.
- A `"!flag.x"` line plays when x is unset.
