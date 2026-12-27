-- Tam yetkili (kapalı sayfaları da gören) hesaplara 5 numaralı jüri eklendi. İstemci karşılığı: auth.js → TAM.
create or replace function ozel.icerik_tam() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.juri_yetki y join public.profiller p on p.kullanici_id = y.kullanici_id
    where y.kullanici_id = (select auth.uid()) and y.no in (2, 4, 5, 12) and p.rol = 'juri' and not p.misafir)
$$;
