/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Yol haritası: data/phases.json → rota, pop-up, ilerleme.
   Girişsiz ya da jüri: ilerleme bu tarayıcıda (localStorage: yuzey-ilerleme-v1).
   Takım hesabı: ilerleme takım kaydında (faz_bitis). "Fazı bitirdim" diyen kişi listeden adını seçer; zaman sunucuda damgalanır
   ya da "daha önce bitirdik" ile elle girilir. En yüksek biten faz Teslim'deki takım fazına kendiliğinden yazılır (veritabanı). */
(function () {
  'use strict';
  var Y = window.Yuzey;
  var I = window.I18N;
  function t(k, yedek) { return I && I.sozluk && Object.prototype.hasOwnProperty.call(I.sozluk, k) ? I.t(k) : yedek; }
  var ANAHTAR = 'yuzey-ilerleme-v1';
  var hedef = document.getElementById('yol-icerik');

  var fazlar = [];
  var bitenler = {};          // { id: true }
  var kayitCalisiyor = true;
  var acikFaz = null;
  var sonOdak = null;
  var el = {};
  var A = window.Auth;
  var takimMod = false, db = null, profil = null, kayit = {}, uyeList = [], yerelEski = [], islem = false, fazMesaj = '', elleAcik = false, kilitli = false;
  var KIM_DEPO = 'ayussu-faz-kim';

  var BAYRAK =
    '<svg class="bayrak" viewBox="0 0 28 40" aria-hidden="true" focusable="false">' +
    '<line x1="3" y1="40" x2="3" y2="2" stroke="#F1E8DC" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M4 3h20l-5 6 5 6H4z" fill="#7FB7A4"/></svg>';
  var TIK =
    '<svg class="tik" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' +
    '<path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#7FB7A4" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- durum ---------- */
  function yukle() {
    var v = Y.depo.oku(ANAHTAR);
    bitenler = {};
    if (v && Array.isArray(v.bitenler)) {
      v.bitenler.forEach(function (id) { bitenler[id] = true; });
    }
  }
  function kaydet() {
    var liste = fazlar.filter(function (f) { return bitenler[f.id]; }).map(function (f) { return f.id; });
    kayitCalisiyor = Y.depo.yaz(ANAHTAR, { surum: 1, bitenler: liste });
    el.depoUyari.hidden = kayitCalisiyor;
  }
  function aktifId() {
    for (var i = 0; i < fazlar.length; i++) if (!bitenler[fazlar[i].id]) return fazlar[i].id;
    return null;
  }
  function fazBul(id) {
    for (var i = 0; i < fazlar.length; i++) if (String(fazlar[i].id) === String(id)) return fazlar[i];
    return null;
  }

  /* ---------- rota ---------- */
  function durakHtml(f, i) {
    return '<li class="durak" data-id="' + Y.esc(f.id) + '">' +
      '<button type="button" class="durak-btn" aria-haspopup="dialog">' +
        '<span class="isaret">' + BAYRAK + '<span class="durak-no">' + Y.esc(f.id) + '</span></span>' +
        '<span class="durak-metin">' +
          '<span class="kod">FAZ ' + Y.esc(f.id) + '</span>' +
          '<span class="durak-ad">' + Y.fmt(f.ad) + '</span>' +
          '<span class="durak-kisa">' + Y.fmt(f.kisa) + '</span>' +
          '<span class="durum"></span><span class="durak-zaman"></span>' +
        '</span>' +
      '</button>' +
      (i < fazlar.length - 1 ? '<span class="yol" aria-hidden="true"></span>' : '') +
    '</li>';
  }

  function guncelle() {
    var aktif = aktifId();
    var sayi = 0;
    Array.prototype.forEach.call(el.rota.querySelectorAll('.durak'), function (li) {
      var id = li.getAttribute('data-id');
      var f = fazBul(id);
      var bitti = !!bitenler[f.id];
      if (bitti) sayi++;
      var ak = String(aktif) === id;
      li.classList.toggle('bitti', bitti);
      li.classList.toggle('aktif', ak);
      var durum = bitti ? 'Tamamlandı' : ak ? 'Sıradaki' : 'Bekliyor';
      li.querySelector('.durum').innerHTML = (bitti ? TIK : '') + durum;
      var k = takimMod && kayit[f.id];
      li.querySelector('.durak-zaman').textContent = k ? zamanYaz(k.bitis) + (k.elle ? ' *' : '') : '';
      li.querySelector('.durak-btn').setAttribute('aria-label', 'Faz ' + f.id + ': ' + f.ad + ' — ' + durum + '. Ayrıntıları aç.');
      if (ak) li.querySelector('.durak-btn').setAttribute('aria-current', 'step');
      else li.querySelector('.durak-btn').removeAttribute('aria-current');
    });
    var top = fazlar.length;
    el.ilerlemeMetin.textContent = sayi + '/' + top + ' faz tamamlandı';
    el.ilerlemeDolgu.style.width = (top ? (sayi / top) * 100 : 0) + '%';
    el.ilerleme.setAttribute('aria-valuenow', String(sayi));
    el.ilerleme.setAttribute('aria-valuetext', sayi + '/' + top + ' faz tamamlandı');
    if (acikFaz) modalDugmeGuncelle();
    yerelNotCiz();
    tarihCiz();
  }

  /* ---------- takım kaydı ---------- */
  function zamanYaz(z) {
    return new Date(z).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  // datetime-local değeri İstanbul saatiyle (UTC+3).
  function yerelDeger(z) { return new Date(z).toLocaleString('sv-SE', { timeZone: 'Europe/Istanbul' }).replace(' ', 'T').slice(0, 16); }
  function adEtiket(u) { return u.ad + (u.unvan ? ' (' + u.unvan + ')' : ''); }
  function kimEtiket(ad) { var u = uyeList.filter(function (x) { return x.ad === ad; })[0]; return u ? adEtiket(u) : ad; }
  function kayitAl() {
    return Promise.all([
      db.from('faz_bitis').select('faz,bitis,elle,kim,otomatik').eq('takim_no', profil.takim_no),
      db.from('uyeler').select('ad,unvan').eq('takim_no', profil.takim_no),
      db.rpc('takim_kilit')
    ]).then(function (r) {
      if (r[0].error) throw new Error(r[0].error.message);
      kilitli = !!(r[2].data && r[2].data[0] && r[2].data[0].kilitli);
      kayit = {};
      r[0].data.forEach(function (x) { kayit[x.faz] = x; });
      if (!r[1].error) uyeList = r[1].data.sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
      bitenler = {};
      Object.keys(kayit).forEach(function (id) { bitenler[id] = true; });
      var v = Y.depo.oku(ANAHTAR);
      yerelEski = (v && Array.isArray(v.bitenler) ? v.bitenler : []).filter(function (id) { return !kayit[id]; });
      if (v && !yerelEski.length) Y.depo.sil(ANAHTAR);   // bu tarayıcıdaki işaretlerin hepsi takım kaydında
    });
  }
  function yerelNotCiz() {
    if (!el.yerelNot) return;
    el.yerelNot.hidden = !(takimMod && yerelEski.length);
    if (!el.yerelNot.hidden) {
      el.yerelNot.textContent = t('faz.yerel-not', 'Bu tarayıcıda işaretli ama takım kaydında olmayan fazlar:') + ' ' +
        yerelEski.map(function (id) { return 'Faz ' + id; }).join(', ') + '. ' + t('faz.yerel-not-2', 'Fazın penceresinde "Daha önce bitirdik" ile bitirme zamanını girerek takım kaydına ekle.');
    }
  }
  function takimKur() {
    if (!A || !A.oturumVar()) return;
    A.profil().then(function (p) {
      if (!p || p.rol !== 'takim') return null;
      profil = p;
      return A.istemci().then(function (c) { db = c; return kayitAl(); }).then(function () {
        takimMod = true;
        document.body.classList.add('faz-takim');
        var b = hedef.querySelector('#sifirla');
        if (b) b.closest('.sifirla-kap').hidden = true;
        el.depoUyari.hidden = true;
        var n = hedef.querySelector('#takim-faz-not');
        if (n) { n.hidden = false; n.textContent = t('faz.takim-not', 'İşaretler takımının kaydıdır; en son bitirilen faz Teslim sayfasında da görünür. * elle girilen zaman.'); }
        guncelle();
      });
    }).catch(function (e) { console.warn('[fazlar] ' + e.message); });
  }
  /* Kendiliğinden işaretlenen fazlar: zamanları, sonradan işaretlenen fazın zamanıyla aynı yazıldı.
     Takım isterse gerçek zamanları girer ya da "zamanlar doğru" der; ikisi de isteğe bağlıdır, kutu o zamana kadar görünür. */
  var tarihImza = '', tarihMesaj = '';
  function otoFazlar() {
    return Object.keys(kayit).filter(function (id) { return kayit[id].otomatik; }).sort(function (a, b) { return a - b; });
  }
  function tarihCiz() {
    var k = el.fazTarih;
    if (!k) return;
    var l = takimMod && !kilitli ? otoFazlar() : [];
    k.hidden = !l.length;
    var imza = l.map(function (id) { return id + kayit[id].bitis; }).join('|') + tarihMesaj;
    if (!l.length || imza === tarihImza) return;
    tarihImza = imza;
    var simdi = yerelDeger(Date.now());
    k.innerHTML = '<p id="faz-tarih-b"><strong>' + Y.esc(t('faz.oto-baslik', 'Zamanları güncelleyelim mi?')) + '</strong> ' +
      Y.esc(t('faz.oto-metin', 'Bu fazlar, sonraki bir faz işaretlenince kendiliğinden işaretlendi ve zamanları o fazla aynı yazıldı. Gerçekte ne zaman bitirdiğinizi girmek isteğe bağlıdır.')) + '</p>' +
      '<div class="faz-tarih-liste">' + l.map(function (id) {
        return '<label><span>' + Y.esc(t('faz.faz', 'Faz') + ' ' + id) + '</span><input type="datetime-local" data-faz="' + id + '" min="2026-12-01T00:00" max="' + simdi + '" value="' + yerelDeger(kayit[id].bitis) + '"></label>';
      }).join('') + '</div>' +
      '<div class="faz-tarih-dugmeler"><button type="button" class="dugme dugme-ana dugme-kucuk" id="faz-tarih-kaydet">' + Y.esc(t('faz.oto-kaydet', 'Zamanları kaydet')) + '</button>' +
      '<button type="button" class="dugme dugme-kucuk" id="faz-tarih-dogru">' + Y.esc(t('faz.oto-dogru', 'Zamanlar doğru, böyle kalsın')) + '</button></div>' +
      '<p class="form-mesaj" role="status">' + Y.esc(tarihMesaj) + '</p>';
  }
  function tarihKaydet(dogru) {
    if (islem) return;
    var girdiler = Array.prototype.slice.call(el.fazTarih.querySelectorAll('input[data-faz]'));
    var yeni = {};
    girdiler.forEach(function (g) { if (g.value) yeni[g.getAttribute('data-faz')] = new Date(g.value + ':00+03:00').toISOString(); });
    if (!dogru) {
      if (Object.keys(yeni).length !== girdiler.length) { tarihMesaj = t('faz.m-zaman', 'Bitirme zamanını gir (1 Aralık ile şimdi arası).'); tarihImza = ''; tarihCiz(); return; }
      // Sıra denetimi: bir faz, önceki fazdan önce bitmiş olamaz.
      var z = Object.keys(kayit).sort(function (a, b) { return a - b; }).map(function (id) { return yeni[id] || kayit[id].bitis; });
      for (var i = 1; i < z.length; i++) if (Date.parse(z[i]) < Date.parse(z[i - 1])) {
        tarihMesaj = t('faz.m-sira', 'Zamanlar faz sırasına uymalı: bir faz, önceki fazdan önce bitmiş olamaz.'); tarihImza = ''; tarihCiz(); return;
      }
    }
    islem = true; tarihMesaj = '';
    Promise.all(girdiler.map(function (g) {
      var id = g.getAttribute('data-faz'), r = kayit[id], v = { otomatik: false };
      if (!dogru && yeni[id] !== new Date(yerelDeger(r.bitis) + ':00+03:00').toISOString()) { v.elle = true; v.bitis = yeni[id]; }
      return db.from('faz_bitis').update(v).eq('takim_no', profil.takim_no).eq('faz', Number(id));
    })).then(function (s) {
      s.forEach(function (r) { if (r.error) throw new Error(r.error.message); });
      return kayitAl();
    }).catch(function (e) {
      tarihMesaj = /gecersiz-zaman/.test(e.message) ? t('faz.m-zaman', 'Bitirme zamanını gir (1 Aralık ile şimdi arası).') : t('faz.m-hata', 'Kaydedilemedi. Bağlantını denetleyip yeniden dene.');
      console.warn('[fazlar] ' + e.message);
      return kayitAl().catch(function () {});
    }).then(function () { islem = false; tarihImza = ''; guncelle(); if (acikFaz) kayitCiz(); });
  }
  function kayitCiz() {
    var k = el.fazKayit;
    if (!k) return;
    k.hidden = !takimMod || !acikFaz;
    if (k.hidden) return;
    var r = kayit[acikFaz.id], once = (function () { try { return localStorage.getItem(KIM_DEPO) || ''; } catch (e) { return ''; } })();
    var secili = r ? r.kim : once;
    var secenek = '<option value="">' + Y.esc(t('faz.kim-sec', 'Adını seç')) + '</option>' + uyeList.map(function (u) {
      return '<option value="' + Y.esc(u.ad) + '"' + (u.ad === secili ? ' selected' : '') + '>' + Y.esc(adEtiket(u)) + '</option>';
    }).join('');
    var simdi = yerelDeger(Date.now());
    var h = '<label for="faz-kim">' + Y.esc(t('faz.kim', 'Fazı işaretleyen')) + '</label><select id="faz-kim">' + secenek + '</select>';
    if (r) {
      h = '<p class="faz-bitis"><strong>' + Y.esc(t('faz.bitti', 'Bitirildi')) + ':</strong> ' + Y.esc(zamanYaz(r.bitis)) + ' · ' + Y.esc(kimEtiket(r.kim)) +
        (r.elle ? ' · ' + Y.esc(t('faz.elle', 'zaman elle girildi')) : '') + '</p>' +
        '<details class="faz-duzelt"' + (elleAcik ? ' open' : '') + '><summary>' + Y.esc(t('faz.duzelt', 'Kişiyi ya da zamanı düzelt')) + '</summary>' + h +
        '<label for="faz-zaman">' + Y.esc(t('faz.zaman', 'Bitirme zamanı')) + '</label><input id="faz-zaman" type="datetime-local" min="2026-12-01T00:00" max="' + simdi + '" value="' + yerelDeger(r.bitis) + '">' +
        '<button type="button" class="dugme dugme-kucuk" id="faz-duzelt-kaydet">' + Y.esc(t('faz.kaydet', 'Kaydet')) + '</button></details>';
    } else {
      h += '<label class="faz-elle"><input type="checkbox" id="faz-elle"' + (elleAcik ? ' checked' : '') + '> ' + Y.esc(t('faz.once', 'Daha önce bitirdik: zamanı elle gir')) + '</label>' +
        '<div id="faz-elle-alan"' + (elleAcik ? '' : ' hidden') + '><label for="faz-zaman">' + Y.esc(t('faz.zaman', 'Bitirme zamanı')) + '</label>' +
        '<input id="faz-zaman" type="datetime-local" min="2026-12-01T00:00" max="' + simdi + '"></div>';
    }
    if (kilitli) h = (r ? '<p class="faz-bitis"><strong>' + Y.esc(t('faz.bitti', 'Bitirildi')) + ':</strong> ' + Y.esc(zamanYaz(r.bitis)) + ' · ' + Y.esc(kimEtiket(r.kim)) + '</p>' : '') + (fazMesaj === 'kilit' ? '' : '<p>' + Y.esc(kilitMetin()) + '</p>');
    k.innerHTML = '<div class="form faz-form">' + h + '<p class="form-mesaj' + (/^tamam/.test(fazMesaj) ? ' form-mesaj--tamam' : '') + '" role="status">' + Y.esc(mesajMetin()) + '</p></div>';
  }
  function kilitMetin() { return t('kilit.teslim', 'Kayıtlar kapandı.'); }
  function mesajMetin() {
    return { '': '', tamam: t('faz.m-tamam', 'Takım kaydına işlendi.'),
      'tamam-oto': t('faz.m-tamam-oto', 'Takım kaydına işlendi. Önceki fazlar da işaretlendi; gerçek bitirme zamanlarını sayfanın üstündeki kutudan girebilirsin.'), kim: t('faz.m-kim', 'Önce adını seç.'), zaman: t('faz.m-zaman', 'Bitirme zamanını gir (1 Aralık ile şimdi arası).'),
      hata: t('faz.m-hata', 'Kaydedilemedi. Bağlantını denetleyip yeniden dene.'), kilit: kilitMetin(), silindi: t('faz.m-silindi', 'Faz işareti kaldırıldı.') }[fazMesaj] || '';
  }
  function takimIslem(soz) {
    islem = true; fazMesaj = ''; modalDugmeGuncelle();
    soz.then(function (r) { if (r && r.error) throw new Error(r.error.message); return kayitAl(); })
      .then(function () { fazMesaj = fazMesaj || (otoFazlar().length ? 'tamam-oto' : 'tamam'); elleAcik = false; }, function (e) {
        fazMesaj = /gecersiz-zaman/.test(e.message) ? 'zaman' : /ad-listede-yok/.test(e.message) ? 'kim' : /takim-kilitli/.test(e.message) ? 'kilit' : 'hata';
        if (fazMesaj === 'kilit') kilitli = true;
        console.warn('[fazlar] ' + e.message);
        return kayitAl().catch(function () {});
      })
      .then(function () { islem = false; guncelle(); kayitCiz(); });
  }
  function kimDeger() {
    var s = el.fazKayit.querySelector('#faz-kim'), v = s ? s.value : '';
    if (v) { try { localStorage.setItem(KIM_DEPO, v); } catch (e) { /* yok say */ } }
    return v;
  }
  function zamanDeger() {
    var i = el.fazKayit.querySelector('#faz-zaman');
    return i && i.value ? new Date(i.value + ':00+03:00').toISOString() : '';
  }
  function takimTikla() {
    var id = acikFaz.id, r = kayit[id];
    if (islem) return;
    if (r) {
      if (!window.confirm(t('faz.geri-onay', 'Bu fazın işareti takım kaydından kaldırılsın mı? Diğer fazlar değişmez.'))) return;
      fazMesaj = 'silindi';
      takimIslem(db.from('faz_bitis').delete().eq('takim_no', profil.takim_no).eq('faz', id));
      return;
    }
    var kim = kimDeger(), elle = el.fazKayit.querySelector('#faz-elle'), z = zamanDeger();
    if (!kim) { fazMesaj = 'kim'; kayitCiz(); el.fazKayit.querySelector('#faz-kim').focus(); return; }
    if (elle && elle.checked && !z) { fazMesaj = 'zaman'; kayitCiz(); el.fazKayit.querySelector('#faz-zaman').focus(); return; }
    var v = { faz: Number(id), kim: kim };
    if (elle && elle.checked) { v.elle = true; v.bitis = z; }
    takimIslem(db.from('faz_bitis').insert(v));
  }
  function duzeltKaydet() {
    var r = kayit[acikFaz.id], kim = kimDeger(), z = zamanDeger();
    if (!kim) { fazMesaj = 'kim'; kayitCiz(); return; }
    if (!z) { fazMesaj = 'zaman'; kayitCiz(); return; }
    var v = { kim: kim };
    if (z !== new Date(yerelDeger(r.bitis) + ':00+03:00').toISOString()) { v.elle = true; v.bitis = z; }
    elleAcik = true;
    takimIslem(db.from('faz_bitis').update(v).eq('takim_no', profil.takim_no).eq('faz', acikFaz.id));
  }

  /* ---------- pop-up ---------- */
  var SEKMELER = [
    { id: 'anlatim', ad: 'Anlatım' },
    { id: 'video', ad: 'Video' },
    { id: 'dosyalar', ad: 'Ek dosyalar' }
  ];
  var anlatimNotu = '';
  var serbestKart = '';
  var veriKok = null;

  function liste(ogeler, sinif) {
    return '<ul class="' + sinif + '">' + (ogeler || []).map(function (o) { return '<li>' + Y.fmt(o) + '</li>'; }).join('') + '</ul>';
  }

  // youtu.be/ID ya da youtube.com/watch?v=ID → ID (yalnızca güvenli karakterler).
  function youtubeId(u) {
    var m = /^https:\/\/(?:youtu\.be\/|(?:www\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})(?:[?&#].*)?$/.exec(u || '');
    return m ? m[1] : '';
  }

  // Faz sonu kutusu: yeni sohbet ve yeni Code oturumu adımları.
  function fazSonu(k) {
    if (!k || !(k.adimlar || []).length) return '';
    return '<div class="kutu kutu-not faz-sonu" role="note">' +
      '<h3 class="kucuk-baslik">' + Y.fmt(k.baslik) + '</h3>' +
      (k.not ? '<p class="soluk">' + Y.fmt(k.not) + '</p>' : '') +
      '<ol class="liste">' + k.adimlar.map(function (a) { return '<li>' + Y.fmt(a) + '</li>'; }).join('') + '</ol>' +
      (k.neden ? '<p><strong>Neden?</strong> ' + Y.fmt(k.neden) + '</p>' : '') +
      '</div>';
  }

  // Şema: yalnızca göreli (site içi) SVG görseli.
  function sema(s) {
    if (!s || !Y.guvenliUrl(s.src) || Y.disMi(s.src)) return '';
    return '<figure class="sema">' +
      '<img src="' + Y.esc(s.src) + '" alt="' + Y.esc(s.alt || '') + '" loading="lazy">' +
      (s.baslik ? '<figcaption>' + Y.fmt(s.baslik) + '</figcaption>' : '') + '</figure>';
  }

  // Karar kartı: tek soru, seçenekler, "Önerilen" etiketi.
  function kararKarti(k) {
    return '<div class="karar-kart">' +
      '<p class="karar-etiket">Neyi karara bağlıyorsun?</p>' +
      '<p class="karar-soru">' + Y.fmt(k.soru) + '</p>' +
      '<ul class="karar-secenekler">' + (k.secenekler || []).map(function (o, i) {
        var on = i === k.onerilen;
        return '<li' + (on ? ' class="onerilen"' : '') + '>' + Y.fmt(o) +
          (on ? ' <span class="oneri-etiket">Önerilen</span>' : '') + '</li>';
      }).join('') + '<li class="kendi">Kendi seçeneğini yaz</li></ul>' +
      (k.not ? '<p class="karar-not">' + Y.fmt(k.not) + '</p>' : '') +
      '</div>';
  }

  // Kit güncellemesi: ek kartlar ve notlar, Faz 1–7'de en sonda serbest kart.
  function ekKartlar(f) {
    var k = f.ek_kartlar || [], n = f.ek_notlar || [];
    var serbest = f.id >= 1 && serbestKart
      ? '<div class="karar-kart serbest-kart"><p class="karar-etiket">' + Y.esc(t('yol.serbest', 'Serbest kart')) + '</p><p class="karar-soru">' +
        Y.fmt(serbestKart.replace(/^Serbest kart:\s*/, '')) + '</p></div>'
      : '';
    if (!k.length && !n.length && !serbest) return '';
    return '<h3 class="kucuk-baslik">' + Y.esc(t('yol.ek-kartlar', 'Ek kartlar (kit güncellemesi)')) + '</h3>' +
      (k.length ? '<div class="karar-kartlar">' + k.map(kararKarti).join('') + '</div>' : '') +
      (n.length ? liste(n, 'liste') : '') +
      (serbest ? '<div class="karar-kartlar">' + serbest + '</div>' : '');
  }

  // Hazır promptlar: grup başına açılır kutu, her prompt ayrı kutucuk + kopyala düğmesi.
  function promptlar(p) {
    if (!p || !(p.gruplar || []).length) return '';
    return '<h3 class="kucuk-baslik">Hazır promptlar</h3>' + p.gruplar.map(function (g) {
      return '<details class="prompt-grup"><summary>' + Y.esc(g.baslik) + ' (' + (g.ogeler || []).length + ')</summary>' +
        (p.aciklama ? '<p class="karar-not">' + Y.fmt(p.aciklama) + '</p>' : '') +
        (g.ogeler || []).map(function (o) {
          return '<div class="prompt-kutu"><div class="prompt-ust"><strong>' + Y.esc(o.ad) + '</strong>' +
            '<button type="button" class="prompt-kopyala">Kopyala</button></div>' +
            '<pre><code>' + Y.esc(o.metin) + '</code></pre></div>';
        }).join('') + '</details>';
    }).join('');
  }

  function kopyala(btn) {
    var metin = btn.closest('.prompt-kutu').querySelector('code').textContent;
    function tamam() { btn.textContent = 'Kopyalandı'; setTimeout(function () { btn.textContent = 'Kopyala'; }, 1500); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(metin).then(tamam, function () { eski(); });
    } else { eski(); }
    function eski() {
      var t = document.createElement('textarea');
      t.value = metin; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); tamam(); } catch (e) { /* sessiz */ }
      document.body.removeChild(t);
    }
  }

  function panelIcerik(f, sekme) {
    if (sekme === 'anlatim') {
      var kartlar = (f.kartlar || []).length
        ? '<h3 class="kucuk-baslik">Ek karar kartları (isteğe bağlı)</h3>' + sema(f.kart_semasi) + '<div class="karar-kartlar">' + f.kartlar.map(kararKarti).join('') + '</div>'
        : '';
      return (f.guncelleme ? '<p class="kutu kutu-uyari guncelleme" role="note">' + Y.fmt(f.guncelleme) + '</p>' : '') +
        (anlatimNotu ? '<p class="kutu kutu-not">' + Y.fmt(anlatimNotu) + '</p>' : '') +
        '<h3 class="kucuk-baslik">Amaç</h3><p>' + Y.fmt(f.amac) + '</p>' +
        (f.kontrol ? '<p class="kutu kutu-not">' + Y.fmt(f.kontrol) + '</p>' : '') +
        '<h3 class="kucuk-baslik">Yapılacaklar</h3>' + liste(f.yapilacaklar, 'liste') +
        kartlar + ekKartlar(f) + (f.semalar || []).map(sema).join('') + promptlar(f.promptlar) +
        '<h3 class="kucuk-baslik">Bitti sayılır</h3>' + liste(f.bitti_sayilir, 'kontrol') +
        fazSonu(f.faz_sonu);
    }
    if (sekme === 'video') {
      // "video" tek bir adres ya da [{ url, baslik }] listesi olabilir.
      var videolar = (Array.isArray(f.video) ? f.video : [f.video])
        .map(function (x) { return typeof x === 'string' ? { url: x } : (x || {}); })
        .filter(function (x) { return Y.guvenliUrl(x.url || ''); });
      return (videolar.length ? videolar.map(videoBlok).join('') : '<p class="bos">Video yakında.</p>') + ekVideolar(f);
    }
    return digerSekme(f, sekme);
  }

  // Ek videolar (kit güncellemesi): adresi boşsa yalnızca başlık ve "henüz eklenmedi" iletisi.
  function ekVideolar(f) {
    var l = f.ek_video || [];
    var dolu = l.filter(function (x) { return x && Y.guvenliUrl(x.url || ''); });
    var bos = l.filter(function (x) { return x && !Y.guvenliUrl(x.url || ''); });
    return '<div class="ek-video"><h3 class="kucuk-baslik">' + Y.esc(t('yol.ek-video', 'Ek videolar')) + '</h3>' +
      dolu.map(videoBlok).join('') +
      bos.map(function (x) { return '<p><strong>' + Y.fmt(x.baslik || '') + '</strong></p>'; }).join('') +
      (dolu.length ? '' : '<p class="bos">' + Y.esc(t('yol.ek-video-yok', 'Bu fazda ek video yok ya da henüz eklenmedi.')) + '</p>') + '</div>';
  }

  function videoBlok(x) {
    var v = Y.guvenliUrl(x.url);
    var yt = youtubeId(v);
    var bas = x.baslik ? '<h3 class="kucuk-baslik">' + Y.fmt(x.baslik) + '</h3>' : '';
    if (yt) {
      return '<div class="video-blok">' + bas +
        '<div class="video-kap"><iframe src="https://www.youtube-nocookie.com/embed/' + yt + '?rel=0"' +
        ' title="' + Y.esc(x.baslik || 'Video') + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"' +
        ' allow="encrypted-media; picture-in-picture; fullscreen"></iframe></div>' +
        '<p class="soluk video-alt">Oynatılmazsa ' + Y.baglanti(v, 'YouTube\'da aç', '') + '.</p></div>';
    }
    if (Y.disMi(v)) {
      return '<div class="video-blok">' + bas + '<p>Bu video dış bir sitede; yeni sekmede açılır.</p>' +
        Y.baglanti(v, 'Videoyu aç', 'dugme dugme-ikincil') + '</div>';
    }
    return '';
  }

  function digerSekme(f, sekme) {
    if (sekme === 'dosyalar') {
      var d = (f.dosyalar || []).filter(function (x) { return x && Y.guvenliUrl(x.url); });
      var b = (f.baglantilar || []).filter(function (x) { return x && Y.guvenliUrl(x.url); });
      var bHtml = b.length ? '<h3 class="kucuk-baslik">Bağlantılar</h3><ul class="indirmeler">' +
        b.map(function (x) {
          return '<li>' + Y.baglanti(x.url, x.ad || x.url, '') +
            (x.not ? ' <span class="kime">' + Y.fmt(x.not) + '</span>' : '') + '</li>';
        }).join('') + '</ul>' : '';
      if (!d.length) return (bHtml ? '' : '<p class="bos">Bu faz için ek dosya yok. Başlangıç kiti Faz 0\'dadır.</p>') + bHtml;
      var anaDosyalar = d.filter(function (x) { return x.ana; });
      var digerleri = d.filter(function (x) { return !x.ana; });
      var h = anaDosyalar.map(function (x) {
        return '<p class="ana-indir">' + Y.baglanti(x.url, x.ad || x.url, 'dugme dugme-ana', x.indir !== false) +
          (x.not ? '<span class="kime">' + Y.fmt(x.not) + '</span>' : '') + '</p>';
      }).join('');
      if (digerleri.length) {
        h += (anaDosyalar.length ? '<p class="soluk">Ya da dosyaları tek tek indir:</p>' : '') +
          '<ul class="indirmeler">' + digerleri.map(function (x) {
            return '<li>' + Y.baglanti(x.url, x.ad || x.url, 'indir', x.indir !== false) +
              (x.not ? ' <span class="kime">' + Y.fmt(x.not) + '</span>' : '') + '</li>';
          }).join('') + '</ul>';
      }
      return h + bHtml;
    }
    return '';
  }

  function modalKur() {
    var d = document.createElement('dialog');
    d.className = 'modal';
    d.lang = 'tr';   // eğitim içeriği yalnızca Türkçe
    d.setAttribute('aria-labelledby', 'modal-baslik');
    d.innerHTML =
      '<div class="modal-ic">' +
        '<div class="modal-bas">' +
          '<div><p class="kod" id="modal-kod"></p><h2 id="modal-baslik"></h2></div>' +
          '<button type="button" class="kapat" aria-label="Kapat">×</button>' +
        '</div>' +
        '<div class="sekmeler" role="tablist" aria-label="Faz bölümleri">' +
          SEKMELER.map(function (s, i) {
            return '<button type="button" role="tab" id="sekme-' + s.id + '" aria-controls="panel" data-sekme="' + s.id + '"' +
              (i === 0 ? ' aria-selected="true"' : ' aria-selected="false" tabindex="-1"') + '>' + s.ad + '</button>';
          }).join('') +
        '</div>' +
        '<div class="panel" id="panel" role="tabpanel" tabindex="0" aria-labelledby="sekme-anlatim"></div>' +
        '<div class="gn-not" id="gn-not" role="note" hidden></div>' +
        '<div class="faz-kayit" id="faz-kayit" hidden></div>' +
        '<div class="modal-alt"><button type="button" class="dugme dugme-ana" id="faz-dugme"></button></div>' +
      '</div>';
    document.body.appendChild(d);
    el.modal = d;
    el.panel = d.querySelector('#panel');
    el.fazDugme = d.querySelector('#faz-dugme');
    el.sekmeler = Array.prototype.slice.call(d.querySelectorAll('[role="tab"]'));
    el.gnNot = d.querySelector('#gn-not');
    el.fazKayit = d.querySelector('#faz-kayit');
    el.fazKayit.addEventListener('change', function (e) {
      if (e.target.id === 'faz-elle') { elleAcik = e.target.checked; el.fazKayit.querySelector('#faz-elle-alan').hidden = !elleAcik; if (elleAcik) el.fazKayit.querySelector('#faz-zaman').focus(); }
      fazMesaj = ''; var m = el.fazKayit.querySelector('[role=status]'); if (m) m.textContent = '';
    });
    el.fazKayit.addEventListener('click', function (e) { if (e.target.id === 'faz-duzelt-kaydet') duzeltKaydet(); });

    d.querySelector('.kapat').addEventListener('click', modalKapat);
    // Dışına (arka plana) tıklayınca kapat.
    d.addEventListener('click', function (e) {
      if (e.target === d) { modalKapat(); return; }
      var k = e.target.closest && e.target.closest('.prompt-kopyala');
      if (k) kopyala(k);
      var v = e.target.closest && e.target.closest('[data-lb]');
      if (v) lbAc(v);
    });
    d.addEventListener('close', modalKapandi);

    el.sekmeler.forEach(function (b, i) {
      b.addEventListener('click', function () { sekmeSec(b.getAttribute('data-sekme')); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % el.sekmeler.length;
        else if (e.key === 'ArrowLeft') n = (i - 1 + el.sekmeler.length) % el.sekmeler.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = el.sekmeler.length - 1;
        if (n !== null) {
          e.preventDefault();
          sekmeSec(el.sekmeler[n].getAttribute('data-sekme'));
          el.sekmeler[n].focus();
        }
      });
    });

    el.fazDugme.addEventListener('click', function () {
      if (!acikFaz) return;
      if (takimMod) { takimTikla(); return; }
      // Faz sırası: işaretlenen fazdan öncekiler de biter. İşareti kaldırmak yalnızca o fazı değiştirir.
      var sira = fazlar.map(function (f) { return f.id; }), k = sira.indexOf(acikFaz.id);
      if (bitenler[acikFaz.id]) delete bitenler[acikFaz.id];
      else sira.forEach(function (id, i) { if (i <= k) bitenler[id] = true; });
      kaydet();
      guncelle();
    });
  }

  function sekmeSec(id) {
    el.sekmeler.forEach(function (b) {
      var sec = b.getAttribute('data-sekme') === id;
      b.setAttribute('aria-selected', sec ? 'true' : 'false');
      b.tabIndex = sec ? 0 : -1;
    });
    el.panel.setAttribute('aria-labelledby', 'sekme-' + id);
    el.panel.innerHTML = panelIcerik(acikFaz, id);
  }

  function modalDugmeGuncelle() {
    var b = !!bitenler[acikFaz.id];
    el.fazDugme.textContent = b ? 'Geri al' : 'Fazı bitirdim';
    el.fazDugme.disabled = takimMod && (islem || kilitli);
    el.fazDugme.classList.toggle('dugme-ana', !b);
    el.fazDugme.classList.toggle('dugme-ikincil', b);
    el.fazDugme.setAttribute('aria-pressed', b ? 'true' : 'false');
  }

  function modalAc(f, tetik) {
    acikFaz = f;
    sonOdak = tetik || document.activeElement;
    el.modal.querySelector('#modal-kod').textContent = 'FAZ ' + f.id + ' / ' + (fazlar.length - 1);
    el.modal.querySelector('#modal-baslik').innerHTML = Y.fmt(f.ad);
    sekmeSec('anlatim');
    gnCiz();
    modalDugmeGuncelle();
    fazMesaj = ''; elleAcik = false;
    kayitCiz();
    if (takimMod) kayitAl().then(function () { guncelle(); if (acikFaz === f) kayitCiz(); }, function () {});
    if (typeof el.modal.showModal === 'function') el.modal.showModal();
    else el.modal.setAttribute('open', '');
    el.sekmeler[0].focus();
  }

  function modalKapat() {
    if (typeof el.modal.close === 'function' && el.modal.open) el.modal.close();
    else { el.modal.removeAttribute('open'); modalKapandi(); }
  }

  function modalKapandi() {
    acikFaz = null;
    el.panel.innerHTML = ''; // video kapanınca çalmaya devam etmesin
    if (sonOdak && typeof sonOdak.focus === 'function') sonOdak.focus();
  }

  /* ---------- video penceresi (lightbox): iframe yalnız açılınca yüklenir ---------- */
  function dilAl() { return (I && I.dil) || 'tr'; }
  function sureYaz(sn) { sn = Math.max(0, Math.floor(sn)); var s = sn % 60; return Math.floor(sn / 60) + ':' + (s < 10 ? '0' : '') + s; }
  function lbKur() {
    var d = document.createElement('dialog');
    d.className = 'modal modal-genis video-lb';
    d.setAttribute('aria-labelledby', 'lb-baslik');
    d.innerHTML = '<div class="modal-ic"><div class="modal-bas"><h2 id="lb-baslik"></h2>' +
      '<button type="button" class="kapat" aria-label="Kapat">×</button></div>' +
      '<div class="lb-govde"><div class="video-kap" id="lb-kap"></div><p class="soluk video-alt" id="lb-yedek"></p></div></div>';
    document.body.appendChild(d);
    el.lb = d;
    d.querySelector('.kapat').addEventListener('click', lbKapat);
    d.addEventListener('click', function (e) { if (e.target === d) lbKapat(); });
    d.addEventListener('close', function () {
      el.lb.querySelector('#lb-kap').innerHTML = ''; // kapanınca video dursun
      if (el.lbOdak && typeof el.lbOdak.focus === 'function') el.lbOdak.focus();
    });
  }
  // Düğme: data-lb="youtube adresi", data-lb-bas="başlık", data-lb-sn="başlangıç saniyesi".
  function lbAc(btn) {
    var url = btn.getAttribute('data-lb'), id = youtubeId(url);
    if (!id) return;
    var sn = parseInt(btn.getAttribute('data-lb-sn') || '0', 10) || 0;
    var bas = btn.getAttribute('data-lb-bas') || 'Video';
    var d = el.lb;
    d.lang = dilAl();
    d.querySelector('.kapat').setAttribute('aria-label', t('yol.lb.kapat', 'Kapat'));
    d.querySelector('#lb-baslik').textContent = bas;
    d.querySelector('#lb-kap').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0&autoplay=1' +
      (sn ? '&start=' + sn : '') + '" title="' + Y.esc(bas) + '" referrerpolicy="strict-origin-when-cross-origin"' +
      ' allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    d.querySelector('#lb-yedek').innerHTML = Y.esc(t('yol.lb.oynamazsa', 'Oynatılmazsa')) + ' ' +
      Y.baglanti('https://youtu.be/' + id + (sn ? '?t=' + sn : ''), t('yol.lb.yt', 'YouTube\'da aç'), '') + '.';
    el.lbOdak = btn;
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    d.querySelector('.kapat').focus();
  }
  function lbKapat() {
    if (typeof el.lb.close === 'function' && el.lb.open) el.lb.close();
    else { el.lb.removeAttribute('open'); el.lb.querySelector('#lb-kap').innerHTML = ''; }
  }
  function lbDugme(url, bas, sn, metin, sinif) {
    return '<button type="button" class="dugme ' + sinif + '" data-lb="' + Y.esc(url) + '" data-lb-bas="' + Y.esc(bas) + '"' +
      (sn ? ' data-lb-sn="' + Y.esc(sn) + '"' : '') + '>' + Y.esc(metin) + '</button>';
  }

  /* ---------- faz altındaki güncelleme notu (yalnız guncelleme_notu olan fazlar) ---------- */
  function gnCiz() {
    var g = acikFaz && acikFaz.guncelleme_notu, url = (veriKok.guncelleme_videosu || {}).url;
    if (!g || !youtubeId(url)) { el.gnNot.hidden = true; el.gnNot.innerHTML = ''; return; }
    var dil = dilAl(), sn = typeof g.saniye === 'number' && g.saniye >= 0 ? Math.floor(g.saniye) : null;
    var acik = g.aciklama ? I.sec(g.aciklama) : '';
    var bas = t('yol.gn.video', 'Güncelleme videosu');
    el.gnNot.lang = dil;
    el.gnNot.innerHTML = '<strong>' + Y.esc(t('yol.gn.baslik', 'Güncelleme notu')) + '</strong> ' + (sn === null
      ? '<span>' + Y.esc(t('yol.gn.yakinda', 'Güncelleme videosundaki bu faz bölümü için zaman damgası yakında.')) + '</span>'
      : '<span>' + Y.esc(acik) + '</span> ' +
        lbDugme(url, bas, sn, t('yol.gn.izle', 'Güncelleme videosunu şu andan izle ({z})').replace('{z}', sureYaz(sn)), 'dugme-kucuk dugme-ikincil'));
    el.gnNot.hidden = false;
  }

  /* ---------- oryantasyon kartı (ilerlemeye girmez) ---------- */
  function ustCiz() {
    var kap = hedef.querySelector('#yol-ust');
    if (!kap || !veriKok) return;
    var ory = veriKok.oryantasyon || {};
    var dil = dilAl(), bas = t('yol.ory.baslik', 'Oryantasyon');
    var baglar = [['gorev.html', t('nav.brief', 'Program')], ['ic.html', t('nav.rehber', 'Yönerge')],
      ['takim-rolleri.html', t('nav.takim-rolleri', 'Takım rolleri')], ['teslim.html', t('yol.ory.teslim', 'Teslim nerede')],
      ['sss.html', t('nav.sss', 'Sık sorulanlar')]];
    kap.innerHTML = '<section class="kart ory-kart" id="oryantasyon" lang="' + dil + '" aria-labelledby="ory-b">' +
      '<div class="ory-ust"><h2 id="ory-b">' + Y.esc(bas) + '</h2>' +
      (youtubeId(ory.video) ? lbDugme(ory.video, bas, 0, t('yol.ory.izle', 'Videoyu izle'), 'dugme-ana dugme-kucuk') : '') + '</div>' +
      '<p class="ory-metin">' + Y.esc(t('yol.ory.metin', 'Siteyi ve süreci tanı. Önce bunu izle.')) + '</p>' +
      '<p class="ory-not">' + Y.esc(t('yol.ory.not', 'Kit Faz 5\'ten sonra güncellendi. Yeni kartlar ilgili fazların altındaki güncelleme notunda.')) + '</p>' +
      '<ul class="ory-baglar">' + baglar.map(function (b) {
        return '<li><a href="' + b[0] + '">' + Y.esc(b[1]) + '</a></li>';
      }).join('') + '</ul></section>';
  }

  /* ---------- kurulum ---------- */
  function ciz(d) {
    fazlar = (d.fazlar || []).slice();
    anlatimNotu = d.anlatim_notu || '';
    serbestKart = d.serbest_kart || '';
    veriKok = d;
    yukle();
    var kap0;
    var h = '<header class="sayfa-bas"><p class="etiket">Yol haritası</p><h1>' + Y.fmt(d.baslik) + '</h1><p class="giris">' + Y.fmt(d.giris) + '</p></header>';
    h += '<div id="yol-ust"></div>';
    h += '<div class="ilerleme-kap">' +
      '<p class="ilerleme-metin" id="ilerleme-metin"></p>' +
      '<div class="ilerleme" id="ilerleme" role="progressbar" aria-labelledby="ilerleme-metin" aria-valuemin="0" aria-valuemax="' + fazlar.length + '" aria-valuenow="0">' +
      '<span class="ilerleme-dolgu"></span></div></div>';
    h += '<p class="soluk-metin" id="takim-faz-not" hidden></p><p class="kutu kutu-uyari" id="yerel-not" hidden></p>' +
      '<div class="kutu kutu-uyari faz-tarih" id="faz-tarih" role="region" aria-labelledby="faz-tarih-b" hidden></div>';
    h += '<p class="kutu kutu-uyari" id="depo-uyari" hidden>Tarayıcın ilerlemeyi kaydetmeye izin vermiyor. İşaretlerin sayfa yenilenince kaybolur.</p>';
    h += '<div class="yuzey"><ol class="rota" aria-label="Sekiz faz">' + fazlar.map(durakHtml).join('') + '</ol></div>';
    h += '<div class="sifirla-kap"><button type="button" class="dugme dugme-sade" id="sifirla">İlerlemeyi sıfırla</button></div>';
    hedef.innerHTML = h;

    el.rota = hedef.querySelector('.rota');
    el.ilerleme = hedef.querySelector('#ilerleme');
    el.ilerlemeMetin = hedef.querySelector('#ilerleme-metin');
    el.ilerlemeDolgu = hedef.querySelector('.ilerleme-dolgu');
    el.depoUyari = hedef.querySelector('#depo-uyari');
    el.yerelNot = hedef.querySelector('#yerel-not');
    el.fazTarih = hedef.querySelector('#faz-tarih');
    el.fazTarih.addEventListener('click', function (e) {
      if (e.target.closest('#faz-tarih-kaydet')) tarihKaydet(false);
      else if (e.target.closest('#faz-tarih-dogru')) tarihKaydet(true);
    });

    // Kaydın çalışıp çalışmadığını baştan dene.
    var test = Y.depo.yaz(ANAHTAR + '-test', 1);
    Y.depo.sil(ANAHTAR + '-test');
    el.depoUyari.hidden = test;

    modalKur();
    lbKur();
    ustCiz();
    kap0 = hedef.querySelector('#yol-ust');
    kap0.addEventListener('click', function (e) {
      var v = e.target.closest && e.target.closest('[data-lb]');
      if (v) lbAc(v);
    });
    document.addEventListener('dil-degisti', function () { ustCiz(); if (acikFaz) gnCiz(); });
    // İlk çizimde bayrak animasyonu oynamasın.
    el.rota.classList.add('hazirlik');
    guncelle();
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { el.rota.classList.remove('hazirlik'); });
    });

    el.rota.addEventListener('click', function (e) {
      var b = e.target.closest('.durak-btn');
      if (!b) return;
      var f = fazBul(b.parentNode.getAttribute('data-id'));
      if (f) modalAc(f, b);
    });

    takimKur();
    document.addEventListener('oturum-degisti', function () { if (A && A.oturumVar() && !takimMod) takimKur(); });

    hedef.querySelector('#sifirla').addEventListener('click', function () {
      if (!window.confirm('Tüm fazların işaretleri kaldırılacak. Emin misin?')) return;
      bitenler = {};
      Y.depo.sil(ANAHTAR);
      guncelle();
    });
  }

  Promise.all([Y.veri('data/phases.json'), Y.site.catch(function () { return null; })])
    .then(function (r) { ciz(r[0]); })
    .catch(function () { Y.hataGoster(hedef); });
})();
