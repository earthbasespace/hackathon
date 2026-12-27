/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Kaynaklar sayfası: data/kaynaklar.json. Possible One pop-up tablosu: data/possible-one.json. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var I = window.I18N;
  var hedef = document.getElementById('kaynak-icerik');
  var veri = null;

  // Metin alanları düz metin ya da {tr, en} olabilir. Düz metinler (eski kartlar) her dilde aynı kalır.
  function sec(o) { return I && I.sec ? I.sec(o) : (o && typeof o === 'object' ? o.tr : o); }
  function t(k, yedek) { return I && I.sozluk && Object.prototype.hasOwnProperty.call(I.sozluk, k) ? I.t(k) : yedek; }
  function siteIci(u) { return u && Y.guvenliUrl(u) && !Y.disMi(u); }
  // Kart görseli: site içi göreli yol ya da YouTube video küçük resmi (dış bağlantı; mağaza görseli kopyalanmaz).
  var YT_KUCUK = /^https:\/\/img\.youtube\.com\/vi\/[A-Za-z0-9_-]{6,20}\/(hq|mq|sd)?default\.jpg$/;
  function gorselUygun(u) { return siteIci(u) || (typeof u === 'string' && YT_KUCUK.test(u)); }

  // Önizleme videosu: yalnızca site içi göreli yollar; poster yoksa görsel kullanılır.
  function video(k) {
    var v = k.video;
    if (!v || !siteIci(v.src)) return '';
    var poster = siteIci(v.poster) ? v.poster : (siteIci(k.gorsel) ? k.gorsel : '');
    var etiket = sec(v.etiket) || sec(k.ad);
    return '<video class="kart-gorsel kart-video" controls preload="none" playsinline' +
      (poster ? ' poster="' + Y.esc(poster) + '"' : '') + ' aria-label="' + Y.esc(etiket) + '">' +
      '<source src="' + Y.esc(v.src) + '" type="video/mp4"></video>';
  }

  var kartBas = 'h3';   // alt gruplarda (h3 başlıklı) kart başlıkları h4
  function kart(k) {
    var bag = k.url
      ? Y.baglanti(k.url, sec(k.url_metni) || 'Kaynağı aç', 'kart-baglanti', false, k.yeni_sekme)
      : '<p class="kart-baglanti yok">' + Y.fmt(sec(k.url_notu) || 'Bağlantı yok') + '</p>';
    var ekler = (k.ek_baglantilar || []).map(function (e) {
      return Y.baglanti(e.url, sec(e.metin), e.indir ? 'indir' : '', !!e.indir);
    }).filter(Boolean);
    var anaDosya = k.ana_dosya
      ? '<p class="ana-indir">' + Y.baglanti(k.ana_dosya.url, k.ana_dosya.ad, 'dugme dugme-ana', true) + '</p>'
      : '';
    var dosyalar = (k.dosyalar || []).length
      ? '<p class="etiket">Tek tek indir</p><ul class="indirmeler">' + k.dosyalar.map(function (f) {
          return '<li>' + Y.baglanti(f.url, f.ad, 'indir', true) +
            (f.kime ? ' <span class="kime">' + Y.fmt(f.kime) + '</span>' : '') + '</li>';
        }).join('') + '</ul>'
      : '';
    var adimlar = (k.adimlar || []).length
      ? '<p class="etiket">Nasıl kullanılır?</p><ol class="liste">' + k.adimlar.map(function (a) { return '<li>' + Y.fmt(sec(a)) + '</li>'; }).join('') + '</ol>'
      : '';
    var alt = k.gorsel_alt ? sec(k.gorsel_alt) : sec(k.ad) + ' ' + t('kaynak.ekran-goruntusu', 'ekran görüntüsü');
    var gorsel = video(k) || (k.gorsel && gorselUygun(k.gorsel)
      ? '<img class="kart-gorsel" src="' + Y.esc(k.gorsel) + '" alt="' + Y.esc(alt) + '" loading="lazy"' +
        (Y.disMi(k.gorsel) ? ' referrerpolicy="no-referrer"' : '') + '>'
      : '');
    var yapan = k.yapan ? '<p class="kunye">' + Y.esc(t('kaynak.yapan', 'Yapan:')) + ' ' + Y.esc(sec(k.yapan)) + '</p>' : '';
    var oyunTr = k.oyun_tr && I && I.dil !== 'tr' ? '<p class="kunye">' + Y.esc(t('kaynak.oyun-tr', '')) + '</p>' : '';
    var popup = k.popup && siteIci(k.popup)
      ? '<p class="popup-ac"><button type="button" class="dugme dugme-kucuk" aria-haspopup="dialog" data-popup="' + Y.esc(k.popup) + '">' +
        Y.esc(t('kaynak.tablo-ac', 'Tabloyu aç')) + '</button></p>'
      : '';
    return '<li class="kart kaynak kraterli' + (k.yakinda ? ' yakinda' : '') + (k.genis ? ' genis' : '') + (popup ? ' kart-popup' : '') + '"' +
      (k.id ? ' id="' + Y.esc(k.id) + '"' : '') + '>' +
      (k.yakinda ? '<span class="rozet">Yakında</span>' : '') +
      gorsel +
      '<' + kartBas + '>' + Y.fmt(sec(k.ad)) + '</' + kartBas + '>' +
      yapan +
      (k.ozet ? '<p class="kunye">' + Y.esc(sec(k.ozet)) + '</p>' : '') +
      (k.ne_ise_yarar ? '<p>' + Y.fmt(sec(k.ne_ise_yarar)) + '</p>' : '') +
      (k.oyunda ? '<p class="oyunda"><span class="etiket">' + Y.esc(t('kaynak.simulasyonda', 'Simülasyonda')) + '</span> ' + Y.fmt(sec(k.oyunda)) + '</p>' : '') +
      (k.not ? '<p class="kutu kutu-not">' + Y.fmt(sec(k.not)) + '</p>' : '') +
      oyunTr +
      (k.kaynak ? '<p class="kunye">' + Y.esc(sec(k.kaynak)) + '</p>' : '') +
      popup +
      anaDosya + (dosyalar || adimlar ? '<div class="kit-ic">' + (dosyalar ? '<div>' + dosyalar + '</div>' : '') + (adimlar ? '<div>' + adimlar + '</div>' : '') + '</div>' : '') +
      (ekler.length ? '<p class="ek-baglantilar">' + ekler.join('<span aria-hidden="true"> · </span>') + '</p>' : '') +
      bag + '</li>';
  }

  // Örnek oyunlar (eski "Esin kaynağı"): ayrıntı Vaka analizleri sayfasında; burada yalnızca ad ve bağlantı.
  function kisaKart(k) {
    var popup = k.popup && siteIci(k.popup)
      ? ' <button type="button" class="dugme dugme-kucuk" aria-haspopup="dialog" data-popup="' + Y.esc(k.popup) + '">' + Y.esc(t('kaynak.tablo-ac', 'Tabloyu aç')) + '</button>'
      : '';
    return '<li class="kisa-oyun"' + (k.id ? ' id="' + Y.esc(k.id) + '"' : '') + '><span class="kisa-ad">' + Y.fmt(sec(k.ad)) + '</span>' +
      (k.url ? Y.baglanti(k.url, sec(k.url_metni) || t('genel.resmi-sayfa', 'Resmî sayfa'), 'kisa-bag', false, true) : '') + popup + '</li>';
  }

  function grupHtml(g, bas) {
    var ic;
    if (g.kisa) {
      ic = '<ul class="kisa-oyunlar">' + (g.kartlar || []).map(kisaKart).join('') + '</ul>' +
        '<p class="alt-bag"><a href="vaka-analizleri.html">' + Y.esc(t('kaynak.vaka.baslik', 'Vaka analizleri')) + ' →</a></p>';
    } else {
      kartBas = bas === 'h2' ? 'h3' : 'h4';
      ic = '<ul class="kartlar">' + (g.kartlar || []).map(kart).join('') + '</ul>';
    }
    return '<section class="grup" id="' + Y.esc(g.id) + '" aria-labelledby="g-' + Y.esc(g.id) + '">' +
      '<' + bas + ' class="bolum-baslik" id="g-' + Y.esc(g.id) + '">' + Y.fmt(sec(g.baslik)) +
      (g.bizim ? ' <span class="cip cip--tamam">' + Y.esc(t('kaynak.bizim', 'Bizim challenge')) + '</span>' : '') + '</' + bas + '>' +
      (g.aciklama ? '<p class="soluk grup-aciklama">' + Y.fmt(sec(g.aciklama)) + '</p>' : '') + ic + '</section>';
  }

  var BOLUMLER = ['nasa', 'ornek', 'araclar', 'kit', 'diger'];
  var durum = { bolum: 'nasa', challenge: null };

  function ciz() {
    var d = veri;
    var gr = d.gruplar || [];
    var h = '';
    BOLUMLER.forEach(function (b) {
      var gruplar = gr.filter(function (g) { return g.bolum === b; });
      h += '<div class="kaynak-bolum" role="tabpanel" id="bolum-' + b + '" aria-labelledby="sk-' + b + '" tabindex="-1"' + (b === durum.bolum ? '' : ' hidden') + '>';
      if (b === 'nasa') {
        if (!durum.challenge && gruplar[0]) durum.challenge = gruplar[0].id;
        h += '<h2 class="kaynak-bolum-baslik">' + Y.esc(sec(d.nasa_baslik) || 'NASA') + '</h2>';
        if (d.bilgi_notu) h += '<p class="soluk kucuk">' + Y.fmt(d.bilgi_notu) + '</p>';
        h += '<div class="cip-ray" role="tablist" aria-label="Challenge">' + gruplar.map(function (g) {
          var sec_ = g.id === durum.challenge;
          return '<button type="button" role="tab" class="cip-sekme' + (g.bizim ? ' bizim' : '') + '" id="cs-' + Y.esc(g.id) + '" aria-controls="cp-' + Y.esc(g.id) + '" aria-selected="' + sec_ + '"' +
            (sec_ ? '' : ' tabindex="-1"') + ' data-challenge="' + Y.esc(g.id) + '">' + Y.fmt(sec(g.baslik)) + '</button>';
        }).join('') + '</div>';
        h += gruplar.map(function (g) {
          return '<div role="tabpanel" id="cp-' + Y.esc(g.id) + '" aria-labelledby="cs-' + Y.esc(g.id) + '"' + (g.id === durum.challenge ? '' : ' hidden') + '>' + grupHtml(g, 'h3') + '</div>';
        }).join('');
      } else {
        h += gruplar.map(function (g) { return grupHtml(g, 'h2'); }).join('');
      }
      if (b === 'nasa' && d.uyari) h += '<p class="kutu kutu-uyari" role="note"><strong>Dikkat:</strong> ' + Y.fmt(d.uyari) + '</p>';
      h += '</div>';
    });
    hedef.innerHTML = h;
    if (I && I.uygula) I.uygula(hedef);
    pillGuncelle(false);
    if (pop.el && pop.el.open) popupDoldur();
  }

  /* ---------- Yapışkan alt menü: 5 bölüm, kayan gösterge (pill) ---------- */
  var menu = document.getElementById('kaynak-menu');
  var sekmeler = menu ? Array.prototype.slice.call(menu.querySelectorAll('[role="tab"]')) : [];
  var pill = menu ? menu.querySelector('.sekme-pill') : null;

  function pillGuncelle(animasyon) {
    if (!pill) return;
    var a = menu.querySelector('[aria-selected="true"]');
    if (!a) return;
    pill.classList.toggle('anim', !!animasyon);
    pill.style.width = a.offsetWidth + 'px';
    pill.style.height = a.offsetHeight + 'px';
    pill.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
  }

  function ustYukseklik() {
    var bas = document.querySelector('.bas');
    if (menu) menu.style.top = (bas ? bas.offsetHeight : 0) + 'px';
  }

  function bolumAc(b, odak, kaydir) {
    if (BOLUMLER.indexOf(b) < 0) return;
    durum.bolum = b;
    sekmeler.forEach(function (s) {
      var on = s.getAttribute('data-bolum') === b;
      s.setAttribute('aria-selected', on ? 'true' : 'false');
      s.tabIndex = on ? 0 : -1;
      if (on && odak) s.focus();
    });
    BOLUMLER.forEach(function (x) {
      var p = document.getElementById('bolum-' + x);
      if (p) p.hidden = x !== b;
    });
    pillGuncelle(true);
    if (kaydir && menu) {
      // Menü yapışkan kalır; içerik menünün hemen altından başlar.
      var y = hedef.getBoundingClientRect().top + window.pageYOffset - (parseFloat(menu.style.top) || 0) - menu.offsetHeight - 16;
      if (window.pageYOffset > y) window.scrollTo(0, Math.max(0, y));
    }
  }

  function challengeAc(id, odak) {
    durum.challenge = id;
    Array.prototype.forEach.call(hedef.querySelectorAll('[data-challenge]'), function (c) {
      var on = c.getAttribute('data-challenge') === id;
      c.setAttribute('aria-selected', on ? 'true' : 'false');
      c.tabIndex = on ? 0 : -1;
      if (on && odak) c.focus();
      var p = document.getElementById('cp-' + c.getAttribute('data-challenge'));
      if (p) p.hidden = !on;
    });
  }

  function hashYaz(h) { if (history.replaceState) history.replaceState(null, '', '#' + h); }

  // Ok tuşlarıyla sekmeler arasında gezinme (WAI-ARIA tabs).
  function okTusu(e, liste, ac) {
    var i = liste.indexOf(document.activeElement);
    if (i < 0) return;
    var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? liste.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    ac(liste[(j + liste.length) % liste.length]);
  }

  if (menu) {
    menu.addEventListener('click', function (e) {
      var s = e.target.closest('[role="tab"]');
      if (!s) return;
      bolumAc(s.getAttribute('data-bolum'), false, true);
      hashYaz(s.getAttribute('data-bolum'));
    });
    menu.addEventListener('keydown', function (e) {
      okTusu(e, sekmeler, function (s) { bolumAc(s.getAttribute('data-bolum'), true, false); hashYaz(s.getAttribute('data-bolum')); });
    });
    window.addEventListener('resize', function () { ustYukseklik(); pillGuncelle(false); });
    ustYukseklik();
  }

  function hashUygula() {
    var h = decodeURIComponent((location.hash || '').slice(1));
    if (!h) return;
    if (h === 'possible-one-tablo') {
      // Vaka analizleri sayfasından doğrudan Possible One tablosunu açar.
      bolumAc('ornek', false, false);
      var b = hedef.querySelector('[data-popup]');
      if (b) { b.scrollIntoView({ block: 'center' }); popupAc(b.getAttribute('data-popup'), b); }
      return;
    }
    if (BOLUMLER.indexOf(h) >= 0) { bolumAc(h, false, false); return; }
    var g = (veri.gruplar || []).filter(function (x) { return x.id === h; })[0];
    if (!g) return;
    bolumAc(g.bolum, false, false);
    if (g.bolum === 'nasa') challengeAc(g.id, false);
    var el = document.getElementById(h);
    if (el) el.scrollIntoView();
  }

  /* ---------- Possible One pop-up tablosu ----------
     <dialog> + showModal: arka plan etkisizleşir, Esc kapatır. Ek olarak: aria-modal, Tab odak tuzağı,
     dış tıklamayla kapanma, kapanınca odak açan düğmeye döner. */
  var pop = { el: null, veri: {}, yol: null, donus: null };

  function sure(sn) {
    var d = Math.floor(sn / 60), s = sn % 60;
    return d + ':' + (s < 10 ? '0' : '') + s;
  }

  function yeniSekmeBag(url, metin, gizliEk, sinif) {
    if (!Y.guvenliUrl(url) || !Y.disMi(url)) return '';
    return '<a class="' + (sinif || '') + '" href="' + Y.esc(url) + '" target="_blank" rel="noopener noreferrer">' + Y.esc(metin) +
      '<span class="gizli">' + Y.esc(gizliEk ? ' ' + gizliEk : '') + ' ' + Y.esc(t('genel.yeni-sekme', '(yeni sekmede açılır)')) + '</span>' +
      '<span aria-hidden="true" class="ok"> ↗</span></a>';
  }

  function popupKur() {
    var d = document.createElement('dialog');
    d.className = 'modal modal-genis';
    d.id = 'possible-one-tablo';
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-labelledby', 'po-baslik');
    d.innerHTML = '<div class="modal-ic">' +
      '<div class="modal-bas"><div><p class="kod" id="po-kod"></p><h2 id="po-baslik"></h2></div>' +
      '<button type="button" class="kapat" id="po-kapat">×</button></div>' +
      '<div class="panel" id="po-govde"></div></div>';
    document.body.appendChild(d);
    d.querySelector('#po-kapat').addEventListener('click', popupKapat);
    d.addEventListener('click', function (e) { if (e.target === d) popupKapat(); });
    d.addEventListener('close', popupKapandi);
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var odak = Array.prototype.filter.call(d.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        function (x) { return x.offsetParent !== null || x === document.activeElement; });
      if (!odak.length) return;
      var ilk = odak[0], son = odak[odak.length - 1];
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    });
    pop.el = d;
  }

  function popupDoldur() {
    var p = pop.veri[pop.yol];
    if (!p) return;
    var d = pop.el;
    d.querySelector('#po-kod').textContent = t('kaynak.po-kod', 'Örnek oyun');
    d.querySelector('#po-baslik').textContent = p.baslik;
    var kapat = d.querySelector('#po-kapat');
    kapat.setAttribute('aria-label', t('kaynak.kapat', 'Kapat'));
    var video = p.video && p.video.url;
    var h = '<p class="soluk">' + Y.esc(t('kaynak.po-giris', 'Satırdaki bağlantı videoyu ilgili dakikada yeni sekmede açar.')) + '</p>';
    (p.kategoriler || []).forEach(function (k) {
      var bid = 'po-' + k.id;
      h += '<h3 class="kucuk-baslik" id="' + Y.esc(bid) + '">' + Y.esc(sec(k.baslik)) + '</h3>' +
        '<table class="po-tablo" aria-labelledby="' + Y.esc(bid) + '"><thead><tr>' +
        '<th scope="col">' + Y.esc(t('kaynak.po-oge', 'Öğe')) + '</th>' +
        '<th scope="col">' + Y.esc(t('kaynak.po-aciklama', 'Açıklama')) + '</th>' +
        '<th scope="col">' + Y.esc(t('kaynak.po-dakika', 'Dakika')) + '</th></tr></thead><tbody>' +
        (k.satirlar || []).map(function (s) {
          var oge = sec(s.oge), dk = sure(s.saniye);
          var url = video + '&t=' + s.saniye + 's';
          return '<tr><th scope="row">' + Y.esc(oge) + '</th><td>' + Y.esc(sec(s.aciklama)) + '</td>' +
            '<td class="po-dk"><span class="po-sure">' + dk + '</span> ' +
            yeniSekmeBag(url, t('kaynak.po-videoda', 'Videoda aç'), oge + ', ' + dk, 'po-bag') +
            (s.steam && p.steam ? '<br>' + yeniSekmeBag(p.steam, 'Steam', oge, 'po-bag') : '') +
            '</td></tr>';
        }).join('') + '</tbody></table>';
    });
    h += '<ul class="po-notlar">' + (p.notlar || []).map(function (n) { return '<li>' + Y.esc(sec(n)) + '</li>'; }).join('') + '</ul>';
    h += '<p class="po-alt">' + yeniSekmeBag(video, t('kaynak.po-video-tamami', 'Videonun tamamı'), '', '') +
      ' <span aria-hidden="true">·</span> ' + yeniSekmeBag(p.steam, t('kaynak.po-steam', 'Steam sayfası'), '', '') + '</p>';
    d.querySelector('#po-govde').innerHTML = h;
  }

  function popupAc(yol, donus) {
    if (!siteIci(yol)) return;
    pop.donus = donus || null;
    var hazir = pop.veri[yol] ? Promise.resolve(pop.veri[yol]) : Y.veri(yol).then(function (v) { pop.veri[yol] = v; return v; });
    hazir.then(function () {
      if (!pop.el) popupKur();
      pop.yol = yol;
      popupDoldur();
      if (typeof pop.el.showModal === 'function') pop.el.showModal();
      else pop.el.setAttribute('open', '');
      pop.el.querySelector('#po-govde').scrollTop = 0;
      pop.el.querySelector('#po-kapat').focus();
    }).catch(function (e) { console.warn('[kaynaklar] ' + e.message); });
  }

  function popupKapat() {
    if (typeof pop.el.close === 'function' && pop.el.open) pop.el.close();
    else { pop.el.removeAttribute('open'); popupKapandi(); }
  }

  function popupKapandi() {
    // Dil değişiminde kartlar yeniden çizilmiş olabilir: düğmeyi yeniden bul.
    var b = pop.donus && document.contains(pop.donus) ? pop.donus
      : document.querySelector('[data-popup="' + (pop.yol || '').replace(/"/g, '') + '"]');
    if (b) b.focus();
  }

  // Düğmeye ya da kartın bağlantı olmayan bir yerine tıklayınca aç.
  hedef.addEventListener('click', function (e) {
    var c = e.target.closest('[data-challenge]');
    if (c) { challengeAc(c.getAttribute('data-challenge'), false); hashYaz(c.getAttribute('data-challenge')); return; }
    var b = e.target.closest('[data-popup]');
    if (!b) {
      var k = e.target.closest('.kart-popup');
      if (!k || e.target.closest('a, button, video')) return;
      b = k.querySelector('[data-popup]');
    }
    if (b) popupAc(b.getAttribute('data-popup'), b);
  });

  hedef.addEventListener('keydown', function (e) {
    if (!e.target.closest('[data-challenge]')) return;
    var liste = Array.prototype.slice.call(hedef.querySelectorAll('[data-challenge]'));
    okTusu(e, liste, function (c) { challengeAc(c.getAttribute('data-challenge'), true); hashYaz(c.getAttribute('data-challenge')); });
  });

  // Sözlük hazır olunca çiz (yeni kartların TR/EN metinleri için); dil değişince yeniden çiz.
  Promise.all([Y.veri('data/kaynaklar.json'), Y.site.catch(function () { return null; }), I && I.hazir ? I.hazir.catch(function () {}) : null]).then(function (r) {
    veri = r[0];
    ciz();
    hashUygula();
    document.addEventListener('dil-degisti', function () { ciz(); pillGuncelle(false); });
    window.addEventListener('hashchange', hashUygula);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pillGuncelle(false); });
  }).catch(function () { Y.hataGoster(hedef); });
})();
