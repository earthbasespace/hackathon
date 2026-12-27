#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Takım listesi PDF'inden iki görüntü kümesi üretir ve özel Storage kovalarına yükler. PDF ve görüntüler repoya girmez.

  acik   (takim-sayfalari, girişsiz):      başlık, "Kişi | Unvan" tablosu, beceri grafiği; özet sayfası adsız kurallarla.
  giris  (takim-sayfalari-giris, girişli): sayfanın tamamı; lise öğrencisinin gerekçesi, okul, şehir ve sınıf bilgisi çıkarılmış.

Takım sayısı, sayfa sırası ve numaralar PDF'ten okunur; data/teams.json → adet güncellenir. Son sayfa özettir.
Çıkarılacak bilgi görüntüde yalnızca boyanmaz: metin PDF'ten silinir, sonra sayfa görüntüye çevrilir.

Kullanım:  python3 scripts/takim-sayfalari-yukle.py PDF_YOLU             # yalnızca önizleme: _gizli/takim-onizleme/
           python3 scripts/takim-sayfalari-yukle.py PDF_YOLU --yukle     # önizlemeyi gözle denetledikten sonra
Gerekli: PyMuPDF (pip install pymupdf) ve _gizli/fonts/ içinde DejaVuSans.ttf, DejaVuSans-Bold.ttf.
"""
import html
import json
import os
import re
import sys

import pymupdf

from ortak import KOK, KOVA, KOVA_GIRIS, ayarlar, istek

GENISLIK, KALITE = 1600, 82
GIZLI = os.path.join(KOK, "_gizli")
LACIVERT, YAZI, GRI, TURUNCU, KIRMIZI = "#0b2a5b", "#1d2330", "#5a6474", (.8902, .6392, .2314), (.7529, .2235, .1686)
KOYU = (.1137, .1373, .1882)
UNVAN = ("(DR)", "(YL)", "(YL mezunu)", "(L)")
SEHIR = ("Adana Ankara Antalya Balıkesir Bursa Çanakkale Denizli Diyarbakır Edirne Erzurum Eskişehir Gaziantep Hatay İstanbul İzmir "
         "Kayseri Keçiören Kırıkkale Kocaeli Konya Kütahya Malatya Manisa Mersin Muğla Sakarya Samsun Sivas Tekirdağ Trabzon Zonguldak").split()
# Büyük harfle başlayan kurum adı, sınıf düzeyi. "üniversite öğrencisi" gibi genel sözler kalır.
OKUL = re.compile(r"Üniversite|Kolej|Lisesi|MTAL|\d+\.\s*sınıf|Hazırlık|(?<!YL )(?<!lisans )Mezun", re.I)
OKUL_GENEL = re.compile(r"üniversite (öğrencisi|takım)", re.I)


def okul_var(m):
    return bool(OKUL.search(OKUL_GENEL.sub("", m)))


arsiv = pymupdf.Archive(os.path.join(GIZLI, "fonts"))
CSS = ("@font-face{font-family:d;src:url(DejaVuSans.ttf)}@font-face{font-family:d;font-weight:bold;src:url(DejaVuSans-Bold.ttf)}"
       "body,div,p,b{font-family:d;margin:0;padding:0}")


def yaz(sayfa, x, y, x1, govde, boy, renk=YAZI, aralik=1.32):
    """HTML parçasını yazar, kapladığı yüksekliği döndürür."""
    r = pymupdf.Rect(x, y, x1, y + 300)
    kalan, _ = sayfa.insert_htmlbox(r, '<div style="font-size:%.2fpx;line-height:%.2f;color:%s">%s</div>' % (boy, aralik, renk, govde), css=CSS, archive=arsiv)
    if kalan < 0:
        sys.exit("Metin sığmadı.")
    return 300 - kalan


def maddeler(sayfa, x, y, x1, liste, boy, nokta):
    for m in liste:
        sayfa.draw_circle((x + 5.6, y + boy * .68), 1.15, color=None, fill=nokta)
        y += yaz(sayfa, x + 13.9, y, x1, m, boy) + 1.6
    return y


# ---------- PDF'i oku ----------
# Ligatürler (ﬁ, ﬂ) normal harflere açılır; aksi hâlde "Kâşiﬂer" gibi metinler eşleşmez.
BAYRAK = pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_LIGATURES


def parcalar(sayfa):
    return [dict(s, r=pymupdf.Rect(s["bbox"])) for b in sayfa.get_text("dict", flags=BAYRAK)["blocks"] for l in b.get("lines", []) for s in l["spans"] if s["text"].strip()]


def kalin(s):
    return "Bold" in s["font"]


def tablo(sayfa, ps):
    """Sütun sınırları, satırlar (y0, y1) ve tablonun altı."""
    cizim = [(g["rect"], g["fill"]) for g in sayfa.get_drawings() if g.get("fill")]
    bas = sorted((r for r, f in cizim if f[0] < .06 and 10 < r.height < 22), key=lambda r: r.x0)
    cizgi = sorted({round(r.y1, 1) for r, f in cizim if abs(f[0] - .851) < .01 and r.height < 1.2 and abs(r.x0 - bas[0].x0) < 1})
    sinir = [bas[0].y1] + cizgi
    return bas, list(zip(sinir, sinir[1:])), cizgi[-1]


def hucre(ps, sutun, satir):
    return [s for s in ps if satir[0] <= (s["r"].y0 + s["r"].y1) / 2 < satir[1] and sutun.x0 <= s["r"].x0 < sutun.x1]


def metin(l):
    return " ".join(s["text"].strip() for s in l)


def alt_bolum(sayfa, ps, alt, sag):
    """Tablonun altındaki başlıklı madde listeleri: [(başlık, [[(kalın, metin), ...], ...]), ...]"""
    nokta = [g["rect"] for g in sayfa.get_drawings() if g.get("fill") and g["rect"].width < 4.5 and g["rect"].height < 4.5 and g["rect"].y0 > alt]
    sutunlar = [(0, 330), (330, sag)] if any(n.x0 > 330 for n in nokta) else [(0, sag)]
    bolumler = []
    for x0, x1 in sutunlar:
        for s in sorted((s for s in ps if s["r"].y0 > alt and x0 <= s["r"].x0 < x1), key=lambda s: (round(s["r"].y0), s["r"].x0)):
            if s["size"] > 9.5 and kalin(s):
                bolumler.append((s["text"].strip(), []))
                continue
            orta = (s["r"].y0 + s["r"].y1) / 2
            yeni = any(x0 <= n.x0 < x1 and abs((n.y0 + n.y1) / 2 - orta) < 4.5 for n in nokta) and s["r"].x0 < min(n.x0 for n in nokta if x0 <= n.x0 < x1) + 14
            if yeni:
                bolumler[-1][1].append([])
            bolumler[-1][1][-1].append((kalin(s), s["text"]))
    return bolumler


def duz(m):
    return re.sub(r"\s+", " ", " ".join(t.strip() for _, t in m)).replace(" .", ".")


def bicimle(m):
    """Madde → HTML; baştaki kalın etiket korunur."""
    etiket = " ".join(t.strip() for k, t in m if k)
    kalan = re.sub(r"\s+", " ", " ".join(t.strip() for k, t in m if not k)).strip()
    return ("<b>%s</b> " % html.escape(etiket) if etiket else "") + html.escape(kalan, quote=False)


# ---------- Temizlik ----------
def cumle_ele(m):
    """Okul, sınıf ya da şehir geçen cümleleri atar ("1. sınıf" cümle sonu sayılmaz)."""
    c = re.split(r"(?<=[^\d\s]\.)\s+|(?<=\)\.)\s+", m)
    return " ".join(x for x in c if not okul_var(x) and not any(re.search(r"\b%s\b" % s, x) for s in SEHIR))


def girisli_sayfa(belge, no, rapor):
    s = belge[no]
    ps = parcalar(s)
    sutun, satirlar, alt = tablo(s, ps)
    baslik = max(ps, key=lambda p: p["size"])
    lise_takimi = "Lise" in baslik["text"]
    kasifler, yeni, sil = [], [], []
    for satir in satirlar:
        ad, rol, neden = (hucre(ps, k, satir) for k in sutun)
        ek = [p for p in ad if not kalin(p) and p["text"].strip() not in UNVAN]
        for p in ek:
            sil.append(p["r"])
        lise = bool(ek) or "Genç Kâşif" in metin(rol) or (lise_takimi and "Koordinatör" not in metin(rol))
        if lise:
            kasifler.append(metin([p for p in ad if kalin(p)]))
            sil += [p["r"] for p in neden]
            rapor["lise_hucre"] += 1
            rapor["sinif_eki"] += len(ek)
        else:
            m = metin(neden)
            t = cumle_ele(m)
            if t != m:
                sil += [p["r"] for p in neden]
                yeni.append((neden[0]["r"], t))
                rapor["uni_okul"] += 1
    if lise_takimi and okul_var(baslik["text"]):
        sil.append(baslik["r"])
    resim = [pymupdf.Rect(i["bbox"]) for i in s.get_image_info()]
    sag = resim[0].x0 - 12 if resim else sutun[-1].x1
    bolumler = alt_bolum(s, ps, alt, sag)
    sil += [p["r"] for p in ps if p["r"].y0 > alt and p["r"].x0 < sag]
    for r in sil:
        s.add_redact_annot(r + (.2, .8, -.2, -.8), fill=False)
    s.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE)
    s.draw_rect(pymupdf.Rect(sutun[0].x0 - 2, alt + .6, sag, s.rect.height), color=None, fill=(1, 1, 1))
    if baslik["r"] in sil:
        yaz(s, baslik["r"].x0, baslik["r"].y0, 700, "<b>%s</b>" % html.escape(re.sub(r"–.*", "– Lise Takımı", baslik["text"])), baslik["size"], LACIVERT, 1.16)
        rapor["not"].append("%s: başlıktaki okul adı" % baslik["text"].split(" –")[0])
    for r, t in yeni:
        yaz(s, r.x0, r.y0, sutun[-1].x1 - 4, html.escape(t, quote=False), 6.73, "#4a5464", 1.16)

    # Alt bölüm: cümle düzeyinde temizlenip yeniden dizilir (boşluk ya da iz kalmaz).
    takim = baslik["text"].split(" –")[0].strip()
    temiz = []
    for ad, liste in bolumler:
        sonuc = []
        for m in liste:
            d = duz(m)
            if ad.startswith("Dikkat") and any(k and k in d for k in kasifler):
                rapor["not"].append("%s: lise öğrencisinin adıyla yazılmış 1 uyarı maddesi" % takim)
                continue
            if d.startswith("Genç Kâşifler"):
                adlar = re.match(r"Genç Kâşifler \((\d+)\):\s*(.*?)\.\s*[^.]*dışındaki lise öğrencileri (.*?); her takımda (.*)$", d)
                if not adlar:
                    sys.exit("%s: Genç Kâşifler maddesi beklenen biçimde değil." % takim)
                n, kim, nasil, _ = adlar.groups()
                sonuc.append("<b>Genç Kâşifler (%s)%s</b> Lise öğrencileri %s." % (n, ":" if kim else ":</b> yok.<b>", html.escape(nasil)) if not kim
                             else "<b>Genç Kâşifler (%s):</b> %s. Lise öğrencileri %s." % (n, html.escape(kim), html.escape(nasil)))
                continue
            if lise_takimi and okul_var(d):
                if d.startswith("Takım liderleri"):
                    sonuc.append("Takım liderleri: %s." % html.escape(", ".join(kasifler[:3])))
                else:
                    sonuc.append("Aynı okulun öğrencileri birlikte çalışacak şekilde ayrı takım oldu.")
                rapor["not"].append("%s: okul adı ya da sınıf geçen 1 madde yeniden yazıldı" % takim)
                continue
            if okul_var(d):
                sys.exit("%s: beklenmeyen okul/sınıf bilgisi: madde elle incelenmeli." % takim)
            sonuc.append(bicimle(m))
        temiz.append((ad, sonuc))
    x = sutun[0].x0

    def bolum(ad, liste, x, y, x1, nokta):
        if ad:
            y += yaz(s, x, y, x1, "<b>%s</b>" % html.escape(ad), 10, LACIVERT) + 2.5
        return maddeler(s, x, y, x1, liste, 7.95, nokta) + 4

    y = alt + 8
    if resim:   # iki sütun: solda ilk dört madde
        (a1, l1), (a2, l2) = temiz
        bolum(a1, l1[:4], x, y, 322, KOYU)
        y = bolum("", l1[4:], 337, y, sag, KOYU)
        son = bolum(a2, l2, 337, y, sag, KIRMIZI)
    else:
        for i, (a, l) in enumerate(temiz):
            y = bolum(a, l, x, y, sag, KIRMIZI if a.startswith("Dikkat") else KOYU)
        son = y
    if son > s.rect.height - 10:
        sys.exit("%s: alt bölüm sayfaya sığmadı." % takim)
    return {"sutun": sutun, "alt": alt, "resim": resim[0] if resim else None, "takim": takim}


def acik_sayfa(hedef, belge, no, b):
    """Temizlenmiş girişli sayfadan yalnızca başlık, ilk iki sütun ve grafik alınır."""
    k = belge[no]
    s = hedef.new_page(width=k.rect.width, height=k.rect.height)
    ust = pymupdf.Rect(0, 0, k.rect.width, b["sutun"][0].y0 - 2)
    s.show_pdf_page(ust, belge, no, clip=ust)
    kes = pymupdf.Rect(b["sutun"][0].x0, b["sutun"][0].y0, b["sutun"][1].x1, b["alt"] + .4)
    x = 111.6 if b["resim"] else (k.rect.width - kes.width) / 2
    s.show_pdf_page(pymupdf.Rect(x, kes.y0, x + kes.width, kes.y1), belge, no, clip=kes)
    if b["resim"]:
        r = b["resim"]
        kes = pymupdf.Rect(r.x0, r.y0, b["sutun"][-1].x1, min(r.y1 + 85, k.rect.height))
        s.show_pdf_page(pymupdf.Rect(468, 70, 468 + kes.width * 1.4, 70 + kes.height * 1.4), belge, no, clip=kes)


def ozet_sayfa(hedef, kaynak, girisli):
    ps = parcalar(kaynak)
    sutun, satirlar, alt = tablo(kaynak, ps)
    s = hedef.new_page(width=kaynak.rect.width, height=kaynak.rect.height)
    x0, x1 = sutun[0].x0, sutun[-1].x1
    satir = [[metin(hucre(ps, k, y)) for k in sutun] for y in satirlar]
    basliklar = [metin([p for p in ps if k.y0 <= p["r"].y0 < k.y1 and k.x0 <= p["r"].x0 < k.x1]) for k in sutun]
    lise_no = [r[0] for r in satir if r[2] == "0"]
    koor = len({a.strip() for r in satir for a in re.split(r",| ve ", r[-1]) if a.strip()})
    yaz(s, x0, 29.8, x1, "<b>Özet</b>", 14, LACIVERT, 1.16)
    yaz(s, x0, 49.3, x1, "%d üniversite takımı + %d lise takımı · %d koordinatör" % (len(satir) - len(lise_no), len(lise_no), koor), 8.3, GRI, 1.16)
    s.draw_rect(pymupdf.Rect(x0, 62.2, x1, 63.8), color=None, fill=TURUNCU)
    s.draw_rect(pymupdf.Rect(x0, 69, x1, 84.8), color=None, fill=(.0431, .1647, .3569))
    for k, b in zip(sutun, basliklar):
        yaz(s, k.x0 + 4, 72.4, k.x1 + 20, "<b>%s</b>" % html.escape(b), 7.3, "#ffffff", 1.16)
    y = 84.8
    for i, r in enumerate(satir):
        if i % 2 == 0:
            s.draw_rect(pymupdf.Rect(x0, y, x1, y + 14.2), color=None, fill=(.9608, .9686, .9804))
        s.draw_rect(pymupdf.Rect(x0, y + 13.5, x1, y + 14.2), color=None, fill=(.851, .8706, .902))
        for j, (k, m) in enumerate(zip(sutun, r)):
            yaz(s, k.x0 + 4, y + 2.3, k.x1 + 60 if j < 5 else k.x1, ("<b>%s</b>" if j == 0 else "%s") % html.escape(m), 7.3, YAZI, 1.16)
        y += 14.2
    # Yalnızca genel kurallar; kişi adı, okul adı, toplam kişi sayısı ve form cevapları alınmaz.
    k = {d.split(":")[0]: d.split(":", 1)[1].strip() for d in (duz(m) for _, l in alt_bolum(kaynak, ps, alt, x1) for m in l)}
    ilk = lambda m: re.split(r"(?<=[a-zçğıöşü]\.)\s", m)[0]
    kural = [("Bloklar", k["Bloklar"]), ("Takım sayısı", k["Takım sayısı"])]
    if girisli:
        kural.append(("Yüksek lisans", "Yüksek lisans öğrencileri takımlara yetkinlik dengesine göre atandı."))
        kural.append(("Doktora", ilk(k["Doktora"]) + " Eşleştirmeler takımın zayıf kaldığı alanlarla koordinatörün güçlü olduğu alanlara göre yapıldı."))
    else:
        kural.append(("Koordinatörler", "%d doktora öğrencisi havuzdan koordinatör olarak atandı; her takımın bir koordinatörü var." % koor))
    kural.append(("Lise öğrencileri", "Aynı okulun öğrencileri ayrı bir takım (%s) oldu. Diğer lise öğrencileri üniversite takımlarına Genç Kâşif olarak dağıtıldı." % ", ".join(lise_no)))
    kural.append(("Eşit sayı", re.sub(r"\s*\([^)]*\)", "", k["Eşit sayı"])))
    if girisli:
        kural.append(("Yapay zekâ", "Herkesin Claude ve Tripo üyeliği olduğu varsayıldı."))
    y += 10
    y += yaz(s, x0, y, x1, "<b>Takımlar nasıl kuruldu?</b>", 10, LACIVERT) + 3
    maddeler(s, x0, y, x1, ["<b>%s:</b> %s" % (a, html.escape(m, quote=False)) for a, m in kural], 8, KOYU)


def denetle(belge, kume, yasak_ad):
    """Görüntüye çevirmeden önce son denetim: yasak bilgi kaldıysa durur."""
    for n, s in enumerate(belge, 1):
        m = re.sub(r"\s+", " ", s.get_text(flags=BAYRAK & ~pymupdf.TEXT_PRESERVE_IMAGES))
        sorun = [x for x in SEHIR if re.search(r"\b%s\b" % x, m)]
        sorun += re.findall(r"\d+\. ?sınıf|Kolej\w*|Lisesi|MTAL|(?<!YL )(?<!lisans )Mezun|Hazırlık|\w+ Üniversitesi|veremem|Pasif|\S+@\S+|(?:\+?90|0)?\s?5\d\d[\s-]?\d{3}[\s-]?\d\d[\s-]?\d\d", m, re.I)
        if kume == "acik":
            sorun += [x for x in ("Neden?", "neden böyle", "Dikkat edilecekler", "Tercihleri") if x in m]
        if n == len(belge):
            sorun += [x for x in yasak_ad if x in m] + re.findall(r"\b1[45]\d kişi", m)
        if sorun:
            sys.exit("Durdu: %s kümesi, sayfa %d: çıkarılması gereken %d ifade kaldı. Hiçbir şey yüklenmedi." % (kume, n, len(sorun)))


# ---------- Akış ----------
yollar = [a for a in sys.argv[1:] if not a.startswith("--")]
if len(yollar) != 1:
    sys.exit(__doc__)
ham = pymupdf.open(yollar[0])
TAKIM = len(ham) - 1
for n in range(TAKIM):
    m = re.match(r"Takım\s*(\d+)", max(parcalar(ham[n]), key=lambda p: p["size"])["text"])
    if not m or int(m.group(1)) != n + 1:
        sys.exit("Sayfa %d'in başlığı 'Takım %d' değil. Hiçbir şey yüklenmedi." % (n + 1, n + 1))
if "Özet" not in max(parcalar(ham[TAKIM]), key=lambda p: p["size"])["text"]:
    sys.exit("Son sayfa özet değil. Hiçbir şey yüklenmedi.")

rapor = {"lise_hucre": 0, "sinif_eki": 0, "uni_okul": 0, "not": []}
calis = pymupdf.open(yollar[0])
bilgi = [girisli_sayfa(calis, n, rapor) for n in range(TAKIM)]
acik, girisli = pymupdf.open(), pymupdf.open()
for n, b in enumerate(bilgi):
    acik_sayfa(acik, calis, n, b)
girisli.insert_pdf(calis, to_page=TAKIM - 1)
ozet_sayfa(acik, ham[TAKIM], False)
ozet_sayfa(girisli, ham[TAKIM], True)

# Özet sayfasında lider ve koordinatör dışında kişi adı kalmamalı.
tab = parcalar(ham[TAKIM])
izin = metin(tab[:0]) + " ".join(p["text"] for p in tab if p["r"].y1 < tablo(ham[TAKIM], tab)[2])
uyeler = set()
for n in range(TAKIM):
    ps = parcalar(ham[n])
    sutun, satirlar, _ = tablo(ham[n], ps)
    uyeler |= {metin([p for p in hucre(ps, sutun[0], y) if kalin(p)]) for y in satirlar}
yasak = [a for a in uyeler if a not in izin]

# Kırpılan alanların dışında kalan metin de PDF'te durur; denetim ve görüntü için düz sayfa metni kullanılır.
denetle(girisli, "giris", yasak)
for n in range(TAKIM):
    gorunen = "".join(x[4] for x in acik[n].get_text("words", clip=acik[n].rect, flags=BAYRAK & ~pymupdf.TEXT_PRESERVE_IMAGES))
    if "Neden?" in gorunen or "Dikkat" in gorunen:
        sys.exit("Durdu: açık küme sayfa %d iç not içeriyor." % (n + 1))
denetle(acik, "acik", yasak)

onizleme = os.path.join(GIZLI, "takim-onizleme")
kumeler = {"acik": (acik, KOVA), "giris": (girisli, KOVA_GIRIS)}
cikti = {}
for ad, (belge, _) in kumeler.items():
    os.makedirs(os.path.join(onizleme, ad), exist_ok=True)
    for n, s in enumerate(belge, 1):
        z = GENISLIK / s.rect.width
        veri = s.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False).tobytes("jpeg", jpg_quality=KALITE)
        cikti[ad, n] = veri
        open(os.path.join(onizleme, ad, "sayfa-%02d.jpg" % n), "wb").write(veri)
print("%d takım + özet. Çıkarılan: %d lise gerekçesi, %d sınıf eki, %d üniversite satırında okul/şehir/sınıf cümlesi."
      % (TAKIM, rapor["lise_hucre"], rapor["sinif_eki"], rapor["uni_okul"]))
print("\n".join(rapor["not"]))
print("Önizleme: _gizli/takim-onizleme/acik ve /giris")

if "--yukle" in sys.argv:
    ayar = ayarlar()
    for (ad, n), veri in cikti.items():
        istek(ayar, "POST", "/storage/v1/object/%s/sayfa-%02d.jpg" % (kumeler[ad][1], n), ham=veri,
              basliklar={"Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "max-age=60"})
        if ad == "acik":
            istek(ayar, "PATCH", "/rest/v1/takim_sayfa?no=eq.%d" % (n if n <= TAKIM else 0), {"hazir": True}, basliklar={"Prefer": "return=minimal"})
    yol = os.path.join(KOK, "data", "teams.json")
    t = json.load(open(yol, encoding="utf-8"))
    t["adet"] = TAKIM
    with open(yol, "w", encoding="utf-8") as f:
        json.dump(t, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("İki küme yüklendi (%d + %d görüntü)." % (TAKIM + 1, TAKIM + 1))
