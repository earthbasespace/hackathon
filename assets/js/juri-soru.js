/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Jüri soruları (juri-sorulari.html): jüri bir, birkaç ya da bütün takımlara soru sorar; her takım bir cevap verir, sonra düzeltebilir.
   Özel soruyu yalnızca sorulan takım ve jüri, herkese açık soruyu herkes görür. Kimin neyi göreceğine ve yazacağına
   veritabanı karar verir (supabase/migrations/20261226172500_juri_soru.sql). Görseller küçültülüp kapalı kovaya yüklenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, G = window.Gorsel, esc = S.esc;
  var KOVA = 'soru-gorsel', EN_COK = 3, LINK_COK = 5, ADET = 11;
  var c = null, profil = null, sorular = null, imza = '', hata = false, uyeler = {}, fazlar = [], adres = {}, duzenlenen = null, gidiyor = false, mesaj = null;
  var taslak = {}, cevapDurum = {}, acikKapali = {}, juri = false, takim = 0, kilitli = false;   // kilitli: takım dosya ve link ekleyemez, yazılı cevap verir
  function el(id) { return document.getElementById(id); }
  var form = el('jso-form'), kutu = el('jso-takimlar'), hedef = el('jso-hedef'), metin = el('jso-metin'), liste = el('jso-liste'), bize = el('jso-bize-liste');

  function tarih(z) { return new Date(z).toLocaleString(I.yerel(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' }); }
  function takimAd(n) { return t('takim.ad') + ' ' + n; }
  function hepsiMi(l) { for (var i = 1; i <= ADET; i++) if (l.indexOf(i) < 0) return false; return true; }
  function takimlarAd(l) { return hepsiMi(l) ? t('jsoru.butun-takimlar') : l.map(takimAd).join(', '); }
  function hedefAd(h) {
    return /^faz-/.test(h) ? t('jsoru.faz-n').replace('{n}', h.slice(4)) : { takim: t('jsoru.h-takim'), koordinator: t('jsoru.h-koordinator'), lider: t('jsoru.h-lider'), lisans: t('jsoru.h-lisans'), k12: t('jsoru.h-k12') }[h] || '';
  }
  function cevapli(s) { return takim && s.takimlar.indexOf(takim) >= 0 ? benimCevap(s) : s.cevaplar.length >= s.takimlar.length; }
  function benimCevap(s) { return s.cevaplar.filter(function (x) { return x.takim_no === takim; })[0]; }

  /* ---------- Görsel seçici: önizleme, kaldırma, yapıştırma. l: [{yol, url}] kayıtlı ya da [{blob, url}] yeni ---------- */
  function seciciKur(kap, l, alan, degisti) {
    kap.className = 'jso-secici';
    kap.innerHTML = '<ul class="jso-gorseller"></ul><p><button type="button" class="dugme dugme-kucuk">' + S.ikon('kamera') + '<span></span></button><input type="file" accept="image/*" multiple hidden></p><p class="alan-not"></p><p class="form-mesaj" role="status"></p>';
    var ul = kap.firstChild, dg = kap.querySelector('button'), dosya = kap.querySelector('input'), uyari = kap.querySelector('.form-mesaj');
    function ciz() {
      dg.querySelector('span').textContent = t('jsoru.gorsel-ekle');
      kap.querySelector('.alan-not').textContent = t('jsoru.gorsel-not');
      dg.disabled = l.length >= EN_COK;
      ul.hidden = !l.length;
      ul.innerHTML = l.map(function (g, i) {
        return '<li><img alt="' + esc(t('jsoru.gorsel') + ' ' + (i + 1)) + '" src="' + esc(g.url || adres[g.yol] || '') + '"><button type="button" data-kaldir="' + i + '" aria-label="' + esc(t('jsoru.gorsel-kaldir') + ' ' + (i + 1)) + '">×</button></li>';
      }).join('');
    }
    function ekle(ds) {
      uyari.textContent = '';
      Array.prototype.slice.call(ds, 0, EN_COK - l.length).reduce(function (soz, d) {
        return soz.then(function () { return G.kucult(d); }).then(function (b) { if (l.length < EN_COK) l.push({ blob: b, url: URL.createObjectURL(b) }); ciz(); if (degisti) degisti(); });
      }, Promise.resolve()).catch(function () { uyari.textContent = t('jsoru.gorsel-hata'); });
    }
    dg.addEventListener('click', function () { dosya.click(); });
    dosya.addEventListener('change', function () { ekle(dosya.files); dosya.value = ''; });
    ul.addEventListener('click', function (e) { var b = e.target.closest('[data-kaldir]'); if (b) { l.splice(Number(b.getAttribute('data-kaldir')), 1); ciz(); dg.focus(); if (degisti) degisti(); } });
    alan.addEventListener('paste', function (e) {
      var ds = Array.prototype.filter.call((e.clipboardData || {}).files || [], function (d) { return /^image\//.test(d.type); });
      if (ds.length && !dg.disabled) { e.preventDefault(); ekle(ds); }
    });
    ciz();
    return { ciz: ciz };
  }
  /* ---------- Link alanları. l: ['https://…'] (yazılan metin; boşlar gönderilmez) ---------- */
  function linkKur(kap, l, on, degisti) {
    kap.className = 'jso-secici';
    kap.innerHTML = '<ul class="jso-linkler jso-link-yaz"></ul><p><button type="button" class="dugme dugme-kucuk">' + S.ikon('web') + '<span></span></button></p><p class="alan-not"></p>';
    var ul = kap.firstChild, dg = kap.querySelector('button');
    function ciz() {
      dg.querySelector('span').textContent = t('jsoru.link-ekle');
      kap.querySelector('.alan-not').textContent = t('jsoru.link-not');
      dg.disabled = l.length >= LINK_COK;
      ul.hidden = !l.length;
      ul.innerHTML = l.map(function (u, i) {
        var ad = t('jsoru.link') + ' ' + (i + 1);
        return '<li><input type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="https://" id="' + on + '-l-' + i + '" data-link="' + i + '" aria-label="' + esc(ad) + '" value="' + esc(u) + '"><button type="button" data-kaldir="' + i + '" aria-label="' + esc(t('jsoru.link-kaldir') + ' ' + (i + 1)) + '">×</button></li>';
      }).join('');
    }
    dg.addEventListener('click', function () { l.push(''); ciz(); ul.lastChild.firstChild.focus(); });
    ul.addEventListener('input', function (e) { l[Number(e.target.getAttribute('data-link'))] = e.target.value; });
    ul.addEventListener('click', function (e) { var b = e.target.closest('[data-kaldir]'); if (b) { l.splice(Number(b.getAttribute('data-kaldir')), 1); ciz(); dg.focus(); if (degisti) degisti(); } });
    ciz();
    return { ciz: ciz };
  }
  function linkler(l) {   // boşları atar, "www.…" yazılana https:// ekler
    return l.map(function (u) { u = u.trim(); return !u || /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u; }).filter(Boolean);
  }
  function linkGecerli(u) { return /^https:\/\/[^\s<>"\/]+\.[^\s<>"]+$/.test(u) && u.length <= 500; }
  function linkHtml(l) {
    l = (l || []).filter(linkGecerli);
    return l.length ? '<ul class="jso-linkler">' + l.map(function (u) {
      return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + S.ikon('web') + '<span>' + esc(u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')) + '</span><span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a></li>';
    }).join('') + '</ul>' : '';
  }
  function yukle(l, klasor) {   // yeni görselleri yükler, bütün yolları sırayla döner; yeniden denemede yüklenmiş olan bir daha yüklenmez
    return l.reduce(function (soz, g) {
      return soz.then(function (y) {
        if (g.yol) return y.concat(g.yol);
        var yol = klasor + '/' + G.rastgele() + '.jpg';
        return c.storage.from(KOVA).upload(yol, g.blob, { contentType: 'image/jpeg', upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          g.yol = yol; return y.concat(yol);
        });
      });
    }, Promise.resolve([]));
  }
  function gorselHtml(l) {
    return l.length ? '<ul class="jso-gorseller">' + l.map(function (y, i) { return '<li><span data-gorsel="' + esc(y) + '"' + S.buyutOz(t('jsoru.gorsel') + ' ' + (i + 1)) + '>' + (adres[y] ? '<img alt="" src="' + esc(adres[y]) + '">' : '') + '</span></li>'; }).join('') + '</ul>' : '';
  }
  function gorselYukle() {
    var eksik = [];
    document.querySelectorAll('[data-gorsel]').forEach(function (x) { var y = x.getAttribute('data-gorsel'); if (!adres[y] && eksik.indexOf(y) < 0) eksik.push(y); });
    if (!eksik.length) return;
    c.storage.from(KOVA).createSignedUrls(eksik, 21600).then(function (r) {
      (r.data || []).forEach(function (x) { if (x.signedUrl) adres[x.path] = x.signedUrl; });
      document.querySelectorAll('[data-gorsel]').forEach(function (x) { var y = x.getAttribute('data-gorsel'); if (adres[y] && !x.firstChild) x.innerHTML = '<img alt="" src="' + esc(adres[y]) + '">'; });
    });
  }

  /* ---------- Jüri: soru formu ---------- */
  var gorseller = [], linkL = [], secici = null, linkSecici = null;
  function secili() { return Array.prototype.map.call(kutu.querySelectorAll('[data-t]:checked'), function (x) { return Number(x.value); }); }
  function hepsiEsitle() { var h = el('jso-hepsi'), n = secili().length; h.checked = n === ADET; h.indeterminate = n > 0 && n < ADET; }
  function kisiler(n, h) {   // rolün o takımdaki karşılığı
    var l = uyeler[n] || [];
    if (/^faz-/.test(h)) {
      var f = fazlar.filter(function (x) { return x.takim_no === n && x.faz === h.slice(4); }), lider = f.filter(function (x) { return x.faz_lideri; });
      return (lider.length ? lider : f).map(function (x) { return x.ad; });
    }
    var kural = { koordinator: /Koordinatör/, lider: /Takım Lideri/, lisans: /^L\b/, k12: /^K12/ }[h];
    return l.filter(function (u) { return kural.test(u.unvan || ''); }).map(function (u) { return u.ad; });
  }
  function kisiCiz() {
    var l = secili(), h = hedef.value;
    el('jso-kisiler').textContent = h === 'takim' || !l.length || l.length > 3 ? '' : l.map(function (n) { return takimAd(n) + ': ' + (kisiler(n, h).join(', ') || t('jsoru.kisi-yok')); }).join(' · ');
  }
  function formCiz() {
    var on = secili();
    kutu.innerHTML = '<label class="jso-hepsi"><input type="checkbox" id="jso-hepsi"><span>' + esc(t('jsoru.butun-takimlar')) + '</span></label>' +
      Array.apply(null, Array(ADET)).map(function (_, i) { return '<label><input type="checkbox" data-t value="' + (i + 1) + '"' + (on.indexOf(i + 1) >= 0 ? ' checked' : '') + '><span>' + esc(takimAd(i + 1)) + '</span></label>'; }).join('');
    hepsiEsitle(); kisiCiz(); secici.ciz(); linkSecici.ciz();
    var ben = el('jso-soran').options[0]; ben.textContent = profil.gorunenAd || t('jsoru.heyet'); ben.hidden = ben.disabled = !profil.gorunenAd;
    if (!profil.gorunenAd) el('jso-soran').value = 'heyet';
    el('jso-gonder').textContent = duzenlenen ? t('geri.kaydet') : t('jsoru.gonder'); el('jso-gonder').disabled = gidiyor;
    el('jso-vazgec').hidden = !duzenlenen;
    mesajCiz();
  }
  function mesajCiz() {
    var m = el('jso-mesaj');
    m.className = 'form-mesaj' + (mesaj === 'tamam' || mesaj === 'kaydedildi' ? ' form-mesaj--tamam' : '');
    m.textContent = !mesaj ? '' : mesaj === 'tamam' ? t('jsoru.gonderildi') : mesaj === 'kaydedildi' ? t('geri.kaydedildi') : mesaj === 'takim' ? t('jsoru.eksik-takim') : mesaj === 'soru' ? t('jsoru.eksik-soru') : mesaj === 'link' ? t('jsoru.link-hata') :
      mesaj === 'cevaplandi' ? t('jsoru.cevaplandi-hata') : mesaj === 'sinir' ? t('geri.sinir') : t('geri.hata');
  }
  function doldur(s) {   // s yoksa form boşalır; takım seçimi, kime ve görünürlük bir sonraki soru için kalır
    duzenlenen = s ? s.id : null;
    metin.value = s ? s.soru : '';
    gorseller.length = 0; linkL.length = 0;
    if (s) {
      (s.baglanti || []).forEach(function (u) { linkL.push(u); });
      s.gorsel.forEach(function (y) { gorseller.push({ yol: y }); });
      kutu.querySelectorAll('[data-t]').forEach(function (x) { x.checked = s.takimlar.indexOf(Number(x.value)) >= 0; });
      hedef.value = s.hedef; el('jso-soran').value = s.soran && profil.gorunenAd ? 'ben' : 'heyet';
      form.querySelector('[name="jso-acik"][value="' + (s.acik ? 1 : 0) + '"]').checked = true;
    }
    formCiz();
  }
  function formKur() {
    el('jso-sor').hidden = false;
    secici = seciciKur(el('jso-gorsel'), gorseller, metin);
    linkSecici = linkKur(el('jso-link'), linkL, 'jso');
    formCiz();
    var n = Number((/[?&]takim=(\d+)/.exec(location.search) || [])[1]);
    if (n >= 1 && n <= ADET) { kutu.querySelector('[data-t][value="' + n + '"]').checked = true; hepsiEsitle(); }
    form.addEventListener('change', function (e) {
      if (e.target.id === 'jso-hepsi') kutu.querySelectorAll('[data-t]').forEach(function (x) { x.checked = e.target.checked; });
      hepsiEsitle(); kisiCiz();
    });
    form.addEventListener('input', function () { if (mesaj && !gidiyor) { mesaj = null; mesajCiz(); } });
    el('jso-vazgec').addEventListener('click', function () { mesaj = null; doldur(null); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (gidiyor) return;
      var l = secili(), m = metin.value.trim(), id = duzenlenen;
      if (!l.length || !m) { mesaj = l.length ? 'soru' : 'takim'; mesajCiz(); (l.length ? metin : el('jso-hepsi')).focus(); return; }
      var lk = linkler(linkL);
      if (!lk.every(linkGecerli)) { mesaj = 'link'; mesajCiz(); el('jso-link').querySelector('input').focus(); return; }
      gidiyor = true; mesaj = null; formCiz();
      yukle(gorseller, 'juri').then(function (y) {
        return c.rpc('juri_soru_kaydet', { p_id: id, p_takimlar: l, p_hedef: hedef.value, p_heyet: el('jso-soran').value === 'heyet', p_acik: form.querySelector('[name="jso-acik"]:checked').value === '1', p_soru: m, p_gorsel: y, p_baglanti: lk });
      }).then(function (r) {
        if (r.error) throw r.error;
        gidiyor = false; mesaj = id ? 'kaydedildi' : 'tamam'; doldur(null);
        return al();
      }).catch(function (er) {
        console.warn('[juri-soru] ' + er.message);
        gidiyor = false; mesaj = /cevaplandi/.test(er.message) ? 'cevaplandi' : /gunluk-sinir/.test(er.message) ? 'sinir' : 'hata'; formCiz();
      });
    });
  }

  /* ---------- Liste ---------- */
  function ustHtml(s) {
    var tamam = cevapli(s), n = s.takimlar.length;
    return '<div class="jso-ust"><strong>' + esc(takimlarAd(s.takimlar)) + '</strong><span class="cip">' + esc(hedefAd(s.hedef)) + '</span><span class="cip ' + (s.acik ? 'cip--sirada' : 'cip--yakinda') + '">' + esc(s.acik ? t('jsoru.acik') : t('jsoru.ozel')) + '</span>' +
      '<span class="cip ' + (tamam ? 'cip--tamam' : 'cip--hazir') + '">' + esc(tamam ? t('soru.cevaplandi') : t('soru.bekliyor')) + (n > 1 && (juri || (s.acik && !takim)) ? ' ' + s.cevaplar.length + '/' + n : '') + '</span></div>' +
      '<p class="soluk-metin jso-kim">' + esc(t('jsoru.soran')) + ': <b>' + esc(s.soran || t('jsoru.heyet')) + '</b> · ' + esc(tarih(s.zaman)) + (s.duzenlendi ? ' · ' + esc(t('geri.duzenlendi')) : '') + '</p>' +
      '<p class="gb-metin jso-soru">' + esc(s.soru) + '</p>' + linkHtml(s.baglanti) + gorselHtml(s.gorsel);
  }
  function unvan(n, ad) { var u = (uyeler[n] || []).filter(function (x) { return x.ad === ad; })[0]; return u && u.unvan ? ' (' + u.unvan + ')' : ''; }
  function cevapHtml(s, x, tek) {
    var id = s.id + '-' + x.takim_no, acik = acikKapali[id] != null ? acikKapali[id] : s.cevaplar.length <= 3;
    var ic = '<p class="gb-metin">' + esc(x.cevap) + '</p>' + linkHtml(x.baglanti) + gorselHtml(x.gorsel) + '<p class="soluk-metin jso-kim">' + (x.ad ? esc(t('jsoru.cevaplayan')) + ': ' + esc(x.ad + unvan(x.takim_no, x.ad)) + ' · ' : '') + esc(tarih(x.zaman)) +
      (x.duzenlendi ? ' · ' + esc(t('geri.duzenlendi')) + ' ' + esc(tarih(x.duzenlendi)) : '') + '</p>';
    return tek ? '<div class="jso-cevap">' + ic + '</div>' : '<details class="jso-cevap" data-cevap="' + id + '"' + (acik ? ' open' : '') + '><summary>' + esc(takimAd(x.takim_no)) + '</summary>' + ic + '</details>';
  }
  function kart(s) {
    var bek = s.takimlar.filter(function (n) { return !s.cevaplar.some(function (x) { return x.takim_no === n; }); });
    return '<li class="kart jso-kart" id="soru-' + s.id + '">' + ustHtml(s) + s.cevaplar.map(function (x) { return cevapHtml(s, x); }).join('') +
      (juri && bek.length && s.cevaplar.length ? '<p class="soluk-metin jso-kim">' + esc(t('jsoru.bekleyen')) + ': ' + esc(bek.map(takimAd).join(', ')) + '</p>' : '') +
      (juri && s.benim && !s.cevaplar.length ? '<p class="gb-islem"><button type="button" class="dugme dugme-kucuk" data-duzenle="' + s.id + '">' + esc(t('geri.duzenle')) + '</button><button type="button" class="dugme dugme-kucuk gb-sil" data-sil="' + s.id + '">' + esc(t('geri.sil')) + '</button></p>' : '') + '</li>';
  }
  function bizeKart(s) {   // takımın kendi sorusu: cevap formu ya da cevabı
    var x = benimCevap(s), d = taslak[s.id], i = s.id, m = cevapDurum[i];
    var ust = '<li class="kart jso-kart' + (x ? '' : ' jso-yeni') + '" id="soru-' + i + '">' + ustHtml(s);
    if (x && !d) return ust + cevapHtml(s, x, true) + '<p class="form-mesaj form-mesaj--tamam" role="status">' + (m === 'tamam' ? esc(t('jsoru.cevap-tamam')) : '') + '</p>' +
      (profil.misafir ? '' : '<p class="gb-islem"><button type="button" class="dugme dugme-kucuk" data-cevap-duzenle="' + i + '">' + esc(t('geri.duzenle')) + '</button></p>') + '</li>';
    if (profil.misafir) return ust + '</li>';
    d = d || {};
    return ust + '<form class="form gb-form cv-form" data-id="' + i + '" novalidate><label for="jso-ad-' + i + '">' + esc(t('geri.ad')) + '</label><select id="jso-ad-' + i + '" required><option value="">' + esc(t('geri.ad-sec')) + '</option>' +
      (uyeler[takim] || []).map(function (u) { return '<option value="' + esc(u.ad) + '"' + (u.ad === d.ad ? ' selected' : '') + '>' + esc(u.ad + (u.unvan ? ' (' + u.unvan + ')' : '')) + '</option>'; }).join('') + '</select>' +
      '<label for="jso-c-' + i + '">' + esc(t('jsoru.cevabiniz')) + '</label><textarea id="jso-c-' + i + '" rows="4" maxlength="3000" aria-describedby="jso-n-' + i + '" required>' + esc(d.cevap || '') + '</textarea>' +
      '<p class="alan-not" id="jso-n-' + i + '">' + esc(s.acik ? t('jsoru.cevap-acik') : t('jsoru.cevap-ozel')) + '</p>' + (kilitli ? (x ? linkHtml(x.baglanti) + gorselHtml(x.gorsel) : '') + '<p class="alan-not">' + S.ikon('kilit') + ' ' + esc(t('jsoru.ek-kapali')) + '</p>' : '<div class="jso-ekler"><div data-secici></div><div data-linkler></div></div>') +
      '<p class="form-mesaj" role="status">' + (m === 'eksik' ? esc(t('jsoru.eksik-cevap')) : m === 'link' ? esc(t('jsoru.link-hata')) : m === 'hata' ? esc(t('geri.hata')) : '') + '</p>' +
      '<div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"' + (m === 'gidiyor' ? ' disabled' : '') + '>' + esc(x ? t('geri.kaydet') : t('jsoru.cevapla')) + '</button>' + (x ? '<button type="button" class="dugme" data-cevap-vazgec="' + i + '">' + esc(t('geri.vazgec')) + '</button>' : '') + '</div></form></li>';
  }
  function ciz() {
    if (!profil && A.oturumVar() && !hata) return;
    var durum = el('jso-durum');
    if (hata && !sorular) { durum.hidden = false; durum.textContent = t('giris.hata-ag'); return; }
    if (!sorular) return;
    var a = document.activeElement, odak = a && (liste.contains(a) || bize.contains(a)) ? a.id : '', yer = odak && a.tagName === 'TEXTAREA' ? [a.selectionStart, a.selectionEnd] : null;
    var bizim = sorular.filter(function (s) { return takim && s.takimlar.indexOf(takim) >= 0; });
    if (takim) {
      el('jso-bize').hidden = false;
      bizim.sort(function (x, y) { return !!benimCevap(x) - !!benimCevap(y); });
      bize.innerHTML = bizim.length ? bizim.map(bizeKart).join('') : '<li class="soluk-metin">' + esc(t('jsoru.bize-yok')) + '</li>';
      if (!kilitli) bize.querySelectorAll('form').forEach(function (f) {
        var d = al_taslak(Number(f.getAttribute('data-id')));
        seciciKur(f.querySelector('[data-secici]'), d.gorsel, f.querySelector('textarea'));
        linkKur(f.querySelector('[data-linkler]'), d.link, 'jso-' + f.getAttribute('data-id'));
      });
    }
    var tk = Number(el('jso-suz-takim').value), dr = el('jso-suz-durum').value, bn = el('jso-benim').checked, kalan = sorular.filter(function (s) { return bizim.indexOf(s) < 0 || (s.acik && s.cevaplar.some(function (x) { return x.takim_no !== takim; })); });
    var l = kalan.filter(function (s) { return (!tk || s.takimlar.indexOf(tk) >= 0) && (!dr || (dr === 'cevapli') === !!cevapli(s)) && (!bn || s.benim); });
    el('jso-suz').hidden = !kalan.length;
    durum.hidden = !!l.length; durum.textContent = l.length ? '' : t('jsoru.liste-yok');
    liste.innerHTML = l.map(kart).join('');
    if (takim) liste.querySelectorAll('[id^="soru-"]').forEach(function (x) { if (bize.querySelector('#' + x.id)) x.removeAttribute('id'); });
    if (odak && el(odak)) { el(odak).focus({ preventScroll: true }); if (yer) el(odak).setSelectionRange(yer[0], yer[1]); }
    gorselYukle();
  }
  function al_taslak(id) { return taslak[id] && taslak[id].gorsel ? taslak[id] : bosTaslak(id); }
  var bos = {};   // yazılmaya başlanmamış formlar: taslak sayılmaz
  function bosTaslak(id) { return bos[id] || (bos[id] = { ad: '', cevap: '', gorsel: [], link: [] }); }
  function suzCiz() {
    var s = el('jso-suz-takim'), v = s.value;
    s.innerHTML = '<option value="">' + esc(t('jsoru.butun-takimlar')) + '</option>' + Array.apply(null, Array(ADET)).map(function (_, i) { return '<option value="' + (i + 1) + '">' + esc(takimAd(i + 1)) + '</option>'; }).join('');
    s.value = v;
  }

  bize.addEventListener('input', function (e) {
    var f = e.target.closest('form'), id = f && Number(f.getAttribute('data-id'));
    if (!f || e.target.type === 'file') return;
    var d = al_taslak(id); d.ad = f.querySelector('select').value; d.cevap = f.querySelector('textarea').value; taslak[id] = d;
    if (cevapDurum[id] && cevapDurum[id] !== 'gidiyor') { cevapDurum[id] = null; f.querySelector(':scope > .form-mesaj').textContent = ''; }
  });
  bize.addEventListener('submit', function (e) {
    e.preventDefault();
    var id = Number(e.target.getAttribute('data-id')), d = al_taslak(id);
    if (cevapDurum[id] === 'gidiyor') return;
    taslak[id] = d;
    if (!d.ad || !d.cevap.trim()) { cevapDurum[id] = 'eksik'; ciz(); el((d.ad ? 'jso-c-' : 'jso-ad-') + id).focus(); return; }
    var lk = linkler(d.link);
    if (!lk.every(linkGecerli)) { cevapDurum[id] = 'link'; ciz(); el('jso-' + id + '-l-0').focus(); return; }
    cevapDurum[id] = 'gidiyor'; ciz();
    yukle(d.gorsel, 'takim-' + takim).then(function (y) { return c.rpc('juri_soru_cevapla', { p_id: id, p_ad: d.ad, p_cevap: d.cevap.trim(), p_gorsel: y, p_baglanti: lk }); }).then(function (r) {
      if (r.error) throw r.error;
      cevapDurum[id] = 'tamam'; delete taslak[id]; delete bos[id];
      if (window.JuriSoruRozet) window.JuriSoruRozet();
      return al(true);
    }).catch(function (er) { if (/takim-kilitli/.test(er.message)) kilitli = true; cevapDurum[id] = 'hata'; console.warn('[juri-soru] ' + er.message); ciz(); });
  });
  bize.addEventListener('click', function (e) {
    var b = e.target.closest('button'), id;
    if (!b) return;
    if (b.hasAttribute('data-cevap-duzenle')) {
      id = Number(b.getAttribute('data-cevap-duzenle'));
      var x = benimCevap(sorular.filter(function (s) { return s.id === id; })[0]);
      taslak[id] = { ad: x.ad, cevap: x.cevap, gorsel: x.gorsel.map(function (y) { return { yol: y }; }), link: (x.baglanti || []).slice() }; cevapDurum[id] = null; ciz(); el('jso-c-' + id).focus();
    } else if (b.hasAttribute('data-cevap-vazgec')) { id = Number(b.getAttribute('data-cevap-vazgec')); delete taslak[id]; cevapDurum[id] = null; ciz(); }
  });
  liste.addEventListener('click', function (e) {
    var b = e.target.closest('[data-duzenle],[data-sil]');
    if (!b) return;
    var id = Number(b.getAttribute('data-duzenle') || b.getAttribute('data-sil')), s = sorular.filter(function (x) { return x.id === id; })[0];
    if (b.hasAttribute('data-duzenle')) { mesaj = null; doldur(s); el('jso-sor').scrollIntoView({ block: 'start' }); metin.focus({ preventScroll: true }); return; }
    if (!window.confirm(t('geri.sil-onay'))) return;
    b.disabled = true;
    c.rpc('juri_soru_sil', { p_id: id }).then(function (r) {
      if (r.error) throw r.error;
      if (duzenlenen === id) doldur(null);
    }).catch(function (er) { window.alert(/cevaplandi/.test(er.message) ? t('jsoru.cevaplandi-hata') : t('geri.hata')); console.warn('[juri-soru] ' + er.message); }).then(function () { return al(true); });
  });
  document.addEventListener('toggle', function (e) { var k = e.target.getAttribute && e.target.getAttribute('data-cevap'); if (k) acikKapali[k] = e.target.open; }, true);
  el('jso-suz').addEventListener('change', ciz);

  function al(zorla) {
    return c.rpc('juri_sorulari').then(function (r) {
      if (r.error) throw r.error;
      var yeni = JSON.stringify(r.data);
      hata = false;
      if (yeni === imza && !zorla) return;   // değişiklik yoksa sayfa yeniden çizilmez
      imza = yeni; sorular = r.data; ciz();
    }).catch(function (e) { hata = true; console.warn('[juri-soru] ' + e.message); ciz(); });
  }
  var kaydirildi = false;
  function kaydir() { var h = !kaydirildi && /^#soru-\d+$/.test(location.hash) && el(location.hash.slice(1)); if (h) { kaydirildi = true; h.scrollIntoView({ block: 'center' }); } }
  function basla() {
    Promise.all([A.istemci(), A.oturumVar() ? A.profil() : null, I.hazir]).then(function (r) {
      c = r[0]; profil = r[1] || { misafir: true };
      juri = profil.rol === 'juri' && !profil.misafir; takim = profil.rol === 'takim' ? profil.takim_no : 0;
      suzCiz();
      if (!r[1]) return;
      return Promise.all([c.from('uyeler').select('takim_no,ad,unvan'), juri ? c.from('uye_profil').select('takim_no,ad,faz,faz_lideri') : { data: [] }, takim ? c.rpc('takim_kilit') : { data: [] }]).then(function (u) {
        (u[0].data || []).sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); }).forEach(function (x) { (uyeler[x.takim_no] = uyeler[x.takim_no] || []).push(x); });
        fazlar = u[1].data || [];
        kilitli = !!(u[2].data && u[2].data[0] && u[2].data[0].kilitli);
        el('jso-benim-kap').hidden = !juri;
        if (juri) formKur();
      });
    }).then(function () { return al(); }).then(function () {
      kaydir();
      setInterval(function () { if (!document.hidden) al(); }, 30000);   // yeni soru ve cevaplar kendiliğinden gelir
      document.addEventListener('visibilitychange', function () { if (!document.hidden) al(); });
    }).catch(function (e) { hata = true; console.warn('[juri-soru] ' + e.message); ciz(); });
  }
  document.addEventListener('dil-degisti', function () { if (!c) return; suzCiz(); if (juri && secici) formCiz(); ciz(); });
  document.addEventListener('oturum-degisti', function () { location.reload(); });
  basla();
})();
