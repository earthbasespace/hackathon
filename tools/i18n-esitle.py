#!/usr/bin/env python3
"""TR/EN sözlüklerini denetler ve TR sözlüğünü sayfalardan günceller.

- Sayfalardaki data-i18n / data-i18n-attr anahtarlarının Türkçe metni HTML'den okunur ve i18n/tr.json'a yazılır
  (HTML'de olmayan, yalnızca JS'de kullanılan anahtarlar tr.json'da korunur).
- JS dosyalarında I.t('anahtar') ile kullanılan anahtarlar da denetlenir.
- Eksik ya da fazla anahtarlar listelenir. Eksik varsa çıkış kodu 1.

Kullanım:  python3 tools/i18n-esitle.py
"""
import glob
import json
import os
import re
import sys
from collections import OrderedDict

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
os.chdir(KOK)


def bosluk(s):
    return re.sub(r"\s+", " ", s).strip()


html_anahtar = OrderedDict()
celiski = []
for yol in sorted(glob.glob("*.html")):
    s = open(yol, encoding="utf-8").read()
    # Metin anahtarları: <etiket ... data-i18n="k" ...>içerik</etiket>
    for m in re.finditer(r"<(\w+)((?:\s[^>]*?)?)\sdata-i18n=\"([^\"]+)\"([^>]*)>(.*?)</\1>", s, re.S):
        etiket, once, k, sonra, ic = m.groups()
        attrs = once + sonra
        html = "data-i18n-html" in attrs
        deger = bosluk(ic) if html else bosluk(re.sub(r"<[^>]+>", "", ic))
        deger = deger.replace("&amp;", "&")
        if k in html_anahtar and html_anahtar[k] != deger:
            celiski.append((yol, k, html_anahtar[k], deger))
        html_anahtar.setdefault(k, deger)
    # Öznitelik anahtarları
    for m in re.finditer(r"<\w+([^>]*?)data-i18n-attr=\"([^\"]+)\"([^>]*)>", s, re.S):
        attrs = m.group(1) + m.group(3)
        for cift in m.group(2).split(";"):
            ad, k = [x.strip() for x in cift.split(":")]
            am = re.search(r"\s%s=\"([^\"]*)\"" % re.escape(ad), attrs)
            if am:
                html_anahtar.setdefault(k, am.group(1))

js_anahtar = set()
for yol in glob.glob("assets/js/*.js"):
    # I.t('k') ya da yerel sarmalayıcı t('k') (takim-onerileri.js)
    for m in re.finditer(r"(?:I\.|(?<![\w.]))t\('([^']+)'", open(yol, encoding="utf-8").read()):
        k = m.group(1)
        if not k.endswith((".", "-")):
            js_anahtar.add(k)
# Dinamik anahtarlar (main.js: 'adim.' + id + '.baslik' vb.)
for aid in ("giris", "takim", "faz", "teslim"):
    for son in ("baslik", "metin", "bag"):
        js_anahtar.add("adim.%s.%s" % (aid, son))
# takim-onerileri.js: 'oneri.k12-' + katılım şekli
for ks in ("var-olan-takima", "fikir-ve-takim", "kendi-takimini-getirir"):
    js_anahtar.add("oneri.k12-" + ks)


def oku(yol):
    try:
        return json.load(open(yol, encoding="utf-8"), object_pairs_hook=OrderedDict)
    except FileNotFoundError:
        return OrderedDict()


tr = oku("i18n/tr.json")
en = oku("i18n/en.json")
yeni_tr = OrderedDict()
for k, v in html_anahtar.items():
    yeni_tr[k] = v
gerekli_on = set(html_anahtar) | js_anahtar
for k, v in tr.items():
    if k not in yeni_tr and k in gerekli_on:   # yalnızca JS'de kullanılan anahtarlar korunur; artık kullanılmayanlar silinir
        yeni_tr[k] = v
os.makedirs("i18n", exist_ok=True)
with open("i18n/tr.json", "w", encoding="utf-8") as f:
    json.dump(yeni_tr, f, ensure_ascii=False, indent=2)
    f.write("\n")

hata = False
gerekli = set(html_anahtar) | js_anahtar
for ad, sozluk in (("tr", yeni_tr), ("en", en)):
    eksik = sorted(k for k in gerekli if k not in sozluk)
    if eksik:
        hata = True
        print("[%s] eksik %d anahtar:" % (ad, len(eksik)))
        for k in eksik:
            print("   ", k)
fazla = sorted(k for k in en if k not in yeni_tr)
if fazla:
    print("[en] tr.json'da olmayan %d anahtar: %s" % (len(fazla), ", ".join(fazla)))
for yol, k, a, b in celiski:
    print("[uyarı] %s: '%s' farklı metinlerle kullanılmış: '%s' / '%s'" % (yol, k, a, b))
print("TR: %d anahtar · EN: %d anahtar" % (len(yeni_tr), len(en)))
sys.exit(1 if hata else 0)
