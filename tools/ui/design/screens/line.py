import json,math
CSS='''<meta charset=utf-8><link rel=stylesheet href=base.css><style>
.s{font-size:26px;font-weight:700;line-height:1.25}.r{font-weight:400}
.k{display:inline-flex;height:46px;min-width:46px;padding:5px 15px 0;border-radius:23px;background:#fff6e4;color:#14100a;font:700 24px/1 Sp;align-items:center;justify-content:center;margin-right:12px;letter-spacing:-.02em;text-shadow:none}
.h{position:absolute;right:84px;bottom:54px;display:flex;gap:36px;font-size:26px;font-weight:700;align-items:center}.h span{display:flex;align-items:center}
.sh{text-shadow:0 0 14px #070a12,0 0 5px #070a12}.dim{color:#c3bcae}.d{color:#14100a}</style>'''
def out(n,b): open(f'ui/{n}.html','w').write(CSS+b)
def T(x,y,s,t,c='',st=''): return f'<div class="a {c}" style="left:{x}px;top:{y}px;font-size:{s}px;{st}">{t}</div>'
def keys(*p): return '<div class="h sh">'+''.join(f'<span><i class=k style="font-style:normal">{a}</i>{b}</span>' for a,b in p)+'</div>'
svg=lambda b:f'<svg class=ov viewBox="0 0 1920 1080">{b}</svg>'
Y,C,K,RD='#ffbe14','#fff6e4','#14100a','#e8331c'
stop=lambda x,y,on=0:(f'<circle cx="{x}" cy="{y}" r="36" fill="{C}"/><circle cx="{x}" cy="{y}" r="19" fill="{K}"/>' if on else f'<circle cx="{x}" cy="{y}" r="10" fill="{K}"/>')
# settings: the line runs down the left, the groups are its stops; the rows are words and values and nothing else
G=['Controls','Controller','Mouse and touch','Touch controls','Camera and comfort','Graphics','HUD','Map','Subtitles','Accessibility','Sound','Game']
x=130; ys=[]; y=218
for i,g in enumerate(G): y+=0 if i==0 else (76 if g=='Graphics' or G[i-1]=='Graphics' else 58); ys.append(y)
b=f'<div class=a style="inset:0;background:#111c2e"></div>'+svg(f'<path d="M{x} -20V1100" stroke="{Y}" stroke-width="40" fill="none"/>'+''.join(stop(x,q,g=='Graphics') for q,g in zip(ys,G)))
b+=T(196,70,84,'Settings','sp')
for q,g in zip(ys,G): b+=T(196,q-(26 if g=='Graphics' else 15),60 if g=='Graphics' else 34,g,'sp' if g=='Graphics' else 'sp dim','' if g=='Graphics' else 'font-weight:700;letter-spacing:-.03em')
R=[('Picture quality','Auto'),('Resolution scale','100%'),('Motion blur','On'),('Film grain','On'),('Frame-rate cap','60'),('Brightness','100%'),('Screen edge margin','100%')]
yy=196
for i,(l,v) in enumerate(R):
    if i==0:
        b+=T(760,yy,58,l,'sp')+f'<div class="a sp y" style="right:84px;top:{yy}px;font-size:58px"><span style="font-family:He;letter-spacing:0">‹</span>&ensp;{v}&ensp;<span style="font-family:He;letter-spacing:0">›</span></div>'
        b+=f'<div class="a s r" style="left:763px;top:{yy+70}px;white-space:normal;width:900px">Auto picks a level for this device and steps down when the city gets heavy, so the frame rate holds.</div>'; yy+=192
    else: b+=T(763,yy,32,l,'','font-weight:700')+f'<div class="a" style="right:128px;top:{yy}px;font-size:32px">{v}</div>'; yy+=74
b+=T(763,yy+22,28,'Restore defaults','','font-weight:700;text-decoration:underline;text-underline-offset:7px')
out('line_settings',b+keys(('Enter','Change'),('Esc','Back')))
# saves: the summer is the line, every save a stop on it
S=[('Quick','Contact Sheet','Friday, June 28','4 h 52 min'),('Slot 3','Surcharge','Wednesday, June 26','4 h 10 min'),('Slot 2','Hack','Monday, June 24','2 h 35 min'),('Slot 1','Night Desk','Saturday, June 22','1 h 20 min')]
b='<div class=a style="inset:0;background:#111c2e"></div><div class=a style="right:0;top:0;width:1060px;height:1080px;background:url(../out/hud1w_bg.png) 46% 50%/auto 1080px;-webkit-mask:linear-gradient(90deg,#0000,#000 420px)"></div><div class=a style="inset:0;background:radial-gradient(1100px 760px at 420px 520px,#111c2ef0 45%,#111c2e00),linear-gradient(0deg,#111c2ed0,#111c2e00 220px)"></div>'
q0=[262,470,622,774]
b+=svg(f'<path d="M150 -20V860C150 960 210 1000 300 1000H1940" stroke="{Y}" stroke-width="40" fill="none"/>'+''.join(stop(150,q,i==0) for i,q in enumerate(q0)))
b+=T(216,72,84,'Saves','sp')
for i,((sl,t,d,p),q) in enumerate(zip(S,q0)):
    if i==0: b+=T(216,q-36,96,t,'sp')+T(220,q+50,28,f'{d} &nbsp;·&nbsp; {p} &nbsp;·&nbsp; {sl}','s')+T(220,q+104,34,'<span class="sp y" style="margin-right:44px">Load</span><span class=sp style="margin-right:44px">Save</span><span class=sp>Export</span>')
    else: b+=T(216,q-20,48,t,'sp')+T(220,q+28,26,f'{d} &nbsp;·&nbsp; {p} &nbsp;·&nbsp; {sl}','r')
