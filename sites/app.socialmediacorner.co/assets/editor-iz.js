/* editor-iz.js?v=f3 — SMC Editör E6b: görsel zaman çizelgesi (window.smcEditorIz).
   - Süreyle orantılı klip blokları (en dar blok 24 px), küçük resim şeridi ya da tür simgesi, "2 · 7,6 sn" etiketi, AI Video sahne etiketi
   - Etkin klipte kırpma tutamakları (12 px görünür, 44 px dokunma alanı; role=slider; ok ±0,1 sn, Shift ±1 sn, Home/End kaynak sınırı),
     sürüklerken hayalet + balon, oynatma başına ve komşu sınırlara 8 px mıknatıs (Alt kapatır); bir sürükleme = bir geri alma adımı
   - Oynatma başı (çizgi + sürüklenebilir tutamak; ok ±1 kare, Shift ±1 sn), cetvele / boş şeride tıklayınca atlar
   - Seçim: tıkla, Shift+tıkla aralık, Cmd/Ctrl+tıkla ekle/çıkar; klavyede ok, Shift+ok, Alt+ok taşı, Delete sil, , . kare
   - Sıralama: fareyle sürükle, dokunmada 300 ms basılı tut; bırakma çizgisi
   - Yakınlaştırma: Sığdır (varsayılan), − / +, Ctrl/Cmd + tekerlek, iki parmak
   Proje sözleşmesine alan eklemez; seçim, ölçek ve oynatma başı yalnız istemcide. Ağ isteği, innerHTML, eval yoktur.
   Bu dosya yüklenmezse editor.js eski liste çizimini (#ed-cizelge düğmeleri) kullanır. Geometri editor-cizelge.js (C.izDuzen vb.).
   f2 (UX adım 7): metin öğeleri kliplerin altında SALT GÖRÜNÜR ince bir şeritte (başlangıç–bitiş; aria-hidden, işaretçi olayı yok;
   sürükleme/kırpma Kademe 3). ciz({metinler}) ile gelir; konum klip geometrisiyle aynı (C.izKonum), çakışan metinler en çok 3 alt
   satıra dağılır (metinSerit, saf); sığmayanlar 4. (taşma) satırına, orada çakışanlar tek "+n" parçasına — parçalar üst üste binmez.
   Proje sözleşmesi ve sunucu değişmez; ekran okuyucu bilgiyi Metin sekmesindeki sürgülerden alır. */
