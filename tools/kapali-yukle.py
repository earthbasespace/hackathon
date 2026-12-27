#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Kapalı içeriği (_gizli/kapali/) Supabase'deki özel "kapali" kovasına yükler. Kaynaklar yalnızca yereldedir, repoya girmez.

  _gizli/kapali/uc/…    tam yetkili hesaplar        sayfa/*.html, data/*.json, i18n/*.json, dosya/ (video, PDF, kit)
  _gizli/kapali/juri/…  bütün jüri hesapları
  _gizli/kapali/ortak/… jüriler ve takımlar (SSS)

Kullanım:  python3 tools/kapali-yukle.py            (hepsi)
           python3 tools/kapali-yukle.py uc/data    (yalnızca bu yolla başlayanlar)
"""
import mimetypes
import os
import sys
import urllib.parse

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from ortak import KOK, ayarlar, istek   # noqa: E402

KAYNAK = os.path.join(KOK, "_gizli", "kapali")
ayar, on, n = ayarlar(), sys.argv[1] if len(sys.argv) > 1 else "", 0
for kok, _, adlar in os.walk(KAYNAK):
    for ad in sorted(adlar):
        yol = os.path.join(kok, ad)
        hedef = os.path.relpath(yol, KAYNAK)
        if hedef.split(os.sep)[0] not in ("uc", "juri", "ortak") or not hedef.startswith(on) or ad.startswith("."):
            continue
        tur = "text/plain; charset=utf-8" if ad.endswith((".md", ".txt")) else mimetypes.guess_type(ad)[0] or "application/octet-stream"
        istek(ayar, "POST", "/storage/v1/object/kapali/" + urllib.parse.quote(hedef), ham=open(yol, "rb").read(),
              basliklar={"Content-Type": tur, "x-upsert": "true", "cache-control": "no-cache" if "/dosya/" not in hedef else "max-age=3600"})
        n += 1
print("Yüklendi: %d dosya" % n)
