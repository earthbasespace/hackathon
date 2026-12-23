/* Profil: takım hesabı kendi takımının profilini ve üye künyelerini düzenler (takim_profil, uye_profil, "profil-foto" kovası).
   Görseller kırpma penceresinden geçer (gorsel.js) ve hemen kaydedilir; formlardaki Kaydet yalnızca yazılar içindir.
   K12 üyede ve lise takımında fotoğraf alanı kapalıdır (veritabanı da reddeder: ozel.k12_foto_izinli). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, G = window.Gorsel;
  var kutu = document.getElementById('profil-duzen');
  if (!kutu) return;
  var KOVA = 'profil-foto';
  var c = null, no = null, uyeler = [], up = {}, tp = null, lise = false;
  var $ = function (id) { return document.getElementById(id); };

  function mesaj(m, hata) {
    kutu.querySelectorAll('[type=submit]').forEach(function (b) { b.disabled = m === t('profil.kaydediliyor'); }); var p = $('pd-mesaj'); p.textContent = m; p.classList.toggle('hata', !!hata); }
  function k12(u) { return /^K12/.test(u && u.unvan || ''); }
  /* Görsel alanları: takım fotoğrafı, takım logosu, seçili üyenin fotoğrafı. */
  var GORSEL = {
    tfoto: { tur: 'takim', alan: 'foto', yol: function () { return 'takim.jpg'; }, sor: function () { return t('profil.sil-takim-foto'); } },
    logo: { tur: 'logo', alan: 'logo', yol: function () { return 'logo-' + G.rastgele() + '.jpg'; }, sor: function () { return t('profil.sil-logo'); } },
    ufoto: { tur: 'foto', alan: 'foto', uye: true, yol: function () { return 'uye-' + G.rastgele() + '.jpg'; }, sor: function (ad) { return t('profil.sil-uye-foto').replace('{ad}', ad); } }
  };
  function kayit(g, ad) { return (g.uye ? up[ad] : tp) || {}; }
  function onizle(ne) {
    var g = GORSEL[ne], el = $('pd-' + ne + '-on'), yol = kayit(g, $('pd-kisi').value)[g.alan], sira = el.sira = (el.sira || 0) + 1;
    el.innerHTML = '';
    el.classList.toggle('dolu', !!yol);
    $('pd-' + ne + '-sil').hidden = !yol;
    $('pd-' + ne + '-sec').textContent = yol ? t('juri-profil.degistir') : t('juri-profil.sec');
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error || el.sira !== sira) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.innerHTML = ''; el.appendChild(img);
    });
  }
  function gorselMesaj(ne, m, hata) { var p = $('pd-' + ne + '-mesaj'); p.textContent = m || ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }
  // b: yeni görsel, null: sil. ad: üye fotoğrafında pencere açılırken seçili olan üye.
  function gorselKaydet(ne, b, ad) {
    var g = GORSEL[ne], tablo = g.uye ? 'uye_profil' : 'takim_profil', eski = kayit(g, ad)[g.alan], yol = b ? 'takim-' + no + '/' + g.yol() : null, d = { takim_no: no };
    var kilit = [$('pd-' + ne + '-sec'), $('pd-' + ne + '-sil')].concat(g.uye ? [$('pd-kisi')] : []);
    if (g.uye) d.ad = ad;
    d[g.alan] = yol;
    kilit.forEach(function (x) { x.disabled = true; });
    gorselMesaj(ne, t('profil.kaydediliyor'));
    // Takım fotoğrafının yolu sabittir: üstüne yazılır. Ötekiler yeni adla yüklenir, eskisi sonra silinir.
    return (b ? c.storage.from(KOVA).upload(yol, b, { upsert: ne === 'tfoto', contentType: 'image/jpeg', cacheControl: '60' }) : Promise.resolve({})).then(function (r) {
      if (r.error) throw r.error;
      return c.from(tablo).upsert(d);   // yalnızca bu alan değişir, yazılara dokunmaz
    }).then(function (r) {
      if (r.error) { if (yol && yol !== eski) c.storage.from(KOVA).remove([yol]); throw r.error; }
      if (g.uye) { up[ad] = up[ad] || { ad: ad }; up[ad][g.alan] = yol; } else { tp = tp || {}; tp[g.alan] = yol; }
      onizle(ne);
      if (ne === 'logo') A.logoYenile(yol);
      return eski && eski !== yol ? c.storage.from(KOVA).remove([eski]) : {};
    }).then(function (r) {   // "Silindi" ancak dosya da silinince yazar
      if (r.error) { console.warn('[profil] eski dosya: ' + r.error.message); if (!b) throw r.error; }
      gorselMesaj(ne, b ? t('profil.kaydedildi') : t('juri-profil.silindi'));
    }).catch(function (e) { console.warn('[profil] ' + (e.message || e)); gorselMesaj(ne, hataMetni(e), true); })
      .then(function () { kilit.forEach(function (x) { x.disabled = false; }); });
  }
  Object.keys(GORSEL).forEach(function (ne) {
    var giris = $('pd-' + ne), sec = $('pd-' + ne + '-sec');
    sec.addEventListener('click', function () { giris.click(); });
    giris.addEventListener('change', function () {
      var dosya = giris.files[0], ad = $('pd-kisi').value;
      if (!dosya) return;
      gorselMesaj(ne);
      G.kirp(dosya, GORSEL[ne].tur).then(function (b) { return b && gorselKaydet(ne, b, ad); }, function (e) { gorselMesaj(ne, hataMetni(e), true); })
        .then(function () { giris.value = ''; sec.focus(); });
    });
    $('pd-' + ne + '-sil').addEventListener('click', function () {
      var ad = $('pd-kisi').value;
      if (window.confirm(GORSEL[ne].sor(ad))) gorselKaydet(ne, null, ad).then(function () { sec.focus(); });
    });
  });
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
    $('pd-ufoto-alan').hidden = k12(u);
    $('pd-ufoto-kapali').hidden = !k12(u);
    onizle('ufoto');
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
      onizle('tfoto'); onizle('logo');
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
    c.from('takim_profil').upsert({ takim_no: no, ad: bos($('pd-ad').value), kunye: bos($('pd-kunye').value), mini_aciklama: bos($('pd-aciklama').value) }).then(function (r) {
      if (r.error) throw r.error;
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
    c.from('uye_profil').upsert({ takim_no: no, ad: ad, faz: faz, faz_lideri: lider, tanitim: bos($('pd-tanitim').value) }).then(function (r) {
      if (r.error) throw r.error;
    }).then(yukle).then(function () { mesaj(t('profil.kaydedildi')); }).catch(function (e) { mesaj(hataMetni(e), true); });
  });
  $('pd-kisi').addEventListener('change', function () { gorselMesaj('ufoto'); uyeDoldur(); });
  $('pd-faz').addEventListener('change', liderDurum);

  document.addEventListener('dil-degisti', function () { if (c && !kutu.hidden) Object.keys(GORSEL).forEach(function (n) { gorselMesaj(n); onizle(n); }); });

  if (!A.oturumVar()) return;
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'takim' || p.misafir) return;
    c = r[1]; no = p.takim_no;
    // Form ancak kayıt geldikten sonra açılır; boş form kaydı silmesin.
    return yukle().then(function () { kutu.hidden = false; });
  }).catch(function (e) { console.warn('[profil] ' + e.message); });
})();
