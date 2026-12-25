import json
P=json.load(open('out/map1.json'))
PL={'kaf':(-877,-509,'Kafeneio Kastoria','Coffee, cards, opinions'),'abend':(-879,-666,'Abend Bail Bonds','Bail, till 2 a.m.'),'tick':(-604,-274,'The Daily Ticker','Pays for pictures'),'slice':(-19,-744,'The Leaning Slice','Pizza by the slice'),'marty':(-1156,-1307,'Marty Glass','Behind the radio repair'),'tel':(-880,-908,'Telegraph office','Telegrams')}
import sys; sys.path.insert(0,'.')
from proj import project
MINE=['kaf','abend','tick','slice','marty','tel']
for k in MINE: P[k]=[float(v) for v in project('1',PL[k][0],PL[k][1])]
tabs=['Map','Pockets','Paper','Business','Cars','Record','System']
ny=P['nav1'][1]; h=[]
xs=[1060-160*i for i in range(7)][::-1]; order=tabs
xs=[118,300,500,690,900,1050,1220]
h.append('<svg class="ov" viewBox="0 0 1920 1080">')
for i,(t,x) in enumerate(zip(tabs,xs)):
    h.append(f'<circle cx="{x}" cy="{ny}" r="{27 if i==0 else 9}" fill="{"#fff6e4" if i==0 else "#14100a"}"/>'+(f'<circle cx="{x}" cy="{ny}" r="14" fill="#14100a"/>' if i==0 else ''))
for k in (): x,y=P[k]; h.append(f'<circle cx="{x}" cy="{y-9}" r="6" fill="#14100a"/>')
cx,cy=P['corwin']; h.append(f'<circle cx="{cx}" cy="{cy-12}" r="25" fill="#ffbf1a"/><circle cx="{cx}" cy="{cy-12}" r="15" fill="#14100a"/>')
px,py=P['player']; h.append(f'<g transform="translate({px+6} {py-26})"><circle r="24" fill="#14100a"/><path d="M0-15 11 11 0 5-11 11Z" fill="#fff6e4"/></g>')
for k in MINE: x,y=P[k]; h.append(f'<circle cx="{x}" cy="{y}" r="9" fill="#fff6e4"/>')
h.append('</svg>')
for i,(t,x) in enumerate(zip(tabs,xs)):
    h.append(f'<div class="a sp" style="left:{x}px;top:{ny+(48 if i==0 else 32)}px;transform:translateX(-50%);font-size:{58 if i==0 else 34}px;{"" if i==0 else "font-weight:700;letter-spacing:-.03em"}">{t}</div>')
for k in MINE:
    x,y=P[k]; n,t=PL[k][2:]; pos=f'right:{1920-x+20}px;text-align:right' if k=='abend' else f'left:{x+20}px'
    h.append(f'<div class="a lb" style="{pos};top:{y-16}px"><b>{n}</b><br>{t}</div>')
h.append(f'<div class="a sp" style="left:{cx-52}px;top:{cy-72}px;transform:translateX(-100%);font-size:104px;text-align:right">The Corwin</div>')
h.append(f'<div class="a sd" style="left:{cx-56}px;top:{cy+16}px;transform:translateX(-100%)">W 31st St &nbsp;·&nbsp; 8 blocks up Broadway</div>')
body=''.join(h)
import sys
PAD=len(sys.argv)>1; A,B_=('A','B') if PAD else ('Enter','Esc'); TB=''
if PAD: TB=f'<div class="a" style="left:1300px;top:{ny+36}px;display:flex;align-items:center;font-size:26px;font-weight:700"><span class=key>LB</span><span class=key>RB</span></div>'
open('ui/line_pad_map.html' if PAD else 'ui/map1.html','w').write(f'''<meta charset=utf-8><link rel=stylesheet href=base.css><style>
.lb{{font-size:24px;line-height:1.2;text-shadow:0 0 10px #0b1426,0 0 3px #0b1426}} .lb b{{font-size:26px}}
.sd{{font-size:28px;font-weight:700;text-shadow:0 0 12px #0b1426}}
.shade{{position:absolute;inset:0;background:radial-gradient(900px 330px at 30% 27%,#0c1730c0,#0c173000 75%),linear-gradient(0deg,#0a1326e6 0,#0a1326b0 130px,#0a132600 215px),radial-gradient(620px 300px at 100% 0,#0a1326cc,#0a132600 75%)}}
.key{{display:inline-flex;height:46px;min-width:38px;padding:3px 13px 0;border-radius:23px;background:#fff6e4;color:#14100a;font:700 24px/1 Sp;align-items:center;justify-content:center;margin-right:10px;letter-spacing:-.02em}}
</style><img class=bg src="../out/map1c.png"><div class=shade></div><img class=bg src="../out/map1line.png">{body}
<div class="a sp" style="right:84px;top:66px;font-size:92px">8:43</div>
<div class="a sd" style="right:88px;top:150px;font-size:26px">Friday, June 21</div>
<div class="a sp y" style="right:84px;top:196px;font-size:58px">$43.15</div>
<div class="a" style="right:88px;bottom:44px;font-size:26px;font-weight:700;display:flex;align-items:center;gap:34px"><span><span class=key>{A}</span>Select</span><span><span class=key>{B_}</span>Back</span></div>{TB}''')
