"""Builds a board's JSON and JPEG copies of its shots for board.html.
  python3 tools/ui/board/build.py                      (rows.py -> board.json, the Design A board)
  python3 tools/ui/board/build.py rows_cine board_cine (rows_cine.py -> board_cine.json; open board.html?b=board_cine)
A row's name is a lab shot (shots/ui/<name>_{desktop,phone}.png) or, with a slash, a path under shots/ (<name>_{desktop,phone}.png).
A rows module may define TITLE and INTRO for the page header."""
import importlib, json, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.abspath(os.path.join(here, '../../..'))
sys.path.insert(0, here)
mod = importlib.import_module(sys.argv[1] if len(sys.argv) > 1 else 'rows')
out_name = sys.argv[2] if len(sys.argv) > 2 else 'board'
img = os.path.join(here, 'img'); os.makedirs(img, exist_ok=True)
rows = []
for name, group, title, note, ref in mod.ROWS:
    r = {'group': group, 'title': title, 'note': note, 'ref': ref}
    for v in ('desktop', 'phone'):
        src = os.path.join(root, 'shots', f'{name}_{v}.png') if '/' in name else os.path.join(root, 'shots/ui', f'{name}_{v}.png')
        if not os.path.exists(src): print('missing', src); continue
        dst = os.path.join(img, f"{name.replace('/', '__')}_{v}.jpg")
        subprocess.run(['convert', src, '-resize', '1600x>', '-quality', '82', dst], check=True)
        r[v] = f"img/{name.replace('/', '__')}_{v}.jpg"
    rows.append(r)
doc = {'title': getattr(mod, 'TITLE', None), 'intro': getattr(mod, 'INTRO', None), 'rows': rows} if hasattr(mod, 'TITLE') else rows
json.dump(doc, open(os.path.join(here, f'{out_name}.json'), 'w'), indent=1)
print(len(rows), 'rows ->', f'{out_name}.json')
