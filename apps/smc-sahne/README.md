# smc-sahne

AI Video özel sahne kabuğu (F11). Yalnız statik dosya; `sandbox="allow-scripts"` iframe içinde açılır.

Yayın (elle):

    npx wrangler pages deploy apps/smc-sahne/public --project-name smc-sahne --branch main

Kabuk değişirse yeni dosya adı ver (`k3.html`), eskisini bir sürüm boyunca tut; dosyalar `immutable` önbelleklenir.
Yayındaki kabuk `k2.html` (F11d: yaratıcı sahne verisi `gorsel`/`satirlar`); `k1.html` eski istemciler için bir sürüm daha durur
(F11d yayınından sonraki sürümde silinebilir). Sıra: önce bu Pages projesi (k2), sonra site.

`k3.html` (F12-2, henüz yayında değil, istemci k2 ister): k2'nin tam üst kümesi. Ek yardımcılar `y.ikon` (Tabler MIT +
yerel ikonlar; `cizgi`/`dolu` (kapalı yolu olmayan ya da 2'den çok kapalı parçalı ikonda `ton`a düşer)/`ton`/`rozet`, `ilerleme`, Türkçe ad/eşanlam çözümü, bilinmeyen adda tohumlu leke),
`y.sekil`, `y.egri`, `y.gradyan` (yalnız palet anahtarları), `y.golge`, `y.hacim`, `y.doku`; `daire`/`kutu`/`cizgi`'ye
`titre`. `titre` verilmezse çıktı k2 ile aynıdır. Yayın sırası yine: önce bu Pages projesi (k3), sonra site.

`kp1.html` (F19-4, Viral Pro "Yönetmen", henüz yayında değil; yalnız yönetim hesabının `aivideo-pro.js` istemcisi ister):
k5'in kopyası + `y.pro` (elle çizilmiş vektör kütüphane: 16 karakter × 8 ifade, balon, ≤16 hücreli kafes, kapak, telefon
sohbeti, sayaç/skor, 6 geçiş; F19-11 beta: `burc`/`burcIzgara` 12 elle çizilmiş burç işareti, `ilkGor` iç içe 10 motif, `mum`; tohumdan belirlenimci, dondurulmuş, sahne kodu değiştiremez) + `y.veri.pro` (sahneler arası
durum, düz JSON süzgeci, ≤`VERI_MAX` 16384). Sahne kodu tavanı 12288 bayt, toplam 36864; istemci 24 sahne, 3 etkin iframe.
k5 dosyası değişmez (test: kp1 eksi eklemeler = k5). API metni `form-worker/src/aivideo-pro-kutuphane-doc.js` (test kabukla eşler).
Yayın sırası (F19-11): 1) bu Pages projesi (kp1, `?v=2`), 2) site (`aivideo-pro.js?v=p2`, `aivideo-vp-kapi.js?v=p3`,
arayüz/sürücü/css p3), 3) en son worker (`wrangler deploy`). Worker'ın sahne istemi (avps2) ve yönetmen istemi (avp2)
`y.pro.burc`/`burcIzgara`/`ilkGor`/`mum` çağırtır; bunlar yalnız `kp1?v=2`'de var — worker siteden önce çıkarsa eski
`kp1?v=1` açan yönetim işi yedek sahneye düşer. Pages, site birleştirilmeden (blog-deploy) ÖNCE yayınlanmalı.
Yayından önce `kp1?v=2` ve yeni p2/p3 adreslerini çağırmayın (immutable önbellek).
vpux43 (`kp1?v=3`, yalnız ekleme): anlatı primitifleri `y.pro.saat` (analog | dijital | hap; `onceki` + `akis` ile ibre döner),
`y.pro.zamanCizgisi` (2–8 durak, `etkin` = son varılan durak), `y.pro.ortam` (`y.pro.ortamlar`: masa, ofis, ev, kafe, sahne, sehir; tam kare,
paletten düşük kontrastlı mekân, `isik` 0..1 pencere ışığı; döner `ust`/`bos`/`yer`/`ekranlar`: `ust` güvenli alanın üst bandı
(zaman çizgisi + saat hapı) ve `bos` (yazı) düz zemin, pencere ve eşya onların altında). Saat `"1:00 PM"` gibi 12 saatlik biçimi okur;
saat olmayan hap kadransız etikettir; durak etiketleri tek boyda, sığmazsa yalnız etkin + ilk + son yazılır. v=2 işleri aynı dosyada aynen oynar.
Yayın sırası: 1) bu Pages projesi (kp1.html), 2) site (`aivideo-pro.js?v=p15` KAYNAK `kp1?v=3`, `aivideo-vp-kapi.js?v=p89`), 3) en son
worker (`wrangler deploy`; sahne istemi avps5 ve eleştirmen avpe6 yeni primitifleri çağırtır — eski kp1'de TypeError → yedek sahne).
Yayından önce `kp1?v=3` ve yeni p15/p89 adreslerini çağırmayın.
vpux45 (`kp1?v=4`, yalnız ekleme): `y.pro.zamanCizgisi` `o.saat` (+ `onceki`, `akis`, `saatBoy`, `saatEtiket`) verilirse saat hapını kendi
yuvasına (yatayda çizginin altında, dikeyde üstünde) çizer; dönüşte `alt` (etiketler dahil alt sınır) ve `saat` ({x, y, w, h}) var. `o.saat`
yoksa v3 çizimi piksel piksel aynı. Ölçüme üç sayaç eklendi (`kontrastDusuk`: kontrast düzeltmesinden sonra da küçük yazıda 4,5:1, büyük yazıda
3:1 altında kalan metin bloğu, saydamlık dahil; `ustCakisma`: saat ile zaman çizgisi kutuları kesişiyor; `ctaKucuk`: kapanışta CTA metni uyarı
notundan büyük değil). Yayın sırası: 1) bu Pages projesi, 2) site (`aivideo-pro.js?v=p20` KAYNAK `kp1?v=4`, `aivideo-vp-kapi.js?v=p94`),
3) en son worker. Yayından önce `kp1?v=4` ve yeni p20/p94 adreslerini çağırmayın.
video3 F2 (`kp1?v=5`, yalnız ekleme; "kp1 eksi ekler = k5" ve eski sahnelerin görüntüsü aynı): kök işlevler `y.karakter` (gövdeli; 10 duruş,
8 ifade, duruş geçişi, tutulan eşya), `y.balon`, `y.kareler`, `y.etki` (karede en çok 2), `y.kamera`; veri işlevleri `y.buyukSayi`, `y.yuzluk`,
`y.halka("kimlik", …)` (sayı argümanlı eski `y.halka` aynı), `y.yaris`, `y.olcek`, `y.seri`, `y.kaynak`. Kabuk üç alanı okur: `veri.pro.kart`
(12 görsel dil kodu; yoksa sade görünüm), `veri.pro.dil` (`tr`/`en`) ve `veri.pro.veriler` (en çok 24 kayıt: `id, kaynak, olgu, deger, birim,
etiket, donem` + isteğe bağlı `kaynakAd, yil`). Sahne kodu değer yazmaz, kimlik verir; yüzde olmayan, 0–100 dışı, birimi ya da dönemi karışık veri
yanlış grafik yerine büyük sayıya düşer. Veri çizilen karede `y.kaynak` çağrılmadıysa kaynak satırını kabuk yazar. `y.veri.pro` boyut/derinlik
sınırları aynı. Karakter görünüşü `proje.tohum` + addan gelir. Yayın sırası: 1) bu Pages projesi, 2) site (`KAYNAK` `kp1?v=5`), 3) en son worker
(belgeyi yalnız yeni sürümü bildiren istemci alır). Yayından önce `kp1?v=5` adresini çağırmayın; yayından sonra bulunan kabuk hatası `v=6` ile düzeltilir.
v5 yerleşim: v5 çizimleri çakışma çözücüsünde sabit gruptur (metin yüzünden kaydırılmaz); balon yerini kare sonunda sahne metinlerini ve
kişi gövdesini görerek seçer (`y.balon`un döndürdüğü kutu ön tahmindir), sığmazsa kısa süre eski yerinde söner; açık zeminde ince çizgi alır.
Veri işlevine uymayan kayıt tek büyük sayıya düşer. Testte sahte tuvale `c.globalAlpha = 1` verin, yoksa ilk balon çizilmez.
Geri alma: yalnız worker geri alınır, site v5'te kalır.
Ölçüm (`--sure`, bu Mac, Chrome 159): Pro ağır sahne 1080x1920 piksel okumalı medyan 9,1–18,5 ms, p90 16,4–30,3 ms (hedef ≤33 ms);
F19-11 beta sahnesi (burç ızgarası + ilkGor + burç + mum, 1080x1920) piksel okumalı medyan 8,9–15,6 ms, p90 14,7–19,5 ms.
k5 ağır sahnesi kp1'de k5'in 0,99–1,05 katı. Plan 3 cihazda ölçüm ister; diğer cihazlar açık.
video3 kp6 (`kp1?v=6`): k7'de sınanan düzeltmeler kp1'de. Çizim düzeltmeleri (balon yazısının tabanı ve kuyruğu, neon kartta ten karşıtlığı,
yan yana kişilerin gömlek ayrımı, veri işlevlerinin sıralaması, milyon eki, kaynak denetimi, kişinin baş/gövde oranı ve
şaşkın ağzı) v5 kök işlevlerinde her zaman geçerlidir: v5 ile üretilmiş karikatür sahnesi açılınca kişi aynı kişidir, çizgileri biraz değişir;
v2–v4 `y.pro.*` çizimleri aynıdır. Karenin tümüne uygulanan kurallar (balon ve kaynak satırının sahne boyunca sabit yeri, boş kare atlama,
rol adlı kişinin (`musteri`, `garson`) saç ve aksesuarının adından gelmesi,
en ince çizgi 6 px, en küçük yazı, `y.grup`, `y.kareler` `sira` gecikmesinin panel başına en çok 0,15 sn olması) yalnız `veri.pro.kabuk` sayısı 6 ya da üstüyse açılır;
bu alanı worker yalnız v6 isteyen yeni işlere yazar, v5 işinin verisi bayt bayt aynı kalır. Yeni seçenek: `y.karakter` `tabure: false`
(oturan kişi koltuğa oturuyorsa tabure çizilmez). Yayın sırası: 1) bu Pages projesi, 2) site (`aivideo-pro.js?v=p23` `KAYNAK` `kp1?v=6`,
`aivideo-vp-kapi.js?v=p109`), 3) en son worker (belge `pro4`, sahne kuralları `avps9`). Yayından önce `kp1?v=6` ve p23/p109 adreslerini çağırmayın.
Geri alma: yalnız worker. Bilinen: karenin dışında başlayan büyük kutuyu k5 çakışma çözücüsü içeri iter; `y.grup` içinde çizin.
Ölçüm (`guvenlik.mjs --yalniz kp1 --sure`, 1080x1920): Pro ağır medyan 6,9 ms, p90 10,7 ms; beta 5,4 / 7,7 ms. Balon ve kaynak planı sahne + en-boy oranı başına bir kez kurulur:
ilk kare bu Mac'te 48–364 ms, sonraki kareler medyan 3–16 ms (host kare sınırı 2 sn; yavaş telefonda ölçülmedi).
kp1 için koşum: `cakisma.mjs --k5 apps/smc-sahne/public/kp1.html`, `esitlik.mjs --taban k5 --kaynak kp1 --yalniz kp1 --sifir`.

