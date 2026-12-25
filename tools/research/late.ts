/** Kept game buildings that stand on ground where the city's record is dated 1975 or later, and any the game itself dates so.
 *  npx tsx tools/research/late.ts <out.json>    Most are old buildings whose record carries the year of a conversion: judge each by its photograph. */
import {gameBuildings,city,overlap,edge} from './lib';
import fs from 'fs';
(async()=>{const g=gameBuildings();const c=await city();const cc=c.buildings.map(r=>{const q=r.poly[0];return {r,x:q[0][0],z:q[0][1]}});
console.log('game year>=1975:',g.filter(b=>b.year>=1975).map(b=>`${b.id} ${b.year} ${b.heightM}m`).join('; ')||'none');
// kept buildings whose ground in the city data is only a building of 1975 or later
const rows:any[]=[];
for(const b of g){if(b.standIn||b.area<40)continue;const hit=cc.filter(q=>Math.abs(q.x-b.c[0])<120&&Math.abs(q.z-b.c[1])<120).map(({r})=>({r,o:overlap(b.poly,r.poly)/b.area})).filter(x=>x.o>.3);
 const best=hit.sort((a,z)=>z.o-a.o)[0];if(best&&(best.r.year??0)>=1975&&!hit.some(h=>(h.r.year??0)<1975&&h.o>.5))rows.push([b.id,b.year,b.heightM,Math.round(b.area),best.r.bbl??'',best.r.year,Math.round(best.o*100),Math.round(edge(b.c))]);}
console.log('kept, but city year >=1975:',rows.length);rows.sort((a,z)=>z[2]*z[3]-a[2]*a[3]);for(const r of rows.slice(0,60))console.log(r.join(' | '));
fs.writeFileSync(process.argv[2],JSON.stringify(rows));
})();