/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Profil: şifre değiştirme.
   Takım hesabında: önce kim olduğu seçilir (takım listesinden ya da "Diğer" ile yazılarak), sonra şifre güncellenir ya da
   başlangıç şifresine sıfırlanır. Güncel şifre, kimin ve nasıl değiştirdiği takımdaki herkese gösterilir (sifre_durum;
   satırı yalnızca o takımın hesabı okur). Jüri hesabında eskisi gibi yalnızca yeni şifre. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth;
  if (!A.oturumVar()) return;
  var DIGER = '__diger';
  var p = null, hata = false, sonuc = null, gidiyor = false, uyeler = [], durum = null, durumHata = false;
  var form = document.getElementById('sifre-form'), yeni = document.getElementById('sifre-yeni'), tekrar = document.getElementById('sifre-tekrar');
  var mesaj = document.getElementById('sifre-mesaj');
  var kim = document.getElementById('sifre-kim'), adSec = document.getElementById('sifre-ad'), adYaz = document.getElementById('sifre-adyaz');
  var adYazEt = document.getElementById('sifre-adyaz-et'), adim = document.getElementById('sifre-adim');
  var sifirla = document.getElementById('sifre-sifirla'), sifirlaNot = document.getElementById('sifre-sifirla-not');

  function takimMi() { return !!(p && p.rol === 'takim'); }
  function yaziyla() { return !uyeler.length || adSec.value === DIGER; }
  function ad() { return (yaziyla() ? adYaz.value : adSec.value).trim(); }

  function zamanYaz(z) {
    return new Date(z).toLocaleString(I.yerel(),
      { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }

  function durumCiz() {
    var kutu = document.getElementById('sifre-durum');
    kutu.hidden = !takimMi();
    if (kutu.hidden) return;
    var d = durum || {}, yok = !durumHata && durum !== null && !d.sifre, bos = '—';
    var nasil = { guncelle: t('sifre.nasil-guncelle'), sifirla: t('sifre.nasil-sifirla'), baslangic: t('sifre.nasil-baslangic') };
    // Şifre varsayılan olarak gizli; yalnızca "Göster"e basınca açılır, panel kapanınca yeniden gizlenir.
    var goster = document.getElementById('sd-goster'), acik = goster.getAttribute('aria-pressed') === 'true';
    goster.hidden = !d.sifre;
    goster.textContent = acik ? t('sifre.gizle') : t('sifre.goster');
    document.getElementById('sd-sifre').textContent = durumHata ? t('giris.hata-ag') : durum === null ? t('genel.yukleniyor') : !d.sifre ? bos : acik ? d.sifre : '••••••••';
    document.getElementById('sd-kim').textContent = d.guncelleyen || bos;
    document.getElementById('sd-nasil').textContent = d.sifre ? nasil[d.islem] || bos : bos;
    document.getElementById('sd-zaman').textContent = d.sifre && d.zaman ? zamanYaz(d.zaman) : bos;
    document.getElementById('sd-not').hidden = !yok;
  }

  document.getElementById('sd-goster').addEventListener('click', function () {
    this.setAttribute('aria-pressed', this.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); durumCiz();
  });
  document.getElementById('sifre-durum').addEventListener('toggle', function () {
    if (!this.open) { document.getElementById('sd-goster').setAttribute('aria-pressed', 'false'); durumCiz(); }
  });

  function ciz() {
    document.getElementById('profil-rol').textContent = hata ? t('giris.hata-ag') : !p ? t('genel.yukleniyor')
      : p.misafir ? t('panel.misafir') : p.rol === 'juri' ? p.gorunenAd || t('panel.juri') : t('takim.ad') + ' ' + p.takim_no;
    var baslik = document.getElementById('profil-etiket');
    baslik.textContent = p && p.juriNo ? t('nav.profilim') : t('nav.profil');
    if (p && p.juriNo) { var n = document.getElementById('sifre-not'); n.removeAttribute('data-i18n'); n.textContent = t('sifre.not-juri'); }
    var ozet = document.getElementById('sifre-ozet');
    if (takimMi()) { ozet.removeAttribute('data-i18n'); ozet.textContent = t('sifre.baslik-takim'); }
    /* Takımda isim adımı: seçilmeden şifre alanları açılmaz. */
    kim.hidden = !takimMi();
    if (takimMi()) {
      adSec.hidden = !uyeler.length;
      adSec.options[0].textContent = t('sifre.kim-sec');
      adSec.options[adSec.options.length - 1].textContent = t('sifre.diger');
      adYaz.hidden = adYazEt.hidden = !yaziyla();
      adYazEt.textContent = uyeler.length ? t('sifre.adyaz') : t('sifre.kimsin');
      document.querySelector('label[for=sifre-ad]').hidden = !uyeler.length;
      adim.hidden = ad().length < 2;
    } else adim.hidden = false;
    sifirla.hidden = sifirlaNot.hidden = !takimMi();
    sifirla.textContent = t('sifre.sifirla');
    form.querySelector('[type=submit]').disabled = sifirla.disabled = gidiyor;
    mesaj.textContent = !sonuc ? '' : sonuc === 'tamam' ? t('sifre.tamam') : sonuc === 'sifirlandi' ? t('sifre.sifirlandi') : sonuc === 'kisa' ? t('sifre.kisa')
      : sonuc === 'farkli' ? t('sifre.farkli') : sonuc === 'ayni' ? t('sifre.ayni') : sonuc === 'zayif' ? t('sifre.zayif')
      : sonuc === 'kayit' ? t('sifre.kayit-hata') : t('giris.hata-ag');
    mesaj.className = 'form-mesaj' + (sonuc === 'tamam' || sonuc === 'sifirlandi' ? ' form-mesaj--tamam' : '');
    durumCiz();
  }

  function adlarKur() {
    adSec.innerHTML = '<option value=""></option>' + uyeler.map(function (a) {
      var o = document.createElement('option'); o.textContent = a; return o.outerHTML;
    }).join('') + '<option value="' + DIGER + '"></option>';
  }
  adlarKur();
  adSec.addEventListener('change', function () { sonuc = null; ciz(); if (adSec.value === DIGER) adYaz.focus(); });
  adYaz.addEventListener('input', function () { sonuc = null; ciz(); });

  function durumAl() {
    if (!takimMi()) return Promise.resolve();
    return A.istemci().then(function (c) { return c.from('sifre_durum').select('sifre,guncelleyen,islem,zaman').maybeSingle(); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); durum = r.data || {}; durumHata = false; })
      .catch(function (e) { durumHata = true; console.warn('[sifre] ' + e.message); }).then(ciz);
  }
  function uyelerAl() {
    return A.istemci().then(function (c) { return c.from('uyeler').select('ad').eq('takim_no', p.takim_no); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      uyeler = r.data.map(function (u) { return u.ad; }).sort(function (a, b) { return a.localeCompare(b, 'tr'); });
    }).catch(function (e) { uyeler = []; console.warn('[sifre] ' + e.message); }).then(function () { adlarKur(); ciz(); });
  }

  /* Şifre değişti; takım hesabında kim ve nasıl kaydedilir (bir kez yeniden denenir). */
  function kaydet(sifre, islem) {
    if (!takimMi()) return Promise.resolve();
    function yaz() {
      return A.istemci().then(function (c) { return c.rpc('sifre_kaydet', { p_sifre: sifre, p_ad: ad(), p_islem: islem }); })
        .then(function (r) { if (r.error) throw new Error(r.error.message); });
    }
    return yaz().catch(yaz).catch(function (e) { console.warn('[sifre] ' + e.message); throw new Error('kayit'); });
  }
  function bitti(s) {
    sonuc = s;
    form.reset();
    adlarKur();
    return durumAl();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (gidiyor) return;
    if (takimMi() && ad().length < 2) { (yaziyla() ? adYaz : adSec).focus(); return; }
    sonuc = yeni.value.length < 8 ? 'kisa' : yeni.value !== tekrar.value ? 'farkli' : null;
    ciz();
    if (sonuc) return;
    var s = yeni.value;
    gidiyor = true; ciz();
    A.sifreDegistir(s).then(function () { return kaydet(s, 'guncelle'); }).then(function () { return bitti('tamam'); }, function (er) { sonuc = er.message; })
      .then(function () { gidiyor = false; ciz(); });
  });
  sifirla.addEventListener('click', function () {
    if (gidiyor || !takimMi()) return;
    if (ad().length < 2) { (yaziyla() ? adYaz : adSec).focus(); return; }
    if (!window.confirm(t('sifre.sifirla-onay'))) return;
    gidiyor = true; sonuc = null; ciz();
    A.sifreSifirla().then(function (s) { return kaydet(s, 'sifirla'); }).then(function () { return bitti('sifirlandi'); }, function (er) { sonuc = er.message; })
      .then(function () { gidiyor = false; ciz(); });
  });
  form.addEventListener('input', function (e) { if (e.target === yeni || e.target === tekrar) { sonuc = null; mesaj.textContent = ''; } });

  if (location.hash === '#sifre') document.getElementById('sifre').open = true;
  window.addEventListener('hashchange', function () { if (location.hash === '#sifre') document.getElementById('sifre').open = true; });

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    p = r[0]; ciz();
    if (takimMi()) { uyelerAl(); durumAl(); }
  }).catch(function () { hata = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