## k7: AI Video, karakter ve veri sahneleri (video3 F5)

`public/k7.html` = k6 + kp1 v5'in gövdeli karakter, balon, kareler, etki, kamera ve veri çekirdeği. **Hiçbir ürün henüz kullanmıyor** (istemci `k6?v=2`).
Her şey sahne verisindeki açık işaretle çalışır. İşaret yoksa ya da geçersizse k7, k6 ile aynı kareyi verir ve aşağıdaki adlar `y` üzerinde
hiç yoktur (`y.karakter === undefined`; `y.halka` eski sayı argümanlı halkadır).

**İşaret** (sahnenin `veri` nesnesinde):

```js
veri.k7 = { v: 1, kart: 'kk', dil: 'tr', veriler: [
  { id: 'a', kaynak: 'istem', deger: 23, birim: '%', etiket: 'randevusuna gelmiyor', donem: 'Ocak', kaynakAd: 'Firma kaydı', yil: 2026 } ] }
```

| Alan | Kural |
| --- | --- |
| `v` | Sayı `1`. Başka her değerde işaretin tamamı yok sayılır |
| `kart` | `hy im kk ic vr kl ec ub gb rg fm ng`; bilinmeyen `vr` olur. Kişinin, balonun ve kare kenarının çizgi dilini seçer |
| `dil` | `en` ya da (başka her şey) `tr`: sayı biçimi, kaynak satırının sözü |
| `veriler` | En çok 24 kayıt; veri yoksa `[]` |
| `veriler[].id` | Zorunlu, `A-Z a-z 0-9 _ -`, 1–32 karakter; yinelenen kayıt düşer |
| `kaynak` | Zorunlu: `olgu`, `istem`, `not`, `hesap`. Başka değer kaydı düşürür |
| `deger` | Zorunlu, sonlu sayı (dizge değil), mutlak değeri en çok 1e15 |
| `birim`, `etiket`, `donem`, `kaynakAd` | Dizge; en çok 24, 90, 40, 60 karakter. Kontrol karakterleri boşluk olur |
| `yil` | Sayı ya da en çok 20 karakterlik dizge |

