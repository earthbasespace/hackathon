/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Bilgi balonu: tek yeniden kullanılabilir bileşen. Fare üstüne gelince, "i"ye dokununca ya da Enter/Boşluk ile açılır; Escape ve dışarı tıklama kapatır.
   HTML:  <button type="button" class="bilgi" data-bilgi="Cümle|Madde|Madde" data-i18n-attr="data-bilgi:anahtar">i</button>
   JS:    Site.bilgi('Cümle|Madde|Madde', 'Alan adı')
   "|" ayraçtır: ilk parça paragraf, sonrakiler madde olur. */
(function () {
  'use strict';
  var I = window.I18N, S = window.Site, balon = null, acik = null, sabit = false, sayac = 0;

  S.bilgi = function (metin, ad) {
    return '<button type="button" class="bilgi" aria-expanded="false" data-bilgi="' + S.esc(metin) + '" data-bilgi-ad="' + S.esc(ad || '') + '" aria-label="' +
      S.esc(I.t('bilgi.ac') + (ad ? ': ' + ad : '')) + '">i</button>';
  };

  function kur() {
    balon = document.createElement('div');
    balon.className = 'bilgi-balon';
    balon.id = 'bilgi-balon';
    balon.setAttribute('role', 'tooltip');
    balon.hidden = true;
    balon.addEventListener('mouseenter', function () { clearTimeout(sayac); });
    balon.addEventListener('mouseleave', gecikmeliKapat);
  }
  function yerles() {
    if (!acik) return;
    var r = acik.getBoundingClientRect(), g = document.documentElement.clientWidth, y = window.innerHeight, b = balon.getBoundingClientRect();
    var kok = balon.offsetParent && balon.parentNode.nodeName === 'DIALOG' ? balon.parentNode.getBoundingClientRect() : { left: 0, top: 0 };
    var sol = Math.max(8, Math.min(g - b.width - 8, r.left + r.width / 2 - b.width / 2));
    var ust = r.bottom + 8 + b.height > y && r.top - 8 - b.height > 0 ? r.top - 8 - b.height : r.bottom + 8;
    balon.style.left = (sol - kok.left) + 'px';
    balon.style.top = (Math.max(8, Math.min(ust, y - b.height - 8)) - kok.top) + 'px';
  }
  function ac(b, kalici) {
    clearTimeout(sayac);
    if (!balon) kur();
    if (acik && acik !== b) kapat();
    var p = (b.getAttribute('data-bilgi') || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!p.length) return;
    balon.innerHTML = '<p>' + S.esc(p[0]) + '</p>' + (p.length > 1 ? '<ul>' + p.slice(1).map(function (x) { return '<li>' + S.esc(x) + '</li>'; }).join('') + '</ul>' : '');
    (b.closest('dialog') || document.body).appendChild(balon);
    balon.hidden = false;
    acik = b; sabit = !!kalici;
    b.setAttribute('aria-expanded', 'true');
    b.setAttribute('aria-describedby', 'bilgi-balon');
    yerles();
  }
  function kapat() {
    clearTimeout(sayac);
    if (!acik) return;
    acik.setAttribute('aria-expanded', 'false');
    acik.removeAttribute('aria-describedby');
    acik = null; sabit = false; balon.hidden = true;
  }
  function gecikmeliKapat() { clearTimeout(sayac); if (!sabit) sayac = setTimeout(kapat, 160); }

  var fare = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  document.addEventListener('mouseover', function (e) {
    var b = fare && e.target.closest && e.target.closest('[data-bilgi]');
    if (b && b !== acik) ac(b, false); else if (b) clearTimeout(sayac);
  });
  document.addEventListener('mouseout', function (e) { if (fare && e.target.closest && e.target.closest('[data-bilgi]')) gecikmeliKapat(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-bilgi]');
    if (b && b.getAttribute('role') === 'tab') {   // sekme: seçim de çalışır; sekme yeniden çizildiyse yenisine bağlanır
      if (!document.contains(b)) b = document.getElementById(b.id);
      if (b) ac(b, false);
      return;
    }
    if (b) { e.preventDefault(); if (acik === b && sabit) kapat(); else ac(b, true); return; }
    if (acik && !balon.contains(e.target)) kapat();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && acik) { e.preventDefault(); e.stopPropagation(); var b = acik; kapat(); b.focus(); }
  }, true);
  document.addEventListener('focusout', function (e) { if (acik && e.target === acik && e.relatedTarget) kapat(); });
  window.addEventListener('resize', yerles);
  window.addEventListener('scroll', function () {
    if (!acik) return;
    if (!document.contains(acik)) { kapat(); return; }
    yerles();
  }, { passive: true });
  document.addEventListener('dil-degisti', kapat);
})();
