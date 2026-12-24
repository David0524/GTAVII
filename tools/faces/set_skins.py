"""Which real skin each written character wears (tools/faces/skins.py), by the sheet's sex, age and tone: [main, second, mirrored, amount]. Writes tools/characters/ict_leads.json."""
import json, os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../characters/ict_leads.json')
M = lambda n: 'Male_Adult_%02d' % n
W = lambda n: 'Female_Adult_%02d' % n
PB = 'Female_Party_02'
A = {'delphine': (W(6), PB, 0, .9), 'teddy_ict_a': (M(7), M(8), 0), 'teddy_ict_b': (M(7), M(8), 1), 'nick_ict_a': (M(14), M(13), 0), 'nick_ict_b': (M(14), M(13), 1),
     'cast_marjorie_kell': (W(12), W(2), 0), 'cast_mi_sook_baek': (W(11), W(3), 1), 'cast_mei_lin_chow': (W(11), W(2), 0), 'cast_albertine_cho': (W(2), M(3), 1),
     'cast_odessa_pruitt': (W(6), M(3), 1), 'cast_carl_mayhew': (M(3), M(13), 1), 'cast_howard_lisle': (M(16), M(3), 0), 'cast_ruth_calloway': (PB, W(6), 1), 'cast_augie_lomax': (M(5), M(14), 0),
     'cast_eleni_varelas': (W(7), W(15), 0), 'cast_jung_ho_baek': (M(9), M(10), 0), 'cast_walter_hollis': (M(12), M(3), 0), 'cast_bernard_ostrow': (M(3), M(16), 0), 'cast_gus_wilkie': (M(13), M(5), 1),
     'cast_pat_kearney': (M(5), M(13), 1), 'cast_jimmy_brannock': (M(6), M(11), 0), 'cast_sam_feld': (M(14), M(3), 1), 'cast_lonnie_gage': (M(20), M(1), 0), 'cast_rita_haines': (W(6), W(2), 0),
     'cast_claudette_bijou': (PB, W(11), 0), 'cast_nora_finch': (W(4), W(12), 1), 'cast_ricky_vail': (M(1), M(20), 1), 'cast_gordon_whitlock': (M(8), M(3), 1), 'cast_harold_cho': (M(10), M(9), 1),
     'cast_pier17_detective': (M(8), M(20), 0), 'cast_lou_ferraro': (M(3), M(20), 1), 'cast_myrna_pelletier': (W(2), W(12), 0), 'cast_marty_fence': (M(13), M(7), 0), 'cast_janos_tibor': (M(5), M(3), 0),
     'cast_augustus_kitt': (M(14), M(5), 1), 'cast_ezekiel_barber': (M(18), M(3), 1), 'cast_otto_krause': (M(3), M(11), 0), 'cast_ignatz_hallisey': (M(5), M(16), 1), 'cast_walter_feeney': (M(16), M(14), 1)}
raw = open(F).read(); L = json.loads(raw); ind = 1 if raw.startswith('{\n "') else 2
for k, v in A.items(): L[k]['skin'] = list(v)
for k in ('teddy_ict_a', 'nick_ict_a'): L[k]['neckCut'] = 0.15   # as the rest of the cast: at 0.125 the cut went through the chin
out = json.dumps(L, indent=ind, ensure_ascii=False)
open(F + '.new', 'w').write(out); os.replace(F + '.new', F)