Başka alan (ör. `olgu`, iç içe nesne) alınmaz; sonuç dondurulur. Genel sınırlar aynı: sahne kodu 12.288, toplam kod 36.864, `veri` 16.384 bayt.

**İşlevler** (hepsi `y.` altında; kişi ve veri çizenler döndürdükleri kutuyu verir):

- `karakter(ad, {x, y, h, poz, ifade, bakis, tut, yon, aci, abarti, giysi, gec, golge, konus, t})`: `x` gövde ortası, `y` ayak altı, `h` boy.
  Kısa biçim `karakter(ad, x, y, h, o)`. Aynı `proje.tohum` + `ad` her sahnede aynı kişidir.
  - `poz`: `ayakta yuruyor kosuyor oturuyor yaziyor tasiyor isaret omuzsilk cokmus seviniyor`
  - `ifade`: `notr mutlu gulen uzgun saskin kizgin dusunceli utangac`
  - `poz` ve `ifade` iki elemanlı dizi olabilir; `gec` (0–1) ikisinin arasını verir. `abarti` 0–1.
  - `tut`: `kutu telefon dosya kahve tablet tabela buyutec canta kupa`; `giysi`: `tisort gomlek ceket kazak onluk hirka`
- `balon(yazi, kisi, {tur, bas, ilerleme, yon, w, boyut, renk, yaziRenk, uc})`: `kisi`, `karakter`in döndürdüğüdür. `tur`: `dusunce`, `bagirma`, yoksa konuşma.
  Kişisiz biçim `balon(yazi, x, y, {uc: [x, y]})`; ikinci argüman dizi olursa balon çizilmez. Yazıyı harf harf uzatmayın, `bas` ile açın.
