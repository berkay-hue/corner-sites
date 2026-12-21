/* varlik-sayfa.js?v=f5 — SMC Kütüphane sayfası (K2): /kutuphane ve /en/library.
   f5 (S fazı): Kütüphane yalnız Pro/Enterprise'ta kullanılır. smcHak.kutuphane {acik,kilit} (hak-cip.js) ya da oturum deposu
   'smc-kutuphane' ('1' açık, 'k' kilitli) kilit derse liste İSTENMEZ: "Pro’da var" + Planını yükselt kartı (#vk-kilit) çizilir.
   Durum bilinmiyorsa 'smc:kutuphane' olayı beklenir (15 sn yedek; sonra sunucu karar verir). Liste ya da başka bir uç 403
   plan_required dönerse de aynı kart gösterilir.
   K6 (f3): kütüphane açıkken (smcVarlikYayin.kutDurum()===true) yayınlanabilir kartta "Yayınla": POST /app/varlik/:id/yayin
   (varlik-yayin.js; çift tıklamada tek istek) -> {url,type,size} sessionStorage 'smc-kut-yayin'e, sonra yayın kuyruğu
   ?kutuphane=<id> ile açılır (kuyruk formu media_url'i doldurur; yayın hattı aynı). WebP/MOV ve 25 MB üstü pasif + neden; PDF'te düğme yok.
   f4: /yayin 404'ünde liste bir kez doğrulanır (V.liste); o da 404 ise bayrak oturum sırasında kapanmıştır: nötr "Kütüphane şu an
   kullanılamıyor" metni, kapı kapatılır (VY.kapali) ve ızgaradaki tüm Yayınla düğmeleri + nedenleri kalkar ("başka hesaba ait" denmez).
   K4 (f2): liste ilk kez açılınca üstte "Marka kiti" kartı (window.smcKit.kartKur, varlik-kit.js); kit 404/503 ise kart gizli kalır.
   smc-hesap.js'ten ÖNCE (defer) yüklenir; smc-hesap window.smcKutuphaneBasla(a) çağırır:
   a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}. API işi window.smcVarlik'te (varlik.js).
   Üst kart: kota çubuğu ("320 MB / 500 MB · 42 dosya"), sürükle-bırak + Dosya seç (çoklu), sırayla yükleme, satır başına ilerleme.
   Süzgeç: tür (Tümü/Logo/Görsel/Video/PDF, aria-pressed) + etiket araması (ilk etiket; sunucu tek etiket alır).
   Izgara: küçük resim (blob:), ad, tür · boyut, etiketler; Önizle / Düzenle / İndir / Sil. Toplu seçim + toplu sil (onay diyaloğu).
   Bayrak kapalıyken liste 404 döner: sayfa "henüz açık değil" kartı gösterir. ÖRNEK kipte örnek dosyalar, değişiklik kaydedilmez.
   Bellek: ızgara her çizimde görünmeyen küçük resimleri bırakır (V.kucukBirakHaric); tam boy görsel önizleme kapanınca ve
   indirmeden 60 sn sonra bırakılır (V.tamBirak). Video/PDF indirmesi imzalı URL'ye bağlantıdır (sunucu attachment), belleğe alınmaz.
   Önizlemedeki video imzası (15 dk) dolup Range 403 verirse 'error'da imza yenilenir, konum korunur.
   Veri yalnız textContent/createElement ile yazılır. Satır içi stil yok (CSP style-src 'self'). */
