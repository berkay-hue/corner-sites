// F11b AI Video görsel dil (yön kartı) kataloğu + tohumlu seçim + tekrar engeli (plan §1.1, §1.3).
// 12 zorunlu kart (F11b-ISTEKLER.md sırasıyla); ek kart yok (KESİN: 4 ek kart eklenmez).
// Kart kodları 2 küçük harftir ve TEKNIK kodlarıyla (aivideo-sahne-istem.js) çakışmaz (test bunu doğrular).
// Kitte yalnız var olan y API'leri ve ham canvas c kullanılır; yeni API, yeni renk, fotoğraf ve logo yok.
// sekil_aileleri (F12-4): kartın uyduğu 3 şekil ailesi (SEKIL_AILE kodları); yalnız worker, istemci kopyasına girmez.
// istem: 3–5 cümlelik TR düzyazı; kod parçası, fonksiyon çağrısı ve piksel değeri içermez (few-shot yok). İstemci kopyası
// (assets/aivideo-gorsel-dil.js) yalnız {kod, ad_tr, ad_en, hareket, palet_varyant, tarz_uyum} taşır; istem istemciye gitmez.
// ipucu (F11c, ≤120): yaratıcı kipte sahne istemine giden soyut, bağlayıcı olmayan tutarlılık ipucu; kod/piksel yok, istemciye gitmez.
// palet_varyant: var olan rollere uygulanan yön (yüzde / derece); istemcide paletOnar ile ≥4,5:1 karşıtlığa onarılır.
// teknik_zorunlu: kartın ayırt edici yöntemi; api ∪ sekil kümeleri kart çiftleri arasında Jaccard <0,5.
// Şema eksikse (0040 uygulanmamış) sonGorseller [] döner, gorselYaz'ı çağıran semaEksik ile sarar; plan yolu bozulmaz.
// Bağımsız modül (generate.js'e bağlı değil): aivideo-sahne-istem.js bunu içe aktarır ve o dosya Worker dışı testlerde de yüklenir;
// döngüsel içe aktarma da olmaz. sha/noTable generate.js'tekilerle aynı davranır.
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
const noTable = e => /no such table/i.test(e?.message || "");

const kart = (kod, ad_tr, ad_en, o) => Object.freeze({ kod, ad_tr, ad_en, zorunlu: true, ...o });

