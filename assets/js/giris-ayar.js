/* © 2026 Said Bilal Darıyemez. Tasarım ve yazılım. Tüm hakları saklıdır (LICENSE). */
/* Supabase bağlantı ayarları. Buradaki anahtar herkese açık (publishable/anon) anahtardır; veriyi RLS kuralları korur.
   service_role / secret anahtar buraya ASLA yazılmaz. */
window.GirisAyar = {
  url: 'https://jtpopxzrlndhzctnaeex.supabase.co',
  anahtar: 'sb_publishable_A3XgMMAuPYNzM6n3POoakQ_McEU9jik',
  takimGirisi: true,    // takımlar girer
  yalnizOdul: true,     // takımlar ve tam yetkili olmayan jüriler yalnızca Ödül töreni ve Ödül töreni teslim sayfalarını görür (veritabanı: ozel.yalniz_odul(); takımların eski sayfaları: ozel.takim_revize_acik())
  takimTam: false,      // false: takım yalnızca Teslim, profil, SSS, Jüri soruları ve herkese açık sayfaları görür; misafir giremez (veritabanı: ozel.takim_girisi_acik())
  alan: 'giris.invalid',
  kova: 'takim-sayfalari',              // girişsiz küme
  kovaRehber: 'rehber',                 // bilgilendirme rehberi (girişli)
  kovaGiris: 'takim-sayfalari-giris',   // girişli küme: gerekçeler ve notlar
  // Sabit sürüm ve bütünlük özeti birlikte değişir (README: Dış bağımlılıklar).
  kutuphane: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js',
  ozet: 'sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV'
};
