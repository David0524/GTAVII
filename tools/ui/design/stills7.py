# pockets and business
exec(open('ui/stills6.py').read().split("# --- record")[0])
import math
# --- pockets: he wears the line like a belt; each stop is a place to carry things, and the word beside it says who can see them
import os; G='/home/user/gtavii/public'
b='<div class=a style="inset:0;background:#123039"></div>'+svg(f'<path d="M-20 1000H60A90 90 0 0 0 150 910V-20" stroke="{Y}" stroke-width="44" fill="none"/>'+stop(150,254,1)+stop(150,640)+stop(150,744)+stop(150,848))
b+=T(216,60,84,'Pockets','sp')+T(216,220,66,'Pockets','sp')+T(220,292,28,'Trousers and shirt &nbsp;·&nbsp; <b>Hidden</b>','s r')
for i,(n,q) in enumerate((('Snub-nose .38 “Pocket Dutchman”','In hand'),('Corwin master keys',''),('Coffee, regular (paper cup)',''),('Subway token','3'))):
    on=i==3; b+=T(220,358+52*i,32,n,'y' if on else '','font-weight:700' if on else 'font-weight:500')+(T(800,360+52*i,28,q,'s') if q else '')
for y,n,w,st in ((640,'Jacket','Inside pocket, waistband','Hidden'),(744,'Long coat','Under the coat','Seen'),(848,'In your hands','Everyone can see','Seen')): b+=T(216,y-30,38,n,'sp')+T(220,y+12,26,f'{w} &nbsp;·&nbsp; <b>{st}</b>','s r')
b+=f'<div class=a style="left:1060px;top:190px;width:540px;height:540px;border-radius:50%;background:url(file://{G}/ui/goods/subway_token.webp) 50% 50%/cover;box-shadow:0 0 0 14px {C}"></div>'
b+=T(1010,782,100,'Subway token','sp')+T(1730,782,100,'3','sp y')+T(1016,894,28,'Wearing &nbsp;<b>Night-desk sport coat</b>','s r')
b+='<div class="a sp y" style="right:84px;top:66px;font-size:70px">$42.30</div>'+R(84,138,26,'Cash on hand','s')
out('n_pockets',b+keys(('Enter','Use'),('Esc','Back')))
# --- business: the line is eight weeks of money
lw=3531; tr=[round(lw*(.8+.4*abs(math.sin(i*1.7+lw)))) for i in range(8)]; X=[-20]+[150+i*215 for i in range(8)]; lo,hi=min(tr),max(tr); f=lambda v:610-(v-lo)/(hi-lo)*200; ys=[f(tr[0])]+[f(v) for v in tr]
d=f'M{X[0]} {ys[0]:.0f}'
for i in range(1,9): d+=(f'L{X[i]} {ys[i]:.0f}' if i==1 else f'C{X[i-1]+90} {ys[i-1]:.0f} {X[i]-90} {ys[i]:.0f} {X[i]} {ys[i]:.0f}')
b='<div class=a style="inset:0;background:#123039"></div>'+svg(f'<path d="{d}" stroke="{Y}" stroke-width="36" fill="none" stroke-linecap="butt"/>'+''.join(stop(x,round(y),i==7) for i,(x,y) in enumerate(zip(X[1:],ys[1:]))))
dl=tr[7]-tr[6]
b+=T(84,70,84,'Business','sp')+T(84,186,150,f'${tr[7]:,}','sp y')+T(92,330,28,'This week’s take','s')+T(330,330,28,f'{"+" if dl>=0 else "−"}${abs(dl):,} on last week','s r')
b+=T(84,716,60,'Wash-and-Dry laundromat','sp')+T(88,776,27,'9th Ave block &nbsp;·&nbsp; run by Mrs. Ocasio &nbsp;·&nbsp; 2 staff','s r')
b+=T(88,836,28,'<b>Shakedown</b>&ensp;A sergeant from Midtown South wants $300<br>more a week “for the inspector”. Due Monday.','s r')+T(88,930,38,'<span class="y sp">Pay it</span>&emsp;<span class=sp>Refuse</span>&emsp;<span class=sp>Handle it yourself</span>')
b+=T(1190,722,48,'For sale','sp')+T(1190,800,34,'Eighth Ave newsstand','sp')+R(84,800,34,'$1,200','sp y')+T(1190,860,34,'Parking garage','sp')+R(84,860,34,'$65,000','sp y')
out('n_business',b+keys(('Enter','Choose'),('Esc','Back'))); print(tr)
