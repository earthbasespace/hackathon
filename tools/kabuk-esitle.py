#!/usr/bin/env python3
"""Tüm sayfaların ortak kabuğunu (head, üst bölüm, sekme şeridi, alt bölüm, betikler) yeniden yazar.

Derleme adımı değildir: sayfalar düz HTML olarak depoda durur ve doğrudan düzenlenebilir.
Her sayfanın kendi içeriği <!-- icerik --> ... <!-- /icerik --> arasındadır; betik yalnızca onun dışını yazar.
Menüyü ya da alt bilgiyi değiştirince çalıştır, sonra:  sh tools/stamp-version.sh

Kullanım:  python3 tools/kabuk-esitle.py
"""
import os
import re
import sys
import json

KOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
# Mutlak adresin tek kaynağı: data/site.json → site.site_url (sonu "/" ile biter).
# canonical, og:url, sitemap.xml ve README bağlantısı buradan üretilir.
SITE_URL = json.load(open(os.path.join(KOK, "data", "site.json"), encoding="utf-8"))["site"]["site_url"]
SITE_TR = "Millî Ay Üssü Hackathon Tasarım Yarışması"
ACIKLAMA_TR = ("Millî Ay Üssü Hackathon Tasarım Yarışması: lisans ve lisansüstü öğrenciler, "
               "NASA verisine dayanan, tarayıcıda çalışan 3D bir Ay üssü simülasyonu tasarlar.")

# id: (katman, aktif iç menü öğesi, TR başlık, ek betikler)
SAYFALAR = {
    "index":                  ("dis", None,            "Ana sayfa", []),
    "hakkinda":               ("dis", None,            "Hakkında", []),
    "juri":                   ("dis", None,            "Jüri ve kadro", []),
    "takimlar":               ("dis", None,            "Takımlar", ["takimlar.js"]),
    "oduller":                ("dis", None,            "Ödüller", []),
    "giris":                  ("dis", None,            "Giriş", ["giris.js"]),
    "panel":                  ("ic",  None,            "Hesabım", ["panel.js"]),
    "ic":                     ("ic",  None,            "Ana sayfa", []),
    "gorev":                  ("ic",  "gorev",         "Brief", ["ortak.js", "gorev.js"]),
    "kaynaklar":              ("ic",  "kaynaklar",     "Kaynaklar", ["ortak.js", "kaynaklar.js"]),
    "vaka-analizleri":        ("ic",  "kaynaklar",     "Vaka analizleri", []),
    "ic-takimlar":            ("ic",  "ic-takimlar",   "Takımlar", ["takimlar.js"]),
    "adimlar":                ("ic",  "adimlar",       "Adımlar", []),
    "takvim":                 ("ic",  "takvim",        "Takvim", ["calendar.js"]),
    "teslim":                 ("ic",  "teslim",        "Teslim", ["teslim.js"]),
    "degerlendirme":          ("ic",  "degerlendirme", "Değerlendirme", []),
    "takim-rolleri":          ("ic",  "takim-rolleri", "Takım rolleri", []),
    "yol-haritasi":           ("ic",  "yol-haritasi",  "Eğitimler", ["ortak.js", "yol-haritasi.js"]),
    "referanslar":            ("ic",  "referanslar",   "Referanslar", []),
    "referanslar-yazilimlar": ("ic",  "referanslar",   "Yazılımlar", []),
    "referanslar-ajanslar":   ("ic",  "referanslar",   "Uzay ajansları", []),
    "referanslar-vaka":       ("ic",  "referanslar",   "Uzay mimarlığı", []),
}
# Arama motorlarına kapalı sayfalar.
NOINDEX = {"giris", "panel", "teslim", "takimlar", "ic-takimlar"}
# Oturum isteyen sayfalar: head içindeki betik, içerik çizilmeden giriş ekranına yönlendirir.
GIRISLI = {"panel", "teslim"}
# nihai-sonuc.html artık Brief'e (gorev.html#nihai-sonuc) yönlendiren ayrı, kabuksuz bir sayfadır.

