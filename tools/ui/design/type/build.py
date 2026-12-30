"""Broadway-less by name: 'T74 Line', a headline alphabet drawn with one stroke. python3 type/build.py [stroke] [out]"""
import math,sys
from shapely.geometry import LinearRing,LineString,Point,Polygon,box
from shapely.ops import unary_union
from shapely import affinity
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
S=float(sys.argv[1]) if len(sys.argv)>1 else 178; OUT=sys.argv[2] if len(sys.argv)>2 else 'type/T74Line.ttf'
H=S/2; X=610; CAP=790; ASC=812; DSC=-206; t=X-H; b=H; W=556; TH=S*.60      # x-height, caps, ascender, descender; TH: bars inside a letter are thinner
def arc(cx,cy,r,a0,a1,ry=None):
    n=max(6,int(abs(a1-a0)/4)); return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+(ry or r)*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def st(p,w=None,cap='flat',join='round'): return LineString(p).buffer((w or S)/2,cap_style=cap,join_style=join,quad_segs=24,mitre_limit=8)
def v(x,y0,y1,w=None): return st([(x,y0),(x,y1)],w)
def h(x0,x1,y,w=None): return st([(x0,y),(x1,y)],w)
def bowl(w=W,y0=b,y1=None,r=None):
    y1=t if y1 is None else y1; l,rr=H,w-H; r=r or (rr-l)/2; return LinearRing(arc(l+r,y1-r,r,90,180)+arc(l+r,y0+r,r,180,270)+arc(rr-r,y0+r+.01,r,270,360)+arc(rr-r,y1-r+.01,r,0,90)).buffer(S/2,quad_segs=24)
