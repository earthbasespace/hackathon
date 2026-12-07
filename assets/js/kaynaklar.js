/* Kaynaklar sayfası: data/kaynaklar.json. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var hedef = document.getElementById('kaynak-icerik');

  function kart(k) {
    var bag = k.url
      ? Y.baglanti(k.url, k.url_metni || 'Kaynağı aç', 'kart-baglanti')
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
    var gorsel = k.gorsel && Y.guvenliUrl(k.gorsel) && !Y.disMi(k.gorsel)
      ? '<img class="kart-gorsel" src="' + Y.esc(k.gorsel) + '" alt="' + Y.esc(k.ad) + ' ekran görüntüsü" loading="lazy">'
      : '';
    return '<li class="kart kaynak kraterli' + (k.yakinda ? ' yakinda' : '') + (k.genis ? ' genis' : '') + '">' +
      (k.yakinda ? '<span class="rozet">Yakında</span>' : '') +
      gorsel +
      '<h3>' + Y.fmt(k.ad) + '</h3>' +
      '<p>' + Y.fmt(k.ne_ise_yarar) + '</p>' +
      (k.oyunda ? '<p class="oyunda"><span class="etiket">Simülasyonda</span> ' + Y.fmt(k.oyunda) + '</p>' : '') +
      (k.not ? '<p class="kutu kutu-not">' + Y.fmt(k.not) + '</p>' : '') +
      anaDosya + (dosyalar || adimlar ? '<div class="kit-ic">' + (dosyalar ? '<div>' + dosyalar + '</div>' : '') + (adimlar ? '<div>' + adimlar + '</div>' : '') + '</div>' : '') +
      bag + '</li>';
  }

  Promise.all([Y.veri('data/kaynaklar.json'), Y.site.catch(function () { return null; })]).then(function (r) {
    var d = r[0];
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
    if (window.I18N && window.I18N.hazir) window.I18N.hazir.then(function () { window.I18N.uygula(hedef); });
  }).catch(function () { Y.hataGoster(hedef); });
})();
