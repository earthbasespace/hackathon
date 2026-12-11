/* Geri bildirim: girişli sayfalarda sağ altta düğme ve kısa form. Mesajı yalnızca jüri / organizatör okur (panel.html).
   Kimin yazdığını, zamanı ve günlük sınırı veritabanı belirler (supabase/migrations/*_geri_bildirim.sql). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  var EN_COK = 1000, GUNLUK = 10, DEPO = 'ayussu-geri';   // bu cihazdan günde en çok 10 mesaj
  var dugme = null, pop = null, sonuc = null, gidiyor = false;
  if (document.body.getAttribute('data-sayfa') === 'giris') return;

  function gonderilen() {
    try { return JSON.parse(localStorage.getItem(DEPO) || '[]').filter(function (z) { return Date.now() - z < 864e5; }); } catch (e) { return []; }
  }
  function kaydet() { try { localStorage.setItem(DEPO, JSON.stringify(gonderilen().concat(Date.now()))); } catch (e) { /* yok say */ } }

  function ciz() {
    if (dugme) dugme.textContent = t('geri.dugme');
    if (!pop) return;
    var alan = pop.querySelector('textarea'), m = pop.querySelector('.form-mesaj');
    pop.querySelector('h2').textContent = t('geri.baslik');
    pop.querySelector('.kapat').setAttribute('aria-label', t('genel.kapat'));
    pop.querySelector('label').textContent = t('geri.etiket');
    pop.querySelector('#gb-not').textContent = t('geri.not');
    pop.querySelector('[type=submit]').textContent = t('geri.gonder');
    pop.querySelector('[type=submit]').disabled = gidiyor;
    pop.querySelector('.gb-sayac').textContent = alan.value.length + ' / ' + EN_COK;
    m.className = 'form-mesaj' + (sonuc === 'tamam' ? ' form-mesaj--tamam' : '');
    m.textContent = !sonuc ? '' : sonuc === 'tamam' ? t('geri.tamam') : sonuc === 'bos' ? t('geri.bos-hata') : sonuc === 'sinir' ? t('geri.sinir') : t('geri.hata');
  }

  function kur() {
    pop = document.createElement('dialog');
    pop.className = 'modal metin-modal';
    pop.setAttribute('aria-labelledby', 'gb-baslik');
    pop.innerHTML = '<div class="modal-ic"><div class="modal-bas"><h2 id="gb-baslik"></h2><button type="button" class="kapat">×</button></div>' +
      '<form class="form modal-govde" novalidate><label for="gb-mesaj"></label><textarea id="gb-mesaj" rows="6" maxlength="' + EN_COK + '" aria-describedby="gb-not gb-sonuc"></textarea>' +
      '<p class="alan-not"><span class="gb-sayac"></span> · <span id="gb-not"></span></p><p class="form-mesaj" id="gb-sonuc" role="status"></p>' +
      '<button type="submit" class="dugme dugme-ana"></button></form></div>';
    document.body.appendChild(pop);
    var alan = pop.querySelector('textarea');
    pop.querySelector('.kapat').addEventListener('click', function () { pop.close(); });
    pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });
    pop.addEventListener('close', function () { sonuc = null; if (dugme) dugme.focus(); });
    alan.addEventListener('input', function () { sonuc = null; ciz(); });
    pop.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var mesaj = alan.value.trim();
      if (gidiyor) return;
      if (!mesaj) { sonuc = 'bos'; ciz(); alan.focus(); return; }
      if (gonderilen().length >= GUNLUK) { sonuc = 'sinir'; ciz(); return; }
      gidiyor = true; sonuc = null; ciz();
      A.istemci().then(function (c) { return c.from('geri_bildirim').insert({ mesaj: mesaj.slice(0, EN_COK) }); }).then(function (r) {
        if (r.error) throw new Error(/gunluk-sinir/.test(r.error.message) ? 'sinir' : r.error.message);
        kaydet();
        alan.value = '';
        sonuc = 'tamam';
        document.dispatchEvent(new CustomEvent('geri-bildirim-gitti'));
      }).catch(function (er) { sonuc = er.message === 'sinir' ? 'sinir' : 'hata'; console.warn('[geri-bildirim] ' + er.message); })
        .then(function () { gidiyor = false; ciz(); });
    });
  }

  function durum() {
    if (!A.oturumVar()) { if (dugme) { dugme.remove(); dugme = null; } return; }
    A.profil().then(function (p) {
      if (!p || dugme) return;
      dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'geri-dugme';
      dugme.setAttribute('aria-haspopup', 'dialog');
      dugme.addEventListener('click', function () {
        if (!pop) kur();
        ciz();
        pop.showModal();
        pop.querySelector('textarea').focus();
      });
      document.body.appendChild(dugme);
      ciz();
    }).catch(function () { /* bağlantı yok: düğme çıkmaz */ });
  }

  I.hazir.then(durum);
  document.addEventListener('oturum-degisti', durum);
  document.addEventListener('dil-degisti', ciz);
})();
