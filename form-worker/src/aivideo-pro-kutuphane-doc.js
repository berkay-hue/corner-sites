// F19-4 (plan §2.2 b): kp1 sahne kabuğundaki elle çizilmiş y.pro kütüphanesinin belgesi.
// Kütüphane apps/smc-sahne/public/kp1.html içine gömülüdür (LLM onu değiştiremez); bu dosya yalnız belgedir.
// PRO_DOC, yönetmen (F19-5/6) sahne istemine eklenecek kısa API metnidir: kod parçası değil, sözleşmedir.
// Eşleme testi (aivideo-pro-kutuphane.test.mjs): kp1'deki PRO anahtarları = PRO_AD + PRO_LISTE, karakter/ifade/geçiş
// adları kp1 tablolarıyla aynı ve PRO_DOC kabuğun YASAK_SOZ sözcüklerinden hiçbirini içermez.
// F19-11: beta biçimler için burc / burcIzgara / ilkGor / mum işlevleri ile burclar / motifler listeleri (BURC_AD, MOTIF_AD eşlenir).
// vpux43 (kp1?v=3): anlatı primitifleri saat / zamanCizgisi / ortam ve ortamlar listesi (ORTAM_AD eşlenir); PRO_KABUK_V 3.
// vpux45 (kp1?v=4, yalnız ekleme): zamanCizgisi dönüşüne alt ve saat (hap yuvası), o.saat ile hapı kendisi yuvaya çizer (canlı ilk koşu: sahne
// kodunun koyduğu hap 3 tur zaman çizgisinin üstüne bindi). kp1 ölçümüne kontrast, saat/zaman çizgisi çakışması ve kapanış hiyerarşisi
// sayaçları girdi (yalnız sayaç; aivideo-pro-kapi.js okur). v3 işleri aynı dosyada aynı pikseli verir.
// Bağımsız modül: hiçbir şey içe aktarmaz, Worker'a bağlanmaz (F19-5'te istem modülü içe aktarır).

export const PRO_KABUK = "kp1";
// vpux213 (Y6): kabuk sürümü. İstemci kabuğu https://smc-sahne.pages.dev/kp1?v=4 adresinden yükler (assets/aivideo-pro.js KAYNAK; parite
// testi aivideo-pro-liste.test.mjs). Yeni iş girdi.kabuk = PRO_KABUK_KAYIT yazar; kp1 değişen faz bu sayıyı da artırır, eski işin kaydı
// eski sürümü gösterir (Projeler açılışında "yeniden çizilemiyor" kararı istemcide).
export const PRO_KABUK_V = "6";   // video3 kp6: v=6 balon, kaynak satırı, karakter ve veri çizimi düzeltmeleri + pro.kabuk işaretli sahnede hazırlık; v=5/4/3/2 işleri aynı dosyada oynar
export const PRO_KABUK_KAYIT = `${PRO_KABUK}?v=${PRO_KABUK_V}`;
// video3 F2: kabuk sürümünü bildirmeyen (önbellekteki eski sayfa) ya da v5'ten eski bildiren istemcinin işi bu kayıtla açılır; belge, sahne verisi ve
// istemler o işte bayt bayt v4 dönemindeki gibidir. Geri alma: kabukSec yalnız PRO_KABUK_ESKI döndürür (istemci ve kp1 yeni sürümde kalır).
export const PRO_KABUK_ESKI = `${PRO_KABUK}?v=4`;
export const PRO_KUTUPHANE_SURUM = "pro4";
const KABUK_V_RE = /^kp1\?v=([0-9]{1,4})$/;
// kayıtlı ya da bildirilen kabuğun sürüm sayısı (girdi.kabuk dizgisi; başka her değer 0)
export const kabukNo = k => { const m = typeof k === "string" ? KABUK_V_RE.exec(k) : null; return m ? Number(m[1]) : 0; };
// v5 eklerini tanıyor mu
export const kabukYeni = k => kabukNo(k) >= 5;
// istemcinin bildirdiği kabuk → işe yazılacak kayıt. Sunucunun bildiğinden yeni sürüm bu sürüme iner; bozuk değer hata vermez (eski belge).
// video3 kp6: v5 bildiren sayfa (önbellekte kalan istemci) v5 kaydı alır; kayıt istemcinin gerçekten yüklediği kabuğu söyler
export const kabukSec = k => (kabukYeni(k) ? `${PRO_KABUK}?v=${Math.min(kabukNo(k), Number(PRO_KABUK_V))}` : PRO_KABUK_ESKI);
// iş satırı → kayıtlı kabuk yeni mi (girdi JSON'u; bozuk ya da saklama sonrası boş girdi: eski)
export const isKabukNo = is => { try { return kabukNo(JSON.parse(is?.girdi ?? "null")?.kabuk); } catch { return 0; } };
export const isKabukYeni = is => isKabukNo(is) >= 5;