- `kareler(n, {baslik: [], yon, oran: [], sira: [], egim, bosluk, zemin: [], alan}, function (k, i) {…})`: 2–4 kare. `yon` `yatay` ya da `dikey` (verilmezse
  tuval boyu enine eşit ya da büyükse dikey; 4 karede 2×2). `sira` karelerin açılış saniyesi, `egim` en çok 0,12. `k`: `x y w h guvenli cx cy zemin boy baslik ilerleme`.
  Sırası gelmemiş kare boş zeminiyle görünür; açılış farkını yaklaşık 0,6 sn tutun, yoksa yarım kare boş bekler. Kişiyi `y: k.zemin`, `h: k.boy * 0.9` ile koyun; yatay videoda balona yer kalsın diye `k.boy * 0.66`.
- `etki('ter'|'hiz'|'toz'|'unlem', kisi, {boy, renk, yon, t})` ya da `etki(tur, x, y, o)`: karede en çok 2.
- `kamera({yakin: 1–3, x, y, kayX, kayY})`: kendinden sonraki çizimi yakınlaştırır. Veri araçları ve kaynak satırı yakınlaşmaz, yerinde ve okunur kalır.
- `grup(function (c) {…})`: içindekiler tek öğedir (aşağıda).
- Veri: `buyukSayi(id, o)`, `yuzluk(id, {adet: 10|100, sekil: 'kisi'|'daire'|'kare'})`, `halka('kimlik', o)`, `yaris([2–6 id], {one: id, tur: 'sutun'})`,
  `olcek([2 id], {sekil: 'kare'|'daire'})`, `seri([3–12 id], {tur})`, `kaynak([id] ya da 'temsili', {x, y, w, boyut})`.
  Ortak seçenekler `x y w h bas sure ilerleme renk zemin stil`; `x, y` sol üst köşedir. **Kod değer değil kimlik yazar.**
  - Uymayan veri yanlış grafik yerine tek büyük sayı olur: yüzlük ve halkada yüzde olmayan ya da 0–100 dışı değer; yarış ve ölçekte karışık birim ya da
    dönem; seride 3'ten az kayıt, sıralanamayan dönem ya da farklı etiket (serinin bütün kayıtları aynı `etiket`i taşır, yalnız `donem` değişir).
  - Dönem biçimleri: `2026`, `Ocak 2026`, `15 Mart 2026`, `2026-03`, `03.2026`, `2026 Q1`, `1. çeyrek 2026`, gün adları; ay adı yılsızsa `yil` alanından okunur.
  - Milyon ve üstü kısalır (`₺2,4 milyon`), ek rakamın yarı boyundadır. Kutu yüksekliği çok küçükse (yaklaşık `min(y.w, y.h * 1.3)`in %8'i) grafik yerine tek büyük sayı çizilir.
  - Veri renkli bir yüzeyin üstündeyse `zemin` verin (ör. `zemin: p.ikincil`): rakam ve çubuk rengi karşıtlığı buna göre ayarlanır, verilmezse `bg` sayılır.
  - `ilerleme` yalnız giriş hareketidir; sahne boyunca 0,98'e varmıyorsa yok sayılır ve giriş saatle sürer (yarım halka, kısa çubuk kalmaz).
  - Kaynak satırına veri kutusunun altında `min(y.w, y.h * 1.3)`in yaklaşık %7'si kadar boş yer bırakın; yer darsa iki kısa satıra bölünür.
  - Veri çizilen karede `kaynak` çağrılmadıysa satırı kabuk yazar. Uydurma ya da örnek rakamda `donem: 'örnek veri'` verin.

**İşaretle gelen davranışlar:**

1. *En küçük yazı*: `min(y.w, y.h * 1.3) * 34 / 1080` (9:16 ve 1:1'de 34 px, 16:9'da 44 px); balonda bunun 1,27 katı. Küçük istenen yazı büyütülür, `maxGenislik`i ona göre verin.
2. *En ince çizgi*: kısa kenarın 1/180'i (1080'de 6 px), yalnız `stroke` ve `strokeRect`. 0,35'ten saydam doku çizgileri ve `strokeText` bunun dışında.
3. *Kırpılmama*: `grup` tuvalin (ya da içinde olduğu karenin) dışına taşıyorsa bütün olarak içeri kayar, sığmıyorsa en az 0,6'ya küçülür. Pay sahne başında
   bir kez bulunur, hareket bozulmaz. Yarısından çoğu dışarıdaki grup bilerek saklanmış sayılır. En çok 12 grup; iç içeyse yalnız dıştaki sığar.
   Grupsuz `karakter` yalnız yana kayar (ilk 24 kişi) ve tuttuğu eşya hesaba katılmaz: **kişi + eşya + tabela birlikteyse `grup` içine koyun.**
   Çözücü grubun parçalarını kırpmaz, atmaz. Eğik karelerde sığdırma karenin eğimini değil dikdörtgenini kullanır.
