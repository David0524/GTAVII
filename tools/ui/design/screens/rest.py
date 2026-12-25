import json,os
PL={'kaf':(-877,-509,'Kafeneio Kastoria','Coffee, cards, opinions'),'abend':(-879,-666,'Abend Bail Bonds','Bail, till 2 a.m.'),'tick':(-604,-274,'The Daily Ticker','Pays for pictures'),'slice':(-19,-744,'The Leaning Slice','Pizza by the slice'),'marty':(-1156,-1307,'Marty Glass','Behind the radio repair'),'tel':(-880,-908,'Telegraph office','Telegrams')}
import sys; sys.path.insert(0,'.')
from proj import project

J=lambda n:json.load(open(f'out/{n}.json'))
def page(n,css,body): open(f'ui/{n}.html','w').write(f'<meta charset=utf-8><link rel=stylesheet href=base.css><style>{css}</style>{body}')
# ---------- 2, lit: map
P=J('map2'); b=''
for k in ('kaf','abend','tick','slice','marty'):
    n,s=PL[k][2:]; x,y=[float(v) for v in project('2',PL[k][0],PL[k][1])]; b+=f'<i class=bu style="left:{x-9}px;top:{y-9}px"></i><div class="a lb" style="left:{x+22}px;top:{y-15}px"><b>{n}</b>{"<br>"+s if s else ""}</div>'
x,y=P['corwin']; px,py=P['player']
b+=f'<div class="a neon" style="right:{1920-x+46}px;top:{y-96}px;font-size:118px">The Corwin</div><div class="a wh" style="right:{1920-x+52}px;top:{y+46}px;font-size:26px">W 31st St · 8 blocks up Broadway</div>'
b+=f'<svg class=ov viewBox="0 0 1920 1080"><circle cx="{x}" cy="{y}" r="20" fill="none" stroke="#ff9d92" stroke-width="7"/><circle cx="{x}" cy="{y}" r="20" fill="none" stroke="#ffe9e4" stroke-width="3"/><g transform="translate({px} {py})"><path d="M0-26 19 20 0 9-19 20Z" fill="#fff4dc"/></g></svg>'
tabs=['Map','Pockets','Paper','Business','Cars','Record','System']
b+='<div class="a mq">'+''.join(f'<span class="{"on" if i==0 else ""}">{t}</span>' for i,t in enumerate(tabs))+'</div>'
b+='<div class="a dr" style="right:84px;top:60px">'+''.join(f'<u>{c}</u>' if c.isdigit() else f'<em>{c}</em>' for c in '8:43')+'</div><div class="a dr sm" style="right:84px;top:176px">'+''.join(f'<u>{c}</u>' if c.isdigit() else f'<em>{c}</em>' for c in '$43.15')+'</div>'
b+='<div class="a hint"><span><k>Enter</k>Select</span><span><k>Esc</k>Back</span></div>'
LIT='''.neon{font-family:Ga;line-height:1;color:#fff0ec;text-shadow:0 0 4px #ff8f84,0 0 14px #ff2a1c,0 0 34px #ff1a0c,0 0 80px #e01000}
.wh{font-weight:700;text-shadow:0 0 12px #000,0 0 4px #000}.lb{font-size:20px;line-height:1.2;text-shadow:0 0 8px #000,0 0 3px #000,0 0 14px #000}.lb b{font-size:22px}
.bu{position:absolute;width:18px;height:18px;border-radius:50%;background:radial-gradient(#fff 25%,#ffd08a 55%,#ff9a3c);box-shadow:0 0 14px #ff9a3c,0 0 40px #ff8a2caa}
.mq{left:84px;bottom:52px;font-family:Lg;font-size:58px;line-height:1;text-transform:uppercase;letter-spacing:.055em;display:flex;gap:44px;color:#a8957b}
.mq .on{color:#fff3d8;text-shadow:0 0 10px #ffc26a,0 0 36px #ff9a30}
.dr{display:flex;align-items:center;gap:5px;font-family:Lg;font-size:96px;line-height:1}.dr u{text-decoration:none;display:block;width:.56em;height:1.08em;text-align:center;padding-top:.05em;color:#fff6e2;background:linear-gradient(#050505,#38332c 42%,#3d3830 55%,#060606);border-radius:.05em}.dr em{font-style:normal;color:#ffe0a8;width:.3em;text-align:center}.dr.sm{font-size:62px}
.hint{right:84px;bottom:60px;font-size:22px;font-weight:700;display:flex;gap:34px;text-shadow:0 0 8px #000}k{display:inline-block;font:400 28px/1 Lg;letter-spacing:.04em;color:#ffd08a;text-transform:uppercase;margin-right:10px;text-shadow:0 0 12px #ff9a30}'''
page('map2',LIT+'.sh{position:absolute;inset:0;background:linear-gradient(0deg,#04060cf0 0,#04060cc0 120px,#04060c00 250px),radial-gradient(560px 330px at 100% 0,#04060cd0,#04060c00)}','<img class=bg src="../out/map2.png"><div class=sh></div>'+b)
# ---------- 2, lit: shop
page('shop2',LIT+'.hint{bottom:46px}','<img class=bg src="../out/shop2.png"><div class="a wh" style="left:84px;bottom:92px;font-size:22px;color:#ffd9a0">Mrs. Halloran</div><div class="a wh" style="left:84px;bottom:46px;font-size:32px">Sit anywhere that isn’t sticky. Tuna’s fresh. Fresh-ish.</div><div class="a dr sm" style="right:84px;bottom:118px">'+''.join(f'<u>{c}</u>' if c.isdigit() else f'<em>{c}</em>' for c in '$43.15')+'</div><div class="a hint"><span><k>Enter</k>Buy</span><span><k>Esc</k>Leave</span></div>')
# ---------- 3, cover: map
P=J('map3'); b=''
CV='''.g{font-family:Gl;letter-spacing:-.045em;line-height:.84}.lb{font-size:19px;line-height:1.15;color:#fff6e6;font-weight:700;text-shadow:0 0 7px #3a0a02,0 0 3px #3a0a02,0 0 14px #3a0a02}.lb b{font-size:22px}.tb{left:72px;bottom:44px;display:flex;align-items:baseline;gap:34px;font-size:40px;color:#1a0f0a}.tb b{font-weight:400;font-size:112px;color:#fff6e6}
.hint{right:76px;bottom:52px;font-size:22px;font-weight:700;display:flex;gap:32px}k{font:400 30px/1 Gl;margin-right:9px;border-bottom:3px solid currentColor}'''
for k in ('kaf','abend','tick','tel'):
    n,s=PL[k][2:]; x,y=[float(v) for v in project('3',PL[k][0],PL[k][1])]; b+=f'<svg class=ov viewBox="0 0 1920 1080"><path d="M{x-11} {y}h22M{x} {y-11}v22" stroke="#3a0a02" stroke-width="13"/><path d="M{x-11} {y}h22M{x} {y-11}v22" stroke="#fff6e6" stroke-width="7"/></svg><div class="a lb" style="left:{x+20}px;top:{y-14}px"><b>{n}</b>{"<br>"+s if s else ""}</div>'
