import math,json,sys
# prompt anchor (a person's shoulder) for the plate, set by hand after looking at it
A=json.load(open('ui/anchor.json')); ax,ay,dx=A['x'],A['y'],A.get('dir',1)
def page(n,css,body): open(f'ui/{n}.html','w').write(f'<meta charset=utf-8><link rel=stylesheet href=base.css><style>{css}</style>{body}')
cx,cy,R=214,846,128
LS='background:radial-gradient(860px 330px at 330px 900px,#070a12b8,#070a1200 72%),radial-gradient(420px 220px at 1790px 90px,#070a1299,#070a1200 75%)'
# 1 the line: in from the left, round the map; what is left of the turn is what is left of Teddy
T=22; r=R+T/2+3; hp=.8
a=lambda f:(cx+r*math.cos(math.pi/2-2*math.pi*f),cy+r*math.sin(math.pi/2-2*math.pi*f))
ex,ey=a(hp); 
def arc(f0,f1,n=90): return 'L'.join(f'{a(f0+(f1-f0)*i/n)[0]:.1f} {a(f0+(f1-f0)*i/n)[1]:.1f}' for i in range(n+1))
b=f'''<img class=bg src="../out/hud1_bg.png"><div class=a style="inset:0;{LS}"></div>
<svg class=ov viewBox="0 0 1920 1080"><defs><clipPath id=c><circle cx="{cx}" cy="{cy}" r="{R}"/></clipPath></defs>
<image href="../out/mini1c.png" x="{cx-R-20}" y="{cy-R-20}" width="{2*R+40}" height="{2*R+40}" clip-path="url(#c)"/>
<path d="M{arc(hp,1)}" fill="none" stroke="#070a12" stroke-opacity=".62" stroke-width="{T}"/>
<path d="M-20 {cy+r}L{arc(0,hp)}" fill="none" stroke="#ffbe14" stroke-width="{T}" stroke-linecap="round" stroke-linejoin="round"/>
<g transform="translate({cx} {cy+6})"><circle r="19" fill="#14100a"/><path d="M0-13 9 10 0 5-9 10Z" fill="#fff6e4"/></g>
<path d="M{ax} {ay}C{ax+40*dx} {ay} {ax+40*dx} {ay-128} {ax+92*dx} {ay-128}L{ax+124*dx} {ay-128}" fill="none" stroke="#fff6e4" stroke-width="9" stroke-linecap="round"/><circle cx="{ax}" cy="{ay}" r="10" fill="#fff6e4"/>
<circle cx="{ax+154*dx}" cy="{ay-128}" r="33" fill="#fff6e4"/></svg>
<div class="a sp" style="left:{ax+154*dx}px;top:{ay-146}px;transform:translateX(-50%);font-size:42px;color:#14100a">F</div>
<div class="a sp" style="left:{ax+204*dx}px;top:{ay-152}px;font-size:58px;text-shadow:0 2px 18px #070a12cc,0 0 5px #070a1299">Say hello</div>
<div class="a sh" style="left:{ax+206*dx}px;top:{ay-96}px;font-size:23px">Hold: mouth off</div>
<div class="a sp" style="left:404px;top:852px;font-size:56px;line-height:.9">Walk up Broadway<br>with Mayhew</div>
<div class="a sh" style="left:407px;top:962px;font-size:24px">2 blocks · Broadway &amp; W 26th St</div>
<div class="a sp sh" style="right:84px;top:60px;font-size:84px">8:43</div><div class="a sp y sh" style="right:84px;top:140px;font-size:50px">$43.15</div>'''
page('hud1','.sh{font-weight:700;text-shadow:0 0 12px #070a12,0 0 4px #070a12}.sp.sh{font-weight:900}',b)
# 2 lit: a ring of bulbs round the map, one out for every knock
exec(open('ui/rest.py').read().split("LIT='''")[0].split('# ---------- 2')[0]) if 0 else None
LIT=open('ui/rest.py').read().split("LIT='''")[1].split("'''")[0]
N=26; lit=21; rr=R+20; bl=''
for i in range(N):
    t=-math.pi/2+2*math.pi*i/N; x,y=cx+rr*math.cos(t),cy+rr*math.sin(t); bl+=f'<i class="{"bu" if i<lit else "bo"}" style="left:{x-10:.1f}px;top:{y-10:.1f}px"></i>'