export const GORSEL_DIL = Object.freeze([
  kart("hy", "Hareketli Yazı", "Kinetic Type", {
    palet: "metin fg, vurgu kelime vurgu, bg düz", palet_varyant: { kontrast: 10 },
    sekil: "şekil neredeyse yok, harf blokları ana öğe", hareket: "keskin", tipo: "dev boyut, satır satır büyüme ve küçülme",
    kompozisyon: "tam ekran yazı, satırlar üst üste kayar",
    teknik_zorunlu: { api: ["y.kinetik", "y.vurus"], sekil: ["kelime_olcek_egrisi", "harf_blogu"] },
    ipucu: "yazı odaklı, keskin ve ritmik geçişler; arka plan sade, vurgu tek renkte",
    istem: "GÖRSEL DİL — Hareketli Yazı: Arka plan y.palet.bg ile düz, metin y.palet.fg, vurgu kelimesi y.palet.vurgu. Şekil neredeyse yoktur; harf blokları sahnenin ana öğesidir ve ekranı doldurur. Hareket keskin ve ritmiktir: her kelime y.vurus anına oturur, satırlar üst üste kayar. Bu dil y.kinetik ile kelime başına ayrı ölçek ve konum eğrisi kullanılmadan uygulanmış sayılmaz.",
    tarz_uyum: ["kinetik", "brutal", "neon"],
    sekil_aileleri: ["keskin_geometrik", "kesik_katman", "yumusak"],
  }),
  kart("im", "İzometrik", "Isometric", {
    palet: "üç yüz tonu (vurgu, ikincil, soluk) ve bg", palet_varyant: { bg_L: 6, kontrast: -5 },
    sekil: "izometrik küp, prizma, kat düzlemi", hareket: "keskin", tipo: "orta kalın, yüzey eğimine uyar",
    kompozisyon: "otuz derece eksenli sahne, öğeler ızgara düğümlerinde",
    teknik_zorunlu: { api: ["c.transform"], sekil: ["izometrik_eksen", "uc_yuzlu_kutu"] },
    ipucu: "derinlikli bloklar ve ölçülü, eksen boyunca kayan hareket; üç tonlu yüzeyler",
    istem: "GÖRSEL DİL — İzometrik: Her blok üç yüz tonuyla boyanır; üst yüz y.palet.vurgu, yan yüzler y.palet.ikincil ve y.palet.soluk. Şekiller izometrik küp, prizma ve kat düzlemleridir, öğeler ızgara düğümlerine oturur. Hareket keskin ve ölçülüdür: bloklar eksen boyunca kayar, metin yüzey eğimine uyar. Bu dil c.transform ile otuz derecelik izometrik eksen dönüşümü ve üç yüzlü kutu olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["kurumsal", "veri", "minimal"],
    sekil_aileleri: ["izometrik", "dolu_ikon", "keskin_geometrik"],
  }),
  kart("kk", "Kâğıt Kesik", "Paper Cut", {
    palet: "üç ton katman (bg, soluk, ikincil) ve vurgu", palet_varyant: { bg_L: 8, vurgu_S: -10 },
    sekil: "kesik kenarlı düz katmanlar, ofset gölge", hareket: "yayli", tipo: "orta kalın, katmanın üstünde",
    kompozisyon: "önde, ortada ve arkada üç düzlem",
    teknik_zorunlu: { api: ["c.translate"], sekil: ["ofset_golge", "paralaks_katman", "kesik_kenar"] },
    ipucu: "katmanlı, yumuşak gölgeli düz yüzeyler; yaylı ve sakin hareket",
    istem: "GÖRSEL DİL — Kâğıt Kesik: Katmanlar y.palet.bg, y.palet.soluk ve y.palet.ikincil tonlarındadır, tek vurgu y.palet.vurgu. Şekiller kesik kenarlı düz kâğıt katmanlarıdır ve her biri altındaki katmana kısa bir ofset gölge düşürür. Hareket yaylı ve yumuşaktır: arka katman yavaş, ön katman hızlı kayar. Bu dil en az üç ofset gölgeli katman ve farklı paralaks hızı olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["organik", "pop", "editoryal"],
    sekil_aileleri: ["organik", "yumusak", "kesik_katman"],
  }),
  kart("ic", "İnce Çizgi", "Line Art", {
    palet: "bg sade, fg ince kontur, vurgu tek çizgi", palet_varyant: { bg_L: 10, vurgu_S: -5 },
    sekil: "tek kalınlıkta kontur, dolgu yok", hareket: "akiskan", tipo: "ince, geniş harf aralığı",
    kompozisyon: "çizgi metni çerçeveler, bol boşluk",
    teknik_zorunlu: { api: ["y.cizgi"], sekil: ["kontur_ilerleme", "dolgu_yok"] },
    ipucu: "ince konturlar, bol boşluk, akışkan çizim hareketi; dolgu az",
    istem: "GÖRSEL DİL — İnce Çizgi: Arka plan y.palet.bg ile sade, konturlar y.palet.fg, tek vurgu çizgisi y.palet.vurgu. Bütün şekiller tek kalınlıkta konturdur, hiçbir şekil dolgu almaz. Hareket akışkandır: çizgiler ilerleme değeriyle çizilerek belirir ve metni çerçeveler, çevrede bol boşluk kalır. Bu dil y.cizgi ilerlemesiyle çizim olmadan ya da dolgu kullanılarak uygulanmış sayılmaz.",
    tarz_uyum: ["minimal", "editoryal", "kurumsal"],
    sekil_aileleri: ["cizgi_ikon", "akiskan_egri", "organik"],
  }),
  kart("vr", "Veri Grafiği", "Data Graphic", {
    palet: "fg eksen, vurgu tek seri, soluk diğer seriler", palet_varyant: { vurgu_S: 10 },
    sekil: "eksen, çubuk, işaretçi, etiket çizgisi", hareket: "akiskan", tipo: "küçük etiket ve tek büyük sayı hiyerarşisi",
    kompozisyon: "veri alanı ekranın yüzde altmışı, başlık üstte",
    teknik_zorunlu: { api: ["y.cubuk", "y.sayac"], sekil: ["eksen", "sayi_buyume"] },
    ipucu: "verinin öne çıktığı sade düzen; değerler sırayla büyür, tek vurgu rengi",
    istem: "GÖRSEL DİL — Veri Grafiği: Eksenler y.palet.fg, öne çıkan seri y.palet.vurgu, diğer seriler y.palet.soluk. Şekiller eksen, çubuk, işaretçi ve etiket çizgisidir; veri alanı ekranın büyük kısmını kaplar, başlık üstte durur. Hareket akışkandır: değerler sırayla büyür, etiket ardından gelir, tek büyük sayı küçük etiketlerin üstünde öne çıkar. Bu dil y.cubuk ya da y.sayac ile eksen ve eğriyle büyüyen sayı olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["veri", "kurumsal", "editoryal"],
    sekil_aileleri: ["keskin_geometrik", "cizgi_ikon", "dolu_ikon"],
  }),
  kart("kl", "Kolaj", "Collage", {
    palet: "ikincil ve vurgu yamalar, bg kâğıt tonu", palet_varyant: { bg_hue: 5, vurgu_S: 5 },
    sekil: "yırtık kenarlı yamalar, bant şeritleri, hafif eğik", hareket: "keskin", tipo: "karışık ağırlık, kesilip yapıştırılmış etiket",
    kompozisyon: "üst üste binen, hafif dönük yamalar",
    teknik_zorunlu: { api: ["y.gurultu"], sekil: ["yirtik_kenar", "bant_serit", "egik_yama"] },
    ipucu: "üst üste binen eğik yamalar ve dokulu zemin; keskin, enerjik giriş",
    istem: "GÖRSEL DİL — Kolaj: Arka plan kâğıt tonunda y.palet.bg, yamalar y.palet.ikincil ve y.palet.vurgu. Şekiller yırtık kenarlı yamalar ve bant şeritleridir; yamalar üst üste biner ve en çok altı derece dönüktür. Hareket keskin ve yaylıdır: yamalar düşerek yerine yapışır, metin kesilip yapıştırılmış etiket gibi karışık ağırlıktadır. Bu dil gürültülü çokgenle yırtık kenar ve y.gurultu ile tane dokusu olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["pop", "retro", "editoryal"],
    sekil_aileleri: ["kesik_katman", "organik", "dolu_ikon"],
  }),
  kart("ec", "El Çizimi", "Hand Drawn", {
    palet: "fg kontur, vurgu fosforlu dolgu", palet_varyant: { vurgu_S: 15, bg_L: 4 },
    sekil: "düzensiz kontur, karalama dolgu, ok", hareket: "akiskan", tipo: "yuvarlak, hafif eğik",
    kompozisyon: "not defteri düzeni, oklar metne bağlanır",
    teknik_zorunlu: { api: ["y.rnd"], sekil: ["titrek_cizgi", "karalama_dolgu"] },
    ipucu: "el yapımı hissi, hafif titrek çizgiler ve fosforlu vurgu; samimi ton",
    istem: "GÖRSEL DİL — El Çizimi: Konturlar y.palet.fg, fosforlu dolgu y.palet.vurgu. Şekiller düzensiz kontur, karalama dolgu ve oklardır; düzen bir not defteri sayfası gibidir ve oklar metne bağlanır. Hareket akışkan ve titrektir: çizgiler her karede çok hafif oynar, metin yuvarlak ve hafif eğiktir. Bu dil her karede y.rnd ile tohumlu küçük sapma verilen titrek çizgi olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["organik", "pop", "minimal"],
    sekil_aileleri: ["organik", "cizgi_ikon", "akiskan_egri"],
  }),
  kart("ub", "Sahte-3B", "Faux 3D", {
    palet: "vurgu ön yüz, ikincil yan yüz, soluk gölge", palet_varyant: { kontrast: 5, vurgu_S: 5 },
    sekil: "ekstrüzyonlu blok, yuvarlak kenarlı nesne", hareket: "yayli", tipo: "kalın, ekstrüzyonlu başlık",
    kompozisyon: "merkez nesne, yerde yumuşak gölge",
    teknik_zorunlu: { api: ["c.scale"], sekil: ["perspektif_olcek", "dusen_golge", "ekstruzyon"] },
    ipucu: "hacimli, yumuşak gölgeli nesneler; derinlikten öne gelen yaylı hareket",
    istem: "GÖRSEL DİL — Sahte-3B: Nesnenin ön yüzü y.palet.vurgu, yan yüzü y.palet.ikincil, gölgesi y.palet.soluk. Şekiller ekstrüzyonlu bloklar ve yuvarlak kenarlı nesnelerdir; sahnenin merkezinde tek nesne durur ve yere yumuşak gölge düşer. Hareket yaylıdır: nesneler derinlikten öne gelir, başlık kalın ve ekstrüzyonludur. Bu dil uzaktakini küçülten perspektif ölçek, düşen gölge ve ekstrüzyon katmanı olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["pop", "kurumsal", "sinematik"],
    sekil_aileleri: ["yumusak", "izometrik", "dolu_ikon"],
  }),
  kart("gb", "Geometrik / Bauhaus", "Geometric / Bauhaus", {
    palet: "bg yüzde yetmiş, tek büyük vurgu bloğu, ikincil aksan", palet_varyant: { kontrast: 15, vurgu_S: 10 },
    sekil: "daire, kare, üçgen; düz dolgu, keskin kenar", hareket: "keskin", tipo: "kalın, büyük harf, sola yaslı",
    kompozisyon: "asimetrik üç kolon, metin sol üçte birde",
    teknik_zorunlu: { api: ["y.daire", "y.kutu"], sekil: ["ucgen", "duz_dolgu", "gradyan_yok"] },
    ipucu: "temel geometri, düz dolgu, geniş boşluk; kısa ve kararlı hareket",
    istem: "GÖRSEL DİL — Geometrik/Bauhaus: Arka plan y.palet.bg ile düz ve geniş; tek büyük blok y.palet.vurgu, küçük aksanlar y.palet.ikincil. Şekiller yalnız daire, kare ve üçgendir; düz dolgu, gradyan yok. Hareket keskin: öğeler kısa ve kararlı biçimde yerine oturur, salınım yok. Metin kalın ve büyük harf, sola yaslı, sol üçte birde. Bu dil yalnız temel geometriyle kurulursa uygulanmış sayılır.",
    tarz_uyum: ["kurumsal", "brutal", "minimal"],
    sekil_aileleri: ["keskin_geometrik", "dolu_ikon", "yumusak"],
  }),
  kart("rg", "Retro / Grain", "Retro / Grain", {
    palet: "sıcak bg, vurgu ve ikincil şeritler", palet_varyant: { bg_hue: 8, kontrast: -10 },
    sekil: "yuvarlak köşeli şerit, güneş halkası", hareket: "yayli", tipo: "kalın ve yuvarlak",
    kompozisyon: "şeritler köşegenden geçer",
    teknik_zorunlu: { api: ["y.gurultu", "y.halka"], sekil: ["tam_kare_tane", "paralel_serit"] },
    ipucu: "sıcak tonlar, tane dokusu ve kıvrılan şeritler; yaylı hareket",
    istem: "GÖRSEL DİL — Retro/Grain: Arka plan sıcak tonda y.palet.bg, şeritler y.palet.vurgu ve y.palet.ikincil. Şekiller yuvarlak köşeli paralel şeritler ve güneş halkasıdır; şeritler ekranı köşegenden geçer. Hareket yaylıdır: şeritler kıvrılarak girer, metin kalın ve yuvarlaktır. Bu dil bütün kareyi kaplayan y.gurultu tane katmanı ve paralel şeritler olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["retro", "pop", "organik"],
    sekil_aileleri: ["yumusak", "akiskan_egri", "dolu_ikon"],
  }),
  kart("fm", "Fotoğraf-Maskeli Şekiller", "Masked Shapes", {
    palet: "maskenin içi doku tonları (ikincil→vurgu), bg düz", palet_varyant: { bg_L: -10, vurgu_S: 5 },
    sekil: "büyük daire, kemer ve kare maskeler", hareket: "akiskan", tipo: "büyük, maskenin dışında",
    kompozisyon: "bir ile üç büyük maske, metin boş alanda",
    teknik_zorunlu: { api: ["c.clip"], sekil: ["maske_doku", "kemer_maske"] },
    ipucu: "büyük maskeli alanlar ve içlerinde yavaş kayan doku; akışkan ve sinematik",
    istem: "GÖRSEL DİL — Fotoğraf-Maskeli Şekiller: Arka plan y.palet.bg ile düz; maskelerin içi y.palet.ikincil tonundan y.palet.vurgu tonuna geçen dokudur. Şekiller bir ile üç büyük daire, kemer ya da kare maskedir; metin maskelerin dışındaki boş alanda büyük durur. Hareket akışkandır: maske açılır ve içindeki doku maskenin içinde yavaşça kayar. Fotoğraf ve logo kullanılmaz. Bu dil c.clip ile maske ve içinde y.gurultu ya da gradyan dokusu olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["editoryal", "sinematik", "minimal"],
    sekil_aileleri: ["organik", "kesik_katman", "akiskan_egri"],
  }),
  kart("ng", "Neon / Gece", "Neon / Night", {
    palet: "bg çok koyu, çizgi ve ışıma yalnız vurgu", palet_varyant: { bg_L: -40, vurgu_S: 15 },
    sekil: "kontur şekiller, ışıklı tabela hissi", hareket: "akiskan", tipo: "ince kontur metin, aralıklı",
    kompozisyon: "çizgiler kenardan gelir, metni çerçeveler",
    teknik_zorunlu: { api: ["c.shadowBlur"], sekil: ["isima", "iz_birakan_cizgi"] },
    ipucu: "çok koyu zemin, tek renkte ışıyan çizgiler; akışkan ve hızlı",
    istem: "GÖRSEL DİL — Neon/Gece: Arka plan çok koyu y.palet.bg, bütün çizgiler ve ışıma yalnız y.palet.vurgu. Şekiller ışıklı tabela gibi konturlardır; çizgiler ekranın kenarından gelir ve metni çerçeveler. Hareket akışkan ve hızlıdır: çizgiler arkasında iz bırakır, ışık hafifçe titreşir, metin ince konturlu ve aralıklıdır. Bu dil shadowBlur ile en çok iki katman ışıma ve iz bırakan çizgi olmadan uygulanmış sayılmaz.",
    tarz_uyum: ["neon", "sinematik", "kinetik"],
    sekil_aileleri: ["cizgi_ikon", "akiskan_egri", "keskin_geometrik"],
  }),
]);

