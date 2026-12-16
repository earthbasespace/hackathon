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
    var oyunTr = k.oyun_tr && I && I.dil === 'en' ? '<p class="kunye">' + Y.esc(t('kaynak.oyun-tr', '')) + '</p>' : '';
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

  function ciz() {
    var d = veri;
    var gr = d.gruplar || [];
    var h = '<header class="sayfa-bas"><p class="etiket">Kaynaklar</p><h1>' + Y.fmt(d.baslik) + '</h1><p class="giris">' + Y.fmt(d.giris) + '</p></header>';
    // Kaynaklar sayfasının iki ana kartı (veri ve araçlar · vaka analizleri) HTML şablonundan gelir.
    var sablon = document.getElementById('kaynak-kartlar');
    if (sablon) h += sablon.innerHTML;
    if (d.bilgi_notu) h += '<p class="kutu kutu-uyari" role="note">' + Y.fmt(d.bilgi_notu) + '</p>';
    // "ust" alanı olan gruplar (NASA Space Apps 2026 challenge'ları) tek üst başlık altında toplanır.
    var UST = { 'space-apps': t('kaynak.space-apps', 'NASA Space Apps 2026 challenge kaynakları') };
    function bag(g) { return '<li><a href="#' + Y.esc(g.id) + '">' + Y.esc(g.kod) + ' · ' + Y.fmt(sec(g.baslik)) + '</a>'; }
    h += '<nav class="icindekiler" aria-label="Gruplar"><ol>' + gr.map(function (g, i) {
      if (!g.ust) return bag(g) + '</li>';
      if (i && gr[i - 1].ust === g.ust) return '';
      var alt = gr.filter(function (x) { return x.ust === g.ust; });
      return '<li><a href="#' + Y.esc(g.ust) + '">' + Y.esc(UST[g.ust] || g.ust) + '</a><ol>' + alt.map(function (x) { return bag(x) + '</li>'; }).join('') + '</ol></li>';
    }).join('') + '</ol></nav>';
    gr.forEach(function (g, i) {
      var etiket = g.ust ? 'h3' : 'h2';
      if (g.ust && !(i && gr[i - 1].ust === g.ust)) h += '<h2 class="bolum-baslik ust-grup" id="' + Y.esc(g.ust) + '">' + Y.esc(UST[g.ust] || g.ust) + '</h2>';
      h += '<section class="grup' + (g.ust ? ' alt-grup' : '') + '" id="' + Y.esc(g.id) + '" aria-labelledby="g-' + Y.esc(g.id) + '">' +
        '<' + etiket + ' class="bolum-baslik" id="g-' + Y.esc(g.id) + '"><span class="no">' + Y.esc(g.kod) + '</span> ' + Y.fmt(sec(g.baslik)) + '</' + etiket + '>' +
        (g.aciklama ? '<p class="soluk grup-aciklama">' + Y.fmt(sec(g.aciklama)) + '</p>' : '') +
        '<ul class="kartlar">' + (kartBas = g.ust ? 'h4' : 'h3', (g.kartlar || []).map(kart).join('')) + '</ul></section>';
    });
    if (d.uyari) h += '<p class="kutu kutu-uyari" role="note"><strong>Dikkat:</strong> ' + Y.fmt(d.uyari) + '</p>';
    hedef.innerHTML = h;
    if (I && I.uygula) I.uygula(hedef);
    if (pop.el && pop.el.open) popupDoldur();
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
    d.querySelector('#po-kod').textContent = t('kaynak.po-kod', 'Esin kaynağı');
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
    var b = e.target.closest('[data-popup]');
    if (!b) {
      var k = e.target.closest('.kart-popup');
      if (!k || e.target.closest('a, button, video')) return;
      b = k.querySelector('[data-popup]');
    }
    if (b) popupAc(b.getAttribute('data-popup'), b);
  });

  // Sözlük hazır olunca çiz (yeni kartların TR/EN metinleri için); dil değişince yeniden çiz.
  Promise.all([Y.veri('data/kaynaklar.json'), Y.site.catch(function () { return null; }), I && I.hazir ? I.hazir.catch(function () {}) : null]).then(function (r) {
    veri = r[0];
    ciz();
    document.addEventListener('dil-degisti', ciz);
    // kaynaklar.html#possible-one-tablo: vaka analizleri sayfasından doğrudan tabloyu açar.
    if (location.hash === '#possible-one-tablo') {
      var b = hedef.querySelector('[data-popup]');
      if (b) { b.scrollIntoView({ block: 'center' }); popupAc(b.getAttribute('data-popup'), b); }
    }
  }).catch(function () { Y.hataGoster(hedef); });
})();
