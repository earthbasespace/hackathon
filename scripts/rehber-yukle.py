#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Bilgilendirme rehberinin PDF'ini sayfa sayfa görüntüye çevirir. PDF'in kendisi siteye ve repoya girmez.

Kullanım:  python3 scripts/rehber-yukle.py PDF_YOLU            (_gizli/rehber-onizleme/ içine yazar)
           python3 scripts/rehber-yukle.py PDF_YOLU --yukle    ("rehber" kovasına yükler, _gizli/kapali/uc/data/rehber.json'u yazar)
PyMuPDF ve Pillow gerekir. Word belgesi önce PDF olarak kaydedilir.
"""
import io
import json
import os
import sys

import pymupdf
from PIL import Image

from ortak import KOK, ayarlar, istek

KOVA, GENISLIK = "rehber", 2000
if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    sys.exit(__doc__)
onizleme = os.path.join(KOK, "_gizli", "rehber-onizleme")
os.makedirs(onizleme, exist_ok=True)
belge, resimler, baglar = pymupdf.open(sys.argv[1]), [], []
for i, s in enumerate(belge):
    p = s.get_pixmap(matrix=pymupdf.Matrix(GENISLIK / s.rect.width, GENISLIK / s.rect.width))
    b = io.BytesIO()
    Image.frombytes("RGB", (p.width, p.height), p.samples).save(b, "WEBP", quality=88, method=6)
    resimler.append(b.getvalue())
    open(os.path.join(onizleme, "sayfa-%02d.webp" % (i + 1)), "wb").write(resimler[-1])
    # Bağlantıların sayfadaki yeri (yüzde): görüntünün üstüne tıklanabilir alan olarak konur.
    for l in s.get_links():
        if str(l.get("uri", "")).startswith("https://"):
            r, W, H = l["from"], s.rect.width, s.rect.height
            baglar.append({"sayfa": i + 1, "x": round(r.x0 / W * 100, 2), "y": round(r.y0 / H * 100, 2),
                           "en": round(r.width / W * 100, 2), "boy": round(r.height / H * 100, 2), "url": l["uri"]})
print("%d sayfa, %d bağlantı, %d KB" % (len(resimler), len(baglar), sum(map(len, resimler)) // 1024))
if "--yukle" in sys.argv:
    ayar = ayarlar()
    for i, r in enumerate(resimler):
        istek(ayar, "POST", "/storage/v1/object/%s/sayfa-%02d.webp" % (KOVA, i + 1), ham=r,
              basliklar={"Content-Type": "image/webp", "x-upsert": "true", "cache-control": "max-age=300"})
    with open(os.path.join(KOK, "_gizli", "kapali", "uc", "data", "rehber.json"), "w", encoding="utf-8") as f:
        json.dump({"not": "Elle düzenleme: scripts/rehber-yukle.py yazar. Sayfa görüntüleri özel kovadadır, yalnızca girişli hesaplar açar.",
                   "sayfa": len(resimler), "en": belge[0].rect.width, "boy": belge[0].rect.height, "baglar": baglar}, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("Yüklendi.")
