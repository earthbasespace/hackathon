/* Sıralama (siralama.html, ic-siralama.html; başka sayfada gösterilmez): veri public.siralama() RPC'sinden.
   Yalnızca takım numarası, faz/alan ve zamanlar; kişi adı ve bağlantı içeriği yoktur. Girişli takımın satırı vurgulanır.
   İnfografik: üstte 15–26 Aralık ortak tarih ekseni; her takım tek satır; her biten faz (ya da teslim) bittiği anda bir işaret.
   Ayrıntı (tarih, saat) işaretin üzerine gelince ya da dokununca ipucu olarak görünür; ayrı metin sütunu yoktur.
   Üstteki şema seçimdir: herkese G (faz ilerleme) ve H (teslim). Jüri girişiyle ek sekmeler: jüri puanı (A+B+C+D), A, B, C, D, AI puanı (E+F+G+H), E, F, ikisinin toplamı
   (juri_toplam RPC'si; yalnızca takım toplamları, hangi jürinin ne verdiği dönmez; jüri dışına satır dönmez). 15 saniyede bir yenilenir. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth;
  var kutu = document.querySelector('[data-siralama]');
  if (!kutu) return;
  var L = window.Alan, TESLIM_ALAN = L.TESLIM;
  // Eksen: 15 Aralık 00:00 – 27 Aralık 00:00 (İstanbul); 12 eşit gün sütunu, son sütun 26 Aralık.
  var BAS = Date.parse('2026-12-15T00:00:00+03:00'), GUN = 864e5, GUN_SAYI = 12, BIT = BAS + GUN_SAYI * GUN;
  var SON_TESLIM = Date.parse('2026-12-26T07:00:00+03:00');
  var veri = null, kendi = null, secili = 'faz', hata = false, takimlar = {};

  function zaman(z) {
    return new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  function konum(ms) { return Math.max(0, Math.min(100, (ms - BAS) / (BIT - BAS) * 100)); }
  function zamanSira(a, b) { return (a ? Date.parse(a) : Infinity) - (b ? Date.parse(b) : Infinity); }

  // Faz işaretleri: faz_bitis kayıtları; kayıt yoksa en yüksek faz, takım fazının zamanına konur.
  function fazIsaret(r) {
    var l = (r.fazlar || []).map(function (f) { return { no: f.faz, z: f.bitis, elle: f.elle }; });
    if (r.faz != null && r.faz_zaman && !l.some(function (f) { return f.no === r.faz; })) l.push({ no: r.faz, z: r.faz_zaman });
    return l.map(function (f) {
      return { etiket: String(f.no), ipucu: t('siralama.faz-kisa') + ' ' + f.no + ' · ' + zaman(f.z) + (f.elle ? ' *' : ''), z: Date.parse(f.z) };
    });
  }
  function teslimIsaret(r) {
    return (r.teslimler || []).map(function (b) {
      var i = TESLIM_ALAN.indexOf(b.alan);
      return { etiket: String(i + 1), ipucu: L.teslimAd(b.alan) + ' · ' + zaman(b.zaman), z: Date.parse(b.zaman) };
    });
  }

  var KATEGORI = [
    { id: 'faz', harfler: ['G'], ad: function () { return L.ad('G'); }, isaret: fazIsaret,
      sirala: function (a, b) { return ((b.faz == null ? -1 : b.faz) - (a.faz == null ? -1 : a.faz)) || zamanSira(a.faz_zaman, b.faz_zaman) || a.takim_no - b.takim_no; },
      bos: function (r) { return r.faz == null; }, bosMetin: function () { return t('siralama.baslamadi'); },
      ozet: function (r) { return r.faz == null ? t('siralama.baslamadi') : t('siralama.faz-kisa') + ' ' + r.faz; } },
    { id: 'teslim', harfler: ['H'], ad: function () { return L.ad('H'); }, isaret: teslimIsaret,
      sirala: function (a, b) { return (b.teslim_sayisi - a.teslim_sayisi) || zamanSira(a.son_teslim, b.son_teslim) || a.takim_no - b.takim_no; },
      bos: function (r) { return !r.teslim_sayisi; }, bosMetin: function () { return t('siralama.teslim-yok'); },
      ozet: function (r) { return r.teslim_sayisi + ' / ' + TESLIM_ALAN.length; } }
  ];
  /* Jüri sekmeleri: çubuk = kriter ortalamalarının toplamı (kriter başına en çok 5); G ve H yüzdeden hesaplanır (alan.js). */
  var juriVeri = null;
  function harfPuan(r, h) {
    if (h !== 'G' && h !== 'H') { var v = r[h.toLowerCase()]; return v == null ? null : Number(v); }
    var s = veri && veri.filter(function (x) { return x.takim_no === r.takim_no; })[0];
    return s ? L.gh(s)[h.toLowerCase()] : null;
  }
  function juriKategori(id, harfler, ad, not) {
    function puan(r) {
      var v = harfler.map(function (h) { return harfPuan(r, h); }).filter(function (x) { return x != null; });
      return v.length ? v.reduce(function (a, x) { return a + x; }, 0) : null;
    }
    return { id: id, ad: ad, not: not, juri: true, harfler: harfler, azami: L.azami(harfler), puan: puan,
      sirala: function (a, b) { var x = puan(a), y = puan(b); return (y == null ? -1 : y) - (x == null ? -1 : x) || a.takim_no - b.takim_no; } };
  }
  function juriSekmeleri() {
    var ort = function () { return t('siralama.not-ortalama'); }, ai = function () { return t('siralama.not-ai'); };
    var gh = KATEGORI.splice(0, 2), tek = function (not) { return function (h) { KATEGORI.push(juriKategori(h, [h], function () { return L.ad(h); }, not)); }; };
    L.JURI.forEach(tek(ort));
    KATEGORI.push(juriKategori('juri', L.JURI, function () { return t('alan.juri-puani'); }, ort));
    ['E', 'F'].forEach(tek(ai));
    KATEGORI.push(gh[0], gh[1], juriKategori('ai', L.AI, function () { return t('alan.ai-puani'); }, ai));
    KATEGORI.push(juriKategori('hepsi', L.HARF, function () { return t('alan.hepsi'); }, function () { return t('siralama.not-hepsi'); }));
  }
  // Takım: küçük logo ve girişliye takım fotoğrafı (üstüne gelince büyür, tıklayınca açılır), numara ve takım adı
  function takimHtml(n, ozet) {
    var k = takimlar[n] || {}, no = t('takim.ad') + ' ' + n;
    return '<span class="sir-takim">' + (S.takimGorsel(k, no) || '<span class="sir-logo sir-logo--yok" aria-hidden="true"></span>') +
      '<span class="sir-ad"><span class="gizli">' + S.esc(t('takim.ad')) + ' </span>' + n + (k.ad ? '<small title="' + S.esc(k.ad) + '">' + S.esc(k.ad) + '</small>' : '') + (ozet ? '<span class="gizli">: ' + S.esc(ozet) + '</span>' : '') + '</span></span>';
  }
  function juriSatir(r, i, k) {
    var p = k.puan(r);
    return '<li><span class="sir-no">' + (p == null ? '–' : i + 1) + '</span>' + takimHtml(r.takim_no, '') +
      '<span class="sir-cubuk">' + (p == null ? '<span class="sir-bos">' + S.esc(t('siralama.puan-yok')) + '</span>' : k.harfler.map(function (h) {
        var v = harfPuan(r, h);
        return v == null ? '' : '<i class="kat-' + h + '" style="width:' + (v / k.azami * 100) + '%" title="' + h + ' ' + L.sayi(v) + '"></i>';
      }).join('')) + '</span><span class="sir-puan">' + (p == null ? '' : '<b>' + L.sayi(p) + '</b> / ' + k.azami) + '</span></li>';
  }
  function juriYukle(c) {
    return c.rpc('juri_toplam').then(function (r) {
      if (r.error) throw new Error(r.error.message);
      if (JSON.stringify(r.data) === JSON.stringify(juriVeri)) return;
      juriVeri = r.data;
      if (kat().juri) odakliCiz();
    });
  }
  function odakliCiz() {   // yenileme klavye odağını düşürmesin
    if (kutu.querySelector('.sir-logo:hover')) return;   // büyütülen logo kaybolmasın; bir sonraki yenilemede çizilir
    var o = document.activeElement, id = o && kutu.contains(o) && o.getAttribute('data-kat');
    ciz();
    if (id) kutu.querySelector('[data-kat="' + id + '"]').focus({ preventScroll: true });
  }
  function kat() { return KATEGORI.filter(function (k) { return k.id === secili; })[0]; }

  function eksen() {
    var h = '<div class="sir-eksen" aria-hidden="true"><b class="sir-ay">' + S.esc(t('siralama.aralik')) + '</b>';
    for (var i = 0; i < GUN_SAYI; i++) h += '<span style="left:' + (i / GUN_SAYI * 100) + '%;width:' + (100 / GUN_SAYI) + '%">' + (15 + i) + '</span>';
    return h + '</div>';
  }
  function izgara() {   // gün çizgileri, bugün ve son teslim
    var h = '';
    for (var i = 1; i < GUN_SAYI; i++) h += '<i class="sir-gun" style="left:' + (i / GUN_SAYI * 100) + '%"></i>';
    var simdi = Date.now();
    if (simdi > BAS && simdi < BIT) h += '<i class="sir-bugun" style="left:' + konum(simdi) + '%"></i>';
    if (secili === 'teslim') h += '<i class="sir-son" style="left:' + konum(SON_TESLIM) + '%"></i>';
    return h;
  }

  function satir(r, i, k) {
    var is = k.isaret(r).sort(function (a, b) { return a.z - b.z; });
    var son = is.length ? konum(is[is.length - 1].z) : 0;
    var isaretler = is.map(function (m) {
      return '<span class="sir-isaret" tabindex="0" data-x="' + konum(m.z) + '" style="left:' + konum(m.z) + '%" aria-label="' + S.esc(m.ipucu) + '" data-ipucu="' + S.esc(m.ipucu) + '">' + S.esc(m.etiket) + '</span>';
    }).join('');
    return '<li class="' + (r.takim_no === kendi ? 'kendi' : '') + '"><span class="sir-no">' + (i + 1) + '</span>' +
      takimHtml(r.takim_no, k.ozet(r)) +
      '<span class="sir-iz">' + izgara() + (is.length ? '<i class="sir-yol" style="width:' + son + '%"></i>' : '') +
      (k.bos(r) ? '<span class="sir-bos">' + S.esc(k.bosMetin()) + '</span>' : '') + isaretler + '</span><span class="sir-puan"><b>' + L.sayi(L.gh(r)[k.harfler[0].toLowerCase()]) + '</b> / ' + L.AZAMI[k.harfler[0]] + '</span></li>';
  }

  /* Şema: Jüri puanı [A][B][C][D] + EARTH BASE AI agent puanı [E][F][G][H] = Toplam puan. Harf tek alanı, altındaki parantezli düğme toplamı sıralar.
     Jüri dışına yalnızca G ve H seçilebilir; ötekiler açıklama balonudur. */
  function sekme(id, sinif, ic, ad, bilgi) {
    return '<button type="button" role="tab" id="sir-' + id + '" aria-controls="sir-panel" aria-selected="' + (id === secili) + '"' + (id === secili ? '' : ' tabindex="-1"') + ' data-kat="' + id + '" class="' + sinif + '" aria-label="' + S.esc(ad) + '"' + (bilgi ? ' data-bilgi="' + S.esc(bilgi) + '"' : '') + '>' + ic + '</button>';
  }
  function semaKutu(ne, harfler) {
    var var_ = function (id) { return KATEGORI.some(function (k) { return k.id === id; }); };
    var topla = harfler.map(L.rozet).join('<i>+</i>'), toplam = ne === 'hepsi';
    return '<div class="sir-kutu sir-kutu--' + ne + '"><p>' + L.baslik(ne) + ' <b>' + L.azami(harfler) + '</b></p>' +
      (toplam ? '' : '<div class="sir-harfler">' + harfler.map(function (h) {
        var id = { G: 'faz', H: 'teslim' }[h] || h;
        return var_(id) ? sekme(id, 'sir-harf kat-' + h, h, h + ': ' + L.ad(h), L.ipucu(h)) : L.cip(h);
      }).join('') + '</div>') +
      (var_(ne) ? sekme(ne, 'sir-grup', '<span aria-hidden="true">(</span>' + topla + '<span aria-hidden="true">)</span>', (ne === 'juri' ? t('alan.juri-puani') : ne === 'ai' ? t('alan.ai-puani') : t('alan.hepsi')) + ': ' + harfler.join(' + ')) : '<span class="sir-grup sir-grup--bos"><span aria-hidden="true">(</span>' + topla + '<span aria-hidden="true">)</span></span>') + '</div>';
  }
  function ciz() {
    var h = '<h2 id="siralama-b">' + S.esc(t('siralama.baslik')) + '</h2>' +
      '<div class="sir-sema" role="tablist" aria-labelledby="siralama-b">' + semaKutu('juri', L.JURI) + '<i class="sir-arti" aria-hidden="true">+</i>' + semaKutu('ai', L.AI) + '<i class="sir-arti" aria-hidden="true">=</i>' + semaKutu('hepsi', L.HARF) + '</div><div id="sir-panel" role="tabpanel" aria-labelledby="sir-' + secili + '">';
    var kj = kat();
    if (kj.juri) {
      h += juriVeri ? '<ol class="siralama-liste sir-juri-liste">' + juriVeri.slice().sort(kj.sirala).map(function (r, i) { return juriSatir(r, i, kj); }).join('') + '</ol>' : '<p>' + S.esc(t('genel.yukleniyor')) + '</p>';
      h += '<p class="alan-not">' + S.esc(kj.not()) + '</p>';
    }
    else if (hata) h += '<p>' + S.esc(t('siralama.hata')) + '</p>';
    else if (!veri) h += '<p>' + S.esc(t('genel.yukleniyor')) + '</p>';
    else {
      var k = kat(), sirali = veri.slice().sort(k.sirala), benim = null;
      if (kendi != null) sirali.forEach(function (r, i) { if (r.takim_no === kendi) benim = i + 1; });
      if (benim) h += '<p class="siralama-benim"><span class="no-buyuk">' + benim + '</span> / ' + sirali.length + ' <span>' + S.esc(t('siralama.siran')) + '</span></p>';
      h += '<div class="sir-tablo"><div class="sir-bas"><span></span><span class="sir-ay">' + S.esc(t('takim.ad')) + '</span>' + eksen() + '<span class="sir-ay sir-puan">' + S.esc(t('siralama.puan')) + '</span></div>' +
        '<ol class="siralama-liste">' + sirali.map(function (r, i) { return satir(r, i, k); }).join('') + '</ol></div>';
      h += '<p class="alan-not">' + S.esc(secili === 'faz' ? t('siralama.not-faz') : t('siralama.not-teslim')) + '</p>';
      if (secili === 'teslim') h += '<p class="sir-anahtar">' + TESLIM_ALAN.map(function (a, i) {
        return '<span><b>' + (i + 1) + '</b> ' + S.esc(L.teslimAd(a)) + '</span>';
      }).join('') + '</p>';
    }
    kutu.innerHTML = h + '</div>';
    aralikla();
  }

  // Aynı ana düşen işaretler üst üste binmesin: piksel cinsinden en az bir işaret genişliği aralık.
  function aralikla() {
    Array.prototype.forEach.call(kutu.querySelectorAll('.sir-iz'), function (iz) {
      var w = iz.clientWidth, onceki = -1e9;
      Array.prototype.forEach.call(iz.querySelectorAll('.sir-isaret'), function (m) {
        var x = Number(m.getAttribute('data-x')) / 100 * w, en = m.offsetWidth + 2;
        if (x - onceki < en) x = onceki + en;
        onceki = x;
        m.style.left = x + 'px';
      });
    });
  }
  window.addEventListener('resize', aralikla);

  kutu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-kat]');
    if (!b) return;
    secili = b.getAttribute('data-kat');
    ciz();
    kutu.querySelector('[data-kat="' + secili + '"]').focus();
  });
  kutu.addEventListener('keydown', function (e) {
    if (!e.target.closest('[role=tab]') || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var i = KATEGORI.map(function (k) { return k.id; }).indexOf(secili);
    secili = KATEGORI[(i + (e.key === 'ArrowRight' ? 1 : KATEGORI.length - 1)) % KATEGORI.length].id;
    ciz();
    kutu.querySelector('[data-kat="' + secili + '"]').focus();
  });

  I.hazir.then(function () {
    ciz();
    S.takimKart().then(function (m) { takimlar = m; odakliCiz(); });
    var p = A.oturumVar() ? A.profil().catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([p, A.istemci()]).then(function (r) {
      if (r[0] && r[0].rol === 'takim') kendi = r[0].takim_no;
      if (r[0] && r[0].rol === 'juri' && !r[0].misafir) {
        juriSekmeleri(); ciz();
        juriYukle(r[1]).catch(function (e) { console.warn('[siralama] ' + e.message); });
        setInterval(function () { if (!document.hidden) juriYukle(r[1]).catch(function () { /* bir sonraki turda yeniden dener */ }); }, 15000);
      }
      return r[1].rpc('siralama');
    }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      veri = r.data;
      odakliCiz();
    });
  }).catch(function () { hata = true; ciz(); });
  document.addEventListener('dil-degisti', ciz);
})();
