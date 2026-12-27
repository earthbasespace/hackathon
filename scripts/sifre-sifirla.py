#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Bir hesabın şifresini başlangıç değerine döndürür. Çıktıya şifre yazılmaz.

Kullanım:  python3 scripts/sifre-sifirla.py 4       (takım no)
           python3 scripts/sifre-sifirla.py juri
           python3 scripts/sifre-sifirla.py geri    (geri bildirim okuyucusu)
"""
import sys
from datetime import datetime, timezone

from ortak import alan_adi, ayarlar, baslangic, hesaplar, istek, kullanicilar

if len(sys.argv) != 2:
    sys.exit(__doc__)
ayar = ayarlar()
secim = [h for h in hesaplar(ayar) if sys.argv[1] == (str(h["takim_no"]) if h["takim_no"] else "geri" if h.get("geri_okur") else "juri")]
if not secim:
    sys.exit("Takım no 1-11, 'juri' ya da 'geri' olmalı.")
kimlik = secim[0]["id"]
uid = kullanicilar(ayar).get("%s@%s" % (kimlik, alan_adi()))
if not uid:
    sys.exit("%s hesabı yok. Önce scripts/hesap-olustur.py çalıştır." % kimlik)
istek(ayar, "PUT", "/auth/v1/admin/users/" + uid,
      {"password": baslangic(ayar, kimlik), "user_metadata": {"baslangic_sifresi": True}})
if secim[0]["takim_no"]:   # Hesabım sayfasında takım güncel şifreyi ve kimin sıfırladığını görür
    istek(ayar, "POST", "/rest/v1/sifre_durum?on_conflict=takim_no",
          {"takim_no": secim[0]["takim_no"], "sifre": baslangic(ayar, kimlik), "guncelleyen": "Organizatör", "islem": "sifirla", "zaman": datetime.now(timezone.utc).isoformat()},
          basliklar={"Prefer": "resolution=merge-duplicates,return=minimal"})
print("%s: şifre başlangıç değerine döndü." % kimlik)