def dot(x,y,r=None): return Point(x,y).buffer(r or S*.60,quad_segs=32)
U=lambda *a: unary_union(a)
G={}
def g(c,w,s,lsb=36,rsb=36): G[c]=(w,s,lsb,rsb)
R=(W-S)/2; m=W/2; rr=W-H                      # bend radius of the lowercase, its middle and right stem
STEM=30; RND=14                                # side room for straight and for round sides
arch=lambda x0,x1,y0=0,top=t:st([(x0,y0)]+arc((x0+x1)/2,top-(x1-x0)/2,(x1-x0)/2,180,0)+[(x1,y0)])
cup=lambda x0,x1,y1,bot=b:st([(x0,y1)]+arc((x0+x1)/2,bot+(x1-x0)/2,(x1-x0)/2,180,360)+[(x1,y1)])
g('a',W,U(bowl(),v(rr,0,X)),RND,STEM); g('b',W,U(bowl(),v(H,0,ASC)),STEM,RND); g('d',W,U(bowl(),v(rr,0,ASC)),RND,STEM); g('o',W,bowl(),RND,RND); g('p',W,U(bowl(),v(H,DSC,X)),STEM,RND); g('q',W,U(bowl(),v(rr,DSC,X)),RND,STEM)
g('c',W-34,st(arc(m,t-R,R,24,180)+arc(m,b+R,R,180,336)),RND,18)
g('e',W,U(st([(rr,X*.5-TH*.5)]+arc(m,t-R,R,0,180)+arc(m,b+R,R,180,332)),h(H,rr+H,X*.5,TH)),RND,26)
g('f',360,U(st([(122,0)]+[(122,ASC-H-118)]+arc(240,ASC-H-118,118,180,90)+[(360,ASC-H)]),h(0,346,X-TH/2,TH)),8,2)
g('g',W,U(bowl(),st([(rr,X)]+[(rr,DSC+H+150)]+arc(rr-150,DSC+H+150,150,0,-90)+[(70,DSC+H)])),RND,STEM)
g('h',W,U(v(H,0,ASC),arch(H,rr)),STEM,STEM); g('n',W,U(v(H,0,X),arch(H,rr)),STEM,STEM); g('u',W,U(v(rr,0,X),cup(H,rr,X)),STEM,STEM)
g('m',850,U(v(H,0,X),arch(H,425),arch(425,850-H)),STEM,STEM)
g('i',S,U(v(H,0,X),dot(H,X+S*.98)),STEM,STEM); g('j',250,U(st([(250-H,X),(250-H,DSC+H+110)]+arc(250-H-110,DSC+H+110,110,0,-90)+[(0,DSC+H)]),dot(250-H,X+S*.98)),0,STEM)
g('k',540,U(v(H,0,ASC),st([(H,X*.34),(466,X+50)]).intersection(box(0,0,900,X)),st([(230,X*.54),(480,-50)]).intersection(box(0,0,900,X))),STEM,8)
g('l',284,st([(H,ASC),(H,b+116)]+arc(H+116,b+116,116,180,270)+[(284,b)]),STEM,2)
g('r',366,U(v(H,0,X),st([(H,X*.42)]+arc(H+200,t-200,200,180,90)+[(366,t)])),STEM,0)
rs=(t-b)/4; g('s',480,st([(452,t),(H+rs,t)]+arc(H+rs,t-rs,rs,90,270)+[(480-H-rs,X/2)]+arc(480-H-rs,b+rs,rs,90,-90)+[(22,b)],S*.90),14,14)
g('t',360,U(st([(122,CAP-20),(122,b+118)]+arc(240,b+118,118,180,270)+[(356,b)]),h(0,346,X-TH/2,TH)),6,2)
def wedge(pts,y0,y1,w=None): return st([(pts[0][0]+(pts[0][0]-pts[1][0])*.3,pts[0][1]+(pts[0][1]-pts[1][1])*.3)]+pts[1:-1]+[(pts[-1][0]+(pts[-1][0]-pts[-2][0])*.3,pts[-1][1]+(pts[-1][1]-pts[-2][1])*.3)],w,join='mitre').intersection(box(-300,y0,2000,y1))
g('v',560,wedge([(88,X),(280,S*.46),(472,X)],0,X,S*.97),4,4); g('w',860,wedge([(84,X),(246,S*.44),(430,X-S*.5),(614,S*.44),(776,X)],0,X,S*.88),4,4)
g('x',560,U(st([(-6,-110),(566,X+110)]),st([(-6,X+110),(566,-110)])).intersection(box(0,0,560,X)),4,4)
g('y',W,U(cup(H,rr,X),st([(rr,X),(rr,DSC+H+150)]+arc(rr-150,DSC+H+150,150,0,-90)+[(70,DSC+H)])),STEM,STEM)
g('z',490,U(h(0,490,t,S*.88),h(0,490,b,S*.88),st([(40,b-30),(450,t+30)],S*.9).intersection(box(0,0,490,X))),14,14)
# capitals: the same bends, one size up
CW=640; CT=CAP-H; CR=(CW-S)/2; cr=CW-H
cb=lambda w,y0,y1,r:st([(H,y1),(w-H-r,y1)]+arc(w-H-r,y1-r,r,90,0)+arc(w-H-r,y0+r,r,0,-90)+[(H,y0)])
g('O',CW+20,bowl(CW+20,b,CT),RND,RND); g('Q',CW+20,U(bowl(CW+20,b,CT),st([(360,230),(600,-30)],S*.9)),RND,20)
g('C',CW-10,st(arc(CW/2,CT-CR,CR,26,180)+arc(CW/2,b+CR,CR,180,334)),RND,16)
g('G',CW,U(st(arc(CW/2,CT-CR,CR,26,180)+arc(CW/2,b+CR,CR,180,360)+[(cr,CAP*.5)]),h(CW*.52,CW,CAP*.5-TH*.2,TH)),RND,STEM)
g('D',CW,U(v(H,0,CAP),cb(CW,b,CT,225)),STEM,RND)
g('B',580,U(v(H,0,CAP),cb(556,CAP/2+4,CT,(CT-CAP/2-4)/2),cb(580,b,CAP/2+4,(CAP/2+4-b)/2)),STEM,26)
pb=CAP*.40; g('P',570,U(v(H,0,CAP),cb(570,pb,CT,(CT-pb)/2)),STEM,14); g('R',592,U(v(H,0,CAP),cb(574,pb,CT,(CT-pb)/2),st([(290,pb+30),(530,-60)]).intersection(box(0,0,800,pb+40))),STEM,10)
g('T',560,U(h(0,560,CT),v(280,0,CT)),8,8); g('L',470,st([(H,CAP),(H,b+150)]+arc(H+150,b+150,150,180,270)+[(470,b)]),STEM,8)
g('E',500,U(v(H,0,CAP),h(H,500,CT),h(H,466,CAP/2,TH*1.08),h(H,500,b)),STEM,22); g('F',480,U(v(H,0,CAP),h(H,480,CT),h(H,450,CAP*.47,TH*1.08)),STEM,4)
g('H',CW,U(v(H,0,CAP),v(cr,0,CAP),h(H,cr,CAP/2,TH*1.1)),STEM,STEM); g('I',S,v(H,0,CAP),STEM,STEM); g('J',430,st([(430-H,CAP),(430-H,b+145)]+arc(430-H-145,b+145,145,0,-150)),14,STEM)
g('U',CW,cup(H,cr,CAP),STEM,STEM); g('N',CW,U(v(H,0,CAP),arch(H,cr,0,CT)),STEM,STEM); g('M',930,U(v(H,0,CAP),arch(H,465,0,CT),arch(465,930-H,0,CT)),STEM,STEM)
g('A',CW,U(arch(H,cr,0,CT),h(H,cr,CAP*.36,TH*1.05)),STEM,STEM)
g('K',610,U(v(H,0,CAP),st([(H,CAP*.36),(540,CAP+40)]).intersection(box(0,0,900,CAP)),st([(250,CAP*.55),(560,-50)]).intersection(box(0,0,900,CAP))),STEM,6)
g('V',640,wedge([(90,CAP),(320,S*.44),(550,CAP)],0,CAP),2,2); g('W',990,wedge([(88,CAP),(284,S*.42),(495,CAP-S*.3),(706,S*.42),(902,CAP)],0,CAP,S*.92),2,2); g('X',570,U(st([(-20,-80),(590,CAP+80)]),st([(-20,CAP+80),(590,-80)])).intersection(box(0,0,570,CAP)),4,4)
g('Y',600,U(cup(H,600-H,CAP,CAP*.42),v(300,0,CAP*.45)),STEM-10,STEM-10); rS=(CT-b)/4; g('S',570,st([(536,CT),(H+rS,CT)]+arc(H+rS,CT-rS,rS,90,270)+[(570-H-rS,CAP/2)]+arc(570-H-rS,b+rS,rS,90,-90)+[(28,b)]),14,16)
g('Z',560,U(h(0,560,CT),h(0,560,b),st([(50,b-40),(510,CT+40)]).intersection(box(0,0,560,CAP))),12,12)
# figures share one width, so money and time do not jump
F=556; fr=F-H; f=lambda c,s,l=10,r=10:g(c,F,s,l,r)
f('0',bowl(F,b,CT)); f('1',U(v(330,0,CAP),h(120,330,CAP-S*.42,S*.84))) ; f('2',U(st(arc(F/2,CT-190,190,165,0)+[(fr,CT-200)]+[(fr-6,CAP*.52),(H+30,b)],join='round'),h(H-60,F-10,b)).intersection(box(0,0,F,CAP)))
r3=(CT-b)/4; f('3',U(st([(40,CT),(fr-r3,CT)]+arc(fr-r3,CT-r3,r3,90,-90)+[(180,CAP/2)]),st([(180,CAP/2),(fr-r3,CAP/2)]+arc(fr-r3,b+r3,r3,90,-90)+[(30,b)])))
f('4',U(v(390,0,CAP),h(0,F,CAP*.27,S*.86),st([(350,CAP+60),(H-6,CAP*.25)],S*.88).intersection(box(0,CAP*.16,F,CAP))),8,8)
r5=(CAP*.60-b)/2; f('5',U(h(H-10,F-34,CT),v(H+10,CAP*.5,CAP),st([(H+10,CAP*.60),(fr-r5,CAP*.60)]+arc(fr-r5,b+r5,r5,90,-90)+[(26,b)])))
f('6',U(bowl(F,b,CAP*.60,(CAP*.6-b)/2),st([(H,b+150),(H,CT-190)]+arc(H+190,CT-190,190,180,62)))); f('9',affinity.rotate(U(bowl(F,b,CAP*.60,(CAP*.6-b)/2),st([(H,b+150),(H,CT-190)]+arc(H+190,CT-190,190,180,62))),180,origin=(F/2,CAP/2)))
f('7',U(h(0,F,CT),st([(F-70,CT+40),(180,-60)]).intersection(box(0,0,F,CAP)))); f('8',U(bowl(F-34,CAP/2+4,CT,(CT-CAP/2-4)/2) if 0 else affinity.translate(bowl(F-40,CAP/2+6,CT,(CT-CAP/2-6)/2),20,0),bowl(F,b,CAP/2+6,(CAP/2+6-b)/2)))
SS=G['S'][1]; g('$',570,U(SS,v(285,-86,60,S*.62),v(285,CAP-60,CAP+86,S*.62)),14,14)
cc=affinity.scale(G['c'][1],.86,.86,origin=(0,0)); g('¢',400,U(cc,v(215,-70,50,S*.5),v(215,X*.86-50,X*.86+70,S*.5)),20,12)
D=S*.62; g('.',2*D,dot(D,D,D),26,26); g(':',2*D,U(dot(D,D,D),dot(D,X-D,D)),30,30); g(',',2*D,U(dot(D,D,D),st([(D*1.5,D),(D*.7,-110)],D*1.05)),26,26); q=affinity.translate(G[','][1],0,CAP-2*D); g('’',2*D,q,20,20); g("'",2*D,q,20,20); g('‘',2*D,affinity.rotate(q,180,origin=(D,CAP-D)),20,20)
g('“',4.6*D,U(affinity.rotate(q,180,origin=(D,CAP-D)),affinity.translate(affinity.rotate(q,180,origin=(D,CAP-D)),2.6*D,0)),20,20); g('”',4.6*D,U(q,affinity.translate(q,2.6*D,0)),20,20); g('·',2*D,dot(D,X/2,D*.9),30,30); g('-',300,h(0,300,X*.5,TH*1.1),26,26); g('/',360,st([(-10,-120),(370,CAP+120)],S*.7).intersection(box(-60,-60,480,CAP+40)),0,0)
g('!',2*D,U(dot(D,D,D),v(D,2.6*D,CAP,S*.96)),36,36); g('?',460,U(dot(230,D,D),st(arc(230,CT-160,160,170,-90)+[(230,2.7*D)])),20,20)
g('&',640,U(st(arc(284,CT-118,118,-50,230)+[(572,-40)],S*.8,join='round').intersection(box(-50,0,700,CAP)),st(arc(256,b+165,180,105,270)+arc(256,b+165,180,270,330)+[(600,350)],S*.8)),24,8)
g('+',420,U(h(0,420,X*.5,TH),v(210,X*.5-210,X*.5+210,TH)),24,24); g(' ',235,Polygon(),0,0); g('(',220,st(arc(440,CAP/2,390,125,235),S*.72),16,0); g(')',220,affinity.scale(st(arc(440,CAP/2,390,125,235),S*.72),-1,1,origin=(110,0)),0,16)
def glyph(s,dx):
    p=TTGlyphPen(None); s=s if s.is_empty else s.buffer(13,join_style='mitre').buffer(-13,join_style='mitre')  # small nicks where a bend meets a stem are filled
    s=affinity.translate(s,dx,0).simplify(.35)
    for q in ([] if s.is_empty else getattr(s,'geoms',[s])):
        if q.area<20: continue
        q=Polygon(q.exterior,q.interiors)
        for ring,cw in [(q.exterior,True)]+[(i,False) for i in q.interiors]:
            c=[(round(x),round(y)) for x,y in ring.coords[:-1]]; c=[a for i,a in enumerate(c) if a!=c[i-1]]
            if ring.is_ccw==cw: c=c[::-1]
            if len(c)>2: p.moveTo(c[0]); [p.lineTo(a) for a in c[1:]]; p.closePath()
    return p.glyph()
