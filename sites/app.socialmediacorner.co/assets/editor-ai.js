/* editor-ai.js?v=f3 — SMC Editör E3 (AI kurgu) + E4 (elle düzeltme, AI ile düzelt, geri al) istemci çekirdeği (window.smcEditorAI).
   Bu fazda DOM'a dokunmaz ve kendiliğinden ağ isteği atmaz: istek kurucular gövde döndürür; ağ çağrısı yapan yardımcılar E1a'nın API
   sarmalayıcısını parametre olarak alır: istek(yol, yontem, govde, secenek{signal}) → Promise<JSON + _s (HTTP durum)> (smc-hesap.js
   istek kalıbı; ağ hatasında {error:"network", _s:0}). Kullanıcı ve AI metni yalnız veridir.
   Sunucu sözleşmesi (main'de canlı; form-worker/src/editor-ai.js #934, editor-gecmis.js #935):
   - POST /app/editor/:id/ai  kip "kurgu" (10 kredi): {kip, surum, not:{hedef_sn 15|30|60, platform, amac?, ton?}, klipler:[özet]}
                              kip "revize" (5 kredi): {kip, surum, istek (1..300), not? (hedef_sn isteğe bağlı), klipler:[özet],
                                kurgu:{klipler:[{id,kaynak,araliklar,kilit?}], metinler:[{id,t_bas,t_bit,metin,kilit?}],
                                       gecisler:[{id,sonra_i,tur,kilit?}], baslik?, muzik_onerisi?}}
     → {ok, kurgu:{klipler, metinler, gecisler, baslik, muzik_onerisi, toplam_sn}, kredi:{dusen, bakiye}, uyari?}. Uç projeye YAZMAZ:
     istemci sonucu projeye uygular ve normal PUT ile kaydeder. surum = projenin veritabanı sürümü (GET/PUT proje.surum), json.surum DEĞİL.
   - GET  /app/editor/:id/gecmis → {gecmis:[{surum, boyut, created_at}]};  POST /app/editor/:id/gecmis {surum} → {json, surum, created_at}
   - POST /app/editor/:id/geri {kip, puan 1|-1, not? ≤ 500} → {}
   Proje modeli (E1a editor-cizelge.js): {surum:1, oran, klipler:[{kaynak:"varlik:<id>", tur:"video"|"gorsel", bas, bit, sure?}]}, E1b
   metinler:[{metin, konum, bas, sure}]. Bu modül öğelere "ai" etiketi ekler: klip/metin ai:{id, kilit?}, geçiş klibin ai.gecis
   {id, tur, kilit?} alanında (grubun son klibinde); proje.ai:{baslik, muzik_onerisi}. ai etiketi olmayan öğe kullanıcınındır ve
   kilitli sayılır; "AI" rozeti = ai var ve kilit yok. */
