/* SMC Chatbot paneli — assets/chatbot.js (cb1)
 * Sözleşme: SOZLESME.md §7 (panel uçları /gen/bot…), §11 (panel sayfası). smc-hesap.js kancası (INTEGRASYON §12.9):
 *   window.smcBotBasla({istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici})
 * Kurallar: yalnız textContent/createElement (HTML dizgesi yorumlayan API YOK); satır içi stil YOK
 *   (CSP style-src 'self'; dinamik değer yalnız el.style.setProperty('--x', …)); localStorage her erişimde try/catch.
 *
 * SÖZLEŞME DIŞI: Otomatik kayıt. §11.2 yalnız "Kaydet" düğmesi tanımlar; en yakın kural (yalnız değişen üst alanlar + surum)
 *   aynen uygulanır: değişiklikten 1500 ms sonra kayıt; yerel doğrulama geçmezse otomatik kayıt atlanır ("Kaydedilmedi: {n}
 *   alan eksik" + Göster), uçuşta kayıt varken yenisi kuyruğa alınır, 409 cakisma'da otomatik kayıt durur (C4: üst kartta uyarı +
 *   "Son hâlini yükle"). Kaydet düğmesi kalır. Çip alanlarında yazılıp eklenmemiş değer blur / İleri / Kaydet öncesi eklenir.
 * SÖZLEŞME DIŞI: İlk kurulum sihirbazı. Hiç bot yokken (ya da "Yeni bot") 3 adım: ad + mod → cevaplar/AI → kanal. Bitişte
 *   POST /gen/bot {ad, mod, dil, sablon}, gerekiyorsa ardından POST /gen/bot/:id {surum, ai, web}.
 * SÖZLEŞME DIŞI: Sayfa tek kaydırma. Test önizlemesi ≥1024px'te sahnede, altında alt çekmece (<dialog>); iki ayrı
 *   kayan sütun yok. Gelen kutusunda liste → ayrıntı geçişi her genişlikte.
 */
(function(){
'use strict';
var d=document;

window.smcBotBasla=function(api){
  var kok=d.getElementById('cb-kok');
  if(!kok||kok.getAttribute('data-kuruldu'))return;
  kok.setAttribute('data-kuruldu','1');

  var EN=api.dil==='en',LOC=EN?'en-US':'tr-TR',ORNEK=!!api.ORNEK;
  function T(tr,en){return EN?en:tr}
  function f(s,p){return String(s).replace(/\{(\w+)\}/g,function(m,k){return p&&p[k]!=null?String(p[k]):m})}
  function bildir(m,tur){api.bildir(m,tur)}
  /* C6 Y6: yerel eylem sonucunun tek kanalı. Kit varsa ck.toast: sayfa kaymaz (#not bandı h1'i ≈50 px itiyordu) ve kullanıcı
     listenin neresindeyse orada görür. Eylemli toast kendiliğinden kapanmaz (kit). Kit yoksa #not (bildir) yedek kalır.
     #not yalnız sayfa düzeyindeki hata için (hataBildir). tur: ok → basari, hata → hata (kalıcı, role=alert), uyari/bilgi → bilgi.
     eylem: {ad, fn, odak} — odak: toast kapanırken içindeyse odağın döneceği öğe.
     İnceleme 2: kit aynı anda en çok 3 kalıcı toast tutar, fazlasında en eskisini sessizce kapatır. Bu yüzden ekranda
     sayfanın tek hata toast'u durur (yeni hata eskisinin yerini alır) ve cevap silmeleri tek Geri al toast'unda toplanır
     (niyetSil); C14'ten beri buton kaldırmaları da tek toast'ta (butonSil): kalıcı toast en çok 3 olur (kit sınırı), Geri al
     hiçbir zaman sessizce düşmez. */
  var geriToastlar=[],hataToast=null;
  function geriBildir(m,tur,eylem){var ck=window.ck;
    if(!ck||typeof ck.toast!=='function'){bildir(m,tur);return null}
    var o={metin:m,tur:tur==='ok'?'basari':tur==='hata'?'hata':'bilgi'};
    if(eylem&&typeof eylem.fn==='function'){o.eylem=eylem.ad;o.eylemFn=eylem.fn;if(eylem.odak)o.odakGeri=eylem.odak}
    if(o.tur==='hata'&&hataToast){try{hataToast.kapat()}catch(e){}hataToast=null}
    var t=ck.toast(o)||null;if(o.tur==='hata')hataToast=t;altPayYaz();
    if(t&&o.eylem){geriToastlar=geriToastlar.filter(function(x){return x.el&&x.el.isConnected});geriToastlar.push(t)}
    return t}
  /* C6: toast (Geri al ve hata kalıcı) yapışkan alt çubuğu (durum + Test et + Kaydet), Gelen'deki cevap kutusunu ya da ≥1024'te
     test sahnesini örtmesin. Toast varken <html>'e yalnız özel özellik yazılır (setProperty; CSP bozulmaz); toast kapandıktan
     sonraki ilk kaydırma/boyut değişiminde silinir (kurallar toast varken geçerli; yeni toast açılırken yeniden hesaplanır):
     --cb-alt-ust: görünen yapışkan öğenin üst kenarının görünüm altına uzaklığı (≤1023'te bölge bunun 8 px üstünde durur;
       çubuk sayfa sonunda akışta yükseldiği için kaydırmada rAF ile yenilenir);
       C9: ≤768'de yapışkan sihirbaz çubuğu (R.sihAlt, Geri/İleri) da sayılır; toast İleri'yi örtmez;
     --cb-yan-sag / --cb-yan-gen: test sahnesi görünürken bölge sağ panele hizalanır, genişliği paneli aşmaz. */
  var altSon='',altRaf=0;
  function altOzellik(ad,v){var st=d.documentElement.style;if(v)st.setProperty(ad,v);else st.removeProperty(ad)}
  function altPayYaz(){altRaf=0;var ust=Infinity,H=window.innerHeight,sag='',gen='';
    if(d.querySelector('.ck-toast-bolge .ck-toast')){
      [R.altCubuk,R.cevapKap,R.sihAlt].forEach(function(e){
        if(!e||!e.isConnected||!e.getClientRects().length||(!mqGenis.matches&&getComputedStyle(e).position!=='sticky'))return;
        var r=e.getBoundingClientRect();if(r.bottom>0&&r.top<H)ust=Math.min(ust,r.top)});
      var yan=R.testYan,ana=R.panel;
      if(yan&&ana&&yan.isConnected&&yan.getClientRects().length){var ar=ana.getBoundingClientRect();
        sag=Math.max(0,Math.ceil(d.documentElement.clientWidth-ar.right))+'px';gen=Math.floor(ar.width)+'px'}}
    var v=(ust<Infinity?Math.ceil(H-ust)+'px':'')+'|'+sag+'|'+gen;if(v===altSon)return;altSon=v;
    altOzellik('--cb-alt-ust',ust<Infinity?Math.ceil(H-ust)+'px':'');altOzellik('--cb-yan-sag',sag);altOzellik('--cb-yan-gen',gen)}
  function altPayIste(){if(!altRaf)altRaf=window.requestAnimationFrame(altPayYaz)}
  window.addEventListener('scroll',altPayIste,{passive:true});window.addEventListener('resize',altPayIste);
  /* bot değişince (yükleme, Son hâlini yükle, silme) önceki botun Geri al toast'ları kapanır */
  function geriToastKapat(){var l=geriToastlar;geriToastlar=[];l.forEach(function(t){try{t.kapat()}catch(e){}})}
  var istek=ORNEK?ornekIstek:api.istek;

  /* ---------- sabitler (SOZLESME §2, §4.1, §7.5) ---------- */
  var SN={AD:60,KARSILAMA:300,GERI:300,DEVIR:300,BASLIK:40,PERSONA:600,BILGI:20000,NIYET:100,MENU:13,ALAN:10,MESAJ:500,
    ETIKET:20,ORNEK:20,ORNEK_UZ:120,ANAHTAR:30,ANAHTAR_UZ:40,CEVAP:1000,NIYET_AD:60,BUTON:13};
  var HEDEF_RE=/^(n:[a-z0-9_-]{1,24}|lead|insan|menu|url:https:\/\/[^\s]{1,300})$/;
  var K_RE=/^[a-z0-9_-]{1,24}$/;
  var ALAN_RE=/^(\*\.)?([a-z0-9-]{1,63}\.)+[a-z0-9-]{2,63}$|^localhost$|^127\.0\.0\.1$/;
  var RENK_RE=/^#[0-9a-fA-F]{6}$/;
  var METIN={
    tr:{karsilama:'Merhaba! Size nasıl yardımcı olabilirim?',geri:'Bunu tam anlayamadım. Aşağıdan bir konu seçebilir ya da sorunuzu farklı yazabilirsiniz.',
      devir:'Sizi ekibimize aktarıyorum; en kısa sürede buradan dönüş yapacaklar.',lead_istek:'Size dönebilmemiz için iletişim bilgilerinizi bırakır mısınız?',
      btn_lead:'Bilgilerimi bırak',btn_insan:'Bir insanla görüş'},
    en:{karsilama:'Hi! How can I help you?',geri:"I didn't quite get that. Pick a topic below or rephrase your question.",
      devir:"I'm passing you to our team; they'll reply here as soon as possible.",lead_istek:'Could you leave your contact details so we can get back to you?',
      btn_lead:'Leave my details',btn_insan:'Talk to a human'}
  };
  var MODLAR=[
    {d:'hazir',ad:T('Hazır cevap','Quick replies'),acik:T('Yazdığın cevaplarla birebir cevap verir. Kota dostu, öngörülebilir.','Answers only with replies you wrote. Predictable.')},
    {d:'ai',ad:'AI',acik:T('Bilgi tabanına dayanarak kendi cümleleriyle cevap verir.','Answers in its own words from your knowledge base.')},
    {d:'karma',ad:T('Karma','Hybrid'),acik:T('Önce hazır cevaplara bakar, bulamazsa AI devreye girer.','Tries quick replies first, falls back to AI.')}
  ];
  var KAYNAK={hazir:T('Hazır','Quick reply'),ai:'AI',geri:T('Geri dönüş','Fallback'),kota:T('Kota','Quota'),devir:T('Devir','Handoff'),
    lead:'Lead',karsilama:T('Karşılama','Welcome'),menu:T('Menü','Menu'),eslesmedi:T('Eşleşmedi','No match')};
  /* kaynak etiketi ortak rozet tonuyla (Faz 8): listedeki Devredildi=uyari, Lead=ok ile aynı.
     C3 (§2.1): AI amber bilgi rozeti değil, nötr; tek tablo + desenli nötr eşleme §2.9'da (C18) */
  var KAYNAK_TON={hazir:'ok',ai:'notr',geri:'uyari',kota:'uyari',devir:'uyari',lead:'ok'};
  function kaynakRozet(k){return h('span',{class:'rozet rozet-'+(KAYNAK_TON[k]||'notr'),text:KAYNAK[k]})}
  var SEKMELER=[{d:'cevaplar',ad:T('Cevaplar','Replies')},{d:'ai',ad:'AI'},{d:'kanallar',ad:T('Kanallar','Channels')},
    {d:'gelen',ad:T('Gelen','Inbox')},{d:'istatistik',ad:T('İstatistik','Stats')}];
  var PLANLAR=EN?'/en/pricing':'/fiyatlar';
  var BAGLANTILAR=EN?'/en/hesap/connections':'/hesap/baglantilar';
  /* Bağlı hesaplar sayfasına giden tek düğme yapıcısı (B1) */
  function bagDugme(metin){return h('a',{class:'btn btn-cizgi btn-kucuk',href:BAGLANTILAR,text:metin})}
  var HESAP=EN?'/en/hesap/settings':'/hesap/ayarlar';
  var DOGRULA=T('Önce e-posta adresini doğrula. Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.','Please verify your email first. You can resend the verification email from Settings.');
  /* web pencereciği aylık AI payı; sunucu form-worker/src/chatbot.js BOT_WEB.PAY / botWebPay ile aynı (kota.web gelirse o kullanılır) */
  var WEB_PAY=0.7;
  var UST=['ad','mod','aktif','dil','karsilama','geri_donus','devir_mesaji','bulunamazsa','menu','niyetler','ai','web','bildirim_eposta'];

  /* ---------- DOM yardımcıları ---------- */
  function h(tag,o){
    var e=d.createElement(tag);
    if(o)for(var k in o){var v=o[k];if(v==null||v===false)continue;
      if(k==='class')e.className=v;else if(k==='text')e.textContent=v;
      else if(k.slice(0,2)==='on'&&typeof v==='function')e.addEventListener(k.slice(2),v);
      else if(k==='value')e.value=v;else if(k==='checked')e.checked=!!v;
      else e.setAttribute(k,v===true?'':String(v));}
    for(var i=2;i<arguments.length;i++)ekle(e,arguments[i]);
    return e;
  }
  function ekle(e,c){if(c==null||c===false)return;if(Array.isArray(c)){c.forEach(function(x){ekle(e,x)});return}
    e.appendChild(typeof c==='object'?c:d.createTextNode(String(c)))}
  /* Faz 6: yeniden çizimde odak body'ye düşmez. bosalt, odak boşaltılan kabın içindeyse anahtarını (id > data-odak-anahtar >
     [data-k] kapsamında ilk sınıf + sıra) yazar; çizim eşzamanlı bittiği için mikro görevde aynı öğeye, yoksa kabın ilk
     odaklanabilirine döner. ckOdak.koru varsa odakKoru onu kullanır; ağ yalnız odak hâlâ kayıpsa çalışır. */
  var ODAKLANIR='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function css(x){return window.CSS&&CSS.escape?CSS.escape(x):(""+x).replace(/["\\\]\[#.:]/g,'\\$&')}
  function gorunur(x){return !!(x&&x.isConnected&&!x.closest('[hidden],[inert]')&&x.getClientRects().length)}
  function odakAnahtar(a,kap){
    var z={id:a.id||null,oa:a.getAttribute('data-odak-anahtar')},cl=a.classList[0];
    z.sec=a.localName+(cl?'.'+css(cl):'');
    var p=a.parentElement&&a.parentElement.closest('[data-k]');if(p&&kap.contains(p))z.k=p.getAttribute('data-k');
    var sc=z.k!=null?p:kap;z.i=Array.prototype.indexOf.call(sc.querySelectorAll(z.sec),a);return z}
  function odakBul(z,kap){
    var x=z.id&&d.getElementById(z.id);if(gorunur(x)&&kap.contains(x))return x;
    if(z.oa){x=kap.querySelector('[data-odak-anahtar="'+css(z.oa)+'"]');if(gorunur(x))return x}
    var sc=z.k!=null?kap.querySelector('[data-k="'+css(z.k)+'"]'):kap;
    if(sc){var l=sc.querySelectorAll(z.sec);x=l[Math.min(Math.max(z.i,0),l.length-1)];if(gorunur(x))return x}
    return Array.prototype.filter.call(kap.querySelectorAll(ODAKLANIR),gorunur)[0]||null}
  function odakKayip(){var a=d.activeElement;return !a||a===d.body||!a.isConnected}
  /* C7 inceleme: "Yeniden dene" düğmesi bölümle birlikte DOM'dan çıkar. Yanıt gelince odak hâlâ kayıpsa yüklenen bölgeye
     (ya da yeniden çizilen "Yeniden dene"ye) taşınır. Yalnız kullanıcının bastığı yeniden denemeden sonra: ilk açılışta odak çalınmaz */
  var tekrarOdak='';
  function tekrarOdakVer(bolge,x){if(tekrarOdak!==bolge)return;tekrarOdak='';
    if(!x||!odakKayip())return;if(!x.matches(ODAKLANIR)&&!x.hasAttribute('tabindex'))x.setAttribute('tabindex','-1');x.focus()}
  function durumDugmesi(kap){return kap&&kap.querySelector('.ck-durum__eylem .btn')}
  function bosalt(e){
    var a=d.activeElement,z=null;
    if(e&&a&&a!==d.body&&e.contains(a)){try{z=odakAnahtar(a,e)}catch(_){z=null}}
    while(e&&e.firstChild)e.removeChild(e.firstChild);
    if(z&&!e.__odakSoz){e.__odakSoz=1;Promise.resolve().then(function(){e.__odakSoz=0;if(!odakKayip()||!e.isConnected)return;
      var x=odakBul(z,e);if(x){x.focus();return}
      var O=window.ckOdak;if(O&&O.odakKayip){O.odakKayip(e);return}
      var y=Array.prototype.filter.call(e.querySelectorAll('h1,h2,h3,[role=status],[role=alert],p'),gorunur)[0];
      if(y){if(!y.hasAttribute('tabindex'))y.setAttribute('tabindex','-1');y.focus()}})}
    return e}
  function odakKoru(kap,ciz){var O=window.ckOdak;return O&&O.koru?O.koru(kap,ciz):ciz()}
  /* Faz 5 C-5/C-6: kullanıcı tetiklemediği yeniden çizimde (20 sn yoklama) kap yüksekliği --gm-min ile tutulur, kaydırma yeri korunur */
  function koruCiz(kap,fn){
    if(!kap)return fn();
    var y=window.scrollY,hh=kap.offsetHeight;
    kap.setAttribute('data-gm-list','');
    if(hh)kap.style.setProperty('--gm-min',hh+'px');
    var r=odakKoru(kap,fn);
    requestAnimationFrame(function(){kap.style.removeProperty('--gm-min');if(window.scrollY!==y)window.scrollTo(0,y)});
    return r;
  }
  var SVGNS='http://www.w3.org/2000/svg';
  function sv(tag,at){var e=d.createElementNS(SVGNS,tag);for(var k in at)e.setAttribute(k,String(at[k]));return e}
  var IK={sohbet:'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',arti:'M12 5v14M5 12h14',
    cop:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',yukari:'M6 15l6-6 6 6',asagi:'M6 9l6 6 6-6',
    tut:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',kapat:'M6 6l12 12M18 6L6 18',gonder:'M4 12l16-8-6 16-2-7-8-1z',
    uyari:'M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',geri:'M15 18l-6-6 6-6',
    kopya:'M8 8h12v12H8zM4 16V4h12',indir:'M12 4v12M6 10l6 6 6-6M4 20h16',tamam:'M5 12l5 5 9-10',ac:'M9 6l6 6-6 6',yenile:'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
    ig:'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01',
    web:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',posta:'M4 6h16v12H4zM4 7l8 6 8-6',tel:'M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z',
    ara:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',daha:'M6 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM20 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z',ayar:'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',bilgi:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',kisi:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0'};
  function ikon(ad){var s=sv('svg',{viewBox:'0 0 24 24','class':'cb-ikon','aria-hidden':'true',focusable:'false'});s.appendChild(sv('path',{d:IK[ad]}));return s}
  function sr(t){return h('span',{class:'sr',text:t})}
  var uid=0;function yid(p){return 'cb-'+(p||'x')+'-'+(++uid)}
  /* Faz 5 C-2: devre dışı düğmeye görünür neden + aria-describedby */
  function dby(b,id,on){if(!b)return;var l=(b.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
    if(on)l.push(id);if(l.length)b.setAttribute('aria-describedby',l.join(' '));else b.removeAttribute('aria-describedby')}
  function doluMetin(n){return f(T('Listede en çok {n} öğe olabilir; yenisini eklemek için birini silin.','The list holds up to {n} items; delete one to add another.'),{n:n})}
  function dugme(cls,metin,fn,o){
    var b=h('button',Object.assign({type:'button',class:'btn '+cls},o||{}));
    if(o&&o.ik)b.removeAttribute('ik');
    if(o&&o.ik)b.appendChild(ikon(o.ik));
    if(metin)b.appendChild(d.createTextNode(metin));
    if(fn)b.addEventListener('click',function(e){if(!api.bosMu(b))fn(b,e)});
    return b;
  }
  function ikonDugme(ad,etiket,fn,cls){
    var b=h('button',{type:'button',class:'cb-ikon-d'+(cls?' '+cls:''),'aria-label':etiket,'data-ipucu':etiket},ikon(ad));
    if(fn)b.addEventListener('click',function(e){if(!api.bosMu(b))fn(b,e)});
    return b;
  }
  /* kopyalama başarısı yükleniyor değildir: düğmenin üstünü 1,5 sn onay simgesi (+ "Kopyalandı") örter; düğmenin kendi içeriği ve eni değişmez */
  function kopyaOldu(b,metin){if(!b)return;var e=b.querySelector('.cb-kopya-oldu');if(e)b.removeChild(e);
    e=h('span',{class:'cb-kopya-oldu','aria-hidden':'true'},ikon('tamam'),metin||null);b.appendChild(e);
    setTimeout(function(){if(e.parentNode)e.parentNode.removeChild(e)},1500)}
  function kopyala(o){return JSON.parse(JSON.stringify(o))}
  function esit(a,b){return JSON.stringify(a)===JSON.stringify(b)}
  function utc(s){if(!s)return null;s=String(s);var x=new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s)?s:s.replace(' ','T')+'Z');return isNaN(x.getTime())?null:x}
  function zaman(s,uzun){var x=utc(s);if(!x)return '';try{
    if(!uzun&&x.toDateString()===new Date().toDateString())return x.toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'});
    return x.toLocaleString(LOC,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}catch(e){return s}}
  function gunAd(s){var x=utc(s+' 12:00:00');try{return x?x.toLocaleDateString(LOC,{day:'numeric',month:'short'}):s}catch(e){return s}}
  function sayi(n){try{return Number(n||0).toLocaleString(LOC)}catch(e){return String(n||0)}}
  /* C1 B-8/1 + Y5: oran (0–1) dile bağlı yüzde — TR "%85,1", EN "85.1%" */
  function yuzde(x){var v=Number(x)||0;try{return new Intl.NumberFormat(LOC,{style:'percent',maximumFractionDigits:1}).format(v)}catch(e){var n=Math.round(v*1000)/10;return EN?n+'%':'%'+n}}
  /* ortak dil §7: "Eşleşen cevap: Kargo (%82)"; puan yoksa yalnız ad */
  function eslesmeMetni(ad,puan){return puan==null?f(T('Eşleşen cevap: {a}','Matched reply: {a}'),{a:ad}):f(T('Eşleşen cevap: {a} ({p})','Matched reply: {a} ({p})'),{a:ad,p:yuzde(puan)})}
  function lsAl(k){try{return window.localStorage.getItem(k)}catch(e){return null}}
  function lsYaz(k,v){try{window.localStorage.setItem(k,v)}catch(e){}}
  function metinVars(b,ad){var dl=(b&&b.dil==='en')?'en':'tr';return METIN[dl][ad]}
  function botAdi(b){return (b&&b.ad)||T('Adsız bot','Untitled bot')}

  /* ---------- durum ---------- */
  var S={botlar:[],kota:null,igAcik:false,bot:null,tas:null,sekme:'cevaplar',acik:{},bolum:{},
    gelen:{gor:'konusmalar',durum:null,kanal:'',ara:'',yol:null,araYol:null,liste:[],devam:false,sayfa:1,yuk:false,secili:null,detay:null,taslak:{},gonderiyor:{},belirsiz:{},leadAcik:{},leadDurum:'',leadler:[],leadDevam:false,leadToplam:0},
    /* tüm botların konuşmaları (GET /gen/bot/konusmalar): seçimler bot değişince korunur; kb = açık konuşmanın botu */
    tum:{bot:'',oz:null,kb:null,kbAd:''},
    ist:{gun:30,veri:null},test:[],testMesgul:false};
  var KZ={t:null,ucuyor:false,tekrar:false,durdu:false,son:'',kayitZaman:0,eksik:0,sorun:false,birak:false};
  var ALAN={};
  /* C4 Y1: açık çip alanları (bekleyen yazıyı Kaydet / otomatik kayıt öncesi eklemek için); bağlı olmayanlar ayıklanır */
  var CIP=[];
  /* C4 inceleme: fareyle / dokunarak alandan çıkış basma anında olur. Çip o anda eklenirse liste görünür olur, basılan düğme
     kayar ve tık boşa gider; bu yüzden ekleme bırakmaya (mouseup) ertelenir. Tık hedefi basma ve bırakma anında belirlendiği
     için bırakmadaki kayma tıkı bozmaz */
  var BAS={an:false};
  d.addEventListener('mousedown',function(){BAS.an=true;setTimeout(function(){BAS.an=false},0)},true);
  function birakta(fn){
    var olaylar=['mouseup','pointercancel','dragend'],bitti=false;
    function k(){if(bitti)return;bitti=true;olaylar.forEach(function(o){window.removeEventListener(o,k,true)});fn()}
    olaylar.forEach(function(o){window.addEventListener(o,k,true)});
  }
  var R={};
  var onayFn=null,onayDlg=d.getElementById('dlg-cb-onay');

  /* ---------- ekran ---------- */
  function ekranGoster(ad){
    var s=d.querySelectorAll('[data-ekran]');
    for(var i=0;i<s.length;i++)s[i].hidden=s[i].getAttribute('data-ekran')!==ad;
    var ic=d.getElementById('icerik');if(ic)ic.removeAttribute('aria-busy');
    var x=d.querySelector('[data-ekran="'+ad+'"] h2[tabindex="-1"]');if(x&&ad!=='ana')x.focus();
  }
  /* C7 A-12/2: e-posta doğrulama ekranı kit ck-durum (açılışta role=alert yok: hata değil, yapılacak iş). Birincil eylem yerinde —
     hesap-ayar.js dogrulaGonder ile aynı istek (POST /auth/verify/resend {lang}); sonuç düğmenin altındaki tek role=status satırında.
     "Zaten doğrulanmış" yanıtında bölüm yeniden yüklenir. Ayarlar sayfası bağlantısı ikincil. */
  function dogrulaEkrani(){
    var u=api.kullanici||{},ep=typeof u.email==='string'&&u.email.indexOf('@')>0?u.email:'';
    var sonuc=h('p',{class:'ck-durum__metin cb-dogrula-sonuc',role:'status'});
    var e=durumCiz(kok,{ikon:'posta',seviye:'h2',baslik:T('E-posta adresini doğrula','Verify your email address'),
      metin:ep?f(T('Chatbot’u kurmak için önce e-posta adresini doğrulaman gerekiyor. {e} adresine gönderdiğimiz bağlantıya tıklaman yeterli.','To set up a chatbot, verify your email address first. Just click the link we sent to {e}.'),{e:ep})
        :T('Chatbot’u kurmak için önce e-posta adresini doğrulaman gerekiyor. E-postana gönderdiğimiz bağlantıya tıklaman yeterli.','To set up a chatbot, verify your email address first. Just click the link we sent to your email.'),
      eylem:{ad:T('Doğrulama e-postasını yeniden gönder','Resend verification email'),birincil:true,fn:function(b){dogrulaGonder(b,sonuc)}},
      ikincil:{ad:T('Ayarlar sayfasına git','Go to Settings'),href:HESAP}});
    var kod=h('p',{class:'ck-durum__kod',hidden:true});
    e.classList.add('cb-dogrula');e.appendChild(sonuc);e.appendChild(kod);R.dogrulaKod=kod}
  function dogrulaGonder(b,sonuc){
    var kp=R.dogrulaKod,yaz=function(m,k){sonuc.textContent=m;if(kp){kp.textContent=k||'';kp.hidden=!k}};
    if(ORNEK){yaz(T('ÖRNEK: Doğrulama e-postası gönderildi.','SAMPLE: Verification email sent.'));return}
    var bitir=api.mesgul(b,T('Gönderiliyor…','Sending…'));yaz('');
    istek('/auth/verify/resend','POST',{lang:EN?'en':'tr'}).then(function(j){bitir();
      if(j._s===200&&j.already){yaz(T('E-posta adresin zaten doğrulanmış. Chatbot açılıyor…','Your email is already verified. Opening your chatbot…'));basla();return}
      if(j._s===200){yaz(j.pending_email?f(T('Doğrulama bağlantısını {e} adresine gönderdik. Bağlantı 24 saat geçerli.','We sent the verification link to {e}. The link is valid for 24 hours.'),{e:j.pending_email})
        :T('Doğrulama bağlantısını e-postana gönderdik. Bağlantı 24 saat geçerli.','We sent the verification link to your email. The link is valid for 24 hours.'));return}
      if(j._s===429){yaz(T('Çok fazla doğrulama e-postası istendi. Biraz sonra yeniden dene.','Too many verification emails were requested. Try again a little later.'));return}
      if(j._s===503&&j.error==='mail'){yaz(T('Şu an e-posta gönderemiyoruz. Biraz sonra yeniden dene.','We can\'t send email right now. Try again a little later.'));return}
      if(genelYol(j)&&j.error!=='email_unverified'){api.genelHata(j);return}
      yaz(bolumHataMetni(j),durumKod(j));
    });
  }
  function hataEkrani(kod){var k=d.getElementById('hata-kod');if(k)k.textContent=f(T('Kod: {k}','Code: {k}'),{k:kod||'network'});ekranGoster('hata')}
  function bolumYok(j){return j._s===404||(j._s===503&&j.error==='not_ready')}
  /* Faz 10: tanınan hata metinleri HTTP koduyla döner — ckHata.metin ("… (Kod: 409)"), yoksa yerel; kod 0 (ağ) → kodsuz */
  function kodlu(m,k){if(!m)return m;var H=window.ckHata;if(H&&H.metin)return H.metin(k,m,T('tr','en'));k=typeof k==='number'&&k>0?Math.floor(k):0;return k?m+T(' (Kod: ',' (Code: ')+k+')':m}
  function hataMetni(j){var say=typeof j==='number';if(say)j={_s:j};var m=hataTemel(j)||(say?hataTemel(null):'');return j&&j.error==='email_unverified'?m:kodlu(m,j&&j._s)}
  function hataTemel(j){
    if(!j)return T('Bir sorun oldu.','Something went wrong.');
    if(j.error==='bot_limit')return f(T('Planında en çok {limit} bot kurabilirsin.','Your plan allows up to {limit} bots.'),{limit:j.limit!=null?j.limit:(S.kota&&S.kota.bot?S.kota.bot.limit:'?')});
    if(j.error==='hiz')return f(T('Biraz yavaşla, {n} sn sonra dene.','Slow down a little, try again in {n} s.'),{n:j.retry_after||5});
    if(j.error==='deneme_bitti')return T('Deneme süren bitti; bot şu an kapalı.','Your trial has ended; the bot is off for now.');
    if(j.error==='cakisma')return T('Bu bot başka bir sekmede değişti. Sayfayı yenile.','This bot changed in another tab. Reload the page.');
    if(j.error==='email_unverified')return DOGRULA;
    var m={too_large:T('İçerik çok uzun; kısaltıp yeniden dene.','The content is too long; shorten it and try again.'),
      kapali:T('Bot şu an kapalı.','The bot is off for now.'),
      ig_kapali:T('Instagram DM yakında: Meta onayı bekleniyor.','Instagram DMs are coming soon: waiting for Meta approval.'),
      ig_bagli_degil:T('Önce Instagram hesabını bağla.','Connect your Instagram account first.'),
      ig_izin_yok:T('Mesaj izni yok; Instagram\'ı yeniden bağla.','No messaging permission; reconnect Instagram.'),
      ig_abone_hata:T('Instagram bağlantısı kurulamadı; biraz sonra yeniden dene.','Couldn\'t subscribe to Instagram; try again shortly.'),
      ig_baska_botta:T('Bu Instagram hesabı başka bir botta kullanılıyor.','This Instagram account is used by another bot.'),
      ig_kullanilamiyor:T('Bu Instagram hesabı başka bir hesapta kullanılıyor.','This Instagram account is used by another account.'),
      not_ready:T('Bu özellik henüz hazır değil; biraz sonra yeniden dene.','This feature isn\'t ready yet; try again shortly.'),
      ig_pencere:T('Instagram\'ın 24 saat penceresi kapandı; cevabı Instagram uygulamasından ver.','Instagram\'s 24-hour window has closed; reply from the Instagram app.'),
      ig_token:T('Instagram bağlantısı geçersiz; Kanallar sekmesinden yeniden bağla.','The Instagram connection is invalid; reconnect it from the Channels tab.'),
      kanal_kapali:T('Bot ya da bu kanal kapalı (veya planında yok); cevap iletilemez. Kanallar sekmesinden aç.','The bot or this channel is off (or not in your plan); the reply can\'t be delivered. Turn it on in the Channels tab.')}[j.error];
    if(m)return m;
    return '';
  }
  /* 401/403 origin/ağ → smc-hesap genelHata; tanınan kodlar → kendi metni */
  // 403 email_unverified (oluşturma, kaydetme, anahtar, kanal/ig): ortak uyarı + Ayarlar sayfası bağlantısı (smc-hesap.js dogrulaUyar)
  function hataBildir(j,eylem){if(j&&j._s===403&&j.error==='email_unverified'){api.genelHata(j);return}var m=hataMetni(j);if(m&&j._s!==401){(eylem?geriBildir:bildir)(m,'hata');return}api.genelHata(j)}
  /* C6 Y6: kullanıcının başlattığı eylemin (oluştur, kaydet, sil, gönder…) tanınan hatası toast'a; 401/origin/doğrulama genel yolda kalır */
  function eylemHata(j){hataBildir(j,true)}
  /* C7 (cbux YOL §1 C7, §2.2–2.3): bölüm durumu tek sözleşmeyle — yükleniyor, hata, boş.
     durumCiz(kap,{tur,baslik,metin,kod,eylem,ikincil,ikon,seviye}) kabı boşaltıp kit .ck-durum yazar ve döndürür:
       ikon dairesi (.ck-durum__ikon) + başlık + metin + .ck-durum__eylem (tek eylem, varsa tek ikincil) + .ck-durum__kod.
     tur 'hata' → .ck-durum--hata role=alert, kit §14 — bölgenin tek duyurusu; öteki türlerde rol yok.
     eylem/ikincil: {ad, fn, cls, href, birincil} — düğme SMC btn-* sistemiyle; amber yalnız sayfanın tek birincili (data-birincil).
     Kod yalnız .ck-durum__kod satırında: "Kod: 500 · internal"; metin içine kod yazılmaz. */
  function durumKod(j){if(!j)return '';var p=[],e=j.error;
    if(typeof j._s==='number'&&j._s>0)p.push(String(j._s));
    if(typeof e==='string'&&/^[a-z0-9_]{1,40}$/i.test(e))p.push(e);
    return p.length?f(T('Kod: {k}','Code: {k}'),{k:p.join(' · ')}):''}
  /* yerinde hata metni: tanınan kodun kendi cümlesi (hiz, too_large…), yoksa ağ / sunucu cümlesi — kodsuz (kod ayrı satırda) */
  function bolumHataMetni(j){var m=j&&j.error!=='email_unverified'?hataTemel(j):'';if(m)return m;
    return j&&j._s===0?T('İnternet bağlantın kesilmiş olabilir. Bağlantını kontrol et.','Your internet connection may be down. Check your connection.')
      :T('Bizim tarafta geçici bir sorun var. Verilerin yerinde.','There\'s a temporary problem on our side. Your data is safe.')}
  /* 401 (oturum), 403 origin ve e-posta doğrulaması yerinde gösterilmez: smc-hesap genel yolu (C0-4) */
  function genelYol(j){return !j||j._s===401||j.error==='email_unverified'||(j._s===403&&j.error==='origin')}
  function durumDugme(o,ikincil){if(!o)return null;
    if(o.href)return h('a',{class:'btn '+(o.cls||(ikincil?'btn-metin btn-kucuk':'btn-cizgi btn-kucuk')),href:o.href,text:o.ad});
    return dugme((o.cls||(o.birincil?'btn-ana':ikincil?'btn-metin btn-kucuk':'btn-cizgi btn-kucuk'))+(o.ek?' '+o.ek:''),o.ad,o.fn,Object.assign({},o.birincil?{'data-birincil':''}:{},o.ik?{ik:o.ik}:{}))}
  function durumCiz(kap,o){o=o||{};var hata=o.tur==='hata';
    var ik=ikon(o.ikon||(hata?'uyari':'bilgi'));
    var e=h('div',{class:'ck-durum cb-durum-k'+(hata?' ck-durum--hata':''),role:hata?'alert':null},
      h('span',{class:'ck-durum__ikon','aria-hidden':'true'},ik),
      o.baslik?h(o.seviye||'h3',{class:'ck-durum__baslik',text:o.baslik}):null,
      o.metin?h('p',{class:'ck-durum__metin',text:o.metin}):null,
      o.eylem||o.ikincil?h('div',{class:'ck-durum__eylem'},durumDugme(o.eylem,false),durumDugme(o.ikincil,true)):null,
      o.kod?h('p',{class:'ck-durum__kod',text:o.kod}):null);
    if(kap){bosalt(kap);kap.removeAttribute('aria-busy');kap.appendChild(e)}
    return e}
  /* tek tip bölüm hatası: başlık + yerinde metin + "Yeniden dene" + "Kod: …"; #not/hataBildir çağrılmaz (çift duyuru yok) */
  function yuklemeHatasi(kap,baslik,j,tekrar,seviye,ikincil){
    return durumCiz(kap,{tur:'hata',baslik:baslik,metin:bolumHataMetni(j),kod:durumKod(j),seviye:seviye,
      eylem:{ad:T('Yeniden dene','Try again'),ik:'yenile',fn:tekrar},ikincil:ikincil})}
  /* §2.3 yükleniyor: son boyutlu ck-iskelet + tek gizli role=status; meşgul bölge iskeletin kendi kabı (.cb-isk-kap aria-busy):
     içerik gelip kap boşaltılınca meşgul işareti de kendiliğinden gider (kalıcı aria-busy kalmaz). İskelet aria-hidden */
  function iskelet(cls,ek){return h('span',{class:'ck-iskelet'+(cls?' '+cls:'')+(ek?' '+ek:'')})}
  function iskeletKap(kap,metin,govde){bosalt(kap);
    var g=h('div',{class:'cb-isk','aria-hidden':'true'},govde);
    kap.appendChild(h('div',{class:'cb-isk-kap','aria-busy':'true'},h('p',{class:'sr',role:'status',text:metin}),g));return g}

  function onayla(baslik,metin,evet,fn,tetik){var O=window.ckOdak,ck=window.ck;/* Faz 11 C3: kit onay diyaloğu (odak tetiğe döner); yoksa #dlg-cb-onay yedeği */
    if(O&&O.onayDialog&&ck&&ck.onayla){O.onayDialog({baslik:baslik,metin:metin,tamam:evet,iptal:T('Vazgeç','Cancel'),tehlike:true,donus:tetik||[]}).then(function(ok){if(ok)fn()});return}if(!onayDlg)return;
    d.getElementById('dlg-cb-onay-b').textContent=baslik;
    d.getElementById('dlg-cb-onay-a').textContent=metin;
    d.getElementById('cb-onay-evet').textContent=evet;
    onayFn=fn;api.dlgAc(onayDlg,tetik);
  }
  if(onayDlg){
    d.getElementById('cb-onay-evet').addEventListener('click',function(){var fn=onayFn;onayFn=null;onayDlg.close();if(fn)fn()});
    onayDlg.addEventListener('close',function(){onayFn=null});
  }

  /* ---------- başlangıç ---------- */
  ekranGoster('ana');
  basla();

  function basla(){
    istek('/gen/bot','GET').then(function(j){
      if(!j.ok){
        if(j._s===401||(j._s===403&&j.error==='origin')){api.genelHata(j);return}
        if(j.error==='email_unverified'){dogrulaEkrani();return}
        if(bolumYok(j)){ekranGoster('yakinda');return}
        hataEkrani(j.error||j._s);return;
      }
      S.botlar=(j.botlar||[]).slice().sort(function(a,b){return a.id-b.id});
      S.kota=j.kota||null;S.igAcik=!!j.ig_acik;girisYaz();
      if(!S.botlar.length){sihirbaz(false);return}
      var son=Number(lsAl('smc-cb-bot'));
      var sec=S.botlar.filter(function(b){return b.id===son})[0]||S.botlar[0];
      botYukle(sec.id);
    });
  }
  /* C9 A-08/2 (K7): Instagram DM yakındayken (S.igAcik yanlış) sayfa girişi yalnız web sitesini vaat eder, Instagram "yakında"
     notuyla; HTML'deki ilk metin bu dal (chatbot.html / en). Instagram açıksa önceki giriş metni yazılır; IG bayrağı ve akışı aynı */
  function girisYaz(){var p=d.querySelector('.cb-bas .giris-p');if(!p)return;
    p.textContent=S.igAcik?T('Web siten ve Instagram DM’lerin için sohbet botu: hazır cevap, AI ya da ikisi birlikte.','A chatbot for your website and Instagram DMs: quick replies, AI, or both.')
      :T('Web siten için sohbet botu: hazır cevap, AI ya da ikisi birlikte. Instagram DM yakında.','A chatbot for your website: quick replies, AI, or both. Instagram DMs coming soon.')}
  /* C7 A-01/1: bot yüklenirken editörün son düzeni — üst kart + 2 satır (mod/kota şeridi, sekmeler), ≥1024'te solda test sahnesi.
     Aynı iskelet chatbot.html'de ilk çizim (#cb-kok) olarak durur; sınıflar ve sıra iki yerde aynı (chatbot-ux-c7 testi) */
  function botIskelet(){
    return h('div',{class:'cb-duzen cb-isk-bot'},
      h('div',{class:'cb-ana'},
        h('div',{class:'cb-ust sheet cb-isk-ust'},iskelet('ck-iskelet--satir','ck-iskelet--w60'),iskelet('ck-iskelet--metin','ck-iskelet--w40')),
        h('div',{class:'cb-isk-sekme'},iskelet('ck-iskelet--metin','ck-iskelet--w60')),
        h('div',{class:'cb-test-yan'},h('div',{class:'cb-test cb-isk-test'},iskelet('ck-iskelet--baslik','ck-iskelet--w40'),iskelet('cb-isk-tel'))),
        h('div',{class:'cb-isk-serit'},iskelet('ck-iskelet--satir','ck-iskelet--w80'),iskelet('ck-iskelet--satir'))))}
  function yukleniyor(m){iskeletKap(kok,m||T('Yükleniyor…','Loading…'),botIskelet())}

  function botYukle(id,sonra){
    yukleniyor(T('Bot yükleniyor…','Loading the bot…'));
    istek('/gen/bot/'+id,'GET').then(function(j){
      if(!j.ok){
        if(bolumYok(j)&&j.error!=='bulunamadi'){ekranGoster('yakinda');return}
        if(j.error==='bulunamadi'||j.error==='not_found'){lsYaz('smc-cb-bot','');S.botlar=S.botlar.filter(function(b){return b.id!==id});
          if(S.botlar.length)botYukle(S.botlar[0].id);else sihirbaz(false);return}
        if(j._s===401||(j._s===403&&j.error==='origin')){api.genelHata(j);return}
        if(j.error==='email_unverified'){dogrulaEkrani();return}
        /* C7 (C4 notu): bot açılamadıysa sayfa hata ekranına dönmez — başlık ve menü yerinde, bölümde kodlu "Yeniden dene".
           Başka botu varsa ikincil "Başka bir bot aç": kalıcı hata veren bot kullanıcıyı kilitlemez (seçici o botta) */
        var dig=S.botlar.filter(function(b){return b.id!==id})[0];
        yuklemeHatasi(kok,T('Bot yüklenemedi','Couldn\'t load the bot'),j,function(){tekrarOdak='bot';botYukle(id,sonra)},'h2',
          dig?{ad:T('Başka bir bot aç','Open another bot'),fn:function(){tekrarOdak='bot';botYukle(dig.id)}}:null);
        tekrarOdakVer('bot',durumDugmesi(kok));return;
      }
      if(j.kota)S.kota=j.kota;
      geriToastKapat();S.bot=kopyala(j.bot);S.tas=kopyala(j.bot);S.acik={};S.test=[];
      KZ.durdu=false;KZ.son='';KZ.kayitZaman=0;KZ.birak=false;KZ.eksik=0;KZ.sorun=false;
      S.gelen.secili=null;S.gelen.detay=null;S.gelen.liste=[];S.gelen.devam=false;S.gelen.durum=null;S.gelen.ara='';S.gelen.leadler=[];S.ist.veri=null;
      lsYaz('smc-cb-bot',String(id));
      listeGuncelle(j.bot);
      editorCiz();
      if(sonra)sonra();
      tekrarOdakVer('bot',R.panel);
    });
  }
  function listeGuncelle(b){
    var var_=false;S.botlar=S.botlar.map(function(x){if(x.id===b.id){var_=true;return Object.assign({},x,{ad:b.ad,mod:b.mod,aktif:b.aktif,web:b.web,ig:b.ig,ozet:b.ozet})}return x});
    if(!var_)S.botlar.push(b);
    S.botlar.sort(function(a,c){return a.id-c.id});
  }
  function sinirDisi(id){
    if(!S.kota||!S.kota.bot)return false;
    var i=S.botlar.map(function(b){return b.id}).indexOf(id);
    return i>=S.kota.bot.limit;
  }
  function limitDolu(){return !!(S.kota&&S.kota.bot&&S.kota.bot.used>=S.kota.bot.limit)}

  /* =====================================================================
   * SİHİRBAZ (SÖZLEŞME DIŞI): 3 adım
   * ===================================================================== */
  /* yön B: kurulumda sahnedeki örnek sohbet. Uydurma kahve dükkânı, "Örnek" etiketli; istek atmaz. Ad ve mod seçimi anında yansır */
  function ornekSohbet(){
    var ad=h('span',{class:'cb-tel-ad'}),log=h('div',{class:'cb-ornek-log'}),bas=h('p',{class:'tm-cevap-alt'});
    function b(rol,t,but){
      return h('div',{class:'cb-tel-m '+(rol==='bot'?'cb-tel-bot':'cb-tel-kul')},h('p',{class:'cb-balon '+(rol==='bot'?'cb-balon-bot':'cb-balon-kul')},sr(rol==='bot'?'Bot: ':T('Ziyaretçi: ','Visitor: ')),t),
        but?h('div',{class:'cb-tel-butonlar'},but.map(function(x){return h('span',{class:'cb-tel-b',text:x})})):null)}
    function ciz(w){
      var ai=w.mod==='ai',hz=w.mod==='hazir';
      ad.textContent=(w.ad||'').trim()||T('Örnek Kahve','Sample Coffee');
      bas.textContent=ai?T('Ziyaretçi kendi cümlesiyle sorar, bot verdiğin bilgiden cevaplar.','Visitors ask in their own words and the bot answers from your info.')
        :hz?T('Ziyaretçi düğmeye basar ya da sorar, bot yazdığın cevabı verir.','Visitors tap a button or ask, and the bot gives the reply you wrote.')
        :T('Sık sorulanı hazır cevap, gerisini AI karşılar.','Quick replies cover the common questions, AI covers the rest.');
      bosalt(log);
      log.appendChild(b('bot',T('Merhaba! Nasıl yardımcı olabilirim?','Hi! How can I help?'),ai?null:[T('Kargo süresi','Shipping time'),T('Çalışma saatleri','Opening hours'),T('İade','Returns')]));
      log.appendChild(b('kul',ai?T('Hediye alacağım, hafta sonuna yetişir mi?','It is a gift. Will it arrive by the weekend?'):T('Kargo süresi','Shipping time')));
      log.appendChild(b('bot',ai?T('Bugün 15.00\'e kadar verilen siparişler yarın kargoda. Çoğu şehre 1–2 günde ulaşır, yani hafta sonuna yetişir.','Orders placed before 3 pm ship tomorrow and reach most cities in 1–2 days, so yes, by the weekend.')
        :T('Siparişin 1–2 iş gününde yola çıkar.','Your order ships in 1–2 business days.')));
      if(!ai&&!hz){log.appendChild(b('kul',T('Filtre için hangi kahveyi önerirsin?','Which coffee do you suggest for filter?')));log.appendChild(b('bot',T('Filtrede yumuşak içim seviyorsan açık kavrulmuş Etiyopya iyi bir başlangıç.','If you like a softer cup, our light roast Ethiopia is a good start.')))}
    }
    ciz({ad:'',mod:'karma'});
    return {ciz:ciz,kok:h('section',{class:'cb-ornek','aria-label':T('Örnek sohbet','Sample chat')},
      h('div',{class:'cb-ornek-bas'},h('p',{class:'tm-cevap',text:T('Ziyaretçin sorar, botun cevaplar','Your visitors ask, your bot answers')}),bas),
      h('div',{class:'cb-telefon'},h('div',{class:'cb-tel-ust'},h('span',{class:'cb-tel-avatar','aria-hidden':'true'},ikon('sohbet')),ad),log),
      h('p',{class:'cb-ornek-not'},h('span',{class:'tm-etiket',text:T('Örnek','Sample')}),' ',T('Konuşma uydurma; kendi cevaplarını 2. adımda yazarsın.','This chat is made up; you write your own replies in step 2.')))};
  }
  function sihirbaz(vazgecilir){
    var w={adim:1,ad:'',mod:'karma',sablon:'genel',bilgi:'',webAktif:true,alanlar:[],paket:{},sektor:[],yedekAcik:false,paketDurum:{},bilgiAcik:false};
    var ilk=S.botlar.length===0;
    var kutu=h('div',{class:'cb-sihirbaz sheet'});
    bosalt(kok);
    /* C9 A-03/1: ayrı tanıtım kartı (.cb-bos) yok; ilk botta tek satır sihirbaz kartının içinde, 1. adım başlığının altında */
    var orn=ornekSohbet();kok.appendChild(h('div',{class:'cb-sih-duzen'},orn.kok,kutu));
    ciz();
    function adimlar(){
      var ad=[T('Ad ve mod','Name & mode'),w.mod==='ai'?T('Bilgi','Knowledge'):T('Cevaplar','Replies'),T('Kanal','Channel')];
      return h('ol',{class:'cb-adimlar','aria-label':T('Kurulum adımları','Setup steps')},ad.map(function(a,i){
        return h('li',{class:i+1===w.adim?'cb-adim-su':(i+1<w.adim?'cb-adim-bitti':''),'aria-current':i+1===w.adim?'step':null},
          h('span',{class:'cb-adim-no','aria-hidden':'true',text:String(i+1)}),h('span',{text:a}));
      }));
    }
    function ciz(odak){
      var pkf=null,bilgiYerlestir=function(){};
      bosalt(kutu);
      kutu.appendChild(adimlar());
      var bas=h('h2',{class:'cb-sih-baslik',tabindex:'-1'});
      if(w.adim===1&&ilk)kutu.appendChild(h('div',{class:'cb-sih-bas'},bas,h('p',{class:'cb-sih-not',text:T('Üç kısa adım; sonra her şeyi değiştirebilirsin.','Three short steps; you can change everything later.')})));
      else kutu.appendChild(bas);
      /* C4 A-03/4: hata formun dibinde ayrı p[role=alert] değil, alanın kendi hata satırında (alanHata: aria-invalid + odak) */
      if(w.adim===1){
        bas.textContent=T('Botuna bir ad ver ve nasıl cevap vereceğini seç','Name your bot and choose how it answers');
        var a=alanKutu({etiket:T('Bot adı','Bot name'),deger:w.ad,max:SN.AD,yer:T('Ör. Mağaza asistanı','e.g. Store assistant'),
          ipucu:T('Yalnız sen görürsün; sohbet başlığını sonra ayrıca seçebilirsin.','Only you see this; you can set the chat title later.'),
          giris:function(v){w.ad=v;orn.ciz(w)}});
        kutu.appendChild(a.kok);
        kutu.appendChild(modSecici(w.mod,function(m){w.mod=m;orn.ciz(w)},'sih'));
        a.inp.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();ileri()}});
      }else if(w.adim===2){
        bas.textContent=w.mod==='ai'?T('AI neye dayanarak cevap versin?','What should the AI answer from?'):T('Hazır cevaplarla nasıl başlayalım?','How should we start your quick replies?');
        /* başlangıç şablonu her iki modda sorulur (AI modunda yedek hazır cevaplar olarak).
           C9 A-03/6: AI modunda önce Bilgi tabanı (AI'nın asıl kaynağı), yedek hazır cevaplar altta kapalı details içinde;
           özet satırı seçili başlangıcı gösterir. Hazır ve Karma modda sıra aynı */
        var ai=w.mod==='ai';
        /* AI modunda grup adı özet satırını ("Yedek hazır cevaplar") ikinci kez okutmaz: gizli legend "Başlangıç" */
        var sg=h('fieldset',{class:'secim-grup'},h('legend',{class:ai?'sr':null,text:T('Başlangıç','Starting point')}));
        var ss=h('div',{class:'cb-kartlar'});
        var sec=[{d:'genel',ad:T('Hazır şablonla başla','Start from a template'),acik:T('Fiyatlar, Çalışma saatleri, İletişim, İade ve kargo için örnek cevaplar. Köşeli parantezli yerleri doldurursun.','Sample replies for Pricing, Opening hours, Contact, Returns & shipping. You fill in the bracketed parts.')},
         {d:'bos',ad:T('Boş başla','Start empty'),acik:T('Cevapları kendin yazarsın.','You write the replies yourself.')}];
        /* E-ticaret paketi (C10 A-06/5 tek ad): AI'sız kargo/iade/ödeme cevapları, mağaza bilgileri bir kez yazılır (chatbot-paket.js) */
        if(paketVar())sec.unshift({d:'eticaret',ad:T('E-ticaret paketi','E-commerce pack'),acik:f(T('Kargo takibi, iade, ödeme, taksit, stok gibi {n} hazır cevap ve menü. Mağaza bilgilerini bir kez yazarsın; AI gerekmez.','{n} ready replies and a menu for order tracking, returns, payment, instalments, stock and more. You enter your store details once; no AI needed.'),{n:PK().doldur(EN?'en':'tr',{},[]).niyetler.length})});
        else if(w.sablon==='eticaret')w.sablon='genel';
        ss.classList.add('cb-kartlar-3');
        var pf=h('div',{class:'cb-paket-kap'});
        var secAd=function(){return (sec.filter(function(o){return o.d===w.sablon})[0]||sec[0]).ad};
        var ozetSec=h('span',{class:'cb-sih-yedek-sec',text:secAd()});
        sec.forEach(function(o){
          ss.appendChild(radyoKart('cb-sih-sablon',o.d,o.ad,o.acik,w.sablon===o.d,function(){w.sablon=o.d;pf.hidden=o.d!=='eticaret';ozetSec.textContent=secAd();bilgiYerlestir()}));
        });
        sg.appendChild(ss);
        var yer=kutu;
        if(ai){
          var yd=h('details',{class:'cb-sih-yedek'},h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:T('Yedek hazır cevaplar','Backup quick replies')}),ozetSec,ikon('asagi')));
          yd.open=w.yedekAcik;
          yd.addEventListener('toggle',function(){w.yedekAcik=yd.open});
          yd.appendChild(h('p',{class:'ipucu',text:T('AI modunda bu cevaplar, AI kotası dolarsa yedek olarak kullanılır.','In AI mode these replies are used as a backup when your AI quota runs out.')}));
          yer=yd;
        }
        if(w.mod!=='hazir'){
          var b=alanKutu({etiket:T('Bilgi tabanı','Knowledge base'),tur:'textarea',deger:w.bilgi,max:SN.BILGI,binlik:true,
            yer:T('Ürünlerin, fiyatların, kargo ve iade koşulların, çalışma saatlerin…','Your products, prices, shipping and returns, opening hours…'),
            ipucu:T('AI yalnız buraya yazdıklarına dayanarak cevap verir; emin olmadığında ziyaretçiyi sana yönlendirir. Sonra da ekleyebilirsin.','The AI answers only from what you write here; when unsure it sends the visitor to you. You can add this later too.'),
            giris:function(v){w.bilgi=v}});
          b.inp.classList.add('cb-bilgi');
        }
        if(ai)kutu.appendChild(b.kok);
        yer.appendChild(sg);
        if(paketVar()){pkf=paketForm(w.paket,w.sektor,EN?'en':'tr',w.paketDurum);pf.appendChild(pkf);pf.hidden=w.sablon!=='eticaret';yer.appendChild(pf)}
        if(ai)kutu.appendChild(yd);
        /* C10 A-06/1: Karma modda E-ticaret paketi seçiliyken bilgi tabanı isteğe bağlı: kapalı details "Bilgi tabanı ekle (isteğe bağlı)"
           (yazı varsa ya da açıldıysa açık). Başka başlangıçta düz alan (C9 düzeni). Seçim değişince yerinde değişir, odak radyoda kalır */
        else if(w.mod!=='hazir'){
          var kbD=h('details',{class:'cb-sih-yedek cb-sih-bilgi'},h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:T('Bilgi tabanı ekle (isteğe bağlı)','Add a knowledge base (optional)')}),ikon('asagi')));
          kbD.addEventListener('toggle',function(){w.bilgiAcik=kbD.open});
          var kbEl=b.kok;kutu.appendChild(kbEl);
          bilgiYerlestir=function(){
            var ist=w.sablon==='eticaret'&&paketVar()?kbD:b.kok;if(ist===kbEl)return;
            var p=kbEl.parentNode,sn=kbEl.nextSibling;
            if(ist===kbD){kbD.open=w.bilgiAcik||!!w.bilgi.trim();p.insertBefore(kbD,sn);kbD.appendChild(b.kok)}
            else{p.insertBefore(b.kok,sn);p.removeChild(kbD)}
            kbEl=ist;
          };
          bilgiYerlestir();
        }
      }else{
        bas.textContent=T('Bot nerede konuşsun?','Where should the bot talk?');
        kutu.appendChild(anahtar(T('Web sitemde göster','Show on my website'),w.webAktif,function(v){w.webAktif=v;alanK.kok.hidden=!v}));
        var alanK=cipAlan({etiket:T('Sitenin alan adı','Your site\'s domain'),yer:T('ornek.com','example.com'),max:SN.ALAN,maxUz:253,alanAdi:true,ekleAd:T('Alan adı ekle','Add domain'),
          ipucu:T('Bot yalnız bu alan adlarında çalışır. Alt alan adları için *.ornek.com yaz. Enter ile ekle.','The bot only runs on these domains. Use *.example.com for subdomains. Press Enter to add.'),
          al:function(){return w.alanlar},yaz:function(l){w.alanlar=l}});
        alanK.kok.hidden=!w.webAktif;
        kutu.appendChild(alanK.kok);
        /* C9 A-08/2 (K7): Instagram yakındayken not "açarsın" demez; açıkken metin aynı */
        kutu.appendChild(h('div',{class:'cb-not'},ikon('sohbet'),h('p',{text:S.igAcik?T('Instagram DM bağlantısını bot oluştuktan sonra Kanallar sekmesinden açarsın.','You can turn on Instagram DMs from the Channels tab after the bot is created.')
          :T('Instagram DM yakında. Açılınca Kanallar sekmesinden bağlayabilirsin.','Instagram DMs are coming soon. Once they’re available, connect them in the Channels tab.')})));
      }
      /* C9 A-03/2: ≤768'de çubuk alt sekme çubuğunun (+ safe-area, çerez bandı) üstüne yapışır; Geri ikincil (çizgi), İleri tek birincil.
         Editörün kayıt çubuğu (.cb-alt-cubuk) sihirbazda yok: ekranda tek yapışkan alt çubuk kalır */
      var alt=R.sihAlt=h('div',{class:'cb-sih-alt'});
      if(w.adim>1)alt.appendChild(dugme('btn-cizgi',T('Geri','Back'),function(){w.adim--;ciz(true)}));
      else if(vazgecilir)alt.appendChild(dugme('btn-metin',T('Vazgeç','Cancel'),function(){botYukle(S.bot?S.bot.id:S.botlar[0].id)}));
      var ana=dugme('btn-ana',w.adim<3?T('İleri','Next'):T('Botu oluştur','Create bot'),function(b){ileri(b)},{'data-birincil':''});
      alt.appendChild(ana);
      kutu.appendChild(alt);
      if(odak)bas.focus();
      function ileri(btn){
        if(w.adim===1){
          if(!w.ad.trim()){alanHata(a.inp,a.hata,nedenMetni('bos','ad'));return}
          w.adim=2;ciz(true);return;
        }
        if(w.adim===2){
          /* C10 A-06/2a: E-ticaret paketi seçiliyse mağaza adı istemcide zorunlu (hata alanın altında) */
          if(w.sablon==='eticaret'&&!magazaDogrula(pkf))return;
          w.adim=3;ciz(true);return;
        }
        /* C4 Y1: yazılıp Ekle'ye basılmamış alan adı önce eklenir; geçersizse hata alanın altında kalır */
        if(w.webAktif){
          if(!alanK.ekleIt(true)){alanK.inp.focus();return}
          if(!w.alanlar.length){alanHata(alanK.inp,alanK.hata,nedenMetni('bos','web.alanlar'));return}
        }
        olustur(btn||ana);
      }
    }
    function olustur(btn){
      var geri=api.mesgul(btn,T('Oluşturuluyor…','Creating…'));
      var eti=w.sablon==='eticaret'&&paketVar();
      istek('/gen/bot','POST',{ad:w.ad.trim(),mod:w.mod,dil:EN?'en':'tr',sablon:eti?'bos':(w.sablon==='eticaret'?'genel':w.sablon)}).then(function(j){
        if(!j.ok){geri();
          if(j.error==='invalid'){geriBildir(T('Bot adını kontrol et.','Check the bot name.'),'hata');w.adim=1;ciz(true);return}
          if(j.kota)S.kota=j.kota;eylemHata(j);return}
        if(j.kota)S.kota=j.kota;
        var bot=j.bot,ek={};
        if(w.mod!=='hazir'&&w.bilgi.trim())ek.ai={persona:(bot.ai&&bot.ai.persona)||'',ton:(bot.ai&&bot.ai.ton!=null)?bot.ai.ton:50,bilgi:w.bilgi};
        if(w.alanlar.length)ek.web={aktif:!!w.webAktif,alanlar:w.alanlar,gorunum:(bot.web&&bot.web.gorunum)||{renk:'#4f46e5',konum:'sag',baslik:''}};
        if(eti){var pk=PK().doldur(EN?'en':'tr',w.paket,w.sektor);ek.karsilama=pk.karsilama;ek.niyetler=pk.niyetler;ek.menu=pk.menu}
        /* İnceleme 3: ayarlar kaydedilemediyse yalnız "Bot oluştu ama …" görünür; çelişen "Bot hazır" toast'u çıkmaz.
           C17 A-10/1: Cevaplar'ın üstünde bir kez "Botun hazır — iki adım kaldı" kartı (adimKartKur); başarıda odak kartın başlığına,
           ayrı "Bot hazır" toast'u yalnız kart çizilemediyse. İnceleme 3: editorCiz sekmeyi adresten ya da smc-cb-sekme'den okur; son
           ziyarette Kanallar'da kalan kullanıcıda kart çıksın diye ikisi de önce Cevaplar'a çekilir (sekmeSec ile aynı yazım) */
        var son=function(b2,sessiz){geri();listeGuncelle(b2);S.sekme='cevaplar';lsYaz('smc-cb-sekme','cevaplar');
          if(!ORNEK&&window.history&&history.replaceState){try{history.replaceState(null,'','#cevaplar')}catch(e){}}
          lsYaz(ILK_LS+b2.id,'ac');botYukleHazir(b2);
          if(!sessiz){if(R.adimBas&&gorunur(R.adimBas))R.adimBas.focus();else geriBildir(T('Bot hazır. Önizlemeden hemen deneyebilirsin.','Your bot is ready. Try it in the preview.'),'ok')}};
        if(!Object.keys(ek).length){son(bot);return}
        istek('/gen/bot/'+bot.id,'POST',Object.assign({surum:bot.surum},ek)).then(function(j2){
          if(j2.ok){son(j2.bot);return}
          son(bot,true);geriBildir(eti?T('Bot oluştu ama e-ticaret cevapları kaydedilemedi; Hazır cevaplar bölümünden "E-ticaret paketini ekle" ile tekrar ekle.','The bot was created but the e-commerce replies were not saved; add them again with "Add the e-commerce pack" under Quick replies.'):T('Bot oluştu ama bazı ayarlar kaydedilemedi; Kanallar ve AI sekmelerinden tamamla.','The bot was created but some settings were not saved; finish them in the Channels and AI tabs.'),'hata');
        });
      });
    }
  }
  function botYukleHazir(b){
    geriToastKapat();S.bot=kopyala(b);S.tas=kopyala(b);S.acik={};S.test=[];KZ.durdu=false;KZ.son='';KZ.kayitZaman=0;KZ.birak=false;KZ.eksik=0;KZ.sorun=false;
    S.gelen.secili=null;S.gelen.detay=null;S.gelen.liste=[];S.gelen.devam=false;S.gelen.durum=null;S.gelen.ara='';S.gelen.leadler=[];S.ist.veri=null;
    lsYaz('smc-cb-bot',String(b.id));editorCiz();
  }

  /* =====================================================================
   * FORM PARÇALARI
   * ===================================================================== */
  function sayac(n,max,binlik){var t=binlik?sayi(n)+' / '+sayi(max):n+' / '+max;return t}
  /* o: {etiket, tur, deger, max, yer, ipucu, alan, giris(v), binlik, tip, satir, sayacEsik, sinif}
     C10 A-06/3: sayacEsik → sayaç yalnız %90 eşiğinden sonra görünür (ipucu yoksa alt satır da gizli; boş satır yer kaplamaz) */
  function alanKutu(o){
    var id=yid('a'),hid=id+'-hata',iid=id+'-ip';
    var inp=h(o.tur==='textarea'?'textarea':'input',{class:'kutu',id:id,type:o.tur==='textarea'?null:(o.tip||'text'),
      maxlength:o.max||null,placeholder:o.yer||null,rows:o.satir||null,autocomplete:o.tur==='textarea'?null:'off',
      'aria-describedby':(o.ipucu?iid+' ':'')+hid});
    inp.value=o.deger||'';
    var sy=o.max?h('span',{class:'sayac','aria-hidden':'true'}):null;
    var ipE=o.ipucu?h('span',{class:'ipucu',id:iid,text:o.ipucu}):null;
    var altE=(o.ipucu||sy)?h('div',{class:'alan-alt'},ipE||h('span'),sy):null;
    function syGuncelle(){if(!sy)return;var n=inp.value.length,esik=n>=o.max*0.9;sy.textContent=sayac(n,o.max,o.binlik);sy.classList.toggle('sayac-uyari',esik);
      if(o.sayacEsik){sy.hidden=!esik;if(!o.ipucu)altE.hidden=!esik}}
    syGuncelle();
    inp.addEventListener('input',function(){syGuncelle();hataSil(inp);if(o.giris)o.giris(inp.value)});
    var hataEl=h('p',{class:'alan-hata',id:hid});
    /* C4 A-03/4: girdi → hata → ipucu/sayaç (hata alanın hemen altında; boşken :empty gizli) */
    var kokE=h('div',{class:'alan-k'+(o.sinif?' '+o.sinif:'')},h('label',{class:'etiket','for':id,text:o.etiket}),inp,hataEl,altE);
    if(o.alan)kaydetAlan(o.alan,inp,hataEl);
    return {kok:kokE,inp:inp,hata:hataEl,ip:ipE};
  }
  function kaydetAlan(yol,inp,hataEl){ALAN[yol]={i:inp,h:hataEl}}
  /* C4 A-03/4: alan altı hata — metin alanın hata satırına, aria-invalid, odak alana. Odak zaten alandaysa (Enter) canlı bölge okur.
     C10: alan açık bir modal diyalogdaysa body'deki canlı bölge inert kalır (okunmaz); diyalogun kendi bölgesine (dlg.cbCanli) yazılır */
  function alanHata(inp,hataEl,m){
    if(hataEl)hataEl.textContent=m;inp.setAttribute('aria-invalid','true');
    if(d.activeElement!==inp){inp.focus();return}
    for(var x=inp.parentNode;x;x=x.parentNode)if(x.tagName==='DIALOG'&&x.open&&x.cbCanli){
      var c=x.cbCanli;c.textContent='';setTimeout(function(){c.textContent=m},30);return;
    }
    canliDuyur(m);
  }
  function hataSil(inp){if(inp.getAttribute('aria-invalid')){inp.removeAttribute('aria-invalid');var x=d.getElementById(inp.id+'-hata');if(x)x.textContent=''}}
  function anahtar(etiket,acik,fn,o){
    o=o||{};
    var inp=h('input',{type:'checkbox',role:'switch',class:'cb-anahtar-g',checked:acik,'aria-describedby':o.tarif||null});
    inp.addEventListener('change',function(){fn(inp.checked,inp)});
    var l=h('label',{class:'cb-anahtar'+(o.kucuk?' cb-anahtar-k':'')},inp,h('span',{class:'cb-anahtar-iz','aria-hidden':'true'}),
      h('span',{class:o.gizliEtiket?'sr':'cb-anahtar-ad',text:etiket}));
    l.girdi=inp;
    return l;
  }
  function radyoKart(ad,deger,baslik,acik,secili,fn){
    var id=yid('r');
    var inp=h('input',{type:'radio',name:ad,id:id,value:deger,checked:secili,'aria-describedby':acik?id+'-a':null});
    inp.addEventListener('change',function(){if(inp.checked)fn(deger)});
    var isaret=ikon('tamam');isaret.setAttribute('class','cb-ikon cb-sec-isaret');
    return h('div',{class:'cb-radyo-kart'},inp,h('label',{'for':id},isaret,h('strong',{text:baslik}),acik?h('span',{id:id+'-a',text:acik}):null));
  }
  /* ---- E-ticaret paketi (assets/chatbot-paket.js; AI'sız, istemcide doldurulur) ---- */
  function PK(){return window.SMC_CB_PAKET}
  /* C15 B-2/3: paket/şablon yer tutucusu ([buraya yaz], [telefon / e-posta yaz], [write here]) paketin dışa açtığı tek düzenli
     ifadeyle bulunur (chatbot-paket.js YER_TUTUCU_RE; kopya yok). Paket yüklenmediyse işaret de yok. Cevap ya da adında arar */
  function yerVar(n){var p=PK(),re=p&&p.YER_TUTUCU_RE;if(!re||!re.test||!n)return false;return re.test(String(n.cevap||''))||re.test(String(n.ad||''))}
  function paketVar(){var p=PK();return !!(p&&typeof p.doldur==='function'&&typeof p.alanlar==='function')}
  function paketSektorler(dil){
    var x=PK().sektorler?PK().sektorler(dil):null;if(!x)return [];
    if(Array.isArray(x))return x.map(function(o){return typeof o==='string'?{k:o,ad:o}:{k:o.k||o.a||o.id,ad:o.ad||o.etiket||o.k}}).filter(function(o){return o.k});
    return Object.keys(x).map(function(k){var v=x[k];return {k:k,ad:(v&&v.ad)||k}});
  }
  /* deger: {alan:değer} (yerinde güncellenir), sektor: seçili sektör anahtarları dizisi (yerinde güncellenir),
     durum: {digerAcik} arayüz durumu (yeniden çizimde korunur). Dönen kökte kap.magaza = {inp, hata} (zorunlu alan, C10 A-06/2a).
     C10 A-06/1: paketin temel:1 işaretli 4 alanı görünür, kalanlar kapalı "Diğer mağaza bilgileri (n)" içinde (içlerinden biri
     doluysa ya da önceden açıldıysa açık gelir). A-06/3: sayaç %90'dan sonra; uzun alanlar (url dışı, en az 100 karakter) satırın
     tamamını kaplar, her grupta kısalar önce gelir (görsel sıra = Tab sırası). A-06/4: sektörler ck-onay onay kutusu ızgarası
     (kapalı "Sektöre özel cevaplar (isteğe bağlı)" içinde; 390'da adım 2 ≤1300 px).
     A-06/5: yer tutucu örnekleri "Ör." ile başlar (paketteki "ör." yalnız gösterimde büyür). */
  function paketForm(deger,sektor,dil,durum){
    durum=durum||{};
    var kap=h('div',{class:'cb-paket'});
    var bid=yid('pk');
    kap.appendChild(h('h3',{class:'cb-alt-baslik',id:bid,text:T('Mağaza bilgileri','Store details')}));
    kap.appendChild(h('p',{class:'ipucu',text:T('Boş bıraktığın yerler [buraya yaz] olarak kalır; sonra Hazır cevaplar listesinden doldurursun.','Anything left blank stays as [write here]; you can fill it in later under Quick replies.')}));
    var al=PK().alanlar(dil),temel=al.filter(function(a){return a.temel}),diger=al.filter(function(a){return !a.temel});
    function uzunMu(a){return a.tur!=='url'&&a.max>=100}
    function grup(l,o2){
      var g=h('div',Object.assign({class:'cb-paket-alanlar',role:'group'},o2));
      l.filter(function(a){return !uzunMu(a)}).concat(l.filter(uzunMu)).forEach(function(a){
        var k=alanKutu({etiket:a.etiket,deger:deger[a.a]||'',max:a.max,yer:String(a.yer||'').replace(/^ör\. /,'Ör. '),tip:a.tur==='url'?'url':null,
          ipucu:a.ipucu||null,sayacEsik:true,sinif:uzunMu(a)?'cb-paket-uzun':null,giris:function(v){deger[a.a]=v}});
        if(a.a==='magaza')kap.magaza=k;
        g.appendChild(k.kok);
      });
      return g;
    }
    kap.appendChild(grup(temel,{'aria-labelledby':bid}));
    if(diger.length){
      var dAd=f(T('Diğer mağaza bilgileri ({n})','More store details ({n})'),{n:diger.length});
      var dt=h('details',{class:'cb-sih-yedek cb-paket-diger'},h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:dAd}),ikon('asagi')));
      dt.open=!!durum.digerAcik||diger.some(function(a){return String(deger[a.a]||'').trim()});
      dt.addEventListener('toggle',function(){durum.digerAcik=dt.open});
      dt.appendChild(grup(diger,{'aria-label':dAd}));
      kap.appendChild(dt);
    }
    var sk=paketSektorler(dil);
    if(sk.length){
      /* sektörler de isteğe bağlı: kapalı details (seçim varsa ya da açıldıysa açık); özet seçilenleri adıyla gösterir. Gizli legend
         grubu adlandırır (özet adı ikinci kez okunmaz, C9 deseni) */
      var sAd=T('Sektöre özel cevaplar (isteğe bağlı)','Industry replies (optional)');
      var sOzet=h('span',{class:'cb-sih-yedek-sec'});
      var sOz=function(){sOzet.textContent=sk.filter(function(o){return sektor.indexOf(o.k)>=0}).map(function(o){return o.ad}).join(', ')};
      var sd=h('details',{class:'cb-sih-yedek cb-paket-sektor-d'},h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:sAd}),sOzet,ikon('asagi')));
      sd.open=!!durum.sektorAcik||sk.some(function(o){return sektor.indexOf(o.k)>=0});
      sd.addEventListener('toggle',function(){durum.sektorAcik=sd.open});
      var fs=h('fieldset',{class:'secim-grup cb-paket-sektor'},h('legend',{class:'sr',text:sAd}));
      var sr=h('div',{class:'cb-paket-onaylar'});
      sk.forEach(function(o){
        var inp=h('input',{type:'checkbox',value:o.k,checked:sektor.indexOf(o.k)>=0});
        inp.addEventListener('change',function(){
          var i=sektor.indexOf(o.k);if(inp.checked&&i<0)sektor.push(o.k);else if(!inp.checked&&i>=0)sektor.splice(i,1);sOz();
        });
        sr.appendChild(h('label',{class:'ck-onay'},inp,h('span',{text:o.ad})));
      });
      sOz();
      fs.appendChild(sr);sd.appendChild(fs);kap.appendChild(sd);
    }
    return kap;
  }
  /* C10 A-06/2a: e-ticaret paketinde mağaza adı zorunlu (karşılama mesajı ve cevaplar onu kullanır). Boşsa hata alanın altında
     (C4 alanHata: aria-invalid + odak); alan kapalı bir details içindeyse önce açılır. Döner: geçerli mi */
  function magazaDogrula(pf){
    var m=pf&&pf.magaza;if(!m||m.inp.value.trim())return true;
    for(var x=m.inp.parentNode;x;x=x.parentNode)if(x.tagName==='DETAILS'&&!x.open)x.open=true;
    alanHata(m.inp,m.hata,T('Mağaza adını yaz; karşılama mesajında ve cevaplarda görünür.','Enter your store name; it appears in the welcome message and replies.'));
    return false;
  }
  function segment(ad,etiket,secenekler,secili,fn,o){
    o=o||{};
    var lid=yid('s');
    var kap=h('div',{class:'cb-seg-kap'});
    if(etiket)kap.appendChild(h('span',{class:o.gizli?'sr':'etiket',id:lid,text:etiket}));
    var s=h('div',{class:'segment',role:'radiogroup','aria-labelledby':etiket?lid:null});
    secenekler.forEach(function(x){
      var id=yid('g');
      var inp=h('input',{type:'radio',name:ad,id:id,value:x.d,checked:x.d===secili});
      inp.addEventListener('change',function(){if(inp.checked)fn(x.d)});
      /* C11 inceleme B8: kısa ad (x.kisa) ≤560'ta görünür, tam ad ekran okuyucuya kalır (görünür ad tam adın başı: WCAG 2.5.3) */
      var lb=x.kisa?h('label',{'for':id},h('span',{class:'cb-seg-uzun',text:x.ad}),h('span',{class:'cb-seg-kisa','aria-hidden':'true',text:x.kisa})):h('label',{'for':id},x.ad);
      if(x.rozet)lb.appendChild(x.rozet);
      s.appendChild(h('span',{class:'secim'},inp,lb));
    });
    kap.appendChild(s);
    return kap;
  }
  function modSecici(secili,fn,onek){
    var kap=h('fieldset',{class:'secim-grup cb-mod'});
    kap.appendChild(h('legend',{text:T('Cevap modu','Answer mode')}));
    var ic=h('div',{class:'cb-kartlar cb-kartlar-3',role:'radiogroup','aria-label':T('Cevap modu','Answer mode')});
    MODLAR.forEach(function(m){ic.appendChild(radyoKart('cb-mod-'+onek,m.d,m.ad,m.acik,secili===m.d,fn))});
    kap.appendChild(ic);
    return kap;
  }
  /* Çip alanı. o:{etiket, yer, ipucu, max, maxUz, al(), yaz(l), alan, alanAdi} */
  function normAlan(v){
    v=String(v||'').trim().toLocaleLowerCase('en-US').replace(/^https?:\/\//,'');
    v=v.replace(/[/?#].*$/,'').replace(/:\d+$/,'').replace(/\.$/,'');
    var yildiz=v.indexOf('*.')===0;if(yildiz)v=v.slice(2);
    try{if(v&&v!=='localhost'&&!/^[a-z0-9.-]+$/.test(v))v=new URL('https://'+v).hostname}catch(e){}
    return (yildiz?'*.':'')+v;
  }
  function cipAlan(o){
    var id=yid('c'),hid=id+'-hata',iid=id+'-ip';
    var liste=h('ul',{class:'cb-cipler','aria-label':o.etiket});
    var inp=h('input',{class:'kutu cb-cip-giris',id:id,type:'text',maxlength:o.maxUz||null,placeholder:o.yer||'',autocomplete:'off',
      enterkeyhint:'done','aria-describedby':(o.ipucu?iid+' ':'')+hid});
    /* C15 B-2/4: Ekle girdinin sağında 44×44 (≤768/kaba) ikon düğme; ad ekran okuyucuda ve ipucunda (o.ekleAd) */
    var ekleAd=o.ekleAd||f(T('Ekle: {e}','Add: {e}'),{e:o.etiket});
    var ekleB=dugme('btn-cizgi cb-cip-ekle',null,function(){ekleIt()},{ik:'arti','aria-label':ekleAd,'data-ipucu':ekleAd});
    /* fareyle Ekle'ye basınca odak girdide kalır (blur ile çift ekleme ve odak kaybı yok) */
    ekleB.addEventListener('mousedown',function(e){e.preventDefault()});
    var sy=h('span',{class:'sayac'});
    var hataEl=h('p',{class:'alan-hata',id:hid});
    var nid=id+'-dolu',dN=h('p',{class:'ipucu cb-neden',id:nid,hidden:true,text:doluMetin(o.max)});
    function ciz(){
      bosalt(liste);var l=o.al();
      l.forEach(function(v,i){
        liste.appendChild(h('li',{class:'cb-cip'},h('span',{class:'cb-cip-m',text:v}),
          ikonDugme('kapat',f(T('Kaldır: {v}','Remove: {v}'),{v:v}),function(){
            var y=o.al().slice();y.splice(i,1);o.yaz(y);ciz();
            var sonraki=liste.querySelectorAll('button')[Math.min(i,y.length-1)];(sonraki||inp).focus();
          },'cb-cip-x')));
      });
      liste.hidden=!l.length;
      sy.textContent=l.length+' / '+o.max;sy.classList.toggle('sayac-uyari',l.length>=o.max);
      var dolu=l.length>=o.max;inp.disabled=dolu;ekleB.setAttribute('aria-disabled',dolu?'true':'false');
      dN.hidden=!dolu;dby(ekleB,nid,dolu);dby(inp,nid,dolu);
    }
    /* C4 Y1: sessiz = blur / İleri / Kaydet öncesi ekleme (odak yerinde kalır). Döner: true = eklendi ya da bekleyen yok,
       false = geçersiz (hata alanın altında, değer girdide kalır) */
    function ekleIt(sessiz){
      var v=o.alanAdi?normAlan(inp.value):inp.value.trim().replace(/\s+/g,' ');
      if(!v){if(!sessiz){hataEl.textContent='';inp.removeAttribute('aria-invalid')}return true}
      hataEl.textContent='';inp.removeAttribute('aria-invalid');
      var l=o.al().slice();
      var uyari='';
      if(l.length>=o.max)uyari=f(T('En çok {n} tane ekleyebilirsin.','You can add up to {n}.'),{n:o.max});
      else if(o.alanAdi&&!ALAN_RE.test(v))uyari=T('Geçerli bir alan adı yaz, ör. ornek.com','Enter a valid domain, e.g. example.com');
      else if(l.map(function(x){return x.toLocaleLowerCase(LOC)}).indexOf(v.toLocaleLowerCase(LOC))>=0)uyari=T('Bu zaten ekli.','Already added.');
      if(uyari){hataEl.textContent=uyari;inp.setAttribute('aria-invalid','true');return false}
      l.push(v);inp.value='';yaziVar=false;o.yaz(l);ciz();if(!sessiz)inp.focus();return true;
    }
    /* C4 Y1: alandan çıkınca yazılan değer eklenir. Pencere değişimi (d.hasFocus yok) sayılmaz; odak bir çipin Kaldır
       düğmesine gidiyorsa yeniden çizimden sonra aynı sıradaki düğmeye döner. Geçersizse o.gecersiz (editörde otomatik kayıt durumu) */
    function cikistaEkle(sira){
      if(!inp.isConnected||!inp.value.trim())return;
      if(ekleIt(true)){if(sira>=0)setTimeout(function(){var b=liste.querySelectorAll('button')[sira];if(b&&odakKayip())b.focus()},0)}
      else if(o.gecersiz)o.gecersiz();
    }
    inp.addEventListener('blur',function(e){
      if(!inp.value.trim()||!d.hasFocus())return;
      var hedef=e.relatedTarget,icerde=!!(hedef&&liste.contains(hedef));
      /* fare / dokunma: bırakınca ekle (C4 inceleme 1-2). Bir çipin Kaldır düğmesine basılıyorsa ekleme yok, yazı girdide kalır */
      if(BAS.an){if(!icerde)birakta(function(){cikistaEkle(-1)});return}
      cikistaEkle(icerde?Array.prototype.indexOf.call(liste.querySelectorAll('button'),hedef):-1);
    });
    inp.addEventListener('keydown',function(e){
      if(e.key==='Enter'||(o.alanAdi&&e.key===',')){e.preventDefault();ekleIt()}
      else if(e.key==='Backspace'&&!inp.value&&o.al().length){var b=liste.querySelectorAll('button');if(b.length)b[b.length-1].focus()}
    });
    /* C4 inceleme 3: girdide bekleyen yazı "Kaydedilmemiş değişiklik" sayılır; durum yalnız boş ↔ dolu geçişinde yazılır (her tuşta okunmaz) */
    var yaziVar=false;
    inp.addEventListener('input',function(){if(inp.getAttribute('aria-invalid')){inp.removeAttribute('aria-invalid');hataEl.textContent=''}
      var v=!!inp.value.trim();if(v!==yaziVar){yaziVar=v;if(S.bot&&R.ust&&R.ust.isConnected)durumYaz()}});
    ciz();
    var kokE=h('div',{class:'alan-k cb-cip-alan'},h('label',{class:'etiket','for':id,text:o.etiket}),liste,
      h('div',{class:'cb-cip-sira'},inp,ekleB),hataEl,
      h('div',{class:'alan-alt'},o.ipucu?h('span',{class:'ipucu',id:iid,text:o.ipucu}):h('span'),sy),dN);
    if(o.alan)kaydetAlan(o.alan,inp,hataEl);
    var cip={kok:kokE,inp:inp,ciz:ciz,hata:hataEl,ekleIt:ekleIt};
    CIP.push(cip);
    return cip;
  }

  /* Buton düzenleyici. o:{al(), yaz(l), yol, max, baslik, onIzle} */
  function hedefTur(h_){if(!h_)return 'menu';if(h_.indexOf('n:')===0)return h_;if(h_.indexOf('url:')===0)return 'url';return h_}
  /* C14 B-1/3: buton düzenleyici (karşılama menüsü ve cevap butonları). ≥561 tek satır [tutamaç][buton yazısı][ne yapsın?][⋯]: sütun
     başlıkları bir kez (aria-hidden), satır etiketleri ekran okuyucuda kalır (CSS görsel gizler). ≤560 yığılı, etiketler görünür, satırlar
     çizgiyle ayrılır. Sıra: tutamaçta ↑/↓ (niyetTasi deseni) ya da sürükle; ⋯ (kit ck-acilir + data-ck-acilir-liste, §2.5) Yukarı taşı,
     Aşağı taşı, ayraç, Kaldır (tehlike, en altta). Uçtaki taşı öğesi aria-disabled + nedeni okunur. Her sıra değişimi canlı duyurulur;
     odak taşınan satırın aynı denetimine (tutamaç ya da ⋯) döner. Kaldır onaysız, toast + Geri al (§2.4); odak aynı sıradaki satırın
     ⋯'sine, liste boşaldıysa "Buton ekle"ye. ALAN anahtarları (menu.0.etiket …) aynı */
  function butonDuzenleyici(o){
    var kap=h('div',{class:'cb-butonlar'});
    var oniz=h('div',{class:'cb-pil-sira','aria-label':T('Önizleme','Preview')});
    function adi(b,i){return (b&&b.etiket||'').trim()||f(T('Buton {n}','Button {n}'),{n:i+1})}
    function tasi(i,j,odakSinif){
      var y=o.al();if(j<0||j>=y.length||i===j)return;
      var x=y.splice(i,1)[0];y.splice(j,0,x);o.yaz(y);
      ciz({i:j,s:odakSinif||'.cb-buton-tut'});
      canliDuyur(f(T('{a}: {n}. sıraya taşındı','{a}: moved to position {n}'),{a:adi(x,j),n:j+1}));
    }
    /* C14 inceleme 3–4: kaldırma butonYigin'a yazılır (tek Geri al toast'u; düzenleyici ekrandan kalksa da geri konur) */
    function kaldir(i){
      var y=o.al();if(!y[i])return;var x=y.splice(i,1)[0],ad=adi(x,i),sh=o.sahip?o.sahip():S.tas;o.yaz(y);
      ciz(y.length?{i:Math.min(i,y.length-1),s:'.cb-buton-diger-b'}:-1);
      butonSil({ed:ed,k:sh&&sh!==S.tas?sh.k:null,alan:o.alan||'menu',max:o.max,i:i,b:x,ad:ad,odak:d.activeElement});
    }
    function ciz(odak,deg){
      bosalt(kap);
      var l=o.al();
      var ul=h('div',{class:'cb-buton-liste rows',role:'list'});
      l.forEach(function(b,i){
        var eid=yid('be'),sid=yid('bs'),uid2=yid('bu'),pid=yid('bm'),son=l.length-1;
        var et=h('input',{class:'kutu',id:eid,type:'text',maxlength:SN.ETIKET,value:b.etiket||'',placeholder:T('Buton yazısı','Button label'),
          'aria-describedby':eid+'-hata'});
        var tur=hedefTur(b.hedef);
        var sel=h('select',{class:'kutu',id:sid,'aria-describedby':sid+'-hata'});
        var ng=h('optgroup',{label:T('Cevaba git','Go to reply')});
        (S.tas.niyetler||[]).forEach(function(n){ng.appendChild(h('option',{value:'n:'+n.k,text:n.ad||n.k}))});
        if(tur.indexOf('n:')===0&&!(S.tas.niyetler||[]).some(function(n){return 'n:'+n.k===tur}))ng.appendChild(h('option',{value:tur,text:T('(silinmiş cevap)','(deleted reply)')}));
        if(ng.children.length)sel.appendChild(ng);
        var eg=h('optgroup',{label:T('Eylem','Action')});
        [['lead',T('Bilgi bırak','Leave details')],['insan',T('İnsana bağlan','Talk to a human')],['menu',T('Menüyü göster','Show menu')],['url',T('Bağlantı URL','Link URL')]]
          .forEach(function(x){eg.appendChild(h('option',{value:x[0],text:x[1]}))});
        sel.appendChild(eg);
        sel.value=tur;
        var url=h('input',{class:'kutu',id:uid2,type:'url',inputmode:'url',placeholder:'https://',maxlength:304,
          value:b.hedef&&b.hedef.indexOf('url:')===0?b.hedef.slice(4):'','aria-label':T('Bağlantı adresi','Link address'),'aria-describedby':uid2+'-hata'});
        var urlK=h('div',{class:'cb-buton-url'},url,h('p',{class:'alan-hata',id:uid2+'-hata'}));
        urlK.hidden=tur!=='url';
        sel.addEventListener('change',function(){hataSil(sel);var y=o.al();var v=sel.value;
          if(v==='url'){y[i].hedef='url:'+(url.value.trim()||'');urlK.hidden=false;url.focus()}else{y[i].hedef=v;urlK.hidden=true}
          o.yaz(y);pilCiz()});
        url.addEventListener('input',function(){hataSil(url);var y=o.al();y[i].hedef='url:'+url.value.trim();o.yaz(y);pilCiz()});
        var tutAd=function(a){return f(T('Taşı: {a}. Ok tuşlarıyla sırasını değiştir.','Move: {a}. Use arrow keys to reorder.'),{a:a})};
        var digAd=function(a){return f(T('Buton işlemleri: {a}','Button actions: {a}'),{a:a})};
        var tut=h('button',{type:'button',class:'cb-ikon-d cb-tut cb-buton-tut','aria-label':tutAd(adi(b,i))},ikon('tut'));
        tut.addEventListener('keydown',function(e){if(e.key==='ArrowUp'){e.preventDefault();tasi(i,i-1)}else if(e.key==='ArrowDown'){e.preventDefault();tasi(i,i+1)}});
        var dB=h('button',{type:'button',class:'cb-ikon-d cb-buton-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false',
          'aria-label':digAd(adi(b,i)),'data-ipucu':T('Taşı ya da kaldır','Move or remove')},ikon('daha'));
        function mo(ik,metin,islem,fn,neden,cls){var x=h('button',{type:'button',class:'ck-acilir__oge'+(cls?' '+cls:''),'data-islem':islem},ikon(ik),h('span',{text:metin}));
          if(neden){x.setAttribute('aria-disabled','true');x.appendChild(sr(neden))}
          x.addEventListener('click',function(e){if(!api.bosMu(x))fn(x,e)});return x}
        var pan=h('div',{class:'ck-acilir__panel cb-diger-panel',id:pid},
          h('ul',{class:'ck-acilir__liste','aria-label':digAd(adi(b,i))},
            h('li',null,mo('yukari',T('Yukarı taşı','Move up'),'yukari',function(){tasi(i,i-1,'.cb-buton-diger-b')},i===0?T(', zaten en üstte',', already at the top'):null)),
            h('li',null,mo('asagi',T('Aşağı taşı','Move down'),'asagi',function(){tasi(i,i+1,'.cb-buton-diger-b')},i===son?T(', zaten en altta',', already at the bottom'):null))),
          h('hr',{class:'ck-acilir__ayrac'}),
          h('ul',{class:'ck-acilir__liste'},h('li',null,mo('cop',T('Kaldır','Remove'),'kaldir',function(){kaldir(i)},null,'ck-acilir__oge--tehlike'))));
        pan.hidden=true;
        et.addEventListener('input',function(){hataSil(et);var y=o.al();y[i].etiket=et.value;o.yaz(y);
          var a=adi(y[i],i);tut.setAttribute('aria-label',tutAd(a));dB.setAttribute('aria-label',digAd(a));pilCiz()});
        var li=h('div',{class:'cb-buton-sat',role:'listitem'},tut,
          h('div',{class:'alan-k cb-be'},h('label',{class:'etiket','for':eid},d.createTextNode(f(T('Buton {n}','Button {n}'),{n:i+1})),sr(T(': Buton yazısı',': Button label'))),et,h('p',{class:'alan-hata',id:eid+'-hata'})),
          h('div',{class:'alan-k cb-bh'},h('label',{class:'etiket','for':sid},sr(f(T('Buton {n}: ','Button {n}: '),{n:i+1})),d.createTextNode(T('Ne yapsın?','What it does'))),sel,h('p',{class:'alan-hata',id:sid+'-hata'})),
          h('div',{class:'ck-acilir cb-buton-diger'},dB,pan),
          urlK);
        suruklemeKur(tut,li,i,{liste:ul,sinif:'cb-buton-sat',tasi:function(a,z){tasi(a,z)},iptal:function(){ciz(null,false)}});
        ul.appendChild(li);
        kaydetAlan(o.yol+'.'+i+'.etiket',et,d.createElement('p'));
        ALAN[o.yol+'.'+i+'.etiket'].h=li.querySelector('#'+eid+'-hata');
        kaydetAlan(o.yol+'.'+i+'.hedef',tur==='url'?url:sel,tur==='url'?urlK.querySelector('.alan-hata'):li.querySelector('#'+sid+'-hata'));
      });
      if(l.length){
        kap.appendChild(h('div',{class:'cb-buton-bas','aria-hidden':'true'},h('span'),h('span',{text:T('Buton yazısı','Button label')}),h('span',{text:T('Ne yapsın?','What it does')}),h('span')));
        kap.appendChild(ul);
      }
      var ekleB=dugme('btn-cizgi btn-kucuk',T('Buton ekle','Add button'),function(){
        var y=o.al();if(y.length>=o.max)return;
        var ilk=(S.tas.niyetler||[])[0];
        y.push({etiket:'',hedef:ilk?'n:'+ilk.k:'insan'});o.yaz(y);ciz(y.length-1);
      },{ik:'arti'});
      var bDolu=l.length>=o.max,bNid=yid('bdolu');
      if(bDolu){ekleB.setAttribute('aria-disabled','true');dby(ekleB,bNid,true)}
      var hataG=h('p',{class:'alan-hata',id:yid('bg')});
      kaydetAlan(o.yol,ekleB,hataG);
      kap.appendChild(h('div',{class:'cb-buton-alt'},ekleB,h('span',{class:'sayac',text:l.length+' / '+o.max})));
      if(bDolu)kap.appendChild(h('p',{class:'ipucu cb-neden',id:bNid,text:doluMetin(o.max)}));
      kap.appendChild(hataG);
      if(o.onIzle!==false)kap.appendChild(oniz);
      var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(kap);
      pilCiz(deg);
      if(odak&&typeof odak==='object'){var s=ul.children[odak.i],x=s&&s.querySelector(odak.s);if(x)x.focus()}
      else if(odak!=null&&odak>=0){var t=kap.querySelectorAll('.cb-buton-sat input[type=text]')[odak];if(t)t.focus()}
      else if(odak===-1)ekleB.focus();
    }
    function pilCiz(deg){
      bosalt(oniz);
      var l=o.al();
      oniz.hidden=!l.length;
      l.forEach(function(b){oniz.appendChild(pil(b))});
      if(deg===false)return;
      if(o.degisti)o.degisti();
      degisti();
    }
    var ed={kok:kap,kap:kap,ciz:function(){ciz(null,false)},yenile:function(){ciz()}};
    ciz(null,false);
    return ed;
  }
  /* C14 inceleme 3–4: menü ve cevap butonu kaldırmaları TEK Geri al toast'unda toplanır (niyetSil deseni): "2 buton kaldırıldı".
     Yeni kaldırmada eski toast kapanır, kayıt yığına eklenir; kalıcı toast en çok 3 (cevap silme + buton kaldırma + hata) = kit sınırı,
     Geri al sessizce düşmez. Geri al hepsini sondan başlayarak eski sırasına koyar. Veri S.tas'tan çözülür (menü ya da k'sı aynı cevap):
     sekme değişse, kart kapansa ya da bölüm yeniden çizilse de geri konur ve Cevaplar'da görünür. Bot değiştiyse, cevap silindiyse ya
     da liste dolduysa geri konamayan kayıt nedeniyle söylenir. r:{ed,k,alan,max,i,b,ad,odak} */
  var butonYigin=null;
  function butonSil(r){
    var tas=S.tas,y=butonYigin,te=y&&y.t&&y.t.el;
    if(!y||y.bitti||y.tas!==tas||!te||!te.isConnected||te.hasAttribute('data-cikis'))y=butonYigin={tas:tas,l:[],t:null};
    y.l.push(r);
    var m=y.l.length===1?f(T('“{a}” butonu kaldırıldı.','“{a}” button removed.'),{a:r.ad}):f(T('{n} buton kaldırıldı.','{n} buttons removed.'),{n:sayi(y.l.length)});
    var eski=y.t,tok={};y.tok=tok;
    if(eski){try{eski.kapat()}catch(e){}}
    y.t=geriBildir(m,'ok',{ad:T('Geri al','Undo'),odak:r.odak,fn:function(){butonGeriAl(y,tok)}});
    if(!y.t)canliDuyur(m);
  }
  function butonGeriAl(y,tok){
    if(y.bitti||y.tok!==tok)return;y.bitti=true;if(butonYigin===y)butonYigin=null;
    var tas=y.tas;
    if(S.tas!==tas){geriBildir(T('Bot değiştiği için bu kaldırma geri alınamadı.','This removal can\'t be undone because the bot changed.'),'uyari');return}
    var gelen=[],yok=0,dolu=0,max=0;
    y.l.slice().reverse().forEach(function(r){
      var sh=r.k==null?tas:(tas.niyetler||[]).filter(function(n){return n.k===r.k})[0];
      if(!sh){yok++;return}
      var a=Array.isArray(sh[r.alan])?sh[r.alan].slice():[];
      if(a.length>=r.max){dolu++;max=r.max;return}
      r.yer=Math.min(r.i,a.length);a.splice(r.yer,0,r.b);sh[r.alan]=a;gelen.push(r);
    });
    var neden=yok?T('Ait olduğu cevap silindi.','The reply it belonged to was deleted.'):dolu?f(T('Liste dolu: en çok {n} buton olabilir.','The list is full: up to {n} buttons.'),{n:max}):'';
    if(!gelen.length){geriBildir(y.l.length===1?f(T('“{a}” butonu geri konamadı. {s}','“{a}” button couldn\'t be restored. {s}'),{a:y.l[0].ad,s:neden}):
      f(T('Butonlar geri konamadı. {s}','The buttons couldn\'t be restored. {s}'),{s:neden}),'uyari');return}
    var son=gelen[gelen.length-1];
    if(gelen.every(function(r){return r.ed.kap.isConnected})){
      var l=[];gelen.forEach(function(r){if(l.indexOf(r.ed)<0)l.push(r.ed)});l.forEach(function(e){e.yenile()});
    }else{
      /* düzenleyici ekrandan kalktı: cevap kartı açılır, Cevaplar yeniden çizilir (başka sekmedeyse oraya geçilir) */
      gelen.forEach(function(r){if(r.k!=null)S.acik[r.k]=true});
      if(S.sekme!=='cevaplar'&&sekmeBirak('cevaplar'))sekmeSec('cevaplar',false);
      else{niyetListeCiz();if(R.menuEd)R.menuEd.ciz();karsilamaOnizle();if(R.karsBolum)R.karsBolum.ozetYaz()}
      degisti();
    }
    var kap=son.ed.kap.isConnected?son.ed.kap:son.k==null?R.menuEd&&R.menuEd.kok:R.niyetListe&&R.niyetListe.querySelector('[data-k="'+css(son.k)+'"] .cb-butonlar');
    var sat=kap&&kap.isConnected&&kap.querySelectorAll('.cb-buton-sat')[son.yer],x=sat&&sat.querySelector('.cb-buton-diger-b');
    if(x&&S.sekme==='cevaplar'){bolumAcik(x);x.focus()}
    canliDuyur(gelen.length===1?f(T('“{a}” butonu geri geldi.','“{a}” button is back.'),{a:son.ad}):f(T('{n} buton geri geldi.','{n} buttons are back.'),{n:sayi(gelen.length)}));
    if(neden)geriBildir(f(T('{n} buton geri konamadı: {s}','{n} couldn\'t be restored: {s}'),{n:sayi(yok+dolu),s:neden}),'uyari');
  }
  function pil(b){
    var url=b.hedef&&b.hedef.indexOf('url:')===0;
    return h('span',{class:'cb-pil'+(url?' cb-pil-url':'')},b.etiket||T('(yazısız)','(no label)'),
      url?h('span',{class:'cb-pil-not',text:T("Instagram'da görünmez","Hidden on Instagram")}):null);
  }

  /* =====================================================================
   * DOĞRULAMA (yerel; sunucu botDogrula ile aynı kurallar)
   * ===================================================================== */
  function dogrulaButonlar(l,yol,max,ks,e){
    if(!Array.isArray(l))return;
    if(l.length>max)e(yol,'fazla');
    l.forEach(function(b,i){
      var et=(b.etiket||'').trim();
      if(!et)e(yol+'.'+i+'.etiket','bos');else if(et.length>SN.ETIKET)e(yol+'.'+i+'.etiket','uzun');
      if(!HEDEF_RE.test(b.hedef||''))e(yol+'.'+i+'.hedef',(b.hedef||'')==='url:'?'bos':'bicim');
      else if(b.hedef.indexOf('n:')===0&&ks.indexOf(b.hedef.slice(2))<0)e(yol+'.'+i+'.hedef','baglanti');
    });
  }
  /* sunucu form-worker/src/chatbot-kural.js BILDIRIM_RE ile aynı */
  var EPOSTA_RE=/^[^\s@<>",;:()\[\]\\]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/;
  function dogrula(b,anahtarlar){
    var hl=[];function e(a,n){hl.push({alan:a,neden:n})}
    var has=function(k){return !anahtarlar||anahtarlar.indexOf(k)>=0};
    var ks=(b.niyetler||[]).map(function(n){return n.k});
    if(has('ad')){var ad=(b.ad||'').trim();if(!ad)e('ad','bos');else if(ad.length>SN.AD)e('ad','uzun')}
    if(has('bildirim_eposta')&&b.bildirim_eposta!=null){var be=String(b.bildirim_eposta).trim();
      if(be.length>254)e('bildirim_eposta','uzun');else if(be&&!EPOSTA_RE.test(be))e('bildirim_eposta','bicim');}
    [['karsilama',SN.KARSILAMA],['geri_donus',SN.GERI],['devir_mesaji',SN.DEVIR]].forEach(function(x){if(has(x[0])&&(b[x[0]]||'').length>x[1])e(x[0],'uzun')});
    if(has('menu'))dogrulaButonlar(b.menu||[],'menu',SN.MENU,ks,e);
    if(has('niyetler')){
      var l=b.niyetler||[];
      if(l.length>SN.NIYET)e('niyetler','fazla');
      var gor={};
      l.forEach(function(n,i){
        var y='niyetler.'+i;
        if(!K_RE.test(n.k||''))e(y+'.k','bicim');else if(gor[n.k])e(y+'.k','tekrar');gor[n.k]=1;
        var ad=(n.ad||'').trim();if(!ad)e(y+'.ad','bos');else if(ad.length>SN.NIYET_AD)e(y+'.ad','uzun');
        var o=n.ornekler||[],a=n.anahtarlar||[];
        if(!o.length&&!a.length)e(y+'.ornekler','bos');
        if(o.length>SN.ORNEK)e(y+'.ornekler','fazla');if(a.length>SN.ANAHTAR)e(y+'.anahtarlar','fazla');
        var c=(n.cevap||'').trim();if(!c)e(y+'.cevap','bos');else if(c.length>SN.CEVAP)e(y+'.cevap','uzun');
        dogrulaButonlar(n.butonlar||[],y+'.butonlar',SN.BUTON,ks,e);
      });
      if(JSON.stringify(l).length>120000)e('niyetler','uzun');
    }
    if(has('ai')){var ai=b.ai||{};
      if((ai.persona||'').length>SN.PERSONA)e('ai.persona','uzun');
      if((ai.bilgi||'').length>SN.BILGI)e('ai.bilgi','uzun');}
    if(has('web')){var w=b.web||{},al=w.alanlar||[],g=w.gorunum||{};
      if(al.length>SN.ALAN)e('web.alanlar','fazla');
      if(w.aktif&&!al.length)e('web.alanlar','bos');
      al.forEach(function(x,i){if(!ALAN_RE.test(x))e('web.alanlar.'+i,'bicim')});
      if(g.renk&&!RENK_RE.test(g.renk))e('web.gorunum.renk','bicim');
      if((g.baslik||'').length>SN.BASLIK)e('web.gorunum.baslik','uzun');}
    return hl;
  }
  /* C4 B-7/4: alana özel, sihirbazla aynı dilde metin ("Botuna bir ad ver."); yol sıraları # olur (niyetler.3.ad → niyetler.#.ad).
     Eşleşmeyen alan/neden genel metne düşer. Sınırlar SN'den, sayı dile bağlı. */
  function nedenMetni(n,alan){
    var y=String(alan||'').replace(/\.\d+(?=\.|$)/g,'.#');
    var kar=function(ad,max){return f(T('{a} en çok {n} karakter olabilir.','{a} can be up to {n} characters.'),{a:ad,n:sayi(max)})};
    var ozel={
      'ad':{bos:T('Botuna bir ad ver.','Give your bot a name.'),uzun:kar(T('Bot adı','The bot name'),SN.AD)},
      'karsilama':{uzun:kar(T('Karşılama mesajı','The welcome message'),SN.KARSILAMA)},
      'geri_donus':{uzun:kar(T('Bu mesaj','This message'),SN.GERI)},
      'devir_mesaji':{uzun:kar(T('Bu mesaj','This message'),SN.DEVIR)},
      'bildirim_eposta':{bicim:T('Geçerli bir e-posta adresi yaz, ör. ornek@sirketin.com','Enter a valid email address, e.g. you@company.com'),uzun:kar(T('E-posta adresi','The email address'),254)},
      'niyetler':{fazla:f(T('En çok {n} hazır cevap ekleyebilirsin.','You can add up to {n} quick replies.'),{n:SN.NIYET})},
      'niyetler.#.ad':{bos:T('Bu cevaba bir ad ver.','Give this reply a name.'),uzun:kar(T('Cevap adı','The reply name'),SN.NIYET_AD)},
      'niyetler.#.ornekler':{bos:T('En az bir örnek soru ya da anahtar kelime ekle.','Add at least one sample question or keyword.'),fazla:f(T('En çok {n} örnek soru ekleyebilirsin.','You can add up to {n} sample questions.'),{n:SN.ORNEK})},
      'niyetler.#.anahtarlar':{fazla:f(T('En çok {n} anahtar kelime ekleyebilirsin.','You can add up to {n} keywords.'),{n:SN.ANAHTAR})},
      'niyetler.#.cevap':{bos:T('Botun bu soruya ne yazacağını yaz.','Write what the bot should reply.'),uzun:kar(T('Cevap','The reply'),SN.CEVAP)},
      'web.alanlar':{bos:T('En az bir alan adı ekle ya da web kanalını kapat.','Add at least one domain or turn off the web channel.'),fazla:f(T('En çok {n} alan adı ekleyebilirsin.','You can add up to {n} domains.'),{n:SN.ALAN})},
      'web.alanlar.#':{bicim:T('Geçerli bir alan adı yaz, ör. ornek.com','Enter a valid domain, e.g. example.com')},
      'web.gorunum.renk':{bicim:T('Renk kodunu 6 haneli yaz, ör. #4f46e5','Enter a 6-digit color code, e.g. #4f46e5')},
      'web.gorunum.baslik':{uzun:kar(T('Sohbet başlığı','The chat title'),SN.BASLIK)},
      'ai.persona':{uzun:kar('Persona',SN.PERSONA)},
      'ai.bilgi':{uzun:kar(T('Bilgi tabanı','The knowledge base'),SN.BILGI)}
    };
    /* menü ve cevap butonları aynı metni kullanır */
    var buton={bos:T('Butona bir ad ver.','Give the button a label.'),uzun:kar(T('Buton adı','The button label'),SN.ETIKET)};
    var hedef={bos:T('Bağlantı adresini yaz, ör. https://ornek.com','Enter the link address, e.g. https://example.com'),bicim:T('Bağlantı https:// ile başlamalı, ör. https://ornek.com','Links must start with https://, e.g. https://example.com')};
    var m=ozel[y]||(/(^|\.)(menu|butonlar)\.#\.etiket$/.test(y)?buton:/(^|\.)(menu|butonlar)\.#\.hedef$/.test(y)?hedef:null);
    if(m&&m[n])return m[n];
    return ({bos:T('Bu alan boş olamaz.','This field can\'t be empty.'),uzun:T('Bu alan çok uzun.','This is too long.'),
      bicim:T('Biçim geçersiz.','Invalid format.'),tekrar:T('Bu değer tekrar ediyor.','This value is duplicated.'),
      fazla:T('Sınırı aştın; birkaçını kaldır.','Over the limit; remove a few.'),bilinmeyen:T('Bilinmeyen değer.','Unknown value.'),
      baglanti:T('Bağlı olduğu cevap yok; başka bir hedef seç.','The linked reply no longer exists; pick another target.')})[n]||T('Bu alan eksik ya da çok uzun.','This field is missing or too long.');
  }
  function alanSekme(a){if(/^ai(\.|$)/.test(a))return 'ai';if(/^web(\.|$)/.test(a))return 'kanallar';if(/^(ad|mod|aktif)$/.test(a))return null;return 'cevaplar'}
  function alanBul(a){
    var p=a.split('.');
    while(p.length){var k=p.join('.');if(ALAN[k]&&ALAN[k].i.isConnected)return ALAN[k];p.pop()}
    return null;
  }
  function hatalariTemizle(){Object.keys(ALAN).forEach(function(k){var x=ALAN[k];if(x.i.getAttribute('aria-invalid')){x.i.removeAttribute('aria-invalid')}if(x.h&&x.h.isConnected)x.h.textContent=''})}
  /* C14: Bot adı ayar diyaloğunda (yalnız açıkken DOM'da). İlk hata oradaysa ve kullanıcı istediyse (Kaydet/Göster) diyalog açılır;
     kapalı bölümdeki alanın bölümü açılır (bolumAcik). Otomatik kayıtta hiçbir şey kendiliğinden açılmaz */
  var AYAR_ALAN={ad:1};
  function hatalariIsle(hl,odakla){
    hatalariTemizle();
    if(odakla&&hl.length&&AYAR_ALAN[hl[0].alan]&&!alanBul(hl[0].alan))botAyarAc(d.activeElement);
    var ilk=null,bulunamayan=[];
    hl.forEach(function(x,idx){
      var m=/^niyetler\.(\d+)/.exec(x.alan);
      if(m&&(odakla||idx===0)){var n=S.tas.niyetler[Number(m[1])];if(n&&!S.acik[n.k]){S.acik[n.k]=true;niyetKartYenile(Number(m[1]))}}
      /* C15: hatalı cevap süzgeçte gizliyse süzgeç temizlenir (kart görünür) */
      if(m&&odakla){var kc=R.niyetListe&&R.niyetListe.children[Number(m[1])];if(kc&&kc.hidden)niyetSuzTemizle()}
      var y=alanBul(x.alan);
      if(!y){bulunamayan.push(x);return}
      y.i.setAttribute('aria-invalid','true');if(y.h)y.h.textContent=nedenMetni(x.neden,x.alan);
      if(odakla)bolumAcik(y.i);
      if(odakla)for(var dx=y.i.parentNode;dx;dx=dx.parentNode)if(dx.tagName==='DETAILS'&&!dx.open)dx.open=true;
      if(!ilk)ilk={y:y,alan:x.alan};
    });
    if(odakla){
      var hedef=ilk?ilk.alan:(hl[0]&&hl[0].alan);var sk=hedef&&alanSekme(hedef);
      if(sk&&sk!==S.sekme)sekmeSec(sk,false);
      if(ilk){ilk=alanBul(ilk.alan)||ilk.y;setTimeout(function(){ilk.i.focus();if(ilk.i.scrollIntoView)ilk.i.scrollIntoView({block:'center'})},0)}
    }
    if(bulunamayan.length&&odakla)geriBildir(f(T('Kaydedilemedi: {a} — {n}','Not saved: {a} — {n}'),{a:alanAdi(bulunamayan[0].alan),n:nedenMetni(bulunamayan[0].neden,bulunamayan[0].alan)}),'hata');
  }
  function alanAdi(a){
    /* C14 B-1/4: sözlükteki adlar (anahtarlar = sunucu alan adları, değişmez) */
    var m={ad:T('Bot adı','Bot name'),karsilama:T('Karşılama mesajı','Welcome message'),geri_donus:T('Anlamadığında yazacağı mesaj','Message when it doesn\'t understand'),
      devir_mesaji:T('Ekibe aktarırken yazacağı mesaj','Message when handing off to your team'),bulunamazsa:T('Cevap bulunamadığında','When nothing matches'),menu:T('Menü butonları','Menu buttons'),bildirim_eposta:T('Bildirim e-postası','Notification email'),
      niyetler:T('Hazır cevaplar','Quick replies'),'ai.persona':'Persona','ai.bilgi':T('Bilgi tabanı','Knowledge base'),
      'web.alanlar':T('Alan adları','Domains'),'web.gorunum.renk':T('Renk','Color'),'web.gorunum.baslik':T('Sohbet başlığı','Chat title')};
    var p=a.split('.');while(p.length){var k=p.join('.');if(m[k])return m[k];p.pop()}return a;
  }

  /* =====================================================================
   * KAYIT (+ otomatik kayıt, SÖZLEŞME DIŞI)
   * ===================================================================== */
  function webSec(w){w=w||{};var g=w.gorunum||{};return {aktif:!!w.aktif,alanlar:(w.alanlar||[]).slice(),gorunum:{renk:g.renk||'#4f46e5',konum:g.konum||'sag',baslik:g.baslik||''}}}
  function aiSec(a){a=a||{};return {persona:a.persona||'',ton:a.ton==null?50:Number(a.ton),bilgi:a.bilgi||''}}
  function deger(b,k){return k==='web'?webSec(b.web):k==='ai'?aiSec(b.ai):b[k]}
  function farklar(){var o={};if(!S.bot||!S.tas)return o;UST.forEach(function(k){var a=deger(S.tas,k);if(!esit(a,deger(S.bot,k)))o[k]=kopyala(a)});return o}
  function kirli(){return Object.keys(farklar()).length>0}
  /* sunucudan gelen botu taslağa bindir: taban'dan sonra kullanıcının değiştirdiği üst alanlar korunur */
  function birlestir(b,taban){
    var yeni=S.tas,yeniden=false;
    UST.forEach(function(k){
      if(esit(deger(S.tas,k),deger(taban,k))){
        if(!esit(deger(S.tas,k),deger(b,k))){
          if(k==='web'){var w=webSec(b.web);yeni.web.aktif=w.aktif;yeni.web.alanlar=w.alanlar;yeni.web.gorunum=w.gorunum}
          else if(k==='ai'){yeni.ai=Object.assign({},yeni.ai,aiSec(b.ai))}
          else yeni[k]=kopyala(b[k]);
          yeniden=true;
        }
      }
    });
    yeni.surum=b.surum;yeni.ig=kopyala(b.ig||{});yeni.ozet=kopyala(b.ozet||{});yeni.updated_at=b.updated_at;
    if(!yeni.web)yeni.web={};yeni.web.anahtar=b.web&&b.web.anahtar;
    /* C21 inceleme: görülen alan adı izinli listeden çıkınca sunucu görülmeyi sıfırlar → "Sitende görüldü" satırı yedeğe döner */
    var gd=S.bot&&(S.bot.web_son_gorulme!==b.web_son_gorulme||S.bot.web_son_alan!==b.web_son_alan);
    S.bot=kopyala(b);
    if(gd&&R.kurSon&&R.kurSon.isConnected)kurSonYukle();
    return yeniden;
  }
  function degisti(){
    if(!S.bot)return;
    if(KZ.son==='eksik'||KZ.son==='hata')KZ.son='';
    durumYaz();
    ustGuncelle();
    testKarsilamaYenile();
    if(KZ.durdu)return;
    clearTimeout(KZ.t);
    KZ.t=setTimeout(function(){kaydet(false)},1500);
  }
  /* C4 Y1: çip girdilerinde bekleyen yazıyı ekler (elle kayıtta odaktaki de; otomatik kayıtta yazılmakta olan hariç).
     Döner: eklenemeyen (geçersiz) çip alanları */
  function cipBekleyen(odakDahil){
    CIP=CIP.filter(function(c){return c.inp.isConnected});
    return CIP.filter(function(c){return c.inp.value.trim()&&(odakDahil||c.inp!==d.activeElement)&&!c.ekleIt(true)});
  }
  function cipYaziliyor(){var a=d.activeElement;return !!(a&&a.classList&&a.classList.contains('cb-cip-giris')&&a.value.trim())}
  /* C4 inceleme 3: herhangi bir açık çip girdisinde eklenmemiş yazı var mı (durum satırı + sayfadan ayrılma uyarısı) */
  function cipBekliyor(){return CIP.some(function(c){return c.inp.isConnected&&!!c.inp.value.trim()})}
  function kaydet(elle){
    clearTimeout(KZ.t);
    if(!S.bot)return Promise.resolve(true);
    if(KZ.ucuyor){KZ.tekrar=true;return Promise.resolve(false)}
    /* C4 B-7/1: çakışmada aynı sürümle yeniden POST yok (yine 409 döner); Kaydet tek çıkış yolu olan uyarıya götürür */
    if(KZ.son==='cakisma'){durumYaz();if(elle)cakismaOdak();return Promise.resolve(false)}
    var cipH=cipBekleyen(elle);clearTimeout(KZ.t);
    var fk=farklar(),ks=Object.keys(fk);
    if(!ks.length&&!cipH.length){if(elle){KZ.son='kaydedildi';KZ.kayitZaman=Date.now()}durumYaz();return Promise.resolve(true)}
    if(KZ.durdu&&!elle){durumYaz();return Promise.resolve(false)}
    var hl=ks.length?dogrula(S.tas,ks):[];
    /* örnek soru yazılırken (Enter'sız) eksik denmez; alandan çıkınca eklenir, kayıt aynı süreyle yeniden denenir */
    if(!elle&&hl.length&&!cipH.length&&cipYaziliyor()){durumYaz();KZ.t=setTimeout(function(){kaydet(false)},1500);return Promise.resolve(false)}
    if(hl.length||cipH.length){KZ.son='eksik';KZ.eksik=hl.length+cipH.length;
      KZ.sorun=cipH.length>0||hl.some(function(x){return x.neden!=='bos'});durumYaz();
      if(elle){if(hl.length)hatalariIsle(hl,true);cipH.forEach(function(c){c.ekleIt(true)});if(!hl.length)cipH[0].inp.focus()}
      return Promise.resolve(false)}
    var taban=kopyala(S.tas),id=S.bot.id;
    KZ.ucuyor=true;KZ.son='';durumYaz();
    return istek('/gen/bot/'+id,'POST',Object.assign({surum:S.bot.surum},fk)).then(function(j){
      KZ.ucuyor=false;
      if(!S.bot||S.bot.id!==id)return false;
      if(j.ok&&j.bot){
        var yeniden=birlestir(j.bot,taban);
        KZ.son='kaydedildi';KZ.kayitZaman=Date.now();KZ.durdu=false;
        listeGuncelle(j.bot);
        if(R.ust&&R.ust.contains(d.activeElement))ustGuncelle();else ustCiz();
        if(yeniden)sekmeCiz();
        durumYaz();
        if(KZ.tekrar||kirli()){KZ.tekrar=false;if(kirli())KZ.t=setTimeout(function(){kaydet(false)},400)}
        return true;
      }
      KZ.tekrar=false;
      /* C4 B-7/1: yerinde uyarı (üst kartta ck-uyari--hata + "Son hâlini yükle"); sayfa düzeyi bildirim yok (§2.2) */
      if(j.error==='cakisma'){KZ.durdu=true;KZ.son='cakisma';durumYaz();return false}
      // Doğrulanmamış e-posta: otomatik kayıt durur (her tuşta 403 üretmesin), uyarı + Hesap bağlantısı; elle Kaydet yine dener
      if(j.error==='email_unverified'){KZ.durdu=true;KZ.son='dogrula';durumYaz();hataBildir(j);return false}
      if(j.error==='invalid'){KZ.son='eksik';KZ.eksik=1;KZ.sorun=(j.neden||'bos')!=='bos';durumYaz();hatalariIsle([{alan:j.alan||'',neden:j.neden||'bos'}],elle);
        if(!elle)KZ.durdu=false;return false}
      KZ.son='hata';durumYaz();
      if(elle||j._s===401||(j._s===403&&j.error==='origin'))eylemHata(j);
      return false;
    });
  }
  function durumMetni(){
    if(KZ.ucuyor)return {m:T('Kaydediliyor…','Saving…'),t:'mesgul'};
    /* C4 inceleme 5: uyarı (role=alert) zaten okunur; durum satırı görsel kalır (aria-hidden), alt çubukta tek dokunuşluk çıkış */
    if(KZ.son==='cakisma')return {m:T('Kaydedilmedi: bot başka sekmede değişti','Not saved: bot changed in another tab'),t:'hata',gizli:true,yukle:true};
    if(KZ.son==='dogrula')return {m:T('Kaydedilmedi: önce e-posta adresini doğrula','Not saved: verify your email first'),t:'hata'};
    /* C4 B-7/3: kaç alan eksik (dogrula sonucu + geçersiz çip yazısı). C4 inceleme 6: yalnız boş alanlar "eksik";
       biçim / uzunluk / sınır hatası ya da geçersiz çip yazısı varsa "düzeltilecek" */
    if(KZ.son==='eksik'){var n=KZ.eksik||1;
      var tm=KZ.sorun?(n===1?T('Kaydedilmedi: {n} alanı düzelt','Not saved: {n} field needs attention'):T('Kaydedilmedi: {n} alanı düzelt','Not saved: {n} fields need attention')):
        (n===1?T('Kaydedilmedi: {n} alan eksik','Not saved: {n} field needs attention'):T('Kaydedilmedi: {n} alan eksik','Not saved: {n} fields need attention'));
      return {m:f(tm,{n:sayi(n)}),t:'hata',goster:true}}
    if(KZ.son==='hata'&&kirli())return {m:T('Kaydedilemedi; yeniden dene','Couldn\'t save; try again'),t:'hata'};
    if(kirli()||cipBekliyor())return {m:T('Kaydedilmemiş değişiklik','Unsaved changes'),t:'kirli'};
    if(KZ.kayitZaman)return {m:T('Kaydedildi','Saved'),t:'ok'};
    return {m:T('Tüm değişiklikler kayıtlı','All changes saved'),t:'ok'};
  }
  function durumYaz(){
    var x=durumMetni();
    (R.durumlar||[]).forEach(function(el){
      bosalt(el);el.setAttribute('data-tur',x.t);
      if(x.t==='ok')el.appendChild(ikon('tamam'));
      el.appendChild(x.gizli?h('span',{'aria-hidden':'true',text:x.m}):d.createTextNode(x.m));
      if(x.goster)el.appendChild(dugme('btn-cizgi btn-kucuk cb-goster',T('Göster','Show'),function(){kaydet(true)}));
      /* ≤768'de üst kart kaydırılınca görünmez; çıkış alt çubukta da tek dokunuş (üst durum satırı çakışmada gizli, düğme tek görünür) */
      if(x.yukle)el.appendChild(dugme('btn-cizgi btn-kucuk cb-goster',T('Son hâlini yükle','Load the latest version'),function(){sonHaliYukle()},{ik:'yenile'}));
    });
    var ck=KZ.son==='cakisma';
    cakismaCiz(ck);
    /* Faz 8 C6: Kaydet sayfanın birincil eylemi; değişiklik yokken de etkin kalır (tık yalnız "kaydedildi" durumunu yazar), uçuşta aria-busy ile kilitli.
       C4 B-7/1: çakışmada aria-disabled + nedeni aria-describedby ile uyarıya bağlı */
    /* C4 inceleme 8: çakışmada açıklama yalnız uyarı başlığı (durum satırı + uyarının tamamı tekrarlı ve uzun okunuyordu) */
    (R.kaydetler||[]).forEach(function(b){b.setAttribute('aria-disabled',(KZ.ucuyor&&KZ.son!=='eksik')||ck?'true':'false');
      if(b.dataset.durum)dby(b,b.dataset.durum,!ck);
      if(R.cakismaBas)dby(b,R.cakismaBas,ck);
      if(KZ.ucuyor)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy')});
  }
  /* C4 B-7/1: 409 çakışma uyarısı üst kartın sonunda (≥769 yapışkan kartla görünür kalır). Tek eylem: son hâli yükle → botYukle.
     Kod yalnız ck-durum__kod satırında. Kart yeniden çizilince (ustCiz → durumYaz) yeniden eklenir */
  function cakismaCiz(acik){
    if(!acik){if(R.cakisma&&R.cakisma.parentNode)R.cakisma.parentNode.removeChild(R.cakisma);return}
    if(!R.ust)return;
    if(!R.cakisma){
      var uid_=yid('cakisma'),ik=ikon('uyari');ik.setAttribute('class','cb-ikon ck-ikon');R.cakismaBas=uid_+'-bas';
      R.cakismaB=dugme('btn-cizgi btn-kucuk',T('Son hâlini yükle','Load the latest version'),function(){sonHaliYukle()},{ik:'yenile'});
      R.cakisma=h('div',{class:'ck-uyari ck-uyari--hata cb-cakisma',role:'alert',id:uid_},ik,
        h('div',{class:'ck-uyari__govde'},
          h('p',{class:'ck-uyari__baslik',id:R.cakismaBas,text:T('Bu bot başka bir sekmede değişti','This bot changed in another tab')}),
          h('p',{class:'ck-uyari__metin',text:T('Buradaki son değişikliklerin kaydedilmedi. Son hâlini yükleyip değişikliklerini yeniden yap.','Your latest changes here weren\'t saved. Load the latest version, then make your changes again.')}),
          h('p',{class:'ck-durum__kod',text:T('Kod: 409 · cakisma','Code: 409 · cakisma')}),
          h('div',{class:'ck-uyari__eylem'},R.cakismaB)));
    }
    if(R.cakisma.parentNode!==R.ust)R.ust.appendChild(R.cakisma);
  }
  function cakismaOdak(){if(!R.cakismaB||!R.cakismaB.isConnected)return;R.cakisma.scrollIntoView({block:'nearest'});R.cakismaB.focus()}
  /* aria-disabled Kaydet tıklamasını kit yakalama aşamasında (document) durdurur; pencere yakalaması ondan önce çalışır:
     çakışmada Kaydet'e basan (fare ya da klavye) tek çıkış yolu olan "Son hâlini yükle"ye götürülür */
  window.addEventListener('click',function(e){
    if(KZ.son!=='cakisma'||!R.kaydetler)return;
    var b=e.target&&e.target.closest&&e.target.closest('button');
    if(b&&R.kaydetler.indexOf(b)>=0)setTimeout(cakismaOdak,0);
  },true);
  /* tek tık: sunucudaki son hâl yüklenir; bu eylemde sayfa ayrılma uyarısı çıkmaz (kaydedilmemiş değişiklik bilerek bırakılır) */
  function sonHaliYukle(){
    if(!S.bot)return;
    KZ.birak=true;clearTimeout(KZ.t);
    botYukle(S.bot.id,function(){var x=R.sekmeler&&R.sekmeler.querySelector('[aria-selected="true"]');if(x)x.focus()});
  }
  /* C4 inceleme 3: çip girdisinde eklenmemiş yazı da kaydedilmemiş sayılır; sekme gizlenince odaktaki yazı da eklenip kaydedilir */
  window.addEventListener('beforeunload',function(e){if(api.ORNEK||KZ.birak)return;if(S.bot&&(KZ.ucuyor||kirli()||cipBekliyor())){e.preventDefault();e.returnValue=''}});
  d.addEventListener('visibilitychange',function(){
    if(d.visibilityState!=='hidden'||!S.bot||KZ.durdu)return;
    if(cipBekliyor())cipBekleyen(true);
    if(kirli())kaydet(false);
  });

  /* =====================================================================
   * EDİTÖR İSKELETİ
   * ===================================================================== */
  var mqGenis=window.matchMedia?window.matchMedia('(min-width:1024px)'):{matches:true,addEventListener:function(){}};
  /* tas2: hash ve kayıtlı sekme yoksa bekleyeni, okunmamışı, yeni lead'i ya da puanlanan konuşması olan bot Gelen'le, ötekiler Cevaplar'la
     açılır. Özet (GET /gen/bot) toplam konuşma sayısını vermez; yalnız cevaplanmış konuşması olan bot Cevaplar'la açılır, ek istek yok */
  function acilisSekme(){var o=(S.tas&&S.tas.ozet)||{};return o.bekleyen||o.okunmamis||o.yeni_lead||o.puanlanan?'gelen':'cevaplar'}
  function editorCiz(){
    ALAN={};CIP=[];R={durumlar:[],kaydetler:[]};
    bosalt(kok);
    var sekmeHash=(location.hash||'').slice(1);
    if(SEKMELER.some(function(s){return s.d===sekmeHash}))S.sekme=sekmeHash;
    else{var ls=lsAl('smc-cb-sekme');if(SEKMELER.some(function(s){return s.d===ls}))S.sekme=ls;else if(!S.acildi)S.sekme=acilisSekme()}
    S.acildi=true;

    var duzen=h('div',{class:'cb-duzen'+(S.sekme==='cevaplar'?' cb-duzen-cevap':'')+(S.sekme==='gelen'?' cb-duzen-gelen':'')+(S.sekme==='istatistik'?' cb-duzen-ist':'')});R.duzen=duzen;
    var ana=h('div',{class:'cb-ana'});
    R.ust=h('div',{class:'cb-ust sheet'});
    R.kota=h('div',{class:'cb-kota'});
    R.mod=h('div',{class:'cb-mod-kap'});
    R.sekmeler=h('div',{class:'ck-sekmeler__liste cb-sekmeler',role:'tablist','aria-label':T('Chatbot bölümleri','Chatbot sections')});
    R.panel=h('div',{class:'cb-panel',role:'tabpanel',tabindex:'-1'});
    /* C11 A-16/2: kilit/uyarı tek yerde, üst kartın hemen altında (her sekmede). C11 B-0/1: mod + kota şeridi ≤768'de tek satırlık
       details özeti ("Cevap modu: Karma · AI 412/1.000 · Hazır 1.870/5.000"); ≥769'da hep açık, özet satırı gizli (seritAcikYaz) */
    R.kilit=h('div',{class:'cb-kilit'});if(ustRO)ustRO.observe(R.kilit);
    R.seritOzet=h('span',{class:'cb-serit-ozet-m'});
    R.serit=h('details',{class:'cb-serit-d'},h('summary',{class:'cb-serit-ozet'},R.seritOzet,ikon('asagi')),h('div',{class:'cb-serit'},R.mod,R.kota));
    R.serit.addEventListener('toggle',function(){if(mqDar.matches)seritAcik=R.serit.open});
    /* tas2: DOM sırası = görsel sıra: üst şerit, uyarı, sekmeler, sahne (canlı test), panel. Mod + kota yalnız Cevaplar sekmesinde (CSS .cb-duzen-cevap) */
    R.testYan=h('aside',{class:'cb-test-yan','aria-label':T('Test önizlemesi','Test preview')});
    ana.appendChild(R.ust);ana.appendChild(R.kilit);ana.appendChild(R.sekmeler);ana.appendChild(R.testYan);ana.appendChild(R.serit);ana.appendChild(R.panel);

    /* alt kayıt çubuğu (durum + Test et + Kaydet; ≥1024'te Test et yok) */
    var d1=h('p',{class:'cb-durum',role:'status',id:yid('durum')});R.durumlar.push(d1);
    var k1=dugme('btn-ana btn-kucuk',T('Kaydet','Save'),function(){kaydet(true)},{'aria-describedby':d1.id,'data-durum':d1.id,'data-birincil':''});R.kaydetler.push(k1);
    R.testAc=dugme('btn-cizgi btn-kucuk cb-test-ac',T('Test et','Test'),function(b){testCekmeceAc(b)},{ik:'sohbet','aria-haspopup':'dialog'});
    R.altCubuk=h('div',{class:'cb-alt-cubuk'},d1,h('div',{class:'cb-alt-d'},R.testAc,k1));
    ana.appendChild(R.altCubuk);

    duzen.appendChild(ana);
    kok.appendChild(duzen);

    ustCiz();kotaCiz();modCiz();seritAcikYaz();sekmeBaslikCiz();sekmeCiz();testKur();
    durumYaz();tumYoklamaBasla();
  }
  /* C11 B-0/1: şerit özeti yalnız ≤768'de kapanır; geniş ekranda hep açık. Kullanıcının dar ekrandaki seçimi bot değişiminde korunur */
  var mqDar=window.matchMedia?window.matchMedia('(max-width:768px)'):{matches:false,addEventListener:function(){}},seritAcik=false;
  function seritAcikYaz(){if(R.serit)R.serit.open=mqDar.matches?seritAcik:true}
  if(mqDar.addEventListener)mqDar.addEventListener('change',seritAcikYaz);
  /* C11 Y3: ≥769 yapışkan kartın gerçek yüksekliği --cb-ust-h (html); scroll-padding-top bundan hesaplanır (kart iki/üç satıra
     kırılınca ya da 409 uyarısı eklenince Tab ile odaklanan öğe kartın altında kalmaz — WCAG 2.4.11) */
  var ustRO=window.ResizeObserver?new ResizeObserver(function(){ustYukseklikYaz()}):null,ustGozlenen=null;
  function ustYukseklikYaz(){if(!R.ust||!R.ust.isConnected)return;var y=Math.ceil(R.ust.getBoundingClientRect().height);
    if(y)d.documentElement.style.setProperty('--cb-ust-h',y+'px');
    /* C12 inceleme B2: ≤768 tam ekranda görünen kilit uyarısının yüksekliği bölme yüksekliğinden düşülür (CSS --cb-kilit-y) */
    if(R.kilit)d.documentElement.style.setProperty('--cb-kilit-h',Math.ceil(R.kilit.getBoundingClientRect().height)+'px')}
  function ustGozle(){if(ustGozlenen===R.ust)return;if(ustRO){if(ustGozlenen)ustRO.unobserve(ustGozlenen);ustRO.observe(R.ust)}ustGozlenen=R.ust;ustYukseklikYaz()}

  /* C11 B-0/1: üst kart. ≥769: [Bot ▾] [Yeni bot] [Tüm konuşmalar] [⋯ Diğer] … [Bot açık] [Kaydet] / rozetler + durum.
     ≤768 iki satır: [Bot ▾] [⋯ Diğer] / [Bot açık] [rozetler]; Yeni bot ve Tüm konuşmalar Diğer menüsünde, Kaydet alt çubukta (K1: yeri
     ve görünümü aynı). Diğer: kit ck-acilir + data-ck-acilir-liste (§2.5); tehlikeli öğe ayraçtan sonra en altta.
     C0-2: Gelen ve İstatistik'te kanal rozetleri yerine tek satırlık kota rozeti (cb-kota-rozet); şerit gizli (CSS, .cb-duzen-*) */
  function ustCiz(){
    if(!R.ust)return;
    R.durumlar=(R.durumlar||[]).filter(function(e){return !R.ust.contains(e)});
    R.kaydetler=(R.kaydetler||[]).filter(function(e){return !R.ust.contains(e)});
    bosalt(R.ust);
    var b=S.tas;
    var selId=yid('bot');
    var sel=h('select',{class:'kutu cb-bot-sec',id:selId});
    S.botlar.forEach(function(x){sel.appendChild(h('option',{value:x.id,text:botAdi(x.id===b.id?b:x)+(sinirDisi(x.id)?' — '+T('plan sınırı dışında','outside plan limit'):'')}))});
    sel.value=String(b.id);
    /* B-9/2: dar ekranda kesilen uzun ad title ile tam okunur */
    var secOpt=sel.options[sel.selectedIndex];if(secOpt)sel.title=secOpt.text;
    sel.addEventListener('change',function(){
      var yeni=Number(sel.value);
      if(kirli()){
        kaydet(true).then(function(ok){if(ok)botYukle(yeni);else sel.value=String(S.bot.id)});
        return;
      }
      botYukle(yeni);
    });
    R.botSec=sel;
    /* C1-5: Gelen'in "Tüm konuşmalar" görünümünde seçicinin altında bağlam notu (ustBaglam açar, aria-describedby bağlar) */
    R.tumNot=h('p',{class:'ipucu cb-tum-not',id:yid('tumnot'),text:T('Tüm botlar gösteriliyor','Showing all bots')});
    var yeniFn=function(){
      if(botLimitKilit())return;
      var git=function(){sihirbaz(true)};
      if(kirli())kaydet(true).then(function(ok){if(ok)git()});else git();
    };
    R.yeniB=dugme('btn-cizgi cb-yeni-b',T('Yeni bot','New bot'),yeniFn,{ik:'arti'});
    var akt=anahtar(T('Bot açık','Bot on'),!!b.aktif,function(v){S.tas.aktif=v;aktifEtiketYaz();degisti()});
    R.aktif=akt;
    var d2Id=yid('durum');
    var k2=dugme('btn-ana cb-kaydet-ust',T('Kaydet','Save'),function(){kaydet(true)},{'aria-describedby':d2Id,'data-durum':d2Id,'data-birincil':''});R.kaydetler.push(k2);
    /* tüm botların konuşmaları: sayı = cevap bekleyen (sunucu özeti, 20 sn yoklama) */
    R.tumB=dugme('btn-cizgi cb-tum-b',T('Tüm konuşmalar','All conversations'),function(){tumAc()},{ik:'sohbet'});
    R.kotaRozet=h('span',{class:'ck-rozet cb-kota-rozet'});
    var satir1=h('div',{class:'cb-ust-1'},
      h('div',{class:'alan-k cb-bot-alan'},h('label',{class:'etiket','for':selId,text:T('Bot','Bot')}),sel,R.tumNot),
      h('div',{class:'cb-yeni'},R.yeniB,R.tumB),
      R.kotaRozet,
      digerMenu(),
      h('div',{class:'cb-ust-eylem'},akt,k2));
    R.ust.appendChild(satir1);
    R.rozetler=h('div',{class:'cb-rozetler'});
    var d2=h('p',{class:'cb-durum cb-durum-ust',role:'status',id:d2Id});R.durumlar.push(d2);
    R.ust.appendChild(h('div',{class:'cb-ust-2'},R.rozetler,h('div',{class:'cb-ust-kaydet'},d2)));
    ustGuncelle();tumRozet();kotaRozetYaz();kilitCiz();ustBaglam();
    durumYaz();
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(R.ust);
    ustGozle();
  }
  /* ⋯ Diğer menüsü. Yeni bot ve Tüm konuşmalar yalnız ≤768'de menüde (geniş ekranda kartta düğme; CSS .cb-dar-oge). "Bot ayarları…"
     C14'ten beri Bot adı + Bot dili diyaloğunu açar (botAyarAc; her sekmede, sekme değişmez). Botu sil Cevaplar'ın dibinden buraya
     taşındı (B-1/5); onay aynı, odak tetikleyiciye (Diğer) döner */
  function digerMenu(){
    var pid=yid('diger');
    var btn=h('button',{type:'button',class:'btn btn-cizgi cb-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false'},
      ikon('daha'),h('span',{class:'cb-diger-ad',text:T('Diğer','More')}));
    R.digerB=btn;
    function oge(ik,metin,fn,cls){var x=h('button',{type:'button',class:'ck-acilir__oge'+(cls?' '+cls:'')},ikon(ik),h('span',{text:metin}));
      x.addEventListener('click',function(e){if(!api.bosMu(x))fn(x,e)});return x}
    /* devre dışı Yeni bot (aria-disabled): kit tıklamayı yakalama aşamasında durdurur, menü açık ve odak öğede kalır; neden öğenin
       altındaki görünür satırda ve aria-describedby ile okunur (kilitCiz) */
    R.yeniM=oge('arti',T('Yeni bot','New bot'),function(){
      if(botLimitKilit())return;
      var git=function(){sihirbaz(true)};
      if(kirli())kaydet(true).then(function(ok){if(ok)git()});else git();
    });
    R.tumM=oge('sohbet',T('Tüm konuşmalar','All conversations'),function(){tumAc()},'cb-tum-m');
    var ayar=oge('ayar',T('Bot ayarları…','Bot settings…'),function(x){botAyarAc(x)});ayar.setAttribute('aria-haspopup','dialog');
    var sil=oge('cop',T('Botu sil','Delete bot'),function(){
      onayla(f(T('“{a}” botunu sil?','Delete “{a}”?'),{a:botAdi(S.tas)}),T('Bot, konuşmaları ve lead\'leri kalıcı olarak silinir. Sitendeki kod çalışmayı bırakır.','The bot, its conversations and leads are deleted for good. The code on your site stops working.'),T('Botu sil','Delete bot'),function(){botSil(btn)},btn);
    },'ck-acilir__oge--tehlike');
    /* C11 inceleme B2/B7: devre dışı Yeni bot'un nedeni öğenin hemen altında görünür kısa satır (kilitCiz yazar) */
    R.yeniNeden=h('p',{class:'cb-yeni-neden',id:yid('yenineden')});R.yeniNeden.hidden=true;
    /* kit §8 kalıbı: iki ul.ck-acilir__liste arasında hr.ck-acilir__ayrac (listede yalnız li kalır) */
    var ul=h('ul',{class:'ck-acilir__liste','aria-label':T('Bot işlemleri','Bot actions')},
      h('li',{class:'cb-dar-oge'},R.yeniM,R.yeniNeden),h('li',{class:'cb-dar-oge cb-tum-oge'},R.tumM),h('li',null,ayar));
    var pan=h('div',{class:'ck-acilir__panel cb-diger-panel',id:pid},ul,h('hr',{class:'ck-acilir__ayrac'}),
      h('ul',{class:'ck-acilir__liste'},h('li',null,sil)));pan.hidden=true;
    return h('div',{class:'ck-acilir cb-diger'},btn,pan);
  }
  /* C14 B-1/1: Bot adı + Bot dili kit modalında (ck.modal.ac + <dialog class="ck-modal">; ≤768 alttan açılan sayfa, kit CSS). Alanlar
     canlı: yazılan S.tas'a gider, otomatik kayıt aynı (diyalogda "Değişiklikler otomatik kaydedilir."). Tek dolgulu düğme "Bitti" adı
     doğrular: boşsa alan altında hata, diyalog açık kalır. Kapat, Esc ve zemin her zaman kapatır; eksik ad kaydet çubuğunda "1 alan
     eksik · Göster" olur, Göster (hatalariIsle) diyaloğu yeniden açıp alana odaklar. Açılınca odak Bot adı'nda, kapanınca tetiğe
     (menüden açıldıysa ⋯ Diğer; Göster'den açıldıysa görünen Kaydet). Diyalog body'de (paket diyaloğu gibi: main içinde olsaydı panel.js
     tek birincili seçerken data-ck-birincil'i silerdi); form .cb-kok ile panelin form kurallarını alır. Kapanınca DOM'dan kalkar */
  function botAyarAc(tetik){
    if(R.ayarDlg&&R.ayarDlg.open)return R.ayarDlg;
    if(!S.tas)return null;
    var b=S.tas,bid=yid('ayd'),dilId=yid('dil');
    var adK=alanKutu({etiket:T('Bot adı','Bot name'),deger:b.ad,max:SN.AD,alan:'ad',giris:function(v){S.tas.ad=v;degisti()}});
    var dilSel=h('select',{class:'kutu',id:dilId,'aria-describedby':dilId+'-ip'},h('option',{value:'tr',text:'Türkçe'}),h('option',{value:'en',text:'English'}));
    dilSel.value=b.dil==='en'?'en':'tr';
    dilSel.addEventListener('change',function(){S.tas.dil=dilSel.value;if(R.dilYaz)R.dilYaz();else karsilamaOnizle();degisti()});
    var bitti=dugme('btn-ana',T('Bitti','Done'),null,{type:'submit','data-ck-birincil':''});
    var dlg;
    var fm=h('form',{class:'ck-modal__ic cb-kok',method:'dialog',novalidate:true},
      h('div',{class:'ck-modal__bas'},h('h2',{class:'ck-modal__baslik',id:bid,text:T('Bot ayarları','Bot settings')}),
        ikonDugme('kapat',T('Kapat','Close'),function(){dlg.close('iptal')})),
      h('div',{class:'ck-modal__govde'},adK.kok,
        h('div',{class:'alan-k'},h('label',{class:'etiket','for':dilId,text:T('Bot dili','Bot language')}),dilSel,
          h('div',{class:'alan-alt'},h('span',{class:'ipucu',id:dilId+'-ip',text:T('Sistem mesajları ve varsayılan metinler bu dilde.','System messages and defaults use this language.')}))),
        h('p',{class:'ipucu cb-ayar-not',text:T('Değişiklikler otomatik kaydedilir.','Changes are saved automatically.')})),
      h('div',{class:'ck-modal__ayak'},bitti));
    dlg=R.ayarDlg=h('dialog',{class:'ck-modal cb-ayar-dlg','aria-labelledby':bid},fm);
    /* modal açıkken body'deki canlı bölge inert: Enter'la boş ad hatası diyalogun kendi bölgesinden okunur (alanHata) */
    dlg.cbCanli=fm.appendChild(h('p',{class:'sr',role:'status','aria-live':'polite'}));
    fm.addEventListener('submit',function(e){e.preventDefault();
      var hl=dogrula(S.tas,['ad']);if(hl.length){alanHata(adK.inp,adK.hata,nedenMetni(hl[0].neden,'ad'));return}
      dlg.close('bitti')});
    var zBas=null;
    dlg.addEventListener('pointerdown',function(e){zBas=e.target});
    dlg.addEventListener('click',function(e){var z=e.target===dlg&&zBas===dlg;zBas=null;if(z&&dlg.open)dlg.close('iptal')});
    d.body.appendChild(dlg);
    /* C14 inceleme 1–2: dönüş hedefi kapanışta yeniden çözülür. Diyalog açıkken otomatik kayıt üst kartı (⋯ Diğer, Kaydet) yeniden
       kurar, durumYaz Göster'i yeniler; Göster'den gelince tetik body olur. Saklanan öğe DOM'dan çıkınca odak body'ye düşerdi.
       Menüden açıldıysa güncel ⋯ Diğer; Göster'den, body'den ya da kopmuş öğeden açıldıysa görünen Kaydet. Kitin kendi dönüşünden
       sonra çalışır (close dinleyicisi ondan sonra eklenir) */
    var menuden=!!(tetik&&(tetik===R.digerB||(tetik.closest&&tetik.closest('.cb-diger'))));
    function donus(){var x=menuden?R.digerB:tetik;
      if(!x||x===d.body||x===d.documentElement||(x.classList&&x.classList.contains('cb-goster'))||!gorunur(x))x=(R.kaydetler||[]).filter(gorunur)[0]||R.digerB||null;
      return x}
    tetik=donus();
    var ck=window.ck;
    if(ck&&ck.modal&&ck.modal.ac)ck.modal.ac(dlg,tetik);
    else{
      try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
      adK.inp.focus();
    }
    dlg.addEventListener('close',function(){
      var x=donus();if(x&&d.activeElement!==x)x.focus();
      if(R.ayarDlg===dlg)R.ayarDlg=null;
      setTimeout(function(){if(dlg.parentNode)dlg.parentNode.removeChild(dlg)},200);/* kitin çıkış geçişi (150 ms) bitsin */
    },{once:true});
    return dlg;
  }
  /* §2.10 kilit/uyarı önceliği tek fonksiyonda: deneme bitti > plan sınırı dışı > bot sınırı dolu > AI hakkı doldu > AI hakkı azalıyor.
     Metinler eski üç yerden (limit notu, sınır dışı satırı, kota bildirimi) taşındı; deneme cümlesi aynen */
  function botLimitKilit(){return limitDolu()||!!(S.kota&&S.kota.deneme_bitti)}
  function kilitDurum(){
    var k=S.kota||{},b=S.tas||{};
    if(k.deneme_bitti)return {t:'deneme',kilit:true,b:T('Deneme süren bitti; bot şu an kapalı.','Your trial has ended; the bot is off for now.')};
    if(b.id!=null&&sinirDisi(b.id))return {t:'sinir',kilit:true,b:T('Plan sınırı dışında','Outside plan limit'),m:T('Bu bot planının bot sınırını aştığı için çalışmıyor.','This bot is off because it is over your plan\'s bot limit.')};
    if(limitDolu())return {t:'limit',b:T('Bot sınırın doldu','You\'ve reached your bot limit'),
      m:f(T('Planın en çok {n} bota izin veriyor. Yeni bot eklemek için planını yükselt ya da bir botu sil.','Bot limit on your plan: {n}. To add a new bot, upgrade your plan or delete one.'),{n:k.bot.limit})};
    if(k.uyari==='dolu')return {t:'ai-dolu',b:T('AI cevap hakkın doldu','You\'ve used up your AI replies'),m:T('Bot şimdilik hazır cevaplarla ve geri dönüş mesajıyla cevap veriyor.','The bot answers with quick replies and the fallback message for now.')};
    if(k.uyari==='az')return {t:'ai-az',bilgi:true,b:T('AI cevap hakkın azalıyor','You are running low on AI replies'),
      m:k.ai&&k.ai.limit?f(T('Bu ay {n} AI cevabın kaldı.','{n} AI replies left this month.'),{n:sayi(Math.max(0,(k.ai.limit||0)-(k.ai.used||0)))}):null};
    return null;
  }
  /* A-16/2 tek uyarı + tek eylem "Planları gör"; A-16/1 kilitliyken anahtar "Bot açık · şu an çalışmıyor", nedene aria-describedby
     (aktif verisi değişmez); "Yeni bot" devre dışıyken nedeni bu uyarı. Kota değişince (test, istatistik) kotaCiz yeniden çağırır */
  function kilitCiz(){
    if(!R.kilit)return;
    var x=kilitDurum();
    var bid='cb-kilit-b',mid='cb-kilit-m';
    /* C11 inceleme B3: içerik aynıysa role=status düğümü yeniden çizilmez (otomatik kayıt / test cevabı uyarıyı yeniden okutmaz) */
    var anah=x?[x.t,x.b,x.m||''].join('|'):'';
    /* C12 inceleme B2: gönderimi engelleyen kilit (deneme, sınır dışı) ≤768 tam ekran konuşmada da görünür (CSS .cb-kilit-sert) */
    R.kilit.classList.toggle('cb-kilit-sert',!!(x&&x.kilit));
    if(R.kilit.anah!==anah){R.kilit.anah=anah;bosalt(R.kilit);R.kilit.hidden=!x;
      if(x){var ik=ikon('uyari');ik.setAttribute('class','cb-ikon ck-ikon');
        R.kilit.appendChild(h('div',{class:'ck-uyari'+(x.bilgi?'':' ck-uyari--uyari')+' cb-kilit-uyari',role:'status','data-kilit':x.t},ik,
          h('div',{class:'ck-uyari__govde'},h('p',{class:'ck-uyari__baslik',id:bid,text:x.b}),x.m?h('p',{class:'ck-uyari__metin',id:mid,text:x.m}):null,
            h('div',{class:'ck-uyari__eylem'},h('a',{class:'btn btn-cizgi cb-plan-b',href:PLANLAR,text:T('Planları gör','See plans')})))))}}
    var neden=x?(x.m?bid+' '+mid:bid):null;
    if(R.aktif){var kl=!!(x&&x.kilit);R.aktif.kilit=kl;aktifEtiketYaz();
      if(kl)R.aktif.girdi.setAttribute('aria-describedby',neden);else R.aktif.girdi.removeAttribute('aria-describedby')}
    /* B7: uyarı Yeni bot'un nedenini anlatıyorsa (deneme bitti, bot sınırı dolu) ona bağlanır; anlatmıyorsa (sınır dışı bot seçili)
       menüdeki kısa neden satırına */
    var dolu=botLimitKilit(),yn=R.yeniNeden,deneme=!!(S.kota&&S.kota.deneme_bitti);
    if(yn){yn.textContent=dolu?(deneme?T('Deneme süren bitti','Your trial has ended'):T('Bot sınırın doldu','You\'ve reached your bot limit')):'';yn.hidden=!dolu}
    var uyariAnlatir=!!(x&&(x.t==='deneme'||x.t==='limit'));
    [[R.yeniB,uyariAnlatir?neden:(yn?yn.id:null)],[R.yeniM,yn?yn.id+(x&&x.t==='limit'&&x.m?' '+mid:''):neden]].forEach(function(p){var y=p[0];if(!y)return;
      if(dolu){y.setAttribute('aria-disabled','true');if(p[1])y.setAttribute('aria-describedby',p[1]);else y.removeAttribute('aria-describedby')}
      else{y.removeAttribute('aria-disabled');y.removeAttribute('aria-describedby')}});
    ustYukseklikYaz();
  }
  /* B5: "· şu an çalışmıyor" eki yalnız anahtar açıkken (kapalı anahtarda çelişmesin); anahtar değişince yeniden yazılır */
  function aktifEtiketYaz(){if(!R.aktif)return;var kl=!!R.aktif.kilit&&R.aktif.girdi.checked,ad=R.aktif.querySelector('.cb-anahtar-ad');
    if(ad)ad.textContent=kl?T('Bot açık · şu an çalışmıyor','Bot on · not running right now'):T('Bot açık','Bot on');
    R.aktif.classList.toggle('cb-anahtar-kilit',kl)}
  /* kota özeti (dar ekran şerit özeti ve Gelen/İstatistik rozeti aynı metin) */
  function kotaOzet(k){if(!k||!k.ai||!(k.ai.limit||(k.hazir&&k.hazir.limit)))return '';
    return f(T('AI {a} · Hazır {h}','AI {a} · Quick {h}'),{a:sayi(k.ai.used)+'/'+sayi(k.ai.limit),h:sayi(k.hazir&&k.hazir.used)+'/'+sayi(k.hazir&&k.hazir.limit)})}
  function kotaRozetYaz(){if(!R.kotaRozet)return;var t=kotaOzet(S.kota);R.kotaRozet.textContent=t;R.kotaRozet.hidden=!t;
    if(t)R.kotaRozet.setAttribute('aria-label',f(T('Bu ayki cevap hakkı: {t}','Replies this month: {t}'),{t:t}));else R.kotaRozet.removeAttribute('aria-label')}
  function seritOzetYaz(){if(!R.seritOzet||!S.tas)return;var m=MODLAR.filter(function(x){return x.d===S.tas.mod})[0],k=kotaOzet(S.kota);
    bosalt(R.seritOzet);R.seritOzet.appendChild(h('span',{class:'cb-serit-ozet-ad',text:f(T('Cevap modu: {m}','Answer mode: {m}'),{m:m?m.ad:''})}));
    if(k)R.seritOzet.appendChild(h('span',{class:'cb-serit-ozet-k',text:k}))}
  /* sekme ve Gelen görünümüne bağlı üst kart durumu: Gelen'de "Tüm konuşmalar" gizli (C1-5), Tüm görünümünde seçici notu;
     Gelen/İstatistik'te şerit gizli, kota rozeti görünür (C0-2). Sınıflar .cb-duzen'de, CSS uygular */
  function ustBaglam(){
    if(!R.duzen)return;
    var g=S.sekme==='gelen',tum=g&&tumMu();
    R.duzen.classList.toggle('cb-duzen-cevap',S.sekme==='cevaplar');R.duzen.classList.toggle('cb-duzen-gelen',g);R.duzen.classList.toggle('cb-duzen-ist',S.sekme==='istatistik');R.duzen.classList.toggle('cb-duzen-tum',tum);
    /* C12 C2-1: Gelen'de konuşma seçiliyken .cb-duzen-detay; ≤768'de üst kart, uyarı, şerit, sekmeler ve görünüm segmenti gizlenir (CSS) */
    R.duzen.classList.toggle('cb-duzen-detay',g&&!!S.gelen&&S.gelen.gor!=='leadler'&&S.gelen.secili!=null);
    if(R.botSec&&R.tumNot)dby(R.botSec,R.tumNot.id,tum);
    ustYukseklikYaz();
  }
  function ustGuncelle(){
    if(!R.rozetler)return;
    var b=S.tas;bosalt(R.rozetler);
    var w=b.web||{},ig=b.ig||{};
    R.rozetler.appendChild(h('span',{class:'rozet '+(w.aktif?'rozet-ok':'rozet-notr')},f('Web: {d}',{d:w.aktif?T('açık','on'):T('kapalı','off')})));
    var igD=ig.durum==='aktif'?T('açık','on'):ig.durum==='yakinda'?T('yakında','soon'):T('kapalı','off');
    R.rozetler.appendChild(h('span',{class:'rozet '+(ig.durum==='aktif'?'rozet-ok':'rozet-notr')},f('Instagram: {d}',{d:igD})));
  }

  function cubuk(etiket,k){
    var lim=k&&k.limit||0,used=k&&k.used||0,oran=lim?Math.min(1,used/lim):0;
    var c=h('span',{class:'cb-cubuk'+(oran>=1?' cb-cubuk-dolu':oran>=0.8?' cb-cubuk-az':''),'aria-hidden':'true'},h('span',{class:'cb-cubuk-i'}));
    c.firstChild.style.setProperty('--oran',String(oran));
    return h('div',{class:'cb-kota-k'},h('div',{class:'cb-kota-ust'},h('span',{class:'cb-kota-ad',text:etiket}),
      h('span',{class:'cb-kota-n',text:sayi(used)+' / '+sayi(lim)})),c);
  }
  // web payı: sunucu kota.web.limit verirse o; yoksa botWebPay ile aynı hesap (max(1, floor(ai*0.7)))
  function webPay(k){
    if(k&&k.web&&typeof k.web.limit==='number')return k.web.limit;
    var ai=Number(k&&k.ai&&k.ai.limit)||0;
    return ai>0?Math.max(1,Math.floor(ai*WEB_PAY)):0;
  }
  function kotaCiz(){
    if(!R.kota)return;
    bosalt(R.kota);
    var k=S.kota;if(!k){R.kota.hidden=true;kotaYan();return}
    R.kota.hidden=false;
    var ic=h('div',{class:'cb-kota-ic'},cubuk(T('AI cevap','AI replies'),k.ai),cubuk(T('Hazır cevap','Quick replies'),k.hazir));
    var alt=h('p',{class:'ipucu cb-kota-alt'});
    var parca=[];
    if(k.reset_at){try{parca.push(f(T('Yenilenme: {t}','Resets: {t}'),{t:new Date(k.reset_at).toLocaleDateString(LOC,{day:'numeric',month:'long'})}))}catch(e){}}
    if(k.test&&k.test.used)parca.push(f(T('Test: {n}','Test: {n}'),{n:sayi(k.test.used)}));
    alt.textContent=parca.join(' · ');
    R.kota.appendChild(ic);if(parca.length)R.kota.appendChild(alt);
    var wp=webPay(k);
    if(wp)R.kota.appendChild(h('details',{class:'cb-kota-ayr'},h('summary',{text:f(T('Web sohbeti payı: {n} cevap','Web chat share: {n} replies'),{n:sayi(wp)})}),h('p',{class:'ipucu',text:f(T('Web sohbeti: aylık AI cevap kotanın en fazla %{y}\'i ({n} cevap); herkese açık pencere kotanın tamamını tek başına bitiremez.',
      'Web chat: up to {y}% of your monthly AI replies ({n} replies), so the public widget can\'t use up your whole quota on its own.'),{y:Math.round(WEB_PAY*100),n:sayi(wp)})})));
    /* C11 A-16/2: kota uyarıları (deneme bitti, AI doldu/azalıyor) burada değil, üst kartın altındaki tek uyarıda (kilitCiz) */
    kotaYan();
  }
  function kotaYan(){kotaRozetYaz();seritOzetYaz();kilitCiz();karmaGecYaz()}
  function modCiz(){
    bosalt(R.mod);
    var acik=h('p',{class:'cb-mod-acik giris-p'});
    function yaz(){var m=MODLAR.filter(function(x){return x.d===S.tas.mod})[0];acik.textContent=m?m.acik:'';seritOzetYaz()}
    R.mod.appendChild(segment('cb-mod',T('Cevap modu','Answer mode'),MODLAR,S.tas.mod,function(v){S.tas.mod=v;yaz();modNotlari();degisti()}));
    R.mod.appendChild(acik);yaz();
  }
  function modNotlari(){
    var m=S.tas.mod;
    if(R.notAi)R.notAi.hidden=m!=='ai';
    if(R.notHazir)R.notHazir.hidden=m!=='hazir';
  }

  /* Faz 10: sekme düğmeleri bir kez kurulur, sonra yerinde güncellenir (seçim, tabindex, rozet);
     böylece ok tuşuyla seçim ve odak aynı düğmede kalır, denetim işaretleri kaybolmaz */
  function sekmeBaslikCiz(){
    var kurulu=!!R.sekmeler.querySelector('.ck-sekme');
    SEKMELER.forEach(function(s,i){
      var id='cb-sekme-'+s.d,b=kurulu?d.getElementById(id):null;
      if(!b||!R.sekmeler.contains(b)){
        b=h('button',{type:'button',role:'tab',id:id,class:'ck-sekme','aria-controls':'cb-panel'},s.ad);
        b.addEventListener('click',function(){if(sekmeBirak(s.d))sekmeSec(s.d,true,true)});
        b.addEventListener('keydown',function(e){
          var j=null;if(e.key==='ArrowRight')j=(i+1)%SEKMELER.length;else if(e.key==='ArrowLeft')j=(i-1+SEKMELER.length)%SEKMELER.length;
          else if(e.key==='Home')j=0;else if(e.key==='End')j=SEKMELER.length-1;
          if(j!=null){e.preventDefault();if(!sekmeBirak(SEKMELER[j].d))return;sekmeSec(SEKMELER[j].d,false,true);var t=d.getElementById('cb-sekme-'+SEKMELER[j].d);if(t)t.focus()}
        });
        R.sekmeler.appendChild(b);
      }
      var sec=s.d===S.sekme;b.setAttribute('aria-selected',sec?'true':'false');b.tabIndex=sec?0:-1;
      if(s.d==='gelen'){
        var n=(S.tas.ozet&&S.tas.ozet.okunmamis)||0,r=b.querySelector('.rozet-sayi');
        if(!n){if(r)b.removeChild(r)}
        else{var al=f(T('{n} okunmamış mesaj',n===1?'{n} unread message':'{n} unread messages'),{n:n}),tx=n>99?'99+':String(n);
          if(!r){r=h('span',{class:'ck-rozet rozet-sayi cb-sayi-yeni'});b.appendChild(r)}
          r.setAttribute('aria-label',al);if(r.textContent!==tx)r.textContent=tx}
      }
    });
    R.panel.id='cb-panel';
    R.panel.setAttribute('aria-labelledby','cb-sekme-'+S.sekme);
  }
  /* ertele: sekme tıklaması / ok tuşu — seçim hemen, gövde çizimi sonraki karede (INP); diğer çağıranlar eşzamanlı ister */
  /* sekmeNesil: araya eşzamanlı bir sekmeCiz girerse bekleyen erteleme boşa düşer (odaklanan alanı ezmez) */
  var sekmeNesil=0;
  function sekmeGovdeErtele(){
    var pn=R.panel,K=window.ckSekme,g=++sekmeNesil;
    function ciz(){if(pn===R.panel&&g===sekmeNesil)sekmeCiz()}
    if(K&&K.ertele){K.ertele(pn,null,ciz);return}
    pn.setAttribute('aria-busy','true');
    var rAF=window.requestAnimationFrame||function(fn){return setTimeout(fn,16)};
    rAF(function(){setTimeout(function(){try{ciz()}finally{if(g===sekmeNesil||pn!==R.panel)pn.setAttribute('aria-busy','false')}},0)});
  }
  /* C4 inceleme 4: sekmeden çıkmadan önce çip girdilerindeki yazı eklenir; geçersiz yazı varsa sekme değişmez (yeniden çizim
     yazıyı sessizce silerdi), odak hatalı alana gider */
  function sekmeBirak(s){
    if(s===S.sekme)return true;
    var gh=cipBekleyen(true);if(!gh.length)return true;
    alanHata(gh[0].inp,gh[0].hata,gh[0].hata.textContent);return false;
  }
  function sekmeSec(s,odak,ertele){
    if(s===S.sekme&&R.panel.firstChild){if(odak)R.panel.focus();return}
    S.sekme=s;lsYaz('smc-cb-sekme',s);
    if(!ORNEK&&window.history&&history.replaceState){try{history.replaceState(null,'','#'+s)}catch(e){}}
    sekmeBaslikCiz();ustBaglam();
    if(ertele)sekmeGovdeErtele();else sekmeCiz();
    if(odak)R.panel.focus({preventScroll:true});
  }
  function sekmeCiz(){
    sekmeNesil++;R.panel.setAttribute('aria-busy','false');
    gelenDurdur();
    /* Gelen kutusunda ve İstatistik'te (C1 C4-5) Test et sütunu gizli: içerik tüm genişliği kullanır */
    ustBaglam();
    bosalt(R.panel);
    R.notAi=null;R.notHazir=null;R.dilYaz=null;R.karsBolum=null;R.bulBolum=null;R.adimK=null;R.adimBas=null;R.adimL=null;R.kurKart=null;
    var s=S.sekme;
    if(s==='cevaplar')cevaplarCiz(R.panel);
    else if(s==='ai')aiCiz(R.panel);
    else if(s==='kanallar')kanallarCiz(R.panel);
    else if(s==='gelen')gelenCiz(R.panel);
    else istatistikCiz(R.panel);
    modNotlari();
  }

  /* =====================================================================
   * CEVAPLAR SEKMESİ
   * ===================================================================== */
  /* C18 C4-4: isteğe bağlı sayı başlığın içinde nötr rozet ("Cevaplanamayan sorular  2 soru") */
  function kart(baslik,alt,sayiM){var k=h('section',{class:'sheet cb-kart'});var id=yid('k');k.setAttribute('aria-labelledby',id);
    k.appendChild(h('div',{class:'cb-kart-bas'},h('h2',{id:id},baslik,sayiM?h('span',{class:'ck-rozet cb-kart-sayi',text:sayiM}):null),alt?h('p',{class:'ipucu',text:alt}):null));return k}
  /* C14 B-1/1: Cevaplar'ın katlanır bölümü (APG accordion: h2 > button[aria-expanded] + aria-controls). Kapalıyken başlığın altında
     tek satırlık özet (aria-describedby), açıkken kısa açıklama. Açık/kapalı S.bolum'da (oturum boyunca; sekme ve bot değişince aynı).
     Başlık satırının tamamı tıklanır (düğmenin ::after katmanı, CSS). hatalariIsle kapalı bölümü kok.cbAc(true) ile açar */
  function bolum(ad,baslik,aciklama,ozetFn){
    var gid=yid('bg'),hid=gid+'-b',oid=gid+'-oz';
    var k=h('section',{class:'sheet cb-kart cb-bolum','data-bolum':ad,'aria-labelledby':hid});
    var btn=h('button',{type:'button',class:'cb-bolum-ac','aria-controls':gid,'aria-describedby':oid},h('span',{class:'cb-bolum-ad',text:baslik}),ikon('asagi'));
    var oz=h('p',{class:'ipucu cb-bolum-oz',id:oid});
    var govde=h('div',{class:'cb-bolum-govde',id:gid});
    k.appendChild(h('div',{class:'cb-bolum-ust'},h('h2',{id:hid},btn),oz));
    k.appendChild(govde);
    function ozetYaz(){var a=!!S.bolum[ad];oz.textContent=a?aciklama:ozetFn()}
    function ac(v){v=!!v;S.bolum[ad]=v;btn.setAttribute('aria-expanded',v?'true':'false');govde.hidden=!v;k.classList.toggle('cb-bolum-acik',v);ozetYaz()}
    btn.addEventListener('click',function(){ac(!S.bolum[ad])});
    k.cbAc=ac;ac(!!S.bolum[ad]);
    return {kok:k,govde:govde,ac:ac,ozetYaz:ozetYaz,dugme:btn};
  }
  /* C14: hata işlenen alan kapalı bir bölümdeyse bölüm açılır */
  function bolumAcik(el){for(var x=el;x;x=x.parentNode)if(x.cbAc&&x.classList&&x.classList.contains('cb-bolum')){if(!S.bolum[x.getAttribute('data-bolum')])x.cbAc(true);return}}
  function kisalt(t,n){t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trim()+'…':t}
  function karsilamaOzet(){
    var t=(S.tas.karsilama||'').trim(),m=(S.tas.menu||[]).length;
    var mt=m?f(m===1?T('{n} menü butonu','{n} menu button'):T('{n} menü butonu','{n} menu buttons'),{n:sayi(m)}):T('Menü butonu yok','No menu buttons');
    return (t?'“'+kisalt(t,60)+'”':T('Varsayılan karşılama mesajı','Default welcome message'))+' · '+mt;
  }
  /* "Cevap bulunamazsa" seçimine göre tek cümle; düğme adları botun dilinde, ziyaretçinin gördüğü gibi (METIN) */
  function bulunamazMetni(v){
    var l='“'+metinVars(S.tas,'btn_lead')+'”',i='“'+metinVars(S.tas,'btn_insan')+'”';
    if(v==='lead')return f(T('Mesajın altına {l} düğmesi eklenir.','Adds a {l} button under the message.'),{l:l});
    if(v==='devir')return f(T('Mesajın altına {i} düğmesi eklenir.','Adds a {i} button under the message.'),{i:i});
    if(v==='yok')return T('Yalnız mesaj yazılır; düğme eklenmez.','Only the message is sent; no buttons are added.');
    return f(T('Mesajın altına {l} ve {i} düğmeleri eklenir.','Adds {l} and {i} buttons under the message.'),{l:l,i:i});
  }
  /* seçenek değerleri ve etiketleri aynı; [3] kapalı bölüm özetindeki kısa cümle */
  var BULUNAMAZ=[['lead',T('Bilgi topla','Collect details'),T('Bilgi toplar','Collects details')],['devir',T('İnsana devret','Hand off to a human'),T('Ekibe aktarır','Hands off to your team')],
    ['ikisi',T('İkisi','Both'),T('Bilgi toplar ve ekibe aktarır','Collects details and hands off to your team')],['yok',T('Hiçbiri','Neither'),T('Yalnız mesaj yazar','Only sends the message')]];
  function bulunamazOzet(){
    var v=S.tas.bulunamazsa||'ikisi',x=BULUNAMAZ.filter(function(y){return y[0]===v})[0],e=(S.tas.bildirim_eposta||'').trim();
    var p=[x?x[2]:v];
    if('bildirim_eposta' in (S.bot||{}))p.push(e?f(T('Bildirim: {e}','Notifications: {e}'),{e:kisalt(e,40)}):T('Bildirim e-postası yok','No notification email'));
    return p.join(' · ');
  }
  function bildirimIpucu(){return f(T('Biri bilgilerini bıraktığında ya da {i} düğmesine bastığında bu adrese e-posta gelir.','We email this address when someone leaves their details or taps {i}.'),{i:'“'+metinVars(S.tas,'btn_insan')+'”'})}
  /* C14 B-4/2: mod notu tonsuz kit uyarısı + tek eylem "Karma moda geç" (mod Karma olur, not gizlenir, odak seçili moda geçer) */
  function modNot(tur){
    var ik=ikon('bilgi');ik.setAttribute('class','cb-ikon ck-ikon');
    var bas=tur==='hazir'?T('Bot şu an yalnız hazır cevaplarla çalışıyor','Your bot is using quick replies only'):T('Bot şu an AI ile cevap veriyor','Your bot is answering with AI');
    var mt=tur==='hazir'?T('Bu ayarlar AI ya da Karma modda devreye girer.','These settings apply in AI or Hybrid mode.'):T('Bu cevaplar yalnız AI kotası dolarsa yedek olarak kullanılır.','These replies are only used as a backup when your AI quota runs out.');
    var gec=dugme('btn-cizgi btn-kucuk cb-karma-gec',T('Karma moda geç','Switch to Hybrid'),function(){karmaGec()});
    var ey=h('div',{class:'ck-uyari__eylem'},gec);ey.hidden=!karmaOnerilir();
    return h('div',{class:'ck-uyari cb-mod-not',role:'status','data-mod':tur},ik,
      h('div',{class:'ck-uyari__govde'},h('p',{class:'ck-uyari__baslik',text:bas}),h('p',{class:'ck-uyari__metin',text:mt}),ey));
  }
  /* C14 inceleme 8: deneme bittiyse ya da AI hakkı yoksa (doldu ya da plan 0) Karma önerilmez; not kalır, mod seçici aynı.
     Kota sonradan gelir ya da değişirse kotaYan → karmaGecYaz yeniler */
  function karmaOnerilir(){var k=S.kota;if(!k)return true;if(k.deneme_bitti||k.uyari==='dolu')return false;return !(k.ai&&typeof k.ai.limit==='number'&&k.ai.limit<=0)}
  function karmaGecYaz(){var a=karmaOnerilir();[R.notAi,R.notHazir].forEach(function(n){var e=n&&n.querySelector('.ck-uyari__eylem');if(e)e.hidden=!a})}
  function karmaGec(){
    if(!S.tas||S.tas.mod==='karma')return;
    S.tas.mod='karma';modCiz();modNotlari();degisti();
    var r=R.mod&&R.mod.querySelector('input[value="karma"]');
    /* ≤768'de şerit (details) kapalıyken radyo odak alamaz: o zaman odak sekme paneline */
    if(r&&gorunur(r)&&!r.closest('details:not([open])'))r.focus();
    if(d.activeElement!==r&&R.panel)R.panel.focus({preventScroll:true});
    canliDuyur(T('Cevap modu Karma oldu: önce hazır cevaplar, bulunamazsa AI.','Answer mode is now Hybrid: quick replies first, then AI.'));
  }
  /* C14 B-1/1: Cevaplar konuşmanın akış sırasıyla üç bölüm: 1. Karşılama (mesaj + menü butonları + önizleme), 2. Hazır cevaplar (açık),
     3. Cevap bulunamadığında (anlamadığında yazacağı mesaj, sonra ne olsun, ekibe aktarma mesajı, bildirim e-postası). 1 ve 3 ilk
     açılışta kapalı, başlık altında özet. Bot adı ve dili ⋯ Diğer › "Bot ayarları…" diyaloğunda (botAyarAc). B-1/4: iç terimler
     sözlükteki adlarla; sunucu alan adları ve alanAdi anahtarları aynı. Devir mesajı ipucu (#842) aynen */
  function cevaplarCiz(p){
    var b=S.tas;
    var adk=adimKartKur();if(adk)p.appendChild(adk);
    R.notAi=modNot('ai');
    p.appendChild(R.notAi);
    var karsilamaK,geriK,devirK,bulIp,bilIp;

    var kb=bolum('karsilama',T('Karşılama','Welcome'),T('Sohbet açılınca ilk görünen mesaj ve altındaki butonlar.','The first message visitors see and the buttons under it.'),karsilamaOzet);
    karsilamaK=alanKutu({etiket:T('Karşılama mesajı','Welcome message'),tur:'textarea',satir:2,deger:b.karsilama,max:SN.KARSILAMA,yer:metinVars(b,'karsilama'),alan:'karsilama',
      ipucu:T('Boş bırakırsan yer tutucudaki metin kullanılır.','Leave empty to use the placeholder text.'),giris:function(v){S.tas.karsilama=v;degisti();karsilamaOnizle()}});
    kb.govde.appendChild(karsilamaK.kok);
    kb.govde.appendChild(h('h3',{class:'cb-alt-baslik',text:T('Menü butonları','Menu buttons')}));
    kb.govde.appendChild(h('p',{class:'ipucu',text:T('Karşılama mesajının altında görünür. En çok 13 buton.','Shown under the welcome message. Up to 13 buttons.')}));
    var menuEd=butonDuzenleyici({yol:'menu',max:SN.MENU,onIzle:false,al:function(){return S.tas.menu||(S.tas.menu=[])},yaz:function(l){S.tas.menu=l},degisti:karsilamaOnizle});
    R.menuEd=menuEd;
    kb.govde.appendChild(menuEd.kok);
    R.karsOn=h('div',{class:'cb-onizle','aria-label':T('Karşılama önizlemesi','Welcome preview')});
    kb.govde.appendChild(h('div',{class:'cb-onizle-kap'},h('p',{class:'ust-etiket',text:T('Önizleme','Preview')}),R.karsOn));
    R.karsBolum=kb;
    karsilamaOnizle();
    p.appendChild(kb.kok);

    /* niyetler */
    var nk=h('section',{class:'cb-niyetler','aria-labelledby':'cb-niyet-b'});
    nk.appendChild(h('div',{class:'cb-bolum-bas'},h('h2',{id:'cb-niyet-b',text:T('Hazır cevaplar','Quick replies')}),
      h('span',{class:'sayac',id:'cb-niyet-say'})));
    nk.appendChild(h('p',{class:'ipucu',text:T('Her cevap; ziyaretçinin yazabileceği örnek sorular ve anahtar kelimelerle eşleşir. Sırayı tutamaçtan sürükleyerek ya da ⋯ menüsünden değiştir.','Each reply matches sample questions and keywords visitors might type. Reorder by dragging the handle or from the ⋯ menu.')}));
    /* C15 A-06/2b + B-2/3: yer tutucu uyarısı, arama + süzgeç (≥8 cevap), liste, süzgeç boş durumu */
    R.yerUyari=yerUyariKur();nk.appendChild(R.yerUyari);
    R.niyetArac=niyetAracKur();nk.appendChild(R.niyetArac);
    R.niyetSiraNot=h('p',{class:'sr',id:yid('nsn')});
    R.niyetListe=h('div',{class:'cb-niyet-liste rows',role:'list','aria-describedby':R.niyetSiraNot.id});
    nk.appendChild(R.niyetSiraNot);
    nk.appendChild(R.niyetListe);
    R.niyetBos=h('div',{class:'cb-niyet-durum',hidden:true});
    nk.appendChild(R.niyetBos);
    var hataN=h('p',{class:'alan-hata'});
    R.yeniNiyet=dugme('btn-cizgi cb-yeni-niyet',T('Yeni cevap ekle','Add a reply'),function(){niyetEkle()},{ik:'arti'});
    kaydetAlan('niyetler',R.yeniNiyet,hataN);
    R.niyetDolu=h('p',{class:'ipucu cb-neden',id:yid('ndolu'),hidden:true,text:doluMetin(SN.NIYET)});
    var alt=h('div',{class:'cb-niyet-alt'},R.yeniNiyet);
    if(paketVar()){
      var pd=(S.pd&&S.pd.id===S.bot.id)?S.pd:(S.pd={id:S.bot.id,deger:{},sektor:[],durum:{}});
      R.paketDugme=dugme('btn-cizgi cb-paket-ac',T('E-ticaret paketini ekle','Add the e-commerce pack'),function(b){paketPanelAc(pd,b)},{ik:'indir','aria-haspopup':'dialog'});
      alt.appendChild(R.paketDugme);
    }
    nk.appendChild(alt);
    nk.appendChild(R.niyetDolu);nk.appendChild(hataN);
    p.appendChild(nk);
    niyetListeCiz();

    var bb=bolum('bulunamazsa',T('Cevap bulunamadığında','When nothing matches'),T('Bot soruyu eşleştiremediğinde ne yazacağı ve sonra ne olacağı.','What the bot says when it can\'t match a question, and what happens next.'),bulunamazOzet);
    geriK=alanKutu({etiket:T('Anlamadığında yazacağı mesaj','Message when it doesn\'t understand'),tur:'textarea',satir:2,deger:b.geri_donus,max:SN.GERI,yer:metinVars(b,'geri'),alan:'geri_donus',
      ipucu:T('Bot soruyu eşleştiremezse bunu yazar.','Sent when the bot can\'t match the question.'),giris:function(v){S.tas.geri_donus=v;degisti()}});
    bb.govde.appendChild(geriK.kok);
    var bulId=yid('bul');
    bulIp=h('p',{class:'ipucu cb-ust-bosluk',id:bulId+'-ip'});
    var bul=h('fieldset',{class:'secim-grup','aria-describedby':bulId+'-ip'},h('legend',{text:T('Sonra ne olsun?','What happens next?')}));
    var bs=h('div',{class:'secim-sira'});
    BULUNAMAZ.forEach(function(x){
      var id=yid('bf');var inp=h('input',{type:'radio',name:'cb-bulunamazsa',id:id,value:x[0],checked:(b.bulunamazsa||'ikisi')===x[0]});
      inp.addEventListener('change',function(){if(inp.checked){S.tas.bulunamazsa=x[0];bulIp.textContent=bulunamazMetni(x[0]);degisti();bb.ozetYaz()}});
      bs.appendChild(h('span',{class:'secim'},inp,h('label',{'for':id,text:x[1]})));
    });
    bul.appendChild(bs);
    bulIp.textContent=bulunamazMetni(b.bulunamazsa||'ikisi');
    bul.appendChild(bulIp);
    bb.govde.appendChild(bul);
    devirK=alanKutu({etiket:T('Ekibe aktarırken yazacağı mesaj','Message when handing off to your team'),tur:'textarea',satir:2,deger:b.devir_mesaji,max:SN.DEVIR,yer:metinVars(b,'devir'),alan:'devir_mesaji',
      ipucu:T('Instagram\'da ziyaretçi bir insanla görüşmek istediğinde yazılır. Web sitesinde önce e-posta istenir.','Sent on Instagram when the visitor asks for a human. On the website we ask for an email first.'),giris:function(v){S.tas.devir_mesaji=v;degisti()}});
    bb.govde.appendChild(devirK.kok);
    /* bildirim e-postası: yalnız sunucu alanı döndürüyorsa (0032 uygulanmış worker) gösterilir */
    if('bildirim_eposta' in S.bot){
      var bil=alanKutu({etiket:T('Bildirim e-postası','Notification email'),tip:'email',deger:b.bildirim_eposta||'',max:254,yer:T('ornek@sirketin.com','you@company.com'),alan:'bildirim_eposta',
        ipucu:bildirimIpucu(),giris:function(v){S.tas.bildirim_eposta=v.trim();degisti();bb.ozetYaz()}});
      bilIp=bil.ip;
      bb.govde.appendChild(bil.kok);
    }
    /* C11 B-1/5: "Botu sil" buradan üst kartın ⋯ Diğer menüsüne taşındı (digerMenu) */
    R.bulBolum=bb;
    p.appendChild(bb.kok);
    /* C14: bot dili ayar diyaloğunda değişince yer tutucular, düğme adlı ipuçları ve özetler yenilenir */
    R.dilYaz=function(){
      karsilamaK.inp.placeholder=metinVars(S.tas,'karsilama');geriK.inp.placeholder=metinVars(S.tas,'geri');devirK.inp.placeholder=metinVars(S.tas,'devir');
      bulIp.textContent=bulunamazMetni(S.tas.bulunamazsa||'ikisi');if(bilIp)bilIp.textContent=bildirimIpucu();
      kb.ozetYaz();bb.ozetYaz();karsilamaOnizle();
    };
  }
  /* C10 B-3/1 + B-3/3: E-ticaret paketi formu listenin içinde değil, kit modalında (ck.modal.ac + <dialog class="ck-modal">).
     ≤768'de alttan açılan sayfa (chatbot.css). Diyalogda tek dolgulu düğme "Paketi ekle" (Enter da gönderir); Vazgeç, Kapat ve Esc
     hiçbir şey eklemeden kapatır. Açılınca odak ilk alana (Mağaza adı), kapanınca tetikleyiciye döner; paket eklendiyse diyalog
     kapandıktan sonra eklenir ve odak C6'daki gibi ilk yeni cevaba gider. Yazılanlar S.pd'de kalır (yeniden açınca aynı). Diyalog
     her açılışta yeniden kurulur, kapanınca DOM'dan kalkar. Diyalog body'de (ck.onayla gibi): main#icerik içinde olsaydı panel.js
     sayfanın tek birincilini seçerken düğmenin data-ck-birincil'ini silerdi; form .cb-kok sınıfıyla panelin form kurallarını alır.
     Kit yoksa yerel showModal + aynı odak düzeni */
  function paketPanelAc(pd,tetik){
    if(R.paketDlg&&R.paketDlg.open)return;
    var bid=yid('pkd'),dil=S.tas.dil==='en'?'en':'tr';
    var pf=paketForm(pd.deger,pd.sektor,dil,pd.durum||(pd.durum={}));
    var ekle=dugme('btn-ana',T('Paketi ekle','Add pack'),null,{type:'submit',ik:'tamam','data-ck-birincil':''});
    var vazgec=dugme('btn-cizgi',T('Vazgeç','Cancel'),function(){dlg.close('iptal')});
    var fm=h('form',{class:'ck-modal__ic cb-kok',method:'dialog',novalidate:true},
      h('div',{class:'ck-modal__bas'},h('h2',{class:'ck-modal__baslik',id:bid,text:T('E-ticaret paketi','E-commerce pack')}),
        ikonDugme('kapat',T('Kapat','Close'),function(){dlg.close('iptal')})),
      h('div',{class:'ck-modal__govde'},pf,
        h('p',{class:'ipucu',text:T('Kargo takibi, iade, ödeme, taksit gibi cevaplar listene eklenir. Aynı cevap zaten varsa atlanır; içinde hâlâ [buraya yaz] gibi bir yer tutucu olan şablon cevabıysa paketinkiyle değişir. Menü ve karşılama mesajı boşsa doldurulur.','Replies for order tracking, returns, payment, instalments and more are added to your list. Existing ones are skipped, unless they still contain a placeholder like [write here], in which case the pack replaces them; the menu and welcome message are filled only if empty.')})),
      h('div',{class:'ck-modal__ayak'},vazgec,ekle));
    var dlg=R.paketDlg=h('dialog',{class:'ck-modal cb-paket-dlg','aria-labelledby':bid},fm);
    /* modal açıkken body'deki #ck-duyuru inert: Enter'la boş mağaza adı hatası diyalogun kendi canlı bölgesinden okunur (alanHata) */
    dlg.cbCanli=fm.appendChild(h('p',{class:'sr',role:'status','aria-live':'polite'}));
    fm.addEventListener('submit',function(e){e.preventDefault();if(magazaDogrula(pf))dlg.close('ekle')});
    /* zemine tıklayınca kapanır (kit modalBagla deseni: basma da zeminde başladıysa; girdide metin seçip dışarı sürüklemek kapatmaz).
       Diyalog dinamik kurulduğu için kitin sayfa açılışındaki bağlaması ona ulaşmaz; değerler S.pd'de kalır */
    var zBas=null;
    dlg.addEventListener('pointerdown',function(e){zBas=e.target});
    dlg.addEventListener('click',function(e){var z=e.target===dlg&&zBas===dlg;zBas=null;if(z&&dlg.open)dlg.close('iptal')});
    d.body.appendChild(dlg);
    var ck=window.ck;
    if(ck&&ck.modal&&ck.modal.ac)ck.modal.ac(dlg,tetik);
    else{
      try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}
      var x=dlg.querySelector('.ck-modal__govde input');if(x)x.focus();
      dlg.addEventListener('close',function(){if(tetik&&tetik.isConnected)tetik.focus()},{once:true});
    }
    /* kitin odak dönüşünden sonra kaydedilir: ekleme odağı ilk yeni cevaba taşır */
    dlg.addEventListener('close',function(){
      var v=dlg.returnValue;if(R.paketDlg===dlg)R.paketDlg=null;
      setTimeout(function(){if(dlg.parentNode)dlg.parentNode.removeChild(dlg)},200);/* kitin çıkış geçişi (150 ms) bitsin */
      if(v==='ekle')paketEkle(pd.deger,pd.sektor);
    },{once:true});
  }
  /* Paket cevaplarını mevcut bota ekler (sıra: doldurulmuş niyetler, paket, yer tutuculu şablon artıkları): aynı k varsa atlar ya da yer tutuculuysa değiştirir, SN.NIYET sınırına uyar, kalmayan niyetlere giden n: butonlarını düşürür */
  function paketEkle(deger,sektor){
    var pk=PK().doldur(S.tas.dil==='en'?'en':'tr',deger,sektor);
    var l=S.tas.niyetler||(S.tas.niyetler=[]);
    var once={};l.forEach(function(n){if(n&&n.k)once[n.k]=1});
    var sn=PK().birlestir(l,pk.niyetler,SN.NIYET),eklenen=sn.eklenen,degisen=sn.degisen,atlanan=sn.atlanan;
    /* C6 B-3/2: atlananı "zaten vardı" ve "liste dolu" diye ayır (birlestir ikisini tek sayıda verir) */
    var vardi=Math.max(0,Math.min(atlanan,pk.niyetler.filter(function(n){return once[n.k]}).length-degisen.length));
    var var_={};l.forEach(function(n){var_[n.k]=1});
    function gecerli(b){return b.hedef.indexOf('n:')!==0||var_[b.hedef.slice(2)]}
    eklenen.concat(degisen).forEach(function(n){n.butonlar=(n.butonlar||[]).filter(gecerli)});
    var menuDoldu=false,karsDoldu=false;
    if(!(S.tas.menu||[]).length&&pk.menu.length){S.tas.menu=pk.menu.filter(gecerli).slice(0,SN.MENU);menuDoldu=!!S.tas.menu.length}
    if(!(S.tas.karsilama||'').trim()&&pk.karsilama){S.tas.karsilama=pk.karsilama.slice(0,SN.KARSILAMA);karsDoldu=true}
    if(!eklenen.length&&!degisen.length&&!menuDoldu&&!karsDoldu){
      geriBildir(l.length>=SN.NIYET?f(T('Liste dolu: en çok {n} hazır cevap olabilir.','The list is full: up to {n} quick replies.'),{n:SN.NIYET}):T('Paketteki cevapların hepsi zaten listede.','Every reply in the pack is already in your list.'),'uyari');return;
    }
    degisti();
    sekmeCiz();
    /* C15 inceleme 4: Göster yalnız bu paketin getirdiği yer tutucu varsa (eylemli toast kalıcıdır); yeni paket toast'u öncekini
       kapatır (hataToast deseni): kalıcı toast en çok 3 kuralı (hata + Geri al + buton kaldır) paketle bozulmaz */
    var yeniY=eklenen.concat(degisen).filter(yerVar).length;
    if(paketToast){try{paketToast.kapat()}catch(e){}paketToast=null}
    var pt=geriBildir(paketMetni({e:eklenen.length,d:degisen.length,v:vardi,s:atlanan-vardi,menu:menuDoldu,kars:karsDoldu,y:yeniY}),
      'ok',yeniY?{ad:T('Göster','Show'),fn:function(){yerGoster()}}:null);
    if(yeniY)paketToast=pt;
    var yeniK=eklenen.concat(degisen),ilkN=l.filter(function(n){return yeniK.indexOf(n)>=0})[0];
    var sec=function(){return ilkN&&d.querySelector('.cb-niyet-liste [data-k="'+css(ilkN.k)+'"]')},kart=sec();
    /* C15 inceleme 2: süzgeç ilk yeni cevabı gizliyorsa süzgeç temizlenir (eklenen görünmeden kalmasın) */
    if(kart&&kart.hidden){suzgecSifirla();niyetSuzUygula(false);kart=sec()}
    var ilk=kart&&kart.querySelector('.cb-niyet-ac');
    (ilk||R.yeniNiyet||d.body).focus();
  }
  var paketToast=null;
  /* C6 B-3/2: paket sonucu tek cümle; sıfır olan parça yazılmaz. Ör. "Paket eklendi: 15 cevap güncellendi, 2 cevap zaten vardı."
     y: eklenen/değişen cevaplardan hâlâ köşeli parantezli yer tutucusu olanların sayısı (varsa cümlenin sonuna) */
  function paketMetni(o){
    var c=function(n,tek,cok){return f(n===1?tek:cok,{n:sayi(n)})},p=[];
    if(o.e)p.push(c(o.e,T('{n} yeni cevap geldi','{n} new reply'),T('{n} yeni cevap geldi','{n} new replies')));
    if(o.d)p.push(c(o.d,T('{n} cevap güncellendi','{n} updated'),T('{n} cevap güncellendi','{n} updated')));
    if(o.v)p.push(c(o.v,T('{n} cevap zaten vardı','{n} already there'),T('{n} cevap zaten vardı','{n} already there')));
    if(o.s>0)p.push(c(o.s,T('{n} cevap liste dolu olduğu için eklenmedi','{n} skipped (list full)'),T('{n} cevap liste dolu olduğu için eklenmedi','{n} skipped (list full)')));
    if(o.menu)p.push(T('menü kuruldu','menu set up'));
    if(o.kars)p.push(T('karşılama mesajı yazıldı','welcome message filled in'));
    var m=T('Paket eklendi','Pack added')+(p.length?': '+p.join(', '):'');
    if(o.y)m+='; '+c(o.y,T('{n} cevapta doldurman gereken yer var','{n} reply has parts left to fill in'),T('{n} cevapta doldurman gereken yer var','{n} replies have parts left to fill in'));
    return m+'.';
  }
  function karsilamaOnizle(){
    if(!R.karsOn)return;bosalt(R.karsOn);
    var t=(S.tas.karsilama||'').trim()||metinVars(S.tas,'karsilama');
    R.karsOn.appendChild(h('p',{class:'cb-balon cb-balon-bot',text:t}));
    var m=S.tas.menu||[];
    if(m.length){var r=h('div',{class:'cb-pil-sira'});m.forEach(function(b){r.appendChild(pil(b))});R.karsOn.appendChild(r)}
  }
  function botSil(btn){
    var id=S.bot.id;var geri=api.mesgul(btn,T('Siliniyor…','Deleting…'));
    clearTimeout(KZ.t);
    istek('/gen/bot/'+id+'/sil','POST',{}).then(function(j){
      geri();
      if(!j.ok){eylemHata(j);return}
      S.botlar=S.botlar.filter(function(b){return b.id!==id});
      if(S.kota&&S.kota.bot)S.kota.bot.used=Math.max(0,(S.kota.bot.used||1)-1);
      S.bot=null;S.tas=null;lsYaz('smc-cb-bot','');
      geriToastKapat();geriBildir(T('Bot silindi.','Bot deleted.'),'ok');
      if(S.botlar.length)botYukle(S.botlar[0].id);else sihirbaz(false);
    });
  }
  function yeniK(){var k;do{k='n'+Date.now().toString(36)+(uid++).toString(36)}while((S.tas.niyetler||[]).some(function(n){return n.k===k}));return k.slice(0,24)}
  function niyetEkle(ornek){
    var l=S.tas.niyetler||(S.tas.niyetler=[]);
    if(l.length>=SN.NIYET){geriBildir(f(T('En çok {n} hazır cevap ekleyebilirsin.','You can add up to {n} quick replies.'),{n:SN.NIYET}),'uyari');return}
    var k=yeniK();
    var n={k:k,ad:ornek?ornek.slice(0,SN.NIYET_AD):'',ornekler:ornek?[ornek.slice(0,SN.ORNEK_UZ)]:[],anahtarlar:[],cevap:'',butonlar:[],aktif:true};
    l.push(n);S.acik[k]=true;
    suzgecSifirla(); /* C15 inceleme 2: süzgeç/arama açıkken yeni (boş, açık) cevap gizli kalmasın */
    niyetListeCiz();degisti();
    var kartE=R.niyetListe.lastChild;
    if(kartE){kartE.scrollIntoView({block:'nearest'});var x=kartE.querySelector(ornek?'textarea':'input.kutu');if(x)x.focus()}
  }
  function niyetListeCiz(){
    if(!R.niyetListe)return;
    bosalt(R.niyetListe);
    var l=S.tas.niyetler||[];
    l.forEach(function(n,i){R.niyetListe.appendChild(niyetKart(i))});
    var say=d.getElementById('cb-niyet-say');if(say)say.textContent=l.length+' / '+SN.NIYET;
    if(!l.length)R.niyetListe.appendChild(h('div',{class:'bos cb-bos-k',role:'listitem'},h('p',{text:T('Henüz hazır cevap yok. İlk cevabını ekle; örneğin "Kargo ne zaman gelir?"','No quick replies yet. Add your first one, e.g. "When will my order arrive?"')})));
    if(R.yeniNiyet){var nDolu=l.length>=SN.NIYET;R.yeniNiyet.setAttribute('aria-disabled',nDolu?'true':'false');
      if(R.niyetDolu){R.niyetDolu.hidden=!nDolu;dby(R.yeniNiyet,R.niyetDolu.id,nDolu)}}
    niyetSuzUygula(false);
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(R.niyetListe);
  }
  function niyetKartYenile(i){
    if(!R.niyetListe)return;var eski=R.niyetListe.children[i];if(!eski)return;
    var y=niyetKart(i);y.hidden=eski.hidden;R.niyetListe.replaceChild(y,eski);
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(y);
  }
  /* =====================================================================
   * C15 B-2/3: hazır cevap süzgeci. Durum bot başına (S.nsuz; bot değişince sıfırlanır): tur '' (Tümü) | 'kapali' | 'doldur',
   * ara: ad + örnek soru + anahtar kelimede büyük/küçük harf duyarsız arama. Kartlar hep çizilir, süzgeç yalnız hidden verir
   * (dizin = S.tas.niyetler sırası; taşı/sil/geri al aynı kalır). Sıralama (tutamaç, ok tuşları, ⋯ Yukarı/Aşağı) yalnız Tümü'de
   * ve arama boşken; değilse tutamaç gizlenir, nedeni listenin tarifinde okunur. Araç çubuğu ≥8 cevapta ya da süzgeç açıkken görünür.
   * Düzenlerken (cevap metni yazılırken) kart süzgeçten düşmez: sayılar ve "Doldur" rozeti yerinde, süzme bir sonraki çizimde.
   * ===================================================================== */
  var NIYET_ARAC_ESIK=8;
  function niyetSuzDurum(){var id=S.bot&&S.bot.id,z=S.nsuz;if(!z||z.id!==id)z=S.nsuz={id:id,tur:'',ara:''};return z}
  /* saf: hangi cevaplar görünür (boolean dizisi). yv: yer tutucu sınaması (yerVar) */
  function niyetSuz(l,tur,ara,yv){
    var a=String(ara||'').trim().toLocaleLowerCase(LOC);
    return (l||[]).map(function(n){
      if(!n)return false;
      if(tur==='kapali'&&n.aktif!==false)return false;
      if(tur==='doldur'&&!yv(n))return false;
      if(!a)return true;
      return [n.ad].concat(n.ornekler||[],n.anahtarlar||[]).some(function(x){return String(x||'').toLocaleLowerCase(LOC).indexOf(a)>=0});
    });
  }
  function yerSay(){var c=0;((S.tas&&S.tas.niyetler)||[]).forEach(function(n){if(yerVar(n))c++});return c}
  function siralanir(){var z=niyetSuzDurum();return !z.tur&&!String(z.ara||'').trim()}
  function suzgecSifirla(){var z=niyetSuzDurum();z.tur='';z.ara=''}
  /* ⋯ menüsündeki Yukarı/Aşağı taşı öğesinin kapalı nedeni (null: açık). Süzgeç değişince niyetSuzUygula yerinde yeniden yazar */
  function tasiNeden(yon,i,son,sira){
    if(!sira)return T(', süzgeç açıkken sıralanmaz',', not while filtering');
    if(yon==='yukari'&&i===0)return T(', zaten en üstte',', already at the top');
    if(yon==='asagi'&&i===son)return T(', zaten en altta',', already at the bottom');
    return null;
  }
  function ogeNeden(x,neden){var e=x.querySelector('.sr');if(e)x.removeChild(e);
    if(neden){x.setAttribute('aria-disabled','true');x.appendChild(sr(neden))}else x.removeAttribute('aria-disabled')}
  function niyetSuzUygula(duyur){
    var L=R.niyetListe;if(!L||!S.tas)return;
    var l=S.tas.niyetler||[],z=niyetSuzDurum(),gor=niyetSuz(l,z.tur,z.ara,yerVar),say=0,sira=siralanir();
    var son=l.length-1;
    l.forEach(function(n,i){var c=L.children[i];if(c&&c.getAttribute('data-k')===String(n.k)){c.hidden=!gor[i];if(gor[i])say++;
      /* C15 inceleme 1: taşı öğeleri süzgeçle birlikte açılır/kapanır (menü kart çizilirken bir kez kuruluyordu) */
      ['yukari','asagi'].forEach(function(yon){var x=c.querySelector('.cb-diger-panel [data-islem="'+yon+'"]');if(x)ogeNeden(x,tasiNeden(yon,i,son,sira))})}});
    L.classList.toggle('cb-niyet-suzulu',!sira);
    if(R.niyetSiraNot)R.niyetSiraNot.textContent=sira?'':T('Süzgeç açıkken sıralama kapalı; sıralamak için Tümü\'yü seç ve aramayı temizle.','Reordering is off while filtering; choose All and clear the search to reorder.');
    /* C15 inceleme 3: araç çubuğu odak içindeyken gizlenirse odak ilk görünür cevaba (BODY'ye düşmez) */
    var aracOdak=R.niyetArac&&!R.niyetArac.hidden&&R.niyetArac.contains(d.activeElement);
    if(R.niyetArac){R.niyetArac.hidden=!(l.length>=NIYET_ARAC_ESIK||!sira);
      if(R.niyetAra&&R.niyetAra.value!==z.ara)R.niyetAra.value=z.ara;
      if(R.niyetSeg)Array.prototype.forEach.call(R.niyetSeg.querySelectorAll('input'),function(x){x.checked=x.value===z.tur})}
    var bos=!!l.length&&!say;L.hidden=bos;
    if(R.niyetBos){R.niyetBos.hidden=!bos;
      if(bos)durumCiz(R.niyetBos,{baslik:z.tur==='doldur'&&!String(z.ara).trim()?T('Doldurulacak cevap kalmadı','No replies left to fill in'):T('Bu süzgeçte cevap yok','No replies match this filter'),
        metin:String(z.ara).trim()?f(T('“{a}” için ad, örnek soru ya da anahtar kelimede eşleşme yok.','Nothing matches “{a}” in names, sample questions or keywords.'),{a:String(z.ara).trim()}):null,
        eylem:{ad:T('Süzgeci temizle','Clear filter'),fn:function(){niyetSuzTemizle()}}});
      else bosalt(R.niyetBos)}
    if(aracOdak&&R.niyetArac.hidden){var ilkAc=Array.prototype.filter.call(L.querySelectorAll('.cb-niyet-ac'),gorunur)[0];if(ilkAc||R.yeniNiyet)(ilkAc||R.yeniNiyet).focus()}
    yerIsaretYaz();
    if(duyur&&R.niyetAraN){var m=sira?f(T('Tüm cevaplar gösteriliyor: {n}','Showing all replies: {n}'),{n:sayi(l.length)}):f(T('{n} cevap gösteriliyor','{n} replies shown'),{n:sayi(say)});
      R.niyetAraN.textContent='';setTimeout(function(){if(R.niyetAraN)R.niyetAraN.textContent=m},30)}
  }
  /* yer tutucu sayıları: üstteki uyarı + "Doldurulacak" rozeti (yazarken her tuşta çağrılır; metin yalnız sayı değişince yazılır) */
  function yerIsaretYaz(){
    var n=yerSay();
    if(R.niyetDolR)rozetYaz(R.niyetDolR,n,T(', {n} cevap',', {n} replies'));
    adimKartYaz();
    var u=R.yerUyari;if(!u)return;u.hidden=!n;
    if(u.say!==n){u.say=n;u.baslik.textContent=f(n===1?T('{n} cevapta doldurulmamış yer var','{n} reply has a part left to fill in'):T('{n} cevapta doldurulmamış yer var','{n} replies have parts left to fill in'),{n:sayi(n)})}
  }
  function niyetSuzTemizle(){
    var z=niyetSuzDurum();z.tur='';z.ara='';niyetSuzUygula(true);
    var x=R.niyetAra&&gorunur(R.niyetAra)?R.niyetAra:R.niyetListe&&R.niyetListe.querySelector('.cb-niyet-ac');if(x)x.focus();
  }
  /* A-06/2b: "Göster" (uyarıdan ya da paket toast'undan) süzgeci Doldurulacak'a alır, aramayı temizler; odak ilk yer tutuculu cevapta */
  function yerGoster(){
    if(S.sekme!=='cevaplar'){if(!sekmeBirak('cevaplar'))return;sekmeSec('cevaplar',false)}
    var z=niyetSuzDurum();z.tur='doldur';z.ara='';niyetSuzUygula(true);
    var l=S.tas.niyetler||[],i=-1;l.some(function(n,j){if(yerVar(n)){i=j;return true}return false});
    var c=i>=0&&R.niyetListe?R.niyetListe.children[i]:null,x=c&&c.querySelector('.cb-niyet-ac');
    if(R.niyetArac&&gorunur(R.niyetArac))R.niyetArac.scrollIntoView({block:'start'});
    /* C15 inceleme 8: bayat toast'tan basıldıysa (doldurulacak kalmadı) odak boş durumun düğmesine */
    if(!x)x=(R.niyetBos&&!R.niyetBos.hidden&&R.niyetBos.querySelector('button'))||R.yeniNiyet;
    if(x)x.focus({preventScroll:true});
  }
  function yerUyariKur(){
    var id=yid('yu'),ik=ikon('uyari');ik.setAttribute('class','cb-ikon ck-ikon');
    var bas=h('p',{class:'ck-uyari__baslik',id:id});
    var g=dugme('btn-cizgi btn-kucuk cb-yer-goster',T('Göster','Show'),function(){yerGoster()},{'aria-describedby':id});
    /* C15 inceleme 6: role yok — sayı her tuşta değişebilir, sürekli okunmasın (değişiklik toast ve "Doldur" rozetiyle duyurulur) */
    var u=h('div',{class:'ck-uyari ck-uyari--uyari cb-yer-uyari',hidden:true},ik,
      h('div',{class:'ck-uyari__govde'},bas,
        h('p',{class:'ck-uyari__metin',text:T('Ziyaretçi bu yerleri “[buraya yaz]” olarak görür. Cevabı açıp kendi bilginle değiştir.','Visitors see these parts as “[write here]”. Open the reply and put in your own details.')}),
        h('div',{class:'ck-uyari__eylem'},g)));
    u.baslik=bas;u.say=-1;
    return u;
  }
  /* C17 A-10/1: oluşturmadan sonra bir kez gösterilen "Botun hazır — iki adım kaldı" kartı, Cevaplar'ın en üstünde. Adımlar:
     (1) "{n} cevaptaki boş yerleri doldur" — yalnız n>0; C15 yerGoster (Doldurulacak süzgeci, odak ilk yer tutuculu cevapta);
     (2) "Kodu sitene ekle" — C16 "Sitene kur" kartı (kurGoster: Kanallar, odak altyapı seçicide).
     Durum localStorage smc-cb-ilk-<id> (lsAl/lsYaz try içinde): 'ac' iki adım · 'kod' kod kopyalandı / eklenti indirildi / geliştiriciye
     gönderildi (adimKod) · 'kapali' "Sonra" ya da adım kalmadı; başka değer (eski botlar) kart yok. Karttaki düğmeler ikincil (tek amber
     Kaydet); bot oluşturma sonuç bildirdiği için kit ck-uyari--ok (§2.9). Boş yer sayısı yazarken değişince yerIsaretYaz yeniler */
  var ILK_LS='smc-cb-ilk-';
  function adimDurum(){var id=S.bot&&S.bot.id;if(id==null)return '';var v=lsAl(ILK_LS+id);return v==='ac'||v==='kod'?v:''}
  function adimListe(){var v=adimDurum(),l=[];if(!v)return l;if(yerSay()>0)l.push('doldur');if(v==='ac')l.push('kod');return l}
  function adimKapat(){if(S.bot)lsYaz(ILK_LS+S.bot.id,'kapali')}
  function adimKod(){if(adimDurum()==='ac')lsYaz(ILK_LS+S.bot.id,yerSay()>0?'kod':'kapali')}
  function adimKartKur(){
    R.adimK=null;R.adimBas=null;R.adimL=null;R.adimMetin=null;
    if(!adimDurum())return null;
    if(!adimListe().length){adimKapat();return null} /* adımlar başka yoldan bittiyse (ör. yerler dolduruldu, sayfa yenilendi) kart yok */
    var id=yid('ilk'),ik=ikon('tamam');ik.setAttribute('class','cb-ikon ck-ikon');
    R.adimBas=h('h2',{class:'ck-uyari__baslik',id:id,tabindex:'-1'});
    R.adimL=h('ol',{class:'cb-ilk-adim'});
    R.adimMetin=h('p',{class:'ck-uyari__metin',text:T('Test et ile hemen deneyebilirsin. Sitende çalışması için:','You can try it right away with Test. To get it running on your site:')});
    R.adimSonra=dugme('btn-metin btn-kucuk cb-ilk-sonra',T('Sonra','Later'),function(){adimKapat();adimKaldir(true)});
    R.adimK=h('section',{class:'ck-uyari ck-uyari--ok cb-ilk','aria-labelledby':id},ik,
      h('div',{class:'ck-uyari__govde'},R.adimBas,R.adimMetin,R.adimL,h('div',{class:'ck-uyari__eylem'},R.adimSonra)));
    adimKartYaz();
    return R.adimK;
  }
  /* İnceleme 2: kod adımında, seçili altyapı düz satır kodsa (varsayılan "Kod yapıştırarak"), web açık, alan adı ve anahtar hazırsa kod
     karttan doğrudan kopyalanır (sihirbazdan sonra bir etkileşim eksik); "Kurulum adımları" C16 kartına götürür. Öteki altyapılar
     (eklenti, GTM, geliştirici) ya da eksik ayarda tek düğme "Kodu sitene ekle" kalır: oradaki rehber ve uyarı gerekir */
  function adimKopyaUygun(){
    var w=(S.tas&&S.tas.web)||{},sec=lsAl(KUR_LS);
    return (!sec||sec==='kod')&&!!w.aktif&&(w.alanlar||[]).length>0&&/^wk_[A-Za-z0-9_-]{24}$/.test(w.anahtar||'');
  }
  function adimKopya(b){
    var an=anahtarVar();if(!an)return;var metin=kodSatir(an);
    var olmaz=function(){kurGoster();var p=R.kurKart&&R.kurKart.querySelector('.cb-kur-kod');if(p){p.focus({preventScroll:true});secMetin(p)}};
    if(!navigator.clipboard||!navigator.clipboard.writeText){olmaz();return}
    navigator.clipboard.writeText(metin).then(function(){
      geriBildir(T('Kod kopyalandı. Sitendeki her sayfada </body> etiketinden hemen önce yapıştır.','Code copied. Paste it right before </body> on every page of your site.'),'ok');
      adimKod();adimKartYaz();
    },olmaz);
  }
  /* adım listesi yalnız adım ya da sayı değişince yeniden yazılır; odak bir adım düğmesindeyse aynı adıma, o adım bittiyse kalan ilk
     adıma geçer. Adım kalmadıysa kart "Adımlar tamam" durumuna geçer (adimTamam) */
  function adimKartYaz(){
    var k=R.adimK;if(!k||!R.adimL||k.tamam)return;
    var l=adimListe(),n=yerSay(),kop=l.indexOf('kod')>=0&&adimKopyaUygun();
    if(!l.length){if(adimDurum())adimKapat();adimTamam();return}
    var anah=l.join('|')+'|'+n+'|'+kop;if(k.anah===anah)return;k.anah=anah;
    R.adimBas.textContent=l.length>1?T('Botun hazır — iki adım kaldı','Your bot is ready — two steps left'):T('Botun hazır — bir adım kaldı','Your bot is ready — one step left');
    var ae=d.activeElement,ic=!!(ae&&R.adimL.contains(ae)),od=ic?ae.getAttribute('data-adim'):null,odaklandi=false,ilkB=null;
    bosalt(R.adimL);
    l.forEach(function(a){
      var hid=yid('ilka'),li,bl;
      if(a==='doldur'){
        var b=dugme('btn-cizgi btn-kucuk',f(n===1?T('{n} cevaptaki boş yerleri doldur','Fill in the blanks in {n} reply'):T('{n} cevaptaki boş yerleri doldur','Fill in the blanks in {n} replies'),{n:sayi(n)}),function(){yerGoster()},{'data-adim':'doldur','aria-describedby':hid});
        bl=[b];li=h('li',null,b,h('p',{class:'ipucu',id:hid,text:T('Ziyaretçi bu yerleri “[buraya yaz]” olarak görür.','Visitors see these parts as “[write here]”.')}));
      }else if(kop){
        var kb=dugme('btn-cizgi btn-kucuk',T('Kodu kopyala','Copy code'),adimKopya,{ik:'kopya','data-adim':'kopya','aria-describedby':hid});
        var rb=dugme('btn-metin btn-kucuk',T('Kurulum adımları','Setup steps'),function(){kurGoster()},{'data-adim':'kod'});
        bl=[kb,rb];li=h('li',null,h('div',{class:'cb-ilk-sira'},kb,rb),h('p',{class:'ipucu',id:hid,text:T('Sitendeki her sayfada </body> etiketinden hemen önce yapıştır. WordPress, Shopify gibi altyapılar için Kurulum adımları.','Paste it right before </body> on every page of your site. For WordPress, Shopify and similar platforms, see Setup steps.')}));
      }else{
        var gb=dugme('btn-cizgi btn-kucuk',T('Kodu sitene ekle','Add the code to your site'),function(){kurGoster()},{'data-adim':'kod','aria-describedby':hid});
        bl=[gb];li=h('li',null,gb,h('p',{class:'ipucu',id:hid,text:T('Altyapını seç ve kodu kopyala; bot sitende çalışmaya başlar.','Pick your platform and copy the code; the bot starts working on your site.')}));
      }
      R.adimL.appendChild(li);
      bl.forEach(function(x){if(!ilkB)ilkB=x;if(!odaklandi&&od&&x.getAttribute('data-adim')===od){x.focus();odaklandi=true}});
    });
    if(ic&&!odaklandi&&ilkB)ilkB.focus();
  }
  /* İnceleme 7: son adım bitince kart kalkmaz (yazarken içerik kaymasın); "Adımlar tamam" durumuna geçer, liste boşalır, düğme "Kapat".
     Durum zaten 'kapali': sonraki çizimde kart yok. Odak karttaysa başlığa, değilse yalnız duyurulur */
  function adimTamam(){
    var k=R.adimK;if(!k||k.tamam)return;k.tamam=true;
    var ic=k.contains(d.activeElement);
    R.adimBas.textContent=T('Adımlar tamam','Steps done');
    if(R.adimMetin)R.adimMetin.textContent=T('Kod sitende olunca siteni aç ve alt köşedeki sohbet balonunu kontrol et.','Once the code is on your site, open it and check the chat bubble in the bottom corner.');
    bosalt(R.adimL);R.adimL.hidden=true;
    if(R.adimSonra)R.adimSonra.textContent=T('Kapat','Close');
    if(ic)R.adimBas.focus();else canliDuyur(T('Adımlar tamam.','Steps done.'));
  }
  /* "Sonra"/"Kapat" ya da odak karttayken kart kalkınca odak sekme paneline (BODY'ye düşmez) */
  function adimKaldir(odakla){
    var k=R.adimK;R.adimK=null;R.adimBas=null;R.adimL=null;R.adimMetin=null;R.adimSonra=null;if(!k||!k.parentNode)return;
    var ic=k.contains(d.activeElement);k.parentNode.removeChild(k);
    if((odakla||ic)&&R.panel)R.panel.focus({preventScroll:true});
  }
  /* (2) Kodu sitene ekle: Kanallar'a geçer (çip girdisinde geçersiz yazı varsa geçmez, sekmeBirak), "Sitene kur" kartı başa kayar, odak
     "Siten hangi altyapıda?" seçicisinde (kartın ilk sorusu; ardından Tab ile Kodu kopyala) */
  function kurGoster(){
    if(S.sekme!=='kanallar'){if(!sekmeBirak('kanallar'))return;sekmeSec('kanallar',false)}
    var k=R.kurKart;if(!k||!k.isConnected)return;
    var s=k.querySelector('.cb-kur-sec select');
    k.scrollIntoView({block:'start'});
    if(s)s.focus({preventScroll:true});
  }
  function niyetAracKur(){
    var z=niyetSuzDurum(),aid=yid('na');
    R.niyetAra=h('input',{type:'search',class:'kutu cb-ara-g cb-niyet-ara-g',id:aid,autocomplete:'off',spellcheck:'false',enterkeyhint:'search',
      placeholder:T('Ad, soru ya da kelime ara','Search name, question, keyword'),'aria-describedby':aid+'-n'});
    R.niyetAra.value=z.ara;
    R.niyetAraN=h('span',{class:'sr',id:aid+'-n','aria-live':'polite'});
    R.niyetAra.addEventListener('input',function(){niyetSuzDurum().ara=R.niyetAra.value;niyetSuzUygula(true)});
    R.niyetAra.addEventListener('keydown',function(e){if(e.key==='Escape'&&R.niyetAra.value){e.preventDefault();R.niyetAra.value='';niyetSuzDurum().ara='';niyetSuzUygula(true)}});
    R.niyetDolR=h('span',{class:'cb-rozet-kap'});
    var seg=segment('cb-niyet-suz',T('Hazır cevapları süz','Filter quick replies'),[{d:'',ad:T('Tümü','All')},{d:'kapali',ad:T('Kapalı','Off')},
      {d:'doldur',ad:T('Doldurulacak','To fill in'),rozet:R.niyetDolR}],z.tur,function(v){niyetSuzDurum().tur=v;niyetSuzUygula(true)},{gizli:true});
    seg.classList.add('cb-durum-cip','cb-niyet-suz');cipKaydir(seg);
    R.niyetSeg=seg;
    return h('div',{class:'cb-niyet-arac',hidden:true},
      h('div',{class:'cb-ara'},h('label',{class:'sr','for':aid,text:T('Hazır cevaplarda ara','Search quick replies')}),ikon('ara'),R.niyetAra,R.niyetAraN),seg);
  }
  /* C15 B-2/2: satır ⋯ menüsü öğesi (C14 butonDuzenleyici ⋯ deseni: ck-acilir__oge + data-islem; kapalıysa aria-disabled + okunan neden) */
  function menuOge(ik,metin,islem,fn,neden,cls){var x=h('button',{type:'button',class:'ck-acilir__oge'+(cls?' '+cls:''),'data-islem':islem},ikon(ik),h('span',{text:metin}));
    if(neden)ogeNeden(x,neden);
    x.addEventListener('click',function(e){if(x.getAttribute('aria-disabled')==='true'){e.preventDefault();return}if(!api.bosMu(x))fn(x,e)});return x}
  /* B-2/2: "Kopyasını oluştur" — aynı cevap yeni k ile hemen altına (butonlar dahil, kapalıysa kapalı); odak yeni satırın açma düğmesinde */
  function niyetKopya(i){
    var l=S.tas.niyetler;if(!l||!l[i]||l.length>=SN.NIYET)return;
    var n=kopyala(l[i]),ad=(n.ad||T('Adsız cevap','Untitled reply')).trim();
    n.k=yeniK();n.ad=f(T('{a} (kopya)','{a} (copy)'),{a:ad.slice(0,Math.max(1,SN.NIYET_AD-9))}).slice(0,SN.NIYET_AD);
    l.splice(i+1,0,n);
    niyetListeCiz();degisti();
    var c=R.niyetListe.children[i+1],x=c&&c.querySelector('.cb-niyet-ac');if(x)x.focus();
    canliDuyur(f(T('“{a}” oluşturuldu.','“{a}” created.'),{a:n.ad}));
  }
  function niyetTasi(i,j,odakSinif){
    var l=S.tas.niyetler;if(!siralanir()){niyetListeCiz();return} /* C15 inceleme 1: süzgeç açıkken gizli komşuyla yer değiştirmez */
    if(j<0||j>=l.length||i===j)return;
    var x=l.splice(i,1)[0];l.splice(j,0,x);
    niyetListeCiz();degisti();
    var k=R.niyetListe.children[j];if(k){var b=k.querySelector(odakSinif||'.cb-tut');if(b&&b.getAttribute('aria-disabled')!=='true')b.focus();else if(k.querySelector('.cb-tut'))k.querySelector('.cb-tut').focus()}
    canliDuyur(f(T('{a}: {n}. sıraya taşındı','{a}: moved to position {n}'),{a:x.ad||T('Adsız cevap','Untitled reply'),n:j+1}));
  }
  /* Faz 12: ortak window.ckDuyur (yalnız son metin); yoksa yerel bölge, önceki zamanlayıcı iptal edilir */
  function canliDuyur(m){if(window.ckDuyur){window.ckDuyur(m);return}if(!R.canli){R.canli=h('p',{class:'sr',role:'status','aria-live':'polite'});kok.appendChild(R.canli)}clearTimeout(R.canliZ);R.canli.textContent='';R.canliZ=setTimeout(function(){R.canli.textContent=m},30)}
  function niyetOzet(n){var o=(n.ornekler||[]).length,a=(n.anahtarlar||[]).length;
    return f(T('{o} örnek · {a} anahtar kelime',(o===1?'{o} sample':'{o} samples')+' · '+(a===1?'{a} keyword':'{a} keywords')),{o:o,a:a})}
  function niyetKart(i){
    var n=S.tas.niyetler[i],y='niyetler.'+i,acik=!!S.acik[n.k],kid=String(n.k).replace(/[^a-z0-9_-]/gi,'_'),bid='cb-nb-'+kid,gid='cb-ng-'+kid;
    var li=h('div',{class:'cb-niyet sheet rw'+(n.aktif===false?' cb-niyet-kapali':''),role:'listitem','data-k':n.k});
    var tut=h('button',{type:'button',class:'cb-ikon-d cb-tut','aria-label':f(T('Taşı: {a}. Ok tuşlarıyla sırasını değiştir.','Move: {a}. Use arrow keys to reorder.'),{a:n.ad||T('Adsız cevap','Untitled reply')})},ikon('tut'));
    tut.addEventListener('keydown',function(e){if(!siralanir())return;if(e.key==='ArrowUp'){e.preventDefault();niyetTasi(i,i-1)}else if(e.key==='ArrowDown'){e.preventDefault();niyetTasi(i,i+1)}});
    surukleKur(tut,li,i);
    var adSp=h('span',{class:'cb-niyet-ad rw-t',text:n.ad||T('Adsız cevap','Untitled reply')});
    /* C15 B-2/3: yer tutuculu cevapta özet satırının başında "Doldur" rozeti (uyarı tonu); yazarken yerinde güncellenir */
    var dolR=h('span',{class:'ck-rozet ck-rozet--uyari cb-doldur',text:T('Doldur','Fill in'),hidden:!yerVar(n)});
    var ozM=h('span',{class:'cb-niyet-oz-m',text:niyetOzet(n)});
    var ozSp=h('span',{class:'cb-niyet-oz'},dolR,ozM);
    function dolYaz(){var v=yerVar(S.tas.niyetler[i]);if(dolR.hidden===v)dolR.hidden=!v;yerIsaretYaz()}
    var ac=h('button',{type:'button',class:'cb-niyet-ac',id:bid,'aria-expanded':acik?'true':'false','aria-controls':acik?gid:null},
      h('span',{class:'cb-niyet-baslik'},adSp,ozSp),ikon('asagi')); /* C1 B-2/1: ok sabit, açıkken CSS 180° çevirir */
    /* Faz 10: aç/kapa yerinde — kart ve düğme aynı kalır (id sabit), yalnız gövde eklenir/kaldırılır; odak düğmede kalır */
    var g=null,kayitSil=null;
    ac.addEventListener('click',function(){
      S.acik[n.k]=!S.acik[n.k];var a=!!S.acik[n.k];
      if(a&&!g){g=govdeKur();li.appendChild(g)}else if(!a&&g){if(kayitSil){kayitSil();kayitSil=null}if(g.parentNode)g.parentNode.removeChild(g);g=null}
      ac.setAttribute('aria-expanded',a?'true':'false');if(a)ac.setAttribute('aria-controls',gid);else ac.removeAttribute('aria-controls');
      var O=window.ckOdak;if(d.activeElement!==ac){if(O&&O.odakVer)O.odakVer([ac,R.yeniNiyet]);else ac.focus()}
    });
    var akt=anahtar(f(T('Açık: {a}','On: {a}'),{a:n.ad||T('Adsız cevap','Untitled reply')}),n.aktif!==false,function(v){S.tas.niyetler[i].aktif=v;li.classList.toggle('cb-niyet-kapali',!v);degisti()},{kucuk:true,gizliEtiket:true});
    /* C15 B-2/2: satır [tutamaç][ad + özet][anahtar][⋯]. Yukarı/Aşağı taşı satırdan ⋯ menüsüne (C14 menü düzenleyici deseni: kit ck-acilir +
       data-ck-acilir-liste, tehlikeli öğe ayraçtan sonra en altta). Uçta ya da süzgeç açıkken taşı öğesi aria-disabled + nedeni okunur;
       liste doluysa Kopyasını oluştur da. Sil onaysız, C6 toast'u + Geri al (niyetSil). Odak taşınan satırın ⋯'sine döner */
    var pid=yid('nm'),son=S.tas.niyetler.length-1,sira=siralanir(),dolu=S.tas.niyetler.length>=SN.NIYET;
    var digAd=f(T('Cevap işlemleri: {a}','Reply actions: {a}'),{a:n.ad||T('Adsız cevap','Untitled reply')});
    var dB=h('button',{type:'button',class:'cb-ikon-d cb-niyet-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false',
      'aria-label':digAd,'data-ipucu':T('Taşı, kopyala ya da sil','Move, duplicate or delete')},ikon('daha'));
    var pan=h('div',{class:'ck-acilir__panel cb-diger-panel',id:pid},
      h('ul',{class:'ck-acilir__liste','aria-label':digAd},
        h('li',null,menuOge('yukari',T('Yukarı taşı','Move up'),'yukari',function(){niyetTasi(i,i-1,'.cb-niyet-diger-b')},tasiNeden('yukari',i,son,sira))),
        h('li',null,menuOge('asagi',T('Aşağı taşı','Move down'),'asagi',function(){niyetTasi(i,i+1,'.cb-niyet-diger-b')},tasiNeden('asagi',i,son,sira))),
        h('li',null,menuOge('kopya',T('Kopyasını oluştur','Duplicate'),'kopya',function(){niyetKopya(i)},dolu?f(T(', liste dolu (en çok {n})',', list is full (up to {n})'),{n:SN.NIYET}):null))),
      h('hr',{class:'ck-acilir__ayrac'}),
      h('ul',{class:'ck-acilir__liste'},h('li',null,menuOge('cop',T('Cevabı sil','Delete reply'),'sil',function(btn){
        if(window.ck&&typeof window.ck.toast==='function'){niyetSil(i);return}
        onayla(f(T('“{a}” cevabını sil?','Delete “{a}”?'),{a:n.ad||T('Adsız cevap','Untitled reply')}),T('Bu cevaba giden butonlar da kaldırılır.','Buttons that point to this reply are removed too.'),T('Cevabı sil','Delete reply'),function(){niyetSil(i)},dB);
      },null,'ck-acilir__oge--tehlike'))));
    pan.hidden=true;
    li.appendChild(h('div',{class:'cb-niyet-ust'},tut,ac,h('div',{class:'cb-niyet-d rw-a'},akt,h('div',{class:'ck-acilir cb-niyet-diger'},dB,pan))));
    var kHata=h('p',{class:'alan-hata'});
    kaydetAlan(y,ac,kHata);kaydetAlan(y+'.k',ac,kHata);
    li.appendChild(kHata);
    if(acik){g=govdeKur();li.appendChild(g)}
    return li;
    function govdeKur(){
    var g=h('div',{class:'cb-niyet-govde',id:gid,role:'group','aria-labelledby':bid});
    var adK=alanKutu({etiket:T('Cevap adı','Reply name'),deger:n.ad,max:SN.NIYET_AD,alan:y+'.ad',yer:T('Ör. Kargo süresi','e.g. Delivery time'),
      giris:function(v){S.tas.niyetler[i].ad=v;adSp.textContent=v||T('Adsız cevap','Untitled reply');degisti();dolYaz()}});
    g.appendChild(adK.kok);
    var nesne=function(){return S.tas.niyetler[i]};
    /* C15 B-2/4: çip alanlarında Ekle 44×44 ikon düğme (cipAlan); anahtar kelimeler boşsa kapalı details içinde başlar
       (doğrulama "en az biri" aynı: örnek soru ya da anahtar kelime; hata alanı açar) */
    var anK=cipAlan({etiket:T('Anahtar kelimeler','Keywords'),yer:T('Ör. kargo','e.g. shipping'),max:SN.ANAHTAR,maxUz:SN.ANAHTAR_UZ,alan:y+'.anahtarlar',
        ekleAd:T('Anahtar kelime ekle','Add keyword'),ipucu:T('Tek kelime ya da kısa ifade.','A word or short phrase.'),
        al:function(){return nesne().anahtarlar||[]},yaz:function(v){nesne().anahtarlar=v;ozM.textContent=niyetOzet(nesne());degisti()},gecersiz:degisti}).kok;
    var anD=(n.anahtarlar||[]).length?anK:h('details',{class:'cb-sih-yedek cb-anahtar-d'},
      h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:T('Anahtar kelime ekle (isteğe bağlı)','Add keywords (optional)')}),ikon('asagi')),anK);
    g.appendChild(h('div',{class:'cb-iki'},
      cipAlan({etiket:T('Örnek sorular','Sample questions'),yer:T('Ör. kargom ne zaman gelir','e.g. when will my order arrive'),max:SN.ORNEK,maxUz:SN.ORNEK_UZ,alan:y+'.ornekler',
        ekleAd:T('Örnek soru ekle','Add sample question'),ipucu:T('Ziyaretçinin yazabileceği biçimde. Enter ile ekle.','As a visitor might type it. Press Enter to add.'),
        al:function(){return nesne().ornekler||[]},yaz:function(v){nesne().ornekler=v;ozM.textContent=niyetOzet(nesne());degisti()},gecersiz:degisti}).kok,
      anD));
    g.appendChild(alanKutu({etiket:T('Cevap','Reply'),tur:'textarea',satir:3,deger:n.cevap,max:SN.CEVAP,alan:y+'.cevap',
      yer:T('Bot bu soruya ne yazsın?','What should the bot reply?'),giris:function(v){S.tas.niyetler[i].cevap=v;degisti();dolYaz()}}).kok);
    g.appendChild(h('h3',{class:'cb-alt-baslik',text:T('Cevabın altındaki butonlar','Buttons under the reply')}));
    g.appendChild(butonDuzenleyici({yol:y+'.butonlar',max:SN.BUTON,alan:'butonlar',sahip:nesne,al:function(){return nesne().butonlar||(nesne().butonlar=[])},yaz:function(v){nesne().butonlar=v}}).kok);
    /* C6 B-5/1: silme taslakta, geri alınabilir → onay yok, toast + Geri al (§2.4). Kit toast'u yoksa eski onay kalır */
    g.appendChild(h('div',{class:'cb-kart-alt'},dugme('btn-metin cb-tehlike-metin',T('Bu cevabı sil','Delete this reply'),function(btn){
      if(window.ck&&typeof window.ck.toast==='function'){niyetSil(i);return}
      onayla(f(T('“{a}” cevabını sil?','Delete “{a}”?'),{a:n.ad||T('Adsız cevap','Untitled reply')}),T('Bu cevaba giden butonlar da kaldırılır.','Buttons that point to this reply are removed too.'),T('Cevabı sil','Delete reply'),function(){niyetSil(i)},btn);
    },{ik:'cop'})));
    /* Faz 6: açık cevap gövdesinde Esc gövdeyi kapatır, odak açma düğmesine döner (ckOdak.aciklik; yoksa yerel).
       Faz 10: kayıt kapanınca silinir; açık mı sorusu kartın gerçek durumuna bakar */
    var gKapat=function(){if(S.acik[n.k])ac.click()};
    var O=window.ckOdak;if(O&&O.aciklik){var sil=O.aciklik(ac,g,{kapat:gKapat,acikMi:function(){return ac.isConnected&&!!S.acik[n.k]&&g.isConnected}});kayitSil=typeof sil==='function'?sil:null}
    g.addEventListener('keydown',function(e){if(e.key!=='Escape'||e.defaultPrevented||(window.ckOdak&&window.ckOdak.aciklik))return;e.preventDefault();gKapat()});
    return g;
    }
  }
  /* C6 B-5/1: cevabı siler; temizle'nin kaldırdığı menü/buton kayıtlarını (hangi liste, kaçıncı sıra) not eder.
     İnceleme 2: art arda silmeler TEK Geri al toast'unda toplanır ("2 cevap silindi"): kitin kalıcı toast sınırı eski Geri al'ı
     sessizce düşürmez, sırasız geri alma sırayı bozmaz. Geri al hepsini son silinenden başlayarak geri koyar; araya başka
     düzenleme girmediyse taslak ilk silmeden önceki hâliyle JSON olarak birebir aynı olur. Cevabın yeri, silindiği anda önünde
     duran cevabın k'sına bağlanır (o listede yoksa eski sıra). Toast kapanınca (×, Esc, bot değişimi) yığın biter; sonraki silme
     yeni toast açar. Bot değiştiyse geri alma yapılmaz; aynı cevap listedeyse ya da liste/buton sınırı dolduysa o kayıt atlanır. */
  var silYigin=null;
  function niyetSil(i){
    var tas=S.tas,n=tas.niyetler[i];if(!n)return;
    var acikti=!!S.acik[n.k],hedef='n:'+n.k,kayit=[],onceki=i>0&&tas.niyetler[i-1]?tas.niyetler[i-1].k:null;
    tas.niyetler.splice(i,1);delete S.acik[n.k];
    function temizle(l,k){var y=[];l.forEach(function(b,j){if(b&&b.hedef===hedef)kayit.push({k:k,j:j,b:b});else y.push(b)});return y}
    if(Array.isArray(tas.menu))tas.menu=temizle(tas.menu,null);
    tas.niyetler.forEach(function(x){if(Array.isArray(x.butonlar))x.butonlar=temizle(x.butonlar,x.k)});
    niyetListeCiz();if(R.menuEd)R.menuEd.ciz();karsilamaOnizle();degisti();
    /* C15: süzgeç açıkken odak görünen en yakın karta (önce sonraki, yoksa önceki) */
    var ch=R.niyetListe.children,sn=tas.niyetler.length-1,k=null,q;
    for(q=Math.min(i,sn);q<=sn&&!k;q++)if(ch[q]&&!ch[q].hidden)k=ch[q];
    for(q=Math.min(i,sn)-1;q>=0&&!k;q--)if(ch[q]&&!ch[q].hidden)k=ch[q];
    var odak=(k&&k.querySelector('.cb-niyet-ac'))||R.yeniNiyet;if(odak)odak.focus();
    var y=silYigin,te=y&&y.t&&y.t.el;
    if(!y||y.bitti||y.tas!==tas||!te||!te.isConnected||te.hasAttribute('data-cikis'))y=silYigin={tas:tas,l:[],t:null};
    y.l.push({i:i,n:n,acikti:acikti,kayit:kayit,onceki:onceki});
    var say=0;y.l.forEach(function(r){say+=r.kayit.length});
    var m=y.l.length===1?f(T('“{a}” silindi','“{a}” deleted'),{a:n.ad||T('Adsız cevap','Untitled reply')}):f(T('{n} cevap silindi','{n} replies deleted'),{n:sayi(y.l.length)});
    if(say)m+='; '+f(say===1?T('{n} buton da kaldırıldı',y.l.length===1?'1 button pointing to it was removed too':'1 button pointing to them was removed too'):T('{n} buton da kaldırıldı',y.l.length===1?'{n} buttons pointing to it were removed too':'{n} buttons pointing to them were removed too'),{n:sayi(say)});
    var eski=y.t,tok={};y.tok=tok;
    if(eski){try{eski.kapat()}catch(e){}}
    y.t=geriBildir(m+'.','ok',{ad:T('Geri al','Undo'),odak:odak,fn:function(){niyetGeriAl(y,tok)}});
  }
  function niyetGeriAl(y,tok){
    if(y.bitti||y.tok!==tok)return;y.bitti=true;if(silYigin===y)silYigin=null;
    var tas=y.tas,ad=function(n){return n.ad||T('Adsız cevap','Untitled reply')};
    if(S.tas!==tas){geriBildir(T('Bot değiştiği için bu silme geri alınamadı.','This delete can\'t be undone because the bot changed.'),'uyari');return}
    var l=tas.niyetler||(tas.niyetler=[]),gelen=[],zaten=[],dolu=0;
    y.l.slice().reverse().forEach(function(r){var n=r.n,yer=-1,q;
      if(l.some(function(x){return x.k===n.k})){zaten.push(n);return}
      if(l.length>=SN.NIYET){dolu++;return}
      if(r.onceki==null)yer=0;else for(q=0;q<l.length;q++)if(l[q].k===r.onceki){yer=q+1;break}
      if(yer<0)yer=Math.min(r.i,l.length);
      l.splice(yer,0,n);if(r.acikti)S.acik[n.k]=true;gelen.push(n);
      r.kayit.forEach(function(b){
        var sahip=b.k==null?tas:l.filter(function(x){return x.k===b.k})[0],alan=b.k==null?'menu':'butonlar';
        if(!sahip)return;var a=Array.isArray(sahip[alan])?sahip[alan].slice():[];
        if(a.length>=(b.k==null?SN.MENU:SN.BUTON))return;
        a.splice(Math.min(b.j,a.length),0,b.b);sahip[alan]=a;
      });
    });
    var neden=zaten.length?f(T('“{a}” zaten listede.','“{a}” is already in your list.'),{a:ad(zaten[0])}):dolu?f(T('Liste dolu: en çok {n} hazır cevap olabilir.','The list is full: up to {n} quick replies.'),{n:SN.NIYET}):'';
    if(!gelen.length){geriBildir(neden,'uyari');return}
    /* İnceleme 4: Geri al başka sekmedeyken basıldıysa Cevaplar sekmesine geçilir; geri gelen kart görünür ve odak onda.
       Sekmede yazılı kalmış geçersiz çip varsa (sekmeBirak) sekme değişmez, odak o alana gider; veri yine geri gelir. */
    if(S.sekme!=='cevaplar'&&sekmeBirak('cevaplar'))sekmeSec('cevaplar',false);
    else{niyetListeCiz();if(R.menuEd)R.menuEd.ciz();karsilamaOnizle()}
    degisti();
    var ac=S.sekme==='cevaplar'&&R.niyetListe&&R.niyetListe.querySelector('[data-k="'+css(gelen[0].k)+'"] .cb-niyet-ac');if(ac)ac.focus();
    canliDuyur(gelen.length===1?f(T('“{a}” geri geldi.','“{a}” restored.'),{a:ad(gelen[0])}):f(T('{n} cevap geri geldi.','{n} replies restored.'),{n:sayi(gelen.length)}));
    if(neden)geriBildir(f(T('{n} cevap geri alınamadı: {s}','{n} couldn\'t be restored: {s}'),{n:sayi(zaten.length+dolu),s:neden}),'uyari');
  }
  /* Pointer Events ile sürükle-bırak; klavye eşdeğeri ok tuşları + yukarı/aşağı düğmeleri */
  function surukleKur(tut,li,i){suruklemeKur(tut,li,i,{liste:function(){return R.niyetListe},sinif:'cb-niyet',tasi:niyetTasi,iptal:niyetListeCiz})}
  /* sürükle-bırak (tutamaçta işaretçi): satır listede yer değiştirir, bırakınca o.tasi(eski, yeni); yer değişmediyse o.iptal() yeniden çizer.
     o.liste: kap ya da kabı döndüren işlev (niyet listesi her çizimde yenilenir); o.sinif: taşınabilir satır sınıfı */
  function suruklemeKur(tut,li,i,o){
    tut.addEventListener('pointerdown',function(e){
      if(e.button!==0)return;
      e.preventDefault();
      try{tut.setPointerCapture(e.pointerId)}catch(x){}
      var liste=typeof o.liste==='function'?o.liste():o.liste,hedef=i;
      li.classList.add('cb-surukle');
      function hareket(ev){
        var kids=[].slice.call(liste.children).filter(function(c){return c!==li&&c.classList.contains(o.sinif)});
        var y=ev.clientY,once=null;
        for(var k=0;k<kids.length;k++){var r=kids[k].getBoundingClientRect();if(y<r.top+r.height/2){once=kids[k];break}}
        if(once!==li.nextSibling||(!once&&li!==liste.lastChild))liste.insertBefore(li,once);
        var sira=[].slice.call(liste.children).indexOf(li);hedef=sira;
      }
      function bitti(){
        tut.removeEventListener('pointermove',hareket);tut.removeEventListener('pointerup',bitti);tut.removeEventListener('pointercancel',bitti);
        li.classList.remove('cb-surukle');
        if(hedef!==i)o.tasi(i,hedef);else o.iptal();
      }
      tut.addEventListener('pointermove',hareket);tut.addEventListener('pointerup',bitti);tut.addEventListener('pointercancel',bitti);
    });
  }

  /* =====================================================================
   * AI SEKMESİ
   * ===================================================================== */
  function aiCiz(p){
    var ai=S.tas.ai||(S.tas.ai={persona:'',ton:50,bilgi:''});
    R.notHazir=modNot('hazir');
    p.appendChild(R.notHazir);
    var k=kart(T('AI ayarları','AI settings'),T('AI yalnız buraya yazdıklarına dayanarak cevap verir; emin olmadığında ziyaretçiyi sana yönlendirir.','The AI answers only from what you write here; when unsure it sends the visitor to you.'));
    k.appendChild(alanKutu({etiket:'Persona',tur:'textarea',satir:3,deger:ai.persona,max:SN.PERSONA,alan:'ai.persona',
      yer:T('Ör. Güler yüzlü, kısa ve net cevap veren bir mağaza asistanı.','e.g. A friendly store assistant who gives short, clear answers.'),
      ipucu:T('Botun kim olduğu ve nasıl konuştuğu.','Who the bot is and how it talks.'),giris:function(v){S.tas.ai.persona=v;degisti()}}).kok);
    var tid=yid('ton');
    var ton=h('input',{type:'range',id:tid,min:'0',max:'100',step:'5',class:'cb-ton','aria-describedby':tid+'-o'});
    ton.value=String(ai.ton==null?50:ai.ton);
    var tonAd=function(v){return v<34?T('Resmi','Formal'):v<67?T('Dengeli','Balanced'):T('Samimi','Friendly')};
    var cikti=h('output',{'for':tid,id:tid+'-o',class:'cb-ton-o',text:tonAd(Number(ton.value))});
    ton.setAttribute('aria-valuetext',tonAd(Number(ton.value)));
    ton.addEventListener('input',function(){var v=Number(ton.value);S.tas.ai.ton=v;cikti.textContent=tonAd(v);ton.setAttribute('aria-valuetext',tonAd(v));degisti()});
    k.appendChild(h('div',{class:'alan-k'},h('div',{class:'cb-ton-ust'},h('label',{class:'etiket','for':tid,text:T('Ton','Tone')}),cikti),ton,
      h('div',{class:'cb-ton-uclar','aria-hidden':'true'},h('span',{text:T('Resmi','Formal')}),h('span',{text:T('Dengeli','Balanced')}),h('span',{text:T('Samimi','Friendly')}))));
    var bk=alanKutu({etiket:T('Bilgi tabanı','Knowledge base'),tur:'textarea',satir:10,deger:ai.bilgi,max:SN.BILGI,binlik:true,alan:'ai.bilgi',
      yer:T('Ürünlerin, fiyatların, kargo ve iade koşulların, çalışma saatlerin, sık sorulan sorular…','Your products, prices, shipping and returns, opening hours, FAQs…'),
      ipucu:T('Düz metin. Başlıklar ve kısa paragraflar en iyi sonucu verir. Web sitenden otomatik çekme yakında.','Plain text. Headings and short paragraphs work best. Importing from your website is coming soon.'),giris:function(v){S.tas.ai.bilgi=v;degisti()}});
    bk.inp.classList.add('cb-bilgi');
    k.appendChild(bk.kok);
    p.appendChild(k);
  }

  /* =====================================================================
   * KANALLAR SEKMESİ
   * ===================================================================== */
  /* C17 B-6/2: renk = yerel seçici + 7 karakterlik metin girdisi + 6 hazır renk. Metne yapıştırılan kod esnek okunur (boşluk, eksik #,
     3 hane, büyük harf; renkNorm → RENK_RE). Geçersiz kod mevcut web.gorunum.renk hata satırına yazılır ve taslağa geçer; kayıt dogrula
     'bicim' ile durur (C4 "1 alan eksik · Göster"). Boş bırakılırsa son geçerli renk geri gelir. Hazır renkler aria-pressed; seçili nötr
     halka + ✓ (§2.1). Başlık yazısı (renkYazi, değişmez) bu renk üstünde 4,5:1'in altında kalırsa alanın altında uyarı (aria-live).
     İnceleme 1: taslakta geçersiz kod varken alan yeniden çizilirse (sekme dönüşü) kutu ham değeri, hatayı gösterir; hazır renk seçili
     değil — kutu ile taslak hep aynı değeri taşır. İnceleme 4: yazarken yalnız 6 haneli kod uygulanır; 3 hane değişimde (Enter, odak
     çıkışı, yapıştırma). İnceleme 5: yapıştırma yalnız panodaki metin tam renk kodu ya da 7 karakterden uzunsa kutuyu değiştirir; aksi
     halde tarayıcı imlece yapıştırır, sonuç geçerliyse uygulanır. İnceleme 6: son geçerli renk ayrı tutulur (sonGecerli) */
  var RENK_HAZIR=[['#4f46e5',T('Çivit','Indigo')],['#2563eb',T('Mavi','Blue')],['#0f766e',T('Petrol yeşili','Teal')],['#15803d',T('Yeşil','Green')],
    ['#be123c',T('Kırmızı','Red')],['#111827',T('Siyah','Black')]];
  function renkNorm(s){var m=/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s||'').replace(/\s+/g,''));if(!m)return null;
    var x=m[1].length===3?m[1].replace(/./g,'$&$&'):m[1];return ('#'+x).toLocaleLowerCase('en-US')}
  function renkParlak(hex){var m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex||'');if(!m)return 0;
    var c=[m[1],m[2],m[3]].map(function(x){var v=parseInt(x,16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]}
  function renkKontrast(hex){var a=renkParlak(hex),b=renkParlak(renkNorm(renkYazi(hex)));return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05)}
  function renkAlan(g){
    var ham=String(g.renk||''),gec=RENK_RE.test(ham),ilk=gec?ham.toLocaleLowerCase('en-US'):'#4f46e5';
    var kg=S.bot&&S.bot.web&&S.bot.web.gorunum&&S.bot.web.gorunum.renk,sonGecerli=gec?ilk:(RENK_RE.test(kg||'')?kg.toLocaleLowerCase('en-US'):'#4f46e5');
    var rid=yid('renk');
    var pk=h('input',{type:'color',class:'cb-renk',value:sonGecerli,'aria-label':T('Renk seçici','Color picker')});
    var mt=h('input',{type:'text',id:rid,class:'kutu cb-renk-metin',maxlength:'7',autocomplete:'off',spellcheck:'false',autocapitalize:'off',
      placeholder:'#4f46e5','aria-describedby':rid+'-hata '+rid+'-k'});
    mt.value=gec||!ham?ilk:ham;
    var hata=h('p',{class:'alan-hata',id:rid+'-hata'});
    var kn=h('div',{class:'cb-renk-uyari-k',id:rid+'-k','aria-live':'polite'});
    var hz=h('div',{class:'cb-renk-hazir',role:'group','aria-label':T('Hazır renkler','Preset colors')});
    RENK_HAZIR.forEach(function(rk){
      var b=h('button',{type:'button',class:'cb-renk-orn','aria-pressed':'false','aria-label':rk[1],'data-ipucu':rk[1]+' · '+rk[0],'data-renk':rk[0]},ikon('tamam'));
      b.style.setProperty('--cb-renk',rk[0]);b.style.setProperty('--cb-renk-yazi',renkYazi(rk[0]));
      b.addEventListener('click',function(){mt.value=rk[0];uygula(rk[0])});
      hz.appendChild(b);
    });
    function hazirYaz(v){Array.prototype.forEach.call(hz.children,function(b){b.setAttribute('aria-pressed',b.getAttribute('data-renk')===v?'true':'false')})}
    function kontrastYaz(v){var dus=!!v&&renkKontrast(v)<4.5;if(kn.dus===dus)return;kn.dus=dus;bosalt(kn);
      if(dus){var ik=ikon('uyari');ik.setAttribute('class','cb-ikon ck-ikon');
        kn.appendChild(h('div',{class:'ck-uyari ck-uyari--uyari cb-renk-uyari'},ik,h('div',{class:'ck-uyari__govde'},
          h('p',{class:'ck-uyari__metin',text:T('Bu renkte sohbet başlığı zor okunur. Daha koyu bir ton ya da hazır renklerden birini seç.','The chat title is hard to read on this color. Pick a darker shade or one of the preset colors.')}))))}}
    function gecersizYaz(){hazirYaz('');kontrastYaz('');mt.setAttribute('aria-invalid','true');hata.textContent=nedenMetni('bicim','web.gorunum.renk')}
    function uygula(v){var w=S.tas.web.gorunum,ayni=w.renk===v;w.renk=v;sonGecerli=v;pk.value=v;hataSil(mt);hazirYaz(v);kontrastYaz(v);
      if(!ayni){onIzleKanal();degisti()}}
    /* değişim (Enter, odak çıkışı, yapıştırma) sonunda: geçerliyse uygulanır, boşsa son geçerli renk, değilse hata */
    function isle(){
      var v=renkNorm(mt.value);if(v){mt.value=v;uygula(v);return}
      var t=mt.value.trim(),w=S.tas.web.gorunum;
      if(!t){mt.value=sonGecerli;uygula(sonGecerli);return}
      var ayni=w.renk===t;w.renk=t;gecersizYaz();
      if(!ayni){onIzleKanal();degisti()}
    }
    mt.addEventListener('input',function(){var t=mt.value.replace(/\s+/g,'');if(/^#?[0-9a-f]{6}$/i.test(t))uygula(renkNorm(t))});
    mt.addEventListener('change',isle);
    mt.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();isle()}});
    mt.addEventListener('paste',function(e){var c=e.clipboardData||window.clipboardData;if(!c)return;
      var t=String(c.getData('text')||''),v=renkNorm(t);
      if(v||t.trim().length>7){e.preventDefault();mt.value=v||t.trim().slice(0,7);isle();return}
      setTimeout(function(){var y=renkNorm(mt.value);if(y){mt.value=y;uygula(y)}},0)});
    pk.addEventListener('input',function(){var v=pk.value.toLocaleLowerCase('en-US');mt.value=v;uygula(v)});
    kaydetAlan('web.gorunum.renk',mt,hata);
    if(gec||!ham){hazirYaz(ilk);kontrastYaz(ilk)}else gecersizYaz();
    return h('div',{class:'alan-k cb-renk-alan'},h('label',{class:'etiket','for':rid,text:T('Renk','Color')}),h('div',{class:'cb-renk-sira'},pk,mt),hz,hata,kn);
  }
  function kanallarCiz(p){
    var w=S.tas.web||(S.tas.web={aktif:false,alanlar:[],gorunum:{renk:'#4f46e5',konum:'sag',baslik:''}});
    if(!w.gorunum)w.gorunum={renk:'#4f46e5',konum:'sag',baslik:''};
    if(!w.alanlar)w.alanlar=[];
    /* C16 A-21/1: kurulum en üstte tek kart; web ayarları (anahtar, alan adları, görünüm) altında */
    p.appendChild(kurCiz());
    var k=kart(T('Web sitesi','Website'),T('Sitenin sağ ya da sol alt köşesinde sohbet balonu.','A chat bubble in the bottom corner of your site.'));
    var hataAkt=h('p',{class:'alan-hata'});
    var akt=anahtar(T('Web sitemde göster','Show on my website'),!!w.aktif,function(v){S.tas.web.aktif=v;degisti();onIzleKanal();kurOnYaz()});
    R.webAkt=akt.girdi;
    k.appendChild(akt);
    kaydetAlan('web',akt.girdi,hataAkt);kaydetAlan('web.aktif',akt.girdi,hataAkt);
    k.appendChild(hataAkt);
    var alanC=cipAlan({etiket:T('İzinli alan adları','Allowed domains'),yer:T('ornek.com','example.com'),max:SN.ALAN,maxUz:253,alanAdi:true,ekleAd:T('Alan adı ekle','Add domain'),alan:'web.alanlar',
      ipucu:T('Bot yalnız bu alan adlarında çalışır (www. kendiliğinden dahil). Alt alan adları için *.ornek.com. Yerel deneme için localhost.','The bot only runs on these domains (www. included). Use *.example.com for subdomains, localhost for local testing.'),
      al:function(){return S.tas.web.alanlar},yaz:function(l){S.tas.web.alanlar=l;degisti();kurOnYaz()},gecersiz:degisti});
    R.alanGiris=alanC.inp;
    k.appendChild(alanC.kok);
    var gor=h('div',{class:'cb-gorunum'});
    gor.appendChild(renkAlan(w.gorunum));
    gor.appendChild(segment('cb-konum',T('Konum','Position'),[{d:'sag',ad:T('Sağ','Right')},{d:'sol',ad:T('Sol','Left')}],w.gorunum.konum==='sol'?'sol':'sag',
      function(v){S.tas.web.gorunum.konum=v;onIzleKanal();degisti()}));
    k.appendChild(gor);
    k.appendChild(alanKutu({etiket:T('Sohbet başlığı','Chat title'),deger:w.gorunum.baslik,max:SN.BASLIK,alan:'web.gorunum.baslik',yer:botAdi(S.tas),
      ipucu:T('Boş bırakırsan bot adı görünür.','Leave empty to show the bot name.'),giris:function(v){S.tas.web.gorunum.baslik=v;onIzleKanal();degisti()}}).kok);
    R.kanalOn=h('div',{class:'cb-site-onizle','aria-hidden':'true'});
    /* C17 B-6/1: ≥1024'te mini pencere gizli, yalnız konum/renk şeridi; not o genişlikte görünür (CSS .cb-onizle-genis) */
    k.appendChild(h('div',{class:'cb-onizle-kap'},h('p',{class:'ust-etiket',text:T('Sitende böyle görünür','How it looks on your site')}),R.kanalOn,
      h('p',{class:'ipucu cb-onizle-genis',text:T('Sohbet penceresinin tamamı soldaki Test et önizlemesinde.','The full chat window is in the Test preview on the left.')})));
    onIzleKanal();
    p.appendChild(k);

    /* Instagram. C16 A-26/1: "yakında" başlığın yanında nötr kit rozeti (uyarı/bilgi ikonu yok); 24 saat ve bağlantı butonu ipuçları
       yalnız hazır/aktif durumda (igCiz) */
    var ig=kart('Instagram DM',T('Instagram\'a gelen mesajlara bot cevap verir.','The bot replies to Instagram messages.'));
    R.igRozet=h('span',{class:'ck-rozet cb-ig-rozet',text:T('Yakında','Coming soon'),hidden:true});
    ig.querySelector('h2').appendChild(R.igRozet);
    R.igKap=h('div',{class:'cb-ig'});
    ig.appendChild(R.igKap);
    igCiz();
    p.appendChild(ig);
  }
  /* C16 A-21/1: "Sitene kur" kartı. Sıra: başlık + son konuşma satırı (A-21/7) → "Siten hangi altyapıda?" (kit ck-secim; Kod
     yapıştırarak, 8 altyapı, Geliştiricim kuracak; seçim localStorage smc-cb-altyapi, try içinde: lsAl/lsYaz) → kod kutusu + tek "Kodu
     kopyala" + ⋯ (A-21/4) → yalnız seçilen rehber (kurRehberCiz). GTM seçiliyse kutu GTM kodunu gösterir. CSP ayrıntısı seçicisiz kalan
     tek details (A-21/3: işaret ikonu, name ile tek açık akordeon). Gömme kodu biçimi, data-api, CSP metni ve alan adı (K3) aynı */
  var KUR_LS='smc-cb-altyapi';
  function kurSecenekler(){
    var pl=paketVar()&&typeof PK().platformlar==='function'?PK().platformlar(EN?'en':'tr'):[];
    var l=[{id:'kod',ad:T('Kod yapıştırarak','By pasting the code'),kod:'satir',adimlar:[
      T('"Kodu kopyala" düğmesine bas.','Click "Copy code".'),
      T('Sitendeki her sayfada </body> etiketinden hemen önce yapıştır. Çoğu sitede burası bütün sayfaların ortak kullandığı alt bilgi (footer) şablonudur.','Paste it right before </body> on every page of your site. On most sites that’s the footer template all pages share.'),
      T('Kaydet, siteni yeni sekmede aç ve alt köşedeki sohbet balonunu kontrol et.','Save, open your site in a new tab and check the chat bubble in the bottom corner.')]}];
    (pl||[]).forEach(function(x){
      /* kimlik paketteki addan türer (paket verisi değişmez): shopify, wordpress, ikas, ticimax, ideasoft, tsoft, wix, gtm */
      var id=x.kod==='gtm'?'gtm':araNorm(x.ad).split(/[\s/]/)[0].replace(/[^a-z0-9]/g,'');
      l.push({id:id,ad:x.ad,kod:x.kod,adimlar:x.adimlar||[],not:x.not||''});
    });
    l.push({id:'gelistirici',ad:T('Geliştiricim kuracak','My developer will set it up'),kod:'satir',adimlar:[
      T('Kodu geliştiricine e-postayla gönder. E-postada kod ve sitende CSP varsa izin verilecek kaynaklar hazır yazılı.','Email the code to your developer. The email already includes the code and the sources to allow if your site uses a CSP.'),
      T('Geliştiricin kodu sitendeki her sayfada </body> etiketinden hemen önce ekler.','Your developer adds the code right before </body> on every page of your site.'),
      T('Kod eklenince siteni aç ve alt köşedeki sohbet balonunu kontrol et.','Once it’s added, open your site and check the chat bubble in the bottom corner.')]});
    return l;
  }
  function kurCiz(){
    var k=kart(T('Sitene kur','Add to your site'),T('Kodu bir kez eklersin; bot sitendeki her sayfada çalışır.','Add the code once and the bot runs on every page of your site.'));
    k.classList.add('cb-kur');R.kurKart=k;
    R.kurSon=h('p',{class:'cb-kur-son',hidden:true});
    k.querySelector('.cb-kart-bas').appendChild(R.kurSon);
    var l=R.kurL=kurSecenekler(),sid=yid('altyapi');
    var sel=h('select',{class:'ck-girdi',id:sid});
    l.forEach(function(x){sel.appendChild(h('option',{value:x.id,text:x.ad}))});
    var kayit=lsAl(KUR_LS);
    sel.value=l.some(function(x){return x.id===kayit})?kayit:'kod';
    sel.addEventListener('change',function(){lsYaz(KUR_LS,sel.value);kurRehberCiz(sel.value)});
    k.appendChild(h('div',{class:'ck-alan cb-kur-sec'},h('label',{class:'etiket','for':sid,text:T('Siten hangi altyapıda?','What is your site built on?')}),h('span',{class:'ck-secim'},sel)));
    /* kod kutusu: başlık satırında tek "Kodu kopyala" + ⋯ (Geliştiriciye e-postayla gönder · ayraç · Anahtarı yenile) */
    var kid=yid('kod');
    R.kodAd=h('span',{class:'etiket',id:kid});
    R.kod=h('code');
    var pre=h('pre',{class:'cb-kod cb-kur-kod',tabindex:'0','aria-labelledby':kid},R.kod);
    var kop=dugme('btn-cizgi btn-kucuk cb-kur-kopya',T('Kodu kopyala','Copy code'),function(b){
      /* anahtar yoksa (kayıt öncesi wk_…) yer tutuculu kod kopyalanmaz: iki kipte de "Önce botu kaydet" */
      var an=anahtarVar();if(!an)return;
      /* GTM Özel HTML, <script> üzerindeki data-* özniteliklerini siler: GTM kodu betiği createElement + setAttribute ile ekler */
      var metin=R.kodGtm?gtmKod(an):kodSatir(an);R.kod.textContent=metin;
      var tamam=function(){kopyaOldu(b,T('Kopyalandı','Copied'));canliDuyur(T('Kod kopyalandı','Code copied'));adimKod()};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(tamam,function(){secMetin(pre)});else secMetin(pre);
    },{ik:'kopya'});
    k.appendChild(h('div',{class:'cb-kur-kod-k'},h('div',{class:'cb-kur-kod-bas'},R.kodAd,h('div',{class:'cb-kur-eylem'},kop,kurDiger())),pre));
    R.kurRehber=h('div',{class:'cb-kur-rehber'});
    k.appendChild(R.kurRehber);
    R.kurOn=h('div',{class:'cb-kur-on'});
    k.appendChild(R.kurOn);
    k.appendChild(h('details',{class:'cb-sih-yedek cb-kur-ek',name:'cb-kur-ek'},
      h('summary',null,h('span',{class:'cb-sih-yedek-ad',text:T('Sitende CSP (içerik güvenlik politikası) varsa','If your site uses a Content Security Policy')}),ikon('asagi')),
      h('p',{class:'ipucu',text:T('Şu kaynakları izinli listeye ekle:','Allow these sources:')}),
      h('pre',{class:'cb-kod cb-kod-k',tabindex:'0'},h('code',{text:'script-src https://app.socialmediacorner.co; connect-src https://corner-forms.berkay-999.workers.dev'}))));
    kurRehberCiz(sel.value);
    kurOnYaz();
    kurSonYukle();
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(k);
    return k;
  }
  /* yalnız seçilen altyapının rehberi: adımlar ol, not (aradaki boşluk grid gap), WordPress'te eklenti indirme ve Geliştiricim kuracak'ta
     e-posta düğmesi 1. adımın içinde. Kod kutusunun başlığı ve içeriği seçime uyar (GTM kodu ya da tek satır) */
  function kurRehberCiz(id){
    var l=R.kurL||[],x=l.filter(function(o){return o.id===id})[0]||l[0];
    if(!x||!R.kurRehber)return;
    R.kodGtm=x.kod==='gtm';
    R.kodAd.textContent=R.kodGtm?T('Google Tag Manager kodu','Google Tag Manager code'):T('Sitene eklenecek kod','Code for your site');
    kodYaz();
    bosalt(R.kurRehber);
    var ol=h('ol',{class:'cb-kur-adim'});
    x.adimlar.forEach(function(t,i){
      var li=h('li',null,h('span',{text:t}));
      if(i===0&&x.id==='wordpress')li.appendChild(dugme('btn-cizgi btn-kucuk',T('WordPress eklentisini indir','Download WordPress plugin'),wpIndir,{ik:'indir'}));
      if(i===0&&x.id==='gelistirici')li.appendChild(dugme('btn-cizgi btn-kucuk',T('Geliştiriciye e-postayla gönder','Email to my developer'),gelistiriciEposta,{ik:'gonder'}));
      ol.appendChild(li);
    });
    R.kurRehber.appendChild(h('h3',{class:'cb-alt-baslik',text:x.id==='kod'||x.id==='gelistirici'?T('Adımlar','Steps'):f(T('{a} için adımlar','Steps for {a}'),{a:x.ad})}));
    R.kurRehber.appendChild(ol);
    if(x.not)R.kurRehber.appendChild(h('p',{class:'cb-platform-not',text:x.not}));
    if(x.id==='wordpress')R.kurRehber.appendChild(h('p',{class:'cb-platform-not',text:T('Anahtarı yenilersen eklentiyi yeniden indirip güncelle.','If you regenerate the key, download and update the plugin again.')}));
  }
  /* C16 A-21/4: kod kutusunun ⋯ menüsü (§2.5; C12 konuşma başı deseni, menuOge). Anahtarı yenile ayraçtan sonra en altta tehlike tonunda;
     onay aynı (ck.onayla, odak ⋯'e döner) */
  function kurDiger(){
    var pid=yid('kurd'),ad=T('Kod işlemleri','Code actions');
    var btn=h('button',{type:'button',class:'btn btn-cizgi btn-kucuk cb-kur-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false',
      'data-ipucu':ad},ikon('daha'),h('span',{class:'sr',text:ad}));
    var ep=menuOge('gonder',T('Geliştiriciye e-postayla gönder','Email to my developer'),'eposta',function(){gelistiriciEposta();btn.focus()});
    var yen=menuOge('yenile',T('Anahtarı yenile','Regenerate key'),'yenile',function(){
      onayla(T('Anahtarı yenile?','Regenerate the key?'),T('Eski kod çalışmayı bırakır; sitendeki kodu güncellemen gerekir.','The old code stops working; you\'ll need to update the code on your site.'),T('Anahtarı yenile','Regenerate key'),function(){anahtarYenile(btn)},btn);
    },null,'ck-acilir__oge--tehlike');
    var pan=h('div',{class:'ck-acilir__panel cb-diger-panel',id:pid},h('ul',{class:'ck-acilir__liste','aria-label':ad},h('li',null,ep)),
      h('hr',{class:'ck-acilir__ayrac'}),h('ul',{class:'ck-acilir__liste'},h('li',null,yen)));pan.hidden=true;
    return h('div',{class:'ck-acilir cb-kur-diger'},btn,pan);
  }
  /* İnceleme: yeni botta web kapalı (web_aktif 0) ya da izinli alan adı yokken rehberin son adımında balon çıkmaz. Kart bunu söyler ve
     tek düğmeyle aşağıdaki ayara (Web sitemde göster ya da alan adı girdisi) götürür; hazırsa yalnız alan adı ipucu kalır */
  function kurOnYaz(){
    var p=R.kurOn;if(!p)return;bosalt(p);
    var w=S.tas.web||{},akt=!!w.aktif,al=(w.alanlar||[]).length>0;
    if(akt&&al){p.appendChild(h('p',{class:'ipucu',text:T('Bot yalnız izinli alan adlarında çalışır; listeyi aşağıdaki Web sitesi bölümünde düzenlersin.','The bot only runs on allowed domains; you can edit the list in the Website section below.')}));return}
    var ik=ikon('bilgi');ik.setAttribute('class','cb-ikon ck-ikon');
    p.appendChild(h('div',{class:'cb-not'},ik,h('p',{text:akt
      ?T('Balonun sitende görünmesi için siteni aşağıdaki izinli alan adlarına ekle.','For the bubble to appear on your site, add your site to the allowed domains below.')
      :al?T('Balonun sitende görünmesi için aşağıda “Web sitemde göster”i aç.','For the bubble to appear on your site, turn on “Show on my website” below.')
      :T('Balonun sitende görünmesi için aşağıda “Web sitemde göster”i aç ve siteni izinli alan adlarına ekle.','For the bubble to appear on your site, turn on “Show on my website” below and add your site to the allowed domains.')}),
      dugme('btn-metin btn-kucuk cb-kur-on-git',!akt?T('Ayarı aç','Open setting'):T('Alan adı ekle','Add domain'),function(){
        var g=!akt?R.webAkt:R.alanGiris;if(!g)return;g.scrollIntoView({block:'center'});g.focus({preventScroll:true})})));
  }
  function wpIndir(){
    var a=anahtarVar();if(!a)return;
    indirBlob(wpZip(a),'smc-sohbet.zip','application/zip');
    canliDuyur(T('Eklenti indirildi','Plugin downloaded'));adimKod();
  }
  function gelistiriciEposta(){
    var a=anahtarVar();if(!a)return;
    var konu=T('Sitemize sohbet botu kodu','Chat bot code for our site');
    var govde=T('Merhaba,\n\nSitemizdeki her sayfada </body> etiketinden hemen önce şu kodu ekler misin:\n\n','Hi,\n\nCould you add this code right before </body> on every page of our site:\n\n')+kodSatir(a)+
      T('\n\nSitede CSP varsa izin verilecek kaynaklar:\nscript-src https://app.socialmediacorner.co; connect-src https://corner-forms.berkay-999.workers.dev\n\nTeşekkürler.','\n\nIf the site uses a CSP, allow:\nscript-src https://app.socialmediacorner.co; connect-src https://corner-forms.berkay-999.workers.dev\n\nThanks.');
    adimKod();window.location.href='mailto:?subject='+encodeURIComponent(konu)+'&body='+encodeURIComponent(govde);
  }
  /* C16 A-21/7 (göçsüz ilk sürüm): sitedeki son ziyaretçi konuşması var olan Gelen liste ucundan (kanal=web, ilk kayıt = en son
     güncellenen). Hata ya da erişim yoksa satır gizli kalır; bot başına 60 sn önbellek. Metin "görüldü" değil "konuşma" der */
  function kurSonYukle(){
    var id=S.bot&&S.bot.id,c=S.kurSon;if(!id||!R.kurSon)return;
    /* C21: sunucu widget'ı sitede gördüyse (C20, göç 0057) kesin satır; yoksa aşağıdaki konuşma yedeği aynen */
    if(utc(S.bot.web_son_gorulme)){kurGorulmeYaz(S.bot.web_son_gorulme,S.bot.web_son_alan);return}
    if(c&&c.bot===id&&Date.now()-c.t<60000){kurSonYaz(c.k);return}
    istek('/gen/bot/'+id+'/konusmalar?kanal=web','GET').then(function(j){
      if(!j||!j.ok||!Array.isArray(j.konusmalar))return;
      var z=kurSonZaman(j.konusmalar);S.kurSon={bot:id,t:Date.now(),k:z};
      if(S.bot&&S.bot.id===id)kurSonYaz(z);
    });
  }
  /* C21 inceleme: kullanıcı kodu ekleyip siteyi başka sekmede açar, panele döner → Kanallar açıksa yalnız iki görülme alanı tazelenir
     (sayfa yenilemeden "Sitende görüldü"). Görünür sekme/pencere dönüşünde, en çok 30 sn'de bir; taslak ve kayıt durumu etkilenmez */
  var kurTazeT=0;
  function kurGorulmeTazele(){
    if(d.visibilityState!=='visible'||!S.bot||S.sekme!=='kanallar'||!R.kurSon||!R.kurSon.isConnected)return;
    if(Date.now()-kurTazeT<30000)return;kurTazeT=Date.now();
    var id=S.bot.id;
    istek('/gen/bot/'+id,'GET').then(function(j){
      var b=j&&j.ok&&j.bot;if(!b||!S.bot||S.bot.id!==id||!('web_son_gorulme' in b))return;
      if(b.web_son_gorulme===S.bot.web_son_gorulme&&b.web_son_alan===S.bot.web_son_alan){if(!b.web_son_gorulme)kurSonYukle();return}
      S.bot.web_son_gorulme=b.web_son_gorulme;S.bot.web_son_alan=b.web_son_alan;
      if(R.kurSon&&R.kurSon.isConnected)kurSonYukle();
    });
  }
  d.addEventListener('visibilitychange',kurGorulmeTazele);
  window.addEventListener('focus',kurGorulmeTazele);
  /* İnceleme: updated_at'i ekip cevabı ve devir de günceller. Ziyaretçinin izi: her konuşmanın created_at'i (konuşmayı hep ziyaretçi
     açar) ve son sözü ziyaretçide/botta kalan konuşmanın updated_at'i; en yenisi. Kesin alan C20'de (web_son_gorulme) */
  function kurSonZaman(l){
    var en=null,em=0;
    (l||[]).forEach(function(k){[k.created_at,k.son_rol==='kullanici'||k.son_rol==='bot'?k.updated_at:null].forEach(function(s){
      var x=utc(s);if(x&&x.getTime()>em){em=x.getTime();en=s}})});
    return en;
  }
  function kurSonYaz(z){
    var p=R.kurSon;if(!p)return;bosalt(p);
    var t=z&&utc(z)?z:null;
    if(t){p.appendChild(ikon('sohbet'));p.appendChild(h('span',{text:f(T('Sitendeki son ziyaretçi konuşması: {z}','Latest visitor conversation on your site: {z}'),{z:onceYaz(t)})}));p.title=zaman(t,true)}
    else{p.appendChild(ikon('web'));p.appendChild(h('span',{text:T('Sitende henüz konuşma yok','No conversations on your site yet')}));p.removeAttribute('title')}
    p.hidden=false;
  }
  /* C21: "Sitende görüldü: 5 dk önce · magazam.com" — z: web_son_gorulme (UTC), alan: web_son_alan (yalnız alan adı; yoksa nokta yok).
     İnceleme: 7 günden eski görülme ✓ ile "her şey yolunda" demez; ikon nötr web, metin aynı (tarih zaten görünür) */
  function kurGorulmeYaz(z,alan){
    var p=R.kurSon;if(!p)return;bosalt(p);
    var a=typeof alan==='string'?alan.trim():'',x=utc(z),taze=x&&Date.now()-x.getTime()<7*864e5;
    p.appendChild(ikon(taze?'tamam':'web'));
    p.appendChild(h('span',{text:f(T('Sitende görüldü: {z}','Seen on your site: {z}'),{z:onceYaz(z)})+(a?' · '+a:'')}));
    p.title=zaman(z,true);p.hidden=false;
  }
  /* "10 dk önce", "3 sa önce"; bir günden eskiyse goreli (dün, 12 Ara) */
  function onceYaz(s){var x=utc(s);if(!x)return '';var dk=Math.floor((Date.now()-x.getTime())/60000);
    if(dk<1)return T('az önce','just now');if(dk<60)return f(T('{n} dk önce','{n} min ago'),{n:dk});
    if(dk<1440)return f(T('{n} sa önce','{n} h ago'),{n:Math.floor(dk/60)});
    return goreli(s)}
  function gtmKod(a){ /* a: anahtarVar() — yalnız [A-Za-z0-9_-] */
    return '<script>(function(){var s=document.createElement(\'script\');s.src=\'https://app.socialmediacorner.co/w/sohbet.js?v=1\';s.async=true;s.setAttribute(\'data-bot\',\''+a+'\');document.head.appendChild(s);})();</script>';
  }
  function kodSatir(a){return '<!-- Social Media Corner sohbet -->\n<script src="https://app.socialmediacorner.co/w/sohbet.js?v=1" data-bot="'+a+'" async></script>'}
  function secMetin(el){try{var r=d.createRange();r.selectNodeContents(el);var s=window.getSelection();s.removeAllRanges();s.addRange(r);
    geriBildir(T('Kod seçildi; kopyalamak için Ctrl+C (Mac\'te ⌘C).','Code selected; press Ctrl+C (⌘C on Mac) to copy.'),'bilgi')}catch(e){}}
  function kodYaz(){
    if(!R.kod)return;
    var a=(S.tas.web&&S.tas.web.anahtar)||'wk_…';
    R.kod.textContent=R.kodGtm?gtmKod(a):kodSatir(a);
  }
  function anahtarVar(){
    var a=S.tas.web&&S.tas.web.anahtar;
    if(!a||!/^wk_[A-Za-z0-9_-]{24}$/.test(a)){geriBildir(T('Önce botu kaydet; anahtar kayıttan sonra oluşur.','Save the bot first; the key is created after saving.'),'hata');return ''}
    return a;
  }
  function indirBlob(veri,ad,tip){
    var u=URL.createObjectURL(new Blob([veri],{type:tip}));
    var a=h('a',{href:u,download:ad,hidden:true});d.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1000);
  }
  /* WordPress eklentisi: anahtarı gömülü tek PHP dosyası, sıkıştırmasız zip */
  function wpZip(anahtar){
    var php='<?php\n/**\n * Plugin Name: Social Media Corner Sohbet\n * Plugin URI: https://app.socialmediacorner.co/chatbot\n'+
      ' * Description: Social Media Corner sohbet botunu sitenin her sayfasina ekler.\n * Version: 1.0.0\n * Author: Social Media Corner\n * License: GPLv2 or later\n */\n'+
      "if (!defined('ABSPATH')) { exit; }\n"+
      "add_action('wp_footer', function () {\n"+
      "\techo '<script src=\"https://app.socialmediacorner.co/w/sohbet.js?v=1\" data-bot=\""+anahtar+"\" async></script>' . \"\\n\";\n"+
      '}, 99);\n';
    return zipYap([{ad:'smc-sohbet/smc-sohbet.php',veri:new TextEncoder().encode(php)}]);
  }
  var CRC_T=null;
  function crc32(b){
    if(!CRC_T){CRC_T=new Uint32Array(256);for(var n=0;n<256;n++){var c=n;for(var k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;CRC_T[n]=c>>>0}}
    var x=0xFFFFFFFF;for(var i=0;i<b.length;i++)x=CRC_T[(x^b[i])&0xFF]^(x>>>8);return (x^0xFFFFFFFF)>>>0;
  }
  function zipYap(dosyalar){
    var parcalar=[],merkez=[],ofs=0,t=new Date();
    var saat=(t.getHours()<<11)|(t.getMinutes()<<5)|(t.getSeconds()>>1);
    var tarih=((t.getFullYear()-1980)<<9)|((t.getMonth()+1)<<5)|t.getDate();
    dosyalar.forEach(function(f){
      var ad=new TextEncoder().encode(f.ad),crc=crc32(f.veri),n=f.veri.length;
      var l=new DataView(new ArrayBuffer(30));
      l.setUint32(0,0x04034b50,true);l.setUint16(4,20,true);l.setUint16(6,0x0800,true);l.setUint16(8,0,true);
      l.setUint16(10,saat,true);l.setUint16(12,tarih,true);l.setUint32(14,crc,true);l.setUint32(18,n,true);l.setUint32(22,n,true);
      l.setUint16(26,ad.length,true);l.setUint16(28,0,true);
      var c=new DataView(new ArrayBuffer(46));
      c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint16(10,0,true);
      c.setUint16(12,saat,true);c.setUint16(14,tarih,true);c.setUint32(16,crc,true);c.setUint32(20,n,true);c.setUint32(24,n,true);
      c.setUint16(28,ad.length,true);c.setUint32(42,ofs,true);
      parcalar.push(l.buffer,ad,f.veri);merkez.push(c.buffer,ad);
      ofs+=30+ad.length+n;
    });
    var mBoy=merkez.reduce(function(s,p){return s+(p.byteLength)},0);
    var e=new DataView(new ArrayBuffer(22));
    e.setUint32(0,0x06054b50,true);e.setUint16(8,dosyalar.length,true);e.setUint16(10,dosyalar.length,true);e.setUint32(12,mBoy,true);e.setUint32(16,ofs,true);
    return new Blob(parcalar.concat(merkez,[e.buffer]),{type:'application/zip'});
  }
  function anahtarYenile(b){
    var geri=api.mesgul(b,T('Yenileniyor…','Regenerating…'));
    istek('/gen/bot/'+S.bot.id+'/anahtar','POST',{}).then(function(j){
      geri();
      if(!j.ok){eylemHata(j);return}
      if(j.anahtar){S.bot.web=S.bot.web||{};S.bot.web.anahtar=j.anahtar;S.tas.web.anahtar=j.anahtar}
      /* C21: eski kod artık çalışmaz; sunucu görülmeyi sıfırladı (C20) → satır konuşma yedeğine döner */
      if(S.bot.web_son_gorulme){S.bot.web_son_gorulme=null;S.bot.web_son_alan=null;kurSonYukle()}
      kodYaz();geriBildir(T('Yeni anahtar hazır. Sitendeki kodu güncelle.','New key ready. Update the code on your site.'),'ok');
    });
  }
  function renkYazi(hex){var m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex||'');if(!m)return '#fff';
    var c=[m[1],m[2],m[3]].map(function(x){var v=parseInt(x,16)/255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});
    return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])>0.55?'#111':'#fff'}
  function onIzleKanal(){
    if(!R.kanalOn)return;bosalt(R.kanalOn);
    var w=S.tas.web,g=w.gorunum||{},renk=RENK_RE.test(g.renk||'')?g.renk:'#4f46e5';
    R.kanalOn.style.setProperty('--cb-renk',renk);R.kanalOn.style.setProperty('--cb-renk-yazi',renkYazi(renk));
    R.kanalOn.classList.toggle('cb-sol',g.konum==='sol');
    R.kanalOn.classList.toggle('cb-pasif',!w.aktif);
    /* C17 B-6/1: mini pencere Test et önizlemesinin parçalarıyla çizilir (başlık cb-tel-ust, balon cb-tel-m + cb-balon-bot, menü
       hapları cb-tel-b); iki önizleme aynı karşılamayı aynı balonla gösterir. ≥1024'te pencere gizli, yalnız konum/renk şeridi (CSS) */
    var pen=h('div',{class:'cb-mini-panel'},
      h('div',{class:'cb-tel-ust'},h('span',{class:'cb-tel-avatar'},ikon('sohbet')),h('span',{class:'cb-tel-ad',text:(g.baslik||'').trim()||botAdi(S.tas)})),
      h('div',{class:'cb-mini-log'},onizBalon((S.tas.karsilama||'').trim()||metinVars(S.tas,'karsilama'),S.tas.menu||[])));
    R.kanalOn.appendChild(pen);
    R.kanalOn.appendChild(h('span',{class:'cb-mini-balon'},ikon('sohbet')));
    if(!w.aktif)R.kanalOn.appendChild(h('span',{class:'rozet rozet-notr cb-mini-kapali',text:T('Kapalı','Off')}));
  }
  /* önizleme balonu: testBalon'un karşılama dalıyla aynı sınıflar; hap etkileşimsiz span (önizleme aria-hidden) */
  function onizBalon(metin,butonlar){
    var kap=h('div',{class:'cb-tel-m cb-tel-bot'},h('p',{class:'cb-balon cb-balon-bot',text:metin}));
    if(butonlar.length)kap.appendChild(h('div',{class:'cb-tel-butonlar'},butonlar.map(function(b){var u=b.hedef&&b.hedef.indexOf('url:')===0;
      return h('span',{class:'cb-tel-b',text:b.etiket||(u?b.hedef.slice(4):'…')})})));
    return kap;
  }
  function igCiz(){
    if(!R.igKap)return;bosalt(R.igKap);
    var ig=S.tas.ig||{durum:'yakinda'},hes=ig.hesap?'@'+String(ig.hesap).replace(/^@/,''):'';
    var dur=ig.durum||'yakinda';
    if(!S.igAcik&&dur!=='aktif'&&dur!=='hazir')dur=dur==='bagli_degil'||dur==='izin_yok'||dur==='baska_botta'?dur:'yakinda';
    if(R.igRozet)R.igRozet.hidden=dur!=='yakinda';
    if(dur==='yakinda'){R.igKap.appendChild(h('p',{class:'ipucu cb-ig-yakinda',text:T('Meta onayı bekleniyor. Açılınca Instagram hesabını buradan bağlarsın.','Waiting for Meta approval. Once it’s available, you’ll connect your Instagram account here.')}));return}
    if(dur==='bagli_degil'){R.igKap.appendChild(h('div',{class:'cb-not'},h('p',{text:T('Önce Instagram hesabını bağla.','Connect your Instagram account first.')}),
      bagDugme(T('Instagram\'ı bağla','Connect Instagram'))));return}
    if(dur==='izin_yok'){var uy=ikon('uyari');uy.setAttribute('class','cb-ikon cb-ikon-uyari');R.igKap.appendChild(h('div',{class:'cb-not'},uy,h('p',{text:T('Mesaj izni yok; Instagram\'ı yeniden bağla.','No messaging permission; reconnect Instagram.')}),
      S.igAcik?dmIzniDugme():null,bagDugme(T('Bağlı hesaplar','Connected accounts'))));return}
    if(dur==='baska_botta'){var bb=ig.baska_bot||{};R.igKap.appendChild(h('div',{class:'cb-not'},
      h('p',{text:f(T('{h} şu an “{a}” botunda.','{h} is currently on the “{a}” bot.'),{h:hes||'Instagram',a:bb.ad||'?'})}),
      bb.id?dugme('btn-cizgi btn-kucuk',T('O bota git','Go to that bot'),function(){botYukle(bb.id)}):null));return}
    var hataP=h('p',{class:'alan-hata',role:'alert'});
    var sw=anahtar(f(T('{h} mesajlarına cevap ver','Reply to {h} messages'),{h:hes||'Instagram'}),dur==='aktif',function(v,inp){igDegistir(v,inp,hataP)});
    R.igKap.appendChild(sw);R.igKap.appendChild(hataP);
    /* C16 A-26/1: kanal kullanılabilir olunca geçerli iki kural */
    R.igKap.appendChild(h('p',{class:'ipucu',text:T('Instagram, yalnız son mesajdan sonraki 24 saat içinde cevap vermeye izin verir.','Instagram only allows replies within 24 hours of the last message.')}));
    R.igKap.appendChild(h('p',{class:'ipucu',text:T('Bağlantı butonları Instagram\'da görünmez.','Link buttons are not shown on Instagram.')}));
  }
  function dmIzniDugme(){
    return dugme('btn-ink btn-kucuk',T('DM izni ver','Allow DMs'),function(b){
      if(ORNEK){geriBildir(T('ÖRNEK: Instagram izin ekranı açılırdı.','SAMPLE: the Instagram permission screen would open.'),'ok');return}
      b.disabled=true;
      istek('/app/connect','POST',{platform:'instagram',izin:['dm']}).then(function(j){
        b.disabled=false;var ok=false;
        if(j._s===200&&typeof j.url==='string'){try{ok=new URL(j.url).protocol==='https:'}catch(e){}}
        if(ok){location.assign(j.url);return}
        eylemHata(j);
      });
    });
  }
  function igDegistir(v,inp,hataP){
    inp.disabled=true;hataP.textContent='';
    istek('/gen/bot/'+S.bot.id+'/kanal/ig','POST',{aktif:v}).then(function(j){
      inp.disabled=false;
      if(j.ok&&j.bot){var taban=kopyala(S.bot);birlestir(j.bot,taban);ustGuncelle();igCiz();
        var y=R.igKap.querySelector('input');if(y)y.focus();return}
      inp.checked=!v;
      var m={ig_kapali:T('Instagram DM yakında: Meta onayı bekleniyor.','Instagram DMs are coming soon: waiting for Meta approval.'),
        ig_bagli_degil:T('Önce Instagram hesabını bağla.','Connect your Instagram account first.'),
        ig_izin_yok:T('Mesaj izni yok; Instagram\'ı yeniden bağla.','No messaging permission; reconnect Instagram.'),
        ig_abone_hata:T('Instagram bağlantısı kurulamadı; biraz sonra yeniden dene.','Couldn\'t subscribe to Instagram; try again shortly.'),
        ig_kullanilamiyor:T('Bu Instagram hesabı başka bir hesapta kullanılıyor.','This Instagram account is used by another account.')}[j.error];
      if(j.error==='ig_baska_botta'&&j.bot)m=f(T('Bu hesap şu an “{a}” botunda.','This account is on the “{a}” bot.'),{a:j.bot.ad||'?'});
      if(m){hataP.textContent=m;if(j.error==='ig_izin_yok')hataP.appendChild(h('span',null,' ',dmIzniDugme()));return}
      eylemHata(j);
    });
  }

  /* =====================================================================
   * GELEN SEKMESİ (konuşmalar + lead'ler + ekip cevabı, 0034)
   * ===================================================================== */
  /* ---------- Gelen kutusu: geniş ekranda iki bölme (konuşma listesi + açık konuşma); dar ekranda tek bölme, geri düğmesi ----------
     Test et sütunu bu sekmede gizli (cb-duzen-gelen). Liste bölmesi yoklamada yerinde tazelenir; seçim listeyi yeniden kurmaz. */
  /* yoklama: konuşma açıkken 10 sn (ziyaretçinin cevabı çabuk görünsün; liste her ikinci turda), listede 20 sn; görünmeyen sekmede istek atılmaz */
  var anket=null,anketSn=0,anketSay=0;
  function gelenDurdur(){if(anket){clearInterval(anket);anket=null;anketSn=0}}
  /* tüm konuşmalar listesi de 10 sn: birden çok sitenin canlı gelen kutusu; lead'lerde yoklama yok */
  function gelenAnket(){
    if(S.gelen.gor==='leadler'){gelenDurdur();return}
    var sn=S.gelen.secili||tumMu()?10000:20000;if(anket&&anketSn===sn)return;gelenDurdur();anketSn=sn;anket=setInterval(gelenTik,sn)}
  function gelenTik(){
    if(d.visibilityState!=='visible'||S.sekme!=='gelen'||S.gelen.gor==='leadler')return;
    anketSay++;
    if(S.gelen.secili){konusmaAc(S.gelen.secili,true);if(anketSay%2===0)konusmaListeYukle(false,true)}
    else konusmaListeYukle(false,true);
  }
  /* "tum" görünümü: kullanıcının bütün botları; açık konuşmanın uçları o konuşmanın botuyla (kb) çağrılır */
  function tumMu(){return S.gelen.gor==='tum'}
  function kb(){return tumMu()?S.tum.kb:(S.bot&&S.bot.id)}
  function oz(){return tumMu()?S.tum.oz:(S.tas&&S.tas.ozet)}
  /* C13 C0-3: segment, çip ve düğme sayıları tek nötr kit rozeti (ck-rozet). Görünür sayı aria-hidden; ekran okuyucu ölçüyü duyar
     ("Tüm konuşmalar, 2 cevap bekliyor"). ac: ölçü şablonu ({n}); verilmezse yalnız sayı (", 2") */
  function rozetYaz(kap,n,ac){if(!kap)return;var r=kap.querySelector('.rozet-sayi');
    if(!n){if(r)r.parentNode.removeChild(r);return}
    if(!r){r=h('span',{class:'ck-rozet rozet-sayi'},h('span',{'aria-hidden':'true'}),sr(''));kap.appendChild(r)}
    var t=n>99?'99+':String(n),s=f(ac||', {n}',{n:sayi(n)});
    if(r.firstChild.textContent!==t)r.firstChild.textContent=t;if(r.lastChild.textContent!==s)r.lastChild.textContent=s}
  /* C13 C0-3: segmentte üç rozet aynı ölçüyü sayar — Bu bot ve Tüm konuşmalar cevap bekleyeni, Lead'ler yeni lead'i */
  function bekAc(){return T(', {n} cevap bekliyor',', {n} awaiting reply')}
  function yeniAc(){return T(', {n} yeni',', {n} new')}
  /* sayaç değişimi (bekleyen/okunmamis) hem tüm-bot özetine hem açık botun özetine işlenir; rozetler + sekme başlığı yerinde */
  function ozArt(a,n,bid){if(!n)return;var t=S.tum.oz,b=S.tas&&S.tas.ozet,bu=!!(S.bot&&bid===S.bot.id);
    if(t){t[a]=Math.max(0,(t[a]||0)+n);(t.botlar||[]).forEach(function(x){if(x.bot_id===bid)x[a]=Math.max(0,(x[a]||0)+n)})}
    if(b&&bu)b[a]=Math.max(0,(b[a]||0)+n);
    gelenRozetler();tumRozet();if(bu&&a==='okunmamis'){sekmeRozetYenile();gunCiz()}}
  var BASLIK=d.title;
  function tumRozet(){var o=S.tum.oz,n=(o&&o.bekleyen)||0,a=bekAc();rozetYaz(R.tumB,n,a);rozetYaz(R.tumGorR,n,a);rozetYaz(R.tumM,n,a);
    var t=(n?'('+(n>99?'99+':n)+') ':'')+BASLIK;if(d.title!==t)d.title=t}
  function tumOzAl(o){if(!o||typeof o.bekleyen!=='number')return;S.tum.oz=o;
    var b=S.tas&&S.tas.ozet,x=S.bot&&(o.botlar||[]).filter(function(y){return y.bot_id===S.bot.id})[0];
    if(b&&x){var dg=(b.okunmamis||0)!==x.okunmamis;b.bekleyen=x.bekleyen;b.okunmamis=x.okunmamis;if(dg&&R.sekmeler&&R.sekmeler.isConnected)sekmeRozetYenile();if(dg)gunCiz()}
    gelenRozetler();tumRozet()}
  /* üst düğmenin sayacı: 20 sn'de bir, görünmeyen sekmede istek yok; tüm liste açıkken onun yoklaması özeti zaten getirir */
  var tumT=null;
  function tumOzetYukle(){if(tumMu()&&S.sekme==='gelen'&&R.konListe&&R.konListe.isConnected)return;
    istek('/gen/bot/konusmalar?ozet=yalniz','GET').then(function(j){if(j&&j.ok&&j.ozet)tumOzAl(j.ozet)})}
  function tumYoklamaBasla(){tumOzetYukle();if(tumT)return;
    tumT=setInterval(function(){if(d.visibilityState==='visible')tumOzetYukle()},20000);
    d.addEventListener('visibilitychange',function(){if(d.visibilityState!=='visible')return;tumOzetYukle();if(anket)gelenTik()})}
  function secimSifirla(){S.gelen.secili=null;S.gelen.detay=null}
  /* durum çipi varsayılanı (iki görünümde de): cevap bekleyen varsa "Cevap bekleyen", yoksa "Tümü" (boş listeye düşülmez);
     sayı henüz gelmediyse tüm botlarda "Cevap bekleyen", tek botta "Tümü" */
  function durumVarsayilan(){if(S.gelen.durum!=null)return;var o=oz(),n=o&&typeof o.bekleyen==='number'?o.bekleyen:null;
    S.gelen.durum=n==null?(tumMu()?'bekleyen':''):(n>0?'bekleyen':'')}
  function tumAc(){
    S.gelen.gor='tum';secimSifirla();S.gelen.liste=[];S.gelen.devam=false;S.gelen.durum=null;
    if(S.sekme!=='gelen')sekmeSec('gelen',false,false);else sekmeCiz();
    var x=R.panel&&R.panel.querySelector('input[name="cb-gelen-gor"]:checked');if(x)x.focus()}
  function botEtiket(k){return (k.bot_ad||T('Bot','Bot')+' #'+k.bot_id)+(k.bot_site?' · '+k.bot_site:'')}
  function gelenCiz(p){
    R.buBotR=h('span',{class:'cb-rozet-kap'});R.tumGorR=h('span',{class:'cb-rozet-kap'});R.leadR=h('span',{class:'cb-rozet-kap'});
    R.tumIp=h('p',{class:'ipucu cb-tum-ip',hidden:!tumMu(),text:T('Bütün botlarının web sitesi ve Instagram konuşmaları tek listede. Web konuşmalarına buradan her zaman cevap verebilirsin; Instagram\'a girmen gerekmez.',
      'Every bot\'s website and Instagram conversations in one list. You can always reply to website chats from here; no need to open Instagram.')});
    R.gelenUst=h('div',{class:'cb-gelen-ust'},
      segment('cb-gelen-gor',T('Görünüm','View'),[{d:'konusmalar',ad:T('Bu bot','This bot'),rozet:R.buBotR},{d:'tum',ad:T('Tüm konuşmalar','All conversations'),kisa:EN?'All':null,rozet:R.tumGorR},{d:'leadler',ad:T("Lead'ler",'Leads'),rozet:R.leadR}],
        S.gelen.gor,gorSec,{gizli:true}),R.tumIp);
    R.gelenIc=h('div',{class:'cb-gelen'});
    p.appendChild(R.gelenUst);p.appendChild(R.gelenIc);
    gelenRozetler();tumRozet();
    gelenIcCiz();
  }
  function gorSec(v){var l=v==='tum'||S.gelen.gor==='tum';S.gelen.gor=v;secimSifirla();
    if(l){S.gelen.liste=[];S.gelen.devam=false;S.gelen.durum=null}
    gelenIcCiz()}
  function gelenIcCiz(){
    bosalt(R.gelenIc);R.konListe=null;R.detay=null;R.iki=null;
    if(R.tumIp)R.tumIp.hidden=!tumMu();
    ustBaglam();
    gelenRozetler();
    gelenAnket();
    if(S.gelen.gor==='leadler'){leadlerCiz();return}
    durumVarsayilan();
    R.listePane=h('section',{class:'cb-gelen-liste','aria-label':tumMu()?T('Tüm konuşmalar','All conversations'):T('Konuşmalar','Conversations')});
    R.detayPane=h('section',{class:'cb-gelen-detay','aria-label':T('Açık konuşma','Open conversation')});
    R.ilk=h('div',{class:'cb-gelen-ilk-kap'});
    /* tas2: sahne (gün özeti ya da konuşma) önce, liste paneli sonra; Tab sırası ve telefondaki akış aynı */
    R.iki=h('div',{class:'cb-gelen-iki'},R.detayPane,R.listePane,R.ilk);
    R.gelenIc.appendChild(R.iki);
    listePaneCiz();
    detayPaneCiz();
    if(S.gelen.liste.length)konusmaListeCiz();else iskeletCiz();
    konusmaListeYukle(false);
  }
  /* liste bölmesi: durum çipleri (sayılı) + arama (yüklenen konuşmalarda) + kanal / bot seçimi + kaydırılan liste.
     C13 C1-1: çipler tek satır, yatay kayar (cipKaydir); Kanal ve Bot/site seçicileri "Süz · n" açılır panelinde (kit ck-acilir
     disclosure: içinde seçici var, odak tetikleyicide kalır), kit ck-secim ile; seçim varsa panelde "Süzgeci temizle" */
  function listePaneCiz(){
    var tum=tumMu();
    R.durumBekR=h('span',{class:'cb-rozet-kap'});R.durumOkR=h('span',{class:'cb-rozet-kap'});
    var cip=segment('cb-gelen-durum',T('Durum','Status'),[
      {d:'bekleyen',ad:T('Cevap bekleyen','Awaiting reply'),rozet:R.durumBekR},
      {d:'',ad:T('Tümü','All')},
      {d:'okunmamis',ad:T('Okunmamış','Unread'),rozet:R.durumOkR},
      {d:'devir',ad:T('Ekipte','With team')},
      {d:'cozuldu',ad:T('Çözüldü','Resolved')}],S.gelen.durum,function(v){S.gelen.durum=v;listeBastan()},{gizli:true});
    cip.classList.add('cb-durum-cip');cipKaydir(cip);
    var aid=yid('ara');
    R.ara=h('input',{type:'search',class:'kutu cb-ara-g',id:aid,autocomplete:'off',spellcheck:'false',enterkeyhint:'search',maxlength:String(ARA_MAX),
      placeholder:tum?T('Ad, mesaj ya da bot ara','Search name, message or bot'):T('Ad ya da mesaj ara','Search name or message'),'aria-describedby':aid+'-n'});
    R.ara.value=S.gelen.ara;
    R.araN=h('span',{class:'sr',id:aid+'-n','aria-live':'polite'});
    R.ara.addEventListener('input',function(){S.gelen.ara=R.ara.value;araDegisti()});
    R.ara.addEventListener('keydown',function(e){if(e.key==='Escape'&&R.ara.value){e.preventDefault();R.ara.value='';S.gelen.ara='';araDegisti()}
      else if(e.key==='ArrowDown'){var x=R.konListe&&R.konListe.querySelector('.cb-kon');if(x){e.preventDefault();x.focus()}}});
    var kid=yid('tk'),bs=null;
    var ks=h('select',{class:'ck-girdi',id:kid},h('option',{value:'',text:T('Tüm kanallar','All channels')}),h('option',{value:'web',text:'Web'}),h('option',{value:'ig',text:'Instagram'}));
    ks.value=S.gelen.kanal;ks.addEventListener('change',function(){S.gelen.kanal=ks.value;suzYaz();listeBastan()});
    function alan(id,et,sel){return h('div',{class:'ck-alan'},h('label',{class:'ck-etiket','for':id,text:et}),h('span',{class:'ck-secim'},sel))}
    var pid=yid('suz');
    R.suzB=h('button',{type:'button',class:'btn btn-cizgi cb-suz-b','data-ck-acilir':'','aria-controls':pid,'aria-expanded':'false'});
    R.suzTemizle=dugme('btn-metin btn-kucuk cb-suz-temizle',T('Süzgeci temizle','Clear filters'),function(){
      S.gelen.kanal='';ks.value='';if(bs){S.tum.bot='';bs.value='';secimBaslik(bs)}suzYaz();listeBastan();(bs||ks).focus()});
    var pan=h('div',{class:'ck-acilir__panel cb-suz-panel',id:pid,role:'group','aria-label':T('Süzgeç','Filters')});
    if(tum){
      var bid=yid('tb');
      bs=h('select',{class:'ck-girdi',id:bid},h('option',{value:'',text:T('Tüm botlar','All bots')}));
      S.botlar.forEach(function(x){var b=S.tas&&x.id===S.tas.id?S.tas:x,al=b.web&&b.web.alanlar&&b.web.alanlar[0];bs.appendChild(h('option',{value:String(x.id),text:botAdi(b)+(al?' · '+al:'')}))});
      if(S.tum.bot&&!S.botlar.some(function(x){return String(x.id)===S.tum.bot}))S.tum.bot='';
      bs.value=S.tum.bot;secimBaslik(bs);bs.addEventListener('change',function(){S.tum.bot=bs.value;secimBaslik(bs);suzYaz();listeBastan()});
      pan.appendChild(alan(bid,T('Bot / site','Bot / site'),bs));
    }
    pan.appendChild(alan(kid,T('Kanal','Channel'),ks));pan.appendChild(R.suzTemizle);pan.hidden=true;
    suzYaz();
    R.listePane.appendChild(h('div',{class:'cb-gelen-liste-ust'},cip,
      h('div',{class:'cb-ara-sira'},
        h('div',{class:'cb-ara'},h('label',{class:'sr','for':aid,text:T('Konuşmalarda ara','Search conversations')}),ikon('ara'),R.ara,R.araN),
        h('div',{class:'ck-acilir cb-suz'},R.suzB,pan))));
    R.konHata=h('div',{class:'cb-kon-hata',hidden:true});
    R.konListe=h('ul',{class:'cb-kon-liste','aria-label':T('Konuşma listesi','Conversation list'),'aria-busy':'true','data-gm-list':''});
    R.konListe.addEventListener('keydown',listeTus);
    R.konDaha=h('div',{class:'cb-daha'});
    R.konKaydir=h('div',{class:'cb-kon-kaydir'},R.konHata,R.konListe,R.konDaha);
    R.listePane.appendChild(R.konKaydir);
    gelenRozetler();
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(R.listePane);
  }
  /* C13 inceleme: uzun bot adı kapalı seçicide kesilirse seçili adın tamamı ipucunda (title); "Tüm botlar"da ipucu yok */
  function secimBaslik(sel){var o=sel.options[sel.selectedIndex];if(sel.value&&o)sel.title=o.text;else sel.removeAttribute('title')}
  /* C13 C1-1: "Süz" düğmesi seçili süzgeç sayısını taşır ("Süz · 2"; ekran okuyucu "Süz, 2 süzgeç seçili"); temizle yalnız seçim varken */
  function suzSay(){return (S.gelen.kanal?1:0)+(tumMu()&&S.tum.bot?1:0)}
  function suzYaz(){var b=R.suzB;if(!b)return;var n=suzSay();while(b.firstChild)b.removeChild(b.firstChild);
    b.appendChild(ikon('ayar'));b.appendChild(d.createTextNode(T('Süz','Filter')));
    if(n){b.appendChild(h('span',{'aria-hidden':'true',text:' · '+n}));b.appendChild(sr(f(n===1?T(', {n} süzgeç seçili',', {n} filter on'):T(', {n} süzgeç seçili',', {n} filters on'),{n:n})))}
    if(R.suzTemizle)R.suzTemizle.hidden=!n}
  /* C13 C1-1: tek satır çip şeridi yatay kayar; seçili ya da odaktaki çip görünür alana alınır (radyo görünmez, etiketi kaydırılır).
     Kenar solması CSS'te (kaydırma zaman çizelgesi) */
  function cipKaydir(kap){var s=kap.querySelector('.segment');if(!s)return;
    function goster(lb){if(!lb||!s.isConnected)return;var a=s.getBoundingClientRect(),b=lb.getBoundingClientRect(),p=24;
      if(b.right>a.right)s.scrollLeft+=b.right-a.right+p;else if(b.left<a.left)s.scrollLeft-=a.left-b.left+p}
    s.addEventListener('focusin',function(e){var x=e.target;if(x&&x.id)goster(s.querySelector('label[for="'+x.id+'"]'))});
    /* C13 inceleme: farede (kaydırma çubuğu gizli olabilir) dikey tekerlek şeridi yatay kaydırır; uca gelince sayfa kaymayı sürdürür */
    s.addEventListener('wheel',function(e){if(e.ctrlKey||!e.deltaY||Math.abs(e.deltaX)>=Math.abs(e.deltaY)||s.scrollWidth<=s.clientWidth)return;
      var o=s.scrollLeft;s.scrollLeft+=e.deltaMode===1?e.deltaY*16:e.deltaY;if(s.scrollLeft!==o)e.preventDefault()},{passive:false});
    requestAnimationFrame(function(){goster(s.querySelector('input:checked+label'))})}
  /* liste içinde ok tuşlarıyla gezinme (tek sekme durağı: seçili ya da ilk satır) */
  function listeTus(e){
    var l=Array.prototype.slice.call(R.konListe.querySelectorAll('.cb-kon')),i=l.indexOf(d.activeElement),n=-1;if(i<0)return;
    if(e.key==='ArrowDown')n=Math.min(l.length-1,i+1);else if(e.key==='ArrowUp'){if(!i&&R.ara){e.preventDefault();R.ara.focus();return}n=Math.max(0,i-1)}
    else if(e.key==='Home')n=0;else if(e.key==='End')n=l.length-1;else return;
    e.preventDefault();l.forEach(function(b,x){b.tabIndex=x===n?0:-1});l[n].focus()}
  /* filtre değişti: liste baştan, açık konuşma yerinde kalır */
  function listeBastan(){S.gelen.liste=[];S.gelen.devam=false;if(R.konHata){R.konHata.hidden=true;bosalt(R.konHata)}if(R.iki)R.iki.classList.remove('cb-gelen-hatali','cb-gelen-ilk');if(R.ilk)bosalt(R.ilk);iskeletCiz();konusmaListeYukle(false)}
  function iskeletCiz(){
    if(!R.konListe)return;bosalt(R.konListe);bosalt(R.konDaha);R.konListe.setAttribute('aria-busy','true');
    for(var i=0;i<5;i++)R.konListe.appendChild(h('li',{class:'cb-kon-isk','aria-hidden':'true'},h('span',{class:'ck-iskelet cb-avatar'}),
      h('span',{class:'cb-kon-isk-g'},h('span',{class:'ck-iskelet ck-iskelet--metin ck-iskelet--w60'}),h('span',{class:'ck-iskelet ck-iskelet--metin ck-iskelet--w80'}))));
    gunCiz();
  }
  /* sayı rozetleri yerinde: durum çipleri (açık görünümün özeti), Bu bot (cevap bekleyen), Lead'ler ve lead süzgecinin Yeni çipi (yeni).
     Gelen sekme rozeti okunmamışı saymayı sürdürür (sekmeRozetYenile) */
  function gelenRozetler(){var o=oz()||{},b=(S.tas&&S.tas.ozet)||{};
    rozetYaz(R.durumBekR,o.bekleyen||0);rozetYaz(R.durumOkR,o.okunmamis||0,T(', {n} okunmamış mesaj',o.okunmamis===1?', {n} unread message':', {n} unread messages'));
    rozetYaz(R.buBotR,b.bekleyen||0,bekAc());rozetYaz(R.leadR,b.yeni_lead||0,yeniAc());rozetYaz(R.leadYeniR,b.yeni_lead||0)}
  /* C5 + C13 C1-4: 'ara' her istekte sunucuya gider (tek nokta: filtreSorgu). Sunucu aramayı uyguladıysa yanıtta ara:true döner;
     liste o yol için sunucuda süzülmüştür (S.gelen.araYol) ve ad, e-posta, son mesaj tüm konuşmalarda aranır. Yerel süzme yalnız
     yedek: eski worker (ara:true yok), istek düşerse ya da yanıt beklenirken anında geri bildirim. Worker sınırı ARA_MAX karakter */
  var ARA_MAX=80;
  function araGonder(s){return Array.from(String(s||'').replace(/\s+/g,' ').trim()).slice(0,ARA_MAX).join('')}
  function filtreSorgu(){var g=S.gelen,q=[];
    if(g.durum)q.push('filtre='+g.durum);if(g.kanal)q.push('kanal='+g.kanal);if(tumMu()&&S.tum.bot)q.push('bot='+S.tum.bot);
    if(araNorm(g.ara))q.push('ara='+encodeURIComponent(araGonder(g.ara)));return q.join('&')}
  /* yüklü liste şu anki arama için sunucuda mı süzüldü; arama sürerken yanıt bekleniyor mu (yüklü yol şimdiki yoldan farklı) */
  function sunucuAradi(){return !!S.gelen.araYol&&S.gelen.araYol===listeYol(0)}
  function araBekliyor(){return !!araNorm(S.gelen.ara)&&S.gelen.yol!==listeYol(0)}
  /* C5 inceleme B1/B4: arama yok ama yüklü liste şimdiki yola ait değil (ör. arama temizlendi, eski sunucu sonucu duruyor) */
  function aramasizBekliyor(){return !araNorm(S.gelen.ara)&&S.gelen.yol!==listeYol(0)}
  /* C5 inceleme B3: "Tüm konuşmalar" ayrı görünümün adı; Bu bot görünümünde aramanın kapsamı açıkça bu bot */
  function araniyor(){return tumMu()?T('Tüm konuşmalarda aranıyor…','Searching all conversations…'):T('Bu botun bütün konuşmalarında aranıyor…','Searching all of this bot\'s conversations…')}
  /* yol = görünüm (bu bot / tümü) + filtre; yanıt gelince değişmişse yeniden istenir */
  function listeYol(of){var q=filtreSorgu();if(of)q+=(q?'&':'')+'ofset='+of;return (tumMu()?'/gen/bot/konusmalar':'/gen/bot/'+S.bot.id+'/konusmalar')+(q?'?'+q:'')}
  function konAnah(k){return (k.bot_id||'')+':'+k.id}
  var SAYFA=50; /* worker liste sayfası (sayfaDevam) */
  /* yüklü sayfa sayısı: liste dışarıdan sıfırlandıysa (filtre, görünüm) 1'e iner */
  function sayfaSay(){return Math.max(1,Math.min(S.gelen.sayfa||1,Math.ceil(S.gelen.liste.length/SAYFA)||1))}
  function konusmaListeYukle(devam,sessiz){
    if(S.gelen.yuk||!S.bot)return;S.gelen.yuk=true;
    var tum=tumMu(),anah=listeYol(0),sy=sayfaSay(),ofl=[];
    /* "Daha fazlasını yükle" sonraki sayfayı ister; yoklama yüklü bütün sayfaları baştan ister (sıra/süzgeç sunucuyla aynı kalır,
       cevaplanan ya da süzgeçten çıkan konuşma eski kuyrukta takılı kalmaz); ilk yükleme yalnız ilk sayfa */
    if(devam)ofl.push(sy*SAYFA);else for(var i=0;i<(sessiz?sy:1);i++)ofl.push(i*SAYFA);
    Promise.all(ofl.map(function(o){return istek(listeYol(o),'GET')})).then(function(js){
      S.gelen.yuk=false;
      if(!S.bot||!R.konListe||!R.konListe.isConnected)return;
      if(anah!==listeYol(0)){konusmaListeYukle(false);return} /* yanıt gelmeden görünüm, bot ya da filtre değişti */
      var j=js.filter(function(x){return !x||!x.ok})[0]||js[0];
      if(!j||!j.ok){if(sessiz)return;j=j||{};if(genelYol(j)){R.konListe.removeAttribute('aria-busy');hataBildir(j);return}
        /* C5 inceleme B2: yüklü liste başka bir aramanın sunucu sonucuysa yerelde süzülmez (eksik sonuç "yok" denirdi): liste
           bırakılır, hata yerinde kodlu "Yeniden dene" ile (listeHataCiz; boş listede iskeletle baştan ister) */
        if(!devam&&S.gelen.araYol&&S.gelen.araYol!==anah){S.gelen.liste=[];S.gelen.devam=false;S.gelen.araYol=null;S.gelen.yol=null}
        /* C5: arama isteği düştüyse aramasız yüklenmiş liste yerinde kalır, arama yüklenenlerde sürer (yerel yedek); hata bölmesi açılmaz */
        else if(!devam&&araNorm(S.gelen.ara)&&S.gelen.liste.length){S.gelen.araYol=null;S.gelen.yol=anah;R.konListe.removeAttribute('aria-busy');konusmaListeCiz();return}
        listeHataCiz(j,devam);return}
      R.konListe.removeAttribute('aria-busy');R.konHata.hidden=true;bosalt(R.konHata);if(R.iki)R.iki.classList.remove('cb-gelen-hatali');
      /* sayfalar birleşir; sayfa sınırında kayan satır iki kez gelmez. Liste kısaldıysa devamı olmayan ilk sayfada durulur */
      var v={},yeni=[],n=0,son=null;
      if(devam)S.gelen.liste.forEach(function(x){v[konAnah(x)]=1});
      for(var p=0;p<js.length;p++){n++;son=js[p];(son.konusmalar||[]).forEach(function(x){var a=konAnah(x);if(!v[a]){v[a]=1;yeni.push(x)}});if(!son.devam)break}
      var ilk=js[0];
      /* sunucu özeti varsa sayaç ondan (değişen ama listede olmayan konuşmalar da sayılır); yoksa liste farkı */
      if(!devam){if(ilk.ozet&&typeof ilk.ozet.bekleyen==='number'){if(tum)tumOzAl(ilk.ozet);else if(S.tas.ozet)ozArt('bekleyen',ilk.ozet.bekleyen-(S.tas.ozet.bekleyen||0),S.bot.id)}else bekleyenFark(S.gelen.liste,yeni)}
      S.gelen.liste=devam?S.gelen.liste.concat(yeni):yeni;
      if(!devam){S.gelen.yol=anah;S.gelen.araYol=ilk.ara===true?anah:null}
      S.gelen.sayfa=devam?sy+1:n;
      S.gelen.devam=!!son.devam;
      if(sessiz)listeTazele();else{konusmaListeCiz();
        tekrarOdakVer('liste',(R.iki&&R.iki.classList.contains('cb-gelen-ilk')&&durumDugmesi(R.ilk))||R.konListe.querySelector('.cb-kon[tabindex="0"]')||R.konListe.querySelector('button'))}
    });
  }
  /* C7 C0-4: liste hatası yerinde — kit ck-durum--hata, "Kod: 500 · internal", tek "Yeniden dene". Liste boşken sahnedeki
     gün özeti gizlenir (cb-gelen-hatali): iki çelişen mesaj kalmaz */
  function listeHataCiz(j,devam){
    R.konHata.hidden=false;
    if(!S.gelen.liste.length){bosalt(R.konListe);R.konListe.removeAttribute('aria-busy');if(R.iki)R.iki.classList.remove('cb-gelen-ilk');if(R.ilk)bosalt(R.ilk)}
    /* tas2: gösterilecek liste yoksa hata sahnenin ortasında tek kart; liste varken listenin başında */
    var bosL=!S.gelen.liste.length,yer=bosL&&S.gelen.secili==null&&R.detayPane?R.detayPane:R.konKaydir;
    if(R.iki)R.iki.classList.toggle('cb-gelen-hatali',bosL);
    if(R.konHata.parentNode!==yer)yer.insertBefore(R.konHata,yer.firstChild);
    yuklemeHatasi(R.konHata,T('Konuşmalar yüklenemedi','Couldn\'t load conversations'),j,function(){tekrarOdak='liste';
      R.konHata.hidden=true;bosalt(R.konHata);if(R.iki)R.iki.classList.remove('cb-gelen-hatali');
      if(!S.gelen.liste.length)iskeletCiz();konusmaListeYukle(devam)});
    var x=durumDugmesi(R.konHata);if(tekrarOdak==='liste')tekrarOdak='';if(x&&odakKayip())x.focus();
  }
  /* özet sayacı (Cevap bekleyen) yoklamada da tutarlı kalsın: iki listede de olan konuşmaların değişimi sayılır */
  function bekleyenFark(eski,yeni){
    if(!eski.length)return;var m={};
    eski.forEach(function(x){m[x.id]=x});
    yeni.forEach(function(x){var o=m[x.id];if(o&&typeof x.bekleyen==='boolean'&&!!o.bekleyen!==x.bekleyen)ozArt('bekleyen',x.bekleyen?1:-1,x.bot_id||S.bot.id)});
  }
  /* tek konuşma değişti (cevap, durum, devir, detay yoklaması): liste öğesi + bekleyen sayacı; değiştiyse satır yerinde tazelenir */
  function konusmaGuncelle(once,yeni){
    if(!yeni)return;
    if(once&&typeof yeni.bekleyen==='boolean'&&!!once.bekleyen!==yeni.bekleyen)ozArt('bekleyen',yeni.bekleyen?1:-1,kb());
    var dg=false;
    S.gelen.liste=S.gelen.liste.map(function(x){if(x.id!==yeni.id)return x;var y=Object.assign({},x,yeni);if(!esit(x,y))dg=true;return y});
    if(dg)listeTazele();
  }
  function kisiAd(k){return k.ad||(k.kanal==='ig'?T('Instagram kullanıcısı','Instagram user'):T('Ziyaretçi','Visitor'))}
  function basHarf(s){var p=String(s||'').trim().split(/\s+/).filter(Boolean),a=(p[0]||'').charAt(0)+(p.length>1?p[p.length-1].charAt(0):'');return a.toLocaleUpperCase(LOC)}
  function avatar(k,cls){return h('span',{class:'cb-avatar'+(cls?' '+cls:''),'aria-hidden':'true'},k.ad?basHarf(k.ad):ikon('kisi'),h('span',{class:'cb-avatar-kanal'},ikon(k.kanal==='ig'?'ig':'web')))}
  /* listede göreli zaman (şimdi, 5 dk, 3 sa, dün, 12 Ara); tam zaman title'da */
  function goreli(s){var x=utc(s);if(!x)return '';var dk=Math.floor((Date.now()-x.getTime())/60000),bu=new Date();
    if(dk<1)return T('şimdi','now');if(dk<60)return f(T('{n} dk','{n} min'),{n:dk});
    if(x.toDateString()===bu.toDateString())return f(T('{n} sa','{n} h'),{n:Math.floor(dk/60)});
    if(x.toDateString()===new Date(bu.getTime()-864e5).toDateString())return T('dün','yesterday');
    try{return x.toLocaleDateString(LOC,{day:'numeric',month:'short'})}catch(e){return zaman(s,true)}}
  function gunEtiket(x){var bu=new Date();if(x.toDateString()===bu.toDateString())return T('Bugün','Today');
    if(x.toDateString()===new Date(bu.getTime()-864e5).toDateString())return T('Dün','Yesterday');
    try{return x.toLocaleDateString(LOC,x.getFullYear()===bu.getFullYear()?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'})}catch(e){return x.toDateString()}}
  /* arama: Türkçe küçük harf + aksan/ı farkı yok sayılır (ş=s, ı=i) */
  function araNorm(s){s=String(s||'');s=s.toLocaleLowerCase('tr-TR');
    if(s.normalize)s=s.normalize('NFD').replace(/[̀-ͯ]/g,'');return s.replace(/ı/g,'i').replace(/\s+/g,' ').trim()}
  /* ziyaretçi puanı (0035 bot_conversations.puan, 1–5; widget X ekranı): yoksa ya da göç öncesi null → gösterilmez */
  function puanSay(k){var n=Math.round(Number(k&&k.puan));return n>=1&&n<=5?n:0}
  function puanRozet(k){var n=puanSay(k);if(!n)return null;
    return h('span',{class:'rozet rozet-notr cb-puan'},h('span',{'aria-hidden':'true',text:'★ '+n}),sr(' '+f(T('Puan {n}/5','Rating {n}/5'),{n:n})))}
  function konId(k){return 'cb-kon-'+(tumMu()?k.bot_id+'-':'')+k.id}
  function seciliId(){return S.gelen.secili==null?'':'cb-kon-'+(tumMu()?S.tum.kb+'-':'')+S.gelen.secili}
  function konSatir(k,tum,sid){
    /* son_rol 'kullanici' (cevap bekliyor) iken ziyaretçinin son sözü gösterilir (worker son_ziyaretci); son_mesaj o an botun
       "anlayamadım" cevabı olabilir. Eski worker (alan yok) için "Cevaplanmadı:" önekiyle son_mesaj kalır */
    var son=k.son_rol==='kullanici'&&k.son_ziyaretci?k.son_ziyaretci:
      k.son_mesaj?({bot:T('Bot: ','Bot: '),insan:T('Ekip: ','Team: '),kullanici:k.son_ziyaretci===undefined?T('Cevaplanmadı: ','Unanswered: '):T('Bot: ','Bot: ')}[k.son_rol]||'')+k.son_mesaj:'';
    var x=utc(k.updated_at),id=konId(k);
    /* C13 C1-3: "Cevap bekliyor" rozet değil — zamanın önünde nokta + kalın zaman (okunmamış diliyle aynı), ekran okuyucuya metin.
       "Cevap bekleyen" süzgecinde her satır zaten bekliyor: işaret yok. C0-3: Ekipte, Çözüldü, Lead ve ★ tek nötr ton */
    var bk=!!k.bekleyen&&S.gelen.durum!=='bekleyen';
    var rz=h('span',{class:'cb-kon-rozet'},
      k.devir?h('span',{class:'rozet rozet-notr',text:T('Ekipte','With team')}):null,
      k.durum==='cozuldu'?h('span',{class:'rozet rozet-notr',text:T('Çözüldü','Resolved')}):null,
      k.lead?h('span',{class:'rozet rozet-notr',text:'Lead'}):null,
      puanRozet(k));
    var b=h('button',{type:'button',class:'cb-kon'+(k.okunmadi?' cb-kon-yeni':''),id:id,tabindex:'-1','aria-current':id===sid?'true':null},
      avatar(k),
      h('span',{class:'cb-kon-govde'},
        h('span',{class:'cb-kon-ust'},h('span',{class:'cb-kon-ad',text:kisiAd(k)}),sr(' · '+(k.kanal==='ig'?'Instagram':'Web')),
          x?h('time',{class:'cb-kon-zaman'+(bk?' cb-kon-bekliyor':''),datetime:x.toISOString(),title:zaman(k.updated_at,true)},bk?h('span',{class:'cb-nokta','aria-hidden':'true'}):null,goreli(k.updated_at)):null,
          bk?sr(T(' · cevap bekliyor',' · awaiting reply')):null),
        tum?h('span',{class:'cb-kon-bot',text:botEtiket(k)}):null,
        h('span',{class:'cb-kon-alt'},h('span',{class:'cb-kon-son','data-ck-kes':'',text:son||T('Henüz mesaj yok','No messages yet')}),
          k.okunmadi?h('span',{class:'rozet rozet-notr rozet-sayi cb-kon-sayi cb-sayi-yeni',text:k.okunmadi>99?'99+':String(k.okunmadi)},sr(T(' okunmamış mesaj',k.okunmadi===1?' unread message':' unread messages'))):null),
        rz.firstChild?rz:null));
    b.addEventListener('click',function(){konusmaSec(k)});
    return h('li',null,b);
  }
  var araT=null;
  /* arama değişti (C5): yazarken yüklenenler hemen yerelde süzülür; 300 ms durunca liste sunucudan istenir (iskelet yok, satırlar yanıta kadar yerinde).
     Arama temizlenince beklemeden. Yüklü yol şimdiki yolla aynıysa istek gitmez */
  function araDegisti(){clearTimeout(araT);
    /* C5 inceleme B2: önceki arama düştüyse (hata yerinde) yeni arama yeni istek demek — eski hata kalkar, yanıta kadar "aranıyor"
       satırı görünür; yanıt gelince hata bölmesi kapanıp liste kaymaz (CLS) */
    if(R.konHata&&!R.konHata.hidden&&S.gelen.yol!==listeYol(0)){R.konHata.hidden=true;bosalt(R.konHata);if(R.iki)R.iki.classList.remove('cb-gelen-hatali')}
    konusmaListeCiz();if(S.gelen.yol===listeYol(0))return;
    araT=setTimeout(function(){if(S.gelen.yol!==listeYol(0))konusmaListeYukle(false)},araNorm(S.gelen.ara)?300:0)}
  /* C13 C1-4: yerel yedekte arama yalnız yüklenenlerde; devamı varken "bulunamadı" demek yanlış olur → "Yüklenen {n} konuşmada
     bulunamadı" + "Daha fazlasını yükle" (sonraki sayfa; arama yerinde kalır, yeni sayfada da aranır). Sunucu aradıysa ya da yanıt
     bekleniyorsa bu durum çıkmaz */
  function araYuklenende(){return !!araNorm(S.gelen.ara)&&S.gelen.devam&&!sunucuAradi()&&!araBekliyor()}
  function yukBulunamadi(){return f(T('Yüklenen {n} konuşmada bulunamadı.','Not found in the {n} loaded conversations.'),{n:sayi(S.gelen.liste.length)})}
  function bosDurum(){
    var g=S.gelen,tum=tumMu(),t;
    /* C5: yüklenenlerde yok ama sunucu yanıtı bekleniyor — "bulunamadı" demeden önce tüm konuşmalarda aranır */
    if(araBekliyor())return h('li',{class:'bos cb-kon-bos'},ikon('ara'),h('p',{text:araniyor()}));
    if(araYuklenende()){
      var li0=h('li',{class:'bos cb-kon-bos'},ikon('ara'),h('p',{text:yukBulunamadi()}),
        dugme('btn-cizgi btn-kucuk',T('Daha fazlasını yükle','Load more'),function(b){tekrarOdak='liste';api.mesgul(b,T('Yükleniyor…','Loading…'));konusmaListeYukle(true)}),
        dugme('btn-metin btn-kucuk',T('Aramayı temizle','Clear search'),function(){g.ara='';if(R.ara){R.ara.value='';R.ara.focus()}araDegisti()}));
      return li0}
    if(araNorm(g.ara))t=T('Aramana uyan konuşma yok.','No conversations match your search.');
    else if(g.durum==='bekleyen')t=T('Cevap bekleyen konuşma yok. Ziyaretçi yazınca burada görünür.','No conversations awaiting a reply. New messages show up here.');
    else if(g.durum||g.kanal||(tum&&S.tum.bot))t=T('Bu filtrede konuşma yok.','No conversations for this filter.');
    else return h('li',{class:'cb-kon-ilk'}); /* ilk kullanım: liste bölmesi gizli, durum R.ilk'te (konusmaListeCiz) */
    var li=h('li',{class:'bos cb-kon-bos'},ikon(araNorm(g.ara)?'ara':'sohbet'),h('p',{text:t}));
    if(!araNorm(g.ara)&&g.durum==='bekleyen')li.appendChild(dugme('btn-cizgi btn-kucuk',T('Tümünü göster','Show all'),function(){
      g.durum='';var x=R.listePane&&R.listePane.querySelector('input[name="cb-gelen-durum"][value=""]');if(x){x.checked=true;x.focus()}listeBastan()}));
    else if(araNorm(g.ara))li.appendChild(dugme('btn-cizgi btn-kucuk',T('Aramayı temizle','Clear search'),function(){g.ara='';if(R.ara){R.ara.value='';R.ara.focus()}araDegisti()}));
    return li;
  }
  /* C7 C1-6: ilk kullanım — süzgeç, arama ve sayfa yokken liste boş (C5 inceleme B1: yalnız yüklü liste şimdiki yola aitse). İki bölme (boş liste + "Bir konuşma seç") yerine tek ck-durum:
     sonraki adım "Kodu sitene ekle" (Kanallar), ikincil "Test et". Bu hâlde iki bölme (süzgeç, arama dahil) gizli (cb-gelen-ilk) */
  function ilkKullanim(){var g=S.gelen;return !g.liste.length&&!g.devam&&!g.durum&&!g.kanal&&!araNorm(g.ara)&&g.yol===listeYol(0)&&!(tumMu()&&S.tum.bot)}
  /* tas2: ilk kullanımda sahnede gerçek boyda, "Örnek" etiketli gün özeti; istek atmaz, düğmesi yok */
  function ilkSahne(){
    function satir(soru,kim){return h('li',{class:'cb-gun-s'},h('div',{class:'cb-gun-g'},h('p',{class:'cb-gun-soru',text:soru}),h('p',{class:'cb-gun-kim',text:kim})))}
    return h('section',{class:'cb-ilk-sahne','aria-label':T('Örnek gelen kutusu','Sample inbox')},
      h('p',{class:'tm-cevap',text:T('Ziyaretçilerin soruları burada toplanır','Your visitors\' questions land here')}),
      h('p',{class:'tm-cevap-alt'},h('span',{class:'tm-etiket',text:T('Örnek','Sample')}),' ',T('Botunun cevaplayamadığı soru sana kalır, tek tıkla cevaplarsın.','When your bot can\'t answer, the question comes to you and you reply in one click.')),
      h('ol',{class:'cb-gun-l'},satir(T('Toptan alımda indirim var mı?','Do you have a discount for bulk orders?'),T('Ada Örnek · Web · 10 dk','Ada Sample · Web · 10 min')),
        satir(T('Cumartesi açık mısınız?','Are you open on Saturday?'),T('Web ziyaretçisi · Web · 2 sa','Web visitor · Web · 2 h'))))}
  function ilkDurum(tum){
    return durumCiz(null,{ikon:'sohbet',baslik:tum?T('Henüz hiçbir botunda konuşma yok','None of your bots has conversations yet'):T('Henüz konuşma yok','No conversations yet'),
      metin:T('Botun sitende ya da Instagram\'da konuşmaya başlayınca burada görünür.','They show up here once your bot starts talking on your site or Instagram.'),
      eylem:{ad:T('Kodu sitene ekle','Add the code to your site'),ik:'web',fn:function(){sekmeSec('kanallar',true)}},
      ikincil:{ad:T('Test et','Test'),fn:function(b){testCekmeceAc(b)}}})}
  function konusmaListeCiz(){
    if(!R.konListe)return;
    /* C5 inceleme B1/B4: arama temizlendi, yüklü liste eski aramanın sunucu sonucu — aramasız liste gelene kadar iskelet (aria-busy);
       eski sonuçlar süzülmemiş liste gibi durmaz, "Henüz konuşma yok" çıkmaz, odak arama kutusunda kalır. Hata yerindeyse dokunulmaz */
    if(aramasizBekliyor()&&R.konHata.hidden){iskeletCiz();if(R.araN)R.araN.textContent='';return}
    bosalt(R.konListe);bosalt(R.konDaha);
    var tum=tumMu(),q=araNorm(S.gelen.ara),sid=seciliId();
    /* C7: ilk kullanım durumu bölmelerin yerine ayrı kapta (R.ilk); bölmeler gizlenir, var olan öğe kaymaz (CLS) */
    var ilk=ilkKullanim()&&S.gelen.secili==null,a=d.activeElement;
    /* odak gizlenecek bölmedeyse (ör. "Tümünü göster" → "Tümü" seçeneği) ilk kullanım kutusunun birincil eylemine geçer, body'ye düşmez */
    var odakGider=ilk&&!!R.iki&&!!a&&a!==d.body&&R.iki.contains(a)&&!(R.ilk&&R.ilk.contains(a));
    if(R.iki)R.iki.classList.toggle('cb-gelen-ilk',ilk);
    if(R.ilk){if(!ilk)bosalt(R.ilk);else if(!R.ilk.firstChild){R.ilk.appendChild(ilkSahne());R.ilk.appendChild(ilkDurum(tum))}}
    if(odakGider){var ib=durumDugmesi(R.ilk);if(ib)ib.focus()}
    var l=q&&!sunucuAradi()?S.gelen.liste.filter(function(k){return araNorm(kisiAd(k)+' '+(k.son_mesaj||'')+' '+(k.son_ziyaretci||'')+' '+(tum?botEtiket(k):'')).indexOf(q)>=0}):S.gelen.liste;
    /* C13 inceleme: yüklenenlerde sonuçsuzsa canlı bölge "0 sonuç" değil görünür metni duyurur (arama yalnız yüklenenlerde, devamı var) */
    if(R.araN)R.araN.textContent=!q?'':!l.length&&araBekliyor()?araniyor():!l.length&&araYuklenende()?yukBulunamadi():
      f(S.gelen.devam&&sunucuAradi()?T('{n}+ sonuç','{n}+ results'):T('{n} sonuç',l.length===1?'{n} result':'{n} results'),{n:l.length});
    if(!l.length)R.konListe.appendChild(bosDurum());
    else{l.forEach(function(k){R.konListe.appendChild(konSatir(k,tum,sid))});satirDurak()}
    /* aramada sonuç yoksa "Daha fazlasını yükle" boş durumun içinde (C13 C1-4); altta ikinci düğme yok. Sunucu araması beklenirken
       (C5) de yok: sonuç gelince liste zaten değişir */
    if(S.gelen.devam&&!(!l.length&&(araYuklenende()||araBekliyor())))R.konDaha.appendChild(dugme('btn-cizgi btn-kucuk',T('Daha fazlasını yükle','Load more'),function(){konusmaListeYukle(true)}));
    if(window.ckKesik)window.ckKesik(R.konListe);
    gunCiz();
  }
  /* yoklama ve satır değişiminde: liste bölmesinin kaydırma yeri ve odak korunur */
  function listeTazele(){if(!R.konListe||!R.konListe.isConnected)return;var y=R.konKaydir.scrollTop;koruCiz(R.konListe,konusmaListeCiz);R.konKaydir.scrollTop=y}
  /* tek sekme durağı: seçili satır, yoksa ilk satır */
  function satirDurak(){if(!R.konListe)return;var l=R.konListe.querySelectorAll('.cb-kon'),sid=seciliId(),z=null;
    Array.prototype.forEach.call(l,function(b){var s=!!sid&&b.id===sid;if(s)z=b;b.tabIndex=-1;if(s)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
    if(!z)z=l[0];if(z)z.tabIndex=0}
  function konusmaSec(k){
    if(tumMu()){S.tum.kb=k.bot_id;S.tum.kbAd=botEtiket(k)}
    /* C12 C2-1 + tas2: <1024'te seçili konuşma tam ekran görünüm (üst kart ve sekmeler gizli); sayfa başından açılır, listenin yeri saklanır */
    var dar=!mqGenis.matches&&S.gelen.secili==null;if(dar)R.listeY=window.scrollY;
    if(R.gunOdak!==k.id)R.gunOdak=null;S.gelen.secili=k.id;S.gelen.detay=null;
    satirDurak();detayPaneCiz();gelenAnket();
    if(dar&&window.scrollY)window.scrollTo(0,0);
    /* dar ekranda liste gizlenir: odak geri düğmesine; geniş ekranda satırda kalır (ok tuşlarıyla gezinme sürer) */
    var g=R.detay&&R.detay.querySelector('.cb-geri');if(gorunur(g))g.focus();
  }
  function listeyeDon(){
    var sid=seciliId();secimSifirla();detayPaneCiz();gelenAnket();konusmaListeCiz();
    if(!mqGenis.matches&&R.listeY!=null){window.scrollTo(0,R.listeY);R.listeY=null}
    var x=(sid&&d.getElementById(sid))||(R.konListe&&R.konListe.querySelector('.cb-kon'));
    if(x){satirDurak();x.tabIndex=0;x.focus()}
  }
  /* tas2: seçim yokken sahnede günün cevabı ("kim ne sordu"). Yalnız yüklenmiş listeden; konuşma açılmaz, okundu sayılmaz.
     Süzgeç ya da arama varken son süzgeçsiz liste kullanılır. Aynı içerik yeniden çizilmez (yoklamada odak ve duyuru oynamaz) */
  function gunCiz(){
    if(!R.gunKap||!R.gunKap.isConnected)return;
    var g=S.gelen,tum=tumMu(),yer=tum?'tum':'b'+(S.bot&&S.bot.id);
    /* liste yüklendi mi: boş liste de cevaptır (son konuşma cevaplandı ya da silindi); yalnız yükleme sürerken iskelet */
    var yuklu=g.yol===listeYol(0)&&(g.liste.length>0||!(R.konListe&&R.konListe.hasAttribute('aria-busy'))),ayniYer=!!g.gun&&g.gun.yer===yer;
    if(yuklu&&(!g.durum||g.durum==='bekleyen')&&!g.kanal&&!araNorm(g.ara)&&!(tum&&S.tum.bot))
      g.gun={yer:yer,l:g.liste.filter(function(k){return k.bekleyen}),son:g.durum?(ayniYer?g.gun.son:[]):g.liste.filter(function(k){return !k.bekleyen})};
    else if(yuklu&&!ayniYer)g.gun={yer:yer,l:[],son:[]};
    if(!g.gun||g.gun.yer!==yer){
      if(R.gunImza==='isk')return;R.gunImza='isk';
      bosalt(R.gunKap);R.gunKap.appendChild(h('div',{class:'cb-gun-isk','aria-hidden':'true'},iskelet('ck-iskelet--baslik','ck-iskelet--w60'),iskelet('ck-iskelet--metin','ck-iskelet--w40'),iskelet('cb-isk-gun')));
      return}
    var o=oz()||{},bek=g.gun.l,var_=bek.length>0,n=Math.max(bek.length,o.bekleyen||0),sira=bek.slice(0,4),
      /* yeniden yazan kişi bekleyenlere geçer: aynı konuşma iki listede (aynı id ile) durmaz */
      son=sira.length<3?(g.gun.son||[]).filter(function(k){return !bek.some(function(b){return b.id===k.id&&b.bot_id===k.bot_id})}).slice(0,3):[],
      /* sayı sunucu özetinden, satırlar yüklü listeden: bekleyenler yüklü sayfada değilse süzgeç düğmesi onları getirir */
      uzak=!var_&&n>0,ok=o.okunmamis||0;
    var bas=n?f(T('{n} kişi cevap bekliyor',n===1?'{n} person is waiting for a reply':'{n} people are waiting for a reply'),{n:sayi(n)}):T('Cevap bekleyen kimse yok','Nobody is waiting for a reply'),
      alt=var_?T('Botun bunları sana bıraktı. En yenisi üstte.','Your bot left these to you. Newest first.'):uzak?T('Son konuşmaların arasında değiller, daha eskideler.','They\'re further back in your conversations.'):T('Son soruların hepsi cevaplandı.','The latest questions have all been answered.'),
      /* sekme ve "Okunmamış" süzgeci rozetiyle aynı sayı, aynı birim: okunmamış MESAJ */
      okun=ok?f(T('{n} okunmamış mesaj var',ok===1?'{n} unread message':'{n} unread messages'),{n:sayi(ok)}):'';
    if(!uzak&&sira.length<3)gunSonAl(yer,bek);
    var ozu=function(k){return [k.id,k.bot_id,k.son_ziyaretci||k.son_mesaj,kisiAd(k),goreli(k.updated_at),k.kanal]};
    var imza=JSON.stringify([bas,alt,okun,sira.map(ozu),son.map(ozu)]);
    if(R.gunImza===imza)return;R.gunImza=imza;
    function satir(k,bekler,ana){
      var x=utc(k.updated_at);
      return h('li',{class:'cb-gun-s'},
        h('div',{class:'cb-gun-g'},h('p',{class:'cb-gun-soru',text:k.son_ziyaretci||k.son_mesaj||T('Henüz mesaj yok','No messages yet')}),
          h('p',{class:'cb-gun-kim'},h('b',{text:kisiAd(k)}),' · '+(k.kanal==='ig'?'Instagram':'Web')+(tum?' · '+botEtiket(k):''),x?' · ':null,x?h('time',{datetime:x.toISOString(),text:goreli(k.updated_at)}):null)),
        dugme(ana?'btn-ana':'btn-cizgi',bekler?T('Cevapla','Reply'):T('Aç','Open'),function(){gunAc(k)},
          {id:'cb-gun-'+(tum?k.bot_id+'-':'')+k.id,'aria-label':(bekler?T('Cevapla: ','Reply: '):T('Aç: ','Open: '))+kisiAd(k)}))}
    /* gösterilenden fazlası hemen yandaki (telefonda alttaki) listede: telefonda 1, geniş ekranda 4 soru görünür */
    function daha(kalan,sinif){return kalan>0?h('p',{class:'cb-gun-daha '+sinif,text:f(T('{n} kişi daha listede bekliyor.',kalan===1?'{n} more is waiting in the list.':'{n} more are waiting in the list.'),{n:sayi(kalan)})}):null}
    odakKoru(R.gunKap,function(){
      bosalt(R.gunKap);
      R.gunKap.appendChild(h('h2',{class:'tm-cevap',text:bas}));
      R.gunKap.appendChild(h('p',{class:'tm-cevap-alt'},alt,okun?h('span',{class:'cb-gun-okun',text:' '+okun+'.'}):null));
      if(uzak)R.gunKap.appendChild(dugme('btn-ana cb-gun-bek',T('Cevap bekleyenleri göster','Show who\'s waiting'),function(){
        g.durum='bekleyen';var x=R.listePane&&R.listePane.querySelector('input[name="cb-gelen-durum"][value="bekleyen"]');if(x){x.checked=true;x.focus()}listeBastan()},{id:'cb-gun-bek'}));
      if(var_){R.gunKap.appendChild(h('ol',{class:'cb-gun-l'},sira.map(function(k,i){return satir(k,true,!i)})));
        [daha(n-1,'cb-gun-daha-dar'),daha(n-sira.length,'cb-gun-daha-genis')].forEach(function(p){if(p)R.gunKap.appendChild(p)})}
      if(son.length){if(n)R.gunKap.appendChild(h('h3',{class:'cb-gun-son-b',text:T('Son cevaplananlar','Recently answered')}));
        R.gunKap.appendChild(h('ol',{class:'cb-gun-l'+(n?' cb-gun-son':'')},son.map(function(k){return satir(k,false,false)})))}
    });
  }
  /* az bekleyen varken sahnenin altı boş kalmasın: son cevaplananlar süzgeçsiz ilk sayfadan (salt okuma). Görünüm ve bekleyen kişiler
     başına bir kez (biri cevaplanınca ya da yeniden yazınca tazelenir), yalnız geniş ekranda; gelmezse sahne olduğu gibi kalır */
  function gunSonAl(yer,bek){
    var g=S.gelen,an=yer+'/'+bek.map(function(k){return k.id}).join();if(!mqGenis.matches||g.durum!=='bekleyen'||g.sonAn===an)return;g.sonAn=an;
    istek(tumMu()?'/gen/bot/konusmalar':'/gen/bot/'+S.bot.id+'/konusmalar','GET').then(function(j){
      if(!j||!j.ok||!g.gun||g.gun.yer!==yer||g.sonAn!==an)return;
      g.gun.son=(j.konusmalar||[]).filter(function(k){return !k.bekleyen});gunCiz()})
  }
  /* sahnedeki "Cevapla": konuşma açılır; cevap kutusu gelince odak oraya (yoksa geri düğmesi ya da listedeki satır) */
  function gunAc(k){
    R.gunOdak=k.id;konusmaSec(k);
    var gr=R.detay&&R.detay.querySelector('.cb-geri');
    if(!gorunur(gr)){var y=d.getElementById(konId(k))||R.detayPane;if(y){if(y===R.detayPane)y.tabIndex=-1;y.focus()}}
  }
  /* detay bölmesi: seçim yoksa yönlendirme; varsa başlık + mesajlar (yoklamada yeniden çizilir) + cevap formu (konuşma başına bir kez) */
  function detayPaneCiz(){
    if(!R.detayPane)return;
    bosalt(R.detayPane);if(R.threadRO){R.threadRO.disconnect();R.threadRO=null}R.detay=null;R.detayIc=null;R.cevapKap=null;R.thread=null;R.cevapKid=null;R.gunKap=null;R.cevapG=null;R.cevapMesgul=null;R.hap=null;R.hapKid=null;
    if(R.iki)R.iki.classList.toggle('cb-gelen-secili',S.gelen.secili!=null);
    ustBaglam();
    if(S.gelen.secili==null){
      R.gunImza=null;R.gunKap=h('div',{class:'cb-gun-ozet'});R.detayPane.appendChild(R.gunKap);gunCiz();
      return}
    /* C12 C2-1: dar kapta üst çubuğun solunda yalnız ‹ (ad görsel olarak gizli, erişilebilir ad kalır) */
    var geri=dugme('btn-metin btn-kucuk cb-geri',null,listeyeDon,{ik:'geri','data-ipucu':tumMu()?T('Tüm konuşmalar','All conversations'):T('Konuşmalar','Conversations')});
    geri.appendChild(h('span',{class:'cb-geri-ad',text:tumMu()?T('Tüm konuşmalar','All conversations'):T('Konuşmalar','Conversations')}));
    R.detayIc=h('div',{class:'cb-detay-ic'});detayIskelet();
    R.cevapKap=h('div',{class:'cb-cevap-kap'});
    /* ≥1024: günün özetine dönüş (‹ yalnız dar kapta, CSS) */
    var ozete=dugme('btn-metin btn-kucuk cb-ozete',T('Özete dön','Back to summary'),listeyeDon,{ik:'geri'});
    R.detay=h('div',{class:'cb-detay','data-gm-list':''},geri,ozete,R.detayIc,R.cevapKap);
    R.detayPane.appendChild(R.detay);
    if(S.gelen.detay)detayCiz(S.gelen.detay);
    konusmaAc(S.gelen.secili,false);
  }
  /* C7 C0-5: ayrıntı yüklenirken baş (avatar + ad + bilgi satırı) + 3 balon; gerçek düzenin ölçüleri (cb-detay-bas, cb-balon) */
  function detayIskelet(){
    iskeletKap(R.detayIc,T('Konuşma yükleniyor…','Loading conversation…'),[
      h('div',{class:'cb-isk-bas'},iskelet('cb-isk-avatar'),h('span',{class:'cb-isk-bas-g'},iskelet('ck-iskelet--baslik','ck-iskelet--w40'),iskelet('ck-iskelet--metin','ck-iskelet--w60'))),
      h('div',{class:'cb-isk-balonlar'},iskelet('cb-isk-balon','cb-isk-balon--kul'),iskelet('cb-isk-balon','cb-isk-balon--bot'),iskelet('cb-isk-balon','cb-isk-balon--kul cb-isk-balon--kisa'))])}
  /* C7 C0-4: ayrıntı hatası yerinde — ck-durum--hata + kod + tek "Yeniden dene" (düğme içerik genişliğinde, bölmeyi kaplamaz) */
  function detayHataCiz(kid,j){
    yuklemeHatasi(R.detayIc,T('Mesajlar yüklenemedi','Couldn\'t load messages'),j,function(){tekrarOdak='detay';detayIskelet();konusmaAc(kid,false)});
    tekrarOdakVer('detay',durumDugmesi(R.detayIc));
  }
  function konusmaAc(kid,sessiz){
    var id=kb();if(!id)return;
    istek('/gen/bot/'+id+'/konusma/'+kid,'GET').then(function(j){
      if(kb()!==id||S.gelen.secili!==kid||!R.detay||!R.detay.isConnected)return;
      /* C12 inceleme B3: ⋯ menüsü açıkken yoklama başlığı yeniden kurmaz (menü kapanır, odak kaybolurdu); sonraki tik yakalar */
      if(sessiz&&digerAcik())return;
      if(!j.ok){if(sessiz)return;
        if(j.error==='bulunamadi'){S.gelen.liste=S.gelen.liste.filter(function(x){return x.id!==kid});secimSifirla();detayPaneCiz();gelenAnket();konusmaListeCiz();geriBildir(T('Konuşma bulunamadı.','Conversation not found.'),'uyari');return}
        if(genelYol(j)||S.gelen.detay){hataBildir(j);return}
        detayHataCiz(kid,j);return}
      var once=S.gelen.detay;
      /* C12 C2-7: yalnız yoklamada (sessiz), önceki halde olmayan ziyaretçi mesajı; kaydırma yeri yeniden çizimden önce okunur */
      var yeni=sessiz&&once?yeniZiyaretci(once.mesajlar,j.mesajlar):0,yukari=yeni&&!threadAltta();
      S.gelen.detay=j;
      var l=S.gelen.liste.filter(function(x){return x.id===kid})[0];
      if(l&&l.okunmadi){ozArt('okunmamis',-l.okunmadi,id);S.gelen.liste=S.gelen.liste.map(function(x){return x===l?Object.assign({},x,{okunmadi:0}):x});listeTazele();l=null}
      konusmaGuncelle(once?once.konusma:l,j.konusma);
      if(!once||!esit(once.mesajlar,j.mesajlar)||!esit(once.konusma,j.konusma)||!esit(once.lead,j.lead)){if(sessiz)koruCiz(R.detay,function(){detayCiz(j)});else detayCiz(j)}
      if(yeni)yeniMesajBildir(kid,yukari);
      belirsizCoz(kid,j);
      if(!sessiz)tekrarOdakVer('detay',R.detayIc&&R.detayIc.querySelector('.cb-detay-bas h3'));
      /* tas2: sahnedeki Cevapla ile açıldıysa yazmaya hazır; kutu kapalıysa (IG 24 saat) odak başlıkta */
      if(R.gunOdak===kid){R.gunOdak=null;var hd=gorunur(R.cevapG)&&!R.cevapG.disabled?R.cevapG:R.detayIc&&R.detayIc.querySelector('.cb-detay-bas h3');
        if(hd){if(hd!==R.cevapG)hd.tabIndex=-1;hd.focus()}}
    });
  }
  function sekmeRozetYenile(){var a=d.activeElement;sekmeBaslikCiz();if(a&&a.id&&!a.isConnected){var x=d.getElementById(a.id);if(x)x.focus()}}
  /* konuşma uçları (/devir, /durum) ortak: düğme meşgul, hata bildirimi, liste + sayaç güncellemesi */
  function konusmaIslem(b,uc,govde,sonra){
    var j=S.gelen.detay,k=j&&j.konusma;if(!k)return;
    var id=kb(),g=api.mesgul(b,T('Kaydediliyor…','Saving…'));
    istek('/gen/bot/'+id+'/konusma/'+k.id+'/'+uc,'POST',govde).then(function(r){g();
      if(!r.ok){eylemHata(r);return}
      if(kb()!==id||S.gelen.secili!==k.id||S.gelen.detay!==j)return;
      var once=j.konusma;
      j.konusma=Object.assign({},once,r.konusma||{});
      konusmaGuncelle(once,j.konusma);
      sonra(j.konusma,once);
    });
  }
  /* yeniden çizimden sonra odak aynı işleve döner (düğme yeniden kurulur) */
  function detayOdak(ad){var y=R.detayIc&&R.detayIc.querySelector('[data-islem="'+ad+'"]');if(y)y.focus()}
  function panoyaKopyala(metin,b){var hata=function(){geriBildir(T('Kopyalanamadı. Metni seçip Ctrl+C (Mac\'te ⌘C) ile kopyala.','Couldn\'t copy. Select the text and press Ctrl+C (⌘C on Mac).'),'hata')};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(function(){kopyaOldu(b);canliDuyur(T('Kopyalandı','Copied'))},hata);else hata()}
  /* C12 C2-3: lead kutusu tek satır özet ("Bıraktığı bilgiler · ayse@ornek.com ⧉ · Ayrıntılar ▾"); tam liste Ayrıntılar'da (açık/kapalı
     konuşma başına korunur, yoklamada yeniden çizilince kapanmaz). Özette e-posta, yoksa telefon, yoksa ad */
  function leadKart(ld,kid){
    function satir(et,icerik,kop,kopEt){return [h('dt',{text:et}),h('dd',null,icerik,kop?ikonDugme('kopya',kopEt,function(b){panoyaKopyala(kop,b)},'cb-kopya-d'):null)]}
    var tel=ld.telefon?String(ld.telefon):'';
    var epA=ld.eposta?h('a',{href:'mailto:'+ld.eposta,text:ld.eposta}):null,telA=tel?h('a',{href:'tel:'+tel.replace(/[^\d+]/g,''),text:tel}):null;
    /* inceleme B8: yalnız not varsa özette notun ilk satırı (özet boş kalmaz) */
    var bir=ld.eposta?h('a',{href:'mailto:'+ld.eposta,text:ld.eposta}):tel?h('a',{href:'tel:'+tel.replace(/[^\d+]/g,''),text:tel}):h('span',{text:ld.ad||String(ld.notu||'').split('\n')[0]});
    var birKop=ld.eposta?ikonDugme('kopya',T('E-postayı kopyala','Copy email'),function(b){panoyaKopyala(ld.eposta,b)},'cb-kopya-d'):
      tel?ikonDugme('kopya',T('Telefonu kopyala','Copy phone'),function(b){panoyaKopyala(tel,b)},'cb-kopya-d'):null;
    var ozet=h('div',{class:'cb-lead-ozet'},ikon('kisi'),h('span',{class:'ust-etiket cb-lead-on',text:T('Bıraktığı bilgiler','Contact details')}),h('span',{class:'cb-lead-bir'},bir),birKop);
    var kutu=h('div',{class:'cb-lead-kutu'},ozet);
    var ek=(ld.ad&&(ld.eposta||tel))||(ld.eposta&&tel)||ld.notu;
    if(ek){
      var did=yid('ld'),acik=!!S.gelen.leadAcik[kid];
      var dl=h('dl',{id:did,hidden:!acik},ld.ad?satir(T('Ad','Name'),ld.ad):null,
        ld.eposta?satir(T('E-posta','Email'),epA,ld.eposta,T('E-postayı kopyala','Copy email')):null,
        tel?satir(T('Telefon','Phone'),telA,tel,T('Telefonu kopyala','Copy phone')):null,
        ld.notu?satir(T('Not','Note'),ld.notu):null);
      var ac=h('button',{type:'button',class:'btn btn-metin btn-kucuk cb-lead-ac','aria-expanded':acik?'true':'false','aria-controls':did,'data-odak-anahtar':'lead-ac'},T('Ayrıntılar','Details'),ikon('asagi'));
      ac.addEventListener('click',function(){acik=!acik;S.gelen.leadAcik[kid]=acik;dl.hidden=!acik;ac.setAttribute('aria-expanded',acik?'true':'false')});
      ozet.appendChild(ac);kutu.appendChild(dl);
    }
    return kutu;
  }
  /* C12 C2-5: konuşma başı ⋯ (§2.5: kit ck-acilir + data-ck-acilir-liste). Okunmadı işaretle, ayraç, Konuşmayı sil (tehlike, en altta).
     Silme onayı aynı (ck.onayla, geri alınamaz); Vazgeç'te odak ⋯'e döner */
  function detayDiger(k){
    var pid=yid('kd'),ad=T('Konuşma işlemleri','Conversation actions');
    var btn=h('button',{type:'button',class:'btn btn-cizgi btn-kucuk cb-detay-diger-b','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':pid,'aria-expanded':'false',
      'data-odak-anahtar':'kdiger','data-ipucu':ad},ikon('daha'),h('span',{class:'sr',text:ad}));
    function oge(ik,metin,islem,fn,cls){var x=h('button',{type:'button',class:'ck-acilir__oge'+(cls?' '+cls:''),'data-islem':islem,'data-odak-anahtar':islem},ikon(ik),h('span',{text:metin}));
      x.addEventListener('click',function(e){if(!api.bosMu(x))fn(x,e)});return x}
    var okB=oge('posta',T('Okunmadı işaretle','Mark unread'),'okundu',function(b){
      konusmaIslem(b,'durum',{okundu:false},function(y){
        ozArt('okunmamis',Number(y.okunmadi)||1,kb());
        listeyeDon();canliDuyur(T('Konuşma okunmadı olarak işaretlendi.','Conversation marked as unread.'));
      })});
    var silB=oge('cop',T('Konuşmayı sil','Delete conversation'),'sil',function(){
      onayla(T('Konuşmayı sil?','Delete conversation?'),T('Mesajlar kalıcı olarak silinir. Bağlı lead kalır.','Messages are deleted for good. A linked lead is kept.'),T('Konuşmayı sil','Delete conversation'),function(){
        var geri=api.mesgul(btn,T('Siliniyor…','Deleting…'));
        var sid=kb(),ids=R.konListe?Array.prototype.map.call(R.konListe.querySelectorAll('.cb-kon'),function(x){return x.id}):[],i=ids.indexOf(seciliId());
        istek('/gen/bot/'+sid+'/konusma/'+k.id+'/sil','POST',{}).then(function(r){geri();
          if(!r.ok){eylemHata(r);return}
          if(k.bekleyen)ozArt('bekleyen',-1,sid);
          S.gelen.liste=S.gelen.liste.filter(function(x){return !(x.id===k.id&&(!x.bot_id||x.bot_id===sid))});
          var ayni=S.gelen.secili===k.id&&kb()===sid;
          if(ayni){secimSifirla();detayPaneCiz();gelenAnket()}
          konusmaListeCiz();
          if(ayni){var nx=i>=0&&(d.getElementById(ids[i+1])||d.getElementById(ids[i-1]));if(nx){satirDurak();nx.tabIndex=0;nx.focus()}else if(R.ara)R.ara.focus()}
          geriBildir(T('Konuşma silindi.','Conversation deleted.'),'ok');
        })},btn)},'ck-acilir__oge--tehlike');
    var pan=h('div',{class:'ck-acilir__panel cb-diger-panel',id:pid},h('ul',{class:'ck-acilir__liste','aria-label':ad},h('li',null,okB)),
      h('hr',{class:'ck-acilir__ayrac'}),h('ul',{class:'ck-acilir__liste'},h('li',null,silB)));pan.hidden=true;
    R.detayDigerB=btn;
    return h('div',{class:'ck-acilir cb-detay-diger'},btn,pan);
  }
  function digerAcik(){var b=R.detayDigerB;return !!(b&&b.isConnected&&b.getAttribute('aria-expanded')==='true')}
  /* C12 C2-7: akış sonda mı (yeni mesaj hapı ve otomatik kaydırma için) */
  function threadAltta(){var t=R.thread;return !t||!t.isConnected||t.scrollHeight-t.scrollTop-t.clientHeight<24}
  function yeniZiyaretci(eski,yeni){var v={};(eski||[]).forEach(function(m){v[m.id]=1});
    return (yeni||[]).filter(function(m){return m.rol==='kullanici'&&!v[m.id]}).length}
  /* tek duyuru (tik başına en çok 1, akışa aria-live eklenmez); kullanıcı yukarıdaysa yeri korunur, "Yeni mesaj" hapı çıkar */
  function yeniMesajBildir(kid,yukari){
    if(R.duyTik!==anketSay){R.duyTik=anketSay;canliDuyur(T('Yeni mesaj','New message'))}
    if(yukari&&S.gelen.secili===kid&&R.hap){R.hapKid=kid;R.hap.hidden=false}
  }
  function hapGizle(){if(!R.hap)return;R.hapKid=null;if(d.activeElement===R.hap&&R.thread)R.thread.focus({preventScroll:true});R.hap.hidden=true}
  function hapGit(){var t=R.thread;if(!t)return;var az=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.focus({preventScroll:true});hapGizle();
    if(t.scrollTo)t.scrollTo({top:t.scrollHeight,behavior:az?'auto':'smooth'});else t.scrollTop=t.scrollHeight}
  function detayCiz(j){
    var k=j.konusma||{},det=R.detayIc;if(!det)return;
    var eski=R.thread,altta=threadAltta(),st=eski?eski.scrollTop:0;
    bosalt(det);det.removeAttribute('aria-busy');
    var dev=!!k.devir,coz=k.durum==='cozuldu';
    /* C12 C2-3: rozetler başlığın meta satırında ("Web · 23 Ara 10:30 · 6 mesaj · Cevap bekliyor"); ayrı rozet satırı yok.
       C13 C0-3: listeyle aynı ad ve ton — devir "Ekipte" nötr rozet, bekleyen listedeki noktayla */
    var meta=h('p',{class:'ipucu cb-detay-meta'},
      h('span',{text:(tumMu()&&S.tum.kbAd?S.tum.kbAd+' · ':'')+(k.kanal==='ig'?'Instagram':'Web')+' · '+zaman(k.created_at,true)+' · '+f(T('{n} mesaj','{n} messages'),{n:k.mesaj_sayisi||(j.mesajlar||[]).length})}),
      k.bekleyen?h('span',{class:'cb-bekliyor'},h('span',{class:'cb-nokta','aria-hidden':'true'}),T('Cevap bekliyor','Awaiting reply')):null,
      dev?h('span',{class:'rozet rozet-notr',text:T('Ekipte','With team')}):null,
      coz?h('span',{class:'rozet rozet-notr',text:T('Çözüldü','Resolved')}):null,
      puanSay(k)?h('span',{class:'rozet rozet-notr cb-puan'},h('span',{'aria-hidden':'true',text:'★ '}),f(T('Ziyaretçi puanı: {n}/5','Visitor rating: {n}/5'),{n:puanSay(k)})):null);
    /* C12 C2-5: görünür iki eylem ikonlu ikincil (btn-cizgi); Okunmadı ve Sil ⋯ menüsünde (detayDiger) */
    var devB=dugme('btn-cizgi btn-kucuk',dev?T('Bota geri bırak','Hand back to bot'):T('Devral','Take over'),function(b){
      konusmaIslem(b,'devir',{devir:!dev},function(y){detayCiz(j);cevapDurum(y);detayOdak('devir');
        canliDuyur(y.devir?T('Konuşmayı devraldın; bot bu konuşmada susar.','You took over; the bot stays quiet here.'):T('Bot bu konuşmada yeniden cevap veriyor.','The bot is answering this conversation again.'));
      })},{ik:dev?'sohbet':'kisi','data-islem':'devir','data-odak-anahtar':'devir'});
    var durB=dugme('btn-cizgi btn-kucuk',coz?T('Yeniden aç','Reopen'):T('Çözüldü işaretle','Mark resolved'),function(b){
      konusmaIslem(b,'durum',{durum:coz?'acik':'cozuldu'},function(y){detayCiz(j);detayOdak('durum');
        canliDuyur(y.durum==='cozuldu'?T('Konuşma çözüldü olarak işaretlendi.','Conversation marked as resolved.'):T('Konuşma yeniden açıldı.','Conversation reopened.'));
      })},{ik:coz?'yenile':'tamam','data-islem':'durum','data-odak-anahtar':'durum'});
    /* dar kapta (C2-1) üst çubuk [‹] [ad + meta] [⋯] / eylem şeridi [Devral] [Çözüldü]; geniş kapta tek satır (CSS) */
    var bas=h('div',{class:'cb-detay-bas'},
      h('div',{class:'cb-detay-kim'},avatar(k,'cb-avatar-b'),h('div',{class:'cb-detay-kim-m'},h('h3',{text:kisiAd(k)}),meta)),
      h('div',{class:'cb-detay-d'},h('div',{class:'cb-detay-e'},devB,durB),detayDiger(k)));
    det.appendChild(bas);
    var K=window.ck;if(K&&typeof K.baslat==='function')K.baslat(bas);
    if(j.lead)det.appendChild(leadKart(j.lead,k.id));
    var log=h('ol',{class:'cb-thread','aria-label':T('Mesajlar','Messages'),tabindex:'0'}),gun='';
    (j.mesajlar||[]).forEach(function(m){var x=utc(m.created_at),g=x?x.toDateString():'';
      if(g&&g!==gun){gun=g;log.appendChild(h('li',{class:'cb-gun'},h('span',{text:gunEtiket(x)})))}
      log.appendChild(mesajLi(m))});
    if(!(j.mesajlar||[]).length)log.appendChild(h('li',{class:'ipucu',text:T('Mesaj yok.','No messages.')}));
    /* C12 C2-7: "Yeni mesaj" hapı akışın altında, akışın dışında (kaymaz); sona inince ya da tıklayınca kalkar */
    R.hap=h('button',{type:'button',class:'btn btn-cizgi btn-kucuk cb-yeni-hap',hidden:true},T('Yeni mesaj','New message'),ikon('asagi'));
    R.hap.addEventListener('click',hapGit);
    /* sonda okuyan, akış kısalınca da (cevap kutusu odakta ipucu açar ya da yazdıkça büyür) sonda kalır */
    var sonda=altta;
    log.addEventListener('scroll',function(){if(R.thread!==log)return;sonda=threadAltta();if(sonda&&R.hap&&!R.hap.hidden)hapGizle()},{passive:true});
    if(R.threadRO)R.threadRO.disconnect();
    R.threadRO=window.ResizeObserver?new ResizeObserver(function(){if(sonda&&R.thread===log&&log.isConnected)log.scrollTop=log.scrollHeight}):null;
    if(R.threadRO)R.threadRO.observe(log);
    det.appendChild(h('div',{class:'cb-thread-kap'},log,R.hap));R.thread=log;
    /* cevap kutusu ÖNCE kurulur: geniş düzende bölmeyi kısaltır; kaydırma yeri onun ardından ölçülür (son mesaj kutunun altında kalmasın) */
    if(R.cevapKid!==k.id)cevapKur(k);else cevapDurum(k);
    /* sonda okuyan sonda kalır (yeni mesaj görünür); yukarı kaydırmışsa yeri korunur */
    log.scrollTop=altta?log.scrollHeight:st;
    if(altta)requestAnimationFrame(function(){if(R.thread===log&&log.isConnected)log.scrollTop=log.scrollHeight});
    if(R.hapKid===k.id&&!altta)R.hap.hidden=false;else R.hapKid=null;
  }

  /* ekip cevabı: web'de widget yoklamasıyla görünür; Instagram'da yalnız Meta'nın 24 saat penceresinde gönderilir */
  function cevapKur(k){
    bosalt(R.cevapKap);R.cevapKid=k.id;R.cevapMesgul=null;
    var id=yid('cv'),hid=id+'-hata',iid=id+'-ip',uid=id+'-uy';
    R.cevapG=h('textarea',{class:'kutu cb-cevap-g',id:id,rows:'1',maxlength:String(SN.CEVAP),enterkeyhint:'send',
      placeholder:T('Ziyaretçiye cevap yaz…','Write a reply to the visitor…'),'aria-describedby':iid+' '+hid});
    R.cevapG.value=S.gelen.taslak[k.id]||'';
    R.cevapSy=h('span',{class:'sayac','aria-hidden':'true'});
    R.cevapIp=h('span',{class:'ipucu',id:iid});
    R.cevapHata=h('p',{class:'alan-hata',id:hid});
    R.cevapUyari=h('p',{class:'bildirim bildirim-uyari cb-cevap-uyari',id:uid,hidden:true});
    /* C12 C2-3: devir notu cevap kutusunun hemen üstünde tek satırlık tonsuz ck-uyari (metin aynen); kutu kapalıyken (IG 24 saat) gizli */
    var dik=ikon('bilgi');dik.setAttribute('class','cb-ikon ck-ikon');
    R.cevapDevir=h('div',{class:'ck-uyari cb-devir-not',id:id+'-dv',hidden:true},dik,h('div',{class:'ck-uyari__govde'},
      h('p',{class:'ck-uyari__metin',text:T('Bu konuşmayı devraldın; bot burada cevap vermez. Aşağıdan cevap yaz ya da işin bitince "Bota geri bırak" ile botu yeniden aç.','You took over this conversation; the bot won\'t reply here. Reply below, or use "Hand back to bot" when you\'re done.')})));
    R.cevapB=h('button',{type:'submit',class:'btn btn-ana btn-kucuk cb-cevap-b'},ikon('gonder'),T('Gönder','Send'));
    /* C12 inceleme B1: Safari/Firefox'ta düğmeye basmak odağı kutudan alır; ipucu satırı kalkıp Gönder kayınca tıklama kaybolurdu.
       Kutu odaktaysa basış odağı değiştirmez (click yine oluşur, mobilde klavye açık kalır) */
    R.cevapB.addEventListener('mousedown',function(e){if(e.button===0&&d.activeElement===R.cevapG)e.preventDefault()});
    /* kanal ipuçları (cb-cevap-bilgi) yalnız kutu odaktayken görünür (CSS); geniş kapta sayaç + Gönder kutunun yanında (cb-cevap-satir) */
    var form=h('form',{class:'cb-cevap',novalidate:''},
      h('label',{class:'sr','for':id,text:T('Cevabın','Your reply')}),
      R.cevapUyari,R.cevapDevir,
      h('div',{class:'cb-cevap-satir'},R.cevapG,h('span',{class:'cb-cevap-sag'},R.cevapSy,R.cevapB)),
      R.cevapHata,
      h('div',{class:'cb-cevap-alt'},h('span',{class:'cb-cevap-bilgi'},R.cevapIp,h('span',{class:'ipucu cb-cevap-kisa',text:T('Enter gönderir, Shift+Enter yeni satır.','Enter sends, Shift+Enter adds a new line.')}))));
    function sy(){var n=R.cevapG.value.length;R.cevapSy.textContent=sayac(n,SN.CEVAP);R.cevapSy.classList.toggle('sayac-uyari',n>=SN.CEVAP*0.9);cevapBoy()}
    sy();
    R.cevapG.addEventListener('input',function(){sy();cevapHataYaz('');S.gelen.taslak[k.id]=R.cevapG.value});
    R.cevapG.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{cancelable:true}))}});
    form.addEventListener('submit',function(e){e.preventDefault();if(!api.bosMu(R.cevapB))cevapGonder(sy)});
    R.cevapKap.appendChild(form);cevapBoy();
    cevapDurum(k);
    /* bu konuşmaya gönderim sürüyorsa (başka konuşmaya geçip dönüldü) düğme yine meşgul */
    if(S.gelen.gonderiyor[k.id]){R.cevapMesgul=api.mesgul(R.cevapB,T('Gönderiliyor…','Sending…'));R.cevapMesgulKid=k.id}
  }
  /* kutu tek satırdan başlar, yazdıkça büyür (C12: geniş ekranda da; CSS field-sizing yoksa yükseklik --cb-cevap-h ile; üst sınır CSS max-height) */
  var BOY_CSS=!!(window.CSS&&CSS.supports&&CSS.supports('field-sizing','content'));
  function cevapBoy(){var g=R.cevapG;if(!g||BOY_CSS||!g.isConnected)return;
    g.style.setProperty('--cb-cevap-h','auto');g.style.setProperty('--cb-cevap-h',(g.scrollHeight+2)+'px')}
  /* belirsiz: metin geçersiz değil, sonucu bilinmiyor (aria-invalid konmaz) */
  function cevapHataYaz(m,belirsiz){if(!R.cevapHata)return;R.cevapHata.textContent=m;if(m&&!belirsiz)R.cevapG.setAttribute('aria-invalid','true');else R.cevapG.removeAttribute('aria-invalid')}
  /* kanal + Instagram penceresi: kapalıysa kutu ve düğme devre dışı, görünür neden (aria-describedby) */
  function cevapDurum(k){
    if(!R.cevapG||R.cevapKid!==k.id)return;
    var ig=k.kanal==='ig',kapali=ig&&k.ig_pencere===false,uid=R.cevapUyari.id;
    R.cevapG.disabled=kapali;R.cevapB.disabled=kapali;
    bosalt(R.cevapUyari);R.cevapUyari.hidden=!kapali;
    if(kapali)R.cevapUyari.appendChild(h('span',null,h('strong',{text:T('Instagram bu konuşmaya artık mesaj göndermeye izin vermiyor (24 saat geçti).','Instagram no longer allows messages in this conversation (24 hours have passed).')}),' ',
      T('Instagram, işletmelerin bir kişiye yalnız onun son mesajından sonraki 24 saat içinde yazmasına izin verir. Konuşmayı okuyabilirsin; yazmak için Instagram uygulamasını kullan.','Instagram lets businesses message someone only within 24 hours of that person\'s last message. You can still read the conversation; use the Instagram app to write.')));
    dby(R.cevapB,uid,kapali);dby(R.cevapG,uid,kapali);
    var dvn=!!k.devir&&!kapali;if(R.cevapDevir){R.cevapDevir.hidden=!dvn;dby(R.cevapG,R.cevapDevir.id,dvn)}
    var ip;
    if(!ig)ip=T('Ziyaretçi cevabını sitedeki sohbet penceresinde görür.','The visitor sees your reply in the chat window on your site.');
    else if(kapali)ip=T('Ziyaretçi yeniden yazarsa buradan cevap verebilirsin.','If they message again, you can reply here.');
    else ip=k.ig_pencere_bitis?f(T('Instagram DM olarak gider. Yazma süresi {t} kapanır.','Sent as an Instagram DM. You can reply until {t}.'),{t:zaman(k.ig_pencere_bitis,true)}):T('Instagram DM olarak gider.','Sent as an Instagram DM.');
    if(!kapali&&!k.devir)ip+=' '+T('Cevap yazınca bot bu konuşmada susar.','Once you reply, the bot stays quiet in this conversation.');
    R.cevapIp.textContent=ip;
  }
  /* bot mesajı / ekip cevabı iletim hatası (bot_messages.hata) → okunur metin */
  function iletimHata(x){
    if(!x)return '';var m=/^ig_(\d+)$/.exec(x);
    if(m)return f(T('Instagram iletmedi (kod {n})','Instagram didn\'t deliver it (code {n})'),{n:m[1]});
    return {token:T('Instagram bağlantısı geçersiz','Instagram connection is invalid'),ig_token:T('Instagram bağlantısı geçersiz','Instagram connection is invalid'),
      pencere:T('24 saat penceresi kapalıydı','The 24-hour window was closed'),ig_fazla:T('Tek seferde gönderilebilecek mesaj sınırı aşıldı','Too many messages in one go')}[x]||x;
  }
  /* hata3 (hesap-4): POST yanıtı kaybolunca (ağ, zaman aşımı, okunamayan yanıt) cevap sunucuya yazılmış olabilir. Konuşma yeniden okunur;
     gönderimden önce bilinen son mesajdan sonra gelen, aynı metinli ekip mesajı varsa cevap gitmiştir. Sunucunun açık reddi bu yola girmez.
     Metin sunucudaki temizlikle (chatbot-kural.js temiz + trim) karşılaştırılır.
     Sınır: ekip arkadaşı son yoklamadan sonra birebir aynı metni yazdıysa o mesaj eşleşebilir (kesin çözüm cevap başına anahtar ister). */
  function cevapMetni(x){return String(x==null?'':x).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim()}
  function yanitKayip(r){return !r.ok&&(r._s===0||(r._s>=200&&r._s<300)||(r._s>=500&&!r.error))}
  function sonMesajId(l){return (l||[]).reduce(function(n,x){return Math.max(n,+x.id||0)},0)}
  function cevapBul(l,bek){return (l||[]).filter(function(x){return x.rol==='insan'&&+x.id>bek.son&&cevapMetni(x.metin)===bek.metin})[0]||null}
  function iletilmediBildir(m){geriBildir(f(T('Cevap kaydedildi ama iletilemedi: {h}','Reply saved but not delivered: {h}'),{h:iletimHata(m.hata)}),'hata')}
  /* belirsiz kalan cevap sonradan okunan konuşmada göründü (yoklama, geri dönüş): kutudaki aynı metin ve uyarı kalkar; odak yerinde kalır */
  function belirsizCoz(kid,j){
    var bek=S.gelen.belirsiz[kid];if(!bek||S.gelen.gonderiyor[kid])return;
    var m=cevapBul(j.mesajlar,bek);if(!m)return;
    delete S.gelen.belirsiz[kid];
    if(cevapMetni(S.gelen.taslak[kid])===bek.metin){
      if(R.cevapG&&R.cevapKid===kid){R.cevapG.value='';R.cevapG.dispatchEvent(new Event('input'))}
      delete S.gelen.taslak[kid];
    }
    if(m.hata)iletilmediBildir(m);else canliDuyur(T('Cevabın gönderildi.','Your reply was sent.'));
  }
  function cevapAra(id,kid,bek){
    return istek('/gen/bot/'+id+'/konusma/'+kid,'GET',undefined,{sure:8000}).then(function(o){
      var m=o.ok?cevapBul(o.mesajlar,bek):null;
      return m?{ok:true,_s:200,mesaj:m,konusma:o.konusma}:{belirsiz:true,okundu:!!o.ok,okuma:o};
    });
  }
  function cevapGonder(sy){
    var j=S.gelen.detay,k=j&&j.konusma;if(!k||S.gelen.gonderiyor[k.id])return;
    var ham=R.cevapG.value,v=ham.trim();
    if(!v){cevapHataYaz(T('Önce bir cevap yaz.','Write a reply first.'));R.cevapG.focus();return}
    var id=kb(),kid=k.id;
    /* aynı metin daha önce belirsiz kaldıysa önce o aranır (geç yazılmış olabilir); bulunmazsa gönderilir */
    var bek=S.gelen.belirsiz[kid],yine=!!bek&&bek.metin===cevapMetni(v);
    if(!yine)bek={metin:cevapMetni(v),son:sonMesajId(j.mesajlar)};
    function yolla(){return istek('/gen/bot/'+id+'/konusma/'+kid+'/cevap','POST',{metin:v}).then(function(r){return yanitKayip(r)?cevapAra(id,kid,bek):r})}
    S.gelen.gonderiyor[kid]=true;R.cevapMesgul=api.mesgul(R.cevapB,T('Gönderiliyor…','Sending…'));R.cevapMesgulKid=kid;
    (yine?cevapAra(id,kid,bek).then(function(r){return r.belirsiz&&r.okundu?yolla():r}):yolla()).then(function(r){
      delete S.gelen.gonderiyor[kid];
      if(r.belirsiz)S.gelen.belirsiz[kid]=bek;else delete S.gelen.belirsiz[kid];
      if(R.cevapMesgul&&R.cevapMesgulKid===kid){R.cevapMesgul();R.cevapMesgul=null}
      /* gönderim sürerken yoklama detayı yenilemiş olabilir: güncel detayla devam (aynı konuşmaysa) */
      var gj=S.gelen.detay;if(gj&&gj.konusma&&gj.konusma.id===kid)j=gj;
      var burada=kb()===id&&S.gelen.secili===kid&&S.gelen.detay===j&&R.cevapKid===kid&&R.cevapG&&R.cevapG.isConnected;
      if(r.belirsiz){
        var bm=r.okundu?T('Cevabının gidip gitmediğini henüz göremiyoruz. Biraz bekleyip konuşmaya bak; görünmüyorsa yeniden gönder.','We can’t tell yet if your reply was sent. Wait a moment and check the conversation; if it isn’t there, send it again.')
          :T('Cevabın gitmiş olabilir. Yeniden göndermeden önce konuşmayı kontrol et.','Your reply may have been sent. Check the conversation before sending it again.');
        if(burada){cevapHataYaz(bm,true);R.cevapG.focus();canliDuyur(bm)}else geriBildir(bm,'uyari');
        if(!r.okundu&&genelYol(r.okuma))eylemHata(r.okuma);
        return}
      if(!r.ok){
        if(!burada){eylemHata(r);return}
        if(r.error==='ig_pencere'){j.konusma=Object.assign({},j.konusma,{ig_pencere:false});cevapDurum(j.konusma);R.cevapUyari.setAttribute('tabindex','-1');R.cevapUyari.focus();return}
        if(r.error==='invalid'&&r.alan==='metin'){cevapHataYaz(r.neden==='uzun'?f(T('Cevap en çok {n} karakter olabilir.','A reply can be at most {n} characters.'),{n:SN.CEVAP}):T('Önce bir cevap yaz.','Write a reply first.'));R.cevapG.focus();return}
        var m=hataMetni(r);if(m&&r._s!==401&&r.error!=='email_unverified'){cevapHataYaz(m);R.cevapG.focus();return}
        eylemHata(r);return}
      /* gönderim sürerken yazılan metin kaybolmasın: alan yalnız gönderilenle aynıysa temizlenir */
      var degisti=S.gelen.taslak[kid]!=null&&S.gelen.taslak[kid]!==ham;
      if(!degisti)delete S.gelen.taslak[kid];
      if(!burada){geriBildir(T('Cevabın gönderildi.','Your reply was sent.'),'ok');return}
      if(!degisti){R.cevapG.value='';sy()}
      cevapHataYaz('');
      var once=j.konusma;
      if(r.mesaj&&!(j.mesajlar||[]).some(function(x){return x.id===r.mesaj.id}))j.mesajlar=(j.mesajlar||[]).concat([r.mesaj]);
      if(r.konusma)j.konusma=Object.assign({},once,r.konusma);
      if(r.mesaj)S.gelen.liste=S.gelen.liste.map(function(x){return x.id===kid?Object.assign({},x,{son_mesaj:r.mesaj.metin||x.son_mesaj,son_rol:'insan',updated_at:r.mesaj.created_at||x.updated_at}):x});
      konusmaGuncelle(once,j.konusma);
      R.thread=null; /* yeni mesaj görünsün: sona kaydır */
      detayCiz(j);
      if(r.mesaj&&r.mesaj.hata)iletilmediBildir(r.mesaj);
      else canliDuyur(once&&once.devir?T('Cevabın gönderildi.','Your reply was sent.'):T('Cevabın gönderildi; bot bu konuşmada susar.','Your reply was sent; the bot stays quiet here.'));
      R.cevapG.focus();
      konusmaAc(kid,true); /* devir sistem satırı vb. sunucudaki son hal */
    });
  }
  function niyetAdi(k){var n=(S.tas.niyetler||[]).filter(function(x){return x.k===k})[0];return n?(n.ad||k):k}
  function mesajLi(m){
    if(m.rol==='sistem'){
      var t={devir_acildi:T('Konuşma ekibe devredildi','Conversation handed to the team'),devralindi:T('Ekip konuşmayı devraldı','The team took over the conversation'),devir_kapandi:T('Bot yeniden açıldı','Bot turned back on'),lead_alindi:T('İletişim bilgisi bırakıldı','Contact details left')}[m.metin]||m.metin;
      return h('li',{class:'cb-sistem'},h('span',{text:t+' · '+zaman(m.created_at)}));
    }
    var bot=m.rol==='bot',ins=m.rol==='insan',sol=bot||ins;
    var etiketler=h('span',{class:'cb-mesaj-meta'});
    if(ins)etiketler.appendChild(h('span',{class:'rozet rozet-notr','aria-hidden':'true',text:T('Ekip','Team')}));
    if(m.kaynak&&KAYNAK[m.kaynak])etiketler.appendChild(kaynakRozet(m.kaynak));
    if(bot&&m.niyet)etiketler.appendChild(h('span',{class:'cb-eslesme',text:eslesmeMetni(niyetAdi(m.niyet),m.puan)}));
    etiketler.appendChild(h('time',{datetime:(utc(m.created_at)||new Date()).toISOString(),text:zaman(m.created_at)}));
    if(m.hata){var hm=iletimHata(m.hata);etiketler.appendChild(h('button',{type:'button',class:'cb-mesaj-hata','data-ipucu':hm,'aria-label':f(T('İletilemedi: {h}','Not delivered: {h}'),{h:hm})},ikon('uyari')))}
    var li=h('li',{class:'cb-mesaj '+(sol?'cb-mesaj-bot':'cb-mesaj-kul')+(ins?' cb-mesaj-insan':'')},
      sr(ins?T('Ekip: ','Team: '):bot?T('Bot: ','Bot: '):T('Ziyaretçi: ','Visitor: ')),
      h('p',{class:'cb-balon '+(ins?'cb-balon-insan':bot?'cb-balon-bot':'cb-balon-kul'),text:m.metin||''}));
    if(m.butonlar&&m.butonlar.length){var r=h('div',{class:'cb-pil-sira'});m.butonlar.forEach(function(b){r.appendChild(pil(b))});li.appendChild(r)}
    li.appendChild(etiketler);
    return li;
  }

  /* lead'ler */
  /* C13 C3-4: lead süzgeci konuşma süzgeciyle aynı çip bileşeni (Yeni çipinde yeni lead sayısı); araç çubuğu dikeyde ortalı */
  function leadlerCiz(){
    var ust=h('div',{class:'cb-lead-ust'});
    R.leadYeniR=h('span',{class:'cb-rozet-kap'});
    var cip=segment('cb-lead-d',T('Durum','Status'),[{d:'',ad:T('Tümü','All')},{d:'yeni',ad:T('Yeni','New'),rozet:R.leadYeniR},{d:'islendi',ad:T('İşlendi','Done')}],S.gelen.leadDurum,
      function(v){S.gelen.leadDurum=v;leadYukle(false)},{gizli:true});
    cip.classList.add('cb-durum-cip');cipKaydir(cip);
    ust.appendChild(cip);gelenRozetler();
    R.leadToplam=h('span',{class:'ipucu'});
    var csv=dugme('btn-cizgi btn-kucuk',T('CSV indir','Download CSV'),function(b){csvIndir(b)},{ik:'indir'});
    ust.appendChild(h('div',{class:'cb-lead-d'},R.leadToplam,csv));
    R.gelenIc.appendChild(ust);
    R.leadKap=h('div',{class:'cb-lead-kap'});
    R.gelenIc.appendChild(R.leadKap);
    R.leadDaha=h('div',{class:'cb-daha'});
    R.gelenIc.appendChild(R.leadDaha);
    if(S.gelen.leadler.length)leadTabloCiz();else leadIskelet();
    leadYukle(false);
  }
  /* C7 C0-5: lead'ler yüklenirken 5 satır (tablo satırı yüksekliği; dar ekranda kart yüksekliği) */
  function leadIskelet(){var l=[];for(var i=0;i<5;i++)l.push(h('div',{class:'cb-isk-lead'},iskelet('ck-iskelet--metin','ck-iskelet--w60'),iskelet('ck-iskelet--metin','ck-iskelet--w40')));
    iskeletKap(R.leadKap,T('Lead\'ler yükleniyor…','Loading leads…'),l)}
  function leadYol(of){var q=[];if(S.gelen.leadDurum)q.push('durum='+S.gelen.leadDurum);if(of)q.push('ofset='+of);return '/gen/bot/'+S.bot.id+'/leadler'+(q.length?'?'+q.join('&'):'')}
  function leadYukle(devam){
    var id=S.bot.id;
    istek(leadYol(devam?S.gelen.leadler.length:0),'GET').then(function(j){
      if(!S.bot||S.bot.id!==id||!R.leadKap||!R.leadKap.isConnected)return;
      R.leadKap.removeAttribute('aria-busy');
      if(!j.ok){if(genelYol(j)){hataBildir(j);return}
        /* C7 C0-4: yerinde, kodlu; "Daha fazlasını yükle" hatası listenin altında (yüklenenler yerinde kalır) */
        /* "Daha fazlasını yükle" yeniden denenirken düğme meşgul kalır (bölge boşalmaz); liste hatasında iskelet */
        var kap=devam&&S.gelen.leadler.length?R.leadDaha:R.leadKap;
        yuklemeHatasi(kap,T('Lead\'ler yüklenemedi','Couldn\'t load leads'),j,function(b){tekrarOdak='lead';
          if(kap===R.leadDaha)api.mesgul(b,T('Yükleniyor…','Loading…'));else{bosalt(R.leadDaha);leadIskelet()}leadYukle(devam)});
        tekrarOdakVer('lead',durumDugmesi(kap));return}
      S.gelen.leadler=devam?S.gelen.leadler.concat(j.leadler||[]):(j.leadler||[]);
      S.gelen.leadDevam=!!j.devam;S.gelen.leadToplam=j.toplam||S.gelen.leadler.length;
      leadTabloCiz();
      tekrarOdakVer('lead',(R.leadDaha&&R.leadDaha.querySelector('.btn'))||(R.gelenIc&&R.gelenIc.querySelector('input[name="cb-lead-d"]:checked')));
    });
  }
  function leadTabloCiz(){
    bosalt(R.leadKap);bosalt(R.leadDaha);
    R.leadToplam.textContent=f(T('{n} lead','{n} leads'),{n:sayi(S.gelen.leadToplam)});
    var l=S.gelen.leadler;
    /* C7 C3-5: boş durum ck-durum; metin aynı, eylem "Test et" (lead formunu önizlemede dene). Süzgeç sonucu boşsa "Tümünü göster" */
    if(!l.length){
      if(S.gelen.leadDurum)durumCiz(R.leadKap,{ikon:'kisi',baslik:T('Bu süzgeçte lead yok','No leads for this filter'),
        eylem:{ad:T('Tümünü göster','Show all'),fn:function(){S.gelen.leadDurum='';var x=R.gelenIc&&R.gelenIc.querySelector('input[name="cb-lead-d"][value=""]');if(x){x.checked=true;x.focus()}leadIskelet();leadYukle(false)}}});
      else durumCiz(R.leadKap,{ikon:'kisi',baslik:T('Henüz lead yok','No leads yet'),
        metin:T('Ziyaretçiler "Bilgilerimi bırak" ile iletişim bilgisi bırakınca burada görünür.','They appear here when visitors leave their details.'),
        eylem:{ad:T('Test et','Test'),ik:'sohbet',fn:function(b){testCekmeceAc(b)}}});
      return}
    /* C18 C3-1: kit ck-tablo--kart. Ana hücre ad (yoksa e-posta, telefon) + ikincil "Web · 23 Ara 01:19"; e-posta ve telefon tek
       İletişim hücresinde satır bağlantısı (≤768 44 px); boş hücre "—" masaüstünde sönük, kartta gizli (cb-hucre-bos). Kart düzeni CSS'te
       (kap genişliği, @container): ad · durum / iletişim / not · eylemler. Sütunlar: 0 ana · 1 durum · 2 iletişim · 3 not · 4 eylem —
       DOM sırası kartın görsel sırasıyla eş (inceleme 3, WCAG 2.4.3: Tab durum → ✉ ☎ → 💬 → sil, zikzak yok) */
    var kol=[T('Ad','Name'),T('Durum','Status'),T('İletişim','Contact'),T('Not','Note'),''];
    var tb=h('tbody');
    l.forEach(function(x,i){
      var sid=yid('ld');
      var sel=h('select',{class:'ck-girdi cb-lead-sel',id:sid,'aria-label':f(T('Durum: {a}','Status: {a}'),{a:x.ad||x.eposta||x.telefon||'lead'})},
        h('option',{value:'yeni',text:T('Yeni','New')}),h('option',{value:'islendi',text:T('İşlendi','Done')}));
      sel.value=x.durum==='islendi'?'islendi':'yeni';
      /* C4 (C3 notu): istek sürerken disabled değil aria-disabled — odak seçicide kalır; uçuştaki değişiklik geri alınır */
      sel.addEventListener('change',function(){var v=sel.value,eski=x.durum;
        if(sel.getAttribute('aria-busy')==='true'){sel.value=sel.getAttribute('data-bekle')||sel.value;return}
        sel.setAttribute('aria-disabled','true');sel.setAttribute('aria-busy','true');sel.setAttribute('data-bekle',v);
        istek('/gen/bot/'+S.bot.id+'/lead/'+x.id,'POST',{durum:v}).then(function(r){sel.removeAttribute('aria-disabled');sel.removeAttribute('aria-busy');sel.removeAttribute('data-bekle');
          if(!r.ok){sel.value=eski;eylemHata(r);return}
          x.durum=v;if(S.tas.ozet){S.tas.ozet.yeni_lead=Math.max(0,(S.tas.ozet.yeni_lead||0)+(v==='yeni'?1:-1));gelenRozetler()}
          canliDuyur(T('Durum güncellendi','Status updated'))})});
      var sil=ikonDugme('cop',f(T('Lead\'i sil: {a}','Delete lead: {a}'),{a:x.ad||x.eposta||x.telefon||''}),function(b){
        onayla(T('Lead\'i sil?','Delete lead?'),T('Bu kişinin bilgileri kalıcı olarak silinir.','This person\'s details are deleted for good.'),T('Lead\'i sil','Delete lead'),function(){
          var geri=api.mesgul(b,T('Siliniyor…','Deleting…'));
          istek('/gen/bot/'+S.bot.id+'/lead/'+x.id+'/sil','POST',{}).then(function(r){geri();
            if(!r.ok){eylemHata(r);return}
            var sira=S.gelen.leadler.indexOf(x);
            S.gelen.leadler=S.gelen.leadler.filter(function(y){return y.id!==x.id});S.gelen.leadToplam=Math.max(0,S.gelen.leadToplam-1);
            leadTabloCiz();leadSilOdak(sira);geriBildir(T('Lead silindi.','Lead deleted.'),'ok')})},b)},'cb-tehlike-metin');
      /* C13 C3-2: lead'in bıraktığı konuşmaya geçiş (sunucu konusma_id verir; elle silinen konuşmada null, 90 günlük temizlikte
         dolu kalabilir → leadKonusmaAc önce konuşmayı ister) */
      /* C18: dar kapta (kart ve sıkışık tablo) yalnız ikon; metin görsel olarak gizlenir, erişilebilir ad aynı. data-ipucu: ikon hâlinde
         fare / klavye odağında "Konuşmayı aç" (inceleme 8); metin görünürken ipucu CSS'te kapalı */
      var kon=x.konusma_id?dugme('btn-metin btn-kucuk cb-lead-konusma',null,function(b){leadKonusmaAc(x,b,sel)},{ik:'sohbet','data-ipucu':T('Konuşmayı aç','Open conversation')}):null;
      if(kon){kon.appendChild(h('span',{class:'cb-lead-konusma-m',text:T('Konuşmayı aç','Open conversation')}));kon.appendChild(sr(': '+(x.ad||x.eposta||x.telefon||'lead')))}
      var bag=[x.eposta?leadBag('mailto:'+x.eposta,'posta',x.eposta):null,x.telefon?leadBag('tel:'+String(x.telefon).replace(/[^\d+]/g,''),'tel',x.telefon):null].filter(Boolean);
      var bos=function(i,cls){return h('td',{class:(cls?cls+' ':'')+'cb-hucre-bos','data-etiket':kol[i]},h('span',{'aria-hidden':'true',text:'—'}),sr(T('yok','none')))};
      tb.appendChild(h('tr',{'data-lead':String(x.id)},
        h('td',{class:'ck-tablo__ana cb-td-ad','data-etiket':kol[0]},h('span',{class:'cb-lead-ad ck-kes',text:x.ad||x.eposta||x.telefon||T('Adsız ziyaretçi','Unnamed visitor')}),
          h('span',{class:'ck-tablo__ikincil ck-kes',text:(x.kanal==='ig'?'Instagram':'Web')+' · '+zaman(x.created_at,true)})),
        h('td',{class:'cb-td-durum','data-etiket':kol[1]},h('span',{class:'ck-secim'},sel)),
        bag.length?h('td',{class:'cb-td-ilet','data-etiket':kol[2]},bag):bos(2,'cb-td-ilet'),
        x.notu?h('td',{class:'cb-td-not','data-etiket':kol[3]},h('span',{class:'cb-not-m',text:x.notu})):bos(3,'cb-td-not'),
        h('td',{class:'ck-tablo__eylem cb-td-sil'},h('span',{class:'cb-lead-eylem'},kon,sil))));
    });
    var tab=h('table',{class:'cb-tablo cb-lead-tablo ck-tablo ck-tablo--kart'},h('caption',{class:'sr',text:T("Lead'ler",'Leads')}),
      h('thead',null,h('tr',null,kol.map(function(c,i){return h('th',{scope:'col'},i===4?sr(T('İşlem','Action')):c)}))),tb);
    R.leadKap.appendChild(tab);
    if(S.gelen.leadDevam)R.leadDaha.appendChild(dugme('btn-cizgi',T('Daha fazlasını yükle','Load more'),function(){leadYukle(true)}));
  }
  /* C18 C3-1: e-posta / telefon satır bağlantısı (ikon + tek satır metin; ≤768 44 px, kartta uzun adres … ile kısalır, tam hâli title) */
  function leadBag(href,ik,metin){return h('a',{class:'cb-lead-bag',href:href},ikon(ik),h('span',{class:'ck-kes',text:metin}))}
  /* C18 (C13 notu): lead silinince odak bir sonraki lead'in aynı düğmesine; sonraki yoksa (yüklü son satır) bir öncekine — kullanıcı
     listedeki yerinde kalır, sayfa tepesine sıçramaz (inceleme 4). Liste boşaldıysa boş durumun başlığına ("Henüz lead yok"; eylemi
     hemen ardında), o da yoksa "{n} lead" satırına. Yeniden çizimdeki dizin tabanlı odak kurtarma (bosalt) bundan sonra çalışmaz */
  function leadSilOdak(i){
    var tr=R.leadKap?R.leadKap.querySelectorAll('tbody tr'):[];
    var sil=function(t){var x=t&&t.querySelector('.cb-td-sil .cb-ikon-d');return x&&gorunur(x)?x:null};
    var x=sil(tr[i])||(i>0?sil(tr[i-1]):null);
    if(x){x.focus();return x}
    var bas=(R.leadKap&&R.leadKap.querySelector('.ck-durum__baslik'))||R.leadToplam;if(!bas)return null;
    if(!bas.hasAttribute('tabindex'))bas.setAttribute('tabindex','-1');bas.focus();return bas}
  /* Bu bot görünümüne geçer ve konuşmayı açar; görünüm segmenti de güncellenir.
     C13 inceleme: önce konuşma istenir — yoksa (90 günlük temizlik) lead listesinde kalınır, düğme kalkar, odak satırın durum seçicisine.
     Durum süzgeci "Tümü"ne alınır: açılan konuşma (bekleyen olmasa da) listede seçili görünür */
  function leadKonusmaAc(ld,b,sel){
    var id=ld.konusma_id,bid=S.bot&&S.bot.id,geri=api.mesgul(b,T('Açılıyor…','Opening…'));
    istek('/gen/bot/'+bid+'/konusma/'+id,'GET').then(function(j){geri();
      if(S.gelen.gor!=='leadler'||!S.bot||S.bot.id!==bid||ld.konusma_id!==id)return;
      if(!j.ok){
        if(j.error!=='bulunamadi'){eylemHata(j);return}
        ld.konusma_id=null;if(b.isConnected)b.remove();if(sel&&sel.isConnected)sel.focus();
        geriBildir(T('Bu lead\'in konuşması artık yok. Konuşmalar 90 gün sonra silinir.','This lead\'s conversation is gone. Conversations are deleted after 90 days.'),'uyari');return}
      S.gelen.durum='';S.gelen.liste=[];S.gelen.devam=false;
      var x=R.gelenUst&&R.gelenUst.querySelector('input[name="cb-gelen-gor"][value="konusmalar"]');if(x)x.checked=true;
      gorSec('konusmalar');konusmaSec({id:id});
      /* geniş ekranda ‹ yok ve basılan düğme çizimle gitti: odak açılan konuşma bölmesine (adı "Açık konuşma") */
      if(odakKayip()&&R.detayPane){R.detayPane.setAttribute('tabindex','-1');R.detayPane.focus()}
    });
  }
  function csvHucre(v){v=v==null?'':String(v);if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}
  function csvIndir(b){
    var geri=api.mesgul(b,T('Hazırlanıyor…','Preparing…'));
    var tum=S.gelen.leadler.slice(),dongu=0;
    function bitir(){
      geri();
      var satir=[['ad','eposta','telefon','not','kanal','tarih','durum'].map(csvHucre).join(',')];
      tum.forEach(function(x){satir.push([x.ad,x.eposta,x.telefon,x.notu,x.kanal,x.created_at,x.durum].map(csvHucre).join(','))});
      var blob=new Blob(['﻿'+satir.join('\r\n')],{type:'text/csv;charset=utf-8'});
      var url=URL.createObjectURL(blob);
      var gun=new Date().toISOString().slice(0,10);
      var ad=(S.tas.ad||'bot').toLocaleLowerCase('en-US').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'bot';
      var a=h('a',{href:url,download:'leadler-'+ad+'-'+gun+'.csv',class:'sr'});
      d.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(url);a.remove()},1000);
    }
    function devam(){
      if(!S.gelen.leadDevam||dongu>40){bitir();return}
      dongu++;
      istek(leadYol(tum.length),'GET').then(function(j){
        if(!j.ok){geri();eylemHata(j);return}
        tum=tum.concat(j.leadler||[]);if(!j.devam||!(j.leadler||[]).length){bitir();return}
        S.gelen.leadDevam=true;var t=tum.length;if(t>=(j.toplam||0)){bitir();return}devam();
      });
    }
    devam();
  }

  /* =====================================================================
   * İSTATİSTİK SEKMESİ
   * ===================================================================== */
  function istatistikCiz(p){
    p.appendChild(segment('cb-ist-gun',T('Aralık','Range'),[{d:'7',ad:T('7 gün','7 days')},{d:'30',ad:T('30 gün','30 days')},{d:'90',ad:T('90 gün','90 days')}],String(S.ist.gun),
      function(v){S.ist.gun=Number(v);istYukle()},{gizli:true}));
    R.ist=h('div',{class:'cb-ist'});
    p.appendChild(R.ist);
    if(S.ist.veri&&S.ist.veri.gun===S.ist.gun)istCiz(S.ist.veri);else istIskelet();
    istYukle();
  }
  /* C7 C0-5 → C18: İstatistik yüklenirken son düzenin boyutları — 4 KPI (ck-kpi-grup) + ikincil satır, iki kart (Cevaplanamayan,
     En çok eşleşen) ve 160 px grafik kartı (cb-kart ölçüleri; kesikli kutu yok) */
  function istIskelet(){var k=[];for(var i=0;i<4;i++)k.push(h('div',{class:'ck-kpi'},iskelet('ck-iskelet--metin','ck-iskelet--w60'),iskelet('ck-iskelet--kpi','ck-iskelet--w40')));
    var kk=function(){return h('div',{class:'sheet cb-kart cb-isk-grafik'},iskelet('ck-iskelet--baslik','ck-iskelet--w40'),iskelet('ck-iskelet--metin'),iskelet('ck-iskelet--metin','ck-iskelet--w60'))};
    iskeletKap(R.ist,T('İstatistikler yükleniyor…','Loading stats…'),[h('div',{class:'ck-kpi-grup cb-kpi-grup'},k),iskelet('ck-iskelet--metin','ck-iskelet--w60'),
      h('div',{class:'cb-ist-iki'},kk(),kk()),
      h('div',{class:'sheet cb-kart cb-isk-grafik'},iskelet('ck-iskelet--baslik','ck-iskelet--w40'),iskelet('cb-isk-160'))])}
  function istDoksan(){S.ist.gun=90;var x=R.panel&&R.panel.querySelector('input[name="cb-ist-gun"][value="90"]');if(x){x.checked=true;x.focus()}istIskelet();istYukle()}
  function istYukle(){
    var id=S.bot.id,gun=S.ist.gun;
    R.ist.setAttribute('aria-busy','true');
    istek('/gen/bot/'+id+'/istatistik?gun='+gun,'GET').then(function(j){
      if(!S.bot||S.bot.id!==id||!R.ist||!R.ist.isConnected||gun!==S.ist.gun)return;
      R.ist.removeAttribute('aria-busy');
      /* C7 C0-4: yerinde, kodlu "Yeniden dene"; sayfa tepesine ikinci duyuru (#not) gitmez */
      if(!j.ok){if(genelYol(j)){hataBildir(j);return}
        yuklemeHatasi(R.ist,T('İstatistikler yüklenemedi','Couldn\'t load stats'),j,function(){tekrarOdak='ist';istIskelet();istYukle()},'h2');
        tekrarOdakVer('ist',durumDugmesi(R.ist));return}
      if(j.kota){S.kota=j.kota;kotaCiz()}
      S.ist.veri=j;istCiz(j);
      tekrarOdakVer('ist',R.panel&&R.panel.querySelector('input[name="cb-ist-gun"]:checked'));
    });
  }
  function istCiz(j){
    bosalt(R.ist);
    var t=j.toplam||{};
    /* C7 C4-2: aralıkta hiç konuşma yoksa sıfır dolu KPI'lar ve boş grafik yerine tek ck-durum; aralık seçimi üstte kalır.
       İkincil: kısa aralıkta "Son 90 güne bak" (kod kurulu ama son günlerde konuşma yoksa doğru sonraki adım); 90 günde "Test et" —
       alt çubukta aynı düğme görünürken (<1024) gizli (cb-durum-test), ekranda iki "Test et" olmaz */
    if(Number(t.konusma)===0){durumCiz(R.ist,{ikon:'sohbet',seviye:'h2',baslik:T('Bu aralıkta konuşma yok','No conversations in this range'),
      metin:T('Bu aralıkta botuna kimse yazmamış. Kod henüz sitende değilse önce onu ekle.','Nobody messaged your bot in this range. If the code isn\'t on your site yet, add it first.'),
      eylem:{ad:T('Kodu sitene ekle','Add the code to your site'),ik:'web',fn:function(){sekmeSec('kanallar',true)}},
      ikincil:S.ist.gun<90?{ad:T('Son 90 güne bak','Look at the last 90 days'),fn:istDoksan}:{ad:T('Test et','Test'),ek:'cb-durum-test',fn:function(b){testCekmeceAc(b)}}});return}
    /* C18 C4-1: kit ck-kpi-grup — 4 ana KPI (Konuşma, Eşleşme oranı, Lead, Ziyaretçi puanı; puan yoksa 3) + tek satır ikincil metin.
       Amber ana işaret (ck-kpi--ana) yok: sayfada amber yalnız tek birincil düğmede. Önceki dönem kıyası kpiDegisim'de (C8 sunucusu) */
    var po=puanOrt(j);
    var kpi=[['konusma',T('Konuşma','Conversations'),sayi(t.konusma)],['eslesme_orani',T('Eşleşme oranı','Match rate'),yuzde(t.eslesme_orani)],['lead','Lead',sayi(t.lead)]];
    if(po)kpi.push(['puan',T('Ziyaretçi puanı','Visitor rating'),po.ort+'/5',cogul(po.n,'{n} puan','1 rating','{n} ratings')]);
    R.ist.appendChild(h('dl',{class:'ck-kpi-grup cb-kpi-grup'+(kpi.length===3?' cb-kpi-3':'')},kpi.map(function(x){return h('div',{class:'ck-kpi'},h('dt',{class:'ck-kpi__etiket',text:x[1]}),
      h('dd',{class:'ck-kpi__deger',text:x[2]}),x[3]?h('dd',{class:'cb-kpi-alt',text:x[3]}):null,kpiDegisim(j,x[0]))})));
    R.ist.appendChild(h('p',{class:'ipucu cb-kpi-ikincil'},kpiIkincil(t).reduce(function(a,x,i){if(i)a.push(' · ');a.push(h('span',{text:x}));return a},[])));
    /* C18 C4-4: Cevaplanamayan sorular KPI'ların hemen altında (başlıkta sayı), yanında En çok eşleşen; iki kart üstten hizalı.
       Günlük grafik en altta */
    var ik=h('div',{class:'cb-iki cb-ist-iki'});
    var el=j.eslesmeyen||[];
    /* inceleme 6: sunucu en yeni 20 cevaplanamayan mesajı verir (LIMIT 20) — 20'de toplam bilinmez, rozet "Son 20" der */
    var ek=kart(T('Cevaplanamayan sorular','Unanswered questions'),T('Bunları hazır cevap olarak ekleyip botu güçlendir.','Add these as quick replies to make your bot smarter.'),
      el.length>=ESLESMEYEN_SINIR?f(T('Son {n}','Latest {n}'),{n:sayi(ESLESMEYEN_SINIR)}):el.length?cogul(el.length,'{n} soru','1 question','{n} questions'):null);
    if(!el.length)ek.appendChild(h('p',{class:'ipucu',text:T('Hepsine cevap verildi.','Everything was answered.')}));
    else{var ul=h('ul',{class:'cb-eslesmeyen'});
      el.forEach(function(x){ul.appendChild(h('li',null,h('div',null,h('p',{class:'cb-esl-metin',text:x.metin}),h('span',{class:'ipucu',text:zaman(x.created_at,true)})),
        dugme('btn-cizgi btn-kucuk',T('Cevap olarak ekle','Add as reply'),function(){sekmeSec('cevaplar',false);niyetEkle(String(x.metin||'').trim())},{ik:'arti'})))});
      ek.appendChild(ul)}
    ik.appendChild(ek);
    var nk=kart(T('En çok eşleşen cevaplar','Top matched replies'));
    var nl=j.niyetler||[];
    if(!nl.length)nk.appendChild(h('p',{class:'ipucu',text:T('Henüz eşleşme yok.','No matches yet.')}));
    else{var mx=nl.reduce(function(a,x){return Math.max(a,x.n||0)},1);var ol=h('ol',{class:'cb-top'});
      nl.slice(0,10).forEach(function(x){var c=h('span',{class:'cb-top-cubuk','aria-hidden':'true'});c.style.setProperty('--oran',String((x.n||0)/mx));
        ol.appendChild(h('li',null,h('span',{class:'cb-top-ad',text:x.ad||x.k}),h('span',{class:'cb-top-n',text:sayi(x.n)}),c))});
      nk.appendChild(ol)}
    ik.appendChild(nk);
    R.ist.appendChild(ik);
    var gunluk=j.gunluk||[];
    var top=gunluk.reduce(function(a,x){return a+(x.hazir||0)+(x.ai||0)+(x.geri||0)+(x.kota||0)},0);
    var gk=kart(T('Günlük bot cevapları','Daily bot replies'));
    if(!top)gk.appendChild(h('div',{class:'bos'},h('p',{text:T('Bu aralıkta veri yok. Botun konuşmaya başlayınca burada görünür.','No data in this range yet. It shows up once your bot starts talking.')})));
    else{gk.appendChild(grafik(gunluk));gk.appendChild(grafikTablo(gunluk))}
    R.ist.appendChild(gk);
  }
  /* C18 C4-1: KPI'ların altındaki tek satır: "288 gelen mesaj · 126 hazır, 57 AI cevap · 3 devir" (hazır/AI adları kota çubuğuyla karışmaz).
     Öbekler dizi döner; istCiz her öbeği bölünmez span'a koyar (dar ekranda satır yalnız " · " ayracında kırılır). EN tekil/çoğul (inceleme 7) */
  function kpiIkincil(t){
    return [cogul(t.gelen,'{n} gelen mesaj','1 message','{n} messages'),f(T('{h} hazır, {a} AI cevap','{h} quick, {a} AI replies'),{h:sayi(t.hazir),a:sayi(t.ai)}),
      cogul(t.devir,'{n} devir','1 handoff','{n} handoffs')]}
  /* EN tekil/çoğul (TR tek biçim): cogul(n,'{n} soru','1 question','{n} questions') */
  function cogul(n,tr,en1,en){n=Number(n)||0;return f(EN?(n===1?en1:en):tr,{n:sayi(n)})}
  var ESLESMEYEN_SINIR=20;
  /* C18 C4-1 → C8: önceki dönem kıyası tek noktadan. Sunucu (C8) isteğe bağlı j.onceki.toplam verir: aynı uzunlukta, hemen önceki
     aralık. Alan yoksa (eski worker) ck-kpi__degisim çizilmez, görünüm bugünküyle aynı. Önceki dönemde hiç veri yoksa (yeni bot) kıyas
     yok: "+96" gibi anlamsız artış gösterilmez; oranda önceki dönemde bot cevabı yoksa oran kıyaslanmaz. Ziyaretçi puanı az örnekle
     oynak olduğu için kıyaslanmaz. Yön yalnız renkle verilmez: ok + işaret + metin; oranda fark yüzde puanı.
     İnceleme: oranda iki dönemin ikisinde de bot cevabı olmalı (bu dönem hepsi devirse "%0 ↓" anlamsız); küçük tabanda (önceki < 10)
     ya da 10 katı aşan değişimde yüzde gürültü olur ("+%9.500") → sayı farkı. Metnin başındaki boşluk kopyada/okuyucuda kelimeleri ayırır */
  var KIYAS_TABAN=10;
  function cevapSay(x){return (Number(x.hazir)||0)+(Number(x.ai)||0)+(Number(x.geri)||0)+(Number(x.kota)||0)}
  function kpiDegisim(j,k){
    var o=j&&j.onceki&&j.onceki.toplam,t=(j&&j.toplam)||{};
    if(!o||k==='puan'||o[k]==null||t[k]==null)return null;
    if(!(Number(o.konusma)||Number(o.gelen)||Number(o.lead)))return null;
    var oran=k==='eslesme_orani';
    if(oran&&!(cevapSay(o)&&cevapSay(t)))return null;
    var a=Number(t[k])||0,b=Number(o[k])||0,fark=a-b,g={n:sayi(j.gun)},deger;
    if(!fark)return h('dd',{class:'ck-kpi__degisim',text:f(T('Önceki {n} günle aynı','Same as the previous {n} days'),g)});
    if(oran){var p=Math.round(Math.abs(fark)*1000)/10;deger=f(T('{n} yüzde puan','{n} pts'),{n:p.toLocaleString(LOC)})}
    else if(b>=KIYAS_TABAN&&Math.abs(fark)/b<=10)deger=yuzde(Math.abs(fark)/b);else deger=sayi(Math.abs(fark));
    return h('dd',{class:'ck-kpi__degisim'},h('span',{class:'ck-kpi__yon ck-kpi__yon--'+(fark>0?'artis':'azalis'),text:(fark>0?'↑ +':'↓ −')+deger}),
      ' '+f(T('önceki {n} güne göre','vs previous {n} days'),g))}
  /* ortalama ziyaretçi puanı: worker botIstatistik üst düzeyde puan:{ortalama,puanlanan,dagilim} verir (göç öncesi null); puan yoksa kart çıkmaz */
  function puanOrt(j){var p=j.puan||{},o=p.ortalama,n=Number(p.puanlanan)||0,x=Number(o);
    if(o==null||!(x>0)||!n)return null;x=Math.round(x*10)/10;
    return {ort:x.toLocaleString(LOC,{minimumFractionDigits:1,maximumFractionDigits:1}),n:n}}
  /* C18 C4-3 + Y4: seriler Ç3 nötr eşlemesi — Hazır düz koyu, AI yatay çizgili (x ölçeklenince bozulmaz), Geri dönüş içi boş çerçeve;
     amber, --ok, --warn yok. Sol üstte en yüksek değer; desen ve renkler CSS'te (fc: CanvasText / desen / GrayText) */
  function grafikSeri(){return [['hazir',KAYNAK.hazir],['ai','AI'],['geri',KAYNAK.geri]]}
  function gunDeger(x){return {hazir:x.hazir||0,ai:x.ai||0,geri:(x.geri||0)+(x.kota||0)}}
  function grafik(gunluk){
    var n=gunluk.length,G=Math.max(n*14,280),Y=160,bw=Math.max(2,Math.min(18,G/n*0.7)),adim=G/n;
    var mx=gunluk.reduce(function(a,x){var v=gunDeger(x);return Math.max(a,v.hazir+v.ai+v.geri)},1);
    var s=sv('svg',{viewBox:'0 0 '+G+' '+(Y+4),'class':'cb-grafik',role:'img',preserveAspectRatio:'none'});
    var tt=sv('title',{});var ozet=f(T('{g} günde {h} hazır, {a} AI, {r} geri dönüş cevabı.','{h} quick, {a} AI, {r} fallback replies over {g} days.'),{g:n,
      h:sayi(gunluk.reduce(function(a,x){return a+(x.hazir||0)},0)),a:sayi(gunluk.reduce(function(a,x){return a+(x.ai||0)},0)),r:sayi(gunluk.reduce(function(a,x){return a+(x.geri||0)+(x.kota||0)},0))});
    tt.textContent=ozet;s.appendChild(tt);
    var desen=sv('pattern',{id:'cb-desen-ai',width:4,height:4,patternUnits:'userSpaceOnUse'});
    desen.appendChild(sv('rect',{width:4,height:4,'class':'cb-desen-zemin'}));desen.appendChild(sv('rect',{width:4,height:2,'class':'cb-desen-cizgi'}));
    var defs=sv('defs',{});defs.appendChild(desen);s.appendChild(defs);
    [0.5,1].forEach(function(o){s.appendChild(sv('line',{x1:0,x2:G,y1:Y-Y*o+2,y2:Y-Y*o+2,'class':'cb-g-izgara'}))});
    gunluk.forEach(function(x,i){
      var g=sv('g',{}),v=gunDeger(x);var yy=Y+2,xx=i*adim+(adim-bw)/2;
      var tl=sv('title',{});tl.textContent=gunAd(x.gun)+': '+[KAYNAK.hazir+' '+v.hazir,'AI '+v.ai,KAYNAK.geri+' '+v.geri].join(', ');g.appendChild(tl);
      grafikSeri().forEach(function(p){var d_=v[p[0]];
        if(!d_)return;var hh=d_/mx*Y;yy-=hh;g.appendChild(sv('rect',{x:xx.toFixed(1),y:yy.toFixed(1),width:bw.toFixed(1),height:Math.max(1,hh).toFixed(1),'class':'cb-g-'+p[0]}));
      });
      s.appendChild(g);
    });
    var lej=h('ul',{class:'cb-lejant'},grafikSeri().map(function(x){return h('li',null,h('span',{class:'cb-lej-'+x[0],'aria-hidden':'true'}),x[1])}));
    var ek=h('div',{class:'cb-grafik-eks','aria-hidden':'true'},h('span',{text:gunAd(gunluk[0].gun)}),h('span',{text:gunAd(gunluk[n-1].gun)}));
    var yek=h('div',{class:'cb-grafik-y','aria-hidden':'true'},h('span',{text:sayi(mx)}));
    return h('figure',{class:'cb-grafik-kap'},yek,s,ek,h('figcaption',null,lej,h('span',{class:'sr',text:ozet})));
  }
  /* C18 C4-3: grafiğin verisi klavyeyle ve ekran okuyucuyla tablodan okunur — kapalı <details> "Tablo olarak göster", kit ck-tablo
     (gün · hazır · AI · geri dönüş · toplam), en yeni gün üstte. Dar, sayısal 5 sütun: kart kipine dönmez (data-ck-tablo-izin);
     uzun aralıkta (90 gün) kendi içinde kayar, başlık yapışkan; kaydırma alanı klavyeyle odaklanır */
  function grafikTablo(gunluk){
    var tb=h('tbody');
    gunluk.slice().reverse().forEach(function(x){var v=gunDeger(x);
      tb.appendChild(h('tr',null,h('th',{scope:'row',text:gunAd(x.gun)}),h('td',{class:'ck-sayi',text:sayi(v.hazir)}),h('td',{class:'ck-sayi',text:sayi(v.ai)}),
        h('td',{class:'ck-sayi',text:sayi(v.geri)}),h('td',{class:'ck-sayi',text:sayi(v.hazir+v.ai+v.geri)})))});
    var cid=yid('gt');
    var tab=h('table',{class:'ck-tablo cb-grafik-tablo','data-ck-tablo-izin':''},h('caption',{class:'sr',id:cid,text:T('Günlük bot cevapları, en yeni gün üstte','Daily bot replies, newest day first')}),
      h('thead',null,h('tr',null,[T('Gün','Day'),KAYNAK.hazir,'AI',KAYNAK.geri,T('Toplam','Total')].map(function(c,i){return h('th',{scope:'col',class:i?'ck-sayi':null,text:c})}))),tb);
    return h('details',{class:'cb-grafik-det'},h('summary',null,ikon('asagi'),T('Tablo olarak göster','Show as table')),
      h('div',{class:'ck-tablo-kap cb-grafik-tablo-kap',tabindex:'0',role:'region','aria-labelledby':cid},tab));
  }

  /* =====================================================================
   * TEST ET (telefon önizlemesi)
   * ===================================================================== */
  function testKur(){
    R.test=h('div',{class:'cb-test'});
    var bas=h('div',{class:'cb-test-bas'},h('h2',{id:'cb-test-b',text:T('Test et','Test')}),
      dugme('btn-metin btn-kucuk',T('Sıfırla','Reset'),function(){S.test=[];testCiz();R.testGiris.focus()},{ik:'yenile'}));
    R.testKapat=ikonDugme('kapat',T('Kapat','Close'),function(){if(R.cekmece&&R.cekmece.open)R.cekmece.close()},'cb-test-kapat');
    bas.appendChild(R.testKapat);
    R.test.appendChild(bas);
    R.telBas=h('div',{class:'cb-tel-ust'});
    R.telLog=h('div',{class:'cb-tel-log',role:'log','aria-live':'polite','aria-labelledby':'cb-test-b',tabindex:'0'});
    R.testGiris=h('textarea',{class:'cb-tel-g',rows:'1',maxlength:String(SN.MESAJ),'aria-label':T('Test mesajı','Test message'),placeholder:T('Bir soru yaz…','Type a question…'),enterkeyhint:'send'});
    /* type=button: önizleme gönderi sayfanın birincil eylemi sayılmaz (form [type=submit] adayı değil); tık yine formu gönderir */
    var gon=h('button',{type:'button',class:'cb-tel-gonder','aria-label':T('Gönder','Send')},ikon('gonder'));
    var form=h('form',{class:'cb-tel-yaz'},R.testGiris,gon);
    gon.addEventListener('click',function(){form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{cancelable:true}))});
    form.addEventListener('submit',function(e){e.preventDefault();var v=R.testGiris.value.trim();if(!v||S.testMesgul)return;R.testGiris.value='';testGonder({metin:v},v)});
    R.testGiris.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{cancelable:true}))}});
    var tel=h('div',{class:'cb-telefon'},R.telBas,R.telLog,form);
    R.test.appendChild(tel);
    R.test.appendChild(h('p',{class:'ipucu cb-test-not',text:T('Test mesajları kotandan düşer (Test etiketiyle sayılır). Kaydedilmemiş değişiklikler de denenir.','Test messages count toward your quota (tagged as Test). Unsaved changes are tried too.')}));
    yerlestir();
    if(mqGenis.addEventListener)mqGenis.addEventListener('change',yerlestir);else if(mqGenis.addListener)mqGenis.addListener(yerlestir);
    testCiz();
  }
  function yerlestir(){
    if(!R.test)return;
    if(mqGenis.matches){
      if(R.cekmece&&R.cekmece.open)R.cekmece.close();
      R.testYan.appendChild(R.test);R.testKapat.hidden=true;
    }else cekmeceYerlestir();
  }
  function cekmeceYerlestir(){
    if(!R.cekmece){
      R.cekmece=h('dialog',{class:'cb-cekmece','aria-labelledby':'cb-test-b'});
      R.cekmece.addEventListener('click',function(e){if(e.target===R.cekmece)R.cekmece.close()});
      /* C7: Gelen/İstatistik'te ≥1024 açılan çekmece kapanınca önizleme yan sütuna döner; odak açan düğmeye (görünmüyorsa Test et) */
      R.cekmece.addEventListener('close',function(){var x=R.testDonus;R.testDonus=null;
        if(mqGenis.matches&&R.test){R.testYan.appendChild(R.test);R.testKapat.hidden=true}
        if(x&&gorunur(x))x.focus();else if(R.testAc&&R.testAc.isConnected)R.testAc.focus()});
      d.body.appendChild(R.cekmece);
    }
    R.cekmece.appendChild(R.test);R.testKapat.hidden=false;
  }
  /* C7: boş durumlardaki "Test et" de buradan açar. Yan sütun görünmüyorsa (Gelen, İstatistik) geniş ekranda da çekmece açılır */
  function testCekmeceAc(tetik){
    if(mqGenis.matches&&gorunur(R.testYan)){R.testGiris.focus();return}
    cekmeceYerlestir();R.testDonus=tetik&&tetik.nodeType===1?tetik:null;
    if(!R.cekmece.open){try{R.cekmece.showModal()}catch(e){R.cekmece.setAttribute('open','')}}
    setTimeout(function(){R.testGiris.focus()},30);
  }
  function telBasCiz(){
    bosalt(R.telBas);
    var g=(S.tas.web&&S.tas.web.gorunum)||{},renk=RENK_RE.test(g.renk||'')?g.renk:'#4f46e5';
    /* C17 B-6/1: renk tüm önizleme telefonuna (başlık + menü hapları + ziyaretçi balonu); widget'ta da hap çerçevesi bot rengi */
    var tel=R.telBas.parentNode||R.telBas;tel.style.setProperty('--cb-renk',renk);tel.style.setProperty('--cb-renk-yazi',renkYazi(renk));
    R.telBas.appendChild(h('span',{class:'cb-tel-avatar','aria-hidden':'true'},ikon('sohbet')));
    R.telBas.appendChild(h('span',{class:'cb-tel-ad',text:(g.baslik||'').trim()||botAdi(S.tas)}));
    if(S.testDevir)R.telBas.appendChild(h('span',{class:'cb-tel-devir',text:T('Ekibe aktarıldı','Passed to our team')}));
  }
  function testKarsilamaYenile(){if(R.telLog&&!S.test.length&&!S.testMesgul)testCiz();else if(R.telBas)telBasCiz()}
  function testCiz(){
    if(!R.telLog)return;
    telBasCiz();
    bosalt(R.telLog);
    var kars={rol:'bot',metin:(S.tas.karsilama||'').trim()||metinVars(S.tas,'karsilama'),butonlar:S.tas.menu||[],kaynak:'karsilama',yerel:true};
    var l=[kars].concat(S.test);
    l.forEach(function(m,i){R.telLog.appendChild(testBalon(m,i===l.length-1))});
    if(S.testMesgul)R.telLog.appendChild(h('div',{class:'cb-yaziyor',role:'status'},h('span',{'aria-hidden':'true'}),h('span',{'aria-hidden':'true'}),h('span',{'aria-hidden':'true'}),sr(T('Bot yazıyor…','Bot is typing…'))));
    R.telLog.scrollTop=R.telLog.scrollHeight;
  }
  function testBalon(m,son){
    if(m.rol==='sistem')return h('p',{class:'cb-tel-sistem',text:m.metin});
    var bot=m.rol==='bot';
    var kap=h('div',{class:'cb-tel-m '+(bot?'cb-tel-bot':'cb-tel-kul')});
    kap.appendChild(h('p',{class:'cb-balon '+(bot?'cb-balon-bot':'cb-balon-kul')},bot?null:sr(T('Sen: ','You: ')),bot?sr(T('Bot: ','Bot: ')):null,m.metin));
    if(bot&&!m.yerel){
      var meta=h('span',{class:'cb-mesaj-meta'});
      if(m.kaynak&&KAYNAK[m.kaynak])meta.appendChild(kaynakRozet(m.kaynak));
      if(m.eslesme)meta.appendChild(h('span',{class:'cb-eslesme',text:eslesmeMetni(m.eslesme.ad||m.eslesme.k,m.eslesme.puan)}));
      if(m.aiHata)meta.appendChild(h('span',{class:'cb-mesaj-hata',text:T('AI hata verdi','AI error')}));
      kap.appendChild(meta);
    }
    if(bot&&m.butonlar&&m.butonlar.length){
      var r=h('div',{class:'cb-tel-butonlar'});
      /* Faz 5 C-2: eski mesajın düğmeleri kapalı; nedeni okunur (sr) ve fareyle görünür (title) */
      var eskiN=son?null:h('span',{class:'sr',id:yid('tbn'),text:T('Yalnız son mesajın düğmeleri çalışır.','Only the latest message’s buttons work.')});
      m.butonlar.forEach(function(b){
        var url=b.hedef&&b.hedef.indexOf('url:')===0;
        if(url){r.appendChild(h('a',{class:'cb-tel-b',href:b.hedef.slice(4),target:'_blank',rel:'noopener noreferrer',text:b.etiket||b.hedef.slice(4)}));return}
        var x=h('button',{type:'button',class:'cb-tel-b',text:b.etiket||'…'});
        if(!son){x.setAttribute('aria-disabled','true');dby(x,eskiN.id,true);x.setAttribute('data-ipucu',eskiN.textContent)}
        x.addEventListener('click',function(){if(S.testMesgul||x.getAttribute('aria-disabled')==='true')return;testGonder({buton:b.hedef},b.etiket||b.hedef)});
        r.appendChild(x);
      });
      if(eskiN)r.appendChild(eskiN);
      kap.appendChild(r);
    }
    return kap;
  }
  function testGonder(girdi,gosterim){
    if(!S.bot)return;
    S.test.push({rol:'kullanici',metin:gosterim});
    S.testMesgul=true;testCiz();
    var gecmis=S.test.slice(0,-1).filter(function(m){return m.rol!=='sistem'}).slice(-10).map(function(m){return {rol:m.rol==='bot'?'bot':'kullanici',metin:String(m.metin||'').slice(0,SN.MESAJ)}});
    var govde=Object.assign({gecmis:gecmis},girdi);
    var fk=farklar();if(Object.keys(fk).length)govde.taslak=fk;
    istek('/gen/bot/'+S.bot.id+'/test','POST',govde).then(function(j){
      S.testMesgul=false;
      if(!j.ok){
        var m=hataMetni(j);
        if(j.error==='invalid'){m=f(T('Taslakta düzeltilmesi gereken bir alan var: {a}.','A draft field needs fixing: {a}.'),{a:alanAdi(j.alan||'')});hatalariIsle([{alan:j.alan||'',neden:j.neden||'bos'}],false)}
        if(!m)m=j._s===0?T('Sunucuya ulaşılamadı.','Couldn\'t reach the server.'):(j.error?f(T('Test şu an çalışmadı. (Kod: {k})','Test failed. (Code: {k})'),{k:j.error}):kodlu(T('Test şu an çalışmadı.','Test failed.'),j._s));
        S.test.push({rol:'sistem',metin:m});testCiz();
        if(j._s===401||(j._s===403&&j.error==='origin'))api.genelHata(j);
        return;
      }
      if(j.kota){S.kota=j.kota;kotaCiz()}
      (j.cevaplar||[]).forEach(function(c,i){S.test.push({rol:'bot',metin:c.metin,butonlar:c.butonlar||[],kaynak:c.kaynak,eslesme:i===0&&j.eslesme?j.eslesme:null,aiHata:i===0&&j.ai_hata})});
      if(j.devir){S.testDevir=true;S.test.push({rol:'sistem',metin:T('Ekibe aktarıldı (testte konuşma durumu tutulmaz).','Passed to the team (the test keeps no conversation state).')})}
      if(j.lead_iste)S.test.push({rol:'sistem',metin:j.lead_mod==='ekip'?T('Sitede burada e-posta formu açılır (ekip ile görüşme).','On your site, an email form opens here (talk to the team).'):T('Burada ziyaretçiye iletişim formu açılır (testte kaydedilmez).','A contact form opens here for the visitor (not saved in tests).')});
      if(S.test.length>60)S.test=S.test.slice(-60);
      testCiz();
    });
  }

  /* =====================================================================
   * ÖRNEK MOD (api.ORNEK): istek atılmaz, yerel örnek veri
   * ===================================================================== */
  var OD=null;
  function ornekVeri(){
    if(OD)return OD;
    var dl=EN?'en':'tr';
    var niyet=function(k,ad,o,a,c,b){return {k:k,ad:ad,ornekler:o,anahtarlar:a,cevap:c,butonlar:b||[],aktif:true}};
    var bot={id:1,ad:T('Mağaza asistanı','Store assistant'),mod:'karma',aktif:true,dil:dl,surum:3,created_at:'2026-11-20 09:00:00',updated_at:'2026-11-27 08:30:00',
      karsilama:'',geri_donus:'',devir_mesaji:'',bulunamazsa:'ikisi',bildirim_eposta:'',
      menu:[{etiket:T('Fiyatlar','Pricing'),hedef:'n:fiyat'},{etiket:T('Kargo','Shipping'),hedef:'n:kargo'},{etiket:T('İletişim','Contact'),hedef:'n:iletisim'}],
      niyetler:[
        niyet('fiyat',T('Fiyatlar','Pricing'),[T('fiyatlarınız ne kadar','how much does it cost'),T('fiyat listesi','price list')],[T('fiyat','price'),T('ücret','cost')],
          T('Fiyatlarımız 299 TL\'den başlar. Tüm paketler için fiyat sayfamıza bakabilirsiniz.','Our prices start at $9. See all plans on our pricing page.'),[{etiket:T('Fiyat sayfası','Pricing page'),hedef:'url:https://ornek.com/fiyatlar'}]),
        niyet('kargo',T('Kargo','Shipping'),[T('kargom ne zaman gelir','when will my order arrive'),T('kargo ücreti','shipping cost')],[T('kargo','shipping'),T('teslimat','delivery')],
          T('Siparişler 1-3 iş gününde teslim edilir. 500 TL üzeri kargo ücretsiz.','Orders arrive in 1-3 business days. Free shipping over $50.'),[{etiket:T('İade','Returns'),hedef:'n:iade'}]),
        niyet('iletisim',T('İletişim','Contact'),[T('size nasıl ulaşırım','how can I reach you')],[T('telefon','phone'),'e-posta'],
          T('Bize hafta içi 09.00-18.00 arasında 0212 000 00 00\'dan ulaşabilirsiniz.','Reach us on weekdays 9am-6pm at +1 555 000 0000.'),[{etiket:T('Bir insanla görüş','Talk to a human'),hedef:'insan'}]),
        niyet('iade',T('İade ve değişim','Returns'),[T('iade etmek istiyorum','I want to return an item')],[T('iade','return'),T('değişim','exchange')],
          T('Ürünü teslimden sonraki 14 gün içinde iade edebilirsiniz.','You can return items within 14 days of delivery.'),[])],
      ai:{persona:T('Güler yüzlü, kısa ve net cevap veren bir mağaza asistanı.','A friendly store assistant who gives short, clear answers.'),ton:60,
        bilgi:T('Kargo 1-3 iş gününde teslim edilir. 500 TL üzeri kargo ücretsizdir. İade süresi 14 gündür.','Orders ship in 1-3 business days. Free shipping over $50. Returns within 14 days.')},
      web:{aktif:true,anahtar:'wk_ORNEKornekORNEKornek1234',alanlar:['ornek.com','*.ornek.com'],gorunum:{renk:'#4f46e5',konum:'sag',baslik:T('Bize yazın','Chat with us')}},
      ig:{aktif:false,durum:'yakinda',hesap:null,baska_bot:null},ozet:{okunmamis:2,yeni_lead:1,bekleyen:2}};
    var simdi=new Date(),tarih=function(dk){return new Date(simdi.getTime()-dk*60000).toISOString().slice(0,19).replace('T',' ')};
    /* 0034 alanları: durum, son_rol, bekleyen (sunucudaki BEKLEYEN_SQL ile aynı kural), ig_pencere(_bitis) yalnız Instagram'da */
    /* 0035: puan (ziyaretçinin 1–5 değerlendirmesi; puanlanmamışsa yok/null) */
    var igBitis=function(dk){return new Date(simdi.getTime()-dk*60000+864e5).toISOString()};
    var kon=[
      {id:31,kanal:'web',ad:'Ayşe Y.',dil:dl,devir:false,okunmadi:2,mesaj_sayisi:6,son_mesaj:T('Toptan alımlarda özel fiyat veriyoruz; bilgilerinizi bırakırsanız ekibimiz dönsün.','We offer special pricing for bulk orders; leave your details and our team will get back to you.'),son_ziyaretci:T('toptan alımda indirim var mı','do you offer bulk discounts'),created_at:tarih(95),updated_at:tarih(10),lead:true,
        durum:'acik',son_rol:'kullanici',bekleyen:true,ig_pencere:null,ig_pencere_bitis:null},
      {id:30,kanal:'ig',ad:null,dil:dl,devir:true,okunmadi:0,mesaj_sayisi:4,son_mesaj:METIN[dl].devir.slice(0,120),son_ziyaretci:T('Bir insanla görüşebilir miyim?','Can I talk to a human?'),created_at:tarih(400),updated_at:tarih(380),lead:false,
        durum:'acik',son_rol:'bot',bekleyen:true,ig_pencere:true,ig_pencere_bitis:igBitis(400)},
      {id:29,kanal:'web',ad:null,dil:dl,devir:false,okunmadi:0,mesaj_sayisi:2,son_mesaj:T('Siparişler 1-3 iş gününde teslim edilir.','Orders arrive in 1-3 business days.'),son_ziyaretci:T('teslimat süresi','delivery time'),created_at:tarih(1500),updated_at:tarih(1499),lead:false,
        durum:'acik',son_rol:'bot',bekleyen:false,ig_pencere:null,ig_pencere_bitis:null,puan:5},
      {id:28,kanal:'ig',ad:'@deniz.studio',dil:dl,devir:true,okunmadi:0,mesaj_sayisi:3,son_mesaj:T('Siparişiniz yarın kargoda, takip numarasını DM ile ilettik.','Your order ships tomorrow; we sent the tracking number by DM.'),son_ziyaretci:T('Siparişim hâlâ hazırlanıyor mu?','Is my order still being prepared?'),created_at:tarih(2900),updated_at:tarih(2860),lead:false,
        durum:'cozuldu',son_rol:'insan',bekleyen:false,ig_pencere:false,ig_pencere_bitis:igBitis(2900),puan:4}];
    var mes={
      31:[{id:1,rol:'kullanici',metin:T('kargom ne zaman gelir','when will my order arrive'),kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(95)},
        {id:2,rol:'bot',metin:bot.niyetler[1].cevap,kaynak:'hazir',niyet:'kargo',puan:0.82,butonlar:bot.niyetler[1].butonlar,hata:null,created_at:tarih(95)},
        {id:3,rol:'kullanici',metin:T('toptan alımda indirim var mı','do you offer bulk discounts'),kaynak:'eslesmedi',niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(20)},
        {id:4,rol:'bot',metin:T('Toptan alımlarda özel fiyat veriyoruz; bilgilerinizi bırakırsanız ekibimiz dönsün.','We offer special pricing for bulk orders; leave your details and our team will get back to you.'),kaynak:'ai',niyet:null,puan:null,butonlar:[{etiket:METIN[dl].btn_lead,hedef:'lead'}],hata:null,created_at:tarih(20)},
        {id:5,rol:'sistem',metin:'lead_alindi',kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(12)},
        {id:11,rol:'kullanici',metin:T('Ne zaman dönüş yaparsınız?','When will you get back to me?'),kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(10)}],
      30:[{id:6,rol:'kullanici',metin:T('Bir insanla görüşebilir miyim?','Can I talk to a human?'),kaynak:'eslesmedi',niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(400)},
        {id:7,rol:'bot',metin:METIN[dl].devir,kaynak:'devir',niyet:null,puan:null,butonlar:[],hata:T('24 saat penceresi kapandı','24-hour window closed'),created_at:tarih(399)},
        {id:8,rol:'sistem',metin:'devir_acildi',kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(399)}],
      29:[{id:9,rol:'kullanici',metin:T('teslimat süresi','delivery time'),kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(1500)},
        {id:10,rol:'bot',metin:bot.niyetler[1].cevap,kaynak:'hazir',niyet:'kargo',puan:0.6,butonlar:[],hata:null,created_at:tarih(1499)}],
      28:[{id:12,rol:'kullanici',metin:T('Siparişim hâlâ hazırlanıyor mu?','Is my order still being prepared?'),kaynak:'eslesmedi',niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(2900)},
        {id:13,rol:'sistem',metin:'devir_acildi',kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(2870)},
        {id:14,rol:'insan',metin:T('Siparişiniz yarın kargoda, takip numarasını DM ile ilettik.','Your order ships tomorrow; we sent the tracking number by DM.'),kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:tarih(2860)}]};
    var leadler=[
      {id:11,kanal:'web',ad:'Ayşe Y.',eposta:'ayse@ornek.com',telefon:'',notu:T('Toptan fiyat istiyorum.','I\'d like bulk pricing.'),durum:'yeni',konusma_id:31,created_at:tarih(12)},
      {id:10,kanal:'web',ad:'Mert K.',eposta:'',telefon:'+90 555 000 00 00',notu:'',durum:'islendi',konusma_id:null,created_at:tarih(3000)}];
    var kota={plan:'demo',ai:{limit:30,used:12,kalan:18},hazir:{limit:300,used:87,kalan:213},bot:{limit:1,used:1},test:{used:4},
      reset_at:new Date(simdi.getFullYear(),simdi.getMonth()+1,1).toISOString(),uyari:null,deneme_bitti:false};
    var bos=/[?&]sihirbaz\b/.test(location.search);
    OD={botlar:bos?[]:[bot],kota:kota,kon:kon,mes:mes,leadler:leadler,sonId:1,sonMid:14};
    if(bos)kota.bot.used=0;
    return OD;
  }
  /* bekleyen = sunucudaki BEKLEYEN_SQL; özet sayacı listeyle tutarlı kalır */
  function ornekBekleyen(od,k){k.bekleyen=k.durum==='acik'&&(k.son_rol==='kullanici'||(!!k.devir&&k.son_rol!=='insan'));
    if(od.botlar[0])od.botlar[0].ozet.bekleyen=od.kon.filter(function(x){return x.bekleyen}).length}
  function ornekIst(gun){
    var g=[],t0=Date.now();
    for(var i=gun-1;i>=0;i--){var x=new Date(t0-i*864e5),s=(i*7919)%13;
      g.push({gun:x.toISOString().slice(0,10),gelen:4+s,hazir:2+(s%6),ai:1+(s%3),geri:s%4===0?2:s%2,lead:s%5===0?1:0})}
    var top=function(k){return g.reduce(function(a,x){return a+x[k]},0)};
    var h_=top('hazir'),a=top('ai'),r=top('geri');
    /* C8: sunucunun önceki dönem nesnesi (aynı anahtarlar) — örnekte biraz daha az konuşma, aynı lead, daha düşük eşleşme */
    var onceki={toplam:{konusma:Math.round(top('gelen')/3*0.8),gelen:Math.round(top('gelen')*0.8),hazir:Math.round(h_*0.7),ai:a,geri:r*2,kota:0,devir:1,lead:top('lead'),
      eslesme_orani:Math.round((Math.round(h_*0.7)+a)/(Math.round(h_*0.7)+a+r*2)*1000)/1000},puan:{ortalama:4,puanlanan:3,dagilim:{1:0,2:0,3:1,4:1,5:1}}};
    /* sunucu gibi: 90 günde önceki dönem saklama süresinin (90 gün) dışında kalır, onceki gelmez */
    return {ok:true,gun:gun,gunluk:g,onceki:gun<90?onceki:undefined,toplam:{konusma:Math.round(top('gelen')/3),gelen:top('gelen'),hazir:h_,ai:a,geri:r,kota:0,devir:Math.max(1,Math.round(gun/10)),lead:top('lead'),
      eslesme_orani:Math.round((h_+a)/(h_+a+r)*1000)/1000},puan:{ortalama:4.5,puanlanan:2,dagilim:{1:0,2:0,3:0,4:1,5:1}},
      niyetler:[{k:'kargo',ad:T('Kargo','Shipping'),n:Math.round(h_*0.45)},{k:'fiyat',ad:T('Fiyatlar','Pricing'),n:Math.round(h_*0.3)},{k:'iade',ad:T('İade ve değişim','Returns'),n:Math.round(h_*0.15)},{k:'iletisim',ad:T('İletişim','Contact'),n:Math.round(h_*0.1)}],
      eslesmeyen:[{metin:T('toptan alımda indirim var mı','do you offer bulk discounts'),created_at:new Date(t0-20*60000).toISOString().slice(0,19).replace('T',' ')},
        {metin:T('kapıda ödeme yapabilir miyim','can I pay on delivery'),created_at:new Date(t0-26*3600000).toISOString().slice(0,19).replace('T',' ')}],kota:ornekVeri().kota};
  }
  function ornekIstek(yol,yontem,govde){
    var od=ornekVeri();
    var cevap=function(o){return new Promise(function(r){setTimeout(function(){r(Object.assign({_s:o.ok===false?(o._s||400):200},o))},220)})};
    var m,q=yol.split('?')[1]||'',par={};q.split('&').forEach(function(x){if(x){var p=x.split('=');par[p[0]]=decodeURIComponent(p[1]||'')}});
    yol=yol.split('?')[0];
    var bot=function(id){return od.botlar.filter(function(b){return b.id===Number(id)})[0]};
    var suz=function(k){var fl=par.filtre;return (!par.kanal||k.kanal===par.kanal)&&(fl!=='devir'||k.devir)&&((fl!=='okunmamis'&&fl!=='okunmadi')||k.okunmadi)&&
      ((fl!=='bekleyen'&&par.bekleyen!=='1')||k.bekleyen)&&(fl!=='cozuldu'||k.durum==='cozuldu')};
    /* örnekte tüm konuşmalar ilk bota ait: GET /gen/bot/konusmalar aynı süzgeç + bot etiketi + bot başına özet */
    if(yol==='/gen/bot/konusmalar'&&yontem==='GET'){var b0=od.botlar[0],bos=!b0||(par.bot&&Number(par.bot)!==b0.id);
      var bk=od.kon.filter(function(k){return k.bekleyen}).length,ok=od.kon.reduce(function(t,k){return t+(k.okunmadi||0)},0),site=b0&&b0.web.alanlar[0]||null;
      return cevap({ok:true,konusmalar:bos?[]:od.kon.filter(suz).map(function(k){var x=kopyala(k);x.bot_id=b0.id;x.bot_ad=b0.ad;x.bot_site=site;return x}),devam:false,
        ozet:{bekleyen:bk,okunmamis:ok,botlar:od.botlar.map(function(b){var i=b===b0;return {bot_id:b.id,ad:b.ad,site:b.web.alanlar[0]||null,bekleyen:i?bk:0,okunmamis:i?ok:0,plan_disi:false}})}})}
    if(yol==='/gen/bot'&&yontem==='GET')return cevap({ok:true,botlar:od.botlar.map(function(b){var x=kopyala(b);x.niyet_sayisi=b.niyetler.length;x.niyetler=[];x.ai.bilgi='';return x}),kota:od.kota,ig_acik:false});
    if(yol==='/gen/bot'&&yontem==='POST'){
      if(od.kota.bot.used>=od.kota.bot.limit)return cevap({ok:false,_s:403,error:'bot_limit',limit:od.kota.bot.limit});
      var yeni=kopyala(ornekVeriBot());yeni.id=++od.sonId;yeni.ad=govde.ad;yeni.mod=govde.mod;yeni.surum=1;yeni.ozet={okunmamis:0,yeni_lead:0,bekleyen:0};
      if(govde.sablon==='bos'){yeni.niyetler=[];yeni.menu=[]}
      od.botlar.push(yeni);od.kota.bot.used++;return cevap({ok:true,bot:kopyala(yeni),kota:od.kota});
    }
    if((m=/^\/gen\/bot\/(\d+)$/.exec(yol))){var b=bot(m[1]);if(!b)return cevap({ok:false,_s:404,error:'bulunamadi'});
      if(yontem==='GET')return cevap({ok:true,bot:kopyala(b),kota:od.kota});
      if(govde.surum!==b.surum)return cevap({ok:false,_s:409,error:'cakisma',surum:b.surum});
      UST.forEach(function(k){if(k in govde){if(k==='web')Object.assign(b.web,govde.web);else b[k]=kopyala(govde[k])}});
      b.surum++;b.updated_at=new Date().toISOString().slice(0,19).replace('T',' ');return cevap({ok:true,bot:kopyala(b)})}
    if((m=/^\/gen\/bot\/(\d+)\/(sil|anahtar|test|kanal\/ig|konusmalar|leadler|istatistik)$/.exec(yol))){
      var bb=bot(m[1]);if(!bb)return cevap({ok:false,_s:404,error:'bulunamadi'});
      if(m[2]==='sil'){od.botlar=od.botlar.filter(function(x){return x!==bb});od.kota.bot.used--;return cevap({ok:true})}
      if(m[2]==='anahtar'){bb.web.anahtar='wk_'+Math.random().toString(36).slice(2,14).padEnd(12,'x')+'ORNEKornek12';bb.web.anahtar=bb.web.anahtar.slice(0,27);return cevap({ok:true,anahtar:bb.web.anahtar})}
      if(m[2]==='test'){od.kota.test.used++;return cevap({ok:true,cevaplar:[{metin:T('ÖRNEK cevap','SAMPLE reply'),butonlar:[],kaynak:'hazir'}],devir:govde.buton==='insan',lead_iste:govde.buton==='lead',
        eslesme:{k:'kargo',ad:T('Kargo','Shipping'),puan:0.6},kota:od.kota})}
      if(m[2]==='kanal/ig')return cevap({ok:false,_s:503,error:'ig_kapali'});
      if(m[2]==='konusmalar')return cevap({ok:true,konusmalar:kopyala(od.kon.filter(suz)),devam:false,ozet:{bekleyen:od.kon.filter(function(k){return k.bekleyen}).length}});
      if(m[2]==='leadler'){var ll=od.leadler.filter(function(x){return !par.durum||x.durum===par.durum});return cevap({ok:true,leadler:kopyala(ll),toplam:ll.length,devam:false})}
      if(m[2]==='istatistik')return cevap(ornekIst(Number(par.gun)||30));
    }
    if((m=/^\/gen\/bot\/(\d+)\/konusma\/(\d+)(\/devir|\/sil|\/cevap|\/durum)?$/.exec(yol))){
      var k=od.kon.filter(function(x){return x.id===Number(m[2])})[0];if(!k)return cevap({ok:false,_s:404,error:'bulunamadi'});
      var sqlZ=function(){return new Date().toISOString().slice(0,19).replace('T',' ')};
      var ekle=function(x){var l=od.mes[k.id]=od.mes[k.id]||[];x.id=++od.sonMid;l.push(Object.assign({kaynak:null,niyet:null,puan:null,butonlar:[],hata:null,created_at:sqlZ()},x));return l[l.length-1]};
      if(!m[3]){var okun=k.okunmadi;k.okunmadi=0;if(od.botlar[0])od.botlar[0].ozet.okunmamis=Math.max(0,od.botlar[0].ozet.okunmamis-okun);
        return cevap({ok:true,konusma:kopyala(k),mesajlar:kopyala(od.mes[k.id]||[]),lead:kopyala(od.leadler.filter(function(x){return x.konusma_id===k.id})[0]||null)})}
      if(m[3]==='/devir'){var dv=!!govde.devir;if(dv!==k.devir){k.devir=dv;ekle({rol:'sistem',metin:dv?'devir_acildi':'devir_kapandi'});k.updated_at=sqlZ()}
        ornekBekleyen(od,k);return cevap({ok:true,konusma:kopyala(k)})}
      if(m[3]==='/cevap'){var mt=typeof govde.metin==='string'?govde.metin.trim():'';
        if(!mt)return cevap({ok:false,_s:400,error:'invalid',alan:'metin',neden:'bos'});
        if(mt.length>SN.CEVAP)return cevap({ok:false,_s:400,error:'invalid',alan:'metin',neden:'uzun'});
        if(k.kanal==='ig'&&k.ig_pencere===false)return cevap({ok:false,_s:409,error:'ig_pencere'});
        if(!k.devir)ekle({rol:'sistem',metin:'devralindi'});
        var yeniM=ekle({rol:'insan',metin:mt});
        k.devir=true;k.son_rol='insan';k.durum='acik';k.okunmadi=0;k.mesaj_sayisi++;k.son_mesaj=mt.slice(0,120);k.updated_at=yeniM.created_at;
        ornekBekleyen(od,k);return cevap({ok:true,mesaj:kopyala(yeniM),konusma:kopyala(k)})}
      if(m[3]==='/durum'){var dVar=govde.durum!=null,oVar=govde.okundu!=null;
        if(!dVar&&!oVar)return cevap({ok:false,_s:400,error:'invalid',alan:'durum',neden:'bos'});
        if(dVar&&govde.durum!=='acik'&&govde.durum!=='cozuldu')return cevap({ok:false,_s:400,error:'invalid',alan:'durum'});
        if(oVar&&typeof govde.okundu!=='boolean')return cevap({ok:false,_s:400,error:'invalid',alan:'okundu'});
        if(dVar)k.durum=govde.durum;
        if(oVar){var ok0=k.okunmadi;k.okunmadi=govde.okundu?0:Math.max(1,k.okunmadi);if(od.botlar[0])od.botlar[0].ozet.okunmamis=Math.max(0,od.botlar[0].ozet.okunmamis+k.okunmadi-ok0)}
        ornekBekleyen(od,k);return cevap({ok:true,konusma:kopyala(k)})}
      od.kon=od.kon.filter(function(x){return x!==k});return cevap({ok:true});
    }
    if((m=/^\/gen\/bot\/(\d+)\/lead\/(\d+)(\/sil)?$/.exec(yol))){
      var ld=od.leadler.filter(function(x){return x.id===Number(m[2])})[0];if(!ld)return cevap({ok:false,_s:404,error:'bulunamadi'});
      if(m[3]){od.leadler=od.leadler.filter(function(x){return x!==ld});return cevap({ok:true})}
      ld.durum=govde.durum;return cevap({ok:true,lead:kopyala(ld)});
    }
    return cevap({ok:false,_s:404,error:'not_found'});
  }
  function ornekVeriBot(){var od=ornekVeri();if(od.botlar[0])return od.botlar[0];
    /* sihirbaz örneği: şablon botu */
    var b={id:0,ad:'',mod:'karma',aktif:true,dil:EN?'en':'tr',surum:1,created_at:'2026-11-27 10:00:00',updated_at:'2026-11-27 10:00:00',karsilama:'',geri_donus:'',devir_mesaji:'',bulunamazsa:'ikisi',bildirim_eposta:'',
      menu:[{etiket:T('Fiyatlar','Pricing'),hedef:'n:fiyat'},{etiket:T('Çalışma saatleri','Opening hours'),hedef:'n:saat'},{etiket:T('İletişim','Contact'),hedef:'n:iletisim'},{etiket:T('İade ve kargo','Returns & shipping'),hedef:'n:iade'}],
      niyetler:['fiyat','saat','iletisim','iade'].map(function(k,i){return {k:k,ad:[T('Fiyatlar','Pricing'),T('Çalışma saatleri','Opening hours'),T('İletişim','Contact'),T('İade ve kargo','Returns & shipping')][i],
        ornekler:[k],anahtarlar:[k],cevap:T('[buraya yaz]','[write here]'),butonlar:[],aktif:true}}),
      ai:{persona:'',ton:50,bilgi:''},web:{aktif:false,anahtar:'wk_ORNEKornekORNEKornek5678',alanlar:[],gorunum:{renk:'#4f46e5',konum:'sag',baslik:''}},
      ig:{aktif:false,durum:'yakinda',hesap:null,baska_bot:null},ozet:{okunmamis:0,yeni_lead:0,bekleyen:0}};
    return b;
  }
};
})();
