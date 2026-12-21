/* varlik-yayin.js?v=f2 — SMC Kütüphane (K6): kütüphane varlığını yayına hazırlama (istemci).
   Sözleşme form-worker/src/varlik.js "K6": POST /app/varlik/:id/yayin, gövde {} -> 200 {ok,url,type,size} (/publish/media ile aynı
   yanıt; url doğrudan kuyruk işinin media_url'i olur, yayın hattı değişmez). Hata sırası: 401 · 404 bayrak kapalı · 503 not_ready ·
   403 plan_required · 404 not_found (başkasının ya da hazır değil) · 400 varlik_tur · 413 size {max} · 415 media_type {mime} · 429 rate.
   - durum(v): ızgara/seçici için yayınlanabilirlik. null = düğme yok (hazır değil ya da pdf vb.), 'uygun', 'mime' (webp/quicktime:
     pasif + neden), 'boyut' (25 MB üstü: pasif + neden). Sunucu yine son sözü söyler (413/415).
   - yayinla(id, istek, dogrula): aynı id için uçuşta tek istek (çift tıklamada ikinci çağrı aynı sözü alır). istek(yol) -> {status,data}
     ya da varlik.js/smc-hesap biçimi (j._s) döndürebilir; ikisi de okunur. Sonuç {ok:true,url,type,size} ya da {ok:false,res}.
     f2: /yayin 404'ü iki anlamlı (bayrak kapalı ya da varlık yok/başkasının). dogrula verilirse (GET /app/varlik liste çağrısı) bir kez
     sorulur: o da 404 ise bayrak kapalıdır (sunucu tüm /app/varlik yollarında 404 döner) -> res.data.error 'kutuphane_kapali',
     kapali() ile kapı kapatılır (smcHak.ku({kutuphane:false}) ya da sessionStorage smc-kutuphane silinir) ve nötr metin gösterilir.
   - hataMesaj(res, dil, tur): yalnız kod -> metin; sunucu metni ekrana çıkmaz. tur 'video' ise 413'te video metni.
   - kutDurum(): studyo-kurgu.js ile aynı kapı (smcHak.kutuphane.acik; bilinmiyorsa sessionStorage smc-kutuphane '1' -> true, yoksa null).
   Hata metinleri METIN sözlüğünde (tr/en aynı anahtarlar; tools/i18n-parity.mjs bu dosyayı denetler). Ağ isteğini kendisi atmaz. */