(function(){
'use strict';
var d=document;
var EN=d.documentElement.getAttribute('lang')==='en';
function L(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return [].slice.call((k||d).querySelectorAll(s))}
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function ekle(ust){for(var i=1;i<arguments.length;i++){var c=arguments[i];if(c)ust.appendChild(c)}return ust}
function str(x){return x==null?'':String(x)}
var DIL=EN?'en':'tr';
var SVG='http://www.w3.org/2000/svg';
var IKON={
  logo:['M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z'],
  gorsel:['M3 5h18v14H3z','M8.5 10a1.5 1.5 0 1 0 0-.01','M21 15l-5-5L5 19'],
  video:['M3 6h13v12H3z','M16 10l5-3v10l-5-3'],
  pdf:['M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z','M14 3v6h6','M8 14h8M8 17h5'],
  yukari:['M12 16V4','M7 9l5-5 5 5','M4 20h16']
};
function ikon(ad){var s=d.createElementNS(SVG,'svg');s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  (IKON[ad]||[]).forEach(function(p){var x=d.createElementNS(SVG,'path');x.setAttribute('d',p);s.appendChild(x)});return s}
var TUR_AD={logo:L('Logo','Logo'),gorsel:L('Görsel','Image'),video:L('Video','Video'),pdf:L('PDF','PDF')};
var SUZ=[['',L('Tümü','All')],['logo',TUR_AD.logo],['gorsel',TUR_AD.gorsel],['video',TUR_AD.video],['pdf',TUR_AD.pdf]];
var KABUL='image/png,image/jpeg,image/webp,image/svg+xml,video/mp4,video/quicktime,video/webm,application/pdf,.svg,.mov';

var KUYRUK=EN?'/en/publish-queue':'/yayin-kuyrugu';
function ornekVeri(){
  var t=Date.now();
  return {ok:true,sonraki:null,kota:{adet:4,adet_max:250,bayt:38400000,bayt_max:500000000,gun:3,gun_max:60},varliklar:[
    {id:'o1',tur:'logo',mime:'image/png',boyut:48200,ad:'logo-yatay.png',etiket:'marka,ana',durum:'hazir',kucuk:false,created_at:t},
    {id:'o2',tur:'gorsel',mime:'image/jpeg',boyut:2350000,ad:L('ofis-ekip.jpg','office-team.jpg'),etiket:L('ekip','team'),durum:'hazir',kucuk:false,created_at:t},
    {id:'o3',tur:'video',mime:'video/mp4',boyut:34100000,ad:L('urun-tanitim.mp4','product-demo.mp4'),etiket:L('ürün,tanıtım','product,demo'),durum:'hazir',kucuk:false,created_at:t},
    {id:'o4',tur:'pdf',mime:'application/pdf',boyut:1900000,ad:L('marka-kitabi.pdf','brand-book.pdf'),etiket:'marka',durum:'hazir',kucuk:false,created_at:t}
  ]};
}

window.smcKutuphaneBasla=function(a){
  var V=window.smcVarlik,kok=$('#vk-kok');if(!kok)return;
  if(!V){a.genelHata({_s:0,error:'network'});return}
  var S={tur:'',etiket:'',ogeler:[],sonraki:null,kota:null,secili:new Set(),kuyruk:[],calisiyor:false};
  kok.textContent='';

  /* ---- Üst kart: kota + yükleme ---- */
  var ust=el('section','vk-ust',null,{'aria-labelledby':'vk-h-yukle'});
  var kotaSatir=el('div','vk-kota');
  var kotaMetin=el('p','vk-kota__metin',null,{id:'vk-kota-metin'});
  var kotaCubuk=el('progress','ck-ilerleme vk-kota__cubuk',null,{max:'100',value:'0','aria-labelledby':'vk-kota-metin'});
  ekle(kotaSatir,kotaMetin,kotaCubuk);
  var h2=el('h2','vk-h2',L('Dosya yükle','Upload files'),{id:'vk-h-yukle'});
  var girdi=el('input','ck-gizli',null,{type:'file',multiple:'',accept:KABUL,tabindex:'-1','aria-label':L('Yüklenecek dosyalar','Files to upload'),id:'vk-dosya'});
  var sec=el('button','btn btn-ana',L('Dosya seç','Choose files'),{type:'button',id:'vk-sec'});
  sec.insertBefore(ikon('yukari'),sec.firstChild);
  var birak=el('div','vk-birak',null,{id:'vk-birak'});
  ekle(birak,el('p','vk-birak__metin',L('Dosyaları buraya sürükleyip bırakın ya da seçin.','Drag and drop files here, or choose them.')),sec,
    el('p','ince vk-birak__not',L('PNG, JPEG, WebP ve SVG logo (10 MB) · MP4, MOV, WebM (50 MB) · PDF (20 MB). SVG, PNG olarak saklanır.',
      'PNG, JPEG, WebP and SVG logo (10 MB) · MP4, MOV, WebM (50 MB) · PDF (20 MB). SVG is stored as PNG.')),girdi);
  var secenek=el('div','vk-secenek');
  var logoK=el('span','secim');var logoI=el('input',null,null,{type:'checkbox',id:'vk-logo'});
  ekle(logoK,logoI,el('label',null,L('Görselleri logo olarak ekle','Add images as logos'),{'for':'vk-logo'}));
  var etK=el('div','alan-k vk-yeni-etiket');
  var etI=el('input','kutu',null,{type:'text',id:'vk-yeni-et',maxlength:'200',autocomplete:'off',spellcheck:'false','aria-describedby':'vk-yeni-et-ipucu'});
  ekle(etK,el('label','etiket',L('Yeni dosyaların etiketleri (isteğe bağlı)','Tags for new files (optional)'),{'for':'vk-yeni-et'}),etI,
    el('p','ince',L('Virgülle ayırın: kampanya, ürün','Separate with commas: campaign, product'),{id:'vk-yeni-et-ipucu'}));
  ekle(secenek,logoK,etK);
  var kuyrukL=el('ul','vk-kuyruk',null,{'aria-label':L('Yüklemeler','Uploads'),id:'vk-kuyruk'});kuyrukL.hidden=true;
  ekle(ust,kotaSatir,h2,birak,secenek,kuyrukL);

  /* ---- Süzgeç ---- */
  var suz=el('div','vk-suzgec');
  var turG=el('div','vk-tur',null,{role:'group','aria-label':L('Türe göre süz','Filter by type')});
  SUZ.forEach(function(s){var b=el('button','btn btn-cizgi btn-kucuk',s[1],{type:'button','data-tur':s[0],'aria-pressed':s[0]===''?'true':'false'});turG.appendChild(b)});
  var araK=el('div','alan-k vk-ara');
  var araI=el('input','kutu',null,{type:'search',id:'vk-ara',maxlength:'40',autocomplete:'off',spellcheck:'false',enterkeyhint:'search'});
  ekle(araK,el('label','etiket',L('Etikete göre ara','Search by tag'),{'for':'vk-ara'}),araI);
  ekle(suz,turG,araK);

  /* ---- Toplu seçim ---- */
  var toplu=el('div','vk-toplu');
  var tumK=el('span','secim');var tumI=el('input',null,null,{type:'checkbox',id:'vk-tum'});
  ekle(tumK,tumI,el('label',null,L('Tümünü seç','Select all'),{'for':'vk-tum'}));
  var topluSil=el('button','btn btn-cizgi btn-kucuk',null,{type:'button',id:'vk-toplu-sil',disabled:''});
  ekle(toplu,tumK,topluSil);

  var durum=el('p','sr',null,{role:'status','aria-live':'polite',id:'vk-durum'});
  var izgara=el('ul','vk-izgara',null,{'aria-label':L('Dosyalar','Files'),id:'vk-izgara'});
  var bos=el('p','vk-bos giris-p');bos.hidden=true;
  var dahaB=el('button','btn btn-cizgi',L('Daha fazla göster','Show more'),{type:'button',id:'vk-daha'});dahaB.hidden=true;
  var kapaliK=el('div','vk-kapali sheet');kapaliK.hidden=true;
  ekle(kapaliK,el('h2','vk-h2',L('Kütüphane henüz açık değil','The library is not open yet')),
    el('p','giris-p',L('Bu özellik hesabınızda kademeli olarak açılıyor. Açıldığında logolarınızı, görsellerinizi, videolarınızı ve PDF’lerinizi burada saklayabileceksiniz.',
      'This feature is rolling out gradually. Once it is on, you can keep your logos, images, videos and PDFs here.')));
  var kilitK=el('div','vk-kapali sheet',null,{id:'vk-kilit',role:'status'});kilitK.hidden=true;
  ekle(kilitK,el('h2','vk-h2',L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans')),
    ekle(el('p'),el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))),
    el('p','giris-p',L('Logolarını, firma görsellerini, videolarını ve PDF’lerini tek yerde saklamak ve içeriklerinde kullanmak için planını yükselt.',
      'Upgrade your plan to keep your logos, company images, videos and PDFs in one place and use them in your content.')),
    ekle(el('p','ck-yukselt'),el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':''})));
  var ana=el('div','vk-ana'),kitK=null;
  ekle(ana,ust,suz,toplu,durum,izgara,bos,dahaB);
  ekle(kok,kapaliK,kilitK,ana);

  /* ---- Yardımcılar ---- */
  function ornekMi(){if(!a.ORNEK)return false;a.bildir(L('Örnek kipte değişiklik kaydedilmez.','Changes are not saved in sample mode.'),'bilgi');return true}
  /* S fazı: plan kilidi kararı — 'acik' | 'kilit' | 'kapali' (bayrak kapalı; liste 404 döner) | 'bilinmiyor' (hak-cip henüz yanıt almadı) */
  function kuKarar(){
    var H=window.smcHak&&window.smcHak.kutuphane;
    if(H&&typeof H==='object'){if(H.acik===true)return 'acik';if(H.kilit===true)return 'kilit';if(H.acik===false)return 'kapali'}
    var s='';try{s=sessionStorage.getItem('smc-kutuphane')||''}catch(e){}
    return s==='1'?'acik':s==='k'?'kilit':'bilinmiyor';
  }
  function proMu(j){return !!j&&j._s===403&&j.error==='plan_required'}
  function kilitGoster(){kilitK.hidden=false;kapaliK.hidden=true;ana.hidden=true}
  function hataYaz(j){
    if(!j)j={};
    if(proMu(j)){kilitGoster();return}
    if(j._s===401||j._s===403){a.genelHata(j);return}
    a.bildir(V.hataMesaj(j,DIL),'hata');
  }
  function kotaCiz(){
    var k=S.kota;if(!k){kotaMetin.textContent='';return}
    kotaMetin.textContent=V.kotaYaz(k,DIL);
    var oran=k.bayt_max?Math.min(100,Math.round(k.bayt/k.bayt_max*100)):0;
    kotaCubuk.setAttribute('value',String(oran));
    kotaSatir.classList.toggle('vk-kota--dolu',oran>=90||(k.adet_max&&k.adet>=k.adet_max));
  }
  function seciliGuncelle(){
    var n=S.secili.size;
    topluSil.textContent=L('Seçilenleri sil','Delete selected')+' ('+n+')';
    if(n)topluSil.removeAttribute('disabled');else topluSil.setAttribute('disabled','');
    var top=S.ogeler.length;tumI.checked=top>0&&n===top;tumI.indeterminate=n>0&&n<top;
    toplu.hidden=top===0;
  }

  /* Küçük resimler görünür olunca yüklenir */
  var gozcu=typeof IntersectionObserver==='function'?new IntersectionObserver(function(ks){
    ks.forEach(function(k){if(k.isIntersecting){gozcu.unobserve(k.target);resimYukle(k.target)}});
  },{rootMargin:'200px'}):null;
  function resimYukle(img){
    var id=img.getAttribute('data-id');if(!id)return;
    V.blobUrl(id,true).then(function(u){if(img.isConnected){img.src=u;img.closest('.vk-kucuk').classList.add('vk-kucuk--resim')}},function(){});
  }

  function kart(v){
    var hazir=v.durum==='hazir',id=str(v.id),ad=str(v.ad)||L('Adsız dosya','Untitled file');
    var li=el('li','vk-kart',null,{'data-id':id});
    var cs=el('span','vk-sec');
    var cb=el('input',null,null,{type:'checkbox','data-vk':'sec','data-id':id,'aria-label':L('Seç: ','Select: ')+ad});
    cb.checked=S.secili.has(id);cs.appendChild(cb);
    var kk=el('div','vk-kucuk vk-kucuk--'+str(v.tur));
    kk.appendChild(ikon(IKON[v.tur]?v.tur:'pdf'));
    if(hazir&&v.kucuk&&!a.ORNEK){
      var img=el('img','vk-kucuk__img',null,{alt:'','data-id':id,decoding:'async',width:'320',height:'320'});
      kk.appendChild(img);if(gozcu)gozcu.observe(img);else resimYukle(img);
    }
    if(!hazir)kk.appendChild(el('span','ck-rozet ck-rozet--uyari vk-yarim',L('Yarım kaldı','Incomplete')));
    var g=el('div','vk-govde');
    ekle(g,el('p','vk-ad',ad),el('p','vk-meta',(TUR_AD[v.tur]||str(v.tur))+' · '+V.boyutYaz(v.boyut,DIL)));
    var etl=V.etiketAyir(v.etiket).liste;
    if(etl.length){var ul=el('ul','vk-etiketler',null,{'aria-label':L('Etiketler','Tags')});
      etl.forEach(function(t){var b=el('button','ck-rozet ck-rozet--bilgi vk-etiket',t,{type:'button','data-vk':'etiket','data-etiket':t,'aria-label':L('Bu etikete göre süz: ','Filter by this tag: ')+t});ul.appendChild(ekle(el('li'),b))});
      g.appendChild(ul)}
    var ey=el('div','vk-eylem');
    if(hazir){
      if(v.tur!=='pdf')ey.appendChild(el('button','btn btn-cizgi btn-kucuk',L('Önizle','Preview'),{type:'button','data-vk':'oniz','data-id':id,'aria-label':L('Önizle: ','Preview: ')+ad}));
      ey.appendChild(el('button','btn btn-cizgi btn-kucuk',L('Düzenle','Edit'),{type:'button','data-vk':'duz','data-id':id,'aria-label':L('Düzenle: ','Edit: ')+ad}));
      ey.appendChild(el('button','btn btn-cizgi btn-kucuk',L('İndir','Download'),{type:'button','data-vk':'indir','data-id':id,'aria-label':L('İndir: ','Download: ')+ad}));
      var yd=yayinDugme(v,id,ad);if(yd){ey.appendChild(yd.b);if(yd.p)g.appendChild(yd.p)}
    }
    ey.appendChild(el('button','btn btn-cizgi btn-kucuk vk-sil',L('Sil','Delete'),{type:'button','data-vk':'sil','data-id':id,'aria-label':L('Sil: ','Delete: ')+ad}));
    ekle(li,kk,cs,g,ey);
    return li;
  }
  function ciz(){
    izgara.textContent='';
    S.ogeler.forEach(function(v){izgara.appendChild(kart(v))});
    if(!a.ORNEK)V.kucukBirakHaric(S.ogeler.map(function(v){return str(v.id)}));
    var filtre=!!(S.tur||S.etiket);
    bos.hidden=S.ogeler.length>0;
    bos.textContent=filtre?L('Bu süzgece uyan dosya yok.','No files match this filter.'):L('Kütüphaneniz boş. İlk logonuzu ya da görselinizi yükleyin.','Your library is empty. Upload your first logo or image.');
    dahaB.hidden=!S.sonraki;
    seciliGuncelle();kotaCiz();
  }
  /* K6: Yayınla düğmesi. Yalnız kapı açıkken; uygun değilse pasif (data-pasif) + görünür neden satırı (aria-describedby). */
  function yayinDugme(v,id,ad){
    var VY=window.smcVarlikYayin;if(!VY||VY.kutDurum()!==true)return null;
    var st=VY.durum(v);if(!st)return null;
    var oz={type:'button','data-vk':'yayin','data-id':id,'aria-label':L('Yayınla: ','Publish: ')+ad};
    if(st==='uygun')return {b:el('button','btn btn-cizgi btn-kucuk',L('Yayınla','Publish'),oz)};
    var nid='vk-yn-'+id.replace(/[^A-Za-z0-9_-]/g,'');
    oz['aria-disabled']='true';oz['data-pasif']='1';oz['aria-describedby']=nid;
    return {b:el('button','btn btn-cizgi btn-kucuk',L('Yayınla','Publish'),oz),p:el('p','vk-meta',VY.neden(st,v,DIL),{id:nid})};
  }
  function yayinla(id,b){
    var v=bul(id),VY=window.smcVarlikYayin;if(!v||!VY)return;
    if(b.getAttribute('data-pasif')==='1'){a.bildir(VY.neden(VY.durum(v),v,DIL),'bilgi');return}
    if(ornekMi())return;if(a.bosMu(b))return;
    var bit=a.mesgul(b,L('Yayına hazırlanıyor…','Preparing to publish…'));
    VY.yayinla(id,function(yol){return a.istek(yol,'POST',{})},function(){return V.liste({})}).then(function(r){
      if(!r.ok){
        bit();var res=r.res||{};
        if(res.status===401){a.genelHata({_s:401,error:'auth'});return}
        if(VY.kapaliMu&&VY.kapaliMu(res))yayinKaldir();
        a.bildir(VY.hataMesaj(res,DIL,v.tur),VY.proMu(res)?'uyari':'hata');
        if(VY.proMu(res)){var np=$('#not p');if(np){np.appendChild(d.createTextNode(' '));np.appendChild(el('a','bag',VY.metin('pro',DIL),{href:VY.PRO_YOL[DIL]}))}}
        return;
      }
      try{window.sessionStorage.setItem('smc-kut-yayin',JSON.stringify({id:id,url:r.url,type:r.type,size:r.size,ad:str(v.ad),tur:str(v.tur),mime:str(v.mime),t:Date.now()}))}catch(e){}
      window.location.assign(KUYRUK+'?kutuphane='+encodeURIComponent(id));
    });
  }
  /* bayrak kapandı: Yayınla düğmeleri ve neden satırları kalkar (yeniden çizimde kutDurum artık true değil, düğme gelmez) */
  function yayinKaldir(){
    [].forEach.call(d.querySelectorAll('[data-vk="yayin"]'),function(b){
      var nid=b.getAttribute('aria-describedby'),p=nid&&d.getElementById(nid);
      if(p&&p.parentNode)p.parentNode.removeChild(p);
      if(b.parentNode)b.parentNode.removeChild(b);
    });
  }
  function bul(id){for(var i=0;i<S.ogeler.length;i++)if(str(S.ogeler[i].id)===id)return S.ogeler[i];return null}

  /* ---- Liste ---- */
  var istekNo=0;
  function yukleListe(devam){
    var no=++istekNo;izgara.setAttribute('aria-busy','true');dahaB.setAttribute('aria-busy','true');
    var p=a.ORNEK?Promise.resolve(ornekVeri()).then(function(j){
      j.varliklar=j.varliklar.filter(function(v){return (!S.tur||v.tur===S.tur)&&(!S.etiket||V.etiketAyir(v.etiket).liste.indexOf(S.etiket)>=0)});return j})
      :V.liste({tur:S.tur,etiket:S.etiket,once:devam?S.sonraki:''});
    return p.then(function(j){
      if(no!==istekNo)return;
      izgara.removeAttribute('aria-busy');dahaB.removeAttribute('aria-busy');
      if(j&&j._s===404){kapaliK.hidden=false;kilitK.hidden=true;ana.hidden=true;return}
      if(proMu(j)){kilitGoster();return}
      if(!j||j.ok===false||!Array.isArray(j.varliklar)){if(j&&j._s===503){a.bildir(V.hataMesaj(j,DIL),'hata');return}a.genelHata(j||{});return}
      kapaliK.hidden=true;kilitK.hidden=true;ana.hidden=false;
      if(!kitK&&window.smcKit&&typeof window.smcKit.kartKur==='function'){kitK=window.smcKit.kartKur({ORNEK:a.ORNEK,bildir:a.bildir,genelHata:a.genelHata,ornekMi:ornekMi});if(kitK)ana.insertBefore(kitK,ust)}
      if(!devam){S.ogeler=[];S.secili.clear()}
      var var_=new Set(S.ogeler.map(function(v){return str(v.id)}));
      j.varliklar.forEach(function(v){if(!var_.has(str(v.id)))S.ogeler.push(v)});
      S.sonraki=j.sonraki||null;if(j.kota)S.kota=j.kota;
      ciz();
      durum.textContent=L(S.ogeler.length+' dosya gösteriliyor.','Showing '+S.ogeler.length+' files.');
    });
  }

  /* ---- Yükleme kuyruğu ---- */
  function kuyrugaEkle(dosyalar){
    if(!dosyalar||!dosyalar.length)return;
    if(ornekMi())return;
    var logo=logoI.checked,et=etI.value;
    if(et){var e=V.etiketAyir(et);if(e.hata){a.bildir(V.metin('bad_etiket',DIL),'hata');etI.focus();return}}
    kuyrukL.hidden=false;
    [].slice.call(dosyalar).forEach(function(f){
      var li=el('li','vk-is');
      var ad=el('p','vk-is__ad',str(f.name));
      var cub=el('progress','ck-ilerleme',null,{max:'100',value:'0','aria-label':L('Yükleme ilerlemesi: ','Upload progress: ')+str(f.name)});
      var dm=el('p','vk-is__durum ince',L('Sırada','Queued'));
      ekle(li,ad,cub,dm);kuyrukL.appendChild(li);
      S.kuyruk.push({f:f,li:li,cub:cub,dm:dm,logo:logo,etiket:et});
    });
    sirayiIsle();
  }
  function sirayiIsle(){
    if(S.calisiyor)return;var is=S.kuyruk.shift();
    if(!is){S.calisiyor=false;yukleListe(false);return}
    S.calisiyor=true;
    var ASAMA={hazirlik:L('Hazırlanıyor…','Preparing…'),dosya:L('Yükleniyor…','Uploading…'),kucuk:L('Önizleme kaydediliyor…','Saving preview…'),bitti:L('Tamam','Done')};
    V.yukle(is.f,{logo:is.logo,etiket:is.etiket},function(asama,oran){
      is.dm.textContent=ASAMA[asama]||'';
      var y=asama==='dosya'?Math.round(5+oran*90):asama==='hazirlik'?2:asama==='kucuk'?97:100;
      is.cub.setAttribute('value',String(y));
    }).then(function(r){
      if(r.ok){is.li.classList.add('vk-is--ok');is.cub.setAttribute('value','100');is.dm.textContent=L('Yüklendi','Uploaded');return true}
      var j=r.hata||{};is.li.classList.add('vk-is--hata');is.dm.textContent=V.hataMesaj(j,DIL)+(r.kaldirildi?' '+V.metin('yarim',DIL):'');
      if(j._s===401||j._s===403){a.genelHata(j);S.kuyruk.forEach(function(k){k.dm.textContent=L('Durduruldu','Stopped')});S.kuyruk=[];return false}
      if(j._s===413&&(j.error==='kota_adet'||j.error==='kota_boyut')||j._s===429){
        S.kuyruk.forEach(function(k){k.li.classList.add('vk-is--hata');k.dm.textContent=V.hataMesaj(j,DIL)});S.kuyruk=[];
      }
      return false;
    },function(){is.li.classList.add('vk-is--hata');is.dm.textContent=V.metin('genel',DIL);return false})
    .then(function(){S.calisiyor=false;sirayiIsle()});
  }
  sec.addEventListener('click',function(){girdi.click()});
  girdi.addEventListener('change',function(){kuyrugaEkle(girdi.files);girdi.value=''});
  ['dragenter','dragover'].forEach(function(t){birak.addEventListener(t,function(e){e.preventDefault();birak.classList.add('vk-birak--uzerinde')})});
  ['dragleave','drop'].forEach(function(t){birak.addEventListener(t,function(e){e.preventDefault();if(t==='dragleave'&&birak.contains(e.relatedTarget))return;birak.classList.remove('vk-birak--uzerinde')})});
  birak.addEventListener('drop',function(e){kuyrugaEkle(e.dataTransfer&&e.dataTransfer.files)});
  /* Sayfanın başka yerine bırakılan dosya tarayıcıda açılmasın */
  d.addEventListener('dragover',function(e){if(e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],'Files')>=0)e.preventDefault()});
  d.addEventListener('drop',function(e){if(!birak.contains(e.target)&&e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length)e.preventDefault()});

  /* ---- Süzgeç olayları ---- */
  turG.addEventListener('click',function(e){var b=e.target.closest('[data-tur]');if(!b)return;
    S.tur=b.getAttribute('data-tur');$$('[data-tur]',turG).forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});yukleListe(false)});
  var araZ=0;
  function araUygula(){var e=V.etiketAyir(araI.value).liste[0]||'';if(e===S.etiket)return;S.etiket=e;yukleListe(false)}
  araI.addEventListener('input',function(){clearTimeout(araZ);araZ=setTimeout(araUygula,400)});
  araI.addEventListener('search',function(){clearTimeout(araZ);araUygula()});
  dahaB.addEventListener('click',function(){if(a.bosMu(dahaB))return;var bit=a.mesgul(dahaB,L('Yükleniyor…','Loading…'));yukleListe(true).then(bit,bit)});

  /* ---- Seçim ---- */
  tumI.addEventListener('change',function(){
    if(tumI.checked)S.ogeler.forEach(function(v){S.secili.add(str(v.id))});else S.secili.clear();
    $$('[data-vk="sec"]',izgara).forEach(function(c){c.checked=S.secili.has(c.getAttribute('data-id'))});seciliGuncelle();
  });
  izgara.addEventListener('change',function(e){var c=e.target.closest('[data-vk="sec"]');if(!c)return;
    var id=c.getAttribute('data-id');if(c.checked)S.secili.add(id);else S.secili.delete(id);seciliGuncelle()});

  /* ---- Diyaloglar ---- */
  var dSil=$('#dlg-vk-sil'),silMetin=$('#vk-sil-metin'),silEvet=$('#vk-sil-evet'),silIds=[];
  var dDuz=$('#dlg-vk-duz'),duzForm=$('#vk-duz-form'),duzAd=$('#vk-duz-ad'),duzEt=$('#vk-duz-et'),duzId='';
  var dOn=$('#dlg-vk-oniz'),onBas=$('#vk-oniz-b'),onGovde=$('#vk-oniz-govde');
  function silSor(ids,tetik){
    if(!ids.length||!dSil)return;silIds=ids.slice();
    var tek=ids.length===1?bul(ids[0]):null;
    silMetin.textContent=tek?L('“'+str(tek.ad)+'” kalıcı olarak silinecek. Bu işlem geri alınamaz.','“'+str(tek.ad)+'” will be permanently deleted. This cannot be undone.')
      :L(ids.length+' dosya kalıcı olarak silinecek. Bu işlem geri alınamaz.',ids.length+' files will be permanently deleted. This cannot be undone.');
    a.dlgAc(dSil,tetik);
  }
  if(silEvet)silEvet.addEventListener('click',function(){
    if(a.bosMu(silEvet))return;if(ornekMi()){dSil.close();return}
    var ids=silIds.slice(),bit=a.mesgul(silEvet,L('Siliniyor…','Deleting…')),hata=null,silinen=0;
    ids.reduce(function(p,id){return p.then(function(){return V.sil(id).then(function(j){
      if(j&&j.ok!==false&&j.silindi){silinen++;S.secili.delete(id)}else if(j&&j._s===404){silinen++;S.secili.delete(id)}else if(!hata)hata=j||{};
    })})},Promise.resolve()).then(function(){
      bit();dSil.close();
      if(hata)hataYaz(hata);else a.bildir(silinen===1?L('Dosya silindi.','File deleted.'):L(silinen+' dosya silindi.',silinen+' files deleted.'),'ok');
      var h=$('#h-kutuphane');if(h)h.focus({focusVisible:false});
      yukleListe(false);
    });
  });
  function alanHata(inp,m){var p=$('#'+inp.id+'-hata');if(p)p.textContent=m||'';if(m)inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
  function duzAc(id,tetik){var v=bul(id);if(!v||!dDuz)return;duzId=id;duzAd.value=str(v.ad);duzEt.value=V.etiketAyir(v.etiket).liste.join(', ');alanHata(duzAd,'');alanHata(duzEt,'');a.dlgAc(dDuz,tetik)}
  if(duzForm)duzForm.addEventListener('submit',function(e){
    e.preventDefault();var b=$('button[type="submit"]',duzForm);if(a.bosMu(b))return;
    var ad=V.adTemiz(duzAd.value),et=V.etiketAyir(duzEt.value);alanHata(duzAd,'');alanHata(duzEt,'');
    if(!ad){alanHata(duzAd,L('Bir ad girin.','Enter a name.'));duzAd.focus();return}
    if(et.hata){alanHata(duzEt,V.metin('bad_etiket',DIL));duzEt.focus();return}
    if(ornekMi()){dDuz.close();return}
    var bit=a.mesgul(b,L('Kaydediliyor…','Saving…'));
    V.guncelle(duzId,{ad:ad,etiket:et.metin}).then(function(j){bit();
      if(j&&j.ok!==false&&j.varlik){var i=S.ogeler.indexOf(bul(duzId));if(i>=0)S.ogeler[i]=j.varlik;dDuz.close();ciz();a.bildir(L('Değişiklikler kaydedildi.','Changes saved.'),'ok');return}
      if(j&&j._s===400&&j.error==='bad_input'){var hedef=j.field==='etiket'?duzEt:duzAd;alanHata(hedef,V.hataMesaj(j,DIL));hedef.focus();return}
      dDuz.close();hataYaz(j);
    });
  });
  var onId=null;
  /* İmza süresi dolunca (Range 403) video 'error' verir: imzayı yenile, konumu ve oynatma durumunu koru.
     Yenilenen adres de hata verirse sonsuz döngü olmasın: oynatılabilir olana (canplay) kadar en çok 2 deneme. */
  function videoKoru(vd,id){
    var deneme=0;
    vd.addEventListener('canplay',function(){deneme=0});
    vd.addEventListener('error',function(){
      if(!dOn.open||onId!==id||!vd.isConnected||deneme>=2)return;deneme++;
      var t=vd.currentTime||0,durdu=vd.paused;
      V.imzaYenile(id).then(function(r){
        if(!dOn.open||onId!==id||!vd.isConnected)return;
        vd.addEventListener('loadedmetadata',function(){
          try{if(t>0)vd.currentTime=t}catch(e){}
          if(!durdu){var pp=vd.play();if(pp&&pp.catch)pp.catch(function(){})}
        },{once:true});
        vd.src=r.url;
      },function(){});
    });
  }
  function onizAc(id,tetik){
    var v=bul(id);if(!v||!dOn)return;if(onId&&onId!==id)V.tamBirak(onId);onId=id;onBas.textContent=str(v.ad);onGovde.textContent='';
    if(a.ORNEK){onGovde.appendChild(el('p','giris-p',L('Örnek kipte önizleme yok.','No preview in sample mode.')));a.dlgAc(dOn,tetik);return}
    var bek=el('p','giris-p',L('Önizleme hazırlanıyor…','Preparing preview…'),{role:'status'});onGovde.appendChild(bek);a.dlgAc(dOn,tetik);
    var p=v.tur==='video'?V.imza(id).then(function(r){var vd=el('video','vk-oniz__medya',null,{controls:'',preload:'metadata',playsinline:''});videoKoru(vd,id);vd.src=r.url;return vd})
      :V.blobUrl(id,false).then(function(u){var im=el('img','vk-oniz__medya',null,{alt:str(v.ad)});im.src=u;return im});
    p.then(function(m){if(!dOn.open||onId!==id)return;onGovde.textContent='';onGovde.appendChild(m)},function(j){if(!dOn.open||onId!==id)return;onGovde.textContent='';
      onGovde.appendChild(el('p','giris-p',j&&j._s!=null?V.hataMesaj(j,DIL):V.metin('kucuk',DIL)))});
  }
  if(dOn)dOn.addEventListener('close',function(){var m=$('video',onGovde);if(m){try{m.pause()}catch(e){}m.removeAttribute('src');try{m.load()}catch(e){}}onGovde.textContent='';
    if(onId){V.tamBirak(onId);onId=null}});
  function indir(id,b){
    var v=bul(id);if(!v)return;if(ornekMi())return;if(a.bosMu(b))return;
    var bit=a.mesgul(b,L('İndiriliyor…','Downloading…'));
    function tikla(href,ad){var x=el('a','sr',null,ad?{href:href,download:ad}:{href:href});d.body.appendChild(x);x.click();x.remove()}
    /* Video/PDF (50/20 MB'a kadar) belleğe blob olarak alınmaz: imzalı URL'ye bağlantı; sunucu content-disposition attachment
       + filename* gönderir, tarayıcı sayfadan çıkmadan akışla indirir (çapraz köken: download özniteliği yok sayılır). */
    if(v.tur==='video'||v.tur==='pdf'){
      V.imza(id).then(function(r){bit();tikla(r.url,'')},function(j){bit();a.bildir(j&&j._s!=null?V.hataMesaj(j,DIL):V.metin('genel',DIL),'hata')});
      return;
    }
    /* Görsel (≤10 MB): oturumlu blob; indirme başladıktan 60 sn sonra tam boy bırakılır (önizleme açıksa kapanınca). */
    V.blobUrl(id,false).then(function(u){bit();
      tikla(u,str(v.ad)||'dosya');
      setTimeout(function(){if(onId!==id)V.tamBirak(id)},60000);
    },function(){bit();a.bildir(V.metin('genel',DIL),'hata')});
  }

  izgara.addEventListener('click',function(e){
    var b=e.target.closest('[data-vk]');if(!b||b.getAttribute('data-vk')==='sec')return;
    var t=b.getAttribute('data-vk'),id=b.getAttribute('data-id');
    if(t==='etiket'){araI.value=b.getAttribute('data-etiket');clearTimeout(araZ);araUygula();araI.focus();return}
    if(t==='sil')silSor([id],b);else if(t==='duz')duzAc(id,b);else if(t==='oniz')onizAc(id,b);else if(t==='indir')indir(id,b);else if(t==='yayin')yayinla(id,b);
  });
  topluSil.addEventListener('click',function(){silSor(Array.from(S.secili),topluSil)});
  window.addEventListener('pagehide',function(){V.hepsiniBirak()});

  /* S fazı: liste yalnız kütüphane kullanılabilirken (ya da durum bilinmeyip 15 sn geçince) istenir; kilitliyken hiç istek yok */
  var basladi=false,bekZ=0;
  function baslat(){if(basladi)return;basladi=true;clearTimeout(bekZ);kilitK.hidden=true;ana.hidden=false;yukleListe(false)}
  var k0=a.ORNEK?'acik':kuKarar();
  if(k0==='acik'||k0==='kapali')baslat();
  else{ana.hidden=true;if(k0==='kilit')kilitGoster();else bekZ=setTimeout(baslat,15000)}

  /* K6: kütüphane bayrağı geç gelirse (hak-cip) ızgara Yayınla düğmeleriyle yeniden çizilir; S fazı: geç gelen karar uygulanır */
  d.addEventListener('smc:kutuphane',function(ev){
    var r=ev&&ev.detail;r=r&&typeof r==='object'?r:{};
    if(a.ORNEK){if(S.ogeler.length)ciz();return}
    if(r.acik===true){if(!basladi)baslat();else if(S.ogeler.length)ciz();return}
    if(r.kilit===true){clearTimeout(bekZ);kilitGoster();return}
    if(!basladi&&(r.acik===false||k0==='bilinmiyor'))baslat();
    else if(S.ogeler.length)ciz();
  });

  seciliGuncelle();
};
})();
