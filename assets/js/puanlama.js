/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Puanlama (puanlama.html): sütunlar takımlar, satırlar kriterler (data/kriterler.json). Jüri yalnızca atandığı kategorilere 1–5 puan verir.
   Yetki ve gizlilik veritabanındadır (juri_kriter_puan: herkes yalnızca kendi puanını okur ve yazar). Ortak jüri hesabı puant.html'e gider.
   Hücreye dokununca 1–5 düğmeleri açılır; bilgisayarda sayı yazılıp Enter'a da basılabilir. Kayıt kendiliğindendir; bağlantı koparsa
   puan sırada bekler ve yeniden denenir. Takım kilidi (juri_takim_kilit) yalnızca o jürinin kendi puanlarını kilitler; veritabanı da reddeder.
   AI değerlendirmesi (juri_ai_oneri; ai-degerlendirme.html'de girilir) salt okunurdur ve hiçbir toplama girmez: tabloda takımın ortalaması, dokununca hepsi; ayrıca o kriterin puan kutusunda. G ve H yazılmaz: siralama() verisinden hesaplanır (alan.js).
   Notlar (juri_not): her kritere puan kutusunda; takıma en üstte (genel) ve her kategorinin üstünde (kriter 0). Takım kilitliyken de yazılabilir.
   Her birinde iki not: özel (metin, yalnızca yazan) ve genel (genel_metin; anahtar açıksa öteki jüriler yazanın adıyla görür, juri_acik_notlar). */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, L = window.Alan, esc = S.esc;
  if (!A.oturumVar()) { location.replace('index.html'); return; }
  var TAKIM = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var c = null, profil = null, tanim = null, puan = {}, bekleyen = {}, gidiyor = false, durum = '', saat = null, deneme = 0, sira = {}, kartlar = {}, secili = null, kilit = {}, oneri = {}, notlar = {}, genelNot = {}, bekNot = {}, kapaliNot = {}, diger = {}, digerSaat = 0, notGidiyor = false, notSaat = 0, notDeneme = 0;
  var tablo = document.getElementById('pl-tablo'), gosterge = document.getElementById('pl-durum'), secici = document.getElementById('pl-secici');
  var dokunma = window.matchMedia('(pointer: coarse)');

  function anahtar(n, k, i) { return n + '|' + k + '|' + i; }
  function benim() { return tanim.kategoriler.filter(function (k) { return profil.alanlar.indexOf(k.id) >= 0; }); }
  function hucre(a) { return tablo.querySelector('[data-a="' + a + '"], [data-not="' + a + '"]'); }   // puan hücresi ya da takım notu düğmesi

  function notVar(a) { return !!((notlar[a] || '') + (genelNot[a] || '')).trim(); }
  function hucreHtml(n, k, x, i) {
    var a = anahtar(n, k.id, i + 1), v = puan[a] || '';
    return '<td class="' + (notVar(a) ? 'notlu' : '') + (diger[a] ? ' digerli' : '') + '"><input type="text" class="pl-hucre' + (v ? ' dolu' : '') + '" data-a="' + a + '" value="' + v + '" inputmode="numeric" maxlength="1" autocomplete="off" tabindex="' + (a === secili ? 0 : -1) + '"' +
      (dokunma.matches || kilit[n] || profil.gozlemci ? ' readonly' : '') + (kilit[n] ? ' aria-disabled="true"' : '') + ' aria-label="' + esc(t('takim.ad') + ' ' + n + ', ' + k.id + (i + 1) + ' ' + I.sec(x.ad)) + '"></td>';
  }
  function notSatir(k) {   // takım notu: k 'genel' (bütün takım) ya da kategori harfi
    return '<tr class="pl-notlar"><th scope="row"><span class="pl-ad">' + S.ikon('kalem') + '<span>' + esc(notBaslik(k)) + '<small>' + esc(k === 'genel' ? t('puanlama.not-butun') : L.ad(k)) + '</small></span></span></th>' + TAKIM.map(function (n) {
      var a = anahtar(n, k, 0);
      return '<td class="' + (diger[a] ? 'digerli' : '') + '"><button type="button" class="pl-not-dugme' + (notVar(a) ? ' dolu' : '') + '" data-not="' + a + '" aria-label="' + esc(notAd(n, a)) + '">' + S.ikon('kalem') + '</button></td>';
    }).join('') + '</tr>';
  }
  function aiPuanlar(n) { return Object.keys(oneri).filter(function (a) { return a.split('|')[0] === String(n) && oneri[a].puan; }).map(function (a) { return oneri[a].puan; }); }
  function aiVar(n) { return Object.keys(oneri).some(function (a) { return a.split('|')[0] === String(n) && oneriDolu(oneri[a]); }); }
  function aiOzet(n) { var l = aiPuanlar(n); return l.length ? L.sayi(l.reduce(function (x, y) { return x + y; }, 0) / l.length) : aiVar(n) ? S.ikon('kivilcim') : '–'; }
  function aiSatir() {
    return '<tr class="pl-notlar pl-ai"><th scope="row"><span class="pl-ad">' + S.ikon('kivilcim') + '<span>' + esc(t('ai.degerlendirmesi')) + '<small>' + esc(t('ai.ortalama')) + '</small></span></span></th>' + TAKIM.map(function (n) {
      return '<td><button type="button" class="pl-not-dugme' + (aiVar(n) ? ' dolu' : '') + '" data-not="' + anahtar(n, 'ai', 0) + '" aria-label="' + esc(t('takim.ad') + ' ' + n + ': ' + t('ai.degerlendirmesi')) + '">' + aiOzet(n) + '</button></td>';
    }).join('') + '</tr>';
  }
  function notBaslik(k) { return (k === 'genel' ? '' : k + ' · ') + t('puanlama.not-genel'); }
  function notAd(n, a) { return t('takim.ad') + ' ' + n + ': ' + notBaslik(a.split('|')[1]) + (notVar(a) ? ' (' + t('puanlama.not-var') + ')' : ''); }
  function hesapSatir(h) {   // G, H: salt okunur
    return '<tr class="pl-grup pl-hesap kat-' + h + '"><th scope="row"><span class="pl-ad">' + L.cip(h) + '<span>' + esc(L.ad(h)) + '</span></span></th>' + TAKIM.map(function (n) {
      var r = sira[n];
      return '<td>' + (r ? '<b>' + L.sayi(L.gh(r)[h.toLowerCase()]) + '</b>' : '–') + '</td>';
    }).join('') + '</tr>';
  }
  function takimBas(n) {   // logo (yoksa takım fotoğrafı), numara, takım adı; takımın profilini yeni sekmede açar
    var k = kartlar[n] || {}, g = k.logo || k.foto;
    return '<a class="pl-takim" href="ic-takimlar.html#takim-' + n + '" target="_blank" rel="noopener"' + (k.ad ? ' title="' + esc(k.ad) + '"' : '') + '><span class="pl-logo">' + (g ? '<img src="' + esc(g) + '" alt="">' : '') + '</span>' +
      '<small>' + esc(t('takim.ad')) + '</small><b>' + n + '</b><span class="pl-takim-ad">' + esc(k.ad || '') + '</span><span class="gizli"> ' + esc(t('genel.yeni-sekme')) + '</span></a>';
  }
  function kilitDugme(n) {
    if (profil.gozlemci) return '';   // gözlemci (juri_yetki.gozlemci) her şeyi görür, puan ve kilit yazamaz; veritabanı da reddeder
    return '<button type="button" class="pl-kilit" data-kilit="' + n + '" aria-pressed="' + !!kilit[n] + '" aria-label="' + esc(t('takim.ad') + ' ' + n + ': ' + (kilit[n] ? t('puanlama.kilit-ac') : t('puanlama.kilitle'))) + '" title="' + esc(kilit[n] ? t('puanlama.kilit-ac') : t('puanlama.kilitle')) + '">' + S.ikon(kilit[n] ? 'kilit' : 'kilit-acik') + '</button>';
  }
  function tabloCiz() {
    tablo.innerHTML = '<thead><tr><th scope="col">' + esc(t('puanlama.kriter')) + '</th>' + TAKIM.map(function (n) {
      return '<th scope="col"' + (kilit[n] ? ' class="pl-kilitli"' : '') + '><div data-takim-bas="' + n + '">' + takimBas(n) + '</div>' + kilitDugme(n) + '</th>';
    }).join('') + '</tr></thead><tbody>' + notSatir('genel') + aiSatir() + '</tbody>' + benim().map(function (k) {
      return '<tbody class="kat-' + k.id + '">' + notSatir(k.id) + '<tr class="pl-grup"><th scope="rowgroup"><span class="pl-ad">' + L.cip(k.id) + '<span>' + esc(L.ad(k.id)) +
        (profil.aiAdina.indexOf(k.id) >= 0 ? '<small>' + esc(t('puanlama.ai-adina')) + '</small>' : '') + '</span></span></th>' + TAKIM.map(function (n) { return '<td data-toplam="' + n + '|' + k.id + '"></td>'; }).join('') + '</tr>' +
        k.kriterler.map(function (x, i) {
          return '<tr><th scope="row"><span class="pl-ad"><b>' + k.id + (i + 1) + '</b><span>' + esc(I.sec(x.ad)) + '</span>' + L.kriterBilgi(x) + '</span></th>' +
            TAKIM.map(function (n) { return hucreHtml(n, k, x, i); }).join('') + '</tr>';
        }).join('') + '</tbody>';
    }).join('') + ['G', 'H'].map(function (h) { return '<tbody class="kat-' + h + '">' + notSatir(h) + hesapSatir(h) + '</tbody>'; }).join('');
  }
  function toplamCiz() {
    var hepsi = 0, var_ = 0;
    benim().forEach(function (k) {
      TAKIM.forEach(function (n) {
        var top = 0;
        k.kriterler.forEach(function (_, i) { var v = puan[anahtar(n, k.id, i + 1)]; hepsi++; if (v) { var_++; top += v; } });
        tablo.querySelector('[data-toplam="' + n + '|' + k.id + '"]').innerHTML = '<b>' + (top || '–') + '</b><small>/' + k.kriterler.length * 5 + '</small>';
      });
    });
    document.getElementById('pl-toplam').innerHTML = '<b>' + var_ + '</b> / ' + hepsi;
    document.getElementById('pl-cubuk').style.width = var_ / hepsi * 100 + '%';
  }
  function durumCiz() {
    gosterge.className = 'pl-durum pl-durum--' + (durum || 'hazir');
    gosterge.textContent = durum === 'gidiyor' ? t('puanlama.kaydediliyor') : durum === 'hata' ? t('puanlama.bekliyor')
      : durum === 'tamam' ? t('puanlama.kaydedildi') + ' ' + saat.toLocaleTimeString(I.yerel(), { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Istanbul' })
      : t('puanlama.otomatik');
  }
  function ciz() { if (!tanim || !profil) return; kapat(); tabloCiz(); toplamCiz(); durumCiz(); }

  /* ---------- Kayıt ---------- */
  function gonder() {
    var k = Object.keys(bekleyen);
    if (gidiyor || !k.length) return;
    var paket = bekleyen;
    bekleyen = {}; gidiyor = true; durum = 'gidiyor'; durumCiz();
    c.from('juri_kriter_puan').upsert(k.map(function (a) { return paket[a]; }), { onConflict: 'juri_id,takim_no,kategori,kriter' })
      .then(function (r) { if (r.error) throw new Error(r.error.message); }).then(function () {
        gidiyor = false; deneme = 0; saat = new Date(); durum = 'tamam'; durumCiz();
        k.forEach(function (a) { var h = hucre(a); if (h && !bekleyen[a]) { h.classList.remove('bekler'); h.classList.add('yazildi'); setTimeout(function () { h.classList.remove('yazildi'); }, 900); } });
        gonder();
      }).catch(function (e) {
        console.warn('[puanlama] ' + e.message);
        if (/juri-kilitli/.test(e.message)) { gidiyor = false; yenile(); return; }   // başka bilgisayarda kilitlenmiş: yeniden denenmez, kayıtlı durum okunur
        gidiyor = false; durum = 'hata'; durumCiz();
        k.forEach(function (a) { if (!bekleyen[a]) bekleyen[a] = paket[a]; });   // arada değişen puan ezilmez
        setTimeout(gonder, Math.min(30000, 2000 * Math.pow(2, deneme++)));
      });
  }
  /* ---------- Notlar: yazma durunca kaydedilir, bağlantı koparsa sırada bekler ---------- */
  function notYaz(a, m, genel) {
    (genel ? genelNot : notlar)[a] = m; bekNot[a] = true;
    var h = hucre(a), dolu = notVar(a);
    if (h.matches('.pl-hucre')) h.parentNode.classList.toggle('notlu', dolu);
    else { h.classList.toggle('dolu', dolu); h.setAttribute('aria-label', notAd(a.split('|')[0], a)); }
    clearTimeout(notSaat); notSaat = setTimeout(notGonder, 700);
  }
  function notGonder() {
    var k = Object.keys(bekNot);
    clearTimeout(notSaat);
    if (notGidiyor || !k.length) return;
    bekNot = {}; notGidiyor = true; durum = 'gidiyor'; durumCiz();
    c.from('juri_not').upsert(k.map(function (a) { var p = a.split('|'); return { takim_no: Number(p[0]), kategori: p[1], kriter: Number(p[2]), metin: (notlar[a] || '').trim(), genel_metin: (genelNot[a] || '').trim(), genel_acik: !kapaliNot[a] }; }), { onConflict: 'juri_id,takim_no,kategori,kriter' })
      .then(function (r) { if (r.error) throw new Error(r.error.message); }).then(function () {
        notGidiyor = false; notDeneme = 0;
        if (Object.keys(bekNot).length) { notGonder(); return; }
        if (!gidiyor && !Object.keys(bekleyen).length) { saat = new Date(); durum = 'tamam'; durumCiz(); }
      }).catch(function (e) {
        console.warn('[puanlama] ' + e.message);
        notGidiyor = false; durum = 'hata'; durumCiz();
        k.forEach(function (a) { bekNot[a] = true; });   // metinler notlar[] ve genelNot[] içinde, en son hâli gider
        notSaat = setTimeout(notGonder, Math.min(30000, 2000 * Math.pow(2, notDeneme++)));
      });
  }
  /* Diğer jürilerin açtığı notlar; kutu açılınca en çok 20 saniyede bir tazelenir */
  function digerHtml(a) {
    return diger[a] ? '<p>' + esc(t('puanlama.not-diger')) + '</p><ul tabindex="0" aria-label="' + esc(t('puanlama.not-diger')) + '">' + diger[a].map(function (x) { return '<li><b>' + esc(x.ad) + '</b>' + esc(x.metin) + '</li>'; }).join('') + '</ul>' : '';
  }
  function digerAl() {
    if (Date.now() - digerSaat < 20000) return Promise.resolve();
    digerSaat = Date.now();
    oneriOku().then(oneriTazele);
    return c.rpc('juri_acik_notlar').then(function (r) {
      if (r.error) { console.warn('[puanlama] ' + r.error.message); return; }
      diger = {};
      r.data.forEach(function (x) { var a = anahtar(x.takim_no, x.kategori, x.kriter); (diger[a] = diger[a] || []).push(x); });
      tablo.querySelectorAll('[data-a], [data-not]').forEach(function (h) { h.parentNode.classList.toggle('digerli', !!diger[h.getAttribute('data-a') || h.getAttribute('data-not')]); });
      var k = !secici.hidden && secici.querySelector('.pl-diger');
      if (k) { k.innerHTML = digerHtml(secici.getAttribute('data-a')); izle(); }
    });
  }
  function oneriOku() {
    return c.from('juri_ai_oneri').select('takim_no,kategori,kriter,puan,gerekce,arti,eksi').then(function (r) {
      if (r.error) { console.warn('[puanlama] ' + r.error.message); return; }
      oneri = {}; r.data.forEach(function (o) { oneri[anahtar(o.takim_no, o.kategori, o.kriter)] = o; });
    });
  }
  function oneriTazele() {   // AI puanı sonradan girilirse satır ve açık kutu yenilenir
    TAKIM.forEach(function (n) { var h = hucre(anahtar(n, 'ai', 0)); if (h) { h.innerHTML = aiOzet(n); h.classList.toggle('dolu', aiVar(n)); } });
    var a = secici.getAttribute('data-a'), k = a && !secici.hidden && secici.querySelector('.pl-ai-liste, .pl-oneri-kap');
    if (!k) return;
    var y = k.matches('.pl-ai-liste') ? aiHtml(a.split('|')[0]) : oneriHtml(a), d = document.createElement('div');
    d.innerHTML = y;
    if (d.innerHTML !== k.innerHTML) { k.innerHTML = y; izle(); }
  }
  function acikYazi(a) { return kapaliNot[a] ? t('puanlama.genel-kapali') : t('puanlama.not-acik'); }
  function notAlan(ad, ne, m, genel, satir) {
    return '<label class="pl-not' + (genel ? ' pl-not--genel' : '') + '"><span>' + S.ikon(genel ? 'takim' : 'kilit') + ' ' + esc(ad) + ' <small' + (genel ? ' class="pl-acik-ne" aria-live="polite"' : '') + '>' + esc(ne) + '</small></span><textarea' + (genel ? ' data-genel' : '') + ' rows="' + satir + '" maxlength="4000" placeholder="' + esc(t('puanlama.not-yaz')) + '">' + esc(m || '') + '</textarea></label>';
  }
  function kilitAl(r) { if (r.error) throw new Error(r.error.message); kilit = {}; r.data.forEach(function (x) { kilit[x.takim_no] = x.kilitli; }); }
  function puanAl(r) { if (r.error) throw new Error(r.error.message); puan = {}; r.data.forEach(function (p) { puan[anahtar(p.takim_no, p.kategori, p.kriter)] = p.puan; }); }
  function oku() { return Promise.all([c.from('juri_kriter_puan').select('takim_no,kategori,kriter,puan'), c.from('juri_takim_kilit').select('takim_no,kilitli')]).then(function (r) { puanAl(r[0]); kilitAl(r[1]); }); }
  function yenile() {
    return oku().then(function () { Object.keys(bekleyen).forEach(function (a) { if (kilit[a.split('|')[0]]) delete bekleyen[a]; else puan[a] = bekleyen[a].puan; }); durum = ''; ciz(); uyar(t('puanlama.kilitli-uyari')); gonder(); })
      .catch(function () { durum = 'hata'; durumCiz(); });
  }
  function uyar(m) { gosterge.className = 'pl-durum pl-durum--kilit'; gosterge.textContent = m; }

  /* ---------- Takım kilidi ---------- */
  function bosSay(n) { var b = 0; benim().forEach(function (k) { k.kriterler.forEach(function (_, i) { if (!puan[anahtar(n, k.id, i + 1)]) b++; }); }); return b; }
  function kilitle(n) {
    var yeni = !kilit[n], bos = bosSay(n), d = tablo.querySelector('[data-kilit="' + n + '"]');
    if (gidiyor || Object.keys(bekleyen).length) { uyar(t('puanlama.kilit-bekle')); return; }   // önce puanlar kaydolsun
    if (yeni && bos && !window.confirm(t('takim.ad') + ' ' + n + ': ' + t('puanlama.kilit-bos').replace('{n}', bos))) return;
    d.disabled = true;
    c.from('juri_takim_kilit').upsert({ takim_no: n, kilitli: yeni }, { onConflict: 'juri_id,takim_no' }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      kilit[n] = yeni; ciz(); uyar(t('takim.ad') + ' ' + n + ': ' + (yeni ? t('puanlama.kilitlendi') : t('puanlama.kilit-acildi')));
    }).catch(function (e) { console.warn('[puanlama] ' + e.message); d.disabled = false; uyar(t('profil.hata')); })
      .then(function () { var y = tablo.querySelector('[data-kilit="' + n + '"]'); if (y) y.focus(); });
  }
  tablo.addEventListener('click', function (e) { var b = e.target.closest('[data-kilit]'); if (b) kilitle(Number(b.getAttribute('data-kilit'))); });

  window.addEventListener('online', function () { gonder(); notGonder(); });
  window.addEventListener('beforeunload', function (e) { if (gidiyor || notGidiyor || Object.keys(bekleyen).length || Object.keys(bekNot).length) { notGonder(); e.preventDefault(); e.returnValue = ''; } });

  function ver(a, v) {   // v: 1–5 ya da null (puan geri alınır, satır silinmez)
    var h = hucre(a), p = a.split('|');
    if (profil.gozlemci) { h.value = puan[a] || ''; return; }
    if (kilit[p[0]]) { h.value = puan[a] || ''; uyar(t('puanlama.kilitli-uyari')); return; }
    h.value = v || ''; h.removeAttribute('aria-invalid');
    if ((puan[a] || null) === v) return;
    puan[a] = v;
    h.classList.toggle('dolu', !!v); h.classList.add('bekler');
    bekleyen[a] = { takim_no: Number(p[0]), kategori: p[1], kriter: Number(p[2]), puan: v };
    toplamCiz(); gonder();
  }

  /* ---------- 1–5 düğmeleri ---------- */
  function oneriDolu(o) { return !!(o && (o.puan || o.gerekce || o.arti || o.eksi)); }
  function oneriAyr(o) {   // yorum; artılar yeşil, eksiler kırmızı
    var liste = function (m, s) { return (m || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<li class="' + s + '">' + esc(x) + '</li>'; }).join(''); };
    return (o.gerekce ? '<p>' + esc(o.gerekce).replace(/\n/g, '<br>') + '</p>' : '') + (o.arti || o.eksi ? '<ul>' + liste(o.arti, 'arti') + liste(o.eksi, 'eksi') + '</ul>' : '');
  }
  function aiHtml(n) {   // takımın bütün AI değerlendirmesi: genel yorum, sonra kategori kategori puan ve yorumlar
    if (!aiVar(n)) return '<p class="pl-ai-yok">' + esc(t('ai.henuz-yok')) + '</p>';
    var g = oneri[anahtar(n, 'genel', 0)];
    return (oneriDolu(g) ? '<div class="pl-ai-genel pl-ai-ne">' + oneriAyr(g) + '</div>' : '') + tanim.kategoriler.map(function (k) {
      var top = 0, l = k.kriterler.map(function (x, i) {
        var o = oneri[anahtar(n, k.id, i + 1)];
        if (!oneriDolu(o)) return '';
        top += o.puan || 0;
        return '<li><p><b>' + k.id + (i + 1) + '</b> ' + esc(I.sec(x.ad)) + (o.puan ? '<b class="pl-ai-puan">' + o.puan + ' / 5</b>' : '') + '</p><div class="pl-ai-ne">' + oneriAyr(o) + '</div></li>';
      }).join('');
      return l ? '<section class="kat-' + k.id + '"><h3>' + L.rozet(k.id) + ' ' + esc(L.ad(k.id)) + (top ? '<b>' + top + ' / ' + k.kriterler.length * 5 + '</b>' : '') + '</h3><ul>' + l + '</ul></section>' : '';
    }).join('');
  }
  function oneriHtml(a) {   // puan kutusunda: AI puanı görünür, yorumu üstüne gelince ya da dokununca açılır
    var o = oneri[a];
    if (!oneriDolu(o)) return '';
    var ayr = oneriAyr(o);
    return '<div class="pl-oneri"' + (ayr ? ' tabindex="0" aria-describedby="pl-gerekce"' : '') + '><span>' + S.ikon('kivilcim') + ' ' + esc(t('puanlama.ai-oneri')) + (o.puan ? ': <b>' + o.puan + '</b> / 5' : '') + '</span>' +
      (ayr ? '<small>' + esc(t('puanlama.ai-gerekce')) + '</small><div class="pl-gerekce" id="pl-gerekce" role="tooltip">' + ayr + '</div>' : '') + '</div>';
  }
  function ac(h) {
    var a = h.getAttribute('data-a') || h.getAttribute('data-not'), v = puan[a] || 0, p = a.split('|'), genel = p[2] === '0', kapali = !genel && kilit[p[0]];
    if (p[1] === 'ai') {
      secici.setAttribute('data-a', a); secici.className = 'pl-secici pl-secici--ai';
      secici.innerHTML = '<div class="pl-secici-ust"><p>' + esc(t('takim.ad') + ' ' + p[0] + ' · ' + t('ai.degerlendirmesi')) + '</p><button type="button" class="pl-kapat" aria-label="' + esc(t('puanlama.kapat')) + '">×</button></div><div class="pl-ai-liste" tabindex="0" role="region" aria-label="' + esc(t('ai.degerlendirmesi')) + '">' + aiHtml(p[0]) + '</div>';
      secici.hidden = false; yerles(h); secici.querySelector('.pl-ai-liste').focus({ preventScroll: true }); digerAl();
      return;
    }
    if (kapali) uyar(t('puanlama.kilitli-uyari'));   // kilitli takımda puan düğmeleri çıkmaz, not yazılabilir
    secici.setAttribute('data-a', a);
    secici.className = 'pl-secici kat-' + p[1];
    secici.innerHTML = '<div class="pl-secici-ust"><p>' + esc(genel ? t('takim.ad') + ' ' + p[0] + ' · ' + notBaslik(p[1]) : h.getAttribute('aria-label')) + '</p><button type="button" class="pl-kapat" aria-label="' + esc(t('puanlama.kapat')) + '">×</button></div>' + (genel || kapali ? '' : '<div class="pl-secenek">' + tanim.olcek.map(function (o) {
      return '<button type="button" data-puan="' + o.puan + '" aria-pressed="' + (o.puan === v) + '"' + (profil.gozlemci ? ' disabled' : '') + '><b>' + o.puan + '</b><span>' + esc(I.sec(o.ad)) + '</span></button>';
    }).join('') + '</div>' + (v ? '<button type="button" class="pl-geri" data-puan="0">' + esc(t('puanlama.geri-al')) + '</button>' : '') + '<div class="pl-oneri-kap">' + oneriHtml(a) + '</div>') +
      notAlan(t('puanlama.ozel'), t('puanlama.ozel-ne'), notlar[a], false, genel ? 3 : 2) + (profil.gozlemci ? '' : notAlan(t('puanlama.genel'), acikYazi(a), genelNot[a], true, genel ? 3 : 2) +
      '<button type="button" class="pl-acik" role="switch" aria-checked="' + !kapaliNot[a] + '"><i aria-hidden="true"></i>' + esc(t('puanlama.not-goster')) + '</button>') + '<div class="pl-diger">' + digerHtml(a) + '</div>';
    secici.hidden = false;
    yerles(h);
    if (genel) secici.querySelector('textarea').focus();
    digerAl();
  }
  function yerles(h) {   // telefonda ekranın altında (CSS), bilgisayarda hücrenin altında
    if (window.innerWidth < 700) { secici.style.left = secici.style.top = ''; return; }
    secici.classList.add('olc');   // gerekçe açıkken de ekrana sığacak yer
    var r = h.getBoundingClientRect(), b = secici.getBoundingClientRect();
    secici.classList.remove('olc');
    secici.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)) + 'px';
    var ust = document.querySelector('.bas').getBoundingClientRect().bottom + 6, son = window.innerHeight - 8 - b.height;   // kutu üst menünün altında kalmasın
    secici.style.top = Math.max(8, r.bottom + 6 <= son ? Math.max(ust, r.bottom + 6) : Math.min(Math.max(ust, r.top - 6 - b.height), Math.max(ust, son))) + 'px';
  }
  function kapat() { secici.hidden = true; secici.removeAttribute('data-a'); }

  function odakla(h) {
    if (!h) return;
    var o = secili && hucre(secili);
    if (o) o.tabIndex = -1;
    secili = h.getAttribute('data-a'); h.tabIndex = 0; h.focus();
  }
  function komsu(h, dx, dy) {
    var td = h.closest('td'), tr = td.parentNode, i = Array.prototype.indexOf.call(tr.children, td) + dx;
    if (dy) { var l = Array.prototype.filter.call(tablo.querySelectorAll('tr'), function (x) { return x.querySelector('.pl-hucre'); }); tr = l[l.indexOf(tr) + dy]; }
    return tr && tr.children[i] && tr.children[i].querySelector('.pl-hucre');
  }
  tablo.addEventListener('focusin', function (e) {
    if (!e.target.matches('.pl-hucre')) return;
    if (secili !== e.target.getAttribute('data-a')) odakla(e.target);
    if (!dokunma.matches) e.target.select();
    if (secici.getAttribute('data-a') !== secili) kapat();
  });
  tablo.addEventListener('click', function (e) { var h = e.target.closest('.pl-hucre, [data-not]'); if (h) ac(h); });
  secici.addEventListener('input', function (e) { if (e.target.matches('textarea')) notYaz(secici.getAttribute('data-a'), e.target.value, e.target.hasAttribute('data-genel')); });
  secici.addEventListener('focusout', function (e) { if (e.target.matches('textarea')) notGonder(); });
  tablo.addEventListener('input', function (e) {
    var h = e.target, v = h.value.trim();
    if (!h.matches('.pl-hucre')) return;
    if (v === '' || /^[1-5]$/.test(v)) { ver(h.getAttribute('data-a'), v ? Number(v) : null); kapat(); h.select(); }
    else { h.setAttribute('aria-invalid', 'true'); h.select(); }
  });
  tablo.addEventListener('focusout', function (e) { if (e.target.matches('.pl-hucre[aria-invalid]')) { e.target.value = puan[e.target.getAttribute('data-a')] || ''; e.target.removeAttribute('aria-invalid'); } });
  tablo.addEventListener('keydown', function (e) {
    var h = e.target, yon = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], Enter: [0, 1] }[e.key];
    if (!h.matches('.pl-hucre')) return;
    if (e.key === ' ') { e.preventDefault(); ac(h); return; }
    if (!yon || h.hasAttribute('aria-invalid')) return;
    e.preventDefault(); kapat(); odakla(komsu(h, yon[0], yon[1]));   // Enter: puan zaten kayıtta, alttaki kritere geçer
  });
  secici.addEventListener('click', function (e) {
    var b = e.target.closest('[data-puan]'), a = secici.getAttribute('data-a');
    if (e.target.closest('.pl-kapat')) { kapat(); don(a); return; }
    var g = e.target.closest('.pl-acik');
    if (g) {
      kapaliNot[a] = !kapaliNot[a]; bekNot[a] = true;
      g.setAttribute('aria-checked', String(!kapaliNot[a])); secici.querySelector('.pl-acik-ne').textContent = acikYazi(a);
      notGonder(); return;
    }
    if (!b || !a) return;
    ver(a, Number(b.getAttribute('data-puan')) || null);
    kapat(); odakla(hucre(a));
  });
  document.addEventListener('click', function (e) { if (!secici.hidden && !secici.contains(e.target) && !(e.target.closest && e.target.closest('.pl-hucre, [data-not]'))) kapat(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !secici.hidden) { var a = secici.getAttribute('data-a'); kapat(); don(a); } });
  function don(a) { var h = hucre(a); if (h.matches('.pl-hucre')) odakla(h); else h.focus(); }
  function izle() { var h = !secici.hidden && hucre(secici.getAttribute('data-a')); if (h) yerles(h); }   // kayınca kutu hücreyi izler
  document.querySelector('.pl-kap').addEventListener('scroll', izle, { passive: true });
  window.addEventListener('scroll', izle, { passive: true });
  window.addEventListener('resize', izle);

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    profil = r[0];
    if (!profil || profil.rol !== 'juri' || profil.misafir) { location.replace(profil ? 'panel.html' : 'index.html'); return null; }
    if (!profil.juriNo) { location.replace('puant.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/kriterler.json')]).then(function (x) {
      c = x[0]; tanim = x[1];
      return Promise.all([oku(), c.rpc('siralama'), oneriOku(), c.from('juri_not').select('takim_no,kategori,kriter,metin,genel_metin,genel_acik')]);
    }).then(function (y) {
      if (y[1].error) console.warn('[puanlama] ' + y[1].error.message); else y[1].data.forEach(function (s) { sira[s.takim_no] = s; });
      if (y[3].error) throw new Error(y[3].error.message);   // okunamayan notun üstüne yazılmasın
      y[3].data.forEach(function (x) { var a = anahtar(x.takim_no, x.kategori, x.kriter); notlar[a] = x.metin; genelNot[a] = x.genel_metin; kapaliNot[a] = !x.genel_acik; });
      secili = anahtar(1, benim()[0].id, 1);
      ciz(); digerAl();
      document.body.classList.add('puant-tamam');
      S.takimKart().then(function (m) {
        kartlar = m;
        tablo.querySelectorAll('[data-takim-bas]').forEach(function (h) { h.innerHTML = takimBas(Number(h.getAttribute('data-takim-bas'))); });
      });
    });
  }).catch(function (e) {
    console.warn('[puanlama] ' + e.message);
    I.hazir.then(function () { document.querySelector('.pl-kap').innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; document.body.classList.add('puant-tamam'); });
  });
  document.addEventListener('dil-degisti', ciz);
})();
