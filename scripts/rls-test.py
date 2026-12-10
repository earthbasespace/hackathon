#!/usr/bin/env python3
"""Erişim kurallarını gerçek anon anahtar ve gerçek oturumlarla sınar. Yazdıklarını geri alır.
Hesaplar hâlâ başlangıç şifresindeyken çalıştır.

Kullanım:  python3 scripts/rls-test.py [--yazmadan]
--yazmadan: takım satırlarına yazmayı hiç denemez (gerçek teslimler başladıktan sonra bunu kullan).
"""
import secrets
import sys

from ortak import KOVA, Hata, alan_adi, ayarlar, baslangic, istek

YAZ = "--yazmadan" not in sys.argv
ayar = ayarlar()
ANON = ayar["SUPABASE_ANON_KEY"]
hata = 0


def denetle(ad, tamam):
    global hata
    hata += 0 if tamam else 1
    print(("GECTI  " if tamam else "KALDI  ") + ad)


def oturum(kimlik):
    return istek(ayar, "POST", "/auth/v1/token?grant_type=password",
                 {"email": "%s@%s" % (kimlik, alan_adi()), "password": baslangic(ayar, kimlik)}, anahtar=ANON)["access_token"]


def cagir(jeton, yontem, yol, veri=None):
    """Satır listesi; reddedilirse HTTP kodu döner."""
    try:
        return istek(ayar, yontem, yol, veri, anahtar=ANON, jeton=jeton, basliklar={"Prefer": "return=representation"})
    except Hata as e:
        return e.kod


T, F = "/rest/v1/teslim_baglanti", "/rest/v1/takim_faz"
t1, juri = oturum("earthbase-takim1"), oturum("earthbase-juri")
IMZA = "/storage/v1/object/sign/%s/" % KOVA


def imza(jeton, yol):
    """İmzalı bağlantı alabiliyor mu?"""
    return isinstance(cagir(jeton, "POST", yol, {"expiresIn": 60}), dict)


r = cagir(t1, "GET", T + "?select=takim_no")
denetle("takım 1 yalnızca kendi 7 satırını okur", len(r) == 7 and all(x["takim_no"] == 1 for x in r))
denetle("takım 1, takım 2 satırını okuyamaz", cagir(t1, "GET", T + "?takim_no=eq.2") == [])
denetle("jüri 11 takımın hepsini okur", len(cagir(juri, "GET", T + "?select=takim_no")) == 77)

