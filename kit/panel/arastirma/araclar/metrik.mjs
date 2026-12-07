// WOFF2/TTF'den head/hhea/OS2 metrikleri okur; Arial yedeğine göre size-adjust / ascent/descent-override hesaplar (fontaine/next-font yaklaşımı, xAvgCharWidth ile).
import fs from 'node:fs'; import zlib from 'node:zlib';
const TAGS=['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB','EBSC','JSTF','MATH','CBDT','CBLC','COLR','CPAL','SVG ','sbix','acnt','avar','bdat','bloc','bsln','cvar','fdsc','feat','fmtx','fvar','gvar','hsty','just','lcar','mort','morx','opbd','prop','trak','Zapf','Silf','Glat','Gloc','Feat','Sill'];
function tablesWoff2(b){const n=b.readUInt16BE(12);let o=48;const t=[];
 const b128=()=>{let v=0;for(let i=0;i<5;i++){const x=b[o++];v=(v*128)+(x&127);if(!(x&128))return v}};
 for(let i=0;i<n;i++){const f=b[o++];let tag=(f&63)===63?b.toString('latin1',o,o+4):TAGS[f&63];if((f&63)===63)o+=4;
  const ver=(f>>6)&3;const orig=b128();let len=orig;
  if(tag==='glyf'||tag==='loca'){if(ver===0)len=b128()}else if(ver!==0)len=b128();t.push({tag,len})}
 const comp=b.readUInt32BE(20);const data=zlib.brotliDecompressSync(b.subarray(o,o+comp));let p=0;const m={};
 for(const x of t){m[x.tag]=data.subarray(p,p+x.len);p+=x.len}return m}
function tablesTtf(b){const n=b.readUInt16BE(4);const m={};for(let i=0;i<n;i++){const r=12+16*i;m[b.toString('latin1',r,r+4)]=b.subarray(b.readUInt32BE(r+8),b.readUInt32BE(r+8)+b.readUInt32BE(r+12))}return m}
function metr(file){const b=fs.readFileSync(file);const m=b.toString('latin1',0,4)==='wOF2'?tablesWoff2(b):tablesTtf(b);
 const upm=m.head.readUInt16BE(18);const hh=m.hhea, os=m['OS/2'];
 return {upm,asc:hh.readInt16BE(4),desc:hh.readInt16BE(6),gap:hh.readInt16BE(8),xAvg:os.readInt16BE(2),
  typoAsc:os.readInt16BE(68),typoDesc:os.readInt16BE(70),typoGap:os.readInt16BE(72),winAsc:os.readUInt16BE(74),winDesc:os.readUInt16BE(76),
  xH:os.readUInt16BE(0)>=2?os.readInt16BE(86):null,capH:os.readUInt16BE(0)>=2?os.readInt16BE(88):null}}
if(import.meta.url===('file://'+process.argv[1])){const A=metr('/System/Library/Fonts/Supplemental/Arial.ttf');console.log('Arial',A);
for(const f of process.argv.slice(2)){const F=metr(f);const sa=(F.xAvg/F.upm)/(A.xAvg/A.upm);
 const pc=x=>(x*100).toFixed(2)+'%';
 console.log(f.split('/').pop(),F,`\n  size-adjust:${pc(sa)}; ascent-override:${pc(F.asc/F.upm/sa)}; descent-override:${pc(Math.abs(F.desc)/F.upm/sa)}; line-gap-override:${pc(F.gap/F.upm/sa)}`)}}

// --- Frekans ağırlıklı ortalama genişlik (capsize xWidthAvg yaklaşımı), panelin kendi Türkçe arayüz metninden ---
export function widths(file){const b=fs.readFileSync(file);const w2=b.toString('latin1',0,4)==='wOF2';
 let m, hmtxTransformed=false;
 if(w2){m=tablesWoff2(b);const n=b.readUInt16BE(12);let o=48;const b128=()=>{let v=0;for(let i=0;i<5;i++){const x=b[o++];v=v*128+(x&127);if(!(x&128))return v}};
  for(let i=0;i<n;i++){const f=b[o++];const tag=(f&63)===63?b.toString('latin1',o,o+4):TAGS[f&63];if((f&63)===63)o+=4;const ver=(f>>6)&3;b128();
   if(tag==='glyf'||tag==='loca'){if(ver===0)b128()}else if(ver!==0){b128();if(tag==='hmtx')hmtxTransformed=true}}}
 else m=tablesTtf(b);
 const upm=m.head.readUInt16BE(18);const nH=m.hhea.readUInt16BE(34);const hm=m.hmtx;const adv=g=>{const gi=Math.min(g,nH-1);return hmtxTransformed?hm.readUInt16BE(1+2*gi):hm.readUInt16BE(4*gi)};
 // cmap: format 4 / 12
 const c=m.cmap;const nt=c.readUInt16BE(2);const map=new Map();
 for(let i=0;i<nt;i++){const off=c.readUInt32BE(4+8*i+4);const fmt=c.readUInt16BE(off);
  if(fmt===4){const sc=c.readUInt16BE(off+6)/2;const ends=off+14,starts=ends+2*sc+2,deltas=starts+2*sc,ro=deltas+2*sc;
   for(let s=0;s<sc;s++){const e=c.readUInt16BE(ends+2*s),st=c.readUInt16BE(starts+2*s),d=c.readInt16BE(deltas+2*s),r=c.readUInt16BE(ro+2*s);
    for(let ch=st;ch<=e&&ch!==0xffff;ch++){let g;if(r===0)g=(ch+d)&0xffff;else{const a=ro+2*s+r+2*(ch-st);g=c.readUInt16BE(a);if(g)g=(g+d)&0xffff}if(g&&!map.has(ch))map.set(ch,g)}}}
  else if(fmt===12){const ng=c.readUInt32BE(off+12);for(let k=0;k<ng;k++){const p=off+16+12*k;const s=c.readUInt32BE(p),e=c.readUInt32BE(p+4),g0=c.readUInt32BE(p+8);for(let ch=s;ch<=e;ch++)if(!map.has(ch))map.set(ch,g0+ch-s)}}}
 return {upm,w:ch=>map.has(ch)?adv(map.get(ch))/upm:null}}
