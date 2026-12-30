/* Stüdyo kabuğu (A8-S2): üst çubuk (hak, tema, hesap), üretim akışı (Turnstile, hak, hata, duvar), teklif ve bekleme listesi.
   Sayfa modülleri (studyo-linkedin.js, studyo-blog.js, studyo-medya.js) Studyo.kaydet(cfg) ile bağlanır.
   Sözleşme: sunucunun üretim uçları (/gen/linkedin|blog|video|refine|quota|event) + /submit. Satır içi stil/betik yok (CSP).
   Metinler T(tr,en) ile iki dilli yazılır; smc-en.js yalnız smc-ses.js metinleri için yüklü kalır. */
(function(){'use strict';
var d=document,root=d.documentElement,EN=root.lang==='en';
function T(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
function el(t,c,icerik){var e=d.createElement(t);if(c)e.className=c;if(icerik!=null)e.textContent=icerik;return e}
function metaAl(n){var m=$('meta[name="'+n+'"]');return m?(m.getAttribute('content')||'').trim():''}
var API=metaAl('api-base').replace(/\/+$/,''),TS=metaAl('turnstile-sitekey'),T0=Date.now();
var JETON_YOL=/^\/gen\/(linkedin|instagram|refine|hakem|blog|video|aivideo|quota|stock\/use)$/,GOVDE_MAX=12288,STIL_MAX=3000,KONU_MAX=300;
var D={anon:null,left:null,cap:3,reset:'',hakScope:'user',hakBilinmez:true,acik:false,rid:null,deneme:0,kartVar:false,
  view:'',hata:'',scope:'',mesgul:false,istek:0,yakinda:false,ac:null,vazgec:false,son:null,sonGovde:null};
var cfg=null,uretEsitle=function(){};

/* ---- metinler (EN karşılıkları smc-en.js sözlüğünden) ---- */
/* dalga3d: başlıklar (b) noktasız; konu alanının altında gövdeyle birleşince cümle olur (hataCumle) */
var HATA={
  bad_input:{b:T('Gönderdiğin bilgi kabul edilmedi','What you sent wasn’t accepted'),m:T('Konuyu kontrol edip yeniden dene.','Check the topic and try again.'),e:'duzenle'},
  /* gkux5 DG-A6-2: field konu/amaç/örnek metin dışında (length, kind, sector, tone, lang…): kullanıcının düzelteceği alan yok, sayfa yenilenir (origin yolu) */
  bad_input_alan:{b:T('Gönderdiğin bilgi kabul edilmedi','What you sent wasn’t accepted'),m:T('Sayfayı yenileyip yeniden dene.','Refresh the page and try again.'),e:'yenile',kod:'bad_input'},
  origin:{b:T('Bir sorun oldu','Something went wrong'),m:T('Sayfayı yenileyip yeniden dene.','Refresh the page and try again.'),e:'yenile'},
  bot:{b:T('Doğrulama tamamlanamadı','The check couldn’t be completed'),m:T('Doğrulamayı yeniledik; yeniden dene. Bir uygulamanın içindeki tarayıcıdaysan sayfayı Safari ya da Chrome’da aç.','We’ve reset it; try again. If you’re in a browser inside another app, open the page in Safari or Chrome.'),e:'sunucu'},
  refused:{b:T('Bu konuyla taslak üretilemedi, konuyu değiştir','No drafts could be written for this topic; change the topic'),m:T('Konuyu başka sözcüklerle ya da başka bir açıdan yaz.','Put it in other words or take another angle.'),e:'duzenle'},
  /* kv2ux9 (5.1): üretim hatasında ne olduğu başlıkta, sonraki adım gövdede; hak satırı e'den gelir, aynı */
  llm_fail:{b:T('Taslak yazılamadı','We couldn’t write the draft'),m:T('Yapay zekâ yanıt vermedi. Konun duruyor; yeniden deneyebilirsin.','The AI didn’t respond. Your topic is still here; you can try again.'),e:'sunucu'},
  llm_busy:{b:T('Yoğunluk var, 1 dakika sonra dene','It’s busy right now; try again in a minute'),m:'',e:'sunucu'},
  ag:{b:T('Bağlantı yok','No connection'),m:T('İnternete bağlanınca yeniden dene.','Try again once you’re online.'),e:'istemci'},
  zaman:{b:T('Yanıt gelmedi','No response came back'),m:T('Konun duruyor; yeniden deneyebilirsin.','Your topic is still here; you can try again.'),e:'istemci'},
  genel:{b:T('Bir sorun oldu','Something went wrong'),m:T('Biraz sonra yeniden dene.','Try again a bit later.'),e:'sunucu'}
};
/* L12: döküm hücresi yer tutucuları: YEN = günlük yenilenme (gece yarısı + kalan süre), AY_YEN = aylık hakkın somut yenilenme tarihi
   (hak-cip.js ayYenile ile aynı hesap), BITIS = deneme bitişi. e = duvarın eylemi (duvarEylem): giris → kayıt + giriş, planlar → Planları karşılaştır.
   "Sınır" hücreleri kalktı (başlık ve metin aynı şeyi söylüyordu); bağlantılar döküm hücresinden düğmeye taşındı. */
var YEN='{YEN}',AY_YEN='{AY_YEN}';
var DUVAR={
  global:{h:T('Bugünkü kapasite doldu','Today’s capacity is full'),b:T('Bugünkü kapasite doldu.','Today’s capacity is full.'),
    m:T('Bu senin kullanımınla ilgili değil: aracın bugünkü toplam üretim payı bitti. Gece yarısı yenilenir.','This isn’t about your usage: the tool’s total share for today has run out. It renews at midnight.'),
    d:[[T('Yenilenme','Renews'),YEN],[T('Senden istenen','Asked of you'),T('hiçbir şey','nothing')]]},
  kapasite:{h:T('Kapasite doldu','Capacity is full'),b:T('Kapasite doldu.','Capacity is full.'),
    m:T('Araç şu an yeni taslak üretemiyor. Ne zaman açılacağı henüz belli değil; daha sonra yeniden deneyebilirsin.','The tool can’t write new drafts right now. We don’t know yet when it will reopen; you can try again later.'),
    d:[[T('Yenilenme','Renews'),T('belli değil','not known yet')],[T('Senden istenen','Asked of you'),T('hiçbir şey','nothing')]]},
  /* A9b: girişli kullanıcı (plan) */
  plan:{h:T('Bu ayki hakkın doldu','This month’s allowance is used up'),b:T('Planındaki bu ayki üretim hakkını kullandın.','You’ve used this month’s generations in your plan.'),
    m:T('Hak ayın ilk günü (İstanbul saati) yenilenir. Daha fazlası için planları karşılaştırabilirsin.','It renews on the 1st of the month (Istanbul time). To get more, you can compare the plans.'),
    d:[[T('Yenilenme','Renews'),AY_YEN]],e:'planlar'},
  user:{h:T('Bugünlük bu kadar','That’s it for today'),b:T('Hesabının bugünkü üretim sınırına ulaştın.','You’ve reached your account’s generation limit for today.'),
    m:T('Bu sınır kötüye kullanıma karşı; aylık hakkın yerinde duruyor. Gece yarısı yeniden üretebilirsin.','This limit guards against abuse; your monthly allowance is untouched. You can generate again after midnight.'),
    d:[[T('Yenilenme','Renews'),YEN],[T('Senden istenen','Asked of you'),T('hiçbir şey','nothing')]]},
  yakinda:{h:T('Çok yakında','Coming soon'),b:T('Çok yakında.','Coming soon.'),m:T('Araç henüz açılmadı. Açılınca haber verelim mi?','The tool isn’t open yet. Shall we let you know when it opens?'),d:[]},
  /* A15: üretim yalnız girişli (401 login_required / quota login_required); L12 A6-1: kayıt (birincil) ve giriş (ikincil) duvarEylem'de ?r= dönüş yoluyla düğme olur */
  giris:{h:T('Üretmek için giriş yap','Sign in to generate'),b:T('Üretmek için ücretsiz kayıt ol ya da giriş yap.','Sign up for free or sign in to generate.'),
    m:T('Kayıtla 14 gün ücretsiz deneme başlar: 4 LinkedIn ve blog taslağı, 1 video ve görsel taslağı, 1 marka sesi. Girişten sonra bu sayfaya dönersin.','Signing up starts a 14-day free trial: 4 LinkedIn and blog drafts, 1 video and image draft, 1 brand voice. You’ll come back to this page after signing in.'),
    d:[],e:'giris'},
  /* A15: deneme süresi bitti (403 trial_ended ya da quota trial_ended) */
  deneme:{h:T('Deneme bitti — plan için iletişime geç','Your trial has ended — contact us for a plan'),b:T('14 günlük ücretsiz denemen sona erdi.','Your 14-day free trial has ended.'),
    m:T('Taslakların hesabında duruyor. Üretmeye devam etmek için ekipten teklif al ya da planları karşılaştır.','Your drafts stay in your account. To keep generating, get a quote from the team or compare the plans.'),
    d:[[T('Deneme','Trial'),'BITIS']],e:'planlar'},
  /* A15: deneme sürerken deneme hakkı bitti (demo planı ayda yenilenmez) */
  demo:{h:T('Deneme hakkın doldu','Your trial allowance is used up'),b:T('14 günlük denemedeki bu türden üretim hakkını kullandın.','You’ve used this kind of generation in your 14-day trial.'),
    m:T('Deneme hakkı yenilenmez. Devam etmek için ekipten teklif al ya da planları karşılaştır.','The trial allowance doesn’t renew. To keep going, get a quote from the team or compare the plans.'),
    d:[[T('Deneme','Trial'),T('4 LinkedIn+blog, 1 video+görsel','4 LinkedIn+blog, 1 video+image')],[T('Deneme bitişi','Trial ends'),'BITIS']],e:'planlar'}
};
/* A15: giriş/kayıt bağlantısı; ?r= smc-hesap.js R_RE kuralına uyarsa eklenir (giris-kapisi.js ile aynı yol biçimi) */
var DONUS_RE=/^\/(en\/?)?(hesap\/[a-z-]+|video|gorsel|visual|blog|blog-otomatik|blog-autopilot|yayin-kuyrugu|publish-queue|seo-analizi|seo-analysis|chatbot|rakip-radari|competitor-radar|ai-video|kutuphane|library|editor)?$/;
/* dalga3d: adresteki ?taslak= kimliği de dönüş yoluna girer (yalnız TASLAK_RE biçimi; smc-hesap.js donusR aynı biçimi arar) */
function hesapYol(kayit){var y=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/'),b=EN?(kayit?'/en/hesap/register':'/en/hesap/login'):(kayit?'/hesap/kayit':'/hesap/giris'),t='';
  try{var q=new URLSearchParams(location.search);t=(q.get('taslak')||q.get('draft')||'').trim()}catch(e){}
  return DONUS_RE.test(y)?b+'?r='+encodeURIComponent(y+(/^[1-9]\d{0,14}$/.test(t)?'?taslak='+t:'')):b}
function tarihMetin(s){var t=Date.parse(s||'');if(!isFinite(t))return '';try{return new Date(t).toLocaleDateString(EN?'en-GB':'tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Istanbul'})}catch(e){return ''}}
var KAYNAK={top:'top',error:'error',limit:'limit',footer:'footer',result:'result',cap:'cap'};

/* ---- yerel depo, kimlik, gün ---- */
function depo(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
function oturumDepo(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){}return null}
function uuid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}var a=new Uint8Array(16);crypto.getRandomValues(a);a[6]=a[6]&15|64;a[8]=a[8]&63|128;var h=Array.prototype.map.call(a,function(x){return(256+x).toString(16).slice(1)}).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
/* kaux8b: anonim kimlik kuralı ve /gen/quota gövdesi giris-kapisi.js'te (window.smcHakIstek); kapı yüklenemediyse aynı kural burada (kimlik kalıcı kalır) */
function anonAl(){if(D.anon)return D.anon;var f=window.smcHakIstek;if(typeof f==='function')return(D.anon=f.anon());
  var a=depo('smc-anon');if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a||'')){a=uuid();depo('smc-anon',a)}return(D.anon=a)}
function gunAl(){try{var p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});return p.year+'-'+p.month+'-'+p.day}catch(e){return ''}}
function retAl(){var s=depo('smc-son'),b=gunAl();if(!b)return null;if(!/^\d{4}-\d\d-\d\d$/.test(s||''))return 'ret0';var f=Math.round((Date.parse(b)-Date.parse(s))/864e5);return !(f>0)?null:f===1?'ret1':f<=7?'ret2_7':'ret8'}
function dilAl(){return EN?'en':'tr'}
function oturumJeton(){var ds=[];try{ds.push(window.sessionStorage)}catch(e){}try{ds.push(window.localStorage)}catch(e){}
  for(var i=0;i<ds.length;i++){var v=null;try{v=ds[i]&&ds[i].getItem('smc-oturum')}catch(e){v=null}if(!v)continue;var t=v;
    if(v.charAt(0)==='{'){try{t=JSON.parse(v).token}catch(e){t=null}}if(typeof t==='string'&&/^[A-Za-z0-9_-]{43}$/.test(t))return t}
  return null}
/* login_required körlemesine jeton silmez (uç tek başına reddetmiş olabilir): bir kez GET /auth/me sorulur; yalnız 401'de jeton
   iki depodan silinir ve ust-hesap.js'in yerel temizliği çağrılır, 200'de jeton kalır. Duvar her iki durumda da gösterilir. */
var SINANDI=false;
function oturumSina(){if(SINANDI)return;SINANDI=true;var tk=oturumJeton();if(!tk||!API||!window.fetch)return;
  try{fetch(API+'/auth/me',{headers:{authorization:'Bearer '+tk},credentials:'omit',cache:'no-store'}).then(function(r){if(!r||r.status!==401)return;
    try{window.sessionStorage.removeItem('smc-oturum')}catch(e){}try{window.localStorage.removeItem('smc-oturum')}catch(e){}
    try{if(typeof window.smcYerelTemizle==='function')window.smcYerelTemizle()}catch(e){}},function(){})}catch(e){}}
/* A9b: girişliyken (plan basic|pro|enterprise) yanıt month taşır; left = aylık (bu sayfanın türü) ∧ kullanıcı günlük ∧ global.
   Quota tür bilmez (iki türün büyüğünü verir); sayfanın türü cfg.yol'dan, kalan buradan daraltılır. */
var AY_TUR={'/gen/linkedin':'linkedin_blog','/gen/blog':'linkedin_blog','/gen/video':'video_gorsel','/gen/instagram':'video_gorsel','/gen/aivideo':'video_gorsel'};
/* 23.12: ek hak (panelden, month.X.ek) plan hakkına eklenir; yönetici (month.X.limit null + sinirsiz) daraltılmaz (null) */
function ayBilgi(){var k=cfg?AY_TUR[cfg.yol]:'linkedin_blog',a=k&&D.ay&&D.ay[k];if(!a||typeof a.limit!=='number'||typeof a.used!=='number')return null;
  var ek=typeof a.ek==='number'&&a.ek>0?a.ek:0;return {kalan:Math.max(0,a.limit-a.used)+ek,limit:a.limit,ek:ek}}
function hakAl(r){if(!r)return;if(typeof r.left==='number'){D.left=Math.max(0,r.left);D.hakBilinmez=false}if(typeof r.cap==='number'&&r.cap>0)D.cap=r.cap;if(typeof r.reset_at==='string')D.reset=r.reset_at;if(/^(global|plan|user)$/.test(r.scope||''))D.hakScope=r.scope;if(typeof r.stock==='boolean')D.stock=r.stock;
  if(typeof r.plan==='string'){var pe=D.plan;D.plan=r.plan;if(r.plan==='anon')D.ay=null;D.yonetici=r.yonetici===true&&r.unlimited===true;if(pe!==D.plan)planlaGoster()}stokDenemeAl(r.stock_trial);if(r.month&&typeof r.month==='object')D.ay=r.month;
  /* seslendirme hakkı (girişliyken /gen/quota): {limit,used,ek,kalan,reset_at} */
  if(r.seslendirme&&typeof r.seslendirme==='object'&&typeof r.seslendirme.kalan==='number')D.ses=r.seslendirme;else if(r.plan==='anon')D.ses=null;
  if(r.login_required===true)D.giris=true;else if(typeof r.plan==='string'&&r.plan!=='anon')D.giris=false;
  if(typeof r.trial_ended==='boolean')D.dBitti=r.trial_ended;if(typeof r.trial_ends_at==='string')D.dSon=r.trial_ends_at;
  var a=D.plan&&D.plan!=='anon'?ayBilgi():null;if(a&&typeof D.left==='number'&&a.kalan<=D.left){D.left=a.kalan;D.hakScope='plan'}}
/* 25.11 Pexels deneme: Demo/Basic'te ömür boyu 1 görsel; {limit,used} yoksa null (Pro/Enterprise/anon) */
function stokDenemeAl(t){if(t&&typeof t.limit==='number'&&typeof t.used==='number')D.stokDeneme={limit:t.limit,used:t.used};else if(t===undefined&&D.plan&&D.plan!=='demo'&&D.plan!=='basic')D.stokDeneme=null}
function duvarSc(){if(D.giris)return 'giris';if(D.dBitti)return 'deneme';if(D.hakScope==='plan'&&D.plan==='demo')return 'demo';return /^(global|plan|user)$/.test(D.hakScope)?D.hakScope:'user'}

/* ---- istek: jeton yalnız üretim uçlarına ve /gen/quota'ya (A9b: plan ve aylık hak); dış AbortController (Vazgeç) verilebilir ---- */
/* kaux8b: hz = hazır istek {secenek, on}: /gen/quota seçenekleri ortak kaynaktan gelir, on = giris-kapisi.js'in erken sözü (yoksa null) */
function post(yol,govde,ms,kalici,dis,hz){
  if(!window.fetch||!API)return Promise.reject({kod:'ag'});
  var ac=dis||(window.AbortController?new AbortController():null),tm=ac&&ms?setTimeout(function(){ac.abort();if(hz&&hz.on)hz.on.iptal()},ms):null,
      o=hz?hz.secenek:{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(govde),credentials:'omit',cache:'no-store'};
  if(ac)o.signal=ac.signal;if(kalici)o.keepalive=true;
  if(!hz&&JETON_YOL.test(yol)){var tk=oturumJeton();if(tk)o.headers.authorization='Bearer '+tk}
  return (hz&&hz.on?hz.on.p:fetch(API+yol,o)).then(function(r){clearTimeout(tm);if(r.status===204)return {};return r.json().then(function(j){if(r.ok&&j&&j.ok!==false)return j;j=j||{};throw {kod:j.error||'genel',status:r.status,scope:j.scope,charged:!!j.charged,left:j.left,cap:j.cap,reset_at:j.reset_at,field:j.field,plan:j.plan,month:j.month,kind:j.kind,trial_ended:j.trial_ended,trial_ends_at:j.trial_ends_at,need:j.need,trial_used:j.trial_used,stock_trial:j.stock_trial}},function(){throw {kod:'genel',status:r.status}})},
    function(e){clearTimeout(tm);throw {kod:D.vazgec?'vazgec':e&&e.name==='AbortError'?'zaman':'ag'}});
}
/* kaux8b: giris-kapisi.js'in <head>'de başlattığı söz (window.smcOnIstek[k]); tek kullanımlık, hak-cip.js ve smc-hesap.js onAl ile aynı kural */
function onAl(k,tok,govde){var o=window.smcOnIstek,s=o&&o[k];if(!o||typeof o!=='object')return null;
  try{delete o[k]}catch(e){o[k]=undefined}if(!o.me&&!o.quota){try{delete window.smcOnIstek}catch(e){window.smcOnIstek=undefined}}
  if(!s||!s.p||typeof s.ayni!=='function')return null;if(!s.ayni(tok,govde)){try{s.iptal()}catch(e){}return null}return s}
/* tek /gen/quota yolu. Erken sözü yalnız sayfanın ilk sorgusu (açılış) alır; Tekrar dene, çevrimiçi olma ve bfcache dönüşü hep yeni istektir.
   Belirteç her çağrıda yeniden okunur: arada çıkış ya da hesap değişimi olduysa söz tutmaz, iptal edilir ve istek güncel oturumla atılır */
var hakSoruldu=false;
function hakSor(){var f=window.smcHakIstek,ilk=!hakSoruldu;hakSoruldu=true;
  if(typeof f!=='function'||!API)return post('/gen/quota',{anon:anonAl()},10000);
  var t=oturumJeton(),q=f(t,anonAl());return post('/gen/quota',null,10000,false,null,{secenek:q.secenek,on:ilk?onAl('quota',t,q.govde):null})}
/* GET: yalnız /gen/stock (Pexels araması; hak düşmez). A9b: Pexels Pro/Enterprise'da; girişliyse Bearer jeton gider, anonimde gitmez.
   25.11: Demo/Basic'te 1 deneme görseli; ekleme öncesi POST /gen/stock/use (Studyo.stokKullan) hakkı düşer.
   403 plan → {kod:'plan',need:'pro',trial_used?} (kurgu kilidi gösterir) */
function al(yol,ms,dis){
  if(!window.fetch||!API)return Promise.reject({kod:'ag'});
  var ac=dis||(window.AbortController?new AbortController():null),tm=ac&&ms?setTimeout(function(){ac.abort()},ms):null,o={method:'GET',credentials:'omit',cache:'no-store'};
  if(ac)o.signal=ac.signal;var tk=oturumJeton();if(tk)o.headers={authorization:'Bearer '+tk};
  return fetch(API+yol,o).then(function(r){clearTimeout(tm);return r.json().then(function(j){if(r.ok&&j&&j.ok!==false)return j;j=j||{};throw {kod:j.error||'genel',status:r.status,scope:j.scope,per:j.per,need:j.need,trial_used:j.trial_used,trial_ended:j.trial_ended,stock_trial:j.stock_trial}},function(){throw {kod:'genel',status:r.status}})},
    function(e){clearTimeout(tm);throw {kod:e&&e.name==='AbortError'?'zaman':'ag'}});
}
function olay(kind,src){if(!D.acik||!API)return;var b={anon:anonAl(),kind:kind};if(src)b.src=src;try{post('/gen/event',b,8000,true).then(null,function(){})}catch(e){}}

/* ---- Turnstile: düğmenin yanında, ilk ihtiyaçta yüklenir; boş sitekey'de ts:'' ---- */
var tsYuklendi=false,tsId=null,tsTok='',tsBek=[];
/* Turnstile betik adresi tek yerde; alan adı kit-izinli.json alanlar'da (onay 09.12) */
var TS_BETIK='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=';
function tsYukle(){if(!TS||tsYuklendi||!$('#turnstile'))return;tsYuklendi=true;
  window.smcTurnstile=function(){try{tsId=turnstile.render('#turnstile',{sitekey:TS,appearance:'interaction-only',size:'flexible',language:dilAl(),callback:function(t){tsTok=t;tsBek.splice(0).forEach(function(f){f(t)})},'expired-callback':function(){tsTok=''},'error-callback':function(){tsTok='';tsBek.splice(0).forEach(function(f){f('')})},
    /* Video paneli: etkileşimli doğrulama gerekirse kapalı çekmece açılır (widget formun içinde) */
    'before-interactive-callback':function(){if(VK&&kip==='kompakt'&&!cek.acik){cekAc();cek.ts=true;
      var h=$('#cek-baslik'),z=$('#turnstile');if(h)try{h.focus({preventScroll:true})}catch(e){}if(z&&z.scrollIntoView)try{z.scrollIntoView({block:'nearest'})}catch(e){}
      durum(T('Güvenlik doğrulaması gerekiyor','Security check required'))}},'after-interactive-callback':function(){if(cek.ts)cekKapat(true)}})}catch(e){}};
  var s=d.createElement('script');s.src=TS_BETIK+'smcTurnstile';s.async=true;s.defer=true;d.head.appendChild(s)} /* lint-izin: Turnstile, Cloudflare'in kendi betiği; CSP script-src'de izinli, kural istisnası kit-izinli.json'da (onay 09.12) */
function tsAl(){if(!TS)return Promise.resolve('');tsYukle();if(tsTok){var t=tsTok;tsTok='';return Promise.resolve(t)}return new Promise(function(ok){var bitti=false;function f(t){if(bitti)return;bitti=true;tsTok='';ok(t||'')}tsBek.push(f);setTimeout(function(){f('')},10000)})}
function tsSifirla(){tsTok='';if(tsId!=null&&window.turnstile)try{turnstile.reset(tsId)}catch(e){}}

/* ---- canlı bölgeler ---- */
/* Faz 12: ortak window.ckDuyur (art arda çağrıda yalnız son metin); yoksa #durum, önceki bekleyen yazım iptal edilir */
var durumZ=0;
function durum(m){if(window.ckDuyur){window.ckDuyur(m);return}var e=$('#durum');if(!e)return;clearTimeout(durumZ);e.textContent='';if(m)durumZ=setTimeout(function(){e.textContent=m},30)}
/* Faz 4 (doğrulayıcı K2): meşgul düğmenin etiketi DEĞİŞMEZ; durum formun içindeki görünmez canlı bölgeden duyurulur (modal diyalog içinde de okunur) */
function mesgulSes(kap,m){var s=kap.querySelector('.mesgul-ses');if(!s){s=d.createElement('p');s.className='sr mesgul-ses';s.setAttribute('role','status');kap.appendChild(s)}s.textContent='';if(m)setTimeout(function(){s.textContent=m},30)}
var toastT=null;
function toast(m){var e=$('#toast');if(!e)return;clearTimeout(toastT);e.textContent=m||'';e.classList.toggle('acik',!!m);if(m)toastT=setTimeout(function(){e.classList.remove('acik');e.textContent=''},3600)}
function kopyala(t,ok,fail){
  function yedek(){
    /* li2ux10 (li2ux2 notu): gizli alan seçilince odak düğmeden çıkar, alan kalkınca gövdeye düşerdi: kopyalamadan önceki öğeye döner */
    var o=d.activeElement,ta=el('textarea','sr'),r=false;
    try{ta.value=t;ta.setAttribute('readonly','');ta.setAttribute('aria-hidden','true');d.body.appendChild(ta);ta.select();r=d.execCommand('copy')}catch(e){r=false}
    if(ta.parentNode)ta.parentNode.removeChild(ta);
    if(o&&o!==d.body&&o.isConnected&&o.focus)try{o.focus({preventScroll:true})}catch(e){}
    if(r)ok();else fail()
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,yedek)}else yedek();
}

/* ---- hak göstergesi (üst çubuktaki hap + balon) ---- */
function yenMetin(){var g=T('gece yarısı (İstanbul saati)','midnight (Istanbul time)');if(!D.reset)return g;var dk=Math.max(1,Math.round((Date.parse(D.reset)-Date.now())/6e4));if(!isFinite(dk))return g;
  return g+T(', yaklaşık '+Math.floor(dk/60)+' sa '+(dk%60)+' dk sonra',', in about '+Math.floor(dk/60)+' h '+(dk%60)+' min')}
/* hap ve balonu hak-cip.js (window.smcHak) çizer; burada yalnız sayfanın durumu verilir (tür, duvar, günlük kalan) */
/* L13 inceleme #3: plan bilgisi alınamadıysa (D.hakHata) hak bilinmez sayılır: üst çip "Hak: belli değil", form altı satırı gizli
   (uyarı "kalan hakkını göremiyoruz" derken eski "Bu ay N hakkın kaldı" çelişmesin; yapışkan çubuk bir satır kısalır) */
function hakYaz(){
  if(!window.smcHak)return;
  window.smcHak.yaz({bel:!!D.hakBilinmez||!!D.hakHata||D.view==='hata'&&(HATA[D.hata]||HATA.genel).e==='istemci',sc:D.view==='duvar'?D.scope:'',
    left:D.left,cap:D.cap,reset:D.reset,giris:!!D.giris,dBitti:!!D.dBitti,dSon:D.dSon,plan:D.plan,ay:D.ay||null,ses:D.ses||null,yonetici:!!D.yonetici,
    tur:cfg?AY_TUR[cfg.yol]||'':'linkedin_blog',dv:DUVAR});
}
/* yapışkan gönder çubuğu (#form içinde, alta yapışık) odaklanan alanı örtmesin: yüksekliği --gonder-h (kökte; form.style adlı alanla gölgelenir) formun scroll-padding-bottom'una girer (WCAG 2.4.11) */
/* Faz 6: aynı biçimde formun yapışkan başlığı (.st-sayfa-bas, yalnız position:sticky iken) --form-bas-h ile scroll-padding-top'a girer.
   dalga2b: çekmecenin yapışkan başlığı (.st-cek-bas) da sayılır; yoksa "Konu boş" kaydırması konuyu bu başlığın arkasında bırakıyordu */
function formBasYaz(){var h=0;['.st-sayfa-bas','.st-cek-bas'].forEach(function(s){var b=$('#form '+s);if(b&&getComputedStyle(b).position==='sticky')h=Math.max(h,b.offsetHeight||0)});document.documentElement.style.setProperty('--form-bas-h',h+'px')}
function gonderGozle(){var f=$('#form'),g=f&&$('.st-gonder',f),b=f&&$('.st-sayfa-bas',f),k=document.documentElement.style;if(!f||!window.ResizeObserver)return;
  if(g)new ResizeObserver(function(){k.setProperty('--gonder-h',(g.offsetHeight||0)+'px')}).observe(g);
  if(b)new ResizeObserver(formBasYaz).observe(b)}

/* ---- görünümler: bos | yuk | sonuc | hata | duvar ---- */
var GOR=['bos','yuk','sonuc','hata','duvar'];
/* Faz 6 odak: odak=true (kullanıcı eylemi: üret, hata, duvar) → görünümün başlığı. odak=false iken de, kullanıcı gizlenen görünümün
   içindeyse (ör. sonuçtaki bir düğme) odak body'ye düşmez: yeni görünümün başlığı → konu → h1/main. İlk yükte (odak body'de) dokunulmaz. */
