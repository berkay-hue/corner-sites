import fs from 'node:fs';import {widths} from './metrik.mjs';
const src=fs.readFileSync(process.argv[2],'utf8');
// arayüz metni: şablonlardaki >metin< düğümleri
let txt='';for(const m of src.matchAll(/>([^<>{}$`\\]{2,})</g))txt+=m[1]+' ';
txt=txt.replace(/\s+/g,' ');
const freq=new Map();for(const ch of txt){if(/[\p{L} ]/u.test(ch))freq.set(ch,(freq.get(ch)||0)+1)}
const tot=[...freq.values()].reduce((a,b)=>a+b,0);
console.log('örnek karakter:',tot,'| ilk 12:',[...freq].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>`${k===' '?'␠':k}=${(v/tot*100).toFixed(1)}%`).join(' '));
const fonts=process.argv.slice(3);const A=widths('/System/Library/Fonts/Supplemental/Arial.ttf');
function avg(fns){let s=0,n=0;for(const [ch,v] of freq){let w=null;for(const f of fns){w=f.w(ch.codePointAt(0));if(w!=null)break}if(w!=null){s+=w*v;n+=v}}return s/n}
const aA=avg([A]);console.log('Arial ağırlıklı ort. genişlik (em):',aA.toFixed(4));
for(let i=0;i<fonts.length;i+=2){const F=[widths(fonts[i]),widths(fonts[i+1])];const aF=avg(F);const sa=aF/aA;
 const asc=1984/2048,desc=494/2048;
 console.log(fonts[i].split('/').pop(),'ort:',aF.toFixed(4),`size-adjust:${(sa*100).toFixed(2)}%; ascent-override:${(asc/sa*100).toFixed(2)}%; descent-override:${(desc/sa*100).toFixed(2)}%; line-gap-override:0%`)}
