/**
 * After the city's houses changed: which modelled fronts no longer stand on a wall of their house. Compares the working tree's tiles with
 * another commit's, and names a front when it was on its wall there and is more than half a meter off it here, or its house is gone.
 *   npx tsx tools/integration/frontsOffWalls.ts <commit with the old tiles>
 */
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { readChunk } from '../../src/shared/chunkFormat';
type W={id:number;y:number;r:number[]};
const load=(rev:string|null)=>{const m=new Map<number,W[]>();for(const f of fs.readdirSync('public/data/chunks')){const b=rev?execFileSync('git',['show',`${rev}:public/data/chunks/${f}`],{maxBuffer:1<<28}):fs.readFileSync(`public/data/chunks/${f}`);const c=readChunk(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer);for(const q of c.buildings)for(const r of q.rings)(m.get(q.id)??m.set(q.id,[]).get(q.id)!).push({id:q.id,y:q.minHeight,r:Array.from(r,(v,n)=>v+((n%2?c.j:c.i)+.5)*200)});}return m;};
const old=load(process.argv[2]),now=load(null);
const dist=(l:W[]|undefined,x:number,z:number)=>{let d=1e9;for(const w of l??[]){const r=w.r,n=r.length/2;for(let k=0;k<n;k++){const m=(k+1)%n,dx=r[2*m]-r[2*k],dz=r[2*m+1]-r[2*k+1],t=Math.max(0,Math.min(1,((x-r[2*k])*dx+(z-r[2*k+1])*dz)/(dx*dx+dz*dz||1)));d=Math.min(d,Math.hypot(x-r[2*k]-t*dx,z-r[2*k+1]-t*dz));}}return d;};
const areas = fs.readdirSync('src/world/exteriors', { withFileTypes: true }).filter((d) => d.isDirectory() && fs.existsSync(`src/world/exteriors/${d.name}/fronts.ts`)).map((d) => [`${d.name}/fronts`, d.name] as [string, string]);
for(const [p,a] of areas){let M:any;try{M=await import(`../../src/world/exteriors/${p}.ts`);if(fs.existsSync(`src/world/exteriors/${a}/map.ts`)){const N=await import(`../../src/world/exteriors/${a}/map.ts`);if(N.FRONTS)M={FRONTS:N.FRONTS};} /* the list in use, where an area has one a map */}catch(e){console.log(a,'no',String(e).slice(0,100));continue;}
 for(const [name,L] of Object.entries(M))if(Array.isArray(L)&&(L as any[])[0]?.faces){let n=0;for(const q of L as any[]){for(const [fi,f] of q.faces.entries()){const [x0,z0,x1,z1]=f as number[];const P=[.1,.5,.9].map(t=>[x0+(x1-x0)*t,z0+(z1-z0)*t]);const o=Math.max(...P.map(p=>dist(old.get(q.id),p[0],p[1]))),w=Math.max(...P.map(p=>dist(now.get(q.id),p[0],p[1])));n++;if(w>o+0.3&&w>0.5)console.log(a,name,q.id,q.address,'face',fi,'off its wall',o.toFixed(1),'->',w>1e8?'house gone':w.toFixed(1)+' m');}}console.log(a,name,n,'faces');}}
