// F19-4 (plan §2.2 b): kp1 sahne kabuğundaki elle çizilmiş y.pro kütüphanesinin belgesi.
// Kütüphane apps/smc-sahne/public/kp1.html içine gömülüdür (LLM onu değiştiremez); bu dosya yalnız belgedir.
// PRO_DOC, yönetmen (F19-5/6) sahne istemine eklenecek kısa API metnidir: kod parçası değil, sözleşmedir.
// Eşleme testi (aivideo-pro-kutuphane.test.mjs): kp1'deki PRO anahtarları = PRO_AD + PRO_LISTE, karakter/ifade/geçiş
// adları kp1 tablolarıyla aynı ve PRO_DOC kabuğun YASAK_SOZ sözcüklerinden hiçbirini içermez.
// Bağımsız modül: hiçbir şey içe aktarmaz, Worker'a bağlanmaz (F19-5'te istem modülü içe aktarır).

export const PRO_KABUK = "kp1";
export const PRO_KUTUPHANE_SURUM = "pro1";

// y.pro işlevleri (kp1 PRO nesnesindeki sırayla)
export const PRO_AD = Object.freeze(["karakter", "balon", "kafes", "kapak", "sohbet", "skor", "gecis"]);
// y.pro salt okunur ad listeleri
export const PRO_LISTE = Object.freeze(["karakterler", "ifadeler", "gecisler"]);

export const PRO_KARAKTER = Object.freeze(["ada", "arda", "beren", "can", "deniz", "ece", "emre", "kaan", "lale", "mert", "nil", "ozan", "selin", "tuna", "yaren", "zeynep"]);
export const PRO_IFADE = Object.freeze(["notr", "mutlu", "gulen", "uzgun", "saskin", "kizgin", "dusunceli", "utangac"]);
export const PRO_GECIS = Object.freeze(["perde", "iris", "serit", "capraz", "solma", "nokta"]);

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

y.veri.pro (yalnız kp1): sahneler arası durum (ör. kim konuşuyor, skor, sohbet geçmişi) proje JSON + tohumdan türetilir ve
  her sahneye düz JSON olarak gelir. Dizgi ≤400, dizi ≤24, nesne ≤32 anahtar, derinlik ≤4, toplam ≤16384 bayt; aşan alan atılır.
  Değiştirilemez (dondurulmuş); yoksa undefined, o yüzden önce denetle.

Örnek: var v = y.veri.pro || {}, k = y.pro.karakter(c, "selin", 540, 1500, 700, {ifade: "gulen", t: t, konus: true});
       if (k && v.soz) y.pro.balon(c, v.soz, k.agizX, k.agizY, {ilerleme: y.aralik(t, 0.3, 0.8)});`;
