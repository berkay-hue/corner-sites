/* Social Media Corner Stüdyo — Otomatik blog (A14; B3: ayrı sayfa).
   /blog-otomatik ve /en/blog-autopilot sayfalarında yüklenir; smc-hesap.js window.smcCmsBasla(api) çağırır.
   Sıklık: haftada 1/2/3 ya da günde 1 (7); planın üst sınırı limits.per_week_max (yoksa 3).
   Plan kilidi (C2): limits.plan_required doluysa ya da limits.sites 0 ise (demo/basic) sayfa kilitli: bağlanma formu gizli,
   Pro'ya yükselt kutusu; var olan siteler görünür (yalnız Duraklat/Kaldır). last_error "plan_required" = plan nedeniyle duraklatıldı.
   Sağlayıcı adı site.provider'dan (Cloudflare Pages satırı platform "github" + provider "cloudflare").
   Site sınırı (24.11): Pro ve Enterprise tek site (limits.sites; enterprise'a ek site iletişimle). Sınır doluysa platform
   kartları ve form gizlenir, yerine "ek site için bizimle iletişime geç" kutusu (ILETISIM, başlıktaki Teklif al ile aynı adres).
   Sıradaki yazılar (25.11; obux6: çip şeridi + Yaklaşan tek liste, geçmiş Gönderilenler): yazı yayın saatinden ~24 saat önce hazırlanır ('hazir', publish_at = gönderim anı). Kullanıcı
   önizler (/view), düzenler (/edit), şimdi yayınlar (/now), erteler (/reschedule, en çok 30 gün) ya da atlar (/skip; henüz
   yazılıyorsa hak iade edilir). Açık panel ya da odak bu bölümdeyse yoklama yeniden çizmez (girilenler kaybolmasın).
   Veri yalnız textContent/createElement ile yazılır; innerHTML yok. Satır içi stil yok (CSP style-src 'self'). */
