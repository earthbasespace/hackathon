#!/usr/bin/env python3
"""Bir hesabın şifresini başlangıç değerine döndürür. Çıktıya şifre yazılmaz.

Kullanım:  python3 scripts/sifre-sifirla.py 4       (takım no)
           python3 scripts/sifre-sifirla.py juri
"""
import sys

from ortak import alan_adi, ayarlar, baslangic, hesaplar, istek, kullanicilar

if len(sys.argv) != 2:
    sys.exit(__doc__)
secim = [h for h in hesaplar() if sys.argv[1] == (str(h["takim_no"]) if h["takim_no"] else "juri")]
if not secim:
    sys.exit("Takım no 1-11 ya da 'juri' olmalı.")
ayar = ayarlar()
kimlik = secim[0]["id"]
uid = kullanicilar(ayar).get("%s@%s" % (kimlik, alan_adi()))
if not uid:
    sys.exit("%s hesabı yok. Önce scripts/hesap-olustur.py çalıştır." % kimlik)
istek(ayar, "PUT", "/auth/v1/admin/users/" + uid,
      {"password": baslangic(ayar, kimlik), "user_metadata": {"baslangic_sifresi": True}})
print("%s: şifre başlangıç değerine döndü." % kimlik)