4. *Boş karesiz akış*: sahne başında 20 örnek çizilir; neredeyse boş açılış (en çok %40) ve kapanış (en çok %40) sıkıştırılır, ortadaki boşluk (en çok 4) atlanır.
   Okunur yazı taşıyan kare boş sayılmaz. `t` ve `y.ilerleme` bu yüzden biraz kayabilir; sese kenetli anı sahnenin ilk boş saniyesine dayamayın.
   Sahne kodu `t`ye göre saf olmalı (önceki kareye güvenmez). Örneklerin toplam çizim işlemi 40.000'i aşarsa (kare başına yaklaşık 2.000) sahne
   hazırlıksız çizilir: boşluk atlanmaz, grup kaymaz. Tavan süre değil işlem sayısıdır, sonuç her makinede aynıdır.
5. *Sabit balon ve kaynak satırı*: yer, bütün örneklere bakılarak bir kez seçilir (en çok 12 balon, 8 kaynak satırı); kişi hareket ederken sıçramaz. Yüze, veriye ve
   sahne yazısına binmez; yer yoksa yazı kesilmez, yeni balon açılırken eskisi söner. Uzak konuşmacıda kuyruk ona doğru bakan kısa bir uçtur.
6. Kalabalıkta kollar gövdeye yaklaşır; neon kartta (`ng`) ten zeminden en az 4,2:1 ayrılır.

