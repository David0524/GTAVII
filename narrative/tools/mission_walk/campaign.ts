import {world,MAIN,worldClock,setTime,advance} from './sim.ts';
const mode=process.argv[2]??'asis', idle=+(process.argv[3]??0);
const act=mode!=='asis';
const w=world({act,defs:MAIN,choose:(_:string,c:any[])=>Math.min(+(process.env.PICK??0),c.length-1)});
const M=MAIN.map(m=>({...m}));
if(mode==='m23')for(const m of w.rt.missions.values())for(const o of m.objectives)if((o.marker??'')==='interior.arden_back_stairs'&&o.type==='enter_interior')(o as any).at='interior.arden_lobby';
worldClock.date='1974-06-21';setTime('20:15');
for(const m of M){
  w.syncAct(); const pin=()=>{if(process.env.HOLD)worldClock.nextPinnedDate=w.rt.pinnedDate?.()??null};pin();
  let tries=0;
  let t=0;w.p.lead=m.playAs;const def=w.rt.missions.get(m.id)!;
  const tw=(def.requires as any).timeWindow,late=()=>tw[0]>tw[1]&&worldClock.minutes<+tw[0].slice(0,2)*60;
  while((w.rt.status(m.id)!=='available'||late())&&t<200*24*2){advance(30);t++;if(worldClock.date>'1974-09-20')break}
  if(w.rt.status(m.id)!=='available'){const r=def.requires as any;console.log(`M${m.number} ${m.id}: NEVER OPENS act=${w.st.act} needs ${r.act} flags ${(r.flags??[]).filter((f:string)=>!w.st.flags[f])} dates ${r.dateRange}`);if(mode==='asis')break;worldClock.date=r.dateRange[0];setTime(r.timeWindow[0]);w.st.missions[m.id]='done';continue}
  const others=M.filter(x=>x.number>m.number&&w.rt.status(x.id)==='available').map(x=>'M'+x.number);
  const hold=w.rt.status(m.id);const from=worldClock.date+' '+Math.floor(worldClock.minutes/60)+':'+String(worldClock.minutes%60).padStart(2,'0');
  const s=def.start as any; w.p.inCar=false;
  if(s.type==='talk'){w.go(s.at??s.marker);w.rt.checkT=0;w.rt.update(1);const n=w.rt.nearestTalkable(w.p.x,w.p.z,4);if(n?.id!==m.id)console.log('  talk target is',n);w.rt.talk(m.id)}
  else if(s.type==='enter_interior'){w.enter([s.marker,s.at]);w.rt.checkT=0;w.rt.update(1)}
  else{w.go(s.at??s.marker);w.rt.checkT=0;w.rt.update(1)}
  if(!w.rt.active&&process.env.HOLD&&tries++<5){advance(120);w.syncAct();while((w.rt.status(m.id)!=='available'||late())&&worldClock.date<'1974-09-20')advance(30);if(s.type==='talk'){w.rt.checkT=0;w.rt.update(1);w.rt.talk(m.id)}else{w.rt.checkT=0;w.rt.update(1)}}
  if(!w.rt.active){console.log(`M${m.number}: did not start`,s);w.st.missions[m.id]='done';continue}
  if(w.rt.active.def.id!==m.id){console.log(`M${m.number}: ${w.rt.active.def.id} started instead`);w.rt.abandon();w.st.missions[w.rt.active?.def.id]=undefined;continue}
  const r=await w.play();
  console.log(`M${m.number} ${m.id.slice(8)} ${r.ok?'ok':'STUCK '+r.at+' '+r.type+' '+r.ref} | ${from} -> ${worldClock.date} ${Math.floor(worldClock.minutes/60)}h | ran ${r.steps.length}/${m.objectives.length}${r.steps.length<m.objectives.length?' skipped '+m.objectives.filter((o:any)=>!r.steps.includes(o.id)).map((o:any)=>o.id+(o.if?'['+o.if+']':'')):''}${others.length?' | also open: '+others:''}`);
  if(!r.ok){w.st.missions[m.id]='done';for(const f of m.rewards.setFlags??[])w.st.flags[f]=true}
  pin();for(let i=0;i<idle*48;i++)advance(30);
}
console.log('done; act',w.st.act,'log',w.log);
