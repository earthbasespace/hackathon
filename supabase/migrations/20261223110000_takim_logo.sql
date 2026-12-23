-- Takım logosu: takim_profil'e ek sütun. Dosya, var olan özel "profil-foto" kovasında takımın kendi klasöründedir (kova kuralları değişmez).
alter table public.takim_profil add column logo text
  constraint takim_profil_logo_yolu check (logo is null or (logo ~ '^takim-[0-9]{1,2}/logo-[0-9a-f]{16}\.(jpg|webp)$' and logo like 'takim-' || takim_no || '/%'));
grant select (logo), insert (logo), update (logo) on public.takim_profil to authenticated;
