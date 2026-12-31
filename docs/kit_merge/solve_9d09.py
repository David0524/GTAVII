#!/usr/bin/env python3
"""Mission play, 31 December: the conflicts of gameplay's set 5cb7c7ce4 (with mission play on top) and KIT 9d09e5531, solved as far as they need no decision.
Run it in the working tree right after `git merge 9d09e5531` has stopped with its 28 conflicts. It leaves these alone:
  src/main.ts (17 places; two ladder systems, engine/ladders.ts and engine/Ladders.ts: one has to go),
  public/data/interiors/index.json, cuts.json and three baked room lights (take integration's, see what gameplay's a14b57564 and c50509927 repaired, then
  tools/interiors/bakeCuts.ts), public/data/ui/licences.json (made by a tool).
Not checked beyond that: no types, no tests were run on the result, because main.ts was still open."""
import re
R = re.compile(r"<<<<<<< HEAD\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n", re.S)

def res(path, choices):  # 'o': set and missions, 't': integration, 'ot': both, a function: (ours, theirs) -> text
    s = open(path).read(); it = iter(choices)
    def f(m):
        c, o, t = next(it), m.group(1), m.group(2)
        return c(o, t) if callable(c) else {'o': o, 't': t, 'ot': o + t}[c]
    s, n = R.subn(f, s); assert n == len(choices), (path, n); open(path, 'w').write(s)

def licenses(o, t):  # integration's line for the shirts, ours for Nick's coat, the food table
    l = o.split('\n'); return t + l[0][l[0].index('`mh_nick_navy`'):] + '\n' + '\n'.join(l[1:])

res('.gitignore', ['t', 't'])
res('docs/licenses/ASSETS.md', [licenses])
# the lens round cars is integration's; that it stays in the room with him is ours
res('src/camera/overCars.ts', ['t'])
res('src/camera/ThirdPersonCamera.ts', [
    lambda o, t: '/** the shortest arm the lens is given to be in the room with him (m) */\nconst INDOOR_ARM = 1.1;\n' + t,
    lambda o, t: o.replace("return { f, fb, hit: !!h, by };", "return { f, fb, hit: !!h || by === 'car', by };"), 't'])
res('src/characters/index.ts', ['t']); res('src/characters/render/roomPeople.ts', ['t']); res('src/characters/crowd/templateBuild.ts', ['t'])
res('src/characters/anim/authored.ts', [lambda o, t: o.split('\n')[0] + '\n' + t.replace("shape === 'pinch' ? [18, 18] : [30, 22]", "shape === 'pinch' ? [18, 18] : shape === 'hold' ? [26, 22] : [30, 22]")])
res('src/characters/Character.ts', [
    lambda o, t: t.replace('type CastPropId }', 'type CastPropId, type ClubKind }'), 't',
    lambda o, t: t.replace('KNEE_SOFT, alignToNormal', 'KNEE_SOFT, lookAt as ikLookAt, alignToNormal'), 't',
    lambda o, t: t.replace('setHands(l, r)', 'setHands(this.shaped.l ?? l, this.shaped.r ?? r)')])
res('src/interiors/build.ts', ['t', 'o'])
res('src/interiors/gen/food.ts', [lambda o, t: '\n'.join(o.split('\n')[:2]) + '\n' + '\n'.join(t.split('\n')[1:])])
res('src/interiors/kit/seventies.ts', ['t'])  # clerkStool: nothing calls it any more
res('src/interiors/roomLight.json', ['t', 't'])
res('src/interiors/runtime/Interiors.ts', ['o', 'o'])
res('src/render/asyncLinks.ts', [lambda o, t: t.replace("run: number }>(); let runs = 0;", "run: number }>(), whose = new Map<Promise<unknown>, unknown>(); let runs = 0;") + o.split('\n')[2] + '\n'])
res('src/ui/index.ts', ['o']); res('src/ui/data/credits.ts', ['o'])  # the credits come from content/credits.json: see that integration's new lines are in it
res('tests/perfInteriorsWant.test.ts', ['o']); res('tests/slotRoles.test.ts', ['o'])
res('tests/credits.test.ts', [lambda o, t: "import fs, { existsSync, readFileSync } from 'node:fs';\n" + o.split('\n')[0] + '\n', 'ot'])
res('tools/interiors/bakeCuts.ts', ['ot', 'ot'])
