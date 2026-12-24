"""Puts dish pictures on one sheet: pack.py bake_dir public/food. Same tile places as the dish scripts use."""
import sys, os; from PIL import Image
SHEETS = {'cart': [('roll', 0, 0, 1024), ('frank', 1024, 0, 512), ('kraut', 1536, 0, 512), ('boat', 0, 1024, 1024)],
    'counter': [('pastrami', 0, 0, 1024), ('plate_pastrami', 1024, 0, 512), ('plate_eggs', 1024, 512, 512), ('eggs', 0, 1024, 512), ('rye', 512, 1024, 512), ('homefries', 0, 1536, 512), ('sirloin', 1024, 1024, 1024), ('plate_sirloin', 1536, 0, 512), ('coffee', 1536, 512, 512)]}
src, out = sys.argv[1:3]
for name, tiles in SHEETS.items():
    s = Image.new('RGB', (2048, 2048), (128, 110, 90))
    for f, x, y, n in tiles:
        p = f'{src}/{f}.png'
        if os.path.exists(p): s.paste(Image.open(p).convert('RGB').resize((n, n), Image.LANCZOS), (x, y))
        else: print('missing', p)
    s.save(f'{out}/{name}.webp', quality=86, method=6); s.resize((512, 512), Image.LANCZOS).save(f'{out}/{name}_low.webp', quality=82, method=6)
    print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB, low', os.path.getsize(f'{out}/{name}_low.webp') // 1024, 'KB')
