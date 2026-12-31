/** Writes src/characters/face/skinTones.json: the game's skin tones as reflectance, for cast and crowd alike. npx tsx tools/faces/tones.ts */
import fs from 'node:fs';
import { labToHex, hexToLab, skinAlbedo } from '../../src/characters/face/skinTone';
const lin=(c:number)=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;const rgb=(h:string)=>[1,3,5].map(i=>+lin(parseInt(h.slice(i,i+2),16)/255).toFixed(4));
const j=JSON.parse(fs.readFileSync('tools/characters/ict_leads.json','utf8'));
const people=Object.keys(j).filter((k)=>j[k]?.tone&&!/ict_b/.test(k)).map((k)=>{const h=skinAlbedo(j[k].tone);return{who:k.replace(/^cast_|_ict_a$/g,''),sheet:j[k].tone,reflects:h,L:+hexToLab(h)[0].toFixed(1),rgb:rgb(h)}}).sort((p,q)=>q.L-p.L);
const at=[[73,9.5,15.5],[69,10.5,17],[65,11,18.5],[61,11.5,18.5],[57,12.5,19.5],[53,13,20],[49,13.5,20.5],[45,13,19.5],[41,12,17],[38,10.5,15],[35,9.7,13.5],[32,9,12]];
const steps=at.map(([L,a,b],i)=>{const h=labToHex(L,a,b);return{step:i+1,reflects:h,L,a,b,rgb:rgb(h)}});
fs.writeFileSync('src/characters/face/skinTones.json','{\n "note": "What skin reflects (diffuse), not how a photograph shows it. rgb: linear, the value a material multiplies by. Steps run from the fairest to the deepest used in the game; brightest to darkest is about 6.5 to 1. Between steps: mix the linear rgb. Sources: docs/refs/faces.md 2.1, 2.2. people: written by tools/faces/tones.ts from the sheets by skinAlbedo (skinTone.ts).",\n "steps": [\n'+steps.map(s=>'  '+JSON.stringify(s)).join(',\n')+'\n ],\n "people": [\n'+people.map((s:any)=>'  '+JSON.stringify(s)).join(',\n')+'\n ]\n}\n');
const Y=(r:number[])=>.2126*r[0]+.7152*r[1]+.0722*r[2];console.log(steps.map(s=>s.reflects+' '+Y(s.rgb).toFixed(3)).join('\n'),'ratio',(Y(steps[0].rgb)/Y(steps[11].rgb)).toFixed(1));
