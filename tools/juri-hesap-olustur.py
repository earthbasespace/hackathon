#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Kişisel jüri hesaplarını açar, puanlama alanlarını ve profil ön bilgilerini yazar. Tekrar çalıştırılabilir:
var olan hesabın şifresine, jürinin düzenlediği profile ve puanlara dokunmaz; ekrana şifre yazmaz.

Hesap listesi repoda değildir: _gizli/juri-kaynak.json (no, id, ad, alanlar, ai_adina, grup, unvan, konum, uzmanlik, kurum, pozisyon).
Dağıtım listesi _gizli/juri-hesaplar.txt dosyasına yazılır. Anahtarlar .env.local'den okunur.

gozlemci: true olan hesap bütün jüri sayfalarını görür, puan veremez; jüri profili açılmaz.

Kullanım:  python3 tools/juri-hesap-olustur.py [id ...]   (id verilirse yalnızca o hesaplar işlenir)
"""
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
from ortak import KOK, alan_adi, ayarlar, baslangic, istek, kullanicilar  # noqa: E402

GIZLI = os.path.join(KOK, "_gizli")
liste = json.load(open(os.path.join(GIZLI, "juri-kaynak.json"), encoding="utf-8"))
ayar, alan = ayarlar(), alan_adi()
var = kullanicilar(ayar)
birlestir = {"Prefer": "resolution=merge-duplicates,return=minimal"}
yoksay = {"Prefer": "resolution=ignore-duplicates,return=minimal"}
satirlar = []
secili = sys.argv[1:]
for j in liste:
    satirlar.append("%-14s %-24s %s%s%s" % (j["id"], j["ad"], ",".join(j["alanlar"]), "  (AI adına: %s)" % ",".join(j["ai_adina"]) if j.get("ai_adina") else "", "  (gözlemci, puan veremez)" if j.get("gozlemci") else ""))
    if secili and j["id"] not in secili:
        continue
    posta = "%s@%s" % (j["id"], alan)
    uid, durum = var.get(posta), "zaten var"
    if not uid:
        uid = istek(ayar, "POST", "/auth/v1/admin/users", {
            "email": posta, "password": baslangic(ayar, j["id"]), "email_confirm": True,
            "user_metadata": {"baslangic_sifresi": True}})["id"]
        durum = "oluşturuldu"
    istek(ayar, "POST", "/rest/v1/profiller?on_conflict=kullanici_id",
          {"kullanici_id": uid, "rol": "juri", "takim_no": None, "geri_okur": False, "misafir": False, "gorunen_ad": j["ad"]}, basliklar=birlestir)
    istek(ayar, "POST", "/rest/v1/juri_yetki?on_conflict=kullanici_id",
          {"kullanici_id": uid, "no": j["no"], "alanlar": j["alanlar"], "ai_adina": j.get("ai_adina", []), "gozlemci": bool(j.get("gozlemci"))}, basliklar=birlestir)
    if not j.get("gozlemci"):
        istek(ayar, "POST", "/rest/v1/juri_profil?on_conflict=no",   # yalnızca ilk kez: jürinin düzenlediği profil ezilmez
              {k: j.get(k) for k in ("no", "grup", "ad", "unvan", "konum", "uzmanlik", "kurum", "pozisyon")}, basliklar=yoksay)
    print("%2d %-24s %s" % (j["no"], j["ad"], durum))
with open(os.path.join(GIZLI, "juri-hesaplar.txt"), "w", encoding="utf-8") as f:
    f.write("Jüri hesapları (kullanıcı adı, ad, puanlama alanı). İlk şifre kullanıcı adıyla aynıdır; ilk girişte Profilim'den değiştirilir.\n\n" + "\n".join(satirlar) + "\n")
print("Liste: _gizli/juri-hesaplar.txt")
