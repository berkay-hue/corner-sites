/* A11-2 panel ortak davranış: <body> ilk çocuğu; çerez bandı ilk karede, logo/bant/hamburger DOMContentLoaded’da; window.ckYukle tembel yükleyici.
   Faz 11 ortak sözleşme: ckModulAl, ckModulHata, ckDiyalog, ckErtele, ckKilit (+ --toast-h). Yorumlar LCP için kısaltıldı; ayrıntı git geçmişinde (53b927ea öncesi). */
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

  var cssLink=d.querySelector('link[rel="stylesheet"][href^="/assets/panel.css"]'),cssEklendi=false;
  if(!cssLink&&d.head){cssLink=el('link');cssLink.rel='stylesheet';cssLink.href='/assets/panel.css?v=f22';d.head.appendChild(cssLink);cssEklendi=true}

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
      if(i)im.hidden=true;
      s.appendChild(im);
    });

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
  function kaydet(v){if(window.ckMenu)ckMenu.kaydet(v);else if(v)r.setAttribute('data-menu','dar');else r.removeAttribute('data-menu')}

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

    if(fazla&&!fazla.hasAttribute('data-ck-perf'))fazla.setAttribute('data-ck-perf','menu');
    var perde=el('div','pn-perde');perde.hidden=true;perde.setAttribute('aria-hidden','true');
    d.body.appendChild(perde);
    function cekmece(){return r.classList.contains('pn-cekmece')}
    function gorunur(e){return !!(e&&e.getClientRects().length)}
    function durum(){
      var acik=masa.matches?!darMi():cekmece();
      var ad=masa.matches?(acik?T.daralt:T.genislet):(acik?T.kapat:T.ac);

      if(masa.matches)b.removeAttribute('aria-expanded');else b.setAttribute('aria-expanded',acik?'true':'false');
      b.setAttribute('aria-label',ad);b.setAttribute('data-ipucu',ad);b.removeAttribute('title');
      if(fazla)fazla.setAttribute('aria-expanded',!masa.matches&&cekmece()?'true':'false');
    }

    var disarisi=null;
    function disariListe(){
      var l=[];
      for(var n=rail;n&&n.parentNode&&n!==d.body;n=n.parentNode){
        var k=n.parentNode.children;
        for(var i=0;i<k.length;i++){
          var x=k[i];
          /* Faz 12: ortak duyuru bölgeleri (#ck-duyuru*) inert olmaz, duyurular çekmece açıkken de okunur */
          if(x===n||x===perde||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName)||x.matches('#ck-duyuru,#ck-duyuru-acil'))continue;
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

    var sonra=0;
    function iptal(){if(bekle){cancelAnimationFrame(bekle);bekle=0}if(sonra){clearTimeout(sonra);sonra=0}}
    function ac(kaynak){
      if(masa.matches||cekmece()||bekle||sonra)return;
      acan=kaynak||b;

      if(d.hidden){adim();return}
      bekle=requestAnimationFrame(adim);
      function adim(){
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
      }
    }
    function kapat(odak){
      iptal();
      if(!cekmece())return;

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
  function ckYaz(v){try{localStorage.setItem(CK,v)}catch(e){}}

  var bar=null,bosluk=null,simdi=null,donus=null,ckBasla=false,ckBaska=false,sonH=-1;

  function boy(){if(!bar||bar.hidden||r.classList.contains('pn-cekmece'))return;var v=Math.ceil(bar.getBoundingClientRect().height);if(v===sonH)return;sonH=v;if(bosluk)bosluk.style.setProperty('--ckb-h',v+'px');r.style.setProperty('--cerez-h',v+'px')}
  function sekmeSinif(){if(bar&&d.querySelector('.st-sekme'))bar.classList.add('ckb-sekme')}
  /* LCP: bant artık sayfada statik HTML (body sonu, [data-ckb-statik], CSS ile gizli); barYap yalnız statik bant yoksa yedek */
  function barYap(){
    bar=el('section','ckb');bar.hidden=true;
    bar.setAttribute('aria-label',CT.label);
    sekmeSinif();
    var p=el('p','ckb-metin'),a=el('a',null,CT.link);a.href=CT.href;
    p.appendChild(d.createTextNode(CT.pre));p.appendChild(a);p.appendChild(d.createTextNode(CT.post));
    var s=el('p','ckb-simdi');s.hidden=true;
    var btns=el('div','ckb-dugmeler');
    var b=el('button','ckb-btn ckb-birincil',CT.yes);b.type='button';b.setAttribute('data-ck-perf-disla','');
    btns.appendChild(b);
    var ic=el('div','ckb-ic');ic.appendChild(p);ic.appendChild(s);
    bar.appendChild(ic);bar.appendChild(btns);
    d.body.appendChild(bar);
    barBagla();
  }
  function barBagla(){
    simdi=bar.querySelector('.ckb-simdi');
    var b=bar.querySelector('.ckb-birincil');
    if(b)b.addEventListener('click',function(){ckYaz('ess');gizle(true)});
    bar.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&!e.defaultPrevented&&ckAl()){e.preventDefault();gizle(true)}
    });
    if(window.ResizeObserver)new ResizeObserver(boy).observe(bar);else window.addEventListener('resize',boy);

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
    if(simdi)simdi.hidden=true;
    bar.hidden=false;if(bosluk)bosluk.hidden=false;r.classList.add('ckb-acik');boy();
    donus=kaynak||null;
    if(odak){var f=bar.querySelector('.ckb-birincil');if(f)f.focus()}
  }
  function gizle(odakGeri){
    if(!bar||bar.hidden)return;
    var icerde=bar.contains(d.activeElement);
    bar.hidden=true;if(bosluk)bosluk.hidden=true;r.classList.remove('ckb-acik','ckb-ilk');r.style.removeProperty('--cerez-h');sonH=-1;
    if(odakGeri&&icerde&&donus&&d.contains(donus))donus.focus();
    donus=null;
  }
  function dugmeBagla(b){
    if(b.getAttribute('data-ckb-bagli'))return;
    b.setAttribute('data-ckb-bagli','1');b.hidden=false;
    b.addEventListener('click',function(){goster(true,b)});
  }

  /* boot.css yedeği (sayfa bağlamamışsa) HTML'lerin bağladığı sürümle aynı tutulur (ek3 eşlik testi; panel.css yedeğinin kalıbı) */
  function stilHazir(f){
    var l=d.querySelector('link[rel="stylesheet"][href^="/assets/boot.css"]');
    if(l&&l.sheet){f();return}
    if(!l){l=el('link');l.rel='stylesheet';l.href='/assets/boot.css?v=f5';(d.head||r).appendChild(l)}
    var bir=false,g=function(){if(!bir){bir=true;f()}};
    l.addEventListener('load',g);l.addEventListener('error',g);
  }
  function cerez(){

    if(ckBasla||!d.body)return;
    var s=d.querySelector('.ckb');
    if(s&&!s.hasAttribute('data-ckb-statik')){ckBasla=true;ckBaska=true;return}
    /* statik bant henüz tam ayrıştırılmadı (async betik erken koştu): DOMContentLoaded'da cerezDcl yeniden çağırır */
    if(d.readyState==='loading'&&!(s&&s.querySelector('.ckb-btn')))return;
    ckBasla=true;
    var v=ckAl(),yok=v!=='all'&&v!=='ess';
    /* statik bant hidden özniteliksiz gelir (kit :where([hidden]) !important ilk karede gösterilmesini engeller); boot.css .ckb-hazir olmadan yalnız html.ckb-ilk iken gösterir. Devralınca tercih varsa hidden, sonra .ckb-hazir */
    if(s){bar=s;if(!yok)s.hidden=true;s.classList.add('ckb-hazir');bosluk=d.querySelector('.ckb-bosluk');sekmeSinif();barBagla()}
    if(yok)stilHazir(function(){goster(false)});else r.classList.remove('ckb-ilk');
  }
  function cerezDcl(){
    cerez();
    if(!d.body||ckBaska)return;
    if(bar)sekmeSinif();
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

    var ft=d.querySelector('footer.alt');
    if(ft&&!ft.querySelector('.ckb-ac')){
      var kap=ft.querySelector('.alt-site')||ft;
      var o=el('button','ckb-ac',CT.open);o.type='button';o.lang=EN?'en':'tr';/* ktux15: footer lang=tr kalır, düğme sayfa dilinde */o.setAttribute('data-ck-perf-disla','');
      var kv=null,l=kap.children;
      for(var i=0;i<l.length;i++){var h=l[i].getAttribute&&l[i].getAttribute('href');if(h==='/kvkk#cerez'||h==='/en/privacy#cerez'){kv=l[i];break}if(!kv&&(h==='/kvkk'||h==='/en/privacy'))kv=l[i]}
      if(kv&&kv.classList.contains('bag'))o.classList.add('bag');
      kap.insertBefore(o,kv?kv.nextSibling:null);
    }
    var dl=d.querySelectorAll('.ckb-ac,[data-ckb-ac]');
    for(var j=0;j<dl.length;j++)dugmeBagla(dl[j]);
  }

  var YUK={},ON={};

  var YHATA={};
  function modUrl(ad){var v=ckYukle.MOD_V[ad],n=YHATA[ad],q=[];if(v)q.push('v='+v);if(n)q.push('r='+n);return '/assets/'+ad+(q.length?'?'+q.join('&'):'')}
  function ckYukle(ad){
    if(YUK[ad])return YUK[ad];
    var bag=ckYukle.MOD_BAG[ad]||[];
    YUK[ad]=Promise.all(bag.map(ckYukle)).then(function(){

      if(d.querySelector('script[src^="/assets/'+ad+'"]'))return new Promise(function(coz){if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){coz()});else coz()});
      return import(modUrl(ad)).then(function(){},function(){YHATA[ad]=(YHATA[ad]||0)+1;throw new Error('ckYukle: '+ad)});
    });
    YUK[ad].catch(function(){delete YUK[ad]});
    return YUK[ad];
  }
  ckYukle.MOD_V={};ckYukle.MOD_BAG={};
  ckYukle.on=function(ad){
    if(ON[ad]||YUK[ad]||!d.head)return;ON[ad]=1;
    var l=el('link');l.rel='prefetch';l.setAttribute('as','script');l.href=modUrl(ad);
    l.onerror=function(){l.onerror=null;if(l.parentNode)l.parentNode.removeChild(l)};
    d.head.appendChild(l);
  };
  if(!window.ckYukle)window.ckYukle=ckYukle;

  var Y11=window.ckYukle||ckYukle;
  window.ckModulAl=window.ckModulAl||function(ad,v){if(v)Y11.MOD_V[ad]=v;return Y11(ad)};
  window.ckModulHata=window.ckModulHata||function(kap,tekrar){
    if(!kap)return null;
    var m=EN?'This section couldn’t load.':'Bu bölüm yüklenemedi.',H=window.ckHata;
    if(H&&typeof H.satir==='function')return H.satir(kap,{mesaj:m,kod:'module_load',tekrar:tekrar});
    var p=kap.querySelector(':scope>.ck-hata-satir')||el('p','ck-hata ck-hata-satir');p.setAttribute('role','alert');p.textContent='';
    p.appendChild(el('span',null,m+(EN?' (Code: ':' (Kod: ')+'module_load)'));
    if(typeof tekrar==='function'){var b=el('button','ck-btn ck-btn--kucuk ck-hata-tekrar',EN?'Try again':'Yeniden dene');b.type='button';
      b.addEventListener('click',function(){if(p.parentNode)p.parentNode.removeChild(p);tekrar()});p.appendChild(b)}
    if(p.parentNode!==kap)kap.appendChild(p);
    return p;
  };
  function dgBagla(dlg){
    if(dlg.__ckDgBagli)return;dlg.__ckDgBagli=1;
    var bas=null;
    dlg.addEventListener('pointerdown',function(e){bas=e.target});
    dlg.addEventListener('click',function(e){
      var zemin=e.target===dlg&&bas===dlg;bas=null;
      var k=e.target.closest&&e.target.closest('[data-ck-modal-kapat]');
      if(k&&dlg.contains(k)){DG.kapat(dlg,k.getAttribute('data-ck-modal-kapat')||'iptal');return}
      if(zemin&&dlg.getAttribute('data-ck-disari-kapat')!=='hayir')DG.kapat(dlg,'iptal');
    });
    dlg.addEventListener('cancel',function(){var s=dlg.__ckDg;if(s&&s.deger===undefined)s.deger='iptal'});
    dlg.addEventListener('close',function(){
      var s=dlg.__ckDg;if(!s)return;dlg.__ckDg=null;
      var v=s.deger!==undefined?s.deger:dlg.returnValue,O=window.ckOdak;
      if(O&&typeof O.geriVer==='function')O.geriVer(s.tetik,s.adaylar);else if(s.tetik&&s.tetik.isConnected&&s.tetik.focus)s.tetik.focus();
      if(typeof s.kapaninca==='function')s.kapaninca(v);
    });
  }
  var DG={
    ac:function(dlg,o){
      if(!dlg||typeof dlg.showModal!=='function')return dlg;o=o||{};
      var a=d.activeElement,tetik=o.tetik||(a&&a!==d.body&&a!==r?a:null);
      dgBagla(dlg);
      dlg.__ckDg={tetik:tetik,adaylar:[].concat(o.adaylar||[]),kapaninca:o.kapaninca,deger:undefined};
      if(dlg.open)return dlg;
      var K=window.ck&&window.ck.modal;
      if(K&&typeof K.ac==='function')K.ac(dlg,tetik||undefined);else dlg.showModal();
      return dlg;
    },
    kapat:function(dlg,deger){
      if(!dlg)return;var s=dlg.__ckDg;if(s)s.deger=deger;
      if(dlg.open)dlg.close(deger==null?'':String(deger));
    }
  };
  window.ckDiyalog=window.ckDiyalog||DG;
  window.ckErtele=window.ckErtele||function(fn,ms){
    ms=ms==null?120:ms;var t=0,son=null,bu=null;
    function calis(){t=0;var a=son;son=null;if(a)fn.apply(bu,a)}
    function f(){bu=this;son=arguments;if(t)clearTimeout(t);t=setTimeout(calis,ms)}
    f.iptal=function(){if(t)clearTimeout(t);t=0;son=null};
    f.hemen=function(){if(arguments.length)son=arguments;if(t){clearTimeout(t);t=0}calis()};
    return f;
  };
  var KSAY=0;
  function kilitAc(kok){
    if(!kok||kok.nodeType!==1)return kok;
    kok.inert=false;kok.removeAttribute('inert');kok.classList.remove('ck-kilitli');
    var id=kok.getAttribute('data-ck-kilit-id'),sp=id&&d.getElementById(id);
    if(id){var db=(kok.getAttribute('aria-describedby')||'').split(/\s+/).filter(function(x){return x&&x!==id});
      if(db.length)kok.setAttribute('aria-describedby',db.join(' '));else kok.removeAttribute('aria-describedby');kok.removeAttribute('data-ck-kilit-id')}
    if(sp&&sp.parentNode)sp.parentNode.removeChild(sp);
    var y=d.querySelector('.ck-yukselt');if(y&&!d.querySelector('.ck-kilitli'))y.hidden=true;
    return kok;
  }
  function ckKilit(kok,o){
    if(!kok||kok.nodeType!==1)return kok;o=o||{};
    if(o.inert!==false){kok.inert=true;kok.setAttribute('inert','')}
    kok.classList.add('ck-kilitli');
    var kilitM=o.neden===false?'':(o.neden||(EN?'This feature isn’t included in your plan.':'Bu özellik planına dahil değil.'));
    var id=kok.getAttribute('data-ck-kilit-id'),sp=id&&d.getElementById(id);
    if(kilitM&&kok.parentNode){
      if(!sp){id='ck-kilit-'+(++KSAY).toString(36);sp=el('span','sr');sp.id=id;kok.setAttribute('data-ck-kilit-id',id);kok.parentNode.insertBefore(sp,kok.nextSibling)}
      sp.textContent=kilitM;
      var db=(kok.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);if(db.indexOf(id)<0){db.push(id);kok.setAttribute('aria-describedby',db.join(' '))}
    }
    if(o.yukselt!==false&&!d.querySelector('[data-ck-yukselt]')){
      var y=d.querySelector('.ck-yukselt'),ilk=d.querySelector('.ck-kilitli')||kok;
      if(!y){
        y=el('p','ck-yukselt');var a=el('a','ck-yukselt__bag',EN?'Upgrade your plan':'Planını yükselt');a.href=EN?'/en/pricing':'/fiyatlar';y.appendChild(a);
      }
      y.hidden=false;
      if(ilk.parentNode&&y.nextElementSibling!==ilk)ilk.parentNode.insertBefore(y,ilk);
    }
    return kok;
  }
  ckKilit.ac=kilitAc;
  window.ckKilit=window.ckKilit||ckKilit;

  var toastH=-1,toastRO=null,toastlar=[];
  function toastOlc(){
    var h=0;for(var i=0;i<toastlar.length;i++){var t=toastlar[i];if(t.isConnected&&!t.hidden&&(!t.classList.contains('st-toast')||t.classList.contains('acik'))){var b=t.getBoundingClientRect().height;if(b>h)h=b}}
    h=Math.ceil(h);if(h===toastH)return;toastH=h;r.style.setProperty('--toast-h',h+'px');
  }
  function toastBul(){
    if(!window.ResizeObserver)return;
    var l=d.querySelectorAll('.ck-toast-bolge,#toast.st-toast');
    for(var i=0;i<l.length;i++)if(toastlar.indexOf(l[i])<0){toastlar.push(l[i]);if(!toastRO)toastRO=new ResizeObserver(toastOlc);toastRO.observe(l[i]);if(window.MutationObserver&&l[i].classList.contains('st-toast'))new MutationObserver(toastOlc).observe(l[i],{attributes:true,attributeFilter:['class','hidden']})}
  }
  function toastIzle(){
    if(!d.body||!window.ResizeObserver)return;
    toastBul();
    if(window.MutationObserver)new MutationObserver(function(k){for(var i=0;i<k.length;i++)if(k[i].addedNodes.length){toastBul();return}}).observe(d.body,{childList:true});
  }

  /* gbux10 perde: body[data-korumali]'da perde oturum çözülünce kalkar ([data-oturum] açılır ya da #icerik aria-busy kalkar). Gecikmede
     PERDE_EN'de içerik alanında görünür bir şey varsa, yoksa PERDE_SON'da (boot.css --acilis-guvenlik) kalkar. Öteki sayfalarda hemen. */
  var PERDE_EN=2500,PERDE_SON=3500;
  function perdeKaldir(){
    if(r.classList.contains('pn-hazir'))return;r.classList.add('pn-hazir');
    var acl=d.querySelector('.pn-acilis');if(acl){acl.setAttribute('aria-busy','false');setTimeout(function(){acl.hidden=true},150)}
  }
  function icerikVar(ic){
    if(!ic)return false;var l=ic.querySelectorAll('h1,h2,h3,p,li,a,button,.ck-iskelet');
    for(var i=0;i<l.length;i++){var b=l[i].getBoundingClientRect();if(b.width>2&&b.height>2)return true}
    return false;
  }
  function perdeBekle(){
    var o=d.body&&d.body.hasAttribute('data-korumali')?d.querySelector('.st-ust [data-oturum]')||d.querySelector('[data-oturum]'):null;
    if(!o||!o.hidden||!d.querySelector('.pn-acilis')){perdeKaldir();return}
    var ic=d.getElementById('icerik'),mesgul=!!ic&&ic.getAttribute('aria-busy')==='true',mo=null,ar=null,z1=null,z2=null;
    var simdi=function(){return window.performance&&performance.now?performance.now():0};
    /* klavye: perde dururken ilk tuş perdeyi kaldırır, odak perdenin arkasında kalmaz (WCAG 2.4.11) */
    var tus=function(){bitir()};
    var bitir=function(){if(mo)mo.disconnect();if(ar)clearInterval(ar);clearTimeout(z1);clearTimeout(z2);d.removeEventListener('keydown',tus,true);perdeKaldir()};
    var bak=function(){if(!o.hidden||(mesgul&&ic.getAttribute('aria-busy')!=='true'))bitir()};
    d.addEventListener('keydown',tus,true);
    if(window.MutationObserver){mo=new MutationObserver(bak);mo.observe(o,{attributes:true,attributeFilter:['hidden']});if(mesgul)mo.observe(ic,{attributes:true,attributeFilter:['aria-busy']})}
    else ar=setInterval(bak,100);
    z1=setTimeout(function(){if(icerikVar(ic))bitir()},Math.max(0,PERDE_EN-simdi()));
    z2=setTimeout(bitir,Math.max(0,PERDE_SON-simdi()));
  }
  /* gbux10 perde son */

  function hazir(){
    perdeBekle();
    try{if(window.performance&&performance.mark&&!performance.getEntriesByName('panel-hazir').length)performance.mark('panel-hazir')}catch(e){}
    var once=function(){var y=window.ckYukle||ckYukle;for(var ad in y.MOD_V)if(Object.prototype.hasOwnProperty.call(y.MOD_V,ad))y.on(ad)};
    if(window.requestIdleCallback)requestIdleCallback(once,{timeout:1500});else setTimeout(once,300);
  }

  function kur(){
    try{
      if(cssEklendi&&cssLink.parentNode===d.head&&d.head.lastElementChild!==cssLink)d.head.appendChild(cssLink);
      favicon();logo();bant();cerezDcl();toastIzle();
      var b=dugme();
      var hedef=b&&d.getElementById(b.getAttribute('aria-controls')||'');
      if(hedef){
        if(hedef.classList.contains('st-rail')){railKur(b,hedef);ipucuKur(hedef)}
        else if(hedef.classList.contains('araclar'))araclarKur(b,hedef);
      }
    }finally{hazir()}
  }

  if(d.body)cerez();
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',kur);else kur();
})();

