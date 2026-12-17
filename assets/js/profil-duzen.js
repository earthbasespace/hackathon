/* Hesabım: takım hesabı kendi takımının profilini ve üye künyelerini düzenler (takim_profil, uye_profil, "profil-foto" kovası).
   Fotoğraf tarayıcıda en çok 400 px'e küçültülür, JPEG ~150 KB altına sıkıştırılır; 200 KB üstü reddedilir (kova da reddeder).
   K12 üyede ve lise takımında fotoğraf alanı kapalıdır (veritabanı da reddeder: ozel.k12_foto_izinli). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  var kutu = document.getElementById('profil-duzen');
  if (!kutu) return;
  var KOVA = 'profil-foto', KENAR = 400, HEDEF = 150 * 1024, SINIR = 200 * 1024;
  var c = null, no = null, uyeler = [], up = {}, tp = null, lise = false;
  var $ = function (id) { return document.getElementById(id); };

  function mesaj(m, hata) {
    kutu.querySelectorAll('[type=submit]').forEach(function (b) { b.disabled = m === t('profil.kaydediliyor'); }); var p = $('pd-mesaj'); p.textContent = m; p.classList.toggle('hata', !!hata); }
  function k12(u) { return /^K12/.test(u && u.unvan || ''); }
  function rastgele() { var a = new Uint8Array(8); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }

  function kucult(dosya) {
    return new Promise(function (tamam, hata) {
      if (!/^image\//.test(dosya.type)) { hata(new Error('tur')); return; }
      var img = new Image(), url = URL.createObjectURL(dosya);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var o = Math.min(1, KENAR / Math.max(img.naturalWidth, img.naturalHeight));
        var cv = document.createElement('canvas');
        cv.width = Math.round(img.naturalWidth * o); cv.height = Math.round(img.naturalHeight * o);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        (function dene(q) {
          cv.toBlob(function (b) {
            if (!b) { hata(new Error('tur')); return; }
            if (b.size > HEDEF && q > .45) dene(q - .1);
            else if (b.size > SINIR) hata(new Error('buyuk'));
            else tamam(b);
          }, 'image/jpeg', q);
        })(.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); hata(new Error('tur')); };
      img.src = url;
    });
  }
  function onizle(el, yol) {
    el.innerHTML = '';
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.appendChild(img);
    });
  }
  function hataMetni(e) {
    var m = String(e && e.message || e);
    if (m === 'buyuk' || /size|large|413/i.test(m)) return t('profil.hata-buyuk');
    if (m === 'tur') return t('profil.hata-tur');
    if (/foto-k12/.test(m)) return t('profil.foto-kapali');
    if (/faz_lideri_tek|duplicate key/i.test(m)) return t('profil.lider-dolu');
    return t('profil.hata');
  }

  function uyeDoldur() {
    var ad = $('pd-kisi').value, u = uyeler.filter(function (x) { return x.ad === ad; })[0], p = up[ad] || {};
    $('pd-faz').value = p.faz || '';
    $('pd-lider').checked = !!p.faz_lideri;
    liderDurum();
    $('pd-tanitim').value = p.tanitim || '';
    $('pd-ufoto').value = '';
    $('pd-ufoto-alan').hidden = k12(u);
    $('pd-ufoto-kapali').hidden = !k12(u);
    onizle($('pd-ufoto-on'), p.foto);
  }

  function yukle() {
    return Promise.all([
      c.from('takim_profil').select('*').eq('takim_no', no).maybeSingle(),
      c.from('uyeler').select('ad,unvan').eq('takim_no', no),
      c.from('uye_profil').select('*').eq('takim_no', no)
    ]).then(function (r) {
      if (r[0].error || r[1].error || r[2].error) throw (r[0].error || r[1].error || r[2].error);
      tp = r[0].data; uyeler = r[1].data.sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
      up = {}; r[2].data.forEach(function (x) { up[x.ad] = x; });
      lise = uyeler.some(function (u) { return u.unvan === 'K12 · Takım Lideri'; });
      $('pd-ad').value = tp && tp.ad || '';
      $('pd-kunye').value = tp && tp.kunye || '';
      $('pd-aciklama').value = tp && tp.mini_aciklama || '';
      $('pd-tfoto-alan').hidden = lise;
      $('pd-tfoto-kapali').hidden = !lise;
      onizle($('pd-tfoto-on'), tp && tp.foto);
      var sec = $('pd-kisi').value;
      $('pd-kisi').innerHTML = uyeler.map(function (u) { var o = document.createElement('option'); o.value = o.textContent = u.ad; o.textContent += ' (' + u.unvan + ')'; return o.outerHTML; }).join('');
      if (sec) $('pd-kisi').value = sec;
      uyeDoldur();
    });
  }

  function bos(v) { v = v.trim(); return v ? v : null; }

  // Faz lideri yalnızca bir faz seçiliyken işaretlenebilir.
  function liderDurum() {
    var faz = $('pd-faz').value;
    $('pd-lider').disabled = !faz;
    if (!faz) $('pd-lider').checked = false;
  }

  $('pd-takim').addEventListener('submit', function (e) {
    e.preventDefault();
    mesaj(t('profil.kaydediliyor'));
    var dosya = $('pd-tfoto').files[0], yol = tp && tp.foto || null;
    (dosya && !lise ? kucult(dosya).then(function (b) {
      yol = 'takim-' + no + '/takim.jpg';
      return c.storage.from(KOVA).upload(yol, b, { upsert: true, contentType: 'image/jpeg', cacheControl: '60' }).then(function (r) { if (r.error) throw r.error; });
    }) : Promise.resolve()).then(function () {
      var ad = bos($('pd-ad').value);
      return c.from('takim_profil').upsert({ takim_no: no, ad: ad, kunye: bos($('pd-kunye').value), mini_aciklama: bos($('pd-aciklama').value), foto: yol });
    }).then(function (r) {
      if (r.error) throw r.error;
      $('pd-tfoto').value = '';
      return yukle();
    }).then(function () { mesaj(t('profil.kaydedildi')); }).catch(function (e) { mesaj(hataMetni(e), true); });
  });

  $('pd-uye').addEventListener('submit', function (e) {
    e.preventDefault();
    var ad = $('pd-kisi').value, u = uyeler.filter(function (x) { return x.ad === ad; })[0];
    if (!u) return;
    var faz = $('pd-faz').value || null, lider = !!faz && $('pd-lider').checked;
    // Her fazda en çok 1 lider (veritabanı da benzersiz dizinle reddeder).
    var baska = lider && Object.keys(up).filter(function (k) { return k !== ad && up[k].faz === faz && up[k].faz_lideri; })[0];
    if (baska) { mesaj(t('profil.lider-dolu') + ': ' + baska, true); return; }
    mesaj(t('profil.kaydediliyor'));
    var eski = up[ad] && up[ad].foto || null, yol = eski, dosya = $('pd-ufoto').files[0];
    (dosya && !k12(u) ? kucult(dosya).then(function (b) {
      yol = 'takim-' + no + '/uye-' + rastgele() + '.jpg';
      return c.storage.from(KOVA).upload(yol, b, { contentType: 'image/jpeg' }).then(function (r) { if (r.error) throw r.error; });
    }) : Promise.resolve()).then(function () {
      return c.from('uye_profil').upsert({ takim_no: no, ad: ad, faz: faz, faz_lideri: lider, tanitim: bos($('pd-tanitim').value), foto: yol });
    }).then(function (r) {
      if (r.error) { if (yol !== eski) c.storage.from(KOVA).remove([yol]); throw r.error; }
      if (eski && yol !== eski) return c.storage.from(KOVA).remove([eski]);   // tek fotoğraf: eskisi silinir
    }).then(yukle).then(function () { mesaj(t('profil.kaydedildi')); }).catch(function (e) { mesaj(hataMetni(e), true); });
  });
  $('pd-kisi').addEventListener('change', uyeDoldur);
  $('pd-faz').addEventListener('change', liderDurum);

  if (!A.oturumVar()) return;
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'takim' || p.misafir) return;
    c = r[1]; no = p.takim_no;
    kutu.hidden = false;
    return yukle();
  }).catch(function (e) { console.warn('[profil] ' + e.message); });
})();
