#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Erişim kurallarını gerçek anon anahtar ve gerçek oturumlarla sınar.
Gerçek hesapları ve şifrelerini kullanmaz: geçici bir takım (Takım 11), bir jüri ve bir geri bildirim okuyucusu hesabı açar, sonunda siler
(onay ve geri bildirim satırları hesapla birlikte silinir).

Kullanım:  python3 scripts/rls-test.py [--yaz]
--yaz: Takım 11'in "Diğer 2" alanına yazıp geri alan denemeleri de çalıştırır. Gerçek teslimler başladıktan sonra kullanma.
"""
import atexit
import json
import secrets
import sys
import urllib.parse

from ortak import KOVA, KOVA_GIRIS, TAKIMLAR, Hata, alan_adi, ayarlar, istek

YAZ = "--yaz" in sys.argv
NO = TAKIMLAR[-1]   # geçici takım hesabının bağlandığı takım
ayar = ayarlar()
ANON = ayar["SUPABASE_ANON_KEY"]
hata = 0


def denetle(ad, tamam):
    global hata
    hata += 0 if tamam else 1
    print(("GECTI  " if tamam else "KALDI  ") + ad)


gecici_hesaplar = []


def gecici_hesap(rol=None, takim_no=None, geri_okur=False):
    """Geçici hesap açar, oturum jetonu döndürür. rol yoksa profil satırı yazılmaz."""
    posta, sifre = "rls-test-%s@%s" % (secrets.token_hex(4), alan_adi()), secrets.token_urlsafe(16)
    uid = istek(ayar, "POST", "/auth/v1/admin/users", {"email": posta, "password": sifre, "email_confirm": True})["id"]
    gecici_hesaplar.append(uid)
    if rol:
        istek(ayar, "POST", "/rest/v1/profiller", {"kullanici_id": uid, "rol": rol, "takim_no": takim_no, "geri_okur": geri_okur}, basliklar={"Prefer": "return=minimal"})
    return uid, istek(ayar, "POST", "/auth/v1/token?grant_type=password", {"email": posta, "password": sifre}, anahtar=ANON)["access_token"]


@atexit.register
def temizle():
    for uid in gecici_hesaplar:
        istek(ayar, "DELETE", "/auth/v1/admin/users/" + uid)


def cagir(jeton, yontem, yol, veri=None):
    """Satır listesi; reddedilirse HTTP kodu döner."""
    try:
        return istek(ayar, yontem, yol, veri, anahtar=ANON, jeton=jeton, basliklar={"Prefer": "return=representation"})
    except Hata as e:
        return e.kod


T, F = "/rest/v1/teslim_baglanti", "/rest/v1/takim_faz"
(_, t1), (_, juri), (_, okur) = gecici_hesap("takim", NO), gecici_hesap("juri"), gecici_hesap("juri", geri_okur=True)
IMZA = "/storage/v1/object/sign/%s/" % KOVA
IMZA_GIRIS = "/storage/v1/object/sign/%s/" % KOVA_GIRIS
ONAY = {"kvkk": True, "ucret": True, "kurallar": True}
SON = len(TAKIMLAR) + 1   # özet sayfası


def imza(jeton, yol):
    """İmzalı bağlantı alabiliyor mu?"""
    return isinstance(cagir(jeton, "POST", yol, {"expiresIn": 60}), dict)


def cagir_yaz(jeton, tablo, veri):
    """Ekleme sonucu: 0 = eklendi, yoksa HTTP kodu. Eklenen satır geri okunmaz (takım kendi satırını da okuyamaz)."""
    try:
        istek(ayar, "POST", "/rest/v1/" + tablo, veri, anahtar=ANON, jeton=jeton, basliklar={"Prefer": "return=minimal"})
        return 0
    except Hata as e:
        return e.kod


r = cagir(t1, "GET", T + "?select=takim_no")
denetle("takım yalnızca kendi 7 satırını okur", len(r) == 7 and all(x["takim_no"] == NO for x in r))
denetle("takım 1, takım 2 satırını okuyamaz", cagir(t1, "GET", T + "?takim_no=eq.2") == [])
denetle("jüri bütün takımları okur", len(cagir(juri, "GET", T + "?select=takim_no")) == 7 * (len(TAKIMLAR) + 1))   # + örnek takım 12 (sayfa jüriye göstermez)

if YAZ:
    onceki = istek(ayar, "GET", T + "?takim_no=eq.%d&alan=eq.diger2&select=url,guncelleme" % NO)[0]
    son_id = (istek(ayar, "GET", "/rest/v1/teslim_gecmis?select=id&order=id.desc&limit=1") or [{"id": 0}])[0]["id"]
    try:
        denetle("takım, takım 2 satırını yazamaz", cagir(t1, "PATCH", T + "?takim_no=eq.2&alan=eq.sunum", {"url": "https://example.com/x"}) == [])
        denetle("takım, takım 2 fazını yazamaz", cagir(t1, "PATCH", F + "?takim_no=eq.2", {"faz": 1}) == [])
        r = cagir(t1, "PATCH", T + "?takim_no=eq.%d&alan=eq.diger2" % NO, {"url": "https://example.com/rls-test"})
        denetle("takım kendi satırını yazar, tarih düşer", isinstance(r, list) and len(r) == 1 and bool(r[0]["guncelleme"]))
        denetle("https olmayan bağlantı reddedilir", cagir(t1, "PATCH", T + "?takim_no=eq.%d&alan=eq.diger2" % NO, {"url": "javascript:alert(1)"}) == 400)
        r = cagir(t1, "GET", "/rest/v1/teslim_gecmis?id=gt.%d" % son_id)
        denetle("değişiklik geçmişe düşer", len(r) == 1 and r[0]["yeni_url"] == "https://example.com/rls-test")
        denetle("takım silemez", cagir(t1, "DELETE", T + "?takim_no=eq.%d&alan=eq.diger2" % NO) in (401, 403))
        denetle("takım rolünü değiştiremez", cagir(t1, "PATCH", "/rest/v1/profiller?takim_no=eq.%d" % NO, {"rol": "juri", "takim_no": None}) in (401, 403))
        denetle("jüri bağlantı yazamaz", cagir(juri, "PATCH", T + "?takim_no=eq.%d&alan=eq.sunum" % NO, {"url": "https://example.com/x"}) == [])
        denetle("jüri faz yazamaz", cagir(juri, "PATCH", F + "?takim_no=eq.%d" % NO, {"faz": 1}) == [])
    finally:   # bağlantı eski hâline, testin geçmiş satırları silinir
        istek(ayar, "PATCH", T + "?takim_no=eq.%d&alan=eq.diger2" % NO, {"url": onceki["url"]})
        istek(ayar, "DELETE", "/rest/v1/teslim_gecmis?takim_no=eq.%d&alan=eq.diger2&id=gt.%d" % (NO, son_id))
        istek(ayar, "PATCH", T + "?takim_no=eq.%d&alan=eq.diger2" % NO, {"guncelleme": onceki["guncelleme"]})

# Girişsiz (anon): yalnızca takım sayfası görüntüleri. Yazma denemeleri var olmayan satıra (takim_no = 0) yapılır.
for tablo in ("teslim_baglanti", "takim_faz", "takimlar", "teslim_gecmis", "profiller", "onay_kayit", "geri_bildirim"):
    denetle("girişsiz %s okuyamaz" % tablo, cagir(ANON, "GET", "/rest/v1/" + tablo) in (401, 403))
denetle("girişsiz teslim ve faz yazamaz", cagir(ANON, "PATCH", T + "?takim_no=eq.0", {"url": ""}) in (401, 403)
        and cagir(ANON, "PATCH", F + "?takim_no=eq.0", {"faz": 1}) in (401, 403)
        and cagir(ANON, "PATCH", "/rest/v1/takim_sayfa?no=eq.99", {"hazir": True}) in (401, 403))
denetle("girişsiz A kümesinin hepsi için imzalı bağlantı alır", all(imza(ANON, IMZA + "sayfa-%02d.jpg" % n) for n in range(1, SON + 1)))
denetle("girişli takım ve jüri de alır", imza(t1, IMZA + "sayfa-07.jpg") and imza(juri, IMZA + "sayfa-07.jpg"))
denetle("kova herkese açık adresten okunamaz", isinstance(cagir(ANON, "GET", "/storage/v1/object/public/%s/sayfa-01.jpg" % KOVA), int))
denetle("girişsiz kovaları listeleyemez", cagir(ANON, "GET", "/storage/v1/bucket") == [])

# Girişli küme (B): girişsiz hiçbirini okuyamaz ve listeleyemez; takım ve jüri hepsini açar ama listeleyemez.
LISTE = "/storage/v1/object/list/" + KOVA_GIRIS
sayfalar = ["sayfa-%02d.jpg" % n for n in range(1, SON + 1)]
denetle("girişsiz B kümesinin hiçbir sayfasını açamaz", not any(imza(ANON, IMZA_GIRIS + s) for s in sayfalar)
        and all(isinstance(cagir(ANON, "GET", "/storage/v1/object/%s/%s/sayfa-01.jpg" % (x, KOVA_GIRIS)), int) for x in ("public", "authenticated")))
denetle("girişsiz B kümesini listeleyemez", cagir(ANON, "POST", LISTE, {"prefix": ""}) == [])
denetle("takım ve jüri B kümesinin hepsini açar", all(imza(t1, IMZA_GIRIS + s) and imza(juri, IMZA_GIRIS + s) for s in sayfalar))
denetle("takım B kümesini listeleyemez", cagir(t1, "POST", LISTE, {"prefix": ""}) == []
        and (cagir(t1, "POST", "/storage/v1/object/list-v2/" + KOVA_GIRIS, {"prefix": ""}) or {}).get("objects") == [])

# Teslim özeti: dolu / boş bilgisi döner, bağlantı değeri dönmez.
OZET = "/rest/v1/rpc/teslim_ozet"
denetle("girişsiz teslim özetini okuyamaz", cagir(ANON, "POST", OZET, {}) in (401, 403, 404) and cagir(ANON, "GET", OZET) in (401, 403, 404))
o = cagir(t1, "POST", OZET, {})
denetle("takım özeti bütün takımlar için okur", [x["takim_no"] for x in o] == TAKIMLAR)
ALAN = ("simulasyon", "yedek", "veri", "sunum", "gunluk", "diger1", "diger2")
denetle("özette bağlantı yok: alanlar yalnızca doğru / yanlış", "http" not in json.dumps(o)
        and all(set(x) == set(ALAN) | {"takim_no", "faz", "guncelleme", "faz_zaman", "faz_elle", "faz_kim"} and all(isinstance(x[a], bool) for a in ALAN) for x in o))
dolu = {(x["takim_no"], x["alan"]) for x in istek(ayar, "GET", T + "?url=neq.&select=takim_no,alan")}
denetle("özet gerçek durumla aynı", {(x["takim_no"], a) for x in o for a in ALAN if x[a]} == {d for d in dolu if d[0] in TAKIMLAR})

# Bilgilendirme rehberi: yalnızca girişli hesaplar.
REHBER = "/storage/v1/object/sign/rehber/sayfa-01.webp"
denetle("rehberi takım ve jüri açar, girişsiz açamaz; kimse listeleyemez", imza(t1, REHBER) and imza(juri, REHBER) and not imza(ANON, REHBER)
        and isinstance(cagir(ANON, "GET", "/storage/v1/object/public/rehber/sayfa-01.webp"), int)
        and all(cagir(x, "POST", "/storage/v1/object/list/rehber", {"prefix": ""}) == [] for x in (ANON, t1, juri)))

# Onay ve geri bildirim: kullanıcı yalnızca kendi hesabıyla ekler. Onayı jüri, geri bildirimi yalnızca okuma yetkili hesap okur.
# Ad, seçilen takımın listesinden olmalı (uyeler). Ad çalışma anında veritabanından alınır; ekrana ve repoya yazılmaz.
LISTE = istek(ayar, "GET", "/rest/v1/uyeler?select=ad&limit=1&takim_no=eq.%d" % NO)
AD = LISTE[0]["ad"] if LISTE else "RLS Test"
T1_ID = gecici_hesaplar[0]
GERI = {"mesaj": "rls-test", "ad": AD, "secilen_takim": NO}
GB = "/rest/v1/geri_bildirim"
denetle("üç onay olmadan kayıt yazılmaz", cagir_yaz(t1, "onay_kayit", dict(ONAY, ucret=False)) == 400 and cagir_yaz(t1, "onay_kayit", {"kvkk": True}) == 400)
denetle("takım ve jüri onay ekler", cagir_yaz(t1, "onay_kayit", ONAY) == 0 and cagir_yaz(juri, "onay_kayit", ONAY) == 0)
denetle("başkası adına onay ya da geri bildirim yazılamaz", cagir_yaz(t1, "onay_kayit", dict(ONAY, takim_no=1)) == 403
        and cagir_yaz(t1, "geri_bildirim", dict(GERI, etiket="Takım 1")) == 403)
denetle("takım geri bildirim ekler; boş ve 1000 karakterden uzun reddedilir", cagir_yaz(t1, "geri_bildirim", GERI) == 0
        and cagir_yaz(t1, "geri_bildirim", dict(GERI, mesaj="  ")) == 400 and cagir_yaz(t1, "geri_bildirim", dict(GERI, mesaj="x" * 1001)) == 400)
kendi = cagir(t1, "GET", GB + "?select=kullanici_id,mesaj")
denetle("takım onayları okuyamaz, geri bildirimde yalnızca kendi satırlarını görür", cagir(t1, "GET", "/rest/v1/onay_kayit") == []
        and len(kendi) == 1 and kendi[0]["kullanici_id"] == T1_ID)
denetle("listede olmayan ad reddedilir", not LISTE or cagir_yaz(t1, "geri_bildirim", dict(GERI, ad="Listede Olmayan Ad")) == 400)
denetle("ad boş ya da eksikse reddedilir", cagir_yaz(t1, "geri_bildirim", dict(GERI, ad=" ")) == 400 and cagir_yaz(t1, "geri_bildirim", {"mesaj": "x"}) == 400)
denetle("jüri geri bildirimi okuyamaz, onayları okur", cagir(juri, "GET", GB) == [] and len(cagir(juri, "GET", "/rest/v1/onay_kayit?select=id")) >= 2)
g = cagir(okur, "GET", GB + "?select=etiket,takim_no,secilen_takim,ad&kullanici_id=eq." + T1_ID)
denetle("okuma yetkili hesap okur; etiketi sunucu yazar", g == [{"etiket": "Takım %d" % NO, "takim_no": NO, "secilen_takim": NO, "ad": AD}])
cagir_yaz(okur, "onay_kayit", ONAY)
OKUR_ONAY = "/rest/v1/onay_kayit?select=id&kullanici_id=eq." + gecici_hesaplar[2]
denetle("jüri, okuma yetkili hesabın onay satırını ve profilini görmez", cagir(juri, "GET", OKUR_ONAY) == [] and len(cagir(okur, "GET", OKUR_ONAY)) == 1
        and len(cagir(juri, "GET", "/rest/v1/profiller")) == 1)
denetle("kimse kendine okuma yetkisi veremez", all(cagir(x, "PATCH", "/rest/v1/profiller?kullanici_id=not.is.null", {"geri_okur": True}) in (401, 403) for x in (t1, juri)))
denetle("onay kayıtları değiştirilemez ve silinemez", all(cagir(x, y, "/rest/v1/onay_kayit?id=gt.0", v) in (401, 403)
        for x in (t1, juri, okur) for y, v in (("PATCH", {"zaman": "2000-01-01"}), ("DELETE", None))))
# Geri bildirim: gönderen kendi mesajını düzenler ve siler; zaman, hesap ve etiket değişmez; başkası dokunamaz.
T1_GB = GB + "?kullanici_id=eq." + T1_ID
denetle("geri bildirimin zamanı, hesabı ve etiketi değiştirilemez", all(cagir(t1, "PATCH", T1_GB, v) in (401, 403)
        for v in ({"zaman": "2000-01-01"}, {"kullanici_id": gecici_hesaplar[1]}, {"etiket": "Takım 1"}, {"takim_no": 1})))
for x in (juri, okur):
    cagir(x, "PATCH", T1_GB, {"mesaj": "baskasi"})
    cagir(x, "DELETE", T1_GB)
denetle("başka hesap geri bildirimi düzenleyemez ve silemez", [r["mesaj"] for r in cagir(okur, "GET", T1_GB + "&select=mesaj")] == ["rls-test"])
d = cagir(t1, "PATCH", T1_GB, {"mesaj": "rls-test duzenlendi"})
denetle("gönderen kendi mesajını düzenler; düzenleme zamanı yazılır", isinstance(d, list) and len(d) == 1
        and d[0]["mesaj"] == "rls-test duzenlendi" and d[0]["duzenlendi"])
denetle("düzenlemede de ad listede olmalı", not LISTE or cagir(t1, "PATCH", T1_GB, {"ad": "Listede Olmayan Ad"}) == 400)
denetle("gönderen kendi mesajını siler", cagir(t1, "DELETE", T1_GB) == [] or cagir(t1, "GET", T1_GB) == [])
denetle("silinen mesaj okuma yetkili hesapta da yok", cagir(okur, "GET", T1_GB + "&select=id") == [])
denetle("girişsiz onay ve geri bildirim yazamaz", cagir_yaz(ANON, "onay_kayit", ONAY) in (401, 403) and cagir_yaz(ANON, "geri_bildirim", GERI) in (401, 403))
n = len(cagir(t1, "GET", GB + "?select=id"))
denetle("günlük sınır: aynı hesap 30 mesajdan sonra reddedilir",
        [cagir_yaz(t1, "geri_bildirim", dict(GERI, mesaj="rls-test %d" % i)) for i in range(31 - n)] == [0] * (30 - n) + [400])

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
    denetle("girişsiz listede yalnızca A kümesi görünür", sorted(x["name"] for x in l) == ["sayfa-%02d.jpg" % n for n in range(1, SON + 1)])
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
uid, j = gecici_hesap()
denetle("profilsiz hesap teslim verisi, takım adı ve geçmiş göremez",
        all(cagir(j, "GET", "/rest/v1/" + x) == [] for x in ("teslim_baglanti", "takim_faz", "takimlar", "teslim_gecmis", "profiller", "onay_kayit", "geri_bildirim")))
denetle("profilsiz hesap teslim özetinde hiçbir satır görmez", cagir(j, "POST", "/rest/v1/rpc/teslim_ozet", {}) == [])
denetle("profilsiz hesap takım sayfasını açamaz", not imza(j, IMZA + "sayfa-01.jpg") and not imza(j, IMZA_GIRIS + "sayfa-01.jpg") and not imza(j, REHBER))
denetle("profilsiz hesap kendine profil açamaz", cagir(j, "POST", "/rest/v1/profiller", {"kullanici_id": uid, "rol": "juri"}) in (401, 403))
denetle("profilsiz hesap onay ve geri bildirim yazamaz", cagir_yaz(j, "onay_kayit", ONAY) == 403 and cagir_yaz(j, "geri_bildirim", {"mesaj": "x"}) == 403)

# Jüri puanlama taslağı: yalnızca jüri okur ve yazar. Deneme satırı "rls-test" adlı jüri üyesiyle yazılır ve silinir.
P = "/rest/v1/juri_puan"
PS = P + "?juri_uyesi=eq.rls-test"
try:
    yaz = cagir(juri, "POST", P, {"takim_no": NO, "rol": "DR", "juri_uyesi": "rls-test", "puan": 7})
    denetle("jüri puan yazar ve okur", isinstance(yaz, list) and len(yaz) == 1 and cagir(juri, "GET", PS) != [])
    denetle("jüri 1–10 dışını yazamaz", cagir(juri, "POST", P, {"takim_no": NO, "rol": "YL", "juri_uyesi": "rls-test", "puan": 11}) == 400)
    denetle("takım puanları göremez", cagir(t1, "GET", P) == [])
    denetle("takım puan yazamaz", cagir(t1, "POST", P, {"takim_no": NO, "rol": "L", "juri_uyesi": "rls-test", "puan": 10}) in (401, 403))
    cagir(t1, "PATCH", PS, {"puan": 1})
    cagir(t1, "DELETE", PS)
    denetle("takım puanı değiştiremez ve silemez", [x["puan"] for x in cagir(juri, "GET", PS)] == [7])
    denetle("girişsiz puanları göremez ve yazamaz", cagir(ANON, "GET", P) in (401, 403, [])
            and cagir(ANON, "POST", P, {"takim_no": NO, "rol": "L", "juri_uyesi": "rls-test", "puan": 10}) in (401, 403))
    denetle("profilsiz hesap puanları göremez", cagir(j, "GET", P) == [])
    cagir(juri, "DELETE", PS)
    denetle("jüri puan siler", cagir(juri, "GET", PS) == [])
finally:
    istek(ayar, "DELETE", PS, basliklar={"Prefer": "return=minimal"})

# Takım ve üye profilleri (takim_profil, uye_profil, "profil-foto" kovası). Yazma denemeleri tanıtım takımında (Takım 12) yapılır,
# K12 reddi Takım 11 hesabıyla denenir (tetikleyici satırı yazmadan reddeder). Takım 12'nin profili doluysa bu bölüm atlanır.
TP, UP, PF = "/rest/v1/takim_profil", "/rest/v1/uye_profil", "/storage/v1/object/profil-foto/"
ORNEK = 12
if istek(ayar, "GET", TP + "?takim_no=eq.%d" % ORNEK) or istek(ayar, "GET", UP + "?takim_no=eq.%d&select=ad" % ORNEK):
    print("ATLANDI  profil testleri: Takım 12 profili dolu")
else:
    _, t12 = gecici_hesap("takim", ORNEK)
    muid, misafir = gecici_hesap("juri")
    istek(ayar, "PATCH", "/rest/v1/profiller?kullanici_id=eq." + muid, {"misafir": True}, basliklar={"Prefer": "return=minimal"})
    AD12 = istek(ayar, "GET", "/rest/v1/uyeler?select=ad&limit=1&takim_no=eq.%d" % ORNEK)[0]["ad"]
    K12 = istek(ayar, "GET", "/rest/v1/uyeler?select=ad&limit=1&unvan=like.K12*&takim_no=eq.%d" % NO)

    def yukle(jeton, yol, boyut=2000, tur="image/jpeg"):
        try:
            istek(ayar, "POST", PF + yol, anahtar=ANON, jeton=jeton, ham=b"\xff\xd8" + b"0" * boyut, basliklar={"Content-Type": tur})
            return True
        except Hata:
            return False
    try:
        y = cagir(t12, "POST", TP, {"takim_no": 1, "ad": "rls-test", "kunye": "k", "mini_aciklama": "m"})
        denetle("takım kendi profilini yazar; takım no başka takıma çevrilemez", isinstance(y, list) and y[0]["takim_no"] == ORNEK
                and istek(ayar, "GET", TP + "?takim_no=eq.1") == [])
        denetle("başka takım profili değiştiremez ve silemez", cagir(t1, "PATCH", TP + "?takim_no=eq.%d" % ORNEK, {"ad": "x"}) == []
                and cagir(t1, "DELETE", TP + "?takim_no=eq.%d" % ORNEK) == [] and istek(ayar, "GET", TP + "?takim_no=eq.%d&select=ad" % ORNEK)[0]["ad"] == "rls-test")
        denetle("misafir profil yazamaz", cagir(misafir, "POST", UP, {"ad": AD12}) in (400, 401, 403)
                and cagir(misafir, "PATCH", TP + "?takim_no=eq.%d" % ORNEK, {"ad": "x"}) in ([], 401, 403))
        denetle("girişsiz profil tablolarını okuyamaz", cagir(ANON, "GET", TP) in (401, 403, []) and cagir(ANON, "GET", UP) in (401, 403, []))
        genel = cagir(ANON, "POST", "/rest/v1/rpc/takim_profil_genel", {})
        denetle("herkese açık özet: yalnızca ad, künye, açıklama ve sayılar; tanıtım takımı yok", isinstance(genel, list)
                and [x["takim_no"] for x in genel] == TAKIMLAR and all(set(x) == {"takim_no", "ad", "kunye", "mini_aciklama", "dr", "yl", "l", "k12", "diger"} for x in genel))
        denetle("üye profili: listede olmayan ad reddedilir", cagir(t12, "POST", UP, {"ad": "Listede Olmayan Ad"}) == 400)
        u = cagir(t12, "POST", UP, {"ad": AD12, "faz": "1", "tanitim": "rls-test"})
        denetle("üye profili yazılır ve girişli hesap okur", isinstance(u, list) and len(u) == 1
                and len(cagir(juri, "GET", UP + "?takim_no=eq.%d" % ORNEK)) == 1)
        denetle("K12 üyeye fotoğraf yazılamaz", not K12 or cagir(t1, "POST", UP, {"ad": K12[0]["ad"], "foto": "takim-%d/uye-0123456789abcdef.jpg" % NO}) == 400)
        denetle("fotoğraf yolu başka takımın klasörü olamaz", cagir(t12, "PATCH", UP + "?ad=eq." + urllib.parse.quote(AD12), {"foto": "takim-1/uye-0123456789abcdef.jpg"}) == 400)
        denetle("takım yalnızca kendi klasörüne fotoğraf yükler", yukle(t12, "takim-%d/uye-00000000000000aa.jpg" % ORNEK) and not yukle(t12, "takim-1/uye-00000000000000aa.jpg"))
        denetle("200 KB üstü ve fotoğraf olmayan dosya reddedilir", not yukle(t12, "takim-%d/uye-00000000000000bb.jpg" % ORNEK, 210 * 1024)
                and not yukle(t12, "takim-%d/uye-00000000000000cc.jpg" % ORNEK, tur="text/html"))
        F = "/storage/v1/object/sign/profil-foto/takim-%d/uye-00000000000000aa.jpg" % ORNEK
        denetle("fotoğrafı girişli hesap açar, girişsiz açamaz; kova herkese açık değil", imza(t1, F) and not imza(ANON, F)
                and isinstance(cagir(ANON, "GET", "/storage/v1/object/public/profil-foto/takim-%d/uye-00000000000000aa.jpg" % ORNEK), int))
        denetle("başka takım ve misafir fotoğrafı silemez", cagir(t1, "DELETE", PF + "takim-%d/uye-00000000000000aa.jpg" % ORNEK) in ([], 400, 403, 404)
                and imza(t12, F))
    finally:
        istek(ayar, "DELETE", UP + "?takim_no=eq.%d" % ORNEK)
        istek(ayar, "DELETE", TP + "?takim_no=eq.%d" % ORNEK)
        try:
            istek(ayar, "DELETE", "/storage/v1/object/profil-foto", {"prefixes": ["takim-%d/uye-00000000000000%s.jpg" % (ORNEK, x) for x in ("aa", "bb", "cc")]})
        except Hata:
            pass
        denetle("profil test verisi temizlendi", istek(ayar, "GET", UP + "?takim_no=eq.%d" % ORNEK) == [] and istek(ayar, "GET", TP + "?takim_no=eq.%d" % ORNEK) == []
                and istek(ayar, "POST", "/storage/v1/object/list/profil-foto", {"prefix": "takim-%d/" % ORNEK}) == [])

# Soru: isteğe bağlı ekran görüntüsü linki (yalnızca https, en çok 500 karakter). Tanıtım takımı (Takım 12) hesabıyla; eklenenler silinir.
SR, SR_TEST = "/rest/v1/soru", "/rest/v1/soru?takim_no=eq.12&soru=eq.rls-test"
_, ts = gecici_hesap("takim", 12)
SORU = {"ad": istek(ayar, "GET", "/rest/v1/uyeler?select=ad&limit=1&takim_no=eq.12")[0]["ad"], "secilen_takim": 12, "konu": "diger", "soru": "rls-test"}
LINK = "https://drive.google.com/file/d/rls-test/view"
try:
    denetle("ekran görüntüsü linki: https olmayan ve 500 karakterden uzun reddedilir",
            all(cagir(ts, "POST", SR, dict(SORU, gorsel_link=x)) == 400 for x in ("http://ornek.com/a.png", "javascript:alert(1)", "ftp://ornek.com/a", "https://" + "a" * 493)))
    r = cagir(ts, "POST", SR, dict(SORU, gorsel_link=LINK))
    denetle("https linkli soru eklenir; link boş da olabilir", isinstance(r, list) and len(r) == 1 and isinstance(cagir(ts, "POST", SR, SORU), list))
    denetle("düzenlemede de https olmayan link reddedilir", cagir(ts, "PATCH", SR + "?id=eq.%d" % r[0]["id"], {"gorsel_link": "http://ornek.com"}) == 400)
    kendi, anon = cagir(ts, "POST", "/rest/v1/rpc/sss_sorular", {}), cagir(ANON, "POST", "/rest/v1/rpc/sss_sorular", {})
    denetle("link soruyla aynı görünürlükte döner (tanıtım takımının sorusu girişsize dönmez)", any(x["gorsel_link"] == LINK for x in kendi)
            and not any(x["soru"] == "rls-test" for x in anon))
finally:
    istek(ayar, "DELETE", SR_TEST, basliklar={"Prefer": "return=minimal"})
    denetle("soru test verisi temizlendi", istek(ayar, "GET", SR_TEST + "&select=id") == [])

denetle("yeni kayıt (sign up) kapalı", istek(ayar, "GET", "/auth/v1/settings", anahtar=ANON)["disable_signup"] is True)

sys.exit("%d test kaldı" % hata if hata else 0)