(function(kok){
  'use strict';
  var METIN={tr:{
    yayinla:'Yayınla',
    neden_mime:'Bu biçim (WebP/MOV) yayınlanamaz; JPEG, PNG, MP4 ya da WebM olarak yükle.',
    neden_boyut:'Bu dosya yayın sınırını aşıyor (25 MB).',
    neden_boyut_video:'Bu video yayın sınırını aşıyor (25 MB).',
    plan_required:'Kütüphaneden yayınlama Pro planda. Planını yükselttikten sonra yeniden dene.',
    pro:'Pro’ya geç',
    not_found:'Bu dosya bulunamadı ya da başka bir hesaba ait. Listeyi yenileyip yeniden dene.',
    kutuphane_kapali:'Kütüphane şu an kullanılamıyor. Sayfayı yenileyip yeniden dene.',
    varlik_tur:'Yalnız görsel, logo ve video yayınlanabilir; PDF yayınlanamaz.',
    size:'Bu dosya yayın sınırını aşıyor (25 MB).',
    size_video:'Bu video yayın sınırını aşıyor (25 MB).',
    media_type:'Bu biçim (WebP/MOV) yayınlanamaz; JPEG, PNG, MP4 ya da WebM olarak yükle.',
    rate:'Bugünkü yayın yükleme hakkın doldu (kütüphane ve dosya yükleme ortak sayılır). Yarın yeniden dene.',
    not_ready:'Kütüphaneden yayınlama şu an kullanılamıyor. Biraz sonra yeniden dene.',
    network:'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',
    auth:'Oturumun kapanmış. Yeniden giriş yap.',
    genel:'Bir sorun oldu. Biraz sonra yeniden dene.'
  },en:{
    yayinla:'Publish',
    neden_mime:'This format (WebP/MOV) can’t be published; upload it as JPEG, PNG, MP4 or WebM.',
    neden_boyut:'This file exceeds the publishing limit (25 MB).',
    neden_boyut_video:'This video exceeds the publishing limit (25 MB).',
    plan_required:'Publishing from the library is on the Pro plan. Upgrade your plan, then try again.',
    pro:'Upgrade to Pro',
    not_found:'This file was not found or belongs to another account. Refresh the list and try again.',
    kutuphane_kapali:'Your library is not available right now. Refresh the page and try again.',
    varlik_tur:'Only images, logos and videos can be published; PDFs can’t.',
    size:'This file exceeds the publishing limit (25 MB).',
    size_video:'This video exceeds the publishing limit (25 MB).',
    media_type:'This format (WebP/MOV) can’t be published; upload it as JPEG, PNG, MP4 or WebM.',
    rate:'You have used today’s publishing uploads (library and file uploads count together). Try again tomorrow.',
    not_ready:'Publishing from the library is not available right now. Try again in a moment.',
    network:'Could not connect. Check your connection and try again.',
    auth:'Your session has ended. Sign in again.',
    genel:'Something went wrong. Try again in a moment.'
  }};
  var MAX=25000000,YAYIN_TUR={gorsel:1,logo:1,video:1};
  var UYGUN_MIME=/^(?:image\/(?:png|jpeg)|video\/(?:mp4|webm))$/i;
  var PRO_YOL={en:'/en/pricing#pl-pro',tr:'/fiyatlar#pl-pro'};
  function dilAl(dil){return dil==='en'?'en':'tr'}
  function m(k,dil){var D=METIN[dilAl(dil)];return D[k]||D.genel}
  function str(x){return x==null?'':String(x)}
  function durum(v){
    if(!v||v.durum!=='hazir'||!YAYIN_TUR[str(v.tur)])return null;
    if(!UYGUN_MIME.test(str(v.mime)))return 'mime';
    if(Number(v.boyut)>MAX)return 'boyut';
    return 'uygun';
  }
  function neden(st,v,dil){
    if(st==='mime')return m('neden_mime',dil);
    if(st==='boyut')return m(v&&v.tur==='video'?'neden_boyut_video':'neden_boyut',dil);
    return '';
  }
  /* {status,data} ya da {_s,...} -> {s,e} */
  function oku(r){
    r=r||{};
    if(r.data&&typeof r.data==='object'&&'status' in r)return {s:Number(r.status)||0,e:str(r.data.error),d:r.data};
    return {s:Number(r._s)||0,e:str(r.error),d:r};
  }
  function hataMesaj(r,dil,tur){
    var o=oku(r),s=o.s,e=o.e;
    if(e==='kutuphane_kapali')return m('kutuphane_kapali',dil);
    if(s===0||e==='network')return m('network',dil);
    if(s===401)return m('auth',dil);
    if(s===403&&e==='plan_required')return m('plan_required',dil);
    if(s===404)return m('not_found',dil);
    if(s===400&&e==='varlik_tur')return m('varlik_tur',dil);
    if(s===413)return m(tur==='video'?'size_video':'size',dil);
    if(s===415)return m('media_type',dil);
    if(s===429)return m('rate',dil);
    if(s===503)return m('not_ready',dil);
    return m('genel',dil);
  }
  function proMu(r){var o=oku(r);return o.s===403&&o.e==='plan_required'}
  function kapaliMu(r){return oku(r).e==='kutuphane_kapali'}
  /* Bayrak kapalı öğrenildi: kapıyı kapat (hak-cip menü bağlantısını gizler, smc:kutuphane olayı gider); yoksa oturum önbelleğini sil */
  function kapali(){
    var h=kok&&kok.smcHak;
    if(h&&typeof h.ku==='function'){try{h.ku({kutuphane:false});return}catch(e){}}
    try{kok.sessionStorage.removeItem('smc-kutuphane')}catch(e){}
  }
  function kutDurum(){
    var h=kok&&kok.smcHak;if(!h)return false;var k=h.kutuphane;
    if(k&&(k.acik===true||k.acik===false))return k.acik;
    try{return kok.sessionStorage.getItem('smc-kutuphane')==='1'?true:null}catch(e){return null}
  }
  var ucus=new Map();
  function yayinla(id,istek,dogrula){
    var k=str(id);
    if(!/^[1-9]\d{0,14}$/.test(k))return Promise.resolve({ok:false,res:{status:404,data:{ok:false,error:'not_found'}}});
    if(ucus.has(k))return ucus.get(k);
    var p=Promise.resolve().then(function(){return istek('/app/varlik/'+encodeURIComponent(k)+'/yayin')}).then(function(r){
      var o=oku(r),d=o.d||{};
      if(o.s===200&&d.ok===true&&typeof d.url==='string'&&/^https:\/\//.test(d.url))
        return {ok:true,url:d.url,type:str(d.type),size:Number(d.size)||0};
      return {ok:false,res:{status:o.s===200?502:o.s,data:o.s===200?{ok:false,error:'server'}:d}};
    },function(){return {ok:false,res:{status:0,data:{ok:false,error:'network'}}}}).then(function(r){
      if(r.ok||r.res.status!==404||typeof dogrula!=='function')return r;
      return Promise.resolve().then(dogrula).then(function(j){
        if(oku(j).s!==404)return r;
        kapali();
        return {ok:false,res:{status:404,data:{ok:false,error:'kutuphane_kapali'}}};
      },function(){return r});
    });
    ucus.set(k,p);
    p.then(function(){ucus.delete(k)});
    return p;
  }
  var VY={MAX:MAX,METIN:METIN,PRO_YOL:PRO_YOL,durum:durum,neden:neden,hataMesaj:hataMesaj,proMu:proMu,kapaliMu:kapaliMu,kapali:kapali,kutDurum:kutDurum,yayinla:yayinla,
    metin:m,mesgulMu:function(id){return ucus.has(str(id))}};
  if(typeof module==='object'&&module.exports){module.exports=VY}
  if(kok)kok.smcVarlikYayin=VY;
})(typeof window!=='undefined'?window:null);
