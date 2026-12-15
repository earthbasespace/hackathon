/* Sık sorulanlar: data/sss.json → her [data-sss] kutusu (Brief, Fazlar, sss.html). Soru başına açılır kutu.
   [data-sss-cevap] (yalnızca sss.html): katılımcıların sorup jürinin cevapladığı sorular, veritabanından (sss_cevaplar, herkese açık).
   Soranın adı ve takımı dönmez; cevaplayanın adı (boşsa "Jüri / Organizatör") ve tarih görünür.
   [data-sss-takim]: jürinin yalnızca soran takıma gösterdiği cevaplar; yalnızca o takımın hesabı okur (RLS). */
(function () {
  'use strict';
  var I = window.I18N, S = window.Site, A = window.Auth;
  var veri = null, hata = false, cevaplar = null, cevapHata = false, ozel = null;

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
    return new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  function oge(c) {
    return '<details class="ayrintilar sss-oge" id="s-' + c.id + '"' + (location.hash === '#s-' + c.id ? ' open' : '') + '><summary>' + S.esc(c.soru) + '</summary>' +
      '<p class="gb-metin">' + S.esc(c.cevap) + '</p><p class="soluk-metin sss-cevaplayan">' + S.esc(I.t('soru.cevaplayan-etiket')) + ': ' +
      S.esc(c.cevaplayan || I.t('panel.juri')) + ' · ' + S.esc(tarih(c.cevap_zaman)) + '</p></details>';
  }
  function ozelCiz() {
    var k = document.querySelector('[data-sss-takim]');
    if (!k) return;
    var acik = Array.prototype.map.call(k.querySelectorAll('details[open]'), function (d) { return d.id; });
    document.getElementById('takim-cevaplari').hidden = !(ozel && ozel.length);
    k.innerHTML = (ozel || []).map(oge).join('');
    acik.forEach(function (id) { var d = document.getElementById(id); if (d) d.open = true; });
  }
  function cevapCiz() {
    ozelCiz();
    var k = document.querySelector('[data-sss-cevap]');
    if (!k) return;
    if (cevapHata) { k.innerHTML = '<p class="soluk-metin">' + S.esc(I.t('sss.hata')) + '</p>'; return; }
    if (!cevaplar) { k.innerHTML = '<p class="soluk-metin">' + S.esc(I.t('genel.yukleniyor')) + '</p>'; return; }
    var acik = Array.prototype.map.call(k.querySelectorAll('details[open]'), function (d) { return d.id; });
    k.innerHTML = cevaplar.length ? cevaplar.map(oge).join('') : '<p class="soluk-metin">' + S.esc(I.t('soru.cevaplar-yok')) + '</p>';
    acik.forEach(function (id) { var d = document.getElementById(id); if (d) d.open = true; });
    var hedef = !kaydirildi && /^#(s-\d+|katilimci-sorulari|takim-cevaplari)$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (hedef) { kaydirildi = true; hedef.scrollIntoView({ block: 'start' }); }
  }
  var kaydirildi = false;
  function cevapAl() {
    if (!document.querySelector('[data-sss-cevap]') || !A) return;
    A.istemci().then(function (c) { return c.rpc('sss_cevaplar'); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      cevaplar = r.data; cevapHata = false;
    }).catch(function (e) { cevapHata = true; console.warn('[sss] ' + e.message); }).then(function () { I.hazir.then(cevapCiz); });
    // Takım hesabı: kendisine özel cevaplar. Jüri bunları Gelen sorular panelinde görür.
    if (!document.querySelector('[data-sss-takim]') || !A.oturumVar()) return;
    A.profil().then(function (p) {
      if (!p || p.rol !== 'takim') return null;
      return A.istemci().then(function (c) {
        return c.from('soru').select('id,soru,cevap,cevaplayan,cevap_zaman').eq('herkese_acik', false).not('cevap', 'is', null).order('cevap_zaman', { ascending: false });
      }).then(function (r) { if (r.error) throw new Error(r.error.message); ozel = r.data; });
    }).catch(function (e) { console.warn('[sss] ' + e.message); }).then(function () { I.hazir.then(cevapCiz); });
  }

  Promise.all([S.veri('data/sss.json'), I.hazir]).then(function (r) { veri = r[0]; ciz(); }, function () { hata = true; I.hazir.then(ciz); });
  cevapAl();
  document.addEventListener('dil-degisti', ciz);
  window.SSS = { ciz: ciz, yenile: cevapAl };
})();
