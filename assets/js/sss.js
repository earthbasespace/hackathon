/* Sık sorulanlar: data/sss.json → her [data-sss] kutusu (Brief, Fazlar, sss.html). Soru başına açılır kutu. */
(function () {
  'use strict';
  var I = window.I18N, S = window.Site;
  var veri = null, hata = false;

  // Sonradan çizilen kutular (Fazlar sayfası) için window.SSS.ciz() yeniden çağrılır.
  function ciz() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-sss]'), function (k) {
      if (hata) { k.innerHTML = '<p class="soluk-metin">' + S.esc(I.t('sss.hata')) + '</p>'; return; }
      if (!veri) return;
      var l = veri.sorular || [];
      k.innerHTML = l.length ? l.map(function (s) {
        return '<details class="ayrintilar sss-oge"><summary>' + S.esc(I.sec(s.soru)) + '</summary><p>' + S.esc(I.sec(s.cevap)) + '</p></details>';
      }).join('') : '<p class="soluk-metin">' + S.esc(I.t('sss.bos')) + '</p>';
    });
  }
  Promise.all([S.veri('data/sss.json'), I.hazir]).then(function (r) { veri = r[0]; ciz(); }, function () { hata = true; I.hazir.then(ciz); });
  document.addEventListener('dil-degisti', ciz);
  window.SSS = { ciz: ciz };
})();
