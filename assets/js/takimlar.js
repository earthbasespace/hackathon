/* Takım kartları ve takım sayfası pop-up'ı (takimlar.html, ic-takimlar.html).
   Görüntüler özel kovalardadır; her açılışta kısa süreli imzalı bağlantı alınır (Storage politikaları: supabase/migrations/).
   - takimlar.html: herkese açık küme, oturum olsa da.
   - ic-takimlar.html: oturum varsa girişli küme (gerekçeler ve notlar), yoksa herkese açık küme.
   Takım sayısı data/teams.json → adet; özet, takımlardan sonraki sayfadır.
   Pencerenin "Profil" sekmesi: hiyerarşi haritası (sayılar herkese açık, takim_profil_genel RPC), takım adı/künye/açıklama;
   girişliye takım fotoğrafı ve üye künyeleri (uyeler + uye_profil, fotoğraflar "profil-foto" kovasında imzalı bağlantıyla). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, G = window.GirisAyar;
  var hedef = document.querySelector('[data-takimlar]');
  if (!hedef) return;
  var OZET = 0, IMZA_SN = 300, EN_COK = 6;
  var icSayfa = document.body.getAttribute('data-sayfa') === 'ic-takimlar';
  var veri = null, hazir = {};
  var pop = { el: null, no: null, olcek: 1, donus: null, istek: 0 };

  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function ad(no) { return no === OZET ? t('takimlar.ozet') : t('takim.ad') + ' ' + iki(no); }

  function ciz() {
    if (!veri) return;
    var kayit = {}, h = '';
    (veri.takimlar || []).forEach(function (x) { kayit[x.no] = x; });
    for (var i = 1; i <= veri.adet; i++) {
      var k = kayit[i] || {};
      h += '<li class="kart takim"><h3><button type="button" class="takim-ac" data-takim="' + i + '" aria-haspopup="dialog" aria-label="' + S.esc(ad(i)) + '">' +
        '<span class="takim-kelime">' + S.esc(t('takim.ad')) + '</span> <span class="no-buyuk">' + iki(i) + '</span></button></h3>' +
        (hazir[i] === false ? S.cip('hazir') : '') + '</li>';
    }
    hedef.innerHTML = h;
    if (pop.el && pop.el.open) metinler();
  }

  /* ---------- Pop-up ---------- */
  function kur() {
    var d = document.createElement('dialog');
    d.className = 'modal sayfa-modal';
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-labelledby', 'ts-baslik');
    d.innerHTML = '<div class="modal-ic"><div class="sayfa-modal-bas"><h2 id="ts-baslik"></h2>' +
      '<div class="sekme-dugmeler ts-sekmeler" role="tablist"><button type="button" role="tab" data-ts="profil"></button><button type="button" role="tab" data-ts="sayfa"></button></div>' +
      '<div class="yakinlik" role="group">' +
      '<button type="button" class="kapat" data-yakin="-1">−</button><output id="ts-oran" aria-live="polite">%100</output>' +
      '<button type="button" class="kapat" data-yakin="1">+</button></div>' +
      '<button type="button" class="kapat" id="ts-kapat">×</button></div>' +
      '<div class="profil-alan" role="tabpanel" tabindex="0"></div>' +
      '<div class="sayfa-alan" role="tabpanel" tabindex="0" hidden><p id="ts-durum" role="status"></p><img alt="" hidden draggable="false"></div></div>';
    document.body.appendChild(d);
    pop.el = d;
    pop.alan = d.querySelector('.sayfa-alan');
    pop.img = d.querySelector('.sayfa-alan img');
    pop.profil = d.querySelector('.profil-alan');
    d.querySelector('#ts-kapat').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) {
      var s = e.target.closest('[data-ts]');
      if (s) { sekme(s.getAttribute('data-ts')); return; }
      var b = e.target.closest('[data-yakin]');
      if (b) olcekle(pop.olcek * (b.getAttribute('data-yakin') === '1' ? 1.4 : 1 / 1.4));
      else if (e.target === d) d.close();
    });
    d.addEventListener('close', function () {
      pop.istek++;
      pop.img.removeAttribute('src');
      var b = pop.donus && document.contains(pop.donus) ? pop.donus : pop.no === OZET ? document.querySelector('[data-ozet]') : hedef.querySelector('[data-takim="' + pop.no + '"]');
      if (b) b.focus();
    });
    d.addEventListener('keydown', function (e) {
      if (pop.sekme !== 'sayfa') { if (e.key !== 'Tab') return; }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); olcekle(pop.olcek * 1.4); return; }
      if (e.key === '-') { e.preventDefault(); olcekle(pop.olcek / 1.4); return; }
      if (e.key !== 'Tab') return;
      var odak = Array.prototype.slice.call(d.querySelectorAll('button:not([disabled]), [tabindex="0"], a[href]')).filter(function (x) { return x.offsetParent !== null; });
      var ilk = odak[0], son = odak[odak.length - 1];
      if (e.shiftKey && document.activeElement === ilk) { e.preventDefault(); son.focus(); }
      else if (!e.shiftKey && document.activeElement === son) { e.preventDefault(); ilk.focus(); }
    });
    // İki parmakla çimdikleme; tek parmak kaydırması tarayıcının kendi kaydırmasıdır.
    var ilkUzaklik = 0, ilkOlcek = 1;
    function uzaklik(ds) { return Math.hypot(ds[0].clientX - ds[1].clientX, ds[0].clientY - ds[1].clientY); }
    pop.alan.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) { ilkUzaklik = uzaklik(e.touches); ilkOlcek = pop.olcek; }
    }, { passive: true });
    pop.alan.addEventListener('touchmove', function (e) {
      if (e.touches.length !== 2 || !ilkUzaklik) return;
      e.preventDefault();
      olcekle(ilkOlcek * uzaklik(e.touches) / ilkUzaklik, (e.touches[0].clientX + e.touches[1].clientX) / 2, (e.touches[0].clientY + e.touches[1].clientY) / 2);
    }, { passive: false });
    ['gesturestart', 'gesturechange'].forEach(function (a) { pop.alan.addEventListener(a, function (e) { e.preventDefault(); }); });
    // Dokunmatik yüzey çimdiklemesi ve Ctrl + tekerlek.
    pop.alan.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      olcekle(pop.olcek * Math.exp(-e.deltaY / 200), e.clientX, e.clientY);
    }, { passive: false });
    window.addEventListener('resize', function () { if (d.open) olcekle(pop.olcek); });
  }

  /* Ölçek 1 = sayfanın tamamı görünür. Yakınlaştırma (x, y) noktasını yerinde tutar. */
  function olcekle(o, x, y) {
    var img = pop.img, alan = pop.alan;
    pop.olcek = Math.max(1, Math.min(EN_COK, o));
    if (Math.abs(pop.olcek - 1) < .02) pop.olcek = 1;
    pop.el.querySelector('#ts-oran').textContent = (I.dil === 'en' ? '' : '%') + Math.round(pop.olcek * 100) + (I.dil === 'en' ? '%' : '');
    pop.el.querySelector('[data-yakin="-1"]').disabled = pop.olcek === 1;
    pop.el.querySelector('[data-yakin="1"]').disabled = pop.olcek === EN_COK;
    if (img.hidden || !img.naturalWidth) return;
    var r = alan.getBoundingClientRect(), onceki = img.getBoundingClientRect();
    if (x == null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    var fx = onceki.width ? (x - onceki.left) / onceki.width : .5, fy = onceki.height ? (y - onceki.top) / onceki.height : .5;
    var sigan = Math.min(r.width, r.height * img.naturalWidth / img.naturalHeight);
    img.style.width = Math.floor(sigan * pop.olcek) + 'px';
    var yeni = img.getBoundingClientRect();
    alan.scrollLeft += yeni.left + fx * yeni.width - x;
    alan.scrollTop += yeni.top + fy * yeni.height - y;
  }

  function metinler() {
    var d = pop.el;
    d.querySelector('#ts-baslik').textContent = ad(pop.no);
    d.querySelector('.yakinlik').setAttribute('aria-label', t('takimlar.yakinlik'));
    d.querySelector('[data-yakin="-1"]').setAttribute('aria-label', t('takimlar.uzaklas'));
    d.querySelector('[data-yakin="1"]').setAttribute('aria-label', t('takimlar.yakinlas'));
    d.querySelector('#ts-kapat').setAttribute('aria-label', t('genel.kapat'));
    pop.alan.setAttribute('aria-label', t('takimlar.sayfa-alani'));
    pop.img.alt = ad(pop.no) + ' · ' + t('takimlar.sayfa-alt');
    d.querySelector('[data-ts="profil"]').textContent = t('takimlar.sekme-profil');
    d.querySelector('[data-ts="sayfa"]').textContent = t('takimlar.sekme-sayfa');
    d.querySelector('.ts-sekmeler').setAttribute('aria-label', ad(pop.no));
    olcekle(pop.olcek);
    if (pop.no !== OZET) profilCiz();
  }

  function sekme(ne) {
    var d = pop.el, sayfa = ne === 'sayfa' || pop.no === OZET;
    pop.sekme = sayfa ? 'sayfa' : 'profil';
    d.querySelector('.ts-sekmeler').hidden = pop.no === OZET;
    d.querySelectorAll('[data-ts]').forEach(function (b) {
      var sec = b.getAttribute('data-ts') === pop.sekme;
      b.setAttribute('aria-selected', String(sec));
      b.tabIndex = sec ? 0 : -1;
    });
    d.querySelector('.yakinlik').hidden = !sayfa;
    pop.alan.hidden = !sayfa;
    pop.profil.hidden = sayfa;
    if (sayfa && !pop.sayfaYuklendi) sayfaYukle();
    if (sayfa) olcekle(pop.olcek);
  }

  /* ---------- Profil sekmesi ---------- */
  var genelSozu = null, girisSozu = null, fotoOnbellek = {};
  function genel() {
    if (!genelSozu) genelSozu = A.istemci().then(function (c) { return c.rpc('takim_profil_genel'); }).then(function (r) {
      if (r.error) throw r.error;
      var m = {}; (r.data || []).forEach(function (x) { m[x.takim_no] = x; }); return m;
    });
    return genelSozu;
  }
  function giris() {   // girişliye: takım profili, üye listesi ve üye profilleri
    if (!A.oturumVar()) return Promise.resolve(null);
    if (!girisSozu) girisSozu = A.profil().then(function (p) {
      if (!p) return null;
      return A.istemci().then(function (c) {
        return Promise.all([c.from('takim_profil').select('*'), c.from('uyeler').select('takim_no,ad,unvan'), c.from('uye_profil').select('*'), c]);
      }).then(function (r) {
        if (r[0].error || r[1].error || r[2].error) throw (r[0].error || r[1].error || r[2].error);
        return { takim: r[0].data, uyeler: r[1].data, uye: r[2].data, c: r[3] };
      });
    }).catch(function (e) { console.warn('[takimlar] ' + e.message); return null; });
    return girisSozu;
  }
  function fotoUrl(c, yol) {
    if (!yol) return Promise.resolve(null);
    if (!fotoOnbellek[yol]) fotoOnbellek[yol] = c.storage.from('profil-foto').createSignedUrl(yol, 3600)
      .then(function (r) { return r.error ? null : r.data.signedUrl; });
    return fotoOnbellek[yol];
  }
  function basHarf(ad) { return ad.split(/\s+/).filter(Boolean).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toLocaleUpperCase('tr'); }
  function kod(unvan) { var m = /^(DR|YL|L|K12)\b/.exec(unvan || ''); return m ? m[1] : 'diger'; }
  function statu(unvan) {   // "YL · Takım Lideri" → dile göre
    if (I.dil !== 'en') return unvan || '';
    var EN = { 'Koordinatör': 'Coordinator', 'Takım Lideri': 'Team Leader', 'Lisans': 'Undergraduate', 'Genç Kâşif': 'Young Explorer',
      'Takım Üyesi': 'Team Member', 'YL mezunu': 'MSc graduate', 'Organizatör': 'Organizer' };
    return (unvan || '').split(' · ').map(function (p) { return EN[p] || p; }).join(' · ');
  }

  function harita(g, uyeler) {   // SVG hiyerarşi: takım → DR → YL → L / K12 (+ diğer)
    var sayi = { DR: g ? g.dr : 0, YL: g ? g.yl : 0, L: g ? g.l : 0, K12: g ? g.k12 : 0, diger: g ? g.diger : 0 };
    if (uyeler) { sayi = { DR: 0, YL: 0, L: 0, K12: 0, diger: 0 }; uyeler.forEach(function (u) { sayi[kod(u.unvan)]++; }); }
    var alt = [['L', t('takimlar.h-l')], ['K12', t('takimlar.h-k12')], ['diger', t('takimlar.h-diger')]].filter(function (x) { return sayi[x[0]]; });
    var W = 640, H = 250, x0 = W / 2;
    function dugum(x, y, etiket, n, vurgu) {
      return '<g class="h-dugum' + (vurgu ? ' vurgu' : '') + '"><rect x="' + (x - 78) + '" y="' + (y - 22) + '" width="156" height="44" rx="10"/>' +
        '<text x="' + x + '" y="' + (y - 2) + '">' + S.esc(etiket) + '</text>' + (n != null ? '<text class="h-sayi" x="' + x + '" y="' + (y + 15) + '">' + n + '</text>' : '') + '</g>';
    }
    function cizgi(x1, y1, x2, y2) { return '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + y2) / 2 + ' ' + x2 + ' ' + (y1 + y2) / 2 + ' ' + x2 + ' ' + y2 + '"/>'; }
    var h = '<g class="h-cizgi">' + cizgi(x0, 47, x0, 83) + cizgi(x0, 127, x0, 143);
    var xs = alt.map(function (_, i) { return alt.length === 1 ? x0 : 100 + i * (W - 200) / (alt.length - 1); });
    xs.forEach(function (x) { h += cizgi(x0, 187, x, 203); });
    h += '</g>' + dugum(x0, 25, ad(pop.no), null, true) + dugum(x0, 105, t('takimlar.h-dr'), sayi.DR) + dugum(x0, 165, t('takimlar.h-yl'), sayi.YL);
    alt.forEach(function (a, i) { h += dugum(xs[i], 225, a[1], sayi[a[0]]); });
    return '<figure class="takim-harita"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + S.esc(t('takimlar.harita') + ': ' +
      [t('takimlar.h-dr') + ' ' + sayi.DR, t('takimlar.h-yl') + ' ' + sayi.YL].concat(alt.map(function (a) { return a[1] + ' ' + sayi[a[0]]; })).join(', ')) + '">' + h + '</svg></figure>';
  }

  function profilCiz() {
    var no = pop.no, sira = pop.istek, kutu = pop.profil;
    kutu.innerHTML = '<p>' + S.esc(t('genel.yukleniyor')) + '</p>';
    Promise.all([genel().catch(function () { return {}; }), giris()]).then(function (r) {
      if (sira !== pop.istek || pop.no !== no) return;
      var g = r[0][no], gi = r[1], tp = gi && gi.takim.filter(function (x) { return x.takim_no === no; })[0];
      var uyeler = gi && gi.uyeler.filter(function (u) { return u.takim_no === no; }).sort(function (a, b) {
        var s = ['DR', 'YL', 'L', 'K12', 'diger']; return s.indexOf(kod(a.unvan)) - s.indexOf(kod(b.unvan)) || a.ad.localeCompare(b.ad, 'tr');
      });
      var up = {}; if (gi) gi.uye.forEach(function (x) { if (x.takim_no === no) up[x.ad] = x; });
      var bos = '<p class="soluk-metin">' + S.esc(t('takimlar.henuz')) + '</p>';
      var ust = (g && g.ad ? '<h3 class="takim-adi">' + S.esc(g.ad) + '</h3>' : '') +
        (g && g.kunye ? '<p class="takim-kunye">' + S.esc(g.kunye) + '</p>' : '') +
        (g && g.mini_aciklama ? '<p class="takim-aciklama">' + S.esc(g.mini_aciklama) + '</p>' : '');
      var h = '<div class="takim-profil"><div class="takim-profil-bas">' + (gi ? '<div class="takim-foto" data-foto="' + S.esc(tp && tp.foto || '') + '"></div>' : '') +
        '<div>' + (ust || bos) + '</div></div>' + harita(g, uyeler) + '<h3>' + S.esc(t('takimlar.ekip')) + '</h3>';
      if (!gi) h += '<p class="not-kutu">' + S.esc(t('takimlar.ekip-giris')) + ' <a href="giris.html?donus=' + encodeURIComponent(location.pathname.split('/').pop() + '#takim-' + no) + '">' + S.esc(t('giris.dugme')) + '</a></p>';
      else if (!uyeler.length) h += bos;
      else h += '<ul class="uye-kunyeler">' + uyeler.map(function (u) {
        var p = up[u.ad] || {};
        return '<li class="kart uye-kunye"><div class="uye-foto" data-foto="' + S.esc(p.foto || '') + '"><span aria-hidden="true">' + S.esc(basHarf(u.ad)) + '</span></div>' +
          '<div><p class="uye-ad">' + S.esc(u.ad) + '</p><p class="uye-statu">' + S.esc(statu(u.unvan)) + (p.faz ? ' · ' + S.esc(p.faz) : '') + '</p>' +
          (p.tanitim ? '<p class="uye-tanitim">' + S.esc(p.tanitim) + '</p>' : '<p class="soluk-metin">' + S.esc(t('takimlar.henuz')) + '</p>') + '</div></li>';
      }).join('') + '</ul>';
      kutu.innerHTML = h + '</div>';
      if (gi) kutu.querySelectorAll('[data-foto]').forEach(function (el) {
        fotoUrl(gi.c, el.getAttribute('data-foto')).then(function (u) {
          if (!u) return;
          var img = new Image(); img.alt = ''; img.loading = 'lazy'; img.src = u;
          img.onload = function () { el.innerHTML = ''; el.appendChild(img); };
        });
      });
    });
  }
  function durum(m) { var p = pop.el.querySelector('#ts-durum'); p.textContent = m; p.hidden = !m; }

  function ac(no, donus) {
    if (!pop.el) kur();
    var sira = ++pop.istek;
    pop.no = no; pop.donus = donus || null; pop.olcek = 1;
    pop.img.hidden = true;
    pop.sayfaYuklendi = false;
    metinler();
    sekme(no === OZET ? 'sayfa' : 'profil');
    if (!pop.el.open) pop.el.showModal();
    pop.el.querySelector('#ts-kapat').focus();
  }

  function sayfaYukle() {
    var no = pop.no, sira = pop.istek;
    pop.sayfaYuklendi = true;
    durum(t('genel.yukleniyor'));
    (icSayfa ? A.profil() : Promise.resolve(null)).then(function (p) {
      return A.istemci().then(function (c) {
        return c.storage.from(p ? G.kovaGiris : G.kova).createSignedUrl('sayfa-' + iki(no === OZET ? veri.adet + 1 : no) + '.jpg', IMZA_SN);
      });
    }).then(function (r) {
      if (sira !== pop.istek) return;
      if (r.error) throw r.error;
      pop.img.onload = function () { if (sira !== pop.istek) return; durum(''); pop.img.hidden = false; olcekle(1); };
      pop.img.onerror = function () { if (sira === pop.istek) durum(t('takimlar.sayfa-hata')); };
      pop.img.src = r.data.signedUrl;
    }).catch(function (e) { if (sira === pop.istek) durum(t('takimlar.sayfa-hata')); console.warn('[takimlar] ' + e.message); });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-takim],[data-ozet]');
    if (b && veri) ac(b.hasAttribute('data-ozet') ? OZET : Number(b.getAttribute('data-takim')), b);
  });

  var hazirSozu = G.url ? fetch(G.url + '/rest/v1/takim_sayfa?select=no,hazir', { headers: { apikey: G.anahtar } })
    .then(function (r) { if (!r.ok) throw new Error('takim_sayfa ' + r.status); return r.json(); })
    .then(function (l) { l.forEach(function (x) { hazir[x.no] = x.hazir; }); ciz(); })
    .catch(function (e) { console.warn('[takimlar] ' + e.message); }) : null;

  Promise.all([S.veri('data/teams.json'), I.hazir]).then(function (r) {
    veri = r[0];
    ciz();
    var m = location.hash.match(/^#(?:takim-(\d{1,2})|(ozet))$/);
    var no = m && (m[2] ? OZET : Number(m[1]));
    if (m && no <= veri.adet && (m[2] || no >= 1)) ac(no);
  }).catch(function (e) { console.warn(e.message); });
  document.addEventListener('dil-degisti', ciz);
  void hazirSozu;
})();
