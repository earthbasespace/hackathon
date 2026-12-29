/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Ödül töreni teslim. Takım: ödül kabul sunumu (showreel, gameplay, sunum); jüri: ödül takdim sunumu.
   Her alana link, dosya ya da ikisi verilir. Tam yetkili hesaplar altta bütün yüklemeleri görür.
   Yetki, dosya türü ve yer sınırı veritabanındadır (supabase/migrations/20261229220000_odul_toreni.sql). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, esc = S.esc, hedef = document.querySelector('[data-odul]');
  if (!hedef || !A.oturumVar()) return;
  var KOVA = 'odul-toreni', EN_COK = 50 * 1024 * 1024;
  var TUR = { pdf: 'application/pdf', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm' };
  var VIDEO = ['mp4', 'mov', 'webm'], BELGE = ['pdf', 'pptx', 'ppt'];
  var ALAN = { showreel: { ikon: 'film', tur: VIDEO }, gameplay: { ikon: 'oyun', tur: VIDEO }, sunum: { ikon: 'sunum', tur: BELGE.concat(VIDEO) }, takdim: { ikon: 'sunum', tur: BELGE.concat(VIDEO) } };
  var db = null, profil = null, sahip = '', alanlar = [], satir = [], takimlar = [], juriler = [], mesaj = {}, taslak = {}, mesgul = '';

  function ad(a) { return { showreel: t('teslim.showreel'), gameplay: t('teslim.yedek'), sunum: t('teslim.sunum'), takdim: t('odul.takdim') }[a]; }
  function bul(s, a) { return satir.filter(function (x) { return x.sahip === s && x.alan === a; })[0] || { url: '', dosya: '', dosya_ad: '' }; }
  function tarih(z) { return z ? new Date(z).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }) : ''; }
  function gecerli(u) { if (!/^https:\/\/[^\s<>"]+$/.test(u) || u.length > 2000) return false; try { return new URL(u).protocol === 'https:'; } catch (e) { return false; } }
  function dosyaDugme(s, etiket) { return '<button type="button" class="metin-bag odul-dosya-ac" data-dosya="' + esc(s.dosya) + '" data-ad="' + esc(s.dosya_ad) + '">' + S.ikon('indir') + ' <span>' + esc(etiket || s.dosya_ad) + '</span></button>'; }
  function linkBag(s, etiket) { return '<a class="odul-link" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + S.ikon('web') + ' <span>' + esc(etiket) + '</span><span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a>'; }

  function kart(a) {
    var s = bul(sahip, a), dolu = s.url || s.dosya, bu = mesgul === a, kapali = mesgul ? ' disabled' : '';
    return '<li class="kart alan-kart' + (dolu ? ' dolu' : '') + '"><form data-alan="' + a + '" novalidate><div class="teslim-ust"><span class="ikon-kutu odul-' + a + '">' + S.ikon(ALAN[a].ikon) + '</span><div><h3 class="odul-alan-ad">' + esc(ad(a)) + '</h3>' +
      '<p class="teslim-bicim">' + ALAN[a].tur.map(function (x) { return '<span>' + x.toUpperCase() + '</span>'; }).join('') + '<span>' + esc(t('odul.link')) + '</span></p></div></div><div class="odul-govde">' +
      '<label for="o-' + a + '">' + esc(t('odul.link')) + '</label><div class="alan-satir"><input id="o-' + a + '" type="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://" maxlength="2000" value="' + esc(taslak[a] != null ? taslak[a] : s.url) + '" aria-describedby="om-' + a + '">' +
      '<button type="submit" id="ok-' + a + '" class="dugme dugme-kucuk"' + kapali + '>' + esc(t('teslim.kaydet')) + '<span class="gizli"> ' + esc(ad(a)) + '</span></button></div>' +
      '<p class="odul-dosya-b">' + esc(t('odul.dosya')) + '</p>' +
      '<input type="file" class="gizli" id="of-' + a + '" tabindex="-1" aria-hidden="true" accept="' + ALAN[a].tur.map(function (x) { return '.' + x; }).join(',') + '">' +
      '<button type="button" id="os-' + a + '" class="dugme odul-sec" data-sec="' + a + '"' + kapali + ' aria-describedby="om-' + a + '">' + S.ikon('teslim') + ' ' + esc(bu ? t('odul.yukleniyor') : s.dosya ? t('odul.degistir') : t('odul.sec')) + '<span class="gizli"> ' + esc(ad(a)) + '</span></button>' +
      (s.dosya ? '<p class="odul-dosya">' + dosyaDugme(s) + ' <button type="button" class="metin-bag" data-kaldir="' + a + '"' + kapali + '>' + esc(t('odul.kaldir')) + '<span class="gizli"> ' + esc(s.dosya_ad) + '</span></button></p>' : '') +
      (dolu && s.guncelleme ? '<p class="alan-tarih">' + esc(t('teslim.guncelleme')) + ' ' + esc(tarih(s.guncelleme)) + '</p>' : '') + '<p class="form-mesaj" role="status" id="om-' + a + '"></p>' +
      (a === 'sunum' || a === 'takdim' ? '<p class="odul-icerik">' + S.ikon('bilgi') + ' <span>' + esc(t('odul.icerik')) + '</span></p>' : '') + '</div></form></li>';
  }
  /* Sıralama'daki şemanın aynısı: [Showreel] + [Gameplay] + [Sunum] = Ödül kabul sunumu. Renkler karttaki simgelerle aynıdır. */
  var KABUL = ['showreel', 'gameplay', 'sunum'];
  function simge(a) { return '<span class="alan-cip odul-' + a + '" aria-hidden="true">' + S.ikon(ALAN[a].ikon) + '</span>'; }
  function sema() {
    var arti = '<i class="sir-arti" aria-hidden="true">';
    return '<div class="sir-sema odul-sema" role="img" aria-label="' + esc(KABUL.map(ad).join(' + ') + ' = ' + t('odul.kabul')) + '">' +
      KABUL.map(function (a) { return '<div class="sir-kutu"><p>' + esc(ad(a)) + '</p>' + simge(a) + '</div>'; }).join(arti + '+</i>') + arti + '=</i>' +
      '<div class="sir-kutu odul-toplam"><p>' + esc(t('odul.kabul')) + '</p><span class="sir-grup"><span>(</span>' + KABUL.map(simge).join('<i>+</i>') + '<span>)</span></span></div></div>';
  }
  function yuklemeHtml() {
    var takim = profil.rol === 'takim';
    return '<section class="bolum-blok" aria-labelledby="odul-b"><h2 id="odul-b">' + esc(takim ? t('odul.kabul') : t('odul.takdim')) + '</h2>' +
      (takim ? sema() : '') +
      '<ul class="izgara ' + (takim ? 'izgara-3' : 'odul-tek') + ' alan-liste odul-kartlar">' + alanlar.map(kart).join('') + '</ul><p class="alan-not">' + esc(t('odul.sinir')) + '</p></section>';
  }
  function hucre(s, etiket) { return '<td data-etiket="' + esc(etiket) + '">' + (s.url || s.dosya ? '<span class="odul-hucre">' + (s.url ? linkBag(s, t('odul.link')) : '') + (s.dosya ? dosyaDugme(s, t('odul.dosya')) : '') + '<small>' + esc(tarih(s.guncelleme)) + '</small></span>' : '<span class="durum-isaret durum-isaret--yok" role="img" aria-label="' + esc(t('teslim.yok')) + '" title="' + esc(t('teslim.yok')) + '">−</span>') + '</td>'; }
  function tabloHtml(id, baslik, bas, l, sahibi, ust) {
    return '<section class="bolum-blok" aria-labelledby="' + id + '"><h2 id="' + id + '">' + esc(baslik) + '</h2>' + (ust || '') + '<div class="tablo-kap" tabindex="0" role="region" aria-labelledby="' + id + '"><table class="juri-tablo odul-tablo"><thead><tr><th scope="col">' + esc(bas) + '</th>' + l.map(function (a) { return '<th scope="col">' + esc(ad(a)) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      sahibi.map(function (x) { return '<tr><th scope="row">' + esc(x.ad) + '</th>' + l.map(function (a) { return hucre(bul(x.id, a), ad(a)); }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>';
  }
  function ciz() {
    if (!profil) return;
    var odak = document.activeElement && hedef.contains(document.activeElement) ? document.activeElement.id : '';
    hedef.innerHTML = (alanlar.length ? yuklemeHtml() : '') + (profil.odul ? '' :
      tabloHtml('odul-t', t('odul.takim-tablo'), t('takim.ad'), ['showreel', 'gameplay', 'sunum'], takimlar.map(function (n) { return { id: 'takim-' + n, ad: t('takim.ad') + ' ' + n }; }), sema()) +
      tabloHtml('odul-j', t('odul.juri-tablo'), t('hesap.juri-kisa'), ['takdim'], juriler.map(function (j) { return { id: 'juri-' + j.no, ad: j.ad }; })));
    if (odak && document.getElementById(odak)) document.getElementById(odak).focus({ preventScroll: true });
    setTimeout(function () {   // önce boş bölge, sonra metin: ekran okuyucu duyurur
      Object.keys(mesaj).forEach(function (a) {
        var el = document.getElementById('om-' + a), m = mesaj[a];
        if (!el) return;
        el.className = 'form-mesaj' + (m === 'tamam' ? ' form-mesaj--tamam' : '');
        el.textContent = { tamam: t('teslim.kaydedildi'), https: t('teslim.hata-https'), tur: t('odul.hata-tur') + ' ' + ALAN[a].tur.join(', ').toUpperCase(), boyut: t('odul.hata-boyut'), yer: t('odul.hata-yer'), kayit: t('teslim.hata-kayit') }[m];
      });
    }, 50);
  }
  function kaydet(a, govde) {
    govde.p_alan = a;
    return db.rpc('odul_kaydet', govde).then(function (r) {
      if (r.error || !r.data) throw new Error(r.error ? r.error.message : 'yanıt yok');
      satir = satir.filter(function (x) { return x.sahip !== sahip || x.alan !== a; }).concat(r.data);
      mesaj[a] = 'tamam';
    });
  }
  function calistir(a, soz) {
    soz.catch(function (e) { mesaj[a] = e.message === 'yer' ? 'yer' : 'kayit'; console.warn('[odul] ' + e.message); }).then(function () { mesgul = ''; ciz(); });
  }
  hedef.addEventListener('input', function (e) { if (e.target.type === 'url') taslak[e.target.id.slice(2)] = e.target.value; });
  hedef.addEventListener('submit', function (e) {
    e.preventDefault();
    if (mesgul) return;
    var a = e.target.getAttribute('data-alan'), u = document.getElementById('o-' + a).value.trim();
    mesaj = {}; taslak[a] = u;
    if (u && !gecerli(u)) { mesaj[a] = 'https'; ciz(); return; }
    mesgul = a;
    calistir(a, kaydet(a, { p_url: u }).then(function () { delete taslak[a]; }));
  });
  hedef.addEventListener('change', function (e) {
    var d = e.target.type === 'file' && e.target.files[0];
    if (!d || mesgul) return;
    var a = e.target.id.slice(3), uz = (/\.([a-z0-9]+)$/i.exec(d.name) || ['', ''])[1].toLowerCase();
    mesaj = {};
    if (ALAN[a].tur.indexOf(uz) < 0) { mesaj[a] = 'tur'; ciz(); return; }
    if (d.size > EN_COK) { mesaj[a] = 'boyut'; ciz(); return; }
    var yol = sahip + '/' + a + '/' + crypto.randomUUID() + '.' + uz;
    mesgul = a; ciz();
    calistir(a, db.storage.from(KOVA).upload(yol, d, { contentType: TUR[uz], upsert: false }).then(function (r) {
      if (r.error) throw new Error(/row-level|policy|exceeded|quota/i.test(r.error.message) ? 'yer' : r.error.message);
      return kaydet(a, { p_dosya: yol, p_dosya_ad: d.name.slice(0, 200) });
    }));
  });
  hedef.addEventListener('click', function (e) {
    var b = e.target.closest('[data-sec],[data-kaldir],[data-dosya]');
    if (!b) return;
    if (b.hasAttribute('data-sec')) { document.getElementById('of-' + b.getAttribute('data-sec')).click(); return; }
    if (b.hasAttribute('data-dosya')) {
      db.storage.from(KOVA).createSignedUrl(b.getAttribute('data-dosya'), 3600, { download: b.getAttribute('data-ad') || true }).then(function (r) { if (r.error) throw r.error; location.href = r.data.signedUrl; }).catch(function (x) { console.warn('[odul] ' + x.message); });
      return;
    }
    var a = b.getAttribute('data-kaldir');
    if (mesgul || !window.confirm(t('odul.kaldir-sor'))) return;
    mesaj = {}; mesgul = a;
    calistir(a, kaydet(a, { p_dosya: '' }));
  });
  function veri(r) { if (r.error) throw new Error(r.error.message); return r.data || []; }
  Promise.all([A.profil(), A.istemci(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.misafir) return null;
    db = r[1];
    sahip = p.rol === 'takim' ? 'takim-' + p.takim_no : p.juriNo ? 'juri-' + p.juriNo : '';
    alanlar = p.rol === 'takim' ? ['showreel', 'gameplay', 'sunum'] : p.juriNo ? ['takdim'] : [];
    return Promise.all([db.from('odul_teslim').select('sahip,alan,url,dosya,dosya_ad,guncelleme').then(veri), p.odul ? [] : db.from('takimlar').select('no,tanitim').order('no').then(veri), p.odul ? [] : db.rpc('juri_profil_genel').then(veri)]).then(function (d) {
      satir = d[0]; takimlar = d[1].filter(function (x) { return !x.tanitim; }).map(function (x) { return x.no; }); juriler = d[2];
      profil = p; ciz();
    });
  }).catch(function (e) {
    console.warn('[odul] ' + e.message);
    I.hazir.then(function () { hedef.innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; });
  });
  document.addEventListener('dil-degisti', ciz);
})();
