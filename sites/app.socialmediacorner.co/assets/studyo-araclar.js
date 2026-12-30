/* Stüdyo · Instagram açıklaması + Reels kancası (TR + en): üç taslak sekmesi, IG akış kartı (125 karakterde kat, /2200 sayaç)
   ya da Reels 9:16 çerçevesi (ekran metni, konuşma satırı, süre rozeti). Satır içi düzenleme, kopyala, düzenleme (kısalt/uzat/ton;
   Reels'te uzat yok), geri al. Sözleşme: /gen/instagram (kind caption|reels) + /gen/refine; sayfa kipi body[data-arac=ig|reels].
   Marka sesi (smc-ses.js) bu tarayıcıdaki profilden voice olarak gider; style/goal/length gönderilmez.
   CSP: satır içi stil/olay yok; kullanıcı metni yalnız textContent/value ile yazılır. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
(function(u){if(u&&!u.hasAttribute('data-ck-perf'))u.setAttribute('data-ck-perf','form')})(document.getElementById('uret'));
var d=document,T=S.T,$=S.$,$$=S.$$,el=S.el,EN=S.dil()==='en';
var REELS=!!(d.body&&d.body.getAttribute('data-arac')==='reels');
var KAT=125,IG_MAX=2200,ETIKET_MAX=5,HOOK_HEDEF=60,HOOK_MAX=80,SAY_HEDEF=140,SAY_MAX=200,HIZ=2.5;
var ETIKET_RE=/#[\p{L}\p{N}_]+/gu;
var ACI=REELS?{soru:T('Soru','Question'),iddia:T('İddia','Claim'),merak:T('Merak','Curiosity')}
  :{hikaye:T('Hikâye','Story'),liste:T('Liste','List'),gorus:T('Görüş','Opinion')};
var FORMAT={post:T('Tekli gönderi','Single post'),carousel:T('Karusel','Carousel'),reels:T('Reels açıklaması','Reels caption')};
var CTA=['save','comment','profile','dm','link'],VIDEO=['talk','product','before_after','howto'];
var st={ds:[],i:0,acik:false,duzen:false,onceki:[],rfI:null,rfOp:'',mesgul:false,q:null,ton:null,tids:[],oncekiId:null,format:'post',sinirGun:null,gunRed:false,kSay:[]};

function uz(s){return Array.from(String(s||'')).length}
function sayi(n){try{return n.toLocaleString(EN?'en-US':'tr-TR')}catch(e){return String(n)}}
function profil(){try{return window.SMCSes&&SMCSes.oku&&SMCSes.oku()||null}catch(e){return null}}
function basHarf(ad){var p=(ad||'').trim().split(/\s+/).filter(Boolean);if(!p.length)return '';return (p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):'')).toLocaleUpperCase(EN?'en':'tr')}
function adAl(){var p=profil();return p&&p.name?String(p.name):''}
function kartBas(){
  var ad=adAl();
  $$('#ar-panel .ar-ad').forEach(function(e){e.textContent=ad||T('Senin hesabın','Your account')});
  $$('#ar-panel .ar-av').forEach(function(e){e.textContent=basHarf(ad)});
  if(st.ds.length&&!REELS&&!st.duzen)govdeYaz();
}
/* marka sesi: profil doluysa voice; worker alanları kendi sınırlarıyla doğrular */
/* sunucunun saydığı ses boyu: ad + kitle + yasak kelimeler + örnek */
function sesBoy(v){if(!v||typeof v!=='object')return 0;var n=0;['name','audience','sample'].forEach(function(k){if(typeof v[k]==='string')n+=v[k].length});if(Array.isArray(v.banned))v.banned.forEach(function(x){if(typeof x==='string')n+=x.length});return n}
function sesEkle(q){var v=null;try{v=window.SMCSes&&SMCSes.voice&&SMCSes.voice()}catch(e){v=null}if(v&&typeof v==='object')q.voice=v}
function aktif(){return st.ds[st.i]||null}
function metin(){var x=aktif();return x?x.text:''}
function soz(){var x=aktif();return x&&typeof x.say==='string'?x.say:''}
function tamMetin(){return REELS?metin().trim()+'\n\n'+soz().trim():metin()}
function radyo(ad){var i=$('#form input[name="'+ad+'"]:checked');return i?i.value:''}
/* yalnız varsayılan seçim duruyorsa (kullanıcı değiştirmediyse) geri yüklenen değeri işaretle */
function radyoVer(ad,v){if(typeof v!=='string')return;var su=$('#form input[name="'+ad+'"]:checked');if(su&&!su.defaultChecked)return;
  $$('#form input[name="'+ad+'"]').forEach(function(i){if(i.value===v&&!i.checked){i.checked=true;i.dispatchEvent(new Event('change',{bubbles:true}))}})}

