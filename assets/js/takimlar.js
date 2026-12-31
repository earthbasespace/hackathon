/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Takım kartları ve takım sayfası pop-up'ı (takimlar.html, ic-takimlar.html).
   Görüntüler özel kovalardadır; her açılışta kısa süreli imzalı bağlantı alınır (Storage politikaları: supabase/migrations/).
   - Herkes (girişsiz, takım ve ödül kipindeki jüri): takım adı, logo, proje bilgisi, ekran görüntüleri ve üye sayıları. Üye adı ve fotoğrafı yok.
   - Tam yetkili jüri: ayrıca üye künyeleri ve adların yazdığı takım sayfası görüntüleri (body.takim-tam).
   Takım sayısı data/teams.json → adet; özet, takımlardan sonraki sayfadır.
   Pencerenin "Profil" sekmesi: herkese açık Proje bölümü (takim_proje_genel RPC, görüntüler "takim-ekran" kovasında), hiyerarşi haritası (sayılar herkese açık, takim_profil_genel RPC), takım adı/künye/açıklama;
   girişliye takım fotoğrafı ve üye künyeleri (uyeler + uye_profil, fotoğraflar "profil-foto" kovasında imzalı bağlantıyla). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, S = window.Site, A = window.Auth, G = window.GirisAyar;
  var hedef = document.querySelector('[data-takimlar]');
  if (!hedef) return;
  var OZET = 0, IMZA_SN = 300, EN_COK = 6;
  var icSayfa = document.body.getAttribute('data-sayfa') === 'ic-takimlar';
  var veri = null, hazir = {}, kartlar = {};
  var pop = { el: null, no: null, olcek: 1, donus: null, istek: 0 };

  var tam = false;   // üye adlarını görebilen hesap; yalnızca görünüm, yetki veritabanındadır
  var tamSozu = A.profil().then(function (p) { tam = !!p && !p.odul && (p.rol === 'juri' || G.takimTam) && !p.misafir; }, function () { /* bağlantı yok: genel görünüm */ })
    .then(function () { document.body.classList.toggle('takim-tam', tam); });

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
        (hazir[i] === false ? S.cip('hazir') : '') + kartIc(kartlar[i]) + '</li>';
    }
    hedef.innerHTML = h;
    if (pop.el && pop.el.open) metinler();
  }

  // Kartın içi: takımın yüklediği logo, ad, proje, kısa bilgi ve (girişliye) takım fotoğrafı.
  function kartIc(k) {
    if (!k) return '';
    return (k.logo ? '<img class="takim-kart-logo" src="' + S.esc(k.logo) + '" alt="">' : '') +
      (k.ad ? '<p class="takim-kart-ad">' + S.esc(k.ad) + '</p>' : '') + (k.proje_adi ? '<p class="takim-kart-proje">' + S.esc(k.proje_adi) + '</p>' : '') +
      (k.aciklama ? '<p class="takim-kart-bilgi">' + S.esc(k.aciklama) + '</p>' : '') + (k.foto ? '<img class="takim-kart-foto" src="' + S.esc(k.foto) + '" alt="">' : '');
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
    pop.el.querySelector('#ts-oran').textContent = I.yuzde(Math.round(pop.olcek * 100));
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
    var d = pop.el, sayfa = tam && (ne === 'sayfa' || pop.no === OZET);
    pop.sekme = sayfa ? 'sayfa' : 'profil';
    d.querySelector('.ts-sekmeler').hidden = pop.no === OZET || !tam;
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
  var projeSozu = null, ekranImza = {};
  function proje() {   // herkese açık: proje adı, künye, ekran görüntüleri
    if (!projeSozu) projeSozu = A.istemci().then(function (c) { return c.rpc('takim_proje_genel').then(function (r) {
      if (r.error) throw r.error;
      var m = { c: c }; (r.data || []).forEach(function (x) { m[x.takim_no] = x; }); return m;
    }); });
    projeSozu.catch(function () { projeSozu = null; });
    return projeSozu;
  }
  function projeHtml(p) {
    if (!p || !(p.proje_adi || p.ozet || p.araclar || p.oyun || p.ekranlar.length)) return '';
    var arac = (p.araclar || '').split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean);
    return '<section class="proje" aria-labelledby="proje-b"><h3 id="proje-b">' + S.esc(t('takimlar.proje')) + '</h3>' +
      (p.proje_adi || p.ozet || arac.length || p.oyun ? '<div class="kart proje-kunye">' + (p.proje_adi ? '<h4>' + S.esc(p.proje_adi) + '</h4>' : '') + (p.ozet ? '<p>' + S.esc(p.ozet) + '</p>' : '') +
        (arac.length ? '<p class="proje-et">' + S.esc(t('takimlar.araclar')) + '</p><ul class="kriter-cipler">' + arac.map(function (x) { return '<li class="cip">' + S.esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (p.oyun ? '<p><a class="dugme dugme-kucuk" href="' + S.esc(S.guvenliUrl(p.oyun)) + '" target="_blank" rel="noopener noreferrer">' + S.esc(t('takimlar.oyun')) + '<span class="gizli"> ' + S.esc(t('genel.yeni-sekme')) + '</span></a></p>' : '') + '</div>' : '') +
      (p.ekranlar.length ? '<ul class="galeri" aria-label="' + S.esc(t('profil.ekran')) + '">' + p.ekranlar.map(function (e, i) {
        return '<li><button type="button" data-ekran="' + i + '" aria-label="' + (i + 1) + ' / ' + p.ekranlar.length + (e.aciklama ? ', ' + S.esc(e.aciklama) : '') + '"></button>' + (e.aciklama ? '<p>' + S.esc(e.aciklama) + '</p>' : '') + '</li>';
      }).join('') + '</ul>' : '') + '</section>';
  }
  function galeriYukle(kutu, c, l) {
    var eksik = l.filter(function (e) { return !ekranImza[e.yol]; }).map(function (e) { return e.yol; });
    (eksik.length ? c.storage.from('takim-ekran').createSignedUrls(eksik, 3600) : Promise.resolve({ data: [] })).then(function (r) {
      (r.data || []).forEach(function (x) { if (x.signedUrl) ekranImza[x.path] = x.signedUrl; });
      l.forEach(function (e, i) {
        var b = kutu.querySelector('[data-ekran="' + i + '"]');
        if (!b || !ekranImza[e.yol]) return;
        var img = new Image(); img.alt = ''; img.loading = 'lazy'; img.src = ekranImza[e.yol]; b.innerHTML = ''; b.appendChild(img);
        b.onclick = function () { buyut(l, i, b); };
      });
    });
  }
  /* Büyütülmüş görüntü: oklar, ok tuşları ve kaydırma ile gezilir. */
  function buyut(l, i, donus) {
    var d = document.createElement('dialog'), x0 = null;
    d.className = 'modal galeri-buyuk';
    d.setAttribute('aria-label', t('profil.ekran'));
    d.innerHTML = '<button type="button" class="kapat" data-k aria-label="' + S.esc(t('genel.kapat')) + '">×</button><img alt=""><div><button type="button" class="kapat" data-y="-1" aria-label="' + S.esc(t('takimlar.onceki')) + '">‹</button><p aria-live="polite"></p><button type="button" class="kapat" data-y="1" aria-label="' + S.esc(t('takimlar.sonraki')) + '">›</button></div>';
    function goster(n) {
      i = (n + l.length) % l.length;
      var im = d.querySelector('img'); im.src = ekranImza[l[i].yol] || ''; im.alt = l[i].aciklama || t('profil.ekran') + ' ' + (i + 1);
      d.querySelector('p').textContent = (i + 1) + ' / ' + l.length + (l[i].aciklama ? ' · ' + l[i].aciklama : '');
    }
    d.addEventListener('click', function (e) { var y = e.target.closest('[data-y]'); if (y) goster(i + Number(y.getAttribute('data-y'))); else if (e.target === d || e.target.closest('[data-k]')) d.close(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') goster(i - 1); else if (e.key === 'ArrowRight') goster(i + 1); });
    d.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    d.addEventListener('touchend', function (e) { if (x0 === null) return; var f = e.changedTouches[0].clientX - x0; if (Math.abs(f) > 45) goster(i + (f < 0 ? 1 : -1)); });
    d.addEventListener('close', function () { d.remove(); if (document.contains(donus)) donus.focus(); });
    document.body.appendChild(d); goster(i); d.showModal();
  }
  function giris() {   // girişliye: takım profili, üye listesi ve üye profilleri
    if (!tam) return Promise.resolve(null);
    if (!girisSozu) girisSozu = A.profil().then(function (p) {
      if (!p) return null;
      return A.istemci().then(function (c) {
        return Promise.all([c.from('takim_profil').select('*'), c.from('uyeler').select('takim_no,ad,unvan'), c.from('uye_profil').select('*'), c, p]);
      }).then(function (r) {
        if (r[0].error || r[1].error || r[2].error) throw (r[0].error || r[1].error || r[2].error);
        return { takim: r[0].data, uyeler: r[1].data, uye: r[2].data, c: r[3], benim: r[4].rol === 'takim' && !r[4].misafir ? r[4].takim_no : null };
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
  function kod(unvan) { if (unvan === 'Koordinatör') return 'DR'; var m = /^(DR|YL|L|K12)\b/.exec(unvan || ''); return m ? m[1] : 'diger'; }
  function statu(unvan) {   // "YL · Takım Lideri" → dile göre
    var ad = { en: { 'Lisans': 'Undergraduate', 'Genç Kâşif': 'Young Explorer', 'Takım Üyesi': 'Team Member', 'YL mezunu': 'MSc graduate', 'Organizatör': 'Organizer' },
      fr: { 'Lisans': 'Premier cycle', 'Genç Kâşif': 'Jeune Explorateur', 'Takım Üyesi': 'Membre de l’équipe', 'YL mezunu': 'Diplômé de maîtrise', 'Organizatör': 'Organisation' } }[I.dil] || {};
    ad['Koordinatör'] = t('takimlar.h-dr'); ad['Takım Lideri'] = t('takimlar.h-yl');
    return (unvan || '').split(' · ').map(function (p) { return ad[p] || p; }).join(' · ');
  }

  function lider(u) { return /Takım Lideri/.test(u.unvan || ''); }

  /* SVG hiyerarşi: takım → Koordinatör (DR) → Takım lideri → L / K12 / diğer.
     Girişliye DR ve lider adları düğümün içinde; girişsize yalnızca sayılar (takim_profil_genel). */
  function harita(g, uyeler) {
    var dr, ld, sayi, drEtiket = t('takimlar.h-dr');
    if (uyeler) {
      dr = uyeler.filter(function (u) { return kod(u.unvan) === 'DR'; }).map(function (u) { return u.ad; });
      ld = uyeler.filter(function (u) { return kod(u.unvan) !== 'DR' && lider(u); }).map(function (u) { return u.ad; });
      sayi = { L: 0, K12: 0, diger: 0 };
      uyeler.forEach(function (u) { var k = kod(u.unvan); if (k !== 'DR' && !lider(u)) sayi[k === 'YL' ? 'diger' : k]++; });
    } else {
      dr = g ? g.dr : 0; ld = g ? g.yl : 0;
      sayi = { L: g ? g.l : 0, K12: g ? g.k12 : 0, diger: g ? g.diger : 0 };
    }
    var alt = [['L', t('takimlar.h-l')], ['K12', t('takimlar.h-k12')], ['diger', t('takimlar.h-diger')]].filter(function (x) { return sayi[x[0]]; });
    var W = 640, x0 = W / 2, y = 4, govde = '', cizgi = '';
    function satirlar(v) { return Array.isArray(v) ? (v.length ? v : ['—']) : [String(v)]; }
    function dugum(x, yy, w, etiket, ic, vurgu, adli) {
      var hh = 32 + ic.length * 17;
      govde += '<g class="h-dugum' + (vurgu ? ' vurgu' : '') + '"><rect x="' + (x - w / 2) + '" y="' + yy + '" width="' + w + '" height="' + hh + '" rx="10"/>' +
        '<text x="' + x + '" y="' + (yy + 20) + '">' + S.esc(etiket) + '</text>' +
        ic.map(function (s, i) { return '<text class="' + (adli ? 'h-ad' : 'h-sayi') + '" x="' + x + '" y="' + (yy + 37 + i * 17) + '">' + S.esc(s) + '</text>'; }).join('') + '</g>';
      return hh;
    }
    function bag(x1, y1, x2, y2) { cizgi += '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + y2) / 2 + ' ' + x2 + ' ' + (y1 + y2) / 2 + ' ' + x2 + ' ' + y2 + '"/>'; }
    var adli = Array.isArray(dr);
    var h1 = dugum(x0, y, 220, ad(pop.no), [], true); y += h1 + 26; bag(x0, y - 26, x0, y);
    var h2 = dugum(x0, y, 300, drEtiket, satirlar(dr), false, adli); y += h2 + 26; bag(x0, y - 26, x0, y);
    var h3 = dugum(x0, y, 300, t('takimlar.h-yl'), satirlar(ld), false, adli); y += h3;
    if (alt.length) {
      var xs = alt.map(function (_, i) { return alt.length === 1 ? x0 : 100 + i * (W - 200) / (alt.length - 1); });
      xs.forEach(function (x) { bag(x0, y, x, y + 26); });
      y += 26;
      var hm = 0;
      alt.forEach(function (a, i) { hm = Math.max(hm, dugum(xs[i], y, 170, a[1], [String(sayi[a[0]])])); });
      y += hm;
    }
    var etiket = t('takimlar.harita') + ': ' + drEtiket + ' ' + (adli ? dr.join(', ') || '—' : dr) + '; ' +
      t('takimlar.h-yl') + ' ' + (adli ? ld.join(', ') || '—' : ld) + alt.map(function (a) { return '; ' + a[1] + ' ' + sayi[a[0]]; }).join('');
    return '<figure class="takim-harita"><svg viewBox="0 0 ' + W + ' ' + (y + 4) + '" role="img" aria-label="' + S.esc(etiket) + '"><g class="h-cizgi">' + cizgi + '</g>' + govde + '</svg></figure>';
  }

  // Proje ekibi: en üstte proje direktörü ve proje yöneticisi, altında Faz 0–7 blokları (her blokta önce faz lideri); fazı seçilmemiş öğrenciler en sonda.
  function yonetici(u) { return kod(u.unvan) === 'DR' || lider(u); }
  function ekip(uyeler, up) {
    var gr = {}, yon = uyeler.filter(yonetici).sort(function (a, b) { return (kod(a.unvan) === 'DR' ? 0 : 1) - (kod(b.unvan) === 'DR' ? 0 : 1); });
    return (yon.length ? '<section class="faz-blok faz-blok--yonetim"><h4><span class="faz-no">' + S.esc(t('takimlar.yonetim')) + '</span></h4><ul class="uye-kunyeler">' + yon.map(function (u) { return uyeKart(u, up[u.ad] || {}); }).join('') + '</ul></section>' : '') + fazlar();
    function fazlar() {
    uyeler.forEach(function (u) { if (yonetici(u) && !(up[u.ad] || {}).faz) return; var f = (up[u.ad] || {}).faz; f = /^[0-7]$/.test(f || '') ? f : '-'; (gr[f] = gr[f] || []).push(u); });
    var sira = ['0', '1', '2', '3', '4', '5', '6', '7'].concat(gr['-'] ? ['-'] : []);
    return sira.map(function (f) {
      var l = (gr[f] || []).slice().sort(function (a, b) { return ((up[b.ad] || {}).faz_lideri ? 1 : 0) - ((up[a.ad] || {}).faz_lideri ? 1 : 0); });
      var bas = f === '-' ? t('takimlar.faz-yok') : t('takimlar.faz') + ' ' + f;
      return '<section class="faz-blok' + (l.length ? '' : ' bos') + '"><h4><span class="faz-no">' + S.esc(bas) + '</span>' +
        (l.length ? ' <span class="faz-sayi">' + l.length + '</span>' : '') + '</h4>' +
        (l.length ? '<ul class="uye-kunyeler">' + l.map(function (u) { return uyeKart(u, up[u.ad] || {}); }).join('') + '</ul>'
          : '<p class="soluk-metin kucuk">' + S.esc(t('takimlar.faz-bos')) + '</p>') + '</section>';
    }).join('');
    }
  }
  // Üye kartı jüri kartıyla aynı yapıdadır (juri.js): düğmeye basınca seçilen bölüm kartın içinde açılır.
  var kartNo = 0;
  function uyeKart(u, p) {
    var id = 'uk-' + (++kartNo), bag = S.simgeBaglar([p.web, p.linkedin, p.instagram], u.ad);
    var l = [[t('takimlar.tanitim'), p.tanitim], [t('takimlar.egitim'), p.egitim], [t('takimlar.neden-faz'), p.neden_faz], [t('takimlar.ogrenim'), p.ogrenim]].filter(function (x) { return x[1]; });
    return '<li class="kart juri-kart uye-kart' + (p.faz_lideri ? ' lider' : '') + '"><div class="juri-ust"><div class="juri-foto" data-ad="' + S.esc(u.ad) + '" data-foto="' + S.esc(p.foto || '') + '"><span aria-hidden="true">' + S.esc(basHarf(u.ad)) + '</span></div>' +
      '<div><p class="juri-konum">' + S.esc(statu(u.unvan)) + '</p><h5>' + S.esc(u.ad) + '</h5>' + (p.faz_lideri ? '<span class="cip cip--tamam">' + S.esc(t('takimlar.faz-lideri')) + '</span>' : '') + '</div></div>' +
      (l.length ? '<div class="juri-dugmeler">' + l.map(function (x, i) { return '<button type="button" data-ub aria-expanded="false" aria-controls="' + id + '-' + i + '" aria-label="' + S.esc(x[0] + ': ' + u.ad) + '">' + S.esc(x[0]) + '</button>'; }).join('') + '</div>' +
        l.map(function (x, i) { return '<div class="juri-metin" id="' + id + '-' + i + '" hidden><p>' + S.esc(x[1]).replace(/\n+/g, '<br>') + '</p></div>'; }).join('') : '') +
      (bag ? '<p class="juri-baglar">' + bag + '</p>' : '') + '</li>';
  }

  function profilCiz() {
    var no = pop.no, sira = pop.istek, kutu = pop.profil;
    kutu.innerHTML = '<p>' + S.esc(t('genel.yukleniyor')) + '</p>';
    Promise.all([genel().catch(function () { return {}; }), giris(), proje().catch(function (e) { console.warn('[takimlar] ' + e.message); return null; }), S.takimKart()]).then(function (r) {
      if (sira !== pop.istek || pop.no !== no) return;
      var g = r[0][no], gi = r[1], tp = gi && gi.takim.filter(function (x) { return x.takim_no === no; })[0];
      var uyeler = gi && gi.uyeler.filter(function (u) { return u.takim_no === no; }).sort(function (a, b) {
        var s = ['DR', 'YL', 'L', 'K12', 'diger']; return s.indexOf(kod(a.unvan)) - s.indexOf(kod(b.unvan)) || a.ad.localeCompare(b.ad, 'tr');
      });
      var logo = (r[3][no] || {}).logo;
      var up = {}; if (gi) gi.uye.forEach(function (x) { if (x.takim_no === no) up[x.ad] = x; });
      var bos = '<p class="soluk-metin">' + S.esc(t('takimlar.henuz')) + '</p>';
      var pr = r[2] && r[2][no] || (g && g.kunye ? { ozet: g.kunye, ekranlar: [] } : null);
      var ust = (g && g.ad ? '<h3 class="takim-adi">' + S.esc(g.ad) + '</h3>' : '') +
        (g && g.mini_aciklama ? '<p class="takim-aciklama">' + S.esc(g.mini_aciklama) + '</p>' : '');
      var h = '<div class="takim-profil"><div class="takim-profil-bas">' + (logo ? '<div class="takim-foto takim-foto--logo"' + S.buyutOz(ad(no) + ': ' + t('profil.takim-logo')) + '><img src="' + S.esc(logo) + '" alt=""></div>' : '') + (tp && tp.foto ? '<div class="takim-foto" data-ad="' + S.esc(ad(no) + ': ' + t('profil.takim-foto')) + '" data-foto="' + S.esc(tp.foto) + '"></div>' : logo ? '' : '<div class="takim-foto"></div>') +
        '<div>' + (ust || bos) + (gi && gi.benim === no ? '<p><a class="dugme dugme-ana dugme-kucuk" href="profil.html#profil-duzen">' + S.esc(t('profil.baslik')) + '</a></p>' : '') + '</div></div>' + projeHtml(pr) + harita(g, uyeler);
      if (gi) h += '<h3>' + S.esc(t('takimlar.ekip')) + '</h3>' + (uyeler.length ? ekip(uyeler, up) : bos);
      kutu.innerHTML = h + '</div>';
      if (pr && pr.ekranlar.length) galeriYukle(kutu, r[2].c, pr.ekranlar);
      if (gi) kutu.querySelectorAll('[data-foto]').forEach(function (el) {
        fotoUrl(gi.c, el.getAttribute('data-foto')).then(function (u) {
          if (!u) return;
          var img = new Image(); img.alt = ''; img.src = u;   // lazy verilmez: sayfaya eklenmemiş görsel hiç yüklenmez
          img.onload = function () {
            var b = el.getAttribute('data-ad'); el.innerHTML = ''; el.appendChild(img);
            el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('data-buyut', b); el.setAttribute('aria-label', t('genel.buyut') + ': ' + b);
          };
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
    var ub = e.target.closest && e.target.closest('[data-ub]');
    if (ub) {
      var acilsin = ub.getAttribute('aria-expanded') !== 'true';
      ub.parentNode.querySelectorAll('[data-ub]').forEach(function (x) {
        var a = x === ub && acilsin;
        x.setAttribute('aria-expanded', String(a)); document.getElementById(x.getAttribute('aria-controls')).hidden = !a;
      });
      return;
    }
    var b = e.target.closest && e.target.closest('[data-takim],[data-ozet]');
    if (b && veri) ac(b.hasAttribute('data-ozet') ? OZET : Number(b.getAttribute('data-takim')), b);
  });

  var hazirSozu = G.url ? fetch(G.url + '/rest/v1/takim_sayfa?select=no,hazir', { headers: { apikey: G.anahtar } })
    .then(function (r) { if (!r.ok) throw new Error('takim_sayfa ' + r.status); return r.json(); })
    .then(function (l) { l.forEach(function (x) { hazir[x.no] = x.hazir; }); ciz(); })
    .catch(function (e) { console.warn('[takimlar] ' + e.message); }) : null;

  Promise.all([S.veri('data/teams.json'), I.hazir, tamSozu]).then(function (r) {
    veri = r[0];
    ciz();
    var m = location.hash.match(/^#(?:takim-(\d{1,2})|(ozet))$/);
    var no = m && (m[2] ? OZET : Number(m[1]));
    if (m && (tam || no !== OZET) && no <= veri.adet && (m[2] || no >= 1)) ac(no);
  }).catch(function (e) { console.warn(e.message); });
  S.takimKart().then(function (m) { kartlar = m; ciz(); });
  document.addEventListener('dil-degisti', ciz);
  void hazirSozu;
})();
