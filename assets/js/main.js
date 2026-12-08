/* Ortak davranış: menü, dil düğmeleri, arka plan kayması, iç sayfa kapısı, adımlar, kişiler, kurumlar, takımlar. */
(function () {
  'use strict';
  var I = window.I18N;
  var kok = document.documentElement;
  kok.classList.remove('no-js');
  kok.classList.add('js');

  function hepsi(s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function guvenliUrl(u) { return typeof u === 'string' && /^(https:\/\/[^\s]+|\.\/[A-Za-z0-9_\-./#?=&]+|[a-z0-9\-]+\.html(#[\w-]+)?)$/i.test(u.trim()) ? u.trim() : ''; }
  function ikon(ad) { return '<svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/img/ikonlar.svg#' + esc(ad) + '"></use></svg>'; }
  function veri(yol) {
    return fetch(yol, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(yol + ' yüklenemedi (' + r.status + ')');
      return r.json();
    });
  }
  function depoOku(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function depoYaz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* yok say */ } }
  function cip(durum) {
    var etiket = { tamam: I.t('cip.tamam', 'Tamam'), sirada: I.t('cip.sirada', 'Sırada'), yakinda: I.t('cip.yakinda', 'Yakında'), hazir: I.t('cip.hazir', 'Hazırlanıyor') }[durum] || durum;
    return '<span class="cip cip--' + esc(durum) + '">' + esc(etiket) + '</span>';
  }
  function disBag(url, metin) {
    var u = guvenliUrl(url);
    if (!u) return '';
    return '<a class="dis-bag" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(metin) +
      '<span class="gizli"> ' + esc(I.t('genel.yeni-sekme', '(yeni sekmede açılır)')) + '</span></a>';
  }
  window.Site = { esc: esc, ikon: ikon, veri: veri, cip: cip, disBag: disBag, guvenliUrl: guvenliUrl };

  /* ---------- İç sayfa kapısı ---------- */
  if (document.body.getAttribute('data-katman') === 'ic' && window.Auth && !window.Auth.requireLogin()) {
    window.location.replace('index.html');
    return;
  }

  /* ---------- Menü ---------- */
  /* Herkese açık sitede #ana-menu, iç sayfalarda #ic-acilir (1100 px ve altı).
     Esc ve dışarı tıklama kapatır; açıkken odak listeye geçer, sayfa kaydırması kilitlenir. */
  var menuDugme = document.querySelector('.menu-dugme');
  var nav = menuDugme && document.getElementById(menuDugme.getAttribute('aria-controls'));
  if (menuDugme && nav) {
    var genis = window.matchMedia(document.querySelector('.bas--ic') ? '(min-width: 1101px)' : '(min-width: 1100px)');
    var menuAcik = function () { return nav.classList.contains('acik'); };
    var menuKapat = function (odakDon) {
      if (!menuAcik()) return;
      nav.classList.remove('acik');
      menuDugme.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('menu-kilit');
      if (odakDon) menuDugme.focus();
    };
    var menuAc = function () {
      nav.classList.add('acik');
      menuDugme.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('menu-kilit');
      var hedef = nav.querySelector('[aria-current="page"]') || nav.querySelector('a');
      if (hedef) hedef.focus({ preventScroll: true });
      if (hedef && hedef.scrollIntoView) hedef.scrollIntoView({ block: 'nearest' });
    };
    menuDugme.addEventListener('click', function () { if (menuAcik()) menuKapat(false); else menuAc(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuAcik()) { e.preventDefault(); menuKapat(true); }
    });
    document.addEventListener('click', function (e) {
      if (menuAcik() && !nav.contains(e.target) && !menuDugme.contains(e.target)) menuKapat(false);
    });
    /* Odak listeden çıkarsa (Tab ile) menü kapanır. */
    nav.addEventListener('focusout', function (e) {
      if (menuAcik() && e.relatedTarget && !nav.contains(e.relatedTarget) && e.relatedTarget !== menuDugme) menuKapat(false);
    });
    var genisDegisti = function () { if (genis.matches) menuKapat(false); };
    if (genis.addEventListener) genis.addEventListener('change', genisDegisti); else genis.addListener(genisDegisti);
  }

  /* ---------- İç menü: aktif sekme görünür alana kaysın ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.sekme-liste'), function (liste) {
    var aktif = liste.querySelector('[aria-current="page"]');
    if (!aktif || liste.scrollWidth <= liste.clientWidth) return;
    var lr = liste.getBoundingClientRect(), ar = aktif.getBoundingClientRect();
    var hedef = liste.scrollLeft + (ar.left - lr.left) - (liste.clientWidth - ar.width) / 2;
    liste.scrollLeft = Math.max(0, Math.min(hedef, liste.scrollWidth - liste.clientWidth));
  });

  /* ---------- Dil düğmeleri ---------- */
  hepsi('[data-dil]').forEach(function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-dil') === I.dil ? 'true' : 'false');
    b.addEventListener('click', function () { I.degistir(b.getAttribute('data-dil')); });
  });

  /* Sürüm satırı: stamp-version.sh "Sürüm: ..." yazar; İngilizcede etiketi çevir. */
  function surumEtiketi() {
    hepsi('.surum').forEach(function (p) {
      p.textContent = p.textContent.replace(/^(Sürüm|Version):/, I.dil === 'en' ? 'Version:' : 'Sürüm:');
    });
  }

  /* Yalnızca Türkçe içerik notu */
  function sadeceTr() {
    hepsi('[data-sadece-tr]').forEach(function (el) { el.hidden = I.dil !== 'en'; });
  }

  /* ---------- Arka plan kayması (çok hafif) ---------- */
  var medya = document.querySelector('.arka-medya');
  var azHareket = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (medya && !azHareket) {
    var bekliyor = false;
    window.addEventListener('scroll', function () {
      if (bekliyor) return;
      bekliyor = true;
      window.requestAnimationFrame(function () {
        var y = Math.min(window.scrollY * 0.04, 30);
        medya.style.setProperty('--kayma', (-y).toFixed(1) + 'px');
        bekliyor = false;
      });
    }, { passive: true });
  }

  /* ---------- Adımlar ----------
     Durum şimdilik localStorage'da (adim-durum-v1). İleride kişiye göre sunucuda tutulacaksa yalnızca
     AdimDeposu.oku / yaz değiştirilir; kartlar aynı kalır. */
  var ADIMLAR = [
    { id: 'giris', ikon: 'giris', href: 'ic.html' },
    { id: 'takim', ikon: 'takim', href: 'ic-takimlar.html' },
    { id: 'faz', ikon: 'rota', href: 'yol-haritasi.html' },
    { id: 'teslim', ikon: 'teslim', href: 'teslim.html' }
  ];
  var AdimDeposu = window.AdimDeposu = {
    ANAHTAR: 'adim-durum-v1',
    oku: function () { return depoOku(this.ANAHTAR) || {}; },
    yaz: function (id, deger) { var d = this.oku(); d[id] = deger; depoYaz(this.ANAHTAR, d); }
  };
  var sayfa = document.body.getAttribute('data-sayfa');
  if (sayfa === 'ic') AdimDeposu.yaz('giris', true);
  if (sayfa === 'ic-takimlar') AdimDeposu.yaz('takim', true);

  function adimDurumlari() {
    var d = AdimDeposu.oku();
    var yol = depoOku('yuzey-ilerleme-v1');
    if (yol && Array.isArray(yol.bitenler) && yol.bitenler.length >= 8) d.faz = true;
    var siradaVerildi = false;
    return ADIMLAR.map(function (a) {
      if (d[a.id]) return 'tamam';
      if (!siradaVerildi) { siradaVerildi = true; return 'sirada'; }
      return 'yakinda';
    });
  }

  function adimlariCiz() {
    hepsi('[data-adimlar]').forEach(function (hedef) {
      var durumlar = adimDurumlari();
      var tam = hedef.getAttribute('data-adimlar') === 'tam';
      hedef.innerHTML = ADIMLAR.map(function (a, i) {
        return '<li><a class="kart kart-link adim" href="' + a.href + '">' +
          '<span class="kart-ust"><span class="no-buyuk">0' + (i + 1) + '</span>' + cip(durumlar[i]) + '</span>' +
          '<span class="ikon-kutu">' + ikon(a.ikon) + '</span>' +
          '<h3>' + esc(I.t('adim.' + a.id + '.baslik')) + '</h3>' +
          (tam ? '<p>' + esc(I.t('adim.' + a.id + '.metin')) + '</p>' : '') +
          '<span class="alt-bag">' + esc(I.t('adim.' + a.id + '.bag')) + ' →</span></a></li>';
      }).join('');
    });
  }

  /* ---------- Kişiler (data/people.json) ---------- */
  var kisiVerisi = null, kurumVerisi = null, takimVerisi = null;
  function kisileriCiz() {
    if (!kisiVerisi) return;
    hepsi('[data-kisiler]').forEach(function (hedef) {
      var sayfaAdi = hedef.getAttribute('data-kisiler');
      var liste = (kisiVerisi.kisiler || []).filter(function (k) { return (k.sayfalar || []).indexOf(sayfaAdi) >= 0; });
      hedef.innerHTML = liste.map(function (k) {
        var ad = k.ad ? esc(k.ad) : '';
        var roller = I.sec(k.roller);
        return '<li class="kart kisi"><span class="ikon-kutu">' + ikon(k.ad ? 'kisi' : 'kurum') + '</span><div>' +
          (ad ? '<h3>' + ad + '</h3>' : '<h3>' + esc(roller) + '</h3>') +
          (ad ? '<p class="roller">' + esc(roller) + '</p>' : '<p class="roller">' + cip('hazir') + '</p>') +
          '</div></li>';
      }).join('');
    });
  }

  /* ---------- Kurumlar (data/links.json) ---------- */
  function kurumlariCiz() {
    if (!kurumVerisi) return;
    hepsi('[data-kurumlar]').forEach(function (hedef) {
      var grup = hedef.getAttribute('data-kurumlar');
      var liste = (kurumVerisi.kurumlar || []).filter(function (k) { return k.grup === grup; });
      hedef.innerHTML = liste.map(function (k) {
        return '<li class="kart kart-dikey"><span class="kart-ust"><span class="ikon-kutu">' + ikon('kurum') + '</span></span>' +
          '<h3>' + esc(I.sec(k.ad)) + '</h3><p class="soluk-metin">' + esc(I.sec(k.tanitim)) + '</p>' +
          '<p class="alt-bag">' + disBag(k.url, I.t('genel.resmi-site', 'Resmî site')) + '</p></li>';
      }).join('');
    });
    hepsi('[data-form-dugme]').forEach(function (el) {
      var u = guvenliUrl(kurumVerisi.form_url || '');
      el.innerHTML = u
        ? '<a class="dugme" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(I.t('teslim.form-dugme')) + '</a>'
        : '<span class="dugme" aria-disabled="true">' + esc(I.t('teslim.form-dugme')) + ' · ' + esc(I.t('cip.hazir')) + '</span>';
    });
  }

  /* ---------- Takımlar (data/teams.json) ---------- */
  function takimlariCiz() {
    if (!takimVerisi) return;
    hepsi('[data-takimlar]').forEach(function (hedef) {
      var adet = takimVerisi.adet || 12;
      var kayit = {};
      (takimVerisi.takimlar || []).forEach(function (t) { kayit[t.no] = t; });
      var h = '';
      for (var i = 1; i <= adet; i++) {
        var t = kayit[i] || {};
        var no = (i < 10 ? '0' : '') + i;
        h += '<li class="kart takim"><span class="kart-ust"><span class="no-buyuk">' + no + '</span>' +
          (t.proje ? '' : cip('hazir')) + '</span><h3>' + esc(I.t('takim.ad')) + ' ' + no + '</h3>' +
          (t.proje ? '<p class="soluk-metin">' + esc(I.sec(t.proje)) + '</p>' : '') + '</li>';
      }
      hedef.innerHTML = h;
    });
  }

  function hepsiniCiz() {
    surumEtiketi();
    sadeceTr();
    adimlariCiz();
    kisileriCiz();
    kurumlariCiz();
    takimlariCiz();
  }

  if (document.querySelector('[data-kisiler]')) veri('data/people.json').then(function (d) { kisiVerisi = d; return I.hazir; }).then(kisileriCiz).catch(function (e) { console.warn(e.message); });
  if (document.querySelector('[data-kurumlar],[data-form-dugme]')) veri('data/links.json').then(function (d) { kurumVerisi = d; return I.hazir; }).then(kurumlariCiz).catch(function (e) { console.warn(e.message); });
  if (document.querySelector('[data-takimlar]')) veri('data/teams.json').then(function (d) { takimVerisi = d; return I.hazir; }).then(takimlariCiz).catch(function (e) { console.warn(e.message); });

  document.addEventListener('dil-degisti', hepsiniCiz);
  (I.hazir || Promise.resolve()).then(hepsiniCiz);
})();