// F12-4 şekil ailesi ekseni: sahne başına bir aile (yaraticiAta `sa`); kart ailelerin 3'ünü taşır (sekil_aileleri, yalnız worker).
// Açıklama sahne istemine ŞEKİL AİLESİ satırı olarak gider (öneridir); renk ve hareket dili karttan gelir, aile yalnız biçimi çeşitlendirir.
export const SEKIL_AILE = Object.freeze({
  organik: "yumuşak köşeler ve akış çizgileri; kavramı taşıyan şekilde, süs için değil",
  yumusak: "yuvarlak köşeli yumuşak bloklar ve hap biçimleri; dolgun, sıcak",
  kesik_katman: "iki üç düz katman, hafif kaydırılmış gölge; kâğıt kesik hissi",
  cizgi_ikon: "tek kalınlıkta çizgi ikonlar ve konturlar; dolgu az, çizgi çok",
  akiskan_egri: "akışkan eğriler, dalgalar ve şerit yollar; kıvrım akışı ya da yolu anlatır",
  izometrik: "izometrik bloklar ve düzlemler; üç yüz tonu, derinlik",
  dolu_ikon: "dolu ikonlar ve düz piktogramlar; net siluet, büyük ölçek",
  keskin_geometrik: "keskin üçgenler, eşkenar dörtgenler, kesik çokgenler; daire ve kutudan kaçın",
});
export const SEKIL_AILE_KOD = Object.freeze(Object.keys(SEKIL_AILE));

