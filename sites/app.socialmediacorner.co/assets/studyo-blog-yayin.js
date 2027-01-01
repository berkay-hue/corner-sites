/* Stüdyo · Blog "Yayınla / Paylaş" kartı (09.12). Yalnız /blog ve /en/blog: studyo-blog.js'in köprüsünü (S.blogKopru) okur,
   yazı hazırken kartı .bl-duzen'in ardında (SEO kartından sonra) kurar; .bl-duzen yoksa .bl-ana içinde .bl-dok'tan sonra (sticky .bl-dok pointer-events:none, içine konmaz).
   Kanallar: Web sitesi (otomatik; Otomatik blog’da bağlı CMS sitesine POST /app/cms/:id/push, taslak ya da yayın, şimdi ya da planlı),
   LinkedIn (hızlı paylaş: başlık + açıklama kopyalanır, paylaşım sayfası yeni sekmede açılır), Instagram görseli (/gorsel?konu=).
   GET /app/cms kart ilk görünür olduğunda ve oturum varsa bir kez okunur; hata olursa "Tekrar dene". Yardımcılar
   studyo-kurgu-yayin.js'ten kopyalanıp uyarlandı (o dosya değişmez). Satır içi stil ve innerHTML yok; dış adres LinkedIn paylaşım sayfası.
   byux4: başarılı gönderim yerelde kaydedilir (studyo-blog-gonderim); aynı taslak aynı siteye gitmişse düğme "Gönderildi", değişiklikte yeniden gönderim sorulur.
   byux4 inceleme: saat girdisi durumu yeniler; görsel adresinin boyut sorgusu özete girmez; saati geçmiş plan "Şimdi" sayılır; geri kurulan cümle duyurulmaz;
   onaylanmış gönderimin yeniden denemesi bir daha sormaz; site değişince sonuç alanı o sitenin kaydını gösterir; kayıt anahtarında başlık değil özeti.
   byux7: başlık SEO kartında düzenlenebilir. Gönderim kaydının ve kartın anahtarı üretimin önerdiği başlıktır (köprü kimlik; yoksa başlık): düzenleme
   "Gönderildi" kaydını kaybettirmez, gönderilmiş yazıyı yeniden göndermek yine sorulur. Düzenlenmiş başlık içerik özetine girer (düğme yeniden açılır);
   düzenlenmemişse özet eskisiyle bayt bayt aynı. Başlık ya da açıklama değişince bayat LinkedIn kutusu ve hata satırı kalkar.
   byux7 inceleme: boş başlıkta kendi cümlesi + odak başlık alanına; gönderimden sonra içerik değiştiyse başarı satırının altında "henüz gitmedi" notu.
   byux9: kanal sekmeleri, özet satırı + Değiştir, ara ipucu, ck-durum hata sözleşmesi (kod ayrı satırda), LinkedIn önizleme + tek sonuç kutusu +
   "LinkedIn gönderisine uyarla"; boş başlık cümlesi "SEO kontrolündeki Başlık alanı" (kart byux8'de "SEO kontrolü" oldu). Ayrıntı kart bölümünde.
   byux9 inceleme: gün/saat hatasında Değiştir paneli açılır + odak alana; liste yeniden denemesinde odak korunur; ck-durum eylemi düğme görünümü;
   401'de tek duyuru; gönderilmiş özet "gönderildi"; tek sitede düz metin; Değiştir ok simgesi; kopyalama hatasında önizleme seçili gelir.
   byux15 (B2): push gövdesinde meta (SEO kontrolündeki Meta açıklama; boşsa alan gitmez, sunucu özeti bugünkü gibi ilk paragraftan yapar). rid anahtarı
   ve gönderim kaydının içerik özeti metayı da içerir: aynı yazı + farklı meta yeniden gönderilebilir ("Gönderildi" kalkar, yeniden gönderim sorulur,
   "Önceki sürüm gönderildi" notu çıkar). Özet byux7 başlık kuralıyla: önerilen meta düzenlenmediyse özet eskisiyle bayt bayt aynı (eski kayıtlar
   "Gönderildi" kalır). byux9 ara ipucu ("özet ilk paragraftan") kalktı; kapak varsa yalnız "Kapak görseli ve fotoğrafçı adı da gönderilir."
   ykux6 (B4 a, Y-5): gün/saat İstanbul saatiyle okunur ve yazılır (ipucu "İstanbul saati (GMT+3)"), push "at" +03:00; cihaz İstanbul dışındaysa
   ipucunun altında "Senin saatin N saat ileride/geride." satırı; özet satırında ve sonuçta planlı zaman "(İstanbul)" ekiyle. */
