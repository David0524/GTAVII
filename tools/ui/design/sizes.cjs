// the same prototype on five screens
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{fs.mkdirSync('sz',{recursive:true});const b=await chromium.launch({args:['--allow-file-access-from-files']});
for(const [n,w,h] of [['deck',1280,800],['hd',1920,1080],['wide',2560,1080],['old',1440,1080]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.log('PE',e.message));await p.goto('file://'+path.resolve('proto/index.html')+'?film');await p.evaluate(()=>document.fonts.ready);await p.evaluate(()=>load(1));
 const run=async(s,a)=>{await p.evaluate(([s,a])=>{film(1/60,a);for(let i=0;i<s*60;i++)film(1/60,[])},[s,a])};
 const shot=async k=>{await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>0))));await p.screenshot({path:`sz/${n}_${k}.png`})};
 await run(3,[]);await shot('title');await run(2,['ok']);await shot('map');await run(1.5,['up']);await shot('map2');await run(2,['ok']);await shot('shop');for(let j=0;j<8;j++){await run(.034,j?[]:['right']);if(n==='hd')await shot('sw'+j)}await run(1,[]);await shot('shop2');await run(1.5,['back']);await shot('play');
 const small=await p.evaluate(()=>{const o={};document.querySelectorAll('#t .a,#keys span').forEach(e=>{const s=parseFloat(getComputedStyle(e).fontSize)*innerWidth/parseFloat(document.getElementById('s').style.width);o[s.toFixed(1)]=(e.textContent||'').slice(0,22)});return Object.entries(o).sort((a,b)=>a[0]-b[0]).slice(0,3)});console.log(n,JSON.stringify(small));await p.close()}
await b.close()})()