// F12-5 yaratıcı brif alanları (yalnız worker): kullanıcının/İstemi geliştir'in şekil dili ve foto hissi. sekil_dili "oto" değilse
// yaratıcı atamada aile listesi SEKIL_DILI_AILE'den gelir (kullanıcı kazanır); Benzerini yap'ta (eb) kart kazanır, liste kullanılmaz.
// foto_hissi "his": gren, bokeh, vinyet, yumuşak ışık (sahne istemine FOTO HİSSİ satırı, yalnız k3).
export const SEKIL_DILI = Object.freeze(["oto", "yumusak", "keskin", "organik", "cizgisel"]);
export const FOTO_HISSI = Object.freeze(["yok", "his"]);
export const SEKIL_DILI_AILE = Object.freeze({
  yumusak: Object.freeze(["yumusak", "akiskan_egri", "dolu_ikon"]),
  keskin: Object.freeze(["keskin_geometrik", "kesik_katman", "izometrik"]),
  organik: Object.freeze(["organik", "akiskan_egri", "yumusak"]),
  cizgisel: Object.freeze(["cizgi_ikon", "akiskan_egri", "keskin_geometrik"]),
});

// Sahne başına aile dizisi (n uzunlukta). Liste = kartın sekil_aileleri (kart yoksa 8 aile), tohumla karıştırılır; ilk L sahne sırayla
// karışık listeyi alır (ilk = videonun ana ailesi), sonrası bir önceki sahnenin ailesi hariç rastgele. Ardışık tekrar yok; liste ≥3 ise
// n ≥ 3 için en az 3 aile. rnd: tohumlu üreteç (mulberry); yaratıcı atama tohumundan ayrı tohum kullanılır (eski vektörler değişmez).
// F12-5: liste (≥2 geçerli SEKIL_AILE kodu) verilirse kart yerine o kullanılır (kullanıcının sekil_dili seçimi, SEKIL_DILI_AILE).
export function aileSirala(rnd, gd, n, liste) {
  const ozel = Array.isArray(liste) ? liste.filter(a => Object.hasOwn(SEKIL_AILE, a)) : [];
  const k = gorselBul(gd), L = [...(ozel.length >= 2 ? ozel : k && Array.isArray(k.sekil_aileleri) && k.sekil_aileleri.length >= 2 ? k.sekil_aileleri : SEKIL_AILE_KOD)];
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  const out = [];
  for (let i = 0; i < n; i++) {
    if (i < L.length) { out.push(L[i]); continue; }
    const h = L.filter(x => x !== out[i - 1]);
    out.push(h[Math.min(h.length - 1, Math.floor(rnd() * h.length))]);
  }
  return out;
}

