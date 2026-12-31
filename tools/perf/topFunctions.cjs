// The largest functions of CPU profiles: ms a frame by itself, and with all it calls. node topFunctions.cjs <frames a profile> <profile.json> ...
const fs=require('fs'),n=+process.argv[2],files=process.argv.slice(3),self={},incl={},grp=[];
for(const f of files){const p=JSON.parse(fs.readFileSync(f)),N=new Map(p.nodes.map(x=>[x.id,x])),par=new Map();for(const x of p.nodes)for(const c of x.children??[])par.set(c,x.id);const t=new Map();p.samples.forEach((s,i)=>t.set(s,(t.get(s)??0)+p.timeDeltas[i]/1000));let tot=0;
const key=x=>`${x.callFrame.functionName||'(anonymous)'}@${x.callFrame.url.split('/').pop().replace(/-[\w-]{8}\.js$/,'')}:${x.callFrame.lineNumber+1}`;
for(const [id,ms] of t){const x=N.get(id);if(/^\((idle|program|root)\)$/.test(x.callFrame.functionName))continue;tot+=ms;const k=key(x);self[k]=(self[k]??0)+ms;const seen=new Set();for(let q=id;q!==undefined;q=par.get(q)){const kk=key(N.get(q));if(!seen.has(kk)){seen.add(kk);incl[kk]=(incl[kk]??0)+ms}}}grp.push((tot/n).toFixed(1))}
const F=n*files.length,show=(o,k)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([q,v])=>`${(v/F).toFixed(2).padStart(6)}  ${q}`).join('\n');
console.log('busy ms a frame, per profile:',grp.join(' '),'\n--- by itself\n'+show(self,45)+'\n--- with what it calls\n'+show(incl,75));
