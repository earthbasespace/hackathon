/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Teslim: iki bölüm (Teslim Paketi, Yükle), dokuz bağlantı alanı. Eski anahtarlar korunur: AI APP = simulasyon, GAMEPLAY = yedek;
   yeni beş alan teslim_ek tablosundadır. Artık istenmeyen alanlarda (gunluk: "Önceki alan", diger1 ve diger2: "Ek dosya") kayıt varsa görünür kalır.
   Takım kendi bağlantılarını kaydeder; takımın fazı Fazlar sayfasında "Fazı bitirdim" ile işaretlenen en yüksek fazdır
   (zamanı ve işaretleyen kişiyle, veritabanı kendiliğinden yazar). Takım altta bütün takımların durumunu (bağlantısız) görür;
   jüri / organizatör bütün takımların bağlantılarını okur.
   Yetki denetimi veritabanındadır (RLS); burada yalnızca görünüm vardır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc;
  var hedef = document.querySelector('[data-teslim]');
  if (!hedef || !A.oturumVar()) return;
  var GRUP = [{ id: 'paket', alanlar: ['simulasyon', 'showreel', 'pitch', 'yedek', 'sunum'] }, { id: 'yukle', alanlar: ['proje', 'dr', 'yl', 'fazsunum', 'veri', 'kurallar', 'konsept', 'kazanim', 'katki', 'rapor'] }];
  // Tablo sırası: tek çerçevede takım sunumu ve 12 bölümü (numara = sıra), sonra AI APP ve AI raporu
  var BOLUM = ['showreel', 'proje', 'dr', 'yl', 'fazsunum', 'veri', 'kurallar', 'konsept', 'pitch', 'yedek', 'kazanim', 'katki'];
  var CERCEVE = ['sunum'].concat(BOLUM), ALANLAR = CERCEVE.concat('simulasyon', 'rapor'), ESKI = ['gunluk', 'diger1', 'diger2'], EK = ['showreel', 'pitch', 'kurallar', 'konsept', 'rapor', 'proje', 'dr', 'yl', 'fazsunum', 'kazanim', 'katki'];
  var IKON = { simulasyon: 'ekran', yedek: 'oyun', showreel: 'film', pitch: 'kivilcim', sunum: 'sunum', veri: 'veri', kurallar: 'liste', konsept: 'rota', rapor: 'takvim', proje: 'sunum', dr: 'sunum', yl: 'sunum', fazsunum: 'sunum', kazanim: 'kivilcim', katki: 'kivilcim' };
  var TAM = window.GirisAyar.takimTam;   // false: takım yalnızca kendi teslimini görür
  var grup = location.hash === '#yukle' ? 'yukle' : 'paket';
  var FAZ_EN = ['Setup', 'Understanding and research', 'Planning', 'Assets', 'Core', 'Interface', 'Testing and polish', 'Publishing and presentation'];
  var FAZ_FR = ['Installation', 'Compréhension et recherche', 'Planification', 'Modèles', 'Noyau', 'Interface', 'Tests et peaufinage', 'Publication et présentation'];
  var db = null, profil = null, fazlar = [], satirlar = [], fazDurum = [], takimAd = {}, mesajlar = {}, taslak = {}, ozet = null, ozetHata = false, kilitli = false, kartlar = {}, zamanlar = {};

  function alanAd(a) {
    if (ESKI.indexOf(a) >= 0) return a === 'gunluk' ? t('teslim.onceki') + ': ' + t('teslim.eski-gunluk') : t('teslim.ek-dosya') + (a === 'diger2' ? ' 2' : '');
    return { simulasyon: t('teslim.simulasyon'), yedek: t('teslim.yedek'), showreel: t('teslim.showreel'), pitch: t('teslim.pitch'), sunum: t('teslim.sunum'),
      veri: t('teslim.veri'), kurallar: t('teslim.kurallar'), konsept: t('teslim.konsept'), rapor: t('teslim.rapor'),
      proje: t('sunum.proje'), dr: t('sunum.dr'), yl: t('sunum.yl'), fazsunum: t('sunum.faz'), kazanim: t('sunum.kazanim'), katki: t('sunum.katki') }[a];
  }
  function no12(a) { return BOLUM.indexOf(a) + 1; }
  function etiket(a) { return (no12(a) ? no12(a) + ' · ' : '') + alanAd(a); }
  // Tablo başlığında takım sunumu ile 1–12'yi saran sarı çerçevenin parçaları
  function cerceve(a) { var i = CERCEVE.indexOf(a); return i < 0 ? '' : ' paket' + (i === 0 ? ' paket-ilk' : i === CERCEVE.length - 1 ? ' paket-son' : ''); }
  function tabloBas(once, l, sonra) { return '<thead><tr>' + once + l.map(sutunBas).join('') + sonra + '</tr></thead>'; }
  function duzTh(m) { return '<th scope="col">' + esc(m) + '</th>'; }
  // Tablo başlığı: kısa ad ve bilgi düğmesi tek satırda.
  // 12 bölüm yalnızca numarayla görünür; adı üstteki şemada ve numaranın üstüne gelince çıkar. Takım sunumu sarı, AI APP mavidir.
  function sutunBas(a) {
    var eski = ESKI.indexOf(a) >= 0, n = no12(a), ad = a === 'rapor' ? t('teslim.rapor-kisa') : a === 'sunum' ? t('sunum.baslik') : alanAd(a);
    return '<th scope="col" class="orta' + (eski ? ' sutun-eski' : cerceve(a)) + '"' + '>' + (eski ? '<span class="sutun-bas"><span>' + esc(ad) + '</span></span>' :
      '<button type="button" class="sutun-dugme' + (n ? ' sutun-no' : a === 'simulasyon' ? ' sutun-app' : a === 'sunum' ? ' sutun-sunum' : '') + '" aria-expanded="false" data-bilgi="' + esc((n ? P_AD[PLAN[n - 1]]() + '|' + P_NE[PLAN[n - 1]]() : ad + '|' + alanBilgi(a))) + '" aria-label="' + esc(etiket(a)) + '">' + (n || esc(ad)) + '</button>') + '</th>';
  }
  // Biçim: alan adının altındaki çipler ("|" ile ayrılır).
  function alanBicim(a) {
    return ({ simulasyon: t('teslim.simulasyon-bicim'), yedek: t('teslim.yedek-bicim'), showreel: t('teslim.showreel-bicim'), pitch: t('teslim.pitch-bicim'), sunum: t('teslim.sunum-bicim'),
      veri: t('teslim.veri-bicim'), kurallar: t('teslim.kurallar-bicim'), konsept: t('teslim.konsept-bicim'), rapor: t('teslim.rapor-bicim'), proje: 'PPT' }[a] || '').split('|').filter(Boolean);
  }
  // Bilgi balonu: ilk parça ne olduğu, sonrakiler madde.
  function alanBilgi(a) {
    return { simulasyon: t('teslim.simulasyon-bilgi'), yedek: t('teslim.yedek-bilgi'), showreel: t('teslim.showreel-bilgi'), pitch: t('teslim.pitch-bilgi'), sunum: t('teslim.sunum-bilgi'),
      veri: t('teslim.veri-bilgi'), kurallar: t('teslim.kurallar-bilgi'), konsept: t('teslim.konsept-bilgi'), rapor: t('teslim.rapor-bilgi') }[a] || (no12(a) ? P_NE[PLAN[no12(a) - 1]]() : '');
  }
  function eskiDolu(no) { return ESKI.filter(function (a) { return satirlar.some(function (s) { return s.alan === a && s.url && (no == null || s.takim_no === no); }); }); }
  function fazAd(i) { return t('teslim.faz') + ' ' + i + ' · ' + I.sec({ tr: fazlar[i] && fazlar[i].ad, en: FAZ_EN[i], fr: FAZ_FR[i] }); }
  function tarih(z) {
    return z ? new Date(z).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) : '';
  }
  function gecerli(u) {
    if (!/^https:\/\/[^\s<>"]+$/.test(u) || u.length > 2000) return false;
    try { return new URL(u).protocol === 'https:'; } catch (e) { return false; }
  }
  // AI APP ve önceki alanlar her https adresini alır; ötekiler yalnızca bu alan adlarını (alt alan adları dahil).
  var ALAN_ADLARI = ['github.com', 'github.io', 'drive.google.com', 'docs.google.com', 'youtube.com', 'youtu.be', 'vimeo.com'];
  var KISITLI = ['yedek', 'showreel', 'pitch', 'sunum', 'veri', 'kurallar', 'konsept', 'rapor', 'proje', 'dr', 'yl', 'fazsunum', 'kazanim', 'katki'];
  function alanAdiUygun(a, u) {
    if (KISITLI.indexOf(a) < 0) return true;
    var h = new URL(u).hostname.toLowerCase();
    return ALAN_ADLARI.some(function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; });
  }
  function bul(no, a) { return satirlar.filter(function (s) { return s.takim_no === no && s.alan === a; })[0] || { url: '', guncelleme: null }; }
  function mesajHtml(k) { return '<p class="form-mesaj" role="status" id="m-' + k + '"></p>'; }
  // Önce boş bölge çizilir, metin sonra yazılır: ekran okuyucu değişikliği duyurur.
  function mesajYaz() {
    Object.keys(mesajlar).forEach(function (k) {
      var el = document.getElementById('m-' + k), m = mesajlar[k];
      if (!el) return;
      el.className = 'form-mesaj' + (m === 'tamam' ? ' form-mesaj--tamam' : '');
      el.textContent = m === 'tamam' ? t('teslim.kaydedildi') : m === 'kilit' ? t('kilit.teslim') : m === 'kayit' ? t('teslim.hata-kayit')
        : (m === 'https' ? t('teslim.hata-https') : '') + (KISITLI.indexOf(k) >= 0 ? ' ' + t('teslim.hata-alan') + ' ' + ALAN_ADLARI.join(', ') + '.' : '');
    });
  }

  function kartHtml(no, a) {
    var s = bul(no, a), ad = alanAd(a), deger = taslak[a] != null ? taslak[a] : s.url, eski = ESKI.indexOf(a) >= 0;
    return '<li class="kart alan-kart' + (s.url ? ' dolu' : '') + '"><form data-alan="' + a + '" novalidate><div class="teslim-ust"><span class="ikon-kutu">' + S.ikon(IKON[a] || 'liste') + '</span><div><label for="u-' + a + '">' + (no12(a) ? '<b class="alan-no">' + no12(a) + '</b> ' : '') + esc(ad) + '</label>' +
      '<p class="teslim-bicim">' + (eski ? esc(t('teslim.onceki-not')) : alanBicim(a).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('')) + '</p></div>' + (eski ? '' : S.bilgi(alanBilgi(a), ad)) + '</div><div class="alan-satir">' +
      '<input id="u-' + a + '" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://" maxlength="2000" value="' + esc(deger) + '"' + (kilitli ? ' readonly' : '') + ' aria-describedby="m-' + a + '">' +
      '<button id="k-' + a + '" class="dugme dugme-kucuk"' + (kilitli ? ' disabled' : '') + '>' + esc(t('teslim.kaydet')) + '<span class="gizli"> ' + esc(ad) + '</span></button></div>' +
      '<p class="alan-tarih">' + (s.url ? varIsaret(ad, s.guncelleme, s.url) : yokIsaret()) + (s.guncelleme && s.url ? ' <span>' + esc(t('teslim.guncelleme')) + ' ' + esc(tarih(s.guncelleme)) + '</span>' : '') + '</p>' +
      mesajHtml(a) + '</form></li>';
  }
  function grupAd(g) { return g === 'paket' ? t('teslim.paket') : t('teslim.yukle'); }
  function takimHtml() {
    var no = profil.takim_no, f = fazDurum[0] || {}, eski = eskiDolu(no);
    var liste = GRUP.filter(function (g) { return g.id === grup; })[0].alanlar;
    return '<h2 id="teslim-b" class="gizli">' + esc(t('teslim.baglantilar')) + ' · ' + esc(t('takim.ad')) + ' ' + no + '</h2>' +
      (kilitli ? '<p class="not-kutu">' + S.ikon('kilit') + ' ' + esc(t('kilit.teslim')) + '</p>' : '') +
      '<div class="teslim-sekmeler" role="tablist" aria-labelledby="teslim-b">' + GRUP.map(function (g) {
        var n = g.alanlar.filter(function (a) { return bul(no, a).url; }).length;
        return '<button type="button" role="tab" id="g-' + g.id + '" data-grup="' + g.id + '" aria-controls="teslim-panel" aria-selected="' + (g.id === grup) + '"' + (g.id === grup ? '' : ' tabindex="-1"') + '>' +
          S.ikon(g.id === 'paket' ? 'odul' : 'teslim') + ' ' + esc(grupAd(g.id)) + ' <small>' + n + ' / ' + g.alanlar.length + '</small></button>';
      }).join('') + '</div>' +
      '<div id="teslim-panel" role="tabpanel" aria-labelledby="g-' + grup + '"><ul class="izgara izgara-2 alan-liste">' + liste.map(function (a) { return kartHtml(no, a); }).join('') + '</ul>' +
      '<p class="alan-not">' + esc(t('teslim.paylasim')) + '</p>' +
      (grup === 'yukle' && TAM ? '<p class="alan-not"><a href="promptlar.html">' + esc(t('teslim.prompt-bag')) + '</a></p>' : '') + '</div>' +
      (eski.length ? '<ul class="izgara izgara-2 alan-liste onceki-alan">' + eski.map(function (a) { return kartHtml(no, a); }).join('') + '</ul>' : '') +
      '<p class="teslim-faz"><b>' + esc(t('teslim.faz-sec')) + ':</b> ' + (f.faz == null ? esc(t('teslim.faz-yok')) : esc(fazAd(f.faz)) + (f.guncelleme ? ' · ' + esc(tarih(f.guncelleme)) : '') + (f.kim ? ' · ' + esc(f.kim) : '')) +
      (TAM ? ' <a href="yol-haritasi.html">' + esc(t('nav.yol-haritasi')) + '</a>' : '') + '</p>' + (TAM ? tumHtml() : '<div class="bolum-blok">' + planHtml() + '</div>');
  }

  // Artı: yüklendi (bağlantı varsa basınca doğrudan açılır, yoksa zamanı gösterir). Eksi: henüz yok.
  function varIsaret(ad, z, url) {
    var ne = t('teslim.yuklendi') + (z ? ': ' + tarih(z) : '');
    if (gecerli(url || '')) return '<a class="durum-isaret durum-isaret--var" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(ad + ' · ' + ne) + '" aria-label="' + esc(ad + ': ' + t('teslim.ac') + ' ' + t('genel.yeni-sekme')) + '">+</a>';
    return '<button type="button" class="durum-isaret durum-isaret--var" aria-expanded="false" data-bilgi="' + esc(ad + '|' + ne) + '" aria-label="' + esc(ad + ': ' + t('teslim.yuklendi')) + '">+</button>';
  }
  // Takım satırındaki "i": hangi hesap, neyi, hangi gün ve saatte yükledi. l: [[alan, zaman]]
  function ayrinti(n, l) {
    return l.length ? S.bilgi([t('teslim.hesaptan').replace('{n}', n)].concat(l.map(function (x) { return etiket(x[0]) + (x[1] ? ': ' + tarih(x[1]) : ''); })).join('|'), t('takim.ad') + ' ' + n) : '';
  }
  function yokIsaret() { return '<span class="durum-isaret durum-isaret--yok" role="img" aria-label="' + esc(t('teslim.yok')) + '" title="' + esc(t('teslim.yok')) + '">−</span>'; }
  function takimBas(n, yedek, l) {   // mini logo, takım fotoğrafı, numara, takım adı, teslim ayrıntısı
    var k = kartlar[n] || {}, no = t('takim.ad') + ' ' + n, ad = k.ad || yedek;
    return '<span class="takim-bas">' + S.takimGorsel(k, no) + '<span><span class="takim-soz">' + esc(t('takim.ad')) + ' </span>' + n + (ad ? '<small>' + esc(ad) + '</small>' : '') + '</span>' + ayrinti(n, l) + '</span>';
  }
  /* Takım sunumu = 12 bölüm, artılarla bağlı; tablodaki numaraların karşılığı. */
  var PLAN = ['showreel', 'proje', 'dr', 'yl', 'faz', 'veri', 'kaynak', 'konsept', 'pitch', 'gameplay', 'kazanim', 'katki'];
  var P_AD = { showreel: function () { return t('sunum.showreel'); }, proje: function () { return t('sunum.proje'); }, dr: function () { return t('sunum.dr'); }, yl: function () { return t('sunum.yl'); }, faz: function () { return t('sunum.faz'); }, veri: function () { return t('sunum.veri'); },
    kaynak: function () { return t('sunum.kaynak'); }, konsept: function () { return t('sunum.konsept'); }, pitch: function () { return t('sunum.pitch'); }, gameplay: function () { return t('sunum.gameplay'); }, kazanim: function () { return t('sunum.kazanim'); }, katki: function () { return t('sunum.katki'); } };
  var P_NE = { showreel: function () { return t('sunum.showreel-ne'); }, proje: function () { return t('sunum.proje-ne'); }, dr: function () { return t('sunum.dr-ne'); }, yl: function () { return t('sunum.yl-ne'); }, faz: function () { return t('sunum.faz-ne'); }, veri: function () { return t('sunum.veri-ne'); },
    kaynak: function () { return t('sunum.kaynak-ne'); }, konsept: function () { return t('sunum.konsept-ne'); }, pitch: function () { return t('sunum.pitch-ne'); }, gameplay: function () { return t('sunum.gameplay-ne'); }, kazanim: function () { return t('sunum.kazanim-ne'); }, katki: function () { return t('sunum.katki-ne'); } };
  function planHtml() {   // minik kutular; açıklama üstüne gelince ya da dokununca
    return '<section class="sunum-plan" aria-labelledby="plan-b"><h3 id="plan-b">' + esc(t('teslim.paket')) + '</h3><button type="button" class="plan-sunum" aria-expanded="false" data-bilgi="' + esc(t('sunum.kural')) + '">' + S.ikon('sunum') + ' ' + esc(t('sunum.baslik')) + '</button><i class="plan-esit" aria-hidden="true">=</i><ol class="plan-dizi">' + PLAN.map(function (b, i) {
      return '<li><button type="button" aria-expanded="false" data-bilgi="' + esc(P_AD[b]() + '|' + P_NE[b]()) + '"><b>' + (i + 1) + '</b> ' + esc(P_AD[b]()) + '</button></li>';
    }).join('') + '</ol></section>';
  }
  /* Bütün takımlar: yalnızca yüklendi / yok. Veritabanı bağlantı değerini döndürmez (teslim_durum). */
  function tumHtml() {
    var h = '<div class="bolum-blok"><div class="plan-bas"><h2 id="tum-b">' + esc(t('teslim.tum-baslik')) + '</h2>' + S.bilgi(t('teslim.tum-metin'), t('teslim.tum-baslik')) + '</div>' + planHtml();
    if (!ozet) return h + '<p role="status">' + esc(ozetHata ? t('teslim.tum-hata') : t('genel.yukleniyor')) + '</p></div>';
    return h + '<div class="tablo-kap" tabindex="0" role="region" aria-labelledby="tum-b"><table class="juri-tablo tum-tablo">' + tabloBas(duzTh(t('takim.ad')), ALANLAR, duzTh(t('teslim.faz')) + duzTh(t('teslim.son-guncelleme'))) + '<tbody>' +
      ozet.map(function (o) {
        var ben = o.takim_no === profil.takim_no, z = zamanlar[o.takim_no] || {};
        return '<tr' + (ben ? ' class="kendi"' : '') + '><th scope="row">' + takimBas(o.takim_no, '', ALANLAR.filter(function (a) { return o.alanlar.indexOf(a) >= 0; }).map(function (a) { return [a, z[a] || (ben ? bul(o.takim_no, a).guncelleme : '')]; })) + (ben ? '<small>' + esc(t('teslim.senin')) + '</small>' : '') + '</th>' +
          ALANLAR.map(function (a) {
            return '<td class="orta" data-etiket="' + esc(etiket(a)) + '">' + (o.alanlar.indexOf(a) >= 0 ? varIsaret(etiket(a), z[a] || (ben ? bul(o.takim_no, a).guncelleme : ''), ben ? bul(o.takim_no, a).url : '') : yokIsaret()) + '</td>';
          }).join('') +
          '<td data-etiket="' + esc(t('teslim.faz')) + '">' + fazNo(o.faz, o.faz_zaman, o.faz_kim, o.faz_elle) + '</td>' +
          '<td data-etiket="' + esc(t('teslim.son-guncelleme')) + '">' + (o.guncelleme ? esc(tarih(o.guncelleme)) : yokIsaret()) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
  }
  function fazNo(i, z, kim, elle) {   // yalnızca rakam; adı, zamanı ve işaretleyen balonda
    if (i == null) return yokIsaret();
    return '<button type="button" class="faz-no" aria-expanded="false" data-bilgi="' + esc([fazAd(i), z ? tarih(z) + (elle ? ' *' : '') : '', kim || ''].filter(Boolean).join('|')) + '" aria-label="' + esc(fazAd(i)) + '">' + i + '</button>';
  }
  function ozetAl() {
    if (profil.rol !== 'takim' || !TAM) return;
    // Alanların yüklenme zamanı sıralama verisinden gelir (herkese açık, bağlantı içermez)
    db.rpc('siralama').then(veri).then(function (l) { zamanlar = {}; l.forEach(function (r) { var m = zamanlar[r.takim_no] = {}; (r.teslimler || []).forEach(function (b) { m[b.alan] = b.zaman; }); }); if (ozet) ciz(); }, function (e) { console.warn('[teslim] ' + e.message); });
    db.rpc('teslim_durum').then(veri).then(function (l) { ozet = l; ozetHata = false; }, function (e) { ozetHata = true; console.warn('[teslim] ' + e.message); }).then(ciz);
  }

  function juriHtml() {
    var h = '', SUTUN = ALANLAR.concat(eskiDolu(null));
    Object.keys(takimAd).map(Number).sort(function (a, b) { return a - b; }).forEach(function (no) {
      var f = fazDurum.filter(function (x) { return x.takim_no === no; })[0] || {}, ad = takimAd[no] || '';
      var genel = new RegExp('^Takım ' + no + '$').test(ad) || !ad;
      h += '<tr><th scope="row">' + takimBas(no, genel ? '' : ad, SUTUN.map(function (a) { return [a, bul(no, a)]; }).filter(function (x) { return x[1].url; }).map(function (x) { return [x[0], x[1].guncelleme]; })) + '</th>' +
        '<td data-etiket="' + esc(t('teslim.faz')) + '">' + fazNo(f.faz, f.guncelleme, f.kim) + '</td>' +
        SUTUN.map(function (a) {
          var s = bul(no, a);
          return '<td class="orta" data-etiket="' + esc(etiket(a)) + '">' + (s.url ? varIsaret(t('takim.ad') + ' ' + no + ' · ' + etiket(a), s.guncelleme, s.url) : ESKI.indexOf(a) >= 0 ? '<span class="soluk-metin" title="' + esc(t('teslim.istenmiyor')) + '"><span aria-hidden="true">–</span><span class="gizli">' + esc(t('teslim.istenmiyor')) + '</span></span>' : yokIsaret()) + '</td>';
        }).join('') + '</tr>';
    });
    return '<h2 id="teslim-b">' + esc(t('teslim.juri-baslik')) + '</h2>' + planHtml() + '<div class="tablo-kap tablo-teslim" tabindex="0" role="region" aria-labelledby="teslim-b"><table class="juri-tablo">' + tabloBas(duzTh(t('takim.ad')) + duzTh(t('teslim.faz')), SUTUN, '') + '<tbody>' + h + '</tbody></table></div>';
  }

  function ciz() {
    if (!profil) return;
    var odak = document.activeElement && hedef.contains(document.activeElement) ? document.activeElement.id : '';
    hedef.innerHTML = profil.rol === 'juri' ? juriHtml() : takimHtml();
    if (odak && document.getElementById(odak)) document.getElementById(odak).focus();
    setTimeout(mesajYaz, 50);
  }

  function kaydet(anahtar, soz) {
    soz.then(function (r) {
      if (r.error || !r.data || r.data.length !== 1) throw new Error(r.error ? r.error.message : 'satır yok');
      satirlar = satirlar.filter(function (s) { return s.alan !== anahtar || s.takim_no !== profil.takim_no; }).concat(r.data);
      delete taslak[anahtar];
      mesajlar[anahtar] = 'tamam';
      ozetAl();
    }).catch(function (e) { if (/takim-kilitli/.test(e.message)) kilitli = true; mesajlar[anahtar] = kilitli ? 'kilit' : 'kayit'; console.warn('[teslim] ' + e.message); }).then(ciz);
  }

  hedef.addEventListener('input', function (e) {
    var f = e.target.closest('[data-alan]');
    if (f) taslak[f.getAttribute('data-alan')] = e.target.value;
  });
  function grupSec(g) { grup = g; mesajlar = {}; ciz(); document.getElementById('g-' + g).focus({ preventScroll: true }); }
  hedef.addEventListener('click', function (e) { var b = e.target.closest('[data-grup]'); if (b) grupSec(b.getAttribute('data-grup')); });
  hedef.addEventListener('keydown', function (e) {
    if (e.target.closest('[data-grup]') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); grupSec(grup === 'paket' ? 'yukle' : 'paket'); }
  });
  hedef.addEventListener('submit', function (e) {
    e.preventDefault();
    if (kilitli) return;
    var a = e.target.getAttribute('data-alan'), u = e.target.querySelector('input').value.trim();
    mesajlar = {};
    if (u && !gecerli(u)) { taslak[a] = u; mesajlar[a] = 'https'; ciz(); return; }
    if (u && !alanAdiUygun(a, u)) { taslak[a] = u; mesajlar[a] = 'alan'; ciz(); return; }
    taslak[a] = u;
    ciz();
    kaydet(a, db.from(EK.indexOf(a) >= 0 ? 'teslim_ek' : 'teslim_baglanti').update({ url: u }).eq('takim_no', profil.takim_no).eq('alan', a).select('takim_no,alan,url,guncelleme'));
  });
  function veri(r) { if (r.error) throw new Error(r.error.message); return r.data; }
  S.takimKart().then(function (m) { kartlar = m; ciz(); });
  A.profil().then(function (p) {
    if (!p) return null;
    return A.istemci().then(function (c) {
      db = c;
      return Promise.all([S.veri('data/fazlar-kisa.json'), db.from('teslim_baglanti').select('takim_no,alan,url,guncelleme').then(veri),
        db.from('takim_faz').select('takim_no,faz,guncelleme,kim').then(veri), db.from('takimlar').select('no,ad,tanitim').then(veri), I.hazir,
        db.from('teslim_ek').select('takim_no,alan,url,guncelleme').then(veri), db.rpc('takim_kilit').then(veri)]);
    }).then(function (r) {
      fazlar = r[0].fazlar; satirlar = r[1].concat(r[5]); fazDurum = r[2];
      r[3].forEach(function (x) { if (!x.tanitim) takimAd[x.no] = x.ad; });   // tanıtım takımı jüri listesinde yok
      kilitli = p.rol === 'takim' && !!(r[6][0] && r[6][0].kilitli);
      profil = p;
      ciz();
      ozetAl();
    });
  }).catch(function (e) {
    console.warn('[teslim] ' + e.message);
    I.hazir.then(function () { hedef.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; });
  });
  document.addEventListener('dil-degisti', ciz);
})();
