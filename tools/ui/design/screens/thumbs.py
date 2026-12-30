import math,random
src=open('ui/line.py').read(); exec(src.split("# settings: the line")[0])
exec(src[src.index("cx,cy,Rr="):src.index("ax,ay=1010")])
N='#111c2e'
# --- a call: the voice runs along the line
rnd=random.Random(7); pts=[]
for i in range(0,1921,5):
    e=math.exp(-((i-900)/420)**2)*(.45+.55*abs(math.sin(i/83)))*(.6+.4*math.sin(i/31)); pts.append((i,560-118*e*math.sin(i/9.2)*(1 if i%2 else 1)))
b='<img class=bg src="../p1/bway.png"><div class=a style="inset:0;background:#0a1018d6"></div>'+svg('<path d="M'+'L'.join(f'{x} {y:.1f}' for x,y in pts)+f'" fill="none" stroke="{Y}" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>'+stop(150,560,0)+f'<circle cx="150" cy="560" r="30" fill="{K}"/><circle cx="150" cy="560" r="30" fill="none" stroke="{C}" stroke-width="9"/>'+stop(1770,560,1))
b+=T(84,84,110,'Bernard Ostrow','sp')+T(90,196,30,'KLondike 5-0156','s')
b+=T(84,770,54,'“Forty years I typed what people said in court.<br>Ask me how often it was true.”','','font-weight:700;line-height:1.2')
out('t_call',b+keys(('Esc','Hang up')))
# --- the paper is the paper
H='font-family:Fr;font-weight:900;'
b=f'<style>@font-face{{font-family:Fr;src:url(f/LibreFranklin-500-900.woff2);font-weight:500 900}}@font-face{{font-family:Sc;src:url(f/schola.woff2)}}.pp{{position:absolute;left:560px;top:52px;width:1000px;height:1500px;background:#f1eee6;color:#15130f;box-shadow:0 30px 80px #0009;padding:34px 44px}}.pp *{{white-space:normal}}</style><div class=a style="inset:0;background:{N}"></div>'
b+=svg(f'<path d="M130 -20V900C130 980 170 1010 240 1010H700" stroke="{Y}" stroke-width="40" fill="none"/><path d="M590 948C640 880 690 868 800 868" stroke="{Y}" stroke-width="0" fill="none"/>'+stop(130,300,1)+stop(130,420)+stop(130,510))
b+=f'<div class=pp><div style="display:flex;justify-content:space-between;font:700 24px Fr;border-bottom:4px solid;padding-bottom:10px"><span>Friday, June 21, 1974</span><span>15¢</span></div><div style="{H}font-size:104px;letter-spacing:-.055em;line-height:1;text-align:center;padding:12px 0 14px;border-bottom:4px solid;white-space:nowrap">The Daily Ticker</div><div style="{H}font-size:164px;letter-spacing:-.065em;line-height:.84;margin:30px 0 24px">LONGEST DAY, SHORTEST FUSE</div><div style="font:700 36px/1.15 Fr;letter-spacing:-.02em">Heat, a broke city and hotels changing hands on Broadway</div><div style="columns:2;column-gap:34px;margin-top:26px;font:400 30px/1.3 Sc"><b style="font:800 34px/1.1 Fr">Night clerk foils stick-up at W 31st St hotel</b><br><br><b style="font:800 34px/1.1 Fr">City borrows again to meet payroll, comptroller warns</b><br><br><b style="font:800 34px/1.1 Fr">SRO row: three Broadway hotels sold in a month</b></div></div>'
b+=T(196,70,84,'Paper','sp')+T(196,268,64,'Front<br>page','sp')+T(196,403,34,'Results &amp; the number','sp dim')+T(196,493,34,'Classifieds','sp dim')
b+='<div class="a sp" style="left:1620px;top:84px;font-size:96px">834</div><div class="a s" style="left:1624px;top:180px;font-size:26px">Yesterday’s<br>number</div>'
out('t_paper',b+keys(('Esc','Back')))
# --- passed: the line closes on itself. failed: it is cut
bg='<img class=bg src="../{}"><div class=a style="inset:0;background:linear-gradient(0deg,#0a0f18f0,#0a0f18a0 52%,#0a0f1800 80%)"></div>'
b=bg.format('p2/flat2.png')+svg(f'<path d="M-20 960H1640A96 96 0 1 0 1544 864V960" stroke="{Y}" stroke-width="44" fill="none"/><circle cx="1640" cy="864" r="40" fill="{C}"/><circle cx="1640" cy="864" r="21" fill="{K}"/>')
b+=T(80,560,210,'Done and done','sp','letter-spacing:-.065em')+T(90,780,60,'Hack','sp')+'<div class="a sp y" style="left:330px;top:772px;font-size:84px">$380.00</div>'+T(690,806,28,'Your cut','s')
out('t_passed',b)
b=bg.format('day_hud.png')+svg(f'<path d="M-20 938H760L716 982H-20Z" fill="{Y}"/><g transform="translate(0 46) rotate(3 860 960)"><path d="M880 938H1960V982H836Z" fill="{Y}"/></g>')
b+=T(80,520,260,'Cut','sp','letter-spacing:-.065em')+T(90,770,60,'Hack','sp')+T(330,784,38,'You lost them.','s')
out('t_failed',b+'<div class="h sh" style="bottom:auto;top:600px"><span><i class=k style="font-style:normal">Enter</i>Retry</span><span><i class=k style="font-style:normal">Esc</i>Carry on</span></div>')
# --- the camera: ten pictures in the pack are ten stops
b='<img class=bg src="../p2/flat2.png">'+svg(f'<path fill-rule="evenodd" d="M0 0H1920V1080H0ZM300 70H1620Q1660 70 1660 110V840Q1660 880 1620 880H300Q260 880 260 840V110Q260 70 300 70Z" fill="#090c12" fill-opacity=".86"/><path d="M-20 980H1940" stroke="{Y}" stroke-width="34"/>'+''.join((f'<circle cx="{420+120*i}" cy="980" r="13" fill="{K}"/>' if i<6 else f'<circle cx="{420+120*i}" cy="980" r="13" fill="{Y}" stroke="{K}" stroke-width="5"/>') for i in range(10))+f'<path d="M930 475h-36M990 475h36M960 445v-36M960 505v36" stroke="{C}" stroke-width="6" stroke-linecap="round"/>')
b+=T(84,900,62,'6 exposures','sp sh')
out('t_photo',b+'<div class="h sh" style="bottom:22px;top:auto"><span><i class=k style="font-style:normal">P</i>Photo</span></div>')