function koruK(k,f){var O=window.ckOdak;return O&&O.koru&&k?O.koru(k,f):f()}
function goster(v,odak){
  var a=d.activeElement,gizlenen=!!(a&&a!==d.body&&GOR.some(function(g){var e=$('#d-'+g);return g!==v&&e&&e.contains(a)}));
  /* byux10: duvarda form inert olur; odak formdaysa (yazarken hak bitti, sayfa açılırken konuya tıklanmıştı) duvar başlığına geçer */
  if(v==='duvar'&&form&&a&&a!==d.body&&form.contains(a))odak=true;
  D.view=v;GOR.forEach(function(g){var e=$('#d-'+g);if(e)e.hidden=g!==v});
  var p=$('.st-onizle');if(p)p.setAttribute('data-gorunum',v);
  if(v!=='duvar'&&D.duvarKilit){D.duvarKilit=false;if(uretB&&!D.mesgul&&!D.hakHata&&!/^(yakinda|kapasite)$/.test(D.scope))uretB.removeAttribute('aria-disabled')}
  uretEtiket();uretEsitle();hakYaz();kipYaz();formYuk();formDuvar();
  var h={sonuc:'#sonuc-baslik',hata:'#hata-baslik',duvar:'#duvar-baslik'}[v],O=window.ckOdak;
  if(odak&&h){var he=$(h);if(he){if(O&&O.odakVer)O.odakVer([he],false);else he.focus({preventScroll:true});if(d.activeElement===he&&window.innerWidth<=1023&&he.scrollIntoView)he.scrollIntoView({block:'start',behavior:azHareket()?'auto':'smooth'})}}
  /* byux12a inceleme #3: Blog kompakt kipte konu kapalı çekmecede (inert); kayıp odak h1'e düşmesin, özetteki "Konu ve ayarlar"a gider
     (ilk üretim ve Vazgeç ile aynı yer). dalga2b: Video ve Görsel'de de (aynı çekmece) */
  if((odak||gizlenen)&&O&&O.odakKayip&&O.odakKayip())O.odakVer([h,VK&&kip==='kompakt'&&$('#brif-duzenle'),konu].filter(Boolean));
}
/* byux10 (A2-1, kit STANDART kilitli özellik: form doldurulamaz): duvar görünürken (hak, deneme, giriş, kapasite, çok yakında) form inert;
   tek çıkış duvarın kendi eylemi (birincil). LinkedIn, IG ve Reels'te sayfa başlığı (h1, .st-sayfa-bas) formun içinde: orada formun
   öbür çocukları inert olur, başlık bloğu olmaz (başlık gezintisi ve main'in adı kalır). Öbür sayfalarda formun kendisi (Video/Görsel'de
   form kaydırılan panel: içi inert kalırsa Chrome paneli Tab durağı yapar). Yalnız bu işin inert yaptığı öğeler geri açılır (önceden inert
   olana dokunulmaz); Video/Görsel kompakt kipte kapalı çekmecenin inert'i (kipYaz) korunur. ≤768'de duvarın formun önüne çizildiği sayfada
   (Blog, byux6) Tab sırası görünen sırayla aynı olur. Pasif #uret'in aria-describedby'ı duvar başlığı (uretAciklama); metinler aynen.
   Hata görünümünde form açık (konu düzeltilir).
   byux10 inceleme #1: kilitli form canlı görünmez: form .ck-kilitli alır, inert çocukları kit kalıbıyla soluk olur (.ck-kilitli > [inert]:
   soluk, gri, seçilmez; kit bilesenler.md §14, STANDART "içerik inert + bulanık önizleme"). Form bütün inert olan sayfalarda çocuklar da
   inert işaretlenir (işlevi değişmez, görünüm aynı olur); form zaten başkasınca inert'se (kompakt kapalı çekmece) hiçbirine dokunulmaz.
   Sınıf formda kalır, duvara (formun kardeşi) değmez: duvarın birincili amber kalır (panel.js aday() .ck-kilitli içini dışlar). Sınıf
   yalnız bu iş eklediyse kaldırılır. Kilitli alana dokunuş/tık duvara götürür (formKur'daki window yakalaması, duvarTikMi). */
function formDuvar(){if(!form)return;var on=D.view==='duvar';
  if(on&&!D.formKilit){D.formKilit=[];
    var l=[].slice.call(form.children);if(!form.querySelector('.st-sayfa-bas'))l=form.hasAttribute('inert')?[]:[form].concat(l);
    l.forEach(function(c){if(c.hasAttribute('inert')||c.classList.contains('st-sayfa-bas'))return;c.setAttribute('inert','');D.formKilit.push(c)});
    if(D.formKilit.length&&!form.classList.contains('ck-kilitli')){form.classList.add('ck-kilitli');D.formKap=form}}
  else if(!on&&D.formKilit){D.formKilit.forEach(function(c){if(!(c===form&&VK&&kip==='kompakt'&&!cek.acik))c.removeAttribute('inert')});D.formKilit=null;
    if(D.formKap){D.formKap.classList.remove('ck-kilitli');D.formKap=null}}}
/* byux12a (A3-2, YOL B7): üretim sürerken (yuk) değişiklik çıkan taslağı etkilemez; sayfa cfg.yukAcik verdiyse (seçici listesi ya da onu
   döndüren işlev) formun o seçicilere uymayan çocukları inert olur ve kit kilitli kalıbıyla (.ck-kilitli > [inert]) soluk görünür.
   Hep açık kalanlar: çekmece başlığı (Kapat), gönder bandı (Turnstile etkileşimli doğrulaması burada; meşgul düğme zaten pasif) ve KVKK satırı.
   Blog: Görselli istendiyse görsel seçimi açık kalır (Görselsiz'e dönüş yolu: görsel aramasını bu taslak için durdurur).
   cfg.yukAcik vermeyen sayfalar (LinkedIn, Görsel, Video, IG, Reels…) aynen. Yalnız bu işin inert'leri ve sınıfı geri alınır; duvar ile yuk
   aynı anda olmaz (goster önce bunu, sonra formDuvar'ı çağırır).
   byux12a inceleme #1 (kit STANDART kilitli: neden görünür): sayfa cfg.yukNot verdiyse kilit sürerken çekmece başlığının hemen altında açık
   kalan tek satır (#yuk-not, .not) neden kilitli olduğunu ve ne zaman açılacağını söyler; ekran okuyucu inert alanları göremediği için de. */
var YUK_ACIK=['.st-cek-bas','.st-gonder','.st-kvkk','#yuk-not'],yukNotEl=null;
function yukNotYaz(on){var m='';if(on&&typeof cfg.yukNot==='function')try{m=String(cfg.yukNot()||'')}catch(e){m=''}
  if(!m){if(yukNotEl){yukNotEl.textContent='';yukNotEl.hidden=true}return}
  if(!yukNotEl){yukNotEl=el('p','not');yukNotEl.id='yuk-not';var b=$('.st-cek-bas',form);form.insertBefore(yukNotEl,b&&b.parentNode===form?b.nextSibling:form.firstChild)}
  yukNotEl.textContent=m;yukNotEl.hidden=false}
function formYuk(){if(!form||!cfg||!cfg.yukAcik)return;var on=D.view==='yuk';
  if(on&&!D.yukKilit){D.yukKilit=[];yukNotYaz(true);var ac=cfg.yukAcik;try{if(typeof ac==='function')ac=ac()}catch(e){ac=[]}ac=YUK_ACIK.concat(Array.isArray(ac)?ac:[]);
    [].slice.call(form.children).forEach(function(c){if(c.hasAttribute('inert')||ac.some(function(s){return c.matches(s)}))return;c.setAttribute('inert','');D.yukKilit.push(c)});
    if(D.yukKilit.length&&!form.classList.contains('ck-kilitli')){form.classList.add('ck-kilitli');D.yukKap=form}}
  else if(!on&&D.yukKilit){D.yukKilit.forEach(function(c){c.removeAttribute('inert')});D.yukKilit=null;yukNotYaz(false);
    if(D.yukKap){D.yukKap.classList.remove('ck-kilitli');D.yukKap=null}}}
/* byux10 inceleme #1: inert öğe tıklamanın hedefi olamaz; tık altındaki kaba (form ya da atası) düşer. Hedef formu kapsıyorsa (form,
   .st-izgara, main…) ve nokta formun içindeyse tık kilitli alana yapılmıştır. Formun üstündeki başka bir öğeye (çerez bandı, alt çubuk,
   LinkedIn/IG/Reels'te açık kalan h1 bloğu) yapılan tıkın hedefi o öğedir, sayılmaz. Klavye tıkı (detail 0) sayılmaz. */
function duvarTikMi(e){var t=e&&e.target,x=e&&e.clientX,y=e&&e.clientY;
  if(D.view!=='duvar'||!D.formKilit||!D.formKilit.length||!form||!t||!t.contains||!t.contains(form)||typeof x!=='number'||typeof y!=='number'||!(e.detail>0))return false;
  var r=form.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
/* L14 B2-1 (metin): ekranda bir sonuç varken form düğmesi yeni bir üretim olduğunu söyler (cfg.uretSonuc [tr,en]; LinkedIn "Yeni taslaklar yaz",
   kvux2: Video ve Görsel "Yeniden üret"). Hak etiketi (.st-bedel, hak-cip.js) aynen. Etiket görünüm değişince yazılır: meşgulken sonuç durumu değişmez.
   kvux2: ilk metin, düğmede sonuç metninden başka bir metin her görüldüğünde yenilenir (Görsel'in biçim seçimi "Karusel yaz" / "Görsel yaz"
   yazar, ardından Studyo.uretEtiket'i çağırır); sonuç kalkınca son seçimin adı döner. */
var uretIlk=null;
function uretEtiket(){if(!uretB||!cfg||!Array.isArray(cfg.uretSonuc))return;var s=uretB.querySelector('span:not(.st-bedel)');if(!s)return;
  var son=T(cfg.uretSonuc[0],cfg.uretSonuc[1]);if(uretIlk==null||s.textContent!==son)uretIlk=s.textContent;var m=D.kartVar?son:uretIlk;if(s.textContent!==m)s.textContent=m}
function azHareket(){return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}

/* ---- Faz 7: yapışkan gönder çubuğu sabitken data-ck-sabit (CSS ≤860 alt boşluk: alt sekme çubuğu + safe-area, öğeler --alt-bar).
   Çubuğun alt kenarı yapışma sınırının 1 px altına taşıyorsa (oran<1, kesişiyor) yapışmıştır; doğal yerinde tam görünür. ---- */
/* L12 (L10 notu): yapışma payı (bottom) çerez bandı yüksekliğini (--cerez-h) taşır; bant açılıp kapanınca (panel.js kökte ckb-acik sınıfı ve
   --cerez-h) pay değiştiyse gözlemci yeniden kurulur. Yalnız yeniden boyutlandırmayla ölçülürse bant kapanınca eski pay kalıyordu. */
function sabitGozle(){
  if(!window.IntersectionObserver)return;
  var gozcu=null,sonAlt=-1,l=$$('.st-gonder');if(!l.length)return;
  function altOlc(){var alt=0;l.forEach(function(g){var cs=getComputedStyle(g);if(cs.position==='sticky')alt=Math.max(alt,parseFloat(cs.bottom)||0)});return alt}
  function kur(){
    if(gozcu)gozcu.disconnect();
    var alt=sonAlt=altOlc();
    gozcu=new IntersectionObserver(function(k){k.forEach(function(x){
      var g=x.target,b=x.rootBounds,yap=getComputedStyle(g).position==='sticky'&&x.isIntersecting&&x.intersectionRatio<1&&!!b&&x.boundingClientRect.bottom>=b.bottom-1;
      if(yap!==g.hasAttribute('data-ck-sabit'))g.toggleAttribute('data-ck-sabit',yap);
    })},{rootMargin:'0px 0px '+(-Math.round(alt+1))+'px 0px',threshold:[0,1]});
    l.forEach(function(g){gozcu.observe(g)});
  }
  kur();
  /* iki tetikleyici ayrı zamanlayıcıyla: kök değişikliği yeniden boyutlandırmanın koşulsuz kurulumunu koşulluya çevirmez */
  var bekleR=0,bekleK=0;window.addEventListener('resize',function(){clearTimeout(bekleR);bekleR=setTimeout(kur,150)},{passive:true});
  if(window.MutationObserver)new MutationObserver(function(){clearTimeout(bekleK);bekleK=setTimeout(function(){if(altOlc()!==sonAlt)kur()},150)})
    .observe(root,{attributes:true,attributeFilter:['class','style']});
}

/* ---- Faz 7: ≤860 yatay kaydırılan sekme şeridinde seçili sekme görünür alanın ortasına gelir (azaltılmış harekette anında) ---- */
function sekmeOrtala(){
  function ortala(l){
    if(l.scrollWidth<=l.clientWidth+1||!(window.matchMedia&&window.matchMedia('(max-width:860px)').matches))return;
    var s=$('[role="tab"][aria-selected="true"]',l);if(!s)return;
    var lr=l.getBoundingClientRect(),sr=s.getBoundingClientRect(),hedef=l.scrollLeft+(sr.left+sr.width/2)-(lr.left+lr.width/2);
    hedef=Math.max(0,Math.min(hedef,l.scrollWidth-l.clientWidth));
    if(Math.abs(hedef-l.scrollLeft)<1)return;
    if(l.scrollTo)l.scrollTo({left:hedef,behavior:azHareket()?'auto':'smooth'});else l.scrollLeft=hedef;
  }
  /* Faz 9: INP ölçümü için ilk sekme listesinin ilk sekmesi data-ck-perf="sekme" (sayfada başka işaret yoksa) */
  if(!$('[data-ck-perf="sekme"]')){var ilkL=$('[role="tablist"]'),ilkS=ilkL&&$('[role="tab"]',ilkL);if(ilkS)ilkS.setAttribute('data-ck-perf','sekme')}
  $$('.st-sekmeler,[role="tablist"]').forEach(function(l){
    if(l.hasAttribute('data-ck-ortala'))return;l.setAttribute('data-ck-ortala','');
    var bekle=0;function planla(){if(bekle)return;bekle=1;requestAnimationFrame(function(){bekle=0;ortala(l)})}
    if(window.MutationObserver)new MutationObserver(planla).observe(l,{attributes:true,attributeFilter:['aria-selected'],childList:true,subtree:true});
    l.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[role="tab"]'))planla()});
    planla();
  });
}

/* ---- Video, görsel ve blog paneli (body[data-studyo=video|gorsel|blog]; byux12a B7: Blog yazısı da katıldı, LinkedIn katılmaz): iki durum.
   tam: sonuçtan önce tek sütun (form + boş durum). kompakt: sonuç (ya da üretim) varken üstte yapışkan özet çubuğu (brif),
   form yerinde kalır ama çekmeceye döner (masaüstü sağ panel, telefonda alt sayfa). Form DOM'da taşınmaz (Turnstile iframe'i yenilenmesin);
   kapalı çekmece inert + visibility:hidden (display:none değil: Turnstile canlı kalır). Esc, perde, Kapat ve Geri kapatır; odak tetikleyene döner. */
var SM=d.body&&d.body.getAttribute('data-studyo'),VB=SM==='blog',VK=SM==='video'||SM==='gorsel'||VB,VG=SM==='gorsel',kip='',kipGor='',brifEl=null,
    cek={acik:false,inert:[],tetik:null,gecmis:false,ts:false,perde:null};
function kipYaz(){
  if(!VK||!form)return;
  var v=D.view,k=v==='sonuc'||v==='yuk'||(v!=='bos'&&v!=='duvar'&&D.kartVar)?'kompakt':'tam',once=kip,vOnce=kipGor;kipGor=v;
  /* byux12a (Blog), dalga2b (Video ve Görsel): ilk üretimde odak formdaydı (yazı düğmesi); form kapalı çekmecede inert olunca odak gövdeye düşmesin: özetteki "Konu ve ayarlar"a
     geçer (Vazgeç'in dönüş yeriyle aynı; yükleniyor durumu #yuk-metin'den duyurulur) */
  if(k!==once){var odakFormda=once==='tam'&&k==='kompakt'&&form.contains(d.activeElement);kip=k;d.body.setAttribute('data-kip',k);
    if(k==='kompakt'){if(!cek.acik)form.setAttribute('inert','')}else{if(cek.acik)cekKapat(true);form.removeAttribute('inert')}
    if(once==='tam'&&k==='kompakt')try{window.scrollTo(0,0)}catch(e){}
    if(odakFormda){var bd=$('#brif-duzenle');if(bd)try{bd.focus({preventScroll:true})}catch(e){}}}
  if(v==='yuk'&&vOnce!=='yuk'&&cek.acik)cekKapat(true);
  brifYaz();
}
function brifEtiket(ad,v){
  var hs=form.querySelectorAll('input[name="'+ad+'"]'),i=null,j;
  if(v!=null)for(j=0;j<hs.length;j++)if(hs[j].value===String(v)){i=hs[j];break}
  if(!i)i=$('input[name="'+ad+'"]:checked',form);
  if(!i)return '';var l=$('label[for="'+i.id+'"]',form);if(!l)return i.value;
  var a=$('.st-gorsel-ad',l);return ((a&&a.textContent)||l.getAttribute('data-kisa')||(l.firstChild&&l.firstChild.textContent)||l.textContent||'').trim()}
function brifKur(){
  if(!VK||!form||brifEl)return;var iz=$('.st-izgara');if(!iz||!iz.parentNode)return;
  brifEl=el('section','st-brif');brifEl.setAttribute('aria-label',VG?T('Karusel özeti','Carousel brief'):VB?T('Yazı özeti','Post brief'):T('Video özeti','Video brief'));
  var ic=el('div','st-brif-ic'),bil=el('div','st-brif-bilgi');
  var kn=el('p','st-brif-konu');kn.id='brif-konu';
  var cl=el('ul','st-brif-cip');cl.id='brif-cip';cl.setAttribute('aria-label',T('Ayarlar','Settings'));
  var dg=el('p','st-brif-degisti',T('Ayarları değiştirdin; uygulamak için yeniden üret.','You changed the settings; regenerate to apply them.'));dg.id='brif-degisti';dg.hidden=true;
  /* L13 inceleme #1: plan bilgisi alınamadıysa kilitli "Yeniden üret"in görünür nedeni (aria-describedby); uyarının kendisi çekmecedeki formda */
  var kt=el('p','st-brif-degisti');kt.id='brif-kota';kt.hidden=true;
  /* kvux6 (Y4): video kaydı ya da seslendirme sürerken kilitli düğmelerin görünür nedeni (kurgunun mesgulAyar('kayit'|'ses') köprüsü) */
  var km=el('p','st-brif-degisti');km.id='brif-mesgul';km.hidden=true;
  bil.appendChild(kn);bil.appendChild(cl);bil.appendChild(dg);bil.appendChild(kt);bil.appendChild(km);
  var ey=el('div','st-brif-eylem');
  /* kvux2 Y1: tetik ve çekmece başlığı aynı adı taşır: "Konu ve ayarlar" (EN "Topic & settings"); kimlik ve davranış aynı */
  var du=el('button','btn btn-cizgi st-brif-d',T('Konu ve ayarlar','Topic & settings'));du.type='button';du.id='brif-duzenle';
  du.setAttribute('aria-controls','form');du.setAttribute('aria-expanded','false');
  du.addEventListener('click',function(){if(du.getAttribute('aria-disabled')==='true')return;if(cek.acik)cekKapat();else formAc($('#cek-baslik'),du)});
  /* gkux9 (O4): ücretli eylem en parlak düğme değil: çizgili; sonucun birincili önizlemenin altındaki İndir. Bedel çipi ve metni aynı */
  var yu=el('button','btn btn-cizgi st-brif-d');yu.type='button';yu.id='brif-yeniden';
  yu.appendChild(d.createTextNode(T('Yeniden üret','Regenerate')));yu.appendChild(el('span','st-brif-bedel',T('1 hak','1 credit')));
  yu.setAttribute('aria-label',T('Yeniden üret, 1 hak','Regenerate, 1 credit'));
  yu.addEventListener('click',function(){if(D.mesgul||yu.getAttribute('aria-disabled')==='true')return;uret()});
  ey.appendChild(du);ey.appendChild(yu);ic.appendChild(bil);ic.appendChild(ey);brifEl.appendChild(ic);
  iz.parentNode.insertBefore(brifEl,iz);
  if(window.ResizeObserver)new ResizeObserver(function(){root.style.setProperty('--brif-h',(brifEl.offsetHeight||0)+'px')}).observe(brifEl);
  form.addEventListener('change',brifYaz);konu.addEventListener('input',brifYaz);
  /* çekmece başlığı formun başında (yalnız kompakt kipte görünür; CSS) */
  var bas=el('div','st-cek-bas'),h=el('h2','st-cek-baslik',T('Konu ve ayarlar','Topic & settings'));h.id='cek-baslik';h.tabIndex=-1;
  var x=el('button','btn btn-cizgi btn-kucuk st-cek-kapat',T('Kapat','Close'));x.type='button';x.id='cek-kapat';
  x.addEventListener('click',function(){cekKapat()});
  bas.appendChild(h);bas.appendChild(x);form.insertBefore(bas,form.firstChild);if(window.ResizeObserver)new ResizeObserver(formBasYaz).observe(bas);
  /* L13 ölçümü: perde ile çekmece aynı z katmanında (--ck-z-side-ust = --ck-z-side); perde body sonunda olunca DOM sırasıyla formun ÜSTÜNE
     çiziliyordu (çekmecedeki her dokunuş perdeye gidip çekmeceyi kapatıyordu). Perde body'nin başına: eşit z'de form üstte kalır */
  var p=el('div','st-cek-perde');p.setAttribute('aria-hidden','true');p.addEventListener('click',function(){cekKapat()});d.body.insertBefore(p,d.body.firstChild);cek.perde=p;
  d.addEventListener('keydown',function(e){if(e.key!=='Escape'||!cek.acik||e.defaultPrevented)return;if($('dialog[open]'))return;e.preventDefault();cekKapat()});
  window.addEventListener('popstate',function(e){if(geriYut(e))return;if(cek.acik&&cek.gecmis){cek.gecmis=false;cekKapat()}});
}
/* gkux3: kurgunun özeti {sahne, gorselli, video} (studyo-kurgu.js S.kurguOzet); kurgu yoksa (yedek liste, başka sayfa) null: çip formdan okunur */
function kurguOzet(){var f=window.Studyo&&window.Studyo.kurguOzet;if(typeof f!=='function')return null;
  try{var o=f();return o&&o.sahne>0?o:null}catch(e){return null}}
/* görsel çipi: "Görselli · 7/7" (Video'da klip varsa "Videolu · n/m", karışıksa "(4 klip)"), görselli slayt yoksa "Görselsiz"; adlar formdaki
   seçenek adlarıyla aynı. İnceleme #4: kısa biçim ekran okuyucuda "yedi bölü yedi" okunmasın diye [görünen, ekran okuyucu metni] döner.
   gkux16 inceleme 6: tek görselde sayı yok ("Görselli" / "Görselsiz"; "1/1" ve "1 slaytın 1 tanesinde" söylenmez) */
function gorselOzet(o,tek){if(!(o.gorselli>0))return brifEtiket('scene_images','yok')||T('Görselsiz','No images');
  var kl=o.video>0&&!VG,ad=kl?brifEtiket('scene_images','video')||T('Videolu','With video'):brifEtiket('scene_images','stok')||T('Görselli','With images'),
    n=o.gorselli,m=o.sahne,v=o.video;if(tek&&VG)return ad;var g=ad+' · '+n+'/'+m+(kl&&v<n?T(' ('+v+' klip)',' ('+v+(v===1?' clip)':' clips)')):''),
    sr=ad+', '+(VG?T(m+' slaytın '+n+' tanesinde görsel var',n+' of '+m+(m===1?' slide ':' slides ')+(n===1?'has':'have')+' visuals')
      :T(m+' sahnenin '+n+' tanesinde görsel var',n+' of '+m+(m===1?' scene ':' scenes ')+(n===1?'has':'have')+' visuals'))
      +(kl?T(', '+v+' tanesi video klibi',', '+v+(v===1?' is a video clip':' are video clips')):'');
  return [g,sr]}
/* gkux3 (Y1): sonuçtaki istekte görsel seçimi (q.scene_images) formdakinden farklıysa "Ayarları değiştirdin". Plan bilgisi beklenirken,
   seçim kilitliyken ya da görsel eklenirken (aria-busy) karşılaştırılmaz: radyo kullanıcının seçimi değil, kayıtlı seçim sonradan uygulanır */
var GORSEL_SEC=/^(yok|stok|video)$/;
function gorselDegisti(q){var gi=q&&GORSEL_SEC.test(q.scene_images)?q.scene_images:'',gf=secili('scene_images');if(!gi||!gf||gi===gf)return false;
  var fs=$('#gorsel-secim');if(!fs||fs.getAttribute('data-durum')==='bekle'||fs.getAttribute('aria-busy')==='true')return false;
  var r=$('input[name="scene_images"][value="'+gi+'"]',form);return !!r&&r.getAttribute('aria-disabled')!=='true'}
function brifYaz(){if(brifEl)koruK(brifEl,brifYaz0)}
/* gkux16 (K1): Görsel'in Biçim seçimi length "1" (tek görsel; studyo-medya.js). Sonuç/yükleme varken isteğin değeri, yoksa formdaki seçim */
function tekBicim(q){return String(q&&q.length!=null?q.length:secili('length'))==='1'}
/* kvux2 Y1: çekmece başlığı biçimden bağımsız "Konu ve ayarlar" (tetikle aynı ad); yalnız özetin bölge adı sonucun biçimini söyler */
function brifAd(tk){if(!brifEl)return;var a=tk?T('Görsel özeti','Image brief'):T('Karusel özeti','Carousel brief');if(brifEl.getAttribute('aria-label')!==a)brifEl.setAttribute('aria-label',a)}
function brifCipAl(q,yuk){try{var l=cfg.brifCip(q,yuk);return Array.isArray(l)?l:[]}catch(e){return []}}
function brifYaz0(){
  var yuk=D.view==='yuk',q=yuk?D.sonGovde:(D.son&&D.son.q),kt=(q&&typeof q.topic==='string'&&q.topic)||konuDeger();
  var kn=$('#brif-konu');kn.textContent=kt?(Array.from(kt).length>140?Array.from(kt).slice(0,139).join('')+'…':kt):T('Konu yok','No topic');kn.title=kt||'';
  var cl=$('#brif-cip');cl.textContent='';
  /* gkux3 (O2): sonuç ekranında çipler ekrandaki sonucu anlatır (kurgunun özeti: slayt sayısı, görselli slayt); üretim sürerken istek */
  var oz=yuk||!D.kartVar?null:kurguOzet(),tk=VG&&tekBicim(q);
  /* gkux16 (K1): tek görselde ilk çip biçimi söyler ("Biçim: Tek görsel"), slayt sayısı değil; özetin adı sonucu, çekmece başlığı formdaki seçimi izler */
  if(VG)brifAd(tk);
  /* byux12a: çipleri sayfa verebilir (cfg.brifCip(q, yuk) → [[ad, değer | [görünen, ekran okuyucu]], …]); Blog verene kadar (byux12b) yalnız
     konu görünür: Video çipleri (Süre, Oran) blogda yanlış ad olurdu. Video ve Görsel aynen. */
  (cfg&&typeof cfg.brifCip==='function'?brifCipAl(q,yuk):VB?[]:VG?[tk?[T('Biçim','Format'),T('Tek görsel','Single image')]:[T('Slayt','Slides'),oz?T(oz.sahne+' slayt',oz.sahne+(oz.sahne===1?' slide':' slides')):brifEtiket('length',q&&q.length)],[T('Sektör','Sector'),brifEtiket('sector',q&&q.sector)],[T('Görsel','Visuals'),oz?gorselOzet(oz,tk):brifEtiket('scene_images')]]
     :[[T('Süre','Length'),brifEtiket('length',q&&q.length)],[T('Oran','Ratio'),brifEtiket('kr_oran')],[T('Görsel','Visuals'),oz?gorselOzet(oz):brifEtiket('scene_images')]]).forEach(function(c){
    if(!c[1])return;var li=el('li','st-brif-c');
    if(Array.isArray(c[1])){li.appendChild(el('span','sr',c[0]+': '+c[1][1]));var gz=el('span','',c[1][0]);gz.setAttribute('aria-hidden','true');li.appendChild(gz)}
    else{li.appendChild(el('span','sr',c[0]+': '));li.appendChild(d.createTextNode(c[1]))}
    cl.appendChild(li)});
  var dg=$('#brif-degisti');if(dg)dg.hidden=!(q&&!yuk&&((typeof q.topic==='string'&&konuDeger()&&konuDeger()!==q.topic)||(q.length!=null&&secili('length')&&secili('length')!==String(q.length))||(typeof q.sector==='string'&&secili('sector')&&secili('sector')!==q.sector)||gorselDegisti(q)));
  /* kvux6 (Y4): kayıt sürerken Yeniden üret ve "Konu ve ayarlar" pasif; seslendirme sürerken yalnız Yeniden üret. Tek neden #brif-mesgul
     (kota uyarısı o sürede gizli: çekmece zaten açılamaz ya da sorun iş bitince yine görünür) */
  var kn0=kilitNeden(),km=$('#brif-mesgul');if(km){km.hidden=!kn0;km.textContent=kn0?KILIT_SOZ[kn0]:''}
  var kt=$('#brif-kota'),kh=!!(D.hakHata&&!D.mesgul&&!kn0);if(kt){kt.hidden=!kh;kt.textContent=kh?kotaBaslik()+T('. “Konu ve ayarlar”ı açıp yeniden dene.','. Open “Topic & settings” to try again.'):''}
  var yu=$('#brif-yeniden');if(yu){if(D.mesgul||D.hakHata||kn0)yu.setAttribute('aria-disabled','true');else yu.removeAttribute('aria-disabled');
    if(kn0)yu.setAttribute('aria-describedby','brif-mesgul');else if(kh)yu.setAttribute('aria-describedby','brif-kota');else yu.removeAttribute('aria-describedby')}
  var du=$('#brif-duzenle');if(du){var dk=kn0==='kayit';if(dk)du.setAttribute('aria-disabled','true');else du.removeAttribute('aria-disabled');
    if(dk)du.setAttribute('aria-describedby','brif-mesgul');else du.removeAttribute('aria-describedby')}
}
/* kendi history.back()'imiz eşzamansız: o gelmeden yeni çekmece/pencere açılırsa bayat popstate onu kapatmasın.
   Sayaç window'da ortak (studyo-kurgu.js'teki Medyayı değiştir penceresi de kullanır); aynı olayı tek kez yutar. */
function geriGit(){window.smcGeri=(window.smcGeri|0)+1;history.back()}
function geriYut(e){if(e.smcYut===undefined){e.smcYut=(window.smcGeri|0)>0;if(e.smcYut)window.smcGeri--}return e.smcYut}
function cekAc(tetik){
  if(!VK||cek.acik||kip!=='kompakt')return;
  cek.acik=true;cek.tetik=tetik||(d.activeElement&&d.activeElement!==d.body?d.activeElement:$('#brif-duzenle'));
  form.removeAttribute('inert');form.setAttribute('role','dialog');form.setAttribute('aria-modal','true');form.setAttribute('aria-labelledby','cek-baslik');
  /* çekmece dışı: form → body yolundaki her düğümün kardeşleri inert (canlı bölgeler, perde, açık diyaloglar hariç) */
  cek.inert=[];var n=form;
  while(n&&n.parentNode&&n!==d.body){var ps=n.parentNode.children;for(var i=0;i<ps.length;i++){var s=ps[i];
    if(s===n||s===cek.perde||s.hasAttribute('inert')||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(s.tagName)||s.matches('#durum,#toast,[aria-live],dialog[open]'))continue;
    s.setAttribute('inert','');cek.inert.push(s)}n=n.parentNode}
  d.body.setAttribute('data-cekmece','acik');var b=$('#brif-duzenle');if(b)b.setAttribute('aria-expanded','true');
  try{history.pushState({stCek:1},'');cek.gecmis=true}catch(e){cek.gecmis=false}
}
function cekKapat(sessiz){
  if(!cek.acik)return;cek.acik=false;var icte=form.contains(d.activeElement);
  cek.inert.forEach(function(s){s.removeAttribute('inert')});cek.inert=[];
  form.removeAttribute('role');form.removeAttribute('aria-modal');form.removeAttribute('aria-labelledby');
  if(kip==='kompakt')form.setAttribute('inert','');
  d.body.removeAttribute('data-cekmece');var b=$('#brif-duzenle');if(b)b.setAttribute('aria-expanded','false');
  if(cek.gecmis){cek.gecmis=false;try{if(history.state&&history.state.stCek)geriGit()}catch(e){}}
  var t=cek.tetik;cek.tetik=null;cek.ts=false;if(t&&!t.isConnected&&t.id)t=d.getElementById(t.id)||t; /* yeniden çizilen tetik id ile bulunur */
  /* tam kipe dönüşte brif çubuğu gizli: odak görünür tetikleyiciye, yoksa konu alanına */
  if(!sessiz||icte){var gor=function(e){return e&&e.isConnected&&!e.closest('[inert]')&&e.getClientRects().length>0};
    var h=gor(t)?t:kip==='kompakt'&&gor($('#brif-duzenle'))?$('#brif-duzenle'):konu;if(h)try{h.focus({preventScroll:true})}catch(e){}
    var O=window.ckOdak;if(O&&O.odakKayip&&O.odakKayip())O.odakVer(['#brif-duzenle',konu])}
}
/* dalga2b: odak zaten alandayken (Ctrl/⌘+Enter) focus() kaydırmaz, çekmecede de preventScroll var: boş alan ve hata cümlesi ekranın dışında
   kalıyordu. Etiket, alan ve hata cümlesi (.st-alan) birlikte görünür olana kadar kaydırılır; görünüyorsa kaydırma olmaz (nearest). Blok
   ekranın yarısından uzunsa yalnız alan. Yapışkan başlık ve alt çubuk payı CSS'te (scroll-padding: html, #form) */
function alanGoster(a){
  if(!a||a===d.body||!/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName||'')||!a.scrollIntoView)return;
  var b=a.closest('.st-alan');if(!b||b.offsetHeight>window.innerHeight/2)b=a;
  b.scrollIntoView({block:'nearest',behavior:azHareket()?'auto':'smooth'});
}
/* dalga3d: ayar satırını kullanıcı açınca içerik yapışkan üret bandının altında kalıyordu. Satır içeriğiyle birlikte görünür olana kadar
   kaydırılır; sığmıyorsa satırın başı üstte kalır (nearest), zaten görünüyorsa kaydırma olmaz. Yalnız özet satırına basınca (klavye dahil):
   sayfanın kendi açtığı satır (formAc, odakla açılan alan) ve ilk yükleme kaydırmaz */
