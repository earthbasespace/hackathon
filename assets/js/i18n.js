/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* TR/EN/FR dil desteği. Çerçeve yok.
   - Sözlükler: i18n/tr.json, i18n/en.json, i18n/fr.json (düz anahtar → metin; eksikleri tools/i18n-esitle.py bulur).
   - HTML: data-i18n="anahtar" (metin), data-i18n-html (anahtarın değeri HTML olarak basılır; yalnızca kendi sözlüğümüz),
           data-i18n-attr="alt:anahtar;aria-label:anahtar2" (öznitelikler).
   - Seçim localStorage'da ("dil"); <html lang> güncellenir; varsayılan TR.
   - Eksik anahtar konsola uyarı yazar. */
(function () {
  'use strict';
  var DESTEK = ['tr', 'en', 'fr'];
  var ANAHTAR = 'dil';
  var onbellek = {};

  function depoOku() { try { return window.localStorage.getItem(ANAHTAR); } catch (e) { return null; } }
  function depoYaz(v) { try { window.localStorage.setItem(ANAHTAR, v); } catch (e) { /* yok say */ } }

  var I = (window.I18N = {
    dil: DESTEK.indexOf(depoOku()) >= 0 ? depoOku() : 'tr',
    sozluk: {}
  });
  /* <html lang> burada değil, metinlerle birlikte (degistir) değişir: sayfa Türkçe metinle gelir ve
     lang="en" iken büyük harfe çevrilirse "GIRIŞ" görünür. */

  I.t = function (k, yedek) {
    if (Object.prototype.hasOwnProperty.call(I.sozluk, k)) return I.sozluk[k];
    console.warn('[i18n] Eksik anahtar (' + I.dil + '): ' + k);
    return yedek != null ? yedek : k;
  };

  // {tr: '...', en: '...', fr: '...'} ya da düz metin → seçili dildeki metin. Fransızcası yoksa İngilizce, o da yoksa Türkçe.
  I.sec = function (o) {
    if (o == null) return '';
    if (typeof o !== 'object') return String(o);
    return [I.dil, I.dil === 'fr' ? 'en' : 'tr', 'tr'].map(function (d) { return o[d]; }).filter(function (x) { return x != null && x !== ''; })[0] || '';
  };
  // Tarih ve saat biçimi, yüzde yazımı
  I.yerel = function (dil) { return { en: 'en-GB', fr: 'fr-FR' }[dil || I.dil] || 'tr-TR'; };
  I.yuzde = function (n) { return I.dil === 'tr' ? '%' + n : n + (I.dil === 'fr' ? '\u00a0%' : '%'); };

  I.uygula = function (kok) {
    kok = kok || document;
    Array.prototype.forEach.call(kok.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      if (!Object.prototype.hasOwnProperty.call(I.sozluk, k)) { I.t(k); return; }
      if (el.hasAttribute('data-i18n-html')) el.innerHTML = I.sozluk[k];
      else el.textContent = I.sozluk[k];
    });
    Array.prototype.forEach.call(kok.querySelectorAll('[data-i18n-attr]'), function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (cift) {
        var p = cift.split(':');
        if (p.length !== 2) return;
        var k = p[1].trim();
        if (Object.prototype.hasOwnProperty.call(I.sozluk, k)) el.setAttribute(p[0].trim(), I.sozluk[k]);
        else I.t(k);
      });
    });
  };

  function yukle(dil) {
    if (onbellek[dil]) return Promise.resolve(onbellek[dil]);
    return fetch('i18n/' + dil + '.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('i18n/' + dil + '.json yüklenemedi');
      return r.json();
    }).then(function (s) { onbellek[dil] = s; return s; });
  }

  I.degistir = function (dil) {
    if (DESTEK.indexOf(dil) < 0) dil = 'tr';
    return Promise.all([yukle(dil), I.ek ? I.ek(dil) : []]).then(function (r) {   // I.ek: kapalı sayfanın sözlüğü (kilit.js)
      var s = Object.assign.apply(null, [{}, r[0]].concat(r[1]));
      I.dil = dil;
      I.sozluk = s;
      depoYaz(dil);
      document.documentElement.setAttribute('lang', dil);
      I.uygula();
      document.dispatchEvent(new CustomEvent('dil-degisti', { detail: { dil: dil } }));
      return dil;
    }).catch(function (e) { console.warn('[i18n] ' + e.message); });
  };

  I.hazir = I.degistir(I.dil);
})();
