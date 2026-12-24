"""Browser objects held by the page (Blink's own heap) by type, from memory-infra dumps:  python3 tools/perf/blinkobj.py <file.json>... """
import json,sys,re
for f in sys.argv[1:]:
    d=json.load(open(f)); T={}
    for e in d['traceEvents']:
        if e.get('ph')!='v': continue
        for k,a in (e['args']['dumps'].get('allocators') or {}).items():
            m=re.match(r'blink_objects/blink_gc/main/(.*) \(0x\w+\)$',k)
            if m: x=a['attrs']; T[m[1]]=(int((x.get('allocated_objects_size') or x.get('size') or {'value':'0'})['value'],16)/1048576,int((x.get('object_count') or {'value':'0'})['value'],16))
    print('##',f.split('/')[-1],len(T),'types,',round(sum(v[0] for v in T.values())),'MB')
    for k,(s,n) in sorted(T.items(),key=lambda x:-x[1][0])[:28]: print(f'{s:9.1f} MB {n:9d}  {k[:120]}')
