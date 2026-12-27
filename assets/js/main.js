/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Ortak davranış: menü, dil düğmeleri, arka plan kayması, adımlar, kişiler, kurumlar. */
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
    if (window.Kilit && window.Kilit.kapali(yol)) return window.Kilit.veri(yol);   // depoda olmayan veri
    return fetch(yol, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(yol + ' yüklenemedi (' + r.status + ')');
      return r.json();
    });
  }
  /* Takvim olayının görünen günü ve saati (data/events.json). Takvim ve Brief sayfaları kullanır. */
  function olayZamani(o, dil) {
    var g = new Date(o.tarih + 'T12:00:00Z').toLocaleDateString(dil === 'en' ? 'en-US' : I.yerel(dil), { day: 'numeric', month: 'long', timeZone: 'UTC' });
    var s = o.bas + (o.bit ? '–' + o.bit : '');
    return { gun: g, saat: dil === 'tr' ? s.replace(/:/g, '.') : s };
  }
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
  /* ---------- Yüklenen görseller: jüri fotoğrafı ve takım kartı ----------
     Özel kovadaki dosyalar imzalı bağlantıyla açılır; hangi satırın kime döneceğine veritabanı karar verir. */
  function imzala(c, yollar) {
    yollar = yollar.filter(Boolean);
    if (!yollar.length) return Promise.resolve({});
    return c.storage.from('profil-foto').createSignedUrls(yollar, 3600).then(function (r) {
      var m = {}; (r.data || []).forEach(function (x) { if (x.signedUrl) m[x.path] = x.signedUrl; }); return m;
    });
  }
  function rpc(ad) {
    return window.Auth.istemci().then(function (c) { return c.rpc(ad).then(function (r) { if (r.error) throw new Error(r.error.message); return { c: c, l: r.data || [] }; }); });
  }
  var kartSozu = null, yuzSozu = null;
  /* {takim_no: {ad, aciklama, proje_adi, logo, foto}}: logo herkese, takım fotoğrafı girişliye. */
  function takimKart() {
    if (!kartSozu) kartSozu = rpc('takim_kart_genel').then(function (r) {
      return imzala(r.c, r.l.reduce(function (a, x) { return a.concat(x.logo, x.foto); }, [])).then(function (u) {
        var m = {}; r.l.forEach(function (x) { if (/^tak[ıi]m[\s-]*0?\d+$/i.test((x.ad || '').trim())) x.ad = '';   // "Takım 6" zaten numarada yazıyor
          x.logo = u[x.logo] || ''; x.foto = u[x.foto] || ''; m[x.takim_no] = x; }); return m;
      });
    }).catch(function (e) { kartSozu = null; console.warn('[takim-kart] ' + e.message); return {}; });
    return kartSozu;
  }
  /* data-yuz="…Ad Soyad": o kişi jüri profiline fotoğraf yüklediyse burada da görünür; yoksa içindeki simge kalır. */
  function yuzler() {
    if (!document.querySelector('[data-yuz],[data-juri-yuzler]')) return;
    if (!yuzSozu) yuzSozu = rpc('juri_profil_genel').then(function (r) {
      return imzala(r.c, r.l.map(function (x) { return x.foto; })).then(function (u) { return r.l.map(function (x) { return { ad: x.ad, no: x.no, konum: x.konum, url: u[x.foto] }; }); });
    }).catch(function (e) { yuzSozu = null; console.warn('[yuz] ' + e.message); return []; });
    yuzSozu.then(function (l) {
      hepsi('[data-juri-yuzler]').forEach(function (el) {   // Hakkında: her yüz kişinin jüri kartına gider
        el.hidden = !l.length;
        el.querySelector('ul').innerHTML = l.map(function (k) {
          return '<li><a href="juri.html#juri-' + k.no + '"><span class="juri-foto">' + (k.url ? '<img src="' + esc(k.url) + '" alt="" loading="lazy">' : ikon('kisi')) + '</span><b>' + esc(k.ad) + '</b></a></li>';
        }).join('');
      });
      hepsi('[data-yuz]').forEach(function (el) {
        var k = l.filter(function (x) { return x.url && el.getAttribute('data-yuz').indexOf(x.ad) >= 0; })[0];
        if (!k || el.querySelector('img')) return;
        var im = new Image(); im.alt = ''; im.src = k.url;
        im.onload = function () { el.innerHTML = ''; el.appendChild(im); el.classList.add('yuz'); buyutKoy(el, k.ad); };
      });
    });
  }
  /* data-uye-yuz="takım no" data-ad="Ad": üyenin kendi yüklediği fotoğraf; veritabanı yalnızca girişliye verir. */
  function uyeYuz() {
    if (!window.Auth.oturumVar()) return;
    hepsi('[data-uye-yuz]').forEach(function (el) {
      var ad = el.getAttribute('data-ad');
      window.Auth.istemci().then(function (c) {
        return c.from('uye_profil').select('foto').eq('takim_no', Number(el.getAttribute('data-uye-yuz'))).eq('ad', ad).then(function (r) {
          var f = r.data && r.data[0] && r.data[0].foto;
          return f && imzala(c, [f]).then(function (u) {
            if (!u[f]) return;
            var im = new Image(); im.alt = ''; im.src = u[f];
            im.onload = function () { el.innerHTML = ''; el.appendChild(im); el.classList.add('yuz'); buyutKoy(el, ad); };
          });
        });
      }).catch(function (e) { console.warn('[uye-yuz] ' + e.message); });
    });
  }
  /* Büyütme: fare üstüne gelince ya da odaklanınca hafifçe büyür (CSS [data-buyut]), tıklayınca, dokununca ya da Enter ile pencerede açılır. */
  function buyutOz(ad) { return ' role="button" tabindex="0" data-buyut="' + esc(ad) + '" aria-label="' + esc(I.t('genel.buyut') + ': ' + ad) + '"'; }
  function takimGorsel(k, no) {   // tablolarda küçük logo ve takım fotoğrafı; fotoğraf yalnızca girişliye gelir
    return (k.logo ? '<span class="sir-logo"' + buyutOz(k.ad || no) + '><img src="' + esc(k.logo) + '" alt=""></span>' : '') +
      (k.foto ? '<span class="sir-logo sir-foto"' + buyutOz(no + ' · ' + I.t('takim.foto')) + '><img src="' + esc(k.foto) + '" alt=""></span>' : '');
  }
  function buyutKoy(el, ad) {   // hazır bir öğeye sonradan ekler; ad yoksa kaldırır
    if (!ad) { ['role', 'tabindex', 'data-buyut', 'aria-label'].forEach(function (a) { el.removeAttribute(a); }); return; }
    el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('data-buyut', ad); el.setAttribute('aria-label', I.t('genel.buyut') + ': ' + ad);
  }
  function buyutAc(el) {
    var im = el.querySelector('img');
    if (!im) return;
    var d = document.createElement('dialog');
    d.className = 'modal buyuk-gorsel';
    d.setAttribute('aria-label', el.getAttribute('data-buyut'));
    d.innerHTML = '<button type="button" class="kapat" aria-label="' + esc(I.t('genel.kapat')) + '">×</button><img alt="' + esc(el.getAttribute('data-buyut')) + '" src="' + esc(im.src) + '"><p>' + esc(el.getAttribute('data-buyut')) + '</p>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.kapat')) d.close(); });
    d.addEventListener('close', function () { d.remove(); if (document.contains(el)) el.focus({ preventScroll: true }); });
    document.body.appendChild(d); d.showModal();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-buyut]'); if (b) buyutAc(b); });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.hasAttribute && e.target.hasAttribute('data-buyut')) { e.preventDefault(); buyutAc(e.target); }
  });
  /* Yazı yerine simgeyle bağlantı: simge adrese göre seçilir. */
  function simgeBag(url, ad) {
    var u = guvenliUrl(url), h = (/^https:\/\/(?:www\.)?([^/?#]+)/i.exec(u) || ['', ''])[1].toLowerCase();
    if (!u) return '';
    var s = /(^|\.)instagram\.com$/.test(h) ? ['instagram', 'Instagram'] : /(^|\.)linkedin\.com$/.test(h) ? ['linkedin', 'LinkedIn'] : h === 'linktr.ee' ? ['linktree', 'Linktree'] : ['web', h];
    return '<a class="simge-bag" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer" title="' + esc(s[1]) + '">' + ikon(s[0]) + '<span class="gizli">' + esc((ad ? ad + ': ' : '') + s[1] + ' ' + I.t('genel.yeni-sekme', '(yeni sekmede açılır)')) + '</span></a>';
  }
  function simgeBaglar(l, ad) {   // aynı adres bir kez
    return l.filter(function (u, i) { return u && l.indexOf(u) === i; }).map(function (u) { return simgeBag(u, ad); }).join('');
  }
  window.Site = { takimGorsel: takimGorsel, buyutOz: buyutOz, buyutKoy: buyutKoy, simgeBaglar: simgeBaglar, takimKart: takimKart, yuzler: yuzler, uyeYuz: uyeYuz, esc: esc, ikon: ikon, veri: veri, cip: cip, disBag: disBag, guvenliUrl: guvenliUrl, olayZamani: olayZamani };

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

  /* ---------- Dil seçimi: Türkiye bayrağı Türkçe; Kanada bayrağı üzerine gelince ya da dokununca English ve Français açar ---------- */
  (function () {
    var kutu = document.querySelector('.dil-ca');
    if (!kutu) return;
    var dugme = kutu.querySelector('[data-dil-ac]'), fareyle = false;
    function ac(a) { kutu.classList.toggle('acik', a); dugme.setAttribute('aria-expanded', String(a)); if (!a) fareyle = false; }
    function isaretle() {
      hepsi('[data-dil]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dil') === I.dil)); });
      dugme.classList.toggle('secili', I.dil !== 'tr');
      dugme.querySelector('span').textContent = I.dil === 'tr' ? 'EN/FR' : I.dil.toUpperCase();
    }
    kutu.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { ac(true); fareyle = true; } });
    kutu.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') ac(false); });
    kutu.addEventListener('focusout', function (e) { if (!fareyle && !kutu.contains(e.relatedTarget)) ac(false); });
    kutu.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kutu.classList.contains('acik')) { ac(false); dugme.focus(); } });
    document.addEventListener('pointerdown', function (e) { if (!kutu.contains(e.target)) ac(false); });
    dugme.addEventListener('click', function () { ac(fareyle || !kutu.classList.contains('acik')); });
    hepsi('[data-dil]').forEach(function (b) {
      b.addEventListener('click', function () { if (kutu.contains(b)) dugme.focus(); ac(false); I.degistir(b.getAttribute('data-dil')); });
    });
    document.addEventListener('dil-degisti', isaretle);
    isaretle();
  })();

  /* Yalnızca Türkçe içerik notu */
  function sadeceTr() {
    hepsi('[data-sadece-tr]').forEach(function (el) { el.hidden = I.dil === 'tr'; });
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
     Durum oturuma ve takvime bağlıdır: girişsizken yalnızca giriş sırada; girişliyken takım sırada,
     fazlar ilk çalışma gününden (data/events.json, id: calisma-1) itibaren sırada. */
  var ADIMLAR = [
    { id: 'giris', ikon: 'giris', href: 'giris.html' },
    { id: 'takim', ikon: 'takim', href: 'ic-takimlar.html' },
    { id: 'faz', ikon: 'rota', href: 'yol-haritasi.html' },
    { id: 'teslim', ikon: 'teslim', href: 'teslim.html' }
  ];
  var fazBaslangici = Infinity;

  function adimDurumlari() {
    if (!window.Auth.oturumVar()) return ['sirada', 'yakinda', 'yakinda', 'yakinda'];
    return ['tamam', 'sirada', Date.now() >= fazBaslangici ? 'sirada' : 'yakinda', 'yakinda'];
  }

  function adimlariCiz() {
    hepsi('[data-adimlar]').forEach(function (hedef) {
      var durumlar = adimDurumlari();
      var tam = hedef.getAttribute('data-adimlar') === 'tam';
      var girisli = window.Auth.oturumVar();
      hedef.innerHTML = ADIMLAR.map(function (a, i) {
        var hesap = girisli && a.id === 'giris';   // girişliyken giriş ekranı değil, Hesabım
        return '<li><a class="kart kart-link adim" href="' + (hesap ? 'panel.html' : a.href) + '">' +
          '<span class="kart-ust"><span class="no-buyuk">0' + (i + 1) + '</span>' + cip(durumlar[i]) + '</span>' +
          '<span class="ikon-kutu">' + ikon(a.ikon) + '</span>' +
          '<h3>' + esc(I.t('adim.' + a.id + '.baslik')) + '</h3>' +
          (tam ? '<p>' + esc(I.t('adim.' + a.id + '.metin')) + '</p>' : '') +
          '<span class="alt-bag">' + esc(hesap ? I.t('nav.panel') : I.t('adim.' + a.id + '.bag')) + ' →</span></a></li>';
      }).join('');
    });
  }

  /* ---------- Kişiler (data/people.json) ---------- */
  var kisiVerisi = null, kurumVerisi = null;
  function kisileriCiz() {
    if (!kisiVerisi) return;
    hepsi('[data-kisiler]').forEach(function (hedef) {
      var sayfaAdi = hedef.getAttribute('data-kisiler');
      var liste = (kisiVerisi.kisiler || []).filter(function (k) { return (k.sayfalar || []).indexOf(sayfaAdi) >= 0; });
      hedef.innerHTML = liste.map(function (k) {
        return '<li class="kart kisi"><span class="ikon-kutu">' + ikon('kisi') + '</span><div>' +
          '<h3>' + esc(k.ad) + '</h3><p class="roller">' + esc(I.sec(k.roller)) + '</p></div></li>';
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
        return '<li class="kart kart-dikey"><span class="kart-ust">' + (k.logo ? '<img class="kurum-logo' + (k.logo_beyaz ? ' logo-beyaz' : '') + '" src="' + esc(k.logo) + '" alt="" width="88" height="88">' : '<span class="ikon-kutu">' + ikon('kurum') + '</span>') +
          (k.durum === 'belirlenme' ? '<span class="cip cip--yakinda">' + esc(I.t('kurum.belirlenme')) + '</span>' : '') + '</span>' +
          '<h3>' + esc(I.sec(k.ad)) + '</h3>' + (k.direktor ? '<p class="kurum-direktor"><i data-yuz="' + esc(k.direktor) + '"></i><span>' + esc(I.t('kurum.direktor')) + '</span> ' + esc(k.direktor) + '</p>' : '') + '<p class="soluk-metin">' + esc(I.sec(k.tanitim)) + '</p>' +
          '<p class="alt-bag kurum-baglar">' + disBag(k.url, I.t('genel.resmi-site', 'Resmî site')) +
          (k.baglantilar || []).map(function (b) { return disBag(b.url, b.ad); }).join('') + '</p></li>';
      }).join('');
    });
    yuzler();
  }

  function hepsiniCiz() {
    sadeceTr();
    adimlariCiz();
    kisileriCiz();
    kurumlariCiz();
  }

  if (document.querySelector('[data-kisiler]')) veri('data/people.json').then(function (d) { kisiVerisi = d; return I.hazir; }).then(kisileriCiz).catch(function (e) { console.warn(e.message); });
  if (document.querySelector('[data-kurumlar]')) veri('data/links.json').then(function (d) { kurumVerisi = d; return I.hazir; }).then(kurumlariCiz).catch(function (e) { console.warn(e.message); });

  if (document.querySelector('[data-adimlar]')) veri('data/events.json').then(function (d) {
    var o = d.olaylar.filter(function (x) { return x.id === 'calisma-1'; })[0];
    if (o) fazBaslangici = Date.parse(o.tarih + 'T00:00:00+03:00');
    return I.hazir;
  }).then(adimlariCiz).catch(function (e) { console.warn(e.message); });

  document.addEventListener('dil-degisti', hepsiniCiz);
  document.addEventListener('oturum-degisti', adimlariCiz);
  (I.hazir || Promise.resolve()).then(hepsiniCiz);
  yuzler();
})();
