import sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
S=__import__('os').environ.get('SHOTS', 'scratch/')
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
FB=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
W=1800; H=1200; CAP=190
def im(n): return Image.open(S+n).convert('RGB')
def fit(img,w,h): r=min(w/img.width,h/img.height); return img.resize((int(img.width*r),int(img.height*r)))
def panel(title, lines, tiles):
  p=Image.new('RGB',(W,H+CAP),(24,24,26)); d=ImageDraw.Draw(p)
  d.text((20,12),title,font=FB,fill=(240,240,240))
  for i,l in enumerate(lines): d.text((20,56+i*30),l,font=F,fill=(210,210,210))
  n=len(tiles); tw=W//n
  for i,(img,lab) in enumerate(tiles):
    t=fit(img,tw-8,H-36); x=i*tw+(tw-t.width)//2; p.paste(t,(x,CAP))
    d.rectangle((i*tw+4,CAP+H-34,i*tw+tw-4,CAP+H),fill=(0,0,0)); d.text((i*tw+10,CAP+H-31),lab,font=F,fill=(255,220,120))
  return p
def gpanel(title, lines, cells):
  p=Image.new('RGB',(W,H+CAP),(24,24,26)); d=ImageDraw.Draw(p)
  d.text((20,12),title,font=FB,fill=(240,240,240))
  for i,l in enumerate(lines): d.text((20,56+i*30),l,font=F,fill=(210,210,210))
  for img,lab,x,y,w,h in cells:
    t=fit(img,w-8,h-8); p.paste(t,(x+(w-t.width)//2,CAP+y+(h-t.height)//2))
    d.rectangle((x+4,CAP+y+h-34,x+w-4,CAP+y+h-4),fill=(0,0,0)); d.text((x+10,CAP+y+h-31),lab,font=F,fill=(255,220,120))
  return p
def neck(n,b=2.5): return ImageEnhance.Brightness(im(n).crop((150,620,750,900))).enhance(b)
P=[]
P.append(panel('113a  Glasses fit (d77b7414): hinges at the temples, arms bent back to the ears',
 ['Odessa front, 85 mm, day. Before = a6f3ad54 (also before the skin grade and the shoulder ease). Arms stood ~1.3 head widths wide.',
  'Marjorie 3/4: her arms already reached the ear at this angle; front view was the wide one.',
  'vs GTA V/VI/RDR2: glasses there sit on the temples and run straight back to the ear; now ours do too. Lens rims still read thick at 85 mm.'],
 [(im('ba_before_odf.png'),'before: Odessa front'),(im('ba_after_odf.png'),'after: Odessa front'),(im('ba_before_mk34.png'),'before: Marjorie 3/4'),(im('ba_after_mk34.png'),'after: Marjorie 3/4')]))
P.append(panel('113b  Odessa skin: light correction (fa590c74), sheet #4E3022 -> #523629',
 ['Albedo was inside the deep end of the skin ramp; the render was the issue: face mean HSV sat 0.61, per-pixel median 0.81, hue drifting red.',
  'Deep sheet tones (value < 0.45): saturation capped at 0.50, value +0.015; head and body move together. Face: sat 0.61 -> 0.59, median 0.81 -> 0.76, value +8%.',
  'Speculars are grey-F0 (not orange). vs GTA V/VI/RDR2: their deep skin reads warm-neutral brown with visible form; ours is closer but still dark/flat in the shadows.'],
 [(im('od_a.png'),'before (current shading, #4E3022)'),(im('od_g.png'),'after (#523629)')]))
P.append(gpanel('113c  Dress strap: 4 mm shoulder clearance on modelled kits (d9ce2a95) - PARTIAL',
 ['Before: the strap sank into the shoulder skin (torn/z-fight). After: it runs over the shoulder top, but its edge shows the cloth\'s grey inner face.',
  'Neck-seam and tone tests unchanged with the ease (8 pass, 2 todo = Mei-lin\'s open items).',
  'vs GTA V/VI/RDR2: straps there are a closed band over the shoulder with thickness; ours still needs the edge closed (next).'],
 [(im('ba_before_odf.png').crop((0,700,900,1000)),'before: shoulders (front)',0,0,1200,400),
  (im('ba_after_odf.png').crop((0,700,900,1000)),'after: shoulders (front)',0,400,1200,400),
  (im('ba_before_odf.png').crop((0,720,150,870)),'before: L top',0,800,300,400),(im('ba_before_odf.png').crop((750,720,900,870)),'before: R top',300,800,300,400),
  (im('ba_after_odf.png').crop((0,720,150,870)),'after: L top',600,800,300,400),(im('ba_after_odf.png').crop((750,720,900,870)),'after: R top',900,800,300,400),
  (im('ba_after_od34.png'),'after: 3/4',1200,0,600,1200)]))
P.append(gpanel('113d  Neck patch and night seam line: diagnosed, NOT fixed',
 ['The dark collar stays with flat grey skin, no head shadow and no edge fade: the ICT neck\'s normals face down (normal view) over our',
  'forward-facing neck, which is cut in a V under it (head hidden). At 22:30 the same mismatch: a warm crescent and a speckled dissolve line.',
  'Two normal fixes (?nrmprofile, ?nrmup=) lit a bright crescent and the jaw underside: reverted. vs GTA V/VI/RDR2: no visible join; ours shows one.'],
 [(neck('od_g.png'),'day, 85 mm (x2.5)',0,0,900,420),(neck('od_fs0.png',1),'flat grey skin, no head shadow',900,0,900,420),
  (neck('od_nh.png'),'head hidden: our neck under it',0,420,900,420),(neck('od_night.png',6),'22:30 (x6)',900,420,900,420),
  (im('od_viz.png').crop((150,480,750,900)),'head shading normals (pink = facing down)',0,840,900,360),(neck('od_n5.png'),'tried: ?nrmup=0.8 (crescent) - reverted',900,840,900,360)]))
out=Image.new('RGB',(W,sum(p.height for p in P)),(0,0,0)); y=0
for p in P: out.paste(p,(0,y)); y+=p.height
out.save(sys.argv[1],quality=88); print(out.size)
