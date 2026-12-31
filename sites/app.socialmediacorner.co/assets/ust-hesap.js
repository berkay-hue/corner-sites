/* A9a üst çubuk hesap alanı: hesap menüsü (Ayarlar, Planlar, Teklif al, tema, dil, Çıkış, yasal). Giriş yap / Kayıt ol
   yalnız Planlar sayfasında (kapılı sayfalar misafiri giris-kapisi.js ile girişe gönderir).
   Stüdyo/Planlar (.st-ust[data-hesap]): token yoksa istek atılmaz → misafir görünümü. Token varsa /auth/me ile doğrulanır
   (smc-hesap.js yokla() ile aynı eşleme): 200 → üye · 401 → token silinir, misafir · 403 origin/404/503 not_ready (hesaplar
   kapalı) → misafir, token korunur · ağ hatası → üye görünümü kalır (doğrulanamadı; Çıkış yine çalışır).
   Çıkış mevcut akışın aynısı: POST /auth/logout → token iki depodan silinir → "Çıkış yaptın." notu → giriş sayfası.
   Hesap kabuğu (body[data-sayfa]): istek atılmaz; menü smc-hesap.js'in [data-oturum] açmasıyla görünür, Çıkış #cikis ile
   smc-hesap.js cikisKur'da kalır. Burada menü klavye/fare davranışı kurulur; Yönetim bağlantısı ve plan satırı (menuUye)
   smc-hesap.js'in verdiği kullanıcıyla (window.smcUye + 'smc-uye' olayı) yine burada yazılır. Stüdyo/Planlar'da /auth/me 200 olunca
   aynı sözleşmeyi bu betik yayar (fyux9: window.smcUye + 'smc-uye'; Planlar'da fiyat-plan.js "Şu anki planın" için okur).
   Menü bir açılır kutudur (disclosure; role=menu yok): button[aria-expanded][aria-controls], Enter/Boşluk/↓ açar, ↑/↓/Home/End
   gezer, Esc kapatır ve odak düğmeye döner, dış tıklama ve Tab ile çıkış kapatır. Baş: avatar + ad + e-posta (+ plan).
   Yerel inceleme: localhost/127.0.0.1/*.pages.dev üzerinde #oturum → örnek üye görünümü, hiçbir istek gönderilmez.
   A11-2 "14 gün ücretsiz dene" kartı (#uy-kart): kapılı sayfalardan kalktı; kart yoksa hiçbir şey yapılmaz. Varsa üyeye gizlenir. Misafirde /auth/me (tokensiz) ile üyelik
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

/* ---- Faz 6: ortak odak yardımcıları (window.ckOdak). Öteki betikler savunmalı çağırır (ust-hesap.js giriş/kayıt/404/yasal
   sayfalarında yüklenmez): var O=window.ckOdak;O&&O.koru?O.koru(kok,ciz):ciz();
   odakVer(adaylar,yedek=true)  ilk bağlı + görünür + etkin + inert dışı adaya odak; düğme/bağlantı değilse tabindex=-1.
                                 Odak hep preventScroll; görüşte değilse scrollIntoView nearest (Faz 12). Yedek sıra: h1[tabindex=-1] → main#icerik h1 → main#icerik. Öğe ya da null döner.
   sakin(el)                    el'e zıplatmadan odak (preventScroll + gerekirse nearest kaydırma); odak aldıysa true.
   odakKayip(kap)               odak body'de, kopmuş/gizli öğede, bildirimde ya da yedek başlık/main'de (ya da kap'ta) mı?
   onayDialog(o)                ck.onayla sarmalı (baslik, metin, tamam, iptal, tehlike, donus); kapanınca odak kaybolduysa donus'a.
                                 ck yoksa konsol uyarısı + false (tarayıcı onay kutusuna düşmez).
   sekmeKlavye(kok,{elle})      role=tablist gezici tabindex + ←/→/Home/End (kitin .ck-sekmeler'i hariç; kit kendisi yapar).
   aciklik(tetik,panel,{kapat,acikMi})  aria-expanded açılır kutuyu Esc zincirine kaydeder; kaydı silen işlev döner.
   koru(kok,ciz)                yeniden çizimden önce odak anahtarı alınır, sonra aynı anahtara / kökteki ilk öğeye / yedeğe döner.
   ipucu(el,metin,{aciklama})   data-ipucu yazar, title kaldırır; adsız simge düğmeye aria-label, aciklama:true ise gizli açıklama.
   Esc zinciri (tek dinleyici, pencere yakalama aşaması): ipucu → açık <dialog> (yerel) → kayıtlı açıklık (son açılan) →
   kalıcı bildirim (kit kapatır) → çekmece (panel.js). Öteki Esc dinleyicileri e.defaultPrevented'a bakar. */