// y.pro işlevleri (kp1 PRO nesnesindeki sırayla)
export const PRO_AD = Object.freeze(["karakter", "balon", "kafes", "kapak", "sohbet", "skor", "gecis", "burc", "burcIzgara", "ilkGor", "mum", "saat", "zamanCizgisi", "ortam"]);
// y.pro salt okunur ad listeleri
export const PRO_LISTE = Object.freeze(["karakterler", "ifadeler", "gecisler", "burclar", "motifler", "ortamlar"]);

export const PRO_KARAKTER = Object.freeze(["ada", "arda", "beren", "can", "deniz", "ece", "emre", "kaan", "lale", "mert", "nil", "ozan", "selin", "tuna", "yaren", "zeynep"]);
export const PRO_IFADE = Object.freeze(["notr", "mutlu", "gulen", "uzgun", "saskin", "kizgin", "dusunceli", "utangac"]);
export const PRO_GECIS = Object.freeze(["perde", "iris", "serit", "capraz", "solma", "nokta"]);
// F19-11 (beta): burç sırası koc..balik (0..11), algı resmi motifleri (0..9)
export const PRO_BURC = Object.freeze(["koc", "boga", "ikizler", "yengec", "aslan", "basak", "terazi", "akrep", "yay", "oglak", "kova", "balik"]);
export const PRO_MOTIF = Object.freeze(["kus", "balik", "kalp", "ay", "yildiz", "goz", "agac", "ev", "kedi", "yuz"]);
// vpux43: mekân arka düzlemleri (kp1 ORTAM_AD sırası)
export const PRO_ORTAM = Object.freeze(["masa", "ofis", "ev", "kafe", "sahne", "sehir"]);

