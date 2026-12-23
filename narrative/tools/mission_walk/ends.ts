import fs from 'node:fs'; import {linePlays,lineIf,meets} from './src/mission/dialogueWalk.ts'; import {MAIN,SIDE,J,C} from './sim.ts';
const SEEDS=J(C+'relationship_seeds.json').seeds; const CLAMP=(v:number)=>Math.max(-5,Math.min(5,v));
const D=new Map<string,any>(); const dl=(s:string)=>{const k=s.replace(/^dlg\./,'');if(!D.has(k))D.set(k,J(C+'dialogue/'+k+'.json'));return D.get(k)};
import {objectiveActive} from './src/gameplay/missions/runtime.ts';
for(const complete of [true]) for(const sides of [false,true]){
 const seen=new Map<string,number>(),all=new Map<string,any>(),N=6000,forced=new Map<string,number>();
 for(let n=0;n<N;n++){const f:any={},rel:any=complete?{...SEEDS}:{},ch:any={};
  const ap=(e:any)=>{for(const x of e?.setFlags??[])f[x]=true;for(const [k,v] of Object.entries(e?.setRelationships??{}))rel[k]=CLAMP((rel[k]??0)+(v as number))};
  const run=(m:any)=>{for(const o of m.objectives){if(o.if&&!f[o.if])continue;if(!objectiveActive(o,{flags:Object.keys(f),choices:ch}))continue;
    if(o.type==='dialogue'&&o.script){const L=dl(o.script).lines,id=new Map(L.map((l:any,i:number)=>[l.id,i]));let g=L.length*4;
      for(let i=0;i<L.length&&g-->0;i++){const l=L[i],s={flags:f,relationships:rel,money:1e7};{const q=l.requires?.relationship??l.ifRelationship;if(q){const key=o.script+' line '+l.id;all.set(key,q);if(linePlays(l,s as any))seen.set(key,(seen.get(key)??0)+1)}}if(l.if){const key=o.script+' line '+l.id;all.set(key,l.if);if(linePlays(l,s as any))seen.set(key,(seen.get(key)??0)+1)}if(!linePlays(l,s as any))continue;
        if(l.choices?.length){const op=l.choices.map((c:any)=>lineIf(c.if,f)&&meets(c.requires,s as any));l.choices.forEach((c:any,k:number)=>{const key=o.script+' | '+c.text;all.set(key,c.requires??c.if);if(op[k])seen.set(key,(seen.get(key)??0)+1)});
          if(!op.includes(true)){forced.set(o.script,(forced.get(o.script)??0)+1);op[op.length-1]=true}
          const ks=op.flatMap((x:boolean,k:number)=>x?[k]:[]),k=ks[Math.floor(Math.random()*ks.length)],c=l.choices[k];ch[o.script]=c.id??`${l.id}.${k}`;ap(c);if(c.goto&&id.has(c.goto))i=(id.get(c.goto) as number)-1;continue}
        ap(l);if(l.goto&&id.has(l.goto))i=(id.get(l.goto) as number)-1}}
    if(complete)ap({setFlags:o.onComplete?.setFlags,setRelationships:o.onComplete?.relationships??o.onComplete?.setRelationships});}
   ap({setFlags:m.rewards?.setFlags,setRelationships:complete?(m.rewards?.relationships??m.rewards?.setRelationships):undefined})};
  const SS=[...SIDE].sort(()=>Math.random()-.5);
  for(const m of MAIN){if(sides)for(const s of SS.splice(0,Math.floor(Math.random()*4)))if((s.requires?.flags??[]).every((x:string)=>f[x]))run(s);run(m)}}
 console.log(`== objective/mission effects ${complete?'READ, with starting trust':'ignored (as now)'}; side pieces ${sides?'played':'none'}`);
 for(const [k,r] of all)if(r&&(MAIN.some(m=>m.objectives.some((o:any)=>k.startsWith(o.script+' ')))||sides))if(!seen.has(k)||seen.get(k)!<N*0.02)console.log('  ',seen.get(k)??0,'of',N,k,JSON.stringify(r));
 if(forced.size)console.log('   every choice closed:',[...forced]);
}
