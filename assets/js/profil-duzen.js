/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Profil: takım hesabı kendi takımının profilini, projesini, ekran görüntülerini ve üye künyelerini düzenler
   (takim_profil, takim_ekran, uye_profil; "profil-foto" ve "takim-ekran" kovaları). Üstte tamamlanma çipleri.
   Görseller kırpma penceresinden geçer (gorsel.js) ve hemen kaydedilir; formlardaki Kaydet yalnızca yazılar içindir.
   K12 üyenin ve lise takımının fotoğrafı isteğe bağlıdır: eklenmese de profil tamamlanır. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, G = window.Gorsel;
  var kutu = document.getElementById('profil-duzen');
  if (!kutu) return;
  var KOVA = 'profil-foto';
  var EKRAN_KOVA = 'takim-ekran', EKRAN_EN_COK = 10, EKRAN_HEDEF = 5;
  var ekranlar = [], oyunUrl = '';
  var c = null, no = null, uyeler = [], up = {}, tp = null, lise = false, kilitli = false;
  var $ = function (id) { return document.getElementById(id); };

  function mesaj(m, hata, uye) {
    kutu.querySelectorAll('[type=submit]').forEach(function (b) { b.disabled = m === t('profil.kaydediliyor'); });
    var p = $(uye ? 'pd-uye-mesaj' : 'pd-mesaj'); p.textContent = m; p.classList.toggle('hata', !!hata);
  }
  /* Yazı uzunluğunda sınır yoktur (takım adı 60, proje adı 300 karakter; giriş kutusunun maxlength değeri). Üye bağlantılarının biçimi denetlenir. */
  var UYE_YAZI = ['tanitim', 'egitim', 'neden_faz', 'ogrenim'], UYE_LINK = ['web', 'linkedin', 'instagram'];
  function link(a) {   // "@ad" ya da "www..." yazılsa da tam adrese çevirir; geçersizse null
    var v = $('pd-' + a).value.trim();
    if (!v) return '';
    if (a === 'instagram' && /^@?[\w.]+$/.test(v) && !/\.com$/i.test(v)) v = 'https://www.instagram.com/' + v.replace('@', '') + '/';
    v = v.replace(/^http:/i, 'https:');
    if (!/^https:/i.test(v)) v = 'https://' + v;
    v = v.replace(/^https:\/\/[^/?#]*/i, function (x) { return x.toLowerCase(); });
    var k = { instagram: /^https:\/\/([a-z]+\.)?instagram\.com\/[^\s<>"]+$/, linkedin: /^https:\/\/([a-z]+\.)?linkedin\.com\/[^\s<>"]+$/, web: /^https:\/\/[^\s<>"]+\.[^\s<>"]+$/ }[a];
    return k.test(v) && v.length <= 500 ? v : null;
  }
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
    S.buyutKoy(el, null);
    el.classList.toggle('dolu', !!yol);
    $('pd-' + ne + '-sil').hidden = !yol;
    $('pd-' + ne + '-sec').textContent = yol ? t('juri-profil.degistir') : t('juri-profil.sec');
    if (!yol) return;
    c.storage.from(KOVA).createSignedUrl(yol, 600).then(function (r) {
      if (r.error || el.sira !== sira) return;
      var img = new Image(); img.alt = ''; img.src = r.data.signedUrl; el.innerHTML = ''; el.appendChild(img); S.buyutKoy(el, g.uye ? $('pd-kisi').value : ne === 'logo' ? t('profil.takim-logo') : t('profil.takim-foto'));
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
      onizle(ne); durumCiz();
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
    if (/takim-kilitli/.test(m)) { kilitCiz(true); return t('kilit.teslim'); }
    if (/ekran-sinir/.test(m)) return t('profil.ekran-dolu');
    if (/faz_lideri_tek|duplicate key/i.test(m)) return t('profil.lider-dolu');
    return t('profil.hata');
  }

  function uyeDoldur() {
    var ad = $('pd-kisi').value, u = uyeler.filter(function (x) { return x.ad === ad; })[0], p = up[ad] || {};
    $('pd-faz').value = p.faz || '';
    $('pd-lider').checked = !!p.faz_lideri;
    liderDurum();
    UYE_YAZI.concat(UYE_LINK).forEach(function (a) { $('pd-' + a).value = p[a] || ''; $('pd-' + a).removeAttribute('aria-invalid'); });
    $('pd-ufoto-kapali').hidden = !k12(u);
    onizle('ufoto');
  }

  function yukle() {
    return Promise.all([
      c.from('takim_profil').select('*').eq('takim_no', no).maybeSingle(),
      c.from('uyeler').select('ad,unvan').eq('takim_no', no),
      c.from('uye_profil').select('*').eq('takim_no', no),
      c.from('takim_ekran').select('id,yol,aciklama,sira').eq('takim_no', no).order('sira').order('zaman'),
      c.from('teslim_baglanti').select('url').eq('takim_no', no).eq('alan', 'simulasyon').maybeSingle()
    ]).then(function (r) {
      r.forEach(function (x) { if (x.error) throw x.error; });
      ekranlar = r[3].data; oyunUrl = r[4].data && r[4].data.url || '';
      tp = r[0].data; uyeler = r[1].data.sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
      up = {}; r[2].data.forEach(function (x) { up[x.ad] = x; });
      lise = uyeler.some(function (u) { return u.unvan === 'K12 · Takım Lideri'; });
      $('pd-ad').value = tp && tp.ad || '';
      $('pd-aciklama').value = tp && tp.mini_aciklama || '';
      $('pd-proje').value = tp && tp.proje_adi || '';
      $('pd-ozet').value = tp && (tp.proje_ozet || tp.kunye) || '';   // eski künye metni özet kutusunda hazır gelir; kunye sütunu değişmez
      $('pd-araclar').value = tp && tp.araclar || '';
      $('pd-acik').checked = !!(tp && tp.oyun_acik);
      oyunCiz(); ekranCiz();
      $('pd-tfoto-kapali').hidden = !lise;
      onizle('tfoto'); onizle('logo');
      var sec = $('pd-kisi').value;
      $('pd-kisi').innerHTML = uyeler.map(function (u) { var o = document.createElement('option'); o.value = o.textContent = u.ad; o.textContent += ' (' + u.unvan + ')'; return o.outerHTML; }).join('');
      if (sec) $('pd-kisi').value = sec;
      uyeDoldur(); durumCiz();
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
    var d = { takim_no: no, ad: bos($('pd-ad').value), mini_aciklama: bos($('pd-aciklama').value), proje_adi: bos($('pd-proje').value), proje_ozet: bos($('pd-ozet').value), araclar: bos($('pd-araclar').value), oyun_acik: $('pd-acik').checked };
    c.from('takim_profil').upsert(d).then(function (r) {
      if (r.error) throw r.error;
      tp = Object.assign(tp || {}, d); durumCiz();
      mesaj(t('profil.kaydedildi'));
    }).catch(function (e) { mesaj(hataMetni(e), true); });
  });

  $('pd-uye').addEventListener('submit', function (e) {
    e.preventDefault();
    var ad = $('pd-kisi').value, u = uyeler.filter(function (x) { return x.ad === ad; })[0];
    if (!u) return;
    var faz = $('pd-faz').value || null, lider = !!faz && $('pd-lider').checked;
    // Her fazda en çok 1 lider (veritabanı da benzersiz dizinle reddeder).
    var baska = lider && Object.keys(up).filter(function (k) { return k !== ad && up[k].faz === faz && up[k].faz_lideri; })[0];
    if (baska) { mesaj(t('profil.lider-dolu') + ': ' + baska, true, true); return; }
    var baglar = {}, kotu = UYE_LINK.filter(function (a) { baglar[a] = link(a); $('pd-' + a).removeAttribute('aria-invalid'); return baglar[a] === null; });
    if (kotu.length) {
      kotu.forEach(function (a) { $('pd-' + a).setAttribute('aria-invalid', 'true'); });
      mesaj(t('profil.hata-link') + ' ' + kotu.map(function (a) { return kutu.querySelector('label[for="pd-' + a + '"]').textContent; }).join(', '), true, true);
      $('pd-' + kotu[0]).focus(); return;
    }
    mesaj(t('profil.kaydediliyor'), false, true);
    var d = { takim_no: no, ad: ad, faz: faz, faz_lideri: lider };
    UYE_YAZI.forEach(function (a) { d[a] = bos($('pd-' + a).value); });
    UYE_LINK.forEach(function (a) { d[a] = baglar[a] || null; $('pd-' + a).value = baglar[a]; });
    c.from('uye_profil').upsert(d).then(function (r) {
      if (r.error) throw r.error;
      up[ad] = Object.assign(up[ad] || {}, d); durumCiz();   // öbür formdaki kaydedilmemiş yazılar yerinde kalır
      mesaj(t('profil.kaydedildi'), false, true);
    }).catch(function (e) { mesaj(hataMetni(e), true, true); });
  });

  /* ---------- Oyun bağlantısı: Teslim'deki AI APP alanı burada yalnızca gösterilir ---------- */
  function oyunCiz() {
    $('pd-oyun').innerHTML = oyunUrl ? '<a href="' + S.esc(S.guvenliUrl(oyunUrl)) + '" target="_blank" rel="noopener noreferrer">' + S.esc(oyunUrl) + '</a>'
      : '<a href="teslim.html">' + S.esc(t('profil.oyun-yok')) + '</a>';
  }

  /* ---------- Ekran görüntüleri ---------- */
  var ekEkle = $('pd-ekran-ekle'), ekDosya = $('pd-ekran-dosya'), ekDegis = $('pd-ekran-degis'), degisen = null, ekImza = {};
  function ekMesaj(m, hata) { var p = $('pd-ekran-mesaj'); p.textContent = m || ''; p.className = 'form-mesaj' + (hata ? '' : ' form-mesaj--tamam'); }
  function ekranCiz() {
    var l = $('pd-ekranlar');
    $('pd-ekran-sayi').textContent = ekranlar.length + ' / ' + EKRAN_EN_COK;
    ekEkle.disabled = ekranlar.length >= EKRAN_EN_COK;
    l.innerHTML = ekranlar.map(function (x, i) {
      var n = i + 1, ad = ' aria-label="' + n + '. ';
      return '<li data-id="' + S.esc(x.id) + '"><span class="pd-kucuk"><b>' + n + '</b></span><input type="text" maxlength="120" value="' + S.esc(x.aciklama || '') + '" placeholder="' + S.esc(t('profil.ekran-aciklama')) + '"' + ad + S.esc(t('profil.ekran-aciklama')) + '">' +
        '<span class="pd-ekran-dugme"><button type="button" class="dugme dugme-kucuk" data-is="yukari"' + (i ? '' : ' disabled') + ad + S.esc(t('profil.yukari')) + '">↑</button><button type="button" class="dugme dugme-kucuk" data-is="asagi"' + (n < ekranlar.length ? '' : ' disabled') + ad + S.esc(t('profil.asagi')) + '">↓</button>' +
        '<button type="button" class="dugme dugme-kucuk" data-is="degis"' + ad + S.esc(t('juri-profil.degistir')) + '">' + S.esc(t('juri-profil.degistir')) + '</button><button type="button" class="dugme dugme-kucuk dugme-sil" data-is="sil"' + ad + S.esc(t('juri-profil.sil')) + '">' + S.esc(t('juri-profil.sil')) + '</button></span></li>';
    }).join('');
    var eksik = ekranlar.filter(function (x) { return !ekImza[x.yol]; }).map(function (x) { return x.yol; });
    (eksik.length ? c.storage.from(EKRAN_KOVA).createSignedUrls(eksik, 3600) : Promise.resolve({ data: [] })).then(function (r) {
      (r.data || []).forEach(function (x) { if (x.signedUrl) ekImza[x.path] = x.signedUrl; });
      ekranlar.forEach(function (x) {
        var el = l.querySelector('[data-id="' + x.id + '"] .pd-kucuk');
        if (el && ekImza[x.yol] && !el.querySelector('img')) { var img = new Image(); img.alt = ''; img.src = ekImza[x.yol]; el.appendChild(img); }
      });
    });
  }
  function ekranYukle(b) {
    var yol = 'takim-' + no + '/' + G.rastgele() + '.jpg';
    return c.storage.from(EKRAN_KOVA).upload(yol, b, { contentType: 'image/jpeg', cacheControl: '3600' }).then(function (r) { if (r.error) throw r.error; return yol; });
  }
  function dosyaSil(yol) { return c.storage.from(EKRAN_KOVA).remove([yol]).then(function (r) { if (r.error) console.warn('[profil] eski dosya: ' + r.error.message); }); }
  // Tek iş bir anda: düğmeler kapanır, sonuç yazılır, liste yeniden çizilir.
  function ekIs(is, tamam) {
    ekMesaj(t('profil.kaydediliyor'));
    $('pd-ekran').querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    return is().then(function () { ekMesaj(tamam || t('profil.kaydedildi')); }, function (e) { console.warn('[profil] ' + (e.message || e)); ekMesaj(hataMetni(e), true); })
      .then(function () { ekranCiz(); durumCiz(); });
  }
  ekEkle.addEventListener('click', function () { ekDosya.click(); });
  ekDosya.addEventListener('change', function () {
    var l = Array.prototype.slice.call(ekDosya.files), yer = EKRAN_EN_COK - ekranlar.length, fazla = l.length > yer;
    ekDosya.value = '';
    if (!l.length) return;
    ekIs(function () {
      return l.slice(0, yer).reduce(function (soz, d) {
        return soz.then(function () { return G.kucult(d); }).then(ekranYukle).then(function (yol) {
          return c.from('takim_ekran').insert({ takim_no: no, yol: yol }).select('id,yol,aciklama,sira').single().then(function (r) {
            if (r.error) return dosyaSil(yol).then(function () { throw r.error; });
            ekranlar.push(r.data);
          });
        });
      }, Promise.resolve());
    }, fazla ? t('profil.ekran-dolu') : '').then(function () { ekEkle.focus(); });
  });
  ekDegis.addEventListener('change', function () {
    var d = ekDegis.files[0], x = degisen;
    ekDegis.value = '';
    if (!d || !x) return;
    ekIs(function () {
      return G.kucult(d).then(ekranYukle).then(function (yol) {
        return c.from('takim_ekran').update({ yol: yol }).eq('id', x.id).then(function (r) {
          if (r.error) return dosyaSil(yol).then(function () { throw r.error; });
          var eski = x.yol; x.yol = yol;
          return dosyaSil(eski);
        });
      });
    });
  });
  $('pd-ekranlar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-is]');
    if (!b) return;
    var id = b.closest('li').getAttribute('data-id'), is = b.getAttribute('data-is'), i = ekranlar.findIndex(function (x) { return x.id === id; }), x = ekranlar[i];
    if (is === 'degis') { degisen = x; ekDegis.click(); return; }
    if (is === 'sil') {
      if (!window.confirm(t('profil.ekran-sil'))) return;
      ekIs(function () {
        return c.from('takim_ekran').delete().eq('id', id).then(function (r) { if (r.error) throw r.error; ekranlar.splice(i, 1); return dosyaSil(x.yol); });
      }, t('juri-profil.silindi')).then(function () { ekEkle.focus(); });
      return;
    }
    var yeni = ekranlar.slice(), j = is === 'yukari' ? i - 1 : i + 1;
    yeni[i] = yeni[j]; yeni[j] = x;
    ekIs(function () {
      return c.rpc('ekran_sirala', { idler: yeni.map(function (y) { return y.id; }) }).then(function (r) { if (r.error) throw r.error; ekranlar = yeni; });
    }).then(function () {
      var li = $('pd-ekranlar').querySelector('[data-id="' + id + '"]'), h = li.querySelector('[data-is="' + is + '"]');
      (h.disabled ? li.querySelector('[data-is="' + (is === 'yukari' ? 'asagi' : 'yukari') + '"]') : h).focus();
    });
  });
  $('pd-ekranlar').addEventListener('change', function (e) {   // açıklama: kutudan çıkınca kaydedilir
    var id = e.target.closest('li').getAttribute('data-id'), x = ekranlar.filter(function (y) { return y.id === id; })[0], v = bos(e.target.value);
    ekMesaj(t('profil.kaydediliyor'));
    c.from('takim_ekran').update({ aciklama: v }).eq('id', id).then(function (r) { if (r.error) throw r.error; x.aciklama = v; ekMesaj(t('profil.kaydedildi')); })
      .catch(function (h) { ekMesaj(hataMetni(h), true); });
  });

  /* ---------- Tamamlanma: 10 çip. K12 üyenin fotoğrafı ve lise takımının takım fotoğrafı isteğe bağlıdır, sayılmaz. ---------- */
  function durumCiz() {
    var p = tp || {}, fotolu = uyeler.filter(function (u) { return !k12(u); });
    function say(l, a) { return l.filter(function (u) { return (up[u.ad] || {})[a]; }).length; }
    var uf = say(fotolu, 'foto'), ut = say(uyeler, 'tanitim');
    // Direktör ve yönetici bütün fazlardan sorumludur; faz seçimi öğrencilerden beklenir.
    var ogr = uyeler.filter(function (u) { return !/^DR\b|Koordinatör|Takım Lideri|Organizatör/.test(u.unvan || ''); }), fazsiz = ogr.filter(function (u) { return !(up[u.ad] || {}).faz; });
    $('pd-fazsiz').hidden = !fazsiz.length;
    $('pd-fazsiz').textContent = t('profil.fazsiz').replace('{n}', fazsiz.length) + ' ' + fazsiz.map(function (u) { return u.ad; }).join(', ');
    var l = [
      { ad: t('profil.c-uye-foto'), hedef: 'pd-kisi', ok: fotolu.length > 0 && uf === fotolu.length, sayi: (fotolu.length ? uf + '/' + fotolu.length : '') + (fotolu.length && fotolu.length < uyeler.length ? ' · ' : '') + (fotolu.length < uyeler.length ? t('profil.c-k12') : ''), istege: !fotolu.length },
      { ad: t('profil.takim-logo'), hedef: 'pd-logo-sec', ok: !!p.logo },
      { ad: t('profil.takim-foto'), hedef: 'pd-tfoto-sec', ok: !!p.foto, sayi: lise ? t('profil.c-istege') : '', istege: lise },
      { ad: t('profil.ad'), hedef: 'pd-ad', ok: !!p.ad },
      { ad: t('profil.c-bilgi'), hedef: 'pd-aciklama', ok: !!p.mini_aciklama },
      { ad: t('profil.c-uyeler'), hedef: 'pd-kisi', ok: uyeler.length > 0 && ut === uyeler.length, sayi: ut + '/' + uyeler.length },
      { ad: t('profil.c-faz'), hedef: 'pd-kisi', ok: !fazsiz.length, sayi: ogr.length - fazsiz.length + '/' + ogr.length },
      { ad: t('profil.proje-adi'), hedef: 'pd-proje', ok: !!p.proje_adi },
      { ad: t('profil.kunye'), hedef: p.proje_ozet || p.kunye ? 'pd-araclar' : 'pd-ozet', ok: !!((p.proje_ozet || p.kunye) && p.araclar) },
      { ad: t('profil.c-ekran'), hedef: 'pd-ekran-ekle', ok: ekranlar.length >= EKRAN_HEDEF, sayi: ekranlar.length < EKRAN_HEDEF ? ekranlar.length + '/' + EKRAN_HEDEF : String(ekranlar.length) }
    ];
    var say_ = l.filter(function (x) { return !x.istege; }), tamam = say_.filter(function (x) { return x.ok; }).length;
    $('pd-oran').textContent = tamam + ' / ' + say_.length;
    $('pd-cubuk').style.width = tamam / say_.length * 100 + '%';
    $('pd-cipler').innerHTML = l.map(function (x) {
      return '<li><button type="button" class="pd-cip' + (x.ok ? ' tamam' : x.istege ? ' istege' : '') + '" data-hedef="' + x.hedef + '"><i aria-hidden="true">' + (x.ok ? '✓' : '') + '</i>' + S.esc(x.ad) +
        (x.sayi ? ' <small>' + S.esc(x.sayi) + '</small>' : '') + '<span class="gizli">: ' + S.esc(x.ok ? t('profil.c-tamam') : x.istege ? t('profil.c-istege') : t('profil.c-eksik')) + '</span></button></li>';
    }).join('');
  }
  // Kilit kapanınca (ozel.takim_kilit_zamani) form yalnızca okunur; veritabanı da reddeder.
  function kilitCiz(kapali) {
    kilitli = kapali;
    var p = $('pd-kilit');
    p.textContent = kapali ? t('kilit.teslim') : ''; p.hidden = !kapali;
    if (kapali) kutu.querySelectorAll('input, textarea, button, select:not(#pd-kisi)').forEach(function (x) { x.disabled = true; });
  }
  function duzenleAc(id) {
    kutu.open = true;
    var h = id && $(id);
    if (h) { h.scrollIntoView({ block: 'center' }); h.focus({ preventScroll: true }); } else kutu.scrollIntoView();
  }
  $('pd-ac').addEventListener('click', function () { duzenleAc(); });
  $('pd-cipler').addEventListener('click', function (e) { var b = e.target.closest('[data-hedef]'); if (b) duzenleAc(b.getAttribute('data-hedef')); });

  $('pd-kisi').addEventListener('change', function () { gorselMesaj('ufoto'); uyeDoldur(); if (kilitli) kilitCiz(true); });
  $('pd-faz').addEventListener('change', liderDurum);

  document.addEventListener('dil-degisti', function () { if (!c || kutu.hidden) return; oyunCiz(); ekranCiz(); durumCiz(); Object.keys(GORSEL).forEach(function (n) { gorselMesaj(n); onizle(n); }); kilitCiz(kilitli); });

  if (!A.oturumVar()) return;
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'takim' || p.misafir) return;
    c = r[1]; no = p.takim_no;
    // Form ancak kayıt geldikten sonra açılır; boş form kaydı silmesin.
    return Promise.all([yukle(), c.rpc('takim_kilit')]).then(function (k) { kilitCiz(!!(k[1].data && k[1].data[0] && k[1].data[0].kilitli)); kutu.hidden = $('pd-durum').hidden = false; if (location.hash === '#profil-duzen') duzenleAc(); });
  }).catch(function (e) { console.warn('[profil] ' + e.message); });
})();
