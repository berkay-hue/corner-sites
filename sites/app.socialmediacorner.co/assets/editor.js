/* editor.js?v=f9 — SMC Editör (E1a + E1b + E5 + E2 + E3/E4 bağlama) sayfası: /editor, /en/editor. window.smcEditorBasla(a) smc-hesap.js çağırır
   (a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}).
   - Bayrak: window.smcHak.editor (hak-cip.js; {acik:true|false|null, kilit:bool}). Kapalıysa boş durum (#ed-kapali) gösterilir ve HİÇBİR istek
     atılmaz. S fazı: bayrak açık ama plan Pro/Enterprise değilse (kilit:true) #ed-kilit ("Pro’da var" + Planını yükselt) gösterilir, yine
     HİÇBİR istek atılmaz; liste/yeni proje isteği 403 plan_required dönerse de aynı kilit durumuna geçilir. hak-cip henüz yanıt almadıysa 'smc:editor' olayı beklenir (15 sn yedek). Karar 'hata' ise (/gen/quota okunamadı ya da
     yanıt gecikti) #ed-kok'ta kalıcı hata durumu + Yeniden dene; geç gelen 'smc:editor' olayı yine dinlenir ve kararı uygular.
   - Proje: liste / yeni / aç / kaydet / sil (/app/editor uçları). Otomatik kayıt yok: açık Kaydet düğmesi; kaydedilmemiş değişiklik
     varken beforeunload uyarısı; açık projeden çıkış (Projelere dön) ya da projeyi yeniden açma (409 Yeniden yükle) kaydedilmemiş
     değişiklik varken #dlg-ed-terk onayı ister. PUT gövdesi {json, surum, created_at[, ad]}; 409 (sürüm) "Proje başka sekmede değişti"
     + Yeniden yükle.
   - Çizelge (editor-cizelge.js): sürükle-bırak ve klavye (Alt + sol/sağ ok taşır, Delete siler) ile sıralama; kırpma tutamakları
     (aralık girdileri), oynatma konumundan bölme, silme; oran 9:16 / 1:1 / 16:9, yerleşim kapla / sığdır (json.kip, sunucu korur).
   - Klip ekleme: kütüphaneden (video/görsel, #dlg-ed-sec) ya da bilgisayardan (varlik.js yukle akışı; kopya yok).
     .mov / HEVC: canPlayType('video/mp4; codecs="hvc1"') + yerel meta yoklaması; açılamıyorsa engel, açılırsa uyarı.
   - Önizleme editor-oynat.js (en çok 2 <video>).
   - E1b metin katmanı: json.metinler [{metin, konum ust|orta|alt, bas, sure}] (en çok 20; sunucu bilinmeyen alanı korur); ekle / düzenle /
     sil paneli, önizlemede ve dışa aktarılan videoda görünür; kaydetmeden önce C.metinlerDogrula.
   - E1b dışa aktarma: başlıktaki #ed-disa → editor-disa.js aktar (sınır denetimi → varlık denetimi → kodla). İlerleme <progress>
     (role=progressbar) + İptal (AbortController); projeden çıkınca ya da başka proje açılınca dışa aktarma iptal edilir.
     Bitince (E5) panelde sonuç satırı: İndir (a[download], ad proje adından güvenli, objectURL geri alınır) + Kütüphaneye kaydet
     (varlik.js yukle = K1 akışı; bayrak kapalı 404 / kota 413 / ağ hatası kendi metniyle) + Yayınla / Paylaş (studyo-kurgu-yayin.js
     window.SmcYayin.ac, GENEL kip, aynı Blob; kanallar YAYIN_PLATFORM = publish.js PLATFORMS; /publish/media sınırı 25 MB: aşımda
     bilgi uyarısı, kart yine açılır, hızlı paylaş her boyutta çalışır, otomatik yayın sınırını kart denetler; kart açıkken düğme
     yeni kart açmaz, karta odaklanır). Blob tek elde: yeni dışa aktarma, projeden çıkış, başka proje ya da pagehide eski sonucu bırakır (kart kapanır).
   - E3/E4 (AI ile kurgula / düzelt): editor-ai-panel.js (window.smcEditorAIPanel) yalnız bayrak açıkken (ÖRNEK değil) projeye kurulur;
     ÖRNEK ve bayrak kapalıyken DOM ve davranış E2 ile aynıdır. AI ayrı bayrak taşımaz: sunucuda E3/E4 uçları editör bayrağının
     arkasındadır. Bağlama: her elle değişiklikten önce panel.adim(önceki json), değişiklikten sonra panel.guncelle() (elle değişen AI
     öğesi kilitlenir); PUT'tan hemen önce json = panel.kaydetOncesi(json), başarılı PUT'tan sonra panel.kaydedildi(); proje değişince
     (projeKur, liste, 409 Yeniden yükle) panel.yokEt() ve yeni projede yeniden kur. Panelin kendi yazımı (projeYaz) yalnız YEREL json'u
     değiştirir; AI yazımında E2 alanları (muzik, seslendirme, altyazi, logo) e2Koru ile korunur; geri al / geçmiş E2 alanlarını
     değiştirdiyse E2 paneli yeniden kurulur. AI isteği aiIstekKur ile (sinyal + 90 sn), öbür istekler a.istek ile (12 sn).
   DOM'suz saf işlevler module.exports ile Node testine açılır. Metinler M sözlüğünde (tr/en aynı anahtarlar). */
