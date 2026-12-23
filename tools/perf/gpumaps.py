"""What the Chromium GPU process holds: resident MB by kind of mapping, and the biggest size classes of anonymous memory.
   python3 tools/perf/gpumaps.py   (while a run is up)"""
import re,subprocess,collections as C
pid=[l.split()[0] for l in subprocess.run(['ps','-eo','pid,args'],capture_output=True,text=True).stdout.splitlines() if '--type=gpu-process' in l][0]
k=C.Counter(); n=C.Counter(); big=C.Counter(); cur=None
for l in open(f'/proc/{pid}/smaps'):
    m=re.match(r'([0-9a-f]+)-([0-9a-f]+) (\S+) \S+ \S+ \d+\s*(.*)',l)
    if m: a,b,p,name=m.groups(); size=(int(b,16)-int(a,16))/1048576; cur=(('code' if 'x' in p else 'data')+' '+('anonymous' if not name or name.startswith('[anon') else 'heap' if name=='[heap]' else 'shared memory' if 'memfd' in name or '/dev/shm' in name or 'deleted' in name else 'files'),size)
    elif l.startswith('Rss:') and cur:
        r=int(l.split()[1])/1024; k[cur[0]]+=r; n[cur[0]]+=1
        if cur[0]=='data anonymous': big['>=64 MB' if cur[1]>=64 else '16-64' if cur[1]>=16 else '4-16' if cur[1]>=4 else '1-4' if cur[1]>=1 else '<1']+=r
print('pid',pid,'total',round(sum(k.values())),'MB'); [print(f'  {v:7.0f} MB  {n[x]:6d} maps  {x}') for x,v in k.most_common()]; print('  anonymous data by mapping size',{x:round(v) for x,v in big.most_common()})
