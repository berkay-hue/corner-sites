/* Stüdyo · LinkedIn "Yayınla / Paylaş" kartı (09.12). Yalnız / ve /en/ (LinkedIn stüdyosu): studyo-linkedin.js'in köprüsünü
   (S.liKopru) okur; kart #cubuk-not'un (araç çubuğu iletisi) hemen sonrasına kurulur, sonuç gösterilirken görünür.
   Hızlı paylaş (API'siz, her zaman): metin panoya kopyalanır, LinkedIn paylaşım sayfası yeni sekmede açılır, seçili sekmenin eki
   varsa iner (video/belge dosyası; çok görselli karusel PDF), stok fotoğraf için "Fotoğrafı aç" bağlantısı verilir.
   Otomatik paylaş: yalnız GET /publish/jobs cevabında platforms 'linkedin' içeriyorsa görünür (iş açılır → onaya gönderilir →
   seçilen saate onaylanır; studyo-kurgu-yayin.js ile aynı akış). Seçili sekmenin eki varsa ve liste media_upload:true +
   li_formats biçimi içeriyorsa (11.12) medya önce POST /publish/media ile yüklenir, işe LinkedIn platform_opts gider:
   tek görsel → image, MP4 video → video, PDF → document (başlık metnin ilk satırı), çok görselli karusel → document (PDF'e
   çevrilir, varsayılan) ya da multi_image (2–10). Yükleme kapalıysa (503 not_ready) gönderi yalnız metinle gider.
   Paylaşım yolu tek segment "Nasıl paylaşılsın?" [Kendin paylaş] [Otomatik] (L5). Kartın ayağında "Diğer ⋯" menüsü (kit açılırı):
   "Yayın kuyruğunda aç" seçili ekin kimliğini (&ek=) taşır; ek yalnız bellekteyse önce IndexedDB'ye yazılır. Plan kilidinde (Basic)
   kuyruk öğesi yoktur: kuyrukta iş açmak da Pro ister (publish.js needPlan).
   Kanal listesi kart ilk görünür olduğunda, oturum varsa bir kez okunur; başarısızlık sessizdir (yalnız hızlı paylaş).
   L6: otomatik paylaşım başarısında kit toast'u "Yayına alındı, 2 dakika içinde paylaşılır." + Geri al (mevcut POST /publish/jobs/:id/cancel,
   iş kimliği kanalIs'ten; toast iş saati gelince kapanır); kart özete geçer (li2ux2: Hemen "Yayına alındı", Planla "Planlandı · <tarih>", saati geçince
   "Yayın saati geçti, …"); aynı taslakta (anahtar + metin) paylaş düğmesinin yerini "Kuyrukta gör" alır; metin değişince sıfırlanır, başka sekmeye gidip dönünce özet geri gelir. Hata tek yerde: ck-uyari--hata + ck-durum__kod + tek eylem (yol bağlantısı / Tekrar dene / kuyruk), tek S.durum;
   alan-hata (role=alert) yalnız alan doğrulamasında. 25 MB üstü video/PDF önceden söylenir (yalnız metin gider); PDF biçiminde belge
   başlığı salt okunur gösterilir.
   ykux6 (B4 a): gün/saat İstanbul saatiyle okunur, yazılır (ipucu "İstanbul saati (GMT+3)") ve run_at kuyruktaki gibi +03:00 gider; cihaz
   İstanbul dışındaysa ipucunun altında "Senin saatin N saat ileride/geride." satırı. Özet ve toast'ta planlı zaman "(İstanbul)" ekiyle.
   Satır içi stil ve innerHTML yok; dış adres yalnız LinkedIn paylaşım sayfası ve stok fotoğraf. */
