# the pages not shown yet: record, custody, hospital, the five steps of the police; and call and failure in the final letters
import sys,re; sys.path.insert(0,'.')
from plates import plate,path
src=open('ui/line.py').read(); exec(src.split("# settings: the line")[0])
FR='<style>'+''.join(f"@font-face{{font-family:Rd;font-weight:{a};src:url(../fonts/n/fontsource-libre-franklin-6.0.2/package/files/libre-franklin-latin-{q}-normal.woff2)}}" for a,q in ((400,500),(700,700)))+'body{font-family:Rd}.sh{text-shadow:0 0 2px #070a12,0 0 3px #070a12,0 0 5px #070a12,0 0 9px #070a12,0 0 16px #070a12cc,0 0 28px #070a1299!important}</style>'
def out(n,b): open(f'ui/{n}.html','w').write(CSS+FR+b)
BAR=f'<defs><pattern id=bar width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="skewX(-38)"><rect width="56" height="56" fill="{C}"/><rect width="30" height="56" fill="{RD}"/></pattern><pattern id=old width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="skewX(-38)"><rect width="56" height="56" fill="#b5ada0"/><rect width="30" height="56" fill="#3a3a40"/></pattern></defs>'
R=lambda r,y,s,t,c='',st='':f'<div class="a {c}" style="right:{r}px;top:{y}px;font-size:{s}px;{st}">{t}</div>'
# --- record: the line is how much of the city is yours
plate('Asphalt025C',1500,'#16253e','out/sc_record.png',path([(150,-60),(150,1140)]),rel=4.2,var=1.0,wear=1.2,gloss=.22)
b='<img class=bg src="../out/sc_record.png"><div class=a style="inset:0;background:linear-gradient(90deg,#0b111c00 190px,#0b111c60 320px)"></div>'
b+=svg(stop(150,560,1)+stop(150,700)+stop(150,780))
b+=T(216,70,84,'Record','sp')+T(216,196,230,'8.4<span style="font-family:Rd;font-weight:700;font-size:150px">%</span>','sp y')+T(222,420,28,'Of the city, all told','s')
for y,t,on in ((560,'The numbers',1),(700,'Checklist',0),(780,'Achievements',0)): b+=T(216,y-(34 if on else 17),66 if on else 34,t,'sp' if on else 'sp dim')
G=[('Getting around',[('Walked','14.2 mi'),('Driven','31.8 mi'),('Cab fares taken','17'),('Subway rides','6')]),('Money',[('Earned','$2,418.50'),('Spent','$1,903.15'),('Bribes paid','$310')]),('Trouble',[('Arrests','2'),('Pursuits escaped','5'),('Hydrants opened','3')])]
y=84
for g,rows in G:
    b+=T(960,y,48,g,'sp'); y+=66
    for l,v in rows: b+=T(963,y,30,l,'','font-weight:400')+R(84,y,30,v,'','font-weight:700'); y+=50
    y+=36
out('n_record',b+keys(('Enter','Select'),('Esc','Back')))
# --- custody: the yellow line runs into the sawhorse
plate('Bricks097',980,'#13393f','out/sc_custody.png',None,lamp=(1500,40,620),rel=1.1,var=.2,gloss=.35)
b='<img class=bg src="../out/sc_custody.png">'+svg(BAR+f'<path d="M-20 334H700" stroke="{Y}" stroke-width="44"/><rect x="752" y="312" width="1200" height="44" fill="url(#bar)" stroke="#070a12" stroke-width="5"/><rect x="712" y="286" width="96" height="96" fill="{C}" stroke="#070a12" stroke-width="5"/><rect x="738" y="312" width="44" height="44" fill="{K}"/>')
b+=T(84,96,170,'In custody','sp')+R(84,120,30,'Fine <b style="margin-left:18px">$25</b><br>Priors <b style="margin-left:18px">None</b>','s r','text-align:right;line-height:1.5')
O=[('The desk sergeant','$18','1 h','An envelope for the desk sergeant. If he won’t take it, you keep the money.','Property back'),('Call a lawyer','$100','3 h','',''),('Bail · Delphine comes down','$25','2 h','',''),('Sit out the night','$25','10 h','','')]
y=452
for i,(n,p,h,note,prop) in enumerate(O):
    if i==0: b+=T(84,y,92,n,'sp')+R(260,y+4,92,p,'sp y')+R(84,y+30,34,h,'s')+T(88,y+98,28,note,'s r')+T(88,y+140,28,prop,'s'); y+=232
    else: b+=T(84,y,44,n,'sp')+R(260,y,44,p,'sp y')+R(84,y+4,32,h,'s r'); y+=74
