/* A9a üst çubuk hesap alanı: Giriş yap / Kayıt ol düğmeleri + hesap menüsü (Stüdyo, Planlar ve hesap sayfaları).
   Stüdyo/Planlar (.st-ust[data-hesap]): token yoksa istek atılmaz → misafir görünümü. Token varsa /auth/me ile doğrulanır
   (smc-hesap.js yokla() ile aynı eşleme): 200 → üye · 401 → token silinir, misafir · 403 origin/404/503 not_ready (hesaplar
   kapalı) → misafir, token korunur · ağ hatası → üye görünümü kalır (doğrulanamadı; Çıkış yine çalışır).
   Çıkış mevcut akışın aynısı: POST /auth/logout → token iki depodan silinir → "Çıkış yaptın." notu → giriş sayfası.
   Hesap sayfaları (body[data-sayfa]): istek atılmaz; menü smc-hesap.js'in [data-oturum] açmasıyla görünür, Çıkış #cikis ile
   smc-hesap.js cikisKur'da kalır. Burada yalnız menü klavye/fare davranışı kurulur.
   Menü bir açılır kutudur (disclosure; role=menu yok): button[aria-expanded][aria-controls], Enter/Boşluk/↓ açar, ↑/↓/Home/End
   gezer, Esc kapatır ve odak düğmeye döner, dış tıklama ve Tab ile çıkış kapatır. Baş: avatar + ad + e-posta (+ plan).
   Yerel inceleme: localhost/127.0.0.1/*.pages.dev üzerinde #oturum → örnek üye görünümü, hiçbir istek gönderilmez.
   A11-2 "14 gün ücretsiz dene" kartı (#uy-kart, Stüdyo ana sayfa): üyeye gizlenir. Misafirde /auth/me (tokensiz) ile üyelik
   durumu okunur: 401 → açık · 403 origin/404/503 not_ready → yakında · diğerleri → nötr (CTA kalır). Sonuç 10 dk sessionStorage'da. */
(function(){'use strict';
var d=document,root=d.documentElement,EN=root.getAttribute('lang')==='en';
function T(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
var TOKEN_RE=/^[A-Za-z0-9_-]{43}$/;
var meta=$('meta[name="api-base"]');
var API=((meta&&meta.getAttribute('content'))||'').trim().replace(/\/+$/,'');
var MOCKHOST=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)||/\.pages\.dev$/.test(location.hostname);
var ORNEK=MOCKHOST&&/(^|&)oturum(=|&|$)/.test(location.hash.slice(1));
var GIRIS=EN?'/en/hesap/login':'/hesap/giris';

/* ---- oturum deposu (smc-hesap.js ile aynı anahtar ve kural) ---- */
function depo(k){try{return k==='l'?window.localStorage:window.sessionStorage}catch(e){return null}}
function tokenAl(){var r=null;['s','l'].some(function(k){try{var s=depo(k),v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(e){}return false});return r}
function tokenSil(){['s','l'].forEach(function(k){try{var s=depo(k);if(s)s.removeItem('smc-oturum')}catch(e){}})}
/* D: çıkışta ve oturum bitince kullanıcıya ait yerel kayıtlar da silinir (smc-hesap.js yerelTemizle ile aynı liste; ikisi
   birlikte değişir). Tema, dil, çerez, ray, anonim kimlik ve sohbet kutusu kayıtları kalır. */
var YEREL_ON=['studyo-son-','studyo-bekleyen-','studyo-medya-','smc-gorsel-'],YEREL_TAM=['smc-ses-secim','smc-ses-v1','smc-kurgu-video','smc-kurgu-gorsel','smc-konu','studyo-konu','studyo-kanca','smc-yerel-sahip','studyo-li-donus'];
function yerelTemizle(){['l','s'].forEach(function(k){try{var s=depo(k);if(!s)return;var sil=[];
  for(var i=0;i<s.length;i++){var a=s.key(i);if(typeof a==='string'&&(YEREL_TAM.indexOf(a)>=0||YEREL_ON.some(function(o){return a.indexOf(o)===0})))sil.push(a)}
  sil.forEach(function(a){try{s.removeItem(a)}catch(e){}})}catch(e){}});
  /* LinkedIn medya ekleri (studyo-linkedin.js / studyo-kurgu.js): dosyalar IndexedDB 'smc-ek' içinde durur */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-ek')}catch(e){}}
window.smcYerelTemizle=yerelTemizle; /* studyo-kabuk.js oturum bitince çağırır */
/* sahip etiketi (smc-hesap.js sahipBak ile aynı): başka hesabın etiketi varsa önce temizlik, etiket yoksa misafir işi kalır */
var SAHIP='smc-yerel-sahip',BILINEN=null;
function sahipBak(u){if(!u||u.id==null)return;var id=String(u.id);BILINEN=id;try{var s=depo('l');if(!s)return;var e=s.getItem(SAHIP);if(e===id)return;if(e)yerelTemizle();s.setItem(SAHIP,id)}catch(e){}}
/* başka sekmede çıkış, depo temizliği ya da hesap değişimi: girişli görünen sekme bir kez yenilenir; 30 sn sekme kilidi döngüyü keser */
function yerelDinle(){try{window.addEventListener('storage',function(e){
  var l=depo('l');if(!l||e.storageArea!==l)return;
  /* belirteç yalnız bu sekmede (sessionStorage): oturum öteki sekmelerden bağımsız; yenileme yok. Çıkış etiketi sildiyse
     etiket bu hesapla yeniden yazılır ki sonraki başka hesap girişi bu sekmenin bıraktığı kayıtları temizlesin. */
  var so=null;try{var ss0=depo('s');so=ss0&&ss0.getItem('smc-oturum')}catch(x){}
  if(so){if((e.key===SAHIP||e.key===null)&&BILINEN){try{if(!l.getItem(SAHIP))l.setItem(SAHIP,BILINEN)}catch(x){}}return}
  if(!(e.key===null||(e.key==='smc-oturum'&&!e.newValue)||(e.key===SAHIP&&e.newValue&&e.newValue!==BILINEN)))return;
  if(!BILINEN&&!tokenAl())return;
  try{var ss=depo('s'),z=+(ss&&ss.getItem('smc-yerel-yenile'))||0,n=Date.now();if(n>=z&&n-z<30000)return;if(ss)ss.setItem('smc-yerel-yenile',String(n))}catch(x){}
  location.reload()})}catch(e){}}
function istek(yol,yontem){
  var tok=tokenAl(),h={'Accept':'application/json'},o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;
  if(tok)h.Authorization='Bearer '+tok;
  if(yontem==='POST'){h['Content-Type']='application/json';o.body='{}'}
  if(typeof AbortController==='function'){var ac=new AbortController();o.signal=ac.signal;z=setTimeout(function(){ac.abort()},12000)}
  return fetch(API+yol,o).then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(e){j={}}
    if(!j||typeof j!=='object'||Array.isArray(j))j={};j._s=r.status;return j})})
  .catch(function(){return {_s:0}})
  .then(function(j){if(z)clearTimeout(z);return j});
}

