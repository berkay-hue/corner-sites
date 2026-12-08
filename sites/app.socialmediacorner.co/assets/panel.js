/* A11-2 panel ortak davranış (Faz 9: <body>'nin ilk çocuğu, ayrıştırıcıyı bekleten <script src>; theme.js yalnız DOMContentLoaded yedeği.
   Her sayfada bir kez çalışır, tekrar çalışması zararsızdır). Çerez bandı body açılır açılmaz kurulur (ilk karede, stili boot.css'te);
   logo, bant, hamburger ve alt bilgi düğmesi DOMContentLoaded'da. window.ckYukle: tembel modül yükleyici; html.pn-hazir + performance.mark('panel-hazir').
   - panel.css yoksa ekler (video sayfaları), favicon = /assets/favicon.svg
   - eski logo kaldıysa yeni logoya çevirir; Corner Group bandı yoksa footer'a ekler; hamburger yoksa ekler
   - hamburger: ≥1280 ray daralt/genişlet (smc-ray), ≤1279 perdeli çekmece; araç sayfalarında <768 nav.araclar aç/kapa */
(function(){
  'use strict';
  if(window.__smcPanel)return;
  window.__smcPanel=1;
  var d=document,r=d.documentElement;
  var EN=/^en/i.test(r.getAttribute('lang')||'');
  var T=EN?{
    menu:'Menu',ac:'Open menu',kapat:'Close menu',daralt:'Collapse sidebar',genislet:'Expand sidebar',
    cg:'Corner Group companies',telif:'© 2026 Social Media Corner — a Corner Group company',urun:'Studio',ev:'home'
  }:{
    menu:'Menü',ac:'Menüyü aç',kapat:'Menüyü kapat',daralt:'Kenar çubuğunu daralt',genislet:'Kenar çubuğunu genişlet',
    cg:'Corner Group şirketleri',telif:'© 2026 Social Media Corner — bir Corner Group şirketi',urun:'Stüdyo',ev:'ana sayfa'
  };
  var CG=[
    ['cg-cg','https://cornergroup.co/','Corner Group','B2B büyüme ekosistemi','B2B growth ecosystem'],
    ['cg-saas','https://saascorner.co/','SAAS Corner','B2B müşteri bulma','B2B lead generation'],
    ['cg-sales','https://salescorner.co/','Sales Corner','Satış operasyonu ve outbound','Sales operations and outbound'],
    ['cg-crm','https://crmcorner.co/','CRM Corner','CRM ve süreç otomasyonu','CRM and process automation'],
    ['cg-brand','https://brandcorner.co/','Brand Corner','Influencer pazarlama platformu','Influencer marketing platform']
  ];
  var SVGNS='http://www.w3.org/2000/svg';

  function el(ad,sinif,metin){var e=d.createElement(ad);if(sinif)e.className=sinif;if(metin!=null)e.textContent=metin;return e}

  /* panel.css: statik bağlantı yoksa ekle; DOM bitince head'in sonuna taşı ki studyo.css'ten sonra gelsin */
  var cssLink=d.querySelector('link[rel="stylesheet"][href^="/assets/panel.css"]'),cssEklendi=false;
  if(!cssLink&&d.head){cssLink=el('link');cssLink.rel='stylesheet';cssLink.href='/assets/panel.css?v=f15';d.head.appendChild(cssLink);cssEklendi=true}

  function favicon(){
    if(d.querySelector('link[rel~="icon"][href="/assets/favicon.svg"]'))return;
    var ic=d.querySelector('link[rel~="icon"]');
    if(!ic){ic=el('link');ic.rel='icon';d.head.appendChild(ic)}
    if(ic.getAttribute('href')!=='/assets/favicon.svg'){ic.setAttribute('href','/assets/favicon.svg');ic.setAttribute('type','image/svg+xml')}
  }

  function lgYap(ters){
    var s=el('span','lg'+(ters?' lg-ters':''));
    [['lg-acik','/assets/logo.svg',109,36],['lg-koyu','/assets/logo-dark.svg',109,36],['lg-isaret','/assets/mark.svg',32,32]].forEach(function(x,i){
      var im=el('img',x[0]);im.src=x[1];im.alt='';im.width=x[2];im.height=x[3];im.decoding='async';
      if(i)im.hidden=true; /* panel.css gelmeden yalnız açık logo görünsün */
      s.appendChild(im);
    });
    /* [hidden] başka dosyalarda !important; panel.css yüklenince gizlemeyi kaldır, gerisini CSS seçer */
    function goster(){var l=s.querySelectorAll('img[hidden]');for(var j=0;j<l.length;j++)l[j].hidden=false}
    if(!cssEklendi||cssLink.sheet)goster();else{cssLink.addEventListener('load',goster);cssLink.addEventListener('error',goster)}
    return s;
  }
  function logo(){
    var a=d.querySelector('a.st-logo,a.au-logo,.ust a.logo');
    if(!a||a.querySelector('.lg'))return;
    var eski=a.querySelector('.st-logo-urun,.au-logo-urun,.logo-urun');
    var urun=(eski&&eski.textContent.trim())||T.urun;
    while(a.firstChild)a.removeChild(a.firstChild);
    a.appendChild(lgYap(a.classList.contains('au-logo')));
    a.appendChild(el('span','lg-urun',urun));
    a.setAttribute('aria-label','Social Media Corner '+urun+', '+T.ev);
  }

  function bant(){
    if(d.querySelector('.cg'))return;
    var hedef=d.querySelector('footer.alt .alt-ic')||d.querySelector('footer.alt');
    if(!hedef)return;
    var nav=el('nav','cg');nav.setAttribute('aria-label',T.cg);
    nav.appendChild(el('p','cg-bas',T.cg));
    var ul=el('ul','cg-liste');
    CG.forEach(function(c){
      var li=el('li'),a=el('a',c[0]);a.href=c[1];a.target='_blank';a.rel='noopener';
      a.appendChild(el('b',null,c[2]));a.appendChild(el('span',null,EN?c[4]:c[3]));
      li.appendChild(a);ul.appendChild(li);
    });
    nav.appendChild(ul);
    var once=hedef.classList.contains('alt-ic')?hedef.querySelector('.alt-site'):hedef.firstChild;
    hedef.insertBefore(nav,once||null);
    /* telif satırı tek biçim */
    var sp=hedef.querySelectorAll('span');
    for(var i=0;i<sp.length;i++){
      if(/^©\s*2026 Social Media Corner(,|\s—)?\s*(bir Corner Group şirketi|a Corner Group company)?$/.test(sp[i].textContent.trim())){sp[i].textContent=T.telif;break}
    }
  }

  function dugmeYap(hedefId){
    var b=el('button','pn-menu');b.type='button';b.id='pn-menu';b.setAttribute('data-ck-perf','menu');
    b.setAttribute('aria-controls',hedefId);b.setAttribute('aria-expanded','false');b.setAttribute('aria-label',T.menu);
    var s=d.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
    var p=d.createElementNS(SVGNS,'path');p.setAttribute('d','M4 7h16M4 12h16M4 17h16');s.appendChild(p);b.appendChild(s);
    return b;
  }
  function dugme(){
    var b=d.getElementById('pn-menu');if(b){if(!b.hasAttribute('data-ck-perf'))b.setAttribute('data-ck-perf','menu');return b}
    var rail=d.querySelector('nav.st-rail'),ust=d.querySelector('.st-ust');
    if(rail&&ust){if(!rail.id)rail.id='st-rail';b=dugmeYap(rail.id);var orta=ust.querySelector('.st-ust-orta')||ust;orta.insertBefore(b,orta.firstChild);return b}
    var ar=d.querySelector('nav.araclar'),ustIc=d.querySelector('.ust .ust-ic');
    if(ar&&ustIc){if(!ar.id)ar.id='araclar';b=dugmeYap(ar.id);ustIc.insertBefore(b,ustIc.firstChild);return b}
    return null;
  }

  function odaklanabilir(kap){
    var l=kap.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'),o=[];
    for(var i=0;i<l.length;i++){if(l[i].getClientRects().length)o.push(l[i])}
    return o;
  }
  function darMi(){return r.getAttribute('data-menu')==='dar'}
  function kaydet(v){if(window.ckMenu)ckMenu.kaydet(v);else if(v)r.setAttribute('data-menu','dar');else r.removeAttribute('data-menu')} /* kayıt kit tema-boot'ta (smc-ray) */

  /* Ray üç biçimde yaşar: ≥1280 sütun (b daraltır/genişletir, tercih smc-ray), 861–1279 ikon ray (ipucu CSS'te,
     data-ipucu + aria-label) + soldan çekmece, ≤860 gizli + alttan sayfa (alt çubuktaki #st-fazla açar). Eşikler CSS ile aynı. Çekmece/sayfa açıkken ray bir iletişim kutusudur:
     role=dialog + aria-modal, ray dışı inert, odak içeri girer ve Tab içeride döner; Esc, perde, [data-ray-kapat]
     veya bir bağlantı kapatır, odak açan düğmeye döner; ilk odak ilk menü bağlantısında. Ekran sınıfı değişince çekmece kapanır. Konum CSS'te (panel.css); burada stil yazılmaz. */
  /* İkon ray ipucu kısa ekranda (<700, ray kaydırılır) position:fixed olur (CSS): konumu bağlantının sağ kenarı + dikey ortası,
     dikeyde görünüm alanına kenetli (üst/alt 24 px). Uzun ekranda değişkenler kullanılmaz. */
  function ipucuKur(rail){
    var son=null;
    function yaz(a){if(!a)return;var k=a.getBoundingClientRect(),y=Math.max(24,Math.min(innerHeight-24,k.top+k.height/2));
      a.style.setProperty('--ipucu-x',Math.round(k.right)+'px');a.style.setProperty('--ipucu-y',Math.round(y)+'px');son=a}
    function bul(e){var t=e.target;return t&&t.closest?t.closest('.st-link[data-ipucu]'):null}
    rail.addEventListener('mouseover',function(e){yaz(bul(e))});
    rail.addEventListener('focusin',function(e){yaz(bul(e))});
    rail.addEventListener('scroll',function(){if(son)yaz(son)},{passive:true});
  }
  function railKur(b,rail){
    var masa=matchMedia('(min-width:1280px)'),genisEkran=matchMedia('(min-width:861px)');
    var fazla=d.getElementById('st-fazla'),acan=null,etkisiz=[],rol=rail.getAttribute('role'),bekle=0;
    /* Faz 9: INP menü adımı ≤860'ta alt çubuktaki Menü (#st-fazla), geniş ekranda #pn-menu; ölçüm görünür olan ilkini seçer */
    if(fazla&&!fazla.hasAttribute('data-ck-perf'))fazla.setAttribute('data-ck-perf','menu');
    var perde=el('div','pn-perde');perde.hidden=true;perde.setAttribute('aria-hidden','true');
    d.body.appendChild(perde);
    function cekmece(){return r.classList.contains('pn-cekmece')}
    function gorunur(e){return !!(e&&e.getClientRects().length)}
    function durum(){
      var acik=masa.matches?!darMi():cekmece();
      var ad=masa.matches?(acik?T.daralt:T.genislet):(acik?T.kapat:T.ac);
      /* ≥1280 düğme bir açılır kutu değil (ray sütunu daraltır/genişletir): aria-expanded yok, durum etikette. Altında çekmece açar. */
      if(masa.matches)b.removeAttribute('aria-expanded');else b.setAttribute('aria-expanded',acik?'true':'false');
      b.setAttribute('aria-label',ad);b.setAttribute('data-ipucu',ad);b.removeAttribute('title');
      if(fazla)fazla.setAttribute('aria-expanded',!masa.matches&&cekmece()?'true':'false');
    }
    /* Faz 10 INP: ray dışı kardeş listesi bir kez çıkarılır (her açılışta DOM yürüyüşü yok); sonradan eklenenler için bağlı değilse atlanır */
    var disarisi=null;
    function disariListe(){
      var l=[];
      for(var n=rail;n&&n.parentNode&&n!==d.body;n=n.parentNode){
        var k=n.parentNode.children;
        for(var i=0;i<k.length;i++){
          var x=k[i];
          if(x===n||x===perde||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName))continue;
          l.push(x);
        }
      }
      return l;
    }
    function disariKapat(){
      if(!disarisi)disarisi=disariListe();
      for(var i=0;i<disarisi.length;i++){
        var x=disarisi[i];
        if(!x.isConnected||x.hasAttribute('inert'))continue;
        x.setAttribute('inert','');etkisiz.push(x);
      }
    }
    function disariAc(){for(var i=0;i<etkisiz.length;i++)etkisiz[i].removeAttribute('inert');etkisiz=[]}
    /* Faz 9 INP: tıklama işleyicisi yalnız bir kare ister; o karede yalnız görünür değişiklik (sınıf + perde) yazılır.
       Rol/aria-modal/inert/aria-expanded, kaydırma sıfırlama ve odak boyamadan sonra (rAF → setTimeout) tek seferde uygulanır.
       Bekleyen açılış varken ikinci tıklama yok sayılır; kapat/değişti ikisini de iptal eder. */
    var sonra=0;
    function iptal(){if(bekle){cancelAnimationFrame(bekle);bekle=0}if(sonra){clearTimeout(sonra);sonra=0}}
    function ac(kaynak){
      if(masa.matches||cekmece()||bekle||sonra)return;
      acan=kaynak||b;
      bekle=requestAnimationFrame(function(){
        bekle=0;
        if(masa.matches||cekmece())return;
        r.classList.add('pn-cekmece','pn-kilit');perde.hidden=false;
        sonra=setTimeout(function(){
          sonra=0;
          if(!cekmece())return;
          rail.setAttribute('role','dialog');rail.setAttribute('aria-modal','true');
          disariKapat();durum();
          rail.scrollTop=0;
          var o=odaklanabilir(rail),ilkLink=null;
          for(var i=0;i<o.length;i++){if(o[i].classList.contains('st-link')){ilkLink=o[i];break}}
          if(ilkLink)ilkLink.focus();else if(o.length)o[0].focus();
        },0);
      });
    }
    function kapat(odak){
      iptal();
      if(!cekmece())return;
      /* Faz 10: odağın döneceği yer açık (inert kalkmış) olmalı; bu yüzden sınıf/perde/rol/inert eşzamanlı, sonra odak.
         aria-expanded/etiket (durum) boyamadan sonraya kalır: Esc INP ≤100. Odak hiçbir koşulda BODY'de kalmaz (ckOdak.geriVer). */
      r.classList.remove('pn-cekmece','pn-kilit');perde.hidden=true;
      if(rol)rail.setAttribute('role',rol);else rail.removeAttribute('role');
      rail.removeAttribute('aria-modal');
      disariAc();
      var h=acan;acan=null;
      if(odak){var O=window.ckOdak;if(O&&O.geriVer)O.geriVer(h,[b,fazla,'main#icerik']);else{if(!gorunur(h))h=gorunur(b)?b:fazla;if(gorunur(h))h.focus()}}
      setTimeout(durum,0);
    }
    b.addEventListener('click',function(){
      if(masa.matches){var dar=!darMi();kaydet(dar);durum();return}
      if(cekmece())kapat(true);else ac(b);
    });
    if(fazla)fazla.addEventListener('click',function(){if(cekmece())kapat(true);else ac(fazla)});
    perde.addEventListener('click',function(){kapat(true)});
    rail.addEventListener('click',function(e){
      if(!cekmece())return;
      var t=e.target.closest&&e.target.closest('[data-ray-kapat],a[href],button');
      if(t)kapat(t.hasAttribute('data-ray-kapat'));
    });
    d.addEventListener('keydown',function(e){
      if(!cekmece())return;
      if(e.key==='Escape'||e.key==='Esc'){if(e.defaultPrevented)return;e.preventDefault();kapat(true);return}
      if(e.key!=='Tab')return;
      var o=odaklanabilir(rail);if(!o.length)return;
      var ilk=o[0],son=o[o.length-1],a=d.activeElement;
      if(!rail.contains(a)){e.preventDefault();(e.shiftKey?son:ilk).focus()}
      else if(!e.shiftKey&&a===son){e.preventDefault();ilk.focus()}
      else if(e.shiftKey&&a===ilk){e.preventDefault();son.focus()}
    });
    function degisti(){kapat(false);durum()}
    if(masa.addEventListener){masa.addEventListener('change',degisti);genisEkran.addEventListener('change',degisti)}
    else if(masa.addListener){masa.addListener(degisti);genisEkran.addListener(degisti)}
    /* change olayı geç gelebilir; geniş ekranda açık kalan çekmece + kaydırma kilidi resize'da da kapanır */
    window.addEventListener('resize',function(){if(masa.matches&&cekmece())degisti()});
    durum();
  }

  function araclarKur(b,nav){
    var mobil=matchMedia('(max-width:767px)'),acik=false;
    function uygula(){
      if(mobil.matches){nav.classList.toggle('pn-kapali',!acik)}else{acik=false;nav.classList.remove('pn-kapali')}
      var g=!mobil.matches||acik;
      b.setAttribute('aria-expanded',g?'true':'false');
      b.setAttribute('data-ipucu',g?T.kapat:T.ac);b.removeAttribute('title');
    }
    function kapat(odak){if(!acik)return;acik=false;uygula();if(odak)b.focus()}
    b.addEventListener('click',function(){
      acik=!acik;uygula();
      if(acik){var o=odaklanabilir(nav);if(o.length)o[0].focus()}
    });
    d.addEventListener('keydown',function(e){
      if(acik&&e.key==='Escape'&&!e.defaultPrevented&&(nav.contains(d.activeElement)||d.activeElement===b)){e.preventDefault();kapat(true)}
    });
    d.addEventListener('click',function(e){
      if(!acik||nav.contains(e.target)||b.contains(e.target))return;
      kapat(false);
    });
    if(mobil.addEventListener)mobil.addEventListener('change',uygula);else if(mobil.addListener)mobil.addListener(uygula);
    uygula();
  }

  /* A11-2 çerez bilgi bandı (iyzico 6. tur: yalnız zorunlu depolama olduğu için tek "Anladım" düğmeli bilgi bandı).
     Kapatılınca localStorage 'smc-cerez'='ess' yazılır (eski 'all' kayıtları da geçerli sayılır). Depolama kapalıysa bant her
     sayfada yeniden görünür. Alt bilgiye ve [data-ckb-ac] öğelerine "Çerez bildirimi" düğmesi bağlanır. Bant açıkken sayfa sonuna bant boyunda boşluk eklenir ki alt bilgi örtülmesin. */
  var CK='smc-cerez';
  var CT=EN?{
    label:'Cookie notice',
    pre:'The panel only keeps what it needs to work in your browser and uses no advertising or tracking cookies. Details: ',
    link:'Cookie Policy',href:'/en/privacy#cerez',post:'.',
    yes:'Got it',open:'Cookie notice'
  }:{
    label:'Çerez bildirimi',
    pre:'Panel, tarayıcında yalnızca çalışması için gerekli bilgileri saklar; reklam ya da izleme çerezi kullanmaz. Ayrıntılar: ',
    link:'Çerez Politikası',href:'/kvkk#cerez',post:'.',
    yes:'Anladım',open:'Çerez bildirimi'
  };
  function ckAl(){try{return localStorage.getItem(CK)}catch(e){return null}}
  function ckYaz(v){try{localStorage.setItem(CK,v)}catch(e){/* depolama kapalı */}}
  /* Faz 9: bant iki adımda kurulur. cerez() body açılır açılmaz (panel.js body'nin ilk çocuğu) çalışır: onay yoksa bandı hemen
     gösterir (stili head'deki boot.css'te; boot.css bağlı değilse — eski HTML — eklenir ve yüklenince gösterilir). cerezDcl()
     DOMContentLoaded'da boşluğu ve bandı body'nin sonuna taşır (sekme sırası ve DOM sırası eskisi gibi), .st-sekme varsa
     ckb-sekme ekler, alt bilgi düğmesini kurar. Bant düğmeleri INP ölçümünden dışlanır (data-ck-perf-disla). */
  var bar=null,bosluk=null,simdi=null,donus=null,ckBasla=false,ckBaska=false,sonH=-1;
  /* şerit çalışma alanının altına oturur: boşluk = şerit boyu (CSS: .ckb-bosluk height:var(--ckb-h), boşluğun kendi özelliği; --cerez-h'yi studyo-kurgu.js şerit + 24 diye ezebilir); --cerez-h alta yapışan öğeler (üret çubuğu, bildirim) için.
     Çekmece açıkken bant display:none; boy() atlanır (kök değişkeni yazılmaz, INP), kapanınca ResizeObserver yeniden ölçer;
     boy değişmediyse yazılmaz (sonH; çekmece kapanışında kök stil yeniden hesabı olmaz; gizle() ve boşluk kurulumu sıfırlar) */
  function boy(){if(!bar||bar.hidden||r.classList.contains('pn-cekmece'))return;var v=Math.ceil(bar.getBoundingClientRect().height);if(v===sonH)return;sonH=v;if(bosluk)bosluk.style.setProperty('--ckb-h',v+'px');r.style.setProperty('--cerez-h',v+'px')}
  function sekmeSinif(){if(bar&&d.querySelector('.st-sekme'))bar.classList.add('ckb-sekme')}
  function barYap(){
    bar=el('section','ckb');bar.hidden=true;
    bar.setAttribute('aria-label',CT.label);
    sekmeSinif();
    var p=el('p','ckb-metin'),a=el('a',null,CT.link);a.href=CT.href;
    p.appendChild(d.createTextNode(CT.pre));p.appendChild(a);p.appendChild(d.createTextNode(CT.post));
    simdi=el('p','ckb-simdi');simdi.hidden=true;
    var btns=el('div','ckb-dugmeler');
    function mk(txt,cls,val){
      var b=el('button','ckb-btn '+cls,txt);b.type='button';b.setAttribute('data-ck-perf-disla','');
      b.addEventListener('click',function(){ckYaz(val);gizle(true)});
      return b;
    }
    btns.appendChild(mk(CT.yes,'ckb-birincil','ess'));
    var ic=el('div','ckb-ic');ic.appendChild(p);ic.appendChild(simdi);
    bar.appendChild(ic);bar.appendChild(btns);
    bar.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&!e.defaultPrevented&&ckAl()){e.preventDefault();gizle(true)}
    });
    d.body.appendChild(bar);
    if(window.ResizeObserver)new ResizeObserver(boy).observe(bar);else window.addEventListener('resize',boy);
    /* Faz 6: Chrome metin alanında yalnız imleci gösterir; alanın altı şeridin altında kalmasın (WCAG 2.4.11). Yalnız :focus-visible
       (klavye + metin alanı), şerit açıkken ve alan şeride değiyorsa; scroll-padding-bottom'a göre en yakın konuma kaydırılır */
    d.addEventListener('focusin',function(e){
      var t=e.target;if(!t||t.nodeType!==1||bar.hidden||bar.contains(t))return;
      requestAnimationFrame(function(){
        try{if(d.activeElement!==t||!t.matches(':focus-visible'))return}catch(x){return}
        var a=t.getBoundingClientRect(),b=bar.getBoundingClientRect();
        if(a.bottom>b.top&&a.top<b.top&&a.height<b.top)t.scrollIntoView({block:'nearest',inline:'nearest'});
      });
    });
  }
  function goster(odak,kaynak){
    if(!bar){if(!d.body)return;barYap()}
    simdi.hidden=true;
    bar.hidden=false;if(bosluk)bosluk.hidden=false;r.classList.add('ckb-acik');boy();
    donus=kaynak||null;
    if(odak){var f=bar.querySelector('.ckb-birincil');if(f)f.focus()}
  }
  function gizle(odakGeri){
    if(!bar||bar.hidden)return;
    var icerde=bar.contains(d.activeElement);
    bar.hidden=true;if(bosluk)bosluk.hidden=true;r.classList.remove('ckb-acik');r.style.removeProperty('--cerez-h');sonH=-1;
    if(odakGeri&&icerde&&donus&&d.contains(donus))donus.focus();
    donus=null;
  }
  function dugmeBagla(b){
    if(b.getAttribute('data-ckb-bagli'))return;
    b.setAttribute('data-ckb-bagli','1');b.hidden=false;
    b.addEventListener('click',function(){goster(true,b)});
  }
  /* bant stili boot.css'te (head, kritik). Bağlantı yoksa (eski HTML) eklenir; yüklenmeden bant gösterilmez (stilsiz bant görünmesin) */
  function stilHazir(f){
    var l=d.querySelector('link[rel="stylesheet"][href^="/assets/boot.css"]');
    if(l&&l.sheet){f();return}
    if(!l){l=el('link');l.rel='stylesheet';l.href='/assets/boot.css?v=f2';(d.head||r).appendChild(l)}
    var bir=false,g=function(){if(!bir){bir=true;f()}};
    l.addEventListener('load',g);l.addEventListener('error',g);
  }
  function cerez(){
    /* body yoksa (ör. giris-kapisi.js <head>'de yönlendirdi, eski belge yarım kaldı) bant kurulmaz */
    if(ckBasla||!d.body)return;
    ckBasla=true;
    if(d.querySelector('.ckb')){ckBaska=true;return}
    var v=ckAl();
    if(v!=='all'&&v!=='ess')stilHazir(function(){goster(false)});
  }
  function cerezDcl(){
    cerez();
    if(!d.body||ckBaska)return;
    if(!bosluk){
      bosluk=el('div','ckb-bosluk');bosluk.setAttribute('aria-hidden','true');bosluk.hidden=!bar||bar.hidden;
      d.body.appendChild(bosluk);
      if(bar){
        sekmeSinif();
        var odak=bar.contains(d.activeElement)?d.activeElement:null;
        if(bar.nextSibling||bar.previousSibling!==bosluk)d.body.appendChild(bar);
        if(odak&&d.activeElement!==odak)odak.focus();
        sonH=-1;boy();
      }
    }
    /* alt bilgi: KVKK bağlantısının hemen ardına */
    var ft=d.querySelector('footer.alt');
    if(ft&&!ft.querySelector('.ckb-ac')){
      var kap=ft.querySelector('.alt-site')||ft;
      var o=el('button','ckb-ac',CT.open);o.type='button';o.setAttribute('data-ck-perf-disla','');
      var kv=null,l=kap.children;
      for(var i=0;i<l.length;i++){var h=l[i].getAttribute&&l[i].getAttribute('href');if(h==='/kvkk#cerez'||h==='/en/privacy#cerez'){kv=l[i];break}if(!kv&&(h==='/kvkk'||h==='/en/privacy'))kv=l[i]}
      if(kv&&kv.classList.contains('bag'))o.classList.add('bag');
      kap.insertBefore(o,kv?kv.nextSibling:null);
    }
    var dl=d.querySelectorAll('.ckb-ac,[data-ckb-ac]');
    for(var j=0;j<dl.length;j++)dugmeBagla(dl[j]);
  }

  /* ---- Faz 9 tembel modül yükleyici. ckYukle(ad) → Promise (ad başına tek, önbellekli). MOD_BAG[ad] bağımlılıkları önce yüklenir.
     Aynı köken dinamik import('/assets/…') (CSP script-src 'self'; createElement('script') yok): modül kipinde çalışır, betik
     dışa açtığını window.* ile açar. Ret olursa önbellekten silinir (sonraki çağrı yeniden dener). MOD_V[ad] = ?v sürümü;
     ckYukle.on(ad) aynı köken <link rel=prefetch as=script> ekler. Panel hazır olunca MOD_V boşta önceden alınır. ---- */
  var YUK={},ON={};
  function modUrl(ad){var v=ckYukle.MOD_V[ad];return '/assets/'+ad+(v?'?v='+v:'')}
  function ckYukle(ad){
    if(YUK[ad])return YUK[ad];
    var bag=ckYukle.MOD_BAG[ad]||[];
    YUK[ad]=Promise.all(bag.map(ckYukle)).then(function(){
      /* sayfa betiği zaten statik bağladıysa yeniden yükleme: ayrıştırma bitince hazır say */
      if(d.querySelector('script[src^="/assets/'+ad+'"]'))return new Promise(function(coz){if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){coz()});else coz()});
      return import(modUrl(ad)).then(function(){},function(){throw new Error('ckYukle: '+ad)});
    });
    YUK[ad].catch(function(){delete YUK[ad]});
    return YUK[ad];
  }
  ckYukle.MOD_V={};ckYukle.MOD_BAG={};
  ckYukle.on=function(ad){
    if(ON[ad]||YUK[ad]||!d.head)return;ON[ad]=1;
    var l=el('link');l.rel='prefetch';l.setAttribute('as','script');l.href=modUrl(ad);d.head.appendChild(l);
  };
  if(!window.ckYukle)window.ckYukle=ckYukle;

  function hazir(){
    r.classList.add('pn-hazir');
    /* Faz 10 açılış ekranı: pn-hazir ile CSS soldurur; geçişten sonra DOM'dan düşer (hidden), ekran okuyucuya "meşgul değil" */
    var acl=d.querySelector('.pn-acilis');if(acl){acl.setAttribute('aria-busy','false');setTimeout(function(){acl.hidden=true},150)}
    try{if(window.performance&&performance.mark&&!performance.getEntriesByName('panel-hazir').length)performance.mark('panel-hazir')}catch(e){/* eski tarayıcı */}
    var once=function(){var y=window.ckYukle||ckYukle;for(var ad in y.MOD_V)if(Object.prototype.hasOwnProperty.call(y.MOD_V,ad))y.on(ad)};
    if(window.requestIdleCallback)requestIdleCallback(once,{timeout:4000});else setTimeout(once,1500);
  }
  /* Faz 10: kurulumdaki bir hata açılış ekranını bekletmez (finally → hazir); hata yine konsola düşer */
  function kur(){
    try{
      if(cssEklendi&&cssLink.parentNode===d.head&&d.head.lastElementChild!==cssLink)d.head.appendChild(cssLink);
      favicon();logo();bant();cerezDcl();
      var b=dugme();
      var hedef=b&&d.getElementById(b.getAttribute('aria-controls')||'');
      if(hedef){
        if(hedef.classList.contains('st-rail')){railKur(b,hedef);ipucuKur(hedef)}
        else if(hedef.classList.contains('araclar'))araclarKur(b,hedef);
      }
    }finally{hazir()}
  }
  /* bant ilk karede: body açıldıysa hemen (DOMContentLoaded'ı bekleme) */
  if(d.body)cerez();
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',kur);else kur();
})();
/* ---- Faz 5 A-1 → Faz 8 tek kaynak: sayfada tek birincil eylem (main#icerik). panel.js theme.js ile HER sayfada yüklenir
   (giriş, 404, admin dahil; ust-hesap.js yalnız panel sayfalarında). Sıra: görünür .st-uret → [data-birincil] → .btn-ana →
   formun gönder düğmesi → [data-birincil-yedek]; iletişim kutusu, [hidden]/[aria-hidden]/[inert] atası, kilitli alan, kutusu
   olmayan aday ve .btn-ink (Meta bağlantı/yayın düğmeleri; yedek işaretsiz) seçilmez. İşaret yalnız öznitelik + sınıf
   (data-ck-birincil, ck-btn--birincil); davranış değişmez, görünüm studyo.css/panel.css'te. DOM, hidden/aria-hidden/class/
   data-birincil değişince ya da pencere boyutu değişince boşta yeniden hesaplanır. ---- */