(function(kok){
'use strict';
var M={
  tr:{
    ag:'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',
    zaman:'Yanıt gecikti; yeniden dene.',
    oturum:'Oturumun sona erdi. Yeniden giriş yapıp tekrar dene.',
    kredi_on:'Kredin yetmiyor',
    kredi_gerekli:': bu işlem {gerekli} kredi ister',
    kredi_bakiye:', kalan {bakiye}',
    plan:'Bu özellik ücretli planlarda var. Planını yükseltip yeniden dene.',
    eposta:'Önce e-posta adresini doğrula, sonra yeniden dene.',
    deneme_bitti:'Deneme süren bitti. Devam etmek için bir plan seç.',
    varlik:'Çizelgedeki bir dosya artık kütüphanende yok. O klibi silip yeniden kaydet.',
    varlik_tur:'Çizelgedeki bir dosyanın türü uygun değil.',
    proje_yok:'Proje bulunamadı; silinmiş olabilir.',
    surum_yok:'Bu kayıt artık geçmişte yok.',
    cakisma:'Proje başka sekmede değişti',
    boyut:'Proje AI için çok büyük. Bazı klipleri ya da metinleri çıkarıp yeniden dene.',
    engel:'Bu bağlantıdan erişim şu an engelli. Destek ekibiyle iletişime geç.',
    cok_buyuk:'Kurgu, AI ile düzeltmek için çok uzun. Bazı klipleri ya da metinleri çıkarıp yeniden dene.',
    reddedildi:'AI bu isteği yanıtlamadı; kredin iade edildi. Notunu değiştirip yeniden dene.',
    gun_siniri:'Bugünkü AI kurgu hakkın doldu ({max}). Yarın yeniden dene.',
    gun_tavan:'AI bugün çok yoğun. Yarın yeniden dene.',
    geri_siniri:'Bu proje için bugün yeterince geri bildirim gönderdin. Teşekkürler!',
    cok_istek:'Çok fazla deneme. Biraz bekleyip yeniden dene.',
    ai_bos:'AI kullanılabilir bir kurgu çıkaramadı; kredin iade edildi. Notunu değiştirip yeniden dene.',
    ai_bos_revize:'AI kullanılabilir bir düzeltme çıkaramadı; kredin iade edildi. İsteğini değiştirip yeniden dene.',
    ai_degismedi:'İsteğine göre AI kurguda değiştirecek bir şey bulamadı; kredin iade edildi. Kesim, sıra, metin, geçiş, başlık ya da müzikle ilgili bir değişiklik isteyip yeniden dene.',
    ai_suzgec:'AI’nın önerisi senin yazmadığın bir rakam ya da iddia içerdiği için uygulanmadı; kredin iade edildi. Kullanmak istediğin rakamı ya da ifadeyi isteğine yazıp yeniden dene.',
    uygulanamadi:'AI önerisi projene uygulanamadı; kurgun değişmedi. Bu deneme kredinden düşüldü; yeniden denemek yine kredi harcar.',
    llm_hata:'AI yanıtı tamamlanamadı; kredin iade edildi. Yeniden dene.',
    llm_yogun:'AI şu an yoğun; kredin iade edildi. Biraz sonra yeniden dene.',
    llm_gecikti:'AI yanıtı gecikti; kredin iade edildi. Yeniden dene.',
    not_ready:'Editör şu an hazırlanıyor. Biraz sonra yeniden dene.',
    gecmis_hazir_degil:'Sürüm geçmişi henüz hazır değil. Biraz sonra yeniden dene.',
    istek_bozuk:'İstek hazırlanamadı. Sayfayı yenileyip yeniden dene.',
    ozet_bozuk:'Klip özeti okunamadı. Klipleri yeniden analiz edip tekrar dene.',
    hedef:'Hedef süreyi seç: 15, 30 ya da 60 saniye.',
    platform:'Listeden bir platform seç.',
    amac:'Amaç en çok 300 karakter olabilir.',
    ton:'Ton en çok 40 karakter olabilir.',
    duzelt_istek:'Düzeltme isteği 1 ile 300 karakter arasında olmalı.',
    geri_not:'Not en çok 500 karakter olabilir.',
    kilit_kisa:'Kilitli bir öğe 0,3 saniyeden kısa. Uzat ya da kilidini aç.',
    ozet_eksik:'Bir klibin özeti eksik. Klipleri yeniden analiz edip tekrar dene.',
    sure_disi:'Bir klibin kesimi dosyanın süresini aşıyor. Kesimi düzeltip yeniden dene.',
    cok_klip:'AI en çok 40 klip grubuyla çalışır. Bazı klipleri çıkarıp yeniden dene.',
    cok_metin:'AI en çok 30 metinle çalışır. Bazı metinleri çıkarıp yeniden dene.',
    metin_gecersiz:'Bir metin boş ya da 120 karakterden uzun. Düzeltip yeniden dene.',
    mesgul:'AI isteği zaten sürüyor. Bitmesini bekle.',
    durduruldu:'İstek durduruldu.',
    eski:'Proje bu arada değişti; AI sonucu uygulanmadı. Yeniden dene.',
    genel:'Bir sorun oldu. Yeniden dene.',
    u_kilit_sure_disi:'Kilitli bir metin videonun süresini aşıyor; zamanını kontrol et.',
    u_kilit_gecis_disi:'Kilitli bir geçiş artık iki klip arasında değil.',
    u_klip_yok:'AI’nın önerdiği bir klip projede yok; atlandı.',
    u_aralik_gecersiz:'AI’nın önerdiği bir kesim geçersizdi; atlandı.',
    u_metin_gecersiz:'AI’nın önerdiği bir metin uygun değildi; atlandı.',
    u_metin_cok:'En çok 20 metin olabilir; fazlası eklenmedi.',
    u_klip_cok:'Zaman çizelgesi en çok 200 klip alır; fazlası eklenmedi.',
    u_kilit_geri:'AI’nın dokunduğu kilitli bir öğe eski hâline getirildi.'
  },
  en:{
    ag:'Couldn’t connect. Check your internet and try again.',
    zaman:'The response took too long; try again.',
    oturum:'Your session has ended. Sign in again and retry.',
    kredi_on:'You do not have enough credits',
    kredi_gerekli:': this needs {gerekli} credits',
    kredi_bakiye:', you have {bakiye}',
    plan:'This feature is available on paid plans. Upgrade your plan and try again.',
    eposta:'Verify your email address first, then try again.',
    deneme_bitti:'Your trial has ended. Choose a plan to continue.',
    varlik:'A file in the timeline is no longer in your library. Delete that clip and save again.',
    varlik_tur:'A file in the timeline has an unsupported type.',
    proje_yok:'Project not found; it may have been deleted.',
    surum_yok:'This version is no longer in the history.',
    cakisma:'Project changed in another tab',
    boyut:'The project is too large for AI. Remove some clips or texts and try again.',
    engel:'Access from this connection is currently blocked. Contact support.',
    cok_buyuk:'The edit is too long to revise with AI. Remove some clips or texts and try again.',
    reddedildi:'AI declined this request; your credits were refunded. Change your note and try again.',
    gun_siniri:'You’ve used today’s AI edits ({max}). Try again tomorrow.',
    gun_tavan:'AI is at capacity today. Try again tomorrow.',
    geri_siniri:'You’ve sent enough feedback for this project today. Thank you!',
    cok_istek:'Too many attempts. Wait a moment and try again.',
    ai_bos:'AI couldn’t produce a usable edit; your credits were refunded. Change your note and try again.',
    ai_bos_revize:'AI couldn’t produce a usable revision; your credits were refunded. Change your request and try again.',
    ai_degismedi:'For your request, AI found nothing to change in your edit; your credits were refunded. Ask for a change to cuts, order, text, transitions, the title or music and try again.',
    ai_suzgec:'AI’s suggestion included a number or claim you didn’t write, so it wasn’t applied; your credits were refunded. Add the figure or wording you want to use to your request and try again.',
    uygulanamadi:'The AI suggestion couldn’t be applied to your project; your edit is unchanged. This attempt used credits, and trying again will use credits again.',
    llm_hata:'The AI response didn’t complete; your credits were refunded. Try again.',
    llm_yogun:'AI is busy right now; your credits were refunded. Try again shortly.',
    llm_gecikti:'The AI response took too long; your credits were refunded. Try again.',
    not_ready:'The editor is getting ready. Try again shortly.',
    gecmis_hazir_degil:'Version history isn’t ready yet. Try again shortly.',
    istek_bozuk:'Couldn’t prepare the request. Refresh the page and try again.',
    ozet_bozuk:'Couldn’t read the clip summary. Analyse the clips again and retry.',
    hedef:'Choose a target length: 15, 30 or 60 seconds.',
    platform:'Choose a platform from the list.',
    amac:'The goal can be up to 300 characters.',
    ton:'The tone can be up to 40 characters.',
    duzelt_istek:'The revision request must be 1 to 300 characters.',
    geri_not:'The note can be up to 500 characters.',
    kilit_kisa:'A locked item is shorter than 0.3 seconds. Extend it or unlock it.',
    ozet_eksik:'A clip summary is missing. Analyse the clips again and retry.',
    sure_disi:'A clip cut goes past the file’s length. Fix the cut and try again.',
    cok_klip:'AI works with up to 40 clip groups. Remove some clips and try again.',
    cok_metin:'AI works with up to 30 texts. Remove some texts and try again.',
    metin_gecersiz:'A text is empty or longer than 120 characters. Fix it and try again.',
    mesgul:'An AI request is already running. Wait for it to finish.',
    durduruldu:'Request stopped.',
    eski:'The project changed in the meantime; the AI result wasn’t applied. Try again.',
    genel:'Something went wrong. Try again.',
    u_kilit_sure_disi:'A locked text runs past the end of the video; check its timing.',
    u_kilit_gecis_disi:'A locked transition is no longer between two clips.',
    u_klip_yok:'A clip suggested by AI isn’t in the project; it was skipped.',
    u_aralik_gecersiz:'A cut suggested by AI was invalid; it was skipped.',
    u_metin_gecersiz:'A text suggested by AI wasn’t usable; it was skipped.',
    u_metin_cok:'Up to 20 texts are allowed; the rest weren’t added.',
    u_klip_cok:'The timeline holds up to 200 clips; the rest weren’t added.',
    u_kilit_geri:'A locked item that AI touched was restored.'
  }
};
/* Sunucu sabitleri (origin/main form-worker/src/editor-ai.js, editor-gecmis.js). Değişirse burası ve
   form-worker/src/smc-editor-ai-cekirdek.test.mjs (sabit karşılaştırması) birlikte güncellenir. */
var S={
  KURGU_KREDI:10, REVIZE_KREDI:5, MAX_BAYT:65536, KLIP:40, KLIP_SURE:600, ISARET:30, GUN:20,
  HEDEF:[15,30,60], PLATFORM:['instagram','tiktok','youtube','linkedin','genel'], GECIS:['kes','soluk','kaydir'], TEMPO:['yavas','orta','hizli'],
  SINIR:{amac:300,ton:40,not:200,aralik_klip:20,aralik_min:0.3,metin:120,metin_adet:30,baslik:80,ruh_hali:40,hedef_pay:0.5},
  REVIZE:{istek:300,klip:40,aralik:20,metin:30,gecis:41,id:24}, TOK_TAHMIN:4000, SURE_PAY:0.01,
  GERI_NOT:500, GERI_GUN:20, GECMIS:10,
  YIGIN:50, METIN_MAX:20, KONUM:['ust','orta','alt'], KLIP_MAX:200, GORSEL_MAX:60, MIN_SURE:0.1
};
var ID_RE=/^[A-Za-z0-9_-]{1,24}$/;
var KAYNAK_RE=/^varlik:[1-9]\d{0,15}$/;
var VARLIK_METIN=/^varlik:\d+$/;
var SIL=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
var has=Object.prototype.hasOwnProperty;

function metin(dil,k,p){
  var d=M[dil==='en'?'en':'tr'],s=has.call(d,k)?d[k]:d.genel;
  if(p)s=s.replace(/\{(\w+)\}/g,function(t,a){return has.call(p,a)&&p[a]!==undefined&&p[a]!==null?String(p[a]):t});
  return s;
}
function nesne(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
function sayi(v){return typeof v==='number'&&isFinite(v)}
function r2(x){return Math.round(x*100)/100}
function r3(x){return Math.round(x*1000)/1000}
function kopya(v){return v===undefined?undefined:JSON.parse(JSON.stringify(v))}
function duz(s){return String(s).normalize('NFC').replace(SIL,'').replace(/\s+/g,' ').trim()}
function uzunluk(s){return Array.from(s).length}
function kes(s,n){
  var k=Array.from(s);
  if(k.length<=n)return s;
  var t=k.slice(0,n).join(''),b=t.lastIndexOf(' ');
  return (b>n/2?t.slice(0,b):t).trim();
}
function bayt(v){
  var s=typeof v==='string'?v:JSON.stringify(v);
  if(typeof TextEncoder==='function')return new TextEncoder().encode(s).length;
  return unescape(encodeURIComponent(s)).length;
}
function kaynakGecerli(k){return typeof k==='string'&&KAYNAK_RE.test(k)&&Number.isSafeInteger(Number(k.slice(7)))}
function yerel(kod,ek){var o={error:kod,yerel:true};if(ek)for(var a in ek){if(has.call(ek,a))o[a]=ek[a]}return o}
function alanHata(field,ek){var o={field:field};if(ek)for(var a in ek){if(has.call(ek,a))o[a]=ek[a]}return yerel('bad_input',o)}
function projeIdGecerli(id){var n=typeof id==='string'&&/^[1-9]\d{0,15}$/.test(id)?Number(id):id;return Number.isSafeInteger(n)&&n>0?n:null}
/* ai etiketi olmayan öğe kullanıcınındır: kilitli sayılır. ai.kilit === true: elle değiştirilmiş ya da kullanıcı kilitlemiş. */
function kilitliMi(x){return !!x&&(!nesne(x.ai)||x.ai.kilit===true)}

/* ---- istek kurucular (sözleşme: sunucu notOku / klipOku / kliplerOku / editorRevizeGirdi) ---- */
/* Kullanıcı metni çok uzunsa kesilmez, reddedilir (sunucu da 400 verir; kullanıcıya hangi alanın uzun olduğu söylenir). */
function metinAlani(v,n,field){
  if(v===undefined||v===null)return {d:''};
  if(typeof v!=='string')return {hata:alanHata(field)};
  var d=duz(v);
  if(uzunluk(d)>n)return {hata:alanHata(field,{max:n})};
  return {d:d};
}
/* not: {hedef_sn, platform?, amac?, ton?} → {ok:true, not} | {ok:false, hata} */
function notHazirla(not,hedefZorunlu){
  if(!nesne(not))return {ok:false,hata:alanHata('not')};
  var hedef=not.hedef_sn===undefined||not.hedef_sn===null?null:not.hedef_sn;
  if((hedef!==null||hedefZorunlu)&&S.HEDEF.indexOf(hedef)<0)return {ok:false,hata:alanHata('not.hedef_sn')};
  var platform=not.platform===undefined||not.platform===null?'genel':not.platform;
  if(S.PLATFORM.indexOf(platform)<0)return {ok:false,hata:alanHata('not.platform')};
  var amac=metinAlani(not.amac,S.SINIR.amac,'not.amac');if(amac.hata)return {ok:false,hata:amac.hata};
  var ton=metinAlani(not.ton,S.SINIR.ton,'not.ton');if(ton.hata)return {ok:false,hata:ton.hata};
  var o={};
  if(hedef!==null)o.hedef_sn=hedef;
  o.platform=platform;
  if(amac.d)o.amac=amac.d;
  if(ton.d)o.ton=ton.d;
  return {ok:true,not:o};
}
/* Klip özetleri (smcEditorSinyal.ozetKur().klipler) sunucu klipOku kurallarıyla denetlenir ve yalnız bilinen alanlarla kopyalanır. */
function klipleriHazirla(v){
  if(!Array.isArray(v)||!v.length||v.length>S.KLIP)return {hata:alanHata('klipler',{max:S.KLIP})};
  var out=[],gor={};
  for(var i=0;i<v.length;i++){
    var k=v[i],f='klipler.'+i+'.';
    if(!nesne(k))return {hata:alanHata('klipler.'+i)};
    if(!kaynakGecerli(k.kaynak))return {hata:alanHata(f+'kaynak')};
    if(gor[k.kaynak])return {hata:alanHata(f+'kaynak')};
    gor[k.kaynak]=1;
    if(!sayi(k.sure)||k.sure<=0||k.sure>S.KLIP_SURE)return {hata:alanHata(f+'sure')};
    var o={kaynak:k.kaynak,sure:k.sure};
    var boyutlar=['en','boy'];
    for(var b=0;b<boyutlar.length;b++){
      var a=boyutlar[b],x=k[a];
      if(x===undefined||x===null)continue;
      if(!(Number.isSafeInteger(x)&&x>0&&x<=16384))return {hata:alanHata(f+a)};
      o[a]=x;
    }
    if(k.sessiz!==undefined){
      if(!Array.isArray(k.sessiz)||k.sessiz.length>S.ISARET)return {hata:alanHata(f+'sessiz')};
      for(var j=0;j<k.sessiz.length;j++){
        var s=k.sessiz[j];
        if(!Array.isArray(s)||s.length!==2||!sayi(s[0])||!sayi(s[1])||s[0]<0||s[0]>=s[1])return {hata:alanHata(f+'sessiz')};
      }
      o.sessiz=k.sessiz.map(function(s){return [s[0],s[1]]});
    }
    if(k.sahne!==undefined){
      if(!Array.isArray(k.sahne)||k.sahne.length>S.ISARET)return {hata:alanHata(f+'sahne')};
      for(var t=0;t<k.sahne.length;t++){if(!sayi(k.sahne[t])||k.sahne[t]<0)return {hata:alanHata(f+'sahne')}}
      o.sahne=k.sahne.slice();
    }
    var nt=metinAlani(k.not,S.SINIR.not,f+'not');
    if(nt.hata)return {hata:nt.hata};
    if(nt.d)o.not=nt.d;
    out.push(o);
  }
  return {klipler:out};
}
function surumGecerli(s){return Number.isSafeInteger(s)&&s>0}
function govdeSonu(govde){
  var n=bayt(govde);
  if(n>S.MAX_BAYT)return {ok:false,hata:yerel('boyut',{max:S.MAX_BAYT,bayt:n})};
  return {ok:true,govde:govde};
}
/* E3: projeSurum = proje.surum (veritabanı sürümü), not = {hedef_sn, platform, amac, ton}, ozetKlipler = sinyal özeti.
   → {ok:true, govde:{kip:"kurgu", surum, not, klipler}} | {ok:false, hata:{error, field?, yerel:true}} */
function kurguGovde(projeSurum,not,ozetKlipler){
  if(!surumGecerli(projeSurum))return {ok:false,hata:alanHata('surum')};
  var n=notHazirla(not,true);if(!n.ok)return n;
  var k=klipleriHazirla(ozetKlipler);if(k.hata)return {ok:false,hata:k.hata};
  return govdeSonu({kip:'kurgu',surum:projeSurum,not:n.not,klipler:k.klipler});
}
/* Sunucu editorRevizeGirdi'nin kurgu denetimi (aynı alan adları); sure: kaynak → özet süresi. → {kurgu (normal biçim)} | {hata} */
function kurguDenetle(ku,sure){
  if(!nesne(ku))return {hata:alanHata('kurgu')};
  var idler={};
  var idAl=function(v,field){
    if(typeof v!=='string'||!ID_RE.test(v)||has.call(idler,v))return yerel('id',{field:field});
    idler[v]=1;return null;
  };
  var dizi=function(v,max){return v===undefined||v===null?[]:Array.isArray(v)&&v.length<=max?v:null};
  var kl=dizi(ku.klipler,S.REVIZE.klip);if(!kl)return {hata:alanHata('kurgu.klipler')};
  var ml=dizi(ku.metinler,S.REVIZE.metin);if(!ml)return {hata:alanHata('kurgu.metinler')};
  var gl=dizi(ku.gecisler,S.REVIZE.gecis);if(!gl)return {hata:alanHata('kurgu.gecisler')};
  var kk=[],km=[],kg=[],i,h,f;
  for(i=0;i<kl.length;i++){
    var k=kl[i];f='kurgu.klipler.'+i+'.';
    if(!nesne(k))return {hata:alanHata('kurgu.klipler.'+i)};
    h=idAl(k.id,f+'id');if(h)return {hata:h};
    if(typeof k.kaynak!=='string'||!has.call(sure,k.kaynak))return {hata:alanHata(f+'kaynak')};
    var s=sure[k.kaynak];
    if(!Array.isArray(k.araliklar)||!k.araliklar.length||k.araliklar.length>S.REVIZE.aralik)return {hata:alanHata(f+'araliklar')};
    var ar=[];
    for(var j=0;j<k.araliklar.length;j++){
      var a=k.araliklar[j];
      if(!Array.isArray(a)||a.length!==2||!sayi(a[0])||!sayi(a[1])||a[0]<0||a[0]>=a[1]||a[1]>s+S.SURE_PAY)return {hata:alanHata(f+'araliklar')};
      ar.push([a[0],a[1]]);
    }
    if(k.kilit!==undefined&&k.kilit!==null&&typeof k.kilit!=='boolean')return {hata:alanHata(f+'kilit')};
    var kilit=k.kilit===true;
    if(kilit&&ar.some(function(x,y){return r2(x[1]-x[0])<S.SINIR.aralik_min-1e-9||(y>0&&x[0]<ar[y-1][1])}))return {hata:alanHata(f+'araliklar')};
    var ko={id:k.id,kaynak:k.kaynak,araliklar:ar};if(kilit)ko.kilit=true;
    kk.push(ko);
  }
  for(i=0;i<ml.length;i++){
    var m=ml[i];f='kurgu.metinler.'+i+'.';
    if(!nesne(m))return {hata:alanHata('kurgu.metinler.'+i)};
    h=idAl(m.id,f+'id');if(h)return {hata:h};
    if(!sayi(m.t_bas)||m.t_bas<0)return {hata:alanHata(f+'t_bas')};
    if(!sayi(m.t_bit)||m.t_bit<=m.t_bas)return {hata:alanHata(f+'t_bit')};
    if(typeof m.metin!=='string')return {hata:alanHata(f+'metin')};
    var d=duz(m.metin);
    if(!d||uzunluk(d)>S.SINIR.metin)return {hata:alanHata(f+'metin')};
    if(m.kilit!==undefined&&m.kilit!==null&&typeof m.kilit!=='boolean')return {hata:alanHata(f+'kilit')};
    if(m.kilit===true&&r2(m.t_bit-m.t_bas)<S.SINIR.aralik_min-1e-9)return {hata:alanHata(f+'t_bit')};
    var mo={id:m.id,t_bas:m.t_bas,t_bit:m.t_bit,metin:d};if(m.kilit===true)mo.kilit=true;
    km.push(mo);
  }
  var nokta={};
  for(i=0;i<gl.length;i++){
    var g=gl[i];f='kurgu.gecisler.'+i+'.';
    if(!nesne(g))return {hata:alanHata('kurgu.gecisler.'+i)};
    h=idAl(g.id,f+'id');if(h)return {hata:h};
    if(!Number.isSafeInteger(g.sonra_i)||g.sonra_i<0||g.sonra_i>=kk.length-1||nokta[g.sonra_i])return {hata:alanHata(f+'sonra_i')};
    nokta[g.sonra_i]=1;
    if(S.GECIS.indexOf(g.tur)<0)return {hata:alanHata(f+'tur')};
    if(g.kilit!==undefined&&g.kilit!==null&&typeof g.kilit!=='boolean')return {hata:alanHata(f+'kilit')};
    var go={id:g.id,sonra_i:g.sonra_i,tur:g.tur};if(g.kilit===true)go.kilit=true;
    kg.push(go);
  }
  var out={klipler:kk,metinler:km,gecisler:kg};
  var bs=metinAlani(ku.baslik,S.SINIR.baslik,'kurgu.baslik');if(bs.hata)return {hata:bs.hata};
  if(bs.d)out.baslik=bs.d;
  if(ku.muzik_onerisi!==undefined&&ku.muzik_onerisi!==null){
    var mz=ku.muzik_onerisi;
    if(!nesne(mz)||(mz.tempo!==undefined&&S.TEMPO.indexOf(mz.tempo)<0))return {hata:alanHata('kurgu.muzik_onerisi')};
    var rh=metinAlani(mz.ruh_hali,S.SINIR.ruh_hali,'kurgu.muzik_onerisi.ruh_hali');if(rh.hata)return {hata:rh.hata};
    out.muzik_onerisi={ruh_hali:rh.d,tempo:mz.tempo===undefined?'orta':mz.tempo};
  }
  return {kurgu:out};
}
/* Sunucu editorRevizeTahmin ile aynı kaba token tahmini (> 4000 ise sunucu 413 cok_buyuk; burada istek atılmadan yakalanır) */
function revizeTahmin(ku){
  var j=JSON.stringify({
    klipler:ku.klipler.map(function(k){return {id:k.id,kaynak:k.kaynak,araliklar:k.araliklar}}),
    metinler:ku.metinler.map(function(m){return {id:m.id,t_bas:m.t_bas,t_bit:m.t_bit,metin:duz(m.metin)}}),
    gecisler:ku.gecisler.map(function(x){return {id:x.id,sonra_i:x.sonra_i,tur:x.tur}}),
    baslik:ku.baslik===undefined?'':ku.baslik,
    muzik_onerisi:ku.muzik_onerisi||{ruh_hali:'',tempo:'orta'}
  });
  return Math.ceil(j.length/2);
}
/* E4: istek = "AI ile düzelt" notu, not = null ya da {hedef_sn?, platform, amac, ton}, kurgu = kurguCikar(proje, ozet).kurgu.
   → {ok:true, govde:{kip:"revize", surum, istek, not?, klipler, kurgu}, tahmin} | {ok:false, hata} */
function revizeGovde(projeSurum,istek,not,ozetKlipler,kurgu){
  if(!surumGecerli(projeSurum))return {ok:false,hata:alanHata('surum')};
  if(typeof istek!=='string')return {ok:false,hata:alanHata('istek')};
  var ist=duz(istek);
  if(!ist||uzunluk(ist)>S.REVIZE.istek)return {ok:false,hata:alanHata('istek',{max:S.REVIZE.istek})};
  var n=null;
  if(not!==undefined&&not!==null){var nh=notHazirla(not,false);if(!nh.ok)return nh;n=nh.not}
  var k=klipleriHazirla(ozetKlipler);if(k.hata)return {ok:false,hata:k.hata};
  var sure={};k.klipler.forEach(function(x){sure[x.kaynak]=r2(x.sure)});
  var kd=kurguDenetle(kurgu,sure);if(kd.hata)return {ok:false,hata:kd.hata};
  var tahmin=revizeTahmin(kd.kurgu);
  if(tahmin>S.TOK_TAHMIN)return {ok:false,hata:yerel('cok_buyuk',{tahmin:tahmin,max:S.TOK_TAHMIN})};
  var govde={kip:'revize',surum:projeSurum,istek:ist};
  if(n)govde.not=n;
  govde.klipler=k.klipler;
  govde.kurgu=kd.kurgu;
  var r=govdeSonu(govde);
  if(r.ok)r.tahmin=tahmin;
  return r;
}

/* ---- proje → revize kurgusu ---- */
function sureHarita(ozet){
  var h={};
  (Array.isArray(ozet)?ozet:[]).forEach(function(k){if(nesne(k)&&kaynakGecerli(k.kaynak)&&sayi(k.sure)&&k.sure>0)h[k.kaynak]=r2(Math.min(k.sure,S.KLIP_SURE))});
  return h;
}
function idUretici(kul,on){
  var n=0;
  return function(){var id;do{id=on+(++n)}while(has.call(kul,id));kul[id]=1;return id};
}
function klipAraligi(k){return k.tur==='gorsel'?[0,k.bit]:[k.bas,k.bit]}
/* Zaman çizelgesindeki görsel kliplerin en uzun ekranda kalma süresi: kaynak → sn (sinyal özetinde görsel sure'si için "kullanim") */
function gorselKullanim(proje){
  var h={};
  (proje&&Array.isArray(proje.klipler)?proje.klipler:[]).forEach(function(k){
    if(nesne(k)&&k.tur==='gorsel'&&kaynakGecerli(k.kaynak)&&sayi(k.bit))h[k.kaynak]=Math.max(h[k.kaynak]||0,k.bit);
  });
  return h;
}
/* Proje → revize isteğinin kurgu nesnesi. Gruplama: aynı ai.id + aynı kaynak taşıyan, zamanda ilerleyen ardışık klipler tek kurgu klibi
   (≤ 20 aralık); ai etiketsiz klip tek başına bir gruptur. Grup kilitli = içindeki herhangi bir klip kilitli. Geçersiz/tekrarlı id
   yeniden üretilir ("e1", "e2"…; deterministik, uygula aynı eşlemeyi yeniden kurar). Aralık özet süresine kıstırılır.
   → {kurgu, gruplar:[{id, idx:[çizelge dizini…], kilit}], metinIdx:[proje.metinler dizini…], gecisKaynak:{gecisId: grupId}} | {hata} */
function kurguCikar(proje,ozet){
  var sure=sureHarita(ozet),kl=proje&&Array.isArray(proje.klipler)?proje.klipler:[],ml=proje&&Array.isArray(proje.metinler)?proje.metinler:[];
  var gruplar=[],i;
  for(i=0;i<kl.length;i++){
    var k=kl[i];
    if(!nesne(k)||!kaynakGecerli(k.kaynak)||!sayi(k.bit))return {hata:yerel('ozet_eksik',{i:i})};
    if(!has.call(sure,k.kaynak))return {hata:yerel('ozet_eksik',{kaynak:k.kaynak})};
    var a=klipAraligi(k),s=sure[k.kaynak];
    a=[r3(Math.max(0,sayi(a[0])?a[0]:0)),r3(Math.min(a[1],s))];
    if(!(a[0]<a[1]))return {hata:yerel('sure_disi',{i:i,kaynak:k.kaynak})};
    var aid=nesne(k.ai)&&typeof k.ai.id==='string'?k.ai.id:null,son=gruplar[gruplar.length-1];
    if(son&&aid!==null&&son.aid===aid&&son.kaynak===k.kaynak&&son.araliklar.length<S.REVIZE.aralik&&a[0]>=son.araliklar[son.araliklar.length-1][1]){
      son.araliklar.push(a);son.idx.push(i);son.kilit=son.kilit||kilitliMi(k);
    }else gruplar.push({aid:aid,kaynak:k.kaynak,araliklar:[a],idx:[i],kilit:kilitliMi(k)});
  }
  if(gruplar.length>S.REVIZE.klip)return {hata:yerel('cok_klip',{max:S.REVIZE.klip})};
  for(i=0;i<gruplar.length;i++){
    var g=gruplar[i];
    if(g.kilit&&g.araliklar.some(function(x){return r2(x[1]-x[0])<S.SINIR.aralik_min-1e-9}))return {hata:yerel('kilit_kisa',{tur:'klip',i:g.idx[0]})};
  }
  var metinler=[],metinIdx=[];
  for(i=0;i<ml.length;i++){
    var m=ml[i];
    if(!nesne(m))continue;
    var d=typeof m.metin==='string'?duz(m.metin):'';
    if(!d||uzunluk(d)>S.SINIR.metin||!sayi(m.bas)||m.bas<0||!sayi(m.sure)||m.sure<=0)return {hata:yerel('metin_gecersiz',{i:i})};
    var tb=r3(m.bas),te=r3(m.bas+m.sure);
    if(!(te>tb))return {hata:yerel('metin_gecersiz',{i:i})};
    var mk=kilitliMi(m);
    if(mk&&r2(te-tb)<S.SINIR.aralik_min-1e-9)return {hata:yerel('kilit_kisa',{tur:'metin',i:i})};
    metinler.push({aid:nesne(m.ai)&&typeof m.ai.id==='string'?m.ai.id:null,t_bas:tb,t_bit:te,metin:d,kilit:mk});
    metinIdx.push(i);
  }
  if(metinler.length>S.REVIZE.metin)return {hata:yerel('cok_metin',{max:S.REVIZE.metin})};
  var gecisler=[];
  for(i=0;i<gruplar.length-1;i++){
    var sk=kl[gruplar[i].idx[gruplar[i].idx.length-1]],gc=nesne(sk.ai)&&nesne(sk.ai.gecis)?sk.ai.gecis:null;
    if(gc&&S.GECIS.indexOf(gc.tur)>=0)gecisler.push({aid:typeof gc.id==='string'?gc.id:null,sonra_i:i,tur:gc.tur,kilit:gc.kilit===true});
  }
  // id: önce geçerli ve tekrarsız mevcut id'ler (klip, metin, geçiş sırasıyla), sonra eksikler üretilir
  var kul={},hepsi=gruplar.concat(metinler,gecisler);
  hepsi.forEach(function(x){if(x.aid!==null&&ID_RE.test(x.aid)&&!has.call(kul,x.aid)){kul[x.aid]=1;x.id=x.aid}});
  var uret=idUretici(kul,'e');
  hepsi.forEach(function(x){if(!x.id)x.id=uret()});
  var ku={
    klipler:gruplar.map(function(x){var o={id:x.id,kaynak:x.kaynak,araliklar:x.araliklar.map(function(a){return [a[0],a[1]]})};if(x.kilit)o.kilit=true;return o}),
    metinler:metinler.map(function(x){var o={id:x.id,t_bas:x.t_bas,t_bit:x.t_bit,metin:x.metin};if(x.kilit)o.kilit=true;return o}),
    gecisler:gecisler.map(function(x){var o={id:x.id,sonra_i:x.sonra_i,tur:x.tur};if(x.kilit)o.kilit=true;return o})
  };
  var pa=proje&&nesne(proje.ai)?proje.ai:null;
  if(pa&&typeof pa.baslik==='string'){var bs=kes(duz(pa.baslik),S.SINIR.baslik);if(bs)ku.baslik=bs}
  if(pa&&nesne(pa.muzik_onerisi)&&typeof pa.muzik_onerisi.ruh_hali==='string'&&S.TEMPO.indexOf(pa.muzik_onerisi.tempo)>=0){
    ku.muzik_onerisi={ruh_hali:kes(duz(pa.muzik_onerisi.ruh_hali),S.SINIR.ruh_hali),tempo:pa.muzik_onerisi.tempo};
  }
  var gecisKaynak={};
  gecisler.forEach(function(x){gecisKaynak[x.id]=gruplar[x.sonra_i].id});
  return {kurgu:ku,gruplar:gruplar.map(function(x){return {id:x.id,idx:x.idx.slice(),kilit:x.kilit}}),metinIdx:metinIdx,gecisKaynak:gecisKaynak};
}

/* ---- AI yanıtı → proje (saf) ---- */
function ekAlanlar(sablon,haric){
  var o={};
  if(nesne(sablon))for(var a in sablon){if(has.call(sablon,a)&&haric.indexOf(a)<0)o[a]=kopya(sablon[a])}
  return o;
}
var KLIP_HARIC=['kaynak','tur','bas','bit','ai'],METIN_HARIC=['metin','konum','bas','sure','ai'];
function klipUret(kaynak,a,tur,sure,sablon,id){
  if(!Array.isArray(a)||a.length!==2||!sayi(a[0])||!sayi(a[1])||a[0]<0||a[0]>=a[1])return null;
  var o;
  if(tur==='gorsel'){
    var g=r3(Math.min(a[1],sure)-a[0]);
    g=Math.min(g,S.GORSEL_MAX);
    if(!(g>=S.MIN_SURE))return null;
    o={kaynak:kaynak,tur:'gorsel',bas:0,bit:g};
  }else{
    var b=r3(a[0]),e=r3(Math.min(a[1],sure));
    if(!(e-b>=S.MIN_SURE-1e-9))return null;
    o={kaynak:kaynak,tur:'video',bas:b,bit:e};
  }
  var ek=ekAlanlar(sablon,KLIP_HARIC);
  for(var x in ek){if(has.call(ek,x))o[x]=ek[x]}
  o.ai={id:id};
  return o;
}
function metinUret(rm,sablon,id,toplam){
  if(typeof rm.metin!=='string'||!sayi(rm.t_bas)||!sayi(rm.t_bit))return null;
  var d=duz(rm.metin);
  if(!d||uzunluk(d)>S.SINIR.metin||VARLIK_METIN.test(d))return null;
  var b=r3(Math.max(0,rm.t_bas)),e=rm.t_bit;
  if(toplam>0){if(b>=toplam)return null;e=Math.min(e,toplam)}
  var s=r3(e-b);
  if(!(s>=S.MIN_SURE-1e-9))return null;
  var o={metin:d,konum:sablon&&S.KONUM.indexOf(sablon.konum)>=0?sablon.konum:'alt',bas:b,sure:s};
  var ek=ekAlanlar(sablon,METIN_HARIC);
  for(var x in ek){if(has.call(ek,x))o[x]=ek[x]}
  o.ai={id:id};
  return o;
}
function toplamSure(klipler){
  var t=0;
  klipler.forEach(function(k){if(nesne(k)&&sayi(k.bas)&&sayi(k.bit)&&k.bit>k.bas)t=r3(t+(k.bit-k.bas))});
  return t;
}
/* proje: güncel proje json'u; yanit: sunucu yanıtı ({kurgu, uyari?}) ya da yalnız kurgu nesnesi; o.kip "kurgu"|"revize",
   o.ozet: istekte giden özet klipleri (kaynak → süre), o.tur?: {kaynak: "video"|"gorsel"} (projede olmayan kaynak için).
   Girdiyi DEĞİŞTİRMEZ. → {proje, uyari:[kod…]} | {hata:{error}}. Yalnız sunucu başarılı döndükten sonra çağrılır (kredi düşmüştür): yanıt
   uygulanamazsa yerel "uygulanamadi" (25.12; eskiden ai_bos "kredin iade edildi" diyordu, bu yolda iade yok).
   - kurgu: AI klipleri çizelgenin yerine geçer; açıkça kilitlenmiş (ai.kilit) klipler eski konumlarına geri konur. ai etiketli kilitsiz
     metinler değişir; kullanıcı metinleri ve kilitli metinler kalır.
   - revize: kilitli öğeler (sunucu zaten korur; çift güvence) yanıttan değil, ESKİ projeden aynen alınır; yanıtta yoksa eski konumuna
     geri konur. Geçersiz aralık / bilinmeyen klip atılır (uyari). En çok 200 klip, 20 metin. */
function uygula(proje,yanit,o){
  o=o||{};
  var kip=o.kip==='revize'?'revize':'kurgu';
  var ku=nesne(yanit)&&nesne(yanit.kurgu)?yanit.kurgu:yanit;
  if(!nesne(ku))return {hata:yerel('uygulanamadi')};
  var p=kopya(nesne(proje)?proje:{});
  var eski=Array.isArray(p.klipler)?p.klipler:[],eskiMetin=Array.isArray(p.metinler)?p.metinler:[];
  var sure=sureHarita(o.ozet),turH={},uyari=[];
  var uyariEkle=function(k){if(uyari.indexOf(k)<0)uyari.push(k)};
  if(nesne(yanit)&&Array.isArray(yanit.uyari))yanit.uyari.forEach(function(k){if(typeof k==='string'&&ID_RE.test(k))uyariEkle(k)});
  if(nesne(o.tur))for(var tk in o.tur){if(has.call(o.tur,tk)&&(o.tur[tk]==='gorsel'||o.tur[tk]==='video'))turH[tk]=o.tur[tk]}
  eski.forEach(function(k){if(nesne(k)&&typeof k.kaynak==='string'&&(k.tur==='gorsel'||k.tur==='video')&&!has.call(turH,k.kaynak))turH[k.kaynak]=k.tur});
  var ilkKaynak=function(kaynak){for(var i=0;i<eski.length;i++){if(nesne(eski[i])&&eski[i].kaynak===kaynak)return eski[i]}return null};
  var rKlip=Array.isArray(ku.klipler)?ku.klipler:[],rMetin=Array.isArray(ku.metinler)?ku.metinler:[],rGecis=Array.isArray(ku.gecisler)?ku.gecisler:[];
  var kul={},alinan={},out=[],sonObj=[],grupSon={};
  var on=null,eskiGrup={},eskiMetinId={},eskiGecis={};
  if(kip==='revize'){
    on=kurguCikar(proje,o.ozet);
    if(on.hata)return {hata:on.hata};
    on.gruplar.forEach(function(g){eskiGrup[g.id]=g;kul[g.id]=1});
    on.kurgu.metinler.forEach(function(m,i){eskiMetinId[m.id]={idx:on.metinIdx[i],kilit:m.kilit===true};kul[m.id]=1});
    on.kurgu.gecisler.forEach(function(g){eskiGecis[g.id]={id:g.id,tur:g.tur,kilit:g.kilit===true,grup:on.gecisKaynak[g.id]};kul[g.id]=1});
  }else{
    eski.forEach(function(k){if(nesne(k)&&nesne(k.ai)&&typeof k.ai.id==='string')kul[k.ai.id]=1});
    eskiMetin.forEach(function(m){if(nesne(m)&&nesne(m.ai)&&typeof m.ai.id==='string')kul[m.ai.id]=1});
  }
  var uret=idUretici(kul,kip==='revize'?'r':'k');
  var idAl=function(v){
    if(kip==='revize'&&typeof v==='string'&&ID_RE.test(v)&&!has.call(alinan,v)){alinan[v]=1;kul[v]=1;return v}
    var id=uret();alinan[id]=1;return id;
  };

  // 1) klipler
  rKlip.forEach(function(rk,ri){
    sonObj[ri]=null;
    if(!nesne(rk))return;
    var g=kip==='revize'&&typeof rk.id==='string'&&has.call(eskiGrup,rk.id)?eskiGrup[rk.id]:null;
    if(g&&g.kilit){
      if(has.call(alinan,g.id))return;
      alinan[g.id]=1;
      var parca=g.idx.map(function(ix){return kopya(eski[ix])});
      parca.forEach(function(k){out.push(k)});
      sonObj[ri]=parca[parca.length-1];grupSon[g.id]=sonObj[ri];
      return;
    }
    if(!kaynakGecerli(rk.kaynak)||!has.call(sure,rk.kaynak)){uyariEkle('klip_yok');return}
    var ar=Array.isArray(rk.araliklar)?rk.araliklar.slice(0,S.SINIR.aralik_klip):[];
    if(!ar.length){uyariEkle('aralik_gecersiz');return}
    var id=idAl(g?g.id:rk.id);
    var sablon=g&&nesne(eski[g.idx[0]])&&eski[g.idx[0]].kaynak===rk.kaynak?eski[g.idx[0]]:ilkKaynak(rk.kaynak);
    var tur=turH[rk.kaynak]||'video',son=null;
    ar.forEach(function(a){
      var k=klipUret(rk.kaynak,a,tur,sure[rk.kaynak],sablon,id);
      if(!k){uyariEkle('aralik_gecersiz');return}
      out.push(k);son=k;
    });
    sonObj[ri]=son;
    if(son)grupSon[id]=son;
  });
  if(kip==='revize'){
    // yanıtta olmayan kilitli gruplar eski konumlarına
    on.gruplar.forEach(function(g){
      if(!g.kilit||has.call(alinan,g.id))return;
      alinan[g.id]=1;
      var parca=g.idx.map(function(ix){return kopya(eski[ix])}),at=Math.min(g.idx[0],out.length);
      out.splice.apply(out,[at,0].concat(parca));
      grupSon[g.id]=parca[parca.length-1];
      uyariEkle('kilit_geri');
    });
  }else{
    // kurgu: açıkça kilitlenmiş eski klipler eski konumlarına
    eski.forEach(function(k,i){
      if(!nesne(k)||!nesne(k.ai)||k.ai.kilit!==true)return;
      out.splice(Math.min(i,out.length),0,kopya(k));
    });
  }

  // 2) geçişler (klibin ai.gecis alanı): önce eski kilitsiz geçişler temizlenir
  out.forEach(function(k){if(nesne(k.ai)&&nesne(k.ai.gecis)&&!(k.ai.gecis.kilit===true&&kip==='kurgu'))delete k.ai.gecis});
  var gecisKoy=function(k,gc){if(!nesne(k.ai))k.ai={kilit:true};k.ai.gecis=gc};
  rGecis.forEach(function(rg){
    if(!nesne(rg))return;
    var eg=kip==='revize'&&typeof rg.id==='string'&&has.call(eskiGecis,rg.id)?eskiGecis[rg.id]:null;
    if(eg&&eg.kilit)return;
    if(S.GECIS.indexOf(rg.tur)<0||!Number.isSafeInteger(rg.sonra_i)||rg.sonra_i<0)return;
    var k=sonObj[rg.sonra_i];
    if(!k||(nesne(k.ai)&&nesne(k.ai.gecis)))return;
    gecisKoy(k,{id:idAl(rg.id),tur:rg.tur});
  });
  if(kip==='revize'){
    Object.keys(eskiGecis).forEach(function(gid){
      var eg=eskiGecis[gid];
      if(!eg.kilit)return;
      var k=eg.grup&&has.call(grupSon,eg.grup)?grupSon[eg.grup]:null;
      if(!k||out.indexOf(k)<0||out.indexOf(k)===out.length-1){uyariEkle('kilit_gecis_disi');return}
      gecisKoy(k,{id:eg.id,tur:eg.tur,kilit:true});
    });
  }
  if(out.length>S.KLIP_MAX){out=out.slice(0,S.KLIP_MAX);uyariEkle('klip_cok')}
  if(!out.length)return {hata:yerel('uygulanamadi')};
  var sonK=out[out.length-1];
  if(nesne(sonK.ai)&&nesne(sonK.ai.gecis)){
    if(sonK.ai.gecis.kilit===true)uyariEkle('kilit_gecis_disi');else delete sonK.ai.gecis;
  }
  var toplam=toplamSure(out);

  // 3) metinler
  /* kilitli metinler METIN_MAX sınırına takılmaz (her zaman korunur); sınır yalnız kilitsiz AI metinlerine uygulanır ve
     kilitli metin sayısı kadar daralır → AI 20+ metin döndürse de kilitli metin atılmaz */
  var kilitliSay=0;
  if(kip==='kurgu')eskiMetin.forEach(function(m){if(nesne(m)&&kilitliMi(m))kilitliSay++});
  else Object.keys(eskiMetinId).forEach(function(mid){if(eskiMetinId[mid].kilit)kilitliSay++});
  var serbest=Math.max(0,S.METIN_MAX-kilitliSay),serbestSay=0;
  var outM=[],kilitliEkle=function(m){outM.push(m)};
  var metinEkle=function(m){if(serbestSay>=serbest){uyariEkle('metin_cok');return}serbestSay++;outM.push(m)};
  if(kip==='kurgu'){
    eskiMetin.forEach(function(m){if(nesne(m)&&kilitliMi(m))kilitliEkle(kopya(m))});
  }
  var yerM={},kilitM=[];
  rMetin.forEach(function(rm){
    if(!nesne(rm))return;
    var em=kip==='revize'&&typeof rm.id==='string'&&has.call(eskiMetinId,rm.id)?eskiMetinId[rm.id]:null;
    if(em&&em.kilit){
      if(has.call(yerM,rm.id))return;
      yerM[rm.id]=1;kilitM.push(rm.id);
      kilitliEkle(kopya(eskiMetin[em.idx]));
      return;
    }
    var m=metinUret(rm,em?eskiMetin[em.idx]:null,null,toplam);
    if(!m){uyariEkle('metin_gecersiz');return}
    m.ai.id=idAl(rm.id);
    metinEkle(m);
  });
  if(kip==='revize'){
    Object.keys(eskiMetinId).forEach(function(mid){
      var em=eskiMetinId[mid];
      if(!em.kilit||has.call(yerM,mid))return;
      yerM[mid]=1;
      var m=kopya(eskiMetin[em.idx]);
      outM.splice(Math.min(em.idx,outM.length),0,m);
      uyariEkle('kilit_geri');
    });
  }

  // 4) başlık + müzik
  var ai=nesne(p.ai)?p.ai:{};
  if(typeof ku.baslik==='string')ai.baslik=kes(duz(ku.baslik),S.SINIR.baslik);
  var mz=ku.muzik_onerisi;
  if(nesne(mz)&&typeof mz.ruh_hali==='string'&&S.TEMPO.indexOf(mz.tempo)>=0)ai.muzik_onerisi={ruh_hali:kes(duz(mz.ruh_hali),S.SINIR.ruh_hali),tempo:mz.tempo};
  p.klipler=out;
  if(outM.length||Array.isArray(p.metinler))p.metinler=outM;
  p.ai=ai;
  return {proje:p,uyari:uyari};
}

/* ---- kilit ---- */
function lis(dizi){
  // en uzun artan alt dizinin dizinleri (O(n²); n ≤ 200)
  var n=dizi.length,u=[],o=[],en=-1,i,j;
  for(i=0;i<n;i++){
    u[i]=1;o[i]=-1;
    for(j=0;j<i;j++){if(dizi[j]<dizi[i]&&u[j]+1>u[i]){u[i]=u[j]+1;o[i]=j}}
    if(en<0||u[i]>u[en])en=i;
  }
  var s={};
  for(i=en;i>=0;i=o[i])s[i]=1;
  return s;
}
function grupImza(klipler){
  var h={},sira=[];
  (Array.isArray(klipler)?klipler:[]).forEach(function(k){
    if(!nesne(k)||!nesne(k.ai)||typeof k.ai.id!=='string')return;
    var id=k.ai.id;
    if(!has.call(h,id)){h[id]={p:[],g:null,kilit:false};sira.push(id)}
    h[id].p.push([k.kaynak,k.bas,k.bit]);
    if(k.ai.kilit===true)h[id].kilit=true;
    if(nesne(k.ai.gecis))h[id].g={tur:k.ai.gecis.tur,kilit:k.ai.gecis.kilit===true};
  });
  return {h:h,sira:sira};
}
/* Elle düzenleme kilidi (aivideo-akis.js esitle kalıbı): önceki (son anlık görüntü) ile sonraki karşılaştırılır; değişen AI öğesi kilitlenir.
   - klip grubu (ai.id): kaynak/bas/bit listesi değiştiyse ya da grubun sırası değiştiyse (taşındıysa) tüm grup ai.kilit = true
   - geçiş: türü değiştiyse ai.gecis.kilit = true; silindiyse "kes" türünde kilitli geçiş konur (düz kesme = kullanıcının seçimi)
   - metin (ai.id): metin/konum/bas/sure değiştiyse ai.kilit = true
   Değişiklik yoksa aynı nesneyi döndürür; varsa kilitlenmiş kopyayı. */
function elleEsitle(onceki,sonraki){
  if(!nesne(onceki)||!nesne(sonraki))return sonraki;
  var A=grupImza(onceki.klipler),B=grupImza(sonraki.klipler),kilitG={},gecisK={},gecisKes={},degisti=false;
  B.sira.forEach(function(id){
    if(!has.call(A.h,id)||B.h[id].kilit)return;
    if(JSON.stringify(A.h[id].p)!==JSON.stringify(B.h[id].p))kilitG[id]=1;
  });
  var ortak=B.sira.filter(function(id){return has.call(A.h,id)});
  var konum=ortak.map(function(id){return A.sira.indexOf(id)}),kal=lis(konum);
  ortak.forEach(function(id,i){if(!kal[i]&&!B.h[id].kilit)kilitG[id]=1});
  ortak.forEach(function(id){
    var ga=A.h[id].g,gb=B.h[id].g;
    if(gb&&gb.kilit)return;
    if(gb&&(!ga||ga.tur!==gb.tur))gecisK[id]=1;
    else if(!gb&&ga)gecisKes[id]=1;
  });
  var mA={};
  (Array.isArray(onceki.metinler)?onceki.metinler:[]).forEach(function(m){if(nesne(m)&&nesne(m.ai)&&typeof m.ai.id==='string')mA[m.ai.id]=JSON.stringify([m.metin,m.konum,m.bas,m.sure])});
  var kilitM={};
  (Array.isArray(sonraki.metinler)?sonraki.metinler:[]).forEach(function(m){
    if(!nesne(m)||!nesne(m.ai)||typeof m.ai.id!=='string'||m.ai.kilit===true||!has.call(mA,m.ai.id))return;
    if(mA[m.ai.id]!==JSON.stringify([m.metin,m.konum,m.bas,m.sure]))kilitM[m.ai.id]=1;
  });
  if(!Object.keys(kilitG).length&&!Object.keys(gecisK).length&&!Object.keys(gecisKes).length&&!Object.keys(kilitM).length)return sonraki;
  var p=kopya(sonraki),kl=Array.isArray(p.klipler)?p.klipler:[];
  kl.forEach(function(k,i){
    if(!nesne(k)||!nesne(k.ai)||typeof k.ai.id!=='string')return;
    var id=k.ai.id;
    if(kilitG[id]&&k.ai.kilit!==true){k.ai.kilit=true;degisti=true}
    var sonMu=!(i+1<kl.length&&nesne(kl[i+1])&&nesne(kl[i+1].ai)&&kl[i+1].ai.id===id);
    if(!sonMu)return;
    if(gecisK[id]&&nesne(k.ai.gecis)){k.ai.gecis.kilit=true;degisti=true}
    if(gecisKes[id]&&!nesne(k.ai.gecis)&&i<kl.length-1){k.ai.gecis={tur:'kes',kilit:true};degisti=true}
  });
  (Array.isArray(p.metinler)?p.metinler:[]).forEach(function(m){
    if(nesne(m)&&nesne(m.ai)&&kilitM[m.ai.id]){m.ai.kilit=true;degisti=true}
  });
  return degisti?p:sonraki;
}
function projeIdleri(p){
  var kul={};
  (Array.isArray(p.klipler)?p.klipler:[]).forEach(function(k){if(nesne(k)&&nesne(k.ai)){if(typeof k.ai.id==='string')kul[k.ai.id]=1;if(nesne(k.ai.gecis)&&typeof k.ai.gecis.id==='string')kul[k.ai.gecis.id]=1}});
  (Array.isArray(p.metinler)?p.metinler:[]).forEach(function(m){if(nesne(m)&&nesne(m.ai)&&typeof m.ai.id==='string')kul[m.ai.id]=1});
  return kul;
}
/* tur: "klip" | "metin" | "gecis" (i = geçişi taşıyan klibin dizini). Klipte tüm AI grubu birlikte kilitlenir/açılır.
   Kopya döndürür; geçersiz dizinde girdiyi aynen döndürür. */
function kilitDegistir(proje,tur,i,kilit){
  if(!nesne(proje))return proje;
  var liste=tur==='metin'?proje.metinler:proje.klipler;
  if(!Array.isArray(liste)||!Number.isSafeInteger(i)||i<0||i>=liste.length||!nesne(liste[i]))return proje;
  var p=kopya(proje),L=tur==='metin'?p.metinler:p.klipler,x=L[i];
  if(tur==='gecis'){
    if(!nesne(x.ai)||!nesne(x.ai.gecis))return proje;
    if(kilit)x.ai.gecis.kilit=true;else delete x.ai.gecis.kilit;
    return p;
  }
  if(!nesne(x.ai)){
    if(kilit)return proje;
    x.ai={id:idUretici(projeIdleri(p),'u')()};
    return p;
  }
  var hedef=tur==='klip'&&typeof x.ai.id==='string'?L.filter(function(k){return nesne(k)&&nesne(k.ai)&&k.ai.id===x.ai.id}):[x];
  hedef.forEach(function(k){if(kilit)k.ai.kilit=true;else delete k.ai.kilit});
  return p;
}
function kilitle(proje,tur,i){return kilitDegistir(proje,tur,i,true)}
function kilitAc(proje,tur,i){return kilitDegistir(proje,tur,i,false)}
/* → [{tur:"klip"|"metin"|"gecis", i, id}] (ai etiketsiz kullanıcı öğeleri de kilitli sayılır; id null) */
function kilitliListe(proje){
  var out=[];
  if(!nesne(proje))return out;
  (Array.isArray(proje.klipler)?proje.klipler:[]).forEach(function(k,i){
    if(!nesne(k))return;
    if(kilitliMi(k))out.push({tur:'klip',i:i,id:nesne(k.ai)&&typeof k.ai.id==='string'?k.ai.id:null});
    if(nesne(k.ai)&&nesne(k.ai.gecis)&&k.ai.gecis.kilit===true)out.push({tur:'gecis',i:i,id:typeof k.ai.gecis.id==='string'?k.ai.gecis.id:null});
  });
  (Array.isArray(proje.metinler)?proje.metinler:[]).forEach(function(m,i){
    if(nesne(m)&&kilitliMi(m))out.push({tur:'metin',i:i,id:nesne(m.ai)&&typeof m.ai.id==='string'?m.ai.id:null});
  });
  return out;
}

/* ---- geri al / yinele (saf, yalnız bellek) ---- */
/* yigin: {max, geri:[durum…], ileri:[durum…]}; her işlev yeni yığın döndürür, girdiyi değiştirmez. Durumlar JSON kopyasıdır. */
function yiginYeni(max){return {max:Number.isSafeInteger(max)&&max>=S.YIGIN?max:S.YIGIN,geri:[],ileri:[]}}
/* Değişiklikten ÖNCEKİ durumu kaydeder; sınır aşılınca en eski düşer, yinele yığını boşalır. */
function yiginKaydet(y,durum){
  var geri=y.geri.concat([kopya(durum)]);
  if(geri.length>y.max)geri=geri.slice(geri.length-y.max);
  return {max:y.max,geri:geri,ileri:[]};
}
/* → {yigin, durum} (durum null: geri alınacak yok). simdiki ileri yığınına konur. */
function geriAl(y,simdiki){
  if(!y.geri.length)return {yigin:y,durum:null};
  var ileri=y.ileri.concat([kopya(simdiki)]);
  if(ileri.length>y.max)ileri=ileri.slice(ileri.length-y.max);
  return {yigin:{max:y.max,geri:y.geri.slice(0,-1),ileri:ileri},durum:kopya(y.geri[y.geri.length-1])};
}
function yinele(y,simdiki){
  if(!y.ileri.length)return {yigin:y,durum:null};
  var geri=y.geri.concat([kopya(simdiki)]);
  if(geri.length>y.max)geri=geri.slice(geri.length-y.max);
  return {yigin:{max:y.max,geri:geri,ileri:y.ileri.slice(0,-1)},durum:kopya(y.ileri[y.ileri.length-1])};
}
function geriAlinabilir(y){return !!y&&y.geri.length>0}
function yinelenebilir(y){return !!y&&y.ileri.length>0}

/* ---- sürüm geçmişi + geri bildirim (istek = E1a API sarmalayıcısı) ---- */
function yerelSoz(h){return Promise.resolve(h)}
/* → Promise<{gecmis:[{surum, boyut, created_at}], _s} | hata JSON> */
function gecmisListe(istek,id){
  var n=projeIdGecerli(id);
  if(!n)return yerelSoz(yerel('not_found'));
  return istek('/app/editor/'+n+'/gecmis','GET');
}
/* → Promise<{json, surum, created_at, _s} | hata JSON>. Projeye yazmaz: dönen json normal PUT ile (güncel surum) kaydedilir. */
function gecmisOku(istek,id,surum){
  var n=projeIdGecerli(id);
  if(!n)return yerelSoz(yerel('not_found'));
  if(!surumGecerli(surum))return yerelSoz(alanHata('surum'));
  return istek('/app/editor/'+n+'/gecmis','POST',{surum:surum});
}
/* g: {kip:"kurgu"|"revize", puan:1|-1, not?} → Promise<{_s} | hata JSON> */
function geriBildirim(istek,id,g){
  var n=projeIdGecerli(id);
  if(!n)return yerelSoz(yerel('not_found'));
  if(!nesne(g)||(g.kip!=='kurgu'&&g.kip!=='revize'))return yerelSoz(alanHata('kip'));
  if(g.puan!==1&&g.puan!==-1)return yerelSoz(alanHata('puan'));
  var govde={kip:g.kip,puan:g.puan};
  if(g.not!==undefined&&g.not!==null){
    var nt=metinAlani(g.not,S.GERI_NOT,'not');
    if(nt.hata){nt.hata.max=S.GERI_NOT;return yerelSoz(nt.hata)}
    if(nt.d)govde.not=nt.d;
  }
  return istek('/app/editor/'+n+'/geri','POST',govde);
}

/* ---- hata / uyarı iletileri ---- */
var KOD={
  network:'ag', zaman:'zaman', auth:'oturum', invalid:'oturum', size:'boyut', json:'istek_bozuk', banned:'engel', plan:'plan', email_unverified:'eposta', trial_ended:'deneme_bitti',
  varlik:'varlik', varlik_tur:'varlik_tur', not_found:'proje_yok', surum_yok:'surum_yok', surum:'cakisma', boyut:'boyut',
  cok_buyuk:'cok_buyuk', refused:'reddedildi', daily_limit:'gun_siniri', daily_usd_cap:'gun_tavan', limit:'geri_siniri',
  ai_bos:'ai_bos', llm_fail:'llm_hata', llm_busy:'llm_yogun', llm_timeout:'llm_gecikti', not_ready:'not_ready',
  migration_pending:'gecmis_hazir_degil', kip:'istek_bozuk', id:'istek_bozuk', kilit_kisa:'kilit_kisa', ozet_eksik:'ozet_eksik',
  sure_disi:'sure_disi', cok_klip:'cok_klip', cok_metin:'cok_metin', metin_gecersiz:'metin_gecersiz', mesgul:'mesgul',
  iptal:'durduruldu', eski:'eski', uygulanamadi:'uygulanamadi'
};
/* ai_bos nedeni (sunucu editor-ai.js iz.neden; 25.12): yalnız kullanıcının yapabileceği bir şey değiştiren nedenler ayrı iletiye gider */
var AI_BOS_NEDEN={degismedi:'ai_degismedi',suzgec:'ai_suzgec'};
var ALAN={'not.hedef_sn':'hedef','not.platform':'platform','not.amac':'amac','not.ton':'ton','istek':'duzelt_istek'};
function krediMetin(j,dil){
  var s=metin(dil,'kredi_on');
  if(sayi(j.gerekli))s+=metin(dil,'kredi_gerekli',{gerekli:j.gerekli});
  if(sayi(j.bakiye))s+=metin(dil,'kredi_bakiye',{bakiye:j.bakiye});
  return s+'.';
}
/* j: sunucu yanıtı (error, _s, alanlar) ya da yerel hata nesnesi → kullanıcıya gösterilecek TR/EN metin (textContent ile yazılır).
   kip (isteğe bağlı, f3): "revize" ise genel ai_bos iletisi "isteğini" der ("notunu" E3 kurgu alanıdır). */
function hataMetin(j,dil,kip){
  if(!nesne(j))return metin(dil,'genel');
  var kod=typeof j.error==='string'?j.error:'';
  if(!kod&&j._s===0)return metin(dil,'ag');
  if(kod==='kredi')return krediMetin(j,dil);
  if(kod==='ai_bos'&&typeof j.neden==='string'&&has.call(AI_BOS_NEDEN,j.neden))return metin(dil,AI_BOS_NEDEN[j.neden]);
  if(kod==='ai_bos'&&kip==='revize')return metin(dil,'ai_bos_revize');
  if(kod==='daily_limit')return metin(dil,'gun_siniri',{max:sayi(j.max)?j.max:S.GUN});
  if(kod==='bad_input'){
    var f=typeof j.field==='string'?j.field:'';
    if(has.call(ALAN,f))return metin(dil,ALAN[f]);
    if(f==='not'&&sayi(j.max))return metin(dil,'geri_not');
    if(f.indexOf('klipler')===0)return metin(dil,'ozet_bozuk');
    return metin(dil,'istek_bozuk');
  }
  if(has.call(KOD,kod))return metin(dil,KOD[kod]);
  if(j._s===429)return metin(dil,'cok_istek');
  if(j._s===401)return metin(dil,'oturum');
  if(j._s===413)return metin(dil,'boyut');
  if(j._s===409)return metin(dil,'cakisma');
  if(j._s===0)return metin(dil,'ag');
  return metin(dil,'genel');
}
/* sunucu uyari ("kilit_sure_disi", "kilit_gecis_disi") ve uygula uyarıları → metin */
function uyariMetin(kod,dil){
  var k='u_'+String(kod);
  return has.call(M.tr,k)?metin(dil,k):metin(dil,'genel');
}

/* ---- tek uçuş denetleyicisi ---- */
/* o.istek: E1a API sarmalayıcısı (yol, yontem, govde, secenek{signal}); sunucu LLM zaman aşımı 60 sn olduğundan bağlamada 12 sn'lik
   varsayılan yerine ≥ 75 sn zaman aşımlı bir sarmalayıcı verilmelidir.
   BAĞLAMA KONTROL MADDESİ (E1b sonrası bağlama PR'ı): bugünkü smc-hesap istek(yol,yontem,govde) signal almaz, 12 sn'de kendini
   keser ve {error:'network',_s:0} ile çözülür. Olduğu gibi verilirse (1) LLM 12 sn'yi aşınca kullanıcı "Bağlantı kurulamadı" görür
   ama sunucu isteği işler ve krediyi (kurgu 10, revize 5) düşer, kurgu kaybolur; (2) iptal() fetch'i gerçekten kesmez.
   Bağlanacak sarmalayıcı secenek.signal'i fetch'e geçirmeli ve zaman aşımı ≥ 75 sn olmalı.
   calistir({projeId, govde, yerelSurumAl?}) → Promise<{durum, yanit?, hata?}>:
     "tamam": yanit uygulanabilir · "mesgul": aynı projede istek sürüyor (yeni istek atılmadı) · "iptal": iptal(projeId) çağrıldı ·
     "eski": istek sürerken proje yerelde değişti (yerelSurumAl() farklı) ya da istek geçersiz kılındı; yanıt UYGULANMAZ ·
     "hata": hata = sunucu/ağ/yerel hata JSON'u (hataMetin ile metne çevrilir) */
function denetleyici(o){
  var istek=o&&o.istek,ucus={},sayac=0;
  function calistir(a){
    a=a||{};
    var n=projeIdGecerli(a.projeId);
    if(!n)return Promise.resolve({durum:'hata',hata:yerel('not_found')});
    if(!nesne(a.govde)||(a.govde.kip!=='kurgu'&&a.govde.kip!=='revize'))return Promise.resolve({durum:'hata',hata:yerel('kip')});
    if(typeof istek!=='function')return Promise.resolve({durum:'hata',hata:yerel('not_ready')});
    var anahtar=String(n);
    if(has.call(ucus,anahtar))return Promise.resolve({durum:'mesgul'});
    var ac=typeof AbortController==='function'?new AbortController():null,bilet=++sayac;
    var surumAl=typeof a.yerelSurumAl==='function'?a.yerelSurumAl:null,ilkSurum=surumAl?surumAl():null;
    ucus[anahtar]={bilet:bilet,ac:ac};
    var benim=function(){return has.call(ucus,anahtar)&&ucus[anahtar].bilet===bilet};
    var birak=function(){if(benim())delete ucus[anahtar]};
    var durdu=function(){return !!(ac&&ac.signal.aborted)};
    return Promise.resolve().then(function(){
      return istek('/app/editor/'+n+'/ai','POST',a.govde,{signal:ac?ac.signal:undefined});
    }).then(function(j){
      var gecerli=benim()&&!durdu();
      birak();
      if(!gecerli)return {durum:durdu()?'iptal':'eski'};
      if(!nesne(j))return {durum:'hata',hata:yerel('genel')};
      var basarili=j.ok===true&&nesne(j.kurgu)&&(j._s===undefined||j._s===200);
      if(!basarili)return {durum:'hata',hata:j};
      if(surumAl&&surumAl()!==ilkSurum)return {durum:'eski',yanit:j};
      return {durum:'tamam',yanit:j};
    },function(){
      var d=durdu()||!benim();
      birak();
      return d?{durum:'iptal'}:{durum:'hata',hata:{error:'network',_s:0}};
    });
  }
  function iptal(projeId){
    var n=projeIdGecerli(projeId),anahtar=String(n);
    if(!n||!has.call(ucus,anahtar))return false;
    var u=ucus[anahtar];
    delete ucus[anahtar];
    if(u.ac)u.ac.abort();
    return true;
  }
  function ucusta(projeId){var n=projeIdGecerli(projeId);return !!n&&has.call(ucus,String(n))}
  return {calistir:calistir,iptal:iptal,ucusta:ucusta};
}

var A={SABIT:S,M:M,metin:metin,duz:duz,kes:kes,bayt:bayt,kilitliMi:kilitliMi,
  notHazirla:notHazirla,klipleriHazirla:klipleriHazirla,kurguGovde:kurguGovde,kurguDenetle:kurguDenetle,revizeTahmin:revizeTahmin,
  revizeGovde:revizeGovde,gorselKullanim:gorselKullanim,kurguCikar:kurguCikar,uygula:uygula,
  elleEsitle:elleEsitle,kilitle:kilitle,kilitAc:kilitAc,kilitliListe:kilitliListe,
  yiginYeni:yiginYeni,yiginKaydet:yiginKaydet,geriAl:geriAl,yinele:yinele,geriAlinabilir:geriAlinabilir,yinelenebilir:yinelenebilir,
  gecmisListe:gecmisListe,gecmisOku:gecmisOku,geriBildirim:geriBildirim,hataMetin:hataMetin,uyariMetin:uyariMetin,denetleyici:denetleyici};
if(kok)kok.smcEditorAI=A;
if(typeof module==='object'&&module.exports){module.exports=A}
})(typeof window!=='undefined'?window:null);