order=['.notdef']; gl={'.notdef':TTGlyphPen(None).glyph()}; cm={}; mt={'.notdef':(500,0)}
for c,(w,s,l,r) in G.items():
    n=f'u{ord(c):04X}'; order.append(n); cm[ord(c)]=n; gl[n]=glyph(s,l); mt[n]=(round(w+l+r),0)
fb=FontBuilder(1000,isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap(cm); fb.setupGlyf(gl); fb.setupHorizontalMetrics({n:(mt[n][0],gl[n].xMin if hasattr(gl[n],'xMin') else 0) for n in order}); fb.setupHorizontalHeader(ascent=960,descent=-240); fb.setupNameTable({'familyName':'T74 Line','styleName':'Regular'}); fb.setupOS2(sTypoAscender=960,sTypoDescender=-240,usWinAscent=1000,usWinDescent=300); fb.setupPost()
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString as fea
N=lambda c:f'u{ord(c):04X}'
K={'Te':-120,'Tu':-104,'To':-120,'Ta':-120,'Tr':-90,'rk':0,'ry':-10,'ye':-14,'yo':-14,'av':-24,'va':-24,'ov':-26,'vo':-26,'we':-20,'wa':-24,'ow':-22,'wi':-8,'ke':-24,'ko':-26,'rt':6,'tt':-16,'ti':-8,'ff':-26,'fe':-20,'La':-10,'Le':-14,'Lo':-14,'Pa':-50,'Pe':-46,'Po':-46,'Fr':-40,'r.':-60,'y.':-30,'’7':-4,'74':-24,'lo':-12,'le':-12,'la':-12,'li':0,'ll':0,'ta':-10,'to':-14,'te':-12,'ra':-30,'re':-26,'ro':-26,'rd':-28,'ru':0,'We':-30,'Wa':-30,'Cu':0,'ut':-10,'at':-10,'nt':-10,'st':-18,'ct':-14,'ex':-14,'co':-12,'ce':-12,'ca':-12,'ly':-20,'Ma':0,'Ye':-60,'Yo':-60,'V.':-60,'Vi':-20}
fea(fb.font,'languagesystem DFLT dflt;languagesystem latn dflt;feature kern {\n'+'\n'.join(f'pos {N(a[0])} {N(a[1])} {k};' for a,k in K.items() if k)+'\n} kern;')
fb.save(OUT); print(OUT,len(order))
