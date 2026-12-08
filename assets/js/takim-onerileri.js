/* Takım kurma önerileri: takimlar.html ve ic-takimlar.html'deki <section id="takim-onerileri">.
   Veri: data/takim-onerileri.json. Etiketler i18n sözlüğünden; öneri metinleri yalnızca Türkçe (lang="tr").

   İndirmeyi zorlaştırma: sürükleme kapalı, sağ tık menüsü engelli, seçim kapalı, bağlantı/download yok,
   yazdırmada görüntüler gizlenir. Bu önlemler yalnızca sıradan kaydetmeyi zorlaştırır; görüntüler herkese
   açık bir repodaki düz dosyalardır. Gerçek koruma giriş (Supabase) gelince sağlanır. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var I = window.I18N;
  var hedef = document.querySelector('[data-takim-onerileri]');
  if (!hedef || !Y || !I) return;

  // Sayfa görüntülerinin boyutu (A4 yatay). width/height verilir ki yüklenirken sayfa kaymasın.
  var GEN = 1991, YUK = 1408;
  var veri = null;
  var acik = {};      // öneri no → açık sayfa (1'den başlar)
  var yuklendi = {};  // önceden yüklenen adresler

  function t(k, yer) {
    var s = I.t(k);
    if (yer) Object.keys(yer).forEach(function (a) { s = s.split('{' + a + '}').join(yer[a]); });
    return s;
  }
  function tr(s) { return '<span lang="tr">' + Y.esc(s) + '</span>'; }
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function adres(o, i) { return o.klasor + '/sayfa-' + iki(i) + '.webp'; }
  function koordMu(o, i) { return o.koordinator_sayfasi && i === o.sayfa; }
  function altMetin(o, i) {
    return koordMu(o, i) ? t('oneri.alt-koord', { no: o.no }) : t('oneri.alt-takim', { no: o.no, takim: i });
  }

  function onYukle(o, i) {
    if (i < 1 || i > o.sayfa) return;
    var u = adres(o, i);
    if (yuklendi[u]) return;
    yuklendi[u] = true;
    var im = new Image();
    im.src = u;
  }

  function goruntuleyici(o) {
    var i = acik[o.no] || 1;
    var nolar = '';
    for (var k = 1; k <= o.sayfa; k++) {
      var etiket = koordMu(o, k) ? Y.esc(t('oneri.koordinator')) : String(k);
      nolar += '<li><button type="button" class="sayfa-no" data-git="' + k + '"' +
        (k === i ? ' aria-current="true"' : '') +
        ' aria-label="' + Y.esc(altMetin(o, k)) + '">' + etiket + '</button></li>';
    }
    return '<div class="goruntuleyici" tabindex="0" data-oneri="' + o.no + '" role="group"' +
      ' aria-roledescription="' + Y.esc(t('oneri.goruntuleyici-rol')) + '"' +
      ' aria-label="' + Y.esc(t('oneri.goruntuleyici', { no: o.no })) + '">' +
      '<div class="goruntu-cerceve">' +
      '<img src="' + Y.esc(adres(o, i)) + '" alt="' + Y.esc(altMetin(o, i)) + '" width="' + GEN + '" height="' + YUK + '"' +
      ' loading="lazy" decoding="async" draggable="false">' +
      '<p class="yazdirma-notu">' + Y.esc(t('oneri.yazdirilamaz')) + '</p>' +
      '</div>' +
      '<div class="sayfa-gezinti">' +
      '<button type="button" class="dugme dugme-kucuk" data-adim="-1"' + (i === 1 ? ' disabled' : '') + '>' + Y.esc(t('oneri.onceki')) + '</button>' +
      '<p class="sayfa-durum" aria-live="polite">' + Y.esc(t('oneri.sayfa', { i: i, n: o.sayfa })) + '</p>' +
      '<button type="button" class="dugme dugme-kucuk" data-adim="1"' + (i === o.sayfa ? ' disabled' : '') + '>' + Y.esc(t('oneri.sonraki')) + '</button>' +
      '</div>' +
      '<ul class="sayfa-nolar" aria-label="' + Y.esc(t('oneri.sayfa-sec')) + '">' + nolar + '</ul>' +
      '</div>';
  }

  function kart(o) {
    var kural = o.ek_kural
      ? '<p class="oneri-ara">' + Y.esc(t('oneri.ek-kural')) + '</p><blockquote class="oneri-istem" lang="tr"><p>' + Y.fmt(o.ek_kural) + '</p></blockquote>'
      : '';
    return '<article class="kart oneri-kart" id="oneri-' + o.no + '" aria-labelledby="oneri-' + o.no + '-baslik">' +
      '<div class="oneri-metin">' +
      '<h3 id="oneri-' + o.no + '-baslik">' + Y.esc(t('oneri.no', { no: o.no })) + ' – ' + tr(o.baslik) + '</h3>' +
      '<ul class="cipler">' +
      '<li class="cip cip--sirada">' + Y.esc(t('oneri.takim-sayisi', { n: o.takim_sayisi })) + '</li>' +
      '<li class="cip cip--metin">' + Y.esc(t('oneri.hazirlanma')) + ' ' + tr(o.hazirlanma) + '</li>' +
      '</ul>' +
      '<p class="oneri-ara">' + Y.esc(t('oneri.nasil')) + '</p>' +
      '<blockquote class="oneri-istem" lang="tr"><p>' + Y.fmt(o.istem) + '</p></blockquote>' +
      kural +
      '<p class="oneri-ara">' + Y.esc(t('oneri.sonuc')) + '</p>' +
      '<p lang="tr">' + Y.fmt(o.sonuc) + '</p>' +
      '</div>' +
      goruntuleyici(o) +
      '</article>';
  }

  function k12Blok(k) {
    if (!k) return '';
    var ks = k.katilim_sekli || {};
    var katilim = Object.keys(ks).map(function (a) {
      return '<li><span class="k12-sayi">' + Y.esc(ks[a]) + '</span> ' + Y.esc(t('oneri.k12-' + a)) + '</li>';
    }).join('');
    return '<section class="kart k12" aria-labelledby="k12-baslik">' +
      '<h3 id="k12-baslik">' + Y.esc(t('oneri.k12-baslik')) + '</h3>' +
      '<p class="soluk kucuk">' + tr(k.tarih) + '</p>' +
      '<ul class="k12-sayilar">' +
      '<li><span class="k12-sayi">' + Y.esc(k.basvuru) + '</span> ' + Y.esc(t('oneri.k12-basvuru')) +
      ' <span class="soluk">(' + Y.esc(t('oneri.k12-dagilim', { lise: k.lise, uni: k.universite })) + ')</span></li>' +
      '<li><span class="k12-sayi">' + Y.esc(k.sehir_sayisi) + '</span> ' + Y.esc(t('oneri.k12-sehir')) + '</li>' +
      '</ul>' +
      (katilim ? '<p class="oneri-ara">' + Y.esc(t('oneri.k12-katilim')) + '</p><ul class="k12-sayilar">' + katilim + '</ul>' : '') +
      '<p class="not-kutu" lang="tr">' + Y.fmt(k.aciklama) + '</p>' +
      '</section>';
  }

  function ciz() {
    if (!veri) return;
    var d = veri;
    var son = d.oylama_son ? '<p class="oylama-son">' + Y.esc(t('oneri.son-tarih')) + ' ' + tr(d.oylama_son) + '</p>' : '';
    var oyla = Y.guvenliUrl(d.oylama_url) && Y.disMi(d.oylama_url)
      ? '<a class="dugme dugme-ana oyla" href="' + Y.esc(d.oylama_url) + '" target="_blank" rel="noopener noreferrer">' +
        Y.esc(t('oneri.oyla')) + '<span class="gizli"> ' + Y.esc(t('oneri.yeni-sekme')) + '</span><span aria-hidden="true" class="ok"> ↗</span></a>'
      : '';
    var unvanlar = (d.unvanlar || []).map(function (u) {
      return '<li lang="tr"><strong>' + Y.esc(u.kim) + ':</strong> ' + Y.esc(u.unvan) + '</li>';
    }).join('');
    hedef.innerHTML =
      '<h2 class="bolum-baslik" id="oneriler-baslik">' + Y.esc(t('oneri.baslik')) + '</h2>' +
      '<div class="oylama">' + oyla + son + '</div>' +
      '<p class="oneri-giris">' + Y.esc(t('oneri.aciklama')) + '</p>' +
      (I.dil === 'en' ? '<p class="not-kutu">' + Y.esc(t('oneri.sadece-tr')) + '</p>' : '') +
      '<aside class="oneri-not kucuk" aria-label="' + Y.esc(t('oneri.unvan-baslik')) + '">' +
      '<p class="oneri-ara">' + Y.esc(t('oneri.unvan-baslik')) + '</p>' +
      (unvanlar ? '<ul class="liste">' + unvanlar + '</ul>' : '') +
      (d.katilimci_notu ? '<p class="soluk" lang="tr">' + Y.fmt(d.katilimci_notu) + '</p>' : '') +
      '</aside>' +
      '<div class="oneri-liste">' + (d.oneriler || []).map(kart).join('') + '</div>' +
      k12Blok(d.k12);
  }

  function oneriBul(no) {
    var l = (veri && veri.oneriler) || [];
    for (var k = 0; k < l.length; k++) if (l[k].no === no) return l[k];
    return null;
  }

  // Yalnızca bir görüntüleyiciyi günceller (img src, düğmeler, durum); bölümün tamamı yeniden çizilmez.
  function git(kutu, i) {
    var o = oneriBul(Number(kutu.getAttribute('data-oneri')));
    if (!o) return;
    i = Math.max(1, Math.min(o.sayfa, i));
    acik[o.no] = i;
    var img = kutu.querySelector('img');
    img.src = adres(o, i);
    img.alt = altMetin(o, i);
    yuklendi[adres(o, i)] = true;
    kutu.querySelector('[data-adim="-1"]').disabled = i === 1;
    kutu.querySelector('[data-adim="1"]').disabled = i === o.sayfa;
    kutu.querySelector('.sayfa-durum').textContent = t('oneri.sayfa', { i: i, n: o.sayfa });
    Array.prototype.forEach.call(kutu.querySelectorAll('[data-git]'), function (b) {
      if (Number(b.getAttribute('data-git')) === i) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    onYukle(o, i + 1);
  }

  function kutuSayfa(kutu) {
    return acik[Number(kutu.getAttribute('data-oneri'))] || 1;
  }

  hedef.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    var kutu = b && b.closest('.goruntuleyici');
    if (!kutu) return;
    if (b.hasAttribute('data-git')) git(kutu, Number(b.getAttribute('data-git')));
    else if (b.hasAttribute('data-adim')) {
      git(kutu, kutuSayfa(kutu) + Number(b.getAttribute('data-adim')));
      // Devre dışı kalan düğmede odak kaybolmasın.
      if (b.disabled) kutu.focus();
    }
  });

  hedef.addEventListener('keydown', function (e) {
    var kutu = e.target.closest && e.target.closest('.goruntuleyici');
    if (!kutu) return;
    var o = oneriBul(Number(kutu.getAttribute('data-oneri')));
    var i = kutuSayfa(kutu), yeni = null;
    if (e.key === 'ArrowRight') yeni = i + 1;
    else if (e.key === 'ArrowLeft') yeni = i - 1;
    else if (e.key === 'Home') yeni = 1;
    else if (e.key === 'End') yeni = o.sayfa;
    if (yeni === null) return;
    e.preventDefault();
    git(kutu, yeni);
  });

  // Kullanıcı görüntüleyiciye yöneldiğinde (fare ya da odak) bir sonraki sayfayı önceden yükle.
  function yonel(e) {
    var kutu = e.target.closest && e.target.closest('.goruntuleyici');
    if (!kutu) return;
    var o = oneriBul(Number(kutu.getAttribute('data-oneri')));
    if (o) onYukle(o, kutuSayfa(kutu) + 1);
  }
  hedef.addEventListener('pointerover', yonel);
  hedef.addEventListener('focusin', yonel);

  // Sağ tık menüsü ve sürükleme yalnızca görüntüleyicide engellenir.
  hedef.addEventListener('contextmenu', function (e) {
    if (e.target.closest && e.target.closest('.goruntuleyici')) e.preventDefault();
  });
  hedef.addEventListener('dragstart', function (e) {
    if (e.target.closest && e.target.closest('.goruntuleyici')) e.preventDefault();
  });

  Promise.all([Y.veri('data/takim-onerileri.json'), I.hazir]).then(function (r) {
    veri = r[0];
    ciz();
    document.addEventListener('dil-degisti', ciz);
  }).catch(function () { Y.hataGoster(hedef); });
})();