b+=T(216,884,34,'Slot 4 &nbsp;·&nbsp; Nothing yet','sp','font-weight:700;letter-spacing:-.03em')
out('line_saves',b+'<style>.h{bottom:22px!important}.h.sh{color:#14100a;text-shadow:none;bottom:auto!important;top:1032px;color:#fff6e4}</style>'+'<div class="h sh"><span><i class=k style="font-style:normal">Enter</i>Load</span><span><i class=k style="font-style:normal">Esc</i>Back</span></div>')
# HUD
cx,cy,Rr=214,838,128; TT=22; r=Rr+TT/2+3
a=lambda f:(cx+r*math.cos(math.pi/2-2*math.pi*f),cy+r*math.sin(math.pi/2-2*math.pi*f))
arc=lambda f0,f1,n=90:'L'.join(f'{a(f0+(f1-f0)*i/n)[0]:.1f} {a(f0+(f1-f0)*i/n)[1]:.1f}' for i in range(n+1))
SHD='<div class=a style="inset:0;background:radial-gradient(900px 350px at 330px 900px,#070a12c4,#070a1200 72%),radial-gradient(520px 260px at 1790px 90px,#070a12a8,#070a1200 75%)"></div>'
def mapring(hp,extra=''): return f'<defs><clipPath id=c><circle cx="{cx}" cy="{cy}" r="{Rr}"/></clipPath></defs><image href="../out/mini1c.png" x="{cx-Rr-20}" y="{cy-Rr-20}" width="{2*Rr+40}" height="{2*Rr+40}" clip-path="url(#c)"/>{extra}<path d="M{arc(hp,1)}" fill="none" stroke="#070a12" stroke-opacity=".72" stroke-width="{TT}"/><path d="M-20 {cy+r}L{arc(0,hp)}" fill="none" stroke="{Y}" stroke-width="{TT}" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate({cx} {cy+6})"><circle r="20" fill="{K}"/><path d="M0-14 10 11 0 5-10 11Z" fill="{C}"/></g>'
ax,ay=1010,560
def hud(n,key,hold,pad=0):
    b='<img class=bg src="../out/hud1w_bg.png">'+SHD+svg(mapring(.8)+f'<path d="M{ax} {ay}C{ax+40} {ay} {ax+40} {ay-128} {ax+92} {ay-128}L{ax+124} {ay-128}" fill="none" stroke="{C}" stroke-width="9" stroke-linecap="round"/><circle cx="{ax}" cy="{ay}" r="10" fill="{C}"/><circle cx="{ax+154}" cy="{ay-128}" r="35" fill="{C}"/>')
    b+=T(ax+154,ay-147,44,key,'sp d','transform:translateX(-50%)')+T(ax+208,ay-156,62,'Say hello','sp sh')+T(ax+211,ay-94,26,hold,'s sh')
    b+=T(404,840,60,'Walk up Broadway<br>with Mayhew','sp sh','line-height:.9')+T(408,958,28,'2 blocks · Broadway &amp; W 26th St','s sh')
    b+='<div class="a sp sh" style="right:84px;top:60px;font-size:88px">8:43</div><div class="a sp y sh" style="right:84px;top:144px;font-size:54px">$43.15</div>'
    out(n,b)
hud('hud1','F','Hold: mouth off'); hud('line_pad_hud','Y','Hold: mouth off',1)
# a fight: the loop has nearly run out, the police are a second line coming in from the other side
hp=.17; ex,ey=a(hp)
P=[1846-118*i for i in range(5)][::-1]; n=2
pol=f'<path d="M{P[0]} 92H1940" stroke="#070a12" stroke-opacity=".6" stroke-width="22" stroke-linecap="round"/><path d="M{P[5-n]} 92H1940" stroke="{RD}" stroke-width="22" stroke-linecap="round"/>'+''.join(f'<circle cx="{p}" cy="92" r="{21 if i>=5-n else 9}" fill="{C if i>=5-n else "#8d877c"}"/>'+(f'<circle cx="{p}" cy="92" r="10" fill="{RD}"/>' if i>=5-n else '') for i,p in enumerate(P))
b='<img class=bg src="../p1/hud.png">'+SHD+svg(mapring(hp,f'<g clip-path="url(#c)"><circle cx="{cx-18}" cy="{cy-30}" r="92" fill="{RD}" fill-opacity=".34"/><rect x="{cx-70}" y="{cy-84}" width="24" height="24" fill="{C}" stroke="{RD}" stroke-width="7"/><rect x="{cx+40}" y="{cy-70}" width="24" height="24" fill="{C}" stroke="{RD}" stroke-width="7"/></g>')+pol
 +f'<g fill="{C}" stroke="#070a12" stroke-width="2"><circle cx="1040" cy="520" r="6"/></g><path d="M1012 470A56 56 0 0 1 1068 470" fill="none" stroke="{RD}" stroke-width="0"/><path d="M688 330A330 330 0 0 1 830 236" fill="none" stroke="{RD}" stroke-width="24" stroke-linecap="round"/>')