function acilirGoster(e){
  var o=e.target&&e.target.closest&&e.target.closest('summary'),dt=o&&o.parentNode;
  if(!dt||dt.open||!dt.matches('details.st-acilir')||!dt.scrollIntoView)return;
  requestAnimationFrame(function(){if(!dt.open)return;
    /* Blog, geniş ekran: KVKK notu da bandın üstüne yapışır; scroll-padding yalnız bandı sayar, notun payı burada eklenir */
    var n=$('#form>.st-kvkk');dt.style.setProperty('--st-ac-pay',n&&getComputedStyle(n).position==='sticky'?(n.offsetHeight||0)+'px':'0px');
    dt.scrollIntoView({block:'nearest',behavior:azHareket()?'auto':'smooth'})});
}
/* alanı göster ve odakla: kompakt kipte çekmeceyi açar (doğrulama/hata yolları buradan geçer) */
function formAc(odak,tetik){
  odak=odak||konu;if(VK&&kip==='kompakt'&&!cek.acik)cekAc(tetik);
  /* byux12a inceleme #1: kilit sürerken "Konu ve ayarlar" çekmeceyi baştan açar; neden satırı (#yuk-not) başlığın altında görünür
     (çekmece önceki kaydırmasında kalırsa satır yapışkan başlığın arkasında kalıyordu). Yalnız neden satırı olan sayfa (Blog) */
  if(yukNotEl&&!yukNotEl.hidden&&odak&&odak.id==='cek-baslik')form.scrollTop=0;
  var a=odak&&odak.closest&&odak.closest('details');if(a)a.open=true;
  if(odak)try{odak.focus(VK&&kip==='kompakt'?{preventScroll:true}:undefined)}catch(e){odak.focus()}
  alanGoster(odak);
}

/* ---- form ---- */
var form,konu,konuSay,konuHataEl,stil,stilSay,stilHataEl,hedef,hedefHataEl,uretB,formNotEl;
function hataCumle(h){return h.b+'.'+(h.m?' '+h.m:'')}
function alanHata(inp,hEl,m){if(!hEl)return;hEl.textContent=m||'';hEl.hidden=!m;if(!inp)return;if(m)inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
function formNot(m,tur){if(!formNotEl)return;formNotEl.textContent=m||'';dogrulaAcik=!!m&&m===DOGRULA_SOZ;if(dogrulaAcik)dogrulaBag(formNotEl);formNotEl.className='not'+(m&&tur?' not-'+tur:'');dogrulaNotEsitle()}
/* kaux7 (OZ-1.3, STD §5 ★): doğrulanmamış üye (/auth/me email_verified:false; ust-hesap.js window.smcUye + 'smc-uye') üretimde 403 email_unverified
   alır. Aynı cümle Üret'e basmadan Üret'in altında görünür (#st-dogrula-not, .not.not-uyari; canlı bölge değil, açılışta okunmaz) ve #uret'in
   aria-describedby'ına bağlanır. Düğme pasif olmaz, karar sunucuda; Üret'e basınca 403 cümlesi #form-not'ta (role=alert) bugünkü gibi duyurulur,
   o sürece not gizlenir (aynı cümle iki kez görünmez) ve bağ #form-not'a geçer. Doğrulanınca (tazelemede email_verified:true) not ve bağ kalkar.
   li2ux10 (6.2): sayfa başındaki bant uzun cümleyi zaten söyler; Üret'in altındaki not kısa bir cümledir. İki yerde de "Ayarlar’ı aç" bağlantısı var.
   Hak satırına (#st-form-alt) ve uretAciklama'nın kimliklerine dokunulmaz; doğrulanmış ya da misafirde not hiç oluşmaz. */
var DOGRULA_SOZ=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.');
var DOGRULA_KISA=T('Üretmeden önce e-postanı doğrula.','Verify your email before generating.');
var dogrulaGerek=false,dogrulaNotEl=null,dogrulaAcik=false;
function dogrulaBag(p){var a=d.createElement('a');a.href=T('/hesap/ayarlar#a-dogrula','/en/hesap/settings#a-dogrula');a.textContent=T('Ayarlar’ı aç','Open Settings');
  p.textContent+=' ';p.appendChild(a)}
function dogrulaNotEsitle(){
  if(!uretB||!formNotEl)return;
  var ayni=dogrulaAcik;
  if(dogrulaGerek&&!dogrulaNotEl&&formNotEl.parentNode){dogrulaNotEl=d.createElement('p');dogrulaNotEl.className='not not-uyari st-dogrula-not';dogrulaNotEl.id='st-dogrula-not';
    dogrulaNotEl.textContent=DOGRULA_KISA;dogrulaBag(dogrulaNotEl);formNotEl.parentNode.insertBefore(dogrulaNotEl,formNotEl)}
  if(dogrulaNotEl)dogrulaNotEl.hidden=!dogrulaGerek||ayni;
  var l=(uretB.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!=='st-dogrula-not'&&x!=='form-not'});
  if(dogrulaGerek)l.push(ayni?'form-not':'st-dogrula-not');
  var v=l.join(' ');if(v===(uretB.getAttribute('aria-describedby')||''))return;
  if(v)uretB.setAttribute('aria-describedby',v);else uretB.removeAttribute('aria-describedby');
}
/* kaux7 inceleme #2: 403 cümlesi #form-not'ta dururken adres doğrulanırsa (tazeleme email_verified:true) bayat "önce doğrula" uyarısı da silinir.
   Yalnız açık true'da: alanı göndermeyen eski sunucuda ya da misafirde 403 cümlesi yerinde kalır. */
function dogrulaUye(u){dogrulaGerek=!!(u&&typeof u==='object'&&u.email_verified===false);
  if(u&&typeof u==='object'&&u.email_verified===true&&formNotEl&&dogrulaAcik){formNot('');return}
  dogrulaNotEsitle()}
function cp(s){return Array.from(s).length}
function sayacYaz(inp,say,max){if(!inp||!say)return;var n=inp.value.length;say.textContent=n+' / '+max;say.classList.toggle('sayac-uyari',n>max)}
/* gkux5 O9 (D4, DG-A1-1): konu ölçüsü sunucunun temizliğiyle aynı: NFC, kontrol ve görünmez karakterler atılır, boşluklar tek boşluk;
   uzunluk UTF-16 .length (Array.from değil: sunucu UTF-16 sayar). Sonuç sunucu temizliği için sabit noktadır: sunucu aynı sayıyı ölçer.
   \r atılmaz (sunucu satır sonuna çevirir, burada boşluk olur); U+E0000-E007F etiket karakterleri vekil çift olarak eşlenir. */
var KONU_ATILAN=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u034F\u115F\u1160\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\u3164\uFEFF\uFFA0]|\uDB40[\uDC00-\uDC7F]/g;
function konuDeger(){var v=konu.value;try{v=v.normalize('NFC')}catch(e){}return v.replace(KONU_ATILAN,'').replace(/\s+/g,' ').trim()}
/* gkux5 O9 (AK-A1-4): konu sayacı doğrulama ve sunucuyla tek ölçü. KONU_YAKIN'dan sonra uyarı tonu (.sayac-yakin); KONU_MAX aşılınca hata tonu,
   alan aria-invalid ve #konu-hata "N karakter fazla; kısalt.". #konu-hata role=alert: metin durum değişince hemen yazılır ve okunur.
   gkux5 inceleme #2: aşım sürerken görünen sayı her tuşta sayaçla aynı (aria-hidden span, okunmaz); ekran okuyucunun okuduğu .sr span
   yazmaya ara verince (KONU_ASIM_MS) tek kez güncellenir. maxlength 350 yapıştırma payı kalır: metin kesilmez, veri kaybolmaz. */
var KONU_YAKIN=280,KONU_ASIM_MS=900,konuAsim=0,konuAsimZ=null,konuAsimGor=null,konuAsimSr=null;
function konuFazlaMetin(n){return T(n+' karakter fazla; kısalt.',n+(n===1?' character':' characters')+' too many; shorten it.')}
function asimGosteriliyor(){return !!(konuAsim&&konuHataEl&&!konuHataEl.hidden&&konuAsimSr&&konuAsimSr.parentNode===konuHataEl)}
/* tam yazım (aşım başlar ya da gönderilir): görünen ve okunan metin birlikte, bölge bir kez değişir */
function konuAsimYaz(f){
  konuAsim=f;if(!konuHataEl)return;var m=konuFazlaMetin(f);
  if(!konuAsimGor){konuAsimGor=el('span');konuAsimGor.setAttribute('aria-hidden','true');konuAsimSr=el('span','sr')}
  konuAsimGor.textContent=m;konuAsimSr.textContent=m;konuHataEl.textContent='';konuHataEl.appendChild(konuAsimGor);konuHataEl.appendChild(konuAsimSr);
  konuHataEl.hidden=false;if(konu)konu.setAttribute('aria-invalid','true');
}
function konuSayacYaz(){
  if(!konu)return;var n=konuDeger().length,fazla=Math.max(0,n-KONU_MAX),gos=asimGosteriliyor();
  if(konuSay){konuSay.textContent=n+' / '+KONU_MAX;konuSay.classList.toggle('sayac-uyari',fazla>0);konuSay.classList.toggle('sayac-yakin',!fazla&&n>KONU_YAKIN)}
  clearTimeout(konuAsimZ);konuAsimZ=null;
  if(!fazla){konuAsim=0;if(gos)alanHata(konu,konuHataEl,'');return}
  if(!gos){konuAsimYaz(fazla);return}
  var m=konuFazlaMetin(fazla);if(konuAsimGor.textContent!==m)konuAsimGor.textContent=m;
  if(fazla!==konuAsim)konuAsimZ=setTimeout(function(){konuAsimZ=null;var f=Math.max(0,konuDeger().length-KONU_MAX);if(f&&asimGosteriliyor()){konuAsim=f;konuAsimSr.textContent=konuFazlaMetin(f)}},KONU_ASIM_MS);
}
function secili(ad){var i=form&&$('input[name="'+ad+'"]:checked',form);return i?i.value:''}
function ozetYaz(){
  $$('[data-ozet]',form).forEach(function(o){
    var parca=o.getAttribute('data-ozet').split(',').map(function(ad){var i=$('input[name="'+ad.trim()+'"]:checked',form);if(!i)return '';var l=$('label[for="'+i.id+'"]',form);return l?(l.getAttribute('data-kisa')||l.firstChild&&l.firstChild.textContent||l.textContent).trim():i.value}).filter(Boolean);
    o.textContent=parca.join(' · ');
  });
  var st=$('#stil-ozet');if(st&&stil)st.textContent=stil.value.trim()?T('açık · ','on · ')+stil.value.trim().length+T(' karakter',' chars'):'';
}
function uretMesgul(m){D.mesgul=m;if(!uretB)return;if(m){uretB.setAttribute('aria-busy','true');uretB.setAttribute('aria-disabled','true')}else{uretB.removeAttribute('aria-busy');if(!D.hakHata)uretB.removeAttribute('aria-disabled')}}

/* gövde: ortak alanlar + sayfa modülünün eklediği (kind, length); voice gönderilmez (worker bu uçlarda yok sayar) */
function istekKur(){
  var hp=form?$('input[name="website"]',form):null;
  var q={anon:anonAl(),rid:D.rid||(D.rid=uuid()),t:Date.now()-T0,ts:'',hp:hp?hp.value:'',lang:dilAl(),topic:konuDeger(),sector:secili('sector')||'Genel',tone:secili('tone')||'samimi',ret:retAl()};
  if(hedef&&cfg.hedefMax){var g=hedef.value.replace(/\s+/g,' ').trim();if(g)q.goal=g}
  var ln=secili('length');if(ln)q.length=ln;
  if(stil&&stil.value.trim())q['style']=stil.value.trim();
  /* PLAN 1 · seçili marka sesi (smc-ses.js): örnek + kaçınılacak kelimeler style'a eklenir; #stil metni önce gelir, toplam ≤ STIL_MAX */
  if(window.SMCSes&&SMCSes.stilAl){var sv=SMCSes.stilAl(STIL_MAX-(q['style']?q['style'].length+2:0));if(sv&&sv['style'])q['style']=(q['style']?q['style']+'\n\n':'')+sv['style']}
  if(cfg.govde)cfg.govde(q);
  return q;
}
/* L13 A1-3: #hedef hata metni alanın görünen adını söyler (LinkedIn "Gönderinin amacı" → Amaç); bilinmeyen sayfada eski ad.
   byux10 (Y1): blogda alan istemde yazının kapanış çağrısıdır, etiketi "Okuru neye yönlendirelim?"; hata metni aynı adı tırnak içinde söyler */
var HEDEF_AD={linkedin:['Amaç','The goal'],blog:['“Okuru neye yönlendirelim?” alanı','The “Where should readers go next?” field']};
function hedefAd(){return HEDEF_AD[cfg&&cfg.kind]||['Hedef','The goal']}
function dogrula(){
  var ilk=null,k=konuDeger();
  alanHata(konu,konuHataEl,'');if(hedef)alanHata(hedef,hedefHataEl,'');if(stil)alanHata(stil,stilHataEl,'');formNot('');
  if(!k){alanHata(konu,konuHataEl,T('Konu boş. Ne hakkında yazacağını bir cümleyle anlat.','The topic is empty. Describe what to write about in one sentence.'));ilk=konu}
  else if(k.length>KONU_MAX){konuAsimYaz(k.length-KONU_MAX);ilk=konu}
  if(hedef&&cfg.hedefMax&&hedef.value.replace(/\s+/g,' ').trim().length>cfg.hedefMax){var ha=hedefAd();alanHata(hedef,hedefHataEl,T(ha[0]+' en çok '+cfg.hedefMax+' karakter olabilir.',ha[1]+' can be at most '+cfg.hedefMax+' characters.'));ilk=ilk||hedef}
  if(stil&&stil.value.trim().length>STIL_MAX){var dt=$('#stil-acilir');if(dt)dt.open=true;alanHata(stil,stilHataEl,T('Örnek metin en çok '+STIL_MAX+' karakter olabilir; kısalt.','The example can be at most '+STIL_MAX+' characters; shorten it.'));ilk=ilk||stil}
  if(ilk){formAc(ilk);return false}
  return true;
}

/* ---- yükleniyor: döner metin, geçen süre, ilerleme çubuğu (tahmini; gerçek ilerleme değildir) ---- */
var yukT=null,yukBas=0,yukIlkZ=null;
function sureYaz(s){var m=Math.floor(s/60),x=s%60;return m+':'+(x<10?'0':'')+x}
function yukBasla(){
  yukBas=Date.now();var me=$('#yuk-metin'),se=$('#yuk-sure'),bar=$('#d-yuk .st-ilerleme span'),liste=cfg.yuk||[],son=-1,beklenen=cfg.sure||20;
  if(bar)bar.style.setProperty('--ilerleme','2%');
  /* gkux5 inceleme #1: #yuk-metin html'de ilk adımla dolu gelir ve bölge gizliden görünüre geçer; aynı metni yeniden yazmak okunmaz.
     Bölge önce boşalır, ilk adım kısa gecikmeyle yazılır (ust-hesap.js duyur deseni): yükleme bir kez ve güvenilir duyurulur. */
  clearTimeout(yukIlkZ);yukIlkZ=null;if(me&&liste[0]&&liste[0][0]<=0)me.textContent='';
  function adim(ilk){
    var s=Math.floor((Date.now()-yukBas)/1000),i=-1;
    liste.forEach(function(x,n){if(s>=x[0])i=n});
    if(i!==son&&i>=0&&me){son=i;var m=T(liste[i][1],liste[i][2]);if(ilk===true)yukIlkZ=setTimeout(function(){yukIlkZ=null;if(yukT)me.textContent=m},60);else{clearTimeout(yukIlkZ);yukIlkZ=null;me.textContent=m}}
    if(se)se.textContent=T('Geçen süre ','Elapsed ')+sureYaz(s)+(cfg.sureMetin?' · '+T(cfg.sureMetin[0],cfg.sureMetin[1]):'');
    if(bar)bar.style.setProperty('--ilerleme',Math.min(94,Math.round(100*(1-Math.exp(-s/(beklenen*0.75)))))+'%');
  }
  adim(true);clearInterval(yukT);yukT=setInterval(adim,1000);
}
function durdur(){clearInterval(yukT);yukT=null;clearTimeout(yukIlkZ);yukIlkZ=null}

/* ---- üretim ---- */
function hakYok(){duvarGoster(duvarSc(),true)}
/* kvux6 (Y4): sayfanın bildirdiği video kaydı ya da seslendirme sürerken yeni üretim başlamaz (kurguyu yeniden kurmak kaydı sessizce iptal eder,
   seslendirmeyi yarıda keser). Formdan da gelinse neden bir kez söylenir: #form-not (role=alert) yeter, #durum'a ayrıca yazılmaz.
   Söz "Yeniden üret"e bağlı olduğundan üretmeyi söyler; iki kayıtta da düğmenin adı "İptal" */
var KILIT_SOZ={kayit:T('Video kaydediliyor; bitince ya da İptal edince yeniden üretebilirsin.','Your video is recording; you can regenerate when it finishes or you press Cancel.'),
  ses:T('Seslendirme sürüyor; bitince ya da İptal edince yeniden üretebilirsin.','The voiceover is still being created; you can regenerate when it finishes or you press Cancel.')};
function kilitNeden(){return mesgulNeden.kayit?'kayit':mesgulNeden.ses?'ses':''}
function uret(){
  if(!cfg||D.mesgul)return;
  var kn=kilitNeden();if(kn){formNot(KILIT_SOZ[kn],'uyari');return}
  if(D.hakHata){kotaOdak();return}
  if(!dogrula())return;
  if(D.left===0&&!D.hakBilinmez){hakYok();return}
  var q=istekKur();
  if(cfg.dogrula){var m=cfg.dogrula(q);if(m){formNot(m,'hata');return}}
  var boy=0;try{boy=new Blob([JSON.stringify(q)]).size}catch(e){boy=JSON.stringify(q).length*3}
  if(boy>GOVDE_MAX){var dt=$('#stil-acilir');if(stil&&stil.value.trim()){if(dt)dt.open=true;alanHata(stil,stilHataEl,T('Örnek metni ya da konuyu kısalt.','Shorten the example text or the topic.'));formAc(stil)}else{alanHata(konu,konuHataEl,T('Örnek metni ya da konuyu kısalt.','Shorten the example text or the topic.'));formAc(konu)}return}
  uretOnay(function(){yukle(q)});
}
/* kvux11 (AK-C3): yeni taslak ekrandaki kurgunun yerine geçer. Kurgu kayda girmeyen bir şey taşıyorsa (Video: seslendirme ya da sahneye
   yüklenen dosya; Görsel: yalnız yüklenen dosya) istekten önce kit onayı: "Yeniden üret" / "Vazgeç"; Vazgeç'te istek atılmaz, odak tetikte
   kalır. Okuyucu sayfanın kancası (cfg.kayip) ya da kurgunun S.kurguKayip'i; LinkedIn/IG/Reels/Blog'da ikisi de yok: soru çıkmaz, akış aynı.
   Soru açıkken ikinci gönderim yeni soru açmaz. Kit yoksa eski akış (sormadan) */
var uretSoruluyor=false;
function uretKayip(){var W=window.Studyo,f=cfg&&typeof cfg.kayip==='function'?cfg.kayip:W&&typeof W.kurguKayip==='function'?W.kurguKayip:null;if(!f)return false;try{return !!f()}catch(e){return false}}
function uretOnay(devam){
  if(uretSoruluyor)return;
  var ck=window.ck,O=window.ckOdak;
  if(!uretKayip()||!ck||typeof ck.onayla!=='function'){devam();return}
  var gor=!!(cfg&&cfg.kind==='carousel'),o={baslik:T('Yeni taslak üretilsin mi?','Generate a new draft?'),
    metin:gor?T('Yeni taslak ekrandakinin yerine geçer. Düzenlemelerin Geçmiş’te kalır; yüklediğin dosyalar bu sekmeden silinir.','The new draft replaces the one on screen. Your edits stay in History; the files you uploaded are removed from this tab.')
      :T('Yeni taslak ekrandakinin yerine geçer. Düzenlemelerin Geçmiş’te kalır; seslendirme ve yüklediğin dosyalar bu sekmeden silinir.','The new draft replaces the one on screen. Your edits stay in History; the voiceover and the files you uploaded are removed from this tab.'),
    tamam:T('Yeniden üret','Regenerate'),iptal:T('Vazgeç','Cancel'),tehlike:true};
  uretSoruluyor=true;
  Promise.resolve(O&&typeof O.onayDialog==='function'?O.onayDialog(o):ck.onayla(o)).then(function(ok){uretSoruluyor=false;if(ok&&!D.mesgul&&!kilitNeden())devam()},function(){uretSoruluyor=false});
}
function yukle(q){
  q=q||D.sonGovde;if(!q)return;D.sonGovde=q;
  var no=++D.istek,gi=secili('scene_images');D.vazgec=false;D.ac=window.AbortController?new AbortController():null;
  sonBekBitir(false);gecBekBitir();uretMesgul(true);goster('yuk',false);yukGoster();yukBasla();
  /* gkux5 AK-A2-4: ilk adımı yalnız #yuk-metin (role=status) duyurur; o bölge olmayan sayfada eski genel duyuru kalır.
     İnceleme #1: bölge varken ortak duyuru boşaltılır (Tekrar dene'den önceki hata metni yükleme boyunca bayat kalmaz). */
  var ym=$('#yuk-metin');if(ym&&ym.getAttribute('role')==='status')durum('');else durum(T(cfg.yuk&&cfg.yuk[0]?cfg.yuk[0][1]:'Yazılıyor…',cfg.yuk&&cfg.yuk[0]?cfg.yuk[0][2]:'Writing…'));
  tsAl().then(function(tok){if(no!==D.istek)throw {kod:'vazgec'};q.ts=tok;q.t=Date.now()-T0;return post(cfg.yol,q,cfg.ms,false,D.ac)}).then(function(r){
    if(no!==D.istek)return;
    durdur();tsSifirla();hakAl(r);D.acik=true;depo('smc-acik','1');var g=gunAl();if(g)depo('smc-son',g);
    D.deneme=0;D.rid=null;uretMesgul(false);uretBitti();
    var ds=r&&Array.isArray(r.drafts)?r.drafts:[];
    if(!ds.length){hataGoster('llm_fail',true,false);return}
    /* gkux3: istekteki görsel seçimi sonuçla saklanır (sunucuya gitmez; brif "Ayarları değiştirdin" ve kayıt için) */
    var qs=q;if(gi){qs={};for(var a in q)qs[a]=q[a];qs.scene_images=gi}
    D.kartVar=true;D.son={r:r,q:qs};sonDegisti();aktarimBitir();
    cfg.goster(r,q);goster('sonuc',true);
    sonKaydet(r,qs);
    kayitNot(r);
    durum((cfg.hazirMetin?T(cfg.hazirMetin[0],cfg.hazirMetin[1]):T('Taslak hazır.','Draft ready.'))+kayitHataEk());
  },function(h){if(no!==D.istek)return;durdur();tsSifirla();uretMesgul(false);uretBitti();hataIsle(h||{kod:'genel'});sonKoru()});
}
/* L14 B1-2: ≤1023'te yükleme kartı formun altında kalıyordu (390'da Vazgeç ilk ekranın dışında). Kart en yakın kenara kaydırılır
   (block:'nearest'; yapışkan çubukların payı scroll-padding'de); odak meşgul düğmede kalır, azaltılmış harekette anında.
   byux10 (G2-2, O10): Video ve Görsel'de (VK; byux12a'dan beri Blog da) kompakt kipe geçiş sayfayı zaten başa alır, kart özetin altında görünür: ikinci kaydırma yok. */
function yukGoster(){var y=$('#d-yuk');if(VK||!y||y.hidden||window.innerWidth>1023||!y.scrollIntoView)return;
  try{y.scrollIntoView({block:'nearest',behavior:azHareket()?'auto':'smooth'})}catch(e){}}
/* kv2ux9 (4.1): vazgeçme görünür bildirimle söylenir (tek duyuru, bildirimin kendi canlı bölgesi); konu alanı doluysa konunun durduğu da yazar */
function vazgec(){D.vazgec=true;D.istek++;if(D.ac)try{D.ac.abort()}catch(e){}durdur();uretMesgul(false);uretBitti();goster(D.kartVar?'sonuc':'bos',false);bildirim(konu&&konu.value.trim()?T('Vazgeçildi. Konun duruyor.','Cancelled. Your topic is still here.'):T('Vazgeçildi.','Cancelled.'));quotaSor();var bd=VK&&kip==='kompakt'&&$('#brif-duzenle');if(bd)bd.focus();else konu.focus()}
/* Oturumlu üretimde worker LinkedIn, Instagram, blog ve video (karusel dahil) taslağı için draft_ids döner (geçmişte 3 gün kalır).
   Planla yalnız cfg.taslakId veren sayfada (LinkedIn, video/görsel); sayfa seçili sekmenin kimliğini verir.
   Bağlantı kuyruk sayfasına gider (?taslak=<id>, EN ?draft=<id>); kuyruk taslağı Geçmiş'ten okuyup formu doldurur. */
var TASLAK_RE=/^[1-9]\d{0,14}$/;
/* F18-2 Videoya çevir: aynı taslak AI Video'da brif olur (?kaynak=d:<id>, EN ?source=). Yalnız /gen/quota aivideo_posttan:true iken
   görünür (hak-cip.js smcHak.avpt; [data-avpt] yanıt gelince yeniden açılır/kapanır) */
function avptYaz(id){var k=$('#kayit-avpt'),a=k&&k.querySelector('a');if(!a)return;id=String(id==null?'':id);var H=window.smcHak;
  if(!TASLAK_RE.test(id)){k.hidden=true;a.removeAttribute('href');k.removeAttribute('data-avpt');return}
  a.href=(EN?'/en/ai-video?source=d:':'/ai-video?kaynak=d:')+id;k.setAttribute('data-avpt','');k.hidden=!(H&&typeof H.avpt==='function'&&H.avpt())}
/* F18-5 Gönderi hakemi: kayıt yanıtında hakem:true (AIVIDEO_F18.hakem açık) varsa seçili taslak /gen/hakem ile ayrıca puanlanır.
   Üretimi beklemez; hata/zaman aşımında rozet hiç görünmez (yeniden denemez). Puan deneysel tahmindir, asla garanti değildir.
   Kanca varyantı ilk satırı değiştirir (cfg.kancaUygula; sayfa geri al ile döner); puan sunucudaki ilk metne göredir. */
var HAKEM_YOL=/^\/gen\/(linkedin|instagram)$/,hakemOnb={};
function hakemKutu(){var h=$('#hakem');if(h)return h;var n=$('#kayit-not');if(!n||!n.parentNode)return null;
  h=el('div','not hakem');h.id='hakem';h.setAttribute('role','status');h.hidden=true;n.parentNode.insertBefore(h,n.nextSibling);return h}
function hakemGizle(){var h=$('#hakem');if(h){h.hidden=true;h.textContent=''}D.hakemId=null}
function hakemYaz(id){id=String(id==null?'':id);
  if(!D.hakemAcik||!cfg||!HAKEM_YOL.test(cfg.yol||'')||!TASLAK_RE.test(id)){hakemGizle();return}
  D.hakemId=id;var h=hakemKutu();if(!h)return;h.hidden=true;h.textContent='';
  var o=hakemOnb[id];if(o){if(o.r)hakemCiz(h,id,o.r);return}
  hakemOnb[id]={bekle:true};
  post('/gen/hakem',{draft_id:id,lang:EN?'en':'tr'},20000).then(function(r){
    if(!r||typeof r.puan!=='number'||!isFinite(r.puan)){hakemOnb[id]={hata:true};return}
    hakemOnb[id]={r:r};if(D.hakemAcik&&D.hakemId===id){var k=hakemKutu();if(k)hakemCiz(k,id,r)}
  },function(){hakemOnb[id]={hata:true}});
}
function hakemCiz(h,id,r){h.textContent='';
  var puan=Math.max(0,Math.min(100,Math.round(r.puan))),b=el('p','hakem-rozet');
  b.appendChild(el('strong',null,T('Viral potansiyeli (deneysel): ','Viral potential (experimental): ')+puan+'/100'));
  b.appendChild(d.createTextNode(' — '+T('tahmindir, garanti değildir','an estimate, not a guarantee')));h.appendChild(b);
  var dt=el('details','hakem-ayrinti');dt.appendChild(el('summary',null,T('Neyi güçlendirebilirsin?','What could you strengthen?')));
  var ul=el('ul');(Array.isArray(r.en_dusuk)?r.en_dusuk:[]).slice(0,3).forEach(function(x){if(!x||typeof x!=='object')return;
    var li=el('li');li.appendChild(el('strong',null,String(x.ad||x.kod||'')+' · '+(Number(x.puan)|0)+'/5'));
    if(typeof x.oneri==='string'&&x.oneri)li.appendChild(d.createTextNode(' — '+x.oneri));ul.appendChild(li)});
  if(ul.firstChild)dt.appendChild(ul);
  var ks=(Array.isArray(r.kancalar)?r.kancalar:[]).filter(function(k){return typeof k==='string'&&k.trim()}).slice(0,3);
  if(ks.length&&cfg&&typeof cfg.kancaUygula==='function'){
    dt.appendChild(el('p','hakem-baslik',T('Kanca varyantları (ilk satırı değiştirir)','Hook variants (replace the first line)')));
    var kd=el('div','hakem-kancalar');
    ks.forEach(function(k){var bt=el('button','btn btn-cizgi hakem-kanca',k);bt.type='button';
      bt.setAttribute('aria-label',T('İlk satırı bununla değiştir: ','Replace the first line with: ')+k);
      bt.addEventListener('click',function(){if(D.hakemId!==id)return;var ok=false;try{ok=cfg.kancaUygula(k)!==false}catch(e){}
        if(ok)durum(T('İlk satır değişti; puan ilk metne göredir. İstersen geri alabilirsin.','First line replaced; the score is for the original text. You can undo it.'))});
      kd.appendChild(bt)});
    dt.appendChild(kd)}
  h.appendChild(dt);h.hidden=false}