(function(kok){
'use strict';
var M={tr:{
  projeler:'Projeler',
  yeni:'Yeni proje',
  adsiz:'Adsız proje',
  ornek_ad:'Örnek proje',
  ac:'Aç',
  sil:'Sil',
  guncellendi:'Son değişiklik: {t}',
  bos:'Henüz proje yok. Yeni bir proje oluştur; kütüphanendeki ya da bilgisayarındaki videolarla başla.',
  yukleniyor:'Yükleniyor…',
  geri:'Projelere dön',
  ad:'Proje adı',
  kaydet:'Kaydet',
  kaydedildi:'Kaydedildi',
  kaydedilmedi:'Kaydedilmemiş değişiklikler var',
  kaydediliyor:'Kaydediliyor…',
  cakisma:'Proje başka sekmede değişti',
  cakisma_aciklama:'Kaydetmeden önce en son hâlini yükle. Bu sekmedeki kaydedilmemiş değişiklikler kaybolur.',
  yeniden:'Yeniden yükle',
  onizleme:'Önizleme',
  oran:'En-boy oranı',
  kip:'Yerleşim',
  kapla:'Kapla',
  sigdir:'Sığdır',
  oynat:'Oynat',
  durdur:'Duraklat',
  konum:'Oynatma konumu',
  kutuphane:'Kütüphaneden ekle',
  bilgisayar:'Bilgisayardan yükle',
  dosya_sec:'Video ya da görsel dosyası seç',
  cizelge:'Zaman çizelgesi',
  cizelge_ipucu:'Klibi seçip Alt + sol/sağ okla taşı, Delete ile sil. Fareyle sürükleyerek de sıralayabilirsin.',
  bos_cizelge:'Çizelge boş. Kütüphaneden ya da bilgisayarından klip ekle.',
  klip:'Klip {n}: {tur}, {s}',
  secili:'Seçili klip',
  secili_yok:'Düzenlemek için çizelgeden bir klip seç.',
  baslangic:'Başlangıç',
  bitis:'Bitiş',
  sure:'Süre',
  bol:'Oynatma konumundan böl',
  sola:'Sola taşı',
  saga:'Sağa taşı',
  klip_sil:'Klibi sil',
  bolunemez:'Bu konumda bölünemez. Oynatma konumunu klibin içine al (kenarlardan en az 0,1 sn).',
  tasindi:'Klip {n}. sıraya taşındı',
  silindi:'Klip silindi',
  eklendi:'Klip eklendi',
  bolundu:'Klip ikiye bölündü',
  video:'Video',
  gorsel:'Görsel',
  daha:'Daha fazla göster',
  sec_bos:'Bu türde hazır dosya yok.',
  sec_ekle:'{ad} ekle',
  yukleme:'{ad} yükleniyor',
  tur_yok:'Bu dosya türü eklenemez. MP4, MOV, WebM, PNG, JPEG ya da WebP seç.',
  hevc:'Bu video (büyük olasılıkla iPhone HEVC) tarayıcında açılamıyor. Telefonda Ayarlar › Kamera › Biçimler › En Uyumlu seçip yeniden çek ya da MP4 (H.264) olarak kaydet.',
  hevc_uyari:'MOV dosyası eklendi. iPhone HEVC videoları bazı tarayıcılarda oynatılamaz; önizleme açılmazsa MP4 (H.264) kullan.',
  oynatilamaz:'Bu video tarayıcında açılamıyor. MP4 (H.264) olarak kaydedip yeniden dene.',
  sure_yok:'Videonun süresi okunamadı; çizelgeye eklenemedi.',
  boyut_uyari:'Proje boyut sınırına yaklaştı ({b} / {m} bayt).',
  boyut_asim:'Proje çok büyük; bazı klipleri silip yeniden kaydet.',
  klip_max:'Bir projede en çok {n} klip olabilir.',
  ad_gecersiz:'Proje adı 1–80 karakter olmalı.',
  dogrula:'Proje kaydedilemedi: çizelgede geçersiz bir klip var.',
  ornek:'Örnek kipte kayıt ve yükleme yapılmaz.',
  sil_metin:'“{ad}” kalıcı olarak silinecek. Kütüphanendeki dosyalar silinmez.',
  sil_ok:'Proje silindi',
  proje_yok:'Proje bulunamadı; silinmiş olabilir.',
  limit:'En çok {max} proje olabilir. Yenisi için birini sil.',
  cok_istek:'Çok fazla deneme. Biraz bekleyip yeniden dene.',
  bad_input:'Proje kaydedilemedi: geçersiz veri.',
  varlik:'Çizelgedeki bir dosya artık kütüphanende yok. O klibi silip yeniden kaydet.',
  varlik_tur:'Çizelgedeki bir dosyanın türü uygun değil.',
  not_ready:'Editör şu an hazırlanıyor. Biraz sonra yeniden dene.',
  genel:'Bir sorun oldu. Yeniden dene.',
  ag:'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',
  bayrak_hata:'Editörün hesabında açık olup olmadığı denetlenemedi. Bağlantını kontrol edip yeniden dene.',
  yeniden_dene:'Yeniden dene',
  terk_yeniden:'Yeniden yüklersen bu sekmedeki kaydedilmemiş değişiklikler kaybolur.',
  terk_yeniden_evet:'Değişiklikleri at ve yükle',
  metinler:'Metin katmanı',
  metin_ipucu:'Başlık metinleri önizlemede ve dışa aktarılan videoda görünür. Yeni metin oynatma konumundan başlar.',
  metin_ekle:'Metin ekle',
  metin_bos:'Henüz metin yok.',
  metin_oge:'Metin {n}',
  metin_alan:'Metin',
  metin_konum:'Konum',
  ust:'Üst',
  orta:'Orta',
  alt:'Alt',
  metin_sil:'Metni sil',
  metin_sil_ad:'Metin {n} sil',
  metin_varsayilan:'Başlık',
  metin_gecersiz:'Metin 1–120 karakter olmalı ve tek başına bir dosya bağlantısı olamaz.',
  metin_max:'Bir projede en çok {n} metin olabilir.',
  metin_eklendi:'Metin eklendi',
  metin_silindi:'Metin silindi',
  metin_kayit:'Proje kaydedilemedi: metin katmanında geçersiz bir öğe var.',
  disa_ornek:'Örnek kipte dışa aktarma yapılmaz.',
  disa_suruyor:'Dışa aktarma sürüyor. Bitmesini bekle ya da iptal et.',
  sonuc_baslik:'Video hazır',
  hazir_sonuc:'{ad} hazır. İndirebilir, kütüphaneye kaydedebilir ya da paylaşabilirsin.',
  indir:'İndir',
  kutuphane_kaydet:'Kütüphaneye kaydet',
  kutuphane_suruyor:'Kütüphaneye kaydediliyor…',
  kutuphane_ok:'Video kütüphaneye kaydedildi.',
  kutuphane_kayitli:'Kütüphanede',
  kutuphane_kapali:'Kütüphane hesabında henüz açık değil. Videoyu indirip saklayabilirsin.',
  kutuphane_kota:'Kütüphane kotan dolu. Kütüphaneden kullanmadığın varlıkları silip yeniden dene; videoyu bu arada indirebilirsin.',
  kutuphane_boyut:'Video kütüphane için çok büyük. Daha kısa bir kurgu dışa aktar ya da videoyu indir.',
  kutuphane_ag:'Bağlantı kurulamadı; video kütüphaneye kaydedilmedi. İnternet bağlantını denetleyip yeniden dene.',
  ai_kredi:'Kalan AI Video kredisi: {n}',
  yayinla:'Yayınla / Paylaş',
  yayin_boyut:'Video {mb} MB; otomatik yayın en çok 25 MB kabul eder. Hızlı paylaş (indir, açıklamayı kopyala, sayfayı aç) her boyutta çalışır; otomatik yayın için daha kısa bir kurgu dışa aktar.',
  yayin_yok:'Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.',
  kanallar:'Kanallar: {l}'
},en:{
  projeler:'Projects',
  yeni:'New project',
  adsiz:'Untitled project',
  ornek_ad:'Sample project',
  ac:'Open',
  sil:'Delete',
  guncellendi:'Last changed: {t}',
  bos:'No projects yet. Create a new project and start with videos from your library or your computer.',
  yukleniyor:'Loading…',
  geri:'Back to projects',
  ad:'Project name',
  kaydet:'Save',
  kaydedildi:'Saved',
  kaydedilmedi:'You have unsaved changes',
  kaydediliyor:'Saving…',
  cakisma:'Project changed in another tab',
  cakisma_aciklama:'Reload the latest version before saving. Unsaved changes in this tab will be lost.',
  yeniden:'Reload',
  onizleme:'Preview',
  oran:'Aspect ratio',
  kip:'Framing',
  kapla:'Fill',
  sigdir:'Fit',
  oynat:'Play',
  durdur:'Pause',
  konum:'Playhead',
  kutuphane:'Add from library',
  bilgisayar:'Upload from computer',
  dosya_sec:'Choose a video or image file',
  cizelge:'Timeline',
  cizelge_ipucu:'Select a clip, move it with Alt + left/right arrow and delete it with Delete. You can also drag to reorder.',
  bos_cizelge:'The timeline is empty. Add clips from your library or your computer.',
  klip:'Clip {n}: {tur}, {s}',
  secili:'Selected clip',
  secili_yok:'Select a clip in the timeline to edit it.',
  baslangic:'Start',
  bitis:'End',
  sure:'Duration',
  bol:'Split at playhead',
  sola:'Move left',
  saga:'Move right',
  klip_sil:'Delete clip',
  bolunemez:'Can’t split here. Move the playhead inside a clip (at least 0.1 s from its edges).',
  tasindi:'Clip moved to position {n}',
  silindi:'Clip deleted',
  eklendi:'Clip added',
  bolundu:'Clip split in two',
  video:'Video',
  gorsel:'Image',
  daha:'Show more',
  sec_bos:'No ready files of this type.',
  sec_ekle:'Add {ad}',
  yukleme:'Uploading {ad}',
  tur_yok:'This file type can’t be added. Choose MP4, MOV, WebM, PNG, JPEG or WebP.',
  hevc:'Your browser can’t open this video (most likely iPhone HEVC). On the phone, choose Settings › Camera › Formats › Most Compatible and record again, or save it as MP4 (H.264).',
  hevc_uyari:'MOV file added. iPhone HEVC videos don’t play in some browsers; if the preview doesn’t open, use MP4 (H.264).',
  oynatilamaz:'Your browser can’t open this video. Save it as MP4 (H.264) and try again.',
  sure_yok:'Couldn’t read the video’s length, so it wasn’t added to the timeline.',
  boyut_uyari:'The project is close to its size limit ({b} / {m} bytes).',
  boyut_asim:'The project is too large; delete some clips and save again.',
  klip_max:'A project can have at most {n} clips.',
  ad_gecersiz:'Project name must be 1–80 characters.',
  dogrula:'Couldn’t save: the timeline has an invalid clip.',
  ornek:'Saving and uploading are off in sample mode.',
  sil_metin:'“{ad}” will be deleted permanently. Files in your library stay.',
  sil_ok:'Project deleted',
  proje_yok:'Project not found; it may have been deleted.',
  limit:'You can have up to {max} projects. Delete one to create a new one.',
  cok_istek:'Too many attempts. Wait a moment and try again.',
  bad_input:'Couldn’t save: invalid data.',
  varlik:'A file in the timeline is no longer in your library. Delete that clip and save again.',
  varlik_tur:'A file in the timeline has an unsupported type.',
  not_ready:'The editor is getting ready. Try again shortly.',
  genel:'Something went wrong. Try again.',
  ag:'Couldn’t connect. Check your internet and try again.',
  bayrak_hata:'Couldn’t check whether the editor is on for your account. Check your connection and try again.',
  yeniden_dene:'Try again',
  terk_yeniden:'If you reload, the unsaved changes in this tab will be lost.',
  terk_yeniden_evet:'Discard changes and reload',
  metinler:'Text layer',
  metin_ipucu:'Title text shows in the preview and in the exported video. New text starts at the playhead.',
  metin_ekle:'Add text',
  metin_bos:'No text yet.',
  metin_oge:'Text {n}',
  metin_alan:'Text',
  metin_konum:'Position',
  ust:'Top',
  orta:'Middle',
  alt:'Bottom',
  metin_sil:'Delete text',
  metin_sil_ad:'Delete text {n}',
  metin_varsayilan:'Title',
  metin_gecersiz:'Text must be 1–120 characters and can’t be just a file link.',
  metin_max:'A project can have at most {n} text items.',
  metin_eklendi:'Text added',
  metin_silindi:'Text deleted',
  metin_kayit:'Couldn’t save: the text layer has an invalid item.',
  disa_ornek:'Export is off in sample mode.',
  disa_suruyor:'An export is running. Wait for it to finish or cancel it.',
  sonuc_baslik:'Video ready',
  hazir_sonuc:'{ad} is ready. You can download it, save it to your library or share it.',
  indir:'Download',
  kutuphane_kaydet:'Save to library',
  kutuphane_suruyor:'Saving to your library…',
  kutuphane_ok:'The video was saved to your library.',
  kutuphane_kayitli:'In library',
  kutuphane_kapali:'The library is not turned on for your account yet. You can download the video to keep it.',
  kutuphane_kota:'Your library quota is full. Delete assets you no longer use from the library and try again; you can download the video meanwhile.',
  kutuphane_boyut:'The video is too large for the library. Export a shorter edit or download the video.',
  kutuphane_ag:'Could not connect; the video was not saved to your library. Check your internet connection and try again.',
  ai_kredi:'AI Video credits left: {n}',
  yayinla:'Publish / Share',
  yayin_boyut:'The video is {mb} MB; automatic publishing accepts up to 25 MB. Quick share (download, copy the caption, open the page) works at any size; export a shorter edit for automatic publishing.',
  yayin_yok:'The sharing component did not load; download the video and share it manually.',
  kanallar:'Channels: {l}'
}};
var HEVC_TIP='video/mp4; codecs="hvc1"',BEKLE_MS=15000,YOKLA_MS=8000;

function metin(dil,k,p){
  var s=M[dil==='en'?'en':'tr'],r=Object.prototype.hasOwnProperty.call(s,k)?s[k]:k;
  if(p)r=r.replace(/\{(\w+)\}/g,function(m,a){return p[a]!=null?String(p[a]):m});
  return r;
}
/* Bayrak kararı: 'ornek' | 'acik' | 'kilit' (bayrak açık, plan Pro değil) | 'kapali' | 'hata' (hak okunamadı) | 'bekle' (hak-cip henüz yanıt almadı) */
function bayrakKarar(H,ornek){
  if(ornek)return 'ornek';
  var e=H&&typeof H==='object'?H.editor:null;
  if(!e||typeof e!=='object')return 'bekle';
  if(e.acik===true)return 'acik';
  if(e.kilit===true)return 'kilit';
  if(e.acik===null)return 'hata';
  return 'kapali';
}
/* PUT /app/editor/:id gövdesi: sunucu şeması {json, surum, created_at[, ad]} — ad yalnız değiştiyse */
function kayitGovde(D){
  var g={json:D.json,surum:D.surum,created_at:D.created_at};
  if(typeof D.ad==='string'&&D.ad!==D.kayitliAd)g.ad=D.ad;
  return g;
}
function hataMetin(j,dil){
  j=j&&typeof j==='object'?j:{};var s=j._s,k=j.error;
  if(!s||k==='network')return metin(dil,'ag');
  if(s===404)return metin(dil,'proje_yok');
  if(s===413||k==='boyut')return metin(dil,'boyut_asim');
  if(s===429)return k==='limit'?metin(dil,'limit',{max:typeof j.max==='number'?j.max:50}):metin(dil,'cok_istek');
  if(s===403&&k==='varlik')return metin(dil,'varlik');
  if(k==='varlik_tur')return metin(dil,'varlik_tur');
  if(s===400&&k==='bad_input')return j.field==='ad'?metin(dil,'ad_gecersiz'):metin(dil,'bad_input');
  if(s===503)return metin(dil,'not_ready');
  return metin(dil,'genel');
}
/* Kaydet yanıtı: ok (yeni sürüm) | cakisma (409) | genel (ağ/oturum/yetki: smc-hesap genelHata) | hata (metinli) */
function kayitYorum(j,dil){
  j=j&&typeof j==='object'?j:{};var s=j._s;
  if(s===200&&j.proje&&typeof j.proje.surum==='number')return {durum:'ok',surum:j.proje.surum};
  if(s===409)return {durum:'cakisma',metin:metin(dil,'cakisma'),surum:typeof j.surum==='number'?j.surum:null};
  if(!s||s===401||(s===403&&j.error!=='varlik'))return {durum:'genel'};
  return {durum:'hata',metin:hataMetin(j,dil)};
}
/* Silme yanıtı → bildirim + ekran okuyucu duyurusu aynı metin: 200 silindi (ok), 404 bulunamadı (uyari); öbürleri null (hata yolu) */
function silSonuc(j,dil){
  var s=j&&typeof j==='object'?j._s:0;
  if(s===200)return {metin:metin(dil,'sil_ok'),tur:'ok'};
  if(s===404)return {metin:metin(dil,'proje_yok'),tur:'uyari'};
  return null;
}
/* HEVC/.mov kararı. dosya {type,name}; hvc = canPlayType(HEVC_TIP) boş değil; yoklama true (açıldı) | false (açılmadı) | null (bilinmiyor).
   Dönüş null (sorun yok) ya da {engel, kod}: engel=true eklenmez. */
function hevcKarar(dosya,hvc,yoklama){
  var tip=dosya&&typeof dosya.type==='string'?dosya.type:'',ad=dosya&&typeof dosya.name==='string'?dosya.name:'';
  var mov=tip==='video/quicktime'||/\.mov$/i.test(ad);
  if(yoklama===false)return {engel:true,kod:mov&&!hvc?'hevc':'oynatilamaz'};
  if(mov)return {engel:false,kod:'hevc_uyari'};
  return null;
}
/* Sunucu tarihi UTC "YYYY-MM-DD HH:MM:SS" */
function tarihCoz(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s))return null;
  var t=new Date(s.replace(' ','T')+'Z');return isNaN(t.getTime())?null:t;
}
function projeIdOku(arama){var m=/[?&]proje=(\d{1,15})(?:&|$)/.exec(typeof arama==='string'?arama:'');return m?Number(m[1]):0}
/* Açılan projenin json'u: dize ise ayrıştır, bozuksa boş proje; kip yalnız 'sigdir' ya da yok ('kapla') */
function projeJson(C,ham){
  var j=typeof ham==='string'?C.ayristir(ham):ham;
  if(!j||typeof j!=='object'||Array.isArray(j))j=C.yeniProje('9:16');
  if(!Array.isArray(j.klipler))j.klipler=[];
  if(C.SABIT.ORAN.indexOf(j.oran)<0)j.oran=C.SABIT.ORAN[0];
  return j;
}
function kipAl(j){return j&&j.kip==='sigdir'?'sigdir':'kapla'}
function kopya(o,ek){var y={},a;for(a in o)if(Object.prototype.hasOwnProperty.call(o,a))y[a]=o[a];for(a in ek)y[a]=ek[a];return y}

/* ---- E3/E4 bağlama: AI isteği ----
   smc-hesap.js istek() 12 sn'de keser ve sinyal almaz; AI ucu (sunucuda LLM sınırı 60 sn) bu sürede yanıt veremeyebilir. smc-hesap.js
   33 sayfada yüklenir ve 6 pin testi ?v'sine bağlı; değiştirmek paralel dallarla çakışır. Bu yüzden YALNIZ /app/editor/:id/ai için
   burada kendi fetch'imiz var (aynı başlıklar, aynı {_s} biçimi), öbür bütün çağrılar a.istek'e (12 sn) değişmeden gider.
   o = {fetch, api, jeton(), istek, setTimeout, clearTimeout, AbortController, zaman?}.
   Dönüş istek(yol, yontem, govde, {signal}) → Promise<json>: süre dolunca {error:'zaman', _s:0}; ağ hatası {error:'network', _s:0};
   dışarıdan iptal (signal) → reject (editor-ai denetleyicisi 'iptal' sayar).
   editor.js'te fetch ve oturum deposu YALNIZ bu bölgede geçer (E1a testi bölge dışını yasaklar; bölge sonu işaretlidir). */
