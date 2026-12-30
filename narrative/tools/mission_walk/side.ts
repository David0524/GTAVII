import {world,SIDE,worldClock,setTime,MAIN} from './sim.ts';
const out:any={};
for(const pick of [0,1,2,3]) for(const m of SIDE){
  const w=world({act:false,defs:[m],choose:(_:string,c:any[])=>Math.min(pick,c.length-1)});const d=w.rt.missions.get(m.id)!,r=(d.requires??{}) as any;
  for(const f of r.flags??[])w.st.flags[f]=true; for(const x of r.missionsDone??[])w.st.missions[x]='done'; if(r.any)w.st.flags[r.any[0]]=true; w.st.act=d.acts?.[0]??r.act??1; if(pick&&d.acts)w.st.act=d.acts.at(-1);
  worldClock.date=r.dateRange?.[0]??'1974-07-10'; if(d.repeatable?.weekday){for(let i=0;i<7&&!w.rt.requirementsMet({...d,requires:{}} as any);i++)worldClock.date=new Date(Date.parse(worldClock.date+'T12:00:00Z')+864e5).toISOString().slice(0,10)}
  setTime(r.timeWindow?.[0]??'12:00');
  const st=w.rt.status(m.id), s=d.start as any; w.p.lead=(d as any).playAs??'char.teddy_arce'; const probs:string[]=[];
  if(st!=='available')probs.push('not available: '+JSON.stringify(r)+JSON.stringify(d.acts));
  if(!['talk','auto','enter_interior'].includes(s.type))probs.push('start type '+s.type);
  else if(!w.rt.resolve(s.at??s.marker))probs.push('start unresolved '+(s.at??s.marker));
  else if(s.type==='enter_interior'){w.enter([s.marker,s.at]);w.rt.checkT=0;w.rt.update(1);if(!w.rt.active)probs.push('interior start does not fire');}
  else if(s.type==='talk'&&!s.who)probs.push('talk start without who');
  if(!w.rt.active)w.rt.begin(d);
  const res=await w.play(); if(!res.ok)probs.push(`STUCK ${res.at} ${res.type} ${res.ref}`);
  if(w.log.length)probs.push(...w.log.filter((x:string)=>!/scene not play/.test(x)));
  for(const p of probs)(out[m.id+' | '+p]??=[]).push(pick);
}
console.log(SIDE.length,'side pieces');for(const [k,v] of Object.entries(out))console.log(k,'picks',v);