export const GORSEL_KOD = new Set(GORSEL_DIL.map(k => k.kod));
export const gorselBul = kod => GORSEL_DIL.find(k => k.kod === kod) || null;
export const HARIC_MAX = 10;

// rnd: tohumlu üreteç (aivideo.js mulberry). haric: yeniden eskiye kodlar (sunucu son 5 ∪ istemci gecmis_dil); katalog dışı
// kod sessizce düşer, en çok HARIC_MAX tutulur (12 zorunlu karttan en az 2 kalır). tarz açık seçildiyse (oto değil) önce
// tarz_uyum'da o tarz olan ve hariç olmayan kartlar; yoksa yalnız hariç süzgeci. Her zaman tek kod döner.
export function gorselSec(rnd, { haric = [], tarz, agirlik } = {}) {
  const h = [];
  for (const k of Array.isArray(haric) ? haric : []) if (GORSEL_KOD.has(k) && !h.includes(k) && h.length < HARIC_MAX) h.push(k);
  const havuz = GORSEL_DIL.filter(k => !h.includes(k.kod));
  if (!havuz.length) return h[h.length - 1] || GORSEL_DIL[0].kod; // aday yok: en eski kullanılan
  const uygun = tarz && tarz !== "oto" ? havuz.filter(k => k.tarz_uyum.includes(tarz)) : [];
  const L = uygun.length ? uygun : havuz;
  // video3 F6: agirlik { kod: 1..3 } verilirse konuya uyan kartlar en çok 3 kat ağırlıklı (hiçbir kart elenmez); verilmezse seçim bayt bayt aynı
  if (agirlik && typeof agirlik === "object") {
    const w = L.map(k => Math.min(3, Math.max(1, Number(agirlik[k.kod]) || 1)));
    let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) { x -= w[i]; if (x < 0) return L[i].kod; }
    return L[L.length - 1].kod;
  }
  return L[Math.min(L.length - 1, Math.floor(rnd() * L.length))].kod;
}