dr=lambda s:''.join(f'<u>{c}</u>' if c.isdigit() else f'<em>{c}</em>' for c in s)
b=f'''<img class=bg src="../out/hud2_bg.png"><div class=a style="inset:0;{LS}"></div>
<svg class=ov viewBox="0 0 1920 1080"><defs><clipPath id=c><circle cx="{cx}" cy="{cy}" r="{R}"/></clipPath></defs><circle cx="{cx}" cy="{cy}" r="{R+34}" fill="#5e0f0c"/><circle cx="{cx}" cy="{cy}" r="{R+5}" fill="#1a0605"/><image href="../out/mini2.png" x="{cx-R-20}" y="{cy-R-20}" width="{2*R+40}" height="{2*R+40}" clip-path="url(#c)"/><path transform="translate({cx} {cy+6})" d="M0-18 13 14 0 7-13 14Z" fill="#fff4dc"/>
<g fill="none"><circle cx="{ax+110*dx}" cy="{ay-128}" r="36" stroke="#ff2a1c" stroke-opacity=".35" stroke-width="20" style="filter:blur(7px)"/><circle cx="{ax+110*dx}" cy="{ay-128}" r="36" stroke="#ff4a3c" stroke-width="8"/><circle cx="{ax+110*dx}" cy="{ay-128}" r="36" stroke="#ffe2dc" stroke-width="3.5"/></g></svg>{bl}
<div class="a" style="left:{ax+110*dx}px;top:{ay-154}px;transform:translateX(-50%);font:400 52px/1 Lg;color:#fff6e2;text-shadow:0 0 8px #000">F</div>
<div class="a neon" style="left:{ax+168*dx}px;top:{ay-168}px;font-size:72px">Say hello</div><div class="a wh" style="left:{ax+172*dx}px;top:{ay-84}px;font-size:23px">Hold: mouth off</div>
<div class="a mqs" style="left:420px;top:832px">Walk up Broadway<br>with Mayhew</div><div class="a wh" style="left:422px;top:970px;font-size:24px">2 blocks · Broadway &amp; W 26th St</div>
<div class="a dr" style="right:84px;top:56px">{dr("8:43")}</div><div class="a dr sm" style="right:84px;top:172px">{dr("$43.15")}</div>'''
page('hud2',LIT+'''.bu{width:20px;height:20px}.bo{position:absolute;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 38% 34%,#8d7c74,#3b2a27 60%,#241513)}
.mqs{font:400 74px/.9 Lg;letter-spacing:.045em;text-transform:uppercase;color:#fff1d0;text-shadow:0 0 9px #ffc26a,0 0 30px #ff9a30,0 0 4px #000}''',b)
# 3 cover: words are the meters. Teddy's name is as full as he is
b=f'''<img class=bg src="../out/hud3_bg.png"><div class=a style="inset:0;background:radial-gradient(1050px 380px at 260px 960px,#140705c4,#14070500 72%)"></div>
<div class="a g" style="left:66px;top:700px;font-size:240px;letter-spacing:-.06em;color:transparent;-webkit-text-stroke:2.5px #fff6e6;opacity:.75">Teddy</div>
<div class="a g" style="left:66px;top:700px;font-size:240px;letter-spacing:-.06em;clip-path:inset(28% -20px -60px 0)">Teddy</div>
<svg class=ov viewBox="0 0 1920 1080"><defs><clipPath id=c><circle cx="1716" cy="876" r="140"/></clipPath></defs><image href="../out/mini3.png" x="1556" y="716" width="320" height="320" clip-path="url(#c)"/><path transform="translate(1716 884)" d="M0-20 14 15 0 8-14 15Z" fill="#1a0f0a"/></svg>
<div class="a g" style="left:74px;top:962px;font-size:52px;letter-spacing:-.03em">Walk up Broadway with Mayhew</div><div class="a" style="left:78px;top:1018px;font-size:24px;font-weight:700">2 blocks · Broadway &amp; W 26th St</div>
<div class="a g" style="left:{ax+70*dx}px;top:{ay+66}px;font-size:92px;text-shadow:0 0 24px #0009"><span style="color:#ff5a3a">F</span>&hairsp; Say hello</div><div class="a" style="left:{ax+140*dx}px;top:{ay+154}px;font-size:23px;font-weight:700;text-shadow:0 0 8px #000">Hold: mouth off</div>
<div class="a g" style="right:76px;top:64px;font-size:66px;color:#fff6e6;text-shadow:0 0 20px #0008">$43.15</div>'''
page('hud3','.g{font-family:Gl;letter-spacing:-.045em;line-height:.84}',b)