(function(kok){
  'use strict';
  var M={
    tr:{
      iz:'Zaman çizelgesi',
      video:'video',
      gorsel:'görsel',
      sn_kisa:'sn',
      blok:'Klip {i} / {n}, {tur}, başlangıç {bas}, {s} saniye',
      tut_metin_bas:'Başlangıç {s} saniye',
      tut_metin_bit:'Bitiş {s} saniye',
      tut_metin_sure:'Süre {s} saniye',
      tut_ad_bas:'Klip {i} başlangıcını kırp',
      tut_ad_bit:'Klip {i} bitişini kırp',
      tut_ad_sure:'Klip {i} süresini ayarla',
      bas_ad:'Oynatma başı',
      bas_metin:'{t} / {top}',
      yakin:'Yakınlaştır',
      uzak:'Uzaklaştır',
      sigdir:'Sığdır',
      olcek_grup:'Zaman çizelgesi ölçeği',
      iz_ipucu:'Ok tuşlarıyla klipler arasında gezin. Shift+ok aralık seçer, Alt+ok klibi taşır, Delete siler, virgül ve nokta bir kare ileri geri gider. Kırpma tutamaklarında ok 0,1 saniye, Shift+ok 1 saniye.',
      birak:'Buraya eklenecek',
      sec_n:'{n} klip seçili',
      kirpildi:'{m}'
    },
    en:{
      iz:'Timeline',
      video:'video',
      gorsel:'image',
      sn_kisa:'s',
      blok:'Clip {i} of {n}, {tur}, starts {bas}, {s} seconds',
      tut_metin_bas:'Start {s} seconds',
      tut_metin_bit:'End {s} seconds',
      tut_metin_sure:'Duration {s} seconds',
      tut_ad_bas:'Trim the start of clip {i}',
      tut_ad_bit:'Trim the end of clip {i}',
      tut_ad_sure:'Set the duration of clip {i}',
      bas_ad:'Playhead',
      bas_metin:'{t} of {top}',
      yakin:'Zoom in',
      uzak:'Zoom out',
      sigdir:'Fit',
      olcek_grup:'Timeline zoom',
      iz_ipucu:'Use the arrow keys to move between clips. Shift+arrow selects a range, Alt+arrow moves the clip, Delete removes it, comma and period step one frame. On trim handles, arrows move 0.1 seconds and Shift+arrow 1 second.',
      birak:'Will be added here',
      sec_n:'{n} clips selected',
      kirpildi:'{m}'
    }
  };
  function metin(dil,k,p){
    var s=(M[dil]||M.tr)[k];if(s==null)s=M.tr[k];if(s==null)s=k;
    if(p)for(var a in p)if(Object.prototype.hasOwnProperty.call(p,a))s=s.split('{'+a+'}').join(String(p[a]));
    return s;
  }
  var KARE=1/30,PAD=12,DAR=72,ET_MIN=56,UY_MIN=96;
  var URL_OK=/^(blob:|https:)[^"\\\s()]*$/;

  /* ---- saf yardımcılar (Node testine açık) ---- */
  function sayi(x){return typeof x==='number'&&isFinite(x)}
  function sayiMetin(x,dil){var s=(Math.round((sayi(x)?x:0)*10)/10).toFixed(1);return dil==='en'?s:s.replace('.',',')}
  function sureMetin(x,dil){return sayiMetin(x,dil)+' '+metin(dil,'sn_kisa')}
  function zamanMetin(t,dil,C){var s=C&&typeof C.sureBicim==='function'?C.sureBicim(t):sayiMetin(t,'en');return dil==='en'?s:s.replace('.',',')}
  function etiketKisalt(s,n){
    if(typeof s!=='string')return '';var a=Array.from(s.replace(/\s+/g,' ').trim());n=sayi(n)&&n>=1?Math.floor(n):1;
    return a.length<=n?a.join(''):a.slice(0,Math.max(1,n-1)).join('')+'…';
  }
  function blokEtiket(i,sure,dil,dar){return dar?String(i+1):(i+1)+' · '+sureMetin(sure,dil)}
  function blokAria(o){
    o=o||{};var dil=o.dil==='en'?'en':'tr';
    var s=metin(dil,'blok',{i:(o.i|0)+1,n:o.n|0,tur:metin(dil,o.tur==='gorsel'?'gorsel':'video'),bas:sayiMetin(o.bas,dil),s:sayiMetin(o.sure,dil)});
    if(o.etiket)s+=', '+o.etiket;
    if(o.uyari)s+='. '+o.uyari;
    return s;
  }
  function tutMetin(kenar,t,dil){return metin(dil,'tut_metin_'+(kenar==='sure'?'sure':kenar==='bit'?'bit':'bas'),{s:sayiMetin(t,dil)})}
  function balonMetin(bas,bit,dil,C){
    var b=sayi(bas)?bas:0,e=sayi(bit)?bit:b;
    return zamanMetin(b,dil,C)+' – '+zamanMetin(e,dil,C)+' ('+sureMetin(Math.max(0,e-b),dil)+')';
  }
  var ADIMLAR=[0.1,0.2,0.5,1,2,5,10,15,30,60,120,300,600];
  function cetvelAdim(olcek){
    if(!sayi(olcek)||olcek<=0)return ADIMLAR[ADIMLAR.length-1];
    for(var i=0;i<ADIMLAR.length;i++)if(ADIMLAR[i]*olcek>=64)return ADIMLAR[i];
    return ADIMLAR[ADIMLAR.length-1];
  }
  function siraliTekil(a){
    var g={},r=[];for(var i=0;i<a.length;i++)if(!g[a[i]]){g[a[i]]=1;r.push(a[i])}
    return r.sort(function(x,y){return x-y});
  }
  /* Seçim: kip 'tek' | 'ekle' (Cmd/Ctrl: aç/kapa; boş kalmaz) | 'aralik' (Shift: capa..i). Sıralı, tekrarsız indeks dizisi. */
  function secimGuncelle(secili,i,kip,capa,n){
    n=n|0;if(!(Number.isInteger(i)&&i>=0&&i<n))return Array.isArray(secili)?siraliTekil(secili.filter(function(x){return Number.isInteger(x)&&x>=0&&x<n})):[];
    var s=Array.isArray(secili)?secili.filter(function(x){return Number.isInteger(x)&&x>=0&&x<n}):[];
    if(kip==='ekle'){
      var var_=s.indexOf(i)>=0,r=var_?s.filter(function(x){return x!==i}):s.concat([i]);
      return r.length?siraliTekil(r):[i];
    }
    if(kip==='aralik'&&Number.isInteger(capa)&&capa>=0&&capa<n){
      var a=Math.min(capa,i),b=Math.max(capa,i),y=[];for(var j=a;j<=b;j++)y.push(j);return y;
    }
    return [i];
  }
  /* f2: metin şeridi — [{i, x, w, sira[, fazla]}] (blok koordinatı). Bitiş toplam süreyle kırpılır, toplamdan sonra başlayan metin çizilmez.
     Çakışanlar başlangıç sırasıyla ilk boş alt satıra (en çok SERIT_SIRA). Yer kalmayanlar taşma satırına (sira=SERIT_SIRA) iner;
     orada birbirine binenler tek parçada birleşir: {i: ilk metin, x, w: birleşik aralık, fazla: kaç metin} → "+n". Hiçbir parça
     başka bir parçanın üstüne binmez. */
  var SERIT_SIRA=3,SERIT_EN_DAR=6;
  function metinSerit(duzen,metinler,C,enCok){
    var n=Array.isArray(duzen)?duzen.length:0;if(!n||!Array.isArray(metinler)||!C||typeof C.izKonum!=='function')return [];
    var top=duzen[n-1].bas+duzen[n-1].sure,max=enCok>0?enCok:SERIT_SIRA,son=[],r=[],tas=[];
    var l=metinler.map(function(m,i){return {i:i,bas:m&&sayi(m.bas)?Math.max(0,m.bas):0,bit:m&&sayi(m.bas)&&sayi(m.sure)?Math.max(0,m.bas)+Math.max(0,m.sure):0}})
      .filter(function(x){return x.bas<top-1e-9&&x.bit>x.bas})
      .sort(function(a,b){return a.bas-b.bas||a.i-b.i});
    function parca(i,bas,bit,sira){var x1=C.izKonum(duzen,bas),x2=C.izKonum(duzen,bit);return {i:i,x:x1,w:Math.max(SERIT_EN_DAR,x2-x1),sira:sira}}
    l.forEach(function(x){
      var bit=Math.min(x.bit,top),sira=-1;
      for(var j=0;j<son.length;j++)if(son[j]<=x.bas+1e-9){sira=j;break}
      if(sira<0&&son.length<max)sira=son.length;
      if(sira<0){tas.push({i:x.i,bas:x.bas,bit:bit});return}
      son[sira]=bit;r.push(parca(x.i,x.bas,bit,sira));
    });
    // taşma satırı: başlangıç sırasıyla gelir; çakışan ardışıklar tek kümede
    var k=null;
    function kapat(){if(!k)return;var p=parca(k.i,k.bas,k.bit,max);if(k.n>1)p.fazla=k.n;r.push(p);k=null}
    tas.forEach(function(x){
      if(k&&x.bas<k.bit-1e-9){k.bit=Math.max(k.bit,x.bit);k.n++;if(x.i<k.i)k.i=x.i;return}
      kapat();k={i:x.i,bas:x.bas,bit:x.bit,n:1};
    });
    kapat();
    return r.sort(function(a,b){return a.i-b.i});
  }
  /* Bırakma sırası: px (blok koordinatı) hangi iki bloğun arasına düşüyor -> 0..n */
  function araSira(duzen,px){
    if(!Array.isArray(duzen))return 0;
    for(var i=0;i<duzen.length;i++)if(px<duzen[i].x+duzen[i].w/2)return i;
    return duzen.length;
  }
  /* Taşıma hedefi (C.tasi(from, to) için): bırakma sırası kaynaktan sonraysa bir eksik */
  function tasimaHedef(duzen,px,from){var s=araSira(duzen,px);return s>from?s-1:s}

  /* ---- DOM ---- */
  function kur(belge,o){
    var d=belge,C=o&&o.C;if(!d||!C||typeof C.izDuzen!=='function')return null;
    var dil=o.dil==='en'?'en':'tr',IZ=C.IZ||{MIN:0.5,MAX:200,EN_KUCUK:24,YAPIS_PX:8},SB=C.SABIT||{MIN_SURE:0.1,GORSEL_MAX:60};
    function T(k,p){return metin(dil,k,p)}
    function el(tag,cls,txt,ozn){
      var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
      if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
      return x;
    }
    function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
    function px(x){return (Math.round(x*100)/100)+'px'}
    function duyur(m){if(m&&typeof o.duyur==='function')o.duyur(m)}

    var k0=el('div','iz');
    var ust=el('div','iz-ust',null,{role:'group','aria-label':T('olcek_grup')});
    var uzakB=dugme('btn btn-cizgi btn-kucuk iz-olc','−',{'aria-label':T('uzak'),title:T('uzak')});
    var sigB=dugme('btn btn-cizgi btn-kucuk iz-olc iz-olc--sig',T('sigdir'),{'aria-pressed':'true'});
    var yakinB=dugme('btn btn-cizgi btn-kucuk iz-olc','+',{'aria-label':T('yakin'),title:T('yakin')});
    ust.appendChild(uzakB);ust.appendChild(sigB);ust.appendChild(yakinB);
    var ipucu=el('p','sr',T('iz_ipucu'),{id:'iz-ipucu'});
    var kay=el('div','iz-kay');
    var ic=el('div','iz-ic');
    var cetvel=el('div','iz-cetvel',null,{'aria-hidden':'true'});
    var serit=el('div','iz-serit');
    var ol=el('ol','ed-cizelge iz-ol',null,{id:'ed-cizelge',role:'listbox','aria-multiselectable':'true','aria-orientation':'horizontal',
      'aria-label':T('iz'),'aria-describedby':'ed-cizelge-ipucu iz-ipucu'});
    var hayalet=el('div','iz-hayalet',null,{'aria-hidden':'true'});hayalet.hidden=true;
    function tutYap(kenar){var t=el('div','iz-tut iz-tut--'+kenar,null,{role:'slider',tabindex:'0','aria-orientation':'horizontal','data-ed6-bosluk':'1','data-kenar':kenar});t.hidden=true;return t}
    var tBas=tutYap('bas'),tBit=tutYap('bit');
    var ekle=el('div','iz-ekle',null,{'aria-hidden':'true'});ekle.appendChild(el('span','iz-ekle-m',T('birak')));ekle.hidden=true;
    serit.appendChild(hayalet);serit.appendChild(ol);serit.appendChild(tBas);serit.appendChild(tBit);serit.appendChild(ekle);
    var oynat=el('div','iz-oynat');
    var oynatT=el('div','iz-oynat-t',null,{role:'slider',tabindex:'0','aria-label':T('bas_ad'),'aria-orientation':'horizontal','data-ed6-bosluk':'1','aria-valuemin':'0'});
    oynat.appendChild(oynatT);
    var balon=el('div','iz-balon',null,{'aria-hidden':'true'});balon.hidden=true;
    var mSerit=el('div','iz-metin',null,{'aria-hidden':'true'});mSerit.hidden=true;
    ic.appendChild(cetvel);ic.appendChild(serit);ic.appendChild(mSerit);ic.appendChild(oynat);ic.appendChild(balon);
    kay.appendChild(ic);
    k0.appendChild(ust);k0.appendChild(ipucu);k0.appendChild(kay);
    k0.hidden=true;

    var st={mt:[],kl:[],sec:[],aktif:-1,t:0,olcek:40,sigdir:true,duzen:[],capa:-1,suruk:null,bekleyen:null,yut:false,kucuk:{}};
    var bloklar=[],cetvelAnahtar='';

    function gecerli(i){return Number.isInteger(i)&&i>=0&&i<st.kl.length}
    function turu(x){return x&&x.tur==='gorsel'?'gorsel':'video'}
    function toplam(){var n=st.duzen.length;return n?st.duzen[n-1].bas+st.duzen[n-1].sure:0}
    function genis(){return Math.max(0,kay.clientWidth-2*PAD)}
    function sigdirOlcek(){return C.olcekSigdir(C.toplamSure(st.kl),genis()||320)}
    function icX(clientX){return clientX-ic.getBoundingClientRect().left-PAD}

    /* küçük resim: kaynak başına bir istek (V.blobUrl kendi önbelleğinden döner); gelince aynı kaynaklı blokları günceller */
    function kucukIste(){
      if(typeof o.kucukUrl!=='function')return;
      var gorulen={};
      st.kl.forEach(function(x){
        var kn=x&&typeof x.kaynak==='string'?x.kaynak:'';if(!kn||gorulen[kn])return;gorulen[kn]=1;
        var p=null;try{p=o.kucukUrl(x)}catch(_){p=null}
        if(!p||typeof p.then!=='function')return;
        p.then(function(u){
          if(typeof u!=='string'||!URL_OK.test(u)||st.kucuk[kn]===u)return;
          st.kucuk[kn]=u;bloklar.forEach(function(li,i){if(st.kl[i]&&st.kl[i].kaynak===kn)kucukUygula(li,kn)});
        },function(){});
      });
    }
    function kucukUygula(li,kn){
      var sp=li.firstChild,u=st.kucuk[kn];
      if(u){sp.style.setProperty('--iz-k','url("'+u+'")');sp.classList.add('iz-k--var')}
      else{sp.style.removeProperty('--iz-k');sp.classList.remove('iz-k--var')}
    }

    function blokYap(){
      var li=el('li','iz-blok',null,{role:'option','data-ed6-bosluk':'1',tabindex:'-1'});
      li.appendChild(el('span','iz-k',null,{'aria-hidden':'true'}));
      li.appendChild(el('span','iz-blok-m',null,{'aria-hidden':'true'}));
      li.appendChild(el('span','ed-klip-e ck-kes iz-et',null,{'aria-hidden':'true'}));
      li.appendChild(el('span','ed6-rozet iz-uy',null,{'aria-hidden':'true'}));
      return li;
    }
    function blokGuncelle(li,i){
      var x=st.kl[i],b=st.duzen[i],tur=turu(x),n=st.kl.length,sp=li.firstChild;
      var et=typeof o.etiket==='function'?o.etiket(x):'',uy=typeof o.uyari==='function'?o.uyari(x,i):null;
      li.style.setProperty('--iz-x',px(PAD+b.x));li.style.setProperty('--iz-bw',px(b.w));
      li.classList.toggle('iz-blok--gorsel',tur==='gorsel');
      var sec=st.sec.indexOf(i)>=0;
      li.setAttribute('aria-selected',sec?'true':'false');
      li.classList.toggle('iz-blok--aktif',i===st.aktif);
      li.setAttribute('tabindex',i===(gecerli(st.aktif)?st.aktif:0)?'0':'-1');
      var ar=blokAria({i:i,n:n,tur:tur,etiket:et,bas:b.bas,sure:b.sure,uyari:uy,dil:dil});
      li.setAttribute('aria-label',ar);li.title=ar;
      if(li.getAttribute('data-tur')!==tur){
        li.setAttribute('data-tur',tur);while(sp.firstChild)sp.removeChild(sp.firstChild);
        if(typeof o.ikon==='function'){var ik=o.ikon(tur);if(ik)sp.appendChild(ik)}
      }
      kucukUygula(li,x&&x.kaynak);
      li.children[1].textContent=blokEtiket(i,b.sure,dil,b.w<DAR);
      var es=li.children[2];
      if(et&&b.w>=ET_MIN){es.hidden=false;es.textContent=etiketKisalt(et,Math.max(4,Math.floor(b.w/8)));es.title=et}
      else{es.hidden=true;es.textContent='';es.removeAttribute('title')}
      var us=li.children[3];
      if(uy&&b.w>=UY_MIN){us.hidden=false;us.textContent=uy}else{us.hidden=true;us.textContent=''}
    }
    function cetvelCiz(){
      var top=toplam(),adim=cetvelAdim(st.olcek),say=top/adim;
      for(var j=0;say>600&&j<ADIMLAR.length;j++){if(ADIMLAR[j]>adim){adim=ADIMLAR[j];say=top/adim}}
      var anahtar=st.olcek+':'+top+':'+st.duzen.length+':'+(st.duzen.length?izGen():0);
      if(anahtar===cetvelAnahtar)return;cetvelAnahtar=anahtar;
      while(cetvel.firstChild)cetvel.removeChild(cetvel.firstChild);
      for(var t=0,i=0;t<=top+1e-9&&i<=600;i++,t=Math.round(i*adim*1000)/1000){
        var c=el('span','iz-cetvel-c');c.style.setProperty('--iz-x',px(PAD+C.izKonum(st.duzen,t)));
        var s=C.sureBicim(t);if(adim>=1)s=s.replace(/\.\d$/,'');else if(dil!=='en')s=s.replace('.',',');
        c.appendChild(el('span','iz-cetvel-m',s));cetvel.appendChild(c);
      }
    }
    function izGen(){return C.izGenislik(st.duzen)}
    function tutYerlestir(){
      var a=st.aktif,x=st.kl[a],b=st.duzen[a];
      if(!x||!b||st.sec.length>1){tBas.hidden=true;tBit.hidden=true;return}
      var gorsel=turu(x)==='gorsel';
      tBas.hidden=gorsel;tBit.hidden=false;
      tBas.style.setProperty('--iz-x',px(PAD+b.x));tBit.style.setProperty('--iz-x',px(PAD+b.x+b.w));
      tutAria(tBas,'bas',x,a);tutAria(tBit,gorsel?'sure':'bit',x,a);
    }
    function tutAria(t,kenar,x,a){
      var v,mn,mx;
      if(kenar==='sure'){v=C.klipSure(x);mn=SB.MIN_SURE;mx=SB.GORSEL_MAX}
      else if(kenar==='bas'){v=x.bas;mn=0;mx=Math.max(0,x.bit-SB.MIN_SURE)}
      else{v=x.bit;mn=x.bas+SB.MIN_SURE;mx=sayi(x.sure)&&x.sure>0?x.sure:Math.max(x.bit,mn)}
      t.setAttribute('aria-label',T('tut_ad_'+kenar,{i:a+1}));
      t.setAttribute('aria-valuemin',String(Math.round(mn*1000)/1000));t.setAttribute('aria-valuemax',String(Math.round(mx*1000)/1000));
      t.setAttribute('aria-valuenow',String(Math.round(v*1000)/1000));t.setAttribute('aria-valuetext',tutMetin(kenar,v,dil));
    }
    function oynatYerlestir(){
      var top=toplam(),t=Math.max(0,Math.min(sayi(st.t)?st.t:0,top));
      oynat.style.setProperty('--iz-x',px(PAD+C.izKonum(st.duzen,t)));
      oynatT.setAttribute('aria-valuemax',String(Math.round(top*1000)/1000));
      oynatT.setAttribute('aria-valuenow',String(Math.round(t*1000)/1000));
      oynatT.setAttribute('aria-valuetext',T('bas_metin',{t:zamanMetin(t,dil,C),top:zamanMetin(top,dil,C)}));
    }
    function olcekDugmeleri(){
      sigB.setAttribute('aria-pressed',st.sigdir?'true':'false');
      uzakB.disabled=st.olcek<=IZ.MIN+1e-9;yakinB.disabled=st.olcek>=IZ.MAX-1e-9;
    }
    function duzenle(){
      st.duzen=C.izDuzen(st.kl,st.olcek,IZ.EN_KUCUK);
      ic.style.setProperty('--iz-w',px(izGen()+2*PAD));
      var n=st.kl.length;
      while(bloklar.length>n){var z=bloklar.pop();if(z.parentNode)z.parentNode.removeChild(z)}
      for(var i=0;i<n;i++){if(!bloklar[i]){bloklar[i]=blokYap();ol.appendChild(bloklar[i])}blokGuncelle(bloklar[i],i)}
      cetvelCiz();tutYerlestir();oynatYerlestir();olcekDugmeleri();metinCiz();
    }
    /* f2: metin şeridi (salt görünür). Span'ler yeniden kullanılır; konum ve genişlik CSS değişkeniyle (CSP: style özniteliği yok) */
    var mParca=[];
    function metinCiz(){
      var l=st.kl.length?metinSerit(st.duzen,st.mt,C):[],sira=0;
      while(mParca.length>l.length){var z=mParca.pop();if(z.parentNode)z.parentNode.removeChild(z)}
      l.forEach(function(x,j){
        var sp=mParca[j];if(!sp){sp=el('span','iz-metin-b');mParca[j]=sp;mSerit.appendChild(sp)}
        var m=st.mt[x.i],tx=x.fazla?'+'+x.fazla:(m&&typeof m.metin==='string'?m.metin:'');if(sp.textContent!==tx)sp.textContent=tx;
        sp.classList.toggle('iz-metin-b--fazla',!!x.fazla);
        sp.style.setProperty('--iz-x',px(PAD+x.x));sp.style.setProperty('--iz-bw',px(x.w));sp.style.setProperty('--iz-sira',String(x.sira));
        if(x.sira+1>sira)sira=x.sira+1;
      });
      mSerit.style.setProperty('--iz-ms',String(Math.max(1,sira)));
      mSerit.hidden=!l.length;
    }
    function ciz(durum){
      if(st.suruk){st.bekleyen=durum;return}
      durum=durum||{};
      st.kl=Array.isArray(durum.klipler)?durum.klipler:[];
      st.mt=Array.isArray(durum.metinler)?durum.metinler:[];
      st.sec=(Array.isArray(durum.secili)?durum.secili:[]).filter(gecerli);
      st.aktif=gecerli(durum.aktif)?durum.aktif:-1;
      if(st.aktif>=0&&st.sec.indexOf(st.aktif)<0)st.sec.push(st.aktif);
      if(!gecerli(st.capa)||st.sec.length<=1)st.capa=st.aktif;
      if(sayi(durum.t))st.t=durum.t;
      k0.hidden=!st.kl.length;
      if(!st.kl.length){while(bloklar.length){var z=bloklar.pop();if(z.parentNode)z.parentNode.removeChild(z)}st.duzen=[];tBas.hidden=true;tBit.hidden=true;metinCiz();return}
      if(st.sigdir)st.olcek=sigdirOlcek();
      duzenle();kucukIste();
      if(durum.odakla)odakla();
    }
    function odakla(){var li=bloklar[st.aktif];if(li){li.focus();return true}return false}
    function zaman(t){
      if(!sayi(t))return;st.t=t;if(!st.kl.length)return;oynatYerlestir();
      if(st.suruk)return;
      var x=PAD+C.izKonum(st.duzen,t),sl=kay.scrollLeft,w=kay.clientWidth;
      if(w>0&&(x<sl||x>sl+w-PAD))kay.scrollLeft=Math.max(0,x-w/4);
    }

    /* ---- yakınlaştırma ---- */
    function olcekAyarla(yeni,capaPx,capaT){
      yeni=C.olcekSinirla(yeni);st.sigdir=false;
      if(Math.abs(yeni-st.olcek)<1e-9){olcekDugmeleri();return}
      st.olcek=yeni;duzenle();
      kay.scrollLeft=Math.max(0,PAD+C.izKonum(st.duzen,capaT)-capaPx);
    }
    function basCapa(){
      var x=PAD+C.izKonum(st.duzen,st.t)-kay.scrollLeft,w=kay.clientWidth;
      if(x<0||x>w)x=w/2;return {px:x,t:x===w/2?C.izZaman(st.duzen,kay.scrollLeft+w/2-PAD):st.t};
    }
    yakinB.addEventListener('click',function(){var c=basCapa();olcekAyarla(st.olcek*1.5,c.px,c.t)});
    uzakB.addEventListener('click',function(){var c=basCapa();olcekAyarla(st.olcek/1.5,c.px,c.t)});
    sigB.addEventListener('click',function(){st.sigdir=true;st.olcek=sigdirOlcek();duzenle();kay.scrollLeft=0});
    kay.addEventListener('wheel',function(ev){
      if(!(ev.ctrlKey||ev.metaKey)||!st.kl.length)return;ev.preventDefault();
      var r=kay.getBoundingClientRect(),cp=ev.clientX-r.left,ct=C.izZaman(st.duzen,cp+kay.scrollLeft-PAD);
      olcekAyarla(st.olcek*Math.exp(-ev.deltaY*0.002),cp,ct);
    },{passive:false});
    var kis=null;
    function dokunMesafe(ts){var a=ts[0],b=ts[1];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
    kay.addEventListener('touchstart',function(ev){
      if(ev.touches.length===2&&!st.suruk){var r=kay.getBoundingClientRect(),cp=(ev.touches[0].clientX+ev.touches[1].clientX)/2-r.left;
        kis={m:dokunMesafe(ev.touches),o:st.olcek,px:cp,t:C.izZaman(st.duzen,cp+kay.scrollLeft-PAD)}}
    },{passive:true});
    kay.addEventListener('touchmove',function(ev){
      // 'aday' (dokunmada basılı tutma beklenirken) iptal edilmez: ilk touchmove iptal edilirse iOS/Android o jestin kaydırmasını hiç başlatmaz
      if(st.suruk){if(st.suruk.tip!=='aday'&&ev.cancelable)ev.preventDefault();return}
      if(kis&&ev.touches.length===2){if(ev.cancelable)ev.preventDefault();var m=dokunMesafe(ev.touches);if(kis.m>0)olcekAyarla(kis.o*m/kis.m,kis.px,kis.t)}
    },{passive:false});
    kay.addEventListener('touchend',function(ev){if(ev.touches.length<2)kis=null},{passive:true});
    var ro=typeof kok!=='undefined'&&kok&&typeof kok.ResizeObserver==='function'?new kok.ResizeObserver(function(){
      if(st.sigdir&&st.kl.length&&!st.suruk){var y=sigdirOlcek();if(Math.abs(y-st.olcek)>1e-6){st.olcek=y;duzenle()}}
    }):null;
    if(ro)ro.observe(kay);

    /* ---- oynatma başı ---- */
    function git(t){
      var top=toplam();t=Math.max(0,Math.min(sayi(t)?t:0,top));t=Math.round(t*1000)/1000;
      st.t=t;oynatYerlestir();if(typeof o.git==='function')o.git(t);
    }
    oynatT.addEventListener('keydown',function(ev){
      var k=ev.key,adim=ev.shiftKey?1:KARE,y=null;
      if(k==='ArrowLeft'||k==='ArrowDown')y=st.t-adim;else if(k==='ArrowRight'||k==='ArrowUp')y=st.t+adim;
      else if(k==='PageDown')y=st.t-1;else if(k==='PageUp')y=st.t+1;else if(k==='Home')y=0;else if(k==='End')y=toplam();
      if(y==null)return;ev.preventDefault();ev.stopPropagation();git(y);
    });
    function tarama(ev){
      if(ev.button!==0||!st.kl.length)return;
      ev.preventDefault();
      try{ev.currentTarget.setPointerCapture(ev.pointerId)}catch(_){}
      st.suruk={tip:'tara',id:ev.pointerId,el:ev.currentTarget};
      git(C.izZaman(st.duzen,icX(ev.clientX)));
      if(ev.currentTarget===oynatT)oynatT.focus();
    }
    oynatT.addEventListener('pointerdown',tarama);
    cetvel.addEventListener('pointerdown',tarama);
    serit.addEventListener('pointerdown',function(ev){if(ev.target===serit||ev.target===ol)tarama(ev)});

    /* ---- kırpma tutamakları ---- */
    function kirpUygula(a,kenar,r,devam){
      var x=st.kl[a];if(!x||typeof o.kirp!=='function')return null;
      var d2=kenar==='bas'?{bas:r.bas}:{bit:r.bit};
      return o.kirp(a,d2,kenar==='bas'?'bas':'bit',!!devam);
    }
    function tutKlavye(ev){
      var t=ev.currentTarget,kenar=t.getAttribute('data-kenar'),a=st.aktif,x=st.kl[a];if(!x)return;
      var k=ev.key,adim=ev.shiftKey?1:SB.MIN_SURE,v=kenar==='bas'?x.bas:x.bit,y=null;
      if(k==='ArrowLeft'||k==='ArrowDown')y=v-adim;else if(k==='ArrowRight'||k==='ArrowUp')y=v+adim;
      else if(k==='PageDown')y=v-1;else if(k==='PageUp')y=v+1;
      else if(k==='Home')y=-1e9;
      else if(k==='End'){if(kenar==='bit'&&turu(x)==='video'&&!(sayi(x.sure)&&x.sure>0)){ev.preventDefault();return}y=1e9}
      if(y==null)return;
      ev.preventDefault();ev.stopPropagation();
      var r=C.kirpTutamak(x,kenar,Math.round(y*1000)/1000,x.sure);
      if(r.bas===x.bas&&r.bit===x.bit)return;
      kirpUygula(a,kenar,r,false);
      if(typeof o.kirpBitti==='function')o.kirpBitti();
      var y2=st.kl[a]||x,ad=turu(y2)==='gorsel'?'sure':kenar;
      t.setAttribute('aria-valuetext',tutMetin(ad,ad==='sure'?C.klipSure(y2):ad==='bas'?y2.bas:y2.bit,dil));
    }
    tBas.addEventListener('keydown',tutKlavye);tBit.addEventListener('keydown',tutKlavye);
    function tutBasla(ev){
      if(ev.button!==0)return;var t=ev.currentTarget,kenar=t.getAttribute('data-kenar'),a=st.aktif,x=st.kl[a],b=st.duzen[a];
      if(!x||!b||!(b.sure>0))return;
      ev.preventDefault();ev.stopPropagation();t.focus();
      try{t.setPointerCapture(ev.pointerId)}catch(_){}
      var hedef=[];st.duzen.forEach(function(z){hedef.push(z.x,z.x+z.w)});
      hedef.push(C.izKonum(st.duzen,st.t));
      var kenarPx=kenar==='bas'?b.x:b.x+b.w,kendi=kenarPx;
      hedef=hedef.filter(function(h){return Math.abs(h-kendi)>0.5});
      st.suruk={tip:'kirp',id:ev.pointerId,el:t,kenar:kenar,a:a,x0:x,b0:b,bs:b.w/b.sure,x00:ev.clientX,kenarPx:kenarPx,hedef:hedef,devam:false,son:{bas:x.bas,bit:x.bit}};
      hayalet.style.setProperty('--iz-x',px(PAD+b.x));hayalet.style.setProperty('--iz-hw',px(b.w));hayalet.hidden=false;
      k0.classList.add('iz--kirp');
      kirpGoster(st.suruk,st.suruk.son);
    }
    function kirpGoster(s,r){
      var x0=s.x0,b0=s.b0,li=bloklar[s.a],sure=Math.max(0,r.bit-r.bas),w=Math.max(2,sure*s.bs),xx=b0.x;
      if(s.kenar==='bas')xx=b0.x+(r.bas-x0.bas)*s.bs;
      if(li){li.style.setProperty('--iz-x',px(PAD+xx));li.style.setProperty('--iz-bw',px(w));li.children[1].textContent=blokEtiket(s.a,sure,dil,w<DAR)}
      tBas.style.setProperty('--iz-x',px(PAD+xx));tBit.style.setProperty('--iz-x',px(PAD+xx+w));
      var kx=s.kenar==='bas'?xx:xx+w;
      balon.textContent=balonMetin(r.bas,r.bit,dil,C);balon.hidden=false;
      balon.style.setProperty('--iz-x',px(PAD+kx));
      balon.classList.toggle('iz-balon--sol',kx<80);
      var ad=x0.tur==='gorsel'?'sure':s.kenar;
      s.el.setAttribute('aria-valuenow',String(ad==='bas'?r.bas:ad==='bit'?r.bit:sure));
      s.el.setAttribute('aria-valuetext',tutMetin(ad,ad==='bas'?r.bas:ad==='bit'?r.bit:sure,dil));
    }
    function kirpHareket(s,ev){
      var pxK=s.kenarPx+(ev.clientX-s.x00);
      if(!ev.altKey)pxK=C.yapis(pxK,s.hedef,IZ.YAPIS_PX);
      var dt=(pxK-s.kenarPx)/s.bs,x0=s.x0,v0=s.kenar==='bas'?x0.bas:x0.bit;
      var r=C.kirpTutamak(x0,s.kenar,Math.round((v0+dt)*1000)/1000,x0.sure);
      if(r.bas===s.son.bas&&r.bit===s.son.bit)return;
      s.son=r;kirpUygula(s.a,s.kenar,r,s.devam);s.devam=true;
      kirpGoster(s,r);
    }
    tBas.addEventListener('pointerdown',tutBasla);tBit.addEventListener('pointerdown',tutBasla);

    /* ---- bloklar: seçim, klavye, sıralama ---- */
    function blokIndeks(t){var li=t&&t.closest?t.closest('.iz-blok'):null;return li?bloklar.indexOf(li):-1}
    function secBildir(dizi,i,odak){
      st.capa=dizi.length>1?st.capa:i;
      if(typeof o.sec==='function')o.sec(dizi,i);
      if(odak&&bloklar[i])bloklar[i].focus();
      if(dizi.length>1)duyur(T('sec_n',{n:dizi.length}));
    }
    ol.addEventListener('click',function(ev){
      if(st.yut){st.yut=false;return}
      var i=blokIndeks(ev.target);if(i<0)return;
      var kip=ev.shiftKey?'aralik':(ev.metaKey||ev.ctrlKey)?'ekle':'tek';
      if(kip!=='aralik')st.capa=i;
      var dizi=secimGuncelle(st.sec,i,kip,gecerli(st.capa)?st.capa:i,st.kl.length);
      var akt=dizi.indexOf(i)>=0?i:dizi[dizi.length-1];
      if(kip==='aralik'){if(typeof o.sec==='function')o.sec(dizi,akt);if(dizi.length>1)duyur(T('sec_n',{n:dizi.length}))}
      else secBildir(dizi,akt,false);
    });
    ol.addEventListener('keyup',function(ev){if(ev.key===' '||ev.code==='Space')ev.preventDefault()});
    ol.addEventListener('keydown',function(ev){
      var i=blokIndeks(ev.target);if(i<0)return;var n=st.kl.length,k=ev.key;
      var sol=k==='ArrowLeft',sag=k==='ArrowRight';
      if(ev.altKey&&(sol||sag)){ev.preventDefault();if(typeof o.tasi==='function')o.tasi(i,sol?i-1:i+1);return}
      if(k==='Delete'||k==='Backspace'){ev.preventDefault();if(typeof o.sil==='function')o.sil();return}
      if((ev.ctrlKey||ev.metaKey)&&(k==='a'||k==='A')){ev.preventDefault();var hep=[];for(var h=0;h<n;h++)hep.push(h);
        if(typeof o.sec==='function')o.sec(hep,i);duyur(T('sec_n',{n:n}));return}
      var virgul=ev.code==='Comma'||k===','||k==='<',nokta=ev.code==='Period'||k==='.'||k==='>';
      if((virgul||nokta)&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey){ev.preventDefault();var a=ev.shiftKey?1:KARE;git(st.t+(nokta?a:-a));return}
      if(sol||sag||k==='Home'||k==='End'){
        var y=k==='Home'?0:k==='End'?n-1:(sol?i-1:i+1);if(y<0||y>=n)return;ev.preventDefault();
        if(ev.shiftKey){var c=gecerli(st.capa)?st.capa:i,dz=secimGuncelle(st.sec,y,'aralik',c,n);if(typeof o.sec==='function')o.sec(dz,y);
          if(bloklar[y])bloklar[y].focus();duyur(T('sec_n',{n:dz.length}));return}
        st.capa=y;secBildir([y],y,true);
      }
    });
    function siraTemizle(){
      var s=st.suruk;if(s&&s.li)s.li.classList.remove('iz-blok--tasiniyor');ekle.hidden=true;k0.classList.remove('iz--sira');
    }
    function ekleGoster(sira){
      var n=st.duzen.length,x=n?(sira>=n?izGen():st.duzen[sira].x):0;
      ekle.style.setProperty('--iz-x',px(PAD+x));ekle.hidden=false;
      ekle.classList.toggle('iz-ekle--son',x>izGen()-80&&x>80);
    }
    function siraBasla(s){
      s.tip='sira';s.li.classList.add('iz-blok--tasiniyor');k0.classList.add('iz--sira');
      try{s.li.setPointerCapture(s.id)}catch(_){}
    }
    ol.addEventListener('pointerdown',function(ev){
      var i=blokIndeks(ev.target);if(i<0||ev.button!==0||st.suruk)return;
      var dok=ev.pointerType==='touch'||ev.pointerType==='pen';
      var s={tip:'aday',id:ev.pointerId,i:i,li:bloklar[i],x0:ev.clientX,y0:ev.clientY,dok:dok,zam:null};
      st.suruk=s;
      // fare: hemen yakala ki iz dışında bırakılan pointerup da k0'a gelsin (yoksa 'aday' asılı kalır, iz donar)
      if(!dok){try{s.li.setPointerCapture(ev.pointerId)}catch(_){}}
      if(dok)s.zam=kok&&typeof kok.setTimeout==='function'?kok.setTimeout(function(){
        if(st.suruk!==s||s.tip!=='aday')return;siraBasla(s);
        try{if(kok.navigator&&typeof kok.navigator.vibrate==='function')kok.navigator.vibrate(15)}catch(_){}
        ekleGoster(i);
      },300):null;
    });
    ol.addEventListener('contextmenu',function(ev){if(st.suruk&&st.suruk.dok)ev.preventDefault()});

    /* ortak işaretçi akışı (yakalama hangi öğede olursa olsun k0'a kabarır) */
    k0.addEventListener('pointermove',function(ev){
      var s=st.suruk;if(!s||ev.pointerId!==s.id)return;
      if(s.tip==='tara'){git(C.izZaman(st.duzen,icX(ev.clientX)));return}
      if(s.tip==='kirp'){kirpHareket(s,ev);return}
      if(s.tip==='aday'){
        if(!s.dok&&ev.buttons===0){bitir(ev,true);return}
        var dx=ev.clientX-s.x0,dy=ev.clientY-s.y0,m=Math.hypot(dx,dy);
        if(s.dok){if(m>8){if(s.zam&&kok)kok.clearTimeout(s.zam);st.suruk=null;bekleyenUygula()}return}
        if(m<4)return;siraBasla(s);
      }
      if(s.tip==='sira'){
        ev.preventDefault();
        var r=kay.getBoundingClientRect();
        if(ev.clientX<r.left+32)kay.scrollLeft-=12;else if(ev.clientX>r.right-32)kay.scrollLeft+=12;
        ekleGoster(araSira(st.duzen,icX(ev.clientX)));
      }
    });
    function bitir(ev,iptal){
      var s=st.suruk;if(!s||ev.pointerId!==s.id)return;
      if(s.zam&&kok)kok.clearTimeout(s.zam);
      st.suruk=null;
      if(s.tip==='kirp'){
        hayalet.hidden=true;balon.hidden=true;k0.classList.remove('iz--kirp');
        if(s.devam&&typeof o.kirpBitti==='function')o.kirpBitti();
        if(s.devam){var ad=s.x0.tur==='gorsel'?'sure':s.kenar;duyur(tutMetin(ad,ad==='bas'?s.son.bas:ad==='bit'?s.son.bit:s.son.bit-s.son.bas,dil))}
      }else if(s.tip==='sira'){
        siraTemizle();st.yut=true;
        if(kok&&typeof kok.setTimeout==='function')kok.setTimeout(function(){st.yut=false},0);
        if(!iptal){var h=tasimaHedef(st.duzen,icX(ev.clientX),s.i);bekleyenUygula();
          if(h!==s.i&&typeof o.tasi==='function'){o.tasi(s.i,h);return}}
      }
      bekleyenUygula();
    }
    function bekleyenUygula(){if(st.suruk)return;var b=st.bekleyen;st.bekleyen=null;if(b)ciz(b);else if(st.kl.length)duzenle()}
    k0.addEventListener('pointerup',function(ev){bitir(ev,false)});
    k0.addEventListener('pointercancel',function(ev){bitir(ev,true)});
    k0.addEventListener('lostpointercapture',function(ev){var s=st.suruk;if(s&&ev.pointerId===s.id)bitir(ev,s.tip==='sira'||s.tip==='aday')});
    ol.addEventListener('touchmove',function(ev){if(st.suruk&&st.suruk.tip==='sira'&&ev.cancelable)ev.preventDefault()},{passive:false});

    /* ---- dosya bırakma: konum çizgisi ---- */
    function birakSira(clientX){return st.kl.length?araSira(st.duzen,icX(clientX)):0}
    function birakGoster(clientX){if(clientX==null||!st.kl.length){if(!st.suruk)ekle.hidden=true;return}ekleGoster(birakSira(clientX))}

    function yokEt(){if(ro)ro.disconnect();st.suruk=null;st.bekleyen=null}

    return {k:k0,ol:ol,ciz:ciz,zaman:zaman,odakla:odakla,birakSira:birakSira,birakGoster:birakGoster,yokEt:yokEt};
  }

  var IzA={kur:kur,M:M,metin:metin,KARE:KARE,PAD:PAD,sayiMetin:sayiMetin,sureMetin:sureMetin,zamanMetin:zamanMetin,etiketKisalt:etiketKisalt,
    blokEtiket:blokEtiket,blokAria:blokAria,tutMetin:tutMetin,balonMetin:balonMetin,cetvelAdim:cetvelAdim,secimGuncelle:secimGuncelle,
    araSira:araSira,tasimaHedef:tasimaHedef,metinSerit:metinSerit,SERIT_SIRA:SERIT_SIRA};
  if(kok)kok.smcEditorIz=IzA;
  if(typeof module!=='undefined'&&module.exports)module.exports=IzA;
})(typeof window!=='undefined'?window:null);