/* ---- IG akış kartı ---- */
/* Instagram akışı açıklamayı ~125 karakterde ya da 2. satırda keser; kelime sınırında kes. {k: görünen, i: kesim yeri} */
function katla(t){
  var c=Array.from(t),n=0,sat=0,k='',lim=false,j=0;
  for(;j<c.length;j++){
    if(c[j]==='\n'){sat++;if(sat>=2)break}
    if(n+c[j].length>KAT){lim=true;break}
    n+=c[j].length;k+=c[j];
  }
  if(j>=c.length)return null;
  if(lim){var b=k.lastIndexOf(' ');if(b>k.length*0.6)k=k.slice(0,b)}
  var i=k.length;k=k.replace(/[\s.,;:!?…-]+$/,'');
  if(!k.trim()||!t.slice(i).trim())return null;
  return {k:k,i:i};
}
function etiketli(p,s){
  var son=0;s.replace(ETIKET_RE,function(m,at){
    if(at>son)p.appendChild(d.createTextNode(s.slice(son,at)));
    p.appendChild(el('span','ar-etiket',m));son=at+m.length;return m});
  if(son<s.length)p.appendChild(d.createTextNode(s.slice(son)));
}
function govdeYaz(){
  var g=$('#ar-govde');if(!g)return;var t=metin(),kk=katla(t),k=st.acik?null:kk,ad=adAl()||T('hesabin','your_account');
  g.textContent='';g.appendChild(el('b',null,ad));g.appendChild(d.createTextNode(' '));
  if(!t){return}
  if(k){
    etiketli(g,k.k);g.appendChild(d.createTextNode(' '));
    var b=el('button','ar-devam',T('… devamı','… more'));b.type='button';b.setAttribute('aria-label',T('Açıklamanın devamını gör','See the rest of the caption'));
    b.addEventListener('click',function(){st.acik=true;govdeYaz();g.focus()});
    g.appendChild(b);return;
  }
  if(!kk){etiketli(g,t);return}
  /* açık: akışta görünen kısım + kat çizgisi + devamı */
  etiketli(g,t.slice(0,kk.i));
  var kat=el('span','ar-kat');kat.setAttribute('aria-hidden','true');g.appendChild(kat);
  etiketli(g,t.slice(kk.i).replace(/^[ \t]*\n?/,''));
}
function medyaYaz(){
  var m=$('#ar-medya'),a=$('#ar-medya-ad');if(!m)return;
  var f=FORMAT[st.format]?st.format:'post';m.setAttribute('data-format',f);if(a)a.textContent=FORMAT[f];
}

/* ---- Reels çerçevesi ---- */
function sureSn(s){var w=String(s||'').trim().split(/\s+/).filter(Boolean).length;return w?Math.max(1,Math.round(w/HIZ)):0}
function reelsYaz(){
  var k=$('#ar-kanca'),z=$('#ar-soz-metin'),r=$('#ar-sure');if(!k)return;
  var t=metin().trim(),s=soz().trim(),n=sureSn(s);
  k.textContent='';if(t){k.appendChild(el('span','sr',T('Ekran metni: ','On-screen text: ')));k.appendChild(el('span','ar-kanca-m',t))}
  if(z)z.textContent=s;
  if(r){r.textContent='';if(n){r.appendChild(el('span','sr',T('Tahmini süre: ','Estimated length: ')));r.appendChild(d.createTextNode(T('~'+n+' sn','~'+n+' s')))}}
}

/* ---- ölçü + işaret ---- */
function olcuYaz(){
  var o=$('#ar-olcu');if(!o)return;o.textContent='';var sol=el('span'),sag=el('span');
  if(REELS){
    var h=uz(metin().trim()),s=uz(soz().trim());
    sol.textContent=T('Ekran metni ','On-screen text ')+h+' / '+HOOK_HEDEF+' · '+T('Konuşma satırı ','Spoken line ')+s+' / '+SAY_HEDEF;
    if(h>HOOK_MAX||s>SAY_MAX){sag.className='uyari';sag.textContent=T('Sınırı aşıyor; kısalt.','Over the limit; shorten it.')}
    else if(h>HOOK_HEDEF||s>SAY_HEDEF){sag.className='uyari';sag.textContent=T('Hedeften uzun; Kısalt ile sıkılaştır.','Longer than the target; tighten it with Shorten.')}
  }else{
    var t=metin(),n=uz(t),e=(t.match(ETIKET_RE)||[]).length,k=katla(t);
    sol.textContent=T(sayi(n)+' / 2.200 karakter',sayi(n)+' / 2,200 characters')+' · '+T(e+' etiket',e+(e===1?' hashtag':' hashtags'));
    if(n>IG_MAX){sag.className='uyari';sag.textContent=T('Instagram en çok 2.200 karakter kabul eder; kısalt.','Instagram accepts up to 2,200 characters; shorten it.')}
    else if(e>ETIKET_MAX){sag.className='uyari';sag.textContent=T('Etiket 5’i geçiyor; fazlası açıklamayı spam gibi gösterir.','More than 5 hashtags; extras make the caption look spammy.')}
    else sag.textContent=k?T('Akışta ilk '+uz(k.k)+' karakter görünür','First '+uz(k.k)+' characters show in the feed'):T('Akışta tamamı görünür','Fully visible in the feed');
  }
  o.appendChild(sol);if(sag.textContent)o.appendChild(sag);
}
/* dtux3 (VE-4): elle düzenleme ve kanca sonrası "kaçınman gereken ifade" işareti yerelde yeniden hesaplanır. Liste marka sesindeki yasak
   kelimelerdir. Eşleme sunucunun kuralıyla birebir: harf harf katlama (görünmez karakterler ve U+FE00–FE0F atılır, Türkçe harf, tek harflik
   NFKC, küçük harf, benzer Kiril/Yunan harf) ve alt dize. Böylece sunucunun koyduğu işaret, kelime metinde durdukça yerelde kalkmaz
   ("kargoücretsiz", "%100ücretsiz", "üc\u200bretsiz"); ek almış biçim de eşleşir ("bedava" → "bedavaya"). Liste yoksa işaret olduğu gibi
   kalır (sunucunun işareti). */
