/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Sık sorulanlar: data/sss.json → her [data-sss] kutusu (Brief, Fazlar, sss.html). Soru başına açılır kutu.
   [data-sss-cevap] (yalnızca sss.html): katılımcıların bütün soruları, konularına göre gruplu (sss_sorular, herkese açık).
   Takım, tarih, kime, durum (cevap bekliyor / cevaplandı) ve cevaplayan herkese görünür; soranın adı yalnızca girişli hesaplara döner. */
(function () {
  'use strict';
  var I = window.I18N, S = window.Site, A = window.Auth;
  var veri = null, hata = false, cevaplar = null, cevapHata = false;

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
    cevapCiz();
  }

  function tarih(z) {
    return new Date(z).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  var K = window.SoruKonu || { liste: ['diger'], ad: function () { return I.t('soru.konu-diger'); } };
  function oge(c) {
    var cevapli = !!c.cevap;
    return '<details class="ayrintilar sss-oge sss-soru" id="s-' + c.id + '"' + (location.hash === '#s-' + c.id ? ' open' : '') + '><summary><span>' + S.esc(c.soru) + '</span>' +
      ' <span class="cip ' + (cevapli ? 'cip--tamam' : 'cip--yakinda') + '">' + S.esc(cevapli ? I.t('soru.cevaplandi') : I.t('soru.bekliyor')) + '</span></summary>' +
      '<p class="soluk-metin sss-kimden">' + S.esc(I.t('soru.kimden')) + ': ' + S.esc(c.secilen_takim ? I.t('takim.ad') + ' ' + c.secilen_takim : I.t('panel.juri')) +
      (c.ad ? ' · ' + S.esc(c.ad + (c.unvan ? ' (' + c.unvan + ')' : '')) : '') + ' · ' + S.esc(tarih(c.zaman)) + (c.kime ? ' · ' + S.esc(I.t('soru.kime')) + ': ' + S.esc(c.kime) : '') + '</p>' +
      (window.SoruGorsel ? window.SoruGorsel(c) : '') +
      (cevapli ? '<p class="gb-metin">' + S.esc(c.cevap) + '</p><p class="soluk-metin sss-cevaplayan">' + S.esc(I.t('soru.cevaplayan-etiket')) + ': ' +
        S.esc(c.cevaplayan || I.t('panel.juri')) + ' · ' + S.esc(tarih(c.cevap_zaman)) + '</p>' : '<p class="soluk-metin">' + S.esc(I.t('soru.bekliyor-metin')) + '</p>') + '</details>';
  }
  /* Konulara göre gruplar (fazlar, sonra menü sırası); her grupta en yeni soru üstte. */
  function cevapCiz() {
    var k = document.querySelector('[data-sss-cevap]');
    if (!k) return;
    if (cevapHata) { k.innerHTML = '<p class="soluk-metin">' + S.esc(I.t('sss.hata')) + '</p>'; return; }
    if (!cevaplar) { k.innerHTML = '<p class="soluk-metin">' + S.esc(I.t('genel.yukleniyor')) + '</p>'; return; }
    var acik = Array.prototype.map.call(k.querySelectorAll('details[open]'), function (d) { return d.id; });
    var gruplar = {};
    cevaplar.forEach(function (c) { var g = K.liste.indexOf(c.konu) >= 0 ? c.konu : 'diger'; (gruplar[g] = gruplar[g] || []).push(c); });
    k.innerHTML = cevaplar.length ? K.liste.filter(function (g) { return gruplar[g]; }).map(function (g) {
      var l = gruplar[g].sort(function (a, b) { return a.zaman < b.zaman ? 1 : -1; });
      return '<section class="sss-grup" aria-labelledby="sg-' + g + '"><h3 id="sg-' + g + '">' + S.esc(K.ad(g)) + ' <span class="soluk-metin">(' + l.length + ')</span></h3>' +
        '<div class="sss-liste">' + l.map(oge).join('') + '</div></section>';
    }).join('') : '<p class="soluk-metin">' + S.esc(I.t('soru.liste-yok')) + '</p>';
    acik.forEach(function (id) { var d = document.getElementById(id); if (d) d.open = true; });
    var hedef = !kaydirildi && /^#(s-\d+|katilimci-sorulari)$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (hedef) { kaydirildi = true; hedef.scrollIntoView({ block: 'start' }); }
  }
  var kaydirildi = false;
  function cevapAl() {
    if (!document.querySelector('[data-sss-cevap]') || !A) return;
    A.istemci().then(function (c) { return c.rpc('sss_sorular'); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      cevaplar = r.data; cevapHata = false;
    }).catch(function (e) { cevapHata = true; console.warn('[sss] ' + e.message); }).then(function () { I.hazir.then(cevapCiz); });
  }

  Promise.all([S.veri('data/sss.json'), I.hazir]).then(function (r) { veri = r[0]; ciz(); }, function () { hata = true; I.hazir.then(ciz); });
  cevapAl();
  document.addEventListener('dil-degisti', ciz);
  window.SSS = { ciz: ciz, yenile: cevapAl };
})();