Çalışan örnek (üç oranda da):

```js
sahne(function (c, t, y) {
  var p = y.palet, m = y.veri.metinler, dik = y.h > y.w * 1.2;
  c.fillStyle = p.bg; c.fillRect(0, 0, y.w, y.h);
  y.kareler(2, { baslik: ['BEKLENTİ', 'GERÇEK'], yon: dik ? 'dikey' : 'yatay', sira: [0, 0.15] }, function (k, i) {
    y.kutu(c, k.x - 20, k.zemin - 20, k.w + 40, y.h, { r: 0, dolgu: i ? p.ikincil : p.vurgu });
    var a = y.karakter('usta', { x: k.cx, y: k.zemin, h: k.boy * (dik ? 0.9 : 0.66), poz: i ? 'omuzsilk' : 'seviniyor', ifade: i ? 'saskin' : 'gulen' });
    if (i) y.etki('ter', a);
    y.balon(m[i], a, { bas: i ? 1.6 : 0.4 });
  });
});
```

**F6'da bağlanırken:**

- `sites/app.socialmediacorner.co/assets/aivideo-sahne-host.js` içindeki `veriTemizle` bilmediği alanı siler. `if (duzNesne(o.k7)) out.k7 = o.k7;` eklenmeden
  k7 sessizce k6 gibi davranır; bu satır ile `KAYNAK` adresinin k7'ye geçişi aynı PR'da olmalı. Aynı süzgeç `metinler`i 6×200, `sayilar` ve `etiketler`i 8 ile sınırlar.
- Sunucunun sahne verisi kurucusu `veri.k7`yi yazmalı; modele yalnız kimlik, etiket ve birim verilir, değeri kod yazmaz.
- Model belgesi `form-worker/src/aivideo-sahne-istem.js` içindedir; yukarıdaki işlevler oraya F6'da girer. Taban yardımcılar (`metin`, `kutu`, `ikon`, `ease`, `doku`) k6 ile aynıdır, belgesi de oradadır.
- Yayın sırası: Pages (k7), site (`k7?v=2`, `aivideo-sahne-host.js?v=f17`), en son worker (belgeyi yalnız yeni sürümü bildiren istemci alır). Yayından önce yeni `?v` adreslerini çağırmayın.
- v2 (video3 F8): işaretli karede `y.metin` ve `y.kinetik` `hiza` almadan kenara yakın `x` (kenardan en çok %15) ve `maxGenislik` ile çağrılırsa ve ortalanmış yazı kareden taşıyorsa yazı o kenara yaslanır. Açık `hiza`, ortadaki yazı ve işaretsiz kare değişmez.
- `_headers` bütün yolları `/*` ile kapsar; k7 için satır gerekmez. CSP, korumalı çerçeve, boyut ve derinlik sınırları k6 ile aynıdır.

Ölçüm (bu Mac, Chrome 159): işaretsiz 39 eski sahne/oran k7 p50 3,3 / p90 8,1 ms, k6 3,4 / 8,1 ms. İşaretli 36 sahne p50 5,5 / p90 8,3 ms; sahnenin ilk
karesi hazırlık yüzünden bir kez 57–135 ms.

k7'de düzeltilen çizim ve veri kusurları kp1'e `kp1?v=6` ile taşındı (yukarıda "video3 kp6").

## Araçlar ve testler

