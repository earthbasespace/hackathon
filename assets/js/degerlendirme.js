/* Değerlendirme: A–E kriterleri infografiği (data/kriterler.json). Bileşenler Program sayfasıyla ortaktır:
   oran çubuğu (toplam puanın dağılımı), + / − satırları (toplama katılır / katılmaz), gün şeridi (Faz 0–7). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, esc = S.esc;
  var kap = document.querySelector('[data-kriterler]');
  if (!kap) return;
  var d = null;
  function cip(k, x, i) {
    var ad = I.sec(x.ad);
    return '<li class="kriter-cip"><b>' + (i + 1) + '</b><span>' + esc(ad) + '</span>' + S.bilgi([I.sec(x.soru)].concat(I.sec(x.husus)).join('|'), ad) + '</li>';
  }
  function govde(k) {
    if (k.id !== 'E') return '<ol class="kriter-cipler">' + k.kriterler.map(function (x, i) { return cip(k, x, i); }).join('') + '</ol>';
    // E: DR ve YL çipleri, sonra Faz 0–7 gün şeridi
    return '<ol class="kriter-cipler">' + k.kriterler.slice(0, 2).map(function (x, i) { return cip(k, x, i); }).join('') + '</ol>' +
      '<ol class="gun-serit faz-serit">' + k.kriterler.slice(2).map(function (x) {
        var ad = I.sec(x.ad), p = ad.split(' · ');
        return '<li><span class="gun-no">' + esc(p[0]) + '</span><span class="faz-serit-ad">' + esc(p[1]) + '</span>' + S.bilgi([I.sec(x.soru)].concat(I.sec(x.husus)).join('|'), ad) + '</li>';
      }).join('') + '</ol>';
  }
  function ciz() {
    if (!d) return;
    var top = d.kategoriler.filter(function (k) { return k.toplama; }), azami = 0;
    top.forEach(function (k) { azami += k.kriterler.length * 5; });
    var h = '<ol class="olcek-serit" aria-label="' + esc(t('degerlendirme.olcek')) + '">' + d.olcek.map(function (o) { return '<li><b>' + o.puan + '</b><span>' + esc(I.sec(o.ad)) + '</span></li>'; }).join('') + '</ol>' +
      '<h2 class="dg-toplam">' + esc(t('degerlendirme.toplam')) + ' <span>A + B + C = ' + azami + '</span></h2>' +
      '<div class="oran-bar" role="img" aria-label="' + esc(top.map(function (k) { return k.id + ' ' + k.kriterler.length * 5; }).join(', ')) + '">' +
      top.map(function (k) { return '<span class="oran-dilim kat-' + k.id + '" style="flex:' + k.kriterler.length + '"><b>' + k.id + ' · ' + k.kriterler.length * 5 + '</b></span>'; }).join('') + '</div>' +
      '<ul class="komsu-liste dg-komsu">' + d.kategoriler.map(function (k) {
        return '<li class="komsu ' + (k.toplama ? 'komsu-arti' : 'komsu-eksi') + '"><span class="komsu-yapi"><span class="alan-cip kat-' + k.id + '">' + k.id + '</span></span><span class="komsu-isaret" aria-label="' +
          esc(k.toplama ? t('degerlendirme.katilir') : t('degerlendirme.katilmaz')) + '">' + (k.toplama ? '+' : '−') + '</span><span class="komsu-yapi">' + esc(t('degerlendirme.toplam')) + '</span></li>';
      }).join('') + '</ul>' +
      d.kategoriler.map(function (k) {
        return '<section class="kart kat-kart kat-' + k.id + '" id="kriter-' + k.id + '" aria-labelledby="k-' + k.id + '"><div class="kat-bas"><span class="kat-harf" aria-hidden="true">' + k.id + '</span><div><h2 id="k-' + k.id + '"><span class="gizli">' + k.id + ' </span>' + esc(I.sec(k.ad)) + '</h2>' +
          '<p>' + esc(t('degerlendirme.belirleyen')) + ' ' + esc(I.sec(k.belirleyen)) + '</p></div>' + (k.ai ? '<span class="cip kat-ai">' + S.ikon('kivilcim') + esc(t('degerlendirme.ai')) + '</span>' : '') + '</div>' + govde(k) +
          (k.ai ? '<p class="alan-not">' + esc(t('degerlendirme.ai-not')) + '</p>' : '') + (k.not ? '<p class="alan-not">' + esc(I.sec(k.not)) + '</p>' : '') + '</section>';
      }).join('');
    kap.innerHTML = h;
  }
  Promise.all([S.veri('data/kriterler.json'), I.hazir]).then(function (r) { d = r[0]; ciz(); }).catch(function (e) { console.warn('[degerlendirme] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
