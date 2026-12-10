/* Görev sayfası: data/site.json → gorev.bolumler. */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var hedef = document.getElementById('gorev-icerik');

  var takvim = null;   // data/events.json: takvimin tek kaynağı
  function takvimBloklari() {
    return [{ tur: 'tablo', basliklar: ['Ne zaman', 'Ne olacak'], satirlar: takvim.olaylar.map(function (o) {
      var z = window.Site.olayZamani(o, 'tr');
      return [z.gun + ' · ' + z.saat, o.baslik.tr + (o.dipnot ? '*' : '') + (o.yer ? ' (' + o.yer.tr + ')' : '')];
    }) }, { tur: 'p', metin: '* ' + takvim.dipnot.tr }];
  }

  function blok(b) {
    switch (b.tur) {
      case 'takvim':
        return takvimBloklari().map(blok).join('');
      case 'p':
        return '<p>' + Y.fmt(b.metin) + '</p>';
      case 'liste':
        return '<ul class="liste">' + (b.ogeler || []).map(function (o) { return '<li>' + Y.fmt(o) + '</li>'; }).join('') + '</ul>';
      case 'uyari':
        return '<p class="kutu kutu-uyari"><strong>Dikkat:</strong> ' + Y.fmt(b.metin) + '</p>';
      case 'not':
        return '<p class="kutu kutu-not">' + Y.fmt(b.metin) + '</p>';
      case 'tablo':
        return '<div class="tablo-kap" role="region" tabindex="0" aria-label="Tablo"><table><thead><tr>' +
          (b.basliklar || []).map(function (t) { return '<th scope="col">' + Y.fmt(t) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          (b.satirlar || []).map(function (r) {
            return '<tr>' + r.map(function (c, i) {
              var et = ' data-etiket="' + Y.esc((b.basliklar || [])[i] || '') + '"';
              return i === 0 ? '<th scope="row">' + Y.fmt(c) + '</th>' : '<td' + et + '>' + Y.fmt(c) + '</td>';
            }).join('') + '</tr>';
          }).join('') + '</tbody></table></div>';
      default:
        return '';
    }
  }

  Promise.all([Y.site, window.Site.veri('data/events.json')]).then(function (r) {
    var d = r[0];
    takvim = r[1];
    var g = d.gorev || {};
    var bol = g.bolumler || [];
    // Brief sayfasında "Ayrıntılar" (details) içinde durur; sayfa başlığı HTML'dedir.
    var h = '<p class="giris">' + Y.fmt(g.giris) + '</p>';
    h += '<nav class="icindekiler" aria-label="Bu sayfada"><p class="etiket">Bu sayfada</p><ol>' +
      bol.map(function (b) { return '<li><a href="#' + Y.esc(b.id) + '">' + Y.fmt(b.baslik) + '</a></li>'; }).join('') +
      '</ol></nav>';
    bol.forEach(function (b, i) {
      h += '<section class="kart bolum kraterli" id="' + Y.esc(b.id) + '" aria-labelledby="b-' + Y.esc(b.id) + '">' +
        '<h2 id="b-' + Y.esc(b.id) + '"><span class="no">' + String(i + 1).padStart(2, '0') + '</span> ' + Y.fmt(b.baslik) + '</h2>' +
        (b.bloklar || []).map(blok).join('') + '</section>';
    });
    hedef.innerHTML = h;
    if (location.hash) {
      var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) {
        var d = el.closest('details');
        if (d) d.open = true;
        el.scrollIntoView();
      }
    }
  }).catch(function () { Y.hataGoster(hedef); });
})();
