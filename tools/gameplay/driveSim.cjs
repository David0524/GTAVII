// Runs firstHourBot.cjs's real driveTo against a simulated car at 10 and 0.5 fps, in seconds instead of an hour: node tools/gameplay/driveSim.cjs tools/gameplay/firstHourBot.cjs
const fs=require('fs'); const src=fs.readFileSync(process.argv[2],'utf8');
const cut=(a,b)=>{const i=src.indexOf(a); return src.slice(i, src.indexOf(b,i));};
const code=cut('  const lookAhead = ','  let driveRigged')||''; 
const look=src.slice(src.indexOf('  const lookAhead ='), src.indexOf('  const driveTo = async')).replace(/let driveRigged = false;/,'');
const drive=src.slice(src.indexOf('  const driveTo = async'), src.indexOf('  const goTo = async'));
const hold=src.slice(src.indexOf('  const holdGame = async'), src.indexOf('  const pos = ()'));
async function run(FRAME_MS, x,z,h,target,pts,sign){
  let wall=0,g=0,v=0,next=FRAME_MS; const keys=new Set(); let odo=0,maxOff=0;
  const adv=(ms)=>{ wall+=ms; while(wall>=next){ next+=FRAME_MS; for(let i=0;i<6;i++){ const dt=1/60;
     const thr=keys.has('w')?1:0, br=keys.has('s')?1:0; let a=0; if(thr)a+=v>=0?3.5:8; if(br)a-=v>0.1?8:2.5; if(!thr&&!br)a-=Math.sign(v)*0.8; v+=a*dt; v=Math.max(-5,Math.min(28,v));
     const st=((keys.has('a')?1:0)-(keys.has('d')?1:0))*sign; const lock=0.55/(1+Math.abs(v)*0.08); h+=v/2.9*Math.tan(st*lock)*dt; x+=Math.sin(h)*v*dt; z+=Math.cos(h)*v*dt; odo+=Math.abs(v)*dt; g+=dt; }
     maxOff=Math.max(maxOff,Math.abs(x-pts[0])); } };
  const sleep=async(ms)=>adv(ms); const D={now:()=>wall};
  const T={ui:{model:{route:{pts},setWaypoint(){}}},player:{pos:{get x(){return x},get z(){return z}}},gameplay:{g:{get time(){return g}}},driving:{car:{v:{get speed(){return v},damage:0,stage:'intact',components:{engine:1},engine:{running:true},on(){},object:{updateMatrixWorld(){},get matrixWorld(){const e=Array(16).fill(0);e[8]=-Math.sin(h);e[10]=-Math.cos(h);return{elements:e}},position:{get x(){return x},get z(){return z}}}}}}};
  const ev=async(fn,a)=>{ adv(40); const w={__T74:T}; return new Function('window','a','return ('+fn.toString()+')(a)')(w,a); };
  const p={keyboard:{down:async k=>{keys.add(k)},up:async k=>{keys.delete(k)}}};
  const f=new Function('ev','p','sleep','Date','gameT','pos','route','wrap','fs','path','OUT','deadline', hold+look+drive+'\nreturn driveTo;');
  const dt=f(ev,p,sleep,D,async()=>{adv(20);return g},async()=>{adv(20);return[x,z]},async()=>pts,a=>Math.atan2(Math.sin(a),Math.cos(a)),{writeFileSync(){}},require('path'),'',1e12);
  const r=await dt(target,13,300); return {FRAME_MS,sign,ok:r.ok,d:+r.d.toFixed(1),gameS:r.gameS,odo:Math.round(odo),maxOff:+maxOff.toFixed(1)};
}
(async()=>{ for(const fr of [100,2000]) for(const sign of [1,-1]) for(const c of [[-602,-61.7,0,[-602,-31.7],[-602,-61.7,-602,-31.7]],[-605,-665,0,[-602.1,-31.7],[-605,-665,-604.4,-595,-604.2,-509,-603.9,-430,-603.7,-350,-602.1,-31.7]],[-613,-600,1.2,[-602.1,-31.7],[-604.4,-595,-603.9,-430,-602.1,-31.7]]]) console.log(JSON.stringify(await run(fr,...c,sign))); })();
