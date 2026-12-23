/* Puanlama (puanlama.html): kişisel jüri hesabı, atandığı A–E kategorilerinde her kritere 1–5 puan verir (data/kriterler.json).
   Yetki ve gizlilik veritabanındadır (juri_kriter_puan: herkes yalnızca kendi puanını okur ve yazar). Ortak jüri hesabı puant.html'e gider.
   Kayıt kendiliğindendir: dokununca hemen, sayı yazınca Enter ile. Bağlantı koparsa puan sırada bekler ve yeniden denenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, esc = S.esc;
  if (!A.oturumVar()) { location.replace('index.html'); return; }
  var TAKIM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var c = null, profil = null, tanim = null, puan = {}, bekleyen = {}, gidiyor = false, durum = '', saat = null, deneme = 0;
  var takim = 1, kategori = null;
  var takimlar = document.getElementById('pl-takimlar'), sekmeler = document.getElementById('pl-kategoriler'),
    liste = document.getElementById('pl-kriterler'), gosterge = document.getElementById('pl-durum');

  function anahtar(n, k, i) { return n + '|' + k + '|' + i; }
  function kat(id) { return tanim.kategoriler.filter(function (k) { return k.id === id; })[0]; }
  function benim() { return tanim.kategoriler.filter(function (k) { return profil.alanlar.indexOf(k.id) >= 0; }); }
  function verilen(n, k) { return k.kriterler.filter(function (_, i) { return puan[anahtar(n, k.id, i + 1)]; }).length; }
  function toplam(n, k) { return k.kriterler.reduce(function (a, _, i) { return a + (puan[anahtar(n, k.id, i + 1)] || 0); }, 0); }
  function olcek(v) { return I.sec(tanim.olcek[v - 1].ad); }

  function takimCiz() {
    takimlar.innerHTML = TAKIM.map(function (n) {
      var hepsi = 0, var_ = 0;
      benim().forEach(function (k) { hepsi += k.kriterler.length; var_ += verilen(n, k); });
      return '<button type="button" class="pl-takim' + (var_ === hepsi ? ' tamam' : '') + '" data-takim-no="' + n + '" aria-pressed="' + (n === takim) + '">' +
        '<span>' + esc(t('takim.ad')) + '</span><b>' + n + '</b><small>' + var_ + ' / ' + hepsi + '</small>' +
        '<i aria-hidden="true" style="width:' + (var_ / hepsi * 100) + '%"></i></button>';
    }).join('');
  }
  function sekmeCiz() {
    sekmeler.innerHTML = benim().map(function (k) {
      return '<button type="button" role="tab" id="pl-s-' + k.id + '" aria-controls="pl-kriterler" aria-selected="' + (k.id === kategori) + '"' + (k.id === kategori ? '' : ' tabindex="-1"') +
        ' class="kat-' + k.id + '" data-kategori="' + k.id + '"><b>' + k.id + '</b> <span>' + esc(I.sec(k.ad)) + '</span> <small>' + verilen(takim, k) + ' / ' + k.kriterler.length + '</small></button>';
    }).join('');
    liste.setAttribute('aria-labelledby', 'pl-s-' + kategori);
  }
  function ustCiz() {
    var k = kat(kategori);
    document.getElementById('pl-baslik').textContent = t('takim.ad') + ' ' + takim + ' · ' + k.id;
    document.getElementById('pl-toplam').innerHTML = '<b>' + toplam(takim, k) + '</b> / ' + k.kriterler.length * 5;
    var ai = document.getElementById('pl-ai');
    ai.hidden = profil.aiAdina.indexOf(kategori) < 0;
  }
  function satir(k, x, i) {
    var v = puan[anahtar(takim, k.id, i + 1)] || 0, ad = I.sec(x.ad), id = k.id + (i + 1);
    var h = '<li class="kart pl-kriter kat-' + k.id + (v ? ' dolu' : '') + '" data-kriter="' + (i + 1) + '"><div class="pl-ust"><span class="pl-no">' + id + '</span><h3 id="pl-' + id + '">' + esc(ad) + '</h3>' +
      S.bilgi([I.sec(x.soru)].concat(I.sec(x.husus)).join('|'), ad) +
      '<button type="button" class="pl-deger" data-yaz title="' + esc(t('puanlama.yaz')) + '" aria-label="' + esc(ad + ': ' + (v || t('puanlama.bos')) + '. ' + t('puanlama.yaz')) + '">' + (v || '–') + '</button></div>' +
      '<div class="pl-dugmeler" role="radiogroup" aria-labelledby="pl-' + id + '">';
    for (var p = 1; p <= 5; p++) {
      h += '<button type="button" role="radio" data-puan="' + p + '" aria-checked="' + (v === p) + '" tabindex="' + (v === p || (!v && p === 1) ? 0 : -1) + '"' + (p <= v ? ' class="dolu"' : '') + '><b>' + p + '</b><span>' + esc(olcek(p)) + '</span></button>';
    }
    return h + '</div></li>';
  }
  function kriterCiz() {
    var k = kat(kategori);
    liste.innerHTML = k.kriterler.map(function (x, i) { return satir(k, x, i); }).join('');
  }
  function durumCiz() {
    gosterge.className = 'pl-durum pl-durum--' + (durum || 'hazir');
    gosterge.textContent = durum === 'gidiyor' ? t('puanlama.kaydediliyor') : durum === 'hata' ? t('puanlama.bekliyor')
      : durum === 'tamam' ? t('puanlama.kaydedildi') + ' ' + saat.toLocaleTimeString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Istanbul' })
      : t('puanlama.otomatik');
  }
  function ciz() { if (!tanim || !profil) return; takimCiz(); sekmeCiz(); ustCiz(); kriterCiz(); durumCiz(); }

  /* ---------- Kayıt ---------- */
  function gonder() {
    var k = Object.keys(bekleyen);
    if (gidiyor || !k.length) return;
    var paket = bekleyen;
    bekleyen = {}; gidiyor = true; durum = 'gidiyor'; durumCiz();
    c.from('juri_kriter_puan').upsert(k.map(function (a) { return paket[a]; }), { onConflict: 'juri_id,takim_no,kategori,kriter' })
      .then(function (r) { if (r.error) throw new Error(r.error.message); }).then(function () {
        gidiyor = false; deneme = 0; saat = new Date(); durum = 'tamam'; durumCiz();
        gonder();
      }).catch(function (e) {
        console.warn('[puanlama] ' + e.message);
        gidiyor = false; durum = 'hata'; durumCiz();
        k.forEach(function (a) { if (!bekleyen[a]) bekleyen[a] = paket[a]; });   // arada değişen puan ezilmez
        setTimeout(gonder, Math.min(30000, 2000 * Math.pow(2, deneme++)));
      });
  }
  window.addEventListener('online', gonder);
  window.addEventListener('beforeunload', function (e) { if (gidiyor || Object.keys(bekleyen).length) { e.preventDefault(); e.returnValue = ''; } });

  function ver(kriter, v, odak) {
    var a = anahtar(takim, kategori, kriter), k = kat(kategori);
    if ((puan[a] || null) !== v) {
      puan[a] = v;
      bekleyen[a] = { takim_no: takim, kategori: kategori, kriter: kriter, puan: v };
      gonder();
    }
    var li = liste.querySelector('[data-kriter="' + kriter + '"]');
    li.outerHTML = satir(k, k.kriterler[kriter - 1], kriter - 1);
    takimCiz(); sekmeCiz(); ustCiz();
    li = liste.querySelector('[data-kriter="' + kriter + '"]');
    if (odak) (odak === 'deger' ? li.querySelector('.pl-deger') : li.querySelector('[role=radio][tabindex="0"]')).focus({ preventScroll: true });
  }

  /* Sayıya çift tıklayınca (klavyede Enter, telefonda dokununca) yazılır; Enter kaydeder, Escape vazgeçer, boş bırakmak puanı geri alır. */
  function yazdir(b) {
    var li = b.closest('[data-kriter]'), kriter = Number(li.getAttribute('data-kriter')), bitti = false;
    var g = document.createElement('input');
    g.type = 'text'; g.inputMode = 'numeric'; g.maxLength = 1; g.className = 'pl-deger pl-giris';
    g.value = puan[anahtar(takim, kategori, kriter)] || '';
    g.setAttribute('aria-label', b.getAttribute('aria-label'));
    b.replaceWith(g); g.focus(); g.select();
    function bitir(kaydet, odak) {
      if (bitti) return;
      var v = g.value.trim();
      if (kaydet && v !== '' && !/^[1-5]$/.test(v)) {
        if (odak) { g.setAttribute('aria-invalid', 'true'); g.select(); return; }
        kaydet = false;
      }
      bitti = true;
      ver(kriter, kaydet ? (v === '' ? null : Number(v)) : puan[anahtar(takim, kategori, kriter)] || null, odak ? 'deger' : null);
    }
    g.addEventListener('input', function () { g.removeAttribute('aria-invalid'); });
    g.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); bitir(true, true); }
      if (e.key === 'Escape') { e.preventDefault(); bitir(false, true); }
    });
    g.addEventListener('blur', function () { bitir(true, false); });
  }

  var dokunma = window.matchMedia('(pointer: coarse)');
  liste.addEventListener('click', function (e) {
    var b = e.target.closest('[data-puan]');
    if (b) { ver(Number(b.closest('[data-kriter]').getAttribute('data-kriter')), Number(b.getAttribute('data-puan')), 'radyo'); return; }
    var y = e.target.closest('[data-yaz]');
    if (y && (dokunma.matches || e.detail === 0)) yazdir(y);   // telefonda dokunma, klavyede Enter
  });
  liste.addEventListener('dblclick', function (e) { var y = e.target.closest('[data-yaz]'); if (y) yazdir(y); });
  liste.addEventListener('keydown', function (e) {
    var b = e.target.closest('[data-puan]');
    if (!b) return;
    var kriter = Number(b.closest('[data-kriter]').getAttribute('data-kriter')), v = puan[anahtar(takim, kategori, kriter)] || 0, y = null;
    if (/^[1-5]$/.test(e.key)) y = Number(e.key);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') y = Math.min(5, v + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') y = Math.max(1, v - 1);
    if (y) { e.preventDefault(); ver(kriter, y, 'radyo'); }
  });
  takimlar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-takim-no]');
    if (!b) return;
    takim = Number(b.getAttribute('data-takim-no')); ciz();
    takimlar.querySelector('[data-takim-no="' + takim + '"]').focus({ preventScroll: true });
  });
  function kategoriSec(id) { kategori = id; ciz(); document.getElementById('pl-s-' + id).focus({ preventScroll: true }); }
  sekmeler.addEventListener('click', function (e) { var b = e.target.closest('[data-kategori]'); if (b) kategoriSec(b.getAttribute('data-kategori')); });
  sekmeler.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var l = benim(), i = l.indexOf(kat(kategori));
    e.preventDefault();
    kategoriSec(l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length].id);
  });

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    profil = r[0];
    if (!profil || profil.rol !== 'juri' || profil.misafir) { location.replace(profil ? 'panel.html' : 'index.html'); return null; }
    if (!profil.juriNo) { location.replace('puant.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/kriterler.json')]).then(function (x) {
      c = x[0]; tanim = x[1];
      return c.from('juri_kriter_puan').select('takim_no,kategori,kriter,puan');
    }).then(function (y) {
      if (y.error) throw new Error(y.error.message);
      y.data.forEach(function (p) { puan[anahtar(p.takim_no, p.kategori, p.kriter)] = p.puan; });
      kategori = benim()[0].id;
      ciz();
      document.body.classList.add('puant-tamam');
    });
  }).catch(function (e) {
    console.warn('[puanlama] ' + e.message);
    I.hazir.then(function () { liste.innerHTML = '<li class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</li>'; document.body.classList.add('puant-tamam'); });
  });
  document.addEventListener('dil-degisti', ciz);
  // Durum şeridi üst çubuğun altında yapışık kalır.
  function basYuksek() { var b = document.querySelector('.bas'); document.documentElement.style.setProperty('--bas-y', (b ? b.offsetHeight : 0) + 6 + 'px'); }
  basYuksek(); window.addEventListener('resize', basYuksek);
})();
