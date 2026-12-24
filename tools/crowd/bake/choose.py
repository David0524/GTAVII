#!/usr/bin/env python3
"""Choose the crowd pool from judge.py's measures and the by-eye list below: choose.py <judge.json> <out: reject.json>
Numbers are bake indices. Looked at: 0-249 on characters a5d160192, kept ones and the women of 250-459 on 00948156f, all kept ones again
on 792250e2e (straight trousers, 2026-12-23): give that bake's judge.json.
A new bake with other outfits must be judged again. choose.py <judge.json ...> <out>"""
import collections, json, sys
J = {int(k): v for f in sys.argv[1:-1] for k, v in json.load(open(f)).items()}
EYE = {  # looked at front and side, one by one
 'not clearly adult at a glance': [8, 34, 44, 436, 82, 87, 89, 96, 99, 147, 154, 194, 211, 240, 247,
   # small in a short dress, or with a ponytail or shorts: a girl at a glance, whatever her age
   9, 97, # (seen in the street from behind)
   104, 116, 335, 374, 380, 435, # (from behind: ponytail and a short skirt, or small in a plain white dress)
   69, 71, 129, 184, 249, 269, 272, 277, 284, 286, 320, 326, 329, 333, 376, 395, 396, 397, 405, 424, 427, 433, 443, 452,
   # 24 Dec, all looked at again standing and sitting at 3 m; the rule in src/characters/body/adult.ts catches the rest
   2011, 2031, 2098, 2128, 2165, 2363, 465, 462, 510, 534, 554, 561, 983, 177, 137, 134, 252, 308, 22, 275, 302, 242, 149, 159, 212, 196, 124, 1401, 1415],
 'bare calves through the trousers': [131], 'the headscarf reads as a helmet': [306],
 'torn hem: the shirt and the skirt or trousers cut through each other': [108], # (108 seen in the street, all measured for it)
 'all in white (whites are to be rare)': [132],
 'face another colour than the arms': [138],
 'stripes swirl': [29, 41, 176, 205],
 'hair silhouette lost (big afro)': [61, 226, 239],
 'light waist band': [57, 63],
 'bald crown: the fringe reads as a headband': [40, 107, 113, 119, 142, 202],  # seen in the street
}
rej = {i: why for why, ids in EYE.items() for i in ids}
def no(i, why): rej.setdefault(i, why)
for i, o in J.items():
    if o['hem'] >= .27: no(i, 'ballooning hems')
    if o['band'] > 40: no(i, 'light waist band')
    if o['hair'] < .78: no(i, 'hair slab')
    if o['sex'] == 'F' and o['age'] < 30 and o['H'] < 1.6 or o['sex'] == 'M' and o['age'] < 30 and o['H'] < 1.66: no(i, 'young and small')
    if o['head'] == 'Male_Adult_02' and o['age'] > 45: no(i, 'face younger than the person')
loud = [i for i in J if i not in rej and J[i]['s'] > .5 and J[i]['v'] > .3 and not 190 < J[i]['h'] < 260 or i in (5, 46, 178, 228) and i not in rej]
for i in loud[5:]: no(i, 'enough loud trousers and skirts')
# no scanned face more than 8 times: the smallest hems stay
by = collections.defaultdict(list)
for i, o in J.items():
    if i not in rej and o['head'] and not o['head'] == 'None': by[o['head']].append(i)
for h, ids in by.items():
    for i in sorted(ids, key=lambda i: J[i]['hem'])[8:]: no(i, 'this face is in the pool 8 times')
json.dump({str(J[i]['seed']): f'{i}: {rej[i]}' for i in sorted(rej)}, open(sys.argv[-1], 'w'), indent=1)
keep = [i for i in J if i not in rej]
print(len(keep), 'kept:', sum(J[i]['sex'] == 'F' for i in keep), 'women; ages', min(J[i]['age'] for i in keep), '-', max(J[i]['age'] for i in keep)); print(collections.Counter(rej.values())); print(keep)