(function(){'use strict';
var S=window.Studyo,k=S&&S.blogKopru,d=document;if(!k||!S.el||!S.T)return;
var ana=d.querySelector('.bl-sayfa .bl-ana');if(!ana)return;
var T=S.T,el=S.el,EN=/^en\b/i.test(d.documentElement.getAttribute('lang')||'');
var mt=d.querySelector('meta[name="api-base"]');
var API=((mt&&mt.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var OTO=EN?'/en/blog-autopilot':'/blog-otomatik',PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro',HESAP=EN?'/en/hesap/settings':'/hesap/ayarlar',
  GIRIS=EN?'/en/hesap/login?r=%2Fen%2Fblog':'/hesap/giris?r=%2Fblog',GORSEL=EN?'/en/visual':'/gorsel',
  LI_URL='https://www.linkedin.com/feed/?shareActive=true',LI_MAX=3000,UZAK=30*86400000,SEND=['aktif','duraklatildi','hata'];
var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.');
var IK={yukle:'M12 20V9m-5 5 5-5 5 5M5 4h14',aciklama:'M5 5h14v10H9l-4 4z',gonder:'M4 12h12m-5-5 5 5-5 5M20 5v14',
  uyari:'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',tamam:'M5 12.5l4.5 4.5L19 7',asagi:'M6 9l6 6 6-6'};

function ikon(ad){
  var ns='http://www.w3.org/2000/svg',s=d.createElementNS(ns,'svg'),p=d.createElementNS(ns,'path');
  s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  p.setAttribute('d',IK[ad]||IK.yukle);s.appendChild(p);return s;
}
function dugme(cls,ik,metin){var b=el('button','btn '+cls);b.type='button';if(ik)b.appendChild(ikon(ik));b.appendChild(el('span',null,metin));return b}
function pasif(b,x){if(x)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function pasifMi(b){return b.getAttribute('aria-disabled')==='true'}
function yeniSekme(a){a.target='_blank';a.rel='noopener';a.appendChild(el('span','sr',T(' (yeni sekmede açılır)',' (opens in a new tab)')));return a}

/* ---- oturum + API (studyo-kurgu-yayin.js ile aynı kalıp) ---- */
function oturum(){
  if(S.oturumJeton){try{return S.oturumJeton()}catch(_o){return null}}
  var depolar=[];try{depolar.push(window.sessionStorage)}catch(_o){}try{depolar.push(window.localStorage)}catch(_o){}
  for(var i=0;i<depolar.length;i++){
    var v=null;try{v=depolar[i]&&depolar[i].getItem('smc-oturum')}catch(_o){v=null}
    if(!v)continue;var t=v;
    if(v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(_o){t=null}}
    if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))return t;
  }
  return null;
}
/* rid: sunucu UUID ister (cms.js RID); randomUUID yoksa getRandomValues ile v4 */
function rastgeleRid(){
  try{if(window.crypto&&typeof crypto.randomUUID==='function')return crypto.randomUUID()}catch(_u){}
  var b=new Uint8Array(16);crypto.getRandomValues(b);b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
  var h=[];for(var i=0;i<16;i++)h.push((b[i]+256).toString(16).slice(1));
  return h.slice(0,4).join('')+'-'+h.slice(4,6).join('')+'-'+h.slice(6,8).join('')+'-'+h.slice(8,10).join('')+'-'+h.slice(10).join('');
}
function cevapOku(r){
  return r.text().then(function(tx){var v=null;try{v=tx?JSON.parse(tx):null}catch(_j){v=null}
    if(!v||typeof v!=='object')v={ok:false,error:r.ok?'json':'server'};return {status:r.status,data:v}});
}
function ag(){return {status:0,data:{ok:false,error:'network'}}}
function api(method,yol,govde){
  if(!API||!window.fetch)return Promise.resolve(ag());
  var t=oturum();if(!t)return Promise.resolve({status:401,data:{ok:false,error:'auth'}});
  var opt={method:method,headers:{Authorization:'Bearer '+t},credentials:'omit',cache:'no-store'};
  if(method!=='GET'){opt.headers['Content-Type']='application/json';opt.body=JSON.stringify(govde||{})}
  return fetch(API+yol,opt).then(cevapOku,ag);
}
function hataKodu(y){var k0=y&&y.data&&y.data.error;if(k0)return String(k0);if(y&&y.status===401)return 'auth';if(y&&y.status===503)return 'not_ready';return 'server'}
var HATA={
  plan_required:T('Web sitesine gönderim Pro planda. Planını yükselttikten sonra yeniden dene.','Sending to your website is on the Pro plan. Upgrade your plan, then try again.'),
  email_unverified:DOGRULA,
  site_state:T('Bu site şu an gönderime hazır değil (bağlantı bekliyor ya da kaldırılmış). Otomatik blog’da sitenin durumuna bak.','This site is not ready to receive posts right now (waiting for connection or removed). Check the site status in Blog autopilot.'),
  not_found:T('Bu site bulunamadı. Kaldırılmış olabilir; Otomatik blog’da kontrol et.','This site was not found. It may have been removed; check Blog autopilot.'),
  daily_limit:T('Günlük gönderim sınırı doldu. Yarın yeniden dene.','The daily sending limit is reached. Try again tomorrow.'),
  bad_input:T('Yazı gönderilemedi: başlık ya da metin geçersiz. Yazıyı yeniden oluşturup dene.','The post could not be sent: the title or text is invalid. Create the post again and retry.'),
  at:T('Gün ve saat geçmiş ya da 30 günden uzak. Yeni bir gün ve saat seç.','The day and time is in the past or more than 30 days away. Pick a new day and time.'),
  markdown:T('Yazı sitene gönderilemeyecek kadar uzun ya da boş.','The post is too long or empty to send to your site.'),
  title:T('Yazının başlığı boş ya da 300 karakterden uzun.','The post title is empty or longer than 300 characters.'),
  auth:T('Oturumun kapanmış. Yeniden giriş yap.','Your session has ended. Sign in again.'),
  not_ready:T('Web sitesine gönderim henüz açık değil.','Sending to your website is not open yet.'),
  network:T('Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.','Could not connect. Check your connection and try again.')
};
/* byux9 (E4-7/E6-1): kod metne gömülmez ("(Kod: 500)" yok); kod ck-durum'un ayrı Kod: satırında (kodYaz) */
function hataMetni(kod){return HATA[kod]||T('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again in a moment.')}
function bag(href,metin){var a=el('a','bl-yy-bag',metin);a.href=href;return a}
/* Hataya göre yol bağlantısı (Pro / hesap / giriş / Otomatik blog) */
function yolBag(kod){
  if(kod==='plan_required')return bag(PRO_BAG,T('Pro’ya geç','Upgrade to Pro'));
  if(kod==='email_unverified')return bag(HESAP,T('Ayarlar sayfasına git','Go to Settings'));
  if(kod==='auth')return bag(GIRIS,T('Giriş yap','Sign in'));
  if(kod==='site_state'||kod==='not_found')return bag(OTO,T('Otomatik blog’u aç','Open Blog autopilot'));
  return null;
}
function uzunluk(s){return Array.from(String(s||'')).length}
function p2(n){return (n<10?'0':'')+n}
function yerelDeger(ms){var t=new Date(ms);return t.getFullYear()+'-'+p2(t.getMonth()+1)+'-'+p2(t.getDate())+'T'+p2(t.getHours())+':'+p2(t.getMinutes())}
function yerelOku(v){
  var m=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(v||''));if(!m)return NaN;
  return new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5]).getTime();
}
/* ykux6 (B4 a, Y-5 tek zaman kaynağı): gün/saat İstanbul saatiyle (Europe/Istanbul) okunur, yazılır ve "at" +03:00 gider. studyo-kurgu-yayin.js
   GENEL kipi ve studyo-linkedin-yayin.js ile aynı yol (duvar/istOku/istDeger); yeni ortak modül yok. Intl saat dilimi yoksa cihaz saati.
   Cihaz İstanbul dışındaysa fark kuyruktaki (ykux5 farkMetni) cümleyle bir satırda söylenir. */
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
/* ms → "YYYY-MM-DDTHH:MM" (İstanbul saati; datetime-local değeri, min ve max, kayıttan kurulan saat) */
function istDeger(ms,tz){
  var w=duvar(ms,tz||TZ_IST);if(!isFinite(w))return yerelDeger(ms);var t=new Date(w);
  return t.getUTCFullYear()+'-'+p2(t.getUTCMonth()+1)+'-'+p2(t.getUTCDate())+'T'+p2(t.getUTCHours())+':'+p2(t.getUTCMinutes());
}
/* ms → "YYYY-MM-DDTHH:MM:SS+03:00": kuyrukla aynı biçim (fark Intl'den; Türkiye'de sabit +03:00) */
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
/* ykux6: planlı zaman, girdinin ipucu görünmediği yerde (özet satırı, sonuç, kayıttan kurulan cümle) "(İstanbul)" ekiyle */
function istYaz(ms){return tarihYaz(ms)+T(' (İstanbul)',' (Istanbul)')}
function baslikNorm(x){var b=String(x||'').replace(/\s+/g,' ').trim().slice(0,300);if(/[\ud800-\udbff]$/.test(b))b=b.slice(0,-1);return b}
function baslikAl(){return baslikNorm(k.baslik())}
function kimlikAl(){return typeof k.kimlik==='function'?baslikNorm(k.kimlik()):baslikAl()}
function liMetin(){var b=String(k.baslik()||'').trim(),m=String(k.meta()||'').trim();return b&&m?b+'\n\n'+m:(b||m)}
function host(u){try{return new URL(String(u||'')).hostname}catch(_h){return ''}}
/* byux11: Google önizlemesindeki adres seçili sitenin host'u olur (köprü alanAdi); site yoksa / liste hazır değilse null = örnek alan adı. Yalnız görsel */
/* byux11 inceleme 3: Türkçe karakterli alan adı önizlemede punycode (xn--) değil yazıldığı gibi görünür; ham metin URL'nin çözdüğü host'la aynı değilse URL'ninki kalır */
function gorHost(u){
  var h=host(u);if(!h||h.indexOf('xn--')<0)return h;
  var m=/^[a-z][a-z0-9+.-]*:\/\/(?:[^\/?#@]*@)?([^\/?#:\s]+)/i.exec(String(u||'').trim()),r=m?m[1].replace(/İ/g,'i').toLocaleLowerCase('en-US'):'';
  return r&&host('https://'+r)===h?r:h;
}
function alanAdiYaz(){
  var si=webD==='hazir'?seciliSite():null,h=(si&&gorHost(si.s.base_url))||null;
  if(k.alanAdi===h)return;k.alanAdi=h;
  if(typeof k.alanAdiYenile==='function')try{k.alanAdiYenile()}catch(_a){}
}
/* sitenin dili İngilizce mi (lang yoksa sayfa dili); künye ve dil uyarısı buna göre */
function siteEN(s){var l=s&&s.lang;return l==='en'||l==='tr'?l==='en':EN}

/* ---- kart ---- */
/* byux9 (A6-3/G4-3): kanal tek ck-sekmeler satırı (Web sitesi | LinkedIn | Instagram görseli, role=tablist); "Otomatik" / "Hızlı paylaş" ara
   başlıkları ve kartın giriş paragrafı kalktı, her sekmenin altında tek satırlık açıklama var. Web sitesi: özet satırı ("“Site” sitesine · taslak
   olarak · şimdi gider") + "Değiştir" (kit ck-acilir, kartın içinde açılır): Site (2'den çok sitede select, değilse segment), "Sitede nasıl
   dursun?" Taslak | Yayında (G4-4: seçenek durum adı, fiil yalnız düğmede), "Ne zaman?" Şimdi | Planla; ≥ 560 px kapsayıcıda yan yana.
   Ara ipucu byux15'te kalktı (meta siteye gidiyor), yerinde yalnız kapak notu. Hata sözleşmesi (G4-6, E4-7/E6-1): liste ve push hataları ck-durum (başlık, kısa neden, ayrı Kod: satırı,
   tek eylem); kod metne gömülmez. LinkedIn (A6-4/G4-7): kopyalanacak metnin salt okunur önizlemesi, sonuçta tek kutu (durum + Tekrar kopyala +
   LinkedIn'i aç), ikinci eylem "LinkedIn gönderisine uyarla" (/?konu=, yeni sekme; üretim kendiliğinden başlamaz, bu sayfada hak düşmez). */
var on='bl-yy-';
IK.dis='M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5';
var kart=el('section','bl-yayin');kart.id='bl-yayin';kart.hidden=true;kart.setAttribute('aria-labelledby',on+'h');
var ust=el('div','bl-yy-ust'),rozet=el('span','bl-yy-rozet');rozet.appendChild(ikon('yukle'));ust.appendChild(rozet);
var h=el('h3','bl-yy-baslik',T('Yayınla / Paylaş','Publish / Share'));h.id=on+'h';h.tabIndex=-1;ust.appendChild(h);kart.appendChild(ust);

function radyo(sira,ad,deger,metin,secili){
  var s=el('span','cip'),i=el('input');i.type='radio';i.name=on+ad;i.value=deger;i.id=on+ad+'-'+deger;i.checked=!!secili;
  var l=el('label',null,metin);l.htmlFor=i.id;s.appendChild(i);s.appendChild(l);sira.appendChild(s);return i;
}
/* kanal sekmeleri (kit 7. Sekmeler; kit yoksa da tıklama çalışır, ok tuşları kitten) */
var sk=el('div','ck-sekmeler bl-yy-sekmeler'),skL=el('div','ck-sekmeler__liste');skL.setAttribute('role','tablist');skL.setAttribute('aria-label',T('Nereye?','Where to?'));sk.appendChild(skL);kart.appendChild(sk);
function sekme(ad,metin){
  var b=el('button','ck-sekme',metin);b.type='button';b.id=on+'kanal-'+ad;b.setAttribute('role','tab');b.setAttribute('aria-controls',on+'p-'+ad);skL.appendChild(b);
  var p=el('div','ck-sekme-panel bl-yy-panel');p.id=on+'p-'+ad;p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);kart.appendChild(p);
  b.addEventListener('click',function(){sekmeSec(b);hataYaz('');durumYaz()});return {b:b,p:p};
}
var sWeb=sekme('web',T('Web sitesi','Website')),sLi=sekme('linkedin','LinkedIn'),sIg=sekme('instagram',T('Instagram görseli','Instagram visual'));
var kWeb=sWeb.b,kLi=sLi.b,kIg=sIg.b,SEKME=[sWeb,sLi,sIg];
function sekmeSec(b){SEKME.forEach(function(x){var bu=x.b===b;x.b.setAttribute('aria-selected',bu?'true':'false');x.b.tabIndex=bu?0:-1;x.p.hidden=!bu})}
function seciliMi(b){return b.getAttribute('aria-selected')==='true'}
sekmeSec(kWeb);
/* kit ok tuşlarıyla seçince (ck-sekme olayı) durum yenilenir */
sk.addEventListener('ck-sekme',function(){hataYaz('');durumYaz()});
function aciklama(p,metin){var a=el('p','ipucu bl-yy-acik',metin);p.appendChild(a);return a}

/* Web sitesi paneli */
var web=sWeb.p;
aciklama(web,T('Yazı bağlı sitene otomatik gider; durumunu Otomatik blog’da izlersin.','The post goes to your connected site automatically; track it in Blog autopilot.'));
var bekleP=el('p','ipucu bl-yy-yukleniyor',T('Bağlı siteler okunuyor…','Reading your connected sites…'));bekleP.tabIndex=-1;web.appendChild(bekleP);
var sNot=el('p','ipucu bl-yy-site-not');sNot.hidden=true;web.appendChild(sNot);
/* liste hatası: ck-durum (rol yok: kullanıcının o an yaptığı bir işin sonucu değil, kalıcı bağlam) */
var lHata=el('div','not not-hata bl-yy-liste-hata');lHata.hidden=true;web.appendChild(lHata);
var ozet=el('div','bl-yy-ozet');ozet.hidden=true;web.appendChild(ozet);
var ozetP=el('p','bl-yy-ozet-metin');ozetP.id=on+'ozet';ozet.appendChild(ozetP);
var dgK=el('div','ck-acilir bl-yy-degis'),dg=el('button','btn btn-metin bl-yy-degistir',T('Değiştir','Change'));dg.type='button';dg.id=on+'degistir';
dg.appendChild(ikon('asagi'));
/* byux9 inceleme 9: açık / kapalı durum görünür: ok simgesi açıkken döner (studyo-blog.css [aria-expanded="true"]) */
dg.setAttribute('data-ck-acilir','');dg.setAttribute('aria-controls',on+'ayar');dg.setAttribute('aria-expanded','false');dg.setAttribute('aria-describedby',ozetP.id);dgK.appendChild(dg);
var ayar=el('div','ck-acilir__panel bl-yy-ayar');ayar.id=on+'ayar';ayar.hidden=true;dgK.appendChild(ayar);ozet.appendChild(dgK);
var sf=el('fieldset','cipler bl-yy-site'),sfL=el('legend',null,T('Site','Site'));sfL.id=on+'site-ad';sf.appendChild(sfL);
var ss=el('div','cip-sira');sf.appendChild(ss);
/* byux9 inceleme 8: tek sitede seçilecek başka şey yok: tek öğeli segment yerine düz metin (radyo gizli kalır, seçim onun üstünden) */
var sTek=el('p','bl-yy-site-tek');sTek.id=on+'site-tek';sTek.hidden=true;sf.appendChild(sTek);
/* 2'den çok sitede seçim kutusu (adı legend'dan) */
var sSec=el('select','st-girdi bl-yy-site-sec');sSec.id=on+'site-sec';sSec.setAttribute('aria-labelledby',sfL.id);sSec.hidden=true;sf.appendChild(sSec);
ayar.appendChild(sf);
var bf=el('fieldset','cipler bl-yy-bicim');bf.appendChild(el('legend',null,T('Sitede nasıl dursun?','How should it appear on your site?')));
var bs=el('div','cip-sira');bf.appendChild(bs);
var bTaslak=radyo(bs,'bicim','draft',T('Taslak','Draft'),true),bYayin=radyo(bs,'bicim','publish',T('Yayında','Live'),false);
var bIp=el('p','ipucu');bf.appendChild(bIp);ayar.appendChild(bf);
var zf=el('fieldset','cipler bl-yy-zaman');zf.appendChild(el('legend',null,T('Ne zaman?','When?')));
var zs=el('div','cip-sira');zf.appendChild(zs);
var zSimdi=radyo(zs,'zaman','simdi',T('Şimdi','Now'),true),zPlan=radyo(zs,'zaman','plan',T('Planla','Schedule'),false);
var tk=el('div','alan-k bl-yy-tarih');tk.hidden=true;
var tl=el('label',null,T('Gün ve saat','Day and time'));var ti=el('input','st-girdi');ti.type='datetime-local';ti.id=on+'tarih';tl.htmlFor=ti.id;
var tip=el('p','ipucu',T('İstanbul saati (GMT+3). En çok 30 gün sonrası.','Istanbul time (GMT+3). Up to 30 days ahead.'));tip.id=on+'tarih-ip';ti.setAttribute('aria-describedby',tip.id);
/* ykux6: cihaz İstanbul dışındaysa ipucunun altında fark satırı (kuyruktaki cümle); girdi ipucuyla birlikte okur (tipIds) */
var fk=el('p','ipucu bl-yy-fark');fk.id=on+'tarih-fark';fk.hidden=true;
tk.appendChild(tl);tk.appendChild(ti);tk.appendChild(tip);tk.appendChild(fk);zf.appendChild(tk);
var simdiP=el('p','ipucu',T('Şimdi: birkaç dakika içinde sitene gider.','Now: it reaches your site within a few minutes.'));zf.appendChild(simdiP);
ayar.appendChild(zf);
/* byux1 (E4-5): seçili sitenin dili (GET /app/cms lang) yazının dilinden (sayfa dili) farklıysa engellemeyen kit uyarısı. byux9: Değiştir kapalıyken
   de görünsün diye özet satırının altında. role=status yok: uyarı seçili sitenin denetimine aria-describedby ile bağlanır, kalıcı bağlam */
var dilUy=el('div','ck-uyari ck-uyari--uyari bl-yy-dil');dilUy.id=on+'dil';dilUy.hidden=true;
var dilP=el('p','ck-uyari__metin'),dilG=el('div','ck-uyari__govde');dilG.appendChild(dilP);dilUy.appendChild(dilG);web.appendChild(dilUy);
/* byux15: A6-6 ara ipucu kalktı (sitedeki özet artık SEO kontrolündeki meta açıklama). Kapak görseli varsa, siteye gittiği tek satırla söylenir (byux9 öncesi cümle) */
var kapakP=el('p','ipucu bl-yy-kapak',T('Kapak görseli ve fotoğrafçı adı da gönderilir.','The cover image and photographer credit are sent too.'));kapakP.hidden=true;web.appendChild(kapakP);

/* LinkedIn paneli: kopyalanacak metnin salt okunur önizlemesi + sonuç kutusu */
var liP=sLi.p;
aciklama(liP,T('Başlık ve açıklama kopyalanır, LinkedIn yeni sekmede açılır; orada yapıştırıp paylaşırsın.','The title and description are copied and LinkedIn opens in a new tab; paste it there and share.'));
var liOn=el('div','bl-yy-li-on'),liOnAd=el('p','bl-yy-li-on-ad',T('Kopyalanacak metin','Text to copy'));liOnAd.id=on+'li-on-ad';
var liOnM=el('p','bl-yy-li-metin');liOnM.id=on+'li-metin';liOnM.tabIndex=-1;liOn.setAttribute('role','group');liOn.setAttribute('aria-labelledby',liOnAd.id);
liOn.appendChild(liOnAd);liOn.appendChild(liOnM);liP.appendChild(liOn);
var hz=el('div','bl-yy-hizli');hz.hidden=true;hz.setAttribute('role','group');hz.setAttribute('aria-labelledby',on+'hz-durum');liP.appendChild(hz);

/* Instagram paneli */
var igP=sIg.p;
aciklama(igP,T('Görsel stüdyosu bu yazının başlığıyla yeni sekmede açılır.','The visual studio opens in a new tab with this post’s title.'));

var hata=el('p','alan-hata bl-yy-hata');hata.id=on+'hata';hata.setAttribute('role','alert');hata.hidden=true;kart.appendChild(hata);
var eylem=el('div','bl-yy-eylem');
var uyA=el('a','btn btn-metin bl-yy-uyarla');uyA.appendChild(ikon('dis'));uyA.appendChild(el('span',null,T('LinkedIn gönderisine uyarla','Adapt into a LinkedIn post')));yeniSekme(uyA);uyA.hidden=true;eylem.appendChild(uyA);
var gb=dugme('btn-cizgi bl-yy-gonder','gonder',T('Taslak olarak gönder','Send as draft'));gb.setAttribute('aria-describedby',hata.id);eylem.appendChild(gb);
var igA=el('a','btn btn-cizgi bl-yy-gonder bl-yy-ig');igA.appendChild(ikon('yukle'));var igSp=el('span',null,T('Görsel stüdyosunda aç','Open in the visual studio'));igA.appendChild(igSp);yeniSekme(igA);igA.hidden=true;eylem.appendChild(igA);
kart.appendChild(eylem);
var cikti=el('div','not bl-yy-cikti');cikti.setAttribute('role','status');cikti.setAttribute('aria-live','polite');cikti.tabIndex=-1;kart.appendChild(cikti);

/* byux2 (A5-2/G5-1): kart SEO kartından sonra, .bl-duzen'in ardında: sıra kâğıt › araçlar › SEO › Yayınla. .bl-duzen yoksa .bl-dok'tan sonra */
/* tas2-blog: kart ayar panelinin kayan gövdesinde, SEO bölümünün ardında. Gövde yoksa eski yer */
var dz=ana.parentNode,dok=ana.querySelector('.bl-dok'),pk=d.querySelector('#d-sonuc .tb-kay');
if(pk)pk.appendChild(kart);
else if(dz&&dz.classList&&dz.classList.contains('bl-duzen')&&dz.parentNode)dz.parentNode.insertBefore(kart,dz.nextSibling);
else if(dok&&dok.parentNode===ana)ana.insertBefore(kart,dok.nextSibling);else ana.appendChild(kart);
/* byux9: sekmeler ve Değiştir kitle bağlanır (bagli() iki kez bağlamaz; kitin DOMContentLoaded taraması da aynı öğeleri atlar).
   Kit yoksa Değiştir yalın aç/kapa (aria-expanded) olarak çalışır */
var KIT=!!(window.ck&&typeof window.ck.baslat==='function');
if(KIT){try{window.ck.baslat(kart)}catch(_k){KIT=false}}
if(!KIT)dg.addEventListener('click',function(){var a=!ayarAcik();dg.setAttribute('aria-expanded',a?'true':'false');ayar.hidden=!a});
function ayarAcik(){return dg.getAttribute('aria-expanded')==='true'}
/* özet satırı gizlenirken açık panel kapanır (kit durumu da: kit tıklamada açık paneli kapatır) */
function ayarKapat(){if(ayarAcik()){if(KIT)dg.click();else{dg.setAttribute('aria-expanded','false');ayar.hidden=true}}}
/* byux2 (O1/O2 tek amber): sonuç görünümünde sayfanın tek birincili her planda çalışan "Markdown kopyala" ([data-birincil]); form düğmesi
   ("Yeniden üret · 1 hak") btn-ink alır, panel.js tek birincil sırası onu aday saymaz (studyo-linkedin.js L9 birincilYaz kalıbı). Öteki
   görünümlerde (boş, yükleniyor, hata, duvar) form düğmesi birincil kalır. Görünüm studyo-blog.css'te (.st-uret.btn-ink çizgili) */
var uretB=d.getElementById('uret'),mdB=d.getElementById('bl-kopya-md'),onz=d.querySelector('.bl-sayfa .st-onizle');
function birincilYaz(){
  var ik=onz.getAttribute('data-gorunum')==='sonuc'&&mdB.getAttribute('aria-disabled')!=='true'&&!mdB.disabled;
  if(ik===uretB.classList.contains('btn-ink'))return;
  if(ik)uretB.classList.add('btn-ink');else uretB.classList.remove('btn-ink');
  if(typeof window.smcBirincil==='function')window.smcBirincil();
}
if(uretB&&mdB&&onz){mdB.setAttribute('data-birincil','');birincilYaz();
  if(window.MutationObserver)new MutationObserver(birincilYaz).observe(onz,{attributes:true,attributeFilter:['data-gorunum']})}

/* ---- durum ---- */
/* webD: bekle | hazir | bos | plan | giris | hata | kapali (not_ready: kanal gizlenir) */
var webD='bekle',siteler=[],kalici=null,listeP=null,is=false,son=null,anahtar=null,ilkGorus=false,hzMetin=null,basMeta=null,secKip=false;
function kanal(){return seciliMi(kWeb)?'web':seciliMi(kLi)?'linkedin':'instagram'}
/* secKip: 2'den çok sitede seçim kutusu (siteler[n].i = option), değilse segment radyoları */
function seciliSite(){for(var i=0;i<siteler.length;i++){if(secKip?String(siteler[i].s.id)===String(sSec.value):siteler[i].i.checked)return siteler[i]}return null}
function siteSecYap(si){if(secKip){if(si)sSec.value=String(si.s.id)}else siteler.forEach(function(x){x.i.checked=x===si})}
function tipIds(){return fk.hidden?tip.id:tip.id+' '+fk.id}
function farkYaz(){var r=istOku(ti.value),m=farkMetni(cihazFarkDk(r.ms>0?r.ms:Date.now()));if(fk.textContent!==m)fk.textContent=m;fk.hidden=!m;
  ti.setAttribute('aria-describedby',tipIds()+(ti.getAttribute('aria-invalid')==='true'?' '+hata.id:''))}
function hataYaz(m,odak){hata.textContent=m||'';hata.hidden=!m;if(!m&&ti.hasAttribute('aria-invalid')){ti.removeAttribute('aria-invalid');ti.setAttribute('aria-describedby',tipIds())}if(m&&odak&&odak.focus)odak.focus()}
/* byux9 inceleme 1: gün / saat hatası Değiştir kapalıyken gelirse (kit gönder tıklamasında paneli kapatır) panel açılır, odak alana; alan hatayı okur.
   Tıklama olayı bittikten sonra (kitin dışarı tıklama dinleyicisi aynı olayda yeniden kapatmasın) */
function tarihGoster(){
  ti.setAttribute('aria-invalid','true');ti.setAttribute('aria-describedby',tipIds()+' '+hata.id);
  setTimeout(function(){
    if(!kart.isConnected||!zPlan.checked||ozet.hidden)return;
    if(!ayarAcik()){if(KIT)dg.click();else{dg.setAttribute('aria-expanded','true');ayar.hidden=false}}
    try{ti.focus()}catch(_f){}
  },0);
}
/* sonuç alanı: [metin, düğüm…]; tek canlı bölge (byux1: S.durum'a ikinci kez yazılmaz); ton: ok | uyari | hata (studyo.css .not-*) */
/* sessiz: kullanıcının o an yaptığı bir işin sonucu değil (yenilemede kayıttan kurulan cümle, site değişimi): canlı bölge geçici olarak kapalı, sonraki yazımda açılır */
function ciktiYaz(parcalar,tur,sessiz){
  cikti.setAttribute('aria-live',sessiz?'off':'polite');
  while(cikti.firstChild)cikti.removeChild(cikti.firstChild);
  cikti.className='not bl-yy-cikti'+(tur?' not-'+tur:'');
  (parcalar||[]).forEach(function(x){if(x==null)return;cikti.appendChild(typeof x==='string'?d.createTextNode(x):x)});
}
function hzTemizle(){hz.hidden=true;hzMetin=null}
function sinirYaz(){var t=Date.now();ti.min=istDeger(t);ti.max=istDeger(t+UZAK-60000)}
/* byux4 (O8): gönderilmiş durumda düğme "Gönderildi" / "Planlandı" + onay simgesi; öteki durumlarda gönder simgesi */
function gbIkon(ad){
  var s=gb.querySelector('svg');if(s&&s.getAttribute('data-ik')===ad)return;
  var y=ikon(ad);y.setAttribute('data-ik',ad);gb.insertBefore(y,s||gb.firstChild);if(s)gb.removeChild(s);
}
function etiketYaz(gk){
  var sp=gb.querySelector('span'),c=kanal(),m,bitti=!!(gk&&gk.tam);
  gbIkon(bitti?'tamam':'gonder');
  if(bitti)m=gk.g.at&&!atGecti(gk.g)?T('Planlandı','Scheduled'):T('Gönderildi','Sent');
  else if(c==='linkedin')m=T('Kopyala ve LinkedIn’i aç','Copy and open LinkedIn');
  else if(zPlan.checked)m=bYayin.checked?T('Yayını planla','Schedule publishing'):T('Taslağı planla','Schedule draft');
  else m=bYayin.checked?T('Sitende yayınla','Publish on your site'):T('Taslak olarak gönder','Send as draft');
  if(sp)sp.textContent=m;
}
/* byux9: özet satırı (seçenek adları durum adı; fiil yalnız düğmede). Planlı saat okunamıyorsa yalnız "planlı" */
/* byux9 inceleme 7: gönderilmiş durumda (düğme "Gönderildi") zaman parçası "gönderildi"; planlı ve saati gelmemişse planlı saat kalır */
function ozetMetin(gt){
  var si=seciliSite();if(!si)return '';
  var ad=siteAdi(si),y=bYayin.checked,ms=zPlan.checked?istOku(ti.value).ms:NaN;
  var z=zPlan.checked?(isFinite(ms)?T('planlı: '+istYaz(ms),'scheduled: '+istYaz(ms)):T('planlı','scheduled')):T('şimdi gider','goes now');
  if(gt&&gt.tam&&!(gt.g.at&&!atGecti(gt.g)))z=T('gönderildi','sent');
  return T('“'+ad+'” sitesine · '+(y?'yayınlanmak üzere':'taslak olarak')+' · '+z,'To “'+ad+'” · '+(y?'as a live post':'as a draft')+' · '+z);
}
/* byux9 (A6-4): LinkedIn gönderisine uyarla: konu = başlık — açıklama, en çok 300 karakter (KONU_MAX); kabuk ?konu='yu yalnız alana yazar */
function uyarlaKonu(){
  var b=baslikAl(),m=String(k.meta()||'').replace(/\s+/g,' ').trim(),x=b&&m?b+' — '+m:(b||m),a=Array.from(x);
  return a.length>300?a.slice(0,299).join('').trim()+'…':x;
}
function durumYaz(){
  var c=kanal(),w=c==='web';
  if(webD==='kapali'&&w){sekmeSec(kLi);c='linkedin';w=false}
  var hazir=webD==='hazir'&&!!seciliSite();
  /* hata ya da site yokken özet, Değiştir (kip ve zaman alanları) ve kapak notu gizli */
  if(!hazir)ayarKapat();
  ozet.hidden=!hazir;
  sf.hidden=!siteler.length;
  bIp.textContent=bYayin.checked?T('Yayında: sitende herkese açık olur.','Live: it goes public on your site.')
    :T('Taslak: yönetim panelinde taslak olarak görünür; yayınlamadan önce gözden geçirirsin.','Draft: it shows up as a draft in your site’s admin panel; you review it before it goes live.');
  tk.hidden=!zPlan.checked;simdiP.hidden=zPlan.checked;
  if(zPlan.checked){sinirYaz();if(!ti.value)ti.value=istDeger(Date.now()+60*60000);farkYaz()}
  var gt=hazir&&!is?gonderim():null;
  if(hazir)ozetP.textContent=ozetMetin(gt);
  kapakP.hidden=!(hazir&&k.kapak());
  var li=c==='linkedin',ig=c==='instagram';
  if(li){liOnM.textContent=liMetin();var kq=uyarlaKonu();uyA.href=(EN?'/en/':'/')+(kq?'?konu='+encodeURIComponent(kq):'')}
  /* LinkedIn'den sonra tek kutu: düğmenin yerini kutunun Tekrar kopyala / LinkedIn'i aç düğmeleri alır */
  gb.hidden=ig||(li&&!hz.hidden);igA.hidden=!ig;uyA.hidden=!li;
  if(ig){var b=baslikAl().slice(0,200);igA.href=GORSEL+(b?'?konu='+encodeURIComponent(b):'')}
  /* sonuç alanı web gönderiminin; kanal kapandıysa (503) nedenini söyler */
  cikti.hidden=!(w||webD==='kapali');
  gb.setAttribute('aria-describedby',w&&hazir?hata.id+' '+ozetP.id:hata.id);
  /* byux4: bu taslak bu siteye aynı kip, saat ve içerikle gönderildiyse düğme pasif "Gönderildi"; bir girdi değişince yeniden açılır */
  var gk=w?gt:null;
  pasif(gb,is||(w&&!hazir)||!!(gk&&gk.tam));
  etiketYaz(gk);dilYaz();alanAdiYaz();farkNotu(gk);
}
/* byux7 inceleme 8: gönderimden sonra içerik (başlık, görsel) değiştiyse başarı satırının altında kısa not; aynı içeriğe dönünce kalkar.
   Yazarken duyurulmaz (canlı bölge kapalı; sonraki ciktiYaz açar) */
function farkNotu(gk){
  var v=cikti.querySelector('.bl-yy-cikti-fark'),ger=!!(gk&&!gk.tam&&!is&&gk.g.h!==icerik().h&&cikti.classList.contains('not-ok'));
  if(!!v===ger)return;
  if(v){v.parentNode.removeChild(v);return}
  cikti.setAttribute('aria-live','off');
  var n=el('span','bl-yy-cikti-not bl-yy-cikti-fark');n.appendChild(ikon('uyari'));
  n.appendChild(el('span',null,T('Önceki sürüm gönderildi; değişikliklerin henüz gitmedi.','The earlier version was sent; your changes haven’t gone yet.')));
  cikti.appendChild(n);
}
function dilYaz(){
  var si=seciliSite(),fark=!!(si&&webD==='hazir'&&siteEN(si.s)!==EN);
  siteler.forEach(function(x){if(fark&&x===si&&!secKip)x.i.setAttribute('aria-describedby',dilUy.id);else x.i.removeAttribute('aria-describedby')});
  if(fark&&secKip)sSec.setAttribute('aria-describedby',dilUy.id);else sSec.removeAttribute('aria-describedby');
  if(fark===!dilUy.hidden)return;
  while(dilP.firstChild)dilP.removeChild(dilP.firstChild);
  dilUy.hidden=!fark;if(!fark)return;
  dilP.appendChild(d.createTextNode(T('Bu site İngilizce, bu yazı Türkçe. İngilizce yazıyı ','This site is in Turkish, this post is in English. You can generate a Turkish post on the ')));
  dilP.appendChild(bag(EN?'/blog':'/en/blog',T('İngilizce Blog sayfasında','Turkish Blog page')));dilP.appendChild(d.createTextNode(T(' üretebilirsin.','.')));
}
[bTaslak,bYayin,zSimdi,zPlan].forEach(function(x){x.addEventListener('change',function(){hataYaz('');durumYaz()})});
sSec.addEventListener('change',function(){hataYaz('');siteCikti();durumYaz()});
/* byux4 inceleme 1: gün/saat değişince düğme yeniden açılır (yalnız kip değişiminde değil) */
['input','change'].forEach(function(t){ti.addEventListener(t,function(){hataYaz('');durumYaz()})});

/* not_ready / 503: Web sitesi sekmesi listeden çıkar (kitin ok tuşu gizli sekmeye düşmez), LinkedIn seçilir */
function webKapat(){
  webD='kapali';if(kWeb.parentNode)kWeb.parentNode.removeChild(kWeb);sWeb.p.hidden=true;
  if(seciliMi(kWeb))sekmeSec(kLi);
  durumYaz();
}
/* byux9 (G4-6, E4-7/E6-1, O4): ck-durum: başlık + kısa neden + ayrı Kod: satırı + en çok 1 eylem. Kod metne gömülmez */
function kodYaz(kod,durum){return kod+(!HATA[kod]&&durum>0?' · '+durum:'')}
/* byux9 inceleme 4: eylem bağlantı da olsa düğme görünümünde (Tekrar dene / Tekrar gönder ile tek tip; href aynı).
   İnceleme 2: eylem başlığı ve nedeni okur (odak eyleme geldiğinde ne olduğu duyulur) */
var dSay=0;
function durumKutu(baslik,neden,kod,eylemE){
  var v=el('div','ck-durum ck-durum--hata bl-yy-durum'),n=on+'d'+(++dSay);
  var bP=el('p','ck-durum__baslik',baslik),mP=el('p','ck-durum__metin',neden);bP.id=n+'-b';mP.id=n+'-m';v.appendChild(bP);v.appendChild(mP);
  v.appendChild(el('p','ck-durum__kod',T('Kod: ','Code: ')+kod));
  if(eylemE){
    if(eylemE.tagName==='A')eylemE.className='btn btn-cizgi btn-kucuk bl-yy-tekrar';
    eylemE.setAttribute('aria-describedby',bP.id+' '+mP.id);
    var e=el('div','ck-durum__eylem');e.appendChild(eylemE);v.appendChild(e);
  }
  return v;
}
function listeHata(v){while(lHata.firstChild)lHata.removeChild(lHata.firstChild);if(v)lHata.appendChild(v);lHata.hidden=!v}
function siteNot(parcalar){
  while(sNot.firstChild)sNot.removeChild(sNot.firstChild);
  (parcalar||[]).forEach(function(x){if(x!=null)sNot.appendChild(typeof x==='string'?d.createTextNode(x):x)});
  sNot.hidden=!(parcalar&&parcalar.length);
}
function sitelerKur(v){
  var once=seciliSite();once=once&&once.s.id;
  while(ss.firstChild)ss.removeChild(ss.firstChild);siteler=[];
  var pv={};(Array.isArray(v.providers)?v.providers:[]).forEach(function(p){if(p&&p.id!=null)pv[p.id]=p.name||p.id});
  var hep=Array.isArray(v.sites)?v.sites:[];
  hep.filter(function(s){return s&&SEND.indexOf(s.state)>=0}).forEach(function(s,n){
    /* byux4 (byux3 sonraki iş): etiket yoksa alan adı punycode (xn--) değil okunur biçimde (gorHost) */
    var ad=String(s.label||'').trim()||gorHost(s.base_url)||T('Site','Site'),pr=pv[s.provider]||pv[s.platform]||s.platform||'';
    var i=radyo(ss,'site',String(s.id),pr?ad+' · '+pr:ad,once!=null?String(s.id)===String(once):n===0);
    i.addEventListener('change',function(){hataYaz('');siteCikti();durumYaz()});siteler.push({s:s,i:i});
  });
  /* byux9: 2'den çok sitede seçim kutusu: radyolar seçeneğe dönüşür (aynı ad ve sıra) */
  secKip=siteler.length>2;
  while(sSec.firstChild)sSec.removeChild(sSec.firstChild);
  if(secKip){
    while(ss.firstChild)ss.removeChild(ss.firstChild);
    siteler.forEach(function(x){var o=el('option',null,x.i.parentNode.querySelector('label').textContent);o.value=String(x.s.id);sSec.appendChild(o);if(x.i.checked)sSec.value=o.value;x.i=o});
  }
  sSec.hidden=!secKip;
  if(siteler.length&&!seciliSite())siteSecYap(siteler[0]);
  var tek=siteler.length===1;
  ss.hidden=!siteler.length||secKip||tek;sTek.hidden=!tek;sTek.textContent=tek?siteler[0].i.parentNode.querySelector('label').textContent:'';
  if(!siteler.length){
    webD='bos';
    siteNot([hep.some(function(s){return s&&s.state!=='kaldirildi'})?T('Gönderime hazır site yok; sitenin bağlantısını Otomatik blog’da kontrol et. ','No site is ready to receive posts; check the site connection in Blog autopilot. ')
      :T('Henüz bağlı site yok. ','No site is connected yet. '),bag(OTO,T('Site bağla','Connect a site'))]);
  }else{webD='hazir';siteNot(null)}
}
function tekrarDugme(){var b=el('button','btn btn-cizgi btn-kucuk bl-yy-tekrar',T('Yeniden dene','Try again'));b.type='button';b.addEventListener('click',function(){listeYaz(true,true)});return b}
function girisNot(){siteNot([T('Web sitene göndermek için giriş yap. ','Sign in to send to your website. '),bag(GIRIS,T('Giriş yap','Sign in'))])}
/* byux9 inceleme 2: "Tekrar dene" kutuyla birlikte silinir; odak önce yükleniyor satırına, sonuç gelince eyleme (hata: yeni Tekrar dene,
   hazır: Değiştir, not: bağlantısı; hiçbiri yoksa kart başlığı). Yalnız kullanıcının başlattığı yeniden denemede (odak) */
function odakSonra(){
  var a=lHata.hidden?null:lHata.querySelector('.ck-durum__eylem'),x=a&&a.firstChild;
  if(!x&&!ozet.hidden)x=dg;
  if(!x&&!sNot.hidden)x=sNot.querySelector('a');
  try{(x||h).focus()}catch(_f){}
}
function listeYaz(yeni,odak){
  if(!oturum()){
    /* oturum yok: Web sitesi için giriş bağlantısı; hızlı paylaş çalışır */
    webD='giris';bekleP.hidden=true;
    girisNot();
    durumYaz();if(odak)odakSonra();return;
  }
  webD='bekle';bekleP.hidden=false;siteNot(null);listeHata(null);durumYaz();
  if(odak)try{bekleP.focus()}catch(_f){}
  if(!listeP||yeni)listeP=api('GET','/app/cms');
  listeP.then(function(y){
    if(!kart.isConnected)return;
    bekleP.hidden=true;
    listeSonuc(y);if(odak)odakSonra();
  });
}
function listeSonuc(y){
  var v=y.data,kod=hataKodu(y);
  if(!v||!v.ok){
    listeP=null;
    if(kod==='not_ready'||y.status===503){webKapat();return}
    /* plan / oturum: hata değil, yol notu (Pro'ya geç / Giriş yap). Öteki kodlar ck-durum: "Site listesi alınamadı" + neden + Kod + tek eylem */
    if(kod==='plan_required'||kod==='auth'){webD=kod==='auth'?'giris':'plan';siteNot([hataMetni(kod),' ',yolBag(kod)]);durumYaz();return}
    webD='hata';
    listeHata(durumKutu(T('Site listesi alınamadı','Couldn’t load your sites'),hataMetni(kod),kodYaz(kod,y.status),yolBag(kod)||tekrarDugme()));
    durumYaz();return;
  }
  if(v.limits&&v.limits.plan_required){
    webD='plan';siteNot([hataMetni('plan_required'),' ',yolBag('plan_required')]);durumYaz();return;
  }
  sitelerKur(v);kayittanKur();durumYaz();
}

/* ---- gönder: Web sitesi ---- */
function basit(s){var x=0;for(var i=0;i<s.length;i++)x=(x*31+s.charCodeAt(i))|0;return x}
/* ---- byux4 (G4-5 + E4-3, DENETIM §2-7 güvenli yol): yerel gönderim kaydı ----
   localStorage 'studyo-blog-gonderim': [{k:'taslakId|başlık özeti',site,mode,at,ts,h}] (inceleme 8: başlığın kendisi tarayıcıda kalmaz). Her taslak + site için son başarılı gönderim; en çok 20 kayıt, 30 gün.
   at: seçilen planlı saat (ISO) ya da null; h: gövde + kapak özeti (görsel değişince de yeniden açılır). Kayıt seçili site, kip, saat ve içerikle
   aynıysa düğme pasif "Gönderildi" / "Planlandı"; biri değişince açılır ama tıklamada ck.onayla sorar (sitede ikinci bir yazı oluşur).
   Deterministik rid YOK: cms.js byRid hata durumundaki satırı da döndürür (başarısız gönderim bir daha denenemezdi). Ağ / sunucu hatasında aynı rid ile
   yeniden deneme eskisi gibi (son). Taslak numarası yoksa kayıt yalnız sayfa belleğinde; depo yoksa ya da yazılamazsa bellekte sürer. */
var KAYIT='studyo-blog-gonderim',KAYIT_MAX=20,KAYIT_OMUR=30*86400000,bellek=[],gecici=[],depoBozuk=false,kurulan=null;
function depo(){try{return window.localStorage||null}catch(_d){return null}}
function kayitGecerli(x,t){
  return !!x&&typeof x==='object'&&typeof x.k==='string'&&x.k.length<=420&&typeof x.site==='string'&&(x.mode==='draft'||x.mode==='publish')
    &&(x.at==null||typeof x.at==='string')&&typeof x.h==='string'&&typeof x.ts==='number'&&x.ts<=t+60000&&t-x.ts<KAYIT_OMUR;
}
function kalicilar(){
  var ls=depoBozuk?null:depo(),v=bellek,t=Date.now();
  if(ls){try{v=JSON.parse(ls.getItem(KAYIT)||'[]')}catch(_k){v=[]}}
  return (Array.isArray(v)?v:[]).filter(function(x){return kayitGecerli(x,t)});
}
function kayitBul(ta,site){var g=null;kalicilar().concat(gecici).forEach(function(x){if(x.k===ta&&x.site===site&&(!g||x.ts>=g.ts))g=x});return g}
function kayitEkle(x){
  var kalici=x.k.charAt(0)!=='|',l=(kalici?kalicilar():gecici).filter(function(y){return !(y.k===x.k&&y.site===x.site)});
  l.push(x);l=l.slice(-KAYIT_MAX);
  if(!kalici){gecici=l;return}
  bellek=l;var ls=depoBozuk?null:depo();if(!ls)return;
  try{ls.setItem(KAYIT,JSON.stringify(l))}catch(_y){depoBozuk=true}
}
function taslakAnahtar(){var id=k.taslakId();return (id==null?'':String(id))+'|'+basit(kimlikAl())}
/* inceleme 2: Pexels görselinin boyut sorgusu (?h=650 / ?w=940) özete girmez; Geçmiş'ten açılan yazıda görsel adresleri başka boyutla gelir */
function pxSade(s){return String(s||'').replace(/(https:\/\/images\.pexels\.com\/[^?\s)"]*)\?[^\s)"]*/g,'$1')}
/* byux15: meta da özete girer, başlıkla aynı kuralla: önerilen meta (köprü kimlikMeta) düzenlenmediyse özet eskisiyle bayt bayt aynı
   (meta gitmeden önceki kayıtlar "Gönderildi" kalır); düzenlenince ':m' parçası eklenir, düğme açılır, fark notu çıkar */
function metaAl(){return String(k.meta()||'').replace(/\s+/g,' ').trim()}
function metaIlk(){return typeof k.kimlikMeta==='function'?String(k.kimlikMeta()||'').replace(/\s+/g,' ').trim():metaAl()}
function icerik(){var md=String(k.govde?k.govde():k.md()||'').trim(),kp=k.kapak(),o=pxSade(md),b=baslikAl(),m=metaAl();
  return {md:md,kp:kp,m:m,h:o.length+':'+basit(o)+':'+pxSade(kp&&kp.url)+(b!==kimlikAl()?':b'+basit(b):'')+(m!==metaIlk()?':m'+basit(m):'')}}
function kayitAt(g){return g.at?istDeger(Date.parse(g.at)):''}
/* inceleme 3: planlanan saati geçmiş kayıt gitmiş sayılır; "Şimdi" ile aynıdır (geçmiş saat formu geçersiz bırakmasın) */
function atGecti(g){return !!g.at&&!(Date.parse(g.at)>Date.now())}
function zamanAyni(g){var v=zPlan.checked?String(ti.value||''):'';return kayitAt(g)===v||(v===''&&atGecti(g))}
function siteBul(id){for(var i=0;i<siteler.length;i++){if(String(siteler[i].s.id)===id)return siteler[i]}return null}
/* seçili site için kayıt; tam: kip, saat ve içerik de aynı (gönderilmiş durum) */
function gonderim(){
  var si=webD==='hazir'?seciliSite():null;if(!si||!k.hazir())return null;
  var g=kayitBul(taslakAnahtar(),String(si.s.id));if(!g)return null;
  return {g:g,si:si,tam:g.mode===(bYayin.checked?'publish':'draft')&&zamanAyni(g)&&g.h===icerik().h};
}
function gecmisCumle(g,ad){
  var t=istYaz(g.at?Date.parse(g.at):g.ts);
  if(g.at)return g.mode==='publish'?T('Bu yazı “'+ad+'” sitesinde '+t+' için yayına planlandı.','This post is scheduled to go live on “'+ad+'” on '+t+'.')
    :T('Bu yazı “'+ad+'” sitesine '+t+' için taslak olarak planlandı.','This post is scheduled to reach “'+ad+'” as a draft on '+t+'.');
  /* ykux6: "şimdi" kaydı da İstanbul saatiyle ve "(İstanbul)" ekiyle; iç içe parantez olmasın diye saat iki noktadan sonra */
  return g.mode==='publish'?T('Bu yazı “'+ad+'” sitesinde yayınlanmak üzere gönderildi: '+t+'.','This post was sent to go live on “'+ad+'”: '+t+'.')
    :T('Bu yazı “'+ad+'” sitesine taslak olarak gönderildi: '+t+'.','This post was sent to “'+ad+'” as a draft: '+t+'.');
}
/* yenilemede ve Geçmiş'ten açılışta: taslağın en son gönderildiği site, kip ve saat seçilir; sonuç alanı boşsa ne zaman nereye gittiği yazılır.
   Taslak başına bir kez (kurulan); site listesi hazır değilse liste gelince */
function kayittanKur(){
  if(webD!=='hazir'||!k.hazir())return;
  var ta=taslakAnahtar();if(kurulan===ta)return;kurulan=ta;
  var g=null;kalicilar().concat(gecici).forEach(function(x){if(x.k===ta&&siteBul(x.site)&&(!g||x.ts>=g.ts))g=x});
  if(!g)return;
  var si=siteBul(g.site);siteSecYap(si);
  var plan=!!g.at&&!atGecti(g);
  bYayin.checked=g.mode==='publish';bTaslak.checked=!bYayin.checked;zPlan.checked=plan;zSimdi.checked=!plan;
  if(plan){sinirYaz();ti.value=kayitAt(g)}
  if(!cikti.firstChild)kayitCikti(g,si);
}
/* inceleme 4: geri kurulan cümle duyurulmaz (byux1 tek duyuru; açılış duyurusunun ardından ikinci okuma olmaz) */
function kayitCikti(g,si){ciktiYaz([gecmisCumle(g,siteAdi(si)),' ',bag(OTO,T('Otomatik blog’da izle','Track it in Blog autopilot'))],'ok',true)}
/* inceleme 7: site değişince eski başarı kutusu kalmaz; seçilen siteye gönderim varsa onun cümlesi, yoksa boş. Hata / uyarı kutusuna dokunmaz */
function siteCikti(){
  if(is||(cikti.firstChild&&!cikti.classList.contains('not-ok')))return;
  var si=seciliSite(),g=si&&k.hazir()?kayitBul(taslakAnahtar(),String(si.s.id)):null;
  if(g)kayitCikti(g,si);else if(cikti.firstChild)ciktiYaz(null,null,true);
}
/* byux3 (A6-2/E4-4/E2-1, O7): geri alınamaz yayında kit onayı (ck.onayla; odak Vazgeç'te başlar, kapanınca gönder düğmesine döner).
   Ne zaman: Yayın + Şimdi her zaman; Yayın + Planla yalnız yazıda doğrulanmalı işareti varsa. Taslak ve işaretsiz planlı gönderim sormaz.
   Vazgeç'te istek gitmez; onayda webGonder(true) her şeyi yeniden doğrular. Kit yüklenmediyse eski davranış (sormadan gönderir) */
var soruyor=false;
function isaretSay(){try{return k.isaret?Math.max(0,k.isaret()|0):0}catch(_i){return 0}}
function siteAdi(si){return String(si.s.label||'').trim()||gorHost(si.s.base_url)||T('bağlı site','your connected site')}
function isaretCumle(n){return T('Yazıda '+n+' doğrulanmalı yer var; köşeli parantezler sitende görünür.','The post has '+n+(n===1?' place':' places')+' to verify; the square brackets will show on your site.')}
/* kit penceresi: kit yoksa ya da tarayıcıda <dialog> showModal yoksa (çok eski Safari) pencere açılmaz, söz çözülmez: sormadan gönder */
function sor(o,devam){
  var ck=window.ck;
  if(!ck||typeof ck.onayla!=='function'||typeof window.HTMLDialogElement!=='function'||typeof HTMLDialogElement.prototype.showModal!=='function'){devam();return}
  soruyor=true;
  /* kit odağı açılıştaki etkin öğeye geri verir; Safari/iOS'ta tık düğmeyi odaklamaz (odak body'de kalırdı) */
  try{gb.focus({preventScroll:true})}catch(_f){}
  ck.onayla(o).then(function(evet){soruyor=false;if(evet&&kart.isConnected&&!kart.hidden)devam()},function(){soruyor=false});
}
function yayinOnay(si,plan,devam){
  var n=isaretSay(),ad=siteAdi(si),m=plan
    ?T('Planladığın saatte “'+ad+'” sitesinde herkese açık olur. Yayından sonra geri almak için sitenden kaldırman gerekir.','It goes public on “'+ad+'” at the time you scheduled. Once it’s live, you’ll need to remove it from your site to undo it.')
    :T('“'+ad+'” sitesinde herkese açık olur. Geri almak için sitenden kaldırman gerekir.','It goes public on “'+ad+'”. To undo it, you’ll need to remove it from your site.');
  if(n)m+=' '+isaretCumle(n);
  sor({baslik:plan?T('Yazı planladığın saatte sitende yayınlansın mı?','Publish the post on your site at the scheduled time?'):T('Yazı sitende hemen yayınlansın mı?','Publish the post on your site right away?'),
    metin:m,tamam:plan?T('Yayını planla','Schedule publishing'):T('Sitende yayınla','Publish on your site'),iptal:T('Vazgeç','Cancel')},devam);
}
/* byux4 (E4-3, O7): bu taslak bu siteye daha önce gönderildiyse ve site dışında bir şey (kip, saat, içerik) değiştiyse tek pencere sorar;
   yayın kipinde yayın onayının cümleleri de aynı pencerede (iki pencere art arda açılmaz). Odak Vazgeç'te, Vazgeç'te istek yok */
function tekrarOnay(si,g,mode,plan,devam){
  var m=gecmisCumle(g,siteAdi(si))+' '+T('Yeniden göndermek sitende ikinci bir yazı oluşturur.','Sending it again creates a second post on your site.'),n=isaretSay();
  if(mode==='publish'){m+=' '+(plan?T('Yeni yazı planladığın saatte herkese açık olur.','The new post goes public at the time you scheduled.'):T('Yeni yazı hemen herkese açık olur.','The new post goes public right away.'));if(n)m+=' '+isaretCumle(n)}
  sor({baslik:T('Yazı yeniden gönderilsin mi?','Send the post again?'),metin:m,tamam:T('Yine de gönder','Send anyway'),iptal:T('Vazgeç','Cancel')},devam);
}
function webGonder(onayli){
  var si=seciliSite();
  if(webD!=='hazir'||!si){
    var m=webD==='giris'?hataMetni('auth'):webD==='plan'?hataMetni('plan_required'):webD==='bos'?T('Önce bir site bağla.','Connect a site first.')
      :webD==='bekle'?T('Bağlı siteler okunuyor; biraz bekle.','Reading your connected sites; wait a moment.'):T('Site listesi alınamadı. Yeniden dene.','The site list could not be loaded. Try again.');
    hataYaz(m);return;
  }
  /* byux7 inceleme 1: başlık alanı en çok 90: boşsa kendi cümlesi ve odak alana (sunucunun 'title' kodu eski metinle kalır) */
  var baslik=baslikAl();if(!baslik){hataYaz(T('Başlık boş; SEO kontrolündeki Başlık alanına yaz.','The title is empty; add one in the Title field of the SEO check.'),typeof k.baslikAlani==='function'?k.baslikAlani():null);return}
  var ic=icerik(),md=ic.md;if(!md){hataYaz(hataMetni('markdown'));return}
  var mode=bYayin.checked?'publish':'draft',at=null,atSec=null;
  var ta=taslakAnahtar(),g=kayitBul(ta,String(si.s.id));
  /* byux4: aynı site, kip, saat ve içerikle gönderilmiş (düğme zaten pasif "Gönderildi"): ikinci istek yok */
  if(g&&g.mode===mode&&zamanAyni(g)&&g.h===ic.h)return;
  if(zPlan.checked){
    var ms=istOku(ti.value).ms;
    /* dakika yuvarlaması için 1 dk pay (ti.min saniyesiz yazılır) */
    if(!(ms>=Date.now()-60000&&ms<=Date.now()+UZAK-60000)){sinirYaz();hataYaz(hataMetni('at'));tarihGoster();return}
    /* ykux6: sunucuya kuyruktaki gibi +03:00 (aynı an); yerel kayıt ISO (Z) kalır, kayitAt İstanbul saatine çevirir */
    at=istIso(Math.max(ms,Date.now()));atSec=new Date(ms).toISOString();
  }
  var govde={title:baslik,markdown:md,mode:mode},kp=ic.kp;
  /* byux15 (B2): meta açıklama sitede yazının özeti olur; boşsa alan gitmez (sunucu özeti ilk paragraftan yapar) */
  if(ic.m)govde.meta=ic.m;
  if(at)govde.at=at;
  if(kp&&kp.url){govde.cover_url=kp.url;govde.cover_credit=((siteEN(si.s)?'Photo: ':'Fotoğraf: ')+(kp.credit||'Pexels')+' / Pexels').slice(0,200)}
  /* çift tıklama / ağ hatasından sonra yeniden deneme: aynı içerik aynı rid → sunucu aynı satırı döner */
  var an=[si.s.id,mode,at||'',baslik,md.length,basit(md),govde.cover_url||'',ic.m.length,basit(ic.m)].join('|');
  /* inceleme 5: aynı gönderim zaten onaylandıysa (ağ / sunucu hatasından sonra yeniden deneme) pencere bir daha açılmaz */
  if(!onayli&&son&&son.an===an&&son.onay)onayli=true;
  /* byux4: bu siteye daha önce gönderilmiş taslak (kip, saat ya da içerik değişti): yeniden gönderim ikinci yazı demek, önce sorulur */
  if(g&&!onayli){tekrarOnay(si,g,mode,!!at,function(){webGonder(true)});return}
  if(mode==='publish'&&!onayli&&(!at||isaretSay())){yayinOnay(si,!!at,function(){webGonder(true)});return}
  govde.rid=son&&son.an===an?son.rid:rastgeleRid();son={an:an,rid:govde.rid,onay:!!onayli};
  is=true;pasif(gb,true);gb.setAttribute('aria-busy','true');ciktiYaz([T('Gönderiliyor…','Sending…')]);
  api('POST','/app/cms/'+encodeURIComponent(si.s.id)+'/push',govde).then(function(y){
    is=false;gb.removeAttribute('aria-busy');
    if(!kart.isConnected)return;
    var kod=hataKodu(y);
    if(y.data&&y.data.ok){
      kayitEkle({k:ta,site:String(si.s.id),mode:mode,at:atSec,ts:Date.now(),h:ic.h});kurulan=ta;
      var izle=bag(OTO,T('Otomatik blog’da izle','Track it in Blog autopilot'));
      var m=at?T('Planlandı: '+istYaz(Date.parse(at))+' — o saatte '+(mode==='publish'?'sitende yayınlanır.':'sitene taslak olarak gider.'),
          'Scheduled: '+istYaz(Date.parse(at))+' — it '+(mode==='publish'?'goes live on your site':'reaches your site as a draft')+' then.')
        :mode==='publish'?T('Sıraya alındı: birkaç dakika içinde sitende yayında olur.','Queued: it goes live on your site within a few minutes.')
        :T('Sıraya alındı: birkaç dakika içinde sitenin yönetim panelinde taslak olarak görünür.','Queued: it shows up as a draft in your site’s admin panel within a few minutes.');
      /* byux3: taslakta işaret varsa soru yok; başarı satırının ardında uyarı notu (aynı canlı bölge). byux4 (byux3 sonraki iş): onaylı yayında da
         not kalır; köşeli parantezler sitende görüneceği için yayından sonra düzeltmesi söylenir */
      var n=isaretSay(),uy=null;
      if(n){uy=el('span','bl-yy-cikti-not');uy.appendChild(ikon('uyari'));
        uy.appendChild(el('span',null,mode==='draft'?T(n+' doğrulanmalı yer var; yayınlamadan önce sitende düzelt.',n+(n===1?' place to verify; fix it':' places to verify; fix them')+' on your site before publishing.')
          :T(n+' doğrulanmalı yer köşeli parantezle sitende görünecek; yayından sonra sitende düzelt.',n+(n===1?' place to verify will show':' places to verify will show')+' in square brackets on your site; fix '+(n===1?'it':'them')+' there once it’s live.')))}
      ciktiYaz([m,' ',izle,uy],'ok');durumYaz();return;
    }
    if(kod==='not_ready'||y.status===503){son=null;ciktiYaz([hataMetni('not_ready')],'uyari');webKapat();return}
    if(kod==='bad_input'){var f=y.data&&y.data.field;son=null;
      if(f==='at'){hataYaz(hataMetni('at'));ciktiYaz(null);durumYaz();tarihGoster();return}
      if(f==='title'||f==='markdown'){kod=f}
    }
    /* sunucunun kesin reddi: aynı rid tekrar kullanılmaz; ağ/sunucu hatasında aynı rid ile yeniden denenir */
    if(kod!=='network'&&kod!=='server'&&!(y.status>=500))son=null;
    var mt2=hataMetni(kod);
    if(kod==='daily_limit'&&y.data&&y.data.reset_at){var r=Date.parse(y.data.reset_at);if(isFinite(r))mt2=T('Günlük gönderim sınırı doldu. '+istYaz(r)+' sonrası yeniden dene.','The daily sending limit is reached. Try again after '+istYaz(r)+'.')}
    /* byux9 (O4): "Gönderilemedi" + neden + Kod + tek eylem: yol bağlantısı; yoksa ağ / sunucu hatasında "Tekrar gönder" (aynı rid) */
    var yb=yolBag(kod);if(!yb&&son)yb=tekrarGonder();
    ciktiYaz([durumKutu(T('Gönderilemedi','Couldn’t send'),mt2,kodYaz(kod,y.status),yb)],'hata');
    /* byux9 inceleme 5: oturum kapandı: ck-durum zaten "Giriş yap" diyor; site notu ikinci kez yazmaz (sonuç alanı boşalınca not döner, k.yenile) */
    if(kod==='auth'){webD='giris';siteNot(null)}
    else if(kod==='plan_required'){webD='plan'}
    else if(kod==='site_state'||kod==='not_found'){listeP=null}
    durumYaz();
  });
}

/* ağ / sunucu hatasından sonra aynı gönderimi yeniden dener (son.rid korunur); odak önce gönder düğmesine (kutu yeniden kurulur) */
function tekrarGonder(){
  var b=el('button','btn btn-cizgi btn-kucuk bl-yy-tekrar',T('Tekrar gönder','Send again'));b.type='button';
  b.addEventListener('click',function(){if(is||soruyor)return;hataYaz('');try{gb.focus({preventScroll:true})}catch(_f){}webGonder()});return b;
}

/* ---- gönder: LinkedIn (hızlı paylaş; sunucu yok) ---- */
/* byux9 (G4-7): sonuçta tek kutu: "Metin kopyalandı" (ya da kopyalanamadı) + [Tekrar kopyala] [LinkedIn'i aç ↗] aynı satırda. Adım listesi ve
   sonuç alanındaki ikinci cümle yok. Kutunun durum satırı kartın LinkedIn için tek canlı bölgesi (görünür olduktan sonra yazılır) */
var hzP=el('p','bl-yy-hz-durum');hzP.id=on+'hz-durum';hzP.setAttribute('role','status');
var hzIk=el('span','bl-yy-hz-ik'),hzM=el('span');hzP.appendChild(hzIk);hzP.appendChild(hzM);hz.appendChild(hzP);
var hzSira=el('div','bl-yy-hz-sira');hz.appendChild(hzSira);
var kb=dugme('btn-cizgi bl-yy-kopya','aciklama',T('Tekrar kopyala','Copy again'));hzSira.appendChild(kb);
var acA=el('a','btn btn-cizgi bl-yy-ac');acA.appendChild(ikon('dis'));acA.appendChild(el('span',null,T('LinkedIn’i aç','Open LinkedIn')));acA.href=LI_URL;yeniSekme(acA);hzSira.appendChild(acA);
var hzZ=null;
function hzDurum(ok){
  hz.className='bl-yy-hizli'+(ok?'':' bl-yy-hizli--uyari');
  while(hzIk.firstChild)hzIk.removeChild(hzIk.firstChild);hzIk.appendChild(ikon(ok?'tamam':'uyari'));
  var m=ok?T('Metin kopyalandı','Text copied'):T('Metin kopyalanamadı; yukarıdaki metin seçili, oradan kopyala.','The text couldn’t be copied; it’s selected above, copy it from there.');
  hzM.textContent='';clearTimeout(hzZ);hzZ=setTimeout(function(){hzM.textContent=m},30);
}
/* byux9 inceleme 6: kabuğun yedek kopyalaması (geçici textarea) odağı body'ye düşürür. Başarıda odak tıklanan düğmeye döner; başarısızlıkta
   önizleme odak alır ve metni seçili gelir (klavyeyle de kopyalanır) */
function odakGeri(b){if(b&&(!d.activeElement||d.activeElement===d.body))try{b.focus({preventScroll:true})}catch(_f){}}
function onizlemeSec(){
  try{liOnM.focus({preventScroll:false})}catch(_f){}
  try{var r=d.createRange(),sl=window.getSelection();r.selectNodeContents(liOnM);sl.removeAllRanges();sl.addRange(r)}catch(_s){}
}
function kopya(b,sessiz){
  var metin=hzMetin||liMetin();
  S.kopyala(metin,function(){var sp=b&&b.querySelector('span');if(sp){sp.textContent=T('Kopyalandı','Copied');setTimeout(function(){sp.textContent=T('Tekrar kopyala','Copy again')},2500)}if(!sessiz)hzDurum(true);odakGeri(b)},
    function(){if(!sessiz){hzDurum(false);onizlemeSec()}});
}
kb.addEventListener('click',function(){kopya(kb,false)});
acA.addEventListener('click',function(){kopya(null,true)});
function liGonder(){
  var metin=liMetin();
  if(!metin){hataYaz(T('Paylaşılacak başlık ya da açıklama yok.','There is no title or description to share.'));return}
  if(uzunluk(metin)>LI_MAX){hataYaz(T('Metin LinkedIn için en çok '+LI_MAX+' karakter olabilir.','The text can be at most '+LI_MAX+' characters for LinkedIn.'));return}
  /* pencere tıklama anında açılır (açılır pencere engeli); kopyalama ardından */
  var w=null;try{w=window.open(LI_URL,'_blank','noopener')}catch(_w){w=null}
  hzMetin=metin;hzM.textContent='';hz.hidden=false;
  void w;
  /* gönder düğmesi kutuya yer bırakır (gizlenir): odak kutunun ilk düğmesine; kopyalama ardından (inceleme 6: başarısızlıkta önizlemeye) */
  var ae=d.activeElement,gbOdak=ae===gb;durumYaz();
  if(!ae||ae===d.body||gbOdak)try{kb.focus({preventScroll:false})}catch(_f){}
  S.kopyala(metin,function(){hzDurum(true);odakGeri(kb)},function(){hzDurum(false);onizlemeSec()});
}

gb.addEventListener('click',function(){
  hataYaz('');
  if(is||soruyor)return;
  var c=kanal();
  if(c==='linkedin'){liGonder();return}
  if(pasifMi(gb)&&webD==='hazir'&&seciliSite())return;
  webGonder();
});

/* ---- köprü: yazı değişince kart görünür/gizli; ilk görünüşte site listesi bir kez ---- */
k.yenile=function(){
  var var0=!!k.hazir();
  kart.hidden=!var0;
  if(!var0){hataYaz('');ciktiYaz(null);hzTemizle();son=null;anahtar=null;kurulan=null;basMeta=null;return}
  var an=String(k.taslakId()||'')+'|'+kimlikAl(),bm=baslikAl()+'\n'+String(k.meta()||'').trim();
  if(anahtar!==null&&an!==anahtar){hataYaz('');ciktiYaz(null);hzTemizle();son=null;if(webD==='giris')girisNot()}
  /* byux7: aynı taslakta başlık / açıklama düzenlendi: eski hata ve eski metinli LinkedIn kutusu kalkar, gönderim sonucu durur */
  else if(basMeta!==null&&bm!==basMeta){hataYaz('');if(!hz.hidden&&hzMetin!==liMetin())hzTemizle()}
  anahtar=an;basMeta=bm;
  if(!ilkGorus){ilkGorus=true;listeYaz(false)}else{kayittanKur();durumYaz()}
};
k.yenile();
})();
