#!/usr/bin/env python3
# © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE).
"""Kullanıcı verisinin yedeği. Her güncellemeden ÖNCE çalıştır:  python3 tools/yedek.py

.env.local'daki SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY ile tabloları okur (yalnızca okur),
_gizli/yedek/<tarih-saat>/<tablo>.json olarak yazar ve satır sayılarını basar.
_gizli/ .gitignore'dadır; yedekler asla repoya girmez. Anahtar ekrana ya da dosyaya yazılmaz.
Satır sayıları ayrıca _gizli/yedek/<tarih-saat>/sayilar.json içindedir: güncellemeden sonra
yeniden çalıştırıp iki sayilar.json'u karşılaştır (python3 tools/yedek.py --karsilastir).
"""
import json, os, sys, glob, datetime, urllib.request, urllib.error

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLOLAR = ['faz_bitis', 'takim_faz', 'teslim_baglanti', 'teslim_ek', 'teslim_gecmis', 'faz_gecmis', 'juri_puan',
            'juri_profil', 'juri_yetki', 'juri_kriter_puan', 'juri_onay', 'takim_profil', 'takim_ekran', 'uye_profil', 'soru', 'onay_kayit',
            'uyeler', 'juri_takim_kilit', 'juri_ai_oneri', 'juri_not', 'juri_soru', 'juri_soru_cevap']
SAYFA = 1000


def ortam():
    d = {}
    with open(os.path.join(KOK, '.env.local'), encoding='utf-8') as f:
        for satir in f:
            satir = satir.strip()
            if satir and not satir.startswith('#') and '=' in satir:
                k, v = satir.split('=', 1)
                d[k.strip()] = v.strip().strip('"').strip("'")
    if not d.get('SUPABASE_URL') or not d.get('SUPABASE_SERVICE_ROLE_KEY'):
        sys.exit('HATA: .env.local içinde SUPABASE_URL ya da SUPABASE_SERVICE_ROLE_KEY yok.')
    return d['SUPABASE_URL'].rstrip('/'), d['SUPABASE_SERVICE_ROLE_KEY']


def oku(url, anahtar, tablo):
    satirlar, bas = [], 0
    while True:
        istek = urllib.request.Request(url + '/rest/v1/' + tablo + '?select=*', headers={
            'apikey': anahtar, 'Authorization': 'Bearer ' + anahtar,
            'Range-Unit': 'items', 'Range': '%d-%d' % (bas, bas + SAYFA - 1)})
        try:
            with urllib.request.urlopen(istek, timeout=30) as r:
                parca = json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None          # tablo yok (henüz kurulmamış)
            raise SystemExit('HATA: %s okunamadı (HTTP %d).' % (tablo, e.code))
        satirlar += parca
        if len(parca) < SAYFA:
            return satirlar
        bas += SAYFA


def karsilastir():
    klasorler = sorted(glob.glob(os.path.join(KOK, '_gizli', 'yedek', '*', 'sayilar.json')))
    if len(klasorler) < 2:
        sys.exit('Karşılaştırmak için en az iki yedek gerekli.')
    once, sonra = (json.load(open(p)) for p in klasorler[-2:])
    print('%-16s %8s %8s' % ('tablo', 'önce', 'sonra'))
    azalan = False
    for t in TABLOLAR:
        a, b = once.get(t), sonra.get(t)
        isaret = ''
        if isinstance(a, int) and isinstance(b, int) and b < a:
            isaret, azalan = '  AZALDI', True
        print('%-16s %8s %8s%s' % (t, a, b, isaret))
    if azalan:
        sys.exit('UYARI: bir tabloda satır sayısı azaldı.')


def main():
    if '--karsilastir' in sys.argv:
        return karsilastir()
    url, anahtar = ortam()
    damga = datetime.datetime.now().strftime('%Y%m%d-%H%M%S')
    hedef = os.path.join(KOK, '_gizli', 'yedek', damga)
    os.makedirs(hedef, exist_ok=True)
    sayilar = {}
    for t in TABLOLAR:
        veri = oku(url, anahtar, t)
        if veri is None:
            sayilar[t] = 'yok'
            continue
        with open(os.path.join(hedef, t + '.json'), 'w', encoding='utf-8') as f:
            json.dump(veri, f, ensure_ascii=False, indent=1)
        sayilar[t] = len(veri)
    with open(os.path.join(hedef, 'sayilar.json'), 'w', encoding='utf-8') as f:
        json.dump(sayilar, f, ensure_ascii=False, indent=1)
    print('Yedek: _gizli/yedek/' + damga)
    for t in TABLOLAR:
        print('  %-16s %s' % (t, sayilar[t]))


if __name__ == '__main__':
    main()