var HARF={'İ':'i','I':'i','ı':'i','Ş':'s','ş':'s','Ç':'c','ç':'c','Ö':'o','ö':'o','Ü':'u','ü':'u','Ğ':'g','ğ':'g'};
var BENZER={'а':'a','с':'c','ԁ':'d','е':'e','һ':'h','і':'i','ј':'j','к':'k','о':'o','р':'p','ѕ':'s','у':'y','α':'a','ε':'e','ι':'i','κ':'k','ν':'v','ο':'o','ρ':'p','τ':'t','υ':'u'};
var GORUNMEZ=/^[\u00AD\u034F\u115F\u1160\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u3164\uFEFF\uFFA0\uFE00-\uFE0F\u{E0000}-\u{E007F}]$/u;
function yasakHarf(c){if(HARF[c])return HARF[c];var n=c.normalize('NFKC');if(Array.from(n).length===1)c=n;
  if(HARF[c])c=HARF[c];else{var l=c.toLocaleLowerCase('tr');if(Array.from(l).length===1)c=l}return BENZER[c]||c}
function yasakKatla(s){var f='';Array.from(String(s||'')).forEach(function(c){if(!GORUNMEZ.test(c))f+=yasakHarf(c)});return f}
function yasakVar(t,liste){var m=yasakKatla(t);return liste.some(function(b){var k=yasakKatla(b).trim();return k!==''&&m.indexOf(k)>=0})}
function yasakListe(){var v=null;try{v=window.SMCSes&&SMCSes.voice&&SMCSes.voice()}catch(e){v=null}
  return v&&Array.isArray(v.banned)?v.banned.filter(function(s){return typeof s==='string'&&!!s.trim()}):[]}
function bayrakli(x){return !!x&&Array.isArray(x.flags)&&x.flags.some(function(a){return a!=='long_hook'})}
function bayrakTazele(x){var l=yasakListe();if(!x||!l.length)return false;var once=bayrakli(x),f=(Array.isArray(x.flags)?x.flags:[]).filter(function(a){return a!=='banned'});
  if(yasakVar(REELS?x.text+'\n'+(x.say||''):x.text,l))f.push('banned');x.flags=f;return once!==bayrakli(x)}
function bayrakYaz(){
  var b=$('#ar-bayrak');if(!b)return;var var_=bayrakli(aktif());
  b.textContent=var_?T('Bu taslakta kaçınman gereken bir ifade olabilir; paylaşmadan önce kontrol et.','This draft may contain a phrase you should avoid; check it before posting.'):'';
  b.hidden=!var_;
}
function ciz(){if(REELS)reelsYaz();else govdeYaz();olcuYaz();bayrakYaz()}

/* ---- sekmeler ---- */
function sekmeYaz(){
  var s=$('#sekmeler');s.textContent='';
  st.ds.forEach(function(x,n){
    var b=el('button',null,ACI[x.angle]||T('Seçenek ','Option ')+(n+1));b.type='button';b.id='sekme-'+n;
    b.setAttribute('role','tab');b.setAttribute('aria-selected',n===st.i?'true':'false');b.setAttribute('aria-controls','ar-panel');b.tabIndex=n===st.i?0:-1;
    /* yeniden çizimde tıklanan düğme gider; odak yeni sekmeye taşınır (klavye okları çalışmaya devam eder) */
    b.addEventListener('click',function(){sec(n,true)});
    s.appendChild(b);
  });
  s.hidden=st.ds.length<2;
  $('#ar-panel').setAttribute('aria-labelledby','sekme-'+st.i);
}
function sec(n,odak){
  if(st.duzen)duzenBitir();
  st.i=n;st.acik=false;geriYaz();duzenKilit();sekmeYaz();ciz();
  /* süren isteğin sekmesine dönünce ilerleme metni geri gelir */
  not(st.mesgul&&st.rfI===n?RMESAJ[st.rfOp][0]:'');S.planlaYaz(st.tids[n]);
  if(odak){var b=$('#sekme-'+n);if(b)b.focus()}
}
function not(m,tur){var e=$('#cubuk-not');if(!e)return;e.textContent=m||'';e.className='st-cubuk-not not'+(m&&tur?' not-'+tur:'')}
/* hata2: Geri al sekme başına (st.onceki[sekme] = {text,say,flags,tid}); sekme gezilince kaybolmaz */
function geriYaz(){var g=$('#ar-geri');if(g)g.hidden=!st.onceki[st.i]}
/* hata2: Kısalt/Uzat/Ton sürerken yalnız o taslakta Düzenle ve Geri al bekler (yanıt yazılanın ya da geri alınanın üstüne gelmesin); nedeni
   araç satırındaki meşgul metni. Pano başarısız olunca açılan kutu "Bitti" ile kapanabilsin diye düzenleme açıkken Düzenle kilitlenmez */
function duzenKilit(){var k=st.mesgul&&st.rfI===st.i;
  [[$('#ar-duzenle'),k&&!st.duzen],[$('#ar-geri'),k]].forEach(function(c){var b=c[0];if(!b)return;
    if(c[1])b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');dby(b,'ar-mesgul-neden',c[1])})}
/* sonuç başka sekmedeyken gelirse bildirim taslağın adıyla başlar */
function adOn(n){return n===st.i?'':(ACI[st.ds[n].angle]||T('Seçenek ','Option ')+(n+1))+': '}
function tonYaz(){var cur=st.ton||(st.q&&st.q.tone)||'samimi';$$('#ar-tm [data-ton]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-ton')===cur?'true':'false')})}