/* gbux10 balon: hak balonu sayfanın tek birincil düğmesini örtmez. Açılmadan (dokunma, tıklama, fare, odak) varsayılan yerinde ölçülür;
   [data-ck-birincil] ile kesişirse #hak-k data-balon-yer alır (≤520 "alt": alt çubuğun üstü; geniş "yan": hapın başı). Yeni yer de
   örtüyor ya da ekrana sığmıyorsa varsayılan kalır. Metin ve aç/kapa hak-cip.js'te; yer kuralları studyo.css'te. */
(function(){
  'use strict';
  if(window.smcBalonYer)return;
  var d=document,dar=window.matchMedia?window.matchMedia('(max-width:520px)'):{matches:false};
  function kes(a,b){return a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom}
  function sigar(a){return a.left>=0&&a.top>=0&&a.right<=window.innerWidth&&a.bottom<=window.innerHeight}
  function yer(){
    var k=d.getElementById('hak-k'),b=d.getElementById('hak-balon');if(!k||!b)return '';
    k.removeAttribute('data-balon-yer');
    var x=d.querySelector('main#icerik [data-ck-birincil]')||(window.smcBirincil&&window.smcBirincil());
    if(!x||!x.getClientRects().length)return '';
    var bx=x.getBoundingClientRect();if(!kes(b.getBoundingClientRect(),bx))return '';
    var y=dar.matches?'alt':'yan';k.setAttribute('data-balon-yer',y);
    var r=b.getBoundingClientRect();if(kes(r,bx)||!sigar(r)){k.removeAttribute('data-balon-yer');return ''}
    return y;
  }
  /* açıkken seçilen yer korunur (kaydırmada alt↔üst zıplamaz): yalnız artık birincili örtüyor ya da ekrana sığmıyorsa yeniden ölçülür */
  function koru(){
    var k=d.getElementById('hak-k'),b=d.getElementById('hak-balon');if(!k||!b)return '';
    var y=k.getAttribute('data-balon-yer');if(!y)return yer();
    var x=d.querySelector('main#icerik [data-ck-birincil]')||(window.smcBirincil&&window.smcBirincil()),r=b.getBoundingClientRect();
    if(sigar(r)&&!(x&&x.getClientRects().length&&kes(r,x.getBoundingClientRect())))return y;
    return yer();
  }
  var plan=0;
  function acik(){var k=d.getElementById('hak-k');return !!k&&(k.classList.contains('acik')||k.matches(':hover,:focus-within'))}
  function sonra(f){return function(){if(plan||!acik())return;plan=1;(window.requestAnimationFrame||setTimeout)(function(){plan=0;f()})}}
  function basla(){
    var k=d.getElementById('hak-k'),p=d.getElementById('hak'),b=d.getElementById('hak-balon');if(!k||!p)return;
    p.addEventListener('pointerdown',yer);p.addEventListener('focus',yer);p.addEventListener('click',yer);k.addEventListener('mouseenter',yer);
    window.addEventListener('resize',sonra(yer));window.addEventListener('scroll',sonra(koru),{passive:true});
    /* açıkken metin değişirse (kota yenilendi) boy değişir: yer yeniden denetlenir */
    if(b&&window.ResizeObserver)new ResizeObserver(sonra(koru)).observe(b);
  }
  window.smcBalonYer=yer;
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',basla);else basla();
})();

(function(){
  'use strict';
  if(window.smcBirincil)return;
  var d=document;
  var SIRA=['.st-uret','[data-birincil]','.btn-ana','form [type="submit"]','[data-birincil-yedek]'];
  function hepsi(s,k){return Array.prototype.slice.call((k||d).querySelectorAll(s))}
  function aday(x){
    if((x.classList.contains('btn-ink')&&!x.hasAttribute('data-birincil-yedek'))||x.closest('dialog,[role="dialog"],[role="alertdialog"],[hidden],[aria-hidden="true"],[inert]'))return false;

    if((x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true')return false;
    if(x.closest('.cms-kilitli,.ck-kilitli,fieldset[disabled]'))return false;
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
