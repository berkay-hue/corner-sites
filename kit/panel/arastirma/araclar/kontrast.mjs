// WCAG 2.x oran + APCA 0.0.98G-4g Lc
const h=x=>{x=x.replace('#','');return [0,2,4].map(i=>parseInt(x.slice(i,i+2),16)/255)};
const lin=c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4;
const L=x=>{const [r,g,b]=h(x).map(lin);return 0.2126*r+0.7152*g+0.0722*b};
const wcag=(a,b)=>{const [x,y]=[L(a),L(b)].sort((p,q)=>q-p);return (x+0.05)/(y+0.05)};
const Y=x=>{const [r,g,b]=h(x).map(c=>c**2.4);return 0.2126729*r+0.7151522*g+0.0721750*b};
function apca(txt,bg){let t=Y(txt),b=Y(bg);const bt=0.022,bc=1.414;
 t=t>bt?t:t+(bt-t)**bc; b=b>bt?b:b+(bt-b)**bc;
 if(Math.abs(b-t)<0.0005)return 0; let s;
 if(b>t){s=(b**0.56-t**0.57)*1.14; return s<0.1?0:(s-0.027)*100}
 s=(b**0.65-t**0.62)*1.14; return s>-0.1?0:(s+0.027)*100}
const P=[
['AÇIK fg/surface','#0f172a','#ffffff'],
['AÇIK fg-2/surface','#334155','#ffffff'],
['AÇIK mute/surface','#586474','#ffffff'],
['AÇIK mute/surface-2','#586474','#f7f8fa'],
['AÇIK mute/surface-3','#586474','#eff1f5'],
['AÇIK soft/surface','#8a94a6','#ffffff'],
['AÇIK line-strong/surface (kenar)','#7b8597','#ffffff'],
['AÇIK line/surface (kenar)','#e4e7ec','#ffffff'],
['AÇIK acc-ink/acc (dolgu metni)','#1f1600','#ffb71b'],
['AÇIK acc-ink/acc-hover','#1f1600','#f5a800'],
['AÇIK acc/surface (dolgu kenarı)','#ffb71b','#ffffff'],
['AÇIK acc-text/surface','#8a5700','#ffffff'],
['AÇIK acc-text/surface-2','#8a5700','#f7f8fa'],
['AÇIK acc-mark/surface','#b07400','#ffffff'],
['AÇIK acc-on-soft/acc-soft','#6b4400','#fff4d6'],
['AÇIK focus/surface','#8a5700','#ffffff'],
['AÇIK focus/acc (dolgu üstü halka)','#8a5700','#ffb71b'],
['AÇIK ok/surface','#15803d','#ffffff'],
['AÇIK warn/surface','#c2410c','#ffffff'],
['AÇIK bad/surface','#dc2626','#ffffff'],
['AÇIK beyaz/bad-fill','#ffffff','#dc2626'],
['AÇIK toast-fg/toast-bg','#f8fafc','#0f172a'],
['KOYU fg/surface','#e8ebf1','#0f1217'],
['KOYU fg-2/surface','#c5cbd6','#0f1217'],
['KOYU mute/surface','#9aa4b5','#0f1217'],
['KOYU mute/surface-3','#9aa4b5','#1b2029'],
['KOYU soft/surface','#6b7586','#0f1217'],
['KOYU line-strong/surface (kenar)','#5c6678','#0f1217'],
['KOYU line/surface (kenar)','#252c37','#0f1217'],
['KOYU acc-ink/acc','#1f1600','#ffb71b'],
['KOYU acc/surface','#ffb71b','#0f1217'],
['KOYU acc/pop','#ffb71b','#181d25'],
['KOYU acc-on-soft/acc-soft','#ffd27a','#2e2410'],
['KOYU focus/surface','#ffb71b','#0f1217'],
['KOYU focus/acc (dolgu üstü halka)','#ffb71b','#ffb71b'],
['KOYU ok/surface','#4ade80','#0f1217'],
['KOYU warn/surface','#ff8a5c','#0f1217'],
['KOYU bad/surface','#f87171','#0f1217'],
['KOYU toast-fg/toast-bg','#0f1217','#e8ebf1'],
];
console.log('| Çift | Ön | Arka | WCAG oran | APCA Lc |');console.log('|---|---|---|---|---|');
for(const [n,a,b] of P)console.log(`| ${n} | ${a} | ${b} | ${wcag(a,b).toFixed(2)}:1 | ${apca(a,b).toFixed(1)} |`);