/* ilk satırı kancayla değiştirir (sunucu gonderi-hakem ilkSatir ile aynı tanım: ilk \n'e kadar; satır sonu yoksa ilk cümle).
   tum: metnin tamamı kancadır (Reels ekran metni; sunucuda gövde "kanca\n\nsöz" olduğundan ilk satır kancanın tamamı) */
function kancaDegis(metin,k,tum){metin=String(metin==null?'':metin);k=String(k==null?'':k).replace(/[\r\n]+/g,' ').trim();if(!k)return metin;
  var i=metin.indexOf('\n');if(i>=0)return k+metin.slice(i);if(tum)return k;
  var m=/^[\s\S]*?[.!?…](?=\s+\S)/.exec(metin);return m?k+metin.slice(m[0].length):k}
/* L14 C5-2: yayın kuyruğu yalnız Pro/Enterprise planında (sunucu plans.js QUEUE_PLANS; yönetici muafiyeti hak sınırları içindir, kuyruk
   plan kuralı aynı). Planla yalnız plan bilinip izin veriyorsa görünür (Basic'te kuyruk sayfası iş açtırmaz). Son taslak /gen/quota
   yanıtından önce geri gelebilir: plan bilinene kadar gizli kalır, plan gelince (hakAl) son kimlikle yeniden çizilir. */
var KUYRUK_PLAN=/^(pro|enterprise)$/;
function kuyrukAcik(){return !!D.plan&&KUYRUK_PLAN.test(D.plan)}
function planlaYaz(id){avptYaz(id);hakemYaz(id);D.planlaId=String(id==null?'':id);planlaGoster()}
function planlaGoster(){var a=$('#kayit-planla');if(!a)return;var k=$('#kayit-planla-k')||a,id=D.planlaId||'';
  if(!TASLAK_RE.test(id)||!kuyrukAcik()){k.hidden=true;a.removeAttribute('href');return}
  a.href=(EN?'/en/publish-queue?draft=':'/yayin-kuyrugu?taslak=')+id;k.hidden=false}
/* gkux14 (O10, GR-A4-2, DG-A4-5): kayıt bilgisi tek yerde, başlığın altındaki bilgi satırında (#son-not, sonSatir): "Geçmiş’e kaydedildi ·
   27 Aralık 14:05’e kadar duruyor · Geçmişi aç" (igux9 dili: gün sayısı değil kesin silinme anı). Eski yeşil şerit (#kayit-not, sayfa sonu)
   kabukça boş ve gizli tutulur (HTML aynı; #hakem onun yanına kurulur). ts: kaydın anı (geri yüklemede k.ts, Geçmiş'ten açılışta
   created_at); yoksa şimdi (yeni üretim, refine). Kayıt yapılamadıysa (girişli üretim, yanıtta draft_ids yok) aynı satır uyarı olur. */
/* li2ux10: ekrandaki sonuç değişince (yeni üretim, Temizle, geri yükleme) numara artar; eski sonuçtan başlayan bir düzenlemenin geç yanıtı
   (Studyo.refine) yeni sonucun ya da boş ekranın kayıt satırına yazamaz */
function sonDegisti(){D.sonNo=(D.sonNo||0)+1}
function kayitNot(r,tek,ts){var n=$('#kayit-not');if(n){n.textContent='';n.hidden=true}koruK($('#son-not'),function(){kayitNot0(r,tek,ts)})}
function kayitNot0(r,tek,ts){D.hakemAcik=!!(r&&r.hakem===true);if(!D.hakemAcik)hakemGizle();D.kayitHata=null;D.kayitIds=null;
  var kb=$('#kayit-bilgi');if(kb&&kb.parentNode)kb.parentNode.removeChild(kb);
  if(!(r&&Array.isArray(r.draft_ids)&&r.draft_ids.length)){if(ts==null&&kayitBekleniyor(r))D.kayitHata={tur:'kayit',n:r.drafts.length};kayitHataYaz();return}
  var p=sonSatir();if(!p)return;
  kb=el('span');kb.id='kayit-bilgi';var sm=$('#son-not-m');p.insertBefore(kb,sm?sm.nextSibling:p.firstChild);
  D.kayitIds=r.draft_ids.map(String);
  var an=silinmeAn(ts==null?Date.now():ts);if(ts==null)D.sonYazildi='';
  var km=el('span');km.id='kayit-bilgi-m';km.setAttribute('data-an',an);kb.appendChild(km);kayitBilgiMetin(km,ts!=null?D.sonYazildi:'');
  var a=el('a',null,T('Geçmişi aç','Open History'));a.href=EN?'/en/hesap/history':'/hesap/gecmis';kb.appendChild(a);
  /* L14 C1-3: sayfanın kendi yayın kartı varsa (cfg.kayitPlanla===false: LinkedIn, gkux14'ten beri Görsel ve Video) kayıt satırında ikinci bir
     Planla yok. Ayraç bağlantıyla aynı kapta (#kayit-planla-k): plan kuyruğa izin vermiyorsa (C5-2) ikisi birlikte gizlenir */
  if(cfg&&typeof cfg.taslakId==='function'&&cfg.kayitPlanla!==false){var pk=el('span');pk.id='kayit-planla-k';pk.hidden=true;var pl=el('a',null,T('Planla','Schedule'));pl.id='kayit-planla';pl.setAttribute('aria-label',T('Seçili taslağı yayın kuyruğunda planla','Schedule the selected draft in the publishing queue'));
    pk.appendChild(d.createTextNode('\u00a0· '));pk.appendChild(pl);kb.appendChild(pk)}
  /* ayraç bağlantıyla aynı kapta: gizliyken boş " · " kalmaz */
  var vk=el('span');vk.id='kayit-avpt';vk.hidden=true;var v=el('a',null,T('Videoya çevir','Turn into video'));v.setAttribute('aria-label',T('Seçili taslağı AI Video brifine çevir','Turn the selected draft into an AI Video brief'));
  vk.appendChild(d.createTextNode('\u00a0· '));vk.appendChild(v);kb.appendChild(vk);
  if(cfg&&typeof cfg.taslakId==='function')planlaYaz(cfg.taslakId(r.draft_ids,!!tek));else avptYaz(r.draft_ids[0]);
  kayitHataYaz()}
/* byux10 (A8-2 / G3-2, igux9 dili): geri getirilen taslakta iki cümle ("Son taslağın dün yazıldı." + "Geçmiş’e kaydedildi · … · Geçmişi aç")
   tek satır olur: "Dün yazıldı · Geçmiş’te 28 Aralık 19:58’e kadar duruyor · Geçmişi aç" (EN "Written yesterday · In History until 28 December,
   19:58 · Open History"). yazildi: sonTarih ("bugün", "dün", "23 Aralık’ta"; EN "today", "yesterday", "on 23 December"); boşsa yeni kayıt dili. */
function kayitBilgiMetin(km,yazildi){var an=km.getAttribute('data-an')||'';
  if(!yazildi){km.textContent=T('Geçmiş’e kaydedildi\u00a0· ','Saved to History\u00a0· ')+(an?T(an+' kadar duruyor\u00a0· ','Kept until '+an+'\u00a0· '):'');return}
  var y=EN?'Written '+yazildi:yazildi.charAt(0).toLocaleUpperCase('tr-TR')+yazildi.slice(1)+' yazıldı';
  km.textContent=y+'\u00a0· '+(an?T('Geçmiş’te '+an+' kadar duruyor\u00a0· ','In History until '+an+'\u00a0· '):T('Geçmiş’e kaydedildi\u00a0· ','Saved to History\u00a0· '))}
/* gkux14: Geçmiş'teki silinme anı = kayıt anı + 3 gün (sunucu DRAFT_KEEP_DAYS, SON_GUN). "27 Aralık 14:05’e" (EN "27 December, 14:05"); yerel saat
   (Geçmiş sayfasıyla aynı: smc-hesap.js silinmeBilgi). TR yönelme eki saatin okunuşundan: son okunan sayı dakika, dakika 00 ise saat
   ("14:05’e", "09:40’a", "12:00’ye", "16:30’a", "00:00’a"). An geçmişte ya da okunamıyorsa boş (satır yalnız "Geçmiş’e kaydedildi"). */
var SAAT_YON_BIR=['a','e','ye','e','e','e','ya','ye','e','a'],SAAT_YON_ON=['a','a','ye','a','a','ye'];
function saatYon(y){var n=y.getMinutes()||y.getHours();return n%10?SAAT_YON_BIR[n%10]:SAAT_YON_ON[n/10]}
function silinmeAn(ts,simdi){var an=Number(ts)+SON_GUN;if(!isFinite(an)||an<=(simdi==null?Date.now():simdi))return '';
  try{var y=new Date(an),L=EN?'en-GB':'tr-TR',g=y.toLocaleDateString(L,{day:'numeric',month:'long'}),s=y.toLocaleTimeString(L,{hour:'2-digit',minute:'2-digit'});
    return EN?g+', '+s:g+' '+s+'’'+saatYon(y)}catch(e){return ''}}
/* gkux14: kayıt hatası. 'kayit' = girişli üretimin yanıtında draft_ids yok (sunucu Geçmiş'e yazamadı ya da oturum düşmüş; yeniden kayıt ucu yok,
   tekrar üretim hak harcar: eylem yok). 'medya' = görsel/kurgu kaydı (POST /app/drafts/:id/media) başarısız: yerel kopya duruyor; ağ, 5xx,
   408 ve 429'da "Tekrar dene" aynı kaydı yeniden gönderir. Satır kit ck-uyari--uyari olur (Video başlık şeridinde kendi .not-uyari'si),
   kod yalnız ck-durum__kod'da. Satır canlı bölge değil: duyuru durum() ile bir kez (üretimde "hazır" duyurusuna eklenir). */
function kayitBekleniyor(r){return !!(r&&Array.isArray(r.drafts)&&r.drafts.length&&!ORNEK_KIP&&$('#kayit-not')&&oturumJeton())}
/* inceleme: üç taslaklı sayfalarda (LinkedIn, IG, Reels) çoğul; medya 401 = oturum kapanmış (giriş bağlantısı), 404 = taslak Geçmiş'te yok */
function kayitHataMetin(h){var y=sonAcik();
  if(h.tur==='kesik')return kesikMetin(h);
  if(h.tur==='medya')return h.oturum?T('Oturumun kapanmış; son düzenlemeni Geçmiş’e kaydetmek için yeniden giriş yap. Şimdilik bu tarayıcıda duruyor.','Your session has ended; sign in again to save your latest edit to History. For now it’s kept in this browser.')
    :h.kod==='404'?T('Bu taslak artık Geçmiş’te yok, saklama süresi dolmuş olabilir. Son düzenlemen bu tarayıcıda duruyor.','This draft is no longer in History; its storage time may have ended. Your latest edit is kept in this browser.')
    :T('Son düzenlemen Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.','Your latest edit couldn’t be saved to History; it’s kept in this browser.');
  if(h.n>1)return y?T('Bu taslaklar Geçmiş’e kaydedilemedi; bu tarayıcıda duruyorlar.','These drafts couldn’t be saved to History; they’re kept in this browser.'):T('Bu taslaklar Geçmiş’e kaydedilemedi.','These drafts couldn’t be saved to History.');
  return y?T('Bu taslak Geçmiş’e kaydedilemedi; bu tarayıcıda duruyor.','This draft couldn’t be saved to History; it’s kept in this browser.'):T('Bu taslak Geçmiş’e kaydedilemedi.','This draft couldn’t be saved to History.')}
/* kvux8 (DG-D1): Geçmiş'e giden kopya sınırı (sunucu 8 KB, istemci studyo-kurgu.js MB_HEDEF) yüzünden alt satır ya da sondaki sahne düştüyse
   (m.kesik) kayıt satırı bunu söyler: kayıt başarılı (bilgi parçası "Geçmiş’e kaydedildi · … · Geçmişi aç" yerinde kalır), uyarı onun yanına eklenir.
   Sahne atımı ancak bütün alt satırlar boşalınca başlar: sahne düştüyse kalanların alt satırı da yoktur, ikisi birlikte söylenir. Görsel'de "slayt",
   Video'da "sahne". TR sayı eki okunuştan (13’ü, 12’si, 6’sı, 10’u, 20’si). acilis: eksik kopya başka cihazda / Geçmiş'ten açıldı (sonUygula,
   kesikAcilis); eksikler studyo-medya.js taslakCevir ile yalnız birebir eşleşen sahnelerden, AI'ın ilk metniyle tamamlanmıştır. Açıklama
   kısalması burada değil, açıklama alanının altında (studyo-kurgu.js ackSinir, gkux15). */
var SAYI_EK=['','i','si','ü','ü','i','sı','si','i','u'],SAYI_EK_ON=['ı','u','si','u','ı','si','ı','i','i','ı'];
function sayiEk(n){n=Math.abs(Math.floor(n));return n%10?SAYI_EK[n%10]:SAYI_EK_ON[Math.floor(n/10)%10]}
function kesikMetin(h){var gs=!!(cfg&&cfg.kind==='carousel'),sd=h.n0>h.n1,cok=gs?' slides':' scenes',
  tr=sd?h.n0+(gs?' slayttan ':' sahneden ')+h.n1+'’'+sayiEk(h.n1):h.sub+(gs?' slaytın':' sahnenin')+' alt satırı',
  en=sd?h.n1+' of '+h.n0+cok+' fit':(h.sub===1?'sub line of 1'+(gs?' slide':' scene'):'sub lines of '+h.sub+cok)+' didn’t fit';
  if(h.acilis)return T('Bu taslak Geçmiş’e eksik kaydedilmişti: '+tr+(sd?' sığmıştı'+(h.sub?', alt satırları sığmamıştı':''):' sığmamıştı')+'. Bulabildiğimiz eksikleri AI’ın ilk yazdığı metinle doldurduk; bir göz at.',
    'This draft was saved to History incomplete: '+(sd?'only ':'the ')+en+(sd&&h.sub?', without their sub lines':'')+'. We filled the gaps we could with the AI’s first version; take a look.');
  return T('Geçmiş’e '+tr+(sd?' sığdı'+(h.sub?', alt satırları sığmadı':''):' sığmadı')+'; tam hâli yalnız bu tarayıcıda duruyor.',
    (sd?'Only ':'The ')+en+' in History'+(sd&&h.sub?', without their sub lines':'')+'; the full version is only in this browser.')}
function kesikOzet(m){var k=m&&m.kesik;if(!k||typeof k!=='object'||Array.isArray(k)||!Array.isArray(m.scenes)||!m.scenes.length)return null;
  var n1=m.scenes.length,n0=Number(k.sahne),s=Array.isArray(k.sub)?k.sub.length:0;n0=Number.isInteger(n0)&&n0>n1?n0:n1;
  return n0>n1||s>0?{n0:n0,n1:n1,sub:s}:null}