export const PRO_DOC = `y.pro: elle çizilmiş vektör kütüphane (yalnız kp1). Dış görsel yok; aynı tohum aynı kareyi verir.
Her işlev c ilk argümandır, ölçüler 1080x1920 piksel; renkler palet rolü (bg, fg, vurgu, ikincil, vurguMetin, vurguUstu, soluk) ya da #rrggbb.
Yanlış argümanda çizmez ve undefined döner; başarıda dondurulmuş kutu döner. Kütüphane kendi metnini yazmaz: yalnız verdiğin dizgileri çizer.
o.ilerleme 0..1 giriş animasyonudur (verilmezse 1 = tam görünür).

y.pro.karakter(c, kim, x, y, boy, o) -> {x, y, w, h, basX, basY, agizX, agizY, r}
  Düz çizim insan figürü; (x, y) ayak ortası, boy toplam yükseklik. kim: y.pro.karakterler içinden ad ya da 0..15 tamsayı.
  o: ifade (y.pro.ifadeler; varsayılan notr), t (saniye: göz kırpma, nefes, konuşma), konus (true: ağız oynar),
     ayna (true: sola bakar), renk (gömlek rengi), ilerleme.
  Karakterler: ${PRO_KARAKTER.join(", ")}.
  İfadeler: ${PRO_IFADE.join(", ")}.

y.pro.balon(c, yazi, x, y, o) -> {x, y, w, h}
  Konuşma balonu; kuyruk (x, y) noktasını gösterir (ör. karakterin agizX/agizY değeri). En çok 4 satır.
  o: tur (konusma | dusunce | bagir), konum (ust | alt; balon noktanın üstünde ya da altında), yon (sag | sol),
     genislik, boyut, agirlik, renk (dolgu; varsayılan fg), yaziRenk, ilerleme.

y.pro.kafes(c, sutun, satir, o) -> [{x, y, w, h, i}, ...]
  Hücre ızgarası; sutun ve satir 1..4 tamsayı, toplam en çok 16 hücre (ör. 2x2, 3x3, 3x4, 4x4). Hücreler sırayla belirir.
  o: alan {x, y, w, h} (varsayılan güvenli alan), bosluk, r (köşe), dolgu, renkler (hücre başına), secili (vurgulanan hücre no),
     vurgu, etiketler (hücre başına kısa dizgi ya da sayı), yaziRenk, ilerleme.
  Dönen hücre kutularının içine karakter, sayı ya da ikon çizilebilir.

y.pro.kapak(c, baslik, t, o) -> {x, y, w, h}
  Tam kare kapak / başlık kartı: zemin, çapraz şerit, daireler, ortada büyük başlık. t saniye (giriş ve hafif hareket).
  o: ust (küçük hap etiket), alt (alt yazı), zemin, renk (vurgu), yaziRenk, boyut, maxGenislik.

y.pro.sohbet(c, mesajlar, t, o) -> {x, y, w, h}
  Telefon mesajlaşma ekranı; en çok 12 mesaj. mesajlar: dizgi ya da {yazi, ben (true: sağ, vurgu renkli), zaman (saniye)}.
  Dizgi mesajlar sırayla gelir (çift sıra karşı taraf, tek sıra ben). t ilerledikçe mesajlar zamanında belirir, önce yazıyor noktaları.
  o: alan {x, y, w, h}, baslik (üst çubuktaki ad), kim (avatar karakteri), zemin, benRenk, yaziyor (false: noktalar yok),
     aralik (mesajlar arası saniye, varsayılan 0.9), boyut.

y.pro.skor(c, deger, ilerleme, o) -> {x, y, w, h}
  Sayaç / skor kutusu: baslangic değerinden degere ilerleme (0..1) ile sayar; binlik ayraç tr biçimi.
  o: x, y (orta; varsayılan güvenli alan ortası), boyut, etiket (altta kısa yazı), baslangic, onEk, sonEk (ör. " TL", "%"),
     ondalik (0..3), zemin, yaziRenk.

y.pro.gecis(c, tur, p, o) -> {tur, p}
  Sahne geçişi örtüsü; sahnenin EN SONUNDA çağır. p 0..1 örtü oranı (0 = yok, 1 = tam kare). Önce çizilen metin örtünün altında kalır.
  tur: ${PRO_GECIS.join(", ")}.
  o: renk (varsayılan vurgu), yon (sol | sag | yukari | asagi; perde, serit ve capraz için), x, y (iris merkezi).

y.pro.burc(c, ad, x, y, boy, o) -> {x, y, w, h, ad}
  Elle çizilmiş burç işareti (yazı tipi ya da emoji değil, vektör çizgi); (x, y) merkez, boy kare kenarı.
  ad: y.pro.burclar içinden ad ya da 0..11 tamsayı. Burçlar: ${PRO_BURC.join(", ")}.
  o: renk, kalinlik, zemin (true ya da renk: arkada rozet dairesi), t (saniye: hafif salınım), ilerleme (çizgi çizilerek belirir).

y.pro.burcIzgara(c, o) -> [{x, y, w, h, i, ad}, ...12]
  3 sütun x 4 satır burç ızgarası (koc..balik sırası); her hücrede işaret, etiket ve kısa satır, hücreler sırayla açılır.
  o: alan {x, y, w, h}, etiketler (12 kısa dizgi, ör. burç adları), satirlar (12 kısa satır), secili (0..11; diğerleri soluklaşır),
     dolgu (hücre rengi; varsayılan ikincil), vurgu (seçili hücre), renk (işaret rengi), yaziRenk, bosluk, ilerleme.

y.pro.ilkGor(c, parcalar, t, o) -> {x, y, w, h, parcalar: [{x, y, w, h, i, ad}, ...]}
  "İlk ne gördün?" algı resmi: 1..4 motif iç içe, aynı kalemle çizilir; kamuflaj eğrileri motifleri birbirine bağlar.
  parcalar: y.pro.motifler içinden ad ya da 0..9 tamsayı dizisi. Motifler: ${PRO_MOTIF.join(", ")}.
  o: alan {x, y, w, h}, renk, zemin (true ya da renk: daire zemin), vurgu (parça no: o parça vurguRenk ile kalın, diğerleri soluk;
     cevap sahnesinde kullan), vurguRenk, kamuflaj (0..1, varsayılan 0.4), kalinlik, ilerleme.

y.pro.mum(c, x, y, boy, o) -> {x, y, w, h}
  Titreyen alevli mum ("bir mum seç" test biçimi); (x, y) merkez, boy yükseklik.
  o: renk (gövde; varsayılan vurgu), t (saniye: alev titremesi), yanik (false: alev yok), secili (true: büyük hale, false: soluk), ilerleme.

y.pro.saat(c, deger, x, y, boy, o) -> {x, y, w, h, dk}
  Saat; deger "SS:DD" dizgisi (ör. "06:30", "1:00 PM"; baştaki saat okunur) ya da gün dakikası (0..1439). (x, y) merkez.
  o.tur: analog (varsayılan; kadran, boy çap; saat okunamazsa çizmez) | dijital (koyu panelde saat yazısı, boy yükseklik) |
     hap (vurgu renkli kapsül: saat okunursa solda küçük kadran, sağda etiket; an sahnesinin üst hapı; boy yükseklik).
  o: etiket (hapta yazı; varsayılan deger), onceki + akis (0..1: ibreler önceki saatten bu saate döner; ardışık an sahnelerinde
     zaman akar), t (saniye: saniye ibresi döner), renk (varsayılan vurgu), zemin, yaziRenk, maxGenislik, ilerleme.

y.pro.zamanCizgisi(c, duraklar, etkin, o) -> {x, y, w, h, alt, saat: {x, y, w, h}, duraklar: [{x, y, i}, ...]}
  Günün ilerleyişi: 2..8 duraklı ray (duraklar kısa dizgi, ör. saatler; sayı verilirse SS:DD). etkin 0..n-1 son ulaşılan durak
  (kesirli: ray iki durak arasına dek dolar); öncesi dolu, etkin halkalı ve nabızlı, sonrası soluk. Etiketler tek boyda;
  sığmazsa yalnız etkin, ilk ve son durak yazılı.
  o.saat verilirse (an sahnesinin saati, ör. v.saat) saat hapını zaman çizgisinin hemen altındaki kendi yuvasına kütüphane çizer; ikisi
  hiçbir zaman üst üste binmez, hap yazısının rengi okunur seçilir. Hapı ayrıca y.pro.saat ile çizme.
  Dönüş: alt etiketler (ve hap) dahil çizimin alt sınırı (y; başlığı bunun altına koy), saat hapın kutusu (o.saat yoksa hap için boş yuva).
  o: yon (yatay: varsayılan, güvenli alanın üstünde ince bant | dikey: solda şerit, etiketler sağda), alan {x, y, w, h} (yatayda verme:
     varsayılan bant ortamın ust bandının üstüdür), etiketler (false: yazısız), boyut, renk, t, ilerleme,
     saat (hap yazısı), onceki + akis (hap kadranı önceki saatten döner), saatBoy (hap yüksekliği; varsayılan 96 * u), saatEtiket.

y.pro.ortam(c, tur, o) -> {x, y, w, h, zemin, ust: {x, y, w, h}, bos: {x, y, w, h}, yer: {x, y, boy}, ekranlar: [{x, y, w, h}], pencere}
  Tam kare mekân arka düzlemi; sahnenin İLK çizimi (zemini kendisi boyar). tur y.pro.ortamlar içinden: ${PRO_ORTAM.join(", ")}.
  Eşyalar paletten düşük kontrastlı tonlar; ust (güvenli alanın üst bandı: zaman çizgisi ve saat hapı) ve bos (onun altında yazı alanı)
  düz zemindir, pencere ve eşya bunların altında. Dönüşte zemin masa ya da zemin çizgisi (y), yer karakter için önerilen ayak ortası
  ve boy, ekranlar masa ve ofiste ekran kutuları (içine y.pro.skor, y.ikon ya da kısa yazı konabilir), pencere varsa kutusu.
  o: isik (0..1: 1 gündüz, 0 gece; yalnız pencere ve gökyüzü değişir, zemin paleti aynı kalır), ekran (grafik | mum | bos),
     renk (eşya rengi; varsayılan ikincil), zemin, t (buhar, ekran ve pencere ışıkları oynar), ilerleme.

y.veri.pro (yalnız kp1): sahneler arası durum (ör. kim konuşuyor, skor, sohbet geçmişi) proje JSON + tohumdan türetilir ve
  her sahneye düz JSON olarak gelir. Dizgi ≤400, dizi ≤24, nesne ≤32 anahtar, derinlik ≤4, toplam ≤16384 bayt; aşan alan atılır.
  Değiştirilemez (dondurulmuş); yoksa undefined, o yüzden önce denetle.

Örnek: var v = y.veri.pro || {}, k = y.pro.karakter(c, "selin", 540, 1500, 700, {ifade: "gulen", t: t, konus: true});
       if (k && v.soz) y.pro.balon(c, v.soz, k.agizX, k.agizY, {ilerleme: y.aralik(t, 0.3, 0.8)});
Örnek (an; zaman çizgisi ust bandında, saat hapı onun yuvasında, üst üste binmez; başlık bos alanında, zaman çizgisinin alt sınırının altında):
       var o = y.pro.ortam(c, "masa", {isik: v.isik, t: t}) || {}, b = o.bos || y.guvenli, u = y.w / 1080;
       var z = v.duraklar ? y.pro.zamanCizgisi(c, v.duraklar, v.durak, {t: t, saat: v.saat, onceki: v.onceki_saat, akis: y.aralik(t, 0, 0.8)}) : null;
       if (!z && v.saat) y.pro.saat(c, v.saat, y.w / 2, (o.ust || b).y + 70 * u, 96 * u, {tur: "hap", onceki: v.onceki_saat, akis: y.aralik(t, 0, 0.8)});
       var by = z && z.alt + 40 * u > b.y ? z.alt + 40 * u : b.y;   // başlık (rol "baslik") ve alt satır by'den aşağıda, bos içinde`;

