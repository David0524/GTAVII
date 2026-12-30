import math,sys
src=open('ui/line.py').read(); exec(src.split("# settings: the line")[0]); exec(src[src.index("cx,cy,Rr="):src.index("ax,ay=1010")])
bg=sys.argv[1]; ax,ay=(float(v) for v in sys.argv[2].split(','))   # where the lens points
defs=f'<defs><pattern id=bar width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="skewX(-38)"><rect width="56" height="56" fill="{C}"/><rect width="30" height="56" fill="{RD}"/></pattern><pattern id=hat width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="16" fill="{RD}"/></pattern></defs>'
sq=lambda x,y,s=13:f'<rect x="{x-s}" y="{y-s}" width="{2*s}" height="{2*s}" fill="{C}" stroke="{RD}" stroke-width="7"/>'
hp=.17
# what is left of the loop comes apart into short pieces, and beats
seg=''.join(f'<path d="M{arc(a0,a0+.024,8)}" fill="none" stroke="{Y}" stroke-width="{TT}"/>' for a0 in (.045,.092,.139))
ring=f'<clipPath id=c><circle cx="{cx}" cy="{cy}" r="{Rr}"/></clipPath><image href="../out/mini1c.png" x="{cx-Rr-20}" y="{cy-Rr-20}" width="{2*Rr+40}" height="{2*Rr+40}" clip-path="url(#c)"/><g clip-path="url(#c)"><circle cx="{cx-18}" cy="{cy-30}" r="92" fill="url(#hat)" fill-opacity=".75" stroke="{RD}" stroke-width="7"/>{sq(cx-58,cy-72,11)}{sq(cx+52,cy-58,11)}</g><path d="M{arc(.02,1)}" fill="none" stroke="#070a12" stroke-opacity=".8" stroke-width="{TT}"/><path d="M-20 {cy+r}L{arc(0,.026,8)}" fill="none" stroke="{Y}" stroke-width="{TT}"/>{seg}<g transform="translate({cx} {cy+6})"><circle r="20" fill="{K}"/><path d="M0-14 10 11 0 5-10 11Z" fill="{C}"/></g>'
P=[1846-118*i for i in range(5)][::-1]; n=2
pol=f'<path d="M{P[0]} 92H1940" stroke="#070a12" stroke-opacity=".66" stroke-width="30"/><rect x="{P[5-n]}" y="75" width="{1960-P[5-n]}" height="34" fill="url(#bar)" stroke="#070a12" stroke-width="4"/>'+''.join((f'<rect x="{p-23}" y="69" width="46" height="46" fill="{C}" stroke="#070a12" stroke-width="4"/><rect x="{p-11}" y="81" width="22" height="22" fill="{K}"/>' if i>=5-n else f'<rect x="{p-8}" y="84" width="16" height="16" fill="#b5ada0"/>') for i,p in enumerate(P))
t0=math.radians(-138); q=lambda rr,t:f'{ax+rr*math.cos(t):.1f} {ay+rr*math.sin(t):.1f}'
hit=f'<path d="M{q(300,t0-.34)}A300 300 0 0 1 {q(300,t0-.1)}L{q(352,t0)}L{q(300,t0+.1)}A300 300 0 0 1 {q(300,t0+.34)}L{q(272,t0+.31)}A272 272 0 0 0 {q(272,t0-.31)}Z" fill="{RD}" stroke="{C}" stroke-width="5" stroke-linejoin="round"/>'
b=f'<img class=bg src="{bg}">'+SHD+svg(defs+ring+pol+hit+f'<g fill="none" stroke="#070a12" stroke-width="7"><circle cx="{ax}" cy="{ay}" r="15"/></g><circle cx="{ax}" cy="{ay}" r="15" fill="none" stroke="{C}" stroke-width="4"/><circle cx="{ax}" cy="{ay}" r="2.5" fill="{C}"/>')
b+=T(404,836,54,'Left arm · wound<br>Ribs · bruise','sp sh')+'<div class="a sp sh" style="right:84px;top:140px;font-size:56px">Radio cars</div>'
b+='<div class="a sp sh" style="right:84px;top:850px;font-size:150px;letter-spacing:-.06em">4<span style="font-size:70px;letter-spacing:-.04em" class=dim>&hairsp;/&hairsp;18</span></div><div class="a s sh" style="right:88px;top:978px;font-size:28px">Hartwell .38 “Patrolman”</div>'
out('line_fight',b)