x,y=P['corwin']; px,py=P['player']
b+=f'<svg class=ov viewBox="0 0 1920 1080"><circle cx="{x}" cy="{y}" r="17" fill="#fff6e6"/><path transform="translate({px} {py})" d="M0-28 20 21 0 10-20 21Z" fill="#fff6e6"/></svg><div class="a g" style="left:{x+44}px;top:{y-80}px;font-size:112px;color:#fff6e6">The Corwin</div><div class="a" style="left:{x+50}px;top:{y+22}px;font-size:25px;font-weight:700">W 31st St · 8 blocks up Broadway</div>'
b+='<div class="a g tb"><b>Map</b>'+''.join(f'<span>{t}</span>' for t in tabs[1:])+'</div><div class="a g" style="right:72px;top:52px;font-size:104px;color:#fff6e6">8:43</div><div class="a g" style="right:76px;top:146px;font-size:56px;color:#fff6e6">$43.15</div><div class="a hint"><span><k>Enter</k>Select</span><span><k>Esc</k>Back</span></div>'
page('map3',CV,'<img class=bg src="../out/map3.png">'+b)
P=J('shop3'); b=''
for k,n,p in (('egg_cream','Egg cream','35¢'),('coffee','Coffee','20¢'),('buttered_roll','Buttered roll','15¢'),('pie','Pie','30¢'),('eggs','Blue-plate special','$1.75')):
    x=P[k][0]; b+=f'<div class="a g" style="left:{x}px;top:1014px;transform:translateX(-50%);font-size:34px;letter-spacing:-.02em">{n} <span style="color:#ffd0c4">{p}</span></div>'
page('shop3',CV,'<img class=bg src="../out/shop3.png">'+b+'<div class="a" style="left:76px;top:40px;font-size:24px"><b>Mrs. Halloran</b>&ensp;Sit anywhere that isn’t sticky. Tuna’s fresh. Fresh-ish.</div><div class="a" style="right:76px;top:40px;font-size:24px;font-weight:700"><span class=g style="font-weight:400;font-size:34px;letter-spacing:-.02em">$43.15</span>&emsp;<k>Enter</k>Buy&emsp;<k>Esc</k>Leave</div>')
