-- Kapalı içerik: site metinleri, belgeler ve videolar depodan çıkıp özel "kapali" kovasında durur.
-- uc/…   : yalnızca tam yetkili üç jüri numarası (ozel.icerik_tam)
-- juri/… : misafir olmayan bütün jüri hesapları
insert into storage.buckets (id, name, public) values ('kapali', 'kapali', false) on conflict (id) do nothing;

create or replace function ozel.icerik_tam() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.juri_yetki y join public.profiller p on p.kullanici_id = y.kullanici_id
    where y.kullanici_id = (select auth.uid()) and y.no in (2, 4, 12) and p.rol = 'juri' and not p.misafir)
$$;
revoke all on function ozel.icerik_tam() from public;
grant execute on function ozel.icerik_tam() to authenticated;

create policy kapali_oku on storage.objects for select to authenticated using (
  bucket_id = 'kapali'
  and ((name like 'uc/%' and (select ozel.icerik_tam()))
    or (name like 'juri/%' and (select ozel.juri_mi()) and not (select ozel.misafir_mi())))
  and coalesce((select storage.operation()), '') not like '%list%');
