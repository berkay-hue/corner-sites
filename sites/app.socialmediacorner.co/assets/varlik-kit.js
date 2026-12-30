/* varlik-kit.js?v=f10 — SMC Kütüphane K4: marka kiti istemcisi (window.smcKit).
   f10 (dalga1d): yalnız varlik.js sürümü (f2).
   f9 (kt2ux8 inceleme): yalnız seçici sürümü (kutuphane-secici.js f5).
   f8 (kt2ux8): yalnız seçici sürümü (kutuphane-secici.js f4).
   f6 (kt2ux4): #marka-kit gelişinde kaydırma ve odak sayfanındır (a.gelis; odak görünür özet satırında). logoEkle(id): güncel kit
   önbelleksiz okunur, yalnız logo_id eklenir; okunamazsa ya da kitte logo varsa yazılmaz, çift çağrı tek PUT. Kartta logoYok/logoKoy.
   Kütüphane boşken (a.kutBos) yuvada "Logo yükle" önce. Yuva zemini temadan bağımsız (--ana/--koyu). Seçiciye secili verilir.
   f4 (kabukek1): 2 renk varken "Kaldır" ikisini birden kaldırır (kural hiç ya da 2–5; tek renkli geçersiz kit kalmaz, "Renk ekle"
   de iki satır açar). O durumda Kaldır düğmeleri kural ipucunu (#vk-kit-renk-ip) aria-describedby ile okutur; yeni metin yok.
   f3 (ktux9 inceleme + son ?v artışı): 403 yinelemesi yalnız kullanıcının değiştirmediği logo alanında (seçtiği bayat logo yinelenmez:
   yuva boşalır, kart kirli, "Seçtiğin logo…" metni); Kaydet birincilliği a.acik() (kit <details> açık) ile; "Logo yükle" sırasında yuva
   aria-busy, başarı durum bölgesine "Kaydedilmemiş değişiklik var"; gizli logo girdisi aria-hidden; tazele(ids) kitle kesişmeyen ids içinde
   GET yapmaz; özet kirliyken vk-kit-ac__ipucu--kirli (dar ekranda renk noktaları gizlenir, rozet kırpılmaz); dönüşe birincil eklendi.
   f2 (ktux9): kartKur artık {kok, tazele(ids), idler()} döndürür. Özet satırı (a.ozet) durumu söyler: kurulu → 24 px logo + renk
   noktaları (SVG fill; satır içi stil yok) + "Logo · 3 renk · Sans"; kit yok → nötr "Ayarlanmadı"; kaydedilmemiş değişiklik → uyarı
   rozeti "Kaydedilmedi" (satır yüksekliği sabit). Kirliyken Kaydet data-birincil alır (tek amber, Yükle nötr) ve yanında "Kaydedilmemiş
   değişiklik var" yazar; a.kirliDegisti(v) sayfanın beforeunload uyarısını (ktux6 işleyicisi) ve birincil sırasını günceller. Kayıt
   başarısı kit toast'u ("Marka kiti kaydedildi."). İlk "Renk ekle" iki satır açar (kural: hiç ya da 2–5). Yuvada "Kütüphaneden seç"in
   yanında "Logo yükle" (smcVarlik.yukle(f,{logo:true}); dönen id yuvaya, kart kirli). Seçici o.korunan (a.korunan() + kit logoları) ve
   o.yukleAc (a.yukleAc) ile açılır; kutuphane-secici.js f2. tazele(ids): önbelleksiz GET; kart temizse kit yeniden çizilir, kirliyse
   kullanıcının değiştirmediği logo alanları sunucudan, ids içindeki seçilmiş logo boşalır (çöpe taşıma / geri al / kalıcı sil / boşalt
   sonrası). Kayıt 403 varlik + field logo_* (bayat id) dönerse kit bir kez tazelenir ve kayıt bir kez yinelenir (döngü yok).
   Sözleşme form-worker/src/varlik.js KIT_ROUTES: GET /app/marka-kit → {kit:null|{logo_id, logo_koyu_id, renkler, font_baslik, font_govde, updated_at}, fontlar};
   PUT /app/marka-kit TAM YAZIM (gönderilmeyen alan null / [] olur; putGovde her zaman beş alanı yollar); POST /app/marka-kit/sil {} → {silindi}.
   Bayrak kapalıysa 404, tablo/bağ yoksa 503: al() sessizce null döner, çağıranlar eski davranışta kalır (kit yok = K3 öncesi akış).
   Renk kuralı: [] ya da 2–5 #RRGGBB (sunucu büyük harfe çevirir; istemci de çevirir). Tekrar eden renk sunucuda geçerli olduğundan istemcide de geçerli
   (eski/API kaydındaki tekrarlı kit kartta açılıp başka alan değiştirilince kayıt engellenmez).
   kartKur(a): Kütüphane sayfasının üstündeki "Marka kiti / Brand kit" kartı (logo + koyu logo kütüphaneden, K3 kutuphane-secici.js ile;
   2–5 renk seçici + HEX alanı; başlık/gövde yazı tipi sans|serif; Kaydet / Kiti sil, onay satır içinde).
   tasiSorulsunMu: AI Video'daki eski yerel logoyu "Kütüphaneye taşı?" diye oturumda bir kez, toplam en çok TASI_MAX oturum sorar (gösterim sayacı
   localStorage smc-kit-tasi-sayi; görmezden gelinen öneri sonsuza dek dönmez); Hayır = localStorage smc-kit-tasi=hayir, bir daha sorulmaz.
   aiBagla(c): AI Video'da boş logo/renk ön doldurma + taşı kutusu (aivideo.js kitBagla yükler). Onaysız taşıma yok: taşıma yalnız kullanıcının bastığı düğmeyle. Sunucu hata metni ekrana çıkmaz (kod → metin).
   DOM yalnız createElement/textContent/setAttribute; satır içi stil yok. Saf işlevler Node testleri için module.exports ile dışa açılır. */
