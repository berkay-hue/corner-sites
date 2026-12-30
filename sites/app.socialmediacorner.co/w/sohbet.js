/* SMC sohbet widget'ı (sözleşme §10). Bağımlılıksız; DOM yalnız createElement + textContent. */
(()=>{'use strict';
const W=window,D=document,AL='aria-label',AD='aria-describedby',AH='aria-hidden',AE='aria-expanded';
if(W.__smcSohbet)return;W.__smcSohbet=1;
const S=D.currentScript||D.querySelector('script[data-bot]');if(!S)return;
/* İki dilli gömme: data-bot-tr + data-bot-en (ya da data-bot + data-dil ile biri) verilirse widget <html lang>'a göre botu seçer,
   lang değişince (sitenin TR/EN düğmesi) canlı geçer, başlıkta TR/EN düğmesi çıkar. Tek anahtarlı eski gömmeler aynen çalışır. */
const RK=/^wk_[A-Za-z0-9_-]{24}$/,K0=S.getAttribute('data-bot')||'',D0=S.getAttribute('data-dil');
const KS={tr:S.getAttribute('data-bot-tr')||(D0=='tr'?K0:''),en:S.getAttribute('data-bot-en')||(D0=='en'?K0:'')},CIFT=RK.test(KS.tr)&&RK.test(KS.en);
if(!CIFT&&!RK.test(K0))return;
const sayfaDil=()=>{const l=(D.documentElement.lang||'').slice(0,2);return/^tr$/i.test(l)?'tr':/^en$/i.test(l)?'en':''};
const API=S.getAttribute('data-api')||'https://corner-forms.berkay-999.workers.dev'; /* lint-izin: data-api'siz eski müşteri gömmeleri bu varsayılana bağlı; kaldırmak onları kırar (onay 09.12) */
if(!/^(https:\/\/[^\s/]|http:\/\/(localhost|127\.0\.0\.1)[:/]?)/.test(API))return;
let BASE,LSK,dilA='',dilB,bs=0,host=null;
const RE_OT=/^s_[A-Za-z0-9_-]{22}$/,RE_H=/^(n:[a-z0-9_-]{1,24}|lead|insan|menu)$/;
const str=v=>typeof v=='string'&&v?v:'';
const TX={
tr:{ac:'Sohbeti aç',kapat:'Sohbeti kapat',yaz:'Mesajını yaz…',gonder:'Gönder',yaziyor:'Yazıyor…',hiz:'Çok hızlı yazıyorsun, biraz bekle.',ag:'Bağlantı sorunu, yeniden dene.',devir:'Ekibe aktarıldı',lb:'İletişim bilgilerin',ad:'Adın',eposta:'E-posta',tel:'Telefon',not:'Not (isteğe bağlı)',onay:'Bilgilerimin {ad} ile paylaşılmasını onaylıyorum.',lg:'Bilgilerimi gönder',tesekkur:'Teşekkürler! Bilgilerinizi aldık, en kısa sürede size dönülecek.',guc:'Social Media Corner ile çalışır',bos:'Bu alan gerekli.',bicim:'Biçimi kontrol et.',uzun:'Çok uzun.',ilet:'E-posta ya da telefon gir.',onayh:'Göndermek için onay kutusunu işaretle.',log:'Sohbet mesajları',ekip:'Ekip',dn:'Mesajın ekibe iletildi, yanıt burada görünecek.',dl:'English',ekipB:'Ekiple görüş',ekipA:'Ekibimiz bu adrese ve buraya yanıt verir.',bagla:'Ekibe bağlan',kS:'Sohbet kayıtlı kalsın mı?',kA:'Kayıtlı kalırsa bu cihazda saklanır ve kaldığın yerden devam edersin.',kK:'Kayıtlı kalsın',kSil:'Sohbeti sil',kD:'Sohbete dön',adI:'Adın (isteğe bağlı)',mesaj:'Mesajın (isteğe bağlı)',epP:'ad@sirket.com',vazgec:'Vazgeç',pS:'Sohbet nasıldı?',pT:'Teşekkürler!',pY:'5 üzerinden {n}'},
en:{ac:'Open chat',kapat:'Close chat',yaz:'Type your message…',gonder:'Send',yaziyor:'Typing…',hiz:"You're typing too fast, please wait.",ag:'Connection problem, please try again.',devir:'Passed to our team',lb:'Your contact details',ad:'Your name',eposta:'Email',tel:'Phone',not:'Note (optional)',onay:'I agree to share my details with {ad}.',lg:'Send my details',tesekkur:'Thanks! We got your details and will get back to you soon.',guc:'Powered by Social Media Corner',bos:'This field is required.',bicim:'Please check the format.',uzun:'Too long.',ilet:'Enter an email or a phone number.',onayh:'Please tick the consent box to send.',log:'Chat messages',ekip:'Team',dn:'Your message was passed to our team; the reply will appear here.',dl:'Türkçe',ekipB:'Talk to our team',ekipA:'Our team replies to this address and here.',bagla:'Connect me',kS:'Keep this chat?',kA:'If kept, it stays on this device so you can pick up where you left off.',kK:'Keep it',kSil:'Delete chat',kD:'Back to chat',adI:'Your name (optional)',mesaj:'Your message (optional)',epP:'name@company.com',vazgec:'Cancel',pS:'How was this chat?',pT:'Thanks!',pY:'{n} out of 5'}};
const R='var(--smc-renk)',Y='var(--smc-yazi)';
const CSS=`:host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}
.k{position:fixed;right:16px;bottom:16px;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-end;gap:12px;font:15px/1.45 system-ui,sans-serif;color:#1a1d21}
.k.sol{right:auto;left:16px;align-items:flex-start}
svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
button,a,textarea,input{font:inherit}button{cursor:pointer}:focus-visible{outline:3px solid #1a73e8;outline-offset:2px}
.a,.g,.ld button,.b,.mk .bl,.sh .kk{border:0;background:${R};color:${Y}}
.a,.g,.x{display:grid;place-items:center;flex:none}
.a{width:56px;height:56px;border-radius:50%;box-shadow:0 6px 20px #0004}
.p{position:relative;display:flex;flex-direction:column;width:min(380px,calc(100vw - 32px));height:min(600px,calc(100vh - 104px));background:#fff;border-radius:16px;box-shadow:0 12px 40px #0004;overflow:hidden}
.b{display:flex;align-items:center;gap:8px;min-height:56px;padding:6px 6px 6px 16px}
.t{flex:1;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dl{min-width:44px;height:44px;border:0;border-radius:10px;background:none;color:inherit;font-size:13px;font-weight:700}
.rz{padding:2px 8px;border:1px solid;border-radius:99px;font-size:12px;font-weight:700}
.x{width:44px;height:44px;border:0;border-radius:10px;background:none;color:inherit}
.l{flex:1;display:flex;flex-direction:column;gap:10px;padding:16px;overflow-y:auto;overscroll-behavior:contain;background:#f4f5f7}
.m{display:flex;flex-direction:column;align-items:flex-start;gap:6px}.mk{align-items:flex-end}
.bl,.yz{margin:0;max-width:85%;padding:9px 13px;border-radius:16px 16px 16px 4px;background:#fff;white-space:pre-wrap;overflow-wrap:anywhere}
.mk .bl{border-radius:16px 16px 4px}
.bt{display:flex;flex-wrap:wrap;gap:6px}
.q{display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border:2px solid ${R};border-radius:22px;background:#fff;color:#1a1d21;font-size:14px;font-weight:600;text-decoration:none}.q:hover{background:#eef0f3}
.s,.n{align-self:center;margin:0;padding:4px 12px;border-radius:99px;background:#fde8e8;color:#8a1c1c;font-size:13px;text-align:center}.n{background:#e8eaee;color:#3a3f45}
.et{color:#5b6168;font-size:12px;font-weight:700}.me .bl{border:1px solid ${R}}
.yz{display:flex;gap:4px;padding:13px 14px}
.yz i{width:7px;height:7px;border-radius:50%;background:#6b7280;animation:z 1s infinite}.yz i+i{animation-delay:.15s}.yz i+i+i{animation-delay:.3s}
@keyframes z{40%{transform:translateY(-4px)}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.y{display:flex;align-items:flex-end;gap:8px;padding:8px;border-top:1px solid #e3e5e8}
textarea,.ld input{min-height:44px;padding:10px 12px;border:1px solid #8c939b;border-radius:10px;color:#1a1d21;background:#fff}
.y textarea{flex:1;max-height:120px;border-radius:22px;resize:none;field-sizing:content}
.g{width:44px;height:44px;border-radius:50%}.g:disabled{opacity:.55}
.f{padding:6px;color:#5b6168;font-size:12px;text-align:center}
.ld{display:flex;flex-direction:column;gap:10px;padding:14px;background:#fff;border-radius:14px}
.lb{margin:0;font-weight:700}.ip{margin:-4px 0 2px;color:#3a3f45;font-size:13px}
.bb{display:flex;gap:8px}.bb button{flex:1}.ld .vz{border:1px solid #8c939b;background:#fff;color:#1a1d21}.ld .vz:hover{background:#eef0f3}
.ld label{display:flex;flex-direction:column;gap:4px;color:#3a3f45;font-size:13px;font-weight:600}
.ld .on{flex-direction:row;gap:10px;font-weight:400}
.ld [type=checkbox]{width:22px;height:22px;min-height:0;margin:0;flex:none;accent-color:${R}}
.e{margin:-4px 0 0;color:#b42318;font-size:13px;font-weight:600}.e:empty{display:none}
[aria-invalid=true]{border-color:#b42318}
.ld button{min-height:44px;border-radius:22px;font-weight:700}
.oy{position:absolute;inset:0;display:flex;align-items:flex-end;background:#0006}
.sh{display:flex;flex-direction:column;gap:8px;width:100%;padding:18px 16px 16px;background:#fff;border-radius:16px 16px 0 0}
.sh h2{margin:0;font-size:16px}.sh p{margin:0 0 6px;color:#3a3f45;font-size:13px}
.sh button{min-height:44px;border-radius:22px;font-weight:700}.sh .sl{border:2px solid #b42318;background:#fff;color:#b42318}.sh .dn{border:0;background:none;color:#1a1d21}.sh .dn:hover{text-decoration:underline}
.pn{display:flex;flex-direction:column;align-items:center;padding-bottom:6px;border-bottom:1px solid #e3e5e8}.pn div{display:flex}.sh .pn p{margin:0;color:#1a1d21;font-size:15px;font-weight:700}.sh .pn .pt{font-size:13px;min-height:19px;color:#3a3f45;font-weight:400}
.sh .yd{width:44px;padding:0;border:0;border-radius:10px;background:none;color:#8c939b;font-size:26px;line-height:1}.sh .yd.on{color:${R}}.sh .yd:hover{background:#eef0f3}
@media (max-width:480px){.p{position:fixed;inset:0;width:100%;height:100dvh;border-radius:0}.acik .a{display:none}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
@media (forced-colors:active){.a,.g,.q,.ld button,.sh button{border:1px solid}.sh .yd.on{forced-color-adjust:none;color:Highlight}}`;
const IK={sohbet:'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',x:'M6 6l12 12M18 6L6 18',gonder:'M5 12h13M13 6l6 6-6 6'};

const el=(t,a,k)=>{const e=D.createElement(t);
for(const n in a||{}){const v=a[n];if(v==null||v===false)continue;
if(n=='text')e.textContent=v;else if(n=='on')for(const ev in v)e.addEventListener(ev,v[ev]);else e.setAttribute(n,v===true?'':v)}
for(const c of k||[])if(c)e.appendChild(c);return e};
const ikon=n=>{const N='http://www.w3.org/2000/svg',s=D.createElementNS(N,'svg'),p=D.createElementNS(N,'path');
s.setAttribute('viewBox','0 0 24 24');s.setAttribute(AH,'true');s.setAttribute('focusable','false');p.setAttribute('d',IK[n]);s.appendChild(p);return s};
const yaziRengi=hex=>{const m=/^#(..)(..)(..)$/.exec(hex);if(!m)return '#fff';
const c=[1,2,3].map(i=>{const v=parseInt(m[i],16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});
return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]>0.55?'#111':'#fff'};
const temizB=b=>Array.isArray(b)?b.filter(x=>x&&str(x.etiket)&&str(x.hedef)).slice(0,13).map(x=>({etiket:x.etiket.slice(0,80),hedef:x.hedef})):[];

const st={oturum:null,mesajlar:[],acik:false,devir:false,son:0,yS:0,ekipB:false,puan:0};
const oku=()=>{try{const v=JSON.parse(localStorage.getItem(LSK)||'null');if(!v||typeof v!='object')return;
if(RE_OT.test(str(v.oturum)))st.oturum=v.oturum;
if(Array.isArray(v.mesajlar))st.mesajlar=v.mesajlar.filter(m=>m&&/^[kbe]$/.test(m.rol)&&str(m.metin)).slice(-30).map(m=>({rol:m.rol,metin:m.metin.slice(0,4000),butonlar:temizB(m.butonlar)}));
st.acik=v.acik===true;st.devir=v.devir===true;st.ekipB=!!st.oturum&&v.ekipB===true;if(st.oturum&&[1,2,3,4,5].includes(v.puan))st.puan=v.puan;if(st.oturum&&Number.isSafeInteger(v.son)&&v.son>0)st.son=v.son;
if(st.oturum&&Number.isSafeInteger(v.yS)&&v.yS>0&&v.yS<=Date.now()+6e4)st.yS=v.yS}catch(e){}};
const kaydet=()=>{try{st.mesajlar=st.mesajlar.slice(-30);localStorage.setItem(LSK,JSON.stringify(st))}catch(e){}};

const istek=async(yol,govde,b=BASE)=>{
const o=govde?{method:'POST',headers:{'content-type':'text/plain;charset=UTF-8'},body:JSON.stringify(govde)}:{};
o.credentials='omit';o.cache='no-store';
let j=null;try{const r=await fetch(b+yol,o);try{j=await r.json()}catch(e){}j=j&&typeof j=='object'?j:{};j._s=r.status}catch(e){j={_s:0}}
return j};

let t,bot,kok,panel,bas,log,yzEl,giris,gBtn,rz,xB,oy=null,ns=0,leadF=null,mesgul=false,kapali=false,dnG=false,yT=0,yA=5e3,pm=0,pg=null;

const altaKay=()=>{log.scrollTop=log.scrollHeight};
const koy=n=>{log.insertBefore(n,leadF&&leadF.parentNode==log?leadF:null);altaKay()};
const butonlar=bs=>{const k=el('div',{class:'bt'});
for(const b of bs){const h=b.hedef;let e=null;
if(h.startsWith('url:')){const u=h.slice(4);let ok=false;try{ok=new URL(u).protocol=='https:'}catch(x){}
if(ok)e=el('a',{class:'q',href:u,target:'_blank',rel:'noopener noreferrer',text:b.etiket})}
else if(RE_H.test(h))e=el('button',{class:'q',type:'button',text:b.etiket,on:{click:()=>gonder(null,h,b.etiket)}});
if(e)k.appendChild(e)}
return k};
const ekleCiz=m=>{const e=m.rol=='e',w=el('div',{class:'m '+(m.rol=='k'?'mk':e?'mb me':'mb')},[e&&el('span',{class:'et',text:t.ekip}),el('p',{class:'bl',text:m.metin})]);
if(m.rol=='b'&&m.butonlar&&m.butonlar.length)w.appendChild(butonlar(m.butonlar));koy(w)};
const ekle=m=>{st.mesajlar.push(m);ekleCiz(m);kaydet()};
const sistem=m=>koy(el('p',{class:'s',text:m}));
const yaziyor=ac=>{if(ac&&!yzEl){yzEl=el('div',{class:'yz',role:'status'},[0,1,2].map(()=>el('i',{[AH]:'true'})).concat(el('span',{class:'sr',text:t.yaziyor})));log.appendChild(yzEl);altaKay()}
else if(!ac&&yzEl){yzEl.remove();yzEl=null}};
const devirCiz=()=>{rz.hidden=!st.devir};
const hataYanit=j=>{if(j._s==429)sistem(t.hiz);else if(j._s==409||(j._s==403&&j.error=='origin')){kapali=true;kapat(false);kok.hidden=true}else if(!j.ok)sistem(t.ag);else return false;return true};

/* Ekip (insan) yanıtı yoklaması: oturum + panel açık + sekme görünürken, son etkinlikten (ziyaretçi mesajı ya da ekip cevabı; st.yS, kalıcı)
   beri devirde 4 sa, değilse 10 dk. 5 sn'den 30 sn'ye, devirde 20 dk sessizlikten sonra 60 sn'ye seyrelir.
   Sayfa yüklemesi, panel açma ve sekmeye dönüş pencereyi uzatmaz ve anında istek atmaz (ücretsiz plan: istek/CPU sınırı). */
const yoklaKur=()=>{clearTimeout(yT);yT=0;const g=Date.now()-st.yS;
if(st.oturum&&st.acik&&!kapali&&!D.hidden&&st.yS&&g<(st.devir?144e5:6e5))yT=setTimeout(yokla,g>12e5?Math.max(yA,6e4):yA)};
const canlan=()=>{yA=5e3;st.yS=Date.now();yoklaKur()};
const yokla=async()=>{yT=0;const ot=st.oturum,h=host;if(!ot)return;const j=await istek('/yeni',{oturum:ot,son_id:st.son});
if(h!=host)return; /* bu arada dil değişti */
if(ot!=st.oturum)return yoklaKur();
if(j._s==404)return; /* oturum silinmiş ya da uç yok (eski worker): yalnız dur; sonraki /mesaj yeni oturum açar */
if(j._s==409||(j._s==403&&j.error=='origin'))return hataYanit(j);
const ms=j.ok&&Array.isArray(j.mesajlar)?j.mesajlar:[];
for(const m of ms)if(m&&Number.isSafeInteger(m.id)&&m.id>st.son&&str(m.metin)){st.son=m.id;ekle({rol:'e',metin:m.metin.slice(0,4000)})}
if(typeof j.devir=='boolean'){st.devir=j.devir;devirCiz();kaydet()}
if(ms.length){yA=5e3;st.yS=Date.now();kaydet()}else yA=Math.min(3e4,yA*1.5);
yoklaKur()};
D.addEventListener('visibilitychange',()=>{if(D.hidden){clearTimeout(yT);yT=0}else if(panel){yA=5e3;yoklaKur()}});

const gonder=async(metin,hedef,etiket)=>{
if(mesgul||kapali)return;
const g={oturum:st.oturum};if(metin!=null)g.metin=metin;else g.buton=hedef;
ekle({rol:'k',metin:metin!=null?metin:etiket});
mesgul=gBtn.disabled=true;yaziyor(true);const n=ns;
const j=await istek('/mesaj',g);if(n!=ns)return; /* bu arada sohbet silindi */
yaziyor(false);mesgul=gBtn.disabled=false;
if(hataYanit(j))return;
if(RE_OT.test(str(j.oturum))){if(j.oturum!=st.oturum)st.son=st.puan=0;st.oturum=j.oturum}
const cv=Array.isArray(j.cevaplar)?j.cevaplar:[];
for(const c of cv)if(c&&str(c.metin))ekle({rol:'b',metin:c.metin,butonlar:temizB(c.butonlar)});
if(typeof j.devir=='boolean'){st.devir=j.devir;devirCiz()}
if(st.devir&&!cv.length&&!dnG){dnG=true;koy(el('p',{class:'n',text:t.dn}))}
canlan();kaydet();
if(j.lead_iste===true)leadAc(j.lead_mod==='ekip')};

const alan=(ad,etiket,tip,ek)=>{const hid='smc-e-'+ad,o=Object.assign({name:ad,[AD]:hid},ek),
g=tip=='textarea'?el('textarea',Object.assign({rows:'2'},o)):el('input',Object.assign(o,{type:tip}));
return {g,h:el('p',{class:'e',id:hid}),k:el('label',null,[el('span',{text:etiket}),g])}};
/* Lead formu; ekip=true (lead_mod 'ekip'): e-posta zorunlu, ad + mesaj isteğe bağlı, telefon yok. */
let leadEkip=false;
/* "Ekiple görüş" formu Vazgeç/Escape ile kapanırsa yerine formu yeniden açan küçük düğme kalır (ağ isteği yok). */
const leadKapat=()=>{if(leadF){leadF.remove();leadF=null;st.ekipB=false;kaydet();
if(leadEkip){const k=el('div',{class:'bt'});k.appendChild(el('button',{class:'q',type:'button',text:t.ekipB,on:{click:()=>{k.remove();leadAc(true)}}}));koy(k)}}
giris.focus()};
/* ekip formu açıkken (e-posta bekleniyor) st.ekipB kalıcıdır: sayfa yenilenince form yeniden çizilir, odak çalınmaz. */
const leadAc=(ekip,od)=>{ekip=ekip===true;
if(leadF&&leadEkip==ekip){const i=leadF.querySelector('input');if(i)i.focus();altaKay();return}
if(leadF){leadF.remove();leadF=null}
leadEkip=ekip;st.ekipB=ekip;kaydet();
const A=ekip?{eposta:alan('eposta',t.eposta,'email',{maxlength:'254',autocomplete:'email',inputmode:'email',placeholder:t.epP,'aria-required':'true'}),
ad:alan('ad',t.adI,'text',{maxlength:'80',autocomplete:'name'}),notu:alan('notu',t.mesaj,'textarea',{maxlength:'500',rows:'3'})}
:{ad:alan('ad',t.ad,'text',{maxlength:'80',autocomplete:'name'}),eposta:alan('eposta',t.eposta,'email',{maxlength:'254',autocomplete:'email'}),
telefon:alan('telefon',t.tel,'tel',{maxlength:'20',autocomplete:'tel'}),notu:alan('notu',t.not,'textarea',{maxlength:'500'})};
const on=el('input',{type:'checkbox',name:'onay',[AD]:'smc-e-onay'}),onH=el('p',{class:'e',id:'smc-e-onay'});
A.onay={g:on,h:onH};
const btn=el('button',{type:'submit',text:ekip?t.bagla:t.lg}),vz=el('button',{class:'vz',type:'button',text:t.vazgec,on:{click:leadKapat}});
const hata=(k,m)=>{const x=A[k]||A.eposta;x.h.textContent=m;x.g.setAttribute('aria-invalid','true');x.g.focus()};
const gonderLead=async ev=>{ev.preventDefault();if(btn.disabled)return;
for(const k in A){A[k].h.textContent='';A[k].g.removeAttribute('aria-invalid')}
const v={oturum:st.oturum,onay:true};if(ekip)v.ekip=true;for(const k of ['ad','eposta','telefon','notu'])v[k]=A[k]?A[k].g.value.trim():'';
if(ekip&&!v.eposta)return hata('eposta',t.bos);
if(v.eposta&&!/^[^\s@]{1,64}@[^\s@]{1,189}\.[^\s@]{2,24}$/.test(v.eposta))return hata('eposta',t.bicim);
if(v.telefon&&!(/^\+?[\d\s().-]{7,20}$/.test(v.telefon)&&v.telefon.replace(/\D/g,'').length>=7))return hata('telefon',t.bicim);
if(!v.eposta&&!v.telefon)return hata('eposta',t.ilet);
if(!on.checked)return hata('onay',t.onayh);
btn.disabled=vz.disabled=true;btn.setAttribute('aria-busy','true');const n=ns,j=await istek('/lead',v);if(n!=ns)return;btn.disabled=vz.disabled=false;btn.removeAttribute('aria-busy');
if(j._s==400&&j.alan){const k=A[j.alan]?j.alan:'eposta',n=j.neden;
return hata(k,k=='onay'?t.onayh:n=='uzun'?t.uzun:n=='bos'?(k=='eposta'||k=='telefon'?(ekip?t.bos:t.ilet):t.bos):t.bicim)}
if(j._s==404){st.oturum=null;kaydet()}
if(hataYanit(j))return;
leadF.remove();leadF=null;st.ekipB=false;
if(j.devir===true){st.devir=true;devirCiz();canlan()} /* e-posta alındı: devir şimdi açıldı */
const c=j.cevap&&str(j.cevap.metin)?j.cevap:{metin:t.tesekkur};
ekle({rol:'b',metin:c.metin,butonlar:temizB(c.butonlar)});giris.focus()};
const bas2=ekip?t.ekipB:t.lb;
leadF=el('form',{class:'ld',novalidate:true,[AL]:bas2,on:{submit:gonderLead,keydown:e=>{if(e.key=='Escape'){e.stopPropagation();if(!btn.disabled)leadKapat()}}}},
[el('p',{class:'lb',text:bas2}),ekip&&el('p',{class:'ip',text:t.ekipA})]
.concat(Object.keys(A).filter(k=>k!='onay').flatMap(k=>[A[k].k,A[k].h]))
.concat([el('label',{class:'on'},[on,el('span',{text:t.onay.replace('{ad}',()=>str(bot.ad))})]),onH,el('div',{class:'bb'},[vz,btn])]));
log.appendChild(leadF);altaKay();if(od!==false)(ekip?A.eposta:A.ad).g.focus()};

const ac=odak=>{if(kapali||!panel)return;st.acik=true;panel.hidden=false;bas.setAttribute(AE,'true');kok.classList.add('acik');kaydet();altaKay();
yA=5e3;yoklaKur();if(odak!==false)setTimeout(()=>giris.focus(),0)};
const kapat=geri=>{if(!panel)return;shKapat();clearTimeout(yT);yT=0;st.acik=false;panel.hidden=true;bas.setAttribute(AE,'false');kok.classList.remove('acik');kaydet();
if(geri!==false&&!kapali)bas.focus()};
/* X: kayıtlı sohbet varsa widget içi onay (tarayıcı confirm'i yok). Kayıtlı kalsın = eski kapatma; Sohbeti sil = yalnız bu cihazdaki kayıt
   (sunucudaki konuşma gelen kutusunda kalır); Sohbete dön / Escape / karartmaya tık = vazgeç. Escape ve başlatıcı düğmesi doğrudan kapatır. */
const shKapat=()=>{if(!oy)return;oy.remove();oy=null;for(const e of panel.children)e.inert=false};
const geriDon=()=>{shKapat();xB.focus()};
/* Puan (1–5): yalnız sunucuda konuşma varken. bk: bu sayfanın isteği, pm: sıra (son yanıt geçer),
   pg: canlı sayfa. ns değiştiyse: dil geçişi = eski kayda yaz. 404 = oturum düşer, blok kalkar. */
const puanCiz=()=>{let bk=0;const nt=el('p',{class:'pt',role:'status'}),yb=[],
boya=p=>yb.forEach((b,i)=>{b.classList.toggle('on',i<p);b.setAttribute('aria-pressed',i+1==p)}),
tik=async p=>{if(bk||p==st.puan)return;bk=1;const n=ns,q=++pm,o=st.oturum,lk=LSK;boya(p);nt.textContent='';
const j=await istek('/puan',{oturum:o,puan:p});bk=0;
if(n!=ns){if(j.ok&&lk!=LSK)try{let v=JSON.parse(localStorage.getItem(lk));v.oturum==o&&localStorage.setItem(lk,JSON.stringify({...v,puan:p}))}catch(e){}return}
if(q!=pm)return;const g=pg;
if(j.ok){st.puan=p;kaydet();g.b(p);g.nt.textContent=t.pT}
else if(j._s==404){st.oturum=null;st.puan=0;kaydet();const k=g.e.contains(g.e.getRootNode().activeElement);g.e.remove();k&&oy&&oy.querySelector('.kk').focus()}
else{g.b(st.puan);g.nt.textContent=j._s==429?t.hiz:t.ag}};
for(let i=1;i<6;i++)yb.push(el('button',{class:'yd',type:'button',[AL]:t.pY.replace('{n}',i),text:'★',on:{click:()=>tik(i)}}));
boya(st.puan);const e=el('div',{class:'pn'},[el('p',{id:'smc-pS',text:t.pS}),el('div',{role:'group','aria-labelledby':'smc-pS'},yb),nt]);pg={b:boya,nt,e};return e};
const sorKapat=()=>{if(!st.mesajlar.length&&!st.oturum)return kapat();if(oy)return;
for(const e of panel.children)e.inert=true;
const kk=el('button',{class:'kk',type:'button',text:t.kK,on:{click:()=>kapat()}});
oy=el('div',{class:'oy',on:{click:e=>{if(e.target==oy)geriDon()},keydown:e=>{if(e.key=='Escape'){e.stopPropagation();geriDon()}else if(e.key=='Tab'){const b=[...oy.querySelectorAll('button')],f=b[0],l=b[b.length-1],a=oy.getRootNode().activeElement;if(e.shiftKey&&a==f){e.preventDefault();l.focus()}else if(!e.shiftKey&&a==l){e.preventDefault();f.focus()}}}}},
[el('div',{class:'sh',role:'alertdialog','aria-modal':'true','aria-labelledby':'smc-kS',[AD]:'smc-kA'},[st.oturum&&puanCiz(),el('h2',{id:'smc-kS',text:t.kS}),el('p',{id:'smc-kA',text:t.kA}),kk,
el('button',{class:'sl',type:'button',text:t.kSil,on:{click:sil}}),el('button',{class:'dn',type:'button',text:t.kD,on:{click:geriDon}})])]);
panel.appendChild(oy);kk.focus()};
const karsila=()=>{const k=bot.karsilama||{};if(str(k.metin))ekleCiz({rol:'b',metin:k.metin,butonlar:temizB(k.butonlar)})};
/* ns: silme dönemi; uçuştaki /mesaj ve /lead yanıtları silinmiş sohbete yazılmaz. */
const sil=()=>{ns++;clearTimeout(yT);yT=0;Object.assign(st,{oturum:null,mesajlar:[],devir:false,son:0,yS:0,ekipB:false,puan:0});
dnG=mesgul=gBtn.disabled=false;leadF=yzEl=null;giris.value='';log.textContent='';karsila();devirCiz();kapat()};

const kur=()=>{
host=el('div',{id:'smc-sohbet'});let root;
try{root=host.attachShadow({mode:'open'})}catch(e){return}
try{const ss=new CSSStyleSheet();ss.replaceSync(CSS);root.adoptedStyleSheets=[ss]}catch(e){root.appendChild(el('style',{text:CSS}))} /* <style> yedeği KALIR: adoptedStyleSheets'siz tarayıcıda (Safari <16.4) widget stilsiz kalır (onay 09.12) */
const g=bot.gorunum||{},renk=/^#[0-9a-f]{6}$/i.test(str(g.renk))?g.renk:'#4f46e5',baslik=str(g.baslik)||str(bot.ad)||'Chat';
host.style.setProperty('--smc-renk',renk);host.style.setProperty('--smc-yazi',yaziRengi(renk));
rz=el('span',{class:'rz',text:t.devir});
log=el('div',{class:'l',role:'log','aria-live':'polite',[AL]:t.log,tabindex:'0'});
const yazGonder=e=>{e.preventDefault();const m=giris.value.trim();if(!m||mesgul)return;giris.value='';gonder(m.slice(0,500))};
giris=el('textarea',{rows:'1',maxlength:'500',[AL]:t.yaz,placeholder:t.yaz,enterkeyhint:'send',on:{keydown:e=>{if(e.key=='Enter'&&!e.shiftKey&&!e.isComposing)yazGonder(e)}}});
gBtn=el('button',{class:'g',type:'submit',[AL]:t.gonder},[ikon('gonder')]);
panel=el('div',{class:'p',id:'smc-p',role:'dialog',[AL]:baslik,hidden:true,on:{keydown:e=>{if(e.key=='Escape'){e.stopPropagation();kapat()}}}},[
el('div',{class:'b'},[el('span',{class:'t',text:baslik}),rz,CIFT&&el('button',{class:'dl',type:'button',lang:dilA=='tr'?'en':'tr',[AL]:t.dl,text:dilA=='tr'?'EN':'TR',on:{click:()=>degis(dilA=='tr'?'en':'tr',1)}}),xB=el('button',{class:'x',type:'button',[AL]:t.kapat,on:{click:sorKapat}},[ikon('x')])]),
log,el('form',{class:'y',on:{submit:yazGonder}},[giris,gBtn]),
el('a',{class:'f',href:'https://socialmediacorner.co',target:'_blank',rel:'noopener',text:t.guc})]);
bas=el('button',{class:'a',type:'button',[AL]:t.ac,[AE]:'false','aria-controls':'smc-p',on:{click:()=>st.acik?kapat():ac()}},[ikon('sohbet')]);
kok=el('div',{class:'k'+(g.konum=='sol'?' sol':'')},[panel,bas]);
root.appendChild(kok);D.body.appendChild(host);
karsila();st.mesajlar.forEach(ekleCiz);devirCiz();if(st.ekipB)leadAc(true,false);
if(st.acik)ac(false);
W.SMCSohbet={ac:()=>ac(),kapat:()=>kapat()}};

/* basla: dile göre botun yapılandırmasını alır; ancak başarılıysa eski widget'ı kaldırır, o botun kaydını okuyup kurar
   (hata olursa eski widget kalır). bs: yalnız son çağrı kurar. Bot yanıtı beklenirken geçiş, yanıt kaydedilene dek bekler.
   od=1: başlıktaki düğme (panel açık gelir), 0: sayfanın lang değişimi (açık panel açık kalır; yoksa botun kendi kaydı). */
const basla=async(dil,od)=>{const n=++bs;
if(CIFT)dil=dilB=dil||sayfaDil()||(D0=='en'?'en':'tr');
const key=CIFT?KS[dil]:K0,b=API.replace(/\/+$/,'')+'/bot/w/'+key;
const j=await istek('/config',null,b);if(n!=bs)return;
if(j._s!=403&&j.ok&&j.aktif===true&&j.bot&&typeof j.bot=='object'){
if(!CIFT){dil=D0;if(dil!='tr'&&dil!='en')dil=j.bot.dil=='en'?'en':'tr'}
const k=()=>{if(n!=bs)return;if(mesgul)return setTimeout(k,300);
const a=od==1||!!(panel&&!panel.hidden);
if(host){ns++;clearTimeout(yT);yT=0;if(st.acik){st.acik=false;kaydet()}host.remove();host=panel=oy=leadF=yzEl=null;kapali=dnG=false}
BASE=b;LSK='smc-sohbet:'+key;bot=j.bot;dilA=dil;t=TX[dil];
Object.assign(st,{oturum:null,mesajlar:[],acik:false,devir:false,son:0,yS:0,ekipB:false,puan:0});oku();
kur();if(a)ac(od==1)};
return D.body?k():D.addEventListener('DOMContentLoaded',k,{once:true})}
if(j._s==403)console.warn('SMC sohbet: bu alan adı izinli değil');
dilB=dilA;if(od==1&&panel)sistem(t.ag)};
const degis=(dil,od)=>{if(dil==dilB)return;if(dil==dilA&&host){bs++;dilB=dil}else basla(dil,od)};
basla();
if(CIFT)new MutationObserver(()=>{const l=sayfaDil();if(l)degis(l,0)}).observe(D.documentElement,{attributes:true,attributeFilter:['lang']});
})();