/* ---- menü ---- */
function menuKur(){
  var b=$('#hesap-dugme'),m=$('#hesap-menu');if(!b||!m)return;
  function ogeler(){return $$('a,button',m).filter(function(x){return x.getClientRects().length>0&&!(x.getAttribute('role')==='radio'&&x.getAttribute('tabindex')==='-1')})}
  function ac(v,odak){
    m.hidden=!v;b.setAttribute('aria-expanded',v?'true':'false');
    if(v&&odak!==false){var o=ogeler();if(o.length)o[odak==='son'?o.length-1:0].focus()}
  }
  b.addEventListener('click',function(){ac(m.hidden)});
  b.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();ac(true)}
    else if(e.key==='ArrowUp'){e.preventDefault();ac(true,'son')}
  });
  d.addEventListener('click',function(e){if(!m.hidden&&!m.contains(e.target)&&!b.contains(e.target))ac(false,false)});
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden){e.preventDefault();ac(false,false);b.focus()}});
  m.addEventListener('keydown',function(e){
    if(e.defaultPrevented)return; /* tema seçici (radiogroup) okları kendisi işler */
    var o=ogeler(),i=o.indexOf(d.activeElement);if(!o.length)return;
    if(e.key==='ArrowDown'){e.preventDefault();o[(i+1)%o.length].focus()}
    else if(e.key==='ArrowUp'){e.preventDefault();o[(i-1+o.length)%o.length].focus()}
    else if(e.key==='Home'){e.preventDefault();o[0].focus()}
    else if(e.key==='End'){e.preventDefault();o[o.length-1].focus()}
  });
  /* odak menü ve düğme dışına çıkınca (Tab/Shift+Tab) kapanır */
  m.addEventListener('focusout',function(e){var h=e.relatedTarget;if(h&&!m.contains(h)&&h!==b)ac(false,false)});
  m.addEventListener('click',function(e){if(e.target.closest('a,button')&&!e.target.closest('[role="radiogroup"]'))setTimeout(function(){ac(false,false)},0)});
}