(function(){
'use strict';
var d=document;
var EN=d.documentElement.getAttribute('lang')==='en';
function L(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function ekle(ust){for(var i=1;i<arguments.length;i++){var c=arguments[i];if(c)ust.appendChild(c)}return ust}
var sira=0;function uid(on){sira+=1;return 'cms-'+(on||'x')+'-'+sira}
/* Faz 5 C-2: devre dışı alana görünür nedeni aria-describedby ile bağla */
function dby(b,id,on){if(!b||!id)return;var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
  if(on)l.push(id);if(l.length)b.setAttribute('aria-describedby',l.join(' '));else b.removeAttribute('aria-describedby')}
function dz(x){return Array.isArray(x)?x:[]}
function str(x){return x==null?'':String(x)}
function yerel(o,k){return o?str(EN?(o[k+'_en']||o[k+'_tr']):(o[k+'_tr']||o[k+'_en'])):''}
var PLANLAR=EN?'/en/pricing':'/fiyatlar';
/* Faz 4: kilitli blokta tek yükseltme çağrısı, plan adı ve fiyatıyla. Fiyat /fiyatlar ve /en/pricing ile aynı olmalı (studyo-fiyat-uyum.test.mjs denetler) */
var PRO_CAGRI=L('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included');
var ILETISIM=EN?'https://socialmediacorner.co/en/contact#form':'https://socialmediacorner.co/iletisim#form';
/* Ayarlar sayfası (e-posta doğrulamasını yeniden gönderme burada; seo-analiz/chatbot HESAP ile aynı) */
var HESAP=EN?'/en/hesap/settings':'/hesap/ayarlar';
var GUNLER=[[1,'Pzt','Mon','Pazartesi','Monday'],[2,'Sal','Tue','Salı','Tuesday'],[3,'Çar','Wed','Çarşamba','Wednesday'],[4,'Per','Thu','Perşembe','Thursday'],[5,'Cum','Fri','Cuma','Friday'],[6,'Cmt','Sat','Cumartesi','Saturday'],[7,'Paz','Sun','Pazar','Sunday']];
/* DOĞRULANMALI: gün numarası 1=Pazartesi … 7=Pazar (ISO) varsayıldı; çekirdek next_run_at hesabı aynı ölçeği kullanmalı. */
var VARSAYILAN_GUN={1:[2],2:[2,4],3:[1,3,5],7:[1,2,3,4,5,6,7]};
var SIKLIK=[[1,'Haftada 1','1 a week'],[2,'Haftada 2','2 a week'],[3,'Haftada 3','3 a week'],[7,'Günde 1','Daily']];
function siklikOk(n){return n===1||n===2||n===3||n===7}
var UZUNLUK=[['short','Kısa','Short'],['medium','Orta','Medium'],['long','Uzun','Long']];
var TON=[['samimi','Samimi','Friendly'],['profesyonel','Profesyonel','Professional'],['ogretici','Öğretici','Educational'],['cesur','Cesur','Bold']];
var DIL=[['tr','Türkçe','Turkish'],['en','İngilizce','English']];
/* obux3 O1: durum tonu → rozet sınıfı (görünen durum gorunenDurum'dan; sunucu durumu değişmez, yalnız sunum) */
var TON_SINIF={ok:'rozet-ok',uyari:'rozet-uyari',hata:'rozet-hata',bilgi:'rozet-bilgi',notr:'rozet-notr',sessiz:'rozet-sessiz'};
/* üretim hatası (W produceErr): yazı hiç yazılmadı, hak iade edildi; "Gönderilemedi" değil "Yazılamadı" */
var YAZILAMADI={llm_fail:1,refused:1};
var SURUYOR={uretiliyor:1,hazir:1,gonderiliyor:1};
var HATA={
  auth:['Anahtar ya da kullanıcı bilgisi kabul edilmedi. Yeniden kopyalayıp dene.','The key or user details were not accepted. Copy them again and retry.'],
  forbidden:['Bu hesabın yazı oluşturma izni yok. Yazı oluşturabilen bir kullanıcıyla anahtar oluştur.','This account is not allowed to create posts. Create the key with a user who can.'],
  not_found:['Site ya da API adresi bulunamadı. Adresi kontrol et.','The site or API address was not found. Check the address.'],
  no_api:['Bu sitede gerekli API kapalı ya da yok.','The required API is turned off or missing on this site.'],
  plan:['Platformdaki planın API erişimine izin vermiyor.','Your plan on that platform does not allow API access.'],
  header_stripped:['Sunucun Authorization başlığını siliyor. Barındırma ayarlarında bu başlığın geçmesine izin ver.','Your server strips the Authorization header. Allow it through in your hosting settings.'],
  ssrf:['Bu adrese bağlanamıyoruz. Herkese açık bir https adresi gir.','We can’t connect to this address. Enter a public https address.'],
  timeout:['Site zamanında yanıt vermedi. Biraz sonra yeniden dene.','The site did not respond in time. Try again shortly.'],
  bad_input:['Bazı alanlar eksik ya da hatalı. Kontrol edip yeniden dene.','Some fields are missing or invalid. Check them and retry.'],
  rate:['Çok fazla deneme yaptın. Daha sonra yeniden dene.','Too many attempts. Try again later.'],
  unknown_result:['Gönderimin sonucu belli değil; yazı sitende oluşmuş olabilir. Yeniden göndermeden önce sitende kontrol et.','We couldn’t confirm the result; the post may already exist on your site. Check your site before sending it again.'],
  server:['Sunucuda bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong on our side. Try again shortly.'],
  not_ready:['Bu bölüm yakında açılıyor.','This section opens soon.'],
  network:['Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene.','Couldn’t reach the server. Check your connection and retry.'],
  site_limit:['Planındaki site hakkını kullandın. Ek site için bizimle iletişime geç.','You’ve used your plan’s site allowance. Need more sites? Contact us.'],
  quota:['Bu ayki blog yazısı hakkın bitti. Hakkın gelecek ay yenilenir.','You’ve used this month’s blog posts. Your allowance renews next month.'],
  daily_limit:['Bu site için bugünkü elle yazı hakkını kullandın (günde 1). Yarın yeniden deneyebilirsin; planlı yazılar takvimine göre sürer.','You’ve used today’s on-demand post for this site (1 a day). Try again tomorrow; scheduled posts continue as planned.'],
  site_state:['Bu site etkin değil. Yazı istemek için önce siteyi devam ettir ya da bağlantısını düzelt.','This site isn’t active. Resume it or fix its connection before asking for a post.'],
  trial_ended:['Deneme süren bitti. Otomatik blogu kullanmak için Pro’ya yükselt.','Your trial has ended. Upgrade to Pro to use blog autopilot.'],
  plan_required:['Otomatik blog Pro ve Enterprise planlarda. Kullanmak için Pro’ya yükselt.','Blog autopilot is on the Pro and Enterprise plans. Upgrade to Pro to use it.'],
  email_unverified:['Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.'],
  plan_frequency:['Bu sıklık planında yok. Günde 1 yazı yalnız Enterprise planda; diğer planlarda haftada en çok 3 yazı seçebilirsin.','This frequency isn’t in your plan. Daily posts are on the Enterprise plan only; other plans allow up to 3 posts a week.']
};
/* sitenin last_error alanı plan_frequency ise: plan düştü, site duraklatıldı */
var PLAN_DUSTU=['Planın bu sıklığa izin vermediği için bu site duraklatıldı. Ayarlardan haftada en çok {max} yazı seçip devam ettir ya da planını yükselt.','This site was paused because your plan doesn’t allow this frequency. Pick up to {max} posts a week in the settings and resume, or upgrade your plan.'];
function siklikMax(){var m=veri&&veri.limits?+veri.limits.per_week_max:0;return siklikOk(m)?m:3}
function planDustuMetni(){return L(PLAN_DUSTU[0],PLAN_DUSTU[1]).replace('{max}',String(siklikMax()))}
/* kilitteyken sitenin last_error alanı plan_required ise: plan nedeniyle duraklatıldı */
var PLAN_KILIT_SITE=['Otomatik blog Pro ve Enterprise planlarda olduğu için bu site duraklatıldı. Yeniden yazı göndermek için Pro’ya yükselt, sonra devam ettir.','This site was paused because blog autopilot is on the Pro and Enterprise plans. Upgrade to Pro, then resume it to send posts again.'];
var PLAN_KILIT_AKTIF=['Planında otomatik blog yok; bu siteye yeni yazı hazırlanmaz ve site sıradaki yazı zamanında duraklatılır. Devam etmek için Pro’ya yükselt.','Your plan doesn’t include blog autopilot; no new posts are prepared for this site and it will be paused at its next scheduled post. Upgrade to Pro to keep it running.'];
/* kilitte plan nedeniyle olmayan (elle duraklatılmış ya da hatalı) site için kısa not */
var PLAN_KILIT_NOT=['Planında otomatik blog yok; bu siteye yazı göndermek için Pro’ya yükselt.','Your plan doesn’t include blog autopilot; upgrade to Pro to send posts to this site.'];
/* plan nedeniyle duraklatılmış site, plan artık otomatik blogu içeriyorsa */
var PLAN_ACILDI_SITE=['Planın artık otomatik blogu içeriyor. Yeniden yazı göndermek için Devam ettir’e bas.','Your plan now includes blog autopilot. Press Resume to start sending posts again.'];
/* Cloudflare Pages: sunucu notu boş gelirse gösterilen açıklama */
var CF_NOT=['Cloudflare Pages projen bir GitHub deposuna bağlı olmalı (Git entegrasyonu). Yazıyı bu depoya commit olarak ekleriz; Pages her commit’te siteni kendisi derleyip yayınlar. Aşağıya deponun GitHub bilgilerini gir.\nDirect Upload (wrangler ya da sürükle-bırak) ile kurulan projeler desteklenmiyor: bu projelerde değiştirebileceğimiz bir depo yok, her yayında sitenin tamamı yeniden yüklenir ve tek yazı eklenemez. Projeni Git’e bağlayıp yeniden dene.\nGitLab’a bağlı Pages projeleri şimdilik desteklenmiyor.','Your Cloudflare Pages project must be connected to a GitHub repository (Git integration). We add each post to that repo as a commit, and Pages builds and deploys your site on every commit. Enter the repo’s GitHub details below.\nDirect Upload projects (wrangler or drag-and-drop) aren’t supported: there is no repo we can change, and every deploy re-uploads the whole site, so a single post can’t be added. Connect the project to Git and try again.\nGitLab-connected Pages projects aren’t supported yet.'];
function kilitli(){return !!(veri&&veri.limits&&veri.limits.kilit)}
function sitePlat(s){return platAd(s.provider||s.platform)}

var api=null,ORNEK=false,kok=null,veri=null,hataYardim={},akis=null,yoklaSay=0,yoklaZ=null,bekleyenRid={},kaldirHedef=null,basladi=false;
/* kart bildirimleri site id'sine göre saklanır; kart yeniden çizilince (yoklama, durum yenileme) not kaybolmaz. NOT_OMUR sonra düşer. */
var kartNot={},NOT_OMUR=10*60000,tazeP=null,tazeIdler={};
/* GET /app/cms anlık görüntüsü eskimesin: surum durum değiştiren her yanıt yerelde işlenince artar (siteKoy/yaziKoy);
   getNo her GET'e sıra verir, sonGet en son uygulanan GET. Yanıt beklerken surum değiştiyse ya da daha sonra başlamış bir GET
   zaten uygulandıysa bu yanıt veriyi ezmez (duraklat/aç, "Şimdi bir yazı yaz" sonucu eski görüntüyle kaybolmaz). */
var surum=0,getNo=0,sonGet=0;
function anlik(){return {no:++getNo,s:surum}}
function guncelMi(a){return a.s===surum&&a.no>sonGet}
/* "Şimdi bir yazı yaz" bu hatalarla dönerse site durumu sunucudan yeniden okunur ve kart yeniden çizilir */
var TAZELE_HATA={site_state:1,trial_ended:1,quota:1,daily_limit:1,plan_required:1,not_found:1};
var SITE_YOK=['Bu site artık bağlı değil; liste yenilendi.','This site is no longer connected; the list has been refreshed.'];
/* obux4 N3: W SITE_FATAL ile aynı küme; bu hatayla "hata" durumundaki sitede gönderim aynı hatayla düşer (yazının hakkı zaten harcanmış) */
var SITE_FATAL={auth:1,forbidden:1};
/* obux4 E5.2: "Şimdi bir yazı yaz" 429 daily_limit {reset_at} aldıysa düğme reset_at'a kadar pasif. GET elle tetik sayısını dönmediği için
   bitiş anı site id'sine göre sekmede (sessionStorage) tutulur; yeniden yüklemede de pasif kalır. elleZ: bitişte kartı açan zamanlayıcı */
var ELLE_ANAHTAR='smc-cms-elle',elleKilit=null,elleZ={};

/* ---- yardımcılar ---- */
/* obux3 O2/N1: kendi uçlarımızın taşıma ve durum kodları (network, server, rate, not_found, bad_input…) yerel HATA metniyle;
   sunucunun ERROR_HELP metni yalnız kaynakMetni'nde (probe ve push kaynaklı kodlar) kullanılır */
function hataMetni(kod){
  kod=str(kod);
  var b=HATA[kod];if(b)return L(b[0],b[1]);
  var t=L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again shortly.'),H=window.ckHata;
  /* Faz 10: sayısal HTTP kodunda ortak ckHata.metin (0 → kodsuz); yoksa ya da kod adıysa yerel "(Kod: x)" */
  if(/^\d+$/.test(kod)){if(H&&H.metin)return H.metin(+kod,t,EN?'en':'tr');return +kod>0?t+' ('+L('Kod','Code')+': '+kod+')':t}
  return t+(kod?' ('+L('Kod','Code')+': '+kod+')':'');
}
/* Probe ve push kaynaklı kod (sitenin/yazının last_error'u, probe ve connect'in 4xx yanıtı): sunucunun ERROR_HELP metni.
   ERROR_HELP'te "yeniden denenecek" diyen dört kod (W RETRYABLE: timeout, rate, server, network) kesin bitmiş durumda ve
   formda yerel metne düşer (otomatik deneme yok); unknown_result yerel HATA (E3.6). ERROR_HELP'te olmayan kod hataMetni'ne. */
function kaynakMetni(kod){
  kod=str(kod);
  if(kod==='timeout'||kod==='unknown_result')return L(HATA[kod][0],HATA[kod][1]);
  if(kod==='rate')return hizMetni({_s:0});
  if(kod==='server')return L('Platform bir hata döndürdü. Biraz sonra yeniden dene.','The platform returned an error. Try again shortly.');
  if(kod==='network')return L('Siteye bağlanılamadı. Adresi kontrol edip biraz sonra yeniden dene.','Couldn’t reach the site. Check the address and try again shortly.');
  var h=hataYardim[kod];
  if(h&&typeof h==='object'){var m=str(EN?(h.en||h.tr):(h.tr||h.en));if(m)return m}
  return hataMetni(kod);
}
function nedenMetni(r){
  r=str(r);if(!r)return L('Yakında açılıyor.','Opening soon.');
  if(/^[a-z_]+$/.test(r))return (hataYardim[r]||HATA[r])?kaynakMetni(r):L('Yakında açılıyor.','Opening soon.');
  return r;
}
function zamanCoz(v){
  if(v==null||v==='')return null;
  if(typeof v==='number'){var n=new Date(v<1e12?v*1000:v);return isNaN(n)?null:n}
  var s=String(v).trim(),m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(s);
  if(m)return new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+(m[6]||0)));
  var t=new Date(s);return isNaN(t)?null:t;
}
var BICIM=null;
function ist(v){var t=zamanCoz(v);if(!t)return '';try{if(!BICIM)BICIM=new Intl.DateTimeFormat(EN?'en-GB':'tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Istanbul'});return BICIM.format(t)}catch(e){return t.toISOString().slice(0,16).replace('T',' ')}}
function iki(n){return (n<10?'0':'')+n}
function guvenliUrl(u){u=str(u);if(!/^https?:\/\//i.test(u))return '';try{var x=new URL(u);return (x.protocol==='https:'||x.protocol==='http:')?x.href:''}catch(e){return ''}}
function disBag(u,txt){var a=el('a','bag',txt||u,{href:u,rel:'noopener noreferrer',target:'_blank'});return a}
function gunDizi(v){
  if(typeof v==='string'){var s=v.trim();if(s.charAt(0)==='['){try{v=JSON.parse(s)}catch(e){v=[]}}else v=s?s.split(/[\s,]+/):[]}
  return dz(v).map(Number).filter(function(n){return n>=1&&n<=7&&Math.floor(n)===n}).filter(function(n,i,a){return a.indexOf(n)===i}).sort(function(a,b){return a-b});
}
function konuDizi(v){
  if(typeof v==='string'){var s=v.trim();if(s.charAt(0)==='['){try{v=JSON.parse(s)}catch(e){v=s.split('\n')}}else v=s.split('\n')}
  return dz(v).map(function(x){return str(x).trim()}).filter(Boolean);
}
function saglayici(id){var p=veri&&veri.providers;for(var i=0;p&&i<p.length;i++)if(p[i].id===id)return p[i];return null}
/* sunucu platform adını tek dilde yollar; EN'de yalnız gösterilen ad çevrilir (id ve istek gövdesi aynı) */
function adYerel(p){return EN&&/\(statik site\)$/.test(str(p.name))?Object.assign({},p,{name:str(p.name).replace(/\(statik site\)$/,'(static site)')}):p}
function platAd(id){var p=saglayici(id);return p?str(p.name):str(id)}
function etiketBul(liste,id){for(var i=0;i<liste.length;i++)if(liste[i][0]===id)return L(liste[i][1],liste[i][2]);return str(id)}

/* ---- istek ---- */
function cagir(yol,yontem,govde){
  if(ORNEK)return ornekIstek(yol,yontem||'GET',govde);
  return api.istek(yol,yontem,govde);
}
function bolumYok(j){return j._s===404||(j._s===503&&j.error==='not_ready')}
function rid(){try{if(window.crypto&&typeof crypto.randomUUID==='function')return crypto.randomUUID()}catch(e){}
  var a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;var h=Array.prototype.map.call(a,function(b){return (b<16?'0':'')+b.toString(16)}).join('');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}

/* ---- yerel bildirim ---- */
function not(kutu,metin,tur,bag){
  kutu.className='bildirim'+(tur?' bildirim-'+tur:'');kutu.textContent='';
  if(!metin)return;var p=el('p',null,metin);
  if(bag){p.appendChild(d.createTextNode(' '));p.appendChild(el('a','bag',bag[0],{href:bag[1]}))}
  kutu.appendChild(p);
}
/* hata yanıtı → {k,m,bag}; oturum/köken hatasında genel akışa verilir ve null döner.
   kaynak: probe/connect yanıtı; 4xx + error kodu sitenin ya da platformun yanıtıdır (kaynakMetni). Ağ (0) ve 5xx her zaman bizim. */
function hataBilgi(j,kaynak){
  var k=j.error||(j._s===0?'network':j._s===429?'rate':j._s>=500?'server':'');
  if(j._s===401||(j._s===403&&j.error==='origin')){api.genelHata(j);return null}
  /* 403 email_unverified: CMS'te değişiklik yapan uçlar (probe, connect, settings, run, resume, cmsposts, cmsoauth) doğrulama ister */
  var bag=k==='email_unverified'?[L('Ayarlar sayfasına git','Go to Settings'),HESAP]:k==='site_limit'?[L('İletişime geç','Contact us'),ILETISIM]:(k==='quota'||k==='plan_required'||k==='plan_frequency'||k==='trial_ended')?[L('Planları gör','See plans'),PLANLAR]:null;
  /* bad_input: bizim doğrulamamız (bad(field)) ya da sitenin 400'ü; O2 gereği her zaman yerel HATA ("sen" dili) */
  var m=k==='rate'?hizMetni(j):(kaynak&&j.error&&k!=='bad_input'&&j._s>=400&&j._s<500)?kaynakMetni(k):hataMetni(k||String(j._s));
  if(k==='plan_frequency'&&siklikOk(+j.max)&&+j.max<7)m=(EN?'Your plan allows up to '+j.max+' post'+(+j.max>1?'s':'')+' a week. Daily posts are on the Enterprise plan.':'Planın haftada en çok '+j.max+' yazıya izin veriyor. Günde 1 yazı Enterprise planda.');
  return {k:k,m:m,bag:bag};
}
/* rate: 429 ise bizim sınırımız (probe/connect/oauth start). scope fail: 15 dk'lık başarısız deneme penceresi (retry_after sn);
   day/ip: günlük sınır, reset_at'ta (İstanbul gece yarısı) yenilenir. 429 değilse hedef platformun/sitenin istek sınırı. */
function hizMetni(j){
  if(j._s!==429)return L('Platformun ya da sitenin istek sınırına takıldık. Biraz sonra yeniden dene.','We hit the platform’s or site’s rate limit. Try again shortly.');
  if(j.scope==='fail'){var n=Math.max(1,Math.ceil((+j.retry_after||0)/60));return EN?'Too many failed attempts. Try again in '+n+' minute'+(n>1?'s':'')+'.':'Çok fazla başarısız deneme. '+n+' dakika sonra yeniden dene.'}
  if(j.scope==='day'||j.scope==='ip'){var s=ist(j.reset_at),ag=j.scope==='ip';
    if(s)return ag?L('Bu ağdan bugünkü bağlantı denemesi sınırı doldu. Sınır '+s+' itibarıyla yenilenir.','Today’s connection-check limit for this network is used up. It resets on '+s+'.'):L('Bugünkü bağlantı denemesi sınırın doldu. Sınır '+s+' itibarıyla yenilenir.','You’ve used up today’s connection checks. The limit resets on '+s+'.');
    return ag?L('Bu ağdan bugünkü bağlantı denemesi sınırı doldu. Yarın yeniden dene.','Today’s connection-check limit for this network is used up. Try again tomorrow.'):L('Bugünkü bağlantı denemesi sınırın doldu. Yarın yeniden dene.','You’ve used up today’s connection checks. Try again tomorrow.')}
  return L(HATA.rate[0],HATA.rate[1]);
}
function hataNot(kutu,j,kaynak){var h=hataBilgi(j,kaynak);if(h)not(kutu,h.m,'hata',h.bag)}
/* kart bildirimi: saklanır (siteKart yeniden çizerken geri yazar); kart ya da bildirim alanı yoksa (kaldırılmış site) sayfa notuna */
function kartBul(id){return K.siteler?K.siteler.querySelector('[data-site="'+String(id).replace(/"/g,'')+'"]'):null}
/* obux7 EK (obux6 "Sonraki iş" 1): kart notu görünür ama canlı bölge değil; duyuru sayfanın tek durum satırından (duyur, #cms-durum).
   Aynı not kısa sürede yeniden yazılırsa (hataTazele: önce ve yenilemeden sonra) ikinci kez okunmaz */
function kartNotu(id,m,tur,bag){
  id=String(id);
  var o=kartNot[id],tekrar=!!(o&&m&&o.m===m&&Date.now()-o.t<3000);
  if(m)kartNot[id]={m:m,tur:tur||'',bag:bag||null,t:Date.now()};else delete kartNot[id];
  var k=kartBul(id);
  if(k&&k._not){not(k._not,m,tur,bag);if(m&&!tekrar)duyur(m)}else if(m&&K.not)not(K.not,m,tur,bag);
  bantNotu();
}
function kartHata(id,j){var h=hataBilgi(j);if(h)kartNotu(id,h.m,'hata',h.bag)}

/* ---- veri ---- */
function normal(j){
  var lim=j.limits||{},kota=j.quota||{};
  return {
    providers:dz(j.providers).filter(function(p){return p&&p.id}).map(adYerel),
    unsupported:dz(j.unsupported).filter(function(p){return p&&p.id}),
    sites:dz(j.sites).filter(function(s){return s&&s.id!=null}),
    posts:dz(j.posts).filter(function(p){return p&&p.id!=null}),
    /* 23.12 yönetici: limits.sites null + sinirsiz, quota.lb_limit null + sinirsiz → sınır yok (0'a düşmez); lb_ek panelden ek hak */
    limits:{sites:lim.sinirsiz===true?1e6:+lim.sites||0,used:+lim.used||0,per_week_max:siklikOk(+lim.per_week_max)?+lim.per_week_max:3,
      kilit:lim.sinirsiz!==true&&(!!lim.plan_required||(lim.sites!=null&&lim.sites!==''&&+lim.sites===0)),sinirsiz:lim.sinirsiz===true},
    /* inceleme UX #1: lb_used = bu ay TOPLAM üretim (ekten düşenler dahil), lb_ek = kalan ek bakiye → ayrı tutulur, kalan lbKalan ile */
    quota:{lb_used:+kota.lb_used||0,lb_limit:kota.sinirsiz===true?0:+kota.lb_limit||0,lb_ek:+kota.lb_ek>0?+kota.lb_ek:0,sinirsiz:kota.sinirsiz===true}
  };
}
/* aylık blog kalanı = plan kalanı (eksiye düşmez) + ek bakiye; yönetici sınırsız → null */
function lbKalan(q){return q.sinirsiz?null:Math.max(0,q.lb_limit-q.lb_used)+q.lb_ek}
function siteBul(id){for(var i=0;i<veri.sites.length;i++)if(String(veri.sites[i].id)===String(id))return veri.sites[i];return null}
function siteKoy(s){if(!s||s.id==null)return;surum++;for(var i=0;i<veri.sites.length;i++)if(String(veri.sites[i].id)===String(s.id)){veri.sites[i]=s;return}veri.sites.unshift(s)}
function yaziKoy(p){if(!p||p.id==null)return;surum++;for(var i=0;i<veri.posts.length;i++)if(String(veri.posts[i].id)===String(p.id)){veri.posts[i]=p;return}veri.posts.unshift(p)}
function kullanilan(){return veri.sites.filter(function(s){return s.state!=='kaldirildi'}).length}
function dolu(){var lim=veri.limits;return lim.sites>0&&(lim.used||kullanilan())>=lim.sites}
function siteSayisi(n){return EN?n+' site'+(n>1?'s':''):n+' site'}

/* ---- başlangıç ---- */
window.smcCmsBasla=function(a){
  if(basladi)return;basladi=true;api=a||{};ORNEK=!!api.ORNEK;
  kok=$('#cms');if(!kok)return;kok.hidden=false;
  if(d.addEventListener)d.addEventListener('visibilitychange',gorunurluk);
  if(window.addEventListener)window.addEventListener('resize',baslikKirpSonra);
  try{if(d.fonts&&d.fonts.ready)d.fonts.ready.then(baslikKirpSonra)}catch(e){}
  var b=biletBitir();donusNotu();kaldirKur();
  if(b)b.then(function(){yukle(false)});else yukle(false);
};
/* OAuth dönüşü: ?cms_bilet=<bilet> → oturumla POST /app/cmsoauth/finish (site ancak akışı başlatan kullanıcının oturumunda bağlanır).
   Bilet smc-hesap.js'te /auth/me beklenmeden adresten silinir ve api.cmsBilet ile gelir; yoksa (eski kabuk) adresten okunur. */
function biletBitir(){
  var b=api.cmsBilet;
  if(b===undefined){var q;try{q=new URLSearchParams(location.search)}catch(e){return null}
    b=q.get('cms_bilet');if(b){q.delete('cms_bilet');var s=q.toString();try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}}}
  if(!b)return null;
  var g=$('#cms-govde');if(g){g.textContent='';g.appendChild(el('p','ince',L('Site bağlantısı tamamlanıyor…','Finishing the site connection…'),{role:'status'}))}
  function son(j){
    j=j||{_s:0};
    if(j._s===200){api.bildir(BAGLANDI(),'ok');return}
    if(j._s===401||(j._s===403&&(j.error==='origin'||j.error==='email_unverified'))){api.genelHata(j);return}
    if(j.error==='forbidden'){api.bildir(L('Bağlantı onayı geçersiz ya da süresi dolmuş. Panelden yeniden bağlanmayı dene.','The connection approval is invalid or has expired. Try connecting again from the panel.'),'uyari');return}
    api.bildir(hataMetni(j.error||(j._s===0?'network':j._s===429?'rate':'server')),'uyari');
  }
  return Promise.resolve(cagir('/app/cmsoauth/finish','POST',{ticket:b})).then(son,function(){son({_s:0})});
}
/* obux8 E4.7: bağlanınca ilk yazının ne zaman hazırlanacağı (O9: hazırlanır = slottan bir gün önce) */
function BAGLANDI(){return L('Siten bağlandı. İlk yazı, planladığın saatten bir gün önce hazırlanır; önizleyip onaylayabilirsin.','Your site is connected. The first post is prepared a day before the time you picked; you can preview and approve it.')}
/* obux8 E4.5: OAuth dönüş kodu (W cmsOAuthCallback ?cms=<kod>). denied: kullanıcı izin ekranında vazgeçti, kendi cümlesi (kodsuz);
   öteki kodlar: ne olduğu + hataMetni metni (satır içi kod yok), kod ayrı satırda (ck-durum__kod, yalnız güvenli kısa ad).
   not_ready dönüşte bölüm kapalı demek değil (W: anahtar çözülemedi); "yakında açılıyor" yerine genel metin */
function donusMetni(v){
  v=str(v);
  if(v==='ok')return {m:BAGLANDI(),tur:'ok',kod:''};
  if(v==='denied')return {m:L('İzin verilmedi; bağlanmak için onay ekranında İzin ver’e bas.','Permission wasn’t granted; to connect, press Allow on the approval screen.'),tur:'uyari',kod:''};
  var kod=/^[a-z0-9_]{1,40}$/i.test(v)?v:'',b=kod==='not_ready'?null:HATA[kod];
  return {m:L('Site bağlantısı tamamlanamadı. ','The site connection couldn’t be completed. ')+(b?L(b[0],b[1]):L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again shortly.')),tur:'uyari',kod:kod};
}
function donusNotu(){
  var q;try{q=new URLSearchParams(location.search)}catch(e){return}
  var v=q.get('cms');if(!v)return;
  var r=donusMetni(v);api.bildir(r.m,r.tur);
  var n=r.kod?$('#not'):null;if(n&&n.firstChild)n.appendChild(el('p','ck-durum__kod',L('Kod','Code')+': '+r.kod));
  q.delete('cms');var s=q.toString();
  try{history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}
}
/* Faz 4: 300 ms'den kısa yüklemede hiçbir şey çizilmez; uzarsa iskelet, durum ekran okuyucuya duyurulur.
   obux10 G7.3: düzen yüklenmeden bilinmez (boş / site / kilit); iskelet kit ck-iskelet: bölüm başlığı + 3 satır (her düzenin ilk bloğu bir
   başlık ve satırlar). Hareket azaltmada kit animasyonu kapatır */
function iskeletGecikmeli(g){
  g.setAttribute('aria-busy','true');
  var z=setTimeout(function(){
    var i=el('div','cms-iskelet',null,{'aria-hidden':'true'});
    ekle(i,el('span','ck-iskelet ck-iskelet--baslik ck-iskelet--w40'),el('span','ck-iskelet ck-iskelet--satir'),el('span','ck-iskelet ck-iskelet--satir ck-iskelet--w80'),el('span','ck-iskelet ck-iskelet--satir ck-iskelet--w60'));
    g.textContent='';g.appendChild(i);ses.textContent=L('Yükleniyor…','Loading…');
  },300);
  /* doğrulayıcı K11: durum duyurusu aria-busy bölgesinin DIŞINDA (kardeş düğüm); busy bölge içindeki canlı metin bazı okuyucularda susturulur */
  var ses=$('#cms-durum');
  if(!ses){ses=el('p','sr',null,{id:'cms-durum',role:'status'});g.parentNode.insertBefore(ses,g.nextSibling)}
  return function(){clearTimeout(z);g.removeAttribute('aria-busy');ses.textContent='';var i=$('.cms-iskelet',g);if(i){g.textContent=''}};
}
function yukle(sessiz,odak){
  var g=$('#cms-govde');if(!g)return;
  var bitti=function(){};
  if(!sessiz){g.textContent='';bitti=iskeletGecikmeli(g)}
  /* doğrulayıcı K11: "Tekrar dene" kendi kabını sildiği için odak body'ye düşmesin; odak gövde kabına alınır */
  if(odak){g.setAttribute('tabindex','-1');try{g.focus({preventScroll:true})}catch(e){g.focus()}}
  var a=anlik();
  return cagir('/app/cms','GET').then(function(j){
    bitti();
    if(j._s===200){sonKontrol=Date.now();kontrolHata=''}
    if(j._s===200&&sessiz&&veri&&!guncelMi(a)){yoklaKur();return}
    if(j._s===200){sonGet=a.no;hataYardim=(j.error_help&&typeof j.error_help==='object')?j.error_help:{};veri=normal(j);if(sessiz)yenile();else ciz();yoklaKur();return}
    /* obux11: yoklama isteği ağ, sunucu ya da istek sınırı (429) hatasıyla düşerse sıradaki aralıkla sürer (sayaç sınırı aynı);
       oturum ve izin hatasında durur */
    if(sessiz){if(veri&&yoklaSurer(j))yoklaKur();return}
    g.textContent='';
    /* obux10 G7.2 (+ inceleme): ilk yüklemede kart canlı bölge değil; başlık ve metin kalıcı #cms-durum'dan (role=status) duyurulur
       (içerikle birlikte eklenen bölge çoğu okuyucuda okunmaz). "Tekrar dene"den (odak) sonra gelen hata ve izin yok kartı role=alert */
    var rol=odak?'alert':null;
    /* E7.1: sayfadaki data-ekran="yakinda" bölümüyle aynı başlık ve metin (tek "yakında" metni); nötr ck-durum, kod yok */
    if(bolumYok(j)){durumYaz(g,durumKutu('',YAKINDA_B(),YAKINDA_M(),'',el('a','btn btn-ana',L('Stüdyo’yu aç','Open Studio'),{href:EN?'/en/':'/'}),null),odak);return}
    if(j._s===401||(j._s===403&&j.error==='origin')){api.genelHata(j);return}
    /* Faz 4: izin yok (403 forbidden) ayrı durum, tekrar düğmesi yok (yinelemek sonucu değiştirmez); kimden izin isteneceğini söyler */
    if(j._s===403&&j.error==='forbidden'){durumYaz(g,durumKutu('izin',L('Bu bölümü görme yetkin yok','You don’t have access to this section'),L('Hesap sahibine ya da yöneticine danış.','Ask the account owner or your admin.'),'403 · forbidden',null,rol),odak);return}
    var hk=String(j.error||(j._s===0?'network':'server'));if(!/^[a-z0-9_]{1,40}$/i.test(hk))hk=String(j._s||'network');
    /* A6.2 / G7.1 (O5, O6): kabuk hatasıyla aynı yapı: başlık, metin (kodsuz), tek eylem "Tekrar dene", ayrı satırda kod (kabuk biçimi "HTTP · iç kod") */
    var t=el('button','btn btn-cizgi',L('Yeniden dene','Try again'),{type:'button','data-odak-anahtar':'cms-tekrar'});
    t.addEventListener('click',function(){yukle(false,true)});
    /* tekrar sonrası hata: odak yeni "Tekrar dene"de (gövde kabından; uyarı bir kez okunur, yeniden denemek tek Enter) */
    durumYaz(g,durumKutu('hata',L('Otomatik blog yüklenemedi','Blog autopilot couldn’t be loaded'),hataSade(hk),(j._s>0&&String(j._s)!==hk?j._s+' · ':'')+hk,t,rol),odak,t);
  });
}
/* obux10 E7.1: tek "yakında" metni (blog-otomatik.html / en/blog-autopilot.html data-ekran="yakinda" bölümü aynı dizeleri taşır) */
function YAKINDA_B(){return L('Otomatik blog yakında','Blog autopilot is coming soon')}
function YAKINDA_M(){return L('Web sitene otomatik blog yazısı gönderme yakında açılıyor. Hesabın hazır; şimdilik Stüdyo’yu kullanmaya devam edebilirsin.','Automatic blog posts to your website are coming soon. Your account is ready; for now you can keep using Studio.')}
/* sayfa durumu metni kodsuz (kod ayrı ck-durum__kod satırında): yerel HATA metni ya da genel cümle; "(Kod: …)" eklenmez */
function hataSade(kod){var b=HATA[str(kod)];return b?L(b[0],b[1]):L('Bir sorun oldu. Biraz sonra yeniden dene.','Something went wrong. Try again shortly.')}
/* sayfa durumu kartını gövdeye koyar. İlk yüklemede (odak yok) başlık + metin #cms-durum'dan duyurulur; "Tekrar dene"den sonra odak
   eyleme (hata) ya da eylemsiz / gezinme eylemli durumda başlığa (h2 tabindex -1) gelir: odak gövde kabında kalmaz (inceleme #5) */
function durumYaz(g,k,odak,hedef){
  g.appendChild(k);
  var b=k.childNodes[1];
  if(!odak){duyur(b.textContent+'. '+k.childNodes[2].textContent);return}
  var h=hedef||b;try{h.focus({preventScroll:true})}catch(e){h.focus()}
}
/* obux10 A6.2 / G7.1 / O6: kit ck-durum sözleşmesi — ikon + başlık (h2, sayfanın bölüm düzeyi) + metin + en çok 1 eylem + ayrı __kod.
   tur: '' (nötr: yakında), 'hata', 'izin', 'kilit'. rol: 'status' | 'alert' | null */
function durumKutu(tur,baslik,metin,kod,eylem,rol){
  var k=el('div','sheet ck-durum'+(tur?' ck-durum--'+tur:'')+' cms-sayfa-durum',null,rol?{role:rol}:null);
  return ekle(k,durumIkon(tur),el('h2','ck-durum__baslik',baslik,{tabindex:'-1'}),el('p','ck-durum__metin',metin),
    eylem?ekle(el('div','ck-durum__eylem'),eylem):null,kod?el('p','ck-durum__kod',L('Kod','Code')+': '+kod):null);
}
/* durum ikonu (satır içi SVG, createElementNS; innerHTML yok): hata üçgen, izin kalkan, kilit asma kilit, nötr saat */
var DURUM_IKON={hata:['M12 9v4M12 17h.01','M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],izin:['M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z'],
  kilit:['M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z','M8 11V7a4 4 0 0 1 8 0v4'],'':['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z','M12 7v5l3 2']};
function durumIkon(tur){
  var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');
  [['class','ikon'],['viewBox','0 0 24 24'],['aria-hidden','true'],['focusable','false']].forEach(function(a){s.setAttribute(a[0],a[1])});
  (DURUM_IKON[tur]||DURUM_IKON['']).forEach(function(p){var e=d.createElementNS(NS,'path');e.setAttribute('d',p);s.appendChild(e)});
  return ekle(el('span','ck-durum__ikon',null,{'aria-hidden':'true'}),s);
}
/* obux11 E2.5: yoklama geri çekilmeli. Süren yazı varken GET /app/cms 30 → 60 → 120 sn (sonra hep 120) arayla; en çok YOKLA_MAX istek:
   30 + 60 + 13 × 120 sn ≈ 27,5 dk (30 dakikada ≤ 15 GET). Aralık hiç kısalmaz. Sekme gizliyken zamanlayıcı kurulmaz, istek gitmez;
   görünür olunca aralığın kalanı beklenir (son kontrolden bu yana aralık dolduysa hemen). Bütçe bitince listenin altında
   "Hâlâ yazılıyor…" satırı; "Yenile" sayacı baştan başlatır */
var YOKLA_ARA=[30000,60000,120000],YOKLA_MAX=15,yoklaBekle=false,sonKontrol=0,sonIstek=0,kontrolHata='';
function yoklaAra(){return YOKLA_ARA[Math.min(yoklaSay,YOKLA_ARA.length-1)]}
function suruyor(dur){return !!(veri&&veri.posts.some(function(p){return dur?p.state===dur:SURUYOR[p.state]}))}
function yoklaKur(){
  if(yoklaZ){clearTimeout(yoklaZ);yoklaZ=null}
  yoklaBekle=false;
  if(suruyor()&&yoklaSay<YOKLA_MAX){if(d.hidden)yoklaBekle=true;else yoklaZ=setTimeout(yoklaAt,yoklaAra())}
  kontrolCiz();
}
function yoklaAt(){yoklaZ=null;if(d.hidden){yoklaBekle=true;return}yoklaSay+=1;sonIstek=Date.now();yukle(true)}
/* oturum ya da izin hatası: yoklama durur (sayaç olduğu gibi; kullanıcı eylemi yeniden kurar) */
function yoklaDur(){if(yoklaZ){clearTimeout(yoklaZ);yoklaZ=null}yoklaBekle=false;kontrolCiz()}
function yoklaBastan(){yoklaSay=0;yoklaKur()}
/* geçici hata (ağ, 429, 5xx): yoklama sürer; öteki (401, 403, 4xx) durur */
function yoklaSurer(j){return j._s===0||j._s===429||j._s>=500}
function gorunurluk(){
  if(d.hidden){if(yoklaZ){clearTimeout(yoklaZ);yoklaZ=null;yoklaBekle=true}return}
  if(!yoklaBekle||yoklaZ)return;yoklaBekle=false;
  /* inceleme #4: kalan süre son istekten (başarısız yoklama dahil) sayılır; iki istek arası aralıktan kısa kalmaz */
  yoklaZ=setTimeout(yoklaAt,Math.max(0,yoklaAra()-(Date.now()-Math.max(sonKontrol,sonIstek))));
}
/* "Son kontrol HH:MM · Yenile" (İstanbul saati, sayfadaki öteki saatlerle aynı); yoklama bittiyse ve yazı hâlâ sürüyorsa altında not */
function saatAd(t){var y=new Date(t+IST_MS);return iki(y.getUTCHours())+':'+iki(y.getUTCMinutes())}
function kontrolCiz(){
  var k=K.kontrol;if(!k)return;
  k.hidden=!sonKontrol;K.kontrolZ.textContent=sonKontrol?L('Son kontrol ','Last checked ')+saatAd(sonKontrol):'';
  var bitti=!yoklaZ&&!yoklaBekle&&yoklaSay>=YOKLA_MAX,m=kontrolHata,n=K.kontrolNot;
  if(!m&&bitti)m=suruyor('uretiliyor')?L('Hâlâ yazılıyor; sitene gönderilince e-posta gelir.','Still writing; you’ll get an email once it’s sent to your site.')
    :suruyor('gonderiliyor')?L('Gönderim sürüyor; bitince e-posta gelir.','Still sending; you’ll get an email when it’s done.'):'';
  if(n.textContent!==m)n.textContent=m;n.hidden=!m;n.className='cms-kontrol-not'+(kontrolHata?' cms-kontrol-not--hata':'');
}
function kontrolSatir(){
  var b=el('button','btn btn-metin btn-kucuk cms-kontrol-yenile',L('Yenile','Refresh'),{type:'button','aria-label':L('Listeyi yenile','Refresh the list'),'data-odak-anahtar':'cms-yenile'});
  b.addEventListener('click',function(){kontrolYenile(b)});
  K.kontrolZ=el('span','cms-kontrol-z');K.kontrolNot=el('p','cms-kontrol-not',null,{hidden:''});
  K.kontrol=ekle(el('p','cms-kontrol',null,{hidden:''}),K.kontrolZ,el('span','cms-pl-ayrac','·',{'aria-hidden':'true'}),b);
  kontrolCiz();
}
/* Yenile: aynı uç (durumTazele; açık panel ve girilenler korunur), yoklama sayacı baştan; başarısızsa saat değişmez, nedeni altında.
   inceleme #2: oturum düştüyse / köken hatasında genel akış (sayfanın öteki yolları gibi); izin yoksa sayfa durumuyla aynı izin metni;
   ikisinde de yoklama durur. 429'da ne zaman deneneceği (hizMetni); ağ ve sunucu hatasında yoklama sıradaki aralıkla sürer */
function kontrolYenile(b){
  if(api.bosMu(b))return;
  var bitti=api.mesgul(b,L('Yenileniyor…','Refreshing…'));kontrolHata='';yoklaSay=0;sonIstek=Date.now();
  /* tas2-otoblog: elle Yenile yazı metnini de tazeler (yazı başka cihazda düzenlenmiş olabilir); odak dönüşü ve yoklama metni yeniden istemez */
  metinler={};K.kagitIm=null;
  Promise.resolve(durumTazele(null)).then(null,function(){return {_s:0}}).then(function(j){
    bitti();j=j||{_s:0};
    if(j._s===200)duyur(L('Liste yenilendi.','The list has been refreshed.'));
    else if(j._s===401||(j._s===403&&j.error==='origin')){yoklaDur();api.genelHata(j)}
    else{
      var hk=String(j.error||(j._s===0?'network':j._s===429?'rate':'server')),izin=j._s===403&&j.error==='forbidden';
      kontrolHata=L('Yenilenemedi. ','Couldn’t refresh. ')+(izin?L('Bu bölümü görme yetkin yok. Hesap sahibine ya da yöneticine danış.','You don’t have access to this section. Ask the account owner or your admin.')
        :j._s===429?hizMetni(j):hataSade(/^[a-z0-9_]{1,40}$/i.test(hk)?hk:'server'));
      if(yoklaSurer(j))yoklaKur();else yoklaDur();duyur(kontrolHata);
    }
    /* düzen değiştiyse (sayfa baştan çizildi) odak yeni Yenile'ye */
    if(!b.isConnected&&K.kontrol&&K.kontrol.isConnected&&(!d.activeElement||d.activeElement===d.body)){var y=K.kontrol.querySelector('[data-odak-anahtar="cms-yenile"]');if(y)y.focus()}
  });
}
/* Durumu sunucudan yeniden oku (GET /app/cms, yukle ile aynı uç) ve istenen site kartlarını yeniden çiz.
   Aynı anda tek istek: sürerken gelen çağrılar aynı sözü alır, kartları da istek bitince çizilir. Plan kilidi
   değiştiyse sayfa baştan çizilir. Kart içindeki odak (tıklanan düğme) yeni kartta aynı düğmeye ya da başlığa taşınır.
   İstek sürerken durum değiştiren bir işlem (duraklat/aç, şimdi yaz, ayar...) yerelde işlendiyse yanıt eski olabilir: en çok
   iki kez yeniden okunur; yine eskiyse yerel veri (daha yeni) korunur, yanıt uygulanmaz. */
function durumTazele(id){
  if(id!=null)tazeIdler[String(id)]=1;
  if(tazeP)return tazeP;
  var deneme=0;
  function oku(){
    var a=anlik();
    return Promise.resolve(cagir('/app/cms','GET')).then(null,function(){return {error:'network',_s:0}}).then(function(j){
      if(j&&j._s===200&&veri&&a.s!==surum&&++deneme<3)return oku();
      return {j:j,a:a};
    });
  }
  tazeP=oku().then(function(r){
    var j=r.j,idler=Object.keys(tazeIdler);tazeP=null;tazeIdler={};
    if(!j||j._s!==200||!veri)return j||{_s:0};
    sonKontrol=Date.now();kontrolHata='';
    /* inceleme #3: yanıt yarışı kaybetse de yoklama (Yenile sayacı sıfırladıysa baştan) yeniden kurulur */
    if(!guncelMi(r.a)){yoklaKur();return j}
    sonGet=r.a.no;
    var o=odakAl();
    hataYardim=(j.error_help&&typeof j.error_help==='object')?j.error_help:{};veri=normal(j);
    /* obux7: plan kilidi ya da boş durum (bağlı site yok) değiştiyse sayfa baştan çizilir */
    if(duzen()!==K.duzen)ciz();
    else{
      ozetCiz();if(!kilitli())doluCiz();idler.forEach(kartYenile);
      /* tas2-otoblog: kart istenmediyse de (Yenile, odak dönüşü) site kartı ve alttaki eylem durumla aynı şeyi söyler; açık form ya da karttaki odak korunur */
      if(!idler.length&&K.siteler){if(icinde(K.siteler)||K.siteler.querySelector('.cms-duzen:not([hidden])'))kartTazeKapali();else sitelerCiz()}
      siraTazele();if(!icinde(K.yazilar))yazilarCiz();
    }
    odakVer(o);yoklaKur();
    return j;
  });
  return tazeP;
}
/* formu açık ya da odağı taşıyan kart dışındakiler tek tek yeniden çizilir */
function kartTazeKapali(){
  veri.sites.forEach(function(s){var k=kartBul(String(s.id));if(!k||icinde(k)||k.querySelector('.cms-duzen:not([hidden])'))return;K.siteler.replaceChild(siteKart(s),k)});
  birincilEsitle();bantCiz(true);toastSuz();
}
/* açık ayar formu yoksa tüm liste; varsa yalnız bu kart (kendi formu açıksa dokunulmaz, girilenler kaybolmasın) */
function kartYenile(id){
  if(!K.siteler)return;
  var acik=K.siteler.querySelector('.cms-duzen:not([hidden])');
  if(!acik){sitelerCiz();return}
  var eski=kartBul(id);if(!eski||eski.contains(acik))return;
  var s=siteBul(id);
  if(s)K.siteler.replaceChild(siteKart(s),eski);else K.siteler.removeChild(eski);
  /* obux12: yalnız bu kart yeniden çizildi; sayfanın en öncelikli sorunu değiştiyse durum birincili öteki karta geçer (açık formlu kart dahil) */
  birincilEsitle();bantCiz(true);
  toastSuz();
}
/* obux12 (obux7 kalanı): kartlardaki durum eylemi tek kaynaktan (oncelikliSorun) — en öncelikli kartınki btn-ana, ötekiler btn-cizgi;
   data-birincil yalnız en öncelikli kartta ve sayfada açık ayar formu yokken: herhangi bir kartın formu açıksa sayfanın tek amber'i o formun
   Kaydet'i olur (O4), kart sırası fark etmez. tek: yalnız o kart (sayfaya bağlı değilken). Sınıflar classList ile değişir: panel.js'in
   eklediği ck-btn--birincil silinmez. Kartlar K.siteler'in doğrudan çocukları; düğme ve form kart çizilirken kart._durumB / kart._duz olarak saklanır */
function birincilEsitle(tek){
  if(!tek&&!K.siteler)return;
  if(tek&&K.siteler&&tek.parentNode===K.siteler)tek=null;
  var os=oncelikliSorun().ss,oid=os?String(os.id):'',l=tek?[tek]:Array.prototype.slice.call(K.siteler.childNodes);
  var formAcik=l.some(function(k){return k&&k._duz&&!k._duz.hidden});
  l.forEach(function(k){
    var b=k&&k._durumB;if(!b)return;
    var bas=k.getAttribute('data-site')===oid;
    b.classList.toggle('btn-ana',bas);b.classList.toggle('btn-cizgi',!bas);
    if(bas&&!formAcik)b.setAttribute('data-birincil','');else b.removeAttribute('data-birincil');
  });
}
function odakAl(){
  var a=d.activeElement;if(!a||a===d.body||!K.siteler||!K.siteler.contains(a))return null;
  /* obux5: Diğer menüsündeki öğede odak varken yeniden çizimde odak menünün tetikleyicisine döner (panel kapalı çizilir) */
  var k=a.closest('.cms-site');return k?{id:k.getAttribute('data-site'),e:a.getAttribute('data-eylem')||(a.closest('.cms-diger')?'diger':null)}:null;
}
function odakVer(o){
  if(!o)return;var a=d.activeElement;if(a&&a!==d.body&&d.contains(a))return;
  var k=kartBul(o.id),x=k&&o.e?k.querySelector('[data-eylem="'+o.e+'"]'):null;
  if(x)x.focus();else if(k){var h=k.querySelector('.bag-ad');if(h)h.focus()}
  else if(K.not&&d.contains(K.not)){K.not.setAttribute('tabindex','-1');K.not.focus()}
}

/* ---- çizim ---- */
var K={};
/* obux7 A1.1 / A4.2 / G9.1: üç düzen. 'bos' (bağlı site yok): kit ck-durum ilk kullanım (başlık + 3 adım), "Platformunu seç" + ızgara,
   plan cümlesi ızgaranın altında; Sıradaki yazılar DOM'a eklenmez, Gönderilenler yalnız gönderilmiş yazı varsa (kaldırılmış siteden).
   'site': durum şeridi (dl.ck-kpi-grup: Sıradaki · Son gönderim · Durum), "Bağlı siteler · 1 / 1" başlıkta, listeler. 'kilit': kilit kutusu.
   Başlık sırası h1 → bölüm h2 → kart adı h3 → kart içi form h4. Liste satırı başlık değil: yazı önizlemesinin başlığı h3 (h2 → h3). */
function duzen(){return kilitli()?'kilit':kullanilan()?'site':'bos'}
function ciz(){
  var g=$('#cms-govde');g.textContent='';K.duzen=duzen();K.bos=null;K.kontrol=null;
  K.ozet=el('dl','ck-kpi-grup cms-kpi');
  K.not=el('div','bildirim',null,{role:'status','aria-live':'polite'});
  K.sitelerSay=el('span','cms-h-sayi');
  /* inceleme: boş düzende listede yalnız kaldırılmış siteler kalır; başlık bunu söyler, sayı yazılmaz */
  K.sitelerB=ekle(el('h2','cms-h3',K.duzen==='bos'?L('Kaldırılan siteler','Disconnected sites'):L('Bağlı siteler','Connected sites')),K.sitelerSay);
  K.siteler=el('div','cms-siteler',null,{'data-gm-list':''});
  K.ekleB=el('h2','cms-h3',K.duzen==='bos'?L('Platformunu seç','Choose your platform'):L('Site bağla','Connect a site'));
  K.platform=el('div','cms-pl-izgara');
  /* obux8 G2.7: form açıkken ızgara tek satıra iner ("WordPress · Değiştir"); A1.3: desteklenmeyen platformlar ızgaranın altında açılır satırda */
  K.plSecili=el('div','cms-pl-secili',null,{hidden:''});
  K.plYok=el('details','acilir cms-pl-yok',null,{hidden:''});K.plAcik=false;
  /* obux7 A1.1: "Planında 1 site…" cümlesi (metin aynen) özet kartından ızgaranın altına, ince satır */
  K.tam=el('p','ince cms-tam',null,{hidden:''});
  /* obux5 A4.6 / G5.4: sınır doluyken "Site bağla" başlığı ve platform kartları çizilmez; açıklama kartların altında ince satır */
  K.dolu=el('p','ince cms-dolu',null,{hidden:''});
  /* obux8 inceleme: sayfa baştan çizilirken (düzen değişti: site kaldırıldı, yoklama) açık bağlanma formu girilenlerle yeni kaba taşınır;
     akis ile form hep birlikte kalır (ızgara "WordPress · Değiştir" satırında, altında form). Kilit düzeninde ve sınır doluyken form kapanır (aşağıda) */
  K.form=el('div','cms-form-k');if(akis&&akis.fr)K.form.appendChild(akis.fr);else akis=null;
  /* obux6 O7: tarih çipleri ile eski Yaklaşan listesi tek "Sıradaki yazılar" listesinde; geçmiş "Gönderilenler" */
  K.siraB=el('h2','cms-h3',L('Sıradaki yazılar','Up next'));
  K.sira=el('div','cms-sira');baslikDinle(K.sira);
  K.yazilarB=el('h2','cms-h3',L('Gönderilenler','Sent posts'));
  K.yazilar=el('div','cms-yazilar',null,{'data-gm-list':''});baslikDinle(K.yazilar);
  if(K.duzen==='kilit'){
    /* plan kilidi: özet, platform kartları ve form eklenmez (ozetCiz bağsız öğeye yazar); Sıradaki yalnız bekleyen yazı varsa (planlı slot yok, eylem yok) */
    akis=null;
    bolme(g,L('Plan','Plan'));ekle(K.sahne,kilitKutu());g=K.panel;ekle(g,K.not,K.sitelerB,K.siteler);
    if(siraListe(veri.sites,veri.posts,1,true).length)ekle(g,K.siraB,K.sira);
    if(gonderilenler(veri.posts).length)ekle(g,K.yazilarB,K.yazilar);
    sitelerCiz();siraCiz();yazilarCiz();
    return;
  }
  if(K.duzen==='bos'){
    var kalan=veri.sites.length>0;
    K.bos=bosDurum();
    bolme(g,L('Nasıl çalışır','How it works'));ekle(K.sahne,ekle(K.bos,platformaGit()),ornekHafta());g=K.panel;
    ekle(g,K.not,K.ekleB,K.plSecili,K.platform,K.plYok,K.dolu,K.tam,K.form,kalan?K.sitelerB:null,kalan?K.siteler:null);
    if(gonderilenler(veri.posts).length)ekle(g,K.yazilarB,K.yazilar);
    ozetCiz();sitelerCiz();platformCiz();doluCiz();yazilarCiz();yerlestir();
    return;
  }
  /* obux11 E2.5: Sıradaki yazılar'ın altında "Son kontrol HH:MM · Yenile" (liste yeniden çizilse de yerinde kalır) */
  kontrolSatir();
  bolme(g,L('Sıradaki yazı','Next post'));
  ekle(K.sahne,K.sahneB=el('header','to-serit'),K.yuva=el('div','to-yuva'),K.kagit=el('article','to-kagit'),K.alt=el('div','to-alt'));
  ekle(K.panel,K.ozet,K.siteOz=el('dl','to-site-oz',null,{hidden:''}),K.not,K.siraB,K.sira,K.kontrol,K.kontrolNot,K.sitelerB,K.siteler,K.dolu,K.ekleB,K.plSecili,K.platform,K.plYok,K.tam,K.form,K.yazilarB,K.yazilar,K.bant=el('div','to-bant',null,{hidden:''}));
  ozetCiz();sitelerCiz();platformCiz();doluCiz();siraCiz();yazilarCiz();yerlestir();
}
/* obux7 A1.1: boş durum (kit ck-durum, ilk kullanım): ne olacağını üç adımda söyler; eylem altındaki platform ızgarası (ayrı birincil düğme yok) */
/* ---- tas2-otoblog: sahne + panel ----
   Solda (telefonda üstte) sıradaki yazının kendisi, sağda durum, sıra ve site. Sunucudan yeni veri istenmez: yazı metni var olan salt okunur
   /view ucundan gelir ve oturumda yazı başına bir kez alınır (metinAl). Sahne, listeyle aynı veriden ve aynı anda çizilir (siraCiz). */
function bolme(g,ad){
  K.bant=K.yuva=K.kagit=K.sahneB=K.alt=null;K.sahneIm=K.kagitIm=null;K.sahneNo=(K.sahneNo||0)+1;
  K.sahne=el('section','to-sahne',null,{'aria-label':ad});K.panel=el('div','to-panel');
  g.setAttribute('data-duzen',K.duzen);ekle(g,K.sahne,K.panel);
}
var GENIS=null;try{GENIS=window.matchMedia?window.matchMedia('(min-width:1024px)'):null}catch(e){}
function genis(){return !!(GENIS&&GENIS.matches)}
/* Gönderilenler geniş ekranda sahnede kâğıdın altında, dar ekranda panelin sonunda: görünen sıra = DOM sırası = Tab sırası */
function yerlestir(){
  /* ilk kullanımda geniş sahnenin içinde düğme yok: kayan alan klavyeyle de kaydırılabilsin */
  if(K.duzen==='bos'&&K.sahne){if(genis())K.sahne.setAttribute('tabindex','0');else K.sahne.removeAttribute('tabindex')}
  if(K.duzen!=='site'||!K.alt||!K.yazilarB)return;
  var a=icinde(K.yazilar)||icinde(K.bant)?d.activeElement:null;
  /* "Şimdi bir yazı yaz": geniş ekranda panelin altına yapışık, dar ekranda sahne düğmelerinin hemen altında */
  if(genis()){ekle(K.alt,K.yazilarB,K.yazilar);ekle(K.panel,K.bant)}
  else{ekle(K.panel,K.yazilarB,K.yazilar);K.sahne.insertBefore(K.bant,K.yuva)}
  if(a&&a.isConnected)a.focus();
  sahneIsaret();
}
if(GENIS&&GENIS.addEventListener)GENIS.addEventListener('change',yerlestir);
function sahneSatir(id){return K.sira&&K.sira.querySelector?K.sira.querySelector('[data-yazi="'+cssK(id)+'"]'):null}
/* sahnedeki yazının satırı işaretlenir; geniş ekranda Önizle yazıyı sahneye alır (basılı/değil), dar ekranda satırın altında açılır (açık/kapalı) */
function sahneIsaret(){
  if(!K.sira||!K.sira.querySelectorAll)return;
  Array.prototype.forEach.call(K.sira.querySelectorAll('[data-yazi]'),function(x){
    var bu=!!K.sahneId&&x.getAttribute('data-yazi')===K.sahneId,o=x._onb;
    if(bu)x.setAttribute('data-sahnede','');else x.removeAttribute('data-sahnede');
    if(!o)return;
    if(genis()){o.removeAttribute('aria-expanded');o.removeAttribute('aria-controls');o.setAttribute('aria-pressed',bu?'true':'false')}
    else{o.removeAttribute('aria-pressed');if(x._panel)o.setAttribute('aria-controls',x._panel.getAttribute('id'));o.setAttribute('aria-expanded',x._panel&&!x._panel.hidden&&x._panel._ne==='onizle'?'true':'false')}
  });
}
/* yazı metni: kimlik + başlık + bu oturumdaki düzenleme sayısı değişmedikçe ikinci kez istenmez; başarısız yanıt saklanmaz */
var metinler={},metinSurum={};
function metinAl(p){
  var id=String(p.id),im=str(p.title)+'|'+(metinSurum[id]||0),m=metinler[id];
  if(m&&m.im===im)return m.s;
  m=metinler[id]={im:im};
  m.s=cagir(yakinYol(p,'view'),'POST',{}).then(function(j){if(j._s!==200&&metinler[id]===m)delete metinler[id];return j});
  return m.s;
}
/* Düzenle'nin aldığı taze metin sahneye de geçer: formdan vazgeçince kâğıtta eski metin kalmaz */
function metinKoy(p,j){
  var id=String(p.id);metinler[id]={im:str(p.title)+'|'+(metinSurum[id]||0),s:Promise.resolve(j)};
  if(K.sahneId===id&&K.kagit&&K.kagit.isConnected){K.kagitIm=null;kagitCiz(p)}
}
/* sahnedeki yazı: elle seçilen ya da en yakın hazır yazı; hazır yazı yoksa neden olmadığı yazılır */
function sahneCiz(id){
  if(!K.kagit||K.duzen!=='site')return;
  if(id)K.sahneId=String(id);
  var l=siraListe(veri.sites,veri.posts,SIRA_MAX,false),h=l.filter(function(o){return o.p&&o.p.state==='hazir'});
  var o=h.filter(function(x){return String(x.p.id)===K.sahneId})[0]||h[0];
  K.sahneId=o?String(o.p.id):null;sahneIsaret();
  /* panelde daha erken bir gün planlıysa (erteleme ya da atlama sonrası) sahne onu atlayıp "sıradaki" demez */
  var en=l.reduce(function(a,x){return x.t!=null&&(!a||x.t<a.t)?x:a},null);
  if(!o){sahneBos(en||l[0]);return}
  var ust=o!==h[0]?L('Seçtiğin yazı','Selected post'):en&&en.t<o.t?L('Sıradaki hazır yazı','Next ready post'):L('Sıradaki yazı','Next post');
  var p=o.p,s=siteBul(p.cms_site_id),gd=gorunenDurum(p,s),yay=!!(s&&+s.auto_publish),sad=s?str(s.label||sitePlat(s)):'';
  var zaman=gd.kod==='hazir'&&o.t&&!p.send_now?slotBaslik(o.t):gd.kod==='hazir'?slotBaslik(0):gd.ad;
  var alt=gd.kod==='hazir'?(yay?L('Sitende doğrudan yayınlanır','Goes live on your site'):L('Sitene taslak olarak gider','Goes to your site as a draft')):gd.zaman;
  var im=[p.id,zaman,alt,gd.kod,sad,ust,siteBozuk(s),p.send_now].join('|');
  if(K.sahneIm!==im||p!==K.sahneYazi){K.sahneIm=im;K.sahneYazi=p;koru(K.sahneB,function(){seritCiz(p,ust,zaman,alt,sad,gd)})}
  kagitCiz(p);
}
function seritCiz(p,ustM,zaman,alt,sad,gd){
  var b=K.sahneB,ey=el('div','to-serit-ey');b.textContent='';
  [['duzenle',L('Düzenle','Edit')],['ertele',L('Ertele','Reschedule')],['simdi',L('Şimdi paylaş','Publish now')],['atla',L('Atla','Skip')]].forEach(function(x){
    function oge(){var li=sahneSatir(p.id);return li&&li._menu?li._menu.filter(function(y){return y.eylem===x[0]})[0]:null}
    if(!oge())return;
    var b1=el('button','btn btn-cizgi btn-kucuk',x[1],{type:'button','data-sahne-eylem':x[0],'data-odak-anahtar':'s-'+x[0]});
    if(x[0]==='duzenle'||x[0]==='ertele')b1.setAttribute('aria-expanded','false');
    b1.addEventListener('click',function(){var m=oge();if(m)m.fn(b1)});ey.appendChild(b1);
  });
  var ust=ekle(el('p','tm-etiket to-ust'),el('span',null,ustM));
  ekle(b,ekle(el('div','to-serit-m'),ekle(el('div','to-serit-s'),ust,gd.kod==='hazir'?rozetEl(gd):null),el('h2','tm-cevap to-zaman',zaman),
    el('p','tm-cevap-alt to-zaman-alt',(sad?sad+' · ':'')+alt)),ey.childNodes.length?ey:null);
}
function kagitCiz(p){
  var k=K.kagit,im=p.id+'|'+str(p.title)+'|'+(metinSurum[String(p.id)]||0);
  if(K.kagitIm===im)return;
  K.kagitIm=im;k.textContent='';k.setAttribute('aria-busy','true');k.removeAttribute('data-ornek');
  var isk=el('div','to-isk',null,{'aria-hidden':'true'});for(var i=0;i<5;i++)isk.appendChild(el('span'));
  ekle(k,el('h3','to-baslik',str(p.title)||L('(başlıksız)','(untitled)')),isk);
  var no=K.sahneNo=(K.sahneNo||0)+1;
  metinAl(p).then(function(j){
    if(K.sahneNo!==no||K.kagit!==k)return;
    k.removeAttribute('aria-busy');if(isk.parentNode)isk.parentNode.removeChild(isk);
    if(j._s!==200){
      var yd=el('button','btn btn-cizgi btn-kucuk',L('Yeniden dene','Try again'),{type:'button'});
      yd.addEventListener('click',function(){K.kagitIm=null;K.sahne.setAttribute('tabindex','-1');K.sahne.focus({preventScroll:true});sahneCiz()});
      ekle(k,ekle(el('div','to-metin-hata'),el('p',null,L('Yazının metni şu an açılamadı. Gönderim planı değişmedi.','We couldn’t open the post text right now. The schedule hasn’t changed.')),yd));
      return;
    }
    var kap=guvenliUrl(j.cover_url);
    if(kap&&/^https:\/\/images\.pexels\.com\//.test(kap)){var f=el('figure','cms-yakin-kapak');f.appendChild(el('img',null,null,{src:kap,alt:'',referrerpolicy:'no-referrer'}));if(j.cover_credit)f.appendChild(el('figcaption','ince',str(j.cover_credit)));k.appendChild(f)}
    /* metin sahneyle birlikte kayar; kendi içinde ikinci kaydırma alanı ve odak durağı açmaz */
    var m=mdOnizle(str(j.markdown));m.className=m.className.replace('cms-yakin-metin','to-metin');['tabindex','role','aria-label'].forEach(function(x){m.removeAttribute(x)});
    k.appendChild(m);
    /* dar ekranda yazı kısa görünür, sıra ve site ilk kaydırmada kalır; düğme geniş ekranda css ile gizli */
    if(str(j.markdown).length>480){
      var id=uid('mt'),tb=el('button','btn btn-cizgi btn-kucuk to-tamam',L('Yazının tamamını oku','Read the full post'),{type:'button','aria-expanded':'false','aria-controls':id});
      m.setAttribute('id',id);m.setAttribute('data-kisa','');
      tb.addEventListener('click',function(){var ac=m.hasAttribute('data-kisa');m.toggleAttribute('data-kisa',!ac);tb.setAttribute('aria-expanded',ac?'true':'false');tb.textContent=ac?L('Kısalt','Show less'):L('Yazının tamamını oku','Read the full post');if(!ac)kaydir(k)});
      k.appendChild(tb);
    }
  });
}
/* hazır yazı yok: nedenler siraCiz0'ın boş cümleleriyle aynı şeyi söyler; yalnız yazı gelecekse altta nasıl görüneceği (açıkça "Örnek") */
function sahneBos(o){
  function var_(st){return veri.sites.some(function(s){return s.state===st})}
  var z=o&&o.t?slotBaslik(o.t):'',gd=o&&o.p?gorunenDurum(o.p):null,s=o&&(o.s||siteBul(o.p.cms_site_id)),sad=s?str(s.label||sitePlat(s)):'',bas,alt,ust=L('Sıradaki yazı','Next post'),gelecek=true;
  if(gd){bas=z&&s&&s.state==='aktif'?z:L('Yazın hazırlanıyor','Your post is being written');alt=gd.zaman}
  else if(z){bas=z;alt=o.t-864e5<=Date.now()?L('Yazı yakında hazırlanır; hazır olunca burada okursun.','The post is prepared soon; once it’s ready you can read it here.'):L('Yazı bir gün önce hazırlanır; hazır olunca burada okursun.','The post is prepared a day before; once it’s ready you can read it here.')}
  else if(var_('aktif')){bas=L('Zamanı hesaplanıyor','Being scheduled');alt=L('Sonraki yazının günü birazdan burada görünür.','The next post’s day will show up here shortly.')}
  else{
    gelecek=false;
    if(var_('hata')){bas=L('Gönderim bekliyor','Sending is on hold');alt=L('Bağlantıda sorun var; düzelince sıradaki yazı burada görünür.','There’s a problem with the connection; once it’s fixed, the next post shows up here.')}
    else{bas=L('Yazılar duraklatıldı','Posts are paused');alt=L('Siteni devam ettirince sıradaki yazı burada görünür.','Resume your site and the next post shows up here.')}
  }
  var im=['bos',bas,alt,sad,gelecek].join('|');if(K.sahneIm===im)return;
  K.sahneIm=im;K.sahneYazi=null;K.kagitIm=null;K.sahneNo=(K.sahneNo||0)+1;
  var b=K.sahneB,k=K.kagit;
  koru(b,function(){b.textContent='';ekle(b,ekle(el('div','to-serit-m'),ekle(el('div','to-serit-s'),el('p','tm-etiket to-ust',ust),gd?rozetEl(gd):null),el('h2','tm-cevap to-zaman',bas),el('p','tm-cevap-alt to-zaman-alt',(sad&&gelecek?sad+' · ':'')+alt)))});
  k.textContent='';k.removeAttribute('aria-busy');k.hidden=!gelecek;
  if(gelecek){k.setAttribute('data-ornek','');ekle(k,el('p','ty-ornek-ad',L('Örnek','Sample')));ornekYazi(k)}
}
/* örnek yazı ve örnek hafta (açıkça "Örnek"; düğme taşımaz, sunucuya istek yok) */
function ornekYazi(a){
  return ekle(a,el('h3','to-baslik',L('Ofis için kahve makinesi seçerken sorulacak 5 soru','5 questions to ask when choosing an office coffee machine')),
    ekle(el('div','to-metin'),
      el('p',null,L('Makineyi seçmeden önce günde kaç fincan içildiğini say. Örnek Kahve ekibi üç ofiste önce bunu ölçtü; kapasiteyi doğru seçince bekleme sırası kalmadı.','Before you pick a machine, count how many cups you drink a day. The Sample Coffee team measured this first in three offices; with the right capacity, the queue went away.')),
      el('h4',null,L('Günde kaç fincan?','How many cups a day?')),
      el('p',null,L('Yirmi kişilik bir ofiste günde ortalama kırk fincan çıkar. Bu sayı makinenin boyunu ve çekirdek siparişini belirler.','An office of twenty drinks about forty cups a day. That number sets the machine size and the bean order.')),
      el('h4',null,L('Bakımı kim yapacak?','Who looks after it?')),
      el('p',null,L('Haftalık temizlik on dakika sürer. Kimin yapacağı baştan yazılırsa makine ilk ay sonunda köşede kalmaz.','Weekly cleaning takes ten minutes. Write down who does it and the machine won’t end up unused.'))));
}
/* telefonda panel sahnenin altında: tek birincil düğme platform seçimine götürür (geniş ekranda seçim zaten yanda, düğme css ile gizli) */
function platformaGit(){
  var b=el('button','btn btn-ana to-git',L('Platformunu seç','Choose your platform'),{type:'button'});
  b.addEventListener('click',function(){
    var h=(K.platform.hidden?K.plSecili:K.platform).querySelector('button');
    kaydir(K.ekleB);if(h)h.focus({preventScroll:true});
  });
  return b;
}
function ornekHafta(basliksiz){
  var k=el('div','to-hafta'),a=el('article','to-kagit',null,{'data-ornek':''});
  ekle(a,ekle(el('p','to-ornek-ust'),el('strong','to-gun',L('Salı 09:00','Tuesday 09:00')),el('span',null,L('Hazır, bir gün önce e-postayla haber verildi','Ready, you were emailed a day early'))));
  ornekYazi(a);
  return ekle(k,basliksiz?null:el('h2','ty-ornek-ad',L('Örnek hafta','Sample week')),a,
    ekle(el('ul','to-sonra'),
      ekle(el('li'),el('strong','to-gun',L('Perşembe 09:00','Thursday 09:00')),el('span',null,L('Filtre mi, espresso mu? Ofise göre seçim','Filter or espresso? Choosing for your office'))),
      ekle(el('li'),el('strong','to-gun',L('Sonraki salı','Next Tuesday')),el('span',null,L('Çekirdeği taze tutmanın üç yolu','Three ways to keep beans fresh')))));
}
function bosDurum(){
  var k=el('div','ck-durum cms-bos'),ol=el('ol','cms-adimlar');
  [L('Siteni bağla','Connect your site'),L('Gün ve saati seç','Pick the days and time'),
    L('Yazı bir gün önce hazırlanır, e-postayla haber verilir; istersen önizler, düzenler ya da atlarsın','Each post is prepared a day early and you get an email; you can preview, edit or skip it if you like')].forEach(function(x){ol.appendChild(el('li',null,x))});
  return ekle(k,el('h2','ck-durum__baslik',L('Blogun kendi kendine yazılsın','Let your blog write itself')),ol);
}
/* obux10 A6.1 / G6.2: plan kilidi kit sözleşmesinde (bilesenler.md §14): ck-kilitli > [inert] örnek önizleme + ck-kilit-kart ck-durum--kilit.
   Önizleme ürünün ne yaptığını gösterir (tas2-otoblog: soluk kartlar yerine okunur örnek yazı ve hafta, kilitOrnek). Başlık, metin ve PRO_CAGRI bayt bayt
   aynı. İnceleme #1: kart .ck-kilitli'nin İÇİNDE değil, kardeşi ve ondan önce (tas2-otoblog: örneğin üstüne binmez, çağrı üstte okunur); panel.js .ck-kilitli içini birincil
   adayı saymadığı için içerde çağrı amberini kaybediyordu. Böylece çağrı sayfanın tek birincili (amber) kalır; panel.js değişmez.
   Önizlemenin üstünde görünür "Örnek önizleme" etiketi (aria-hidden: inert örnek zaten okunmaz; kart başlığı bölümü adlandırır).
   Bağlı site varken (plan düşmüş) örnek yok: kullanıcının kendi kartı altta; kart tek başına ve çağrı sayfanın tek birincili kalır */
function kilitKutu(){
  var k=el('div','ck-kilit-kart ck-durum ck-durum--kilit cms-kilit-kart');
  ekle(k,durumIkon('kilit'),el('h2','ck-durum__baslik',L('Otomatik blog Pro ve Enterprise planlarda','Blog autopilot is on the Pro and Enterprise plans'),{id:'cms-kilit-b'}),
    el('p','ck-durum__metin',L('Web sitene bağlan, blog yazıları planladığın gün ve saatte otomatik hazırlanıp gönderilsin. Pro planda 1 site bağlar, haftada 3 yazıya kadar seçersin; ek site için bizimle iletişime geç.','Connect your website and have blog posts written and sent on the days and times you pick. The Pro plan covers 1 site and up to 3 posts a week; need more sites? Contact us.')),
    ekle(el('div','ck-durum__eylem'),el('a','btn btn-ink',PRO_CAGRI,{href:PLANLAR+'#pl-pro','data-birincil-yedek':''})));
  var on=veri.sites.length?null:kilitOrnek();
  if(on)on=ekle(el('div','ck-kilitli cms-kilit-onizleme'),el('p','cms-kilit-etiket',L('Örnek önizleme','Sample preview'),{'aria-hidden':'true'}),on);
  return ekle(el('section','cms-kilit-alan cms-kilit-alan--'+(on?'ornekli':'yalniz'),null,{'aria-labelledby':'cms-kilit-b'}),k,on);
}
/* örnek önizleme: ilk kullanımdaki örnek yazı ve örnek hafta, aynı kâğıtla. [inert]: Tab ile girilmez, tıklanmaz, ekran okuyucu okumaz */
function kilitOrnek(){return ekle(el('div','cms-kilit-ornek',null,{inert:''}),ornekHafta(true))}
function icinde(k){var a=d.activeElement;return !!(a&&k&&k.contains(a)&&a!==d.body)}
/* Faz 6: yeniden çizimde odak body'ye düşmez. ckOdak.koru varsa o; yoksa yerel: anahtar id > data-odak-anahtar >
   [data-odak-anahtar]/[data-site] kapsamında ilk sınıf + sıra; bulunamazsa kabın ilk odaklanabiliri. */
var ODAKLANIR='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
function cssK(x){return window.CSS&&CSS.escape?CSS.escape(x):(""+x).replace(/[^\w-]/g,'\\$&')}
function gorunur(x){return !!(x&&x.isConnected&&!x.closest('[hidden],[inert]')&&x.getClientRects().length)}
function koru(kap,ciz){
  var O=window.ckOdak;if(O&&O.koru)return O.koru(kap,ciz);
  if(!icinde(kap))return ciz();
  var a=d.activeElement,id=a.id,oa=a.getAttribute('data-odak-anahtar'),cl=a.classList[0],sec=a.localName+(cl?'.'+cssK(cl):'');
  var at=['data-odak-anahtar','data-eylem','data-site','data-id'],ka=null,kv=null,p=a.parentElement;
  while(p&&p!==kap&&!ka){for(var q=0;q<at.length;q++)if(p.hasAttribute(at[q])){ka=at[q];kv=p.getAttribute(at[q]);break}p=p.parentElement}
  var sc=ka?a.parentElement.closest('['+ka+'="'+cssK(kv)+'"]'):kap,i=Array.prototype.indexOf.call(sc.querySelectorAll(sec),a);
  var r=ciz();
  var b=d.activeElement;if(b&&b!==d.body&&b.isConnected)return r;
  var x=id&&d.getElementById(id);
  if(!gorunur(x)&&oa)x=kap.querySelector('[data-odak-anahtar="'+cssK(oa)+'"]');
  if(!gorunur(x)){var s2=ka?kap.querySelector('['+ka+'="'+cssK(kv)+'"]'):kap;if(s2){var l=s2.querySelectorAll(sec);x=l[Math.min(Math.max(i,0),l.length-1)]}}
  if(!gorunur(x))x=Array.prototype.filter.call(kap.querySelectorAll(ODAKLANIR),gorunur)[0];
  if(x)x.focus();else if(O&&O.odakKayip)O.odakKayip(kap);
  return r}
/* Faz 5 C-5/C-6: yoklama (30 sn) yeniden çizimi tek görevde, boyamadan önce biter; kaydırma yeri korunur (satır içi stil yok) */
function yenile(){
  var y=window.scrollY;
  if(duzen()!==K.duzen){var o=odakAl();ciz();odakVer(o);requestAnimationFrame(function(){if(window.scrollY!==y)window.scrollTo(0,y)});return}
  ozetCiz();if(!kilitli())doluCiz();
  if(!icinde(K.siteler)&&!K.siteler.querySelector('.cms-duzen:not([hidden])'))sitelerCiz();
  siraTazele();
  if(!icinde(K.yazilar))yazilarCiz();
  requestAnimationFrame(function(){if(window.scrollY!==y)window.scrollTo(0,y)});
}
function ozetCiz(){return koru(K.ozet,ozetCiz0)}
/* obux7 A4.2 / G3.1 / G1.4 / N2: özet kartının yerine durum şeridi (kit dl.ck-kpi-grup, 3 hücre; yalnız 'site' düzeninde).
   Site sayısı "Bağlı siteler" başlığında; plan cümlesi (metin aynen) ızgaranın altındaki K.tam satırında */
function ozetCiz0(){
  var o=K.ozet;o.textContent='';
  var lim=veri.limits,used=lim.used||kullanilan();
  if(K.sitelerSay)K.sitelerSay.textContent=duzen()!=='site'?'':' · '+(lim.sinirsiz?used+' · '+L('Sınırsız · yönetici','Unlimited · admin'):used+' / '+lim.sites);
  if(K.tam){
    var t=!kilitli()&&!lim.sinirsiz&&lim.sites>0&&used<lim.sites,u=K.tam;u.textContent='';u.hidden=!t;
    if(t){u.textContent=L('Planında '+siteSayisi(lim.sites)+' bağlanabilir. Ek site için ','Your plan includes '+siteSayisi(lim.sites)+'. Need more sites? ');
      u.appendChild(el('a','bag',L('bizimle iletişime geç','Contact us'),{href:ILETISIM}));u.appendChild(d.createTextNode('.'))}
  }
  if(duzen()!=='site')return;
  ekle(o,kpiSiradaki(),kpiSon(),kpiDurum());
  siteOzCiz();
}
/* bağlı site(ler) panelin başında tek satır: ad ve platform; "Ayarlarına git" sıranın altındaki karta götürür */
function siteOzCiz(){
  var o=K.siteOz,l=veri.sites.filter(function(s){return s.state!=='kaldirildi'});if(!o)return;
  o.textContent='';o.hidden=!l.length;if(!l.length)return;
  var s=l[0],ad=str(s.label||sitePlat(s)),pl=sitePlat(s),b=el('button','bag cms-kpi-eylem',l.length>1?L('Siteleri gör','View sites'):L('Ayarlarına git','Go to settings'),{type:'button'});
  b.addEventListener('click',function(){var k=kartBul(String(s.id)),h=k&&k.querySelector('.bag-ad');if(!h)return;kaydir(k);h.focus({preventScroll:true})});
  o.appendChild(kpiHucre(L('Site','Site'),l.length>1?(EN?l.length+' connected sites':l.length+' bağlı site'):ad,[l.length>2?'':l.length>1?l.map(function(x){return str(x.label||sitePlat(x))}).join(', ')+' · ':pl&&pl!==ad?pl+' · ':'',b]));
}
/* hücre: dt etiket, dd değer, dd alt satır (metin ve düğüm parçaları). ton 'hata': değer --danger (metin durumu zaten söyler) */
function kpiHucre(et,deger,alt,ton){
  var k=el('div','ck-kpi cms-kpi-h'+(ton?' cms-kpi-h--'+ton:''));
  ekle(k,el('dt','ck-kpi__etiket',et),el('dd','ck-kpi__deger',deger));
  alt=dz(alt).filter(Boolean);
  if(alt.length){var a=el('dd','ck-kpi__degisim');alt.forEach(function(x,i){
    /* tas2-ek: altı çizili eylemden önce ayraç yok; eylem alt satıra inince "·" satır sonunda tek başına kalıyordu (em boşluğu sarınca görünmez) */
    var y=alt[i+1];a.appendChild(typeof x!=='string'?x:d.createTextNode(x===' · '&&y&&typeof y!=='string'?'\u2003':x))});k.appendChild(a)}
  return k;
}
/* Sıradaki: etkin sitelerde siradaki() (O9 tek kaynak; kart satırı ve liste ile aynı) en erkeni + durum; hazır yazıda "Önizle" listedeki satıra
   kaydırır ve önizleme panelini açar */
function kpiSiradaki(){
  var et=L('Sıradaki','Up next'),en=null,es=null;
  veri.sites.forEach(function(s){if(s.state!=='aktif')return;var x=siradaki(s);if(x&&(!en||x.t<en.t)){en=x;es=s}});
  if(!en){
    if(veri.sites.some(function(s){return s.state==='aktif'}))return kpiHucre(et,L('Hesaplanıyor','Being scheduled'),[]);
    /* inceleme: etkin site yok ama listede bekleyen yazı var (duraklatılmış ya da hatalı sitenin hazır yazısı): şerit listeyle çelişmez;
       sayı + ilk yazının durumu + hazırsa Önizle (siraListe kilit=true: yalnız gerçek yazılar, planlı slot yok) */
    var bek=siraListe(veri.sites,veri.posts,Infinity,true);
    if(bek.length){
      var p0=bek[0].p,s0=siteBul(p0.cms_site_id),n=bek.length,ba=[rozetEl(gorunenDurum(p0,s0))];
      if(s0&&cokSite())ba.push(' · '+str(s0.label||sitePlat(s0)));
      if(p0.state==='hazir')ba.push(cokSite()?' · ':'',kpiOnizleDugme(String(p0.id)));
      return kpiHucre(et,EN?n+' post'+(n>1?'s':'')+' waiting':n+' yazı bekliyor',ba);
    }
    var hatali=veri.sites.some(function(s){return s.state==='hata'});
    return kpiHucre(et,L('Planlı yazı yok','Nothing scheduled'),[hatali?L('Bağlantı düzelince yazılar yeniden planlanır.','Posts are scheduled again once the connection is fixed.'):L('Site duraklatıldı; devam ettirince yazılar yeniden planlanır.','The site is paused; posts are scheduled again when you resume.')]);
  }
  var alt=[];
  if(en.p)alt.push(rozetEl(gorunenDurum(en.p,es)));
  else alt.push(en.t-864e5<=Date.now()?L('Planlandı · yakında hazırlanır','Scheduled · prepared soon'):L('Planlandı · bir gün önce hazırlanır','Scheduled · prepared a day before'));
  if(cokSite())alt.push(' · '+str(es.label||sitePlat(es)));
  if(en.p&&en.p.state==='hazir')alt.push(cokSite()?' · ':'',kpiOnizleDugme(String(en.p.id)));
  return kpiHucre(et,slotBaslik(en.t),alt);
}
function kpiOnizleDugme(id){
  var b=el('button','bag cms-kpi-eylem',L('Önizle','Preview'),{type:'button','aria-label':L('Sıradaki yazıyı önizle','Preview the next post'),'data-odak-anahtar':'kpi-onizle'});
  b.addEventListener('click',function(){kpiOnizle(id)});return b;
}
function azHareket(){try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){return true}}
function kaydir(x,blok){if(!x||!x.scrollIntoView)return;try{x.scrollIntoView({block:blok||'start',behavior:azHareket()?'auto':'smooth'})}catch(e){x.scrollIntoView()}}
/* şeritteki "Önizle": satırın Önizle düğmesine odak, satır görünüme kayar, panel kapalıysa açılır (açıksa yalnız kayar; ikinci tık kapatmaz) */
function kpiOnizle(id){
  var li=K.sira&&K.sira.querySelector('[data-yazi="'+cssK(id)+'"]'),b=li&&li.querySelector('[data-odak-anahtar="y'+cssK(id)+'-onizle"]');
  if(!b){if(K.siraB&&K.siraB.isConnected){K.siraB.setAttribute('tabindex','-1');kaydir(K.siraB);K.siraB.focus({preventScroll:true})}return}
  kaydir(li);b.focus({preventScroll:true});
  if(b.getAttribute('aria-expanded')!=='true')b.click();
}
/* Son gönderim: gönderilmiş (gonderildi / yayinlandi) en yeni yazı + "Sitede aç". Gönderim anı slot'tur, yalnız geçmişteyse (satırdaki "Gönderim:"
   ile aynı, tarihEtiket). inceleme: elle yazıda slot yok, "Şimdi paylaş"ta slot ileride kalır; gerçek gönderim anı istemciye gelmez (postOut'ta
   alan yok, sunucu değişikliği gerekir): tarih uydurulmaz, değer durum adı, alt satır satırdaki etiket ("Hazırlandı: …"). Sıralamada ileri slot
   şimdiye sayılır (o yazı az önce gitti) */
function kpiSon(){
  var et=L('Son gönderim','Last sent'),son=null,st=0,simdi=Date.now();
  veri.posts.forEach(function(p){if(p.state!=='gonderildi'&&p.state!=='yayinlandi')return;var sl=zamanCoz(p.slot),c=zamanCoz(p.created_at),t=sl?Math.min(sl.getTime(),simdi):c?c.getTime():0;if(!son||t>st){son=p;st=t}});
  if(!son)return kpiHucre(et,L('Henüz yok','None yet'),[L('İlk yazı gidince burada görünür.','Shows here once your first post goes out.')]);
  var g=gorunenDurum(son),sl=zamanCoz(son.slot),gecti=!!(sl&&sl.getTime()<=simdi),u=guvenliUrl(son.remote_url),ad=str(son.title).trim(),pr=[],alt=[];
  pr.push(gecti?g.ad:tarihEtiket(son,g));
  if(cokSite()){var s=siteBul(son.cms_site_id);if(s)pr.push(str(s.label||sitePlat(s)))}
  if(u)pr.push(el('a','bag cms-kpi-eylem',L('Sitede aç','Open on site'),{href:u,rel:'noopener noreferrer',target:'_blank','aria-label':ad?L('Sitede aç: ','Open on site: ')+ad:L('Sitede aç','Open on site')}));
  pr.filter(Boolean).forEach(function(x,i){if(i)alt.push(' · ');alt.push(x)});
  return kpiHucre(et,gecti?ist(son.slot):g.ad,alt);
}
/* Durum: önce site sorunu (hata > uyarı > duraklatıldı; siteSorun tablosu, başlığı), sonra tekrar gönderilebilen başarısız yazılar
   ("1 yazı gönderilemedi" → Gönderilenler'deki satır), yoksa "Sorun yok". Hak ve kota cümlesi yok (B3); kota uyarısı Sıradaki yazılar'da */
function kpiDurum(){
  var et=L('Durum','Status'),o=oncelikliSorun(),so=o.so,ss=o.ss,sp=o.sp;
  if(so&&sp>1){
    var le=str(ss.last_error),m=sp===3?(HATA[le]?L(HATA[le][0],HATA[le][1]):so.metin):'',mt=m?siteEk(ss,m):cokSite()?str(ss.label||sitePlat(ss)):'';
    return kpiHucre(et,so.baslik,[mt,mt?' · ':'',karttaGorDugme(ss)],sp===3?'hata':'');
  }
  var f=gonderilenler(veri.posts).filter(function(p){var g=gorunenDurum(p);return g.tekrar&&(g.kod==='gonderilemedi'||g.kod==='belirsiz')});
  if(f.length){
    var n=f.length,gon=f.filter(function(p){return gorunenDurum(p).kod==='gonderilemedi'}),hedef=String((gon[0]||f[0]).id);
    var deger=gon.length?(EN?gon.length+' post'+(gon.length>1?'s':'')+' failed to send':gon.length+' yazı gönderilemedi'):(EN?n+' post'+(n>1?'s':'')+' unconfirmed':n+' yazının sonucu belirsiz');
    var a=el('a','bag cms-kpi-eylem',L('Gönderilenler’de gör','Show in Sent posts'),{href:'#cms-g-'+hedef});
    a.addEventListener('click',function(e){if(e&&e.preventDefault)e.preventDefault();gonderilenGit(hedef)});
    return kpiHucre(et,deger,[a],'hata');
  }
  if(so)return kpiHucre(et,so.kod==='duraklatildi'?gorunenDurum(null,ss).ad:so.baslik,cokSite()?[str(ss.label||sitePlat(ss)),' · ',karttaGorDugme(ss)]:[karttaGorDugme(ss)]);
  return kpiHucre(et,L('Sorun yok','All good'),[]);
}
/* inceleme: sayfadaki en öncelikli sorunlu site (hata > uyarı > öteki başlıklı durum; eşitlikte listedeki ilk kart). Şeritteki Durum ve kartlardaki
   tek birincil (siteKart) aynı kaynaktan: birden çok sorunlu kartta yalnız bu kartın eylemi birincil, ötekiler çizgi düğme */
function oncelikliSorun(){
  var SIRA={hata:3,uyari:2},r={so:null,ss:null,sp:0};
  if(kilitli())return r;
  veri.sites.forEach(function(s){var x=siteSorun(s);if(!x||!x.baslik)return;var p=SIRA[x.ton]||1;if(p>r.sp){r.so=x;r.ss=s;r.sp=p}});
  return r;
}
/* inceleme: Durum'daki site sorunundan karta yol — kart görünüme kayar, odak kartın adında (sonraki Tab kartın birincili) */
function karttaGorDugme(s){
  var id=String(s.id),ad=str(s.label||sitePlat(s)),b=el('button','bag cms-kpi-eylem',L('Bağlı sitelerde gör','Show in Connected sites'),{type:'button','aria-label':L('Bağlı sitelerde gör: ','Show in Connected sites: ')+ad});
  b.addEventListener('click',function(){var k=kartBul(id),h=k&&k.querySelector('.bag-ad');if(!h)return;kaydir(k);h.focus({preventScroll:true})});
  return b;
}
/* "Gönderilenler’de gör": satır ilk 10'un dışındaysa liste açılır; satır görünüme kayar, odak satırın başlığında (ekran okuyucu yazıyı duyar,
   sonraki Tab "Tekrar gönder") */
function gonderilenGit(id){
  if(!K.yazilar)return;
  var sec='[data-yazi="'+cssK(id)+'"]',y=K.yazilar.querySelector(sec);
  if(!y&&!gonderilenTum){gonderilenTum=true;yazilarCiz();y=K.yazilar.querySelector(sec)}
  var t=y&&y.querySelector('.rw-t');if(!t)return;
  if(!t.hasAttribute('tabindex'))t.setAttribute('tabindex','-1');kaydir(y,'center');t.focus({preventScroll:true});
}
/* sınır doluysa: "Site bağla" başlığı, platform kartları ve form gizli; açıklama bağlı sitelerin altında ince satır (K.dolu, metin aynen).
   Bağlı site kaldırılınca başlık ve kartlar geri gelir */
function doluCiz(){return koru(K.dolu,doluCiz0)}
function doluCiz0(){
  var t=dolu();K.dolu.textContent='';K.dolu.hidden=!t;plGorunum();if(K.ekleB)K.ekleB.hidden=t;
  if(!t)return;
  if(akis)formKapat();
  var lim=veri.limits,p=K.dolu;p.appendChild(d.createTextNode(L('Planındaki '+siteSayisi(lim.sites)+' hakkını kullanıyorsun. Başka bir site bağlamak için bağlı siteyi kaldır ya da ek site için ','Your plan’s site allowance ('+siteSayisi(lim.sites)+') is in use. To connect a different site, remove the connected one; for extra sites, ')));
  p.appendChild(el('a','bag',L('bizimle iletişime geç','contact us'),{href:ILETISIM}));p.appendChild(d.createTextNode('.'));
}

/* ---- platform kartları ---- */
/* obux8 A1.3 / G1.2 / N5 / E4.4 (istemci yarısı): ızgarada yalnız bağlanabilen ve "Yakında" platformlar; desteklenmeyenler (sunucu unsupported)
   ızgaranın altında details içinde nedenleriyle ve iletişim bağlantısıyla. "Yakında" kartı rozetle kalır, rozeti tekrar eden cümle (not_ready) yazılmaz.
   API istemcisi isteyen OAuth (alanlarda secret ya da Client ID) "giriş yaparak" değil "API istemcisi oluşturarak" bağlanır. */
function platformCiz(){return koru(K.platform,platformCiz0)}
function plAltMetin(p){
  if(p.auth==='oauth')return dz(p.fields).some(function(f){return f&&(f.type==='secret'||f.key==='client_id')})?L('Mağaza panelinde API istemcisi oluşturarak bağlan','Connect by creating an API client in your store panel'):L('Hesabınla giriş yaparak bağlan','Connect by signing in');
  return p.id==='cloudflare'?L('Bağlı GitHub deposuyla bağlan','Connect through its GitHub repo'):L('Anahtarınla bağlan','Connect with your key');
}
function platformCiz0(){
  var k=K.platform;k.textContent='';
  veri.providers.forEach(function(p){
    if(p.ready===false){
      var y=el('div','sheet cms-pl cms-pl-kapali'),r=str(p.reason);
      ekle(y,ekle(el('div','cms-pl-bas'),el('strong','cms-pl-ad',str(p.name)),el('span','rozet rozet-bilgi',L('Yakında','Soon'))),(r&&r!=='not_ready')?el('p','ince',nedenMetni(r)):null);
      k.appendChild(y);return;
    }
    var b=el('button','sheet cms-pl cms-pl-sec',null,{type:'button','aria-pressed':akis&&akis.p.id===p.id?'true':'false','data-pl':p.id});
    ekle(b,el('strong','cms-pl-ad',str(p.name)),el('span','ince',plAltMetin(p)));
    b.addEventListener('click',function(){formAc(p)});
    k.appendChild(b);
  });
  if(!veri.providers.length&&!veri.unsupported.length)k.appendChild(el('p','ince',L('Şu an bağlanabilecek platform yok.','No platforms are available right now.')));
  plYokCiz();plGorunum();
}
function plYokCiz(){
  var y=K.plYok;if(!y)return;y.textContent='';
  var u=veri.unsupported;if(!u.length)return;
  var ul=el('ul','cms-pl-yok-liste');
  u.forEach(function(p){ul.appendChild(ekle(el('li'),el('strong',null,str(p.name)),d.createTextNode(': '+yerel(p,'reason'))))});
  ekle(y,el('summary',null,L('Platformun listede yok mu?','Don’t see your platform?')+' ('+u.length+')'),ul,
    ekle(el('p','ince'),d.createTextNode(L('Başka bir platform kullanıyorsan ','Using another platform? ')),el('a','bag',L('bize yaz','Let us know'),{href:ILETISIM}),d.createTextNode('.')));
}
/* G2.7: ızgara form açıkken gizli (Değiştir ile yeniden açılır, form yerinde kalır); site sınırı doluyken hepsi gizli */
/* obux10 EK (obux9 #1, seçenek a): kurulum formu açıkken boş durum kartı gizli (adımlar formun kendisinde; dar ekranda form yukarı gelir).
   Form kapanınca (Vazgeç, platform değişimi sonrası kapanış) kart geri gelir; odak formAc/formKapat'taki gibi başlıkta ya da platform kartında */
function plGorunum(){
  if(K.bos)K.bos.hidden=!!akis;
  var t=dolu(),f=!!akis&&!K.plAcik;
  K.platform.hidden=t||f;
  if(K.plYok)K.plYok.hidden=t||f||!veri.unsupported.length;
  if(K.plSecili){K.plSecili.hidden=t||!f;if(f)plSeciliCiz()}
}
function plSeciliCiz(){
  var k=K.plSecili;k.textContent='';
  var b=el('button','btn btn-metin btn-kucuk cms-pl-degis',L('Değiştir','Change'),{type:'button','aria-label':L('Platformu değiştir','Change platform')});
  b.addEventListener('click',function(){
    K.plAcik=true;plGorunum();
    var s=akis&&K.platform.querySelector('[data-pl="'+akis.p.id+'"]');if(s)s.focus();
  });
  ekle(k,el('strong','cms-pl-secili-ad',akis?str(akis.p.name):''),el('span','cms-pl-ayrac','·',{'aria-hidden':'true'}),b);
}
function platformSecili(){Array.prototype.forEach.call(K.platform.querySelectorAll('[data-pl]'),function(b){b.setAttribute('aria-pressed',akis&&akis.p.id===b.getAttribute('data-pl')?'true':'false')})}

/* ---- alanlar ---- */
/* obux8 A2.3 (O3): "Nereden bulurum?" etiketin yanında nötr (--ink-2, altı çizili) açma düğmesi; yardım girdinin altında açılır (aria-expanded/-controls).
   Alan altındaki ayrı açılır satır kalktı: her alan bir satır kısalır, amber yok */
function yardimCiz(metin,id){
  metin=str(metin).trim();if(!metin)return null;
  var pn=el('div','cms-yardim',null,{id:id+'-y',hidden:''});
  var b=el('button','btn btn-metin btn-kucuk cms-yardim-ac',L('Nereden bulurum?','Where do I find this?'),{type:'button','aria-expanded':'false','aria-controls':pn.id});
  b.addEventListener('click',function(){var ac=pn.hidden;pn.hidden=!ac;b.setAttribute('aria-expanded',ac?'true':'false')});
  var sat=metin.split(/\n+/).map(function(x){return x.replace(/^\s*(\d+[.)]|[-•*])\s*/,'').trim()}).filter(Boolean);
  if(sat.length>1){var ol=el('ol');sat.forEach(function(s){ol.appendChild(el('li',null,s))});pn.appendChild(ol)}
  else pn.appendChild(el('p',null,sat[0]||metin));
  return {dugme:b,panel:pn};
}
function alanCiz(f){
  var id=uid('a'),k=el('div','alan-k cms-alan'),ad=yerel(f,'label')||str(f.key),g;
  var lb=el('label','etiket',ad,{'for':id});
  if(!f.required)lb.appendChild(el('span','ince',' '+L('(isteğe bağlı)','(optional)')));
  if(f.type==='select'){
    g=el('select','kutu',null,{id:id});
    if(!f.required)g.appendChild(el('option',null,L('Seç (isteğe bağlı)','Choose (optional)'),{value:''}));
    else g.appendChild(el('option',null,L('Seç…','Choose…'),{value:''}));
    dz(f.options).forEach(function(o){g.appendChild(el('option',null,yerel(o,'label')||str(o.id),{value:str(o.id)}))});
    var tek=dz(f.options);if(f.required&&tek.length===1)g.value=str(tek[0].id);
  }else{
    g=el('input','kutu',null,{id:id,name:str(f.key),type:f.type==='secret'?'password':f.type==='url'?'url':'text',spellcheck:'false',autocapitalize:'off'});
    g.setAttribute('autocomplete','off');
    if(f.type==='url')g.setAttribute('inputmode','url');
    if(f.placeholder)g.setAttribute('placeholder',str(f.placeholder));
    g.maxLength=f.type==='secret'?2000:500;
  }
  if(f.required)g.setAttribute('aria-required','true');
  var h=el('p','alan-hata',null,{id:id+'-hata'});g.setAttribute('aria-describedby',h.id);
  /* obux8 A2.4: sunucunun işaretlediği alan (aria-invalid) düzeltilmeye başlanınca işaret kalkar */
  g.addEventListener(f.type==='select'?'change':'input',function(){if(g.getAttribute('aria-invalid')==='true')hataYaz(g,h,'')});
  var yd=yardimCiz(yerel(f,'help'),id),bas=ekle(el('div','cms-alan-bas'),lb,yd?yd.dugme:null);
  ekle(k,bas,g,h,yd?yd.panel:null);
  return {f:f,kok:k,g:g,h:h};
}
function hataYaz(g,h,m){if(m){g.setAttribute('aria-invalid','true');h.textContent=m}else{g.removeAttribute('aria-invalid');h.textContent=''}}
function alanOku(a){
  var v=str(a.g.value);if(a.f.type!=='secret')v=v.trim();
  if(a.f.type==='url'&&v&&!/^[a-z][a-z0-9+.-]*:\/\//i.test(v))v='https://'+v;
  var m='';
  if(a.f.required&&!v.trim())m=L('Bu alanı doldur.','Fill in this field.');
  else if(a.f.type==='url'&&v&&!/^https:\/\//i.test(v))m=L('https:// ile başlayan bir adres gir.','Enter an address starting with https://.');
  else if(a.f.type==='url'&&v){try{new URL(v)}catch(e){m=L('Geçerli bir adres gir.','Enter a valid address.')}}
  hataYaz(a.g,a.h,m);
  if(!m&&a.f.type==='url'&&v&&a.g.value!==v)a.g.value=v;
  return {ok:!m,v:v};
}

/* ---- ayar bloğu (bağlanırken ve düzenlerken) ---- */
/* obux9 A3.4 / G2.4: segment ≤ 520 px'te eşit sütunlu ızgara (cms.css .cms-seg): 3 seçenek 3 sütun (Uzunluk), öteki 2 sütun
   (Ton ve Sıklık 2×2, Dil 2); tek başına kalan seçenek olmaz. Seçili hâl nötr (studyo-blog.css .bo-sayfa) */
function radyoGrup(baslik,ad,liste,deger,cls){
  var fs=el('fieldset','secim-grup'),sg=el('div',(cls||'segment')+' cms-seg cms-seg--'+(liste.length%3===0?3:2));fs.appendChild(el('legend',null,baslik));
  liste.forEach(function(x){var id=uid('r'),sp=el('span','secim'),i=el('input',null,null,{type:'radio',id:id,name:ad,value:String(x[0])});
    if(String(x[0])===String(deger))i.checked=true;ekle(sp,i,el('label',null,L(x[1],x[2]),{'for':id}));sg.appendChild(sp)});
  fs.appendChild(sg);return fs;
}
function radyoDeger(kap,ad){var r=kap.querySelector('input[name="'+ad+'"]:checked');return r?r.value:''}
/* sec.tarz: kurulum formu (2. adım ve OAuth) dil/uzunluk/ton/kısa bilgi/konular alanlarını "Yazı tarzı" açılırına alır;
   kart "Ayarları düzenle" formu (sec yok) eski düz düzende kalır (obux9 YOL: kart değişmez) */
function ayarBlok(s,onerilenAd,sec){
  s=s||{};var ad=uid('g'),kap=el('div','cms-ayar'),hk;
  var mx=siklikMax(),pw=siklikOk(+s.per_week)?+s.per_week:1,pwIlk=pw;
  if(pw>mx){pw=[3,2,1].filter(function(n){return n<=mx})[0]||1}
  var gunler=pw===pwIlk?gunDizi(s.days):[];if(gunler.length!==pw)gunler=VARSAYILAN_GUN[pw].slice();
  var saat=(s.hour!=null&&s.hour!==''&&+s.hour>=0&&+s.hour<=23)?+s.hour:10;
  var dil=(s.lang==='tr'||s.lang==='en')?s.lang:(EN?'en':'tr');
  var uz=['short','medium','long'].indexOf(s.length)>=0?s.length:'medium';
  var ton=['samimi','profesyonel','ogretici','cesur'].indexOf(s.tone)>=0?s.tone:'samimi';

  var lid=uid('l'),lk=el('div','alan-k'),li=el('input','kutu',null,{id:lid,type:'text',maxlength:'80',autocomplete:'off'});
  li.value=str(s.label||onerilenAd||'');
  var lh=el('p','alan-hata',null,{id:lid+'-hata'});li.setAttribute('aria-describedby',lh.id);
  ekle(lk,el('label','etiket',L('Site adı','Site name'),{'for':lid}),li,el('p','ipucu',L('Yalnız sende görünür; listede siteyi tanıman için.','Only you see this; it helps you spot the site in the list.')),lh);

  var pwG=radyoGrup(L('Ne sıklıkla yazılsın?','How often?'),ad+'-pw',SIKLIK,pw,'segment cms-siklik');
  Array.prototype.forEach.call(pwG.querySelectorAll('input'),function(i){if(+i.value>mx){i.disabled=true;i.parentNode.classList.add('cms-kilitli')}});
  if(mx<7){
    var kid=uid('k'),kl=el('p','ince cms-kilit',null,{id:kid});
    ekle(kl,el('span','rozet rozet-bilgi',L('Enterprise planda','Enterprise plan')),d.createTextNode(L('Günde 1 yazı yalnız Enterprise planda. ','Daily posts are on the Enterprise plan only. ')),
      mx<3?d.createTextNode(L('Planında haftada en çok {n} yazı var. ','Your plan allows up to {n} posts a week. ').replace('{n}',mx)):null,el('a','bag',L('Planlar','Plans'),{href:PLANLAR}));
    pwG.appendChild(kl);
    Array.prototype.forEach.call(pwG.querySelectorAll('input:disabled'),function(i){dby(i,kid,true)});
  }

  var gfs=el('fieldset','secim-grup cms-gunler'),gs=el('div','secim-sira'),gh=el('p','alan-hata',null,{id:uid('gh')});
  gfs.appendChild(el('legend',null,L('Hangi günler?','Which days?')));
  gfs.hidden=pw===7;
  var gunEl=[],gunDokundu=pw===pwIlk&&!!gunDizi(s.days).length&&pw!==7;
  GUNLER.forEach(function(gn){var id=uid('d'),sp=el('span','secim'),i=el('input',null,null,{type:'checkbox',id:id,value:String(gn[0]),'aria-describedby':gh.id});
    i.checked=gunler.indexOf(gn[0])>=0;i.addEventListener('change',function(){gunDokundu=true;gh.textContent=''});
    /* Faz 6: tam gün adı title yerine data-ipucu (fare) + sr açıklama (aria-describedby) */
    var tg=L(gn[3],gn[4]),tid=uid('dt');dby(i,tid,true);
    ekle(sp,i,el('label',null,L(gn[1],gn[2]),{'for':id,'data-ipucu':tg}),el('span','sr',tg,{id:tid}));gs.appendChild(sp);gunEl.push(i)});
  ekle(gfs,gs,gh);
  var pwOnce=pw;
  pwG.addEventListener('change',function(){
    var n=+radyoDeger(pwG,ad+'-pw')||1,onceki=pwOnce;pwOnce=n;
    gfs.hidden=n===7;gh.textContent='';
    if(n===7||onceki===7)gunDokundu=false;
    if(gunDokundu)return;
    var v=VARSAYILAN_GUN[n]||VARSAYILAN_GUN[1];gunEl.forEach(function(i){i.checked=v.indexOf(+i.value)>=0});
  });

  var sid=uid('h'),sk=el('div','alan-k cms-saat-k'),ss=el('select','kutu cms-saat',null,{id:sid});
  for(var h=0;h<24;h++)ss.appendChild(el('option',null,iki(h)+':00',{value:String(h)}));ss.value=String(saat);
  ekle(sk,el('label','etiket',L('Saat (İstanbul saati)','Time (Istanbul time)'),{'for':sid}),ss);

  var dilG=radyoGrup(L('Yazı dili','Post language'),ad+'-dil',DIL,dil);
  var uzG=radyoGrup(L('Uzunluk','Length'),ad+'-uz',UZUNLUK,uz);
  var tonG=radyoGrup(L('Ton','Tone'),ad+'-ton',TON,ton);

  var bid=uid('b'),bk=el('div','alan-k'),bt=el('textarea','kutu',null,{id:bid,rows:'4',maxlength:'1000'});bt.value=str(s.brief).slice(0,1000);
  /* obux9 (obux7 sonraki iş): sayaç canlı bölge değil (her tuşta okunmaz); alanın açıklamasına bağlı, odakta okunur */
  var bsay=el('span','sayac',null,{id:bid+'-s'});function bSay(){bsay.textContent=bt.value.length+' / 1000'}bSay();bt.addEventListener('input',bSay);
  bt.setAttribute('aria-describedby',bid+'-i '+bid+'-s');
  ekle(bk,ekle(el('label','etiket',L('Siten ve okurun hakkında kısa bilgi','A short note about your site and readers'),{'for':bid}),el('span','ince',' '+L('(isteğe bağlı)','(optional)'))),bt,
    ekle(el('div','alan-alt'),el('span','ipucu',L('Ne sattığın, kime yazdığın, kaçınılacak konular.','What you sell, who you write for, topics to avoid.'),{id:bid+'-i'}),bsay));

  var tid=uid('t'),tk=el('div','alan-k'),ta=el('textarea','kutu',null,{id:tid,rows:'5'});ta.value=konuDizi(s.topics).join('\n');
  var th=el('p','alan-hata',null,{id:tid+'-hata'}),tsay=el('span','sayac');
  function tSay(){var n=konuDizi(ta.value).length;tsay.textContent=n+' / 30';tsay.classList.toggle('sayac-uyari',n>30)}tSay();ta.addEventListener('input',function(){tSay();if(th.textContent)hataYaz(ta,th,'')});
  ta.setAttribute('aria-describedby',tid+'-i '+th.id);
  ekle(tk,ekle(el('label','etiket',L('Konular','Topics'),{'for':tid}),el('span','ince',' '+L('(isteğe bağlı)','(optional)'))),ta,
    ekle(el('div','alan-alt'),el('span','ipucu',L('Her satıra bir konu; en çok 30 satır, satır başına en çok 160 karakter.','One topic per line; up to 30 lines, 160 characters each.'),{id:tid+'-i'}),tsay),th);

  var ok=el('div','onay-k'),oid=uid('o'),ol=el('label','onay',null,{'for':oid}),oi=el('input',null,null,{type:'checkbox',id:oid,'aria-describedby':oid+'-i'});
  oi.checked=!!(+s.auto_publish||s.auto_publish===true);
  ekle(ol,oi,el('span',null,L('Yazıları doğrudan yayınla','Publish posts directly')));
  ekle(ok,ol,el('p','ipucu',L('Kapalıyken (önerilen) yazılar sitene taslak olarak gider; sen okuyup yayınlarsın. Açıkken yazı hazır olur olmaz sitende yayınlanır.','When off (recommended), posts arrive on your site as drafts for you to review and publish. When on, each post goes live as soon as it’s ready.'),{id:oid+'-i'}));

  /* obux9 A3.2(b) / G2.2b: takvim (sıklık, günler, saat) ve Doğrudan yayınla görünür; dil, uzunluk, ton, kısa bilgi ve konular
     "Yazı tarzı (isteğe bağlı)" açılırında. Özet satırı seçili değerleri yazar (değişince güncellenir) */
  var tarz=null;
  if(sec&&sec.tarz){
    tarz=el('details','cms-tarz');var toz=el('span','cms-tarz-ozet');
    ekle(tarz,ekle(el('summary'),ekle(el('span','cms-tarz-ad',L('Yazı tarzı','Writing style')),el('span','ince',' '+L('(isteğe bağlı)','(optional)'))),toz),ekle(el('div','cms-tarz-ic'),dilG,uzG,tonG,bk,tk));
    var tarzOzet=function(){var n=konuDizi(ta.value).length;
      toz.textContent=[etiketBul(DIL,radyoDeger(dilG,ad+'-dil')),etiketBul(UZUNLUK,radyoDeger(uzG,ad+'-uz')),etiketBul(TON,radyoDeger(tonG,ad+'-ton')),n?(EN?n+' topic'+(n>1?'s':''):n+' konu'):''].filter(Boolean).join(' · ')};
    tarzOzet();kap.addEventListener('change',tarzOzet);ta.addEventListener('input',tarzOzet);
    ekle(kap,lk,pwG,gfs,sk,ok,tarz);
  }else ekle(kap,lk,pwG,gfs,sk,dilG,uzG,tonG,bk,tk,ok);
  function gunSec(per){return per===7?[1,2,3,4,5,6,7]:gunEl.filter(function(i){return i.checked}).map(function(i){return +i.value})}
  function degerler(){var per=+radyoDeger(pwG,ad+'-pw')||1;
    return {label:li.value.trim().slice(0,80),auto_publish:oi.checked,per_week:per,days:gunSec(per),hour:+ss.value,lang:radyoDeger(dilG,ad+'-dil')||'tr',length:radyoDeger(uzG,ad+'-uz')||'medium',tone:radyoDeger(tonG,ad+'-ton')||'samimi',brief:bt.value.trim().slice(0,1000),topics:konuDizi(ta.value)}}
  /* acilis: form açıldığındaki değerler; ayarKaydet yalnız bundan farklı alanları gönderir (hesap-3) */
  return {kok:kap,oi:oi,tarz:tarz,acilis:degerler(),
  /* obux9 A3.1: canlı özetin okuduğu takvim (doğrulamasız; oku() ile aynı alanlar) */
  anlik:function(){var per=+radyoDeger(pwG,ad+'-pw')||1;
    return {per:per,days:gunSec(per),hour:+ss.value,auto:oi.checked}},
  oku:function(){
    var gec=true,ilk=null;
    hataYaz(li,lh,'');
    var per=+radyoDeger(pwG,ad+'-pw')||1,gs2=gunSec(per);
    gh.textContent='';
    if(per>siklikMax()){gec=false;ilk=ilk||pwG.querySelector('input:not([disabled])')}
    else if(!gs2.length){gh.textContent=L('En az bir gün seç.','Pick at least one day.');gec=false;ilk=ilk||gunEl[0]}
    else if(gs2.length!==per){gh.textContent=EN?('Pick '+per+' day'+(per>1?'s':'')+' for '+per+' post'+(per>1?'s':'')+' a week.'):('Haftada '+per+' yazı için '+per+' gün seç.');gec=false;ilk=ilk||gunEl[0]}
    var sat=konuDizi(ta.value),uzun=sat.filter(function(x){return x.length>160});
    if(sat.length>30){hataYaz(ta,th,L('En çok 30 konu yazabilirsin.','You can add up to 30 topics.'));gec=false;ilk=ilk||ta}
    else if(uzun.length){hataYaz(ta,th,L('Her konu en çok 160 karakter olabilir.','Each topic can be at most 160 characters.'));gec=false;ilk=ilk||ta}
    else hataYaz(ta,th,'');
    /* obux9: hatalı alan kapalı "Yazı tarzı" içindeyse açılır, odak alana gider */
    if(ilk&&tarz&&tarz.contains(ilk))tarz.open=true;
    if(ilk)ilk.focus();
    return {ok:gec,settings:degerler()};
  }};
}

/* ---- obux9 A3.1 / A3.5 / G2.2c (O9, O11): kaydetmeden önce takvim özeti ----
   İlk slot W nextRunAt (form-worker/src/cms.js) ile birebir: İstanbul sabit UTC+3 (IST_MS), days ISO 1=Pzt..7=Paz, hour İstanbul saati,
   from'dan kesin sonraki ilk an (en çok 8 gün ileri). Yazı slottan HAZIR_ONCE (W leadMs varsayılanı 24 saat) önce hazırlanır; slot 24 saatten
   yakınsa cron ilk turda hazırlar. Saatler ist() ile (Europe/Istanbul) "(İstanbul)" ekiyle; ikinci saat kaynağı yok. Kalan hakla karşılaştırma yok (B3) */
var HAZIR_ONCE=24*36e5;
function ilkSlot(days,hour,from){
  var set={},say=0;dz(days).forEach(function(n){set[Number(n)]=1;say++});
  if(!say||typeof hour!=='number'||!isFinite(hour)||Math.floor(hour)!==hour)return null;
  var local=from+IST_MS,gece=local-(local%864e5);
  for(var g=0;g<=8;g++){var at=gece+g*864e5+hour*36e5,iso=new Date(at).getUTCDay()||7;if(set[iso]&&at-IST_MS>from)return at-IST_MS}
  return null;
}
/* O9: "hazırlanır" = slot − 24 saat, "gönderilir" = slot; kipe göre "taslak olarak gönderilir" ya da "sitende yayınlanır" */
function ilkYaziSatirlari(slot,yayinla,simdi){
  var ek=' '+L('(İstanbul)','(Istanbul)'),hz=slot-HAZIR_ONCE;
  return [hz<=simdi?L('İlk yazı birkaç dakika içinde hazırlanmaya başlar.','The first post starts being prepared within a few minutes.'):L('İlk yazı hazırlanır: ','First post prepared: ')+ist(hz)+ek+'.',
    (yayinla?L('Sitende yayınlanır: ','Goes live on your site: '):L('Sitene taslak olarak gönderilir: ','Sent to your site as a draft: '))+ist(slot)+ek+'.'];
}
/* A3.5: takvimden "ayda yaklaşık N yazı" (haftalık × 52 / 12) */
function aydaYazi(per){var n=Math.round(per*52/12);return EN?'About '+n+' post'+(n>1?'s':'')+' a month.':'Ayda yaklaşık '+n+' yazı.'}
function ozetSatirlari(o,simdi){
  if(o.per!==7&&o.days.length!==o.per)return [EN?('Pick '+o.per+' day'+(o.per>1?'s':'')+' to see when the first post goes out.'):('Haftada '+o.per+' yazı için '+o.per+' gün seçince ilk yazının tarihini burada görürsün.')];
  var t=ilkSlot(o.days,o.hour,simdi);if(t==null)return [];
  return ilkYaziSatirlari(t,o.auto,simdi).concat([aydaYazi(o.per)]);
}
/* kit ck-uyari (nötr bilgi), aria-live polite + aria-atomic: değişiklikten 300 ms sonra tek seferde yazılır (tek duyuru) */
function ozetKur(ab){
  var k=el('div','ck-uyari cms-takvim-ozet',null,{'aria-live':'polite','aria-atomic':'true'}),z=null;
  /* metin değişmediyse (ton, dil, site adı gibi takvim dışı değişiklik) DOM'a dokunulmaz: aria-atomic bölge aynı metni yeniden okumaz */
  var son=null;
  function yaz(){z=null;var sat=ozetSatirlari(ab.anlik(),Date.now()),m=sat.join('\n');if(m===son)return;son=m;
    var g=el('div','ck-uyari__govde');sat.forEach(function(x){g.appendChild(el('p','ck-uyari__metin',x))});k.textContent='';k.appendChild(g)}
  yaz();
  ab.kok.addEventListener('change',function(){if(z)clearTimeout(z);z=setTimeout(yaz,300)});
  return k;
}

/* ---- bağlanma akışı ---- */
function formKapat(){akis=null;K.form.textContent='';K.plAcik=false;platformSecili();plGorunum()}
/* obux8 A2.2 / G2.2a (O11): anahtarla bağlanmada iki adım satırı; geçerli adım aria-current="step" (OAuth tek ekranda, satır yok) */
function adimSatir(){
  var ol=el('ol','cms-adimlar cms-adimlar--form',null,{'aria-label':L('Bağlanma adımları','Connection steps')}),li=[];
  [L('Bağlantı','Connection'),L('Takvim ve ton','Schedule and tone')].forEach(function(x,i){var l=ekle(el('li'),el('span','cms-adim-no',String(i+1),{'aria-hidden':'true'}),d.createTextNode(x));li.push(l);ol.appendChild(l)});
  return {kok:ol,li:li};
}
function adimIsaret(a,n){if(!a||!a.adimlar)return;a.adimlar.li.forEach(function(l,i){if(i===n-1)l.setAttribute('aria-current','step');else l.removeAttribute('aria-current')})}
/* obux8 A2.1 (istemci yarısı; sunucu alanı obux2): OAuth sağlayıcısında redirect_uri varsa notun altında salt okunur adres + Kopyala; yoksa kutu yok */
function geriAdresKutu(p){
  var u=guvenliUrl(p.redirect_uri);if(p.auth!=='oauth'||!/^https:\/\//i.test(u))return null;
  var id=uid('ra'),k=el('div','alan-k cms-geri-adres');
  /* obux9 (obux2 sonraki iş): dar ekranda adres kesilmesin: salt okunur tek satırlık textarea, sığmazsa satır kırar (studyo-blog.css) */
  var i=el('textarea','kutu cms-geri-adres-deger',null,{id:id,rows:'1',readonly:'',spellcheck:'false',autocomplete:'off','aria-describedby':id+'-i'});i.value=u;
  var b=el('button','btn btn-cizgi btn-kucuk',L('Kopyala','Copy'),{type:'button','aria-describedby':id+'-et'});
  b.addEventListener('click',function(){kopyala(i)});
  ekle(k,el('label','etiket',L('Yönlendirme (callback) adresi','Redirect (callback) URL'),{'for':id,id:id+'-et'}),ekle(el('div','cms-kopya-sira'),i,b),
    el('p','ipucu',L('API kaydındaki yönlendirme adresi alanına yapıştır.','Paste it into the redirect URL field of your API entry.'),{id:id+'-i'}));
  return k;
}
function kopyala(i){
  var C=window.ck,v=str(i.value),nv=window.navigator,cb=nv&&nv.clipboard;
  function bildir(m,tur){if(C&&typeof C.toast==='function'){try{C.toast({metin:m,tur:tur});return}catch(e){}}duyur(m)}
  function yedek(){try{i.focus();i.select()}catch(e){}bildir(L('Kopyalanamadı; adres seçili, kendin kopyalayabilirsin.','Couldn’t copy; the address is selected so you can copy it yourself.'),'bilgi')}
  if(cb&&typeof cb.writeText==='function')Promise.resolve().then(function(){return cb.writeText(v)}).then(function(){bildir(L('Adres kopyalandı.','Address copied.'),'basari')},yedek);
  else yedek();
}
function formAc(p){
  if(akis&&akis.p.id===p.id&&akis.fr&&K.form.contains(akis.fr)){K.plAcik=false;plGorunum();var h=K.form.querySelector('h3');if(h)h.focus();return}
  akis={p:p,adim:'giris'};K.plAcik=false;platformSecili();plGorunum();
  var f=K.form;f.textContent='';
  var fr=el('form','sheet form cms-form',null,{novalidate:'',autocomplete:'off'}),bas=el('div','cms-form-bas');
  var h3=el('h3','cms-form-ad',(EN?'Connect ':'')+str(p.name)+(EN?'':' bağla'),{tabindex:'-1'});
  var kapat=el('button','btn btn-metin btn-kucuk',L('Vazgeç','Cancel'),{type:'button'});
  kapat.addEventListener('click',function(){formKapat();var dn=K.platform.querySelector('[data-pl="'+p.id+'"]');if(dn)dn.focus()});
  ekle(bas,h3,kapat);fr.appendChild(bas);
  akis.h3=h3;
  if(p.auth!=='oauth'){akis.adimlar=adimSatir();fr.appendChild(akis.adimlar.kok);adimIsaret(akis,1)}
  var notlar=yerel(p,'notes');
  if(!notlar&&p.id==='cloudflare')notlar=L(CF_NOT[0],CF_NOT[1]);
  /* obux8 A2.3 (O3): kurulum notu nötr kit uyarı kutusu (ck-uyari, bilgi tonu); amber şerit yok */
  if(notlar){var nb=el('div','ck-uyari cms-notlar'),ng=el('div','ck-uyari__govde');notlar.split(/\n+/).filter(function(x){return x.trim()}).forEach(function(x){ng.appendChild(el('p','ck-uyari__metin',x.trim()))});fr.appendChild(ekle(nb,ng));akis.notlar=nb}
  var ga=geriAdresKutu(p);if(ga)fr.appendChild(ga);
  var alanlar=dz(p.fields).map(alanCiz),akap=el('div','cms-alanlar');
  alanlar.forEach(function(a){akap.appendChild(a.kok)});fr.appendChild(akap);
  var fnot=el('div','bildirim',null,{role:'alert'});
  akis.alanlar=alanlar;akis.fr=fr;akis.fnot=fnot;akis.akap=akap;
  if(p.auth==='oauth'){
    var ab=ayarBlok({},'',{tarz:true});akis.ayar=ab;
    var ob=el('button','btn btn-ink',(EN?'Continue to ':'')+str(p.name)+(EN?'':' ile devam et'),{type:'submit','data-birincil-yedek':''});
    /* obux9 A3.1 (O11): OAuth'ta da kaydetmeden önce takvim özeti; G2.2d: form ayağı dar ekranda yapışkan (studyo-blog.css .cms-ayak) */
    ekle(fr,ekle(el('div','cms-ayar-k'),el('h4','cms-h4',L('Yazı ayarları','Post settings')),ab.kok),fnot,ozetKur(ab),ekle(el('div','eylemler cms-ayak'),ob),el('p','ipucu',L('Bağlantı bilgin şifreli saklanır.','Your connection details are stored encrypted.')));
    fr.addEventListener('submit',function(e){e.preventDefault();oauthBasla(ob)});
  }else{
    var bb=el('button','btn btn-ink',L('Bağlan ve kontrol et','Connect and check'),{type:'submit','data-birincil-yedek':''});
    var adim2=el('div','cms-adim2',null,{hidden:''});akis.adim2=adim2;akis.bb=bb;
    /* obux9 A3.3: "yalnız okuma denemesi" notu 1. adımın; 2. adımda gizli (Bilgileri değiştir ile geri gelir) */
    akis.okuma=el('p','ipucu',L('Anahtarın şifreli saklanır. Bağlanırken yalnız okuma denemesi yaparız; sitende hiçbir şey değişmez.','Your key is stored encrypted. When connecting we only run a read-only check; nothing changes on your site.'));
    ekle(fr,fnot,ekle(el('div','eylemler cms-bagla-e'),bb),adim2,akis.okuma);
    fr.addEventListener('submit',function(e){e.preventDefault();if(akis.adim==='secim')kaydet(akis.kb);else probe(bb)});
  }
  f.appendChild(fr);h3.focus();
  try{fr.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
}
function girdiTopla(){
  var inp={},gec=true,ilk=null;
  akis.alanlar.forEach(function(a){var r=alanOku(a);if(!r.ok){gec=false;ilk=ilk||a.g}else if(r.v!=='')inp[a.f.key]=r.v});
  if(ilk)ilk.focus();return gec?inp:null;
}
/* obux9 A3.2(a) / A3.3: 2. adımda 1. adımın alanları, kurulum notu ve "yalnız okuma" notu gizli (yerlerinde tek bağlantı satırı);
   Bilgileri değiştir hepsini geri açar. Girilen değerler alanlarda kalır (akis.inputs probe'dan) */
function adim1Goster(a,acik){[a.akap,a.notlar,a.okuma].forEach(function(x){if(x)x.hidden=!acik})}
/* bağlantı satırı: "WordPress · blog.ornek.com · kullanıcı" (gizli alan hiç yazılmaz); adres alanı yoksa hesabın adresi, metin alanı yoksa hesap adı */
function baglantiOzet(a,hesap){
  var u='',m=[];
  dz(a.alanlar).forEach(function(x){var v=str(x.g.value).trim();if(!v||x.f.type==='secret'||x.f.type==='select')return;
    if(x.f.type==='url'){if(!u)u=adresKisa(v)}else m.push(v.slice(0,60))});
  if(!u)u=adresKisa(hesap.url);if(!m.length&&hesap.name)m.push(str(hesap.name).slice(0,60));
  return [str(a.p.name),u].concat(m).filter(Boolean).join(' · ');
}
function adresKisa(v){v=str(v).trim();if(!v)return '';try{var x=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v)?v:'https://'+v);return (x.host+x.pathname).replace(/\/+$/,'')}catch(e){return v.slice(0,60)}}
function probe(b){
  if(api.bosMu(b))return;not(akis.fnot,'');
  var inp=girdiTopla();if(!inp)return;
  var bitti=api.mesgul(b,L('Kontrol ediliyor…','Checking…')),a=akis;
  cagir('/app/cms/probe','POST',{platform:a.p.id,inputs:inp}).then(function(j){
    bitti();if(akis!==a)return;
    if(j._s===200&&j.ok!==false){a.inputs=inp;a.probe=j;adim2Ciz(j);return}
    if(bolumYok(j)){not(a.fnot,hataMetni('not_ready'),'uyari');return}
    hataNot(a.fnot,j,true);alanIsaretle(a,j.error);
  });
}
/* obux8 A2.4: probe hatası hangi alandansa o alan işaretlenir (aria-invalid + alan altı kısa metin) ve odak oraya gider:
   auth → gizli alan (anahtar/şifre; kullanıcı adı alanı da varsa metin onu da söyler), not_found / ssrf → adres alanı. Formun üstündeki hata kutusu (tam metin) aynen kalır */
function alanIsaretle(a,kod){
  kod=str(kod);var tur=kod==='auth'?'secret':(kod==='not_found'||kod==='ssrf')?'url':'';if(!tur)return null;
  var ka=dz(a.alanlar).some(function(x){return x.f.key==='username'});
  var m=kod==='auth'?(ka?L('Kabul edilmedi. Kullanıcı adını kontrol et, şifreyi yeniden kopyalayıp yapıştır.','Not accepted. Check the username, then copy and paste the password again.'):L('Kabul edilmedi. Yeniden kopyalayıp yapıştır.','Not accepted. Copy and paste it again.')):kod==='ssrf'?L('Herkese açık bir https adresi gir.','Enter a public https address.'):L('Bu adreste site bulunamadı.','No site was found at this address.');
  var ilk=null;dz(a.alanlar).forEach(function(x){if(x.f.type===tur){hataYaz(x.g,x.h,m);ilk=ilk||x.g}});
  if(ilk)ilk.focus();return ilk;
}
function ebeveynler(opts){
  var keys=Object.keys(opts),m={};
  keys.forEach(function(k){
    var ps=dz(opts[k].items).map(function(i){return i.parent}).filter(function(x){return x!=null&&x!==''}).map(String);
    if(!ps.length)return;
    for(var i=0;i<keys.length;i++){var p=keys[i];if(p===k)continue;
      var ids=dz(opts[p].items).map(function(x){return String(x.id)});
      if(ps.every(function(x){return ids.indexOf(x)>=0})){m[k]=p;break}}
  });
  return m;
}
function adim2Ciz(j){
  var a=akis,k=a.adim2;k.textContent='';a.adim='secim';adim1Goster(a,false);
  a.bb.hidden=true;if(a.bb.parentNode)a.bb.parentNode.hidden=true;
  /* obux9 A3.2(a) / G2.6: bağlantı tek satır (kit ck-uyari--ok); Bilgileri değiştir __eylem içinde hayalet düğme.
     obux12: ayrıntı ayrı span'da; ≤ 520 px'te "Bağlantı çalışıyor." ile düğme üst satırda, ayrıntı altta (cms.css; düğme alta inmez) */
  var hesap=j.account||{},hb=el('div','ck-uyari ck-uyari--ok cms-hesap'),hg=el('div','ck-uyari__govde');
  ekle(hg,ekle(el('p','ck-uyari__metin cms-hesap-ozet'),el('strong',null,L('Bağlantı çalışıyor.','Connection works.')),d.createTextNode(' '),el('span','cms-hesap-ayrinti',baglantiOzet(a,hesap))));
  var degis=el('button','btn btn-hafif btn-kucuk',L('Bilgileri değiştir','Change details'),{type:'button'});
  degis.addEventListener('click',function(){a.adim='giris';a.probe=null;adim1Goster(a,true);k.textContent='';k.hidden=true;a.bb.hidden=false;if(a.bb.parentNode)a.bb.parentNode.hidden=false;not(a.fnot,'');adimIsaret(a,1);if(a.alanlar[0])a.alanlar[0].g.focus()});
  ekle(hb,hg,ekle(el('div','ck-uyari__eylem'),degis));k.appendChild(hb);

  var opts=(j.options&&typeof j.options==='object')?j.options:{},keys=Object.keys(opts),ust=ebeveynler(opts),sec={};
  a.secimler=sec;
  if(keys.length){
    /* obux9 G2.3: Kategori gibi seçimler ayrı başlık almaz; "Yazı ayarları" grubunun başında (form bir grup kısalır) */
    var sk=el('div','cms-secimler');
    keys.forEach(function(key){
      var o=opts[key]||{},id=uid('c'),ak=el('div','alan-k'),s=el('select','kutu',null,{id:id}),hh=el('p','alan-hata',null,{id:id+'-hata'});
      s.setAttribute('aria-describedby',hh.id);
      var lb=el('label','etiket',yerel(o,'label')||key,{'for':id});if(!o.required)lb.appendChild(el('span','ince',' '+L('(isteğe bağlı)','(optional)')));
      /* Faz 5 C-2: üst seçim yapılmadan alt seçim kapalı; nedeni alanın altında görünür + aria-describedby */
      var nn=ust[key]?el('p','ipucu',null,{id:id+'-neden'}):null;if(nn)nn.hidden=true;
      ekle(ak,lb,s,nn,hh);sk.appendChild(ak);
      sec[key]={o:o,s:s,h:hh,n:nn,ust:ust[key]||null};
    });
    function doldur(key){
      var c=sec[key],o=c.o,s=c.s,eski=s.value,pv=c.ust?sec[c.ust].s.value:null;
      s.textContent='';
      s.appendChild(el('option',null,o.required?L('Seç…','Choose…'):L('Yok','None'),{value:''}));
      var its=dz(o.items).filter(function(i){return !c.ust||i.parent==null||i.parent===''||String(i.parent)===pv});
      its.forEach(function(i){s.appendChild(el('option',null,str(i.label||i.id),{value:str(i.id)}))});
      if(its.some(function(i){return String(i.id)===eski}))s.value=eski;
      else if(o.required&&its.length===1)s.value=str(its[0].id);
      else s.value='';
      s.disabled=!!(c.ust&&!pv);
      if(c.n){var ka=s.disabled,ua=yerel(sec[c.ust].o,'label')||c.ust;if(ka)c.n.textContent=L('Önce “'+ua+'” seçimini yap.','Choose “'+ua+'” first.');c.n.hidden=!ka;dby(s,c.n.id,ka)}
      keys.forEach(function(k2){if(sec[k2].ust===key)doldur(k2)});
    }
    keys.forEach(function(key){if(!sec[key].ust)doldur(key)});
    keys.forEach(function(key){sec[key].s.addEventListener('change',function(){hataYaz(sec[key].s,sec[key].h,'');keys.forEach(function(k2){if(sec[k2].ust===key)doldur(k2)})})});
  }
  var ab=ayarBlok({},str(hesap.name),{tarz:true});a.ayar=ab;
  ekle(k,ekle(el('div','cms-ayar-k'),el('h4','cms-h4',L('Yazı ayarları','Post settings')),keys.length?sk:null,ab.kok));
  var kb=el('button','btn btn-ink',L('Kaydet ve bağla','Save and connect'),{type:'submit','data-birincil-yedek':''});a.kb=kb;
  /* obux9 A3.1 / G2.2c: "Kaydet ve bağla"nın üstünde canlı özet; G2.2d: ayak dar ekranda yapışkan, düğme tam genişlik (studyo-blog.css) */
  ekle(k,ozetKur(ab),ekle(el('div','eylemler cms-ayak'),kb));
  k.hidden=false;
  /* obux8 A2.2: adım değişince form başlığı odağa alınır, adım satırı 2'yi gösterir; tek duyuru (#cms-durum) */
  adimIsaret(a,2);if(a.h3)a.h3.focus();
  /* obux8 inceleme: dar ekranda kilitli 1. adım alanları ekranı doldurur; 2. adımın ilk denetimi görünmüyorsa o ortaya kayar (odak başlıkta kalır) */
  var ik=k.querySelector('select:not([disabled]),input');
  try{if(ik&&ik.getBoundingClientRect().bottom>(window.innerHeight||d.documentElement.clientHeight))ik.scrollIntoView({block:'center'})}catch(e){}
  duyur(L('Bağlantı çalışıyor. 2. adım: Takvim ve ton.','Connection works. Step 2: Schedule and tone.'));
}
function secimTopla(){
  var ch={},gec=true,ilk=null,sec=akis.secimler||{};
  Object.keys(sec).forEach(function(k){var c=sec[k],v=c.s.value;
    if(c.o.required&&!v){hataYaz(c.s,c.h,L('Birini seç.','Choose one.'));gec=false;ilk=ilk||c.s}
    else{hataYaz(c.s,c.h,'');if(v)ch[k]=v}});
  /* DOĞRULANMALI: isteğe bağlı seçim "Yok" bırakılınca anahtar hiç gönderilmiyor (boş string yerine). */
  if(ilk)ilk.focus();return gec?ch:null;
}
function kaydet(b){
  if(!b||api.bosMu(b))return;not(akis.fnot,'');
  var ch=secimTopla();if(!ch)return;
  var ay=akis.ayar.oku();if(!ay.ok)return;
  var a=akis,bitti=api.mesgul(b,L('Kaydediliyor…','Saving…'));
  cagir('/app/cms/connect','POST',{platform:a.p.id,inputs:a.inputs,choices:ch,settings:ay.settings}).then(function(j){
    bitti();if(akis!==a)return;
    if(j._s===200&&j.site){
      siteKoy(j.site);veri.limits.used=Math.max(veri.limits.used,kullanilan());
      a.inputs=null;formKapat();var yeni=duzen()!==K.duzen;if(yeni)ciz();else{ozetCiz();sitelerCiz();doluCiz()}
      /* obux9 (C:722): sonuç özetle aynı "hazırlanır / gönderilir" ayrımıyla (sunucunun next_run_at'ı) */
      var s=j.site,ns=zamanCoz(s.next_run_at),bm=[str(s.label||sitePlat(s))+' '+L('bağlandı.','is connected.')].concat(ns?ilkYaziSatirlari(ns.getTime(),!!(+s.auto_publish||s.auto_publish===true),Date.now()):[]).join(' ');
      /* inceleme: sayfa baştan çizildiyse K.not yeni eklenmiş canlı bölgedir (aynı anda eklenip doldurulan bölge çoğu okuyucuda okunmaz); duyuru kalıcı #cms-durum'dan */
      not(K.not,bm,'ok');if(yeni)duyur(bm);
      odakSite(s.id);return;
    }
    if(bolumYok(j)){not(a.fnot,hataMetni('not_ready'),'uyari');return}
    hataNot(a.fnot,j,true);
  });
}
/* OAuth dönüşü bu sayfaya: worker izin listesi /blog-otomatik, /en/blog-autopilot, /hesap/baglantilar, /en/hesap/connections */
function donusYolu(){var p=str(location.pathname).replace(/\.html$/,'').replace(/\/+$/,'');return p||'/'}
function oauthBasla(b){
  if(api.bosMu(b))return;not(akis.fnot,'');
  var inp=girdiTopla();if(!inp)return;
  var ay=akis.ayar.oku();if(!ay.ok)return;
  var a=akis,bitti=api.mesgul(b,L('Yönlendiriliyor…','Redirecting…'));
  cagir('/app/cmsoauth/start','POST',{platform:a.p.id,inputs:inp,settings:ay.settings,back:donusYolu()}).then(function(j){
    if(j._s===200&&j.url){
      var u=str(j.url);
      if(/^https:\/\//i.test(u)){if(ORNEK){bitti();not(a.fnot,L('Örnek modda yönlendirme yapılmaz.','No redirect in sample mode.'),'uyari');return}location.assign(u);return}
      bitti();not(a.fnot,hataMetni('server'),'hata');return;
    }
    bitti();if(akis!==a)return;
    if(bolumYok(j)){not(a.fnot,hataMetni('not_ready'),'uyari');return}
    hataNot(a.fnot,j);
  });
}

/* ---- bağlı siteler ---- */
function odakSite(id){var k=K.siteler.querySelector('[data-site="'+String(id).replace(/"/g,'')+'"] .bag-ad');if(k)k.focus()}
/* ayraç kendi öğesiyle birlikte alt satıra iner ve satır başında css ile kırpılır: sarınca satır sonunda ya da başında tek "·" kalmaz */
function noktali(m){
  var p=el('p','ince to-nk');
  m.split(' · ').forEach(function(x,i){if(i)p.appendChild(d.createTextNode(' '));p.appendChild(ekle(el('span','to-nk-o'),i?el('span','to-nk-a','· '):null,el('span',null,x)))});
  return p;
}
function plan(s){
  var gs=gunDizi(s.days).map(function(n){return L(GUNLER[n-1][1],GUNLER[n-1][2])}).join(', ');
  var h=(s.hour!=null&&s.hour!=='')?iki(+s.hour)+':00':'';
  var n=+s.per_week||1;if(n===7)gs='';
  var p=[(n===7?L('Günde 1','Daily'):EN?n+' a week':'Haftada '+n),gs,h,etiketBul(DIL,s.lang),etiketBul(UZUNLUK,s.length||'medium'),etiketBul(TON,s.tone||'samimi')].filter(Boolean);
  return p.join(' · ');
}
function sitelerCiz(){return koru(K.siteler,sitelerCiz0)}
function sitelerCiz0(){
  var k=K.siteler;k.textContent='';
  var liste=veri.sites.slice().sort(function(a,b){return (a.state==='kaldirildi')-(b.state==='kaldirildi')});
  K.sitelerB.hidden=!liste.length;k.hidden=!liste.length;
  liste.forEach(function(s){k.appendChild(siteKart(s))});
  toastSuz();
  siraTazele();
  bantCiz();
}
/* yaz düğmesinin pasif nedeni ya da sonucu düğmenin altında da görünür (kart dar ekranda sayfanın aşağısında). Yalnız görsel tekrar:
   nedeni aria-describedby, sonucu duyuru zaten okur. Karttaki not silinince ya da değişince kalkar */
var yazSonuc=null;
function yazNotu(id,m,tur,bag){yazSonuc={id:String(id),m:m};kartNotu(id,m,tur,bag)}
/* nottaki bağlantı düz metne dönüşmesin: kartta tıklanır, burada yalnız cümle */
function notCumlesi(n){return [].slice.call(n.childNodes).filter(function(c){return c.nodeName!=='A'}).map(function(c){return str(c.textContent)}).join('').trim()}
function bantNotu(){
  var b=K.bant,y=b&&b.querySelector?b.querySelector('[data-eylem="yaz"]'):null,e=b&&b.querySelector?b.querySelector('.to-bant-not'):null,m='';
  if(e&&e.parentNode)e.parentNode.removeChild(e);
  if(!y)return;
  if(y.getAttribute('aria-disabled')==='true'){var n=d.getElementById(str(y.getAttribute('aria-describedby')).split(' ').pop());m=n?notCumlesi(n):''}
  else if(yazSonuc){var k=kartNot[yazSonuc.id];if(k&&k.m===yazSonuc.m)m=k.m}
  if(m)b.appendChild(el('p','ince to-bant-not',m,{'aria-hidden':'true'}));
}
/* tek etkin site varsa kartındaki "Şimdi bir yazı yaz" düğmesi panelin sabit bandına taşınır (aynı düğüm, aynı dinleyici); iki etkin sitede
   hangi siteye yazılacağı kartta kalır. kismi: yalnız bir kart yeniden çizildi; kartta yeni düğme yoksa banttaki durur */
function bantCiz(kismi){
  var b=K.bant;if(!b||!K.siteler.querySelectorAll)return;
  var l=K.siteler.querySelectorAll('[data-eylem="yaz"]'),o=icinde(b);
  if(kismi&&!l.length&&!cokEtkin()&&veri.sites.some(function(s){return s.state==='aktif'}))return;
  b.textContent='';
  if(l.length===1&&!cokEtkin()){b.appendChild(l[0]);if(o)l[0].focus()}
  b.hidden=!b.childNodes.length;bantNotu();
}

/* ---- sıradaki yazılar (İstanbul = UTC+3, yaz saati yok) ----
   planSlotlari: next_run_at'tan başlayıp gün/saat planına göre sonraki planlı zamanlar (ms). */
var IST_MS=3*36e5;
function planSlotlari(s,adet){
  var t0=zamanCoz(s.next_run_at);if(!t0)return [];
  var gunler=+s.per_week===7?[1,2,3,4,5,6,7]:gunDizi(s.days);
  var saat=(s.hour!=null&&s.hour!==''&&+s.hour>=0&&+s.hour<=23)?Math.floor(+s.hour):null;
  var out=[t0.getTime()];
  if(!gunler.length||saat==null)return out;
  var y=new Date(t0.getTime()+IST_MS),yil=y.getUTCFullYear(),ay=y.getUTCMonth(),gun=y.getUTCDate();
  for(var i=0;i<7*adet+7&&out.length<adet;i++){
    var iso=(new Date(Date.UTC(yil,ay,gun+i)).getUTCDay()+6)%7+1;
    if(gunler.indexOf(iso)<0)continue;
    var an=Date.UTC(yil,ay,gun+i,saat)-IST_MS;
    if(an>out[0])out.push(an);
  }
  return out;
}
/* obux4 A4.1 / E1.4 / G3.1 (O9 tek kaynak): cron yazıyı slotundan ~24 saat önce sıraya alınca next_run_at bir sonraki slota geçer
   (W schedule: next = nextRunAt(…, max(slot, now))). Bu yüzden sitenin hazırlanan ('uretiliyor') ya da hazır ('hazir') yazısı
   next_run_at'tan önce gidebilir. slotlar = bu yazıların publish_at'ı (siraListe ile aynı süzgeç) ∪ planlı slotlar; tekrarsız
   (yazının slot'u ya da publish_at'ı planlı slotla aynıysa yazı kalır), zamana göre sıralı, en çok adet. Saf: yalnız argümanlar.
   Öğe: {t (ms), p (yazı ya da null = planlı)}. siradaki(s) = ilk öğe = en erken publish_at ile next_run_at'ın küçüğü. */
function slotlar(s,adet,posts){
  if(!s)return [];
  var out=[],gor={};
  dz(posts).forEach(function(p){
    if(!p||String(p.cms_site_id)!==String(s.id)||(p.state!=='hazir'&&p.state!=='uretiliyor'))return;
    var t=zamanCoz(p.publish_at);if(!t)return;
    out.push({t:t.getTime(),p:p});gor[t.getTime()]=1;
    var sl=zamanCoz(p.slot);if(sl)gor[sl.getTime()]=1;
  });
  planSlotlari(s,adet).forEach(function(t){if(!gor[t]){gor[t]=1;out.push({t:t,p:null})}});
  out.sort(function(a,b){return a.t-b.t||(a.p?0:1)-(b.p?0:1)||(a.p&&b.p?(+a.p.id||0)-(+b.p.id||0):0)});
  return out.slice(0,adet);
}
function siradaki(s,posts){return slotlar(s,1,posts===undefined?veri.posts:posts)[0]||null}
/* çip ve kart satırı: zaman + durum (yazıda gorunenDurum'un rozet adı; planlı slotta "Planlı"). Saati geçmiş öğe "birkaç dakika içinde" */
function siraDurum(o,s){return o.p?gorunenDurum(o.p,s).ad:L('Planlı','Scheduled')}
function siraMetni(o,s,kart){
  var gec=o.t<=Date.now(),z=gec?L('birkaç dakika içinde','within a few minutes'):ist(o.t)+(kart?' '+L('(İstanbul)','(Istanbul)'):'');
  if(gec&&!kart)z=z.charAt(0).toLocaleUpperCase(EN?'en':'tr')+z.slice(1);
  return z+' · '+siraDurum(o,s);
}
/* ---- obux6 O7: Sıradaki yazılar (EN Up next) — çip şeridi ile Yaklaşan listesi tek listede ----
   siraListe: elle istenip publish_at'ı null olan yazı önce; kalanı (gerçek yazılar + etkin sitelerin planlı boş slotları) zaman sırasında.
   tas2-ek: eskiden bütün gerçek yazılar slotlardan önce yazılırdı; ertelenen yazı yarınki planlı günün üstünde kalıp sahneyle çelişiyordu.
   Yer önce gerçek yazılarındır (adet dolarsa slot düşer, yazı düşmez); tekrarsızlık slotlar() ile aynı (yazının slot'u ya da publish_at'ı
   planlı slotu siler). En çok adet öğe; kilitte planlı slot yok (yeni yazı hazırlanmaz). Saf: yalnız argümanlar. Öğe {p, t} (yazı; t null olabilir) ya da {p:null, t, s}. */
var SIRA_MAX=5;
function siraListe(sites,posts,adet,kilit){
  var yazilar=dz(posts).filter(function(p){return p&&(p.state==='hazir'||p.state==='uretiliyor')}).map(function(p){var t=zamanCoz(p.publish_at);return {p:p,t:t?t.getTime():null}});
  yazilar.sort(function(a,b){return (a.t==null?0:1)-(b.t==null?0:1)||(a.t||0)-(b.t||0)||(+a.p.id||0)-(+b.p.id||0)});
  var bos=[];
  if(!kilit)dz(sites).forEach(function(s){if(s&&s.state==='aktif')slotlar(s,adet,posts).forEach(function(o){if(!o.p)bos.push({p:null,t:o.t,s:s})})});
  bos.sort(function(a,b){return a.t-b.t||(+a.s.id||0)-(+b.s.id||0)});
  var l=yazilar.concat(bos).slice(0,adet),yer=l.slice();
  return l.sort(function(a,b){return (a.t==null?0:1)-(b.t==null?0:1)||(a.t||0)-(b.t||0)||yer.indexOf(a)-yer.indexOf(b)});
}
/* birden çok site varsa satırda site adı da yazılır; tek sitede her satırda aynı ad gürültüdür */
function cokSite(){return veri.sites.length>1}
function cokEtkin(){return veri.sites.filter(function(s){return s&&s.state==='aktif'}).length>1}
function siteEk(s,m){return s&&cokSite()?(m?m+' · ':'')+str(s.label||sitePlat(s)):m}
/* planlı slot satırının başlığı: zaman (İstanbul); saati geçmişse cron birkaç dakika içinde hazırlar */
function slotBaslik(t){
  if(t<=Date.now())return L('Birkaç dakika içinde','Within a few minutes');
  var fark=Math.round((istGun(t)-istGun(Date.now()))/864e5),y=new Date(t+IST_MS),saat=iki(y.getUTCHours())+':'+iki(y.getUTCMinutes());
  if(fark===0)return L('Bugün saat '+saat,'Today at '+saat);
  if(fark===1)return L('Yarın saat '+saat,'Tomorrow at '+saat);
  return ist(t);
}
/* liste ve sahne hep birlikte çizilir: biri eski yazıyı gösterirken öteki yenisini göstermez */
function siraCiz(){var r=koru(K.sira,siraCiz0);sahneCiz();return r}
function yuvaAcik(){var x=K.yuva&&K.yuva._li;return !!(x&&x._panel&&!x._panel.hidden&&x._panel.parentNode===K.yuva)}
function yuvaBosalt(){var y=K.yuva;if(!y)return;y.textContent='';y.removeAttribute('data-ne');y._li=null}
/* yoklama ve öteki yeniden çizimler: açık panel ya da odak listedeyse liste çizilmez (girilenler kaybolmaz); kota satırı yine güncellenir */
function siraTazele(){
  var k=K.sira;if(!k||!k.isConnected)return;
  if(icinde(k)||k.querySelector('.cms-yakin-panel:not([hidden])')||yuvaAcik()){kotaCiz(k);return}
  siraCiz();
}
/* obux4 E1.5: "Şimdi bir yazı yaz" pasifken nedeni bu uyarı (aria-describedby KOTA_NEDEN; koşul kotaBitti ile aynı); sayfada tek kota cümlesi.
   Liste açık panel yüzünden yeniden çizilmese de güncel kalır (aria-describedby boşa düşmez) */
function kotaCiz(k){
  var q=veri.quota,x=null,gerek=false;
  for(var i=0;i<k.childNodes.length;i++)if(k.childNodes[i].getAttribute&&k.childNodes[i].getAttribute('id')===KOTA_NEDEN)x=k.childNodes[i];
  if(q.lb_limit>0&&lbKalan(q)===0){gerek=!kilitli()&&veri.sites.some(function(s){return s.state==='aktif'})}
  if(!gerek){if(x&&x.parentNode)x.parentNode.removeChild(x);return}
  if(x)return;
  var u=el('p','bildirim bildirim-uyari',null,{id:KOTA_NEDEN});u.textContent=hataMetni('quota')+' ';u.appendChild(el('a','bag',L('Planları gör','See plans'),{href:PLANLAR}));
  k.insertBefore(u,k.firstChild);
}
function siraCiz0(){
  var k=K.sira;if(!k)return;k.textContent='';yuvaBosalt();
  kotaCiz(k);
  var l=siraListe(veri.sites,veri.posts,SIRA_MAX,kilitli());
  /* inceleme: plan kilidinde liste yalnız bekleyen yazı varken görünür; son yazı çıkınca başlık ve "devam ettir" ipucu kalmaz */
  var gizle=!l.length&&kilitli();k.hidden=gizle;if(K.siraB)K.siraB.hidden=gizle;if(gizle)return;
  if(!l.length){
    if(veri.sites.some(function(s){return s.state==='aktif'})){k.appendChild(el('p','ince',L('Sonraki yazı zamanı hesaplanıyor.','Next post time is being scheduled.')));return}
    /* obux3 N4: hatalı (bağlantısı bozuk) sitede "devam ettir" önerilmez; devam ettirmek bozuk anahtarla hak yakar */
    var hatali=veri.sites.some(function(s){return s.state==='hata'}),durmus=veri.sites.some(function(s){return s.state==='duraklatildi'});
    /* inceleme: hatalı ve duraklatılmış site birlikteyse iki kısa cümle; duraklatılmış siteyi devam ettirme ipucu kaybolmaz */
    k.appendChild(el('p','ince',hatali?L('Bağlantıda sorun var; düzelince sıradaki yazılar burada görünür.','There’s a problem with the connection; once it’s fixed, upcoming posts appear here.')
      +(durmus?' '+L('Duraklatılmış siteni devam ettirirsen onun yazıları da burada görünür.','If you resume your paused site, its posts appear here too.'):'')
      :veri.sites.some(function(s){return s.state!=='kaldirildi'})?L('Etkin site yok. Duraklatılmış bir siteyi devam ettirince sıradaki yazılar burada görünür.','No active sites. Resume a paused site to see upcoming posts here.'):L('Site bağladığında sıradaki yazıların tarihi ve saati burada görünür.','Once you connect a site, the dates and times of upcoming posts appear here.')));
    return;
  }
  /* açıklama tek satır, 13 px ("bir gün önce hazırlanır" planlı satırda; önizle / düzenle / ertele / atla satırdaki düğmelerden belli) */
  k.appendChild(el('p','ince cms-liste-acik',L('Saatler İstanbul saati; hazır olan yazı için e-posta gelir.','Times are Istanbul time; you get an email when a post is ready.')));
  var ul=el('ul','rows cms-yazi-liste');
  l.forEach(function(o){ul.appendChild(o.p?siraOge(o.p):siraSlot(o))});
  k.appendChild(ul);kitBaslat(ul);baslikKirpSonra();
}
function kitBaslat(k){var C=window.ck;if(C&&typeof C.baslat==='function'){try{C.baslat(k)}catch(e){}}}
/* planlı boş slot: soluk, eylemsiz; "hazırlanır" = slot − 24 saat (O9) */
function siraSlot(o){
  var li=el('li','rw cms-yazi cms-sira-slot'),b=el('div','rw-b'),yakin=o.t-864e5<=Date.now();
  ekle(b,el('span','rw-t cms-yazi-ad',slotBaslik(o.t)),el('p','rw-m',siteEk(o.s,yakin?L('Planlandı · yakında hazırlanır','Scheduled · prepared soon'):L('Planlandı · bir gün önce hazırlanır','Scheduled · prepared a day before'))));
  li.appendChild(b);return li;
}
/* obux5 A5.3 / G5.3 (O4 tablosu): sitenin durumundan kart üstündeki uyarı ve tek birincil. G5.1 ton: elle duraklatma nötr (ck-uyari),
   plan düşmesi ve e-posta uyarı, bağlantı hatası hata tonunda. Dönüş null (etkin ve sorunsuz site, kaldırılmış site) ya da
   {kod, ton ('' | 'uyari' | 'hata'), baslik, metin, bag ([ad, href] metnin sonunda), eylem ('devam' | 'tekrar' | 'ayar' | 'hesap' | null), ipucu}.
   Plan kilidindeki kart bu tabloyu kullanmaz (siteKart, kilit dalı). Hak ve plan cümleleri değişmez (B3). */
function siteSorun(s){
  var st=str(s&&s.state),le=str(s&&s.last_error);
  if(st==='hata')return {kod:'hata',ton:'hata',baslik:L('Siteye gönderilemiyor','We can’t send to your site'),metin:kaynakMetni(s.last_error),eylem:'tekrar',
    /* A5.1 / E1.1 ara çözümü (B1 kararı bekliyor): bağlı sitenin anahtarını yenileyen uç yok */
    ipucu:SITE_FATAL[le]?L('Anahtar değiştiyse siteyi kaldırıp yeni anahtarla bağlaman gerekir.','If the key changed, you’ll need to remove the site and connect it again with the new key.'):''};
  if(st==='duraklatildi'){
    if(le==='email_unverified')return {kod:'eposta',ton:'uyari',baslik:L('E-posta adresin doğrulanmadı','Your email isn’t verified'),metin:kaynakMetni(s.last_error),eylem:'hesap'};
    if(le==='plan_frequency'){
      /* sıklık plana indirildiyse (ayarlar kaydedildi) sıradaki adım devam ettirmek */
      if((+s.per_week||1)<=siklikMax())return {kod:'plan-hazir',ton:'',baslik:L('Sıklık artık planına uygun','The frequency now fits your plan'),metin:L('Yeni yazılar için siteyi devam ettir.','Resume the site to get new posts.'),eylem:'devam',devamAd:L('Şimdi devam ettir','Resume now')};
      return {kod:'plan',ton:'uyari',baslik:L('Sıklığı düşürüp devam ettir','Lower the frequency to resume'),metin:planDustuMetni(),bag:[L('Planları gör','See plans'),PLANLAR],eylem:'ayar'};
    }
    if(le==='plan_required')return {kod:'plan-acildi',ton:'',baslik:L('Devam ettirmeye hazır','Ready to resume'),metin:L(PLAN_ACILDI_SITE[0],PLAN_ACILDI_SITE[1]),eylem:'devam'};
    return {kod:'duraklatildi',ton:'',baslik:L('Duraklatıldı: yeni yazı hazırlanmaz.','Paused: no new posts are prepared.'),metin:L('Hazır yazılar bekler; devam ettirince saati geçenler sıradaki boş güne kayar.','Ready posts wait; when you resume, any whose time has passed move to the next free day.'),eylem:'devam'};
  }
  if(st==='aktif'&&le&&le!=='plan_required')return {kod:'aktif-not',ton:'uyari',baslik:'',metin:kaynakMetni(s.last_error),eylem:null};
  return null;
}
/* kit uyarı kutusu (ck-uyari: __govde içinde başlık + metin + ipucu, __eylem kardeş; dar ekranda eylem alta iner, studyo-blog.css).
   obux7 EK: canlı bölge değil (kart başına role=status sayfayı 4+ canlı bölgeye çıkarıyordu); durum değişikliği kart notuyla duyur'dan okunur */
function uyariKutu(o){
  var u=el('div','ck-uyari'+(o.ton?' ck-uyari--'+o.ton:'')+' cms-durum-k'),g=el('div','ck-uyari__govde');
  if(o.baslik)g.appendChild(el('p','ck-uyari__baslik',o.baslik));
  var m=el('p','ck-uyari__metin',o.metin,{id:uid('du')});
  if(o.bag){m.appendChild(d.createTextNode(' '));m.appendChild(el('a','bag',o.bag[0],{href:o.bag[1]}))}
  g.appendChild(m);
  if(o.ipucu)g.appendChild(el('p','ipucu',o.ipucu));
  u.appendChild(g);u._metin=m;
  return u;
}
/* obux5 G3.4 / G3.5: kart eylem satırında "Diğer" menüsü (kit ck-acilir + data-ck-acilir-liste: klavyeyle açılınca odak ilk öğede,
   oklar gezer, Esc kapatır ve odağı tetikleyiciye verir). Durumun birincili menüye girmez (O4). l = [{x, eylem, tehlike, fn(tetik)}];
   tehlikeli öğe ayraçtan sonra. Öğe kit menü öğesi (SMC .btn değil). Menü öğesi odağı önce tetikleyiciye verir (panel kapanınca odak düşmez).
   Kit yüklenmediyse (ck.baslat yok) aynı düğme paneli kendisi açıp kapatır.
   obux6 O8: yazı satırları da kullanır: o = {ad (tetikleyicinin tam aria-label'ı), anahtar (data-odak-anahtar)}; öğe href taşırsa bağlantı (kit kapatır) */
function digerMenu(s,l,o){
  o=o||{};
  var k=el('div','ck-acilir cms-diger'),pid=uid('dg'),etiket=o.ad||L('Diğer eylemler: ','More actions: ')+str(s.label||sitePlat(s));
  var b=el('button','btn btn-cizgi btn-kucuk cms-diger-ac',L('Diğer','More'),{type:'button','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false','aria-label':etiket,'data-eylem':'diger'});
  if(o.anahtar)b.setAttribute('data-odak-anahtar',o.anahtar);
  var p=el('div','ck-acilir__panel',null,{id:pid,hidden:''}),ul=null;
  l.forEach(function(a){
    if(a.tehlike||!ul){if(ul)p.appendChild(el('hr','ck-acilir__ayrac'));ul=el('ul','ck-acilir__liste');p.appendChild(ul)}
    var og=a.href?el('a','ck-acilir__oge',a.x,{href:a.href,'data-menu':a.eylem}):el('button','ck-acilir__oge'+(a.tehlike?' ck-acilir__oge--tehlike':''),a.x,{type:'button','data-menu':a.eylem});
    if(!a.href)og.addEventListener('click',function(){if(b.isConnected)b.focus();a.fn(b)});
    var li=el('li');li.appendChild(og);ul.appendChild(li);
  });
  ekle(k,b,p);
  var C=window.ck;
  if(!(C&&typeof C.baslat==='function'))b.addEventListener('click',function(){var ac=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',ac?'true':'false');p.hidden=!ac});
  return k;
}
function siteKart(s){
  var kart=el('article','sheet bag-kart cms-site',null,{'data-site':String(s.id)});
  var adk=el('div','bag-ad-k');
  ekle(adk,el('h3','bag-ad',str(s.label||sitePlat(s)),{tabindex:'-1'}),el('span','ince cms-pl-et',sitePlat(s)));
  kart.appendChild(ekle(el('div','bag-bas'),adk,rozetEl(gorunenDurum(null,s))));
  var bu=guvenliUrl(s.base_url);
  if(bu)kart.appendChild(ekle(el('p','cms-url'),disBag(bu,bu.replace(/^https?:\/\//i,'').replace(/\/$/,''))));
  else if(s.base_url)kart.appendChild(el('p','ince cms-url',str(s.base_url)));
  if(s.state==='kaldirildi'){kart.appendChild(el('p','ince',L('Bağlantı kaldırıldı; anahtar silindi. Eski yazıların Gönderilenler listesinde kalır.','Connection removed; the key was deleted. Earlier posts stay under Sent posts.')));return kart}
  if(s.hint)kart.appendChild(el('p','ince',L('Anahtar: ','Key: ')+'••••'+str(s.hint)));
  var kl=kilitli(),sr0=kl?null:siteSorun(s),uk=null,birincil=null;
  if(kl){
    /* kilit: etkin site → yakında duraklar; plan nedeniyle duraklatılmış → yükselt + devam ettir; öteki (elle duraklatılmış/hata) → kısa not, hata metni korunur */
    var pm=s.state==='aktif'?PLAN_KILIT_AKTIF:(s.last_error==='plan_required'?PLAN_KILIT_SITE:PLAN_KILIT_NOT);
    /* Faz 11 C3: kilitte sayfanın tek yükseltme çağrısı üstteki kilitKutu; kartta ikinci "Planları gör" bağlantısı yok. G5.1: kit uyarı kutusu, metin aynen */
    kart.appendChild(uyariKutu({ton:'uyari',metin:L(pm[0],pm[1])}));
    if(s.state==='hata'&&s.last_error&&s.last_error!=='plan_required')kart.appendChild(uyariKutu({ton:'hata',metin:kaynakMetni(s.last_error)}));
  }else if(sr0){
    uk=uyariKutu(sr0);kart.appendChild(uk);
  }
  /* obux4 A4.1 (O9): "Sonraki yazı" çiplerle aynı kaynaktan (siradaki); hazırlanan ya da hazır yazı next_run_at'tan önce gelir */
  /* obux12 (obux7 #12): sıradaki zamanın ana yeri durum şeridi (Sıradaki); listede her yazı kendi satırında. Kart satırı yalnız birden çok etkin
     sitede kalır (şerit yalnız en erkenini gösterir, öteki sitenin sıradakini kart söyler); tek etkin sitede şeridin tekrarıydı, kalktı */
  if(!kl&&s.state==='aktif'&&cokEtkin()){var sr=siradaki(s);kart.appendChild(el('p','bag-kim',sr?L('Sonraki yazı: ','Next post: ')+siraMetni(sr,s,true):L('Sonraki yazı zamanı hesaplanıyor.','Next post time is being scheduled.')))}
  kart.appendChild(noktali(plan(s)));
  var duz=el('form','cms-duzen',null,{hidden:'',novalidate:''}),acanlar=[];
  /* obux5 A4.5: kart düzeyindeki "Yazıları doğrudan yayınla" kutusu kalktı; salt okunur satır, "Değiştir" ayar formunu açar (tercih yalnız formda) */
  if(!kl){
    var yp=el('p','ince cms-yayin');
    yp.appendChild(d.createTextNode(L('Yayın biçimi: ','Publishing: ')+((+s.auto_publish||s.auto_publish===true)?L('Doğrudan yayınlanır','Published directly'):L('Taslak olarak gider','Sent as a draft'))+' · '));
    var yd=el('button','bag cms-yayin-degis',L('Değiştir','Change'),{type:'button','aria-expanded':'false','aria-label':L('Yayın biçimini değiştir','Change publishing')});
    /* e-posta doğrulanmadan ayar kaydı 403 alır: "Değiştir" de pasif, neden uyarının metni (Ayarları düzenle ile aynı) */
    if(sr0&&sr0.kod==='eposta'){yd.setAttribute('aria-disabled','true');dby(yd,uk._metin.getAttribute('id'),true)}
    yp.appendChild(yd);kart.appendChild(yp);acanlar.push(yd);
  }
  /* durumun birincili uyarının __eylem'inde (tek birincil; data-birincil panel.js'te amber) */
  /* inceleme (obux7 ölçütü: ilk ekranda birincil ≤ 1): birden çok sorunlu kartta yalnız en öncelikli kartın eylemi birincil (oncelikliSorun) */
  if(uk&&sr0.eylem){
    var ue=el('div','ck-uyari__eylem'),bas=oncelikliSorun().ss===s,bk=bas?'btn btn-ana btn-kucuk':'btn btn-cizgi btn-kucuk',bo=function(o){if(bas)o['data-birincil']='';return o};
    if(sr0.eylem==='hesap')birincil=el('a',bk,L('Ayarlar sayfasına git','Go to Settings'),bo({href:HESAP,'data-eylem':'hesap'}));
    else if(sr0.eylem==='ayar'){birincil=el('button',bk,L('Ayarları düzenle','Edit settings'),bo({type:'button','aria-expanded':'false','data-eylem':'ayar'}));acanlar.push(birincil)}
    else{var rb=birincil=el('button',bk,sr0.eylem==='tekrar'?L('Yeniden dene','Try again'):(sr0.devamAd||L('Devam ettir','Resume')),bo({type:'button','data-eylem':'devam'}));
      rb.addEventListener('click',function(){durum(s,'resume',rb)})}
    ue.appendChild(birincil);uk.appendChild(ue);kart._durumB=birincil;
  }

  var ey=el('div','eylemler'),db=null,yn=null,menu=[];
  if(!kl&&s.state==='aktif'){
    /* obux5 A4.4: hak harcayan elle yazı ikincil ve önce onay (odak Vazgeç'te). Onay metninde hak cümlesi yok (B3) */
    var yb=el('button','btn btn-cizgi btn-kucuk',L('Şimdi bir yazı yaz','Write a post now'),{type:'button','data-eylem':'yaz','aria-haspopup':'dialog'});
    /* obux4 E1.5 / E5.2: hak yoksa düğme odaklanabilir pasif (aria-disabled); neden aria-describedby ile okunur, tık istek atmaz */
    yn=yazNeden(s);
    if(yn){yb.setAttribute('aria-disabled','true');if(yn.kod==='daily_limit')yn.id=uid('elle');dby(yb,yn.id,true)}
    yb.addEventListener('click',function(){if(yb.getAttribute('aria-disabled')==='true'||api.bosMu(yb))return;yazOnay(s,yb)});ey.appendChild(yb)}
  /* E1.3 / A5.2: e-posta doğrulanmadan devam ettirme sunucuda 403 alır; düğme açık kalır (doğruladıktan sonraki tek yol), adı sırayı söyler */
  if(sr0&&sr0.kod==='eposta'){var eb=el('button','btn btn-cizgi btn-kucuk',L('Doğruladım, devam ettir','I’ve verified, resume'),{type:'button','data-eylem':'devam'});
    eb.addEventListener('click',function(){durum(s,'resume',eb)});ey.appendChild(eb)}
  if(!kl&&!(sr0&&sr0.eylem==='ayar')){db=el('button','btn btn-cizgi btn-kucuk',L('Ayarları düzenle','Edit settings'),{type:'button','aria-expanded':'false','data-eylem':'ayar'});
    /* e-posta doğrulanmadan ayar kaydı 403 alır (sunucu CMS_FREE dışı): pasif, neden uyarının metni */
    if(sr0&&sr0.kod==='eposta'){db.setAttribute('aria-disabled','true');dby(db,uk._metin.getAttribute('id'),true)}
    ey.appendChild(db);acanlar.push(db)}
  if(kl&&(s.state==='aktif'||s.state==='hata')){var pb=el('button','btn btn-cizgi btn-kucuk',L('Duraklat','Pause'),{type:'button','data-eylem':'duraklat'});pb.addEventListener('click',function(){durum(s,'pause',pb)});ey.appendChild(pb)}
  menu.push({x:L('Durumu yenile','Refresh status'),eylem:'tazele',fn:function(b){tazeleTik(s,b)}});
  if(!kl&&s.state==='aktif')menu.push({x:L('Duraklat','Pause'),eylem:'duraklat',fn:function(b){durum(s,'pause',b)}});
  menu.push({x:L('Kaldır','Remove'),eylem:'kaldir',tehlike:true,fn:function(b){kaldirAc(s,b)}});
  ey.appendChild(digerMenu(s,menu));
  kart.appendChild(ey);
  /* günlük elle yazı nedeni kartta (site başına); kota nedeni sayfada tek yerde, Sıradaki yazılar'daki uyarıda (KOTA_NEDEN) */
  if(yn&&yn.kod==='daily_limit'){kart.appendChild(el('p','ipucu',hataMetni('daily_limit'),{id:yn.id}));elleZamanla(s.id,yn.bitis)}

  /* obux7 EK: kart notu canlı bölge değil; kartNotu duyur ile okutur (sayfada ≤ 3 canlı bölge) */
  var sn=el('div','bildirim');kart.appendChild(sn);
  var kn=kartNot[String(s.id)];
  if(kn&&Date.now()-kn.t<NOT_OMUR)not(sn,kn.m,kn.tur,kn.bag);else if(kn)delete kartNot[String(s.id)];
  kart.appendChild(duz);
  /* ayar formu: "Ayarları düzenle", durum birincili (plan düştü) ve "Değiştir" aynı formu açar; açanların hepsi aria-expanded taşır.
     Form açıkken durumun birincili data-birincil bırakır, formun "Ayarları kaydet"i alır (btn-ink panel.js'te yalnız data-birincil-yedek ile aday):
     sayfanın tek amber'i kayıt düğmesi olur (O4) */
  function acik(v){acanlar.forEach(function(x){x.setAttribute('aria-expanded',v?'true':'false')});birincilEsitle(kart)}
  function kapat(don){duz.hidden=true;duz.textContent='';acik(false);if(don&&don.isConnected)don.focus()}
  function ac(tetik){
    if(!duz.hidden){kapat(null);return}
    duz.textContent='';var ab=ayarBlok(s,'');
    var kay=el('button','btn btn-ink btn-kucuk',L('Ayarları kaydet','Save settings'),{type:'submit','data-birincil':'','data-birincil-yedek':''}),vz=el('button','btn btn-cizgi btn-kucuk',L('Vazgeç','Cancel'),{type:'button'});
    vz.addEventListener('click',function(){kapat(tetik)});
    ekle(duz,el('h4','cms-h4',L('Yazı ayarları','Post settings'),{tabindex:'-1'}),ab.kok,ekle(el('div','eylemler'),kay,vz));
    duz.onsubmit=function(e){e.preventDefault();ayarKaydet(s,ab,kay)};
    /* "Değiştir" (yayın biçimi) açtıysa odak doğrudan "Yazıları doğrudan yayınla" kutusunda; öteki açanlarda form başlığında */
    duz.hidden=false;acik(true);if(tetik===yd&&ab.oi)ab.oi.focus();else duz.querySelector('h4').focus();
    /* Faz 6: Esc, Vazgeç yolunu izler (gizle, boşalt, odak formu açan düğmeye) */
    var O=window.ckOdak;if(O&&O.aciklik)O.aciklik(tetik,duz,{kapat:function(){if(vz.isConnected)vz.click()}});
  }
  acanlar.forEach(function(x){x.addEventListener('click',function(){if(x.getAttribute('aria-disabled')==='true')return;ac(x)})});
  duz.addEventListener('keydown',function(e){if(e.key!=='Escape'||e.defaultPrevented||duz.hidden||(window.ckOdak&&window.ckOdak.aciklik))return;var v=duz.querySelector('.eylemler .btn-cizgi[type=button]');if(v){e.preventDefault();v.click()}});
  kart._not=sn;kart._duz=duz;
  var C=window.ck;if(C&&typeof C.baslat==='function'){try{C.baslat(kart)}catch(e){}}
  return kart;
}
/* obux5 A4.5: taslaktan doğrudan yayına geçiş yalnız onayla kaydedilir (kit onayı, odak Vazgeç'te; kit yoksa formun içinde satır içi onay) */
/* hesap-3: yalnız kullanıcının değiştirdiği alanlar gider; bayat sekme başka ekranda değişen ayarı (ör. kapatılmış doğrudan yayını) geri
   yazmaz, sunucu eksik alanları olduğu gibi bırakır. Sıklık ile günler birlikte gider; form planın izin verdiği sıklığa indirdiyse de gider */
function degisenAyar(s,ilk,son){
  var ayni=function(a,b){return JSON.stringify(a)===JSON.stringify(b)},o={};
  Object.keys(son).forEach(function(k){if(k!=='per_week'&&k!=='days'&&!ayni(ilk[k],son[k]))o[k]=son[k]});
  if(!ayni([ilk.per_week,ilk.days],[son.per_week,son.days])||!ayni([+s.per_week,gunDizi(s.days)],[son.per_week,son.days])){o.per_week=son.per_week;o.days=son.days}
  return o;
}
function ayarKaydet(s,ab,b){
  if(api.bosMu(b))return;var ay=ab.oku();if(!ay.ok)return;
  if(ab.acilis)ay={ok:true,settings:degisenAyar(s,ab.acilis,ay.settings)};
  var eski=!!(+s.auto_publish||s.auto_publish===true);
  if(!eski&&ay.settings.auto_publish){
    var o={baslik:L('Yazılar doğrudan yayınlansın mı?','Publish posts directly?'),metin:L('Yazılar artık sen okumadan sitende yayınlanacak. Emin misin?','Posts will now go live on your site without you reading them first. Are you sure?'),tamam:L('Doğrudan yayınla','Publish directly')};
    var O=window.ckOdak;
    if(O&&O.onayDialog&&window.ck&&window.ck.onayla){O.onayDialog({baslik:o.baslik,metin:o.metin,tamam:o.tamam,iptal:L('Vazgeç','Cancel'),donus:b}).then(function(ok){if(ok&&b.isConnected)ayarGit(s,ay,b)});return}
    var f=b.form||b.parentNode,sn=f&&f.querySelector('.bildirim');
    if(!sn){sn=el('div','bildirim',null,{role:'status','aria-live':'polite'});if(b.parentNode)b.parentNode.parentNode.insertBefore(sn,b.parentNode)}
    not(sn,o.metin,'uyari');var e=el('button','btn btn-cizgi btn-kucuk',o.tamam,{type:'button'});
    e.addEventListener('click',function(){if(b.isConnected)b.focus();not(sn,'');ayarGit(s,ay,b)});sn.appendChild(e);e.focus();return;
  }
  ayarGit(s,ay,b);
}
function ayarGit(s,ay,b){
  if(api.bosMu(b))return;
  var planliydi=s.last_error==='plan_frequency'&&s.state==='duraklatildi';
  var bitti=api.mesgul(b,L('Kaydediliyor…','Saving…'));
  cagir('/app/cms/'+encodeURIComponent(s.id)+'/settings','POST',ay.settings).then(function(j){
    bitti();
    if(j._s===200&&j.ok!==false){
      var yeni=j.site||Object.assign({},s,ay.settings);siteKoy(yeni);sitelerCiz();
      kartNotu(s.id,L('Ayarlar kaydedildi.','Settings saved.'),'ok');
      /* plan düşmüşken sıklık plana indiyse odak uyarıdaki "Şimdi devam ettir"de (sıradaki adım) */
      var k=kartBul(s.id),dv=planliydi&&k?k.querySelector('[data-eylem="devam"]'):null;
      if(dv)dv.focus();else odakSite(s.id);return;
    }
    kartHata(s.id,j);
  });
}
/* obux5 A4.4: "Şimdi bir yazı yaz" onayı. Elle yazı önizlemesiz gönderilir (E5.1); metin kipe göre. Hak cümlesi yok (B3).
   Onay açıkken kart yeniden çizildiyse istek yeni karttaki aynı düğmeyle gider; düğme artık pasifse gitmez */
function yazOnay(s,b){
  var yay=+s.auto_publish||s.auto_publish===true;
  var o={baslik:L('Şimdi bir yazı yazılsın mı?','Write a post now?'),metin:yay?L('Yazı hemen sıraya alınır ve hazır olunca beklemeden sitende yayınlanır.','The post is queued right away and published on your site as soon as it’s ready.'):L('Yazı hemen sıraya alınır ve hazır olunca beklemeden sitene taslak olarak gönderilir.','The post is queued right away and sent to your site as a draft as soon as it’s ready.'),tamam:L('Yazıyı yaz','Write the post')};
  function git(){
    var x=b.isConnected?b:(kartBul(s.id)&&kartBul(s.id).querySelector('[data-eylem="yaz"]')||K.bant&&K.bant.querySelector('[data-eylem="yaz"]')),s2=siteBul(s.id)||s;
    if(x&&x.getAttribute('aria-disabled')!=='true'&&s2.state==='aktif')simdiYaz(s2,x);
  }
  var O=window.ckOdak;
  if(O&&O.onayDialog&&window.ck&&window.ck.onayla){O.onayDialog({baslik:o.baslik,metin:o.metin,tamam:o.tamam,iptal:L('Vazgeç','Cancel'),donus:b}).then(function(ok){if(ok)git()});return}
  /* kit yoksa satır içi onay: kart notunda metin + ayrı onay düğmesi (ilk tık istek atmaz) */
  var k=kartBul(s.id),sn=k&&k._not;if(!sn)return;not(sn,o.metin,'uyari');
  var e=el('button','btn btn-cizgi btn-kucuk',o.tamam,{type:'button'});e.addEventListener('click',function(){if(b.isConnected)b.focus();not(sn,'');git()});
  sn.appendChild(e);e.focus();
}
/* "Şimdi bir yazı yaz": aynı rid ağ hatasında saklanır (yeniden basınca sunucu aynı yazıyı döner, hak iki kez düşmez).
   TAZELE_HATA kodlarında (site etkin değil, deneme bitti, kota, günlük sınır, plan, site yok) site durumu sunucudan yeniden
   okunur ve kart yeniden çizilir; hata notu kartNot'ta saklandığı için yeni kartta görünür kalır. Düğme yenileme bitene kadar meşgul. */
function simdiYaz(s,b){
  if(api.bosMu(b))return;
  var anahtar=String(s.id),tekrar=!!bekleyenRid[anahtar],r=bekleyenRid[anahtar]||(bekleyenRid[anahtar]=rid());
  var bitti=api.mesgul(b,L('Sıraya alınıyor…','Queuing…'));
  kartNotu(anahtar,'');
  cagir('/app/cms/'+encodeURIComponent(s.id)+'/run','POST',{rid:r}).then(function(j){
    if(j._s!==0)delete bekleyenRid[anahtar];
    if(j._s===200&&j.post){
      bitti();yaziKoy(j.post);
      /* tekrar (önceki istek zaman aşımına uğradıysa) sunucu aynı yazıyı döner: hak zaten düşmüş olabilir → yerelde sayma, sunucudan oku */
      /* sunucu sırası: önce plan hakkı, bitince ek (plan doluyken üretim ek bakiyeden 1 düşer; lb_used toplam sayar) */
      if(!tekrar&&veri.quota.lb_limit>0&&j.post.state!=='kota'){var q0=veri.quota;if(q0.lb_used>=q0.lb_limit&&q0.lb_ek>0)q0.lb_ek-=1;q0.lb_used+=1}
      /* kaux4 (VE-2): üst çubuktaki hap sunucunun kalanını göstersin: harcama başına tek /gen/quota (hak-cip.js smcHak.tazele; sürerken aynı söz) */
      var HK=window.smcHak;if(HK&&typeof HK.tazele==='function')HK.tazele();
      ozetCiz();siraTazele();yazilarCiz();
      /* kalan hak bu yazıyla bittiyse kart pasif düğmeyle yeniden çizilir (odak aynı düğmede kalır); not çizimden sonra yazılır */
      if(yazNeden(s))kartTaze(anahtar);
      /* obux4 E5.1: elle yazı yazılır yazılmaz gönderilir (önizleme yok); yazı Sıradaki yazılar'ın başında "Yazılıyor" olarak duruyor (obux6). Kip yazının mode'undan */
      var yay=j.post.mode?j.post.mode==='publish':(+s.auto_publish||s.auto_publish===true);
      yazNotu(anahtar,j.post.state==='kota'?hataMetni('quota'):yay?L('Yazılıyor. Hazır olunca sitende yayınlanır; durumunu Sıradaki yazılar listesinde görebilirsin.','Being written. Once it’s ready, it’s published on your site; you can follow it under Up next.'):L('Yazılıyor. Hazır olunca sitene taslak olarak gönderilir; durumunu Sıradaki yazılar listesinde görebilirsin.','Being written. Once it’s ready, it goes to your site as a draft; you can follow it under Up next.'),j.post.state==='kota'?'uyari':'ok');
      if(tekrar)durumTazele(anahtar);
      yoklaBastan();return}
    var h=hataBilgi(j);if(!h){bitti();return}
    /* obux4 E5.2: günlük elle hak bitti → düğme reset_at'a kadar pasif, neden kartta; aynı cümle kart notunda tekrar edilmez.
       Odak pasif düğmeye döndüyse neden onun açıklamasıyla okunur; değilse sayfa duyurusuyla (cümle iki kez okunmaz) */
    if(h.k==='daily_limit'){elleYaz(anahtar,gunSonu(j.reset_at));bitti();kartNotu(anahtar,'');kartTaze(anahtar);
      var kt=kartBul(anahtar),oa=d.activeElement;if(!(kt&&oa&&kt.contains(oa)&&oa.getAttribute('aria-disabled')==='true'))duyur(h.m);return}
    if(!TAZELE_HATA[h.k]){bitti();yazNotu(anahtar,h.m,'hata',h.bag);return}
    yazSonuc={id:anahtar,m:h.m};hataTazele(anahtar,h,bitti);
  });
}
/* yaz düğmesinin pasif nedeni: aylık blog hakkı bitti (hesap geneli) ya da bu sitenin günlük elle yazısı kullanıldı; yoksa null */
var KOTA_NEDEN='cms-kota-neden';
function kotaBitti(){var q=veri.quota;return q.lb_limit>0&&lbKalan(q)===0}
function yazNeden(s){
  if(kotaBitti())return {kod:'quota',id:KOTA_NEDEN};
  var b=elleBitis(s.id);return b?{kod:'daily_limit',bitis:b}:null;
}
function elleOku(){
  if(elleKilit)return elleKilit;elleKilit={};
  try{var o=JSON.parse(window.sessionStorage.getItem(ELLE_ANAHTAR)||'{}'),su=Date.now();Object.keys(o).forEach(function(k){if(+o[k]>su)elleKilit[k]=+o[k]})}catch(e){}
  return elleKilit;
}
function elleYaz(id,ms){var o=elleOku();id=String(id);if(ms)o[id]=ms;else delete o[id];try{window.sessionStorage.setItem(ELLE_ANAHTAR,JSON.stringify(o))}catch(e){}}
function elleBitis(id){var b=elleOku()[String(id)];if(b&&b>Date.now())return b;if(b)elleYaz(id,0);return 0}
/* reset_at (W resetAt: İstanbul gece yarısı); yoksa, bozuksa ya da geçmişteyse sıradaki İstanbul gece yarısı; en çok 26 saat sonrası */
function gunSonu(v){var su=Date.now(),t=zamanCoz(v),y=new Date(su+IST_MS),g=Date.UTC(y.getUTCFullYear(),y.getUTCMonth(),y.getUTCDate()+1)-IST_MS;
  t=t?t.getTime():0;return t>su&&t<=su+26*36e5?t:g}
/* bitişte kart yeniden çizilir ve düğme açılır (site başına tek zamanlayıcı) */
function elleZamanla(id,b){id=String(id);if(elleZ[id])clearTimeout(elleZ[id]);elleZ[id]=setTimeout(function(){delete elleZ[id];elleYaz(id,0);kartTaze(id)},Math.max(0,b-Date.now())+1000)}
function kartTaze(id){var o=odakAl();kartYenile(id);odakVer(o)}
/* ekran okuyucuya kısa duyuru: sayfanın kalıcı durum satırı (#cms-durum, ilk yüklemede kurulur); görünür metni çoğaltmaz */
function duyur(m){var x=$('#cms-durum');if(!x)return;x.textContent='';setTimeout(function(){x.textContent=m},50)}
/* kart eyleminin hatası TAZELE_HATA'daysa: not yazılır, durum sunucudan yeniden okunur, kart yeniden çizilir, not yeni kartta kalır.
   Site kaldırılmış ya da listede yoksa "API adresi bulunamadı" yerine SITE_YOK. Düğme (bitti) yenileme bitene kadar meşgul. */
function hataTazele(id,h,bitti){
  if(h.k!=='not_found')kartNotu(id,h.m,'hata',h.bag);
  durumTazele(id).then(function(t){
    bitti();
    var y=t&&t._s===200?siteBul(id):null;
    if(t&&t._s===200&&(!y||y.state==='kaldirildi'))kartNotu(id,L(SITE_YOK[0],SITE_YOK[1]),'hata');
    else kartNotu(id,h.m,'hata',h.bag);
  });
}
/* "Durumu yenile": sitenin durumunu, kotayı ve yazıları sunucudan yeniden okur; istek sürerken düğme meşgul (çift tık ikinci istek göndermez) */
function tazeleTik(s,b){
  if(api.bosMu(b))return;
  var id=String(s.id),bitti=api.mesgul(b,L('Yenileniyor…','Refreshing…'));
  durumTazele(id).then(function(j){
    bitti();
    if(j&&j._s===200){var y=siteBul(id);kartNotu(id,(!y||y.state==='kaldirildi')?L(SITE_YOK[0],SITE_YOK[1]):L('Durum güncellendi.','Status updated.'),(!y||y.state==='kaldirildi')?'uyari':'ok');return}
    kartHata(id,j||{_s:0});
  });
}
function durum(s,ne,b){
  if(api.bosMu(b))return;
  /* A5.1 ara çözümü: anahtar hatasında "Tekrar dene" yalnız devam ettirir; başarı notu, yine reddedilirse yapılacağı söyler */
  var anahtarHata=ne==='resume'&&s.state==='hata'&&!!SITE_FATAL[str(s.last_error)],epostaBekl=ne==='resume'&&s.state==='duraklatildi'&&s.last_error==='email_unverified';
  var bitti=api.mesgul(b,ne==='pause'?L('Duraklatılıyor…','Pausing…'):L('Açılıyor…','Resuming…'));
  cagir('/app/cms/'+encodeURIComponent(s.id)+'/'+ne,'POST',{}).then(function(j){
    if(j._s===200&&j.site){bitti();siteKoy(j.site);sitelerCiz();
      /* kilitte devam ettirme plan ister (403 plan_required): Geri al'lı toast ve "devam ettirince" cümlesi yok, kısa kart notu */
      if(ne==='pause'&&!kilitli()&&duraklatToast(s.id)){odakSite(s.id);siraTazele();return}
      if(ne==='resume')toastKapat(s.id);
      var kn=ne==='pause'?(kilitli()?L('Duraklatıldı.','Paused.'):DURAKLAT_NOT()):L('Yeniden etkin.','Active again.'),km=Number(j.moved)||0;
      if(anahtarHata)kn+=' '+L('Yine reddedilirse siteyi kaldırıp yeni anahtarla bağla.','If it’s rejected again, remove the site and connect it with a new key.');
      if(ne==='resume'&&km>0){var ilk=yakinZaman(j.moved_first);kn+=' '+L('Yayın saati geçen '+km+' yazı sıradaki boş günlere kaydırıldı'+(ilk?'; ilki '+ilk.charAt(0).toLocaleLowerCase('tr')+ilk.slice(1):'')+'.',km+(km===1?' post whose time had passed was':' posts whose time had passed were')+' moved to the next free days'+(ilk?'; the first goes out '+ilk:'')+'.')}
      kartNotu(s.id,kn,'ok');odakSite(s.id);siraTazele();if(ne==='resume'&&km>0){var y=yukle(true);if(y&&y.then)y.then(function(){siraTazele()})}return}
    var h=hataBilgi(j);if(!h){bitti();return}
    if(TAZELE_HATA[h.k]){hataTazele(String(s.id),h,bitti);return}
    /* e-posta kutusu zaten nedeni ve "Ayarlar sayfasına git"i gösteriyor: notta aynı cümle ve ikinci bağlantı yok */
    if(epostaBekl&&h.k==='email_unverified'){bitti();kartNotu(s.id,L('E-posta adresin hâlâ doğrulanmamış görünüyor.','Your email still doesn’t look verified.'),'uyari');return}
    bitti();kartNotu(s.id,h.m,'hata',h.bag);
  });
}

/* obux5 A5.4: duraklatınca ne olacağı + Geri al (kit eylemli toast; kendiliğinden kapanmaz). Geri al karttaki "Devam ettir" yolunu kullanır.
   Kit yoksa false: aynı cümle kart notuna yazılır (geri alma kartın birincili "Devam ettir") */
function DURAKLAT_NOT(){return L('Duraklatıldı. Hazır yazılar bekletilir; devam ettirince sıradaki boş güne kayar.','Paused. Ready posts are held and move to the next free day when you resume.')}
function duraklatToast(id){
  var C=window.ck;if(!(C&&typeof C.toast==='function'))return false;
  kartNotu(id,'');
  var k=kartBul(id),h=k&&k.querySelector('.bag-ad');
  toastKapat(id);
  try{durakToast[String(id)]=C.toast({metin:DURAKLAT_NOT(),tur:'bilgi',eylem:L('Geri al','Undo'),eylemFn:function(){delete durakToast[String(id)];geriAl(id)},odakGeri:h||undefined})}catch(e){return false}
  return true;
}
/* Geri al toast'u site artık duraklatılmış değilse (karttan devam, kaldırma, kilit, listeden düşme) kapanır; bayat "Geri al" kalmaz */
var durakToast={};
function toastKapat(id){var t=durakToast[String(id)];delete durakToast[String(id)];if(t&&typeof t.kapat==='function'){try{t.kapat()}catch(e){}}}
function toastSuz(){Object.keys(durakToast).forEach(function(id){var s=siteBul(id);if(!s||s.state!=='duraklatildi'||kilitli())toastKapat(id)})}
function geriAl(id){
  var s=siteBul(id);if(!s||s.state!=='duraklatildi'||kilitli())return;
  var k=kartBul(id),b=k&&k.querySelector('[data-eylem="devam"]');
  durum(s,'resume',b||el('button'));
}

/* ---- kaldırma (sayfa içi onay; window.confirm yok) ---- */
function kaldirKur(){
  var x=$('#dlg-cms-kaldir'),ev=$('#cms-kaldir-evet');if(!x||!ev)return;
  ev.addEventListener('click',function(){
    var s=kaldirHedef;if(!s||api.bosMu(ev))return;
    var bitti=api.mesgul(ev,L('Kaldırılıyor…','Removing…'));
    cagir('/app/cms/'+encodeURIComponent(s.id)+'/disconnect','POST',{}).then(function(j){
      bitti();x.close();kaldirHedef=null;
      if(j._s===200&&j.site){siteKoy(j.site);veri.limits.used=kullanilan();if(duzen()!==K.duzen)ciz();else{ozetCiz();sitelerCiz();if(K.dolu)doluCiz()}not(K.not,str(s.label||sitePlat(s))+' '+L('bağlantısı kaldırıldı.','was disconnected.'),'ok');K.not.setAttribute('tabindex','-1');K.not.focus();return}
      hataNot(K.not,j);
    });
  });
}
function kaldirAc(s,tetik){
  var x=$('#dlg-cms-kaldir'),a=$('#dlg-cms-kaldir-a');if(!x)return;
  kaldirHedef=s;
  /* obux5 E6.1: kaldırınca sitenin hazır ('hazir') yazıları iptal olur (W disconnect); sayı diyalogda. Hak yan cümlesi B3'e bağlı */
  var n=veri?veri.posts.filter(function(p){return String(p.cms_site_id)===String(s.id)&&p.state==='hazir'}).length:0;
  var ek=n?(EN?' '+n+' prepared post'+(n>1?'s':'')+' won’t be sent.':' Hazırlanmış '+n+' yazı gönderilmeyecek.'):'';
  if(a)a.textContent=(EN?'“'+str(s.label||sitePlat(s))+'” will be disconnected and its key deleted. Posts already on your site stay there.':'“'+str(s.label||sitePlat(s))+'” bağlantısı kaldırılır ve anahtarı silinir. Sitene gönderilmiş yazılar orada kalır.')+ek;
  api.dlgAc(x,tetik);
}

/* ---- görünen durum (obux3 O1: tek eşleme; site kartı, Sıradaki yazılar ve Gönderilenler aynı kaynaktan) ----
   gorunenDurum(null,s) → site; gorunenDurum(p,s) → yazı (s verilmezse siteBul). Dönüş: kod, ad (rozet), ton, sinif (rozet sınıfı),
   nokta (süren iş), metin (neden satırı; hata=true ise hata tonunda), bag ({m,href,dis}), zaman (Sıradaki satırının zaman cümlesi),
   ek (Sıradaki satırında zamanın altındaki bilgi satırı), tekrar (Gönderilenler'de "Tekrar gönder" çizilir mi). Hak cümleleri burada değişmez (B3). */
function gorunenDurum(p,s){
  function r(o,kod,tr,en,ton){o.kod=kod;o.ad=L(tr,en);o.ton=ton;o.sinif=TON_SINIF[ton];return o}
  if(!p){
    var ss=str(s&&s.state),se=str(s&&s.last_error),so={kod:ss,ad:ss,ton:'notr',sinif:TON_SINIF.notr};
    if(ss==='aktif')return r(so,'aktif','Etkin','Active','ok');
    if(ss==='hata')return r(so,'hata','Sorun var','Needs attention','hata');
    if(ss==='kaldirildi')return r(so,'kaldirildi','Kaldırıldı','Removed','sessiz');
    if(ss==='duraklatildi'){
      if(se==='email_unverified')return r(so,'eposta','E-posta doğrulanmadı','Email not verified','uyari');
      if(se==='plan_frequency'||(se==='plan_required'&&kilitli()))return r(so,'plan','Plan düştü','Plan downgraded','uyari');
      return r(so,'duraklatildi','Duraklatıldı','Paused','notr');
    }
    return so;
  }
  if(s===undefined)s=siteBul(p.cms_site_id);
  var st=str(p.state),le=str(p.last_error),yayin=p.mode==='publish',o={kod:st,ad:st,ton:'notr',sinif:TON_SINIF.notr,nokta:false,metin:'',hata:false,bag:null,zaman:'',ek:'',tekrar:false};
  /* O9: kip "taslak olarak gönderilir" ya da "sitende yayınlanır"; "taslak olarak yayınlanır" yazılmaz */
  var fiil=yayin?L('sitende yayınlanacak','directly'):L('sitene taslak olarak gönderilecek','as a draft');
  var sirada=L('Sırada: birkaç dakika içinde '+fiil,'Queued: goes out '+fiil+' within a few minutes');
  function kucuk(x){return EN?x:x.charAt(0).toLocaleLowerCase('tr')+x.slice(1)}
  function gidis(zm){return L(zm+' '+fiil,'Goes out '+zm+' '+fiil)}
  if(st==='uretiliyor'){
    r(o,'yaziliyor','Yazılıyor','Being written','bilgi');o.nokta=true;
    var zu=yakinZaman(p.publish_at);
    /* inceleme: duraklatılmış ya da hatalı sitede yazı hazır olunca bekler (hazir dalındaki bek ile aynı kural); zaman cümlesi gidişi vaat etmez */
    if(!!s&&(s.state==='duraklatildi'||s.state==='hata')&&!p.send_now)o.zaman=s.state==='hata'
      ?L('Bağlantıda sorun olduğu için hazır olunca bekleyecek; bağlantı düzelince gönderilir.','Because of a connection problem, it will wait once it’s ready; it goes out once the connection is fixed.')
      :L('Site duraklatıldığı için hazır olunca bekleyecek; devam ettirince gönderilir.','The site is paused, so it will wait once it’s ready; it goes out after you resume.');
    else if(zu)o.zaman=gidis(zu);
    /* obux6 O7: elle istenen yazı (publish_at null) yazılır yazılmaz gider; Sıradaki yazılar'ın başında */
    else o.zaman=L('Hazır olunca hemen '+fiil,'Goes out '+fiil+' as soon as it’s ready');
    /* E2.2: üretim servisi yoğun (W last_error 'busy' + geri çekilme); bilgi tonunda bekleme nedeni */
    if(le==='busy')o.ek=o.metin=L('Yazma servisi şu an yoğun. Yazı sırada; birkaç dakika içinde hazırlanmaya devam eder.','The writing service is busy right now. Your post is in line and continues within a few minutes.');
    return o;
  }
  if(st==='hazir'){
    var pm=zamanCoz(p.publish_at),su=Date.now(),gec=!!pm&&pm.getTime()<=su,zm=yakinZaman(p.publish_at);
    /* elle planlanan (stüdyodan saatli gönderim) send_now taşır ama saati ileride: planlı saati göster */
    var ileri=!!pm&&pm.getTime()>su+5*60e3;
    /* E3.5: duraklatılmış ya da hatalı sitede planlı hazır yazı gönderilmez (W tick: s.state aktif ya da send_now) */
    var bek=!!s&&(s.state==='duraklatildi'||s.state==='hata')&&!p.send_now;
    if(bek){
      r(o,'bekliyor','Bekliyor','Waiting','notr');
      if(s.state==='hata'){o.metin=L('Bağlantıda sorun olduğu için bekliyor.','Waiting because of a connection problem.');
        /* W resume (hata → aktif) saati geçmiş planlı yazıyı sıradaki boş güne kaydırır (replanLate) */
        o.zaman=gec?L('Yayın saati geçti. Bağlantıda sorun olduğu için bekliyor; düzelince sıradaki boş güne kaydırılır.','Its time has passed. It’s waiting because of a connection problem; once it’s fixed, it moves to the next free day.')
          :L('Bağlantıda sorun olduğu için bekliyor; bağlantı düzelince gönderilir.','It’s waiting because of a connection problem; it goes out once the connection is fixed.')}
      else{o.metin=L('Site duraklatıldığı için bekliyor.','Waiting because the site is paused.');
        o.zaman=gec?L('Yayın saati geçti. Site duraklatıldığı için bekliyor; devam ettirince sıradaki boş güne kaydırılır.','Its time has passed. It’s waiting because the site is paused; when you resume, it moves to the next free day.')
          :L('Site duraklatıldığı için bekliyor. Devam ettirirsen '+kucuk(zm)+' '+fiil+'.','It’s waiting because the site is paused. If you resume, it goes out '+zm+' '+fiil+'.')}
      return o;
    }
    /* E2.1: geçici gönderim hatası → sunucu yazıyı hazir + last_error + next_try_at ile geri koyar (publish_at = sıradaki deneme) */
    if(le){
      r(o,'yeniden','Yeniden denenecek','Retrying','uyari');
      o.zaman=o.metin=gec||!zm?L('Gönderim denemesi başarısız oldu; birkaç dakika içinde yeniden denenecek.','A send attempt didn’t go through; it will be retried within a few minutes.')
        :L('Gönderim denemesi başarısız oldu; sıradaki deneme '+kucuk(zm)+'.','A send attempt didn’t go through; next try '+zm+'.');
      return o;
    }
    r(o,'hazir','Hazır','Ready','notr');
    /* E2.4: saati geçmiş hazır yazı etkin sitede birkaç dakika içinde gider (gönderim cron'u) */
    o.zaman=(p.send_now&&!ileri)||gec?sirada:gidis(zm);
    return o;
  }
  if(st==='gonderiliyor'){r(o,'gonderiliyor','Gönderiliyor','Sending','bilgi');o.nokta=true;return o}
  if(st==='gonderildi'){r(o,'gonderildi','Sitene gönderildi','Sent to your site','ok');if(p.mode==='draft')o.ad+=L(' (taslak)',' (draft)');return o}
  if(st==='yayinlandi')return r(o,'yayinlandi','Yayınlandı','Published','ok');
  if(st==='basarisiz'){
    /* E3.1: üretim hatası; yazı yok, "İçerik silindi" ve "Yeniden gönder" yok. refused: e-postadaki öneri (W MAIL_TEXT err.refused) */
    if(YAZILAMADI[le]){r(o,'yazilamadi','Yazılamadı','Not written','hata');o.hata=true;
      o.metin=L('Bu yazı yazılamadı.','This post couldn’t be written.')+(le==='refused'?' '+L('Konuyu ya da açıklamayı değiştirmeyi dene.','Try changing the topic or the brief.'):'');return o}
    var tek=!p.content_deleted&&p.has_content!==false&&!kilitli();
    /* E3.6: sonucu belli değil; yerel metin + sitende kontrol bağlantısı */
    if(le==='unknown_result'){r(o,'belirsiz','Sonuç belirsiz','Unconfirmed','uyari');o.metin=kaynakMetni(le);o.tekrar=tek;
      /* remote_url varsa satırın "Sitede aç" eylemi yeter; adı benzer, hedefi farklı ikinci bağlantı çizilmez (WCAG 2.4.4) */
      var bu=guvenliUrl(s&&s.base_url);if(bu&&!guvenliUrl(p.remote_url))o.bag={m:L('Sitende aç','Open your site'),href:bu,dis:true};return o}
    r(o,'gonderilemedi','Gönderilemedi','Failed','hata');o.hata=true;o.tekrar=tek;
    if(le)o.metin=kaynakMetni(le);
    return o;
  }
  if(st==='kota'){
    r(o,'kota','Kota doldu','Quota reached','uyari');
    /* E3.2: deneme bittiyse var olan HATA.trial_ended; öteki nedenlerde var olan metin (rate ve geçmiş ay dizeleri B3'te) */
    o.metin=le==='trial_ended'?hataMetni('trial_ended'):hataMetni('quota');o.bag={m:L('Planları gör','See plans'),href:PLANLAR};
    return o;
  }
  if(st==='iptal'){
    if(le==='skipped')return r(o,'atlandi','Atlandı','Skipped','sessiz');
    r(o,'iptal','İptal edildi','Cancelled','sessiz');
    if(le==='site_removed'||(!le&&s&&s.state==='kaldirildi'))o.metin=L('Site kaldırıldığı için iptal edildi.','Cancelled because the site was removed.');
    return o;
  }
  return o;
}
function rozetEl(g){
  var e=el('span','rozet '+g.sinif);
  if(g.nokta)e.appendChild(el('span','ck-rozet__nokta',null,{'aria-hidden':'true'}));
  e.appendChild(d.createTextNode(g.ad));return e;
}
/* obux3 N2 (O9): geçmiş meta tarihi etiketli ve durumla çelişmez.
   "Gönderim:" yalnız gönderilmiş yazıda (planlı slot) ve gidecek hazır yazıda (güncel publish_at; erteleme/kaydırma/yeniden deneme slot'u
   değiştirmez). "Hazırlandı:" (created_at) yalnız içeriği yazılmış yazıda. Yazılmamış ya da gönderimi bekleyen/başarısız yazıda
   "Gönderim:" yazılmaz; uygun etiket yoksa tarih çizilmez (yeni etiket seti O9 dışı). */
function tarihEtiket(p,g){
  var st=str(p.state),k=g&&g.kod,yazildi=p.has_content!==false||!!p.content_deleted,c=ist(p.created_at),h=c?L('Hazırlandı: ','Prepared: ')+c:'';
  if(st==='gonderildi'||st==='yayinlandi'){var sl=zamanCoz(p.slot);return sl&&sl.getTime()<=Date.now()?L('Gönderim: ','Send time: ')+ist(p.slot):h}
  if(st==='hazir'){var pm=zamanCoz(p.publish_at);return k==='hazir'&&pm&&pm.getTime()>Date.now()?L('Gönderim: ','Send time: ')+ist(p.publish_at):h}
  if(st==='uretiliyor'||st==='kota'||k==='yazilamadi'||!yazildi)return '';
  return h;
}

/* ---- obux12 (obux6 7b): dar ekranda (≤ 768 px) başlık iki satırda kırpılır (studyo-blog.css); kırpılan başlık dokununca ya da
   Enter / Boşluk ile tamamını gösterir (içeriği silinmiş, sitede adresi olmayan yazı dahil). Yalnız gerçekten kırpılan başlık düğme olur
   (role=button, tabindex 0, aria-expanded); geniş ekranda ve sığan başlıkta düz metin. Açık başlıklar yeniden çizimde açık kalır (yazı id'si) */
var DAR_EKRAN='(max-width:768px)',acikBaslik={},kirpZ=false;
function sinifVar(x,c){return typeof x.className==='string'&&(' '+x.className+' ').indexOf(' '+c+' ')>=0}
/* x'ten yukarı (kap hariç) koşulu sağlayan ilk öğe; closest gibi ama yalnız parentNode ile */
function ustBul(x,kap,f){for(;x&&x!==kap&&x.getAttribute;x=x.parentNode)if(f(x))return x;return null}
function darMi(){try{return !!(window.matchMedia&&window.matchMedia(DAR_EKRAN).matches)}catch(e){return false}}
function baslikKirp(kap){
  if(!kap||!kap.isConnected||!kap.querySelectorAll)return;
  var dar=darMi();
  Array.prototype.forEach.call(kap.querySelectorAll('.rw-t'),function(t){
    var li=ustBul(t,kap,function(x){return x.getAttribute('data-yazi')!=null}),id=li&&li.getAttribute('data-yazi');if(!id)return;
    var acik=!!acikBaslik[id],kesik=dar&&(acik||t.scrollHeight>t.clientHeight+1);
    if(kesik){t.setAttribute('role','button');t.setAttribute('tabindex','0');t.setAttribute('aria-expanded',acik?'true':'false');return}
    if(t.getAttribute('role')==='button'){t.removeAttribute('role');t.removeAttribute('aria-expanded');if(t.getAttribute('tabindex')==='0')t.removeAttribute('tabindex')}
  });
}
function baslikKirpSonra(){
  if(kirpZ)return;kirpZ=true;
  var f=function(){kirpZ=false;baslikKirp(K.sira);baslikKirp(K.yazilar)};
  if(window.requestAnimationFrame)window.requestAnimationFrame(f);else setTimeout(f,0);
}
function baslikCevir(t,kap){
  var li=ustBul(t,kap,function(x){return x.getAttribute('data-yazi')!=null}),id=li&&li.getAttribute('data-yazi');if(!id)return;
  if(acikBaslik[id])delete acikBaslik[id];else acikBaslik[id]=1;
  t.setAttribute('aria-expanded',acikBaslik[id]?'true':'false');
}
function baslikDinle(k){
  function bul(x){return ustBul(x,k,function(y){return sinifVar(y,'rw-t')&&y.getAttribute('role')==='button'})}
  k.addEventListener('click',function(e){var t=bul(e.target);if(t)baslikCevir(t,k)});
  k.addEventListener('keydown',function(e){if(e.key!=='Enter'&&e.key!==' ')return;var t=e.target;if(!t||!t.getAttribute||!sinifVar(t,'rw-t')||t.getAttribute('role')!=='button')return;e.preventDefault();baslikCevir(t,k)});
}

/* ---- obux6 O8: ortak satır parçaları ----
   Satır notu görünür ama canlı bölge değil: satır başına aria-live yok (G4.6); listelerin duyurusu sayfanın tek durum satırından (#cms-durum,
   duyur). Sayfadaki canlı bölgeler: #cms-durum ve sayfa notu (K.not); obux7 EK: site kartı notu ve kart uyarısı da canlı değil. */
function satirNot(li,m,tur,bag){
  /* panel sahnede açıksa not da orada, panelin üstünde */
  var pn=li&&li._panel,kap=pn&&K.yuva&&pn.parentNode===K.yuva?K.yuva:li;
  var x=null;for(var i=0;kap&&i<kap.childNodes.length;i++)if(kap.childNodes[i]._satirNot)x=kap.childNodes[i];
  if(!m){if(x)kap.removeChild(x);return null}
  if(!x){x=el('div','bildirim');x._satirNot=1;if(pn&&pn.parentNode===kap)kap.insertBefore(x,pn);else kap.appendChild(x)}
  not(x,m,tur,bag);duyur(m);return x;
}
/* liste başındaki not (satır listeden çıktıysa: atlandı, durumu değişti); görünür, canlı değil, duyuru duyur ile */
function listeNot(kap,m,tur){if(!kap)return;var x=el('div','bildirim');not(x,m,tur);kap.insertBefore(x,kap.firstChild);duyur(m)}
/* tetikleyici yeniden çizimle koptuysa aynı satırdaki karşılığı (data-odak-anahtar) */
function tazeDugme(b){if(!b||b.isConnected)return b;var a=b.getAttribute('data-odak-anahtar');return a?$('[data-odak-anahtar="'+cssK(a)+'"]'):null}

/* ---- obux6 O7/O8: Gönderilenler (EN Sent posts) ----
   İçerik: gonderildi, yayinlandi, basarisiz, kota, iptal, gonderiliyor; hazir ve uretiliyor Sıradaki yazılar'da (aynı yazı tek listede).
   Sunucu son 30 yazıyı döner (E3.7): başlığın altında "Son 30 yazı"; ilk GONDERILEN_ILK satır, kalanı "Daha fazla göster (n)" ile.
   Satır: "Sitede aç" + "Tekrar gönder" (en çok 2 görünür kontrol; bitmemiş işin kurtarma eylemi menüye gizlenmez, O4) + "Diğer"
   (LinkedIn'e / Instagram'a uyarla). Menü adı "Diğer işlemler: {başlık}". */
var GONDERILEN_ILK=10,gonderilenTum=false;
function gonderilenler(posts){return dz(posts).filter(function(p){return p&&p.state!=='hazir'&&p.state!=='uretiliyor'})}
function yazilarCiz(){return koru(K.yazilar,yazilarCiz0)}
function yazilarCiz0(){
  var k=K.yazilar;k.textContent='';
  if(!veri.posts.length&&!veri.sites.length){k.appendChild(el('p','ince',L('Henüz yazı yok. Site bağladığında yazılar burada görünür.','No posts yet. Once you connect a site, posts appear here.')));return}
  var l=gonderilenler(veri.posts);
  if(!l.length){k.appendChild(el('p','ince',L('Henüz gönderilen yazı yok. Sitene giden yazılar burada görünür.','No sent posts yet. Posts that go to your site appear here.')));return}
  k.appendChild(el('p','ince cms-liste-acik',L('Son 30 yazı','Last 30 posts')));
  var ul=el('ul','rows cms-yazi-liste'),n=gonderilenTum?l.length:Math.min(l.length,GONDERILEN_ILK);
  l.slice(0,n).forEach(function(p){ul.appendChild(gonderilenOge(p))});
  k.appendChild(ul);kitBaslat(ul);baslikKirpSonra();
  if(n<l.length){
    var kalan=l.length-n,ilk=String(l[n].id),db=el('button','btn btn-cizgi btn-kucuk cms-daha',L('Daha fazla göster ('+kalan+')','Show more ('+kalan+')'),{type:'button','data-odak-anahtar':'gonderilen-daha'});
    /* açılan ilk yeni satıra odak (düğme kaybolur, odak body'ye düşmez) */
    db.addEventListener('click',function(){gonderilenTum=true;yazilarCiz();var y=K.yazilar.querySelector('[data-yazi="'+cssK(ilk)+'"]'),t=y&&y.querySelector('.rw-t');if(t){if(!t.hasAttribute('tabindex'))t.setAttribute('tabindex','-1');t.focus()}});
    k.appendChild(ekle(el('div','eylemler cms-daha-k'),db));
  }
}
function gonderilenOge(p){
  var s=siteBul(p.cms_site_id),gd=gorunenDurum(p,s),id=String(p.id),baslik=str(p.title).trim(),ad=baslik||L('(başlıksız)','(untitled)');
  var li=el('li','rw cms-yazi',null,{'data-yazi':id,id:'cms-g-'+id}),b=el('div','rw-b');
  b.appendChild(el('strong','rw-t cms-yazi-ad',ad));
  var meta=[s&&cokSite()?str(s.label||sitePlat(s)):'',tarihEtiket(p,gd)].filter(Boolean).join(' · ');
  if(meta)b.appendChild(el('p','rw-m',meta));
  /* inceleme (O6): sunucunun uzun yardım metni (komut, ayar satırı) satırda değil Ayrıntılar'da; satırda yerel kısa neden */
  var le=str(p.last_error),yh=gd.hata&&HATA[le]?L(HATA[le][0],HATA[le][1]):'',ayr=yh&&gd.metin!==yh?gd.metin:'',gm=ayr?yh:gd.metin;
  if(gm){var mp=el('p',(gd.hata?'alan-hata':'rw-m')+' cms-yazi-acik',gm+(gd.bag?' ':''));
    if(gd.bag)mp.appendChild(gd.bag.dis?disBag(gd.bag.href,gd.bag.m):el('a','bag',gd.bag.m,{href:gd.bag.href}));b.appendChild(mp)}
  if(ayr){var dt=el('details','acilir cms-yazi-ayrinti');ekle(dt,el('summary',null,L('Ayrıntılar','Details')),el('p',null,ayr));b.appendChild(dt)}
  /* E3.1: "İçerik silindi" yalnız yazılmış (başlıklı) yazıda; yazılamayan yazıda içerik hiç olmadı */
  if(p.content_deleted&&gd.kod!=='yazilamadi'&&baslik)b.appendChild(el('p','rw-m cms-yazi-acik',L('İçerik 3 gün sonra silindi.','Content deleted after 3 days.')));
  /* E3.3: sunucu keep_until (obux2, UTC an) tekrar gönderilebilen satırda saatli son an (İstanbul); alan yoksa ya da an geçtiyse satır yok (obux9) */
  var ku=gd.tekrar?zamanCoz(p.keep_until):null;
  if(ku&&ku.getTime()>Date.now())b.appendChild(el('p','rw-m cms-yazi-son',L('Tekrar göndermek için son an: ','Send again by: ')+ist(ku)+' '+L('(İstanbul)','(Istanbul)')));
  var ey=el('div','rw-a'),u=guvenliUrl(p.remote_url),menu=[];
  if(u)ey.appendChild(el('a','btn btn-cizgi btn-kucuk',L('Sitede aç','Open on site'),{href:u,rel:'noopener noreferrer',target:'_blank','data-odak-anahtar':'g'+id+'-ac'}));
  if(gd.tekrar){var rb=el('button','btn btn-cizgi btn-kucuk',L('Tekrar gönder','Send again'),{type:'button','data-eylem':'tekrar','data-odak-anahtar':'g'+id+'-tekrar'});
    /* obux4 A4.7: sonucu belirsiz gönderimde yazı sitede olabilir; tekrar göndermeden önce kit onayı (odak Vazgeç'te) */
    if(gd.kod==='belirsiz'){rb.setAttribute('aria-haspopup','dialog');rb.addEventListener('click',function(){if(!api.bosMu(rb))tekrarOnay(p,rb,li)})}
    else rb.addEventListener('click',function(){yenidenGonder(p,rb,li)});ey.appendChild(rb)}
  if((p.state==='gonderildi'||p.state==='yayinlandi')&&baslik){var kq='?konu='+encodeURIComponent(uyarlaKonu(p));
    menu.push({x:L('LinkedIn\'e uyarla','Adapt for LinkedIn'),eylem:'linkedin',href:(EN?'/en/':'/')+kq});
    menu.push({x:L('Instagram\'a uyarla','Adapt for Instagram'),eylem:'instagram',href:(EN?'/en/visual':'/gorsel')+kq})}
  if(menu.length)ey.appendChild(digerMenu(null,menu,{ad:L('Diğer işlemler: ','More actions: ')+ad,anahtar:'g'+id+'-diger'}));
  ekle(li,b,rozetEl(gd),ey.childNodes.length?ey:null);
  return li;
}
/* "LinkedIn'e / Instagram'a uyarla": stüdyonun konu alanına (?konu=, studyo-kabuk.js urlKonu) başlık + adres; üretim kendiliğinden
   başlamaz, hak yalnız kullanıcı yazdırınca düşer. Adres yalnız yayınlanmış yazıda (taslağın adresi herkese açık değil);
   içerik silinmiş (3 gün) yazıda da başlık + adres yeter. Toplam en çok 300 karakter (KONU_MAX). */
function uyarlaKonu(p){
  var t=str(p.title).replace(/\s+/g,' ').trim(),u=p.state==='yayinlandi'?guvenliUrl(p.remote_url):'';if(u.length>200)u='';
  var on=L('Yeni blog yazımızı tanıt: ','Promote our new blog post: '),son=u?' — '+u:'',yer=300-on.length-son.length-2;
  if(t.length>yer)t=t.slice(0,yer-1).trim()+'…';
  return on+'“'+t+'”'+son;
}
function tekrarOnay(p,b,li){
  var o={baslik:L('Yazı yeniden gönderilsin mi?','Send this post again?'),metin:L('Sitende bu yazı yoksa yeniden gönder. Varsa çift yazı oluşur.','Only send it again if the post isn’t on your site. If it is, you’ll get a duplicate.'),tamam:L('Sitede kontrol ettim, gönder','I checked my site, send it')};
  var O=window.ckOdak;
  if(O&&O.onayDialog&&window.ck&&window.ck.onayla){O.onayDialog({baslik:o.baslik,metin:o.metin,tamam:o.tamam,iptal:L('Vazgeç','Cancel'),donus:b}).then(function(ok){if(ok)tekrarGit(p,b,li)});return}
  /* kit yoksa satır içi onay: uyarı + ayrı onay düğmesi (ilk tık göndermez) */
  var sn=satirNot(li,o.metin,'uyari');if(!sn)return;
  /* onay düğmesi notla birlikte silinir: odak önce Tekrar gönder'e döner (body'ye düşmez) */
  var e=el('button','btn btn-cizgi btn-kucuk',o.tamam,{type:'button'});e.addEventListener('click',function(){if(b.isConnected)b.focus();satirNot(li,'');tekrarGit(p,b,li)});
  sn.appendChild(e);e.focus();
}
/* onay açıkken yoklama listeyi yeniden çizdiyse gönderim yeni satırdaki aynı düğmeyle yapılır; yazı artık tekrar gönderilecek
   durumda değilse ya da yoksa sessizce düşmez, satır notu (ya da sayfa duyurusu) yazılır */
function tekrarGit(p,b,li){
  if(b.isConnected){yenidenGonder(p,b,li);return}
  var id=String(p.id),l2=K.yazilar&&K.yazilar.querySelector('[data-yazi="'+cssK(id)+'"]'),b2=l2&&l2.querySelector('[data-eylem="tekrar"]'),p2=veri.posts.filter(function(x){return String(x.id)===id})[0];
  if(b2&&p2){var a=d.activeElement;if(!a||a===d.body||!a.isConnected)b2.focus();yenidenGonder(p2,b2,l2);return}
  var m=l2?L('Yazının durumu değişti; liste yenilendi.','This post’s status changed; the list has been refreshed.'):L('Bu yazı artık yok; liste yenilendi.','This post no longer exists; the list has been refreshed.');
  if(l2)satirNot(l2,m,'uyari');else duyur(m);
}
/* Tekrar gönder: yazı 'hazir' + send_now olur ve Sıradaki yazılar'a geçer ("Sırada: birkaç dakika içinde …"); not orada */
function yenidenGonder(p,b,li){
  if(api.bosMu(b))return;
  satirNot(li,'');var bitti=api.mesgul(b,L('Gönderiliyor…','Sending…'));
  cagir('/app/cmsposts/'+encodeURIComponent(p.id)+'/retry','POST',{}).then(function(j){
    bitti();
    if(j._s===200&&j.post){yaziKoy(j.post);yazilarCiz();siraTazele();yoklaBastan();
      var m=L('Yazı tekrar gönderim sırasına alındı; Sıradaki yazılar listesinde görebilirsin.','The post is queued to send again; you can follow it under Up next.'),y=K.sira&&K.sira.querySelector('[data-yazi="'+cssK(String(j.post.id))+'"]');
      if(y)satirNot(y,m,'ok');else duyur(m);
      /* inceleme: satır Gönderilenler'den çıktı; odak başka yazının "Sitede aç"ına kaymaz, yazının Sıradaki satırına (yoksa liste başlığına) gider */
      var h=y?y.querySelector('.rw-t'):K.siraB;if(h&&h.isConnected){h.setAttribute('tabindex','-1');h.focus()}
      return}
    var h=hataBilgi(j);if(h)satirNot(li,h.m,'hata',h.bag);
  });
}

/* ---- Sıradaki yazı satırı: hazırlanan (uretiliyor) ve hazır (hazir) yazı ----
   Hazır yazı önizlenir, düzenlenir, ertelenir, hemen paylaşılır ya da atlanır; hazırlanmakta olan atlanırsa hak geri verilir.
   O8: .rw-b (başlık, zaman, bilgi), rozet sağda, .rw-a = "Önizle" + "Diğer" (Düzenle, Ertele, Şimdi paylaş, ayraç, Atla). Panel satırın
   altında: Önizle aria-expanded taşır (disclosure, odak düğmede kalır); menüden açılan panelde odak ilk alana geçer. Esc ve kapanış
   odağı açan düğmeye (Önizle ya da Diğer) verir. Panel açıkken yoklama listeyi çizmez (siraTazele). */
var YAKIN_MAX=32000;
function istGun(t){var y=new Date(t+IST_MS);return Date.UTC(y.getUTCFullYear(),y.getUTCMonth(),y.getUTCDate())}
function yakinZaman(v){
  var t=zamanCoz(v);if(!t)return '';t=t.getTime();
  var fark=Math.round((istGun(t)-istGun(Date.now()))/864e5),y=new Date(t+IST_MS),saat=iki(y.getUTCHours())+':'+iki(y.getUTCMinutes());
  if(fark===0)return L('Bugün saat '+saat,'today at '+saat);
  if(fark===1)return L('Yarın saat '+saat,'tomorrow at '+saat);
  return L(ist(t),'on '+ist(t));
}
function yerelGirdi(t){var y=new Date(t+IST_MS);return y.getUTCFullYear()+'-'+iki(y.getUTCMonth()+1)+'-'+iki(y.getUTCDate())+'T'+iki(y.getUTCHours())+':'+iki(y.getUTCMinutes())}
function siraOge(p){
  var hazir=p.state==='hazir',s=siteBul(p.cms_site_id),gd=gorunenDurum(p,s),kl=kilitli(),id=String(p.id);
  var ad=hazir?(str(p.title)||L('(başlıksız)','(untitled)')):L('Yeni yazı','New post');
  /* inceleme: başlıksız iki satır ("Yeni yazı") menü adında ayırt edilir: planlı zamanı eklenir (elle istenende zaman yok) */
  var madi=!hazir&&ist(p.publish_at)?ad+', '+ist(p.publish_at):ad;
  /* inceleme: plan kilidinde devam ettirmek 403 döner; "devam ettirince gönderilir" zaman cümlesi yerine yalnız bekleme nedeni */
  var zt=kl?(gd.metin&&gd.metin!==gd.ek?gd.metin:''):gd.zaman;
  var li=el('li','rw cms-yazi',null,{'data-yazi':id}),b=el('div','rw-b');
  ekle(b,el('strong','rw-t cms-yazi-ad',ad),zt?el('p','rw-m cms-yakin-zaman',siteEk(s,zt)):null,gd.ek?el('p','rw-m',gd.ek):null);
  /* obux4 N3: anahtarı reddedilen ya da yetkisi olmayan sitede gönderim aynı hatayla düşer; "Şimdi paylaş" menüye girmez, nedeni satırda */
  if(hazir&&!kl&&!p.send_now&&siteBozuk(s))b.appendChild(el('p','ipucu',L('Şimdi paylaşmak için önce bağlantıyı düzelt.','Fix the connection first to publish now.')));
  var ey=el('div','rw-a'),panel=el('div','cms-duzen cms-yakin-panel',null,{hidden:'',id:uid('pn')}),onb=null,menu=[],kayit=null;
  function kapat(don){
    panel.textContent='';panel.hidden=true;panel._ne='';if(panel.parentNode!==li){li.appendChild(panel);if(K.yuva&&K.yuva._li===li)yuvaBosalt()}panel._alan=null;panel._kirli=null;if(onb&&!genis())onb.setAttribute('aria-expanded','false');
    if(panel._don&&panel._don.hasAttribute&&panel._don.hasAttribute('data-sahne-eylem'))panel._don.setAttribute('aria-expanded','false');
    if(kayit){var k0=kayit;kayit=null;try{k0()}catch(e){}}
    if(don&&don.isConnected)don.focus();
  }
  /* obux11 G8.2: kaydedilmemiş düzenlemeden çıkış (Vazgeç, Esc, başka panel, menü eylemi) önce kit onayı; "Düzenlemeye dön"de odak
     alana geri döner (çıkış bir alandan başladıysa o alana, yoksa yazı alanına). Temiz formda soru yok.
     inceleme #1: kit kapanışta odağı pencereyi açan öğeye geri verir (close dinleyicisi, söz çözüldükten sonra); odak ve devam adımı
     bir tur sonra çalışır, yoksa geri verme onları ezer (dönüşte alan, atıp Ertele açınca tarih girdisi) */
  function birak(devam){
    var k=panel._kirli;if(!(k&&k()&&!panel.hidden)){devam();return}
    var O=window.ckOdak,a=d.activeElement;if(!(O&&O.onayDialog&&window.ck&&window.ck.onayla)){devam();return}
    O.onayDialog({baslik:L('Değişiklikler kaydedilmedi','Your changes aren’t saved'),metin:L('Çıkarsan başlıkta ve yazıda yaptığın değişiklikler kaybolur.','If you leave, the changes to the title and post are lost.'),
      tamam:L('Değişiklikleri at','Discard changes'),iptal:L('Düzenlemeye dön','Keep editing'),tehlike:true,donus:a}).then(function(ok){
      setTimeout(function(){
        if(ok){devam(true);return}
        if(panel.hidden||!panel.isConnected)return;
        var x=a&&a.isConnected&&panel.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName)?a:panel.querySelector('textarea');if(x)x.focus();
      },0);
    });
  }
  li._birak=birak;
  function ac(ne,tetik,dol){
    var ayni=!panel.hidden&&panel._ne===ne;
    if(panel._kirli&&!panel.hidden){birak(function(){kapat(null);if(ayni){if(tetik&&tetik.isConnected)tetik.focus()}else ac(ne,tetik,dol)});return}
    kapat(null);
    if(ayni){if(tetik&&tetik.isConnected)tetik.focus();return}
    /* geniş ekranda ve sahnedeki düğmeden açılan panel sahnede, zamanın altında; dar ekranda satırın altında */
    var sd=tetik&&tetik.hasAttribute&&tetik.hasAttribute('data-sahne-eylem');
    if(K.yuva&&K.yuva.isConnected&&(genis()||sd)){
      if(yuvaAcik()&&K.yuva._li!==li){var ok=K.yuva._li;ok._birak(function(){ok._kapat(null);ac(ne,tetik,dol)});return}
      yuvaBosalt();sahneCiz(id);K.yuva.appendChild(panel);K.yuva._li=li;K.yuva.setAttribute('data-ne',ne);K.sahne.scrollTop=0;
      if(sd&&tetik.hasAttribute('aria-expanded'))tetik.setAttribute('aria-expanded','true');
    }
    panel._ne=ne;panel._don=tetik;panel.hidden=false;if(ne==='onizle'&&onb)onb.setAttribute('aria-expanded','true');
    dol(panel);
    /* Esc zinciri: Diğer'in aria-expanded'ı kitin menüsüne ait; açıklık panelin kendisinden okunur */
    var O=window.ckOdak;if(O&&O.aciklik){var sil=O.aciklik(tetik,panel,{kapat:function(){birak(function(){kapat(panel._don)})},acikMi:function(){return panel.isConnected&&!panel.hidden}});kayit=typeof sil==='function'?sil:null}
  }
  li._kapat=kapat;li._panel=panel;
  panel.addEventListener('keydown',function(e){if(e.key!=='Escape'||e.defaultPrevented||panel.hidden||(window.ckOdak&&window.ckOdak.aciklik))return;e.preventDefault();birak(function(){kapat(panel._don)})});
  if(hazir&&!kl){
    onb=el('button','btn btn-cizgi btn-kucuk',L('Önizle','Preview'),{type:'button','aria-expanded':'false','aria-controls':panel.getAttribute('id'),'data-odak-anahtar':'y'+id+'-onizle'});
    onb.addEventListener('click',function(){if(genis()&&K.kagit&&K.kagit.isConnected){
      var goster=function(){kapat(null);sahneCiz(id);K.sahne.scrollTop=0;duyur(L('Yazı açıldı: ','Post opened: ')+ad)};
      if(yuvaAcik()){var ok=K.yuva._li;ok._birak(function(){ok._kapat(null);goster()})}else goster();return}
    if(!api.bosMu(onb))ac('onizle',onb,function(pn){yakinOnizle(p,pn,li)})});
    ey.appendChild(onb);
    menu.push({x:L('Düzenle','Edit'),eylem:'duzenle',fn:function(t){ac('duzenle',t,function(pn){yakinDuzenle(p,pn,li)})}});
    menu.push({x:L('Ertele','Reschedule'),eylem:'ertele',fn:function(t){ac('ertele',t,function(pn){yakinErtele(p,pn,li)})}});
    /* inceleme #8: kirli formda Şimdi paylaş önce değişiklik sorusu (kaydedilmiş hâl gider), düzenleme ancak paylaşım onaylanınca atılır:
       ikinci pencerede Vazgeç'te düzenleme yerinde kalır */
    if(!p.send_now&&!siteBozuk(s))menu.push({x:L('Şimdi paylaş','Publish now'),eylem:'simdi',fn:function(t){birak(function(at){
      yakinOnay(t,yakinSimdiOnay(p,s),function(x){if(at)kapat(null);yakinSimdiGit(p,x,li)},function(){ac('simdi',t,function(pn){yakinSimdi(p,pn,li,s)})})})}});
  }
  /* inceleme #8: Atla tek soru (yazı atlanınca düzenleme anlamsız); düzenleme Atla onaylanınca atılır, Vazgeç'te yerinde kalır */
  if(!kl)menu.push({x:L('Atla','Skip'),eylem:'atla',tehlike:true,fn:function(t){yakinOnay(t,yakinAtlaOnay(p),function(x){if(!panel.hidden)kapat(null);yakinAtlaGit(p,x,li)},function(){ac('atla',t,function(pn){yakinAtla(p,pn,li)})})}});
  if(menu.length)ey.appendChild(digerMenu(null,menu,{ad:L('Diğer işlemler: ','More actions: ')+madi,anahtar:'y'+id+'-diger'}));
  li._menu=menu;li._onb=onb;
  ekle(li,b,rozetEl(gd),ey.childNodes.length?ey:null,panel);
  return li;
}
function yakinYol(p,ne){return '/app/cmsposts/'+encodeURIComponent(p.id)+'/'+ne}
/* alan hatası panelde alanın altında (aria-describedby + aria-invalid); öteki hatalar satır notunda */
function panelAlan(pn,etiket,g,ipucu){
  var h=el('p','alan-hata',null,{id:uid('ah')}),ip=ipucu?el('p','ipucu',ipucu,{id:uid('ip')}):null;
  if(ip)dby(g,ip.getAttribute('id'),true);dby(g,h.getAttribute('id'),true);ekle(pn,el('label','etiket',etiket,{for:g.getAttribute('id')}),g,ip,h);return h}
function yakinHata(li,j){
  if(j.error==='bad_input'&&j.field==='state'){yakinYenile(L('Yazının durumu değişti; liste yenilendi.','This post’s status changed; the list has been refreshed.'));return}
  if(j.error==='not_found'){yakinYenile(L('Bu yazı artık yok; liste yenilendi.','This post no longer exists; the list has been refreshed.'));return}
  var am=j.error!=='bad_input'?'':j.field==='at'?L('Seçtiğin zaman geçersiz. Şu andan sonra ve en çok 30 gün içinde bir zaman seç.','That time isn’t valid. Pick a time after now and within 30 days.')
    :j.field==='title'?L('Başlık boş olamaz ve en çok 300 karakter olabilir.','The title can’t be empty and can be at most 300 characters.')
    :j.field==='markdown'?L('Yazı boş olamaz ve çok uzun olmamalı.','The post can’t be empty or too long.'):'';
  if(am){
    /* inceleme: sunucunun alan hatası (bad(field)) panel açıksa alanın altında (aria-invalid), odak alanda; panel kapalıysa satır notunda */
    var pn=li&&li._panel&&!li._panel.hidden?li._panel:null,a=pn&&pn._alan&&pn._alan[j.field];
    if(a&&a.g.isConnected){hataYaz(a.g,a.h,am);a.g.focus();return}
    satirNot(li,am,'hata');return;
  }
  var h=hataBilgi(j);if(h)satirNot(li,h.m,'hata',h.bag);
}
// Eski satır ekranda kalmasın: açık paneller kapanır, veri yeniden alınır, liste her durumda yeniden çizilir, not listenin başına konur
function yakinYenile(m){
  if(!K.sira)return;
  var pl=K.sira.querySelectorAll?K.sira.querySelectorAll('.cms-yakin-panel'):[];
  Array.prototype.forEach.call(pl,function(x){x.hidden=true});yuvaBosalt();
  var son=function(){if(!K.sira||!K.sira.isConnected)return;siraCiz();listeNot(K.sira,m,'uyari')};
  var s=yukle(true);if(s&&s.then)s.then(son,son);else son();
}
/* işlem bitti: liste yeniden çizilir; satır duruyorsa not onda ve (odak paneldeydiyse) odak satırın açan düğmesinde, satır listeden
   çıktıysa (atlandı) not listenin başında */
function yakinBitti(j,m){
  var id=String(j.post.id),a=d.activeElement,panelde=!!(a&&a.closest&&a.closest('.cms-yakin-panel'));
  var sahneden=!!(K.yuva&&a&&K.yuva.contains(a)||a&&a.closest&&a.closest('.to-serit')),se=sahneden&&K.yuva._li&&K.yuva._li._panel._don,sk=se&&se.getAttribute('data-odak-anahtar');
  yaziKoy(j.post);siraCiz();yazilarCiz();yoklaBastan();
  if(!K.sira)return;
  var y=K.sira.querySelector('[data-yazi="'+cssK(id)+'"]');
  /* iş sahnede yapıldıysa sonuç ve odak da sahnede */
  var sd=sahneden&&K.sahneId===id&&K.sahneB?(sk&&K.sahneB.querySelector('[data-odak-anahtar="'+cssK(sk)+'"]')||K.sahneB.querySelector('button')):null;
  if(panelde&&sd)sd.focus();
  else if(panelde&&y){var t=y.querySelector('[data-odak-anahtar="y'+id+'-diger"]')||y.querySelector('[data-odak-anahtar="y'+id+'-onizle"]');if(t)t.focus()}
  if(!m)return;
  if(sd){var sn=el('div','bildirim');sn._satirNot=1;not(sn,m,'ok');K.yuva.appendChild(sn);duyur(m)}
  else if(y)satirNot(y,m,'ok');else listeNot(K.sira,m,'ok');
}
function yakinCagir(p,ne,govde,b,li,mesg,basari){
  if(api.bosMu(b))return;
  var bitti=api.mesgul(b,mesg);satirNot(li,'');
  cagir(yakinYol(p,ne),'POST',govde).then(function(j){
    bitti();
    if(j._s===200&&j.post){if(ne==='edit')metinSurum[String(p.id)]=(metinSurum[String(p.id)]||0)+1;yakinBitti(j,basari);return}
    yakinHata(li,j);
  });
}
function yakinOnizle(p,pn,li){
  var y=el('p','ince',L('Yükleniyor…','Loading…'));pn.appendChild(y);
  var no=pn._no=(pn._no||0)+1; // geç gelen eski /view yanıtı sonradan açılan paneli ezmesin
  metinAl(p).then(function(j){
    if(pn.hidden||pn._no!==no)return;pn.textContent='';
    if(j._s!==200){if(li._kapat)li._kapat(pn._don);yakinHata(li,j);return}
    var kap=guvenliUrl(j.cover_url);
    if(kap&&/^https:\/\/images\.pexels\.com\//.test(kap)){
      var f=el('figure','cms-yakin-kapak');f.appendChild(el('img',null,null,{src:kap,alt:'',loading:'lazy',referrerpolicy:'no-referrer'}));
      if(j.cover_credit)f.appendChild(el('figcaption','ince',str(j.cover_credit)));pn.appendChild(f);
    }
    pn.appendChild(el('h3','cms-h4',str(j.title)||L('(başlıksız)','(untitled)')));
    pn.appendChild(mdOnizle(str(j.markdown)));
  });
}
/* obux11 G8.1: önizleme işlenmiş metin (pre yok). Dilbilgisi W mdBlocks ile aynı (cms-providers.js): # başlık, paragraf, - * + ve 1. listeler,
   > alıntı, ``` kod, ---. Yalnız createElement + textContent (innerHTML yok, CSP): ham HTML (<img onerror> dahil) düz metin kalır.
   Başlıklar panelin h3'ünün altında: en üst düzey h4, düzey atlanmaz (en çok h6); başlık sayısı Markdown'dakiyle aynı. Satır içi
   **kalın**, *eğik* / _eğik_, `kod`; bağlantı tıklanmaz, metni kalır (studyo-blog.js önizlemesi gibi). Uzun metin kutuda kayar: kutu
   klavyeyle odaklanır (tabindex 0, adlı bölge) */
function mdBloklar(md){
  var S=str(md).replace(/\r\n?/g,'\n').split('\n'),B=[],par=[],liste=null,alinti=null,m;
  function pB(){if(par.length){B.push({t:'p',x:par.join(' ')});par=[]}}
  function lB(){if(liste){B.push(liste);liste=null}}
  function aB(){if(alinti){B.push({t:'q',x:alinti.join(' ')});alinti=null}}
  function hepsi(){pB();lB();aB()}
  for(var i=0;i<S.length;i++){
    var r=S[i];
    if((m=/^\s{0,3}(`{3,}|~{3,})/.exec(r))){hepsi();var kod=[];for(i++;i<S.length&&S[i].trim().indexOf(m[1])!==0;i++)kod.push(S[i]);B.push({t:'kod',x:kod.join('\n')});continue}
    if(!r.trim()){hepsi();continue}
    if((m=/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(r))){hepsi();B.push({t:'h',n:m[1].length,x:m[2]});continue}
    if(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(r)){hepsi();B.push({t:'hr'});continue}
    if((m=/^\s{0,3}>\s?(.*)$/.exec(r))){pB();lB();(alinti=alinti||[]).push(m[1]);continue}
    var ul=/^\s*[-*+]\s+(.*)$/.exec(r),ol=ul?null:/^\s*\d{1,9}[.)]\s+(.*)$/.exec(r);
    if(ul||ol){pB();aB();var t=ul?'ul':'ol';if(liste&&liste.t!==t)lB();(liste=liste||{t:t,o:[]}).o.push((ul||ol)[1]);continue}
    if(liste&&/^\s+\S/.test(r)){liste.o[liste.o.length-1]+=' '+r.trim();continue}
    lB();aB();par.push(r.trim());
  }
  hepsi();return B;
}
/* inceleme #6: satır içi W mdSpans / emph ile aynı iki geçiş: önce bağlantı (W deseni; adres parantez ve boşluk içermez, yoksa düz metin),
   metni vurgu geçişinden geçer; snake_case içindeki _…_ eşleşmesi bütünüyle atlanır (W emph `continue` gibi) */
var MD_BAG=/\[([^\]\n]{1,300})\]\(\s*<?([^\s()<>]{1,2000})>?(?:\s+"[^"\n]*")?\s*\)/g;
var MD_SATIR=/`([^`\n]+)`|(\*\*|__)(\S(?:[\s\S]*?\S)?)\2|(\*|_)(\S(?:[\s\S]*?\S)?)\4/g;
function mdSatir(k,s){
  var re=new RegExp(MD_BAG.source,'g'),i=0,m;
  while((m=re.exec(s))){mdVurgu(k,s.slice(i,m.index));mdVurgu(k,m[1]);i=re.lastIndex}
  mdVurgu(k,s.slice(i));
  return k;
}
function mdVurgu(k,s){
  var re=new RegExp(MD_SATIR.source,'g'),i=0,m;
  while((m=re.exec(s))){
    if(m[4]==='_'&&/\w/.test(s.charAt(m.index-1)||''))continue;
    if(m.index>i)k.appendChild(d.createTextNode(s.slice(i,m.index)));
    if(m[1]!=null)k.appendChild(el('code',null,m[1]));
    else if(m[2])mdVurgu(k.appendChild(el('strong')),m[3]);
    else mdVurgu(k.appendChild(el('em')),m[5]);
    i=re.lastIndex;
  }
  if(i<s.length)k.appendChild(d.createTextNode(s.slice(i)));
  return k;
}
function mdOnizle(md){
  var k=el('div','cms-yakin-metin',null,{tabindex:'0',role:'region','aria-label':L('Yazının metni','Post text')}),B=mdBloklar(md),en=7,once=3;
  B.forEach(function(b){if(b.t==='h'&&b.n<en)en=b.n});
  B.forEach(function(b){
    var e;
    if(b.t==='h'){var n=Math.min(6,4+b.n-en,once+1);once=n;e=mdSatir(el('h'+n),b.x)}
    else if(b.t==='ul'||b.t==='ol'){e=el(b.t);b.o.forEach(function(x){e.appendChild(mdSatir(el('li'),x))})}
    else if(b.t==='q')e=mdSatir(el('blockquote'),b.x);
    else if(b.t==='hr')e=el('hr');
    else if(b.t==='kod')e=ekle(el('div','cms-md-kod'),el('code',null,b.x));
    else e=mdSatir(el('p'),b.x);
    k.appendChild(e);
  });
  return k;
}
function yakinDuzenle(p,pn,li){
  var y=el('p','ince',L('Yükleniyor…','Loading…'));pn.appendChild(y);
  var no=pn._no=(pn._no||0)+1; // geç gelen eski /view yanıtı sonradan açılan paneli ezmesin
  /* düzenleme hep taze metinle açılır (önbellek değil): başka sekmede değişen yazının üstüne eskisi kaydedilmesin */
  cagir(yakinYol(p,'view'),'POST',{}).then(function(j){
    if(j._s===200)metinKoy(p,j);
    if(pn.hidden||pn._no!==no)return;pn.textContent='';
    if(j._s!==200){if(li._kapat)li._kapat(pn._don);yakinHata(li,j);return}
    var bi=el('input','kutu',null,{id:uid('baslik'),type:'text',maxlength:'300',required:''});bi.value=str(j.title);
    var mt=el('textarea','kutu cms-yakin-alan',null,{id:uid('metin'),rows:'14',maxlength:String(YAKIN_MAX),required:''});mt.value=str(j.markdown);
    /* obux11 G8.1: alan adı "Yazı", altında biçim ipucu (aria-describedby) */
    var bh=panelAlan(pn,L('Başlık','Title'),bi),mh=panelAlan(pn,L('Yazı','Post'),mt,L('Başlıklar için satır başına ## yaz.','Start a line with ## to make a heading.'));pn._alan={title:{g:bi,h:bh},markdown:{g:mt,h:mh}};
    /* obux11 G8.2: kirli = alanlar açılıştaki değerden farklı (textarea satır sonlarını kendisi düzelttiği için karşılaştırma alanın değeriyle) */
    var b0=bi.value,m0=mt.value;pn._kirli=function(){return bi.value!==b0||mt.value!==m0};
    var kb=el('button','btn btn-ana btn-kucuk',L('Kaydet','Save'),{type:'button','data-birincil':''});
    kb.addEventListener('click',function(){
      var t=bi.value.trim(),m=mt.value;hataYaz(bi,bh,'');hataYaz(mt,mh,'');
      if(!t||t.length>300){hataYaz(bi,bh,L('Başlık boş olamaz ve en çok 300 karakter olabilir.','The title can’t be empty and can be at most 300 characters.'));bi.focus();return}
      if(!m.trim()){hataYaz(mt,mh,L('Yazı boş olamaz.','The post can’t be empty.'));mt.focus();return}
      yakinCagir(p,'edit',{title:t,markdown:m},kb,li,L('Kaydediliyor…','Saving…'),L('Değişiklikler kaydedildi.','Changes saved.'));
    });
    /* G8.2: ayakta Kaydet + Vazgeç (site kartı ayar formuyla aynı sıra); Vazgeç kirliyse onay sorar, odak paneli açan düğmeye döner */
    var vz=el('button','btn btn-cizgi btn-kucuk',L('Vazgeç','Cancel'),{type:'button'});
    vz.addEventListener('click',function(){if(li._birak)li._birak(function(){if(li._kapat)li._kapat(pn._don)});else if(li._kapat)li._kapat(pn._don)});
    pn.appendChild(ekle(el('div','eylemler'),kb,vz));
    /* menüden açıldı: odak başlık alanında */
    if(pn._don&&pn._don.getAttribute&&(pn._don.getAttribute('data-eylem')==='diger'||pn._don.hasAttribute('data-sahne-eylem')))bi.focus();
  });
}
function yakinErtele(p,pn,li){
  var su=Date.now(),t=zamanCoz(p.publish_at);
  var g=el('input','kutu',null,{id:uid('zaman'),type:'datetime-local',min:yerelGirdi(su),max:yerelGirdi(su+30*864e5),step:'60'});
  g.value=yerelGirdi(t?Math.max(t.getTime(),su):su+864e5);
  var gh=panelAlan(pn,L('Yeni yayın zamanı (İstanbul saati)','New publish time (Istanbul time)'),g);pn._alan={at:{g:g,h:gh}};
  var kb=el('button','btn btn-ana btn-kucuk',L('Zamanı kaydet','Save time'),{type:'button','data-birincil':''});
  kb.addEventListener('click',function(){
    var v=str(g.value);hataYaz(g,gh,'');
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)){hataYaz(g,gh,L('Bir tarih ve saat seç.','Pick a date and time.'));g.focus();return}
    var at=v+':00+03:00',ms=Date.parse(at);
    if(!(ms>Date.now()-6e4&&ms<=Date.now()+30*864e5)){hataYaz(g,gh,L('Şu andan sonra ve en çok 30 gün içinde bir zaman seç.','Pick a time after now and within 30 days.'));g.focus();return}
    yakinCagir(p,'reschedule',{at:at},kb,li,L('Kaydediliyor…','Saving…'),L('Yayın zamanı güncellendi.','Publish time updated.'));
  });
  pn.appendChild(ekle(el('div','eylemler'),kb));
  g.focus();
}
/* Faz 11 C3: "Şimdi paylaş" / "Atla" onayı kit diyaloğunda (ckOdak.onayDialog, odak Diğer'e döner); kit yoksa satır içi panel.
   obux6: tetikleyici "Diğer" (aria-expanded'ı kitin); onay sürerken liste yeniden çizildiyse istek yeni satırdaki aynı düğmeyle gider */
function yakinOnay(b,o,git,yedek){
  var O=window.ckOdak;if(!(O&&O.onayDialog&&window.ck&&window.ck.onayla)){yedek();return}
  O.onayDialog({baslik:o.baslik,metin:o.metin+(o.ek?' '+o.ek:''),tamam:o.tamam,iptal:L('Vazgeç','Cancel'),tehlike:!!o.tehlike,donus:b}).then(function(ok){if(!ok)return;var x=tazeDugme(b);if(x)git(x)});
}
function yakinSimdiOnay(p,s){
  var m=L('Bu yazı planlanan saati beklemeden şimdi '+(p.mode==='publish'?'sitende yayınlanacak':'sitene taslak olarak gönderilecek')+'.','This post will '+(p.mode==='publish'?'be published on your site':'be sent to your site as a draft')+' now instead of waiting for its scheduled time.');
  /* obux4 N3: ek metin site durumuna göre; duraklatılmış ile bağlantı sorunlu site ayrı */
  var ek=!s?'':s.state==='duraklatildi'?L('Site duraklatılmış olsa da yalnız bu yazı gönderilir; otomatik plan duraklatılmış kalır.','Even though the site is paused, only this post is sent; the automatic schedule stays paused.')
    :s.state==='hata'?L('Bağlantıda sorun olduğu için gönderim başarısız olabilir; önce site kartındaki bağlantı durumuna bak.','Because of a connection problem, sending may fail; check the connection status on the site card first.'):'';
  return {baslik:L('Şimdi paylaşılsın mı?','Post it now?'),metin:m,ek:ek,tamam:L('Evet, şimdi paylaş','Yes, publish now')};
}
/* W SITE_FATAL: site "hata" durumunda ve hata kalıcı (anahtar reddedildi / izin yok) */
function siteBozuk(s){return !!s&&s.state==='hata'&&!!SITE_FATAL[str(s.last_error)]}
function yakinSimdiGit(p,b,li){yakinCagir(p,'now',{},b,li,L('Gönderiliyor…','Sending…'),L('Yazı gönderim sırasına alındı; birkaç dakika içinde sitende olur.','The post is queued; it will be on your site within a few minutes.'))}
function yakinAtlaOnay(p){
  return {baslik:L('Yazı atlansın mı?','Skip this post?'),metin:p.state==='uretiliyor'?L('Bu yazı atlanacak ve yazı hakkın geri verilecek. Emin misin?','This post will be skipped and the post credit returned to you. Are you sure?'):L('Bu yazı atlanacak ve gönderilmeyecek. Hak geri verilmez. Emin misin?','This post will be skipped and won’t be sent. The credit isn’t returned. Are you sure?'),tamam:L('Evet, atla','Yes, skip'),tehlike:true};
}
function yakinAtlaGit(p,b,li){yakinCagir(p,'skip',{},b,li,L('Atlanıyor…','Skipping…'),L('Yazı atlandı.','Post skipped.'))}
function yakinSimdi(p,pn,li,s){
  var o=yakinSimdiOnay(p,s);pn.appendChild(el('p',null,o.metin));
  if(o.ek)pn.appendChild(el('p','ince',o.ek));
  var eb=el('button','btn btn-ana btn-kucuk',o.tamam,{type:'button','data-birincil':''});
  eb.addEventListener('click',function(){yakinSimdiGit(p,eb,li)});
  pn.appendChild(ekle(el('div','eylemler'),eb));eb.focus();
}
function yakinAtla(p,pn,li){
  var o=yakinAtlaOnay(p);pn.appendChild(el('p',null,o.metin));
  var eb=el('button','btn btn-tehlike btn-kucuk',o.tamam,{type:'button'});
  eb.addEventListener('click',function(){yakinAtlaGit(p,eb,li)});
  pn.appendChild(ekle(el('div','eylemler'),eb));eb.focus();
}

/* ---- örnek mod (istek gönderilmez) ---- obux10: örnek site ve yazı adları TR/EN (kilit önizlemesi de kullanır) */
var ORNEK_VERI=null;
function ornekVeri(){
  if(ORNEK_VERI)return ORNEK_VERI;
  var simdi=Date.now(),gun=864e5;
  function dz2(ms){return new Date(ms).toISOString().slice(0,19).replace('T',' ')}
  ORNEK_VERI={ok:true,
    providers:[
      {id:'wordpress',name:'WordPress',auth:'key',ready:true,notes_tr:'Kendi sunucundaki WordPress 5.6 ve üstü. Site https ile açılmalı.',notes_en:'Self-hosted WordPress 5.6 or later. The site must use https.',fields:[
        {key:'site_url',label_tr:'Site adresi',label_en:'Site address',type:'url',required:true,placeholder:'https://ornek.com',help_tr:'Tarayıcıda sitenin açıldığı adres.',help_en:'The address your site opens at.'},
        {key:'username',label_tr:'Kullanıcı adı',label_en:'Username',type:'text',required:true,help_tr:'wp-admin girişinde kullandığın kullanıcı adı.',help_en:'The username you use to sign in to wp-admin.'},
        {key:'app_password',label_tr:'Uygulama şifresi',label_en:'Application password',type:'secret',required:true,help_tr:'wp-admin’e gir.\nKullanıcılar > Profil sayfasını aç.\nUygulama Şifreleri bölümünde bir ad yaz ve Ekle’ye bas.\nGösterilen şifreyi kopyala; yalnız bir kez gösterilir.',help_en:'Sign in to wp-admin.\nOpen Users > Profile.\nIn Application Passwords, enter a name and click Add.\nCopy the password shown; it appears only once.'}]},
      {id:'webflow',name:'Webflow',auth:'key',ready:true,notes_tr:'Webflow’da CMS planı gerekir.',notes_en:'Webflow needs a CMS plan.',fields:[
        {key:'token',label_tr:'Site API anahtarı',label_en:'Site API token',type:'secret',required:true,help_tr:'Site ayarları > Apps & integrations > API access.',help_en:'Site settings > Apps & integrations > API access.'}]},
      {id:'ghost',name:'Ghost',auth:'key',ready:true,notes_tr:'Ghost(Pro) Starter planında Admin API yoktur.',notes_en:'Ghost(Pro) Starter has no Admin API.',fields:[
        {key:'admin_url',label_tr:'Admin API adresi',label_en:'Admin API URL',type:'url',required:true,placeholder:'https://blog.ornek.com'},
        {key:'admin_key',label_tr:'Admin API anahtarı',label_en:'Admin API key',type:'secret',required:true}]},
      {id:'shopify',name:'Shopify',auth:'key',ready:true,fields:[
        {key:'shop',label_tr:'Mağaza alan adı',label_en:'Store domain',type:'text',required:true,placeholder:'magaza.myshopify.com'},
        {key:'token',label_tr:'Admin API anahtarı',label_en:'Admin API token',type:'secret',required:true}]},
      {id:'hubspot',name:'HubSpot',auth:'key',ready:true,fields:[
        {key:'api_key',label_tr:'Service key',label_en:'Service key',type:'secret',required:true}]},
      {id:'wix',name:'Wix',auth:'key',ready:true,fields:[
        {key:'api_key',label_tr:'API anahtarı',label_en:'API key',type:'secret',required:true},
        {key:'site_id',label_tr:'Site ID',label_en:'Site ID',type:'text',required:true}]},
      {id:'github',name:'GitHub (statik site)',auth:'key',ready:true,fields:[
        {key:'owner',label_tr:'Sahip (kullanıcı/kuruluş)',label_en:'Owner (user/org)',type:'text',required:true},
        {key:'repo',label_tr:'Depo',label_en:'Repository',type:'text',required:true},
        {key:'token',label_tr:'Fine-grained token',label_en:'Fine-grained token',type:'secret',required:true}]},
      {id:'cloudflare',name:'Cloudflare Pages',auth:'key',ready:true,stored_as:'github',notes_tr:'',notes_en:'',fields:[
        {key:'owner',label_tr:'Sahip (kullanıcı/kuruluş)',label_en:'Owner (user/org)',type:'text',required:true,help_tr:'github.com/<sahip>/<depo> adresindeki sahip adı.',help_en:'The owner in github.com/<owner>/<repo>.'},
        {key:'repo',label_tr:'Depo',label_en:'Repository',type:'text',required:true,help_tr:'github.com/<sahip>/<depo> adresindeki depo adı.',help_en:'The repository in github.com/<owner>/<repo>.'},
        {key:'token',label_tr:'Fine-grained token',label_en:'Fine-grained token',type:'secret',required:true},
        {key:'branch',label_tr:'Dal',label_en:'Branch',type:'text',required:false,placeholder:'main'},
        {key:'base_url',label_tr:'Pages site adresi',label_en:'Pages site address',type:'text',required:false,placeholder:'https://site.pages.dev'}]},
      {id:'ideasoft',name:'IdeaSoft',auth:'oauth',ready:true,fields:[
        {key:'store',label_tr:'Mağaza adresi',label_en:'Store address',type:'url',required:true,placeholder:'https://magaza.myideasoft.com',help_tr:'Mağazanın açıldığı adres.',help_en:'The address your store opens at.'}]},
      {id:'wpcom',name:'WordPress.com',auth:'oauth',ready:false,reason:'not_ready',fields:[]}
    ],
    unsupported:[
      {id:'ikas',name:'ikas',reason_tr:'ikas API’sinde blog yazısı oluşturma yok.',reason_en:'The ikas API has no way to create blog posts.'},
      {id:'ticimax',name:'Ticimax',reason_tr:'Ticimax servislerinde blog işlemi yok.',reason_en:'Ticimax services have no blog operations.'}],
    error_help:{},
    sites:[{id:1,platform:'wordpress',label:L('Örnek Blog','Sample Blog'),base_url:'https://ornek.com',hint:'a1b2',state:'aktif',last_error:null,auto_publish:0,per_week:2,days:[2,4],hour:9,lang:EN?'en':'tr',length:'medium',tone:'samimi',brief:'',topics:[L('LinkedIn içerik takvimi','LinkedIn content calendar'),L('B2B satış','B2B sales')],choices:{},next_run_at:dz2(simdi+gun),created_at:dz2(simdi-5*gun)}],
    posts:[
      {id:13,cms_site_id:1,title:'',state:'uretiliyor',mode:'draft',remote_url:null,last_error:null,created_at:dz2(simdi),publish_at:dz2(simdi+3*gun),has_content:false},
      {id:12,cms_site_id:1,title:L('B2B şirketler için LinkedIn sayfası nasıl büyütülür?','How can B2B companies grow their LinkedIn page?'),state:'hazir',mode:'draft',remote_url:null,last_error:null,created_at:dz2(simdi-36e5),publish_at:dz2(simdi+gun),has_content:true},
      {id:11,cms_site_id:1,title:L('LinkedIn içerik takvimi nasıl hazırlanır?','How to build a LinkedIn content calendar'),state:'gonderildi',mode:'draft',remote_url:'https://ornek.com/?p=42',last_error:null,created_at:dz2(simdi-2*gun)},
      {id:10,cms_site_id:1,title:L('B2B satışta sosyal medya','Social media in B2B sales'),state:'basarisiz',mode:'draft',remote_url:null,last_error:'timeout',created_at:dz2(simdi-4*gun)},
      {id:9,cms_site_id:1,title:'',state:'kota',mode:'draft',remote_url:null,last_error:null,created_at:dz2(simdi-30*gun)},
      {id:8,cms_site_id:1,title:L('Instagram’da B2B hikâye fikirleri','B2B story ideas for Instagram'),state:'yayinlandi',mode:'publish',remote_url:'https://ornek.com/?p=40',last_error:null,created_at:dz2(simdi-35*gun),content_deleted:true}],
    limits:{sites:1,used:1,per_week_max:3,plan_required:null},quota:{lb_used:2,lb_limit:8}};
  return ORNEK_VERI;
}
function ornekIstek(yol,yontem,govde){
  var v=ornekVeri(),j,m;
  function yan(o,s){o._s=s||200;return o}
  if(yol==='/app/cms'&&yontem==='GET')j=yan(JSON.parse(JSON.stringify(v)));
  else if(yol==='/app/cms/probe')j=govde.platform==='webflow'?yan({ok:true,account:{name:'Örnek Webflow',url:'https://ornek.webflow.io'},options:{
      collection:{label_tr:'Koleksiyon',label_en:'Collection',required:true,items:[{id:'c1',label:'Blog Posts'},{id:'c2',label:'News'}]},
      body_field:{label_tr:'Yazı alanı (Rich text)',label_en:'Body field (Rich text)',required:true,items:[{id:'f1',label:'Post Body',parent:'c1'},{id:'f2',label:'Content',parent:'c2'}]},
      image_field:{label_tr:'Kapak görseli alanı',label_en:'Cover image field',required:false,items:[{id:'i1',label:'Main Image',parent:'c1'}]}}})
    :yan({ok:true,account:{name:'Örnek Blog',url:str(govde.inputs&&govde.inputs.site_url)||'https://ornek.com'},options:{category:{label_tr:'Kategori',label_en:'Category',required:false,items:[{id:'1',label:'Genel'},{id:'5',label:'Pazarlama'}]}}});
  else if((yol==='/app/cms/connect'||yol==='/app/cmsoauth/start'||/\/settings$/.test(yol))&&+((govde&&govde.settings)||govde||{}).per_week>v.limits.per_week_max)j=yan({error:'plan_frequency',max:v.limits.per_week_max},403);
  else if(yol==='/app/cms/connect'){if(v.sites.filter(function(s){return s.state!=='kaldirildi'}).length>=v.limits.sites)j=yan({error:'site_limit'},403);
    else{var st=govde.settings||{},gp=saglayici(govde.platform),gi=govde.inputs||{},s={id:Date.now(),platform:(gp&&gp.stored_as)||govde.platform,provider:govde.platform,label:st.label||platAd(govde.platform),base_url:str(gi.site_url||gi.base_url)||null,hint:'9z8y',state:'aktif',last_error:null,auto_publish:st.auto_publish?1:0,per_week:st.per_week,days:st.days,hour:st.hour,lang:st.lang,length:st.length,tone:st.tone,brief:st.brief,topics:st.topics,choices:govde.choices,next_run_at:new Date(Date.now()+2*864e5).toISOString(),created_at:new Date().toISOString()};
      v.sites.unshift(s);v.limits.used+=1;j=yan({ok:true,site:JSON.parse(JSON.stringify(s))})}}
  else if(yol==='/app/cmsoauth/start')j=yan({ok:true,url:'https://example.com/oauth'});
  else if(yol==='/app/cmsoauth/finish'){if(!/^[A-Za-z0-9_-]{43}$/.test(str(govde&&govde.ticket)))j=yan({error:'forbidden'},403);
    else if(v.sites.filter(function(s){return s.state!=='kaldirildi'}).length>=v.limits.sites)j=yan({error:'site_limit'},403);
    else{var so={id:Date.now(),platform:'wpcom',label:'Örnek WordPress.com',base_url:'https://ornek.wordpress.com',hint:null,state:'aktif',last_error:null,auto_publish:0,per_week:1,days:[2],hour:10,lang:'tr',length:'medium',tone:null,brief:null,topics:[],next_run_at:new Date(Date.now()+2*864e5).toISOString(),created_at:new Date().toISOString()};
      v.sites.unshift(so);v.limits.used+=1;j=yan({ok:true,site:JSON.parse(JSON.stringify(so))})}}
  else if((m=/^\/app\/cmsposts\/([^/]+)\/(view|edit|skip|now|reschedule)$/.exec(yol))){var py=null;v.posts.forEach(function(x){if(String(x.id)===m[1])py=x});
    if(!py)j=yan({error:'not_found'},404);
    else if(m[2]==='skip'){if(py.state!=='hazir'&&py.state!=='uretiliyor')j=yan({error:'bad_input',field:'state'},400);else{if(py.state==='uretiliyor')v.quota.lb_used=Math.max(0,v.quota.lb_used-1);py.state='iptal';j=yan({ok:true,post:JSON.parse(JSON.stringify(py))})}}
    else if(py.state!=='hazir')j=yan({error:'bad_input',field:'state'},400);
    else if(m[2]==='view'){if(!py._md)py._md=L('## LinkedIn sayfası neden önemli?\n\nB2B alıcılar karar vermeden önce şirket sayfana bakar. Bu örnek yazı, önizleme ve düzenlemenin nasıl göründüğünü gösterir.\n\n## Ne sıklıkla paylaşmalı?\n\nHaftada iki-üç düzenli gönderi çoğu ekip için yeterlidir.','## Why does your LinkedIn page matter?\n\nB2B buyers check your company page before they decide. This sample post shows how preview and editing look.\n\n## How often should you post?\n\nTwo or three steady posts a week are enough for most teams.');j=yan({ok:true,post:JSON.parse(JSON.stringify(py)),title:py.title,markdown:py._md,cover_url:null,cover_credit:null})}
    else if(m[2]==='edit'){py.title=str(govde.title).slice(0,300);py._md=str(govde.markdown);j=yan({ok:true,post:JSON.parse(JSON.stringify(py))})}
    else if(m[2]==='now'){var sn2=null;v.sites.forEach(function(x){if(x.id===py.cms_site_id)sn2=x});if(sn2&&sn2.state==='kaldirildi')j=yan({error:'site_state',state:sn2.state},409);else{py.send_now=1;py.publish_at=new Date().toISOString().slice(0,19).replace('T',' ');j=yan({ok:true,post:JSON.parse(JSON.stringify(py))})}}
    else{var at=Date.parse(str(govde.at));if(!(at>Date.now()-6e4&&at<=Date.now()+30*864e5))j=yan({error:'bad_input',field:'at'},400);else{py.publish_at=new Date(at).toISOString().slice(0,19).replace('T',' ');j=yan({ok:true,post:JSON.parse(JSON.stringify(py))})}}}
  else if((m=/^\/app\/cmsposts\/([^/]+)\/retry$/.exec(yol))){var p=null;v.posts.forEach(function(x){if(String(x.id)===m[1])p=x});if(p){p.state='gonderildi';p.last_error=null;p.remote_url='https://ornek.com/?p=43'}j=p?yan({ok:true,post:JSON.parse(JSON.stringify(p))}):yan({error:'not_found'},404)}
  else if((m=/^\/app\/cms\/([^/]+)\/(settings|run|pause|resume|disconnect)$/.exec(yol))){
    var s2=null;v.sites.forEach(function(x){if(String(x.id)===m[1])s2=x});
    if(!s2)j=yan({error:'not_found'},404);
    else if(m[2]==='settings'){Object.keys(govde||{}).forEach(function(k){s2[k]=govde[k]});if(govde&&'auto_publish' in govde)s2.auto_publish=govde.auto_publish?1:0;j=yan({ok:true,site:JSON.parse(JSON.stringify(s2))})}
    else if(m[2]==='run'){var gun=new Date(Date.now()+108e5).toISOString().slice(0,10);
      if(s2.state!=='aktif')j=yan({error:'site_state',state:s2.state},409);
      else if(v.quota.lb_used>=v.quota.lb_limit)j=yan({error:'quota'},402);
      else if(s2._elle===gun)j=yan({error:'daily_limit'},429);
      else{s2._elle=gun;v.quota.lb_used+=1;var np={id:Date.now(),cms_site_id:s2.id,title:'',state:'uretiliyor',mode:s2.auto_publish?'publish':'draft',remote_url:null,last_error:null,created_at:new Date().toISOString()};v.posts.unshift(np);j=yan({ok:true,post:JSON.parse(JSON.stringify(np))})}}
    else{s2.state=m[2]==='pause'?'duraklatildi':m[2]==='resume'?'aktif':'kaldirildi';if(m[2]==='disconnect'){s2.hint=null;v.limits.used=Math.max(0,v.limits.used-1)}
      var tas=[];if(m[2]==='resume')v.posts.forEach(function(x){var t=Date.parse(str(x.publish_at).replace(' ','T')+'Z');if(x.cms_site_id===s2.id&&x.state==='hazir'&&!x.send_now&&!(t>Date.now()))tas.push(x)});
      tas.forEach(function(x,i){x.publish_at=new Date(Date.now()+(i+1)*864e5).toISOString().slice(0,19).replace('T',' ')});
      j=yan({ok:true,site:JSON.parse(JSON.stringify(s2)),moved:tas.length,moved_first:tas.length?tas[0].publish_at:null})}
  }else j=yan({error:'not_found'},404);
  return new Promise(function(r){setTimeout(function(){r(j)},400)});
}
})();