var AI_ZAMAN=90000,AI_YOL=/^\/app\/editor\/\d{1,15}\/ai$/,TOKEN_RE=/^[A-Za-z0-9_-]{43}$/;
/* smc-hesap tokenAl ve API ile aynı kaynak: önce sessionStorage, sonra localStorage 'smc-oturum'; meta[name="api-base"] */
function jetonOku(w){
  var r=null;
  ['sessionStorage','localStorage'].some(function(k){try{var s=w&&w[k],v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(_){}return false});
  return r;
}
function apiTaban(belge){
  var m=belge&&typeof belge.querySelector==='function'?belge.querySelector('meta[name="api-base"]'):null;
  return m?String(m.getAttribute('content')||'').trim().replace(/\/+$/,''):'';
}
function aiFetch(w){return function(u,ist){return w.fetch(u,ist)}}
/* AI kredi bakiyesi (krediYenile(null)) /gen/quota'dan okunur (a.istek, 12 sn); sunucu gövdede anon UUID ister (girişli hesapta yalnız biçimi
   denetlenir). smc-anon YALNIZ okunur (yazılmaz); yoksa ya da geçersizse geçici UUID (crypto.randomUUID), o da yoksa '' (istek atılmaz). */
var ANON_RE=/^[0-9a-f-]{36}$/;
function anonOku(w){
  var v='';try{v=w&&w.localStorage?String(w.localStorage.getItem('smc-anon')||''):''}catch(_){v=''}
  if(ANON_RE.test(v))return v;
  var c=w&&w.crypto;try{v=c&&typeof c.randomUUID==='function'?String(c.randomUUID()):''}catch(_){v=''}
  return ANON_RE.test(v)?v:'';
}
function aiIstekKur(o){
  var sinir=Number(o.zaman)>0?Number(o.zaman):AI_ZAMAN;
  return function(yol,yontem,govde,sec){
    if(!AI_YOL.test(String(yol||'')))return o.istek(yol,yontem,govde);
    var dis=sec&&sec.signal?sec.signal:null;
    if(dis&&dis.aborted)return Promise.reject(new Error('iptal'));
    var h={'Accept':'application/json'},tok=typeof o.jeton==='function'?o.jeton():null;
    var ist={method:yontem||'POST',headers:h,credentials:'omit',cache:'no-store',mode:'cors'};
    if(tok)h.Authorization='Bearer '+tok;
    if(govde!==undefined){h['Content-Type']='application/json';ist.body=JSON.stringify(govde)}
    var AC=o.AbortController,ac=typeof AC==='function'?new AC():null,doldu=false,z=null;
    function dur(){if(ac&&!ac.signal.aborted)ac.abort()}
    if(ac){ist.signal=ac.signal;z=o.setTimeout(function(){doldu=true;dur()},sinir)}
    if(dis&&typeof dis.addEventListener==='function')dis.addEventListener('abort',dur);
    function temiz(){if(z!==null)o.clearTimeout(z);z=null;if(dis&&typeof dis.removeEventListener==='function')dis.removeEventListener('abort',dur)}
    var p;
    try{p=Promise.resolve(o.fetch(String(o.api||'')+yol,ist))}catch(e){p=Promise.reject(e)}
    return p.then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(_){j={}}
      if(!j||typeof j!=='object'||Array.isArray(j))j={veri:j};j._s=r.status;temiz();return j})})
    .then(null,function(e){
      temiz();
      if(dis&&dis.aborted&&!doldu)throw e instanceof Error?e:new Error('iptal');
      return doldu?{error:'zaman',_s:0}:{error:'network',_s:0};
    });
  };
}
/* ---- E3/E4 AI isteği bölgesi sonu ---- */
/* AI yanıtı proje json'unu değiştirirken E2 alanları (muzik, seslendirme, altyazi, logo — ve AI'ın dokunmadığı başka üst alanlar)
   kaybolmasın: yeni json'da yoksa eskisinden geri konur. klipler/metinler/ai AI'ındır. Değişiklik yoksa aynı nesne döner. */
var E2_ALAN=['muzik','seslendirme','altyazi','logo'],AI_ALAN={klipler:1,metinler:1,ai:1};
function e2Koru(onceki,yeni){
  if(!onceki||typeof onceki!=='object'||!yeni||typeof yeni!=='object')return yeni;
  var has=Object.prototype.hasOwnProperty,ek=null,k;
  for(k in onceki){
    if(!has.call(onceki,k)||has.call(AI_ALAN,k)||has.call(yeni,k)||onceki[k]===undefined)continue;
    if(!ek)ek={};ek[k]=onceki[k];
  }
  return ek?kopya(yeni,ek):yeni;
}
/* /gen/quota yanıtı → AI Video kredi bakiyesi (aivideo_kredi.kalan; editör AI'ı aynı aylık vg havuzundan düşer) | null (alan yok/geçersiz) */
function krediKalan(r){var k=r&&typeof r==='object'&&r._s!==0&&r.aivideo_kredi;var n=k&&typeof k==='object'?k.kalan:null;return typeof n==='number'&&isFinite(n)&&n>=0?Math.floor(n):null}
/* AI panelinin istekleri (AI ucu, geçmiş, geri bildirim) 401'de editörün öbür çağrıları gibi smc-hesap genelHata'ya gider (oturum bitti
   yönlendirmesi); yanıt panele aynen döner (panel kendi metnini de yazar). Öbür durumlar (ağ, zaman, 402, 409…) panelde kalır. */
function oturumSar(istek,genelHata){
  return function(yol,yontem,govde,sec){
    return Promise.resolve(istek(yol,yontem,govde,sec)).then(function(j){
      if(j&&typeof j==='object'&&j._s===401&&typeof genelHata==='function'){try{genelHata(j)}catch(_){}}
      return j;
    });
  };
}

/* ---- E5: dışa aktarma sonucu (İndir / Kütüphaneye kaydet / Yayınla / Paylaş) ----
   Yayın kanalları form-worker publish.js PLATFORMS ile birebir (test denetler); kart (studyo-kurgu-yayin.js, GENEL kip) aynı dört
   kanalı gösterir. /publish/media en çok 25 MB kabul eder (kurgu-yayin MAX ile aynı): aşımda bilgi uyarısı gösterilir ama kart yine açılır; API'siz
   hızlı paylaş (indir + açıklamayı kopyala + sayfayı aç) her boyutta çalışır, otomatik yayın sınırını kart yüklemeden önce denetler.
   Kart açıkken Yayınla düğmesi yeni kart açmaz (çift yayın işi oluşmasın), açık karta odaklanır. */
