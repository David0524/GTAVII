F=[('Our own, drawn from the line','font-family:L;letter-spacing:-.012em',1),('League Spartan (until now)','font-family:A;font-weight:900;letter-spacing:-.055em',1.06),('Caprasimo','font-family:B;letter-spacing:-.04em',.98),('Anton','font-family:C;letter-spacing:-.01em',1.12),('Gloock','font-family:D;letter-spacing:-.045em',1.06)]
css="<meta charset=utf-8><style>@font-face{font-family:L;src:url(f/line.ttf)}@font-face{font-family:A;src:url(f/league-spartan-900.ttf)}@font-face{font-family:B;src:url(f/caprasimo-latin-400-normal.woff2)}@font-face{font-family:C;src:url(f/anton-400.ttf)}@font-face{font-family:D;src:url(f/gloock-400.ttf)}@font-face{font-family:He;src:url(f/T74Heros-400.woff2)}@font-face{font-family:He;src:url(f/T74Heros-700.woff2);font-weight:700}*{margin:0;box-sizing:border-box}body{width:1920px;height:1080px;background:#111c2e;color:#fff1d8;overflow:hidden;position:relative}.a{position:absolute;white-space:nowrap}</style>"
b=''
for i,(n,st,k) in enumerate(F):
    y=[40,420,590,760,920][i]; big=i==0
    b+=f'<div class=a style="left:70px;top:{y+ (0 if big else 12)}px;font:700 24px He;color:#c9bfa8">{n}</div>'
    if big: b+=f'<div class=a style="left:62px;top:{y+34}px;{st};font-size:230px;line-height:1">Tenderloin <span style="color:#ffbe14">’74</span></div><div class=a style="left:66px;top:{y+268}px;{st};font-size:76px;line-height:1">Tuna on rye <span style="color:#ffbe14">85¢</span> &nbsp;Walk up Broadway &nbsp;8:43 &nbsp;$43.15</div>'
    else: b+=f'<div class=a style="left:66px;top:{y+42}px;{st};font-size:{98*k:.0f}px;line-height:1.1">Tenderloin <span style="color:#ffbe14">’74</span></div><div class=a style="left:880px;top:{y+42+14}px;{st};font-size:{76*k:.0f}px;line-height:1.1">Tuna on rye <span style="color:#ffbe14">85¢</span> &nbsp;8:43</div>'
b+='<div class=a style="right:70px;top:46px;width:0"></div>'
open('ui/study_type.html','w').write(css+b)
C=[('#111c2e','Midnight','night, settings'),('#123039','Bottle green','saves'),('#0f6466','Counter green','food'),('#571a22','Maroon','garage'),('#434a20','Avocado','clothes'),('#efe9da','Newsprint','paper')]
b=''; w=320
for i,(h,n,u) in enumerate(C):
    ink='#1b1916' if n=='Newsprint' else '#fff1d8'; b+=f'<div class=a style="left:{i*w}px;top:0;width:{w}px;height:1080px;background:{h}"></div><div class=a style="left:{i*w+30}px;top:856px;font:42px/1 L;color:{ink}">{n}</div><div class=a style="left:{i*w+31}px;top:908px;font:26px He;color:{ink}">{u}</div><div class=a style="left:{i*w+31}px;top:996px;font:24px He;color:{ink};opacity:.75">{h}</div>'
P=lambda y,c:f'<path d="M-20 {y}H1700C1800 {y} 1850 {y-60} 1850 {y-160}V-20" stroke="{c}" stroke-width="46" fill="none"/>'
L=[('Teddy','#ffbe14',770,90),('Delphine','#ff7a5c',600,90),('Nick','#6fb7e8',430,90)]
b+='<svg class=a style="left:0;top:0" width=1920 height=1080>'+''.join(f'<path d="M-20 {y}H{1560-i*90}a130 130 0 0 0 130 -130V-20" stroke="{c}" stroke-width="46" fill="none"/><circle cx="90" cy="{y}" r="40" fill="#fff1d8"/><circle cx="90" cy="{y}" r="21" fill="#14100a"/>' for i,(n,c,y,_) in enumerate(L))+'</svg>'
for i,(n,c,y,_) in enumerate(L): b+=f'<div class=a style="left:44px;top:{y-122}px;font:80px/1 L;color:#fff1d8">{n}</div>'
b+='<div class=a style="left:44px;top:60px;font:110px/1 L;color:#fff1d8">A color for each lead</div>'
open('ui/study_color.html','w').write(css+b)