(function(kok){
'use strict';
var KIT_YOL='/app/marka-kit',TASI_ANAHTAR='smc-kit-tasi',TASI_OTURUM='smc-kit-tasi-soruldu',TASI_SAYI='smc-kit-tasi-sayi',TASI_MAX=3,RENK_MIN=2,RENK_MAX=5,FONTLAR=['sans','serif'];
var HEX_GIRDI=/^#?[0-9a-fA-F]{6}$/;
var HATA={
  tr:{renk_hex:'Renkleri #RRGGBB biçiminde yaz (ör. #FFB71B).',renk_sayi:'Renk eklemeyeceksen hepsini kaldır; ekleyeceksen en az 2, en çok 5 renk seç.',
    bad_input:'Bilgiler geçersiz; alanları kontrol edip yeniden dene.',
    varlik:'Seçtiğin logo kütüphanende bulunamadı; başka bir dosya seç.',varlik_tur:'Logo olarak yalnız görsel ya da logo dosyası seçilebilir.',
    email_unverified:'Kaydetmek için önce e-posta adresini doğrula.',not_ready:'Marka kiti şu an kullanılamıyor; biraz sonra yeniden dene.',
    network:'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',oturum:'Oturumun sona erdi; yeniden giriş yap.',
    genel:'Bir şeyler ters gitti; yeniden dene.',kaydedildi:'Marka kiti kaydedildi.',silindi:'Marka kiti silindi.',yok:'Silinecek marka kiti yok.'},
  en:{renk_hex:'Enter colors as #RRGGBB (e.g. #FFB71B).',renk_sayi:'Remove all colors, or choose at least 2 and at most 5.',
    bad_input:'Some details are invalid; check the fields and try again.',
    varlik:'The logo you picked isn’t in your library; choose another file.',varlik_tur:'Only an image or logo file can be used as a logo.',
    email_unverified:'Verify your email address before saving.',not_ready:'The brand kit isn’t available right now; try again shortly.',
    network:'Couldn’t connect. Check your internet and try again.',oturum:'Your session ended; sign in again.',
    genel:'Something went wrong; try again.',kaydedildi:'Brand kit saved.',silindi:'Brand kit deleted.',yok:'There is no brand kit to delete.'}
};

/* ---- saf işlevler (Node testleri) ---- */
function buyukHex(s){return s.replace(/[a-f]/g,function(c){return 'ABCDEF'.charAt('abcdef'.indexOf(c))})}
function kucukHex(s){return s.replace(/[A-F]/g,function(c){return 'abcdef'.charAt('ABCDEF'.indexOf(c))})}
/* '#abc123' | 'abc123' → '#ABC123'; geçersizse null */
function hexNorm(s){if(typeof s!=='string')return null;s=s.trim();if(!HEX_GIRDI.test(s))return null;return buyukHex(s.charAt(0)==='#'?s:'#'+s)}
function hexKucuk(s){var h=hexNorm(s);return h?kucukHex(h):null}
/* liste → {ok:true, renkler:[#RRGGBB]} | {ok:false, kod:'renk_hex'|'renk_sayi', sira} ([] geçerli: kitte renk yok; tekrar sunucudaki gibi geçerli) */
function renkDenetle(liste){
  if(!Array.isArray(liste))return {ok:false,kod:'renk_sayi',sira:-1};
  var r=[];
  for(var i=0;i<liste.length;i++){var h=hexNorm(liste[i]);if(!h)return {ok:false,kod:'renk_hex',sira:i};r.push(h)}
  if(r.length&&(r.length<RENK_MIN||r.length>RENK_MAX))return {ok:false,kod:'renk_sayi',sira:-1};
  return {ok:true,renkler:r};
}
function idNorm(v){var n=typeof v==='number'?v:(typeof v==='string'&&/^[1-9][0-9]{0,15}$/.test(v)?Number(v):NaN);return Number.isSafeInteger(n)&&n>0?n:null}
function fontNorm(v){return FONTLAR.indexOf(v)>=0?v:null}
/* sunucu yanıtındaki kit → güvenli kopya (güvenilmez sayılır); kit yoksa null */
function kitNorm(k){
  if(!k||typeof k!=='object')return null;
  var rl=Array.isArray(k.renkler)?k.renkler.map(hexNorm).filter(Boolean):[];
  return {logo_id:idNorm(k.logo_id),logo_koyu_id:idNorm(k.logo_koyu_id),renkler:rl.slice(0,RENK_MAX),font_baslik:fontNorm(k.font_baslik),font_govde:fontNorm(k.font_govde),updated_at:typeof k.updated_at==='string'?k.updated_at:null};
}
/* PUT gövdesi: TAM YAZIM. Mevcut kit + değişim birleşir, beş alan her zaman gider (eksik alan sunucuda silinirdi). */
function putGovde(kit,degisim){
  var b=kitNorm(kit),g=degisim&&typeof degisim==='object'?degisim:{},has=function(k){return Object.prototype.hasOwnProperty.call(g,k)};
  var o={logo_id:b?b.logo_id:null,logo_koyu_id:b?b.logo_koyu_id:null,renkler:b?b.renkler.slice():[],font_baslik:b?b.font_baslik:null,font_govde:b?b.font_govde:null};
  if(has('logo_id'))o.logo_id=idNorm(g.logo_id);
  if(has('logo_koyu_id'))o.logo_koyu_id=idNorm(g.logo_koyu_id);
  if(has('renkler'))o.renkler=Array.isArray(g.renkler)?g.renkler.map(hexNorm).filter(Boolean):[];
  if(has('font_baslik'))o.font_baslik=fontNorm(g.font_baslik);
  if(has('font_govde'))o.font_govde=fontNorm(g.font_govde);
  return o;
}
/* AI Video ön doldurma planı: yalnız BOŞ alanlar. d = {logoVar, renkDokunuldu, paletVarsayilan}.
   → {logo: id|0, renkler: ['#rrggbb' küçük harf, en çok 3]} (aivideo.js renkleri ^#[0-9a-f]{6}$ ister). Kit yoksa boş plan. */
function doldurPlan(kit,dr){
  var k=kitNorm(kit),p={logo:0,renkler:[]};dr=dr||{};if(!k)return p;
  if(!dr.logoVar&&k.logo_id)p.logo=k.logo_id;
  if(!dr.renkDokunuldu&&dr.paletVarsayilan!==false&&k.renkler.length>=RENK_MIN)p.renkler=k.renkler.slice(0,3).map(kucukHex);
  return p;
}
function depoOku(s,k){try{return s&&typeof s.getItem==='function'?s.getItem(k):null}catch(e){return null}}
function depoYaz(s,k,v){try{if(s&&typeof s.setItem==='function')s.setItem(k,v)}catch(e){}}
/* "Kütüphaneye taşı?" sorulsun mu: kütüphane açık (sunucu yanıt verdi) + yerel logo var + kitte logo yok + daha önce karar verilmemiş
   (localStorage hayir|tasindi) + bu oturumda henüz gösterilmemiş + toplam gösterim TASI_MAX'tan az (localStorage sayaç).
   depo/oturum okunamazsa sormaz (bayrak yazılamazsa her seferinde sorardı). */
function tasiSorulsunMu(a){
  a=a||{};if(a.kutAcik!==true||!a.yerelLogoVar)return false;
  var k=kitNorm(a.kit);if(k&&k.logo_id)return false;
  try{if(!a.depo||a.depo.getItem(TASI_ANAHTAR))return false;if(gosterimSayi(a.depo)>=TASI_MAX)return false;if(a.oturum&&a.oturum.getItem(TASI_OTURUM))return false}catch(e){return false}
  return true;
}
function gosterimSayi(depo){var n=parseInt(depoOku(depo,TASI_SAYI),10);return n>0&&n<1e6?n:0}
/* gösterildi: oturum bayrağı + kalıcı sayaç (görmezden gelinirse en çok TASI_MAX oturum) */
function tasiSoruldu(oturum,depo){depoYaz(oturum,TASI_OTURUM,'1');if(depo)depoYaz(depo,TASI_SAYI,String(gosterimSayi(depo)+1))}
/* karar: 'hayir' (bir daha sorma) | 'tasindi' */
function tasiKarar(depo,karar){if(karar==='hayir'||karar==='tasindi')depoYaz(depo,TASI_ANAHTAR,karar)}
function metin(kod,dil){var L=HATA[dil==='en'?'en':'tr'];return Object.prototype.hasOwnProperty.call(L,kod)?L[kod]:L.genel}
/* sunucu yanıtı → kullanıcı metni (sunucu metni asla gösterilmez) */
function hataMesaj(j,dil){
  if(!j||typeof j!=='object')return metin('genel',dil);
  if(j.kod)return metin(j.kod,dil);
  if(j._s===401)return metin('oturum',dil);
  if(j.error==='bad_input'&&j.field==='renkler')return metin('renk_sayi',dil);
  if(j.error==='email_unverified'||j.error==='varlik'||j.error==='varlik_tur'||j.error==='bad_input'||j.error==='not_ready'||j.error==='network')return metin(j.error,dil);
  if(j._s===503)return metin('not_ready',dil);
  return metin('genel',dil);
}

var V={HATA:HATA,FONTLAR:FONTLAR,RENK_MIN:RENK_MIN,RENK_MAX:RENK_MAX,TASI_ANAHTAR:TASI_ANAHTAR,TASI_OTURUM:TASI_OTURUM,TASI_SAYI:TASI_SAYI,TASI_MAX:TASI_MAX,
  hexNorm:hexNorm,hexKucuk:hexKucuk,renkDenetle:renkDenetle,kitNorm:kitNorm,putGovde:putGovde,doldurPlan:doldurPlan,
  tasiSorulsunMu:tasiSorulsunMu,tasiSoruldu:tasiSoruldu,tasiKarar:tasiKarar,metin:metin,hataMesaj:hataMesaj};
if(typeof module==='object'&&module.exports){module.exports=V}
if(!kok||!kok.document)return;
if(kok.smcKit&&kok.smcKit.kartKur)return;
var d=kok.document;

/* ---- ağ (varlik.js ile aynı oturum + API tabanı) ---- */
function apiTaban(){var m=d.querySelector('meta[name="api-base"]');return m?String(m.getAttribute('content')||'').replace(/\/+$/,''):''}
function tok(){var r=null;[function(){return kok.sessionStorage},function(){return kok.localStorage}].some(function(f){try{var v=f().getItem('smc-oturum'),t=v;if(v&&v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(e){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t)){r=t;return true}}catch(e){}return false});return r}
function basliklar(ek){var h=ek||{};var t=tok();if(t)h.Authorization='Bearer '+t;return h}
function jsonIstek(yol,yontem,govde){
  var API=apiTaban();if(!API)return Promise.resolve({error:'network',_s:0});
  var ac=typeof AbortController==='function'?new AbortController():null,zm=ac?setTimeout(function(){ac.abort()},15000):0;
  var o={method:yontem||'GET',headers:basliklar(govde?{'Content-Type':'application/json'}:{}),credentials:'omit',cache:'no-store'};
  if(govde)o.body=JSON.stringify(govde);if(ac)o.signal=ac.signal;
  return fetch(API+yol,o).then(function(r){
    return r.json().catch(function(){return {}}).then(function(j){j=j&&typeof j==='object'?j:{};j._s=r.status;if(!r.ok&&j.ok!==false)j.ok=false;return j});
  },function(){return {error:'network',_s:0}}).then(function(j){clearTimeout(zm);return j});
}
/* önbellek: {durum:'acik'|'kapali'|'hata', kit} — 'kapali' = 404/503 (bayrak kapalı ya da tablo yok) */
var onb=null,bekleyen=null;
function yukle(tazele){
  if(onb&&!tazele)return Promise.resolve(onb);
  if(bekleyen&&!tazele)return bekleyen;
  var p=jsonIstek(KIT_YOL,'GET').then(function(j){
    var r=j&&j.ok!==false&&j._s===200?{durum:'acik',kit:kitNorm(j.kit)}:{durum:j&&(j._s===404||j._s===503)?'kapali':'hata',kit:null};
    if(r.durum!=='hata')onb=r;else r._s=j&&j._s||0;
    return r;
  },function(){return {durum:'hata',kit:null}});
  bekleyen=p;p.then(function(){if(bekleyen===p)bekleyen=null});
  return p;
}
/* kit | null (kit yok, kapalı ya da hata: hepsinde eski davranış) */
function al(){return yukle(false).then(function(r){return r.kit})}
function kaydet(govde){
  return jsonIstek(KIT_YOL,'PUT',putGovde(null,govde)).then(function(j){
    if(j&&j.ok!==false&&j._s===200){var k=kitNorm(j.kit);onb={durum:'acik',kit:k};return {ok:true,kit:k}}
    return {ok:false,j:j||{}};
  });
}
/* okunamayan kitin hatası: bağlantı yoksa internet metni, sunucu hatasıysa genel metin */
function okuHata(g){return g&&g.durum==='kapali'?{error:'not_ready',_s:503}:g&&g._s?{_s:g._s}:{error:'network',_s:0}}
/* kt2ux4: yüklenen tek logo kite eklenir. Güncel kit önbelleksiz okunur; okunamazsa YAZILMAZ, kitte logo varsa ezilmez ({dolu}).
   Yalnız logo_id değişir, öteki dört alan okunan değerle gider. Aynı anda ikinci çağrı ilkinin sonucunu alır (tek PUT) */
var ekleSuren=null;
function logoEkle(id){
  id=idNorm(id);if(!id)return Promise.resolve({ok:false,j:{error:'bad_input',_s:400}});
  if(ekleSuren)return ekleSuren;
  var p=yukle(true).then(function(g){
    if(!g||g.durum!=='acik')return {ok:false,j:okuHata(g)};
    if(g.kit&&g.kit.logo_id)return idNorm(g.kit.logo_id)===id?{ok:true,kit:g.kit}:{ok:false,dolu:true,kit:g.kit};
    return kaydet(putGovde(g.kit,{logo_id:id}));
  }).then(null,function(){return {ok:false,j:{error:'network',_s:0}}});
  ekleSuren=p;p.then(function(){ekleSuren=null});
  return p;
}
function sil(){
  return jsonIstek(KIT_YOL+'/sil','POST',{}).then(function(j){
    if(j&&j.ok!==false&&j._s===200){onb={durum:'acik',kit:null};return {ok:true,silindi:j.silindi===true}}
    return {ok:false,j:j||{}};
  });
}
/* kütüphanedeki varlığın kendisi → Blob (AI Video logosu için; CSP connect-src blob: içermediğinden blob: URL'si fetch edilmez) */
function varlikBlob(id){
  id=idNorm(id);var API=apiTaban();if(!id||!API)return Promise.reject(new Error('id'));
  return fetch(API+'/app/varlik/'+id,{headers:basliklar({}),credentials:'omit',cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('durum');return r.blob()});
}

/* ---- Kütüphane sayfası kartı ---- */
var NS='http://www.w3.org/2000/svg';
var IK={kapat:'M6 6l12 12M18 6 6 18',arama:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2',tekrar:'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
  marka:'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01',resim:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01'};
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function ikon(ad){var s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');s.setAttribute('class','ikon');var p=d.createElementNS(NS,'path');p.setAttribute('d',IK[ad]||'');s.appendChild(p);return s}
function varlikAl(){var X=kok.smcVarlik;return X&&typeof X.blobUrl==='function'?Promise.resolve(X):Promise.reject(new Error('module_load'))}
function seciciAl(){
  var M=kok.ckModul&&kok.ckModul['kutuphane-secici'];if(M)return Promise.resolve(M);
  var Y=kok.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
  return Promise.resolve().then(function(){return Y('kutuphane-secici.js','f5')}).then(function(){var M2=kok.ckModul&&kok.ckModul['kutuphane-secici'];if(!M2)throw new Error('module_load');return M2});
}
/* a = {ORNEK, bildir(m,tur), genelHata(j), ornekMi(), ozet (özet satırının durum kabı), kirliDegisti(v), kitDegisti(), korunan() → id[],
   yukleAc(), listeTazele()} → {kok: section#marka-kit (gizli başlar; kit 404/503 ise gizli kalır), tazele(ids), idler()} */
function kartKur(a){
  a=a||{};var EN=d.documentElement.getAttribute('lang')==='en',DIL=EN?'en':'tr',L=function(t,e){return EN?e:t};
  var bildir=typeof a.bildir==='function'?a.bildir:function(){};
  var kart=el('section','vk-kit',null,{id:'marka-kit','aria-labelledby':'vk-kit-h'});kart.hidden=true;
  var bas=el('h2','vk-h2',L('Marka kiti','Brand kit'),{id:'vk-kit-h'});
  /* ktux9 (OZ-9.4): bayrağı açık stüdyo araçları adıyla */
  var giris=el('p','ince vk-kit-giris',L('Logonu, renklerini ve yazı tiplerini bir kez seç; AI Video, Görsel ve Kısa video boş alanları bunlarla doldurur.',
    'Pick your logo, colors and fonts once; AI Video, Images and Short video fill empty fields with them.'));
  var S={kit:null,logo_id:null,logo_koyu_id:null,renkler:[],mesgul:false},secici=null,degisti={logo_id:false,logo_koyu_id:false};
  var LOGO_KABUL='image/png,image/jpeg,image/webp,image/svg+xml,.svg';
  /* seçici kapanınca bırakmayacağı küçük resimler: sayfanın ızgarası + kit logoları (ktux9, YENİ-1) */
  function korunan(){var l=typeof a.korunan==='function'?a.korunan()||[]:[];return l.concat([S.logo_id,S.logo_koyu_id,S.kit&&S.kit.logo_id,S.kit&&S.kit.logo_koyu_id].filter(Boolean).map(String))}

  /* logo yuvaları */
  function yuva(alan,baslik,ip){
    var y=el('div','vk-kit-yuva '+(alan==='logo_koyu_id'?'vk-kit-yuva--koyu':'vk-kit-yuva--ana')),hid='vk-kit-'+alan;
    var on=el('div','vk-kit-onizle'),img=el('img','vk-kit-img',null,{alt:''}),bos=el('span','vk-kit-bos',L('Seçilmedi','Not selected'));img.hidden=true;
    on.appendChild(img);on.appendChild(bos);
    var gv=el('div','vk-kit-yuva-g');
    var b=el('p','vk-kit-etiket',baslik,{id:hid});
    var ipu=el('p','ince',ip);
    var eylem=el('div','vk-eylem vk-kit-yuva__eylem');
    var sec=el('button','btn btn-cizgi btn-kucuk',L('Kütüphaneden seç','Choose from library'),{type:'button','aria-describedby':hid});
    /* ktux9 (OZ-2b): logo dosyası kütüphanede yoksa yuvadan doğrudan yüklenir (tür logo; dönen id yuvaya, kart kirli) */
    var yukB=el('button','btn btn-cizgi btn-kucuk',L('Logo yükle','Upload logo'),{type:'button','aria-describedby':hid});
    var dosya=el('input','ck-gizli',null,{type:'file',accept:LOGO_KABUL,tabindex:'-1','aria-hidden':'true'});
    var kal=el('button','btn btn-cizgi btn-kucuk',L('Kaldır','Remove'),{type:'button','aria-describedby':hid});
    eylem.appendChild(sec);eylem.appendChild(yukB);eylem.appendChild(kal);eylem.appendChild(dosya);gv.appendChild(b);gv.appendChild(ipu);gv.appendChild(eylem);y.appendChild(on);y.appendChild(gv);
    var sira=0,yukleniyor=false;
    function goster(){
      var id=S[alan],bu=++sira;kal.hidden=!id;bos.hidden=!!id;img.hidden=true;img.removeAttribute('src');if(!id)return;
      varlikAl().then(function(X){return X.blobUrl(id,true).then(null,function(){return X.blobUrl(id,false)})}).then(function(u){
        if(bu!==sira||typeof u!=='string'||u.indexOf('blob:')!==0)return;img.src=u;img.hidden=false;bos.hidden=true;
      },function(){if(bu===sira){bos.hidden=false;bos.textContent=L('Önizleme yüklenemedi','Preview unavailable')}});
      bos.textContent=L('Seçilmedi','Not selected');
    }
    sec.addEventListener('click',function(){
      if(S.mesgul||yukleniyor)return;if(a.ORNEK){if(a.ornekMi)a.ornekMi();return}
      seciciAl().then(function(M){
        if(!secici)secici=M.kur({T:L,el:el,d:d,EN:EN,varlikAl:varlikAl,ikon:ikon,dugme:function(cls,ik,txt,aria){var x=el('button','btn '+cls);x.type='button';if(ik)x.appendChild(ikon(ik));if(txt)x.appendChild(el('span',null,txt));if(aria)x.setAttribute('aria-label',aria);return x}});
        secici.ac({tur:'logo',secili:S[alan],acan:sec,korunan:korunan(),yukleAc:typeof a.yukleAc==='function'?a.yukleAc:null},function(r){var id=idNorm(r&&r.id);if(!id)return;S[alan]=id;degisti[alan]=true;goster();kirli(true)});
      },function(){bildir(metin('genel',DIL),'hata')});
    });
    yukB.addEventListener('click',function(){if(S.mesgul||yukleniyor)return;if(a.ORNEK){if(a.ornekMi)a.ornekMi();return}dosya.click()});
    dosya.addEventListener('change',function(){
      var f=dosya.files&&dosya.files[0];dosya.value='';if(!f||yukleniyor)return;
      yukleniyor=true;y.setAttribute('aria-busy','true');yukB.setAttribute('aria-busy','true');yukB.setAttribute('aria-disabled','true');
      ++sira;img.hidden=true;bos.hidden=false;bos.textContent=L('Yükleniyor…','Uploading…');
      var X=null;
      varlikAl().then(function(V0){
        X=V0;var t=typeof X.turBul==='function'?X.turBul(f.type,f.name,true):{tur:'logo'};
        if(!t||t.tur!=='logo')return {ok:false,hata:{_s:415,error:'mime'}};
        return X.yukle(f,{logo:true});
      }).then(function(r){
        var id=r&&r.ok?idNorm(r.id):null;
        if(!id){var m=X&&typeof X.hataMesaj==='function'?X.hataMesaj(r&&r.hata||{},DIL):metin('genel',DIL);bildir(m,'hata');durum.textContent=m;return}
        S[alan]=id;degisti[alan]=true;kirli(true);durum.textContent=kirliNot.textContent;
        if(typeof a.listeTazele==='function')a.listeTazele();
      },function(){var m=metin('genel',DIL);bildir(m,'hata');durum.textContent=m}).then(function(){
        yukleniyor=false;y.removeAttribute('aria-busy');yukB.removeAttribute('aria-busy');yukB.removeAttribute('aria-disabled');goster();
        var ae=d.activeElement;if(!ae||ae===d.body||ae===dosya)yukB.focus();
      });
    });
    kal.addEventListener('click',function(){if(S.mesgul||yukleniyor)return;S[alan]=null;degisti[alan]=true;goster();kirli(true);(sec.hidden?yukB:sec).focus()});
    /* kt2ux4: kütüphane boşken seçilecek dosya yok — "Kütüphaneden seç" gizli, "Logo yükle" ilk düğme; ilk dosyadan sonra eski sıra */
    function bosGuncelle(){var b=!a.ORNEK&&typeof a.kutBos==='function'&&!!a.kutBos();if(sec.hidden===b)return;if(b&&d.activeElement===sec)yukB.focus();sec.hidden=b}
    bosGuncelle();
    return {kok:y,goster:goster,bosGuncelle:bosGuncelle};
  }
  var yA=yuva('logo_id',L('Ana logo','Primary logo'),L('Açık zeminde kullanılır.','Used on light backgrounds.'));
  var yK=yuva('logo_koyu_id',L('Koyu zemin logosu (isteğe bağlı)','Dark background logo (optional)'),L('Koyu zeminde ana logonun yerine geçer.','Replaces the primary logo on dark backgrounds.'));
  var logolar=el('div','vk-kit-logolar');logolar.appendChild(yA.kok);logolar.appendChild(yK.kok);

  /* renkler */
  var rf=el('fieldset','vk-kit-renkler'),rl=el('legend','vk-kit-etiket',L('Marka renkleri','Brand colors'));rf.appendChild(rl);
  rf.appendChild(el('p','ince',L('Ya hiç renk ya da 2–5 renk. HEX biçimi: #FFB71B.','Either no colors or 2–5 colors. HEX format: #FFB71B.'),{id:'vk-kit-renk-ip'}));
  var liste=el('ul','vk-kit-renk-liste');rf.appendChild(liste);
  var renkHata=el('p','not not-hata vk-kit-hata',null,{id:'vk-kit-renk-hata'});renkHata.hidden=true;rf.appendChild(renkHata);
  var ekleB=el('button','btn btn-cizgi btn-kucuk',L('Renk ekle','Add color'),{type:'button'});rf.appendChild(ekleB);
  var satirlar=[];
  function sira(){var ikisi=satirlar.length<=RENK_MIN;satirlar.forEach(function(s,i){var n=i+1;s.renk.setAttribute('aria-label',L(n+'. renk seçici','Color '+n+' picker'));s.hex.setAttribute('aria-label',L(n+'. renk HEX kodu','Color '+n+' HEX code'));s.kal.setAttribute('aria-label',L(n+'. rengi kaldır','Remove color '+n));
    if(ikisi)s.kal.setAttribute('aria-describedby','vk-kit-renk-ip');else s.kal.removeAttribute('aria-describedby')});ekleB.hidden=satirlar.length>=RENK_MAX}
  function renkSatir(deger){
    var h=hexNorm(deger)||'#FFB71B',li=el('li','vk-kit-renk');
    var r=el('input','vk-kit-renk-sec',null,{type:'color'});r.value=kucukHex(h);
    var x=el('input','kutu vk-kit-hex',null,{type:'text',maxlength:'7',autocomplete:'off',spellcheck:'false',inputmode:'text','aria-describedby':'vk-kit-renk-ip'});x.value=h;
    var k=el('button','btn btn-cizgi btn-kucuk',L('Kaldır','Remove'),{type:'button'});
    li.appendChild(r);li.appendChild(x);li.appendChild(k);
    var s={li:li,renk:r,hex:x,kal:k};
    r.addEventListener('input',function(){x.value=hexNorm(r.value)||x.value;hataTemizle();kirli(true)});
    x.addEventListener('input',function(){var n=hexNorm(x.value);if(n)r.value=kucukHex(n);hataTemizle();kirli(true)});
    x.addEventListener('blur',function(){var n=hexNorm(x.value);if(n)x.value=n});
    /* kabukek1: en az sayıdayken (2) kaldırmak hepsini kaldırır: kit "hiç renk" olur, kayıt kural hatasına düşmez; odak "Renk ekle"ye */
    k.addEventListener('click',function(){var i=satirlar.indexOf(s);if(i<0)return;
      var hepsi=satirlar.length<=RENK_MIN;if(hepsi){satirlar.forEach(function(o){o.li.remove()});satirlar=[]}else{satirlar.splice(i,1);li.remove()}
      sira();hataTemizle();kirli(true);var o=satirlar[Math.min(i,satirlar.length-1)];(o?o.hex:ekleB).focus();
      /* inceleme 4: iki satır birden gidince durum bölgesi var olan "Kaydedilmemiş değişiklik var" cümlesini duyurur (logo yüklemedeki gibi) */
      if(hepsi)durum.textContent=kirliNot.textContent});
    satirlar.push(s);liste.appendChild(li);sira();return s;
  }
  /* ktux9 (UX-8): kural "hiç ya da 2–5 renk"; ilk tıkta iki satır açılır, form geçersiz (tek renk) duruma düşmez */
  ekleB.addEventListener('click',function(){if(satirlar.length>=RENK_MAX)return;var s;if(!satirlar.length){s=renkSatir('#FFB71B');renkSatir('#1B1F24')}else s=renkSatir('#1B1F24');hataTemizle();kirli(true);s.hex.focus()});
  function hataTemizle(){renkHata.hidden=true;renkHata.textContent='';satirlar.forEach(function(s){s.hex.removeAttribute('aria-invalid');s.hex.removeAttribute('aria-errormessage')})}
  function renkOku(){return satirlar.map(function(s){return s.hex.value})}

  /* yazı tipleri */
  var fz=el('div','vk-kit-fontlar');
  function fontSec(id,etiket){
    var k=el('div','alan-k'),s=el('select','kutu',null,{id:id});
    [['',L('Seçilmedi','Not set')],['sans',L('Sans serif (yalın)','Sans serif')],['serif',L('Serif (tırnaklı)','Serif')]].forEach(function(o){var op=el('option',null,o[1]);op.value=o[0];s.appendChild(op)});
    k.appendChild(el('label','etiket',etiket,{'for':id}));k.appendChild(s);fz.appendChild(k);
    s.addEventListener('change',function(){kirli(true)});return s;
  }
  var fB=fontSec('vk-kit-fb',L('Başlık yazı tipi','Heading font')),fG=fontSec('vk-kit-fg',L('Gövde yazı tipi','Body font'));

  /* eylemler + satır içi silme onayı (confirm() yok). ktux9 (UX-8): kirliyken Kaydet sayfanın tek birincili (data-birincil) ve
     yanında "Kaydedilmemiş değişiklik var"; temizken Kaydet nötr (btn-ana, işaretsiz) */
  var eylem=el('div','vk-eylem vk-kit-eylem');
  var kaydetB=el('button','btn btn-ana',L('Kaydet','Save'),{type:'button'});
  var kirliNot=el('p','ince vk-kit-kirli',L('Kaydedilmemiş değişiklik var','You have unsaved changes'));kirliNot.hidden=true;
  var silB=el('button','btn btn-cizgi vk-kit-sil',L('Kiti sil','Delete kit'),{type:'button'});
  eylem.appendChild(kaydetB);eylem.appendChild(kirliNot);eylem.appendChild(silB);
  var onay=el('div','vk-kit-onay',null,{role:'group','aria-labelledby':'vk-kit-onay-m'});onay.hidden=true;
  var onayM=el('p',null,L('Marka kiti silinsin mi? Kütüphanedeki dosyaların silinmez.','Delete the brand kit? Files in your library are kept.'),{id:'vk-kit-onay-m'});
  var evet=el('button','btn btn-tehlike btn-kucuk',L('Evet, sil','Yes, delete'),{type:'button'}),vaz=el('button','btn btn-cizgi btn-kucuk',L('Vazgeç','Cancel'),{type:'button'});
  onay.appendChild(onayM);onay.appendChild(evet);onay.appendChild(vaz);
  var durum=el('p','sr',null,{role:'status','aria-live':'polite'});
  [bas,giris,logolar,rf,fz,eylem,onay,durum].forEach(function(x){kart.appendChild(x)});

  /* ktux9 (OZ-4, UX-8): özet satırı durumu söyler — kurulu: 24 px logo + renk noktaları + "Logo · 3 renk · Sans"; kit yok: nötr
     "Ayarlanmadı"; kaydedilmemiş değişiklik: uyarı "Kaydedilmedi". Öğeler en çok 24 px, satır yüksekliği sabit (CLS yok) */
  var ozet=a.ozet&&a.ozet.nodeType===1?a.ozet:null,ozSira=0;
  function ozetCiz(){
    if(!ozet)return;var k=S.kit,kr=kart.hasAttribute('data-kirli'),bu=++ozSira,parca=[];
    ozet.textContent='';ozet.classList.toggle('vk-kit-ac__ipucu--kirli',kr);
    var logo=k&&(k.logo_id||k.logo_koyu_id);
    if(logo){
      var im=el('img','vk-kit-ac__logo',null,{alt:'',width:'24',height:'24',decoding:'async'});ozet.appendChild(im);
      varlikAl().then(function(X){return X.blobUrl(logo,true)}).then(function(u){if(bu===ozSira&&typeof u==='string'&&u.indexOf('blob:')===0)im.src=u},function(){if(bu===ozSira)im.remove()});
      parca.push('Logo');
    }
    var n=k?k.renkler.length:0;
    if(n){
      var sv=d.createElementNS(NS,'svg');sv.setAttribute('class','vk-kit-ac__renk');sv.setAttribute('viewBox','0 0 '+(n*14-2)+' 12');sv.setAttribute('width',String(n*14-2));sv.setAttribute('height','12');sv.setAttribute('aria-hidden','true');sv.setAttribute('focusable','false');
      k.renkler.forEach(function(h,i){var c=d.createElementNS(NS,'circle');c.setAttribute('cx',String(6+i*14));c.setAttribute('cy','6');c.setAttribute('r','5.5');c.setAttribute('fill',h);sv.appendChild(c)});
      ozet.appendChild(sv);parca.push(L(n+' renk',n===1?'1 color':n+' colors'));
    }
    var f=k&&(k.font_baslik||k.font_govde);if(f)parca.push(f==='serif'?'Serif':'Sans');
    if(parca.length)ozet.appendChild(el('span','vk-kit-ac__metin',parca.join(' · ')));
    else if(!kr)ozet.appendChild(el('span','ck-rozet',L('Ayarlanmadı','Not set')));
    if(kr)ozet.appendChild(el('span','ck-rozet ck-rozet--uyari',L('Kaydedilmedi','Not saved')));
  }
  /* inceleme (5): kirli Kaydet yalnız kit alanı açıkken birincil (a.acik: sayfanın details öğesi); kapalıyken sayfanın sırası geçerli */
  function birincilYaz(){var v=kart.hasAttribute('data-kirli')&&(typeof a.acik!=='function'||!!a.acik());if(v)kaydetB.setAttribute('data-birincil','');else kaydetB.removeAttribute('data-birincil')}
  function kitBildir(){if(typeof a.kitDegisti==='function')a.kitDegisti()}
  function kirli(v){
    v=!!v;var once=kart.hasAttribute('data-kirli');kart.toggleAttribute('data-kirli',v);kirliNot.hidden=!v;
    birincilYaz();
    if(once===v)return;
    ozetCiz();
    if(typeof a.kirliDegisti==='function')a.kirliDegisti(v);
    if(typeof kok.smcBirincil==='function')kok.smcBirincil();
  }
  function cizKit(k){
    S.kit=k;S.logo_id=k?k.logo_id:null;S.logo_koyu_id=k?k.logo_koyu_id:null;degisti.logo_id=false;degisti.logo_koyu_id=false;
    satirlar.slice().forEach(function(s){s.li.remove()});satirlar=[];(k?k.renkler:[]).forEach(renkSatir);sira();hataTemizle();
    fB.value=k&&k.font_baslik||'';fG.value=k&&k.font_govde||'';
    silB.hidden=!k;onay.hidden=true;yA.goster();yK.goster();kirli(false);ozetCiz();kitBildir();
  }
  function mesgul(v){S.mesgul=v;[kaydetB,silB,evet,ekleB].forEach(function(b){b.toggleAttribute('aria-busy',v);if(v)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')})}
  function hataGoster(j){if(j&&(j._s===401||(j._s===403&&j.error!=='varlik'&&j.error!=='email_unverified'))&&a.genelHata){a.genelHata(j);return}var m=hataMesaj(j,DIL);bildir(m,'hata');durum.textContent=m}
  function basari(m){var CK=kok.ck;if(CK&&typeof CK.toast==='function')CK.toast({metin:m,tur:'basari'});else{bildir(m,'ok');durum.textContent=m}}
  /* ktux9 (VE-3d): bayat logo kimliği (başka sekmede çöpe taşınmış) 403 varlik + field logo_* döner → kit bir kez önbelleksiz tazelenir,
     kullanıcının değiştirmediği logo alanı sunucudakini alır, reddedilen seçim boşalır, kayıt BİR KEZ yinelenir (ikinci ret metinle biter) */
  function kaydetCalis(yineledi){
    var r=renkDenetle(renkOku());
    if(!r.ok){
      var m=metin(r.kod,DIL);renkHata.textContent=m;renkHata.hidden=false;
      var hs=satirlar[r.sira>=0?r.sira:0];if(hs){hs.hex.setAttribute('aria-invalid','true');hs.hex.setAttribute('aria-errormessage','vk-kit-renk-hata');hs.hex.focus()}else ekleB.focus();
      durum.textContent=m;return;
    }
    mesgul(true);
    kaydet({logo_id:S.logo_id,logo_koyu_id:S.logo_koyu_id,renkler:r.renkler,font_baslik:fB.value||null,font_govde:fG.value||null}).then(function(x){
      if(!x.ok){
        var j=x.j||{};
        /* inceleme (3): kullanıcı o alanı bu oturumda seçtiyse yinelenmez — yuva boşalır, kart kirli kalır, metin seçmesini ister */
        if(!yineledi&&j._s===403&&j.error==='varlik'&&(j.field==='logo_id'||j.field==='logo_koyu_id')&&degisti[j.field]){
          S[j.field]=null;(j.field==='logo_id'?yA:yK).goster();mesgul(false);hataGoster(j);return;
        }
        if(!yineledi&&j._s===403&&j.error==='varlik'&&(j.field==='logo_id'||j.field==='logo_koyu_id')){
          yukle(true).then(function(g){
            if(!g||g.durum!=='acik'){mesgul(false);hataGoster(j);return}
            var k=g.kit;S.kit=k;
            ['logo_id','logo_koyu_id'].forEach(function(f){if(!degisti[f])S[f]=k?k[f]:null});
            yA.goster();yK.goster();mesgul(false);kaydetCalis(true);
          },function(){mesgul(false);hataGoster(j)});
          return;
        }
        mesgul(false);hataGoster(j);return;
      }
      mesgul(false);cizKit(x.kit);basari(metin('kaydedildi',DIL));
    },function(){mesgul(false);hataGoster({error:'network',_s:0})});
  }
  kaydetB.addEventListener('click',function(){
    if(S.mesgul)return;if(a.ORNEK){if(a.ornekMi)a.ornekMi();return}
    kaydetCalis(false);
  });
  silB.addEventListener('click',function(){if(S.mesgul)return;if(a.ORNEK){if(a.ornekMi)a.ornekMi();return}onay.hidden=false;vaz.focus()});
  vaz.addEventListener('click',function(){onay.hidden=true;silB.focus()});
  evet.addEventListener('click',function(){
    if(S.mesgul)return;mesgul(true);
    sil().then(function(x){
      mesgul(false);
      if(!x.ok){hataGoster(x.j);return}
      var m=metin(x.silindi?'silindi':'yok',DIL);cizKit(null);bildir(m,'ok');durum.textContent=m;kaydetB.focus();
    },function(){mesgul(false);hataGoster({error:'network',_s:0})});
  });

  /* ktux9 (VE-3a): çöpe taşıma / geri al / kalıcı sil / boşaltma sonrası sayfa çağırır. Önbelleksiz GET; kart temizse kit yeniden çizilir
     (çöpteki logo "Seçilmedi", geri alınınca döner), kirliyse yalnız logo alanları: değiştirilmeyen sunucudan, ids içindeki seçim boşalır */
  function tazele(ids){
    if(a.ORNEK||S.mesgul)return Promise.resolve();
    var bir=(Array.isArray(ids)?ids:[]).map(idNorm).filter(Boolean);
    /* inceleme (8): ids verilip hiçbiri kitte (kayıtlı ya da seçili) değilse GET yok; ids verilmeyen çağrı (geri al, çöp) koşulsuz */
    if(Array.isArray(ids)&&!bir.some(function(id){var k=S.kit;return id===S.logo_id||id===S.logo_koyu_id||!!k&&(id===k.logo_id||id===k.logo_koyu_id)}))return Promise.resolve();
    return yukle(true).then(function(r){
      if(!r||r.durum!=='acik'||kart.hidden||S.mesgul)return;
      uygula(r.kit,bir);
    },function(){});
  }
  /* sunucudan gelen kit karta işlenir: temizse yeniden çizilir, kaydedilmemiş düzenleme varsa yalnız dokunulmamış logo alanları güncellenir */
  function uygula(k,bir){
    if(!kart.hasAttribute('data-kirli')){cizKit(k);return}
    S.kit=k;
    ['logo_id','logo_koyu_id'].forEach(function(f){if(!degisti[f])S[f]=k?k[f]:null;else if(bir.indexOf(S[f])>=0)S[f]=null});
    yA.goster();yK.goster();ozetCiz();kitBildir();
  }
  /* kt2ux4: kitte ana logo yok mu? Kit durumu bilinmiyorsa (kart henüz gizli) ya da yuvada kaydedilmemiş seçim varsa false */
  function logoYok(){return !a.ORNEK&&!kart.hidden&&!S.logo_id&&!(S.kit&&S.kit.logo_id)}
  /* kt2ux4: tek logo kite. Kart meşgulse (kullanıcı kaydediyor) sıra beklenir; kaydedilmemiş renk ve yazı tipleri olduğu gibi kalır.
     Sonuç: {ok} | {ok:false,dolu} | {ok:false,m} — m boşsa genel hata sayfası konuştu */
  function logoKoy(id){
    if(S.mesgul)return new Promise(function(c){setTimeout(c,250)}).then(function(){return logoKoy(id)});
    mesgul(true);
    return logoEkle(id).then(function(r){
      mesgul(false);
      if(r.ok||r.dolu){if(!S.logo_id)degisti.logo_id=false;uygula(r.kit,[]);return r}
      var j=r.j||{};
      if((j._s===401||(j._s===403&&j.error!=='varlik'&&j.error!=='email_unverified'))&&a.genelHata){a.genelHata(j);return {ok:false,m:''}}
      return {ok:false,m:hataMesaj(j,DIL)};
    });
  }
  /* kayıtlı kitteki logo kimlikleri (kart rozeti ve çöp bildirimi için; kaydedilmemiş seçim sayılmaz) */
  function idler(){var k=S.kit;return k?[k.logo_id,k.logo_koyu_id].filter(Boolean).map(String):[]}

  /* ilk yükleme: kapalı (404/503) → kart gizli kalır; hata → kart gizli, sayfa çalışmaya devam eder */
  (a.ORNEK?Promise.resolve({durum:'acik',kit:null}):yukle(false)).then(function(r){
    if(r.durum!=='acik')return;
    cizKit(r.kit);kart.hidden=false;
    /* kt2ux4: #marka-kit gelişi — kart kurulduktan sonra sayfa bir kez kaydırır, odak görünür özet satırına gider */
    if(typeof a.gelis==='function')a.gelis();
  });
  return {kok:kart,tazele:tazele,idler:idler,birincil:birincilYaz,logoYok:logoYok,logoKoy:logoKoy,
    bosGuncelle:function(){yA.bosGuncelle();yK.bosGuncelle()}};
}

/* ---- AI Video bağı (aivideo.js kitBagla → aiBagla; aivideo.js satır bütçesi dolu olduğundan mantık burada) ----
   c = {o (ayarlar: logo, renk, palet), s, sonK, f, ay, EN, ilk (yüklemeden önceki renk değerleri), logoDogrula, sonTaslaklar, duyur}.
   Yalnız kütüphane bayrağı açıkken (smcHak.kutuphane.acik===true; null → 'smc:kutuphane' bir kez beklenir; false → hiçbir şey).
   Logo ve renkler YALNIZ boşsa dolar (logo seçiliyse, renk girdisine ya da palete dokunulduysa dokunulmaz); dolunca "Marka kitinden dolduruldu — değiştir".
   Kit yok / 404 / 503 / ağ hatası → sessiz, eski davranış. Eski yerel logo (taslakta Blob) + kitte logo yok → "Kütüphaneye taşı?" bir kez;
   taşıma yalnız düğmeyle (onaysız taşıma yok), Hayır = bir daha sorulmaz (localStorage smc-kit-tasi). Yerel taslak silinmez. */
function kutBekle(fn){
  var H=kok.smcHak,k=H&&H.kutuphane;if(k&&k.acik===true){fn();return}if(k&&k.acik===false)return;
  var bir=function(e){d.removeEventListener('smc:kutuphane',bir);if(e&&e.detail&&e.detail.acik===true)fn()};d.addEventListener('smc:kutuphane',bir);
}
function modulAl(ad,v){var Y=kok.ckModulAl||function(a,x){return import('/assets/'+a+'?v='+x)};return Promise.resolve().then(function(){return Y(ad,v)})}
function aiBagla(c){
  if(!c||!c.o||!c.f)return;
  var o=c.o,FL=o.logo,EN=!!c.EN,L=function(t,e){return EN?e:t},duyur=typeof c.duyur==='function'?c.duyur:function(){};
  var ilk=Array.isArray(c.ilk)?c.ilk:[],renkDok=o.renk.girdiler.some(function(g,i){return ilk[i]!==undefined&&g.value!==ilk[i]}),paletDok=false,kitYaz=false,not=null;
  o.renk.girdiler.forEach(function(g){g.addEventListener('input',function(){if(!kitYaz)renkDok=true})});
  o.palet.addEventListener('change',function(){if(!kitYaz)paletDok=true});
  function kitNot(){
    if(not||!c.f.isConnected)return;not=el('p','ipucu av-kit-not');not.appendChild(d.createTextNode(L('Marka kitinden dolduruldu — ','Filled from your brand kit — ')));
    var a=el('a',null,L('değiştir','change'),{href:EN?'/en/library#marka-kit':'/kutuphane#marka-kit'});not.appendChild(a);
    if(c.ay&&c.ay.parentNode===c.f)c.f.insertBefore(not,c.ay);else c.f.appendChild(not);
    duyur(L('Logo ve renkler marka kitinden dolduruldu.','Logo and colors were filled from your brand kit.'));
  }
  kutBekle(function(){yukle(false).then(function(r){
    if(!r||r.durum!=='acik'||!c.f.isConnected)return;var kit=r.kit;
    var p=doldurPlan(kit,{logoVar:!!FL.blob,renkDokunuldu:renkDok||paletDok,paletVarsayilan:o.palet.value==='smc-amber'});
    if(p.renkler.length>=RENK_MIN){
      kitYaz=true;try{o.renk.girdiler.forEach(function(g,i){if(p.renkler[i])g.value=p.renkler[i]});o.palet.yenile('marka');o.palet.value='marka';o.palet.dispatchEvent(new Event('change',{bubbles:true}))}finally{kitYaz=false}
      kitNot();
    }
    if(p.logo&&typeof c.logoDogrula==='function')varlikBlob(p.logo).then(function(b){return c.logoDogrula(b).then(function(bmp){return {b:b,bmp:bmp}})}).then(function(x){
      if(!x||FL.blob||FL.kilitli||!c.f.isConnected)return;FL.blob=x.b;FL.bmp=x.bmp;
      if(FL.ilkOto&&typeof FL.ayarKur==='function')FL.ayarKur({boyut:FL.ayar.boyut,konum:'oto',renk:FL.ayar.renk});else if(typeof FL.goster==='function')FL.goster();
      if(typeof FL.degisti==='function')FL.degisti();kitNot();
    },function(){});
    if(kok.indexedDB&&typeof c.sonTaslaklar==='function'&&c.s)c.sonTaslaklar().then(function(l){
      var t=null;for(var i=0;i<l.length;i++)if(typeof Blob!=='undefined'&&l[i]&&l[i].logo instanceof Blob){t=l[i];break}
      if(!t||!c.s.isConnected)return;var depo=null,ot=null;try{depo=kok.localStorage;ot=kok.sessionStorage}catch(e){return}
      if(!tasiSorulsunMu({kutAcik:true,kit:kit,yerelLogoVar:true,depo:depo,oturum:ot}))return;
      tasiSoruldu(ot,depo);tasiSor(c,t.logo,depo);
    },function(){});
  },function(){})});
}
/* "Kütüphaneye taşı?" kutusu: Taşı = varlik.js ile yükle + GÜNCEL kiti (önbelleksiz GET) TAM YAZIMLA güncelle; Hayır = bir daha sorma.
   Kendiliğinden hiçbir şey taşınmaz. Sayfa açılışındaki kit kullanılmaz: başka sekmede kartta değişen renk/font/koyu logo eski değerle ezilmesin;
   bu arada kite logo eklendiyse o logo ezilmez (dosya yine kütüphaneye taşınır). Yükleme başarılı olup kit yazımı düşerse yeniden denemede dosya
   ikinci kez yüklenmez. Odak: düğmeler gizlenince/kutu kapanınca durum satırına (tabindex -1) taşınır, body'ye düşmez. */
function tasiSor(c,blob,depo){
  var EN=!!c.EN,L=function(t,e){return EN?e:t},DIL=EN?'en':'tr';
  var kut=el('div','not av-kit-tasi',null,{role:'group'}),p=el('p',null,L('Bu cihazdaki logonu Kütüphanene taşıyalım mı? Taşınınca marka kitine eklenir ve her cihazda kullanılır.','Move the logo on this device to your Library? It will be added to your brand kit and work on every device.'),{id:'av-kit-tasi-m'});
  kut.setAttribute('aria-labelledby','av-kit-tasi-m');kut.appendChild(p);
  var sira=el('div','av-eylem'),dur=el('p','ipucu',null,{'aria-live':'polite',tabindex:'-1'}),yuklenenId=0;
  var evet=el('button','btn btn-ana btn-kucuk',L('Kütüphaneye taşı','Move to Library'),{type:'button'}),hayir=el('button','btn btn-cizgi btn-kucuk',L('Hayır, bir daha sorma','No, don’t ask again'),{type:'button'});
  /* odak kutunun düğmelerindeyse (ya da düşmüşse) hedefe taşı; kullanıcı bu arada başka yere geçtiyse dokunma */
  function odakKaydi(){var ae=d.activeElement;return !ae||ae===d.body||ae===evet||ae===hayir}
  function odak(h){if(odakKaydi()&&h&&typeof h.focus==='function')h.focus()}
  function bitir(m){var o=odakKaydi();sira.hidden=true;dur.textContent=m;if(o)dur.focus()}
  function hata(m){evet.disabled=false;hayir.disabled=false;dur.textContent=m||L('Logo taşınamadı; yeniden dene.','The logo could not be moved; try again.');odak(evet)}
  evet.addEventListener('click',function(){
    if(evet.disabled)return;evet.disabled=true;hayir.disabled=true;dur.textContent=L('Taşınıyor…','Moving…');
    (yuklenenId?Promise.resolve(yuklenenId):modulAl('varlik.js','f2').then(function(){
      var X=kok.smcVarlik;if(!X||typeof X.yukle!=='function')throw {m:null};
      return X.yukle(blob,{logo:true,ad:'Logo'}).then(function(r){
        if(!r||!r.ok||!idNorm(r.id))throw {m:r&&r.hata&&typeof X.hataMesaj==='function'?X.hataMesaj(r.hata,DIL):null};
        yuklenenId=idNorm(r.id);return yuklenenId;
      });
    })).then(function(id){
      return yukle(true).then(function(g){
        if(!g||g.durum!=='acik')throw {m:hataMesaj(g&&g.durum==='kapali'?{_s:503}:{error:'network',_s:0},DIL)};
        if(g.kit&&g.kit.logo_id){tasiKarar(depo,'tasindi');bitir(L('Logo Kütüphanene taşındı; marka kitindeki mevcut logo değiştirilmedi.','The logo was moved to your Library; the logo already in your brand kit was kept.'));return}
        return kaydet(putGovde(g.kit,{logo_id:id})).then(function(k){
          if(!k||!k.ok)throw {m:hataMesaj(k&&k.j,DIL)};
          tasiKarar(depo,'tasindi');bitir(L('Logo Kütüphanene taşındı ve marka kitine eklendi.','The logo was moved to your Library and added to your brand kit.'));
        });
      });
    }).catch(function(x){var m=x&&typeof x.m==='string'?x.m:null;
      hata(m)});
  });
  hayir.addEventListener('click',function(){if(hayir.disabled)return;tasiKarar(depo,'hayir');bitir(L('Tamam, bir daha sorulmayacak.','OK, we won’t ask again.'))});
  sira.appendChild(evet);sira.appendChild(hayir);kut.appendChild(sira);kut.appendChild(dur);
  if(c.sonK&&c.sonK.parentNode===c.s)c.s.insertBefore(kut,c.sonK.nextSibling);else c.s.insertBefore(kut,c.s.firstChild);
}

kok.smcKit={yukle:yukle,al:al,kaydet:kaydet,logoEkle:logoEkle,sil:sil,varlikBlob:varlikBlob,kartKur:kartKur,aiBagla:aiBagla,hexNorm:hexNorm,hexKucuk:hexKucuk,renkDenetle:renkDenetle,
  putGovde:putGovde,doldurPlan:doldurPlan,tasiSorulsunMu:tasiSorulsunMu,tasiSoruldu:tasiSoruldu,tasiKarar:tasiKarar,metin:metin,hataMesaj:hataMesaj};
})(typeof window!=='undefined'?window:null);
