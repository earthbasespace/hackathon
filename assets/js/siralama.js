/* Dashboard (Hesabım ve Takımlar): faz ilerleme ve teslimat sıralaması, veri public.siralama() RPC'sinden.
   Yalnızca takım numarası ve sayılar/zamanlar; kişi adı ve bağlantı içeriği yoktur. Girişli takımın satırı vurgulanır.
   Kategori sekmeleri: şimdilik Faz ve Teslimat; yeni kategori KATEGORI listesine eklenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth;
  var kutu = document.querySelector('[data-siralama]');
  if (!kutu) return;
  var FAZ_SAYI = 8, TESLIM_ALAN = 4;   // çalışan simülasyon, yedek demo, veri sayfası, kısa sunum
  var veri = null, kendi = null, secili = 'faz', hata = false;

  function zaman(z) {
    return z ? new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) : '';
  }
  function zamanSira(a, b) { return (a ? Date.parse(a) : Infinity) - (b ? Date.parse(b) : Infinity); }
  var KATEGORI = [
    { id: 'faz', ad: function () { return t('siralama.faz'); },
      sirala: function (a, b) { return ((b.faz == null ? -1 : b.faz) - (a.faz == null ? -1 : a.faz)) || zamanSira(a.faz_zaman, b.faz_zaman) || a.takim_no - b.takim_no; },
      oran: function (r) { return r.faz == null ? 0 : (r.faz + 1) / FAZ_SAYI; },
      deger: function (r) { return r.faz == null ? t('siralama.baslamadi') : t('siralama.faz-kisa') + ' ' + r.faz; },
      alt: function (r) { return zaman(r.faz_zaman); } },
    { id: 'teslim', ad: function () { return t('siralama.teslim'); },
      sirala: function (a, b) { return (b.teslim_sayisi - a.teslim_sayisi) || zamanSira(a.son_teslim, b.son_teslim) || a.takim_no - b.takim_no; },
      oran: function (r) { return Math.min(1, r.teslim_sayisi / TESLIM_ALAN); },
      deger: function (r) { return r.teslim_sayisi + ' / ' + TESLIM_ALAN; },
      alt: function (r) { return zaman(r.son_teslim); } }
  ];
  function kat() { return KATEGORI.filter(function (k) { return k.id === secili; })[0]; }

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
      h += '<ol class="siralama-liste">' + sirali.map(function (r, i) {
        var o = Math.round(k.oran(r) * 100);
        return '<li class="' + (r.takim_no === kendi ? 'kendi' : '') + '"><span class="sir-no">' + (i + 1) + '</span>' +
          '<span class="sir-takim">' + S.esc(t('takim.ad')) + ' ' + r.takim_no + '</span>' +
          '<span class="sir-cubuk" aria-hidden="true"><span style="width:' + o + '%"></span></span>' +
          '<span class="sir-deger">' + S.esc(k.deger(r)) + '<small>' + S.esc(k.alt(r)) + '</small></span></li>';
      }).join('') + '</ol><p class="alan-not">' + S.esc(secili === 'faz' ? t('siralama.not-faz') : t('siralama.not-teslim')) + '</p>';
    }
    kutu.innerHTML = h + '</div>';
  }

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