(function(){'use strict';
var S=window.Studyo;if(!S)return;
var d=document,T=S.T,el=S.el,EN=S.dil()==='en';
var mt=d.querySelector('meta[name="api-base"]');
var API=((mt&&mt.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro',BAGLA=EN?'/en/hesap/connections':'/hesap/baglantilar',KUYRUK=EN?'/en/publish-queue':'/yayin-kuyrugu';
var PAYLAS='https://www.linkedin.com/feed/?shareActive=true';
var LIM=3000,GECIKME=2*60000,GUN=180,GUN_MS=86400000,ERKEN=5*60000,MEDYA_MAX=25*1048576,LI_COKLU=10,BASLIK_MAX=200;
var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.');
var NS='http://www.w3.org/2000/svg';
/* L4 C2-2: kopya ikonu araç çubuğundaki Kopyala ile aynı (index #li-kopya: rect 9,9,12,12 rx2 + path); dis = yeni sekmede açılan bağlantı */
var IK={yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',indir:'M12 4v11m-5-5 5 5 5-5M5 20h14',kopya:'M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',dis:'M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4'};
/* L5: kilit studyo-kurgu.js ile aynı çizim; diger = yatay üç nokta (⋯); kuyruk = takvim */
IK.kilit='M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v2';IK.diger='M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0';
IK.kuyruk='M8 3v4M16 3v4M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z';
IK.linkedin='M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM8 10.5V17M8 7.25v.01M12 17v-6.5M12 13.5a2.5 2.5 0 0 1 5 0V17';
function ikon(ad){
  var s=d.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  s.setAttribute('class','ikon');var p=d.createElementNS(NS,'path');p.setAttribute('d',IK[ad]);s.appendChild(p);return s;
}
function dugme(cls,ik,metin){var b=el('button','btn '+cls);b.type='button';if(ik)b.appendChild(ikon(ik));b.appendChild(el('span',null,metin));return b}
function pasif(b,x){if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function pasifMi(b){return b.getAttribute('aria-disabled')==='true'}
/* dalga3d: adresteki ?taslak= kimliği dönüş yoluna girer (kabuk hesapYol ile aynı biçim) */
function girisYol(){var y=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'),t='';
  try{var q=new URLSearchParams(location.search);t=(q.get('taslak')||q.get('draft')||'').trim()}catch(e){}
  return (EN?'/en/hesap/login':'/hesap/giris')+'?r='+encodeURIComponent(y+(/^[1-9]\d{0,14}$/.test(t)?'?taslak='+t:''))}
function hesapYolu(){return EN?'/en/hesap/settings':'/hesap/ayarlar'}

/* ---- API (studyo-kurgu-yayin.js ile aynı kalıp; oturum kabuktan) ---- */
function rastgeleRid(){
  var b=new Uint8Array(16);crypto.getRandomValues(b);var s='';for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function cevapOku(r){
  return r.text().then(function(tx){var v=null;try{v=tx?JSON.parse(tx):null}catch(_j){v=null}
    if(!v||typeof v!=='object')v={ok:false,error:r.ok?'json':'server'};return {status:r.status,data:v}});
}
function ag(){return {status:0,data:{ok:false,error:'network'}}}
function jeton(){try{return S.oturumJeton()}catch(_o){return null}}
function api(method,yol,govde){
  if(!API)return Promise.resolve(ag());
  var t=jeton();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  var opt={method:method,headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'};
  if(method!=='GET'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(govde||{})}
  return fetch(API+yol,opt).then(cevapOku).then(null,ag);
}
/* Ham medya gövdesi (studyo-kurgu-yayin.js ile aynı kalıp): Content-Type image/jpeg|image/png|video/mp4|application/pdf */
function medyaYukle(blob,tur){
  if(!API)return Promise.resolve(ag());
  var t=jeton();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  return fetch(API+'/publish/media',{method:'POST',headers:{Authorization:'Bearer '+t,'Content-Type':tur},body:blob,credentials:'omit',cache:'no-store'}).then(cevapOku).then(null,ag);
}
function hataKodu(y){var k=y&&y.data&&y.data.error;if(k)return String(k);if(y&&y.status===401)return 'auth';if(y&&y.status===503)return 'not_ready';return 'server'}
var HATA={
  not_found:T('Bu gönderi bulunamadı. Silinmiş ya da başka bir hesaba ait olabilir.','This post was not found. It may have been removed or belong to another account.'),
  changed:T('Bu gönderi başka bir ekranda değişti, o yüzden onaylanmadı. Güncel hâline kuyrukta bak.','This post was changed on another screen, so it wasn’t approved. Check the current version in the queue.'),
  state:T('Bu gönderinin durumu bu arada değişti. Güncel hâlini görmek için yenile.','The status of this post changed in the meantime. Refresh to see the current version.'),
  limit:T('Kuyrukta en çok 100 açık gönderi olabilir. Önce bazılarını yayınla ya da iptal et.','The queue can hold at most 100 open posts. Publish or cancel some first.'),
  rid:T('Bu istek daha önce kullanıldı. Formu kapatıp aç, sonra yeniden dene.','This request was already used. Reopen the form and try again.'),
  duplicate:T('Bu metin bu hesapta zaten planlı ya da yayınlanmış.','This text is already scheduled or published on this account.'),
  not_connected:T('Bağlı LinkedIn hesabı yok. Önce hesabını bağla.','No LinkedIn account is connected. Connect your account first.'),
  body:T('Gönderi metni boş olamaz.','The post text cannot be empty.'),
  too_long:T('Metin LinkedIn için çok uzun (en çok '+LIM+' karakter).','The text is too long for LinkedIn (at most '+LIM+' characters).'),
  run_at:T('Gün ve saat geçmiş ya da 180 günden uzak. Yeni bir gün ve saat seç.','The day and time is in the past or more than 180 days away. Pick a new day and time.'),
  platform:T('Bu kanal şu an kullanılamıyor.','This channel is not available right now.'),
  auth:T('Oturumun kapanmış. Yeniden giriş yap.','Your session has ended. Sign in again.'),
  not_ready:T('Otomatik yayın henüz açık değil.','Automatic publishing is not open yet.'),
  plan_required:T('Otomatik paylaşım Pro planda. Planını yükselttikten sonra yeniden dene.','Auto-post is on the Pro plan. Upgrade your plan, then try again.'),
  reconnect_required:T('Bu hesabın paylaşım izni yok. Hesabı yeniden bağla.','This account has no posting permission. Reconnect the account.'),
  network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.'),
  email_unverified:DOGRULA,
  li_opts:T('LinkedIn medya ayarları geçersiz. Medyayı kaldırıp ekle, sonra yeniden dene.','The LinkedIn media settings are invalid. Attach the media again and retry.'),
  li_title:T('PDF belge başlığı geçersiz: metnin ilk satırı 1–200 karakter olmalı, < ve > içermemeli.','The PDF document title is invalid: the first line of the text must be 1–200 characters without < or >.'),
  li_items:T('Çoklu görsel gönderisi 2–10 görsel ister.','A multi-image post needs 2–10 images.'),
  media_url:T('Medya bağlantısı geçersiz. Medyayı kaldırıp ekle, sonra yeniden dene.','The media link is invalid. Attach the media again and retry.'),
  media_type:T('Bu medya türü LinkedIn’de desteklenmiyor.','This media type is not supported on LinkedIn.'),
  size:T('Medya dosyası 25 MB sınırını aşıyor. Daha küçük bir dosya kullan ya da “Kendin paylaş”ı seç.','The media file is over the 25 MB limit. Use a smaller file or choose “Post yourself”.'),
  rate:T('Bugünkü medya yükleme sınırına ulaştın. Yarın yeniden dene ya da “Kendin paylaş”ı seç.','You reached today’s media upload limit. Try again tomorrow or choose “Post yourself”.'),
  ek_yok:T('Ek dosya bu tarayıcıda bulunamadı. Medyayı yeniden ekle ya da kaldır.','The attachment was not found in this browser. Attach the media again or remove it.'),
  hazirla:T('Medya hazırlanamadı. Yeniden dene; olmazsa “Kendin paylaş”ı seç.','The media could not be prepared. Try again; if it still fails, choose “Post yourself”.')
};
/* yalin: HTTP kodu metne eklenmez (L6 hata kutusu kodu ayrı ck-durum__kod satırında gösterir) */
function hataMetni(kod,durum,yalin){
  var t=HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.'),H=window.ckHata;
  if(yalin)return t;
  if(H&&H.metinKod&&!HATA[kod]&&durum===429)return H.metinKod(429,t);
  return H&&H.metin&&!HATA[kod]&&durum>=500?H.metin(durum,t):t;
}
/* Hataya göre yol bağlantısı (Pro / hesap bağla / hesap / giriş) */
function yolBag(kod){
  var h=null,m=null;
  if(kod==='plan_required'){h=PRO_BAG;m=T('Pro’ya geç','Upgrade to Pro')}
  else if(kod==='not_connected'||kod==='not_found'||kod==='reconnect_required'){h=BAGLA;m=kod==='reconnect_required'?T('Yeniden bağla','Reconnect'):T('Hesap bağla','Connect account')}
  else if(kod==='email_unverified'){h=hesapYolu();m=T('Ayarlar sayfasına git','Go to Settings')}
  else if(kod==='auth'){h=girisYol();m=T('Giriş yap','Sign in')}
  if(!h)return null;
  var a=el('a','li-yy-bag',m);a.href=h;return a;
}
/* inceleme #8: düz kuyruk bağlantısı her yerde aynı ad (özet, hata kutusu, toast); "Diğer ⋯" menüsündeki "Yayın kuyruğunda aç" bu taslağı açar */
/* kuyruğa giden her düğme ve bağlantı aynı adı taşır (özet birincili, hata kutusu, toast) */
var KUYRUK_AD=T('Kuyrukta gör','See in the queue');
function kuyrukBag(){var a=el('a','li-yy-bag',KUYRUK_AD);a.href=KUYRUK;return a}
function uzunluk(s){return Array.from(String(s||'')).length}
function p2(n){return (n<10?'0':'')+n}
function yerelDeger(ms){var t=new Date(ms);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())+'T'+p2(t.getHours())+':'+p2(t.getMinutes())}
function yerelOku(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));if(!m)return NaN;
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime();
}
/* ykux6 (B4 a, tek zaman kaynağı): gün/saat İstanbul saatiyle (Europe/Istanbul) okunur, yazılır ve run_at kuyruktaki gibi +03:00 gider.
   studyo-kurgu-yayin.js GENEL kipiyle aynı yol (duvar/istOku/istDeger); yeni ortak modül yok (sayfa yükleme sırası testleri). Intl saat
   dilimi yoksa (çok eski tarayıcı) cihaz saati. Cihaz İstanbul dışındaysa fark kuyruktaki (ykux5 farkMetni) cümleyle bir satırda söylenir. */
var TZ_IST='Europe/Istanbul',tzF={};
function duvar(ms,tz){
  var f=tzF[tz];
  if(!f){try{f=tzF[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(_z){return NaN}}
  var o={};f.formatToParts(new Date(ms)).forEach(function(x){o[x.type]=x.value});
  return Date.UTC(+o.year,+o.month-1,+o.day,(+o.hour)%24,+o.minute);
}
/* "YYYY-MM-DDTHH:MM" → {ms} ya da {kod:'bicim'|'yok'} */
function istOku(v,tz){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2}(?:\.\d{1,3})?)?$/.exec(String(v||''));if(!m)return {kod:'bicim'};
  var y=+m[1],mo=+m[2],g=+m[3],h=+m[4],mi=+m[5],hedef=Date.UTC(y,mo-1,g,h,mi),t0=new Date(hedef);
  if(t0.getUTCFullYear()!==y||t0.getUTCMonth()!==mo-1||t0.getUTCDate()!==g||h>23||mi>59)return {kod:'bicim'};
  tz=tz||TZ_IST;
  if(!isFinite(duvar(hedef,tz))){var ym=yerelOku(v);return isFinite(ym)?{ms:ym}:{kod:'bicim'}}
  var t=hedef;for(var i=0;i<3;i++)t=hedef-(duvar(t,tz)-t);
  if(duvar(t,tz)!==hedef)return {kod:'yok'};
  return {ms:t};
}
/* ms → "YYYY-MM-DDTHH:MM" (İstanbul saati; datetime-local değeri, min ve max) */
function istDeger(ms,tz){
  var w=duvar(ms,tz||TZ_IST);if(!isFinite(w))return yerelDeger(ms);var t=new Date(w);
  return t.getUTCFullYear()+'-'+p2(t.getUTCMonth()+1)+'-'+p2(t.getUTCDate())+'T'+p2(t.getUTCHours())+':'+p2(t.getUTCMinutes());
}
/* ms → "YYYY-MM-DDTHH:MM:SS+03:00": kuyrukla aynı run_at biçimi (fark Intl'den; Türkiye'de sabit +03:00) */
function istIso(ms){
  var dk=Math.floor(ms/60000)*60000,w=duvar(dk,TZ_IST);if(!isFinite(w))return new Date(ms).toISOString();
  var f=Math.round((w-dk)/60000),a=Math.abs(f);
  return istDeger(dk)+':'+p2(Math.floor((ms-dk)/1000))+(f<0?'-':'+')+p2(Math.floor(a/60))+':'+p2(a%60);
}
/* cihaz saati ile İstanbul arasındaki fark (dakika, o anın ofsetiyle; + cihaz ileride). Kuyruk (ykux5 cihazFarkDk) ile aynı kural */
function cihazFarkDk(an){
  var b='';try{b=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(_b){b=''}
  if(/^(Europe\/Istanbul|Asia\/Istanbul|Turkey)$/.test(b))return 0;
  var dk=Math.floor(an/60000)*60000,w=duvar(dk,TZ_IST),o=-new Date(an).getTimezoneOffset();
  return isFinite(w)&&isFinite(o)?o-Math.round((w-dk)/60000):0;
}
function farkMetni(dk){
  if(!dk)return '';
  var m=Math.abs(dk),s=Math.floor(m/60),d=m%60;
  var tr=(s?s+' saat':'')+(s&&d?' ':'')+(d?d+' dakika':'');
  var en=(s?s+(s===1?' hour':' hours'):'')+(s&&d?' ':'')+(d?d+(d===1?' minute':' minutes'):'');
  return dk>0?T('Senin saatin '+tr+' ileride.','Your clock is '+en+' ahead.'):T('Senin saatin '+tr+' geride.','Your clock is '+en+' behind.');
}
function tarihYaz(ms){try{return new Date(ms).toLocaleString(EN?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short',timeZone:TZ_IST})}catch(_t){return new Date(ms).toISOString()}}
/* ykux6: planlı zaman, girdinin ipucu görünmediği yerde (özet, toast) "(İstanbul)" ekiyle */
function istYaz(ms){return tarihYaz(ms)+T(' (İstanbul)',' (Istanbul)')}
/* L5 C3-3: birincil düğmede tarihYaz'ın kısa biçimi ("24 Ara" + "10:00"; başka yıldaysa yıl da). ykux6: İstanbul saatiyle */
function kisaTarih(ms){var t=new Date(ms),l=EN?'en-GB':'tr-TR',o={day:'numeric',month:'short',timeZone:TZ_IST},v=istDeger(ms);if(v.slice(0,4)!==istDeger(Date.now()).slice(0,4))o.year='numeric';
  try{return {g:t.toLocaleDateString(l,o),s:t.toLocaleTimeString(l,{hour:'2-digit',minute:'2-digit',timeZone:TZ_IST})}}catch(_k){return {g:v.slice(0,10),s:v.slice(11,16)}}}
/* TR bulunma eki saatin okunuşuna göre: son okunan sayı (dakika 00 ise saat) → son sözcüğü; ünsüz benzeşmesi + ünlü uyumu.
   10:00 on'da · 09:15 on beş'te · 13:40 kırk'ta · 12:00 on iki'de · 18:30 otuz'da · 00:00 sıfır'da */
var EK_BIR=['da','de','de','te','te','te','da','de','de','da'],EK_ON=['da','da','de','da','ta','de'];
function bulunmaEki(ss){var m=/(\d{1,2}):(\d{2})/.exec(String(ss||''));if(!m)return 'de';var n=+m[2]||+m[1];
  return n%10?EK_BIR[n%10]:EK_ON[Math.floor(n/10)]||'da'}
var listeP=null,LISTE_BEKLE=8000;
function listeAl(){if(!listeP)listeP=api('GET','/publish/jobs');return listeP}

function basla(){
  var k=S.liKopru,cn=d.getElementById('cubuk-not');
  if(!k||!cn||!cn.parentNode||d.getElementById('li-yayin'))return;
  var on='li-yy-';
  var kart=el('section','li-yayin');kart.id='li-yayin';kart.hidden=true;kart.setAttribute('aria-labelledby',on+'h');
  var ust=el('div','li-yy-ust'),rozet=el('span','li-yy-rozet');rozet.appendChild(ikon('yukle'));ust.appendChild(rozet);
  /* L4 C1-1: tek başlık "Paylaş"; giriş paragrafı yok, ne olacağını kartın tek durum satırı (medP) söyler */
  var h=el('h3','li-yy-baslik',T('Paylaş','Share'));h.id=on+'h';h.tabIndex=-1;ust.appendChild(h);kart.appendChild(ust);

  /* L5 C3-1 / C-M3: paylaşım yolu tek segment (kit ck-seg, role=radiogroup) "Nasıl paylaşılsın?" [Kendin paylaş] [Otomatik]. L4 C1-1:
     otomatik kanal yokken gizli (tek seçenek seçim değildir); liste LinkedIn'i döndürünce (açık ya da plan kilitli) görünür. Seçili
     nötr (kalın kenar, amber yok); seçili seçeneğin tek yardım satırı medP (aria-describedby). Gezinme burada: kit segBagla
     aria-disabled seçeneği atlar, oysa kilitli Otomatik odaklanabilir kalır (C5-1) — data-ck-seg kit'in ikinci kez bağlamasını önler. */
  var yf=el('div','li-yy-yol');yf.hidden=true;
  var yh=el('p','li-yy-yol-h',T('Nasıl paylaşılsın?','How do you want to post?'));yh.id=on+'yol-h';yf.appendChild(yh);
  var seg=el('div','ck-seg li-yy-seg');seg.setAttribute('role','radiogroup');seg.setAttribute('aria-labelledby',yh.id);seg.setAttribute('data-ck-seg','1');yf.appendChild(seg);
  function secenek(deger,metin){var b=el('button','li-yy-sec');b.type='button';b.id=on+'k-'+deger;b.setAttribute('role','radio');b.setAttribute('data-deger',deger);
    b.setAttribute('aria-checked','false');b.tabIndex=-1;b.appendChild(el('span',null,metin));seg.appendChild(b);return b}
  var kHizli=secenek('hizli',T('Kendin paylaş','Post yourself')),kOto=secenek('oto',T('Otomatik','Auto-post'));
  kHizli.setAttribute('aria-checked','true');kHizli.tabIndex=0;
  kart.appendChild(yf);
  /* li2ux9 CK-8: otomatik yolda gönderinin hangi hesapta yayınlanacağı ve bağlantı durumu (GET /publish/jobs li_hesap). Bağlı değilse
     "Hesap bağla" burada, düğmeye basmadan önce; DOM'da gb'den önce olduğu için birincil odur (li2ux2 CK-18). Alan yoksa satır yok */
  var hs=el('div','li-yy-hesap');hs.id=on+'hesap';hs.hidden=true;
  var hsAd=el('span','li-yy-hesap-ad'),hsD=el('span','ck-rozet'),hb=el('a','btn btn-ana li-yy-bir');hb.href=BAGLA;hb.setAttribute('data-birincil','');hb.hidden=true;
  hsAd.id=on+'hesap-ad';hsD.id=on+'hesap-durum';
  var hsK=el('span','li-yy-hesap-kim');hsK.appendChild(ikon('linkedin'));hsK.appendChild(hsAd);
  hs.appendChild(hsK);hs.appendChild(hsD);hs.appendChild(hb);kart.appendChild(hs);
  /* seçili yolun tek yardım satırı (L4 C1-1'in durum satırı): kendin paylaşta ne olacağı + ne ineceği; otomatikte nerede/ne zaman + medya */
  var medP=el('p','ipucu li-yy-medya');medP.id=on+'medya';kart.appendChild(medP);
  kHizli.setAttribute('aria-describedby',medP.id);kOto.setAttribute('aria-describedby',medP.id);
  /* L5 C5-1 / C-M4: plan kilidinde Otomatik kilit ikonu + nötr ck-rozet "Pro", aria-disabled ama odaklanabilir (kilitKur). Denenince
     (odak ya da dokunma) altında kit bilgi kutusu (varsayılan ck-uyari; kitte --bilgi yok) + mevcut yolBag bağlantısı (metni aynen).
     Rol yok: kilitli seçeneğin aria-describedby'ı okur, ayrı canlı bölge açılmaz (L3 tek duyuru). "…sonra yeniden dene" yalnız iş
     açılırken dönen plan_required hatasında (HATA.plan_required). */
  var kb=el('div','ck-uyari li-yy-kilit');kb.id=on+'kilit';kb.hidden=true;
  var kbg=el('div','ck-uyari__govde');kbg.appendChild(el('p','ck-uyari__metin',T('Otomatik paylaşım Pro planda: bağlı LinkedIn hesabında, seçtiğin saatte kendiliğinden yayınlanır.','Auto-post is on the Pro plan: it publishes to your connected LinkedIn account at the time you pick.')));
  var kbe=el('div','ck-uyari__eylem');kbe.appendChild(yolBag('plan_required'));kbg.appendChild(kbe);kb.appendChild(kbg);kart.appendChild(kb);

  /* zaman: yalnız otomatik kanalda */
  var zf=el('fieldset','cipler li-yy-zaman');zf.appendChild(el('legend',null,T('Ne zaman?','When?')));
  var zs=el('div','cip-sira');zf.appendChild(zs);
  function zRadyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'zaman';i.value=deger;i.id=on+'z-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);zs.appendChild(s);return i}
  var zHemen=zRadyo('hemen',T('Hemen','Now'),true),zPlan=zRadyo('plan',T('Planla','Schedule'),false);
  var tk=el('div','alan-k li-yy-tarih');tk.hidden=true;
  var tl=el('label',null,T('Gün ve saat','Day and time')),ti=el('input','st-girdi');ti.type='datetime-local';ti.id=on+'tarih';tl.htmlFor=ti.id;
  var IP_METIN=T('İstanbul saati (GMT+3). En erken 5 dakika sonrası, en geç 180 gün içinde.','Istanbul time (GMT+3). At least 5 minutes from now, at most 180 days ahead.');
  var tip=el('p','ipucu',IP_METIN);tip.id=on+'tarih-ip';
  /* ykux6: cihaz İstanbul dışındaysa ipucunun altında fark satırı (kuyruktaki cümle); girdi ikisini birlikte okur */
  var fk=el('p','ipucu li-yy-fark');fk.id=on+'tarih-fark';fk.hidden=true;
  ti.setAttribute('aria-describedby',tip.id);tk.appendChild(tl);tk.appendChild(ti);tk.appendChild(tip);tk.appendChild(fk);zf.appendChild(tk);
  function farkYaz(){var r=istOku(ti.value),m=farkMetni(cihazFarkDk(r.ms>0?r.ms:Date.now()));if(fk.textContent!==m)fk.textContent=m;fk.hidden=!m;tarihBagla()}
  /* li2ux4 CK-12: tarih hatası varken girdi geçersizdir ve hatayı da okur */
  function tarihBagla(){ti.setAttribute('aria-describedby',tip.id+(fk.hidden?'':' '+fk.id)+(tarihH?' '+hata.id:''));
    if(tarihH)ti.setAttribute('aria-invalid','true');else ti.removeAttribute('aria-invalid')}
  var hemenP=el('p','ipucu',T('Hemen: yaklaşık 2 dakika içinde paylaşılır.','Now: posted in about 2 minutes.'));zf.appendChild(hemenP);
  zf.hidden=true;kart.appendChild(zf);
  /* çok görselli karusel, otomatik kanalda: PDF belge (varsayılan) ya da çoklu görsel */
  var bf=el('fieldset','cipler li-yy-bicim');bf.appendChild(el('legend',null,T('Karusel nasıl gitsin?','How should the carousel go?')));
  var bs=el('div','cip-sira');bf.appendChild(bs);
  function bRadyo(deger,metin,secili){var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+'bicim';i.value=deger;i.id=on+'b-'+deger;i.checked=!!secili;
    var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);bs.appendChild(s);return i}
  var bPdf=bRadyo('pdf',T('PDF belge (kaydırmalı)','PDF document (swipeable)'),true),bCoklu=bRadyo('coklu',T('Çoklu görsel','Multiple images'),false);
  /* L4 C8-1: biçimin açıklaması tek satır, seçili biçime göre (medyaYaz yazar); biçim seçimi görünürken medP yazılmaz */
  /* inceleme #4: açıklama grubun içinde; aria-describedby fieldset'te değil radyolarda (grupta iki kez okunmaz, seçim değişince yeni açıklama okunur) */
  var bIp=el('p','ipucu li-yy-bicim-ip');bIp.id=on+'bicim-ip';bf.appendChild(bIp);bPdf.setAttribute('aria-describedby',bIp.id);bCoklu.setAttribute('aria-describedby',bIp.id);
  bf.hidden=true;kart.appendChild(bf);
  /* L6 C8-2: PDF biçiminde belge başlığı salt okunur (belgeBaslik türetimi aynen); karusel biçim seçimi görünürken seçimin içinde, yoksa
     medya satırının hemen altında (medyaYaz taşır) */
  var bbP=el('p','ipucu li-yy-belge');bbP.id=on+'belge';bbP.hidden=true;kart.insertBefore(bbP,medP.nextSibling);

  var hata=el('p','alan-hata li-yy-hata');hata.id=on+'hata';hata.setAttribute('role','alert');hata.hidden=true;kart.appendChild(hata);
  /* L2 B5-2: 3000 sınırı uyarısı bir kez, araç çubuğunun altında (studyo-linkedin.js); kartta yalnız birincil aria-disabled + eylem satırının hemen üstünde tek satır neden */
  /* L6: otomatik paylaşımın sonucu (özet ya da hata kutusu) eylem satırının hemen üstünde: birincilin pasif nedeni ve hatanın tek eylemi
     düğmeden önce okunur. Kutu canlı bölge değil: hata tek S.durum ile, başarı toast'la bir kez duyurulur (L3 tek duyuru). */
  var cikti=el('div','li-yy-cikti');cikti.id=on+'cikti';kart.appendChild(cikti);
  var uzP=el('p','ipucu st-neden li-yy-uzun',T('Önce metni 3000 karaktere indir.','Shorten the text to 3,000 characters first.'));uzP.id=on+'uzun';uzP.hidden=true;kart.appendChild(uzP);
  var ey=el('div','li-yy-eylem');
  /* li2ux4 CK-16: gönderimin aşaması düğmenin yanında; canlı bölge değil, aynı metni S.durum bir kez duyurur */
  var asP=el('p','ipucu li-yy-asama');asP.id=on+'asama';asP.hidden=true;ey.appendChild(asP);
  /* L5 C1-3: kuyruk girişi kart ayağında ikinci düğme değil, kit açılırı "Diğer ⋯" menüsünde "Yayın kuyruğunda aç" (görünen ad = erişilebilir
     ad, WCAG 2.5.3). Kit (data-ck-acilir + -liste) açar/kapatır, ok tuşları öğede, Esc tetikleyiciye döner. Menüde öğe yoksa (bağlantı
     yok ya da plan kilidi, C5-2) menü de yok. */
  var dm=el('div','ck-acilir li-yy-diger');dm.id=on+'diger';dm.hidden=true;
  var da=el('button','btn btn-cizgi li-yy-diger-ac');da.type='button';da.id=on+'diger-ac';da.setAttribute('data-ck-acilir','');da.setAttribute('data-ck-acilir-liste','');
  da.setAttribute('aria-controls',on+'diger-menu');da.setAttribute('aria-label',T('Diğer paylaşım seçenekleri','More sharing options'));
  da.appendChild(el('span',null,T('Diğer','More')));da.appendChild(ikon('diger'));dm.appendChild(da);
  var dp=el('div','ck-acilir__panel ck-acilir__panel--sol li-yy-diger-panel');dp.id=on+'diger-menu';dp.hidden=true;
  var dl=el('ul','ck-acilir__liste'),dli=el('li');
  var kq=el('a','ck-acilir__oge li-yy-kuyruk');kq.appendChild(ikon('kuyruk'));kq.appendChild(el('span',null,T('Yayın kuyruğunda aç','Open in the publish queue')));
  dli.appendChild(kq);dl.appendChild(dli);dp.appendChild(dl);
  /* L3 N2(b): kuyruk taslağı sunucudan açar; seçili sekmede elle değişiklik (düzenleme, kanca) varsa menüde "Yayın kuyruğunda aç"ın hemen
     altında tek satır; bağlantı aria-describedby ile okur. Metin kancayı da kapsar ("Elle yaptığın…" değil): kuyruk kayıtlı taslağı açar. */
  var kqNot=el('p','ipucu li-yy-kuyruk-not',T('Kuyruk kayıtlı taslağı açar; buradaki değişiklikler oraya gitmez. Önce Kopyala.','The queue opens the saved draft; changes made here don’t carry over. Copy first.'));kqNot.id=on+'kuyruk-not';kqNot.hidden=true;
  dp.appendChild(kqNot);dm.appendChild(dp);
  var gb=dugme('btn-ana li-yy-gonder','yukle',T('LinkedIn’de paylaş','Share on LinkedIn'));
  /* L9 B2-1: sonuç görünümünde sayfanın tek birincili (panel.js [data-birincil]; form düğmesi bu görünümde btn-ink, studyo-linkedin.js) */
  gb.setAttribute('data-birincil','');
  ey.appendChild(dm);ey.appendChild(gb);
  /* li2ux2: eylemden sonra birincil, sıradaki iştir; paylaş düğmesinin yerinde tek düğme görünür (gbYaz): özet varken "Kuyrukta gör" (kg),
     hızlı paylaş sonucu görünürken "LinkedIn'i yeniden aç" (lr), öteki her durumda gb */
  var kg=el('a','btn btn-ana li-yy-bir li-yy-kuyrukta');kg.href=KUYRUK;kg.hidden=true;kg.setAttribute('data-birincil','');
  kg.setAttribute('aria-describedby',on+'ozet-h');kg.appendChild(ikon('kuyruk'));kg.appendChild(el('span',null,KUYRUK_AD));ey.appendChild(kg);
  var lr=disBag('btn-ana li-yy-bir li-yy-yeniden',PAYLAS,T('LinkedIn’i yeniden aç','Open LinkedIn again'));lr.hidden=true;lr.setAttribute('data-birincil','');
  lr.addEventListener('click',function(){kopya(null,true)});ey.appendChild(lr);
  /* L4 C2-1: hızlı paylaşım sonucu kit bilgi kutusu (varsayılan ck-uyari = bilgi, nötr; kitte --bilgi değiştiricisi yok); başlık + adımlar + tek eylem satırı (hizliYaz) */
  var hz=el('div','ck-uyari li-yy-hizli');hz.hidden=true;hz.tabIndex=-1;hz.setAttribute('role','group');hz.setAttribute('aria-labelledby',on+'hz-h');kart.appendChild(hz);
  /* li2ux2 CK-5: adımlar birincilin üstünde okunur, düğme onları izler */
  kart.appendChild(ey);
  /* L1 B4-1: kart #cubuk-not'un sonrasına; Kısalt/Ton iletisi araç çubuğunun hemen altında kalır */
  cn.parentNode.insertBefore(kart,cn.nextSibling);
  /* kart DOM'a sayfa açıldıktan sonra girer: kit açılırı yalnız bu menüde bağlanır (segment kendi gezinmesini kullanır) */
  if(window.ck&&typeof window.ck.baslat==='function')window.ck.baslat(dm);
  /* L9 B2-2b + C1-6: ≤768 yapışkan araç çubuğundaki "Paylaş ↓" (studyo-linkedin.css yalnız kart görünürken gösterir) kartı başlığıyla
     görünüme kaydırır ve odağı başlığa (tabIndex=-1) verir; azaltılmış harekette anında */
  var atla=d.getElementById('li-arac-paylas');
  if(atla)atla.addEventListener('click',function(){if(kart.hidden)return;var az=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    try{h.focus({preventScroll:true})}catch(_f){h.focus()}if(kart.scrollIntoView)kart.scrollIntoView({block:'start',behavior:az?'auto':'smooth'})});
  /* dalga1a + dalga3a: birincil düğme ekrandayken "Paylaş ↓" gidecek yer göstermez, gizlenir. Kartın başı görünüp düğme aşağıda kaldıkça durur.
     İzlenen, kartın o anki [data-birincil] öğeleridir (paylaş, kuyrukta gör, yeniden aç, hesap bağla, hata kutusunun eylemi, metni kopyala);
     gizli olan "ekranda değil" bildirir. Birincil eklenince, kalkınca ya da çerez bandı açılıp kapanınca gözlemci yeniden kurulur; ilk
     bildirimi hepsini birlikte verir, arada durum değişmez. Alttaki 112 px: alt gezinme (56) + düğmenin boyu; üstüne bandın boyu.
     Odak "Paylaş ↓"daysa body'ye düşmez, kart başlığına geçer (sayfa kaymaz). */
  if(atla&&window.IntersectionObserver){
    var goz=null,gozL=[],gozPay=-1,gozZ=0,kok=d.documentElement;
    var gozKur=function(){
      var l=[].slice.call(kart.querySelectorAll('[data-birincil]')),pay=112+Math.ceil(parseFloat(getComputedStyle(kok).getPropertyValue('--cerez-h'))||0);
      if(goz&&pay===gozPay&&l.length===gozL.length&&l.every(function(x,i){return x===gozL[i]}))return;
      if(goz)goz.disconnect();gozL=l;gozPay=pay;
      var gorBir=[];
      goz=new window.IntersectionObserver(function(b){
        b.forEach(function(e){gorBir=gorBir.filter(function(x){return x!==e.target});if(e.isIntersecting)gorBir.push(e.target)});
        if(!gorBir.length){atla.removeAttribute('data-kart-ekranda');return}
        if(d.activeElement===atla)try{h.focus({preventScroll:true})}catch(_f){h.focus()}
        atla.setAttribute('data-kart-ekranda','');
      },{rootMargin:'0px 0px -'+pay+'px 0px'});
      l.forEach(function(x){goz.observe(x)});
    };
    gozKur();
    if(window.MutationObserver){
      new MutationObserver(gozKur).observe(kart,{childList:true,subtree:true,attributes:true,attributeFilter:['data-birincil']});
      new MutationObserver(function(){clearTimeout(gozZ);gozZ=setTimeout(gozKur,150)}).observe(kok,{attributes:true,attributeFilter:['class','style']});
    }
  }

  var liste=null,listeIstendi=false,listeGeldi=false,is=false,anahtar=null,yol='hizli',kilitli=false,ekKayip=null,tarihH=false,tarihKutu=null,kutuBagli=null;
  /* li2ux4 Y-1: medyalı gönderi en çok kaç gün sonrasına planlanır; publish-media.js MEDIA_PLAN_DAYS ile aynı, sunucu max_days dönerse o yazılır */
  var medyaGun=6;
  /* L6 C4-1: yayinlar[anahtar] = o taslağın son başarılı otomatik paylaşımı {metin, jid, ms, dustu, tur:'hemen'|'plan'} (tur yoksa özet nötr); aynı taslak (anahtar + metin)
     gösterildikçe kart özettedir (inceleme #1: sekme değişip dönünce de; ikinci Yayınla aynı taslakta yok). iptalde[jid] = cancel sürüyor */
  var yayinlar={},iptalde={};
  function otoMu(){return yol==='oto'&&!kilitli&&!yf.hidden}
  k.otoMu=otoMu;
  /* segment (APG Radio Group): ok tuşları/Home/End seçer ve odaklar; kilitli seçenek odak alır ama seçilmez, bilgi kutusunu açar */
  function yolSec(b,odakla){
    if(b===kOto&&kilitli){kb.hidden=false;if(odakla)b.focus();return}
    [kHizli,kOto].forEach(function(x){var bu=x===b;x.setAttribute('aria-checked',bu?'true':'false');x.tabIndex=bu?0:-1});
    kb.hidden=true;if(odakla)b.focus();
    var y=b.getAttribute('data-deger');if(y!==yol){yol=y;hataYaz('');if(odakla)sonucSil();hzTemizle();durumYaz()}
  }
  seg.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[role="radio"]');if(!is&&b&&seg.contains(b))yolSec(b,true)});
  seg.addEventListener('keydown',function(ev){
    var l=[kHizli,kOto],i=l.indexOf(d.activeElement),y=-1,t=ev.key;if(is||i<0)return;
    if(t==='ArrowRight'||t==='ArrowDown')y=(i+1)%l.length;else if(t==='ArrowLeft'||t==='ArrowUp')y=(i+l.length-1)%l.length;
    else if(t==='Home')y=0;else if(t==='End')y=l.length-1;
    else if(t===' '||t==='Enter'){ev.preventDefault();yolSec(l[i],true);return}
    if(y>-1){ev.preventDefault();yolSec(l[y],true)}
  });
  /* kit aria-disabled seçeneğin tıklamasını yakalama aşamasında durdurur: deneme dokunma (pointerdown) ve odakla anlaşılır */
  function kilitDene(){if(kilitli)kb.hidden=false}
  kOto.addEventListener('pointerdown',kilitDene);kOto.addEventListener('focus',kilitDene);
  function kilitKur(){
    kOto.setAttribute('aria-disabled','true');kOto.setAttribute('aria-describedby',kb.id);kOto.insertBefore(ikon('kilit'),kOto.firstChild);
    kOto.appendChild(d.createTextNode(' '));kOto.appendChild(el('span','ck-rozet li-yy-pro','Pro'));
    yolSec(kHizli,false);
  }
  /* li2ux4: tarih hatası (tarih=true) alanın hemen altında durur, öteki alan hataları eylem satırının üstünde */
  function hataYaz(m,odak,tarih){
    tarihH=!!(m&&tarih);
    if(tarihH){if(zf.nextSibling!==hata)kart.insertBefore(hata,zf.nextSibling)}else if(hata.nextSibling!==cikti)kart.insertBefore(hata,cikti);
    if(hata.textContent!==(m||''))hata.textContent=m||'';hata.hidden=!m;tarihBagla();if(m&&odak&&odak.focus)odak.focus()}
  /* li2ux4 Y-1 + CK-15: plan sınırı medyaya göre; "geçti", "çok yakın" ve "çok ileri" ayrı nedenler. 1 dakikalık pay dakika yuvarlaması içindir */
  function medyaliMi(){return !!medyaDurum().f}
  function tarihNeden(){
    var ms=istOku(ti.value).ms,s=Date.now();if(!(ms>0))return 'bos';if(ms<=s)return 'gecmis';if(ms<s+ERKEN-60000)return 'yakin';
    return ms>s+(medyaliMi()?medyaGun:GUN)*GUN_MS-60000?'uzak':'';
  }
  function uzakMetni(medyali){return medyali?T('Medyalı gönderi en fazla '+medyaGun+' gün sonrasına planlanabilir. Daha yakın bir gün seç.','A post with media can be scheduled at most '+medyaGun+(medyaGun===1?' day':' days')+' ahead. Pick a closer day.')
    :T('En fazla '+GUN+' gün sonrası seçilebilir. Daha yakın bir gün seç.','You can pick at most '+GUN+' days ahead. Pick a closer day.')}
  function tarihMetni(n){
    return !n?'':n==='bos'?T('Gün ve saati seç.','Pick a day and time.'):n==='gecmis'?T('Bu saat geçti. İleri bir saat seç.','This time has passed. Pick a later time.')
      :n==='yakin'?T('Bu saat çok yakın. En az 5 dakika sonrasını seç.','This time is too soon. Pick a time at least 5 minutes from now.'):uzakMetni(medyaliMi());
  }
  /* L6: sonuç kutusu boşalır (özet ya da hata). Özet yayinlar[anahtar]'dan çizilir; kayıt yalnız metin değişince ya da geri alınınca silinir */
  function sonucSil(){tarihKutu=kutuBagli=null;while(cikti.firstChild)cikti.removeChild(cikti.firstChild)}
  /* sonuç kutusu "bu metin zaten kuyrukta" mı */
  var kuyrukMetin=null;
  function kuyruktaMi(){return !!cikti.querySelector('a.li-yy-kuyruga')}
  function kuyruktaSil(){if(!is&&kuyruktaMi())sonucSil()}
  function yayinda(){var y=anahtar!==null&&yayinlar[anahtar];return y&&y.metin===k.metin()?y:null}
  function ozetMi(){return !!yayinda()}
  function kutuKur(tur,cls){
    var b=el('div','ck-uyari '+(tur?'ck-uyari--'+tur+' ':'')+cls),g=el('div','ck-uyari__govde');b.appendChild(g);sonucSil();cikti.appendChild(b);return g;
  }
  /* C4-1: başlık + (medya yüklemesi kapalıysa) yalnız metin notu + yeniden yayınlama kuralı. Kuyruk bağlantısı kutuda değil, birincilde (kg;
     başlığı aria-describedby ile okur). li2ux2 CK-3: başlık zaman türünü söyler; tür yoksa nötr. Y-2: saat geçince sonuç bilinmez, kuyruğa yollar */
  function ozetBaslik(y){
    if(y.ms<=Date.now())return T('Yayın saati geçti, sonucu kuyrukta gör','The publish time has passed; see the result in the queue');
    if(y.tur==='hemen')return T('Yayına alındı · 2 dakika içinde paylaşılır','Queued · it will be posted within 2 minutes');
    return (y.tur==='plan'?T('Planlandı · ','Scheduled · '):T('Kuyruğa eklendi · ','Added to the queue · '))+istYaz(y.ms);
  }
  var ozetZ=null;
  var DUSTU=T('Medya yükleme şu an kapalı; gönderi yalnız metinle eklendi.','Media upload is off right now; the post was added with the text only.');
  function ozetYaz(){
    var y=yayinda(),kalan=y.ms-Date.now(),g=kutuKur(y.dustu?'uyari':kalan>0?'ok':'','li-yy-ozet');g.parentNode.id=on+'ozet';
    var oh=el('p','ck-uyari__baslik li-yy-ozet-h',ozetBaslik(y));oh.id=on+'ozet-h';g.appendChild(oh);
    if(y.dustu)g.appendChild(el('p','ck-uyari__metin',DUSTU));
    var on2=el('p','ck-uyari__metin li-yy-ozet-neden',T('Aynı metin iki kez yayınlanmaz; metni değiştirirsen yeniden yayınlayabilirsin.','The same text isn’t posted twice; edit the text to publish it again.'));
    on2.id=on+'ozet-neden';g.appendChild(on2);
    /* saat gelince başlık kendiliğinden yenilenir */
    clearTimeout(ozetZ);if(kalan>0&&kalan<ZAMAN_MAX)ozetZ=setTimeout(function(){if(ozetMi()&&cikti.firstChild)ozetYaz()},kalan+50);
  }
  /* C4-2: tek hata yeri (L2 #li-arac-durum ile aynı kalıp): ck-uyari--hata + ck-durum__kod + tek eylem; kutuya rol yok, metin tek S.durum
     ile bir kez duyurulur. Eylem: yol kodunda yolBag; iş açılmadan (ac/medya) yeniden denenebilir kodda "Tekrar dene"; iş kuyrukta kaldıysa
     (gonder/onay) ya da aynı metin zaten planlıysa (duplicate) kuyruk bağlantısı. Mevcut hata metinleri aynen. */
  var TEKRAR=['network','server','json','hazirla','rid'];
  function tekrarMi(x){return TEKRAR.indexOf(x.kod)>=0||(x.durum>=500&&!HATA[x.kod])}
  /* kod satırı: sunucunun kodu; tanınmayan kodda HTTP durumu da (metne "(Kod: 500)" eklenmez, kod tek yerde) */
  function kodYaz(x){return x.kod+(!HATA[x.kod]&&x.durum>0?' · '+x.durum:'')}
  /* gönderim sürerken başka taslağa geçildi ya da taslaklar yenilendi mi (ek değişimi sayılmaz: aynı gönderi) */
  function ayniTaslak(a){function b(v){return String(v).split('|').slice(0,2).join('|')}return b(a)===b(anahtar)}
  /* taslağın sekmedeki adı; gönderim başlarken okunur */
  function taslakAdi(){var s=d.getElementById('sekme-'+k.sira()),t=s&&s.firstChild;return t&&t.nodeType===3?t.nodeValue:''}
  /* li2ux4 inceleme: hata ekrandaki taslağın değilse kartına yazılmaz; toast adıyla söyler. "Tekrar dene" yok: ekrandaki taslağı gönderirdi */
  function baskaHata(x,bas,ad,m){
    var a=yolBag(x.kod),yeni=String(bas).split('|')[0]!==String(anahtar).split('|')[0],h=a?a.href:x.asama==='onay'||x.asama==='gonder'||x.kod==='duplicate'?KUYRUK:'';
    var o={tur:'hata',metin:(yeni?T('Önceki taslak','The previous draft'):ad?T('“'+ad+'” taslağı','The “'+ad+'” draft'):T('Öteki taslak','The other draft'))+T(' paylaşılamadı. ',' couldn’t be posted. ')+m};
    if(h){o.eylem=a?a.textContent:KUYRUK_AD;o.eylemFn=function(){location.href=h}}
    toastAc(o);
  }
  /* g: gönderimin kendisi {bas, ad, medyali}; ekrandaki taslak bu arada değişmiş olabilir. true dönerse odak tarih alanına geçer */
  function hataGoster(x,g0){
    var kal=x.kod==='changed'?'':x.asama==='onay'?T(' Onay bekliyor olarak kuyrukta kaldı.',' It stayed in the queue awaiting approval.'):x.asama==='gonder'?T(' Taslak kuyrukta kaldı.',' The draft stayed in the queue.'):'';
    /* li2ux4 Y-1: sunucu plan sınırını söylediyse (max_days) ekrandaki sayı da odur */
    var gun=Number(x.max_days),sinir=x.kod==='run_at'&&gun>0&&gun<100&&g0.medyali;if(sinir)medyaGun=Math.floor(gun)||1;
    var neden=sinir?uzakMetni(true):hataMetni(x.kod,x.durum,true);
    if(!ayniTaslak(g0.bas)){baskaHata(x,g0.bas,g0.ad,neden);return false}
    /* düzeltilecek yer tarih alanıysa neden orada yazar (role=alert duyurur) ve tarih düzelince kalkar; kutu yalnız işin nerede kaldığını söyler */
    var alanda=sinir&&zPlan.checked&&tarihNeden()==='uzak',tek=x.asama==='onay'?T('Gönderi onay bekliyor olarak kuyrukta kaldı.','The post stayed in the queue awaiting approval.')
      :x.asama==='gonder'?T('Gönderi taslak olarak kuyrukta kaldı.','The post stayed in the queue as a draft.'):'';
    if(alanda){hataYaz(uzakMetni(true),null,true);if(!tek)return true}
    var m=alanda?tek:neden+kal,g=kutuKur('hata','li-yy-hk'),mp=el('p','ck-uyari__metin',m);
    g.appendChild(mp);
    if(x.kod==='run_at'&&!alanda)tarihKutu=function(){if(tek)mp.textContent=tek;else sonucSil()};
    var kd=el('p','ck-durum__kod',T('Kod: ','Code: ')+kodYaz(x));g.appendChild(kd);
    var a=yolBag(x.kod),ac=x.asama==='ac'||x.asama==='medya';
    if(!a&&ac&&tekrarMi(x)){a=dugme('btn-cizgi btn-kucuk li-yy-tekrar',null,T('Yeniden dene','Try again'));
      /* kutu yeniden kurulurken odak kaybolmasın: düğme silinmeden önce birincile geçer (meşgulken aria-busy okur) */
      a.addEventListener('click',function(){if(is||!otoMu())return;hataYaz('');gb.focus();otoPaylas()})}
    else if(!a&&(!ac||x.kod==='duplicate'))a=kuyrukBag();
    /* li2ux2 CK-18: hesap bağlı değilken sıradaki iş bağlamaktır: "Hesap bağla" düğme olur ve birincildir (DOM'da gb'den önce) */
    /* dalga1a: aynı metin zaten kuyruktaysa sıradaki iş kuyruktur; paylaş düğmesi aynı yanıtı alırdı (metin ya da saat değişince kutu kalkar) */
    var kuyrukta=!!a&&x.kod==='duplicate'&&g0.metin===k.metin();
    if(kuyrukta){a.className='btn btn-ana li-yy-bir li-yy-kuyruga';a.setAttribute('data-birincil','');kuyrukMetin=g0.metin}
    var bagla=!!a&&(x.kod==='not_connected'||x.kod==='not_found'||x.kod==='reconnect_required');
    if(bagla){a.className='btn btn-ana li-yy-bir';a.setAttribute('data-birincil','')}
    /* li2ux9: iş kuyrukta kaldıysa hesap bağlanınca kutu silinmez: gönderi orada bekliyor, sıradaki iş kuyrukta sürdürmek (paylaş
       düğmesi aynı metinden ikinci iş açardı). Aynı düğme kuyruğa döner ve birincil kalır; odağı kaybolmaz */
    if(bagla&&tek)kutuBagli=function(){
      g.parentNode.className='ck-uyari ck-uyari--uyari li-yy-hk';mp.textContent=tek;g.removeChild(kd);a.textContent=KUYRUK_AD;a.href=KUYRUK;return tek};
    if(a){var e=el('div','ck-uyari__eylem');e.appendChild(a);g.appendChild(e)}
    /* değişen iş kuyrukta duruyor: odak düğmede kalsaydı ikinci Enter aynı gönderiyi yeniden açardı; hesap bağlı değilken de aynı
       başarısız isteği yinelerdi, odak yeni birincile geçer */
    if(a&&(bagla||kuyrukta||x.kod==='changed')&&d.activeElement===gb)a.focus();
    S.durum(m);
    return alanda;
  }
  function hzTemizle(){while(hz.firstChild)hz.removeChild(hz.firstChild);hz.hidden=true;kopyaDuzen(true)}
  function sinirYaz(){
    var md=medyaliMi(),m=md?T('İstanbul saati (GMT+3). En erken 5 dakika sonrası; medya ekli olduğu için en geç '+medyaGun+' gün içinde.','Istanbul time (GMT+3). At least 5 minutes from now, at most '+medyaGun+(medyaGun===1?' day':' days')+' ahead because the post has media.'):IP_METIN;
    ti.min=istDeger(Date.now()+ERKEN);ti.max=istDeger(Date.now()+(md?medyaGun:GUN)*GUN_MS-60000);if(tip.textContent!==m)tip.textContent=m;
  }
  /* li2ux4 CK-17: gönderim sürerken yol, zaman ve biçim seçilemez; giden gönderi ekranda yazandır. Odak kilitlenen seçimdeyse paylaş
     düğmesine geçer (düğme aria-disabled + aria-busy: odakta kalır, ikinci tık istek açmaz) */
  function mesgul(v){
    is=v;var ae=d.activeElement,l=[zHemen,zPlan,ti,bPdf,bCoklu];
    pasif(gb,v);if(v)gb.setAttribute('aria-busy','true');else gb.removeAttribute('aria-busy');
    if(v&&(l.indexOf(ae)>=0||ae===kHizli||ae===kOto))gb.focus();
    l.forEach(function(x){x.disabled=v});pasif(kHizli,v);pasif(kOto,v||kilitli);
    if(!v){asamaYaz('');gbEtiket()}
  }
  function asamaYaz(m){asP.textContent=m;asP.hidden=!m}
  /* L4 C1-1: hızlı paylaşımda kartın tek durum satırı; ek ya da stok fotoğraf varsa ne ineceği aynı cümlenin sonuna eklenir */
  function hizliMetni(){
    /* L4 notu: ek bu tarayıcıda bulunamadıysa (paylaşımda ekDosya boş döndü) aynı taslakta "Ekli … iner" denmez */
    var e=ekKayip!==null&&ekKayip===anahtar?null:k.ek(),f=k.foto(),m=T('Metni kopyalar, LinkedIn’i yeni sekmede açar; orada yapıştırıp paylaşırsın.','Copies the text and opens LinkedIn in a new tab; paste it there and post.');
    if(e&&e.tur==='karusel'&&kareSay(e)>1)m+=T(' Ekli karusel PDF olarak iner.',' The attached carousel downloads as a PDF.');
    else if(e&&e.tur==='video')m+=T(' Ekli video iner.',' The attached video downloads.');
    else if(e&&e.tur==='belge')m+=T(' Ekli PDF belgesi iner.',' The attached PDF document downloads.');
    else if(e)m+=T(' Ekli görsel iner.',' The attached image downloads.');
    else if(f&&!k.ek())m+=T(' Stok fotoğrafı, paylaşınca çıkan “Fotoğrafı aç” bağlantısından kaydedersin.',' Save the stock photo from the “Open the photo” link that appears after you share.');
    return m;
  }
  /* L5 C3-2: otomatikte tek yardım satırı (giriş + medya çelişmez); medya cümlesi yalnız ek ya da stok fotoğraf varken. İnceleme #4: zaman
     söylenmez ("Ne zaman?" altındaki Hemen/Planla satırı söyler; "seçtiğin saatte" + "Hemen: 2 dakika" çelişiyordu) */
  var OTO_BAS=T('Bağlı LinkedIn hesabında kendiliğinden yayınlanır.','Posted automatically on your connected LinkedIn account.');
  /* li2ux9 CK-8: hesap satırı. Alan gelmediyse (eski worker) ya da tanınmıyorsa null: kart bugünkü gibi. Durum bayat olabilir, paylaş
     düğmesi kapanmaz; son söz sunucuda. Hata kutusu kendi bağlantısını gösterirken satırın düğmesi ve aynı cümle yinelenmez */
  var hesap=null,HESAP_DURUM=['bagli','yok','yeniden'];
  function hesapOku(v){var h=v&&v.li_hesap;hesap=h&&HESAP_DURUM.indexOf(h.durum)>=0?{ad:typeof h.ad==='string'?h.ad.trim():'',durum:h.durum}:null}
  function kutuBaglar(){return !!cikti.querySelector('a.li-yy-bir')&&!kuyruktaMi()}
  function hesapYaz(oto){
    var g=oto&&!!hesap&&!ozetMi(),x=g?hesap.durum:'',b=x==='bagli',y=x==='yeniden';hs.hidden=!g;
    if(!kilitli)kOto.setAttribute('aria-describedby',(g?hsAd.id+' '+hsD.id+' ':'')+medP.id);
    if(!g){hb.hidden=true;return}
    hsAd.textContent=hesap.ad||(b?T('LinkedIn hesabın','Your LinkedIn account'):T('LinkedIn hesabı','LinkedIn account'));
    hsD.className='ck-rozet'+(b?' ck-rozet--ok':y?' ck-rozet--uyari':'');
    hsD.textContent=b?T('Bağlı','Connected'):y?T('Yetki yenilenmeli','Needs re-authorisation'):T('Bağlı değil','Not connected');
    hb.textContent=y?T('Yeniden bağla','Reconnect'):T('Hesap bağla','Connect account');
    if((b||kutuBaglar())&&d.activeElement===hb)gorunen().focus();
    hb.hidden=b||kutuBaglar();
  }
  function otoBas(){
    if(!hesap||hesap.durum==='bagli')return OTO_BAS;
    if(kutuBaglar())return '';
    return hesap.durum==='yok'?T('Otomatik yayınlamak için önce LinkedIn hesabını bağla.','Connect your LinkedIn account first to post automatically.')
      :T('Otomatik yayınlamak için LinkedIn hesabını yeniden bağla.','Reconnect your LinkedIn account to post automatically.');
  }
  /* bağlama başka sekmede ya da geri tuşuyla bittiyse satır güncellenir: yalnız hesap bağlı değilken, her dönüşte tek istek */
  var hesapSor=false;
  function hesapYenile(){
    if(hesapSor||is||!hesap||hesap.durum==='bagli'||kart.hidden||!otoMu()||!jeton())return;hesapSor=true;
    api('GET','/publish/jobs').then(function(y){
      hesapSor=false;var v=y&&y.data;if(is||!v||!v.ok||!v.li_hesap)return;
      hesapOku(v);var bagli=!!hesap&&hesap.durum==='bagli',kal='';
      if(bagli&&kutuBagli){kal=' '+kutuBagli();kutuBagli=null}
      else if(bagli&&kutuBaglar()){var od=cikti.contains(d.activeElement);sonucSil();if(od)gorunen().focus()}
      durumYaz();
      /* WCAG 4.1.3: durum sayfa yenilenmeden değişti; geçişte bir kez duyurulur */
      if(bagli)S.durum(T('LinkedIn hesabı bağlandı.','LinkedIn account connected.')+kal);
    },function(){hesapSor=false});
  }
  d.addEventListener('visibilitychange',function(){if(d.visibilityState==='visible')hesapYenile()});
  if(window.addEventListener)window.addEventListener('pageshow',function(e){if(e.persisted)hesapYenile()});
  function medyaYaz(){
    var oto=otoMu(),md=oto?medyaDurum():null,ob=otoBas(),m=!oto?hizliMetni():md.neden==='yok'?ob:(ob?ob+' ':'')+otoMedyaMetni(md);
    /* C8-1: karusel biçimi seçilirken medya açıklaması seçimin altında tek satır (bIp); yardım satırında yalnız giriş cümlesi kalır */
    if(oto&&!bf.hidden){bIp.textContent=otoMedyaMetni(md);m=ob}
    /* li2ux2: hızlı paylaş sonucu görünürken adımlar konuşur; bu satır artık görünmeyen paylaş düğmesini anlatır */
    medP.textContent=m;medP.hidden=!m||(!oto&&!hz.hidden);
    belgeYaz(oto&&md.f==='document'?md.e:null);
  }
  /* L6 C8-2: PDF biçiminde giden belge başlığı salt okunur (metin değişince güncellenir); yeri seçimin içi ya da medya satırının altı */
  function belgeYaz(e){
    bbP.hidden=!e;if(!e)return;
    var yer=bf.hidden?kart:bf,once=bf.hidden?medP.nextSibling:null;
    if(bbP.parentNode!==yer||(once&&bbP!==once))yer.insertBefore(bbP,once);
    bbP.textContent=T('Belge başlığı (metnin ilk satırı): ','Document title (first line of the text): ');
    bbP.appendChild(el('span','li-yy-belge-ad',belgeBaslik(k.metin(),e)));
  }
  /* otomatik kanalda medya: liste media_upload:true ve li_formats biçimi içeriyorsa gider */
  function liAcik(f){return !!(liste&&liste.media_upload&&Array.isArray(liste.li_formats)&&liste.li_formats.indexOf(f)>=0)}
  function kareSay(e){return Number(e&&e.sayfa)||0}
  function cokluOlur(e){return kareSay(e)>=2&&kareSay(e)<=LI_COKLU&&liAcik('multi_image')}
  function bicimSec(e){
    if(!e)return null;
    if(e.tur==='video')return 'video';
    if(e.tur==='belge')return 'document';
    if(e.tur!=='karusel')return null;
    if(kareSay(e)<=1)return 'image';
    if(bCoklu.checked&&cokluOlur(e))return 'multi_image';
    return liAcik('document')||!cokluOlur(e)?'document':'multi_image';
  }
  /* {f: LinkedIn biçimi ya da null (yalnız metin), neden, e} */
  function medyaDurum(){
    var e=k.ek();
    if(!e)return {f:null,neden:k.foto()?'foto':'yok',e:null};
    var f=bicimSec(e);
    /* inceleme #9: ek listesiyle (studyo-linkedin.js ekKural) aynı ölçüt; adı .mov/.webm olan dosya mime'ı mp4 görünse de MP4 sayılmaz */
    if(f==='video'&&(!/^video\/mp4\b/i.test(String(e.mime||''))||videoBicim(e)))return {f:null,neden:'mp4degil',e:e};
    /* L6 C8-3: 25 MB üstü video/PDF yüklenmez (yukle 'size' ile reddederdi); önceden söylenir, birincil etkin kalır (yalnız metin bilinçli).
       Karusel PDF'inin boyutu dönüşümden sonra belli olur: mevcut 'size' hata dalı kalır */
    if((e.tur==='video'||e.tur==='belge')&&Number(e.boyut)>MEDYA_MAX)return {f:null,neden:'buyuk',e:e};
    if(!f||!liAcik(f))return {f:null,neden:'kapali',e:e};
    return {f:f,neden:'',e:e};
  }
  /* L7 notu: MOV (video/quicktime) da otomatik paylaşımda gitmez; uyarı biçimin adını söyler (WebM / MOV) */
  function videoBicim(e){var m=String(e&&e.mime||''),a=String(e&&e.ad||'');
    if(/quicktime/i.test(m)||/\.mov$/i.test(a))return 'MOV';if(/webm/i.test(m)||/\.webm$/i.test(a))return 'WebM';return ''}
  function otoMedyaMetni(md){
    if(md.neden==='foto')return T('Stok fotoğraf otomatik paylaşımda gönderilmez; yalnız metin gider.','The stock photo is not sent by auto-post; only the text goes.');
    if(md.neden==='mp4degil'){var bc=videoBicim(md.e);
      return T('Bu video '+(bc?bc+', MP4 değil':'MP4 değil')+'; LinkedIn otomatik paylaşımı yalnız MP4 alır, bu yüzden yalnız metin gider. Videoyu MP4 olarak dışa aktar ya da “Kendin paylaş”ı seç.','This video is '+(bc?'a '+bc+' file, not MP4':'not MP4')+'; LinkedIn auto-post only takes MP4, so only the text goes. Export the video as MP4 or choose “Post yourself”.')}
    if(md.neden==='buyuk')return md.e.tur==='video'?T('Video 25 MB’tan büyük; otomatik paylaşımda yalnız metin gider. Kendin paylaşırsan video iner.','The video is larger than 25 MB; auto-post sends the text only. If you post yourself, the video downloads.')
      :T('PDF 25 MB’tan büyük; otomatik paylaşımda yalnız metin gider. Kendin paylaşırsan PDF iner.','The PDF is larger than 25 MB; auto-post sends the text only. If you post yourself, the PDF downloads.');
    if(md.neden==='kapali')return T('LinkedIn’e medya gönderimi henüz açık değil; otomatik paylaşımda yalnız metin gider.','Sending media to LinkedIn is not open yet; auto-post sends the text only.');
    if(md.f==='video')return T('Ekli video (MP4) gönderiyle birlikte yüklenir.','The attached video (MP4) is uploaded with the post.');
    if(md.f==='image')return T('Ekli görsel gönderiyle birlikte yüklenir.','The attached image is uploaded with the post.');
    if(md.f==='multi_image')return T(kareSay(md.e)+' görsel çoklu görsel gönderisi olarak yüklenir.','The '+kareSay(md.e)+' images are uploaded as a multi-image post.');
    if(md.e.tur==='karusel')return T('Görseller tek PDF belgeye çevrilip yüklenir; LinkedIn’de kaydırmalı karusel olarak görünür.','The images are combined into one PDF document and uploaded; it shows as a swipeable carousel on LinkedIn.');
    return T('Ekli PDF belge olarak yüklenir; LinkedIn’de kaydırmalı karusel olarak görünür.','The attached PDF is uploaded as a document; it shows as a swipeable carousel on LinkedIn.');
  }
  function bicimYaz(oto){
    var e=k.ek(),cok=oto&&e&&e.tur==='karusel'&&kareSay(e)>1,iki=cok&&cokluOlur(e)&&liAcik('document');
    bf.hidden=!iki;
  }
  /* gb: iş sürerken, metin sınırı aşınca ya da bu taslak az önce yayına alındıysa (L6 özet) aria-disabled; görünür neden aria-describedby.
     li2ux2: kg / lr / gb'den yalnız biri görünür; gizlenen odaktaysa odak görünene geçer */
  function gorunen(){return ozetMi()&&!is?kg:!is&&!otoMu()&&!hz.hidden?lr:gb}
  function gbYaz(u){
    var uz=(u==null?uzunluk(k.metin()):u)>LIM,oz=ozetMi(),g=gorunen(),ae=d.activeElement;uzP.hidden=!uz;pasif(gb,is||uz||oz);
    [gb,kg,lr].forEach(function(x){x.hidden=x!==g});if(ae&&ae!==g&&(ae===gb||ae===kg||ae===lr))g.focus();
    var v=(gb.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==uzP.id});
    if(uz)v.push(uzP.id);
    if(v.length)gb.setAttribute('aria-describedby',v.join(' '));else gb.removeAttribute('aria-describedby');
  }
  function durumYaz(){
    var oto=otoMu(),u=uzunluk(k.metin());
    /* L6 C4-1: özetteyken kartın seçimleri (yol, zaman, biçim, medya satırı) gizli: kart yalnız özet + [Diğer ⋯] [birincil] */
    var oz=ozetMi(),ae=d.activeElement;kart.className='li-yayin'+(oz?' li-yy--ozet':'');
    gbYaz(u);
    /* odak gizlenen bir seçimdeyse (segment, Ne zaman?) kaybolmaz: görünen birincile geçer */
    if(oz&&ae&&kart.contains(ae)&&!ey.contains(ae)&&!cikti.contains(ae))gorunen().focus();
    bicimYaz(oto);
    zf.hidden=!oto;
    tk.hidden=!zPlan.checked;hemenP.hidden=zPlan.checked;
    if(oto&&zPlan.checked){sinirYaz();if(!ti.value)ti.value=istDeger(Date.now()+60*60000);farkYaz();
      /* li2ux4 Y-1: seçili gün, sonradan eklenen medyayla sınırı aşarsa neden hemen görünür (sonuç kutusu varken kutu söyler) */
      if(!is){if(oz){if(tarihH)hataYaz('')}else if(tarihH||(hata.hidden&&!cikti.firstChild&&tarihNeden()==='uzak'))tarihDenet()}}
    gbEtiket(oto);
    hesapYaz(oto);medyaYaz();
    if(k.yolYaz)k.yolYaz(oto);
  }
  /* L5 C3-3: birincil fiil + sonuç: "Şimdi yayınla" / "24 Ara 10:00’da yayınla"; tarih düzenlenirken güncellenir (boşsa genel ad) */
  function gbMetin(oto){
    if(!oto)return T('LinkedIn’de paylaş','Share on LinkedIn');
    if(!zPlan.checked)return T('Şimdi yayınla','Publish now');
    /* li2ux4 CK-14: geçersiz tarih düğmede söz verilmez */
    if(tarihNeden())return T('Planla','Schedule');
    var z=kisaTarih(istOku(ti.value).ms);return EN?'Publish on '+z.g+' at '+z.s:z.g+' '+z.s+'’'+bulunmaEki(z.s)+' yayınla';
  }
  /* li2ux4 CK-16: gönderim sürerken ad değişmez (taslak sekmesi değişse de) */
  function gbEtiket(oto){var sp=gb.querySelector('span'),m;if(is||!sp)return;m=gbMetin(oto==null?otoMu():oto);if(sp.textContent!==m)sp.textContent=m}
  /* li2ux4 CK-13: hata görünürken tarih her değiştiğinde yeniden bakılır; düzeldiği anda kalkar */
  function tarihDenet(){hataYaz(tarihMetni(tarihNeden()),null,true)}
  /* kutudaki tarih nedeni de seçilen tarih değişince geçersizdir */
  function tarihDegisti(){var f=tarihKutu;kuyruktaSil();gbEtiket();farkYaz();if(tarihH)tarihDenet();if(f){tarihKutu=null;f()}}
  ti.addEventListener('input',tarihDegisti);ti.addEventListener('change',tarihDegisti);
  [zHemen,zPlan].forEach(function(x){x.addEventListener('change',kuyruktaSil)});
  [zHemen,zPlan,bPdf,bCoklu].forEach(function(x){x.addEventListener('change',function(){hataYaz('');durumYaz()})});

  /* GET /publish/jobs: kart ilk görünür olduğunda, oturum varsa bir kez; hata sessiz (yalnız hızlı paylaş) */
  /* plan_required (Basic) platform listesinden bağımsız okunur: kuyruk öğesi de ona bağlı (C5-2) */
  function listeYaz(){
    if(listeIstendi||!jeton())return;listeIstendi=true;
    /* inceleme #10: liste isteği asılı kalırsa kuyruk girişi sonsuza dek gizli kalmaz; LISTE_BEKLE sonra okunamamış sayılır (Basic
       yanıtı sonradan gelirse kuyrukYaz yine gizler) */
    setTimeout(function(){if(!listeGeldi){listeGeldi=true;kuyrukYaz()}},LISTE_BEKLE);
    listeAl().then(function(y){
      var v=y&&y.data;listeGeldi=true;kilitli=!!(v&&v.ok&&v.plan_required);
      if(v&&v.ok&&Array.isArray(v.platforms)&&v.platforms.indexOf('linkedin')>=0){liste=v;yf.hidden=false;hesapOku(v);if(kilitli)kilitKur()}
      kuyrukYaz();durumYaz();
    },function(){listeGeldi=true;kuyrukYaz()});
  }

  /* köprü: metin / sekme / ek / görsel değişince studyo-linkedin.js çağırır (odak çalınmaz) */
  function yenile(){
    var gor=!!k.var();kart.hidden=!gor;if(!gor)return;
    listeYaz();
    var e=k.ek(),id=k.taslakId(),yeni=String(k.nesil?k.nesil():'')+'|'+String(k.sira())+'|'+(id||'')+'|'+(e&&e.id||'');
    if(anahtar!==null&&yeni!==anahtar&&!is){sonucSil();hzTemizle();hataYaz('')}
    anahtar=yeni;
    /* L6 C4-1: aynı taslağın metni değişti: o taslağın özeti kalkar, birincil yeniden etkin (aynı metne dönmek geri getirmez). Sekme, nesil
       ya da ek değişince kayıt durur; aynı taslağa dönünce özet yeniden çizilir (inceleme #1). Açık Geri al toast'u eski işi geri alır */
    var y=yayinlar[anahtar];
    if(y&&!is&&y.metin!==k.metin()){delete yayinlar[anahtar];sonucSil()}
    if(kuyrukMetin!==k.metin())kuyruktaSil();
    /* li2ux2: hızlı paylaştan sonra metin değiştiyse adımlar (panodaki eski metin) kalkar, birincil yine paylaş */
    if(!is&&!hz.hidden&&hzMetin!==k.metin())hzTemizle();
    if(!is&&ozetMi()&&!cikti.firstChild)ozetYaz();
    kuyrukYaz();
    durumYaz();
  }
  /* "Diğer ⋯" menüsü yalnız kuyruk öğesi varken. C5-2: plan kilidinde yok; oturum varken liste gelene kadar gösterilmez (Basic'te bir an
     görünüp kaybolmaz). Liste okunamazsa önceki gibi görünür. */
  function kuyrukYaz(){
    var e=k.ek(),kh=kilitli||(!listeGeldi&&!!jeton())?null:kuyrukHref(k.taslakId(),e&&e.id);
    if(kh)kq.href=kh;else kq.removeAttribute('href');
    dm.hidden=!kh;
    var fk=!!kh&&!!(k.farkli&&k.farkli());kqNot.hidden=!fk;if(fk)kq.setAttribute('aria-describedby',kqNot.id);else kq.removeAttribute('aria-describedby');
  }

  /* kuyruk bağlantısı: taslak (?taslak= / ?draft=) ve/veya stüdyo eki (?ek=, kuyruk formu ön seçer); ek varsa form açık gelir */
  function kuyrukHref(id,ekId){
    var q=[];if(id)q.push((EN?'draft=':'taslak=')+id);if(ekId)q.push('ek='+encodeURIComponent(ekId));
    return q.length?KUYRUK+'?'+q.join('&'):null;
  }
  /* tıklamada ek yalnız bellekteyse önce depoya yazılır; yazılamazsa bağlantı eksiz açılır (kuyrukta medya elle seçilir) */
  kq.addEventListener('click',function(ev){
    var e=k.ek();if(!e||!k.ekKalici||ev.button!==0||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;
    ev.preventDefault();var id=k.taslakId();
    k.ekKalici().then(function(x){return x},function(){return null}).then(function(x){var h=kuyrukHref(id,x);if(h)location.href=h});
  });

  /* hızlı paylaş sonucu (L4 C2-1/C2-2): kit bilgi kutusu + 2 adım (ek/fotoğraf varsa 3) + tek eylem satırı:
     [Metni tekrar kopyala] [Dosyayı tekrar indir | Fotoğrafı aç ↗]; altında birincil "LinkedIn'i yeniden aç" (lr). li2ux2 CK-6: noopener ile
     pencerenin açılıp açılmadığı bilinemez; başlık bunu kesin söylemez, yolu gösterir. Duyuru L3 kuralıyla (bitti: tek S.durum; ek uyarısı kutuda adım), kutu canlı bölge değil */
  var dn=null,hzMetin=null;
  function duyur(m){if(!dn)return;dn.textContent='';setTimeout(function(){dn.textContent=m},30)}
  /* tıklamayla aynı anda, senkron: window.open odağı LinkedIn sekmesine geçirmeden önce kopyalanır */
  function kopyalaHemen(t){
    var ta=el('textarea','sr'),r=false,o=d.activeElement;
    try{ta.value=t;ta.setAttribute('readonly','');ta.setAttribute('aria-hidden','true');ta.tabIndex=-1;d.body.appendChild(ta);ta.select();r=d.execCommand('copy')}catch(_c){r=false}
    if(ta.parentNode)ta.parentNode.removeChild(ta);
    if(o&&o.focus)try{o.focus({preventScroll:true})}catch(_f){}
    return !!r;
  }
  /* dalga1a: metin panoda değilken sıradaki iş kopyalamaktır: birincil "Metni kopyala", "LinkedIn'i yeniden aç" çizgi; kopyalanınca yer değişir */
  function kopyaDuzen(tamam){
    var kb=hz.querySelector('.li-yy-kopya');
    function yaz(x,ana,cls){x.className='btn '+(ana?'btn-ana':'btn-cizgi')+cls;if(ana)x.setAttribute('data-birincil','');else x.removeAttribute('data-birincil')}
    yaz(lr,tamam,' li-yy-bir li-yy-yeniden');if(kb)yaz(kb,!tamam,(tamam?'':' li-yy-bir')+' li-yy-kopya');
  }
  /* metin panoya girdi: ilk adım, düğmenin adı ve birincil birlikte döner */
  function kopyalandiYaz(b){
    var x=hz.querySelector('.li-yy-hz-kopya'),sp=hz.querySelector('.li-yy-kopya span');if(!x)return false;
    x.textContent=yapistirAdim(true);if(sp&&!b)sp.textContent=T('Metni tekrar kopyala','Copy the text again');kopyaDuzen(true);return true;
  }
  function kopya(b,sessiz){
    var t=k.metin(true);
    S.kopyala(t,function(){kopyalandiYaz(b);var sp=b&&b.querySelector('span');if(sp){sp.textContent=T('Kopyalandı','Copied');setTimeout(function(){sp.textContent=T('Metni tekrar kopyala','Copy the text again')},2500)}if(!sessiz)duyur(T('Metin kopyalandı.','Text copied.'))},
      function(){if(!sessiz)duyur(T('Kopyalanamadı; metni taslaktan seçip kopyala.','Could not copy; select the text in the draft and copy it.'))});
  }
  /* ilk adım kopyalamanın sonucuna göre: kopyalanamadıysa "yapıştır" tek başına söylenmez */
  function yapistirAdim(kop){return kop?T('Kopyalanan metni “Gönderi başlat” kutusuna yapıştır.','Paste the copied text into the “Start a post” box.')
    :T('Önce “Metni kopyala”ya bas, sonra metni “Gönderi başlat” kutusuna yapıştır.','Press “Copy the text”, then paste it into the “Start a post” box.')}
  /* yeni sekme görünür dis ikonuyla; ekran okuyucuya ayrıca " (yeni sekmede açılır)" (görünen ad erişilebilir adın başı) */
  function disBag(cls,href,metin){var a=el('a','btn '+cls);a.href=href;a.target='_blank';a.rel='noopener';
    a.appendChild(el('span',null,metin));a.appendChild(ikon('dis'));a.appendChild(el('span','sr',T(' (yeni sekmede açılır)',' (opens in a new tab)')));return a}
  function hizliYaz(dosya,foto,kopyalandi,uyari){
    hzTemizle();
    var g=el('div','ck-uyari__govde');
    var hh=el('p','ck-uyari__baslik li-yy-hz-baslik',T('LinkedIn’i açtık; sekme gelmediyse aşağıdan aç','We opened LinkedIn; if the tab didn’t appear, open it below'));hh.id=on+'hz-h';g.appendChild(hh);
    var ol=el('ol','ck-uyari__metin li-yy-hz-adim');
    ol.appendChild(el('li','li-yy-hz-kopya',yapistirAdim(kopyalandi)));
    /* inceleme #2: ek bulunamadı/hazırlanamadı uyarısı ayrı kutu değil, bu listede ikinci adım (aynı bilgi iki kutuda tekrarlanmaz) */
    if(uyari)ol.appendChild(el('li','li-yy-hz-uyari',uyari));
    else if(dosya)ol.appendChild(el('li',null,T('İnen dosyayı ('+dosya.ad+') medya düğmesiyle ekle.','Add the downloaded file ('+dosya.ad+') with the media button.')));
    else if(foto)ol.appendChild(el('li',null,T('Stok fotoğrafı “Fotoğrafı aç” ile kaydedip medya düğmesiyle ekle.','Save the stock photo with “Open the photo” and add it with the media button.')));
    ol.appendChild(el('li',null,T('Gönderiyi paylaş.','Post it.')));
    g.appendChild(ol);
    dn=el('p','sr li-yy-hz-ses');dn.setAttribute('role','status');
    var sira=el('div','ck-uyari__eylem li-yy-hz-sira');
    var kb=dugme('btn-cizgi li-yy-kopya','kopya',kopyalandi?T('Metni tekrar kopyala','Copy the text again'):T('Metni kopyala','Copy the text'));kb.addEventListener('click',function(){kopya(kb,false)});sira.appendChild(kb);
    if(dosya){var ib=dugme('btn-cizgi li-yy-indir','indir',T('Dosyayı tekrar indir','Download the file again'));ib.addEventListener('click',function(){k.indir(dosya.blob,dosya.ad)});sira.appendChild(ib)}
    if(foto&&!dosya)sira.appendChild(disBag('btn-cizgi li-yy-ac',foto.src,T('Fotoğrafı aç','Open the photo')));
    g.appendChild(sira);g.appendChild(dn);hz.appendChild(g);hz.hidden=false;hzMetin=k.metin();kopyaDuzen(kopyalandi);
  }
  function hizliPaylas(){
    var t=k.metin(true);
    if(!String(t).trim()){hataYaz(hataMetni('body'));return}
    /* L2 B5-2: 3000 üstünde birincil pasif (gbYaz); LinkedIn bu metni zaten kabul etmez */
    if(uzunluk(t)>LIM){gbYaz();return}
    var kopyalandi=kopyalaHemen(t),odakKopya=false,cizildi=false;
    /* senkron kopya olmadıysa pano API'si; o da olmazsa adım metni "Metni kopyala"ya bas der (yapıştır demez). Ayrı hata duyurusu yok:
       bitti'deki tek S.durum aynı şeyi söyler (inceleme #8, L3 tek duyuru) */
    if(!kopyalandi)S.kopyala(t,function(){kopyalandi=true;var od=odakKopya&&d.activeElement===hz.querySelector('.li-yy-kopya');var kutuda=kopyalandiYaz()&&cizildi;if(od)lr.focus();
      /* kutu "Metni kopyala"ya bas demişti: düzelen durum bir kez söylenir. Kutu henüz yoksa bitti'deki duyuru yeter */
      if(kutuda)duyur(T('Metin kopyalandı.','Text copied.'))},function(){});
    /* açılır pencere engeline takılmamak için sekme tıklamayla aynı anda açılır; ek dosya sonra iner */
    try{window.open(PAYLAS,'_blank','noopener')}catch(_w){}
    var foto=k.foto(),ek=k.ek(),bas=anahtar;
    mesgul(true);sonucSil();hzTemizle();
    function bitti(dosya,uyari){
      mesgul(false);gbYaz();
      /* ek hazırlanırken sekme/taslak/sonuç değiştiyse eski dosya inmez, kutu çizilmez */
      if(anahtar!==bas)return;
      hizliYaz(dosya,dosya||uyari?null:foto,kopyalandi,uyari);cizildi=true;gbYaz();medyaYaz();
      /* odak sıradaki işe */
      if(!kopyalandi&&d.activeElement===lr){odakKopya=true;hz.querySelector('.li-yy-kopya').focus()}
      var m=kopyalandi?T('LinkedIn’i açtık; metni yapıştırıp paylaş. Sekme gelmediyse “LinkedIn’i yeniden aç”a bas.','We opened LinkedIn; paste the text and post. If the tab didn’t appear, press “Open LinkedIn again”.')
        :T('LinkedIn’i açtık; “Metni kopyala”ya basıp metni yapıştır. Sekme gelmediyse “LinkedIn’i yeniden aç”a bas.','We opened LinkedIn; press “Copy the text”, then paste it. If the tab didn’t appear, press “Open LinkedIn again”.');
      /* L3 C2-3 tek duyuru: ana bilgi ve (varsa) ek uyarısı tek S.durum'da birlikte; uyarı görünür olarak bilgi kutusunun adımında */
      S.durum(uyari?m+' '+uyari:m);
    }
    if(!ek){bitti(null,null);return}
    asamaYaz(T('Dosya hazırlanıyor…','Preparing the file…'));
    k.ekDosya().then(function(dosya){
      if(!dosya){ekKayip=bas;bitti(null,T('Ek dosya bu tarayıcıda bulunamadı; medyayı LinkedIn’de kendin ekle.','The attachment was not found in this browser; add the media on LinkedIn yourself.'));return}
      if(anahtar!==bas){bitti(null,null);return}
      k.indir(dosya.blob,dosya.ad);bitti(dosya,null);
    },function(){bitti(null,T('Ek dosya hazırlanamadı; medyayı LinkedIn’de kendin ekle.','The attachment could not be prepared; add the media on LinkedIn yourself.'))});
  }

  /* otomatik: aç → onaya gönder → onayla (yalnız metin) */
  function isAc(govde){
    return api('POST','/publish/jobs',govde).then(function(y){
      if(!(y.data&&y.data.ok)&&hataKodu(y)==='rid'){govde.rid=rastgeleRid();return api('POST','/publish/jobs',govde)}
      return y;
    });
  }
  /* belge başlığı: metnin ilk dolu satırı (< > atılır, ≤200); yoksa dosya adı */
  function belgeBaslik(metin,e){
    var s=String(metin||'').split(/\r?\n/).map(function(x){return x.replace(/[<>]/g,'').replace(/\s+/g,' ').trim()}).filter(Boolean)[0]||'';
    if(!s)s=String(e&&e.ad||'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[<>]/g,'').trim();
    if(!s)s=T('LinkedIn belgesi','LinkedIn document');
    if(s.length<=BASLIK_MAX)return s;
    var a=Array.from(s);while(a.length&&a.join('').length>BASLIK_MAX-1)a.pop();return a.join('').trim()+'…';
  }
  /* tek dosya yükleme: başarıda adres; 503/not_ready → {dus:true} (yalnız metne düş); diğer hatalar {kod,durum} */
  function yukle(b,mime){
    if(!b||!(b.size>0))return Promise.reject({kod:'ek_yok'});
    if(b.size>MEDYA_MAX)return Promise.reject({kod:'size'});
    return medyaYukle(b,mime).then(function(y){
      if(y.data&&y.data.ok&&typeof y.data.url==='string'&&/^https:\/\//.test(y.data.url))return y.data.url;
      var kod=hataKodu(y);if(y.status===503||kod==='not_ready')throw {dus:true};
      throw {kod:kod,durum:y.status};
    });
  }
  function gorselHazir(b){var m=/^\s*image\/(jpeg|png)\s*(;|$)/i.exec(String(b&&b.type||''));
    if(m)return Promise.resolve({b:b,t:/png/i.test(m[1])?'image/png':'image/jpeg'});
    return k.jpeg(b).then(function(j){return {b:j,t:'image/jpeg'}})}
  /* ek → {media_url, media_type, platform_opts}; reddedilirse {dus} ya da {kod} */
  function medyaHazirla(md,metin){
    var e=md.e,f=md.f;
    function hz(h){if(h&&(h.dus||h.kod))throw h;throw {kod:'hazirla'}}
    return k.ekGetir(e.id).then(function(r){
      if(!r)throw {kod:'ek_yok'};
      if(f==='video')return yukle(r.dosya,'video/mp4').then(function(u){return {media_url:u,media_type:'video',platform_opts:{format:'video'}}});
      if(f==='document'){
        var bas=belgeBaslik(metin,e),p=e.tur==='karusel'?k.karuselPdf(r):Promise.resolve(r.dosya);
        return p.then(function(b){return yukle(b,'application/pdf')}).then(function(u){return {media_url:u,media_type:'image',platform_opts:{format:'document',title:bas}}});
      }
      var kar=(Array.isArray(r.kareler)?r.kareler:[]).slice(0,f==='image'?1:LI_COKLU),urls=[],i=0;
      if(!kar.length||(f==='multi_image'&&kar.length<2))throw {kod:f==='image'?'ek_yok':'li_items'};
      function sonraki(){if(i>=kar.length)return Promise.resolve(urls);
        return gorselHazir(kar[i++]).then(function(x){return yukle(x.b,x.t)}).then(function(u){urls.push(u);return sonraki()})}
      return sonraki().then(function(u){return f==='image'?{media_url:u[0],media_type:'image',platform_opts:{format:'image'}}
        :{media_url:u[0],media_type:'image',platform_opts:{format:'multi_image',items:u}}});
    }).then(null,hz);
  }
  /* hata4: onay, kartın açtığı işin sürümünü (özet + saat) söyler; iş arada başka ekranda değiştiyse sunucu 409 changed döner ve
     görülmeyen metin onaylanmaz. ozet yoksa (eski sunucu) gövde eskisi gibi */
  function onayGovde(job,runAt){return job.ozet?{run_at:runAt,gorulen:{ozet:job.ozet,run_at:job.run_at||null}}:{run_at:runAt}}
  /* iz.asama (inceleme #9): beklenmedik bir red hangi aşamada olduysa hata kutusu onu söyler; iş açıldıktan sonra "Tekrar dene" yeni iş açmaz */
  function kanalIs(metin,runAt,medya,iz){
    iz=iz||{};iz.asama='ac';
    var govde={rid:rastgeleRid(),platform:'linkedin',body:metin,run_at:runAt};
    if(medya){govde.media_url=medya.media_url;govde.media_type=medya.media_type;govde.platform_opts=medya.platform_opts}
    function sonuc(y,asama){var kod=hataKodu(y);if(asama==='ac'&&kod==='not_found')kod='not_connected';return {ok:false,kod:kod,durum:y.status,asama:asama,max_days:y.data&&y.data.max_days}}
    return isAc(govde).then(function(y){
      if(!(y.data&&y.data.ok&&y.data.job))return sonuc(y,'ac');
      var jid=y.data.job.id;iz.asama='gonder';
      return api('POST','/publish/jobs/'+jid+'/submit',{}).then(function(y2){
        if(!(y2.data&&y2.data.ok))return sonuc(y2,'gonder');
        iz.asama='onay';
        return api('POST','/publish/jobs/'+jid+'/approve',onayGovde(y.data.job,runAt)).then(function(y3){
          if(!(y3.data&&y3.data.ok))return sonuc(y3,'onay');
          /* L6 C4-1: iş kimliği Geri al (cancel) için döner */
          return {ok:true,jid:jid};
        });
      });
    });
  }
  function otoPaylas(){
    if(!liste)return;
    var t=k.metin(true);
    if(!String(t).trim()){hataYaz(hataMetni('body'));return}
    if(uzunluk(t)>LIM){hataYaz(hataMetni('too_long'));return}
    var ms=Date.now()+GECIKME,planli=zPlan.checked;
    if(planli){ms=istOku(ti.value).ms;
      /* li2ux4: bekleyen sayfada sınır ve ad da o anki saate göre yenilenir */
      var neden=tarihNeden();if(neden){sinirYaz();gbEtiket();hataYaz(tarihMetni(neden),ti,true);return}}
    mesgul(true);sonucSil();hzTemizle();
    var md=medyaDurum(),dustu=false,bas=anahtar,iz={asama:'ac'},g0={bas:bas,ad:taslakAdi(),medyali:!!md.f,metin:k.metin()},alan=false;
    function asama(m){asamaYaz(m);S.durum(m)}
    var KUYRUGA=T('LinkedIn gönderisi kuyruğa ekleniyor…','Adding the LinkedIn post to the queue…');
    asama(md.f?T('Medya yükleniyor…','Uploading the media…'):KUYRUGA);
    /* medya yüklemesi kapalıysa (503 not_ready) yalnız metne düşülür ve sonuçta söylenir; diğer yükleme hataları iş açmaz */
    var hazir=md.f?medyaHazirla(md,t).then(null,function(h){if(h&&h.dus){dustu=true;if(liste)liste.media_upload=false;return null}throw h}):Promise.resolve(null);
    hazir.then(function(medya){
      if(md.f)asama(KUYRUGA);
      return kanalIs(t,istIso(ms),medya,iz);
    },function(h){return {ok:false,kod:h&&h.kod||'hazirla',durum:h&&h.durum||0,asama:'medya'}}).then(function(x){
      if(x.ok){
        /* L6 C4-1: tek duyuru toast'ta (Geri al ile); kart özeti canlı bölge değil. Sekme/taslak bu arada değiştiyse özet çizilmez, toast kalır */
        yayinlar[bas]={metin:t,jid:x.jid,ms:ms,dustu:dustu,tur:planli?'plan':'hemen'};
        if(ozetMi())ozetYaz();
        yayinToast((planli?T('Planlandı: ','Scheduled: ')+istYaz(ms)+'.':T('Yayına alındı, 2 dakika içinde paylaşılır.','Queued. It will be posted within 2 minutes.'))+(dustu?' '+DUSTU:''),x.jid,ms);
      }else{
        /* inceleme #3: plan oturum içinde düştüyse (iş açılırken plan_required) kart kilide geçer: Otomatik kilitli, kuyruk öğesi yok (C5-2) */
        if(x.kod==='plan_required'&&!kilitli){kilitli=true;kilitKur();kuyrukYaz()}
        /* li2ux9: hesap bu arada koptuysa satır da sunucunun dediğini söyler (sunucu hesabı açarken de onaylarken de denetler) */
        if(hesap){if(x.kod==='not_connected')hesap={ad:'',durum:'yok'};else if(x.kod==='reconnect_required')hesap.durum='yeniden'}
        alan=hataGoster(x,g0);
      }
    },function(){hataGoster({kod:'network',durum:0,asama:iz.asama},g0)}).then(function(){
      mesgul(false);durumYaz();if(alan&&tarihH&&d.activeElement===gb)ti.focus();
    });
  }
  /* L6 C4-1: Geri al = kit eylemli toast'u (kendiliğinden kapanmaz, Esc zincirinde; odak düğmeye döner). Her yayının kendi toast'u
     (inceleme #5: yeni yayın öncekini kapatmaz; kit en çok 3 kalıcı toast tutar). İnceleme #2: iş saati gelince toast kapanır (gerçek
     zamanlı olay, WCAG 2.2.1 istisnası): Geri al artık çalışmayacakken görünmez. Kit yoksa kabuk toast'u (Geri al'sız; iptal kuyruktan) */
  var ZAMAN_MAX=2147483647;
  /* odak toast'tan görünen birincile döner; kit hedefi kapanışta okur, o an kg de gb de görünüyor olabilir */
  function toastAc(o){Object.defineProperty(o,'odakGeri',{enumerable:true,get:gorunen});var ck=window.ck;if(ck&&typeof ck.toast==='function')return ck.toast(o);if(S.toast)S.toast(o.metin);return null}
  function yayinToast(m,jid,ms){
    var x=toastAc({metin:m,tur:'basari',eylem:T('Geri al','Undo'),eylemFn:function(){iptal(jid)}}),kalan=ms-Date.now();
    if(x&&x.kapat&&kalan<ZAMAN_MAX)setTimeout(function(){x.kapat()},Math.max(0,kalan));
  }
  /* mevcut POST /publish/jobs/:id/cancel (sahiplik sunucuda). Başarıda özet kalkar; iş yayınlanmaya başladıysa (409 state) açıkça söylenir */
  function iptal(jid){
    if(!jid||iptalde[jid])return;iptalde[jid]=true;
    api('POST','/publish/jobs/'+jid+'/cancel',{}).then(function(y){
      delete iptalde[jid];
      if(y.data&&y.data.ok){
        var bu=false;Object.keys(yayinlar).forEach(function(a){if(yayinlar[a].jid===jid){if(a===anahtar)bu=true;delete yayinlar[a]}});
        if(bu){sonucSil();durumYaz()}
        toastAc({metin:T('Geri alındı; gönderi paylaşılmayacak.','Undone; the post won’t be published.'),tur:'basari'});
        return;
      }
      var kod=hataKodu(y),tk=tekrarMi({kod:kod,durum:y.status});
      /* kit toast'u dar ekranda eylemi metnin yanına koyar: metin ve eylem adı kısa (inceleme #3: 320'de metin sütunu ezilmesin; kod
         metne eklenmez). 409 state (inceleme #7): iş yayınlanıyor, yayınlandı ya da başka yerden iptal edildi olabilir; hepsinde doğru
         olan "artık planlı değil" söylenir, durum "Kuyrukta gör"de */
      var m=kod==='state'?T('Geri alınamadı: gönderi artık planlı değil.','Couldn’t undo: the post is no longer scheduled.')
        :kod==='network'?T('Geri alınamadı: bağlantı kurulamadı.','Couldn’t undo: no connection.')
        :tk?T('Geri alınamadı: bir sorun oldu.','Couldn’t undo: something went wrong.')
        :T('Geri alınamadı. ','Couldn’t undo. ')+hataMetni(kod,y.status,true);
      toastAc({tur:'hata',metin:m,eylem:tk?T('Yeniden dene','Try again'):KUYRUK_AD,
        eylemFn:tk?function(){iptal(jid)}:function(){location.href=KUYRUK}});
    });
  }
  gb.addEventListener('click',function(){
    if(is||pasifMi(gb))return;
    hataYaz('');
    if(otoMu())otoPaylas();else hizliPaylas();
  });

  k.yenile=yenile;
  yenile();
}
if(S.liKopru)basla();
else d.addEventListener('DOMContentLoaded',basla);
})();