# Herkese açık menü: (hedef, i18n anahtarı, TR etiket)
MENU_DIS = [
    ("index", "nav.index", "Ana sayfa"),
    ("hakkinda", "nav.hakkinda", "Hakkında"),
    ("juri", "nav.juri", "Jüri"),
    ("takimlar", "nav.takimlar", "Takımlar"),
    ("oduller", "nav.oduller", "Ödüller"),
]
# İç menü: hepsi eşit seviyede (hocanın Canva haritası)
MENU_IC = [
    ("gorev", "nav.brief", "Brief"),
    ("kaynaklar", "nav.kaynaklar", "Kaynaklar"),
    ("ic-takimlar", "nav.ic-takimlar", "Takımlar"),
    ("adimlar", "nav.adimlar", "Adımlar"),
    ("takvim", "nav.takvim", "Takvim"),
    ("degerlendirme", "nav.degerlendirme", "Değerlendirme"),
    ("takim-rolleri", "nav.takim-rolleri", "Takım rolleri"),
    ("yol-haritasi", "nav.yol-haritasi", "Eğitimler"),
    ("referanslar", "nav.referanslar", "Referanslar"),
    ("teslim", "nav.teslim", "Teslim"),   # mavi düğme
]
# Referanslar'ın alt sayfaları (yalnız o sayfalarda küçük bir şerit)
REFERANS = [("referanslar", "NASA Space Apps Challenge"), ("referanslar-yazilimlar", "Yazılımlar"),
            ("referanslar-ajanslar", "Uzay ajansları"), ("referanslar-vaka", "Uzay mimarlığı vaka çalışmaları")]

LOGO = '<img src="assets/img/logo.svg" alt="" width="32" height="32"><span class="logo-ad"><span data-i18n="site.logo">Millî Ay Üssü</span><small data-i18n="site.logo-alt">Hackathon Tasarım Yarışması</small></span>'
DIL = """      <div class="dil" role="group" aria-label="Dil / Language">
        <button type="button" class="dil-dugme" data-dil="tr" lang="tr" aria-pressed="true">TR</button>
        <button type="button" class="dil-dugme" data-dil="en" lang="en" aria-pressed="false">EN</button>
      </div>"""


GIRIS_HTML = '<span lang="tr">Giriş</span> / <span lang="en">Login</span>'


def menu_dugme(hedef):
    return ('<button type="button" class="menu-dugme" aria-expanded="false" aria-controls="%s">'
            '<svg class="ikon" aria-hidden="true" focusable="false"><use href="assets/img/ikonlar.svg#liste"></use></svg>'
            '<span data-i18n="nav.menu">Menü</span></button>' % hedef)


def li(hedef, anahtar, etiket, aktif, sinif=""):
    cur = ' aria-current="page"' if aktif else ""
    c = ' class="%s"' % sinif if sinif else ""
    if anahtar == "nav.teslim":
        return '        <li><a class="sekme-teslim" href="%s.html"%s data-i18n="%s">%s</a></li>' % (hedef, cur, anahtar, etiket)
    if anahtar == "nav.giris":   # büyük harfe çevrilince "LOGİN" olmasın: her sözcük kendi dilinde
        return '        <li><a href="%s.html"%s%s data-i18n="%s" data-i18n-html>%s</a></li>' % (hedef, c, cur, anahtar, GIRIS_HTML)
    return '        <li><a href="%s.html"%s%s data-i18n="%s">%s</a></li>' % (hedef, c, cur, anahtar, etiket)


def hesap_li(sid):
    """Oturuma göre görünen öğeler (CSS: .oturum-yok / .oturum-ici, html.oturum-var)."""
    cur = ' aria-current="page"' if sid == "panel" else ""
    return ['        <li class="oturum-yok"><a href="giris.html" class="nav-giris"%s data-i18n="nav.giris" data-i18n-html>%s</a></li>' % (' aria-current="page"' if sid == "giris" else "", GIRIS_HTML),
            '        <li class="oturum-ici"><a href="panel.html"%s data-i18n="nav.panel">Hesabım</a></li>' % cur,
            '        <li class="oturum-ici"><a href="index.html" data-cikis data-i18n="nav.cikis">Çıkış</a></li>']


