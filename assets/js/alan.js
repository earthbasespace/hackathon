/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Puan alanları A–H: ad, balon, renk, en çok puan ve G/H hesabı. Değerlendirme, Jüri, Puanlama, Sıralama ve Kolokyum ortak kullanır.
   Lejant: <div data-lejant></div>. Rozet: Alan.cip('A') (üzerine gelince ya da dokununca bilgi.js balonu açılır). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site;
  var YUZDE_BOLEN = 20;   // G ve H puanı = yüzde / 20 → 0–5. Ölçek değişecekse yalnızca bu sayı değişir.
  var FAZ_SAYI = 8, TESLIM = ['simulasyon', 'yedek', 'showreel', 'pitch', 'sunum', 'veri', 'kurallar', 'konsept', 'rapor'];
  var Alan = window.Alan = {
    HARF: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], JURI: ['A', 'B', 'C', 'D'], AI: ['E', 'F', 'G', 'H'], TESLIM: TESLIM,
    AZAMI: { A: 50, B: 30, C: 15, D: 35, E: 20, F: 50, G: 100 / YUZDE_BOLEN, H: 100 / YUZDE_BOLEN },
    azami: function (l) { return l.reduce(function (a, h) { return a + Alan.AZAMI[h]; }, 0); },
    // siralama() satırından: biten en yüksek faz (Faz 0–7) ve dolu teslim alanı sayısı
    gh: function (r) {
      var gy = r.faz == null ? 0 : (r.faz + 1) / FAZ_SAYI * 100, hy = r.teslim_sayisi / TESLIM.length * 100;
      return { g: gy / YUZDE_BOLEN, h: hy / YUZDE_BOLEN };
    },
    sayi: function (x) { return (Math.round(x * 10) / 10).toFixed(1).replace('.', I.dil === 'en' ? '.' : ','); },
    ad: function (h) { return { A: t('alan.a'), B: t('alan.b'), C: t('alan.c'), D: t('alan.d'), E: t('alan.e'), F: t('alan.f'), G: t('alan.g'), H: t('alan.h') }[h]; },
    ipucu: function (h) { return Alan.ad(h) + '|' + { A: t('alan.a-ne'), B: t('alan.b-ne'), C: t('alan.c-ne'), D: t('alan.d-ne'), E: t('alan.e-ne'), F: t('alan.f-ne'), G: t('alan.g-ne'), H: t('alan.h-ne') }[h]; },
    teslimAd: function (a) {
      return { simulasyon: t('teslim.simulasyon'), yedek: t('teslim.yedek'), showreel: t('teslim.showreel'), pitch: t('teslim.pitch'), sunum: t('teslim.sunum'),
        veri: t('teslim.veri'), kurallar: t('teslim.kurallar'), konsept: t('teslim.konsept'), rapor: t('teslim.rapor') }[a] || a;
    },
    // Kriterin "i" balonu: varsa tam adı, sorusu ve hususları
    kriterBilgi: function (x) { return S.bilgi((x.uzun ? [I.sec(x.uzun)] : []).concat(I.sec(x.soru), I.sec(x.husus)).join('|'), I.sec(x.ad)); },
    // Puan başlığı: EARTH BASE AI agent puanının solunda EARTH BASE'in kare logosu durur (hackathon simgesi değil)
    aiLogo: function () { return '<img class="ai-logo" src="assets/img/kurum-earthbase.webp" alt="" width="30" height="30">'; },
    baslik: function (ne) { return (ne === 'ai' ? Alan.aiLogo() : '') + S.esc(ne === 'juri' ? t('alan.juri-puani') : ne === 'ai' ? t('alan.ai-puani') : t('alan.hepsi')); },
    cip: function (h) {
      return '<button type="button" class="alan-cip kat-' + h + '" aria-expanded="false" data-bilgi="' + S.esc(Alan.ipucu(h)) + '" aria-label="' + S.esc(h + ': ' + Alan.ad(h)) + '">' + h + '</button>';
    },
    cipler: function (l) { return '<span class="alan-cipler">' + l.map(Alan.cip).join('') + '</span>'; },
    rozet: function (h) { return '<span class="alan-cip kat-' + h + '">' + h + '</span>'; }   // düğme içinde kullanılan, balonsuz hâli
  };
  function ciz() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-lejant]'), function (el) {
      el.innerHTML = '<ul class="lejant" aria-label="' + S.esc(t('alan.lejant')) + '">' + Alan.HARF.map(function (h) { return '<li>' + Alan.cip(h) + '<span>' + S.esc(Alan.ad(h)) + '</span></li>'; }).join('') + '</ul>';
    });
  }
  Alan.lejant = ciz;   // sonradan çizilen sayfalar (kolokyum.js) yeniden çağırır
  I.hazir.then(ciz);
  document.addEventListener('dil-degisti', ciz);
})();