(function(){
  'use strict';
  if(window.smcBirincil)return;
  var d=document;
  var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type="submit"]','[data-birincil-yedek]'];
  function hepsi(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
  function aday(x){
    if((x.classList.contains('btn-ink')&&!x.hasAttribute('data-birincil-yedek'))||x.closest('dialog,[role="dialog"],[role="alertdialog"],[hidden],[aria-hidden="true"],[inert]'))return false;
    /* kilitli/plan engelli düğme birincil olmaz; meşgul (aria-busy) düğme geçici kilitlidir, işaretini korur */
    if((x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true')return false;
    if(x.closest('.cms-kilitli,fieldset[disabled]'))return false;
    return x.getClientRects().length>0;
  }
  function isaretle(){
    var ic=d.querySelector('main#icerik');if(!ic)return null;
    var bul=null;
    for(var i=0;i<SIRA.length&&!bul;i++)bul=hepsi(SIRA[i],ic).filter(aday)[0]||null;
    hepsi('[data-ck-birincil]',ic).forEach(function(x){if(x!==bul){x.removeAttribute('data-ck-birincil');x.classList.remove('ck-btn--birincil')}});
    if(bul&&!bul.hasAttribute('data-ck-birincil')){bul.setAttribute('data-ck-birincil','');bul.classList.add('ck-btn--birincil')}
    return bul;
  }
  var plan=false;
  function planla(){
    if(plan)return;plan=true;
    var f=function(){plan=false;isaretle()};
    if(d.hidden){f();return}
    if(window.requestIdleCallback)window.requestIdleCallback(f,{timeout:150});else setTimeout(f,0);
  }
  function basla(){
    var ic=d.querySelector('main#icerik');if(!ic)return;isaretle();
    if(window.MutationObserver)new MutationObserver(planla).observe(ic,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','aria-hidden','class','disabled','aria-disabled','aria-busy','inert','data-birincil','data-birincil-yedek']});
    window.addEventListener('resize',planla);
  }
  window.smcBirincil=isaretle;
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',basla);else basla();
})();
