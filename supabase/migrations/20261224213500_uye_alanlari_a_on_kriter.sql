-- Üye künyesine yeni alanlar, yazı sınırlarının kaldırılması ve A alanının 10 kritere çıkması (Sait Hoca, revizyon 2). Var olan satırlara dokunmaz.
alter table public.uye_profil
  add column if not exists instagram text check (char_length(instagram) <= 500 and instagram ~ '^https://([a-z]+\.)?instagram\.com/[^[:space:]<>"]+$'),
  add column if not exists linkedin text check (char_length(linkedin) <= 500 and linkedin ~ '^https://([a-z]+\.)?linkedin\.com/[^[:space:]<>"]+$'),
  add column if not exists web text check (char_length(web) <= 500 and web ~ '^https://[^[:space:]<>"]+$'),
  add column if not exists egitim text check (char_length(egitim) <= 10000),
  add column if not exists neden_faz text check (char_length(neden_faz) <= 10000),
  add column if not exists ogrenim text check (char_length(ogrenim) <= 10000);

-- Yazı sınırı yok; 10.000 yalnızca kötüye kullanıma karşı üst sınırdır.
alter table public.uye_profil drop constraint uye_profil_tanitim_check, add constraint uye_profil_tanitim_check check (char_length(tanitim) <= 10000);
alter table public.takim_profil
  drop constraint takim_profil_mini_aciklama_check, add constraint takim_profil_mini_aciklama_check check (char_length(mini_aciklama) <= 10000),
  drop constraint takim_profil_proje_ozet_boy, add constraint takim_profil_proje_ozet_boy check (char_length(proje_ozet) <= 10000),
  drop constraint takim_profil_araclar_boy, add constraint takim_profil_araclar_boy check (char_length(araclar) <= 10000),
  drop constraint takim_profil_proje_adi_boy, add constraint takim_profil_proje_adi_boy check (char_length(proje_adi) <= 300);

alter table public.juri_kriter_puan drop constraint juri_kriter_araligi, add constraint juri_kriter_araligi
  check (kriter >= 1 and kriter <= case kategori when 'A' then 10 when 'B' then 6 when 'C' then 3 when 'D' then 4 when 'E' then 10 else 0 end);
