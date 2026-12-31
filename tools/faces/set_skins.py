"""Which real skin each written character wears (tools/faces/skins.py), by the sheet's sex, age and tone: [main, second, mirrored, amount]. Writes tools/characters/ict_leads.json."""
import json, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../characters/ict_leads.json')
M = lambda n: 'Male_Adult_%02d' % n
W = lambda n: 'Female_Adult_%02d' % n
PB = 'Female_Party_02'
A = {'delphine': (W(6), PB, 0, .9), 'teddy_ict_a': (M(7), M(8), 0), 'teddy_ict_b': (M(7), M(8), 1), 'nick_ict_a': (M(14), M(13), 0), 'nick_ict_b': (M(14), M(13), 1),
     'cast_marjorie_kell': (W(2), W(9), 0), 'cast_mi_sook_baek': (W(11), W(3), 1), 'cast_mei_lin_chow': (W(11), M(3), 0), 'cast_albertine_cho': (W(2), M(3), 1),
     'cast_odessa_pruitt': (W(6), W(2), 1, 1.1), 'cast_carl_mayhew': (M(3), M(13), 1), 'cast_howard_lisle': (M(16), M(3), 0), 'cast_ruth_calloway': (PB, W(6), 1), 'cast_augie_lomax': (M(14), M(3), 0),
     'cast_eleni_varelas': (W(2), W(9), 1), 'cast_jung_ho_baek': (M(9), M(10), 0), 'cast_walter_hollis': (M(12), M(3), 0), 'cast_bernard_ostrow': (M(3), M(16), 0), 'cast_gus_wilkie': (M(13), M(3), 1),
     'cast_pat_kearney': (M(3), M(14), 0), 'cast_jimmy_brannock': (M(6), M(11), 0), 'cast_sam_feld': (M(14), M(3), 1), 'cast_lonnie_gage': (M(20), M(1), 0), 'cast_rita_haines': (W(6), W(2), 0),
     'cast_claudette_bijou': (PB, W(11), 0), 'cast_nora_finch': (W(4), W(17), 1), 'cast_ricky_vail': (M(1), M(20), 1), 'cast_gordon_whitlock': (M(8), M(3), 1), 'cast_harold_cho': (M(10), M(9), 1),
     'cast_pier17_detective': (M(8), M(20), 0), 'cast_lou_ferraro': (M(3), M(20), 1), 'cast_myrna_pelletier': (W(9), W(2), 0), 'cast_marty_fence': (M(13), M(7), 0), 'cast_janos_tibor': (M(14), M(13), 1),
     'cast_augustus_kitt': (M(13), M(14), 0), 'cast_ezekiel_barber': (M(18), M(3), 1), 'cast_otto_krause': (M(3), M(11), 0), 'cast_ignatz_hallisey': (M(3), M(16), 1), 'cast_walter_feeney': (M(16), M(14), 1)}
raw = open(F).read(); L = json.loads(raw); ind = 1 if raw.startswith('{\n "') else 2
WOMEN = {'delphine'} | {'cast_' + k for k in 'marjorie_kell mi_sook_baek mei_lin_chow albertine_cho odessa_pruitt ruth_calloway eleni_varelas rita_haines claudette_bijou nora_finch myrna_pelletier'.split()}
for k, v in A.items(): L[k]['skin'] = list(v); L[k]['lipSat'] = 0.75 if k in WOMEN else 0.5
# the neck's lower edge, m under the eyes: at the old 0.125 the cut went through Teddy's and Nick's chins and left a gap under Delphine's when she bows her head;
# Nick's thick neck stands out of his collar at 0.15
for k, c in {'teddy_ict_a': 0.15, 'nick_ict_a': 0.137, 'delphine': 0.137, 'cast_mi_sook_baek': 0.15, 'cast_mei_lin_chow': 0.15}.items(): L[k]['neckCut'] = c
# age that shows in the form: folds beside the mouth, hollows under the eyes (women past 40 read far too young without them)
for k, (n, u) in {'eleni_varelas': (.9, 1.0), 'mei_lin_chow': (.8, .9), 'marjorie_kell': (.8, .9), 'odessa_pruitt': (1.1, 1.2), 'albertine_cho': (1.0, 1.2), 'myrna_pelletier': (1.0, 1.1), 'rita_haines': (.8, .9)}.items():
    L['cast_' + k]['sculpt'] = {**(L['cast_' + k].get('sculpt') or {}), 'naso': n, 'undereye': u}
