/* Değerlendirme: A–G alanları infografiği (data/kriterler.json, alan.js). Bileşenler Program sayfasıyla ortaktır:
   oran çubuğu (toplamın dağılımı), + / − çiftleri, kriter çipleri, gün şeridi (Faz 0–7). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, L = window.Alan, esc = S.esc;
  var kap = document.querySelector('[data-kriterler]');
  if (!kap) return;
  var d = null;
  function bilgi(x) { return S.bilgi([I.sec(x.soru)].concat(I.sec(x.husus)).join('|'), I.sec(x.ad)); }
  function cipler(l) { return '<ol class="kriter-cipler">' + l.map(function (x, i) { return '<li class="kriter-cip"><b>' + (i + 1) + '</b><span>' + esc(I.sec(x.ad)) + '</span>' + bilgi(x) + '</li>'; }).join('') + '</ol>'; }
  function fazSerit(l, bilgili) {
    return '<ol class="gun-serit faz-serit">' + l.map(function (x) {
      var p = I.sec(x.ad).split(' · ');
      return '<li><span class="gun-no">' + esc(p[0]) + '</span><span class="faz-serit-ad">' + esc(p[1]) + '</span>' + (bilgili ? bilgi(x) : '') + '</li>';
    }).join('') + '</ol>';
  }
  function cubuk(harfler) {
    return '<div class="oran-bar" role="img" aria-label="' + esc(harfler.map(function (h) { return h + ' ' + L.AZAMI[h]; }).join(', ')) + '">' +
      harfler.map(function (h) { return '<span class="oran-dilim kat-' + h + '" style="flex:' + L.AZAMI[h] + '"><b>' + h + ' ' + L.AZAMI[h] + '</b></span>'; }).join('') + '</div>';
  }
  function toplam(ad, harfler, sinif) {
    return '<li class="dg-top ' + sinif + '"><h3>' + esc(ad) + ' <b>' + L.azami(harfler) + '</b></h3><p>' + harfler.map(L.cip).join('<i aria-hidden="true">+</i>') + '</p>' + cubuk(harfler) + '</li>';
  }
  function cift(a, arti, b) {
    return '<li class="komsu ' + (arti ? 'komsu-arti' : 'komsu-eksi') + '"><span class="komsu-yapi">' + a + '</span><span class="komsu-isaret" aria-label="' + esc(arti ? t('degerlendirme.katilir') : t('degerlendirme.katilmaz')) + '">' +
      (arti ? '+' : '−') + '</span><span class="komsu-yapi">' + esc(b) + '</span></li>';
  }
  function kart(h, ad, alt, govde, sag, not) {
    return '<section class="kart kat-kart kat-' + h + '" id="kriter-' + h + '" aria-labelledby="k-' + h + '"><div class="kat-bas">' + L.cip(h) + '<div><h2 id="k-' + h + '">' + esc(ad) + '</h2><p>' + esc(alt) + '</p></div>' + sag + '</div>' + govde +
      (not ? '<p class="alan-not">' + esc(not) + '</p>' : '') + '</section>';
  }
  function etiket(ikon, m) { return '<span class="cip kat-ai">' + S.ikon(ikon) + esc(m) + '</span>'; }
  function yuzdeCubuk(adet) {   // n eşit parça → yüzde → 0–5
    var h = '';
    for (var i = 1; i <= adet; i++) h += '<span class="oran-dilim" style="flex:1;opacity:' + (.35 + .65 * i / adet) + '"></span>';
    return '<div class="oran-bar oran-ince" aria-hidden="true">' + h + '</div><p class="yuzde-olcek"><span>%0 = 0</span><span>%50 = ' + L.sayi(L.AZAMI.F / 2) + '</span><span>%100 = ' + L.AZAMI.F + '</span></p>';
  }
  function ciz() {
    if (!d) return;
    var E = d.kategoriler.filter(function (k) { return k.id === 'E'; })[0];
    kap.innerHTML = '<ul class="dg-toplamlar">' + toplam(t('alan.juri-puani'), L.JURI, '') + toplam(t('alan.ai-puani'), L.AI, '') + toplam(t('alan.hepsi'), L.HARF, 'genis') + '</ul>' +
      '<ul class="komsu-liste">' + cift(L.cipler(L.JURI), true, t('alan.juri-puani')) + cift(L.cipler(L.AI), true, t('alan.ai-puani')) +
        cift('DR · YL · L · K12', false, t('alan.juri-puani')) + '</ul>' +
      '<p class="not-kutu">' + esc(t('degerlendirme.rol-not')) + '</p>' +
      '<ol class="olcek-serit" aria-label="' + esc(t('degerlendirme.olcek')) + '">' + d.olcek.map(function (o) { return '<li><b>' + o.puan + '</b><span>' + esc(I.sec(o.ad)) + '</span></li>'; }).join('') + '</ol>' +
      d.kategoriler.map(function (k) {
        return kart(k.id, I.sec(k.ad), t('degerlendirme.belirleyen') + ' ' + I.sec(k.belirleyen), k.id === 'E' ? cipler(k.kriterler.slice(0, 2)) + fazSerit(k.kriterler.slice(2), true) : cipler(k.kriterler),
          k.ai ? etiket('kivilcim', t('degerlendirme.ai')) : etiket('kisi', t('degerlendirme.juri-puanlar')), k.not && I.sec(k.not));
      }).join('') +
      kart('F', t('alan.f'), t('degerlendirme.f-alt'), yuzdeCubuk(8) + fazSerit(E.kriterler.slice(2)), etiket('gosterge', t('degerlendirme.hesap'))) +
      kart('G', t('alan.g'), t('degerlendirme.g-alt'), yuzdeCubuk(L.TESLIM.length) + '<ol class="kriter-cipler">' + L.TESLIM.map(function (a, i) { return '<li class="kriter-cip"><b>' + (i + 1) + '</b><span>' + esc(L.teslimAd(a)) + '</span></li>'; }).join('') + '</ol>', etiket('gosterge', t('degerlendirme.hesap')));
  }
  Promise.all([S.veri('data/kriterler.json'), I.hazir]).then(function (r) { d = r[0]; ciz(); }).catch(function (e) { console.warn('[degerlendirme] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
