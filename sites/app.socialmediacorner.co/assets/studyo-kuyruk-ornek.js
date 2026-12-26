/* studyo-kuyruk-ornek.js — Yayın kuyruğu ÖRNEK kipinin sahte sunucusu (Faz 9'da studyo-kuyruk.js'ten ayrıldı).
   Yalnız yerel ya da önizleme adresinde (#ornek) kullanılır; bellekte çalışır, hiçbir ağ isteği yapılmaz.
   studyo-kuyruk.js'ten önce defer yüklenir; kuyruk S.kuyrukSahte(ctx) ile çağırır, ctx sabitleri ve yardımcıları verir. */
(function () {
  'use strict';
  var S = window.Studyo; if (!S) return;
  S.kuyrukSahte = function (ctx) {
    // Örnek medya adresi (gerçek değil, yalnız demo): tek yerde
    var ORNEK_CDN = 'https://cdn.example.com/ornek/';
    var EN = ctx.EN, L = ctx.L, LIMITS = ctx.LIMITS, MAX_MEDIA = ctx.MAX_MEDIA, MAX_GUN = ctx.MAX_GUN, PAY_MS = ctx.PAY_MS, GUN_MS = ctx.GUN_MS, turTahmin = ctx.turTahmin, uzantiTur = ctx.uzantiTur, TT_GIZLILIK = ctx.TT_GIZLILIK, BITTI = ctx.BITTI, uzunluk = ctx.uzunluk, yerelMs = ctx.yerelMs, isoAl = ctx.isoAl, msAl = ctx.msAl, simdi = ctx.simdi;
    var s = { d: null, mod: '', isler: [], olaylar: {}, sira: 1060, yuklenen: 0 };
    // POST /publish/media kabul ettiği türler ve 25 MB sınırı (worker sözleşmesi)
    var MEDYA_UZ = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
    var MIMES = Object.keys(MEDYA_UZ), MEDYA_MAX = 25 * 1024 * 1024;
    var EDITABLE = { taslak: 1, onay_bekliyor: 1, planlandi: 1 };
    function kopya(o) { return JSON.parse(JSON.stringify(o)); }
    function is(id, platform, state, gun, saat, tr, en, ek) {
      var j = {
        id: id, rid: 'ornek-' + id, platform: platform, state: state, body: EN ? en : tr, media_url: null, media_type: 'image',
        run_at: gun ? isoAl(yerelMs(gun, saat)) : null, approved_at: null, attempts: 0, next_try_at: null, last_error: null,
        remote_id: null, created_at: isoAl(yerelMs('2026-11-20', '14:05') + (id - 1030) * 600000), updated_at: null
      };
      Object.keys(ek || {}).forEach(function (k) { j[k] = ek[k]; });
      j.media_type = j.media_url ? (ek && ek.media_type) || turTahmin(j.media_url) : 'image';
      // TikTok yalnız video; paylaşım ayarları (platform_opts) yalnız TikTok işinde gelir (worker view gibi)
      if (platform === 'tiktok') { j.media_type = 'video'; j.platform_opts = ttTemiz((ek && ek.platform_opts) || {}).o; }
      // YouTube yalnız video (Shorts); başlık/gizlilik/çocuklara özel platform_opts'ta (worker view gibi)
      if (platform === 'youtube') { j.media_type = 'video'; j.platform_opts = ytTemiz((ek && ek.platform_opts) || {}).o; }
      // Instagram biçimi (worker view gibi): Gönderi/Reels null, Hikâye/Karusel nesne; karuselde medya ilk öğe
      if (platform === 'instagram') {
        var ig = igTemiz((ek && ek.platform_opts) || null, j.media_url, j.media_type);
        j.platform_opts = ig.o || null;
        if (ig.o) { j.media_url = ig.url; j.media_type = ig.tur; }
      }
      // LinkedIn biçimi (worker view gibi): opts yoksa null; çoklu görselde medya ilk öğe, belgede tür "image"
      if (platform === 'linkedin') {
        var li = liTemiz((ek && ek.platform_opts) || null, j.media_url, j.media_type);
        j.platform_opts = li.o || null;
        if (li.o) { j.media_url = li.url; j.media_type = li.tur; }
      }
      j.updated_at = j.updated_at || j.created_at;
      if (state === 'planlandi' || state === 'yayinlaniyor' || state === 'yayinlandi' || state === 'basarisiz' || state === 'kontrol') {
        j.approved_at = j.approved_at || isoAl(msAl(j.created_at) + 3600000);
      }
      return j;
    }
    function gecmis(j) {
      var o = [], c = msAl(j.created_at);
      function e(ms, from, to, note, by) { o.push({ at: isoAl(ms), from_state: from, to_state: to, note: note, by: by || 'user' }); }
      e(c, null, 'taslak', 'created');
      if (j.state === 'taslak') return o.reverse();
      e(c + 1800000, 'taslak', 'onay_bekliyor', 'submitted');
      if (j.state === 'onay_bekliyor') return o.reverse();
      e(c + 3600000, 'onay_bekliyor', 'planlandi', 'approved');
      if (j.state === 'iptal') { e(c + 90000000, 'planlandi', 'iptal', 'cancelled'); return o.reverse(); }
      var r = msAl(j.run_at);
      if (j.state === 'planlandi') return o.reverse();
      e(r, 'planlandi', 'yayinlaniyor', 'claimed', 'system');
      if (j.state === 'yayinlandi') e(r + 40000, 'yayinlaniyor', 'yayinlandi', null, 'system');
      if (j.state === 'basarisiz') e(r + 40000, 'yayinlaniyor', 'basarisiz', j.last_error, 'system');
      if (j.state === 'kontrol') e(r + 900000, 'yayinlaniyor', 'kontrol', 'lease_expired', 'system');
      return o.reverse();
    }
    function kur(d) {
      s.d = d; s.mod = ''; s.isler = []; s.olaylar = {}; s.sira = 1060; s.yuklenen = 0;
      if (/^kapali/.test(d) || d === 'giris' || d === 'hata') { s.mod = d.replace(/-.*$/, ''); return; }
      if (d === 'bos') return;
      s.isler = [
        is(1047, 'linkedin', 'iptal', '2026-11-28', '11:00',
          'Webinar duyurusu: Satış ekipleri için LinkedIn\n\nTarih değişti; yeni tarihi yakında paylaşacağız.',
          'Webinar announcement: LinkedIn for sales teams\n\nThe date has changed; we will share the new date soon.'),
        is(1046, 'instagram', 'planlandi', '2026-11-27', '19:30',
          'Cuma kahve molası\n\nEkipten bu haftanın en iyi fikri: toplantı notlarını toplantı bitmeden paylaşmak.\n\n#ekip #cuma',
          'Friday coffee break\n\nBest idea from the team this week: share meeting notes before the meeting ends.\n\n#team #friday',
          { media_url: ORNEK_CDN + 'kahve-molasi.jpg' }),
        is(1048, 'instagram', 'onay_bekliyor', '2026-11-29', '18:30',
          'Ofisten 30 saniye\n\nYeni ofiste bir günümüz nasıl geçiyor? Kısa bir tur.\n\n#ekip #reels',
          '30 seconds from the office\n\nWhat does a day at the new office look like? A short tour.\n\n#team #reels',
          { media_url: ORNEK_CDN + 'ofis-turu.mp4' }),
        is(1045, 'linkedin', 'planlandi', '2026-11-26', '10:00',
          'Müşteri hikâyesi: Kuzey Lojistik\n\nKuzey Lojistik, sipariş takibini tek ekranda toplayarak destek çağrılarını üçte bir azalttı.',
          'Customer story: Kuzey Logistics\n\nKuzey Logistics cut support calls by a third by bringing order tracking onto one screen.'),
        is(1044, 'instagram', 'taslak', '2026-11-24', '12:15',
          'Sektör raporu: 5 bulgu\n\nBu yılın raporundan öne çıkan beş bulguyu kaydırarak gör. Tam rapor için bağlantı profilde.\n\n#pazarlama #rapor',
          'Industry report: 5 findings\n\nSwipe to see the five standout findings from this year\'s report. Full report via the link in bio.\n\n#marketing #report'),
        is(1043, 'linkedin', 'onay_bekliyor', '2026-11-23', '18:00',
          'Destek ekibimizle tanışın\n\nBu hafta destek ekibimizin üç üyesi en sık gelen soruları ve nasıl çözdüklerini anlatıyor. İlk konu: fatura adresini değiştirmek.',
          'Meet our support team\n\nThis week three members of our support team share the most common questions and how they solve them. First topic: changing your billing address.'),
        is(1042, 'linkedin', 'planlandi', '2026-11-23', '09:30',
          'Teklif süresini yarıya indiren 3 adım\n\nGeçen çeyrekte teklif hazırlama süremiz 6 günden 3 güne indi. Ne değişti?\n\n1. Şablonları tek yerde topladık.\n2. Fiyat onayını tek kişiye bağladık.\n3. Her teklife 30 dakikalık bir kontrol koyduk.\n\nSizde en çok zamanı hangi adım alıyor?',
          '3 steps that halved our proposal time\n\nLast quarter our proposal prep time dropped from 6 days to 3. What changed?\n\n1. We kept all templates in one place.\n2. One person owns price approval.\n3. Every proposal gets a 30-minute check.\n\nWhich step takes you the longest?'),
        is(1041, 'linkedin', 'yayinlaniyor', '2026-11-23', '09:00',
          'Haftanın sorusu: Toplantısız bir gün işe yarar mı?',
          'Question of the week: would a day with no meetings work?', { attempts: 1 }),
        is(1040, 'linkedin', 'kontrol', '2026-11-22', '09:00',
          'Kasım bülteni çıktı\n\nBu ay: yeni entegrasyonlar, iki müşteri hikâyesi ve ekip haberleri.',
          'The November newsletter is out\n\nThis month: new integrations, two customer stories and team news.',
          { attempts: 1, last_error: 'lease_expired' }),
        is(1039, 'linkedin', 'basarisiz', '2026-11-22', '11:00',
          'Yeni ofisimizden ilk kare\n\nKadıköy\'deki yeni ofisimize taşındık. Kapımız açık, kahve bizden.',
          'First shot from our new office\n\nWe moved to our new office in Kadıköy. Our door is open and the coffee is on us.',
          { attempts: 1, last_error: 'reconnect' }),
        is(1050, 'instagram', 'onay_bekliyor', '2026-12-02', '09:00',
          '', '',
          { media_url: ORNEK_CDN + 'kampanya-hikaye.mp4', platform_opts: { format: 'story' } }),
        is(1051, 'instagram', 'planlandi', '2026-12-03', '12:30',
          'Kış kampanyası: 4 adımda kurulum\n\nKaydırarak adım adım gör; ayrıntılar profildeki bağlantıda.\n\n#kampanya #rehber',
          'Winter campaign: set up in 4 steps\n\nSwipe through it step by step; details via the link in bio.\n\n#campaign #guide',
          { platform_opts: { format: 'carousel', items: [
            ORNEK_CDN + 'kurulum-1.jpg', ORNEK_CDN + 'kurulum-2.jpg',
            ORNEK_CDN + 'kurulum-3.jpg', ORNEK_CDN + 'kurulum-4.jpg'] } }),
        is(1049, 'tiktok', 'planlandi', '2026-11-30', '20:00',
          'Bir teklif 3 dakikada nasıl hazırlanır?\n\nEkibimizin şablon düzeni, adım adım.\n\n#satış #b2b',
          'How to prepare a proposal in 3 minutes\n\nOur team\'s template routine, step by step.\n\n#sales #b2b',
          { media_url: ORNEK_CDN + 'teklif-3-dakika.mp4', kaynak: 'aivideo',
            platform_opts: { privacy_level: 'PUBLIC_TO_EVERYONE', disable_comment: false, disable_duet: true, disable_stitch: true, is_aigc: true, duration_sec: 42 } }),
        is(1038, 'tiktok', 'onay_bekliyor', '2026-12-01', '19:00',
          'Ofiste pazartesi sabahı\n\nKahve, plan, ilk toplantı: 20 saniyede.\n\n#ekip #pazartesi',
          'Monday morning at the office\n\nCoffee, plan, first meeting: in 20 seconds.\n\n#team #monday',
          { media_url: ORNEK_CDN + 'pazartesi.mp4' }),
        is(1054, 'linkedin', 'onay_bekliyor', '2026-12-06', '10:30',
          'Satış görüşmesi kontrol listesi\n\nGörüşmeden önce, sırasında ve sonrasında bakılacak 12 madde. Kaydedin, ekibinizle paylaşın.',
          'Sales call checklist\n\n12 things to check before, during and after a call. Save it and share it with your team.',
          { media_url: ORNEK_CDN + 'gorusme-kontrol-listesi.pdf', platform_opts: { format: 'document', title: EN ? 'Sales call checklist' : 'Satış görüşmesi kontrol listesi' } }),
        is(1055, 'linkedin', 'planlandi', '2026-12-07', '09:15',
          'Etkinlikten kareler\n\nGeçen haftaki satış buluşmasından üç kare. Gelen herkese teşekkürler!',
          'Shots from the event\n\nThree shots from last week\'s sales meetup. Thanks to everyone who came!',
          { platform_opts: { format: 'multi_image', items: [ORNEK_CDN + 'bulusma-1.jpg', ORNEK_CDN + 'bulusma-2.jpg', ORNEK_CDN + 'bulusma-3.jpg'] } }),
        is(1036, 'linkedin', 'yayinlandi', '2026-11-21', '10:00',
          'Ekibimiz büyüyor\n\nSatış ekibimize iki yeni arkadaş katıldı. Hoş geldiniz Deniz ve Mert!',
          'Our team is growing\n\nTwo new colleagues joined our sales team. Welcome, Deniz and Mert!',
          { attempts: 1, remote_id: 'urn:li:share:ornek-1036' }),
        is(1052, 'youtube', 'planlandi', '2026-12-04', '18:00',
          '3 dakikada teklif şablonu: ekibimizin kullandığı düzen.\n\n#shorts #satış',
          'A proposal template in 3 minutes: the routine our team uses.\n\n#shorts #sales',
          { media_url: ORNEK_CDN + 'teklif-shorts.mp4',
            platform_opts: { title: EN ? 'Proposal template in 3 minutes' : 'Teklif şablonu 3 dakikada', privacy_status: 'public', made_for_kids: false } }),
        is(1053, 'youtube', 'onay_bekliyor', '2026-12-05', '12:00',
          'Ofiste bir gün, 30 saniyede.\n\n#shorts #ekip',
          'A day at the office in 30 seconds.\n\n#shorts #team',
          { media_url: ORNEK_CDN + 'ofiste-bir-gun.mp4', platform_opts: { title: EN ? 'A day at the office' : 'Ofiste bir gün', privacy_status: 'unlisted' } }),
        is(1037, 'youtube', 'yayinlandi', '2026-11-21', '17:00',
          'Müşteri hikâyesi: Kuzey Lojistik, 45 saniyede.\n\n#shorts',
          'Customer story: Kuzey Logistics in 45 seconds.\n\n#shorts',
          { media_url: ORNEK_CDN + 'kuzey-shorts.mp4', attempts: 1, remote_id: 'ornekShrt01',
            platform_opts: { title: EN ? 'Kuzey Logistics in 45 seconds' : 'Kuzey Lojistik 45 saniyede', privacy_status: 'public', made_for_kids: false } })
      ];
      s.isler.forEach(function (j) { s.olaylar[j.id] = gecmis(j); });
    }
    function cevap(status, data) {
      return new Promise(function (ok) { setTimeout(function () { ok({ status: status, data: data }); }, 180); });
    }
    function hata(status, code) { return cevap(status, { ok: false, error: code }); }
    function bul(id) { for (var i = 0; i < s.isler.length; i++) if (s.isler[i].id === id) return s.isler[i]; return null; }
    function olay(j, from, to, note, by) {
      (s.olaylar[j.id] = s.olaylar[j.id] || []).unshift({ at: isoAl(simdi()), from_state: from, to_state: to, note: note, by: by || 'user' });
      j.state = to; j.updated_at = isoAl(simdi());
    }
    function zamanCoz(v) {
      if (v == null || v === '') return { ms: null };
      var m = typeof v === 'string' && v.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/);
      if (!m) return { hata: 'run_at' };
      var t = Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':' + (m[6] || '00') + (m[7] || '+03:00'));
      return isFinite(t) ? { ms: Math.floor(t / 1000) * 1000 } : { hata: 'run_at' };
    }
    function medyaCoz(v) {
      if (v == null || v === '') return { url: null };
      if (typeof v !== 'string' || v.length > MAX_MEDIA) return { hata: 1 };
      try { var u = new URL(v); return u.protocol === 'https:' ? { url: v } : { hata: 1 }; } catch (e) { return { hata: 1 }; }
    }
    // media_type: verilirse 'image'|'video' olmalı; verilmezse bağlantıdan çıkar; bağlantı yoksa hep 'image'.
    // Worker gibi: Instagram dışında açık 'video' medyasız da olsa 400.
    function turCoz(v, url, platform) {
      var t;
      if (platform === 'tiktok' || platform === 'youtube') {
        // Worker gibi: TikTok ve YouTube yalnız video; açık image ya da görsel uzantılı bağlantı 400, medyasız taslak da video
        if (v != null && v !== '' && v !== 'image' && v !== 'video') return { hata: 1 };
        if (v === 'image' || uzantiTur(url) === 'image') return { hata: 1 };
        return { tur: 'video' };
      }
      // Instagram ve LinkedIn video kabul eder (LinkedIn videosu 11.12'den beri açık; biçim platform_opts'ta)
      if (v === 'video' && platform !== 'instagram' && platform !== 'linkedin') return { hata: 1 };
      if (v == null || v === '') t = turTahmin(url);
      else if (v === 'image' || v === 'video') t = url ? v : 'image';
      else return { hata: 1 };
      return { tur: t };
    }
    // Worker cleanOpts gibi: privacy_level varsayılansız; disable_* varsayılan true; markalı içerik + Sadece ben 400
    function ttTemiz(v) {
      if (v == null) return { o: null };
      if (typeof v !== 'object' || Array.isArray(v)) return { hata: 'platform_opts' };
      var pl = v.privacy_level == null || v.privacy_level === '' ? null : v.privacy_level;
      if (pl !== null && !TT_GIZLILIK[pl]) return { hata: 'platform_opts' };
      var bozuk = false;
      function b(k, d) { if (v[k] == null) return d; if (typeof v[k] !== 'boolean') { bozuk = true; return d; } return v[k]; }
      var o = {
        privacy_level: pl, disable_comment: b('disable_comment', true), disable_duet: b('disable_duet', true), disable_stitch: b('disable_stitch', true),
        brand_organic_toggle: b('brand_organic_toggle', false), brand_content_toggle: b('brand_content_toggle', false), is_aigc: b('is_aigc', false)
      };
      if (bozuk) return { hata: 'platform_opts' };
      if (o.brand_content_toggle && pl === 'SELF_ONLY') return { hata: 'tt_branded_private' };
      if (v.duration_sec != null && v.duration_sec !== '') {
        var d = Number(v.duration_sec);
        if (!isFinite(d) || d <= 0 || d > 36000) return { hata: 'platform_opts' };
        o.duration_sec = Math.round(d * 10) / 10;
      }
      return { o: o };
    }
    // Worker cleanYtOpts gibi: title 1–100 (boş = null, < > 400 yt_title), privacy_status varsayılan public, made_for_kids varsayılansız
    var YT_GIZ = { 'public': 1, unlisted: 1, 'private': 1 };
    function ytTemiz(v) {
      if (v == null) return { o: null };
      if (typeof v !== 'object' || Array.isArray(v)) return { hata: 'platform_opts' };
      var t = null;
      if (v.title != null) {
        if (typeof v.title !== 'string') return { hata: 'platform_opts' };
        t = v.title.trim() || null;
        if (t && Array.from(t).length > 100) return { hata: 'platform_opts' };
        if (t && /[<>]/.test(t)) return { hata: 'yt_title' };
      }
      var ps = v.privacy_status == null || v.privacy_status === '' ? 'public' : v.privacy_status;
      if (!YT_GIZ[ps]) return { hata: 'platform_opts' };
      if (v.made_for_kids != null && typeof v.made_for_kids !== 'boolean') return { hata: 'platform_opts' };
      return { o: { title: t, privacy_status: ps, made_for_kids: v.made_for_kids == null ? null : v.made_for_kids } };
    }
    function ytHazir(o) { return !!(o && typeof o.title === 'string' && o.title && typeof o.made_for_kids === 'boolean'); }
    // Worker cleanIgOpts gibi: null/{}/biçimsiz → null; post video ve reels görsel 400 media_type; story → {format};
    // carousel 2–10 https öğe (yoksa 400 ig_items), medya items[0] ve türü onun uzantısından; bilinmeyen biçim 400 platform_opts
    function igTemiz(v, url, tur) {
      if (v == null) return { o: null, url: url, tur: tur };
      if (typeof v !== 'object' || Array.isArray(v)) return { hata: 'platform_opts' };
      if (v.format == null) return { o: null, url: url, tur: tur };
      if (v.format === 'post') return tur === 'video' ? { hata: 'media_type' } : { o: null, url: url, tur: tur };
      if (v.format === 'reels') return url && tur !== 'video' ? { hata: 'media_type' } : { o: null, url: url, tur: tur };
      if (v.format === 'story') return { o: { format: 'story' }, url: url, tur: tur };
      if (v.format !== 'carousel') return { hata: 'platform_opts' };
      var it = v.items;
      if (!Array.isArray(it) || it.length < 2 || it.length > 10) return { hata: 'ig_items' };
      for (var i = 0; i < it.length; i++) { var m = medyaCoz(it[i]); if (m.hata || !m.url) return { hata: 'ig_items' }; }
      return { o: { format: 'carousel', items: it.slice() }, url: it[0], tur: turTahmin(it[0]) };
    }
    // Worker LinkedIn opts gibi: null → medya varsa görsel (geri uyum); image/video/document/multi_image; alt ≤ 300.
    // document: .pdf adres + başlık 1–200 (< > yok, yoksa li_title), sunucuda media_type "image"; multi_image: 2–10 https görsel (li_items).
    function pdfMi(u) { try { return /\.pdf$/i.test(new URL(u).pathname); } catch (e) { return false; } }
    function liTemiz(v, url, tur) {
      // Worker cleanLiOpts gibi: biçimsiz iş eski yol, yalnız metinle gider (pdf ve video reddedilir); text medyayı atar
      var yolLi = url ? String(url).split(/[?#]/)[0] : '';
      if (v == null || (typeof v === 'object' && !Array.isArray(v) && v.format == null)) {
        if (url && (pdfMi(url) || tur === 'video')) return { hata: 'media_type' };
        return { o: null, url: url, tur: url ? tur : 'image' };
      }
      if (typeof v !== 'object' || Array.isArray(v)) return { hata: 'li_opts' };
      if (v.format === 'text') return { o: null, url: null, tur: 'image' };
      var o = { format: v.format };
      if (v.alt != null && v.alt !== '') {
        if (typeof v.alt !== 'string' || Array.from(v.alt).length > 300) return { hata: 'li_opts' };
        o.alt = v.alt;
      }
      if (v.format === 'image') {
        if (!url) return { hata: 'media_url' };
        if (!/\.(jpe?g|png|gif)$/i.test(yolLi)) return { hata: 'media_type' };
        return { o: o, url: url, tur: 'image' };
      }
      if (v.format === 'video') {
        if (!url) return { hata: 'media_url' };
        if (!/\.mp4$/i.test(yolLi)) return { hata: 'media_type' };
        var vt = typeof v.title === 'string' ? v.title.trim() : '';
        if (vt && (Array.from(vt).length > 200 || /[<>]/.test(vt))) return { hata: 'li_title' };
        if (vt) o.title = vt;
        return { o: o, url: url, tur: 'video' };
      }
      if (v.format === 'document') {
        if (!url) return { hata: 'media_url' };
        if (!pdfMi(url)) return { hata: 'media_type' };
        var t = typeof v.title === 'string' ? v.title.trim() : '';
        if (!t || Array.from(t).length > 200 || /[<>]/.test(t)) return { hata: 'li_title' };
        o.title = t;
        return { o: o, url: url, tur: 'image' };
      }
      if (v.format === 'multi_image') {
        var it = v.items;
        if (!Array.isArray(it) || it.length < 2 || it.length > 10) return { hata: 'li_items' };
        for (var i = 0; i < it.length; i++) {
          var m = medyaCoz(it[i]);
          if (m.hata || !m.url || !/\.(jpe?g|png|gif)$/i.test(String(m.url).split(/[?#]/)[0])) return { hata: 'li_items' };
        }
        o.items = it.slice();
        return { o: o, url: it[0], tur: 'image' };
      }
      return { hata: 'li_opts' };
    }
    function igHikaye(v) { return !!(v && typeof v === 'object' && v.format === 'story'); }
    function metinHata(v, platform, bosOlur) {
      if (typeof v !== 'string' || (!bosOlur && !v.trim())) return 'body';
      if (uzunluk(v) > LIMITS[platform]) return 'too_long';
      // Worker cleanBody gibi: YouTube açıklaması 5000 bayt (UTF-8) ve < > yok
      if (platform === 'youtube' && new TextEncoder().encode(v).length > LIMITS.youtube) return 'too_long';
      if (platform === 'youtube' && /[<>]/.test(v)) return 'yt_description';
      return '';
    }
    function onay(j, b, retry) {
      if (retry ? !(j.state === 'basarisiz' || j.state === 'kontrol') : j.state !== 'onay_bekliyor') return hata(409, 'state');
      if (!j.body && !igHikaye(j.platform_opts)) return hata(400, 'body');
      if (j.platform === 'instagram' && j.platform_opts && j.platform_opts.format === 'carousel' && igTemiz(j.platform_opts, j.media_url, j.media_type).hata) return hata(400, 'ig_items');
      if (j.platform === 'linkedin' && j.platform_opts) { var lo = liTemiz(j.platform_opts, j.media_url, j.media_type); if (lo.hata) return hata(400, lo.hata); }
      // Worker approve gibi: biçimsiz LinkedIn videosu onaylanmaz (biçimsiz iş yalnız metinle gider)
      if (j.platform === 'linkedin' && !j.platform_opts && j.media_type === 'video') return hata(400, 'media_type');
      if ((j.platform === 'instagram' || j.platform === 'tiktok' || j.platform === 'youtube') && !j.media_url) return hata(400, 'media_url');
      if (j.platform === 'tiktok' && !(j.platform_opts && TT_GIZLILIK[j.platform_opts.privacy_level])) return hata(400, 'tt_opts');
      if (j.platform === 'youtube' && j.media_type !== 'video') return hata(400, 'media_type');
      if (j.platform === 'youtube' && !ytHazir(j.platform_opts)) return hata(400, 'yt_opts');
      var z = zamanCoz(b && b.run_at);
      if (z.hata) return hata(400, 'run_at');
      var at = z.ms != null ? z.ms : msAl(j.run_at), now = simdi();
      if (retry && z.ms == null) at = isFinite(msAl(j.run_at)) && msAl(j.run_at) > now ? msAl(j.run_at) : now;
      if (!isFinite(at)) return hata(400, 'run_at');
      if (!(at >= now - PAY_MS && at <= now + MAX_GUN * GUN_MS)) return hata(400, 'run_at');
      j.run_at = isoAl(at); j.approved_at = isoAl(now); j.attempts = 0; j.last_error = null; j.next_try_at = null;
      olay(j, j.state, 'planlandi', retry ? 'retry' : 'approved');
      return cevap(200, { ok: true, job: kopya(j) });
    }
    function istek(method, path, b) {
      if (s.mod === 'kapali') return hata(503, 'not_ready');
      if (s.mod === 'giris') return hata(401, 'auth');
      if (s.mod === 'hata') return hata(500, 'server');
      if (path.split('?')[0] === '/publish/tiktok/creator') {
        if (method !== 'GET') return hata(404, 'not_found');
        // Örnek hesap: TikTok onayı beklenirken (d=tiktok-gizli) yalnız "Sadece ben" açıktır
        var gizli = s.d === 'tiktok-gizli';
        return cevap(200, {
          ok: true, creator: { nickname: L('Örnek Marka', 'Sample Brand'), username: 'ornekmarka', avatar: null },
          privacy_options: gizli ? ['SELF_ONLY'] : ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'],
          only_self: gizli, comment_disabled: false, duet_disabled: false, stitch_disabled: true, max_duration_sec: 600
        });
      }
      // POST /publish/media (worker publish-media.js gibi): gövde Blob, tür başlığı; ağ yok, adres sahte (64 onaltılık + uzantı)
      if (path === '/publish/media') {
        if (method !== 'POST') return hata(404, 'not_found');
        if (s.d === 'yukleme-kapali') return hata(503, 'not_ready');
        var bl = b && b.blob, tip = b && b.type;
        var uz = MEDYA_UZ[tip];
        if (!uz) return hata(415, 'media_type');
        if (!bl || !bl.size) return hata(400, 'empty');
        if (bl.size > MEDYA_MAX) return hata(413, 'size');
        if (++s.yuklenen > 60) return hata(429, 'rate');
        var hx = '';
        for (var k = 0; k < 64; k++) hx += '0123456789abcdef'.charAt(Math.floor(Math.random() * 16));
        return cevap(200, { ok: true, url: 'https://api.socialmediacorner.co/publish/media/' + hx + '.' + uz, type: tip, size: bl.size });
      }
      if (path.split('?')[0] === '/app/drafts') {
        if (method !== 'GET') return hata(404, 'not_found');
        if (s.d === 'gecmis-bos') return cevap(200, { ok: true, drafts: [], next: null });
        var qs = {};
        (path.split('?')[1] || '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) qs[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
        var tum = ctx.ORNEK_TASLAKLAR.filter(function (x) { return !qs.platform || x.platform === qs.platform; });
        if (qs.q) tum = tum.filter(function (x) { return (x.topic + ' ' + x.body).toLocaleLowerCase('tr').indexOf(qs.q.toLocaleLowerCase('tr')) >= 0; });
        return cevap(200, { ok: true, drafts: kopya(tum), next: null });
      }
      var m = path.match(/^\/publish\/jobs(?:\/(\d{1,12}))?(?:\/(submit|approve|cancel|retry|done))?$/);
      if (!m) return hata(404, 'not_found');
      b = b || {};
      if (!m[1]) {
        if (method === 'GET') return cevap(200, { ok: true, jobs: kopya(s.isler.slice().sort(function (x, y) { return y.id - x.id; })), enabled: true, media_types: ['image', 'video'], platforms: ['linkedin', 'instagram', 'tiktok', 'youtube'],
          media_upload: s.d !== 'yukleme-kapali', media_mimes: MIMES.slice(), li_formats: ['image', 'multi_image', 'video', 'document'] });
        if (method !== 'POST') return hata(404, 'not_found');
        if (typeof b.rid !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(b.rid)) return hata(400, 'rid');
        if (!LIMITS[b.platform]) return hata(400, 'platform');
        var mh = metinHata(b.body, b.platform, b.platform === 'instagram' && igHikaye(b.platform_opts)); if (mh) return hata(400, mh);
        var md = medyaCoz(b.media_url); if (md.hata) return hata(400, 'media_url');
        var mt = turCoz(b.media_type, md.url, b.platform); if (mt.hata) return hata(400, 'media_type');
        var zc = zamanCoz(b.run_at); if (zc.hata) return hata(400, 'run_at');
        var op = b.platform === 'tiktok' ? ttTemiz(b.platform_opts) : b.platform === 'youtube' ? ytTemiz(b.platform_opts) : { o: null }; if (op.hata) return hata(400, op.hata);
        var ig = b.platform === 'instagram' ? igTemiz(b.platform_opts, md.url, mt.tur) : b.platform === 'linkedin' ? liTemiz(b.platform_opts, md.url, mt.tur) : null; if (ig && ig.hata) return hata(400, ig.hata);
        // kaynak (worker cleanKaynak gibi): yok/null → null, yalnız 'aivideo'; başka değer 400
        if (b.kaynak != null && b.kaynak !== 'aivideo') return hata(400, 'kaynak');
        for (var i = 0; i < s.isler.length; i++) if (s.isler[i].rid === b.rid) return cevap(200, { ok: true, job: kopya(s.isler[i]), dup: true });
        var acik = s.isler.filter(function (x) { return !BITTI[x.state]; }).length;
        if (acik >= 100) return hata(409, 'limit');
        var yeni = {
          id: ++s.sira, rid: b.rid, platform: b.platform, state: 'taslak', body: b.body, media_url: ig ? ig.url : md.url, media_type: ig ? ig.tur : mt.tur,
          run_at: zc.ms == null ? null : isoAl(zc.ms), approved_at: null, attempts: 0, next_try_at: null, last_error: null,
          remote_id: null, created_at: isoAl(simdi()), updated_at: isoAl(simdi()), kaynak: b.kaynak === 'aivideo' ? 'aivideo' : null
        };
        if (b.platform === 'tiktok' || b.platform === 'youtube') yeni.platform_opts = op.o;
        if (ig) yeni.platform_opts = ig.o;
        s.isler.push(yeni);
        s.olaylar[yeni.id] = [{ at: isoAl(simdi()), from_state: null, to_state: 'taslak', note: 'created', by: 'user' }];
        return cevap(200, { ok: true, job: kopya(yeni) });
      }
      var j = bul(Number(m[1]));
      if (!j) return hata(404, 'not_found');
      var act = m[2];
      if (!act) {
        if (method === 'GET') return cevap(200, { ok: true, job: kopya(j), events: kopya((s.olaylar[j.id] || []).slice(0, 50)) });
        if (method !== 'PUT') return hata(404, 'not_found');
        if (!EDITABLE[j.state]) return hata(409, 'state');
        if (j.uploaded) return hata(409, 'tt_uploading');
        // IG biçimi: istekte varsa o, yoksa kayıtlı biçim (worker edit gibi)
        var igHam = j.platform === 'instagram' || j.platform === 'linkedin' ? ('platform_opts' in b ? b.platform_opts : j.platform_opts) : null;
        var text = 'body' in b ? b.body : j.body;
        var th = 'body' in b ? metinHata(text, j.platform, j.platform === 'instagram' && igHikaye(igHam)) : ''; if (th) return hata(400, th);
        var media = 'media_url' in b ? medyaCoz(b.media_url) : { url: j.media_url }; if (media.hata) return hata(400, 'media_url');
        // tür verilmezse: bağlantı değiştiyse yeniden çıkarılır, değişmediyse eskisi kalır
        var tv = 'media_type' in b ? b.media_type : media.url === j.media_url ? j.media_type : null;
        var mtp = turCoz(tv, media.url, j.platform); if (mtp.hata) return hata(400, 'media_type');
        var run = 'run_at' in b ? zamanCoz(b.run_at) : { ms: msAl(j.run_at) }; if (run.hata) return hata(400, 'run_at');
        var opp = j.platform === 'tiktok' && 'platform_opts' in b ? ttTemiz(b.platform_opts) : j.platform === 'youtube' && 'platform_opts' in b ? ytTemiz(b.platform_opts) : null; if (opp && opp.hata) return hata(400, opp.hata);
        if (opp) j.platform_opts = opp.o;
        var ige = j.platform === 'instagram' ? igTemiz(igHam, media.url, mtp.tur) : j.platform === 'linkedin' ? liTemiz(igHam, media.url, mtp.tur) : null; if (ige && ige.hata) return hata(400, ige.hata);
        if (ige) { j.platform_opts = ige.o; media.url = ige.url; mtp.tur = ige.tur; }
        j.body = text; j.media_url = media.url; j.media_type = mtp.tur; j.run_at = run.ms == null || !isFinite(run.ms) ? null : isoAl(run.ms);
        j.approved_at = null;
        olay(j, j.state, j.state === 'planlandi' ? 'onay_bekliyor' : j.state, 'edited');
        return cevap(200, { ok: true, job: kopya(j) });
      }
      if (method !== 'POST') return hata(404, 'not_found');
      if (act === 'submit') { if (j.state !== 'taslak') return hata(409, 'state'); if (j.platform === 'youtube' && !ytHazir(j.platform_opts)) return hata(400, 'yt_opts'); olay(j, 'taslak', 'onay_bekliyor', 'submitted'); }
      else if (act === 'approve') return onay(j, b, false);
      else if (act === 'retry') return onay(j, b, true);
      else if (act === 'cancel') {
        if (j.uploaded) return hata(409, 'tt_uploading');
        // Başarısız işi kuyruktan kaldırma (worker gibi): not "dismissed", hata kodu "dismissed:" önekiyle, updated_at yerinde; kontrol 409
        if (j.state === 'basarisiz') { var ua = j.updated_at; olay(j, 'basarisiz', 'iptal', 'dismissed'); j.updated_at = ua; j.last_error = 'dismissed:' + (j.last_error || ''); }
        else if (!EDITABLE[j.state]) return hata(409, 'state');
        else olay(j, j.state, 'iptal', 'cancelled');
      }
      else if (act === 'done') { if (j.state !== 'kontrol') return hata(409, 'state'); olay(j, 'kontrol', 'yayinlandi', 'user_done'); }
      return cevap(200, { ok: true, job: kopya(j) });
    }
    return { kur: kur, istek: istek, d: function () { return s.d; } };
  };
})();
