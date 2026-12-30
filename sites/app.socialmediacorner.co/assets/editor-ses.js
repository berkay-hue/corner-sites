/* editor-ses.js?v=f13 — SMC Editör E2 (istemci): klip ses düzeyi/sessiz, arka plan müziği, seslendirme, altyazı, geçiş, logo
   f13 (dalga1d): yalnız varlik-kit.js sürümü (f10).
   f12 (kt2ux8 inceleme): yalnız varlik-kit.js sürümü (f9).
   f11 (kt2ux8): yalnız varlik-kit.js sürümü (f8).
   (window.smcEditorSes). Önizleme (editor-oynat) ve dışa aktarma (editor-disa) AYNI çizim/miks işlevlerini kullanır.
   - Yeni proje alanları üst düzeyde (metinler gibi): muzik{parca,duzey,giris,cikis}, seslendirme{metin,ses},
     altyazi{acik,kip:'oto'|'elle',metin}, logo{kaynak:'varlik:N',konum,opaklik}; klipte ses{duzey 0..2,sessiz}, gecis:'soluk'.
   - Yeni uç yok: müzik aivideo-ses PARCALAR'dan istemcide sentezlenir; seslendirme mevcut /gen/tts (aivideo-seslendir.calistir,
     mevcut hak + onay metinleri); logo marka kitinden (varlik-kit, tembel yükleme) varlik:N olarak.
   - Ses dosyası projede saklanmaz (64 KB JSON); seslendirme hak oturumu (rid) proje başına bellekte tutulur.
   - Önizlemede klip sesi <video>.volume ile çalar (en çok 1): %100 üstü yalnız dışa aktarmada uygulanır (arayüz bunu söyler).
   - Ağ/jeton/depolama kodu yalnız bu dosyada (editor.js ve editor-oynat.js ağ yasağı, e1a).
   - f2 (E8 düzen): gruplar data-ed8 (muzik/ses/altyazi/logo) ile işaretli — editor.js denetçi sekmelerine dağıtır; müzik seçimi +
     düzey aynı satır, ses seçimi + Seslendir aynı satır, altyazı kaynağı kit segment denetimi (#ed-e2-kip radiogroup).
     "Örneği dinle": seçili sesin ücretsiz örneği (mevcut /gen/tts {ornek:true}; hak/kredi düşmez, günlük sınır sunucuda) —
     aivideo-seslendir ttsIste + sesCoz, aivideo-ses baglam/oynat; örnek ses+dil başına bellekte (ORNEK_ON).
   - f3 (UX adım 7, O9): denetçideki dört yerel <select> (müzik, ses, logo köşesi, geçiş) kit 1.3.1 açılır listesi olur (acilirKur:
     tetikleyici data-ck-acilir + data-ck-acilir-liste, öğeler .ck-acilir__oge, seçili öğe aria-current="true" (tekli seçim; geçiş
     düğmesi gibi okunmasın), gruplu ses listesinde başlık + ayraç). Seçili öğede açılır, panelde harfle atlama.
     Nesne select sözleşmesini korur (value okuma/yazma, change dinleyicisi, yeniden doldurunca ilk öğe seçili, olmayan değer → ''),
     böylece muzikYaz/sesYaz/logoYaz/geçiş işleyicileri aynen çalışır; change yalnız değer gerçekten değişince ve tek kez gelir.
     Seçimden sonra odak tetikleyiciye döner (Enter/↓/↑/Home/End/Esc kitte). Etiket <span id> + aria-labelledby "etiket değer".
     Seslendirme metin kutusunun etiketi görsel olarak gizli (legend "Seslendirme" zaten başlık; çift başlık yok). */
