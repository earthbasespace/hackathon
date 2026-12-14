/* Geri bildirim: yalnızca girişliyken. Sağ altta her sayfada düğme, ana sayfada (ic.html) ayrıca kutu; ikisi de aynı form.
   Hesabı, zamanı ve günlük sınırı veritabanı belirler; okuma yetkisi de oradadır (supabase/migrations). Yetkili hesap formu değil, ana sayfada listeyi görür.
   Öbür hesaplar ana sayfada kendi gönderdiklerini görür, düzenler ve siler. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site;
  var EN_COK = 1000, GUNLUK = 10, DEPO = 'ayussu-geri';   // bu cihazdan günde en çok 10 mesaj
  var profil = null, adet = 0, uyeler = {}, dugme = null, pop = null, formlar = [];
  if (document.body.getAttribute('data-sayfa') === 'giris') return;

  function gonderilen() {
    try { return JSON.parse(localStorage.getItem(DEPO) || '[]').filter(function (z) { return Date.now() - z < 864e5; }); } catch (e) { return []; }
  }
  function kaydet() { try { localStorage.setItem(DEPO, JSON.stringify(gonderilen().concat(Date.now()))); } catch (e) { /* yok say */ } }

  /* ---------- Form (pop-up ve ana sayfadaki kutu) ---------- */
  function formKur(hedef, on) {
    var f = { sonuc: null, gidiyor: false };
    hedef.innerHTML = '<form class="form gb-form" novalidate><div class="gb-kim"><div><label for="' + on + '-takim"></label><select id="' + on + '-takim" required></select></div>' +
      '<div><label for="' + on + '-ad"></label><select id="' + on + '-ad" required></select><input id="' + on + '-adyaz" type="text" maxlength="80" autocomplete="name" hidden></div></div>' +
      '<label for="' + on + '-mesaj"></label><textarea id="' + on + '-mesaj" rows="5" maxlength="' + EN_COK + '" aria-describedby="' + on + '-sayac" required></textarea>' +
      '<p class="alan-not" id="' + on + '-sayac"></p><p class="form-mesaj" role="status"></p><div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"></button>' +
      '<button type="button" class="dugme gb-vazgec" hidden></button></div></form>';
    var form = hedef.firstChild, sec = form.querySelectorAll('select'), takim = sec[0], adSec = sec[1], adYaz = form.querySelector('input[type=text]'), alan = form.querySelector('textarea');
    /* Takım seçiliyse ad o takımın listesinden seçilir; jüri / organizatörde (ya da liste yoksa) yazılır. */
    function liste() { return uyeler[takim.value] || []; }
    function ad() { return liste().length ? adSec : adYaz; }
    function adlar() {
      var l = liste(), once = adSec.value;
      adSec.innerHTML = '<option value=""></option>' + l.map(function (a) { return '<option>' + S.esc(a) + '</option>'; }).join('');
      if (l.indexOf(once) >= 0) adSec.value = once;
      adSec.hidden = !l.length; adSec.required = !!l.length;
      adYaz.hidden = !!l.length; adYaz.required = !l.length;
      form.querySelectorAll('label')[1].htmlFor = ad().id;
      f.ciz && f.ciz();
    }
    takim.addEventListener('change', adlar);
    var h = '<option value=""></option>';
    for (var i = 1; i <= adet; i++) h += '<option value="' + i + '"></option>';
    if (profil.rol === 'takim' && profil.takim_no > adet) h += '<option value="' + profil.takim_no + '"></option>';   // tanıtım takımı
    takim.innerHTML = h + '<option value="juri"></option>';
    takim.value = profil.rol === 'takim' ? String(profil.takim_no) : 'juri';
    /* Düzenleme: form seçilen geri bildirimle dolar, düğme "Kaydet" olur. */
    f.duzenle = function (g) {
      f.id = g.id; f.sonuc = null;
      takim.value = g.secilen_takim ? String(g.secilen_takim) : 'juri';
      adlar();
      ad().value = g.ad;
      alan.value = g.mesaj;
      f.ciz();
      form.scrollIntoView({ block: 'center' });
      alan.focus();
    };
    function bitir() { f.id = null; alan.value = ''; f.ciz(); }
    form.querySelector('.gb-vazgec').addEventListener('click', function () { bitir(); f.sonuc = null; f.ciz(); });
    f.ilk = function () { (takim.value ? ad() : takim).focus(); };
    f.temizle = function () { f.sonuc = null; f.ciz(); };
    f.birak = function () { f.id = null; alan.value = ''; f.sonuc = null; f.ciz(); };
    f.ciz = function () {
      var e = form.querySelectorAll('label'), m = form.querySelector('.form-mesaj'), d = form.querySelector('[type=submit]');
      e[0].textContent = t('geri.takim'); e[1].textContent = t('geri.ad'); e[2].textContent = t('geri.etiket');
      Array.prototype.forEach.call(takim.options, function (o) {
        o.textContent = !o.value ? t('geri.takim-sec') : o.value === 'juri' ? t('panel.juri') : t('takim.ad') + ' ' + o.value;
      });
      adSec.options[0].textContent = t('geri.ad-sec');
      d.textContent = f.id ? t('geri.kaydet') : t('geri.gonder'); d.disabled = f.gidiyor;
      var v = form.querySelector('.gb-vazgec');
      v.hidden = !f.id; v.textContent = t('geri.vazgec');
      form.querySelector('.alan-not').textContent = alan.value.length + ' / ' + EN_COK;
      m.className = 'form-mesaj' + (f.sonuc === 'tamam' || f.sonuc === 'kaydedildi' ? ' form-mesaj--tamam' : '');
      m.textContent = !f.sonuc ? '' : f.sonuc === 'tamam' ? t('geri.tamam') : f.sonuc === 'kaydedildi' ? t('geri.kaydedildi') : f.sonuc === 'eksik' ? t('geri.eksik') : f.sonuc === 'sinir' ? t('geri.sinir') : t('geri.hata');
    };
    form.addEventListener('input', f.temizle);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.gidiyor) return;
      var kim = ad().value.trim(), mesaj = alan.value.trim();
      var eksik = !takim.value ? takim : kim.length < 2 ? ad() : !mesaj ? alan : null;
      if (eksik) { f.sonuc = 'eksik'; f.ciz(); eksik.focus(); return; }
      if (!f.id && gonderilen().length >= GUNLUK) { f.sonuc = 'sinir'; f.ciz(); return; }
      f.gidiyor = true; f.sonuc = null; f.ciz();
      var v = { ad: kim, secilen_takim: takim.value === 'juri' ? null : Number(takim.value), mesaj: mesaj }, id = f.id;
      A.istemci().then(function (c) {
        return id ? c.from('geri_bildirim').update(v, { count: 'exact' }).eq('id', id) : c.from('geri_bildirim').insert(v);
      }).then(function (r) {
        if (r.error) throw new Error(/gunluk-sinir/.test(r.error.message) ? 'sinir' : r.error.message);
        if (id && r.count === 0) throw new Error('bulunamadı');
        if (!id) kaydet();
        bitir();
        f.sonuc = id ? 'kaydedildi' : 'tamam';
        benimAl();
      }).catch(function (er) { f.sonuc = er.message === 'sinir' ? 'sinir' : 'hata'; console.warn('[geri-bildirim] ' + er.message); })
        .then(function () { f.gidiyor = false; f.ciz(); });
    });
    adlar();
    f.ciz();
    formlar.push(f);
    return f;
  }

  function popAc() {
    if (!pop) {
      pop = document.createElement('dialog');
      pop.className = 'modal metin-modal';
      pop.setAttribute('aria-labelledby', 'gb-baslik');
      pop.innerHTML = '<div class="modal-ic"><div class="modal-bas"><h2 id="gb-baslik"></h2><button type="button" class="kapat">×</button></div><div class="modal-govde"></div></div>';
      document.body.appendChild(pop);
      pop.form = formKur(pop.querySelector('.modal-govde'), 'gb');
      pop.querySelector('.kapat').addEventListener('click', function () { pop.close(); });
      pop.addEventListener('click', function (e) { if (e.target === pop) pop.close(); });
      pop.addEventListener('close', function () { pop.form.temizle(); if (dugme) dugme.focus(); });
    }
    metinler();
    pop.showModal();
    pop.form.ilk();
  }

  function metinler() {
    if (dugme) dugme.textContent = t('geri.dugme');
    if (pop) { pop.querySelector('h2').textContent = t('geri.baslik'); pop.querySelector('.kapat').setAttribute('aria-label', t('genel.kapat')); }
    formlar.forEach(function (f) { f.ciz(); });
    listeCiz();
    benimCiz();
  }

  /* ---------- Okuma listesi (ic.html, yalnızca yetkili hesap; yeniden eskiye, en çok 500) ---------- */
  var liste = null, listeHata = false;
  function adi(no) { return no ? t('takim.ad') + ' ' + no : t('panel.juri'); }
  function listeCiz() {
    var hedef = document.getElementById('gl-liste');
    if (!hedef || !profil || !profil.geriOkur) return;
    var durum = document.getElementById('gl-durum');
    document.getElementById('geri-bildirimler').hidden = false;
    durum.textContent = listeHata ? t('giris.hata-ag') : !liste ? t('genel.yukleniyor') : liste.length ? '' : t('geri.yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (liste || []).map(function (g) {
      var zaman = new Date(g.zaman).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(g.ad) + '</strong> · ' + S.esc(zaman) +
        (g.secilen_takim !== g.takim_no ? ' · ' + S.esc(t('geri.hesap')) + ': ' + S.esc(adi(g.takim_no)) : '') + '</p><p class="gb-metin">' + S.esc(g.mesaj) + '</p></li>';
    }).join('');
  }
  function listeAl() {
    listeCiz();
    A.istemci().then(function (c) { return c.from('geri_bildirim').select('takim_no,secilen_takim,ad,mesaj,zaman').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); liste = r.data; listeHata = false; })
      .catch(function (e) { listeHata = true; console.warn('[geri-bildirim] ' + e.message); }).then(listeCiz);
  }

  /* ---------- Kendi gönderdiklerim (ic.html): düzenle, sil ---------- */
  var benim = null, benimHata = false, kutuForm = null;
  function zamanYaz(z) {
    return new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  function benimCiz() {
    var hedef = document.getElementById('gk-liste');
    if (!hedef || !kutuForm) return;
    document.getElementById('gk-liste-b').textContent = t('geri.benim');
    var durum = document.getElementById('gk-durum');
    durum.textContent = benimHata ? t('giris.hata-ag') : !benim ? t('genel.yukleniyor') : benim.length ? '' : t('geri.benim-yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (benim || []).map(function (g, i) {
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(g.ad) + '</strong> · ' + S.esc(zamanYaz(g.zaman)) +
        (g.duzenlendi ? ' · ' + S.esc(t('geri.duzenlendi')) : '') + '</p><p class="gb-metin">' + S.esc(g.mesaj) + '</p>' +
        '<p class="gb-islem"><button type="button" class="dugme dugme-kucuk" data-duzenle="' + i + '">' + S.esc(t('geri.duzenle')) + '</button>' +
        '<button type="button" class="dugme dugme-kucuk gb-sil" data-sil="' + i + '">' + S.esc(t('geri.sil')) + '</button></p></li>';
    }).join('');
  }
  function benimAl() {
    if (!kutuForm) return;
    A.istemci().then(function (c) { return c.from('geri_bildirim').select('id,secilen_takim,ad,mesaj,zaman,duzenlendi').order('zaman', { ascending: false }).limit(200); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); benim = r.data; benimHata = false; })
      .catch(function (e) { benimHata = true; console.warn('[geri-bildirim] ' + e.message); }).then(benimCiz);
  }
  function benimTikla(e) {
    var b = e.target.closest('button');
    if (!b || !benim) return;
    if (b.hasAttribute('data-duzenle')) { kutuForm.duzenle(benim[Number(b.getAttribute('data-duzenle'))]); return; }
    var g = benim[Number(b.getAttribute('data-sil'))];
    if (!g || !window.confirm(t('geri.sil-onay'))) return;
    b.disabled = true;
    A.istemci().then(function (c) { return c.from('geri_bildirim').delete({ count: 'exact' }).eq('id', g.id); }).then(function (r) {
      if (r.error || !r.count) throw new Error(r.error ? r.error.message : 'silinemedi');
      if (kutuForm.id === g.id) kutuForm.birak();
      benimAl();
    }).catch(function (er) { b.disabled = false; window.alert(t('geri.hata')); console.warn('[geri-bildirim] ' + er.message); });
  }

  /* Takım üyelerinin adları (girişli hesaplar okur). Gelmezse ad elle yazılır. */
  function uyeAl() {
    return A.istemci().then(function (c) { return c.from('uyeler').select('takim_no,ad'); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      uyeler = {};
      r.data.forEach(function (u) { (uyeler[u.takim_no] = uyeler[u.takim_no] || []).push(u.ad); });
      Object.keys(uyeler).forEach(function (k) { uyeler[k].sort(function (a, b) { return a.localeCompare(b, 'tr'); }); });
    }).catch(function (e) { console.warn('[geri-bildirim] ' + e.message); });
  }

  function durum() {
    if (!A.oturumVar()) { if (dugme) { dugme.remove(); dugme = null; } return; }
    Promise.all([A.profil(), S.veri('data/teams.json'), uyeAl()]).then(function (r) {
      if (!r[0] || dugme) return;
      profil = r[0]; adet = r[1].adet;
      if (profil.geriOkur) { if (document.getElementById('gl-liste')) listeAl(); return; }
      dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'geri-dugme';
      dugme.setAttribute('aria-haspopup', 'dialog');
      dugme.addEventListener('click', popAc);
      document.body.appendChild(dugme);
      var kutu = document.querySelector('[data-geri-kutu]');
      if (kutu) {
        document.body.classList.add('gb-kutulu');
        kutuForm = formKur(kutu, 'gk');
        document.getElementById('geri-bildirim').hidden = false;
        document.getElementById('gk-liste').addEventListener('click', benimTikla);
        benimAl();
      }
      metinler();
    }).catch(function () { /* bağlantı yok: düğme çıkmaz */ });
  }

  I.hazir.then(durum);
  document.addEventListener('oturum-degisti', durum);
  document.addEventListener('dil-degisti', metinler);
})();