/* ---- Stüdyo/Planlar: misafir ↔ üye ---- */
var ust=$('.st-ust[data-hesap]');
var kart=$('#uy-kart');
function durum(s,u){
  if(kart)kart.hidden=s==='uye';
  if(!ust)return;ust.setAttribute('data-hesap',s);
  var av=$('#hesap-dugme .st-av'),mav=$('#hesap-menu .st-menu-av'),mad=$('#hesap-menu .st-menu-ad'),kim=$('#hesap-kim'),b=$('#hesap-dugme');
  var isim=u?String(u.name||'').trim():'';
  if(b)b.setAttribute('aria-label',s==='uye'&&isim?T('Hesap menüsü: ','Account menu: ')+isim:T('Hesap menüsü','Account menu'));
  if(s!=='uye'||!u)return;
  var ad=String(u.name||u.email||'').trim(),ilk=ad?Array.from(ad)[0].toLocaleUpperCase(EN?'en':'tr'):'';
  if(av&&ilk){av.textContent=ilk;av.classList.add('st-av-harf')}
  if(mav&&ilk)mav.textContent=ilk;
  if(mad)mad.textContent=u.email?isim:'';
  if(kim){kim.textContent=String(u.email||u.name||'');kim.hidden=!kim.textContent}
  /* A13: /auth/me admin:true → Geçmiş'in ardına Yönetim (sayfa yalnız TR) */
  var m=$('#hesap-menu');
  if(u.admin===true&&m&&!$('#hesap-admin')){var g=$('a[data-m="uye"][href$="/gecmis"],a[data-m="uye"][href$="/history"]',m),y=d.createElement('a');
    y.href='/hesap/admin';y.id='hesap-admin';y.setAttribute('data-m','uye');y.textContent=T('Yönetim','Admin');m.insertBefore(y,g?g.nextSibling:$('hr',m))}
  /* ray: Hesap grubuna Yönetim — stüdyo sayfalarında da (smc-hesap.js hesap sayfalarında aynısını ekler; çift eklenmez) */
  var gs=$$('.st-rail .st-grup'),rg=$('.st-rail [data-grup="hesap"]')||gs[gs.length-1];
  if(u.admin===true&&rg&&!$('.st-link[href="/hesap/admin"]',rg)){var ra=d.createElement('a'),sp=d.createElement('span');ra.className='st-link';ra.href='/hesap/admin';ra.setAttribute('data-ipucu',T('Yönetim','Admin'));ra.setAttribute('aria-label',T('Yönetim','Admin'));
    var NS='http://www.w3.org/2000/svg',sv=d.createElementNS(NS,'svg'),pa=d.createElementNS(NS,'path');sv.setAttribute('class','ikon');sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('aria-hidden','true');sv.setAttribute('focusable','false');pa.setAttribute('d','M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z');sv.appendChild(pa);ra.appendChild(sv);sp.className='st-link-ad ck-yan__metin';sp.textContent=T('Yönetim','Admin');ra.appendChild(sp);rg.appendChild(ra)}
  planBas(u);
  dogrulaUyari(u);
}
/* /auth/me email_verified:false (yalnız smc) → içeriğin başında kalıcı uyarı; yeniden gönderme Hesap > Ayarlar'da.
   Alan yoksa (eski sunucu, doğrulama alanı yok) uyarı çıkmaz. Ücretli uç bu hesaba 403 email_unverified döner. */
function dogrulaUyari(u){
  var ic=$('main#icerik');if(!ic||$('.st-dogrula',ic)||u.email_verified!==false)return;
  var n=d.createElement('p'),a=d.createElement('a');n.className='not not-uyari st-dogrula';n.setAttribute('role','status');
  n.appendChild(d.createTextNode(T('E-posta adresin henüz doğrulanmadı; içerik üretmeden önce e-postandaki bağlantıya tıkla. ','Your email isn’t verified yet; click the link in your email before creating content. ')));
  a.href=EN?'/en/hesap/settings':'/hesap/ayarlar';a.textContent=T('Hesap sayfasına git','Go to your Account page');n.appendChild(a);
  ic.insertBefore(n,ic.firstChild);
}
/* plan tek yerde: hesap menüsünün başında e-postanın altında (Faz 3; ray kartı artık plan göstermez). smc-hesap.js planRozet
   hesap sayfalarında aynı yere yazar; .smc-plan her çağrıda yenilenir. */
