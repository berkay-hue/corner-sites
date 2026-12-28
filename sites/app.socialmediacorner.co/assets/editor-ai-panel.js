/* editor-ai-panel.js?v=f11 — SMC Editör E3 (AI ile kurgula) + E4 (AI ile düzelt, kilit rozeti, geri al / yinele, sürüm geçmişi,
   geri bildirim) arayüzü. E8: düzelt kapsam satırı, örnek istek çipleri, görüntü düzenlemesi uyarısı (kredi harcamadan,
   "Yine de gönder"), "Tümünün kilidini aç" (tek geri al adımı; kilit kuralı kilitliMi değişmez), hata afişi ilgili alanın yanında (window.smcEditorAIPanel). Yalnız çekirdekleri çağırır: smcEditorAI (editor-ai.js) ve smcEditorSinyal
   (editor-sinyal.js); kendiliğinden ağ isteği atmaz, sunucu çağrıları "istek" parametresiyle yapılır (kaux4: başarılı AI yanıtından sonra
   ya da gidip eski/iptal kalan yanıtta yalnız üst çubuktaki hap için window.smcHak.tazele bir kez çağrılır).
   f5 (UX adım 1 / E1): panelin ikinci Geri al düğmesi (.eap-geri) kalktı; araç çubuğundaki Geri al (geriAlE → AI.geriAl) tek yol.
     geriAl() API'si ve klavye kısayolu aynen durur.
   f6 (UX adım 1 inceleme): paneldeki tek başına "Yinele" (.eap-yinele) de kalktı; araç çubuğundaki Geri al/Yinele çifti (geriAlE/yineleE →
     AI.geriAl/AI.yinele) tek yol, aynı aria-keyshortcuts iki düğmede tanımlı değil. yinele() API'si, durum().yinele ve kısayol aynen durur.
   f7 (UX adım 4 / E4, I29, O11): (1) tek giriş: araç satırındaki "AI ile kurgula" (.eap-ai-git) pencere açmaz, yalnız AI bölümünü
     açar (o.sekmeAc) ve odağı bölümdeki "Yeni kurgu oluştur" (.eap-kurgula, pencerenin tek açılış yeri) düğmesine taşır; kurgu hatası
     o düğmenin altında. (2) AI sonucunda farkBul(eski, yeni) değişen klip/metin dizinlerini bulur (LCS; AI kimliği ve kilit sayılmaz),
     özet ("2 klip ve 1 metin değişti.") sonuç alanında görünür ve AI'ın tamam iletisiyle TEK duyuru olur; sonucGoster(kip, fark)
     editöre dizinleri verir (çizelge vurgusu editor.js'te). (3) Kilit rozetinin anlamı tek satır (.eap-kilit-anlam); kredi satırı
     Düzelt'in hemen üstünde (editörün bakiye yazısı aynı satıra eklenir: .eap-kredi-yuva); kilitsiz öğe 0 iken kısa açıklama ve
     "Tümünün kilidini aç" bağlantısı düğmenin hemen altında (.eap-kilit-alt). Düzelt 0'da etkin kalır (E8 A3), kredi/istek mantığı aynı.
     İnceleme: özet (.eap-ozet-k) vurgu gibi her sonraki değişiklikte kalkar; metin değiştiyse özetin yanında "Değişen metinleri göster"
     (o.metinGoster); pencere kapalıyken gelen kurgu hatası önce AI bölümünü açar; açıklamalar ekran okuyucuda iki kez okunmaz.
   f8 (UX adım 4 inceleme): yukarıdaki inceleme maddeleri bu sürümde; EN "text items", kurgu açıklaması "builds a new edit".

   KULLANIM: var p = smcEditorAIPanel.kur(kap, {
       dil: "tr" | "en",
       istek(yol, yontem, govde, secenek) → Promise<JSON + _s>,   // E1a API sarmalayıcısı (smc-hesap istek kalıbı)
       projeAl() → {id, surum, json},                             // surum = veritabanı sürümü (GET/PUT proje.surum), json = proje modeli
       projeYaz(yeniJson, {neden}) → void | sonuç | Promise<sonuç>, // YEREL yazım (PUT değil); neden: ai_kurgu | ai_revize | kilit |
                                                                  //   elle | geri | yinele | gecmis; reddederse {_s:409} | {durum:'cakisma'}
       kayitliSurumAl() → sayı,                                   // son başarılı PUT'un sürümü (geçmişte "şu anki kayıt")
       klipBilgileri() → [{kaynak, tur, url, sure?, en?, boy?, not?}], // smcEditorSinyal.analizHepsi girdisi (imzalı URL'ler)
       yenile(kaynak) → Promise<url | null>,                      // süresi dolan imzalı URL'yi yeniler
       krediYenile?(kredi | null), duyur?(metin), ai?, sinyal?     // ai/sinyal verilmezse window.smcEditorAI / smcEditorSinyal
       durumDegisti?()                                            // E6a: panel her çizimde çağırır (editör araç çubuğu yenilenir)
       sonucGoster?(kip, fark)                                    // E8: AI sonucu (uyarılar + geri bildirim) yazıldı; editör AI sekmesini açar
                                                                  //   f7: fark = farkBul(eski, yeni) → değişenleri çizelgede vurgular
       sekmeAc?()                                                 // f7: araç satırındaki "AI ile kurgula" AI bölümünü açar (yoksa düğme gizli)
       metinGoster?()                                             // f7: özetteki "Değişen metinleri göster" Metin bölümünü açar (yoksa bağlantı gizli)
     });
   → {ac(), kapat(), geriAl(), yinele(), durum() → {geri, yinele}, kaydetOncesi(json) → json, rozet(oge, tur, i) → Element, adim(oncekiJson), guncelle(),
      sifirla(), kaydedildi(), yokEt()}

   İSTEK PARAMETRESİ SÖZLEŞMESİ (#940 BAĞLAMA KONTROL MADDESİ): AI çağrısı istek("/app/editor/:id/ai", "POST", govde, {signal}) ile
   yapılır. Bağlanan sarmalayıcı (1) secenek.signal'i fetch'e geçirmeli (İptal ve panel kapanınca istek gerçekten durur), (2) bu yol
   için en az 75 sn zaman aşımı kullanmalıdır (sunucu LLM zaman aşımı 60 sn). Bugünkü smc-hesap istek(yol, yontem, govde) signal almaz
   ve 12 sn'de kendini keser: öyle bağlanırsa kredi düşer ama kurgu kaybolur. Bu dosya istek'i yalnız çağırır, sarmalamaz.

   projeYaz kuralı: projeYaz yalnız editörün YEREL proje durumunu değiştirir (e5 editöründe jsonKur + degisti; PUT yalnız Kaydet'te).
   Panelin kendi yazdığı değişiklikler (AI, kilit, elle kilit, geri al, geçmiş) için editör panel.adim'i ÇAĞIRMAZ; panel adımı kendisi
   kaydeder. Kullanıcının elle yaptığı her değişiklikten ÖNCE editör panel.adim(oncekiJson), SONRA panel.guncelle() çağırır (guncelle
   elle değişen AI öğelerini hemen kilitler: rozet kilit gösterir, AI onları ezmez). PUT'tan hemen önce json = panel.kaydetOncesi(json),
   başarılı PUT'tan sonra panel.kaydedildi() (geçmiş listesi + "şu anki kayıt" yenilenir); proje yeniden yüklenince / başka proje
   açılınca (projeKur, 409 Yeniden yükle) panel.sifirla() (karşılaştırma tabanı + geri al yığını sıfırlanır). Her AI isteği, kilit,
   geri al / yinele ve sürüme dönüş başlamadan önce panel bu elle kilitlemeyi kendisi de çalıştırır (editör guncelle'yi unutsa bile).
   Kullanıcı ve AI metni yalnız textContent ile yazılır. */
