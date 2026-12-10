#!/usr/bin/env python3
"""Takım listesi PDF'ini sayfa görüntülerine çevirip özel Storage kovasına yükler.
Sayfa 1-11 takımlar, 12 özet. Görüntüler diske kalıcı yazılmaz, repoya girmez.

Kullanım:  python3 scripts/takim-sayfalari-yukle.py PDF_YOLU --temizlendi
           python3 scripts/takim-sayfalari-yukle.py --yer-tutucu
--temizlendi: PDF'te yayınlanmaması gereken bilgi kalmadığını (Said onayladı) belirtir; onsuz yükleme yapılmaz.
Gerekli: PyMuPDF (pip install pymupdf).
"""
import re
import sys

import pymupdf

from ortak import KOVA, ayarlar, istek

GENISLIK, KALITE, SAYFA = 1600, 80, 12


def goruntu(sayfa):
    z = GENISLIK / sayfa.rect.width
    return sayfa.get_pixmap(matrix=pymupdf.Matrix(z, z), alpha=False).tobytes("jpeg", jpg_quality=KALITE)


def yer_tutucu_belge():
    d = pymupdf.open()
    for n in range(1, SAYFA + 1):
        s = d.new_page(width=842, height=595)
        s.draw_rect(pymupdf.Rect(20, 20, 822, 575), color=(.2, .5, .6), width=2)
        s.insert_text((60, 110), "Ozet" if n == SAYFA else "Takim %d" % n, fontsize=44)
        s.insert_text((60, 160), "Yer tutucu sayfa. Gercek liste hazirlaniyor.", fontsize=18)
        for i in range(8):
            s.draw_line((60, 220 + i * 40), (782, 220 + i * 40), color=(.7, .7, .7))
        s.insert_text((690, 560), "sag alt kose", fontsize=12)
    return d


arg = sys.argv[1:]
gercek = "--yer-tutucu" not in arg
if gercek:
    yollar = [a for a in arg if not a.startswith("--")]
    if len(yollar) != 1:
        sys.exit(__doc__)
    if "--temizlendi" not in arg:
        sys.exit("Durdu: PDF temizlendi mi? Onaydan sonra --temizlendi ekle.")
    belge = pymupdf.open(yollar[0])
    if len(belge) != SAYFA:
        sys.exit("Beklenen %d sayfa, bulunan %d. Sayfa 1-11 takımlar, 12 özet olmalı." % (SAYFA, len(belge)))
    metinler = [sayfa.get_text() for sayfa in belge]
    if any("Neden?" in m or "Dikkat edilecekler" in m for m in metinler):
        sys.exit("Durdu: bu PDF iç notlar içeriyor (temizlenmemiş sürüm). Hiçbir şey yüklenmedi.")
    if not any(m.strip() for m in metinler):
        print("Not: PDF'te metin katmanı yok; sayfa sırası otomatik denetlenemedi, gözle denetle.")
    else:
        for n in range(1, SAYFA):
            yazilar = [(p["size"], p["text"]) for b in belge[n - 1].get_text("dict")["blocks"] for l in b.get("lines", []) for p in l["spans"]]
            m = re.search(r"Takım\s*(\d+)", max(yazilar)[1] if yazilar else "")
            if not m or int(m.group(1)) != n:
                sys.exit("Sayfa %d'in başlığı 'Takım %d' değil. Sıralamayı denetle; hiçbir şey yüklenmedi." % (n, n))
else:
    belge = yer_tutucu_belge()

ayar = ayarlar()
for i, sayfa in enumerate(belge, 1):
    istek(ayar, "POST", "/storage/v1/object/%s/sayfa-%02d.jpg" % (KOVA, i), ham=goruntu(sayfa),
          basliklar={"Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "max-age=60"})
    istek(ayar, "PATCH", "/rest/v1/takim_sayfa?no=eq.%d" % (i % SAYFA), {"hazir": gercek}, basliklar={"Prefer": "return=minimal"})
print("%d sayfa yüklendi (%s)." % (len(belge), "gerçek liste" if gercek else "yer tutucu"))
