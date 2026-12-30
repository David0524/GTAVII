const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const [,,out,only,nw]=process.argv,FPS=30,LEN=20;const EV=[[1.75,'down'],[2.05,'down'],[2.45,'up'],[2.65,'up'],[3.15,'ok'],[5.6,'up'],[7.1,'ok'],[8.6,'right'],[9.35,'right'],[10.15,'left'],[10.4,'left'],[11.3,'ok'],[12.7,'back']];
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));
await p.goto('file://'+path.resolve('proto/index.html')+'?film');await p.evaluate(()=>document.fonts.ready);await p.evaluate(n=>load(n),+(nw||1));await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0))));
const want=only&&only!=='all'?new Set(only.split(',').map(s=>Math.round(+s*FPS))):null;let k=0;
for(let f=0;f<LEN*FPS;f++){const t=f/FPS,a=[];while(k<EV.length&&EV[k][0]<=t)a.push(EV[k++][1]);await p.evaluate(([d,a])=>film(d,a),[1/FPS,a]);if(!want||want.has(f))await p.screenshot({path:`${out}/${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93})}
await b.close()})()
