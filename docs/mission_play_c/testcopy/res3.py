"""res3.py file...: conflicts in diff3 style; what theirs changed against the base is put into ours, line by line. Leaves a conflict where a base line is not in ours."""
import re,sys,difflib
bad=0
for p in sys.argv[1:]:
    s=open(p).read()
    def f(m):
        global bad
        a,b,t=[x.split('\n')[:-1] for x in (m.group(1),m.group(2),m.group(3))]; out=list(a)
        for op,i1,i2,j1,j2 in difflib.SequenceMatcher(None,b,t,autojunk=False).get_opcodes():
            if op=='equal': continue
            old,new=b[i1:i2],t[j1:j2]
            if old:
                k=[q for q in range(len(out)-len(old)+1) if out[q:q+len(old)]==old]
                if len(k)!=1: bad+=1; print('OPEN',p,'\n  base:',*(l[:260] for l in old),'\n  theirs:',*(l[:400] for l in new)); return m.group(0)
                out[k[0]:k[0]+len(old)]=new
            else:
                prev=b[i1-1] if i1 else None
                pos=out.index(prev)+1 if prev in out else len(out)
                out[pos:pos]=new
        return '\n'.join(out)+('\n' if out else '')
    s=re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',f,s,flags=re.S);open(p,'w').write(s)
sys.exit(1 if bad else 0)
