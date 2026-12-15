/* Soru sor (eski adıyla geri bildirim): yalnızca girişliyken.
   Takım hesabı: sağ altta her sayfada "Soru sor" düğmesi; ana sayfada (ic.html, yönergenin altında) ve Sık sorulanlarda (sss.html) ayrıca kutu.
   Ana sayfadaki kutunun altında takımın sorduğu sorular durumlarıyla görünür; cevaplanmamış soru düzenlenir ve silinir. Cevap yalnızca Sık sorulanlarda görünür.
   Jüri hesabı: soru sormaz; Sık sorulanlardaki "Gelen sorular" panelinde adını yazarak cevaplar. Cevaplanan soru herkese açık listeye düşer (sss.js).
   Hesabı, zamanı, günlük sınırı ve yetkiyi veritabanı belirler (supabase/migrations). Eski geri bildirimleri yine yalnızca yetkili hesap okur. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site;
  var EN_COK = 1000, CEVAP_EN_COK = 3000, GUNLUK = 10, DEPO = 'ayussu-geri', AD_DEPO = 'ayussu-cevaplayan';   // bu cihazdan günde en çok 10 soru
  var profil = null, adet = 0, uyeler = {}, dugme = null, pop = null, formlar = [];
  if (document.body.getAttribute('data-sayfa') === 'giris') return;

  function gonderilen() {
    try { return JSON.parse(localStorage.getItem(DEPO) || '[]').filter(function (z) { return Date.now() - z < 864e5; }); } catch (e) { return []; }
  }
  function kaydet() { try { localStorage.setItem(DEPO, JSON.stringify(gonderilen().concat(Date.now()))); } catch (e) { /* yok say */ } }
  function zamanYaz(z) {
    return new Date(z).toLocaleString(I.dil === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul' });
  }
  function adi(no) { return no ? t('takim.ad') + ' ' + no : t('panel.juri'); }
  function sssBag(sinif, ozel) { return '<a href="sss.html#' + (ozel ? 'takim-cevaplari' : 'katilimci-sorulari') + '"' + (sinif ? ' class="' + sinif + '"' : '') + '>' + S.esc(t('geri.sss-bag')) + '</a>'; }

  /* ---------- Soru formu (pop-up, ana sayfa ve Sık sorulanlardaki kutu) ---------- */
  function formKur(hedef, on) {
    var f = { sonuc: null, gidiyor: false };
    hedef.innerHTML = '<form class="form gb-form" novalidate><div class="gb-kim"><div><label for="' + on + '-takim"></label><select id="' + on + '-takim" required></select></div>' +
      '<div><label for="' + on + '-ad"></label><select id="' + on + '-ad" required></select><input id="' + on + '-adyaz" type="text" maxlength="80" autocomplete="name" hidden></div></div>' +
      '<label for="' + on + '-mesaj"></label><textarea id="' + on + '-mesaj" rows="5" maxlength="' + EN_COK + '" aria-describedby="' + on + '-sayac ' + on + '-not" required></textarea>' +
      '<p class="alan-not" id="' + on + '-sayac"></p><p class="alan-not" id="' + on + '-not"></p><p class="form-mesaj" role="status"></p><div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"></button>' +
      '<button type="button" class="dugme gb-vazgec" hidden></button></div></form>';
    var form = hedef.firstChild, sec = form.querySelectorAll('select'), takim = sec[0], adSec = sec[1], adYaz = form.querySelector('input[type=text]'), alan = form.querySelector('textarea');
    /* Takım seçiliyse ad o takımın listesinden seçilir; liste yoksa yazılır. */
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
    if (profil.takim_no > adet) h += '<option value="' + profil.takim_no + '"></option>';   // tanıtım takımı
    takim.innerHTML = h;
    takim.value = String(profil.takim_no);
    /* Düzenleme: form seçilen soruyla dolar, düğme "Kaydet" olur. */
    f.duzenle = function (g) {
      f.id = g.id; f.sonuc = null;
      takim.value = g.secilen_takim ? String(g.secilen_takim) : '';
      adlar();
      ad().value = g.ad;
      alan.value = g.soru;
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
      Array.prototype.forEach.call(takim.options, function (o) { o.textContent = !o.value ? t('geri.takim-sec') : t('takim.ad') + ' ' + o.value; });
      adSec.options[0].textContent = t('geri.ad-sec');
      d.textContent = f.id ? t('geri.kaydet') : t('geri.gonder'); d.disabled = f.gidiyor;
      var v = form.querySelector('.gb-vazgec');
      v.hidden = !f.id; v.textContent = t('geri.vazgec');
      document.getElementById(on + '-sayac').textContent = alan.value.length + ' / ' + EN_COK;
      document.getElementById(on + '-not').textContent = t('soru.sor-not');
      m.className = 'form-mesaj' + (f.sonuc === 'tamam' || f.sonuc === 'kaydedildi' ? ' form-mesaj--tamam' : '');
      m.innerHTML = !f.sonuc ? '' : f.sonuc === 'tamam' ? S.esc(t('geri.tamam')) + ' ' + sssBag() : S.esc(f.sonuc === 'kaydedildi' ? t('geri.kaydedildi') :
        f.sonuc === 'eksik' ? t('geri.eksik') : f.sonuc === 'sinir' ? t('geri.sinir') : t('geri.hata'));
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
      var v = { ad: kim, secilen_takim: Number(takim.value), soru: mesaj }, id = f.id;
      A.istemci().then(function (c) {
        return id ? c.from('soru').update(v, { count: 'exact' }).eq('id', id) : c.from('soru').insert(v);
      }).then(function (r) {
        if (r.error) throw new Error(/gunluk-sinir/.test(r.error.message) ? 'sinir' : r.error.message);
        if (id && r.count === 0) throw new Error('bulunamadı');
        if (!id) kaydet();
        bitir();
        f.sonuc = id ? 'kaydedildi' : 'tamam';
        benimAl();
      }).catch(function (er) { f.sonuc = er.message === 'sinir' ? 'sinir' : 'hata'; console.warn('[soru] ' + er.message); })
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
    if (dugme) dugme.textContent = profil && profil.rol === 'juri' ? t('soru.dugme-juri') + (bekleyen() ? ' (' + bekleyen() + ')' : '') : t('geri.dugme');
    if (pop) { pop.querySelector('h2').textContent = t('geri.baslik'); pop.querySelector('.kapat').setAttribute('aria-label', t('genel.kapat')); }
    formlar.forEach(function (f) { f.ciz(); });
    listeCiz();
    benimCiz();
    panelCiz();
  }

  /* ---------- Eski geri bildirimler (ic.html, yalnızca yetkili hesap; yeniden eskiye, en çok 500) ---------- */
  var liste = null, listeHata = false;
  function listeCiz() {
    var hedef = document.getElementById('gl-liste');
    if (!hedef || !profil || !profil.geriOkur) return;
    var durum = document.getElementById('gl-durum');
    document.getElementById('geri-bildirimler').hidden = false;
    durum.textContent = listeHata ? t('giris.hata-ag') : !liste ? t('genel.yukleniyor') : liste.length ? '' : t('geri.yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (liste || []).map(function (g) {
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(g.ad) + '</strong> · ' + S.esc(zamanYaz(g.zaman)) +
        (g.secilen_takim !== g.takim_no ? ' · ' + S.esc(t('geri.hesap')) + ': ' + S.esc(adi(g.takim_no)) : '') + '</p><p class="gb-metin">' + S.esc(g.mesaj) + '</p></li>';
    }).join('');
  }
  function listeAl() {
    listeCiz();
    A.istemci().then(function (c) { return c.from('geri_bildirim').select('takim_no,secilen_takim,ad,mesaj,zaman').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); liste = r.data; listeHata = false; })
      .catch(function (e) { listeHata = true; console.warn('[geri-bildirim] ' + e.message); }).then(listeCiz);
  }

  /* ---------- Takımın sorduğu sorular (ic.html): durum; cevaplanmamışsa düzenle, sil ---------- */
  var benim = null, benimHata = false, kutuForm = null;
  function benimCiz() {
    var hedef = document.getElementById('gk-liste');
    if (!hedef || !kutuForm) return;
    document.getElementById('gk-liste-b').textContent = t('geri.benim');
    var durum = document.getElementById('gk-durum');
    durum.textContent = benimHata ? t('giris.hata-ag') : !benim ? t('genel.yukleniyor') : benim.length ? '' : t('geri.benim-yok');
    durum.hidden = !durum.textContent;
    hedef.innerHTML = (benim || []).map(function (g, i) {
      var cevapli = !!g.cevap_zaman;
      return '<li class="kart"><p class="gb-ust"><strong>' + S.esc(adi(g.secilen_takim)) + ' · ' + S.esc(g.ad) + '</strong> · ' + S.esc(zamanYaz(g.zaman)) +
        (g.duzenlendi ? ' · ' + S.esc(t('geri.duzenlendi')) : '') + ' <span class="cip ' + (cevapli ? 'cip--tamam' : 'cip--yakinda') + '">' +
        S.esc(!cevapli ? t('soru.bekliyor') : g.herkese_acik ? t('soru.cevaplandi') : t('soru.cevaplandi-ozel')) + '</span></p><p class="gb-metin">' + S.esc(g.soru) + '</p>' +
        (cevapli ? '<p class="gb-islem">' + sssBag('dugme dugme-kucuk', !g.herkese_acik) + '</p>' :
          '<p class="gb-islem"><button type="button" class="dugme dugme-kucuk" data-duzenle="' + i + '">' + S.esc(t('geri.duzenle')) + '</button>' +
          '<button type="button" class="dugme dugme-kucuk gb-sil" data-sil="' + i + '">' + S.esc(t('geri.sil')) + '</button></p>') + '</li>';
    }).join('');
  }
  function benimAl() {
    if (!kutuForm) return;
    A.istemci().then(function (c) { return c.from('soru').select('id,secilen_takim,ad,soru,zaman,duzenlendi,cevap_zaman,herkese_acik').order('zaman', { ascending: false }).limit(200); })
      .then(function (r) { if (r.error) throw new Error(r.error.message); benim = r.data; benimHata = false; })
      .catch(function (e) { benimHata = true; console.warn('[soru] ' + e.message); }).then(benimCiz);
  }
  function benimTikla(e) {
    var b = e.target.closest('button');
    if (!b || !benim) return;
    if (b.hasAttribute('data-duzenle')) { kutuForm.duzenle(benim[Number(b.getAttribute('data-duzenle'))]); return; }
    var g = benim[Number(b.getAttribute('data-sil'))];
    if (!g || !window.confirm(t('geri.sil-onay'))) return;
    b.disabled = true;
    A.istemci().then(function (c) { return c.from('soru').delete({ count: 'exact' }).eq('id', g.id); }).then(function (r) {
      if (r.error || !r.count) throw new Error(r.error ? r.error.message : 'silinemedi');
      if (kutuForm.id === g.id) kutuForm.birak();
      benimAl();
    }).catch(function (er) { b.disabled = false; window.alert(t('geri.hata')); console.warn('[soru] ' + er.message); });
  }

  /* ---------- Jüri: gelen sorular (sss.html #cevapla). Bekleyenler önce, sonra yayındakiler. ---------- */
  var sorular = null, panelHata = false, taslak = {}, panelMesaj = {}, isleniyor = {};
  function bekleyen() { return (sorular || []).filter(function (s) { return !s.cevap; }).length; }
  function kayitliAd() { try { return localStorage.getItem(AD_DEPO) || ''; } catch (e) { return ''; } }
  function panelCiz() {
    var hedef = document.getElementById('cv-liste');
    if (!hedef || !profil || profil.rol !== 'juri') return;
    document.getElementById('cevapla').hidden = false;
    var durum = document.getElementById('cv-durum');
    durum.textContent = panelHata ? t('giris.hata-ag') : !sorular ? t('genel.yukleniyor') : sorular.length ? t('soru.bekleyen') + ': ' + bekleyen() : t('soru.yok');
    var odak = document.activeElement && hedef.contains(document.activeElement) ? document.activeElement.id : '';
    hedef.innerHTML = (sorular || []).map(function (s) {
      var d = taslak[s.id] || {}, cevap = d.cevap != null ? d.cevap : s.cevap || '', kim = d.ad != null ? d.ad : s.cevap ? s.cevaplayan || '' : kayitliAd(), m = panelMesaj[s.id];
      var acik = d.acik != null ? d.acik : s.herkese_acik !== false;
      return '<li class="kart" id="cv-' + s.id + '"><p class="gb-ust"><strong>' + S.esc(adi(s.secilen_takim)) + ' · ' + S.esc(s.ad) + '</strong> · ' + S.esc(zamanYaz(s.zaman)) +
        (s.secilen_takim !== s.takim_no ? ' · ' + S.esc(t('geri.hesap')) + ': ' + S.esc(adi(s.takim_no)) : '') +
        ' <span class="cip ' + (s.cevap ? 'cip--tamam' : 'cip--hazir') + '">' + S.esc(!s.cevap ? t('soru.bekliyor') : s.herkese_acik ? t('soru.yayinda') : t('soru.takima-ozel')) + '</span></p>' +
        '<p class="gb-metin">' + S.esc(s.soru) + '</p>' +
        '<form class="form gb-form cv-form" data-id="' + s.id + '" novalidate>' +
        '<label for="cv-ad-' + s.id + '">' + S.esc(t('soru.cevaplayan')) + '</label><input id="cv-ad-' + s.id + '" type="text" maxlength="80" autocomplete="name" value="' + S.esc(kim) + '" aria-describedby="cv-adnot-' + s.id + '">' +
        '<p class="alan-not" id="cv-adnot-' + s.id + '">' + S.esc(t('soru.cevaplayan-not')) + '</p>' +
        '<label for="cv-m-' + s.id + '">' + S.esc(t('soru.cevap')) + '</label><textarea id="cv-m-' + s.id + '" rows="4" maxlength="' + CEVAP_EN_COK + '" required>' + S.esc(cevap) + '</textarea>' +
        '<fieldset class="cv-kim"><legend>' + S.esc(t('soru.kim-gorsun')) + '</legend>' +
        '<label class="cv-secim"><input type="radio" name="cv-g-' + s.id + '" value="herkes"' + (acik ? ' checked' : '') + '> ' + S.esc(t('soru.gor-herkes')) + '</label>' +
        '<label class="cv-secim"><input type="radio" name="cv-g-' + s.id + '" value="takim"' + (acik ? '' : ' checked') + '> ' + S.esc(t('soru.gor-takim')) + '</label></fieldset>' +
        '<p class="form-mesaj' + (m === 'tamam' || m === 'takima' ? ' form-mesaj--tamam' : '') + '" role="status">' + (m ? S.esc(m === 'tamam' ? t('soru.yayinlandi') : m === 'takima' ? t('soru.takima-gonderildi') : m === 'kaldirildi' ? t('soru.kaldirildi') : m === 'eksik' ? t('soru.eksik') : t('geri.hata')) : '') + '</p>' +
        '<div class="gb-dugmeler"><button type="submit" class="dugme dugme-ana"' + (isleniyor[s.id] ? ' disabled' : '') + '>' + S.esc(s.cevap ? t('soru.guncelle') : t('soru.cevapla')) + '</button>' +
        (s.cevap ? '<button type="button" class="dugme" data-kaldir>' + S.esc(t('soru.kaldir')) + '</button>' : '') +
        '<button type="button" class="dugme gb-sil" data-sil>' + S.esc(t('soru.sil')) + '</button></div></form></li>';
    }).join('');
    if (odak && document.getElementById(odak)) document.getElementById(odak).focus();
  }
  function panelAl() {
    return A.istemci().then(function (c) { return c.from('soru').select('id,takim_no,secilen_takim,ad,soru,zaman,cevap,cevaplayan,cevap_zaman,herkese_acik').order('zaman', { ascending: false }).limit(500); })
      .then(function (r) {
        if (r.error) throw new Error(r.error.message);
        sorular = r.data.filter(function (s) { return !s.cevap; }).concat(r.data.filter(function (s) { return s.cevap; }));
        panelHata = false;
      }).catch(function (e) { panelHata = true; console.warn('[soru] ' + e.message); }).then(function () { metinler(); });
  }
  function panelIslem(id, degisim, mesaj) {
    isleniyor[id] = true; panelMesaj[id] = null; panelCiz();
    A.istemci().then(function (c) {
      return degisim ? c.from('soru').update(degisim, { count: 'exact' }).eq('id', id) : c.from('soru').delete({ count: 'exact' }).eq('id', id);
    }).then(function (r) {
      if (r.error || !r.count) throw new Error(r.error ? r.error.message : 'satır yok');
      delete taslak[id];
      panelMesaj[id] = mesaj;
      if (window.SSS && window.SSS.yenile) window.SSS.yenile();
    }).catch(function (e) { panelMesaj[id] = 'hata'; console.warn('[soru] ' + e.message); })
      .then(function () { isleniyor[id] = false; return panelAl(); });
  }
  function panelKur() {
    var hedef = document.getElementById('cv-liste');
    hedef.addEventListener('input', function (e) {
      var f = e.target.closest('.cv-form'), id = f && Number(f.getAttribute('data-id'));
      if (!f) return;
      taslak[id] = { ad: f.querySelector('input[type=text]').value, cevap: f.querySelector('textarea').value, acik: !f.querySelector('input[value=takim]').checked };
    });
    hedef.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, id = Number(f.getAttribute('data-id')), kim = f.querySelector('input[type=text]').value.trim(), cevap = f.querySelector('textarea').value.trim();
      var acik = !f.querySelector('input[value=takim]').checked;
      if (kim.length === 1 || !cevap) { panelMesaj[id] = 'eksik'; panelCiz(); (!cevap ? document.getElementById('cv-m-' + id) : document.getElementById('cv-ad-' + id)).focus(); return; }
      try { localStorage.setItem(AD_DEPO, kim); } catch (er) { /* yok say */ }
      panelIslem(id, { cevap: cevap, cevaplayan: kim || null, herkese_acik: acik }, acik ? 'tamam' : 'takima');
    });
    hedef.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-kaldir], button[data-sil]');
      if (!b) return;
      var id = Number(b.closest('.cv-form').getAttribute('data-id'));
      if (b.hasAttribute('data-kaldir')) { if (window.confirm(t('soru.kaldir-onay'))) panelIslem(id, { cevap: null, cevaplayan: null }, 'kaldirildi'); return; }
      if (window.confirm(t('soru.sil-onay'))) panelIslem(id, null, null);
    });
    panelAl();
  }

  /* Takım üyelerinin adları (girişli hesaplar okur). Gelmezse ad elle yazılır. */
  function uyeAl() {
    return A.istemci().then(function (c) { return c.from('uyeler').select('takim_no,ad'); }).then(function (r) {
      if (r.error) throw new Error(r.error.message);
      uyeler = {};
      r.data.forEach(function (u) { (uyeler[u.takim_no] = uyeler[u.takim_no] || []).push(u.ad); });
      Object.keys(uyeler).forEach(function (k) { uyeler[k].sort(function (a, b) { return a.localeCompare(b, 'tr'); }); });
    }).catch(function (e) { console.warn('[soru] ' + e.message); });
  }

  function durum() {
    if (!A.oturumVar()) { if (dugme) { dugme.remove(); dugme = null; } return; }
    Promise.all([A.profil(), S.veri('data/teams.json'), uyeAl()]).then(function (r) {
      if (!r[0] || dugme) return;
      profil = r[0]; adet = r[1].adet;
      if (profil.rol === 'juri') {
        if (profil.geriOkur && document.getElementById('gl-liste')) listeAl();
        var panel = document.getElementById('cv-liste');
        if (!panel) {   // öbür sayfalarda sağ altta "Gelen sorular" bağlantısı
          dugme = document.createElement('a');
          dugme.href = 'sss.html#cevapla';
          dugme.className = 'geri-dugme';
          document.body.appendChild(dugme);
        }
        if (panel) panelKur(); else panelAl();
        metinler();
        return;
      }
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
      var sssKutu = document.querySelector('[data-soru-kutu]');
      if (sssKutu) {
        document.body.classList.add('gb-kutulu');
        formKur(sssKutu, 'gs');
        document.getElementById('soru-sor').hidden = false;
      }
      metinler();
    }).catch(function () { /* bağlantı yok: düğme çıkmaz */ });
  }

  I.hazir.then(durum);
  document.addEventListener('oturum-degisti', durum);
  document.addEventListener('dil-degisti', metinler);
})();