def ust(sid, katman, aktif):
    if katman == "dis":
        satir = [li(h, k, e, h == sid) for h, k, e in MENU_DIS]
        satir += hesap_li(sid)
        return """  <header class="bas">
    <div class="kap bas-ic">
      <a class="logo" href="index.html">%s</a>
      <nav class="nav" id="ana-menu" aria-label="Ana menü" data-i18n-attr="aria-label:nav.ana">
        <ul class="nav-liste">
%s
        </ul>
      </nav>
%s
      %s
    </div>
  </header>
""" % (LOGO, "\n".join(satir), DIL, menu_dugme("ana-menu"))
    sekmeler = [li(h, k, e, h == aktif) for h, k, e in MENU_IC]
    merkez_cur = ' aria-current="page"' if sid == "ic" else ""
    acilir = ([li("ic", "nav.ic", "Ana sayfa", sid == "ic")]
              + [li(h, k, e, h == aktif) for h, k, e in MENU_IC]
              + hesap_li(sid) + [li("index", "nav.dis-site", "Herkese açık site", False)])
    return """  <header class="bas bas--ic">
    <div class="kap bas-ic">
      <a class="logo" href="ic.html">%s</a>
      <div class="ust-baglar">
        <a class="ust-bag" href="ic.html"%s data-i18n="nav.ic">Ana sayfa</a>
        <a class="ust-bag" href="index.html" data-i18n="nav.dis-site">Herkese açık site</a>
        <a class="ust-bag oturum-yok" href="giris.html" data-i18n="nav.giris" data-i18n-html>%s</a>
        <a class="ust-bag oturum-ici" href="panel.html"%s data-i18n="nav.panel">Hesabım</a>
        <a class="ust-bag oturum-ici" href="index.html" data-cikis data-i18n="nav.cikis">Çıkış</a>
      </div>
%s
      %s
    </div>
    <nav class="ic-menu" aria-label="İç menü" data-i18n-attr="aria-label:nav.ic-menu">
      <div class="kap">
        <ul class="sekme-liste ic-sekmeler">
%s
        </ul>
      </div>
    </nav>
    <nav class="ic-acilir" id="ic-acilir" aria-label="İç menü" data-i18n-attr="aria-label:nav.ic-menu">
      <div class="kap">
        <ul class="nav-liste">
%s
        </ul>
      </div>
    </nav>
  </header>
""" % (LOGO, merkez_cur, GIRIS_HTML, ' aria-current="page"' if sid == "panel" else "", DIL, menu_dugme("ic-acilir"), "\n".join(sekmeler), "\n".join(acilir))


def serit(sid, aktif):
    if aktif != "referanslar":
        return ""
    lis = []
    for h, e in REFERANS:
        cur = ' aria-current="page"' if h == sid else ""
        lis.append('        <li><a href="%s.html"%s data-i18n="sekme.%s">%s</a></li>' % (h, cur, h, e))
    return """  <nav class="sekme-serit" aria-label="Referanslar alt sayfaları" data-i18n-attr="aria-label:sekme-grup.referans">
    <div class="kap">
      <ul class="sekme-liste">
%s
      </ul>
    </div>
  </nav>
""" % "\n".join(lis)


def arka(sid):
    if sid == "index":
        return """  <div class="arka arka--sahne">
    <picture>
      <img class="arka-medya" src="assets/img/ay-ussu-1382.webp" srcset="assets/img/ay-ussu-800.webp 800w, assets/img/ay-ussu-1382.webp 1382w" sizes="max(100vw, 195vh)" width="1382" height="768" alt="Ay yüzeyinde astronotlar, bir gezici araç ve modüler bir Ay üssü; gökyüzünde Dünya." data-i18n-attr="alt:index.gorsel-alt" fetchpriority="high">
    </picture>
  </div>
"""
    return """  <div class="arka" aria-hidden="true">
    <picture>
      <img class="arka-medya" src="assets/img/ay-yuzeyi-1382.webp" srcset="assets/img/ay-yuzeyi-800.webp 800w, assets/img/ay-yuzeyi-1382.webp 1382w, assets/img/ay-yuzeyi-2560.webp 2560w" sizes="max(100vw, 195vh)" width="1384" height="752" alt="">
    </picture>
  </div>
"""


def alt():
    dis = " ".join(
        '<li><a href="%s.html" data-i18n="%s">%s</a></li>' % (h, k, e) for h, k, e in MENU_DIS)
    return """  <footer class="son">
    <div class="kap son-ic">
      <nav aria-label="Alt menü" data-i18n-attr="aria-label:nav.alt">
        <ul class="son-menu">%s <li class="oturum-yok"><a href="giris.html" data-i18n="nav.giris" data-i18n-html><span lang="tr">Giriş</span> / <span lang="en">Login</span></a></li></ul>
      </nav>
      <p data-i18n="alt.metin">Bu site Said Bilal Darıyemez tarafından hazırlanmıştır. Etkinliğin hakları EarthBase (Kanada) ve Mimar Sait Aynacı'ya aittir; Said Bilal Darıyemez konsorsiyum üyesidir. Öğrenci projelerinin hakları sahiplerine aittir; organizatörler projeleri sosyal medya platformlarında sunma hakkını saklı tutar.</p>
      <p data-i18n="alt.kvkk">KVKK aydınlatma metni: Hazırlanıyor.</p>
      <p class="yenile" data-i18n="alt.yenile" data-i18n-html>Güncel görünmüyorsa sayfayı yenile: Windows <kbd>Ctrl+Shift+R</kbd>, Mac <kbd>Cmd+Shift+R</kbd>.</p>
      <p class="soluk surum">Sürüm: {{SURUM}}</p>
    </div>
  </footer>
""" % dis


