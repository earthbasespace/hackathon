/* Dashboard (Hesabım ve Takımlar): takım sıralaması, veri public.siralama() RPC'sinden.
   Yalnızca takım numarası, faz/alan ve zamanlar; kişi adı ve bağlantı içeriği yoktur. Girişli takımın satırı vurgulanır.
   İnfografik: üstte 15–26 Aralık ortak tarih ekseni; her takım tek satır; her biten faz (ya da teslim) bittiği anda bir işaret.
   Ayrıntı (tarih, saat) işaretin üzerine gelince ya da dokununca ipucu olarak görünür; ayrı metin sütunu yoktur.
   Kategori sekmeleri: şimdilik Faz ve Teslimat; yeni kategori KATEGORI listesine eklenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth;
  var kutu = document.querySelector('[data-siralama]');
  if (!kutu) return;
  var TESLIM_ALAN = ['simulasyon', 'yedek', 'veri', 'sunum'];
  // Eksen: 15 Aralık 00:00 – 27 Aralık 00:00 (İstanbul); 12 eşit gün sütunu, son sütun 26 Aralık.
  var BAS = Date.parse('2026-12-15T00:00:00+03:00'), GUN = 864e5, GUN_SAYI = 12, BIT = BAS + GUN_SAYI * GUN;
  var SON_TESLIM = Date.parse('2026-12-26T07:00:00+03:00');
  var veri = null, kendi = null, secili = 'faz', hata = false;
  function alanAd(a) {   // sözlük anahtarları açık yazılır (i18n-esitle dinamik anahtarı silmesin)
    return { simulasyon: t('siralama.alan-simulasyon'), yedek: t('siralama.alan-yedek'), veri: t('siralama.alan-veri'), sunum: t('siralama.alan-sunum') }[a] || a;
  }

  function zaman(z) {
    return new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  function konum(ms) { return Math.max(0, Math.min(100, (ms - BAS) / (BIT - BAS) * 100)); }
  function zamanSira(a, b) { return (a ? Date.parse(a) : Infinity) - (b ? Date.parse(b) : Infinity); }

  // Faz işaretleri: faz_bitis kayıtları; kayıt yoksa en yüksek faz, takım fazının zamanına konur.
  function fazIsaret(r) {
    var l = (r.fazlar || []).map(function (f) { return { no: f.faz, z: f.bitis, elle: f.elle }; });
    if (r.faz != null && r.faz_zaman && !l.some(function (f) { return f.no === r.faz; })) l.push({ no: r.faz, z: r.faz_zaman });
    return l.map(function (f) {
      return { etiket: String(f.no), ipucu: t('siralama.faz-kisa') + ' ' + f.no + ' · ' + zaman(f.z) + (f.elle ? ' *' : ''), z: Date.parse(f.z) };
    });
  }
  function teslimIsaret(r) {
    return (r.teslimler || []).map(function (b) {
      var i = TESLIM_ALAN.indexOf(b.alan);
      return { etiket: String(i + 1), ipucu: alanAd(b.alan) + ' · ' + zaman(b.zaman), z: Date.parse(b.zaman) };
    });
  }

  var KATEGORI = [
    { id: 'faz', ad: function () { return t('siralama.faz'); }, isaret: fazIsaret,
      sirala: function (a, b) { return ((b.faz == null ? -1 : b.faz) - (a.faz == null ? -1 : a.faz)) || zamanSira(a.faz_zaman, b.faz_zaman) || a.takim_no - b.takim_no; },
      bos: function (r) { return r.faz == null; }, bosMetin: function () { return t('siralama.baslamadi'); },
      ozet: function (r) { return r.faz == null ? t('siralama.baslamadi') : t('siralama.faz-kisa') + ' ' + r.faz; } },
    { id: 'teslim', ad: function () { return t('siralama.teslim'); }, isaret: teslimIsaret,
      sirala: function (a, b) { return (b.teslim_sayisi - a.teslim_sayisi) || zamanSira(a.son_teslim, b.son_teslim) || a.takim_no - b.takim_no; },
      bos: function (r) { return !r.teslim_sayisi; }, bosMetin: function () { return t('siralama.teslim-yok'); },
      ozet: function (r) { return r.teslim_sayisi + ' / ' + TESLIM_ALAN.length; } }
  ];
  function kat() { return KATEGORI.filter(function (k) { return k.id === secili; })[0]; }

  function eksen() {
    var h = '<div class="sir-eksen" aria-hidden="true">';
    for (var i = 0; i < GUN_SAYI; i++) h += '<span style="left:' + (i / GUN_SAYI * 100) + '%;width:' + (100 / GUN_SAYI) + '%">' + (15 + i) + '</span>';
    return h + '</div>';
  }
  function izgara() {   // gün çizgileri, bugün ve son teslim
    var h = '';
    for (var i = 1; i < GUN_SAYI; i++) h += '<i class="sir-gun" style="left:' + (i / GUN_SAYI * 100) + '%"></i>';
    var simdi = Date.now();
    if (simdi > BAS && simdi < BIT) h += '<i class="sir-bugun" style="left:' + konum(simdi) + '%"></i>';
    if (secili === 'teslim') h += '<i class="sir-son" style="left:' + konum(SON_TESLIM) + '%"></i>';
    return h;
  }

  function satir(r, i, k) {
    var is = k.isaret(r).sort(function (a, b) { return a.z - b.z; });
    var son = is.length ? konum(is[is.length - 1].z) : 0;
    var isaretler = is.map(function (m) {
      return '<span class="sir-isaret" tabindex="0" data-x="' + konum(m.z) + '" style="left:' + konum(m.z) + '%" aria-label="' + S.esc(m.ipucu) + '" data-ipucu="' + S.esc(m.ipucu) + '">' + S.esc(m.etiket) + '</span>';
    }).join('');
    var ad = t('takim.ad') + ' ' + r.takim_no;
    return '<li class="' + (r.takim_no === kendi ? 'kendi' : '') + '"><span class="sir-no">' + (i + 1) + '</span>' +
      '<span class="sir-takim">' + S.esc(ad) + '<span class="gizli">: ' + S.esc(k.ozet(r)) + '</span></span>' +
      '<span class="sir-iz">' + izgara() + (is.length ? '<i class="sir-yol" style="width:' + son + '%"></i>' : '') +
      (k.bos(r) ? '<span class="sir-bos">' + S.esc(k.bosMetin()) + '</span>' : '') + isaretler + '</span></li>';
  }

  function ciz() {
    var h = '<h2 id="siralama-b">' + S.esc(t('siralama.baslik')) + '</h2>' +
      '<div class="sekme-dugmeler" role="tablist" aria-labelledby="siralama-b">' + KATEGORI.map(function (k) {
        return '<button type="button" role="tab" id="sir-' + k.id + '" aria-controls="sir-panel" aria-selected="' + (k.id === secili) + '"' +
          (k.id === secili ? '' : ' tabindex="-1"') + ' data-kat="' + k.id + '">' + S.esc(k.ad()) + '</button>';
      }).join('') + '</div><div id="sir-panel" role="tabpanel" aria-labelledby="sir-' + secili + '">';
    if (hata) h += '<p>' + S.esc(t('siralama.hata')) + '</p>';
    else if (!veri) h += '<p>' + S.esc(t('genel.yukleniyor')) + '</p>';
    else {
      var k = kat(), sirali = veri.slice().sort(k.sirala), benim = null;
      if (kendi != null) sirali.forEach(function (r, i) { if (r.takim_no === kendi) benim = i + 1; });
      if (benim) h += '<p class="siralama-benim"><span class="no-buyuk">' + benim + '</span> / ' + sirali.length + ' <span>' + S.esc(t('siralama.siran')) + '</span></p>';
      h += '<div class="sir-tablo"><div class="sir-bas"><span></span><span class="sir-ay">' + S.esc(t('siralama.aralik')) + '</span>' + eksen() + '</div>' +
        '<ol class="siralama-liste">' + sirali.map(function (r, i) { return satir(r, i, k); }).join('') + '</ol></div>';
      h += '<p class="alan-not">' + S.esc(secili === 'faz' ? t('siralama.not-faz') : t('siralama.not-teslim')) + '</p>';
      if (secili === 'teslim') h += '<p class="sir-anahtar">' + TESLIM_ALAN.map(function (a, i) {
        return '<span><b>' + (i + 1) + '</b> ' + S.esc(alanAd(a)) + '</span>';
      }).join('') + '</p>';
    }
    kutu.innerHTML = h + '</div>';
    aralikla();
  }

  // Aynı ana düşen işaretler üst üste binmesin: piksel cinsinden en az bir işaret genişliği aralık.
  function aralikla() {
    Array.prototype.forEach.call(kutu.querySelectorAll('.sir-iz'), function (iz) {
      var w = iz.clientWidth, onceki = -1e9;
      Array.prototype.forEach.call(iz.querySelectorAll('.sir-isaret'), function (m) {
        var x = Number(m.getAttribute('data-x')) / 100 * w, en = m.offsetWidth + 2;
        if (x - onceki < en) x = onceki + en;
        onceki = x;
        m.style.left = x + 'px';
      });
    });
  }
  window.addEventListener('resize', aralikla);

  kutu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kat]');
    if (!b) return;
    secili = b.getAttribute('data-kat');
    ciz();
    kutu.querySelector('[data-kat="' + secili + '"]').focus();
  });
  kutu.addEventListener('keydown', function (e) {
    if (!e.target.closest('[role=tab]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var i = KATEGORI.map(function (k) { return k.id; }).indexOf(secili);
    secili = KATEGORI[(i + (e.key === 'ArrowRight' ? 1 : KATEGORI.length - 1)) % KATEGORI.length].id;
    ciz();
    kutu.querySelector('[data-kat="' + secili + '"]').focus();
  });

  I.hazir.then(function () {
    ciz();
    var p = A.oturumVar() ? A.profil().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([p, A.istemci()]).then(function (r) {
      if (r[0] && r[0].rol === 'takim') kendi = r[0].takim_no;
      return r[1].rpc('siralama');
    }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      veri = r.data;
      ciz();
    });
  }).catch(function () { hata = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
