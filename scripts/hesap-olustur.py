#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Hesapları (11 takım, 1 jüri/organizatör, 1 misafir (salt okur) ve .env.local'de GERI_OKUR_ID varsa geri bildirim okuyucusu) açar ve profillerini yazar. Tekrar çalıştırılabilir:
var olan hesabın şifresine dokunmaz. Çıktıya şifre yazılmaz.

Kullanım:  python3 scripts/hesap-olustur.py
"""
import sys

from ortak import Hata, alan_adi, ayarlar, baslangic, hesaplar, istek, kullanicilar

ayar = ayarlar()
alan = alan_adi()
var = kullanicilar(ayar)
for h in hesaplar(ayar):
    posta = "%s@%s" % (h["id"], alan)
    if posta in var:
        uid, durum = var[posta], "zaten var"
    else:
        try:
            uid = istek(ayar, "POST", "/auth/v1/admin/users", {
                "email": posta, "password": baslangic(ayar, h["id"]), "email_confirm": True,
                "user_metadata": {"baslangic_sifresi": True},
            })["id"]
        except Hata as e:
            if "email" in e.govde.lower():
                sys.exit("Supabase '%s' alan adını kabul etmedi (HTTP %s). assets/js/giris-ayar.js içindeki 'alan' değerini "
                         "sırayla giris.test, sonra example.org yap ve yeniden çalıştır." % (alan, e.kod))
            raise
        durum = "oluşturuldu"
    istek(ayar, "POST", "/rest/v1/profiller?on_conflict=kullanici_id",
          {"kullanici_id": uid, "rol": h["rol"], "takim_no": h["takim_no"], "geri_okur": h.get("geri_okur", False),
           "misafir": h.get("misafir", False)},
          basliklar={"Prefer": "resolution=merge-duplicates,return=minimal"})
    print("%-20s %s" % (h["id"], durum))
