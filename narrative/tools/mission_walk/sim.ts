import fs from 'node:fs';
import { Places } from './src/mission/places.ts';
import { MissionRuntime, legVehicle, normalizeSide } from './src/mission/MissionRuntime.ts';
import { worldClock, advance, setTime } from './src/world/Clock.ts';
const C=process.env.CONTENT??'/home/user/GTAVII/content/', J=(f:string)=>JSON.parse(fs.readFileSync(f,'utf8')), D=import.meta.dirname;
const STAGED=new Map<string,any>(J(C+'scene_staging.json').scenes.map((r:any)=>[r.mission+'#'+r.objective,r]));
const ROOMS=new Set(fs.readFileSync(D+'/rooms.txt','utf8').trim().split('\n'));
const ints=J(C+'interiors.json').interiors, recs=new Map(J(C+'places.json').places.map((p:any)=>[p.id,p]));
const P=new Places(J(D+'/public/data/streets.json'),recs as any,new Map(J(D+'/public/data/world.json').heroes.map((h:any)=>[h.id,h])));
const load=(d:string)=>fs.readdirSync(C+d).filter(f=>f.endsWith('.json')).map(f=>J(C+d+'/'+f)).filter(m=>m.id&&m.objectives?.length);
const MAIN=load('missions').sort((a,b)=>a.number-b.number), SIDE=load('side').filter(m=>m.start?.type!=='system'||process.env.SYS);
const warn=console.warn; console.warn=()=>{};
export function world(o:{act:boolean,choose?:(script:string,c:any[])=>number,defs:any[]}){
  const st:any={act:1,flags:{},missions:{},relationships:{}}, p:any={x:0,z:0,lead:'char.teddy_arce',inCar:false,interior:null,vehicleId:null,where:undefined};
  const w:any={st,p,end:null,lines:0,log:[],steps:[],said:[],cars:new Map()};
  const host:any={staging:(m:string,o:string)=>STAGED.get(m+'#'+o)??null,player:()=>p,clock:()=>({minutes:worldClock.minutes,date:worldClock.date}),state:()=>st,
    loadDialogue:async(id:string)=>{w.script=id;const f=C+'dialogue/'+id.replace(/^dlg\./,'')+'.json';if(!fs.existsSync(f)){w.log.push('missing '+id);return null}return J(f)},
    say:async(l:any,sc:string)=>{w.lines++;w.said.push(sc+'#'+l.id);advance(2.5)},
    choose:async(_:any,c:any[])=>String(o.choose?.(w.script??'',c)??0),objective:(x:any)=>{const a=w.rt?.active;if(x&&a){const id=a.def.objectives[a.idx]?.id;if(id&&w.steps.at(-1)!==id)w.steps.push(id)}},notify:(t:string)=>w.log.push(t),discover:()=>{},missionEnd:(e:any)=>{w.end=e},addMoney:()=>{},
    switchLead:async(l:string,to:any)=>{w.switches=(w.switches??0)+1;p.lead=l;p.interior=null;p.where=undefined;if(to){p.x=to.x;p.z=to.z}else console.log('SWITCH WITH NO PLACE',l);return true},money:()=>1e7,
    waitTo:(t:string)=>setTime(t),
    placeMissionVehicle:(r:string)=>{w.cars.set(r,r);return r},missionVehicle:(r:string)=>({x:p.x,z:p.z,state:'ok'}),releaseMissionVehicle:()=>{},
    combatBegin:()=>true,combatState:()=>({done:true,failed:null}),
    witnessBegin:()=>true,witnessOutcome:()=>'stopped',systemBegin:()=>true,systemState:()=>({done:true,failed:null}),placeGiver:()=>()=>{},companion:()=>()=>{}};
  const rt=new MissionRuntime(host,P,new Map(o.defs.map(m=>[m.id,structuredClone(m)])) as any,ints,recs as any); w.rt=rt;
  w.go=(ref:string)=>{const q=rt.resolve(ref);if(!q)return false;const d=Math.hypot(q.x-p.x,q.z-p.z);advance(Math.min(60,d/6*0.5));p.x=q.x;p.z=q.z;p.interior=null;p.where=undefined;return true};
  w.enter=(refs:string[])=>{for(const r of refs.filter(Boolean)){w.go(r);if(ROOMS.has(r)){p.interior='hero';p.where={ids:[r],units:[]};return r}}return null};
  w.syncAct=()=>{if(o.act)st.act=st.flags['flag.act3_started']?3:st.flags['flag.act2_started']?2:1};
  /** play the active mission as a player who does what each step asks */
  w.play=async()=>{const a0=rt.active;let last=-1,stuck=0;const id=a0!.def.id;w.end=null;w.steps=[a0!.def.objectives[a0!.idx].id];const steps=w.steps;
    for(let k=0;k<60000&&rt.active;k++){const a=rt.active!,ob:any=a.def.objectives[a.idx];
      if(a.idx!==last){last=a.idx;stuck=0;const car=legVehicle(a.def,a.idx);if(car&&ob.type!=='enter_vehicle'){p.inCar=true;p.vehicleId=car} // told to get back in, he does
        if(ob.type==='switch_to'){if(!ob.cut)p.lead=ob.character??ob.target}  // with a cut the runner switches by itself
        else if(ob.type==='enter_vehicle'){p.inCar=true;p.vehicleId=ob.vehicle??'any'}
        else if(ob.type==='dialogue'&&ob.marker){p.inCar=false;w.enter([ob.marker])}
        else if(ob.type==='enter_interior'){p.inCar=false;w.enter([ob.to,ob.marker,ob.at])}
      }
      const n=ob.route?ob.route[a.leg??0]:(ob.to??ob.at??ob.marker??ob.herd?.to);
      if(!['dialogue','enter_interior','switch_to','enter_vehicle','wait'].includes(ob.type)&&n&&(ob.route||k%2===0))w.go(n);
      else if(ob.type==='wait'&&n&&!ob.until)w.go(n);
      const told=(a as any).said;                                            // "Go into the Corwin": he does, if the room is built
      if(typeof told==='string'&&told.startsWith('interior.')&&!p.where?.ids.includes(told)){p.inCar=false;w.enter([told])}
      rt.update(0.5);advance(0.25);await new Promise(r=>setImmediate(r));
      if(++stuck>1500){const r={ok:false,at:ob.id,type:ob.type,ref:n};rt.abandon();return {...r,steps}}
    }
    return {ok:w.end?.result==='passed',end:w.end,steps}};
  return w;
}
export {MAIN,SIDE,ints,ROOMS,P,worldClock,setTime,advance,normalizeSide,J,C};