L['teddy_ict_a']['sculpt'] = {**L['teddy_ict_a']['sculpt'], 'neck': 0.3, 'naso': 0.3, 'undereye': 0.5}; L['teddy_ict_a']['stubble'] = 0.65
# the years each has by the cast sheet, in form and lines (bake-ict.ts and ict_tex.py 'old': 0 at 30, 1 at about 65)
AGE = dict(marjorie_kell=44, mi_sook_baek=38, mei_lin_chow=45, albertine_cho=68, odessa_pruitt=67, carl_mayhew=46, howard_lisle=52, ruth_calloway=38, augie_lomax=58, eleni_varelas=48, jung_ho_baek=41, walter_hollis=74,
           bernard_ostrow=69, gus_wilkie=55, pat_kearney=57, jimmy_brannock=33, sam_feld=63, lonnie_gage=38, rita_haines=44, claudette_bijou=33, nora_finch=35, ricky_vail=25, gordon_whitlock=55, harold_cho=43,
           pier17_detective=40, lou_ferraro=66, myrna_pelletier=61, marty_fence=55, janos_tibor=63, augustus_kitt=58, ezekiel_barber=72, otto_krause=64, ignatz_hallisey=71, walter_feeney=63)
for k, y in AGE.items(): L['cast_' + k]['sculpt'] = {**(L['cast_' + k].get('sculpt') or {}), 'old': round(min(1.25, max(.3 if 'cast_' + k in WOMEN else .22, (y - 30) / 34)), 2)}
for k, o, n in (('claudette_bijou', .6, .9), ('nora_finch', .7, 1.0), ('ruth_calloway', .45, .7)): L['cast_' + k]['sculpt'].update(old=o, naso=n, undereye=n)       # (round cheeks, smooth skin: they read years too young without)
L['cast_carl_mayhew']['tone'] = '#cf9a7e'; L['cast_carl_mayhew']['flush'] = .75     # (outdoors half his life; he read far too pale in the opening)
L['cast_claudette_bijou']['sculpt'].update(old=1.0, naso=1.6, undereye=1.5, cheek=1.0, jaw=.7, neck=-1.2, woman=.5); L['cast_claudette_bijou']['lidDrop'] = .003; L['cast_claudette_bijou']['moles'] = 5   # (33, and must read well past it at first sight)
L['cast_ricky_vail']['sculpt'].update(old=.62, naso=1.1, undereye=1.5, broken=.8); L['cast_ricky_vail'].update(stubble=.75, lidDrop=.0024)   # (25 on his sheet, worn: read as a boy)
L['cast_carl_mayhew']['sculpt'].update(old=.62, naso=1.2, undereye=1.3, jaw=.8); L['cast_carl_mayhew'].update(iris='#5b432a', brow='#7d6248', stubble=.5)   # (heavy and ruddy; nobody's likeness)
L['teddy_ict_a']['sculpt'].update(old=.42, naso=1.0, undereye=1.1, jaw=.9); L['teddy_ict_a'].update(stubble=1.0, lidDrop=.0022, pores=2.6)   # (read younger than his years)
L['delphine']['sculpt'] = {**(L['delphine'].get('sculpt') or {}), 'old': .25, 'naso': .55, 'undereye': .65, 'cheek': .5, 'woman': 1.0}; L['delphine'].update(lip='#4c201e', lipFull=.92, lipLine=.34); L['delphine'].update(browHair=1, pores=3.4, relief=1.25, moles=9); L['delphine']['lipSat'] = .95     # (29, and reads it: first lines, cheekbones)
L['cast_odessa_pruitt']['sculpt'].update(old=1.45, naso=1.4, undereye=1.7); L['cast_odessa_pruitt']['brow'] = '#8f8a84'; L['cast_odessa_pruitt']['browK'] = .55
for k in L: # nobody has two like halves
    if isinstance(L[k], dict) and 'skin' in L[k]: L[k]['sculpt'] = {**(L[k].get('sculpt') or {}), 'asym': .6 if k in WOMEN else .8, **({'woman': .7} if k in WOMEN else {})}
L['nick_ict_a']['sculpt'] = {**(L['nick_ict_a'].get('sculpt') or {}), 'old': .3, 'naso': 1.1, 'undereye': 1.2, 'asym': 1.0}; L['nick_ict_a']['relief'] = .8; L['nick_ict_a']['stubble'] = .75; L['nick_ict_a']['tone'] = '#c39a78'; L['nick_ict_a']['iris'] = '#76532f'; L['nick_ict_a']['lidDrop'] = .0012
out = json.dumps(L, indent=ind, ensure_ascii=False)
open(F + '.new', 'w').write(out); os.replace(F + '.new', F)
