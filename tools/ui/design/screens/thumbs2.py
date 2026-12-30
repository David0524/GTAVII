src=open('ui/line.py').read(); exec(src.split("# settings: the line")[0])
SW=[('Harvest gold','#c8902c'),('Avocado','#6f7a3a'),('Maroon','#6e1f2a'),('Sky blue','#6fa3c8'),('Midnight green','#1f3a30'),('Black','#141414'),('White','#ece9e1'),('Candy apple red','#a3201f')]
# garage: the car stands on the line, the jobs hang beside it
b='<div class=a style="inset:0;background:#4a141c"></div><img class=bg style="left:-190px" src="../p4/car.png">'+'<div class=a style="inset:0;background:radial-gradient(900px 300px at 260px 90px,#0008,#0000),linear-gradient(0deg,#000a,#0000 26%)"></div>'
b+=svg('<path d="M-20 985H1010C1120 985 1180 930 1180 820V-20H1940V1100H-20Z" fill="#571a22"/>'+f'<path d="M-20 985H1010C1120 985 1180 930 1180 820V-20" stroke="{Y}" stroke-width="40" fill="none"/>'+stop(1180,230,1)+''.join(stop(1180,q) for q in (520,594,668,742)))
b+=T(84,66,92,'Ostrander<br>Bancroft Taxi','sp sh')
J=[('Heavy-duty<br>suspension','$250'),('Hidden compartment','$400'),('CB radio, whip antenna','$170'),('Slotted mag wheels','$260'),('Tinted glass','$105')]
QS=(230,520,594,668,742)
for i,((n,p),q) in enumerate(zip(J,QS)):
    b+=T(1250,q-(32 if i==0 else 17),66 if i==0 else 34,n,'sp','' if i==0 else 'font-weight:700;letter-spacing:-.03em')+f'<div class="a sp y" style="right:84px;top:{q-32 if i==0 else q-17}px;font-size:{66 if i==0 else 34}px">{p}</div>'
b+=T(1253,336,27,'Takes potholes on Ninth<br>and keeps your fillings','s r')
b+=T(84,900,44,'Respray','sp sh')+svg(''.join(f'<circle cx="{330+78*i}" cy="916" r="28" fill="{h}" stroke="{C}" stroke-width="{7 if i==0 else 2.5}"/>' for i,(_,h) in enumerate(SW)))
out('t_garage',b+keys(('Enter','Install'),('Esc','Leave')))
# wardrobe: he stands in the loop of the line
b='<div class=a style="inset:0;background:#3a3f1c"></div><img class=bg style="left:-750px" src="../p4/lead.png">'+'<div class=a style="inset:0;background:linear-gradient(180deg,#0009,#0000 24%)"></div>'
b+=svg('<path d="M1010 -20H1940V1100H1010Z" fill="#434a20"/>'+f'<path d="M1010 -20V1100" stroke="{Y}" stroke-width="40" fill="none"/>'+stop(1010,330,1)+''.join(stop(1010,q) for q in (170,500,570,640,710)))
L=[('Suits & dresses',170),('Coats & jackets',330),('Shirts & tops',500),('Trousers & skirts',570),('Shoes',640),('Hats',710)]
for n,q in L:
    on=q==330; b+=T(1080,q-(34 if on else 17),66 if on else 34,n.replace('&','&amp;'),'sp' if on else 'sp dim','' if on else 'font-weight:700;letter-spacing:-.03em')
b+=T(1083,384,32,'Sport coat','s')+'<div class="a sp y" style="right:84px;top:376px;font-size:52px">$38</div>'
b+=T(84,70,30,'<span class=y>Mr. Feeney</span>&ensp;Sir looks like a forty-two long<br>who’s been wearing a forty.','s sh')
out('t_wardrobe',b+keys(('Enter','Buy'),('Esc','Leave')))