var PLAN_AD={demo:'Demo',basic:'Basic',pro:'Pro',enterprise:'Enterprise'};
function planBas(u){
  var kim=$('#hesap-menu .st-menu-kim'),p=u&&u.plan;
  $$('#hesap-menu .smc-plan').forEach(function(x){x.parentNode.removeChild(x)});
  if(!kim||!p||typeof p!=='string')return;
  var m=(PLAN_AD[p]||p)+' plan';
  if(p==='demo'){
    if(u.trial_ended===true)m=T('Deneme süresi bitti','Trial ended');
    else{var t=Date.parse(u.trial_ends_at||''),n=isNaN(t)?0:Math.max(1,Math.ceil((t-Date.now())/864e5));
      if(n)m+=' · '+T(n+' gün deneme kaldı',n+(n===1?' trial day left':' trial days left'))}
  }
  var w=d.createElement('span'),s=d.createElement('span');w.className='smc-plan';s.textContent=m;
  w.appendChild(d.createElement('br'));w.appendChild(s);kim.appendChild(w);
}
function cikisKur(){
  $$('[data-cikis]').forEach(function(b){b.addEventListener('click',function(){
    if(b.getAttribute('aria-busy')==='true')return;
    b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true');
    /* Faz 4 (doğrulayıcı K2): etiket değişmez; durum görünmez canlı bölgeden duyurulur */
    var ses=d.createElement('span');ses.className='sr';ses.setAttribute('role','status');d.body.appendChild(ses);setTimeout(function(){ses.textContent=T('Çıkış yapılıyor…','Logging out…')},30);
    /* not TR yazılır; giriş sayfasında smc-hesap.js dile göre çevirir */
    var git=function(){tokenSil();yerelTemizle();try{sessionStorage.setItem('smc-hesap-not',JSON.stringify(['Çıkış yaptın.','ok',null]))}catch(e){}location.assign(GIRIS+(ORNEK?'#ornek':''))};
    if(ORNEK||!API){git();return}
    istek('/auth/logout','POST').then(git);
  })});
}
/* ---- üyelik durumu (kart) ---- */
var UY_ANAHTAR='smc-uyelik',UY_SURE=600000;
function uyelikGoster(s){if(!kart)return;$$('[data-uyelik]',kart).forEach(function(x){x.hidden=x.getAttribute('data-uyelik').split(' ').indexOf(s)<0})}
function uyelikEsle(j){
  if(j._s===401)return 'acik';
  if((j._s===403&&j.error==='origin')||j._s===404||(j._s===503&&j.error==='not_ready'))return 'kapali';
  return '';
}
function uyelikYaz(s){if(!s)return;uyelikGoster(s);try{sessionStorage.setItem(UY_ANAHTAR,JSON.stringify({s:s,z:Date.now()}))}catch(e){}}
function uyelikYokla(){
  if(!kart||!API)return;
  try{var v=JSON.parse(sessionStorage.getItem(UY_ANAHTAR)||'null'),n=Date.now();if(v&&(v.s==='acik'||v.s==='kapali')&&n>=v.z&&n-v.z<UY_SURE){uyelikGoster(v.s);return}}catch(e){}
  istek('/auth/me').then(function(j){uyelikYaz(uyelikEsle(j))});
}
function studyoBasla(){
  if(!ust)return;
  cikisKur();
  if(ORNEK){durum('uye',{name:'Deniz Yılmaz',email:'deniz@ornekajans.com.tr',plan:'pro'});return}
  yerelDinle();
  if(!API||!tokenAl()){durum('misafir');uyelikYokla();return}
  durum('uye');
  istek('/auth/me').then(function(j){
    if(j._s===200&&j.user&&typeof j.user==='object'){sahipBak(j.user);durum('uye',j.user);return}
    if(j._s===401){tokenSil();yerelTemizle();
      /* A15: kapılı stüdyo sayfasında süresi dolmuş oturum → girişe, ?r= ile geri */
      if(document.querySelector('script[src="/assets/giris-kapisi.js"]')){var en=/^\/en(\/|$)/.test(location.pathname);location.replace((en?'/en/hesap/login':'/hesap/giris')+'?r='+encodeURIComponent(location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/')));return}
      durum('misafir');uyelikYaz('acik');return}
    if((j._s===403&&j.error==='origin')||j._s===404||(j._s===503&&j.error==='not_ready')){durum('misafir');uyelikYaz('kapali');return}
    /* ağ ya da beklenmeyen hata: üye görünümü kalır, avatar genel ikon */
  });
}

/* Yalnız yerel/pages.dev örnek modu: yan menü bağlantıları #ornek'i taşır, yoksa giris-kapisi.js kayda yollar
   (smc-hesap.js ornekKur ile aynı kural; canlı alan adında çalışmaz). */
if(MOCKHOST&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)))$$('.ck-yan a[href^="/"]').forEach(function(a){var h=a.getAttribute('href');if(h.indexOf('#')<0)a.setAttribute('href',h+location.hash)});
menuKur();studyoBasla();
})();