var ODAK_YEDEK=['h1[tabindex="-1"]','main#icerik h1','main#icerik'];
var DOGAL='a[href],button,input,select,textarea,summary';
var ODAKLANIR='a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
function cssKac(s){s=String(s);return window.CSS&&CSS.escape?CSS.escape(s):s.replace(/[\x22\\#.:\[\]()>+~*=^$|,\s]/g,'\\$&')}
function sec1(s,k){try{return (k||d).querySelector(s)}catch(e){return null}}
function secHepsi(s,k){try{return $$(s,k)}catch(e){return []}}
function gorunurMu(x){return !!x&&x.nodeType===1&&x.isConnected&&!x.disabled&&x.getClientRects().length>0&&!(x.closest&&x.closest('[inert]'))}
/* Faz 12: odak hep preventScroll ile verilir (Esc/geri dönüşte sayfa zıplamaz); öğe görüş alanında (yapışkan üst
   şerit ve kaydırılan atalar hesaba katılarak) değilse en yakın konuma kaydırılır. ckOdak.sakin dışa açar. */
function gorusteMi(x){
  var r=x.getBoundingClientRect(),ust=0,alt=window.innerHeight||root.clientHeight,s=sec1('.st-ust');
  if(s&&s!==x&&!s.contains(x)){var sr=s.getBoundingClientRect(),cs=getComputedStyle(s);if((cs.position==='sticky'||cs.position==='fixed')&&sr.bottom>0&&sr.top<=0)ust=sr.bottom}
  if(r.top<ust||r.bottom>alt)return false;
  for(var a=x.parentElement;a&&a!==d.body&&a!==root;a=a.parentElement){
    var o=getComputedStyle(a).overflowY;if(o!=='auto'&&o!=='scroll'&&o!=='hidden')continue;
    var ar=a.getBoundingClientRect();if(r.top<ar.top||r.bottom>ar.bottom)return false;
  }
  return true;
}
function odakla(x){
  if(!x.matches(DOGAL)&&!x.hasAttribute('tabindex'))x.tabIndex=-1;
  try{x.focus({preventScroll:true})}catch(e){x.focus()}
  if(d.activeElement!==x)return false;
  try{if(!gorusteMi(x))x.scrollIntoView({block:'nearest'})}catch(e){}
  return true;
}
function sakin(x){return !!x&&x.nodeType===1&&typeof x.focus==='function'&&odakla(x)}
function odakVer(adaylar,yedek){
  var l=[].concat(adaylar||[]);if(yedek!==false)l=l.concat(ODAK_YEDEK);
  for(var i=0;i<l.length;i++){var x=typeof l[i]==='string'?sec1(l[i]):l[i];if(gorunurMu(x)&&odakla(x))return x}
  return null;
}
function yedekteMi(a){return ODAK_YEDEK.some(function(s){try{return a.matches(s)}catch(e){return false}})}
function odakKayip(kap){
  var a=d.activeElement;
  if(!a||a===d.body||a===root||!a.isConnected)return true;
  if(a.closest&&a.closest('.ck-toast-bolge,.ck-toastlar'))return true;
  if(yedekteMi(a))return true;
  if(!gorunurMu(a))return true;
  if(kap){try{if(typeof kap==='string'?a.matches(kap):a===kap)return true}catch(e){}}
  return false;
}
function onayDialog(o){
  o=o||{};var ck=window.ck;
  if(!ck||typeof ck.onayla!=='function'){try{console.warn('ckOdak.onayDialog: ck.onayla yok')}catch(e){}return Promise.resolve(false)}
  var donus=[].concat(o.donus||[]),a=d.activeElement,s={};
  if(a&&a!==d.body)donus.push(a);
  ['baslik','metin','tamam','iptal','tehlike'].forEach(function(k){if(o[k]!=null)s[k]=o[k]});
  return ck.onayla(s).then(function(ok){
    /* kit odağı close olayında geri verir; söz o olaydaki dinleyiciler arasında çözüldüğü için denetim bir tur sonra */
    setTimeout(function(){if(odakKayip())odakVer(donus)},0);
    return ok;
  });
}
function sekmeKlavye(kok,o){
  kok=kok||d;o=o||{};if(kok.__ckSekme)return;kok.__ckSekme=1;
  function bizim(tl){return tl&&!tl.closest('.ck-sekmeler')&&(kok===d||kok.contains(tl))}
  function liste(tl){return $$('[role="tab"]',tl).filter(function(t){return t.closest('[role="tablist"]')===tl&&!t.disabled&&t.getClientRects().length>0})}
  function duzen(tl){var l=liste(tl),s=l.filter(function(t){return t.getAttribute('aria-selected')==='true'})[0]||l[0];l.forEach(function(t){t.tabIndex=t===s?0:-1})}
  $$('[role="tablist"]',kok===d?d.body||d:kok).filter(bizim).forEach(duzen);
  kok.addEventListener('keydown',function(e){
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
    var t=e.target&&e.target.closest&&e.target.closest('[role="tab"]'),tl=t&&t.closest('[role="tablist"]');if(!bizim(tl))return;
    var l=liste(tl),i=l.indexOf(t),dk=tl.getAttribute('aria-orientation')==='vertical',j=-1;if(i<0)return;
    if(e.key===(dk?'ArrowDown':'ArrowRight'))j=(i+1)%l.length;else if(e.key===(dk?'ArrowUp':'ArrowLeft'))j=(i-1+l.length)%l.length;
    else if(e.key==='Home')j=0;else if(e.key==='End')j=l.length-1;
    if(j<0)return;e.preventDefault();
    l.forEach(function(x){x.tabIndex=x===l[j]?0:-1});l[j].focus();if(!o.elle)l[j].click();
  });
  kok.addEventListener('click',function(e){var t=e.target&&e.target.closest&&e.target.closest('[role="tab"]'),tl=t&&t.closest('[role="tablist"]');if(bizim(tl))setTimeout(function(){duzen(tl)},0)});
}
var ACIK=[];
function aciklik(tetik,panel,o){
  o=o||{};var k={tetik:tetik,id:tetik&&tetik.id,panel:panel,kapat:o.kapat,acikMi:o.acikMi};ACIK.push(k);
  return function(){var i=ACIK.indexOf(k);if(i>=0)ACIK.splice(i,1)};
}
function kTetik(k){if(k.tetik&&k.tetik.isConnected)return k.tetik;var t=k.id&&d.getElementById(k.id);if(t)k.tetik=t;return t||null}
function kPanel(k){return typeof k.panel==='string'?sec1(k.panel):k.panel}
function kAcik(k){
  if(typeof k.acikMi==='function')return !!k.acikMi();
  var t=kTetik(k);if(t&&t.hasAttribute('aria-expanded'))return t.getAttribute('aria-expanded')==='true';
  var p=kPanel(k);return !!(p&&p.isConnected&&!p.hidden&&p.getClientRects().length);
}
/* odak anahtarı: id > data-odak-anahtar > ilk data-* (kit/ipucu işaretleri hariç) > etiket + ilk sınıf + sıra */
function anahtar(x,kok){
  if(!x||x.nodeType!==1)return null;
  if(x.id)return {s:'#'+cssKac(x.id)};
  var oa=x.getAttribute('data-odak-anahtar');if(oa!=null)return {s:'[data-odak-anahtar="'+cssKac(oa)+'"]'};
  var et=x.localName;
  var a=[].slice.call(x.attributes).filter(function(n){return n.name.indexOf('data-')===0&&!/^data-(ck-|ipucu)/.test(n.name)})[0];
  var s=a?et+'['+a.name+(a.value?'="'+cssKac(a.value)+'"':'')+']':et+(typeof x.className==='string'&&x.className.trim()?'.'+cssKac(x.className.trim().split(/\s+/)[0]):'');
  return {s:s,i:secHepsi(s,kok).indexOf(x)};
}
function anahtarBul(k,kok){if(!k)return null;var l=secHepsi(k.s,kok);var x=k.i>=0?l[k.i]:null;return gorunurMu(x)?x:(l.filter(gorunurMu)[0]||null)}
function odakYerinde(){var s=d.activeElement;return !!(s&&s!==d.body&&s!==root&&gorunurMu(s))}
function koru(kok,ciz){
  if(typeof kok==='string')kok=sec1(kok);
  var a=d.activeElement,ic=!!(kok&&a&&a!==d.body&&kok.contains(a)),k=ic?anahtar(a,kok):null;
  function geri(){
    if(!ic||odakYerinde())return;
    var h=anahtarBul(k,kok);
    if(!h)h=$$(ODAKLANIR,kok).filter(gorunurMu)[0]||null;
    if(!(h&&odakla(h)))odakVer([]);
  }
  var r=ciz();
  if(r&&typeof r.then==='function')return r.then(function(v){geri();return v},function(e){geri();throw e});
  geri();return r;
}
var ipSay=0;
function ipucu(el,metin,o){
  if(!el)return el;o=o||{};
  if(metin==null||metin===''){el.removeAttribute('data-ipucu');return el}
  metin=String(metin);el.setAttribute('data-ipucu',metin);el.removeAttribute('title');
  var al=el.getAttribute('aria-label');
  if(!al&&!el.getAttribute('aria-labelledby')&&!(el.textContent||'').trim()){el.setAttribute('aria-label',metin);return el}
  if(o.aciklama&&al!==metin){
    var id=el.getAttribute('data-ipucu-id'),sp=id&&d.getElementById(id);
    if(!sp){id='ck-ip-'+(++ipSay).toString(36);sp=d.createElement('span');sp.className='sr';sp.id=id;el.setAttribute('data-ipucu-id',id);if(el.parentNode)el.parentNode.insertBefore(sp,el.nextSibling)}
    sp.textContent=metin;
    var db=(el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(db.indexOf(id)<0){db.push(id);el.setAttribute('aria-describedby',db.join(' '))}
  }
  return el;
}
/* Faz 10: tetikleyiciye geri dönüş; tetik görünmüyorsa (kopmuş, gizli, inert) sıradaki adaya, yoksa ODAK_YEDEK'e düşer */
function geriVer(tetik,adaylar){if(tetik&&tetik.isConnected&&gorunurMu(tetik)&&odakla(tetik))return tetik;return odakVer(adaylar)}
window.ckOdak={odakVer:odakVer,geriVer:geriVer,sakin:sakin,odakKayip:odakKayip,onayDialog:onayDialog,sekmeKlavye:sekmeKlavye,aciklik:aciklik,koru:koru,ipucu:ipucu};

/* ---- Faz 7: kesik metin ve kart tablo sözleşmesi (window.ckKesik, window.ckKartTablo) ----
   ckKesik(kok)  kok içindeki kısaltılan (ellipsis/kırpılan) öğelere tam metni title olarak yazar (data-ck-kes-title ile işaretli,
                 yazarın kendi title'ı ezilmez; data-ipucu taşıyanlar atlanır). Boyut değişince ResizeObserver yeniden ölçer.
                 Kesik öğe sayısını döner.
   ckKartTablo(t,{ana,eylem})  ≤560 kart görünümü: ck-tablo + ck-tablo--kart, td'lere thead th metninden data-etiket (varsa ezmez),
                 ana/eylem sütun dizinine ck-tablo__ana/__eylem (eylem negatifse sondan). tbody değişince yeniden uygular. */
var KES_SEC='.ck-kes,[data-ck-kes],.st-hesap-ad,.st-menu-ad,.st-link-ad,.st-sekme span,.st-acilir>summary .st-ozet,.kr-meta,.kr-sec-ad,.kr-yukle-dosya,.kr-no,.kr-stok-ad,.st-brif-konu,.kr-gorsel-kunye,.kr-degis-kmet,.kr-degis-q';
var kesGozlenen=typeof WeakSet==='function'?new WeakSet():null;
var kesRO=typeof ResizeObserver==='function'?new ResizeObserver(function(g){g.forEach(function(x){kesOlc(x.target)})}):null;
function kesOlc(el){
  var bizim=el.hasAttribute('data-ck-kes-title');
  if(el.closest('[data-ipucu]')||!el.getClientRects().length||el.clientWidth<4){if(bizim){el.removeAttribute('title');el.removeAttribute('data-ck-kes-title')}return false}
  var cs=getComputedStyle(el),kirp=cs.textOverflow==='ellipsis'||cs.overflowX!=='visible'||cs.overflowY!=='visible';
  var kesik=kirp&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1);
  if(kesik){
    if(el.hasAttribute('title')&&!bizim)return true; /* yazarın title'ı kalır */
    var m=(el.textContent||'').replace(/\s+/g,' ').trim();
    if(m){if(el.getAttribute('title')!==m)el.setAttribute('title',m);el.setAttribute('data-ck-kes-title','')}
    return true;
  }
  if(bizim){el.removeAttribute('title');el.removeAttribute('data-ck-kes-title')}
  return false;
}
function ckKesik(kok){
  kok=kok||d;var n=0,l=[];
  if(kok.nodeType===1&&kok.matches(KES_SEC))l.push(kok);
  l=l.concat($$(KES_SEC,kok));
  l.forEach(function(el){
    if(kesOlc(el))n++;
    if(kesRO&&kesGozlenen&&!kesGozlenen.has(el)){kesGozlenen.add(el);kesRO.observe(el)}
  });
  return n;
}
window.ckKesik=ckKesik;
var kesBekle=0;
function kesPlanla(){
  if(kesBekle)return;kesBekle=1;
  var f=function(){kesBekle=0;ckKesik(d)};
  if(window.requestIdleCallback)requestIdleCallback(f,{timeout:800});else setTimeout(f,200);
}
if(typeof MutationObserver==='function'&&d.body)new MutationObserver(function(k){
  for(var i=0;i<k.length;i++){var h=k[i].target;if(h&&h.nodeType===1&&h.hasAttribute&&h.hasAttribute('data-ck-kes-title'))continue;kesPlanla();return}
}).observe(d.body,{childList:true,subtree:true,characterData:true});
if(window.requestIdleCallback)requestIdleCallback(function(){ckKesik(d)},{timeout:1500});else setTimeout(function(){ckKesik(d)},300);

var kartAyar=typeof WeakMap==='function'?new WeakMap():null;
function kartUygula(t){
  var o=(kartAyar&&kartAyar.get(t))||{},bas=[];
  t.classList.add('ck-tablo');t.classList.add('ck-tablo--kart');
  var tr=t.tHead&&t.tHead.rows[t.tHead.rows.length-1];
  if(tr)Array.prototype.forEach.call(tr.cells,function(th){
    var m=(th.textContent||'').replace(/\s+/g,' ').trim(),c=Math.max(1,th.colSpan||1);
    for(var i=0;i<c;i++)bas.push(m);
  });
  Array.prototype.forEach.call(t.tBodies,function(tb){
    Array.prototype.forEach.call(tb.rows,function(r){
      var h=r.cells,n=h.length,ana=o.ana,ey=o.eylem;
      if(typeof ey==='number'&&ey<0)ey=n+ey;
      var x=0;
      for(var i=0;i<n;i++){
        var td=h[i];
        if(bas[x]&&!td.hasAttribute('data-etiket'))td.setAttribute('data-etiket',bas[x]);
        if(i===ana)td.classList.add('ck-tablo__ana');
        if(i===ey)td.classList.add('ck-tablo__eylem');
        x+=Math.max(1,td.colSpan||1);
      }
    });
  });
}
function ckKartTablo(t,o){
  if(!t||t.tagName!=='TABLE')return t;
  var ilk=kartAyar?!kartAyar.has(t):!t.hasAttribute('data-ck-kart');
  if(kartAyar)kartAyar.set(t,o||kartAyar.get(t)||{});
  kartUygula(t);
  if(ilk){
    t.setAttribute('data-ck-kart','');
    if(typeof MutationObserver==='function'){
      var bekle=0;
      new MutationObserver(function(){if(bekle)return;bekle=1;Promise.resolve().then(function(){bekle=0;kartUygula(t)})}).observe(t,{childList:true,subtree:true});
    }
  }
  return t;
}
window.ckKartTablo=ckKartTablo;

/* ---- Faz 7: ≤560 hesap menüsü başlığın alt kenarına sabitlenir; --st-ust-alt açılış ve kaydırmada güncellenir ---- */
function ustAltYaz(){var u=$('.st-ust');if(u)root.style.setProperty('--st-ust-alt',Math.max(0,Math.round(u.getBoundingClientRect().bottom))+'px')}
d.addEventListener('click',ustAltYaz,true);
var ustAltBekle=0;
window.addEventListener('scroll',function(){
  if(ustAltBekle)return;var m=$('#hesap-menu');if(!m||m.hidden)return;
  ustAltBekle=1;requestAnimationFrame(function(){ustAltBekle=0;ustAltYaz()});
},{passive:true});

/* Esc zinciri koordinatörü */
var FARE=window.matchMedia?matchMedia('(hover:hover)'):{matches:false};
function ipucuAcik(x){try{var c=getComputedStyle(x,'::after');return !!c.content&&c.content!=='none'&&c.content!=='normal'&&c.display!=='none'&&c.visibility!=='hidden'&&parseFloat(c.opacity)>0}catch(e){return false}}
window.addEventListener('keydown',function(e){
  if((e.key!=='Escape'&&e.key!=='Esc')||e.defaultPrevented||e.isComposing)return;
  var a=d.activeElement;if(a===d.body||a===root)a=null;
  if(a&&a.closest('.ck-ipucu-kap:not([data-gizle])'))return; /* kitin ipucu kutusu: kit gizler */
  /* 1) görünür ipucu (odakta ya da fare üstünde): Esc yalnız onu gizler (WCAG 1.4.13) */
  var ad=[];if(a&&a.matches('[data-ipucu]:not([data-ipucu-kapali])'))ad.push(a);
  if(FARE.matches)ad=ad.concat(secHepsi('[data-ipucu]:hover:not([data-ipucu-kapali])').reverse());
  var g=ad.filter(function(x){return !x.classList.contains('ck-yan__oge')&&ipucuAcik(x)})[0];
  if(g){
    g.setAttribute('data-ipucu-kapali','');
    var ac=function(){g.removeAttribute('data-ipucu-kapali');g.removeEventListener('mouseleave',ac);g.removeEventListener('blur',ac)};
    g.addEventListener('mouseleave',ac);g.addEventListener('blur',ac);
    e.preventDefault();e.stopPropagation();return;
  }
  /* 2) açık <dialog>: Esc onundur (yerel cancel) */
  if((a&&a.closest('dialog[open]'))||d.querySelector('dialog[open]'))return;
  /* 3) kayıtlı açıklık: son kaydedilen açık olan kapanır, odak tetiğe (yeniden çizildiyse id ile bulunur) */
  for(var i=ACIK.length-1;i>=0;i--){
    var k=ACIK[i];if(!kAcik(k))continue;
    var t=kTetik(k),p=kPanel(k),icte=!!(a&&((p&&p.contains&&p.contains(a))||a===t));
    /* odak açıklığın dışındaki bir yazma alanındaysa Esc alanındır: uzaktaki açıklık kapanmaz */
    if(!icte&&a&&a.matches('textarea,select,[contenteditable]:not([contenteditable="false"]),input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio])'))break;
    e.preventDefault();e.stopPropagation();
    try{if(typeof k.kapat==='function')k.kapat()}catch(x){}
    if(icte||odakKayip()){if(!(t&&gorunurMu(t)&&odakla(t)))odakVer([])}
    return;
  }
  /* 4) kalıcı bildirim (hata ya da eylemli): kit kapatır; çekmece aynı basışta kapanmasın */
  if(sec1('.ck-toast-bolge .ck-toast--hata:not([data-cikis]),.ck-toast-bolge .ck-toast:not([data-cikis]) .ck-toast__eylem'))e.preventDefault();
  /* 5) çekmece: panel.js kendi dinleyicisinde */
},true);

/* Yenileme sonrası odak: [data-odak-yenile] ya da bildirimdeki eylem ("Tekrar dene") yeniden çizimi tetikleyince odak body'ye
   düşmesin. Tıklanan düğmenin (bildirimde: bildirimden önce odaktaki öğenin) anahtarı saklanır; 15 sn içinde odak kaybolursa
   aynı anahtarlı ve aynı türden (ilk sınıf) öğeye, yoksa h1/main yedeğine preventScroll ile döner. */
var yenileOdak=null,sonOdak=null;
d.addEventListener('focusin',function(e){var t=e.target;if(t&&t.nodeType===1&&!t.closest('.ck-toast-bolge'))sonOdak=t},true);
d.addEventListener('click',function(e){
  var b=e.target&&e.target.closest&&e.target.closest('button,a[href],[role="button"]');
  if(!b){yenileOdak=null;return}
  var o=null;
  if(b.classList.contains('ck-toast__eylem'))o=sonOdak&&sonOdak.isConnected?sonOdak:null;
  else if(b.hasAttribute('data-odak-yenile'))o=b;
  else{yenileOdak=null;return}
  yenileOdak={k:o?anahtar(o,d):null,c:o&&typeof o.className==='string'?o.className:'',t:Date.now()};
},true);
if(window.MutationObserver&&d.body)new MutationObserver(function(){
  var p=yenileOdak;if(!p)return;
  if(Date.now()-p.t>15000){yenileOdak=null;return}
  var a=d.activeElement,bos=!odakYerinde(),bizde=!bos&&(a===p.odak||(p.yedek&&yedekteMi(a)));
  if(!bos&&!bizde){if(p.odak)yenileOdak=null;return}
  if(bizde&&p.tam)return;
  var tur=function(c){return String(c||'').trim().split(/\s+/)[0]};
  var l=p.k?secHepsi(p.k.s).filter(function(x){return gorunurMu(x)&&tur(x.className)===tur(p.c)}):[];
  var tam=l.filter(function(x){return x.className===p.c})[0],h=tam||(bizde&&!p.yedek?null:l[0]);
  if(h){if(odakla(h)){p.odak=h;p.yedek=false;p.tam=!!tam}return}
  if(!bos)return;
  var y=odakVer([]);if(y){p.odak=y;p.yedek=true}
}).observe(d.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});

/* ---- oturum deposu (smc-hesap.js ile aynı anahtar ve kural) ---- */
function depo(k){try{return k==='l'?window.localStorage:window.sessionStorage}catch(e){return null}}
function tokenAl(){var r=null;['s','l'].some(function(k){try{var s=depo(k),v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(e){}return false});return r}
function tokenSil(){['s','l'].forEach(function(k){try{var s=depo(k);if(s)s.removeItem('smc-oturum')}catch(e){}})}
/* D: çıkışta ve oturum bitince kullanıcıya ait yerel kayıtlar da silinir (smc-hesap.js yerelTemizle ile aynı liste; ikisi
   birlikte değişir). Tema, dil, çerez, ray, anonim kimlik ve sohbet kutusu kayıtları kalır.
   ek3: kabuk ipucu (smc-kabuk-ipucu, aşağıda) da listede: çıkışta ve hesap değişiminde (sahipBak) önceki kullanıcının ray/uyarı izi kalmaz */
var YEREL_ON=['studyo-son-','studyo-bekleyen-','studyo-medya-','smc-gorsel-'],YEREL_TAM=['smc-ses-secim','smc-ses-v1','smc-kurgu-video','smc-kurgu-gorsel','smc-konu','studyo-konu','studyo-kanca','smc-yerel-sahip','smc-kabuk-ipucu','studyo-li-donus','smc-benzer','smc-aivideo','smc-kutuphane','smc-editor','smc-viralpro','smc-avpt','smc-rehber'];
function yerelTemizle(){['l','s'].forEach(function(k){try{var s=depo(k);if(!s)return;var sil=[];
  for(var i=0;i<s.length;i++){var a=s.key(i);if(typeof a==='string'&&(YEREL_TAM.indexOf(a)>=0||YEREL_ON.some(function(o){return a.indexOf(o)===0})))sil.push(a)}
  sil.forEach(function(a){try{s.removeItem(a)}catch(e){}})}catch(e){}});
  /* LinkedIn medya ekleri (studyo-linkedin.js / studyo-kurgu.js): dosyalar IndexedDB 'smc-ek' içinde durur */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-ek')}catch(e){}
  /* AI Video taslakları (aivideo.js): IndexedDB 'smc-aivideo-taslak'; açık bağlantı onversionchange ile kapanır */
  try{if(window.indexedDB)window.indexedDB.deleteDatabase('smc-aivideo-taslak')}catch(e){}}
window.smcYerelTemizle=yerelTemizle; /* studyo-kabuk.js oturum bitince çağırır */
/* sahip etiketi (smc-hesap.js sahipBak ile aynı): başka hesabın etiketi varsa önce temizlik, etiket yoksa misafir işi kalır */
var SAHIP='smc-yerel-sahip',BILINEN=null;
function sahipBak(u){if(!u||u.id==null)return;var id=String(u.id);BILINEN=id;try{var s=depo('l');if(!s)return;s.setItem('smc-hesap-var','1');var e=s.getItem(SAHIP);if(e===id)return;if(e)yerelTemizle();s.setItem(SAHIP,id)}catch(e){}}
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
/* kaux8 (HI-1b): giris-kapisi.js'in <head>'de başlattığı söz (window.smcOnIstek[k]); tek kullanımlık, smc-hesap.js onAl ile aynı kural:
   alınca anahtar, ikisi de alınınca nesne silinir; belirteç tutmazsa söz iptal edilir, istek bugünkü gibi buradan atılır */
function onAl(k,tok,govde){var o=window.smcOnIstek,s=o&&o[k];if(!o||typeof o!=='object')return null;
  try{delete o[k]}catch(e){o[k]=undefined}if(!o.me&&!o.quota){try{delete window.smcOnIstek}catch(e){window.smcOnIstek=undefined}}
  if(!s||!s.p||typeof s.ayni!=='function')return null;if(!s.ayni(tok,govde)){try{s.iptal()}catch(e){}return null}return s}
/* on: onAl sözü (yalnız studyoBasla); varsa fetch atılmaz, yanıt işleme ve 12 sn sınırı aynı (süre dolunca sözün isteği de iptal edilir) */
function istek(yol,yontem,on){
  var tok=tokenAl(),h={'Accept':'application/json'},o={method:yontem||'GET',headers:h,credentials:'omit',cache:'no-store',mode:'cors'},z=null;
  if(tok)h.Authorization='Bearer '+tok;
  if(yontem==='POST'){h['Content-Type']='application/json';o.body='{}'}
  if(typeof AbortController==='function'){var ac=new AbortController();o.signal=ac.signal;z=setTimeout(function(){ac.abort();if(on)on.iptal()},12000)}
  return (on?on.p:fetch(API+yol,o)).then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(e){j={}}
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
    if(v&&odak!==false){var o=ogeler();if(o.length)sakin(o[odak==='son'?o.length-1:0])}
  }
  b.addEventListener('click',function(){ac(m.hidden)});
  b.addEventListener('keydown',function(e){
    if(e.key==='ArrowDown'){e.preventDefault();ac(true)}
    else if(e.key==='ArrowUp'){e.preventDefault();ac(true,'son')}
  });
  d.addEventListener('click',function(e){if(!m.hidden&&!m.contains(e.target)&&!b.contains(e.target))ac(false,false)});
  aciklik(b,m,{kapat:function(){ac(false,false)},acikMi:function(){return !m.hidden}}); /* Esc: zincir koordinatörü kapatır, odak düğmeye */
  m.addEventListener('keydown',function(e){
    if(e.defaultPrevented)return; /* tema seçici (radiogroup) okları kendisi işler */
    var o=ogeler(),i=o.indexOf(d.activeElement);if(!o.length)return;
    if(e.key==='ArrowDown'){e.preventDefault();sakin(o[(i+1)%o.length])}
    else if(e.key==='ArrowUp'){e.preventDefault();sakin(o[(i-1+o.length)%o.length])}
    else if(e.key==='Home'){e.preventDefault();sakin(o[0])}
    else if(e.key==='End'){e.preventDefault();sakin(o[o.length-1])}
  });
  /* odak menü ve düğme dışına çıkınca (Tab/Shift+Tab) kapanır */
  m.addEventListener('focusout',function(e){var h=e.relatedTarget;if(h&&!m.contains(h)&&h!==b)ac(false,false)});
  m.addEventListener('click',function(e){if(e.target.closest('a,button')&&!e.target.closest('[role="radiogroup"]'))setTimeout(function(){ac(false,false)},0)});
}
/* kaux6 (UX-7): Teklif al ([data-teklif]) tek dinleyici, her sayfada aynı kural. Sayfada #teklif diyaloğu varsa (Stüdyo) studyo-kabuk.js'in
   açıcısı (window.smcTeklif: ölçüm + diyalog) çağrılır. Diyalog yoksa (hesap sayfaları, Planlar, Yayın kuyruğu, SEO) bağlantı yeni sekmede
   açılır: target=_blank rel=noopener, sonda ↗ (aria-hidden) ve ekran okuyucuya yeni sekme notu. Dış adres değişmez.
   Diyalog var ama açıcı henüz yoksa (kabuk yüklenmedi) bağlantı o tıklamada yeni sekmede açılır (window.open, noopener) ve kalıcı ↗ almaz;
   kabuk gelince aynı bağlantı diyaloğu açar. Menüden yeni sekmeye gidince menü kapanır, odak hesap düğmesine döner (BODY'de kalmaz). */
function yeniSekme(a){
  if(!a||a.tagName!=='A'||!a.getAttribute('href')||a.getAttribute('target')==='_blank')return;
  a.setAttribute('target','_blank');a.setAttribute('rel','noopener');
  var o=d.createElement('span'),s=d.createElement('span');o.className='st-dis';o.setAttribute('aria-hidden','true');o.textContent='↗';
  s.className='sr';s.textContent=T(' (yeni sekmede açılır)',' (opens in a new tab)');a.appendChild(o);a.appendChild(s);
}
function teklifKur(){
  if(!$('#teklif'))$$('a[data-teklif]').forEach(yeniSekme);
  d.addEventListener('click',function(e){
    var b=e.target&&e.target.nodeType===1&&e.target.closest?e.target.closest('[data-teklif]'):null;if(!b||e.defaultPrevented)return;
    var f=window.smcTeklif;
    if($('#teklif')){
      if(typeof f==='function'){e.preventDefault();f(b.getAttribute('data-teklif'),b);return}
      if(b.tagName==='A'&&b.getAttribute('href')&&b.getAttribute('target')!=='_blank'){e.preventDefault();window.open(b.getAttribute('href'),'_blank','noopener')}
    }else yeniSekme(b);
    var hd=$('#hesap-dugme'),hm=$('#hesap-menu');
    if(hd&&hm&&hm.contains(b))setTimeout(function(){hd.focus({preventScroll:true})},0); /* menü kapandıktan sonra (menuKur tık → setTimeout) */
  });
}
/* kaux6 (UX-13, STD 4.3): hesap düğmesinde ilk ad: name'in ilk sözcüğü, yoksa e-postanın yerel kısmı (textContent; 16ch kırpma ve
   ≤560 gizleme studyo.css'te). Kullanıcı yoksa (misafir) HTML'deki ad. Erişilebilir ad görünen adı içerir: tam ad, yoksa aynı yerel kısım.
   Tek yer: Stüdyo/Planlar durum ve hesap sayfalarında smc-hesap.js oturumKur'un verdiği kullanıcı, ikisi de menuUye üzerinden. */
function hesapAd(u){
  var b=$('#hesap-dugme'),s=b&&$('.st-hesap-ad',b);if(!b)return '';
  var isim=u?String(u.name||'').trim():'',ad=isim.split(/\s+/)[0]||'';
  if(u&&!ad){var e=String(u.email||'').trim(),i=e.indexOf('@');ad=i>0?e.slice(0,i):''}
  if(s)s.textContent=ad||T('Hesap','Account');
  b.setAttribute('aria-label',u&&(isim||ad)?T('Hesap menüsü: ','Account menu: ')+(isim||ad):T('Hesap menüsü','Account menu'));
  return ad;
}
window.smcHesapAd=hesapAd;

/* ---- Stüdyo/Planlar: misafir ↔ üye ---- */
var ust=$('.st-ust[data-hesap]');
var kart=$('#uy-kart');
function durum(s,u){
  if(kart)kart.hidden=s==='uye';
  if(!ust)return;ust.setAttribute('data-hesap',s);
  var av=$('#hesap-dugme .st-av'),mav=$('#hesap-menu .st-menu-av'),mad=$('#hesap-menu .st-menu-ad'),kim=$('#hesap-kim');
  var isim=u?String(u.name||'').trim():'';
  if(s!=='uye'||!u){hesapAd(null);return} /* üye: adı menuUye yazar */
  var ad=String(u.name||u.email||'').trim(),ilk=ad?Array.from(ad)[0].toLocaleUpperCase(EN?'en':'tr'):'';
  if(av&&ilk){av.textContent=ilk;av.classList.add('st-av-harf')}
  if(mav&&ilk)mav.textContent=ilk;
  if(mad)mad.textContent=u.email?isim:'';
  if(kim){kim.textContent=String(u.email||u.name||'');kim.hidden=!kim.textContent}
  menuUye(u);
  dogrulaUyari(u);
  /* fyux9: doğrulanmış üyeyi sayfaya ver (hesap sayfalarındaki smc-hesap.js sözleşmesinin aynısı; ek istek yok). Planlar'da
     fiyat-plan.js okur. Bu sayfalarda smc-hesap.js yüklenmez, aşağıdaki hesap sayfası dinleyicisi (!ust) kurulmaz: çift iş yok. */
  window.smcUye=u;try{d.dispatchEvent(new CustomEvent('smc-uye',{detail:u}))}catch(e){}
}
/* A13 + T6 + S4: /auth/me admin:true → menüde Teklif al'ın ardına Yönetim (sayfa yalnız TR), sonra plan satırı. Rayda
   Yönetim yok; tek yer menü ve tek kod burası (stüdyo/Planlar: durum; hesap sayfaları: smc-uye olayı). Çift eklenmez. */
function menuUye(u){
  var m=$('#hesap-menu');hesapAd(u);
  if(u.admin===true&&m&&!$('#hesap-admin')){var g=$('a[data-teklif="top"]',m)||$('a[href$="/fiyatlar"],a[href$="/pricing"]',m),y=d.createElement('a');
    y.href='/hesap/admin';y.id='hesap-admin';y.setAttribute('data-m','uye');y.textContent=T('Yönetim','Admin');m.insertBefore(y,g?g.nextSibling:$('.st-menu-tema,hr',m));
    if(/\/hesap\/admin(\.html)?$/.test(location.pathname))y.setAttribute('aria-current','page')}
  planBas(u);
}
/* /auth/me email_verified:false (yalnız smc) → içeriğin başında kalıcı uyarı; yeniden gönderme Ayarlar'da.
   Alan yoksa (eski sunucu, doğrulama alanı yok) uyarı çıkmaz. Ücretli uç bu hesaba 403 email_unverified döner.
   kaux4 (VE-1): tazelemede (bfcache dönüşü, sekme dönüşü) email_verified:true gelirse uyarı kalkar; odak içindeyse sayfa başlığına geçer.
   kaux7 (OZ-1.2): bağlantı doğrudan Ayarlar'daki doğrulama kutusuna gider (#a-dogrula; smc-hesap.js dogrulaOdak odağı kutuya verir). Metin aynı */
function dogrulaUyari(u){
  var ic=$('main#icerik'),x=ic&&$('.st-dogrula',ic);if(!ic)return;
  if(x){if(u.email_verified===true){var a=d.activeElement,od=!!(a&&x.contains(a));x.parentNode.removeChild(x);if(od)odakVer([])}return}
  if(u.email_verified!==false)return;
  var n=d.createElement('p'),a=d.createElement('a');n.className='not not-uyari st-dogrula';n.setAttribute('role','status');
  n.appendChild(d.createTextNode(T('E-posta adresin henüz doğrulanmadı; içerik üretmeden önce e-postandaki bağlantıya tıkla. ','Your email isn’t verified yet; click the link in your email before creating content. ')));
  a.href=EN?'/en/hesap/settings#a-dogrula':'/hesap/ayarlar#a-dogrula';a.textContent=T('Ayarlar sayfasına git','Go to Settings');n.appendChild(a);
  ic.insertBefore(n,ic.firstChild);
}
/* kabukek1 (CLS): kabuk ipucu (localStorage smc-kabuk-ipucu = {f: oturum anahtarının izi, r: "av ku ed", d/n: {"yol|genişlik": px}}).
   theme.js ilk boyamadan önce okur: rayda açık bağlantıları açar, doğrulama uyarısının (d) ve Üret'in altındaki notun (n, studyo-kabuk.js
   #st-dogrula-not) yerini ayırır (studyo.css html[data-on-dogrula], html[data-on-dogrula-not]).
   Yalnız bayrak ve px tutulur (kişisel veri yok); iz başka oturumda tutmaz, çıkışta anahtar silinince theme.js hiçbir şey yapmaz.
   Uyarı çizilince bu sayfa + genişlik için yüksekliği yazılır (en çok IPUCU_N kayıt); adres doğrulanınca (ya da alan yoksa) kayıtlar ve yer kalkar.
   Değişiklik yoksa depoya yazılmaz. f false dönerse yazım yok. */
var IPUCU='smc-kabuk-ipucu',IPUCU_N=12;
function iz(x){var h=0;for(var i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return (h>>>0).toString(36)}
function ipucuYaz(f){var t=tokenAl(),s=depo('l'),y=null;if(!t||!s)return;
  try{y=JSON.parse(s.getItem(IPUCU)||'null')}catch(e){y=null}
  if(!y||typeof y!=='object'||y.f!==iz(t))y={f:iz(t),r:''};if(!y.d||typeof y.d!=='object')y.d={};
  if(f(y)===false)return;try{s.setItem(IPUCU,JSON.stringify(y))}catch(e){}}
function yerYaz(n,a){var h=Math.round(n.getBoundingClientRect().height*100)/100,k=location.pathname+'|'+window.innerWidth;a=a||'d';if(!(h>0))return;
  ipucuYaz(function(y){var m=y[a]&&typeof y[a]==='object'?y[a]:(y[a]={});if(m[k]===h)return false;delete m[k];var l=Object.keys(m);while(l.length>=IPUCU_N)delete m[l.shift()];m[k]=h})}
/* yerBirak: yalnız bu sayfada ayrılan yeri kaldırır (kayda dokunmaz). kabukek1 inceleme 1: uyarının gelmeyeceği her yolda da çağrılır
   (Stüdyo meIsle misafir dalları 401 / 403 origin / 404 / 503 ve ağ/5xx hatası; hesap sayfalarında smc-hesap.js kutuyu kullanıcısız açınca):
   boş şerit kalmaz. ipucuSil: 401'de (oturum bitti) kayıt da silinir */
/* ek3: üçüncü kayıt a = Ayarlar'daki doğrulama kutusu (#a-dogrula, hesap-ayar.js çizer) → html[data-on-a-dogrula] (smc-hesap.css). yerBirak(l):
   l verilmezse üçü de bırakılır */
var YER={d:'data-on-dogrula',n:'data-on-dogrula-not',a:'data-on-a-dogrula'};
function yerBirak(l){(l||['d','n','a']).forEach(function(k){var a=YER[k];if(root.hasAttribute(a)){root.removeAttribute(a);root.style.removeProperty('--'+a.slice(5))}})}
function ipucuSil(){try{var s=depo('l');if(s)s.removeItem(IPUCU)}catch(e){}}
/* ek3 inceleme 2: yerSil(a) a verilirse (doğrulanmış ve bekleyen adres yok: kutu çizilmeyecek, kesin bilinen durum) 'a' kaydı ve yeri de
   kalkar; Stüdyo'da doğrulayıp Ayarlar'a dönen üyede yer ayrılıp çökmez. Bekleyen adreste (a verilmez) 'a'ya dokunulmaz, karar kutuyu çizenin */
function yerSil(a){yerBirak(a?['d','n','a']:['d','n']);
  ipucuYaz(function(y){var ya=!!(a&&y.a&&typeof y.a==='object'&&Object.keys(y.a).length);if(!Object.keys(y.d).length&&!(y.n&&Object.keys(y.n).length)&&!ya)return false;y.d={};y.n={};if(ya)y.a={}})}
/* ek3: Ayarlar doğrulama kutusu. hesap-ayar.js dogrulaCiz kutuyu her çizişinde çağırır: görünürse bu sayfa + genişlik için yüksekliği yazılır;
   gizliyse (doğrulanmış, bekleyen adres yok) 'a' kayıtları ve ayrılan yer kalkar. Bekleyen adreste e-posta doğrulanmış olsa da kutu görünür.
   ek3 inceleme 3: kutu yoksa (k null: smc-hesap.js hesap-ayar.js modülünü yükleyemedi) yalnız bu sayfada ayrılan yer bırakılır, kayıt kalır */
window.smcAyarYer=function(k){if(!k||!k.nodeType){yerBirak(['a']);return}if(!k.hidden){yerYaz(k,'a');return}yerBirak(['a']);
  ipucuYaz(function(y){if(!y.a||typeof y.a!=='object'||!Object.keys(y.a).length)return false;y.a={}})};
/* doğrulama: üye her geldiğinde ('smc-uye'; Stüdyo'da durum() uyarıyı olaydan önce çizer, hesap sayfalarında uyeOl bu dinleyiciden önce
   kurulur) ölçülür ya da (doğrulanmış / alan yok) ipucu ve ayrılan yer kalkar. studyo-kabuk.js notu aynı olayın kendi dinleyicisinde çizer
   (sıra betik yüklenişine bağlı): not, olay bittikten sonra (zamanlayıcı 0) ölçülür */
function ipucuDogrula(u){if(!u||typeof u!=='object')return;if(u.email_verified!==false){yerSil(!(typeof u.pending_email==='string'&&u.pending_email));return}
  var ic=$('main#icerik'),x=ic&&$('.st-dogrula',ic);if(x)yerYaz(x,'d');
  setTimeout(function(){var dn=$('#st-dogrula-not'),s=window.smcUye;if(dn&&!dn.hidden&&dn.getClientRects().length&&!(s&&s.email_verified!==false))yerYaz(dn,'n')},0)}
/* ray bağlantıları: hak-cip.js /gen/quota yanıtını uyguladıktan sonra yayar; hata (acik null) son bilineni değiştirmez.
   kabukek1 inceleme 2: yalnız açık olan yazılır. Kilitli (Pro rozetli) bağlantıyı theme.js önceden açmaz: rozetsiz, "· Pro'da var" adı
   olmadan açık gibi görünmesin. Aynı sekmede hak-cip.js sessionStorage 'k' ile rozetli açar; yeni sekmede yanıtla gelir (kabukek1 öncesi gibi) */
[['aivideo','av'],['kutuphane','ku'],['editor','ed']].forEach(function(o){d.addEventListener('smc:'+o[0],function(e){var x=e&&e.detail;if(!x||(x.acik!==true&&x.acik!==false))return;
  var on=x.acik===true;ipucuYaz(function(y){var l=String(y.r||'').split(' ').filter(function(k){return k&&k!==o[1]});if(on)l.push(o[1]);l=l.join(' ');if(l===y.r)return false;y.r=l})})});
/* plan tek yerde: hesap menüsünün başında e-postanın altında (Faz 3; ray kartı artık plan göstermez). Hesap kabuğunda da
   bu yazar (S4: smc-hesap.js'teki ikinci biçim kalktı); .smc-plan her çağrıda yenilenir. */
var PLAN_AD={demo:'Demo',basic:'Basic',pro:'Pro',enterprise:'Enterprise'};
function planBas(u){
  var kim=$('#hesap-menu .st-menu-kim'),p=u&&u.plan;
  $$('#hesap-menu .smc-plan').forEach(function(x){x.parentNode.removeChild(x)});
  if(!kim||!p||typeof p!=='string')return;
  var m=(PLAN_AD[p]||p)+' plan';
  /* 23.12 yönetici hesabı: kullanıcı sınırı yok; "Deneme bitti" yazılmaz */
  if(u.yonetici===true)m+=' · '+T('Sınırsız · yönetici','Unlimited · admin');
  else if(p==='demo'){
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
    /* not TR yazılır; giriş sayfasında smc-hesap.js dile göre çevirir. kaux2 (GÜV-1): replace, çıkış yapılan sayfa geçmişte kalmaz
       (geri tuşu ona dönmez; daha önceki sayfalar için aşağıdaki pageshow dinleyicisi) */
    var git=function(){tokenSil();yerelTemizle();try{sessionStorage.setItem('smc-hesap-not',JSON.stringify(['Çıkış yaptın.','ok',null]))}catch(e){}location.replace(GIRIS+(ORNEK?'#ornek':''))};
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
  if(!API||!tokenAl()){yerBirak();durum('misafir');uyelikYokla();return}
  durum('uye');
  /* kaux8 (HI-1b): giris-kapisi.js /auth/me'yi <head>'de başlattıysa o söz alınır (tek kullanımlık); bfcache dönüşü ve online toparlanması
     (meTazele) hep yeni istek atar */
  istek('/auth/me',undefined,onAl('me',tokenAl())).then(meIsle);
}
/* /auth/me yanıtı (açılışta ve kaux2 bfcache dönüşünde aynı eşleme; dönüşte önce donusMe kimliğe bakar) */
function meIsle(j){
  if(j._s===200&&j.user&&typeof j.user==='object'){sahipBak(j.user);durum('uye',j.user);return}
  if(j._s===401){tokenSil();yerelTemizle();yerBirak();ipucuSil();
    /* A15: kapılı stüdyo sayfasında süresi dolmuş oturum → girişe, ?r= ile geri. dalga3d: adresteki taslak kimliği de taşınır (giris-kapisi.js ile aynı kural) */
    if(document.querySelector('script[src^="/assets/giris-kapisi.js"]')){var en=/^\/en(\/|$)/.test(location.pathname);
      /* kaux3 (HR-2, HR-6, UX-3a): giriş sayfası hesap sayfalarındaki oturumBitti (smc-hesap.js) ile aynı notu gösterir; metin TR yazılır,
         giriş sayfasında smc-hesap.js dile göre çevirir (çıkış notu gibi) */
      try{sessionStorage.setItem('smc-hesap-not',JSON.stringify(['Oturumun sona erdi. Yeniden giriş yap.','uyari',null]))}catch(e){}
      var don=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/');
      try{var tq=new URLSearchParams(location.search),tk=(tq.get('taslak')||tq.get('draft')||'').trim();if(/^[1-9]\d{0,14}$/.test(tk))don+='?taslak='+tk}catch(e){}
      /* rehber1: Kullanım rehberinde seçili konu da taşınır (giris-kapisi.js ile aynı kural) */
      if(/^(\/rehber|\/en\/guide)#[a-z-]{2,20}$/.test(don+location.hash))don+=location.hash;
      location.replace((en?'/en/hesap/login':'/hesap/giris')+'?r='+encodeURIComponent(don));return}
    durum('misafir');uyelikYaz('acik');return}
  if((j._s===403&&j.error==='origin')||j._s===404||(j._s===503&&j.error==='not_ready')){yerBirak();durum('misafir');uyelikYaz('kapali');return}
  /* ağ ya da beklenmeyen hata: üye görünümü kalır, avatar genel ikon. kaux3 (HI-4): bağlantı gelince (online) bir kez yeniden sorulur.
     kabukek1 inceleme 1: uyarı gelmeyeceği için ayrılan yer bırakılır (toparlanınca uyarı yeniden çizilir) */
  yerBirak();meHata=true;
}
/* kaux2 (GÜV-1, YENİ-1, VE-1): geri/ileri tuşuyla bfcache'ten dönen sayfa. Tek dinleyici burada (Stüdyo, Planlar ve menülü hesap sayfaları).
   Belirteç yoksa ya da cihazın sahip etiketi (smc-yerel-sahip) bu sayfanın bellekteki kimliğinden farklıysa (Stüdyo: BILINEN; hesap
   sayfaları: smc-hesap.js'in verdiği smcUye.id, yani SAHIP_ID ile aynı kural) sayfa baştan yüklenir: giris-kapisi.js girişe gönderir ya da
   yeni kullanıcının sayfası açılır. Kimlik bilinmiyorsa (yanıt gelmemişti) karşılaştırma yapılamaz, yine baştan yüklenir. Önce gövde
   gizlenir: yükleme bir onay kutusuyla beklese de önceki kullanıcının verisi ekranda kalmaz.
   Aynı kullanıcıysa tazeleme: /auth/me bir kez (Stüdyo/Planlar meIsle → durum; hesap sayfaları smc-hesap.js smcOturumTazele → oturumKur)
   ve hap için bir /gen/quota (smcHak.tazele; Stüdyo'da studyo-kabuk.js sorar). Misafir açılmış ve hâlâ belirteçsiz sayfa olduğu gibi kalır.
   kaux2 inceleme #3: belirteç sayfa yüklenirken saklanır. Dönüşte belirteç aynıysa (aynı oturum, yani aynı kullanıcı; sekmeye özel oturumda
   başka sekmedeki giriş etiketi değiştirmiş olabilir) yalnız tazelenir, sahip karşılaştırması belirteç değiştiyse yapılır. Dönüşte sahipBak
   çağrılmaz: yerel kayıtlar geri tuşunda silinmez, etiket bir sonraki açılışta eskisi gibi denetlenir. Sunucunun kimliği yine karşılaştırılır. */
var YUK_TOK=tokenAl();
function kimlik(){var u=window.smcUye;return BILINEN||(u&&typeof u==='object'&&u.id!=null?String(u.id):null)}
function sahipOku(){try{var l=depo('l');return l?l.getItem(SAHIP):null}catch(e){return null}}
function yenidenYukle(){try{if(d.body)d.body.hidden=true}catch(e){}location.reload()}
/* kaux4: aynı denetim ve tazeleme sekme dönüşünde de (aşağıdaki visibilitychange) çalışır. bfcache dönüşünde iki olay art arda gelir
   (visibilitychange + pageshow): 2 sn içindeki ikinci çağrı istek atmaz */
var TZ_AN=0;
function donusBak(e){
  if(!e||!e.persisted||ORNEK)return;
  tazeleBak();
}
function tazeleBak(){
  var n=Date.now();if(n-TZ_AN<2000)return;TZ_AN=n;
  var tok=tokenAl(),kim=kimlik();
  if(!tok){if(YUK_TOK||kim)yenidenYukle();return}
  if(tok!==YUK_TOK&&(!kim||sahipOku()!==kim)){yenidenYukle();return}
  if(ust){if(API)meTazele()}
  else if(typeof window.smcOturumTazele==='function')window.smcOturumTazele();
  var H=window.smcHak;if(H&&typeof H.tazele==='function')H.tazele();
}
/* dönüşte sunucu bu sayfanın bildiğinden başka kimlik verirse (sayfa başka hesabın verisini taşıyor) sayfa baştan yüklenir */
function donusMe(j){if(j._s===200&&j.user&&typeof j.user==='object'&&BILINEN){if(String(j.user.id)!==BILINEN){yenidenYukle();return}durum('uye',j.user);return}meIsle(j)}
/* tek /auth/me tazelemesi (bfcache dönüşü ve kaux3 online toparlanması aynı yolu kullanır) */
function meTazele(){return istek('/auth/me').then(donusMe)}
window.addEventListener('pageshow',donusBak);
/* kaux3 (HI-4): Stüdyo/Planlar'da açılıştaki /auth/me ağ ya da 5xx ile düştüyse (meIsle son dalı) bağlantı gelince (online) bir kez
   meTazele: yalnız hata sonrası, aynı anda tek istek; yanıt yine düşerse bir sonraki online olayında yeniden. Oturum ve kimlik eşlemesi
   açılıştaki gibi (donusMe → meIsle). Hesap kabuğunda smc-hesap.js kendi hata ekranını toparlar. */
var meHata=false,meSur=false;
window.addEventListener('online',function(){if(!meHata||meSur||!ust||!API)return;meHata=false;meSur=true;meTazele().then(function(){meSur=false},function(){meSur=false})});
/* kaux4 (VE-1 adım 2): sekme 60 sn'den uzun gizli kaldıysa görünür olunca bfcache dönüşüyle aynı yol (tazeleBak): belirteç ve sahip denetimi,
   bir /auth/me (Stüdyo/Planlar meTazele, hesap sayfası smcOturumTazele) ve bir smcHak.tazele. 60 sn eşiği sunucu maliyeti için şart
   (/gen/quota çok sorgulu): kısa sekme geçişinde istek yok. Arka planda açılan sekme gizli başlar. Örnek kipte istek yok. */
var GIZLI=0;try{if(d.visibilityState==='hidden')GIZLI=Date.now()}catch(e){}
d.addEventListener('visibilitychange',function(){
  if(ORNEK)return;
  if(d.visibilityState==='hidden'){if(!GIZLI)GIZLI=Date.now();return}
  var g=GIZLI;GIZLI=0;if(g&&Date.now()-g>60000)tazeleBak();
});

/* Yalnız yerel/pages.dev örnek modu: yan menü bağlantıları #ornek'i taşır, yoksa giris-kapisi.js kayda yollar
   (smc-hesap.js ornekKur ile aynı kural; canlı alan adında çalışmaz). */
if(MOCKHOST&&/(^|&)ornek(=|&|$)/.test(location.hash.slice(1)))$$('.ck-yan a[href^="/"]').forEach(function(a){var h=a.getAttribute('href');if(h.indexOf('#')<0)a.setAttribute('href',h+location.hash)});
/* hesap sayfaları (ust yok): kullanıcıyı smc-hesap.js verir; o önce çalıştıysa smcUye hazırdır, sonra gelirse olay.
   hsux1 (OZ-10, H-8): doğrulama uyarısı da her menülü sayfada; Ayarlar (#a-dogrula) ve Ödeme (#od-dogrula) kendi kutusunu taşır, çift uyarı çıkmaz */
if(!ust&&$('#hesap-menu')){var uyeOl=function(u){menuUye(u);if(!$('#a-dogrula,#od-dogrula'))dogrulaUyari(u)};if(window.smcUye)uyeOl(window.smcUye);d.addEventListener('smc-uye',function(e){if(e.detail)uyeOl(e.detail)})}
/* kabukek1: kabuk ipucunun doğrulama yüksekliği (yukarıdaki ipucuDogrula); üye bu betikten önce geldiyse bir kez hemen */
if(window.smcUye)ipucuDogrula(window.smcUye);d.addEventListener('smc-uye',function(e){ipucuDogrula(e&&e.detail)});
/* kabukek1 inceleme 1: hesap sayfalarında /auth/me oturum vermezse (kapalı, hata) smc-hesap.js hesap kutusunu ([data-oturum]) 'smc-uye'
   olmadan açar (menuAc). Kutu açıldığında doğrulanmamış üye yoksa ayrılan yer bırakılır. Oturum yolunda menuAc 'smc-uye'den hemen önce
   gelir; gözlemci mikro görevde, olaydan sonra çalışır, o anda smcUye hazırdır */
/* ek3: Ayarlar kutusunun yeri (a) de aynı kuralla: kullanıcı yoksa bırakılır; doğrulanmış üyede yalnız bekleyen adres yoksa (kutu çizilmeyecek) */
if(!ust&&$('#hesap-menu')&&(root.hasAttribute('data-on-dogrula')||root.hasAttribute('data-on-dogrula-not')||root.hasAttribute('data-on-a-dogrula')))(function(){
  var k=$('[data-oturum]');function bak(){var u=window.smcUye;if(!(u&&typeof u==='object')){yerBirak();return}
    if(u.email_verified!==false)yerBirak(typeof u.pending_email==='string'&&u.pending_email?['d','n']:['d','n','a'])}
  if(!k)return;if(!k.hidden){bak();return}if(typeof MutationObserver!=='function')return;
  var mo=new MutationObserver(function(){if(k.hidden)return;mo.disconnect();bak()});mo.observe(k,{attributes:true,attributeFilter:['hidden']})})();
menuKur();teklifKur();studyoBasla();

/* Faz 5 A-1 tek birincil eylem işareti Faz 8'de panel.js'e taşındı (theme.js her sayfada yükler: giriş, 404, admin dahil); window.smcBirincil orada */

/* ---- Faz 5 A-2: komut paleti. Kısayol hemen dinlenir; Ctrl/⌘K alan içinde de; "/" alan dışında ve değiştiricisiz
   (TR klavyede Shift+7 olduğundan Shift serbest).
   Faz 11: palet.js boşta YÜRÜTÜLMEZ (açılmayan sayfada kapsam dışı); boşta yalnız önceden alınır (ckYukle.on → prefetch),
   ilk Ctrl/⌘K, "/" ya da menü tıklamasında ckModulAl('palet.js','f30') ile yüklenir; önce basılırsa yüklenince açılır.
   Yüklenemezse bekleyen açılış silinir, hata bildirimi "(Kod: module_load)" + "Tekrar dene".
   Açık modal varken (dialog[open] ya da [aria-modal="true"]: mobil ray/menü çekmecesi panel.js, brif çekmecesi studyo-kabuk.js)
   "/" de Ctrl/⌘K de palet AÇMAZ: arka plan inert, palet çekmecenin altında kalırdı. Kütüphane "/" araması (varlik-sayfa.js)
   aynı kuralla yakalama evresinde çalışır; defaultPrevented ise burası dokunmaz. ---- */
var MAC=/mac|iphone|ipad|ipod/i.test((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||navigator.userAgent||'');
var palYuk=false,palToast=null;
/* Faz 12: art arda başarısız denemede bildirim yığılmaz; öncekini kapatıp tek bildirim bırakır */
function paletHata(){
  var H=window.ckHata,m=T('Komut paleti yüklenemedi.','Command palette couldn’t load.'),ck=window.ck;
  m=H&&H.metin?H.metin('module_load',m):m+T(' (Kod: module_load)',' (Code: module_load)');
  if(!ck||typeof ck.toast!=='function')return;
  if(palToast&&typeof palToast.kapat==='function'){try{palToast.kapat()}catch(e){}}
  palToast=ck.toast({metin:m,tur:'hata',eylem:T('Yeniden dene','Try again'),eylemFn:function(){palToast=null;paletAc(null)}})||null;
}
function paletYukle(){
  if(palYuk||window.smcPalet)return;palYuk=true;
  /* modül olarak yüklenir (CSP script-src 'self'; createElement('script') yok); ortak yükleyici yoksa doğrudan import */
  var Y=window.ckModulAl,p;
  try{p=Y?Y('palet.js','f30'):import('/assets/palet.js?v=f30')}catch(e){p=Promise.reject(e)}
  p.catch(function(){palYuk=false;window.smcPaletBekle=null;paletHata()});
}
/* boşta yalnız önceden al (yürütme yok): palet + veri modülü HTTP önbelleğine girer, ilk açılış beklemez */
function paletOnceAl(){
  var Y=window.ckYukle;if(!Y||!Y.on||window.smcPalet)return;
  if(!Y.MOD_V['palet.js'])Y.MOD_V['palet.js']='f30';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f12';
  Y.on('palet.js');Y.on('palet-veri.js');
}
function paletAc(o){
  if(window.smcPalet){window.smcPalet.ac(o);return}
  window.smcPaletBekle=o||true;paletYukle();
}
d.addEventListener('keydown',function(e){
  if(e.defaultPrevented||e.isComposing||e.keyCode===229)return;
  var k=e.key,cmd=(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&(k==='k'||k==='K'),sl=k==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey;
  if(!cmd&&!sl)return;
  var P=window.smcPalet;
  if(P&&P.acikMi()){if(cmd){e.preventDefault();P.kapat()}return}
  if(e.repeat)return;
  if(sl){var t=e.target;if(t&&t.nodeType===1&&(t.isContentEditable||t.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')))return}
  if(d.querySelector('dialog[open],[aria-modal="true"]'))return;
  e.preventDefault();
  var o=d.activeElement;paletAc(o&&o!==d.body?o:null);
});
if(window.requestIdleCallback)window.requestIdleCallback(paletOnceAl,{timeout:1500});else setTimeout(paletOnceAl,300);
/* gbux12 (HZ-4.1): paleti açan düğmeler belge düzeyinde dinlenir — değeri boş data-palet taşıyan <button> (üst çubuk "Ara" .st-ara, Genel bakış
   ızgarası "Tüm araçlar", hesap menüsündeki "Komut paleti" satırı). AI Video renk paleti çipleri (div + radyo) data-palet="<anahtar>" taşır,
   ne değer ne etiketle eşleşir.
   Menü satırı kapanan menünün düğmesini (hesap düğmesi), ötekiler kendini açan öğe yapar: Esc/Kapat odağı oraya döndürür.
   Kütüphanede (#981) ve İçerik geçmişinde (igux8) "/" sayfa aramasıdır: oradaki Ara düğmesi (data-kisayol="k") Ctrl/⌘K'yi gösterir ve bildirir;
   kbd yazılana kadar gizli (data-kisayol-hazir, studyo.css): Mac'te ilk boyamada "Ctrl K" görünmez. */
d.addEventListener('click',function(e){
  var t=e.target,b=t&&t.nodeType===1&&t.closest?t.closest('button[data-palet=""]'):null;
  if(!b||e.defaultPrevented||b.disabled)return;
  e.preventDefault();
  paletAc(b.closest('#hesap-menu')?$('#hesap-dugme'):b);
});
$$('.st-ara[data-kisayol="k"]').forEach(function(b){
  var k=$('.ck-kbd',b);b.setAttribute('aria-keyshortcuts',MAC?'Meta+K':'Control+K');if(k)k.textContent=MAC?'⌘K':'Ctrl K';b.setAttribute('data-kisayol-hazir','');
});

/* Faz 11: genel ipucu kenarda taşmasın — öğe görünümün sol/sağ kenarına 120 px'ten yakınsa data-ipucu-yon=bas/son
   (panel.css ipucunu ortalamaz, kenara hizalar); değilse öznitelik kalkar. Ray ipuçları (.st-link, .ck-yan__oge) ve geniş/yazı ipuçları hariç. */
var IPUCU_GENEL=':is(button,a,[role="button"],[tabindex])[data-ipucu]:not(.st-link,.ck-yan__oge,[data-genis],[data-yazi])';
function ipucuYon(e){
  var t=e.target;if(!t||t.nodeType!==1||!t.closest)return;
  t=t.closest(IPUCU_GENEL);if(!t)return;
  var b=t.getBoundingClientRect(),w=d.documentElement.clientWidth||window.innerWidth,sol=b.left,sag=w-b.right,y='';
  if(sol<120||sag<120)y=sol<=sag?'bas':'son';
  if(y){if(t.getAttribute('data-ipucu-yon')!==y)t.setAttribute('data-ipucu-yon',y)}else if(t.hasAttribute('data-ipucu-yon'))t.removeAttribute('data-ipucu-yon');
}
d.addEventListener('focusin',ipucuYon,true);
d.addEventListener('pointerover',ipucuYon,{capture:true,passive:true});

/* menü: Komut paleti (temanın önünde) + A-3 Yoğunluk seçici (temanın hemen ardında; davranış theme.js ckYogunluk'ta) */
(function(){
  var m=$('#hesap-menu');if(!m)return;
  var tm=$('.st-menu-tema',m),son=tm||$('hr',m);
  if(!$('[data-palet]',m)){
    var pb=d.createElement('button'),sp=d.createElement('span'),kb=d.createElement('kbd');
    pb.type='button';pb.className='st-menu-palet';pb.setAttribute('data-palet','');pb.setAttribute('aria-keyshortcuts',MAC?'Meta+K':'Control+K');
    sp.textContent=T('Komut paleti','Command palette');kb.className='ck-kbd';kb.setAttribute('aria-hidden','true');kb.textContent=MAC?'⌘K':'Ctrl K';
    pb.appendChild(sp);pb.appendChild(kb);
    m.insertBefore(pb,son||null);
  }
  var Y=window.ckYogunluk;
  if(tm&&Y&&typeof Y.sikMi==='function'&&!$('[data-yogunluk-seg]',m)){
    var k=d.createElement('div'),et=d.createElement('span'),g=d.createElement('div'),sik=!!Y.sikMi();
    k.className='st-menu-tema st-menu-yogunluk';
    et.className='st-menu-etiket';et.setAttribute('aria-hidden','true');et.textContent=T('Yoğunluk','Density');
    g.className='ck-seg ck-seg--tam';g.setAttribute('role','radiogroup');g.setAttribute('aria-label',T('Yoğunluk','Density'));g.setAttribute('data-yogunluk-seg','');
    [['rahat',T('Rahat','Comfortable'),!sik],['sik',T('Sık','Compact'),sik]].forEach(function(r){
      var b=d.createElement('button');b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',r[2]?'true':'false');b.setAttribute('data-deger',r[0]);b.textContent=r[1];g.appendChild(b)});
    k.appendChild(et);k.appendChild(g);
    m.insertBefore(k,tm.nextSibling);
    if(window.ck&&typeof window.ck.baslat==='function')window.ck.baslat(k);
  }
})();
})();

/* ---- Faz 10: ortak hata satırı (window.ckHata) ve sekme çizimi erteleme (window.ckSekme) ----
   ckHata.kod(x): Response / {status} / hata.status / hata.kod / sayı → HTTP kodu; doğrudan kod adı dizesi (/^[a-z_]{3,24}$/, ör. 'module_load') → aynen; ağ hatası (TypeError vb.) → 0. DOM'a dokunmaz.
   ckHata.metin(kod,temel,dil): kod>0 ya da kod adı → "temel (Kod: 500)" / "(Kod: module_load)" / EN "temel (Code: 500)"; kod 0 → yalnız temel. dil verilmezse <html lang>.
   ckHata.metinKod(kod,temel,dil) (Faz 12): 401/oturum 403 → "Oturumun sona erdi…", 429 → "Çok fazla deneme…", 422 + boş/genel temel →
     "Sunucu bu isteği geçersiz buldu…"; ötekilerde temel; sonuç metin() gibi "(Kod: N)" ekli. 429 da TEKRARSIZ (düğme yok).
   ckHata.satir(kap,{mesaj,kod,tekrar,dil}): metni metinKod ile seçer; kap içinde tek <p class="ck-hata ck-hata-satir" role="alert"> (varsa yeniden kullanılır);
     tekrar bir işlevse ve kod TEKRARSIZ'da değilse "Tekrar dene" düğmesi eklenir: tıklayınca kap aria-busy=true, satır kalkar, tekrar() çağrılır;
     odak düğmedeyse kaba taşınır (BODY'ye düşmez); tekrar() Promise döndürürse aria-busy o bitince, döndürmezse hemen false olur.
     Yalnız textContent; döner: satır öğesi. ckHata.temizle(kap) satırı kaldırır.
   ckSekme.ertele(panel,imza,ciz): sekme gövdesinin çizimini tıklamadan sonraki kareye erteler (INP). panel = öğe ya da id.
     Aynı panele art arda çağrıda son gelen kazanır. Aynı imza önbellekteyse düğümler replaceChildren ile geri konur (ciz çağrılmaz);
     yoksa ciz(panel) çalışır (Node döndürürse panelin içeriği o olur) ve sonuç imzayla saklanır. Beklerken panel aria-busy=true.
   ckSekme.gecersiz(panel,imza?): imzanın (verilmezse panelin tüm) önbelleğini siler. */
(function(){'use strict';
var d=document;
function en(dil){return /^en/i.test(String(dil||d.documentElement.lang||''))}
var TEKRARSIZ=[400,401,403,404,422,429];
function kod(x){
  if(x==null)return 0;
  if(typeof x==='number')return isFinite(x)&&x>0?Math.floor(x):0;
  /* Faz 11: doğrudan verilen kod adı (ör. 'module_load') aynen döner; nesne alanlarındaki adlar değişmez (sayı aranır) */
  if(typeof x==='string')return /^\d{3}$/.test(x)?+x:/^[a-z_]{3,24}$/.test(x)?x:0;
  if(typeof x!=='object')return 0;
  if(typeof TypeError!=='undefined'&&x instanceof TypeError)return 0;
  if(x.name==='AbortError'||x.name==='TimeoutError')return 0;
  var a=[x.status,x.kod,x.response&&x.response.status];
  for(var i=0;i<a.length;i++){var n=typeof a[i]==='string'&&/^\d{3}$/.test(a[i])?+a[i]:a[i];if(typeof n==='number'&&isFinite(n)&&n>0)return Math.floor(n)}
  return 0;
}
function metin(k,temel,dil){k=kod(k);temel=String(temel==null?'':temel);return (typeof k==='string'||k>0)?temel+(en(dil)?' (Code: ':' (Kod: ')+k+')':temel}
/* Faz 12: koda göre insan metni. 401 (ya da error alanı oturum/token/yetkisiz diyen 403) → oturum bitti; 429 → çok deneme;
   422 mesajsız ya da genel mesajla → sunucu geçersiz buldu. Öteki kodlarda temel aynen; hepsine "(Kod: N)" eklenir. */
var GENEL=/^(İşlem tamamlanamadı\.?|Bir sorun oldu\.?|The action couldn[’']t be completed\.?|Something went wrong\.?)$/i;
function hataAlani(x){if(!x||typeof x!=='object')return '';var v=[x.error,x.hata,x.code,x.body&&x.body.error];for(var i=0;i<v.length;i++)if(typeof v[i]==='string'&&v[i])return v[i];return ''}
function metinKod(x,temel,dil){
  var k=kod(x),e=en(dil),t=String(temel==null?'':temel).trim();
  if(k===401||(k===403&&/session|token|unauthor/i.test(hataAlani(x))))t=e?'Your session has ended. Log in again.':'Oturumun sona erdi. Yeniden giriş yap.';
  else if(k===429)t=e?'Too many attempts. Try again in a few minutes.':'Çok fazla deneme yapıldı. Birkaç dakika sonra yeniden dene.';
  else if(k===422&&(!t||GENEL.test(t)))t=e?'The server rejected this request. Check what you entered and try again.':'Sunucu bu isteği geçersiz buldu. Girdiklerini kontrol edip yeniden dene.';
  return metin(k,t,dil);
}
function bul(kap){if(!kap||!kap.children)return null;for(var i=0;i<kap.children.length;i++){if(kap.children[i].classList.contains('ck-hata-satir'))return kap.children[i]}return null}
function temizle(kap){var p=bul(kap);if(p&&p.parentNode)p.parentNode.removeChild(p)}
function satir(kap,o){
  if(!kap)return null;o=o||{};
  var k=kod(o.kod),p=bul(kap);
  if(!p){p=d.createElement('p');p.className='ck-hata ck-hata-satir';p.setAttribute('role','alert');kap.appendChild(p)}
  while(p.firstChild)p.removeChild(p.firstChild);
  var s=d.createElement('span');s.textContent=metinKod(o.kod,o.mesaj,o.dil);p.appendChild(s);
  if(typeof o.tekrar==='function'&&TEKRARSIZ.indexOf(k)<0){
    var b=d.createElement('button');b.type='button';b.className='ck-btn ck-btn--kucuk ck-hata-tekrar';
    b.textContent=en(o.dil)?'Try again':'Yeniden dene';
    b.addEventListener('click',function(){kap.setAttribute('aria-busy','true');var O=window.ckOdak;if(O&&d.activeElement===b)O.odakVer([kap]);if(p.parentNode)p.parentNode.removeChild(p);var bit=function(){kap.setAttribute('aria-busy','false')},r;try{r=o.tekrar()}catch(e){bit();throw e}if(r&&typeof r.then==='function')r.then(bit,bit);else bit()});
    p.appendChild(b);
  }
  return p;
}
window.ckHata={kod:kod,metin:metin,metinKod:metinKod,satir:satir,temizle:temizle,TEKRARSIZ:TEKRARSIZ.slice()};

var ONBELLEK_EN=8,bekleyen=new Map(),onbellek=new Map();
function panelBul(a){return typeof a==='string'?d.getElementById(a):a}
function ertele(anahtar,imza,ciz){
  var pn=panelBul(anahtar);if(!pn||typeof ciz!=='function')return;
  var esk=bekleyen.get(pn);if(esk){esk.iptal=true;if(esk.t)clearTimeout(esk.t)}
  var is={iptal:false,t:0};bekleyen.set(pn,is);pn.setAttribute('aria-busy','true');
  function calis(){
    if(is.iptal)return;bekleyen.delete(pn);
    try{
      var m=onbellek.get(pn),kayit=imza!=null&&m?m.get(imza):null;
      if(kayit){pn.replaceChildren.apply(pn,kayit)}
      else{
        var r=ciz(pn);if(r&&r.nodeType)pn.replaceChildren(r);
        if(imza!=null){if(!m){m=new Map();onbellek.set(pn,m)}m.delete(imza);m.set(imza,Array.prototype.slice.call(pn.childNodes));if(m.size>ONBELLEK_EN)m.delete(m.keys().next().value)}
      }
    }finally{pn.setAttribute('aria-busy','false')}
  }
  var rAF=window.requestAnimationFrame||function(f){return setTimeout(f,16)};
  rAF(function(){if(!is.iptal)is.t=setTimeout(calis,0)});
}
function gecersiz(anahtar,imza){var pn=panelBul(anahtar),m=pn&&onbellek.get(pn);if(!m)return;if(imza===undefined)onbellek.delete(pn);else m.delete(imza)}
window.ckSekme={ertele:ertele,gecersiz:gecersiz};
})();

/* ---- Faz 12: ortak canlı duyuru (window.ckDuyur) ----
   ckDuyur(m,{acil}) tek kibar bölgeye (acil:true → tek acil bölgeye) yazar: önce boşaltır, 40 ms sonra m; art arda çağrıda önceki
   bekleyen yazım iptal edilir, yalnız son metin okunur (bölge başına en çok bir zamanlayıcı). m boşsa yalnız boşaltır. ckDuyur.iptal()
   yalnız kendi bekleyen yazımını düşürür; kendi bölgelerini boşaltır, kit bölgesini yalnız orada yalnız kendi yazdığı metin duruyorsa.
   Modal <dialog> içindeki duyurular (palet) kendi bölgesinde kalır: modal açıkken dışarısı inert'tir. Yalnız textContent; style= yok.
   kaux3 (HI-7): bölge ilk duyuruda değil, sayfa yüklenince boş olarak hazırdır (yeni eklenen canlı bölgedeki ilk değişiklik okunmayabilir).
   Kitin bildirim bölgeleri (bilesenler.js toastBolge: .ck-toast-canli role=status, .ck-toast-acil role=alert; kit yüklemede kurar) sayfada
   varsa duyuru onlara yazılır, ikinci genel bölge açılmaz. Kit yoksa DOMContentLoaded'da body sonuna boş <p class="sr" id="ck-duyuru"
   role="status" aria-live="polite" aria-atomic="true"> ve #ck-duyuru-acil (role="alert") kurulur. Kit bölgesi o an inert bir atanın
   içindeyse (mobil ray çekmecesi açıkken panel.js dışarısını inert yapar; #ck-duyuru* o listeden muaf) duyuru #ck-duyuru*'ya gider.
   kaux3 inceleme 2: o bölgeler duyuruyu beklemez; kit bölgesi inert olduğu anda (MutationObserver, yalnız inert özniteliği) boş kurulur.
   kaux3 inceleme 1: ck.toast aynı kit bölgesine 50 ms sonra yazar. Yakın zamanda gelen toast metni duyuruyu silmez, duyuru da toast'u:
   yazarken bölgede toast metni varsa ikisi birlikte yazılır; yazdıktan sonraki 100 ms içinde toast bölgeyi ezerse duyuru metni sona eklenir. */
(function(){'use strict';
var d=document,Z={},G={},W={},gozcu=null;
function kitBolge(acil){var b=d.querySelector('.ck-toast-bolge');return b?b.querySelector(acil?'.ck-toast-acil':'.ck-toast-canli'):null}
function kendi(acil,kur){
  var id=acil?'ck-duyuru-acil':'ck-duyuru',p=d.getElementById(id);
  if(!p&&kur){p=d.createElement('p');p.id=id;p.className='sr';
    if(acil)p.setAttribute('role','alert');else{p.setAttribute('role','status');p.setAttribute('aria-live','polite')}
    p.setAttribute('aria-atomic','true');(d.body||d.documentElement).appendChild(p)}
  return p;
}
function inertMi(k){return !!(k&&k.closest&&k.closest('[inert]'))}
function kendiKur(){kendi(false,true);kendi(true,true)}
function bolge(acil){var k=kitBolge(acil);if(k&&!inertMi(k))return k;return kendi(acil,true)}
/* yüklemede: kit bölgesi yoksa kendi iki bölgesi boş kurulur (kit bölgesi varken hiçbir şey eklenmez; çekmece açılınca gözcü kurar) */
function hazirla(){
  var k=kitBolge(false);if(!k||inertMi(k)){kendiKur();return}
  var MO=window.MutationObserver;if(gozcu||kendi(false)||!MO||!d.body)return;
  gozcu=new MO(function(){if(inertMi(kitBolge(false))){gozcu.disconnect();kendiKur()}});
  gozcu.observe(d.body,{subtree:true,attributes:true,attributeFilter:['inert']});
}
if(d.readyState==='complete')hazirla();else{d.addEventListener('DOMContentLoaded',hazirla,{once:true});window.addEventListener('load',hazirla,{once:true})}
function birak(id){if(Z[id]){clearTimeout(Z[id]);Z[id]=0}var g=G[id];if(g){G[id]=null;clearTimeout(g.t);g.o.disconnect()}}
function duyur(m,o){
  var acil=!!(o&&o.acil),id=acil?'a':'p',p=bolge(acil),kit=p===kitBolge(acil);m=m==null?'':String(m);
  birak(id);W[id]=null;
  p.textContent='';if(!m)return;
  Z[id]=setTimeout(function(){
    Z[id]=0;
    var ekle=function(){var t=p.textContent;if(t&&t.indexOf(m)<0)p.textContent=t+' '+m;if(t)W[id]=null};
    if(p.textContent)ekle();else{p.textContent=m;W[id]={p:p,m:m}}
    var MO=window.MutationObserver;if(!kit||!MO)return;
    var g={o:new MO(ekle),t:0};g.o.observe(p,{childList:true,characterData:true,subtree:true});
    g.t=setTimeout(function(){if(G[id]===g)birak(id)},100);G[id]=g;
  },40);
}
duyur.iptal=function(){['p','a'].forEach(function(k){birak(k);var w=W[k];W[k]=null;if(w&&w.p.isConnected!==false&&w.p.textContent===w.m)w.p.textContent=''});
  [kendi(false),kendi(true)].forEach(function(p){if(p)p.textContent=''})};
window.ckDuyur=duyur;
})();