İkon verisi `araclar/` altında üretilir (elle düzeltme yapma):

- `araclar/ikon-adlari.json`: hangi Tabler/yerel ikon, kategori, eşanlamlar.
- `node apps/smc-sahne/araclar/ikon-uret.mjs <@tabler/icons paket klasörü>`: `k3.html` içindeki `IKON-VERI` bloğunu ve
  `form-worker/src/aivideo-ikon-adlari.js` dosyasını yazar. `--kontrol` ile yalnız güncel mi diye bakar (çıkış 1 = eski).
  Paketi boş bir klasöre `npm pack @tabler/icons --ignore-scripts` + `tar` ile açın; paket betiği çalıştırılmaz.

Testler:

- `node --test apps/smc-sahne/test/kabuk.test.mjs` — Node `vm` içinde kabuk mantığı, statik denetim, `_headers`, `test/kotu/*` reddi
  (dizin argümanı `node --test` ile çalışmaz; dosya yolu verin).
- `node apps/smc-sahne/test/guvenlik.mjs [--ayrinti] [--yalniz k2|k3|k5|k6|k7|kp1] [--sure] [--kotu <ad>.js]` — tek headless Chrome; ebeveyn `http://localhost:P1` (gerçek
  `aivideo-sahne-host.js`), kabuk `http://127.0.0.1:P2` (`_headers` başlıklarıyla, ayrı site → ayrı süreç). `test/kotu/*.js`
  üç kabuk çeşidine verilir:
  - `k2.html` (yayındaki): hepsi statik denetimde `yasak`.
  - `denetimsiz.html` (statik satır çıkarılmış): gölge adlar + küreselden kaldırma tek başına yeter; hiçbir istek, STUN, depolama,
    üst erişim, açılır pencere yok; döngü/bellek sahnesinde ebeveyn akıcı (sayaç ≥ 40), çerçeve kaldırılır (`zaman`).
  - `ciplak.html` (yalnız CSP + sandbox): ebeveyn kökenine tek istek kendi kendine gezinmedir (`/sizinti/gezinme*`, sandbox
    engellemez) ve ebeveyn sahneyi `gezinme` ile yedeğe düşürür. Bilinen ve kabul edilen artıklar (yalnız bu çeşitte, bulgu
    olarak yazılır): kabuğun kendi kökenine `<link rel=prefetch>`/FontFace isteği ve WebRTC STUN paketi (Chrome 159'da CSP
    `webrtc 'block'` etkisiz). Yayındaki kabukta bunlar statik denetim + gölge + `KAPAT` ile kapalıdır.
  - Ek: aynı sahne iki yüklemede aynı bitmap; `contentWindow.document` erişimi hata verir; üçüncü sandbox çerçevenin sahte
    mesajları yok sayılır; Manrope `font-src 'self'` ile opak kökenden yüklenir.
  - Aynı üç çeşit k3, k5, k6, k7 ve kp1 için de koşar (`k3.html`, `k3-denetimsiz.html`, `k3-ciplak.html`, …). kp1'de ek: `y.pro`
    gerçek bağlamda (hazır, iki yüklemede aynı bitmap, istek yok) ve k5 kayıt/oynatma kancaları.
  - İlk bölüm 1080x1920 kare süresi: ağır (k2 uyumlu) sahnede k3 medyanı k2'nin en çok 1,3 katı; ikon ve doku ağır k3
    sahnelerinin medyanı yazılır (hedef < 16 ms, aşarsa bulgu). kp1: k5 ağır sahnesi en çok 1,3 kat; Pro ağır sahne
    medyanı bulgu olarak yazılır (hedef ≤33 ms). Zamanlama oynarsa `--sure` ile tek başına yeniden koşun.
  Çıkış kodu 0 = tüm beklentiler tuttu. Profil klasörü bitince `trash` ile Çöp'e taşınır.
- `node apps/smc-sahne/test/esitlik.mjs --taban k6 --kaynak k7 --yalniz k7 --sifir` — işaretsiz kalite koşuları k7'de k6 ile piksel aynı.
- `node apps/smc-sahne/test/cakisma.mjs --kabuk k7` — k6 ile aynı çakışma ölçütleri ve kare süresi.
