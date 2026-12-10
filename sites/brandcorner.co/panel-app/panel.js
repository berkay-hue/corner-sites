(function () {
  // Oturum yoksa girişe; 401 gelirse bc-app.js oturumu silip girişe döner (BC.guard)
  BC.guard = true;
  // OAuth dönüşü (?oauth=..&result=..#ticket=..): bilet adres çubuğunda ve geçmişte kalmasın diye hemen okunup silinir
  var RET = null, RET_P = null;
  (function () {
    var m = /[#&]ticket=([A-Za-z0-9_-]{16,128})/.exec(location.hash), q = /[?&]result=([a-z]+)/.exec(location.search);
    if (!m && !q && !/[?&]oauth=/.test(location.search)) return;
    RET = { ticket: m ? m[1] : null, denied: !!q && q[1] === "denied" };
    history.replaceState(null, "", location.pathname + "#profile");
  })();
  if (!BC.token()) { BC.toLogin(); return; }

  var PLATFORMS = ["instagram", "tiktok", "youtube", "x", "linkedin", "twitch"], CURRENCIES = ["TRY", "USD", "EUR"];
  var PL = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", x: "X", linkedin: "LinkedIn", twitch: "Twitch" };
  var URL_RE = /^https?:\/\/[^\s<>"]+$/;
  // tek kural: önizleme ve kayıt aynı; şema büyük harfle yazılsa da küçültülür
  function webNorm(w) { w = String(w || "").trim(); if (!w) return ""; return /^https?:\/\//i.test(w) ? w.replace(/^https?/i, function (x) { return x.toLocaleLowerCase("en-US"); }) : "https://" + w; }
  // Durum geçişleri sözleşmedeki OWNER_MOVES / CREATOR_MOVES ile aynı; içerik gönderimi (submitted) ayrı formda
  var OWNER_MOVES = { pending: ["accepted", "rejected"], submitted: ["approved", "revision"] }, CREATOR_MOVES = { invited: ["accepted", "declined"] };
  var D = {
    tr: {
      loading: "Yükleniyor…", retry: "Tekrar dene", wait: "Lütfen bekleyin…", logout: "Çıkış yap",
      copy: "© Brand Corner · Tüm hakları saklıdır.", help: "Yardım: info@saascorner.co", navLabel: "Panel menüsü", groupLabel: "Corner Group şirketleri",
      hello: "Merhaba {n}",
      skip: "Ana içeriğe geç", sheetClose: "Menüyü kapat", collapse: "Menüyü daralt", expand: "Menüyü genişlet", openMenu: "Menüyü aç", shortcut: " · Kısayol: [", gWork: "Çalışma alanı", gDisc: "Keşif", gAcct: "Hesap", iz: "Konum", nNew: "{n} bekleyen",
      trialLeft: "Deneme sürenizin bitmesine {n} gün kaldı.", trialLast: "Deneme süreniz bugün bitiyor.", trialPlans: "Planları gör", trialCell: "Deneme", trialOver: "Deneme süreniz bitti. Devam etmek için bir plan seçin.", trialEndShort: "Süre doldu", planPick: "Plan seç",
      eOffT: "Çevrimdışısınız", eOffD: "İnternet bağlantınız gelince tekrar deneyin.", eNetT: "Bağlantı kurulamadı", eLoadT: "Bu bölüm yüklenemedi", cfUndo: "Bu işlem geri alınamaz.",
      socSureD: "Bu hesabın ölçüm geçmişi ve içe aktarılan gönderileri silinir.", pDelD: "Gönderi ve ölçümleri bu cihazdan kaldırılır.",
      lead_brand: "Kampanyalarınızı yönetin, uygun influencer'ları bulun ve başvuruları değerlendirin.",
      lead_agency: "Müşterileriniz için kampanyaları tek yerden yönetin, influencer bulun ve başvuruları değerlendirin.",
      lead_influencer: "Size uygun kampanyaları bulun, başvurularınızı ve davetlerinizi takip edin.",
      role_brand: "Marka", role_agency: "Ajans", role_influencer: "Influencer",
      nOverview: "Genel bakış", nCampaigns: "Kampanyalar", nDiscover: "Influencer keşfi", nProfile: "Profil", nOpps: "Fırsatlar", nApps: "Başvurularım",
      nPosts: "Gönderiler", postsLead: "Paylaşımlarınızın beğeni, yorum, izlenme ve erişimini tek yerde izleyin.",
      nAudience: "Kitle", audLead: "Takipçi ve izleyicilerinizin yaş, cinsiyet ve ülke dağılımı: hesap geneli ve gönderi başına.",
      pvGrid: "Izgara", pvList: "Liste", pvView: "Görünüm", pRange: "Tarih", pRAll: "Tümü", pR7: "Son 7 gün", pR30: "Son 30 gün", pR90: "Son 90 gün", pR180: "Son 180 gün", pR365: "Son 365 gün",
      pType: "Tür", pTAll: "Tüm türler", pt_photo: "Fotoğraf", pt_video: "Video", pt_reel: "Reels / kısa video", pt_carousel: "Kaydırmalı", pt_story: "Hikâye",
      pPlat: "Platform", pPAll: "Tüm platformlar", pCount: "{n} gönderi", pNone: "Bu filtrelerle gönderi yok.", pClear: "Filtreleri temizle",
      pPrev: "Önceki", pNext: "Sonraki", pPage: "Sayfa {n}", pPager: "Sayfalar",
      mLikes: "Beğeni", mComments: "Yorum", mViews: "İzlenme", mEr: "Etkileşim oranı", pErNote: "Etkileşim oranı = (beğeni + yorum) ÷ erişim; erişim yoksa izlenme kullanılır.",
      pSampleNote: "Henüz gönderi eklemediniz. Aşağıdakiler gerçek değil, ekranın nasıl görüneceğini gösteren örnek verilerdir.",
      pLocal: "Elle girdiğiniz gönderiler şimdilik yalnız bu cihazda, bu tarayıcıda saklanır.",
      pSrv: "Gönderileriniz hesabınızda saklanır; her cihazdan görebilirsiniz.", pSrvNoDel: "Hesaptaki gönderiyi silme henüz yok.",
      pMove: "Sunucuya aktar", pMoveHint: "{n} gönderi yalnız bu cihazda duruyor. Bir kez hesabınıza aktarabilirsiniz.", pMoved: "{n} gönderi hesabınıza aktarıldı.",
      pAdd: "Gönderi ekle", pUrl: "Gönderi bağlantısı", pUrlHint: "Instagram, TikTok, YouTube ya da LinkedIn gönderisinin tam adresi (https://…).",
      pDate: "Paylaşım tarihi", pCaption: "Açıklama", pThumb: "Küçük resim adresi (isteğe bağlı)", pThumbHint: "Yalnız https:// ile başlayan bir resim adresi.",
      pSave: "Kaydet", pSaved: "Gönderi eklendi.", pBadUrl: "Geçerli bir https:// gönderi bağlantısı girin.", pBadDate: "Geçerli bir tarih seçin.", pBadNum: "Sayılar 0 ya da daha büyük tam sayı olmalı.", pDup: "Bu bağlantı zaten ekli.",
      pCsv: "CSV içe aktar", pCsvHint: "Sütunlar: url, date, type, likes, comments, views, reach, caption. İlk satır başlık olabilir; ayraç virgül ya da noktalı virgül. LinkedIn'in Shares.csv dosyası da olduğu gibi yüklenebilir.", pCsvFile: "CSV dosyası",
      pCsvGo: "İçe aktar", pCsvUpd: "{n} gönderiye yeni ölçüm eklendi.", pDataH: "Veri ekle", pCsvDone: "{n} gönderi eklendi.", pCsvSkip: "{n} satır atlandı (satır {r}).", pCsvEmpty: "Dosyada içe aktarılacak satır yok.", pCsvBig: "En fazla 500 satır içe aktarılabilir.", pCsvRead: "Dosya okunamadı.",
      pFull: "Bu cihazda yer kalmadı; gönderi kaydedilemedi.",
      pBack: "Gönderilere dön", pOpen: "Gönderiyi aç", pNotFound: "Bu gönderi bulunamadı.", pTimeline: "Zaman çizelgesi", pTlNone: "Zaman çizelgesi için en az iki ölçüm gerekir.",
      pSnap: "Ölçüm ekle", pSnapAt: "Ölçüm tarihi", pSnapOk: "Ölçüm eklendi.", pDel: "Gönderiyi sil", pDelQ: "Bu gönderi bu cihazdan silinsin mi?", pDeleted: "Gönderi silindi.",
      pSampleRO: "Örnek gönderiler düzenlenemez; kendi gönderinizi ekleyince örnekler kalkar.",
      pConn: "Otomatik bağlantılar", pConnOff: "Otomatik ölçüm çekme henüz açık değil. O zamana kadar gönderilerinizi elle ya da CSV ile ekleyebilirsiniz.",
      pConnSync: "Hesap bağlı; gönderileriniz her gün otomatik çekilir.", pConnOk: "Bağlı", pConnHow: "Bağladığınızda gönderileriniz buraya kendiliğinden gelir.", pConnGo: "Bağla",
      psPosts: "Gönderi", psReach: "Toplam erişim", psPer: "Gönderi başına {n}", psEr: "Ortalama etkileşim oranı", psEng: "{n} beğeni ve yorum", psTop: "En çok erişen", psFirst: "İlk gönderinizi ekleyin",
      pLiNote: "LinkedIn bağlantısı takipçi sayınızı ve tüm gönderilerinizin toplamlarını getirir. Yönettiğiniz şirket sayfalarının (en çok 2) gönderileri istatistikleriyle her gün kendiliğinden aktarılır. Kişisel gönderilerinizi LinkedIn'in veri arşivindeki Shares.csv dosyasıyla toplu ekleyin (LinkedIn > Ayarlar > Veri gizliliği > Verilerinin bir kopyasını al) ya da bağlantısını ölçüm girmeden tek tek ekleyin; bağlı hesap gösterim, erişim, tepki ve yorumunu her gün birkaç gönderi için çeker.",
      pOlder: "Daha eskileri getir", pOlderNote: "Otomatik senkron her hesaptan en yeni gönderileri alır: Instagram ve YouTube'da 200, TikTok'ta 100. Daha eskilerini görmek için \"Daha eskileri getir\"e basın; her basışta 200 gönderi daha gelir, hesabınızda toplam en çok 1000 gönderi tutulur.",
      pOlderAdded: "{n} eski gönderi eklendi.", pOlderMore: "Daha eskileri için yeniden basın.", pOlderEnd: "Bu hesabın tüm gönderileri geldi.", pOlderNone: "Bu hesapta getirilecek daha eski gönderi yok.",
      pOlderFull: "Gönderi sınırına (1000) ulaştınız; daha fazla gönderi eklenemez.", pOlderBusy: "Bu hesap şu an güncelleniyor; birkaç dakika sonra yeniden deneyin.",
      pOlderRate: "Bir saatte en çok 10 kez getirebilirsiniz; biraz sonra yeniden deneyin.", pOlderProv: "Platform şu an yanıt vermedi; biraz sonra yeniden deneyin.", pOlderConn: "Hesap bağlantısı kopmuş; Profil'den yeniden bağlayın.",
      pNoCap: "Açıklama yok",
      sCampaigns: "Kampanya", sOpen: "Açık kampanya", sPending: "Bekleyen başvuru", sApproved: "Onaylanan içerik",
      sReview: "Onay bekleyen içerik", sWork: "Aktif iş", sDone: "Tamamlanan", subNear: "En yakını: {n}", subTop: "En çok: {n}", subNext: "Sıradaki: {n}", ocTitle: "Açık kampanyalar", ocAll: "Tümü", ocEmpty: "Açık kampanyanız yok.", dLeft: "{n} gün kaldı", dLast: "Bugün son gün", dGone: "Süresi doldu",
      stPend: "Yeni başvurular", stInv: "Davet edilenler", stWork: "Çalışılıyor", stRev: "İçerik onayı",
      forYou: "Size uygun influencerlar", forYouGo: "Keşfet", forYouEmpty: "Henüz listelenen influencer yok.",
      oppsFor: "Size uygun fırsatlar", oppsAll: "Tümü", oppsEmpty: "Şu an size uygun yeni fırsat yok.",
      dailyT: "Bugün kalan başvuru hakkınız", dailyHint: "Her gün yenilenir. Seçici başvurular daha çok kabul alır.", dailyLater: "Sayaç sunucu güncellemesinden sonra görünecek.", dailyNone: "Sayaç henüz yok",
      ntTitle: "E-posta bildirimleri", nApp: "Yeni başvuru", nAppD: "Kampanyanıza biri başvurduğunda", nSub: "İçerik gönderildi", nSubD: "Onay bekleyen içerik geldiğinde", nWeek: "Haftalık özet", nWeekD: "Pazartesi sabahı tek e-posta",
      nInv: "Yeni davet", nInvD: "Bir marka sizi davet ettiğinde", nSt: "Başvuru durumu", nStD: "Kabul, red ve revizyonlarda", nMatch: "Yeni uygun fırsat", nMatchD: "Günde en fazla bir e-posta", ntLater: "Tercihleriniz kaydedilir; e-posta bildirimleri henüz gönderilmiyor.",
      sOpps: "Açık fırsat", sInvites: "Bekleyen davet", sActive: "Süren iş",
      doProfile: "Profilinizi tamamlayın", doNew: "Yeni kampanya oluşturun",
      waiting: "Sizi bekleyenler", waitEmpty: "Şu an sizi bekleyen bir iş yok.", waitAll: "Tümünü göster ({n})", inNew: "{n} yeni başvuru", inSub: "{n} içerik onay bekliyor", inDue: "Son tarih yaklaşıyor: {n}",
      inInvite: "{n} sizi davet etti", inRev: "Revizyon istendi", inAcc: "İçerik bağlantınızı gönderin", inProf: "%{n} tamamlandı", review: "İncele", openIt: "Aç",
      profCard: "Profil", profDone: "Tamamlanma", editProf: "Profili düzenle",
      kvTitle: "Verileriniz", kvLead: "Hesabınıza ait verilerin bir kopyasını JSON dosyası olarak indirin (KVKK md. 11).", kvBtn: "Verilerimi indir", kvDone: "Dosya indirildi.", kvSampleNote: "Sunucu dışa aktarımı açılana kadar dosya yalnız bu cihazdaki bilgileri içerir.", kvDelTitle: "Hesap ve veri silme", kvDelLead: "Hesabınızı ve verilerinizi sildirmek için bize yazın.", kvDelBtn: "Silme talebi gönder", kvDelSubj: "Brand Corner hesap ve veri silme talebi",
      nNotif: "Bildirimler", nfLead: "Başvurular, davetler ve içerik onayları burada toplanır.", nfUnread: "{n} okunmamış", nfAllRead: "Hepsi okundu.", nfMarkAll: "Tümünü okundu say", nfNone: "Yeni başvurular, davetler ve içerik onayları burada görünür.", nfNew: "Yeni", nfSampleNote: "Bildirim servisi açılınca gerçek bildirimleriniz burada görünür.", nfSApply: "Yaz koleksiyonu kampanyanıza yeni bir başvuru geldi.", nfSContent: "Bir influencer onayınız için içerik gönderdi.", nfSView: "Kampanya özetiniz 3 influencer tarafından görüntülendi.", nfSInvite: "Bir marka sizi kampanyasına davet etti.", nfSAccepted: "Başvurunuz kabul edildi.", nfSMetrics: "Gönderi ölçümlerinizi güncelleme zamanı.",
      nSettings: "Ayarlar", setLead: "Hesabınızı ve panelin görünümünü yönetin.", setAcct: "Hesap", setName: "Ad soyad", setEmail: "E-posta", setEmailHint: "E-postanızı değiştirmek için info@saascorner.co adresine yazın.", setPw: "Şifre", setPwHint: "Yeni şifre belirleme bağlantısını e-postanıza göndeririz.", setPwBtn: "Sıfırlama bağlantısı gönder", setPwSent: "Bağlantı gönderildi. Gelen kutunuzu kontrol edin.", setLook: "Görünüm", setLang: "Dil", setTheme: "Tema", thSys: "Sistem", thLight: "Açık", thDark: "Koyu", setOutLead: "Bu cihazda panelden çıkış yapın.",
      ckCompany: "Şirket adı", ckIndustry: "Sektör", ckCity: "Şehir", ckWebsite: "Web sitesi", ckBio: "Hakkında (en az 40 karakter)", ckClients: "Müşteri sayısı",
      ckNiches: "İlgi alanları", ckPlatform: "Takipçi sayısıyla en az bir platform", ckListed: "Markalara görünür profil",
      socTitle: "Sosyal hesaplar", socLead: "Hesabınızı resmî bağlantıyla bağlayın; takipçi ve etkileşim verileri markalara doğrulanmış olarak görünür.",
      socConnect: "Bağla", socCut: "Bağlantıyı kes", socSure: "{n} bağlantısı kesilsin mi?",
      socAvail: "Bağlı değil", socOn: "Bağlı", socOnAs: "Bağlı: {n}", socErr: "Son eşitleme başarısız; yeniden bağlamayı deneyin.",
      socNotConf: "Bu platform için bağlantı henüz yapılandırılmadı.", socNotConfS: "Yapılandırılmadı", socErrS: "Hata", socNoApi: "API yok", socReconnect: "Yeniden bağla", socAwait: "Metrik onayı bekleniyor", socSoonOwn: "Marka ve ajans hesaplarında sosyal hesap bağlama şu an açık değil. Kampanyalarınızı ve başvuruları panelden yönetebilirsiniz.", socLeadOwn: "Kurumsal sosyal hesaplarınızı resmî bağlantıyla bağlayın.", socLiName: "LinkedIn (kişisel profil)", socLiNote: "Kendi LinkedIn profiliniz ve yönettiğiniz şirket sayfaları bağlanır.", socLiOrgPage: "Şirket sayfası", socLiOrgFol: "{n} takipçi", socLiOrgPosts: "{n} gönderi aktarıldı", socLiOrgErr: "Şirket sayfası gönderileri için LinkedIn'i yeniden bağlayın.", socLiOrgFail: "Şirket sayfası gönderileri bu eşitlemede alınamadı; bir sonrakinde yeniden denenir.", socLiRevoke: "LinkedIn tarafındaki izni LinkedIn ayarlarından kaldırabilirsiniz.", socLiGo: "LinkedIn ayarları", socErrOff: "Son eşitleme başarısız; bağlama açılınca yeniden bağlanabilir.", setSocLead: "Hesap bağlantıları profil sayfasında.", setSocGo: "Profil › Sosyal hesaplar", socOff: "Hesap bağlama şu an kapalı.", onbTitle: "Hoş geldiniz! Hesaplarınızı bağlayın", onbLead: "Sosyal hesaplarınızı resmî bağlantıyla bağlayın; takipçi ve etkileşim verileriniz markalara doğrulanmış olarak görünür.", onbLeadOwn: "Kurumsal sosyal hesaplarınızı resmî bağlantıyla bağlayın.", onbHint: "İstediğiniz zaman Profil › Sosyal hesaplar bölümünden de bağlayabilirsiniz.", onbSkip: "Şimdilik geç", socOffRow: "Bağlama yakında açılacak",
      socSample: "örnek", socSampleNote: "Ölçüm bağlantısı henüz açık değil. Aşağıdaki sayılar gerçek değil, yalnızca nasıl görüneceğini gösteren örnek verilerdir.",
      socSampleNone: "Profilinize Instagram, TikTok ya da YouTube eklerseniz örnek ölçümleri burada görürsünüz.",
      socFol: "Takipçi", socViews: "Ort. izlenme", socLikes: "Ort. beğeni", socComm: "Ort. yorum", socImp: "Toplam gösterim", socReach: "Erişilen üye", socReact: "Toplam tepki", socCommT: "Toplam yorum", socShare: "Toplam paylaşım", socSave: "Kaydetme", socSend: "Mesajla gönderme", socClick: "Bağlantı tıklaması", socFollowC: "İçerikten takipçi", socProfC: "İçerikten profil ziyareti", socNoPosts: "Henüz paylaşım yok",
      socDone: "{n} hesabınız bağlandı.", socCutOk: "{n} bağlantısı kesildi.", socDenied: "Bağlantı izni verilmedi; isterseniz yeniden deneyebilirsiniz.",
      socTaken: "Bu hesap başka bir Brand Corner hesabına bağlı. Önce oradan bağlantıyı kesin.", socTicket: "Bağlantı süresi doldu ya da geçersiz; yeniden \"Bağla\"ya basın.",
      socForbidden: "Bu hesap için bağlantı kullanılamıyor.", socProvider: "Platform şu an yanıt vermedi; biraz sonra yeniden deneyin.", socOwner: "Bu bağlantı başka bir hesaptan başlatıldı, yeniden Bağla'ya basın.",
      perf: "Performans", mReach: "Erişim", mEng: "Etkileşim", mSpend: "Harcama", mEarn: "Kazanç", noData: "Veri yok", perfNote: "Bu ölçümler içerik bağlantıları ve ödemeler kaydedildikçe dolacak.", perfWin: "Son 30 gün", perfPosts: "Gönderi", mReachV: "Erişim / izlenme", perfTop: "En çok erişen veya izlenen gönderiler", perfAll: "Tüm gönderiler", perfNone: "Son 30 günde gönderi yok.", perfLast: "Son {n} gönderi", perfSampleNote: "Henüz gönderi eklemediniz; bu özet örnek veridir.",
      acctMenu: "Hesap menüsü", tabsLabel: "Panel sekmeleri",
      kTrig: "Ara veya git", kPh: "Sayfa, kampanya ara…", kPhOwn: "Sayfa, kampanya, influencer ara…", kLabel: "Komut paleti", kGo: "Git", kAct: "İşlemler", kPeople: "Influencer'lar",
      kNone: "Sonuç yok. Başka bir kelime deneyin.", kHintNav: "gezin", kHintOpen: "aç", kHintClose: "kapat", kDark: "Koyu temaya geç", kLight: "Açık temaya geç",
      kLang: "Dil: English'e geç", kHelp: "Yardım iste (e-posta)", kCount: "{n} sonuç",
      campLead: "Açık kampanyalarınız influencer'ların Fırsatlar listesinde görünür.",
      oppLead: "Markaların açık kampanyaları. Uyum puanı ilgi alanlarınıza ve platformlarınıza göre hesaplanır.",
      campEmpty: "Brifinizi, bütçenizi ve son başvuru tarihini girin. Açık kampanyanız influencer'ların Fırsatlar listesinde görünür.",
      oppEmpty: "Yeni kampanyalar açıldığında burada görünecek. Bu arada profilinizi tamamlayın; uyum puanınız nişlerinize ve platformlarınıza göre hesaplanır.",
      newCamp: "Yeni kampanya", newLead: "Kampanya oluşturulduğunda açık olur ve influencer'lar başvurabilir.",
      cntApps: "Başvuru: {n}", cntPending: "Bekleyen: {n}", cAll: "Tümü", campQ: "Kampanya ara", campQPh: "Başlıkta ara", campNone: "Bu filtreye uyan kampanya yok.",
      deadline: "Son tarih: {n}", created: "Oluşturuldu: {n}", updated: "Güncellendi: {n}",
      budget: "Bütçe: {n}", noBudget: "Bütçe belirtilmedi", from: "en az {n}", upTo: "en fazla {n}", match: "%{n} uyum", viewApply: "İncele ve başvur",
      fTitle: "Kampanya başlığı", fBrief: "Açıklama", fBriefHint: "Beklentilerinizi, içerik türünü ve teslim koşullarını yazın (en fazla 3000 karakter).",
      fNiches: "İlgi alanları", fNichesHint: "Listeden seçin ya da yazıp Enter'a basın; en fazla 5.", fPlatforms: "Platformlar",
      fMin: "En düşük bütçe", fMax: "En yüksek bütçe", fBudgetHint: "İsteğe bağlı. Boş bırakırsanız \"Bütçe belirtilmedi\" görünür.",
      fCurrency: "Para birimi", fDeadline: "Son tarih", qdLbl: "Son tarih için hızlı seçim", qd1w: "1 hafta", qd2w: "2 hafta", qd1m: "1 ay",
      crTitle: "Kampanya hazırlığı", ckTitle: "Başlık", ckBriefC: "Açıklama (en az 80 karakter)", ckCNiche: "En az 1 ilgi alanı", ckCPlat: "En az 1 platform", ckBudget: "Bütçe", ckDeadline: "Son tarih",
      cpvLbl: "Influencerlar böyle görecek", cpvTitle: "Kampanya başlığı", cpvBrief: "Açıklama burada görünür.",
      create: "Kampanyayı oluştur", saveChanges: "Değişiklikleri kaydet", cancel: "Vazgeç",
      campLimit: "Kampanya sınırına ulaştınız (en fazla 100 kampanya).", badBudget: "Bütçeyi tam sayı olarak girin.",
      tagsMax: "En fazla 5 niş girebilirsiniz.",
      fCompanyN: "Şirket adı", fAgencyN: "Ajans adı", fNichesT: "Nişler (en fazla 5)", nichesHint: "Eşleşme puanı nişlere göre hesaplanır.",
      nichesPh: "Örn. cilt bakımı — Enter ile ekle", tagsFull: "Sınıra ulaşıldı", tagRm: "Kaldır: {n}",
      fClientsT: "Müşteriler (en fazla 20)", clientsPh: "Örn. marka adı — Enter ile ekle", clientsHint: "Çalıştığınız markalar profilinizde görünür.", clientsLater: "Müşteri adları sunucu güncellemesinden sonra kaydedilecek; şimdilik sayısı kaydedildi.",
      ckNiches1: "Nişler (en az 1)", ckClient1: "En az bir müşteri", pvLbl: "Profil kartınız", pvSoon: "Influencerlar şimdilik yalnız görünen adınızı görüyor; diğer alanlar yakında.", pvLblC: "Markalar sizi böyle görüyor", pvBio: "Hakkında yazısı burada görünecek.",
      miniNew: "{n} yeni başvuru", miniNew1: "{n} yeni başvuru", miniAct: "{n} içerik onayı", miniAct1: "{n} içerik onayı", miniPpl: "{n} kişi", miniPpl1: "{n} kişi", dLeft1: "{n} gün kaldı", helpS: "Yardım", eHelp: "Sorun sürerse bize yazın:", eTryD: "Birkaç dakika sonra tekrar deneyin.", eCode: "Hata kodu: {n}", eAbove: "Üstteki Tekrar dene ile yeniden yüklenir.", ePart1T: "Bir bölüm yüklenemedi", ePartT: "Bazı bölümler yüklenemedi", ePartD: "Eksik: {n}. Gelen bilgiler aşağıda.", secNums: "Sayılar", eStatsT: "İstatistikler alınamadı", eStatsD: "Diğer bölümler güncel; yalnız sayılar eksik.", ocMore: "{n} kampanya daha",
      ni0: "cilt bakımı", ni1: "güzellik", ni2: "yaşam tarzı", ni3: "teknoloji", ni4: "oyun", ni5: "moda", ni6: "otomobil", ni7: "anne-çocuk", ni8: "seyahat", ni9: "yemek", ni10: "doğal ürünler", ni11: "erkek bakımı", ni12: "kendin yap", ni13: "spor", ni14: "sürdürülebilirlik", ni15: "ev", ni16: "tasarım",
      close: "Kampanyayı kapat", reopen: "Kampanyayı yeniden aç", edit: "Düzenle", iBrief: "Açıklama", iBudget: "Bütçe", iDeadline: "Son başvuru", iPlatforms: "Platformlar", iCreated: "Oluşturuldu", iNone: "—",
      appsTitle: "Başvurular ve davetler ({n})",
      appsEmpty: "Kampanyanız açık; influencer'lar başvurdukça kartları burada belirir. Beklemek yerine uygun profilleri siz davet edin.",
      colNew: "Yeni", colInvited: "Davet edildi", colWork: "Çalışılıyor", colReview: "İçerik onayı", colDone: "Onaylandı",
      colClosed: "Kapananlar ({n})", dnView: "Kart görünümü", dnRoomy: "Rahat", dnDense: "Sıkı", colEmpty: "Bu sütun boş.", revNote: "Revizyon notu", revNoteL: "Influencer'a not (isteğe bağlı)",
      goDiscover: "Influencer keşfine git", backCamps: "‹ Kampanyalar", backOpps: "‹ Fırsatlar",
      yourApp: "Başvurunuz", apply: "Başvuru yap", appMsg: "Markaya mesajınız",
      appMsgHint: "Bu kampanyaya neden uygun olduğunuzu kısaca anlatın (en fazla 1000 karakter).", sendApp: "Başvur",
      applyLimit: "Bugünkü başvuru sınırına ulaştınız (davetler de sayılır). Lütfen yarın tekrar deneyin.",
      applyExists: "Bu kampanyaya zaten başvurdunuz ya da davet aldınız.", applyClosed: "Bu kampanya artık başvuru almıyor.",
      rTitle: "Kampanya raporu", rApps: "Başvuru ve davet", rWork: "Çalışılıyor", rReview: "İncelemede", rDone: "Onaylanan", rContent: "İçerik", rNoContent: "İçerik bağlantıları gönderildikçe izlenme ve etkileşim toplamları burada görünür.",
      amTitle: "İçerik ölçümleri", amViews: "İzlenme", amLikes: "Beğeni", amComm: "Yorum",
      message: "Mesaj", content: "İçerik:", contentUrl: "İçerik bağlantısı", sendContent: "İçeriği gönder",
      st_open: "Açık", st_closed: "Kapalı", st_pending: "Bekliyor", st_invited: "Davet edildi", st_accepted: "Kabul edildi", st_rejected: "Reddedildi",
      st_declined: "Davet reddedildi", st_submitted: "İçerik gönderildi", st_revision: "Revizyon istendi", st_approved: "Onaylandı",
      do_o_accepted: "Kabul et", do_o_rejected: "Reddet", do_o_approved: "İçeriği onayla", do_o_revision: "Revizyon iste",
      do_c_accepted: "Daveti kabul et", do_c_declined: "Daveti reddet",
      sure_rejected: "Başvuru reddedilsin mi?",
      sure_declined: "Davet reddedilsin mi?",
      i_o_invited: "Influencer'ın yanıtı bekleniyor.", i_o_accepted: "Influencer'ın içeriği göndermesi bekleniyor.",
      i_o_revision: "Influencer'ın düzeltilmiş içeriği göndermesi bekleniyor.", i_o_submitted: "İçeriği inceleyin; onaylayın ya da revizyon isteyin.",
      i_c_invited: "Bu kampanyaya davet edildiniz.", i_c_pending: "Başvurunuz markanın değerlendirmesini bekliyor.",
      i_c_accepted: "Kabul edildi. İçeriğinizi yayınladıktan sonra bağlantısını gönderin.",
      i_c_revision: "Marka revizyon istedi. Düzeltilmiş içeriğin bağlantısını gönderin.",
      i_c_submitted: "İçeriğiniz markanın onayını bekliyor.", i_c_approved: "İçeriğiniz onaylandı.",
      appsLead: "Önce yapmanız gerekenler, sonra bekleyenler.",
      tabFit: "Size uygun", tabAll: "Tüm açık kampanyalar", oppQ: "Ara", oppQPh: "Kampanya veya marka ara", fSort: "Sıralama",
      sMatch: "En uyumlu", sDeadline: "Son tarihi yakın", sBudget: "Bütçesi yüksek (para birimine göre)", notApplied: "Başvurmadınız",
      oppCount: "{n} kampanya", oppCount1: "1 kampanya", oppNone: "Bu ölçütlere uyan kampanya yok.",
      oppNoFit: "İlgi alanlarınıza ve platformlarınıza uyan açık kampanya şu an yok.", showAll: "Tüm kampanyaları gör",
      secInv: "Davetler", secTodo: "Yapılacaklar", secWait: "İncelemede", secDone: "Tamamlananlar", secClosed: "Sonuçlanmayanlar ({n})",
      invitedBy: "{n} sizi davet etti",
      myAppsEmpty: "Açık kampanyalara başvurun ya da markaların davetlerini bekleyin; her adımı burada takip edersiniz.", goOpps: "Fırsatlara göz at",
      esHow: "Nasıl işler", esCampT: "İlk kampanyanızı oluşturun", esS1: "Kampanyayı oluşturun", esS2: "Başvuruları değerlendirin", esS3: "İçeriği onaylayın", esBrowse: "Influencer'lara göz at",
      esOppT: "Şu an açık kampanya yok", esAppsT: "Henüz başvuru yok", appsClosedE: "Bu kampanya başvuru almadan kapandı.", esMyT: "İlk başvurunuzu yapın", esI1: "Fırsat bulun", esI2: "Başvurun", esI3: "İçeriği gönderin",
      esDiscT: "Henüz listelenen influencer yok", esNfT: "Henüz bildirim yok",
      discLead: "Profil kartlarını inceleyip doğrudan davet edin.", discQ: "Ara", discQPh: "İsim veya şehir", allNiches: "Tüm ilgi alanları",
      fMinFol: "Takipçi", anyMin: "Her takipçi sayısı", fCity: "Şehir", allCities: "Tüm şehirler", dSort: "Sıralama", fMore: "Filtreler", sortRec: "Önerilen", sortFol: "Takipçi (çoktan aza)", sortName: "Ada göre (A–Z)", fReset: "Filtreleri temizle", discCount: "{n} influencer", discCount1: "1 influencer", discCap: "En yeni 100 profil yüklendi; filtreler yalnızca bu profiller içinde çalışır.", discCap50: "En uygun 50 profil gösteriliyor.", discMatch: "İlgi alanlarınıza göre en uygun profiller.", discMatchC: "Seçili kampanyaya en uygun profiller.", discNoNiche: "Profilinize ilgi alanı eklerseniz size en uygun profilleri öne çıkarırız.", discNoNicheC: "Bu kampanyada ilgi alanı yok; tüm profiller gösteriliyor.", discNoMatch: "Ortak ilgi alanı olan profil yok; tüm profiller gösteriliyor.", discMatchErr: "Eşleşmeler yüklenemedi; tüm profiller gösteriliyor.", viewProf: "Profili gör", inviteFor: "{n} için davet ediyorsunuz.",
      clearFor: "Temizle", drClose: "Kapat", drNoPlat: "Platform eklenmemiş.", crFull: "Tam profil ve son gönderiler", crBack: "← Keşfet", crNone: "Bu influencer bulunamadı ya da artık listelenmiyor.", crAccounts: "Hesap ölçümleri", crPosts: "Son gönderiler", crSampleBadge: "Örnek veri", crSampleNote: "Gönderi bağlantısı henüz açık değil; aşağıdakiler örnek gönderilerdir. Kampanyaya eklemeler yalnız bu tarayıcıda tutulur.", crTarget: "Kampanya", crAdd: "Kampanyaya ekle", crRemove: "Kampanyadan çıkar", crAdded: "Gönderi kampanyaya eklendi.", crRemoved: "Gönderi kampanyadan çıkarıldı.", crVerified: "doğrulandı", crOpenPost: "Gönderiyi aç", crNoPosts: "Henüz gönderi yok.", drHist: "Sizinle geçmiş", drHistNone: "Henüz birlikte çalışmadınız.",
      audTitle: "Kitle dağılımı", aud_followers: "Takipçiler", aud_engaged: "Bu ay etkileşenler", aud_viewers: "İzleyiciler (son 90 gün)", aud_viewers_all: "İzleyiciler (kanalın açıldığı günden bu yana)", aud_age: "Yaş", aud_gender: "Cinsiyet", aud_country: "Ülke", aud_city: "Şehir", audCountryViews: "Ülke (izlenme payı)", audF: "Kadın", audM: "Erkek", audU: "Belirtilmemiş", audYtNote: "Yaş ve cinsiyet yalnız oturum açmış izleyicilerden.", audIgMin: "Kitle dağılımı henüz yok. Instagram bu veriyi 100 ve üzeri takipçili hesaplara verir; bir sonraki eşitlemede güncellenir.", audYtWait: "Kitle dağılımı henüz yok. Bağlantınız kitle iznini içermiyorsa YouTube'u bir kez \"Yeniden bağla\" ile bağlayın; ölçümleriniz silinmez. Az izlenen kanallarda YouTube bu veriyi vermez.", audNone: "Bu platform kitle dağılımı (yaş, cinsiyet, ülke) vermiyor.", audNoneYet: "Kitle dağılımı henüz yok.",
      aud_industry: "Sektör", aud_seniority: "Kıdem", aud_function: "İş fonksiyonu", aud_size: "Şirket büyüklüğü (çalışan)", audAgeGrp: "Yaş grubu", audYoung: "Genç (13–24)", audAdult: "Yetişkin (25–44)", audMature: "Olgun (45+)", audLeanEq: "Dengeli", audLeanF: "Kadın ağırlıklı", audLeanM: "Erkek ağırlıklı", audTopAge: "en büyük dilim {n}", audTopCity: "en çok {n}", audLiNone: "LinkedIn kişisel profilde yalnız takipçi sayısını veriyor. Sektör, kıdem, iş fonksiyonu ve şirket büyüklüğü dağılımı yalnız LinkedIn şirket sayfası takipçilerinde var.", audProNote: "Sektör, kıdem ve şirket büyüklüğünü Instagram ve YouTube vermiyor; bu dağılım yalnız LinkedIn şirket sayfası takipçilerinde var.",
      audTotH: "Hesap geneli", audColPost: "Gönderi", audShowTable: "Tablo olarak gör", audShowChart: "Grafik olarak gör", audOther: "Diğer", audColShare: "Pay",
      audNoAcc: "Kitle dağılımı veren bağlı hesabınız yok. Instagram ya da YouTube'u Profil'den bağlayın. Yeni bağladıysanız kitle ilk eşitlemeden sonra burada görünür.",
     
     
      pAudH: "Bu gönderinin kitlesi", audPostViewers: "Bu videonun izleyicileri (yayından bu yana)",
      pAudNoPlat: "{n} gönderi başına kitle dağılımı (yaş, cinsiyet, ülke) vermiyor; bunu şimdilik yalnız YouTube videolar için veriyor. Hesabınızın genel kitlesi Kitle sayfasında.",
      pAudYtNone: "YouTube bu video için henüz kitle dağılımı vermedi. Her eşitlemede birkaç video sorulur; az izlenen videolarda YouTube gizlilik eşiği nedeniyle veri paylaşmaz.",
      pAudSample: "Örnek gönderide kitle dağılımı yok. Hesabınızı bağladığınızda YouTube videolarınızın kitlesi burada görünür.",
      audGoAll: "Hesabınızın genel kitlesini görün", audReconHint: "Yeniden bağlamak için Profil'e gidin",
      paYtH: "Bu videonun izleyicileri", paIgH: "Bu gönderinin sayıları (Instagram)", paCalcH: "Hesaplanan", paIgAcc: "Hesabın genel kitlesi (bu gönderiye özel değil)", paYtCh: "Kanal geneli (bu videoya özel değil)",
      paViews: "İzlenme", paMinutes: "İzlenme süresi (dk)", paAvgDur: "Ortalama izleme", paAvgPct: "Ortalama izlenme (%)", paSubs: "Kazanılan abone", paSubH: "Aboneler / abone olmayanlar", paSubY: "Aboneler", paSubN: "Abone olmayanlar",
      paTraffic: "Trafik kaynakları", paDevice: "Cihazlar", paNoRows: "Bu dönemde veri yok.", paSrc: "Kaynak: YouTube Analytics", paSrcIg: "Kaynak: Instagram", paUpd: "güncellendi {n}", paOpenYt: "Videoyu YouTube'da aç", paOpenIg: "Gönderiyi Instagram'da aç",
      tr_YT_SEARCH: "YouTube araması", tr_SUBSCRIBER: "Ana sayfa ve abonelik akışı", tr_RELATED_VIDEO: "Önerilen videolar", tr_SHORTS: "Shorts akışı", tr_EXT_URL: "Dış bağlantılar (Google araması dahil)", tr_NO_LINK_OTHER: "Doğrudan / bilinmeyen", tr_YT_CHANNEL: "Kanal sayfası", tr_PLAYLIST: "Oynatma listesi", tr_NOTIFICATION: "Bildirimler", tr_END_SCREEN: "Bitiş ekranı", tr_HASHTAGS: "Hashtag sayfaları", tr_ADVERTISING: "Reklam",
      dv_MOBILE: "Mobil", dv_DESKTOP: "Masaüstü", dv_TV: "TV", dv_TABLET: "Tablet", dv_GAME_CONSOLE: "Oyun konsolu", dv_UNKNOWN_PLATFORM: "Bilinmeyen",
      audUnshared: "YouTube'un paylaşmadığı", paDemoLow: "YouTube bu video için yaş ve cinsiyet paylaşmadı: {n} izlenme gizlilik eşiğinin altında (eşiği YouTube açıklamıyor).", paDemoLowN: "YouTube bu video için yaş ve cinsiyet paylaşmadı: izlenme sayısı gizlilik eşiğinin altında (eşiği YouTube açıklamıyor).", paLastCheck: "Son kontrol: {n}.",
      paUnlisted: "Liste dışı videolarda YouTube kitle verisi vermez.", paYtNew: "Yeni video: YouTube verileri 2–3 gün gecikmeli gelir.", paChFew: "Kanalın izlenmesi YouTube'un yaş ve cinsiyet için gizlilik eşiğinin altında; bu yüzden yaş-cinsiyet verisi yok.",
      paR_fresh: "Güncel", paR_busy: "Senkron sürüyor, birazdan tekrar deneyin", paR_not_connected: "Hesap bağlı değil", paR_upstream: "Platform şu an yanıt vermedi", paR_too_new: "Yeni video: veriler 2–3 gün içinde gelir", paFail: "Yeni veri alınamadı; kayıtlı veriler gösteriliyor.", paRefresh: "Yenile", paLoading: "Kitle verisi yükleniyor",
      paComOff: "Yorumlar kapalı", paSaved: "Kaydetme", paShares: "Paylaşım", paReposts: "Yeniden paylaşım", paProfile: "Profil ziyareti", paFollows: "Takip", paAvgWatch: "Ort. izleme süresi", paSkip: "Geçme oranı (ilk 3 sn)",
      paTLikes: "beğeni", paTComments: "yorum", paTSaved: "kaydetme", paTShares: "paylaşım", paTReach: "erişim", paNonFol: "En az {n} takip etmeyen hesaba ulaştı (bugünkü takipçi sayısına göre).", paErNoReach: "Erişim olmadan etkileşim oranı hesaplanamaz.",
      paIgNoDemo: "Instagram gönderi başına yaş ve cinsiyet vermez; aşağıdakiler hesabın genel kitlesidir.", paIgTop45: "Instagram ülke ve şehirlerde en fazla ilk 45'i verir; veriler 48 saate kadar gecikebilir.", paIgNoAcc: "Hesap geneli kitle verisi henüz yok.",
      paNoPlat: "{n} gönderi başına kitle verisi vermiyor; yukarıdaki sayılar gönderinin kendi ölçümleri.", paManual: "Elle eklenen gönderilerde gönderi başına kitle verisi yok; yukarıdaki sayılar sizin girdiğiniz ölçümler.", paStory: "Instagram hikâyelerinde gönderi başına kitle verisi yok; yukarıdaki sayılar hikâyenin kendi ölçümleri.",
      apPostH: "Gönderi başına kitle", apColPlat: "Platform", apColDate: "Tarih", apColNums: "Temel sayılar", apColDemo: "Yaş-cinsiyet", apAvgPct: "Ort. izlenme", apSubShare: "Abone payı",
      apVar: "Var", apLow: "Eşik altı", apUnl: "Liste dışı", apWait: "Bekliyor", apIgNo: "Instagram vermez", apNone: "Henüz YouTube veya Instagram gönderisi yok.", apNote: "Yaş ve cinsiyet gönderi başına yalnız YouTube'da gelir (oturum açmış izleyicilerden, gizlilik eşiğinin üstündeyse); Instagram gönderi başına yaş-cinsiyet vermez. Gönderiyi açınca tüm kitle verisi görünür.", apChTraffic: "Kanal geneli trafik kaynakları (son 90 gün)", apChDevice: "Kanal geneli cihazlar (son 90 gün)",
      pcAud: "Kitle verisi var", pcWait: "Bekliyor", pcWaitT: "Gönderi başına kitle verisi bekleniyor", pdMore: "Devamını göster", pdLess: "Daha az göster", pdOpen: "Orijinal gönderiyi aç",
      audR_no_scope: "Kitle dağılımı alınamadı: YouTube bağlantısında YouTube Analytics izni yok. \"Yeniden bağla\"ya basın ve Google izin ekranında YouTube Analytics kutusunu da işaretleyin.",
      audR_few: "YouTube bu kanalın kitle dağılımını hem son 90 gün hem kanalın açıldığı günden bu yana boş döndürdü; izleyici sayısı YouTube'un gizlilik eşiğinin altında kalınca böyle olur. İzlenme arttıkça kendiliğinden gelir.",
      audR_few0: "YouTube Analytics bu kanal için henüz hiç izlenme göstermiyor, bu yüzden kitle dağılımı da boş. Yeni videoların izlenmeleri Analytics'e birkaç gün gecikmeyle düşer; bir sonraki eşitlemede yeniden denenecek.",
      audR_error: "YouTube kitle raporu şu an alınamadı; bir sonraki eşitlemede yeniden denenecek.",
      audR_api_off: "YouTube kitle raporu şu an alınamıyor: YouTube Analytics API bizim tarafımızda kapalı. Açıldığında bir sonraki eşitlemede burada görünür; sizin bir şey yapmanız gerekmez.",
      drInvite: "Kampanyaya davet et", drNoOpen: "Davet edilebilecek açık kampanya yok: ya hepsinde zaten var ya da açık kampanyanız yok.",
      inviteInf: "Influencer davet et",
      discEmpty: "Influencer'lar profillerini markalara açtıkça burada listelenecek. Açık kampanyalarınız bu sırada Fırsatlar listesinde görünmeye devam eder.", discNone: "Bu ölçütlere uyan influencer bulunamadı.",
      needOpen: "Davet göndermek için önce açık bir kampanya oluşturun.",
      fNiche: "İlgi alanı", fPlatform: "Platform", allPlatforms: "Tüm platformlar",
      invite: "Davet et", sendInvite: "Daveti gönder", inviteTo: "Kampanya", inviteMsg: "Mesajınız (isteğe bağlı)",
      invitedOk: "Davet gönderildi. Yanıtı kampanya sayfasında görebilirsiniz.", pickCamp: "Seçili kampanya artık listede yok; bir kampanya seçin.", noCampLeft: "Davet edilecek kampanya kalmadı",
      inviteExists: "Bu influencer bu kampanyaya zaten başvurmuş ya da davet edilmiş.",
      inviteGone: "Kampanya kapalı ya da influencer artık listede değil. Sayfayı yenileyin.",
      profLeadO: "Kampanyalarınızda influencer'lar yalnızca görünen adınızı görür; diğer bilgiler hesabınızda saklanır.",
      profLeadC: "Profilinizi markalara açarsanız adınız, şehriniz, tanıtımınız, ilgi alanlarınız ve platformlarınız influencer keşfinde görünür. Başvurduğunuz ya da sizi davet eden kampanyaların sahipleri de bu bilgileri görür. E-posta adresiniz gösterilmez.",
      email: "E-posta:", accType: "Hesap türü:",
      fName: "Görünen ad", fNameHintO: "Kampanyalarınızda influencer'lar bu adı görür; marka ya da ajans adınızı yazabilirsiniz.", fNameHintC: "Markalar sizi bu adla görür.",
      fCompany: "Şirket", fIndustry: "Sektör", fClients: "Müşteri sayısı", fBio: "Hakkında", fWebsite: "Web sitesi",
      fListed: "Markalar beni bulabilsin", fListedHint: "İşaretlerseniz profiliniz markaların influencer keşfinde listelenir.",
      fPlats: "Platformlar", platsHint: "Kaldırmak için platformu boş (—) seçin.",
      platform: "Platform", handle: "Kullanıcı adı", followersL: "Takipçi sayısı", addPlat: "Platform ekle",
      save: "Kaydet", saved: "Kaydedildi.",
      tsCreated: "Kampanya oluşturuldu", tsSaved: "Kampanya güncellendi", tsClosed: "Kampanya kapatıldı", tsOpened: "Kampanya yeniden açıldı",
      stTitle: "İlk adımlar", stLead: "Sıradaki: {n}", stProg: "{n} adım tamamlandı", stStep: "Adım {n}", stDone: "tamamlandı", stHide: "İlk adımları gizle", stHidden: "İlk adımlar gizlendi", kStart: "İlk adımları göster",
      joProf: "Profil", joProfT: "Marka profilinizi tamamlayın", joProfD: "Şirket, sektör ve kısa tanıtım: influencer'lar başvurmadan önce buna bakar.", joProfC: "Profili tamamla",
      joCamp: "Kampanya", joCampT: "İlk kampanyanızı oluşturun", joCampD: "Bütçe, son tarih, niş ve platformları girin; açık kampanyanızı uygun influencer'lar hemen görür.", joCampC: "Kampanya oluştur",
      joInv: "Davet", joInvT: "Influencer'ları davet edin", joInvD: "Keşfet'te profilleri uyum puanına göre görün, beğendiklerinizi kampanyanıza davet edin.", joInvC: "Profilleri keşfet",
      joAcc: "Başvuru", joAccT: "Bir başvuruyu kabul edin", joAccD: "Başvuruları kampanya panosunda inceleyin; kabul ettiğiniz influencer içeriğini hazırlamaya başlar.", joAccC: "Başvuruları incele",
      joOk: "Onay", joOkT: "İlk içeriği onaylayın", joOkD: "Influencer paylaşım bağlantısını gönderince inceleyin; onaylayın ya da revizyon isteyin.", joOkC: "İçerikleri incele",
      jiProf: "Profil", jiProfT: "Profilinizi tamamlayın", jiProfD: "Şehrinizi, ilgi alanlarınızı, platformlarınızı ve kısa tanıtımınızı ekleyin; markalar sizi Keşfet'te böyle bulur.", jiProfC: "Profili tamamla",
      jiApply: "Başvuru", jiApplyT: "İlk başvurunuzu yapın", jiApplyD: "Size uyan fırsatlara kısa bir mesajla başvurun.", jiApplyC: "Fırsatlara göz at",
      jiHire: "İşbirliği", jiHireT: "Bir işbirliği kazanın", jiHireD: "Marka başvurunuzu kabul edince iş Başvurularım'da Yapılacaklar'a düşer.", jiHireC: "Başvurularım",
      jiSend: "Gönderim", jiSendT: "İçeriğinizi gönderin", jiSendD: "Paylaştığınız içeriğin bağlantısını gönderin; marka inceleyip onaylasın.", jiSendC: "Yapılacaklar",
      jiOk: "Onay", jiOkT: "İlk onayınızı alın", jiOkD: "Marka içeriğinizi onaylayınca iş Tamamlananlar'a geçer.", jiOkC: "Başvurularım",
      tsApplied: "Başvurunuz gönderildi", tsSeeApps: "Başvurularım", tsUndo: "Geri al", tsClose: "Bildirimi kapat", tsSomeone: "Başvuru",
      ts_o_accepted: "{n} kabul edildi", ts_o_rejected: "{n} reddedildi", ts_o_approved: "İçerik onaylandı: {n}", ts_o_revision: "{n} için revizyon istendi",
      ts_c_accepted: "Davet kabul edildi", ts_c_declined: "Davet reddedildi", ts_c_submitted: "İçerik gönderildi; markanın onayı bekleniyor",
      badWeb: "Web sitesi adresini http:// ya da https:// ile girin.",
      badClients: "Müşteri sayısını 0 ile 10.000 arasında bir tam sayı olarak girin.", badFollowers: "Takipçi sayısını tam sayı olarak girin.",
      followers: "{n} takipçi",
      nAdmin: "Yönetim", admLead: "Kullanıcılar, elle yapılan değişiklikler, senkron durumu ve Meta silme istekleri.", admOnly: "Bu sayfa yalnız yöneticiler içindir.", admTabs: "Yönetim bölümleri",
      admUsers: "Kullanıcılar", admEdits: "Elle değişiklikler", admSyncs: "Senkron", admMeta: "Meta silme",
      admRole: "Rol", admJoined: "Kayıt", admLast: "Son oturum", admPosts: "Gönderi", admConns: "Bağlantı",
      admPerm: "Elle düzeltme yetkisi", admPermL: "Elle düzeltme yetkisi: {n}", admOn: "Açık", admOff: "Kapalı", admAdmin: "Yönetici",
      admSee: "Gönderileri", admSeeL: "Gönderileri göster: {n}", admPostsOf: "Gönderiler: {n}", admNoPosts: "Bu kullanıcının gönderisi yok.", admHide: "Kapat",
      admFix: "Ölçümü düzelt", admFixHint: "Boş bıraktığınız alan olduğu gibi kalır.", admSaved: "Kaydedildi.", admChanged: "Değişen alan: {n}.", admNoChange: "Değişen alan yok.", admOneMet: "En az bir sayı girin.",
      admTime: "Zaman", admWho: "Değiştiren", admWhose: "Gönderi sahibi", admPost: "Gönderi", admDay: "Ölçüm günü", admField: "Alan", admChange: "Eski → yeni", admSrc: "Kaynak",
      src_manual: "Elle", src_import: "CSV", src_admin: "Yönetici", admQ: "E-postada ara", admNone: "Bu filtreye uyan kayıt yok.", admEmpty: "Henüz kayıt yok.", admDeleted: "silindi",
      admUser: "Kullanıcı", admPlat: "Platform", admAcc: "Hesap", admStatus: "Durum", admConnAt: "Bağlandı", admUpd: "Son güncelleme", admNext: "Sıradaki senkron", admErr: "Hata",
      ss_connected: "Bağlı", ss_error: "Hata", ss_revoked: "Kaldırıldı",
      admSyncHint: "Elle düzeltilen gün senkronla değişmez; sonraki günler senkrondan gelir.",
      admPlog: "Yetki geçmişi", admPlogNone: "Henüz yetki değişikliği yok.", admPermC: "Yetki", admAct: "İşlem", admGranted: "Verildi", admRevoked: "Geri alındı", perm_edit_metrics: "Elle düzeltme",
      admKind: "Tür", mk_deauthorize: "İzin kaldırma", mk_delete: "Veri silme", admCode: "Onay kodu", admMatched: "Eşleşen hesap",
      pNoPerm: "Bağlı hesaptan gelen sayıları değiştirmek için yönetici izni gerekir.", pCsvPerm: "{n} satır bağlı hesaptan geldiği için atlandı; yönetici izni gerekir."
    },
    en: {
      loading: "Loading…", retry: "Try again", wait: "Please wait…", logout: "Log out",
      copy: "© Brand Corner · All rights reserved.", help: "Help: info@saascorner.co", navLabel: "Panel menu", groupLabel: "Corner Group companies",
      hello: "Hi, {n}",
      skip: "Skip to main content", sheetClose: "Close menu", collapse: "Collapse menu", expand: "Expand menu", openMenu: "Open menu", shortcut: " · Shortcut: [", gWork: "Workspace", gDisc: "Discover", gAcct: "Account", iz: "Location", nNew: "{n} pending",
      trialLeft: "{n} days left in your trial.", trialLast: "Your trial ends today.", trialPlans: "See plans", trialCell: "Trial", trialOver: "Your trial has ended. Choose a plan to continue.", trialEndShort: "Trial ended", planPick: "Choose a plan",
      eOffT: "You're offline", eOffD: "Try again when you're back online.", eNetT: "Couldn't connect", eLoadT: "This section couldn't load", cfUndo: "This can't be undone.",
      socSureD: "This account's metric history and imported posts will be deleted.", pDelD: "The post and its measurements are removed from this device.",
      lead_brand: "Manage your campaigns, find the right influencers and review applications.",
      lead_agency: "Run campaigns for your clients in one place, find influencers and review applications.",
      lead_influencer: "Find campaigns that fit you and keep track of your applications and invites.",
      role_brand: "Brand", role_agency: "Agency", role_influencer: "Influencer",
      nOverview: "Overview", nCampaigns: "Campaigns", nDiscover: "Find influencers", nProfile: "Profile", nOpps: "Opportunities", nApps: "My applications",
      nPosts: "Posts", postsLead: "Track likes, comments, views and reach for your posts in one place.",
      nAudience: "Audience", audLead: "Age, gender and country breakdown of your followers and viewers: account-wide and per post.",
      pvGrid: "Grid", pvList: "List", pvView: "View", pRange: "Date", pRAll: "All time", pR7: "Last 7 days", pR30: "Last 30 days", pR90: "Last 90 days", pR180: "Last 180 days", pR365: "Last 365 days",
      pType: "Type", pTAll: "All types", pt_photo: "Photo", pt_video: "Video", pt_reel: "Reel / short", pt_carousel: "Carousel", pt_story: "Story",
      pPlat: "Platform", pPAll: "All platforms", pCount: "{n} posts", pNone: "No posts match these filters.", pClear: "Clear filters",
      pPrev: "Previous", pNext: "Next", pPage: "Page {n}", pPager: "Pages",
      mLikes: "Likes", mComments: "Comments", mViews: "Views", mEr: "Engagement rate", pErNote: "Engagement rate = (likes + comments) ÷ reach; views are used when reach is missing.",
      pSampleNote: "You haven't added any posts yet. The posts below are not real; they're sample data showing how this screen will look.",
      pLocal: "Posts you enter by hand are stored only on this device, in this browser, for now.",
      pSrv: "Your posts are stored in your account, so you can see them on any device.", pSrvNoDel: "Deleting a post from your account is not available yet.",
      pMove: "Move to my account", pMoveHint: "{n} posts are only on this device. You can move them to your account once.", pMoved: "{n} posts moved to your account.",
      pAdd: "Add a post", pUrl: "Post link", pUrlHint: "The full address of an Instagram, TikTok, YouTube or LinkedIn post (https://…).",
      pDate: "Posted on", pCaption: "Caption", pThumb: "Thumbnail address (optional)", pThumbHint: "Only an image address starting with https://.",
      pSave: "Save", pSaved: "Post added.", pBadUrl: "Enter a valid https:// post link.", pBadDate: "Pick a valid date.", pBadNum: "Numbers must be whole numbers, 0 or more.", pDup: "This link is already added.",
      pCsv: "Import CSV", pCsvHint: "Columns: url, date, type, likes, comments, views, reach, caption. The first row may be a header; comma or semicolon separated. LinkedIn's Shares.csv works as is.", pCsvFile: "CSV file",
      pCsvGo: "Import", pCsvUpd: "New measurements added to {n} posts.", pDataH: "Add data", pCsvDone: "{n} posts added.", pCsvSkip: "{n} rows skipped (row {r}).", pCsvEmpty: "The file has no rows to import.", pCsvBig: "You can import at most 500 rows.", pCsvRead: "Couldn't read the file.",
      pFull: "This device is out of space; the post couldn't be saved.",
      pBack: "Back to posts", pOpen: "Open post", pNotFound: "This post wasn't found.", pTimeline: "Timeline", pTlNone: "The timeline needs at least two measurements.",
      pSnap: "Add measurement", pSnapAt: "Measured on", pSnapOk: "Measurement added.", pDel: "Delete post", pDelQ: "Delete this post from this device?", pDeleted: "Post deleted.",
      pSampleRO: "Sample posts can't be edited; they disappear once you add your own post.",
      pConn: "Automatic connections", pConnOff: "Automatic metric sync isn't live yet. Until then you can add your posts by hand or with a CSV.",
      pConnSync: "Account connected; your posts sync automatically every day.", pConnOk: "Connected", pConnHow: "Once connected, your posts arrive here on their own.", pConnGo: "Connect",
      psPosts: "Posts", psReach: "Total reach", psPer: "{n} per post", psEr: "Average engagement rate", psEng: "{n} likes and comments", psTop: "Top by reach", psFirst: "Add your first post",
      pLiNote: "Connecting LinkedIn brings in your follower count and totals across all your posts. Posts from the company pages you manage (up to 2) are imported with their stats automatically every day. Bulk-add your personal posts with Shares.csv from your LinkedIn data archive (LinkedIn > Settings > Data privacy > Get a copy of your data), or add single post links without metrics; the connected account pulls impressions, reach, reactions and comments for a few posts every day.",
      pOlder: "Load older posts", pOlderNote: "Automatic sync picks up the newest posts from each account: 200 on Instagram and YouTube, 100 on TikTok. To see older ones, press \"Load older posts\"; each press brings 200 more, and your account keeps at most 1000 posts in total.",
      pOlderAdded: "{n} older posts added.", pOlderMore: "Press again for older ones.", pOlderEnd: "All posts from this account are in.", pOlderNone: "This account has no older posts to load.",
      pOlderFull: "You've reached the 1000-post limit; no more posts can be added.", pOlderBusy: "This account is updating right now; try again in a few minutes.",
      pOlderRate: "You can load older posts at most 10 times an hour; try again a bit later.", pOlderProv: "The platform didn't respond; try again a bit later.", pOlderConn: "The account connection was lost; reconnect it from Profile.",
      pNoCap: "No caption",
      sCampaigns: "Campaigns", sOpen: "Open campaigns", sPending: "Pending applications", sApproved: "Approved content",
      sReview: "Content awaiting approval", sWork: "Active work", sDone: "Completed", subNear: "Soonest: {n}", subTop: "Most: {n}", subNext: "Next up: {n}", ocTitle: "Open campaigns", ocAll: "All", ocEmpty: "You have no open campaigns.", dLeft: "{n} days left", dLast: "Last day today", dGone: "Expired",
      stPend: "New applications", stInv: "Invited", stWork: "In progress", stRev: "Content approval",
      forYou: "Influencers for you", forYouGo: "Discover", forYouEmpty: "No influencers are listed yet.",
      oppsFor: "Opportunities for you", oppsAll: "All", oppsEmpty: "No new matches right now.",
      dailyT: "Applications left today", dailyHint: "Resets daily. Focused applications get accepted more.", dailyLater: "The counter will appear after a server update.", dailyNone: "No counter yet",
      ntTitle: "Email notifications", nApp: "New application", nAppD: "When someone applies", nSub: "Content submitted", nSubD: "When content needs approval", nWeek: "Weekly summary", nWeekD: "One email on Monday morning",
      nInv: "New invite", nInvD: "When a brand invites you", nSt: "Application status", nStD: "On accept, reject, revision", nMatch: "New matching opportunity", nMatchD: "At most one email a day", ntLater: "Your choices are saved; email notifications aren't being sent yet.",
      sOpps: "Open opportunities", sInvites: "Pending invites", sActive: "In progress",
      doProfile: "Complete your profile", doNew: "Create a new campaign",
      waiting: "Waiting for you", waitEmpty: "Nothing is waiting for you right now.", waitAll: "Show all ({n})", inNew: "{n} new applications", inSub: "{n} content items awaiting approval", inDue: "Deadline coming up: {n}",
      inInvite: "{n} invited you", inRev: "Revision requested", inAcc: "Send your content link", inProf: "{n}% complete", review: "Review", openIt: "Open",
      profCard: "Profile", profDone: "Completion", editProf: "Edit profile",
      kvTitle: "Your data", kvLead: "Download a copy of your account data as a JSON file (KVKK art. 11).", kvBtn: "Download my data", kvDone: "File downloaded.", kvSampleNote: "Until server export is live, the file contains only the data on this device.", kvDelTitle: "Account and data deletion", kvDelLead: "To delete your account and data, write to us.", kvDelBtn: "Request deletion", kvDelSubj: "Brand Corner account and data deletion request",
      nNotif: "Notifications", nfLead: "Applications, invites and content approvals in one place.", nfUnread: "{n} unread", nfAllRead: "All caught up.", nfMarkAll: "Mark all as read", nfNone: "New applications, invites and content approvals show up here.", nfNew: "New", nfSampleNote: "Your real notifications will appear here once the service is live.", nfSApply: "New application to your summer collection campaign.", nfSContent: "A creator sent content for your approval.", nfSView: "Your campaign brief was viewed by 3 creators.", nfSInvite: "A brand invited you to its campaign.", nfSAccepted: "Your application was accepted.", nfSMetrics: "Time to update your post metrics.",
      nSettings: "Settings", setLead: "Manage your account and how the panel looks.", setAcct: "Account", setName: "Full name", setEmail: "Email", setEmailHint: "To change your email, write to info@saascorner.co.", setPw: "Password", setPwHint: "We will email you a link to set a new password.", setPwBtn: "Send reset link", setPwSent: "Reset link sent. Check your inbox.", setLook: "Appearance", setLang: "Language", setTheme: "Theme", thSys: "System", thLight: "Light", thDark: "Dark", setOutLead: "Log out of the panel on this device.",
      ckCompany: "Company name", ckIndustry: "Industry", ckCity: "City", ckWebsite: "Website", ckBio: "About (at least 40 characters)", ckClients: "Number of clients",
      ckNiches: "Niches", ckPlatform: "At least one platform with follower count", ckListed: "Profile visible to brands",
      socTitle: "Social accounts", socLead: "Connect your account officially; follower and engagement data shows to brands as verified.",
      socConnect: "Connect", socCut: "Disconnect", socSure: "Disconnect {n}?",
      socAvail: "Not connected", socOn: "Connected", socOnAs: "Connected: {n}", socErr: "Last sync failed; try reconnecting.",
      socNotConf: "Connections for this platform aren't set up yet.", socNotConfS: "Not configured", socErrS: "Error", socNoApi: "No API", socReconnect: "Reconnect", socAwait: "Awaiting metrics approval", socSoonOwn: "Connecting social accounts isn't available for brand and agency accounts right now. You can still manage your campaigns and applications in the panel.", socLeadOwn: "Connect your company's social accounts officially.", socLiName: "LinkedIn (personal profile)", socLiNote: "Connects your own LinkedIn profile and the company pages you manage.", socLiOrgPage: "Company page", socLiOrgFol: "{n} followers", socLiOrgPosts: "{n} posts imported", socLiOrgErr: "Reconnect LinkedIn to import your company page posts.", socLiOrgFail: "Company page posts couldn't be fetched this sync; they'll be retried on the next one.", socLiRevoke: "You can remove the permission on LinkedIn's side in your LinkedIn settings.", socLiGo: "LinkedIn settings", socErrOff: "Last sync failed; you can reconnect once connections reopen.", setSocLead: "Account connections live on your profile page.", setSocGo: "Profile › Social accounts", socOff: "Account connections are turned off right now.", onbTitle: "Welcome! Connect your accounts", onbLead: "Connect your social accounts officially; your follower and engagement data shows to brands as verified.", onbLeadOwn: "Connect your company's social accounts officially.", onbHint: "You can also connect them any time under Profile › Social accounts.", onbSkip: "Skip for now", socOffRow: "Connecting opens soon",
      socSample: "sample", socSampleNote: "Metric connections aren't live yet. The numbers below are not real; they're sample data showing how this will look.",
      socSampleNone: "Add Instagram, TikTok or YouTube to your profile to see sample metrics here.",
      socFol: "Followers", socViews: "Avg. views", socLikes: "Avg. likes", socComm: "Avg. comments", socImp: "Total impressions", socReach: "Members reached", socReact: "Total reactions", socCommT: "Total comments", socShare: "Total reshares", socSave: "Saves", socSend: "Sends", socClick: "Link clicks", socFollowC: "Followers from content", socProfC: "Profile views from content", socNoPosts: "No posts yet",
      socDone: "Your {n} account is connected.", socCutOk: "{n} disconnected.", socDenied: "Permission wasn't granted; you can try again.",
      socTaken: "This account is linked to another Brand Corner account. Disconnect it there first.", socTicket: "The connection expired or is invalid; press \"Connect\" again.",
      socForbidden: "Connections aren't available for this account.", socProvider: "The platform didn't respond; try again shortly.", socOwner: "This connection was started from another account; press Connect again.",
      perf: "Performance", mReach: "Reach", mEng: "Engagement", mSpend: "Spend", mEarn: "Earnings", noData: "No data", perfNote: "These metrics fill in as content links and payments are recorded.", perfWin: "Last 30 days", perfPosts: "Posts", mReachV: "Reach / views", perfTop: "Top posts by reach or views", perfAll: "All posts", perfNone: "No posts in the last 30 days.", perfLast: "Last {n} posts", perfSampleNote: "You haven't added any posts yet; this summary is sample data.",
      acctMenu: "Account menu", tabsLabel: "Panel tabs",
      kTrig: "Search or jump to", kPh: "Search pages, campaigns…", kPhOwn: "Search pages, campaigns, creators…", kLabel: "Command palette", kGo: "Go to", kAct: "Actions", kPeople: "Creators",
      kNone: "No results. Try another word.", kHintNav: "navigate", kHintOpen: "open", kHintClose: "close", kDark: "Switch to dark theme", kLight: "Switch to light theme",
      kLang: "Language: switch to Türkçe", kHelp: "Get help (email)", kCount: "{n} results",
      campLead: "Your open campaigns appear in influencers' Opportunities list.",
      oppLead: "Open campaigns from brands. Your match score is based on your niches and platforms.",
      campEmpty: "Add your brief, budget and application deadline. Open campaigns appear in influencers' Opportunities list.",
      oppEmpty: "New campaigns will show up here. Meanwhile, complete your profile; your match score is based on your niches and platforms.",
      newCamp: "New campaign", newLead: "A new campaign is open right away and influencers can apply.",
      cntApps: "Applications: {n}", cntPending: "Pending: {n}", cAll: "All", campQ: "Search campaigns", campQPh: "Search titles", campNone: "No campaigns match this filter.",
      deadline: "Deadline: {n}", created: "Created {n}", updated: "Updated {n}",
      budget: "Budget: {n}", noBudget: "Budget not specified", from: "from {n}", upTo: "up to {n}", match: "{n}% match", viewApply: "View and apply",
      fTitle: "Campaign title", fBrief: "Description", fBriefHint: "Describe what you expect, the content type and delivery terms (up to 3000 characters).",
      fNiches: "Niches", fNichesHint: "Pick from the list or type and press Enter; up to 5.", fPlatforms: "Platforms",
      fMin: "Minimum budget", fMax: "Maximum budget", fBudgetHint: "Optional. If left empty, \"Budget not specified\" is shown.",
      fCurrency: "Currency", fDeadline: "Deadline", qdLbl: "Quick deadline", qd1w: "1 week", qd2w: "2 weeks", qd1m: "1 month",
      crTitle: "Campaign readiness", ckTitle: "Title", ckBriefC: "Brief (at least 80 characters)", ckCNiche: "At least 1 niche", ckCPlat: "At least 1 platform", ckBudget: "Budget", ckDeadline: "Deadline",
      cpvLbl: "How creators will see it", cpvTitle: "Campaign title", cpvBrief: "Your brief appears here.",
      create: "Create campaign", saveChanges: "Save changes", cancel: "Cancel",
      campLimit: "You've reached the campaign limit (100 campaigns).", badBudget: "Enter the budget as a whole number.",
      tagsMax: "You can add up to 5 niches.",
      fCompanyN: "Company name", fAgencyN: "Agency name", fNichesT: "Niches (up to 5)", nichesHint: "Match score is calculated from your niches.",
      nichesPh: "E.g. skincare — press Enter to add", tagsFull: "Limit reached", tagRm: "Remove {n}",
      fClientsT: "Clients (up to 20)", clientsPh: "E.g. brand name — press Enter to add", clientsHint: "Brands you work with appear on your profile.", clientsLater: "Client names will be saved after a server update; the count is saved for now.",
      ckNiches1: "Niches (at least 1)", ckClient1: "At least one client", pvLbl: "Your profile card", pvSoon: "Creators only see your display name for now; the other fields are coming soon.", pvLblC: "How brands see you", pvBio: "Your about text appears here.",
      miniNew: "{n} new applications", miniNew1: "{n} new application", miniAct: "{n} to review", miniAct1: "{n} to review", miniPpl: "{n} people", miniPpl1: "{n} person", dLeft1: "{n} day left", helpS: "Help", eHelp: "If the problem persists, write to us:", eTryD: "Try again in a few minutes.", eCode: "Error code: {n}", eAbove: "Use Try again above to reload.", ePart1T: "One section couldn't load", ePartT: "Some sections couldn't load", ePartD: "Missing: {n}. Everything else is below.", secNums: "Numbers", eStatsT: "Stats couldn't load", eStatsD: "Everything else is up to date; only the numbers are missing.", ocMore: "{n} more campaigns",
      ni0: "skincare", ni1: "beauty", ni2: "lifestyle", ni3: "technology", ni4: "gaming", ni5: "fashion", ni6: "automotive", ni7: "parenting", ni8: "travel", ni9: "food", ni10: "natural products", ni11: "men's grooming", ni12: "DIY", ni13: "sports", ni14: "sustainability", ni15: "home", ni16: "design",
      close: "Close campaign", reopen: "Reopen campaign", edit: "Edit", iBrief: "Description", iBudget: "Budget", iDeadline: "Deadline", iPlatforms: "Platforms", iCreated: "Created", iNone: "—",
      appsTitle: "Applications and invites ({n})",
      appsEmpty: "Your campaign is open; cards appear here as influencers apply. Don't wait: invite suitable profiles yourself.",
      colNew: "New", colInvited: "Invited", colWork: "In progress", colReview: "Content review", colDone: "Approved",
      colClosed: "Closed ({n})", dnView: "Card density", dnRoomy: "Comfortable", dnDense: "Compact", colEmpty: "Nothing here.", revNote: "Revision note", revNoteL: "Note to the influencer (optional)",
      goDiscover: "Go to Find influencers", backCamps: "‹ Campaigns", backOpps: "‹ Opportunities",
      yourApp: "Your application", apply: "Apply", appMsg: "Message to the brand",
      appMsgHint: "Briefly explain why you're a good fit for this campaign (up to 1000 characters).", sendApp: "Apply",
      applyLimit: "You've reached today's application limit (invites count too). Please try again tomorrow.",
      applyExists: "You've already applied to or been invited to this campaign.", applyClosed: "This campaign is no longer accepting applications.",
      rTitle: "Campaign report", rApps: "Applications and invites", rWork: "In progress", rReview: "In review", rDone: "Approved", rContent: "Content", rNoContent: "View and engagement totals appear here as content links are submitted.",
      amTitle: "Content metrics", amViews: "Views", amLikes: "Likes", amComm: "Comments",
      message: "Message", content: "Content:", contentUrl: "Content link", sendContent: "Submit content",
      st_open: "Open", st_closed: "Closed", st_pending: "Pending", st_invited: "Invited", st_accepted: "Accepted", st_rejected: "Rejected",
      st_declined: "Declined", st_submitted: "Content submitted", st_revision: "Revision requested", st_approved: "Approved",
      do_o_accepted: "Accept", do_o_rejected: "Reject", do_o_approved: "Approve content", do_o_revision: "Request revision",
      do_c_accepted: "Accept invite", do_c_declined: "Decline invite",
      sure_rejected: "Reject this application?",
      sure_declined: "Decline this invite?",
      i_o_invited: "Waiting for the influencer's response.", i_o_accepted: "Waiting for the influencer to submit content.",
      i_o_revision: "Waiting for the influencer to submit revised content.", i_o_submitted: "Review the content, then approve it or request a revision.",
      i_c_invited: "You've been invited to this campaign.", i_c_pending: "Your application is waiting for the brand's review.",
      i_c_accepted: "Accepted. Once your content is live, submit its link.",
      i_c_revision: "The brand requested a revision. Submit the link to the revised content.",
      i_c_submitted: "Your content is waiting for the brand's approval.", i_c_approved: "Your content was approved.",
      appsLead: "What needs your action first, then what's waiting.",
      tabFit: "Good fit for you", tabAll: "All open campaigns", oppQ: "Search", oppQPh: "Search campaigns or brands", fSort: "Sort by",
      sMatch: "Best match", sDeadline: "Deadline soonest", sBudget: "Highest budget (by currency)", notApplied: "Not applied",
      oppCount: "{n} campaigns", oppCount1: "1 campaign", oppNone: "No campaigns match these filters.",
      oppNoFit: "No open campaigns match your niches and platforms right now.", showAll: "See all campaigns",
      secInv: "Invites", secTodo: "To do", secWait: "In review", secDone: "Completed", secClosed: "Not taken forward ({n})",
      invitedBy: "{n} invited you",
      myAppsEmpty: "Apply to open campaigns or wait for brand invites; you can follow every step here.", goOpps: "Browse opportunities",
      esHow: "How it works", esCampT: "Create your first campaign", esS1: "Create the campaign", esS2: "Review applications", esS3: "Approve the content", esBrowse: "Browse influencers",
      esOppT: "No open campaigns right now", esAppsT: "No applications yet", appsClosedE: "This campaign closed without any applications.", esMyT: "Make your first application", esI1: "Find an opportunity", esI2: "Apply", esI3: "Submit your content",
      esDiscT: "No listed influencers yet", esNfT: "No notifications yet",
      discLead: "Browse profile cards and invite directly.", discQ: "Search", discQPh: "Name or city", allNiches: "All niches",
      fMinFol: "Followers", anyMin: "Any follower count", fCity: "City", allCities: "All cities", dSort: "Sort", fMore: "Filters", sortRec: "Recommended", sortFol: "Followers (high to low)", sortName: "Name (A–Z)", fReset: "Clear filters", discCount: "{n} influencers", discCount1: "1 influencer", discCap: "The newest 100 profiles are loaded; filters only search within them.", discCap50: "Showing the 50 best matches.", discMatch: "Best matches for your niches.", discMatchC: "Best matches for the selected campaign.", discNoNiche: "Add niches to your profile and we will bring your best matches to the top.", discNoNicheC: "This campaign has no niches; showing all profiles.", discNoMatch: "No profiles share your niches; showing all profiles.", discMatchErr: "Matches could not be loaded; showing all profiles.", viewProf: "View profile", inviteFor: "Inviting for {n}.",
      clearFor: "Clear", drClose: "Close", drNoPlat: "No platforms added.", crFull: "Full profile and recent posts", crBack: "← Discover", crNone: "This influencer wasn't found or is no longer listed.", crAccounts: "Account metrics", crPosts: "Recent posts", crSampleBadge: "Sample data", crSampleNote: "The posts connection isn't live yet; these are sample posts. Campaign additions are kept only in this browser.", crTarget: "Campaign", crAdd: "Add to campaign", crRemove: "Remove from campaign", crAdded: "Post added to the campaign.", crRemoved: "Post removed from the campaign.", crVerified: "verified", crOpenPost: "Open post", crNoPosts: "No posts yet.", drHist: "History with you", drHistNone: "You haven't worked together yet.",
      audTitle: "Audience breakdown", aud_followers: "Followers", aud_engaged: "Engaged this month", aud_viewers: "Viewers (last 90 days)", aud_viewers_all: "Viewers (since the channel opened)", aud_age: "Age", aud_gender: "Gender", aud_country: "Country", aud_city: "City", audCountryViews: "Country (share of views)", audF: "Women", audM: "Men", audU: "Unspecified", audYtNote: "Age and gender come from signed-in viewers only.", audIgMin: "No audience breakdown yet. Instagram only provides it for accounts with 100+ followers; it updates on the next sync.", audYtWait: "No audience breakdown yet. If your connection doesn't include audience access, reconnect YouTube once with \"Reconnect\"; your metrics stay. YouTube doesn't provide it for channels with few views.", audNone: "This platform doesn't provide an audience breakdown (age, gender, country).", audNoneYet: "No audience breakdown yet.",
      aud_industry: "Industry", aud_seniority: "Seniority", aud_function: "Job function", aud_size: "Company size (employees)", audAgeGrp: "Age group", audYoung: "Young (13–24)", audAdult: "Adult (25–44)", audMature: "Mature (45+)", audLeanEq: "Balanced", audLeanF: "Mostly women", audLeanM: "Mostly men", audTopAge: "largest bracket {n}", audTopCity: "top city {n}", audLiNone: "LinkedIn only gives the follower count for personal profiles. Industry, seniority, job function and company size breakdowns exist only for LinkedIn company page followers.", audProNote: "Instagram and YouTube don't provide industry, seniority or company size; that breakdown exists only for LinkedIn company page followers.",
      audTotH: "Account-wide", audColPost: "Post", audShowTable: "Show as table", audShowChart: "Show as chart", audOther: "Other", audColShare: "Share",
      audNoAcc: "You have no connected account that provides an audience breakdown. Connect Instagram or YouTube from Profile. If you just connected one, the breakdown shows here after its first sync.",
     
     
      pAudH: "This post's audience", audPostViewers: "This video's viewers (since publishing)",
      pAudNoPlat: "{n} doesn't provide a per-post audience breakdown (age, gender, country); for now only YouTube does, per video. Your account-wide audience is on the Audience page.",
      pAudYtNone: "YouTube hasn't provided an audience breakdown for this video yet. A few videos are requested on each sync; for videos with few views YouTube doesn't share data because of its privacy threshold.",
      pAudSample: "Sample posts have no audience breakdown. Once you connect your account, your YouTube videos' audience shows up here.",
      audGoAll: "See your account-wide audience", audReconHint: "Go to Profile to reconnect",
      paYtH: "This video's viewers", paIgH: "This post's numbers (Instagram)", paCalcH: "Calculated", paIgAcc: "Account-wide audience (not specific to this post)", paYtCh: "Channel-wide (not specific to this video)",
      paViews: "Views", paMinutes: "Watch time (min)", paAvgDur: "Average view duration", paAvgPct: "Average percentage viewed", paSubs: "Subscribers gained", paSubH: "Subscribers / non-subscribers", paSubY: "Subscribers", paSubN: "Non-subscribers",
      paTraffic: "Traffic sources", paDevice: "Devices", paNoRows: "No data for this period.", paSrc: "Source: YouTube Analytics", paSrcIg: "Source: Instagram", paUpd: "updated {n}", paOpenYt: "Open the video on YouTube", paOpenIg: "Open the post on Instagram",
      tr_YT_SEARCH: "YouTube search", tr_SUBSCRIBER: "Home and subscription feed", tr_RELATED_VIDEO: "Suggested videos", tr_SHORTS: "Shorts feed", tr_EXT_URL: "External links (incl. Google search)", tr_NO_LINK_OTHER: "Direct / unknown", tr_YT_CHANNEL: "Channel page", tr_PLAYLIST: "Playlists", tr_NOTIFICATION: "Notifications", tr_END_SCREEN: "End screens", tr_HASHTAGS: "Hashtag pages", tr_ADVERTISING: "Advertising",
      dv_MOBILE: "Mobile", dv_DESKTOP: "Desktop", dv_TV: "TV", dv_TABLET: "Tablet", dv_GAME_CONSOLE: "Game console", dv_UNKNOWN_PLATFORM: "Unknown",
      audUnshared: "Not shared by YouTube", paDemoLow: "YouTube didn't share age and gender for this video: {n} views is below its privacy threshold (YouTube doesn't disclose the threshold).", paDemoLowN: "YouTube didn't share age and gender for this video: its views are below the privacy threshold (YouTube doesn't disclose the threshold).", paLastCheck: "Last checked: {n}.",
      paUnlisted: "YouTube doesn't provide audience data for unlisted videos.", paYtNew: "New video: YouTube data arrives 2–3 days late.", paChFew: "Your channel's views are below YouTube's privacy threshold for age and gender, so there's no age/gender data.",
      paR_fresh: "Up to date", paR_busy: "A sync is running, try again shortly", paR_not_connected: "Account not connected", paR_upstream: "The platform didn't respond right now", paR_too_new: "New video: data arrives within 2–3 days", paFail: "Couldn't fetch new data; showing stored data.", paRefresh: "Refresh", paLoading: "Loading audience data",
      paComOff: "Comments off", paSaved: "Saves", paShares: "Shares", paReposts: "Reposts", paProfile: "Profile visits", paFollows: "Follows", paAvgWatch: "Avg. watch time", paSkip: "Skip rate (first 3s)",
      paTLikes: "likes", paTComments: "comments", paTSaved: "saves", paTShares: "shares", paTReach: "reach", paNonFol: "Reached at least {n} accounts that don't follow you (based on today's follower count).", paErNoReach: "The engagement rate can't be calculated without reach.",
      paIgNoDemo: "Instagram doesn't provide age and gender per post; what follows is your account-wide audience.", paIgTop45: "Instagram gives at most the top 45 countries and cities; data can be up to 48 hours late.", paIgNoAcc: "No account-wide audience data yet.",
      paNoPlat: "{n} doesn't provide per-post audience data; the numbers above are the post's own metrics.", paManual: "Manually added posts have no per-post audience data; the numbers above are the ones you entered.", paStory: "Instagram stories have no per-post audience data; the numbers above are the story's own metrics.",
      apPostH: "Audience per post", apColPlat: "Platform", apColDate: "Date", apColNums: "Key numbers", apColDemo: "Age & gender", apAvgPct: "Avg. viewed", apSubShare: "Subscriber share",
      apVar: "Available", apLow: "Below threshold", apUnl: "Unlisted", apWait: "Pending", apIgNo: "Not provided by Instagram", apNone: "No YouTube or Instagram posts yet.", apNote: "Per-post age and gender come only from YouTube (signed-in viewers, above its privacy threshold); Instagram gives no per-post age or gender. Open a post to see all of its audience data.", apChTraffic: "Channel-wide traffic sources (last 90 days)", apChDevice: "Channel-wide devices (last 90 days)",
      pcAud: "Audience data", pcWait: "Pending", pcWaitT: "Waiting for per-post audience data", pdMore: "Show more", pdLess: "Show less", pdOpen: "Open original post",
      audR_no_scope: "Couldn't get the audience breakdown: your YouTube connection lacks YouTube Analytics access. Press \"Reconnect\" and also tick the YouTube Analytics box on Google's permission screen.",
      audR_few: "YouTube returned an empty audience breakdown for this channel, both for the last 90 days and since the channel opened; this happens when the viewer count is below YouTube's privacy threshold. It arrives on its own as views grow.",
      audR_few0: "YouTube Analytics doesn't show any views for this channel yet, so the audience breakdown is empty too. Views of new videos reach Analytics with a delay of a few days; it will be retried on the next sync.",
      audR_error: "The YouTube audience report couldn't be fetched right now; it will be retried on the next sync.",
      audR_api_off: "The YouTube audience report isn't available right now: the YouTube Analytics API is turned off on our side. Once it's on, it shows here after the next sync; you don't need to do anything.",
      drInvite: "Invite to a campaign", drNoOpen: "No open campaign to invite them to: they're already in all of them, or you have none open.",
      inviteInf: "Invite influencers",
      discEmpty: "Influencers appear here as they make their profiles visible to brands. Meanwhile your open campaigns stay in the Opportunities list.", discNone: "No influencers match these filters.",
      needOpen: "Create an open campaign before sending invites.",
      fNiche: "Niche", fPlatform: "Platform", allPlatforms: "All platforms",
      invite: "Invite", sendInvite: "Send invite", inviteTo: "Campaign", inviteMsg: "Your message (optional)",
      invitedOk: "Invite sent. You'll see the response on the campaign page.", pickCamp: "The selected campaign is no longer listed; pick a campaign.", noCampLeft: "No campaigns left to invite to",
      inviteExists: "This influencer has already applied to or been invited to this campaign.",
      inviteGone: "The campaign is closed or the influencer is no longer listed. Refresh the page.",
      profLeadO: "Influencers only see your display name on your campaigns; everything else stays in your account.",
      profLeadC: "If you make your profile visible, brands see your name, city, bio, niches and platforms in Find influencers. Owners of campaigns you apply to or are invited to also see this information. Your email address is never shown.",
      email: "Email:", accType: "Account type:",
      fName: "Display name", fNameHintO: "Influencers see this name on your campaigns; you can use your brand or agency name.", fNameHintC: "Brands see you under this name.",
      fCompany: "Company", fIndustry: "Industry", fClients: "Number of clients", fBio: "About", fWebsite: "Website",
      fListed: "Let brands find me", fListedHint: "If checked, your profile is listed in brands' Find influencers page.",
      fPlats: "Platforms", platsHint: "To remove a platform, set it to empty (—).",
      platform: "Platform", handle: "Username", followersL: "Followers", addPlat: "Add platform",
      save: "Save", saved: "Saved.",
      tsCreated: "Campaign created", tsSaved: "Campaign updated", tsClosed: "Campaign closed", tsOpened: "Campaign reopened",
      stTitle: "Getting started", stLead: "Next: {n}", stProg: "{n} steps done", stStep: "Step {n}", stDone: "done", stHide: "Hide getting started", stHidden: "Getting started hidden", kStart: "Show getting started",
      joProf: "Profile", joProfT: "Complete your brand profile", joProfD: "Company, industry and a short intro: creators check this before they apply.", joProfC: "Complete profile",
      joCamp: "Campaign", joCampT: "Create your first campaign", joCampD: "Set the budget, deadline, niches and platforms; matching creators see your open campaign right away.", joCampC: "Create campaign",
      joInv: "Invite", joInvT: "Invite creators", joInvD: "See profiles by match score in Discover and invite the ones you like to your campaign.", joInvC: "Discover profiles",
      joAcc: "Accept", joAccT: "Accept an application", joAccD: "Review applications on the campaign board; the creator you accept starts preparing content.", joAccC: "Review applications",
      joOk: "Approve", joOkT: "Approve your first content", joOkD: "When the creator sends the post link, review it and approve or ask for a revision.", joOkC: "Review content",
      jiProf: "Profile", jiProfT: "Complete your profile", jiProfD: "Add your city, interests, platforms and a short intro; this is how brands find you in Discover.", jiProfC: "Complete profile",
      jiApply: "Apply", jiApplyT: "Send your first application", jiApplyD: "Apply to opportunities that fit you with a short message.", jiApplyC: "Browse opportunities",
      jiHire: "Hired", jiHireT: "Land a collaboration", jiHireD: "When a brand accepts your application, the job moves to To do in My applications.", jiHireC: "My applications",
      jiSend: "Submit", jiSendT: "Submit your content", jiSendD: "Send the link to the post you shared so the brand can review and approve it.", jiSendC: "To do",
      jiOk: "Approval", jiOkT: "Get your first approval", jiOkD: "Once the brand approves your content, the job moves to Completed.", jiOkC: "My applications",
      tsApplied: "Application sent", tsSeeApps: "My applications", tsUndo: "Undo", tsClose: "Dismiss notification", tsSomeone: "Application",
      ts_o_accepted: "{n} accepted", ts_o_rejected: "{n} rejected", ts_o_approved: "Content approved: {n}", ts_o_revision: "Revision requested from {n}",
      ts_c_accepted: "Invite accepted", ts_c_declined: "Invite declined", ts_c_submitted: "Content sent; waiting for the brand's approval",
      badWeb: "Enter the website address starting with http:// or https://.",
      badClients: "Enter the number of clients as a whole number from 0 to 10,000.", badFollowers: "Enter followers as a whole number.",
      followers: "{n} followers",
      nAdmin: "Admin", admLead: "Users, manual changes, sync status and Meta deletion requests.", admOnly: "This page is for admins only.", admTabs: "Admin sections",
      admUsers: "Users", admEdits: "Manual changes", admSyncs: "Sync", admMeta: "Meta deletion",
      admRole: "Role", admJoined: "Joined", admLast: "Last session", admPosts: "Posts", admConns: "Connections",
      admPerm: "Manual edit permission", admPermL: "Manual edit permission: {n}", admOn: "On", admOff: "Off", admAdmin: "Admin",
      admSee: "Posts", admSeeL: "Show posts: {n}", admPostsOf: "Posts: {n}", admNoPosts: "This user has no posts.", admHide: "Close",
      admFix: "Correct measurements", admFixHint: "Fields you leave empty stay as they are.", admSaved: "Saved.", admChanged: "Fields changed: {n}.", admNoChange: "No fields changed.", admOneMet: "Enter at least one number.",
      admTime: "Time", admWho: "Changed by", admWhose: "Post owner", admPost: "Post", admDay: "Measured on", admField: "Field", admChange: "Old → new", admSrc: "Source",
      src_manual: "Manual", src_import: "CSV", src_admin: "Admin", admQ: "Search email", admNone: "No records match this filter.", admEmpty: "No records yet.", admDeleted: "deleted",
      admUser: "User", admPlat: "Platform", admAcc: "Account", admStatus: "Status", admConnAt: "Connected", admUpd: "Last updated", admNext: "Next sync", admErr: "Error",
      ss_connected: "Connected", ss_error: "Error", ss_revoked: "Revoked",
      admSyncHint: "A corrected day is kept by sync; later days come from sync.",
      admPlog: "Permission history", admPlogNone: "No permission changes yet.", admPermC: "Permission", admAct: "Change", admGranted: "Granted", admRevoked: "Revoked", perm_edit_metrics: "Manual edits",
      admKind: "Type", mk_deauthorize: "Deauthorization", mk_delete: "Data deletion", admCode: "Confirmation code", admMatched: "Matched accounts",
      pNoPerm: "Changing numbers that come from a connected account needs admin permission.", pCsvPerm: "{n} rows came from a connected account and were skipped; this needs admin permission."
    }
  };

  var L = BC.lang(), U = null, seq = 0, uid = 0, first = true, F = { q: "", niche: "", platform: "", min: "", city: "", sort: "", inviteFor: 0 };
  function $(id) { return document.getElementById(id); }
  var nav = $("nav"), view = $("view"), outB = $("out"), shell = $("shell"), side = $("side"), daralt = $("daralt");
  var scrim = $("scrim"), menuBtn = $("menuBtn"), sideTog = $("sideTog"), ben = $("ben"), benBtn = $("benBtn"), kTrig = $("kTrig"), barCta = $("barCta"), counts = {}, mob = window.matchMedia("(max-width: 859.98px)");

  function t(k, v) {
    var s = D[L][k] != null ? D[L][k] : D.en[k] != null ? D.en[k] : k;
    return v == null ? s : s.replace("{n}", function () { return String(v); });
  }

  // DOM yalnızca textContent/setAttribute ile kurulur (innerHTML yok)
  function el(tag, a, kids) {
    var n = document.createElement(tag), val;
    if (a) for (var k in a) {
      var v = a[k];
      if (v == null || v === false) continue;
      if (k === "text") n.textContent = v;
      else if (k === "value") val = v;
      else if (typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    add(n, kids);
    if (val != null) n.value = val;
    return n;
  }
  function add(n, kids) {
    if (kids == null || kids === false) return;
    if (Array.isArray(kids)) { kids.forEach(function (c) { add(n, c); }); return; }
    n.appendChild(typeof kids === "object" ? kids : document.createTextNode(String(kids)));
  }
  function fld(id, label, input, hint) {
    input.id = id;
    return [el("label", { for: id, text: label }), input, hint ? el("p", { class: "hint", text: hint }) : null];
  }
  function note() { return el("p", { class: "msg", role: "alert" }); }
  function okNote() { return el("p", { class: "ok", role: "status" }); }
  function say(m, s) { m.textContent = s; }
  function busy(b, on) {
    if (on) { b.setAttribute("data-t", b.textContent); b.textContent = t("wait"); b.disabled = true; }
    else { b.disabled = false; if (b.getAttribute("data-t")) b.textContent = b.getAttribute("data-t"); }
  }
  function isOwner() { return U.role === "brand" || U.role === "agency"; }

  // Biçimler: tarihler UTC "YYYY-MM-DD HH:MM:SS", son tarih "YYYY-MM-DD"; bütçede 0 ya da boş = belirtilmedi
  function locale() { return L === "tr" ? "tr-TR" : "en-US"; }
  function when(s) {
    var d = new Date(String(s || "").replace(" ", "T") + "Z");
    return isNaN(d) ? "" : d.toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
  }
  function day(s) {
    return /^\d{4}-\d{2}-\d{2}$/.test(s || "") ? new Date(s + "T00:00:00Z").toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "";
  }
  function num(n) { return Number(n || 0).toLocaleString(locale()); }
  // Hesap ölçüm kutuları [metin anahtarı, değer]: LinkedIn ortalama vermez; takipçi ve tüm gönderilerin toplamları gelir.
  // Ek toplamlar (kaydetme … profil ziyareti, 0013) yalnız ölçüldüyse gösterilir; eski ölçümde boş kutu çıkmaz
  function metList(a) {
    var tt = a.totals;
    if (tt) return [["socFol", a.followers], ["socImp", tt.impressions], ["socReach", tt.reach], ["socReact", tt.reactions], ["socCommT", tt.comments], ["socShare", tt.reshares]]
      .concat([["socSave", tt.saves], ["socSend", tt.sends], ["socClick", tt.link_clicks], ["socFollowC", tt.follows], ["socProfC", tt.profile_views]].filter(function (k) { return typeof k[1] === "number"; }));
    return [["socFol", a.followers], ["socViews", a.avg_views], ["socLikes", a.avg_likes], ["socComm", a.avg_comments]];
  }
  // Hesap bağlı ama hiç paylaşımı yok (posts_sampled 0). LinkedIn gönderi listesi çekmediği için hep 0 yazar; toplamları (totals) varsa sayılmaz
  function noPosts(a) { return !a.totals && a.posts_sampled === 0; }
  function money(n, cur) {
    try { return new Intl.NumberFormat(locale(), { style: "currency", currency: cur || "TRY", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n); }
    catch (e) { return num(n) + " " + (cur || ""); }
  }
  // Yalnız tutar (bütçe yoksa ""); budget() etiketli hâlini verir
  function budgetVal(c) {
    var lo = c.budget_min > 0 ? c.budget_min : 0, hi = c.budget_max > 0 ? c.budget_max : 0, cur = c.currency;
    if (!lo && !hi) return "";
    if (lo && hi) return lo === hi ? money(lo, cur) : money(lo, cur) + " – " + money(hi, cur);
    return lo ? t("from", money(lo, cur)) : t("upTo", money(hi, cur));
  }
  function budget(c) { var v = budgetVal(c); return v ? t("budget", v) : t("noBudget"); }

  // Ortak parçalar
  function badge(s) { return el("span", { class: "badge b-" + s, text: t("st_" + s) }); }
  function chips(niches, platforms) {
    var k = (niches || []).map(function (x) { return el("span", { class: "chip", text: x }); });
    (platforms || []).forEach(function (p) { if (PL[p]) k.push(el("span", { class: "chip", text: PL[p] })); });
    return k.length ? el("div", { class: "chips" }, k) : null;
  }
  function handles(list) {
    var k = (list || []).filter(function (p) { return p && PL[p.platform]; }).map(function (p) {
      return el("li", { text: PL[p.platform] + (p.handle ? " · " + p.handle : "") + (p.followers > 0 ? " · " + t("followers", num(p.followers)) : "") });
    });
    return k.length ? el("ul", { class: "handles" }, k) : null;
  }
  function quote(s) { return s ? el("div", { class: "quote" }, [el("span", { class: "ql", text: t("message") }), el("p", { class: "prose", text: s })]) : null; }
  function contentLink(u) {
    if (!u || !URL_RE.test(u)) return null;
    return el("p", { class: "meta link" }, [el("span", { text: t("content") }), el("a", { href: u, target: "_blank", rel: "noopener noreferrer nofollow", text: u })]);
  }
  // İçerik ölçümleri (app/applications/:id/metrics): label_code "sample" → örnek rozeti, "no_data" → veri yok; hata/404 kartı bozmaz
  var AM = {}, AM_K = [["views", "amViews"], ["likes", "amLikes"], ["comments", "amComm"]];
  function hasContent(a) { return !!a.content_url && URL_RE.test(a.content_url); }
  function amGet(a) {
    var k = a.id + "|" + a.content_url;
    if (!AM[k]) AM[k] = BC.call("GET", "app/applications/" + a.id + "/metrics").then(function (d) { return d && d.metrics ? d.metrics : { err: {} }; }, function (e) { return { err: e || {} }; });
    return AM[k];
  }
  function amStats(keys, vals) {
    return keys.map(function (k) {
      var v = vals ? vals[k[0]] : null, has = typeof v === "number";
      return el("div", { class: "stat" }, [el("div", { class: "k", text: t(k[1]) }), el("div", { class: has ? "v" : "v na", text: has ? short(v) : t("noData") })]);
    });
  }
  function appMets(a) {
    if (!hasContent(a)) return null;
    var box = el("div", { class: "amets", hidden: true });
    amGet(a).then(function (m) {
      if (m.err) return;
      var lc = m.label_code;
      box.replaceChildren.apply(box, [el("p", { class: "amh" }, [el("span", { text: t("amTitle") }), lc === "sample" ? el("span", { class: "badge b-sample", text: t("socSample") }) : lc === "no_data" ? el("span", { class: "badge b-slate", text: t("noData") }) : null]),
        lc === "no_data" ? null : el("div", { class: "mets" }, amStats(AM_K, m))].filter(Boolean));
      box.hidden = false;
    });
    return box;
  }
  // Kampanya raporu (sahip): durum sayıları + içerik bağlantısı olan başvuruların izlenme/beğeni/yorum toplamı
  function campReport(apps) {
    var cnt = function (ss) { return apps.filter(function (a) { return ss.indexOf(a.status) >= 0; }).length; };
    var withC = apps.filter(hasContent), hid = "r" + (++uid), bs = el("span", { class: "rb" });
    var TK = [["content", "rContent"]].concat(AM_K);
    var tot = el("div", { class: "mets m4" }, amStats(TK, { content: withC.length }));
    if (withC.length) Promise.all(withC.map(amGet)).then(function (ms) {
      var ok = ms.filter(function (m) { return !m.err; }), sum = { content: withC.length };
      AM_K.forEach(function (k) { ok.forEach(function (m) { if (typeof m[k[0]] === "number") sum[k[0]] = (sum[k[0]] || 0) + m[k[0]]; }); });
      tot.replaceChildren.apply(tot, amStats(TK, sum));
      var miss = ms.some(function (m) { return m.err && crMissing(m.err); });
      if (ok.some(function (m) { return m.label_code === "sample"; }) || miss && !ok.length) bs.replaceChildren(el("span", { class: "badge b-sample", text: t("socSample") }));
    });
    return el("section", { class: "box crep", "aria-labelledby": hid }, [
      el("h2", { class: "lbl", id: hid }, [t("rTitle") + " ", bs]),
      el("div", { class: "mets m4" }, [["rApps", apps.length], ["rWork", cnt(["accepted", "revision"])], ["rReview", cnt(["submitted"])], ["rDone", cnt(["approved"])]].map(function (x) {
        return el("div", { class: "stat" }, [el("div", { class: "k", text: t(x[0]) }), el("div", { class: "v", text: num(x[1]) })]);
      })),
      tot,
      withC.length ? null : el("p", { class: "hint", text: t("rNoContent") })
    ]);
  }
  // İkinci seviye sayfalarda konum izi (.ck-iz): ata menü bağlantısı + geçerli sayfa (metni çizimden sonra h1'den doldurulur)
  function back(h) {
    return el("nav", { class: "ck-iz", "aria-label": t("iz") }, el("ol", null, [
      el("li", null, el("a", { href: h, text: tabAd(h.slice(1)) })),
      el("li", null, el("span", { "aria-current": "page", "data-iz-son": "" }))]));
  }
  // Sayfa başlığı (Sales .ph): solda h1 + alt satır (kaydırmalı), sağda işlemler; yalnız sunum
  function phd(h, lead, acts) {
    return el("div", { class: "ph" }, [el("div", { class: "ph-t" }, [el("h1", { text: h }), lead ? el("p", { class: "ph-s wr", text: lead }) : null]),
      acts ? el("div", { class: "acts" }, acts) : null]);
  }
  // Boş durum: başlıklıysa simge (ya da panoyu andıran soluk önizleme), başlık, açıklama, işlemler ve "Nasıl işler" adımları; başlıksız (filtre sonucu) sade kalır
  // o: { ic: simge, ti: başlık anahtarı, lv: başlık etiketi (h2), art: "board", steps: [anahtarlar] }
  function empty(s, cta, o) {
    o = o || {};
    var art = o.art === "board" ? el("div", { class: "es-art board", "aria-hidden": "true" }, [0, 1, 2].map(function (i) { return el("i", null, [el("b"), el("b"), i ? null : el("b")]); }))
      : o.ic && o.ti ? el("div", { class: "es-art", "aria-hidden": "true" }, el("span", { class: "es-ic" }, ic(o.ic)))
      : o.ic ? el("span", { class: "es-ic sm", "aria-hidden": "true" }, ic(o.ic)) : null;
    return el("div", { class: "box empty" + (o.ti ? "" : " sm") }, [
      art, o.ti ? el(o.lv || "h2", { class: "es-t", text: t(o.ti) }) : null, el("p", { text: s }),
      cta ? el("p", { class: "es-cta" }, cta) : null,
      o.steps ? el("ol", { class: "es-steps", "aria-label": t("esHow") }, o.steps.map(function (k) { return el("li", { text: t(k) }); })) : null
    ]);
  }
  function none(k, icon, cta, cls) { return el("div", { class: "cb none" }, [el("span", { class: "es-ic sm" + (cls ? " " + cls : ""), "aria-hidden": "true" }, ic(icon)), el("p", { text: t(k) }), cta || null]); }
  function stamp(c) { return c.deadline ? el("span", { text: t("deadline", day(c.deadline)) }) : null; }

  // Yönlendirme: #overview, #campaigns, #new, #campaign-<id>, #discover (marka/ajans), #applications, #posts, #post-<id>, #audience (influencer), #profile
  function route() {
    var h = location.hash.replace(/^#/, ""), m = /^campaign-(\d+)$/.exec(h);
    var pm = /^post-([a-z0-9]{1,24})$/.exec(h);
    if (pm && !isOwner()) return { name: "post", id: pm[1], tab: "posts" };
  var cm = /^creator-([a-z0-9]{1,24})$/.exec(h);
  if (cm && isOwner()) return { name: "creator", id: cm[1], tab: "discover" };
    if (m) return { name: "campaign", id: +m[1], tab: "campaigns" };
    // Yönetim yalnız auth/me admin: true olana; diğerleri için bilinmeyen sayfa gibi genel bakışa düşer
    if (h === "admin" && U && U.admin === true) return { name: "admin", tab: "admin" };
    var ok = ["overview", "campaigns", "profile", "settings", "notifications"].concat(isOwner() ? ["new", "discover"] : ["applications", "posts", "audience"]);
    if (ok.indexOf(h) < 0) h = "overview";
    return { name: h, tab: h === "new" ? "campaigns" : h };
  }
  // Simgeler: [etiket, öznitelikler] verisinden createElementNS ile (innerHTML yok)
  var ICONS = {
    home: [["path", { d: "M3 10.5 12 3l9 7.5" }], ["path", { d: "M5 9.5V21h14V9.5" }]],
    megaphone: [["path", { d: "M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" }], ["path", { d: "M16 9a4 4 0 0 1 0 6" }]],
    search: [["circle", { cx: 11, cy: 11, r: 7 }], ["path", { d: "m20 20-3.5-3.5" }]],
    user: [["circle", { cx: 12, cy: 8, r: 4 }], ["path", { d: "M4 21a8 8 0 0 1 16 0" }]],
    briefcase: [["rect", { x: 3, y: 7, width: 18, height: 13, rx: 2 }], ["path", { d: "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }]],
    list: [["rect", { x: 5, y: 4, width: 14, height: 17, rx: 2 }], ["path", { d: "M9 9h6M9 13h6M9 17h4" }]],
    inbox: [["path", { d: "M3 13h5l2 3h4l2-3h5" }], ["path", { d: "M5 5h14l2 8v6H3v-6z" }]],
    eye: [["path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" }], ["circle", { cx: 12, cy: 12, r: 3 }]],
    clock: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 7v5l3 2" }]],
    mail: [["rect", { x: 3, y: 5, width: 18, height: 14, rx: 2 }], ["path", { d: "m3 7 9 6 9-6" }]],
    refresh: [["path", { d: "M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3" }], ["path", { d: "M4 4v4h4M20 20v-4h-4" }]],
    link: [["path", { d: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7L11.5 6.8" }], ["path", { d: "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5" }]],
    send: [["path", { d: "M21 3 10 14" }], ["path", { d: "m21 3-7 18-4-7-7-4z" }]],
    check: [["path", { d: "m5 12 5 5 9-10" }]],
    plus: [["path", { d: "M12 5v14M5 12h14" }]],
    money: [["rect", { x: 2.5, y: 6, width: 19, height: 12, rx: 2 }], ["circle", { cx: 12, cy: 12, r: 2.5 }], ["path", { d: "M6 12h.01M18 12h.01" }]],
    cal: [["rect", { x: 3, y: 5, width: 18, height: 16, rx: 2 }], ["path", { d: "M3 10h18M8 3v4M16 3v4" }]],
    globe: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" }]],
    help: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01" }]],
    gear: [["circle", { cx: 12, cy: 12, r: 3 }], ["path", { d: "M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1" }]],
    logout: [["path", { d: "M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" }], ["path", { d: "M10 17l-5-5 5-5M5 12h11" }]],
    bell: [["path", { d: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" }], ["path", { d: "M10 21h4" }]],
    image: [["rect", { x: 3, y: 4, width: 18, height: 16, rx: 2 }], ["circle", { cx: 9, cy: 10, r: 2 }], ["path", { d: "m21 16-5-5-9 9" }]],
    moon: [["path", { d: "M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" }]],
    sun: [["circle", { cx: 12, cy: 12, r: 4 }], ["path", { d: "M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" }]],
    arrow: [["path", { d: "M5 12h14M13 6l6 6-6 6" }]],
    filter: [["path", { d: "M4 6h16M7 12h10M10 18h4" }]],
    play: [["path", { d: "M8 5.5v13l10.5-6.5z" }]],
    x: [["path", { d: "M6 6l12 12M18 6 6 18" }]],
    menu: [["path", { d: "M4 7h16M4 12h16M4 17h16" }]],
    alert: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 7.5v5.5M12 16.5h.01" }]],
    roomy: [["rect", { x: 4, y: 4, width: 16, height: 7, rx: 1.5 }], ["rect", { x: 4, y: 13, width: 16, height: 7, rx: 1.5 }]],
    dense: [["rect", { x: 4, y: 4, width: 16, height: 4, rx: 1 }], ["rect", { x: 4, y: 10, width: 16, height: 4, rx: 1 }], ["rect", { x: 4, y: 16, width: 16, height: 4, rx: 1 }]],
    chart: [["path", { d: "M4 20V10M10 20V4M16 20v-7M2 20h20" }]],
    shield: [["path", { d: "M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6z" }]],
    side: [["rect", { x: 3, y: 4, width: 18, height: 16, rx: 2 }], ["path", { d: "M9 4v16" }]]
  };
  function ic(name) {
    var NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("class", "i"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
    (ICONS[name] || []).forEach(function (p) {
      var n = document.createElementNS(NS, p[0]);
      for (var k in p[1]) n.setAttribute(k, p[1][k]);
      s.appendChild(n);
    });
    return s;
  }
  // Rolün menüsü: [sekme, etiket anahtarı, simge, (varsa) alt sekme çubuğundaki üst sekme] (menü, alt sekme çubuğu ve komut paleti ortak kullanır).
  // Dördüncü öğesi olan sekme mobil sekme çubuğunda yer almaz (en çok 5 yer); o sayfadayken üst sekmesi seçili görünür.
  function navItems() {
    var a = isOwner() ? [["overview", "nOverview", "home"], ["campaigns", "nCampaigns", "megaphone"], ["discover", "nDiscover", "search"], ["profile", "nProfile", "user"]]
      : [["overview", "nOverview", "home"], ["campaigns", "nOpps", "briefcase"], ["applications", "nApps", "list"], ["posts", "nPosts", "image"], ["audience", "nAudience", "chart", "posts"], ["profile", "nProfile", "user"]];
    // Yönetim mobil sekme çubuğunda yer almaz (hesap menüsünde #adm2)
    return U && U.admin === true ? a.concat([["admin", "nAdmin", "shield", "admin"]]) : a;
  }
  // alt: ikinci seviye sayfa (ör. kampanya ayrıntısı); ata menü öğesi aria-current="true" alır, "page" yalnız konum izindeki son öğededir
  function paintNav(tab, alt) {
    var items = navItems();
    ["ntf", "set", "adm2"].forEach(function (id) {
      var b = $(id), sec = { ntf: "notifications", set: "settings", adm2: "admin" }[id];
      if (b) { if (tab === sec) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }
    });
    var benB = $("benBtn");
    if (benB) benB.classList.toggle("on", tab === "settings" || tab === "notifications");
    // Sales kabuğu: iki grup (Çalışma alanı · Hesap). Bildirimler ve Ayarlar avatar menüsünde; menü sade kalır.
    // aria-current yalnız geçerli sayfada; sayaç rozeti görsel (aria-hidden), ekran okuyucu ", 3 bekleyen" duyar. Dar menüde data-ipucu adı gösterir.
    nav.textContent = "";
    // Sales kalıbı: gruplar (Çalışma alanı · Keşif · Hesap), boş grup çizilmez; öğeler ve sıraları navItems() ile aynı.
    var acct = items.filter(function (i) { return i[0] === "profile" || i[0] === "admin"; });
    var disc = items.filter(function (i) { return i[0] === "discover"; });
    var work = items.filter(function (i) { return acct.indexOf(i) < 0 && disc.indexOf(i) < 0; });
    var gruplar = [["gWork", work], ["gDisc", disc], ["gAcct", acct]].filter(function (g) { return g[1].length; });
    gruplar.forEach(function (g) {
      nav.appendChild(el("div", { class: "nav-h", text: t(g[0]) }));
      g[1].forEach(function (i) {
        var c = counts[i[0]], ad = t(i[1]);
        nav.appendChild(el("a", { href: "#" + i[0], "aria-current": i[0] === tab ? (alt ? "true" : "page") : null, "data-ipucu": ad }, [
          el("span", { class: "ni" }, ic(i[2])), el("span", { class: "lb", text: ad }),
          c ? el("span", { class: "cnt", "aria-hidden": "true", text: c > 99 ? "99+" : String(c) }) : null,
          c && i[0] !== tab ? el("span", { class: "ck-gizli", text: ", " + t("nNew", c) }) : null]));
      });
    });
    // Üst çubuk h1'i tekrar etmez (Sales kalıbı): Genel bakış dışında köke dönüş bağlantısı, Genel bakışta boş.
    // Üst çubukta hayalet "Yeni kampanya": yalnız kampanya sahibi rolde (isOwner, navItems ile aynı koşul), mevcut #new rotası
    if (barCta) {
      var yc = t("newCamp");
      barCta.hidden = !isOwner() || ["overview", "campaigns", "new"].indexOf(tab) >= 0;
      barCta.replaceChildren(ic("plus"), el("span", { class: "bar-cta-t", text: yc }));
      barCta.setAttribute("aria-label", yc);
      if (tab === "new") barCta.setAttribute("aria-current", "page"); else barCta.removeAttribute("aria-current");
    }
    var ba = $("barAd");
    if (ba) { ba.textContent = ""; if (tab !== "overview" || alt) ba.appendChild(el("a", { class: "bar-kok", href: "#overview" }, [el("span", { class: "bar-kok__ok", "aria-hidden": "true", text: "‹" }), document.createTextNode(t("nOverview"))])); }
  }
  // Menüdeki sayılar: sahip için yeni başvuru + onay bekleyen içerik, influencer için davet + süren işler. Hata yok sayılır.
  // app/stats her görünümde bir kez çekilir; söz görünüme argümanla geçer (genel bakış aynı yanıtı kullanır). Eski görünümün yanıtı rozeti ezmez.
  function loadCounts(my, tab, alt) {
    var stats = BC.call("GET", "app/stats");
    stats.then(function (d) {
      if (my !== seq) return;
      var a = (d.stats || {}).applications || {};
      counts = isOwner() ? { campaigns: (a.pending || 0) + (a.submitted || 0) } : { applications: (a.invited || 0) + (a.accepted || 0) + (a.revision || 0) };
      paintNav(tab, alt);
    }, function () {});
    return stats;
  }
  function show(kids) { view.textContent = ""; add(view, kids); }
  // Yükleme iskeleti: görünümün kaba taslağı (başlık + içerik). Ekran okuyucu yalnız "Yükleniyor…" okur.
  // w: genişlik yüzdesi (tamsayı) → data-yuzde; kabuk.css --yuzde ile genişliği verir (satır içi stil yok)
  function sk(cls, w) { return el("span", { class: "sk" + (cls ? " sk-" + cls : ""), "data-yuzde": w != null ? String(w) : null }); }
  function skWrap(kids) { return el("div", { class: "skv" }, [el("p", { class: "vh", text: t("loading") }), el("div", { "aria-hidden": "true" }, kids)]); }
  function skel(name) {
    var W = [46, 34, 52, 40, 30];
    var card = function (n, w) {
      var ls = [sk("t", w)];
      for (var i = 0; i < n; i++) ls.push(sk("l", [92, 78, 86, 64][i % 4]));
      return el("div", { class: "box" }, ls);
    };
    var rows = [];
    for (var i = 0; i < 5; i++) rows.push(el("div", { class: "row" }, [el("div", { class: "rm" }, [sk("t", W[i]), sk("l", 62)]), sk("pl")]));
    var body = name === "overview" ? [
      el("div", { class: "stats kpi" }, [0, 1, 2, 3].map(function () { return el("div", { class: "stat" }, [sk("k"), sk("v")]); })),
      el("div", { class: "ov" }, [el("div", null, [card(4, 34), card(3, 30)]), el("div", null, [card(3, 50), card(5, 26)])])
    ] : ["campaigns", "applications", "discover", "notifications", "posts"].indexOf(name) >= 0 ? [el("div", { class: "box rows" }, rows)]
      : ["campaign", "creator", "post"].indexOf(name) >= 0 ? [el("div", { class: "box" }, [sk("l", 88), sk("l", 72), el("div", { class: "ig" }, [0, 1, 2, 3].map(function () { return el("div", null, [sk("k"), sk("l", 80)]); }))]), card(4, 28)]
      : [card(3, 30), card(4, 26)];
    var btn = U && isOwner() && (name === "overview" || name === "campaigns") ? sk("b") : null;
    return skWrap([el("div", { class: "ph" }, [el("div", null, [sk("h"), sk("p")]), btn])].concat(body));
  }
  function skSoc() { return skWrap([0, 1].map(function () { return el("div", { class: "srow" }, [sk("c"), el("div", { class: "tx" }, [sk("t", 40), sk("l", 64)])]); })); }

  // soft: aynı görünümü işlem sonrası tazeler (kaydırma ve odak yerinde kalır)
  // SPOT: genel bakıştaki sayı kutusundan gelindi; sonraki çizimde hedef bölüm ([data-spot]) bir kez kaydırılıp kısa süre vurgulanır
  var SPOT = null;
  function render(soft) {
    var my = ++seq, r = route(), spot = SPOT;
    SPOT = null;
    paintNav(r.tab, r.name !== r.tab);
    var stats = loadCounts(my, r.tab, r.name !== r.tab);
    if (!soft) show(skel(r.name));
    return Promise.resolve().then(function () { return VIEWS[r.name](r, stats); }).then(function (kids) {
      if (my !== seq) return;
      show(kids);
      var sp = spot && view.querySelector('[data-spot="' + spot + '"]');
      if (!soft) {
        window.scrollTo(0, 0);
        var h = view.querySelector("h1");
        if (h && !first && !sp) { h.tabIndex = -1; h.focus(); }
        first = false;
      }
      if (sp) spotlight(sp);
      sonIsle();
    }, function (e) {
      if (my !== seq || e.code === "auth") return;
      // Hata da sayfanın kendi başlığıyla çizilir (menü adı = h1 = sekme başlığı); "Tekrar dene" görünümü yeniden yükler
      show([el("div", { class: "ph" }, el("div", null, el("h1", { text: tabAd(r.tab) }))), failBox(e, function () { render(); }, true)]);
      sonIsle();
    });
  }
  // Menüdeki ad (yoksa Ayarlar/Bildirimler); hata başlığı ve breadcrumb ataları için
  function tabAd(tab) {
    var it = navItems().filter(function (i) { return i[0] === tab; })[0];
    return it ? t(it[1]) : tab === "settings" ? t("nSettings") : tab === "notifications" ? t("nNotif") : "Brand Corner";
  }
  // Her çizimden sonra: breadcrumb son öğesi = h1, sekme başlığı = h1 · Brand Corner, deneme bandı, kit bileşenleri (seg, daralt…) bağlanır
  function sonIsle() {
    var h = view.querySelector("h1"), ad = h ? h.textContent.trim() : "";
    var s = view.querySelector("[data-iz-son]");
    var ata = s && s.closest(".ck-iz").querySelector("a");
    // Başlık atayla aynıysa (ör. bulunamayan içerik "Keşfet › Keşfet") iz bilgi taşımaz: tümüyle kaldırılır
    if (s && ad && ata && ata.textContent.trim() === ad) s.closest(".ck-iz").remove();
    else if (s && ad) s.textContent = ad;
    else if (s) s.parentNode.parentNode.removeChild(s.parentNode);
    document.title = (ad || tabAd(route().tab)) + " · Brand Corner";
    // Genel bakışta deneme bilgisi KPI şeridindeki "Deneme" hücresinde (planHucre); bant yalnız diğer görünümlerde
    var pd = planDurum(), pb = route().tab === "overview" && !(pd && pd.bitti) ? null : planBant();
    if (pb) view.insertBefore(pb, view.firstChild);
    var ba = $("barAd");
    if (ba && view.querySelector(".ck-iz")) ba.textContent = "";
    if (window.ck && ck.baslat) ck.baslat(view);
  }
  // Deneme bandı (yalnız marka/ajans hesabında ve auth/me deneme alanlarını döndürdüğünde): kalan gün + tek yükseltme yolu /pricing
  // Deneme durumu: null = deneme yok (ücretli plan / alan gelmedi); yoksa { bitti, kalan }
  function planDurum() {
    if (!U || !isOwner() || (!U.trial_ends_at && U.trial_ended !== true)) return null;
    var bitti = U.trial_ended === true, kalan = 0;
    if (!bitti) {
      var son = Date.parse(U.trial_ends_at);
      if (isNaN(son)) return null;
      kalan = Math.ceil((son - Date.now()) / 86400000);
      if (kalan < 0) bitti = true;
    }
    return { bitti: bitti, kalan: bitti ? 0 : kalan };
  }
  var DENEME_GUN = 14;
  // Genel bakış KPI şeridindeki deneme hücresi: kalan gün + ölçer + /pricing bağlantısı; bitmişse uyarı metni + "Plan seç"
  function planHucre() {
    var d = planDurum();
    if (!d) return null;
    var yuzde = d.bitti ? 0 : Math.max(0, Math.min(100, Math.round(d.kalan * 100 / DENEME_GUN)));
    return el("div", { class: "stat plan", "data-durum": d.bitti ? "bitti" : null }, [
      el("div", { class: "stat-h" }, [el("span", { class: "k", text: t("trialCell") }), el("a", { class: "stat-l", href: "/pricing", text: d.bitti ? t("planPick") : t("trialPlans") })]),
      el("b", { class: "v" + (d.bitti ? " uz" : ""), text: d.bitti ? t("trialEndShort") : d.kalan === 0 ? t("dLast") : t(d.kalan === 1 ? "dLeft1" : "dLeft", num(d.kalan)) }),
      d.bitti ? null : el("div", { class: "meter", "aria-hidden": "true" }, el("i", { "data-yuzde": String(yuzde) }))
    ]);
  }
  function planBant() {
    var d = planDurum();
    if (!d) return null;
    var bitti = d.bitti, kalan = d.kalan;
    // Bitti: kırmızı uyarı + birincil "Plan seç" (role=alert). Sürüyor: KPI "Deneme" hücresiyle aynı dil — etiket, değer, ince ölçer, ikincil bağlantı
    if (bitti) return el("div", { class: "ck-uyari plan-bant ck-uyari--hata", role: "alert" }, [
      el("p", { text: t("trialOver") }),
      el("a", { class: "ck-btn ck-btn--birincil ck-btn--b", href: "/pricing", text: t("planPick") })
    ]);
    var yuzde = Math.max(0, Math.min(100, Math.round(kalan * 100 / DENEME_GUN)));
    return el("div", { class: "plan-bant plan-serit" }, [
      el("span", { class: "k", text: t("trialCell") }),
      el("b", { class: "v", text: kalan === 0 ? t("dLast") : t(kalan === 1 ? "dLeft1" : "dLeft", num(kalan)) }),
      el("div", { class: "meter", "aria-hidden": "true" }, el("i", { "data-yuzde": String(yuzde) })),
      el("a", { class: "stat-l", href: "/pricing", text: t("trialPlans") })
    ]);
  }
  // Görünmüyorsa bölüme kaydırır, odağı başlığına taşır (ekran okuyucu oradan devam eder), çerçeveyi yakıp söndürür
  function spotlight(n) {
    var b = n.getBoundingClientRect(), calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (b.top < 0 || b.bottom > window.innerHeight) n.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    var h = n.querySelector("h2,h3");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    n.classList.add("spot");
    setTimeout(function () { n.classList.remove("spot"); }, 1600);
  }
  // İşlem sonrası kısa bildirim: kit toast'u (ck.toast). act: [etiket, fonksiyon] (ör. "Geri al") → eylemli toast kendiliğinden kapanmaz.
  function toast(msg, act, bad) {
    if (!window.ck || !ck.toast) return null;
    return ck.toast({ metin: msg, tur: bad ? "hata" : "basari", eylem: act ? act[0] : null, eylemFn: act ? act[1] : null });
  }
  // Hata → insan diliyle başlık + metin (ham hata metni gösterilmez). Çevrimdışı, bağlantı, 429 ve 5xx ayrı.
  function hataBilgi(e) {
    e = e || {};
    if (navigator.onLine === false) return { b: t("eOffT"), m: t("eOffD") };
    if (e.code === "net" || (e.name === "TypeError" && !e.status)) return { b: t("eNetT"), m: BC.msg("net") };
    if ((e.status === 429 || e.status >= 500) && window.ck && ck.hataMetni) { var h = ck.hataMetni(e); return { b: h.baslik, m: h.metin, k: h.kod }; }
    return { b: t("eLoadT"), m: BC.msg(e.code) };
  }
  // Ortak hata durumu (.ck-durum): simge, başlık, açıklama, (varsa) kod, "Tekrar dene". sessiz: görünüm açılışında (role=alert yalnız kullanıcı eyleminden sonra)
  function failBox(e, retry, sessiz, ust) {
    var h = hataBilgi(e);
    return el("div", { class: "ck-durum ck-durum--hata durum-kart", role: sessiz ? null : "alert" }, [
      el("span", { class: "ck-durum__ikon", "aria-hidden": "true" }, ic("alert")),
      el(ust ? "h1" : "h2", { class: "ck-durum__baslik", text: h.b }), // ust: sayfanın tek başlığı (açılış hatası)
      el("p", { class: "ck-durum__metin", text: h.k ? t("eTryD") : h.m }),
      h.k ? el("p", { class: "ck-durum__kod", text: t("eCode", h.k) }) : null,
      // Kalıcı sorun için çıkış yolu: mevcut destek adresi (footer'daki ile aynı)
      el("p", { class: "ck-durum__destek" }, [t("eHelp") + " ", el("a", { href: "mailto:info@saascorner.co?subject=Brand%20Corner%20panel", text: "info@saascorner.co" })]),
      retry ? el("div", { class: "ck-durum__eylem" }, el("button", { type: "button", class: "ck-btn ck-btn--ikincil ck-btn--b", text: t("retry"), onclick: retry })) : null
    ]);
  }
  // Kart içinde hata satırı: failBox ile aynı dil (simge, ayrı satırda kalın başlık, açıklama, varsa kod). retry yoksa düğme çizilmez
  // (sayfada ana hata kutusu varken tek "Tekrar dene" o kutuda kalır) ve satır duyurulmaz: role=alert yalnız Tekrar dene taşıyan satırda
  function failLine(e, retry) {
    var h = hataBilgi(e);
    return el("div", { class: "ierr", role: retry ? "alert" : null }, [
      el("span", { class: "ierr__ikon", "aria-hidden": "true" }, ic("alert")),
      retry ? el("p", { class: "ierr__m" }, [el("b", { text: h.b }), h.k ? t("eTryD") : h.m, h.k ? el("span", { class: "ierr__kod", text: t("eCode", h.k) }) : null])
        : el("p", { class: "ierr__m" }, [el("b", { text: t("eLoadT") }), t("eAbove")]),
      retry ? el("button", { type: "button", class: "ghost", text: t("retry"), onclick: retry }) : null
    ]);
  }

  // İlk adımlar: yeni hesapta genel bakışın başında yol haritası. Adımlar gerçek veriden (app/stats, kampanyalar, profil) işaretlenir;
  // son adım (ilk içerik onayı) tamamlanınca ya da "Gizle" ile (bu cihazda, kullanıcı başına) kalkar. Sıradaki adım: ilk tamamlanmamış olan
  function stKey() { return "bc-start-off-" + U.id; }
  function stOff() { try { return !!localStorage.getItem(stKey()); } catch (e) { return false; } }
  // Geri getirince odak kartın başlığına gider (yumuşak yenileme odağı düşürür)
  function stShow() {
    try { localStorage.removeItem(stKey()); } catch (e) {}
    if (route().name !== "overview") { location.hash = "#overview"; return; }
    render(true).then(function () { var h = view.querySelector("#st-t"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
  }
  function startCard(s, camps, pct) {
    var a = s.applications || {}, own = isOwner(), pre = own ? "jo" : "ji";
    var sum = function (ks) { return ks.reduce(function (n, k) { return n + (+a[k] || 0); }, 0); };
    var all = sum(Object.keys(a)), hired = sum(["accepted", "revision", "submitted", "approved"]);
    var most = function (k) { return camps.filter(function (c) { return c[k] > 0; }).sort(function (x, y) { return y[k] - x[k]; })[0]; };
    var mp = most("pending"), ms = most("submitted");
    // [anahtar, tamam mı, hedef, hedefte vurgulanacak bölüm]
    var steps = own ? [["Prof", pct === 100, "#profile"], ["Camp", +s.campaigns > 0 || camps.length > 0, "#new"], ["Inv", all > 0, "#discover"],
      ["Acc", hired > 0, mp ? "#campaign-" + mp.id : "#campaigns", mp && "colNew"], ["Ok", +a.approved > 0, ms ? "#campaign-" + ms.id : "#campaigns", ms && "colReview"]]
      : [["Prof", pct === 100, "#profile"], ["Apply", all - (+a.invited || 0) > 0, "#campaigns"], ["Hire", hired > 0, "#applications", "secWait"],
      ["Send", sum(["submitted", "revision", "approved"]) > 0, "#applications", "secTodo"], ["Ok", +a.approved > 0, "#applications", "secDone"]];
    if (steps[steps.length - 1][1] || stOff()) return null;
    var cur = 0, n = steps.length, done = steps.filter(function (x) { return x[1]; }).length, p = Math.round(done * 100 / n);
    while (steps[cur][1]) cur++;
    var c = steps[cur], go = function (x) { return function (e) { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button)) SPOT = x[3] || null; }; };
    var ring = sv("svg", { viewBox: "0 0 52 52" });
    ring.appendChild(sv("circle", { class: "bg", cx: 26, cy: 26, r: 22 }));
    if (p) ring.appendChild(sv("circle", { class: "fg", cx: 26, cy: 26, r: 22, pathLength: 100, "stroke-dasharray": p + " 100" }));
    var box = el("section", { class: "card start", "aria-labelledby": "st-t" }, [
      el("div", { class: "st-h" }, [
        el("div", { class: "st-ring", role: "img", "aria-label": t("stProg", done + "/" + n) }, [ring, el("b", { "aria-hidden": "true", text: done + "/" + n })]),
        el("div", { class: "st-tx" }, [el("h2", { id: "st-t", text: t("stTitle") }), el("p", { text: t("stLead", t(pre + c[0] + "T")) })]),
        el("button", { type: "button", class: "st-x", "aria-label": t("stHide"), title: t("stHide"), onclick: hide }, ic("x"))
      ]),
      el("ol", { class: "st-steps" }, steps.map(function (x, i) {
        return el("li", { class: x[1] ? "done" : i === cur ? "cur" : null }, el("a", { href: x[2], "aria-current": i === cur ? "step" : null, onclick: go(x) }, [
          el("span", { class: "n", "aria-hidden": "true" }, x[1] ? ic("check") : String(i + 1)), el("span", { text: t(pre + x[0]) }), x[1] ? el("span", { class: "vh", text: ", " + t("stDone") }) : null
        ]));
      })),
      el("div", { class: "st-now" }, [
        el("div", { class: "tx" }, [el("span", { class: "k", text: t("stStep", cur + 1) }), el("b", { text: t(pre + c[0] + "T") }), el("p", { text: t(pre + c[0] + "D") })]),
        el("a", { class: "btn sec", href: c[2], onclick: go(c) }, [el("span", { text: t(pre + c[0] + "C") }), ic("arrow")])
      ])
    ]);
    function hide() {
      try { localStorage.setItem(stKey(), "1"); } catch (e) {}
      box.classList.add("bye");
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 180);
      var h = view.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      toast(t("stHidden"), [t("tsUndo"), stShow]);
    }
    return box;
  }

  // Genel bakış: sayılar, sizi bekleyenler, profil doluluğu, performans (F2'ye kadar "veri yok")
  // p: canlı taslak (profil formu)
  function profileChecks(p) {
    p = p || U.profile || {};
    var has = function (v) { return !!String(v || "").trim(); };
    if (isOwner()) {
      var c = [["ckCompany", has(p.company)], ["ckIndustry", has(p.industry)], ["ckCity", has(p.city)], ["ckWebsite", has(p.website)], ["ckBio", String(p.bio || "").trim().length >= 40], ["ckNiches1", (p.niches || []).length > 0]];
      if (U.role === "agency") c.push(["ckClient1", Number(p.clients) > 0]);
      return c;
    }
    return [["ckCity", has(p.city)], ["ckBio", String(p.bio || "").trim().length >= 40], ["ckNiches", (p.niches || []).length > 0],
      ["ckPlatform", (p.platforms || []).some(function (x) { return x && has(x.handle) && Number(x.followers) > 0; })], ["ckListed", !!p.listed]];
  }
  // Profil doluluğu kartı: genel bakışta düzenle bağlantısıyla, profil sayfasında sağ sütunda
  function profMeter(link, p) {
    return meterCard(t("profCard"), profileChecks(p), link ? el("a", { class: "btn sm sec", href: "#profile", text: t("editProf") }) : null);
  }
  // Doluluk kartı: yüzde, çubuk ve madde listesi (profil ve yeni kampanya)
  function meterCard(title, checks, foot) {
    var pct = Math.round(checks.filter(function (c) { return c[1]; }).length * 100 / checks.length);
    return el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: title })),
      el("div", { class: "cb" }, [
        el("div", { class: "pct" }, [el("span", { text: t("profDone") }), el("b", { text: L === "tr" ? "%" + pct : pct + "%" })]),
        el("div", { class: "meter", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": pct, "aria-label": t("profDone") }, el("i", { "data-yuzde": Math.max(0, Math.min(100, Math.round(pct))) })),
        el("ul", { class: "checklist" }, checks.map(function (c) { return el("li", { class: c[1] ? "done" : null }, [el("span", { class: "dot" }, c[1] ? ic("check") : null), el("span", { text: t(c[0]) })]); })),
        foot
      ])]);
  }
  // Bugünden n gün sonrası, yerel takvime göre "YYYY-MM-DD"
  function dayIn(n) {
    var d = new Date(); d.setDate(d.getDate() + n);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function daysLeft(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return null;
    // Son tarih takvim günüdür: bugün kullanıcının yerel tarihine göre alınır (TR'de 00–03 arası UTC bir gün geride kalır)
    var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((Date.parse(s + "T00:00:00Z") - today) / 864e5);
  }
  function task(kind, icon, title, sub, href, label) {
    return el("li", null, [el("span", { class: "ic " + kind }, ic(icon)), el("div", { class: "tx" }, [el("b", { text: title }), sub ? el("span", { text: sub }) : null]),
      el("a", { class: "btn sm sec", href: href, text: label })]);
  }
  // Sizi bekleyenler: acil olan üstte (son tarih › yeni başvuru › onay › diğer), her türden önce en çok 2 satır; 5'ten fazlası "Tümünü göster" ile açılır
  var ONC = { danger: 0, warn: 1, info: 2, accent: 3 };
  function onc(li) { var k = li.querySelector(".ic"); k = k ? k.className.replace("ic ", "") : ""; return k in ONC ? ONC[k] : 4; }
  function cesitle(list) {
    var sira = list.slice().sort(function (p, q) { return onc(p) - onc(q); }), say = {}, on = [], arka = [];
    sira.forEach(function (li) { var k = onc(li); say[k] = (say[k] || 0) + 1; (say[k] <= 2 ? on : arka).push(li); });
    return on.concat(arka);
  }
  function kisaListe(list) {
    var LIM = 5;
    if (list.length <= LIM + 1) return el("ul", { class: "inbox" }, list);
    var ul = el("ul", { class: "inbox" }, list.slice(0, LIM)), b = el("button", { type: "button", class: "btn sm sec", text: t("waitAll", num(list.length)) });
    b.onclick = function () {
      var ek = list.slice(LIM);
      ek.forEach(function (li) { ul.appendChild(li); });
      b.parentNode.remove();
      var a = ek[0].querySelector("a"); if (a) a.focus();
    };
    return el("div", null, [ul, el("div", { class: "inbox-alt" }, b)]);
  }
  // Açık kampanyalar: aşama çubuğu. Sahip app/applications'a erişemez; yalnız kampanya sayaçları (pending, submitted) var
  var STAGES = [["pending", "warn", "stPend"], ["submitted", "accent-2", "stRev"]];
  function dLbl(s) {
    var d = daysLeft(s);
    return d == null ? null : el("span", { class: "mini" + (d <= 3 ? " warn" : ""), text: d < 0 ? t("dGone") : d === 0 ? t("dLast") : t(d === 1 ? "dLeft1" : "dLeft", num(d)) });
  }
  // En çok 5 kampanya; fazlası "N kampanya daha" bağlantısıyla Kampanyalar'a
  function ocCard(open) {
    var OC = 5, rest = open.length - OC;
    return el("section", { class: "card" }, [
      el("div", { class: "ch" }, [el("h2", { text: t("ocTitle") }), el("a", { class: "lk44", href: "#campaigns", text: t("ocAll") })]),
      open.length ? el("div", null, open.slice(0, OC).map(function (c) {
        return el("div", { class: "oc" }, [
          el("div", { class: "oc-h" }, [el("a", { class: "lk44", href: "#campaign-" + c.id, text: c.title }), dLbl(c.deadline)]),
          el("div", { class: "pipe", "aria-hidden": "true" }, STAGES.map(function (g) {
            return c[g[0]] > 0 ? el("i", { "data-yuzde": Math.max(1, Math.round(c[g[0]] / ((c.pending || 0) + (c.submitted || 0)) * 100)), "data-renk": g[1], title: t(g[2]) + ": " + num(c[g[0]]) }) : null;
          }))
        ]);
      })) : none("ocEmpty", "megaphone", el("a", { class: "btn sm sec", href: "#new", text: t("newCamp") })),
      rest > 0 ? el("div", { class: "oc-alt" }, el("a", { class: "lk44", href: "#campaigns", text: t("ocMore", num(rest)) })) : null,
      open.length ? el("ul", { class: "legend" }, STAGES.map(function (g) { return el("li", null, [el("i", { "data-renk": g[1] }), el("span", { text: t(g[2]) })]); })) : null
    ]);
  }
  // Uyum: Worker'ın match() ölçüsü (kampanya nişleri %60, platformları %40; platform istemeyen kampanyada o kısım tam), en iyi kampanya.
  // app/influencers skor vermediği için burada hesaplanır; keşif ve kanbandaki puanla aynı çıkar. Ortak niş yoksa 0 (app/matches de eler)
  function uyum(x, cs) {
    var xs = (x.niches || []).map(fold), xp = (x.platforms || []).map(function (p) { return p.platform; }), best = 0;
    var share = function (want, have) { return want.length ? want.filter(function (k) { return have.indexOf(k) >= 0; }).length / want.length : 1; };
    cs.forEach(function (c) {
      var n = (c.niches || []).map(fold), sn = n.length ? share(n, xs) : 0;
      if (sn > 0) best = Math.max(best, Math.round(60 * sn + 40 * share(c.platforms || [], xp)));
    });
    return best;
  }
  function forYou(d, camps, open, again) {
    var all = d.influencers || [];
    var top = all.map(function (x, i) { return { x: x, u: uyum(x, open), i: i }; }).sort(function (p, q) { return q.u - p.u || p.i - q.i; }).slice(0, 3);
    return el("section", { class: "card" }, [
      el("div", { class: "ch" }, [el("h2", { text: t("forYou") }), el("a", { class: "lk44", href: "#discover", text: t("forYouGo") })]),
      d.err ? el("div", { class: "cb" }, failLine(d.err, again))
        : !top.length ? none("forYouEmpty", "search")
        : el("div", null, top.map(function (o) {
          var x = o.x, fol = (x.platforms || []).reduce(function (n, p) { return n + (+p.followers || 0); }, 0);
          var sub = (x.niches || []).map(nicheLbl).join(", ") + (fol > 0 ? ((x.niches || []).length ? " · " : "") + t("followers", num(fol)) : "");
          return el("div", { class: "irow" }, [
            el("span", { class: "av", "aria-hidden": "true", text: initials(x.name) }),
            el("div", { class: "tx" }, [
              el("button", { type: "button", class: "nm", "data-inf": x.id, text: x.name, onclick: function () { infDrawer(x, { all: all, camps: camps, open: open, forC: null }, false); } }),
              sub ? el("p", { class: "isub", text: sub }) : null
            ]),
            o.u > 0 ? el("span", { class: "match" + (o.u < 60 ? " lo" : ""), text: t("match", o.u) }) : null
          ]);
        }))
    ]);
  }
  // Influencer: açık ve başvurulmamış kampanyalar, Worker'ın uyum puanına göre (yoksa aynı ölçüyle burada hesaplanır)
  function oppsForYou(d, again) {
    var mine = U.profile || {}, top = (d.campaigns || []).filter(function (c) { return c.status === "open" && !c.my_status; }).map(function (c, i) {
      return { c: c, u: typeof c.match === "number" ? c.match : uyum(mine, [c]), i: i };
    }).filter(function (o) { return o.u > 0; }).sort(function (p, q) { return q.u - p.u || p.i - q.i; }).slice(0, 3);
    return el("section", { class: "card" }, [
      el("div", { class: "ch" }, [el("h2", { text: t("oppsFor") }), el("a", { class: "lk44", href: "#campaigns", text: t("oppsAll") })]),
      d.err ? el("div", { class: "cb" }, failLine(d.err, again))
        : !top.length ? none("oppsEmpty", "briefcase")
        : el("div", null, top.map(function (o) {
          var c = o.c;
          return el("div", { class: "irow" }, [
            el("div", { class: "tx" }, [el("a", { class: "nm", href: "#campaign-" + c.id, text: c.title }), el("p", { class: "isub", text: [c.owner, budget(c)].filter(Boolean).join(" · ") })]),
            el("span", { class: "match" + (o.u < 60 ? " lo" : ""), text: t("match", o.u) })
          ]);
        }))
    ]);
  }
  // Günlük başvuru hakkı: Worker kalan hakkı vermiyor (yalnız sınırda 429). Alan gelene kadar sayaç pasif.
  var DAILY_MAX = 5;
  function dailyCard(s) {
    var d = s && s.daily, has = d && typeof d.left === "number", max = has && d.limit > 0 ? d.limit : DAILY_MAX, left = has ? Math.max(0, Math.min(d.left, max)) : null;
    var pct = has ? Math.round(left * 100 / max) : 0;
    return el("section", { class: "card daily" }, el("div", { class: "cb" }, [
      // Sayaç alanı gelmediyse boş ölçer ve "—/5" çizilmez; yalnız açıklama
      el("div", { class: "frow" }, [el("h2", { text: t("dailyT") }), has ? el("b", { class: "count", text: num(left) + "/" + num(max) }) : el("span", { class: "ck-rozet", text: t("dailyNone") })]),
      has ? el("div", { class: "meter", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": max, "aria-valuenow": left, "aria-valuetext": left + "/" + max, "aria-label": t("dailyT") }, el("i", { "data-yuzde": Math.max(0, Math.min(100, Math.round(pct))) })) : null,
      el("p", { class: "hint", text: t("dailyHint") })
    ]));
  }
  // Performans özeti: influencer için son 30 günün gönderileri (son ölçüm); o aralıkta yoksa son PERF_LAST gönderi, hiç yoksa örnek veri;
  // marka/ajans için F2'ye kadar "veri yok"
  var PERF_LAST = 12;
  // Sayfa hata şeridi (kit .ck-uyari): bir ya da daha çok bölüm düştüğünde tek yer, tek "Tekrar dene". Yalnız sayılar düştüyse onları,
  // birkaç bölüm düştüyse adlarını söyler; her şey düştüyse hatanın kendisini (başlık, açıklama, varsa kod). Açılışta duyurulmaz
  // (role yok); Tekrar dene sonrası sonuç #bc-canli ile okunur
  function sayfaBant(o, retry) {
    var h = o.hepsi ? hataBilgi(o.e) : null, adlar = (o.sayi ? [t("secNums")] : []).concat(o.adlar), b, m;
    if (h) { b = h.b; m = h.k ? t("eTryD") + " " + t("eCode", h.k) : h.m; }
    else if (o.sayi && !o.adlar.length) { b = t("eStatsT"); m = t("eStatsD"); }
    else { b = t(adlar.length > 1 ? "ePartT" : "ePart1T"); m = t("ePartD", adlar.join(", ")); }
    return el("div", { class: "ck-uyari " + (h ? "ck-uyari--hata" : "ck-uyari--uyari") + " sayfa-bant", "data-bant": b }, [
      el("span", { class: "ck-ikon", "aria-hidden": "true" }, ic("alert")),
      el("div", { class: "ck-uyari__govde" }, [el("p", { class: "ck-uyari__baslik", text: b }), el("p", { class: "ck-uyari__metin", text: m })]),
      el("div", { class: "ck-uyari__eylem" }, el("button", { type: "button", class: "ck-btn ck-btn--ikincil ck-btn--b", text: t("retry"), onclick: retry }))
    ]);
  }
  // Ekran okuyucu duyurusu: yalnız kullanıcı Tekrar dene'ye bastıktan sonra (DUYUR), sonuç bölgeye yazılır
  var DUYUR = false;
  function duyur(m) {
    var c = document.getElementById("bc-canli");
    if (!c) { c = el("p", { id: "bc-canli", class: "vh", "aria-live": "polite" }); document.body.appendChild(c); }
    c.textContent = "";
    setTimeout(function () { c.textContent = m; }, 150);
  }
  function errCard(title, e, retry) {
    return el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t(title) })), el("div", { class: "cb" }, failLine(e, retry))]);
  }
  function perfCard(own, mets) {
    var stat = function (k, v) { return el("div", { class: "stat" }, [el("div", { class: "k", text: t(k) }), el("div", { class: v == null ? "v na" : "v", text: v == null ? t("noData") : v })]); };
    // Marka: henüz ölçüm yok; tek satırlık bilgi kartı (yer kaplamaz)
    if (own) return el("section", { class: "card perf-kisa" }, el("div", { class: "cb" }, [el("span", { class: "es-ic sm", "aria-hidden": "true" }, ic("chart")),
      el("div", null, [el("h2", { text: t("perf") }), el("p", null, [el("span", { class: "perf-m", text: mets.map(function (k) { return t(k); }).join(" · ") }), " — " + t("perfNote")])])]));
    var d = pData(), cut = isoDay(new Date(Date.now() - 30 * 864e5)), list = d.list.filter(function (p) { return p.date >= cut; });
    var old = !d.sample && !list.length;
    if (old) list = d.list.slice(0, PERF_LAST);
    // YouTube/TikTok erişim vermez; erişim yoksa izlenme sayılır
    var rv = function (s) { return s.reach != null ? s.reach : s.views; };
    var sum = function (f) { var n = 0, any = false; list.forEach(function (p) { var v = f(lastSnap(p)); if (v != null) { n += v; any = true; } }); return any ? n : null; };
    var pick = function (m) { return function (s) { return s[m]; }; };
    var reach = sum(rv), likes = sum(pick("likes")), comm = sum(pick("comments")), eng = likes == null && comm == null ? null : (likes || 0) + (comm || 0);
    var top = list.slice().sort(function (a, b) { return (rv(lastSnap(b)) || 0) - (rv(lastSnap(a)) || 0); }).slice(0, 3);
    return el("section", { class: "card perf" }, [
      el("div", { class: "ch" }, [el("h2", { text: t("perf") }), el("span", { class: "meta", text: old ? t("perfLast", list.length) : t("perfWin") })]),
      el("div", { class: "cb" }, [
        d.sample ? el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("crSampleBadge") }), " ", t("perfSampleNote")]) : null,
        old ? el("p", { class: "hint", text: t("perfNone") }) : null,
        el("div", { class: "mets m4" }, [stat("perfPosts", num(list.length)), stat("mReachV", reach == null ? null : short(reach)), stat("mEng", eng == null ? null : short(eng)), stat("mEarn", null)]),
        top.length ? el("div", null, [el("h3", { class: "ptop", text: t("perfTop") }), el("ol", { class: "ptop" }, top.map(function (p) {
          var s = lastSnap(p);
          return el("li", null, el("a", { class: "lk44", href: d.sample ? "#posts" : "#post-" + p.id }, [el("span", { class: "pcap", dir: "auto", text: p.caption || pLabel(p) }), el("b", { text: short(rv(s)) })]));
        }))]) : el("p", { class: "hint", text: t("perfNone") }),
        el("a", { class: "btn sm sec", href: "#posts", text: t("perfAll") })
      ])]);
  }
  function overview(r0, stats) {
    var own = isOwner();
    // Bir çağrı düşerse yalnız o bölüm hata gösterir; ikisi de düşerse tek kutu
    var settle = function (p) { return p.then(null, function (e) { if (e.code === "auth") throw e; return { err: e }; }); };
    // Performans kartı gönderileri sunucudan okur (pSync); düşerse bu cihazdaki kayda, o da boşsa örnek veriye kalır
    return Promise.all([settle(stats), settle(BC.call("GET", own ? "app/campaigns" : "app/applications")), settle(BC.call("GET", own ? "app/influencers" : "app/campaigns")), own ? null : settle(pSync())]).then(function (r) {
      var s = r[0].stats || {}, a = s.applications || {}, items = [];
      var camps = own && !r[1].err ? r[1].campaigns || [] : [], open = camps.filter(function (c) { return c.status === "open"; });
      // Sayı kutuları: [sayı, etiket, hedef, vurgulanacak bölüm, alt satır (yalnız gerçek veriden), Kampanyalar sekmesi]
      var most = function (k) { return camps.filter(function (c) { return c[k] > 0; }).sort(function (x, y) { return y[k] - x[k]; })[0]; };
      var soon = function (xs, dl) { return xs.map(function (x) { return [dl(x), x]; }).filter(function (p) { return p[0] != null && p[0] >= 0; }).sort(function (x, y) { return x[0] - y[0]; })[0]; };
      var cards;
      if (own) {
        var mp = most("pending"), ms = most("submitted"), nd = soon(open, function (c) { return daysLeft(c.deadline); });
        cards = [[s.open_campaigns, "sOpen", "#campaigns", null, nd && t("subNear", nd[0] ? t("dLeft", nd[0]) : t("dLast")), "open"],
          [a.pending, "sPending", mp ? "#campaign-" + mp.id : "#campaigns", mp && "colNew", mp && t("subTop", mp.title), "all"],
          [a.submitted || 0, "sReview", ms ? "#campaign-" + ms.id : "#campaigns", ms && "colReview", ms && t("subTop", ms.title), "all"],
          [a.approved, "sApproved", "#campaigns", null, null, "all"]];
      } else {
        var work = (r[1].applications || []).filter(function (x) { return x.status === "accepted" || x.status === "revision"; });
        var nx = soon(work, function (x) { return daysLeft((x.campaign || {}).deadline); });
        cards = [[(a.accepted || 0) + (a.revision || 0), "sWork", "#applications", "secTodo", nx && t("subNext", nx[1].campaign.title)],
          [a.pending, "sPending", "#applications", "secWait"], [a.submitted || 0, "sReview", "#applications", "secWait"], [a.approved, "sDone", "#applications", "secDone"]];
      }
      var tile = function (c) {
        return el("a", { class: "stat go", href: c[2], onclick: function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
          SPOT = c[3] || null;
          if (c[5]) { C.tab = c[5]; C.q = ""; }
        } }, [
          el("div", { class: "k" }, [el("span", { text: t(c[1]) }), ic("arrow")]),
          el("div", { class: "v", text: num(c[0]) }),
          c[4] ? el("div", { class: "sub", dir: "auto", text: c[4] }) : null
        ]);
      };
      if (own) {
        (r[1].campaigns || []).forEach(function (c) {
          var h = "#campaign-" + c.id, dl = daysLeft(c.deadline);
          if (c.pending) items.push(task("warn", "inbox", t("inNew", num(c.pending)), c.title, h, t("review")));
          if (c.submitted) items.push(task("info", "eye", t("inSub", num(c.submitted)), c.title, h, t("review")));
          if (c.status === "open" && dl != null && dl >= 0 && dl <= 7) items.push(task("danger", "clock", t("inDue", day(c.deadline)), c.title, h, t("openIt")));
        });
      } else {
        (r[1].applications || []).forEach(function (x) {
          var c = x.campaign || {}, h = "#campaign-" + c.id;
          if (x.status === "invited") items.push(task("info", "mail", t("inInvite", c.owner || ""), c.title, h, t("openIt")));
          else if (x.status === "revision") items.push(task("warn", "refresh", t("inRev"), c.title, h, t("openIt")));
          else if (x.status === "accepted") items.push(task("accent", "send", t("inAcc"), c.title, h, t("openIt")));
        });
      }
      var checks = profileChecks(), done = checks.filter(function (c) { return c[1]; }).length, pct = Math.round(done * 100 / checks.length);
      if (pct < 100) items.push(task("accent", "user", t("doProfile"), t("inProf", pct), "#profile", t("openIt")));
      var prof = items[items.length - 1], again = function () { DUYUR = true; render(); };
      // Düşen bölümler: tek şerit sayfanın üstünde (Tekrar dene orada); kartlar yalnız "yüklenemedi" der
      var adlar = [], hata = r[0].err || r[1].err || r[2].err, bant = null;
      if (r[1].err) adlar = own ? [t("waiting"), t("ocTitle")] : [t("waiting")];
      if (r[2].err) adlar.push(t(own ? "forYou" : "oppsFor"));
      if (hata) bant = sayfaBant({ sayi: !!r[0].err, adlar: adlar, hepsi: !!(r[0].err && r[1].err && r[2].err), e: r[0].err || r[1].err || r[2].err }, again);
      if (DUYUR) { DUYUR = false; if (bant) duyur(bant.getAttribute("data-bant")); }
      var inbox = r[1].err
        ? el("div", null, [el("div", { class: "cb" }, failLine(r[1].err, null)), pct < 100 ? el("ul", { class: "inbox" }, prof) : null])
        : items.length ? kisaListe(cesitle(items)) : none("waitEmpty", "check", null, "ok");
      var mets = own ? ["mReach", "mEng", "mSpend"] : ["mReach", "mEng", "mEarn"];
      return [
        el("div", { class: "ph" }, [
          el("div", { class: "ph-t" }, [el("h1", { text: t("nOverview") }), el("p", { class: "ph-s hos", dir: "auto", text: t("hello", String(U.name || "").trim().split(/\s+/)[0]) + " · " + ((U.profile || {}).company || t("lead_" + U.role)) })]),
          el("div", { class: "acts" }, own ? el("a", { class: "btn", href: "#new", "data-ck-birincil": "" }, [ic("plus"), el("span", { text: t("newCamp") })]) : el("a", { class: "btn", href: "#campaigns", "data-ck-birincil": "", text: t("nOpps") }))
        ]),
        r[0].err ? null : startCard(s, camps, pct),
        bant,
        r[0].err ? null : el("div", { class: "stats kpi" }, cards.map(tile).concat(own ? [planHucre()] : [])),
        el("div", { class: "ov" }, [
          el("div", null, [
            el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("waiting") })),
              inbox]),
            own ? (r[1].err ? errCard("ocTitle", r[1].err, null) : ocCard(open)) : null,
            own && hata ? null : perfCard(own, mets)
          ]),
          el("div", null, [
            own ? forYou(r[2], camps, open, null) : oppsForYou(r[2], null),
            own ? profMeter(true) : dailyCard(s)
          ])
        ])
      ];
    });
  }

  // Kampanyalar (marka/ajans: kendi kampanyaları; influencer: açık fırsatlar)
  function campaigns() {
    return BC.call("GET", "app/campaigns").then(function (d) {
      var list = d.campaigns || [], own = isOwner();
      var head = phd(t(own ? "nCampaigns" : "nOpps"), t(own ? "campLead" : "oppLead"),
        own && list.length ? el("a", { class: "btn", href: "#new", "data-ck-birincil": "" }, [ic("plus"), el("span", { text: t("newCamp") })]) : null);
      if (!list.length) return [head, own ? empty(t("campEmpty"), [el("a", { class: "btn", href: "#new", "data-ck-birincil": "" }, [ic("plus"), t("newCamp")]), el("a", { class: "btn sec", href: "#discover", text: t("esBrowse") })], { ic: "megaphone", ti: "esCampT", steps: ["esS1", "esS2", "esS3"] })
        : empty(t("oppEmpty"), el("a", { class: "btn sec", href: "#profile", text: t("editProf") }), { ic: "briefcase", ti: "esOppT" })];
      return own ? [head].concat(owned(list)) : [head].concat(opps(list));
    });
  }
  // Kampanyalarım (marka/ajans): tek kart; Tümü/Açık/Kapalı sekmeleri sayılarıyla, altında tam genişlik arama araç çubuğu, .crow satırları
  var C = { tab: "all", q: "" };
  function owned(all) {
    var n = function (k) { return all.filter(function (c) { return k === "all" || c.status === k; }).length; };
    var tabs = el("div", { class: "tabs ul", role: "group", "aria-label": t("nCampaigns") }, [["all", "cAll"], ["open", "st_open"], ["closed", "st_closed"]].map(function (x) {
      var b = el("button", { type: "button", "aria-pressed": String(C.tab === x[0]), "data-tab": x[0] }, [t(x[1]) + " ", el("span", { class: "n", text: num(n(x[0])) })]);
      b.addEventListener("click", function () {
        C.tab = x[0];
        tabs.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", String(y.getAttribute("data-tab") === C.tab)); });
        paint();
      });
      return b;
    }));
    var q = el("input", { type: "search", maxlength: 60, placeholder: t("campQ"), "aria-label": t("campQ"), value: C.q });
    q.addEventListener("input", function () { C.q = q.value.trim(); paint(); });
    var box = el("div");
    function paint() {
      var qk = fold(C.q), list = all.filter(function (c) {
        return (C.tab === "all" || c.status === C.tab) && (!qk || fold(c.title).indexOf(qk) >= 0);
      });
      box.replaceChildren(list.length ? el("div", null, list.map(ownerCard)) : empty(t("campNone"), C.tab !== "all" || C.q ? el("button", { type: "button", class: "ghost", text: t("pClear"), onclick: function () {
        C.tab = "all"; C.q = ""; q.value = "";
        tabs.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", String(y.getAttribute("data-tab") === "all")); });
        paint(); q.focus();
      } }) : null, { ic: "search" }));
    }
    paint();
    return [el("section", { class: "card flush" }, [tabs, el("div", { class: "toolbar f", role: "search" }, q), box])];
  }
  // Fırsatlar (influencer): sekme, arama, platform ve sıralama yüklenen açık kampanyalar üzerinde çalışır
  var O = { tab: "fit", q: "", platform: "", sort: "match" };
  function opps(all) {
    var tabs = el("div", { class: "tabs", role: "group", "aria-label": t("nOpps") }, [["fit", "tabFit"], ["all", "tabAll"]].map(function (x) {
      var b = el("button", { type: "button", "aria-pressed": String(O.tab === x[0]), "data-tab": x[0], text: t(x[1]) });
      b.addEventListener("click", function () { setTab(x[0]); });
      return b;
    }));
    var q = el("input", { type: "search", maxlength: 60, placeholder: t("oppQPh"), value: O.q });
    var s = el("select", { value: O.platform }, [el("option", { value: "", text: t("allPlatforms") })].concat(PLATFORMS.map(function (x) { return el("option", { value: x, text: PL[x] }); })));
    var so = el("select", { value: O.sort }, [["match", "sMatch"], ["deadline", "sDeadline"], ["budget", "sBudget"]].map(function (x) { return el("option", { value: x[0], text: t(x[1]) }); }));
    var f = el("form", { class: "box f filter", role: "search", "data-sk-noform": true, novalidate: true }, [
      el("div", null, fld("oq", t("oppQ"), q)), el("div", null, fld("op", t("fPlatform"), s)), el("div", null, fld("os", t("fSort"), so))
    ]);
    var cnt = el("p", { class: "info", role: "status" }), box = el("div");
    function setTab(k) {
      O.tab = k;
      tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-tab") === k)); });
      paint();
    }
    function paint() {
      var qk = fold(O.q), list = all.filter(function (c) {
        if (O.tab === "fit" && !(c.match > 0)) return false;
        if (qk && fold(c.title + " " + (c.owner || "")).indexOf(qk) < 0) return false;
        // Platform belirtmeyen kampanya her platforma açık sayılır
        if (O.platform && (c.platforms || []).length && c.platforms.indexOf(O.platform) < 0) return false;
        return true;
      });
      // Bütçe sıralaması para birimi içinde yapılır (TRY, USD, EUR sırasıyla); bütçesizler sonda
      var top = function (c) { return Math.max(c.budget_min || 0, c.budget_max || 0); };
      var cx = function (c) { var i = CURRENCIES.indexOf(c.currency || "TRY"); return i < 0 ? CURRENCIES.length : i; };
      list.sort(O.sort === "budget" ? function (a, b) { return (!top(a) - !top(b)) || (cx(a) - cx(b)) || (top(b) - top(a)); }
        : O.sort === "deadline" ? function (a, b) { return a.deadline ? (b.deadline ? (a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0) : -1) : (b.deadline ? 1 : 0); }
        : function (a, b) { return (b.match || 0) - (a.match || 0); });
      cnt.textContent = list.length ? (list.length === 1 ? t("oppCount1") : t("oppCount", num(list.length))) : "";
      var none = null;
      if (!list.length) {
        var fitOnly = O.tab === "fit" && !qk && !O.platform, sa = el("button", { type: "button", class: "btn sm", text: t("showAll") });
        sa.addEventListener("click", function () { setTab("all"); var b = tabs.querySelector('[data-tab="all"]'); if (b) b.focus(); });
        none = empty(t(fitOnly ? "oppNoFit" : "oppNone"), fitOnly ? sa : null, { ic: "search" });
      }
      box.replaceChildren(none || el("div", { class: "list" }, list.map(oppCard)));
    }
    function apply() { O.q = q.value.trim(); O.platform = s.value; O.sort = so.value; paint(); }
    f.addEventListener("submit", function (ev) { ev.preventDefault(); apply(); });
    f.addEventListener("input", apply); f.addEventListener("change", apply);
    paint();
    return [tabs, f, cnt, box];
  }
  // "{n} yeni başvuru" → sayı kalın
  function mini(k, n) { var p = t(n === 1 ? k + "1" : k).split("{n}"); return el("span", { class: "mini" }, [p[0], el("b", { text: num(n) }), p[1] || ""]); }
  function ownerCard(c) {
    var d = daysLeft(c.deadline), pl = (c.platforms || []).map(function (x) { return PL[x] || x; }).join(", ");
    var right = [c.pending > 0 ? mini("miniNew", c.pending) : null, c.submitted > 0 ? mini("miniAct", c.submitted) : null];
    if (!(c.pending > 0) && !(c.submitted > 0)) right = [mini("miniPpl", c.applications)];
    // Sales satırı: solda ikon karosu, sağda ince "Aç" (görsel; tıklama satır bağlantısında, ekran okuyucu başlık bağlantısını duyar)
    return el("article", { class: "crow" }, [
      el("div", { class: "cmain" }, [el("span", { class: "ct", "aria-hidden": "true" }, ic("megaphone")), el("div", null, [
        el("div", { class: "tl" }, [el("h3", null, el("a", { class: "tlink", href: "#campaign-" + c.id, text: c.title })), badge(c.status)]),
        el("p", { class: "meta" }, [el("span", null, [ic("money"), budgetVal(c) || t("noBudget")]),
          d == null ? null : el("span", { class: d <= 3 ? "warn" : null }, [ic("cal"), d < 0 ? t("dGone") : d === 0 ? t("dLast") : t(d === 1 ? "dLeft1" : "dLeft", num(d))]),
          pl ? el("span", null, [ic("globe"), pl]) : null])
      ])]),
      el("div", { class: "right" }, [el("div", { class: "rm" }, right), el("span", { class: "ac", "aria-hidden": "true", text: t("openIt") })])
    ]);
  }
  function oppCard(c) {
    return el("article", { class: "box item" }, [
      el("div", { class: "head" }, [el("h3", null, el("a", { href: "#campaign-" + c.id, text: c.title })), c.my_status ? badge(c.my_status) : el("span", { class: "meta", text: t("notApplied") })]),
      el("p", { class: "meta" }, [el("span", { class: "match", text: t("match", c.match) }), el("span", { text: c.owner }), el("span", { text: budget(c) }), stamp(c)]),
      chips(c.niches, c.platforms),
      c.my_status ? null : el("div", { class: "row-b" }, el("a", { class: "btn sm sec", href: "#campaign-" + c.id, text: t("viewApply") }))
    ]);
  }

  // Kampanya formu: oluştururken boş bütçe gönderilmez; düzenlemede boşaltılan bütçe null gider
  // onDraft: her değişiklikte taslak (yeni kampanyada sağdaki önizleme)
  function campaignForm(c, onCancel, onDraft) {
    var p = "c" + (++uid) + "-", m = note(), b = el("button", { type: "submit", class: "btn", text: t(c ? "saveChanges" : "create") });
    var title = el("input", { type: "text", maxlength: 120, required: true, value: c ? c.title : "" });
    var brief = el("textarea", { id: p + "b", maxlength: 3000, rows: 6, value: c ? c.brief || "" : "" }), bcnt = el("span", { class: "count" });
    var tb = tagBox(p + "n", c ? c.niches : null, emit);
    var boxes = PLATFORMS.map(function (x) { return el("input", { type: "checkbox", value: x, id: p + x, checked: !!c && (c.platforms || []).indexOf(x) >= 0 }); });
    var lo = el("input", { type: "number", min: 0, step: 1, inputmode: "numeric", value: c && c.budget_min > 0 ? c.budget_min : "" });
    var hi = el("input", { type: "number", min: 0, step: 1, inputmode: "numeric", value: c && c.budget_max > 0 ? c.budget_max : "" });
    var cur = el("select", { value: c && c.currency || "TRY" }, CURRENCIES.map(function (x) { return el("option", { value: x, text: x }); }));
    var dl = el("input", { type: "date", min: c ? null : dayIn(0), value: c && c.deadline || "" });
    // Hızlı son tarih: bugünden 1 hafta, 2 hafta, 1 ay; seçili olan basılı görünür
    var qd = el("div", { class: "qd", role: "group", "aria-label": t("qdLbl") }, [[7, "qd1w"], [14, "qd2w"], [30, "qd1m"]].map(function (x) {
      var v = dayIn(x[0]);
      return el("button", { type: "button", "aria-pressed": "false", "data-d": v, text: t(x[1]), onclick: function () { dl.value = v; emit(); } });
    }));
    var f = el("form", { class: "box f", "data-sk-noform": true, novalidate: true }, [
      fld(p + "t", t("fTitle"), title),
      el("div", { class: "frow" }, [el("label", { for: p + "b", text: t("fBrief") }), bcnt]), brief, el("p", { class: "hint", text: t("fBriefHint") }),
      el("label", { for: p + "n", text: t("fNiches") }), tb.node, el("p", { class: "hint", id: p + "n-h", text: t("fNichesHint") }),
      el("fieldset", null, [el("legend", { text: t("fPlatforms") }), el("div", { class: "checks pills" }, boxes.map(function (x) { return el("label", { for: x.id }, [x, PL[x.value]]); }))]),
      el("div", { class: "grid2" }, [el("div", null, fld(p + "lo", t("fMin"), lo)), el("div", null, fld(p + "hi", t("fMax"), hi))]),
      el("p", { class: "hint", text: t("fBudgetHint") }),
      el("div", { class: "grid2" }, [el("div", null, fld(p + "cu", t("fCurrency"), cur)), el("div", null, [fld(p + "dl", t("fDeadline"), dl), qd])]),
      el("div", { class: "row-b" }, [b, onCancel ? el("button", { type: "button", class: "ghost", text: t("cancel"), onclick: onCancel }) : null]),
      m
    ]);
    function emit() {
      bcnt.textContent = brief.value.length + "/3000";
      qd.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x.getAttribute("data-d") === dl.value)); });
      if (onDraft) onDraft({ title: title.value.trim(), brief: brief.value.trim(), niches: tb.peek(), platforms: boxes.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }),
        budget_min: Number(lo.value) || 0, budget_max: Number(hi.value) || 0, currency: cur.value, deadline: dl.value });
    }
    f.addEventListener("input", emit);
    f.addEventListener("change", emit);
    emit();
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      say(m, "");
      var a = lo.value.trim(), z = hi.value.trim(), tg = tb.get(), body = {
        title: title.value.trim(), brief: brief.value.trim(), niches: tg,
        platforms: boxes.filter(function (x) { return x.checked; }).map(function (x) { return x.value; }),
        currency: cur.value, deadline: dl.value || null
      };
      if (!body.title) return say(m, BC.msg("title"));
      if (tg.length > 5) return say(m, t("tagsMax"));
      if ((a && (!/^\d+$/.test(a) || +a > 1e9)) || (z && (!/^\d+$/.test(z) || +z > 1e9))) return say(m, t("badBudget"));
      if (a && z && +a > +z) return say(m, BC.msg("budget"));
      if (a) body.budget_min = +a; else if (c) body.budget_min = null;
      if (z) body.budget_max = +z; else if (c) body.budget_max = null;
      busy(b, true);
      BC.call("POST", c ? "app/campaigns/" + c.id : "app/campaigns", body).then(function (d) {
        if (c) render(true).then(function () { toast(t("tsSaved")); });
        else { location.hash = "#campaign-" + d.campaign.id; toast(t("tsCreated")); }
      }, function (e) {
        busy(b, false);
        say(m, BC.msg(e.code, { limit: t("campLimit") }));
      });
    });
    return f;
  }
  // Yeni kampanya: sağda yapışkan hazırlık listesi ve influencer'ın fırsatlarda göreceği kart, form değiştikçe güncellenir
  function newCampaign() {
    var side = el("div", { class: "sticky stack" }), draw = function (d) { side.replaceChildren(meterCard(t("crTitle"), campChecks(d)), cpvBox(d)); };
    return [back("#campaigns", "backCamps"), phd(t("newCamp"), t("newLead")),
      el("div", { class: "split" }, [campaignForm(null, null, draw), side])];
  }
  function campChecks(d) {
    return [["ckTitle", !!d.title], ["ckBriefC", d.brief.length >= 80], ["ckCNiche", d.niches.length > 0], ["ckCPlat", d.platforms.length > 0],
      ["ckBudget", d.budget_min > 0 || d.budget_max > 0], ["ckDeadline", !!d.deadline]];
  }
  function cpvBox(d) {
    return el("div", { class: "preview" }, [el("p", { class: "pl", text: t("cpvLbl") }), el("div", { class: "pv-card cpv" }, [
      el("b", { class: d.title ? "cpv-t" : "cpv-t cpv-e", text: d.title || t("cpvTitle") }),
      el("p", { class: "meta" }, [el("span", { text: (U.profile || {}).company || U.name }), el("span", { text: budget(d) }), stamp(d)]),
      chips(d.niches, d.platforms),
      el("p", { class: d.brief ? "brief" : "brief cpv-e", text: d.brief || t("cpvBrief") })
    ])]);
  }

  // Kampanya ayrıntısı
  function campaign(r) {
    AM = {};
    return BC.call("GET", "app/campaigns/" + r.id).then(function (d) {
      return isOwner() ? ownerDetail(d.campaign, d.applications || []) : creatorDetail(d.campaign, d.application);
    });
  }
  function ownerDetail(c, apps) {
    var m = note(), edit = el("div", { class: "sub", hidden: true });
    var eb = el("button", { type: "button", class: "ghost", "aria-expanded": "false", text: t("edit") });
    var tog = el("button", { type: "button", class: "ghost", "data-tog": true, text: t(c.status === "open" ? "close" : "reopen") });
    eb.addEventListener("click", function () {
      if (!edit.firstChild) edit.appendChild(campaignForm(c, function () { edit.hidden = true; eb.setAttribute("aria-expanded", "false"); }));
      edit.hidden = !edit.hidden;
      eb.setAttribute("aria-expanded", String(!edit.hidden));
    });
    tog.addEventListener("click", function () {
      say(m, ""); busy(tog, true);
      var to = c.status === "open" ? "closed" : "open";
      // Yeniden çizimde düğme değişir; odak boşa düşerse yenisine döner
      function back() { var n = !view.contains(document.activeElement) && view.querySelector("[data-tog]"); if (n) n.focus(); }
      BC.call("POST", "app/campaigns/" + c.id, { status: to }).then(function () {
        return render(true).then(function () {
          back();
          // Kapatma tek tıkla geri alınabilir: kampanya aynı haliyle yeniden açılır
          toast(t(to === "closed" ? "tsClosed" : "tsOpened"), to === "closed" ? [t("tsUndo"), function () {
            BC.call("POST", "app/campaigns/" + c.id, { status: "open" }).then(function () {
              return render(true).then(function () { back(); toast(t("tsOpened")); });
            }, function (e) { toast(BC.msg(e.code), null, true); });
          }] : null);
        });
      }, function (e) { busy(tog, false); say(m, BC.msg(e.code)); });
    });
    if (c.status === "open") tog.className = "ghost bad";
    var pl = (c.platforms || []).filter(function (p) { return PL[p]; }).map(function (p) { return PL[p]; });
    var info = [["iBudget", budgetVal(c)], ["iDeadline", day(c.deadline)], ["iPlatforms", pl.length ? pl.join(", ") : t("allPlatforms")], ["iCreated", when(c.created_at)]];
    var bw = apps.length ? board(apps) : null;
    return [
      back("#campaigns", "backCamps"),
      el("div", { class: "head dhd" }, [
        el("div", { class: "dbaslik" }, [el("h1", { dir: "auto", text: c.title }), badge(c.status)]),
        el("div", { class: "row-b" }, [eb, c.status === "open" ? toDiscover(c, "inviteInf") : null, tog])
      ]), m, edit,
      el("section", { class: "box dinfo" }, [
        c.brief ? el("h2", { class: "lbl", text: t("iBrief") }) : null,
        c.brief ? el("p", { class: "prose", text: c.brief }) : null,
        el("dl", { class: "ig" }, info.map(function (x) { return el("div", null, [el("dt", { text: t(x[0]) }), el("dd", { text: x[1] || t("iNone") })]); })),
        chips(c.niches)
      ]),
      apps.length ? campReport(apps) : null,
      el("div", { class: "bhd" }, [el("h2", { text: t("appsTitle", apps.length) }), bw ? densBar(bw) : null]),
      bw || (c.status === "open" ? empty(t("appsEmpty"), toDiscover(c, "goDiscover"), { art: "board", ti: "esAppsT", lv: "h3" }) : empty(t("appsClosedE"), null, { ic: "inbox" }))
    ];
  }
  function toDiscover(c, k) {
    var a = el("a", { class: "btn sm", href: "#discover", text: t(k) });
    a.addEventListener("click", function () { F.inviteFor = c.id; });
    return a;
  }
  function creatorDetail(c, a) {
    var kids = [
      back("#campaigns", "backOpps"),
      el("div", { class: "head" }, [el("h1", { text: c.title }), c.status !== "open" ? badge(c.status) : null]),
      el("p", { class: "meta" }, [el("span", { class: "match", text: t("match", c.match) }), el("span", { text: c.owner }), el("span", { text: budget(c) }), stamp(c)]),
      chips(c.niches, c.platforms),
      c.brief ? el("p", { class: "prose", text: c.brief }) : null
    ];
    if (a) {
      var inv = a.status === "invited";
      kids.push(el("h2", { text: inv ? t("invitedBy", c.owner) : t("yourApp") }), el("div", { class: inv ? "box item hl-box" : "box item", "data-app": a.id }, [
        el("div", { class: "head" }, [el("p", { class: "meta", text: t("updated", when(a.updated_at)) }), badge(a.status)]),
        quote(a.message), revNote(a), contentLink(a.content_url), appMets(a), actions(a, false)
      ]));
    } else if (c.status === "open") {
      kids.push(el("h2", { text: t("apply") }), applyForm(c));
    }
    return kids;
  }
  function applyForm(c) {
    var p = "a" + (++uid), m = note(), b = el("button", { type: "submit", class: "btn", text: t("sendApp") });
    var ta = el("textarea", { id: p, maxlength: 1000, rows: 5 });
    var f = el("form", { class: "box f", "data-sk-noform": true, novalidate: true }, [el("label", { for: p, text: t("appMsg") }), ta, el("p", { class: "hint", text: t("appMsgHint") }), b, m]);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); say(m, ""); busy(b, true);
      BC.call("POST", "app/campaigns/" + c.id + "/apply", { message: ta.value.trim() }).then(function () {
        return render(true).then(function () { toast(t("tsApplied"), [t("tsSeeApps"), function () { location.hash = "#applications"; }]); });
      }, function (e) {
        busy(b, false);
        say(m, BC.msg(e.code, { limit: t("applyLimit"), exists: t("applyExists"), not_found: t("applyClosed") }));
      });
    });
    return f;
  }

  // Başvuru panosu (sahip): durumlara göre sütunlar; reddedilen ve geri çevrilenler katlanmış "Kapananlar"da
  var LANES = [["colNew", ["pending"]], ["colInvited", ["invited"]], ["colWork", ["accepted", "revision"]], ["colReview", ["submitted"]], ["colDone", ["approved"]]];
  // Kart yoğunluğu: "Sıkı" kartta ad, uyum, şehir, durum, mesajın ilk satırları ve işlemler kalır; seçim bu cihazda saklanır
  var BD = null;
  function bDense() {
    if (BD === null) { try { BD = localStorage.getItem("bc-board-dense") === "1"; } catch (e) { BD = false; } }
    return BD;
  }
  function densBar(box) {
    var bar = el("div", { class: "dens", role: "group", "aria-label": t("dnView") });
    add(bar, [[false, "roomy", "dnRoomy"], [true, "dense", "dnDense"]].map(function (x) {
      return el("button", { type: "button", "data-dens": x[1], "aria-pressed": String(bDense() === x[0]), onclick: function () {
        BD = x[0]; box.classList.toggle("dense", BD);
        try { localStorage.setItem("bc-board-dense", BD ? "1" : "0"); } catch (e) { /* özel pencere */ }
        bar.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-dens") === x[1])); });
      } }, [ic(x[1]), el("span", { text: t(x[2]) })]);
    }));
    return bar;
  }
  function board(apps) {
    var of = function (ss) { return apps.filter(function (a) { return ss.indexOf(a.status) >= 0; }); };
    var closed = of(["rejected", "declined"]);
    return el("div", { class: bDense() ? "bwrap dense" : "bwrap" }, [
      el("div", { class: "board" }, LANES.map(function (l) {
        var xs = of(l[1]), hid = "l" + (++uid);
        return el("section", { class: "lane", "aria-labelledby": hid, "data-spot": l[0] }, [
          el("h3", { class: "lh", id: hid }, [el("span", { class: "ld", "data-l": l[0], text: t(l[0]) }), el("span", { class: "n", text: num(xs.length) })]),
          // Tek durumlu sütunda rozet tekrar olur; "Çalışılıyor"da kabul/revizyon ayrımı için kalır
          xs.length ? el("div", { class: "lc" }, xs.map(function (a) { return appCard(a, true, l[1].length === 1); })) : el("p", { class: "none", text: t("colEmpty") })
        ]);
      })),
      closed.length ? el("details", { class: "closed" }, [el("summary", { text: t("colClosed", closed.length) }), el("div", { class: "list" }, closed.map(function (a) { return appCard(a, true); }))]) : null
    ]);
  }
  function revNote(a) {
    return a.revision_note && (a.status === "revision" || a.status === "submitted") ? el("div", { class: "quote rev" }, [el("span", { class: "ql", text: t("revNote") }), el("p", { class: "prose", text: a.revision_note })]) : null;
  }
  // Başvuru kartı: own = kampanya sahibi görünümü (influencer bilgisiyle), değilse influencer'ın kendi başvurusu
  function appCard(a, own, noBadge) {
    var x = own ? a.influencer || {} : null, cp = a.campaign || {};
    var top = own
      ? el("div", { class: "head" }, [el("div", null, [el("h3", { text: x.name }), el("p", { class: "meta" }, [x.match != null ? el("span", { class: "match", text: t("match", x.match) }) : null, x.city ? el("span", { text: x.city }) : null, el("span", { class: "up", text: t("updated", when(a.updated_at)) })])]), noBadge ? null : badge(a.status)])
      : el("div", { class: "head" }, [el("div", null, [el("h3", null, el("a", { href: "#campaign-" + cp.id, text: cp.title })), el("p", { class: "meta" }, [el("span", { text: cp.owner }), el("span", { text: t("updated", when(a.updated_at)) })])]), badge(a.status)]);
    return el("article", { class: "box item", "data-app": a.id }, [
      top,
      own && x.bio ? el("p", { class: "prose sm", text: x.bio }) : null,
      own ? chips(x.niches) : null,
      own ? handles(x.platforms) : null,
      quote(a.message), revNote(a), contentLink(a.content_url), appMets(a), actions(a, own)
    ]);
  }
  function actions(a, own) {
    var m = note(), moves = (own ? OWNER_MOVES : CREATOR_MOVES)[a.status] || [], info = D[L]["i_" + (own ? "o_" : "c_") + a.status], out = [];
    function go(body, b) {
      say(m, ""); busy(b, true);
      BC.call("POST", "app/applications/" + a.id, body).then(function () {
        // Kart başka bölüme taşınınca odak kaybolur; aynı başvurunun kartına dön
        return render(true).then(function () {
          toast(t("ts_" + (own ? "o_" : "c_") + body.status, own ? (a.influencer && a.influencer.name) || t("tsSomeone") : ""));
          if (view.contains(document.activeElement)) return;
          var c = view.querySelector('[data-app="' + a.id + '"]');
          if (c) { c.tabIndex = -1; c.focus(); }
        });
      }, function (e) { busy(b, false); say(m, BC.msg(e.code)); });
    }
    if (info) out.push(el("p", { class: "info", text: info }));
    // Revizyon: düğme önce not formunu açar, istek formdan gider
    var rf = null;
    if (moves.indexOf("revision") >= 0) {
      var rp = "r" + (++uid), rta = el("textarea", { id: rp, maxlength: 500, rows: 3 }), rb = el("button", { type: "submit", class: "btn sm", text: t("do_o_revision") });
      rf = el("form", { class: "f sub", "data-sk-noform": true, novalidate: true, hidden: true }, [el("label", { for: rp, text: t("revNoteL") }), rta, rb]);
      rf.addEventListener("submit", function (ev) { ev.preventDefault(); go({ status: "revision", note: rta.value.trim() }, rb); });
    }
    if (moves.length) out.push(el("div", { class: "row-b" }, moves.map(function (s) {
      var no = s === "rejected" || s === "declined", b = el("button", { type: "button", class: no ? "ghost" : "btn sm", text: t("do_" + (own ? "o_" : "c_") + s) });
      if (s === "revision") {
        b.className = "ghost"; b.setAttribute("aria-expanded", "false");
        b.addEventListener("click", function () { rf.hidden = !rf.hidden; b.setAttribute("aria-expanded", String(!rf.hidden)); if (!rf.hidden) rta.focus(); });
      } else b.addEventListener("click", function () {
        if (!no) { go({ status: s }, b); return; }
        // Geri alınamaz: kit onayı (odak "Vazgeç"te), onaylanınca istek gider
        onay({ baslik: t("sure_" + s), metin: t("cfUndo"), tamam: b.textContent, iptal: t("cancel"), tehlike: true }).then(function (ok) { if (ok) go({ status: s }, b); });
      });
      return b;
    })));
    if (rf) out.push(rf);
    if (!own && (a.status === "accepted" || a.status === "revision")) {
      var p = "u" + (++uid), b = el("button", { type: "submit", class: "btn sm", text: t("sendContent") });
      var inp = el("input", { id: p, type: "url", inputmode: "url", maxlength: 300, placeholder: "https://", autocomplete: "off", value: a.content_url || "" });
      var f = el("form", { class: "f sub", "data-sk-noform": true, novalidate: true }, [el("label", { for: p, text: t("contentUrl") }), el("div", { class: "inl" }, [inp, b])]);
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var u = inp.value.trim();
        if (!URL_RE.test(u)) return say(m, BC.msg("content_url"));
        go({ status: "submitted", content_url: u }, b);
      });
      out.push(f);
    }
    out.push(m);
    return out;
  }

  // Başvurularım (influencer)
  function applications() {
    return BC.call("GET", "app/applications").then(function (d) {
      var list = d.applications || [], head = [phd(t("nApps"), t("appsLead"))];
      if (!list.length) return head.concat(empty(t("myAppsEmpty"), el("a", { class: "btn", href: "#campaigns" }, [ic("briefcase"), t("goOpps")]), { ic: "list", ti: "esMyT", steps: ["esI1", "esI2", "esI3"] }));
      var of = function (ss) { return list.filter(function (a) { return ss.indexOf(a.status) >= 0; }); }, closed = of(["rejected", "declined"]);
      var secs = [["secInv", ["invited"]], ["secTodo", ["accepted", "revision"]], ["secWait", ["pending", "submitted"]], ["secDone", ["approved"]]].map(function (x) {
        var xs = of(x[1]), hid = "s" + (++uid);
        return xs.length ? el("section", { class: "apps-sec", "aria-labelledby": hid, "data-spot": x[0] }, [
          el("h2", { id: hid }, [el("span", { text: t(x[0]) }), el("span", { class: "n", text: num(xs.length) })]),
          el("div", { class: "list" }, xs.map(function (a) { var c = appCard(a, false); if (a.status === "invited") c.classList.add("hl-box"); return c; }))
        ]) : null;
      });
      return head.concat(secs, closed.length ? el("details", { class: "closed" }, [el("summary", { text: t("secClosed", closed.length) }), el("div", { class: "list" }, closed.map(function (a) { return appCard(a, false); }))]) : null);
    });
  }

  // Influencer keşfi (marka/ajans): yalnızca profilini açan influencer'lar
  // Büyük-küçük harf farkını (Türkçe İ/ı ve birleşik nokta U+0307 dahil) yok sayan karşılaştırma anahtarı
  function fold(v) { return String(v || "").normalize("NFD").replace(/\u0307/g, "").replace(/[ıİI]/g, "i").toLocaleLowerCase("tr"); }
  // Keşif: önce kampanyalar. Seçili kampanya hâlâ açıksa app/matches ona göre; kapalı ya da silinmişse seçim temizlenir ve
  // profil nişlerine göre eşleşir. Niş yoksa, eşleşme boşsa ya da çağrı düşerse tüm profiller (app/influencers) gösterilir
  // ve nedeni tek satırla söylenir; sayfa hiçbir durumda boş kalmaz
  function discover() {
    var camps, open, forC;
    return BC.call("GET", "app/campaigns").then(function (cd) {
      camps = (cd && cd.campaigns) || [];
      open = camps.filter(function (c) { return c.status === "open"; });
      forC = open.filter(function (c) { return c.id === F.inviteFor; })[0] || null;
      if (!forC) F.inviteFor = 0;
      var fc = forC ? "&campaign=" + encodeURIComponent(forC.id) : "";
      return BC.call("GET", "app/matches?limit=50" + fc).then(function (d) {
        var l = d && Array.isArray(d.influencers) ? d.influencers : [];
        if (l.length) return { all: l, why: fc ? "discMatchC" : "discMatch" };
        return { why: d && d.reason === "no_niches" ? (fc ? "discNoNicheC" : "discNoNiche") : "discNoMatch" };
      }, function (e) { if (e && e.code === "auth") throw e; return { why: "discMatchErr" }; });
    }).then(function (m) {
      return m.all ? m : BC.call("GET", "app/influencers").then(function (d) { return { all: d.influencers || [], why: m.why, fb: true }; });
    }).then(function (r0) {
      var all = r0.all, why = r0.why, fb = !!r0.fb;
      var ctx = { all: all, camps: camps, open: open, forC: forC };
      var seen = {}, niches = [];
      all.forEach(function (x) { (x.niches || []).forEach(function (n) { var k = fold(n); if (!seen[k]) { seen[k] = 1; niches.push(n); } }); });
      niches.sort(function (a, b) { return a.localeCompare(b, locale()); });
      if (F.niche) F.niche = niches.filter(function (x) { return fold(x) === fold(F.niche); })[0] || "";
      var cseen = {}, cities = [];
      all.forEach(function (x) { var k = fold(x.city || ""); if (k && !cseen[k]) { cseen[k] = 1; cities.push(x.city.trim()); } });
      cities.sort(function (a, b) { return a.localeCompare(b, locale()); });
      if (F.city) F.city = cities.filter(function (x) { return fold(x) === fold(F.city); })[0] || "";
      var q = el("input", { type: "search", maxlength: 60, placeholder: t("discQPh"), value: F.q });
      var n = el("select", { value: F.niche }, [el("option", { value: "", text: t("allNiches") })].concat(niches.map(function (x) { return el("option", { value: x, text: nicheLbl(x) }); })));
      var s = el("select", { value: F.platform }, [el("option", { value: "", text: t("allPlatforms") })].concat(PLATFORMS.map(function (x) { return el("option", { value: x, text: PL[x] }); })));
      var mn = el("select", { value: F.min }, [el("option", { value: "", text: t("anyMin") })].concat([10000, 50000, 100000].map(function (v) { return el("option", { value: String(v), text: num(v) + "+" }); })));
      var ci = el("select", { value: F.city }, [el("option", { value: "", text: t("allCities") })].concat(cities.map(function (x) { return el("option", { value: x, text: x }); })));
      var so = el("select", { value: F.sort }, [["", "sortRec"], ["fol", "sortFol"], ["name", "sortName"]].map(function (o) { return el("option", { value: o[0], text: t(o[1]) }); }));
      var rs = el("button", { type: "button", class: "ghost", text: t("fReset") });
      // Dar ekranda arama tek başına görünür; diğer filtreler "Filtreler" düğmesiyle açılır, sayaç etkin olanları gösterir
      var tc = el("span", { class: "n" }), tg = el("button", { type: "button", class: "ghost ftog", "aria-expanded": "false", "aria-controls": "dmore" }, [ic("filter"), t("fMore"), tc]);
      var f = el("form", { class: "box f filter dfl", role: "search", "data-sk-noform": true, novalidate: true }, [
        el("div", null, fld("dq", t("discQ"), q)), tg,
        el("div", { class: "fmore", id: "dmore" }, [
          el("div", null, fld("dn", t("fNiche"), n)), el("div", null, fld("dp", t("fPlatform"), s)), el("div", null, fld("dm", t("fMinFol"), mn)),
          cities.length ? el("div", null, fld("dc", t("fCity"), ci)) : null
        ])
      ]);
      tg.addEventListener("click", function () { var o = f.classList.toggle("opn"); tg.setAttribute("aria-expanded", String(o)); });
      // Sonuç sayısı, temizle ve sıralama listenin hemen üstünde tek satırda
      so.id = "ds";
      var box = el("div"), cnt = el("p", { class: "info", role: "status" }); ctx.err = note(); ctx.err.id = "disc-err"; discCtx = ctx;
      var bar = el("div", { class: "rbar" }, [cnt, rs, el("label", { class: "sortw" }, [el("span", { text: t("dSort") }), so])]);
      ctx.repaint = function () {
        var list = discList(ctx);
        // Sonuç yoksa metin kutuda görünür; durum satırı yalnız ekran okuyucuya söyler (iki kez görünmez)
        cnt.textContent = list.length ? (list.length === 1 ? t("discCount1") : t("discCount", num(list.length))) : t("discNone");
        cnt.classList.toggle("vh", !list.length);
        rs.hidden = !(F.q || F.niche || F.platform || F.min || F.city || F.sort);
        tc.textContent = [F.niche, F.platform, F.min, F.city].filter(Boolean).length || "";
        box.replaceChildren(list.length ? el("div", { class: "list dgrid" }, list.map(function (x) { return infCard(x, ctx); })) : empty(t("discNone"), rs.hidden ? null : el("button", { type: "button", class: "ghost", text: t("fReset"), onclick: function () { rs.click(); } }), { ic: "search" }));
      };
      function apply() { F.q = q.value.trim(); F.niche = n.value; F.platform = s.value; F.min = mn.value; F.city = ci.value; F.sort = so.value; ctx.repaint(); }
      // Temizle: davet bağlamı (inviteFor) korunur, yalnız filtreler sıfırlanır; odak arama kutusuna döner
      rs.addEventListener("click", function () { [q, n, s, mn, ci, so].forEach(function (c) { c.value = ""; }); apply(); q.focus(); });
      f.addEventListener("submit", function (ev) { ev.preventDefault(); apply(); });
      f.addEventListener("input", apply); f.addEventListener("change", apply); so.addEventListener("change", apply);
      ctx.repaint();
      var clr = el("button", { type: "button", class: "ghost", text: t("clearFor") });
      clr.addEventListener("click", function () { F.inviteFor = 0; render(true).then(function () { var i = view.querySelector("#dq"); if (i) i.focus(); }); });
      return [
        phd(t("nDiscover"), t("discLead")),
        forC ? el("div", { class: "box banner", role: "status" }, [forText(forC.title), clr]) : null,
        open.length ? null : el("p", { class: "info" }, [t("needOpen") + " ", el("a", { href: "#new", text: t("doNew") })]),
        all.length || !fb ? el("p", { class: "meta" }, [t(why), why === "discNoNiche" ? el("a", { class: "btn sm sec", href: "#profile", text: t("editProf") }) : null]) : null,
        all.length ? f : null, fb && all.length >= 100 ? el("p", { class: "meta", text: t("discCap") }) : !fb && all.length >= 50 ? el("p", { class: "meta", text: t("discCap50") }) : null,
        ctx.err, all.length ? bar : null, all.length ? box : empty(t("discEmpty"), null, { ic: "user", ti: "esDiscT" })
      ];
    });
  }
  function forText(title) {
    var parts = t("inviteFor").split("{n}");
    return el("p", null, [parts[0], el("b", { text: title }), parts[1] || ""]);
  }
  // Platform seçiliyse takipçi eşiği yalnız o platformun kaydına uygulanır
  function discList(ctx) {
    var q = fold(F.q), nk = fold(F.niche), ck = fold(F.city), min = +F.min || 0;
    var top = function (x) { var m = 0; x.platforms.forEach(function (p) { if (!F.platform || p.platform === F.platform) m = Math.max(m, p.followers || 0); }); return m; };
    var l = ctx.all.filter(function (x) {
      if (ck && fold(x.city || "") !== ck) return false;
      if (q && fold((x.name || "") + " " + (x.city || "")).indexOf(q) < 0) return false;
      if (nk && !(x.niches || []).some(function (n) { return fold(n) === nk; })) return false;
      var ps = F.platform ? x.platforms.filter(function (p) { return p.platform === F.platform; }) : x.platforms;
      if (F.platform && !ps.length) return false;
      if (min && !ps.some(function (p) { return (p.followers || 0) >= min; })) return false;
      return true;
    });
    // Sıralama: önerilen = sunucu sırası (eşleşme ya da en yeni); takipçi seçili platforma göre
    if (F.sort === "fol") l.sort(function (a, b) { return top(b) - top(a); });
    else if (F.sort === "name") l.sort(function (a, b) { return (a.name || "").localeCompare(b.name || "", locale()); });
    return l;
  }
  // Bu oturumda gönderilen davetler: sayfa yeniden çizilse de profilin geçmişine eklenir
  var discCtx = null, sentInv = {};
  function histOf(x) {
    var own = x.history || [], seen = {};
    own.forEach(function (h) { seen[h.campaign_id] = 1; });
    return (sentInv[x.id] || []).filter(function (h) { return !seen[h.campaign_id]; }).concat(own);
  }
  function pageErr() { return view.querySelector("#disc-err"); }
  function infCard(x, ctx) {
    var v = el("button", { type: "button", class: "ghost", "data-inf": x.id, "aria-label": t("viewProf") + ": " + x.name, text: t("viewProf") });
    v.addEventListener("click", function () { infDrawer(x, ctx, false); });
    var h = ctx.forC ? histOf(x).filter(function (y) { return y.campaign_id === ctx.forC.id; })[0] : null, act = null;
    if (h) act = badge(h.status);
    else if (ctx.open.length) {
      act = el("button", { type: "button", class: "btn sm sec", "data-inv": x.id, "aria-label": t("invite") + ": " + x.name, text: t("invite") });
      act.addEventListener("click", function () { infDrawer(x, ctx, true); });
    }
    // Kart: renkli baş harf avatarı, uyum halkası, kısa bio, ilgi alanları ve platform başına takipçi
    var m = x.match, pl = (x.platforms || []).filter(function (p) { return p && PL[p.platform]; });
    var nc = (x.niches || []).map(function (y) { return el("span", { class: "chip", text: nicheLbl(y) }); });
    return el("article", { class: "box item dc" }, [
      el("div", { class: "dch" }, [
        el("span", { class: "av", "aria-hidden": "true", text: initials(x.name) }),
        el("div", { class: "tx" }, [el("h3", { text: x.name }), x.city ? el("p", { class: "meta", text: x.city }) : null]),
        m != null ? el("span", { class: "mr" + (m < 60 ? " lo" : ""), "data-yuzde": Math.max(0, Math.min(100, Math.round(m))), role: "img", title: t("match", m), "aria-label": t("match", m) }, el("b", { text: L === "tr" ? "%" + m : m + "%" })) : null
      ]),
      x.bio ? el("p", { class: "prose sm dbio", text: x.bio }) : null,
      nc.length ? el("div", { class: "chips" }, nc) : null,
      pl.length ? el("ul", { class: "pst" }, pl.map(function (p) {
        var fo = p.followers > 0 ? t("followers", num(p.followers)) : "";
        return el("li", null, [el("span", { class: "pn", text: PL[p.platform] }), p.handle ? el("span", { class: "hd", text: p.handle }) : null,
          fo ? el("b", { "aria-hidden": "true", title: fo, text: kNum(p.followers) }) : null, fo ? el("span", { class: "vh", text: fo }) : null]);
      })) : null,
      el("div", { class: "row-b" }, [v, act])
    ]);
  }
  // İsimden sabit renk tonu: aynı kişi her yenilemede aynı avatar rengini alır
  // Profil çekmecesi: yerel <dialog> odak tuzağı, Esc ve arka planı etkisizleştirmeyi kendisi sağlar
  var dlg = null, dlgFor = 0, dlgSeq = 0, dlgX = null, dlgCtx = null, dlgMsg = null;
  function infDrawer(x, ctx, toInvite, sent) {
    if (!dlg) {
      dlg = el("dialog", { class: "drawer", "aria-labelledby": "dr-t" });
      document.body.appendChild(dlg);
      dlg.addEventListener("click", function (e) { if (e.target === dlg) drClose(); });
      dlg.addEventListener("close", function () { dlgSeq++; refocus(); });
      window.addEventListener("hashchange", function () { if (dlg.open) dlg.close(); });
    }
    dlgFor = x.id; dlgX = x; dlgCtx = ctx; dlgMsg = null;
    var my = ++dlgSeq, live = function () { return dlg.open && dlgFor === x.id && my === dlgSeq; }, byId = {};
    ctx.camps.forEach(function (c) { byId[c.id] = c; });
    var hist = histOf(x), inH = {};
    hist.forEach(function (h) { inH[h.campaign_id] = 1; });
    var cands = ctx.open.filter(function (c) { return !inH[c.id]; });
    var xb = el("button", { type: "button", class: "ghost x", "aria-label": t("drClose"), text: "×" });
    xb.addEventListener("click", drClose);
    var ok = sent ? el("p", { class: "ok", role: "status", tabindex: "-1", text: t("invitedOk") }) : null;
    var form = cands.length ? inviteForm(x, cands, ctx.forC && !inH[ctx.forC.id] ? ctx.forC.id : 0, function () {
      // Liste o an görünen keşif sayfasında yenilenir; aynı profil açıksa (yeniden açılmış olsa da) çekmece tazelenir
      // Odak yalnız boşa düştüyse (body ya da kapanan çekmece) bu karta döner; başka kart düğmesindeyse yerinde kalır
      var a = document.activeElement, lost = !dlg.open && (!a || a === document.body || dlg.contains(a));
      // Odaktaki kart düğmesi (davet ya da profil) hangi kartta ve hangi tür olduğu ile kaydedilir
      var keep = !lost && a && view.contains(a) ? (a.hasAttribute("data-inv") ? ["data-inv", a.getAttribute("data-inv")] : a.hasAttribute("data-inf") ? ["data-inf", a.getAttribute("data-inf")] : null) : null;
      if (discCtx && view.contains(pageErr())) discCtx.repaint();
      if (dlg.open && dlgFor === x.id) {
        // Yeniden açılmış çekmecede yarım yazılmış davet varsa form silinmez; yalnız onay notu eklenir
        var df = dlg.querySelector(".db form"), dt = df && df.querySelector("textarea");
        if (!live() && dt && dt.value.trim()) keepForm(df, (sentInv[x.id] || [])[0]);
        else infDrawer(dlgX, dlgCtx, false, true);
      } else if (lost || (keep && !view.contains(a))) {
        var v = lost ? cardBtn(x.id) : view.querySelector("[" + keep[0] + '="' + keep[1] + '"]') || cardBtn(keep[1]); if (v) v.focus();
      }
    }, live) : null;
    if (form) dlgMsg = form.querySelector(".msg");
    dlg.replaceChildren(el("div", { class: "dw" }, [
      el("div", { class: "dh" }, [el("h2", { id: "dr-t", text: x.name }), xb]),
      el("div", { class: "db" }, [
        x.city ? el("p", { class: "meta", text: x.city }) : null,
        x.bio ? el("p", { class: "prose sm", text: x.bio }) : null,
        chips(x.niches),
        el("h3", { text: t("fPlatforms") }),
        x.platforms.length ? handles(x.platforms) : el("p", { class: "meta", text: t("drNoPlat") }),
        /^[a-z0-9]{1,24}$/.test(String(x.id)) ? el("p", null, el("a", { class: "lk44", href: "#creator-" + x.id, text: t("crFull") })) : null,
        el("h3", { text: t("drHist") }),
        hist.length ? el("ul", { class: "hist" }, hist.map(function (h) {
          var c = byId[h.campaign_id];
          return el("li", null, [el("a", { href: "#campaign-" + h.campaign_id, text: c ? c.title : "#" + h.campaign_id }), badge(h.status)]);
        })) : el("p", { class: "meta", text: t("drHistNone") }),
        el("h3", { text: t("drInvite") }),
        ok, form || el("p", { class: "meta", text: t("drNoOpen") })
      ])
    ]));
    if (!dlg.open) dlg.showModal();
    if (ok) ok.focus();
    else if (toInvite && form) form.querySelector("select").focus();
    else xb.focus();
  }
  function keepForm(df, h) {
    var s = df.querySelector("select"), o = h && s ? s.querySelector('option[value="' + h.campaign_id + '"]') : null, sel = o && o.selected, extra = "";
    // Davet edilen kampanya listeden düşer; seçiliyse seçim boşalır, hiç kalmadıysa gönderim kapanır
    if (o) o.remove();
    if (s && !s.options.length) { s.value = ""; df.querySelector('button[type="submit"]').disabled = true; extra = t("noCampLeft"); }
    else if (sel) { s.value = ""; extra = t("pickCamp"); }
    var p = dlg.querySelector(".db > p.ok");
    if (!p) { p = el("p", { class: "ok", role: "status" }); df.parentNode.insertBefore(p, df); }
    p.textContent = t("invitedOk") + (extra ? " " + extra : "");
  }
  function drClose() { dlg.close(); refocus(); }
  // Kapanınca odak, çekmeceyi açan karttaki düğmeye döner (sayfa yeniden çizildiyse de)
  function refocus() {
    var a = document.activeElement;
    if (a && a !== document.body && !dlg.contains(a)) return;
    var b = cardBtn(dlgFor);
    if (b) b.focus();
  }
  // Kart düğmesi: önce "Davet et", yoksa "Profili gör"
  function cardBtn(id) { return view.querySelector('[data-inv="' + id + '"]') || view.querySelector('[data-inf="' + id + '"]'); }
  function inviteForm(x, cands, sel, done, live) {
    var p = "i" + (++uid) + "-", m = note(), b = el("button", { type: "submit", class: "btn sm", text: t("sendInvite") });
    var s = el("select", { value: String(sel || cands[0].id) }, cands.map(function (c) { return el("option", { value: String(c.id), text: c.title }); }));
    var ta = el("textarea", { maxlength: 1000, rows: 3 });
    var f = el("form", { class: "f", "data-sk-noform": true, novalidate: true }, [fld(p + "c", t("inviteTo"), s), fld(p + "m", t("inviteMsg"), ta), b, m]);
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); say(m, ""); var pe = pageErr(); if (pe) say(pe, "");
      // Boş seçim app/campaigns//invite'a gidip 404 dönerdi
      if (!s.value) { say(m, s.options.length ? t("pickCamp") : t("noCampLeft")); if (s.options.length) s.focus(); return; }
      busy(b, true);
      BC.call("POST", "app/campaigns/" + s.value + "/invite", { user_id: x.id, message: ta.value.trim() }).then(function () {
        busy(b, false);
        sentInv[x.id] = [{ campaign_id: +s.value, status: "invited" }].concat(sentInv[x.id] || []);
        done();
      }, function (e) {
        busy(b, false);
        var msg = BC.msg(e.code, { exists: t("inviteExists"), not_found: t("inviteGone") });
        // Aynı profil açıksa çekmecedeki forma, değilse o an görünen sayfa uyarısına yazılır
        if (live()) say(m, msg);
        else if (dlg.open && dlgFor === x.id && dlgMsg) say(dlgMsg, msg);
        else { var pe2 = pageErr(); if (pe2) say(pe2, x.name + ": " + msg); }
      });
    });
    return f;
  }

  // Profil: POST app/profile profili bütünüyle değiştirir, bu yüzden tüm alanlar her seferinde gönderilir
  function profile() {
    var go = SOC_GO;
    SOC_GO = false;
    return BC.call("GET", "auth/me").then(function (d) {
      U = d.user; paintWho();
      var head = [phd(t("nProfile"), t(isOwner() ? "profLeadO" : "profLeadC"))];
      // Sağda yapışkan doluluk + önizleme, form değiştikçe canlı güncellenir (influencer: markaların gördüğü kart)
      var mt = el("div"), pv = el("div"), draw = function (dr) { mt.replaceChildren(profMeter(false, dr)); pv.replaceChildren((isOwner() ? pvBox : ipvBox)(dr)); };
      return head.concat(el("div", { class: "split" }, [el("div", { class: "stack" }, [profileForm(null, draw), socials(go)]), el("div", { class: "sticky stack" }, [mt, pv])]));
    });
  }
  // Tema tek kaynak: kit tema-boot.js (window.ckTema, anahtar ck_tema; eski bc-theme bir kez taşınır)
  function setTheme(v) { if (window.ckTema) window.ckTema.kaydet(v); }
  // Kit radiogroup'u (.ck-seg): ok tuşları ve gezici tabindex kitte (ck.baslat). Tema grubu data-ck-tema ile ckTema'ya bağlanır.
  var SEG_N = 0;
  function seg(label, opts, cur, pick, tema) {
    var id = "seg-" + (++SEG_N);
    var g = el("div", { class: "ck-seg", role: "radiogroup", "aria-labelledby": id, "data-ck-tema": tema ? "" : null });
    opts.forEach(function (o) { add(g, el("button", { type: "button", role: "radio", "data-deger": o[0], "aria-checked": String(o[0] === cur), text: o[1] })); });
    if (pick) g.addEventListener("ck-secim", function (e) { pick(e.detail.deger); });
    return [el("p", { class: "lbl", id: id, text: label }), g];
  }
  // Yalnız ad kaydında profil olduğu gibi geri gider; Worker null sayıyı 0'a çevirir (ajans clients, platform followers).
  // null ve boş alanlar gönderilmez, Worker onları boş bırakır.
  function bare(v) {
    if (Array.isArray(v)) return v.map(bare);
    if (!v || typeof v !== "object") return v;
    var o = {};
    Object.keys(v).forEach(function (k) { if (v[k] !== null && v[k] !== undefined && v[k] !== "") o[k] = bare(v[k]); });
    return o;
  }
  function settings() {
    return BC.call("GET", "auth/me").then(function (d) {
      U = d.user; paintWho();
      var m = note(), ok = okNote(), b = el("button", { type: "submit", class: "btn", "data-ck-birincil": "", text: t("save") });
      var name = el("input", { type: "text", maxlength: 100, autocomplete: "name", value: U.name });
      var mail = el("input", { type: "email", value: U.email || "", readonly: true });
      var f = el("form", { class: "f", "data-sk-noform": true, novalidate: true }, [fld("st-n", t("setName"), name), fld("st-e", t("setEmail"), mail, t("setEmailHint")), b, m, ok]);
      f.addEventListener("submit", function (e) {
        e.preventDefault(); say(m, ""); say(ok, "");
        var nm = name.value.trim();
        if (!nm) return say(m, BC.msg("name"));
        busy(b, true);
        BC.call("POST", "app/profile", { name: nm, profile: bare(U.profile || {}) }).then(function (d) {
          U = keepAdm(d.user); paintWho(); busy(b, false); say(ok, t("saved"));
        }, function (e) { busy(b, false); say(m, BC.msg(e.code)); });
      });
      var pm = note(), pok = okNote(), pb = el("button", { type: "button", class: "btn sec", text: t("setPwBtn") });
      pb.addEventListener("click", function () {
        say(pm, ""); say(pok, ""); busy(pb, true);
        BC.call("POST", "auth/forgot", { email: U.email, lang: L }).then(function () { busy(pb, false); say(pok, t("setPwSent")); },
          function (e) { busy(pb, false); say(pm, BC.msg(e.code)); });
      });
      var ob = el("button", { type: "button", class: "btn sec bad", text: t("logout") });
      ob.addEventListener("click", out);
      // Bildirim anahtarları: GET/PUT app/notify. Yüklenene kadar ya da yüklenemezse kilitli kalır; kayıt düşerse anahtar geri döner
      function notifs() {
        var rows = isOwner() ? [["n-app", "nApp", "new_application"], ["n-sub", "nSub", "content_submitted"], ["n-week", "nWeek", "weekly_summary"]]
          : [["n-inv", "nInv", "invites"], ["n-st", "nSt", "status_change"], ["n-match", "nMatch", "new_match"]];
        var ins = {}, nm = note(), nok = okNote(), slot = el("div");
        var list = rows.map(function (w) {
          var i = el("input", { type: "checkbox", id: w[0], role: "switch", checked: false, disabled: true });
          ins[w[2]] = i;
          i.addEventListener("change", function () {
            var on = i.checked, body = { notify: {} };
            body.notify[w[2]] = on;
            say(nm, ""); say(nok, ""); i.disabled = true;
            BC.call("PUT", "app/notify", body).then(function (d) {
              var v = d && d.notify ? d.notify[w[2]] : undefined;
              i.disabled = false; i.checked = typeof v === "boolean" ? v : on; say(nok, t("saved"));
            }, function (e) { i.disabled = false; i.checked = !on; say(nm, BC.msg(e && e.code)); });
          });
          return el("label", { class: "sw", for: w[0] }, [el("span", { class: "tx" }, [el("b", { text: t(w[1]) }), el("span", { text: t(w[1] + "D") })]), i]);
        });
        function load() {
          slot.replaceChildren();
          BC.call("GET", "app/notify").then(function (d) {
            var n = d && d.notify;
            if (!n || typeof n !== "object") throw { code: "err" };
            rows.forEach(function (w) { var v = n[w[2]], i = ins[w[2]]; i.checked = v === true; i.disabled = typeof v !== "boolean"; });
            // Tercih kaydedilir ama Worker henüz e-posta göndermiyorsa bunu açıkça söyleriz
            if (d.sending === false) slot.replaceChildren(el("p", { class: "meta", text: t("ntLater") }));
          }).then(null, function (e) { slot.replaceChildren(failLine(e || {}, load)); });
        }
        load();
        return list.concat([slot, nm, nok]);
      }
      // KVKK dışa aktarma: GET app/export → JSON indir. Uç yoksa (404) bu cihazdaki bilgilerle indirir ve "Örnek veri" rozeti gösterir; oturum anahtarı dosyaya girmez
      function kvkk() {
        var km = note(), kok = okNote(), ks = el("div"), kb = el("button", { type: "button", class: "btn sec", text: t("kvBtn") });
        function save(o) {
          var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: "application/json" })), download: "brandcorner-verilerim-" + isoDay(new Date()) + ".json" });
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
          say(kok, t("kvDone"));
        }
        function local() {
          var o = { exported_at: new Date().toISOString(), source: "device", user: U };
          try {
            var ps = localStorage.getItem("bc-posts-" + U.id), rd = localStorage.getItem("bc-notif-read-" + U.id);
            if (ps) o.posts = JSON.parse(ps);
            if (rd) o.notifications_read = JSON.parse(rd);
          } catch (e) {}
          return o;
        }
        kb.addEventListener("click", function () {
          say(km, ""); say(kok, ""); ks.replaceChildren(); busy(kb, true);
          BC.call("GET", "app/export").then(function (d) {
            busy(kb, false); var o = d && d.export;
            if (!o || typeof o !== "object") return say(km, BC.msg("err"));
            save(o);
          }, function (e) {
            busy(kb, false);
            if (!crMissing(e)) return say(km, BC.msg(e && e.code));
            ks.replaceChildren(el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("crSampleBadge") }), " ", t("kvSampleNote")]));
            save(local());
          });
        });
        return [el("p", { class: "hint", text: t("kvLead") }), kb, ks, km, kok,
          el("h3", { class: "sub", text: t("kvDelTitle") }), el("p", { class: "hint", text: t("kvDelLead") }),
          el("a", { class: "btn sec", href: "mailto:info@saascorner.co?subject=" + encodeURIComponent(t("kvDelSubj")), text: t("kvDelBtn") })];
      }
      function card(h, kids) { return el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: h })), el("div", { class: "cb" }, kids)]); }
      return [phd(t("nSettings"), t("setLead")),
        el("div", { class: "ov" }, [
          el("div", null, [
            card(t("setAcct"), [f, el("h3", { class: "sub", text: t("setPw") }), el("p", { class: "hint", text: t("setPwHint") }), pb, pm, pok])
          ]),
          el("div", null, [
            card(t("setLook"), [
              seg(t("setLang"), [["tr", "Türkçe"], ["en", "English"]], L, function (v) { if (v !== L) toggleLang(); }),
              seg(t("setTheme"), [["acik", t("thLight")], ["koyu", t("thDark")], ["sistem", t("thSys")]], window.ckTema ? window.ckTema.al() : "sistem", null, true)
            ]),
            card(t("ntTitle"), notifs()),
            card(t("socTitle"), [el("p", { class: "hint", text: t("setSocLead") }), el("a", { class: "btn sec", href: "#profile", text: t("setSocGo"), onclick: function () { SOC_GO = true; } })]),
            card(t("kvTitle"), kvkk()),
            card(t("logout"), [el("p", { class: "hint", text: t("setOutLead") }), ob])
          ])
        ])];
    });
  }
  // classify.js:6-35 ile eşit tut (DICT anahtarları; en etiketleri D'de ni0..ni16)
  var NICHES = ["cilt bakımı", "güzellik", "yaşam tarzı", "teknoloji", "oyun", "moda", "otomobil", "anne-çocuk", "seyahat", "yemek", "doğal ürünler", "erkek bakımı", "kendin yap", "spor", "sürdürülebilirlik", "ev", "tasarım"];
  function nicheLbl(x) { var i = NICHES.indexOf(String(x).toLocaleLowerCase("tr-TR")); return i < 0 ? x : t("ni" + i); }
  // Etiket girişi: Enter/virgül ekler, tr-TR katlamalı tekrar ayıklanır, o.max'ta (5) salt okunur olur, boşta Backspace sonuncuyu siler.
  // o.opts: öneri listesi (varsayılan NICHES, null = yok), o.ph: boş yer tutucu anahtarı
  function tagBox(id, vals, onCh, o) {
    o = o || {};
    var max = o.max || 5, opts = o.opts === undefined ? NICHES : o.opts, ph = o.ph || "nichesPh";
    var list = [], inp = el("input", { type: "text", id: id, autocomplete: "off", list: opts ? id + "-dl" : null, "aria-describedby": id + "-h" });
    var wrap = el("div", { class: "tags", onclick: function (e) { if (e.target === wrap) inp.focus(); } });
    var dl = opts ? el("datalist", { id: id + "-dl" }, opts.map(function (k, i) { return el("option", { value: k, label: opts === NICHES ? t("ni" + i) : k }); })) : null;
    function put(v) {
      v = String(v || "").trim().slice(0, 40);
      if (v && list.length < max && !list.some(function (x) { return fold(x) === fold(v); })) list.push(v);
    }
    function paint() {
      var full = list.length >= max;
      wrap.replaceChildren.apply(wrap, list.map(function (x, i) {
        var lb = opts === NICHES ? nicheLbl(x) : x;
        return el("span", { class: "tag" }, [lb, el("button", { type: "button", "aria-label": t("tagRm", lb), text: "×", onclick: function () { list.splice(i, 1); paint(); inp.focus(); if (onCh) onCh(); } })]);
      }).concat(inp));
      // disabled odağı body'ye düşürür ve Backspace'i öldürür; doluyken salt okunur kalır
      inp.readOnly = full; inp.setAttribute("aria-disabled", full ? "true" : "false"); inp.placeholder = t(full ? "tagsFull" : ph);
    }
    function take() { if (inp.readOnly) { inp.value = ""; return false; } var v = inp.value; if (!v.trim()) return false; v.split(",").forEach(put); inp.value = ""; paint(); return true; }
    inp.addEventListener("keydown", function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === ",") { e.preventDefault(); if (take()) { inp.focus(); if (onCh) onCh(); } }
      else if (e.key === "Backspace" && !inp.value && list.length) { list.pop(); paint(); inp.focus(); if (onCh) onCh(); }
    });
    inp.addEventListener("input", function () { if (inp.value.indexOf(",") >= 0 && take()) { inp.focus(); if (onCh) onCh(); } });
    (vals || []).forEach(put); paint();
    return { node: [wrap, dl], peek: function () { return list.slice(); }, get: function () { take(); return list.slice(); } };
  }
  // "Profil kartın": taslaktan canlı kart; influencerlar şimdilik yalnız görünen adı görür (site yalnız http/https ise bağlantı olur)
  function pvBox(d) {
    var nm = d.company || d.name || U.name || "", sub = [d.industry, d.city].filter(Boolean).join(" · "), w = webNorm(d.website);
    return el("div", { class: "preview" }, [el("p", { class: "pl", text: t("pvLbl") }), el("p", { class: "hint", text: t("pvSoon") }), el("div", { class: "pv-card" }, [
      el("div", { class: "ph2" }, [el("span", { class: "av sq", "aria-hidden": "true", text: initials(nm) }), el("div", { class: "min0" }, [el("b", { text: nm }), sub ? el("span", { class: "pvs", text: sub }) : null])]),
      el("p", { class: "brief", text: d.bio || t("pvBio") }),
      (d.niches || []).length ? el("div", { class: "chips" }, d.niches.map(function (x) { return el("span", { class: "chip", text: nicheLbl(x) }); })) : null,
      w && URL_RE.test(w) ? el("a", { class: "clink", href: w, target: "_blank", rel: "noopener noreferrer" }, [ic("globe"), w.replace(/^https?:\/\//i, "").replace(/\/$/, "")]) : null
    ])]);
  }
  function kNum(n) { try { return new Intl.NumberFormat(locale(), { notation: "compact", maximumFractionDigits: 1 }).format(n); } catch (e) { return num(n); } }
  // Influencer: "Markalar sizi böyle görüyor" — keşfet kartının taslaktan canlı hali
  function ipvBox(d) {
    var nm = U.name || "", pls = (d.platforms || []).filter(function (x) { return x.platform; });
    return el("div", { class: "preview" }, [el("p", { class: "pl", text: t("pvLblC") }), el("div", { class: "pv-card" }, [
      el("div", { class: "ph2" }, [el("span", { class: "av", "aria-hidden": "true", text: initials(nm) }), el("div", { class: "min0" }, [el("b", { text: nm }), d.city ? el("span", { class: "pvs", text: d.city }) : null])]),
      el("p", { class: "brief", text: d.bio || t("pvBio") }),
      (d.niches || []).length ? el("div", { class: "chips" }, d.niches.map(function (x) { return el("span", { class: "chip", text: nicheLbl(x) }); })) : null,
      pls.length ? el("p", { class: "pls" }, pls.map(function (x) { return el("span", null, [PL[x.platform] + " ", Number(x.followers) > 0 ? el("b", { text: kNum(+x.followers) }) : null]); })) : null
    ])]);
  }
  function profileForm(onSaved, onDraft) {
    var p = U.profile || {}, role = U.role, inf = role === "influencer", m = note(), ok = okNote(), rows = [];
    var b = el("button", { type: "submit", class: "btn", text: t("save") });
    var name = el("input", { type: "text", maxlength: 100, autocomplete: "name", value: U.name });
    var company = el("input", { type: "text", maxlength: 100, autocomplete: "organization", value: p.company || "" });
    var industry = el("input", { type: "text", maxlength: 60, value: p.industry || "" });
    var bio = el("textarea", { maxlength: 500, rows: 4, value: p.bio || "" });
    var city = el("input", { type: "text", maxlength: 100, autocomplete: "address-level2", value: p.city || "" });
    var web = el("input", { type: "url", maxlength: 300, inputmode: "url", placeholder: "https://", value: p.website || "" });
    var cnt = el("span", { class: "count" });
    var tb = tagBox("pf-niches", p.niches, emit);
    // Ajans müşterileri: niş girişiyle aynı bileşen, öneri listesi yok. Worker bugün yalnız sayı (clients) saklıyor;
    // adlar client_names olarak gider, dönmezse sayı etiket adedinden yazılır ve not gösterilir.
    var agency = role === "agency", hasNames = Array.isArray(p.client_names);
    var cb = agency ? tagBox("pf-clientn", p.client_names, emit, { max: 20, opts: null, ph: "clientsPh" }) : null;
    var cLater = el("p", { class: "hint", role: "status", hidden: !(agency && !hasNames && Number(p.clients) > 0), text: t("clientsLater") });
    function cCount(tags) { return tags.length || (hasNames ? 0 : Number(p.clients) || 0); }
    function emit() {
      cnt.textContent = bio.value.length + "/500";
      if (onDraft && inf) return onDraft({ city: city.value.trim(), bio: bio.value.trim(), niches: tb.peek(), listed: listed.checked,
        platforms: rows.map(function (r) { return { platform: r.sel.value, handle: r.h.value.trim(), followers: Number(r.fo.value) || 0 }; }) });
      if (onDraft) onDraft({ name: name.value.trim(), company: company.value.trim(), industry: industry.value.trim(), clients: cb ? cCount(cb.peek()) : 0, city: city.value.trim(), website: web.value.trim(), bio: bio.value.trim(), niches: tb.peek() });
    }
    var listed = el("input", { type: "checkbox", id: "pl-listed", checked: p.listed === true });
    var box = el("div"), addB = el("button", { type: "button", class: "ghost", text: t("addPlat") });
    function row(v) {
      var k = "pr" + (++uid) + "-", r = {
        sel: el("select", { value: v.platform || "" }, [el("option", { value: "", text: "—" })].concat(PLATFORMS.map(function (x) { return el("option", { value: x, text: PL[x] }); }))),
        h: el("input", { type: "text", maxlength: 60, autocomplete: "off", value: v.handle || "" }),
        fo: el("input", { type: "number", min: 0, step: 1, inputmode: "numeric", value: v.followers != null ? v.followers : "" })
      };
      rows.push(r);
      box.appendChild(el("div", { class: "prow" }, [el("div", null, fld(k + "p", t("platform"), r.sel)), el("div", null, fld(k + "h", t("handle"), r.h)), el("div", null, fld(k + "f", t("followersL"), r.fo))]));
      addB.hidden = rows.length >= PLATFORMS.length;
    }
    if (inf) {
      (p.platforms || []).forEach(row);
      if (rows.length < PLATFORMS.length) row({});
      addB.addEventListener("click", function () { row({}); });
    }
    bio.id = "pf-bio";
    var bioF = [el("div", { class: "frow" }, [el("label", { for: "pf-bio", text: t("fBio") }), cnt]), bio];
    var f = el("form", { class: "box f", "data-sk-noform": true, novalidate: true }, [
      el("p", { class: "ro" }, [el("span", null, [t("email") + " ", el("b", { text: U.email })]), el("span", null, [t("accType") + " ", el("b", { text: t("role_" + role) })])]),
      fld("pf-name", t("fName"), name, t(inf ? "fNameHintC" : "fNameHintO")),
      inf ? null : el("div", { class: "grid2" }, [el("div", null, fld("pf-company", t(role === "agency" ? "fAgencyN" : "fCompanyN"), company)), el("div", null, fld("pf-industry", t("fIndustry"), industry))]),
      agency ? [el("label", { for: "pf-clientn", text: t("fClientsT") }), cb.node, el("p", { class: "hint", id: "pf-clientn-h", text: t("clientsHint") }), cLater] : null,
      inf ? bioF : null,
      el("div", { class: "grid2" }, [el("div", null, fld("pf-city", t("fCity"), city)), el("div", null, fld("pf-web", t("fWebsite"), web))]),
      inf ? null : bioF,
      el("label", { for: "pf-niches", text: t("fNichesT") }), tb.node, el("p", { class: "hint", id: "pf-niches-h", text: t("nichesHint") }),
      inf ? el("fieldset", null, [el("legend", { text: t("fPlats") }), el("p", { class: "hint alt12", text: t("platsHint") }), box, addB]) : null,
      inf ? el("label", { class: "check", for: "pl-listed" }, [listed, t("fListed")]) : null,
      inf ? el("p", { class: "hint hint-ara", text: t("fListedHint") }) : null,
      b, m, ok
    ]);
    f.addEventListener("input", emit);
    emit();
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      say(m, ""); say(ok, "");
      var nm = name.value.trim(), w = web.value.trim(), pr = { bio: bio.value.trim(), city: city.value.trim() };
      if (!nm) return say(m, BC.msg("name"));
      w = webNorm(w);
      if (w && !URL_RE.test(w)) return say(m, t("badWeb"));
      pr.website = w;
      if (!inf) { pr.company = company.value.trim(); pr.industry = industry.value.trim(); }
      if (agency) {
        var cn = cb.get();
        pr.client_names = cn;
        pr.clients = cCount(cn);
      }
      // Nişler dizi olarak gider (Worker tags(): text(x,40), tekil, en çok 5)
      var tg = tb.get();
      if (tg.length > 5) return say(m, t("tagsMax"));
      pr.niches = tg;
      if (inf) {
        var seen = {}, bad = false;
        pr.platforms = [];
        rows.forEach(function (r) {
          var id = r.sel.value, fo = r.fo.value.trim();
          if (!id || seen[id]) return;
          seen[id] = 1;
          if (fo && (!/^\d+$/.test(fo) || +fo > 1e9)) bad = true;
          var o = { platform: id, handle: r.h.value.trim() };
          if (fo) o.followers = +fo;
          pr.platforms.push(o);
        });
        if (bad) return say(m, t("badFollowers"));
        pr.listed = listed.checked;
      }
      busy(b, true);
      BC.call("POST", "app/profile", { name: nm, profile: pr }).then(function (d) {
        U = keepAdm(d.user); paintWho(); busy(b, false);
        web.value = (U.profile || {}).website || "";
        if (agency) { hasNames = Array.isArray((U.profile || {}).client_names); cLater.hidden = !(cn.length && !hasNames); }
        say(ok, t("saved")); emit();
        if (onSaved) onSaved();
      }, function (e) { busy(b, false); say(m, BC.msg(e.code)); });
    });
    return f;
  }

  // Kitle dağılımı (form-worker src/oauth.js audience): Instagram takipçi + bu ay etkileşen, YouTube izleyici; değerler yüzde (0–100).
  // Sektör, kıdem, iş fonksiyonu ve şirket büyüklüğünü yalnız LinkedIn şirket sayfası takipçileri verir (organizationalEntityFollowerStatistics);
  // kişisel profilde yalnız takipçi sayısı var. Worker bu alanları yazınca burada kendiliğinden görünür.
  var AUD_P = { instagram: ["followers", "engaged"], youtube: ["viewers"], linkedin: ["followers"] },
    AUD_K = ["age", "gender", "country", "city", "industry", "seniority", "function", "size"], AUD_PRO = ["industry", "seniority", "function", "size"],
    AUD_AGE = ["audYoung", "audAdult", "audMature"];
  function audLabel(k, v) {
    if (k === "gender") return t(v === "F" ? "audF" : v === "M" ? "audM" : "audU");
    if (k === "country") { try { return new Intl.DisplayNames([locale()], { type: "region" }).of(v) || v; } catch (e) { return v; } }
    // LinkedIn staffCountRange: SIZE_2_TO_10 → 2–10, SIZE_10001_OR_MORE → 10001+
    var m = k === "size" && /^SIZE_(\d+)(?:_TO_(\d+)|(_OR_MORE))?$/.exec(v);
    if (m) return m[1] + (m[2] ? "–" + m[2] : m[3] ? "+" : "");
    return v;
  }
  // Yaş dilimlerinden üç grup: Genç (13–24), Yetişkin (25–44), Olgun (45+); dilim etiketi "25-34" ya da "65+"
  function audGroups(sec) {
    var g = [0, 0, 0], any = false;
    audPairs(sec.age).forEach(function (x) { var lo = parseInt(x[0], 10); if (isNaN(lo)) return; any = true; g[lo < 25 ? 0 : lo < 45 ? 1 : 2] += x[1]; });
    return any ? AUD_AGE.map(function (k, i) { return [t(k), Math.min(100, Math.round(g[i] * 10) / 10)]; }) : [];
  }
  function audTop(l) { return audPairs(l).reduce(function (b, x) { return !b || x[1] > b[1] ? x : b; }, null); }
  function audTile(k, v, d) {
    return el("div", { class: "stat" }, [el("div", { class: "k", text: k }), el("div", { class: "v", dir: "auto", text: v }), d ? el("div", { class: "d", text: d }) : null]);
  }
  // Bölüm özeti: cinsiyet eğilimi, en büyük yaş grubu, en büyük ülke ve şehir, LinkedIn'de en büyük sektör/kıdem/fonksiyon/şirket büyüklüğü
  function audSum(sec, p) {
    var tiles = [], g = { F: 0, M: 0, U: 0 };
    audPairs(sec.gender).forEach(function (x) { g[x[0] === "F" || x[0] === "M" ? x[0] : "U"] += x[1]; });
    if (g.F + g.M > 0) {
      var sh = g.F / (g.F + g.M);
      tiles.push(audTile(t("aud_gender"), t(sh > 0.55 ? "audLeanF" : sh < 0.45 ? "audLeanM" : "audLeanEq"),
        [t("audF") + " " + pct(g.F / 100), t("audM") + " " + pct(g.M / 100)].concat(g.U ? [t("audU") + " " + pct(g.U / 100)] : []).join(" · ")));
    }
    var gr = audGroups(sec), big = audTop(sec.age);
    if (gr.length) {
      var gi = audTop(gr);
      tiles.push(audTile(t("audAgeGrp"), gi[0], pct(gi[1] / 100) + (big ? " · " + t("audTopAge", big[0] + " (" + pct(big[1] / 100) + ")") : "")));
    }
    var c = audTop(sec.country), ci = audTop(sec.city), cn = ci && ci[0].split(",")[0];
    if (c) tiles.push(audTile(t(p === "youtube" ? "audCountryViews" : "aud_country"), audLabel("country", c[0]), pct(c[1] / 100) + (ci ? " · " + t("audTopCity", cn + " (" + pct(ci[1] / 100) + ")") : "")));
    else if (ci) tiles.push(audTile(t("aud_city"), cn, pct(ci[1] / 100)));
    AUD_PRO.forEach(function (k) { var x = audTop(sec[k]); if (x) tiles.push(audTile(t("aud_" + k), audLabel(k, x[0]), pct(x[1] / 100))); });
    return tiles.length ? el("div", { class: "auds" }, tiles) : null;
  }
  function audPairs(l) {
    return Array.isArray(l) ? l.filter(function (x) { return Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "number" && x[1] >= 0 && x[1] <= 100; }) : [];
  }
  function audHas(a) {
    var au = a && a.audience && typeof a.audience === "object" ? a.audience : {};
    return (AUD_P[a.platform] || []).some(function (s) { var sec = au[s] || {}; return AUD_K.some(function (k) { return audPairs(sec[k]).length > 0; }); });
  }
  // Kitle grafiklerinin ortak ipucu: işaretin (dilim, sütun, satır) üzerine gelince, dokununca ya da grafik klavyeyle seçiliyken
  // ok tuşlarıyla gezilince açılır. İşaret: { n: öğe, c: renk, v: değer metni, l: etiket }; kb = klavye konumu (işaretin üstü).
  var ATIP = { el: null, on: null, kb: false };
  function audTipHide() {
    if (ATIP.on) ATIP.on.n.classList.remove("on");
    ATIP.on = null;
    if (ATIP.el) ATIP.el.hidden = true;
  }
  function audTipShow(m, x, y) {
    var tip = ATIP.el;
    if (!tip) {
      tip = ATIP.el = el("div", { class: "ctip", role: "tooltip", hidden: true });
      document.body.appendChild(tip);
      window.addEventListener("scroll", function () { if (ATIP.on && ATIP.kb) audTipShow(ATIP.on); else audTipHide(); }, { capture: true, passive: true });
      window.addEventListener("hashchange", audTipHide);
      document.addEventListener("pointerdown", function (e) { if (ATIP.on && !ATIP.on.n.contains(e.target)) audTipHide(); }, true);
    }
    if (ATIP.on !== m) {
      if (ATIP.on) ATIP.on.n.classList.remove("on");
      ATIP.on = m;
      m.n.classList.add("on");
      tip.textContent = "";
      add(tip, [el("i", { "data-renk": m.c }), el("b", { text: m.v }), el("span", { dir: "auto", text: m.l })]);
    }
    tip.hidden = false;
    ATIP.kb = x == null;
    var w = tip.offsetWidth, h = tip.offsetHeight, vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, l, tp;
    if (ATIP.kb) {
      var r = m.n.getBoundingClientRect();
      l = r.left + r.width / 2 - w / 2;
      tp = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;
    } else {
      l = x + 12 + w > vw - 8 ? x - w - 12 : x + 12;
      tp = y + 12 + h > vh - 8 ? y - h - 12 : y + 12;
    }
    tip.style.setProperty("--ctip-x", Math.round(Math.max(8, Math.min(l, vw - w - 8))) + "px");
    tip.style.setProperty("--ctip-y", Math.round(Math.max(8, tp)) + "px");
  }
  // Fare ve dokunuş işaretin kendisinde; klavyede grafik kutusu tek sekme durağıdır, oklar/Home/End işaretler arasında gezer
  function audInteract(box, marks) {
    if (!marks.length) return;
    var cur = -1;
    var go = function (i) { cur = Math.max(0, Math.min(marks.length - 1, i)); audTipShow(marks[cur]); };
    marks.forEach(function (m, i) {
      var show = function (e) { cur = i; audTipShow(m, e.clientX, e.clientY); };
      m.n.addEventListener("pointerenter", show);
      m.n.addEventListener("pointermove", show);
      m.n.addEventListener("pointerdown", show);
      m.n.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch" && ATIP.on === m) audTipHide(); });
    });
    box.addEventListener("focus", function () {
      var kb = true;
      try { kb = box.matches(":focus-visible"); } catch (e) { /* eski tarayıcı: klavye say */ }
      if (kb) go(cur < 0 ? 0 : cur);
    });
    box.addEventListener("blur", audTipHide);
    box.addEventListener("keydown", function (e) {
      var k = e.key, d = k === "ArrowRight" || k === "ArrowDown" ? 1 : k === "ArrowLeft" || k === "ArrowUp" ? -1 : 0;
      if (k === "Escape") audTipHide();
      else if (d) go(cur + d);
      else if (k === "Home") go(0);
      else if (k === "End") go(marks.length - 1);
      else return;
      e.preventDefault();
    });
  }
  // Grafik öğeleri [etiket, yüzde, renk]. Cinsiyet sırası ve rengi sabit (Kadın, Erkek, Belirtilmemiş); yaş grupları tek tonun açıktan koyuya üç adımı
  function audGenderItems(l) {
    var g = { F: 0, M: 0, U: 0 };
    audPairs(l).forEach(function (x) { g[x[0] === "F" || x[0] === "M" ? x[0] : "U"] += x[1]; });
    return [["F", "c1"], ["M", "c2"], ["U", "c0"]].filter(function (x) { return g[x[0]] > 0; }).map(function (x) {
      return [audLabel("gender", x[0]), Math.round(g[x[0]] * 10) / 10, x[1]];
    });
  }
  function audGroupItems(gr) { return gr.map(function (x, i) { return [x[0], x[1], "o" + Math.min(i + 1, 3)]; }); }
  // Parça-bütün: %100 yığılmış yatay çubuk + değerli lejant. Dönüş { c: grafik, m: işaretler, lgd, r: tablo satırları [etiket, yüzde] }
  function audStack(items) {
    var m = [];
    var c = el("div", { class: "stk" }, items.map(function (x) {
      if (!(x[1] > 0)) return null;
      var n = el("i", { "data-yuzde": Math.max(1, Math.min(100, Math.round(x[1]))), "data-renk": x[2] });
      m.push({ n: n, c: x[2], v: pct(x[1] / 100), l: x[0] });
      return n;
    }));
    var lgd = el("ul", { class: "lgd" }, items.map(function (x) {
      return el("li", null, [el("i", { "data-renk": x[2] }), el("span", { text: x[0] }), el("b", { text: pct(x[1] / 100) })]);
    }));
    return { c: c, m: m, lgd: lgd, r: items };
  }
  // Yaş dilimleri: sıralı sütunlar, değer tepede; en büyük dilimin değeri koyu
  function audCols(l) {
    var lo = function (x) { var n = parseInt(x[0], 10); return isNaN(n) ? 1e9 : n; };
    var s = l.slice().sort(function (a, b) { return lo(a) - lo(b); }).map(function (x) { return [x[0].replace("-", "–"), x[1]]; });
    var mx = Math.max.apply(null, s.map(function (x) { return x[1]; })) || 1, m = [], top = false;
    var c = el("div", { class: "acol" }, s.map(function (x) {
      var hi = !top && x[1] === mx;
      if (hi) top = true;
      var n = el("div", null, [el("b", { class: hi ? "top" : null, text: pct(x[1] / 100) }),
        el("i", { "data-yuzde": x[1] > 0 ? Math.max(2, Math.min(100, Math.round(x[1] / mx * 100))) : 0 }), el("span", { text: x[0] })]);
      m.push({ n: n, c: "c1", v: pct(x[1] / 100), l: x[0] });
      return n;
    }));
    return { c: c, m: m, r: s };
  }
  // Sıralama (ülke, şehir, sektör…): yatay çubuklar büyükten küçüğe; ilk 8 gösterilir, kalanı "Diğer"e katlanır, tabloda hepsi var
  function audHBars(k, l) {
    var s = l.slice().sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return [audLabel(k, x[0]), x[1]]; });
    var rest = function (list) { var sum = 0; list.forEach(function (x) { sum += x[1]; }); return Math.round((100 - sum) * 10) / 10; };
    var vis = s.slice(0, 8), o = rest(vis), all = rest(s), m = [];
    if (o >= 0.5) vis.push([t("audOther"), o, true]);
    var mx = Math.max.apply(null, vis.map(function (x) { return x[1]; })) || 1;
    var c = el("ul", { class: AUD_PRO.indexOf(k) >= 0 ? "hb wide" : "hb" }, vis.map(function (x) {
      var n = el("li", { class: x[2] ? "oth" : null }, [el("span", { dir: "auto", title: x[0], text: x[0] }),
        el("span", { class: "hv" }, [el("i", { "data-yuzde": Math.max(0, Math.min(100, Math.round(x[1] / mx * 100))) }), el("b", { text: pct(x[1] / 100) })])]);
      m.push({ n: n, c: x[2] ? "c0" : "c1", v: pct(x[1] / 100), l: x[0] });
      return n;
    }));
    return { c: c, m: m, r: all >= 0.5 ? s.concat([[t("audOther"), all]]) : s };
  }
  // Her grafiğin tablo görünümü ("Tablo olarak gör" ile açılır)
  function audTable(title, rows) {
    return el("table", { class: "atab" }, [el("caption", { class: "vh", text: title }),
      el("thead", null, el("tr", null, [el("th", { scope: "col", text: title }), el("th", { scope: "col", text: t("audColShare") })])),
      el("tbody", null, rows.map(function (x) { return el("tr", null, [el("th", { scope: "row", dir: "auto", text: x[0] }), el("td", { text: pct(x[1] / 100) })]); }))]);
  }
  // mode: yok = Profil'deki hesap kartı; "brand" = markanın influencer sayfası (başlığı crAudience yazar, influencer'a yönelik
  // açıklamalar yok); "page" = Kitle sayfası (başlık ve sektör notu sayfada bir kez); "post" = tek video (gönderi sayfası)
  function audBox(a, mode) {
    var brand = mode === "brand", post = mode === "post";
    var secs = AUD_P[a.platform], au = a.audience && typeof a.audience === "object" ? a.audience : {}, kids = [], demo = false;
    if (!secs) return brand ? null : el("p", { class: "meta aud", text: t("audNone") });
    // k: alan; null = yaş grupları. Cinsiyet ve yaş grubu yığılmış çubuk, yaş dilimi sütun, gerisi sıralı yatay çubuk
    var bars = function (k, title, l) {
      var it = k === "age" || k && k !== "gender" ? null : k ? audGenderItems(l) : audGroupItems(l), sm = 0;
      // Tek videoda YouTube yüzdelerin bir kısmını paylaşmayabilir: kalan, taralı ve etiketli bir parça olarak gösterilir
      if (it && post) {
        it.forEach(function (x) { sm += x[1]; });
        if (sm < 99.5) it = it.concat([[t("audUnshared"), Math.round((100 - sm) * 10) / 10, "tarali"]]);
      }
      var g = it ? audStack(it) : k === "age" ? audCols(l) : audHBars(k, l);
      var box = el("div", { class: "achart", tabindex: 0, role: "img", "aria-label": title + ": " + g.r.map(function (x) { return x[0] + " " + pct(x[1] / 100); }).join(", ") }, [g.c, g.lgd || null]);
      audInteract(box, g.m);
      return el("div", { class: "ach" }, [el("div", { class: "k", text: title }), box, audTable(title, g.r)]);
    };
    secs.forEach(function (s) {
      var sec = au[s] && typeof au[s] === "object" ? au[s] : {}, blocks = [];
      AUD_K.forEach(function (k) {
        var l = audPairs(sec[k]);
        if (!l.length) return;
        if (k === "age" || k === "gender") demo = true;
        blocks.push(bars(k, t(a.platform === "youtube" && k === "country" ? "audCountryViews" : "aud_" + k), l));
        if (k === "age") { var gr = audGroups(sec); if (gr.length) blocks.push(bars(null, t("audAgeGrp"), gr)); }
      });
      if (blocks.length) kids.push(el("h4", { text: t(post ? "audPostViewers" : "aud_" + s + (s === "viewers" && au.range === "all" ? "_all" : "")) }), audSum(sec, a.platform), el("div", { class: "audg" }, blocks));
    });
    // YouTube kitlesi alınamayınca Worker nedenini yazar (form-worker src/oauth.js): no_scope (izin yok), few (eşik altı), api_off, error.
    // few ile gelen views kanalın toplam izlenmesi: 0 ise Analytics henüz izlenme görmüyor (few0), sayıysa gizlilik eşiği.
    var why = a.platform === "youtube" && typeof au.reason === "string" ? (au.reason === "few" && au.views === 0 ? "few0" : au.reason === "no_scope" || au.reason === "few" || au.reason === "api_off" ? au.reason : "error") : "";
    if (!kids.length) return el("p", { class: "meta aud", text: t(brand ? "audNoneYet" : post ? "pAudYtNone" : why ? "audR_" + why : a.platform === "linkedin" ? "audLiNone" : a.platform === "youtube" ? "audYtWait" : "audIgMin") });
    // Tablo düğmesi grafiklerin hemen altında, notlar en sonda kalır
    var box, tb = el("button", { type: "button", class: "btn sm sec", text: t("audShowTable"), onclick: function () {
      var on = box.classList.toggle("tbl");
      tb.textContent = t(on ? "audShowChart" : "audShowTable");
      audTipHide();
    } });
    box = el("div", { class: "aud" }, [mode ? null : el("h3", { text: t("audTitle") }), kids, el("div", { class: "row-b" }, tb),
      demo && a.platform === "youtube" ? el("p", { class: "meta", text: t("audYtNote") }) : null,
      mode || a.platform === "linkedin" ? null : el("p", { class: "meta", text: t("audProNote") })]);
    return box;
  }
  // Marka görünümü: gerçek ölçümlü Instagram/YouTube hesaplarının kitlesi; hiçbiri yoksa bölüm yok
  function crAudience(m) {
    var acc = m && m.metrics && m.metrics.mode === "live" && Array.isArray(m.metrics.accounts) ? m.metrics.accounts : [];
    acc = acc.filter(function (a) { return a && AUD_P[a.platform] && a.source !== "none" && a.source !== "sample"; });
    if (!acc.length) return null;
    return el("div", { class: "aud" }, [el("h3", { text: t("audTitle") })].concat(acc.map(function (a) {
      return el("div", { class: "audacc" }, [el("div", { class: "pmeta" }, el("b", { text: PL[a.platform] + (a.handle ? " · " + a.handle : "") })), audBox(a, "brand")]);
    }), acc.some(function (a) { return a.platform !== "linkedin" && audHas(a); }) ? el("p", { class: "meta", text: t("audProNote") }) : null));
  }

  // Sosyal hesaplar (3 rol): resmî API'li platformlar OAuth ile bağlanır. Bağlanabilir platformlar Worker'ın `connectable` listesinden (yoksa: IG/TikTok/YouTube/LinkedIn).
  // Ölçüm kapalıysa (200 disabled:true ya da 409 "disabled") örnek kip: düğmeler kapalı. Marka/ajans + PR4 (403 forbidden) ya da PR5 alanları yok: tek bilgi satırı, hata yazılmaz.
  var OAUTH = ["instagram", "tiktok", "youtube", "linkedin"], LI_REVOKE = "https://www.linkedin.com/mypreferences/d/data-sharing-for-permitted-services", SOC_GO = false; // lint-izin: yalnız kullanıcıya gösterilen LinkedIn ayar bağlantısı; istek atılmaz
  function socMsg(e) {
    return BC.msg(e.status === 410 ? "ticket" : e.code, { disabled: t("socOff"), taken: t("socTaken"), ticket: t("socTicket"), expired: t("socTicket"), forbidden: t("socForbidden"), provider: t("socProvider"), ticket_owner: t("socOwner"), not_configured: t("socNotConf"), no_api: t("noData") });
  }
  // Sağlayıcıdan dönüş: bilet tek sefer /finish'e gider; her socials() örneği aynı sonucu ({ok, text}) bekler
  function retOutcome() {
    if (!RET_P && RET) {
      var r = RET;
      RET = null;
      RET_P = r.denied ? Promise.resolve({ ok: false, text: t("socDenied") })
        : !r.ticket ? Promise.resolve({ ok: false, text: t("socTicket") })
        : BC.call("POST", "app/connect/finish", { ticket: r.ticket }).then(function (d) {
          var p = d && d.connection && d.connection.platform;
          return { ok: true, text: t("socDone", PL[p] || p || "") };
        }, function (e) { return { ok: false, text: socMsg(e) }; });
    }
    return RET_P;
  }
  function socRank(p) { var i = OAUTH.indexOf(p); if (i >= 0) return i; i = PLATFORMS.indexOf(p); return OAUTH.length + (i < 0 ? PLATFORMS.length : i); }
  // go: Ayarlar'dan gelindi (profile() SOC_GO'yu okuyup hemen temizler)
  function socials(go) {
    var box = el("section", { class: "card soc", "aria-labelledby": "soc-h" }), m = note(), ok = okNote(), my = 0, own = U.role !== "influencer", can = OAUTH, rp = retOutcome();
    // quiet: "yakında" durumunda "bağla" çağrısı yapan giriş cümlesi gösterilmez
    function paint(kids, quiet) {
      box.replaceChildren(el("div", { class: "ch" }, el("h2", { id: "soc-h", text: t("socTitle") })),
        el("div", { class: "cb" }, [quiet ? null : el("p", { class: "muted", text: t(own ? "socLeadOwn" : "socLead") }), m, ok, kids]));
    }
    function mets(a, sample) {
      return el("div", { class: a.totals ? "mets m6" : "mets m4" }, metList(a).map(function (k) {
        // posts_sampled 0: hesap bağlı ama hiç paylaşımı yok, ortalama yerine bunu söyle
        var v = k[1], has = typeof v === "number", none = !has && k[0] !== "socFol" && noPosts(a);
        return el("div", { class: "stat" }, [el("div", { class: "k", text: t(k[0]) }), el("div", { class: has ? "v" : "v na", text: has ? num(v) : t(none ? "socNoPosts" : "noData") }), sample ? el("span", { class: "vh", text: t("socSample") }) : null]);
      }));
    }
    // `configured` yoksa (PR4) not_configured/no_api dışındakiler yapılandırılmış sayılır
    function conf(c) { return c.configured != null ? c.configured !== false : c.status !== "not_configured" && c.status !== "no_api"; }
    function canOn(c) { return can.indexOf(c.platform) >= 0 && conf(c); }
    function lc(code) { return t({ no_data: "noData", not_configured: "socNotConf", no_api: "socNoApi" }[code] || "noData"); }
    function sub(s, warn) { return s ? el("span", { class: warn ? "warn" : null, dir: "auto", text: s }) : null; }
    // satır: solda genel simge, ortada ad + soluk alt metin, sağda rozet ve düğmeler
    function row(p, tone, info, badge, acts, extra) {
      return el("div", { class: "srow" }, [el("span", { class: "ic " + tone, "aria-hidden": "true" }, ic("link")),
        el("div", { class: "tx" }, [el("b", { text: p === "linkedin" ? t("socLiName") : PL[p] }), info]),
        el("div", { class: "sa" }, [badge ? el("span", { class: "badge " + badge[0], text: badge[1] }) : null].concat(acts || [])), extra || null]);
    }
    // Marka/ajans hesabında bağlantı uç noktası yoksa ölü düğme göstermeyiz: tek bilgi satırı
    function soon() {
      return [el("p", { class: "muted", text: t("socSoonOwn") })];
    }
    function connect(p, b) {
      say(m, ""); say(ok, ""); busy(b, true);
      BC.call("POST", "app/connect", { platform: p }).then(function (d) {
        if (d && /^https:\/\//.test(d.url || "")) location.assign(d.url);
        else { busy(b, false); say(m, BC.msg("err")); }
      }, function (e) { busy(b, false); if (e.code === "disabled") load(); say(m, socMsg(e)); });
    }
    function cut(p, b) {
      onay({ baslik: t("socSure", PL[p]), metin: t("socSureD"), tamam: t("socCut"), iptal: t("cancel"), tehlike: true }).then(function (evet) { if (evet) cutGo(p, b); });
    }
    function cutGo(p, b) {
      say(m, ""); say(ok, ""); busy(b, true);
      BC.call("POST", "app/disconnect", { platform: p }).then(function () {
        say(ok, t("socCutOk", PL[p]));
        // LinkedIn tarafındaki izin ayrıca oradan kaldırılır
        if (p === "linkedin") add(ok, [" " + t("socLiRevoke") + " ", el("a", { class: "lk44", href: LI_REVOKE, target: "_blank", rel: "noopener", text: t("socLiGo") })]);
        load(true);
      }, function (e) { busy(b, false); say(m, socMsg(e)); });
    }
    function btn(cls, label, p, fn, off) {
      var b = el("button", { type: "button", class: cls, text: label, "aria-label": label + ": " + PL[p], disabled: !!off });
      if (!off) b.addEventListener("click", function () { fn(p, b); });
      return b;
    }
    // real: ölçüm kapalıyken de dönen bağlı/hatalı satırlar. Bunlar gerçek hesaptır; örnek sayı gösterilmez.
    // Marka/ajansta örnek influencer sayıları gösterilmez.
    function sample(md, real) {
      var acc = ((md && md.accounts) || []).filter(function (a) { return a.source === "sample" && PL[a.platform]; });
      var card = own ? null : el("div", { class: "sample" }, [
        el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("socSample") }), " ", t("socSampleNote")]),
        acc.length ? acc.map(function (a) { return [el("h3", null, [PL[a.platform] + (a.handle ? " · " + a.handle : ""), el("span", { class: "badge b-sample", text: t("socSample") })]), mets(a, true)]; })
          : el("p", { class: "meta", text: t("socSampleNone") })
      ]);
      var on = {};
      (real || []).forEach(function (c) { if (PL[c.platform] && (c.status === "connected" || c.status === "error")) on[c.platform] = c; });
      // satırlar: Worker'ın döndürdüğü bağlı/hatalı satırlar + rolün connectable listesi
      var ps = Object.keys(on).concat(can.filter(function (p) { return PL[p] && !on[p]; }));
      // kanonik sıra: instagram, tiktok, youtube, linkedin, sonra diğerleri (PLATFORMS sırasıyla)
      ps.sort(function (a, b) { return socRank(a) - socRank(b); });
      return [card].concat(ps.map(function (p) {
        if (on[p]) return linked(on[p], null, true);
        return row(p, "slate", sub(p === "linkedin" ? t("socLiNote") + " · " + t("socOffRow") : t("socOffRow")), ["b-slate", t("socAvail")], [btn("btn sm sec", t("socConnect"), p, null, true)]);
      }));
    }
    // off: ölçüm kapalı kip. Bağla 409 döner; hatalı satır yeniden bağlamaya çağırmaz, "Kes" her zaman açık kalır.
    function linked(c, a, off) {
      var p = c.platform, h = c.handle || null, x = btn("ghost", t("socCut"), p, cut);
      if (c.status === "error") {
        if (off) return row(p, "danger", sub(h ? h + " · " + t("socErrOff") : t("socErrOff")), ["b-danger", t("socErrS")], [x]);
        if (!canOn(c)) return row(p, "slate", sub(h), ["b-slate", t("socNotConfS")], [x]);
        return row(p, "danger", sub(h ? h + " · " + t("socErr") : t("socErr"), true), ["b-danger", t("socErrS")], [btn("btn sm", t("socReconnect"), p, connect), x]);
      }
      // PR5: LinkedIn bağlı ama ölçüm onayı yok (label_code no_data): sayı yok, "veri yok" rozeti
      if (c.label_code === "no_data") return row(p, "ok", sub((h ? t("socOnAs", h) : t("socOn")) + " · " + t("socAwait")), ["b-slate", t("noData")], [x]);
      // YouTube kitle izni (yt-analytics.readonly) sonradan eklendi; eski bağ kitle verisi alamaz. Aynı kanalı yeniden
      // bağlamak ölçümleri silmez (form-worker oauth.js finishOAuth), "Kes" siler; bu yüzden ayrı düğme. Worker nedeni yazdıysa
      // (audience.reason) düğme yalnız izin eksikken (no_scope) çıkar: eşik altı (few) ya da API hatasında yeniden bağlamak işe yaramaz.
      var re = !off && p === "youtube" && a && canOn(c) && !audHas(a) && (!a.audience || !a.audience.reason || a.audience.reason === "no_scope")
        ? btn("ghost", t("socReconnect"), p, connect) : null;
      var org = p === "linkedin" && a ? liOrgs(a) : null;
      if (!re && !off && org && org.re && canOn(c)) re = btn("ghost", t("socReconnect"), p, connect);
      return row(p, "ok", sub(h), ["b-ok", t("socOn")], [re, x], a ? [org && org.el, mets(a, false), audBox(a)] : null);
    }
    // LinkedIn şirket sayfaları (form-worker oauth.js audience.orgs): ad · takipçi · aktarılan gönderi. orgs_err 401/403 = eski bağda
    // sayfa izni yok, yeniden bağlamak gerekir; başka hata geçicidir. Yönetilen sayfa yoksa (orgs: []) satır çıkmaz.
    function liOrgs(a) {
      var au = a.audience && typeof a.audience === "object" ? a.audience : {};
      if (typeof au.orgs_err === "string") {
        var perm = /^40[13]:/.test(au.orgs_err);
        return { re: perm, el: el("p", { class: "meta", dir: "auto", text: t(perm ? "socLiOrgErr" : "socLiOrgFail") }) };
      }
      var l = Array.isArray(au.orgs) ? au.orgs.filter(function (o) { return o && typeof o === "object"; }) : [];
      if (!l.length) return null;
      return { el: el("div", { class: "meta" }, l.map(function (o) {
        var s = [typeof o.name === "string" && o.name ? o.name : t("socLiOrgPage")];
        if (typeof o.followers === "number") s.push(t("socLiOrgFol", num(o.followers)));
        if (typeof o.posts === "number") s.push(t("socLiOrgPosts", num(o.posts)));
        return el("div", { dir: "auto", text: s.join(" · ") });
      })) };
    }
    function live(list, md) {
      var by = {};
      // gerçek satıra yalnız gerçek ölçüm: "sample" ve "none" kaynaklı sayılar asla bağlı hesabın altında görünmez
      ((md && md.accounts) || []).forEach(function (a) { if (a.source !== "none" && a.source !== "sample") by[a.platform] = a; });
      // satırlar Worker'ın verdiği sırayla
      return list.filter(function (c) { return c && PL[c.platform]; }).map(function (c) {
        var p = c.platform, st = c.status, av = st === "available" || st === "not_connected";
        if (st === "connected" || st === "error") return linked(c, by[p], false);
        if (av && canOn(c)) return row(p, "slate", p === "linkedin" ? sub(t("socLiNote")) : null, ["b-slate", t("socAvail")], [btn("btn sm sec", t("socConnect"), p, connect)]);
        if (av || st === "not_configured") return row(p, "slate", null, ["b-slate", av && conf(c) ? t("socAvail") : t("socNotConfS")], null);
        if (st === "no_api") return row(p, "slate", null, ["b-slate", lc(c.label_code || "no_api")], null);
        return row(p, "slate", sub(lc(c.label_code)), null, null);
      });
    }
    // focus: bağlantı kesilince tıklanan düğme kalkar; odak bölüm başlığına alınır
    function load(focus) {
      var me = ++my;
      paint(skSoc());
      var soft =function (pr) { return pr.then(null, function (e) { return { err: e }; }); };
      return Promise.all([soft(BC.call("GET", "app/connections")), soft(BC.call("GET", "app/metrics"))]).then(function (r) {
        if (me !== my) return;
        var c = r[0], md = r[1].err ? null : r[1].metrics;
        if (!c.err && Array.isArray(c.connectable)) can = c.connectable;
        // marka/ajans: PR4 Worker 403 verir ya da PR5 alanları yoksa kart "yakında" kalır, hata yazılmaz
        if ((c.err && c.err.code === "forbidden") || (own && !c.err && !Array.isArray(c.connectable))) paint(soon(), true);
        // #198 sonrası ölçüm kapalıyken 200 {disabled:true, connections:[bağlı/hatalı]} döner; eski 409 da aynı kipe düşer
        else if (c.err && c.err.code === "disabled") paint(sample(md, []));
        else if (!c.err && c.disabled) paint(sample(md, c.connections || []));
        else if (c.err) { if (c.err.code !== "auth") paint(failLine(c.err, function () { load(); })); }
        else paint(live(c.connections || [], md));
        if (focus) { var h = box.querySelector("h2"); h.tabIndex = -1; h.focus(); }
      });
    }
    // Dönüş sonucu ve Ayarlar'dan gelen bağlantı: odak/kaydırma paylaşılan duruma bağlı, sonuç yalnız bir kez gösterilir
    paint(skSoc());
    (rp ||Promise.resolve(null)).then(function (o) {
      if (o && !o.shown) say(o.ok ? ok : m, o.text);
      return load().then(function () { return o; });
    }).then(function (o) {
      if (!box.isConnected || !((o && !o.shown) || go)) return;
      if (o) o.shown = true;
      box.scrollIntoView({ block: "start" });
      var h = box.querySelector("h2"); h.tabIndex = -1; h.focus();
    });
    return box;
  }

  // İlk giriş adımı: hiç hesap bağlı değilse kısa karşılama penceresi (bu cihazda kullanıcı başına bir kez).
  // Yalnız bağlama gerçekten açıkken gösterilir; ölçüm kapalı, "yakında" kipi, hata ya da sağlayıcıdan dönüşte açılmaz ve bayrak yazılmaz.
  // "Şimdilik geç", Esc, arka plan, Profil bağlantısı ya da "Bağla" bayrağı yazar; hesap zaten bağlıysa da yazılır.
  function onbKey() { return "bc-onb-" + U.id; }
  function onbSeen() { try { return !!localStorage.getItem(onbKey()); } catch (e) { return true; } }
  function onbMark() { try { localStorage.setItem(onbKey(), "1"); } catch (e) {} }
  function onboard() {
    if (RET || RET_P || onbSeen()) return;
    BC.call("GET", "app/connections").then(function (c) {
      if (!c || c.disabled || !Array.isArray(c.connectable) || onbSeen() || document.querySelector("dialog[open]")) return;
      var cs = c.connections || [], by = {};
      if (cs.some(function (x) { return x.status === "connected" || x.status === "error"; })) { onbMark(); return; }
      cs.forEach(function (x) { by[x.platform] = x; });
      var ps = c.connectable.filter(function (p) {
        var x = by[p];
        return !!PL[p] && !(x && (x.configured === false || x.status === "not_configured" || x.status === "no_api"));
      });
      if (!ps.length) return;
      var m = note(), d = el("dialog", { class: "onb", "aria-labelledby": "onb-t", "aria-describedby": "onb-l" });
      var skip = el("button", { type: "button", class: "btn sec", text: t("onbSkip") });
      function close() { onbMark(); if (d.open) d.close(); }
      function go(p, b) {
        say(m, ""); busy(b, true); onbMark();
        BC.call("POST", "app/connect", { platform: p }).then(function (r) {
          if (r && /^https:\/\//.test(r.url || "")) location.assign(r.url);
          else { busy(b, false); say(m, BC.msg("err")); }
        }, function (e) { busy(b, false); say(m, socMsg(e)); });
      }
      skip.addEventListener("click", close);
      d.addEventListener("cancel", onbMark);
      d.addEventListener("close", function () { d.remove(); });
      d.addEventListener("click", function (e) { if (e.target === d) close(); });
      window.addEventListener("hashchange", function () { if (d.open) close(); });
      d.appendChild(el("div", { class: "ow" }, [
        el("h2", { id: "onb-t", text: t("onbTitle") }),
        el("p", { id: "onb-l", class: "muted", text: t(isOwner() ? "onbLeadOwn" : "onbLead") }),
        m,
        el("div", null, ps.map(function (p) {
          var b = el("button", { type: "button", class: "btn sm sec", text: t("socConnect"), "aria-label": t("socConnect") + ": " + PL[p], "data-p": p });
          b.addEventListener("click", function () { go(p, b); });
          return el("div", { class: "srow" }, [el("span", { class: "ic slate", "aria-hidden": "true" }, ic("link")),
            el("div", { class: "tx" }, [el("b", { text: p === "linkedin" ? t("socLiName") : PL[p] }),
              // LinkedIn: kişisel profil bağlanır; elle/CSV ipucu yalnız influencer'da (marka/ajansta elle gönderi yolu yok)
              p === "linkedin" ? el("span", { dir: "auto", text: t("socLiNote") + (isOwner() ? "" : " " + t("pLiNote")) }) : null]), el("div", { class: "sa" }, b)]);
        })),
        el("p", { class: "hint", text: t("onbHint") }),
        el("div", { class: "of" }, [el("a", { class: "btn sec", href: "#profile", text: t("setSocGo"), onclick: function () {
          // Zaten #profile'daysa hashchange olmaz: pencere kapanır, sayfa sosyal hesaplara kaydırılarak yeniden çizilir
          SOC_GO = true;
          if (location.hash === "#profile") { close(); render(); }
        } }), skip])
      ]));
      document.body.appendChild(d);
      d.showModal();
    }, function () {});
  }

  // Gönderiler (influencer): elle giriş ve CSV, şimdilik bu cihazda (localStorage). Gönderi yoksa "örnek" etiketli örnek veri.
  // Gerçek API bağlayıcıları yalnız arayüz: METRICS_ENABLED kapalıyken app/connections "disabled" döner ve elle yol kullanılır.
  var PTYPES = ["photo", "video", "reel", "carousel", "story"], PPAGE = 12, PMETS = ["likes", "comments", "views", "reach"];
  var PMK = { likes: "mLikes", comments: "mComments", views: "mViews", reach: "mReach" };
  var PF = { view: "", range: "all", type: "", platform: "", page: 1, flash: "" };
  // Bağlayıcı katmanı: platform başına kaynak ve fetch; bayrak açılıp worker uç noktası gelene kadar fetch yok (null)
  var CONNECTORS = {
    instagram: { api: "Instagram Graph API · /me/media", fetch: null },
    tiktok: { api: "TikTok Display API · /v2/video/list", fetch: null },
    youtube: { api: "YouTube Data API · /channels → /playlistItems", fetch: null }
  };
  function pKey() { return "bc-posts-" + U.id; }
  function pValid(p) { return !!p && typeof p.id === "string" && /^[a-z0-9]{1,24}$/.test(p.id) && Array.isArray(p.snaps) && p.snaps.length > 0; }
  function pLoad() {
    try { var a = JSON.parse(localStorage.getItem(pKey()) || "[]"); return Array.isArray(a) ? a.filter(pValid) : []; } catch (e) { return []; }
  }
  function pStore(list) { try { localStorage.setItem(pKey(), JSON.stringify(list)); return true; } catch (e) { return false; } }
  // Sunucu kaydı (app/posts): GET başarılıysa gönderiler sunucudan okunur ve yazılır; 404/kapalı/ağ hatasında bu cihaz (localStorage).
  // Marka tarafındaki içerik üreticisi kayıtları (creator_id) her zaman bu cihazda kalır.
  var PS = { srv: false, list: [] }, PCHUNK = 50;
  function pSrvPost(p) {
    var snaps = (p && Array.isArray(p.snaps) ? p.snaps : []).filter(function (s) { return s && /^\d{4}-\d{2}-\d{2}$/.test(s.at || ""); }).map(function (s) {
      var o = { at: s.at };
      PMETS.forEach(function (m) { o[m] = Number.isInteger(s[m]) && s[m] >= 0 ? s[m] : null; });
      return o;
    }).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
    var url = p && typeof p.url === "string" ? p.url : "", pl = platformOf(url) || (p && PL[p.platform] ? p.platform : "");
    return { id: p && p.id != null && /^[a-z0-9]{1,24}$/.test(String(p.id)) ? String(p.id) : "", url: url, platform: pl,
      type: p && PTYPES.indexOf(p.type) >= 0 ? p.type : "photo", date: p && okDay(p.date) ? p.date : (snaps[0] || {}).at || "",
      caption: p && typeof p.caption === "string" ? (pl === "linkedin" ? liText(p.caption) : p.caption).slice(0, 2200) : "", thumb: p && okThumb(p.thumb) ? p.thumb : "", snaps: snaps,
      // Gönderinin kitlesi (form-worker posts.audience, şimdilik yalnız YouTube videoları); yoksa null
      audience: p && p.audience && typeof p.audience === "object" && !Array.isArray(p.audience) ? p.audience : null,
      // Bağlı hesaptan senkronlanan gönderi: elle düzeltme yalnız yönetici ya da edit_metrics izniyle
      synced: !!(p && p.synced === true) };
  }
  // app/profile yanıtı admin/perms taşımaz: oturumdaki değerler korunur (yetki değişikliği auth/me ile gelir)
  function keepAdm(u) {
    if (u && U && u.admin === undefined && u.perms === undefined) { if (U.admin === true) u.admin = true; if (Array.isArray(U.perms)) u.perms = U.perms; }
    return u;
  }
  function canFix() { return !!U && (U.admin === true || (Array.isArray(U.perms) && U.perms.indexOf("edit_metrics") >= 0)); }
  function pSync() {
    return BC.call("GET", "app/posts").then(function (d) {
      PS.srv = !!(d && Array.isArray(d.posts));
      PS.list = (PS.srv ? d.posts : []).map(pSrvPost).filter(function (p) { return p.id && p.platform && p.snaps.length; });
      // Bu oturumda gönderi sayfasından alınan kitle, liste daha eski kayıtla gelirse korunur
      PS.list.forEach(function (p) { if (PA.got[p.id] && !paFresh(p)) p.audience = PA.got[p.id]; });
    }, function (e) { if (e && e.code === "auth") throw e; PS.srv = false; PS.list = []; });
  }
  function pErr(e) {
    var c = e && e.code;
    return c === "no_perm" ? t("pNoPerm") : c === "url" ? t("pBadUrl") : c === "date" || c === "at" ? t("pBadDate") : c === "thumb" ? t("pThumbHint")
      : c === "metrics" || PMETS.indexOf(c) >= 0 ? t("pBadNum") : c === "posts_full" || (e && e.status === 409) ? t("pFull") : BC.msg(c);
  }
  // CSV/aktarım: en çok 50 satırlık parçalar sırayla; atlanan satırlar çağıranın satır numarasına çevrilir
  function pImport(rows, lines) {
    var sum = { added: 0, updated: 0, bad: [], perm: 0 }, i = 0;
    function next() {
      if (i >= rows.length) return Promise.resolve(sum);
      var base = i, part = rows.slice(i, i + PCHUNK);
      i += PCHUNK;
      return BC.call("POST", "app/posts/import", { rows: part }).then(function (d) {
        sum.added += d.added || 0; sum.updated += d.updated || 0;
        // error "perm": bağlı hesaptan gelen gönderi, izin yok; hatalı satırlardan ayrı sayılır
        (d.skipped || []).forEach(function (s) { if (s && s.error === "perm") sum.perm++; else sum.bad.push(lines ? lines[base + s.i] : base + s.i + 1); });
        return next();
      }, function (e) { if (e) e.sum = sum; throw e; });
    }
    return next();
  }
  function pApiRow(o) { var r = { url: o.url, date: o.date, type: o.type, caption: o.caption || "", thumb: o.thumb || "" }; PMETS.forEach(function (m) { r[m] = o[m]; }); if (o.at) r.at = o.at; return r; }
  // Bu cihazdaki eski gönderiler: tek seferlik "sunucuya aktar" (bayrak bc-posts-moved-<id>)
  function pMoveKey() { return "bc-posts-moved-" + U.id; }
  function pLocalOwn() { return pLoad().filter(function (p) { return !p.creator_id && p.url && platformOf(p.url); }); }
  function pMoveDue() { try { if (localStorage.getItem(pMoveKey())) return false; } catch (e) { return false; } return PS.srv && pLocalOwn().length > 0; }
  function pMoveCard() {
    var own = pLocalOwn(), msg = note(), btn = el("button", { type: "button", class: "btn", text: t("pMove") });
    btn.addEventListener("click", function () {
      var rows = [];
      own.forEach(function (p) { p.snaps.forEach(function (s) { var o = { url: p.url, date: p.date, type: p.type, caption: p.caption, thumb: p.thumb, at: s.at }; PMETS.forEach(function (m) { o[m] = s[m]; }); rows.push(pApiRow(o)); }); });
      say(msg, ""); busy(btn, true);
      pImport(rows).then(function () {
        try { localStorage.setItem(pMoveKey(), "1"); } catch (e) { /* özel pencere */ }
        pAfter(t("pMoved", num(own.length)));
      }, function (e) { busy(btn, false); say(msg, pErr(e)); });
    });
    return el("div", { class: "box", role: "note" }, [el("p", { class: "meta", text: t("pMoveHint", num(own.length)) }), msg, btn]);
  }
  function pPrefView() { try { return localStorage.getItem("bc-posts-view") === "list" ? "list" : "grid"; } catch (e) { return "grid"; } }
  function platformOf(u) {
    var h;
    try { var x = new URL(u); if (x.protocol !== "https:") return ""; h = x.hostname.toLocaleLowerCase("en-US").replace(/^(www|m|vm)\./, ""); } catch (e) { return ""; }
    return /(^|\.)instagram\.com$/.test(h) ? "instagram" : /(^|\.)tiktok\.com$/.test(h) ? "tiktok" : /(^|\.)(youtube\.com|youtu\.be)$/.test(h) ? "youtube"
      : /(^|\.)linkedin\.com$/.test(h) ? "linkedin" : /(^|\.)(x\.com|twitter\.com)$/.test(h) ? "x" : "";
  }
  function isoDay(d) { return d.toISOString().slice(0, 10); }
  function okDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s + "T00:00:00Z")) && s <= isoDay(new Date(Date.now() + 864e5)); }
  function lastSnap(p) { return p.snaps[p.snaps.length - 1]; }
  // LinkedIn gönderi metnindeki işaretler düz metne: @[Ad](urn:li:person:…) → Ad, {hashtag|\#|etiket} → #etiket, \( gibi kaçışlar → (
  function liText(x) {
    return String(x || "").replace(/@\[([^\]]*)\]\(urn:li:[a-zA-Z]+:[^)]*\)/g, "$1")
      .replace(/\{hashtag\|\\?#\|([^}]*)\}/g, "#$1")
      .replace(/\\([|{}@\[\]()<>#\\*_~.!-])/g, "$1");
  }
  // Etkileşim oranı = (beğeni + yorum) / erişim (yoksa gösterim). Beğeni+yorum tabandan büyükse taban eksik ölçülmüş demektir
  // (ör. LinkedIn eski gönderilerde erişimi çok düşük döndürüyor) → oran gösterilmez, %100'ü aşan oran çıkmaz.
  function erParts(s) { if (!s || (s.likes == null && s.comments == null)) return null; var b = s.reach > 0 ? s.reach : s.views > 0 ? s.views : 0, e = (s.likes || 0) + (s.comments || 0); return b && e <= b ? { e: e, b: b } : null; }
  function erOf(s) { var x = erParts(s); return x ? x.e / x.b : null; }
  function pct(x) { return x == null ? "—" : new Intl.NumberFormat(locale(), { style: "percent", maximumFractionDigits: 1 }).format(x); }
  function short(n) { return n == null ? "—" : new Intl.NumberFormat(locale(), { notation: "compact", maximumFractionDigits: 1 }).format(n); }
  function newId() { return (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).slice(0, 24); }
  function okThumb(s) { return /^https:\/\/[^\s"'<>]{4,2000}$/.test(s || ""); }
  // Sayı alanı: boş = ölçülmedi (null), yoksa 0+ tam sayı; geçersizse undefined
  function pInt(v) { v = String(v == null ? "" : v).trim().replace(/[.,\s](?=\d{3}(\D|$))/g, ""); return v === "" ? null : /^\d{1,12}$/.test(v) ? +v : undefined; }
  // Örnek veri: kullanıcıya göre sabit tohumlu (FNV-1a + mulberry32), her açılışta aynı
  function rng(seed) {
    var h = 2166136261;
    for (var i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    return function () { h = h + 0x6D2B79F5 | 0; var x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
  }
  function samplePosts() {
    var r = rng("posts:" + U.id), out = [], plats = ["instagram", "instagram", "tiktok", "youtube"], grow = [0.35, 0.6, 0.8, 0.93, 1], gap = [0, 1, 3, 7, 14];
    var caps = L === "tr" ? ["Haftanın en sevdiğim üç ürünü", "Sabah rutinim, baştan sona", "Yeni sezon kombin önerileri", "Kampanya için kamera arkası", "Sorularınızı yanıtladım", "Beş dakikada pratik tarif", "Bu ayın favorileri"]
      : ["My three favourite products this week", "My morning routine, start to finish", "New season outfit ideas", "Behind the scenes of the campaign", "Answering your questions", "A quick five-minute recipe", "This month's favourites"];
    for (var i = 0; i < 14; i++) {
      var pl = plats[Math.floor(r() * plats.length)], type = pl === "instagram" ? ["photo", "reel", "carousel", "story"][Math.floor(r() * 4)] : pl === "tiktok" ? "video" : r() < 0.5 ? "video" : "reel";
      var at = Date.now() - (1 + i * 6 + Math.floor(r() * 4)) * 864e5, reach = Math.round(3000 + r() * 45000), video = type !== "photo" && type !== "carousel";
      var fin = { likes: Math.round(reach * (0.03 + r() * 0.06)), comments: Math.round(reach * (0.002 + r() * 0.01)), views: video ? Math.round(reach * (1.1 + r() * 0.8)) : null, reach: reach };
      var snaps = gap.filter(function (g) { return at + g * 864e5 <= Date.now(); }).map(function (g, k, all) {
        var f = all.length === gap.length ? grow[k] : grow[k] * (0.8 + 0.2 * k / all.length), s = { at: isoDay(new Date(at + g * 864e5)) };
        PMETS.forEach(function (m) { s[m] = fin[m] == null ? null : Math.round(fin[m] * f); });
        return s;
      });
      out.push({ id: "s" + i, url: "", platform: pl, type: type, date: isoDay(new Date(at)), caption: caps[i % caps.length], thumb: "", snaps: snaps });
    }
    return out;
  }
  function pData() {
    var list = PS.srv ? PS.list.slice() : pLoad(), sample = !list.length;
    if (sample) list = samplePosts();
    list.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    return { list: list, sample: sample };
  }
  function pFilter(list) {
    var cut = PF.range === "all" ? "" : isoDay(new Date(Date.now() - (+PF.range) * 864e5));
    return list.filter(function (p) { return (!cut || p.date >= cut) && (!PF.type || p.type === PF.type) && (!PF.platform || p.platform === PF.platform); });
  }
  function pThumb(p, sample) {
    var box = el("div", { class: "pth", "data-p": p.platform }), tile = function () { box.textContent = ""; add(box, [ic(p.type === "video" || p.type === "reel" ? "play" : "image"), tag()]); };
    function tag() { return [el("span", { class: "pt", text: PL[p.platform] || "—" }), sample ? el("span", { class: "badge b-sample", text: t("socSample") }) : null]; }
    if (okThumb(p.thumb)) add(box, [el("img", { src: p.thumb, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer", onerror: tile }), tag()]);
    else tile();
    return box;
  }
  function pLabel(p) { return [PL[p.platform], t("pt_" + p.type), day(p.date)].join(" · "); }
  // Gönderi listesinde küçük kitle çipi: gönderi başına kitle verisi (izleme, izleyici ya da Instagram ölçümleri) geldi mi
  function pcChip(p, sample) {
    if (!paLive(p, sample)) return null;
    var a = paAud(p), on = !!(paObj(a.watch) || paObj(a.viewers) || paObj(a.ig));
    return el("span", { class: on ? "badge b-ok" : "badge b-sample", title: on ? null : t("pcWaitT"), text: t(on ? "pcAud" : "pcWait") });
  }
  function pMetric(v, k) { return el("span", null, [el("b", { text: short(v) }), " " + t(k)]); }
  function pCard(p, sample) {
    var s = lastSnap(p);
    return el("li", { class: "pcard" }, [pThumb(p, sample),
      el("div", { class: "pbody" }, [el("p", { class: "pcap", dir: "auto", text: p.caption || t("pNoCap") }),
        el("div", { class: "pmeta" }, [el("span", { text: t("pt_" + p.type) }), el("span", { text: day(p.date) }), pcChip(p, sample)]),
        el("div", { class: "pmeta" }, [pMetric(s.likes, "mLikes"), pMetric(s.comments, "mComments"), el("span", null, [el("b", { text: pct(erOf(s)) }), " ER"])])]),
      el("a", { class: "pl", href: "#post-" + p.id, "aria-label": t("pOpen") + ": " + pLabel(p), text: t("pOpen") })]);
  }
  function pRow(p, sample) {
    var s = lastSnap(p);
    return el("li", { class: "prow2" }, [pThumb(p, false),
      el("div", { class: "min0" }, [el("div", { class: "pmeta" }, [el("span", { text: pLabel(p) }), sample ? el("span", { class: "badge b-sample", text: t("socSample") }) : pcChip(p, sample)]),
        el("p", { class: "pcap", dir: "auto", text: p.caption || t("pNoCap") }),
        el("div", { class: "pmeta" }, PMETS.map(function (m) { return pMetric(s[m], PMK[m]); }))]),
      el("div", { class: "er" }, [el("b", { text: pct(erOf(s)) }), t("mEr")]),
      el("a", { class: "pl", href: "#post-" + p.id, "aria-label": t("pOpen") + ": " + pLabel(p), text: t("pOpen") })]);
  }
  function pSelect(id, label, opts, key, onch) {
    var s = el("select", { onchange: function () { PF[key] = s.value; PF.page = 1; onch(); } }, opts.map(function (o) { return el("option", { value: o[0], text: o[1] }); }));
    s.value = PF[key];
    return el("div", null, fld(id, label, s));
  }
  function pMetInputs(pre, vals) {
    var ins = {};
    return { ins: ins, box: el("div", { class: "grid4" }, PMETS.map(function (m) {
      ins[m] = el("input", { type: "text", inputmode: "numeric", autocomplete: "off", maxlength: "15", value: vals && vals[m] != null ? String(vals[m]) : null });
      return el("div", null, fld(pre + m, t(PMK[m]), ins[m]));
    })) };
  }
  function pReadMets(ins) {
    var o = {};
    for (var i = 0; i < PMETS.length; i++) { var v = pInt(ins[PMETS[i]].value); if (v === undefined) return null; o[PMETS[i]] = v; }
    return o;
  }
  function pAfter(msg) {
    PF.flash = msg;
    return render(true).then(function () { var o = view.querySelector(".ok"); if (o && o.textContent) { o.tabIndex = -1; o.focus(); } });
  }
  // Elle gönderi ekleme formu
  function pAddForm() {
    var url = el("input", { type: "url", inputmode: "url", autocomplete: "off", maxlength: "500", required: true, placeholder: "https://" });
    var date = el("input", { type: "date", required: true, max: isoDay(new Date()), value: isoDay(new Date()) });
    var type = el("select", null, PTYPES.map(function (x) { return el("option", { value: x, text: t("pt_" + x) }); }));
    var cap = el("textarea", { rows: "3", maxlength: "2200" }), thumb = el("input", { type: "url", inputmode: "url", autocomplete: "off", maxlength: "2000", placeholder: "https://" });
    var mi = pMetInputs("pa-"), msg = note(), btn = el("button", { type: "submit", class: "btn", text: t("pSave") });
    var f = el("form", { class: "f", "data-sk-noform": true, novalidate: true }, [fld("pa-url", t("pUrl"), url, t("pUrlHint")),
      el("div", { class: "grid2" }, [el("div", null, fld("pa-date", t("pDate"), date)), el("div", null, fld("pa-type", t("pType"), type))]),
      fld("pa-cap", t("pCaption"), cap), fld("pa-th", t("pThumb"), thumb, t("pThumbHint")), mi.box, msg, btn]);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); say(msg, "");
      var u = url.value.trim(), pl = platformOf(u), m = pReadMets(mi.ins), list = PS.srv ? PS.list : pLoad();
      if (!pl) { say(msg, t("pBadUrl")); url.focus(); return; }
      if (list.some(function (p) { return p.url === u; })) { say(msg, t("pDup")); url.focus(); return; }
      if (!okDay(date.value)) { say(msg, t("pBadDate")); date.focus(); return; }
      if (thumb.value.trim() && !okThumb(thumb.value.trim())) { say(msg, t("pThumbHint")); thumb.focus(); return; }
      if (!m) { say(msg, t("pBadNum")); return; }
      m.at = isoDay(new Date());
      if (PS.srv) {
        busy(btn, true);
        BC.call("POST", "app/posts/manual", pApiRow({ url: u, date: date.value, type: type.value, caption: cap.value.trim(), thumb: thumb.value.trim(), likes: m.likes, comments: m.comments, views: m.views, reach: m.reach }))
          .then(function () { pAfter(t("pSaved")); }, function (e) { busy(btn, false); say(msg, pErr(e)); });
        return;
      }
      list.push({ id: newId(), url: u, platform: pl, type: type.value, date: date.value, caption: cap.value.trim(), thumb: thumb.value.trim(), snaps: [m] });
      if (!pStore(list)) { say(msg, t("pFull")); return; }
      pAfter(t("pSaved"));
    });
    return f;
  }
  // CSV: tırnaklı alanlar, virgül ya da noktalı virgül; ilk satır başlıksa sütunlar ada göre eşlenir
  function parseCsv(txt) {
    txt = String(txt).replace(/^﻿/, "");
    var head = txt.split(/\r?\n/)[0], sep = head.split(";").length > head.split(",").length ? ";" : ",", rows = [], row = [], f = "", q = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function importCsv(txt) {
    var rows = parseCsv(txt), cols = ["url", "date", "type", "likes", "comments", "views", "reach", "caption"], start = 0, list = pLoad(), added = 0, upd = 0, bad = [], today = isoDay(new Date());
    // LinkedIn veri arşivindeki Shares.csv: ShareLink → url, ShareCommentary → açıklama, Date'in ilk 10 karakteri gün; ölçüm yok (bağlı hesap çeker)
    var li = rows.length && rows[0].some(function (x) { return x.trim().toLocaleLowerCase("en-US") === "sharelink"; });
    if (li) { cols = rows[0].map(function (x) { x = x.trim().toLocaleLowerCase("en-US"); return x === "sharelink" ? "url" : x === "sharecommentary" ? "caption" : x === "url" ? "" : x; }); start = 1; }
    else if (rows.length && rows[0].some(function (x) { return x.trim().toLocaleLowerCase("en-US") === "url"; })) { cols = rows[0].map(function (x) { return x.trim().toLocaleLowerCase("en-US"); }); start = 1; }
    var data = [], api = [], lines = [];
    for (var i = start; i < rows.length; i++) if (rows[i].some(function (x) { return x.trim(); })) data.push([i + 1, rows[i]]);
    if (!data.length) return { err: t("pCsvEmpty") };
    // Shares.csv en yeniden eskiye sıralı: uzun arşivde en yeni 500 gönderi alınır
    if (data.length > 500) { if (!li) return { err: t("pCsvBig") }; data = data.slice(0, 500); }
    data.forEach(function (d) {
      var o = {}, s = { at: today };
      cols.forEach(function (c, k) { if (c) o[c] = (d[1][k] || "").trim(); });
      if (li) { o.date = (o.date || "").slice(0, 10); PMETS.forEach(function (m) { o[m] = ""; }); }
      var pl = platformOf(o.url), ty = (o.type || "").toLocaleLowerCase("en-US"), ok = !!pl && okDay(o.date || today);
      PMETS.forEach(function (m) { var v = pInt(o[m]); if (v === undefined) ok = false; s[m] = v; });
      if (!ok) { bad.push(d[0]); return; }
      if (PS.srv) { var r = { url: o.url, date: o.date || today, type: PTYPES.indexOf(ty) >= 0 ? ty : "", caption: (o.caption || "").slice(0, 2200), thumb: okThumb(o.thumb) ? o.thumb : "" }; PMETS.forEach(function (m) { r[m] = s[m]; }); api.push(pApiRow(r)); lines.push(d[0]); return; }
      var ex = list.filter(function (p) { return p.url === o.url; })[0];
      if (ex) { ex.snaps = ex.snaps.filter(function (x) { return x.at !== today; }).concat(s); upd++; return; }
      list.push({ id: newId() + added, url: o.url, platform: pl, type: PTYPES.indexOf(ty) >= 0 ? ty : pl === "tiktok" || pl === "youtube" ? "video" : "photo", date: o.date || today, caption: (o.caption || "").slice(0, 2200), thumb: okThumb(o.thumb) ? o.thumb : "", snaps: [s] });
      added++;
    });
    if (PS.srv) return { api: api, lines: lines, bad: bad };
    if ((added || upd) && !pStore(list)) return { err: t("pFull") };
    return { added: added + upd, text: pCsvText(added, upd, bad) };
  }
  function pCsvText(added, upd, bad, perm) {
    var out = [];
    if (added) out.push(t("pCsvDone", num(added)));
    if (upd) out.push(t("pCsvUpd", num(upd)));
    if (bad.length) out.push(t("pCsvSkip", num(bad.length)).replace("{r}", bad.slice(0, 10).join(", ") + (bad.length > 10 ? "…" : "")));
    if (perm) out.push(t("pCsvPerm", num(perm)));
    return out.join(" ");
  }
  function pCsvForm() {
    var file = el("input", { type: "file", accept: ".csv,text/csv,text/plain" }), msg = note(), btn = el("button", { type: "submit", class: "btn", text: t("pCsvGo") });
    var f = el("form", { class: "f", "data-sk-noform": true, novalidate: true }, [el("p", { class: "hint", text: t("pCsvHint") }), fld("pc-file", t("pCsvFile"), file), msg, btn]);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); say(msg, "");
      var fl = file.files && file.files[0];
      if (!fl) { say(msg, t("pCsvEmpty")); file.focus(); return; }
      if (fl.size > 5242880) { say(msg, t("pCsvBig")); return; }
      busy(btn, true);
      fl.text().then(function (txt) {
        busy(btn, false);
        var r = importCsv(txt);
        if (r.err) { say(msg, r.err); return; }
        if (r.api) {
          var fin = function (sm) {
            var bad = r.bad.concat(sm.bad).sort(function (a, b) { return a - b; }), tx = pCsvText(sm.added, sm.updated, bad, sm.perm);
            if (!sm.added && !sm.updated) { busy(btn, false); say(msg, tx || t("pCsvEmpty")); return; }
            pAfter(tx);
          };
          if (!r.api.length) { fin({ added: 0, updated: 0, bad: [] }); return; }
          busy(btn, true);
          pImport(r.api, r.lines).then(fin, function (e) {
            busy(btn, false);
            var sm = e && e.sum, tx = sm && (sm.added || sm.updated || sm.perm) ? pCsvText(sm.added, sm.updated, [], sm.perm) + " " : "";
            say(msg, tx + pErr(e));
          });
          return;
        }
        if (!r.added) { say(msg, r.text || t("pCsvEmpty")); return; }
        pAfter(r.text);
      }, function () { busy(btn, false); say(msg, t("pCsvRead")); });
    });
    return f;
  }
  // Otomatik bağlantılar: bayrak kapalıysa elle yol, açık ve bağlıysa "her gün çekilir", bağlı değilse profildeki sosyal hesaplara "Bağla"; LinkedIn notu her zaman
  function pConnCard(c) {
    var code = c.err && c.err.code, off = code === "disabled" || code === "forbidden" || (!c.err && c.disabled), kids, older = {};
    Object.keys(CONNECTORS).forEach(function (p) { older[p] = { ok: okNote(), err: note() }; });
    if (c.err && !off) kids = failLine(c.err, function () { render(true); });
    else if (off) kids = el("p", { class: "meta", text: t("pConnOff") });
    else kids = Object.keys(CONNECTORS).map(function (p) {
      var cn = (c.connections || []).filter(function (x) { return x.platform === p; })[0], on = !!cn && cn.status === "connected";
      return el("div", { class: "srow" }, [el("span", { class: "ic " + (on ? "ok" : "slate"), "aria-hidden": "true" }, ic("link")),
        el("div", { class: "tx" }, [el("b", { text: PL[p] }), el("span", { text: t(on ? "pConnSync" : "pConnHow") }), on ? older[p].ok : null, on ? older[p].err : null]),
        el("div", { class: "sa" }, on ? [el("span", { class: "badge b-ok", text: t("pConnOk") }), pOlderBtn(p, older[p])]
          : el("a", { class: "btn sm sec", href: "#profile", "aria-label": t("pConnGo") + ": " + PL[p], text: t("pConnGo"), onclick: function () { SOC_GO = true; } }))]);
    });
    var any = !off && !c.err && (c.connections || []).some(function (x) { return CONNECTORS[x.platform] && x.status === "connected"; });
    return el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("pConn") })), el("div", { class: "cb" }, [kids,
      any ? el("p", { class: "pnote", text: t("pOlderNote") }) : null, el("p", { class: "pnote", text: t("pLiNote") })])]);
  }
  // Daha eski gönderiler (app/posts/older): senkronun almadığı en çok 200 eski gönderi; eklenince sayfa yeniden çizilir (GET app/posts)
  function pOlderBtn(p, m) {
    var btn = el("button", { type: "button", class: "btn sm sec", "aria-label": t("pOlder") + ": " + PL[p], text: t("pOlder") });
    btn.addEventListener("click", function () {
      say(m.ok, ""); say(m.err, ""); busy(btn, true);
      BC.call("POST", "app/posts/older", { platform: p }).then(function (r) {
        busy(btn, false);
        if (!r.added) { say(m.ok, t(r.full ? "pOlderFull" : "pOlderNone")); return; }
        pAfter(t("pOlderAdded", num(r.added)) + " " + t(r.full ? "pOlderFull" : r.more ? "pOlderMore" : "pOlderEnd"));
      }, function (e) {
        busy(btn, false);
        say(m.err, BC.msg(e.code, { busy: t("pOlderBusy"), rate: t("pOlderRate"), posts_full: t("pOlderFull"), provider: t("pOlderProv"),
          not_connected: t("pOlderConn"), account_changed: t("pOlderConn") }));
      });
    });
    return btn;
  }
  // Özet şeridi: süzülen gönderilerin son ölçümleri; erişim kutusunda son 12 gönderinin erişim çubukları (eskiden yeniye)
  function pSum(xs) {
    var has = function (m) { return xs.filter(function (p) { return lastSnap(p)[m] != null; }); };
    var sum = function (m) { var ys = has(m); return ys.length ? ys.reduce(function (n, p) { return n + lastSnap(p)[m]; }, 0) : null; };
    var rs = has("reach"), reach = sum("reach"), likes = sum("likes"), comm = sum("comments"), eng = likes == null && comm == null ? null : (likes || 0) + (comm || 0);
    // Toplam (beğeni + yorum) / toplam erişim: gönderi oranlarının düz ortalaması küçük erişimli tek gönderiyle şişiyordu
    var ers = xs.map(function (p) { return erParts(lastSnap(p)); }).filter(Boolean), erB = ers.reduce(function (n, x) { return n + x.b; }, 0), er = erB ? ers.reduce(function (n, x) { return n + x.e; }, 0) / erB : null;
    var by = {}, top = rs.slice().sort(function (a, b) { return lastSnap(b).reach - lastSnap(a).reach; })[0];
    xs.forEach(function (p) { by[p.platform] = (by[p.platform] || 0) + 1; });
    var bars = rs.slice(0, 12).reverse(), mx = Math.max.apply(null, bars.map(function (p) { return lastSnap(p).reach; })) || 1;
    var stat = function (k, v, sub, x) { return el("div", { class: "stat" }, [el("div", { class: "k", text: t(k) }), el("div", { class: v == null ? "v na" : "v", text: v == null ? t("noData") : v }), sub ? el("div", { class: "sub", text: sub }) : null, x]); };
    return el("div", { class: "stats psum" }, [
      stat("psPosts", num(xs.length), Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (p) { return (PL[p] || p) + " " + num(by[p]); }).join(" · ")),
      stat("psReach", reach == null ? null : short(reach), reach == null ? "" : t("psPer", short(Math.round(reach / rs.length))),
        bars.length > 1 ? el("div", { class: "spk", "aria-hidden": "true" }, bars.map(function (p) { return el("i", { "data-yuzde": Math.max(8, Math.min(100, Math.round(lastSnap(p).reach / mx * 100))) }); })) : null),
      stat("psEr", er == null ? null : pct(er), eng == null ? "" : t("psEng", short(eng))),
      top ? el("a", { class: "stat go", href: "#post-" + top.id }, [el("div", { class: "k" }, [el("span", { text: t("psTop") }), ic("arrow")]),
        el("div", { class: "v", text: short(lastSnap(top).reach) }), el("div", { class: "sub", dir: "auto", text: top.caption || pLabel(top) })]) : stat("psTop", null)]);
  }
  function posts() {
    PF.view = PF.view || pPrefView();
    return Promise.all([BC.call("GET", "app/connections").then(function (c) { return c; }, function (e) { return { err: e }; }), pSync()]).then(function (all) {
      var c = all[0], d = pData(), flash = okNote(), cnt = el("p", { class: "info", role: "status" }), res = el("div"), sum = el("div"), sels = [];
      say(flash, PF.flash); PF.flash = "";
      var vt = el("div", { class: "tabs", role: "group", "aria-label": t("pvView") }, [["grid", "pvGrid"], ["list", "pvList"]].map(function (x) {
        return el("button", { type: "button", "aria-pressed": String(PF.view === x[0]), text: t(x[1]), onclick: function () {
          PF.view = x[0]; try { localStorage.setItem("bc-posts-view", x[0]); } catch (e) { /* özel pencere */ }
          vt.querySelectorAll("button").forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === (x[0] === "grid" ? 0 : 1))); });
          draw();
        } });
      }));
      var plats = [];
      d.list.forEach(function (p) { if (plats.indexOf(p.platform) < 0) plats.push(p.platform); });
      var f = el("form", { class: "box f filter", role: "search", "data-sk-noform": true, novalidate: true, onsubmit: function (e) { e.preventDefault(); } }, [
        pSelect("pf-r", t("pRange"), [["all", t("pRAll")], ["7", t("pR7")], ["30", t("pR30")], ["90", t("pR90")], ["180", t("pR180")], ["365", t("pR365")]], "range", draw),
        pSelect("pf-t", t("pType"), [["", t("pTAll")]].concat(PTYPES.map(function (x) { return [x, t("pt_" + x)]; })), "type", draw),
        pSelect("pf-p", t("pPlat"), [["", t("pPAll")]].concat(plats.map(function (x) { return [x, PL[x]]; })), "platform", draw)]);
      if (plats.indexOf(PF.platform) < 0) PF.platform = "";
      f.querySelectorAll("select").forEach(function (s) { sels.push(s); });
      function clear() { PF.range = "all"; PF.type = ""; PF.platform = ""; PF.page = 1; sels[0].value = "all"; sels[1].value = ""; sels[2].value = ""; draw(); sels[0].focus(); }
      function go(dlt) { PF.page += dlt; draw(); var b = res.querySelector(dlt < 0 ? "[data-pg=prev]" : "[data-pg=next]"); if (b && b.disabled) b = res.querySelector("[data-pg]:not([disabled])"); if (b) b.focus(); cnt.scrollIntoView({ block: "nearest" }); }
      function draw() {
        var xs = pFilter(d.list), pages = Math.max(1, Math.ceil(xs.length / PPAGE));
        PF.page = Math.min(Math.max(1, PF.page), pages);
        var sl = xs.slice((PF.page - 1) * PPAGE, PF.page * PPAGE);
        cnt.textContent = t("pCount", num(xs.length));
        res.textContent = ""; sum.textContent = "";
        if (xs.length) add(sum, pSum(xs));
        if (!xs.length) { add(res, empty(t("pNone"), el("button", { type: "button", class: "ghost", text: t("pClear"), onclick: clear }), { ic: "search" })); return; }
        add(res, PF.view === "list" ? el("ul", { class: "plist" }, sl.map(function (p) { return pRow(p, d.sample); })) : el("ul", { class: "pgrid" }, sl.map(function (p) { return pCard(p, d.sample); })));
        if (pages > 1) add(res, el("nav", { class: "pager", "aria-label": t("pPager") }, [
          el("button", { type: "button", class: "ghost", "data-pg": "prev", disabled: PF.page <= 1, text: t("pPrev"), onclick: function () { go(-1); } }),
          el("span", { class: "info", text: t("pPage", num(PF.page) + " / " + num(pages)) }),
          el("button", { type: "button", class: "ghost", "data-pg": "next", disabled: PF.page >= pages, text: t("pNext"), onclick: function () { go(1); } })]));
      }
      draw();
      var addD = el("details", { class: "pd" }, [el("summary", { text: t("pAdd") }), pAddForm()]), csvD = el("details", { class: "pd" }, [el("summary", { text: t("pCsv") }), pCsvForm()]);
      // Üstteki düğmeler: bölümü açar, görünür yapar, ilk alana odaklanır
      function openD(dt) {
        dt.open = true;
        var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, i = dt.querySelector("input");
        dt.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
        if (i) i.focus({ preventScroll: true });
      }
      var entry = el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("pDataH") })), el("div", { class: "cb" }, [
        el("p", { class: "hint", text: t(PS.srv ? "pSrv" : "pLocal") }), pMoveDue() ? pMoveCard() : null, addD, csvD])]);
      return [el("div", { class: "ph" }, [el("div", { class: "ph-t" }, [el("h1", { text: t("nPosts") }), el("p", { class: "ph-s wr", text: t("postsLead") })]),
          el("div", { class: "acts" }, [el("button", { type: "button", class: "btn", "data-ck-birincil": "", onclick: function () { openD(addD); } }, [ic("plus"), el("span", { text: t("pAdd") })]),
            el("button", { type: "button", class: "ghost", text: t("pCsv"), onclick: function () { openD(csvD); } }),
            el("a", { class: "ghost", href: "#audience" }, [ic("chart"), el("span", { text: t("nAudience") })])])]), flash,
        d.sample ? el("div", { class: "box banner", role: "note" }, [el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("socSample") }), " ", t("pSampleNote")]),
          el("button", { type: "button", class: "ghost", text: t("psFirst"), onclick: function () { openD(addD); } })]) : null,
        sum, el("div", { class: "pbar" }, [vt, cnt]), f, res, el("p", { class: "pnote", text: t("pErNote") }), entry, pConnCard(c)];
    });
  }
  // Zaman çizelgesi: tek ölçüt, SVG (createElementNS)
  function sv(tag, a, txt) { var n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; }
  function pChart(snaps, key) {
    var xs = snaps.filter(function (s) { return s[key] != null; });
    if (xs.length < 2) return el("p", { class: "info", text: t("pTlNone") });
    var W = 600, H = 210, l = 52, r = 14, tp = 14, b = 28, t0 = Date.parse(xs[0].at), t1 = Date.parse(xs[xs.length - 1].at);
    var max = Math.max.apply(null, xs.map(function (s) { return s[key]; })) || 1;
    var X = function (s) { return l + (t1 > t0 ? (Date.parse(s.at) - t0) / (t1 - t0) : 0.5) * (W - l - r); }, Y = function (v) { return H - b - v / max * (H - tp - b); };
    var g = sv("svg", { class: "pchart", viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": t(PMK[key]) + ": " + xs.map(function (s) { return day(s.at) + " " + num(s[key]); }).join(", ") });
    g.appendChild(sv("line", { class: "ax", x1: l, x2: W - r, y1: H - b, y2: H - b }));
    g.appendChild(sv("line", { class: "ax", x1: l, x2: W - r, y1: tp, y2: tp, "stroke-dasharray": "3 4" }));
    g.appendChild(sv("text", { x: l - 8, y: tp + 4, "text-anchor": "end" }, short(max)));
    g.appendChild(sv("text", { x: l - 8, y: H - b + 4, "text-anchor": "end" }, "0"));
    g.appendChild(sv("text", { x: l, y: H - 8 }, day(xs[0].at)));
    g.appendChild(sv("text", { x: W - r, y: H - 8, "text-anchor": "end" }, day(xs[xs.length - 1].at)));
    g.appendChild(sv("path", { class: "ln l1", d: xs.map(function (s, i) { return (i ? "L" : "M") + X(s).toFixed(1) + " " + Y(s[key]).toFixed(1); }).join(" ") }));
    xs.forEach(function (s) { g.appendChild(sv("circle", { cx: X(s).toFixed(1), cy: Y(s[key]).toFixed(1), r: 4, stroke: "var(--accent)" })); });
    return g;
  }
  // Gönderi başına kitle (#post-<id>). posts.audience biçimi form-worker CONTRACT'ında: YouTube watch/sources/viewers/demo/unlisted,
  // Instagram ig/comments_off. Eksik ya da bayatsa sayfa oturumunda gönderi başına bir kez POST app/posts/<id>/audience; yalnız kart yeniden çizilir.
  // PA.done: bu oturumda istenenler; PA.got: gelen kitle (pSync listeyi yeniden kurunca kaybolmasın)
  var PA = { done: {}, got: {} };
  function paObj(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : null; }
  function paNum(v) { return typeof v === "number" && isFinite(v) && v >= 0 ? v : null; }
  function paAgo(n) { return isoDay(new Date(Date.now() - n * 864e5)); }
  function paAud(p) { return paObj(p.audience) || {}; }
  function paAt(o) { o = paObj(o); return o && okDay(o.at) ? o.at : ""; }
  // YouTube videosu 3 günden yeniyse Analytics henüz boş döner (Worker "too_new"); istek atılmaz
  function paNew(p) { return p.platform === "youtube" && okDay(p.date) && p.date > paAgo(3); }
  // Tazelik kuralı Worker'la aynı: dün ya da bugün alınmışsa güncel
  function paFresh(p) {
    var a = paAud(p), y = paAgo(1);
    return p.platform === "youtube" ? paAt(a.watch) >= y && paAt(a.sources) >= y : paAt(a.ig) >= y && typeof a.comments_off === "boolean";
  }
  function paLive(p, sample) { return !sample && PS.srv && (p.platform === "youtube" || p.platform === "instagram" && p.type !== "story"); }
  function paDm(s) { return okDay(s) ? new Date(s + "T00:00:00Z").toLocaleDateString(locale(), { day: "numeric", month: "short", timeZone: "UTC" }) : ""; }
  // YouTube Pasifik günü kullandığından from yayından bir gün önce olabilir: max(from, yayın) – to
  function paRange(o, from) {
    var f = okDay(o.from) ? o.from : "", to = okDay(o.to) ? o.to : "";
    if (f && okDay(from) && from > f) f = from;
    return f && to && f <= to ? paDm(f) + "–" + paDm(to) : "";
  }
  function paMs(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function paRows(l) { return Array.isArray(l) ? l.filter(function (x) { return Array.isArray(x) && typeof x[0] === "string" && paNum(x[1]) != null; }) : null; }
  function paLink(p, k) { return /^https:\/\//i.test(p.url || "") ? el("a", { class: "clink", href: p.url, target: "_blank", rel: "noopener noreferrer" }, [ic("link"), t(k)]) : null; }
  // Trafik kaynağı / cihaz: tek renk yatay çubuk, izlenmeye göre sıralı, değer + yüzde metin renginde; tanınmayan anahtarlar "Diğer"de toplanır.
  // Dizi yoksa (rapor alınamadı) null; boş dizi = o dönemde satır yok
  function paBars(title, l, pre) {
    var rows = paRows(l), vis = [], oth = 0, sum = 0;
    if (!rows) return null;
    rows.forEach(function (x) { sum += x[1]; if (!(x[1] > 0)) return; if (D.en[pre + x[0]] != null) vis.push([t(pre + x[0]), x[1]]); else oth += x[1]; });
    vis.sort(function (a, b) { return b[1] - a[1]; });
    if (oth > 0) vis.push([t("audOther"), oth, true]);
    var head = el("h3", { class: "pah", text: title });
    if (!(sum > 0)) return el("div", { class: "ach" }, [head, el("p", { class: "meta", text: t("paNoRows") })]);
    var mx = Math.max.apply(null, vis.map(function (x) { return x[1]; })) || 1;
    return el("div", { class: "ach" }, [head, el("ul", { class: "hb pab" }, vis.map(function (x) {
      return el("li", { class: x[2] ? "oth" : null }, [el("span", { dir: "auto", title: x[0], text: x[0] }),
        el("span", { class: "hv" }, [el("i", { "data-yuzde": Math.max(0, Math.min(100, Math.round(x[1] / mx * 100))) }), el("b", { text: num(x[1]) + " · " + pct(x[1] / sum) })])]);
    }))]);
  }
  function paWatch(p, w) {
    var v = paNum(w.views), mi = paNum(w.minutes), as = paNum(w.avg_s), ap = paNum(w.avg_pct), su = paNum(w.subs);
    var tiles = [v == null ? null : audTile(t("paViews"), num(v), paRange(w, p.date)), mi == null ? null : audTile(t("paMinutes"), num(Math.round(mi))),
      as == null ? null : audTile(t("paAvgDur"), paMs(as)), ap == null ? null : audTile(t("paAvgPct"), pct(Math.round(ap * 10) / 1000)),
      su == null ? null : audTile(t("paSubs"), num(su))].filter(Boolean);
    return tiles.length ? el("div", { class: "auds pa" }, tiles) : null;
  }
  // Aboneler / abone olmayanlar: iki parçalı yığılmış çubuk (--c1/--c2, cinsiyet çubuğuyla aynı doğrulanmış çift), lejantta sayı ve yüzde
  function paSubs(w) {
    var v = paNum(w.views), sv = paNum(w.sub_views), m = [];
    if (!(v > 0) || sv == null) return null;
    sv = Math.min(sv, v);
    var items = [[t("paSubY"), sv, "c1"], [t("paSubN"), v - sv, "c2"]];
    var lab = function (x) { return num(x[1]) + " · " + pct(x[1] / v); };
    var c = el("div", { class: "stk" }, items.map(function (x) {
      if (!(x[1] > 0)) return null;
      var n = el("i", { "data-yuzde": Math.max(1, Math.min(100, Math.round(x[1] / v * 100))), "data-renk": x[2] });
      m.push({ n: n, c: x[2], v: lab(x), l: x[0] });
      return n;
    }));
    var box = el("div", { class: "achart", tabindex: 0, role: "img", "aria-label": t("paSubH") + ": " + items.map(function (x) { return x[0] + " " + lab(x); }).join(", ") }, [c,
      el("ul", { class: "lgd" }, items.map(function (x) { return el("li", null, [el("i", { "data-renk": x[2] }), el("span", { text: x[0] }), el("b", { text: lab(x) })]); }))]);
    audInteract(box, m);
    return el("div", { class: "ach" }, [el("h3", { class: "pah", text: t("paSubH") }), box]);
  }
  // Videoya özel yaş-cinsiyet yoksa tek not: eşik altı (demo) > liste dışı > yeni video > kanal eşik altı > genel
  function paDemoNote(p, a, ctx) {
    var dm = paObj(a.demo), ca = ctx.yt && paObj(ctx.yt.audience);
    if (dm && dm.ok === false) {
      var dv = paNum(dm.views), at = paDm(dm.at);
      return (dv != null ? t("paDemoLow", num(dv)) : t("paDemoLowN")) + (at ? " " + t("paLastCheck", at) : "");
    }
    if (a.unlisted === true) return t("paUnlisted");
    if (paNew(p)) return t("paYtNew");
    if (ca && ca.reason === "few") return t("paChFew");
    return t("pAudYtNone");
  }
  function paSrcLine(p, a) {
    var w = paObj(a.watch), s = paObj(a.sources);
    if (!w && !s) return null;
    var at = [paAt(w), paAt(s)].sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }).pop();
    return el("p", { class: "meta pasrc" }, [el("span", { text: [t("paSrc"), paRange(w || s, p.date), at ? t("paUpd", paDm(at)) : ""].filter(Boolean).join(" · ") }), paLink(p, "paOpenYt")]);
  }
  // Kanal geneli (bu videoya özel değil): kanal izleyicileri ve son 90 günün trafik/cihaz dağılımı, kapalı <details> içinde
  function paChBars(yt) {
    var cs = paObj((paObj(yt.audience) || {}).sources), tr = cs && paBars(t("apChTraffic"), cs.traffic, "tr_"), dv = cs && paBars(t("apChDevice"), cs.device, "dv_");
    return tr || dv ? el("div", { class: "audg" }, [tr, dv]) : null;
  }
  function paYtCh(yt) {
    return el("details", { class: "pd" }, [el("summary", { text: t("paYtCh") }), audBox(yt, "page"), paChBars(yt)]);
  }
  function paYt(p, ctx) {
    var a = paAud(p), w = paObj(a.watch), s = paObj(a.sources), tr = s && paBars(t("paTraffic"), s.traffic, "tr_"), dv = s && paBars(t("paDevice"), s.device, "dv_");
    return [w ? paWatch(p, w) : null, w ? paSubs(w) : null, tr || dv ? el("div", { class: "audg" }, [tr, dv]) : null,
      audHas(p) ? audBox(p, "post") : el("p", { class: "meta", text: paDemoNote(p, a, ctx) }), paSrcLine(p, a), ctx.yt ? paYtCh(ctx.yt) : null];
  }
  function paTile(k, v) { return el("div", { class: "stat" }, [el("div", { class: "k", text: t(k) }), el("div", { class: v == null ? "v na" : "v", text: v == null ? t("noData") : v })]); }
  function paN(v) { v = paNum(v); return v == null ? null : num(v); }
  // Genel KPI ızgarası (YouTube, TikTok, LinkedIn, elle eklenen, örnek): ölçüm sayıları + ER
  function pKpis(s) {
    var er = paTile("mEr", erOf(s) == null ? null : pct(erOf(s)));
    er.classList.add("tam-sutun");
    return [el("div", { class: "stats" }, PMETS.map(function (m) { return paTile(PMK[m], paN(s[m])); }).concat(er)), el("p", { class: "pnote", text: t("pErNote") })];
  }
  // Instagram 1. düzey: gönderinin kendi sayıları; snap boşsa ig.views / ig.reach, ek sayılar yalnız varsa. ER "Hesaplanan" kartında
  function paIgNums(p, s) {
    var a = paAud(p), ig = paObj(a.ig) || {}, aw = paNum(ig.avg_watch_ms), sp = paNum(ig.skip_pct);
    var opt = [["paSaved", ig.saved], ["paShares", ig.shares], ["paReposts", ig.reposts], ["paProfile", ig.profile_visits], ["paFollows", ig.follows]].filter(function (x) { return paNum(x[1]) != null; })
      .map(function (x) { return paTile(x[0], num(x[1])); });
    return [el("h2", { class: "pdh", text: t("paIgH") }), el("div", { class: "stats" }, [paTile("mLikes", paN(s.likes)),
      a.comments_off === true ? el("div", { class: "stat" }, [el("div", { class: "k", text: t("mComments") }), el("div", { class: "v na", text: t("paComOff") })]) : paTile("mComments", paN(s.comments)),
      paTile("mViews", paN(s.views != null ? s.views : ig.views)), paTile("mReach", paN(s.reach != null ? s.reach : ig.reach))]
      .concat(opt, aw != null ? paTile("paAvgWatch", paMs(aw / 1000)) : [], sp != null ? paTile("paSkip", pct(sp / 100)) : []))];
  }
  // Instagram 2. ve 3. düzey: hesaplanan etkileşim oranı (formül açık, yalnız var olan terimler), takip etmeyen erişim alt sınırı; hesap geneli kitle <details>'te.
  // Erişim ÷ takipçi hiç gösterilmez: erişimde takip etmeyenler de var, oran yanıltır
  function paIg(p, s, ctx) {
    var a = paAud(p), ig = paObj(a.ig) || {}, reach = paNum(s.reach != null ? s.reach : ig.reach), sum = 0;
    var terms = [["paTLikes", s.likes], ["paTComments", a.comments_off === true ? null : s.comments], ["paTSaved", ig.saved], ["paTShares", ig.shares]]
      .filter(function (x) { return paNum(x[1]) != null; });
    terms.forEach(function (x) { sum += x[1]; });
    var fo = ctx.ig ? paNum(ctx.ig.followers) : null, nf = reach != null && fo != null ? reach - fo : 0, at = paAt(ig), ln = paLink(p, "paOpenIg");
    return [reach > 0 && terms.length ? el("div", { class: "auds pa" }, audTile(t("mEr"), pct(sum / reach),
        "(" + terms.map(function (x) { return t(x[0]); }).join(" + ") + ") ÷ " + t("paTReach") + " = (" + terms.map(function (x) { return num(x[1]); }).join(" + ") + ") ÷ " + num(reach)))
      : reach > 0 ? null : el("p", { class: "meta", text: t("paErNoReach") }),
      nf > 0 ? el("p", { class: "meta", text: t("paNonFol", num(nf)) }) : null,
      at || ln ? el("p", { class: "meta pasrc" }, [at ? el("span", { text: t("paSrcIg") + " · " + t("paUpd", paDm(at)) }) : null, ln]) : null,
      el("details", { class: "pd" }, [el("summary", { text: t("paIgAcc") }), el("p", { class: "meta", text: t("paIgNoDemo") }),
        ctx.ig ? audBox(ctx.ig, "page") : el("p", { class: "meta", text: t("paIgNoAcc") }), el("p", { class: "meta", text: t("paIgTop45") })])];
  }
  // Gönderi sayfasının KPI alanı ve kitle kartı birlikte: kitle gelince ikisi de yeniden çizilir (sayfa değil).
  // Yenile ve otomatik istek yalnız sunucudaki YouTube/Instagram gönderisinde; örnek modda hiç istek yok
  function pAud(p, sample, ctx) {
    var s = lastSnap(p), yt = p.platform === "youtube", ig = p.platform === "instagram", live = paLive(p, sample), msg = "", rb = null;
    var kpi = el("div"), box = el("div"), st = el("p", { class: "meta", role: "status" }), card;
    var draw = function () {
      kpi.textContent = ""; box.textContent = "";
      add(kpi, live && ig ? paIgNums(p, s) : pKpis(s));
      add(box, sample ? el("p", { class: "meta", text: t("pAudSample") })
        : !live && (yt || ig) ? el("p", { class: "meta", text: t(ig && p.type === "story" ? "paStory" : "paManual") })
        : yt ? paYt(p, ctx) : ig ? paIg(p, s, ctx) : el("p", { class: "meta", text: t("paNoPlat", PL[p.platform] || p.platform) }));
      st.textContent = msg;
    };
    var go = function () {
      PA.done[p.id] = true; msg = "";
      card.setAttribute("aria-busy", "true"); rb.disabled = true; st.textContent = "";
      box.textContent = "";
      add(box, skWrap([sk("t"), sk("l", 92), sk("l", 78)]));
      BC.call("POST", "app/posts/" + p.id + "/audience", {}).then(function (d) {
        if (d && paObj(d.audience)) p.audience = PA.got[p.id] = d.audience;
        var r = d && d.fetched !== true && typeof d.reason === "string" ? d.reason : "";
        msg = r === "unsupported" ? t(ig && p.type === "story" ? "paStory" : "paManual") : r && D.en["paR_" + r] != null ? t("paR_" + r) : "";
      }, function (e) { if (!e || e.code !== "auth") msg = t("paFail"); }).then(function () {
        card.removeAttribute("aria-busy"); rb.disabled = false; draw();
      });
    };
    if (live) rb = el("button", { type: "button", class: "btn sm sec", text: t("paRefresh"), onclick: go });
    card = el("section", { class: "card ust16" }, [el("div", { class: "ch" }, [el("h2", { text: t(live ? (yt ? "paYtH" : "paCalcH") : "pAudH") }), rb]),
      el("div", { class: "cb" }, [box, st])]);
    draw();
    if (live && !paNew(p) && !paFresh(p) && !PA.done[p.id]) go();
    return { kpi: kpi, card: card };
  }
  // Gönderi sayfası: gönderiler + (kanal geneli kitle ve takipçi sayısı için) bağlı hesapların son ölçümü. Ölçüm alınamazsa sayfa yine açılır
  function post(r) {
    return Promise.all([pSync(), BC.call("GET", "app/metrics").then(function (d) { return d; }, function (e) { if (e && e.code === "auth") throw e; return null; })]).then(function (all) {
      var md = all[1] && all[1].metrics, ctx = { yt: null, ig: null };
      if (md && md.mode === "live" && Array.isArray(md.accounts)) md.accounts.forEach(function (a) {
        var k = a && a.source !== "none" && a.source !== "sample" ? { youtube: "yt", instagram: "ig" }[a.platform] : "";
        if (k && !ctx[k]) ctx[k] = a;
      });
      return postView(r, ctx);
    });
  }
  function postView(r, ctx) {
    var d = pData(), p = d.list.filter(function (x) { return x.id === r.id; })[0];
    if (!p) return [back("#posts", "pBack"), empty(t("pNotFound"), el("a", { class: "btn sm", href: "#posts", text: t("pBack") }), { ic: "image" })];
    var s = lastSnap(p), key = "likes", tlBox = el("div");
    function drawTl() { tlBox.textContent = ""; add(tlBox, pChart(p.snaps, key)); }
    var kt = el("div", { class: "tabs", role: "group", "aria-label": t("pTimeline") }, PMETS.map(function (m) {
      return el("button", { type: "button", "aria-pressed": String(m === key), text: t(PMK[m]), onclick: function () {
        key = m; kt.querySelectorAll("button").forEach(function (b, k) { b.setAttribute("aria-pressed", String(PMETS[k] === m)); }); drawTl();
      } });
    }));
    drawTl();
    var table = el("div", { class: "tscroll" }, el("table", { class: "snaps" }, [el("caption", { class: "vh", text: t("pTimeline") }),
      el("thead", null, el("tr", null, [el("th", { scope: "col", text: t("pSnapAt") })].concat(PMETS.map(function (m) { return el("th", { scope: "col", text: t(PMK[m]) }); }), el("th", { scope: "col", text: "ER" })))),
      el("tbody", null, p.snaps.slice().reverse().map(function (x) {
        return el("tr", null, [el("td", { text: day(x.at) })].concat(PMETS.map(function (m) { return el("td", { text: x[m] == null ? "—" : num(x[m]) }); }), el("td", { text: pct(erOf(x)) })));
      }))]));
    var edit;
    if (d.sample) edit = el("p", { class: "pnote", text: t("pSampleRO") });
    else if (PS.srv && p.synced && !canFix()) edit = [el("h3", { class: "sub", text: t("pSnap") }), el("p", { class: "pnote", text: t("pNoPerm") })];
    else {
      var at = el("input", { type: "date", required: true, max: isoDay(new Date()), value: isoDay(new Date()) }), mi = pMetInputs("ps-", s), msg = note();
      var f = el("form", { class: "f", "data-sk-noform": true, novalidate: true }, [el("div", { class: "grid2" }, el("div", null, fld("ps-at", t("pSnapAt"), at))), mi.box, msg,
        el("button", { type: "submit", class: "btn", text: t("pSave") })]);
      f.addEventListener("submit", function (e) {
        e.preventDefault(); say(msg, "");
        var m = pReadMets(mi.ins), list = pLoad(), q = list.filter(function (x) { return x.id === p.id; })[0];
        if (!okDay(at.value)) { say(msg, t("pBadDate")); at.focus(); return; }
        if (!m) { say(msg, t("pBadNum")); return; }
        if (PS.srv) {
          var sb = f.querySelector("button[type=submit]"); busy(sb, true);
          m.url = p.url; m.date = p.date; m.type = p.type; m.at = at.value;
          BC.call("POST", "app/posts/manual", pApiRow(m)).then(function () { pAfter(t("pSnapOk")); }, function (e) { busy(sb, false); say(msg, pErr(e)); });
          return;
        }
        if (!q) { say(msg, t("pNotFound")); return; }
        m.at = at.value;
        q.snaps = q.snaps.filter(function (x) { return x.at !== m.at; }).concat(m).sort(function (a, b2) { return a.at < b2.at ? -1 : a.at > b2.at ? 1 : 0; });
        if (!pStore(list)) { say(msg, t("pFull")); return; }
        pAfter(t("pSnapOk"));
      });
      var del = el("button", { type: "button", class: "ghost bad", text: t("pDel"), onclick: function () {
        onay({ baslik: t("pDelQ"), metin: t("pDelD"), tamam: t("pDel"), iptal: t("cancel"), tehlike: true }).then(function (ok) {
          if (!ok) return;
          pStore(pLoad().filter(function (x) { return x.id !== p.id; }));
          PF.flash = t("pDeleted"); location.hash = "#posts";
        });
      } });
      edit = [el("h3", { class: "sub", text: t("pSnap") }), f, PS.srv ? el("p", { class: "pnote", text: t("pSrvNoDel") }) : el("p", { class: "ust20" }, del)];
    }
    var flash = okNote(); say(flash, PF.flash); PF.flash = "";
    var title = (p.caption || "").split("\n")[0], A = pAud(p, d.sample, ctx || {}), cap = null;
    // Uzun açıklama 4 satırda kesilir; "Devamını göster" açar (başlığın aynısıysa tekrar yazılmaz)
    if (p.caption && p.caption.trim() !== title.trim()) {
      var cp = el("p", { class: "prose bosluk0", id: "pdcap", dir: "auto", text: p.caption }), mb = null;
      if (p.caption.length > 140 || p.caption.split("\n").length > 4) {
        cp.classList.add("pdcap");
        mb = el("button", { type: "button", class: "ghost pdmore", "aria-expanded": "false", "aria-controls": "pdcap", text: t("pdMore"), onclick: function () {
          var on = cp.classList.toggle("open");
          mb.setAttribute("aria-expanded", String(on)); mb.textContent = t(on ? "pdLess" : "pdMore");
        } });
      }
      cap = el("div", { class: "alt12" }, [cp, mb]);
    }
    return [back("#posts", "pBack"), el("h1", { dir: "auto", text: title.length > 70 ? title.slice(0, 68) + "…" : title || pLabel(p) }),
      el("p", { class: "meta" }, [el("span", { text: pLabel(p) }), d.sample ? el("span", { class: "badge b-sample", text: t("socSample") }) : null,
        /^https?:\/\//i.test(p.url || "") ? el("a", { class: "clink", href: p.url, target: "_blank", rel: "noopener noreferrer" }, [ic("link"), t("pdOpen")]) : null]), flash,
      el("div", { class: "pdet ust16" }, [pThumb(p, d.sample), el("div", { class: "min0" }, [cap, A.kpi])]),
      A.card,
      el("section", { class: "card ust16" }, [el("div", { class: "ch" }, el("h2", { text: t("pTimeline") })), el("div", { class: "cb" }, [kt, tlBox, table, edit])])];
  }
  // Kitle (#audience, influencer): hesap geneli dağılım (bağlı hesapların son ölçümü, app/metrics) ve gönderi başına kitle tablosu (YouTube ve Instagram gönderileri)
  // Gönderi başına yaş-cinsiyet çipi: [anahtar, rozet sınıfı]. Sıra gönderi sayfasındaki notla aynı (paDemoNote)
  function apChip(p, yc) {
    if (p.platform !== "youtube") return ["apIgNo", "b-slate"];
    var a = paAud(p), v = paObj(a.viewers), dm = paObj(a.demo);
    if (v && (audPairs(v.age).length || audPairs(v.gender).length)) return ["apVar", "b-ok"];
    if (dm && dm.ok === false) return ["apLow", "b-slate"];
    if (a.unlisted === true) return ["apUnl", "b-slate"];
    if (yc && (paObj(yc.audience) || {}).reason === "few") return ["apLow", "b-slate"];
    return ["apWait", "b-sample"];
  }
  // Tablodaki temel sayılar: YouTube izlenme, ort. izlenme %, abone payı; Instagram erişim, kaydetme, paylaşım (yalnız var olanlar)
  function apNums(p) {
    var a = paAud(p), s = lastSnap(p) || {}, o = [];
    var put = function (k, v) { if (v != null) o.push(t(k) + " " + v); };
    if (p.platform === "youtube") {
      var w = paObj(a.watch) || {}, v = paNum(w.views), sv = paNum(w.sub_views), ap = paNum(w.avg_pct);
      if (v == null) v = paNum(s.views);
      put("paViews", v == null ? null : num(v));
      put("apAvgPct", ap == null ? null : pct(Math.round(ap * 10) / 1000));
      put("apSubShare", sv == null || !(paNum(w.views) > 0) ? null : pct(Math.min(sv / w.views, 1)));
    } else {
      var ig = paObj(a.ig) || {}, r = paNum(s.reach != null ? s.reach : ig.reach);
      put("mReach", r == null ? null : num(r));
      put("paSaved", paN(ig.saved));
      put("paShares", paN(ig.shares));
    }
    return o.join(" · ") || "—";
  }
  function apTable(list, yc) {
    var ps = list.filter(function (p) { return p.platform === "youtube" || p.platform === "instagram"; });
    if (!ps.length) return el("p", { class: "meta", text: t("apNone") });
    var rows = ps.map(function (p) {
      var cap = (p.caption || "").split("\n")[0], ch = apChip(p, yc);
      return el("tr", null, [el("td", null, el("a", { class: "apl", href: "#post-" + p.id }, [pThumb(p, false), el("span", { class: "apc", dir: "auto", text: cap || t("pNoCap") })])),
        el("td", { class: "apf", text: PL[p.platform] }), el("td", { class: "apn apd", text: day(p.date) }), el("td", { class: "apn apv", text: apNums(p) }),
        el("td", { class: "apb", "data-l": t("apColDemo") }, el("span", { class: "badge " + ch[1], text: t(ch[0]) }))]);
    });
    return [el("div", { class: "tscroll" }, el("table", { class: "snaps aptab" }, [el("caption", { class: "vh", text: t("apPostH") }),
      el("thead", null, el("tr", null, ["audColPost", "apColPlat", "apColDate", "apColNums", "apColDemo"].map(function (k) { return el("th", { scope: "col", text: t(k) }); }))),
      el("tbody", null, rows)])), el("p", { class: "pnote", text: t("apNote") })];
  }
  function audPage() {
    // Ölçüm kapalıysa (409 disabled) hesap geneli boş durumda kalır; oturum düşünce (auth) hata render'a gider
    return Promise.all([BC.call("GET", "app/metrics").then(function (d) { return { d: d }; }, function (e) { if (e && e.code === "auth") throw e; return e && e.code === "disabled" ? {} : { err: e }; }), pSync()]).then(function (all) {
      var md = all[0].d && all[0].d.metrics, acc = md && md.mode === "live" && Array.isArray(md.accounts)
        ? md.accounts.filter(function (a) { return a && AUD_P[a.platform] && a.source !== "none" && a.source !== "sample"; }) : [];
      var tot = all[0].err ? failLine(all[0].err, function () { render(true); })
        : acc.length ? [acc.map(function (a) {
            var re = a.platform === "youtube" && !audHas(a) && (!a.audience || !a.audience.reason || a.audience.reason === "no_scope");
            return el("div", { class: "audacc" }, [el("div", { class: "pmeta" }, el("b", { text: PL[a.platform] + (a.handle ? " · " + a.handle : "") })), audBox(a, "page"), a.platform === "youtube" ? paChBars(a) : null,
              re ? el("div", { class: "row-b" }, el("a", { class: "btn sm sec", href: "#profile", text: t("audReconHint"), onclick: function () { SOC_GO = true; } })) : null]);
          }), acc.some(function (a) { return a.platform !== "linkedin" && audHas(a); }) ? el("p", { class: "meta", text: t("audProNote") }) : null]
        : empty(t("audNoAcc"), el("a", { class: "btn sm", href: "#profile", text: t("nProfile"), onclick: function () { SOC_GO = true; } }), { ic: "user" });
      var d = pData(), yc = acc.filter(function (a) { return a.platform === "youtube"; })[0];
      var per = apTable(PS.srv && !d.sample ? d.list : [], yc);
      return [phd(t("nAudience"), t("audLead")),
        el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("audTotH") })), el("div", { class: "cb" }, tot)]),
        el("section", { class: "card ust16" }, [el("div", { class: "ch" }, el("h2", { text: t("apPostH") })), el("div", { class: "cb" }, per)])];
    });
  }
  // Influencer tam profili (#creator-<id>, marka/ajans): hesap ölçümleri, son 9 gönderi, kampanyaya ekle/çıkar.
  // app/creators/:id/posts ve app/campaigns/:id/posts 404 verirse örnek gönderiler gösterilir; eklemeler yalnız bu tarayıcıda tutulur.
  var CR = { camp: 0 };
  function crSoft(p) { return p.then(function (d) { return { d: d }; }, function (e) { if (e && e.code === "auth") throw e; return { e: e }; }); }
  function crMissing(e) { return !!e && (e.status === 404 || e.status === 405 || e.code === "unavailable"); }
  // Yerel modda eklenen gönderi, gönderi kaydına (pKey) yazılır: creator_id + src_post ile bulunur, kampanyalar gönderinin alanıdır
  function crFind(list, cr, pid) { return list.filter(function (q) { return q.creator_id === cr && q.src_post === pid; })[0]; }
  function crIn(cid, cr) {
    var o = {};
    pLoad().forEach(function (q) { if (q.creator_id === cr && Array.isArray(q.campaigns) && q.campaigns.indexOf(cid) >= 0) o[q.src_post] = 1; });
    return o;
  }
  function crPut(list, cid, x, p, on) {
    var cr = String(x.id), q = crFind(list, cr, p.id);
    if (on) {
      if (!q) {
        var snap = { at: isoDay(new Date()) };
        PMETS.forEach(function (m) { if (typeof p[m] === "number") snap[m] = p[m]; });
        q = { id: newId(), url: p.url || "", platform: p.platform, type: p.type, date: p.date || snap.at, caption: p.caption || "", thumb: p.thumb || "", snaps: [snap], creator_id: cr, src_post: p.id, campaigns: [] };
        list.push(q);
      }
      if (!Array.isArray(q.campaigns)) q.campaigns = [];
      if (q.campaigns.indexOf(cid) < 0) q.campaigns.push(cid);
      return list;
    }
    if (!q) return list;
    q.campaigns = (Array.isArray(q.campaigns) ? q.campaigns : []).filter(function (c) { return c !== cid; });
    return q.campaigns.length ? list : list.filter(function (y) { return y !== q; });
  }
  // Eski "bc-cposts-<uid>-<cid>" anahtarı (girdi "creator:post"): bu sayfadaki gönderiler bir kez taşınır, boşalan anahtar silinir
  function crMigrate(x, posts) {
    try {
      var pre = "bc-cposts-" + U.id + "-", keys = [], list = pLoad(), moved = 0;
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0) keys.push(k); }
      keys.forEach(function (k) {
        var cid = +k.slice(pre.length), v = JSON.parse(localStorage.getItem(k) || "[]");
        if (!Array.isArray(v) || !(cid > 0)) { localStorage.removeItem(k); return; }
        var rest = v.filter(function (e) {
          var j = typeof e === "string" ? e.indexOf(":") : -1, p = j > 0 && e.slice(0, j) === String(x.id) ? posts.filter(function (y) { return y.id === e.slice(j + 1); })[0] : null;
          if (!p) return typeof e === "string";
          list = crPut(list, cid, x, p, true); moved++; return false;
        });
        if (moved && !pStore(list)) return;
        if (rest.length) localStorage.setItem(k, JSON.stringify(rest)); else localStorage.removeItem(k);
      });
    } catch (e) { /* depolama kapalı: taşıma yok */ }
  }
  function crSample(x) {
    var r = rng("cposts:" + x.id), pl = (x.platforms || []).map(function (p) { return p.platform; }).filter(function (p) { return p === "instagram" || p === "tiktok" || p === "youtube"; });
    if (!pl.length) pl = ["instagram"];
    var caps = L === "tr" ? ["Yeni sezon favorilerim", "Bir günüm, baştan sona", "Sorularınızı yanıtladım", "Kamera arkası", "Beş dakikada pratik tarif", "Haftanın keşifleri"]
      : ["My new season favourites", "A day in my life", "Answering your questions", "Behind the scenes", "A quick five-minute recipe", "This week's finds"];
    var out = [];
    for (var i = 0; i < 9; i++) {
      var p = pl[Math.floor(r() * pl.length)], type = p === "instagram" ? ["photo", "reel", "carousel"][Math.floor(r() * 3)] : "video", reach = Math.round(2000 + r() * 40000);
      out.push({ id: "c" + i, url: "", platform: p, type: type, date: isoDay(new Date(Date.now() - (1 + i * 5 + Math.floor(r() * 4)) * 864e5)), caption: caps[i % caps.length], thumb: "", verified: false,
        likes: Math.round(reach * (0.03 + r() * 0.06)), comments: Math.round(reach * (0.002 + r() * 0.01)), views: type === "photo" || type === "carousel" ? null : Math.round(reach * (1.1 + r() * 0.8)), reach: reach });
    }
    return out;
  }
  // API gönderisi: bilinmeyen alanlar atılır, geçersiz sayılar boş sayılır
  function crPost(p, i) {
    var n = function (v) { return typeof v === "number" && v >= 0 && isFinite(v) ? Math.round(v) : null; };
    return { id: String(p.id != null ? p.id : "p" + i).slice(0, 40), url: URL_RE.test(p.url || "") ? p.url : "", platform: PL[p.platform] ? p.platform : "instagram",
      type: PTYPES.indexOf(p.type) >= 0 ? p.type : "photo", date: okDay(String(p.date || "").slice(0, 10)) ? String(p.date).slice(0, 10) : "", caption: (p.platform === "linkedin" ? liText(String(p.caption || "")) : String(p.caption || "")).slice(0, 300),
      thumb: okThumb(p.thumb) ? p.thumb : "", verified: p.verified === true || p.source === "oauth", likes: n(p.likes), comments: n(p.comments), views: n(p.views), reach: n(p.reach) };
  }
  function crAccounts(m, x) {
    var acc = m && m.metrics && Array.isArray(m.metrics.accounts) ? m.metrics.accounts : null, sample = !acc || m.metrics.mode !== "live";
    if (!acc) acc = (x.platforms || []).map(function (p) { return { platform: p.platform, handle: p.handle, followers: p.followers > 0 ? p.followers : null }; });
    acc = acc.filter(function (a) { return a && PL[a.platform]; });
    if (!acc.length) return el("p", { class: "meta", text: t("drNoPlat") });
    return el("ul", { class: "cacc" }, acc.map(function (a) {
      // metList'in ilki hep takipçi; paylaşım yoksa yalnız takipçi + "Henüz paylaşım yok"
      var none = noPosts(a), keys = none ? metList(a).slice(0, 1) : metList(a);
      return el("li", null, [el("div", { class: "pmeta" }, [el("b", { text: PL[a.platform] + (a.handle ? " · " + a.handle : "") }), sample ? el("span", { class: "badge b-sample", text: t("socSample") }) : null]),
        el("div", { class: "pmeta" }, keys.map(function (k) {
          return el("span", null, [el("b", { text: typeof k[1] === "number" ? short(k[1]) : "—" }), " " + t(k[0])]);
        }).concat(none ? [el("span", { text: t("socNoPosts") })] : []))]);
    }));
  }
  function creator(r) {
    var id = r.id;
    return Promise.all([BC.call("GET", "app/influencers"), crSoft(BC.call("GET", "app/campaigns")), crSoft(BC.call("GET", "app/metrics/" + encodeURIComponent(id))),
      crSoft(BC.call("GET", "app/creators/" + encodeURIComponent(id) + "/posts"))]).then(function (res) {
      var x = ((res[0] && res[0].influencers) || []).filter(function (y) { return String(y.id) === id; })[0];
      if (!x) return [back("#discover", "crBack"), el("h1", { text: t("nDiscover") }), empty(t("crNone"), el("a", { class: "btn sm sec", href: "#discover", text: t("crBack") }), { ic: "user" })];
      x.platforms = x.platforms || [];
      var camps = res[1].d && res[1].d.campaigns || [], open = camps.filter(function (c) { return c.status === "open"; });
      var pr = res[3], sample = !pr.d || !Array.isArray(pr.d.posts), perr = pr.e && !crMissing(pr.e) ? pr.e : null;
      var list = sample ? (perr ? [] : crSample(x)) : pr.d.posts.slice(0, 9).map(crPost);
      if (!open.some(function (c) { return c.id === CR.camp; })) CR.camp = open.length ? open[0].id : 0;
      var local = sample, added = {}, msg = el("p", { class: "ok", role: "status" }), err = note();
      function load() { added = CR.camp ? crIn(CR.camp, String(x.id)) : {}; }
      var sel = open.length ? el("select", { onchange: function () { CR.camp = +sel.value; load(); paint(); } }, open.map(function (c) { return el("option", { value: String(c.id), text: c.title }); })) : null;
      if (sel) sel.value = String(CR.camp);
      var grid = el("ul", { class: "pgrid cgrid" });
      function toggle(p, btn) {
        var on = !!added[p.id], cid = CR.camp;
        say(err, ""); msg.textContent = "";
        function done() {
          if (!pStore(crPut(pLoad(), cid, x, p, !on))) { busy(btn, false); say(err, t("pFull")); return; }
          load(); paint(); msg.textContent = t(on ? "crRemoved" : "crAdded");
          var b = grid.querySelector('[data-cp="' + CSS.escape(p.id) + '"]'); if (b) b.focus();
        }
        if (local) return done();
        busy(btn, true);
        var path = "app/campaigns/" + cid + "/posts";
        (on ? BC.call("DELETE", path + "/" + encodeURIComponent(p.id)) : BC.call("POST", path, { creator_id: x.id, post_id: p.id, url: p.url || null })).then(done, function (e) {
          if (crMissing(e)) { local = true; return done(); }
          busy(btn, false); say(err, BC.msg(e.code));
        });
      }
      function card(p) {
        var on = !!added[p.id], s = { likes: p.likes, comments: p.comments, views: p.views, reach: p.reach };
        var btn = CR.camp ? el("button", { type: "button", class: on ? "btn sm sec" : "btn sm", "data-cp": p.id, "aria-pressed": String(on), "aria-label": t(on ? "crRemove" : "crAdd") + ": " + (p.caption || pLabel(p)), text: t(on ? "crRemove" : "crAdd") }) : null;
        if (btn) btn.addEventListener("click", function () { toggle(p, btn); });
        return el("li", { class: "pcard" }, [pThumb(p, sample),
          el("div", { class: "pbody" }, [el("p", { class: "pcap", dir: "auto", text: p.caption || t("pNoCap") }),
            el("div", { class: "pmeta" }, [el("span", { text: t("pt_" + p.type) }), p.date ? el("span", { text: day(p.date) }) : null, p.verified ? el("span", { class: "badge b-ok", text: t("crVerified") }) : null]),
            el("div", { class: "pmeta" }, [pMetric(p.likes, "mLikes"), pMetric(p.comments, "mComments"), el("span", null, [el("b", { text: pct(erOf(s)) }), " ER"])]),
            el("div", { class: "pact" }, [btn, p.url ? el("a", { class: "ghost sm", href: p.url, target: "_blank", rel: "noopener noreferrer nofollow", text: t("crOpenPost") }) : null])])]);
      }
      function paint() { grid.replaceChildren.apply(grid, list.map(card)); }
      crMigrate(x, list); load(); paint();
      return [back("#discover", "crBack"), el("h1", { text: x.name }),
        x.city || x.bio ? el("p", { class: "lead" }, [x.city ? x.city : null, x.city && x.bio ? " · " : null, x.bio || null]) : null, chips(x.niches),
        el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("crAccounts") })), el("div", { class: "cb" }, [crAccounts(res[2].d, x), crAudience(res[2].d)])]),
        el("section", { class: "card" }, [el("div", { class: "ch" }, el("h2", { text: t("crPosts") })), el("div", { class: "cb" }, [
          sample && !perr ? el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("crSampleBadge") }), " ", t("crSampleNote")]) : null,
          open.length ? el("div", { class: "f ctarget" }, fld("cr-camp", t("crTarget"), sel)) : el("p", { class: "meta" }, [t("needOpen") + " ", el("a", { class: "lk44", href: "#new", text: t("doNew") })]),
          msg, err, perr ? failLine(perr, function () { render(); }) : list.length ? grid : el("p", { class: "meta", text: t("crNoPosts") }),
          el("p", { class: "pnote", text: t("pErNote") })])])];
    });
  }

  // Bildirimler: app/notifications 404 verirse rol bazlı örnek liste. Okundu bilgisi bu tarayıcıda (bc-notif-read-<id>); sunucu "read" verirse o da sayılır.
  // Menüdeki sayı yalnız bu ekran açıldıktan sonra görünür (ek istek yok).
  var NF = { unread: 0 };
  function nfKey() { return "bc-notif-read-" + U.id; }
  function nfRead() { try { var o = JSON.parse(localStorage.getItem(nfKey()) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function nfSave(o) { try { localStorage.setItem(nfKey(), JSON.stringify(o)); } catch (e) {} }
  function nfPaint() {
    [$("ntf")].forEach(function (b) {
      label(b, "bell", t("nNotif"));
      // Rozet görsel; ekran okuyucu "Bildirimler, 3 okunmamış" duyar ("Bildirimler 3" değil)
      if (NF.unread) add(b, [el("span", { class: "cnt", "aria-hidden": "true", text: NF.unread > 99 ? "99+" : String(NF.unread) }), el("span", { class: "vh", text: ", " + t("nfUnread", num(NF.unread)) })]);
    });
  }
  var NF_KIND = { apply: ["inbox", "info"], content: ["eye", "warn"], view: ["eye", "info"], invite: ["send", "accent"], accepted: ["check", "ok"], metrics: ["image", "info"] };
  function nfSample() {
    var now = Date.now(), at = function (hr) { return new Date(now - hr * 36e5).toISOString().slice(0, 19).replace("T", " "); };
    return (isOwner() ? [["s1", "apply", "nfSApply", "#campaigns", 2], ["s2", "content", "nfSContent", "#campaigns", 20], ["s3", "view", "nfSView", "#campaigns", 50]]
      : [["s1", "invite", "nfSInvite", "#applications", 3], ["s2", "accepted", "nfSAccepted", "#applications", 26], ["s3", "metrics", "nfSMetrics", "#posts", 72]])
      .map(function (x) { return { id: x[0], kind: x[1], text: t(x[2]), link: x[3], at: at(x[4]) }; });
  }
  function ago(s) {
    var d = new Date(String(s || "").replace(" ", "T") + "Z"), sec = (d - Date.now()) / 1000;
    if (isNaN(d)) return "";
    if (sec < -7 * 864e2) return when(s);
    var u = [["day", 864e2], ["hour", 3600], ["minute", 60]].filter(function (x) { return Math.abs(sec) >= x[1]; })[0] || ["minute", 60];
    try { return new Intl.RelativeTimeFormat(locale(), { numeric: "auto" }).format(Math.round(sec / u[1]), u[0]); } catch (e) { return when(s); }
  }
  function notifications() {
    return BC.call("GET", "app/notifications").then(function (d) { return { list: (d && d.notifications) || [] }; }, function (e) {
      if (crMissing(e)) return { list: nfSample(), sample: true };
      throw e;
    }).then(function (r) {
      var rd = nfRead(), box = el("div");
      var list = r.list.filter(function (x) { return x && x.id != null && x.text; });
      function un(x) { return !x.read && !rd[x.id]; }
      function mark(x) { rd[x.id] = 1; nfSave(rd); }
      function draw() {
        var n = list.filter(un).length, row;
        NF.unread = n; nfPaint();
        box.textContent = "";
        add(box, [el("div", { class: "nfhead" }, [el("p", { class: "meta", "aria-live": "polite", text: n ? t("nfUnread").replace("{n}", num(n)) : t("nfAllRead") }),
          n ? el("button", { type: "button", class: "ghost", text: t("nfMarkAll"), onclick: function () { list.forEach(mark); draw(); var h = view.querySelector("h1"); if (h) { h.tabIndex = -1; h.focus(); } } }) : null]),
          list.length ? el("ul", { class: "inbox nf" }, list.map(function (x) {
            var k = NF_KIND[x.kind] || ["bell", "accent"], href = /^#[a-z0-9-]{1,40}$/.test(x.link || "") ? x.link : null;
            var kids = [el("span", { class: "ic " + k[1] }, ic(k[0])), el("span", { class: "tx" }, [el("b", { text: String(x.text) }), el("span", { text: ago(x.at) })]),
              un(x) ? el("span", { class: "dot", role: "img", "aria-label": t("nfNew") }) : null];
            row = href ? el("a", { class: "nfa", href: href, onclick: function () { mark(x); } }, kids) : el("div", { class: "nfa" }, kids);
            return el("li", { class: un(x) ? "un" : null }, row);
          })) : empty(t("nfNone"), null, { ic: "bell", ti: "esNfT" })]);
      }
      draw();
      return [phd(t("nNotif"), t("nfLead")),
        r.sample ? el("p", { class: "meta" }, [el("span", { class: "badge b-sample", text: t("crSampleBadge") }), " ", t("nfSampleNote")]) : null, box];
    });
  }

  // Yönetim (#admin, yalnız auth/me admin: true): kullanıcılar ve elle düzeltme yetkisi, elle değişiklik kaydı, senkron durumu, Meta silme istekleri.
  // Sunucu yönetici olmayana 404 döner; o zaman yalnız "yöneticiler içindir" notu kalır. Kimlikler URL'ye yalnız rakam/[a-z0-9] olarak girer
  var AD = { tab: "users", src: "", q: "" };
  var AD_TABS = [["users", "admUsers"], ["edits", "admEdits"], ["syncs", "admSyncs"], ["meta", "admMeta"]];
  function admList(d, k) { return d && Array.isArray(d[k]) ? d[k].filter(function (x) { return x && typeof x === "object"; }) : []; }
  function admId(v) { return /^\d{1,15}$/.test(String(v)) ? String(v) : ""; }
  function admTs(s) {
    var x = String(s || "").replace(" ", "T");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(x)) return "";
    var d = new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(x) ? x : x + "Z");
    return isNaN(d) ? "" : d.toLocaleString(locale(), { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function admDash() { return el("span", { class: "muted", text: "—" }); }
  // E-posta: dar sütunda "@" önünden kırılır
  function admEm(v, tag) { var s = String(v || ""), i = s.indexOf("@"); return s ? el(tag || "span", null, i > 0 ? [s.slice(0, i), el("wbr"), s.slice(i)] : s) : ""; }
  function admTd(v, cls) { return el("td", { class: cls || null }, v === "" || v == null ? admDash() : v); }
  // heads: [metin, sınıf, gizli başlık mı]
  function admTable(cap, heads, rows) {
    return el("div", { class: "tscroll", role: "region", tabindex: "0", "aria-label": cap }, el("table", { class: "snaps adt" }, [el("caption", { class: "vh", text: cap }),
      el("thead", null, el("tr", null, heads.map(function (h) { return el("th", { scope: "col", class: h[1] || null }, h[2] ? el("span", { class: "vh", text: h[0] }) : h[0]); }))),
      el("tbody", null, rows)]));
  }
  // Yetki geçmişi (perm_log, en yeni önce): kim, kime, verildi/geri alındı, ne zaman
  function admPlog(list) {
    if (!list.length) return el("div", { class: "cb" }, empty(t("admPlogNone"), null, { ic: "shield" }));
    return admTable(t("admPlog"), [[t("admTime")], [t("admWho")], [t("admUser")], [t("admPermC")], [t("admAct")]], list.map(function (x) {
      var on = x.granted === 1 || x.granted === true, pm = D[L]["perm_" + x.perm] != null ? t("perm_" + x.perm) : String(x.perm || "");
      return el("tr", null, [admTd(admTs(x.at)), admTd(admEm(x.actor_email), "em"), admTd(admEm(x.email), "em"), admTd(pm),
        admTd(el("span", { class: "badge " + (on ? "b-ok" : "b-slate"), text: t(on ? "admGranted" : "admRevoked") }))]);
    }));
  }
  // Kullanıcılar: elle düzeltme yetkisi anahtarı yerinde değişir; hata olursa eski hâline döner ve hata satırı gösterilir.
  // cur(): güncel yönetim verisi (düzeltme sonrası tazelenmiş olabilir); başarılı değişiklik geçmişin başına yerelde eklenir
  function admUsers(d, slot, open, cur) {
    var lbox = el("div");
    function drawLog() { lbox.replaceChildren(admPlog(admList(cur(), "perm_log"))); }
    drawLog();
    var log = el("div", { class: "adlog" }, [el("div", { class: "ch" }, el("h2", { text: t("admPlog") })), lbox]);
    var list = admList(d, "users");
    if (!list.length) return el("div", null, [el("div", { class: "cb" }, empty(t("admEmpty"), null, { ic: "user" })), log]);
    var rows = list.map(function (u) {
      var id = admId(u.id), em = String(u.email || ""), sw = null, see = null;
      if (u.admin === true) sw = el("span", { class: "badge b-ok", text: t("admAdmin") });
      else if (id) {
        var lb = el("span", { "aria-hidden": "true" });
        sw = el("button", { type: "button", class: "asw", "aria-label": t("admPermL", em || id) }, [el("span", { class: "tk", "aria-hidden": "true" }), lb]);
        var set = function (on) { sw.setAttribute("aria-pressed", String(on)); lb.textContent = t(on ? "admOn" : "admOff"); };
        set(Array.isArray(u.perms) && u.perms.indexOf("edit_metrics") >= 0);
        sw.addEventListener("click", function () {
          if (sw.getAttribute("aria-busy") === "true") return;
          var was = sw.getAttribute("aria-pressed") === "true";
          slot.textContent = ""; set(!was); sw.setAttribute("aria-busy", "true");
          BC.call("POST", "app/admin/" + id + "/perm", { perm: "edit_metrics", on: !was }).then(function (r) {
            u.perms = r && Array.isArray(r.perms) ? r.perms : !was ? ["edit_metrics"] : [];
            var now = u.perms.indexOf("edit_metrics") >= 0, dd = cur();
            set(now);
            admList(dd, "users").forEach(function (x) { if (admId(x.id) === id) x.perms = u.perms; });
            // Sunucu yalnız durum gerçekten değişince kayıt yazar; burada da öyle
            if (now !== was) {
              dd.perm_log = [{ at: new Date().toISOString(), actor_id: U.id, actor_email: U.email, user_id: u.id, email: em, perm: "edit_metrics", granted: now ? 1 : 0 }].concat(admList(dd, "perm_log"));
              drawLog();
            }
          }, function (e) {
            set(was);
            if (e && e.code === "auth") return;
            slot.replaceChildren(failLine(e, function () { slot.textContent = ""; sw.focus(); sw.click(); }));
          }).then(function () { sw.removeAttribute("aria-busy"); });
        });
      }
      if (id && u.posts > 0) {
        see = el("button", { type: "button", class: "ghost", "data-uid": id, "aria-label": t("admSeeL", em || id), text: t("admSee") });
        see.addEventListener("click", function () { open(u, id, see); });
      }
      var role = D[L]["role_" + u.role] != null ? t("role_" + u.role) : String(u.role || "");
      var nm = String(u.name || "");
      return el("tr", null, [el("td", { class: "em" }, [em ? admEm(em, "div") : admDash(), nm ? el("div", { class: "muted", text: nm }) : null]),
        admTd(sw), admTd(num(u.posts), "nr"), admTd(see), admTd(num(u.conns), "nr"), admTd(role), admTd(when(u.created_at)), admTd(admTs(u.last_login))]);
    });
    // Sık kullanılanlar (yetki, gönderiler) önde: dar ekranda kaydırmadan görünür
    return el("div", null, [admTable(t("admUsers"), [[t("admUser")], [t("admPerm")], [t("admPosts"), "nr"], [t("admSee"), "", true], [t("admConns"), "nr"], [t("admRole")], [t("admJoined")], [t("admLast")]], rows), log]);
  }
  // Kullanıcının gönderileri: her gönderi açılır bir satır, içinde o günün ölçümünü düzeltme formu (boş alan olduğu gibi kalır)
  function admPostRow(p, done) {
    var s = lastSnap(p) || null, pre = "ad-" + p.id + "-", cap = (p.caption || "").split("\n")[0];
    var at = el("input", { type: "date", required: true, max: isoDay(new Date()), value: s ? s.at : isoDay(new Date()) });
    var mi = pMetInputs(pre, s), msg = note(), ok = okNote(), sb = el("button", { type: "submit", class: "btn", text: t("pSave") });
    function fill(x) { PMETS.forEach(function (m) { mi.ins[m].value = x && x[m] != null ? String(x[m]) : ""; }); }
    at.addEventListener("change", function () { fill(p.snaps.filter(function (y) { return y.at === at.value; })[0]); });
    var f = el("form", { class: "f adfix", "data-sk-noform": true, novalidate: true }, [
      el("div", { class: "grid2" }, el("div", null, fld(pre + "at", t("pSnapAt"), at, t("admFixHint")))),
      p.synced ? el("p", { class: "pnote adsh", id: pre + "sh" }, [ic("refresh"), el("span", { text: t("admSyncHint") })]) : null, mi.box, msg, ok, el("div", { class: "row-b" }, sb)]);
    if (p.synced) at.setAttribute("aria-describedby", pre + "sh");
    f.addEventListener("submit", function (e) {
      e.preventDefault(); say(msg, ""); say(ok, "");
      if (!okDay(at.value)) { say(msg, t("pBadDate")); at.focus(); return; }
      var m = pReadMets(mi.ins), body = { at: at.value }, n = 0;
      if (!m) { say(msg, t("pBadNum")); return; }
      PMETS.forEach(function (k) { if (m[k] != null) { body[k] = m[k]; n++; } });
      if (!n) { say(msg, t("admOneMet")); mi.ins[PMETS[0]].focus(); return; }
      busy(sb, true);
      BC.call("POST", "app/admin/" + p.id + "/snap", body).then(function (r) {
        busy(sb, false);
        // changed: null = kayıt tablosu yok, sayı bilinmiyor; kaydedildi sayılır ve liste tazelenir (0 dışında hep tazelenir)
        var c = r && Number.isInteger(r.changed) ? r.changed : null, sn = r && r.snap;
        if (sn && sn.at === body.at) {
          var o = { at: sn.at };
          PMETS.forEach(function (k) { o[k] = Number.isInteger(sn[k]) && sn[k] >= 0 ? sn[k] : null; });
          p.snaps = p.snaps.filter(function (x) { return x.at !== o.at; }).concat(o).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
          fill(o);
        }
        say(ok, t("admSaved") + (c == null ? "" : " " + (c > 0 ? t("admChanged", num(c)) : t("admNoChange"))));
        if (c !== 0) done();
      }, function (e) { busy(sb, false); if (!e || e.code !== "auth") say(msg, pErr(e)); });
    });
    var link = /^https?:\/\//i.test(p.url || "") ? el("p", { class: "meta bosluk0" }, el("a", { class: "clink", href: p.url, target: "_blank", rel: "noopener noreferrer" }, [ic("link"), t("pdOpen")])) : null;
    return el("details", { class: "pd adp" }, [el("summary", null, el("span", { class: "adc" }, [pLabel(p), cap ? el("span", { class: "muted", dir: "auto", text: " · " + cap }) : null])),
      el("div", { class: "ic-alt16" }, [link, f])]);
  }
  function admPosts(u, id, holder, from, done) {
    var h = el("h2", { tabindex: "-1", text: t("admPostsOf", u.email || u.name || id) }), body = el("div", { class: "cb" });
    var close = el("button", { type: "button", class: "ghost", text: t("admHide"), onclick: function () {
      holder.textContent = "";
      var b = from && from.isConnected ? from : view.querySelector('[data-uid="' + id + '"]');
      if (b) b.focus();
    } });
    holder.replaceChildren(el("section", { class: "card adpc ust16" }, [el("div", { class: "ch" }, [h, close]), body]));
    h.focus();
    function load() {
      body.replaceChildren(el("p", { class: "meta bosluk0", role: "status", text: t("loading") }));
      BC.call("GET", "app/admin/" + id + "/posts").then(function (r) {
        if (!h.isConnected) return;
        var ps = (r && Array.isArray(r.posts) ? r.posts : []).map(pSrvPost).filter(function (p) { return admId(p.id); });
        body.replaceChildren(ps.length ? el("div", null, ps.map(function (p) { return admPostRow(p, done); })) : el("p", { class: "meta bosluk0", text: t("admNoPosts") }));
      }, function (e) { if (h.isConnected && (!e || e.code !== "auth")) body.replaceChildren(failLine(e, load)); });
    }
    load();
  }
  // Elle değişiklikler: kaynak çipleri ve e-postada arama (değiştiren ya da gönderi sahibi)
  function admEdits(d) {
    var list = admList(d, "edits"), box = el("div");
    var chips = el("div", { class: "qd adq", role: "group", "aria-label": t("admSrc") }, [["", "cAll"], ["manual", "src_manual"], ["import", "src_import"], ["admin", "src_admin"]].map(function (x) {
      return el("button", { type: "button", "aria-pressed": String(AD.src === x[0]), "data-src": x[0], text: t(x[1]), onclick: function () { AD.src = x[0]; mark(); draw(); } });
    }));
    var q = el("input", { type: "search", maxlength: 80, placeholder: t("admQ"), "aria-label": t("admQ"), value: AD.q });
    q.addEventListener("input", function () { AD.q = q.value.trim(); draw(); });
    function mark() { chips.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-src") === AD.src)); }); }
    function post(x) {
      var url = /^https?:\/\//i.test(x.url || "") ? x.url : "", host = "";
      try { host = url ? new URL(url).hostname.replace(/^www\./, "") : ""; } catch (e) { host = ""; }
      var name = PL[x.platform] || host || "—", gone = x.post_id == null ? el("span", { class: "muted", text: " · " + t("admDeleted") }) : null;
      return [url ? el("a", { href: url, target: "_blank", rel: "noopener noreferrer", text: name }) : name, gone];
    }
    function val(v) { return Number.isInteger(v) ? num(v) : "—"; }
    function draw() {
      var qk = fold(AD.q), rows = list.filter(function (x) {
        return (!AD.src || x.source === AD.src) && (!qk || fold(x.actor_email).indexOf(qk) >= 0 || fold(x.owner_email).indexOf(qk) >= 0);
      });
      box.replaceChildren(rows.length ? admTable(t("admEdits"), [[t("admTime")], [t("admWho")], [t("admWhose")], [t("admPost")], [t("admDay")], [t("admField")], [t("admChange")], [t("admSrc")]],
        rows.map(function (x) {
          var src = D[L]["src_" + x.source] != null ? t("src_" + x.source) : String(x.source || "");
          return el("tr", null, [admTd(admTs(x.at)), admTd(admEm(x.actor_email), "em"), admTd(admEm(x.owner_email), "em"), el("td", null, post(x)), admTd(day(x.snap_at)),
            admTd(PMK[x.field] ? t(PMK[x.field]) : String(x.field || "")), admTd(val(x.before) + " → " + val(x.after)),
            admTd(src ? el("span", { class: "badge " + (x.source === "admin" ? "b-ok" : "b-slate"), text: src }) : "")]);
        }))
        : el("div", { class: "cb" }, empty(t(list.length ? "admNone" : "admEmpty"), list.length ? el("button", { type: "button", class: "ghost", text: t("pClear"), onclick: function () {
          AD.src = ""; AD.q = ""; q.value = ""; mark(); draw(); q.focus();
        } }) : null, { ic: list.length ? "search" : "list" })));
    }
    draw();
    return el("div", null, [el("div", { class: "toolbar f", role: "search" }, [chips, q]), box]);
  }
  function admSyncs(d) {
    var list = admList(d, "syncs");
    if (!list.length) return el("div", { class: "cb" }, empty(t("admEmpty"), null, { ic: "refresh" }));
    var cls = { connected: "b-ok", error: "b-danger", revoked: "b-slate" };
    return admTable(t("admSyncs"), [[t("admUser")], [t("admPlat")], [t("admAcc")], [t("admStatus")], [t("admConnAt")], [t("admUpd")], [t("admNext")], [t("admErr")]], list.map(function (x) {
      var st = String(x.status || "");
      return el("tr", null, [admTd(admEm(x.email), "em"), admTd(PL[x.platform] || String(x.platform || "")), admTd(String(x.handle || "")),
        admTd(st ? el("span", { class: "badge " + (cls[st] || "b-slate"), text: D[L]["ss_" + st] != null ? t("ss_" + st) : st }) : ""),
        admTd(admTs(x.connected_at)), admTd(admTs(x.updated_at)), admTd(admTs(x.next_sync_at)), admTd(String(x.error || ""), "wr")]);
    }));
  }
  function admMeta(d) {
    var list = admList(d, "meta");
    if (!list.length) return el("div", { class: "cb" }, empty(t("admEmpty"), null, { ic: "shield" }));
    return admTable(t("admMeta"), [[t("admTime")], [t("admKind")], [t("admCode")], [t("admMatched"), "nr"]], list.map(function (x) {
      return el("tr", null, [admTd(admTs(x.at)), admTd(D[L]["mk_" + x.kind] != null ? t("mk_" + x.kind) : String(x.kind || "")), admTd(String(x.code || "")), admTd(num(x.matched), "nr")]);
    }));
  }
  function adminView() {
    return BC.call("GET", "app/admin").then(function (d) {
      var slot = el("div", { class: "adm-msg" }), body = el("div"), posts = el("div");
      var tabs = el("div", { class: "tabs ul", role: "group", "aria-label": t("admTabs") }, AD_TABS.map(function (x) {
        var b = el("button", { type: "button", "aria-pressed": String(AD.tab === x[0]), "data-tab": x[0] }, [t(x[1]) + " ", el("span", { class: "n" })]);
        b.addEventListener("click", function () {
          AD.tab = x[0];
          tabs.querySelectorAll("button").forEach(function (y) { y.setAttribute("aria-pressed", String(y.getAttribute("data-tab") === AD.tab)); });
          paint();
        });
        return b;
      }));
      function counts() { tabs.querySelectorAll("button").forEach(function (b) { b.querySelector(".n").textContent = num(admList(d, b.getAttribute("data-tab")).length); }); }
      // Düzeltme kaydedilince liste ve sayılar sessizce tazelenir (açık sekme yeniden çizilmez, odak yerinde kalır)
      function done() { BC.call("GET", "app/admin").then(function (nd) { d = nd; counts(); }, function () {}); }
      function open(u, id, from) { admPosts(u, id, posts, from, done); }
      function paint() {
        slot.textContent = ""; posts.hidden = AD.tab !== "users";
        body.replaceChildren(AD.tab === "edits" ? admEdits(d) : AD.tab === "syncs" ? admSyncs(d) : AD.tab === "meta" ? admMeta(d) : admUsers(d, slot, open, function () { return d; }));
      }
      counts(); paint();
      return [phd(t("nAdmin"), t("admLead")),
        el("section", { class: "card flush" }, [tabs, slot, body]), posts];
    }, function (e) {
      if (e && e.status === 404) return [el("div", { class: "ph" }, el("div", null, el("h1", { text: t("nAdmin") }))), empty(t("admOnly"), null, { ic: "shield" })];
      throw e;
    });
  }
  var VIEWS = { overview: overview, campaigns: campaigns, "new": newCampaign, campaign: campaign, discover: discover, applications: applications, profile: profile, settings: settings, notifications: notifications, posts: posts, post: post, audience: audPage, creator: creator, admin: adminView };

  // Üst çubuk ve alt bilgi metinleri, dil düğmesi
  function initials(s) {
    var w = String(s || "").trim().split(/\s+/).filter(Boolean);
    return ((w[0] || "?").charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : "")).toLocaleUpperCase(locale());
  }
  function paintWho() {
    var p = U.profile || {}, r = t("role_" + U.role) + (p.company ? " · " + p.company : ""), ini = initials(U.name);
    $("who").textContent = U.name;
    $("role").textContent = r;
    if ($("em")) $("em").textContent = U.email || "";
    ["av", "av3"].forEach(function (id) { $(id).textContent = ini; });
  }
  // Onay iletişimi: kit (ck.onayla) yüklenemezse tarayıcı onayına düşer; eylem yine sorulur, sessizce kaybolmaz
  function onay(o) {
    if (window.ck && ck.onayla) return ck.onayla(o);
    return new Promise(function (bitti) {
      var d = el("dialog", { class: "onb", role: "alertdialog", "aria-labelledby": "onay-t", "aria-describedby": o.metin ? "onay-m" : null });
      var hayir = el("button", { type: "button", class: "btn sec", text: o.iptal || t("cancel"), onclick: function () { d.close("hayir"); } });
      var evet = el("button", { type: "button", class: o.tehlike ? "btn bad" : "btn", text: o.tamam || "OK", onclick: function () { d.close("evet"); } });
      add(d, el("div", { class: "ow" }, [el("h2", { id: "onay-t", text: o.baslik }), o.metin ? el("p", { id: "onay-m", class: "muted", text: o.metin }) : null, el("div", { class: "of" }, [hayir, evet])]));
      d.addEventListener("close", function () { bitti(d.returnValue === "evet"); d.remove(); });
      document.body.appendChild(d); d.showModal(); hayir.focus();
    });
  }
  // label: simge + ad; dar menüde ad ipucu olarak görünsün diye data-ipucu da yazılır
  function label(n, icon, text) { n.textContent = ""; add(n, [ic(icon), el("span", { text: text })]); n.setAttribute("data-ipucu", text); }
  // Sales kabuğu: kalıcı yan menü + üst çubuk (sayfa adı, arama, avatar menüsü). Ray ipucu CSS ::after ile (kabuk.css).
  var html = document.documentElement, ray = window.matchMedia("(min-width: 860.02px) and (max-width: 1279.98px)");
  function menuDar() { return window.ckMenu ? ckMenu.darMi() : html.getAttribute("data-menu") === "dar"; }
  function chrome() {
    html.lang = L;
    $("atla").textContent = t("skip");
    menuBtn.replaceChildren(ic("menu"));
    menuBtn.setAttribute("aria-label", t("openMenu"));
    sideTog.replaceChildren(ic("x"));
    sideTog.setAttribute("aria-label", t("sheetClose"));
    label(outB, "logout", t("logout"));
    label($("help2"), "help", t("helpS"));
    nfPaint();
    label($("set"), "gear", t("nSettings"));
    if ($("adm2")) label($("adm2"), "shield", t("nAdmin"));
    $("copy").textContent = t("copy");
    $("help").textContent = t("help");
    $("group").setAttribute("aria-label", t("groupLabel"));
    nav.setAttribute("aria-label", t("navLabel"));
    benBtn.setAttribute("aria-label", t("acctMenu"));
    kTrig.replaceChildren(ic("search"), el("span", { class: "pal-bt", text: t("kTrig") }), el("kbd", { class: "kb ck-kbd", "aria-hidden": "true", text: mac ? "⌘K" : "Ctrl K" }));
    kTrig.setAttribute("aria-label", t("kTrig"));
    kTrig.setAttribute("aria-keyshortcuts", mac ? "Meta+K" : "Control+K");
    // Avatar menüsünde tema seçici (Sales kalıbı): kit ckTema'ya bağlı; dil değişince yeniden kurulur
    var mt = $("menuTema");
    if (mt && mt.dataset.dil !== L) {
      mt.dataset.dil = L;
      mt.replaceChildren.apply(mt, seg(t("setTheme"), [["acik", t("thLight")], ["koyu", t("thDark")], ["sistem", t("thSys")]], window.ckTema ? window.ckTema.al() : "sistem", null, true));
      if (window.ck && ck.baslat) ck.baslat(mt);
    }
    darEtiket();
    if (U) paintWho();
  }
  // Daralt düğmesi: ≥1280'de menüyü raya alır/genişletir (kalıcı, ckMenu); 861–1279'da ray varsayılan, düğme menüyü üstte açar/kapatır.
  // Ad duruma göre değişir ("Menüyü daralt" ↔ "Menüyü genişlet"); aria-expanded menünün açık olup olmadığını söyler.
  function darEtiket() {
    var acik = ray.matches ? html.getAttribute("data-ray") === "acik" : !menuDar();
    var ad = ray.matches ? (acik ? t("sheetClose") : t("expand")) : (acik ? t("collapse") : t("expand"));
    daralt.replaceChildren(el("span", { class: "ni" }, ic("side")), el("span", { class: "lb", text: ad }), el("kbd", { class: "dar-k ck-kbd", "aria-hidden": "true", text: "[" }));
    daralt.setAttribute("aria-label", ad);
    daralt.setAttribute("data-ipucu", ad + t("shortcut"));
    daralt.setAttribute("aria-expanded", acik ? "true" : "false");
  }
  // Üstte açılan menü (ray açık ya da mobil çekmece): içerik inert, perde görünür, Esc/perde/sayfa değişimi kapatır
  var frame = shell.querySelector(".frame"), menuBy = null;
  function ustAcik() { return html.getAttribute("data-ray") === "acik" || shell.classList.contains("open"); }
  function ustMenu(on, by) {
    if (on === ustAcik()) return;
    if (ray.matches) { if (on) html.setAttribute("data-ray", "acik"); else html.removeAttribute("data-ray"); }
    else { shell.classList.toggle("open", on); menuBtn.setAttribute("aria-expanded", on ? "true" : "false"); }
    frame.toggleAttribute("inert", on);
    darEtiket();
    if (on) { menuBy = by || null; (mob.matches ? sideTog : daralt).focus(); return; }
    var had = side.contains(document.activeElement) || document.activeElement === document.body;
    var to = menuBy && menuBy.isConnected && menuBy.offsetParent !== null ? menuBy : (mob.matches ? menuBtn : daralt);
    menuBy = null;
    if (had) to.focus();
  }
  // Tüm durumlar kapanır: geniş/dar düzen arasında geçişte açık kalmış perde ya da inert bırakılmaz
  function ustKapat() {
    html.removeAttribute("data-ray"); shell.classList.remove("open"); frame.removeAttribute("inert");
    menuBtn.setAttribute("aria-expanded", "false"); menuBy = null; darEtiket();
  }
  function darDegis() {
    if (ray.matches) { ustMenu(!ustAcik(), daralt); return; }
    if (mob.matches) return;
    var dar = !menuDar();
    if (window.ckMenu) ckMenu.kaydet(dar); else if (dar) html.setAttribute("data-menu", "dar"); else html.removeAttribute("data-menu");
    darEtiket();
  }
  daralt.addEventListener("click", darDegis);
  menuBtn.addEventListener("click", function () { ustMenu(!ustAcik(), menuBtn); });
  sideTog.addEventListener("click", function () { ustMenu(false); });
  scrim.addEventListener("click", function () { ustMenu(false); });
  // Avatar menüsü (details): dış tık, Esc ve sayfa değişimi kapatır; Esc'te odak avatara döner
  function benKapat(odak) { if (!ben.open) return; ben.open = false; if (odak) benBtn.focus(); }
  document.addEventListener("click", function (e) { if (ben.open && !ben.contains(e.target)) benKapat(false); });
  ben.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".menu-p a")) benKapat(false); });
  // Tab ile menü dışına çıkınca kapanır (odak menüde kalmadıysa)
  window.addEventListener("blur", function () { benKapat(false); });
  ben.addEventListener("focusout", function (e) {
    if (!ben.open) return;
    if (e.relatedTarget) { if (!ben.contains(e.relatedTarget)) benKapat(false); return; }
    // relatedTarget yok (odak boşluğa düştü): bir sonraki turda odak menüde değilse kapat; pencere odağını kaybettiyse window blur kapatır
    setTimeout(function () { if (ben.open && document.hasFocus() && !ben.contains(document.activeElement)) benKapat(false); }, 0);
  });
  // ↑/↓ menü öğeleri arasında gezer, Home/End uçlara (STANDART 4.3). Tema grubu tek durak: yalnız seçili radyo listede;
  // grubun içinde ←/→ ve Home/End kitte kalır, ↑/↓ ise yakalama evresinde alınır (kit dikey oku tema seçimine çevirmesin)
  ben.addEventListener("keydown", function (e) {
    if (!ben.open || ["ArrowDown", "ArrowUp", "Home", "End"].indexOf(e.key) < 0) return;
    var grup = e.target.closest && e.target.closest("[role=radiogroup]");
    if (grup && (e.key === "Home" || e.key === "End")) return;
    var f = Array.prototype.filter.call(ben.querySelectorAll(".menu-p a[href], .menu-p button:not([disabled])"), function (n) {
      return n.offsetParent !== null && (n.getAttribute("role") !== "radio" || n.tabIndex === 0);
    });
    if (!f.length) return;
    e.preventDefault();
    if (grup) e.stopPropagation();
    var cur = grup ? grup.querySelector('[role=radio][tabindex="0"]') : document.activeElement;
    var i = f.indexOf(cur);
    var n = e.key === "Home" ? 0 : e.key === "End" ? f.length - 1 : e.key === "ArrowDown" ? (i < 0 ? 0 : (i + 1) % f.length) : (i <= 0 ? f.length - 1 : i - 1);
    f[n].focus();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.querySelector("dialog[open]")) return;
      if (ben.open) { e.preventDefault(); benKapat(true); return; }
      if (ustAcik()) { e.preventDefault(); ustMenu(false); }
      return;
    }
    // Mobil çekmecede odak tuzağı
    if (e.key !== "Tab" || !shell.classList.contains("open")) return;
    var f = Array.prototype.filter.call(side.querySelectorAll("a[href], button:not([disabled])"), function (n) { return n.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1], at = document.activeElement;
    if (e.shiftKey && (at === a || !side.contains(at))) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && (at === z || !side.contains(at))) { e.preventDefault(); a.focus(); }
  });
  window.addEventListener("hashchange", function () { benKapat(false); if (ustAcik()) ustMenu(false); });
  // Atlama bağlantısı: içerik alanına odak (main#ana tabindex=-1); hash değişmez, yönlendirme tetiklenmez
  $("atla").addEventListener("click", function (e) { e.preventDefault(); var a = $("ana"); a.focus(); a.scrollIntoView({ block: "start" }); });
  // (min-width:860px) kullanılmaz: 859.5px gibi yakınlaştırma genişliklerinde iki sorgu da eşleşmez
  [mob, ray].forEach(function (q) { if (q.addEventListener) q.addEventListener("change", ustKapat); else q.addListener(ustKapat); });
  function toggleLang() { L = L === "tr" ? "en" : "tr"; BC.setLang(L); chrome(); if (U) render(true); }
  function out() { outB.disabled = true; BC.logout(); }
  // Geri/ileri önbelleğinden dönüş (ör. OAuth sayfasından geri): bekleyen düğmeler açılır; /finish yeniden gönderilmez
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    Array.prototype.forEach.call(document.querySelectorAll("#view button[data-t][disabled]"), function (b) { busy(b, false); });
    outB.disabled = false;
  });
  outB.addEventListener("click", out);

  // Komut paleti (⌘K / Ctrl+K ya da "/"): sayfalar, işlemler, kampanyalar ve (sahipte) influencer'lar tek aramada.
  // Arama Türkçe harf katlamalı (ı/i, ş/s…); eşleşen harfler <mark>. ARIA combobox + listbox: ok tuşları, Enter, Esc.
  // "g" ardından harf doğrudan sayfaya götürür (g o genel bakış, g c kampanyalar…); harfler palette yazılı.
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  var GO_KEYS = { overview: "O", campaigns: "C", discover: "D", applications: "A", posts: "G", audience: "K", profile: "P", notifications: "N", settings: "S", admin: "Y" };
  var CK = { dlg: null, opts: [], sel: -1, q: null, data: null, own: null, at: 0, busy: null }, gAt = 0;
  // Harf harf katlar; m[i] katlanmış i. harfin özgün metindeki yeri (vurgu için)
  function ckFold(s) {
    var o = "", m = [];
    s = String(s || "");
    for (var i = 0; i < s.length; i++) {
      var f = fold(s.charAt(i)).replace(/[\u0300-\u036f]/g, "");
      for (var j = 0; j < f.length; j++) { o += f.charAt(j); m.push(i); }
    }
    return { s: o, m: m };
  }
  // Puan: başta 4, kelime başında 3, içinde 2, tüm kelimeler 1.5, alt satır/anahtar kelime 1, sırayla harfler 0.5
  function ckScore(q, it) {
    if (!q) return { sc: 1, hit: [] };
    var a = ckFold(it.label), s = a.s, x = s.indexOf(q), hit = [], k, sc;
    var pos = function (at, n) { for (k = 0; k < n; k++) hit.push(a.m[at + k]); };
    if (x >= 0) {
      var y = x;
      while (y > 0 && !/[\s\-_.,:;/()·'"&+]/.test(s.charAt(y - 1))) y = s.indexOf(q, y + 1);
      sc = x === 0 ? 4 : y > 0 ? 3 : 2;
      pos(y > 0 ? y : x, q.length);
      return { sc: sc, hit: hit };
    }
    var ws = q.split(" ");
    if (ws.length > 1 && ws.every(function (w) { return s.indexOf(w) >= 0; })) {
      ws.forEach(function (w) { pos(s.indexOf(w), w.length); });
      return { sc: 1.5, hit: hit };
    }
    if ((it.sub || it.alt) && ckFold((it.sub || "") + " " + (it.alt || "")).s.indexOf(q) >= 0) return { sc: 1, hit: [] };
    var c = q.replace(/ /g, ""), j = 0, st = -1;
    if (c.length < 3) return null;
    for (k = 0; k < s.length && j < c.length; k++) if (s.charAt(k) === c.charAt(j)) { if (st < 0) st = k; hit.push(a.m[k]); j++; }
    return j === c.length && k - st <= c.length * 3 ? { sc: 0.5, hit: hit } : null;
  }
  function ckMark(text, hit) {
    if (!hit.length) return text;
    var on = {}, out = [], buf = "", cur = false;
    hit.forEach(function (i) { on[i] = 1; });
    for (var i = 0; i <= text.length; i++) {
      var m = i < text.length && !!on[i];
      if (i === text.length || m !== cur) { if (buf) out.push(cur ? el("mark", { text: buf }) : buf); buf = ""; cur = m; }
      if (i < text.length) buf += text.charAt(i);
    }
    return out;
  }
  function ckItems() {
    var own = isOwner(), d = CK.data || { c: [], p: [] };
    var dark = window.ckTema ? window.ckTema.koyuMu() : false;
    var go = navItems().concat([["notifications", "nNotif", "bell"], ["settings", "nSettings", "gear"]]).map(function (i) {
      return { key: "go-" + i[0], label: t(i[1]), icon: i[2], href: "#" + i[0], kbd: ["G", GO_KEYS[i[0]]] };
    });
    var act = [
      own ? { key: "new", label: t("newCamp"), icon: "plus", href: "#new", alt: "yeni olustur new create kampanya campaign" } : null,
      { key: "theme", label: t(dark ? "kLight" : "kDark"), icon: dark ? "sun" : "moon", alt: "tema theme koyu dark acik light gorunum appearance", run: function () {
        var v = dark ? "acik" : "koyu";
        setTheme(v);
        if (route().name === "settings") render(true);
      } },
      stOff() ? { key: "start", label: t("kStart"), icon: "list", alt: "ilk adimlar baslangic rehber getting started onboarding checklist", run: stShow } : null,
      { key: "lang", label: t("kLang"), icon: "globe", alt: "dil language turkce english ingilizce", run: toggleLang },
      { key: "help", label: t("kHelp"), icon: "help", alt: "destek support yardim help e-posta email", run: function () { location.href = $("help2").href; } },
      { key: "out", label: t("logout"), icon: "logout", alt: "cikis logout sign out", run: out }
    ].filter(Boolean);
    // Sahipte açık kampanyalar önce; durum alt satırda
    var cs = d.c.filter(function (c) { return /^\d+$/.test(String(c.id)); });
    if (own) cs = cs.filter(function (c) { return c.status === "open"; }).concat(cs.filter(function (c) { return c.status !== "open"; }));
    var camps = cs.map(function (c) {
      var st = own && c.status ? t("st_" + c.status) : "";
      return { key: "c-" + c.id, label: String(c.title || "#" + c.id), sub: own ? (st === "st_" + c.status ? "" : st) : String(c.owner || ""), icon: own ? "megaphone" : "briefcase", href: "#campaign-" + c.id };
    });
    var ppl = own ? d.p.filter(function (p) { return /^[a-z0-9]{1,24}$/.test(String(p.id)); }).map(function (p) {
      return { key: "p-" + p.id, label: String(p.name || ""), sub: String(p.city || ""), icon: "user", href: "#creator-" + p.id };
    }) : [];
    return [{ id: "kGo", items: go }, { id: "kAct", items: act }, { id: own ? "nCampaigns" : "nOpps", items: camps, cap: 5 }, { id: "kPeople", items: ppl, qOnly: true }];
  }
  function ckSel(i, scroll) {
    var n = CK.opts.length;
    if (!n) { CK.sel = -1; CK.inp.removeAttribute("aria-activedescendant"); return; }
    i = (i + n) % n;
    CK.opts.forEach(function (o, j) { o.li.setAttribute("aria-selected", j === i ? "true" : "false"); });
    CK.sel = i;
    CK.inp.setAttribute("aria-activedescendant", CK.opts[i].li.id);
    if (scroll) {
      var li = CK.opts[i].li, h = li.previousElementSibling;
      li.scrollIntoView({ block: "nearest" });
      if (h && h.className === "ck-g") h.scrollIntoView({ block: "nearest" });
    }
  }
  function ckDraw() {
    var q = ckFold(CK.inp.value).s.replace(/\s+/g, " ").trim(), same = q === CK.q, keep = same && CK.opts[CK.sel] ? CK.opts[CK.sel].key : null, to = 0;
    CK.q = q; CK.opts = [];
    CK.list.textContent = "";
    ckItems().forEach(function (g, gi) {
      if (g.qOnly && !q) return;
      var rows = [];
      g.items.forEach(function (it, ii) { var r = ckScore(q, it); if (r) rows.push({ it: it, r: r, ii: ii }); });
      if (q) rows.sort(function (a, b) { return b.r.sc - a.r.sc || a.ii - b.ii; });
      rows = rows.slice(0, q ? 8 : g.cap || rows.length);
      if (!rows.length) return;
      var ul = el("ul", { role: "group", "aria-labelledby": "ck-g" + gi }, el("li", { role: "presentation", id: "ck-g" + gi, class: "ck-g", text: t(g.id) }));
      rows.forEach(function (x) {
        var i = CK.opts.length, it = x.it;
        var li = el("li", { role: "option", id: "ck-o" + i, class: "ck-o", "aria-selected": "false", onclick: function () { ckRun(i); }, onmousemove: function () { if (CK.sel !== i) ckSel(i, false); } }, [
          ic(it.icon),
          el("span", { class: "tx" }, [el("b", null, ckMark(it.label, x.r.hit)), it.sub ? el("small", { text: it.sub }) : null]),
          it.kbd ? el("span", { class: "ck-k", "aria-hidden": "true" }, it.kbd.map(function (k) { return el("kbd", { class: "kb ck-kbd", text: k }); })) : null
        ]);
        if (it.key === keep) to = i;
        CK.opts.push({ key: it.key, it: it, li: li });
        ul.appendChild(li);
      });
      CK.list.appendChild(ul);
    });
    var wait = !CK.data && CK.busy;
    CK.empty.hidden = !wait && CK.opts.length > 0;
    CK.empty.className = wait && CK.opts.length ? "ck-e ld" : "ck-e";
    CK.empty.textContent = wait ? t("loading") : t("kNone");
    CK.live.textContent = q ? t("kCount", CK.opts.length) : "";
    ckSel(to, !same);
    if (!same) CK.list.scrollTop = 0;
  }
  function ckKey(e) {
    var k = e.key, c = e.ctrlKey && !e.metaKey && !e.altKey;
    if (k === "ArrowDown" || (c && k === "n")) { e.preventDefault(); ckSel(CK.sel + 1, true); }
    else if (k === "ArrowUp" || (c && k === "p")) { e.preventDefault(); ckSel(CK.sel - 1, true); }
    else if (k === "Enter" && !e.isComposing) { e.preventDefault(); ckRun(CK.sel); }
  }
  function ckRun(i) {
    var o = CK.opts[i];
    if (!o) return;
    CK.dlg.close();
    if (o.it.run) o.it.run();
    else if (location.hash !== o.it.href) location.hash = o.it.href;
  }
  function ckBuild() {
    if (CK.dlg) return;
    CK.inp = el("input", { type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "ck-l", "aria-autocomplete": "list", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", oninput: ckDraw, onkeydown: ckKey });
    CK.x = el("button", { type: "button", class: "ck-x" });
    CK.list = el("div", { id: "ck-l", class: "ck-l", role: "listbox" });
    CK.empty = el("p", { class: "ck-e", hidden: true });
    CK.live = el("p", { class: "vh", "aria-live": "polite" });
    CK.foot = el("p", { class: "ck-f", "aria-hidden": "true" });
    CK.dlg = el("dialog", { class: "cmdk" }, [el("div", { class: "ck-h" }, [ic("search"), CK.inp, CK.x]), CK.list, CK.empty, CK.live, CK.foot]);
    CK.x.addEventListener("click", function () { CK.dlg.close(); });
    CK.dlg.addEventListener("click", function (e) { if (e.target === CK.dlg) CK.dlg.close(); });
    document.body.appendChild(CK.dlg);
  }
  // Veri açılışta arka planda tazelenir (15 sn önbellek); eldeki liste bu sırada gösterilir. Hata sessizce boş liste.
  function ckLoad() {
    var own = isOwner(), soft = function (p) { return p.then(function (d) { return d; }, function () { return null; }); };
    if (CK.own !== own) CK.data = null;
    if (CK.busy || (CK.data && Date.now() - CK.at < 15000)) return;
    CK.busy = Promise.all([soft(BC.call("GET", "app/campaigns")), own ? soft(BC.call("GET", "app/influencers")) : null]).then(function (r) {
      CK.busy = null;
      if (!U || isOwner() !== own) return;
      CK.data = { c: (r[0] && r[0].campaigns) || [], p: (r[1] && r[1].influencers) || [] };
      CK.own = own;
      CK.at = r[0] ? Date.now() : 0;
      if (CK.dlg.open) ckDraw();
    });
  }
  function ckOpen() {
    if (!U || document.querySelector("dialog[open]")) return;
    if (ustAcik()) ustMenu(false);
    benKapat(false);
    ckBuild();
    CK.dlg.setAttribute("aria-label", t("kLabel"));
    CK.inp.setAttribute("aria-label", t("kTrig"));
    CK.list.setAttribute("aria-label", t("kLabel"));
    CK.inp.placeholder = t(isOwner() ? "kPhOwn" : "kPh");
    CK.x.textContent = t("drClose");
    CK.foot.replaceChildren(
      el("span", null, [el("kbd", { class: "kb ck-kbd", text: "↑" }), el("kbd", { class: "kb ck-kbd", text: "↓" }), t("kHintNav")]),
      el("span", null, [el("kbd", { class: "kb ck-kbd", text: "↵" }), t("kHintOpen")]),
      el("span", null, [el("kbd", { class: "kb ck-kbd", text: "esc" }), t("kHintClose")])
    );
    CK.inp.value = ""; CK.q = null;
    ckLoad();
    ckDraw();
    CK.dlg.showModal();
    CK.inp.focus();
  }
  kTrig.addEventListener("click", function () { ckOpen(); });
  window.addEventListener("hashchange", function () { if (CK.dlg && CK.dlg.open) CK.dlg.close(); });
  document.addEventListener("keydown", function (e) {
    var k = String(e.key || "").toLocaleLowerCase("en-US"), a = document.activeElement, tag = a ? a.tagName : "";
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && k === "k") {
      if (!U) return;
      e.preventDefault();
      if (CK.dlg && CK.dlg.open) CK.dlg.close(); else ckOpen();
      return;
    }
    if (!U || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (a && a.isContentEditable) || document.querySelector("dialog[open]")) return;
    if (e.key === "[" && !e.shiftKey) { e.preventDefault(); if (mob.matches) ustMenu(!ustAcik(), menuBtn); else darDegis(); return; }
    if (ustAcik() || ben.open) return;
    if (e.key === "/") { e.preventDefault(); ckOpen(); return; }
    if (gAt && e.timeStamp - gAt < 1200) {
      gAt = 0;
      var hit = navItems().concat([["notifications"], ["settings"]]).filter(function (i) { return GO_KEYS[i[0]].toLocaleLowerCase("en-US") === k; })[0];
      if (hit) { e.preventDefault(); if (location.hash !== "#" + hit[0]) location.hash = hit[0]; }
      return;
    }
    if (k === "g" && !e.shiftKey) gAt = e.timeStamp;
  });

  // Oturum doğrulanırken hesap kutusu, menü ve içerik iskelet olarak görünür (rol henüz bilinmiyor: 4 menü yeri)
  var boot = function (on) {
    document.body.classList.toggle("boot", on);
    nav.textContent = "";
    if (on) for (var i = 0; i < 4; i++) nav.appendChild(el("span", { class: "nsk", "aria-hidden": "true" }, [sk("c"), sk("", [52, 64, 46, 38][i])]));
  };
  boot(true);
  show(skel(location.hash.replace(/^#/, "").replace(/-.*/, "") || "overview"));
  chrome();
  BC.call("GET", "auth/me").then(function (d) {
    U = d.user;
    boot(false);
    if (U.admin === true && !$("adm2")) $("ntf").parentNode.insertBefore(el("a", { class: "mi2", id: "adm2", href: "#admin" }), $("ntf"));
    // Dil seçimi yoksa hesabın kayıt dili kullanılır
    var stored = null;
    try { stored = localStorage.getItem("brand-corner-lang"); } catch (e) {}
    if (stored !== "tr" && stored !== "en" && (U.lang === "tr" || U.lang === "en")) { L = U.lang; BC.useLang(L); }
    chrome();
    window.addEventListener("hashchange", function () { render(); });
    render();
    onboard();
  }, function (e) {
    if (e.code !== "auth") { boot(false); show(failBox(e, function () { location.reload(); }, false, true)); }
  });
})();