(function(kok){
'use strict';
var has=Object.prototype.hasOwnProperty;
var M={
  tr:{
    bolge:'AI kurgu araçları',
    kurgula:'AI ile kurgula',
    kurgula_ac:'Yeni kurgu oluştur',
    kurgula_aciklama:'AI, eklediğin klipleri baştan kurgular. Kilitli öğeler yerinde kalır.',
    gecmis:'Sürüm geçmişi',
    dlg_aciklama:'AI, kütüphaneden eklediğin klipleri senin için kurgular. Kilitli öğeler yerinde kalır.',
    amac_etiket:'Videonun amacı (isteğe bağlı)',
    sinir_ipucu:'En çok {max} karakter.',
    hedef_etiket:'Hedef süre',
    hedef_sn:'{sn} sn',
    ton_etiket:'Ton',
    ton_yok:'Fark etmez',
    ton_samimi:'Samimi',
    ton_kurumsal:'Kurumsal',
    ton_enerjik:'Enerjik',
    ton_sakin:'Sakin',
    ton_eglenceli:'Eğlenceli',
    platform_etiket:'Platform',
    p_instagram:'Instagram',
    p_tiktok:'TikTok',
    p_youtube:'YouTube',
    p_linkedin:'LinkedIn',
    p_genel:'Genel',
    kredi:'Bu işlem {n} kredi kullanır.',
    baslat:'Başlat',
    durdur:'İptal',
    vazgec:'Vazgeç',
    analiz:'Klipler inceleniyor…',
    analiz_ilerleme:'Klip inceleme ilerlemesi',
    istek_gidiyor:'AI kurguyu hazırlıyor. Bu bir dakika kadar sürebilir.',
    revize_gidiyor:'AI düzeltmeyi hazırlıyor. Bu bir dakika kadar sürebilir.',
    kurgu_tamam:'AI kurgusu uygulandı. Değişmesini istemediğin öğeleri rozetlerinden kilitleyebilirsin.',
    revize_tamam:'Düzeltme uygulandı.',
    uyari_baslik:'Dikkat edilecekler',
    bos_proje:'Önce kütüphaneden en az bir klip ekle.',
    revize_baslik:'AI ile düzelt',
    revize_etiket:'Ne değişsin?',
    revize_ipucu:'Ne istediğini kısaca yaz ya da bir örneğe dokun.',
    kapsam:'AI görüntüyü ve sesi görmez; kesimleri, sırayı, süreleri, geçişleri ve ekrandaki yazıları değiştirir.',
    ornekler_etiket:'Örnek istekler',
    ornek1:'İlk sahneyi kısalt',
    ornek2:'Sona çağrı metni ekle',
    ornek3:'Geçişleri yumuşat',
    gorsel_uyari:'Bu bir görüntü düzenlemesi gibi görünüyor; Editör renk, kıyafet, nesne ya da yüz değiştiremez. İstek gönderilmedi, kredi harcanmadı.',
    yine_gonder:'Yine de gönder',
    tumunu_ac:'Tümünün kilidini aç',
    tumu_acildi:'Tüm kilitler açıldı. AI\'ın değiştirebileceği öğe: {n}. Geri almak için Ctrl+Z ya da ⌘Z.',
    kilitsiz:'AI\'ın değiştirebileceği öğe: {n}',
    hepsi_kilitli:'Tüm öğeler kilitli; AI şu an hiçbir şeyi değiştiremez. "Tümünün kilidini aç"a bas ya da bir öğenin rozetinden kilidini aç. Kredi harcanmadı.',
    hepsi_kilitli_kisa:'Tüm öğeler kilitli; AI şu an hiçbir şeyi değiştiremez.',
    kilit_anlam:'Kilitli öğeye AI dokunmaz; kilidi öğenin rozetinden açarsın.',
    oz_klip:'{n} klip',
    oz_klip_1:'1 klip',
    oz_metin:'{n} metin',
    oz_metin_1:'1 metin',
    oz_ve:' ve ',
    oz_degisti:'{x} değişti.',
    oz_cikti:'{x} çıkarıldı.',
    oz_yok:'Klip ve metinlerde değişiklik yok.',
    oz_git:'Değişen metinleri göster',
    oz_git_1:'Değişen metni göster',
    duzelt:'Düzelt',
    rozet_ai:'AI',
    rozet_kilitle:'AI öğesi, değişmesin diye kilitle',
    rozet_ac:'Kilitli AI öğesi, AI değiştirebilsin diye kilidi aç',
    rozet_kullanici:'Senin öğen, kilitli; AI değiştirebilsin diye kilidi aç',
    kilitlendi:'Öğe kilitlendi.',
    kilit_acildi:'Öğenin kilidi açıldı.',
    geri_alindi:'Geri alındı.',
    yinelendi:'Yinelendi.',
    gecmis_yukleniyor:'Geçmiş yükleniyor…',
    gecmis_bos:'Henüz kayıtlı sürüm yok.',
    gecmis_satir:'Sürüm {s}',
    gecmis_simdiki:'Şu anki kayıt',
    kip_kurgu:'AI kurgu',
    kip_revize:'AI düzeltme',
    kip_elle:'Elle düzenleme',
    boyut_kb:'{kb} KB',
    don:'Bu sürüme dön',
    don_soru:'Şu anki düzenlemenin yerine bu sürüm gelecek. Emin misin?',
    don_evet:'Evet, dön',
    dondu:'Sürüm {s} geri yüklendi.',
    gb_soru:'Bu sonuç işine yaradı mı?',
    gb_iyi:'Beğendim',
    gb_kotu:'Beğenmedim',
    gb_not:'Notun (isteğe bağlı)',
    gb_sayac:'{n} / {max}',
    gb_gonder:'Gönder',
    gb_tesekkur:'Teşekkürler, geri bildirimin gönderildi.'
  },
  en:{
    bolge:'AI editing tools',
    kurgula:'Edit with AI',
    kurgula_ac:'Create a new edit',
    kurgula_aciklama:'AI builds a new edit from the clips you added. Locked items stay where they are.',
    gecmis:'Version history',
    dlg_aciklama:'AI edits the clips you added from your library. Locked items stay where they are.',
    amac_etiket:'Purpose of the video (optional)',
    sinir_ipucu:'Up to {max} characters.',
    hedef_etiket:'Target length',
    hedef_sn:'{sn} s',
    ton_etiket:'Tone',
    ton_yok:'No preference',
    ton_samimi:'Friendly',
    ton_kurumsal:'Corporate',
    ton_enerjik:'Energetic',
    ton_sakin:'Calm',
    ton_eglenceli:'Playful',
    platform_etiket:'Platform',
    p_instagram:'Instagram',
    p_tiktok:'TikTok',
    p_youtube:'YouTube',
    p_linkedin:'LinkedIn',
    p_genel:'General',
    kredi:'This uses {n} credits.',
    baslat:'Start',
    durdur:'Stop',
    vazgec:'Cancel',
    analiz:'Analysing clips…',
    analiz_ilerleme:'Clip analysis progress',
    istek_gidiyor:'AI is preparing the edit. This can take up to a minute.',
    revize_gidiyor:'AI is preparing the revision. This can take up to a minute.',
    kurgu_tamam:'AI edit applied. Lock anything you want to keep from its badge.',
    revize_tamam:'Revision applied.',
    uyari_baslik:'Things to note',
    bos_proje:'Add at least one clip from your library first.',
    revize_baslik:'Revise with AI',
    revize_etiket:'What should change?',
    revize_ipucu:'Describe briefly what you want, or tap an example.',
    kapsam:'AI cannot see the picture or hear the sound; it changes cuts, order, durations, transitions and on-screen text.',
    ornekler_etiket:'Example requests',
    ornek1:'Shorten the first scene',
    ornek2:'Add a call to action at the end',
    ornek3:'Smooth the transitions',
    gorsel_uyari:'This looks like a picture edit; the Editor cannot change colours, clothing, objects or faces. Nothing was sent and no credits were used.',
    yine_gonder:'Send anyway',
    tumunu_ac:'Unlock all',
    tumu_acildi:'All items unlocked. Items AI can change: {n}. Press Ctrl+Z or ⌘Z to undo.',
    kilitsiz:'Items AI can change: {n}',
    hepsi_kilitli:'Every item is locked, so AI cannot change anything yet. Press "Unlock all", or unlock an item from its badge. No credits were used.',
    hepsi_kilitli_kisa:'Every item is locked, so AI cannot change anything yet.',
    kilit_anlam:'AI never changes locked items; unlock one from its badge.',
    oz_klip:'{n} clips',
    oz_klip_1:'1 clip',
    oz_metin:'{n} text items',
    oz_metin_1:'1 text item',
    oz_ve:' and ',
    oz_degisti:'{x} changed.',
    oz_cikti:'{x} removed.',
    oz_yok:'No clips or text items changed.',
    oz_git:'Show the changed text',
    oz_git_1:'Show the changed text',
    duzelt:'Revise',
    rozet_ai:'AI',
    rozet_kilitle:'AI item, lock it to keep it',
    rozet_ac:'Locked AI item, unlock it so AI can change it',
    rozet_kullanici:'Your item, locked; unlock it so AI can change it',
    kilitlendi:'Item locked.',
    kilit_acildi:'Item unlocked.',
    geri_alindi:'Undone.',
    yinelendi:'Redone.',
    gecmis_yukleniyor:'Loading history…',
    gecmis_bos:'No saved versions yet.',
    gecmis_satir:'Version {s}',
    gecmis_simdiki:'Current save',
    kip_kurgu:'AI edit',
    kip_revize:'AI revision',
    kip_elle:'Manual edit',
    boyut_kb:'{kb} KB',
    don:'Restore this version',
    don_soru:'This version will replace your current edit. Are you sure?',
    don_evet:'Yes, restore',
    dondu:'Version {s} restored.',
    gb_soru:'Was this result useful?',
    gb_iyi:'Like',
    gb_kotu:'Dislike',
    gb_not:'Your note (optional)',
    gb_sayac:'{n} / {max}',
    gb_gonder:'Send',
    gb_tesekkur:'Thanks, your feedback was sent.'
  }
};
var TONLAR=['samimi','kurumsal','enerjik','sakin','eglenceli'];
/* E8 görüntü düzenlemesi sezgisi (TR + EN): Editör pikselleri değiştiremez (renk, kıyafet, nesne, yüz…). Yalnız uyarı içindir,
   isteği engellemez ("Yine de gönder"). GUCLU sözcükler tek başına yeter (önek, sözcük başı); "yüz/face/saç" gibi kısa sözcükler tam
   eşleşir ("yüzde", "facebook" yakalanmasın). "Arka plan" ve "renk/rengi/color" BAGLAMLI: yalnız değiştirme fiiliyle birlikte ve
   müzik/ses/sahne/geçiş/yazı geçmiyorsa sayılır ("arka plan müziğini kıs", "sahne arka planı", "renkli geçiş", "filtre ekle" geçer).
   Çıplak "sil/kaldır/remove/erase" bilerek tek başına yetmez: "ilk sahneyi kaldır" geçerli bir kurgu isteğidir. */
var GORSEL_ONEK=['giy','kıyafet','elbise','tişört','gömlek','ceket','şapka','boya','makyaj','nesne',
  'parlaklı','kontrast','retuş','gözlük','gülümse','görüntüdeki','fotoğraftaki','resimdeki',
  'dress','outfit','cloth','shirt','jacket','recolo','paint','mirror','makeup','hair',
  'brightness','retouch','contrast','smil','glasses'];
var GORSEL_TAM=['yüz','yüzü','yüzünü','yüzler','yüzleri','yüzlerini','yüzündeki','saç','saçı','saçını','saçları','saçlarını','ayna','aynayı',
  'face','faces','facial','wear','wearing','object','objects','hat','hats'];
var BAGLAM_TAM=['renk','renkler','renkleri','renklerini','color','colors','colour','colours'];
var BAGLAM_ONEK=['arkaplan','background','rengi'];
var FIIL_ONEK=['değiş','kaldır','sil','yok','bulanık','temizle','kırmızı','mavi','yeşil','sarı','siyah','beyaz','mor','pembe','turuncu','gri',
  'chang','replac','remov','eras','blur','swap','delet','clean'];
var FIIL_TAM=['red','blue','green','yellow','black','white','purple','pink','orange','grey','gray'];
var HARIC_ONEK=['müzi','ses','şarkı','sahne','geçiş','yazı','metin','altyazı',
  'music','song','sound','audio','track','scene','transition','caption','subtitle'];
var HARIC_TAM=['text','texts'];
function onekVar(w,L){for(var k=0;k<L.length;k++)if(w.indexOf(L[k])===0)return true;return false}
function gorselSozcuk(m){
  var t=m.split(/[^\p{L}\p{N}]+/u).filter(Boolean),baglam=false,fiil=false,haric=false;
  for(var i=0;i<t.length;i++){
    var w=t[i];
    if(GORSEL_TAM.indexOf(w)>=0||onekVar(w,GORSEL_ONEK))return true;
    if(BAGLAM_TAM.indexOf(w)>=0||onekVar(w,BAGLAM_ONEK)||(w==='arka'&&t[i+1]&&t[i+1].indexOf('plan')===0))baglam=true;
    if(FIIL_TAM.indexOf(w)>=0||onekVar(w,FIIL_ONEK))fiil=true;
    if(HARIC_TAM.indexOf(w)>=0||onekVar(w,HARIC_ONEK))haric=true;
  }
  return baglam&&fiil&&!haric;
}
function gorselMi(m){
  if(typeof m!=='string'||!m.trim())return false;
  return gorselSozcuk(m.toLocaleLowerCase('tr-TR'))||gorselSozcuk(m.toLocaleLowerCase('en-US'));
}
var KIPLER=['kurgu','revize','elle'];
var NS='http://www.w3.org/2000/svg';
var sayac=0;

function metin(dil,k,p){
  var t=M[dil==='en'?'en':'tr'][k];
  if(t===undefined)t=has.call(M.tr,k)?M.tr[k]:k;
  if(p)t=t.replace(/\{(\w+)\}/g,function(_,a){return has.call(p,a)?String(p[a]):''});
  return t;
}
function nesne(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
/* Kilitsiz (AI'ın değiştirebileceği) klip + metin sayısı. kilitliMi: çekirdeğin kuralı (ai yok ya da ai.kilit). */
function kilitsizSay(json,kilitliMi){
  var n=0;
  if(!nesne(json))return 0;
  [json.klipler,json.metinler].forEach(function(L){(Array.isArray(L)?L:[]).forEach(function(x){if(nesne(x)&&!kilitliMi(x))n++})});
  return n;
}
function ogeSay(json){
  if(!nesne(json))return 0;
  return (Array.isArray(json.klipler)?json.klipler.length:0)+(Array.isArray(json.metinler)?json.metinler.length:0);
}
/* UX adım 4 (E4): AI sonucunda neyin değiştiği. Klip imzası kaynak + tür + kesim + geçiş türü, metin imzası metin + konum + zaman;
   AI kimliği (ai.id) ve kilit bayrağı sayılmaz (kurgu yeni kimlik verir ama aynı kesim "değişmedi"dir). Eski ve yeni dizi en uzun ortak
   alt diziyle (LCS) eşlenir: yerinde kalan öğe değişmemiş, araya giren / taşınan / kesimi değişen öğe değişmiş sayılır (başa bir klip
   eklenince arkadakiler kaymış diye vurgulanmaz). n, m ≤ 200 → en çok 40 000 hücre.
   farkBul(eski, yeni) → {klip:[yeni dizin…], metin:[yeni dizin…], klipCikan, metinCikan} (çıkan = eski sayı − yeni sayı, en az 0). */
function yuvarla(v){return typeof v==='number'&&isFinite(v)?Math.round(v*1000)/1000:null}
function klipImza(k){
  if(!nesne(k))return '';
  var g=nesne(k.ai)&&nesne(k.ai.gecis)&&typeof k.ai.gecis.tur==='string'?k.ai.gecis.tur:'';
  return JSON.stringify([k.kaynak,k.tur==='gorsel'?'gorsel':'video',yuvarla(k.bas),yuvarla(k.bit),g]);
}
function metinImza(m){return nesne(m)?JSON.stringify([m.metin,m.konum,yuvarla(m.bas),yuvarla(m.sure)]):''}
function degisenler(a,b){
  var n=a.length,m=b.length,w=m+1,L=new Array((n+1)*w).fill(0),i,j,out=[];
  for(i=n-1;i>=0;i--)for(j=m-1;j>=0;j--)L[i*w+j]=a[i]===b[j]?L[(i+1)*w+j+1]+1:Math.max(L[(i+1)*w+j],L[i*w+j+1]);
  var es=new Array(m).fill(false);
  for(i=0,j=0;i<n&&j<m;){
    if(a[i]===b[j]){es[j]=true;i++;j++}
    else if(L[(i+1)*w+j]>=L[i*w+j+1])i++;
    else j++;
  }
  for(j=0;j<m;j++)if(!es[j])out.push(j);
  return out;
}
function dizi(j,ad){return nesne(j)&&Array.isArray(j[ad])?j[ad]:[]}
function farkBul(eski,yeni){
  var ek=dizi(eski,'klipler'),yk=dizi(yeni,'klipler'),em=dizi(eski,'metinler'),ym=dizi(yeni,'metinler');
  return {klip:degisenler(ek.map(klipImza),yk.map(klipImza)),metin:degisenler(em.map(metinImza),ym.map(metinImza)),
    klipCikan:Math.max(0,ek.length-yk.length),metinCikan:Math.max(0,em.length-ym.length)};
}
/* farkMetin(fark, dil) → "2 klip ve 1 metin değişti." / "1 klip çıkarıldı." / "Klip ve metinlerde değişiklik yok." */
function farkMetin(f,dil){
  f=nesne(f)?f:{};
  var say=function(tur,n){return n===1?metin(dil,'oz_'+tur+'_1'):metin(dil,'oz_'+tur,{n:n})};
  var parca=function(k,mt){var p=[];if(k>0)p.push(say('klip',k));if(mt>0)p.push(say('metin',mt));return p.join(metin(dil,'oz_ve'))};
  var d=parca(Array.isArray(f.klip)?f.klip.length:0,Array.isArray(f.metin)?f.metin.length:0),c=parca(f.klipCikan|0,f.metinCikan|0),out=[];
  if(d)out.push(metin(dil,'oz_degisti',{x:d}));
  if(c)out.push(metin(dil,'oz_cikti',{x:c}));
  return out.length?out.join(' '):metin(dil,'oz_yok');
}
/* Kısayol hedefi bir yazı alanıysa (metin türü input, textarea, select, contenteditable) geri al/yinele tarayıcıya bırakılır.
   E6a H2: range, checkbox, radio, button gibi inputlar yazı alanı DEĞİL (kırpma sürgüsü odaktayken Cmd/Ctrl+Z editörde çalışır). */
var METIN_INPUT=['text','search','number','email','url','tel','password'];
function metinAlaniMi(t){
  if(!t)return false;
  var ad=typeof t.tagName==='string'?t.tagName.toLocaleUpperCase('en-US'):'';
  if(ad==='INPUT'){var tur=String(t.type||(typeof t.getAttribute==='function'&&t.getAttribute('type'))||'text').toLocaleLowerCase('en-US');return METIN_INPUT.indexOf(tur)>=0}
  return ad==='TEXTAREA'||ad==='SELECT'||t.isContentEditable===true;
}
/* klavye olayı → "geri" | "yinele" | null. Cmd/Ctrl+Z geri, Shift+Cmd/Ctrl+Z ve Ctrl+Y yinele. */
function kisayol(ev){
  if(!ev||ev.altKey||!(ev.metaKey||ev.ctrlKey))return null;
  var z=ev.key==='z'||ev.key==='Z'||ev.code==='KeyZ';
  if(z)return ev.shiftKey?'yinele':'geri';
  if(ev.ctrlKey&&!ev.shiftKey&&(ev.key==='y'||ev.key==='Y'||ev.code==='KeyY'))return 'yinele';
  return null;
}
/* 409 / sürüm çakışması: projeYaz sonucu ya da istek yanıtı */
function cakismaMi(y){return nesne(y)&&(y._s===409||y.durum==='cakisma'||y.error==='surum')}
/* İstek yanıtı başarılı mı (hata kodu yok, HTTP 2xx ya da _s yok) */
function basariliMi(j){return nesne(j)&&typeof j.error!=='string'&&(j._s===undefined||(j._s>=200&&j._s<300))}
function tarihMetin(v,dil){
  if(typeof v!=='string'||!v)return '';
  var s=/^\d{4}-\d{2}-\d{2} \d/.test(v)?v.replace(' ','T'):v;
  if(/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s))s+='Z';
  var t=Date.parse(s);
  if(!isFinite(t))return v;
  try{return new Intl.DateTimeFormat(dil==='en'?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(t))}
  catch(x){return v}
}

function kur(kap,o){
  o=o||{};
  var A=o.ai||(kok&&kok.smcEditorAI),Sn=o.sinyal||(kok&&kok.smcEditorSinyal);
  if(!kap||!A||!Sn)return null;
  var d=kap.ownerDocument||(kok&&kok.document);
  var dil=o.dil==='en'?'en':'tr',SB=A.SABIT,on='eap'+(++sayac)+'-';
  var duyurF=typeof o.duyur==='function'?o.duyur:null;
  var den=A.denetleyici({istek:o.istek});
  var s={yigin:A.yiginYeni(SB.YIGIN),ref:null,refId:null,calisan:null,analizAc:null,onbellek:new Map(),dlgAcik:false,dlgTetik:null,
    sonNot:null,gb:{durum:'yok',kip:null,puan:0},gecBilet:0,yok:false,acDeger:null};
  function T(k,p){return metin(dil,k,p)}
  function el(tag,cls,txt,ozn){
    var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
    if(ozn)for(var k in ozn)if(has.call(ozn,k))x.setAttribute(k,ozn[k]);
    return x;
  }
  function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
  function bosalt(x){while(x.firstChild)x.removeChild(x.firstChild)}
  function yaz(x,m){x.textContent=m||'';x.hidden=!m}
  function ozetYaz(oz,fark){
    var mt=nesne(fark)&&Array.isArray(fark.metin)?fark.metin.length:0;
    yaz(ozetP,oz);ozetK.hidden=!oz;
    ozetGitB.textContent=T(mt===1?'oz_git_1':'oz_git');ozetGitB.hidden=!oz||mt===0||typeof o.metinGoster!=='function';
  }
  function ozetKaldir(){if(!ozetK.hidden)ozetYaz('',null)}
  function proje(){var p=typeof o.projeAl==='function'?o.projeAl():null;return nesne(p)?p:{id:null,surum:null,json:{}}}
  function json(){var j=proje().json;return nesne(j)?j:{}}
  function imza(){return JSON.stringify(json())}
  function bildir(m){yaz(durumP,m);if(duyurF&&m)duyurF(m)}
  function kilitIkon(){
    var v=d.createElementNS(NS,'svg');
    v.setAttribute('class','eap-ikon');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');v.setAttribute('focusable','false');
    var r=d.createElementNS(NS,'rect');r.setAttribute('x','5');r.setAttribute('y','11');r.setAttribute('width','14');r.setAttribute('height','9');r.setAttribute('rx','2');
    var y=d.createElementNS(NS,'path');y.setAttribute('d','M8 11V8a4 4 0 0 1 8 0v3');
    v.appendChild(r);v.appendChild(y);
    return v;
  }

  /* ---- panel iskeleti ---- */
  var kok2=el('section','eap',null,{'aria-label':T('bolge')});
  var arac=el('div','eap-arac',null,{role:'toolbar','aria-label':T('bolge')});
  /* UX adım 4 (E4): araç satırındaki "AI ile kurgula" yalnız AI bölümünü açar (pencere açmaz); bölüm yeri verilmediyse (o.sekmeAc yok)
     gizli kalır, çünkü düğmenin gittiği yer zaten panelin kendisidir. Pencerenin tek açılış yeri bölümdeki kurgulaB'dir. */
  var aiGitB=dugme('btn btn-cizgi btn-kucuk eap-ai-git',T('kurgula'));aiGitB.hidden=typeof o.sekmeAc!=='function';
  /* UX adım 1 (E1): panelin ikinci "Geri al" ve "Yinele" düğmeleri kalktı; geri al/yinele araç çubuğundaki tek çiftten (editor.js
     geriAlE/yineleE → geriAl()/yinele()) ve Ctrl/⌘+Z, Shift+Ctrl/⌘+Z, Ctrl+Y kısayollarından yapılır. API (geriAl, yinele, durum()) değişmedi. */
  var gecB=dugme('btn btn-metin btn-kucuk eap-gecmis-ac',T('gecmis'),{'aria-expanded':'false','aria-controls':on+'gecmis'});
  [aiGitB,gecB].forEach(function(b){arac.appendChild(b)});
  kok2.appendChild(arac);

  // UX adım 4 (E4): AI ile kurgula bölümü (pencerenin tek girişi) düzelt bölümünün üstünde; pencere kapalıyken gelen kurgu hatası burada
  var kurguK=el('div','eap-kurgu',null,{role:'group','aria-labelledby':on+'kurgu-b'});
  var kurguB=el('h3','eap-alt-baslik',T('kurgula'),{id:on+'kurgu-b',tabindex:'-1'});
  var kurgulaB=dugme('btn btn-cizgi btn-kucuk eap-kurgula',T('kurgula_ac'),{'aria-haspopup':'dialog','aria-describedby':on+'kurgu-a'});
  var kurguHataP=el('p','eap-hata eap-kurgu-hata',null,{role:'alert'});kurguHataP.hidden=true;
  [kurguB,el('p','ince eap-kurgu-aciklama',T('kurgula_aciklama'),{id:on+'kurgu-a'}),kurgulaB,kurguHataP].forEach(function(x){kurguK.appendChild(x)});
  kok2.appendChild(kurguK);

  var revK=el('div','eap-revize',null,{role:'group','aria-labelledby':on+'rev-b'});
  revK.appendChild(el('h3','eap-alt-baslik',T('revize_baslik'),{id:on+'rev-b'}));
  // E8: ne yapabildiği baştan söylenir (görüntüyü/sesi görmez) + örnek çipler + görüntü düzenlemesi uyarısı
  var revKapsam=el('p','ince eap-kapsam',T('kapsam'),{id:on+'rev-kapsam'});
  var revEt=el('label','etiket',T('revize_etiket'),{'for':on+'rev-not'});
  var revNot=el('textarea','kutu eap-revize-not',null,{id:on+'rev-not',rows:'3',
    'aria-describedby':on+'rev-kapsam '+on+'rev-ipucu '+on+'rev-gorsel '+on+'rev-kredi'});
  revNot.maxLength=SB.REVIZE.istek;
  var revOrnek=el('div','eap-ornekler',null,{role:'group','aria-label':T('ornekler_etiket')});
  var ornekB=['ornek1','ornek2','ornek3'].map(function(k){
    var b=dugme('btn btn-cizgi btn-kucuk eap-ornek',T(k));revOrnek.appendChild(b);return b;
  });
  var revIpucu=el('p','ince',T('revize_ipucu')+' '+T('sinir_ipucu',{max:SB.REVIZE.istek}),{id:on+'rev-ipucu'});
  var revGorsel=el('div','eap-gorsel',null,{id:on+'rev-gorsel'});revGorsel.hidden=true;
  if(!duyurF)revGorsel.setAttribute('role','status');
  var revGorselP=el('p','eap-gorsel-metin',T('gorsel_uyari'));
  var yineB=dugme('btn btn-cizgi btn-kucuk eap-yine-gonder',T('yine_gonder'));
  revGorsel.appendChild(revGorselP);revGorsel.appendChild(yineB);
  /* UX adım 4 (E4, O11): sıra = kilit anlamı (tek satır) → AI'ın değiştirebileceği öğe sayısı → kredi satırı (Düzelt'in hemen üstünde;
     editör kalan bakiyeyi .eap-kredi-yuva'ya aynı satıra ekler) → Düzelt → kilitsiz öğe 0 iken kısa açıklama + "Tümünün kilidini aç"
     bağlantısı (düğmenin hemen altında, görünür kalır) → hata. */
  var kilitAnlam=el('p','ince eap-kilit-anlam');kilitAnlam.appendChild(kilitIkon());kilitAnlam.appendChild(el('span',null,T('kilit_anlam')));
  var revKredi=el('p','ince eap-kredi eap-kredi-yuva',null,{id:on+'rev-kredi'});revKredi.appendChild(el('span',null,T('kredi',{n:SB.REVIZE_KREDI})));
  var revSay=el('p','ince eap-kilitsiz',null,{id:on+'rev-say'});
  var revKilitAlt=el('p','ince eap-kilit-alt');revKilitAlt.hidden=true;
  var revKilitli=el('span','eap-hepsi-kilitli',null,{id:on+'rev-kilitli'});revKilitli.hidden=true;
  var revSira=el('div','eap-sira');
  var duzeltB=dugme('btn btn-cizgi btn-kucuk eap-duzelt',T('duzelt'),{'aria-describedby':on+'rev-say '+on+'rev-kilitli'});
  var tumunuAcB=dugme('btn btn-metin btn-kucuk eap-tumunu-ac',T('tumunu_ac'));tumunuAcB.hidden=true;
  var revDurdurB=dugme('btn btn-cizgi btn-kucuk eap-revize-durdur',T('durdur'));revDurdurB.hidden=true;
  revSira.appendChild(duzeltB);revSira.appendChild(revDurdurB);
  revKilitAlt.appendChild(revKilitli);revKilitAlt.appendChild(tumunuAcB);
  // revize hatası düzelt alanının içinde, düğmelerin hemen altında durur (sayfanın başka yerinde değil)
  var hataP=el('p','eap-hata',null,{role:'alert'});hataP.hidden=true;
  [revKapsam,revEt,revNot,revOrnek,revIpucu,revGorsel,kilitAnlam,revSay,revKredi,revSira,revKilitAlt,hataP].forEach(function(x){revK.appendChild(x)});
  kok2.appendChild(revK);

  var durumP=el('p','ince eap-durum');if(!duyurF)durumP.setAttribute('role','status');durumP.hidden=true;
  kok2.appendChild(durumP);

  var sonucK=el('div','eap-sonuc');sonucK.hidden=true;
  // UX adım 4 (E4): sayılı değişiklik özeti; duyurusu AI'ın tamam iletisiyle birlikte tek seferde yapılır (bitir), kendisi canlı bölge değil
  /* f7 inceleme: metin kartları çoğu zaman başka bölümde (geniş ekranda Metin sekmesi, dar ekranda kapalı bölüm): metin değiştiyse
     özetin yanında Metin bölümünü açan bağlantı durur (o.metinGoster; editör vurguyu orada yeniden başlatır). Özet, vurgunun
     kalktığı her değişiklikte (elle, geri al / yinele, kilit, sürüme dönüş, yeni proje) kalkar: eski sayı ekranda kalmaz. */
  var ozetK=el('div','eap-ozet-k');ozetK.hidden=true;
  var ozetP=el('p','eap-ozet');
  var ozetGitB=dugme('btn btn-metin btn-kucuk eap-ozet-git',T('oz_git'));ozetGitB.hidden=true;
  ozetK.appendChild(ozetP);ozetK.appendChild(ozetGitB);
  sonucK.appendChild(ozetK);
  var uyariB=el('h3','eap-alt-baslik',T('uyari_baslik'),{id:on+'uyari-b'});
  var uyariL=el('ul','eap-uyarilar',null,{'aria-labelledby':on+'uyari-b'});
  var uyariK=el('div','eap-uyari');uyariK.hidden=true;uyariK.appendChild(uyariB);uyariK.appendChild(uyariL);
  sonucK.appendChild(uyariK);

  var gbK=el('div','eap-gb',null,{role:'group','aria-labelledby':on+'gb-b'});gbK.hidden=true;
  gbK.appendChild(el('p','eap-gb-soru',T('gb_soru'),{id:on+'gb-b'}));
  var gbSira=el('div','eap-sira');
  var gbIyi=dugme('btn btn-cizgi btn-kucuk eap-gb-iyi',T('gb_iyi'),{'aria-pressed':'false'});
  var gbKotu=dugme('btn btn-cizgi btn-kucuk eap-gb-kotu',T('gb_kotu'),{'aria-pressed':'false'});
  gbSira.appendChild(gbIyi);gbSira.appendChild(gbKotu);
  var gbEt=el('label','etiket',T('gb_not'),{'for':on+'gb-not'});
  /* maxLength yok: tarayıcı UTF-16 birimi sayar, çekirdek (GERI_NOT) Array.from ile karakter sayar; sınır sayaç + aria-invalid ile */
  var gbNot=el('textarea','kutu eap-gb-not',null,{id:on+'gb-not',rows:'2','aria-describedby':on+'gb-sayac'});
  var gbSayac=el('p','ince eap-gb-sayac',T('gb_sayac',{n:0,max:SB.GERI_NOT}),{id:on+'gb-sayac'});
  var gbGonder=dugme('btn btn-cizgi btn-kucuk eap-gb-gonder',T('gb_gonder'));
  var gbDurum=el('p','ince eap-gb-durum',null,{role:'status'});gbDurum.hidden=true;
  var gbHata=el('p','eap-hata',null,{role:'alert'});gbHata.hidden=true;
  [gbSira,gbEt,gbNot,gbSayac,gbGonder,gbDurum,gbHata].forEach(function(x){gbK.appendChild(x)});
  sonucK.appendChild(gbK);
  kok2.appendChild(sonucK);

  var gecK=el('div','eap-gecmis',null,{id:on+'gecmis',role:'region','aria-labelledby':on+'gec-b'});gecK.hidden=true;
  gecK.appendChild(el('h3','eap-alt-baslik',T('gecmis'),{id:on+'gec-b'}));
  var gecDurum=el('p','ince eap-gecmis-durum',null,{role:'status'});
  var gecHata=el('p','eap-hata',null,{role:'alert'});gecHata.hidden=true;
  var gecL=el('ol','eap-gecmis-liste',null,{'aria-labelledby':on+'gec-b'});
  gecK.appendChild(gecDurum);gecK.appendChild(gecHata);gecK.appendChild(gecL);
  kok2.appendChild(gecK);

  /* ---- AI ile kurgula penceresi ---- */
  var dlg=el('dialog','dlg-k eap-dlg',null,{'aria-labelledby':on+'dlg-b','aria-describedby':on+'dlg-a'});
  var sheet=el('div','sheet dlg');
  var dlgB=el('h2','dlg-baslik',T('kurgula'),{id:on+'dlg-b',tabindex:'-1'});
  var dlgA=el('p','ince',T('dlg_aciklama'),{id:on+'dlg-a'});
  var amacEt=el('label','etiket',T('amac_etiket'),{'for':on+'amac'});
  var amac=el('textarea','kutu eap-amac',null,{id:on+'amac',rows:'3','aria-describedby':on+'amac-ipucu'});
  amac.maxLength=SB.SINIR.amac;
  var amacIpucu=el('p','ince',T('sinir_ipucu',{max:SB.SINIR.amac}),{id:on+'amac-ipucu'});
  var hedefF=el('fieldset','eap-hedef');
  hedefF.appendChild(el('legend','etiket',T('hedef_etiket')));
  var hedefSeg=el('div','ck-seg eap-hedef-seg');
  var radyolar=SB.HEDEF.map(function(sn,i){
    var r=el('input','eap-radyo',null,{type:'radio',name:on+'hedef',id:on+'hedef-'+sn,value:String(sn)});
    r.checked=i===1||SB.HEDEF.length===1;
    var et=el('label','eap-hedef-et',null,{'for':on+'hedef-'+sn});
    et.appendChild(r);et.appendChild(d.createTextNode(T('hedef_sn',{sn:sn})));
    hedefSeg.appendChild(et);
    return r;
  });
  hedefF.appendChild(hedefSeg);
  var tonEt=el('label','etiket',T('ton_etiket'),{'for':on+'ton'});
  var ton=el('select','kutu eap-ton',null,{id:on+'ton'});
  ton.appendChild(el('option',null,T('ton_yok'),{value:''}));
  TONLAR.forEach(function(t){ton.appendChild(el('option',null,T('ton_'+t),{value:t}))});
  var platEt=el('label','etiket',T('platform_etiket'),{'for':on+'platform'});
  var plat=el('select','kutu eap-platform',null,{id:on+'platform'});
  SB.PLATFORM.forEach(function(p){plat.appendChild(el('option',null,has.call(M.tr,'p_'+p)?T('p_'+p):p,{value:p}))});
  plat.value='genel';
  var dlgKredi=el('p','ince eap-kredi',T('kredi',{n:SB.KURGU_KREDI}));
  var ilerK=el('div','eap-ilerleme');ilerK.hidden=true;
  var prog=el('progress','ck-ilerleme',null,{max:'1','aria-label':T('analiz_ilerleme')});prog.max=1;prog.value=0;
  var ilerP=el('p','ince eap-ilerleme-metin',null,{role:'status'});
  ilerK.appendChild(prog);ilerK.appendChild(ilerP);
  var dlgHata=el('p','eap-hata',null,{role:'alert'});dlgHata.hidden=true;
  var dlgAlt=el('div','dlg-alt');
  var baslatB=dugme('btn btn-ana eap-baslat',T('baslat'));
  var durdurB=dugme('btn btn-cizgi eap-durdur',T('durdur'));durdurB.hidden=true;
  var vazgecB=dugme('btn btn-metin eap-vazgec',T('vazgec'));
  [baslatB,durdurB,vazgecB].forEach(function(b){dlgAlt.appendChild(b)});
  [dlgB,dlgA,amacEt,amac,amacIpucu,hedefF,tonEt,ton,platEt,plat,dlgKredi,ilerK,dlgHata,dlgAlt].forEach(function(x){sheet.appendChild(x)});
  dlg.appendChild(sheet);
  kok2.appendChild(dlg);
  kap.appendChild(kok2);

  /* ---- durum ---- */
  /* Elle kilitleme: son bilinen durum (s.ref) ile güncel json karşılaştırılır; elle değişen AI öğeleri kilitlenip YEREL olarak yazılır
     (adım kaydedilmez: elle değişikliğin adımını editör adim() ile zaten kaydetti). Proje değiştiyse (başka id) karşılaştırma yapılmaz. */
  function esitle(){
    if(s.yok)return;
    var p=proje(),j=nesne(p.json)?p.json:{};
    if(!s.ref||s.refId!==p.id){s.ref=j;s.refId=p.id;return}
    if(s.ref===j)return;
    var r=A.elleEsitle(s.ref,j);
    s.ref=r;
    if(r!==j&&typeof o.projeYaz==='function')o.projeYaz(r,{neden:'elle'});
  }
  /* Dışa açık guncelle: editör her elle değişiklikten sonra çağırır (önce elle kilitleme, sonra çizim). Panel içi çağrılar yalnız
     ciz() kullanır: adim() editörün değişikliği SÜRERKEN çağrılır, o anda projeYaz ile araya girmek editörün yazımını ezebilir. */
  function guncelle(){if(s.yok)return;esitle();yaz(hataP,'');ozetKaldir();ciz()}
  function ciz(){
    if(s.yok)return;
    var j=json(),n=kilitsizSay(j,A.kilitliMi),top=ogeSay(j),bos=top===0;
    revSay.textContent=bos?T('bos_proje'):T('kilitsiz',{n:n});
    yaz(revKilitli,!bos&&n===0?T('hepsi_kilitli_kisa'):'');
    // f7 inceleme: hepsi kilitliyken açıklama yalnız kilitli cümlesi ("öğe: 0" aynı bilgiyi tekrar etmez); bağlantı cümlenin hemen ardında, ayrıca açıklanmaz
    duzeltB.setAttribute('aria-describedby',on+(!bos&&n===0?'rev-kilitli':'rev-say'));
    // E8 A.3: hepsi kilitliyken Düzelt KAPANMAZ; basınca kredi harcamadan "Tümünün kilidini aç"a yönlendirir (kilitliYonlendir)
    duzeltB.disabled=!!s.calisan;
    tumunuAcB.hidden=bos||n>0;tumunuAcB.disabled=!!s.calisan;
    revKilitAlt.hidden=revKilitli.hidden;
    yineB.disabled=duzeltB.disabled;
    kurgulaB.disabled=!!s.calisan;
    if(typeof o.durumDegisti==='function')o.durumDegisti();
  }
  function mesgul(kip,acik){
    s.calisan=acik?kip:null;
    var b=kip==='kurgu'?baslatB:duzeltB;
    if(acik)b.setAttribute('aria-busy','true');else b.removeAttribute('aria-busy');
    if(kip==='kurgu'){
      baslatB.disabled=acik;durdurB.hidden=!acik;ilerK.hidden=!acik;
      [amac,ton,plat].concat(radyolar).forEach(function(x){x.disabled=acik});
      if(acik){prog.value=0;ilerP.textContent=T('analiz')}
    }else{
      revDurdurB.hidden=!acik;revNot.disabled=acik;
      ornekB.forEach(function(b){b.disabled=acik});
    }
    ciz();
  }
  function adim(onceki){
    if(s.yok||!nesne(onceki))return;
    s.acDeger=null;
    s.yigin=A.yiginKaydet(s.yigin,onceki);
    ciz();
  }
  /* Panelin kendi yazımı. Çağıran önce esitle() çalıştırmış olmalı (elle değişiklikler s.ref'e işlenmiş olur). Taban (s.ref) yazımdan
     ÖNCE yeni duruma alınır: projeYaz içinde editör guncelle() çağırırsa esitle yeni durumu elle değişiklik saymaz. */
  function yazProje(yeni,neden){
    s.ref=yeni;s.refId=proje().id;
    return typeof o.projeYaz==='function'?o.projeYaz(yeni,{neden:neden}):undefined;
  }

  /* ---- sinyal analizi ---- */
  function bilgiler(j){
    var L=typeof o.klipBilgileri==='function'?o.klipBilgileri():null,kul=A.gorselKullanim(j),out=[];
    (Array.isArray(L)?L:[]).forEach(function(b){
      if(!nesne(b)||typeof b.kaynak!=='string')return;
      var c={};for(var k in b)if(has.call(b,k))c[k]=b[k];
      if(c.tur==='gorsel'&&has.call(kul,c.kaynak))c.kullanim=kul[c.kaynak];
      out.push(c);
    });
    return out;
  }
  function turHarita(L){var h={};L.forEach(function(b){if(b.tur==='video'||b.tur==='gorsel')h[b.kaynak]=b.tur});return h}
  function analiz(L,kip){
    var ac=typeof AbortController==='function'?new AbortController():null;
    s.analizAc=ac;
    return Sn.analizHepsi(L,{signal:ac?ac.signal:undefined,yenile:o.yenile,onbellek:s.onbellek,
      ilerleme:function(oran){if(s.analizAc===ac&&kip==='kurgu')prog.value=Math.max(0,Math.min(1,oran))}
    }).then(function(oz){
      if(s.analizAc===ac)s.analizAc=null;
      if(ac&&ac.signal.aborted)return Promise.reject({kod:'iptal'});
      return oz;
    },function(x){
      if(s.analizAc===ac)s.analizAc=null;
      return Promise.reject(x);
    });
  }
  function analizSonu(x){return nesne(x)&&x.kod==='iptal'?{durum:'iptal'}:{durum:'hata',hata:{error:'genel'}}}

  /* ---- AI sonucu ---- */
  function uyarilariYaz(kodlar,sinyalUyari){
    bosalt(uyariL);
    var gor={};
    var ekle=function(m){if(!m||gor[m])return;gor[m]=1;uyariL.appendChild(el('li',null,m))};
    (kodlar||[]).forEach(function(k){if(nesne(A.M)&&has.call(A.M.tr,'u_'+k))ekle(A.uyariMetin(k,dil))});
    (sinyalUyari||[]).forEach(function(u){if(nesne(u)&&typeof u.kod==='string'&&nesne(Sn.M)&&has.call(Sn.M.tr,u.kod))ekle(Sn.uyariMetni(u.kod,dil))});
    uyariK.hidden=!uyariL.firstChild;
  }
  function gbAc(kip){
    s.gb={durum:'acik',kip:kip,puan:0};
    [gbIyi,gbKotu].forEach(function(b){b.disabled=false;b.setAttribute('aria-pressed','false')});
    gbNot.disabled=false;gbNot.value='';gbNot.removeAttribute('aria-invalid');
    gbSayac.className='ince eap-gb-sayac';gbSayac.textContent=T('gb_sayac',{n:0,max:SB.GERI_NOT});
    gbGonder.disabled=true;gbGonder.hidden=false;gbGonder.removeAttribute('aria-busy');
    yaz(gbDurum,'');yaz(gbHata,'');
    gbK.hidden=false;sonucK.hidden=false;
  }
  function bitir(kip,r,L,hataKutusu){
    if(s.yok)return;
    mesgul(kip,false);
    // kaux4 (VE-2): kredi düştüyse üst çubuktaki hap ve balon (Video+Görsel satırı) bir kez tazelenir (hak-cip.js smcHak.tazele; sürerken aynı söz)
    var HK=kok&&kok.smcHak,hakTaze=function(){if(HK&&typeof HK.tazele==='function')HK.tazele()};
    if(r.durum==='tamam'){
      hakTaze(); // sunucu başarılı döndü (kredi düştü)
      var once=json(),u=A.uygula(once,r.yanit,{kip:kip,ozet:r.ozet.klipler,tur:turHarita(L)});
      // f10 inceleme: sunucu başarılı döndü (kredi düştü) ama yanıt uygulanamadı: bakiye yenilenir, hata öbür hatalar gibi gösterilir
      if(u.hata){
        if(nesne(r.yanit.kredi)&&typeof o.krediYenile==='function')o.krediYenile(r.yanit.kredi);
        hataGoster(kip,u.hata,hataKutusu);
        return;
      }
      adim(once);
      yazProje(u.proje,kip==='kurgu'?'ai_kurgu':'ai_revize');
      // UX adım 4 (E4): editörün yazdığı son hâl (e2 alanları korunmuş) ile AI öncesi karşılaştırılır
      var fark=farkBul(once,json()),oz=farkMetin(fark,dil);
      uyarilariYaz(u.uyari,r.ozet.uyarilar);
      if(nesne(r.yanit.kredi)&&typeof o.krediYenile==='function')o.krediYenile(r.yanit.kredi);
      gbAc(kip);
      ozetYaz(oz,fark);
      if(typeof o.sonucGoster==='function')o.sonucGoster(kip,fark);
      if(kip==='kurgu'){dlgKapat();yaz(kurguHataP,'')}else{revNot.value='';yaz(hataP,'');gorselGizle()}
      // tek duyuru: tamam iletisi + özet birlikte; görünür durum satırı kısa kalır (özet sonuç alanında görünür)
      var tm=T(kip+'_tamam');
      yaz(durumP,duyurF?tm:tm+' '+oz);
      if(duyurF)duyurF(tm+' '+oz);
      ciz();
      return;
    }
    // istek sunucuya gittiyse ve yanıt uygulanmadıysa (eski / iptal) kredi düşmüş olabilir: bakiye yeniden okunur
    if(r.gitti&&(r.durum==='eski'||r.durum==='iptal')){if(typeof o.krediYenile==='function')o.krediYenile(null);hakTaze()} // kaux4 inceleme: hap da
    if(r.durum==='iptal'){bildir(A.hataMetin({error:'iptal'},dil));return}
    var h=r.durum==='hata'?r.hata:{error:r.durum};
    if(nesne(h)&&h._s===402&&typeof h.error!=='string'){var c={error:'kredi'};for(var k in h)if(has.call(h,k)&&k!=='error')c[k]=h[k];h=c}
    if(nesne(h)&&h.error==='kredi'&&typeof o.krediYenile==='function')o.krediYenile(null);
    hataGoster(kip,h,hataKutusu);
  }
  function hataGoster(kip,h,hataKutusu){
    // f9 (25.12): istek sürerken yazılan "AI düzeltmeyi hazırlıyor…" durum satırı hata gelince kalmaz (hata ile çelişiyordu)
    yaz(durumP,'');
    var m=A.hataMetin(h,dil,kip);
    yaz(hataKutusu,m);
    // f7 inceleme: pencere kapalıyken gelen kurgu hatası gizli sekmede kalmaz: önce AI bölümü açılır, sonra (görünürken) yazılır
    if(kip==='kurgu'&&!s.dlgAcik){if(typeof o.sekmeAc==='function')o.sekmeAc();yaz(kurguHataP,m)}
  }

  /* ---- E3: AI ile kurgula ---- */
  function notOku(){
    var hedef=null;
    radyolar.forEach(function(r){if(r.checked)hedef=Number(r.value)});
    var n={hedef_sn:hedef,platform:plat.value||'genel'};
    if(amac.value)n.amac=amac.value;
    if(ton.value)n.ton=T('ton_'+ton.value);
    return n;
  }
  /* Analiz sürerken editör düzenlemeye açıktır: analiz başında alınan imza istekten önce karşılaştırılır; proje değiştiyse istek
     hiç gönderilmez ("eski", kredi düşmez). İstek sürerken değişiklik denetleyicinin yerelSurumAl kontrolüyle yakalanır. */
  function istekGonder(oz,govdeKur){
    var g2=proje(),g=govdeKur(g2);
    if(!g.ok)return {durum:'hata',hata:g.hata};
    return den.calistir({projeId:g2.id,govde:g.govde,yerelSurumAl:imza}).then(function(r){r.ozet=oz;r.gitti=true;return r});
  }
  function kurguBaslat(){
    if(s.yok||s.calisan)return;
    yaz(dlgHata,'');yaz(kurguHataP,'');
    esitle();
    var nh=A.notHazirla(notOku(),true);
    if(!nh.ok){yaz(dlgHata,A.hataMetin(nh.hata,dil));return}
    var L=bilgiler(json());
    if(!L.length){yaz(dlgHata,T('bos_proje'));return}
    s.sonNot={platform:nh.not.platform};
    if(nh.not.amac)s.sonNot.amac=nh.not.amac;
    if(nh.not.ton)s.sonNot.ton=nh.not.ton;
    var bas=imza();
    mesgul('kurgu',true);
    analiz(L,'kurgu').then(function(oz){
      if(!oz.klipler.length)return {durum:'hata',hata:{error:'ozet_eksik'}};
      if(imza()!==bas)return {durum:'eski'};
      prog.value=1;ilerP.textContent=T('istek_gidiyor');
      return istekGonder(oz,function(g2){return A.kurguGovde(g2.surum,nh.not,oz.klipler)});
    },analizSonu).then(function(r){bitir('kurgu',r,L,dlgHata)});
  }

  /* ---- E4: AI ile düzelt ---- */
  /* atla: "Yine de gönder" (görüntü düzenlemesi uyarısı geçilir). Uyarıda istek gönderilmez, kredi düşmez. */
  function revizeBaslat(atla){
    if(s.yok||s.calisan)return;
    yaz(hataP,'');
    esitle();
    if(kilitsizSay(json(),A.kilitliMi)===0){kilitliYonlendir();return}
    var ist=revNot.value;
    if(!A.duz(ist)){gorselGizle();yaz(hataP,A.hataMetin({error:'bad_input',field:'istek'},dil));revNot.focus();return}
    if(atla!==true&&gorselMi(ist)){gorselGoster(true);return}
    gorselGizle();
    var L=bilgiler(json());
    if(!L.length){yaz(hataP,T('bos_proje'));return}
    var bas=imza();
    mesgul('revize',true);
    bildir(T('analiz'));
    analiz(L,'revize').then(function(oz){
      if(imza()!==bas)return {durum:'eski'};
      var ku=A.kurguCikar(json(),oz.klipler);
      if(ku.hata)return {durum:'hata',hata:ku.hata};
      bildir(T('revize_gidiyor'));
      return istekGonder(oz,function(g2){return A.revizeGovde(g2.surum,ist,s.sonNot,oz.klipler,ku.kurgu)});
    },analizSonu).then(function(r){bitir('revize',r,L,hataP)});
  }

  /* E8 A.3: AI'ın değiştirebileceği öğe yok. İstek gönderilmez, kredi düşmez; açıklama düğme satırının hemen altında (revKilitli),
     odak "Tümünün kilidini aç"a gider. Proje boşsa (öğe yok) boş proje hatası. */
  function kilitliYonlendir(){
    gorselGizle();ciz();
    if(ogeSay(json())===0){yaz(hataP,T('bos_proje'));return}
    if(duyurF)duyurF(T('hepsi_kilitli'));
    if(!tumunuAcB.hidden&&!tumunuAcB.disabled)tumunuAcB.focus();
  }
  function gorselGizle(){revGorsel.hidden=true}
  /* duyur: Düzelt'e basıldığında uyarı ekran okuyucuya da söylenir (yazarken yalnız görünür, her tuşta okunmaz) */
  function gorselGoster(duyur){
    revGorsel.hidden=false;
    if(duyur&&duyurF)duyurF(T('gorsel_uyari'));
  }
  function revNotDegisti(){
    s.acDeger=null;
    yaz(hataP,'');
    if(gorselMi(revNot.value))gorselGoster(false);else gorselGizle();
  }
  function ornekSec(b){
    if(revNot.disabled)return;
    revNot.value=b.textContent;
    yaz(hataP,'');gorselGizle();
    revNot.focus();
  }
  /* E8 "Tümünün kilidini aç": kilitliListe'deki her öğe (kullanıcı öğeleri, kilitli AI öğeleri, kilitli geçişler) kilitAc ile açılır.
     Kilit kuralı (kilitliMi) değişmez; tek geri al adımıdır (Ctrl/⌘+Z tümünü geri kilitler). Odak istek kutusuna gider; kutu
     açılıştan beri değişmediyse oradaki Ctrl/⌘+Z de bu adımı geri alır (s.acDeger, tusDinle). */
  function tumunuAc(){
    if(s.yok||s.calisan)return;
    esitle();
    var j=json(),x=j;
    A.kilitliListe(j).forEach(function(it){x=A.kilitAc(x,it.tur,it.i)});
    if(x===j)return;
    yaz(hataP,'');
    adim(j);ozetKaldir();yazProje(x,'kilit');ciz();
    bildir(T('tumu_acildi',{n:kilitsizSay(json(),A.kilitliMi)}));
    if(!revNot.disabled){revNot.focus();s.acDeger=revNot.value}
  }

  /* uçuştaki analiz ve AI isteğini durdurur (İptal, pencere kapanışı, kapat, yokEt) */
  function durdur(){
    if(s.analizAc){var ac=s.analizAc;s.analizAc=null;ac.abort()}
    var p=proje();
    if(p.id!=null)den.iptal(p.id);
  }

  /* ---- pencere: aç / kapat / Esc / odak tuzağı ---- */
  function odaklanabilir(){
    var r=radyolar.filter(function(x){return x.checked})[0]||radyolar[0];
    return [amac,r,ton,plat,baslatB,durdurB,vazgecB].filter(function(x){return x&&!x.hidden&&!x.disabled});
  }
  function dlgAc(tetik){
    if(s.yok||s.dlgAcik)return;
    s.dlgTetik=tetik||d.activeElement||null;
    yaz(dlgHata,'');
    if(typeof dlg.showModal==='function')dlg.showModal();else{dlg.hidden=false;dlg.setAttribute('open','')}
    s.dlgAcik=true;
    (s.calisan==='kurgu'?durdurB:amac).focus();
  }
  function dlgKapat(odaksiz){
    if(!s.dlgAcik)return;
    if(s.calisan==='kurgu')durdur();
    s.dlgAcik=false;
    if(typeof dlg.close==='function'&&dlg.open)dlg.close();else{dlg.hidden=true;dlg.removeAttribute('open')}
    var t=s.dlgTetik;s.dlgTetik=null;
    if(!odaksiz&&t&&typeof t.focus==='function'&&t.isConnected!==false)t.focus();
  }
  dlg.addEventListener('keydown',function(ev){
    if(ev.key==='Escape'||ev.key==='Esc'){ev.preventDefault();dlgKapat();return}
    if(ev.key!=='Tab')return;
    var L=odaklanabilir();
    if(!L.length)return;
    var i=L.indexOf(d.activeElement),son=L.length-1;
    if(ev.shiftKey&&(i<=0)){ev.preventDefault();L[son].focus()}
    else if(!ev.shiftKey&&(i===son||i<0)){ev.preventDefault();L[0].focus()}
  });
  dlg.addEventListener('cancel',function(ev){ev.preventDefault();dlgKapat()});
  vazgecB.addEventListener('click',function(){dlgKapat()});

  /* ---- geri al / yinele ---- */
  function geriAl(){
    if(s.yok||s.calisan)return false;
    esitle();
    var r=A.geriAl(s.yigin,json());
    if(!r.durum)return false;
    s.acDeger=null;
    s.yigin=r.yigin;ozetKaldir();yazProje(r.durum,'geri');ciz();bildir(T('geri_alindi'));
    return true;
  }
  function yinele(){
    if(s.yok||s.calisan)return false;
    esitle();
    var r=A.yinele(s.yigin,json());
    if(!r.durum)return false;
    s.acDeger=null;
    s.yigin=r.yigin;ozetKaldir();yazProje(r.durum,'yinele');ciz();bildir(T('yinelendi'));
    return true;
  }
  function tusDinle(ev){
    if(s.yok||s.dlgAcik)return;
    var k=kisayol(ev);
    if(!k)return;
    // metin alanında tarayıcının kendi geri alması çalışır; tek istisna: "Tümünün kilidini aç"tan hemen sonra, istek kutusu değişmemişken
    if(metinAlaniMi(ev.target)&&!(k==='geri'&&ev.target===revNot&&s.acDeger!==null&&revNot.value===s.acDeger))return;
    // yalnız işlem gerçekten yapıldıysa tarayıcının / editörün kısayolu yutulur
    if(k==='geri'?geriAl():yinele())ev.preventDefault();
  }
  d.addEventListener('keydown',tusDinle);

  /* ---- kilit rozeti ---- */
  function kilitDegis(tur,i){
    if(s.yok||s.calisan)return;
    esitle();
    var j=json(),L=tur==='metin'?j.metinler:j.klipler,x=Array.isArray(L)?L[i]:null;
    if(!nesne(x))return;
    var kilitli=tur==='gecis'?!!(nesne(x.ai)&&nesne(x.ai.gecis)&&x.ai.gecis.kilit===true):A.kilitliMi(x);
    var yeni=kilitli?A.kilitAc(j,tur,i):A.kilitle(j,tur,i);
    if(yeni===j)return;
    adim(j);ozetKaldir();yazProje(yeni,'kilit');ciz();bildir(T(kilitli?'kilit_acildi':'kilitlendi'));
  }
  function rozet(oge,tur,i){
    tur=tur==='metin'||tur==='gecis'?tur:'klip';
    var hedef=tur==='gecis'?(nesne(oge)&&nesne(oge.ai)&&nesne(oge.ai.gecis)?oge.ai.gecis:null):(nesne(oge)?oge:null);
    if(!hedef){var bos=el('span','eap-rozet-yok');bos.hidden=true;return bos}
    var kullanici=tur!=='gecis'&&!nesne(hedef.ai),kilitli=kullanici||(tur==='gecis'?hedef.kilit===true:hedef.ai.kilit===true);
    var etiket=kullanici?T('rozet_kullanici'):T(kilitli?'rozet_ac':'rozet_kilitle');
    var b=dugme('eap-rozet'+(kilitli?' eap-rozet-kilitli':'')+(kullanici?' eap-rozet-kullanici':''),null,
      {'aria-pressed':kilitli?'true':'false','aria-label':etiket,title:etiket,'data-tur':tur,'data-i':String(i)});
    if(kilitli)b.appendChild(kilitIkon());
    if(!kullanici)b.appendChild(el('span','eap-rozet-ai',T('rozet_ai'),{'aria-hidden':'true'}));
    b.addEventListener('click',function(ev){if(ev&&ev.stopPropagation)ev.stopPropagation();kilitDegis(tur,i)});
    return b;
  }
  /* PUT'tan hemen önce: son bilinen durumla karşılaştırıp elle değişen AI öğelerini kilitler; kaydedilecek json'u döndürür. */
  function kaydetOncesi(j){
    if(s.yok||!nesne(j))return j;
    var id=proje().id,r=s.ref&&s.ref!==j&&s.refId===id?A.elleEsitle(s.ref,j):j;
    s.ref=r;s.refId=id;ciz();
    return r;
  }

  /* ---- sürüm geçmişi ---- */
  function gecmisAcKapa(){
    var ac=gecK.hidden;
    gecK.hidden=!ac;gecB.setAttribute('aria-expanded',ac?'true':'false');
    if(ac)gecmisYukle();
  }
  function gecmisYukle(){
    var p=proje(),bilet=++s.gecBilet;
    bosalt(gecL);yaz(gecHata,'');gecDurum.textContent=T('gecmis_yukleniyor');
    Promise.resolve(A.gecmisListe(o.istek,p.id)).then(function(j){
      if(bilet!==s.gecBilet||s.yok)return;
      if(!basariliMi(j)||!Array.isArray(j.gecmis)){gecDurum.textContent='';yaz(gecHata,A.hataMetin(j,dil));return}
      var satirlar=j.gecmis.slice(0,SB.GECMIS);
      gecDurum.textContent=satirlar.length?'':T('gecmis_bos');
      satirlar.forEach(satirCiz);
    },function(){if(bilet===s.gecBilet&&!s.yok){gecDurum.textContent='';yaz(gecHata,A.hataMetin({_s:0},dil))}});
  }
  function satirCiz(r){
    if(!nesne(r)||!Number.isSafeInteger(r.surum))return;
    var li=el('li','eap-gecmis-satir');
    var bilgi=el('div','eap-gecmis-bilgi');
    bilgi.appendChild(el('span','eap-gecmis-ad',T('gecmis_satir',{s:r.surum})));
    if(typeof r.created_at==='string')bilgi.appendChild(el('time','ince',tarihMetin(r.created_at,dil),{datetime:r.created_at}));
    if(typeof r.kip==='string'&&KIPLER.indexOf(r.kip)>=0)bilgi.appendChild(el('span','ince eap-gecmis-kip',T('kip_'+r.kip)));
    if(typeof r.boyut==='number'&&r.boyut>0)bilgi.appendChild(el('span','ince',T('boyut_kb',{kb:Math.max(1,Math.round(r.boyut/1024))})));
    li.appendChild(bilgi);
    var simdiki=typeof o.kayitliSurumAl==='function'?o.kayitliSurumAl():null;
    if(r.surum===simdiki){li.appendChild(el('span','ince eap-gecmis-simdiki',T('gecmis_simdiki')));gecL.appendChild(li);return}
    var donB=dugme('btn btn-cizgi btn-kucuk eap-don',T('don'),{'aria-expanded':'false'});
    var onay=el('div','eap-onay',null,{role:'group'});onay.hidden=true;
    var soruId=on+'don-'+r.surum;
    onay.setAttribute('aria-labelledby',soruId);
    onay.appendChild(el('p','eap-onay-soru',T('don_soru'),{id:soruId}));
    var evet=dugme('btn btn-ana btn-kucuk eap-don-evet',T('don_evet'));
    var hayir=dugme('btn btn-metin btn-kucuk eap-don-hayir',T('vazgec'));
    var sira=el('div','eap-sira');sira.appendChild(evet);sira.appendChild(hayir);onay.appendChild(sira);
    donB.addEventListener('click',function(){
      [].slice.call(gecL.children).forEach(function(x){if(x!==li)onayKapat(x)});
      onay.hidden=false;donB.setAttribute('aria-expanded','true');evet.focus();
    });
    hayir.addEventListener('click',function(){onay.hidden=true;donB.setAttribute('aria-expanded','false');donB.focus()});
    evet.addEventListener('click',function(){surumeDon(r.surum,evet,li)});
    li._onay={onay:onay,don:donB};
    li.appendChild(donB);li.appendChild(onay);
    gecL.appendChild(li);
  }
  function onayKapat(li){if(li&&li._onay){li._onay.onay.hidden=true;li._onay.don.setAttribute('aria-expanded','false')}}
  function surumeDon(surum,b,li){
    if(s.yok||s.calisan||b.disabled)return;
    var p=proje();
    b.disabled=true;b.setAttribute('aria-busy','true');yaz(gecHata,'');
    Promise.resolve(A.gecmisOku(o.istek,p.id,surum)).then(function(j){
      if(s.yok)return;
      if(!basariliMi(j)||!nesne(j.json)){yaz(gecHata,A.hataMetin(j,dil));return}
      esitle();
      var once=json(),ref=s.ref,refId=s.refId;
      return Promise.resolve(yazProje(j.json,'gecmis')).then(function(y){
        if(s.yok)return;
        // editör yazımı reddetti: proje değişmedi, taban eski haline döner, geri al yığınına adım eklenmez
        if(cakismaMi(y)){s.ref=ref;s.refId=refId;yaz(gecHata,A.hataMetin({_s:409},dil));ciz();return}
        adim(once);ozetKaldir();
        onayKapat(li);
        bildir(T('dondu',{s:surum}));
      });
    },function(){if(!s.yok)yaz(gecHata,A.hataMetin({_s:0},dil))}).then(function(){
      b.disabled=false;b.removeAttribute('aria-busy');
    });
  }

  /* ---- geri bildirim (sonuç başına tek sefer) ---- */
  function gbPuan(p){
    if(s.gb.durum!=='acik')return;
    s.gb.puan=p;
    gbIyi.setAttribute('aria-pressed',p===1?'true':'false');
    gbKotu.setAttribute('aria-pressed',p===-1?'true':'false');
    gbGonder.disabled=false;
  }
  function gbGonderF(){
    if(s.yok||s.gb.durum!=='acik'||!s.gb.puan)return;
    var p=proje(),g={kip:s.gb.kip,puan:s.gb.puan},nt=gbNot.value;
    if(A.duz(nt))g.not=nt;
    s.gb.durum='gonderiliyor';
    gbGonder.disabled=true;gbGonder.setAttribute('aria-busy','true');yaz(gbHata,'');
    Promise.resolve(A.geriBildirim(o.istek,p.id,g)).then(function(j){
      if(s.yok)return;
      gbGonder.removeAttribute('aria-busy');
      if(basariliMi(j)){
        s.gb.durum='gonderildi';
        [gbIyi,gbKotu].forEach(function(x){x.disabled=true});
        gbNot.disabled=true;gbGonder.hidden=true;
        yaz(gbDurum,T('gb_tesekkur'));
        return;
      }
      s.gb.durum='acik';gbGonder.disabled=false;
      yaz(gbHata,A.hataMetin(j,dil));
    },function(){
      if(s.yok)return;
      s.gb.durum='acik';gbGonder.disabled=false;gbGonder.removeAttribute('aria-busy');
      yaz(gbHata,A.hataMetin({_s:0},dil));
    });
  }

  /* ---- olaylar ---- */
  kurgulaB.addEventListener('click',function(){dlgAc(kurgulaB)});
  /* UX adım 4 (E4): AI bölümünü açar, odak bölümün kurgu düğmesine (iş sürerken düğme kapalıysa bölüm başlığına) gider; pencere açılmaz */
  aiGitB.addEventListener('click',function(){
    if(s.yok)return;
    if(typeof o.sekmeAc==='function')o.sekmeAc();
    (kurgulaB.disabled?kurguB:kurgulaB).focus();
  });
  baslatB.addEventListener('click',kurguBaslat);
  durdurB.addEventListener('click',durdur);
  duzeltB.addEventListener('click',function(){revizeBaslat(false)});
  yineB.addEventListener('click',function(){revizeBaslat(true)});
  tumunuAcB.addEventListener('click',tumunuAc);
  ozetGitB.addEventListener('click',function(){if(!s.yok&&typeof o.metinGoster==='function')o.metinGoster()});
  revNot.addEventListener('input',revNotDegisti);
  ornekB.forEach(function(b){b.addEventListener('click',function(){ornekSec(b)})});
  revDurdurB.addEventListener('click',durdur);
  gecB.addEventListener('click',gecmisAcKapa);
  gbIyi.addEventListener('click',function(){gbPuan(1)});
  gbKotu.addEventListener('click',function(){gbPuan(-1)});
  gbGonder.addEventListener('click',gbGonderF);
  gbNot.addEventListener('input',function(){
    var n=Array.from(gbNot.value).length,fazla=n>SB.GERI_NOT;
    gbSayac.textContent=T('gb_sayac',{n:n,max:SB.GERI_NOT});
    gbSayac.className='ince eap-gb-sayac'+(fazla?' eap-gb-sayac-fazla':'');
    if(fazla)gbNot.setAttribute('aria-invalid','true');else gbNot.removeAttribute('aria-invalid');
  });

  s.ref=json();s.refId=proje().id;
  ciz();

  return {
    ac:function(){dlgAc(kurgulaB)},
    kapat:function(){dlgKapat();durdur()},
    geriAl:geriAl,
    yinele:yinele,
    /* E6a: editörün çizelge araç çubuğu Geri al / Yinele düğmelerini panel yığınına göre açar/kapatır */
    durum:function(){
      var ac=!s.yok&&!s.calisan;
      return {geri:ac&&A.geriAlinabilir(s.yigin),yinele:ac&&A.yinelenebilir(s.yigin)};
    },
    kaydetOncesi:kaydetOncesi,
    rozet:rozet,
    adim:adim,
    guncelle:guncelle,
    /* proje yeniden yüklendi / başka proje açıldı: elle karşılaştırma tabanı ve geri al yığını sıfırlanır (eski taban yanlış kilit üretmesin) */
    sifirla:function(){
      if(s.yok)return;
      durdur();
      s.ref=json();s.refId=proje().id;s.yigin=A.yiginYeni(SB.YIGIN);ozetKaldir();
      if(!gecK.hidden)gecmisYukle();
      ciz();
    },
    /* başarılı PUT sonrası: açık geçmiş listesi yeniden okunur ("şu anki kayıt" işareti kayitliSurumAl'a göre yenilenir) */
    kaydedildi:function(){if(!s.yok&&!gecK.hidden)gecmisYukle()},
    yokEt:function(){
      if(s.yok)return;
      durdur();dlgKapat(true);
      s.yok=true;s.gecBilet++;
      d.removeEventListener('keydown',tusDinle);
      if(kok2.parentNode)kok2.parentNode.removeChild(kok2);
    }
  };
}

var P={M:M,metin:metin,kur:kur,gorselMi:gorselMi,kilitsizSay:kilitsizSay,metinAlaniMi:metinAlaniMi,kisayol:kisayol,cakismaMi:cakismaMi,tarihMetin:tarihMetin,
  farkBul:farkBul,farkMetin:farkMetin};
if(kok)kok.smcEditorAIPanel=P;
if(typeof module==='object'&&module.exports){module.exports=P}
})(typeof window!=='undefined'?window:null);