// video3 F2: kp1?v=5 ekleri. PRO_DOC'un SONUNA eklenir ve yalnız kabukYeni işlerinde (aivideo-pro-sahne.js, aivideo-pro-elestir.js); PRO_DOC aynı kalır.
// Bayt tavanı testli (aivideo-pro-video3f2.test.mjs): bu metin her sahne ve eleştiri çağrısının sistem bloğunda gider.
export const PRO_DOC_V5_EK = `KABUK v5 EKLERİ — hepsi y. altında (y.pro değil; ilk argüman c DEĞİL). Renk, çizgi ve doku videonun kartından ve paletinden gelir; stil seçme.
Ölçüler tuval pikselidir (u ile çarp). Yanlış argüman çizmez ve undefined döner: dönen değeri kullanmadan önce denetle. Noktalar [x, y] dizisidir.

y.karakter(kim, {x, y, h, poz, gec, ifade, abarti, bakis, tut, yon, aci, giysi, renk, tabure, konus, t}) -> {x, y, w, h, bas, tepe, agiz, sagEl, solEl, r, esya}
  Tam gövdeli insan; (x, y) ayak altının ortası, h boy. Aynı kim bütün sahnelerde aynı kişidir (yüz, saç, yapı, giysi).
  poz: ayakta, yuruyor, kosuyor, oturuyor, yaziyor, tasiyor, isaret (aci -45..70 kolun açısı), omuzsilk, cokmus, seviniyor.
  ifade: notr, mutlu, gulen, uzgun, saskin, kizgin, dusunceli, utangac. Değişim: poz: ['a', 'b'], ifade: ['c', 'd'], gec: 0..1.
  abarti 0..1 (varsayılan 0.35). bakis: sol, sag, kamera, yukari, asagi ya da [x, y]. yon: 1 sağa, -1 sola.
  tut: kutu, telefon, dosya, kahve, tablet, tabela, buyutec, canta, kupa. giysi: ceket, tisort, kazak, onluk.
  Kendi çizdiğin koltuğa oturan kişide tabure: false; koltuk kişinin renginde olmasın.
y.balon(yazi, kisi, {tur, yon, boyut, w, bas, ilerleme}) ya da y.balon(yazi, x, y, {uc: [x, y]}) -> {x, y, w, h}
  kisi = y.karakter'in döndüğü değer. tur: konusma, dusunce, bagirma. bas: giriş saniyesi. Önce bütün kişileri, sonra balonları çiz.
  Söz en çok 6 kelime, aynı karede en çok 1 balon; kişinin yanında ya da üstünde balona boş yer bırak.
y.kareler(n, {yon, oran, bosluk, egim, alan, zemin, sira, baslik}, function(k, i){…})
  Çizgi roman kareleri: n 2..4, yon 'dikey' ya da 'yatay', egim -0.12..0.12, oran: kare boyları ([1, 1.2]), baslik: kare başlıkları dizisi (kabuk yazar; kare üstüne ayrıca y.metin koyma).
  k: {x, y, w, h, guvenli: {x, y, w, h}, cx, cy, zemin, boy, ilerleme}; çizim kareye kırpılır, k.zemin ayak çizgisi, k.boy sığan kişi boyudur.
  Kareler birbirinin aynısı olmasın: birinde tam boy (h: k.boy * 0.95), ötekinde yakın plan (h: k.boy * 1.3, y: k.zemin + k.boy * 0.6).
y.etki(tur, kisi ya da x, y, {boy, yon, t}): ter, hiz, toz, unlem. Karede en çok 2.
y.kamera({yakin: 1..3, x, y, kayX, kayY}): yalnız c.save() ile c.restore() arasında.
Birkaç şekilden kurduğun eşyayı (koltuk, tabela, makine) tek parça tut: (y.grup || function(f){ f(); })(function(){ … }); kabuk parçalarını ayırmaz ya da kırpmaz. Yazıyı şekle değdirme.

VERİ GÖSTERGELERİ: ilk argüman y.veri.pro.veriler içindeki bir kaydın id değeridir (sayı değil); değer, birim, etiket ve kaynak satırını kabuk kayıttan yazar.
y.veri.pro.veriler yoksa ya da boşsa bunları hiç çağırma. Kutu {x, y, w, h} verilir; ilerleme verilmezse kendi girer (bas, sure saniye).
y.buyukSayi(id, {x, y, w, h, hiza, renk})   tek çarpıcı rakam
y.yuzluk(id, {adet: 10 ya da 100, sekil: 'kisi', 'kare' ya da 'daire', x, y, w, h})   yüzde, 100 kişide kaç
y.halka(id, {x, y, w, h})   yüzde halkası
y.yaris([2..6 id], {one: id, tur: 'sutun', x, y, w, h})   aynı birim ve dönemde yarış (tur verilmezse yatay çubuk)
y.olcek([id, id], {sekil: 'daire' ya da 'kare', x, y, w, h})   alanı değerle orantılı iki şekil
y.seri([3..12 id], {tur: 'sutun', x, y, w, h})   aynı etiketin farklı dönemleri (tur verilmezse çizgi)
y.kaynak(id, {x, y, w})   kaynak satırının yerini seçer (çağrılmazsa kabuk yazar)
  Gösterge ekranın asıl öğesidir: kutusu en az g.w * 0.8 eninde, büyük sayı ve yarışta en az g.h * 0.35 boyunda; altında 90 * u kaynak payı bırak.
  Kişi, ikon ve süs şekli bu kutuya girmez. Rakamı ayrıca y.metin ile yazma. Kayıtlar uymazsa (birim ya da dönem farklı) kabuk tek büyük sayı çizer.

Örnek (veri): y.metin(c, m[0], {x: g.x + g.w / 2, y: g.y + 60 * u, boyut: 84 * u, agirlik: 900, maxGenislik: g.w}); y.buyukSayi('v1', {x: g.x, y: g.y + 200 * u, w: g.w, h: 520 * u}); y.karakter('deniz', {x: g.x + g.w * 0.5, y: g.y + g.h, h: 480 * u, poz: 'isaret', aci: 60, ifade: 'mutlu'});
Örnek (iki kare): y.kareler(2, {baslik: [m[0], m[1]], oran: [1, 1.2], sira: [0, 0.15]}, function(k, i){ var a = y.karakter('deniz', {x: k.cx - k.guvenli.w * 0.15, y: k.zemin + k.boy * (i ? 0.6 : 0.1), h: k.boy * (i ? 1.3 : 0.95), poz: i ? 'omuzsilk' : 'seviniyor', ifade: i ? 'saskin' : 'gulen', abarti: 0.6}); if (a) y.balon(m[i + 2], a, {tur: i ? 'bagirma' : 'konusma', bas: i ? 0.9 : 0.3}); });`;