out('n_custody',b+keys(('Enter','Choose')))
# --- hospital: the line gone flat, and one beat left in it
b='<div class=a style="inset:0;background:#111c2e"></div>'+svg(f'<path d="M-20 620H1180L1222 520L1276 742L1322 580L1346 620H1940" stroke="{Y}" stroke-width="26" fill="none" stroke-linejoin="miter"/>')
b+=T(84,150,250,'Still breathing','sp','letter-spacing:-.03em!important')+T(94,420,38,'Tenth Avenue Hospital · 6 hours on a gurney','s')
for i,(l,v) in enumerate((('Bill','$100.00'),('Paid from your pockets','$42.30'),('Owed to the hospital','$57.70'))): b+=T(94,760+56*i,32,l,'s r')+T(560,756+56*i,40,v,'sp y')
out('n_hospital',b+keys(('Enter','Retry'),('Esc','Carry on from here')))
# --- the police, five steps, and the search
N=['the beat cop','radio cars','sector cars converging','roadblocks','the precinct surge','searching']
from PIL import Image
b='<style>html,body{height:1560px!important;background:#0c0f15}</style>'
for i,n in enumerate(N):
    k=i+1 if i<5 else 3; ox,oy=(i%2)*970,(i//2)*525; Q=[950-74-118*j for j in range(5)][::-1]; lost=i==5
    s=f'<rect x="{Q[0]-8}" y="62" width="{960-Q[0]}" height="30" fill="#070a12" fill-opacity=".66"/><rect x="{Q[5-k]}" y="60" width="{960-Q[5-k]}" height="34" fill="url(#{"old" if lost else "bar"})" stroke="#070a12" stroke-width="4"/>'
    for j,p in enumerate(Q): s+=(f'<rect x="{p-23}" y="54" width="46" height="46" fill="{"#b5ada0" if lost else C}" stroke="#070a12" stroke-width="4"/>'+(f'<rect x="{p-11}" y="66" width="22" height="22" fill="{K}"/>' if not lost else f'<rect x="{p-13}" y="64" width="26" height="26" fill="#26262c"/>')) if j>=5-k else f'<rect x="{p-8}" y="69" width="16" height="16" fill="#b5ada0"/>'
    if lost: s+=f'<circle cx="{Q[2]-74}" cy="77" r="22" fill="none" stroke="#070a12" stroke-width="16"/><circle cx="{Q[2]-74}" cy="77" r="22" fill="none" stroke="{C}" stroke-width="8" pathLength="100" stroke-dasharray="62 100" transform="rotate(-90 {Q[2]-74} 77)"/>'
    b+=f'<div class=a style="left:{ox}px;top:{oy}px;width:950px;height:505px;overflow:hidden"><img src="../{"day_hud" if i in (1,4) else "p4/fight0"}.png" style="position:absolute;left:-970px;top:0;width:1920px"><svg style="position:absolute;left:0;top:0" width=950 height=505>{BAR}{s}</svg><div class="a sp sh" style="right:84px;top:122px;font-size:56px">{n[0].upper()+n[1:]}</div></div>'
out('n_police',b)
# --- the two older ones in the final letters
for a,z in (('line_phone','n_phone'),('t_failed2','n_failed')):
    s=open(f'ui/{a}.html').read(); open(f'ui/{z}.html','w').write(s.replace('</style>','</style>'+FR,1).replace('a call</div>','a call</div>'))