/* ---- düzenleme: IG kartın içinde textarea; Reels çerçevenin yanında iki kutu (çerçeve canlı güncellenir) ---- */
function duzenBasla(){
  var b=$('#ar-duzenle');st.duzen=true;b.setAttribute('aria-pressed','true');b.lastChild.textContent=T('Bitti','Done');duzenKilit();
  if(REELS){var k=$('#ar-duzen-k'),h=$('#ar-duzen-kanca'),z=$('#ar-duzen-soz');h.value=metin();z.value=soz();k.hidden=false;h.focus();return}
  var ta=$('#ar-duzen'),g=$('#ar-govde');ta.value=metin();ta.hidden=false;g.hidden=true;ta.focus();
}
/* kayitsiz: yeni sonuç gelirken açık düzenleme kapanır ama eski metin yeni kayda yazılmaz */
function duzenBitir(kayitsiz){
  var b=$('#ar-duzenle'),x=aktif();
  if(REELS){var k=$('#ar-duzen-k');if(x){x.text=$('#ar-duzen-kanca').value;x.say=$('#ar-duzen-soz').value}k.hidden=true}
  else{var ta=$('#ar-duzen'),g=$('#ar-govde');if(x)x.text=ta.value;ta.hidden=true;g.hidden=false}
  st.duzen=false;b.setAttribute('aria-pressed','false');b.lastChild.textContent=T('Düzenle','Edit');duzenKilit();
  st.acik=true;ciz();if(!kayitsiz)kalici(st.i);
}
/* dtux3 (VE-2): sekmedeki metin değişince (elle düzenleme, Kısalt/Uzat/Ton, geri al, kanca) bu tarayıcıdaki son kayıt da güncellenir;
   sayfa yenilenince değişmiş metin ve (Kısalt/Uzat/Ton sonrası) yeni taslak kimliği gelir: Planla ve Videoya çevir doğru taslağa bağlanır.
   Reels'te 5. değer konuşma satırıdır. Kabuk bugün kayıtta yalnız ekran metnini tutar (sonMetin 4 değer alır): konuşma satırı kayıttakinden
   (st.kSay) farklıysa kayıt yazılmaz; yenileyince ekran metni, konuşma satırı ve kimlik birbirine uyan eski çift gelir (karışık çift ve başka
   taslağa giden Planla olmaz). Kabuk 5. değeri sakladığında (sonMetin.length ≥ 5) bu kural kendiliğinden kalkar. */
function kalici(n){var x=st.ds[n];if(!x||typeof S.sonMetin!=='function')return;
  if(REELS&&S.sonMetin.length<5&&x.say!==st.kSay[n])return;
  try{S.sonMetin(n,x.text,st.tids[n],null,REELS?x.say:undefined)}catch(e){}}

/* ---- refine: üretim hakkı düşmez; gün içinde sınırlı düzenleme ---- */
/* gün kilidinin nedeni ve sunucunun "önce bugün üret" yanıtı aynı dize: tek duyuru karşılaştırması (kilitNeden(k)===m) buna dayanır */
var GUN_NEDEN=T('Düzenleme için önce bugün bir taslak üret.','Write a draft today before editing.');
var RMESAJ={
  shorten:[T('Kısaltılıyor…','Shortening…'),T('Kısaltıldı.','Shortened.')],
  lengthen:[T('Uzatılıyor…','Lengthening…'),T('Uzatıldı.','Lengthened.')],
  tone:[T('Ton değiştiriliyor…','Changing the tone…'),T('Ton değişti.','Tone changed.')]
};
function refineHata(h){
  var k=h&&h.kod,f=h&&h.field||'';
  if(k==='login_required')return S.DUVAR.giris.b;
  if(k==='trial_ended')return S.DUVAR.deneme.h+'.';
  if(k==='limit')return h.scope==='global'?S.DUVAR.global.b:S.SINIR;
  if(k==='bad_input'&&/^voice/.test(f)){try{if(window.SMCSes&&SMCSes.sunucuHata)SMCSes.sunucuHata()}catch(e){}return T('Marka sesi kabul edilmedi. Profili düzenleyip yeniden dene.','Your brand voice wasn’t accepted. Edit the profile and try again.')}
  if(k==='bad_input'&&f==='text')return REELS?T('Ekran metni düzenlenemedi; 1–80 karakter olmalı.','The on-screen text couldn’t be edited; it must be 1–80 characters.'):T('Metin düzenlenemedi; 1–2.200 karakter olmalı.','The text couldn’t be edited; it must be 1–2,200 characters.');
  if(k==='bad_input'&&f==='say')return T('Konuşma satırı düzenlenemedi; 1–200 karakter olmalı.','The spoken line couldn’t be edited; it must be 1–200 characters.');
  if(k==='bad_input'&&f==='anon')return GUN_NEDEN;
  if(k==='llm_busy')return T('Yoğunluk var, 1 dakika sonra dene.','It’s busy right now; try again in a minute.');
  if(k==='ag')return T('Bağlantı yok. İnternete bağlanınca yeniden dene.','No connection. Try again once you’re online.');
  if(k==='zaman')return T('Yanıt gelmedi. Biraz sonra yeniden dene.','No response came back. Try again a bit later.');
  if(k==='not_ready')return T('Araç henüz açılmadı.','The tool isn’t open yet.');
  /* Faz 10: genel hatada HTTP kodu ortak yardımcıyla eklenir (ckHata.metin); yoksa yerel metin */
  var t=T('Bu sefer olmadı, yeniden dene. Hakkın düşmedi.','It didn’t work this time; try again. No credit used.'),H=window.ckHata;
  return H&&H.metin?H.metin(h,t):t;
}
/* Faz 5 C-2: devre dışı düğmenin görünür nedeni + aria-describedby (öteki kimlikler korunur) */
function dby(b,id,on){if(!b)return;var v=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});if(on)v.push(id);if(v.length)b.setAttribute('aria-describedby',v.join(' '));else b.removeAttribute('aria-describedby')}
function nedenP(id,sonra,metin,on){var e=document.getElementById(id);if(!e&&on&&sonra&&sonra.parentNode){e=document.createElement('p');e.id=id;e.className='ipucu st-neden';sonra.parentNode.insertBefore(e,sonra.nextSibling)}if(e){if(on)e.textContent=metin;e.hidden=!on}return e}
var MESGUL_NEDEN=T('Önceki istek sürüyor.','The previous request is still running.');
/* dtux3 (VE-1, UX-9): Kısalt, Uzat ve Ton kilidi; Kopyala ve Düzenle açık kalır. gun: bu tarayıcıda bugün (İstanbul günü) taslak üretilmedi
   (smc-son; düzenleme için o gün en az bir üretim gerekir) ya da sunucu bunu söyledi (yeni üretimde kalkar). sinir: bugünkü düzenleme hakkı
   doldu (gün dönene kadar). Neden çubuğun son satırında, çubukla aynı genişlikte görünür ve düğmelere aria-describedby ile bağlanır.
   Intl yoksa gün boş döner ve kilit uygulanmaz (LinkedIn aracındaki kuralın küçük eşi). */