var YAYIN_PLATFORM=['linkedin','instagram','tiktok','youtube'];
var YAYIN_MAX=25000000;
var PLATFORM_AD={linkedin:'LinkedIn',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube Shorts'};
/* null (paylaşılabilir) | 'boyut' (25 MB üstü) | 'yok' (boş/eksik Blob) */
function yayinDenetle(blob){var n=blob&&typeof blob.size==='number'?blob.size:0;if(!(n>0))return 'yok';return n>YAYIN_MAX?'boyut':null}
function mbYaz(n,dil){var v=(Math.ceil((Number(n)||0)/1e5)/10).toFixed(1);return dil==='en'?v:v.replace('.',',')}
function kanalMetin(dil){return metin(dil,'kanallar',{l:YAYIN_PLATFORM.map(function(p){return PLATFORM_AD[p]}).join(', ')})}
/* varlik.js turBul MIME'yi tam eşler ('video/mp4' | 'video/webm'): codecs ekli tür sadeleşir, Blob kopyalanmaz (slice) */
function videoMime(blob,uzanti){return /webm/i.test(String((blob&&blob.type)||uzanti||''))?'video/webm':'video/mp4'}
function kayitDosya(blob,uzanti){var t=videoMime(blob,uzanti);return blob.type===t?blob:blob.slice(0,blob.size,t)}
/* K1 yükleme hatası → {tur:'genel'} (oturum/yetki: smc-hesap genelHata) | {tur:'hata', metin}. Kütüphane bayrağı kapalıyken
   /app/varlik uçları 404 döner (varlik.js not_found metni bu durumu anlatmaz). */
function kutuphaneSonuc(j,dil,V){
  j=j&&typeof j==='object'?j:{};var s=Number(j._s)||0,k=typeof j.error==='string'?j.error:'';
  if(!s||k==='network')return {tur:'hata',metin:metin(dil,'kutuphane_ag')};
  if(s===401||(s===403&&k!=='email_unverified'))return {tur:'genel'};
  if(s===404)return {tur:'hata',metin:metin(dil,'kutuphane_kapali')};
  if(s===413)return {tur:'hata',metin:metin(dil,k==='kota_adet'||k==='kota_boyut'?'kutuphane_kota':'kutuphane_boyut')};
  var m=V&&typeof V.hataMesaj==='function'?V.hataMesaj(j,dil):'';
  return {tur:'hata',metin:m||metin(dil,'genel')};
}
/* Sonuç satırı. o = {belge, kap, r (aktar sonucu), dil, baslik, a (bildir/genelHata/mesgul/bosMu), V (smcVarlik), D (smcEditorDisa),
   Y() → window.SmcYayin, hak() → window.smcHak, URLs}. Dönüş {birak(), odak, durum}. birak(): yayın kartı kapanır, satır kalkar,
   Blob başvurusu bırakılır; sonradan gelen yükleme yanıtı arayüze dokunmaz. */
function sonucKur(o){
  var d=o.belge,dil=o.dil,a=o.a,r=o.r,V=o.V,D=o.D;
  var s={blob:r.blob,ad:r.ad,uzanti:r.uzanti,sure:r.sure,yayin:null,kayitId:0,birakildi:false};
  function T(k,p){return metin(dil,k,p)}
  function el(tag,cls,txt,ozn){
    var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
    if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
    return x;
  }
  function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
  var kutu=el('div','ed-sonuc',null,{role:'group','aria-labelledby':'ed-sonuc-b'});
  kutu.appendChild(el('h3','ed-sonuc-b',T('sonuc_baslik'),{id:'ed-sonuc-b'}));
  var sira=el('div','ed-sonuc-sira');
  var indirB=dugme('btn btn-cizgi btn-kucuk ed-sonuc-indir',T('indir'));
  var kayB=dugme('btn btn-cizgi btn-kucuk ed-sonuc-kaydet',T('kutuphane_kaydet'));
  var yayB=dugme('btn btn-ana btn-kucuk ed-sonuc-yayinla',T('yayinla'),{'aria-controls':'ed-yy-kart','aria-expanded':'false'});
  sira.appendChild(indirB);sira.appendChild(kayB);sira.appendChild(yayB);kutu.appendChild(sira);
  kutu.appendChild(el('p','ed-sonuc-kanal',kanalMetin(dil)));
  var uy=el('p','ed-sonuc-uyari','');uy.hidden=true;kutu.appendChild(uy);
  var not=el('p','ed-sonuc-not','',{role:'status'});kutu.appendChild(not);
  var host=el('div','ed-yy-kart',null,{id:'ed-yy-kart'});kutu.appendChild(host);
  o.kap.appendChild(kutu);
  function boyutUyari(){var m=T('yayin_boyut',{mb:mbYaz(s.blob.size,dil)});uy.textContent=m;uy.hidden=false;return m}
  if(yayinDenetle(s.blob)==='boyut')boyutUyari();
  function yaz(m,tur){if(s.birakildi)return;not.textContent=m;a.bildir(m,tur)}
  indirB.addEventListener('click',function(){
    if(!s.blob)return;
    D.indir(s.blob,s.ad,d,o.URLs);
    a.bildir(D.metin(dil,'bitti',{ad:s.ad}),'ok');
  });
  kayB.addEventListener('click',function(){
    if(!s.blob||s.kayitId||a.bosMu(kayB))return;
    var h=typeof o.hak==='function'?o.hak():null;
    if(h&&h.kutuphane&&h.kutuphane.acik===false){yaz(T('kutuphane_kapali'),'uyari');return}
    if(!V||typeof V.yukle!=='function'){yaz(T('genel'),'hata');return}
    var bitir=a.mesgul(kayB,T('kutuphane_suruyor'));
    var y0;
    try{y0=V.yukle(kayitDosya(s.blob,s.uzanti),{ad:s.ad},null)}catch(_){y0=Promise.resolve({ok:false,hata:{_s:0,error:'network'}})}
    Promise.resolve(y0).then(function(y){
      bitir();if(s.birakildi)return;
      /* kayıt tek sefer: düğme görünür "Kütüphanede" etiketiyle kalıcı devre dışı (durum metni ayrıca söyler) */
      if(y&&y.ok){s.kayitId=y.id||1;kayB.textContent=T('kutuphane_kayitli');kayB.setAttribute('aria-disabled','true');yaz(T('kutuphane_ok'),'ok');return}
      var hj=y&&y.hata?y.hata:{},k=kutuphaneSonuc(hj,dil,V);
      if(k.tur==='genel'){a.genelHata(hj);return}
      yaz(k.metin,'hata');
    },function(){bitir();yaz(T('kutuphane_ag'),'hata')});
  });
  yayB.addEventListener('click',function(){
    if(!s.blob)return;
    /* kart açıksa yeniden kurma: süren otomatik yayın (medya yükleme + kanal işi) iptal edilemez, ikinci kart çift iş doğurur */
    if(kartAcik()){kartOdak();return}
    s.yayin=null;
    var Y=typeof o.Y==='function'?o.Y():null;
    if(!Y||typeof Y.ac!=='function'){yaz(T('yayin_yok'),'hata');return}
    /* 25 MB üstü: kart yine açılır (hızlı paylaş her boyutta); uyarı yalnız bilgi, otomatik yayın sınırını kart denetler */
    if(yayinDenetle(s.blob)==='boyut')a.bildir(boyutUyari(),'uyari');
    s.yayin=Y.ac({blob:s.blob,mime:videoMime(s.blob,s.uzanti),sureSn:s.sure,caption:'',baslik:o.baslik||'',aiEtiketi:false,aiUretim:false,kok:host});
    yayB.setAttribute('aria-expanded',s.yayin?'true':'false');
    if(!s.yayin)yaz(T('yayin_yok'),'hata');
  });
  function kartAcik(){var k=s.yayin&&s.yayin.kok;return !!k&&k.isConnected!==false}
  function kartOdak(){
    var k=s.yayin.kok,h=typeof k.querySelector==='function'?k.querySelector('.kr-yy-baslik'):null,t=h||k;
    if(typeof t.focus==='function')t.focus();
  }
  function birak(){
    if(s.birakildi)return;s.birakildi=true;
    if(s.yayin){try{s.yayin.kapat()}catch(_){}s.yayin=null}
    if(kutu.parentNode)kutu.parentNode.removeChild(kutu);
    s.blob=null;
  }
  return {birak:birak,odak:indirB,durum:s};
}

function basla(a){
  if(!kok||!kok.document||!a)return;
  var d=kok.document,DIL=a.dil==='en'?'en':'tr';
  var kokEl=d.getElementById('ed-kok'),kapali=d.getElementById('ed-kapali'),kilitEl=d.getElementById('ed-kilit');
  if(!kokEl)return;
  function T(k,p){return metin(DIL,k,p)}
  function kapaliGoster(){if(kapali)kapali.hidden=false;kokEl.hidden=true}
  function kilitGoster(){if(!kilitEl){kapaliGoster();return}kilitEl.hidden=false;if(kapali)kapali.hidden=true;kokEl.hidden=true}
  function proMu(j){return !!j&&j._s===403&&j.error==='plan_required'}
  var kararVerildi=false,hataEl=null;
  function karar(k){
    if(kararVerildi)return;
    if(k==='kapali'||k==='kilit'||k==='acik'||k==='ornek'){
      kararVerildi=true;d.removeEventListener('smc:editor',gecDinle);
      if(hataEl&&hataEl.parentNode)hataEl.parentNode.removeChild(hataEl);hataEl=null;
      if(k==='kapali')kapaliGoster();else if(k==='kilit')kilitGoster();else uygulama(k==='ornek');
      return;
    }
    hataGoster();
  }
  /* Bayrak okunamadı: kalıcı durum + Yeniden dene (o an hak-cip yanıtı geldiyse onu uygular, yoksa sayfayı yeniler — /gen/quota'yı
     hak-cip tek kez ister). Bu arada gelen 'smc:editor' olayı kararı kendiliğinden uygular. İstek atılmaz. */
  function hataGoster(){
    if(hataEl)return;
    hataEl=d.createElement('div');hataEl.className='sheet ed-kapali';hataEl.setAttribute('role','alert');
    var p=d.createElement('p');p.textContent=T('bayrak_hata');hataEl.appendChild(p);
    var sira=d.createElement('div');sira.className='alt-sira';
    var b=d.createElement('button');b.type='button';b.className='btn btn-cizgi';b.textContent=T('yeniden_dene');
    b.addEventListener('click',function(){
      var k=bayrakKarar(kok.smcHak,false);
      if(k==='acik'||k==='kapali'||k==='kilit'){karar(k);return}
      try{kok.location.reload()}catch(_){}
    });
    sira.appendChild(b);hataEl.appendChild(sira);kokEl.appendChild(hataEl);
    d.addEventListener('smc:editor',gecDinle);
  }
  function gecDinle(ev){var k=bayrakKarar({editor:ev&&ev.detail},false);if(k==='acik'||k==='kapali'||k==='kilit')karar(k)}
  var k0=bayrakKarar(kok.smcHak,!!a.ORNEK);
  if(k0!=='bekle'){karar(k0);return}
  var bitti=false,zm=0;
  function dinle(ev){
    if(bitti)return;bitti=true;clearTimeout(zm);d.removeEventListener('smc:editor',dinle);
    var k=bayrakKarar({editor:ev&&ev.detail},false);karar(k==='bekle'?'hata':k);
  }
  d.addEventListener('smc:editor',dinle);
  zm=setTimeout(function(){if(bitti)return;bitti=true;d.removeEventListener('smc:editor',dinle);
    var k=bayrakKarar(kok.smcHak,false);karar(k==='bekle'?'hata':k)},BEKLE_MS);

  /* ---------------- uygulama (bayrak açık ya da ÖRNEK) ---------------- */
  function uygulama(ORNEK){
    var C=kok.smcEditorCizelge,O=kok.smcEditorOynat,V=kok.smcVarlik;
    if(!C||!O||!V){a.bildir(T('genel'),'hata');return}
    var SB=C.SABIT,TF=null;
    try{TF=new Intl.DateTimeFormat(DIL==='en'?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short'})}catch(_){TF=null}
    var HVC=false;
    try{var tv=d.createElement('video');HVC=typeof tv.canPlayType==='function'&&tv.canPlayType(HEVC_TIP)!==''}catch(_){HVC=false}
    var S={liste:[],proje:null,sec:-1,kaydedildi:false},P=null,E2=null,U={},surukle=-1,cikisDinle=false;
    /* E3/E4: AI paneli (yalnız bayrak açıkken), panelin yerel yazımı sürerken guncelle çağrılmaz (aiYaziyor), adım birleştirme
       (aiSon: aynı sürekli değişiklik — kırpma, metin yazma, E2 kaydırıcı — 1,5 sn içinde tek geri al adımı), imzalı URL önbelleği */
    var AI=null,aiYaziyor=false,aiKalsin,aiSon={a:null,t:0},aiUrl=new Map();
    /* aiNesil: proje değişince artar; eski projeden geç dönen imza sözleri (V.imza / imzaYenile) yeni projenin önbelleğine yazmaz.
       aiKrediEl: AI paneli altındaki bakiye satırı (krediYenile), aiKrediSira: yalnız en son bakiye okuması yazar */
    var aiNesil=0,aiIsit={},aiKrediEl=null,aiKrediSira=0;
    var aiIstek=aiIstekKur({fetch:aiFetch(kok),api:apiTaban(d),jeton:function(){return jetonOku(kok)},istek:a.istek,
      setTimeout:function(f,ms){return kok.setTimeout(f,ms)},clearTimeout:function(z){kok.clearTimeout(z)},
      AbortController:typeof kok.AbortController==='function'?kok.AbortController:null});
    var disaB=d.getElementById('ed-disa'),DS=null,SON=null;

    /* ---- küçük DOM yardımcıları ---- */
    function el(tag,cls,txt,ozn){
      var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
      if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
      return x;
    }
    function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
    function temizle(x){while(x&&x.firstChild)x.removeChild(x.firstChild)}
    var IKON={gorsel:['M3 5h18v14H3z','M8.5 10a1.5 1.5 0 1 0 0-.01','M21 15l-5-5L5 19'],video:['M3 6h13v12H3z','M16 10l5-3v10l-5-3']};
    function ikon(ad){
      var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');
      s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');s.setAttribute('class','ed-ikon');
      (IKON[ad]||IKON.video).forEach(function(p){var y=d.createElementNS(NS,'path');y.setAttribute('d',p);s.appendChild(y)});
      return s;
    }
    function duyur(m){if(typeof kok.ckDuyur==='function')kok.ckDuyur(m)}
    function genelMi(j){var s=j&&j._s;return !s||s===401||(s===403&&j.error!=='varlik')}
    function hataBildir(j){if(proMu(j)){kilitGoster();return}if(genelMi(j))a.genelHata(j);else a.bildir(hataMetin(j,DIL),'hata')}
    function urlYaz(id){try{kok.history.replaceState(null,'',kok.location.pathname+(id?'?proje='+id:'')+kok.location.hash)}catch(_){}}
    function tarihYaz(s){var t=tarihCoz(s);if(!t||!TF)return '';try{return TF.format(t)}catch(_){return ''}}
    function kl(){return S.proje?S.proje.json.klipler:[]}
    function mt(){var m=S.proje?S.proje.json.metinler:null;return Array.isArray(m)?m:[]}

    /* ---- kaydedilmemiş değişiklik ---- */
    function kirliMi(){var p=S.proje;return !!p&&(C.serilestir(p.json)!==p.kayitli||p.ad!==p.kayitliAd)}
    function cikisUyari(ev){ev.preventDefault();ev.returnValue='';return ''}
    function kirliKur(){
      var k=kirliMi();
      if(k&&!cikisDinle){kok.addEventListener('beforeunload',cikisUyari);cikisDinle=true}
      else if(!k&&cikisDinle){kok.removeEventListener('beforeunload',cikisUyari);cikisDinle=false}
      if(U.kayitDurum)U.kayitDurum.textContent=k?T('kaydedilmedi'):(S.kaydedildi?T('kaydedildi'):'');
    }

    /* ---- ÖRNEK veri (istek yok, medya yok) ---- */
    function ornekProje(){return {id:1,ad:T('ornek_ad'),surum:1,created_at:'2026-12-21 09:00:00',updated_at:'2026-12-21 09:00:00',
      json:{surum:1,oran:'9:16',klipler:[{kaynak:'varlik:1',tur:'video',bas:0,bit:4,sure:6},{kaynak:'varlik:2',tur:'video',bas:1,bit:5,sure:5},
        {kaynak:'varlik:3',tur:'gorsel',bas:0,bit:3}]}}}

    /* ================= proje listesi ================= */
    function oynaticiKapat(){if(P){P.yokEt();P=null}if(E2){E2.yokEt();E2=null}if(AI){AI.yokEt();AI=null}aiUrl.clear();aiIsit={};aiNesil++;aiKrediEl=null;aiKrediSira++;aiSon={a:null,t:0}}
    function listeGoster(odak){
      disaIptal();sonBirak();oynaticiKapat();S.proje=null;S.sec=-1;U={};kirliKur();urlYaz(0);disaDurum();
      temizle(kokEl);
      var bol=el('section','ed-liste',null,{'aria-labelledby':'ed-liste-b'});
      var bas=el('div','ed-liste-bas');
      bas.appendChild(el('h2','ed-liste-b',T('projeler'),{id:'ed-liste-b',tabindex:'-1'}));
      var yeniB=dugme('btn btn-ana',T('yeni'),{id:'ed-yeni'});bas.appendChild(yeniB);
      var durum=el('p','ince ed-durum',T('yukleniyor'),{role:'status'});
      var ul=el('ul','ed-projeler');
      bol.appendChild(bas);bol.appendChild(durum);bol.appendChild(ul);kokEl.appendChild(bol);
      yeniB.addEventListener('click',function(){yeniProje(yeniB)});
      if(odak){var hb=d.getElementById('ed-liste-b');if(hb)hb.focus()}
      function ciz(){
        temizle(ul);
        durum.textContent=S.liste.length?'':T('bos');
        S.liste.forEach(function(p){
          var ad=typeof p.ad==='string'&&p.ad?p.ad:T('adsiz'),li=el('li','ed-proje-satir');
          var m=el('div','ed-proje-metin');m.appendChild(el('span','ed-proje-ad',ad));
          var tr=tarihYaz(p.updated_at);if(tr)m.appendChild(el('span','ince ed-proje-t',T('guncellendi',{t:tr})));
          var e=el('div','ed-proje-eylem');
          var acB=dugme('btn btn-cizgi btn-kucuk',T('ac'),{'aria-label':T('ac')+': '+ad});
          var silB=dugme('btn btn-metin btn-kucuk',T('sil'),{'aria-label':T('sil')+': '+ad});
          acB.addEventListener('click',function(){projeAc(p.id,acB)});
          silB.addEventListener('click',function(){silSor(p,silB)});
          e.appendChild(acB);e.appendChild(silB);li.appendChild(m);li.appendChild(e);ul.appendChild(li);
        });
      }
      U.listeCiz=ciz;
      if(ORNEK){S.liste=[ornekProje()];ciz();return}
      a.istek('/app/editor','GET').then(function(j){
        if(U.listeCiz!==ciz)return;
        if(j._s===200&&Array.isArray(j.projeler)){S.liste=j.projeler;ciz();return}
        durum.textContent='';
        if(j._s===404){kapaliGoster();return}
        if(proMu(j)){kilitGoster();return}
        hataBildir(j);
      });
    }
    function yeniProje(b){
      if(a.bosMu(b))return;
      if(ORNEK){projeKur(ornekProje());return}
      var bitir=a.mesgul(b,T('yukleniyor'));
      a.istek('/app/editor','POST',{ad:T('adsiz'),json:C.yeniProje('9:16')}).then(function(j){
        bitir();
        if(j._s===200&&j.proje&&j.proje.id){projeAc(j.proje.id,null);return}
        if(j._s===404){kapaliGoster();return}
        if(proMu(j)){kilitGoster();return}
        hataBildir(j);
      });
    }
    var silDlg=d.getElementById('dlg-ed-sil'),silMetin=d.getElementById('ed-sil-metin'),silEvet=d.getElementById('ed-sil-evet'),silHedef=null;
    function silSor(p,b){
      if(!silDlg)return;
      silHedef=p;if(silMetin)silMetin.textContent=T('sil_metin',{ad:typeof p.ad==='string'&&p.ad?p.ad:T('adsiz')});
      a.dlgAc(silDlg,b);
    }
    if(silEvet)silEvet.addEventListener('click',function(){
      var p=silHedef;if(!p||a.bosMu(silEvet))return;
      if(ORNEK){silDlg.close();a.bildir(T('ornek'),'bilgi');return}
      var bitir=a.mesgul(silEvet,T('yukleniyor'));
      a.istek('/app/editor/'+p.id+'/sil','POST').then(function(j){
        bitir();silHedef=null;
        if(j._s===200||j._s===404){
          silDlg.close();S.liste=S.liste.filter(function(x){return x.id!==p.id});if(U.listeCiz)U.listeCiz();
          var ss=silSonuc(j,DIL);a.bildir(ss.metin,ss.tur);duyur(ss.metin);return;
        }
        silDlg.close();hataBildir(j);
      });
    });

    /* ================= proje açma ================= */
    function projeAc(id,b,onayli){
      // açık projede kaydedilmemiş değişiklik varken (ör. 409 Yeniden yükle) yerel düzenlemeler onaysız silinmez
      if(!onayli&&S.proje&&kirliMi()&&terkDlg){terkSor('yeniden',b,function(){projeAc(id,b,true)});return}
      if(ORNEK){projeKur(ornekProje());return}
      if(b&&a.bosMu(b))return;
      var bitir=b?a.mesgul(b,T('yukleniyor')):function(){};
      a.istek('/app/editor/'+id,'GET').then(function(j){
        bitir();
        if(j._s===200&&j.proje&&j.proje.id){projeKur(j.proje);return}
        if(j._s===404){a.bildir(T('proje_yok'),'uyari');listeGoster();return}
        hataBildir(j);
        if(!S.proje&&!U.listeCiz)listeGoster();
      });
    }
    function projeKur(p){
      disaIptal();sonBirak();oynaticiKapat();
      var js=projeJson(C,p.json),ad=typeof p.ad==='string'?p.ad:'';
      S.proje={id:p.id,ad:ad,kayitliAd:ad,surum:p.surum,created_at:p.created_at,updated_at:p.updated_at,json:js,kayitli:C.serilestir(js)};
      S.sec=js.klipler.length?0:-1;S.kaydedildi=false;
      urlYaz(ORNEK?0:p.id);
      projeGoster();
    }

    /* ================= proje görünümü ================= */
    function seg(id,baslik,secenekler,deger,degis){
      var k=el('div','ed-grup');
      k.appendChild(el('span','ed-etiket',baslik,{id:id+'-b'}));
      var g=el('div','ck-seg ed-seg',null,{role:'radiogroup','aria-labelledby':id+'-b',id:id});
      secenekler.forEach(function(s){
        var b=dugme('',s[1],{role:'radio','aria-checked':s[0]===deger?'true':'false','data-deger':s[0]});
        b.tabIndex=s[0]===deger?0:-1;g.appendChild(b);
      });
      g.addEventListener('ck-secim',function(ev){var v=ev&&ev.detail&&ev.detail.deger;if(v)degis(v)});
      if(!(kok.ck&&typeof kok.ck.baslat==='function'))g.addEventListener('click',function(ev){
        var b=ev.target&&ev.target.closest?ev.target.closest('[role="radio"]'):null;if(!b)return;
        Array.prototype.forEach.call(g.querySelectorAll('[role="radio"]'),function(x){x.setAttribute('aria-checked',x===b?'true':'false');x.tabIndex=x===b?0:-1});
        degis(b.getAttribute('data-deger'));
      });
      k.appendChild(g);return k;
    }
    function projeGoster(){
      var p=S.proje,js=p.json;temizle(kokEl);U={};
      var bol=el('section','ed-proje',null,{'aria-labelledby':'ed-proje-b'});
      bol.appendChild(el('h2','sr',p.ad||T('adsiz'),{id:'ed-proje-b',tabindex:'-1'}));
      // üst sıra: geri, ad, kaydet
      var ust=el('div','ed-ust');
      var geri=dugme('btn btn-metin ed-geri',T('geri'));
      var adK=el('div','alan-k ed-ad');
      adK.appendChild(el('label','etiket',T('ad'),{'for':'ed-ad'}));
      var adI=el('input','kutu',null,{id:'ed-ad',type:'text',maxlength:String(SB.AD_MAX),autocomplete:'off'});adI.value=p.ad;
      adK.appendChild(adI);
      var kayitK=el('div','ed-kayit');
      var kaydetB=dugme('btn btn-ana',T('kaydet'),{id:'ed-kaydet'});
      U.kayitDurum=el('span','ince ed-kayit-durum',null,{role:'status'});
      kayitK.appendChild(kaydetB);kayitK.appendChild(U.kayitDurum);
      ust.appendChild(geri);ust.appendChild(adK);ust.appendChild(kayitK);bol.appendChild(ust);
      // 409 bandı
      var cak=el('div','ed-cakisma',null,{role:'alert',id:'ed-cakisma'});cak.hidden=true;
      cak.appendChild(el('p','ed-cakisma-b',T('cakisma')));
      cak.appendChild(el('p',null,T('cakisma_aciklama')));
      var yenidenB=dugme('btn btn-cizgi btn-kucuk',T('yeniden'));cak.appendChild(yenidenB);
      bol.appendChild(cak);U.cakisma=cak;
      // dışa aktarma paneli (#ed-disa ile açılır)
      var dp=el('div','ed-disa-panel',null,{role:'group','aria-labelledby':'ed-disa-b'});dp.hidden=true;
      dp.appendChild(el('h2','ed-h2',disaMetin('baslik'),{id:'ed-disa-b'}));
      var dpDurum=el('p','ed-disa-durum','',{id:'ed-disa-durum'});
      var dpP=el('progress','ck-ilerleme ed-disa-ilerleme',null,{max:'100',role:'progressbar','aria-label':disaMetin('ilerleme_etiket'),
        'aria-describedby':'ed-disa-durum'});dpP.value=0;
      var dpU=el('ul','ed-disa-uyari');
      var dpIptal=dugme('btn btn-cizgi btn-kucuk ed-disa-iptal',disaMetin('iptal'));
      dp.appendChild(dpDurum);dp.appendChild(dpP);dp.appendChild(dpU);dp.appendChild(dpIptal);bol.appendChild(dp);
      U.disa=dp;U.disaDurum=dpDurum;U.disaP=dpP;U.disaUyari=dpU;U.disaIptal=dpIptal;
      // E3/E4 AI paneli: yalnız bayrak açıkken (ÖRNEK'te ve bayrak kapalıyken yok → DOM E2 ile aynı)
      if(!ORNEK&&kok.smcEditorAIPanel&&typeof kok.smcEditorAIPanel.kur==='function'){
        var aiK=el('div','ed-ai');bol.appendChild(aiK);
        AI=aiKur(aiK,p);
        if(!AI)bol.removeChild(aiK);
        else{aiKrediEl=el('p','ince eap-kredi ed-ai-kredi');aiKrediEl.hidden=true;aiK.appendChild(aiKrediEl);aiKrediIlk()}
      }
      // önizleme + ayarlar
      var duzen=el('div','ed-duzen');
      var on=el('div','ed-onizleme',null,{role:'group','aria-label':T('onizleme')});
      var tk=el('div','ed-tuval-k');
      var tuval=el('canvas','ed-tuval',null,{role:'img','aria-label':O.metin(DIL,'tuval')});
      var tNot=el('p','ed-tuval-not',null,{role:'status'});tNot.hidden=true;
      var medya=el('div','ed-medya',null,{'aria-hidden':'true'});
      tk.appendChild(tuval);tk.appendChild(tNot);on.appendChild(tk);on.appendChild(medya);
      var oy=el('div','ed-oynat-sira');
      var oynatB=dugme('btn btn-cizgi btn-kucuk ed-oynat',T('oynat'),{'aria-pressed':'false'});
      var zaman=el('span','ed-zaman','');
      var kI=el('input','ed-konum',null,{id:'ed-konum',type:'range',min:'0',max:'0',step:'0.1'});kI.value='0';
      oy.appendChild(oynatB);oy.appendChild(zaman);
      oy.appendChild(el('label','sr',T('konum'),{'for':'ed-konum'}));oy.appendChild(kI);
      on.appendChild(oy);
      var ayar=el('div','ed-ayar');
      ayar.appendChild(seg('ed-oran',T('oran'),SB.ORAN.map(function(o){return [o,o]}),js.oran,function(v){
        if(SB.ORAN.indexOf(v)<0||v===S.proje.json.oran)return;jsonKur({oran:v});degisti(false)}));
      ayar.appendChild(seg('ed-kip',T('kip'),[['kapla',T('kapla')],['sigdir',T('sigdir')]],kipAl(js),function(v){
        if(v!=='kapla'&&v!=='sigdir'||v===kipAl(S.proje.json))return;jsonKur({kip:v});degisti(false)}));
      var ekle=el('div','ed-ekle');
      var kutB=dugme('btn btn-cizgi',T('kutuphane'),{id:'ed-kutuphane'});
      var pcB=dugme('btn btn-cizgi',T('bilgisayar'),{id:'ed-bilgisayar'});
      var dosyaI=el('input','ck-gizli',null,{type:'file',multiple:'',tabindex:'-1','aria-label':T('dosya_sec'),
        accept:'video/mp4,video/quicktime,video/webm,.mov,image/png,image/jpeg,image/webp'});
      ekle.appendChild(kutB);ekle.appendChild(pcB);ekle.appendChild(dosyaI);
      var yk=el('div','ed-yukleme');yk.hidden=true;
      var ykM=el('span','ince ed-yukleme-m','',{id:'ed-yukleme-m'});
      var ykP=el('progress','ck-ilerleme',null,{max:'1','aria-labelledby':'ed-yukleme-m'});
      yk.appendChild(ykM);yk.appendChild(ykP);
      ayar.appendChild(ekle);ayar.appendChild(yk);
      duzen.appendChild(on);duzen.appendChild(ayar);bol.appendChild(duzen);
      // çizelge
      var cb=el('section','ed-cizelge-k',null,{'aria-labelledby':'ed-cizelge-b'});
      cb.appendChild(el('h2','ed-h2',T('cizelge'),{id:'ed-cizelge-b'}));
      cb.appendChild(el('p','ince ed-ipucu',T('cizelge_ipucu'),{id:'ed-cizelge-ipucu'}));
      var ol=el('ol','ed-cizelge',null,{id:'ed-cizelge','aria-describedby':'ed-cizelge-ipucu'});
      var bosP=el('p','ince ed-bos',T('bos_cizelge'));
      cb.appendChild(ol);cb.appendChild(bosP);bol.appendChild(cb);
      // seçili klip
      var sk=el('section','ed-secili',null,{'aria-labelledby':'ed-secili-b'});
      sk.appendChild(el('h2','ed-h2',T('secili'),{id:'ed-secili-b'}));
      var skIc=el('div','ed-secili-ic');sk.appendChild(skIc);bol.appendChild(sk);
      // metin katmanı
      var mk=el('section','ed-metinler',null,{'aria-labelledby':'ed-metinler-b'});
      var mkBas=el('div','ed-metinler-bas');
      mkBas.appendChild(el('h2','ed-h2',T('metinler'),{id:'ed-metinler-b'}));
      var mEkleB=dugme('btn btn-cizgi btn-kucuk',T('metin_ekle'),{id:'ed-metin-ekle','aria-describedby':'ed-metin-ipucu'});
      mkBas.appendChild(mEkleB);mk.appendChild(mkBas);
      mk.appendChild(el('p','ince ed-ipucu',T('metin_ipucu'),{id:'ed-metin-ipucu'}));
      var mUl=el('ul','ed-metin-liste');var mBos=el('p','ince ed-bos',T('metin_bos'));
      mk.appendChild(mUl);mk.appendChild(mBos);bol.appendChild(mk);
      // E2 ses ve görünüm (editor-ses.js; yoksa bölüm yok)
      var e2El=e2Kur(p);
      if(e2El)bol.appendChild(e2El);
      kokEl.appendChild(bol);
      if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(ayar);
      U.ol=ol;U.bos=bosP;U.secili=skIc;U.zaman=zaman;U.konum=kI;U.oynat=oynatB;U.tNot=tNot;U.yk=yk;U.ykM=ykM;U.ykP=ykP;U.kutB=kutB;U.ad=adI;
      U.metinUl=mUl;U.metinBos=mBos;U.metinEkle=mEkleB;

      // olaylar
      geri.addEventListener('click',function(){if(kirliMi()&&terkDlg){terkSor('cik',geri,function(){listeGoster(true)});return}listeGoster(true)});
      adI.addEventListener('input',function(){if(S.proje===p){p.ad=adI.value;kirliKur()}});
      kaydetB.addEventListener('click',function(){kaydet(kaydetB)});
      yenidenB.addEventListener('click',function(){if(ORNEK){projeKur(ornekProje());return}projeAc(p.id,yenidenB)});
      oynatB.addEventListener('click',function(){if(!P)return;if(P.oynuyorMu())P.durdur();else P.oynat()});
      kI.addEventListener('input',function(){if(P)P.git(Number(kI.value))});
      kutB.addEventListener('click',function(){secAc(kutB)});
      mEkleB.addEventListener('click',metinEkleTik);
      dpIptal.addEventListener('click',function(){if(DS){dpIptal.disabled=true;DS.ac.abort()}});
      pcB.addEventListener('click',function(){
        if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
        if(kl().length>=SB.KLIP_MAX){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
        dosyaI.click();
      });
      dosyaI.addEventListener('change',function(){var f=Array.prototype.slice.call(dosyaI.files||[]);dosyaI.value='';dosyalarEkle(f)});

      P=O.olustur({belge:d,C:C,tuval:tuval,kap:medya,olay:oynatOlay,
        url:function(kaynak,tur){if(ORNEK)return null;var id=C.varlikId(kaynak);if(!id)return null;
          return tur==='gorsel'?V.blobUrl(id,false):V.imza(id).then(function(r){var u=r&&r.url;if(u)aiUrl.set(kaynak,u);return u})},
        yenile:aiYenile,
        birak:function(kaynak){var id=C.varlikId(kaynak);if(id&&typeof V.tamBirak==='function')V.tamBirak(id)}});
      degisti(false);
      var h=d.getElementById('ed-proje-b');if(h&&h.focus)h.focus();
    }
    function oynatOlay(ad,v){
      if(!U.zaman)return;
      if(ad==='zaman'){zamanCiz(v);return}
      if(ad==='durum'){var o=!!(v&&v.oynuyor);U.oynat.textContent=o?T('durdur'):T('oynat');U.oynat.setAttribute('aria-pressed',o?'true':'false');return}
      if(ad==='bekle'){if(v){U.tNot.textContent=O.metin(DIL,'hazirlaniyor');U.tNot.hidden=false}else if(!U.tNot.dataset.hata)U.tNot.hidden=true;return}
      if(ad==='hata'){U.tNot.textContent=O.metin(DIL,v&&v.kod==='oynatilamaz'?'oynatilamaz':'yuklenemedi');U.tNot.dataset.hata='1';U.tNot.hidden=false}
    }
    function zamanCiz(t){
      var top=C.toplamSure(kl()),x=typeof t==='number'?t:(P?P.t():0);
      U.zaman.textContent=C.sureBicim(x)+' / '+C.sureBicim(top);
      U.konum.max=String(top);U.konum.value=String(x);U.konum.setAttribute('aria-valuetext',C.sureBicim(x));
      U.konum.disabled=!kl().length;U.oynat.disabled=!kl().length;
    }
    function jsonKur(ek,anahtar){aiAdim(anahtar);S.proje.json=kopya(S.proje.json,ek)}

    /* ---- E2 kurulumu (geri al / geçmiş E2 üst alanlarını değiştirirse yeniden kurulur: E2 paneli json'dan bir kez çizilir) ---- */
    function e2Kur(p){
      var ES=kok.smcEditorSes;if(!(ES&&typeof ES.kur==='function'))return null;
      E2=ES.kur({belge:d,dil:DIL,projeId:p.id,ornek:!!ORNEK,V:V,C:C,bildir:a.bildir,
        al:function(){return S.proje.json},kur:function(ek){jsonKur(ek,'e2:'+Object.keys(ek||{}).join(','))},
        degisti:function(k){if(S.proje===p)degisti(false,k)}});
      U.e2El=E2.panel();return U.e2El;
    }
    function e2Yenile(p){
      var eski=U.e2El,ust=eski&&eski.parentNode;if(!E2||!ust)return;
      E2.yokEt();E2=null;var yeni=e2Kur(p);
      if(yeni)ust.replaceChild(yeni,eski);else ust.removeChild(eski);
    }
    function e2Imza(j){try{return JSON.stringify(E2_ALAN.map(function(k){return j&&j[k]}))}catch(_){return ''}}

    /* ---- E3/E4 AI paneli bağlantısı ---- */
    /* elle değişiklikten ÖNCE geri al adımı; aynı sürekli değişiklik (anahtar) 1,5 sn içinde tek adım sayılır */
    function aiAdim(anahtar){
      if(!AI||aiYaziyor||!S.proje)return;
      var t=Date.now();
      if(anahtar&&anahtar===aiSon.a&&t-aiSon.t<1500){aiSon.t=t;return}
      AI.adim(S.proje.json);aiSon={a:anahtar||null,t:t};
    }
    /* panelin YEREL yazımı (PUT yok; kayıt Kaydet'te). Başka proje açıldıysa 409 gibi reddedilir. */
    function aiYaz(p,yeni,sec){
      if(S.proje!==p||!yeni||typeof yeni!=='object')return {_s:409};
      var neden=sec&&sec.neden,eski=p.json;
      if(neden==='ai_kurgu'||neden==='ai_revize')yeni=e2Koru(eski,yeni);
      if(!Array.isArray(yeni.klipler))yeni=projeJson(C,yeni);
      aiYaziyor=true;
      try{
        p.json=yeni;aiSon={a:null,t:0};
        if(neden!=='elle'&&E2&&e2Imza(eski)!==e2Imza(yeni))e2Yenile(p);
        degisti(false,neden==='elle'?aiKalsin:undefined);
      }finally{aiYaziyor=false}
    }
    function aiKlipler(){
      var gor={},out=[];
      kl().forEach(function(x){
        var k=x&&x.kaynak;if(typeof k!=='string'||gor[k])return;gor[k]=1;
        var tur=x.tur==='gorsel'?'gorsel':'video',b={kaynak:k,tur:tur,url:tur==='video'?(aiUrl.get(k)||null):null};
        if(typeof x.sure==='number'&&x.sure>0)b.sure=x.sure;
        out.push(b);
      });
      return out;
    }
    function aiYenile(k){
      var id=C.varlikId(k),n=aiNesil;if(!id)return Promise.resolve(null);
      return V.imzaYenile(id).then(function(r){var u=r&&r.url||null;if(u&&n===aiNesil)aiUrl.set(k,u);return u});
    }
    /* sinyal analizi eşzamanlı klipBilgileri ister: video kaynaklarının imzalı URL'si önceden alınır (V.imza önbellekli).
       Isıtma kaydı (aiIsit) ve önbellek proje değişince sıfırlanır (oynaticiKapat); geç dönen eski nesil söz hiçbir şey yazmaz. */
    function aiUrlIsit(){
      if(!AI||ORNEK)return;
      kl().forEach(function(x){
        var k=x&&x.kaynak;if(x.tur==='gorsel'||typeof k!=='string'||aiUrl.has(k)||aiIsit[k])return;
        var id=C.varlikId(k);if(!id)return;
        var n=aiNesil,is=aiIsit;is[k]=1;
        V.imza(id).then(function(r){delete is[k];var u=r&&r.url;if(u&&n===aiNesil)aiUrl.set(k,u)},function(){delete is[k]});
      });
    }
    /* krediYenile: {dusen, bakiye} (AI yanıtı) → bakiye doğrudan; null (eski / iptal / 402) → /gen/quota yeniden okunur. Bakiye satırı
       yalnız sayı bilinince görünür; yalnız en son okuma ve yalnız aynı projede yazar. */
    function aiKrediYaz(n){
      if(!aiKrediEl)return;
      if(typeof n!=='number'||!isFinite(n)||n<0){aiKrediEl.hidden=true;aiKrediEl.textContent='';return}
      aiKrediEl.textContent=T('ai_kredi',{n:String(Math.floor(n))});aiKrediEl.hidden=false;
    }
    function aiKrediYenile(k){
      if(ORNEK)return;
      var sira=++aiKrediSira;
      if(k&&typeof k==='object'&&typeof k.bakiye==='number'){aiKrediYaz(k.bakiye);return}
      var an=anonOku(kok);if(!an)return;
      a.istek('/gen/quota','POST',{anon:an}).then(function(r){if(sira!==aiKrediSira||!AI)return;var n=krediKalan(r);if(n!==null)aiKrediYaz(n)});
    }
    function aiKrediIlk(){var H=kok.smcHak;aiKrediYaz(H&&H.hazir?krediKalan(H.son):null)}
    function aiKur(kap,p){
      return kok.smcEditorAIPanel.kur(kap,{dil:DIL,istek:oturumSar(aiIstek,a.genelHata),krediYenile:aiKrediYenile,
        projeAl:function(){var q=S.proje;return q?{id:q.id,surum:q.surum,json:q.json}:{id:null,surum:null,json:{}}},
        projeYaz:function(yeni,sec){return aiYaz(p,yeni,sec)},
        kayitliSurumAl:function(){return S.proje?S.proje.surum:null},
        klipBilgileri:aiKlipler,yenile:aiYenile,duyur:duyur});
    }
    /* metin düzenlenirken liste yeniden çizilmez (odak kalsın): yalnız rozetler tazelenir */
    function metinRozetYenile(){
      if(!AI||!U.metinUl)return;
      var m=mt();
      Array.prototype.forEach.call(U.metinUl.querySelectorAll('.ed-metin-ust'),function(bas,i){
        var r=bas.querySelector('.eap-rozet,.eap-rozet-yok');if(r)bas.removeChild(r);
        if(m[i])bas.insertBefore(AI.rozet(m[i],'metin',i),bas.lastChild);
      });
    }
    /* Her değişiklikten sonra: çizelge + paneller + oynatıcı + kirli durum. kalsin: o an sürüklenen paneli yeniden kurma
       ('secili' kırpma, 'metin' metin düzenleme) */
    function degisti(odakla,kalsin){
      var js=S.proje.json;
      if(S.sec>=js.klipler.length)S.sec=js.klipler.length-1;
      if(U.tNot){delete U.tNot.dataset.hata;U.tNot.hidden=true}
      cizelgeCiz(odakla);if(kalsin!=='secili')seciliCiz();if(kalsin!=='metin')metinlerCiz();
      if(P)P.yukle(js.klipler,js.oran,kipAl(js),js.metinler,E2?E2.ek():null);
      zamanCiz();kirliKur();disaDurum();
      if(AI&&!aiYaziyor){aiKalsin=kalsin;try{AI.guncelle()}finally{aiKalsin=undefined}if(kalsin==='metin')metinRozetYenile()}
      aiUrlIsit();
    }

    /* ---- çizelge ---- */
    function cizelgeCiz(odakla){
      var ol=U.ol,k=kl();temizle(ol);U.bos.hidden=k.length>0;
      k.forEach(function(x,i){
        var li=el('li','ed-klip'+(i===S.sec?' ed-klip--secili':''));li.draggable=true;
        li.style.setProperty('--ed-g',String(Math.max(C.klipSure(x),SB.MIN_SURE)));
        var tur=x.tur==='gorsel'?'gorsel':'video',s=C.sureBicim(C.klipSure(x));
        var b=dugme('ed-klip-sec',null,{'aria-pressed':i===S.sec?'true':'false','aria-label':T('klip',{n:i+1,tur:T(tur),s:s})});
        b.appendChild(ikon(tur));b.appendChild(el('span','ed-klip-n',String(i+1)));b.appendChild(el('span','ed-klip-s',s));
        b.addEventListener('click',function(){secKur(i)});
        b.addEventListener('keydown',function(ev){
          var sol=ev.key==='ArrowLeft',sag=ev.key==='ArrowRight';
          if(ev.altKey&&(sol||sag)){ev.preventDefault();tasi(i,sol?i-1:i+1);return}
          if(ev.key==='Delete'||ev.key==='Backspace'){ev.preventDefault();klipSil(i);return}
          if(sol||sag||ev.key==='Home'||ev.key==='End'){
            var n=ev.key==='Home'?0:ev.key==='End'?k.length-1:(sol?i-1:i+1);
            if(n>=0&&n<k.length){ev.preventDefault();var bs=ol.querySelectorAll('.ed-klip-sec');if(bs[n])bs[n].focus()}
          }
        });
        li.addEventListener('dragstart',function(ev){surukle=i;li.classList.add('ed-klip--tasiniyor');
          try{ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',String(i))}catch(_){}});
        li.addEventListener('dragend',function(){surukle=-1;li.classList.remove('ed-klip--tasiniyor')});
        li.addEventListener('dragover',function(ev){if(surukle<0)return;ev.preventDefault();li.classList.add('ed-klip--hedef');
          try{ev.dataTransfer.dropEffect='move'}catch(_){}});
        li.addEventListener('dragleave',function(){li.classList.remove('ed-klip--hedef')});
        li.addEventListener('drop',function(ev){if(surukle<0)return;ev.preventDefault();var f=surukle;surukle=-1;tasi(f,i)});
        li.appendChild(b);
        if(AI){li.appendChild(AI.rozet(x,'klip',i));if(x.ai&&x.ai.gecis)li.appendChild(AI.rozet(x,'gecis',i))}
        ol.appendChild(li);
      });
      if(odakla){var bs=ol.querySelectorAll('.ed-klip-sec');if(S.sec>=0&&bs[S.sec])bs[S.sec].focus();else if(U.kutB)U.kutB.focus()}
    }
    function secKur(i){
      var k=kl();if(i<0||i>=k.length)return;S.sec=i;
      var bas=C.klipBaslangic(k,i),t=P?P.t():0;
      if(P&&(t<bas||t>=bas+C.klipSure(k[i])))P.git(bas);
      cizelgeCiz(true);seciliCiz();
    }
    function tasi(from,to){
      var k=kl(),y=C.tasi(k,from,to);if(y===k)return;
      jsonKur({klipler:y});S.sec=to;degisti(true);duyur(T('tasindi',{n:to+1}));
    }
    function klipSil(i){
      var k=kl(),y=C.sil(k,i);if(y===k)return;
      jsonKur({klipler:y});S.sec=y.length?Math.min(i,y.length-1):-1;degisti(true);duyur(T('silindi'));
    }
    function klipEkle(x){
      var k=kl(),y=C.ekle(k,x);
      if(y===k){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return false}
      jsonKur({klipler:y});S.sec=y.length-1;degisti(false);duyur(T('eklendi'));return true;
    }
    function bol(){
      var k=kl(),t=P?P.t():0,y=C.bol(k,t);
      if(y===k){a.bildir(T('bolunemez'),'uyari');return}
      var z=C.zamanKlip(k,t);jsonKur({klipler:y});S.sec=z?z.index+1:S.sec;degisti(true);duyur(T('bolundu'));
    }

    /* ---- seçili klip paneli (kırpma tutamakları + eylemler) ---- */
    function aralik(id,etiket,min,max,deger,degis){
      var k=el('div','ed-aralik');
      var lb=el('label','ed-etiket',etiket,{'for':id});
      var c=el('span','ed-aralik-d',C.sureBicim(deger),{'aria-hidden':'true'});
      var r=el('input','ed-aralik-i',null,{id:id,type:'range',min:String(min),max:String(max),step:'0.1'});
      r.value=String(deger);r.setAttribute('aria-valuetext',C.sureBicim(deger));
      r.addEventListener('input',function(){var v=degis(Number(r.value));r.value=String(v);r.setAttribute('aria-valuetext',C.sureBicim(v));c.textContent=C.sureBicim(v)});
      var bs=el('div','ed-aralik-bas');bs.appendChild(lb);bs.appendChild(c);
      k.appendChild(bs);k.appendChild(r);return k;
    }
    function seciliCiz(){
      var ic=U.secili;temizle(ic);var k=kl(),i=S.sec,x=k[i];
      if(!x){ic.appendChild(el('p','ince',T('secili_yok')));return}
      var tur=x.tur==='gorsel'?'gorsel':'video';
      ic.appendChild(el('p','ed-secili-ad',T('klip',{n:i+1,tur:T(tur),s:C.sureBicim(C.klipSure(x))})));
      function kirp(d2,an){
        var kk=kl(),y=C.kirp(kk,S.sec,d2);if(y!==kk){jsonKur({klipler:y});degisti(false,'secili')}
        var son=kl()[S.sec],bas=C.klipBaslangic(kl(),S.sec);
        if(P)P.git(an==='bit'?Math.max(bas,bas+C.klipSure(son)-0.05):bas);
        var ad=ic.querySelector('.ed-secili-ad');if(ad)ad.textContent=T('klip',{n:S.sec+1,tur:T(tur),s:C.sureBicim(C.klipSure(son))});
        return son;
      }
      var tut=el('div','ed-tutamak');
      if(tur==='video'){
        var ust=typeof x.sure==='number'&&x.sure>0?x.sure:x.bit;
        tut.appendChild(aralik('ed-bas',T('baslangic'),0,ust,x.bas,function(v){return kirp({bas:v},'bas').bas}));
        tut.appendChild(aralik('ed-bit',T('bitis'),0,ust,x.bit,function(v){return kirp({bit:v},'bit').bit}));
      }else{
        tut.appendChild(aralik('ed-sure',T('sure'),SB.MIN_SURE,SB.GORSEL_MAX,C.klipSure(x),function(v){var s=kirp({bit:v},'bit');return C.klipSure(s)}));
      }
      ic.appendChild(tut);
      var e=el('div','ed-secili-eylem');
      var bolB=dugme('btn btn-cizgi btn-kucuk',T('bol'));
      var solB=dugme('btn btn-cizgi btn-kucuk',T('sola'));solB.disabled=i===0;
      var sagB=dugme('btn btn-cizgi btn-kucuk',T('saga'));sagB.disabled=i>=k.length-1;
      var silB=dugme('btn btn-tehlike btn-kucuk',T('klip_sil'));
      bolB.addEventListener('click',bol);
      solB.addEventListener('click',function(){tasi(S.sec,S.sec-1)});
      sagB.addEventListener('click',function(){tasi(S.sec,S.sec+1)});
      silB.addEventListener('click',function(){klipSil(S.sec)});
      e.appendChild(bolB);e.appendChild(solB);e.appendChild(sagB);e.appendChild(silB);ic.appendChild(e);
      if(E2)ic.appendChild(E2.klipAyar(i));
    }

    /* ---- metin katmanı ---- */
    function metinKur(y,kalsin){
      aiAdim(kalsin==='metin'?'metin':null);
      var j=kopya(S.proje.json,{metinler:y});
      if(!y.length)delete j.metinler; // boş katman kayıtlı belgeyle aynı kalsın (kirli sayılmasın)
      S.proje.json=j;degisti(false,kalsin);
    }
    function metinEkleTik(){
      var m=mt();
      if(m.length>=SB.METIN_MAX){a.bildir(T('metin_max',{n:SB.METIN_MAX}),'uyari');return}
      var top=C.toplamSure(kl()),t=P?P.t():0;if(!(t<top))t=0;
      var y=C.metinEkle(m,C.metinYap(t,T('metin_varsayilan'),'alt',SB.METIN_SURE));
      if(y===m){a.bildir(T('metin_gecersiz'),'hata');return}
      metinKur(y);duyur(T('metin_eklendi'));
      var g=d.getElementById('ed-metin-'+(y.length-1)+'-m');if(g){g.focus();if(g.select)g.select()}
    }
    function metinSilTik(i){
      var m=mt(),y=C.metinSil(m,i);if(y===m)return;
      metinKur(y);duyur(T('metin_silindi'));
      var g=d.getElementById('ed-metin-'+Math.min(i,y.length-1)+'-m')||U.metinEkle;if(g)g.focus();
    }
    function metinlerCiz(){
      var ul=U.metinUl;if(!ul)return;temizle(ul);
      var m=mt(),top=Math.max(C.toplamSure(kl()),SB.MIN_SURE);U.metinBos.hidden=m.length>0;
      m.forEach(function(x,i){
        var on='ed-metin-'+i,li=el('li','ed-metin-oge',null,{role:'group','aria-labelledby':on+'-b'});
        var bas=el('div','ed-metin-ust');
        bas.appendChild(el('h3','ed-metin-b',T('metin_oge',{n:i+1}),{id:on+'-b'}));
        var silB=dugme('btn btn-metin btn-kucuk',T('metin_sil'),{'aria-label':T('metin_sil_ad',{n:i+1})});
        silB.addEventListener('click',function(){metinSilTik(i)});
        if(AI)bas.appendChild(AI.rozet(x,'metin',i));
        bas.appendChild(silB);li.appendChild(bas);
        var ak=el('div','alan-k ed-metin-alan');
        ak.appendChild(el('label','etiket',T('metin_alan'),{'for':on+'-m'}));
        var gi=el('input','kutu',null,{id:on+'-m',type:'text',maxlength:String(SB.METIN_UZ),autocomplete:'off'});gi.value=x.metin;
        gi.addEventListener('change',function(){
          var a0=mt(),y=C.metinGuncelle(a0,i,{metin:gi.value});
          if(y!==a0){metinKur(y,'metin');gi.value=mt()[i].metin;return}
          if(gi.value.trim()!==a0[i].metin){a.bildir(T('metin_gecersiz'),'uyari');gi.value=a0[i].metin}
        });
        ak.appendChild(gi);li.appendChild(ak);
        li.appendChild(seg(on+'-k',T('metin_konum'),SB.KONUM.map(function(k){return [k,T(k)]}),x.konum,function(v){
          var a0=mt(),y=C.metinGuncelle(a0,i,{konum:v});if(y!==a0)metinKur(y,'metin')}));
        var tut=el('div','ed-tutamak');
        function zaman(ek){
          var a0=mt(),y=C.metinGuncelle(a0,i,ek);if(y!==a0)metinKur(y,'metin');
          var s=mt()[i];if(P)P.git(Math.min(s.bas,Math.max(0,top-0.05)));return s;
        }
        tut.appendChild(aralik(on+'-bas',T('baslangic'),0,top,Math.min(x.bas,top),function(v){return zaman({bas:v}).bas}));
        tut.appendChild(aralik(on+'-sure',T('sure'),SB.MIN_SURE,Math.max(top,SB.METIN_SURE),x.sure,function(v){return zaman({sure:v}).sure}));
        li.appendChild(tut);ul.appendChild(li);
        if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(li);
      });
    }

    /* ---- MP4 dışa aktarma (editor-disa.js) ---- */
    function disaMetin(k,p){var D=kok.smcEditorDisa;return D?D.metin(DIL,k,p):''}
    function disaDurum(){if(disaB)disaB.disabled=!S.proje||!kl().length||!!DS}
    function disaIptal(){if(DS){var ds=DS;DS=null;try{ds.ac.abort()}catch(_){}}}
    /* E5: eski sonuç (Blob + yayın kartı) yeni dışa aktarmada, projeden çıkışta, başka projede ve pagehide'da bırakılır */
    function sonBirak(){if(SON){var x=SON;SON=null;x.birak()}}
    if(typeof kok.addEventListener==='function')kok.addEventListener('pagehide',sonBirak);
    function disaBitir(ds,m,tur){
      if(ds.bitti)return;ds.bitti=true;if(DS===ds)DS=null;
      var ayni=S.proje===ds.proje&&U.disa===ds.panel;
      if(ayni){
        U.disaDurum.textContent=m;U.disaIptal.hidden=true;
        if(tur==='ok')U.disaP.value=100;
      }
      disaDurum();a.bildir(m,tur);
      if(ayni&&disaB&&!disaB.disabled)disaB.focus();
    }
    function disaBaslat(){
      var p=S.proje;if(!p)return;
      if(DS){a.bildir(T('disa_suruyor'),'bilgi');return}
      if(ORNEK){a.bildir(T('disa_ornek'),'bilgi');return}
      var D=kok.smcEditorDisa,K=kok.SmcVideoKodla;
      if(!D||!K||typeof kok.AbortController!=='function'){a.bildir(T('genel'),'hata');return}
      var s=D.sinirDenetle(p.json,C);
      if(s){a.bildir(D.uyariMetin(s.kod,s.p,DIL),'uyari');return}
      if(P&&P.oynuyorMu())P.durdur();
      sonBirak();
      var ds={ac:new kok.AbortController(),proje:p,panel:U.disa,asama:'',bitti:false};DS=ds;disaDurum();
      temizle(U.disaUyari);U.disa.hidden=false;U.disaP.value=0;U.disaP.setAttribute('aria-valuetext','0%');
      U.disaDurum.textContent=D.metin(DIL,'denetim');U.disaIptal.hidden=false;U.disaIptal.disabled=false;U.disaIptal.focus();
      function canli(){return DS===ds&&U.disa===ds.panel}
      /* AudioContext bu tıklamada (jest içinde) kurulur ve sürdürülür; Safari'de await zinciri sonrası kurulan bağlam askıda kalır.
         aktar her durumda kapatır. */
      var bg=typeof D.baglamKur==='function'?D.baglamKur(kok):null;
      D.aktar({json:p.json,ad:p.ad||T('adsiz'),kip:kipAl(p.json),sinyal:ds.ac.signal,C:C,O:O,V:V,Kodla:K,belge:d,g:kok,baglam:bg,E2:E2?E2.disa():null,
        ilerleme:function(r,asama){
          if(!canli())return;var y=Math.round(r*100),m=D.metin(DIL,asama,{p:y});
          U.disaP.value=y;U.disaP.setAttribute('aria-valuetext',m);
          if(asama!==ds.asama){ds.asama=asama;U.disaDurum.textContent=m;duyur(m)}
          else if(asama==='kodlama'||asama==='kayit')U.disaDurum.textContent=m;
        },
        uyari:function(k){if(!canli())return;var m=D.metin(DIL,k);U.disaUyari.appendChild(el('li',null,m));duyur(m)}
      }).then(function(r){
        if(ds.ac.signal.aborted){disaBitir(ds,D.metin(DIL,'iptal_edildi'),'bilgi');return}
        var ayni=S.proje===ds.proje&&U.disa===ds.panel;
        if(ayni)SON=sonucKur({belge:d,kap:U.disa,r:r,dil:DIL,baslik:p.ad||T('adsiz'),a:a,V:V,D:D,URLs:kok.URL,
          Y:function(){return kok.SmcYayin},hak:function(){return kok.smcHak}});
        disaBitir(ds,T('hazir_sonuc',{ad:r.ad}),'ok');
        if(ayni&&SON)SON.odak.focus();
      },function(e){
        disaBitir(ds,D.hataMetin(e,DIL),e&&e.kod==='iptal'?'bilgi':'hata');
      });
    }
    if(disaB)disaB.addEventListener('click',disaBaslat);

    /* ---- kaydet / 409 ---- */
    function kaydet(b){
      if(a.bosMu(b))return;
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
      var p=S.proje;if(!p)return;
      var ad=C.adDogrula(U.ad?U.ad.value:p.ad);
      if(ad===null){a.bildir(T('ad_gecersiz'),'hata');if(U.ad)U.ad.focus();return}
      p.ad=ad;if(U.ad)U.ad.value=ad;
      // E3/E4: PUT'tan hemen önce elle değişen AI öğeleri kilitlenir (yerel yazım; değiştiyse görünüm de tazelenir)
      if(AI){var kj=AI.kaydetOncesi(p.json);if(kj!==p.json)aiYaz(p,kj,{neden:'elle'})}
      var h=C.dogrula(p.json);
      if(h){a.bildir(h.hata==='boyut'?T('boyut_asim'):T('dogrula'),'hata');return}
      if(C.metinlerDogrula(p.json.metinler)){a.bildir(T('metin_kayit'),'hata');return}
      var e2h=E2?E2.dogrula():'';if(e2h){a.bildir(e2h,'hata');return}
      var bd=C.boyutDurum(p.json),gonderilen=C.serilestir(p.json),govde=kayitGovde(p);
      var bitir=a.mesgul(b,T('kaydediliyor'));
      a.istek('/app/editor/'+p.id,'PUT',govde).then(function(j){
        bitir();if(S.proje!==p)return;
        var y=kayitYorum(j,DIL);
        if(y.durum==='ok'){
          p.surum=y.surum;p.kayitli=gonderilen;p.kayitliAd=govde.ad!=null?govde.ad:p.kayitliAd;
          if(j.proje.updated_at)p.updated_at=j.proje.updated_at;
          S.kaydedildi=true;kirliKur();
          if(AI)AI.kaydedildi();
          if(bd.uyari)a.bildir(T('boyut_uyari',{b:bd.bayt,m:bd.max}),'uyari');else a.bildir(T('kaydedildi'),'ok');
          return;
        }
        if(y.durum==='cakisma'){if(U.cakisma){U.cakisma.hidden=false;var yb=U.cakisma.querySelector('button');if(yb)yb.focus()}return}
        if(y.durum==='genel'){a.genelHata(j);return}
        a.bildir(y.metin,'hata');
      });
    }
    var terkDlg=d.getElementById('dlg-ed-terk'),terkEvet=d.getElementById('ed-terk-evet'),terkMetin=d.getElementById('ed-terk-metin'),
      terkEylem=null,terkIlk={metin:terkMetin?terkMetin.textContent:'',evet:terkEvet?terkEvet.textContent:''};
    /* Kaydedilmemiş değişiklik onayı: tip 'cik' (Projelere dön; HTML metni) ya da 'yeniden' (409 Yeniden yükle / projeyi yeniden aç) */
    function terkSor(tip,b,eylem){
      terkEylem=eylem;
      if(terkMetin)terkMetin.textContent=tip==='yeniden'?T('terk_yeniden'):terkIlk.metin;
      if(terkEvet)terkEvet.textContent=tip==='yeniden'?T('terk_yeniden_evet'):terkIlk.evet;
      a.dlgAc(terkDlg,b);
    }
    /* dlgKur kapanışta odağı tetikleyiciye döndürür; eylem o 'close' işlendikten sonra çalışır ki odak yeni görünüme geçsin */
    if(terkEvet&&terkDlg)terkEvet.addEventListener('click',function(){
      var f=terkEylem;terkEylem=null;if(!f)return;
      terkDlg.addEventListener('close',function(){setTimeout(f,0)},{once:true});terkDlg.close();
    });
    if(terkDlg)terkDlg.addEventListener('close',function(){if(terkEylem)terkEylem=null});

    /* ---- kütüphaneden ekle (#dlg-ed-sec) ---- */
    var secDlg=d.getElementById('dlg-ed-sec'),secIz=d.getElementById('ed-sec-izgara'),secDurum=d.getElementById('ed-sec-durum'),
      secDaha=d.getElementById('ed-sec-daha'),secTur='video',secOnce=null,secSira=0,secIdler=[];
    function secAc(b){
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
      if(!secDlg||!secIz)return;
      if(kl().length>=SB.KLIP_MAX){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
      a.dlgAc(secDlg,b);secYukle(true);
    }
    function secYukle(bastan){
      var sira=++secSira;
      if(bastan){temizle(secIz);secOnce=null;secIdler=[]}
      if(secDurum)secDurum.textContent=T('yukleniyor');if(secDaha)secDaha.hidden=true;
      var f={tur:secTur};if(!bastan&&secOnce)f.once=secOnce;
      V.liste(f).then(function(j){
        if(sira!==secSira)return;
        if(j._s!==200||!Array.isArray(j.varliklar)){if(secDurum)secDurum.textContent=V.hataMesaj(j,DIL);return}
        j.varliklar.filter(function(x){return x&&x.durum==='hazir'&&(x.tur==='video'||x.tur==='gorsel')}).forEach(ogeCiz);
        secOnce=j.sonraki||null;if(secDaha)secDaha.hidden=!secOnce;
        if(secDurum)secDurum.textContent=secIz.children.length?'':T('sec_bos');
        if(typeof V.kucukBirakHaric==='function')V.kucukBirakHaric(secIdler);
      });
    }
    function ogeCiz(x){
      var ad=typeof x.ad==='string'&&x.ad?x.ad:'#'+x.id,li=el('li','ed-sec-oge');
      var b=dugme('ed-sec-b',null,{'aria-label':T('sec_ekle',{ad:ad})});
      var g=el('span','ed-sec-g');
      if(x.kucuk){var im=el('img','ed-sec-img',null,{alt:'',decoding:'async'});g.appendChild(im);secIdler.push(x.id);
        V.blobUrl(x.id,true).then(function(u){im.src=u},function(){g.removeChild(im);g.appendChild(ikon(x.tur))})}
      else g.appendChild(ikon(x.tur));
      b.appendChild(g);b.appendChild(el('span','ed-sec-ad',ad));
      if(x.tur==='video'&&typeof x.sure==='number')b.appendChild(el('span','ince ed-sec-s',C.sureBicim(x.sure)));
      b.addEventListener('click',function(){
        var k=C.klipYap({id:x.id,tur:x.tur,sure:x.sure});
        if(!k){if(secDurum)secDurum.textContent=T('sure_yok');return}
        secDlg.close();
        if(klipEkle(k)&&x.tur==='video'&&hevcKarar({type:x.mime,name:x.ad},HVC,null))a.bildir(T('hevc_uyari'),'uyari');
      });
      li.appendChild(b);secIz.appendChild(li);
    }
    if(secDlg){
      Array.prototype.forEach.call(secDlg.querySelectorAll('[data-ed-tur]'),function(b){
        b.addEventListener('click',function(){
          var t=b.getAttribute('data-ed-tur');if(t===secTur)return;secTur=t;
          Array.prototype.forEach.call(secDlg.querySelectorAll('[data-ed-tur]'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
          secYukle(true);
        });
      });
      if(secDaha)secDaha.addEventListener('click',function(){secYukle(false)});
      secDlg.addEventListener('close',function(){secSira++;if(typeof V.kucukBirakHaric==='function')V.kucukBirakHaric([])});
    }

    /* ---- bilgisayardan yükle (varlik.js yukle) ---- */
    function videoYokla(f){
      return new Promise(function(coz){
        var URLs=kok.URL,u='',v=d.createElement('video'),bitti2=false,z=0;
        function son(r){if(bitti2)return;bitti2=true;clearTimeout(z);try{v.removeAttribute('src');v.load()}catch(_){}
          if(u)try{URLs.revokeObjectURL(u)}catch(_){}coz(r)}
        try{u=URLs.createObjectURL(f)}catch(_){son({ok:null,sure:null});return}
        v.preload='metadata';v.muted=true;
        v.addEventListener('loadedmetadata',function(){var s=v.duration;son({ok:v.videoWidth>0,sure:isFinite(s)&&s>0?Math.floor(s*10)/10:null})});
        v.addEventListener('error',function(){son({ok:false,sure:null})});
        z=setTimeout(function(){son({ok:null,sure:null})},YOKLA_MS);
        v.src=u;
      });
    }
    function ilerle(ad){
      return function(asama,oran){
        if(!U.yk)return;U.yk.hidden=false;U.ykM.textContent=T('yukleme',{ad:ad});
        if(asama==='dosya'&&typeof oran==='number')U.ykP.value=oran;
        else if(asama==='bitti'||asama==='kucuk')U.ykP.value=1;
        else U.ykP.removeAttribute('value');
      };
    }
    function dosyalarEkle(liste){
      var sira=Promise.resolve();
      liste.forEach(function(f){sira=sira.then(function(){return dosyaEkle(f)})});
      sira.then(function(){if(U.yk)U.yk.hidden=true});
    }
    function dosyaEkle(f){
      var p=S.proje;if(!p)return Promise.resolve();
      var t=V.turBul(f.type,f.name,false);
      if(!t||(t.tur!=='video'&&t.tur!=='gorsel')){a.bildir(T('tur_yok'),'hata');return Promise.resolve()}
      if(kl().length>=SB.KLIP_MAX){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return Promise.resolve()}
      var yokla=t.tur==='video'?videoYokla(f):Promise.resolve({ok:true,sure:null});
      return yokla.then(function(r){
        var h=t.tur==='video'?hevcKarar({type:t.mime,name:f.name},HVC,r.ok):null;
        if(h&&h.engel){a.bildir(T(h.kod),'hata');return null}
        if(t.tur==='video'&&!(r.sure>=SB.MIN_SURE)){a.bildir(T('sure_yok'),'hata');return null}
        return V.yukle(f,{},ilerle(V.adTemiz(f.name)||'')).then(function(y){
          if(!y||!y.ok){var hj=y&&y.hata?y.hata:{};if(genelMi(hj))a.genelHata(hj);else a.bildir(V.hataMesaj(hj,DIL),'hata');return}
          if(S.proje!==p)return;
          var k=C.klipYap({id:y.id,tur:t.tur,sure:r.sure});
          if(!k){a.bildir(T('sure_yok'),'hata');return}
          if(klipEkle(k)&&h&&h.kod==='hevc_uyari')a.bildir(T('hevc_uyari'),'uyari');
        });
      });
    }

    /* ---- başlangıç ---- */
    var id0=ORNEK?0:projeIdOku(kok.location&&kok.location.search);
    if(id0)projeAc(id0,null);else listeGoster();
  }
}

var E={M:M,metin:metin,aiIstekKur:aiIstekKur,e2Koru:e2Koru,anonOku:anonOku,krediKalan:krediKalan,oturumSar:oturumSar,jetonOku:jetonOku,apiTaban:apiTaban,AI_ZAMAN:AI_ZAMAN,E2_ALAN:E2_ALAN,bayrakKarar:bayrakKarar,kayitGovde:kayitGovde,hataMetin:hataMetin,kayitYorum:kayitYorum,silSonuc:silSonuc,hevcKarar:hevcKarar,
  tarihCoz:tarihCoz,projeIdOku:projeIdOku,projeJson:projeJson,kipAl:kipAl,HEVC_TIP:HEVC_TIP,basla:basla,
  YAYIN_PLATFORM:YAYIN_PLATFORM,YAYIN_MAX:YAYIN_MAX,yayinDenetle:yayinDenetle,mbYaz:mbYaz,kanalMetin:kanalMetin,videoMime:videoMime,kayitDosya:kayitDosya,
  kutuphaneSonuc:kutuphaneSonuc,sonucKur:sonucKur};
if(kok){kok.smcEditor=E;kok.smcEditorBasla=basla}
if(typeof module==='object'&&module.exports){module.exports=E}
})(typeof window!=='undefined'?window:null);