// Seçim tohumu (plan §1.3): aynı (uid, proje, day) her zaman aynı sayı. Çağıran mulberry(tohum) ile üreteç kurar.
export const gorselTohum = async (uid, proje, day) => parseInt((await sha(`${uid}|${proje}|${day}|gorsel`)).slice(0, 8), 16) >>> 0;

// SQLite/D1: SELECT/UPDATE'te "no such column", INSERT'te "table … has no column named …".
export const semaEksik = e => noTable(e) || /no such column|has no column named/i.test(e?.message || "");

// konu izi (aivideo_gorsel.konu_iz, plan §0.2/§3.2-6): NFC + tr küçük harf + boşluk sadeleştirme; sha256 ilk 16 hane, metin saklanmaz.
// benzer (aivideo-turev.js) "ayni_konu" karşılaştırmasında aynı işlevi kullanmalı.
export const konuNormal = s => String(s ?? "").normalize("NFC").toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
export const konuIz = async konu => (await sha(konuNormal(konu))).slice(0, 16);

// Kullanıcının son n projesinin kartları (yeniden eskiye). Satırlar proje başına tekil (PK); haricProje (aynı projenin yeniden
// planı) sayılmaz. Şema eksikse [].
export async function sonGorseller(db, uid, n = 5, haricProje = "") {
  try {
    const { results } = await db.prepare("SELECT gorsel_dil FROM aivideo_gorsel WHERE user_id = ? AND gorsel_dil IS NOT NULL AND proje_id <> ? ORDER BY created_at DESC LIMIT ?")
      .bind(uid, String(haricProje || ""), n).all();
    return (results || []).map(r => r.gorsel_dil).filter(k => GORSEL_KOD.has(k));
  } catch (e) { if (semaEksik(e)) return []; throw e; }
}

// UPSERT deyimi (batch'e girer). imza ve ebeveyn_id NULL gelirse var olan korunur. Çağıran şema eksikliğini semaEksik ile sarar.
export function gorselYaz(db, { uid, proje, gorsel_dil, kip, tohum = null, imza = null, konu_iz = null, ebeveyn_id = null }) {
  return db.prepare(
    "INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?,?,?,?,?,?,?,?,?) " +
    "ON CONFLICT(user_id, proje_id) DO UPDATE SET gorsel_dil=excluded.gorsel_dil, kip=excluded.kip, tohum=excluded.tohum, " +
    "imza=COALESCE(excluded.imza, aivideo_gorsel.imza), konu_iz=excluded.konu_iz, ebeveyn_id=COALESCE(excluded.ebeveyn_id, aivideo_gorsel.ebeveyn_id)"
  ).bind(uid, proje, GORSEL_KOD.has(gorsel_dil) ? gorsel_dil : null, kip, tohum ?? null, imza ?? null, konu_iz ?? null, ebeveyn_id ?? null, Date.now());
}
