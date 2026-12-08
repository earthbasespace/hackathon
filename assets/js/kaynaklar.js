/* Kaynaklar sayfası: data/kaynaklar.json. */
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

  function kart(k) {
    var bag = k.url
      ? Y.baglanti(k.url, sec(k.url_metni) || 'Kaynağı aç', 'kart-baglanti', false, k.yeni_sekme)
      : '<p class="kart-baglanti yok">' + Y.fmt(k.url_notu || 'Bağlantı yok') + '</p>';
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
      ? '<p class="etiket">Nasıl kullanılır?</p><ol class="liste">' + k.adimlar.map(function (a) { return '<li>' + Y.fmt(a) + '</li>'; }).join('') + '</ol>'
      : '';
    var gorsel = video(k) || (k.gorsel && Y.guvenliUrl(k.gorsel) && !Y.disMi(k.gorsel)
      ? '<img class="kart-gorsel" src="' + Y.esc(k.gorsel) + '" alt="' + Y.esc(sec(k.ad)) + ' ' + Y.esc(t('kaynak.ekran-goruntusu', 'ekran görüntüsü')) + '" loading="lazy">'
      : '');
    var yapan = k.yapan ? '<p class="kunye">' + Y.esc(t('kaynak.yapan', 'Yapan:')) + ' ' + Y.esc(sec(k.yapan)) + '</p>' : '';
    var oyunTr = k.oyun_tr && I && I.dil === 'en' ? '<p class="kunye">' + Y.esc(t('kaynak.oyun-tr', '')) + '</p>' : '';
    return '<li class="kart kaynak kraterli' + (k.yakinda ? ' yakinda' : '') + (k.genis ? ' genis' : '') + '">' +
      (k.yakinda ? '<span class="rozet">Yakında</span>' : '') +
      gorsel +
      '<h3>' + Y.fmt(sec(k.ad)) + '</h3>' +
      yapan +
      '<p>' + Y.fmt(sec(k.ne_ise_yarar)) + '</p>' +
      (k.oyunda ? '<p class="oyunda"><span class="etiket">Simülasyonda</span> ' + Y.fmt(k.oyunda) + '</p>' : '') +
      (k.not ? '<p class="kutu kutu-not">' + Y.fmt(sec(k.not)) + '</p>' : '') +
      oyunTr +
      anaDosya + (dosyalar || adimlar ? '<div class="kit-ic">' + (dosyalar ? '<div>' + dosyalar + '</div>' : '') + (adimlar ? '<div>' + adimlar + '</div>' : '') + '</div>' : '') +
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
    h += '<nav class="icindekiler" aria-label="Gruplar"><ol>' +
      gr.map(function (g) { return '<li><a href="#' + Y.esc(g.id) + '">' + Y.esc(g.kod) + ' · ' + Y.fmt(g.baslik) + '</a></li>'; }).join('') +
      '</ol></nav>';
    gr.forEach(function (g) {
      h += '<section class="grup" id="' + Y.esc(g.id) + '" aria-labelledby="g-' + Y.esc(g.id) + '">' +
        '<h2 class="bolum-baslik" id="g-' + Y.esc(g.id) + '"><span class="no">' + Y.esc(g.kod) + '</span> ' + Y.fmt(g.baslik) + '</h2>' +
        (g.aciklama ? '<p class="soluk grup-aciklama">' + Y.fmt(g.aciklama) + '</p>' : '') +
        '<ul class="kartlar">' + (g.kartlar || []).map(kart).join('') + '</ul></section>';
    });
    if (d.uyari) h += '<p class="kutu kutu-uyari" role="note"><strong>Dikkat:</strong> ' + Y.fmt(d.uyari) + '</p>';
    hedef.innerHTML = h;
    if (I && I.uygula) I.uygula(hedef);
  }

  // Sözlük hazır olunca çiz (yeni kartların TR/EN metinleri için); dil değişince yeniden çiz.
  Promise.all([Y.veri('data/kaynaklar.json'), Y.site.catch(function () { return null; }), I && I.hazir ? I.hazir.catch(function () {}) : null]).then(function (r) {
    veri = r[0];
    ciz();
    document.addEventListener('dil-degisti', ciz);
  }).catch(function () { Y.hataGoster(hedef); });
})();