function kayitHataEk(){var h=D.kayitHata;return h&&h.tur==='kayit'?' '+kayitHataMetin(h):''}
/* kit uyarı kutusunun simgesi (.ck-ikon, kutunun doğrudan çocuğu) */
function uyariSimge(yol){var s=d.createElementNS(NS,'svg'),y=d.createElementNS(NS,'path');s.setAttribute('class','ck-ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  y.setAttribute('d',yol);s.appendChild(y);return s}
/* li2ux10 (DZ-5): uyarı kutusunun simgesi (kit: simge kutunun ilk çocuğu); düz not satırında ve hata bitince yok */
function kayitSimge(p,uyari){var s=p&&p.querySelector('.ck-ikon');
  if(!uyari){if(s)s.parentNode.removeChild(s);return}
  if(!s)s=uyariSimge('M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.1');
  if(p.firstChild!==s)p.insertBefore(s,p.firstChild)}
/* kv2ux9 (8.2): kayıt uyarısı her araçta kit uyarı kutusu (Video'nun koyu şeridinde de): solda metin, altında küçük satır (kod + Geçmişi aç), sağda tek eylem */
function kayitHataYaz(){var h=D.kayitHata,p=$('#son-not'),kb=$('#kayit-bilgi'),sm=$('#son-not-m'),kh=$('#kayit-hata');
  if(!h){if(kh&&kh.parentNode)kh.parentNode.removeChild(kh);if(kb)kb.hidden=false;if(sm)sm.hidden=false;
    if(p){kayitSimge(p,false);p.className=satirSinif;if(!p.firstChild&&p.parentNode)p.parentNode.removeChild(p)}return}
  p=p||sonSatir();if(!p)return;var uy='son-not ck-uyari ck-uyari--uyari';
  if(!kh){kh=el('span');kh.id='kayit-hata';p.insertBefore(kh,kb?kb.nextSibling:sm?sm.nextSibling:p.firstChild)}
  /* kvux8 inceleme #3: eksik kopya hata değil; bilgi parçası (Geçmişi aç, Videoya çevir, Planla dahil) görünür kalır, uyarı metni onun ardından
     tek parça (ck-uyari__metin, esnek değil: satır dar gelince kendi satırına iner); eylem yok, Geçmişi aç bilgi parçasında */
  if(h.tur==='kesik'){kh.className='ck-uyari__metin';kh.textContent=kayitHataMetin(h);if(kb)kb.hidden=false;if(sm)sm.hidden=false;p.className=uy;kayitSimge(p,true);return}
  kh.className='ck-uyari__govde';kh.textContent='';kh.appendChild(el('span','ck-uyari__metin',kayitHataMetin(h)));
  var alt=el('span','son-not__alt');if(h.kod)alt.appendChild(el('span','ck-durum__kod',T('Kod: ','Code: ')+h.kod));
  /* eylem: Yeniden dene (geçici hata) ya da Giriş yap (401); Geçmişi aç kodun yanında (medya hatasında taslak Geçmiş'te durur; bilgi parçası gizliyken bağlantı kaybolmaz; 404'te yok) */
  var e=el('span','ck-uyari__eylem');
  if(h.tekrar){var b=el('button','btn btn-cizgi btn-kucuk',T('Yeniden dene','Try again'));b.type='button';b.id='kayit-tekrar';
    if(h.bekle){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true')}b.addEventListener('click',kayitTekrar);e.appendChild(b)}
  if(h.tur==='medya'&&h.oturum){var g=el('a',null,T('Giriş yap','Sign in'));g.href=hesapYol(false);e.appendChild(g)}
  else if(h.tur==='medya'&&h.kod!=='404'){var a=el('a',null,T('Geçmişi aç','Open History'));a.href=EN?'/en/hesap/history':'/hesap/gecmis';alt.appendChild(a)}
  if(alt.firstChild)kh.appendChild(alt);
  if(e.firstChild)kh.appendChild(e);
  if(kb)kb.hidden=true;if(sm)sm.hidden=true;p.className=uy;kayitSimge(p,true)}
var hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
/* medya kaydı sonucu (yalnız en son istek, sayfa açıkken; id satırdaki taslaklardan biriyse) */
function medyaHata(id,no,kalici,kod,tekrar,m){if(kalici||medyaS[id]!==no||!D.kayitIds||D.kayitIds.indexOf(id)<0)return;
  var o=D.kayitHata,once=!!(o&&o.tur==='medya'&&o.id===id),bek=once&&o.bekle;
  var oturum=kod==='401';if(oturum)oturumSina();
  D.kayitHata={tur:'medya',id:id,kod:kod,tekrar:!!tekrar,oturum:oturum,m:m};koruK($('#son-not'),kayitHataYaz);if(!once||bek)durum(kayitHataMetin(D.kayitHata))}
/* kvux8: kayıt geçti ama kopya küçültmede eksildiyse (kesikOzet) satıra uyarı eklenir. Duyuru yalnız "tam → eksik" geçişinde ve kalan sahne sayısı
   değişince (inceleme #4: yazdıkça değişen alt satır sayısı sessizce güncellenir; metin aynıysa yeniden çizilmez). Açılış notu (acilis) aynı
   sayılarla gelen eksik kayıtta yerinde kalır. Sonraki tam sığan kayıt eksik kopya uyarısını sessizce kaldırır (açılış notu kalır: o açılan
   kopyayı anlatır); yalnız önceki medya hatası "Geçmiş’e kaydedildi." diye duyurulur. Odak satırın içindeyse (Tekrar dene) bilgi parçasının
   bağlantısına, yoksa sonuç başlığına geçer. */
function medyaTamam(id,no,m){var o=D.kayitHata;if(medyaS[id]!==no)return;
  var ks=kesikOzet(m),kh=$('#kayit-hata'),ic=!!(kh&&kh.contains(d.activeElement)),O=window.ckOdak,a;
  function odak(){if(!ic)return;a=$('#kayit-bilgi a');if(O&&O.odakVer)O.odakVer([a,$('#sonuc-baslik')]);else if(a)a.focus()}
  if(ks&&D.kayitIds&&D.kayitIds.indexOf(id)>=0){var h={tur:'kesik',id:id,n0:ks.n0,n1:ks.n1,sub:ks.sub},ay=!!(o&&o.tur==='kesik'&&o.id===id);
    if(ay&&(o.acilis?o.n0===h.n0&&o.n1===h.n1&&o.sub===h.sub:kesikMetin(o)===kesikMetin(h)))return;
    D.kayitHata=h;koruK($('#son-not'),kayitHataYaz);odak();
    if(!ay||o.n1!==h.n1)durum(kesikMetin(h));return}
  if(!o||o.id!==id||!(o.tur==='medya'||o.tur==='kesik'&&!o.acilis))return;
  D.kayitHata=null;kayitHataYaz();odak();
  if(o.tur==='medya')durum(T('Geçmiş’e kaydedildi.','Saved to History.'))}
/* kvux8 inceleme #6: eksik kopya (media.kesik) Geçmiş'ten ya da başka cihazda açılınca satır bunu söyler (aynı cihazda tam kopya açılır, işaret
   yoktur). Duyuru metni döner (sonUygula "geri getirildi" duyurusuna ekler). Kayıt satırı yoksa ya da satırda başka bir hata varsa boş. */
function kesikAcilis(m){var ks=kesikOzet(m),id=D.kayitIds&&D.kayitIds[0];if(!ks||!id||D.kayitHata)return '';
  D.kayitHata={tur:'kesik',acilis:true,id:id,n0:ks.n0,n1:ks.n1,sub:ks.sub};koruK($('#son-not'),kayitHataYaz);return kesikMetin(D.kayitHata)}
function kayitTekrar(){var h=D.kayitHata;if(!h||h.tur!=='medya'||!h.tekrar||h.bekle)return;
  /* düğme yeniden çizilmez (odak üstünde kalır): yalnız meşgul işaretlenir; sonuç medyaTamam / medyaHata'dan */
  if(!hasOwn(medyaB,h.id))medyaB[h.id]=h.m===undefined?null:h.m;h.bekle=true;var b=$('#kayit-tekrar');if(b){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true')}medyaGonder(h.id,false)}

function hataIsle(h){
  var k=h.kod||'genel';if(k==='vazgec')return;var s=typeof h.left==='number';if(s)hakAl(h);
  if(cfg&&typeof cfg.hataIsle==='function'&&cfg.hataIsle(h))return;
  /* A15: oturum yok/süresi dolmuş → giriş duvarı; deneme bitti → teklif + planlar */
  if(k==='login_required'){oturumSina();D.giris=true;D.left=0;D.hakBilinmez=false;duvarGoster('giris',true);return}
  if(k==='trial_ended'){D.dBitti=true;if(typeof h.trial_ends_at==='string')D.dSon=h.trial_ends_at;if(typeof h.plan==='string')D.plan=h.plan;D.left=0;D.hakBilinmez=false;duvarGoster('deneme',true);return}
  if(k==='limit'){duvarGoster(h.scope==='plan'&&D.plan==='demo'?'demo':/^(global|plan|user)$/.test(h.scope||'')?h.scope:'user',true);return}
  if(k==='not_ready'){D.acik=false;depo('smc-acik',null);duvarGoster('yakinda',true);return}
  if(k==='llm_limit'){duvarGoster('kapasite',true);return}
  /* doğrulanmamış smc hesabı (403 email_unverified, hak düşmez); yeniden gönderme Ayarlar sayfasında, kalıcı uyarı ust-hesap.js'te; kaux7: aynı cümle form notunda baştan (dogrulaNotEsitle) */
  if(k==='email_unverified'){goster(D.kartVar?'sonuc':'bos',false);durum('');formNot(DOGRULA_SOZ,'uyari');return}
  if(k==='too_large'||k==='slow_down'||(k==='bad_input'&&/^(topic|goal|style)$/.test(h.field||''))){
    goster(D.kartVar?'sonuc':'bos',false);durum('');
    if(k==='slow_down'){formNot(T('İstek çok hızlı geldi. Birkaç saniye sonra yeniden dene.','The request came in too fast. Try again in a few seconds.'),'uyari');return}
    if(h.field==='goal'&&hedef){var ha=hedefAd();alanHata(hedef,hedefHataEl,T(ha[0]+' kabul edilmedi; kısaltıp yeniden dene.',ha[1]+' wasn’t accepted; shorten it and try again.'));formAc(hedef);return}
    if((h.field==='style'||k==='too_large')&&stil&&stil.value.trim()){var dt=$('#stil-acilir');if(dt)dt.open=true;alanHata(stil,stilHataEl,T('Örnek metin kabul edilmedi; kısaltıp yeniden dene.','The example text wasn’t accepted; shorten it and try again.'));formAc(stil);return}
    alanHata(konu,konuHataEl,k==='too_large'?T('Metin çok uzun. Konuyu kısalt.','The text is too long. Shorten the topic.'):hataCumle(HATA.bad_input));formAc(konu);return}
  if(k==='bad_input'){hataGoster('bad_input_alan'+(h.charged?'-charged':''),true,s);return}
  hataGoster(k+(h.charged?'-charged':''),true,s);
}
function hataGoster(kod,odak,hakBilgi){
  var ch=/-charged$/.test(kod),k=kod.replace(/-charged$/,''),h=HATA[k]||HATA.genel;D.hata=HATA[k]?k:'genel';
  $('#hata-baslik').textContent=h.b;var hm=$('#hata-metin');hm.textContent=h.m||'';hm.hidden=!h.m;
  var ik=$('#d-hata .st-simge');if(ik){ik.classList.toggle('st-simge-uyari',h.e==='istemci');ik.classList.toggle('st-simge-hata',h.e!=='istemci')}
  var hk=$('#hata-hak');
  var ay=D.plan&&D.plan!=='anon'?ayBilgi():null;
  hk.textContent=ch&&D.yonetici?T('Yönetici hesabı: kullanıcı sınırı yok.','Admin account: no per-user limit.'):ch&&ay&&ay.ek?T('Bu deneme 1 hak kullandı. Bu ay '+ay.kalan+' hakkın kaldı ('+ay.ek+' ek dahil).','This attempt used 1 credit. '+ay.kalan+' credits left this month ('+ay.ek+' extra included).'):ch&&ay&&D.plan==='demo'?T('Bu istek 1 hak kullandı. Denemedeki '+ay.limit+' hakkından '+ay.kalan+' kaldı.','This attempt used 1 credit. '+ay.kalan+' of your trial’s '+ay.limit+' left.'):ch&&ay?T('Bu deneme 1 hak kullandı. Bu ay '+ay.limit+' hakkından '+ay.kalan+' kaldı.','This attempt used 1 credit. '+ay.kalan+' of this month’s '+ay.limit+' left.'):ch&&typeof D.left==='number'?T('Bu deneme 1 hak kullandı. Bugün '+D.cap+' hakkından '+D.left+' kaldı.','This attempt used 1 credit. '+D.left+' of today’s '+D.cap+' left.'):h.e==='istemci'?T('Hakkının düşüp düşmediği henüz belli değil. Tekrar denersen aynı istek gider; hak iki kez düşmez.','We can’t tell yet whether a credit was used. Trying again sends the same request; you won’t be charged twice.'):T('Hakkın düşmedi.','No credit used.');
  var b=$('#hata-tekrar');b.setAttribute('data-e',h.e);b.removeAttribute('aria-label');
  if(h.e==='duzenle')b.textContent=T('Konuyu düzenle','Edit topic');
  else if(h.e==='yenile')b.textContent=T('Sayfayı yenile','Refresh page');
  else if(h.e==='istemci'&&D.deneme<1)b.textContent=T('Yeniden dene','Try again');
  else{b.textContent=T('Yeniden dene · 1 hak','Try again · 1 credit');b.setAttribute('aria-label',T('Yeniden dene, 1 hak','Try again, 1 credit'))}
  hataKodYaz(T('Kod','Code'),h.e==='istemci'?(k==='zaman'?'timeout':'network'):(h.kod||k),h.e==='istemci'?'':D.rid);
  goster('hata',odak);durum(h.b);
}
/* byux10 (A7-1 / G6-1): hata kartında kod kendi satırında; istek no ayrı satırda ilk 8 karakterle (tamamı title'da) ve yanında "Kopyala"
   simge düğmesi (aria-label + title). Tam değer kopyalanır; sonuç kit bildirimiyle, kopyalanamazsa numara bildirimde yazılı. LinkedIn'de
   L9 B8-1 ile kurulan düzenin aynısı (sınıflar onunkiler: studyo-linkedin.css sütun düzeni ve 32/44 px düğme o sayfada aynen; LinkedIn'in
   metin bölücüsü öğe görünce dokunmaz). Öbür sayfalarda .st-kod satır içi akar: kod satırı <br> ile biter (LinkedIn'in inline-flex satırında
   etkisiz). Bağlantı/istemci hatasında istek no yok (yalnız Kod satırı). */
var KOPYA_IK=[['rect',{x:'9',y:'9',width:'12',height:'12',rx:'2'}],['path',{d:'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'}]];
function kopyaIkon(){var s=d.createElementNS(NS,'svg');s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  KOPYA_IK.forEach(function(x){var e=d.createElementNS(NS,x[0]);for(var a in x[1])e.setAttribute(a,x[1][a]);s.appendChild(e)});return s}
function bildirim(m,tur){var ck=window.ck;if(ck&&typeof ck.toast==='function')ck.toast({metin:m,tur:tur||'bilgi'});else toast(m)}
function hataKodYaz(kodAd,kod,rid){var p=$('#hata-kod');if(!p)return;p.textContent='';
  var s1=el('span','li-kod-satir',kodAd+': ');s1.appendChild(el('span','li-kod-deger',kod));p.appendChild(s1);
  rid=String(rid||'');if(!rid)return;s1.appendChild(el('br'));
  var s2=el('span','li-kod-satir',T('İstek no','Request ID')+': '),v=el('span','li-kod-deger',rid.slice(0,8));v.title=rid;s2.appendChild(v);
  /* byux10 inceleme #4: numara ile düğme arasında boşluk (forced-colors'ta düğme kenarı metne yapışıyordu); LinkedIn'in inline-flex
     satırında boşluk düğümü çizilmez, o sayfanın 4 px aralığı aynen */
  s2.appendChild(d.createTextNode(' '));
  var ad=T('İstek numarasını kopyala','Copy request ID'),b=el('button','btn btn-hafif btn-kucuk li-istek-kopya');b.type='button';b.title=ad;b.setAttribute('aria-label',ad);
  b.appendChild(kopyaIkon());
  b.addEventListener('click',function(){kopyala(rid,function(){bildirim(T('İstek numarası kopyalandı.','Request ID copied.'),'basari')},
    function(){bildirim(T('Otomatik kopyalanamadı. İstek no: ','Couldn’t copy automatically. Request ID: ')+rid)})});
  s2.appendChild(b);p.appendChild(s2)}
function tekrarKur(){var b=$('#hata-tekrar');if(!b)return;b.addEventListener('click',function(){
  var e=b.getAttribute('data-e');
  /* doğrulayıcı K6: 422 refused/bad_input → konu alanı aria-invalid + aria-describedby'deki #konu-hata metni; yazınca temizlenir (:611) */
  if(e==='duzenle'){var hh=HATA[D.hata]||HATA.genel;goster(D.kartVar?'sonuc':'bos',false);alanHata(konu,konuHataEl,hataCumle(hh));formAc(konu,b);konu.select();return}
  if(e==='yenile'){oturumDepo('smc-konu',konu.value);location.reload();return}
  if(D.left!==null&&D.left<=0&&!D.hakBilinmez){hakYok();return}
  /* kvux2 DG-A1: sunucu hatasından sonra "Tekrar dene" son gövdeyi aynı istek kimliğiyle gönderir. Faturalı başarısız denemeden sonra
     sunucu aynı kimliğe tek ücretsiz tekrar açar; kimlik zaten kullanıldıysa sunucu normal ücrete kendisi düşer.
     Yeni kimlik yalnız başarıdan sonra (yukle başarı dalı sıfırlar, istekKur yenisini üretir). Düğme etiketi ve #hata-hak metni aynen. */
  if(e==='istemci')D.deneme++;else D.deneme=0;
  /* kvux2 inceleme #3: 200 + boş taslakta başarı dalı kimliği sıfırladı (sunucu o kimliği başarılı saydı); tekrar yeni kimlikle gider ki
     faturalı başarısızlıkta ücretsiz tekrar yine açılsın. Yeni kimlik bu yolda da yalnız bir başarıdan sonra doğar. */
  if(!D.rid&&D.sonGovde)D.sonGovde.rid=D.rid=uuid();
  yukle(D.sonGovde);
})}

/* ---- duvar: hak bitti / bağlantı / kapasite / çok yakında + iki isteğe bağlı çıkış ---- */
/* L12 B9-2: aylık hakkın somut yenilenme tarihi (form altındaki satırla aynı hesap: hak-cip.js smcHak.ayYenile); okunamazsa eski genel ifade */
function ayYenMetin(){var H=window.smcHak,s='';try{s=H&&typeof H.ayYenile==='function'?H.ayYenile():''}catch(e){}return tarihMetin(s)||T('ayın ilk günü','the 1st of the month')}
function duvarHucre(sc,x){
  if(x==='BITIS'){var bt=tarihMetin(D.dSon);return sc==='deneme'?(bt?T(bt+' tarihinde bitti','ended on '+bt):T('14 gün · bitti','14 days · ended')):(bt||T('14 gün sonunda','after 14 days'))}
  return x===YEN?yenMetin():x===AY_YEN?ayYenMetin():x}
/* L12 A6-1/B9-1: duvarın eylemi dökümün altında ayrı düğme satırı (#duvar-eylem, .st-hata-alt düzeni: esnek, sarılır). Birincil [data-birincil]:
   panel.js #uret aria-disabled iken onu data-ck-birincil yapar (sayfanın tek amber dolgusu); ikincil btn-cizgi. Eylemsiz duvarda satır gizli. */
function duvarEylem(v){
  var yer=$('#duvar-dokum');if(!yer||!yer.parentNode)return;var s=$('#duvar-eylem');
  if(!s){s=el('div','st-hata-alt');s.id='duvar-eylem';yer.parentNode.insertBefore(s,yer.nextSibling)}
  var l=v.e==='giris'?[[T('Ücretsiz kayıt ol','Sign up free'),hesapYol(true),true],[T('Giriş yap','Sign in'),hesapYol(false),false]]:
    v.e==='planlar'?[[T('Planları karşılaştır','Compare plans'),EN?'/en/pricing':'/fiyatlar',true]]:[];
  koruK(s,function(){s.textContent='';s.hidden=!l.length;
    l.forEach(function(x){var a=el('a','btn '+(x[2]?'btn-ana':'btn-cizgi'),x[0]);a.href=x[1];if(x[2])a.setAttribute('data-birincil','');s.appendChild(a)})});
}
function duvarHazirla(sc){
  var v=DUVAR[sc]||DUVAR.user;D.scope=sc;D.yakinda=sc==='yakinda';if(sc!=='yakinda'&&sc!=='kapasite')D.left=0;
  /* L12 A6-2: başlığı tekrarlayan ilk cümle (giriş, çok yakında, kapasite) yazılmaz, yalnız yeni bilgi kalır; metinler aynen, yeni vaat yok */
  var tekrar=sc==='giris'||sc==='yakinda'||v.b.replace(/\.$/,'')===v.h;
  $('#duvar-baslik').textContent=v.h;$('#duvar-metin').textContent=tekrar?v.m:v.b+' '+v.m;
  var dl=$('#duvar-dokum');koruK(dl,function(){dl.textContent='';dl.hidden=!v.d.length;
    v.d.forEach(function(x){var w=el('div');w.appendChild(el('dt',null,x[0]));w.appendChild(el('dd',null,duvarHucre(sc,x[1])));dl.appendChild(w)})});
  duvarEylem(v);
  var tsk=$('#duvar-taslak');if(tsk)tsk.hidden=!D.kartVar;
  /* L12 A6-3: giriş ve çok yakında bir hata değil: simge nötr; uyarı tonu yalnız hak/kapasite duvarlarında */
  var ik=$('#d-duvar .st-simge');if(ik)ik.classList.toggle('st-simge-uyari',!/^(yakinda|giris)$/.test(sc));
  var cb=$('#c-bekle'),bv=$('#b-vaat'),br=$('#b-riza-yazi');
  if(cb)cb.textContent=D.yakinda?T('Açılış için bekleme listesi','Waitlist for the launch'):T('Hesaplı sürüm için bekleme listesi','Waitlist for the account version');
  if(bv)bv.textContent=D.yakinda?T('Araç açılınca ilk sen haber al.','Be the first to hear when the tool opens.'):T('Hesaplı sürüm açılınca ilk sen haber al: marka sesi, takvim, ekip onayı.','Be the first to hear when the account version opens: brand voice, calendar, team approval.');
  if(br)br.textContent=D.yakinda?T('E-posta adresimin açılış duyurusu için işlenmesini kabul ediyorum.','I agree to my e-mail address being processed for the launch announcement.'):T('E-posta adresimin hesaplı sürüm duyurusu için işlenmesini kabul ediyorum.','I agree to my e-mail address being processed for the account-version announcement.');
  var bk=$('#bekleme');if(bk)bk.hidden=/^(plan|user|giris|deneme|demo)$/.test(sc)||(/^(global|kapasite)$/.test(sc)&&!girisGerek()); /* A9b: hesabı olan kullanıcıya hesaplı sürüm bekleme listesi gösterilmez; A15: giriş/deneme duvarında da;
     gkux5 DG-A6-1: girişliyken genel kapasite ve kapasite duvarında da (yalnız Teklif al ve süre bilgisi kalır); oturumsuz misafirde aynen */
  var cz=$('#c-biz'),czs=cz&&cz.closest('section');if(czs)czs.hidden=D.yakinda||sc==='giris'; /* A15: deneme bitti → mevcut Teklif al kalır */
  var tb=czs&&$('[data-teklif]',czs);if(tb)tb.setAttribute('data-teklif',sc==='kapasite'?'cap':'limit');
  /* gkux6 (gkux5 inceleme #4): Görsel'de kapasite duvarının tek çıkışı "Teklif al": sayfanın birincili olur (panel.js data-birincil-yedek).
     Günlük sınır ve genel kapasite duvarında olmaz ("Senden istenen: hiçbir şey" / "senin kullanımınla ilgili değil" metinleriyle çelişir) */
  if(tb&&VG)tb.toggleAttribute('data-birincil-yedek',sc==='kapasite');
  /* L12 A6-1/B9-1: duvar görünürken #uret aria-disabled + nötr (sayfanın birincili duvarın eylemi); görünüm değişince goster() geri açar
     (çok yakında ve kapasite kilidi quotaSor'a kadar kalır) */
  D.duvarKilit=true;if(uretB)uretB.setAttribute('aria-disabled','true');
}
function duvarGoster(sc,odak){durdur();uretMesgul(false);duvarHazirla(sc);goster('duvar',odak);durum(DUVAR[sc]?DUVAR[sc].h:'')}

/* ---- teklif penceresi + bekleme listesi (/submit) ---- */
var ROL={isletme:'işletme',ajans:'ajans',serbest:'serbest'};
function RIZA(){return 'Evet — metin v1 (https://app.socialmediacorner.co/'+(EN?'en/privacy':'kvkk')+')'}
function gonder(tur,o){var f=tur==='bekleme'?[['E-posta',o.email],['Ad',o.name],['Rol',ROL[o.role]||''],['Açık rıza',o.consent?RIZA():''],['Ticari ileti izni',o.marketing?'Evet — v1':'']]:[['E-posta',o.email],['Ad',o.name],['Şirket',o.company],['Sektör',o.sector],['Kaynak',o.src],['Dil',dilAl()]];
  return post('/submit',{page:tur==='bekleme'?'/bekleme-listesi':'/teklif',fields:f.filter(function(x){return x[1]}),hp:o.website||''},15000)}
function gonderHata(h){var k=h&&h.kod;return k==='rate'?T('Kısa sürede çok gönderim oldu. Birkaç dakika sonra yeniden dene.','Too many submissions in a short time. Try again in a few minutes.'):k==='ag'?T('Bağlantı yok. İnternete bağlanınca yeniden dene.','No connection. Try again once you’re online.'):k==='zaman'?T('Yanıt gelmedi. Biraz sonra yeniden dene.','No response came back. Try again a bit later.'):T('Gönderilemedi. Alanları kontrol edip yeniden dene.','Couldn’t send. Check the fields and try again.')}
function alanlar(f){var o={};$$('input[name],textarea[name],select[name]',f).forEach(function(x){if(x.type==='checkbox')o[x.name]=x.checked;else if(x.type!=='radio'||x.checked)o[x.name]=x.value});return o}
function pasif(b){return b.getAttribute('aria-disabled')==='true'}
function epostaBak(inp,hataEl){var v=inp.value.trim(),ok=v.length>0&&inp.checkValidity();
  if(ok){hataEl.hidden=true;hataEl.textContent='';inp.removeAttribute('aria-invalid')}
  else{hataEl.textContent=v?T('E-posta adresi eksik görünüyor. Örn. ad@sirket.com','That e-mail address looks incomplete. E.g. name@company.com'):T('E-posta yaz; sana buradan ulaşacağız.','Enter your e-mail; that’s how we’ll reach you.');hataEl.hidden=false;inp.setAttribute('aria-invalid','true')}
  return ok}
var teklifAc=function(){};
function teklifKur(){
  var dlg=$('#teklif'),tForm=$('#t-form'),tTamam=$('#t-tamam');if(!dlg||!tForm)return;var tBtn=$('button[type="submit"]',tForm),acan=null;
  teklifAc=function(k,btn){
    acan=btn||null;if(tForm.hidden)tForm.reset();tForm.hidden=false;tTamam.hidden=true;tTamam.textContent='';
    $('#t-eposta-hata').hidden=true;$('#t-eposta').removeAttribute('aria-invalid');
    $('#t-kaynak').value=KAYNAK[k]||'top';$('#t-hata').textContent='';$('#teklif-kapat').hidden=true;
    tBtn.textContent=T('Teklif iste','Request a quote');tBtn.removeAttribute('aria-disabled');
    if(dlg.showModal){if(!dlg.open)dlg.showModal()}else dlg.setAttribute('open','');
    $('#teklif-baslik').focus();
  };
  /* menüdeki Teklif al: menü kapanınca bağlantı görünmez; odak hesap düğmesine döner */
  function geriOdak(){var O=window.ckOdak;if(O&&O.geriVer){O.geriVer(acan,['#hesap-dugme']);return}if(!acan||!acan.focus)return;if(acan.getClientRects&&!acan.getClientRects().length){var hb=$('#hesap-dugme');if(hb){hb.focus();return}}acan.focus()}
  function kapat(){if(dlg.close)dlg.close();else{dlg.removeAttribute('open');geriOdak()}}
  function bos(){return !$$('input:not([type="hidden"]),textarea,select',tForm).some(function(x){return x.type==='checkbox'?x.checked:x.value.trim()})}
  $('#teklif-kapat').addEventListener('click',kapat);$('#teklif-vazgec').addEventListener('click',kapat);
  dlg.addEventListener('click',function(e){if(e.target===dlg&&tForm.hidden===false&&bos())kapat()});
  dlg.addEventListener('close',geriOdak);
  tForm.addEventListener('submit',function(e){
    e.preventDefault();if(pasif(tBtn))return;$('#t-hata').textContent='';
    if(!epostaBak($('#t-eposta'),$('#t-eposta-hata'))){$('#t-eposta').focus();return}
    tBtn.setAttribute('aria-busy','true');tBtn.setAttribute('aria-disabled','true');mesgulSes(tForm,T('Gönderiliyor…','Sending…'));
    gonder('teklif',alanlar(tForm)).then(function(){tBtn.removeAttribute('aria-busy');tBtn.removeAttribute('aria-disabled');mesgulSes(tForm,'');
      tForm.hidden=true;tTamam.hidden=false;$('#teklif-kapat').hidden=false;tTamam.textContent=T('Talebin ulaştı. Ekip e-postayla döner; teklif ihtiyaca göre hazırlanır.','We’ve received your request. The team will reply by e-mail; the quote is prepared to fit your needs.');tTamam.focus()},
      function(h){tBtn.removeAttribute('aria-busy');tBtn.removeAttribute('aria-disabled');mesgulSes(tForm,'');$('#t-hata').textContent=gonderHata(h)});
  });
  /* kaux6 (UX-7): [data-teklif] tıklama dinleyicisi ust-hesap.js teklifKur'da (her sayfada tek kural); diyalog varken açıcı burası */
  window.smcTeklif=function(k,b){olay('quote_click',KAYNAK[k]||'top');teklifAc(k,b)};
}
function bekleKur(){
  var bForm=$('#b-form'),bRiza=$('#b-riza'),bBtn=$('#b-gonder'),bRizaHata=$('#b-riza-hata'),bTamam=$('#b-tamam'),bEposta=$('#b-eposta');if(!bForm)return;
  function rizaYaz(){bBtn.setAttribute('aria-disabled',bRiza.checked?'false':'true');if(bRiza.checked)alanHata(bRiza,bRizaHata,'')}
  bRiza.addEventListener('change',rizaYaz);
  bForm.addEventListener('submit',function(e){
    e.preventDefault();if(bBtn.getAttribute('data-gidiyor'))return;
    /* Faz 6: iki alan birlikte denetlenir, odak DOM sırasındaki ilk aria-invalid alana */
    var rOk=bRiza.checked;if(!rOk)alanHata(bRiza,bRizaHata,T('Listeye eklemek için açık rıza kutusunu işaretlemen gerekiyor.','To join the list you need to tick the explicit consent box.'));
    var eOk=epostaBak(bEposta,$('#b-eposta-hata'));
    if(!rOk||!eOk){var ilkH=bForm.querySelector('[aria-invalid="true"]')||(rOk?bEposta:bRiza);ilkH.focus();return}
    bBtn.setAttribute('aria-busy','true');bBtn.setAttribute('aria-disabled','true');bBtn.setAttribute('data-gidiyor','1');mesgulSes(bForm,T('Ekleniyor…','Adding…'));
    gonder('bekleme',alanlar(bForm)).then(function(){bBtn.removeAttribute('aria-busy');bBtn.removeAttribute('data-gidiyor');mesgulSes(bForm,'');rizaYaz();bForm.hidden=true;bTamam.hidden=false;
      bTamam.textContent=T('Listeye eklendin. ','You’re on the list. ')+(D.yakinda?T('Araç açılınca haber veririz.','We’ll let you know when the tool opens.'):T('Hesaplı sürüm açılınca haber veririz.','We’ll let you know when the account version opens.'));bTamam.focus()},
      function(h){bBtn.removeAttribute('aria-busy');bBtn.removeAttribute('data-gidiyor');mesgulSes(bForm,'');rizaYaz();alanHata(bEposta,$('#b-eposta-hata'),gonderHata(h))});
  });
}

/* ---- hak sorgusu ---- */
/* doğrulayıcı K5: API yoksa ya da araç açılmadıysa (not_ready) Görselli notu 12 sn "Plan bilgisi alınıyor…"da kalmasın; hak bilindi sayılır ('yok') */
function hakKapali(){D.kapali=true;D.hakSoruluyor=false;hakGeldi=true;try{d.dispatchEvent(new CustomEvent('studyo:hak',{detail:{kaynak:'kapali'}}))}catch(e){}}
/* doğrulayıcı K1/K2: Tekrar dene sonucu #durum (role=status) ile duyurulur; Görselli notu canlı bölge değil (radyo değişiminde çift okuma olmasın) */
/* L13 inceleme #4 (§2.2 tek duyuru): Tekrar dene artık plan uyarısında; başarıda görsel notu okunmaz. Form altı satırı (#st-form-alt,
   aria-live) kalan hakkı zaten söylüyorsa ikinci duyuru yok; söylemiyorsa (misafir, hak bilinmez) tek cümle. Bir tur sonra: hakYaz satırı yazsın */
function hakTekrarDuyur(m){if(!D.hakTekrar)return;D.hakTekrar=false;if(m){durum(m);return}
  setTimeout(function(){var fa=$('#st-form-alt');if(!(fa&&!fa.hidden&&fa.textContent))durum(T('Plan bilgisi alındı.','Got your plan details.'))},0)}
/* L13 A2-1 (YOL §2.4 durum sözleşmesi): /gen/quota başarısızken (not_ready hariç) birincil düğmenin hemen üstünde kit uyarısı
   (.ck-uyari--uyari): başlık, kısa neden, ck-durum__kod (HTTP durumu ya da network/timeout) ve tek eylem "Tekrar dene". #uret aria-disabled
   (nedeni uyarının başlığı, uretAciklama). Görsel notu yalnız kısa neden söyler (hakNotMetni). Sorgu sürerken düğme aria-busy +
   aria-disabled, etiketi değişmez (K2). Uyarıya rol verilmez: duyuru #durum'dan tek kez (tek duyuru kuralı). Yer: #uret'in hemen
   önü; düğme tek çocuklu bir sarmalayıcıdaysa (LinkedIn .li-gonder-dugme, ≤1023 yapışkan) sarmalayıcının önü. */
var kotaUy=null,KOTA_YAZ=[];
function kotaBaslik(){return navigator.onLine===false?T('Bağlantı yok','You’re offline'):T('Plan bilgisi alınamadı','We couldn’t check your plan')}
function kotaKod(){return D.hakHata==='zaman'?'timeout':D.hakHata==='ag'||!D.hakKod?'network':String(D.hakKod)}
function kotaUyariKur(){
  if(kotaUy&&kotaUy.isConnected)return kotaUy;if(!uretB||!uretB.parentNode)return null;
  var yer=uretB.parentNode!==form&&uretB.parentNode.children.length===1?uretB.parentNode:uretB;
  var k=el('div','ck-uyari ck-uyari--uyari st-kota-uyari'),g=el('div','ck-uyari__govde'),b=el('p','ck-uyari__baslik'),kd=el('p','ck-durum__kod'),e=el('div','ck-uyari__eylem');
  k.id='st-kota-uyari';k.hidden=true;b.id='st-kota-uyari-b';kd.id='st-kota-kod';
  g.appendChild(b);g.appendChild(el('p','ck-uyari__metin',T('Kalan hakkını göremiyoruz; üretim kapalı.','Credits unknown; generating is paused.')));g.appendChild(kd);
  /* eylem gövdenin içinde (başlık, neden, kod, düğme alt alta): dar form sütununda (336 px, 390) yan yana sıkışmaz; kit sınıfları aynen */
  e.appendChild(hakTekrarDugme());g.appendChild(e);k.appendChild(g);yer.parentNode.insertBefore(k,yer);
  return (kotaUy=k);
}
/* uyarıyı D.hakHata'ya göre çizer; gizliyken görünür olduysa true döner (ilk görünüş duyurusu) */
function kotaUyariYaz(){
  var hata=!!D.hakHata,k=hata?kotaUyariKur():kotaUy;if(!k)return false;var once=!k.hidden,ic=k.contains(d.activeElement),b=$('button',k);
  if(hata){$('#st-kota-uyari-b',k).textContent=kotaBaslik();$('#st-kota-kod',k).textContent=T('Kod: ','Code: ')+kotaKod();if(uretB&&!D.mesgul)uretB.setAttribute('aria-disabled','true')}
  if(b){if(D.hakSoruluyor){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true')}else{b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled')}}
  k.hidden=!hata;uretEsitle();brifYaz();
  /* sorun çözüldü, odak uyarıdaydı: kaybolan düğmenin yerine hemen altındaki birincil (yoksa konu) */
  if(!hata&&ic){var O=window.ckOdak;if(O&&O.odakVer)O.odakVer([uretB,konu]);else if(uretB)uretB.focus()}
  return hata&&!once;
}
/* kilitli üret'e dokunma, Enter ya da Ctrl/⌘+Enter: odak uyarının Tekrar dene düğmesine (tarayıcı kaydırma payıyla görünür alana alır).
   L13 inceleme #1: video/görselde sonuç görünümündeyken (kompakt) form kapalı çekmecede ve inert: önce çekmece açılır (brif "Yeniden üret",
   hata görünümündeki Tekrar dene); odak dönüşü tetikleyene (cekKapat) */
function kotaOdak(tetik){var b=kotaUy&&!kotaUy.hidden&&$('button',kotaUy);if(!b)return false;
  var kc=VK&&kip==='kompakt';if(kc&&!cek.acik)cekAc(tetik);
  try{b.focus(kc?{preventScroll:true}:undefined)}catch(e){b.focus()}return true}
/* AI Video F5: /gen/quota yanıtı hak-cip.js smcHak.av'a gider (menü bağlantısı + smc:aivideo olayı); hata = null (görünürlük değişmez) */
function avBildir(r){var H=window.smcHak;if(H&&typeof H.av==='function')H.av(r)}
/* kaux2 inceleme #1, #2: donus = bfcache dönüşündeki tazeleme (smcKabukHak). Hak bittiyse duvar açılıştaki gibi gelir (odak taşınmaz;
   sonuç görünümü, zaten duvar ve üretim sürerken dokunulmaz). Tazeleme başarısızsa bilinen son değer kalır: uyarı çıkmaz, üretim kilitlenmez */
function quotaSor(ilk,donus){
  if(!API){hakKapali();avBildir(null);return}
  D.hakSoruluyor=true;
  return D.hakSoz=hakSor().then(function(r){
    D.hakSoruluyor=false;D.hakHata='';
    D.acik=true;D.kapali=false;depo('smc-acik','1');hakAl(r);avBildir(r);D.hakBilinmez=false;hakGeldi=true;tsYukle();
    try{d.dispatchEvent(new CustomEvent('studyo:hak'))}catch(e){}
    hakTekrarDuyur();
    if(ilk&&D.view==='duvar'&&D.scope==='yakinda')goster(D.kartVar?'sonuc':'bos',false);
    /* L12 inceleme #2: hak duvarı görünürken hak geri geldiyse (gece yarısı, çevrimiçi olma, hak "Tekrar dene") duvar kapanır, goster() üret kilidini açar */
    if(D.view==='duvar'&&D.left>0&&/^(plan|user|global|demo)$/.test(D.scope))goster(D.kartVar?'sonuc':'bos',false);
    /* L12: duvar görünürken üret kilitli kalır (duvarın eylemi birincil) */
    if(uretB&&D.scope!=='kapasite'&&D.view!=='duvar'&&!D.mesgul)uretB.removeAttribute('aria-disabled');
    kotaUyariYaz();
    if((ilk||donus&&D.view!=='duvar'&&!D.mesgul)&&D.left<=0&&D.view!=='sonuc'){duvarGoster(duvarSc(),false);return}
    hakYaz();
  },function(h){
    D.hakSoruluyor=false;avBildir(null);
    if(donus&&!D.hakBilinmez&&!D.hakHata&&!(h&&h.kod==='not_ready')){hakYaz();return}
    /* Faz 3 açık sorun: ağ/zaman aşımı/sunucu hatasında "Plan bilgisi alınıyor…" asılı kalmasın; 'hata' durumu + Tekrar dene */
    /* L13 A2-1: uyarı birincilin üstünde; ilk görünüşte (sayfa açılışı, çevrimiçi olma) başlık bir kez duyurulur, Tekrar dene sonucu hakTekrarDuyur'da */
    if(!(h&&h.kod==='not_ready')){D.hakHata=(h&&h.kod)||'genel';D.hakKod=h&&h.status||0;try{d.dispatchEvent(new CustomEvent('studyo:hak',{detail:{kaynak:'hata'}}))}catch(e){}
      var yeni=kotaUyariYaz();if(D.hakTekrar)hakTekrarDuyur(hakHataMetni());else if(yeni)durum(kotaBaslik())}
    if(h&&h.kod==='not_ready'){D.hakTekrar=false;D.acik=false;depo('smc-acik',null);D.hakHata='';kotaUyariYaz();hakKapali();if(D.view==='bos'&&!D.kartVar||D.view==='duvar')duvarGoster('yakinda',false);return}
    hakYaz();
  });
}

/* ---- konu aktarımı (Görsele/Videoya dönüştür) ---- */
/* ?konu=… (blog otomatiğindeki "LinkedIn'e / Instagram'a uyarla"): yalnız konu alanına düz metin (value), denetim/görünmez
   karakterler boşluğa, en çok KONU_MAX; parametre adresten hemen silinir (yenileme/paylaşım tekrar doldurmaz). Üretim kendiliğinden başlamaz.
   Kaynak doğrulanamaz (herkes ?konu= bağlantısı gönderebilir): not yalnız aynı kökenin blog sayfalarından (Blog yazısı ya da Otomatik blog,
   TR/EN) gelindiyse "Blog yazından" der, öbür durumda nötr "Bağlantıdan aktarıldı; kontrol et" uyarısı.
   byux10 (E4-6): Blog yazısının Yayınla / Paylaş kartındaki "Instagram görseli" de /blog'dan gelir; eskiden yalnız Otomatik blog tanınıyordu. */
var BLOG_YOL=/^\/(en\/)?blog(-otomatik|-autopilot)?(\.html)?$/;
function blogdanMi(){
  try{var r=new URL(d.referrer);return r.origin===location.origin&&BLOG_YOL.test(r.pathname)}catch(e){return false}
}
function urlKonu(){
  var v;
  try{var q=new URLSearchParams(location.search);if(!q.has('konu'))return '';v=q.get('konu')||'';q.delete('konu');var s=q.toString();history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){return ''}
  return v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g,' ').replace(/\s+/g,' ').trim().slice(0,KONU_MAX);
}
function aktarimAl(){
  var anah=cfg&&cfg.aktarim||['studyo-konu','studyo-kanca','smc-konu'],v='',uk=konu?urlKonu():'',n=$('#aktarim-not');
  if(uk){if(!konu.value.trim()){konu.value=uk;konuSayacYaz();if(n){n.textContent=blogdanMi()?T('Blog yazından aktarıldı; istersen düzenle. Yazdırana kadar hakkından bir şey düşmez.','Carried over from your blog post; edit it if you like. Nothing is used from your allowance until you start writing.'):T('Konu açtığın bağlantıdan geldi; yazdırmadan önce kontrol et, istersen düzenle. Yazdırana kadar hakkından bir şey düşmez.','This topic came from the link you opened; check it before you start writing and edit it if you like. Nothing is used from your allowance until you start writing.');n.hidden=false}aktarildi=true}return}
  if(konu&&benzerAl())return;
  anah.concat(['smc-konu']).some(function(k){var x=oturumDepo(k);if(x){oturumDepo(k,null);v=x;return true}return false});
  if(v&&konu&&!konu.value.trim()){aktarildi=true;konu.value=v.slice(0,KONU_MAX+50);konuSayacYaz();if(n){n.textContent=T('Önceki taslaktan aktarıldı; istersen düzenle.','Carried over from your previous draft; edit it if you like.');n.hidden=false}}
}

/* Faz 13: Rakip Radarı "Benzerini oluştur" → sessionStorage smc-benzer {tur,kaynak:{firma,kanal,baslik,link,metin},ts}.
   10 dk geçerli; ts sayı değil/ileri tarihli/tur bilinmiyor → silinir. tur bu sayfanınsa okunur ve silinir; başka
   üreticinin türüyse dokunulmaz (o sayfaya gidilince işler). ?konu= varsa okunmaz. Konu kullanıcı tıkladığı için
   doluysa da üzerine yazılır; üretim kendiliğinden başlamaz. Not textContent ile kurulur. */
var BENZER_TUR={linkedin:'linkedin',blog:'blog',ig:'ig',carousel:'gorsel'},BENZER_TUR_VAR={linkedin:1,blog:1,ig:1,gorsel:1},benzerSonK=null;
function benzerTemiz(v){return String(v==null?'':v).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g,' ').replace(/\s+/g,' ').trim()}
function benzerKonu(k,dil){var en=dil?dil==='en':EN,ks=k&&k.kaynak||{},on=en?'Similar to this but original, not copied, in our brand’s voice. Source: ':'Bu içeriğe benzer ama özgün, kopyalamayan, markamızın sesiyle yaz. Kaynak: ',
  b=benzerTemiz(ks.baslik).slice(0,220),m=benzerTemiz(ks.metin).slice(0,2000),s;
  if(on.length+b.length>KONU_MAX)b=b.slice(0,Math.max(0,KONU_MAX-on.length-1)).trim()+'…';
  s=on+b;if(m){var kal=KONU_MAX-s.length-3;if(kal>=8)s+=' — '+(m.length>kal?m.slice(0,kal-1).trim()+'…':m)}
  return s.slice(0,KONU_MAX)}
function benzerNot(k){var n=$('#aktarim-not');if(!n)return;var b=benzerTemiz(k&&k.kaynak&&k.kaynak.baslik).slice(0,220);
  n.textContent='';n.classList.add('st-benzer');n.appendChild(d.createTextNode(T('Rakip içeriğinden ilham: ','Inspired by competitor content: ')+b+' '));
  n.appendChild(el('span','st-benzer__telif',T('Kopyalama: rakip metnini ve görsellerini olduğu gibi yayınlama; yalnız fikir al.','Don’t copy: never publish a competitor’s text or images as-is; take only the idea.')));
  var x=el('button','st-benzer__kapat',T('Kapat','Dismiss'));x.type='button';x.setAttribute('aria-label',T('Notu kapat','Dismiss note'));
  x.addEventListener('click',function(){n.hidden=true;if(konu)konu.focus()});n.appendChild(d.createTextNode(' '));n.appendChild(x);n.hidden=false}
function benzerAl(){var ham=oturumDepo('smc-benzer');if(!ham)return false;var k;try{k=JSON.parse(ham)}catch(e){oturumDepo('smc-benzer',null);return false}
  var tur=BENZER_TUR[cfg&&cfg.kind],simdi=Date.now(),gecerli=!!(k&&typeof k==='object'&&k.kaynak&&typeof k.kaynak==='object'&&typeof k.ts==='number'&&isFinite(k.ts)&&k.ts<=simdi+6e4&&simdi-k.ts<=6e5&&BENZER_TUR_VAR[k.tur]===1);
  if(!gecerli){oturumDepo('smc-benzer',null);return false}
  if(!tur||k.tur!==tur)return false;
  oturumDepo('smc-benzer',null);
  konu.value=benzerKonu(k);konuSayacYaz();aktarildi=true;benzerNot(k);benzerSonK=k;
  try{if(cfg&&typeof cfg.benzerUygula==='function')cfg.benzerUygula(k,{T:T})}catch(e){}
  return true}

/* ---- hash: #teklif ---- */
function hashOku(){var h=location.hash.replace(/^#/,'');if(!h)return;
  h.split('&').forEach(function(kv){var a=kv.split('='),v;try{v=decodeURIComponent(a[1]||'')}catch(e){v=''}
    if(a[0]==='teklif')teklifAc('top',null);
  })}

/* ---- kurulum ---- */
/* Faz 5 A-4: #uret aria-disabled="true" iken nedenini formun altındaki satır söyler (#st-form-alt, hak-cip.js); kalkınca
   bağ da kalkar. Hangi yol koyarsa koysun (meşgul, duvar, kapasite) tek gözlemci eşitler; öteki describedby kimlikleri kalır.
   L12: duvar görünürken form altı gizli (tekrar), neden duvarın başlığıdır (#duvar-baslik); goster() da eşitler (uretEsitle).
   L13 A2-1: plan bilgisi alınamadıysa neden birincilin üstündeki uyarının başlığıdır (#st-kota-uyari-b). */
function uretAciklama(b){
  var IDS=['st-form-alt','duvar-baslik','st-kota-uyari-b'];
  function esitle(){
    var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&IDS.indexOf(x)<0});
    if(b.getAttribute('aria-disabled')==='true')l.push(D.view==='duvar'&&$('#duvar-baslik')?'duvar-baslik':D.hakHata&&!D.mesgul&&$('#st-kota-uyari-b')?'st-kota-uyari-b':'st-form-alt');
    var v=l.join(' ');if(v===(b.getAttribute('aria-describedby')||''))return;
    if(v)b.setAttribute('aria-describedby',v);else b.removeAttribute('aria-describedby');
  }
  esitle();uretEsitle=esitle;
  if(window.MutationObserver)new MutationObserver(esitle).observe(b,{attributes:true,attributeFilter:['aria-disabled']});
}
/* örnek konu çipleri ([data-konu], sayfanın her yerinde): konu dolar, sayaç ve hata yenilenir. Fare ve klavyede odak konuya geçer, imleç sonda.
   byux10 (byux5 #8): dokunmatikte (pointerType touch/pen) odak konuya geçmez: ekran klavyesi açılıp örneği ve birincili örtmez. Odak taşınmadığı
   için dolum bir kez duyurulur; konu dolunca gizlenen çipte odak kalmışsa (Android) birincile geçer (sayfa kaymaz).
   byux10 inceleme #2: IG ve Reels'te örnekler formun altındaki boş önizlemede; dokunuşta konu ekranın dışındaysa (eskiden konu.focus()
   getiriyordu) konu ekranın ortasına kaydırılır (azaltılmış harekette anında), odak yine taşınmaz. Konu görünürse sayfa kaymaz. */
function konuGoster(){if(!konu||!konu.getBoundingClientRect||!konu.scrollIntoView||konu.closest&&konu.closest('[inert]'))return;
  var r=konu.getBoundingClientRect(),h=window.innerHeight||0;if(!r.height||(r.top>=0&&r.bottom<=h))return;
  konu.scrollIntoView({block:'center',behavior:azHareket()?'auto':'smooth'})}
function cipBagla(b){var dokun=false;
  b.addEventListener('pointerdown',function(e){dokun=e.pointerType==='touch'||e.pointerType==='pen'});
  b.addEventListener('click',function(e){var t=dokun&&!!e&&e.detail>0;dokun=false;
    konu.value=b.getAttribute('data-konu');konuSayacYaz();alanHata(konu,konuHataEl,'');
    if(t){durum(T('Konu yazıldı; istersen düzenle.','Topic added; edit it if you like.'));konuGoster();
      if(d.activeElement===b&&!b.getClientRects().length&&uretB&&!uretB.closest('[inert]'))try{uretB.focus({preventScroll:true})}catch(x){}return}
    konu.focus();var s=konu.value.length;try{konu.setSelectionRange(s,s)}catch(x){}})}
function formKur(){
  form=$('#form');if(!form)return;
  konu=$('#konu');konuSay=$('#konu-sayac');konuHataEl=$('#konu-hata');stil=$('#stil');stilSay=$('#stil-sayac');stilHataEl=$('#stil-hata');
  hedef=$('#hedef');hedefHataEl=$('#hedef-hata');uretB=$('#uret');formNotEl=$('#form-not');
  if(uretB)uretAciklama(uretB);
  if(uretB){dogrulaUye(window.smcUye);d.addEventListener('smc-uye',function(e){dogrulaUye(e.detail)})}
  form.addEventListener('submit',function(e){e.preventDefault();if(uretB&&uretB.getAttribute('aria-disabled')==='true'&&!D.mesgul){if(D.view==='duvar')goster('duvar',true);else if(D.hakHata)kotaOdak();return}uret()});
  /* L12 inceleme #1: kit aria-disabled düğmenin tıklamasını document yakalamasında durdurur (submit hiç olmaz). Duvar görünürken kilitli üret'e
     dokunmak/Enter/Space duvar başlığına götürür (≤1023 kaydırarak; dar ekranda duvar formun altında kalıyordu). window yakalaması kit'ten önce
     çalışır; tıklama yine kit'te durur. L13 A2-1: plan bilgisi alınamadıysa odak uyarının Tekrar dene düğmesine. L13 inceleme #1: kompakt
     kipte kilitli brif "Yeniden üret" de çıkışsız kalmaz (kotaOdak çekmeceyi açar, odak Tekrar dene'ye). byux10 inceleme #1: duvarda form
     inert olduğundan tık #uret'e ulaşmaz; kilitli alana (konu, pasif birincil, boşluk) dokunmak yine duvar başlığına götürür (duvarTikMi). */
  window.addEventListener('click',function(e){var t=e.target,by;if(D.mesgul||!t||!t.closest)return;if(duvarTikMi(e)){goster('duvar',true);return}if(uretB&&pasif(uretB)&&t.closest('#uret')===uretB){if(D.view==='duvar')goster('duvar',true);else if(D.hakHata)kotaOdak();return}by=t.closest('#brif-yeniden');if(by&&pasif(by)&&D.hakHata&&!kilitNeden())kotaOdak(by)},true);
  konu.addEventListener('input',function(){konuSayacYaz();if(!asimGosteriliyor()&&konuHataEl&&!konuHataEl.hidden)alanHata(konu,konuHataEl,'')});
  form.addEventListener('keydown',function(e){if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();uret()}});
  if(stil)stil.addEventListener('input',function(){sayacYaz(stil,stilSay,STIL_MAX);ozetYaz();if(stilHataEl&&!stilHataEl.hidden&&stil.value.trim().length<=STIL_MAX)alanHata(stil,stilHataEl,'')});
  if(hedef)hedef.addEventListener('input',function(){var s=$('#hedef-sayac');if(s)sayacYaz(hedef,s,cfg&&cfg.hedefMax||200)});
  form.addEventListener('click',acilirGoster);
  form.addEventListener('change',ozetYaz);
  /* Turnstile ilk etkileşimde yüklenir (araç açık bilinmiyorsa bile; görünmez kip) */
  var tsIlk=function(){if(D.acik)tsYukle();form.removeEventListener('focusin',tsIlk)};form.addEventListener('focusin',tsIlk);
  $$('[data-konu]').forEach(cipBagla);
  var vz=$('#yuk-vazgec');if(vz)vz.addEventListener('click',vazgec);
  var yd=$('#yeni-taslak');if(yd)yd.addEventListener('click',function(){gecBekBitir();formAc(konu,yd);konu.select()});
  /* gkux1: sonuçta elle düzenleme başlayınca Geçmiş açılışının Geri al bildirimi kapanır (düzenleme uyarısız silinmesin) */
  var ds=$('#d-sonuc');if(ds)ds.addEventListener('input',gecBekBitir,true);
  konuSayacYaz();if(stil)sayacYaz(stil,stilSay,STIL_MAX);ozetYaz();
  brifKur();
}
/* ---- B (madde 3): son sonuç kalır. Sayfa modülü cfg.sonVer verirse (opt-in) son sonuç studyo-son-<kind>'a yazılır,
   sayfa açılınca (3 günden yeniyse, aynı dil) geri gelir; ?taslak=<id> (EN ?draft=<id>) Geçmiş'teki taslağı açar (giriş gerekir).
   Görsel kurgusu (sayfanın S.medyaKaydet çağrısı, küçük kopya) POST /app/drafts/:id/media'ya gider; uç yoksa/hata verirse studyo-medya-<id>'de kalır.
   Son kayıttaki medya cfg.sonAl()'dan gelir (gkux15: Görsel/Video'da küçültmesiz tam kopya).
   Üretim ya da sayfanın bildirdiği iş sürerken (mesgulAyar) sayfadan çıkışta onay sorulur. Anahtarları çıkışta D (oturum) temizler. */
var SON_GUN=3*864e5,aktarildi=false,mesgulNeden={},cikisOnay=0,cikisSoruluyor=false,medyaT={},medyaB={},medyaS={};
function uretBitti(){if(cfg&&typeof cfg.uretBitti==='function')try{cfg.uretBitti()}catch(e){}}
function sonAnah(){return 'studyo-son-'+(cfg&&cfg.kind||'')}
function jsonOku(k){var v=depo(k);if(!v)return null;try{var j=JSON.parse(v);return j&&typeof j==='object'?j:null}catch(e){return null}}
function sonAcik(){return !!(cfg&&cfg.kind&&typeof cfg.sonVer==='function')}
function sonMedya(o){if(!cfg||typeof cfg.sonAl!=='function')return null;try{var m=cfg.sonAl(o);return m&&typeof m==='object'?m:null}catch(e){return null}}
/* L14: sonDonuk iken (Temizle'de sayfa sıfırlanırken, Geri al'da geri yüklenirken) medya sayfadan yeniden okunmaz: kayıttaki medya korunur */
var sonDonuk=false;
/* gkux15 (DG-A4-3): bu tarayıcının alanı dolarsa kayıp sessiz kalmaz. Sıra: eski kayıt silinip tam kayıt yeniden denenir; olmazsa sunucuya giden
   küçük kopya (cfg.sonAl({kucuk:true})), o da olmazsa medyasız kayıt. Ne saklanabildiği kayıt başına bir kez (yalnız daha kötüsü yeniden) bildirimle
   söylenir (O5: bildirim kendi canlı bölgesi, durum() yazılmaz). Geçmiş'teki kopya bundan etkilenmez; Geçmiş'e kaydedildiyse bildirim bunu da söyler. */
function sonYaz(){var k=D.sonKayit;if(!k||!sonAcik())return;if(!sonDonuk)k.media=sonMedya();
  var kota=false;
  function dene(x){try{localStorage.setItem(sonAnah(),JSON.stringify(x));return true}catch(e){kota=kotaHata(e);return false}}
  /* inceleme B8: depolama kapalıysa (SecurityError, gizli kip) sorun yer değil: bildirim yok, eski davranış (sessiz) */
  if(dene(k)||!kota)return;
  depo(sonAnah(),null);if(dene(k))return;
  var y={},a,tur='hic';for(a in k)y[a]=k[a];
  if(k.media!=null){var km=sonDonuk?null:sonMedya({kucuk:true});
    if(km&&JSON.stringify(km)!==JSON.stringify(k.media)){y.media=km;if(dene(y))tur='kucuk'}
    if(tur==='hic'){y.media=null;if(dene(y))tur='medya'}}
  kotaNot(tur)}
function kotaNot(tur){var i=['','kucuk','medya','hic'].indexOf(tur);if(i<=(D.kotaNot||0))return;D.kotaNot=i;
  var m=tur==='kucuk'?T('Bu tarayıcıda yer azaldı; son taslağın burada kısaltılarak saklandı.','This browser is low on space; your last draft was stored here in a shortened form.')
    :tur==='medya'?T('Bu tarayıcıda yer kalmadı; son taslağın burada görselleri ve tasarım ayarları olmadan saklandı.','This browser is out of space; your last draft was stored here without its images and design settings.')
    :T('Bu tarayıcıda yer kalmadı; son taslağın burada saklanamadı.','This browser is out of space; your last draft couldn’t be stored here.');
  if(tur!=='kucuk'&&D.kayitIds&&D.kayitIds.length)m+=T(' Geçmiş’teki kopyası duruyor.',' The copy in your History is still there.');
  /* inceleme B4: görsellerin ya da kaydın tamamen gittiği bildirim kapatılana dek durur (kit sure:0); kısaltılmış kopya 6 sn */
  var ck=window.ck,o={metin:m,tur:'bilgi'};if(tur!=='kucuk')o.sure=0;if(ck&&typeof ck.toast==='function')ck.toast(o);else toast(m)}
function kotaHata(e){var n=e&&e.name||'',c=e&&e.code;return n==='QuotaExceededError'||n==='NS_ERROR_DOM_QUOTA_REACHED'||c===22||c===1014}
function sonKaydet(r,q){if(!sonAcik()||!r||!Array.isArray(r.drafts)||!r.drafts.length)return;sonNotKaldir();q=q||{};var qq={};
  ['topic','sector','tone','goal','length','scene_images'].forEach(function(a){if(typeof q[a]==='string'||typeof q[a]==='number')qq[a]=q[a]});
  if('scene_images' in qq&&!GORSEL_SEC.test(qq.scene_images))delete qq.scene_images;
  D.kotaNot=0;D.sonKayit={v:1,ts:Date.now(),lang:dilAl(),r:{drafts:r.drafts,draft_ids:Array.isArray(r.draft_ids)?r.draft_ids:[]},q:qq,media:null};sonYaz()}
function sonOku(){var an=sonAnah(),ham=depo(an);if(!ham)return null;var k=jsonOku(an);
  if(!k||k.v!==1||typeof k.ts!=='number'||!k.r||!Array.isArray(k.r.drafts)||!k.r.drafts.length){depo(an,null);return null}
  var y=Date.now()-k.ts;if(y>SON_GUN||y<-6e4){depo(an,null);return null}
  if(k.lang!==dilAl())return null;return k}
function sonSil(){sonBekBitir(true);D.sonKayit=null;if(cfg&&cfg.kind)depo(sonAnah(),null)}
function sonGuncelle(){if(D.sonKayit)sonYaz()}
/* L14 N2(a): sayfa sekmedeki metni değiştirince (elle düzenleme, Kısalt/Uzat/Ton, geri al) son kayıt da güncellenir; sayfa yenilenince
   düzenlenmiş metin geri gelir. id: refine'ın yeni taslak kimliği (Planla/medya onu kullanır). sunucu: sunucudaki metin metinden farklıysa
   kayda yazılır (sayfa geri getirirken "elle değişiklik kuyruğa gitmez" notu kaybolmasın). Kayıt yoksa (sonVer'siz sayfa) hiçbir şey olmaz. */
function sonMetin(i,text,id,sunucu){var k=D.sonKayit;i=Number(i);
  if(!k||!sonAcik()||!k.r||!Array.isArray(k.r.drafts)||typeof text!=='string'||!(i>=0)||!k.r.drafts[i]||typeof k.r.drafts[i]!=='object')return false;
  var x=k.r.drafts[i],y={},a;for(a in x)if(a!=='sunucu')y[a]=x[a];y.text=text;if(typeof sunucu==='string'&&sunucu!==text)y.sunucu=sunucu;
  var ds=k.r.drafts.slice();ds[i]=y;k.r={drafts:ds,draft_ids:Array.isArray(k.r.draft_ids)?k.r.draft_ids.slice():[]};
  if(id!=null&&TASLAK_RE.test(String(id)))k.r.draft_ids[i]=Number(id);
  sonYaz();return true}
function sonNotKaldir(){var n=$('#son-not');if(n&&n.parentNode)n.parentNode.removeChild(n);sonMenuGoster(false);D.kayitHata=null;D.kayitIds=null;D.sonYazildi=''}
/* L14 B7-1: "Son taslağın" bilgisi başlığın hemen altında alt yazı; "Temizle" başlık satırındaki ⋯ menüsünde (Yeni taslak'ın yanında, kit
   açılırı). Başlık satırı iki uca yaslıysa (space-between: LinkedIn, Görsel, Video, IG, Reels) başlık + alt yazı tek blok (.son-bas) ve
   Yeni taslak + ⋯ tek grup (.ck-acilir: satır içi esnek, sarmaz; dar ekranda başlık bloğu daralır, alt yazı sarar). Başka satırda (Blog:
   Yeni taslak margin-left:auto, sarmalı satır) ⋯ Yeni taslak'ın arkasına, alt yazı satırın altına girer. Video'da kayıt satırı başlık
   şeridinde (.st-sonuc-meta): bilgi orada kalır. Başlık satırı ya da Yeni taslak yoksa Temizle eskisi gibi notun içinde.
   Satır içi stil yok: kit .ck-meta / .ck-acilir sınıfları. */
var NS='http://www.w3.org/2000/svg';
function noktaIkon(){var s=d.createElementNS(NS,'svg');s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  ['5','12','19'].forEach(function(cx){var c=d.createElementNS(NS,'circle');c.setAttribute('cx',cx);c.setAttribute('cy','12');c.setAttribute('r','1');s.appendChild(c)});return s}
function sonBas(){var h=$('#sonuc-baslik'),u=h&&h.parentNode;while(u&&u!==d&&!(u.classList&&u.classList.contains('st-sonuc-ust')))u=u.parentNode;
  return h&&u&&u!==d?{h:h,ust:u,grup:(function(){try{return getComputedStyle(u).justifyContent==='space-between'}catch(e){return false}})()}:null}
function sonMenu(b){var m=$('#son-menu');if(m)return m;var yt=$('#yeni-taslak');if(!b||!yt||!b.ust.contains(yt))return null;
  m=el('div','ck-acilir son-menu');m.id='son-menu';
  var t=el('button','btn btn-hafif btn-kucuk son-menu-ac');t.type='button';t.id='son-menu-ac';t.hidden=true;t.setAttribute('data-ck-acilir','');t.setAttribute('data-ck-acilir-liste','');
  t.setAttribute('aria-controls','son-menu-panel');t.setAttribute('aria-label',T('Son taslak seçenekleri','Last draft options'));t.appendChild(noktaIkon());
  var p=el('div','ck-acilir__panel');p.id='son-menu-panel';p.hidden=true;var ul=el('ul','ck-acilir__liste'),li=el('li');
  var c=el('button','ck-acilir__oge',T('Son taslağı temizle','Clear last draft'));c.type='button';c.id='son-temizle';
  c.addEventListener('click',sonTemizle);li.appendChild(c);ul.appendChild(li);p.appendChild(ul);
  if(b.grup&&yt.parentNode===b.ust){m.setAttribute('data-grup','');b.ust.insertBefore(m,yt);m.appendChild(yt)}
  else{m.hidden=true;yt.parentNode.insertBefore(m,yt.nextSibling)}
  m.appendChild(t);m.appendChild(p);
  if(window.ck&&typeof window.ck.baslat==='function')try{window.ck.baslat(m)}catch(e){}
  return m}
function sonMenuGoster(v){var m=$('#son-menu'),t=$('#son-menu-ac'),p=$('#son-menu-panel');if(!m||!t)return;
  if(m.hasAttribute('data-grup'))t.hidden=!v;else{m.hidden=!v;t.hidden=!v}
  if(!v&&p&&!p.hidden){p.hidden=true;t.setAttribute('aria-expanded','false')}}
/* "bugün" / "dün" / "23 Aralık'ta" (EN today / yesterday / on 23 December); yıl yok: son taslak 3 gün saklanır. Gün Europe/Istanbul takvimiyle */
var AY_EK=['ta','ta','ta','da','ta','da','da','ta','de','de','da','ta'];
function sonTarih(s,simdi){var t=Date.parse(s||'');if(!isFinite(t))return '';
  try{var z={timeZone:'Europe/Istanbul'},gun=function(x){return new Date(x).toLocaleDateString('en-CA',z)},n=simdi==null?Date.now():simdi,g=gun(t);
    if(g===gun(n))return T('bugün','today');if(g===gun(n-864e5))return T('dün','yesterday');
    var dm=new Date(t).toLocaleDateString(EN?'en-GB':'tr-TR',{day:'numeric',month:'long',timeZone:'Europe/Istanbul'});
    return EN?'on '+dm:dm+'’'+AY_EK[Number(g.slice(5,7))-1]}catch(e){return ''}}
/* gkux14: başlığın altındaki tek bilgi satırı (#son-not): sonNot (#son-not-m), kayitNot (#kayit-bilgi) ve kayıt hatası (#kayit-hata) aynı satırda.
   Yer L14 B7-1 kuralıyla: kayıt satırı başlık şeridindeyse (Video) onun önü, iki uca yaslı satırda .son-bas içinde başlığın altı, sarmalı
   satırda (Blog) satırın altı, başlık yoksa eski kayıt notunun önü. satirSinif: satırın olağan sınıfı (hata bitince geri gelir). */
var satirSinif='',aktarimSinif=null;
function sonSatir(){var p=$('#son-not');if(p)return p;var b=sonBas(),kn=$('#kayit-not');
  if(b&&kn&&b.ust.contains(kn)){satirSinif='not son-not';p=el('p',satirSinif);kn.parentNode.insertBefore(p,kn)}
  else if(b&&b.grup){
    var bas=b.h.parentNode.classList&&b.h.parentNode.classList.contains('son-bas')?b.h.parentNode:null;
    if(!bas){bas=el('div','son-bas');b.h.parentNode.insertBefore(bas,b.h);
      /* li2ux10 (DZ-6): odaktaki başlık taşınınca tarayıcı odağı düşürür; yeni sonuçta odak başlıkta kalır */
      var od=d.activeElement===b.h;bas.appendChild(b.h);if(od&&d.activeElement!==b.h)try{b.h.focus({preventScroll:true})}catch(e){}}
    satirSinif='ck-meta son-not';p=el('p',satirSinif);bas.appendChild(p)}
  else if(b){satirSinif='ck-meta son-not';p=el('p',satirSinif);b.ust.parentNode.insertBefore(p,b.ust.nextSibling)}
  else{if(!kn||!kn.parentNode)return null;satirSinif='not son-not';p=el('p',satirSinif);kn.parentNode.insertBefore(p,kn)}
  p.id='son-not';return p}
function sonNot(tarih,ozel){var b=sonBas(),m=b?sonMenu(b):null,p=sonSatir();if(!p)return;
  /* byux10: geri gelen taslağın kayıt bilgisi varsa (Geçmiş’te) yazılma günü o satırın başına girer, ayrı cümle kalmaz */
  D.sonYazildi=ozel?'':tarih||'';var km=$('#kayit-bilgi-m'),sm=$('#son-not-m');
  if(km)kayitBilgiMetin(km,D.sonYazildi);
  if(D.sonYazildi&&km){if(sm&&sm.parentNode)sm.parentNode.removeChild(sm)}
  else{var metin=ozel?ozel:tarih?T('Son taslağın '+tarih+' yazıldı.','Your last draft was written '+tarih+'.'):T('Son taslağın geri geldi.','Your last draft is back.');
    if(!sm){sm=el('span');sm.id='son-not-m';p.insertBefore(sm,p.firstChild)}sm.textContent=metin;sm.hidden=!!D.kayitHata&&D.kayitHata.tur!=='kesik'}
  if(m){sonMenuGoster(true);return}
  if($('#son-temizle'))return;
  var c=el('button','son-temizle',T('Temizle','Clear'));c.type='button';c.id='son-temizle';
  c.setAttribute('aria-label',T('Son taslağı ekrandan ve bu tarayıcıdan temizle','Clear the last draft from the screen and this browser'));c.addEventListener('click',sonTemizle);p.appendChild(c)}
/* L14 B7-2: Temizle ertelenmiş silmedir. Ekran hemen boşalır; yerel kayıt (yalnız bu tarayıcıdaki son taslak; Geçmiş'teki taslak durur)
   "Son taslak temizlendi. Geri al" bildirimi kapanınca, yeni üretim başlayınca ya da sayfadan çıkınca silinir. Geri al taslağı (düzenlenmiş
   metin ve medya dahil) geri getirir. Kit toast'u yoksa eski davranış: hemen silinir. */
var sonBek=null;
function sonBekBitir(geri){var b=sonBek;if(!b)return;sonBek=null;if(b.mo)try{b.mo.disconnect()}catch(e){}
  if(!geri&&depo(sonAnah())!=null&&!D.sonKayit)depo(sonAnah(),null);
  if(b.api&&b.api.kapat&&b.api.el&&b.api.el.isConnected)try{b.api.kapat()}catch(e){}}
window.addEventListener('pagehide',function(){sonBekBitir(false);gecBekBitir()});
function sonTemizle(){
  if(D.mesgul)return;
  var k=D.sonKayit,ck=window.ck,ert=!!(k&&ck&&typeof ck.toast==='function');
  sonBekBitir(false);gecBekBitir();
  /* önce kayıt güncel medyayla yazılır; sayfa sıfırlanırken (cfg.temizle: açık düzenleme kayda işlenir, ekler kalkar) medya kayıtta kalır */
  if(ert)sonYaz();else sonSil();
  sonDonuk=true;try{if(cfg&&typeof cfg.temizle==='function')cfg.temizle()}catch(e){}sonDonuk=false;
  if(ert)D.sonKayit=null;
  sonNotKaldir();sonDegisti();D.kartVar=false;D.son=null;D.sonGovde=null;D.hakemAcik=false;hakemGizle();var kn=$('#kayit-not');if(kn)kn.hidden=true;sonKoru();
  goster('bos',false);if(konu)konu.focus();
  if(!ert){durum(T('Son taslak temizlendi.','The last draft was cleared.'));return}
  /* tek duyuru: bildirim kendi canlı bölgesinden okunur (S.durum yazılmaz) */
  var b={k:k,api:null,mo:null};sonBek=b;
  b.api=ck.toast({metin:T('Son taslak temizlendi.','The last draft was cleared.'),eylem:T('Geri al','Undo'),odakGeri:konu||null,eylemFn:function(){sonGeriAl(b)}});
  var t=b.api&&b.api.el;
  if(t&&window.MutationObserver&&t.parentNode){b.mo=new MutationObserver(function(){if(sonBek===b&&(!t.isConnected||t.hasAttribute('data-cikis')))sonBekBitir(false)});
    b.mo.observe(t.parentNode,{childList:true});b.mo.observe(t,{attributes:true,attributeFilter:['data-cikis']})}}
function sonGeriAl(b){if(sonBek!==b)return;sonBek=null;if(b.mo)try{b.mo.disconnect()}catch(e){}
  if(D.mesgul||D.kartVar||D.view==='duvar'){depo(sonAnah(),null);return}
  /* yerel kayıt bekleme süresince silinmedi (depodaki = b.k): geri yüklenirken medya sayfadan yeniden yazılmaz */
  var ok=false;sonDonuk=true;try{ok=sonUygula(b.k,new Date(b.k.ts).toISOString())}catch(e){}sonDonuk=false;
  if(!ok){depo(sonAnah(),null);return}
  /* ≤1023'te başlık alt sekme çubuğunun altında kalabilir: goster() kalıbıyla başlık görünür alanın başına alınır (WCAG 2.4.11) */
  baslikOdak()}
/* hata/duvar görünümü sonucu gizler; son taslak varsa "Son taslağa dön" ile geri gelinir (taslak silinmez) */
function sonKoru(){
  [['#d-hata .st-hata-alt','hata-son'],['#duvar-taslak','duvar-son']].forEach(function(x){
    var b=$('#'+x[1]);
    if(!b){var yer=$(x[0]);if(!yer||!yer.parentNode)return;b=el('button','btn btn-cizgi son-don',T('Son taslağa dön','Back to your last draft'));b.type='button';b.id=x[1];
      b.addEventListener('click',function(){if(!D.kartVar)return;goster('sonuc',true);durum(T('Son taslağın ekranda.','Your last draft is on screen.'))});
      if(x[1]==='hata-son')yer.insertBefore(b,$('.st-kod',yer));else yer.parentNode.insertBefore(b,yer.nextSibling)}
    b.hidden=!D.kartVar});
}
/* li2ux10 (CK-21): okumak adresi değiştirmez; ?taslak= taslak açılınca ya da sonucu kesinleşince silinir (urlTaslakSil). Ağ hatasında
   kalır: "Tekrar dene" de sayfayı yenilemek de aynı taslağı açar */
function urlTaslak(){var v='';
  try{var q=new URLSearchParams(location.search);if(!q.has('taslak')&&!q.has('draft'))return '';v=q.get('taslak')||q.get('draft')||''}catch(e){return ''}
  v=v.trim();if(TASLAK_RE.test(v))return v;urlTaslakSil();return ''}
function urlTaslakSil(){try{var q=new URLSearchParams(location.search);if(!q.has('taslak')&&!q.has('draft'))return;q.delete('taslak');q.delete('draft');
  var s=q.toString();history.replaceState(history.state,'',location.pathname+(s?'?'+s:'')+location.hash)}catch(e){}}
/* gkux1: ek = {href, metin} (taslağın kendi aracına ya da Geçmiş'e çıkış; li2ux10 CK-24: ikincil düğme), {tekrar} ("Yeniden dene"), {eylem:{metin,tikla}} (sayfanın kendi düğmesi), {ag, gecici} (yeni sonuç gelince geçersizleşen not: aktarimBitir gizler) ya da {kod} (kit ck-durum__kod; kod yalnız burada) */
/* kv2ux9 (8.1): not konu alanının altında kayboluyordu; formun üstünde kit bilgi kutusu (simge, metin, kod, eylem). Sayfa başlığı ve çekmece
   başlığı yerinde kalır. Not yalnız gerekiyorsa taşınır: yeniden denemede düğmedeki odak düşmez */
function aktarimUst(n){if(!form)return;var y=form.firstElementChild;while(y&&(y===n||/(^| )st-(cek|sayfa)-bas( |$)/.test(y.className))){if(y===n)return;y=y.nextElementSibling}form.insertBefore(n,y)}
function aktarimNot(m,giris,ek){var n=$('#aktarim-not');if(!n)return;
  if(aktarimSinif===null)aktarimSinif=n.className;n.textContent='';n.className='ck-uyari ck-uyari--bilgi';aktarimUst(n);
  n.appendChild(uyariSimge('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 7.8v.1'));
  var g=el('span','ck-uyari__govde'),e=el('span','ck-uyari__eylem');g.appendChild(el('span','ck-uyari__metin',m));
  if(ek&&ek.kod)g.appendChild(el('span','ck-durum__kod',T('Kod: ','Code: ')+ek.kod));
  if(giris){var a=el('a','btn btn-cizgi btn-kucuk',T('Giriş yap','Sign in'));a.href=hesapYol(false);e.appendChild(a)}
  if(ek&&ek.href){var l=el('a','btn btn-cizgi btn-kucuk',ek.metin);l.href=ek.href;e.appendChild(l)}
  if(ek&&ek.eylem){var y=el('button','btn btn-cizgi btn-kucuk',ek.eylem.metin);y.type='button';y.addEventListener('click',ek.eylem.tikla);e.appendChild(y)}
  if(ek&&ek.tekrar){var b=el('button','btn btn-cizgi btn-kucuk',T('Yeniden dene','Try again'));b.type='button';b.id='aktarim-tekrar';
    b.addEventListener('click',function(){if(b.getAttribute('aria-busy')==='true')return;b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');ek.tekrar()});e.appendChild(b)}
  if(e.firstChild)g.appendChild(e);n.appendChild(g);
  D.agNot=ek&&(ek.ag||ek.gecici)?m:'';n.hidden=false}
/* gkux6 (DG-A4-1 notu): Geçmiş'ten açma notu ekran okuyucuya da bir kez söylenir (#durum; not canlı bölge değil, hidden→görünür geçişi
   güvenilir okunmaz). Başka araç ve "açılamadı" yolları durum()'u zaten kendileri çağırır (gkux1 inceleme #6) */
function aktarimDuyur(m,giris,ek){aktarimNot(m,giris,ek);durum(m)}
/* li2ux10: ekrana sonuç geldi; adresteki taslak ve geçici not (ağ hatası, bulunamadı, başka araç, yarıda kalan taslak) geçersizdir; başka notlara dokunulmaz */
function aktarimBitir(){urlTaslakSil();var n=$('#aktarim-not');if(n&&D.agNot&&n.textContent.indexOf(D.agNot)===0){n.textContent='';n.hidden=true;if(aktarimSinif!==null)n.className=aktarimSinif}D.agNot=''}
/* kv2ux9 inceleme: "Yeniden dene" beklerken yeni sonuç geldiyse not kalkar; odak silinen düğmedeyse sonuç başlığına geçer */
function aktarimBirak(){var t=$('#aktarim-tekrar'),o=!!t&&d.activeElement===t;aktarimBitir();if(o)baslikOdak()}
function geriYukle(){if(!sonAcik()||!form)return;var id=urlTaslak();if(id){taslakAc(id);return}
  if(aktarildi||D.view==='duvar'||D.kartVar||D.mesgul)return;var k=sonOku();if(k)sonUygula(k,new Date(k.ts).toISOString())}
/* sessiz: duyuruyu çağıran yapar (Geri al bildirimi kendi canlı bölgesidir, O5; yerel kopya yedeğinde kendi metni) */
/* gkux15 inceleme B3: cfg.sonVer geri yüklemede kaybolan bir şeyi (yalnız o sekmedeki görsel) metinle döndürürse duyuruya eklenir (O5 tek duyuru) */
function sonUygula(k,tarih,sessiz,notMetin){
  var r=k.r,q=k.q||{};sonDegisti();D.kartVar=true;D.son={r:r,q:q};D.sonKayit=k;
  if(konu&&!konu.value.trim()&&typeof q.topic==='string'){konu.value=q.topic.slice(0,KONU_MAX);konuSayacYaz()}
  try{cfg.goster(r,q,{geri:true})}catch(e){D.kartVar=false;D.son=null;D.sonKayit=null;return false}
  goster('sonuc',false);kayitNot(r,false,k.ts);
  var ek='';try{ek=cfg.sonVer(k.media||null)}catch(e){}
  var ke=kesikAcilis(k.media);if(ke)ek=(typeof ek==='string'&&ek?ek+' ':'')+ke;
  /* gkux3: kayıtlı medya (görseller, görsel seçimi) uygulandıktan sonra brif yeniden yazılır */
  brifYaz();
  sonNot(sonTarih(tarih),notMetin);sonKoru();if(!sessiz)durum(T('Son taslağın geri getirildi.','Your last draft was restored.')+(typeof ek==='string'&&ek?' '+ek:''));return true}
/* gkux1 (D1): taslağın aracı — smc-hesap.js studyoHref / padAnahtar ile aynı eşleme. Karusel 'video' satırıdır (ayrım meta.kind),
   kind'sız video Kısa video'nun, kind'sız Instagram satırı açıklamanın. Satır: [TR yol, EN yol, TR ad, EN ad] (ray adları). */
var ARAC={linkedin:['/','/en/','LinkedIn','LinkedIn'],blog:['/blog','/en/blog','Blog','Blog'],video:['/video','/en/video','Kısa video','Short video'],
  gorsel:['/gorsel','/en/visual','Görsel ve karusel','Images & carousels'],ig:['/instagram-aciklama-uretici','/en/instagram-caption-generator','Instagram açıklaması','Instagram caption'],
  reels:['/reels-kanca-uretici','/en/reels-hook-generator','Reels kancası','Reels hook']};
/* sayfanın aracı: cfg.kind ARAC anahtarıyla aynı, yalnız karusel 'gorsel' */
function aracKind(k){return k==='carousel'?'gorsel':ARAC[k]?k:''}
function taslakMetaAl(x){var m=x&&x.meta;if(typeof m==='string'){try{m=JSON.parse(m)}catch(e){m=null}}return m&&typeof m==='object'&&!Array.isArray(m)?m:{}}
function taslakArac(x){var p=x&&x.platform,k=taslakMetaAl(x).kind;k=typeof k==='string'?k:'';
  return p==='linkedin'?'linkedin':p==='blog'?'blog':p==='video'?(k==='carousel'?'gorsel':'video'):p==='instagram'?(k==='reels'?'reels':!k||k==='caption'?'ig':''):''}
/* gkux1: Geçmiş'ten açılan taslağın ayarları (slayt sayısı ya da süre, sektör, ton; q) formda da seçilir: brif ile form aynı şeyi söyler,
   "Ayarları değiştirdin" yanlış çıkmaz, Yeniden üret aynı ayarlarla üretir. Formda eşi olmayan ya da kilitli (pasif) seçenek atlanır. */
function formMeta(q){if(!form||!q)return;var deg=false;
  ['length','sector','tone'].forEach(function(a){if(q[a]==null)return;var hs=form.querySelectorAll('input[type="radio"][name="'+a+'"]');
    for(var j=0;j<hs.length;j++)if(hs[j].value===String(q[a])){if(!hs[j].checked&&!hs[j].disabled&&hs[j].getAttribute('aria-disabled')!=='true'){hs[j].checked=true;deg=true}break}});
  if(deg)try{form.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}}
/* gkux1: açılan taslağın konusu formda da yazılır (sonUygula yalnız boş alanı doldurur): brif uyarısı yanlış çıkmaz, Yeniden üret ekrandaki
   taslağın konusuyla üretir. input olayı sayacı ve brifi yeniler. Form yalnız taslak ekrana geldikten sonra değişir (açılamazsa form aynı kalır). */
function konuYaz(q){var t=q&&typeof q.topic==='string'?q.topic.slice(0,KONU_MAX):'';if(!konu||!t||konu.value===t)return;konu.value=t;
  try{konu.dispatchEvent(new Event('input',{bubbles:true}))}catch(e){}}
/* dalga2b: geç gelen taslak, o sırada yazılanı ezmesin. formIz = kabuğun formda bıraktığı son durum (açılışın sonu ve her formAyar): konu, süre ya
   da slayt sayısı, sektör, ton. Taslak geldiğinde form bundan farklıysa kullanıcı değiştirmiştir; taslak açılır, forma dokunulmaz ("Yeniden dene"
   ve Blog'un bekleyen yoklaması da aynı ize bakar). formElle = kabuk inmeden yazılmış konu (yavaş ağ): iz açılışın sonunda alındığı için ayrı tutulur */
var formIz=null,formElle=false;
function formImza(){return JSON.stringify([konu?konu.value:'',secili('length'),secili('sector'),secili('tone')])}
function formDegisti(){return formElle||(formIz!==null&&formIz!==formImza())}
/* dalga3d: konu ve ayarlar ayrı ayrı bakılır (Geri al): konu elle değişti mi, hangi ayarlar elle değişti (süre ya da slayt, sektör, ton) */
var FORM_AYAR=['length','sector','tone'];
function formFark(){var e=formIz?JSON.parse(formIz):null,s=JSON.parse(formImza());
  return {konu:formElle||(!!e&&e[0]!==s[0]),ayar:FORM_AYAR.filter(function(a,i){return !!e&&e[i+1]!==s[i+1]})}}
/* koru: elle değişmiş ayarlar (formFark). Taslağın değeri bunlara yazılmaz; izde eski değerleri kalır, yani elle değişmiş sayılmaya devam eder */
function formAyar(q,koru){var e=koru&&koru.length&&formIz?JSON.parse(formIz):null,m=q;
  if(e&&q){m={};FORM_AYAR.forEach(function(a){if(koru.indexOf(a)<0)m[a]=q[a]})}
  konuYaz(q);formMeta(m);formIz=formImza();formElle=false;
  if(e){var s=JSON.parse(formIz);FORM_AYAR.forEach(function(a,i){if(koru.indexOf(a)>=0)s[i+1]=e[i+1]});formIz=JSON.stringify(s)}}
/* dalga2b: yazarken taslak açılıp form çekmeceye kapandıysa (Görsel, Video, Blog) odak sonuç başlığına: "Konu ve ayarlar"da kalsa boşluk tuşu
   çekmeceyi açardı. Alan hâlâ odaktaysa (LinkedIn, Instagram, Reels) dokunulmaz */
function odakSonuca(once){if(form&&once&&once!==d.body&&d.activeElement!==once&&form.contains(once))baslikOdak()}
/* gkux1 (Y2): Geçmiş'teki taslak açılamazsa (bulunamadı, ağ hatası, bu sayfada çözülemedi) bu tarayıcıdaki son kopya aynı taslak
   kimliğini taşıyorsa o açılır; başka taslağın kopyası açılmaz (yanlış içerik göstermektense not) */
function sonYedek(id){if(D.mesgul||D.kartVar||D.view==='duvar')return false;var k=sonOku();
  if(!k||!Array.isArray(k.r.draft_ids)||k.r.draft_ids.map(String).indexOf(String(id))<0)return false;
  /* not sonuç başlığının altındaki satıra (sonNot) yazılır: form sonuç görünümünde kapalı çekmecede, #aktarim-not orada görünmez */
  var m=T('Geçmiş’teki taslak açılamadı; bu tarayıcıdaki son kopyası açıldı.','The draft from your History couldn’t be opened; the last copy in this browser was opened instead.');
  /* dalga2b: istek geç düştüyse de yazılan durur (taslakAc ile aynı kural) */
  var elle=formDegisti(),ao=d.activeElement;
  var ok=false;try{ok=sonUygula(k,new Date(k.ts).toISOString(),true,m)}catch(e){ok=false}if(!ok){if(!elle)formIz=formImza();return false}
  odakSonuca(ao);if(!elle)formAyar(k.q);durum(m);return true}
/* gkux1 (D1): taslak bu sayfada çözülemedi. Başka aracın taslağıysa o araca bağlantı (Geçmiş'teki "Aç" ile aynı adres); bu sayfanın
   (ya da bilinmeyen) türüyse önce yerel kopya, yoksa "açılamadı" + kod */
function taslakAcilamadi(id,x,kod){
  var a=x?taslakArac(x):'',bu=aracKind(cfg&&cfg.kind);
  if(a&&bu&&a!==bu&&ARAC[a]){var orn=ORNEK_KIP&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)),ad=T(ARAC[a][2]+' aracında aç','Open it in '+ARAC[a][3]);
    aktarimNot(T('Bu taslak başka bir araçta üretildi.','This draft was made with another tool.'),false,{href:ARAC[a][EN?1:0]+'?taslak='+id+(orn?'#ornek':''),metin:ad,gecici:1});
    durum(T('Bu taslak başka bir araçta üretildi. ','This draft was made with another tool. ')+ad+'.');return}
  if(sonYedek(id))return;
  /* yeniden denemek işe yaramaz: yol Geçmiş'e döner (kayıt satırındaki "Geçmişi aç" ile aynı adres ve ad) */
  var m=T('Taslak bu sayfada açılamadı','The draft couldn’t be opened on this page');
  aktarimNot(m,false,{href:EN?'/en/hesap/history':'/hesap/gecmis',metin:T('Geçmişi aç','Open History'),kod:kod,gecici:1});durum(m)}
/* gkux1 (Y3): Geçmiş'teki taslak yerel son taslağın yerine geçer. Yerelde daha yeni ve farklı (başka taslak ya da farklı kurgu) bir
   son taslak varsa açılış hemen uygulanır ve "Geri al" bildirimi verilir (O6, sonTemizle kalıbı); Geri al yerel taslağı (medyasıyla)
   ekrana ve kayda geri koyar. Kit bildirimi yoksa eski davranış (yalnız açılış). */
/* gkux15 inceleme B2: aynı taslağın bu tarayıcıdaki tam kopyası (media.tam) Geçmiş'teki kopyayı kapsıyorsa (Geçmiş kopyası onun küçültülmüşü:
   aynı şablon/oran/palet, açıklama onunla başlıyor, sahne metinleri aynı sırada) tam kopya açılır, "Geri al" gerekmez. Bir şey eksikse eksiklik
   küçültmeyle açıklanmalı (açıklama sunucu sınırında, ya da fotoğraf açıklamaları silinmiş / kayıt bütçeye yakın); değilse başka cihazda düzenlenmiş
   sayılır ve eski yol (Geçmiş açılır + Geri al) kalır. Sunucu sınırı gkux16 K3 ile 2200 (studyo-kurgu.js MEDYA_STR, sunucunun medya açıklama sınırıyla aynı); 2000,
   K3 öncesi kaydedilmiş Geçmiş kopyaları için kalır. */
function medyaKapsar(y,s){if(!y||typeof y!=='object'||y.tam!==1)return false;if(s==null)return true;if(typeof s!=='object'||Array.isArray(s))return false;
  if(y.template!==s.template||y.aspect!==s.aspect||y.palette!==s.palette)return false;
  var yc=String(y.caption||''),sc=String(s.caption||''),ys=Array.isArray(y.scenes)?y.scenes:[],ss=Array.isArray(s.scenes)?s.scenes:[],i;
  if(yc.indexOf(sc)!==0||ss.length>ys.length)return false;
  for(i=0;i<ss.length;i++)if(String((ss[i]||{}).text||'')!==String((ys[i]||{}).text||''))return false;
  if(sc.length===yc.length&&ss.length===ys.length)return true;
  var fs=Array.isArray(s.photos)?s.photos:[],b=JSON.stringify(s).length;
  return ((sc.length===2200||sc.length===2000)&&ss.length===ys.length)||(fs.length>0&&fs.every(function(f){return !f||!('alt' in f)}))||b>5000}
function sonFarkli(y,k){if(String(y.r.draft_ids)!==String(k.r.draft_ids))return true;
  try{return y.media!=null&&JSON.stringify(y.media)!==JSON.stringify(k.media||null)}catch(e){return false}}
function baslikOdak(){var h=$('#sonuc-baslik'),O=window.ckOdak;if(!h)return;if(O&&O.odakVer)O.odakVer([h],false);else h.focus({preventScroll:true});
  if(d.activeElement===h&&window.innerWidth<=1023&&h.scrollIntoView)h.scrollIntoView({block:'start',behavior:azHareket()?'auto':'smooth'})}
/* Kit eylemli bildirimi kendiliğinden kapanmaz: yeni üretim, Temizle, Yeni taslak, sonuçta elle düzenleme ve sayfadan çıkış bildirimi kapatır;
   Geri al yalnız ekranda hâlâ Geçmiş'ten açılan kayıt varken (D.sonKayit === b.k) çalışır, sonra gelen sonucun üstüne yazmaz.
   Kapatınca odak sonuç başlığına döner (form kapalı çekmecede, #konu odak alamaz). */
var gecBek=null;
function gecBekBitir(){var b=gecBek;if(!b)return;gecBek=null;if(b.api&&b.api.kapat&&b.api.el&&b.api.el.isConnected)try{b.api.kapat()}catch(e){}}
function gecmisGeriAl(y){var ck=window.ck;if(!ck||typeof ck.toast!=='function')return false;
  gecBekBitir();var b={k:D.sonKayit,api:null};gecBek=b;
  b.api=ck.toast({metin:T('Geçmiş’teki taslak açıldı.','The draft from your History is open.'),eylem:T('Geri al','Undo'),odakGeri:$('#sonuc-baslik')||null,eylemFn:function(){
    if(gecBek!==b)return;gecBek=null;
    if(D.mesgul||D.view==='duvar'||D.sonKayit!==b.k)return;
    /* dalga3d: taslak açıldıktan sonra konu elle yazıldıysa form olduğu gibi durur, yalnız taslak geri gelir; yalnız ayar değiştiyse konu
       önceki taslağın konusu olur, elle değişen ayar durur (sonUygula boş konuyu doldurduğu için önce bakılır) */
    var fark=formFark(),ok=false;sonDonuk=true;try{ok=sonUygula(y,new Date(y.ts).toISOString());if(ok)sonYaz()}catch(e){ok=false}sonDonuk=false;
    if(ok){if(!fark.konu)formAyar(y.q,fark.ayar);baslikOdak()}}});return true}
/* zorla: sayfa modülü (blog bekleyen yoklaması) eski geri getirilmiş sonucun yerine yeni taslağı açar */
/* zorla: sayfanın kendi "taslağı aç" yolu (Blog); adresteki ?taslak='a dokunmaz */
function taslakAc(id,zorla){
  var bit=zorla?function(){}:urlTaslakSil,gecmis={href:EN?'/en/hesap/history':'/hesap/gecmis',metin:T('Geçmişi aç','Open History'),gecici:1};
  if(!oturumJeton()){aktarimDuyur(T('Geçmiş’teki taslağı açmak için giriş yap.','Sign in to open the draft from your History.'),true);return}
  al('/app/drafts/'+id,12000).then(function(j){
    if(D.mesgul||(D.kartVar&&!zorla)){var t=$('#aktarim-tekrar');if(!D.mesgul)aktarimBirak();else if(t){t.removeAttribute('aria-busy');t.removeAttribute('aria-disabled')}return}
    bit();var x=j&&j.draft;if(!x||typeof x.body!=='string'){olmadi(null);return}
    var dr=null;if(typeof cfg.taslakCevir==='function'){try{dr=cfg.taslakCevir(x)}catch(e){dr=null}}
    else if(x.platform===cfg.kind){if(cfg.kind==='blog'){var i=x.body.indexOf('\n\n');dr=i>0?{title:x.body.slice(0,i).replace(/^#+\s*/,'').trim(),meta:'',text:x.body.slice(i+2)}:{title:'',meta:'',text:x.body}}else dr={text:x.body}}
    if(!dr){olmadi(x);return}
    var meta=taslakMetaAl(x),media=meta.media&&typeof meta.media==='object'?meta.media:medyaYerel(id);
    var ts=Date.parse(String(x.created_at||'').replace(' ','T')+'Z');if(!isFinite(ts))ts=Date.now();
    /* gkux1: brif ayarları (sunucunun meta'ya yazdığı süre ya da slayt sayısı, sektör, ton) konuyla birlikte q'ya; sonKaydet'in alanlarıyla aynı */
    var q={topic:typeof x.topic==='string'?x.topic:''};['length','sector','tone'].forEach(function(a){var v=meta[a];if((typeof v==='string'&&v)||(typeof v==='number'&&isFinite(v)))q[a]=v});
    var k={v:1,ts:ts,lang:dilAl(),r:{drafts:[dr],draft_ids:[Number(id)]},q:q,media:media||null};
    var y=zorla?null:sonOku();if(y&&String(y.r.draft_ids)===String(k.r.draft_ids)&&medyaKapsar(y.media,k.media))k.media=y.media;
    var eski=y&&y.ts>ts&&sonFarkli(y,k)&&window.ck&&typeof window.ck.toast==='function'?y:null;
    var ao=d.activeElement,tn=$('#aktarim-tekrar'),to=!!tn&&ao===tn;
    var elle=formDegisti(); /* sonUygula boş konuyu doldurur: önce bakılır */
    gecBekBitir();if(sonUygula(k,new Date(ts).toISOString(),!!eski)){aktarimBitir();if(to)baslikOdak();else odakSonuca(ao);if(!elle)formAyar(q);sonYaz();if(eski)gecmisGeriAl(eski)}
    else{if(!elle)formIz=formImza();olmadi(x)} /* açılamayan taslağın boş konuya yazdığı, kullanıcının yazdığı sayılmaz */
  },function(h){koruK($('#aktarim-not'),function(){acilamadi(h)})});
  function olmadi(x){koruK($('#aktarim-not'),function(){taslakAcilamadi(id,x,'format')})}
  function acilamadi(h){var c=h&&h.kod;
    if(c==='auth'||c==='login_required'||c==='invalid'){oturumSina();aktarimDuyur(T('Oturumun kapanmış; taslağı açmak için yeniden giriş yap.','Your session has ended; sign in again to open the draft.'),true);return}
    if(sonYedek(id)){bit();return}
    if(c==='not_found'){bit();aktarimDuyur(T('Taslak bulunamadı ya da 3 günlük saklama süresi doldu.','The draft wasn’t found, or its 3-day storage has ended.'),false,gecmis)}
    /* üretim sürerken düğme yok; ekranda yeni sonuç varsa eski taslağın ağ hatası söylenmez (yanıt geldiğinde de uygulanmaz) */
    else if(D.mesgul)aktarimDuyur(T('Taslak şu an açılamadı; biraz sonra sayfayı yenile.','The draft couldn’t be opened right now; refresh the page in a moment.'),false,{ag:1});
    else if(D.kartVar&&!zorla)aktarimBirak();
    else aktarimDuyur(T('Taslak şu an açılamadı. Bağlantını kontrol edip yeniden dene.','The draft couldn’t be opened right now. Check your connection and try again.'),false,{ag:1,tekrar:function(){taslakAc(id,zorla)}})}
}
function medyaYerel(id){return jsonOku('studyo-medya-'+id)}
function medyaYerelYaz(id,m){if(m==null)depo('studyo-medya-'+id,null);else try{localStorage.setItem('studyo-medya-'+id,JSON.stringify(m))}catch(e){}}
function medyaKaydet(id,m){id=String(id==null?'':id);if(!TASLAK_RE.test(id))return;medyaB[id]=m===undefined?null:m;clearTimeout(medyaT[id]);medyaT[id]=setTimeout(function(){medyaGonder(id,false)},1500)}
/* önce yerel kopya; sunucu kabul ederse (uç canlıysa) yerel kopya silinir. Hata (ağ, HTTP, ok:false) yerel kopyayı bırakır; gkux14: satırdaki
   taslağın en son kaydıysa kayıt satırı uyarıya döner (medyaHata), sonraki başarılı kayıt satırı geri getirir (medyaTamam) */
function medyaGonder(id,kalici){clearTimeout(medyaT[id]);delete medyaT[id];if(!hasOwn(medyaB,id))return;
  var m=medyaB[id];delete medyaB[id];medyaYerelYaz(id,m);
  var tk=oturumJeton();if(!tk||!window.fetch||!API)return;var no=medyaS[id]=(medyaS[id]||0)+1;
  try{fetch(API+'/app/drafts/'+id+'/media',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tk},body:JSON.stringify({media:m}),credentials:'omit',cache:'no-store',keepalive:!!kalici})
    .then(function(r){if(!r.ok){medyaHata(id,no,kalici,String(r.status),/^(5\d\d|408|429)$/.test(String(r.status)),m);return}
      return r.json().then(function(j){if(j&&j.ok!==false){if(medyaS[id]===no&&!hasOwn(medyaB,id))medyaYerelYaz(id,null);medyaTamam(id,no,m)}else medyaHata(id,no,kalici,'format',false,m)},function(){medyaHata(id,no,kalici,'format',false,m)})},
      function(){medyaHata(id,no,kalici,'network',true,m)})}catch(e){}}
function medyaHepsi(){Object.keys(medyaT).forEach(function(id){medyaGonder(id,true)})}
/* kvux6: kurgunun 'kayit' (video kaydı) ve 'ses' (seslendirme) işaretleri brif kilidini de değiştirir (brifYaz); kilit kalkınca formda
   kalmış kilit nedeni (uret) silinir */
function mesgulAyar(ad,v){var o=!!mesgulNeden[ad];if(v)mesgulNeden[ad]=1;else delete mesgulNeden[ad];if(o===!!v||(ad!=='kayit'&&ad!=='ses'))return;
  brifYaz();if(!v&&formNotEl&&(formNotEl.textContent===KILIT_SOZ.kayit||formNotEl.textContent===KILIT_SOZ.ses)&&!kilitNeden())formNot('')}
function sayfaMesgul(){return !!D.mesgul||Object.keys(mesgulNeden).length>0}
var CIKIS=T('Taslak hâlâ hazırlanıyor. Sayfadan çıkarsan bu sekmede yarıda kalabilir. Yine de çıkılsın mı?','Your draft is still being prepared. If you leave, it may stop halfway in this tab. Leave anyway?');
/* kvux6 (DG-B2): çıkış onayı süren işi söyler: video kaydı > seslendirme > öteki (üretim, Blog MP4/görsel: eski metin) */
var CIKIS_NEDEN={kayit:T('Video kaydı sürüyor. Sayfadan çıkarsan kayıt yarıda kalır. Yine de çıkılsın mı?','Your video is still recording. If you leave, the recording stops halfway. Leave anyway?'),
  ses:T('Seslendirme sürüyor. Sayfadan çıkarsan seslendirme yarıda kalır. Yine de çıkılsın mı?','The voiceover is still being created. If you leave, it stops halfway. Leave anyway?')};
function cikisMetni(){var k=kilitNeden();return k?CIKIS_NEDEN[k]:CIKIS}
/* Faz 9: örnek veri kipinde (API yok ya da yerel/önizleme + #ornek) çıkış uyarısı ve çıkışta medya kaydı kurulmaz: kaydedilecek
   sunucu taslağı yok, beforeunload dinleyicisi ölçüm turlarında (yeniden yükleme) gereksiz iş ve bfcache engeli olur */
var ORNEK_KIP=!API||((/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname))&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)));
/* L16 (L15 eki): Görsel/Video köprü şeridindeki "Eklemeden dön" (studyo-kurgu.js .kr-li-serit) üretim sürerken bu onaydan geçer; kurgu
   dinleyicisi defaultPrevented gördüğü için işareti silemez. "Onayla" denince işaret burada silinir; "Vazgeç"te dokunulmaz (köprü sürer). */
function liKopruBitir(a){if(a&&a.closest&&a.closest('.kr-li-serit'))try{sessionStorage.removeItem('studyo-li-donus')}catch(x){}}
function cikisKur(){
  if(!ORNEK_KIP)window.addEventListener('beforeunload',function(e){if(sayfaMesgul()&&Date.now()>=cikisOnay){e.preventDefault();e.returnValue='';return ''}});
  d.addEventListener('click',function(e){
    if(!sayfaMesgul()||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a||a.hasAttribute('download'))return;
    var tg=a.getAttribute('target');if(tg&&tg!=='_self')return;
    var h=a.getAttribute('href')||'';if(!h||h.charAt(0)==='#')return;
    var u;try{u=new URL(a.href,location.href)}catch(x){return}
    if(u.protocol!=='http:'&&u.protocol!=='https:')return;
    if(u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search)return;
    /* tarayıcının yerel onay penceresi yerine ck.onayla (CSP + kit): tıklama durdurulur, onaylanırsa bağlantıya gidilir; ck yoksa beforeunload uyarısı devralır */
    var ck=window.ck;if(!ck||!ck.onayla)return;
    e.preventDefault();if(cikisSoruluyor)return;cikisSoruluyor=true;var hedef=u.href;
    var O=window.ckOdak,cm=cikisMetni();(O&&O.onayDialog?O.onayDialog({metin:cm,donus:[a,'#hesap-dugme']}):ck.onayla({metin:cm})).then(function(ok){cikisSoruluyor=false;if(ok){cikisOnay=Date.now()+3000;liKopruBitir(a);location.href=hedef}},function(){cikisSoruluyor=false})},true);
  if(ORNEK_KIP)return;
  window.addEventListener('pagehide',medyaHepsi);
  d.addEventListener('visibilitychange',function(){if(d.visibilityState==='hidden')medyaHepsi()});
}

/* formsuz stüdyo sayfaları (SEO analizi, yayın kuyruğu): üretim akışı yok, ama üst çubuktaki hak hapı öteki sayfalarla
   aynı veriyi gösterir (sayfa modülü yokken ayBilgi LinkedIn+Blog hakkını okur; hesap sayfalarındaki hak-cip.js ile aynı) */
function hakHafif(donus){
  if(!$('#hak'))return;
  if(!donus||D.hakBilinmez){D.hakBilinmez=true;hakYaz()}
  if(!API){avBildir(null);return}
  return hakSor().then(function(r){hakAl(r);avBildir(r);D.hakBilinmez=false;hakYaz()},function(){avBildir(null);hakYaz()});
}
/* kaux2 (VE-1): hak-cip.js smcHak.tazele() Stüdyo sayfalarında buraya gelir (bfcache dönüşü): tek /gen/quota; hap, duvar ve form altı
   satırını kabuk kendisi çizer (formlu sayfada quotaSor, formsuzda hakHafif). Sorgu sürerken yeni istek atılmaz, aynı söz döner. */
var hafifSoz=null;
window.smcKabukHak=function(){
  if(!form){if(!hafifSoz){var s=hakHafif(true);hafifSoz=s&&typeof s.then==='function'?s.then(function(){hafifSoz=null},function(){hafifSoz=null}):null}return hafifSoz}
  if(D.hakSoruluyor&&D.hakSoz)return D.hakSoz;
  return quotaSor(false,true);
};
function basla(){
  gonderGozle();sabitGozle();sekmeOrtala();teklifKur();bekleKur();formKur();tekrarKur();
  if(!form){hakHafif();return}
  formElle=!!konu&&konu.value!==konu.defaultValue&&!!konu.value.trim(); /* dalga2b: kabuk konuya yazmadan önce bakılır */
  aktarimAl();
  if(API&&depo('smc-acik')==='1'){D.acik=true;D.hakBilinmez=true;goster('bos',false)}
  else if(API){D.hakBilinmez=true;goster('bos',false)}
  else duvarGoster('yakinda',false);
  hashOku();window.addEventListener('hashchange',hashOku);
  quotaSor(true);
  window.addEventListener('online',function(){if(D.hakHata&&!D.hakSoruluyor)quotaSor(false)});
  if(cfg&&cfg.basla)cfg.basla();
  cikisKur();geriYukle();formIz=formImza();
}

/* ---- ortak görsel yardımcıları (Görselli/Görselsiz; blog, LinkedIn, görsel, video aynı API) ----
   Tercih worker'a gitmez (istekKur yalnız adlı alanları okur). Görselsiz'de hiç çağrı yok: stokOtomatik/stokHarca'yı sayfa yalnız 'stok' tercihinde çağırır. */
var PX='https://www.pexels.com',hakGeldi=false,harcaP=null,harcaId='',harcaHata='',harcanan={};
var DENEME_BITTI=T('Deneme görseli kullanıldı — Pro’da sınırsız','Trial image used — unlimited on Pro');
/* Faz 4: kilitli seçenekte tek yükseltme çağrısı, plan adı ve fiyatıyla (/fiyatlar ve /en/pricing ile aynı; studyo-fiyat-uyum.test.mjs denetler) */
var PRO_CAGRI=T('Pro’ya geç · 3.299 TL/ay, KDV dahil','Upgrade to Pro · $79/mo, VAT included'),PRO_BAG=(EN?'/en/pricing':'/fiyatlar')+'#pl-pro';
function stokDenemeVar(){var t=D.stokDeneme;return D.stock===true&&!!t&&t.limit>0&&t.used<t.limit}
function stokDenemeBitti(){var t=D.stokDeneme;return !!(t&&t.limit>0&&t.used>=t.limit)}
function stokDenemeKalan(){var t=D.stokDeneme;return t?Math.max(0,t.limit-t.used):0}
/* 'deneme' (Demo/Basic, kalan deneme hakkı) · 'acik' (Pro/Enterprise) · 'kilit' (plan yok ya da deneme bitti; oturumsuz misafir) · 'yok' (hak bilindi, arama kapalı)
   · 'hata' (kota sorgusu başarısız: ağ, zaman aşımı, sunucu; Tekrar dene) · 'bekle' (sorgu yolda) */
function stokDurum(){
  if(D.stock===true)return stokDenemeVar()?'deneme':'acik';
  /* Basic/Demo'da deneme hakkı varken stock:false → sunucuda arama kapalı (anahtar yok); plan kilidi değil */
  var t=D.stokDeneme;if(D.stock===false&&D.stokKilit!==true&&(D.plan==='basic'||D.plan==='demo')&&t&&t.limit>0&&t.used<t.limit)return 'yok';
  if(D.stokKilit===true||D.plan==='anon'||D.plan==='basic'||D.plan==='demo')return 'kilit';
  /* oturumsuz misafir (ör. #ornek): plan anon olur, Görselli yalnız Pro/Enterprise; kota yanıtını beklemeye gerek yok */
  if(!D.plan&&!oturumJeton())return 'kilit';
  if(D.hakSoruluyor)return 'bekle';
  if(D.hakHata)return 'hata';
  return hakGeldi?'yok':'bekle';
}
/* kota sorgusu başarısızken kısa neden + Tekrar dene (gorselSecim ve kurgu aynı metni kullanır) */
/* Faz 10: sunucu hatasında HTTP kodu ckHata.metin ile eklenir ("(Kod: 500)"); ham yanıt yok */
function hakHataMetni(){if(navigator.onLine===false)return T('Bağlantı yok; plan bilgisi alınamadı.','You’re offline; we couldn’t check your plan.');var t=T('Plan bilgisi alınamadı.','We couldn’t check your plan.'),H=window.ckHata;return H&&H.metin?H.metin(D.hakKod,t):t}
/* L13 A2-1: görsel notunda yalnız kısa neden; ayrıntı (başlık, kod, Tekrar dene) birincilin üstündeki uyarıda.
   L13 inceleme #5 (§2.9): metin seçeneğin görünen adını söyler ("Görselli"; video {vid:true} "Görselli ve Videolu"); LinkedIn mkNotAd
   "Görselli seçenek" / "“With images”" kalıbını "Stok görsel" adına çevirir */
function secenekAd(o,bas){var v=o&&o.vid;return T(v?'Görselli ve Videolu seçenekler':'Görselli seçenek',(bas?'The':'the')+(v?' “With images” and “With video” options':' “With images” option'))}
function hakNotMetni(o){return T(secenekAd(o)+' için plan bilgisi gerekiyor.',secenekAd(o,1)+(o&&o.vid?' need':' needs')+' your plan details.')}
/* uyarının tek eylemi. yaz: sayfaların kayıtlı not işlevleri (hakTekrarKoy; sorgu başlayınca notu 'bekle'ye çevirir), ayrıca yaz verilebilir.
   Düğme sorgu boyunca yerinde kalır (aria-busy), odak düğmede; sonuç #durum'da duyurulur */
function hakTekrarDugme(yaz){var b=el('button','btn btn-cizgi btn-kucuk st-gorsel-tekrar',T('Yeniden dene','Try again'));b.type='button';
  b.addEventListener('click',function(){if(D.hakSoruluyor||pasif(b))return;D.hakTekrar=true;quotaSor(false);
    KOTA_YAZ.concat(typeof yaz==='function'?[yaz]:[]).forEach(function(f){try{f()}catch(e){}});kotaUyariYaz();durum(T('Plan bilgisi alınıyor…','Checking your plan…'))});return b}
/* doğrulayıcı K2: notun eylemi radyoların aria-describedby'ı olan notun İÇİNDE değil, hemen ardındaki .st-gorsel-eylem'de durur
   (açıklama "… Pro'ya geç" diye okunmaz); dugme verilmezse eylem satırı boşalır ve gizlenir */
function gorselEylem(not,dugme){if(!not||!not.parentNode)return;var s=not.nextElementSibling;
  if(!s||!s.classList.contains('st-gorsel-eylem')){if(!dugme)return;s=el('div','st-gorsel-eylem');not.parentNode.insertBefore(s,not.nextSibling)}
  koruK(not.parentNode,function(){s.textContent='';s.hidden=!dugme;if(dugme)s.appendChild(dugme)})}
/* L13 A2-1: Tekrar dene artık nottan ayrı (birincilin üstündeki uyarıda); sayfanın yaz işlevi uyarının düğmesi için kaydedilir, not satırı boşalır */
function hakTekrarKoy(not,yaz){if(typeof yaz==='function'&&KOTA_YAZ.indexOf(yaz)<0)KOTA_YAZ.push(yaz);gorselEylem(not,null)}
/* L13 A2-3: yükseltme çağrısı kit ck-kilit dilinde ayrı ikincil düğme (amber yok; sayfanın amberi birincilde), metin PRO_CAGRI aynen */
function yukseltDugme(){var a=el('a','btn btn-cizgi btn-kucuk st-gorsel-bag',PRO_CAGRI);a.href=PRO_BAG;a.setAttribute('data-ck-yukselt','');return a} /* Faz 11: sayfadaki tek yükseltme çağrısı; ckKilit ikinci .ck-yukselt eklemez */
/* L13 N3: giriş gerekiyor (quota login_required, giriş duvarı ya da oturum jetonu hiç yok): plan/fiyat gerekçesi yerine giriş nedeni */
function girisGerek(){return D.giris===true||D.scope==='giris'||(!oturumJeton()&&(!D.plan||D.plan==='anon'))}
/* L13 A2-3 + N3: kilitli stok seçeneğinin kısa nedeni (görsel notu) ve yükseltme düğmesi gerekip gerekmediği (gorselSecim ve kurgu ortak) */
function stokKilitNot(o){
  if(girisGerek())return {metin:T(secenekAd(o)+' için önce giriş yap.','Sign in first to use '+secenekAd(o)+'.'),dugme:false};
  return {metin:stokDenemeBitti()?DENEME_BITTI+'.':T(secenekAd(o)+' Pro ve Enterprise planlarıyla açılır.',secenekAd(o,1)+(o&&o.vid?' come':' comes')+' with the Pro and Enterprise plans.'),dugme:true};
}
function stokYayinla(){try{d.dispatchEvent(new CustomEvent('studyo:hak',{detail:{kaynak:'stok'}}))}catch(e){}}
/* 25.11: deneme harcaması (POST /gen/stock/use) başladı/bitti; Görselli/Görselsiz seçimi bu sürede kilitli kalır */
function harcaYayinla(){try{d.dispatchEvent(new CustomEvent('studyo:harca',{detail:{suruyor:!!harcaP}}))}catch(e){}}
/* 403 plan: kilide geç; trial_used → deneme bitti sayılır */
function stokKilitle(e){
  D.stock=false;D.stokKilit=true;
  if(e&&e.trial_used){var t=D.stokDeneme;if(!t||!(t.used>=t.limit))D.stokDeneme={limit:t&&t.limit>0?t.limit:1,used:t&&t.limit>0?t.limit:1}}
  stokYayinla();
}
function stokHataMetni(e){
  var k=e&&e.kod;
  if(k==='not_ready')return T('Görsel arama şu an kullanılamıyor.','Image search isn’t available right now.');
  if(k==='login_required')return T('Görsel aramak için giriş yap.','Sign in to search images.');
  /* GET /gen/stock ve POST /gen/stock/use da kapıda (403 email_unverified) */
  if(k==='email_unverified')return DOGRULA_SOZ;
  if(k==='plan')return e.trial_used?DENEME_BITTI+'.':T('Görsel arama Pro ve Enterprise planlarında var.','Image search comes with the Pro and Enterprise plans.');
  if(k==='limit'&&e.per==='hour')return T('Bu saatlik görsel arama sınırı doldu; biraz sonra yeniden dene.','This hour’s image search limit is reached; try again a little later.');
  if(k==='limit')return e.scope==='trial'?T('Deneme görsel aramaları şu an çok yoğun. Biraz sonra yeniden dene ya da giriş yap.','Trial image search is very busy right now. Try again a little later or sign in.'):e.scope==='global'?T('Görsel arama bugün çok yoğun. Biraz sonra yeniden dene.','Image search is very busy today. Try again a little later.'):T('Bugünkü görsel arama hakkın doldu; yarın yenilenir.','You’ve used today’s image searches; they renew tomorrow.');
  if(k==='bad_input')return T('Aramayı 1 ile 100 karakter arasında yaz.','Keep the search between 1 and 100 characters.');
  return T('Görseller yüklenemedi. Bağlantını kontrol edip yeniden dene.','Couldn’t load images. Check your connection and try again.');
}
/* deneme hakkı harcanamadı (kurgu kullanHata ile aynı metinler) */
function stokHarcaHataMetni(e){
  var k=e&&e.kod;
  if(k==='plan')return stokHataMetni(e);
  if(k==='login_required')return T('Görsel eklemek için giriş yap.','Sign in to add an image.');
  if(k==='not_ready')return T('Görsel ekleme şu an kullanılamıyor; görsel eklenmedi.','Adding images isn’t available right now; no image was added.');
  if(k==='zaman'||k==='ag')return T('Bağlantı kurulamadı; görsel eklenmedi. Bağlantını kontrol edip yeniden dene.','Couldn’t connect; no image was added. Check your connection and try again.');
  return T('Deneme görseli şu an eklenemedi; görsel eklenmedi. Biraz sonra yeniden dene.','The trial image couldn’t be added right now; no image was added. Try again in a moment.');
}
/* arama metni: vurgu yıldızları atılır, ≤100 karakter, sözcük sınırında kısaltılır */
function stokAramaMetni(v){
  var t=String(v||'').replace(/\*/g,'').replace(/\s+/g,' ').trim();if(t.length<=100)return t;
  t=t.slice(0,100);var b=t.lastIndexOf(' ');return(b>40?t.slice(0,b):t).replace(/[\s.,;:!?…\-–—]+$/,'');
}
function stokSrc(f){var s=f&&f.src;return s&&(s.large2x||s.large||s.medium)||''}
function stokAra(q,dis){return al('/gen/stock?'+q,12000,dis).then(function(r){if(r)stokDenemeAl(r.stock_trial);return r},function(e){if(e&&e.stock_trial)stokDenemeAl(e.stock_trial);throw e})}
/* tek arama → {photos:[…]} ya da {photos:[],hata,kod}; asla reddetmez */
function stokOtomatik(sorgu,ayar){
  ayar=ayar||{};var dr=stokDurum();
  if(dr!=='acik'&&dr!=='deneme')return Promise.resolve({photos:[],hata:dr==='kilit'?stokHataMetni({kod:'plan',trial_used:stokDenemeBitti()}):stokHataMetni({kod:'not_ready'}),kod:dr==='kilit'?'plan':'not_ready'});
  var q=stokAramaMetni(sorgu);if(!q)return Promise.resolve({photos:[],hata:stokHataMetni({kod:'bad_input'}),kod:'bad_input'});
  var yon=/^(landscape|portrait|square)$/.test(ayar.yon||'')?ayar.yon:'landscape';
  /* ayar.lang: sahnenin İngilizce q'su arayüz dilinden bağımsız 'en' aranır */
  var lg=ayar.lang==='en'||ayar.lang==='tr'?ayar.lang:dilAl();
  return stokAra('q='+encodeURIComponent(q)+'&orientation='+yon+'&page=1&lang='+lg,ayar.ac).then(function(r){
    var a=(r&&r.photos||[]).filter(function(f){return f&&f.id!=null&&!!stokSrc(f)});
    return a.length?{photos:a}:{photos:[],hata:T('Bu konu için uygun fotoğraf bulunamadı.','No suitable photo was found for this topic.'),kod:'bos'};
  },function(e){if(e&&e.kod==='plan')stokKilitle(e);return {photos:[],hata:stokHataMetni(e),kod:e&&e.kod||'genel',scope:e&&e.scope||''}});
}
/* deneme hakkını harca (yalnız 'deneme' durumunda POST /gen/stock/use); Pro'da hemen true.
   Aynı anda ikinci çağrı aynı promise'i alır; harcanmış fotoğraf (aynı id) yeniden harcanmaz → Tekrar dene hakkı ikinci kez düşürmez. */
function stokHarca(foto){
  /* worker id'yi pozitif tam sayı ister (Number.isSafeInteger); metin id 400 bad_input döner */
  var n=foto?Number(foto.id):0,id=isFinite(n)&&n>0&&n%1===0&&n<=9007199254740991?n:0,an=id?String(id):'';
  if(an&&harcanan[an])return Promise.resolve(true);
  /* aynı anda ikinci çağrı: aynı istek beklenir; başarılıysa bu foto da harcanmış sayılır (tek deneme hakkı) */
  if(harcaP){if(!an||an===harcaId)return harcaP;return harcaP.then(function(ok){if(ok)harcanan[an]=true;return ok})}
  var dr=stokDurum();harcaHata='';
  if(dr==='acik')return Promise.resolve(true);
  if(dr!=='deneme'){harcaHata=dr==='kilit'?stokHataMetni({kod:'plan',trial_used:stokDenemeBitti()}):stokHarcaHataMetni({kod:'not_ready'});return Promise.resolve(false)}
  harcaId=an;
  harcaP=post('/gen/stock/use',id?{id:id}:{},10000).then(null,function(e){
    /* zaman aşımı/ağ hatası: worker hakkı düşürmüş olabilir → aynı id ile BİR kez yeniden dene; worker aynı foto için ikinci kez
       düşürmez, {ok, repeat:true} döner (başarı). Bu istekte dış AbortController yok: 'vazgec' de yalnız bizim zaman aşımımızdır. */
    var k=e&&e.kod;
    if(an&&(k==='zaman'||k==='ag'||k==='vazgec'))return new Promise(function(r){setTimeout(r,800)}).then(function(){return post('/gen/stock/use',{id:id},10000)});
    throw e;
  }).then(function(r){
    if(r&&r.stock_trial){stokDenemeAl(r.stock_trial);if(r.stock_trial.used>=r.stock_trial.limit)D.stock=false}
    if(an)harcanan[an]=true;harcaP=null;harcaId='';harcaYayinla();stokYayinla();return true;
  },function(e){
    harcaP=null;harcaId='';if(e&&e.stock_trial)stokDenemeAl(e.stock_trial);if(e&&e.trial_used)D.stock=false;
    if(e&&e.kod==='plan')stokKilitle(e);
    harcaHata=stokHarcaHataMetni(e);harcaYayinla();return false;
  });
  harcaYayinla();
  return harcaP;
}
/* künye: TR "Fotoğraf: <x> / Pexels", EN "Photo by <x> on Pexels"; yalnız https bağlantı */
function stokUrl(u,yedek){return typeof u==='string'&&/^https:\/\/[^\s"'<>]+$/.test(u)?u:yedek}
function stokKunyeParca(g){g=g||{};var fu=stokUrl(g.url,PX);return {ad:g.photographer?String(g.photographer):'Pexels',adUrl:stokUrl(g.photographer_url,fu),pxUrl:fu}}
function disBag(href,metin){var a=el('a',null,metin);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function stokKunye(g){
  var k=stokKunyeParca(g),p=el('p','st-stok-kunye');
  p.appendChild(d.createTextNode(T('Fotoğraf: ','Photo by ')));p.appendChild(disBag(k.adUrl,k.ad));
  p.appendChild(d.createTextNode(T(' / ',' on ')));p.appendChild(disBag(k.pxUrl,'Pexels'));
  return p;
}
function kacis(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;')}
function stokKunyeHtml(g){
  var k=stokKunyeParca(g);function a(h,m){return '<a href="'+kacis(h)+'" target="_blank" rel="noopener noreferrer">'+kacis(m)+'</a>'}
  return T('Fotoğraf: ','Photo by ')+a(k.adUrl,k.ad)+T(' / ',' on ')+a(k.pxUrl,'Pexels');
}
function stokKunyeMd(g){
  var k=stokKunyeParca(g);
  /* ad: Markdown işaretleri kaçırılır; HTML'e çevrilen MD'de etiket olmasın diye < > & varlığa döner, satır sonu boşluk olur */
  function m(s){return String(s).replace(/\s+/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\\[\]()*_`])/g,'\\$1')}
  function u(s){return String(s).replace(/\(/g,'%28').replace(/\)/g,'%29').replace(/ /g,'%20')}
  return T('Fotoğraf: ','Photo by ')+'['+m(k.ad)+']('+u(k.adUrl)+')'+T(' / ',' on ')+'[Pexels]('+u(k.pxUrl)+')';
}
/* #gorsel-secim fieldset'i: data-durum (bekle|acik|kilit|yok; deneme 'acik' sayılır), stok radyosunda aria-disabled, not metni, tercih belleği.
   ayar: {anahtar:'smc-gorsel-blog', birim:T('kapak ve bölüm görselleri','cover and section images'), degis?:fn(tercih)} */
var MESGUL=T('Görsel ekleniyor… Bitince Görselli/Görselsiz seçimini değiştirebilirsin.','Adding the image… You can switch between with and without images when it’s done.');
function gorselSecim(fs,ayar){
  ayar=ayar||{};
  var yok=fs&&fs.querySelector('input[value="yok"]'),stk=fs&&fs.querySelector('input[value="stok"]');
  if(!fs||!yok||!stk)return {tercih:function(){return 'yok'},guncelle:function(){},durum:stokDurum};
  var not=fs.querySelector('.st-gorsel-not')||$('#gorsel-not'),ank=ayar.anahtar||'',bir=ayar.birim||T('görseller','images'),son='';
  function acikMi(){var x=stokDurum();return x==='acik'||x==='deneme'}
  function fsDurum(){var x=stokDurum();return x==='deneme'?'acik':x}
  function tercih(){return stk.checked&&(acikMi()||stokDurum()==='bekle')?'stok':'yok'}
  function neden(){
    var x=stokDurum();
    if(x==='kilit')return stokKilitNot().metin;
    if(x==='yok')return T('Görsel arama şu an kullanılamıyor; taslak görselsiz hazırlanır.','Image search isn’t available right now; the draft is made without images.');
    if(x==='hata')return hakNotMetni();
    return T('Plan bilgisi alınıyor…','Checking your plan…');
  }
  function notYaz(){if(not)koruK(not.parentNode,notYaz0)}
  function notYaz0(){var x=stokDurum(),kl=stokDenemeKalan();not.textContent='';hakTekrarKoy(not,x==='hata'&&!harcaP?guncelle:null);
    if(harcaP){not.textContent=MESGUL;return}
    /* li2ux10 (1.2, 7.3): ayar.sade'de (LinkedIn) seçimi yineleyen not yok; araç kapalıyken "taslak görselsiz hazırlanır" denmez */
    if(ayar.sade&&(x==='acik'&&!stk.checked||x==='yok'&&D.kapali))return;
    if(x==='acik'){not.textContent=stk.checked
      ?T('Taslak hazır olunca '+bir+' Pexels stok fotoğraflarından otomatik eklenir; istersen değiştirir ya da kaldırırsın.','When the draft is ready, '+bir+' are added automatically from Pexels stock photos; you can change or remove them.')
      :T('Taslak yalnız metinle hazırlanır. Görsel istersen “Görselli”yi seç.','The draft is text only. Pick “With images” if you want photos.');return}
    if(x==='deneme'){not.textContent=stk.checked
      ?T('Taslak hazır olunca Pexels’ten 1 stok fotoğraf eklenir. '+kl+' deneme görselin var; bu üretimde 1 tanesi kullanılır. Pro’da '+bir+' sınırsız.','When the draft is ready, 1 Pexels stock photo is added. You have '+kl+' trial image'+(kl===1?'':'s')+'; this generation uses one. Pro has unlimited '+bir+'.')
      :T('Taslak yalnız metinle hazırlanır. '+kl+' deneme görselin var; “Görselli”yi seçersen bu üretimde kullanılır.','The draft is text only. You have '+kl+' trial image'+(kl===1?'':'s')+'; pick “With images” to use it in this generation.');return}
    /* L13 A2-3 + N3: kilitte notta kısa neden, yükseltme ayrı ikincil düğme (eylem satırı); giriş gerekiyorsa fiyatlı çağrı yok */
    if(x==='kilit'){var kn=stokKilitNot();not.textContent=kn.metin;if(kn.dugme)gorselEylem(not,yukseltDugme());return}
    not.textContent=neden();
  }
  function guncelle(){
    var x=fsDurum(),ilk=son!=='acik'&&x==='acik';
    fs.setAttribute('data-durum',x);
    /* doğrulayıcı K10: plan kilidi/kapalı (kilit|yok) kalıcı durumdur → stok radyosu gerçek disabled (ok tuşu ve Tab atlar, 0 odaklanabilir);
       nedeni yanındaki not metni söyler. 'bekle' (hak verisi gelmedi) ve harcama sürerken geçici olduğundan yalnız aria-disabled kalır, odak yerinde durur */
    if(x==='acik'){stk.disabled=false;stk.removeAttribute('aria-disabled');if(ilk){var k=ank?depo(ank):null;(k==='stok'?stk:yok).checked=true}}
    else{stk.setAttribute('aria-disabled','true');if(stk.checked&&!(x==='bekle'&&ank&&depo(ank)==='stok'))yok.checked=true;
      var kil=x!=='bekle';if(kil&&d.activeElement===stk)yok.focus();stk.disabled=kil}
    /* deneme hakkı harcanırken iki seçenek de kilitli (aria-disabled + aria-busy): Görselsiz'e geçiş, harcanan hakkın görselini düşürmesin */
    if(harcaP){yok.setAttribute('aria-disabled','true');stk.setAttribute('aria-disabled','true');fs.setAttribute('aria-busy','true')}
    else{yok.removeAttribute('aria-disabled');fs.removeAttribute('aria-busy')}
    son=x;notYaz();
  }
  [yok,stk].forEach(function(r){r.addEventListener('change',function(){
    if(harcaP){(r===yok?stk:yok).checked=true;durum(MESGUL);toast(MESGUL);notYaz();return}
    if(stk.checked&&!acikMi()&&stokDurum()!=='bekle'){yok.checked=true;var m=neden();durum(m);toast(m);notYaz();return}
    if(ank)depo(ank,stk.checked?'stok':'yok');
    notYaz();
    durum(stk.checked?T('Görselli seçildi: taslak hazır olunca '+bir+' Pexels’ten eklenir.','With images: '+bir+' from Pexels are added when the draft is ready.'):T('Görselsiz seçildi: taslak yalnız metinle hazırlanır.','No images: the draft is text only.'));
    if(typeof ayar.degis==='function')try{ayar.degis(tercih())}catch(e){}
  })});
  d.addEventListener('studyo:hak',function(){hakGeldi=true;guncelle()});
  d.addEventListener('studyo:harca',guncelle);
  setTimeout(function(){if(!hakGeldi){hakGeldi=true;guncelle()}},12000);
  var u=$('.st-ust[data-hesap]');if(u&&window.MutationObserver)new MutationObserver(function(){if(stokDurum()==='kilit')notYaz()}).observe(u,{attributes:true,attributeFilter:['data-hesap']});
  guncelle();
  return {tercih:tercih,guncelle:guncelle,durum:stokDurum};
}

window.Studyo={
  kaydet:function(c){cfg=c;if(c.hedefMax==null)c.hedefMax=0},
  uret:uret,
  refine:function(q){var no=D.sonNo;return post('/gen/refine',q,30000).then(function(r){hakAl(r);hakYaz();if(no===D.sonNo)kayitNot(r,true);var a=r&&r.drafts&&r.drafts[0];return {text:a&&typeof a.text==='string'?a.text:null,say:a&&typeof a.say==='string'?a.say:null,flags:a&&Array.isArray(a.flags)?a.flags.slice(0,5):[]}})},
  hak:function(){return {left:D.left,cap:D.cap,reset:D.reset,scope:D.hakScope,bilinmez:D.hakBilinmez,plan:D.plan||null,ay:D.ay||null,ses:D.ses||null,yonetici:!!D.yonetici}},
  stok:stokAra,
  /* 25.11: deneme görselini harca; ok → {stock_trial:{limit,used}} ya da {unlimited:true} */
  stokKullan:function(id){return post('/gen/stock/use',id?{id:id}:{},10000).then(function(r){if(r&&r.stock_trial){stokDenemeAl(r.stock_trial);if(r.stock_trial.used>=r.stock_trial.limit)D.stock=false}return r},function(e){if(e&&e.stock_trial)stokDenemeAl(e.stock_trial);if(e&&e.trial_used)D.stock=false;throw e})},
  /* AI Video F5: tek Turnstile yükleyicisi paylaşılır (aivideo.js #turnstile kutusunu kendisi kurar) */
  ts:{al:tsAl,sifirla:tsSifirla},
  hakYaz:hakYaz,brif:brifYaz,brifYaz:brifYaz,uretEtiket:uretEtiket,formAc:function(){formAc(konu)},planlaYaz:planlaYaz,kancaDegis:kancaDegis,olay:olay,hata:hataIsle,kopyala:kopyala,toast:toast,durum:durum,aktarimNot:aktarimNot,dil:dilAl,T:T,goster:goster,
  D:D,el:el,$:$,$$:$$,depo:depo,oturumDepo:oturumDepo,yenMetin:yenMetin,cp:cp,azHareket:azHareket,
  /* ortak görsel yardımcıları (Görselli/Görselsiz; yukarıdaki blok) */
  gorselSecim:gorselSecim,stokDurum:stokDurum,hakHataMetni:hakHataMetni,hakTekrarDugme:hakTekrarDugme,hakTekrarKoy:hakTekrarKoy,
  /* L13: kısa plan notu, kilit nedeni (giriş/deneme/plan), ayrı eylem satırı ve yükseltme düğmesi (kurgu aynı dili kullanır) */
  hakNotMetni:hakNotMetni,stokKilitNot:stokKilitNot,girisGerek:girisGerek,gorselEylem:gorselEylem,yukseltDugme:yukseltDugme,stokDenemeVar:stokDenemeVar,stokDenemeKalan:stokDenemeKalan,stokOtomatik:stokOtomatik,stokHarca:stokHarca,
  stokHarciyor:function(){return !!harcaP},GORSEL_MESGUL:MESGUL,
  stokHarcaHata:function(){return harcaHata},stokHataMetni:stokHataMetni,stokAramaMetni:stokAramaMetni,stokSrc:stokSrc,
  stokKunye:stokKunye,stokKunyeHtml:stokKunyeHtml,stokKunyeMd:stokKunyeMd,
  /* B: son sonuç / medya kaydı / çıkış uyarısı */
  sonKaydet:sonKaydet,sonGuncelle:sonGuncelle,sonSil:sonSil,sonMetin:sonMetin,medyaKaydet:medyaKaydet,medyaYerel:medyaYerel,mesgulAyar:mesgulAyar,taslakAc:taslakAc,al:al,oturumJeton:oturumJeton,tarihMetin:tarihMetin,
  /* Faz 5 A-1: sayfanın birincil eylemi (ust-hesap.js işaretler; yoksa null) */
  birincil:function(){return typeof window.smcBirincil==='function'?window.smcBirincil():d.querySelector('main [data-ck-birincil]')},
  /* Faz 13: Rakip Radarı ön doldurma (son uygulanan smc-benzer kaydı; konu metni üreticisi) */
  benzerSon:function(){return benzerSonK},benzerKonu:benzerKonu,
  DUVAR:DUVAR,SINIR:T('Bugünkü 9 düzenleme hakkın doldu; gece yarısı yenilenir.','You’ve used today’s 9 edits; they renew at midnight.')
};
/* defer sırası: smc-ses.js → studyo-kabuk.js → sayfa modülü; kurulum modül kaydından sonra (DOMContentLoaded).
   S3b: defer betikleri readyState 'interactive' iken çalışır; eski setTimeout(basla,0) yolu sayfa modülü yüklenmeden
   basla'yı koşturabiliyordu (cfg yok → cfg.basla ve aktarım atlanır; blog→video düğmesi dinleyicisiz kalıyordu).
   Artık DOMContentLoaded beklenir; olay kaçtıysa load yedektir; basla bir kez çalışır. */
var basladi=false;function baslaBir(){if(basladi)return;basladi=true;basla()}
if(d.readyState==='complete')setTimeout(baslaBir,0);else{d.addEventListener('DOMContentLoaded',baslaBir);window.addEventListener('load',baslaBir)}
})();
