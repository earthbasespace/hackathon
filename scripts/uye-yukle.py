#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Takım listesi PDF'inden üye adlarını ve statülerini okuyup "uyeler" tablosuna yazar (soru formu ve Fazlar'daki ad listesi).
Statü (unvan) rol ve unvan ekinden üretilir, hocanın kısaltmalarıyla: "DR · Koordinatör", "YL · Takım Lideri", "L · Lisans", "K12 · Genç Kâşif" ...
Lise öğrencisinin sınıfı ve okulu yazılmaz; yalnızca "K12 · Genç Kâşif" (lise takımında lider ise "K12 · Takım Lideri").
Adlar repoya ve ekrana yazılmaz; yalnızca takım başına sayı gösterilir.

Kullanım:  python3 scripts/uye-yukle.py PDF_YOLU            (yalnızca sayar)
           python3 scripts/uye-yukle.py PDF_YOLU --yukle    (tabloyu baştan yazar)
Beklenen düzen: her takım yeni sayfada "Takım N" ile başlar, ikinci satırda "K kişi" yazar; tabloda her kişinin
adının altındaki satır rolüdür. Koordinatör takıma sayılmadığı için takım başına K + 1 ad beklenir.
"""
import re
import sys

import pymupdf

from ortak import ayarlar, istek

B, K = "A-ZÇĞİÖŞÜÂÎÛ", "a-zçğıöşüâîû'’-"
AD = re.compile(r"[%s][%s]+(?: [%s][%s]+){1,3}(?: \([^)]*\))?" % (B, K, B, K))
ROL = re.compile(r"(Takım Üyesi|Takım Lideri|Koordinatör|Genç Kâşif)\b")
if len(sys.argv) < 2 or sys.argv[1].startswith("-"):
    sys.exit(__doc__)
takim, adlar, beklenen, koor, unvanlar, lise_takimi = None, {}, {}, {}, {}, False


def unvan(ek, rol):
    """Statü, hocanın kısaltmalarıyla (DR / YL / L / K12) başlar: "DR · Koordinatör", "YL · Takım Lideri", "L · Lisans", "K12 · Genç Kâşif"."""
    ek = (ek or "").strip("()")
    if rol.startswith("Koordinatör"):
        return "DR · Koordinatör"
    kod = {"YL": "YL", "YL mezunu": "YL mezunu", "DR": "DR", "L": "L"}.get(ek)
    if rol.startswith("Takım Lideri"):
        return (kod or "K12") + " · Takım Lideri" if (kod or lise_takimi or ek) else "Takım Lideri"
    if rol.startswith("Genç Kâşif") or lise_takimi:
        return "K12 · Genç Kâşif"
    return {"YL": "YL · Yüksek lisans", "L": "L · Lisans", "DR": "DR · Doktora"}.get(kod, kod) or "Takım Üyesi"


for sayfa in pymupdf.open(sys.argv[1]):
    L = [x.strip() for x in sayfa.get_text(flags=pymupdf.TEXTFLAGS_TEXT & ~pymupdf.TEXT_PRESERVE_LIGATURES).splitlines() if x.strip()]
    if not L or L[0].startswith("Özet"):
        break
    for i, x in enumerate(L):
        m = re.match(r"Takım (\d+)\b", x)
        if m and i == 0:
            takim = int(m.group(1))
            lise_takimi = "Lise" in x
            continue
        m = re.match(r"(\d+) (?:lise öğrencisi|kişi)", x)
        if m and takim not in beklenen:
            beklenen[takim] = int(m.group(1))
        if takim and i + 1 < len(L) and ROL.match(L[i + 1]) and AD.fullmatch(x):
            ad = re.sub(r" \([^)]*\)$", "", x)
            ek = re.search(r"\([^)]*\)$", x)
            if ad not in adlar.setdefault(takim, []):
                adlar[takim].append(ad)
                unvanlar[(takim, ad)] = unvan(ek.group(0) if ek else "", L[i + 1])
                koor[takim] = koor.get(takim, 0) + L[i + 1].startswith("Koordinatör")
sorun = False
for t in sorted(adlar):
    # Birden çok takımda yer alan (ör. iki takımın lideri) kişiler yalnızca bir takımın sayısına katılmış olabilir.
    ortak = sum(1 for a in adlar[t] if any(a in adlar[u] for u in adlar if u != t))
    uye = len(adlar[t]) - koor.get(t, 0)
    ok = beklenen.get(t, -1) <= uye <= beklenen.get(t, -1) + ortak and koor.get(t, 0) >= 1
    sorun |= not ok
    print("Takım %2d: %2d ad%s" % (t, len(adlar[t]), "" if ok else "  (beklenen %s + %d koordinatör)" % (beklenen.get(t), koor.get(t, 0))))
from collections import Counter
print("Statüler:", ", ".join("%s %d" % kv for kv in sorted(Counter(unvanlar.values()).items())))
if sorun:
    sys.exit("Sayılar tutmuyor; PDF düzeni değişmiş olabilir. Yüklenmedi.")
if "--yukle" in sys.argv:
    ayar = ayarlar()
    istek(ayar, "DELETE", "/rest/v1/uyeler?takim_no=in.(%s)" % ",".join(map(str, sorted(adlar))))  # PDF dışı takımlar (ör. demo) korunur
    istek(ayar, "POST", "/rest/v1/uyeler", [{"takim_no": t, "ad": a, "unvan": unvanlar[(t, a)]} for t in adlar for a in adlar[t]])
    print("Yüklendi: %d ad" % sum(map(len, adlar.values())))