function gunTR(){try{var p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});return p.year+'-'+p.month+'-'+p.day}catch(e){return ''}}
var KILIT_ID='ar-kilit-neden';
function kilitAl(){var b=gunTR();if(st.sinirGun&&st.sinirGun===b)return 'sinir';if(st.gunRed)return 'gun';if(b&&S.depo('smc-son')!==b)return 'gun';return null}
function kilitNeden(k){return k==='sinir'?S.SINIR:k==='gun'?GUN_NEDEN:''}
function kilitSatir(k){var a=$('#ar-arac'),p=document.getElementById(KILIT_ID);
  if(!p){if(!k||!a)return;p=el('p');p.id=KILIT_ID;p.appendChild(el('span'));a.appendChild(p)}
  p.hidden=!k;p.setAttribute('data-tur',k||'');p.firstChild.textContent=kilitNeden(k)}
/* araç düğmelerinin durumu tek yerde: istek sürerken (meşgul) ya da kilitliyken pasif; neden satırı ve aria-describedby; dönen değer kilit */
function aracYaz(){var a=$('#ar-arac');if(!a)return null;var m=st.mesgul,k=m?null:kilitAl(),mid='ar-mesgul-neden';
  nedenP(mid,a,MESGUL_NEDEN,m);kilitSatir(k);
  $$('#ar-arac [data-op]').forEach(function(b){if(m||k)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');dby(b,mid,m);dby(b,KILIT_ID,!!k);if(!m)b.removeAttribute('aria-busy')});
  a.setAttribute('aria-busy',m?'true':'false');
  var sm=a.querySelector('summary');if(sm){dby(sm,mid,m);dby(sm,KILIT_ID,!!k);if(m||k)sm.setAttribute('aria-disabled','true');else sm.removeAttribute('aria-disabled');if(!m)sm.removeAttribute('aria-busy')}
  var tm=$('#ar-tm');if(k&&tm&&tm.open)tm.open=false;
  duzenKilit();
  return k}
/* kilidi şimdi yeniden hesaplar (gün dönmüş, sınır kalkmış ya da neden değişmiş olabilir); neden değiştiyse bir kez duyurur. true = kilitli */
function kilitTazele(){var p=document.getElementById(KILIT_ID),o=p&&!p.hidden?p.getAttribute('data-tur'):'',k=aracYaz();
  if(k&&k!==o)S.durum(kilitNeden(k));return !!k}
function arMesgul(m,btn){st.mesgul=m;aracYaz();if(m&&btn)btn.setAttribute('aria-busy','true')}
function refine(op,ton,btn){
  if(st.mesgul||!aktif())return;
  /* sekme açıkken gün dönmüş olabilir (akşam üretip sabah aynı sekme): kilidi şimdi göster, nedeni bir kez duyur; istek gitmez */
  if(kilitTazele())return;
  if(st.duzen)duzenBitir();
  if(REELS&&op==='lengthen')return;
  var t=metin().trim(),s=soz().trim();
  if(!t){not(REELS?T('Ekran metni boş.','The on-screen text is empty.'):T('Düzenlenecek metin yok.','There’s no text to edit.'),'hata');return}
  if(!REELS&&uz(t)>IG_MAX){not(T('Metin 2.200 karakteri aşıyor; önce elle kısalt.','The text is over 2,200 characters; shorten it by hand first.'),'hata');return}
  if(REELS&&uz(t)>HOOK_MAX){not(T('Ekran metni 80 karakteri aşıyor; önce elle kısalt.','The on-screen text is over 80 characters; shorten it by hand first.'),'hata');return}
  if(REELS&&!s){not(T('Konuşma satırı boş.','The spoken line is empty.'),'hata');return}
  if(REELS&&uz(s)>SAY_MAX){not(T('Konuşma satırı 200 karakteri aşıyor; önce elle kısalt.','The spoken line is over 200 characters; shorten it by hand first.'),'hata');return}
  var q={anon:S.D.anon||'',op:op,kind:REELS?'reels':'caption',text:t,lang:S.dil()};
  if(REELS)q.say=s;else if(FORMAT[st.format])q.format=st.format;
  var a=aktif().angle;if(ACI[a])q.angle=a;if(op==='tone')q.tone=ton;
  if(!q.anon){try{q.anon=localStorage.getItem('smc-anon')||''}catch(e){}}
  /* dtux3 (VE-3): düzeltilen taslağın Geçmiş kimliği (yalnız pozitif tam sayıysa); yeni satır konusunu ondan alır */
  var tid=Number(st.tids[st.i]);if(tid>0&&Number.isSafeInteger(tid))q.draft_id=tid;
  sesEkle(q);
  /* sunucu refine toplamı 3.400 karakter (metin + konuşma + marka sesi); aşarsa istek atmadan söyle, hak düşmez */
  if(uz(t)+uz(q.say||'')+sesBoy(q.voice)>3400){not(T('Marka sesiyle birlikte metin çok uzun; biraz kısaltıp yeniden dene.','Together with your brand voice the text is too long; shorten it a little and try again.'),'hata');return}
  /* dtux3 (HI-7): ilerleme ve sonuç yalnız görünür #cubuk-not'ta (role=status) duyurulur; ikinci duyuru yok */
  /* hata2: sonuç isteğin başladığı taslağa (n) yazılır. Yeni üretim ya da Temizle st.rfI'yi boşaltır: geç yanıt bayattır, hiçbir şeye yazmaz;
     meşgul hâli eski istek dönene kadar kalır (ikinci istek onunla karışmasın) */
  var n=st.i;st.rfI=n;st.rfOp=op;st.oncekiId=null;
  arMesgul(true,btn);not(RMESAJ[op][0]);
  var tm=$('#ar-tm');if(tm)tm.open=false;
  S.refine(q).then(function(r){
    var bayat=st.rfI===null,eskiId=st.oncekiId,bas;st.rfI=null;st.oncekiId=null;arMesgul(false);
    if(bayat)return;
    bas=adOn(n);
    if(!r||!r.text||(REELS&&!r.say)){not(bas+refineHata({kod:'llm_fail'}),'hata');return}
    /* istek sürerken pano başarısız olup kutu açıldıysa önce kapanır: kutudaki metin Geri al'a gider, sonuç kutunun altında kalmaz */
    if(!bas&&st.duzen)duzenBitir(true);
    var x=st.ds[n];st.onceki[n]={text:x.text,say:x.say,flags:x.flags,tid:eskiId||st.tids[n]};
    x.text=r.text;if(REELS)x.say=r.say;x.flags=Array.isArray(r.flags)?r.flags:[];if(op==='tone')st.ton=ton;
    tonYaz();kalici(n);
    /* başka sekmedeyken (orada düzenleme açık olabilir) ekran, Geri al ve odak yerinde kalır; sonuç sekme adıyla söylenir */
    if(bas){not(bas+RMESAJ[op][1],'ok');return}
    st.acik=true;ciz();geriYaz();
    not(RMESAJ[op][1]+' '+T('İstersen geri alabilirsin.','You can undo it if you like.'),'ok');
    if(btn&&btn.focus)btn.focus();
  },function(h){h=h||{};
    /* dtux3 (UX-9): sınır gece yarısına kadar, "önce bugün üret" yeni üretime kadar kilitler; neden çubukta kalır, bir kez duyurulur */
    if(h.kod==='limit'&&h.scope!=='global')st.sinirGun=gunTR()||null;else if(h.kod==='bad_input'&&h.field==='anon'&&st.rfI!==null)st.gunRed=true;
    var bayat=st.rfI===null;st.rfI=null;st.oncekiId=null;arMesgul(false);if(bayat)return;var m=refineHata(h),k=kilitAl();
    if(k&&kilitNeden(k)===m){not('');S.durum(m)}else not(adOn(n)+m,h.kod==='limit'?'uyari':'hata')});
}

/* ---- geçmişten açılan taslak (platform instagram; ayrım meta.kind) ---- */
function taslakCevir(x){
  if(!x||x.platform!=='instagram'||typeof x.body!=='string')return null;
  var m=x.meta;if(typeof m==='string'){try{m=JSON.parse(m)}catch(e){m=null}}if(!m||typeof m!=='object')m={};
  var ang=typeof m.angle==='string'&&ACI[m.angle]?m.angle:'';
  if(REELS){
    if(m.kind!=='reels')return null;
    var i=x.body.indexOf('\n\n');
    return {angle:ang,text:i>=0?x.body.slice(0,i):x.body,say:i>=0?x.body.slice(i+2):'',flags:Array.isArray(m.flags)?m.flags:[]};
  }
  if(m.kind&&m.kind!=='caption')return null;
  return {angle:ang,text:x.body,format:FORMAT[m.format]?m.format:'',flags:Array.isArray(m.flags)?m.flags:[]};
}

function kur(){
  kartBas();
  var s=$('#sekmeler');
  s.addEventListener('keydown',function(e){var n=st.ds.length;if(!n)return;var i=st.i;
    if(e.key==='ArrowRight')i=(i+1)%n;else if(e.key==='ArrowLeft')i=(i-1+n)%n;else if(e.key==='Home')i=0;else if(e.key==='End')i=n-1;else return;
    e.preventDefault();sec(i,true)});
  $('#ar-kopya').addEventListener('click',function(){
    if(st.duzen)duzenBitir();var t=tamMetin(),b=this;
    S.kopyala(t,function(){S.olay('copy_ok');b.lastChild.textContent=T('Kopyalandı','Copied');
      not(REELS?T('Kopyalandı. Ekran metnini videoya ekle, konuşma satırını kendi sesinle söyle.','Copied. Add the on-screen text to your video and say the spoken line in your own voice.')
        :T('Kopyalandı. Instagram açıklamasına yapıştır, kendi sesinle bitir.','Copied. Paste it into your Instagram caption and finish it in your own voice.'),'ok');
      setTimeout(function(){b.lastChild.textContent=T('Kopyala','Copy')},2400)},
      function(){S.olay('copy_fb');duzenBasla();var ta=REELS?$('#ar-duzen-kanca'):$('#ar-duzen');ta.select();
        not(REELS?T('Otomatik kopyalanamadı. Metinler düzenleme kutularında; Ctrl+C / ⌘C ile kopyala.','Couldn’t copy automatically. The texts are in the edit boxes; copy them with Ctrl+C / ⌘C.')
          :T('Otomatik kopyalanamadı. Metin seçili; Ctrl+C / ⌘C ile kopyala.','Couldn’t copy automatically. The text is selected; copy it with Ctrl+C / ⌘C.'),'uyari')});
  });
  $('#ar-duzenle').addEventListener('click',function(){if(this.getAttribute('aria-disabled')==='true')return;if(st.duzen)duzenBitir();else duzenBasla()});
  var kutular=REELS?['#ar-duzen-kanca','#ar-duzen-soz']:['#ar-duzen'];
  kutular.forEach(function(sel){var ta=$(sel);if(!ta)return;
    ta.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();duzenBitir();$('#ar-duzenle').focus()}});
    ta.addEventListener('input',function(){var x=aktif();if(!x)return;
      if(sel==='#ar-duzen-soz')x.say=this.value;else x.text=this.value;
      if(REELS)reelsYaz();olcuYaz();if(bayrakTazele(x))bayrakYaz()});
  });
  $$('#ar-arac [data-op]').forEach(function(b){if(b.hasAttribute('data-ton'))return;b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')==='true')return;refine(b.getAttribute('data-op'),null,b)})});
  /* kit pasif düğmenin tıklamasını document yakalamasında durdurur. Ondan önce (window yakalaması) kilitli Kısalt/Uzat yeniden denetlenir:
     gece yarısı geçtiyse ve bugün üretim varsa kilit kalkar, tıklama işine devam eder; neden değiştiyse bir kez duyurulur. Meşgulken dokunulmaz */
  window.addEventListener('click',function(e){var b=e.target&&e.target.closest&&e.target.closest('#ar-arac [data-op]');
    if(b&&!b.hasAttribute('data-ton')&&!st.mesgul&&st.ds.length&&b.getAttribute('aria-disabled')==='true')kilitTazele()},true);
  $$('#ar-tm [data-ton]').forEach(function(b){b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')==='true')return;refine('tone',b.getAttribute('data-ton'),$('#ar-tm summary'))})});
  var tm=$('#ar-tm'),tms=$('summary',tm);
  /* istek sürerken ya da kilitliyken Ton menüsü açılmaz (summary kitin pasif düğme yakalamasında değil); gün dönmüşse kilit şimdi gelir,
     neden bir kez duyurulur */
  if(tms)tms.addEventListener('click',function(e){if(tm.open)return;if(st.mesgul||kilitTazele())e.preventDefault()});
  /* başka sekmede üretim (smc-son) ya da sekmeye dönüşte gün değişimi kilidi sessizce tazeler; bugünkü üretim sunucunun "önce bugün üret"
     kilidini de kaldırır. İstek sürerken düğmelere dokunulmaz (süren düğmenin aria-busy'si kalır) */
  window.addEventListener('storage',function(e){if(e.key!=='smc-son')return;if(e.newValue&&e.newValue===gunTR())st.gunRed=false;if(st.ds.length&&!st.mesgul)aracYaz()});
  d.addEventListener('visibilitychange',function(){if(!d.hidden&&st.ds.length&&!st.mesgul)aracYaz()});
  tm.addEventListener('keydown',function(e){if(e.key==='Escape'&&tm.open){e.preventDefault();tm.open=false;$('summary',tm).focus()}});
  d.addEventListener('click',function(e){if(tm.open&&!tm.contains(e.target))tm.open=false});
  $('#ar-geri').addEventListener('click',function(){if(this.getAttribute('aria-disabled')==='true')return;var i=st.i,o=st.onceki[i],x=st.ds[i];if(!o||!x)return;if(st.duzen)duzenBitir(true);
    x.text=o.text;x.say=o.say;x.flags=o.flags;st.tids[i]=o.tid;st.onceki[i]=null;
    sec(i,false);kalici(i);not(T('Geri alındı.','Undone.'),'ok');$('#ar-kopya').focus()});
  /* marka sesi kaydedilince karttaki ad güncellenir */
  d.addEventListener('change',function(e){if(e.target&&e.target.closest&&e.target.closest('#ses-form'))setTimeout(kartBas,0)});
  var dlg=$('#ses');if(dlg)dlg.addEventListener('close',kartBas);
}

S.kaydet({
  kind:REELS?'reels':'ig',yol:'/gen/instagram',ms:46000,sure:20,hedefMax:0,aktarim:[],
  /* Faz 13: Rakip Radarı "Benzerini oluştur" — yalnız IG açıklama aracında; IG reel bağlantısı → Reels açıklaması
     (radyoVer: kullanıcı biçimi değiştirdiyse dokunmaz), değilse varsayılan biçim kalır; Reels kanca aracında hiçbir şey yapmaz */
  benzerUygula:function(k){if(REELS||!k||!k.kaynak)return;var c=k.kaynak;
    if(c.kanal==='instagram'&&/\/reels?\//i.test(String(c.link||'')))radyoVer('format','reels')},
  sureMetin:['genelde 15–25 sn','usually 15–25 s'],
  hazirMetin:REELS?['3 kanca hazır.','3 hooks ready.']:['3 taslak hazır.','3 drafts ready.'],
  yuk:REELS
    ?[[0,'Konunu okuyoruz…','Reading your topic…'],[4,'Üç farklı açı seçiliyor…','Picking three different angles…'],[9,'Soru, iddia ve merak kancaları yazılıyor…','Writing question, claim and curiosity hooks…'],[18,'Ekran metni ve konuşma satırı sıkılaştırılıyor…','Tightening the on-screen text and spoken line…'],[32,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']]
    :[[0,'Konunu okuyoruz…','Reading your topic…'],[4,'Üç farklı açı seçiliyor…','Picking three different angles…'],[9,'Hikâye, liste ve görüş açıklamaları yazılıyor…','Writing story, list and opinion captions…'],[18,'Etiketler ve uzunluk kontrol ediliyor…','Checking hashtags and length…'],[32,'Biraz uzun sürdü; hâlâ yazıyoruz…','Taking a bit longer; still writing…']],
  goster:function(r,q,o){
    /* açık düzenleme yeni taslaklardan önce kapanır (eski metin yeni ilk taslağın üstüne yazılmaz) */
    if(st.duzen)duzenBitir(true);
    q=q||{};st.q=q;st.ton=q.tone||null;st.gunRed=false;
    st.ds=(r&&Array.isArray(r.drafts)?r.drafts:[]).slice(0,3).map(function(x){x=x||{};return {angle:typeof x.angle==='string'?x.angle:'',text:typeof x.text==='string'?x.text:'',say:typeof x.say==='string'?x.say:'',flags:Array.isArray(x.flags)?x.flags.slice(0,5):[]}});
    if(!REELS){var f=q.format||(r&&r.drafts&&r.drafts[0]&&r.drafts[0].format)||radyo('format')||'post';st.format=FORMAT[f]?f:'post'}
    st.i=0;st.acik=false;st.onceki=[];st.rfI=null;st.tids=[];st.oncekiId=null;st.kSay=st.ds.map(function(x){return x.say});
    medyaYaz();kartBas();sekmeYaz();ciz();geriYaz();tonYaz();not('');aracYaz();
  },
  /* sunucu sözleşmesi: caption → format (+cta), reels → video; style/goal/length bu uçta yok */
  govde:function(q){
    delete q.style;delete q.goal;delete q.length;
    if(REELS){q.kind='reels';delete q.format;delete q.cta;var v=radyo('video');if(VIDEO.indexOf(v)>=0)q.video=v;else delete q.video}
    else{q.kind='caption';delete q.video;var f=radyo('format');q.format=FORMAT[f]?f:'post';var c=radyo('cta');if(CTA.indexOf(c)>=0)q.cta=c;else delete q.cta}
    sesEkle(q);
  },
  /* marka sesi reddi (400 voice.*): hata kartı yerine ses satırında; hak düşmez */
  hataIsle:function(h){
    if(h&&h.kod==='bad_input'&&/^voice/.test(h.field||'')){
      S.goster(S.D.kartVar?'sonuc':'bos',false);S.durum('');
      try{if(window.SMCSes&&SMCSes.sunucuHata)SMCSes.sunucuHata()}catch(e){}
      return true;
    }
    return false;
  },
  taslakCevir:taslakCevir,
  /* araç seçimleri (IG biçim + CTA, Reels video türü) son kayda medya olarak girer (kabuk q'dan yalnız konu/sektör/ton saklar);
     geri yüklemede kullanıcı dokunmadıysa radyolar da üretimdeki seçime döner */
  sonAl:function(){var q=st.q||{};return REELS?{ar:{video:VIDEO.indexOf(q.video)>=0?q.video:''}}:{ar:{format:st.format,cta:CTA.indexOf(q.cta)>=0?q.cta:''}}},
  sonVer:function(m){var a=m&&m.ar;if(!a||typeof a!=='object')return;
    if(REELS)radyoVer('video',a.video);
    else{if(FORMAT[a.format]){st.format=a.format;medyaYaz();radyoVer('format',a.format)}radyoVer('cta',a.cta)}},
  temizle:function(){if(st.duzen)duzenBitir();st.ds=[];st.i=0;st.onceki=[];st.rfI=null;st.tids=[];st.oncekiId=null;st.kSay=[];geriYaz();duzenKilit();not('')},
  /* Planla: üretimde 3 kimlik sekmelerle aynı sırada; düzenleme isteğin başladığı sekmeye (st.rfI) yeni kimlik yazar, geri al eskisine döner;
     dönen değer hep açık sekmenin kimliğidir */
  taslakId:function(ids,tek){if(tek){var n=st.rfI;if(n!==null){st.oncekiId=st.tids[n]||null;st.tids[n]=ids[0]}}else{st.tids=ids.slice(0,3);st.oncekiId=null}return st.tids[st.i]},
  /* F18-5 hakem kanca varyantı: seçili taslağın ilk satırı (Reels'te ekran metni) değişir; geri al eski metne döner */
  kancaUygula:function(k){var x=aktif();if(!x||st.mesgul)return false;if(st.duzen)duzenBitir();
    var y=S.kancaDegis(x.text,k,REELS);if(y===x.text)return false;
    st.onceki[st.i]={text:x.text,say:x.say,flags:x.flags,tid:st.tids[st.i]};x.text=y;bayrakTazele(x);st.acik=true;ciz();geriYaz();kalici(st.i);
    not(T('Kanca değişti. İstersen geri alabilirsin.','Hook replaced. You can undo it.'),'ok');return true},
  basla:kur
});
})();