b+=T(404,836,54,'Left arm · wound<br>Ribs · bruise','sp sh')+f'<div class="a sp sh" style="right:84px;top:134px;font-size:56px">Radio cars</div>'
b+=f'<div class="a sp sh" style="right:84px;top:850px;font-size:150px;letter-spacing:-.06em">4<span style="font-size:70px;letter-spacing:-.04em" class=dim>&hairsp;/&hairsp;18</span></div><div class="a s sh" style="right:88px;top:978px;font-size:28px">Hartwell .38 “Patrolman”</div>'
out('line_fight',b)
# phone: the line is the cord, and it runs round the dial
dx,dy,D=470,560,330; hol=''
for i in range(10):
    t=math.radians(-62-i*30); hx,hy=dx+D*.74*math.cos(t),dy+D*.74*math.sin(t); L=['1','2<tspan>','3','4','5','6','7','8','9','0'][i]; hol+=f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="47" fill="#e9e2d2"/><text x="{hx:.1f}" y="{hy+17:.1f}" text-anchor="middle" font-family="Sp" font-weight="900" font-size="48" fill="{K}">{L[0]}</text>'
rr=D+34; coil=''; X=dx+20; 
pts=[]; 
for i in range(561): u=i/560; px=dx+u*1470+40*math.cos(2*math.pi*13*u)-40; py=dy+rr+30-34*math.sin(2*math.pi*13*u)*0-34*(1-math.cos(2*math.pi*0)); pts.append((px,py+34*math.sin(2*math.pi*13*u)))
b=f'<img class=bg src="../p1/bway.png"><div class=a style="inset:0;background:linear-gradient(90deg,#0a1018c8,#0a1018e0 45%,#0a1018d0)"></div>'
b+=svg(f'<circle cx="{dx}" cy="{dy}" r="{D}" fill="#1b1d20"/><circle cx="{dx}" cy="{dy}" r="{D}" fill="none" stroke="#3a3e44" stroke-width="5"/>{hol}<circle cx="{dx}" cy="{dy}" r="{D*.44}" fill="#e9e2d2"/>'
 f'<path d="M{dx+D*.99:.0f} {dy-22}Q{dx+D*.72:.0f} {dy-34} {dx+D*.62:.0f} {dy-64}" stroke="#b9bdc4" stroke-width="17" fill="none" stroke-linecap="round"/>'
 f'<path d="M-20 {dy+rr}H{dx}A{rr} {rr} 0 1 0 {dx-rr*math.sin(math.radians(20)):.1f} {dy+rr*math.cos(math.radians(20)):.1f}" fill="none" stroke="{Y}" stroke-width="28" stroke-linecap="round"/>')
b+=f'<div class="a sp d" style="left:{dx}px;top:{dy-50}px;transform:translateX(-50%);font-size:84px">10¢</div><div class="a s d" style="left:{dx}px;top:{dy+30}px;transform:translateX(-50%);font-size:26px">a call</div>'
b+=T(1000,84,84,'Payphone','sp')
L=[('Carmen Arce','KLondike 5-0114'),('Delroy Tate','KLondike 5-0127'),('Bernard Ostrow','KLondike 5-0156'),('Tina Mercado','KLondike 5-0139'),('Rita Haines','KLondike 5-0161')]
b+=T(1000,222,38,'Call in: Corwin desk','sp')+'<div class="a s y" style="right:84px;top:222px;font-size:28px">1 waiting</div>'
yy=318
for i,(nm,no) in enumerate(L):
    if i==1: b+=T(996,yy,96,nm,'sp')+f'<div class="a s" style="right:84px;top:{yy+36}px;font-size:28px">{no}</div>'+T(1002,yy+104,40,'<span class=y>Pick me up</span>','sp')+T(1002,yy+156,40,'Got a shift for me?','sp'); yy+=252
    else: b+=T(1000,yy,46,nm,'sp')+f'<div class="a" style="right:84px;top:{yy+6}px;font-size:28px">{no}</div>'; yy+=82
out('line_phone',b+keys(('Enter','Call'),('Esc','Hang up')))
# the counter with a controller
