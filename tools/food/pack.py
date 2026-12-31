"""Puts dish pictures on one sheet: pack.py bake_dir public/food. Same tile places as the dish scripts use."""
import sys, os; from PIL import Image
SHEETS = {'deli': [('reuben', 0, 0, 1024), ('plate_pastrami', 1024, 0, 512), ('setting', 1536, 0, 512), ('plate_pastrami_half', 1024, 512, 512), ('coffee', 1536, 512, 512), ('pastrami_meat', 0, 1024, 1024), ('rye_soft', 1024, 1024, 512), ('plate_pastrami_end', 1536, 1024, 512), ('deli_board', 1024, 1536, 512), ('deli_more', 1536, 1536, 512)],
    'case': [('case_a', 0, 0, 1024), ('case_salami', 1024, 0, 512), ('case_knish', 1536, 0, 512), ('case_b', 1024, 512, 512), ('pastrami_meat', 0, 1024, 1024), ('deli_board', 1024, 1536, 512), ('deli_more', 1536, 1536, 512)],
    'more': [('more', 0, 0, 2048)],
    'found': [('found', 0, 0, 2048)],
    'bakery': [('bakery', 0, 0, 2048)],
    'market': [('market', 0, 0, 2048)],
    'sunday': [('sunday', 0, 0, 2048)],
    'home': [('pot', 0, 0, 1024), ('pot_rice', 1024, 0, 1024), ('pot_crust', 0, 1024, 1024)],
    'royal': [('pie', 0, 0, 1024), ('plate_pie', 1024, 0, 512), ('setting', 1536, 0, 512), ('plate_pie_half', 1024, 512, 512), ('coffee', 1536, 512, 512), ('plate_pie_end', 0, 1024, 512)],
    'grill': [('porterhouse', 0, 0, 1024), ('plate_porterhouse', 1024, 0, 512), ('plate_porterhouse_half', 1024, 1024, 512), ('steak_side', 1024, 1536, 512), ('plate_porterhouse_end', 1536, 1024, 512), ('setting', 1536, 0, 512), ('coffee', 1536, 512, 512)],
    'city': [('city_a', 0, 0, 1024), ('city_b', 0, 1024, 1024), ('plate_bialy', 1024, 0, 256), ('plate_cheesecake', 1280, 0, 256), ('city_glass', 1024, 512, 512), ('city_soak', 1024, 1024, 512), ('setting', 1536, 0, 512), ('coffee', 1536, 512, 512)],
    'hanyang': [('kimchi', 0, 0, 1024), ('beef', 0, 1024, 1024), ('rice', 1024, 0, 512), ('sides', 1536, 0, 512), ('china', 1024, 1024, 512), ('plate_beef', 1536, 1024, 512), ('plate_beef_half', 1024, 512, 512), ('plate_beef_end', 1536, 512, 512)],
    'cart': [('roll', 0, 0, 1024), ('frank', 1024, 0, 512), ('kraut', 1536, 0, 512), ('boat', 0, 1024, 1024), ('frank_onion', 1024, 512, 512), ('street_b', 1536, 512, 512), ('street_a', 1024, 1024, 1024)],
    'counter': [('reuben', 0, 0, 1024), ('plate_reuben', 1024, 0, 256), ('plate_reuben_half', 1280, 0, 256), ('plate_reuben_end', 1024, 256, 256), ('reuben_cut', 1280, 256, 256), ('setting', 1536, 0, 512), ('plate_eggs', 1024, 512, 512), ('eggs', 0, 1024, 512), ('rye', 512, 1024, 512), ('homefries', 0, 1536, 512), ('plate_eggs_half', 512, 1536, 256), ('plate_eggs_end', 768, 1536, 256), ('onion', 512, 1792, 256), ('rye_soft', 1024, 1024, 512), ('tuna_mix', 1536, 1024, 512), ('plate_tuna', 1024, 1536, 256), ('plate_tuna_half', 1280, 1536, 256), ('plate_tuna_end', 1024, 1792, 256), ('coffee', 1536, 512, 512), ('cake', 1536, 1536, 512)]}
src, out = sys.argv[1:3]
for name, tiles in SHEETS.items():
    s = Image.new('RGB', (2048, 2048), (128, 110, 90))
    for f, x, y, n in tiles:
        p = f'{src}/{f}.png'
        if os.path.exists(p): s.paste(Image.open(p).convert('RGB').resize(n if isinstance(n, tuple) else (n, n), Image.LANCZOS), (x, y))
        else: print('missing', p)
    s.save(f'{out}/{name}.webp', quality=86, method=6); s.resize((512, 512), Image.LANCZOS).save(f'{out}/{name}_low.webp', quality=82, method=6)
    print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB, low', os.path.getsize(f'{out}/{name}_low.webp') // 1024, 'KB')
