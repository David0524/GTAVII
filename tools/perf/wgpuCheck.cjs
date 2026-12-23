// Title-screen WebGPU check of a served build: lost device, validation errors, failed pipelines.
//   node tools/perf/wgpuCheck.cjs <port> <quality> <seconds> <out.json>
const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch({args:['--enable-unsafe-webgpu','--enable-features=Vulkan','--use-webgpu-adapter=swiftshader','--use-vulkan=swiftshader','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:640,height:360}}); await p.addInitScript({path:''+__dirname+'/wgpuProbe.js'});
 await p.goto(`http://localhost:${process.argv[2]}/?quality=${process.argv[3]}&seed=1974&autoq=0&adaptive=0&hud=0`); await new Promise(r=>setTimeout(r,(+process.argv[4])*1000));
 const w=await p.evaluate(()=>globalThis.__wgpu); fs.writeFileSync(process.argv[5],JSON.stringify(w)); console.log(process.argv[2],process.argv[3],'lost',w.lost.length,'errors',w.errorCount,'async',w.async.length,'failed',w.failed.length,JSON.stringify(w.interStage));
 for(const f of w.failed){ const i=f.fragment.indexOf('fn main('); const c=f.fragment.slice(i).split('->')[0]; console.log(f.label,'|',f.message.split('\n')[1],'|',c.replace(/\s+/g,' ').slice(0,1100)); } process.exit(0);})();
