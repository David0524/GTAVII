import re
S=open('ui/line_settings.html').read(); V=open('ui/line_saves.html').read(); G=open('ui/t_garage.html').read()
ln=lambda d:f'<path d="{d}" stroke="#ffbe14" stroke-width="44" fill="none"/>'
w=lambda n,s:open(f'ui/{n}.html','w').write(s)
def sub(s,a,b): assert a in s,a; return s.replace(a,b,1)
w('p_settings',sub(sub(re.sub(r'background:linear-gradient\(90deg,#0b111c00 170px[^"]*?\)(?=")','background:none',S),'<img class=bg src="../out/bg_settings.png">','<div class=a style="inset:0;background:#111c2e"></div>'),'<path d=""/>',ln('M130 -20V1100')))
w('p_saves',sub(sub(V,'<img class=bg src="../out/bg_saves.png">','<div class=a style="inset:0;background:#123039"></div>'),'<path d=""/>',ln('M150 -20V860A140 140 0 0 0 290 1000H1940')))
soft='background:linear-gradient(90deg,#0b111c00 170px,#0b111c60 300px,#0b111c70 1300px,#0b111c40)'
S2=re.sub(r'background:linear-gradient\(90deg,#0b111c00 170px[^"]*?\)(?=")',soft,S)
w('m_settings',sub(S2,'bg_settings','sc_settings')); w('m_saves',sub(V,'bg_saves','sc_saves')); w('p_garage',G)
w('m_garage',sub(G,'V-20H1940V1100H-20Z" fill="#571a22"/>','V-20H1940V1100H-20Z" fill="url(#gp)"/>').replace('<path d="M-20 985','<defs><pattern id="gp" patternUnits="userSpaceOnUse" width="1920" height="1080"><image href="../out/sc_garage.png" width="1920" height="1080"/></pattern></defs><path d="M-20 985',1))
w('p_map','<body style="margin:0"><img src="../out/ui_map1.png" width=1920>'); w('m_map','<body style="margin:0"><img src="../out/sc_map.png" width=1920>')
N='../fonts/n/fontsource-'
FA={'heros':None,'franklin':('libre-franklin-6.0.2','libre-franklin',1,500),'atkinson':('atkinson-hyperlegible-next-6.0.1','atkinson-hyperlegible-next',1),'barlow':('barlow-6.0.2','barlow',1.06)}
base=open('ui/m_settings.html').read()
for k,f in FA.items():
    st='' if not f else '<style>'+''.join(f"@font-face{{font-family:Rd;font-weight:{q};size-adjust:{f[2]*100}%;src:url({N}{f[0]}/package/files/{f[1]}-latin-{f[3] if len(f)>3 and q==400 else q}-normal.woff2)}}" for q in (400,700))+'body{font-family:Rd,He}[style*="font-family:He"]{font-family:Rd!important}</style>'
    w('r_'+k,base.replace('</style>','</style>'+st,1))
    w('rh_'+k,open('ui/hud1.html').read().replace('</style>','</style>'+st,1))
