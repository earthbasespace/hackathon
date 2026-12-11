-- 1) Bilgilendirme rehberi: sayfa görüntüleri özel kovada. Yalnızca profili olan girişli kullanıcı okur; listeleme kapalıdır.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rehber', 'rehber', false, 5242880, array['image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy rehber_oku on storage.objects for select to authenticated
  using (bucket_id = 'rehber' and (select ozel.uye_mi())
    and coalesce((select storage.operation()), '') not like '%list%');

-- 2) Geri bildirim: yazan takımını ve adını yazar. takim_no ve etiket yine sunucuda hesaptan damgalanır;
--    secilen_takim formda seçilendir (boş: jüri / organizatör), ikisi farklıysa okuma ekranında görünür.
alter table public.geri_bildirim
  add column ad text not null check (char_length(btrim(ad)) between 2 and 80 and char_length(ad) <= 80),
  add column secilen_takim int references public.takimlar (no);
create index geri_bildirim_secilen on public.geri_bildirim (secilen_takim);
grant insert (ad, secilen_takim) on public.geri_bildirim to authenticated;

-- 3) Geri bildirimi yalnızca profilinde geri_okur işareti olan hesap okur; rol tek başına yetmez.
--    İşareti yalnızca service_role koyar (profiller tablosuna istemci yazamaz).
alter table public.profiller add column geri_okur boolean not null default false;

create function ozel.geri_okur_mu(kim uuid default null) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiller where kullanici_id = coalesce(kim, (select auth.uid())) and geri_okur) $$;
revoke all on function ozel.geri_okur_mu(uuid) from public;
grant execute on function ozel.geri_okur_mu(uuid) to authenticated;

drop policy geri_oku on public.geri_bildirim;
create policy geri_oku on public.geri_bildirim for select to authenticated using ((select ozel.geri_okur_mu()));

-- Onay kayıtlarında jüri, okuma yetkili hesabın satırlarını görmez.
drop policy onay_oku on public.onay_kayit;
create policy onay_oku on public.onay_kayit for select to authenticated
  using ((select ozel.juri_mi()) and ((select ozel.geri_okur_mu()) or not ozel.geri_okur_mu(kullanici_id)));
