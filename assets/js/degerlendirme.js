/* Değerlendirme: A–G alanları infografiği (data/kriterler.json, alan.js). Bileşenler Program sayfasıyla ortaktır:
   puan formülü ve oran çubuğu, kriter çipleri, gün şeridi (Faz 0–7). */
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
  // Formül: [A] + [B] + [C] = Jüri puanı
  function toplam(ne, harfler, sinif) {
    return '<li class="dg-top ' + sinif + '"><p>' + harfler.map(L.cip).join('<i aria-hidden="true">+</i>') + '<i>=</i></p><h3><span>' + L.baslik(ne) + '</span> <b>' + L.azami(harfler) + '</b></h3>' + cubuk(harfler) + '</li>';
  }
  // Rol ve takım çipleri: numarası yoktur, açıklama "i" ile açılır
  function rolCip(ad, metin) { return '<li class="kriter-cip"><span><b class="rol">' + esc(ad) + '</b></span>' + S.bilgi(metin, ad) + '</li>'; }
  function takimCip(metin) { return '<ol class="kriter-cipler">' + rolCip(t('degerlendirme.takim'), metin) + '</ol>'; }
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
    kap.innerHTML = '<ul class="dg-toplamlar">' + toplam('juri', L.JURI, '') + toplam('ai', L.AI, '') + toplam('hepsi', L.HARF, 'genis') + '</ul>' +
      '<p class="not-kutu">' + esc(t('degerlendirme.rol-not')) + '</p>' +
      '<ol class="olcek-serit" aria-label="' + esc(t('degerlendirme.olcek')) + '">' + d.olcek.map(function (o) { return '<li><b>' + o.puan + '</b><span>' + esc(I.sec(o.ad)) + '</span></li>'; }).join('') + '</ol>' +
      d.kategoriler.map(function (k) {
        return kart(k.id, I.sec(k.ad), t('degerlendirme.belirleyen') + ' ' + I.sec(k.belirleyen), k.id === 'E' ? cipler(k.kriterler.slice(0, 2)).replace('</ol>', rolCip('L', t('degerlendirme.e-l')) + rolCip('K12', t('degerlendirme.e-l')) + '</ol>') + fazSerit(k.kriterler.slice(2), true) : cipler(k.kriterler),
          k.ai ? '<span class="cip kat-ai">' + L.aiLogo() + esc(t('degerlendirme.ai')) + '</span>' : etiket('kisi', t('degerlendirme.juri-puanlar')), k.not && I.sec(k.not));
      }).join('') +
      kart('F', t('alan.f'), t('degerlendirme.f-alt'), takimCip(t('degerlendirme.f-bilgi')) + yuzdeCubuk(8) + fazSerit(E.kriterler.slice(2)), etiket('gosterge', t('degerlendirme.hesap'))) +
      kart('G', t('alan.g'), t('degerlendirme.g-alt'), takimCip(t('degerlendirme.g-bilgi')) + yuzdeCubuk(L.TESLIM.length) + '<ol class="kriter-cipler">' + L.TESLIM.map(function (a, i) { return '<li class="kriter-cip"><b>' + (i + 1) + '</b><span>' + esc(L.teslimAd(a)) + '</span></li>'; }).join('') + '</ol>', etiket('gosterge', t('degerlendirme.hesap')));
  }
  Promise.all([S.veri('data/kriterler.json'), I.hazir]).then(function (r) { d = r[0]; ciz(); }).catch(function (e) { console.warn('[degerlendirme] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