def kapi(sid):
    """Gövdeden önce: oturum sınıfı; girişli sayfada oturum yoksa hemen yönlendir."""
    git = (" else location.replace('giris.html?donus=' + encodeURIComponent('%s.html' + location.hash));" % sid) if sid in GIRISLI else ""
    return ("  <script>document.documentElement.className = 'js'; try { if (localStorage.getItem('ayussu-oturum')) "
            "document.documentElement.className += ' oturum-var';%s } catch (e) { /* yok say */ }</script>\n" % git)


def sayfa_yaz(sid):
    katman, grup, baslik, ekler = SAYFALAR[sid]
    yol = os.path.join(KOK, sid + ".html")
    eski = open(yol, encoding="utf-8").read() if os.path.exists(yol) else ""
    m = re.search(r"<!-- icerik -->.*?<!-- /icerik -->", eski, re.S)
    if not m:
        sys.exit("İçerik işareti bulunamadı: %s.html" % sid)
    icerik = m.group(0)
    v = re.search(r"\?v=([0-9-]+)", eski)
    v = v.group(1) if v else "0"
    s = re.search(r"Sürüm: ([^<]*)</p>", eski)
    surum = s.group(1) if s else "-"
    tam_baslik = SITE_TR if sid == "index" else "%s · %s" % (baslik, SITE_TR)
    betikler = ["i18n.js", "giris-ayar.js", "auth.js", "main.js"] + ekler
    betik_html = "\n".join('  <script src="assets/js/%s?v=%s"></script>' % (b, v) for b in betikler)
    html = """<!DOCTYPE html>
<html lang="tr" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title data-i18n="baslik.%(sid)s">%(tam)s</title>
  <meta name="description" content="%(acik)s" data-i18n-attr="content:meta.aciklama">
  <meta property="og:title" content="%(tam)s" data-i18n-attr="content:baslik.%(sid)s">
  <meta property="og:description" content="%(acik)s" data-i18n-attr="content:meta.aciklama">
  <meta property="og:type" content="website">
  <meta property="og:url" content="%(url)s">
  <link rel="canonical" href="%(url)s">
%(robots)s  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#04070c">
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="assets/fonts/saira-latin-standard-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="assets/css/style.css?v=%(v)s">
%(kapi)s</head>
<body data-sayfa="%(sid)s" data-katman="%(katman)s"%(girisli)s>
  <a class="atla" href="#icerik" data-i18n="genel.atla">İçeriğe geç</a>
%(arka)s%(ust)s%(serit)s  <main id="icerik" tabindex="-1">
%(icerik)s
  </main>
%(alt)s%(betik)s
</body>
</html>
""" % {
        "sid": sid, "tam": tam_baslik, "url": SITE_URL + ("" if sid == "index" else sid + ".html"), "acik": ACIKLAMA_TR, "site": SITE_TR, "v": v, "katman": katman,
        "arka": arka(sid), "ust": ust(sid, katman, grup), "serit": serit(sid, grup), "icerik": icerik,
        "alt": alt().replace("{{SURUM}}", surum), "betik": betik_html,
        "kapi": kapi(sid),
        "girisli": " data-giris" if sid in GIRISLI else "",
        "robots": '  <meta name="robots" content="%s">\n' % ("noindex, noimageindex" if "takimlar.js" in ekler else "noindex") if sid in NOINDEX else "",
    }
    open(yol, "w", encoding="utf-8").write(html)


def site_haritasi():
    """sitemap.xml: arama motorlarına açık sayfalar."""
    adresler = "".join("  <url><loc>%s</loc></url>\n" % (SITE_URL + ("" if s == "index" else s + ".html"))
                       for s in SAYFALAR if s not in NOINDEX)
    with open(os.path.join(KOK, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s</urlset>\n' % adresler)


def benioku():
    """README.md içindeki site bağlantısı."""
    yol = os.path.join(KOK, "README.md")
    eski = open(yol, encoding="utf-8").read()
    yeni, n = re.subn(r"(<!-- site-adresi -->).*?(<!-- /site-adresi -->)", r"\g<1>[%s](%s)\g<2>" % (SITE_URL, SITE_URL), eski)
    if n != 1:
        sys.exit("README.md: site-adresi işareti bulunamadı")
    open(yol, "w", encoding="utf-8").write(yeni)


if __name__ == "__main__":
    for sid in SAYFALAR:
        sayfa_yaz(sid)
    site_haritasi()
    benioku()
    print("Kabuk eşitlendi: %d sayfa" % len(SAYFALAR))