if YAZ:
    onceki = istek(ayar, "GET", T + "?takim_no=eq.1&alan=eq.diger2&select=url,guncelleme")[0]
    son_id = (istek(ayar, "GET", "/rest/v1/teslim_gecmis?select=id&order=id.desc&limit=1") or [{"id": 0}])[0]["id"]
    try:
        denetle("takım 1, takım 2 satırını yazamaz", cagir(t1, "PATCH", T + "?takim_no=eq.2&alan=eq.sunum", {"url": "https://example.com/x"}) == [])
        denetle("takım 1, takım 2 fazını yazamaz", cagir(t1, "PATCH", F + "?takim_no=eq.2", {"faz": 1}) == [])
        r = cagir(t1, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": "https://example.com/rls-test"})
        denetle("takım 1 kendi satırını yazar, tarih düşer", isinstance(r, list) and len(r) == 1 and bool(r[0]["guncelleme"]))
        denetle("https olmayan bağlantı reddedilir", cagir(t1, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": "javascript:alert(1)"}) == 400)
        r = cagir(t1, "GET", "/rest/v1/teslim_gecmis?id=gt.%d" % son_id)
        denetle("değişiklik geçmişe düşer", len(r) == 1 and r[0]["yeni_url"] == "https://example.com/rls-test")
        denetle("takım silemez", cagir(t1, "DELETE", T + "?takim_no=eq.1&alan=eq.diger2") in (401, 403))
        denetle("takım rolünü değiştiremez", cagir(t1, "PATCH", "/rest/v1/profiller?takim_no=eq.1", {"rol": "juri", "takim_no": None}) in (401, 403))
        denetle("jüri bağlantı yazamaz", cagir(juri, "PATCH", T + "?takim_no=eq.1&alan=eq.sunum", {"url": "https://example.com/x"}) == [])
        denetle("jüri faz yazamaz", cagir(juri, "PATCH", F + "?takim_no=eq.1", {"faz": 1}) == [])
    finally:   # bağlantı eski hâline, testin geçmiş satırları silinir
        istek(ayar, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"url": onceki["url"]})
        istek(ayar, "DELETE", "/rest/v1/teslim_gecmis?takim_no=eq.1&alan=eq.diger2&id=gt.%d" % son_id)
        istek(ayar, "PATCH", T + "?takim_no=eq.1&alan=eq.diger2", {"guncelleme": onceki["guncelleme"]})

# Girişsiz (anon): yalnızca takım sayfası görüntüleri. Yazma denemeleri var olmayan satıra (takim_no = 0) yapılır.
for tablo in ("teslim_baglanti", "takim_faz", "takimlar", "teslim_gecmis", "profiller"):
    denetle("girişsiz %s okuyamaz" % tablo, cagir(ANON, "GET", "/rest/v1/" + tablo) in (401, 403))
denetle("girişsiz teslim ve faz yazamaz", cagir(ANON, "PATCH", T + "?takim_no=eq.0", {"url": ""}) in (401, 403)
        and cagir(ANON, "PATCH", F + "?takim_no=eq.0", {"faz": 1}) in (401, 403)
        and cagir(ANON, "PATCH", "/rest/v1/takim_sayfa?no=eq.99", {"hazir": True}) in (401, 403))
denetle("girişsiz 12 sayfanın hepsi için imzalı bağlantı alır", all(imza(ANON, IMZA + "sayfa-%02d.jpg" % n) for n in range(1, 13)))
denetle("girişli takım ve jüri de alır", imza(t1, IMZA + "sayfa-07.jpg") and imza(juri, IMZA + "sayfa-07.jpg"))
denetle("kova herkese açık adresten okunamaz", isinstance(cagir(ANON, "GET", "/storage/v1/object/public/%s/sayfa-01.jpg" % KOVA), int))
denetle("girişsiz kovaları listeleyemez", cagir(ANON, "GET", "/storage/v1/bucket") == [])

# Geçici dosya ve geçici özel kova: politika yalnızca sayfa-01..12 için geçerli olmalı.
kova2, JPG = "rls-test-%s" % secrets.token_hex(4), {"Content-Type": "image/jpeg"}
istek(ayar, "POST", "/storage/v1/bucket", {"id": kova2, "name": kova2, "public": False})
try:
    istek(ayar, "POST", "/storage/v1/object/%s/sayfa-01.jpg" % kova2, ham=b"x", basliklar=JPG)
    istek(ayar, "POST", "/storage/v1/object/%s/rls-test.jpg" % KOVA, ham=b"x", basliklar=JPG)
    denetle("girişsiz başka kovayı okuyamaz", not imza(ANON, "/storage/v1/object/sign/%s/sayfa-01.jpg" % kova2)
            and isinstance(cagir(ANON, "GET", "/storage/v1/object/authenticated/%s/sayfa-01.jpg" % kova2), int)
            and cagir(ANON, "POST", "/storage/v1/object/list/" + kova2, {"prefix": ""}) == [])
    denetle("girişsiz aynı kovadaki başka dosyayı okuyamaz", not imza(ANON, IMZA + "rls-test.jpg"))
    l = cagir(ANON, "POST", "/storage/v1/object/list/" + KOVA, {"prefix": ""})
    denetle("girişsiz listede yalnızca 12 sayfa görünür", sorted(x["name"] for x in l) == ["sayfa-%02d.jpg" % n for n in range(1, 13)])
    try:
        istek(ayar, "POST", "/storage/v1/object/%s/rls-test2.jpg" % KOVA, ham=b"x", anahtar=ANON, basliklar=JPG)
        yukledi = True
    except Hata:
        yukledi = False
    cagir(ANON, "DELETE", "/storage/v1/object/%s/rls-test.jpg" % KOVA)
    kalan = [x["name"] for x in istek(ayar, "POST", "/storage/v1/object/list/" + KOVA, {"prefix": "", "search": "rls-test"})]
    denetle("girişsiz dosya yükleyemez ve silemez", not yukledi and kalan == ["rls-test.jpg"])
finally:
    for yol in ("object/%s/sayfa-01.jpg" % kova2, "object/%s/rls-test.jpg" % KOVA, "object/%s/rls-test2.jpg" % KOVA, "bucket/" + kova2):
        try:
            istek(ayar, "DELETE", "/storage/v1/" + yol)
        except Hata:
            pass

# Yeni kayıt açık kalsa bile: profili olmayan bir hesap hiçbir şey görmemeli. Geçici hesap açılır ve silinir.
gecici = "rls-test-%s" % secrets.token_hex(4)
sifre = secrets.token_urlsafe(16)
uid = istek(ayar, "POST", "/auth/v1/admin/users", {"email": "%s@%s" % (gecici, alan_adi()), "password": sifre, "email_confirm": True})["id"]
try:
    j = istek(ayar, "POST", "/auth/v1/token?grant_type=password", {"email": "%s@%s" % (gecici, alan_adi()), "password": sifre}, anahtar=ANON)["access_token"]
    denetle("profilsiz hesap teslim verisi, takım adı ve geçmiş göremez",
            all(cagir(j, "GET", "/rest/v1/" + x) == [] for x in ("teslim_baglanti", "takim_faz", "takimlar", "teslim_gecmis", "profiller")))
    denetle("profilsiz hesap takım sayfasını açamaz", not imza(j, IMZA + "sayfa-01.jpg"))
    denetle("profilsiz hesap kendine profil açamaz", cagir(j, "POST", "/rest/v1/profiller", {"kullanici_id": uid, "rol": "juri"}) in (401, 403))
finally:
    istek(ayar, "DELETE", "/auth/v1/admin/users/" + uid)

denetle("yeni kayıt (sign up) kapalı", istek(ayar, "GET", "/auth/v1/settings", anahtar=ANON)["disable_signup"] is True)

sys.exit("%d test kaldı" % hata if hata else 0)