(function(kok){
  'use strict';
  var M={
    tr:{
      baslik:'Ses ve görünüm',
      muzik:'Arka plan müziği',muzik_yok:'Müzik yok',muzik_duzey:'Müzik düzeyi',giris:'Açılış',cikis:'Kapanış',
      alcalt_not:'Seslendirme sırasında müzik kendiliğinden kısılır.',
      seslendirme:'Seslendirme',ses_metin:'Seslendirme metni',ses_sec:'Ses',seslendir:'Seslendir',
      ses_bekle:'Seslendirme hazırlanıyor…',ses_hazir:'Seslendirme hazır ({s}).',ses_eski:'Metin ya da ses değişti; yeniden seslendir.',
      ses_yok:'Henüz seslendirme yok.',ses_kayit_not:'Ses dosyası projede saklanmaz; projeyi yeniden açınca tekrar seslendirmen gerekir.',
      metin_bos:'Önce seslendirme metnini yaz.',
      dinle:'Örneği dinle',durdur:'Durdur',dinle_not:'Seçili sesin kısa örneği; ücretsizdir, hak kullanmaz.',
      dinle_yok:'Tarayıcın ses çalmayı desteklemiyor.',
      onay_baslik:'Seslendirme 1 hak kullanır.',
      onay_metin:'{n} sahne, {k} karakter seslendirilecek. Bu video için 1 seslendirme hakkı kullanılır; 24 saat içindeki değişiklikler ek hak harcamaz.',
      onay_tamam:'Onayla · 1 hak',onay_iptal:'Vazgeç',
      altyazi:'Altyazı',altyazi_ac:'Altyazıyı göster',kip:'Altyazı kaynağı',kip_oto:'Seslendirmeden',kip_elle:'Elle yaz',
      altyazi_metin:'Altyazı metni',altyazi_ipucu:'Elle yazdığın metin videonun tamamına eşit dağılır. Seslendirmeden seçince kelimeler sesle eş zamanlı akar.',
      logo:'Logo',logo_ac:'Marka kitindeki logoyu ekle',logo_yok:'Marka kitinde logo yok. Önce marka kitine logo ekle.',
      logo_hata:'Logo yüklenemedi.',konum:'Köşe',sol_ust:'Sol üst',sag_ust:'Sağ üst',sol_alt:'Sol alt',sag_alt:'Sağ alt',opaklik:'Opaklık',
      klip_ses:'Klip sesi',sessiz:'Sessize al',onizleme_not:'Önizleme en çok %100 çalar; %100 üstü dışa aktarmada uygulanır.',
      gecis:'Geçiş (önceki klipten)',kes:'Kesme',soluk:'Kararma',
      gecis_not:'Kararma en çok 0,5 sn sürer ve toplam süreyi değiştirmez.',
      gecersiz:'Ses ve görünüm ayarlarından biri geçersiz ({alan}).',yuzde:'%{n}',sn:'{n} sn',ornek:'Örnek görünümde bu adım kapalı.'
    },
    en:{
      baslik:'Sound and look',
      muzik:'Background music',muzik_yok:'No music',muzik_duzey:'Music level',giris:'Fade in',cikis:'Fade out',
      alcalt_not:'Music ducks automatically under the voiceover.',
      seslendirme:'Voiceover',ses_metin:'Voiceover text',ses_sec:'Voice',seslendir:'Generate voiceover',
      ses_bekle:'Preparing the voiceover…',ses_hazir:'Voiceover ready ({s}).',ses_eski:'The text or voice changed; generate the voiceover again.',
      ses_yok:'No voiceover yet.',ses_kayit_not:'The voiceover audio is not stored in the project; you will need to generate it again after reopening.',
      metin_bos:'Write the voiceover text first.',
      dinle:'Preview voice',durdur:'Stop',dinle_not:'A short sample of the selected voice; free, uses no credit.',
      dinle_yok:'Your browser can’t play audio.',
      onay_baslik:'Voiceover uses 1 credit.',
      onay_metin:'{n} scene(s), {k} characters will be voiced. This uses 1 voiceover credit for this video; changes within 24 hours use no extra credit.',
      onay_tamam:'Confirm · 1 credit',onay_iptal:'Cancel',
      altyazi:'Subtitles',altyazi_ac:'Show subtitles',kip:'Subtitle source',kip_oto:'From voiceover',kip_elle:'Write manually',
      altyazi_metin:'Subtitle text',altyazi_ipucu:'Text you write is spread evenly across the whole video. From voiceover keeps the words in sync with the audio.',
      logo:'Logo',logo_ac:'Add the brand kit logo',logo_yok:'Your brand kit has no logo. Add a logo to your brand kit first.',
      logo_hata:'Could not load the logo.',konum:'Corner',sol_ust:'Top left',sag_ust:'Top right',sol_alt:'Bottom left',sag_alt:'Bottom right',opaklik:'Opacity',
      klip_ses:'Clip volume',sessiz:'Mute',onizleme_not:'Preview plays at most 100%; levels above 100% apply on export.',
      gecis:'Transition (from previous clip)',kes:'Cut',soluk:'Fade',
      gecis_not:'The fade lasts at most 0.5 s and does not change the total duration.',
      gecersiz:'One of the sound and look settings is invalid ({alan}).',yuzde:'{n}%',sn:'{n} s',ornek:'This step is off in the sample view.'
    }
  };
  function metin(dil,k,p){
    var s=M[dil==='en'?'en':'tr'][k];if(s==null)s=M.tr[k];if(s==null)return '';
    if(p)for(var a in p)if(Object.prototype.hasOwnProperty.call(p,a))s=s.split('{'+a+'}').join(String(p[a]));
    return s;
  }

  /* UX adım 7 (O9): yerel select yerine kit açılır listesi. liste: [[değer, ad], …] ya da [{baslik, ogeler:[[değer, ad], …]}, …].
     Dönen nesne select gibi davranır: value (olmayan değer → ''), addEventListener('change'), kur(liste) (ilk öğe seçili).
     kok: dom (DOM kökü), dugme (tetikleyici), panel. ck verilirse kit bağlar; yoksa tıklama aç/kapa + Esc yedeği. */
  function acilirKur(d,id,ck,panelAd){
    function el(tag,cls,txt,ozn){var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);return x}
    var kap=el('div','ck-acilir ed-e2-acilir');
    var b=el('button','btn btn-cizgi ed-e2-sec ed-e2-acilir-b',null,{type:'button',id:id,'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':id+'-p','aria-expanded':'false','aria-labelledby':id+'-e '+id+'-d'});
    var bm=el('span','ed-e2-acilir-m',null,{id:id+'-d'});b.appendChild(bm);b.appendChild(el('span','ed-e2-acilir-ok',null,{'aria-hidden':'true'}));
    var p=el('div','ck-acilir__panel ck-acilir__panel--sol ed-e2-acilir-p',null,{id:id+'-p'});p.hidden=true;
    kap.appendChild(b);kap.appendChild(p);
    var st={v:'',ogeler:[],dinle:[]};
    function temizle(x){while(x.firstChild)x.removeChild(x.firstChild)}
    function goster(){
      var o=null;st.ogeler.forEach(function(x){var on=x.v===st.v;if(on){x.b.setAttribute('aria-current','true');o=x}else x.b.removeAttribute('aria-current')});
      bm.textContent=o?o.ad:'—';
    }
    function sec(v,odak){
      var eski=st.v;st.v=v;goster();
      if(odak&&typeof b.focus==='function')b.focus();
      if(v!==eski)st.dinle.slice().forEach(function(f){f.call(s,{type:'change',target:s})});
    }
    function oge(v,ad){
      var li=el('li'),ob=el('button','ck-acilir__oge ed-e2-acilir-oge',null,{type:'button','data-deger':v});
      ob.appendChild(el('span','ed-e2-isaret',null,{'aria-hidden':'true'}));ob.appendChild(el('span',null,ad));
      ob.addEventListener('click',function(){sec(v,true)});
      li.appendChild(ob);st.ogeler.push({v:v,ad:ad,b:ob});return li;
    }
    function kur(liste){
      var icte=!!(d.activeElement&&p.contains&&p.contains(d.activeElement));
      temizle(p);st.ogeler=[];
      var duz=[],gruplar=[];(Array.isArray(liste)?liste:[]).forEach(function(x){if(Array.isArray(x))duz.push(x);else if(x&&Array.isArray(x.ogeler))gruplar.push(x)});
      if(duz.length){var ul=el('ul','ck-acilir__liste',null,{'aria-label':panelAd||''});duz.forEach(function(x){ul.appendChild(oge(String(x[0]),String(x[1])))});p.appendChild(ul)}
      gruplar.forEach(function(g,i){
        if(i||duz.length)p.appendChild(el('hr','ck-acilir__ayrac'));
        var gid=id+'-g'+i;p.appendChild(el('p','ed-e2-acilir-g',g.baslik,{id:gid}));
        var ul=el('ul','ck-acilir__liste',null,{'aria-labelledby':gid});g.ogeler.forEach(function(x){ul.appendChild(oge(String(x[0]),String(x[1])))});p.appendChild(ul);
      });
      st.v=st.ogeler.length?st.ogeler[0].v:'';goster();
      if(icte){var h=st.ogeler[0];if(h&&typeof h.b.focus==='function')h.b.focus();else if(typeof b.focus==='function')b.focus()}
    }
    var s={dom:kap,dugme:b,panel:p,kur:kur,
      addEventListener:function(t,f){if(t==='change'&&typeof f==='function')st.dinle.push(f)},
      setAttribute:function(k,v){b.setAttribute(k,v)}};
    Object.defineProperty(s,'value',{get:function(){return st.v},set:function(v){v=String(v==null?'':v);st.v=st.ogeler.some(function(x){return x.v===v})?v:'';goster()}});
    Object.defineProperty(s,'id',{get:function(){return id}});
    /* açılınca yer: panel position:fixed (yapışkan denetçinin overflow:auto kabı onu kesmesin); tetikleyicinin altına, aşağıda yer
       yoksa ve yukarıda daha çok yer varsa üstüne açılır. Sınırlar: üst çubuk (.st-ust) ile görünür alan ya da telefondaki alt çubuk
       (#ed-mb). Yükseklik kalan yere göre; açıkken kaydırma/yeniden boyutlanmada yeniden yerleşir, kapanınca dinleyici kalkar. */
    var izl=null;
    function px(v){return (Math.round(v*100)/100)+'px'}
    function yerlestir(){
      var w=d.defaultView;if(p.hidden||!w||typeof b.getBoundingClientRect!=='function'||!p.style)return;
      var r=b.getBoundingClientRect(),vh=w.innerHeight||0,ust=0,alt=vh,mb=d.getElementById('ed-mb'),bar=d.querySelector('.st-ust');
      if(bar&&bar.getClientRects().length)ust=Math.max(0,bar.getBoundingClientRect().bottom);
      if(mb&&mb.getClientRects().length){var mr=mb.getBoundingClientRect();if(mr.top>r.bottom)alt=Math.min(alt,mr.top)}
      var asagi=alt-r.bottom-8,yukari=r.top-ust-8,yuk=p.scrollHeight||0,yukariAc=asagi<Math.min(yuk,160)&&yukari>asagi;
      p.classList.toggle('ed-e2-acilir-p--ust',yukariAc);
      p.style.setProperty('--ed-ap-x',px(r.left));p.style.setProperty('--ed-ap-w',px(r.width));
      p.style.setProperty('--ed-ap-y',px(yukariAc?vh-r.top+4:r.bottom+4));
      p.style.setProperty('--ed-ap-max',Math.max(120,Math.floor(yukariAc?yukari:asagi))+'px');
    }
    function izle(ac){
      var w=d.defaultView;if(!w||typeof w.addEventListener!=='function')return;
      if(ac&&!izl){izl=function(){if(p.hidden){izle(false);return}yerlestir()};w.addEventListener('scroll',izl,true);w.addEventListener('resize',izl)}
      else if(!ac&&izl){w.removeEventListener('scroll',izl,true);w.removeEventListener('resize',izl);izl=null}
    }
    if(ck&&typeof ck.baslat==='function')ck.baslat(kap);
    else{
      b.addEventListener('click',function(){var ac=p.hidden;p.hidden=!ac;b.setAttribute('aria-expanded',ac?'true':'false')});
      p.addEventListener('click',function(ev){if(ev&&ev.target&&ev.target.closest&&ev.target.closest('.ck-acilir__oge')){p.hidden=true;b.setAttribute('aria-expanded','false')}});
      kap.addEventListener('keydown',function(ev){if(ev&&ev.key==='Escape'&&!p.hidden){p.hidden=true;b.setAttribute('aria-expanded','false');b.focus()}});
    }
    /* inceleme (E7): yerel select gibi seçili öğede açılır. Panel açılınca seçili öğe görünür alana kaydırılır; klavyeyle açılınca
       (Enter/Space: e.detail 0; ↓: kit önce ilk öğeye odaklar, aşağıdaki keydown seçiliye taşır) odak seçili öğeye geçer. */
    function secili(){for(var i=0;i<st.ogeler.length;i++)if(st.ogeler[i].v===st.v)return st.ogeler[i].b;return null}
    function seciliGoster(odak){
      var o=secili();if(!o)return;
      if(typeof o.offsetTop==='number'&&p.clientHeight>0)p.scrollTop=Math.max(0,o.offsetTop-(p.clientHeight-(o.offsetHeight||0))/2);
      if(odak&&typeof o.focus==='function')o.focus();
    }
    var yeniAcik=false;
    // kit tıklamada (↓ ile kapalıyken de btn.click) açar/kapatır; bu dinleyici kitten sonra bağlı: açıksa yerleştir + izle
    b.addEventListener('click',function(e){
      if(p.hidden){izle(false);return}
      yerlestir();izle(true);
      var kl=!!(e&&e.detail===0);seciliGoster(kl);
      if(kl){yeniAcik=true;setTimeout(function(){yeniAcik=false},0)}
    });
    b.addEventListener('keydown',function(e){if(e&&e.key==='ArrowDown'&&yeniAcik&&!p.hidden){yeniAcik=false;seciliGoster(true)}});
    /* harfle atlama (yerel select gibi): panelde yazılan harflerle başlayan sıradaki öğeye odak; 0,7 sn duraksayınca arama sıfırlanır */
    var ara='',araZ=0;
    function kucuk(x){var en=!!(d.documentElement&&/^en/i.test(d.documentElement.lang||''));return String(x).toLocaleLowerCase(en?'en':'tr')}
    p.addEventListener('keydown',function(e){
      if(!e||typeof e.key!=='string'||e.key.length!==1||/\s/.test(e.key)||e.ctrlKey||e.metaKey||e.altKey)return;
      if(araZ)clearTimeout(araZ);araZ=setTimeout(function(){ara='';araZ=0},700);
      ara+=kucuk(e.key);
      var l=st.ogeler,n=l.length,i0=-1;if(!n)return;
      for(var j=0;j<n;j++)if(l[j].b===d.activeElement){i0=j;break}
      var bas=ara.length===1?i0+1:Math.max(0,i0);
      for(var k=0;k<n;k++){var x=l[(bas+k)%n];if(kucuk(x.ad).indexOf(ara)===0){if(e.preventDefault)e.preventDefault();x.b.focus();return}}
    });
    return s;
  }

  /* bağımlılıklar tembel: tarayıcıda window.*, Node testinde require */
  function dep(ad,dosya){
    if(kok&&kok[ad])return kok[ad];
    if(typeof require==='function'){try{return require('./'+dosya)}catch(_){return null}}
    return null;
  }
  function Ses(){return dep('SmcAvSes','aivideo-ses.js')}
  function SV(){return dep('SmcAvSeslendir','aivideo-seslendir.js')}
  function Alt(){return dep('SmcAvAltyazi','aivideo-altyazi.js')}
  function Cz(){return dep('smcEditorCizelge','editor-cizelge.js')}

  var GECIS_SN=0.5,KONUMLAR=['sol-ust','sag-ust','sol-alt','sag-alt'],KIPLER=['oto','elle'];
  var MUZIK_VAR={duzey:0.5,giris:1,cikis:2},LOGO_VAR={konum:'sag-ust',opaklik:0.9},METIN_MAX=1500,VARLIK_RE=/^varlik:[1-9]\d{0,15}$/,DIZGE_RE=/^varlik:\d+$/;
  var TAVAN=Math.pow(10,-1/20),HEDEF_DB=-16,ALCALT_DB=-10,ONIZ_SR=24000,KAYMA_SN=0.08,HIZALA_ARA_SN=0.5;

  function sayi(v){return typeof v==='number'&&isFinite(v)}
  function kis(v,a,b){return v<a?a:v>b?b:v}
  function yuv(v){return Math.round(v*100)/100}
  function nesne(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
  function aralikMi(v,a,b){return v===undefined||(sayi(v)&&v>=a&&v<=b)}
  function deger(v,a,b,vars){return sayi(v)?kis(v,a,b):vars}
  /* metin alanı tam 'varlik:N' olamaz: sunucu her dizgeyi varlık başvurusu sayıp sahiplik denetler (E1b metinTemiz ile aynı kural) */
  function dizgeMi(v){return typeof v==='string'&&DIZGE_RE.test(v.trim())}

  /* ---------- klip ses düzeyi + geçiş ---------- */
  function klipKazanc(k){
    var s=k&&k.ses;if(!nesne(s))return 1;if(s.sessiz===true)return 0;
    return sayi(s.duzey)?kis(s.duzey,0,2):1;
  }
  /* klipSesKur(klip,{duzey,sessiz}) → klibin kopyası; varsayılan (1, sessiz değil) alanı siler */
  function klipSesKur(k,d){
    var y={},a;for(a in k)if(Object.prototype.hasOwnProperty.call(k,a))y[a]=k[a];
    var duzey=d&&sayi(d.duzey)?yuv(kis(d.duzey,0,2)):1,sessiz=!!(d&&d.sessiz===true);
    if(duzey===1&&!sessiz)delete y.ses;else{y.ses={};if(duzey!==1)y.ses.duzey=duzey;if(sessiz)y.ses.sessiz=true}
    return y;
  }
  function gecisKur(k,tur){
    var y={},a;for(a in k)if(Object.prototype.hasOwnProperty.call(k,a))y[a]=k[a];
    if(tur==='soluk')y.gecis='soluk';else delete y.gecis;
    return y;
  }
  /* gecisNoktalari → [{t, h}]: i. klipte gecis:'soluk' ise (i>0) i-1 → i sınırında siyaha kararma. Yarı genişlik
     h = min(0.25, önceki/2, sonraki/2); klipler kısalmaz, toplam süre aynı kalır. */
  function gecisNoktalari(kl,C){
    C=C||Cz();var r=[];if(!Array.isArray(kl)||!C)return r;
    for(var i=1;i<kl.length;i++){
      if(!kl[i]||kl[i].gecis!=='soluk')continue;
      var h=Math.min(GECIS_SN/2,C.klipSure(kl[i-1])/2,C.klipSure(kl[i])/2);
      if(h>0.01)r.push({t:C.klipBaslangic(kl,i),h:h});
    }
    return r;
  }
  /* gecisAlfa(klipler,t) → 0..1 siyah örtü (sınırda 1) */
  function gecisAlfa(kl,t,C){
    var p=gecisNoktalari(kl,C),m=0;
    for(var i=0;i<p.length;i++){var d=Math.abs(t-p[i].t);if(d<p[i].h)m=Math.max(m,1-d/p[i].h)}
    return m;
  }
  /* gecisZarf(klipler,n,sr) → Float32Array (1-alfa, ses için) | null (geçiş yok) */
  function gecisZarf(kl,n,sr,C){
    var p=gecisNoktalari(kl,C);if(!p.length)return null;
    var z=new Float32Array(n).fill(1);
    for(var i=0;i<p.length;i++){
      var a=Math.max(0,Math.floor((p[i].t-p[i].h)*sr)),b=Math.min(n,Math.ceil((p[i].t+p[i].h)*sr));
      for(var j=a;j<b;j++){var v=Math.min(1,Math.abs(j/sr-p[i].t)/p[i].h);if(v<z[j])z[j]=v}
    }
    return z;
  }

  /* ---------- doğrulama (kayıttan önce; sunucu bilinmeyen alanları olduğu gibi saklar) ---------- */
  function e2Dogrula(js){
    if(!nesne(js))return {alan:'json'};
    var S=Ses(),m=js.muzik;
    if(m!=null){
      if(!nesne(m)||!S||!S.parcaGecerli(m.parca))return {alan:'muzik'};
      if(!aralikMi(m.duzey,0,1)||!aralikMi(m.giris,0,5)||!aralikMi(m.cikis,0,5))return {alan:'muzik'};
    }
    var s=js.seslendirme;
    if(s!=null){
      if(!nesne(s)||typeof s.metin!=='string'||s.metin.length>METIN_MAX||dizgeMi(s.metin))return {alan:'seslendirme'};
      var V=SV();if(s.ses!==undefined&&(typeof s.ses!=='string'||!V||!V.TTS_ID.test(s.ses)))return {alan:'seslendirme'};
    }
    var a=js.altyazi;
    if(a!=null){
      if(!nesne(a)||typeof a.acik!=='boolean'||KIPLER.indexOf(a.kip)<0)return {alan:'altyazi'};
      if(a.metin!==undefined&&(typeof a.metin!=='string'||a.metin.length>METIN_MAX||dizgeMi(a.metin)))return {alan:'altyazi'};
    }
    var l=js.logo;
    if(l!=null){
      if(!nesne(l)||typeof l.kaynak!=='string'||!VARLIK_RE.test(l.kaynak))return {alan:'logo'};
      if(KONUMLAR.indexOf(l.konum)<0||!aralikMi(l.opaklik,0.1,1))return {alan:'logo'};
    }
    var kl=Array.isArray(js.klipler)?js.klipler:[];
    for(var i=0;i<kl.length;i++){
      var k=kl[i];if(!nesne(k))continue;
      if(k.ses!==undefined){
        if(!nesne(k.ses)||!aralikMi(k.ses.duzey,0,2)||(k.ses.sessiz!==undefined&&typeof k.ses.sessiz!=='boolean'))return {alan:'klip_ses',i:i};
      }
      if(k.gecis!==undefined&&k.gecis!=='soluk'&&k.gecis!=='kes')return {alan:'gecis',i:i};
    }
    return null;
  }

  /* ---------- altyazı zamanlama ---------- */
  /* sozcukZamanla(metin, sure, bas=0) → [{k,b,s}]: sözcükler süreye karakter sayısıyla orantılı dağılır (cümle sonu +2 pay) */
  function sozcukZamanla(m,sure,bas){
    var k=String(m||'').split(/\s+/).filter(function(x){return x.length>0});
    if(!k.length||!(sure>0))return [];
    var b0=sayi(bas)?bas:0,ag=k.map(function(x){return x.length+1+(/[.!?…]$/.test(x)?2:0)}),top=0;
    ag.forEach(function(x){top+=x});
    var t=b0,r=[];
    for(var i=0;i<k.length;i++){var d=sure*ag[i]/top;r.push({k:k[i],b:yuv3(t),s:yuv3(t+d)});t+=d}
    r[r.length-1].s=yuv3(b0+sure);
    return r;
  }
  function yuv3(v){return Math.round(v*1000)/1000}
  function sesSure(sz){return sz&&sz.buffer&&sayi(sz.buffer.duration)?sz.buffer.duration:0}
  function sesAnahtar(s){var V=SV();return s&&typeof s.metin==='string'&&V?V.fnv32((s.ses||'')+'|'+s.metin.trim()):''}
  /* hazır seslendirme yalnız projedeki metin+ses ile aynıysa kullanılır */
  function seslendirmeHazir(js,hz){
    var sz=hz&&hz.seslendirme;
    return sz&&sz.buffer&&js&&nesne(js.seslendirme)&&sz.anahtar===sesAnahtar(js.seslendirme)?sz:null;
  }
  /* altyaziCizelge(js, hazir) → aivideo-altyazi cizelge | null. 'oto': TTS kelime zamanları (yoksa ses süresine orantılı),
     seslendirme önizleme/dışa aktarmadaki gibi [0, toplam) aralığına yerleşir (aynı hizUyar). 'elle': metin tüm filme yayılır. */
  function altyaziCizelge(js,hz,C){
    C=C||Cz();var a=js&&js.altyazi,A=Alt();if(!nesne(a)||a.acik!==true||!A||!C)return null;
    var toplam=C.toplamSure(js.klipler);if(!(toplam>0))return null;
    var kel=null,sure=toplam;
    if(a.kip==='oto'){
      var sz=seslendirmeHazir(js,hz);
      if(sz){sure=sesSure(sz)||toplam;kel=Array.isArray(sz.kelimeler)&&sz.kelimeler.length?sz.kelimeler:sozcukZamanla(sz.metin||js.seslendirme.metin,sure)}
      else kel=sozcukZamanla(nesne(js.seslendirme)?js.seslendirme.metin:'',toplam);
    }else kel=sozcukZamanla(a.metin,toplam);
    if(!kel||!kel.length)return null;
    return A.cizelge([{bas:0,bit:toplam,buffer:{duration:sure},kelimeler:kel}],toplam);
  }

  /* ---------- logo ---------- */
  /* logoKonum(w,h,iw,ih,konum) → {x,y,w,h}: kısa kenarın en çok %18 eni / %12 boyu, %4 kenar payı */
  function logoKonum(w,h,iw,ih,konum){
    var k=Math.min(w,h),o=Math.min(k*0.18/Math.max(1,iw),k*0.12/Math.max(1,ih));
    var lw=Math.max(1,Math.round(iw*o)),lh=Math.max(1,Math.round(ih*o)),p=Math.round(k*0.04);
    var sag=konum==='sag-ust'||konum==='sag-alt',alt=konum==='sol-alt'||konum==='sag-alt';
    return {x:sag?w-p-lw:p,y:alt?h-p-lh:p,w:lw,h:lh};
  }

  /* ---------- çizim katmanı (önizleme + dışa aktarma ortak) ---------- */
  /* katman(js, hazir) → {gecisCiz(ctx,w,h,t), ustCiz(ctx,w,h,t)}: sıra klip → kararma → metinler → altyazı → logo */
  function katman(js,hz,C){
    C=C||Cz();var kl=js&&Array.isArray(js.klipler)?js.klipler:[],A=Alt(),cz=altyaziCizelge(js,hz,C);
    var l=js&&nesne(js.logo)?js.logo:null,img=l&&hz&&hz.logo&&hz.logo.kaynak===l.kaynak?hz.logo.img:null;
    function gecisCiz(ctx,w,h,t){
      var a=gecisAlfa(kl,t,C);if(!(a>0))return;
      ctx.save();ctx.globalAlpha=Math.min(1,a);ctx.fillStyle='black';ctx.fillRect(0,0,w,h);ctx.restore();
    }
    function ustCiz(ctx,w,h,t){
      var r=null;
      if(img&&img.naturalWidth>0)r=logoKonum(w,h,img.naturalWidth,img.naturalHeight,l.konum);
      if(cz&&A){var taban=r&&(l.konum==='sol-alt'||l.konum==='sag-alt')?r.y-Math.round(Math.min(w,h)*0.02):undefined;A.ciz(ctx,cz,t,w,h,{taban:taban})}
      if(r){ctx.save();ctx.globalAlpha=deger(l.opaklik,0.1,1,LOGO_VAR.opaklik);ctx.drawImage(img,r.x,r.y,r.w,r.h);ctx.restore()}
    }
    return {gecisCiz:gecisCiz,ustCiz:ustCiz,altyazi:cz};
  }

  /* ---------- müzik + miks ---------- */
  function sesVarMi(js,hz){
    if(!js)return false;
    if(nesne(js.muzik)&&Ses()&&Ses().parcaGecerli(js.muzik.parca))return true;
    return !!seslendirmeHazir(js,hz);
  }
  /* miksGerek(js,hz) → dışa aktarmada miks/limitleyici gerekir mi: müzik/seslendirme, kararma geçişi ya da %100 üstü klip düzeyi.
     Hiçbiri yoksa klip sesi E1b'deki gibi ham kalır (limitleyici yok). */
  function miksGerek(js,hz,C){
    if(sesVarMi(js,hz))return true;
    var kl=js&&Array.isArray(js.klipler)?js.klipler:[];
    if(gecisNoktalari(kl,C).length)return true;
    for(var i=0;i<kl.length;i++)if(klipKazanc(kl[i])>1)return true;
    return false;
  }
  /* logoEksik(js,hz) → projede logo var ama görüntüsü yüklenmedi (dışa aktarma logosuz çıkar; uyarı için) */
  function logoEksik(js,hz){
    var l=js&&nesne(js.logo)?js.logo:null;if(!l)return false;
    return !(hz&&hz.logo&&hz.logo.kaynak===l.kaynak&&hz.logo.img&&hz.logo.img.naturalWidth>0);
  }
  /* muzikUret(js,{sr,sure,dilimli=true,sinyal}) → Promise<Float32Array[2] (n=round(sure*sr))> | null. Ağ yok; PARCALAR sentezi. */
  function muzikUret(js,o){
    o=o||{};var S=Ses(),m=js&&js.muzik;
    if(!nesne(m)||!S||!S.parcaGecerli(m.parca)||!(o.sure>0))return Promise.resolve(null);
    var R=null;for(var i=0;i<S.PARCALAR.length;i++)if(S.PARCALAR[i].id===m.parca)R=S.PARCALAR[i];
    var sr=o.sr||48000,sure=o.sure,bpm=R?Math.round((R.bpm[0]+R.bpm[1])/2):112;
    var B=Math.max(4,Math.round(sure/(60/bpm))),a=Math.max(2,Math.round(B/3));
    var film={baslik:'smc-editor',bpm:bpm,tarz:'kinetik',sahneler:[{vurus:a,bolum:'hook'},{vurus:B-a,bolum:'peak'}]};
    var opt={ornekHizi:sr,kanal:2,parca:m.parca,sure:sure,sinyal:o.sinyal},n=Math.max(1,Math.round(sure*sr));
    var p;
    try{p=o.dilimli===false?Promise.resolve(S.sentezHam(film,opt)):S.sentezHamDilimli(film,opt)}catch(e){return Promise.reject(e)}
    return p.then(function(h){
      return h.muzik.map(function(k){if(k.length===n)return k;var y=new Float32Array(n);y.set(k.length>n?k.subarray(0,n):k);return y});
    });
  }
  /* miksUygula(K, js, {muzik, hazir, sr, klipSesi=true}) → {K, seslendirme} — K (Float32Array[], klip sesi; kazanç zaten uygulanmış)
     yerinde: geçiş zarfı → müzik (seslendirme altında alçaltma + giriş/çıkış söndürme + düzey) → seslendirme (−16 dB) → limitleyici (−1 dBFS) */
  function miksUygula(K,js,o){
    o=o||{};var S=Ses(),sr=o.sr||48000,n=K[0].length,kc=K.length,c,j;
    if(o.klipSesi!==false){var z=gecisZarf(js.klipler,n,sr,o.C);if(z)for(c=0;c<kc;c++)for(j=0;j<n;j++)K[c][j]*=z[j]}
    var sz=seslendirmeHazir(js,o.hazir),y=null;
    if(sz)y=S.seslendirmeYerlestir([{bas:0,bit:n/sr,buffer:sz.buffer}],{ornekHizi:sr,kanal:kc===1?1:2,n:n,hedefDb:HEDEF_DB,alcaltDb:ALCALT_DB});
    var m=js.muzik,mk=o.muzik;
    if(nesne(m)&&mk&&mk.length){
      var d=deger(m.duzey,0,1,MUZIK_VAR.duzey),Mz=[];
      for(c=0;c<kc;c++){var x=new Float32Array(n),q=mk[Math.min(c,mk.length-1)];x.set(q.length>n?q.subarray(0,n):q);Mz.push(x)}
      if(y&&y.zarf)for(c=0;c<kc;c++)for(j=0;j<n;j++)Mz[c][j]*=y.zarf[j];
      S.soldur(Mz,sr,{girisSn:deger(m.giris,0,5,MUZIK_VAR.giris),cikisSn:deger(m.cikis,0,5,MUZIK_VAR.cikis)});
      for(c=0;c<kc;c++)for(j=0;j<n;j++)K[c][j]+=Mz[c][j]*d;
    }
    if(y)for(c=0;c<kc;c++){var s=y.ses[Math.min(c,y.ses.length-1)];for(j=0;j<n;j++)K[c][j]+=s[j]}
    S.limitle(K,sr,TAVAN);
    return {K:K,seslendirme:y?y.sure:null};
  }

  /* ---------- seslendirme (TTS: mevcut /gen/tts + mevcut hak) ---------- */
  function jeton(){
    var dl=[];try{dl.push(kok.sessionStorage)}catch(_){}try{dl.push(kok.localStorage)}catch(_){}
    for(var i=0;i<dl.length;i++){
      var v=null;try{v=dl[i]&&dl[i].getItem('smc-oturum')}catch(_){v=null}
      if(!v)continue;
      if(v.charAt(0)==='{'){try{v=JSON.parse(v).token}catch(_){v=null}}
      if(typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v))return v;
    }
    return '';
  }
  function apiBase(belge){
    var m=belge&&belge.querySelector?belge.querySelector('meta[name="api-base"]'):null;
    return m?String(m.getAttribute('content')||'').replace(/\/+$/,''):'';
  }
  var DURUM=new Map(),HAZIR=new Map(),ORNEK_ON=new Map(),ORNEK_MAX=8;
  /* HAZIR yalnız son açılan projenin seslendirmesini tutar (başka projeye geçince eskisinin AudioBuffer'ı bırakılır) */
  function hazirKoy(pid,v){var k=String(pid||0),x=HAZIR.get(k);HAZIR.clear();if(v)HAZIR.set(k,v);else if(x&&v===undefined)HAZIR.set(k,x)}
  function projeDurum(pid){var k=String(pid||0);if(!DURUM.has(k))DURUM.set(k,{rid:'',ridSon:0,ridKar:0});return DURUM.get(k)}
  /* ttsAl({json, durum, dil, onayli, api, jeton, fetch, coz, sinyal}) → Promise<{anahtar, metin, buffer, kelimeler, kalan}>
     Hata: {kod, metin} (metin aivideo-seslendir.hataMetni, TR/EN). Geçerli rid yoksa ve onayli değilse istek atmadan
     {kod:'hak_onay_gerek'} (hak harcanmaz). */
  function ttsAl(o){
    var V=SV(),en=o.dil==='en',s=o.json&&o.json.seslendirme;
    function red(e){var x=e&&e.kod?e:{kod:'genel'};return Promise.reject({kod:x.kod,metin:V?V.hataMetni(x,en):metin(o.dil,'gecersiz',{alan:x.kod}),plan:x.plan||null})}
    if(!V)return red({kod:'genel'});
    if(!nesne(s)||!s.metin||!s.metin.trim())return Promise.reject({kod:'metin_bos',metin:metin(o.dil,'metin_bos')});
    var m=s.metin.trim(),ses=s.ses||V.sesFiltre([],o.dil)[0].id;
    return V.calistir({maddeler:[{i:0,metin:m}],durum:o.durum,ses:ses,dil:en?'en':'tr',zaman:true,onayli:!!o.onayli,api:o.api,jeton:o.jeton,
      fetch:o.fetch,coz:o.coz,sinyal:o.sinyal}).then(function(r){
      if(r.hata)return red(r.hata);
      if(r.atlanan.length)return red(r.atlanan[0].hata);
      var h=r.hazir[0];if(!h)return red({kod:'tts_hata'});
      return {anahtar:sesAnahtar(s),metin:m,buffer:h.buffer,kelimeler:h.kelimeler,kalan:r.kalan};
    },red);
  }

  /* ---------- oturum: panel + klip ayarları + önizleme sesi ---------- */
  /* kur({belge, dil, projeId, al()→json, kur(ek), degisti(kalsin), bildir(m,tur), V, C, ornek}) */
  function kur(o){
    var d=o.belge,dil=o.dil==='en'?'en':'tr',C=o.C||Cz(),V=o.V,T=function(k,p){return metin(dil,k,p)};
    hazirKoy(o.projeId);
    var hz={seslendirme:HAZIR.get(String(o.projeId||0))||null,logo:null},logoUrl=null,logoId=0;
    var oz={K:null,anahtar:'',el:null,tur:0,ac:null,soz:null,sozA:'',son:0},ttsAc=null,ui={},yokEdildi=false,dn={el:null,ac:null,tur:0};
    function el(tag,cls,txt,ozn){var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);return x}
    function js(){return o.al()}
    function bildir(m,t){if(o.bildir)o.bildir(m,t)}
    /* önizleme sesi yalnız miks anahtarı (müzik, toplam süre, seslendirme) değişince sıfırlanır; altyazı/logo/opaklık değişimi
       sentezlenmiş müziği atmaz */
    function guncelle(ek,kalsin){var a0=miksAnahtar(js());o.kur(ek);if(miksAnahtar(js())!==a0)sesSifirla();o.degisti(kalsin)}
    // f3: açılır listede (girdi.dom) etiket <span id=…-e>; ad tetikleyicinin aria-labelledby'sinden gelir ("etiket değer")
    function alan(etiket,id,girdi,ipucu){
      var k=el('div','ed-e2-alan'),ac=!!(girdi&&girdi.dom);
      k.appendChild(ac?el('span','ed-etiket',etiket,{id:id+'-e'}):el('label','ed-etiket',etiket,{'for':id}));k.appendChild(ac?girdi.dom:girdi);
      if(ipucu){var p=el('p','ince ed-ipucu',ipucu,{id:id+'-i'});girdi.setAttribute('aria-describedby',id+'-i');k.appendChild(p)}
      return k;
    }
    function secim(id,liste,v,ad){var s=acilirKur(d,id,kok&&kok.ck,ad);s.kur(liste);s.value=v;return s}
    function kaydirac(id,min,max,adim,v,yaz){
      var r=el('input','ed-aralik-i',null,{id:id,type:'range',min:String(min),max:String(max),step:String(adim)});
      r.value=String(v);r.setAttribute('aria-valuetext',yaz(v));return r;
    }
    function onay(n,k){
      var ckO=kok&&kok.ckOdak;
      if(ckO&&typeof ckO.onayDialog==='function'&&kok.ck&&typeof kok.ck.onayla==='function')
        return Promise.resolve(ckO.onayDialog({baslik:T('onay_baslik'),metin:T('onay_metin',{n:n,k:k}),tamam:T('onay_tamam'),iptal:T('onay_iptal'),donus:ui.sesB})).then(Boolean,function(){return false});
      return new Promise(function(ok){
        ui.onayM.textContent=T('onay_baslik')+' '+T('onay_metin',{n:n,k:k});ui.onaySat.hidden=false;ui.sesB.disabled=true;
        function bit(v){ui.onaySat.hidden=true;ui.sesB.disabled=false;ui.onayE.removeEventListener('click',e);ui.onayH.removeEventListener('click',h);ok(v)}
        function e(){bit(true)}function h(){bit(false)}
        ui.onayE.addEventListener('click',e);ui.onayH.addEventListener('click',h);ui.onayE.focus();
      });
    }
    function sesDurumYaz(){
      if(!ui.sesD)return;var j=js(),sz=seslendirmeHazir(j,hz);
      ui.sesD.textContent=sz?T('ses_hazir',{s:C.sureBicim(sesSure(sz))}):hz.seslendirme?T('ses_eski'):T('ses_yok');
    }
    function seslendir(onayli){
      if(o.ornek){bildir(T('ornek'),'bilgi');return}
      var j=js(),s=j.seslendirme;
      if(!nesne(s)||!s.metin||!s.metin.trim()){bildir(T('metin_bos'),'uyari');if(ui.sesM)ui.sesM.focus();return}
      if(ttsAc)return;
      var ac=typeof kok.AbortController==='function'?new kok.AbortController():null;ttsAc=ac||{};
      ui.sesB.disabled=true;ui.sesD.textContent=T('ses_bekle');
      ttsAl({json:j,durum:projeDurum(o.projeId),dil:dil,onayli:onayli,api:apiBase(d),jeton:jeton(),fetch:kok.fetch?kok.fetch.bind(kok):null,sinyal:ac?ac.signal:null})
        .then(function(r){
          ttsAc=null;if(yokEdildi)return;ui.sesB.disabled=false;
          hz.seslendirme=r;hazirKoy(o.projeId,r);sesSifirla();sesDurumYaz();o.degisti('e2');
        },function(e){
          ttsAc=null;if(yokEdildi)return;ui.sesB.disabled=false;sesDurumYaz();
          if(e&&e.kod==='hak_onay_gerek'&&!onayli){var m=s.metin.trim();onay(1,m.length).then(function(ok){if(ok&&!yokEdildi)seslendir(true)});return}
          if(e&&e.kod==='iptal')return;
          bildir(hataYazi(e),'hata');
        });
    }
    /* seçili sesin ücretsiz örneği: ikinci basış ya da ses değişimi durdurur; AudioContext jest içinde eşzamanlı alınır (iOS) */
    function dinleDur(){
      dn.tur++;
      if(dn.ac){try{dn.ac.abort()}catch(_){}dn.ac=null}
      if(dn.el){try{dn.el.durdur()}catch(_){}dn.el=null}
      if(ui.dinB){ui.dinB.textContent=T('dinle');ui.dinB.removeAttribute('aria-busy')}
    }
    function dinle(){
      var calar=!!(dn.el||dn.ac);dinleDur();if(calar)return;
      if(o.ornek){bildir(T('ornek'),'bilgi');return}
      var V2=SV(),S=Ses(),api=apiBase(d);
      if(!V2||!S){bildir(T('dinle_yok'),'hata');return}
      if(!api||!kok.fetch){bildir(V2.hataMetni({kod:'ag'},dil==='en'),'hata');return}
      var c=null;try{c=S.baglam()}catch(_){c=null}
      if(!c){bildir(T('dinle_yok'),'hata');return}
      var ses=ui.sesS.value||V2.sesFiltre([],dil)[0].id,a=ses+'|'+dil,tur=dn.tur;
      var ac=typeof kok.AbortController==='function'?new kok.AbortController():null;dn.ac=ac||{};
      ui.dinB.textContent=T('durdur');ui.dinB.setAttribute('aria-busy','true');
      var h=ORNEK_ON.get(a);
      var p=h?Promise.resolve(h):V2.ttsIste({api:api,jeton:jeton(),govde:{ornek:true,ses:ses,dil:dil},fetch:kok.fetch.bind(kok),sinyal:ac?ac.signal:null})
        .then(function(r){return V2.sesCoz(r.ab,c)}).then(function(buf){if(ORNEK_ON.size>=ORNEK_MAX)ORNEK_ON.clear();ORNEK_ON.set(a,buf);return buf});
      p.then(function(buf){
        if(tur!==dn.tur||yokEdildi)return;
        dn.ac=null;ui.dinB.removeAttribute('aria-busy');
        var y=S.oynat(buf,{baglam:c});if(!y){dinleDur();return}
        dn.el=y;y.bitince(function(){if(tur===dn.tur)dinleDur()});
      },function(e){
        if(tur!==dn.tur||yokEdildi)return;
        dinleDur();
        if(e&&e.kod==='iptal')return;
        bildir(V2.hataMetni(e,dil==='en'),'hata');
      });
    }
    /* ttsAl ret metni M / aivideo-seslendir.hataMetni'nden gelir (ham ayrıntı yok) */
    function hataYazi(x){return x&&typeof x.metin==='string'&&x.metin?x.metin:T('ses_yok')}
    function sesListesi(){
      var V2=SV();if(!V2)return;
      var doldur=function(l){
        var sel=ui.sesS,v=nesne(js().seslendirme)&&js().seslendirme.ses||'';
        sel.kur(V2.sesGrupla(l,dil==='en').map(function(g){return {baslik:g.baslik,ogeler:g.sesler.map(function(x){return [x.id,x.ad]})}}));
        if(v&&l.some(function(x){return x.id===v}))sel.value=v;
      };
      doldur(V2.sesFiltre([],dil));
      if(o.ornek)return;
      var api=apiBase(d);if(!api||!kok.fetch)return;
      V2.seslerAl({api:api,fetch:kok.fetch.bind(kok)}).then(function(r){if(!yokEdildi&&r&&r.durum==='acik')doldur(V2.sesFiltre(r.sesler,dil))});
    }
    function temizle(x){while(x&&x.firstChild)x.removeChild(x.firstChild)}
    /* logo: marka kiti (tembel varlik-kit) → varlik:N; görüntü V.blobUrl (sahiplik sunucuda), bırakınca V.tamBirak */
    function kitLogo(){
      var Y=kok.ckModulAl||function(a,v){return import('/assets/'+a+'?v='+v)};
      return Promise.resolve().then(function(){return Y('varlik-kit.js','f10')}).then(function(){var K=kok.smcKit;return K&&typeof K.al==='function'?K.al():null})
        .then(function(k){return k&&k.logo_id?k.logo_id:0},function(){return 0});
    }
    function logoBirak(){if(logoId&&V&&typeof V.tamBirak==='function')V.tamBirak(logoId);logoId=0;logoUrl=null;hz.logo=null}
    function logoYukle(){
      var l=js().logo;if(!nesne(l)||o.ornek||!V||!C)return;
      var id=C.varlikId(l.kaynak);if(!id||(hz.logo&&hz.logo.kaynak===l.kaynak))return;
      logoBirak();logoId=id;var kaynak=l.kaynak;
      Promise.resolve(V.blobUrl(id,false)).then(function(u){
        if(yokEdildi||logoId!==id||!u)return;
        var img=new kok.Image();img.decoding='async';
        img.addEventListener('load',function(){if(yokEdildi||logoId!==id)return;logoUrl=u;hz.logo={kaynak:kaynak,img:img};o.degisti('e2')});
        img.addEventListener('error',function(){if(yokEdildi||logoId!==id)return;logoBirak();bildir(T('logo_hata'),'hata')});
        img.src=u;
      },function(){if(yokEdildi||logoId!==id)return;logoBirak();bildir(T('logo_hata'),'hata')});
    }
    function logoAc(acik){
      if(!acik){logoBirak();guncelle({logo:undefined},'e2');konumGoster();return}
      if(o.ornek){bildir(T('ornek'),'bilgi');ui.logoC.checked=false;return}
      ui.logoC.disabled=true;
      kitLogo().then(function(id){
        if(yokEdildi)return;ui.logoC.disabled=false;
        var ref=id&&C?('varlik:'+id):'';
        if(!ref||!VARLIK_RE.test(ref)){ui.logoC.checked=false;bildir(T('logo_yok'),'uyari');return}
        guncelle({logo:{kaynak:ref,konum:ui.konS.value,opaklik:Number(ui.opR.value)}},'e2');konumGoster();logoYukle();
      });
    }
    function konumGoster(){var l=nesne(js().logo);ui.logoAy.hidden=!l}

    /* E2 paneli (proje sayfasında, metin katmanının altında) */
    function panel(){
      var j=js(),sec=el('section','ed-e2',null,{'aria-labelledby':'ed-e2-b'});
      sec.appendChild(el('h2','ed-h2',T('baslik'),{id:'ed-e2-b'}));
      // müzik
      var mz=nesne(j.muzik)?j.muzik:null,S=Ses(),g1=el('fieldset','ed-e2-grup');g1.appendChild(el('legend','ed-e2-bas',T('muzik')));
      var pl=[['',T('muzik_yok')]].concat(S?S.PARCALAR.map(function(p){return [p.id,p.ad[dil]]}):[]);
      // E8: seçim + düzey aynı satırda; legend zaten "Arka plan müziği" — etiket yalnız ekran okuyucuya (çift başlık yok)
      var mS=secim('ed-e2-muzik',pl,mz?mz.parca:'',T('muzik')),mSat=el('div','ed-e2-sira'),mA=alan(T('muzik'),'ed-e2-muzik',mS,T('alcalt_not'));
      mA.firstChild.className='ed-etiket sr';mSat.appendChild(mA);g1.appendChild(mSat);
      var mAy=el('div','ed-e2-ay');
      var yz=function(v){return T('yuzde',{n:Math.round(v*100)})},sn=function(v){return T('sn',{n:String(v).replace('.',dil==='en'?'.':',')})};
      var dR=kaydirac('ed-e2-mduzey',0,1,0.05,mz?deger(mz.duzey,0,1,0.5):0.5,yz),gR=kaydirac('ed-e2-mgiris',0,5,0.5,mz?deger(mz.giris,0,5,1):1,sn),cR=kaydirac('ed-e2-mcikis',0,5,0.5,mz?deger(mz.cikis,0,5,2):2,sn);
      var dA=alan(T('muzik_duzey'),'ed-e2-mduzey',dR);mSat.appendChild(dA);mAy.appendChild(alan(T('giris'),'ed-e2-mgiris',gR));mAy.appendChild(alan(T('cikis'),'ed-e2-mcikis',cR));
      function mGoster(v){mAy.hidden=!v;dA.hidden=!v}
      mGoster(!!mz);g1.appendChild(mAy);g1.setAttribute('data-ed8','muzik');sec.appendChild(g1);
      function muzikYaz(){
        if(!mS.value){guncelle({muzik:undefined},'e2');mGoster(false);return}
        var m={parca:mS.value},dv=yuv(Number(dR.value)),gv=yuv(Number(gR.value)),cv=yuv(Number(cR.value));
        if(dv!==MUZIK_VAR.duzey)m.duzey=dv;if(gv!==MUZIK_VAR.giris)m.giris=gv;if(cv!==MUZIK_VAR.cikis)m.cikis=cv;
        guncelle({muzik:m},'e2');mGoster(true);
      }
      mS.addEventListener('change',muzikYaz);
      [[dR,yz],[gR,sn],[cR,sn]].forEach(function(x){x[0].addEventListener('change',muzikYaz);x[0].addEventListener('input',function(){x[0].setAttribute('aria-valuetext',x[1](Number(x[0].value)))})});
      // seslendirme
      var sl=nesne(j.seslendirme)?j.seslendirme:null,g2=el('fieldset','ed-e2-grup');g2.appendChild(el('legend','ed-e2-bas',T('seslendirme')));
      ui.sesM=el('textarea','kutu ed-e2-metin',null,{id:'ed-e2-smetin',rows:'3',maxlength:String(METIN_MAX)});ui.sesM.value=sl?sl.metin:'';
      // f3 (UX adım 7): legend "Seslendirme" başlık; metin kutusunun etiketi yalnız ekran okuyucuya (çift başlık yok)
      var smA=alan(T('ses_metin'),'ed-e2-smetin',ui.sesM,T('ses_kayit_not'));smA.firstChild.className='ed-etiket sr';g2.appendChild(smA);
      // E8: ses seçimi + Seslendir düğmesi + durum tek satırda (tek grup)
      var sSat=el('div','ed-e2-sira');ui.sesS=secim('ed-e2-ses',[],'',T('ses_sec'));sSat.appendChild(alan(T('ses_sec'),'ed-e2-ses',ui.sesS));
      var sat=el('div','ed-e2-satir');ui.sesB=el('button','btn btn-cizgi btn-kucuk',T('seslendir'),{type:'button'});
      ui.dinB=el('button','btn btn-cizgi btn-kucuk ed-e2-dinle',T('dinle'),{type:'button','aria-describedby':'ed-e2-dinle-n'});
      ui.sesD=el('span','ince ed-e2-durum',null,{role:'status'});sat.appendChild(ui.dinB);sat.appendChild(ui.sesB);sat.appendChild(ui.sesD);sSat.appendChild(sat);g2.appendChild(sSat);
      g2.appendChild(el('p','ince ed-e2-not',T('dinle_not'),{id:'ed-e2-dinle-n'}));
      ui.onaySat=el('div','ed-e2-onay');ui.onaySat.hidden=true;ui.onayM=el('p','ed-e2-onay-m');
      ui.onayE=el('button','btn btn-ana btn-kucuk',T('onay_tamam'),{type:'button'});ui.onayH=el('button','btn btn-metin btn-kucuk',T('onay_iptal'),{type:'button'});
      ui.onaySat.appendChild(ui.onayM);ui.onaySat.appendChild(ui.onayE);ui.onaySat.appendChild(ui.onayH);g2.appendChild(ui.onaySat);g2.setAttribute('data-ed8','ses');sec.appendChild(g2);
      function sesYaz(){
        var m=ui.sesM.value;
        if(!m.trim()&&!ui.sesS.value)guncelle({seslendirme:undefined},'e2');
        else{var s={metin:m.slice(0,METIN_MAX)};if(ui.sesS.value)s.ses=ui.sesS.value;guncelle({seslendirme:s},'e2')}
        sesDurumYaz();
      }
      ui.sesM.addEventListener('input',sesYaz);ui.sesS.addEventListener('change',function(){dinleDur();sesYaz()});ui.sesB.addEventListener('click',function(){seslendir(false)});
      ui.dinB.addEventListener('click',dinle);
      // altyazı
      var ay=nesne(j.altyazi)?j.altyazi:null,g3=el('fieldset','ed-e2-grup');g3.appendChild(el('legend','ed-e2-bas',T('altyazi')));
      var aC=el('input',null,null,{id:'ed-e2-altyazi',type:'checkbox'});aC.checked=!!(ay&&ay.acik);
      var aL=el('label','ed-e2-kutu');aL.appendChild(aC);aL.appendChild(d.createTextNode(' '+T('altyazi_ac')));g3.appendChild(aL);
      var aAy=el('div','ed-e2-ay');
      // E8: kaynak kit segment denetimi (radio grubu; ok tuşları kit segBagla), metin alanı yalnız "Elle yaz"da
      var kip=ay&&ay.kip==='elle'?'elle':'oto',kA=el('div','ed-e2-alan');kA.appendChild(el('span','ed-etiket',T('kip'),{id:'ed-e2-kip-b'}));
      var kG=el('div','ck-seg ed-e2-seg',null,{id:'ed-e2-kip',role:'radiogroup','aria-labelledby':'ed-e2-kip-b','aria-describedby':'ed-e2-kip-i'});
      [['elle',T('kip_elle')],['oto',T('kip_oto')]].forEach(function(x){
        var b=el('button',null,x[1],{type:'button',role:'radio','aria-checked':x[0]===kip?'true':'false','data-deger':x[0]});b.tabIndex=x[0]===kip?0:-1;kG.appendChild(b);
      });
      kA.appendChild(kG);kA.appendChild(el('p','ince ed-ipucu',T('altyazi_ipucu'),{id:'ed-e2-kip-i'}));aAy.appendChild(kA);
      function kipSec(v){if(v!=='elle'&&v!=='oto')return;kip=v;altYaz()}
      kG.addEventListener('ck-secim',function(ev){kipSec(ev&&ev.detail&&ev.detail.deger)});
      var ckV=kok&&kok.ck&&typeof kok.ck.baslat==='function';
      if(!ckV)kG.addEventListener('click',function(ev){
        var b=ev.target&&ev.target.closest?ev.target.closest('[role="radio"]'):null;if(!b)return;
        Array.prototype.forEach.call(kG.querySelectorAll('[role="radio"]'),function(x){x.setAttribute('aria-checked',x===b?'true':'false');x.tabIndex=x===b?0:-1});
        kipSec(b.getAttribute('data-deger'));
      });
      var aM=el('textarea','kutu ed-e2-metin',null,{id:'ed-e2-ametin',rows:'3',maxlength:String(METIN_MAX)});aM.value=ay&&ay.metin||'';
      var aMk=alan(T('altyazi_metin'),'ed-e2-ametin',aM);aAy.appendChild(aMk);g3.appendChild(aAy);g3.setAttribute('data-ed8','altyazi');sec.appendChild(g3);
      if(ckV)kok.ck.baslat(g3);
      function altGoster(){aAy.hidden=!aC.checked;aMk.hidden=kip!=='elle'}
      function altYaz(){
        if(!aC.checked&&!aM.value)guncelle({altyazi:undefined},'e2');
        else{var a={acik:aC.checked,kip:kip==='elle'?'elle':'oto'};if(aM.value)a.metin=aM.value.slice(0,METIN_MAX);guncelle({altyazi:a},'e2')}
        altGoster();
      }
      aC.addEventListener('change',altYaz);aM.addEventListener('input',altYaz);altGoster();
      // logo
      var lg=nesne(j.logo)?j.logo:null,g4=el('fieldset','ed-e2-grup');g4.appendChild(el('legend','ed-e2-bas',T('logo')));
      ui.logoC=el('input',null,null,{id:'ed-e2-logo',type:'checkbox'});ui.logoC.checked=!!lg;
      var lL=el('label','ed-e2-kutu');lL.appendChild(ui.logoC);lL.appendChild(d.createTextNode(' '+T('logo_ac')));g4.appendChild(lL);
      ui.logoAy=el('div','ed-e2-ay');
      ui.konS=secim('ed-e2-konum',KONUMLAR.map(function(k){return [k,T(k.replace('-','_'))]}),lg?lg.konum:LOGO_VAR.konum,T('konum'));
      var opV=lg?deger(lg.opaklik,0.1,1,LOGO_VAR.opaklik):LOGO_VAR.opaklik;
      ui.opR=kaydirac('ed-e2-opak',0.1,1,0.05,opV,yz);
      ui.logoAy.appendChild(alan(T('konum'),'ed-e2-konum',ui.konS));ui.logoAy.appendChild(alan(T('opaklik'),'ed-e2-opak',ui.opR));
      g4.appendChild(ui.logoAy);g4.setAttribute('data-ed8','logo');sec.appendChild(g4);
      function logoYaz(){var l=js().logo;if(!nesne(l))return;guncelle({logo:{kaynak:l.kaynak,konum:ui.konS.value,opaklik:yuv(Number(ui.opR.value))}},'e2')}
      ui.logoC.addEventListener('change',function(){logoAc(ui.logoC.checked)});
      ui.konS.addEventListener('change',logoYaz);ui.opR.addEventListener('change',logoYaz);
      ui.opR.addEventListener('input',function(){ui.opR.setAttribute('aria-valuetext',yz(Number(ui.opR.value)))});
      konumGoster();sesListesi();sesDurumYaz();logoYukle();
      return sec;
    }

    /* seçili klip: ses düzeyi + sessiz + geçiş (editor.js seciliCiz içinde) */
    function klipAyar(i){
      var kl=js().klipler,k=kl[i],kap=el('div','ed-e2-klip');if(!k)return kap;
      function yaz(y){var yeni=js().klipler.slice();yeni[i]=y;guncelle({klipler:yeni},'secili')}
      if(k.tur!=='gorsel'){
        var s=nesne(k.ses)?k.ses:{},dz=sayi(s.duzey)?kis(s.duzey,0,2):1;
        var yz=function(v){return T('yuzde',{n:Math.round(v*100)})};
        var r=kaydirac('ed-e2-kduzey',0,2,0.05,dz,yz);
        var c=el('span','ed-aralik-d',yz(dz),{'aria-hidden':'true'});
        var bs=el('div','ed-aralik-bas');bs.appendChild(el('label','ed-etiket',T('klip_ses'),{'for':'ed-e2-kduzey'}));bs.appendChild(c);
        var ak=el('div','ed-aralik');ak.appendChild(bs);ak.appendChild(r);
        var not=el('p','ince ed-ipucu',T('onizleme_not'),{id:'ed-e2-kduzey-i'});r.setAttribute('aria-describedby','ed-e2-kduzey-i');ak.appendChild(not);
        var sc=el('input',null,null,{id:'ed-e2-sessiz',type:'checkbox'});sc.checked=s.sessiz===true;
        var sl=el('label','ed-e2-kutu');sl.appendChild(sc);sl.appendChild(d.createTextNode(' '+T('sessiz')));
        r.addEventListener('input',function(){var v=Number(r.value);c.textContent=yz(v);r.setAttribute('aria-valuetext',yz(v))});
        r.addEventListener('change',function(){yaz(klipSesKur(js().klipler[i],{duzey:Number(r.value),sessiz:sc.checked}))});
        sc.addEventListener('change',function(){yaz(klipSesKur(js().klipler[i],{duzey:Number(r.value),sessiz:sc.checked}))});
        kap.appendChild(ak);kap.appendChild(sl);
      }
      if(i>0){
        var gS=secim('ed-e2-gecis',[['kes',T('kes')],['soluk',T('soluk')]],k.gecis==='soluk'?'soluk':'kes',T('gecis'));
        gS.addEventListener('change',function(){yaz(gecisKur(js().klipler[i],gS.value))});
        kap.appendChild(alan(T('gecis'),'ed-e2-gecis',gS,T('gecis_not')));
      }
      return kap;
    }

    /* önizleme sesi: müzik + seslendirme WebAudio ile (klip sesi <video> öğesinde, editor-oynat) */
    function sesSifirla(){sesDur();oz.K=null;oz.anahtar='';oz.soz=null;oz.sozA='';if(oz.ac){try{oz.ac.abort()}catch(_){}oz.ac=null}}
    function miksAnahtar(j){return JSON.stringify([j&&j.muzik||null,C.toplamSure(j&&j.klipler||[]),(seslendirmeHazir(j,hz)||{}).anahtar||''])}
    /* aynı anahtar için süren sentez paylaşılır (art arda oynat/git/hizala aynı müziği iki kez sentezlemez) */
    function onizMiks(){
      var j=js(),S=Ses();if(!S||!sesVarMi(j,hz))return Promise.resolve(null);
      var a=miksAnahtar(j);if(oz.K&&oz.anahtar===a)return Promise.resolve(oz.K);
      if(oz.soz&&oz.sozA===a)return oz.soz;
      var top=C.toplamSure(j.klipler);if(!(top>0))return Promise.resolve(null);
      if(oz.ac){try{oz.ac.abort()}catch(_){}}
      var ac=kok&&typeof kok.AbortController==='function'?new kok.AbortController():null;oz.ac=ac;
      var p=muzikUret(j,{sr:ONIZ_SR,sure:top,sinyal:ac?ac.signal:null}).then(function(mk){
        var n=Math.max(1,Math.round(top*ONIZ_SR)),K=[new Float32Array(n),new Float32Array(n)];
        miksUygula(K,j,{muzik:mk,hazir:hz,sr:ONIZ_SR,klipSesi:false});
        if(oz.ac===ac)oz.ac=null;if(oz.soz===p){oz.soz=null;oz.sozA=''}
        oz.K=K;oz.anahtar=a;return K;
      },function(e){if(oz.ac===ac)oz.ac=null;if(oz.soz===p){oz.soz=null;oz.sozA=''}throw e});
      oz.soz=p;oz.sozA=a;return p;
    }
    function sesOynat(t,tAl){
      var S=Ses();sesDur();if(!S||!sesVarMi(js(),hz))return;
      var bg=null;try{bg=S.baglam()}catch(_){bg=null}if(!bg)return;
      var tur=++oz.tur;
      onizMiks().then(function(K){
        if(!K||tur!==oz.tur||yokEdildi)return;
        var b=typeof tAl==='function'?tAl():t;
        oz.el=S.oynat(K,{bas:Math.max(0,b),baglam:bg,ornekHizi:ONIZ_SR});oz.son=bg.currentTime;
      },function(){});
    }
    /* sesHizala(t): WebAudio saati video saatinden KAYMA_SN'den çok saparsa sesi t'den yeniden başlatır (bekleme/takılma,
       görsel klipte duvar saati). Bağlam çalışmıyorsa (askıda) ya da son başlatmadan HIZALA_ARA_SN geçmediyse dokunmaz. */
    function sesHizala(t){
      var e=oz.el;if(!e||!sayi(t)||!e.baglam)return false;
      var bg=e.baglam,n=bg.currentTime;if(bg.state&&bg.state!=='running')return false;
      if(n-oz.son<HIZALA_ARA_SN)return false;
      if(Math.abs((n-e.baslangic)-t)<=KAYMA_SN)return false;
      sesOynat(t);return true;
    }
    function sesDur(){oz.tur++;if(oz.el){try{oz.el.durdur()}catch(_){}oz.el=null}}
    /* oynatıcı eki (editor-oynat yukle 5. bağımsız değişken) */
    function ek(){
      var j=js(),kt=katman(j,hz,C);
      return {gecisCiz:kt.gecisCiz,ustCiz:kt.ustCiz,ciz:true,
        kazanc:function(i){var k=js().klipler[i];return klipKazanc(k)},
        alfa:function(t){return gecisAlfa(js().klipler,t,C)},
        sesOynat:sesOynat,sesDur:sesDur,sesHizala:sesHizala};
    }
    /* dışa aktarma eki (editor-disa aktar o.E2) */
    function disa(){return {mod:api,hazir:{seslendirme:hz.seslendirme,logo:hz.logo}}}
    function dogrula(){var e=e2Dogrula(js());return e?T('gecersiz',{alan:e.alan}):''}
    function yokEt(){yokEdildi=true;dinleDur();sesSifirla();if(ttsAc&&ttsAc.abort){try{ttsAc.abort()}catch(_){}}ttsAc=null;logoBirak()}
    return {panel:panel,klipAyar:klipAyar,ek:ek,disa:disa,dogrula:dogrula,yokEt:yokEt,sesDur:sesDur};
  }

  var api={M:M,metin:metin,GECIS_SN:GECIS_SN,KONUMLAR:KONUMLAR,MUZIK_VAR:MUZIK_VAR,LOGO_VAR:LOGO_VAR,TAVAN:TAVAN,
    klipKazanc:klipKazanc,klipSesKur:klipSesKur,gecisKur:gecisKur,gecisNoktalari:gecisNoktalari,gecisAlfa:gecisAlfa,gecisZarf:gecisZarf,
    e2Dogrula:e2Dogrula,KAYMA_SN:KAYMA_SN,sozcukZamanla:sozcukZamanla,seslendirmeHazir:seslendirmeHazir,sesAnahtar:sesAnahtar,altyaziCizelge:altyaziCizelge,
    logoKonum:logoKonum,katman:katman,sesVarMi:sesVarMi,miksGerek:miksGerek,logoEksik:logoEksik,muzikUret:muzikUret,miksUygula:miksUygula,ttsAl:ttsAl,projeDurum:projeDurum,
    jeton:jeton,apiBase:apiBase,kur:kur,acilirKur:acilirKur};
  if(kok)kok.smcEditorSes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:null);
