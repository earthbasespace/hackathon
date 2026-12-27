/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Puan tablosu (puan-tablosu.html): hangi jüri hangi takıma kaç verdi. Salt okunur; yalnızca juri_yetki.puan_tablosu hesabı açar.
   Asıl koruma veritabanındadır: juri_puan_tablosu() yetkisize null döner. Ortalama, Sıralama sayfasıyla aynı hesaptır
   (her kriterin jüri ortalaması, sonra toplam). 30 saniyede bir yenilenir. Excel dosyası tarayıcıda üretilir, hiçbir yere gönderilmez. */
(function () {
  'use strict';
  var I = window.I18N, t = I.t, A = window.Auth, S = window.Site, L = window.Alan, esc = S.esc;
  var KAT = L.JURI, sekmeler = document.getElementById('pt-sekmeler'), ozet = document.getElementById('pt-ozet'),
    takimlar = document.getElementById('pt-takimlar'), ayrinti = document.getElementById('pt-ayrinti'), dugme = document.getElementById('pt-indir');
  var c = null, veri = null, puan = {}, tanim = null, secili = 'hepsi', takim = 1;

  function oku() {
    return c.rpc('juri_puan_tablosu').then(function (r) {
      if (r.error) throw new Error(r.error.message);
      if (!r.data) throw new Error('yetki');
      if (JSON.stringify(r.data) === JSON.stringify(veri)) return;
      veri = r.data; puan = {};
      veri.puanlar.forEach(function (p) { puan[p.slice(0, 4).join('|')] = p[4]; });
      ciz();
    });
  }
  function kriterler(h) { return tanim.kategoriler.filter(function (k) { return k.id === h; })[0].kriterler; }
  function al(j, n, h, i) { return puan[[j.no, n, h, i].join('|')]; }
  function harfler() { return secili === 'hepsi' ? KAT : [secili]; }
  function jurininki(j) { return harfler().filter(function (h) { return j.alanlar.indexOf(h) >= 0; }); }
  function jurilerim() { return veri.juriler.filter(function (j) { return jurininki(j).length; }); }
  function topla(j, n, l) {   // bir jürinin bir takıma verdiği: toplam, dolu ve bütün kriter sayısı
    var s = { top: 0, dolu: 0, hepsi: 0 };
    l.forEach(function (h) { kriterler(h).forEach(function (x, i) { var v = al(j, n, h, i + 1); s.hepsi++; if (v) { s.dolu++; s.top += v; } }); });
    return s;
  }
  function kriterOrt(n, h, i) {
    var l = veri.juriler.map(function (j) { return al(j, n, h, i); }).filter(Boolean);
    return l.length ? l.reduce(function (a, b) { return a + b; }, 0) / l.length : null;
  }
  function ortalama(n, l) {
    var v = [];
    l.forEach(function (h) { kriterler(h).forEach(function (x, i) { var o = kriterOrt(n, h, i + 1); if (o != null) v.push(o); }); });
    return v.length ? v.reduce(function (a, b) { return a + b; }, 0) : null;
  }
  function juriBas(j, l) { return '<th scope="col">' + esc(j.ad) + '<small>' + l.join(' + ') + ' · ' + L.azami(l) + '</small></th>'; }
  function takimAd(n) { return t('takim.ad') + ' ' + n; }

  function sekmeCiz() {
    sekmeler.innerHTML = ['hepsi'].concat(KAT).map(function (h) {
      return '<button type="button" data-kat="' + h + '" aria-pressed="' + (h === secili) + '">' + (h === 'hepsi' ? esc(t('pt.hepsi')) : L.rozet(h) + ' ' + esc(L.ad(h))) + '</button>';
    }).join('');
    takimlar.innerHTML = veri.takimlar.map(function (n) { return '<button type="button" data-takim="' + n + '" aria-pressed="' + (n === takim) + '">' + esc(takimAd(n)) + '</button>'; }).join('');
  }
  function ozetCiz() {
    var l = jurilerim();
    ozet.innerHTML = '<thead><tr><th scope="col">' + esc(t('takim.ad')) + '</th>' + l.map(function (j) { return juriBas(j, jurininki(j)); }).join('') +
      '<th scope="col" class="pt-ort">' + esc(t('pt.ortalama')) + '<small>' + L.azami(harfler()) + '</small></th></tr></thead><tbody>' + veri.takimlar.map(function (n) {
        var o = ortalama(n, harfler());
        return '<tr' + (n === takim ? ' class="pt-secili"' : '') + '><th scope="row"><button type="button" data-takim="' + n + '" data-git>' + esc(takimAd(n)) + '</button></th>' + l.map(function (j) {
          var s = topla(j, n, jurininki(j));
          return s.dolu ? '<td><b>' + s.top + '</b>' + (s.dolu < s.hepsi ? '<small>' + esc(t('pt.eksik').replace('{n}', s.hepsi - s.dolu)) + '</small>' : '') + '</td>' : '<td class="pt-bos">–</td>';
        }).join('') + '<td class="pt-ort"><b>' + (o == null ? '–' : L.sayi(o)) + '</b></td></tr>';
      }).join('') + '</tbody>';
  }
  function ayrintiCiz() {
    var l = jurilerim();
    document.getElementById('pt-ayrinti-b').textContent = takimAd(takim) + ' · ' + t('pt.ayrinti');
    ayrinti.innerHTML = '<thead><tr><th scope="col">' + esc(t('puanlama.kriter')) + '</th>' + l.map(function (j) { return juriBas(j, jurininki(j)); }).join('') +
      '<th scope="col" class="pt-ort">' + esc(t('pt.ortalama')) + '</th></tr></thead>' + harfler().map(function (h) {
        var o = ortalama(takim, [h]);
        return '<tbody class="kat-' + h + '"><tr class="pt-grup"><th scope="row">' + L.rozet(h) + ' ' + esc(L.ad(h)) + '</th>' + l.map(function (j) {
          if (j.alanlar.indexOf(h) < 0) return '<td></td>';
          var s = topla(j, takim, [h]);
          return '<td><b>' + (s.dolu ? s.top : '–') + '</b></td>';
        }).join('') + '<td class="pt-ort"><b>' + (o == null ? '–' : L.sayi(o)) + '</b></td></tr>' + kriterler(h).map(function (x, i) {
          var k = kriterOrt(takim, h, i + 1);
          return '<tr><th scope="row"><span>' + h + (i + 1) + '</span> ' + esc(I.sec(x.ad)) + '</th>' + l.map(function (j) {
            return j.alanlar.indexOf(h) < 0 ? '<td></td>' : '<td' + (al(j, takim, h, i + 1) ? '' : ' class="pt-bos"') + '>' + (al(j, takim, h, i + 1) || '–') + '</td>';
          }).join('') + '<td class="pt-ort">' + (k == null ? '–' : L.sayi(k)) + '</td></tr>';
        }).join('') + '</tbody>';
      }).join('');
  }
  function ciz() {
    if (!veri || !tanim) return;
    var o = document.activeElement, kap = o && o.closest && o.closest('#pt-sekmeler, #pt-takimlar, #pt-ozet'),
      s = kap && (o.hasAttribute('data-kat') ? '[data-kat="' + o.getAttribute('data-kat') + '"]' : o.hasAttribute('data-takim') ? '[data-takim="' + o.getAttribute('data-takim') + '"]' : '');
    sekmeCiz(); ozetCiz(); ayrintiCiz();
    if (s) { var y = kap.querySelector(s); if (y) y.focus({ preventScroll: true }); }   // yenileme klavye odağını düşürmesin
  }
  document.querySelector('.pt-sayfa').addEventListener('click', function (e) {
    var k = e.target.closest('[data-kat]'), n = e.target.closest('[data-takim]');
    if (k) { secili = k.getAttribute('data-kat'); ciz(); }
    if (n) {
      takim = Number(n.getAttribute('data-takim')); ciz();
      if (n.hasAttribute('data-git')) document.getElementById('pt-ayrinti-b').scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  });

  /* ---------- Excel (.xlsx): sıkıştırmasız zip içinde iki sayfa ---------- */
  function crc(b) {
    var s = -1;
    for (var i = 0; i < b.length; i++) { s ^= b[i]; for (var k = 0; k < 8; k++) s = (s >>> 1) ^ (s & 1 ? 0xEDB88320 : 0); }
    return (s ^ -1) >>> 0;
  }
  function zip(dosyalar) {
    var kod = new TextEncoder(), parca = [], dizin = [], yer = 0;
    function baslik(boy, l) { var d = new DataView(new ArrayBuffer(boy)); l.forEach(function (x) { if (x[2] === 4) d.setUint32(x[0], x[1], true); else d.setUint16(x[0], x[1], true); }); return new Uint8Array(d.buffer); }
    dosyalar.forEach(function (f) {
      var ad = kod.encode(f[0]), v = kod.encode(f[1]), z = crc(v);
      parca.push(baslik(30, [[0, 0x04034b50, 4], [4, 20], [6, 0x0800], [12, 33], [14, z, 4], [18, v.length, 4], [22, v.length, 4], [26, ad.length]]), ad, v);
      dizin.push(baslik(46, [[0, 0x02014b50, 4], [4, 20], [6, 20], [8, 0x0800], [14, 33], [16, z, 4], [20, v.length, 4], [24, v.length, 4], [28, ad.length], [42, yer, 4]]), ad);
      yer += 30 + ad.length + v.length;
    });
    var boy = dizin.reduce(function (a, x) { return a + x.length; }, 0);
    return new Blob(parca.concat(dizin, baslik(22, [[0, 0x06054b50, 4], [8, dosyalar.length], [10, dosyalar.length], [12, boy, 4], [16, yer, 4]])),
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function sutun(i) { var s = ''; for (i++; i; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  function sayfa(satirlar, genis) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
      genis.map(function (g, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + g + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
      satirlar.map(function (r, y) {
        return '<row r="' + (y + 1) + '">' + r.map(function (v, x) {
          var a = ' r="' + sutun(x) + (y + 1) + '"' + (y ? '' : ' s="1"');
          return v == null ? '' : typeof v === 'number' ? '<c' + a + '><v>' + Math.round(v * 100) / 100 + '</v></c>' : '<c' + a + ' t="inlineStr"><is><t>' + esc(v) + '</t></is></c>';
        }).join('') + '</row>';
      }).join('') + '</sheetData></worksheet>';
  }
  function excel() {
    var l = veri.juriler, genis = l.map(function () { return 17; }), ns = 'http://schemas.openxmlformats.org/', bas = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var ad = l.map(function (j) { return j.ad + ' (' + j.alanlar.filter(function (h) { return KAT.indexOf(h) >= 0; }).join('+') + ')'; });
    var oz = [[t('takim.ad'), t('pt.alan')].concat(ad, t('pt.ortalama'))], ay = [[t('takim.ad'), t('pt.alan'), t('puanlama.kriter')].concat(ad, t('pt.ortalama'))];
    veri.takimlar.forEach(function (n) {
      var satir = function (b, k) {
        oz.push([n, b].concat(l.map(function (j) { var s = topla(j, n, k.filter(function (h) { return j.alanlar.indexOf(h) >= 0; })); return s.dolu ? s.top : null; }), ortalama(n, k)));
      };
      KAT.forEach(function (h) {
        satir(h, [h]);
        kriterler(h).forEach(function (x, i) { ay.push([n, h, h + (i + 1) + ' ' + I.sec(x.ad)].concat(l.map(function (j) { return al(j, n, h, i + 1) || null; }), kriterOrt(n, h, i + 1))); });
      });
      satir(KAT.join('+'), KAT);
    });
    var tur = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', rel = ns + 'officeDocument/2006/relationships';
    var b = zip([
      ['[Content_Types].xml', bas + '<Types xmlns="' + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + tur + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + tur + 'styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + tur + 'worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="' + tur + 'worksheet+xml"/></Types>'],
      ['_rels/.rels', bas + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', bas + '<workbook xmlns="' + ns + 'spreadsheetml/2006/main" xmlns:r="' + rel + '"><sheets><sheet name="' + esc(t('pt.ozet')) + '" sheetId="1" r:id="rId1"/><sheet name="' + esc(t('pt.ayrinti')) + '" sheetId="2" r:id="rId2"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', bas + '<Relationships xmlns="' + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + rel + '/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="' + rel + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', bas + '<styleSheet xmlns="' + ns + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>'],
      ['xl/worksheets/sheet1.xml', sayfa(oz, [8, 10].concat(genis, 12))],
      ['xl/worksheets/sheet2.xml', sayfa(ay, [8, 8, 34].concat(genis, 12))]
    ]);
    var a = document.createElement('a'), u = URL.createObjectURL(b);
    a.href = u; a.download = 'puan-tablosu-' + new Date().toLocaleDateString('sv-SE') + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 10000);
  }
  dugme.addEventListener('click', excel);

  Promise.all([A.profil(), I.hazir]).then(function (r) {
    var p = r[0];
    if (!p || p.rol !== 'juri' || p.misafir || !p.puanTablosu) { location.replace(p ? 'panel.html' : 'index.html'); return null; }
    return Promise.all([A.istemci(), S.veri('data/kriterler.json')]).then(function (x) {
      c = x[0]; tanim = x[1];
      return oku();
    }).then(function () {
      dugme.disabled = false;
      document.body.classList.add('puant-tamam');
      setInterval(function () { if (!document.hidden) oku().catch(function () { /* bir sonraki turda yeniden dener */ }); }, 30000);
    });
  }).catch(function (e) {
    console.warn('[puan-tablosu] ' + e.message);
    I.hazir.then(function () { document.querySelector('.pt-kap').innerHTML = '<p class="not-kutu" role="alert">' + esc(t('giris.hata-ag')) + '</p>'; document.body.classList.add('puant-tamam'); });
  });
  document.addEventListener('dil-degisti', ciz);
})();
