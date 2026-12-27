/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Prompt'lar: giriş yapan herkese hazır komutlar (data/promptlar.json). Kart başına tek "Kopyala" düğmesi. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, esc = S.esc, d = null;
  var kap = document.querySelector('[data-promptlar]');
  if (!kap || !window.Auth.oturumVar()) return;
  function ciz() {
    if (!d) return;
    kap.innerHTML = d.komutlar.map(function (k) {
      return '<section class="kart prompt-kart" id="' + esc(k.id) + '" aria-labelledby="pr-' + esc(k.id) + '"><div class="teslim-ust"><span class="ikon-kutu">' + S.ikon(k.ikon) + '</span><div><h2 id="pr-' + esc(k.id) + '">' + esc(I.sec(k.ad)) + '</h2><p>' + esc(I.sec(k.ozet)) + '</p></div>' +
        '<button type="button" class="dugme dugme-ana" data-kopyala="' + esc(k.id) + '">' + esc(t('promptlar.kopyala')) + '<span class="gizli">: ' + esc(I.sec(k.ad)) + '</span></button></div>' +
        '<ol class="prompt-adim">' + I.sec(k.adimlar).map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ol>' +
        '<details><summary>' + esc(t('promptlar.metin')) + '</summary><pre tabindex="0">' + esc(I.sec(k.metin).join('\n')) + '</pre></details></section>';
    }).join('') + '<p class="gizli" role="status" id="pr-durum"></p>';
  }
  function eski(metin) {
    var a = document.createElement('textarea');
    a.value = metin; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(a); a.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* yok say */ }
    a.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('kopyalanamadı'));
  }
  kap.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kopyala]');
    if (!b) return;
    var k = d.komutlar.filter(function (x) { return x.id === b.getAttribute('data-kopyala'); })[0], metin = I.sec(k.metin).join('\n');
    (navigator.clipboard && window.isSecureContext ? navigator.clipboard.writeText(metin).catch(function () { return eski(metin); }) : eski(metin)).then(function () {
      var once = b.innerHTML;
      b.textContent = t('promptlar.kopyalandi'); b.disabled = true;
      document.getElementById('pr-durum').textContent = t('promptlar.kopyalandi');
      setTimeout(function () { b.innerHTML = once; b.disabled = false; document.getElementById('pr-durum').textContent = ''; }, 1500);
    }, function () { b.closest('section').querySelector('details').open = true; });
  });
  Promise.all([S.veri('data/promptlar.json'), I.hazir]).then(function (r) { d = r[0]; ciz(); }).catch(function (e) { console.warn('[promptlar] ' + e.message); });
  document.addEventListener('dil-degisti', ciz);
})();
